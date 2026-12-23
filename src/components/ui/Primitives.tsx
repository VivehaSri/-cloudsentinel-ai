import React from 'react';
import {
  AlertOctagon,
  AlertTriangle,
  Info,
  ShieldCheck,
  CheckCircle2,
  X,
  ArrowUpRight,
  ArrowDownRight,
} from 'lucide-react';
import { ResponsiveContainer, AreaChart, Area } from 'recharts';
import type { Severity, ResourceStatus, ThreatStatus, AlertStatus, VulnStatus } from '../../types/cloud';

// Clean unboxed severity label (color paired with icon + text label, no candy pill boxes)
export const SeverityLabel: React.FC<{ severity: Severity }> = ({ severity }) => {
  const map: Record<Severity, { label: string; color: string; Icon: React.FC<{ className?: string }> }> = {
    critical: { label: 'Critical', color: 'text-[#FF5C70]', Icon: AlertOctagon },
    high: { label: 'High', color: 'text-[#FFB84D]', Icon: AlertTriangle },
    medium: { label: 'Medium', color: 'text-[#398BFF]', Icon: Info },
    low: { label: 'Low', color: 'text-[#32D69A]', Icon: ShieldCheck },
  };
  const { label, color, Icon } = map[severity];
  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap shrink-0 ${color}`}>
      <Icon className="w-3.5 h-3.5 shrink-0" />
      {label}
    </span>
  );
};

// Clean unboxed status label
export const StatusLabel: React.FC<{
  status: ResourceStatus | ThreatStatus | AlertStatus | VulnStatus;
}> = ({ status }) => {
  const styles: Record<string, { label: string; color: string }> = {
    healthy: { label: 'Healthy', color: 'text-[#32D69A]' },
    warning: { label: 'Warning', color: 'text-[#FFB84D]' },
    degraded: { label: 'Degraded', color: 'text-[#FF5C70]' },
    idle: { label: 'Idle', color: 'text-secondary' },
    open: { label: 'Open', color: 'text-[#FF5C70]' },
    investigating: { label: 'Investigating', color: 'text-[#FFB84D]' },
    contained: { label: 'Contained', color: 'text-[#28D9E8]' },
    resolved: { label: 'Resolved', color: 'text-[#32D69A]' },
    active: { label: 'Active', color: 'text-[#FF5C70]' },
    acknowledged: { label: 'Acknowledged', color: 'text-[#FFB84D]' },
    in_progress: { label: 'In Progress', color: 'text-[#398BFF]' },
    remediated: { label: 'Remediated', color: 'text-[#32D69A]' },
    accepted: { label: 'Risk Accepted', color: 'text-secondary' },
  };
  const entry = styles[status] ?? { label: status, color: 'text-secondary' };
  return (
    <span className={`text-xs font-medium whitespace-nowrap shrink-0 ${entry.color}`}>
      {entry.label}
    </span>
  );
};

interface MetricCardProps {
  label: string;
  value: string;
  delta: string;
  deltaPositive: boolean;
  comparison: string;
  icon: React.FC<{ className?: string }>;
  accentColor: string;
  sparkData: number[];
  onClick?: () => void;
}

export const MetricCard: React.FC<MetricCardProps> = ({
  label,
  value,
  delta,
  deltaPositive,
  comparison,
  icon: Icon,
  accentColor,
  sparkData,
  onClick,
}) => {
  const chartData = sparkData.map((v, idx) => ({ idx, v }));
  const gradId = `spark-${label.replace(/\s+/g, '-').toLowerCase()}`;

  return (
    <div
      onClick={onClick}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={onClick ? (e) => e.key === 'Enter' && onClick() : undefined}
      className={`surface-card rounded-xl p-5 flex flex-col justify-between gap-4 ${
        onClick ? 'surface-card-interactive cursor-pointer text-left' : ''
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[13px] font-medium text-secondary truncate">{label}</p>
          <p className="mt-2 font-[var(--font-display)] text-[28px] leading-none font-semibold tracking-tight text-primary tabular-nums">
            {value}
          </p>
        </div>
        <div
          className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0 surface-elevated"
          style={{ color: accentColor }}
        >
          <Icon className="w-[18px] h-[18px]" />
        </div>
      </div>

      <div className="flex items-end justify-between gap-3">
        <div className="min-w-0">
          <span
            className={`inline-flex items-center gap-0.5 text-xs font-semibold tabular-nums ${
              deltaPositive ? 'text-[#32D69A]' : 'text-[#FF5C70]'
            }`}
          >
            {deltaPositive ? (
              <ArrowUpRight className="w-3.5 h-3.5" />
            ) : (
              <ArrowDownRight className="w-3.5 h-3.5" />
            )}
            {delta}
          </span>
          <p className="text-[11.5px] text-muted mt-0.5 truncate">{comparison}</p>
        </div>

        <div className="w-[84px] h-[34px] shrink-0">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData} margin={{ top: 2, right: 0, left: 0, bottom: 2 }}>
              <defs>
                <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={accentColor} stopOpacity={0.28} />
                  <stop offset="100%" stopColor={accentColor} stopOpacity={0} />
                </linearGradient>
              </defs>
              <Area
                type="monotone"
                dataKey="v"
                stroke={accentColor}
                strokeWidth={1.7}
                fill={`url(#${gradId})`}
                isAnimationActive={false}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};

