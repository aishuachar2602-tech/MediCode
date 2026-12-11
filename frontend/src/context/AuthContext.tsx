import React, { createContext, useContext, useState, useEffect } from 'react';
import { User, UserRole } from '../types';
import { api } from '../services/api';
import { notifySync } from '../services/sync';

interface AuthContextType {
  user: User | null;
  selectedRoleForAuth: UserRole | 'SUBMITTER' | null;
  hasAdmin: boolean;
  isLoading: boolean;
  setSelectedRoleForAuth: (role: UserRole | 'SUBMITTER' | null) => void;
  login: (email: string, password: string) => Promise<User>;
  register: (data: {
    email: string;
    password: string;
    name: string;
    role: UserRole;
    department?: string;
    organization?: string;
    phone?: string;
  }) => Promise<User>;
  logout: () => void;
  refreshAdminStatus: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(() => {
    try {
      const sessionSaved = sessionStorage.getItem('medicode_user');
      if (sessionSaved) return JSON.parse(sessionSaved);
    } catch (_) {}
    return null;
  });
  const [selectedRoleForAuth, setSelectedRoleForAuth] = useState<UserRole | 'SUBMITTER' | null>(null);
  const [hasAdmin, setHasAdmin] = useState<boolean>(true);
  const [isLoading, setIsLoading] = useState<boolean>(false);

  const refreshAdminStatus = async () => {};

  const login = async (email: string, password: string) => {
    const loggedInUser = await api.login({ email, password });
    setUser(loggedInUser);
    sessionStorage.setItem('medicode_user', JSON.stringify(loggedInUser));
    return loggedInUser;
  };

  const register = async (data: {
    email: string;
    password: string;
    name: string;
    role: UserRole;
    department?: string;
    organization?: string;
    phone?: string;
  }) => {
    const registeredUser = await api.register(data);
    setUser(registeredUser);
    sessionStorage.setItem('medicode_user', JSON.stringify(registeredUser));
    notifySync('USERS_CHANGED');
    return registeredUser;
  };

  const logout = () => {
    setUser(null);
    sessionStorage.removeItem('medicode_user');
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        selectedRoleForAuth,
        hasAdmin,
        isLoading,
        setSelectedRoleForAuth,
        login,
        register,
        logout,
        refreshAdminStatus,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
