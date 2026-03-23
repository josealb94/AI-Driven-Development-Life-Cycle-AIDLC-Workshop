import { GetCommand, PutCommand, UpdateCommand, QueryCommand } from '@aws-sdk/lib-dynamodb';
import { docClient } from '../shared/dynamodb-client';
import { EvaluationCycle, CycleStatus } from '../types/cycle';

const TABLE = process.env.EVALUATION_CYCLES_TABLE ?? 'ideation-evaluation-cycles';
const STATUS_INDEX = 'status-index';

export const evaluationCycleRepository = {
  async create(cycle: EvaluationCycle): Promise<void> {
    await docClient.send(new PutCommand({
      TableName: TABLE,
      Item: cycle,
      ConditionExpression: 'attribute_not_exists(cycleId)',
    }));
  },

  async findById(cycleId: string): Promise<EvaluationCycle | null> {
    const res = await docClient.send(new GetCommand({ TableName: TABLE, Key: { cycleId } }));
    return (res.Item as EvaluationCycle) ?? null;
  },

  async listByStatus(status: CycleStatus): Promise<EvaluationCycle[]> {
    const res = await docClient.send(new QueryCommand({
      TableName: TABLE,
      IndexName: STATUS_INDEX,
      KeyConditionExpression: '#status = :status',
      ExpressionAttributeNames: { '#status': 'status' },
      ExpressionAttributeValues: { ':status': status },
    }));
    return (res.Items ?? []) as EvaluationCycle[];
  },

  async listAll(): Promise<EvaluationCycle[]> {
    // Fetch all statuses and merge — used for admin list view
    const statuses: CycleStatus[] = ['scheduled', 'open', 'closed', 'archived'];
    const results = await Promise.all(statuses.map((s) => evaluationCycleRepository.listByStatus(s)));
    return results.flat().sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },

  async updateStatus(cycleId: string, status: CycleStatus): Promise<EvaluationCycle> {
    const res = await docClient.send(new UpdateCommand({
      TableName: TABLE,
      Key: { cycleId },
      UpdateExpression: 'SET #status = :status, updatedAt = :now',
      ExpressionAttributeNames: { '#status': 'status' },
      ExpressionAttributeValues: { ':status': status, ':now': new Date().toISOString() },
      ReturnValues: 'ALL_NEW',
    }));
    return res.Attributes as EvaluationCycle;
  },
};
