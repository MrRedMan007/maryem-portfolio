import { useEffect, useRef, useState } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import workerSrc from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Maximize2,
  RefreshCw,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { downloadPdfBlob } from '@/services/storage.service';
import { Button } from '@/components/ui/button';

pdfjsLib.GlobalWorkerOptions.workerSrc = workerSrc;

interface PdfViewerProps {
  filePath: string;
  title: string;
  onPdfLoaded?: (blob: Blob) => void;
}

const MIN_ZOOM = 0.6;
const MAX_ZOOM = 2.4;
const ZOOM_STEP = 0.2;

export function PdfViewer({ filePath, title, onPdfLoaded }: PdfViewerProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pdfDocRef = useRef<pdfjsLib.PDFDocumentProxy | null>(null);
  const loadingTaskRef = useRef<pdfjsLib.PDFDocumentLoadingTask | null>(null);
  const renderTaskRef = useRef<pdfjsLib.RenderTask | null>(null);
  const onPdfLoadedRef = useRef(onPdfLoaded);

  useEffect(() => {
    onPdfLoadedRef.current = onPdfLoaded;
  }, [onPdfLoaded]);

  const [numPages, setNumPages] = useState<number>(0);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [zoom, setZoom] = useState<number>(1);
  const [fitToWidth, setFitToWidth] = useState<boolean>(true);
  const [containerWidth, setContainerWidth] = useState<number>(0);
  const [isLoadingDoc, setIsLoadingDoc] = useState<boolean>(true);
  const [isRenderingPage, setIsRenderingPage] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [reloadToken, setReloadToken] = useState<number>(0);

  // Observer la largeur du conteneur pour un rendu réactif sur mobile et desktop
  useEffect(() => {
    const node = containerRef.current;
    if (!node) return;

    const updateWidth = () => {
      const nextWidth = Math.max(260, node.clientWidth - 24);
      setContainerWidth(nextWidth);
    };

    updateWidth();
    const observer = new ResizeObserver(updateWidth);
    observer.observe(node);

    return () => observer.disconnect();
  }, []);

  // Chargement sécurisé du PDF via requête authentifiée (aucune URL publique)
  useEffect(() => {
    let cancelled = false;
    let loadingTask: pdfjsLib.PDFDocumentLoadingTask | null = null;

    async function loadPdf() {
      setIsLoadingDoc(true);
      setError(null);
      setCurrentPage(1);
      setNumPages(0);

      if (loadingTaskRef.current) {
        await loadingTaskRef.current.destroy().catch(() => undefined);
        loadingTaskRef.current = null;
      }
      pdfDocRef.current = null;

      try {
        const blob = await downloadPdfBlob(filePath);
        if (cancelled) return;
        onPdfLoadedRef.current?.(blob);

        const data = new Uint8Array(await blob.arrayBuffer());
        if (cancelled) return;

        loadingTask = pdfjsLib.getDocument({ data });
        loadingTaskRef.current = loadingTask;
        const doc = await loadingTask.promise;

        if (cancelled) {
          await loadingTask.destroy().catch(() => undefined);
          return;
        }

        pdfDocRef.current = doc;
        setNumPages(doc.numPages);
      } catch (err) {
        if (cancelled) return;
        const message =
          err instanceof Error
            ? err.message
            : 'Impossible d’afficher ce document PDF.';
        setError(message);
      } finally {
        if (!cancelled) {
          setIsLoadingDoc(false);
        }
      }
    }

    void loadPdf();

    return () => {
      cancelled = true;
      if (renderTaskRef.current) {
        renderTaskRef.current.cancel();
        renderTaskRef.current = null;
      }
      if (loadingTask) {
        void loadingTask.destroy().catch(() => undefined);
      }
      if (loadingTaskRef.current === loadingTask) {
        loadingTaskRef.current = null;
      }
      pdfDocRef.current = null;
    };
  }, [filePath, reloadToken]);

  // Rendu de la page courante sur le canvas
  useEffect(() => {
    const doc = pdfDocRef.current;
    const canvas = canvasRef.current;
    if (!doc || !canvas || numPages === 0 || containerWidth === 0) return;

    let cancelled = false;

    if (renderTaskRef.current) {
      renderTaskRef.current.cancel();
      renderTaskRef.current = null;
    }

    async function drawPage() {
      if (!doc || !canvas) return;
      try {
        const page = await doc.getPage(currentPage);
        if (cancelled) return;

        setIsRenderingPage(true);
        setError(null);

        const baseViewport = page.getViewport({ scale: 1 });
        const effectiveScale = fitToWidth
          ? Math.min(2, Math.max(0.5, containerWidth / baseViewport.width))
          : zoom;

        const viewport = page.getViewport({ scale: effectiveScale });
        const outputScale = Math.min(window.devicePixelRatio || 1, 2);

        const context = canvas.getContext('2d');
        if (!context) {
          throw new Error('Contexte graphique indisponible pour afficher le PDF.');
        }

        canvas.width = Math.floor(viewport.width * outputScale);
        canvas.height = Math.floor(viewport.height * outputScale);
        canvas.style.width = `${Math.floor(viewport.width)}px`;
        canvas.style.height = `${Math.floor(viewport.height)}px`;

        const transform =
          outputScale !== 1 ? [outputScale, 0, 0, outputScale, 0, 0] : undefined;

        const task = page.render({
          canvasContext: context,
          canvas,
          viewport,
          transform,
        });
        renderTaskRef.current = task;
        await task.promise;
      } catch (err) {
        if (cancelled) return;
        const name = err instanceof Error ? err.name : '';
        if (name === 'RenderingCancelledException') {
          return;
        }
        setError('Erreur lors du rendu de cette page du document PDF.');
      } finally {
        if (!cancelled) {
          setIsRenderingPage(false);
        }
      }
    }

    void drawPage();

    return () => {
      cancelled = true;
      if (renderTaskRef.current) {
        renderTaskRef.current.cancel();
        renderTaskRef.current = null;
      }
    };
  }, [currentPage, fitToWidth, zoom, numPages, containerWidth]);

  // Navigation clavier (flèches gauche / droite) pour les documents multi-pages
  useEffect(() => {
    if (numPages <= 1) return;

    function handleKeyDown(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (event.key === 'ArrowLeft') {
        setCurrentPage((p) => Math.max(1, p - 1));
      } else if (event.key === 'ArrowRight') {
        setCurrentPage((p) => Math.min(numPages, p + 1));
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [numPages]);

  function handleZoomIn() {
    setFitToWidth(false);
    setZoom((prev) => Math.min(MAX_ZOOM, Number((prev + ZOOM_STEP).toFixed(2))));
  }

  function handleZoomOut() {
    setFitToWidth(false);
    setZoom((prev) => Math.max(MIN_ZOOM, Number((prev - ZOOM_STEP).toFixed(2))));
  }

  function handleFitWidth() {
    setFitToWidth(true);
    setZoom(1);
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-border-soft bg-surface shadow-card">
      {/* Barre d'outils de la visionneuse */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border-soft bg-cream/60 px-4 py-3">
        <div className="flex items-center gap-1.5">
          <Button
            type="button"
            variant="outline"
            size="icon-sm"
            onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
            disabled={isLoadingDoc || currentPage <= 1}
            aria-label="Page précédente"
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <span className="min-w-[92px] text-center text-xs font-medium text-charbon-soft">
            {numPages > 0 ? `Page ${currentPage} / ${numPages}` : 'Chargement…'}
          </span>
          <Button
            type="button"
            variant="outline"
            size="icon-sm"
            onClick={() => setCurrentPage((p) => Math.min(numPages, p + 1))}
            disabled={isLoadingDoc || currentPage >= numPages}
            aria-label="Page suivante"
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>

        <div className="flex items-center gap-1.5">
          <Button
            type="button"
            variant="outline"
            size="icon-sm"
            onClick={handleZoomOut}
            disabled={isLoadingDoc || (!fitToWidth && zoom <= MIN_ZOOM)}
            aria-label="Zoom arrière"
          >
            <ZoomOut className="h-4 w-4" />
          </Button>
          <span className="min-w-[54px] text-center text-xs font-medium text-charbon-soft">
            {fitToWidth ? 'Auto' : `${Math.round(zoom * 100)} %`}
          </span>
          <Button
            type="button"
            variant="outline"
            size="icon-sm"
            onClick={handleZoomIn}
            disabled={isLoadingDoc || (!fitToWidth && zoom >= MAX_ZOOM)}
            aria-label="Zoom avant"
          >
            <ZoomIn className="h-4 w-4" />
          </Button>
          <Button
            type="button"
            variant={fitToWidth ? 'secondary' : 'outline'}
            size="sm"
            onClick={handleFitWidth}
            disabled={isLoadingDoc}
            aria-label="Ajuster à la largeur"
          >
            <Maximize2 className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Ajuster</span>
          </Button>
        </div>
      </div>

      {/* Zone de rendu */}
      <div
        ref={containerRef}
        className="relative flex min-h-[420px] max-h-[78vh] w-full items-start justify-center overflow-auto bg-[#EFEAE4] p-3 sm:p-5"
      >
        {isLoadingDoc ? (
          <div className="flex min-h-[380px] flex-col items-center justify-center gap-3 text-charbon-soft">
            <Loader2 className="h-7 w-7 animate-spin text-rose-deep" />
            <p className="text-sm font-medium">Chargement du document PDF…</p>
          </div>
        ) : error ? (
          <div className="flex min-h-[380px] max-w-md flex-col items-center justify-center gap-3 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-danger-soft text-danger">
              <AlertCircle className="h-6 w-6" />
            </div>
            <p className="font-serif text-xl font-semibold text-charbon">
              Impossible d’afficher l’aperçu
            </p>
            <p className="text-sm text-charbon-muted">{error}</p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setReloadToken((n) => n + 1)}
            >
              <RefreshCw className="h-4 w-4" />
              <span>Réessayer</span>
            </Button>
          </div>
        ) : (
          <div className="relative">
            {isRenderingPage ? (
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center rounded-lg bg-white/50">
                <Loader2 className="h-6 w-6 animate-spin text-rose-deep" />
              </div>
            ) : null}
            <canvas
              ref={canvasRef}
              aria-label={`Aperçu du document PDF : ${title} — page ${currentPage} sur ${numPages}`}
              className="mx-auto block rounded-lg bg-white shadow-card"
            />
          </div>
        )}
      </div>
    </div>
  );
}
