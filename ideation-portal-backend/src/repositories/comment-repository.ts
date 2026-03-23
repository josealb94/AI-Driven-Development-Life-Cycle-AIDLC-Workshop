import { PutCommand, QueryCommand, GetCommand, DeleteCommand } from '@aws-sdk/lib-dynamodb';
import { docClient } from '../shared/dynamodb-client';
import { Comment } from '../types/idea';

const TABLE = process.env.COMMENTS_TABLE ?? 'ideation-comments';
const IDEA_INDEX = 'idea-createdAt-index';

export const commentRepository = {
  async create(comment: Comment): Promise<void> {
    await docClient.send(new PutCommand({ TableName: TABLE, Item: comment }));
  },

  async findById(commentId: string): Promise<Comment | null> {
    const res = await docClient.send(new GetCommand({ TableName: TABLE, Key: { commentId } }));
    return (res.Item as Comment) ?? null;
  },

  async listByIdeaId(ideaId: string): Promise<Comment[]> {
    const res = await docClient.send(new QueryCommand({
      TableName: TABLE,
      IndexName: IDEA_INDEX,
      KeyConditionExpression: 'ideaId = :iid',
      ExpressionAttributeValues: { ':iid': ideaId },
      ScanIndexForward: true, // oldest first
    }));
    return (res.Items ?? []) as Comment[];
  },

  async delete(commentId: string): Promise<void> {
    await docClient.send(new DeleteCommand({ TableName: TABLE, Key: { commentId } }));
  },
};
