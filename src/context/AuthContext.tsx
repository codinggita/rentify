"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import {
  authApi,
  getStoredToken,
  healthApi,
  setStoredToken,
} from "@/lib/api";
import { DEMO_USERS } from "@/lib/demo-data";
import { ROLE_META } from "@/lib/format";
import { LiveNotification, User, UserRole } from "@/types/rentify";
import { useToast } from "./ToastContext";

const USER_KEY = "rentify_user";
const DEMO_FLAG_KEY = "rentify_demo_mode";

interface AuthContextValue {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  isDemoMode: boolean;
  apiOnline: boolean | null;
  notifications: LiveNotification[];
  login: (username: string, password: string, role?: string) => Promise<User>;
  register: (payload: {
    firstName: string;
    lastName?: string;
    email: string;
    password: string;
    role: UserRole;
    phone?: string;
  }) => Promise<User>;
  loginWithEmailOtp: (email: string, otp: string) => Promise<User>;
  loginAsDemoRole: (role: UserRole) => Promise<void>;
  logout: () => void;
  markNotificationsRead: () => void;
  refreshHealth: () => Promise<boolean>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const { notify } = useToast();
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isDemoMode, setIsDemoMode] = useState(false);
  const [apiOnline, setApiOnline] = useState<boolean | null>(null);
  const [notifications, setNotifications] = useState<LiveNotification[]>([]);

  const pushNotification = useCallback(
    (event: string, title: string, message: string) => {
      const item: LiveNotification = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        event,
        title,
        message,
        timestamp: new Date().toISOString(),
        read: false,
      };
      setNotifications((prev) => [item, ...prev].slice(0, 20));
      notify(title, "info", message);
    },
    [notify]
  );

  const refreshHealth = useCallback(async () => {
    try {
      await healthApi.check();
      setApiOnline(true);
      return true;
    } catch {
      setApiOnline(false);
      return false;
    }
  }, []);

  useEffect(() => {
    let active = true;

    async function bootstrap() {
      const savedToken = getStoredToken();
      const savedUserRaw =
        typeof window !== "undefined" ? window.localStorage.getItem(USER_KEY) : null;
      const savedDemo =
        typeof window !== "undefined"
          ? window.localStorage.getItem(DEMO_FLAG_KEY) === "true"
          : false;

      if (savedUserRaw) {
        try {
          const parsed = JSON.parse(savedUserRaw) as User;
          if (active) {
            setUser(parsed);
            setToken(savedToken);
            setIsDemoMode(savedDemo);
          }
        } catch {
          window.localStorage.removeItem(USER_KEY);
        }
      }

      const online = await refreshHealth();

      if (online && savedToken && !savedDemo) {
        try {
          const me = await authApi.getMe();
          if (active && me) {
            const normalized: User = {
              ...me,
              id: me.id || me._id || "",
            };
            setUser(normalized);
            window.localStorage.setItem(USER_KEY, JSON.stringify(normalized));
          }
        } catch {
          if (active) {
            setStoredToken(null);
            window.localStorage.removeItem(USER_KEY);
            setUser(null);
            setToken(null);
          }
        }
      }

      if (active) setIsLoading(false);
    }

    void bootstrap();
    return () => {
      active = false;
    };
  }, [refreshHealth]);

  // Live SSE Event Stream from /api/events
  useEffect(() => {
    if (!token || isDemoMode || !apiOnline) return;

    const evtSource = new EventSource("/api/events");
    evtSource.onmessage = (e) => {
      try {
        const parsed = JSON.parse(e.data) as {
          event?: string;
          title?: string;
          message?: string;
          targetRole?: string;
          targetUserId?: string;
        };
        if (
          (!parsed.targetRole || parsed.targetRole === user?.role) &&
          (!parsed.targetUserId || parsed.targetUserId === user?.id)
        ) {
          pushNotification(
            parsed.event || "update",
            parsed.title || "Live Update",
            parsed.message || "Workspace updated."
          );
        }
      } catch {
        // Ignore keep-alive comments or invalid payloads
      }
    };

    return () => {
      evtSource.close();
    };
  }, [token, isDemoMode, apiOnline, user?.id, user?.role, pushNotification]);

  const persistSession = (
    nextUser: User,
    nextToken: string | null,
    demo: boolean
  ) => {
    const normalized: User = {
      ...nextUser,
      id: nextUser.id || nextUser._id || "",
    };
    setUser(normalized);
    setToken(nextToken);
    setIsDemoMode(demo);
    setStoredToken(nextToken);
    if (typeof window !== "undefined") {
      window.localStorage.setItem(USER_KEY, JSON.stringify(normalized));
      window.localStorage.setItem(DEMO_FLAG_KEY, String(demo));
    }
  };

  const login = async (username: string, password: string, role?: string) => {
    const res = await authApi.login({ username, password, role });
    setApiOnline(true);
    persistSession(res.user, res.token, false);
    notify(`Welcome back, ${res.user.firstName}!`, "success");
    return res.user;
  };

  const register = async (payload: {
    firstName: string;
    lastName?: string;
    email: string;
    password: string;
    role: UserRole;
    phone?: string;
  }) => {
    const res = await authApi.register(payload);
    setApiOnline(true);
    persistSession(res.user, res.token, false);
    notify(`Account created! Welcome, ${res.user.firstName}.`, "success");
    return res.user;
  };

  const loginWithEmailOtp = async (email: string, otp: string) => {
    const res = await authApi.verifyEmailOtp(email, otp);
    setApiOnline(true);
    persistSession(res.user, res.token, false);
    notify(`Verified & signed in as ${res.user.firstName}`, "success");
    return res.user;
  };

  // Logs into the real seeded SQLite account for that role!
  const loginAsDemoRole = async (role: UserRole) => {
    const meta = ROLE_META[role];
    try {
      const res = await authApi.login({
        username: meta.demoUsername,
        password: meta.demoPassword,
      });
      setApiOnline(true);
      persistSession(res.user, res.token, false);
      notify(
        `Signed in as ${res.user.firstName} (${role})`,
        "success",
        "All actions persist directly to SQLite."
      );
    } catch {
      const demoUser = DEMO_USERS[role];
      persistSession(demoUser, "demo-token", true);
      notify(`Offline preview as ${demoUser.firstName} (${role})`, "info");
    }
  };

  const logout = () => {
    setUser(null);
    setToken(null);
    setIsDemoMode(false);
    setStoredToken(null);
    if (typeof window !== "undefined") {
      window.localStorage.removeItem(USER_KEY);
      window.localStorage.removeItem(DEMO_FLAG_KEY);
    }
    notify("Signed out cleanly", "info");
  };

  const markNotificationsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isLoading,
        isDemoMode,
        apiOnline,
        notifications,
        login,
        register,
        loginWithEmailOtp,
        loginAsDemoRole,
        logout,
        markNotificationsRead,
        refreshHealth,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
