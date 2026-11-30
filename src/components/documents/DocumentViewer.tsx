import { useEffect, useRef, useState } from 'react';
import DOMPurify from 'dompurify';
import JSZip from 'jszip';
import mammoth from 'mammoth';
import readXlsxFile from 'read-excel-file/browser';
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Download,
  FileText,
  Loader2,
  Maximize2,
  RefreshCw,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  getDocumentFormat,
  parseCsvToRows,
} from '@/lib/documents';
import { downloadDocumentBlob } from '@/services/storage.service';
import { PdfViewer } from '@/components/pdf/PdfViewer';
import { Button } from '@/components/ui/button';

interface DocumentViewerProps {
  filePath: string;
  originalFilename: string;
  title: string;
  onDocumentLoaded?: (blob: Blob) => void;
  onDownload?: () => void;
}

interface SpreadsheetSheet {
  name: string;
  rows: string[][];
}

interface SlideContent {
  index: number;
  paragraphs: string[];
}

type ParsedPreview =
  | { kind: 'html'; html: string }
  | { kind: 'sheets'; sheets: SpreadsheetSheet[] }
  | { kind: 'slides'; slides: SlideContent[] }
  | { kind: 'text'; text: string }
  | { kind: 'image'; objectUrl: string }
  | { kind: 'unsupported'; formatLabel: string };

