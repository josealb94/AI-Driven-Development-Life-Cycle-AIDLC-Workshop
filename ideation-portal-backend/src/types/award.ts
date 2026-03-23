export interface Award {
  cycleId: string;       // PK
  awardId: string;       // SK (UUID)
  ideaId: string;
  rank: 1 | 2 | 3;
  recipientId: string;
  recipientName: string; // denormalized
  ideaTitle: string;     // denormalized
  cycleName: string;     // denormalized
  awardedAt: string;     // ISO 8601
  awardedBy: string;     // admin userId
}

export interface TopIdeaPreview {
  rank: number;
  ideaId: string;
  title: string;
  department: string;
  totalScore: number;
  hasTie: boolean;       // true if another idea shares this rank
}
