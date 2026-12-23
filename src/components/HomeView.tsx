import { useRef, useState } from 'react';
import {
  ArrowUp,
  ChevronDown,
  Loader2,
  Paperclip,
  Sparkles,
  Check,
  FileText,
  Lock,
  Sun,
  Moon,
  SlidersHorizontal,
} from 'lucide-react';
import { AIProvider, AppSettings, PromptRequest, QuintId, ThemeId } from '../types/deck';
import { CHARACTER_LIST, CHARACTERS, CharacterAvatar } from './ui/CharacterAvatar';
import { LockBadge } from './ui/LockBadge';

interface HomeViewProps {
  settings: AppSettings;
  isGenerating: boolean;
  onUpdateProvider: (p: AIProvider) => void;
  onSelectCharacter: (c: QuintId) => void;
  onToggleStudioMode: () => void;
  onSubmitPrompt: (req: PromptRequest) => void;
  onOpenImport: () => void;
  onOpenApiKey: () => void;
  onOpenPricing: (feature?: 'byok-ai' | 'quint-themes') => void;
}

const PROVIDER_OPTIONS: {
  id: AIProvider;
  label: string;
  shortLabel: string;
  desc: string;
  isPro: boolean;
}[] = [
  {
    id: 'prompt-only',
    label: 'Chỉ tạo Prompt',
    shortLabel: 'Prompt',
    desc: 'Không cần API Key — dán sang ChatGPT / Claude',
    isPro: false,
  },
  {
    id: 'gemini',
    label: 'Gemini BYOK',
    shortLabel: 'Gemini',
    desc: 'Gọi trực tiếp Google Gemini từ trình duyệt',
    isPro: true,
  },
  {
    id: 'claude',
    label: 'Claude BYOK',
    shortLabel: 'Claude',
    desc: 'Gọi trực tiếp Anthropic Claude API',
    isPro: true,
  },
  {
    id: 'openai',
    label: 'OpenAI BYOK',
    shortLabel: 'OpenAI',
    desc: 'Gọi trực tiếp OpenAI GPT API',
    isPro: true,
  },
  {
    id: 'custom',
    label: 'Endpoint tùy chỉnh',
    shortLabel: 'Tùy chỉnh',
    desc: 'OpenRouter, Groq, Ollama (tương thích OpenAI)',
    isPro: true,
  },
];

const QUICK_SUGGESTIONS: {
  id: string;
  label: string;
  topic: string;
  audience: string;
  slideCount: number;
  includeInteractive: boolean;
}[] = [
  {
    id: 'geo-7',
    label: 'Bài thuyết trình Địa lí 7 · Môi trường nhiệt đới',
    topic: 'Đặc điểm khí hậu, cảnh quan thiên nhiên và hoạt động kinh tế ở môi trường nhiệt đới gió mùa (Địa lí 7)',
    audience: 'Học sinh lớp 7',
    slideCount: 6,
    includeInteractive: true,
  },
  {
    id: 'pitch-vn',
    label: 'Pitch Deck gọi vốn startup',
    topic: 'Pitch Deck gọi vốn Seed cho nền tảng học tập AI dành cho học sinh Việt Nam',
    audience: 'Nhà đầu tư & Ban giám khảo',
    slideCount: 7,
    includeInteractive: false,
  },
];

