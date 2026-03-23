import { S3Client } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { PutObjectCommand } from '@aws-sdk/client-s3';

const s3 = new S3Client({ region: process.env.AWS_REGION ?? 'us-east-1' });

const ATTACHMENTS_BUCKET = process.env.ATTACHMENTS_BUCKET ?? '';
const PRESIGNED_URL_EXPIRES_IN = 300; // 5 minutes

/**
 * Generates a presigned PUT URL for direct browser-to-S3 upload.
 * The backend never proxies file content.
 */
export async function generatePresignedUploadUrl(
  fileKey: string,
  contentType: string,
): Promise<string> {
  const command = new PutObjectCommand({
    Bucket: ATTACHMENTS_BUCKET,
    Key: fileKey,
    ContentType: contentType,
  });
  return getSignedUrl(s3, command, { expiresIn: PRESIGNED_URL_EXPIRES_IN });
}
