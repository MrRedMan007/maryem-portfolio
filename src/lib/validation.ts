import { z } from 'zod';
import { env } from '@/config/env';

export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, 'Veuillez saisir votre adresse e-mail.')
    .email('Veuillez saisir une adresse e-mail valide.'),
  password: z
    .string()
    .min(1, 'Veuillez saisir votre mot de passe.'),
});

export const forgotPasswordSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, 'Veuillez saisir votre adresse e-mail.')
    .email('Veuillez saisir une adresse e-mail valide.'),
});

export const resetPasswordSchema = z
  .object({
    password: z
      .string()
      .min(8, 'Le mot de passe doit contenir au moins 8 caractères.')
      .max(128, 'Le mot de passe est trop long.'),
    confirmPassword: z.string().min(1, 'Veuillez confirmer votre mot de passe.'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Les mots de passe ne correspondent pas.',
    path: ['confirmPassword'],
  });

export const projectSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, 'Le titre du projet est requis.')
    .max(200, 'Le titre ne doit pas dépasser 200 caractères.'),
  description: z
    .string()
    .trim()
    .max(5000, 'La description ne doit pas dépasser 5 000 caractères.'),
});

export const profileSchema = z.object({
  full_name: z
    .string()
    .trim()
    .max(160, 'Le nom complet ne doit pas dépasser 160 caractères.'),
  specialty: z
    .string()
    .trim()
    .min(1, 'La spécialité est requise.')
    .max(160, 'La spécialité ne doit pas dépasser 160 caractères.'),
  institution: z
    .string()
    .trim()
    .max(200, 'Le nom de l’établissement ne doit pas dépasser 200 caractères.'),
  biography: z
    .string()
    .trim()
    .max(4000, 'La présentation personnelle ne doit pas dépasser 4 000 caractères.'),
  academic_background: z
    .string()
    .trim()
    .max(4000, 'Le parcours académique ne doit pas dépasser 4 000 caractères.'),
});

export interface FileValidationResult {
  valid: boolean;
  error?: string;
}

const PDF_MAGIC_HEADER = [0x25, 0x50, 0x44, 0x46, 0x2d]; // %PDF-

async function readLeadingBytes(file: File, count: number): Promise<Uint8Array> {
  const slice = file.slice(0, count);
  if (typeof slice.arrayBuffer === 'function') {
    const buffer = await slice.arrayBuffer();
    return new Uint8Array(buffer);
  }
  return new Promise<Uint8Array>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (reader.result instanceof ArrayBuffer) {
        resolve(new Uint8Array(reader.result));
      } else {
        reject(new Error('Impossible de lire le fichier.'));
      }
    };
    reader.onerror = () => reject(new Error('Impossible de lire le fichier.'));
    reader.readAsArrayBuffer(slice);
  });
}

export async function validatePdfFile(
  file: File,
  maxBytes: number = env.maxPdfSizeBytes,
): Promise<FileValidationResult> {
  if (!file) {
    return { valid: false, error: 'Veuillez sélectionner un document PDF.' };
  }

  const lowerName = file.name.toLowerCase();
  if (!lowerName.endsWith('.pdf')) {
    return {
      valid: false,
      error: 'Format non pris en charge. Seuls les fichiers PDF (.pdf) sont acceptés.',
    };
  }

  if (file.type && file.type !== 'application/pdf') {
    return {
      valid: false,
      error: 'Le type de fichier détecté n’est pas un document PDF valide.',
    };
  }

  if (file.size <= 0) {
    return {
      valid: false,
      error: 'Le fichier sélectionné est vide.',
    };
  }

  if (file.size > maxBytes) {
    const maxMb = Math.round((maxBytes / (1024 * 1024)) * 10) / 10;
    return {
      valid: false,
      error: `Le fichier dépasse la taille maximale autorisée (${maxMb} Mo).`,
    };
  }

  // Vérification de la signature binaire réelle (%PDF-) pour ne pas se fier uniquement à l'extension
  try {
    const bytes = await readLeadingBytes(file, PDF_MAGIC_HEADER.length);
    const hasMagicHeader =
      bytes.length >= PDF_MAGIC_HEADER.length &&
      PDF_MAGIC_HEADER.every((byte, idx) => bytes[idx] === byte);

    if (!hasMagicHeader) {
      return {
        valid: false,
        error:
          'Le contenu du fichier ne correspond pas à un document PDF authentique.',
      };
    }
  } catch {
    return {
      valid: false,
      error: 'Impossible de vérifier le contenu du fichier sélectionné.',
    };
  }

  return { valid: true };
}

const ALLOWED_AVATAR_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
]);

export async function validateAvatarFile(
  file: File,
  maxBytes: number = env.maxAvatarSizeBytes,
): Promise<FileValidationResult> {
  if (!file) {
    return { valid: false, error: 'Veuillez sélectionner une image.' };
  }

  if (!ALLOWED_AVATAR_TYPES.has(file.type)) {
    return {
      valid: false,
      error: 'Formats acceptés : JPG, PNG ou WebP uniquement.',
    };
  }

  if (file.size <= 0 || file.size > maxBytes) {
    const maxMb = Math.round((maxBytes / (1024 * 1024)) * 10) / 10;
    return {
      valid: false,
      error: `L’image doit faire moins de ${maxMb} Mo.`,
    };
  }

  try {
    const bytes = await readLeadingBytes(file, 12);
    const isJpeg = bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
    const isPng =
      bytes[0] === 0x89 &&
      bytes[1] === 0x50 &&
      bytes[2] === 0x4e &&
      bytes[3] === 0x47;
    const isWebp =
      bytes[0] === 0x52 &&
      bytes[1] === 0x49 &&
      bytes[2] === 0x46 &&
      bytes[3] === 0x46 &&
      bytes[8] === 0x57 &&
      bytes[9] === 0x45 &&
      bytes[10] === 0x42 &&
      bytes[11] === 0x50;

    if (!isJpeg && !isPng && !isWebp) {
      return {
        valid: false,
        error: 'Le contenu du fichier ne correspond pas à une image valide.',
      };
    }
  } catch {
    return {
      valid: false,
      error: 'Impossible de lire le fichier image.',
    };
  }

  return { valid: true };
}
