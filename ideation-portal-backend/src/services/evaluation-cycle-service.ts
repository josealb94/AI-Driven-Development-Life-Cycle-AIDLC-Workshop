import { randomUUID } from 'crypto';
import { evaluationCycleRepository } from '../repositories/evaluation-cycle-repository';
import { cycleAssignmentRepository } from '../repositories/cycle-assignment-repository';
import { ideaRepository } from '../repositories/idea-repository';
import { userRepository } from '../repositories/user-repository';
import { auditService } from './audit-service';
import { AppError } from '../middleware/error-handler';
import { AuthContext } from '../middleware/auth-middleware';
import { EvaluationCycle, CycleAssignment, CycleStatus } from '../types/cycle';

const MAX_IDEAS = 100;
const MAX_PANEL_MEMBERS = 20;

export interface CreateCycleInput {
  name: string;
  startDate: string;
  endDate: string;
  ideaIds: string[];
  panelMemberIds: string[];
}

export interface CycleProgressEntry {
  panelMemberId: string;
  ideaId: string;
  status: 'submitted' | 'pending';
}

export const evaluationCycleService = {
  async createCycle(input: CreateCycleInput, ctx: AuthContext): Promise<EvaluationCycle> {
    if (input.ideaIds.length > MAX_IDEAS) throw new AppError(400, `Maximum ${MAX_IDEAS} ideas per cycle.`);
    if (input.panelMemberIds.length > MAX_PANEL_MEMBERS) throw new AppError(400, `Maximum ${MAX_PANEL_MEMBERS} panel members per cycle.`);

    // Validate all ideas exist and are in submittable status
    for (const ideaId of input.ideaIds) {
      const idea = await ideaRepository.findById(ideaId);
      if (!idea) throw new AppError(400, `Idea ${ideaId} not found.`);
      if (idea.status !== 'submitted' && idea.status !== 'inEvaluation') {
        throw new AppError(400, `Idea ${ideaId} must be in submitted status.`);
      }
    }

    // Validate all panel members exist, are active, and have correct role
    for (const userId of input.panelMemberIds) {
      const user = await userRepository.findById(userId);
      if (!user || user.status !== 'active') throw new AppError(400, `User ${userId} not found or inactive.`);
      if (user.role !== 'panel_member') throw new AppError(400, `User ${userId} is not a panel member.`);
    }

    const now = new Date().toISOString();
    const cycleId = randomUUID();

    const cycle: EvaluationCycle = {
      cycleId,
      name: input.name,
      status: 'scheduled',
      startDate: input.startDate,
      endDate: input.endDate,
      ideaIds: input.ideaIds,
      panelMemberIds: input.panelMemberIds,
      createdBy: ctx.userId,
      createdAt: now,
      updatedAt: now,
    };

    await evaluationCycleRepository.create(cycle);

    // Create assignment records for each idea × panel member combination
    const assignments: CycleAssignment[] = [];
    for (const ideaId of input.ideaIds) {
      for (const panelMemberId of input.panelMemberIds) {
        assignments.push({
          assignmentId: `${cycleId}#${ideaId}#${panelMemberId}`,
          cycleId,
          ideaId,
          panelMemberId,
        });
      }
    }
    await cycleAssignmentRepository.createBatch(assignments);

    // Transition ideas to inEvaluation
    for (const ideaId of input.ideaIds) {
      await ideaRepository.update(ideaId, { status: 'inEvaluation' as never });
    }

    await auditService.logEvent(ctx.userId, 'cycle.created' as never, 'cycle', cycleId);
    return cycle;
  },

  async getCycle(cycleId: string): Promise<EvaluationCycle> {
    const cycle = await evaluationCycleRepository.findById(cycleId);
    if (!cycle) throw new AppError(404, 'Cycle not found.');
    return cycle;
  },

  async listCycles(statusFilter?: CycleStatus): Promise<EvaluationCycle[]> {
    if (statusFilter) return evaluationCycleRepository.listByStatus(statusFilter);
    return evaluationCycleRepository.listAll();
  },

  async openCycle(cycleId: string, ctx: AuthContext): Promise<EvaluationCycle> {
    const cycle = await evaluationCycleRepository.findById(cycleId);
    if (!cycle) throw new AppError(404, 'Cycle not found.');
    if (cycle.status === 'open') return cycle; // idempotent
    if (cycle.status !== 'scheduled') throw new AppError(409, 'Cycle must be in scheduled status to open.');

    const updated = await evaluationCycleRepository.updateStatus(cycleId, 'open');
    await auditService.logEvent(ctx.userId, 'cycle.opened' as never, 'cycle', cycleId);
    return updated;
  },

  async closeCycle(cycleId: string, ctx: AuthContext): Promise<EvaluationCycle> {
    const cycle = await evaluationCycleRepository.findById(cycleId);
    if (!cycle) throw new AppError(404, 'Cycle not found.');
    if (cycle.status === 'closed') return cycle; // idempotent
    if (cycle.status !== 'open') throw new AppError(409, 'Cycle must be open to close.');

    const updated = await evaluationCycleRepository.updateStatus(cycleId, 'closed');
    await auditService.logEvent(ctx.userId, 'cycle.closed' as never, 'cycle', cycleId);
    return updated;
  },

  async archiveCycle(cycleId: string, ctx: AuthContext): Promise<EvaluationCycle> {
    const cycle = await evaluationCycleRepository.findById(cycleId);
    if (!cycle) throw new AppError(404, 'Cycle not found.');
    if (cycle.status === 'archived') return cycle; // idempotent
    if (cycle.status !== 'closed') throw new AppError(409, 'Cycle must be closed to archive.');

    return evaluationCycleRepository.updateStatus(cycleId, 'archived');
  },

  async getCycleProgress(cycleId: string): Promise<CycleProgressEntry[]> {
    const cycle = await evaluationCycleRepository.findById(cycleId);
    if (!cycle) throw new AppError(404, 'Cycle not found.');

    const assignments = await cycleAssignmentRepository.getByCycle(cycleId);
    const { scoreRepository } = await import('../repositories/score-repository');
    const progress: CycleProgressEntry[] = [];

    for (const assignment of assignments) {
      const scores = await scoreRepository.findByCycleAndIdea(cycleId, assignment.ideaId);
      const submitted = scores.some((s) => s.panelMemberId === assignment.panelMemberId);
      progress.push({
        panelMemberId: assignment.panelMemberId,
        ideaId: assignment.ideaId,
        status: submitted ? 'submitted' : 'pending',
      });
    }

    return progress;
  },
};
