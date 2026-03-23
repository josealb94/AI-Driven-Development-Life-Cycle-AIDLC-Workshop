import { BatchWriteCommand, QueryCommand, GetCommand } from '@aws-sdk/lib-dynamodb';
import { docClient } from '../shared/dynamodb-client';
import { CycleAssignment } from '../types/cycle';

const TABLE = process.env.CYCLE_ASSIGNMENTS_TABLE ?? 'ideation-cycle-assignments';
const CYCLE_INDEX = 'cycle-index';
const PANEL_MEMBER_INDEX = 'panelMember-cycle-index';

export const cycleAssignmentRepository = {
  async createBatch(assignments: CycleAssignment[]): Promise<void> {
    // DynamoDB BatchWrite supports max 25 items per call
    const chunks: CycleAssignment[][] = [];
    for (let i = 0; i < assignments.length; i += 25) {
      chunks.push(assignments.slice(i, i + 25));
    }
    for (const chunk of chunks) {
      await docClient.send(new BatchWriteCommand({
        RequestItems: {
          [TABLE]: chunk.map((a) => ({ PutRequest: { Item: a } })),
        },
      }));
    }
  },

  async getByCycle(cycleId: string): Promise<CycleAssignment[]> {
    const res = await docClient.send(new QueryCommand({
      TableName: TABLE,
      IndexName: CYCLE_INDEX,
      KeyConditionExpression: 'cycleId = :cid',
      ExpressionAttributeValues: { ':cid': cycleId },
    }));
    return (res.Items ?? []) as CycleAssignment[];
  },

  async getByPanelMember(panelMemberId: string): Promise<CycleAssignment[]> {
    const res = await docClient.send(new QueryCommand({
      TableName: TABLE,
      IndexName: PANEL_MEMBER_INDEX,
      KeyConditionExpression: 'panelMemberId = :pid',
      ExpressionAttributeValues: { ':pid': panelMemberId },
    }));
    return (res.Items ?? []) as CycleAssignment[];
  },

  async isAssigned(cycleId: string, ideaId: string, panelMemberId: string): Promise<boolean> {
    const assignmentId = `${cycleId}#${ideaId}#${panelMemberId}`;
    const res = await docClient.send(new GetCommand({ TableName: TABLE, Key: { assignmentId } }));
    return !!res.Item;
  },

  async countPanelMembersForCycle(cycleId: string): Promise<number> {
    const assignments = await cycleAssignmentRepository.getByCycle(cycleId);
    const unique = new Set(assignments.map((a) => a.panelMemberId));
    return unique.size;
  },
};
