import React, { useState, useRef, useEffect } from 'react';
import {
  LayoutDashboard,
  Server,
  Activity,
  ShieldAlert,
  ScanSearch,
  Bug,
  Bell,
  Sparkles,
  CircleDollarSign,
  BarChart3,
  PlugZap,
  Settings,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Sun,
  Moon,
  ChevronRight,
  ChevronDown,
  Menu,
  X,
  HelpCircle,
  Cloud,
  Check,
  LogOut,
  User,
} from 'lucide-react';
import type { NavPageId, CloudEnv } from '../../types/cloud';
import { useCloud } from '../../context/CloudContext';
import { CloudSentinelLogo } from '../CloudSentinelLogo';
import { USER_AVATAR_URL } from '../../data/cloudData';
import { SeverityLabel, ToastStack } from '../ui/Primitives';

interface NavGroup {
  label: string;
  items: { id: NavPageId; label: string; icon: React.FC<{ className?: string }> }[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    label: 'Overview',
    items: [{ id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard }],
  },
  {
    label: 'Cloud Management',
    items: [
      { id: 'infrastructure', label: 'Infrastructure', icon: Server },
      { id: 'monitoring', label: 'Resource Monitoring', icon: Activity },
    ],
  },
  {
    label: 'Security Center',
    items: [
      { id: 'threats', label: 'Threat Detection', icon: ShieldAlert },
      { id: 'scanner', label: 'Security Scanner', icon: ScanSearch },
      { id: 'vulnerabilities', label: 'Vulnerabilities', icon: Bug },
      { id: 'alerts', label: 'Alerts', icon: Bell },
    ],
  },
  {
    label: 'Intelligence',
    items: [
      { id: 'assistant', label: 'AI Assistant', icon: Sparkles },
      { id: 'cost', label: 'Cost Optimization', icon: CircleDollarSign },
      { id: 'analytics', label: 'Analytics & Reports', icon: BarChart3 },
    ],
  },
  {
    label: 'System',
    items: [
      { id: 'integrations', label: 'Integrations', icon: PlugZap },
      { id: 'settings', label: 'Settings', icon: Settings },
    ],
  },
];

const PAGE_META: Record<NavPageId, { group: string; title: string }> = {
  dashboard: { group: 'Overview', title: 'Security Overview' },
  infrastructure: { group: 'Cloud Management', title: 'Infrastructure' },
  monitoring: { group: 'Cloud Management', title: 'Resource Monitoring' },
  threats: { group: 'Security Center', title: 'Threat Detection' },
  scanner: { group: 'Security Center', title: 'Security Scanner' },
  vulnerabilities: { group: 'Security Center', title: 'Vulnerabilities' },
  alerts: { group: 'Security Center', title: 'Alerts' },
  assistant: { group: 'Intelligence', title: 'AI Assistant' },
  cost: { group: 'Intelligence', title: 'Cost Optimization' },
  analytics: { group: 'Intelligence', title: 'Analytics & Reports' },
  integrations: { group: 'System', title: 'Integrations' },
  settings: { group: 'System', title: 'Settings' },
};

