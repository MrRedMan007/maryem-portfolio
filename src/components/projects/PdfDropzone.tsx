import { useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  FileText,
  Upload,
  X,
} from 'lucide-react';
import { env } from '@/config/env';
import {
  DOCUMENT_ACCEPT_ATTRIBUTE,
  getDocumentFormat,
} from '@/lib/documents';
import { cn, formatFileSize } from '@/lib/utils';
import { validateDocumentFile } from '@/lib/validation';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';

interface ExistingFileSummary {
  originalFilename: string;
  fileSize: number;
}

interface PdfDropzoneProps {
  selectedFile: File | null;
  onFileSelect: (file: File | null) => void;
  existingFile?: ExistingFileSummary | null;
  uploadProgress: number | null;
  disabled?: boolean;
  externalError?: string | null;
}

export function PdfDropzone({
  selectedFile,
  onFileSelect,
  existingFile = null,
  uploadProgress,
  disabled = false,
  externalError = null,
}: PdfDropzoneProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);

  const displayedError = validationError ?? externalError;
  const selectedFormat = selectedFile
    ? getDocumentFormat(selectedFile.name)
    : null;

  async function processFile(file: File | undefined) {
    if (!file) return;
    setValidationError(null);
    const result = await validateDocumentFile(file);
    if (!result.valid) {
      setValidationError(result.error ?? 'Document invalide.');
      onFileSelect(null);
      return;
    }
    onFileSelect(file);
  }

  function handleInputChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    void processFile(file);
    event.target.value = '';
  }

  function handleDrop(event: React.DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setIsDragging(false);
    if (disabled) return;
    const file = event.dataTransfer.files?.[0];
    void processFile(file);
  }

  return (
    <div className="space-y-3">
      {existingFile && !selectedFile ? (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-border-soft bg-cream/70 px-4 py-3">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-rose-poudre text-rose-deep">
              <FileText className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-charbon">
                {existingFile.originalFilename}
              </p>
              <p className="text-xs text-charbon-muted">
                Document actuel · {formatFileSize(existingFile.fileSize)}
              </p>
            </div>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={disabled}
            onClick={() => inputRef.current?.click()}
          >
            Remplacer
          </Button>
        </div>
      ) : null}

      <div
        onDragOver={(e) => {
          e.preventDefault();
          if (!disabled) setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        className={cn(
          'relative flex flex-col items-center justify-center rounded-2xl border-2 border-dashed px-5 py-8 text-center transition-colors',
          isDragging
            ? 'border-rose-deep bg-rose-poudre/60'
            : displayedError
              ? 'border-danger/50 bg-danger-soft/40'
              : 'border-border-rose bg-cream/40 hover:bg-rose-poudre/25',
          disabled && 'pointer-events-none opacity-60',
        )}
      >
        <input
          ref={inputRef}
          id="project-pdf-input"
          type="file"
          accept={DOCUMENT_ACCEPT_ATTRIBUTE}
          onChange={handleInputChange}
          disabled={disabled}
          className="sr-only"
        />

        {selectedFile ? (
          <div className="flex w-full max-w-md flex-col items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-success-soft text-success">
              <CheckCircle2 className="h-6 w-6" />
            </div>
            <div className="min-w-0 max-w-full">
              <p className="truncate text-sm font-semibold text-charbon">
                {selectedFile.name}
              </p>
              <p className="mt-0.5 text-xs text-charbon-muted">
                {selectedFormat?.label ?? 'Document'} vérifié ·{' '}
                {formatFileSize(selectedFile.size)}
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={disabled}
                onClick={() => inputRef.current?.click()}
              >
                Choisir un autre fichier
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={disabled}
                onClick={() => {
                  setValidationError(null);
                  onFileSelect(null);
                }}
              >
                <X className="h-4 w-4" />
                <span>Retirer</span>
              </Button>
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-poudre text-rose-deep">
              <Upload className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-medium text-charbon">
                {existingFile
                  ? 'Sélectionner un nouveau document pour remplacer l’actuel'
                  : 'Glissez votre document ici ou sélectionnez un fichier'}
              </p>
              <p className="mt-1 text-xs text-charbon-muted">
                PDF, Word (DOCX), Excel (XLSX), CSV, PowerPoint (PPTX), Texte,
                Images · Max {env.maxPdfSizeMb} Mo
              </p>
            </div>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={disabled}
              onClick={() => inputRef.current?.click()}
            >
              Parcourir mes fichiers
            </Button>
          </div>
        )}
      </div>

      {uploadProgress !== null ? (
        <div className="space-y-1.5 rounded-xl border border-border-soft bg-surface p-3.5">
          <div className="flex items-center justify-between text-xs font-medium text-charbon-soft">
            <span>Téléversement du document en cours…</span>
            <span>{uploadProgress} %</span>
          </div>
          <Progress value={uploadProgress} />
        </div>
      ) : null}

      {displayedError ? (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-danger/25 bg-danger-soft px-3.5 py-2.5 text-xs text-danger"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{displayedError}</span>
        </div>
      ) : null}
    </div>
  );
}
