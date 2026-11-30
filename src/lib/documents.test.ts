import { describe, expect, it } from 'vitest';
import {
  getDocumentFormat,
  getShortFormatBadge,
  parseCsvToRows,
  PROJECT_DOCUMENT_PATH_REGEX,
} from '@/lib/documents';
import { validateDocumentFile } from '@/lib/validation';
import { buildProjectDocumentPath } from '@/services/storage.service';

function makeFile(bytes: number[] | string, name: string, type = ''): File {
  const payload =
    typeof bytes === 'string'
      ? new TextEncoder().encode(bytes)
      : new Uint8Array(bytes);
  return new File([payload], name, { type });
}

describe('documents helper & multi-format validation', () => {
  it('reconnaît les formats académiques supportés et génère des chemins UUID conformes', () => {
    const names = [
      'rapport.pdf',
      'memoire.docx',
      'budget.xlsx',
      'donnees.csv',
      'soutenance.pptx',
      'notes.txt',
      'resume.md',
      'schema.png',
    ];
    for (const name of names) {
      expect(getDocumentFormat(name)).not.toBeNull();
      const path = buildProjectDocumentPath(name);
      expect(path).toMatch(PROJECT_DOCUMENT_PATH_REGEX);
    }
    expect(getShortFormatBadge('memoire.docx')).toBe('DOCX');
    expect(getShortFormatBadge('donnees.csv')).toBe('CSV');
  });

  it('rejette les formats dangereux (.exe, .html, .js, .svg)', async () => {
    const dangerous = [
      makeFile('MZ', 'virus.exe'),
      makeFile('<script>alert(1)</script>', 'page.html'),
      makeFile('<svg onload="alert(1)"></svg>', 'icon.svg'),
      makeFile('console.log(1)', 'script.js'),
    ];
    for (const f of dangerous) {
      const res = await validateDocumentFile(f);
      expect(res.valid).toBe(false);
    }
  });

  it('valide les signatures binaires DOCX/XLSX/PPTX (ZIP), CSV, TXT, PNG et rejette les faux fichiers', async () => {
    const validDocx = makeFile([0x50, 0x4b, 0x03, 0x04, 0x14, 0x00], 'cours.docx');
    const fakeDocx = makeFile('plain text not a zip', 'cours.docx');
    const validCsv = makeFile('Nom;Note\nMaryem;18\n', 'notes.csv');
    const binaryCsv = makeFile([0x41, 0x00, 0x42], 'fake.csv');
    const validPng = makeFile([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a], 'chart.png');

    expect((await validateDocumentFile(validDocx)).valid).toBe(true);
    expect((await validateDocumentFile(fakeDocx)).valid).toBe(false);
    expect((await validateDocumentFile(validCsv)).valid).toBe(true);
    expect((await validateDocumentFile(binaryCsv)).valid).toBe(false);
    expect((await validateDocumentFile(validPng)).valid).toBe(true);
  });

  it('parse correctement les CSV avec virgules ou points-virgules (Excel FR)', () => {
    expect(parseCsvToRows('Matière;Note\nStudy Skills;18\nComptabilité;17')).toEqual([
      ['Matière', 'Note'],
      ['Study Skills', '18'],
      ['Comptabilité', '17'],
    ]);
    expect(parseCsvToRows('Name,"Note, detail"\nMaryem,"Très bien, 19"')).toEqual([
      ['Name', 'Note, detail'],
      ['Maryem', 'Très bien, 19'],
    ]);
  });
});
