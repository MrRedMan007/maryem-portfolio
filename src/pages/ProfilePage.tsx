import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  Building2,
  Camera,
  GraduationCap,
  Loader2,
  Pencil,
  RefreshCw,
  Save,
  Trash2,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import type { Profile } from '@/types/database';
import { useAuth } from '@/contexts/AuthContext';
import { profileSchema, validateAvatarFile } from '@/lib/validation';
import {
  getAcademicProfile,
  saveAcademicProfile,
} from '@/services/profile.service';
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
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';

export function ProfilePage() {
  const { user, isAdmin } = useAuth();
  const avatarInputRef = useRef<HTMLInputElement | null>(null);

  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isEditing, setIsEditing] = useState(false);

  const [fullName, setFullName] = useState('');
  const [specialty, setSpecialty] = useState('Management et Comptabilité');
  const [institution, setInstitution] = useState('');
  const [biography, setBiography] = useState('');
  const [academicBackground, setAcademicBackground] = useState('');

  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreviewUrl, setAvatarPreviewUrl] = useState<string | null>(null);
  const [removeAvatar, setRemoveAvatar] = useState(false);
  const [avatarError, setAvatarError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const syncFormWithProfile = useCallback((data: Profile | null) => {
    setFullName(data?.full_name ?? '');
    setSpecialty(data?.specialty || 'Management et Comptabilité');
    setInstitution(data?.institution ?? '');
    setBiography(data?.biography ?? '');
    setAcademicBackground(data?.academic_background ?? '');
    setAvatarFile(null);
    setRemoveAvatar(false);
    setAvatarError(null);
    setFormError(null);
    setAvatarPreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
  }, []);

  const [reloadCount, setReloadCount] = useState(0);

  const loadProfile = useCallback(() => {
    setLoading(true);
    setError(null);
    setReloadCount((c) => c + 1);
  }, []);

  useEffect(() => {
    let active = true;
    getAcademicProfile()
      .then((data) => {
        if (!active) return;
        setProfile(data);
        syncFormWithProfile(data);
        setError(null);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setError(
          err instanceof Error
            ? err.message
            : 'Impossible de charger le profil académique.',
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [syncFormWithProfile, reloadCount]);

  useEffect(() => {
    return () => {
      if (avatarPreviewUrl) {
        URL.revokeObjectURL(avatarPreviewUrl);
      }
    };
  }, [avatarPreviewUrl]);

  async function handleAvatarChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    setAvatarError(null);
    const result = await validateAvatarFile(file);
    if (!result.valid) {
      setAvatarError(result.error ?? 'Image invalide.');
      return;
    }

    setAvatarFile(file);
    setRemoveAvatar(false);
    setAvatarPreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return URL.createObjectURL(file);
    });
  }

  async function handleSave(event: React.FormEvent) {
    event.preventDefault();
    if (!isAdmin || !user) return;
    setFormError(null);

    const parsed = profileSchema.safeParse({
      full_name: fullName,
      specialty,
      institution,
      biography,
      academic_background: academicBackground,
    });

    if (!parsed.success) {
      setFormError(
        parsed.error.issues[0]?.message ?? 'Veuillez vérifier les informations saisies.',
      );
      return;
    }

    setSaving(true);
    try {
      const updated = await saveAcademicProfile({
        userId: user.id,
        existingProfile: profile,
        ...parsed.data,
        avatarFile,
        removeAvatar,
      });
      setProfile(updated);
      syncFormWithProfile(updated);
      setIsEditing(false);
      toast.success('Profil enregistré avec succès.');
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : 'Impossible d’enregistrer votre profil.';
      setFormError(message);
      toast.error(message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6 animate-fade-in">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div className="space-y-1">
          <p className="text-xs font-medium tracking-wider text-rose-deep uppercase">
            Identité académique
          </p>
          <h1 className="font-serif text-3xl font-semibold text-charbon sm:text-4xl">
            {isAdmin ? 'Mon profil' : 'Profil académique'}
          </h1>
          <p className="text-sm text-charbon-muted">
            {isAdmin
              ? 'Personnalisez votre présentation académique visible par votre enseignant.'
              : 'Profil académique de Maryem (consultation en lecture seule).'}
          </p>
        </div>

        {isAdmin && !loading && !error ? (
          isEditing ? (
            <Button
              type="button"
              variant="outline"
              disabled={saving}
              onClick={() => {
                syncFormWithProfile(profile);
                setIsEditing(false);
              }}
            >
              <X className="h-4 w-4" />
              <span>Annuler</span>
            </Button>
          ) : (
            <Button type="button" onClick={() => setIsEditing(true)}>
              <Pencil className="h-4 w-4" />
              <span>Modifier mon profil</span>
            </Button>
          )
        ) : null}
      </div>

      {error ? (
        <Card className="border-danger/30 bg-danger-soft/50">
          <CardContent className="flex flex-col items-start justify-between gap-4 p-6 sm:flex-row sm:items-center">
            <div className="flex items-start gap-3 text-danger">
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
              <div>
                <p className="font-medium">Impossible de charger le profil</p>
                <p className="text-sm opacity-90">{error}</p>
              </div>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => void loadProfile()}
            >
              <RefreshCw className="h-4 w-4" />
              <span>Réessayer</span>
            </Button>
          </CardContent>
        </Card>
      ) : loading ? (
        <Card>
          <CardContent className="space-y-6 p-6 sm:p-8">
            <div className="flex items-center gap-5">
              <Skeleton className="h-24 w-24 rounded-2xl" />
              <div className="space-y-2">
                <Skeleton className="h-7 w-48" />
                <Skeleton className="h-5 w-64" />
              </div>
            </div>
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-24 w-full" />
          </CardContent>
        </Card>
      ) : isEditing && isAdmin ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-2xl">Modifier les informations</CardTitle>
            <CardDescription>
              Renseignez librement vos informations académiques. La photo de
              profil est facultative et reste strictement privée.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSave} className="space-y-6" noValidate>
              {formError ? (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-xl border border-danger/25 bg-danger-soft px-4 py-3 text-sm text-danger"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{formError}</span>
                </div>
              ) : null}

              {/* Photo de profil optionnelle */}
              <div className="flex flex-col items-start gap-4 rounded-2xl border border-border-soft bg-cream/60 p-4 sm:flex-row sm:items-center">
                <PrivateAvatar
                  avatarPath={removeAvatar ? null : profile?.avatar_path}
                  fullName={fullName || 'Maryem'}
                  previewUrl={avatarPreviewUrl}
                  size="lg"
                />
                <div className="space-y-2">
                  <p className="text-sm font-medium text-charbon">
                    Photo de profil (facultative)
                  </p>
                  <p className="text-xs text-charbon-muted">
                    JPG, PNG ou WebP · 5 Mo maximum
                  </p>
                  <input
                    ref={avatarInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleAvatarChange}
                    className="sr-only"
                  />
                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      disabled={saving}
                      onClick={() => avatarInputRef.current?.click()}
                    >
                      <Camera className="h-3.5 w-3.5" />
                      <span>Choisir une photo</span>
                    </Button>
                    {(profile?.avatar_path && !removeAvatar) || avatarFile ? (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        disabled={saving}
                        onClick={() => {
                          setAvatarFile(null);
                          setAvatarPreviewUrl((prev) => {
                            if (prev) URL.revokeObjectURL(prev);
                            return null;
                          });
                          setRemoveAvatar(true);
                        }}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>Supprimer la photo</span>
                      </Button>
                    ) : null}
                  </div>
                  {avatarError ? (
                    <p className="text-xs text-danger">{avatarError}</p>
                  ) : null}
                </div>
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="profile-fullname">Nom complet</Label>
                  <Input
                    id="profile-fullname"
                    placeholder="Votre nom et prénom"
                    maxLength={160}
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    disabled={saving}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="profile-specialty">Spécialité</Label>
                  <Input
                    id="profile-specialty"
                    placeholder="Management et Comptabilité"
                    maxLength={160}
                    value={specialty}
                    onChange={(e) => setSpecialty(e.target.value)}
                    disabled={saving}
                    required
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="profile-institution">Établissement</Label>
                <Input
                  id="profile-institution"
                  placeholder="Nom de votre école, faculté ou université"
                  maxLength={200}
                  value={institution}
                  onChange={(e) => setInstitution(e.target.value)}
                  disabled={saving}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="profile-biography">
                  Présentation personnelle
                </Label>
                <Textarea
                  id="profile-biography"
                  placeholder="Présentez votre profil, vos centres d’intérêt académiques et vos objectifs professionnels…"
                  rows={5}
                  maxLength={4000}
                  value={biography}
                  onChange={(e) => setBiography(e.target.value)}
                  disabled={saving}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="profile-academic">Parcours académique</Label>
                <Textarea
                  id="profile-academic"
                  placeholder="Décrivez votre cursus, vos diplômes en cours, spécialisations et réalisations…"
                  rows={5}
                  maxLength={4000}
                  value={academicBackground}
                  onChange={(e) => setAcademicBackground(e.target.value)}
                  disabled={saving}
                />
              </div>

              <div className="flex flex-col-reverse gap-3 border-t border-border-soft pt-5 sm:flex-row sm:justify-end">
                <Button
                  type="button"
                  variant="outline"
                  disabled={saving}
                  onClick={() => {
                    syncFormWithProfile(profile);
                    setIsEditing(false);
                  }}
                >
                  Annuler
                </Button>
                <Button type="submit" size="lg" disabled={saving}>
                  {saving ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Enregistrement…</span>
                    </>
                  ) : (
                    <>
                      <Save className="h-4 w-4" />
                      <span>Enregistrer le profil</span>
                    </>
                  )}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      ) : (
        <Card className="overflow-hidden">
          <div className="border-b border-border-rose bg-rose-poudre/40 px-6 py-8 sm:px-8">
            <div className="flex flex-col items-start gap-5 sm:flex-row sm:items-center">
              <PrivateAvatar
                avatarPath={profile?.avatar_path}
                fullName={profile?.full_name || 'Maryem'}
                size="xl"
              />
              <div className="space-y-2">
                <Badge variant="default">
                  <GraduationCap className="h-3.5 w-3.5" />
                  <span>
                    {profile?.specialty || 'Management et Comptabilité'}
                  </span>
                </Badge>
                <h2 className="font-serif text-3xl font-semibold text-charbon">
                  {profile?.full_name || (
                    <span className="italic text-charbon-muted">
                      Nom complet à renseigner
                    </span>
                  )}
                </h2>
                <div className="flex items-center gap-2 text-sm text-charbon-soft">
                  <Building2 className="h-4 w-4 text-rose-deep" />
                  <span>
                    {profile?.institution || (
                      <span className="italic text-charbon-muted">
                        Établissement à renseigner
                      </span>
                    )}
                  </span>
                </div>
              </div>
            </div>
          </div>

          <CardContent className="space-y-8 p-6 sm:p-8">
            <section className="space-y-2.5">
              <div className="flex items-center gap-2 text-charbon">
                <BookOpen className="h-4 w-4 text-rose-deep" />
                <h3 className="font-serif text-2xl font-semibold">
                  Présentation personnelle
                </h3>
              </div>
              {profile?.biography ? (
                <p className="whitespace-pre-line text-sm leading-relaxed text-charbon-soft sm:text-base">
                  {profile.biography}
                </p>
              ) : (
                <p className="text-sm italic text-charbon-muted">
                  {isAdmin
                    ? 'Cliquez sur « Modifier mon profil » pour rédiger votre présentation personnelle.'
                    : 'Non renseignée pour le moment.'}
                </p>
              )}
            </section>

            <Separator />

            <section className="space-y-2.5">
              <div className="flex items-center gap-2 text-charbon">
                <GraduationCap className="h-4 w-4 text-rose-deep" />
                <h3 className="font-serif text-2xl font-semibold">
                  Parcours académique
                </h3>
              </div>
              {profile?.academic_background ? (
                <p className="whitespace-pre-line text-sm leading-relaxed text-charbon-soft sm:text-base">
                  {profile.academic_background}
                </p>
              ) : (
                <p className="text-sm italic text-charbon-muted">
                  {isAdmin
                    ? 'Cliquez sur « Modifier mon profil » pour détailler votre parcours académique.'
                    : 'Non renseigné pour le moment.'}
                </p>
              )}
            </section>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
