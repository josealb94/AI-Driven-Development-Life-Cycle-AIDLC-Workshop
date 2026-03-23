import { hash } from '@node-rs/argon2';
import { randomUUID } from 'crypto';
import { userRepository } from '../repositories/user-repository';
import { sessionRepository } from '../repositories/session-repository';
import { auditService } from './audit-service';
import { AppError } from '../middleware/error-handler';
import { User, UserRole, UserStatus } from '../types/user';

const ARGON2_OPTIONS = { memoryCost: 65536, timeCost: 3, parallelism: 4, hashLength: 32 };

function validatePassword(password: string): void {
  if (password.length < 8) throw new AppError(400, 'Password must be at least 8 characters.');
  if (!/[A-Z]/.test(password)) throw new AppError(400, 'Password must contain at least one uppercase letter.');
  if (!/[0-9]/.test(password)) throw new AppError(400, 'Password must contain at least one number.');
}

export interface CreateUserInput {
  name: string;
  email: string;
  department: string;
  role: UserRole;
  password: string;
}

export interface UpdateUserInput {
  name?: string;
  department?: string;
  role?: UserRole;
  password?: string;
}

// Strip passwordHash from user before returning in API responses
function toPublic(user: User): Omit<User, 'passwordHash' | 'failedLoginAttempts' | 'lockedUntil'> {
  const { passwordHash: _ph, failedLoginAttempts: _fa, lockedUntil: _lu, ...pub } = user;
  return pub;
}

export const userService = {
  async createUser(input: CreateUserInput, actorId: string) {
    // Email uniqueness
    const existing = await userRepository.findByEmail(input.email);
    if (existing) throw new AppError(409, 'A user with this email already exists.');

    validatePassword(input.password);
    const passwordHash = await hash(input.password, ARGON2_OPTIONS);
    const now = new Date().toISOString();

    const user: User = {
      userId: randomUUID(),
      name: input.name.trim(),
      email: input.email.toLowerCase().trim(),
      department: input.department.trim(),
      role: input.role,
      status: 'active' as UserStatus,
      passwordHash,
      failedLoginAttempts: 0,
      createdAt: now,
      updatedAt: now,
    };

    await userRepository.create(user);
    await auditService.logEvent(actorId, 'user.created', 'user', user.userId, { role: user.role });
    return toPublic(user);
  },

  async updateUser(userId: string, input: UpdateUserInput, actorId: string) {
    const user = await userRepository.findById(userId);
    if (!user) throw new AppError(404, 'User not found.');
    if (userId === actorId) throw new AppError(403, 'Admins cannot modify their own account.');

    const updates: Partial<User> = {};
    if (input.name) updates.name = input.name.trim();
    if (input.department) updates.department = input.department.trim();
    if (input.role) updates.role = input.role;
    if (input.password) {
      validatePassword(input.password);
      updates.passwordHash = await hash(input.password, ARGON2_OPTIONS);
    }

    const updated = await userRepository.update(userId, updates);
    await auditService.logEvent(actorId, 'user.updated', 'user', userId, {
      fields: Object.keys(updates).filter((k) => k !== 'passwordHash'),
    });
    return toPublic(updated);
  },

  async deactivateUser(userId: string, actorId: string) {
    if (userId === actorId) throw new AppError(403, 'Admins cannot deactivate their own account.');
    const user = await userRepository.findById(userId);
    if (!user) throw new AppError(404, 'User not found.');
    if (user.status === 'inactive') throw new AppError(409, 'User is already inactive.');

    await userRepository.update(userId, { status: 'inactive' });
    await sessionRepository.deleteByUserId(userId); // force logout
    await auditService.logEvent(actorId, 'user.deactivated', 'user', userId);
  },

  async reactivateUser(userId: string, actorId: string) {
    const user = await userRepository.findById(userId);
    if (!user) throw new AppError(404, 'User not found.');
    if (user.status === 'active') throw new AppError(409, 'User is already active.');

    await userRepository.update(userId, { status: 'active', failedLoginAttempts: 0 });
    await auditService.logEvent(actorId, 'user.reactivated', 'user', userId);
  },

  async deleteUser(userId: string, actorId: string) {
    if (userId === actorId) throw new AppError(403, 'Admins cannot delete their own account.');
    const user = await userRepository.findById(userId);
    if (!user) throw new AppError(404, 'User not found.');

    await sessionRepository.deleteByUserId(userId);
    await userRepository.delete(userId);
    // Anonymization of ideas/comments/scores handled in their respective units
    // when those repositories are implemented. AuditService log is kept.
    await auditService.logEvent(actorId, 'user.deleted', 'user', userId);
  },

  async getUser(userId: string) {
    const user = await userRepository.findById(userId);
    if (!user) throw new AppError(404, 'User not found.');
    return toPublic(user);
  },

  async listUsers(page: number, limit: number) {
    const { items, total } = await userRepository.list(page, limit);
    return { users: items.map(toPublic), total };
  },
};
