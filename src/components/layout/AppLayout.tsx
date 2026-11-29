import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  FolderOpen,
  LayoutDashboard,
  LogOut,
  Menu,
  Plus,
  User,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';
import { BrandMark } from '@/components/layout/BrandMark';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

interface NavItem {
  to: string;
  label: string;
  icon: typeof LayoutDashboard;
}

export function AppLayout() {
  const { isAdmin, signOut } = useAuth();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const navItems: NavItem[] = [
    {
      to: '/dashboard',
      label: isAdmin ? 'Tableau de bord' : 'Accueil',
      icon: LayoutDashboard,
    },
    {
      to: '/projects',
      label: isAdmin ? 'Mes projets' : 'Projets',
      icon: FolderOpen,
    },
    {
      to: '/profile',
      label: isAdmin ? 'Mon profil' : 'Profil académique',
      icon: User,
    },
  ];

  async function handleLogout() {
    if (isLoggingOut) return;
    setIsLoggingOut(true);
    try {
      await signOut();
      toast.success('Vous êtes déconnecté(e).');
      navigate('/login', { replace: true });
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : 'Erreur lors de la déconnexion.',
      );
    } finally {
      setIsLoggingOut(false);
    }
  }

  return (
    <div className="flex min-h-dvh flex-col bg-cream text-charbon">
      <header className="sticky top-0 z-40 border-b border-border-soft bg-surface/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <Link
            to="/dashboard"
            className="shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-antique rounded-xl"
            aria-label="Accueil Maryem Portfolio"
          >
            <BrandMark />
          </Link>

          <nav
            aria-label="Navigation principale"
            className="hidden items-center gap-1 lg:flex"
          >
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) =>
                    cn(
                      'inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-lg px-3.5 py-2 text-sm font-medium transition-colors',
                      isActive
                        ? 'bg-rose-poudre text-charbon'
                        : 'text-charbon-soft hover:bg-cream hover:text-charbon',
                    )
                  }
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
          </nav>

          <div className="hidden shrink-0 items-center gap-2.5 lg:flex">
            {isAdmin ? (
              <Button asChild size="sm">
                <Link to="/admin/projects/new">
                  <Plus className="h-4 w-4" />
                  <span>Ajouter un projet</span>
                </Link>
              </Button>
            ) : (
              <Badge variant="secondary" className="whitespace-nowrap px-3 py-1">
                Espace Enseignant · Lecture seule
              </Badge>
            )}

            <Button
              variant="ghost"
              size="sm"
              onClick={handleLogout}
              disabled={isLoggingOut}
              aria-label="Se déconnecter"
            >
              <LogOut className="h-4 w-4" />
              <span>Déconnexion</span>
            </Button>
          </div>

          <div className="flex shrink-0 items-center gap-2 lg:hidden">
            {isAdmin ? (
              <Button asChild size="icon-sm" aria-label="Ajouter un projet">
                <Link to="/admin/projects/new">
                  <Plus className="h-4 w-4" />
                </Link>
              </Button>
            ) : null}
            <Button
              variant="outline"
              size="icon-sm"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-expanded={mobileMenuOpen}
              aria-label={mobileMenuOpen ? 'Fermer le menu' : 'Ouvrir le menu'}
            >
              {mobileMenuOpen ? (
                <X className="h-4 w-4" />
              ) : (
                <Menu className="h-4 w-4" />
              )}
            </Button>
          </div>
        </div>

        {mobileMenuOpen ? (
          <div className="border-t border-border-soft bg-surface px-4 pb-5 pt-3 shadow-card lg:hidden">
            <div className="mb-3 flex items-center justify-between">
              <Badge variant={isAdmin ? 'default' : 'secondary'}>
                {isAdmin ? 'Administratrice · Maryem' : 'Enseignant · Lecture seule'}
              </Badge>
            </div>
            <nav
              aria-label="Navigation mobile"
              className="flex flex-col gap-1"
            >
              {navItems.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    onClick={() => setMobileMenuOpen(false)}
                    className={({ isActive }) =>
                      cn(
                        'flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors',
                        isActive
                          ? 'bg-rose-poudre text-charbon'
                          : 'text-charbon-soft hover:bg-cream hover:text-charbon',
                      )
                    }
                  >
                    <Icon className="h-4 w-4" />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}

              {isAdmin ? (
                <Link
                  to="/admin/projects/new"
                  onClick={() => setMobileMenuOpen(false)}
                  className="mt-2 flex items-center justify-center gap-2 rounded-xl bg-charbon px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-charbon/90"
                >
                  <Plus className="h-4 w-4" />
                  <span>Ajouter un projet</span>
                </Link>
              ) : null}

              <Button
                variant="outline"
                className="mt-2 w-full justify-center"
                onClick={handleLogout}
                disabled={isLoggingOut}
              >
                <LogOut className="h-4 w-4" />
                <span>Déconnexion</span>
              </Button>
            </nav>
          </div>
        ) : null}
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        <Outlet />
      </main>

      <footer className="border-t border-border-soft bg-surface/60 py-5">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 text-xs text-charbon-muted sm:flex-row sm:px-6 lg:px-8">
          <p>Maryem Portfolio — Espace académique privé</p>
          <p>Management et Comptabilité</p>
        </div>
      </footer>
    </div>
  );
}
