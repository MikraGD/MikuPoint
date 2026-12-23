import { useState } from 'react';
import { KeyRound, ShieldCheck, X, Eye, EyeOff, Trash2 } from 'lucide-react';
import { AppSettings } from '../../types/deck';
import { LockBadge } from '../ui/LockBadge';

interface ApiKeyModalProps {
  open: boolean;
  onClose: () => void;
  settings: AppSettings;
  onSaveSettings: (next: AppSettings) => void;
  onOpenPricing: () => void;
}

type KeyTab = 'gemini' | 'claude' | 'openai' | 'custom';

const TABS: { id: KeyTab; label: string; placeholder: string; defaultModel: string; hint: string }[] = [
  {
    id: 'gemini',
    label: 'Gemini',
    placeholder: 'AIzaSy...',
    defaultModel: 'gemini-2.5-flash',
    hint: 'Google AI Studio · hỗ trợ gọi trực tiếp từ trình duyệt (CORS sẵn).',
  },
  {
    id: 'claude',
    label: 'Claude',
    placeholder: 'sk-ant-api03-...',
    defaultModel: 'claude-3-5-sonnet-latest',
    hint: 'Anthropic API · gửi trực tiếp với header browser-access.',
  },
  {
    id: 'openai',
    label: 'OpenAI',
    placeholder: 'sk-...',
    defaultModel: 'gpt-4o-mini',
    hint: 'OpenAI Platform · nhanh và chuẩn xác cấu trúc JSON.',
  },
  {
    id: 'custom',
    label: 'Custom Endpoint',
    placeholder: 'sk-or-v1-...',
    defaultModel: 'google/gemini-2.5-flash',
    hint: 'Bất kỳ endpoint OpenAI-compatible nào (OpenRouter, Groq, LM Studio, Ollama...).',
  },
];

