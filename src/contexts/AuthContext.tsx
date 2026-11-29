import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import type { Session, User } from '@supabase/supabase-js';
import type { AppRole } from '@/types/database';
import { env } from '@/config/env';
import { supabase } from '@/lib/supabase';
import {
  fetchCurrentUserRole,
  signInWithEmail,
  signOutUser,
} from '@/services/auth.service';

interface AuthContextValue {
  session: Session | null;
  user: User | null;
  role: AppRole | null;
  isAdmin: boolean;
  isTeacher: boolean;
  isLoading: boolean;
  isConfigured: boolean;
  isPasswordRecovery: boolean;
  authError: string | null;
  signIn: (email: string, password: string) => Promise<AppRole>;
  signOut: () => Promise<void>;
  retryRoleCheck: () => Promise<AppRole | null>;
  clearAuthError: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [role, setRole] = useState<AppRole | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(env.isSupabaseConfigured);
  const [isPasswordRecovery, setIsPasswordRecovery] = useState<boolean>(false);
  const [authError, setAuthError] = useState<string | null>(null);

  // Déduplique les appels concurrents à get_my_role() pour le même utilisateur
  const inFlightRoleRef = useRef<{
    userId: string;
    promise: Promise<AppRole | null>;
  } | null>(null);

  const resolveRoleForSession = useCallback(
    async (activeSession: Session | null): Promise<AppRole | null> => {
      const userId = activeSession?.user?.id;
      if (!userId) {
        inFlightRoleRef.current = null;
        setRole(null);
        return null;
      }

      if (inFlightRoleRef.current?.userId === userId) {
        return inFlightRoleRef.current.promise;
      }

      const promise = (async (): Promise<AppRole | null> => {
        try {
          const fetchedRole = await fetchCurrentUserRole();
          if (!fetchedRole) {
            setRole(null);
            setAuthError(
              'Ce compte ne dispose pas d’autorisation d’accès à Portfolio Maryem.',
            );
            await signOutUser().catch(() => undefined);
            setSession(null);
            return null;
          }
          setRole(fetchedRole);
          setAuthError(null);
          return fetchedRole;
        } catch (err) {
          const message =
            err instanceof Error
              ? err.message
              : 'Erreur lors de la vérification des autorisations.';
          // Fail-closed : aucun accès privé tant que le rôle n'est pas confirmé
          setRole(null);
          setAuthError(message);
          return null;
        } finally {
          if (inFlightRoleRef.current?.userId === userId) {
            inFlightRoleRef.current = null;
          }
        }
      })();

      inFlightRoleRef.current = { userId, promise };
      return promise;
    },
    [],
  );

  useEffect(() => {
    if (!env.isSupabaseConfigured || !supabase) {
      return;
    }

    let isMounted = true;

    async function initialize() {
      if (!supabase) return;
      try {
        const {
          data: { session: initialSession },
        } = await supabase.auth.getSession();

        if (!isMounted) return;
        setSession(initialSession);
        if (initialSession) {
          await resolveRoleForSession(initialSession);
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }

    void initialize();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, nextSession) => {
      if (!isMounted) return;

      if (event === 'PASSWORD_RECOVERY') {
        setIsPasswordRecovery(true);
      } else if (event === 'SIGNED_OUT') {
        setIsPasswordRecovery(false);
        inFlightRoleRef.current = null;
      }

      setSession(nextSession);

      if (!nextSession) {
        setRole(null);
        setIsLoading(false);
        return;
      }

      // Différer l'appel RPC hors du callback synchrone onAuthStateChange
      window.setTimeout(() => {
        if (!isMounted) return;
        void resolveRoleForSession(nextSession).finally(() => {
          if (isMounted) setIsLoading(false);
        });
      }, 0);
    });

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, [resolveRoleForSession]);

  const signIn = useCallback(
    async (email: string, password: string): Promise<AppRole> => {
      setAuthError(null);
      const data = await signInWithEmail(email, password);
      const activeSession = data.session;
      setSession(activeSession);
      const resolved = await resolveRoleForSession(activeSession);
      if (!resolved) {
        throw new Error(
          'Ce compte n’est pas autorisé à accéder à cette plateforme privée.',
        );
      }
      return resolved;
    },
    [resolveRoleForSession],
  );

  const signOut = useCallback(async () => {
    setAuthError(null);
    inFlightRoleRef.current = null;
    await signOutUser();
    setSession(null);
    setRole(null);
    setIsPasswordRecovery(false);
  }, []);

  const retryRoleCheck = useCallback(async (): Promise<AppRole | null> => {
    if (!session) return null;
    setAuthError(null);
    return resolveRoleForSession(session);
  }, [session, resolveRoleForSession]);

  const clearAuthError = useCallback(() => setAuthError(null), []);

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      user: session?.user ?? null,
      role,
      isAdmin: role === 'admin',
      isTeacher: role === 'teacher',
      isLoading,
      isConfigured: env.isSupabaseConfigured,
      isPasswordRecovery,
      authError,
      signIn,
      signOut,
      retryRoleCheck,
      clearAuthError,
    }),
    [
      session,
      role,
      isLoading,
      isPasswordRecovery,
      authError,
      signIn,
      signOut,
      retryRoleCheck,
      clearAuthError,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth doit être utilisé à l’intérieur de AuthProvider.');
  }
  return ctx;
}
