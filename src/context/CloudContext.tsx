import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import type {
  NavPageId,
  CloudEnv,
  DateRangeKey,
  CloudResource,
  ThreatEvent,
  ThreatStatus,
  ScannerFinding,
  VulnStatus,
  ScanRun,
  SecurityAlert,
  AlertStatus,
  CostRecommendation,
  ReportRecord,
  IntegrationItem,
  ChatConversation,
  ToastMessage,
} from '../types/cloud';
import {
  INITIAL_RESOURCES,
  INITIAL_THREATS,
  INITIAL_FINDINGS,
  INITIAL_SCAN_HISTORY,
  INITIAL_ALERTS,
  INITIAL_COST_RECS,
  INITIAL_REPORTS,
  INITIAL_INTEGRATIONS,
} from '../data/cloudData';

interface UserProfile {
  name: string;
  email: string;
  role: string;
  organization: string;
  plan: string;
}

interface NotificationPrefs {
  criticalThreats: boolean;
  vulnerabilityDigest: boolean;
  costForecastAlerts: boolean;
  weeklyExecutiveReport: boolean;
}

interface PersistedState {
  threats: ThreatEvent[];
  findings: ScannerFinding[];
  scanHistory: ScanRun[];
  alerts: SecurityAlert[];
  costRecs: CostRecommendation[];
  reports: ReportRecord[];
  integrations: IntegrationItem[];
  conversations: ChatConversation[];
  theme: 'dark' | 'light';
  profile: UserProfile;
  notifPrefs: NotificationPrefs;
  selectedModel: 'gemini-helium' | 'gemini-3.5-flash-lite';
}

const STORAGE_KEY = 'cloudsentinel_ai_state_v1';

const DEFAULT_PROFILE: UserProfile = {
  name: 'Elena Park',
  email: 'elena.park@cloudsentinel.io',
  role: 'Director of Cloud Security',
  organization: 'CloudSentinel Demo Org',
  plan: 'Enterprise Security',
};

const DEFAULT_NOTIF_PREFS: NotificationPrefs = {
  criticalThreats: true,
  vulnerabilityDigest: true,
  costForecastAlerts: true,
  weeklyExecutiveReport: false,
};

function loadInitialState(): Partial<PersistedState> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as Partial<PersistedState>;
  } catch {
    return {};
  }
}

interface CloudContextValue {
  activePage: NavPageId;
  setActivePage: (page: NavPageId) => void;
  env: CloudEnv;
  setEnv: (env: CloudEnv) => void;
  dateRange: DateRangeKey;
  setDateRange: (range: DateRangeKey) => void;
  globalSearch: string;
  setGlobalSearch: (q: string) => void;
  theme: 'dark' | 'light';
  toggleTheme: () => void;
  setTheme: (theme: 'dark' | 'light') => void;
  isRefreshing: boolean;
  triggerRefresh: () => void;

  resources: CloudResource[];
  filteredResources: CloudResource[];
  threats: ThreatEvent[];
  filteredThreats: ThreatEvent[];
  findings: ScannerFinding[];
  filteredFindings: ScannerFinding[];
  scanHistory: ScanRun[];
  alerts: SecurityAlert[];
  filteredAlerts: SecurityAlert[];
  costRecs: CostRecommendation[];
  filteredCostRecs: CostRecommendation[];
  reports: ReportRecord[];
  integrations: IntegrationItem[];
  conversations: ChatConversation[];
  setConversations: React.Dispatch<React.SetStateAction<ChatConversation[]>>;

  securityScore: number;
  selectedModel: 'gemini-helium' | 'gemini-3.5-flash-lite';
  setSelectedModel: (m: 'gemini-helium' | 'gemini-3.5-flash-lite') => void;
  geminiStatus: { checked: boolean; configured: boolean };

  profile: UserProfile;
  updateProfile: (patch: Partial<UserProfile>) => void;
  notifPrefs: NotificationPrefs;
  updateNotifPrefs: (patch: Partial<NotificationPrefs>) => void;

  updateThreatStatus: (id: string, status: ThreatStatus, note?: string) => void;
  updateFindingStatus: (id: string, status: VulnStatus) => void;
  addScanRun: (run: ScanRun) => void;
  updateAlertStatus: (id: string, status: AlertStatus) => void;
  markAllAlertsRead: () => void;
  updateCostRecStatus: (id: string, status: 'applied' | 'dismissed' | 'pending') => void;
  addReportRecord: (record: ReportRecord) => void;
  toggleIntegration: (id: string, region?: string) => void;
  resetDemoData: () => void;