export function ApiKeyModal({ open, onClose, settings, onSaveSettings, onOpenPricing }: ApiKeyModalProps) {
  const [tab, setTab] = useState<KeyTab>('gemini');
  const [showKey, setShowKey] = useState(false);
  const [draft, setDraft] = useState(settings.providers);

  if (!open) return null;

  const active = TABS.find((t) => t.id === tab)!;
  const cfg = draft[tab];

  const updateField = (field: 'apiKey' | 'model' | 'baseUrl', value: string) => {
    setDraft((prev) => ({
      ...prev,
      [tab]: {
        ...prev[tab],
        [field]: value,
      },
    }));
  };

  const handleSave = () => {
    onSaveSettings({ ...settings, providers: draft });
    onClose();
  };

  const clearCurrent = () => {
    setDraft((prev) => ({
      ...prev,
      [tab]: { ...prev[tab], apiKey: '' },
    }));
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
      <div className="animate-ui-pop-in w-full max-w-[560px] overflow-hidden rounded-2xl border border-white/10 bg-[#1c1c1a] shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-white/10 px-6 py-5">
          <div>
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#d97757]/15 text-[#d97757]">
                <KeyRound className="h-4 w-4" />
              </div>
              <h2 className="text-[17px] font-semibold tracking-tight text-[#f3f1ec]">
                Bring Your Own API Key (BYOK)
              </h2>
              {!settings.isPro && <LockBadge label="Pro" />}
            </div>
            <p className="mt-2 text-[13px] font-medium text-[#d97757]">
              “Your key, your quota — that’s why it’s only $2.”
            </p>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#8a857d] transition hover:bg-white/5 hover:text-[#f3f1ec]"
            aria-label="Đóng"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Privacy banner */}
        <div className="mx-6 mt-5 flex items-start gap-3 rounded-xl border border-emerald-500/20 bg-emerald-500/10 px-4 py-3 text-[12.5px] leading-relaxed text-emerald-200/90">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
          <span>
            API key chỉ được lưu cục bộ trong <code className="rounded bg-black/30 px-1 py-0.5 font-mono text-[11px]">localStorage</code> trên máy của bạn và gọi thẳng tới nhà cung cấp — <strong>không bao giờ</strong> đi qua bất kỳ máy chủ trung gian nào.
          </span>
        </div>

        {/* Tabs */}
        <div className="mt-5 flex gap-1 px-6">
          {TABS.map((t) => {
            const hasKey = Boolean(draft[t.id].apiKey?.trim());
            const isActive = tab === t.id;
            return (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`relative flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[12.5px] font-medium transition ${
                  isActive
                    ? 'bg-white/10 text-[#f3f1ec]'
                    : 'text-[#9a958d] hover:bg-white/5 hover:text-[#e5e2db]'
                }`}
              >
                <span>{t.label}</span>
                {hasKey && <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />}
              </button>
            );
          })}
        </div>

        {/* Form */}
        <div className="space-y-4 px-6 py-5">
          <p className="text-[12.5px] text-[#9a958d]">{active.hint}</p>

          <div>
            <label className="mb-1.5 block text-[12px] font-medium text-[#b5b0a8]">API Key</label>
            <div className="relative flex items-center">
              <input
                type={showKey ? 'text' : 'password'}
                value={cfg.apiKey}
                onChange={(e) => updateField('apiKey', e.target.value)}
                placeholder={active.placeholder}
                className="w-full rounded-xl border border-white/10 bg-[#141413] px-3.5 py-2.5 pr-20 font-mono text-[13px] text-[#f3f1ec] placeholder:text-[#5c5852] focus:border-[#d97757]/60 focus:outline-none"
              />
              <div className="absolute right-2 flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setShowKey((s) => !s)}
                  className="rounded-md p-1.5 text-[#8a857d] hover:bg-white/5 hover:text-[#f3f1ec]"
                  title={showKey ? 'Ẩn key' : 'Hiện key'}
                >
                  {showKey ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                </button>
                {cfg.apiKey && (
                  <button
                    type="button"
                    onClick={clearCurrent}
                    className="rounded-md p-1.5 text-[#8a857d] hover:bg-rose-500/15 hover:text-rose-400"
                    title="Xóa key này"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className={`grid gap-3 ${tab === 'custom' ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1'}`}>
            <div>
              <label className="mb-1.5 block text-[12px] font-medium text-[#b5b0a8]">Model</label>
              <input
                type="text"
                value={cfg.model}
                onChange={(e) => updateField('model', e.target.value)}
                placeholder={active.defaultModel}
                className="w-full rounded-xl border border-white/10 bg-[#141413] px-3.5 py-2 font-mono text-[12.5px] text-[#f3f1ec] placeholder:text-[#5c5852] focus:border-[#d97757]/60 focus:outline-none"
              />
            </div>

            {tab === 'custom' && (
              <div>
                <label className="mb-1.5 block text-[12px] font-medium text-[#b5b0a8]">Base URL</label>
                <input
                  type="text"
                  value={cfg.baseUrl || ''}
                  onChange={(e) => updateField('baseUrl', e.target.value)}
                  placeholder="https://openrouter.ai/api/v1"
                  className="w-full rounded-xl border border-white/10 bg-[#141413] px-3.5 py-2 font-mono text-[12.5px] text-[#f3f1ec] placeholder:text-[#5c5852] focus:border-[#d97757]/60 focus:outline-none"
                />
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-white/10 bg-[#171715] px-6 py-4">
          {!settings.isPro ? (
            <button
              onClick={() => {
                onClose();
                onOpenPricing();
              }}
              className="text-[12.5px] font-medium text-[#d97757] hover:underline"
            >
              Mở khóa BYOK với Pro ($2) →
            </button>
          ) : (
            <span className="text-[12px] text-emerald-400">✓ Pro đã bật — sẵn sàng gọi API trực tiếp</span>
          )}
          <div className="flex items-center gap-2">
            <button
              onClick={onClose}
              className="rounded-lg px-3.5 py-2 text-[13px] font-medium text-[#a8a39b] hover:bg-white/5 hover:text-[#f3f1ec]"
            >
              Hủy
            </button>
            <button
              onClick={handleSave}
              className="rounded-lg bg-[#f3f1ec] px-4 py-2 text-[13px] font-semibold text-[#141413] transition hover:bg-white"
            >
              Lưu vào trình duyệt
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
