import React, { useMemo } from 'react';
import {
  Server,
  ShieldAlert,
  ShieldCheck,
  CircleDollarSign,
  RefreshCw,
  Download,
  ChevronDown,
  ArrowRight,
  Cpu,
  HardDrive,
  Network,
  MemoryStick,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { useCloud } from '../context/CloudContext';
import type { CloudEnv, DateRangeKey } from '../types/cloud';
import {
  THREAT_TIMELINE_BY_RANGE,
  INFRA_UTILIZATION_SERIES,
  MONTHLY_COST_SERIES,
  SPARKLINE_RESOURCES,
  SPARKLINE_THREATS,
  SPARKLINE_SCORE,
  SPARKLINE_SPEND,
} from '../data/cloudData';
import { MetricCard, SeverityLabel, StatusLabel } from '../components/ui/Primitives';
import { downloadCsv, formatCurrency } from '../utils/export';

export const DashboardPage: React.FC = () => {
  const {
    env,
    setEnv,
    dateRange,
    setDateRange,
    isRefreshing,
    triggerRefresh,
    filteredResources,
    filteredThreats,
    filteredFindings,
    filteredCostRecs,
    securityScore,
    setActivePage,
    setSelectedThreatId,
    addReportRecord,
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

  const activeThreats = useMemo(
    () => filteredThreats.filter((t) => t.status === 'open' || t.status === 'investigating'),
    [filteredThreats]
  );

  const criticalFindings = filteredFindings.filter(
    (f) => f.severity === 'critical' && f.status !== 'remediated'
  ).length;
  const mediumFindings = filteredFindings.filter(
    (f) => f.severity === 'medium' && f.status !== 'remediated'
  ).length;
  const resolvedFindings = filteredFindings.filter((f) => f.status === 'remediated').length;
  const highFindings = filteredFindings.filter(
    (f) => f.severity === 'high' && f.status !== 'remediated'
  ).length;

  const monthlySpend = useMemo(
    () => filteredResources.reduce((acc, r) => acc + r.monthlyCost, 0),
    [filteredResources]
  );
  const potentialSavings = useMemo(
    () =>
      filteredCostRecs
        .filter((c) => c.status === 'pending')
        .reduce((acc, c) => acc + c.estimatedSavings, 0),
    [filteredCostRecs]
  );

  const budget = env === 'staging' ? 5000 : env === 'production' ? 24000 : 28000;
  const predictedSpend = env === 'staging' ? 3890 : env === 'production' ? 25530 : 29420;
  const budgetPct = Math.min(115, Math.round((monthlySpend / budget) * 100));

  const timelineData = THREAT_TIMELINE_BY_RANGE[dateRange];

  const severityDistribution = useMemo(
    () =>
      [
        { name: 'Critical', value: filteredThreats.filter((t) => t.severity === 'critical').length, color: '#FF5C70' },
        { name: 'High', value: filteredThreats.filter((t) => t.severity === 'high').length, color: '#FFB84D' },
        { name: 'Medium', value: filteredThreats.filter((t) => t.severity === 'medium').length, color: '#398BFF' },
        { name: 'Low', value: filteredThreats.filter((t) => t.severity === 'low').length, color: '#32D69A' },
      ].filter((d) => d.value > 0),
    [filteredThreats]
  );

  const threatCategories = useMemo(() => {
    const counts = new Map<string, number>();
    filteredThreats.forEach((t) => counts.set(t.category, (counts.get(t.category) ?? 0) + 1));
    return Array.from(counts.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);
  }, [filteredThreats]);

  // Animated circular score geometry
  const ringRadius = 68;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference * (1 - securityScore / 100);
  const scoreColor =
    securityScore >= 80 ? '#32D69A' : securityScore >= 65 ? '#FFB84D' : '#FF5C70';
  const scoreStatus =
    securityScore >= 80 ? 'Strong Posture' : securityScore >= 65 ? 'Needs Attention' : 'At Risk';

  const avgCpu = Math.round(
    filteredResources.filter((r) => r.cpu > 0).reduce((s, r) => s + r.cpu, 0) /
      Math.max(1, filteredResources.filter((r) => r.cpu > 0).length)
  );
  const avgMem = Math.round(
    filteredResources.filter((r) => r.memory > 0).reduce((s, r) => s + r.memory, 0) /
      Math.max(1, filteredResources.filter((r) => r.memory > 0).length)
  );
  const avgStorage = Math.round(
    filteredResources.filter((r) => r.storage > 0).reduce((s, r) => s + r.storage, 0) /
      Math.max(1, filteredResources.filter((r) => r.storage > 0).length)
  );
  const totalNet = filteredResources.reduce((s, r) => s + r.networkMbps, 0);

  const handleExport = () => {
    downloadCsv(
      `cloudsentinel-overview-${env}-${dateRange}.csv`,
      ['Threat ID', 'Event', 'Resource', 'Category', 'Severity', 'Risk Score', 'Status', 'Detected At'],
      filteredThreats.map((t) => [
        t.id,
        t.title,
        t.affectedResourceName,
        t.category,
        t.severity,
        t.riskScore,
        t.status,
        t.detectedAt,
      ])
    );
    addReportRecord({
      id: `RPT-${Math.floor(883 + Math.random() * 100)}`,
      name: `Security Overview Snapshot (${env})`,
      type: 'Executive Security',
      format: 'CSV',
      dateRange,
      env,
      generatedAt: new Date().toISOString().slice(0, 16).replace('T', ' ') + ' UTC',
      sizeLabel: '42 KB',
    });
    pushToast('Report exported', 'Security overview CSV downloaded.', 'success');
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-[26px] font-semibold tracking-tight text-primary">
            Security Overview
          </h1>
          <p className="mt-1 text-sm text-secondary">
            Your cloud infrastructure, protected by intelligence.
            <span className="hidden sm:inline text-muted"> · Demo telemetry snapshot</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 no-print">
          {/* Date Range Segmented Select */}
          <div className="inline-flex items-center p-1 rounded-lg surface-elevated">
            {(['24h', '7d', '30d', '90d'] as DateRangeKey[]).map((r) => (
              <button
                key={r}
                onClick={() => setDateRange(r)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  dateRange === r
                    ? 'bg-[#398BFF] text-white'
                    : 'text-secondary hover:text-primary'
                }`}
              >
                {r}
              </button>
            ))}
          </div>

          <div className="relative">
            <select
              value={env}
              onChange={(e) => setEnv(e.target.value as CloudEnv)}
              aria-label="Filter environment"
              className="h-9 appearance-none pl-3 pr-8 rounded-lg surface-elevated text-xs font-medium text-primary cursor-pointer"
            >
              <option value="all">All Environments</option>
              <option value="production">Production</option>
              <option value="staging">Staging</option>
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-muted pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2" />
          </div>

          <button
            onClick={triggerRefresh}
            className="h-9 px-3 rounded-lg surface-elevated text-xs font-medium text-secondary hover:text-primary inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
            Refresh
          </button>

          <button
            onClick={handleExport}
            className="h-9 px-3.5 rounded-lg bg-[#398BFF] hover:bg-[#2F7CEB] text-xs font-medium text-white inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            Export Report
          </button>
        </div>
      </div>

      {/* Top Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <MetricCard
          label="Total Cloud Resources"
          value={String(filteredResources.length)}
          delta="+12.5%"
          deltaPositive
          comparison="vs previous 30d"
          icon={Server}
          accentColor="#398BFF"
          sparkData={SPARKLINE_RESOURCES}
          onClick={() => setActivePage('infrastructure')}
        />
        <MetricCard
          label="Active Threats"
          value={String(activeThreats.length)}
          delta={activeThreats.length > 3 ? '+2 open' : '-18.2%'}
          deltaPositive={activeThreats.length <= 3}
          comparison={`${filteredThreats.filter((t) => t.severity === 'critical' && t.status !== 'resolved').length} critical severity`}
          icon={ShieldAlert}
          accentColor="#FF5C70"
          sparkData={SPARKLINE_THREATS}
          onClick={() => setActivePage('threats')}
        />
        <MetricCard
          label="Security Score"
          value={`${securityScore}/100`}
          delta="+4.2 pts"
          deltaPositive
          comparison="vs previous audit"
          icon={ShieldCheck}
          accentColor="#32D69A"
          sparkData={SPARKLINE_SCORE}
          onClick={() => setActivePage('scanner')}
        />
        <MetricCard
          label="Monthly Cloud Spending"
          value={formatCurrency(monthlySpend)}
          delta="+6.4%"
          deltaPositive={false}
          comparison={`${formatCurrency(potentialSavings)} est. savings`}
          icon={CircleDollarSign}
          accentColor="#28D9E8"
          sparkData={SPARKLINE_SPEND}
          onClick={() => setActivePage('cost')}
        />
      </div>

      {/* Security Health + Threat Intelligence Row */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
        {/* Security Health Score Card */}
        <section className="xl:col-span-4 surface-card rounded-xl p-6 flex flex-col justify-between">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="text-[15px] font-semibold text-primary">Security Health</h2>
              <p className="text-xs text-secondary mt-0.5">Weighted posture score across active checks</p>
            </div>
            <button
              onClick={() => setActivePage('scanner')}
              className="text-xs font-medium text-[#398BFF] hover:underline whitespace-nowrap shrink-0"
            >
              Run scan
            </button>
          </div>

          <div className="my-6 flex flex-col items-center justify-center">
            <div className="relative w-[168px] h-[168px]">
              <svg viewBox="0 0 168 168" className="w-full h-full -rotate-90">
                <circle
                  cx="84"
                  cy="84"
                  r={ringRadius}
                  stroke={theme === 'dark' ? 'rgba(155,170,192,0.12)' : 'rgba(15,23,42,0.08)'}
                  strokeWidth="12"
                  fill="none"
                />
                <circle
                  cx="84"
                  cy="84"
                  r={ringRadius}
                  stroke={scoreColor}
                  strokeWidth="12"
                  strokeLinecap="round"
                  fill="none"
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={ringOffset}
                  style={{ transition: 'stroke-dashoffset 600ms cubic-bezier(0.16, 1, 0.3, 1)' }}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="font-[var(--font-display)] text-4xl font-semibold text-primary tabular-nums leading-none">
                  {securityScore}
                </span>
                <span className="mt-1 text-[11px] font-mono text-muted">of 100</span>
                <span className="mt-1.5 text-xs font-medium" style={{ color: scoreColor }}>
                  {scoreStatus}
                </span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-x-6 gap-y-3 pt-4 border-t border-subtle text-xs">
            <div className="flex items-center justify-between">
              <span className="text-secondary">Critical findings</span>
              <span className="font-mono font-semibold text-[#FF5C70] tabular-nums">{criticalFindings}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-secondary">High-risk findings</span>
              <span className="font-mono font-semibold text-[#FFB84D] tabular-nums">{highFindings}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-secondary">Medium-risk</span>
              <span className="font-mono font-semibold text-[#398BFF] tabular-nums">{mediumFindings}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-secondary">Resolved checks</span>
              <span className="font-mono font-semibold text-[#32D69A] tabular-nums">{resolvedFindings + 138}</span>
            </div>
          </div>
        </section>

        {/* Threat Intelligence Activity Card */}
        <section className="xl:col-span-8 surface-card rounded-xl p-6 flex flex-col justify-between gap-5">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
            <div>
              <h2 className="text-[15px] font-semibold text-primary">Threat Intelligence</h2>
              <p className="text-xs text-secondary mt-0.5">
                Anomaly detections and severity distribution · {dateRange} window
              </p>
            </div>
            <button
              onClick={() => setActivePage('threats')}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#398BFF] hover:underline whitespace-nowrap shrink-0"
            >
              Open threat center
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center flex-1">
            {/* Time-series chart */}
            <div className="lg:col-span-8 h-[230px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={timelineData} margin={{ top: 6, right: 8, left: -18, bottom: 0 }}>
                  <defs>
                    <linearGradient id="dash-anom" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#398BFF" stopOpacity={0.28} />
                      <stop offset="100%" stopColor="#398BFF" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="dash-crit" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#FF5C70" stopOpacity={0.28} />
                      <stop offset="100%" stopColor="#FF5C70" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                  <XAxis dataKey="label" tick={{ fill: axisColor, fontSize: 11 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: axisColor, fontSize: 11 }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Area type="monotone" dataKey="anomalies" name="Anomalies" stroke="#398BFF" strokeWidth={2} fill="url(#dash-anom)" />
                  <Area type="monotone" dataKey="high" name="High Risk" stroke="#FFB84D" strokeWidth={1.8} fill="none" />
                  <Area type="monotone" dataKey="critical" name="Critical" stroke="#FF5C70" strokeWidth={2} fill="url(#dash-crit)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>

            {/* Severity Donut + Top Categories */}
            <div className="lg:col-span-4 flex flex-col gap-4">
              <div className="h-[132px] w-full flex items-center justify-center">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={severityDistribution}
                      cx="50%"
                      cy="50%"
                      innerRadius={38}
                      outerRadius={56}
                      paddingAngle={3}
                      dataKey="value"
                      stroke="none"
                    >
                      {severityDistribution.map((entry) => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={tooltipStyle} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-[11.5px]">
                {severityDistribution.map((d) => (
                  <div key={d.name} className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 text-secondary truncate">
                      <span className="w-2 h-2 rounded-sm shrink-0" style={{ backgroundColor: d.color }} />
                      {d.name}
                    </span>
                    <span className="font-mono text-primary tabular-nums">{d.value}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Compact category breakdown strip */}
          <div className="pt-3 border-t border-subtle flex flex-wrap items-center gap-x-6 gap-y-2 text-xs">
            <span className="text-muted">Top categories:</span>
            {threatCategories.slice(0, 4).map((cat) => (
              <span key={cat.name} className="text-secondary">
                {cat.name}{' '}
                <span className="font-mono text-primary tabular-nums">{cat.count}</span>
              </span>
            ))}
          </div>
        </section>
      </div>

      {/* Infrastructure & Cost Intelligence Row */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
        {/* Infrastructure Utilization */}
        <section className="xl:col-span-6 surface-card rounded-xl p-6 flex flex-col gap-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-[15px] font-semibold text-primary">Cloud Infrastructure</h2>
              <p className="text-xs text-secondary mt-0.5">CPU, memory, storage & network utilization</p>
            </div>
            <button
              onClick={() => setActivePage('monitoring')}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#398BFF] hover:underline whitespace-nowrap shrink-0"
            >
              Metrics
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { label: 'CPU', value: `${avgCpu}%`, Icon: Cpu, color: '#398BFF' },
              { label: 'Memory', value: `${avgMem}%`, Icon: MemoryStick, color: '#28D9E8' },
              { label: 'Storage', value: `${avgStorage}%`, Icon: HardDrive, color: '#9275FF' },
              { label: 'Network', value: `${(totalNet / 1000).toFixed(1)} Gbps`, Icon: Network, color: '#32D69A' },
            ].map(({ label, value, Icon, color }) => (
              <div key={label} className="py-2.5 border-b border-subtle">
                <div className="flex items-center gap-1.5 text-[11.5px] text-secondary">
                  <Icon className="w-3.5 h-3.5" style={{ color }} />
                  <span>{label}</span>
                </div>
                <p className="mt-1 font-mono text-base font-semibold text-primary tabular-nums">{value}</p>
              </div>
            ))}
          </div>

          <div className="h-[205px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={INFRA_UTILIZATION_SERIES} margin={{ top: 4, right: 6, left: -18, bottom: 0 }}>
                <defs>
                  <linearGradient id="infra-cpu" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#398BFF" stopOpacity={0.22} />
                    <stop offset="100%" stopColor="#398BFF" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="infra-mem" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#28D9E8" stopOpacity={0.18} />
                    <stop offset="100%" stopColor="#28D9E8" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                <XAxis dataKey="time" tick={{ fill: axisColor, fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis domain={[0, 100]} unit="%" tick={{ fill: axisColor, fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={tooltipStyle} />
                <Area type="monotone" dataKey="memory" name="Memory %" stroke="#28D9E8" strokeWidth={1.8} fill="url(#infra-mem)" />
                <Area type="monotone" dataKey="cpu" name="CPU %" stroke="#398BFF" strokeWidth={2} fill="url(#infra-cpu)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Cost Intelligence */}
        <section className="xl:col-span-6 surface-card rounded-xl p-6 flex flex-col gap-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-[15px] font-semibold text-primary">Cost Intelligence</h2>
              <p className="text-xs text-secondary mt-0.5">Actual vs predicted monthly expenditure (simulated)</p>
            </div>
            <button
              onClick={() => setActivePage('cost')}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#398BFF] hover:underline whitespace-nowrap shrink-0"
            >
              Optimize
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div className="py-2.5 border-b border-subtle">
              <p className="text-[11.5px] text-secondary">Current spend</p>
              <p className="mt-1 font-mono text-base font-semibold text-primary tabular-nums">
                {formatCurrency(monthlySpend)}
              </p>
            </div>
            <div className="py-2.5 border-b border-subtle">
              <p className="text-[11.5px] text-secondary">Predicted EOM</p>
              <p className="mt-1 font-mono text-base font-semibold text-[#FFB84D] tabular-nums">
                {formatCurrency(predictedSpend)}
              </p>
            </div>
            <div className="py-2.5 border-b border-subtle">
              <p className="text-[11.5px] text-secondary">Est. savings</p>
              <p className="mt-1 font-mono text-base font-semibold text-[#32D69A] tabular-nums">
                {formatCurrency(potentialSavings)}
              </p>
            </div>
          </div>

          {/* Budget Utilization Bar */}
          <div>
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="text-secondary">
                Budget utilization ({formatCurrency(budget)} cap)
              </span>
              <span className="font-mono font-medium text-primary tabular-nums">{budgetPct}%</span>
            </div>
            <div className="h-2 rounded-full bg-black/10 dark:bg-white/[0.08] overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{
                  width: `${Math.min(100, budgetPct)}%`,
                  backgroundColor: budgetPct > 95 ? '#FF5C70' : budgetPct > 80 ? '#FFB84D' : '#398BFF',
                }}
              />
            </div>
          </div>

          <div className="h-[165px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={MONTHLY_COST_SERIES} margin={{ top: 4, right: 6, left: -12, bottom: 0 }} barGap={4}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                <XAxis dataKey="month" tick={{ fill: axisColor, fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis
                  tick={{ fill: axisColor, fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => `$${Math.round(v / 1000)}k`}
                />
                <Tooltip contentStyle={tooltipStyle} formatter={(v) => (v != null ? formatCurrency(Number(v)) : '—')} />
                <Bar dataKey="actual" name="Actual" fill="#398BFF" radius={[4, 4, 0, 0]} maxBarSize={24} />
                <Bar dataKey="predicted" name="Predicted" fill="#28D9E8" radius={[4, 4, 0, 0]} maxBarSize={24} opacity={0.7} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* Recent Security Events Table */}
      <section className="surface-card rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-subtle flex items-center justify-between gap-4">
          <div>
            <h2 className="text-[15px] font-semibold text-primary">Recent Security Events</h2>
            <p className="text-xs text-secondary mt-0.5">Latest anomalies correlated across cloud environments</p>
          </div>
          <button
            onClick={() => setActivePage('threats')}
            className="text-xs font-medium text-[#398BFF] hover:underline whitespace-nowrap shrink-0"
          >
            View all events
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[740px]">
            <thead>
              <tr className="border-b border-subtle text-[11.5px] font-medium text-muted">
                <th className="py-3 pl-6 pr-4">Event</th>
                <th className="py-3 px-4">Resource</th>
                <th className="py-3 px-4">Severity</th>
                <th className="py-3 px-4">Detection Time</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 pl-4 pr-6 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--cs-border)] text-[13px]">
              {filteredThreats.slice(0, 6).map((t) => (
                <tr
                  key={t.id}
                  className="hover:bg-black/[0.02] dark:hover:bg-white/[0.02] transition-colors"
                >
                  <td className="py-3.5 pl-6 pr-4">
                    <p className="font-medium text-primary">{t.title}</p>
                    <p className="text-[11.5px] text-muted font-mono mt-0.5">
                      {t.id} · {t.category}
                    </p>
                  </td>
                  <td className="py-3.5 px-4 font-mono text-xs text-secondary whitespace-nowrap">
                    {t.affectedResourceName}
                  </td>
                  <td className="py-3.5 px-4">
                    <SeverityLabel severity={t.severity} />
                  </td>
                  <td className="py-3.5 px-4 font-mono text-xs text-secondary tabular-nums whitespace-nowrap">
                    {t.relativeTime}
                  </td>
                  <td className="py-3.5 px-4">
                    <StatusLabel status={t.status} />
                  </td>
                  <td className="py-3.5 pl-4 pr-6 text-right">
                    <button
                      onClick={() => {
                        setSelectedThreatId(t.id);
                        setActivePage('threats');
                      }}
                      className="text-xs font-medium text-[#398BFF] hover:underline whitespace-nowrap"
                    >
                      Investigate
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
