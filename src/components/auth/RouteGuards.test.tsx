import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { ProtectedRoute } from '@/components/auth/ProtectedRoute';
import { AdminRoute } from '@/components/auth/AdminRoute';

const mockUseAuth = vi.fn();

vi.mock('@/contexts/AuthContext', () => ({
  useAuth: () => mockUseAuth(),
}));

function renderRoutes(initialPath: string) {
  return render(
    <MemoryRouter initialEntries={[initialPath]}>
      <Routes>
        <Route path="/login" element={<div>Page Connexion</div>} />
        <Route element={<ProtectedRoute />}>
          <Route path="/projects" element={<div>Liste Projets</div>} />
          <Route element={<AdminRoute />}>
            <Route
              path="/admin/projects/new"
              element={<div>Formulaire Admin</div>}
            />
          </Route>
        </Route>
      </Routes>
    </MemoryRouter>,
  );
}

describe('Route guards (ProtectedRoute & AdminRoute)', () => {
  it('redirige un utilisateur non authentifié vers /login', () => {
    mockUseAuth.mockReturnValue({
      user: null,
      role: null,
      isAdmin: false,
      isLoading: false,
    });

    renderRoutes('/projects');
    expect(screen.getByText('Page Connexion')).toBeInTheDocument();
  });

  it('empêche l’enseignant d’accéder aux routes administrateur', () => {
    mockUseAuth.mockReturnValue({
      user: { id: 'teacher-id' },
      role: 'teacher',
      isAdmin: false,
      isLoading: false,
    });

    renderRoutes('/admin/projects/new');
    expect(screen.getByText('Liste Projets')).toBeInTheDocument();
    expect(screen.queryByText('Formulaire Admin')).not.toBeInTheDocument();
  });

  it('autorise Maryem (admin) à accéder aux routes administrateur', () => {
    mockUseAuth.mockReturnValue({
      user: { id: 'admin-id' },
      role: 'admin',
      isAdmin: true,
      isLoading: false,
    });

    renderRoutes('/admin/projects/new');
    expect(screen.getByText('Formulaire Admin')).toBeInTheDocument();
  });
});
