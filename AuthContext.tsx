import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { User, MenuItem } from '../types';
import { api } from '../api';

interface AuthContextType {
  user: User | null;
  token: string | null;
  navMenus: MenuItem[];
  loading: boolean;
  navLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  hasPermission: (resource: string, action: string) => boolean;
  hasRole: (role: string | string[]) => boolean;
  refreshNavMenus: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(localStorage.getItem('rbac_token'));
  const [navMenus, setNavMenus] = useState<MenuItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [navLoading, setNavLoading] = useState<boolean>(false);

  // Fetch dynamic navigation menus for the authenticated user
  const fetchNavMenus = async () => {
    try {
      setNavLoading(true);
      const res = await api.menus.getNav();
      if (res.success && res.menus) {
        setNavMenus(res.menus);
      }
    } catch (err) {
      console.error('Failed to fetch dynamic menus:', err);
    } finally {
      setNavLoading(false);
    }
  };

  // Restore session on mount
  useEffect(() => {
    const initAuth = async () => {
      const storedToken = localStorage.getItem('rbac_token');
      if (storedToken) {
        try {
          const res = await api.auth.me();
          if (res.success && res.user) {
            setUser(res.user);
            await fetchNavMenus();
          } else {
            localStorage.removeItem('rbac_token');
            setToken(null);
            setUser(null);
          }
        } catch {
          localStorage.removeItem('rbac_token');
          setToken(null);
          setUser(null);
        }
      }
      setLoading(false);
    };

    initAuth();
  }, []);

  const login = async (email: string, password: string) => {
    const res = await api.auth.login(email, password);
    if (res.success && res.token && res.user) {
      localStorage.setItem('rbac_token', res.token);
      setToken(res.token);
      setUser(res.user);
      // Immediately fetch authorized menus from backend
      const menuRes = await api.menus.getNav();
      if (menuRes.success && menuRes.menus) {
        setNavMenus(menuRes.menus);
      }
    }
  };

  const logout = async () => {
    try {
      await api.auth.logout();
    } catch (err) {
      console.warn('Logout notification error:', err);
    } finally {
      localStorage.removeItem('rbac_token');
      setToken(null);
      setUser(null);
      setNavMenus([]);
    }
  };

  const hasPermission = (resource: string, action: string): boolean => {
    if (!user) return false;
    if (user.role === 'Admin') return true; // Super Admin bypass
    const permString = `${resource}:${action}`;
    return user.permissions?.includes(permString) ?? false;
  };

  const hasRole = (roles: string | string[]): boolean => {
    if (!user) return false;
    const allowed = Array.isArray(roles) ? roles : [roles];
    return allowed.includes(user.role);
  };

  const refreshUser = async () => {
    try {
      const res = await api.auth.me();
      if (res.success && res.user) {
        setUser(res.user);
      }
    } catch (err) {
      console.error('Error refreshing user:', err);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        navMenus,
        loading,
        navLoading,
        login,
        logout,
        hasPermission,
        hasRole,
        refreshNavMenus: fetchNavMenus,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
