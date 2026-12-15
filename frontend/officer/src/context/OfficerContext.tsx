import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  DEFAULT_DEMO_CAPABILITIES,
  DEFAULT_RECURRENCE_CONFIG,
  DEMO_OFFICER_PROFILE,
  ENV_CONFIG,
  NAV_ROUTES,
  resolveSectionFromPath,
} from "@/config/appConfig";
import { ApiOfficerAdapter } from "@/services/apiAdapter";
import { DemoOfficerAdapter } from "@/services/demoAdapter";
import { ServiceError, type OfficerDataAdapter } from "@/services/officerService";
import type {
  ApplicationRecord,
  ApplicationsFilterPreset,
  AuditEvent,
  CapabilitiesConfig,
  DataMode,
  DecisionPayload,
  EscalationItem,
  InstituteNotice,
  LoadState,
  NavSection,
  NoticeSendPayload,
  OfficerNotification,
  RecurrenceConfig,
  RootCauseCluster,
  WorkspaceSnapshot,
} from "@/types/officer";
import {
  computeDashboardKPIs,
  computeEscalations,
  computeRootCauseClusters,
  deriveNotifications,
  type DashboardKPIs,
} from "@/utils/analytics";

interface OfficerContextValue {
  dataMode: DataMode;
  loadState: LoadState;
  isOnline: boolean;
  error: string | null;
  noticeFetchError: string | null;
  isStale: boolean;
  hasVerifiedSnapshot: boolean;
  isApiDataUnavailable: boolean;
  mutationsBlockedReason: string | null;
  lastRefreshedAt: string | null;
  backendProvidedAt: string | null;
  applications: ApplicationRecord[];
  auditEvents: AuditEvent[];
  notices: InstituteNotice[];
  capabilities: CapabilitiesConfig;
  recurrenceConfig: RecurrenceConfig;
  setRecurrenceConfig: React.Dispatch<React.SetStateAction<RecurrenceConfig>>;
  activeSection: NavSection;
  navigateTo: (section: NavSection, preset?: ApplicationsFilterPreset) => void;
  filterPreset: ApplicationsFilterPreset | null;
  clearFilterPreset: () => void;
  selectedCaseId: string | null;
  selectedCase: ApplicationRecord | null;
  openCase: (applicationId: string) => void;
  closeCase: () => void;
  preselectedClusterIdForNotice: string | null;
  openNoticeForCluster: (clusterId: string) => void;
  clearPreselectedCluster: () => void;
  summary: DashboardKPIs;
  clusters: RootCauseCluster[];
  escalations: EscalationItem[];
  notifications: OfficerNotification[];
  refresh: () => Promise<void>;
  switchDataMode: (mode: DataMode) => void;
  loadDemoData: () => Promise<void>;
  resetDemoData: () => Promise<void>;
  submitDecision: (
    payload: DecisionPayload,
  ) => Promise<{ application: ApplicationRecord; auditEvent: AuditEvent }>;
  sendNotice: (
    payload: NoticeSendPayload,
  ) => Promise<{ notice: InstituteNotice; auditEvent: AuditEvent }>;
  submittingDecisionIds: Record<string, boolean>;
  hasDemoDataLoaded: boolean;
}

const OfficerContext = createContext<OfficerContextValue | null>(null);