function stripRtfToText(rtf: string): string {
  return rtf
    .replace(/\\par[d]?/g, '\n')
    .replace(/\\tab/g, '\t')
    .replace(/\\'[0-9a-fA-F]{2}/g, (match) => {
      const code = Number.parseInt(match.slice(2), 16);
      return Number.isFinite(code) ? String.fromCharCode(code) : '';
    })
    .replace(/\\[a-z]+-?\d* ?/gi, '')
    .replace(/[{}]/g, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

async function parsePptxSlides(buffer: ArrayBuffer): Promise<SlideContent[]> {
  const zip = await JSZip.loadAsync(buffer);
  const slideEntries = Object.keys(zip.files)
    .filter((name) => /^ppt\/slides\/slide\d+\.xml$/i.test(name))
    .sort((a, b) => {
      const numA = Number(a.match(/slide(\d+)\.xml/i)?.[1] ?? 0);
      const numB = Number(b.match(/slide(\d+)\.xml/i)?.[1] ?? 0);
      return numA - numB;
    });

  const parser = new DOMParser();
  const slides: SlideContent[] = [];

  for (let i = 0; i < slideEntries.length; i++) {
    const xml = await zip.files[slideEntries[i]].async('string');
    const doc = parser.parseFromString(xml, 'application/xml');
    const pNodes = Array.from(doc.getElementsByTagNameNS('*', 'p'));
    const paragraphs: string[] = [];

    for (const p of pNodes) {
      const tNodes = Array.from(p.getElementsByTagNameNS('*', 't'));
      const line = tNodes
        .map((t) => t.textContent ?? '')
        .join('')
        .trim();
      if (line) {
        paragraphs.push(line);
      }
    }

    slides.push({
      index: i + 1,
      paragraphs,
    });
  }

  return slides;
}

async function parseOdtText(buffer: ArrayBuffer): Promise<string> {
  const zip = await JSZip.loadAsync(buffer);
  const contentFile = zip.files['content.xml'];
  if (!contentFile) {
    throw new Error('Contenu ODT introuvable.');
  }
  const xml = await contentFile.async('string');
  const parser = new DOMParser();
  const doc = parser.parseFromString(xml, 'application/xml');
  const nodes = Array.from(doc.getElementsByTagNameNS('*', 'p')).concat(
    Array.from(doc.getElementsByTagNameNS('*', 'h')),
  );
  const text = nodes
    .map((n) => (n.textContent ?? '').trim())
    .filter(Boolean)
    .join('\n\n');
  return text || 'Document vide.';
}

async function parseOdsSheets(buffer: ArrayBuffer): Promise<SpreadsheetSheet[]> {
  const zip = await JSZip.loadAsync(buffer);
  const contentFile = zip.files['content.xml'];
  if (!contentFile) {
    throw new Error('Contenu ODS introuvable.');
  }
  const xml = await contentFile.async('string');
  const parser = new DOMParser();
  const doc = parser.parseFromString(xml, 'application/xml');
  const tables = Array.from(doc.getElementsByTagNameNS('*', 'table'));

  return tables.map((table, idx) => {
    const name = table.getAttribute('table:name') ?? `Feuille ${idx + 1}`;
    const rowNodes = Array.from(table.getElementsByTagNameNS('*', 'table-row'));
    const rows: string[][] = [];

    for (const rowNode of rowNodes.slice(0, 500)) {
      const cells = Array.from(rowNode.getElementsByTagNameNS('*', 'table-cell'));
      const values = cells.map((cell) => (cell.textContent ?? '').trim());
      if (values.some((v) => v !== '')) {
        rows.push(values);
      }
    }

    return { name, rows };
  });
}

async function parseOdpSlides(buffer: ArrayBuffer): Promise<SlideContent[]> {
  const zip = await JSZip.loadAsync(buffer);
  const contentFile = zip.files['content.xml'];
  if (!contentFile) {
    throw new Error('Contenu ODP introuvable.');
  }
  const xml = await contentFile.async('string');
  const parser = new DOMParser();
  const doc = parser.parseFromString(xml, 'application/xml');
  const pages = Array.from(doc.getElementsByTagNameNS('*', 'page'));

  return pages.map((page, idx) => {
    const pNodes = Array.from(page.getElementsByTagNameNS('*', 'p'));
    const paragraphs = pNodes
      .map((p) => (p.textContent ?? '').trim())
      .filter(Boolean);
    return { index: idx + 1, paragraphs };
  });
}

function formatCellValue(cell: unknown): string {
  if (cell === null || cell === undefined) return '';
  if (cell instanceof Date) {
    return new Intl.DateTimeFormat('fr-FR').format(cell);
  }
  return String(cell);
}

export function DocumentViewer({
  filePath,
  originalFilename,
  title,
  onDocumentLoaded,
  onDownload,
}: DocumentViewerProps) {
  const format = getDocumentFormat(filePath) ?? getDocumentFormat(originalFilename);

  if (format?.ext === 'pdf') {
    return (
      <PdfViewer
        filePath={filePath}
        title={title}
        onPdfLoaded={onDocumentLoaded}
      />
    );
  }

  return (
    <NonPdfDocumentViewer
      filePath={filePath}
      originalFilename={originalFilename}
      title={title}
      onDocumentLoaded={onDocumentLoaded}
      onDownload={onDownload}
    />
  );
}

function NonPdfDocumentViewer({
  filePath,
  originalFilename,
  title,
  onDocumentLoaded,
  onDownload,
}: DocumentViewerProps) {
  const onLoadedRef = useRef(onDocumentLoaded);
  useEffect(() => {
    onLoadedRef.current = onDocumentLoaded;
  }, [onDocumentLoaded]);

  const [preview, setPreview] = useState<ParsedPreview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadToken, setReloadToken] = useState(0);
  const [activeSheetIndex, setActiveSheetIndex] = useState(0);
  const [activeSlideIndex, setActiveSlideIndex] = useState(0);
  const [imageZoom, setImageZoom] = useState(1);

  const format = getDocumentFormat(filePath) ?? getDocumentFormat(originalFilename);
  const ext = format?.ext ?? null;
  const formatLabel = format?.label ?? 'Document';

  useEffect(() => {
    let cancelled = false;
    let createdObjectUrl: string | null = null;

    async function loadDocument() {
      setLoading(true);
      setError(null);
      setPreview(null);
      setActiveSheetIndex(0);
      setActiveSlideIndex(0);
      setImageZoom(1);

      try {
        const blob = await downloadDocumentBlob(filePath);
        if (cancelled) return;
        onLoadedRef.current?.(blob);

        if (!ext || ext === 'doc' || ext === 'xls' || ext === 'ppt') {
          setPreview({ kind: 'unsupported', formatLabel });
          return;
        }

        if (ext === 'png' || ext === 'jpg' || ext === 'jpeg' || ext === 'webp') {
          createdObjectUrl = URL.createObjectURL(blob);
          setPreview({ kind: 'image', objectUrl: createdObjectUrl });
          return;
        }

        if (ext === 'txt' || ext === 'md' || ext === 'rtf') {
          const rawText = await blob.text();
          if (cancelled) return;
          const text = ext === 'rtf' ? stripRtfToText(rawText) : rawText;
          setPreview({ kind: 'text', text });
          return;
        }

        if (ext === 'csv') {
          const rawText = await blob.text();
          if (cancelled) return;
          const rows = parseCsvToRows(rawText);
          setPreview({
            kind: 'sheets',
            sheets: [{ name: originalFilename, rows }],
          });
          return;
        }

        if (ext === 'docx') {
          const arrayBuffer = await blob.arrayBuffer();
          if (cancelled) return;
          const result = await mammoth.convertToHtml({ arrayBuffer });
          const cleanHtml = DOMPurify.sanitize(result.value, {
            USE_PROFILES: { html: true },
          });
          setPreview({ kind: 'html', html: cleanHtml });
          return;
        }

        if (ext === 'xlsx') {
          const parsedSheets = await readXlsxFile(blob);
          const sheets: SpreadsheetSheet[] = parsedSheets.map((s) => ({
            name: s.sheet,
            rows: s.data.slice(0, 500).map((row) => row.map(formatCellValue)),
          }));
          if (cancelled) return;
          setPreview({ kind: 'sheets', sheets });
          return;
        }

        if (ext === 'pptx') {
          const buffer = await blob.arrayBuffer();
          if (cancelled) return;
          const slides = await parsePptxSlides(buffer);
          setPreview({ kind: 'slides', slides });
          return;
        }

        if (ext === 'odt') {
          const buffer = await blob.arrayBuffer();
          if (cancelled) return;
          const text = await parseOdtText(buffer);
          setPreview({ kind: 'text', text });
          return;
        }

        if (ext === 'ods') {
          const buffer = await blob.arrayBuffer();
          if (cancelled) return;
          const sheets = await parseOdsSheets(buffer);
          setPreview({ kind: 'sheets', sheets });
          return;
        }

        if (ext === 'odp') {
          const buffer = await blob.arrayBuffer();
          if (cancelled) return;
          const slides = await parseOdpSlides(buffer);
          setPreview({ kind: 'slides', slides });
          return;
        }

        setPreview({ kind: 'unsupported', formatLabel });
      } catch (err) {
        if (cancelled) return;
        setError(
          err instanceof Error
            ? err.message
            : 'Impossible de charger l’aperçu de ce document.',
        );
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void loadDocument();

    return () => {
      cancelled = true;
      if (createdObjectUrl) {
        URL.revokeObjectURL(createdObjectUrl);
      }
    };
  }, [filePath, ext, formatLabel, originalFilename, reloadToken]);

  if (loading) {
    return (
      <div className="flex min-h-[380px] flex-col items-center justify-center gap-3 rounded-2xl border border-border-soft bg-surface p-8 text-charbon-soft shadow-card">
        <Loader2 className="h-7 w-7 animate-spin text-rose-deep" />
        <p className="text-sm font-medium">
          Chargement de l’aperçu ({formatLabel})…
        </p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex min-h-[340px] flex-col items-center justify-center gap-3 rounded-2xl border border-border-soft bg-surface p-8 text-center shadow-card">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-danger-soft text-danger">
          <AlertCircle className="h-6 w-6" />
        </div>
        <p className="font-serif text-xl font-semibold text-charbon">
          Impossible d’afficher l’aperçu
        </p>
        <p className="max-w-md text-sm text-charbon-muted">{error}</p>
        <div className="mt-2 flex flex-wrap justify-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setReloadToken((n) => n + 1)}
          >
            <RefreshCw className="h-4 w-4" />
            <span>Réessayer</span>
          </Button>
          {onDownload ? (
            <Button type="button" size="sm" onClick={onDownload}>
              <Download className="h-4 w-4" />
              <span>Télécharger le document</span>
            </Button>
          ) : null}
        </div>
      </div>
    );
  }

  if (!preview || preview.kind === 'unsupported') {
    return (
      <div className="flex min-h-[320px] flex-col items-center justify-center gap-3 rounded-2xl border border-border-soft bg-surface p-8 text-center shadow-card">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-poudre text-rose-deep">
          <FileText className="h-7 w-7" />
        </div>
        <h2 className="font-serif text-2xl font-semibold text-charbon">
          Aperçu direct non disponible pour ce format ({formatLabel})
        </h2>
        <p className="max-w-md text-sm leading-relaxed text-charbon-muted">
          Téléchargez le fichier pour le consulter dans son application
          d’origine (pour une lecture directe intégrée, privilégiez PDF, DOCX,
          XLSX, CSV ou PPTX).
        </p>
        {onDownload ? (
          <Button type="button" className="mt-2" onClick={onDownload}>
            <Download className="h-4 w-4" />
            <span>Télécharger le document</span>
          </Button>
        ) : null}
      </div>
    );
  }

  if (preview.kind === 'html') {
    return (
      <div className="overflow-hidden rounded-2xl border border-border-soft bg-surface shadow-card">
        <div className="flex items-center justify-between border-b border-border-soft bg-cream/60 px-5 py-3">
          <span className="text-xs font-medium text-charbon-soft">
            Aperçu intégré · {formatLabel}
          </span>
          <span className="truncate text-xs text-charbon-muted">
            {originalFilename}
          </span>
        </div>
        <div className="max-h-[78vh] overflow-auto bg-[#EFEAE4] p-4 sm:p-8">
          <article
            className="docx-content mx-auto max-w-3xl rounded-xl border border-border-soft bg-surface p-6 shadow-card sm:p-10"
            dangerouslySetInnerHTML={{
              __html:
                preview.html ||
                '<p class="italic text-charbon-muted">Ce document ne contient aucun texte affichable.</p>',
            }}
          />
        </div>
      </div>
    );
  }

  if (preview.kind === 'sheets') {
    const activeSheet = preview.sheets[activeSheetIndex] ?? preview.sheets[0];
    const rows = activeSheet?.rows ?? [];
    const headerRow = rows[0] ?? [];
    const bodyRows = rows.slice(1);
    const maxCols = Math.max(
      headerRow.length,
      ...bodyRows.map((r) => r.length),
      0,
    );

    return (
      <div className="overflow-hidden rounded-2xl border border-border-soft bg-surface shadow-card">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-soft bg-cream/60 px-4 py-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {preview.sheets.length > 1 ? (
              preview.sheets.map((sheet, idx) => (
                <Button
                  key={sheet.name}
                  type="button"
                  size="sm"
                  variant={idx === activeSheetIndex ? 'secondary' : 'ghost'}
                  onClick={() => setActiveSheetIndex(idx)}
                >
                  {sheet.name}
                </Button>
              ))
            ) : (
              <span className="text-xs font-medium text-charbon-soft">
                Aperçu tableur · {formatLabel}
              </span>
            )}
          </div>
          <span className="text-xs text-charbon-muted">
            {rows.length} ligne{rows.length > 1 ? 's' : ''}
          </span>
        </div>

        <div className="max-h-[75vh] overflow-auto">
          {rows.length === 0 ? (
            <div className="p-10 text-center text-sm text-charbon-muted">
              Cette feuille ne contient aucune donnée.
            </div>
          ) : (
            <table className="w-full border-collapse text-left text-sm">
              <thead className="sticky top-0 z-10 bg-rose-poudre/70 text-xs font-semibold text-charbon">
                <tr>
                  {Array.from({ length: maxCols }).map((_, colIdx) => (
                    <th
                      key={colIdx}
                      className="whitespace-nowrap border-b border-r border-border-soft px-3.5 py-2.5 last:border-r-0"
                    >
                      {headerRow[colIdx] || `Colonne ${colIdx + 1}`}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border-soft bg-surface">
                {bodyRows.map((row, rowIdx) => (
                  <tr
                    key={rowIdx}
                    className="transition-colors hover:bg-cream/60"
                  >
                    {Array.from({ length: maxCols }).map((_, colIdx) => (
                      <td
                        key={colIdx}
                        className="border-r border-border-soft/70 px-3.5 py-2 text-charbon-soft last:border-r-0"
                      >
                        {row[colIdx] ?? ''}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    );
  }

  if (preview.kind === 'slides') {
    const totalSlides = preview.slides.length;
    const activeSlide = preview.slides[activeSlideIndex];

    return (
      <div className="overflow-hidden rounded-2xl border border-border-soft bg-surface shadow-card">
        <div className="flex items-center justify-between gap-3 border-b border-border-soft bg-cream/60 px-4 py-3">
          <div className="flex items-center gap-1.5">
            <Button
              type="button"
              variant="outline"
              size="icon-sm"
              disabled={activeSlideIndex <= 0}
              onClick={() => setActiveSlideIndex((i) => Math.max(0, i - 1))}
              aria-label="Diapositive précédente"
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <span className="min-w-[116px] text-center text-xs font-medium text-charbon-soft">
              {totalSlides > 0
                ? `Diapositive ${activeSlideIndex + 1} / ${totalSlides}`
                : '0 diapositive'}
            </span>
            <Button
              type="button"
              variant="outline"
              size="icon-sm"
              disabled={activeSlideIndex >= totalSlides - 1}
              onClick={() =>
                setActiveSlideIndex((i) => Math.min(totalSlides - 1, i + 1))
              }
              aria-label="Diapositive suivante"
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
          <span className="text-xs text-charbon-muted">{formatLabel}</span>
        </div>

        <div className="bg-[#EFEAE4] p-4 sm:p-8">
          {!activeSlide ? (
            <div className="mx-auto max-w-3xl rounded-xl bg-surface p-10 text-center text-sm text-charbon-muted">
              Aucune diapositive détectée dans cette présentation.
            </div>
          ) : (
            <div className="mx-auto flex min-h-[340px] max-w-3xl flex-col justify-center rounded-xl border border-border-rose bg-surface p-6 shadow-card sm:p-10">
              {activeSlide.paragraphs.length === 0 ? (
                <p className="text-center text-sm italic text-charbon-muted">
                  Cette diapositive contient uniquement des éléments visuels.
                  Téléchargez la présentation pour la voir avec sa mise en page
                  complète.
                </p>
              ) : (
                <div className="space-y-4">
                  <h3 className="font-serif text-2xl font-semibold text-charbon sm:text-3xl">
                    {activeSlide.paragraphs[0]}
                  </h3>
                  {activeSlide.paragraphs.length > 1 ? (
                    <ul className="space-y-2.5 text-sm leading-relaxed text-charbon-soft sm:text-base">
                      {activeSlide.paragraphs.slice(1).map((line, idx) => (
                        <li key={idx} className="flex items-start gap-2.5">
                          <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-rose-deep" />
                          <span>{line}</span>
                        </li>
                      ))}
                    </ul>
                  ) : null}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    );
  }

  if (preview.kind === 'image') {
    return (
      <div className="overflow-hidden rounded-2xl border border-border-soft bg-surface shadow-card">
        <div className="flex items-center justify-between gap-2 border-b border-border-soft bg-cream/60 px-4 py-3">
          <span className="text-xs font-medium text-charbon-soft">
            {formatLabel}
          </span>
          <div className="flex items-center gap-1.5">
            <Button
              type="button"
              variant="outline"
              size="icon-sm"
              disabled={imageZoom <= 0.5}
              onClick={() =>
                setImageZoom((z) => Math.max(0.5, Number((z - 0.25).toFixed(2))))
              }
              aria-label="Zoom arrière"
            >
              <ZoomOut className="h-4 w-4" />
            </Button>
            <span className="min-w-[48px] text-center text-xs font-medium text-charbon-soft">
              {Math.round(imageZoom * 100)} %
            </span>
            <Button
              type="button"
              variant="outline"
              size="icon-sm"
              disabled={imageZoom >= 2.5}
              onClick={() =>
                setImageZoom((z) => Math.min(2.5, Number((z + 0.25).toFixed(2))))
              }
              aria-label="Zoom avant"
            >
              <ZoomIn className="h-4 w-4" />
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setImageZoom(1)}
              aria-label="Réinitialiser le zoom"
            >
              <Maximize2 className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">100 %</span>
            </Button>
          </div>
        </div>

        <div className="flex max-h-[78vh] items-center justify-center overflow-auto bg-[#EFEAE4] p-4 sm:p-6">
          <img
            src={preview.objectUrl}
            alt={title}
            style={{ transform: `scale(${imageZoom})`, transformOrigin: 'top center' }}
            className="max-w-full rounded-lg bg-white shadow-card transition-transform duration-150"
          />
        </div>
      </div>
    );
  }

  // Texte / Markdown / RTF / ODT
  return (
    <div className="overflow-hidden rounded-2xl border border-border-soft bg-surface shadow-card">
      <div className="flex items-center justify-between border-b border-border-soft bg-cream/60 px-5 py-3">
        <span className="text-xs font-medium text-charbon-soft">
          Aperçu intégré · {formatLabel}
        </span>
        <span className="truncate text-xs text-charbon-muted">
          {originalFilename}
        </span>
      </div>
      <div className="max-h-[78vh] overflow-auto bg-[#EFEAE4] p-4 sm:p-8">
        <pre className="mx-auto max-w-3xl whitespace-pre-wrap break-words rounded-xl border border-border-soft bg-surface p-6 font-sans text-sm leading-relaxed text-charbon shadow-card sm:p-8">
          {preview.text || 'Ce document est vide.'}
        </pre>
      </div>
    </div>
  );
}
