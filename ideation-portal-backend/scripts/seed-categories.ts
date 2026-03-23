/**
 * Seeds default idea categories into DynamoDB.
 * Run once per environment: npm run seed
 */
import { PutCommand } from '@aws-sdk/lib-dynamodb';
import { dynamoDb } from '../src/shared/dynamodb-client';
import { v4 as uuidv4 } from 'uuid';

const TABLE = process.env.CATEGORIES_TABLE ?? 'ideation-categories-dev';

const DEFAULT_CATEGORIES = [
  'Technology & Innovation',
  'Process Improvement',
  'Customer Experience',
  'People & Culture',
  'Cost Reduction',
  'Other',
];

async function seed(): Promise<void> {
  for (const name of DEFAULT_CATEGORIES) {
    await dynamoDb.send(new PutCommand({
      TableName: TABLE,
      Item: {
        categoryId: uuidv4(),
        name,
        active: true,
        createdAt: new Date().toISOString(),
      },
      ConditionExpression: 'attribute_not_exists(categoryId)',
    }));
    process.stdout.write(`Seeded: ${name}\n`);
  }
  process.stdout.write('Seed complete.\n');
}

seed().catch((err) => {
  process.stderr.write(`Seed failed: ${(err as Error).message}\n`);
  process.exit(1);
});
