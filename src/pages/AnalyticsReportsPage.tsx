import React from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { FileDown, FileSpreadsheet } from 'lucide-react';
import { useCloud } from '../context/CloudContext';
import type { DateRangeKey } from '../types/cloud';
import { SECURITY_TREND_90D, MONTHLY_COST_SERIES, THREAT_TIMELINE_BY_RANGE } from '../data/cloudData';
import { downloadCsv, triggerPrintReport, formatCurrency } from '../utils/export';

export const AnalyticsReportsPage: React.FC = () => {
  const {
    dateRange,
    setDateRange,
    env,
    filteredThreats,
    filteredFindings,
    filteredResources,
    reports,
    addReportRecord,
    securityScore,
    pushToast,
    theme,
  } = useCloud();

  const axisColor = theme === 'dark' ? '#6F8099' : '#64748B';
  const gridColor = theme === 'dark' ? 'rgba(155,170,192,0.08)' : 'rgba(15,23,42,0.07)';
  const tooltipStyle = {
    backgroundColor: theme === 'dark' ? '#17253A' : '#FFFFFF',
    border: `1px solid ${theme === 'dark' ? 'rgba(155,170,192,0.2)' : 'rgba(15,23,42,0.12)'}`,
    borderRadius: '10px',
    fontSize: '12px',
    color: theme === 'dark' ? '#F4F7FC' : '#0B1220',
  };

  const handleExportCsv = () => {
    downloadCsv(
      `cloudsentinel-analytics-${env}-${dateRange}.csv`,
      ['Type', 'ID', 'Title/Name', 'Severity/Status', 'Metric', 'Environment'],
      [
        ...filteredThreats.map((t) => ['Threat', t.id, t.title, t.severity, `Risk ${t.riskScore}`, t.env]),
        ...filteredFindings.map((f) => ['Vulnerability', f.id, f.title, f.severity, `CVSS ${f.cvss}`, f.env]),
        ...filteredResources.map((r) => ['Resource', r.id, r.name, r.status, `$${r.monthlyCost}/mo`, r.env]),
      ]
    );
    addReportRecord({
      id: `RPT-${Math.floor(900 + Math.random() * 99)}`,
      name: `CloudSentinel Consolidated Export (${dateRange})`,
      type: 'Threat Summary',
      format: 'CSV',
      dateRange,
      env,
      generatedAt: new Date().toISOString().slice(0, 16).replace('T', ' ') + ' UTC',
      sizeLabel: '64 KB',
    });
    pushToast('CSV report exported', 'Saved consolidated telemetry export.', 'success');
  };

  const handleExportPdf = () => {
    addReportRecord({
      id: `RPT-${Math.floor(900 + Math.random() * 99)}`,
      name: `Executive Posture PDF (${env})`,
      type: 'Executive Security',
      format: 'PDF',
      dateRange,
      env,
      generatedAt: new Date().toISOString().slice(0, 16).replace('T', ' ') + ' UTC',
      sizeLabel: 'Print / PDF',
    });
    pushToast('Opening print dialog', 'Choose "Save as PDF" to export the executive report.', 'info');
    window.setTimeout(() => triggerPrintReport(), 180);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-[26px] font-semibold tracking-tight text-primary">
            Analytics & Reports
          </h1>
          <p className="mt-1 text-sm text-secondary">
            Security trends, vulnerability velocity, and forecast analytics (demo telemetry dataset).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 no-print">
          <div className="inline-flex items-center p-1 rounded-lg surface-elevated">
            {(['24h', '7d', '30d', '90d'] as DateRangeKey[]).map((r) => (
              <button
                key={r}
                onClick={() => setDateRange(r)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  dateRange === r ? 'bg-[#398BFF] text-white' : 'text-secondary hover:text-primary'
                }`}
              >
                {r}
              </button>
            ))}
          </div>
          <button
            onClick={handleExportCsv}
            className="h-9 px-3.5 rounded-lg surface-elevated text-xs font-medium text-primary inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            Export CSV
          </button>
          <button
            onClick={handleExportPdf}
            className="h-9 px-3.5 rounded-lg bg-[#398BFF] hover:bg-[#2F7CEB] text-white text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <FileDown className="w-3.5 h-3.5" />
            Export PDF
          </button>
        </div>
      </div>

      {/* Print-only executive header */}
      <div className="hidden print:block pb-4 border-b border-gray-300">
        <h2 className="text-xl font-bold">CloudSentinel AI — Executive Security Report</h2>
        <p className="text-xs text-gray-600 mt-1">
          Scope: {env} · Window: {dateRange} · Security Score: {securityScore}/100 · Simulated demo telemetry
        </p>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        <section className="surface-card rounded-xl p-6">
          <h2 className="text-[15px] font-semibold text-primary">Security Performance Trend</h2>
          <p className="text-xs text-secondary mt-0.5 mb-5">Posture score progression vs resolved vulnerabilities</p>
          <div className="h-[250px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={SECURITY_TREND_90D} margin={{ top: 6, right: 8, left: -18, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                <XAxis dataKey="period" tick={{ fill: axisColor, fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: axisColor, fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={tooltipStyle} />
                <Line type="monotone" dataKey="score" name="Security Score" stroke="#32D69A" strokeWidth={2.2} dot={{ r: 3 }} />
                <Line type="monotone" dataKey="resolved" name="Resolved Findings" stroke="#398BFF" strokeWidth={2} dot={{ r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="surface-card rounded-xl p-6">
          <h2 className="text-[15px] font-semibold text-primary">AI Anomaly Volume</h2>
          <p className="text-xs text-secondary mt-0.5 mb-5">Detected threat events across {dateRange}</p>
          <div className="h-[250px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={THREAT_TIMELINE_BY_RANGE[dateRange]} margin={{ top: 6, right: 8, left: -18, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                <XAxis dataKey="label" tick={{ fill: axisColor, fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: axisColor, fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={tooltipStyle} />
                <Bar dataKey="anomalies" name="Anomalies" fill="#9275FF" radius={[4, 4, 0, 0]} maxBarSize={28} />
                <Bar dataKey="high" name="High Risk" fill="#FFB84D" radius={[4, 4, 0, 0]} maxBarSize={28} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* Cost Forecast Trend */}
      <section className="surface-card rounded-xl p-6">
        <h2 className="text-[15px] font-semibold text-primary">Expenditure Prediction Results</h2>
        <p className="text-xs text-secondary mt-0.5 mb-5">Actual spend tracked against predicted budget envelope</p>
        <div className="h-[240px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={MONTHLY_COST_SERIES} margin={{ top: 6, right: 12, left: -4, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
              <XAxis dataKey="month" tick={{ fill: axisColor, fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: axisColor, fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={(v) => `$${Math.round(v / 1000)}k`} />
              <Tooltip contentStyle={tooltipStyle} formatter={(v) => (v != null ? formatCurrency(Number(v)) : '—')} />
              <Line type="monotone" dataKey="actual" name="Actual Spend" stroke="#398BFF" strokeWidth={2.2} connectNulls={false} />
              <Line type="monotone" dataKey="predicted" name="AI Forecast" stroke="#28D9E8" strokeWidth={2} strokeDasharray="5 4" />
              <Line type="monotone" dataKey="budget" name="Budget Cap" stroke="#FF5C70" strokeWidth={1.5} strokeDasharray="3 3" dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* Report History */}
      <section className="surface-card rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-subtle">
          <h2 className="text-[15px] font-semibold text-primary">Report Generation History</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left min-w-[680px]">
            <thead>
              <tr className="border-b border-subtle text-[11.5px] text-muted">
                <th className="py-3 pl-6 pr-3">Report Name</th>
                <th className="py-3 px-3">Type</th>
                <th className="py-3 px-3">Format</th>
                <th className="py-3 px-3">Scope</th>
                <th className="py-3 px-3">Generated At</th>
                <th className="py-3 pl-3 pr-6 text-right">Size</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--cs-border)] text-xs">
              {reports.map((rpt) => (
                <tr key={rpt.id} className="hover:bg-black/[0.02] dark:hover:bg-white/[0.02]">
                  <td className="py-3 pl-6 pr-3 font-medium text-primary">{rpt.name}</td>
                  <td className="py-3 px-3 text-secondary">{rpt.type}</td>
                  <td className="py-3 px-3 font-mono text-[#28D9E8]">{rpt.format}</td>
                  <td className="py-3 px-3 capitalize text-secondary">{rpt.env} · {rpt.dateRange}</td>
                  <td className="py-3 px-3 font-mono text-secondary tabular-nums">{rpt.generatedAt}</td>
                  <td className="py-3 pl-3 pr-6 text-right font-mono text-muted">{rpt.sizeLabel}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
