import type { AppRole } from '@/types/database';
import { getSupabaseClient } from '@/lib/supabase';

export function mapAuthErrorToFrench(message: string): string {
  const normalized = message.toLowerCase();
  if (normalized.includes('invalid login credentials')) {
    return 'Adresse e-mail ou mot de passe incorrect.';
  }
  if (normalized.includes('email not confirmed')) {
    return 'Votre adresse e-mail n’a pas encore été confirmée.';
  }
  if (normalized.includes('too many requests') || normalized.includes('rate limit')) {
    return 'Trop de tentatives. Veuillez patienter quelques instants avant de réessayer.';
  }
  if (normalized.includes('network') || normalized.includes('fetch')) {
    return 'Impossible de joindre le serveur. Vérifiez votre connexion Internet.';
  }
  if (normalized.includes('same password') || normalized.includes('different from the old password')) {
    return 'Le nouveau mot de passe doit être différent de l’ancien.';
  }
  if (normalized.includes('password should be at least')) {
    return 'Le mot de passe doit contenir au moins 8 caractères.';
  }
  return 'Une erreur est survenue lors de l’authentification. Veuillez réessayer.';
}

export async function signInWithEmail(email: string, password: string) {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.auth.signInWithPassword({
    email: email.trim(),
    password,
  });

  if (error) {
    throw new Error(mapAuthErrorToFrench(error.message));
  }
  return data;
}

export async function signOutUser(): Promise<void> {
  const supabase = getSupabaseClient();
  const { error } = await supabase.auth.signOut();
  if (error) {
    throw new Error('Impossible de fermer la session. Veuillez réessayer.');
  }
}

export async function requestPasswordReset(email: string): Promise<void> {
  const supabase = getSupabaseClient();
  const redirectTo = `${window.location.origin}/reset-password`;
  const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
    redirectTo,
  });
  if (error) {
    throw new Error(mapAuthErrorToFrench(error.message));
  }
}

export async function updateUserPassword(newPassword: string): Promise<void> {
  const supabase = getSupabaseClient();
  const { error } = await supabase.auth.updateUser({
    password: newPassword,
  });
  if (error) {
    throw new Error(mapAuthErrorToFrench(error.message));
  }
}

export async function fetchCurrentUserRole(): Promise<AppRole | null> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.rpc('get_my_role');
  if (error) {
    throw new Error(
      'Impossible de vérifier vos droits d’accès. Vérifiez que la base de données est correctement configurée.',
    );
  }
  if (data === 'admin' || data === 'teacher') {
    return data;
  }
  return null;
}
