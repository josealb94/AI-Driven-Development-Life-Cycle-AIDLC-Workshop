import { GetCommand, PutCommand, UpdateCommand, QueryCommand } from '@aws-sdk/lib-dynamodb';
import { docClient } from '../shared/dynamodb-client';
import { CoAuthorInvitation, InvitationStatus } from '../types/idea';

const TABLE = process.env.CO_AUTHOR_INVITATIONS_TABLE ?? 'ideation-co-author-invitations';
const IDEA_INVITEE_INDEX = 'idea-invitee-index';

export const coAuthorInvitationRepository = {
  async create(invitation: CoAuthorInvitation): Promise<void> {
    await docClient.send(new PutCommand({ TableName: TABLE, Item: invitation }));
  },

  async findById(invitationId: string): Promise<CoAuthorInvitation | null> {
    const res = await docClient.send(new GetCommand({ TableName: TABLE, Key: { invitationId } }));
    return (res.Item as CoAuthorInvitation) ?? null;
  },

  async findByIdeaAndInvitee(ideaId: string, inviteeId: string): Promise<CoAuthorInvitation | null> {
    const res = await docClient.send(new QueryCommand({
      TableName: TABLE,
      IndexName: IDEA_INVITEE_INDEX,
      KeyConditionExpression: 'ideaId = :iid AND inviteeId = :uid',
      FilterExpression: '#status = :pending',
      ExpressionAttributeNames: { '#status': 'status' },
      ExpressionAttributeValues: { ':iid': ideaId, ':uid': inviteeId, ':pending': 'pending' },
      Limit: 1,
    }));
    return (res.Items?.[0] as CoAuthorInvitation) ?? null;
  },

  async updateStatus(invitationId: string, status: InvitationStatus): Promise<void> {
    await docClient.send(new UpdateCommand({
      TableName: TABLE,
      Key: { invitationId },
      UpdateExpression: 'SET #status = :status',
      ExpressionAttributeNames: { '#status': 'status' },
      ExpressionAttributeValues: { ':status': status },
    }));
  },

  async revokeByIdeaAndInvitee(ideaId: string, inviteeId: string): Promise<void> {
    const inv = await this.findByIdeaAndInvitee(ideaId, inviteeId);
    if (inv) await this.updateStatus(inv.invitationId, 'revoked');
  },
};
