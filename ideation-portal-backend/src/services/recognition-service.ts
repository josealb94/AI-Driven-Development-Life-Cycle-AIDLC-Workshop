import { randomUUID } from 'crypto';
import { awardRepository } from '../repositories/award-repository';
import { evaluationCycleRepository } from '../repositories/evaluation-cycle-repository';
import { blindLiftRepository } from '../repositories/blind-lift-repository';
import { ideaRepository } from '../repositories/idea-repository';
import { userRepository } from '../repositories/user-repository';
import { auditService } from './audit-service';
import { AppError } from '../middleware/error-handler';
import { AuthContext } from '../middleware/auth-middleware';
import { Award, TopIdeaPreview } from '../types/award';

export interface AwardInput {
  overrides?: string[]; // up to 3 ideaIds to override auto-selection
}

async function buildRankedIdeas(cycleId: string): Promise<TopIdeaPreview[]> {
  const cycle = await evaluationCycleRepository.findById(cycleId);
  if (!cycle) throw new AppError(404, 'Cycle not found.');

  const blindStatuses = await Promise.all(
    cycle.ideaIds.map((id) => blindLiftRepository.get(cycleId, id)),
  );
  const ideas = await Promise.all(
    cycle.ideaIds.map((id) => ideaRepository.findById(id)),
  );

  const candidates = cycle.ideaIds
    .map((_, i) => ({ blind: blindStatuses[i], idea: ideas[i] }))
    .filter(({ blind, idea }) => blind?.lifted && idea)
    .map(({ blind, idea }) => ({
      ideaId: idea!.ideaId,
      title: idea!.title,
      department: idea!.department,
      totalScore: blind!.totalScore ?? 0,
    }))
    .sort((a, b) => b.totalScore - a.totalScore);

  // Assign ranks and detect ties
  const ranked: TopIdeaPreview[] = [];
  let currentRank = 1;
  for (let i = 0; i < candidates.length; i++) {
    if (i > 0 && candidates[i].totalScore < candidates[i - 1].totalScore) {
      currentRank = i + 1;
    }
    ranked.push({ rank: currentRank, ...candidates[i], hasTie: false });
  }

  // Mark ties
  const rankCounts = new Map<number, number>();
  for (const r of ranked) rankCounts.set(r.rank, (rankCounts.get(r.rank) ?? 0) + 1);
  for (const r of ranked) r.hasTie = (rankCounts.get(r.rank) ?? 0) > 1;

  return ranked;
}

export const recognitionService = {
  async getTopIdeas(cycleId: string): Promise<TopIdeaPreview[]> {
    const ranked = await buildRankedIdeas(cycleId);
    return ranked.filter((r) => r.rank <= 3);
  },

  async awardRecognition(cycleId: string, input: AwardInput, ctx: AuthContext): Promise<Award[]> {
    const cycle = await evaluationCycleRepository.findById(cycleId);
    if (!cycle) throw new AppError(404, 'Cycle not found.');
    if (cycle.status !== 'closed') throw new AppError(409, 'Cycle must be closed to award recognition.');

    // Idempotency guard
    const existing = await awardRepository.getByCycle(cycleId);
    if (existing.length > 0) throw new AppError(409, 'Recognition has already been awarded for this cycle.');

    const ranked = await buildRankedIdeas(cycleId);
    const top3 = ranked.filter((r) => r.rank <= 3);

    let finalTop3: TopIdeaPreview[];

    if (input.overrides && input.overrides.length > 0) {
      // Validate overrides are in cycle and have lifted blind
      const validIds = new Set(top3.map((r) => r.ideaId));
      // Also allow any lifted idea in the cycle as override
      const allLifted = ranked.map((r) => r.ideaId);
      for (const id of input.overrides) {
        if (!allLifted.includes(id)) throw new AppError(400, `Idea ${id} is not eligible for override.`);
      }
      // Build final top 3 from overrides
      finalTop3 = input.overrides.slice(0, 3).map((ideaId, i) => {
        const found = ranked.find((r) => r.ideaId === ideaId);
        return found ? { ...found, rank: (i + 1) as 1 | 2 | 3 } : { rank: (i + 1) as 1 | 2 | 3, ideaId, title: '', department: '', totalScore: 0, hasTie: false };
      });
    } else {
      // Check for tie at rank 3
      const tieAtRank3 = top3.some((r) => r.rank === 3 && r.hasTie);
      if (tieAtRank3) throw new AppError(409, 'TIE_AT_RANK: Multiple ideas share rank 3. Provide overrides to resolve.');
      finalTop3 = top3.slice(0, 3);
    }

    const now = new Date().toISOString();
    const createdAwards: Award[] = [];

    for (const ranked of finalTop3) {
      const idea = await ideaRepository.findById(ranked.ideaId);
      if (!idea) continue;

      const recipients = [idea.authorId, ...(idea.coAuthorIds ? [...idea.coAuthorIds] : [])];
      for (const recipientId of recipients) {
        const user = await userRepository.findById(recipientId);
        const award: Award = {
          cycleId,
          awardId: randomUUID(),
          ideaId: ranked.ideaId,
          rank: ranked.rank as 1 | 2 | 3,
          recipientId,
          recipientName: user?.name ?? 'Unknown',
          ideaTitle: idea.title,
          cycleName: cycle.name,
          awardedAt: now,
          awardedBy: ctx.userId,
        };
        await awardRepository.create(award);
        createdAwards.push(award);
      }
    }

    await auditService.logEvent(ctx.userId, 'recognition.awarded' as never, 'cycle', cycleId);
    return createdAwards;
  },

  async getRecognitionWall(cycleId?: string): Promise<Award[]> {
    return awardRepository.listAll(cycleId);
  },
};
