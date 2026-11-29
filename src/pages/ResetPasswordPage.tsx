import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, CheckCircle2, Loader2, Lock } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';
import { resetPasswordSchema } from '@/lib/validation';
import { updateUserPassword } from '@/services/auth.service';
import { BrandMark } from '@/components/layout/BrandMark';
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

export function ResetPasswordPage() {
  const { session, isLoading, isConfigured } = useAuth();
  const navigate = useNavigate();

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [updated, setUpdated] = useState(false);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);

    const parsed = resetPasswordSchema.safeParse({ password, confirmPassword });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Mot de passe invalide.');
      return;
    }

    setSubmitting(true);
    try {
      await updateUserPassword(parsed.data.password);
      setUpdated(true);
      toast.success('Votre mot de passe a été mis à jour.');
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Impossible de mettre à jour le mot de passe.',
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-cream px-4 py-8">
      <div className="w-full max-w-md animate-fade-in">
        <div className="mb-8 flex justify-center">
          <BrandMark />
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-2xl">Nouveau mot de passe</CardTitle>
            <CardDescription>
              Choisissez un nouveau mot de passe d’au moins 8 caractères.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="flex items-center justify-center py-8 text-charbon-muted">
                <Loader2 className="h-6 w-6 animate-spin text-rose-deep" />
              </div>
            ) : updated ? (
              <div className="space-y-4 text-center">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-success-soft text-success">
                  <CheckCircle2 className="h-6 w-6" />
                </div>
                <p className="text-sm text-charbon-soft">
                  Votre mot de passe a été modifié avec succès.
                </p>
                <Button
                  className="w-full"
                  onClick={() => navigate('/dashboard', { replace: true })}
                >
                  Accéder à la plateforme
                </Button>
              </div>
            ) : !isConfigured || !session ? (
              <div className="space-y-4">
                <div className="flex items-start gap-2.5 rounded-xl border border-border-rose bg-rose-poudre/40 p-3.5 text-sm text-charbon-soft">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-deep" />
                  <span>
                    Ce lien de réinitialisation est invalide ou a expiré.
                    Demandez un nouveau lien depuis la page de connexion.
                  </span>
                </div>
                <Button asChild variant="outline" className="w-full">
                  <Link to="/login">Retour à la connexion</Link>
                </Button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4" noValidate>
                {error ? (
                  <div
                    role="alert"
                    className="flex items-start gap-2 rounded-xl border border-danger/25 bg-danger-soft px-3.5 py-2.5 text-xs text-danger"
                  >
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{error}</span>
                  </div>
                ) : null}

                <div className="space-y-2">
                  <Label htmlFor="new-password">Nouveau mot de passe</Label>
                  <div className="relative">
                    <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-charbon-muted" />
                    <Input
                      id="new-password"
                      type="password"
                      autoComplete="new-password"
                      placeholder="Minimum 8 caractères"
                      className="pl-10"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      disabled={submitting}
                      required
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="confirm-password">
                    Confirmer le mot de passe
                  </Label>
                  <div className="relative">
                    <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-charbon-muted" />
                    <Input
                      id="confirm-password"
                      type="password"
                      autoComplete="new-password"
                      placeholder="Répétez le mot de passe"
                      className="pl-10"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      disabled={submitting}
                      required
                    />
                  </div>
                </div>

                <Button type="submit" className="w-full" disabled={submitting}>
                  {submitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Enregistrement…</span>
                    </>
                  ) : (
                    'Enregistrer le nouveau mot de passe'
                  )}
                </Button>
              </form>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
