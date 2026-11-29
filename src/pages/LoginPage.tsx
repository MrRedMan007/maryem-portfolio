import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
} from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';
import { forgotPasswordSchema, loginSchema } from '@/lib/validation';
import { requestPasswordReset } from '@/services/auth.service';
import { BrandMark } from '@/components/layout/BrandMark';
import { ConfigRequiredNotice } from '@/components/layout/ConfigRequiredNotice';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export function LoginPage() {
  const {
    session,
    user,
    role,
    isLoading,
    isConfigured,
    authError,
    signIn,
    retryRoleCheck,
    clearAuthError,
  } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [retryingRole, setRetryingRole] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [resetDialogOpen, setResetDialogOpen] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetSubmitting, setResetSubmitting] = useState(false);
  const [resetError, setResetError] = useState<string | null>(null);
  const [resetSent, setResetSent] = useState(false);

  if (!isLoading && user && role) {
    return <Navigate to="/dashboard" replace />;
  }

  async function handleLoginSubmit(event: React.FormEvent) {
    event.preventDefault();
    setFormError(null);
    clearAuthError();

    const parsed = loginSchema.safeParse({ email, password });
    if (!parsed.success) {
      setFormError(parsed.error.issues[0]?.message ?? 'Champs invalides.');
      return;
    }

    setSubmitting(true);
    try {
      const resolvedRole = await signIn(parsed.data.email, parsed.data.password);
      toast.success(
        resolvedRole === 'admin'
          ? 'Bienvenue, Maryem.'
          : 'Connexion réussie à l’espace enseignant.',
      );
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setFormError(
        err instanceof Error
          ? err.message
          : 'Impossible de vous connecter pour le moment.',
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleForgotPasswordSubmit(event: React.FormEvent) {
    event.preventDefault();
    setResetError(null);

    const parsed = forgotPasswordSchema.safeParse({ email: resetEmail });
    if (!parsed.success) {
      setResetError(parsed.error.issues[0]?.message ?? 'Adresse e-mail invalide.');
      return;
    }

    setResetSubmitting(true);
    try {
      await requestPasswordReset(parsed.data.email);
      setResetSent(true);
      toast.success(
        'Si un compte correspond à cette adresse, un lien de réinitialisation a été envoyé.',
      );
    } catch (err) {
      setResetError(
        err instanceof Error
          ? err.message
          : 'Impossible d’envoyer le lien de réinitialisation.',
      );
    } finally {
      setResetSubmitting(false);
    }
  }

  const displayedError = formError ?? authError;

  return (
    <div className="flex min-h-dvh flex-col justify-between bg-cream px-4 py-8 sm:px-6">
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center animate-fade-in">
        <div className="mb-8 flex flex-col items-center text-center">
          <BrandMark className="mb-4" />
          <p className="max-w-sm text-sm leading-relaxed text-charbon-muted">
            Espace académique privé dédié au suivi et à la présentation des
            projets en Management et Comptabilité.
          </p>
        </div>

        {!isConfigured ? (
          <div className="mb-5">
            <ConfigRequiredNotice />
          </div>
        ) : null}

        <Card className="border-border-soft bg-surface">
          <CardHeader className="space-y-1 pb-5">
            <CardTitle className="text-2xl">Connexion</CardTitle>
            <CardDescription>
              Accès réservé exclusivement aux comptes autorisés.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleLoginSubmit} className="space-y-4" noValidate>
              {displayedError ? (
                <div
                  role="alert"
                  className="space-y-2.5 rounded-xl border border-danger/25 bg-danger-soft px-3.5 py-3 text-sm text-danger"
                >
                  <div className="flex items-start gap-2.5">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{displayedError}</span>
                  </div>
                  {session && !role ? (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={retryingRole}
                      onClick={async () => {
                        setRetryingRole(true);
                        const resolved = await retryRoleCheck();
                        setRetryingRole(false);
                        if (resolved) {
                          navigate('/dashboard', { replace: true });
                        }
                      }}
                    >
                      {retryingRole ? (
                        <>
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          <span>Vérification…</span>
                        </>
                      ) : (
                        'Réessayer la vérification'
                      )}
                    </Button>
                  ) : null}
                </div>
              ) : null}

              <div className="space-y-2">
                <Label htmlFor="login-email">Adresse e-mail</Label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-charbon-muted" />
                  <Input
                    id="login-email"
                    type="email"
                    autoComplete="email"
                    placeholder="votre.adresse@domaine.fr"
                    className="pl-10"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    disabled={submitting || !isConfigured}
                    required
                  />
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label htmlFor="login-password">Mot de passe</Label>
                  <button
                    type="button"
                    disabled={!isConfigured}
                    onClick={() => {
                      setResetEmail(email);
                      setResetError(null);
                      setResetSent(false);
                      setResetDialogOpen(true);
                    }}
                    className="text-xs font-medium text-rose-deep transition-colors hover:text-charbon hover:underline disabled:opacity-50 cursor-pointer"
                  >
                    Mot de passe oublié ?
                  </button>
                </div>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-charbon-muted" />
                  <Input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    placeholder="••••••••"
                    className="pl-10 pr-10"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    disabled={submitting || !isConfigured}
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-charbon-muted hover:text-charbon cursor-pointer"
                    aria-label={
                      showPassword
                        ? 'Masquer le mot de passe'
                        : 'Afficher le mot de passe'
                    }
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              <Button
                type="submit"
                size="lg"
                className="mt-2 w-full"
                disabled={submitting || !isConfigured}
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Connexion en cours…</span>
                  </>
                ) : (
                  'Se connecter'
                )}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>

      <p className="mt-8 text-center text-xs text-charbon-muted">
        Plateforme académique privée · Aucune inscription publique
      </p>

      <Dialog open={resetDialogOpen} onOpenChange={setResetDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Réinitialiser le mot de passe</DialogTitle>
            <DialogDescription>
              Saisissez l’adresse e-mail associée à votre compte pour recevoir un
              lien sécurisé de réinitialisation.
            </DialogDescription>
          </DialogHeader>

          {resetSent ? (
            <div className="space-y-4">
              <div className="rounded-xl border border-success/20 bg-success-soft p-4 text-sm text-success">
                Un e-mail de réinitialisation vient d’être envoyé si cette
                adresse correspond à un compte autorisé. Vérifiez votre boîte de
                réception.
              </div>
              <Button
                type="button"
                className="w-full"
                onClick={() => setResetDialogOpen(false)}
              >
                Retour à la connexion
              </Button>
            </div>
          ) : (
            <form
              onSubmit={handleForgotPasswordSubmit}
              className="space-y-4"
              noValidate
            >
              {resetError ? (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-xl border border-danger/25 bg-danger-soft px-3.5 py-2.5 text-xs text-danger"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{resetError}</span>
                </div>
              ) : null}

              <div className="space-y-2">
                <Label htmlFor="reset-email">Adresse e-mail</Label>
                <Input
                  id="reset-email"
                  type="email"
                  autoComplete="email"
                  placeholder="votre.adresse@domaine.fr"
                  value={resetEmail}
                  onChange={(e) => setResetEmail(e.target.value)}
                  disabled={resetSubmitting}
                  required
                />
              </div>

              <div className="flex justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setResetDialogOpen(false)}
                  disabled={resetSubmitting}
                >
                  Annuler
                </Button>
                <Button type="submit" disabled={resetSubmitting}>
                  {resetSubmitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Envoi…</span>
                    </>
                  ) : (
                    'Envoyer le lien'
                  )}
                </Button>
              </div>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
