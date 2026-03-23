import { docClient } from '../shared/dynamodb-client';
import { Session } from '../types/user';
import {
  PutCommand, QueryCommand, DeleteCommand, ScanCommand,
} from '@aws-sdk/lib-dynamodb';

const TABLE = process.env.SESSIONS_TABLE ?? 'ideation-sessions';
const USER_INDEX = 'userId-index';

export const sessionRepository = {
  async create(session: Session): Promise<void> {
    await docClient.send(new PutCommand({ TableName: TABLE, Item: session }));
  },

  async findByTokenHash(refreshTokenHash: string): Promise<Session | null> {
    // Sessions table is small (≤200 records) — scan is acceptable
    const res = await docClient.send(new ScanCommand({
      TableName: TABLE,
      FilterExpression: 'refreshTokenHash = :hash',
      ExpressionAttributeValues: { ':hash': refreshTokenHash },
      Limit: 1,
    }));
    return (res.Items?.[0] as Session) ?? null;
  },

  async deleteByUserId(userId: string): Promise<void> {
    const res = await docClient.send(new QueryCommand({
      TableName: TABLE,
      IndexName: USER_INDEX,
      KeyConditionExpression: 'userId = :uid',
      ExpressionAttributeValues: { ':uid': userId },
    }));
    const sessions = res.Items ?? [];
    // BatchWrite in chunks of 25
    for (let i = 0; i < sessions.length; i += 25) {
      const chunk = sessions.slice(i, i + 25);
      const { BatchWriteCommand } = await import('@aws-sdk/lib-dynamodb');
      await docClient.send(new BatchWriteCommand({
        RequestItems: {
          [TABLE]: chunk.map((s) => ({ DeleteRequest: { Key: { sessionId: s['sessionId'] } } })),
        },
      }));
    }
  },

  async deleteById(sessionId: string): Promise<void> {
    await docClient.send(new DeleteCommand({ TableName: TABLE, Key: { sessionId } }));
  },
};
