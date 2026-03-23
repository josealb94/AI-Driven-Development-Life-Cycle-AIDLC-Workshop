import { randomUUID } from 'crypto';
import { TransactWriteCommand } from '@aws-sdk/lib-dynamodb';
import { ConditionalCheckFailedException } from '@aws-sdk/client-dynamodb';
import { docClient } from '../shared/dynamodb-client';
import { scoreRepository } from '../repositories/score-repository';
import { blindLiftRepository } from '../repositories/blind-lift-repository';
import { cycleAssignmentRepository } from '../repositories/cycle-assignment-repository';
import { evaluationCycleRepository } from '../repositories/evaluation-cycle-repository';
import { ideaRepository } from '../repositories/idea-repository';
import { auditService } from './audit-service';
import { AppError } from '../middleware/error-handler';
import { AuthContext } from '../middleware/auth-middleware';
import { Score, BlindLiftStatus, AggregatedScore } from '../types/score';

const SCORES_TABLE = process.env.SCORES_TABLE ?? 'ideation-scores';
const BLIND_LIFT_TABLE = process.env.BLIND_LIFT_TABLE ?? 'ideation-blind-lift-status';

export interface SubmitScoreInput {
  feasibility: number;
  impact: number;
  innovation: number;
  justification: string;
}

export interface GetScoresResult {
  scores: Score[];
  aggregated: AggregatedScore | null;
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function calculateAggregated(scores: Score[], cycleId: string, ideaId: string): AggregatedScore {
  const count = scores.length;
  const feasibilityAvg = round2(scores.reduce((s, x) => s + x.feasibility, 0) / count);
  const impactAvg = round2(scores.reduce((s, x) => s + x.impact, 0) / count);
  const innovationAvg = round2(scores.reduce((s, x) => s + x.innovation, 0) / count);
  const totalScore = round2((feasibilityAvg + impactAvg + innovationAvg) / 3);
  return { ideaId, cycleId, feasibilityAvg, impactAvg, innovationAvg, totalScore, panelMemberCount: count };
}

export const scoringService = {
  async submitScore(
    cycleId: string,
    ideaId: string,
    input: SubmitScoreInput,
    ctx: AuthContext,
  ): Promise<Score> {
    // 1. Verify cycle is open
    const cycle = await evaluationCycleRepository.findById(cycleId);
    if (!cycle) throw new AppError(404, 'Cycle not found.');
    if (cycle.status !== 'open') throw new AppError(409, 'Cycle is not open for scoring.');

    // 2. Verify panel member is assigned to this cycle
    const assigned = await cycleAssignmentRepository.isAssigned(cycleId, ideaId, ctx.userId);
    if (!assigned) throw new AppError(403, 'You are not assigned to score this idea in this cycle.');

    // 3. Verify panel member is not a co-author of the idea (BR-SCORE-04)
    const idea = await ideaRepository.findById(ideaId);
    if (!idea) throw new AppError(404, 'Idea not found.');
    if (idea.coAuthorIds?.includes(ctx.userId) || idea.authorId === ctx.userId) {
      throw new AppError(403, 'You cannot score an idea you authored or co-authored.');
    }

    // 4. Check for duplicate submission
    const existing = await scoreRepository.findByCycleAndIdea(cycleId, ideaId);
    const alreadySubmitted = existing.some((s) => s.panelMemberId === ctx.userId);
    if (alreadySubmitted) throw new AppError(409, 'You have already submitted a score for this idea.');

    // 5. Write score
    const score: Score = {
      scoreId: randomUUID(),
      cycleId,
      ideaId,
      panelMemberId: ctx.userId,
      feasibility: input.feasibility,
      impact: input.impact,
      innovation: input.innovation,
      justification: input.justification,
      visible: false,
      createdAt: new Date().toISOString(),
    };
    await scoreRepository.create(score);

    // 6. Check if blind should lift
    await scoringService.checkBlindLift(cycleId, ideaId);

    return score;
  },

  async checkBlindLift(cycleId: string, ideaId: string): Promise<void> {
    const totalPanelMembers = await cycleAssignmentRepository.countPanelMembersForCycle(cycleId);
    const allScores = await scoreRepository.findByCycleAndIdea(cycleId, ideaId);
    const submittedCount = allScores.length;

    if (submittedCount < totalPanelMembers) return; // blind still in effect

    // All panel members submitted — lift blind atomically
    const aggregated = calculateAggregated(allScores, cycleId, ideaId);

    const transactItems: Parameters<typeof TransactWriteCommand>[0]['input']['TransactItems'] = [
      // Update BlindLiftStatus
      {
        Update: {
          TableName: BLIND_LIFT_TABLE,
          Key: { cycleId, ideaId },
          UpdateExpression: 'SET lifted = :true, feasibilityAvg = :fa, impactAvg = :ia, innovationAvg = :ina, totalScore = :ts, updatedAt = :now',
          ConditionExpression: 'attribute_exists(cycleId) AND lifted = :false',
          ExpressionAttributeValues: {
            ':true': true,
            ':false': false,
            ':fa': aggregated.feasibilityAvg,
            ':ia': aggregated.impactAvg,
            ':ina': aggregated.innovationAvg,
            ':ts': aggregated.totalScore,
            ':now': new Date().toISOString(),
          },
        },
      },
      // Mark all scores as visible
      ...allScores.map((s) => ({
        Update: {
          TableName: SCORES_TABLE,
          Key: { scoreId: s.scoreId },
          UpdateExpression: 'SET visible = :true',
          ExpressionAttributeValues: { ':true': true },
        },
      })),
    ];

    try {
      await docClient.send(new TransactWriteCommand({ TransactItems: transactItems }));
    } catch (err) {
      // ConditionalCheckFailed means blind already lifted (concurrent request) — safe to ignore
      if (!(err instanceof ConditionalCheckFailedException)) throw err;
    }
  },

  async getScores(
    cycleId: string,
    ideaId: string,
    ctx: AuthContext,
  ): Promise<GetScoresResult> {
    const blindStatus = await blindLiftRepository.get(cycleId, ideaId);
    const allScores = await scoreRepository.findByCycleAndIdea(cycleId, ideaId);

    const isAdmin = ctx.role === 'admin';
    const blindLifted = blindStatus?.lifted === true;

    if (isAdmin || blindLifted) {
      const aggregated = blindLifted && blindStatus
        ? {
            ideaId,
            cycleId,
            feasibilityAvg: blindStatus.feasibilityAvg ?? 0,
            impactAvg: blindStatus.impactAvg ?? 0,
            innovationAvg: blindStatus.innovationAvg ?? 0,
            totalScore: blindStatus.totalScore ?? 0,
            panelMemberCount: allScores.length,
          }
        : null;
      return { scores: allScores, aggregated };
    }

    // Panel member, blind not lifted — return only own score
    const ownScore = allScores.find((s) => s.panelMemberId === ctx.userId);
    return { scores: ownScore ? [ownScore] : [], aggregated: null };
  },

  async unlockScore(
    cycleId: string,
    ideaId: string,
    scoreId: string,
    ctx: AuthContext,
  ): Promise<void> {
    const allScores = await scoreRepository.findByCycleAndIdea(cycleId, ideaId);
    const target = allScores.find((s) => s.scoreId === scoreId);
    if (!target) throw new AppError(404, 'Score not found.');

    // Reset blind lift status
    await blindLiftRepository.resetLifted(cycleId, ideaId);

    // Hide all scores for this idea+cycle
    for (const s of allScores) {
      await scoreRepository.updateVisibility(s.scoreId, false);
    }

    await auditService.logEvent(ctx.userId, 'score.unlocked' as never, 'score', scoreId);
  },
};
