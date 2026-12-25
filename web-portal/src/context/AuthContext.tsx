import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { apiClient, registerUnauthorizedHandler, tokenStorage } from "../lib/apiClient";
import type { AuthTokenResponse } from "../types/api";

interface AuthContextValue {
  isAuthenticated: boolean;
  isLoading: boolean;
  email: string | null;
  roles: string[];
  isAdmin: boolean;
  isSeller: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function normalizeRoles(raw: string[]): string[] {
  return raw.map((r) => r.trim().toLowerCase()).filter(Boolean);
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [token, setToken] = useState<string | null>(() => tokenStorage.getAccessToken());
  const [email, setEmail] = useState<string | null>(() => tokenStorage.getEmail());
  const [roles, setRoles] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(Boolean(tokenStorage.getAccessToken()));

  const clearAuth = useCallback(() => {
    tokenStorage.clear();
    setToken(null);
    setEmail(null);
    setRoles([]);
  }, []);

  useEffect(() => {
    registerUnauthorizedHandler(clearAuth);
    return () => registerUnauthorizedHandler(null);
  }, [clearAuth]);

  const fetchRoles = useCallback(async () => {
    const { data } = await apiClient.get<string[]>("/Identity/roles");
    const list = Array.isArray(data) ? normalizeRoles(data) : [];
    setRoles(list);
    return list;
  }, []);

  useEffect(() => {
    if (!token) {
      setIsLoading(false);
      return;
    }

    let cancelled = false;
    setIsLoading(true);
    fetchRoles()
      .catch(() => {
        if (!cancelled) clearAuth();
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [token, fetchRoles, clearAuth]);

  const login = useCallback(
    async (userEmail: string, password: string) => {
      const { data } = await apiClient.post<AuthTokenResponse>("/Auth/login", {
        email: userEmail.trim(),
        password,
      });

      if (!data?.accessToken) {
        throw new Error("Login response did not include an access token.");
      }

      tokenStorage.saveSession(data, userEmail.trim());
      setEmail(userEmail.trim());
      setToken(data.accessToken);
      await fetchRoles();
    },
    [fetchRoles]
  );

  const logout = useCallback(async () => {
    try {
      await apiClient.post("/Auth/logout", {});
    } catch {
      // ignore network/logout errors during local clear
    } finally {
      clearAuth();
    }
  }, [clearAuth]);

  const isAdmin = roles.some((r) => r === "admin" || r === "administrator" || r === "ops");
  const isSeller = roles.some((r) => r === "seller" || r === "sellerstaff");

  return (
    <AuthContext.Provider
      value={{
        isAuthenticated: Boolean(token),
        isLoading,
        email,
        roles,
        isAdmin,
        isSeller,
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
