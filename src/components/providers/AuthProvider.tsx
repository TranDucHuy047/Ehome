"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import type { User } from "@supabase/supabase-js";
import { getDemoProfile, setDemoProfile } from "@/lib/demo-store";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import type { Profile, UserRole } from "@/types/database";

interface AuthContextValue {
  user: User | null;
  profile: Profile | null;
  loading: boolean;
  isConfigured: boolean;
  isAdmin: boolean;
  refreshProfile: () => Promise<void>;
  signOut: () => Promise<void>;
  signInDemo: (role: UserRole, custom?: Partial<Profile>) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const isConfigured = isSupabaseConfigured();
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  const loadSupabaseProfile = useCallback(async (authUser: User) => {
    const supabase = createClient();
    if (!supabase) return null;

    const { data, error } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", authUser.id)
      .maybeSingle();

    if (error || !data) {
      return {
        id: authUser.id,
        full_name:
          (authUser.user_metadata?.full_name as string) ||
          (authUser.user_metadata?.name as string) ||
          authUser.email?.split("@")[0] ||
          "Người dùng",
        phone: (authUser.user_metadata?.phone as string) || "",
        email: authUser.email ?? "",
        avatar_url: (authUser.user_metadata?.avatar_url as string) || null,
        role: "user" as UserRole,
        created_at: new Date().toISOString(),
      };
    }

    return data as Profile;
  }, []);

  const refreshProfile = useCallback(async () => {
    if (!isConfigured) {
      setProfile(getDemoProfile());
      setLoading(false);
      return;
    }

    const supabase = createClient();
    if (!supabase) {
      setLoading(false);
      return;
    }

    const {
      data: { user: currentUser },
    } = await supabase.auth.getUser();

    setUser(currentUser);
    if (currentUser) {
      const nextProfile = await loadSupabaseProfile(currentUser);
      setProfile(nextProfile);
    } else {
      setProfile(null);
    }
    setLoading(false);
  }, [isConfigured, loadSupabaseProfile]);

  useEffect(() => {
    let active = true;

    const init = async () => {
      if (!isConfigured) {
        if (active) {
          setProfile(getDemoProfile());
          setLoading(false);
        }
        return;
      }

      const supabase = createClient();
      if (!supabase) {
        if (active) setLoading(false);
        return;
      }

      const {
        data: { user: currentUser },
      } = await supabase.auth.getUser();

      if (!active) return;
      setUser(currentUser);
      if (currentUser) {
        const nextProfile = await loadSupabaseProfile(currentUser);
        if (active) setProfile(nextProfile);
      }
      if (active) setLoading(false);

      const { data: listener } = supabase.auth.onAuthStateChange(
        async (_event, session) => {
          const nextUser = session?.user ?? null;
          setUser(nextUser);
          if (nextUser) {
            const nextProfile = await loadSupabaseProfile(nextUser);
            setProfile(nextProfile);
          } else {
            setProfile(null);
          }
          setLoading(false);
        }
      );

      return () => {
        listener.subscription.unsubscribe();
      };
    };

    let cleanup: (() => void) | undefined;
    init().then((fn) => {
      cleanup = fn;
    });

    return () => {
      active = false;
      cleanup?.();
    };
  }, [isConfigured, loadSupabaseProfile]);

  const signOut = useCallback(async () => {
    if (!isConfigured) {
      setDemoProfile(null);
      setProfile(null);
      setUser(null);
      return;
    }

    const supabase = createClient();
    if (supabase) {
      await supabase.auth.signOut();
    }
    setUser(null);
    setProfile(null);
  }, [isConfigured]);

  const signInDemo = useCallback((role: UserRole, custom?: Partial<Profile>) => {
    const demoProfile: Profile =
      role === "admin"
        ? {
            id: "demo-admin-001",
            full_name: custom?.full_name || "Quản trị viên Sale",
            phone: custom?.phone || "0909888666",
            email: custom?.email || "admin@demo.roomstored.vn",
            avatar_url: null,
            role: "admin",
            created_at: new Date().toISOString(),
          }
        : {
            id: "demo-user-001",
            full_name: custom?.full_name || "Nguyễn Minh Anh",
            phone: custom?.phone || "0912345678",
            email: custom?.email || "khach@demo.roomstored.vn",
            avatar_url: null,
            role: "user",
            created_at: new Date().toISOString(),
          };
    setDemoProfile(demoProfile);
    setProfile(demoProfile);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      profile,
      loading,
      isConfigured,
      isAdmin: profile?.role === "admin",
      refreshProfile,
      signOut,
      signInDemo,
    }),
    [user, profile, loading, isConfigured, refreshProfile, signOut, signInDemo]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return ctx;
}