export function HomeView({
  settings,
  isGenerating,
  onUpdateProvider,
  onSelectCharacter,
  onToggleStudioMode,
  onSubmitPrompt,
  onOpenImport,
  onOpenApiKey,
  onOpenPricing,
}: HomeViewProps) {
  const [topic, setTopic] = useState('');
  const [audience, setAudience] = useState('Học sinh / Đại chúng');
  const [slideCount, setSlideCount] = useState(6);
  const [includeInteractive, setIncludeInteractive] = useState(true);
  const [modelOpen, setModelOpen] = useState(false);
  const [optionsOpen, setOptionsOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const isLight = settings.studioMode === 'light';
  const charMeta = CHARACTERS[settings.activeCharacter];
  const activeProviderMeta =
    PROVIDER_OPTIONS.find((p) => p.id === settings.selectedProvider) ?? PROVIDER_OPTIONS[0];

  const bgCls = isLight ? 'bg-[#FAFAFA] text-[#0F0F0F]' : 'bg-[#0A0A0A] text-[#F5F5F5]';
  const subtitleCls = isLight ? 'text-[#666666]' : 'text-[#8E8E8E]';
  const pillBarCls = isLight
    ? 'bg-white border-[#E2E2E2] shadow-[0_8px_30px_rgba(0,0,0,0.06)] focus-within:border-[#BDBDBD]'
    : 'bg-[#141414] border-[#262626] shadow-[0_14px_44px_rgba(0,0,0,0.6)] focus-within:border-[#3A3A3A]';
  const chipCls = isLight
    ? 'border-[#E5E5E5] bg-white text-[#404040] hover:border-[#C8C8C8] hover:text-[#0A0A0A]'
    : 'border-[#242424] bg-[#111111] text-[#B8B8B8] hover:border-[#3A3A3A] hover:text-white';
  const popoverCls = isLight
    ? 'border-[#E5E5E5] bg-white text-[#111111] shadow-xl'
    : 'border-[#262626] bg-[#141414] text-[#F5F5F5] shadow-2xl';
  const iconHoverCls = isLight
    ? 'text-[#666666] hover:bg-black/5 hover:text-[#0A0A0A]'
    : 'text-[#8E8E8E] hover:bg-white/[0.07] hover:text-white';

  const resolvedThemeId: ThemeId = settings.isPro ? charMeta.themeId : 'obsidian-editorial';

  const handleSubmit = () => {
    const clean = topic.trim();
    if (!clean || isGenerating) return;
    onSubmitPrompt({
      topic: clean,
      audience: audience.trim() || 'Đại chúng',
      slideCount,
      themeId: resolvedThemeId,
      includeInteractive,
    });
  };

  const applySuggestion = (s: (typeof QUICK_SUGGESTIONS)[number]) => {
    setTopic(s.topic);
    setAudience(s.audience);
    setSlideCount(s.slideCount);
    setIncludeInteractive(s.includeInteractive);
    inputRef.current?.focus();
  };

  const handleSelectProvider = (id: AIProvider) => {
    const opt = PROVIDER_OPTIONS.find((o) => o.id === id);
    if (opt?.isPro && !settings.isPro) {
      setModelOpen(false);
      onOpenPricing('byok-ai');
      return;
    }
    onUpdateProvider(id);
    setModelOpen(false);
  };

  return (
    <div className={`relative flex h-full flex-1 flex-col items-center justify-center overflow-hidden transition-colors ${bgCls}`}>
      {/* Centered minimalist stage — generous empty breathing room */}
      <div className="mx-auto flex w-full max-w-[680px] flex-col items-center px-6 pb-8 text-center">
        {/* Large circular mascot avatar (132px) */}
        <div className="animate-ui-fade-up mb-5 flex flex-col items-center">
          <CharacterAvatar character={settings.activeCharacter} size={132} />

          {/* Ultra-minimal 5-sister avatar switcher dots */}
          <div
            className={`mt-4 inline-flex items-center gap-2 rounded-full border px-2.5 py-1 ${
              isLight ? 'border-[#E6E6E6] bg-white/80' : 'border-[#1F1F1F] bg-[#111111]/80'
            }`}
            title="Chuyển nhân vật chủ đề (Nhà tôi có 5 nàng dâu)"
          >
            {CHARACTER_LIST.map((ch) => {
              const active = settings.activeCharacter === ch.id;
              return (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => onSelectCharacter(ch.id)}
                  title={`${ch.name} · ${ch.shortRole}${!settings.isPro ? ' (Pro khi áp dụng chủ đề)' : ''}`}
                  className="group relative flex h-4 w-4 items-center justify-center rounded-full transition hover:scale-110"
                >
                  <span
                    className={`rounded-full transition-all ${active ? 'h-3 w-3' : 'h-2 w-2 opacity-55 group-hover:opacity-100'}`}
                    style={{
                      backgroundColor: ch.accent,
                      boxShadow: active ? `0 0 0 2px ${isLight ? '#fff' : '#111'}, 0 0 0 3.5px ${ch.accent}` : undefined,
                    }}
                  />
                </button>
              );
            })}
          </div>
        </div>

        {/* Punchy single-line bold sans-serif headline + 1-line subtitle */}
        <h1 className="animate-ui-fade-up text-[34px] font-bold tracking-[-0.03em] sm:text-[42px]">
          Hôm nay thuyết trình gì?
        </h1>
        <p className={`animate-ui-fade-up mt-2 max-w-[500px] text-[14px] leading-relaxed ${subtitleCls}`}>
          {charMeta.tagline}
        </p>

        {/* ONE sleek pill-shaped prompt bar (border-radius: 9999px) */}
        <div className="animate-ui-fade-up relative mt-8 w-full">
          <div
            className={`flex h-[58px] w-full items-center gap-2 rounded-full border pl-2.5 pr-2 transition ${pillBarCls}`}
          >
            {/* Left: File / JSON import icon */}
            <button
              type="button"
              onClick={onOpenImport}
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition ${iconHoverCls}`}
              title="Nhập file JSON / HTML"
            >
              <Paperclip className="h-4 w-4" />
            </button>

            {/* Input */}
            <input
              ref={inputRef}
              type="text"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleSubmit();
                }
              }}
              placeholder="Mô tả chủ đề slide, lớp học hoặc ý tưởng..."
              className={`min-w-0 flex-1 bg-transparent text-[14.5px] focus:outline-none ${
                isLight ? 'placeholder:text-[#9A9A9A]' : 'placeholder:text-[#5F5F5F]'
              }`}
            />

            {/* Slide options compact icon */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setOptionsOpen((v) => !v);
                  setModelOpen(false);
                }}
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition ${iconHoverCls}`}
                title={`Tùy chọn (${slideCount} slide · ${audience})`}
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
              </button>

              {optionsOpen && (
                <>
                  <div className="fixed inset-0 z-20" onClick={() => setOptionsOpen(false)} />
                  <div
                    className={`animate-ui-pop-in absolute bottom-full right-0 z-30 mb-3 w-[250px] space-y-3 rounded-2xl border p-4 text-left ${popoverCls}`}
                  >
                    <div>
                      <label className={`mb-1 block text-[11px] font-medium ${subtitleCls}`}>
                        Đối tượng / Lớp học
                      </label>
                      <input
                        value={audience}
                        onChange={(e) => setAudience(e.target.value)}
                        className={`w-full rounded-lg border px-2.5 py-1.5 text-[12.5px] focus:outline-none ${
                          isLight ? 'border-[#E5E5E5] bg-[#FAFAFA]' : 'border-[#262626] bg-[#0E0E0E]'
                        }`}
                      />
                    </div>
                    <div>
                      <div className="mb-1 flex justify-between text-[11px]">
                        <span className={subtitleCls}>Số lượng slide</span>
                        <span className="font-mono font-semibold">{slideCount} slide</span>
                      </div>
                      <input
                        type="range"
                        min={3}
                        max={12}
                        value={slideCount}
                        onChange={(e) => setSlideCount(Number(e.target.value))}
                        className="studio-range w-full"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => setIncludeInteractive((v) => !v)}
                      className={`flex w-full items-center justify-between rounded-lg border px-2.5 py-1.5 text-[12px] transition ${
                        includeInteractive ? 'font-medium' : `${subtitleCls} border-transparent`
                      }`}
                      style={
                        includeInteractive
                          ? { borderColor: `${charMeta.accent}66`, color: charMeta.accent }
                          : undefined
                      }
                    >
                      <span>Gợi ý khối tương tác</span>
                      <span>{includeInteractive ? 'Bật' : 'Tắt'}</span>
                    </button>
                  </div>
                </>
              )}
            </div>

            {/* Compact Model Selector / Prompt-Only pill */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setModelOpen((o) => !o);
                  setOptionsOpen(false);
                }}
                className={`inline-flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-3 text-[12px] font-medium transition ${
                  isLight
                    ? 'border-[#E5E5E5] bg-[#F6F6F6] text-[#262626] hover:bg-[#EFEFEF]'
                    : 'border-[#2A2A2A] bg-[#1E1E1E] text-[#E5E5E5] hover:border-[#3A3A3A]'
                }`}
              >
                {settings.selectedProvider === 'prompt-only' ? (
                  <FileText className="h-3 w-3 opacity-80" />
                ) : (
                  <Sparkles className="h-3 w-3" style={{ color: charMeta.accent }} />
                )}
                <span>{activeProviderMeta.shortLabel}</span>
                <ChevronDown className="h-3 w-3 opacity-60" />
              </button>

              {modelOpen && (
                <>
                  <div className="fixed inset-0 z-20" onClick={() => setModelOpen(false)} />
                  <div
                    className={`animate-ui-pop-in absolute bottom-full right-0 z-30 mb-3 w-[290px] overflow-hidden rounded-2xl border p-1.5 text-left ${popoverCls}`}
                  >
                    <div className={`px-2.5 py-1.5 text-[10.5px] font-semibold uppercase tracking-wider ${subtitleCls}`}>
                      Chế độ tạo slide
                    </div>
                    {PROVIDER_OPTIONS.map((opt) => {
                      const active = settings.selectedProvider === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => handleSelectProvider(opt.id)}
                          className={`flex w-full items-start justify-between gap-2 rounded-xl px-2.5 py-2 text-left transition ${
                            active
                              ? isLight
                                ? 'bg-black/[0.06]'
                                : 'bg-white/[0.08]'
                              : isLight
                              ? 'hover:bg-black/[0.04]'
                              : 'hover:bg-white/[0.05]'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 text-[12.5px] font-medium">
                              <span className="whitespace-nowrap">{opt.label}</span>
                              {opt.isPro && !settings.isPro && <LockBadge compact label="Pro" />}
                            </div>
                            <div className={`mt-0.5 text-[11px] leading-snug ${subtitleCls}`}>{opt.desc}</div>
                          </div>
                          {active && <Check className="mt-0.5 h-3.5 w-3.5 shrink-0" style={{ color: charMeta.accent }} />}
                        </button>
                      );
                    })}
                    <div
                      className={`mt-1 flex items-center justify-between border-t px-2.5 py-2 text-[11px] ${
                        isLight ? 'border-[#EBEBEB]' : 'border-[#242424]'
                      } ${subtitleCls}`}
                    >
                      <span>Key lưu cục bộ</span>
                      <button
                        type="button"
                        onClick={() => {
                          setModelOpen(false);
                          onOpenApiKey();
                        }}
                        className="font-medium hover:underline"
                        style={{ color: charMeta.accent }}
                      >
                        Cấu hình API Key
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* Right: Circular send arrow button */}
            <button
              type="button"
              disabled={!topic.trim() || isGenerating}
              onClick={handleSubmit}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-30"
              style={{
                backgroundColor: isLight && !topic.trim() ? '#E5E5E5' : charMeta.accent,
                color: '#0A0A0A',
              }}
              title={
                settings.selectedProvider === 'prompt-only'
                  ? 'Tạo Prompt chuẩn biên tập'
                  : 'Tạo slide trực tiếp'
              }
            >
              {isGenerating ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <ArrowUp className="h-4 w-4 stroke-[2.5]" />
              )}
            </button>
          </div>
        </div>

        {/* Just 2 centered pill suggestion chips below the prompt bar */}
        <div className="animate-ui-fade-up mt-4 flex flex-wrap items-center justify-center gap-2">
          {QUICK_SUGGESTIONS.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => applySuggestion(s)}
              className={`rounded-full border px-4 py-1.5 text-[12.5px] font-medium transition ${chipCls}`}
            >
              {s.label}
            </button>
          ))}
        </div>

        {/* Quiet note when previewing a Pro sister on Free */}
        {!settings.isPro && settings.activeCharacter !== 'miku' && (
          <button
            type="button"
            onClick={() => onOpenPricing('quint-themes')}
            className={`mt-5 inline-flex items-center gap-1.5 text-[11.5px] transition hover:opacity-100 ${subtitleCls}`}
          >
            <Lock className="h-3 w-3" style={{ color: charMeta.accent }} />
            <span>
              Chủ đề <strong className="font-semibold" style={{ color: charMeta.accent }}>{charMeta.name}</strong> thuộc gói Pro ($2)
            </span>
          </button>
        )}
      </div>

      {/* Bottom-right circular Light / Dark studio theme toggle (Sun / Moon) */}
      <button
        type="button"
        onClick={onToggleStudioMode}
        className={`fixed bottom-5 right-5 z-20 flex h-10 w-10 items-center justify-center rounded-full border transition ${
          isLight
            ? 'border-[#E0E0E0] bg-white text-[#1A1A1A] shadow-sm hover:bg-[#F3F3F3]'
            : 'border-[#242424] bg-[#121212] text-[#D4D4D4] hover:border-[#3A3A3A] hover:text-white'
        }`}
        title={isLight ? 'Chuyển sang chế độ Tối' : 'Chuyển sang chế độ Sáng'}
        aria-label={isLight ? 'Chuyển sang chế độ Tối' : 'Chuyển sang chế độ Sáng'}
      >
        {isLight ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
      </button>
    </div>
  );
}
