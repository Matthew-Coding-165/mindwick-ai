"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { CheckCircle2, Info, TriangleAlert } from "lucide-react";
import { api } from "@/lib/client";
import { todayKey } from "@/lib/format";
import type { ClientConfig, UserPublic } from "@/lib/types";

type ToastTone = "default" | "success" | "error";
interface ToastItem {
  id: number;
  message: string;
  tone: ToastTone;
}

interface AppContextValue {
  user: UserPublic;
  config: ClientConfig;
  refreshUser: () => Promise<UserPublic | null>;
  aiUsedToday: number;
  isPlus: boolean;
  upgradeOpen: boolean;
  upgradeReason: string;
  openUpgrade: (reason?: string) => void;
  closeUpgrade: () => void;
  toast: (message: string, tone?: ToastTone) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function useApp(): AppContextValue {
  const value = useContext(AppContext);
  if (!value) throw new Error("useApp must be used inside AppProvider");
  return value;
}

export default function AppProvider({
  initialUser,
  initialConfig,
  children,
}: {
  initialUser: UserPublic;
  initialConfig: ClientConfig;
  children: ReactNode;
}) {
  const [user, setUser] = useState(initialUser);
  const [config, setConfig] = useState(initialConfig);
  const [upgradeOpen, setUpgradeOpen] = useState(false);
  const [upgradeReason, setUpgradeReason] = useState("");
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const toastId = useRef(0);

  const toast = useCallback((message: string, tone: ToastTone = "default") => {
    const id = ++toastId.current;
    setToasts((current) => [...current.slice(-2), { id, message, tone }]);
    window.setTimeout(() => {
      setToasts((current) => current.filter((t) => t.id !== id));
    }, 4200);
  }, []);

  const refreshUser = useCallback(async (): Promise<UserPublic | null> => {
    try {
      const data = await api<{ user: UserPublic; config: ClientConfig }>("/api/me");
      setUser(data.user);
      setConfig(data.config);
      return data.user;
    } catch {
      return null;
    }
  }, []);

  // Refresh once on mount so request-derived config (public URL, current setup status) is accurate.
  useEffect(() => {
    void refreshUser();
  }, [refreshUser]);

  const openUpgrade = useCallback((reason = "") => {
    setUpgradeReason(reason);
    setUpgradeOpen(true);
  }, []);
  const closeUpgrade = useCallback(() => setUpgradeOpen(false), []);

  const today = todayKey(new Date());
  const aiUsedToday = user.aiUsesDate === today ? user.aiUsesCount : 0;
  const isPlus = user.plan === "plus";

  const value = useMemo<AppContextValue>(
    () => ({
      user,
      config,
      refreshUser,
      aiUsedToday,
      isPlus,
      upgradeOpen,
      upgradeReason,
      openUpgrade,
      closeUpgrade,
      toast,
    }),
    [
      user,
      config,
      refreshUser,
      aiUsedToday,
      isPlus,
      upgradeOpen,
      upgradeReason,
      openUpgrade,
      closeUpgrade,
      toast,
    ],
  );

  return (
    <AppContext.Provider value={value}>
      {children}
      <div className="toast-stack" aria-live="polite" role="status">
        {toasts.map((t) => (
          <div key={t.id} className={`toast toast--${t.tone}`}>
            {t.tone === "success" ? (
              <CheckCircle2 size={17} aria-hidden="true" />
            ) : t.tone === "error" ? (
              <TriangleAlert size={17} aria-hidden="true" />
            ) : (
              <Info size={17} aria-hidden="true" />
            )}
            <span>{t.message}</span>
          </div>
        ))}
      </div>
    </AppContext.Provider>
  );
}
