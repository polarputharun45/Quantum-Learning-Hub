import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { api, clearLegacyStoredToken } from '../lib/api';
import type { User } from '../types';

export interface EmailVerificationInfo {
  required: boolean;
  verified: boolean;
  smtp_configured: boolean;
  email_sent: boolean;
  message: string;
}

export interface StudentRegisterPayload {
  student_id: string;
  email: string;
  password: string;
  confirm_password: string;
  full_name?: string;
  department?: string;
}

export interface FacultyRegisterPayload {
  faculty_name: string;
  email: string;
  password: string;
  confirm_password: string;
  department?: string;
}

export interface RegisterResult {
  user: User;
  email_verification?: EmailVerificationInfo;
}

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  login: (identifier: string, password: string) => Promise<User>;
  registerStudent: (payload: StudentRegisterPayload) => Promise<RegisterResult>;
  registerFaculty: (payload: FacultyRegisterPayload) => Promise<RegisterResult>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshUser = useCallback(async () => {
    try {
      clearLegacyStoredToken();
      const data = await api<{ user: User }>('/auth/me');
      setUser(data.user);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const login = async (identifier: string, password: string) => {
    const data = await api<{ user: User }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ identifier, password }),
    });
    clearLegacyStoredToken();
    setUser(data.user);
    return data.user;
  };

  const registerStudent = async (payload: StudentRegisterPayload) => {
    const data = await api<RegisterResult>('/auth/register/student', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    clearLegacyStoredToken();
    setUser(data.user);
    return data;
  };

  const registerFaculty = async (payload: FacultyRegisterPayload) => {
    const data = await api<RegisterResult>('/auth/register/faculty', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    clearLegacyStoredToken();
    setUser(data.user);
    return data;
  };

  const logout = async () => {
    try {
      await api('/auth/logout', { method: 'POST' });
    } catch {
      // ignore
    }
    clearLegacyStoredToken();
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, registerStudent, registerFaculty, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
