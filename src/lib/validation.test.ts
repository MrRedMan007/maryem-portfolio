import { describe, expect, it } from 'vitest';
import {
  loginSchema,
  profileSchema,
  projectSchema,
  resetPasswordSchema,
  validateAvatarFile,
  validatePdfFile,
} from '@/lib/validation';

function makeFile(
  bytes: number[] | string,
  name: string,
  type: string,
): File {
  const payload =
    typeof bytes === 'string'
      ? new TextEncoder().encode(bytes)
      : new Uint8Array(bytes);
  return new File([payload], name, { type });
}

describe('validatePdfFile', () => {
  it('accepte un vrai fichier PDF avec signature binaire %PDF-', async () => {
    const file = makeFile('%PDF-1.7\n%contenu valide', 'rapport.pdf', 'application/pdf');
    const result = await validatePdfFile(file);
    expect(result.valid).toBe(true);
    expect(result.error).toBeUndefined();
  });

  it('rejette un fichier renommé en .pdf dont le contenu n’est pas un PDF', async () => {
    const fakePdf = makeFile('<html>not a pdf</html>', 'piege.pdf', 'application/pdf');
    const result = await validatePdfFile(fakePdf);
    expect(result.valid).toBe(false);
    expect(result.error).toMatch(/PDF authentique/i);
  });

  it('rejette un fichier sans extension .pdf', async () => {
    const wrongExt = makeFile('%PDF-1.7\n', 'document.docx', 'application/pdf');
    const result = await validatePdfFile(wrongExt);
    expect(result.valid).toBe(false);
    expect(result.error).toMatch(/Seuls les fichiers PDF/i);
  });

  it('rejette un fichier qui dépasse la taille maximale configurée', async () => {
    const file = makeFile('%PDF-1.7\n1234567890', 'volumineux.pdf', 'application/pdf');
    const result = await validatePdfFile(file, 10);
    expect(result.valid).toBe(false);
    expect(result.error).toMatch(/taille maximale/i);
  });

  it('rejette un fichier vide', async () => {
    const empty = makeFile('', 'vide.pdf', 'application/pdf');
    const result = await validatePdfFile(empty);
    expect(result.valid).toBe(false);
    expect(result.error).toMatch(/vide/i);
  });
});

describe('validateAvatarFile', () => {
  it('accepte une image PNG valide', async () => {
    const png = makeFile([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0], 'photo.png', 'image/png');
    const result = await validateAvatarFile(png);
    expect(result.valid).toBe(true);
  });

  it('rejette une image falsifiée', async () => {
    const spoof = makeFile('plain text masquerading as png', 'photo.png', 'image/png');
    const result = await validateAvatarFile(spoof);
    expect(result.valid).toBe(false);
  });
});

describe('Schémas de validation Zod', () => {
  it('valide les champs de connexion', () => {
    expect(
      loginSchema.safeParse({ email: 'test@example.fr', password: 'secret' }).success,
    ).toBe(true);
    expect(
      loginSchema.safeParse({ email: 'invalide', password: '' }).success,
    ).toBe(false);
  });

  it('vérifie la correspondance des mots de passe lors de la réinitialisation', () => {
    expect(
      resetPasswordSchema.safeParse({
        password: 'Password123!',
        confirmPassword: 'Password123!',
      }).success,
    ).toBe(true);
    expect(
      resetPasswordSchema.safeParse({
        password: 'Password123!',
        confirmPassword: 'AutrePassword',
      }).success,
    ).toBe(false);
  });

  it('valide les champs projet et profil', () => {
    expect(
      projectSchema.safeParse({ title: 'Audit comptable', description: '' }).success,
    ).toBe(true);
    expect(
      projectSchema.safeParse({ title: '   ', description: 'test' }).success,
    ).toBe(false);
    expect(
      profileSchema.safeParse({
        full_name: '',
        specialty: 'Management et Comptabilité',
        institution: '',
        biography: '',
        academic_background: '',
      }).success,
    ).toBe(true);
  });
});
