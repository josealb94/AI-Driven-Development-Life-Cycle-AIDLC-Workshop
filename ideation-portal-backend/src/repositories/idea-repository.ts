import {
  GetCommand, PutCommand, UpdateCommand, QueryCommand,
} from '@aws-sdk/lib-dynamodb';
import { docClient } from '../shared/dynamodb-client';
import { Idea, IdeaStatus } from '../types/idea';

const TABLE = process.env.IDEAS_TABLE ?? 'ideation-ideas';
const STATUS_INDEX = 'status-submittedAt-index';
const AUTHOR_INDEX = 'author-index';
const DEPT_INDEX = 'department-index';

export const ideaRepository = {
  async create(idea: Idea): Promise<void> {
    await docClient.send(new PutCommand({
      TableName: TABLE,
      Item: idea,
      ConditionExpression: 'attribute_not_exists(ideaId)',
    }));
  },

  async findById(ideaId: string): Promise<Idea | null> {
    const res = await docClient.send(new GetCommand({ TableName: TABLE, Key: { ideaId } }));
    return (res.Item as Idea) ?? null;
  },

  async update(ideaId: string, fields: Partial<Omit<Idea, 'ideaId' | 'createdAt'>>): Promise<Idea> {
    const entries = Object.entries({ ...fields, updatedAt: new Date().toISOString() });
    const updateExpr = 'SET ' + entries.map((_, i) => `#f${i} = :v${i}`).join(', ');
    const names = Object.fromEntries(entries.map(([k], i) => [`#f${i}`, k]));
    const values = Object.fromEntries(entries.map(([, v], i) => [`:v${i}`, v]));
    const res = await docClient.send(new UpdateCommand({
      TableName: TABLE,
      Key: { ideaId },
      UpdateExpression: updateExpr,
      ExpressionAttributeNames: names,
      ExpressionAttributeValues: values,
      ReturnValues: 'ALL_NEW',
    }));
    return res.Attributes as Idea;
  },

  async submitIdea(ideaId: string): Promise<Idea> {
    const now = new Date().toISOString();
    const res = await docClient.send(new UpdateCommand({
      TableName: TABLE,
      Key: { ideaId },
      UpdateExpression: 'SET #status = :submitted, submittedAt = :now, updatedAt = :now',
      ConditionExpression: '#status = :draft',
      ExpressionAttributeNames: { '#status': 'status' },
      ExpressionAttributeValues: { ':submitted': 'submitted', ':draft': 'draft', ':now': now },
      ReturnValues: 'ALL_NEW',
    }));
    return res.Attributes as Idea;
  },

  async listFeed(opts: {
    statuses: IdeaStatus[];
    categoryId?: string;
    department?: string;
    page: number;
    limit: number;
  }): Promise<{ items: Idea[]; total: number }> {
    // Query each status and merge — DynamoDB doesn't support IN on GSI PK
    const allItems: Idea[] = [];
    for (const status of opts.statuses) {
      let keyCondition = '#status = :status';
      const names: Record<string, string> = { '#status': 'status' };
      const values: Record<string, unknown> = { ':status': status };

      let filterExpr: string | undefined;
      if (opts.categoryId) {
        filterExpr = 'categoryId = :cat';
        values[':cat'] = opts.categoryId;
      }
      if (opts.department) {
        filterExpr = filterExpr
          ? `${filterExpr} AND department = :dept`
          : 'department = :dept';
        values[':dept'] = opts.department;
      }

      const res = await docClient.send(new QueryCommand({
        TableName: TABLE,
        IndexName: STATUS_INDEX,
        KeyConditionExpression: keyCondition,
        FilterExpression: filterExpr,
        ExpressionAttributeNames: names,
        ExpressionAttributeValues: values,
        ScanIndexForward: false, // newest first
      }));
      allItems.push(...((res.Items ?? []) as Idea[]));
    }

    // Sort merged results by submittedAt DESC
    allItems.sort((a, b) => (b.submittedAt ?? '').localeCompare(a.submittedAt ?? ''));
    const start = (opts.page - 1) * opts.limit;
    return { items: allItems.slice(start, start + opts.limit), total: allItems.length };
  },

  async listByAuthor(authorId: string): Promise<Idea[]> {
    const res = await docClient.send(new QueryCommand({
      TableName: TABLE,
      IndexName: AUTHOR_INDEX,
      KeyConditionExpression: 'authorId = :aid',
      ExpressionAttributeValues: { ':aid': authorId },
    }));
    return (res.Items ?? []) as Idea[];
  },

  async addCoAuthor(ideaId: string, userId: string): Promise<void> {
    await docClient.send(new UpdateCommand({
      TableName: TABLE,
      Key: { ideaId },
      UpdateExpression: 'ADD coAuthorIds :uid SET updatedAt = :now',
      ExpressionAttributeValues: {
        ':uid': new Set([userId]),
        ':now': new Date().toISOString(),
      },
    }));
  },

  async removeCoAuthor(ideaId: string, userId: string): Promise<void> {
    await docClient.send(new UpdateCommand({
      TableName: TABLE,
      Key: { ideaId },
      UpdateExpression: 'DELETE coAuthorIds :uid SET updatedAt = :now',
      ExpressionAttributeValues: {
        ':uid': new Set([userId]),
        ':now': new Date().toISOString(),
      },
    }));
  },
};
