import React, { useMemo, useState } from 'react';
import {
  Search,
  LayoutGrid,
  List,
  Share2,
  X,
  Server,
  Database,
  Shield,
  Globe,
  Cpu,
  ArrowUpDown,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { useCloud } from '../context/CloudContext';
import type { CloudResource, ResourceStatus } from '../types/cloud';
import { StatusLabel, EmptyState } from '../components/ui/Primitives';
import { formatCurrency } from '../utils/export';

type ViewMode = 'topology' | 'grid' | 'table';
type SortField = 'name' | 'cpu' | 'monthlyCost' | 'securityFindings';

const LAYER_X: Record<CloudResource['topologyLayer'], number> = {
  edge: 120,
  compute: 340,
  service: 530,
  data: 720,
  security: 920,
};

const LAYER_LABELS: { key: CloudResource['topologyLayer']; title: string }[] = [
  { key: 'edge', title: 'Edge & Ingress' },
  { key: 'compute', title: 'Compute' },
  { key: 'service', title: 'Services' },
  { key: 'data', title: 'Data Stores' },
  { key: 'security', title: 'Identity & Security' },
];

export const InfrastructurePage: React.FC = () => {
  const { filteredResources, theme } = useCloud();
  const [viewMode, setViewMode] = useState<ViewMode>('topology');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | ResourceStatus>('all');
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<SortField>('cpu');
  const [sortDesc, setSortDesc] = useState(true);
  const [selectedResource, setSelectedResource] = useState<CloudResource | null>(null);
  const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null);

  const resourceTypes = useMemo(
    () => Array.from(new Set(filteredResources.map((r) => r.type))).sort(),
    [filteredResources]
  );

  const visibleResources = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = filteredResources.filter((r) => {
      if (statusFilter !== 'all' && r.status !== statusFilter) return false;
      if (typeFilter !== 'all' && r.type !== typeFilter) return false;
      if (
        q &&
        !r.name.toLowerCase().includes(q) &&
        !r.id.toLowerCase().includes(q) &&
        !r.region.toLowerCase().includes(q) &&
        !r.owner.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
    return [...list].sort((a, b) => {
      const av = a[sortBy];
      const bv = b[sortBy];
      if (typeof av === 'string' && typeof bv === 'string') {
        return sortDesc ? bv.localeCompare(av) : av.localeCompare(bv);
      }
      return sortDesc ? Number(bv) - Number(av) : Number(av) - Number(bv);
    });
  }, [filteredResources, search, statusFilter, typeFilter, sortBy, sortDesc]);

  const toggleSort = (field: SortField) => {
    if (sortBy === field) setSortDesc((prev) => !prev);
    else {
      setSortBy(field);
      setSortDesc(true);
    }
  };

  // Compute interactive topology layout coordinates
  const topoLayout = useMemo(() => {
    const byLayer = new Map<CloudResource['topologyLayer'], CloudResource[]>();
    LAYER_LABELS.forEach((l) => byLayer.set(l.key, []));
    filteredResources.forEach((r) => {
      const arr = byLayer.get(r.topologyLayer) ?? [];
      arr.push(r);
      byLayer.set(r.topologyLayer, arr);
    });

    const nodePositions = new Map<string, { x: number; y: number; resource: CloudResource }>();
    byLayer.forEach((items, layer) => {
      const count = items.length;
      const height = 430;
      const spacing = Math.min(108, (height - 80) / Math.max(1, count));
      const startY = 230 - ((count - 1) * spacing) / 2;
      items.forEach((resource, idx) => {
        nodePositions.set(resource.id, {
          x: LAYER_X[layer],
          y: count === 1 ? 230 : startY + idx * spacing,
          resource,
        });
      });
    });

    const edges: { from: string; to: string; x1: number; y1: number; x2: number; y2: number; risky: boolean }[] = [];
    filteredResources.forEach((r) => {
      const src = nodePositions.get(r.id);
      if (!src) return;
      r.connectedTo.forEach((targetId) => {
        const dst = nodePositions.get(targetId);
        if (!dst) return;
        edges.push({
          from: r.id,
          to: targetId,
          x1: src.x,
          y1: src.y,
          x2: dst.x,
          y2: dst.y,
          risky: r.status === 'degraded' || r.status === 'warning' || dst.resource.status === 'degraded',
        });
      });
    });

    return { nodePositions, edges };
  }, [filteredResources]);

  const activeNodeId = hoveredNodeId ?? selectedResource?.id ?? null;

  const statusColor = (status: ResourceStatus) =>
    status === 'healthy'
      ? '#32D69A'
      : status === 'warning'
        ? '#FFB84D'
        : status === 'degraded'
          ? '#FF5C70'
          : '#6F8099';

  const layerIcon = (layer: CloudResource['topologyLayer']) => {
    if (layer === 'edge') return Globe;
    if (layer === 'compute') return Cpu;
    if (layer === 'data') return Database;
    if (layer === 'security') return Shield;
    return Server;
  };

  // Generate resource-specific historical series deterministically
  const getResourceSeries = (r: CloudResource) => {
    const baseCpu = r.cpu || 8;
    const baseMem = r.memory || 12;
    return ['00:00', '04:00', '08:00', '12:00', '16:00', '20:00', 'Now'].map((time, i) => ({
      time,
      cpu: Math.min(100, Math.max(2, Math.round(baseCpu + Math.sin(i + r.name.length) * 11))),
      memory: Math.min(100, Math.max(4, Math.round(baseMem + Math.cos(i + r.storage) * 7))),
    }));
  };

  const tooltipStyle = {
    backgroundColor: theme === 'dark' ? '#17253A' : '#FFFFFF',
    border: `1px solid ${theme === 'dark' ? 'rgba(155,170,192,0.2)' : 'rgba(15,23,42,0.12)'}`,
    borderRadius: '10px',
    fontSize: '12px',
    color: theme === 'dark' ? '#F4F7FC' : '#0B1220',
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-[26px] font-semibold tracking-tight text-primary">
            Infrastructure Monitoring
          </h1>
          <p className="mt-1 text-sm text-secondary">
            Connected cloud topology, live utilization, and resource configuration state.
          </p>
        </div>

        {/* View Mode Switcher */}
        <div className="inline-flex items-center p-1 rounded-lg surface-elevated self-start">
          {(
            [
              { id: 'topology', label: 'Topology', Icon: Share2 },
              { id: 'grid', label: 'Cards', Icon: LayoutGrid },
              { id: 'table', label: 'Table', Icon: List },
            ] as const
          ).map(({ id, label, Icon }) => (
            <button
              key={id}
              onClick={() => setViewMode(id)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                viewMode === id ? 'bg-[#398BFF] text-white' : 'text-secondary hover:text-primary'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Interactive Cloud Topology */}
      {viewMode === 'topology' && (
        <section className="surface-card rounded-xl p-5 sm:p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="text-[15px] font-semibold text-primary">Cloud Infrastructure Topology</h2>
              <p className="text-xs text-secondary mt-0.5">
                Hover to trace dependencies or click any resource node to inspect telemetry.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-4 text-[11.5px] text-secondary">
              <span className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-[#32D69A]" /> Healthy
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-[#FFB84D]" /> Warning
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-[#FF5C70]" /> Degraded
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-[#6F8099]" /> Idle
              </span>
            </div>
          </div>

          <div className="w-full overflow-x-auto rounded-lg border border-subtle bg-[#080D18]/4 dark:bg-[#080D18]/60">
            <svg
              viewBox="0 0 1040 460"
              className="w-full min-w-[780px] h-[440px] block select-none"
              role="img"
              aria-label="Interactive cloud infrastructure topology graph"
            >
              {/* Subtle column guidelines and headers */}
              {LAYER_LABELS.map((l) => (
                <g key={l.key}>
                  <line
                    x1={LAYER_X[l.key]}
                    y1={42}
                    x2={LAYER_X[l.key]}
                    y2={438}
                    stroke={theme === 'dark' ? 'rgba(155,170,192,0.06)' : 'rgba(15,23,42,0.05)'}
                    strokeDasharray="4 4"
                  />
                  <text
                    x={LAYER_X[l.key]}
                    y={26}
                    textAnchor="middle"
                    fill={theme === 'dark' ? '#9BAAC0' : '#4C5D75'}
                    fontSize="11.5"
                    fontWeight="600"
                    fontFamily="Plus Jakarta Sans, sans-serif"
                  >
                    {l.title}
                  </text>
                </g>
              ))}

              {/* Curved Connecting Edges */}
              {topoLayout.edges.map((e, i) => {
                const isHighlighted =
                  activeNodeId !== null && (e.from === activeNodeId || e.to === activeNodeId);
                const isDimmed = activeNodeId !== null && !isHighlighted;
                const midX = (e.x1 + e.x2) / 2;
                const d = `M ${e.x1} ${e.y1} C ${midX} ${e.y1}, ${midX} ${e.y2}, ${e.x2} ${e.y2}`;
                return (
                  <path
                    key={`${e.from}-${e.to}-${i}`}
                    d={d}
                    fill="none"
                    stroke={
                      isHighlighted
                        ? '#28D9E8'
                        : e.risky
                          ? '#FF5C70'
                          : theme === 'dark'
                            ? '#398BFF'
                            : '#398BFF'
                    }
                    strokeOpacity={isDimmed ? 0.08 : isHighlighted ? 0.95 : e.risky ? 0.5 : 0.28}
                    strokeWidth={isHighlighted ? 2.2 : e.risky ? 1.6 : 1.25}
                    strokeDasharray={e.risky && !isHighlighted ? '5 4' : undefined}
                    style={{ transition: 'stroke-opacity 160ms ease, stroke-width 160ms ease' }}
                  />
                );
              })}

              {/* Interactive Nodes */}
              {Array.from(topoLayout.nodePositions.values()).map(({ x, y, resource }) => {
                const color = statusColor(resource.status);
                const isActive = activeNodeId === resource.id;
                const isConnected =
                  activeNodeId !== null &&
                  topoLayout.edges.some(
                    (e) =>
                      (e.from === activeNodeId && e.to === resource.id) ||
                      (e.to === activeNodeId && e.from === resource.id)
                  );
                const isDimmed = activeNodeId !== null && !isActive && !isConnected;
                const boxW = 148;
                const boxH = 54;

                return (
                  <g
                    key={resource.id}
                    transform={`translate(${x - boxW / 2}, ${y - boxH / 2})`}
                    onMouseEnter={() => setHoveredNodeId(resource.id)}
                    onMouseLeave={() => setHoveredNodeId(null)}
                    onClick={() => setSelectedResource(resource)}
                    className="cursor-pointer"
                    opacity={isDimmed ? 0.35 : 1}
                    style={{ transition: 'opacity 160ms ease' }}
                  >
                    <rect
                      width={boxW}
                      height={boxH}
                      rx={10}
                      fill={theme === 'dark' ? (isActive ? '#17253A' : '#111D30') : isActive ? '#EAF0F7' : '#FFFFFF'}
                      stroke={isActive ? '#28D9E8' : resource.status === 'degraded' ? '#FF5C70' : theme === 'dark' ? 'rgba(155,170,192,0.22)' : 'rgba(15,23,42,0.14)'}
                      strokeWidth={isActive ? 1.8 : 1}
                    />
                    <circle cx={15} cy={20} r={4} fill={color} />
                    <text
                      x={26}
                      y={24}
                      fill={theme === 'dark' ? '#F4F7FC' : '#0B1220'}
                      fontSize="11.5"
                      fontWeight="600"
                      fontFamily="Manrope, sans-serif"
                    >
                      {resource.name.length > 16 ? resource.name.slice(0, 15) + '…' : resource.name}
                    </text>
                    <text
                      x={14}
                      y={42}
                      fill={theme === 'dark' ? '#9BAAC0' : '#4C5D75'}
                      fontSize="10"
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {resource.type} · {resource.cpu > 0 ? `CPU ${resource.cpu}%` : resource.region}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </section>
      )}

      {/* Search & Filter Toolbar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5 flex-1">
          <div className="relative flex-1 min-w-[220px] max-w-sm">
            <Search className="w-4 h-4 text-muted absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search resources, IDs, regions..."
              className="w-full h-9 pl-9 pr-3 rounded-lg surface-elevated text-xs text-primary placeholder:text-muted focus:outline-none"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | ResourceStatus)}
            aria-label="Filter by status"
            className="h-9 px-3 rounded-lg surface-elevated text-xs font-medium text-primary cursor-pointer"
          >
            <option value="all">All Statuses</option>
            <option value="healthy">Healthy</option>
            <option value="warning">Warning</option>
            <option value="degraded">Degraded</option>
            <option value="idle">Idle</option>
          </select>

          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            aria-label="Filter by type"
            className="h-9 px-3 rounded-lg surface-elevated text-xs font-medium text-primary cursor-pointer"
          >
            <option value="all">All Resource Types</option>
            {resourceTypes.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>

        <p className="text-xs text-muted tabular-nums">
          Showing {visibleResources.length} of {filteredResources.length} resources
        </p>
      </div>

      {/* Cards Grid View */}
      {viewMode === 'grid' && (
        visibleResources.length === 0 ? (
          <div className="surface-card rounded-xl">
            <EmptyState
              icon={Server}
              title="No resources match your filters"
              description="Try clearing the search query or switching status filters."
              actionLabel="Reset filters"
              onAction={() => {
                setSearch('');
                setStatusFilter('all');
                setTypeFilter('all');
              }}
            />
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {visibleResources.map((r) => {
              const Icon = layerIcon(r.topologyLayer);
              return (
                <button
                  key={r.id}
                  onClick={() => setSelectedResource(r)}
                  className="surface-card surface-card-interactive rounded-xl p-5 text-left flex flex-col gap-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-lg surface-elevated flex items-center justify-center text-[#398BFF] shrink-0">
                        <Icon className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <h3 className="text-sm font-semibold text-primary truncate">{r.name}</h3>
                        <p className="text-[11px] font-mono text-muted truncate">{r.id}</p>
                      </div>
                    </div>
                    <StatusLabel status={r.status} />
                  </div>

                  <div className="flex items-center gap-2 text-[11.5px] text-secondary">
                    <span>{r.provider}</span>
                    <span>·</span>
                    <span>{r.type}</span>
                    <span>·</span>
                    <span className="font-mono">{r.region}</span>
                  </div>

                  <div className="grid grid-cols-3 gap-3 pt-3 border-t border-subtle text-xs">
                    <div>
                      <p className="text-muted text-[11px]">CPU</p>
                      <p className="font-mono font-medium text-primary tabular-nums mt-0.5">
                        {r.cpu > 0 ? `${r.cpu}%` : '—'}
                      </p>
                    </div>
                    <div>
                      <p className="text-muted text-[11px]">Memory</p>
                      <p className="font-mono font-medium text-primary tabular-nums mt-0.5">
                        {r.memory > 0 ? `${r.memory}%` : '—'}
                      </p>
                    </div>
                    <div>
                      <p className="text-muted text-[11px]">Monthly</p>
                      <p className="font-mono font-medium text-primary tabular-nums mt-0.5">
                        {formatCurrency(r.monthlyCost)}
                      </p>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )
      )}

      {/* Table View (also shown below Topology for quick lookup) */}
      {(viewMode === 'table' || viewMode === 'topology') && (
        <section className="surface-card rounded-xl overflow-hidden">
          {visibleResources.length === 0 ? (
            <EmptyState
              icon={Server}
              title="No matching resources"
              description="Adjust your search or status filter to inspect cloud inventory."
              actionLabel="Reset filters"
              onAction={() => {
                setSearch('');
                setStatusFilter('all');
                setTypeFilter('all');
              }}
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[820px]">
                <thead>
                  <tr className="border-b border-subtle text-[11.5px] font-medium text-muted">
                    <th className="py-3 pl-6 pr-3">
                      <button onClick={() => toggleSort('name')} className="inline-flex items-center gap-1 hover:text-primary">
                        Resource <ArrowUpDown className="w-3 h-3" />
                      </button>
                    </th>
                    <th className="py-3 px-3">Type / Region</th>
                    <th className="py-3 px-3">Status</th>
                    <th className="py-3 px-3 text-right">
                      <button onClick={() => toggleSort('cpu')} className="inline-flex items-center gap-1 hover:text-primary">
                        CPU <ArrowUpDown className="w-3 h-3" />
                      </button>
                    </th>
                    <th className="py-3 px-3 text-right">Memory</th>
                    <th className="py-3 px-3 text-right">Network</th>
                    <th className="py-3 px-3 text-right">
                      <button onClick={() => toggleSort('securityFindings')} className="inline-flex items-center gap-1 hover:text-primary">
                        Findings <ArrowUpDown className="w-3 h-3" />
                      </button>
                    </th>
                    <th className="py-3 pl-3 pr-6 text-right">
                      <button onClick={() => toggleSort('monthlyCost')} className="inline-flex items-center gap-1 hover:text-primary">
                        Est. Cost <ArrowUpDown className="w-3 h-3" />
                      </button>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--cs-border)] text-[13px]">
                  {visibleResources.map((r) => (
                    <tr
                      key={r.id}
                      onClick={() => setSelectedResource(r)}
                      className="cursor-pointer hover:bg-black/[0.02] dark:hover:bg-white/[0.02] transition-colors"
                    >
                      <td className="py-3 pl-6 pr-3">
                        <p className="font-medium text-primary">{r.name}</p>
                        <p className="text-[11px] font-mono text-muted">{r.id}</p>
                      </td>
                      <td className="py-3 px-3 text-xs text-secondary whitespace-nowrap">
                        {r.provider} · {r.type} · <span className="font-mono">{r.region}</span>
                      </td>
                      <td className="py-3 px-3">
                        <StatusLabel status={r.status} />
                      </td>
                      <td className="py-3 px-3 text-right font-mono text-xs tabular-nums text-primary">
                        {r.cpu > 0 ? `${r.cpu}%` : '—'}
                      </td>
                      <td className="py-3 px-3 text-right font-mono text-xs tabular-nums text-secondary">
                        {r.memory > 0 ? `${r.memory}%` : '—'}
                      </td>
                      <td className="py-3 px-3 text-right font-mono text-xs tabular-nums text-secondary">
                        {r.networkMbps} Mbps
                      </td>
                      <td className={`py-3 px-3 text-right font-mono text-xs tabular-nums font-medium ${r.securityFindings > 0 ? 'text-[#FFB84D]' : 'text-muted'}`}>
                        {r.securityFindings}
                      </td>
                      <td className="py-3 pl-3 pr-6 text-right font-mono text-xs tabular-nums text-primary">
                        {formatCurrency(r.monthlyCost)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {/* Resource Detail Drawer */}
      {selectedResource && (
        <div
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-[1px] flex justify-end"
          onClick={() => setSelectedResource(null)}
        >
          <aside
            className="w-full max-w-lg h-full surface-panel border-l border-subtle p-6 overflow-y-auto animate-drawer-in flex flex-col gap-6"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-label={`Resource details for ${selectedResource.name}`}
          >
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0">
                <p className="text-[11px] font-mono text-muted">{selectedResource.id}</p>
                <h2 className="mt-1 text-lg font-semibold text-primary truncate">
                  {selectedResource.name}
                </h2>
                <div className="mt-1.5 flex items-center gap-2 text-xs text-secondary">
                  <span>{selectedResource.provider}</span>
                  <span>·</span>
                  <span>{selectedResource.type}</span>
                  <span>·</span>
                  <StatusLabel status={selectedResource.status} />
                </div>
              </div>
              <button
                onClick={() => setSelectedResource(null)}
                className="p-1.5 rounded-lg text-muted hover:text-primary surface-elevated"
                aria-label="Close drawer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-4 py-4 border-y border-subtle text-xs">
              <div>
                <p className="text-muted">Region</p>
                <p className="mt-1 font-mono text-primary">{selectedResource.region}</p>
              </div>
              <div>
                <p className="text-muted">Owner Team</p>
                <p className="mt-1 text-primary font-medium">{selectedResource.owner}</p>
              </div>
              <div>
                <p className="text-muted">Endpoint / ARN</p>
                <p className="mt-1 font-mono text-primary break-all text-[11px]">
                  {selectedResource.ipOrEndpoint}
                </p>
              </div>
              <div>
                <p className="text-muted">Monthly Cost (Est.)</p>
                <p className="mt-1 font-mono text-primary tabular-nums font-medium">
                  {formatCurrency(selectedResource.monthlyCost)}
                </p>
              </div>
            </div>

            <div>
              <h3 className="text-xs font-semibold text-primary mb-3">
                Historical Performance (24h Simulated)
              </h3>
              <div className="h-[190px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={getResourceSeries(selectedResource)} margin={{ top: 6, right: 6, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke={theme === 'dark' ? 'rgba(155,170,192,0.08)' : 'rgba(15,23,42,0.07)'} vertical={false} />
                    <XAxis dataKey="time" tick={{ fill: '#6F8099', fontSize: 11 }} axisLine={false} tickLine={false} />
                    <YAxis domain={[0, 100]} unit="%" tick={{ fill: '#6F8099', fontSize: 11 }} axisLine={false} tickLine={false} />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Area type="monotone" dataKey="cpu" name="CPU %" stroke="#398BFF" strokeWidth={2} fill="#398BFF" fillOpacity={0.14} />
                    <Area type="monotone" dataKey="memory" name="Memory %" stroke="#28D9E8" strokeWidth={1.8} fill="#28D9E8" fillOpacity={0.1} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="surface-elevated rounded-lg p-3">
                <p className="text-muted">Storage Allocation</p>
                <p className="mt-1 font-mono text-base font-semibold text-primary tabular-nums">
                  {selectedResource.storage}%
                </p>
              </div>
              <div className="surface-elevated rounded-lg p-3">
                <p className="text-muted">Network Throughput</p>
                <p className="mt-1 font-mono text-base font-semibold text-primary tabular-nums">
                  {selectedResource.networkMbps} Mbps
                </p>
              </div>
            </div>

            <div>
              <h3 className="text-xs font-semibold text-primary mb-2">Tags & Connected Nodes</h3>
              <p className="text-xs text-secondary font-mono">
                {selectedResource.tags.join(' · ')}
              </p>
              {selectedResource.connectedTo.length > 0 && (
                <p className="mt-2 text-xs text-muted">
                  Downstream connections: {selectedResource.connectedTo.join(', ')}
                </p>
              )}
            </div>
          </aside>
        </div>
      )}
    </div>
  );
};