const ENV_LABELS: Record<CloudEnv, string> = {
  all: 'All Environments',
  production: 'Production',
  staging: 'Staging',
};

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    activePage,
    setActivePage,
    env,
    setEnv,
    theme,
    toggleTheme,
    filteredAlerts,
    markAllAlertsRead,
    resources,
    threats,
    findings,
    setSelectedThreatId,
    profile,
    toasts,
    dismissToast,
    pushToast,
  } = useCloud();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);

  const notifRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const activeAlertCount = filteredAlerts.filter((a) => a.status === 'active').length;
  const openThreatCount = threats.filter((t) => t.status === 'open' || t.status === 'investigating').length;
  const currentMeta = PAGE_META[activePage];

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) setNotifOpen(false);
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) setProfileOpen(false);
    };
    const handleKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      } else if (e.key === 'Escape') {
        setSearchOpen(false);
        setNotifOpen(false);
        setProfileOpen(false);
        setHelpOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, []);

  useEffect(() => {
    if (searchOpen) {
      window.setTimeout(() => searchInputRef.current?.focus(), 40);
    } else {
      setSearchQuery('');
    }
  }, [searchOpen]);

  const navigate = (id: NavPageId) => {
    setActivePage(id);
    setMobileOpen(false);
    setSearchOpen(false);
    setProfileOpen(false);
    setNotifOpen(false);
  };

  // Search results
  const q = searchQuery.trim().toLowerCase();
  const matchedResources = q
    ? resources.filter(
        (r) =>
          r.name.toLowerCase().includes(q) ||
          r.id.toLowerCase().includes(q) ||
          r.type.toLowerCase().includes(q) ||
          r.region.toLowerCase().includes(q)
      ).slice(0, 4)
    : [];
  const matchedThreats = q
    ? threats.filter(
        (t) =>
          t.title.toLowerCase().includes(q) ||
          t.id.toLowerCase().includes(q) ||
          t.category.toLowerCase().includes(q)
      ).slice(0, 4)
    : [];
  const matchedFindings = q
    ? findings.filter(
        (f) =>
          f.title.toLowerCase().includes(q) ||
          f.id.toLowerCase().includes(q) ||
          f.category.toLowerCase().includes(q)
      ).slice(0, 3)
    : [];
  const matchedPages = q
    ? Object.entries(PAGE_META).filter(([, m]) => m.title.toLowerCase().includes(q))
    : Object.entries(PAGE_META).slice(0, 5);

  const renderSidebarContent = (isMobile: boolean) => {
    const isNarrow = collapsed && !isMobile;

    return (
      <div className="flex flex-col h-full">
        {/* Brand Row */}
        <div
          className={`h-16 flex items-center border-b border-subtle shrink-0 ${
            isNarrow ? 'justify-center px-2' : 'justify-between px-4'
          }`}
        >
          <button
            onClick={() => navigate('dashboard')}
            className="min-w-0 flex items-center text-left focus-visible:outline-2"
            title="CloudSentinel AI"
          >
            <CloudSentinelLogo compact={isNarrow} size="md" />
          </button>
          {isMobile && (
            <button
              onClick={() => setMobileOpen(false)}
              className="p-2 rounded-lg text-secondary hover:text-primary hover:bg-black/5 dark:hover:bg-white/5"
              aria-label="Close navigation menu"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Navigation Groups */}
        <nav className="flex-1 overflow-y-auto py-4 px-2.5 space-y-5" aria-label="Main navigation">
          {NAV_GROUPS.map((group) => (
            <div key={group.label}>
              {!isNarrow && (
                <p className="px-2.5 mb-1.5 text-[11px] font-medium tracking-wide text-muted">
                  {group.label}
                </p>
              )}
              <div className="space-y-0.5">
                {group.items.map((item) => {
                  const active = activePage === item.id;
                  const Icon = item.icon;
                  const badgeCount =
                    item.id === 'alerts' && activeAlertCount > 0
                      ? activeAlertCount
                      : item.id === 'threats' && openThreatCount > 0
                        ? openThreatCount
                        : null;

                  return (
                    <button
                      key={item.id}
                      onClick={() => navigate(item.id)}
                      title={isNarrow ? item.label : undefined}
                      className={`group relative w-full flex items-center rounded-lg text-[13px] font-medium transition-colors whitespace-nowrap ${
                        isNarrow ? 'justify-center h-10 px-0' : 'justify-between px-2.5 h-9'
                      } ${
                        active
                          ? 'bg-[#398BFF]/12 text-[#398BFF]'
                          : 'text-secondary hover:text-primary hover:bg-black/[0.04] dark:hover:bg-white/[0.04]'
                      }`}
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <Icon className="w-[17px] h-[17px] shrink-0" />
                        {!isNarrow && <span className="truncate">{item.label}</span>}
                      </span>
                      {!isNarrow && badgeCount !== null && (
                        <span
                          className={`text-[11px] font-mono tabular-nums ${
                            active ? 'text-[#398BFF]' : 'text-muted'
                          }`}
                        >
                          {badgeCount}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        {/* Bottom Sidebar Footer */}
        <div className="border-t border-subtle p-3 space-y-2.5 shrink-0">
          {!isNarrow && (
            <div className="px-2 py-2 rounded-lg surface-elevated">
              <div className="flex items-center gap-2 text-xs font-medium text-primary">
                <Cloud className="w-3.5 h-3.5 text-[#28D9E8] shrink-0" />
                <span className="truncate">Demo Telemetry Mode</span>
              </div>
              <p className="mt-0.5 text-[11px] text-muted truncate">Simulated AWS · 3 regions</p>
            </div>
          )}

          <button
            onClick={() => setHelpOpen(true)}
            title={isNarrow ? 'Help & documentation' : undefined}
            className={`w-full flex items-center rounded-lg text-xs font-medium text-secondary hover:text-primary hover:bg-black/[0.04] dark:hover:bg-white/[0.04] transition-colors h-8 ${
              isNarrow ? 'justify-center px-0' : 'gap-2.5 px-2.5'
            }`}
          >
            <HelpCircle className="w-4 h-4 shrink-0" />
            {!isNarrow && <span className="truncate">Help & Support</span>}
          </button>

          <button
            onClick={() => navigate('settings')}
            title={isNarrow ? profile.name : undefined}
            className={`w-full flex items-center rounded-lg hover:bg-black/[0.04] dark:hover:bg-white/[0.04] transition-colors p-1.5 ${
              isNarrow ? 'justify-center' : 'gap-2.5'
            }`}
          >
            <img
              src={USER_AVATAR_URL}
              alt={profile.name}
              referrerPolicy="no-referrer"
              className="w-8 h-8 rounded-full object-cover shrink-0 border border-subtle"
            />
            {!isNarrow && (
              <div className="min-w-0 flex-1 text-left">
                <p className="text-xs font-semibold text-primary truncate">{profile.name}</p>
                <p className="text-[11px] text-muted truncate">{profile.plan}</p>
              </div>
            )}
          </button>

          {!isMobile && (
            <button
              onClick={() => setCollapsed((prev) => !prev)}
              className={`w-full flex items-center rounded-lg text-xs font-medium text-muted hover:text-primary hover:bg-black/[0.04] dark:hover:bg-white/[0.04] transition-colors h-8 ${
                isNarrow ? 'justify-center px-0' : 'gap-2 px-2.5'
              }`}
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            >
              {collapsed ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
              {!isNarrow && <span>Collapse</span>}
            </button>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen flex bg-[var(--cs-bg)] text-primary">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:flex flex-col sticky top-0 h-screen surface-panel border-r border-subtle shrink-0 transition-[width] duration-200 ease-out z-30 ${
          collapsed ? 'w-[68px]' : 'w-[252px]'
        }`}
      >
        {renderSidebarContent(false)}
      </aside>

      {/* Mobile Drawer Sidebar */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-[2px]"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative w-[272px] max-w-[85vw] h-full surface-panel border-r border-subtle shadow-2xl animate-drawer-in">
            {renderSidebarContent(true)}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="sticky top-0 z-20 h-16 surface-panel border-b border-subtle flex items-center justify-between gap-4 px-4 sm:px-6 lg:px-8 shrink-0">
          {/* Left: Mobile Trigger + Breadcrumb */}
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 -ml-2 rounded-lg text-secondary hover:text-primary hover:bg-black/5 dark:hover:bg-white/5 shrink-0"
              aria-label="Open navigation menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-1.5 text-sm min-w-0">
              <span className="hidden sm:inline text-muted truncate">{currentMeta.group}</span>
              <ChevronRight className="hidden sm:inline w-3.5 h-3.5 text-muted shrink-0" />
              <span className="font-medium text-primary truncate">{currentMeta.title}</span>
            </div>
          </div>

          {/* Right Controls */}
          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            {/* Global Search Trigger */}
            <button
              onClick={() => setSearchOpen(true)}
              className="h-9 flex items-center gap-2 px-3 rounded-lg surface-elevated text-secondary hover:text-primary transition-colors whitespace-nowrap shrink-0"
              aria-label="Search platform"
            >
              <Search className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden md:inline text-xs">Search resources, threats...</span>
              <kbd className="hidden xl:inline text-[10px] font-mono text-muted ml-2 px-1.5 py-0.5 rounded border border-subtle">
                ⌘K
              </kbd>
            </button>

            {/* Environment Selector */}
            <div className="relative hidden sm:block">
              <select
                value={env}
                onChange={(e) => setEnv(e.target.value as CloudEnv)}
                aria-label="Cloud environment"
                className="h-9 appearance-none pl-3 pr-8 rounded-lg surface-elevated text-xs font-medium text-primary cursor-pointer whitespace-nowrap"
              >
                <option value="all">{ENV_LABELS.all}</option>
                <option value="production">{ENV_LABELS.production}</option>
                <option value="staging">{ENV_LABELS.staging}</option>
              </select>
              <ChevronDown className="w-3.5 h-3.5 text-muted pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2" />
            </div>

            {/* Notification Bell */}
            <div ref={notifRef} className="relative">
              <button
                onClick={() => {
                  setNotifOpen((prev) => !prev);
                  setProfileOpen(false);
                }}
                className="relative h-9 w-9 rounded-lg flex items-center justify-center surface-elevated text-secondary hover:text-primary transition-colors"
                aria-label="Notifications"
              >
                <Bell className="w-4 h-4" />
                {activeAlertCount > 0 && (
                  <span className="absolute top-1.5 right-1.5 min-w-[14px] h-[14px] px-1 rounded-full bg-[#FF5C70] text-white text-[9.5px] font-mono font-semibold flex items-center justify-center tabular-nums">
                    {activeAlertCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-[340px] max-w-[calc(100vw-2rem)] surface-card rounded-xl shadow-2xl overflow-hidden animate-modal-in z-40">
                  <div className="px-4 py-3 border-b border-subtle flex items-center justify-between">
                    <span className="text-xs font-semibold text-primary">Notifications</span>
                    <button
                      onClick={markAllAlertsRead}
                      className="text-[11.5px] font-medium text-[#398BFF] hover:underline whitespace-nowrap"
                    >
                      Mark all read
                    </button>
                  </div>
                  <div className="max-h-[320px] overflow-y-auto divide-y divide-[var(--cs-border)]">
                    {filteredAlerts.slice(0, 5).map((alert) => (
                      <button
                        key={alert.id}
                        onClick={() => navigate('alerts')}
                        className="w-full text-left px-4 py-3 hover:bg-black/[0.03] dark:hover:bg-white/[0.03] transition-colors"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <SeverityLabel severity={alert.severity} />
                          <span className="text-[11px] font-mono text-muted tabular-nums">
                            {alert.relativeTime}
                          </span>
                        </div>
                        <p className="mt-1 text-xs font-medium text-primary leading-snug">
                          {alert.title}
                        </p>
                        <p className="mt-0.5 text-[11px] text-secondary truncate">
                          {alert.resourceName} · {alert.source}
                        </p>
                      </button>
                    ))}
                  </div>
                  <div className="px-4 py-2.5 border-t border-subtle text-center">
                    <button
                      onClick={() => navigate('alerts')}
                      className="text-xs font-medium text-[#398BFF] hover:underline"
                    >
                      View all alerts
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Theme Toggle */}
            <button
              onClick={toggleTheme}
              className="h-9 w-9 rounded-lg flex items-center justify-center surface-elevated text-secondary hover:text-primary transition-colors"
              aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
              title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            {/* User Menu */}
            <div ref={profileRef} className="relative">
              <button
                onClick={() => {
                  setProfileOpen((prev) => !prev);
                  setNotifOpen(false);
                }}
                className="flex items-center gap-2 pl-1 pr-2 h-9 rounded-lg hover:bg-black/[0.04] dark:hover:bg-white/[0.04] transition-colors shrink-0"
                aria-label="User menu"
              >
                <img
                  src={USER_AVATAR_URL}
                  alt={profile.name}
                  referrerPolicy="no-referrer"
                  className="w-7 h-7 rounded-full object-cover border border-subtle"
                />
                <ChevronDown className="hidden sm:block w-3.5 h-3.5 text-muted" />
              </button>

              {profileOpen && (
                <div className="absolute right-0 mt-2 w-60 surface-card rounded-xl shadow-2xl overflow-hidden animate-modal-in z-40">
                  <div className="px-4 py-3 border-b border-subtle">
                    <p className="text-xs font-semibold text-primary truncate">{profile.name}</p>
                    <p className="text-[11px] text-secondary truncate">{profile.email}</p>
                    <p className="mt-1 text-[11px] text-muted">{profile.role}</p>
                  </div>
                  <div className="p-1.5 space-y-0.5">
                    <button
                      onClick={() => navigate('settings')}
                      className="w-full flex items-center gap-2.5 px-2.5 py-2 text-xs text-secondary hover:text-primary hover:bg-black/[0.04] dark:hover:bg-white/[0.04] rounded-lg"
                    >
                      <User className="w-3.5 h-3.5" />
                      Profile & Settings
                    </button>
                    <button
                      onClick={() => navigate('integrations')}
                      className="w-full flex items-center gap-2.5 px-2.5 py-2 text-xs text-secondary hover:text-primary hover:bg-black/[0.04] dark:hover:bg-white/[0.04] rounded-lg"
                    >
                      <PlugZap className="w-3.5 h-3.5" />
                      Cloud Integrations
                    </button>
                    <button
                      onClick={() => {
                        setProfileOpen(false);
                        pushToast('Demo session active', 'Sign-out is disabled in local demo mode.', 'info');
                      }}
                      className="w-full flex items-center gap-2.5 px-2.5 py-2 text-xs text-[#FF5C70] hover:bg-[#FF5C70]/10 rounded-lg"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      Sign out
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Scrollable View Body */}
        <main className="flex-1 w-full max-w-[1480px] mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div key={activePage} className="animate-page-enter">
            {children}
          </div>
        </main>
      </div>

      {/* Global Search Command Modal */}
      {searchOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-[2px] flex items-start justify-center pt-[12vh] px-4"
          onClick={() => setSearchOpen(false)}
        >
          <div
            className="surface-card animate-modal-in w-full max-w-xl rounded-xl overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label="Global Search"
          >
            <div className="flex items-center gap-3 px-4 py-3.5 border-b border-subtle">
              <Search className="w-4 h-4 text-muted shrink-0" />
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Jump to pages, cloud resources, threats, or vulnerabilities..."
                className="flex-1 bg-transparent text-sm text-primary placeholder:text-muted focus:outline-none"
              />
              <button
                onClick={() => setSearchOpen(false)}
                className="text-[11px] font-mono text-muted px-1.5 py-0.5 rounded border border-subtle hover:text-primary"
              >
                ESC
              </button>
            </div>

            <div className="max-h-[400px] overflow-y-auto p-2 space-y-3">
              {matchedPages.length > 0 && (
                <div>
                  <p className="px-2.5 py-1 text-[11px] font-medium text-muted">Navigation</p>
                  {matchedPages.map(([id, meta]) => (
                    <button
                      key={id}
                      onClick={() => navigate(id as NavPageId)}
                      className="w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-xs hover:bg-black/[0.04] dark:hover:bg-white/[0.04]"
                    >
                      <span className="font-medium text-primary">{meta.title}</span>
                      <span className="text-muted">{meta.group}</span>
                    </button>
                  ))}
                </div>
              )}

              {matchedResources.length > 0 && (
                <div>
                  <p className="px-2.5 py-1 text-[11px] font-medium text-muted">Cloud Resources</p>
                  {matchedResources.map((r) => (
                    <button
                      key={r.id}
                      onClick={() => navigate('infrastructure')}
                      className="w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-xs hover:bg-black/[0.04] dark:hover:bg-white/[0.04]"
                    >
                      <span className="font-medium text-primary truncate">{r.name}</span>
                      <span className="text-muted font-mono text-[11px] shrink-0">
                        {r.type} · {r.region}
                      </span>
                    </button>
                  ))}
                </div>
              )}

              {matchedThreats.length > 0 && (
                <div>
                  <p className="px-2.5 py-1 text-[11px] font-medium text-muted">Threats</p>
                  {matchedThreats.map((t) => (
                    <button
                      key={t.id}
                      onClick={() => {
                        setSelectedThreatId(t.id);
                        navigate('threats');
                      }}
                      className="w-full flex items-center justify-between gap-3 px-2.5 py-2 rounded-lg text-xs hover:bg-black/[0.04] dark:hover:bg-white/[0.04]"
                    >
                      <span className="font-medium text-primary truncate">{t.title}</span>
                      <SeverityLabel severity={t.severity} />
                    </button>
                  ))}
                </div>
              )}

              {matchedFindings.length > 0 && (
                <div>
                  <p className="px-2.5 py-1 text-[11px] font-medium text-muted">Vulnerabilities</p>
                  {matchedFindings.map((f) => (
                    <button
                      key={f.id}
                      onClick={() => navigate('vulnerabilities')}
                      className="w-full flex items-center justify-between gap-3 px-2.5 py-2 rounded-lg text-xs hover:bg-black/[0.04] dark:hover:bg-white/[0.04]"
                    >
                      <span className="font-medium text-primary truncate">{f.title}</span>
                      <span className="font-mono text-[11px] text-muted shrink-0">{f.id}</span>
                    </button>
                  ))}
                </div>
              )}

              {q &&
                matchedPages.length === 0 &&
                matchedResources.length === 0 &&
                matchedThreats.length === 0 &&
                matchedFindings.length === 0 && (
                  <p className="py-10 text-center text-xs text-muted">
                    No results matching "{searchQuery}".
                  </p>
                )}
            </div>
          </div>
        </div>
      )}

      {/* Help & Support Modal */}
      {helpOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => setHelpOpen(false)}
        >
          <div
            className="surface-card animate-modal-in w-full max-w-md rounded-xl p-6"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
          >
            <div className="flex items-start justify-between">
              <h3 className="text-base font-semibold text-primary">CloudSentinel AI Support</h3>
              <button
                onClick={() => setHelpOpen(false)}
                className="text-muted hover:text-primary p-1 rounded"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="mt-2.5 text-xs text-secondary leading-relaxed">
              This interactive workspace runs on simulated AWS cloud telemetry so you can safely test threat investigations, vulnerability scans, cost recommendations, and reporting exports.
            </p>
            <div className="mt-4 space-y-2 text-xs text-secondary">
              <div className="flex items-center gap-2">
                <Check className="w-3.5 h-3.5 text-[#32D69A] shrink-0" />
                <span>AI Assistant connects live to Gemini through the Express backend.</span>
              </div>
              <div className="flex items-center gap-2">
                <Check className="w-3.5 h-3.5 text-[#32D69A] shrink-0" />
                <span>Press Ctrl/Cmd + K anytime to search resources and threats.</span>
              </div>
              <div className="flex items-center gap-2">
                <Check className="w-3.5 h-3.5 text-[#32D69A] shrink-0" />
                <span>All workflow edits persist locally in your browser.</span>
              </div>
            </div>
            <div className="mt-6 flex justify-end gap-2">
              <button
                onClick={() => {
                  setHelpOpen(false);
                  navigate('assistant');
                }}
                className="px-4 py-2 text-xs font-medium rounded-lg bg-[#398BFF] text-white hover:bg-[#2F7CEB]"
              >
                Ask AI Assistant
              </button>
              <button
                onClick={() => setHelpOpen(false)}
                className="px-4 py-2 text-xs font-medium rounded-lg surface-elevated text-primary"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      <ToastStack toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
};
