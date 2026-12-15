import { useEffect, useState } from "react";
import {
  ArrowLeft,
  Eye,
  EyeOff,
  Landmark,
  LoaderCircle,
  LockKeyhole,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { AuthServiceError } from "@/services/authService";

type Navigate = (path: string, replace?: boolean) => void;

function safeDestination(): string {
  const raw = new URLSearchParams(window.location.search).get("from");
  if (raw?.startsWith("/officer") && !raw.startsWith("/officer/login")) return raw;
  return "/officer";
}

export function OfficerLoginPage({ navigate }: { navigate: Navigate }) {
  const {
    isLoading,
    isAuthenticated,
    isDemoSession,
    login,
    enterDemo,
    sessionError,
    logoutWarning,
  } = useAuth();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isLoading && (isAuthenticated || isDemoSession)) {
      navigate(safeDestination(), true);
    }
  }, [isAuthenticated, isDemoSession, isLoading, navigate]);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    const normalizedIdentifier = identifier.trim();
    if (normalizedIdentifier.length < 3) {
      setError("Enter your officer ID or official email.");
      return;
    }
    if (
      normalizedIdentifier.includes("@") &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedIdentifier)
    ) {
      setError("Enter a valid official email address.");
      return;
    }
    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }

    setSubmitting(true);
    try {
      await login(normalizedIdentifier, password, rememberMe);
      navigate(safeDestination(), true);
    } catch (loginError) {
      setError(
        loginError instanceof AuthServiceError
          ? loginError.message
          : "Authentication failed. Please try again.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemoAccess = () => {
    enterDemo();
    navigate(safeDestination(), true);
  };

  if (isLoading) {
    return (
      <main className="grid min-h-screen place-items-center bg-slate-950 text-white">
        <div className="text-center">
          <LoaderCircle className="mx-auto animate-spin text-blue-400" size={28} />
          <p className="mt-4 text-sm font-semibold">Checking officer session...</p>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-100">
      <div className="grid min-h-screen lg:grid-cols-[1.05fr_.95fr]">
        <section className="relative hidden overflow-hidden bg-[#061a3a] p-12 text-white lg:flex lg:flex-col lg:justify-between">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(37,99,235,.35),transparent_32%),radial-gradient(circle_at_80%_85%,rgba(14,165,233,.18),transparent_30%)]" />
          <div className="relative">
            <div className="flex items-center gap-3">
              <div className="grid h-11 w-11 place-items-center rounded-xl bg-blue-600 shadow-lg">
                <Landmark size={22} />
              </div>
              <div>
                <p className="text-lg font-extrabold">Scheme Sahayak</p>
                <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-blue-300">
                  Welfare administration
                </p>
              </div>
            </div>
          </div>
          <div className="relative max-w-xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-blue-300/30 bg-blue-400/10 px-3 py-1.5 text-xs font-bold text-blue-100">
              <ShieldCheck size={14} /> Authorized officer access
            </div>
            <h1 className="mt-7 text-4xl font-extrabold leading-tight">
              Manage welfare applications with clarity and accountability.
            </h1>
            <p className="mt-5 text-base leading-7 text-slate-300">
              Review cases, identify recurring return reasons and manage escalations through a
              connected officer workspace.
            </p>
            <div className="mt-8 grid gap-3 sm:grid-cols-2">
              {["Backend-authorized workflows", "Application decision audit", "Root-cause intelligence", "Escalation visibility"].map(
                (item) => (
                  <div key={item} className="flex items-center gap-2 text-sm text-slate-200">
                    <ShieldCheck size={16} className="text-blue-300" /> {item}
                  </div>
                ),
              )}
            </div>
          </div>
          <p className="relative text-xs text-slate-400">
            Officer access is protected by backend authorization. Frontend routing is not a security boundary.
          </p>
        </section>

        <section className="flex items-center justify-center px-5 py-10 sm:px-8 lg:px-12">
          <div className="w-full max-w-md">
            <button
              onClick={() => navigate("/")}
              className="inline-flex items-center gap-2 text-sm font-bold text-slate-600 hover:text-blue-700"
            >
              <ArrowLeft size={16} /> Back to homepage
            </button>
            <div className="mt-10 rounded-[28px] border border-slate-200 bg-white p-6 shadow-xl shadow-slate-900/5 sm:p-8">
              <div className="flex items-center gap-3 lg:hidden">
                <div className="grid h-10 w-10 place-items-center rounded-xl bg-blue-600 text-white">
                  <Landmark size={20} />
                </div>
                <p className="font-extrabold">Scheme Sahayak</p>
              </div>
              <p className="mt-7 text-xs font-extrabold uppercase tracking-[0.18em] text-blue-700 lg:mt-0">
                Officer portal
              </p>
              <h2 className="mt-3 text-3xl font-extrabold tracking-tight">Welcome back</h2>
              <p className="mt-3 text-sm leading-6 text-slate-600">
                Sign in with your authorized officer ID or official email.
              </p>

              {(error || sessionError || logoutWarning) && (
                <div
                  role="alert"
                  className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-800"
                >
                  {error ?? sessionError ?? logoutWarning}
                </div>
              )}

              <form onSubmit={handleSubmit} className="mt-7 space-y-5" noValidate>
                <div>
                  <label htmlFor="officer-id" className="text-sm font-bold text-slate-800">
                    Officer ID or official email
                  </label>
                  <div className="relative mt-2">
                    <UserRound size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      id="officer-id"
                      value={identifier}
                      onChange={(event) => setIdentifier(event.target.value)}
                      autoComplete="username"
                      placeholder="Enter officer ID or official email"
                      className="h-12 w-full rounded-xl border border-slate-300 pl-11 pr-4 text-sm outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="password" className="text-sm font-bold text-slate-800">
                    Password
                  </label>
                  <div className="relative mt-2">
                    <LockKeyhole size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      id="password"
                      type={showPassword ? "text" : "password"}
                      value={password}
                      onChange={(event) => setPassword(event.target.value)}
                      autoComplete="current-password"
                      placeholder="Enter password"
                      className="h-12 w-full rounded-xl border border-slate-300 pl-11 pr-12 text-sm outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((value) => !value)}
                      className="absolute right-3 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-lg text-slate-500 hover:bg-slate-100"
                      aria-label={showPassword ? "Hide password" : "Show password"}
                    >
                      {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-4">
                  <label className="flex items-center gap-2 text-xs font-semibold text-slate-600">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(event) => setRememberMe(event.target.checked)}
                      className="h-4 w-4 rounded border-slate-300 text-blue-600"
                    />
                    Remember me
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      setError(
                        "Forgot password is unavailable until the backend authentication contract is implemented.",
                      )
                    }
                    className="text-xs font-bold text-blue-700 hover:text-blue-900"
                  >
                    Forgot password?
                  </button>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-blue-600 text-sm font-bold text-white shadow-lg shadow-blue-600/20 transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {submitting ? (
                    <>
                      <LoaderCircle size={18} className="animate-spin" /> Authenticating...
                    </>
                  ) : (
                    "Sign in to Officer Portal"
                  )}
                </button>
              </form>

              <div className="my-6 flex items-center gap-3">
                <div className="h-px flex-1 bg-slate-200" />
                <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400">
                  Hackathon demonstration
                </span>
                <div className="h-px flex-1 bg-slate-200" />
              </div>
              <button
                type="button"
                onClick={handleDemoAccess}
                className="h-12 w-full rounded-xl border border-blue-200 bg-blue-50 text-sm font-bold text-blue-800 transition hover:bg-blue-100"
              >
                Enter Explicit Demo Access
              </button>
              <p className="mt-4 text-center text-[11px] leading-5 text-slate-500">
                Demo Access uses synthetic records only and is kept separate from authenticated officer sessions.
              </p>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
