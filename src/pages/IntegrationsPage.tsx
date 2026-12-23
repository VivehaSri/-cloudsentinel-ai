import React, { useState } from 'react';
import { Cloud, CheckCircle2, PlugZap, X, Shield } from 'lucide-react';
import { useCloud } from '../context/CloudContext';
import type { IntegrationItem } from '../types/cloud';

export const IntegrationsPage: React.FC = () => {
  const { integrations, toggleIntegration } = useCloud();
  const [configuring, setConfiguring] = useState<IntegrationItem | null>(null);
  const [regionDraft, setRegionDraft] = useState('us-east-1, us-west-2');

  const openConfig = (item: IntegrationItem) => {
    setConfiguring(item);
    setRegionDraft(item.region ?? 'us-east-1');
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-[26px] font-semibold tracking-tight text-primary">
          Cloud Integrations
        </h1>
        <p className="mt-1 text-sm text-secondary">
          Read-only connectors for AWS monitoring and incident routing. Currently operating in Demo Simulation mode—no live AWS credentials are attached.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {integrations.map((item) => (
          <div key={item.id} className="surface-card rounded-xl p-5 flex flex-col justify-between gap-5">
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div className="w-10 h-10 rounded-lg surface-elevated flex items-center justify-center text-[#398BFF]">
                  {item.category === 'Cloud Provider' || item.category === 'Monitoring' ? (
                    <Cloud className="w-5 h-5" />
                  ) : (
                    <PlugZap className="w-5 h-5" />
                  )}
                </div>
                <span
                  className={`inline-flex items-center gap-1.5 text-xs font-medium ${
                    item.connected ? 'text-[#32D69A]' : 'text-muted'
                  }`}
                >
                  {item.connected && <CheckCircle2 className="w-3.5 h-3.5" />}
                  {item.connected ? 'Simulated Active' : 'Disconnected'}
                </span>
              </div>

              <div>
                <h2 className="text-sm font-semibold text-primary">{item.name}</h2>
                <p className="text-[11.5px] text-muted mt-0.5">
                  {item.category} · {item.mode}
                </p>
              </div>
              <p className="text-xs text-secondary leading-relaxed">{item.description}</p>
            </div>

            <div className="pt-4 border-t border-subtle flex items-center justify-between gap-2">
              <span className="text-[11px] font-mono text-muted truncate">
                {item.connected ? `Synced ${item.lastSync ?? 'now'}` : 'Ready to configure'}
              </span>
              <button
                onClick={() => openConfig(item)}
                className="px-3.5 py-1.5 rounded-lg surface-elevated text-xs font-medium text-primary hover:opacity-90 whitespace-nowrap"
              >
                {item.connected ? 'Configure' : 'Connect'}
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Configuration Modal */}
      {configuring && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => setConfiguring(null)}
        >
          <div
            className="surface-card animate-modal-in w-full max-w-md rounded-xl p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
          >
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-base font-semibold text-primary">{configuring.name}</h3>
                <p className="text-xs text-muted mt-0.5">{configuring.mode} · Read-only</p>
              </div>
              <button
                onClick={() => setConfiguring(null)}
                className="p-1 text-muted hover:text-primary"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="surface-elevated rounded-lg p-3.5 flex items-start gap-2.5 text-xs text-secondary">
              <Shield className="w-4 h-4 text-[#28D9E8] shrink-0 mt-0.5" />
              <p className="leading-relaxed">
                This toggle simulates connector state locally for UI exploration. Production AWS access requires a read-only cross-account IAM Role configured on your backend.
              </p>
            </div>

            <div>
              <label className="block text-xs font-medium text-secondary mb-1.5">
                Configured Regions
              </label>
              <input
                type="text"
                value={regionDraft}
                onChange={(e) => setRegionDraft(e.target.value)}
                className="w-full h-9 px-3 rounded-lg surface-elevated text-xs font-mono text-primary focus:outline-none"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => setConfiguring(null)}
                className="px-4 py-2 rounded-lg surface-elevated text-xs font-medium text-primary"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  toggleIntegration(configuring.id, regionDraft);
                  setConfiguring(null);
                }}
                className={`px-4 py-2 rounded-lg text-xs font-medium text-white ${
                  configuring.connected ? 'bg-[#FF5C70]' : 'bg-[#398BFF]'
                }`}
              >
                {configuring.connected ? 'Disconnect Simulation' : 'Enable Simulation'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
