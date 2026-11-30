import * as tus from 'tus-js-client';
import { env, STORAGE_BUCKETS } from '@/config/env';
import { getSupabaseClient } from '@/lib/supabase';
import {
  getDocumentFormat,
  PROJECT_DOCUMENT_PATH_REGEX,
} from '@/lib/documents';
import { validateAvatarFile, validateDocumentFile } from '@/lib/validation';

export const PDF_STORAGE_PATH_REGEX =
  /^projects\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.pdf$/;

export const DOCUMENT_STORAGE_PATH_REGEX = PROJECT_DOCUMENT_PATH_REGEX;

export const AVATAR_STORAGE_PATH_REGEX =
  /^avatars\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpg|png|webp)$/;

function generateUniqueId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID().toLowerCase();
  }
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  // RFC 4122 version 4 UUID bits
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

export function buildProjectDocumentPath(filename: string): string {
  const format = getDocumentFormat(filename);
  if (!format) {
    throw new Error('Format de document non pris en charge.');
  }
  return `projects/${generateUniqueId()}.${format.ext}`;
}

export function buildPdfStoragePath(): string {
  return buildProjectDocumentPath('document.pdf');
}

export function buildAvatarStoragePath(mimeType: string): string {
  const ext =
    mimeType === 'image/png'
      ? 'png'
      : mimeType === 'image/webp'
        ? 'webp'
        : 'jpg';
  return `avatars/${generateUniqueId()}.${ext}`;
}

export interface UploadDocumentResult {
  filePath: string;
  originalFilename: string;
  fileSize: number;
}

export async function uploadProjectDocumentWithProgress(
  file: File,
  onProgress?: (percentage: number) => void,
): Promise<UploadDocumentResult> {
  const validation = await validateDocumentFile(file);
  if (!validation.valid) {
    throw new Error(validation.error ?? 'Document invalide.');
  }

  const format = getDocumentFormat(file.name);
  if (!format) {
    throw new Error('Format de document non pris en charge.');
  }

  const supabase = getSupabaseClient();
  const {
    data: { session },
    error: sessionError,
  } = await supabase.auth.getSession();

  if (sessionError || !session?.access_token) {
    throw new Error('Votre session a expiré. Veuillez vous reconnecter.');
  }

  const filePath = buildProjectDocumentPath(file.name);
  const endpoint = `${env.supabaseUrl.replace(/\/+$/, '')}/storage/v1/upload/resumable`;

  await new Promise<void>((resolve, reject) => {
    const upload = new tus.Upload(file, {
      endpoint,
      retryDelays: [0, 1500, 3000, 5000],
      chunkSize: 6 * 1024 * 1024,
      removeFingerprintOnSuccess: true,
      headers: {
        authorization: `Bearer ${session.access_token}`,
        apikey: env.supabasePublishableKey,
        'x-upsert': 'false',
      },
      uploadDataDuringCreation: true,
      metadata: {
        bucketName: STORAGE_BUCKETS.ACADEMIC_PROJECTS,
        objectName: filePath,
        contentType: format.mime,
        cacheControl: '3600',
      },
      onError(error) {
        const message = error.message || '';
        if (
          message.includes('403') ||
          message.toLowerCase().includes('unauthorized')
        ) {
          reject(
            new Error(
              'Action non autorisée. Seule l’administratrice peut téléverser des documents.',
            ),
          );
          return;
        }
        if (message.includes('413')) {
          reject(
            new Error(
              `Le fichier dépasse la limite autorisée (${env.maxPdfSizeMb} Mo).`,
            ),
          );
          return;
        }
        if (message.includes('415') || message.toLowerCase().includes('mime')) {
          reject(
            new Error(
              'Ce format de document n’est pas encore activé dans le stockage Supabase.',
            ),
          );
          return;
        }
        reject(
          new Error(
            'Échec du téléversement du document. Vérifiez votre connexion et réessayez.',
          ),
        );
      },
      onProgress(bytesUploaded, bytesTotal) {
        if (bytesTotal > 0 && onProgress) {
          const pct = Math.min(
            100,
            Math.round((bytesUploaded / bytesTotal) * 100),
          );
          onProgress(pct);
        }
      },
      onSuccess() {
        onProgress?.(100);
        resolve();
      },
    });

    upload.start();
  });

  return {
    filePath,
    originalFilename: file.name,
    fileSize: file.size,
  };
}

export const uploadPdfWithProgress = uploadProjectDocumentWithProgress;

export async function downloadDocumentBlob(filePath: string): Promise<Blob> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.storage
    .from(STORAGE_BUCKETS.ACADEMIC_PROJECTS)
    .download(filePath);

  if (error || !data) {
    throw new Error(
      'Impossible de récupérer le document. Vérifiez vos droits d’accès ou votre connexion.',
    );
  }
  return data;
}

export const downloadPdfBlob = downloadDocumentBlob;

export function triggerBlobDownload(blob: Blob, filename: string): void {
  const safeName = filename.trim() || 'document';
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = safeName;
  link.rel = 'noopener noreferrer';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 10000);
}

export async function deleteProjectDocumentObject(
  filePath: string,
): Promise<void> {
  const supabase = getSupabaseClient();
  const { error } = await supabase.storage
    .from(STORAGE_BUCKETS.ACADEMIC_PROJECTS)
    .remove([filePath]);

  if (error) {
    throw new Error('Impossible de supprimer l’ancien fichier du stockage.');
  }
}

export const deletePdfObject = deleteProjectDocumentObject;

export async function uploadAvatarImage(file: File): Promise<string> {
  const validation = await validateAvatarFile(file);
  if (!validation.valid) {
    throw new Error(validation.error ?? 'Image invalide.');
  }

  const supabase = getSupabaseClient();
  const avatarPath = buildAvatarStoragePath(file.type);

  const { error } = await supabase.storage
    .from(STORAGE_BUCKETS.PROFILE_AVATARS)
    .upload(avatarPath, file, {
      contentType: file.type,
      cacheControl: '3600',
      upsert: false,
    });

  if (error) {
    throw new Error(
      'Impossible d’enregistrer la photo de profil. Veuillez réessayer.',
    );
  }

  return avatarPath;
}

export async function downloadAvatarBlob(avatarPath: string): Promise<Blob> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.storage
    .from(STORAGE_BUCKETS.PROFILE_AVATARS)
    .download(avatarPath);

  if (error || !data) {
    throw new Error('Impossible de charger la photo de profil.');
  }
  return data;
}

export async function deleteAvatarObject(avatarPath: string): Promise<void> {
  const supabase = getSupabaseClient();
  await supabase.storage
    .from(STORAGE_BUCKETS.PROFILE_AVATARS)
    .remove([avatarPath]);
}
