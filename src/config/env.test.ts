import { describe, expect, it } from 'vitest';
import {
  validateSupabaseEnv,
  validateSupabasePublishableKey,
  validateSupabaseUrl,
} from '@/config/env';

function makeFakeJwt(payload: Record<string, unknown>): string {
  const encode = (obj: Record<string, unknown>) =>
    btoa(JSON.stringify(obj))
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/g, '');
  const header = encode({ alg: 'HS256', typ: 'JWT' });
  const body = encode(payload);
  const signature = 'abcdefghijklmnopqrstuvwxyz0123456789ABCDEF';
  return `${header}.${body}.${signature}`;
}

const VALID_URL = 'https://abcdefghijklmnop1234.supabase.co';
const VALID_PUBLISHABLE_KEY =
  'sb_publishable_AbCdEfGhIjKlMnOpQrStUvWxYz0123456789';
const VALID_LEGACY_ANON_JWT = makeFakeJwt({
  iss: 'supabase',
  ref: 'abcdefghijklmnop1234',
  role: 'anon',
  iat: 1700000000,
  exp: 2000000000,
});
const FORBIDDEN_SERVICE_ROLE_JWT = makeFakeJwt({
  iss: 'supabase',
  ref: 'abcdefghijklmnop1234',
  role: 'service_role',
  iat: 1700000000,
  exp: 2000000000,
});

describe('validateSupabaseUrl', () => {
  it('accepte une URL HTTPS Supabase valide', () => {
    const result = validateSupabaseUrl(VALID_URL);
    expect(result.valid).toBe(true);
    expect(result.error).toBeNull();
  });

  it('rejette les valeurs vides et les placeholders anglais/français', () => {
    const placeholders = [
      '',
      'https://YOUR_PROJECT_REF.supabase.co',
      'https://your_project_ref.supabase.co',
      'https://your-project-ref.supabase.co',
      'https://votre-projet.supabase.co',
      'https://example.supabase.co',
      'https://<project-ref>.supabase.co',
    ];
    for (const candidate of placeholders) {
      const res = validateSupabaseUrl(candidate);
      expect(res.valid, `Devrait rejeter ${candidate}`).toBe(false);
      expect(res.error).toBeTruthy();
      if (candidate) {
        expect(res.error).not.toContain(candidate);
      }
    }
  });

  it('rejette les URLs non-HTTPS, non-Supabase ou avec chemin/paramètres', () => {
    const invalids = [
      'http://abcdefghijklmnop1234.supabase.co',
      'https://supabase.co',
      'https://mon-domaine.fr',
      'https://abcdefghijklmnop1234.supabase.co/rest/v1',
      'https://abcdefghijklmnop1234.supabase.co?foo=bar',
      'pas-une-url',
    ];
    for (const candidate of invalids) {
      expect(validateSupabaseUrl(candidate).valid).toBe(false);
    }
  });
});

describe('validateSupabasePublishableKey', () => {
  it('accepte une clé moderne au format sb_publishable_', () => {
    const res = validateSupabasePublishableKey(VALID_PUBLISHABLE_KEY);
    expect(res.valid).toBe(true);
    expect(res.error).toBeNull();
  });

  it('accepte une clé legacy anon JWT valide', () => {
    const res = validateSupabasePublishableKey(VALID_LEGACY_ANON_JWT);
    expect(res.valid).toBe(true);
    expect(res.error).toBeNull();
  });

  it('rejette les placeholders et formats inconnus sans jamais exposer la valeur', () => {
    const invalids = [
      '',
      'YOUR_PUBLISHABLE_KEY',
      'your_publishable_key',
      'votre-cle-publishable-supabase',
      'sb_publishable_your_publishable_key_12345',
      'sb_publishable_short',
      'random_20_char_value',
    ];
    for (const candidate of invalids) {
      const res = validateSupabasePublishableKey(candidate);
      expect(res.valid, `Devrait rejeter ${candidate}`).toBe(false);
      expect(res.error).toBeTruthy();
      if (candidate) {
        expect(res.error).not.toContain(candidate);
      }
    }
  });

  it('rejette explicitement les clés secrètes (sb_secret_ et service_role JWT) sans fuite', () => {
    const secretKey = 'sb_secret_VerySecretValueShouldNeverBePrinted123456';
    const resSecret = validateSupabasePublishableKey(secretKey);
    expect(resSecret.valid).toBe(false);
    expect(resSecret.error).toMatch(/secrète/i);
    expect(resSecret.error).not.toContain(secretKey);

    const resService = validateSupabasePublishableKey(FORBIDDEN_SERVICE_ROLE_JWT);
    expect(resService.valid).toBe(false);
    expect(resService.error).toMatch(/service_role/i);
    expect(resService.error).not.toContain(FORBIDDEN_SERVICE_ROLE_JWT);
  });
});

describe('validateSupabaseEnv', () => {
  it('valide une configuration complète et calcule les tailles maximales', () => {
    const result = validateSupabaseEnv({
      url: VALID_URL,
      publishableKey: VALID_PUBLISHABLE_KEY,
      maxPdfSizeMb: '25',
    });
    expect(result.isSupabaseConfigured).toBe(true);
    expect(result.configError).toBeNull();
    expect(result.maxPdfSizeMb).toBe(25);
    expect(result.maxPdfSizeBytes).toBe(25 * 1024 * 1024);
  });

  it('applique 20 Mo par défaut si VITE_MAX_PDF_SIZE_MB est absent ou invalide', () => {
    const missing = validateSupabaseEnv({
      url: VALID_URL,
      publishableKey: VALID_LEGACY_ANON_JWT,
    });
    expect(missing.isSupabaseConfigured).toBe(true);
    expect(missing.maxPdfSizeMb).toBe(20);

    const outOfRange = validateSupabaseEnv({
      url: VALID_URL,
      publishableKey: VALID_LEGACY_ANON_JWT,
      maxPdfSizeMb: '500',
    });
    expect(outOfRange.maxPdfSizeMb).toBe(20);
  });

  it('retourne une erreur française claire si la configuration est invalide', () => {
    const bothMissing = validateSupabaseEnv({});
    expect(bothMissing.isSupabaseConfigured).toBe(false);
    expect(bothMissing.configError).toMatch(/VITE_SUPABASE_URL/);

    const badKey = validateSupabaseEnv({
      url: VALID_URL,
      publishableKey: 'YOUR_PUBLISHABLE_KEY',
    });
    expect(badKey.isSupabaseConfigured).toBe(false);
    expect(badKey.configError).toMatch(/valeur d’exemple/i);
  });
});