export function OfficerProvider({
  children,
  officerId,
  isDemoSession,
}: {
  children: React.ReactNode;
  officerId: string;
  isDemoSession: boolean;
}) {
  const demoAdapterRef = useRef(new DemoOfficerAdapter());
  const apiAdapterRef = useRef(new ApiOfficerAdapter());
  const activeAbortRef = useRef<AbortController | null>(null);
  const inFlightDecisionLockRef = useRef<Set<string>>(new Set());

  // Start in Demo Mode if API base URL is missing, even if default was requested as api
  const initialMode: DataMode =
    isDemoSession
      ? "demo"
      : ENV_CONFIG.defaultDataMode === "api" && ENV_CONFIG.apiBaseUrl
        ? "api"
        : "demo";

  const modeRef = useRef<DataMode>(initialMode);
  const generationRef = useRef(0);
  const mutationRef = useRef(false);
  const readyRef = useRef(false);
  const [mutationBusy, setMutationBusy] = useState(false);
  const [dataMode, setDataMode] = useState<DataMode>(initialMode);
  const [loadState, setLoadState] = useState<LoadState>("idle");
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== "undefined" ? navigator.onLine : true,
  );
  const [error, setError] = useState<string | null>(null);
  const [noticeFetchError, setNoticeFetchError] = useState<string | null>(null);
  const [isStale, setIsStale] = useState(false);
  const [hasVerifiedSnapshot, setHasVerifiedSnapshot] = useState(false);
  const [lastRefreshedAt, setLastRefreshedAt] = useState<string | null>(null);
  const [backendProvidedAt, setBackendProvidedAt] = useState<string | null>(null);

  // Refs track retained API snapshot cleanly without stale closures
  const hasVerifiedSnapshotRef = useRef(false);

  const [applications, setApplications] = useState<ApplicationRecord[]>([]);
  const [auditEvents, setAuditEvents] = useState<AuditEvent[]>([]);
  const [notices, setNotices] = useState<InstituteNotice[]>([]);
  const [capabilities, setCapabilities] = useState<CapabilitiesConfig>({
    ...DEFAULT_DEMO_CAPABILITIES,
  });
  const [recurrenceConfig, setRecurrenceConfig] = useState<RecurrenceConfig>(
    DEFAULT_RECURRENCE_CONFIG,
  );

  const [activeSection, setActiveSection] = useState<NavSection>(() =>
    resolveSectionFromPath(window.location.pathname),
  );
  const [filterPreset, setFilterPreset] = useState<ApplicationsFilterPreset | null>(null);
  const [selectedCaseId, setSelectedCaseId] = useState<string | null>(null);
  const [preselectedClusterIdForNotice, setPreselectedClusterIdForNotice] = useState<
    string | null
  >(null);
  const [submittingDecisionIds, setSubmittingDecisionIds] = useState<Record<string, boolean>>(
    {},
  );

  const getAdapter = useCallback(
    (mode: DataMode = dataMode): OfficerDataAdapter =>
      mode === "api" ? apiAdapterRef.current : demoAdapterRef.current,
    [dataMode],
  );

  const applySnapshot = useCallback((snapshot: WorkspaceSnapshot) => {
    setApplications(snapshot.applications);
    setAuditEvents(snapshot.auditEvents);
    if (snapshot.noticeFetchError) {
      // Preserve previously fetched notices in memory when notice endpoint fails on refresh
      setNoticeFetchError(snapshot.noticeFetchError);
    } else {
      setNotices(snapshot.notices);
      setNoticeFetchError(null);
    }
    setCapabilities(snapshot.capabilities);
    setLastRefreshedAt(new Date().toISOString());
    setBackendProvidedAt(snapshot.backendProvidedAt ?? null);
    setHasVerifiedSnapshot(true);
    hasVerifiedSnapshotRef.current = true;
    setIsStale(false);
    setError(null);
    readyRef.current = true;
    setLoadState("ready");
  }, []);

  const fetchForMode = useCallback(
    async (mode: DataMode) => {
      activeAbortRef.current?.abort();
      const controller = new AbortController();
      activeAbortRef.current = controller;

      const generation = ++generationRef.current;
      const current = () => generation === generationRef.current && modeRef.current === mode && !controller.signal.aborted;
      readyRef.current = false;
      const hadVerified = hasVerifiedSnapshotRef.current;

      setLoadState("loading");
      setError(null);

      try {
        const snapshot = await getAdapter(mode).fetchWorkspace(controller.signal);
        if (!current()) return;
        applySnapshot(snapshot);
      } catch (err) {
        if (!current()) return;
        const message =
          err instanceof Error
            ? err.message
            : "Failed to load officer workspace data.";
        setError(message);
        setLoadState("error");
        // Retain last successfully fetched snapshot in memory and mark as stale
        setIsStale(hadVerified);
      }
    },
    [applySnapshot, getAdapter],
  );

  // Initial fetch on mount
  useEffect(() => {
    void fetchForMode(initialMode);
    return () => {
      activeAbortRef.current?.abort();
      generationRef.current++;
      readyRef.current = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Browser online/offline event listeners
  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
    };
    const handleOffline = () => {
      setIsOnline(false);
      if (modeRef.current === "api") {
        generationRef.current++;
        readyRef.current = false;
        activeAbortRef.current?.abort();
        setError(
          "Browser went offline. Backend connectivity is unavailable; mutations are disabled.",
        );
        setLoadState("error");
        if (hasVerifiedSnapshotRef.current) {
          setIsStale(true);
        }
      }
    };

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, [dataMode]);

  // Browser back/forward compatibility with /officer/* routes
  useEffect(() => {
    const onPopState = () => {
      setActiveSection(resolveSectionFromPath(window.location.pathname));
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  const navigateTo = useCallback(
    (section: NavSection, preset?: ApplicationsFilterPreset) => {
      setActiveSection(section);
      if (preset) {
        setFilterPreset(preset);
      }
      const route = NAV_ROUTES.find((r) => r.section === section);
      if (route && window.location.pathname !== route.path) {
        try {
          window.history.pushState({}, "", route.path);
        } catch {
          // Ignore pushState restrictions in embedded contexts
        }
      }
      window.scrollTo({ top: 0, behavior: "smooth" });
    },
    [],
  );

  const clearFilterPreset = useCallback(() => {
    setFilterPreset(null);
  }, []);

  const refresh = useCallback(async () => {
    if (mutationRef.current) return;
    await fetchForMode(modeRef.current);
  }, [fetchForMode]);

  const clearWorkspace = useCallback((mode: DataMode) => {
    activeAbortRef.current?.abort();
    generationRef.current++;
    readyRef.current = false;
    modeRef.current = mode;
    setDataMode(mode);
    setSelectedCaseId(null);
    setPreselectedClusterIdForNotice(null);
    setFilterPreset(null);
    setApplications([]);
    setAuditEvents([]);
    setNotices([]);
    setCapabilities(mode === "demo" ? DEFAULT_DEMO_CAPABILITIES : {
      aiDraftingEnabled: false, ocrExtractionEnabled: false,
      noticeWorkflowSupported: false, source: "backend-config",
    });
    setLastRefreshedAt(null);
    setBackendProvidedAt(null);
    setHasVerifiedSnapshot(false);
    hasVerifiedSnapshotRef.current = false;
    setIsStale(false);
    setError(null);
    setNoticeFetchError(null);
    setLoadState("loading");
  }, []);

  const switchDataMode = useCallback((nextMode: DataMode) => {
    if (isDemoSession && nextMode === "api") return;
    if (mutationRef.current || nextMode === modeRef.current) return;
    clearWorkspace(nextMode);
    void fetchForMode(nextMode);
  }, [clearWorkspace, fetchForMode, isDemoSession]);

  const changeDemoFixtures = useCallback(async (reset: boolean) => {
    if (mutationRef.current) return;
    clearWorkspace("demo");
    const generation = generationRef.current;
    mutationRef.current = true;
    setMutationBusy(true);
    try {
      const snapshot = await (reset ? demoAdapterRef.current.resetDemoFixtures() : demoAdapterRef.current.loadDemoFixtures());
      if (generation === generationRef.current && modeRef.current === "demo") applySnapshot(snapshot);
    } catch (err) {
      if (generation !== generationRef.current) return;
      setError(err instanceof Error ? err.message : "Failed to update demo fixtures.");
      setLoadState("error");
    } finally {
      mutationRef.current = false;
      setMutationBusy(false);
    }
  }, [clearWorkspace, applySnapshot]);

  const loadDemoData = useCallback(() => changeDemoFixtures(false), [changeDemoFixtures]);
  const resetDemoData = useCallback(() => changeDemoFixtures(true), [changeDemoFixtures]);

  const mutationsBlockedReason = useMemo(() => {
    if (mutationBusy) return "Another workspace operation is in progress.";
    if (dataMode !== "api") return null;
    if (!isOnline) {
      return "Offline: decision submissions and notice sending are disabled until network connectivity returns.";
    }
    if (loadState === "loading") {
      return "Syncing with backend: please wait for the workspace refresh to finish before submitting mutations.";
    }
    if (!hasVerifiedSnapshot || loadState === "error") {
      return "Backend connectivity is unavailable: decision submissions and notice sending are disabled.";
    }
    if (isStale) {
      return "Workspace data is stale: refresh successfully from the backend before submitting decisions or sending notices.";
    }
    return null;
  }, [dataMode, isOnline, loadState, hasVerifiedSnapshot, isStale, mutationBusy]);

  const isApiDataUnavailable = useMemo(
    () =>
      dataMode === "api" &&
      !hasVerifiedSnapshot &&
      (loadState === "error" || !isOnline),
    [dataMode, hasVerifiedSnapshot, loadState, isOnline],
  );

  const runMutation = useCallback(async <T,>(operation: (adapter: OfficerDataAdapter) => Promise<T>): Promise<T> => {
    const mode = modeRef.current;
    if (mutationRef.current || mutationsBlockedReason || !readyRef.current || (mode === "api" && !navigator.onLine)) {
      throw new ServiceError(mutationsBlockedReason ?? "Workspace is busy or unavailable. Refresh before submitting.", "UNSUPPORTED");
    }
    mutationRef.current = true;
    setMutationBusy(true);
    readyRef.current = false;
    activeAbortRef.current?.abort();
    const generation = ++generationRef.current;
    try {
      let result: T;
      try {
        result = await operation(getAdapter(mode));
      } catch (err) {
        if (mode === "api") {
          const message = "Submission outcome is not confirmed. Refresh and inspect case or audit history before attempting again. " + (err instanceof Error ? err.message : "Request failed.");
          setError(message);
          setLoadState("error");
          setIsStale(hasVerifiedSnapshotRef.current);
          throw new ServiceError(message, "NETWORK");
        }
        readyRef.current = true;
        throw err;
      }
      if (generation === generationRef.current && modeRef.current === mode) {
        await fetchForMode(mode);
      }
      return result;
    } finally {
      mutationRef.current = false;
      setMutationBusy(false);
    }
  }, [fetchForMode, getAdapter, mutationsBlockedReason]);

  const submitDecision = useCallback(async (payload: DecisionPayload) => {
    if (inFlightDecisionLockRef.current.has(payload.applicationId)) {
      throw new ServiceError("A decision is already in progress for this application.", "VALIDATION");
    }
    inFlightDecisionLockRef.current.add(payload.applicationId);
    setSubmittingDecisionIds(prev => ({ ...prev, [payload.applicationId]: true }));
    try {
      return await runMutation((adapter) =>
        adapter.submitDecision(
          payload,
          isDemoSession ? DEMO_OFFICER_PROFILE.id : officerId,
        ),
      );
    } finally {
      inFlightDecisionLockRef.current.delete(payload.applicationId);
      setSubmittingDecisionIds(prev => {
        const next = { ...prev };
        delete next[payload.applicationId];
        return next;
      });
    }
  }, [isDemoSession, officerId, runMutation]);

  const sendNotice = useCallback(async (payload: NoticeSendPayload) => {
    if (noticeFetchError || !capabilities.noticeWorkflowSupported) {
      throw new ServiceError("Notice workflow unavailable. Refresh before sending.", "UNSUPPORTED");
    }
    return runMutation((adapter) =>
      adapter.sendNotice(
        payload,
        isDemoSession ? DEMO_OFFICER_PROFILE.id : officerId,
      ),
    );
  }, [
    capabilities.noticeWorkflowSupported,
    isDemoSession,
    noticeFetchError,
    officerId,
    runMutation,
  ]);

  const openCase = useCallback((applicationId: string) => {
    setSelectedCaseId(applicationId);
  }, []);

  const closeCase = useCallback(() => {
    setSelectedCaseId(null);
  }, []);

  const openNoticeForCluster = useCallback(
    (clusterId: string) => {
      setPreselectedClusterIdForNotice(clusterId);
      navigateTo("Institute Notices");
    },
    [navigateTo],
  );

  const clearPreselectedCluster = useCallback(() => {
    setPreselectedClusterIdForNotice(null);
  }, []);

  const selectedCase = useMemo(
    () => applications.find((app) => app.id === selectedCaseId) ?? null,
    [applications, selectedCaseId],
  );

  const summary = useMemo(() => computeDashboardKPIs(applications), [applications]);

  const clusters = useMemo(
    () => computeRootCauseClusters(applications, recurrenceConfig),
    [applications, recurrenceConfig],
  );

  const escalations = useMemo(() => computeEscalations(applications), [applications]);

  const notifications = useMemo(
    () =>
      deriveNotifications({
        dataMode,
        isOnline,
        error,
        noticeFetchError,
        isStale,
        escalations,
        clusters,
        capabilities,
      }),
    [capabilities, clusters, dataMode, error, escalations, isOnline, isStale, noticeFetchError],
  );

  const hasDemoDataLoaded = dataMode === "demo" && applications.length > 0;

  const value: OfficerContextValue = {
    dataMode,
    loadState,
    isOnline,
    error,
    noticeFetchError,
    isStale,
    hasVerifiedSnapshot,
    isApiDataUnavailable,
    mutationsBlockedReason,
    lastRefreshedAt,
    backendProvidedAt,
    applications,
    auditEvents,
    notices,
    capabilities,
    recurrenceConfig,
    setRecurrenceConfig,
    activeSection,
    navigateTo,
    filterPreset,
    clearFilterPreset,
    selectedCaseId,
    selectedCase,
    openCase,
    closeCase,
    preselectedClusterIdForNotice,
    openNoticeForCluster,
    clearPreselectedCluster,
    summary,
    clusters,
    escalations,
    notifications,
    refresh,
    switchDataMode,
    loadDemoData,
    resetDemoData,
    submitDecision,
    sendNotice,
    submittingDecisionIds,
    hasDemoDataLoaded,
  };

  return <OfficerContext.Provider value={value}>{children}</OfficerContext.Provider>;
}

export function useOfficerWorkspace(): OfficerContextValue {
  const ctx = useContext(OfficerContext);
  if (!ctx) {
    throw new Error("useOfficerWorkspace must be used within an OfficerProvider");
  }
  return ctx;
}
