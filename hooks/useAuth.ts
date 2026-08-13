"use client";

/**
 * hooks/useAuth.ts
 * Hook untuk mengakses auth state dan protected route logic.
 */

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { authApi, type UserResponse } from "@/lib/api";
import {
  isAuthenticated,
  setTokens,
  setCurrentUser,
  getCurrentUser,
  clearTokens,
} from "@/lib/auth";

interface AuthState {
  user: UserResponse | null;
  loading: boolean;
  error: string | null;
}

interface UseAuthReturn extends AuthState {
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
  isLoggedIn: boolean;
}

export function useAuth(): UseAuthReturn {
  const router = useRouter();
  const [state, setState] = useState<AuthState>({
    user: null,
    loading: true,
    error: null,
  });

  // Inisialisasi — ambil user dari localStorage atau fetch dari server
  useEffect(() => {
    const init = async () => {
      if (!isAuthenticated()) {
        setState({ user: null, loading: false, error: null });
        return;
      }

      // Coba ambil dari cache dulu
      const cached = getCurrentUser();
      if (cached) {
        setState({ user: cached, loading: false, error: null });
        return;
      }

      // Fetch dari API
      try {
        const user = await authApi.me();
        setCurrentUser(user);
        setState({ user, loading: false, error: null });
      } catch {
        clearTokens();
        setState({ user: null, loading: false, error: null });
      }
    };

    init();
  }, []);

  /** Login dengan email & password. */
  const login = useCallback(
    async (email: string, password: string) => {
      setState((s) => ({ ...s, loading: true, error: null }));
      try {
        const tokens = await authApi.login({ email, password });
        setTokens(tokens.access_token, tokens.refresh_token);

        const user = await authApi.me();
        setCurrentUser(user);

        setState({ user, loading: false, error: null });
        router.push("/");
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Login gagal";
        setState({ user: null, loading: false, error: msg });
        throw err;
      }
    },
    [router]
  );

  /** Logout — hapus token dan redirect ke login. */
  const logout = useCallback(() => {
    clearTokens();
    setState({ user: null, loading: false, error: null });
    router.push("/login");
  }, [router]);

  return {
    ...state,
    isLoggedIn: Boolean(state.user),
    login,
    logout,
  };
}

/**
 * useRequireAuth — redirect ke /login jika belum ter-autentikasi.
 * Gunakan di top of protected pages.
 */
export function useRequireAuth(): { user: UserResponse | null; loading: boolean } {
  const router = useRouter();
  const [user, setUser] = useState<UserResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isAuthenticated()) {
      router.replace("/login");
      return;
    }
    const cached = getCurrentUser();
    if (cached) {
      setTimeout(() => {
        setUser(cached);
        setLoading(false);
      }, 0);
      return;
    }

    authApi
      .me()
      .then((u) => {
        setCurrentUser(u);
        setUser(u);
        setLoading(false);
      })
      .catch(() => {
        clearTokens();
        router.replace("/login");
      });
  }, [router]);

  return { user, loading };
}
