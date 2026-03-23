import { useState } from 'react';
import { apiClient } from '../services/api-client';

const ALLOWED_TYPES = [
  'application/pdf', 'image/jpeg', 'image/png', 'image/gif',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.ms-powerpoint',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
];
const MAX_SIZE = 10 * 1024 * 1024; // 10MB

export interface UploadedFile {
  fileId: string;
  filename: string;
  contentType: string;
  s3Key: string;
}

export function useFileUpload(ideaId: string | null) {
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  async function uploadFile(file: File): Promise<UploadedFile | null> {
    setUploadError(null);

    if (!ALLOWED_TYPES.includes(file.type)) {
      setUploadError('File type not allowed.');
      return null;
    }
    if (file.size > MAX_SIZE) {
      setUploadError('File exceeds 10MB limit.');
      return null;
    }
    if (!ideaId) {
      setUploadError('Save the draft first before uploading files.');
      return null;
    }

    setIsUploading(true);
    try {
      // 1. Get presigned URL from backend
      const { data } = await apiClient.post<{ uploadUrl: string; fileId: string; s3Key: string }>(
        `/ideas/${ideaId}/attachments/upload-url`,
        { filename: file.name, contentType: file.type },
      );

      // 2. Upload directly to S3
      const s3Res = await fetch(data.uploadUrl, {
        method: 'PUT',
        body: file,
        headers: { 'Content-Type': file.type },
      });
      if (!s3Res.ok) throw new Error('Upload to S3 failed.');

      return { fileId: data.fileId, filename: file.name, contentType: file.type, s3Key: data.s3Key };
    } catch (err: unknown) {
      setUploadError((err as Error).message ?? 'Upload failed.');
      return null;
    } finally {
      setIsUploading(false);
    }
  }

  return { uploadFile, isUploading, uploadError };
}
