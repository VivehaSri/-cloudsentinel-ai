import React, { useState } from 'react';
import {
  User,
  Shield,
  Sparkles,
  Bell,
  Palette,
  RotateCcw,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import { useCloud } from '../context/CloudContext';
import { USER_AVATAR_URL } from '../data/cloudData';
import { ConfirmModal } from '../components/ui/Primitives';

type SettingsTab = 'profile' | 'security' | 'ai' | 'notifications' | 'appearance';

export const SettingsPage: React.FC = () => {
  const {
    profile,
    updateProfile,
    notifPrefs,
    updateNotifPrefs,
    selectedModel,
    setSelectedModel,
    geminiStatus,
    theme,
    setTheme,
    resetDemoData,
    pushToast,
  } = useCloud();

  const [tab, setTab] = useState<SettingsTab>('profile');
  const [nameDraft, setNameDraft] = useState(profile.name);
  const [emailDraft, setEmailDraft] = useState(profile.email);
  const [roleDraft, setRoleDraft] = useState(profile.role);
  const [mfaEnabled, setMfaEnabled] = useState(true);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  const tabs: { id: SettingsTab; label: string; Icon: React.FC<{ className?: string }> }[] = [
    { id: 'profile', label: 'Profile', Icon: User },
    { id: 'security', label: 'Security', Icon: Shield },
    { id: 'ai', label: 'AI Settings', Icon: Sparkles },
    { id: 'notifications', label: 'Notifications', Icon: Bell },
    { id: 'appearance', label: 'Appearance', Icon: Palette },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-[26px] font-semibold tracking-tight text-primary">
          Settings
        </h1>
        <p className="mt-1 text-sm text-secondary">
          Manage your profile, access controls, AI assistant preferences, and notifications.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Settings Sub-Nav */}
        <aside className="lg:col-span-3 space-y-1">
          {tabs.map(({ id, label, Icon }) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              className={`w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-lg text-xs font-medium transition-colors ${
                tab === id
                  ? 'bg-[#398BFF]/12 text-[#398BFF]'
                  : 'text-secondary hover:text-primary hover:bg-black/[0.04] dark:hover:bg-white/[0.04]'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              {label}
            </button>
          ))}
        </aside>

        {/* Active Panel */}
        <section className="lg:col-span-9 surface-card rounded-xl p-6 space-y-6">
          {tab === 'profile' && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                updateProfile({ name: nameDraft, email: emailDraft, role: roleDraft });
              }}
              className="space-y-5 max-w-xl"
            >
              <div className="flex items-center gap-4 pb-5 border-b border-subtle">
                <img
                  src={USER_AVATAR_URL}
                  alt={profile.name}
                  referrerPolicy="no-referrer"
                  className="w-14 h-14 rounded-full object-cover border border-subtle"
                />
                <div>
                  <h2 className="text-base font-semibold text-primary">{profile.name}</h2>
                  <p className="text-xs text-secondary">{profile.organization} · {profile.plan}</p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-secondary mb-1.5">Full Name</label>
                  <input
                    type="text"
                    value={nameDraft}
                    onChange={(e) => setNameDraft(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg surface-elevated text-sm text-primary focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-secondary mb-1.5">Work Email</label>
                  <input
                    type="email"
                    value={emailDraft}
                    onChange={(e) => setEmailDraft(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg surface-elevated text-sm text-primary focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-secondary mb-1.5">Role</label>
                <input
                  type="text"
                  value={roleDraft}
                  onChange={(e) => setRoleDraft(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg surface-elevated text-sm text-primary focus:outline-none"
                />
              </div>

              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-[#398BFF] hover:bg-[#2F7CEB] text-white text-xs font-medium"
              >
                Save Changes
              </button>
            </form>
          )}

          {tab === 'security' && (
            <div className="space-y-6 max-w-xl">
              <div className="flex items-center justify-between gap-4 pb-5 border-b border-subtle">
                <div>
                  <h2 className="text-sm font-semibold text-primary">Multi-Factor Authentication</h2>
                  <p className="text-xs text-secondary mt-0.5">Require hardware key or TOTP during sign-in.</p>
                </div>
                <button
                  onClick={() => {
                    setMfaEnabled((p) => !p);
                    pushToast('Security preference updated', 'Saved in local demo workspace.', 'info');
                  }}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-medium ${
                    mfaEnabled ? 'bg-[#32D69A]/15 text-[#32D69A]' : 'surface-elevated text-secondary'
                  }`}
                >
                  {mfaEnabled ? 'Enabled' : 'Disabled'}
                </button>
              </div>

              <div className="space-y-3">
                <h3 className="text-sm font-semibold text-primary">Active Sessions</h3>
                <div className="surface-elevated rounded-lg p-3.5 flex items-center justify-between text-xs">
                  <div>
                    <p className="font-medium text-primary">Current Browser Session</p>
                    <p className="text-muted mt-0.5">Local demo workspace · Active now</p>
                  </div>
                  <span className="text-[#32D69A] font-medium">Current</span>
                </div>
              </div>

              <div className="pt-4 border-t border-subtle">
                <h3 className="text-sm font-semibold text-primary">Demo Workspace Data</h3>
                <p className="text-xs text-secondary mt-1">
                  Restore all simulated threats, findings, alerts, and cost recommendations back to initial defaults.
                </p>
                <button
                  onClick={() => setConfirmResetOpen(true)}
                  className="mt-3 px-3.5 py-2 rounded-lg surface-elevated text-xs font-medium text-[#FF5C70] inline-flex items-center gap-1.5"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Reset Demo Workspace
                </button>
              </div>
            </div>
          )}

          {tab === 'ai' && (
            <div className="space-y-6 max-w-xl">
              <div>
                <h2 className="text-sm font-semibold text-primary">Gemini API Connection</h2>
                <p className="text-xs text-secondary mt-1">
                  API credentials are managed exclusively on the server side via Settings &gt; Secrets. No keys are exposed or entered in the browser.
                </p>
                <div className="mt-3 surface-elevated rounded-lg p-4 flex items-center gap-3 text-xs">
                  {geminiStatus.configured ? (
                    <>
                      <CheckCircle2 className="w-4 h-4 text-[#32D69A] shrink-0" />
                      <div>
                        <p className="font-semibold text-primary">Connected via server proxy</p>
                        <p className="text-secondary mt-0.5">CloudSentinel Intelligence is ready for live streaming queries.</p>
                      </div>
                    </>
                  ) : (
                    <>
                      <AlertTriangle className="w-4 h-4 text-[#FFB84D] shrink-0" />
                      <div>
                        <p className="font-semibold text-primary">Server key not detected</p>
                        <p className="text-secondary mt-0.5">Configure GEMINI_API_KEY in AI Studio Settings &gt; Secrets to enable live responses.</p>
                      </div>
                    </>
                  )}
                </div>
              </div>

              <div className="pt-4 border-t border-subtle">
                <label className="block text-sm font-semibold text-primary mb-1.5">Default Model</label>
                <p className="text-xs text-secondary mb-3">Choose which Gemini model CloudSentinel Intelligence uses for analysis.</p>
                <select
                  value={selectedModel}
                  onChange={(e) => {
                    setSelectedModel(e.target.value as 'gemini-helium' | 'gemini-3.5-flash-lite');
                    pushToast('AI model updated', undefined, 'success');
                  }}
                  className="h-10 px-3 rounded-lg surface-elevated text-sm text-primary cursor-pointer"
                >
                  <option value="gemini-helium">Gemini Helium (Recommended)</option>
                  <option value="gemini-3.5-flash-lite">Gemini 3.5 Flash Lite (Fastest)</option>
                </select>
              </div>
            </div>
          )}

          {tab === 'notifications' && (
            <div className="space-y-4 max-w-xl">
              <h2 className="text-sm font-semibold text-primary">Notification Preferences</h2>
              {(
                [
                  { key: 'criticalThreats', label: 'Critical threat detections', desc: 'Immediate notification for risk scores ≥ 85.' },
                  { key: 'vulnerabilityDigest', label: 'Vulnerability scan digests', desc: 'Summary after each automated compliance scan.' },
                  { key: 'costForecastAlerts', label: 'Cost forecast alerts', desc: 'Warn when projected spend exceeds monthly budget.' },
                  { key: 'weeklyExecutiveReport', label: 'Weekly executive summary', desc: 'Digest of posture trends and top savings.' },
                ] as const
              ).map(({ key, label, desc }) => (
                <div key={key} className="flex items-center justify-between gap-4 py-3 border-b border-subtle last:border-b-0">
                  <div>
                    <p className="text-xs font-semibold text-primary">{label}</p>
                    <p className="text-[11.5px] text-secondary mt-0.5">{desc}</p>
                  </div>
                  <button
                    onClick={() => updateNotifPrefs({ [key]: !notifPrefs[key] })}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium shrink-0 ${
                      notifPrefs[key] ? 'bg-[#398BFF] text-white' : 'surface-elevated text-secondary'
                    }`}
                  >
                    {notifPrefs[key] ? 'On' : 'Off'}
                  </button>
                </div>
              ))}
            </div>
          )}

          {tab === 'appearance' && (
            <div className="space-y-4 max-w-xl">
              <h2 className="text-sm font-semibold text-primary">Interface Theme</h2>
              <p className="text-xs text-secondary">Choose between the deep navy cybersecurity dark theme or crisp light mode.</p>
              <div className="grid grid-cols-2 gap-3 pt-1">
                {(['dark', 'light'] as const).map((mode) => (
                  <button
                    key={mode}
                    onClick={() => setTheme(mode)}
                    className={`p-4 rounded-xl text-left transition-colors border ${
                      theme === mode
                        ? 'border-[#398BFF] bg-[#398BFF]/10'
                        : 'border-subtle surface-elevated'
                    }`}
                  >
                    <p className="text-sm font-semibold text-primary capitalize">{mode} Mode</p>
                    <p className="text-xs text-secondary mt-1">
                      {mode === 'dark' ? 'Midnight navy command palette' : 'High-contrast daylight workspace'}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          )}
        </section>
      </div>

      <ConfirmModal
        open={confirmResetOpen}
        title="Reset demo workspace?"
        description="This reverts all threat status updates, resolved alerts, scan history, applied cost plans, and saved chat conversations to initial demo data."
        confirmLabel="Reset Data"
        destructive
        onConfirm={() => {
          resetDemoData();
          setConfirmResetOpen(false);
        }}
        onCancel={() => setConfirmResetOpen(false)}
      />
    </div>
  );
};
