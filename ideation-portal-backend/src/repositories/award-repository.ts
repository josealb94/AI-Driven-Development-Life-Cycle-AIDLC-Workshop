import { PutCommand, QueryCommand, ScanCommand } from '@aws-sdk/lib-dynamodb';
import { docClient } from '../shared/dynamodb-client';
import { Award } from '../types/award';

const TABLE = process.env.AWARDS_TABLE ?? 'ideation-awards';
const RECIPIENT_INDEX = 'recipient-index';

export const awardRepository = {
  async create(award: Award): Promise<void> {
    await docClient.send(new PutCommand({
      TableName: TABLE,
      Item: award,
      ConditionExpression: 'attribute_not_exists(awardId)',
    }));
  },

  async getByCycle(cycleId: string): Promise<Award[]> {
    const res = await docClient.send(new QueryCommand({
      TableName: TABLE,
      KeyConditionExpression: 'cycleId = :cid',
      ExpressionAttributeValues: { ':cid': cycleId },
    }));
    return (res.Items ?? []) as Award[];
  },

  async getByRecipient(recipientId: string): Promise<Award[]> {
    const res = await docClient.send(new QueryCommand({
      TableName: TABLE,
      IndexName: RECIPIENT_INDEX,
      KeyConditionExpression: 'recipientId = :rid',
      ExpressionAttributeValues: { ':rid': recipientId },
    }));
    return (res.Items ?? []) as Award[];
  },

  async listAll(cycleId?: string): Promise<Award[]> {
    if (cycleId) return awardRepository.getByCycle(cycleId);
    // Full scan for recognition wall — acceptable given low award volume
    const res = await docClient.send(new ScanCommand({ TableName: TABLE }));
    const items = (res.Items ?? []) as Award[];
    return items.sort((a, b) => b.awardedAt.localeCompare(a.awardedAt));
  },
};
