import jwt from 'jsonwebtoken';
import { createHash, randomUUID } from 'crypto';
import { GetSecretValueCommand, SecretsManagerClient } from '@aws-sdk/client-secrets-manager';
import { verify } from '@node-rs/argon2';
import { userRepository } from '../repositories/user-repository';
import { sessionRepository } from '../repositories/session-repository';
import { AppError } from '../middleware/error-handler';
import { logger } from '../shared/logger';
import { AuthContext, UserRole } from '../middleware/auth-middleware';
import { Session } from '../types/user';

const REGION = process.env.AWS_REGION ?? 'us-east-1';
const SECRET_ID = process.env.JWT_SECRET_ID ?? 'ideation-portal/jwt-secret';
const ACCESS_TOKEN_TTL = 15 * 60;        // 15 minutes (seconds)
const REFRESH_TOKEN_TTL = 7 * 24 * 3600; // 7 days (seconds)

// Cached per Lambda container lifetime
let cachedSecret: string | null = null;

async function getJwtSecret(): Promise<string> {
  if (cachedSecret) return cachedSecret;
  const client = new SecretsManagerClient({ region: REGION });
  const res = await client.send(new GetSecretValueCommand({ SecretId: SECRET_ID }));
  cachedSecret = res.SecretString ?? '';
  return cachedSecret;
}

function hashToken(raw: string): string {
  return createHash('sha256').update(raw).digest('hex');
}

export interface LoginResult {
  accessToken: string;
  refreshToken: string;
  user: {
    userId: string;
    name: string;
    role: UserRole;
    department: string;
    status: string;
  };
}

export const authService = {
  async authenticate(username: string, password: string): Promise<LoginResult> {
    const GENERIC_ERROR = 'Invalid credentials.';

    // Load user by email (username = email)
    const user = await userRepository.findByEmail(username);
    if (!user) throw new AppError(401, GENERIC_ERROR);
    if (user.status === 'inactive') throw new AppError(401, GENERIC_ERROR);

    // Check lockout
    if (user.lockedUntil && user.lockedUntil > Date.now()) {
      throw new AppError(401, 'Account locked. Contact administrator.');
    }

    // Verify password
    const valid = await verify(user.passwordHash, password);
    if (!valid) {
      const attempts = await userRepository.incrementFailedAttempts(user.userId);
      if (attempts >= 5) {
        await userRepository.lockAccount(user.userId);
        logger.warn('Account locked after failed attempts', { userId: user.userId });
      }
      throw new AppError(401, GENERIC_ERROR);
    }

    // Reset failed attempts on success
    await userRepository.unlockAccount(user.userId);

    // Issue tokens
    const secret = await getJwtSecret();
    const accessToken = jwt.sign(
      { sub: user.userId, name: user.name, role: user.role, department: user.department },
      secret,
      { expiresIn: ACCESS_TOKEN_TTL },
    );
    const rawRefresh = randomUUID();
    const refreshTokenHash = hashToken(rawRefresh);

    const session: Session = {
      sessionId: randomUUID(),
      userId: user.userId,
      refreshTokenHash,
      expiresAt: Math.floor(Date.now() / 1000) + REFRESH_TOKEN_TTL,
      createdAt: new Date().toISOString(),
    };
    await sessionRepository.create(session);

    return {
      accessToken,
      refreshToken: rawRefresh,
      user: { userId: user.userId, name: user.name, role: user.role, department: user.department, status: user.status },
    };
  },

  async refreshSession(rawRefreshToken: string): Promise<{ accessToken: string }> {
    const hash = hashToken(rawRefreshToken);
    const session = await sessionRepository.findByTokenHash(hash);
    if (!session) throw new AppError(401, 'Session expired. Please log in again.');

    // Check TTL (belt-and-suspenders — DynamoDB TTL may lag by up to 48h)
    if (session.expiresAt < Math.floor(Date.now() / 1000)) {
      await sessionRepository.deleteById(session.sessionId);
      throw new AppError(401, 'Session expired. Please log in again.');
    }

    const user = await userRepository.findById(session.userId);
    if (!user || user.status === 'inactive') {
      await sessionRepository.deleteById(session.sessionId);
      throw new AppError(401, 'Authentication required.');
    }

    const secret = await getJwtSecret();
    const accessToken = jwt.sign(
      { sub: user.userId, name: user.name, role: user.role, department: user.department },
      secret,
      { expiresIn: ACCESS_TOKEN_TTL },
    );
    return { accessToken };
  },

  async invalidateSession(userId: string): Promise<void> {
    await sessionRepository.deleteByUserId(userId);
  },

  async verifyToken(token: string): Promise<AuthContext> {
    const secret = await getJwtSecret();
    try {
      const payload = jwt.verify(token, secret) as jwt.JwtPayload;
      return {
        userId: payload['sub'] as string,
        name: payload['name'] as string,
        role: payload['role'] as UserRole,
        department: payload['department'] as string,
      };
    } catch {
      throw new AppError(401, 'Authentication required.');
    }
  },
};
