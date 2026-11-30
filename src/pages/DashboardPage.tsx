import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  Calendar,
  Download,
  FileText,
  FolderOpen,
  HardDrive,
  Loader2,
  LogOut,
  Pencil,
  Plus,
  RefreshCw,
  User,
} from 'lucide-react';
import { toast } from 'sonner';
import type { Profile, Project } from '@/types/database';
import { useAuth } from '@/contexts/AuthContext';
import { computeProjectStats, listProjects } from '@/services/projects.service';
import { getAcademicProfile } from '@/services/profile.service';
import {
  downloadDocumentBlob,
  triggerBlobDownload,
} from '@/services/storage.service';
import { getShortFormatBadge } from '@/lib/documents';
import {
  formatDateFr,
  formatFileSize,
  formatFullDateFr,
  getFrenchGreeting,
} from '@/lib/utils';
import { PrivateAvatar } from '@/components/profile/PrivateAvatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { Skeleton } from '@/components/ui/skeleton';

export function DashboardPage() {
  const { isAdmin, signOut } = useAuth();
  const navigate = useNavigate();

  const [projects, setProjects] = useState<Project[]>([]);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  const [reloadCount, setReloadCount] = useState(0);

  const loadData = useCallback(() => {
    setLoading(true);
    setError(null);
    setReloadCount((c) => c + 1);
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([listProjects(), getAcademicProfile()])
      .then(([projectsData, profileData]) => {
        if (!active) return;
        setProjects(projectsData);
        setProfile(profileData);
        setError(null);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setError(
          err instanceof Error
            ? err.message
            : 'Impossible de charger les données du tableau de bord.',
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [reloadCount]);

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

  async function handleLogout() {
    try {
      await signOut();
      toast.success('Vous êtes déconnecté(e).');
      navigate('/login', { replace: true });
    } catch {
      toast.error('Impossible de vous déconnecter.');
    }
  }

  const stats = computeProjectStats(projects);
  const recentProjects = projects.slice(0, 5);
  const todayFormatted = formatFullDateFr();

  if (!isAdmin) {
    // Expérience dédiée lecture seule pour l'enseignant
    return (
      <div className="space-y-8 animate-fade-in">
        <section className="flex flex-col justify-between gap-4 rounded-2xl border border-border-rose bg-surface p-6 shadow-card sm:flex-row sm:items-center sm:p-8">
          <div className="space-y-2">
            <Badge variant="default">Espace Enseignant · Lecture seule</Badge>
            <h1 className="font-serif text-3xl font-semibold text-charbon sm:text-4xl">
              {getFrenchGreeting()}, Mme. Ben Alaya
            </h1>
            <p className="text-sm text-charbon-muted">{todayFormatted}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <Button asChild variant="outline">
              <Link to="/profile">
                <User className="h-4 w-4" />
                <span>Voir le profil</span>
              </Link>
            </Button>
            <Button asChild>
              <Link to="/projects">
                <FolderOpen className="h-4 w-4" />
                <span>Tous les projets</span>
              </Link>
            </Button>
          </div>
        </section>

        {error ? (
          <Card className="border-danger/30 bg-danger-soft/50">
            <CardContent className="flex flex-col items-start justify-between gap-4 p-6 sm:flex-row sm:items-center">
              <div className="flex items-start gap-3 text-danger">
                <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
                <div>
                  <p className="font-medium">Erreur de chargement</p>
                  <p className="text-sm opacity-90">{error}</p>
                </div>
              </div>
              <Button variant="outline" size="sm" onClick={() => void loadData()}>
                <RefreshCw className="h-4 w-4" />
                <span>Réessayer</span>
              </Button>
            </CardContent>
          </Card>
        ) : null}

        <div className="grid gap-6 lg:grid-cols-3">
          {/* Carte résumé du profil */}
          <Card className="lg:col-span-1">
            <CardHeader>
              <CardTitle className="text-xl">Profil étudiant</CardTitle>
              <CardDescription>Présentation académique</CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              {loading ? (
                <div className="space-y-3">
                  <Skeleton className="h-20 w-20 rounded-2xl" />
                  <Skeleton className="h-5 w-40" />
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-3/4" />
                </div>
              ) : (
                <>
                  <div className="flex items-center gap-4">
                    <PrivateAvatar
                      avatarPath={profile?.avatar_path}
                      fullName={profile?.full_name || 'Maryem'}
                      size="lg"
                    />
                    <div className="min-w-0">
                      <p className="truncate font-serif text-xl font-semibold text-charbon">
                        {profile?.full_name || 'Maryem'}
                      </p>
                      <p className="text-sm text-rose-deep">
                        {profile?.specialty || 'Study Skills'}
                      </p>
                      {profile?.institution ? (
                        <p className="mt-0.5 truncate text-xs text-charbon-muted">
                          {profile.institution}
                        </p>
                      ) : null}
                    </div>
                  </div>
                  <p className="line-clamp-4 text-sm leading-relaxed text-charbon-soft">
                    {profile?.biography ||
                      'La présentation personnelle sera affichée ici dès qu’elle aura été complétée par Maryem.'}
                  </p>
                  <Button asChild variant="secondary" className="w-full">
                    <Link to="/profile">
                      <span>Consulter le profil complet</span>
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </Button>
                </>
              )}
            </CardContent>
          </Card>

          {/* Derniers projets à consulter */}
          <Card className="lg:col-span-2">
            <CardHeader className="flex flex-row items-center justify-between gap-4">
              <div>
                <CardTitle className="text-xl">Projets académiques récents</CardTitle>
                <CardDescription>
                  {loading
                    ? 'Chargement des travaux…'
                    : `${stats.totalProjects} projet${stats.totalProjects > 1 ? 's' : ''} disponible${stats.totalProjects > 1 ? 's' : ''} en consultation`}
                </CardDescription>
              </div>
              {projects.length > 0 ? (
                <Button asChild variant="ghost" size="sm">
                  <Link to="/projects">
                    <span>Tout voir</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </Button>
              ) : null}
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="space-y-3">
                  {[1, 2, 3].map((i) => (
                    <Skeleton key={i} className="h-20 w-full rounded-xl" />
                  ))}
                </div>
              ) : recentProjects.length === 0 ? (
                <EmptyState
                  icon={<FolderOpen className="h-6 w-6" />}
                  title="Aucun projet disponible"
                  description="Aucun projet académique n’a encore été déposé dans ce portfolio."
                />
              ) : (
                <ul className="divide-y divide-border-soft">
                  {recentProjects.map((project) => (
                    <li
                      key={project.id}
                      className="flex flex-col justify-between gap-3 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-center"
                    >
                      <div className="min-w-0 space-y-1">
                        <Link
                          to={`/projects/${project.id}`}
                          className="block truncate font-serif text-lg font-semibold text-charbon transition-colors hover:text-rose-deep"
                        >
                          {project.title}
                        </Link>
                        <p className="text-xs text-charbon-muted">
                          Ajouté le {formatDateFr(project.created_at)} ·{' '}
                          {formatFileSize(project.file_size)}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        <Button asChild variant="secondary" size="sm">
                          <Link to={`/projects/${project.id}`}>Ouvrir</Link>
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={downloadingId === project.id}
                          onClick={() => void handleDownload(project)}
                        >
                          {downloadingId === project.id ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Download className="h-3.5 w-3.5" />
                          )}
                          <span>
                            {getShortFormatBadge(project.original_filename)}
                          </span>
                        </Button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  // Tableau de bord Administrateur pour Maryem
  return (
    <div className="space-y-8 animate-fade-in">
      {/* En-tête Administrateur */}
      <section className="flex flex-col justify-between gap-5 rounded-2xl border border-border-rose bg-surface p-6 shadow-card sm:flex-row sm:items-center sm:p-8">
        <div className="space-y-1.5">
          <p className="text-xs font-medium tracking-wider text-rose-deep uppercase">
            Espace Administratrice
          </p>
          <h1 className="font-serif text-3xl font-semibold text-charbon sm:text-4xl">
            Bonjour, Maryem
          </h1>
          <p className="text-sm text-charbon-muted">{todayFormatted}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 lg:hidden">
          <Button asChild variant="outline" size="sm">
            <Link to="/profile">
              <User className="h-4 w-4" />
              <span>Mon profil</span>
            </Link>
          </Button>
          <Button variant="ghost" size="sm" onClick={handleLogout}>
            <LogOut className="h-4 w-4" />
            <span>Déconnexion</span>
          </Button>
        </div>
      </section>

      {error ? (
        <Card className="border-danger/30 bg-danger-soft/50">
          <CardContent className="flex flex-col items-start justify-between gap-4 p-6 sm:flex-row sm:items-center">
            <div className="flex items-start gap-3 text-danger">
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
              <div>
                <p className="font-medium">Impossible de charger vos statistiques</p>
                <p className="text-sm opacity-90">{error}</p>
              </div>
            </div>
            <Button variant="outline" size="sm" onClick={() => void loadData()}>
              <RefreshCw className="h-4 w-4" />
              <span>Réessayer</span>
            </Button>
          </CardContent>
        </Card>
      ) : null}

      {/* Statistiques réelles */}
      <section
        aria-label="Statistiques du portfolio"
        className="grid gap-4 sm:grid-cols-3"
      >
        <Card>
          <CardContent className="flex items-center gap-4 p-6">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-rose-poudre text-rose-deep">
              <FileText className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-medium text-charbon-muted">
                Total des projets
              </p>
              {loading ? (
                <Skeleton className="mt-1.5 h-7 w-14" />
              ) : (
                <p className="font-serif text-3xl font-semibold text-charbon">
                  {stats.totalProjects}
                </p>
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center gap-4 p-6">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-rose-poudre text-rose-deep">
              <HardDrive className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-medium text-charbon-muted">
                Espace de stockage utilisé
              </p>
              {loading ? (
                <Skeleton className="mt-1.5 h-7 w-24" />
              ) : (
                <p className="font-serif text-3xl font-semibold text-charbon">
                  {formatFileSize(stats.totalStorageBytes)}
                </p>
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center gap-4 p-6">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-rose-poudre text-rose-deep">
              <Calendar className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-medium text-charbon-muted">
                Date du dernier ajout
              </p>
              {loading ? (
                <Skeleton className="mt-1.5 h-7 w-32" />
              ) : (
                <p className="truncate font-serif text-2xl font-semibold text-charbon">
                  {stats.latestAddedAt
                    ? formatDateFr(stats.latestAddedAt)
                    : 'Aucun ajout'}
                </p>
              )}
            </div>
          </CardContent>
        </Card>
      </section>

      {/* Actions rapides + Projets récents */}
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle className="text-xl">Actions rapides</CardTitle>
            <CardDescription>
              Gérez vos documents et votre profil académique.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            <Button asChild size="lg" className="w-full justify-start">
              <Link to="/admin/projects/new">
                <Plus className="h-4 w-4" />
                <span>Ajouter un projet</span>
              </Link>
            </Button>
            <Button
              asChild
              variant="secondary"
              size="lg"
              className="w-full justify-start"
            >
              <Link to="/projects">
                <FolderOpen className="h-4 w-4" />
                <span>Voir mes projets</span>
              </Link>
            </Button>
            <Button
              asChild
              variant="outline"
              size="lg"
              className="w-full justify-start"
            >
              <Link to="/profile">
                <User className="h-4 w-4" />
                <span>Modifier mon profil</span>
              </Link>
            </Button>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between gap-4">
            <div>
              <CardTitle className="text-xl">Projets récents</CardTitle>
              <CardDescription>
                Vos derniers travaux académiques ajoutés.
              </CardDescription>
            </div>
            {projects.length > 0 ? (
              <Button asChild variant="ghost" size="sm">
                <Link to="/projects">
                  <span>Tout voir</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
            ) : null}
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="space-y-3">
                {[1, 2, 3].map((i) => (
                  <Skeleton key={i} className="h-18 w-full rounded-xl" />
                ))}
              </div>
            ) : recentProjects.length === 0 ? (
              <EmptyState
                icon={<FolderOpen className="h-6 w-6" />}
                title="Votre portfolio est prêt"
                description="Ajoutez votre premier projet académique (PDF, Word, Excel, CSV, PowerPoint…) pour commencer à constituer votre dossier."
                action={
                  <Button asChild>
                    <Link to="/admin/projects/new">
                      <Plus className="h-4 w-4" />
                      <span>Ajouter mon premier projet</span>
                    </Link>
                  </Button>
                }
              />
            ) : (
              <ul className="divide-y divide-border-soft">
                {recentProjects.map((project) => (
                  <li
                    key={project.id}
                    className="flex flex-col justify-between gap-3 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-center"
                  >
                    <div className="min-w-0 space-y-1">
                      <Link
                        to={`/projects/${project.id}`}
                        className="block truncate font-serif text-lg font-semibold text-charbon transition-colors hover:text-rose-deep"
                      >
                        {project.title}
                      </Link>
                      <p className="text-xs text-charbon-muted">
                        Ajouté le {formatDateFr(project.created_at)} ·{' '}
                        {formatFileSize(project.file_size)}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <Button asChild variant="secondary" size="sm">
                        <Link to={`/projects/${project.id}`}>Ouvrir</Link>
                      </Button>
                      <Button asChild variant="outline" size="sm">
                        <Link to={`/admin/projects/${project.id}/edit`}>
                          <Pencil className="h-3.5 w-3.5" />
                          <span>Modifier</span>
                        </Link>
                      </Button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
