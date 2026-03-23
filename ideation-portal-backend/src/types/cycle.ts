export type CycleStatus = 'scheduled' | 'open' | 'closed' | 'archived';

export interface EvaluationCycle {
  cycleId: string;
  name: string;
  status: CycleStatus;
  startDate: string;           // ISO date string
  endDate: string;             // ISO date string
  ideaIds: string[];
  panelMemberIds: string[];
  createdBy: string;           // admin userId
  createdAt: string;
  updatedAt: string;
}

export interface CycleAssignment {
  assignmentId: string;        // composite: "cycleId#ideaId#panelMemberId"
  cycleId: string;
  ideaId: string;
  panelMemberId: string;
}
