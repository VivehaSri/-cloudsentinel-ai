import React, { useMemo, useState, useEffect } from 'react';
import {
  Search,
  ShieldAlert,
  AlertOctagon,
  AlertTriangle,
  CheckCircle2,
  X,
  ArrowUpRight,
  Clock,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { useCloud } from '../context/CloudContext';
import type { Severity, ThreatStatus, ThreatEvent } from '../types/cloud';
import { THREAT_TIMELINE_BY_RANGE } from '../data/cloudData';
import { SeverityLabel, StatusLabel, EmptyState } from '../components/ui/Primitives';

export const ThreatDetectionPage: React.FC = () => {
  const {
    filteredThreats,
    updateThreatStatus,
    selectedThreatId,
    setSelectedThreatId,
    dateRange,
    theme,
  } = useCloud();

  const [search, setSearch] = useState('');
  const [severityFilter, setSeverityFilter] = useState<'all' | Severity>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | ThreatStatus>('all');
  const [noteDraft, setNoteDraft] = useState('');

  const selectedThreat: ThreatEvent | null = useMemo(
    () => filteredThreats.find((t) => t.id === selectedThreatId) ?? null,
    [filteredThreats, selectedThreatId]
  );

  useEffect(() => {
    setNoteDraft('');
  }, [selectedThreatId]);

  const counts = useMemo(
    () => ({
      total: filteredThreats.length,
      critical: filteredThreats.filter((t) => t.severity === 'critical' && t.status !== 'resolved').length,
      high: filteredThreats.filter((t) => t.severity === 'high' && t.status !== 'resolved').length,
      resolved: filteredThreats.filter((t) => t.status === 'resolved' || t.status === 'contained').length,
    }),
    [filteredThreats]
  );

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return filteredThreats.filter((t) => {
      if (severityFilter !== 'all' && t.severity !== severityFilter) return false;
      if (statusFilter !== 'all' && t.status !== statusFilter) return false;
      if (
        q &&
        !t.title.toLowerCase().includes(q) &&
        !t.id.toLowerCase().includes(q) &&
        !t.category.toLowerCase().includes(q) &&
        !t.affectedResourceName.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [filteredThreats, search, severityFilter, statusFilter]);

  const timeline = THREAT_TIMELINE_BY_RANGE[dateRange];
  const axisColor = theme === 'dark' ? '#6F8099' : '#64748B';
  const gridColor = theme === 'dark' ? 'rgba(155,170,192,0.08)' : 'rgba(15,23,42,0.07)';
  const tooltipStyle = {
    backgroundColor: theme === 'dark' ? '#17253A' : '#FFFFFF',
    border: `1px solid ${theme === 'dark' ? 'rgba(155,170,192,0.2)' : 'rgba(15,23,42,0.12)'}`,
    borderRadius: '10px',
    fontSize: '12px',
    color: theme === 'dark' ? '#F4F7FC' : '#0B1220',
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-[26px] font-semibold tracking-tight text-primary">
          AI Threat Detection
        </h1>
        <p className="mt-1 text-sm text-secondary">
          Behavioral anomaly detection, correlation explanations, and incident investigation workflows.
        </p>
      </div>

      {/* Summary Counters */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
        {[
          { label: 'Total Detected Anomalies', value: counts.total, Icon: ShieldAlert, color: '#398BFF' },
          { label: 'Critical Threats', value: counts.critical, Icon: AlertOctagon, color: '#FF5C70' },
          { label: 'High-Risk Events', value: counts.high, Icon: AlertTriangle, color: '#FFB84D' },
          { label: 'Contained & Resolved', value: counts.resolved, Icon: CheckCircle2, color: '#32D69A' },
        ].map(({ label, value, Icon, color }) => (
          <div key={label} className="surface-card rounded-xl p-5 flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-medium text-secondary">{label}</p>
              <p className="mt-2 font-[var(--font-display)] text-3xl font-semibold text-primary tabular-nums">
                {value}
              </p>
            </div>
            <div className="w-9 h-9 rounded-lg surface-elevated flex items-center justify-center shrink-0" style={{ color }}>
              <Icon className="w-[18px] h-[18px]" />
            </div>
          </div>
        ))}
      </div>

      {/* Threat Activity Timeline */}
      <section className="surface-card rounded-xl p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-5">
          <div>
            <h2 className="text-[15px] font-semibold text-primary">Threat Activity Timeline</h2>
            <p className="text-xs text-secondary mt-0.5">Stacked severity detections over {dateRange} (demo feed)</p>
          </div>
          <div className="flex items-center gap-4 text-[11.5px] text-secondary">
            <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-sm bg-[#FF5C70]" /> Critical</span>
            <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-sm bg-[#FFB84D]" /> High</span>
            <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-sm bg-[#398BFF]" /> Medium</span>
          </div>
        </div>
        <div className="h-[220px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={timeline} margin={{ top: 4, right: 8, left: -18, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
              <XAxis dataKey="label" tick={{ fill: axisColor, fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: axisColor, fontSize: 11 }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={tooltipStyle} />
              <Bar dataKey="medium" name="Medium" stackId="a" fill="#398BFF" maxBarSize={32} />
              <Bar dataKey="high" name="High" stackId="a" fill="#FFB84D" maxBarSize={32} />
              <Bar dataKey="critical" name="Critical" stackId="a" fill="#FF5C70" radius={[4, 4, 0, 0]} maxBarSize={32} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* Filter Toolbar */}
      <div className="flex flex-wrap items-center gap-2.5">
        <div className="relative flex-1 min-w-[220px] max-w-sm">
          <Search className="w-4 h-4 text-muted absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search threat ID, category, resource..."
            className="w-full h-9 pl-9 pr-3 rounded-lg surface-elevated text-xs text-primary placeholder:text-muted focus:outline-none"
          />
        </div>
        <select
          value={severityFilter}
          onChange={(e) => setSeverityFilter(e.target.value as 'all' | Severity)}
          className="h-9 px-3 rounded-lg surface-elevated text-xs font-medium text-primary cursor-pointer"
        >
          <option value="all">All Severities</option>
          <option value="critical">Critical</option>
          <option value="high">High</option>
          <option value="medium">Medium</option>
          <option value="low">Low</option>
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'all' | ThreatStatus)}
          className="h-9 px-3 rounded-lg surface-elevated text-xs font-medium text-primary cursor-pointer"
        >
          <option value="all">All Statuses</option>
          <option value="open">Open</option>
          <option value="investigating">Investigating</option>
          <option value="contained">Contained</option>
          <option value="resolved">Resolved</option>
        </select>
      </div>

      {/* Detailed Threat Table */}
      <section className="surface-card rounded-xl overflow-hidden">
        {visible.length === 0 ? (
          <EmptyState
            icon={ShieldAlert}
            title="No threats match your filters"
            description="Clear active search or severity filters to view detected events."
            actionLabel="Reset filters"
            onAction={() => {
              setSearch('');
              setSeverityFilter('all');
              setStatusFilter('all');
            }}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[920px]">
              <thead>
                <tr className="border-b border-subtle text-[11.5px] font-medium text-muted">
                  <th className="py-3 pl-6 pr-3">Threat ID / Category</th>
                  <th className="py-3 px-3">Affected Resource</th>
                  <th className="py-3 px-3">Severity</th>
                  <th className="py-3 px-3 text-right">Risk Score</th>
                  <th className="py-3 px-3">Detected</th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 pl-3 pr-6 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--cs-border)] text-[13px]">
                {visible.map((t) => (
                  <tr
                    key={t.id}
                    onClick={() => setSelectedThreatId(t.id)}
                    className="cursor-pointer hover:bg-black/[0.02] dark:hover:bg-white/[0.02] transition-colors"
                  >
                    <td className="py-3.5 pl-6 pr-3">
                      <p className="font-medium text-primary">{t.title}</p>
                      <p className="text-[11px] font-mono text-muted mt-0.5">
                        {t.id} · {t.category}
                      </p>
                    </td>
                    <td className="py-3.5 px-3 font-mono text-xs text-secondary whitespace-nowrap">
                      {t.affectedResourceName}
                    </td>
                    <td className="py-3.5 px-3">
                      <SeverityLabel severity={t.severity} />
                    </td>
                    <td className="py-3.5 px-3 text-right">
                      <span
                        className={`font-mono text-xs font-semibold tabular-nums ${
                          t.riskScore >= 85
                            ? 'text-[#FF5C70]'
                            : t.riskScore >= 70
                              ? 'text-[#FFB84D]'
                              : 'text-primary'
                        }`}
                      >
                        {t.riskScore}/100
                      </span>
                    </td>
                    <td className="py-3.5 px-3 font-mono text-xs text-secondary tabular-nums whitespace-nowrap">
                      {t.relativeTime}
                    </td>
                    <td className="py-3.5 px-3">
                      <StatusLabel status={t.status} />
                    </td>
                    <td className="py-3.5 pl-3 pr-6 text-right">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedThreatId(t.id);
                        }}
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#398BFF] hover:underline whitespace-nowrap"
                      >
                        Details <ArrowUpRight className="w-3 h-3" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* 6-Part Threat Details Investigation Drawer */}
      {selectedThreat && (
        <div
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-[1px] flex justify-end"
          onClick={() => setSelectedThreatId(null)}
        >
          <aside
            className="w-full max-w-xl h-full surface-panel border-l border-subtle p-6 overflow-y-auto animate-drawer-in space-y-6"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-label={`Threat investigation ${selectedThreat.id}`}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-2.5 text-xs">
                  <span className="font-mono text-muted">{selectedThreat.id}</span>
                  <span>·</span>
                  <SeverityLabel severity={selectedThreat.severity} />
                  <span>·</span>
                  <span className="font-mono text-primary tabular-nums">Risk {selectedThreat.riskScore}/100</span>
                </div>
                <h2 className="mt-2 text-lg font-semibold text-primary leading-snug">
                  {selectedThreat.title}
                </h2>
                <p className="mt-1 text-xs text-secondary font-mono">
                  {selectedThreat.affectedResourceName} · {selectedThreat.region} · Source {selectedThreat.sourceIp}
                </p>
              </div>
              <button
                onClick={() => setSelectedThreatId(null)}
                className="p-1.5 rounded-lg surface-elevated text-muted hover:text-primary"
                aria-label="Close threat details"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Workflow Status Actions */}
            <div className="flex flex-wrap items-center gap-2 py-3 border-y border-subtle">
              <span className="text-xs text-muted mr-1">Set status:</span>
              {(['open', 'investigating', 'contained', 'resolved'] as ThreatStatus[]).map((st) => (
                <button
                  key={st}
                  onClick={() => updateThreatStatus(selectedThreat.id, st)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium capitalize transition-colors whitespace-nowrap ${
                    selectedThreat.status === st
                      ? 'bg-[#398BFF] text-white'
                      : 'surface-elevated text-secondary hover:text-primary'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>

            {/* 1. Event Summary */}
            <div>
              <h3 className="text-xs font-semibold text-primary mb-1.5">1. Event Summary</h3>
              <p className="text-xs text-secondary leading-relaxed">{selectedThreat.summary}</p>
            </div>

            {/* 2. Why the AI Detected It */}
            <div className="surface-elevated rounded-xl p-4">
              <h3 className="text-xs font-semibold text-[#28D9E8] mb-1.5">2. Why AI Detection Flagged This</h3>
              <p className="text-xs text-secondary leading-relaxed">{selectedThreat.aiExplanation}</p>
            </div>

            {/* 3. Risk Assessment */}
            <div>
              <h3 className="text-xs font-semibold text-primary mb-1.5">3. Risk Assessment</h3>
              <p className="text-xs text-secondary leading-relaxed">{selectedThreat.riskAssessment}</p>
            </div>

            {/* 4. Related Events */}
            <div>
              <h3 className="text-xs font-semibold text-primary mb-1.5">4. Related Events</h3>
              {selectedThreat.relatedEventIds.length === 0 ? (
                <p className="text-xs text-muted">No correlated events in the current window.</p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {selectedThreat.relatedEventIds.map((rid) => (
                    <button
                      key={rid}
                      onClick={() => setSelectedThreatId(rid)}
                      className="px-2.5 py-1 rounded-md surface-elevated font-mono text-xs text-[#398BFF] hover:underline"
                    >
                      {rid}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* 5. Recommended Mitigation */}
            <div>
              <h3 className="text-xs font-semibold text-[#32D69A] mb-1.5">5. Recommended Mitigation</h3>
              <p className="text-xs text-secondary leading-relaxed">{selectedThreat.recommendedAction}</p>
            </div>

            {/* 6. Investigation History */}
            <div className="pt-4 border-t border-subtle">
              <h3 className="text-xs font-semibold text-primary mb-3">6. Investigation History</h3>
              <div className="space-y-3">
                {selectedThreat.investigationHistory.map((h, i) => (
                  <div key={i} className="flex items-start gap-2.5 text-xs">
                    <Clock className="w-3.5 h-3.5 text-muted mt-0.5 shrink-0" />
                    <div>
                      <p className="text-primary">
                        <span className="font-medium">{h.actor}</span>{' '}
                        <span className="font-mono text-[11px] text-muted">· {h.timestamp}</span>
                      </p>
                      <p className="mt-0.5 text-secondary leading-relaxed">{h.note}</p>
                    </div>
                  </div>
                ))}
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!noteDraft.trim()) return;
                  updateThreatStatus(selectedThreat.id, selectedThreat.status, noteDraft.trim());
                  setNoteDraft('');
                }}
                className="mt-4 flex gap-2"
              >
                <input
                  type="text"
                  value={noteDraft}
                  onChange={(e) => setNoteDraft(e.target.value)}
                  placeholder="Add investigation note..."
                  className="flex-1 h-9 px-3 rounded-lg surface-elevated text-xs text-primary placeholder:text-muted focus:outline-none"
                />
                <button
                  type="submit"
                  className="h-9 px-4 rounded-lg bg-[#398BFF] hover:bg-[#2F7CEB] text-white text-xs font-medium whitespace-nowrap shrink-0"
                >
                  Log Note
                </button>
              </form>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
};