  toasts: ToastMessage[];
  pushToast: (title: string, description?: string, variant?: ToastMessage['variant']) => void;
  dismissToast: (id: string) => void;

  buildAiContextSummary: () => string;
  selectedThreatId: string | null;
  setSelectedThreatId: (id: string | null) => void;
}

const CloudContext = createContext<CloudContextValue | null>(null);

export const CloudProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const initial = useMemo(() => loadInitialState(), []);

  const [activePage, setActivePage] = useState<NavPageId>('dashboard');
  const [env, setEnv] = useState<CloudEnv>('all');
  const [dateRange, setDateRange] = useState<DateRangeKey>('30d');
  const [globalSearch, setGlobalSearch] = useState('');
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [selectedThreatId, setSelectedThreatId] = useState<string | null>(null);

  const [theme, setThemeState] = useState<'dark' | 'light'>(initial.theme ?? 'dark');
  const [resources] = useState<CloudResource[]>(INITIAL_RESOURCES);
  const [threats, setThreats] = useState<ThreatEvent[]>(initial.threats ?? INITIAL_THREATS);
  const [findings, setFindings] = useState<ScannerFinding[]>(initial.findings ?? INITIAL_FINDINGS);
  const [scanHistory, setScanHistory] = useState<ScanRun[]>(initial.scanHistory ?? INITIAL_SCAN_HISTORY);
  const [alerts, setAlerts] = useState<SecurityAlert[]>(initial.alerts ?? INITIAL_ALERTS);
  const [costRecs, setCostRecs] = useState<CostRecommendation[]>(initial.costRecs ?? INITIAL_COST_RECS);
  const [reports, setReports] = useState<ReportRecord[]>(initial.reports ?? INITIAL_REPORTS);
  const [integrations, setIntegrations] = useState<IntegrationItem[]>(initial.integrations ?? INITIAL_INTEGRATIONS);
  const [conversations, setConversations] = useState<ChatConversation[]>(initial.conversations ?? []);
  const [profile, setProfile] = useState<UserProfile>(initial.profile ?? DEFAULT_PROFILE);
  const [notifPrefs, setNotifPrefs] = useState<NotificationPrefs>(initial.notifPrefs ?? DEFAULT_NOTIF_PREFS);
  const [selectedModel, setSelectedModel] = useState<'gemini-helium' | 'gemini-3.5-flash-lite'>(
    initial.selectedModel ?? 'gemini-helium'
  );

  const [geminiStatus, setGeminiStatus] = useState({ checked: false, configured: false });
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const pushToast = useCallback(
    (title: string, description?: string, variant: ToastMessage['variant'] = 'info') => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-3), { id, title, description, variant }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3800);
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Sync dark/light class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [theme]);

  // Persist mutable state to localStorage
  useEffect(() => {
    const payload: PersistedState = {
      threats,
      findings,
      scanHistory,
      alerts,
      costRecs,
      reports,
      integrations,
      conversations,
      theme,
      profile,
      notifPrefs,
      selectedModel,
    };
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore quota failures
    }
  }, [
    threats,
    findings,
    scanHistory,
    alerts,
    costRecs,
    reports,
    integrations,
    conversations,
    theme,
    profile,
    notifPrefs,
    selectedModel,
  ]);

  // Check real backend Gemini configuration status (boolean only)
  useEffect(() => {
    let cancelled = false;
    fetch('/api/health')
      .then((res) => res.json())
      .then((data: { geminiConfigured?: boolean }) => {
        if (!cancelled) {
          setGeminiStatus({ checked: true, configured: Boolean(data.geminiConfigured) });
        }
      })
      .catch(() => {
        if (!cancelled) {
          setGeminiStatus({ checked: true, configured: false });
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const setTheme = useCallback((next: 'dark' | 'light') => {
    setThemeState(next);
  }, []);

  const toggleTheme = useCallback(() => {
    setThemeState((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  const triggerRefresh = useCallback(() => {
    setIsRefreshing(true);
    window.setTimeout(() => {
      setIsRefreshing(false);
      pushToast('Telemetry refreshed', 'Updated demo cloud posture snapshot.', 'success');
    }, 550);
  }, [pushToast]);

  const filteredResources = useMemo(
    () => (env === 'all' ? resources : resources.filter((r) => r.env === env)),
    [resources, env]
  );

  const filteredThreats = useMemo(
    () => (env === 'all' ? threats : threats.filter((t) => t.env === env)),
    [threats, env]
  );

  const filteredFindings = useMemo(
    () => (env === 'all' ? findings : findings.filter((f) => f.env === env)),
    [findings, env]
  );

  const filteredAlerts = useMemo(
    () => (env === 'all' ? alerts : alerts.filter((a) => a.env === env)),
    [alerts, env]
  );

  const filteredCostRecs = useMemo(
    () => (env === 'all' ? costRecs : costRecs.filter((c) => c.env === env)),
    [costRecs, env]
  );

  // Dynamic security score computed from live open threats and vulnerabilities
  const securityScore = useMemo(() => {
    let score = 100;
    filteredThreats.forEach((t) => {
      if (t.status === 'resolved' || t.status === 'contained') return;
      if (t.severity === 'critical') score -= 6;
      else if (t.severity === 'high') score -= 3;
      else if (t.severity === 'medium') score -= 1;
    });
    filteredFindings.forEach((f) => {
      if (f.status === 'remediated' || f.status === 'accepted') return;
      if (f.severity === 'critical') score -= 5;
      else if (f.severity === 'high') score -= 2.5;
      else if (f.severity === 'medium') score -= 1;
    });
    return Math.max(24, Math.min(99, Math.round(score)));
  }, [filteredThreats, filteredFindings]);

  const updateThreatStatus = useCallback(
    (id: string, status: ThreatStatus, note?: string) => {
      const now = new Date().toISOString().slice(11, 16) + ' UTC';
      setThreats((prev) =>
        prev.map((t) =>
          t.id === id
            ? {
                ...t,
                status,
                investigationHistory: [
                  ...t.investigationHistory,
                  {
                    timestamp: now,
                    actor: profile.name,
                    note: note || `Status updated to ${status}.`,
                  },
                ],
              }
            : t
        )
      );
      pushToast(`Threat ${id} updated`, `Marked as ${status}.`, 'success');
    },
    [profile.name, pushToast]
  );

  const updateFindingStatus = useCallback(
    (id: string, status: VulnStatus) => {
      setFindings((prev) => prev.map((f) => (f.id === id ? { ...f, status } : f)));
      pushToast(`Finding ${id} updated`, `Status changed to ${status.replace('_', ' ')}.`, 'success');
    },
    [pushToast]
  );

  const addScanRun = useCallback((run: ScanRun) => {
    setScanHistory((prev) => [run, ...prev]);
  }, []);

  const updateAlertStatus = useCallback(
    (id: string, status: AlertStatus) => {
      setAlerts((prev) => prev.map((a) => (a.id === id ? { ...a, status } : a)));
      pushToast(`Alert ${id} ${status}`, undefined, 'success');
    },
    [pushToast]
  );

  const markAllAlertsRead = useCallback(() => {
    setAlerts((prev) => prev.map((a) => (a.status === 'active' ? { ...a, status: 'acknowledged' } : a)));
    pushToast('Alerts acknowledged', 'All active alerts marked as acknowledged.', 'success');
  }, [pushToast]);

  const updateCostRecStatus = useCallback(
    (id: string, status: 'applied' | 'dismissed' | 'pending') => {
      setCostRecs((prev) => prev.map((c) => (c.id === id ? { ...c, status } : c)));
      pushToast(
        status === 'applied' ? 'Optimization queued' : status === 'dismissed' ? 'Recommendation dismissed' : 'Recommendation restored',
        status === 'applied' ? 'Projected savings reflected in dashboard metrics.' : undefined,
        status === 'applied' ? 'success' : 'info'
      );
    },
    [pushToast]
  );

  const addReportRecord = useCallback((record: ReportRecord) => {
    setReports((prev) => [record, ...prev]);
  }, []);

  const toggleIntegration = useCallback(
    (id: string, region?: string) => {
      setIntegrations((prev) =>
        prev.map((i) =>
          i.id === id
            ? {
                ...i,
                connected: !i.connected,
                region: region ?? i.region ?? 'us-east-1',
                lastSync: !i.connected ? 'Just now' : undefined,
                resourcesSynced: !i.connected ? (i.id.startsWith('aws') ? 16 : 0) : undefined,
              }
            : i
        )
      );
      pushToast('Integration updated', 'Configuration saved in demo simulation mode.', 'success');
    },
    [pushToast]
  );

  const updateProfile = useCallback(
    (patch: Partial<UserProfile>) => {
      setProfile((prev) => ({ ...prev, ...patch }));
      pushToast('Profile saved', undefined, 'success');
    },
    [pushToast]
  );

  const updateNotifPrefs = useCallback((patch: Partial<NotificationPrefs>) => {
    setNotifPrefs((prev) => ({ ...prev, ...patch }));
  }, []);

  const resetDemoData = useCallback(() => {
    setThreats(INITIAL_THREATS);
    setFindings(INITIAL_FINDINGS);
    setScanHistory(INITIAL_SCAN_HISTORY);
    setAlerts(INITIAL_ALERTS);
    setCostRecs(INITIAL_COST_RECS);
    setReports(INITIAL_REPORTS);
    setIntegrations(INITIAL_INTEGRATIONS);
    setConversations([]);
    localStorage.removeItem(STORAGE_KEY);
    pushToast('Demo workspace reset', 'All simulated telemetry restored to baseline.', 'info');
  }, [pushToast]);

  const buildAiContextSummary = useCallback(() => {
    const activeThreats = filteredThreats.filter((t) => t.status === 'open' || t.status === 'investigating');
    const openFindings = filteredFindings.filter((f) => f.status === 'open' || f.status === 'in_progress');
    const totalMonthlySpend = filteredResources.reduce((sum, r) => sum + r.monthlyCost, 0);
    const potentialSavings = filteredCostRecs
      .filter((c) => c.status === 'pending')
      .reduce((sum, c) => sum + c.estimatedSavings, 0);

    return JSON.stringify(
      {
        environmentScope: env,
        dateRange,
        securityScore,
        dataNotice: 'Simulated demo cloud environment telemetry',
        resourcesSummary: {
          total: filteredResources.length,
          healthy: filteredResources.filter((r) => r.status === 'healthy').length,
          warning: filteredResources.filter((r) => r.status === 'warning').length,
          degraded: filteredResources.filter((r) => r.status === 'degraded').length,
          idle: filteredResources.filter((r) => r.status === 'idle').length,
        },
        activeThreats: activeThreats.map((t) => ({
          id: t.id,
          title: t.title,
          category: t.category,
          severity: t.severity,
          riskScore: t.riskScore,
          resource: t.affectedResourceName,
          status: t.status,
          summary: t.summary,
        })),
        openVulnerabilities: openFindings.map((f) => ({
          id: f.id,
          title: f.title,
          category: f.category,
          severity: f.severity,
          cvss: f.cvss,
          resource: f.resourceName,
          standard: f.standardRef,
        })),
        costSummary: {
          currentMonthlySpendUSD: totalMonthlySpend,
          projectedEndOfMonthUSD: 29420,
          monthlyBudgetUSD: 28000,
          pendingOptimizationSavingsUSD: potentialSavings,
          recommendations: filteredCostRecs
            .filter((c) => c.status === 'pending')
            .map((c) => ({
              resource: c.resourceName,
              currentMonthlyCost: c.currentMonthlyCost,
              estimatedSavings: c.estimatedSavings,
              suggestion: c.suggestion,
            })),
        },
      },
      null,
      2
    );
  }, [env, dateRange, securityScore, filteredResources, filteredThreats, filteredFindings, filteredCostRecs]);

  const value: CloudContextValue = {
    activePage,
    setActivePage,
    env,
    setEnv,
    dateRange,
    setDateRange,
    globalSearch,
    setGlobalSearch,
    theme,
    toggleTheme,
    setTheme,
    isRefreshing,
    triggerRefresh,
    resources,
    filteredResources,
    threats,
    filteredThreats,
    findings,
    filteredFindings,
    scanHistory,
    alerts,
    filteredAlerts,
    costRecs,
    filteredCostRecs,
    reports,
    integrations,
    conversations,
    setConversations,
    securityScore,
    selectedModel,
    setSelectedModel,
    geminiStatus,
    profile,
    updateProfile,
    notifPrefs,
    updateNotifPrefs,
    updateThreatStatus,
    updateFindingStatus,
    addScanRun,
    updateAlertStatus,
    markAllAlertsRead,
    updateCostRecStatus,
    addReportRecord,
    toggleIntegration,
    resetDemoData,
    toasts,
    pushToast,
    dismissToast,
    buildAiContextSummary,
    selectedThreatId,
    setSelectedThreatId,
  };

  return <CloudContext.Provider value={value}>{children}</CloudContext.Provider>;
};

export function useCloud() {
  const ctx = useContext(CloudContext);
  if (!ctx) throw new Error('useCloud must be used inside CloudProvider');
  return ctx;
}
