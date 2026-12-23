/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { CloudProvider, useCloud } from './context/CloudContext';
import { AppShell } from './components/layout/AppShell';
import { CloudSentinelLogo } from './components/CloudSentinelLogo';
import { DashboardPage } from './pages/DashboardPage';
import { InfrastructurePage } from './pages/InfrastructurePage';
import { ResourceMonitoringPage } from './pages/ResourceMonitoringPage';
import { ThreatDetectionPage } from './pages/ThreatDetectionPage';
import { SecurityScannerPage } from './pages/SecurityScannerPage';
import { VulnerabilitiesPage } from './pages/VulnerabilitiesPage';
import { AlertsPage } from './pages/AlertsPage';
import { AiAssistantPage } from './pages/AiAssistantPage';
import { CostOptimizationPage } from './pages/CostOptimizationPage';
import { AnalyticsReportsPage } from './pages/AnalyticsReportsPage';
import { IntegrationsPage } from './pages/IntegrationsPage';
import { SettingsPage } from './pages/SettingsPage';

const PageRouter: React.FC = () => {
  const { activePage } = useCloud();

  switch (activePage) {
    case 'dashboard':
      return <DashboardPage />;
    case 'infrastructure':
      return <InfrastructurePage />;
    case 'monitoring':
      return <ResourceMonitoringPage />;
    case 'threats':
      return <ThreatDetectionPage />;
    case 'scanner':
      return <SecurityScannerPage />;
    case 'vulnerabilities':
      return <VulnerabilitiesPage />;
    case 'alerts':
      return <AlertsPage />;
    case 'assistant':
      return <AiAssistantPage />;
    case 'cost':
      return <CostOptimizationPage />;
    case 'analytics':
      return <AnalyticsReportsPage />;
    case 'integrations':
      return <IntegrationsPage />;
    case 'settings':
      return <SettingsPage />;
    default:
      return <DashboardPage />;
  }
};

const BootSplash: React.FC<{ onDone: () => void }> = ({ onDone }) => {
  useEffect(() => {
    const t = window.setTimeout(onDone, 480);
    return () => window.clearTimeout(t);
  }, [onDone]);

  return (
    <div className="fixed inset-0 z-[100] bg-[#080D18] flex flex-col items-center justify-center gap-4">
      <CloudSentinelLogo size="lg" compact loading />
      <div className="text-center">
        <p className="font-[var(--font-display)] text-lg font-semibold tracking-tight text-[#F4F7FC]">
          CloudSentinel <span className="text-[#398BFF]">AI</span>
        </p>
        <p className="mt-1 text-xs text-[#9BAAC0]">
          See Threats. Predict Risks. Secure the Cloud.
        </p>
      </div>
    </div>
  );
};

class AppErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#080D18] text-[#F4F7FC] flex flex-col items-center justify-center p-6 text-center">
          <CloudSentinelLogo size="lg" compact />
          <h1 className="mt-4 text-lg font-semibold">Something went wrong</h1>
          <p className="mt-1.5 text-sm text-[#9BAAC0]">
            Reload the workspace to restore CloudSentinel AI.
          </p>
          <button
            onClick={() => window.location.reload()}
            className="mt-5 px-4 py-2 rounded-lg bg-[#398BFF] text-white text-xs font-medium"
          >
            Reload Workspace
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  const [booting, setBooting] = useState(true);

  return (
    <AppErrorBoundary>
      <CloudProvider>
        {booting ? (
          <BootSplash onDone={() => setBooting(false)} />
        ) : (
          <AppShell>
            <PageRouter />
          </AppShell>
        )}
      </CloudProvider>
    </AppErrorBoundary>
  );
}
