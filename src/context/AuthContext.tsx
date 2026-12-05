import React, { createContext, useContext, useState, useEffect } from 'react';
import { User, UserRole } from '../types';
import { api } from '../services/api';

interface AuthContextType {
  user: User | null;
  loading: boolean;
  role: UserRole;
  isSuperAdmin: boolean;
  isAdmin: boolean;
  login: (email: string) => Promise<void>;
  loginWithPassword: (email: string, password: string) => Promise<void>;
  register: (data: { name: string; email: string; password: string; plan?: 'free' | 'pro' | 'team' }) => Promise<void>;
  resetPassword: (email: string, newPassword: string) => Promise<void>;
  loginAs: (persona: 'admin' | 'student' | 'developer' | 'user' | string) => Promise<void>;
  logout: () => Promise<void>;
  switchUserRole: (role: UserRole) => Promise<void>;
  updatePlan: (plan: 'free' | 'pro' | 'team') => Promise<void>;
  activateStudentProMonth: (studentEmail?: string) => Promise<User>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const normalizeUser = (u: User | null): User | null => {
    if (!u) return null;
    const avatar = u.avatar || u.avatarUrl || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80';
    return {
      ...u,
      avatar,
      avatarUrl: avatar,
    };
  };

  useEffect(() => {
    api.getCurrentUser()
      .then((u) => setUser(normalizeUser(u)))
      .finally(() => setLoading(false));
  }, []);

  const login = async (email: string) => {
    const loggedIn = await api.login(email);
    setUser(normalizeUser(loggedIn));
  };

  const loginWithPassword = async (email: string, password: string) => {
    const authenticated = await api.authenticate(email, password);
    setUser(normalizeUser(authenticated));
  };

  const register = async (data: { name: string; email: string; password: string; plan?: 'free' | 'pro' | 'team' }) => {
    const created = await api.register(data);
    setUser(normalizeUser(created));
  };

  const resetPassword = async (email: string, newPassword: string) => {
    await api.resetPassword(email, newPassword);
  };

  const loginAs = async (persona: 'admin' | 'student' | 'developer' | 'user' | string) => {
    let targetId = 'user-super-admin';
    if (persona === 'student') targetId = 'user-student';
    else if (persona === 'developer') targetId = 'user-developer';
    else if (persona === 'user') targetId = 'user-student';

    const switched = await api.switchUser(targetId);
    setUser(normalizeUser(switched));
  };

  const logout = async () => {
    await api.logout();
    setUser(null);
  };

  const switchUserRole = async (targetRole: UserRole) => {
    if (!user) return;
    const updated = await api.updateAdminUser(user.id, { role: targetRole });
    setUser(normalizeUser(updated));
  };

  const updatePlan = async (plan: 'free' | 'pro' | 'team') => {
    if (!user) {
      const signedIn = await api.login(plan === 'team' ? 'team@toolvault.io' : plan === 'pro' ? 'pro@toolvault.io' : 'guest@toolvault.io');
      const updated = await api.updateAdminUser(signedIn.id, {
        plan,
        planExpiresAt: undefined,
        planSource: plan === 'free' ? 'free' : 'paid',
      });
      setUser(normalizeUser(updated));
      return;
    }
    const updated = await api.updateCurrentUserPlan(plan);
    if (updated) {
      setUser(normalizeUser(updated));
    }
  };

  const activateStudentProMonth = async (studentEmail?: string) => {
    const updated = await api.activateStudentProMonth(studentEmail);
    setUser(normalizeUser(updated));
    return updated;
  };

  const role = (user?.role as UserRole) || 'user';
  const isSuperAdmin = role === 'super_admin';
  const isAdmin = role === 'super_admin' || role === 'admin';

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        role,
        isSuperAdmin,
        isAdmin,
        login,
        loginWithPassword,
        register,
        resetPassword,
        loginAs,
        logout,
        switchUserRole,
        updatePlan,
        activateStudentProMonth,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
};
