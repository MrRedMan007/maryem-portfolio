import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  Calendar,
  Download,
  FileText,
  Loader2,
  Pencil,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';
import type { Project } from '@/types/database';
import { useAuth } from '@/contexts/AuthContext';
import { deleteProject, getProjectById } from '@/services/projects.service';
import {
  downloadDocumentBlob,
  triggerBlobDownload,
} from '@/services/storage.service';
import { getDocumentFormat } from '@/lib/documents';
import { formatDateFr, formatFileSize } from '@/lib/utils';
import { DocumentViewer } from '@/components/documents/DocumentViewer';
import { DeleteProjectDialog } from '@/components/projects/DeleteProjectDialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { Skeleton } from '@/components/ui/skeleton';

export function ProjectDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { isAdmin } = useAuth();
  const navigate = useNavigate();

  const [project, setProject] = useState<Project | null>(null);
  const [loading, setLoading] = useState(Boolean(id));
  const [error, setError] = useState<string | null>(null);
  const [downloading, setDownloading] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [reloadCount, setReloadCount] = useState(0);
  const cachedPdfRef = useRef<{ filePath: string; blob: Blob } | null>(null);

  const loadProject = useCallback(() => {
    if (!id) return;
    setLoading(true);
    setError(null);
    setReloadCount((c) => c + 1);
  }, [id]);

  useEffect(() => {
    if (!id) return;
    let active = true;
    getProjectById(id)
      .then((data) => {
        if (!active) return;
        setProject(data);
        setError(null);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setError(
          err instanceof Error
            ? err.message
            : 'Impossible de charger les détails du projet.',
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id, reloadCount]);

  async function handleDownload() {
    if (!project) return;
    setDownloading(true);
    try {
      const blob =
        cachedPdfRef.current?.filePath === project.file_path
          ? cachedPdfRef.current.blob
          : await downloadDocumentBlob(project.file_path);
      cachedPdfRef.current = { filePath: project.file_path, blob };
      triggerBlobDownload(blob, project.original_filename);
      toast.success('Téléchargement du document lancé.');
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : 'Impossible de télécharger ce document.',
      );
    } finally {
      setDownloading(false);
    }
  }

  async function handleConfirmDelete() {
    if (!project) return;
    setIsDeleting(true);
    try {
      await deleteProject(project);
      toast.success('Projet supprimé avec succès.');
      navigate('/projects', { replace: true });
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : 'Impossible de supprimer ce projet.',
      );
      setIsDeleting(false);
    }
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button asChild variant="outline" size="sm">
          <Link to="/projects">
            <ArrowLeft className="h-4 w-4" />
            <span>Retour aux projets</span>
          </Link>
        </Button>

        {project ? (
          <div className="flex flex-wrap items-center gap-2">
            <Button
              onClick={() => void handleDownload()}
              disabled={downloading}
              size="sm"
            >
              {downloading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Download className="h-4 w-4" />
              )}
              <span>Télécharger le document</span>
            </Button>

            {isAdmin ? (
              <>
                <Button asChild variant="secondary" size="sm">
                  <Link to={`/admin/projects/${project.id}/edit`}>
                    <Pencil className="h-4 w-4" />
                    <span>Modifier</span>
                  </Link>
                </Button>
                <Button
                  variant="destructive-outline"
                  size="sm"
                  onClick={() => setDeleteDialogOpen(true)}
                >
                  <Trash2 className="h-4 w-4" />
                  <span>Supprimer</span>
                </Button>
              </>
            ) : null}
          </div>
        ) : null}
      </div>

      {loading ? (
        <div className="space-y-5">
          <Card>
            <CardContent className="space-y-3 p-6">
              <Skeleton className="h-8 w-2/3" />
              <Skeleton className="h-4 w-48" />
              <Skeleton className="h-20 w-full" />
            </CardContent>
          </Card>
          <Skeleton className="h-[520px] w-full rounded-2xl" />
        </div>
      ) : error ? (
        <Card className="border-danger/30 bg-danger-soft/50">
          <CardContent className="flex flex-col items-start justify-between gap-4 p-6 sm:flex-row sm:items-center">
            <div className="flex items-start gap-3 text-danger">
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
              <div>
                <p className="font-medium">Erreur de chargement</p>
                <p className="text-sm opacity-90">{error}</p>
              </div>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => void loadProject()}
            >
              <RefreshCw className="h-4 w-4" />
              <span>Réessayer</span>
            </Button>
          </CardContent>
        </Card>
      ) : !project ? (
        <EmptyState
          icon={<FileText className="h-7 w-7" />}
          title="Projet introuvable"
          description="Ce projet n’existe pas ou a été supprimé."
          action={
            <Button asChild>
              <Link to="/projects">Retour à la liste des projets</Link>
            </Button>
          }
        />
      ) : (
        <>
          <Card>
            <CardContent className="space-y-4 p-6 sm:p-8">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="default">
                  <FileText className="h-3.5 w-3.5" />
                  <span>
                    {getDocumentFormat(project.original_filename)?.label ??
                      'Document'}
                  </span>
                </Badge>
                <Badge variant="secondary">
                  <Calendar className="h-3.5 w-3.5" />
                  <span>Ajouté le {formatDateFr(project.created_at)}</span>
                </Badge>
                <Badge variant="outline">
                  {formatFileSize(project.file_size)}
                </Badge>
              </div>

              <h1 className="font-serif text-3xl font-semibold text-charbon sm:text-4xl">
                {project.title}
              </h1>

              {project.description ? (
                <p className="whitespace-pre-line text-sm leading-relaxed text-charbon-soft sm:text-base">
                  {project.description}
                </p>
              ) : (
                <p className="text-sm italic text-charbon-muted">
                  Aucune description n’a été ajoutée pour ce projet.
                </p>
              )}

              <p className="text-xs text-charbon-muted">
                Fichier : <span className="font-medium text-charbon-soft">{project.original_filename}</span>
              </p>
            </CardContent>
          </Card>

          <DocumentViewer
            filePath={project.file_path}
            originalFilename={project.original_filename}
            title={project.title}
            onDocumentLoaded={(blob) => {
              cachedPdfRef.current = { filePath: project.file_path, blob };
            }}
            onDownload={() => void handleDownload()}
          />
        </>
      )}

      {isAdmin && project ? (
        <DeleteProjectDialog
          open={deleteDialogOpen}
          onOpenChange={setDeleteDialogOpen}
          projectTitle={project.title}
          isDeleting={isDeleting}
          onConfirm={() => void handleConfirmDelete()}
        />
      ) : null}
    </div>
  );
}
