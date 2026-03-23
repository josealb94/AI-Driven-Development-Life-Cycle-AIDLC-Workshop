import { docClient } from '../shared/dynamodb-client';
import { GetCommand, PutCommand, UpdateCommand, ScanCommand } from '@aws-sdk/lib-dynamodb';
import { Category, CreateCategoryInput, UpdateCategoryInput } from '../types/category';
import { randomUUID } from 'crypto';

const TABLE = process.env.CATEGORIES_TABLE ?? 'ideation-categories';

export const categoryRepository = {
  async create(input: CreateCategoryInput): Promise<Category> {
    const now = new Date().toISOString();
    const category: Category = {
      categoryId: randomUUID(),
      name: input.name,
      description: input.description,
      active: true,
      createdAt: now,
      updatedAt: now,
    };
    await docClient.send(new PutCommand({ TableName: TABLE, Item: category }));
    return category;
  },

  async getById(categoryId: string): Promise<Category | null> {
    const res = await docClient.send(new GetCommand({ TableName: TABLE, Key: { categoryId } }));
    return (res.Item as Category) ?? null;
  },

  async list(includeInactive = false): Promise<Category[]> {
    const res = await docClient.send(new ScanCommand({
      TableName: TABLE,
      ...(includeInactive ? {} : {
        FilterExpression: 'active = :t',
        ExpressionAttributeValues: { ':t': true },
      }),
    }));
    return (res.Items ?? []) as Category[];
  },

  async findByName(name: string): Promise<Category | null> {
    const res = await docClient.send(new ScanCommand({
      TableName: TABLE,
      FilterExpression: 'active = :t AND #n = :name',
      ExpressionAttributeNames: { '#n': 'name' },
      ExpressionAttributeValues: { ':t': true, ':name': name.trim() },
    }));
    return ((res.Items ?? []) as Category[])[0] ?? null;
  },

  async update(categoryId: string, input: UpdateCategoryInput): Promise<Category | null> {
    const now = new Date().toISOString();
    const updates: string[] = ['updatedAt = :u'];
    const names: Record<string, string> = {};
    const values: Record<string, unknown> = { ':u': now };

    if (input.name !== undefined) {
      updates.push('#n = :name');
      names['#n'] = 'name';
      values[':name'] = input.name;
    }
    if (input.description !== undefined) {
      updates.push('description = :desc');
      values[':desc'] = input.description;
    }

    const res = await docClient.send(new UpdateCommand({
      TableName: TABLE,
      Key: { categoryId },
      UpdateExpression: `SET ${updates.join(', ')}`,
      ExpressionAttributeNames: Object.keys(names).length ? names : undefined,
      ExpressionAttributeValues: values,
      ConditionExpression: 'attribute_exists(categoryId)',
      ReturnValues: 'ALL_NEW',
    }));
    return (res.Attributes as Category) ?? null;
  },

  async deactivate(categoryId: string): Promise<void> {
    await docClient.send(new UpdateCommand({
      TableName: TABLE,
      Key: { categoryId },
      UpdateExpression: 'SET active = :f, updatedAt = :u',
      ExpressionAttributeValues: { ':f': false, ':u': new Date().toISOString() },
      ConditionExpression: 'attribute_exists(categoryId)',
    }));
  },
};
