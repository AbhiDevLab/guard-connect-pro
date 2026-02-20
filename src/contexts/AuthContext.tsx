import { createContext, useContext, useEffect, useState, ReactNode, useRef } from 'react';
import { User, Session } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';

type AppRole = 'client' | 'guard' | 'admin';

interface AuthContextType {
  user: User | null;
  session: Session | null;
  role: AppRole | null;
  loading: boolean;
  signUp: (email: string, password: string, fullName: string, role: AppRole) => Promise<{ error: Error | null }>;
  signIn: (email: string, password: string) => Promise<{ error: Error | null }>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [role, setRole] = useState<AppRole | null>(null);
  const [loading, setLoading] = useState(true);
  const isMounted = useRef(true);

  const fetchUserRole = async (userId: string): Promise<AppRole | null> => {
    try {
      const { data, error } = await supabase
        .from('user_roles')
        .select('role')
        .eq('user_id', userId)
        .maybeSingle();

      if (error) {
        console.error('Error fetching user role:', error);
        return null;
      }

      return data?.role as AppRole | null;
    } catch (err) {
      console.error('Error fetching user role:', err);
      return null;
    }
  };

  useEffect(() => {
    isMounted.current = true;

    // ── 1. ONGOING auth changes (sign-in, sign-out, token refresh)
    //    Do NOT await inside this callback — it causes Supabase deadlocks.
    //    We only update user/session here; role is fetched separately below.
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (_event, newSession) => {
        if (!isMounted.current) return;
        setSession(newSession);
        setUser(newSession?.user ?? null);

        if (newSession?.user) {
          // Defer to avoid deadlock; loading stays true until role resolves
          setTimeout(async () => {
            if (!isMounted.current) return;
            const fetchedRole = await fetchUserRole(newSession.user.id);
            if (!isMounted.current) return;
            setRole(fetchedRole);
            setLoading(false);
          }, 0);
        } else {
          setRole(null);
          setLoading(false);
        }
      }
    );

    // ── 2. INITIAL session check — controls the very first `loading` state.
    //    Must run AFTER subscribing to avoid missing the event.
    const initializeAuth = async () => {
      try {
        const { data: { session: initialSession } } = await supabase.auth.getSession();
        if (!isMounted.current) return;

        // If onAuthStateChange already handled this session, don't double-set loading.
        // We set state here so SSR / hard-refresh works even without an event firing.
        setSession(initialSession);
        setUser(initialSession?.user ?? null);

        if (initialSession?.user) {
          const fetchedRole = await fetchUserRole(initialSession.user.id);
          if (!isMounted.current) return;
          setRole(fetchedRole);
        }
      } catch (err) {
        console.error('Auth initialization error:', err);
      } finally {
        // Always release loading on the initial check so the UI doesn't hang.
        if (isMounted.current) setLoading(false);
      }
    };

    initializeAuth();

    return () => {
      isMounted.current = false;
      subscription.unsubscribe();
    };
  }, []);

  const signUp = async (email: string, password: string, fullName: string, selectedRole: AppRole) => {
    try {
      const redirectUrl = `${window.location.origin}/`;

      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: redirectUrl,
          data: { full_name: fullName }
        }
      });

      if (error) return { error };

      if (data.user) {
        const { error: roleError } = await supabase
          .from('user_roles')
          .insert({ user_id: data.user.id, role: selectedRole });

        if (roleError) {
          console.error('Error setting user role:', roleError);
          return { error: new Error('Failed to set user role') };
        }

        if (isMounted.current) setRole(selectedRole);
      }

      return { error: null };
    } catch (error) {
      return { error: error as Error };
    }
  };

  const signIn = async (email: string, password: string) => {
    try {
      // Set loading=true so the redirect useEffect waits for role resolution
      if (isMounted.current) setLoading(true);

      const { error } = await supabase.auth.signInWithPassword({ email, password });

      if (error) {
        if (isMounted.current) setLoading(false);
        return { error };
      }

      // loading will be set to false by onAuthStateChange → setTimeout → setLoading(false)
      return { error: null };
    } catch (error) {
      if (isMounted.current) setLoading(false);
      return { error: error as Error };
    }
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    if (isMounted.current) {
      setUser(null);
      setSession(null);
      setRole(null);
    }
  };

  return (
    <AuthContext.Provider value={{ user, session, role, loading, signUp, signIn, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
