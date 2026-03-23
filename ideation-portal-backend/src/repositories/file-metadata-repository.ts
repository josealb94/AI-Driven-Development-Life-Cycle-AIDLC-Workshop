import { PutCommand, QueryCommand } from '@aws-sdk/lib-dynamodb';
import { docClient } from '../shared/dynamodb-client';
import { FileMetadata } from '../types/idea';

const TABLE = process.env.FILE_METADATA_TABLE ?? 'ideation-file-metadata';
const IDEA_INDEX = 'idea-index';

export const fileMetadataRepository = {
  async create(metadata: FileMetadata): Promise<void> {
    await docClient.send(new PutCommand({ TableName: TABLE, Item: metadata }));
  },

  async listByIdeaId(ideaId: string): Promise<FileMetadata[]> {
    const res = await docClient.send(new QueryCommand({
      TableName: TABLE,
      IndexName: IDEA_INDEX,
      KeyConditionExpression: 'ideaId = :iid',
      ExpressionAttributeValues: { ':iid': ideaId },
    }));
    return (res.Items ?? []) as FileMetadata[];
  },

  async countByIdeaId(ideaId: string): Promise<number> {
    const res = await docClient.send(new QueryCommand({
      TableName: TABLE,
      IndexName: IDEA_INDEX,
      KeyConditionExpression: 'ideaId = :iid',
      ExpressionAttributeValues: { ':iid': ideaId },
      Select: 'COUNT',
    }));
    return res.Count ?? 0;
  },
};