interface ConfirmModalProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export const ConfirmModal: React.FC<ConfirmModalProps> = ({
  open,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  destructive = false,
  onConfirm,
  onCancel,
}) => {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-[2px]"
      onClick={onCancel}
    >
      <div
        className="surface-card animate-modal-in w-full max-w-md rounded-xl p-6"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-modal-title"
      >
        <div className="flex items-start justify-between gap-3">
          <h3 id="confirm-modal-title" className="text-base font-semibold text-primary">
            {title}
          </h3>
          <button
            onClick={onCancel}
            className="text-muted hover:text-primary p-1 rounded-md transition-colors"
            aria-label="Close dialog"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <p className="mt-2.5 text-sm text-secondary leading-relaxed">{description}</p>
        <div className="mt-6 flex items-center justify-end gap-2.5">
          <button
            onClick={onCancel}
            className="px-4 py-2 text-xs font-medium rounded-lg surface-elevated text-primary hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
          >
            {cancelLabel}
          </button>
          <button
            onClick={onConfirm}
            className={`px-4 py-2 text-xs font-medium rounded-lg text-white transition-opacity hover:opacity-90 whitespace-nowrap shrink-0 ${
              destructive ? 'bg-[#FF5C70]' : 'bg-[#398BFF]'
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};

interface EmptyStateProps {
  icon: React.FC<{ className?: string }>;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon: Icon,
  title,
  description,
  actionLabel,
  onAction,
}) => (
  <div className="py-14 px-6 flex flex-col items-center justify-center text-center">
    <div className="w-11 h-11 rounded-xl surface-elevated flex items-center justify-center text-secondary mb-4">
      <Icon className="w-5 h-5" />
    </div>
    <h4 className="text-sm font-semibold text-primary">{title}</h4>
    <p className="mt-1.5 text-xs text-secondary max-w-sm leading-relaxed">{description}</p>
    {actionLabel && onAction && (
      <button
        onClick={onAction}
        className="mt-4 px-4 py-2 text-xs font-medium rounded-lg bg-[#398BFF] text-white hover:bg-[#2F7CEB] transition-colors whitespace-nowrap shrink-0"
      >
        {actionLabel}
      </button>
    )}
  </div>
);

export const ToastStack: React.FC<{
  toasts: { id: string; title: string; description?: string; variant: 'success' | 'info' | 'warning' | 'error' }[];
  onDismiss: (id: string) => void;
}> = ({ toasts, onDismiss }) => {
  if (toasts.length === 0) return null;
  return (
    <div className="fixed bottom-5 right-5 z-[60] flex flex-col gap-2.5 max-w-sm w-[calc(100vw-2.5rem)] pointer-events-none no-print">
      {toasts.map((t) => {
        const iconColor =
          t.variant === 'success'
            ? 'text-[#32D69A]'
            : t.variant === 'error'
              ? 'text-[#FF5C70]'
              : t.variant === 'warning'
                ? 'text-[#FFB84D]'
                : 'text-[#398BFF]';
        const Icon =
          t.variant === 'success'
            ? CheckCircle2
            : t.variant === 'error'
              ? AlertOctagon
              : t.variant === 'warning'
                ? AlertTriangle
                : Info;
        return (
          <div
            key={t.id}
            className="pointer-events-auto surface-card animate-toast-in rounded-xl p-3.5 flex items-start gap-3"
          >
            <Icon className={`w-4 h-4 mt-0.5 shrink-0 ${iconColor}`} />
            <div className="flex-1 min-w-0">
              <p className="text-xs font-semibold text-primary">{t.title}</p>
              {t.description && (
                <p className="mt-0.5 text-[11.5px] text-secondary leading-snug">{t.description}</p>
              )}
            </div>
            <button
              onClick={() => onDismiss(t.id)}
              className="text-muted hover:text-primary p-0.5 rounded"
              aria-label="Dismiss notification"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
