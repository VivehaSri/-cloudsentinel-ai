import React, { useState, useRef, useEffect } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
  Send,
  Plus,
  Trash2,
  MessageSquare,
  AlertOctagon,
  Sparkles,
  ShieldCheck,
  TrendingUp,
  Activity,
  ShieldAlert,
  Wrench,
  History,
  X,
} from 'lucide-react';
import { useCloud } from '../context/CloudContext';
import type { ChatConversation, ChatMessage } from '../types/cloud';
import { SENTINEL_MESH_URL } from '../data/cloudData';
import { CloudSentinelLogo } from '../components/CloudSentinelLogo';
import { ConfirmModal } from '../components/ui/Primitives';

const SUGGESTED_QUESTIONS = [
  {
    title: 'Analyze my cloud security posture',
    prompt: 'Analyze my current cloud security posture based on the telemetry snapshot, highlighting top risks and score drivers.',
    Icon: ShieldCheck,
  },
  {
    title: 'Identify the most critical threats',
    prompt: 'Which active threats are most critical right now, how are they correlated, and what should I contain first?',
    Icon: ShieldAlert,
  },
  {
    title: 'Explain unusual cloud activity',
    prompt: 'Explain the unusual IAM role assumption and S3 outbound transfer spike in plain engineering terms.',
    Icon: Activity,
  },
  {
    title: 'Predict next month’s cloud expenses',
    prompt: 'Analyze my current spending trend, forecast next month’s expenses, and rank the highest-impact cost savings.',
    Icon: TrendingUp,
  },
  {
    title: 'Recommend security improvements',
    prompt: 'Provide a prioritized 30-day security remediation plan with concrete AWS CLI or IAM policy snippets.',
    Icon: Wrench,
  },
];

