export type UserRole = 'employee' | 'panel_member' | 'admin';
export type UserStatus = 'active' | 'inactive';

export interface User {
  userId: string;
  name: string;
  email: string;
  department: string;
  role: UserRole;
  status: UserStatus;
  passwordHash: string;
  failedLoginAttempts: number;
  lockedUntil?: number; // epoch ms
  createdAt: string;
  updatedAt: string;
}

export interface Session {
  sessionId: string;
  userId: string;
  refreshTokenHash: string;  // SHA-256 hash of raw refresh token
  expiresAt: number; // epoch seconds (DynamoDB TTL)
  createdAt: string;
}
