import type { Project } from '@/types/database';
import { getSupabaseClient } from '@/lib/supabase';
import {
  deleteProjectDocumentObject,
  uploadProjectDocumentWithProgress,
} from '@/services/storage.service';

export interface ProjectStats {
  totalProjects: number;
  totalStorageBytes: number;
  latestAddedAt: string | null;
}

export function computeProjectStats(projects: Project[]): ProjectStats {
  if (projects.length === 0) {
    return {
      totalProjects: 0,
      totalStorageBytes: 0,
      latestAddedAt: null,
    };
  }

  let totalStorageBytes = 0;
  let latestTimestamp = 0;
  let latestAddedAt: string | null = null;

  for (const project of projects) {
    totalStorageBytes += Number(project.file_size) || 0;
    const ts = new Date(project.created_at).getTime();
    if (!Number.isNaN(ts) && ts > latestTimestamp) {
      latestTimestamp = ts;
      latestAddedAt = project.created_at;
    }
  }

  return {
    totalProjects: projects.length,
    totalStorageBytes,
    latestAddedAt,
  };
}

export async function listProjects(): Promise<Project[]> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('projects')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    throw new Error('Impossible de charger la liste des projets.');
  }
  return data ?? [];
}

export async function getProjectById(id: string): Promise<Project | null> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('projects')
    .select('*')
    .eq('id', id)
    .maybeSingle();

  if (error) {
    throw new Error('Impossible de charger ce projet.');
  }
  return data;
}

export interface CreateProjectInput {
  title: string;
  description: string;
  file: File;
  userId: string;
  onProgress?: (percentage: number) => void;
}

export async function createProject(
  input: CreateProjectInput,
): Promise<Project> {
  const supabase = getSupabaseClient();

  const uploaded = await uploadProjectDocumentWithProgress(
    input.file,
    input.onProgress,
  );

  const { data, error } = await supabase
    .from('projects')
    .insert({
      title: input.title.trim(),
      description: input.description.trim(),
      file_path: uploaded.filePath,
      original_filename: uploaded.originalFilename,
      file_size: uploaded.fileSize,
      created_by: input.userId,
    })
    .select('*')
    .single();

  if (error || !data) {
    // Nettoyage du fichier orphelin si l'insertion en base échoue
    await deleteProjectDocumentObject(uploaded.filePath).catch(() => undefined);
    throw new Error(
      'Impossible d’enregistrer le projet. Vérifiez vos permissions et réessayez.',
    );
  }

  return data;
}

export interface UpdateProjectInput {
  existingProject: Project;
  title: string;
  description: string;
  replacementFile?: File | null;
  onProgress?: (percentage: number) => void;
}

export async function updateProject(
  input: UpdateProjectInput,
): Promise<Project> {
  const supabase = getSupabaseClient();
  const { existingProject, title, description, replacementFile, onProgress } =
    input;

  let newUpload: {
    filePath: string;
    originalFilename: string;
    fileSize: number;
  } | null = null;

  if (replacementFile) {
    newUpload = await uploadProjectDocumentWithProgress(
      replacementFile,
      onProgress,
    );
  }

  const updatePayload = newUpload
    ? {
        title: title.trim(),
        description: description.trim(),
        file_path: newUpload.filePath,
        original_filename: newUpload.originalFilename,
        file_size: newUpload.fileSize,
      }
    : {
        title: title.trim(),
        description: description.trim(),
      };

  const { data, error } = await supabase
    .from('projects')
    .update(updatePayload)
    .eq('id', existingProject.id)
    .select('*')
    .single();

  if (error || !data) {
    // Si la mise à jour échoue, on supprime le nouveau fichier pour ne pas laisser d'orphelin
    if (newUpload) {
      await deleteProjectDocumentObject(newUpload.filePath).catch(
        () => undefined,
      );
    }
    throw new Error(
      'Impossible de mettre à jour le projet. Veuillez réessayer.',
    );
  }

  // Nettoyage sécurisé de l'ancien document uniquement après réussite du nouvel upload ET de la mise à jour DB
  if (newUpload && existingProject.file_path !== newUpload.filePath) {
    await deleteProjectDocumentObject(existingProject.file_path).catch(
      () => undefined,
    );
  }

  return data;
}

export async function deleteProject(project: Project): Promise<void> {
  const supabase = getSupabaseClient();
  const { error } = await supabase
    .from('projects')
    .delete()
    .eq('id', project.id);

  if (error) {
    throw new Error('Impossible de supprimer ce projet.');
  }

  // Nettoyage sécurisé du document associé dans le stockage privé
  await deleteProjectDocumentObject(project.file_path).catch(() => undefined);
}
