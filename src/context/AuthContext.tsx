import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { getDemoUser, saveDemoUser } from '../lib/dataStore';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import type { UserProfile } from '../types';

interface AuthContextValue {
  user: UserProfile | null;
  loading: boolean;
  isDemoMode: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string, username: string) => Promise<string | null>;
  signInDemo: (username?: string) => void;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  applyLocalProfileUpdate: (patch: Partial<UserProfile>) => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  const loadSupabaseProfile = useCallback(async (userId: string, email?: string) => {
    if (!supabase) return;
    const { data, error } = await supabase
      .from('profiles')
      .select('id, username, full_name, xp, level, rank_title, badges')
      .eq('id', userId)
      .single();

    if (!error && data) {
      setUser({ ...(data as UserProfile), email });
    } else {
      setUser({
        id: userId,
        username: email?.split('@')[0] ?? 'dedektif',
        full_name: email?.split('@')[0] ?? 'Dedektif',
        xp: 0,
        level: 1,
        rank_title: 'Çaylak Gözlemci',
        badges: [],
        email,
      });
    }
  }, []);

  const refreshProfile = useCallback(async () => {
    if (isSupabaseConfigured && supabase) {
      const { data } = await supabase.auth.getUser();
      if (data.user) {
        await loadSupabaseProfile(data.user.id, data.user.email);
      }
      return;
    }
    setUser(getDemoUser());
  }, [loadSupabaseProfile]);

  useEffect(() => {
    let mounted = true;

    async function init() {
      if (isSupabaseConfigured && supabase) {
        const { data } = await supabase.auth.getSession();
        if (mounted && data.session?.user) {
          await loadSupabaseProfile(data.session.user.id, data.session.user.email);
        }
        if (mounted) setLoading(false);

        const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
          if (session?.user) {
            void loadSupabaseProfile(session.user.id, session.user.email);
          } else {
            setUser(null);
          }
        });
        return () => listener.subscription.unsubscribe();
      } else {
        if (mounted) {
          setUser(getDemoUser());
          setLoading(false);
        }
      }
    }

    void init();
    return () => {
      mounted = false;
    };
  }, [loadSupabaseProfile]);

  const signIn = async (email: string, password: string) => {
    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw new Error(error.message);
      return;
    }
    // Yerel Demo modu girişi
    const existing = getDemoUser();
    const cleanName = email.split('@')[0] || 'dedektif';
    const demo: UserProfile = existing ?? {
      id: 'demo-user-1',
      username: cleanName,
      full_name: cleanName,
      xp: 0,
      level: 1,
      rank_title: 'Çaylak Gözlemci',
      badges: [],
      email,
    };
    saveDemoUser(demo);
    setUser(demo);
  };

  const signUp = async (email: string, password: string, username: string): Promise<string | null> => {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: { data: { username, full_name: username } },
      });
      if (error) throw new Error(error.message);
      if (!data.session) {
        return 'Kayıt başarılı! E-posta kutunuza gelen doğrulama bağlantısını onayladıktan sonra giriş yapabilirsiniz.';
      }
      return null;
    }

    const demo: UserProfile = {
      id: 'demo-user-1',
      username: username.trim() || 'dedektif',
      full_name: username.trim() || 'Dedektif',
      xp: 0,
      level: 1,
      rank_title: 'Çaylak Gözlemci',
      badges: [],
      email,
    };
    saveDemoUser(demo);
    setUser(demo);
    return null;
  };

  const signInDemo = (username = 'dedektif_demo') => {
    const existing = getDemoUser();
    const demo: UserProfile = existing ?? {
      id: 'demo-user-1',
      username,
      full_name: 'Demo Dedektif',
      xp: 0,
      level: 1,
      rank_title: 'Çaylak Gözlemci',
      badges: [],
      email: 'demo@osintakademi.local',
    };
    saveDemoUser(demo);
    setUser(demo);
  };

  const signOut = async () => {
    if (isSupabaseConfigured && supabase) {
      await supabase.auth.signOut();
    }
    saveDemoUser(null);
    setUser(null);
  };

  const applyLocalProfileUpdate = (patch: Partial<UserProfile>) => {
    setUser((prev) => {
      if (!prev) return prev;
      const next = { ...prev, ...patch };
      if (!isSupabaseConfigured) saveDemoUser(next);
      return next;
    });
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isDemoMode: !isSupabaseConfigured,
        signIn,
        signUp,
        signInDemo,
        signOut,
        refreshProfile,
        applyLocalProfileUpdate,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth AuthProvider içinde kullanılmalıdır.');
  return ctx;
}
