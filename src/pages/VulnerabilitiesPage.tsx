import React, { useMemo, useState } from 'react';
import { Search, Download, Bug, ShieldCheck } from 'lucide-react';
import { useCloud } from '../context/CloudContext';
import type { Severity, VulnStatus } from '../types/cloud';
import { SeverityLabel, StatusLabel, EmptyState } from '../components/ui/Primitives';
import { downloadCsv } from '../utils/export';

export const VulnerabilitiesPage: React.FC = () => {
  const { filteredFindings, updateFindingStatus, pushToast } = useCloud();
  const [search, setSearch] = useState('');
  const [severityFilter, setSeverityFilter] = useState<'all' | Severity>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | VulnStatus>('all');

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return filteredFindings.filter((f) => {
      if (severityFilter !== 'all' && f.severity !== severityFilter) return false;
      if (statusFilter !== 'all' && f.status !== statusFilter) return false;
      if (
        q &&
        !f.title.toLowerCase().includes(q) &&
        !f.id.toLowerCase().includes(q) &&
        !f.resourceName.toLowerCase().includes(q) &&
        !f.standardRef.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [filteredFindings, search, severityFilter, statusFilter]);

  const handleExport = () => {
    downloadCsv(
      'cloudsentinel-vulnerabilities.csv',
      ['ID', 'Title', 'Category', 'Resource', 'Severity', 'CVSS', 'Standard', 'Status'],
      visible.map((f) => [f.id, f.title, f.category, f.resourceName, f.severity, f.cvss, f.standardRef, f.status])
    );
    pushToast('Vulnerability register exported', `${visible.length} rows downloaded.`, 'success');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-[26px] font-semibold tracking-tight text-primary">
            Vulnerabilities
          </h1>
          <p className="mt-1 text-sm text-secondary">
            Prioritized cloud exposure register mapped to CVSS scores and compliance controls.
          </p>
        </div>
        <button
          onClick={handleExport}
          className="h-9 px-3.5 rounded-lg surface-elevated text-xs font-medium text-primary inline-flex items-center gap-1.5 whitespace-nowrap self-start sm:self-auto"
        >
          <Download className="w-3.5 h-3.5" />
          Export CSV
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-2.5">
        <div className="relative flex-1 min-w-[220px] max-w-sm">
          <Search className="w-4 h-4 text-muted absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search ID, finding, CIS control..."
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
          onChange={(e) => setStatusFilter(e.target.value as 'all' | VulnStatus)}
          className="h-9 px-3 rounded-lg surface-elevated text-xs font-medium text-primary cursor-pointer"
        >
          <option value="all">All Statuses</option>
          <option value="open">Open</option>
          <option value="in_progress">In Progress</option>
          <option value="remediated">Remediated</option>
          <option value="accepted">Risk Accepted</option>
        </select>
      </div>

      <section className="surface-card rounded-xl overflow-hidden">
        {visible.length === 0 ? (
          <EmptyState
            icon={ShieldCheck}
            title="No vulnerabilities found"
            description="Adjust your filters to view open or remediated vulnerabilities."
            actionLabel="Reset filters"
            onAction={() => {
              setSearch('');
              setSeverityFilter('all');
              setStatusFilter('all');
            }}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[880px]">
              <thead>
                <tr className="border-b border-subtle text-[11.5px] font-medium text-muted">
                  <th className="py-3 pl-6 pr-3">Vulnerability</th>
                  <th className="py-3 px-3">Resource</th>
                  <th className="py-3 px-3">Severity</th>
                  <th className="py-3 px-3 text-right">CVSS</th>
                  <th className="py-3 px-3">Control</th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 pl-3 pr-6 text-right">Update</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--cs-border)] text-[13px]">
                {visible.map((f) => (
                  <tr key={f.id} className="hover:bg-black/[0.02] dark:hover:bg-white/[0.02]">
                    <td className="py-3.5 pl-6 pr-3">
                      <p className="font-medium text-primary">{f.title}</p>
                      <p className="text-[11px] font-mono text-muted mt-0.5">
                        {f.id} · {f.category}
                      </p>
                    </td>
                    <td className="py-3.5 px-3 font-mono text-xs text-secondary whitespace-nowrap">
                      {f.resourceName}
                    </td>
                    <td className="py-3.5 px-3">
                      <SeverityLabel severity={f.severity} />
                    </td>
                    <td className="py-3.5 px-3 text-right font-mono text-xs font-semibold tabular-nums text-primary">
                      {f.cvss.toFixed(1)}
                    </td>
                    <td className="py-3.5 px-3 font-mono text-xs text-secondary whitespace-nowrap">
                      {f.standardRef}
                    </td>
                    <td className="py-3.5 px-3">
                      <StatusLabel status={f.status} />
                    </td>
                    <td className="py-3.5 pl-3 pr-6 text-right">
                      <select
                        value={f.status}
                        aria-label={`Update status for ${f.id}`}
                        onChange={(e) => updateFindingStatus(f.id, e.target.value as VulnStatus)}
                        className="h-8 px-2 rounded-md surface-elevated text-xs text-primary cursor-pointer"
                      >
                        <option value="open">Open</option>
                        <option value="in_progress">In Progress</option>
                        <option value="remediated">Remediated</option>
                        <option value="accepted">Risk Accepted</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <div className="flex items-center gap-2 text-xs text-muted">
        <Bug className="w-3.5 h-3.5" />
        <span>All remediation updates dynamically recalculate your Security Health score on the dashboard.</span>
      </div>
    </div>
  );
};
