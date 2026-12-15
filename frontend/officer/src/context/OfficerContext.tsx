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
  error: string | null;
  isStale: boolean;
  lastRefreshedAt: string | null;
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

export function OfficerProvider({ children }: { children: React.ReactNode }) {
  const demoAdapterRef = useRef(new DemoOfficerAdapter());
  const apiAdapterRef = useRef(new ApiOfficerAdapter());
  const activeAbortRef = useRef<AbortController | null>(null);

  // Start in Demo Mode if API base URL is missing, even if default was requested as api
  const initialMode: DataMode =
    ENV_CONFIG.defaultDataMode === "api" && ENV_CONFIG.apiBaseUrl ? "api" : "demo";

  const [dataMode, setDataMode] = useState<DataMode>(initialMode);
  const [loadState, setLoadState] = useState<LoadState>("idle");
  const [error, setError] = useState<string | null>(null);
  const [isStale, setIsStale] = useState(false);
  const [lastRefreshedAt, setLastRefreshedAt] = useState<string | null>(null);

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

  const applySnapshot = useCallback(
    (snapshot: {
      applications: ApplicationRecord[];
      auditEvents: AuditEvent[];
      notices: InstituteNotice[];
      capabilities: CapabilitiesConfig;
    }) => {
      setApplications(snapshot.applications);
      setAuditEvents(snapshot.auditEvents);
      setNotices(snapshot.notices);
      setCapabilities(snapshot.capabilities);
      setLastRefreshedAt(new Date().toISOString());
      setIsStale(false);
      setError(null);
      setLoadState("ready");
    },
    [],
  );

  const fetchForMode = useCallback(
    async (mode: DataMode) => {
      activeAbortRef.current?.abort();
      const controller = new AbortController();
      activeAbortRef.current = controller;

      const hadPreviousData =
        applications.length > 0 || auditEvents.length > 0 || lastRefreshedAt !== null;

      setLoadState("loading");
      setError(null);

      try {
        const snapshot = await getAdapter(mode).fetchWorkspace(controller.signal);
        if (controller.signal.aborted) return;
        applySnapshot(snapshot);
      } catch (err) {
        if (err instanceof ServiceError && err.code === "ABORTED") {
          return;
        }
        const message =
          err instanceof Error
            ? err.message
            : "Failed to load officer workspace data.";
        setError(message);
        setLoadState("error");
        setIsStale(hadPreviousData);
      }
    },
    [applications.length, applySnapshot, auditEvents.length, getAdapter, lastRefreshedAt],
  );

  // Initial fetch on mount
  useEffect(() => {
    void fetchForMode(initialMode);
    return () => {
      activeAbortRef.current?.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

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
    await fetchForMode(dataMode);
  }, [dataMode, fetchForMode]);

  const switchDataMode = useCallback(
    (nextMode: DataMode) => {
      if (nextMode === dataMode) return;
      setSelectedCaseId(null);
      setDataMode(nextMode);
      // Clear stale data from previous mode before fetching the new source
      setApplications([]);
      setAuditEvents([]);
      setNotices([]);
      setIsStale(false);
      setError(null);
      void fetchForMode(nextMode);
    },
    [dataMode, fetchForMode],
  );

  const loadDemoData = useCallback(async () => {
    setDataMode("demo");
    setLoadState("loading");
    setError(null);
    try {
      const snapshot = await demoAdapterRef.current.loadDemoFixtures();
      applySnapshot(snapshot);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load demo fixtures.");
      setLoadState("error");
    }
  }, [applySnapshot]);

  const resetDemoData = useCallback(async () => {
    setSelectedCaseId(null);
    setLoadState("loading");
    setError(null);
    try {
      const snapshot = await demoAdapterRef.current.resetDemoFixtures();
      applySnapshot(snapshot);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to reset demo data.");
      setLoadState("error");
    }
  }, [applySnapshot]);

  const submitDecision = useCallback(
    async (payload: DecisionPayload) => {
      if (submittingDecisionIds[payload.applicationId]) {
        throw new ServiceError(
          "A decision is already being submitted for this application.",
          "VALIDATION",
        );
      }

      setSubmittingDecisionIds((prev) => ({ ...prev, [payload.applicationId]: true }));
      try {
        const result = await getAdapter().submitDecision(
          payload,
          DEMO_OFFICER_PROFILE.id,
        );
        // Post-decision full refresh to guarantee synchronised queue, KPIs, clusters, escalations, and audit log
        const snapshot = await getAdapter().fetchWorkspace();
        applySnapshot(snapshot);
        return result;
      } finally {
        setSubmittingDecisionIds((prev) => {
          const next = { ...prev };
          delete next[payload.applicationId];
          return next;
        });
      }
    },
    [applySnapshot, getAdapter, submittingDecisionIds],
  );

  const sendNotice = useCallback(
    async (payload: NoticeSendPayload) => {
      const result = await getAdapter().sendNotice(payload, DEMO_OFFICER_PROFILE.id);
      const snapshot = await getAdapter().fetchWorkspace();
      applySnapshot(snapshot);
      return result;
    },
    [applySnapshot, getAdapter],
  );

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
        error,
        isStale,
        escalations,
        clusters,
        capabilities,
      }),
    [capabilities, clusters, dataMode, error, escalations, isStale],
  );

  const hasDemoDataLoaded = dataMode === "demo" && applications.length > 0;

  const value: OfficerContextValue = {
    dataMode,
    loadState,
    error,
    isStale,
    lastRefreshedAt,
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
