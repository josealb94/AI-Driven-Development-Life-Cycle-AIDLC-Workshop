export interface Score {
  scoreId: string;             // UUID PK
  cycleId: string;
  ideaId: string;
  panelMemberId: string;
  feasibility: number;         // 0–100
  impact: number;              // 0–100
  innovation: number;          // 0–100
  justification: string;       // max 2000 chars
  visible: boolean;            // false until blind lifts
  createdAt: string;
}

export interface BlindLiftStatus {
  cycleId: string;             // PK
  ideaId: string;              // SK
  lifted: boolean;
  feasibilityAvg?: number;
  impactAvg?: number;
  innovationAvg?: number;
  totalScore?: number;
  updatedAt: string;
}

export interface AggregatedScore {
  ideaId: string;
  cycleId: string;
  feasibilityAvg: number;
  impactAvg: number;
  innovationAvg: number;
  totalScore: number;
  panelMemberCount: number;
}
