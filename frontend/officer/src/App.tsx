import { useCallback, useEffect, useState } from "react";
import { CaseDetailModal } from "@/components/CaseDetailModal";
import { AuthProvider, useAuth } from "@/context/AuthContext";
import { OfficerProvider, useOfficerWorkspace } from "@/context/OfficerContext";
import { OfficerLayout } from "@/layouts/OfficerLayout";
import { CitizenPortalPlaceholderPage } from "@/pages/CitizenPortalPlaceholderPage";
import { ApplicationsPage } from "@/pages/ApplicationsPage";
import { AuditHistoryPage } from "@/pages/AuditHistoryPage";
import { EscalationsPage } from "@/pages/EscalationsPage";
import { InstituteNoticesPage } from "@/pages/InstituteNoticesPage";
import { OfficerLoginPage } from "@/pages/OfficerLoginPage";
import { OverviewPage } from "@/pages/OverviewPage";
import { PublicHomePage } from "@/pages/PublicHomePage";
import { RootCausePage } from "@/pages/RootCausePage";

function ActivePageRouter() {
  const { activeSection } = useOfficerWorkspace();

  switch (activeSection) {
    case "Overview":
      return <OverviewPage />;
    case "Applications":
      return <ApplicationsPage />;
    case "Root Cause Analysis":
      return <RootCausePage />;
    case "Escalations":
      return <EscalationsPage />;
    case "Institute Notices":
      return <InstituteNoticesPage />;
    case "Audit History":
      return <AuditHistoryPage />;
    default:
      return <OverviewPage />;
  }
}

function ProtectedOfficerRoute({ navigate }: { navigate: (path: string, replace?: boolean) => void }) {
  const {
    isLoading,
    isAuthenticated,
    isDemoSession,
    officer,
    logout,
  } = useAuth();

  useEffect(() => {
    if (!isLoading && !isAuthenticated && !isDemoSession) {
      const destination = `${window.location.pathname}${window.location.search}`;
      navigate(`/officer/login?from=${encodeURIComponent(destination)}`, true);
    }
  }, [isAuthenticated, isDemoSession, isLoading, navigate]);

  if (isLoading) {
    return (
      <div className="grid min-h-screen place-items-center bg-slate-950 text-white">
        <div className="text-center">
          <div className="mx-auto h-8 w-8 animate-spin rounded-full border-2 border-white/30 border-t-blue-400" />
          <p className="mt-4 text-sm font-semibold">Verifying officer session...</p>
        </div>
      </div>
    );
  }

  if ((!isAuthenticated && !isDemoSession) || !officer) return null;

  const handleLogout = async () => {
    await logout();
    navigate("/officer/login", true);
  };

  return (
    <OfficerProvider officerId={officer.id} isDemoSession={isDemoSession}>
      <OfficerLayout onLogout={() => void handleLogout()}>
        <ActivePageRouter />
      </OfficerLayout>
      <CaseDetailModal />
    </OfficerProvider>
  );
}

function useBrowserRoute() {
  const [pathname, setPathname] = useState(window.location.pathname);

  useEffect(() => {
    const handlePopState = () => setPathname(window.location.pathname);
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  const navigate = useCallback((path: string, replace = false) => {
    if (replace) window.history.replaceState({}, "", path);
    else window.history.pushState({}, "", path);
    setPathname(window.location.pathname);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  return { pathname, navigate };
}

function AppRoutes() {
  const { pathname, navigate } = useBrowserRoute();

  if (pathname === "/") return <PublicHomePage navigate={navigate} />;
  if (pathname === "/officer/login") {
    return <OfficerLoginPage navigate={navigate} />;
  }
  if (pathname === "/citizen") {
    return <CitizenPortalPlaceholderPage navigate={navigate} />;
  }
  if (pathname === "/officer" || pathname.startsWith("/officer/")) {
    return <ProtectedOfficerRoute navigate={navigate} />;
  }

  return (
    <main className="grid min-h-screen place-items-center bg-slate-950 px-6 text-center text-white">
      <div>
        <p className="text-sm font-bold uppercase tracking-[0.2em] text-blue-300">
          404
        </p>
        <h1 className="mt-3 text-3xl font-bold">Page not found</h1>
        <button
          onClick={() => navigate("/")}
          className="mt-6 rounded-xl bg-blue-600 px-5 py-3 text-sm font-bold hover:bg-blue-500"
        >
          Return to homepage
        </button>
      </div>
    </main>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppRoutes />
    </AuthProvider>
  );
}
