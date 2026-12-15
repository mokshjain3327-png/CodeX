import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { DEMO_OFFICER_PROFILE } from "@/config/appConfig";
import {
  authService,
  AuthServiceError,
  type OfficerSession,
} from "@/services/authService";

const DEMO_SESSION_KEY = "scheme-sahayak.demo-session";

export interface DemoOfficerSession {
  id: string;
  name: string;
  initials: string;
  role: string;
  district: string;
  isDemoIdentity: true;
}

interface AuthContextValue {
  isLoading: boolean;
  authenticatedOfficer: OfficerSession | null;
  demoOfficer: DemoOfficerSession | null;
  officer: OfficerSession | DemoOfficerSession | null;
  isAuthenticated: boolean;
  isDemoSession: boolean;
  sessionError: string | null;
  logoutWarning: string | null;
  login: (
    identifier: string,
    password: string,
    rememberMe: boolean,
  ) => Promise<void>;
  enterDemo: () => void;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function readDemoSession(): DemoOfficerSession | null {
  try {
    const raw = sessionStorage.getItem(DEMO_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<DemoOfficerSession>;
    if (
      parsed.isDemoIdentity !== true ||
      typeof parsed.id !== "string" ||
      typeof parsed.name !== "string"
    ) {
      sessionStorage.removeItem(DEMO_SESSION_KEY);
      return null;
    }
    return {
      id: parsed.id,
      name: parsed.name,
      initials: parsed.initials ?? "DE",
      role: parsed.role ?? "Demo Officer",
      district: parsed.district ?? "Demonstration Session",
      isDemoIdentity: true,
    };
  } catch {
    sessionStorage.removeItem(DEMO_SESSION_KEY);
    return null;
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [authenticatedOfficer, setAuthenticatedOfficer] =
    useState<OfficerSession | null>(null);
  const [demoOfficer, setDemoOfficer] = useState<DemoOfficerSession | null>(
    () => readDemoSession(),
  );
  const [isLoading, setIsLoading] = useState(true);
  const [sessionError, setSessionError] = useState<string | null>(null);
  const [logoutWarning, setLogoutWarning] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    void authService
      .restoreSession()
      .then((officer) => {
        if (mounted) setAuthenticatedOfficer(officer);
      })
      .catch((error) => {
        if (!mounted) return;
        setSessionError(
          error instanceof AuthServiceError
            ? error.message
            : "Unable to verify the officer session.",
        );
      })
      .finally(() => {
        if (mounted) setIsLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const login = useCallback(
    async (identifier: string, password: string, rememberMe: boolean) => {
      setSessionError(null);
      const officer = await authService.login(identifier, password, rememberMe);
      setAuthenticatedOfficer(officer);
    },
    [],
  );

  const enterDemo = useCallback(() => {
    const session: DemoOfficerSession = {
      id: DEMO_OFFICER_PROFILE.id,
      name: DEMO_OFFICER_PROFILE.name,
      initials: DEMO_OFFICER_PROFILE.initials,
      role: DEMO_OFFICER_PROFILE.role,
      district: DEMO_OFFICER_PROFILE.district,
      isDemoIdentity: true,
    };
    sessionStorage.setItem(DEMO_SESSION_KEY, JSON.stringify(session));
    setDemoOfficer(session);
    setSessionError(null);
  }, []);

  const logout = useCallback(async () => {
    setLogoutWarning(null);
    if (authenticatedOfficer) {
      const result = await authService.logout();
      if (!result.backendLogoutConfirmed) {
        setLogoutWarning(
          "Local session cleared. The backend logout endpoint was unavailable, so server-side session revocation could not be confirmed.",
        );
      }
    }
    sessionStorage.removeItem(DEMO_SESSION_KEY);
    setAuthenticatedOfficer(null);
    setDemoOfficer(null);
  }, [authenticatedOfficer]);

  const value = useMemo<AuthContextValue>(
    () => ({
      isLoading,
      authenticatedOfficer,
      demoOfficer,
      officer: authenticatedOfficer ?? demoOfficer,
      isAuthenticated: authenticatedOfficer !== null,
      isDemoSession: demoOfficer !== null && authenticatedOfficer === null,
      sessionError,
      logoutWarning,
      login,
      enterDemo,
      logout,
    }),
    [
      authenticatedOfficer,
      demoOfficer,
      isLoading,
      login,
      enterDemo,
      logout,
      sessionError,
      logoutWarning,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within AuthProvider");
  return context;
}
