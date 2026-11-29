import { describe, expect, it, vi } from 'vitest';
import {
  AVATAR_STORAGE_PATH_REGEX,
  buildAvatarStoragePath,
  buildPdfStoragePath,
  PDF_STORAGE_PATH_REGEX,
} from '@/services/storage.service';

// Expressions régulières identiques à celles des migrations SQL 001 & 002
const SQL_PDF_REGEX =
  /^projects\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.pdf$/;
const SQL_AVATAR_REGEX =
  /^avatars\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpg|png|webp)$/;

describe('Storage path generation & SQL/RLS regex alignment', () => {
  it('génère des chemins PDF conformes à la regex SQL/Storage', () => {
    for (let i = 0; i < 10; i++) {
      const path = buildPdfStoragePath();
      expect(path).toMatch(PDF_STORAGE_PATH_REGEX);
      expect(path).toMatch(SQL_PDF_REGEX);
    }
  });

  it('génère un UUID v4 valide même sans crypto.randomUUID (fallback getRandomValues)', () => {
    const realCrypto = globalThis.crypto;
    vi.stubGlobal('crypto', {
      getRandomValues: realCrypto.getRandomValues.bind(realCrypto),
      randomUUID: undefined,
    });
    try {
      const pdfPath = buildPdfStoragePath();
      const avatarPath = buildAvatarStoragePath('image/webp');
      expect(pdfPath).toMatch(PDF_STORAGE_PATH_REGEX);
      expect(pdfPath).toMatch(SQL_PDF_REGEX);
      expect(avatarPath).toMatch(AVATAR_STORAGE_PATH_REGEX);
      expect(avatarPath).toMatch(SQL_AVATAR_REGEX);
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('génère des chemins avatar conformes pour JPG, PNG et WebP', () => {
    expect(buildAvatarStoragePath('image/jpeg')).toMatch(SQL_AVATAR_REGEX);
    expect(buildAvatarStoragePath('image/png')).toMatch(SQL_AVATAR_REGEX);
    expect(buildAvatarStoragePath('image/webp')).toMatch(SQL_AVATAR_REGEX);
  });

  it('rejette toute tentative de path traversal ou extension non autorisée', () => {
    expect('projects/../secret.pdf').not.toMatch(SQL_PDF_REGEX);
    expect('projects/subdir/file.pdf').not.toMatch(SQL_PDF_REGEX);
    expect('projects/not-a-uuid.pdf').not.toMatch(SQL_PDF_REGEX);
    expect('projects/ABCDEF12-1234-4123-8123-1234567890AB.pdf').not.toMatch(
      SQL_PDF_REGEX,
    );
    expect('avatars/not-a-uuid.svg').not.toMatch(SQL_AVATAR_REGEX);
    expect('avatars/../hack.png').not.toMatch(SQL_AVATAR_REGEX);
  });

  it('maintient une correspondance exacte entre les regex client et SQL', () => {
    expect(PDF_STORAGE_PATH_REGEX.source).toBe(SQL_PDF_REGEX.source);
    expect(AVATAR_STORAGE_PATH_REGEX.source).toBe(SQL_AVATAR_REGEX.source);
  });
});
