import React, { useMemo } from 'react';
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
import { CircleDollarSign, TrendingUp, Wallet, Sparkles, AlertTriangle, Check } from 'lucide-react';
import { useCloud } from '../context/CloudContext';
import { MONTHLY_COST_SERIES, DAILY_COST_SERIES, SERVICE_COST_BREAKDOWN } from '../data/cloudData';
import { formatCurrency } from '../utils/export';

export const CostOptimizationPage: React.FC = () => {
  const { filteredResources, filteredCostRecs, updateCostRecStatus, theme, env } = useCloud();

  const currentSpend = useMemo(
    () => filteredResources.reduce((acc, r) => acc + r.monthlyCost, 0),
    [filteredResources]
  );
  const appliedSavings = useMemo(
    () => filteredCostRecs.filter((c) => c.status === 'applied').reduce((s, c) => s + c.estimatedSavings, 0),
    [filteredCostRecs]
  );
  const potentialSavings = useMemo(
    () => filteredCostRecs.filter((c) => c.status === 'pending').reduce((s, c) => s + c.estimatedSavings, 0),
    [filteredCostRecs]
  );
  const budget = env === 'staging' ? 5000 : env === 'production' ? 24000 : 28000;
  const predictedSpend = Math.max(0, (env === 'staging' ? 3890 : env === 'production' ? 25530 : 29420) - appliedSavings);
  const utilizationPct = Math.min(120, Math.round((currentSpend / budget) * 100));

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
          AI Cost Optimization
        </h1>
        <p className="mt-1 text-sm text-secondary">
          Spending forecasts and right-sizing recommendations based on simulated billing telemetry.
        </p>
      </div>

      {/* Spending Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {[
          { label: 'Current Monthly Spend', value: formatCurrency(currentSpend), sub: 'Simulated billing MTD', Icon: CircleDollarSign, color: '#398BFF' },
          { label: 'Predicted Expenditure', value: formatCurrency(predictedSpend), sub: 'AI forecast (month-end)', Icon: TrendingUp, color: predictedSpend > budget ? '#FF5C70' : '#FFB84D' },
          { label: 'Monthly Budget', value: formatCurrency(budget), sub: `${utilizationPct}% utilized`, Icon: Wallet, color: '#28D9E8' },
          { label: 'Potential Savings', value: formatCurrency(potentialSavings), sub: appliedSavings > 0 ? `${formatCurrency(appliedSavings)} already queued` : 'Across pending actions', Icon: Sparkles, color: '#32D69A' },
        ].map(({ label, value, sub, Icon, color }) => (
          <div key={label} className="surface-card rounded-xl p-5 flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-medium text-secondary">{label}</p>
              <p className="mt-2 font-[var(--font-display)] text-2xl sm:text-[28px] font-semibold text-primary tabular-nums leading-none">
                {value}
              </p>
              <p className="mt-2 text-[11.5px] text-muted">{sub}</p>
            </div>
            <div className="w-9 h-9 rounded-lg surface-elevated flex items-center justify-center shrink-0" style={{ color }}>
              <Icon className="w-[18px] h-[18px]" />
            </div>
          </div>
        ))}
      </div>

      {/* Unusual Spending Notice */}
      {predictedSpend > budget && (
        <div className="surface-card rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-4 h-4 text-[#FFB84D] mt-0.5 shrink-0" />
            <div className="text-xs">
              <p className="font-semibold text-primary">Unusual spending alert · Simulated Forecast</p>
              <p className="text-secondary mt-0.5">
                Projected expenditure is {formatCurrency(predictedSpend - budget)} above the {formatCurrency(budget)} cap due to elevated EC2 worker utilization (api-worker-node-04) and S3 egress volume.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Charts Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <section className="xl:col-span-7 surface-card rounded-xl p-6">
          <h2 className="text-[15px] font-semibold text-primary">Monthly Spend & Forecast</h2>
          <p className="text-xs text-secondary mt-0.5 mb-5">Actual vs predicted values (simulated AWS billing)</p>
          <div className="h-[250px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={MONTHLY_COST_SERIES} margin={{ top: 4, right: 8, left: -8, bottom: 0 }} barGap={4}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                <XAxis dataKey="month" tick={{ fill: axisColor, fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: axisColor, fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={(v) => `$${Math.round(v / 1000)}k`} />
                <Tooltip contentStyle={tooltipStyle} formatter={(v) => (v != null ? formatCurrency(Number(v)) : 'Forecast only')} />
                <Bar dataKey="actual" name="Actual Spend" fill="#398BFF" radius={[4, 4, 0, 0]} maxBarSize={24} />
                <Bar dataKey="predicted" name="Predicted Spend" fill="#28D9E8" radius={[4, 4, 0, 0]} maxBarSize={24} opacity={0.75} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="xl:col-span-5 surface-card rounded-xl p-6 flex flex-col justify-between">
          <div>
            <h2 className="text-[15px] font-semibold text-primary">Service-Wise Spending</h2>
            <p className="text-xs text-secondary mt-0.5">Distribution across primary cloud services</p>
          </div>
          <div className="h-[180px] w-full my-2">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={SERVICE_COST_BREAKDOWN}
                  dataKey="spend"
                  nameKey="service"
                  cx="50%"
                  cy="50%"
                  innerRadius={48}
                  outerRadius={72}
                  paddingAngle={3}
                  stroke="none"
                >
                  {SERVICE_COST_BREAKDOWN.map((s) => (
                    <Cell key={s.service} fill={s.color} />
                  ))}
                </Pie>
                <Tooltip contentStyle={tooltipStyle} formatter={(v) => formatCurrency(Number(v))} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="space-y-1.5 text-xs">
            {SERVICE_COST_BREAKDOWN.map((s) => (
              <div key={s.service} className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-secondary">
                  <span className="w-2.5 h-2.5 rounded-sm shrink-0" style={{ backgroundColor: s.color }} />
                  {s.service}
                </span>
                <span className="font-mono text-primary tabular-nums">{formatCurrency(s.spend)}</span>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Daily Burn Curve + Budget Progress */}
      <section className="surface-card rounded-xl p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-5">
          <div>
            <h2 className="text-[15px] font-semibold text-primary">Daily Expenditure vs Baseline</h2>
            <p className="text-xs text-secondary mt-0.5">Recent daily spend trajectory against predicted baseline</p>
          </div>
          <span className="text-xs font-mono text-secondary tabular-nums">
            Budget utilization: <strong className="text-primary">{utilizationPct}%</strong>
          </span>
        </div>
        <div className="h-[200px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={DAILY_COST_SERIES} margin={{ top: 4, right: 8, left: -10, bottom: 0 }}>
              <defs>
                <linearGradient id="daily-cost" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#9275FF" stopOpacity={0.28} />
                  <stop offset="100%" stopColor="#9275FF" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
              <XAxis dataKey="day" tick={{ fill: axisColor, fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: axisColor, fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={(v) => `$${v}`} />
              <Tooltip contentStyle={tooltipStyle} formatter={(v) => formatCurrency(Number(v))} />
              <Area type="monotone" dataKey="forecast" name="Baseline Forecast" stroke="#28D9E8" strokeWidth={1.6} strokeDasharray="4 4" fill="none" />
              <Area type="monotone" dataKey="cost" name="Actual Daily Spend" stroke="#9275FF" strokeWidth={2} fill="url(#daily-cost)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* Optimization Recommendations */}
      <section className="surface-card rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-subtle">
          <h2 className="text-[15px] font-semibold text-primary">Optimization Recommendations</h2>
          <p className="text-xs text-secondary mt-0.5">Actionable right-sizing and idle resource suggestions</p>
        </div>
        <div className="divide-y divide-[var(--cs-border)]">
          {filteredCostRecs.map((rec) => (
            <div key={rec.id} className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="space-y-1 max-w-2xl">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="font-mono font-medium text-primary">{rec.resourceName}</span>
                  <span className="text-muted">·</span>
                  <span className="text-secondary">{rec.service}</span>
                  <span className="text-muted">·</span>
                  <span className="text-[#28D9E8] font-medium">{rec.confidence} confidence</span>
                </div>
                <h3 className="text-sm font-semibold text-primary">{rec.suggestion}</h3>
                <p className="text-xs text-secondary leading-relaxed">{rec.rationale}</p>
              </div>

              <div className="flex flex-wrap items-center gap-5 shrink-0">
                <div className="text-right">
                  <p className="text-[11px] text-muted">Current / Savings</p>
                  <p className="font-mono text-xs tabular-nums">
                    <span className="text-secondary">{formatCurrency(rec.currentMonthlyCost)}</span>
                    <span className="text-muted"> → </span>
                    <span className="text-[#32D69A] font-semibold">-{formatCurrency(rec.estimatedSavings)}/mo</span>
                  </p>
                </div>

                {rec.status === 'pending' ? (
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => updateCostRecStatus(rec.id, 'applied')}
                      className="px-3.5 py-1.5 rounded-lg bg-[#398BFF] hover:bg-[#2F7CEB] text-white text-xs font-medium whitespace-nowrap"
                    >
                      Apply Plan
                    </button>
                    <button
                      onClick={() => updateCostRecStatus(rec.id, 'dismissed')}
                      className="px-3 py-1.5 rounded-lg surface-elevated text-secondary hover:text-primary text-xs font-medium whitespace-nowrap"
                    >
                      Dismiss
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    <span className={`inline-flex items-center gap-1 text-xs font-medium ${rec.status === 'applied' ? 'text-[#32D69A]' : 'text-muted'}`}>
                      {rec.status === 'applied' && <Check className="w-3.5 h-3.5" />}
                      {rec.status === 'applied' ? 'Queued' : 'Dismissed'}
                    </span>
                    <button
                      onClick={() => updateCostRecStatus(rec.id, 'pending')}
                      className="text-xs text-[#398BFF] hover:underline"
                    >
                      Undo
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
