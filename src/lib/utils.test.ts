import { describe, expect, it } from 'vitest';
import {
  formatDateFr,
  formatFileSize,
  getFrenchGreeting,
  getInitials,
} from '@/lib/utils';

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

  it('retourne Bonjour ou Bonsoir selon l’heure', () => {
    expect(getFrenchGreeting(new Date('2026-11-29T09:00:00'))).toBe('Bonjour');
    expect(getFrenchGreeting(new Date('2026-11-29T17:59:00'))).toBe('Bonjour');
    expect(getFrenchGreeting(new Date('2026-11-29T18:00:00'))).toBe('Bonsoir');
    expect(getFrenchGreeting(new Date('2026-11-29T23:30:00'))).toBe('Bonsoir');
  });
});
