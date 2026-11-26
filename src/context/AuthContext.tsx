import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { io, type Socket } from 'socket.io-client';
import { apiFetch, setInMemoryToken } from '../lib/api.ts';
import type { NotificationItem, StudentProfile, User, WriterProfile } from '../types.ts';

interface AuthContextValue {
  user: User | null;
  profile: StudentProfile | WriterProfile | null;
  token: string | null;
  loading: boolean;
  socket: Socket | null;
  notifications: NotificationItem[];
  unreadNotifications: number;
  login: (email: string, password: string) => Promise<User>;
  register: (payload: Record<string, unknown>) => Promise<User>;
  claimAdmin: (payload: Record<string, unknown>) => Promise<User>;
  logout: () => Promise<void>;
  refreshSession: () => Promise<void>;
  refreshNotifications: () => Promise<void>;
  markNotificationRead: (id: string) => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<StudentProfile | WriterProfile | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [socket, setSocket] = useState<Socket | null>(null);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);

  const applySession = useCallback(
    (nextUser: User | null, nextProfile: StudentProfile | WriterProfile | null, nextToken: string | null) => {
      setInMemoryToken(nextToken);
      setToken(nextToken);
      setUser(nextUser);
      setProfile(nextProfile);
    },
    []
  );

  const refreshNotifications = useCallback(async () => {
    try {
      const data = await apiFetch<{ notifications: NotificationItem[] }>('/api/notifications');
      setNotifications(data.notifications || []);
    } catch {
      // Ignore if unauthenticated
    }
  }, []);

  const refreshSession = useCallback(async () => {
    try {
      const data = await apiFetch<{
        user: User;
        profile: StudentProfile | WriterProfile | null;
        token: string;
      }>('/api/auth/me');
      applySession(data.user, data.profile, data.token);
      await refreshNotifications();
    } catch {
      applySession(null, null, null);
      setNotifications([]);
    } finally {
      setLoading(false);
    }
  }, [applySession, refreshNotifications]);

  useEffect(() => {
    refreshSession();
  }, [refreshSession]);

  // Connect Socket.IO whenever authenticated token is active
  useEffect(() => {
    if (!user || !token) {
      setSocket((prev) => {
        prev?.disconnect();
        return null;
      });
      return;
    }

    const s = io({
      path: '/socket.io',
      auth: { token },
      withCredentials: true,
      reconnectionAttempts: 3,
    });

    s.on('notification:new', (notif: NotificationItem) => {
      setNotifications((prev) => {
        if (prev.some((n) => n._id === notif._id)) return prev;
        return [notif, ...prev].slice(0, 50);
      });
    });

    setSocket(s);
    return () => {
      s.disconnect();
    };
  }, [user?._id, token]);

  const login = async (email: string, password: string) => {
    const data = await apiFetch<{
      user: User;
      profile: StudentProfile | WriterProfile | null;
      token: string;
    }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    applySession(data.user, data.profile, data.token);
    await refreshNotifications();
    return data.user;
  };

  const register = async (payload: Record<string, unknown>) => {
    const data = await apiFetch<{
      user: User;
      profile: StudentProfile | WriterProfile | null;
      token: string;
    }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    applySession(data.user, data.profile, data.token);
    setNotifications([]);
    return data.user;
  };

  const claimAdmin = async (payload: Record<string, unknown>) => {
    const data = await apiFetch<{
      user: User;
      profile: null;
      token: string;
    }>('/api/auth/admin-claim', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    applySession(data.user, null, data.token);
    setNotifications([]);
    return data.user;
  };

  const logout = async () => {
    try {
      await apiFetch('/api/auth/logout', { method: 'POST' });
    } catch {
      // ignore
    }
    applySession(null, null, null);
    setNotifications([]);
  };

  const markNotificationRead = async (id: string) => {
    setNotifications((prev) => prev.map((n) => (n._id === id ? { ...n, isRead: true } : n)));
    await apiFetch(`/api/notifications/${id}/read`, { method: 'PATCH' });
  };

  const markAllNotificationsRead = async () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    await apiFetch('/api/notifications/read-all', { method: 'POST' });
  };

  const unreadNotifications = notifications.filter((n) => !n.isRead).length;

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        token,
        loading,
        socket,
        notifications,
        unreadNotifications,
        login,
        register,
        claimAdmin,
        logout,
        refreshSession,
        refreshNotifications,
        markNotificationRead,
        markAllNotificationsRead,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
