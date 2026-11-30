export type SupportedDocumentExtension =
  | 'pdf'
  | 'docx'
  | 'doc'
  | 'xlsx'
  | 'xls'
  | 'csv'
  | 'pptx'
  | 'ppt'
  | 'odt'
  | 'ods'
  | 'odp'
  | 'txt'
  | 'md'
  | 'rtf'
  | 'png'
  | 'jpg'
  | 'jpeg'
  | 'webp';

export type DocumentCategory =
  | 'pdf'
  | 'word'
  | 'spreadsheet'
  | 'presentation'
  | 'text'
  | 'image';

export interface DocumentFormatSpec {
  ext: SupportedDocumentExtension;
  mime: string;
  label: string;
  category: DocumentCategory;
  supportsInlinePreview: boolean;
}

export const DOCUMENT_FORMATS: Record<
  SupportedDocumentExtension,
  DocumentFormatSpec
> = {
  pdf: {
    ext: 'pdf',
    mime: 'application/pdf',
    label: 'PDF',
    category: 'pdf',
    supportsInlinePreview: true,
  },
  docx: {
    ext: 'docx',
    mime: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    label: 'Word (DOCX)',
    category: 'word',
    supportsInlinePreview: true,
  },
  doc: {
    ext: 'doc',
    mime: 'application/msword',
    label: 'Word (DOC)',
    category: 'word',
    supportsInlinePreview: false,
  },
  xlsx: {
    ext: 'xlsx',
    mime: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    label: 'Excel (XLSX)',
    category: 'spreadsheet',
    supportsInlinePreview: true,
  },
  xls: {
    ext: 'xls',
    mime: 'application/vnd.ms-excel',
    label: 'Excel (XLS)',
    category: 'spreadsheet',
    supportsInlinePreview: false,
  },
  csv: {
    ext: 'csv',
    mime: 'text/csv',
    label: 'CSV',
    category: 'spreadsheet',
    supportsInlinePreview: true,
  },
  pptx: {
    ext: 'pptx',
    mime: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    label: 'PowerPoint (PPTX)',
    category: 'presentation',
    supportsInlinePreview: true,
  },
  ppt: {
    ext: 'ppt',
    mime: 'application/vnd.ms-powerpoint',
    label: 'PowerPoint (PPT)',
    category: 'presentation',
    supportsInlinePreview: false,
  },
  odt: {
    ext: 'odt',
    mime: 'application/vnd.oasis.opendocument.text',
    label: 'OpenDocument (ODT)',
    category: 'word',
    supportsInlinePreview: true,
  },
  ods: {
    ext: 'ods',
    mime: 'application/vnd.oasis.opendocument.spreadsheet',
    label: 'OpenDocument (ODS)',
    category: 'spreadsheet',
    supportsInlinePreview: true,
  },
  odp: {
    ext: 'odp',
    mime: 'application/vnd.oasis.opendocument.presentation',
    label: 'OpenDocument (ODP)',
    category: 'presentation',
    supportsInlinePreview: true,
  },
  txt: {
    ext: 'txt',
    mime: 'text/plain',
    label: 'Texte (TXT)',
    category: 'text',
    supportsInlinePreview: true,
  },
  md: {
    ext: 'md',
    mime: 'text/markdown',
    label: 'Markdown (MD)',
    category: 'text',
    supportsInlinePreview: true,
  },
  rtf: {
    ext: 'rtf',
    mime: 'application/rtf',
    label: 'RTF',
    category: 'text',
    supportsInlinePreview: true,
  },
  png: {
    ext: 'png',
    mime: 'image/png',
    label: 'Image PNG',
    category: 'image',
    supportsInlinePreview: true,
  },
  jpg: {
    ext: 'jpg',
    mime: 'image/jpeg',
    label: 'Image JPG',
    category: 'image',
    supportsInlinePreview: true,
  },
  jpeg: {
    ext: 'jpeg',
    mime: 'image/jpeg',
    label: 'Image JPEG',
    category: 'image',
    supportsInlinePreview: true,
  },
  webp: {
    ext: 'webp',
    mime: 'image/webp',
    label: 'Image WebP',
    category: 'image',
    supportsInlinePreview: true,
  },
};

export const SUPPORTED_EXTENSIONS = Object.keys(
  DOCUMENT_FORMATS,
) as SupportedDocumentExtension[];

export const DOCUMENT_ACCEPT_ATTRIBUTE = SUPPORTED_EXTENSIONS.map(
  (ext) => `.${ext}`,
).join(',');

export const PROJECT_DOCUMENT_PATH_REGEX =
  /^projects\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(pdf|docx|doc|xlsx|xls|csv|pptx|ppt|odt|ods|odp|txt|md|rtf|png|jpg|jpeg|webp)$/;

export function extractFileExtension(filenameOrPath: string): string | null {
  const clean = filenameOrPath.trim().toLowerCase();
  const lastDot = clean.lastIndexOf('.');
  if (lastDot <= 0 || lastDot === clean.length - 1) {
    return null;
  }
  return clean.slice(lastDot + 1);
}

export function getDocumentFormat(
  filenameOrPath: string,
): DocumentFormatSpec | null {
  const ext = extractFileExtension(filenameOrPath);
  if (!ext || !(ext in DOCUMENT_FORMATS)) {
    return null;
  }
  return DOCUMENT_FORMATS[ext as SupportedDocumentExtension];
}

export function getShortFormatBadge(filenameOrPath: string): string {
  const ext = extractFileExtension(filenameOrPath);
  if (!ext) return 'DOC';
  return ext.toUpperCase();
}

export function parseCsvToRows(text: string): string[][] {
  const rows: string[][] = [];
  const normalized = text.replace(/^\uFEFF/, '');
  // Auto-détection du séparateur (, ou ;) courant en français/Excel
  const firstLine = normalized.split(/\r?\n/, 1)[0] ?? '';
  const commaCount = (firstLine.match(/,/g) ?? []).length;
  const semiCount = (firstLine.match(/;/g) ?? []).length;
  const delimiter = semiCount > commaCount ? ';' : ',';

  let currentRow: string[] = [];
  let currentField = '';
  let inQuotes = false;

  for (let i = 0; i < normalized.length; i++) {
    const ch = normalized[i];
    if (inQuotes) {
      if (ch === '"') {
        if (normalized[i + 1] === '"') {
          currentField += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        currentField += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === delimiter) {
      currentRow.push(currentField);
      currentField = '';
    } else if (ch === '\r' || ch === '\n') {
      if (ch === '\r' && normalized[i + 1] === '\n') {
        i++;
      }
      currentRow.push(currentField);
      if (currentRow.some((cell) => cell.trim() !== '')) {
        rows.push(currentRow);
      }
      currentRow = [];
      currentField = '';
    } else {
      currentField += ch;
    }
  }

  if (currentField.length > 0 || currentRow.length > 0) {
    currentRow.push(currentField);
    if (currentRow.some((cell) => cell.trim() !== '')) {
      rows.push(currentRow);
    }
  }

  return rows;
}
