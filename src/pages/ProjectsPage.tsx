import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  Calendar,
  Download,
  FileText,
  FolderOpen,
  Loader2,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import type { Project } from '@/types/database';
import { useAuth } from '@/contexts/AuthContext';
import { deleteProject, listProjects } from '@/services/projects.service';
import {
  downloadDocumentBlob,
  triggerBlobDownload,
} from '@/services/storage.service';
import { getShortFormatBadge } from '@/lib/documents';
import { formatDateFr, formatFileSize } from '@/lib/utils';
import { DeleteProjectDialog } from '@/components/projects/DeleteProjectDialog';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';

export function ProjectsPage() {
  const { isAdmin } = useAuth();

  const [projects, setProjects] = useState<Project[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [projectToDelete, setProjectToDelete] = useState<Project | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const [reloadCount, setReloadCount] = useState(0);

  const loadProjects = useCallback(() => {
    setLoading(true);
    setError(null);
    setReloadCount((c) => c + 1);
  }, []);

  useEffect(() => {
    let active = true;
    listProjects()
      .then((data) => {
        if (!active) return;
        setProjects(data);
        setError(null);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setError(
          err instanceof Error
            ? err.message
            : 'Impossible de charger les projets.',
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [reloadCount]);

  const filteredProjects = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return projects;
    return projects.filter((p) => p.title.toLowerCase().includes(q));
  }, [projects, searchQuery]);

  async function handleDownload(project: Project) {
    setDownloadingId(project.id);
    try {
      const blob = await downloadDocumentBlob(project.file_path);
      triggerBlobDownload(blob, project.original_filename);
      toast.success('Téléchargement du document lancé.');
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : 'Erreur lors du téléchargement du document.',
      );
    } finally {
      setDownloadingId(null);
    }
  }

  async function handleConfirmDelete() {
    if (!projectToDelete) return;
    setIsDeleting(true);
    try {
      await deleteProject(projectToDelete);
      setProjects((prev) => prev.filter((p) => p.id !== projectToDelete.id));
      toast.success('Projet supprimé avec succès.');
      setProjectToDelete(null);
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : 'Impossible de supprimer ce projet.',
      );
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div className="space-y-1">
          <p className="text-xs font-medium tracking-wider text-rose-deep uppercase">
            Travaux académiques
          </p>
          <h1 className="font-serif text-3xl font-semibold text-charbon sm:text-4xl">
            {isAdmin ? 'Mes projets' : 'Projets académiques'}
          </h1>
          <p className="text-sm text-charbon-muted">
            {loading
              ? 'Chargement de la bibliothèque…'
              : `${projects.length} projet${projects.length > 1 ? 's' : ''} académique${projects.length > 1 ? 's' : ''}`}
          </p>
        </div>

        {isAdmin ? (
          <Button asChild size="lg">
            <Link to="/admin/projects/new">
              <Plus className="h-4 w-4" />
              <span>Ajouter un projet</span>
            </Link>
          </Button>
        ) : null}
      </div>

      {/* Barre de recherche par titre uniquement */}
      {projects.length > 0 ? (
        <div className="relative max-w-md">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-charbon-muted" />
          <Input
            type="search"
            placeholder="Rechercher un projet par titre…"
            aria-label="Rechercher un projet par titre"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10 pr-10"
          />
          {searchQuery ? (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Effacer la recherche"
              className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-charbon-muted hover:text-charbon cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          ) : null}
        </div>
      ) : null}

      {error ? (
        <Card className="border-danger/30 bg-danger-soft/50">
          <CardContent className="flex flex-col items-start justify-between gap-4 p-6 sm:flex-row sm:items-center">
            <div className="flex items-start gap-3 text-danger">
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
              <div>
                <p className="font-medium">Impossible de charger les projets</p>
                <p className="text-sm opacity-90">{error}</p>
              </div>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => void loadProjects()}
            >
              <RefreshCw className="h-4 w-4" />
              <span>Réessayer</span>
            </Button>
          </CardContent>
        </Card>
      ) : loading ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <Card key={i} className="overflow-hidden">
              <CardHeader className="space-y-3">
                <Skeleton className="h-10 w-10 rounded-xl" />
                <Skeleton className="h-6 w-3/4" />
              </CardHeader>
              <CardContent className="space-y-2">
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-5/6" />
              </CardContent>
              <CardFooter className="gap-2">
                <Skeleton className="h-9 flex-1" />
                <Skeleton className="h-9 w-24" />
              </CardFooter>
            </Card>
          ))}
        </div>
      ) : projects.length === 0 ? (
        <EmptyState
          icon={<FolderOpen className="h-7 w-7" />}
          title="Aucun projet enregistré"
          description={
            isAdmin
              ? 'Déposez votre premier document pour constituer votre portfolio académique.'
              : 'Aucun projet académique n’a encore été partagé par Maryem.'
          }
          action={
            isAdmin ? (
              <Button asChild>
                <Link to="/admin/projects/new">
                  <Plus className="h-4 w-4" />
                  <span>Ajouter un projet</span>
                </Link>
              </Button>
            ) : undefined
          }
        />
      ) : filteredProjects.length === 0 ? (
        <EmptyState
          icon={<Search className="h-6 w-6" />}
          title="Aucun projet trouvé"
          description={`Aucun projet ne correspond à « ${searchQuery} ».`}
          action={
            <Button variant="outline" onClick={() => setSearchQuery('')}>
              Réinitialiser la recherche
            </Button>
          }
        />
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filteredProjects.map((project) => (
            <Card
              key={project.id}
              className="flex flex-col justify-between transition-all duration-200 hover:border-border-rose hover:shadow-card-hover"
            >
              <div>
                <CardHeader className="pb-3">
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-poudre text-rose-deep">
                      <FileText className="h-5 w-5" />
                    </div>
                    <span className="inline-flex items-center gap-1.5 text-xs text-charbon-muted">
                      <Calendar className="h-3.5 w-3.5" />
                      {formatDateFr(project.created_at)}
                    </span>
                  </div>
                  <CardTitle className="line-clamp-2 text-xl">
                    <Link
                      to={`/projects/${project.id}`}
                      className="transition-colors hover:text-rose-deep"
                    >
                      {project.title}
                    </Link>
                  </CardTitle>
                </CardHeader>

                <CardContent className="space-y-3 pb-4">
                  <p className="line-clamp-3 text-sm leading-relaxed text-charbon-soft">
                    {project.description || 'Aucune description renseignée.'}
                  </p>
                  <p className="truncate text-xs text-charbon-muted">
                    {project.original_filename} ·{' '}
                    {formatFileSize(project.file_size)}
                  </p>
                </CardContent>
              </div>

              <CardFooter className="flex flex-col gap-2 border-t border-border-soft/70 pt-4">
                <div className="flex w-full items-center gap-2">
                  <Button asChild size="sm" className="flex-1">
                    <Link to={`/projects/${project.id}`}>Ouvrir le projet</Link>
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={downloadingId === project.id}
                    onClick={() => void handleDownload(project)}
                    aria-label={`Télécharger le document de ${project.title}`}
                  >
                    {downloadingId === project.id ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Download className="h-3.5 w-3.5" />
                    )}
                    <span>{getShortFormatBadge(project.original_filename)}</span>
                  </Button>
                </div>

                {isAdmin ? (
                  <div className="flex w-full items-center gap-2">
                    <Button
                      asChild
                      variant="ghost"
                      size="sm"
                      className="flex-1"
                    >
                      <Link to={`/admin/projects/${project.id}/edit`}>
                        <Pencil className="h-3.5 w-3.5" />
                        <span>Modifier</span>
                      </Link>
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="flex-1 text-danger hover:bg-danger-soft hover:text-danger"
                      onClick={() => setProjectToDelete(project)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Supprimer</span>
                    </Button>
                  </div>
                ) : null}
              </CardFooter>
            </Card>
          ))}
        </div>
      )}

      {isAdmin ? (
        <DeleteProjectDialog
          open={Boolean(projectToDelete)}
          onOpenChange={(open) => {
            if (!open) setProjectToDelete(null);
          }}
          projectTitle={projectToDelete?.title ?? ''}
          isDeleting={isDeleting}
          onConfirm={() => void handleConfirmDelete()}
        />
      ) : null}
    </div>
  );
}
