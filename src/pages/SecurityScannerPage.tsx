import React, { useMemo, useState } from 'react';
import {
  Play,
  ScanSearch,
  Copy,
  Check,
  ShieldCheck,
  AlertOctagon,
  AlertTriangle,
  Info,
  X,
} from 'lucide-react';
import { useCloud } from '../context/CloudContext';
import type { Severity, ScannerFinding } from '../types/cloud';
import { SeverityLabel, StatusLabel, EmptyState } from '../components/ui/Primitives';

const SCAN_STAGES = [
  'Discovering cloud resources & metadata',
  'Evaluating IAM policies & storage ACLs',
  'Inspecting network ingress & TLS baselines',
  'Correlating CIS benchmark controls',
];

export const SecurityScannerPage: React.FC = () => {
  const {
    filteredResources,
    filteredFindings,
    scanHistory,
    addScanRun,
    updateFindingStatus,
    env,
    pushToast,
  } = useCloud();

  const [scanning, setScanning] = useState(false);
  const [scanProgress, setScanProgress] = useState(0);
  const [stageIndex, setStageIndex] = useState(0);
  const [severityFilter, setSeverityFilter] = useState<'all' | Severity>('all');
  const [selectedFinding, setSelectedFinding] = useState<ScannerFinding | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const stats = useMemo(
    () => ({
      scanned: filteredResources.length,
      critical: filteredFindings.filter((f) => f.severity === 'critical' && f.status !== 'remediated').length,
      high: filteredFindings.filter((f) => f.severity === 'high' && f.status !== 'remediated').length,
      medium: filteredFindings.filter((f) => f.severity === 'medium' && f.status !== 'remediated').length,
      passed: 138 + filteredFindings.filter((f) => f.status === 'remediated').length,
    }),
    [filteredResources, filteredFindings]
  );

  const visibleFindings = useMemo(
    () =>
      severityFilter === 'all'
        ? filteredFindings
        : filteredFindings.filter((f) => f.severity === severityFilter),
    [filteredFindings, severityFilter]
  );

  const startScan = () => {
    if (scanning) return;
    setScanning(true);
    setScanProgress(6);
    setStageIndex(0);

    let progress = 6;
    const timer = window.setInterval(() => {
      progress += Math.floor(11 + Math.random() * 14);
      if (progress >= 100) {
        window.clearInterval(timer);
        setScanProgress(100);
        setStageIndex(SCAN_STAGES.length - 1);
        window.setTimeout(() => {
          setScanning(false);
          const now = new Date();
          addScanRun({
            id: `SCAN-${now.getFullYear()}-${String(now.getHours()).padStart(2, '0')}${String(now.getMinutes()).padStart(2, '0')}`,
            startedAt: now.toISOString().slice(0, 16).replace('T', ' ') + ' UTC',
            env,
            resourcesScanned: filteredResources.length,
            criticalCount: stats.critical,
            highCount: stats.high,
            mediumCount: stats.medium,
            passedChecks: stats.passed,
            durationSec: 4,
            status: 'completed',
          });
          pushToast('Security scan completed', `Audited ${filteredResources.length} demo cloud resources.`, 'success');
        }, 350);
      } else {
        setScanProgress(progress);
        setStageIndex(Math.min(SCAN_STAGES.length - 1, Math.floor((progress / 100) * SCAN_STAGES.length)));
      }
    }, 340);
  };

  const copySnippet = (id: string, snippet: string) => {
    navigator.clipboard?.writeText(snippet).catch(() => {});
    setCopiedId(id);
    pushToast('Remediation snippet copied', undefined, 'info');
    window.setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-[26px] font-semibold tracking-tight text-primary">
            AI Security Scanner
          </h1>
          <p className="mt-1 text-sm text-secondary">
            Automated misconfiguration checks against CIS AWS benchmarks (demo scan simulation).
          </p>
        </div>

        <button
          onClick={startScan}
          disabled={scanning}
          className="h-10 px-4 rounded-lg bg-[#398BFF] hover:bg-[#2F7CEB] disabled:opacity-60 text-white text-xs font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0 self-start sm:self-auto transition-colors"
        >
          <Play className="w-3.5 h-3.5 fill-current" />
          {scanning ? 'Scanning...' : 'Start Scan'}
        </button>
      </div>

      {/* Animated Scan Progress Banner */}
      {scanning && (
        <section className="surface-card rounded-xl p-5">
          <div className="flex items-center justify-between gap-3 mb-3">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg surface-elevated flex items-center justify-center text-[#28D9E8]">
                <ScanSearch className="w-4 h-4 animate-pulse" />
              </div>
              <div>
                <p className="text-sm font-semibold text-primary">{SCAN_STAGES[stageIndex]}</p>
                <p className="text-xs text-secondary">Evaluating {filteredResources.length} cloud assets in {env}</p>
              </div>
            </div>
            <span className="font-mono text-sm font-semibold text-[#28D9E8] tabular-nums">
              {scanProgress}%
            </span>
          </div>
          <div className="h-2 rounded-full bg-black/10 dark:bg-white/[0.08] overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#398BFF] via-[#28D9E8] to-[#9275FF] transition-all duration-300"
              style={{ width: `${scanProgress}%` }}
            />
          </div>
        </section>
      )}

      {/* Scanning Statistics */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-4">
        {[
          { label: 'Resources Scanned', value: stats.scanned, color: '#398BFF', Icon: ScanSearch },
          { label: 'Critical Findings', value: stats.critical, color: '#FF5C70', Icon: AlertOctagon },
          { label: 'High-Risk Findings', value: stats.high, color: '#FFB84D', Icon: AlertTriangle },
          { label: 'Medium-Risk', value: stats.medium, color: '#28D9E8', Icon: Info },
          { label: 'Passed Checks', value: stats.passed, color: '#32D69A', Icon: ShieldCheck },
        ].map(({ label, value, color, Icon }) => (
          <div key={label} className="surface-card rounded-xl p-4 flex flex-col justify-between gap-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs text-secondary truncate">{label}</span>
              <Icon className="w-4 h-4 shrink-0" style={{ color }} />
            </div>
            <p className="font-[var(--font-display)] text-2xl font-semibold text-primary tabular-nums">
              {value}
            </p>
          </div>
        ))}
      </div>

      {/* Findings Filter + List */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center p-1 rounded-lg surface-elevated">
          {(['all', 'critical', 'high', 'medium', 'low'] as const).map((sev) => (
            <button
              key={sev}
              onClick={() => setSeverityFilter(sev)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium capitalize transition-colors whitespace-nowrap ${
                severityFilter === sev ? 'bg-[#398BFF] text-white' : 'text-secondary hover:text-primary'
              }`}
            >
              {sev}
            </button>
          ))}
        </div>
        <span className="text-xs text-muted tabular-nums">
          {visibleFindings.length} finding{visibleFindings.length === 1 ? '' : 's'}
        </span>
      </div>

      <section className="surface-card rounded-xl divide-y divide-[var(--cs-border)] overflow-hidden">
        {visibleFindings.length === 0 ? (
          <EmptyState
            icon={ShieldCheck}
            title="No findings for selected severity"
            description="Switch to All severities or run a new scan to inspect compliance status."
            actionLabel="Show all findings"
            onAction={() => setSeverityFilter('all')}
          />
        ) : (
          visibleFindings.map((f) => (
            <div
              key={f.id}
              onClick={() => setSelectedFinding(f)}
              className="p-5 hover:bg-black/[0.02] dark:hover:bg-white/[0.02] cursor-pointer transition-colors flex flex-col lg:flex-row lg:items-center justify-between gap-4"
            >
              <div className="space-y-1.5 min-w-0">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <SeverityLabel severity={f.severity} />
                  <span className="text-muted">·</span>
                  <span className="font-mono text-muted">{f.id}</span>
                  <span className="text-muted">·</span>
                  <span className="text-secondary">{f.category}</span>
                  <span className="text-muted">·</span>
                  <span className="font-mono text-muted">{f.standardRef}</span>
                </div>
                <h3 className="text-sm font-semibold text-primary">{f.title}</h3>
                <p className="text-xs text-secondary line-clamp-2 max-w-3xl">{f.riskExplanation}</p>
              </div>

              <div className="flex items-center gap-4 shrink-0">
                <div className="text-right">
                  <p className="font-mono text-xs text-primary">{f.resourceName}</p>
                  <p className="mt-0.5"><StatusLabel status={f.status} /></p>
                </div>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedFinding(f);
                  }}
                  className="px-3 py-1.5 rounded-lg surface-elevated text-xs font-medium text-primary hover:opacity-90 whitespace-nowrap"
                >
                  Remediate
                </button>
              </div>
            </div>
          ))
        )}
      </section>

      {/* Scan History */}
      <section className="surface-card rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-subtle">
          <h2 className="text-[15px] font-semibold text-primary">Scan History</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left min-w-[680px]">
            <thead>
              <tr className="border-b border-subtle text-[11.5px] text-muted">
                <th className="py-3 pl-6 pr-3">Scan ID</th>
                <th className="py-3 px-3">Timestamp</th>
                <th className="py-3 px-3">Scope</th>
                <th className="py-3 px-3 text-right">Resources</th>
                <th className="py-3 px-3 text-right">Critical / High</th>
                <th className="py-3 px-3 text-right">Passed</th>
                <th className="py-3 pl-3 pr-6 text-right">Duration</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--cs-border)] text-xs">
              {scanHistory.map((run) => (
                <tr key={run.id} className="hover:bg-black/[0.02] dark:hover:bg-white/[0.02]">
                  <td className="py-3 pl-6 pr-3 font-mono font-medium text-primary">{run.id}</td>
                  <td className="py-3 px-3 font-mono text-secondary tabular-nums">{run.startedAt}</td>
                  <td className="py-3 px-3 capitalize text-secondary">{run.env}</td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums text-primary">{run.resourcesScanned}</td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums">
                    <span className="text-[#FF5C70]">{run.criticalCount}</span>
                    <span className="text-muted"> / </span>
                    <span className="text-[#FFB84D]">{run.highCount}</span>
                  </td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums text-[#32D69A]">{run.passedChecks}</td>
                  <td className="py-3 pl-3 pr-6 text-right font-mono tabular-nums text-secondary">{run.durationSec}s</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Remediation Detail Drawer */}
      {selectedFinding && (
        <div
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-[1px] flex justify-end"
          onClick={() => setSelectedFinding(null)}
        >
          <aside
            className="w-full max-w-xl h-full surface-panel border-l border-subtle p-6 overflow-y-auto animate-drawer-in space-y-5"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 text-xs">
                  <SeverityLabel severity={selectedFinding.severity} />
                  <span>·</span>
                  <span className="font-mono text-muted">{selectedFinding.id} · CVSS {selectedFinding.cvss}</span>
                </div>
                <h2 className="mt-2 text-lg font-semibold text-primary leading-snug">
                  {selectedFinding.title}
                </h2>
                <p className="mt-1 text-xs font-mono text-secondary">
                  {selectedFinding.resourceName} · {selectedFinding.standardRef}
                </p>
              </div>
              <button
                onClick={() => setSelectedFinding(null)}
                className="p-1.5 rounded-lg surface-elevated text-muted hover:text-primary"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-4 text-xs">
              <div>
                <h3 className="font-semibold text-primary mb-1">Risk Explanation</h3>
                <p className="text-secondary leading-relaxed">{selectedFinding.riskExplanation}</p>
              </div>
              <div>
                <h3 className="font-semibold text-primary mb-1">Business Impact</h3>
                <p className="text-secondary leading-relaxed">{selectedFinding.businessImpact}</p>
              </div>
              <div>
                <h3 className="font-semibold text-primary mb-2">Remediation Steps</h3>
                <ol className="list-decimal list-inside space-y-1.5 text-secondary leading-relaxed">
                  {selectedFinding.remediationSteps.map((step, idx) => (
                    <li key={idx}>{step}</li>
                  ))}
                </ol>
              </div>
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <h3 className="font-semibold text-primary">CLI / Policy Fix</h3>
                  <button
                    onClick={() => copySnippet(selectedFinding.id, selectedFinding.remediationSnippet)}
                    className="inline-flex items-center gap-1 text-[#398BFF] font-medium hover:underline"
                  >
                    {copiedId === selectedFinding.id ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    {copiedId === selectedFinding.id ? 'Copied' : 'Copy'}
                  </button>
                </div>
                <pre className="p-3.5 rounded-lg bg-[#080D18] text-[#F4F7FC] border border-subtle font-mono text-[11px] overflow-x-auto leading-relaxed">
                  {selectedFinding.remediationSnippet}
                </pre>
              </div>
            </div>

            <div className="pt-4 border-t border-subtle flex flex-wrap gap-2">
              <button
                onClick={() => {
                  updateFindingStatus(selectedFinding.id, 'remediated');
                  setSelectedFinding({ ...selectedFinding, status: 'remediated' });
                }}
                className="px-4 py-2 rounded-lg bg-[#32D69A] text-[#080D18] text-xs font-semibold hover:opacity-90"
              >
                Mark as Remediated
              </button>
              <button
                onClick={() => {
                  updateFindingStatus(selectedFinding.id, 'in_progress');
                  setSelectedFinding({ ...selectedFinding, status: 'in_progress' });
                }}
                className="px-4 py-2 rounded-lg surface-elevated text-primary text-xs font-medium"
              >
                Set In Progress
              </button>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
};
