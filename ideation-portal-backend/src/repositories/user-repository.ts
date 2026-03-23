import { docClient } from '../shared/dynamodb-client';
import { User } from '../types/user';
import {
  GetCommand, PutCommand, UpdateCommand, QueryCommand, ScanCommand,
} from '@aws-sdk/lib-dynamodb';

const TABLE = process.env.USERS_TABLE ?? 'ideation-users';
const EMAIL_INDEX = 'email-index';

export const userRepository = {
  async findById(userId: string): Promise<User | null> {
    const res = await docClient.send(new GetCommand({ TableName: TABLE, Key: { userId } }));
    return (res.Item as User) ?? null;
  },

  async findByEmail(email: string): Promise<User | null> {
    const res = await docClient.send(new QueryCommand({
      TableName: TABLE,
      IndexName: EMAIL_INDEX,
      KeyConditionExpression: 'email = :email',
      ExpressionAttributeValues: { ':email': email.toLowerCase() },
      Limit: 1,
    }));
    return (res.Items?.[0] as User) ?? null;
  },

  async create(user: User): Promise<void> {
    await docClient.send(new PutCommand({
      TableName: TABLE,
      Item: user,
      ConditionExpression: 'attribute_not_exists(userId)',
    }));
  },

  async update(userId: string, fields: Partial<Omit<User, 'userId' | 'createdAt'>>): Promise<User> {
    const entries = Object.entries({ ...fields, updatedAt: new Date().toISOString() });
    const updateExpr = 'SET ' + entries.map((_, i) => `#f${i} = :v${i}`).join(', ');
    const names = Object.fromEntries(entries.map(([k], i) => [`#f${i}`, k]));
    const values = Object.fromEntries(entries.map(([, v], i) => [`:v${i}`, v]));

    const res = await docClient.send(new UpdateCommand({
      TableName: TABLE,
      Key: { userId },
      UpdateExpression: updateExpr,
      ExpressionAttributeNames: names,
      ExpressionAttributeValues: values,
      ReturnValues: 'ALL_NEW',
    }));
    return res.Attributes as User;
  },

  async list(page: number, limit: number): Promise<{ items: User[]; total: number }> {
    // Small table (≤200 users) — scan is acceptable
    const res = await docClient.send(new ScanCommand({ TableName: TABLE }));
    const all = (res.Items ?? []) as User[];
    const start = (page - 1) * limit;
    return { items: all.slice(start, start + limit), total: all.length };
  },

  async incrementFailedAttempts(userId: string): Promise<number> {
    const res = await docClient.send(new UpdateCommand({
      TableName: TABLE,
      Key: { userId },
      UpdateExpression: 'ADD failedLoginAttempts :one SET updatedAt = :now',
      ExpressionAttributeValues: { ':one': 1, ':now': new Date().toISOString() },
      ReturnValues: 'ALL_NEW',
    }));
    return (res.Attributes as User).failedLoginAttempts;
  },

  async lockAccount(userId: string): Promise<void> {
    await docClient.send(new UpdateCommand({
      TableName: TABLE,
      Key: { userId },
      UpdateExpression: 'SET lockedUntil = :lock, failedLoginAttempts = :five, updatedAt = :now',
      ExpressionAttributeValues: {
        ':lock': 9999999999999, // far-future epoch ms
        ':five': 5,
        ':now': new Date().toISOString(),
      },
    }));
  },

  async unlockAccount(userId: string): Promise<void> {
    await docClient.send(new UpdateCommand({
      TableName: TABLE,
      Key: { userId },
      UpdateExpression: 'SET failedLoginAttempts = :zero, updatedAt = :now REMOVE lockedUntil',
      ExpressionAttributeValues: { ':zero': 0, ':now': new Date().toISOString() },
    }));
  },

  async delete(userId: string): Promise<void> {
    const { DeleteCommand } = await import('@aws-sdk/lib-dynamodb');
    await docClient.send(new DeleteCommand({ TableName: TABLE, Key: { userId } }));
  },
};
