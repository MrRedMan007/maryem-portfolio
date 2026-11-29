import type { Profile } from '@/types/database';
import { getSupabaseClient } from '@/lib/supabase';
import {
  deleteAvatarObject,
  uploadAvatarImage,
} from '@/services/storage.service';

export async function getAcademicProfile(): Promise<Profile | null> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .order('created_at', { ascending: true })
    .limit(1)
    .maybeSingle();

  if (error) {
    throw new Error('Impossible de charger le profil académique.');
  }
  return data;
}

export interface SaveProfileInput {
  userId: string;
  existingProfile: Profile | null;
  full_name: string;
  specialty: string;
  institution: string;
  biography: string;
  academic_background: string;
  avatarFile?: File | null;
  removeAvatar?: boolean;
}

export async function saveAcademicProfile(
  input: SaveProfileInput,
): Promise<Profile> {
  const supabase = getSupabaseClient();
  const oldAvatarPath = input.existingProfile?.avatar_path ?? null;

  let uploadedAvatarPath: string | null = null;
  let nextAvatarPath: string | null = oldAvatarPath;

  if (input.avatarFile) {
    uploadedAvatarPath = await uploadAvatarImage(input.avatarFile);
    nextAvatarPath = uploadedAvatarPath;
  } else if (input.removeAvatar) {
    nextAvatarPath = null;
  }

  const payload = {
    full_name: input.full_name.trim(),
    specialty: input.specialty.trim() || 'Management et Comptabilité',
    institution: input.institution.trim(),
    biography: input.biography.trim(),
    academic_background: input.academic_background.trim(),
    avatar_path: nextAvatarPath,
  };

  let savedProfile: Profile;

  if (input.existingProfile) {
    const { data, error } = await supabase
      .from('profiles')
      .update(payload)
      .eq('id', input.existingProfile.id)
      .select('*')
      .single();

    if (error || !data) {
      if (uploadedAvatarPath) {
        await deleteAvatarObject(uploadedAvatarPath).catch(() => undefined);
      }
      throw new Error('Impossible d’enregistrer les modifications du profil.');
    }
    savedProfile = data;
  } else {
    const { data, error } = await supabase
      .from('profiles')
      .insert({
        user_id: input.userId,
        ...payload,
      })
      .select('*')
      .single();

    if (error || !data) {
      if (uploadedAvatarPath) {
        await deleteAvatarObject(uploadedAvatarPath).catch(() => undefined);
      }
      throw new Error('Impossible de créer le profil académique.');
    }
    savedProfile = data;
  }

  // Nettoyage de l'ancienne photo après succès en base
  if (oldAvatarPath && oldAvatarPath !== nextAvatarPath) {
    await deleteAvatarObject(oldAvatarPath).catch(() => undefined);
  }

  return savedProfile;
}
