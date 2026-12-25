import React, { createContext, useContext, useState, useEffect } from "react";
import { AuthStorage } from "../utils/AuthStorage";
import type { AuthUser } from "../features/auth/types/auth.types";
import RestAuthService from "../services/RestAuthService";
import { isAdminUser, isModeratorUser } from "../utils/authRoles";
import { hasTier, resolveUserTier, type AccountTier } from "../utils/accountTier";
import { useGroupMembershipSync } from "../features/feed/hooks/useGroupMembershipSync";
import { cartApi } from "../services/cartApi";

type AuthContextValue = {
  isAuthenticated: boolean;
  isAdmin: boolean;
  isModerator: boolean;
  user: AuthUser | null;
  token: string | null;
  roles: string[];
  isLoading: boolean;
  accountTier: AccountTier;
  isGold: boolean;
  isEnterprise: boolean;
  hasTierAccess: (minTier: AccountTier) => boolean;
  setAccountTierForPreview: (tier: AccountTier) => void;
  refreshRoles: () => Promise<void>;
  signIn: () => void; // Legacy or manual sign in
  signOut: () => Promise<void>;
  setAuthState: (user: AuthUser, token: string) => void;
};

export const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [roles, setRoles] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRolesLoading, setIsRolesLoading] = useState(false);
  const [previewTier, setPreviewTier] = useState<AccountTier | null>(null);

  useGroupMembershipSync(user, token);

  useEffect(() => {
    // Check for biological token on mount
    const loadStorageData = async () => {
      try {
        const storedToken = await AuthStorage.getToken();
        const storedUser = await AuthStorage.getUser();
        console.log("AuthProvider: Initial storage load complete", { hasToken: !!storedToken, hasUser: !!storedUser });


        if (storedToken || storedUser) {
          setToken(storedToken);
          setUser(storedUser);
        }
      } catch (e) {
        console.error("Failed to load auth data", e);
      } finally {
        setIsLoading(false);
      }
    };
    loadStorageData();
  }, []);

  useEffect(() => {
    const fetchRoles = async () => {
      if (!token) {
        setRoles([]);
        return;
      }

      cartApi.mergeGuestCartIntoServer().catch((e) => {
        console.warn("AuthProvider: Guest cart merge failed", e);
      });

      setIsRolesLoading(true);
      try {
        const fetchedRoles = await RestAuthService.getUserRoles();
        console.log("AuthProvider: Roles fetched from backend", fetchedRoles);
        setRoles(fetchedRoles);
      } catch (e) {
        console.error("AuthProvider: Failed to fetch roles", e);
      } finally {
        setIsRolesLoading(false);
      }
    };
    fetchRoles();
  }, [token]);

  const refreshRoles = async () => {
    if (!token) return;
    try {
      const fetchedRoles = await RestAuthService.getUserRoles();
      setRoles(fetchedRoles);
    } catch (e) {
      console.error("AuthProvider: Failed to refresh roles", e);
    }
  };

  const setAuthState = (newUser: AuthUser, newToken: string) => {
    setToken(newToken);
    setUser(newUser);
    setIsLoading(false);
    console.log("AuthProvider: Auth state manually updated");
  };

  const signIn = () => {
    // This could be a dummy for now or trigger the actual flow
    console.log("SignIn triggered");
  };

  const signOut = async () => {
    try {
      await RestAuthService.logout();
    } catch (e) {
      console.warn("AuthContext: Backend logout failed", e);
    }
    await AuthStorage.clear();
    setUser(null);
    setToken(null);
    console.log("AuthProvider: User logged out locally");
  };

  const actualIsAdmin = isAdminUser(user, token) || roles.some(r => r.toLowerCase() === 'admin' || r.toLowerCase() === 'administrator');
  const actualIsModerator = isModeratorUser(user, token) || roles.some(r => r.toLowerCase() === 'moderator' || r.toLowerCase() === 'mod');
  const roleTier: AccountTier | null = roles.some((r) => r.toLowerCase() === "sigmaenterprise")
    ? "enterprise"
    : roles.some((r) => r.toLowerCase() === "sigmagold")
      ? "gold"
      : roles.some((r) => r.toLowerCase() === "sigmageneral")
        ? "general"
        : null;
  const accountTier = previewTier ?? roleTier ?? resolveUserTier(user);
  const hasTierAccess = (minTier: AccountTier) => hasTier(accountTier, minTier);

  return (
    <AuthContext.Provider
      value={{
        isAuthenticated: !!token,
        isAdmin: actualIsAdmin,
        isModerator: actualIsModerator,
        user,
        token,
        roles,
        accountTier,
        isGold: hasTier(accountTier, "gold"),
        isEnterprise: hasTier(accountTier, "enterprise"),
        hasTierAccess,
        setAccountTierForPreview: setPreviewTier,
        refreshRoles,
        isLoading: isLoading || (!!token && roles.length === 0 && isRolesLoading),
        signIn,
        signOut,
        setAuthState,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within AuthContext.Provider");
  }
  return context;
}
