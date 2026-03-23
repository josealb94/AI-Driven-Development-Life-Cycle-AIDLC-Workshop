import { GetCommand, PutCommand, UpdateCommand } from '@aws-sdk/lib-dynamodb';
import { docClient } from '../shared/dynamodb-client';
import { BlindLiftStatus } from '../types/score';

const TABLE = process.env.BLIND_LIFT_TABLE ?? 'ideation-blind-lift-status';

export const blindLiftRepository = {
  async get(cycleId: string, ideaId: string): Promise<BlindLiftStatus | null> {
    const res = await docClient.send(new GetCommand({
      TableName: TABLE,
      Key: { cycleId, ideaId },
    }));
    return (res.Item as BlindLiftStatus) ?? null;
  },

  async initialize(cycleId: string, ideaId: string): Promise<void> {
    const record: BlindLiftStatus = {
      cycleId,
      ideaId,
      lifted: false,
      updatedAt: new Date().toISOString(),
    };
    await docClient.send(new PutCommand({
      TableName: TABLE,
      Item: record,
      ConditionExpression: 'attribute_not_exists(cycleId)',
    }));
  },

  async setLifted(
    cycleId: string,
    ideaId: string,
    aggregated: { feasibilityAvg: number; impactAvg: number; innovationAvg: number; totalScore: number },
  ): Promise<void> {
    await docClient.send(new UpdateCommand({
      TableName: TABLE,
      Key: { cycleId, ideaId },
      UpdateExpression: 'SET lifted = :true, feasibilityAvg = :fa, impactAvg = :ia, innovationAvg = :ina, totalScore = :ts, updatedAt = :now',
      ConditionExpression: 'lifted = :false',  // idempotency guard
      ExpressionAttributeValues: {
        ':true': true,
        ':false': false,
        ':fa': aggregated.feasibilityAvg,
        ':ia': aggregated.impactAvg,
        ':ina': aggregated.innovationAvg,
        ':ts': aggregated.totalScore,
        ':now': new Date().toISOString(),
      },
    }));
  },

  async resetLifted(cycleId: string, ideaId: string): Promise<void> {
    await docClient.send(new UpdateCommand({
      TableName: TABLE,
      Key: { cycleId, ideaId },
      UpdateExpression: 'SET lifted = :false, updatedAt = :now REMOVE feasibilityAvg, impactAvg, innovationAvg, totalScore',
      ExpressionAttributeValues: {
        ':false': false,
        ':now': new Date().toISOString(),
      },
    }));
  },
};