export const AiAssistantPage: React.FC = () => {
  const {
    conversations,
    setConversations,
    buildAiContextSummary,
    selectedModel,
    setSelectedModel,
    geminiStatus,
    pushToast,
  } = useCloud();

  const [activeConvId, setActiveConvId] = useState<string | null>(
    conversations[0]?.id ?? null
  );
  const [draft, setDraft] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);

  const bottomRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  const activeConv: ChatConversation | null =
    conversations.find((c) => c.id === activeConvId) ?? null;

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeConv?.messages.length, isStreaming]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const createNewConversation = () => {
    abortRef.current?.abort();
    setIsStreaming(false);
    setActiveConvId(null);
    setHistoryOpen(false);
  };

  const deleteConversation = (id: string) => {
    setConversations((prev) => prev.filter((c) => c.id !== id));
    if (activeConvId === id) setActiveConvId(null);
  };

  const clearAllConversations = () => {
    abortRef.current?.abort();
    setIsStreaming(false);
    setConversations([]);
    setActiveConvId(null);
    setConfirmClearOpen(false);
    pushToast('Chat history cleared', undefined, 'info');
  };

  const sendPrompt = async (text: string) => {
    const prompt = text.trim();
    if (!prompt || isStreaming) return;

    setDraft('');
    const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const userMsg: ChatMessage = {
      id: `msg-${Date.now()}-u`,
      role: 'user',
      content: prompt,
      timestamp: nowTime,
    };
    const assistantMsgId = `msg-${Date.now()}-a`;
    const assistantPlaceholder: ChatMessage = {
      id: assistantMsgId,
      role: 'assistant',
      content: '',
      timestamp: nowTime,
      model: selectedModel,
    };

    let targetId = activeConvId;
    let priorMessages: { role: 'user' | 'assistant'; content: string }[] = [];

    if (!targetId) {
      targetId = `conv-${Date.now()}`;
      const newConv: ChatConversation = {
        id: targetId,
        title: prompt.length > 42 ? prompt.slice(0, 42) + '…' : prompt,
        updatedAt: 'Just now',
        messages: [userMsg, assistantPlaceholder],
      };
      setConversations((prev) => [newConv, ...prev]);
      setActiveConvId(targetId);
      priorMessages = [{ role: 'user', content: prompt }];
    } else {
      const existing = conversations.find((c) => c.id === targetId);
      priorMessages = [
        ...(existing?.messages
          .filter((m) => !m.error && m.content.trim().length > 0)
          .map((m) => ({ role: m.role, content: m.content })) ?? []),
        { role: 'user', content: prompt },
      ];
      setConversations((prev) =>
        prev.map((c) =>
          c.id === targetId
            ? { ...c, updatedAt: 'Just now', messages: [...c.messages, userMsg, assistantPlaceholder] }
            : c
        )
      );
    }

    setIsStreaming(true);
    const controller = new AbortController();
    abortRef.current = controller;

    const patchAssistant = (updater: (m: ChatMessage) => ChatMessage) => {
      const convId = targetId;
      setConversations((prev) =>
        prev.map((c) =>
          c.id === convId
            ? {
                ...c,
                messages: c.messages.map((m) => (m.id === assistantMsgId ? updater(m) : m)),
              }
            : c
        )
      );
    };

    try {
      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: priorMessages,
          model: selectedModel,
          contextSummary: buildAiContextSummary(),
        }),
        signal: controller.signal,
      });

      if (!res.ok) {
        const errPayload = await res.json().catch(() => ({ error: `HTTP ${res.status}` }));
        throw new Error(errPayload.error || `Request failed (${res.status})`);
      }

      if (!res.body) {
        throw new Error('Streaming response body unavailable.');
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        const lines = buffer.split('\n\n');
        buffer = lines.pop() ?? '';

        for (const chunk of lines) {
          const line = chunk.trim();
          if (!line.startsWith('data:')) continue;
          const jsonStr = line.slice(5).trim();
          if (!jsonStr) continue;
          let evt: { type: string; text?: string; message?: string; model?: string };
          try {
            evt = JSON.parse(jsonStr);
          } catch {
            continue;
          }

          if (evt.type === 'delta' && evt.text) {
            patchAssistant((m) => ({ ...m, content: m.content + evt.text }));
          } else if (evt.type === 'error') {
            patchAssistant((m) => ({
              ...m,
              content: evt.message || 'Unable to generate response from Gemini.',
              error: true,
            }));
          } else if (evt.type === 'done' && evt.model) {
            patchAssistant((m) => ({ ...m, model: evt.model }));
          }
        }
      }
    } catch (err: unknown) {
      if ((err as { name?: string })?.name === 'AbortError') return;
      const message = err instanceof Error ? err.message : 'Unable to reach the AI backend.';
      patchAssistant((m) => ({ ...m, content: message, error: true }));
    } finally {
      setIsStreaming(false);
    }
  };

  const renderHistoryList = () => (
    <div className="flex flex-col h-full">
      <div className="p-3 border-b border-subtle flex items-center gap-2">
        <button
          onClick={createNewConversation}
          className="flex-1 h-9 rounded-lg bg-[#398BFF] hover:bg-[#2F7CEB] text-white text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors"
        >
          <Plus className="w-3.5 h-3.5" />
          New Chat
        </button>
        {historyOpen && (
          <button
            onClick={() => setHistoryOpen(false)}
            className="lg:hidden h-9 w-9 rounded-lg surface-elevated flex items-center justify-center text-secondary"
            aria-label="Close history"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      <div className="flex-1 overflow-y-auto p-2 space-y-1">
        {conversations.length === 0 ? (
          <p className="px-3 py-8 text-center text-xs text-muted">
            No saved conversations yet.
          </p>
        ) : (
          conversations.map((conv) => (
            <div
              key={conv.id}
              onClick={() => {
                setActiveConvId(conv.id);
                setHistoryOpen(false);
              }}
              className={`group flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg cursor-pointer transition-colors ${
                activeConvId === conv.id
                  ? 'bg-[#398BFF]/12 text-primary'
                  : 'text-secondary hover:bg-black/[0.04] dark:hover:bg-white/[0.04]'
              }`}
            >
              <div className="flex items-center gap-2 min-w-0">
                <MessageSquare className="w-3.5 h-3.5 shrink-0 text-muted" />
                <span className="text-xs font-medium truncate">{conv.title}</span>
              </div>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  deleteConversation(conv.id);
                }}
                className="opacity-0 group-hover:opacity-100 p-1 rounded text-muted hover:text-[#FF5C70] transition-opacity"
                aria-label="Delete conversation"
              >
                <Trash2 className="w-3 h-3" />
              </button>
            </div>
          ))
        )}
      </div>

      {conversations.length > 0 && (
        <div className="p-3 border-t border-subtle">
          <button
            onClick={() => setConfirmClearOpen(true)}
            className="w-full h-8 rounded-lg surface-elevated text-xs font-medium text-secondary hover:text-[#FF5C70] inline-flex items-center justify-center gap-1.5 transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Clear history
          </button>
        </div>
      )}
    </div>
  );

  return (
    <div className="space-y-4">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-[26px] font-semibold tracking-tight text-primary">
            CloudSentinel AI Assistant
          </h1>
          <p className="mt-0.5 text-xs text-secondary">
            Live Gemini analysis grounded with your current demo telemetry snapshot.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setHistoryOpen(true)}
            className="lg:hidden h-9 px-3 rounded-lg surface-elevated text-xs font-medium text-primary inline-flex items-center gap-1.5"
          >
            <History className="w-3.5 h-3.5" />
            History
          </button>
          <select
            value={selectedModel}
            onChange={(e) => setSelectedModel(e.target.value as 'gemini-helium' | 'gemini-3.5-flash-lite')}
            aria-label="Gemini model"
            className="h-9 px-3 rounded-lg surface-elevated text-xs font-medium text-primary cursor-pointer"
          >
            <option value="gemini-helium">Gemini Helium</option>
            <option value="gemini-3.5-flash-lite">Gemini 3.5 Flash Lite</option>
          </select>
        </div>
      </div>

      {/* Main Split Workspace */}
      <div className="surface-card rounded-xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 h-[calc(100vh-205px)] min-h-[540px]">
        {/* Desktop History Sidebar */}
        <aside className="hidden lg:block lg:col-span-3 border-r border-subtle surface-panel">
          {renderHistoryList()}
        </aside>

        {/* Mobile History Drawer */}
        {historyOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <div className="fixed inset-0 bg-black/60" onClick={() => setHistoryOpen(false)} />
            <aside className="relative w-72 max-w-[85vw] h-full surface-panel border-r border-subtle">
              {renderHistoryList()}
            </aside>
          </div>
        )}

        {/* Chat Panel */}
        <div className="lg:col-span-9 flex flex-col min-h-0">
          {/* API Connection Notice if missing */}
          {geminiStatus.checked && !geminiStatus.configured && (
            <div className="px-4 py-2.5 bg-[#FFB84D]/10 border-b border-subtle flex items-center gap-2 text-xs text-[#FFB84D]">
              <AlertOctagon className="w-4 h-4 shrink-0" />
              <span>
                Gemini API key is not configured on the server yet. Add it in AI Studio Settings &gt; Secrets to receive live responses.
              </span>
            </div>
          )}

          {/* Messages or Welcome State */}
          <div className="flex-1 overflow-y-auto p-5 sm:p-6">
            {!activeConv ? (
              <div className="relative h-full flex flex-col items-center justify-center text-center max-w-2xl mx-auto py-6">
                <div className="absolute inset-0 -mx-6 -my-6 overflow-hidden pointer-events-none opacity-25 dark:opacity-45 rounded-xl">
                  <img
                    src={SENTINEL_MESH_URL}
                    alt=""
                    aria-hidden="true"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[var(--cs-card)] via-[var(--cs-card)]/65 to-transparent" />
                </div>

                <div className="relative z-10 flex flex-col items-center">
                  <CloudSentinelLogo compact size="lg" />
                  <h2 className="mt-5 text-xl sm:text-2xl font-semibold text-primary tracking-tight">
                    Hello! I&apos;m CloudSentinel Intelligence.
                  </h2>
                  <p className="mt-2 text-sm text-secondary max-w-md">
                    Your AI-powered cloud security companion. Ask about active threats, vulnerabilities, or cost forecasts.
                  </p>

                  <div className="mt-7 grid grid-cols-1 sm:grid-cols-2 gap-3 w-full text-left">
                    {SUGGESTED_QUESTIONS.map(({ title, prompt, Icon }) => (
                      <button
                        key={title}
                        onClick={() => sendPrompt(prompt)}
                        className="surface-elevated hover:border-[#398BFF]/50 rounded-xl p-3.5 transition-colors flex items-start gap-3 text-left"
                      >
                        <Icon className="w-4 h-4 text-[#28D9E8] mt-0.5 shrink-0" />
                        <span className="text-xs font-medium text-primary leading-snug">{title}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-5 max-w-3xl mx-auto">
                {activeConv.messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`flex gap-3 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                  >
                    {msg.role === 'assistant' && (
                      <div className="w-8 h-8 rounded-lg surface-elevated flex items-center justify-center shrink-0 mt-0.5">
                        {msg.error ? (
                          <AlertOctagon className="w-4 h-4 text-[#FF5C70]" />
                        ) : (
                          <Sparkles className="w-4 h-4 text-[#28D9E8]" />
                        )}
                      </div>
                    )}

                    <div
                      className={`rounded-xl px-4 py-3 text-[13px] leading-relaxed max-w-[88%] ${
                        msg.role === 'user'
                          ? 'bg-[#398BFF] text-white'
                          : msg.error
                            ? 'bg-[#FF5C70]/10 border border-[#FF5C70]/30 text-[#FF5C70]'
                            : 'surface-elevated text-primary'
                      }`}
                    >
                      {msg.role === 'assistant' && !msg.content && isStreaming ? (
                        <span className="inline-flex items-center gap-1.5 text-secondary text-xs">
                          <span className="w-1.5 h-1.5 rounded-full bg-[#28D9E8] animate-bounce" />
                          <span className="w-1.5 h-1.5 rounded-full bg-[#28D9E8] animate-bounce [animation-delay:120ms]" />
                          <span className="w-1.5 h-1.5 rounded-full bg-[#28D9E8] animate-bounce [animation-delay:240ms]" />
                          <span className="ml-1">Analyzing telemetry...</span>
                        </span>
                      ) : msg.role === 'user' ? (
                        <p className="whitespace-pre-wrap">{msg.content}</p>
                      ) : (
                        <div className="prose prose-sm max-w-none dark:prose-invert prose-p:my-2 prose-headings:text-primary prose-headings:font-semibold prose-headings:mt-3 prose-headings:mb-1.5 prose-ul:my-2 prose-li:my-0.5 prose-code:text-[#28D9E8] prose-code:font-mono prose-code:text-[11.5px] prose-pre:bg-[#080D18] prose-pre:text-[#F4F7FC] prose-pre:border prose-pre:border-subtle prose-pre:rounded-lg prose-pre:p-3 prose-pre:overflow-x-auto">
                          <ReactMarkdown remarkPlugins={[remarkGfm]}>{msg.content}</ReactMarkdown>
                        </div>
                      )}

                      <div
                        className={`mt-2 flex items-center gap-2 text-[10.5px] font-mono ${
                          msg.role === 'user' ? 'text-white/75 justify-end' : 'text-muted'
                        }`}
                      >
                        <span>{msg.timestamp}</span>
                        {msg.role === 'assistant' && msg.model && !msg.error && (
                          <span>· {msg.model}</span>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
                <div ref={bottomRef} />
              </div>
            )}
          </div>

          {/* Input Bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendPrompt(draft);
            }}
            className="p-4 border-t border-subtle bg-[var(--cs-bg-secondary)]"
          >
            <div className="max-w-3xl mx-auto flex items-end gap-2.5">
              <textarea
                rows={1}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    sendPrompt(draft);
                  }
                }}
                placeholder="Ask CloudSentinel Intelligence about threats, IAM, or spend..."
                className="flex-1 resize-none rounded-xl surface-elevated px-4 py-2.5 text-sm text-primary placeholder:text-muted focus:outline-none max-h-32"
              />
              <button
                type="submit"
                disabled={isStreaming || !draft.trim()}
                className="h-10 px-4 rounded-xl bg-[#398BFF] hover:bg-[#2F7CEB] disabled:opacity-50 text-white text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 transition-colors"
              >
                <Send className="w-3.5 h-3.5" />
                Send
              </button>
            </div>
            <p className="max-w-3xl mx-auto mt-2 text-[11px] text-muted text-center">
              Responses are generated live by Gemini using simulated cloud telemetry as context.
            </p>
          </form>
        </div>
      </div>

      <ConfirmModal
        open={confirmClearOpen}
        title="Clear all conversations?"
        description="This removes all saved CloudSentinel Intelligence chat history from local browser storage."
        confirmLabel="Clear History"
        destructive
        onConfirm={clearAllConversations}
        onCancel={() => setConfirmClearOpen(false)}
      />
    </div>
  );
};
