import React, { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { Cpu, MemoryStick, HardDrive, Network } from 'lucide-react';
import { useCloud } from '../context/CloudContext';
import { INFRA_UTILIZATION_SERIES } from '../data/cloudData';
import { StatusLabel } from '../components/ui/Primitives';

export const ResourceMonitoringPage: React.FC = () => {
  const { filteredResources, theme } = useCloud();
  const [selectedId, setSelectedId] = useState<string>('all');
  const [windowKey, setWindowKey] = useState<'6h' | '24h' | '7d'>('24h');

  const axisColor = theme === 'dark' ? '#6F8099' : '#64748B';
  const gridColor = theme === 'dark' ? 'rgba(155,170,192,0.08)' : 'rgba(15,23,42,0.07)';
  const tooltipStyle = {
    backgroundColor: theme === 'dark' ? '#17253A' : '#FFFFFF',
    border: `1px solid ${theme === 'dark' ? 'rgba(155,170,192,0.2)' : 'rgba(15,23,42,0.12)'}`,
    borderRadius: '10px',
    fontSize: '12px',
    color: theme === 'dark' ? '#F4F7FC' : '#0B1220',
  };

  const computeResources = useMemo(
    () => filteredResources.filter((r) => r.cpu > 0 || r.networkMbps > 50),
    [filteredResources]
  );

  const selectedResource = filteredResources.find((r) => r.id === selectedId) ?? null;

  const series = useMemo(() => {
    const scale = windowKey === '6h' ? 0.92 : windowKey === '7d' ? 1.08 : 1;
    if (!selectedResource) {
      return INFRA_UTILIZATION_SERIES.map((p) => ({
        ...p,
        cpu: Math.min(100, Math.round(p.cpu * scale)),
        memory: Math.min(100, Math.round(p.memory * scale)),
        network: Math.round(p.network * scale),
      }));
    }
    return INFRA_UTILIZATION_SERIES.map((p, idx) => ({
      time: p.time,
      cpu: Math.min(100, Math.max(2, Math.round((selectedResource.cpu || 6) + Math.sin(idx * 1.1) * 9))),
      memory: Math.min(100, Math.max(4, Math.round((selectedResource.memory || 12) + Math.cos(idx * 0.9) * 6))),
      storage: selectedResource.storage,
      network: Math.max(8, Math.round(selectedResource.networkMbps * (0.7 + (idx % 3) * 0.18))),
    }));
  }, [selectedResource, windowKey]);

  const cpuBarData = useMemo(
    () =>
      [...computeResources]
        .sort((a, b) => b.cpu - a.cpu)
        .slice(0, 7)
        .map((r) => ({ name: r.name.replace(/-/g, ' ').slice(0, 14), cpu: r.cpu, memory: r.memory })),
    [computeResources]
  );

  const last = series[series.length - 1];

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-[26px] font-semibold tracking-tight text-primary">
            Resource Monitoring
          </h1>
          <p className="mt-1 text-sm text-secondary">
            Time-series compute, memory, storage, and egress telemetry across active workloads.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={selectedId}
            onChange={(e) => setSelectedId(e.target.value)}
            aria-label="Select resource scope"
            className="h-9 px-3 rounded-lg surface-elevated text-xs font-medium text-primary cursor-pointer"
          >
            <option value="all">Fleet Aggregate ({filteredResources.length})</option>
            {filteredResources.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name} ({r.type})
              </option>
            ))}
          </select>

          <div className="inline-flex items-center p-1 rounded-lg surface-elevated">
            {(['6h', '24h', '7d'] as const).map((k) => (
              <button
                key={k}
                onClick={() => setWindowKey(k)}
                className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                  windowKey === k ? 'bg-[#398BFF] text-white' : 'text-secondary hover:text-primary'
                }`}
              >
                {k}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Live Telemetry Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {[
          { label: 'CPU Utilization', value: `${last.cpu}%`, Icon: Cpu, color: '#398BFF', sub: last.cpu > 80 ? 'High saturation' : 'Within nominal envelope' },
          { label: 'Memory Usage', value: `${last.memory}%`, Icon: MemoryStick, color: '#28D9E8', sub: 'Allocated heap & cache' },
          { label: 'Storage Consumed', value: `${last.storage}%`, Icon: HardDrive, color: '#9275FF', sub: 'Block & object volumes' },
          { label: 'Network Traffic', value: `${last.network} Mbps`, Icon: Network, color: '#32D69A', sub: 'Ingress + egress aggregate' },
        ].map(({ label, value, Icon, color, sub }) => (
          <div key={label} className="surface-card rounded-xl p-5 flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-medium text-secondary">{label}</p>
              <p className="mt-2 font-mono text-2xl font-semibold text-primary tabular-nums">{value}</p>
              <p className="mt-1 text-[11.5px] text-muted">{sub}</p>
            </div>
            <div className="w-9 h-9 rounded-lg surface-elevated flex items-center justify-center" style={{ color }}>
              <Icon className="w-[18px] h-[18px]" />
            </div>
          </div>
        ))}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        <section className="surface-card rounded-xl p-6">
          <h2 className="text-[15px] font-semibold text-primary">CPU & Memory Profile</h2>
          <p className="text-xs text-secondary mt-0.5 mb-5">Simulated CloudWatch sampling · {windowKey}</p>
          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={series} margin={{ top: 6, right: 8, left: -18, bottom: 0 }}>
                <defs>
                  <linearGradient id="mon-cpu" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#398BFF" stopOpacity={0.28} />
                    <stop offset="100%" stopColor="#398BFF" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="mon-mem" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#28D9E8" stopOpacity={0.2} />
                    <stop offset="100%" stopColor="#28D9E8" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                <XAxis dataKey="time" tick={{ fill: axisColor, fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis domain={[0, 100]} unit="%" tick={{ fill: axisColor, fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={tooltipStyle} />
                <Area type="monotone" dataKey="cpu" name="CPU %" stroke="#398BFF" strokeWidth={2} fill="url(#mon-cpu)" />
                <Area type="monotone" dataKey="memory" name="Memory %" stroke="#28D9E8" strokeWidth={2} fill="url(#mon-mem)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="surface-card rounded-xl p-6">
          <h2 className="text-[15px] font-semibold text-primary">Network Throughput</h2>
          <p className="text-xs text-secondary mt-0.5 mb-5">Inbound & outbound flow rate (Mbps)</p>
          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={series} margin={{ top: 6, right: 8, left: -12, bottom: 0 }}>
                <defs>
                  <linearGradient id="mon-net" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#32D69A" stopOpacity={0.26} />
                    <stop offset="100%" stopColor="#32D69A" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                <XAxis dataKey="time" tick={{ fill: axisColor, fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: axisColor, fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={tooltipStyle} />
                <Area type="monotone" dataKey="network" name="Throughput (Mbps)" stroke="#32D69A" strokeWidth={2} fill="url(#mon-net)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* Workload Saturation Comparison */}
      <section className="surface-card rounded-xl p-6">
        <h2 className="text-[15px] font-semibold text-primary">Top Compute Utilization</h2>
        <p className="text-xs text-secondary mt-0.5 mb-5">Comparing peak CPU and memory pressure by workload</p>
        <div className="h-[250px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={cpuBarData} margin={{ top: 4, right: 12, left: -18, bottom: 0 }} barGap={6}>
              <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
              <XAxis dataKey="name" tick={{ fill: axisColor, fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis domain={[0, 100]} unit="%" tick={{ fill: axisColor, fontSize: 11 }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={tooltipStyle} />
              <Bar dataKey="cpu" name="CPU %" fill="#398BFF" radius={[4, 4, 0, 0]} maxBarSize={26} />
              <Bar dataKey="memory" name="Memory %" fill="#9275FF" radius={[4, 4, 0, 0]} maxBarSize={26} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="mt-6 pt-5 border-t border-subtle overflow-x-auto">
          <table className="w-full text-left min-w-[640px]">
            <thead>
              <tr className="text-[11.5px] text-muted border-b border-subtle">
                <th className="py-2.5 pr-4">Workload</th>
                <th className="py-2.5 px-3">Region</th>
                <th className="py-2.5 px-3">Status</th>
                <th className="py-2.5 px-3 text-right">CPU</th>
                <th className="py-2.5 px-3 text-right">Memory</th>
                <th className="py-2.5 pl-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--cs-border)] text-xs">
              {computeResources.map((r) => (
                <tr key={r.id} className="hover:bg-black/[0.02] dark:hover:bg-white/[0.02]">
                  <td className="py-3 pr-4 font-medium text-primary">{r.name}</td>
                  <td className="py-3 px-3 font-mono text-secondary">{r.region}</td>
                  <td className="py-3 px-3">
                    <StatusLabel status={r.status} />
                  </td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums text-primary">{r.cpu}%</td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums text-secondary">{r.memory}%</td>
                  <td className="py-3 pl-3 text-right">
                    <button
                      onClick={() => setSelectedId(r.id)}
                      className="text-[#398BFF] font-medium hover:underline"
                    >
                      Inspect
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
