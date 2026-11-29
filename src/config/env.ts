export const STORAGE_BUCKETS = {
  ACADEMIC_PROJECTS: 'academic-projects',
  PROFILE_AVATARS: 'profile-avatars',
} as const;

const PLACEHOLDER_URL_FRAGMENTS = [
  'your_project_ref',
  'your-project-ref',
  'your_project',
  'your-project',
  'votre-projet',
  'votre_projet',
  'project-ref',
  'project_ref',
  'example',
  'placeholder',
  'changeme',
  'replace-me',
  'replace_me',
];

const PLACEHOLDER_KEY_FRAGMENTS = [
  'your_publishable_key',
  'your-publishable-key',
  'your_anon_key',
  'your-anon-key',
  'votre-cle-publishable',
  'votre_cle_publishable',
  'publishable_key',
  'anon_key',
  'placeholder',
  'changeme',
  'replace_me',
  'replace-me',
  'example',
];

const SUPABASE_HOST_REGEX = /^[a-z0-9](?:[a-z0-9-]{1,61}[a-z0-9])?\.supabase\.co$/i;
const MODERN_PUBLISHABLE_KEY_REGEX = /^sb_publishable_[A-Za-z0-9_-]{16,}$/;
const BASE64URL_SEGMENT_REGEX = /^[A-Za-z0-9_-]+$/;

function decodeBase64UrlJson(segment: string): Record<string, unknown> | null {
  if (!BASE64URL_SEGMENT_REGEX.test(segment)) {
    return null;
  }
  try {
    const normalized = segment.replace(/-/g, '+').replace(/_/g, '/');
    const padLength = (4 - (normalized.length % 4)) % 4;
    const padded = normalized + '='.repeat(padLength);
    const decoded = atob(padded);
    const parsed: unknown = JSON.parse(decoded);
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return parsed as Record<string, unknown>;
    }
    return null;
  } catch {
    return null;
  }
}

export function validateSupabaseUrl(rawUrl: string): {
  valid: boolean;
  error: string | null;
} {
  const url = rawUrl.trim();
  if (!url) {
    return {
      valid: false,
      error:
        'La variable VITE_SUPABASE_URL est manquante dans .env.local. Renseignez l’URL HTTPS de votre projet Supabase.',
    };
  }

  if (/[<>'"\s]/.test(url)) {
    return {
      valid: false,
      error:
        'L’URL Supabase (VITE_SUPABASE_URL) contient des caractères invalides ou une valeur d’exemple.',
    };
  }

  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return {
      valid: false,
      error:
        'L’URL Supabase (VITE_SUPABASE_URL) n’est pas une URL valide. Format attendu : https://<project-ref>.supabase.co.',
    };
  }

  if (parsed.protocol !== 'https:') {
    return {
      valid: false,
      error:
        'L’URL Supabase (VITE_SUPABASE_URL) doit impérativement utiliser le protocole HTTPS.',
    };
  }

  if (
    parsed.username ||
    parsed.password ||
    parsed.search ||
    parsed.hash ||
    (parsed.pathname !== '/' && parsed.pathname !== '')
  ) {
    return {
      valid: false,
      error:
        'L’URL Supabase (VITE_SUPABASE_URL) doit correspondre uniquement à l’origine du projet (https://<project-ref>.supabase.co).',
    };
  }

  const hostLower = parsed.hostname.toLowerCase();
  const projectRef = hostLower.endsWith('.supabase.co')
    ? hostLower.slice(0, -'.supabase.co'.length)
    : '';

  if (
    !SUPABASE_HOST_REGEX.test(hostLower) ||
    !projectRef ||
    projectRef.includes('_') ||
    PLACEHOLDER_URL_FRAGMENTS.some((fragment) => hostLower.includes(fragment))
  ) {
    return {
      valid: false,
      error:
        'L’URL Supabase (VITE_SUPABASE_URL) est invalide ou contient encore une valeur d’exemple. Utilisez l’URL réelle de votre projet Supabase (https://<project-ref>.supabase.co).',
    };
  }

  return { valid: true, error: null };
}

