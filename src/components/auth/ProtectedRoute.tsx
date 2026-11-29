import { Navigate, Outlet } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';

export function ProtectedRoute() {
  const { user, role, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center bg-cream px-4">
        <div className="flex flex-col items-center gap-3 text-charbon-soft">
          <Loader2 className="h-7 w-7 animate-spin text-rose-deep" />
          <p className="text-sm font-medium">
            Vérification de votre session…
          </p>
        </div>
      </div>
    );
  }

  if (!user || !role) {
    return <Navigate to="/login" replace />;
  }

  return <Outlet />;
}
