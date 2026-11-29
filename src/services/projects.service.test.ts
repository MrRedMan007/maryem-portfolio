import { describe, expect, it } from 'vitest';
import { computeProjectStats } from '@/services/projects.service';
import type { Project } from '@/types/database';

function makeProject(partial: Partial<Project>): Project {
  return {
    id: partial.id ?? '00000000-0000-0000-0000-000000000001',
    title: partial.title ?? 'Projet test',
    description: partial.description ?? '',
    file_path: partial.file_path ?? 'projects/test.pdf',
    original_filename: partial.original_filename ?? 'test.pdf',
    file_size: partial.file_size ?? 1024,
    created_by: partial.created_by ?? '00000000-0000-0000-0000-000000000099',
    created_at: partial.created_at ?? '2026-01-10T10:00:00Z',
    updated_at: partial.updated_at ?? '2026-01-10T10:00:00Z',
  };
}

describe('computeProjectStats', () => {
  it('retourne des statistiques nulles quand aucun projet n’existe', () => {
    expect(computeProjectStats([])).toEqual({
      totalProjects: 0,
      totalStorageBytes: 0,
      latestAddedAt: null,
    });
  });

  it('calcule exactement le total, l’espace utilisé et la date la plus récente', () => {
    const stats = computeProjectStats([
      makeProject({
        id: '1',
        file_size: 1_500_000,
        created_at: '2026-02-01T09:00:00Z',
      }),
      makeProject({
        id: '2',
        file_size: 2_500_000,
        created_at: '2026-05-14T15:30:00Z',
      }),
    ]);

    expect(stats.totalProjects).toBe(2);
    expect(stats.totalStorageBytes).toBe(4_000_000);
    expect(stats.latestAddedAt).toBe('2026-05-14T15:30:00Z');
  });
});
