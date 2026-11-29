import { describe, expect, it } from 'vitest';
import { formatDateFr, formatFileSize, getInitials } from '@/lib/utils';

describe('utils', () => {
  it('formate correctement les tailles de fichiers en français', () => {
    expect(formatFileSize(0)).toBe('0 o');
    expect(formatFileSize(512)).toBe('512 o');
    expect(formatFileSize(2048)).toBe('2,0 Ko');
    expect(formatFileSize(5 * 1024 * 1024)).toBe('5,00 Mo');
  });

  it('formate les dates en français', () => {
    expect(formatDateFr('2026-03-15T12:00:00Z')).toContain('2026');
    expect(formatDateFr('date-invalide')).toBe('Date inconnue');
  });

  it('extrait les initiales proprement', () => {
    expect(getInitials('Maryem Benali')).toBe('MB');
    expect(getInitials('Maryem')).toBe('MA');
    expect(getInitials('')).toBe('M');
  });
});
