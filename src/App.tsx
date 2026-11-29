import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { Toaster } from 'sonner';
import { AuthProvider } from '@/contexts/AuthContext';
import { ProtectedRoute } from '@/components/auth/ProtectedRoute';
import { AdminRoute } from '@/components/auth/AdminRoute';
import { AppLayout } from '@/components/layout/AppLayout';
import { LoginPage } from '@/pages/LoginPage';
import { ResetPasswordPage } from '@/pages/ResetPasswordPage';
import { DashboardPage } from '@/pages/DashboardPage';
import { ProjectsPage } from '@/pages/ProjectsPage';
import { ProfilePage } from '@/pages/ProfilePage';

const ProjectDetailPage = lazy(() =>
  import('@/pages/ProjectDetailPage').then((m) => ({
    default: m.ProjectDetailPage,
  })),
);

const ProjectFormPage = lazy(() =>
  import('@/pages/ProjectFormPage').then((m) => ({
    default: m.ProjectFormPage,
  })),
);

function RouteLoadingFallback() {
  return (
    <div className="flex min-h-[40vh] flex-col items-center justify-center gap-3 text-charbon-soft">
      <Loader2 className="h-6 w-6 animate-spin text-rose-deep" />
      <p className="text-sm font-medium">Chargement de la page…</p>
    </div>
  );
}

export function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/reset-password" element={<ResetPasswordPage />} />

          <Route element={<ProtectedRoute />}>
            <Route element={<AppLayout />}>
              <Route path="/dashboard" element={<DashboardPage />} />
              <Route path="/projects" element={<ProjectsPage />} />
              <Route
                path="/projects/:id"
                element={
                  <Suspense fallback={<RouteLoadingFallback />}>
                    <ProjectDetailPage />
                  </Suspense>
                }
              />
              <Route path="/profile" element={<ProfilePage />} />

              <Route element={<AdminRoute />}>
                <Route
                  path="/admin/projects/new"
                  element={
                    <Suspense fallback={<RouteLoadingFallback />}>
                      <ProjectFormPage mode="create" />
                    </Suspense>
                  }
                />
                <Route
                  path="/admin/projects/:id/edit"
                  element={
                    <Suspense fallback={<RouteLoadingFallback />}>
                      <ProjectFormPage mode="edit" />
                    </Suspense>
                  }
                />
              </Route>
            </Route>
          </Route>

          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </BrowserRouter>
      <Toaster
        position="top-right"
        toastOptions={{
          style: {
            background: '#FFFFFF',
            color: '#343039',
            border: '1px solid #E5CDD7',
            borderRadius: '0.875rem',
          },
        }}
      />
    </AuthProvider>
  );
}

export default App;
