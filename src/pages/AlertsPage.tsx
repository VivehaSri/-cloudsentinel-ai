import React, { useMemo, useState } from 'react';
import {
  Search,
  ChevronDown,
  ChevronRight,
  CheckCircle2,
  AlertOctagon,
  AlertTriangle,
  Info,
  Bell,
} from 'lucide-react';
import { useCloud } from '../context/CloudContext';
import type { Severity, AlertStatus } from '../types/cloud';
import { SeverityLabel, StatusLabel, ConfirmModal, EmptyState } from '../components/ui/Primitives';

export const AlertsPage: React.FC = () => {
  const { filteredAlerts, updateAlertStatus, markAllAlertsRead } = useCloud();
  const [search, setSearch] = useState('');
  const [severityFilter, setSeverityFilter] = useState<'all' | Severity>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | AlertStatus>('all');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [confirmAckOpen, setConfirmAckOpen] = useState(false);

  const counts = useMemo(
    () => ({
      critical: filteredAlerts.filter((a) => a.severity === 'critical' && a.status !== 'resolved').length,
      high: filteredAlerts.filter((a) => a.severity === 'high' && a.status !== 'resolved').length,
      medium: filteredAlerts.filter((a) => a.severity === 'medium' && a.status !== 'resolved').length,
      low: filteredAlerts.filter((a) => a.severity === 'low' && a.status !== 'resolved').length,
    }),
    [filteredAlerts]
  );

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return filteredAlerts.filter((a) => {
      if (severityFilter !== 'all' && a.severity !== severityFilter) return false;
      if (statusFilter !== 'all' && a.status !== statusFilter) return false;
      if (
        q &&
        !a.title.toLowerCase().includes(q) &&
        !a.id.toLowerCase().includes(q) &&
        !a.resourceName.toLowerCase().includes(q) &&
        !a.source.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [filteredAlerts, search, severityFilter, statusFilter]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-[26px] font-semibold tracking-tight text-primary">
            Alert Management
          </h1>
          <p className="mt-1 text-sm text-secondary">
            Triage, acknowledge, and resolve security and spending notifications.
          </p>
        </div>
        <button
          onClick={() => setConfirmAckOpen(true)}
          className="h-9 px-3.5 rounded-lg surface-elevated text-xs font-medium text-primary hover:opacity-90 whitespace-nowrap self-start sm:self-auto"
        >
          Acknowledge all active
        </button>
      </div>

      {/* Priority Summary */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
        {[
          { label: 'Critical Alerts', value: counts.critical, color: '#FF5C70', Icon: AlertOctagon },
          { label: 'High Priority', value: counts.high, color: '#FFB84D', Icon: AlertTriangle },
          { label: 'Medium Priority', value: counts.medium, color: '#398BFF', Icon: Info },
          { label: 'Low Priority', value: counts.low, color: '#32D69A', Icon: Bell },
        ].map(({ label, value, color, Icon }) => (
          <div key={label} className="surface-card rounded-xl p-5 flex items-start justify-between">
            <div>
              <p className="text-xs text-secondary">{label}</p>
              <p className="mt-2 font-[var(--font-display)] text-3xl font-semibold text-primary tabular-nums">
                {value}
              </p>
            </div>
            <Icon className="w-5 h-5" style={{ color }} />
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2.5">
        <div className="relative flex-1 min-w-[220px] max-w-sm">
          <Search className="w-4 h-4 text-muted absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search alerts, sources, resources..."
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
          onChange={(e) => setStatusFilter(e.target.value as 'all' | AlertStatus)}
          className="h-9 px-3 rounded-lg surface-elevated text-xs font-medium text-primary cursor-pointer"
        >
          <option value="all">All Statuses</option>
          <option value="active">Active</option>
          <option value="acknowledged">Acknowledged</option>
          <option value="resolved">Resolved</option>
        </select>
      </div>

      {/* Expandable Alert Table */}
      <section className="surface-card rounded-xl overflow-hidden divide-y divide-[var(--cs-border)]">
        {visible.length === 0 ? (
          <EmptyState
            icon={CheckCircle2}
            title="No alerts match your filters"
            description="Your queue looks clear for the selected severity and status."
            actionLabel="Reset filters"
            onAction={() => {
              setSearch('');
              setSeverityFilter('all');
              setStatusFilter('all');
            }}
          />
        ) : (
          visible.map((alert) => {
            const expanded = expandedId === alert.id;
            return (
              <div key={alert.id}>
                <div
                  onClick={() => setExpandedId(expanded ? null : alert.id)}
                  className="px-5 py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3 hover:bg-black/[0.02] dark:hover:bg-white/[0.02] cursor-pointer transition-colors"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <span className="mt-0.5 text-muted shrink-0">
                      {expanded ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-primary">{alert.title}</p>
                      <div className="mt-1 flex flex-wrap items-center gap-2 text-[11.5px] text-secondary">
                        <span className="font-mono text-muted">{alert.id}</span>
                        <span>·</span>
                        <span>{alert.source}</span>
                        <span>·</span>
                        <span className="font-mono">{alert.resourceName}</span>
                        <span>·</span>
                        <span className="font-mono text-muted">{alert.relativeTime}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 pl-7 lg:pl-0 shrink-0">
                    <SeverityLabel severity={alert.severity} />
                    <StatusLabel status={alert.status} />
                    {alert.status !== 'resolved' && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          updateAlertStatus(alert.id, 'resolved');
                        }}
                        className="px-3 py-1.5 rounded-lg surface-elevated text-xs font-medium text-[#32D69A] hover:opacity-90 whitespace-nowrap"
                      >
                        Resolve
                      </button>
                    )}
                  </div>
                </div>

                {expanded && (
                  <div className="px-5 pb-5 pt-1 pl-12 border-t border-subtle/50 space-y-3 text-xs bg-black/[0.015] dark:bg-white/[0.015]">
                    <p className="text-secondary leading-relaxed max-w-3xl">{alert.description}</p>
                    <p className="text-primary">
                      <span className="font-semibold">Recommended step:</span>{' '}
                      <span className="text-secondary">{alert.recommendedStep}</span>
                    </p>
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <span className="text-[11px] font-mono text-muted mr-2">Logged {alert.createdAt}</span>
                      {alert.status === 'active' && (
                        <button
                          onClick={() => updateAlertStatus(alert.id, 'acknowledged')}
                          className="px-3 py-1.5 rounded-lg surface-elevated text-primary font-medium"
                        >
                          Acknowledge
                        </button>
                      )}
                      {alert.status !== 'resolved' && (
                        <button
                          onClick={() => updateAlertStatus(alert.id, 'resolved')}
                          className="px-3 py-1.5 rounded-lg bg-[#398BFF] text-white font-medium"
                        >
                          Mark Resolved
                        </button>
                      )}
                      {alert.status === 'resolved' && (
                        <button
                          onClick={() => updateAlertStatus(alert.id, 'active')}
                          className="px-3 py-1.5 rounded-lg surface-elevated text-secondary font-medium"
                        >
                          Reopen
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </section>

      <ConfirmModal
        open={confirmAckOpen}
        title="Acknowledge all active alerts?"
        description="This marks every currently active alert in your workspace as acknowledged without resolving the underlying findings."
        confirmLabel="Acknowledge All"
        onConfirm={() => {
          markAllAlertsRead();
          setConfirmAckOpen(false);
        }}
        onCancel={() => setConfirmAckOpen(false)}
      />
    </div>
  );
};