export function validateSupabasePublishableKey(rawKey: string): {
  valid: boolean;
  error: string | null;
} {
  const key = rawKey.trim();
  if (!key) {
    return {
      valid: false,
      error:
        'La variable VITE_SUPABASE_PUBLISHABLE_KEY est manquante dans .env.local. Renseignez la clé publique Publishable de votre projet Supabase.',
    };
  }

  if (/[<>'"\s]/.test(key)) {
    return {
      valid: false,
      error:
        'La clé Supabase (VITE_SUPABASE_PUBLISHABLE_KEY) contient des caractères invalides ou une valeur d’exemple.',
    };
  }

  const lowerKey = key.toLowerCase();

  if (lowerKey.startsWith('sb_secret_')) {
    return {
      valid: false,
      error:
        'Clé secrète détectée dans VITE_SUPABASE_PUBLISHABLE_KEY. N’utilisez jamais de clé secrète côté frontend ; utilisez uniquement la clé Publishable (sb_publishable_…).',
    };
  }

  if (PLACEHOLDER_KEY_FRAGMENTS.some((fragment) => lowerKey.includes(fragment))) {
    return {
      valid: false,
      error:
        'La clé Supabase (VITE_SUPABASE_PUBLISHABLE_KEY) contient encore une valeur d’exemple. Remplacez-la par la vraie clé Publishable de votre projet Supabase.',
    };
  }

  // 1. Format moderne Supabase Publishable Key (sb_publishable_...)
  if (key.startsWith('sb_publishable_')) {
    if (MODERN_PUBLISHABLE_KEY_REGEX.test(key)) {
      return { valid: true, error: null };
    }
    return {
      valid: false,
      error:
        'La clé Publishable Supabase (VITE_SUPABASE_PUBLISHABLE_KEY) semble incomplète ou mal formée.',
    };
  }

  // 2. Format legacy Supabase anon JWT (header.payload.signature)
  const segments = key.split('.');
  if (segments.length === 3) {
    const header = decodeBase64UrlJson(segments[0]);
    const payload = decodeBase64UrlJson(segments[1]);
    const signature = segments[2];

    if (
      header &&
      payload &&
      BASE64URL_SEGMENT_REGEX.test(signature) &&
      signature.length >= 20
    ) {
      if (payload.role === 'service_role') {
        return {
          valid: false,
          error:
            'Clé service_role détectée dans VITE_SUPABASE_PUBLISHABLE_KEY. N’utilisez jamais la clé service_role côté frontend ; utilisez uniquement la clé Publishable ou anon.',
        };
      }
      const iss = typeof payload.iss === 'string' ? payload.iss.toLowerCase() : '';
      const validIssuer = !iss || iss.includes('supabase');
      if (payload.role === 'anon' && validIssuer) {
        return { valid: true, error: null };
      }
    }
  }

  return {
    valid: false,
    error:
      'La clé Supabase (VITE_SUPABASE_PUBLISHABLE_KEY) n’est pas reconnue. Utilisez une clé Publishable au format sb_publishable_… ou une clé publique anon JWT valide.',
  };
}

export interface RawSupabaseEnvInput {
  url?: string;
  publishableKey?: string;
  maxPdfSizeMb?: string;
}

export interface AppEnvConfig {
  supabaseUrl: string;
  supabasePublishableKey: string;
  maxPdfSizeMb: number;
  maxPdfSizeBytes: number;
  maxAvatarSizeMb: number;
  maxAvatarSizeBytes: number;
  isSupabaseConfigured: boolean;
  configError: string | null;
}

export function validateSupabaseEnv(input: RawSupabaseEnvInput): AppEnvConfig {
  const supabaseUrl = (input.url ?? '').trim();
  const supabasePublishableKey = (input.publishableKey ?? '').trim();

  const parsedMaxMb = Number((input.maxPdfSizeMb ?? '').trim());
  const maxPdfSizeMb =
    Number.isFinite(parsedMaxMb) && parsedMaxMb > 0 && parsedMaxMb <= 100
      ? parsedMaxMb
      : 20;

  const urlCheck = validateSupabaseUrl(supabaseUrl);
  const keyCheck = validateSupabasePublishableKey(supabasePublishableKey);

  let configError: string | null = null;
  if (!supabaseUrl && !supabasePublishableKey) {
    configError =
      'Les variables VITE_SUPABASE_URL et VITE_SUPABASE_PUBLISHABLE_KEY ne sont pas renseignées dans .env.local.';
  } else if (!urlCheck.valid) {
    configError = urlCheck.error;
  } else if (!keyCheck.valid) {
    configError = keyCheck.error;
  }

  return {
    supabaseUrl,
    supabasePublishableKey,
    maxPdfSizeMb,
    maxPdfSizeBytes: maxPdfSizeMb * 1024 * 1024,
    maxAvatarSizeMb: 5,
    maxAvatarSizeBytes: 5 * 1024 * 1024,
    isSupabaseConfigured: urlCheck.valid && keyCheck.valid,
    configError,
  };
}

const runtimeMetaEnv =
  (import.meta as { env?: Record<string, string | undefined> }).env ?? {};

export const env: Readonly<AppEnvConfig> = Object.freeze(
  validateSupabaseEnv({
    url: runtimeMetaEnv.VITE_SUPABASE_URL,
    publishableKey: runtimeMetaEnv.VITE_SUPABASE_PUBLISHABLE_KEY,
    maxPdfSizeMb: runtimeMetaEnv.VITE_MAX_PDF_SIZE_MB,
  }),
);
