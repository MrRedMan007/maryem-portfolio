import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  Loader2,
  Save,
  UploadCloud,
} from 'lucide-react';
import { toast } from 'sonner';
import type { Project } from '@/types/database';
import { useAuth } from '@/contexts/AuthContext';
import { projectSchema } from '@/lib/validation';
import {
  createProject,
  getProjectById,
  updateProject,
} from '@/services/projects.service';
import { PdfDropzone } from '@/components/projects/PdfDropzone';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';

interface ProjectFormPageProps {
  mode: 'create' | 'edit';
}

export function ProjectFormPage({ mode }: ProjectFormPageProps) {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [existingProject, setExistingProject] = useState<Project | null>(null);
  const [loadingProject, setLoadingProject] = useState(
    mode === 'edit' && Boolean(id),
  );
  const [loadError, setLoadError] = useState<string | null>(null);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);

  useEffect(() => {
    if (mode !== 'edit' || !id) {
      return;
    }

    let active = true;
    getProjectById(id)
      .then((project) => {
        if (!active) return;
        setExistingProject(project);
        setLoadError(null);
        if (project) {
          setTitle(project.title);
          setDescription(project.description);
        }
      })
      .catch((err: unknown) => {
        if (!active) return;
        setLoadError(
          err instanceof Error
            ? err.message
            : 'Impossible de charger ce projet.',
        );
      })
      .finally(() => {
        if (active) setLoadingProject(false);
      });

    return () => {
      active = false;
    };
  }, [mode, id]);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setFormError(null);
    setFileError(null);

    const parsed = projectSchema.safeParse({ title, description });
    if (!parsed.success) {
      setFormError(
        parsed.error.issues[0]?.message ?? 'Veuillez vérifier les champs saisis.',
      );
      return;
    }

    if (mode === 'create' && !selectedFile) {
      setFileError('Veuillez sélectionner un document à téléverser.');
      return;
    }

    if (!user) {
      setFormError('Votre session a expiré. Veuillez vous reconnecter.');
      return;
    }

    setSubmitting(true);
    if (selectedFile) {
      setUploadProgress(0);
    }

    try {
      if (mode === 'create' && selectedFile) {
        const created = await createProject({
          title: parsed.data.title,
          description: parsed.data.description,
          file: selectedFile,
          userId: user.id,
          onProgress: (pct) => setUploadProgress(pct),
        });
        toast.success('Projet ajouté avec succès.');
        navigate(`/projects/${created.id}`, { replace: true });
      } else if (mode === 'edit' && existingProject) {
        const updated = await updateProject({
          existingProject,
          title: parsed.data.title,
          description: parsed.data.description,
          replacementFile: selectedFile,
          onProgress: (pct) => setUploadProgress(pct),
        });
        toast.success('Projet mis à jour avec succès.');
        navigate(`/projects/${updated.id}`, { replace: true });
      }
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : 'Une erreur est survenue lors de l’enregistrement.';
      setFormError(message);
      toast.error(message);
    } finally {
      setSubmitting(false);
      setUploadProgress(null);
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6 animate-fade-in">
      <div>
        <Button asChild variant="outline" size="sm">
          <Link
            to={
              mode === 'edit' && existingProject
                ? `/projects/${existingProject.id}`
                : '/projects'
            }
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Retour</span>
          </Link>
        </Button>
      </div>

      {loadingProject ? (
        <Card>
          <CardHeader className="space-y-2">
            <Skeleton className="h-7 w-48" />
            <Skeleton className="h-4 w-72" />
          </CardHeader>
          <CardContent className="space-y-4">
            <Skeleton className="h-11 w-full" />
            <Skeleton className="h-32 w-full" />
            <Skeleton className="h-40 w-full" />
          </CardContent>
        </Card>
      ) : loadError ? (
        <Card className="border-danger/30 bg-danger-soft/50">
          <CardContent className="flex items-start gap-3 p-6 text-danger">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
            <div>
              <p className="font-medium">Impossible de charger le projet</p>
              <p className="text-sm opacity-90">{loadError}</p>
            </div>
          </CardContent>
        </Card>
      ) : mode === 'edit' && !existingProject ? (
        <EmptyState
          icon={<UploadCloud className="h-6 w-6" />}
          title="Projet introuvable"
          description="Le projet que vous souhaitez modifier n’existe pas ou a été supprimé."
          action={
            <Button asChild>
              <Link to="/projects">Retour aux projets</Link>
            </Button>
          }
        />
      ) : (
        <Card>
          <CardHeader>
            <p className="text-xs font-medium tracking-wider text-rose-deep uppercase">
              Administration des projets
            </p>
            <CardTitle className="text-3xl">
              {mode === 'create' ? 'Ajouter un projet' : 'Modifier le projet'}
            </CardTitle>
            <CardDescription>
              {mode === 'create'
                ? 'Renseignez les informations du travail académique et importez votre document (PDF, Word, Excel, CSV, PowerPoint, Texte ou Image).'
                : 'Modifiez les informations du projet ou remplacez le document associé.'}
            </CardDescription>
          </CardHeader>

          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6" noValidate>
              {formError ? (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-xl border border-danger/25 bg-danger-soft px-4 py-3 text-sm text-danger"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{formError}</span>
                </div>
              ) : null}

              <div className="space-y-2">
                <Label htmlFor="project-title">Titre du projet</Label>
                <Input
                  id="project-title"
                  placeholder="Ex. : Analyse financière et bilan fonctionnel"
                  maxLength={200}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  disabled={submitting}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="project-description">
                  Description du projet
                </Label>
                <Textarea
                  id="project-description"
                  placeholder="Présentez le contexte, les objectifs et les points clés de ce travail académique…"
                  rows={5}
                  maxLength={5000}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  disabled={submitting}
                />
                <p className="text-right text-xs text-charbon-muted">
                  {description.length} / 5 000 caractères
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="project-pdf-input">Document du projet</Label>
                <PdfDropzone
                  selectedFile={selectedFile}
                  onFileSelect={(file) => {
                    setFileError(null);
                    setSelectedFile(file);
                  }}
                  existingFile={
                    mode === 'edit' && existingProject
                      ? {
                          originalFilename: existingProject.original_filename,
                          fileSize: existingProject.file_size,
                        }
                      : null
                  }
                  uploadProgress={uploadProgress}
                  disabled={submitting}
                  externalError={fileError}
                />
              </div>

              <div className="flex flex-col-reverse gap-3 border-t border-border-soft pt-5 sm:flex-row sm:justify-end">
                <Button
                  type="button"
                  variant="outline"
                  disabled={submitting}
                  onClick={() =>
                    navigate(
                      mode === 'edit' && existingProject
                        ? `/projects/${existingProject.id}`
                        : '/projects',
                    )
                  }
                >
                  Annuler
                </Button>
                <Button type="submit" size="lg" disabled={submitting}>
                  {submitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>
                        {uploadProgress !== null
                          ? `Téléversement (${uploadProgress} %)…`
                          : 'Enregistrement…'}
                      </span>
                    </>
                  ) : mode === 'create' ? (
                    <>
                      <UploadCloud className="h-4 w-4" />
                      <span>Publier le projet</span>
                    </>
                  ) : (
                    <>
                      <Save className="h-4 w-4" />
                      <span>Enregistrer les modifications</span>
                    </>
                  )}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
