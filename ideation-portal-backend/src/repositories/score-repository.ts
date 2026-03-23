import { PutCommand, QueryCommand, UpdateCommand } from '@aws-sdk/lib-dynamodb';
import { ConditionalCheckFailedException } from '@aws-sdk/client-dynamodb';
import { docClient } from '../shared/dynamodb-client';
import { Score } from '../types/score';
import { AppError } from '../middleware/error-handler';

const TABLE = process.env.SCORES_TABLE ?? 'ideation-scores';
const CYCLE_IDEA_INDEX = 'cycle-idea-index';
const PANEL_MEMBER_INDEX = 'panel-member-index';

export const scoreRepository = {
  async create(score: Score): Promise<void> {
    try {
      await docClient.send(new PutCommand({
        TableName: TABLE,
        Item: score,
        ConditionExpression: 'attribute_not_exists(scoreId)',
      }));
    } catch (err) {
      if (err instanceof ConditionalCheckFailedException) {
        throw new AppError(409, 'Score already submitted for this idea in this cycle.');
      }
      throw err;
    }
  },

  async findByCycleAndIdea(cycleId: string, ideaId: string): Promise<Score[]> {
    const res = await docClient.send(new QueryCommand({
      TableName: TABLE,
      IndexName: CYCLE_IDEA_INDEX,
      KeyConditionExpression: 'cycleId = :cid AND ideaId = :iid',
      ExpressionAttributeValues: { ':cid': cycleId, ':iid': ideaId },
    }));
    return (res.Items ?? []) as Score[];
  },

  async findByPanelMemberAndCycle(panelMemberId: string, cycleId: string): Promise<Score[]> {
    const res = await docClient.send(new QueryCommand({
      TableName: TABLE,
      IndexName: PANEL_MEMBER_INDEX,
      KeyConditionExpression: 'panelMemberId = :pid AND cycleId = :cid',
      ExpressionAttributeValues: { ':pid': panelMemberId, ':cid': cycleId },
    }));
    return (res.Items ?? []) as Score[];
  },

  async countByCycleAndIdea(cycleId: string, ideaId: string): Promise<number> {
    const res = await docClient.send(new QueryCommand({
      TableName: TABLE,
      IndexName: CYCLE_IDEA_INDEX,
      KeyConditionExpression: 'cycleId = :cid AND ideaId = :iid',
      ExpressionAttributeValues: { ':cid': cycleId, ':iid': ideaId },
      Select: 'COUNT',
    }));
    return res.Count ?? 0;
  },

  async updateVisibility(scoreId: string, visible: boolean): Promise<void> {
    await docClient.send(new UpdateCommand({
      TableName: TABLE,
      Key: { scoreId },
      UpdateExpression: 'SET visible = :v',
      ExpressionAttributeValues: { ':v': visible },
    }));
  },

  async resetSubmission(scoreId: string): Promise<void> {
    // Admin unlock: mark score as not visible so panel member can re-score
    // The panel member re-submits by creating a new score record after admin deletes old one
    // Here we just mark visible=false; the service layer handles the full unlock flow
    await docClient.send(new UpdateCommand({
      TableName: TABLE,
      Key: { scoreId },
      UpdateExpression: 'SET visible = :false',
      ExpressionAttributeValues: { ':false': false },
    }));
  },
};
