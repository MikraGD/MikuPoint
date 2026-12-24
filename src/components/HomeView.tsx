import { useRef, useState } from 'react';
import {
  ArrowUp,
  Check,
  ChevronDown,
  FileText,
  GraduationCap,
  Leaf,
  Loader2,
  Lock,
  Moon,
  Plus,
  Rocket,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Upload,
} from 'lucide-react';
import { AIProvider, AppSettings, PromptRequest, QuintId, ThemeId } from '../types/deck';
import { CHARACTER_LIST, CHARACTERS, CharacterAvatar } from './ui/CharacterAvatar';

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
    label: 'Địa lí 7 · Môi trường nhiệt đới',
    topic:
      'Đặc điểm khí hậu, cảnh quan thiên nhiên và hoạt động kinh tế ở môi trường nhiệt đới gió mùa (Địa lí 7)',
    audience: 'Học sinh lớp 7',
    slideCount: 6,
    includeInteractive: true,
  },
  {
    id: 'pitch-vn',
    label: 'Pitch Deck · Gọi vốn Seed',
    topic: 'Pitch Deck gọi vốn Seed cho nền tảng học tập AI dành cho học sinh Việt Nam',
    audience: 'Nhà đầu tư & Ban giám khảo',
    slideCount: 7,
    includeInteractive: false,
  },
  {
    id: 'history-7',
    label: 'Lịch sử 7 · Nhà Lý và Đại Việt',
    topic:
      'Nhà Lý xây dựng và bảo vệ đất nước Đại Việt (Lịch sử 7): tổ chức chính quyền, luật pháp, quân đội và kinh tế',
    audience: 'Học sinh lớp 7',
    slideCount: 6,
    includeInteractive: true,
  },
  {
    id: 'climate-10',
    label: 'Địa lí 10 · Biến đổi khí hậu',
    topic:
      'Biến đổi khí hậu toàn cầu: nguyên nhân, hậu quả và các giải pháp phát triển bền vững',
    audience: 'Học sinh THPT',
    slideCount: 7,
    includeInteractive: true,
  },
];

function timeGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 11) return 'Chào buổi sáng';
  if (hour < 14) return 'Chào buổi trưa';
  if (hour < 18) return 'Chào buổi chiều';
  return 'Chào buổi tối';
}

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
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const isLight = settings.studioMode === 'light';
  const charMeta = CHARACTERS[settings.activeCharacter];
  const activeProviderMeta =
    PROVIDER_OPTIONS.find((p) => p.id === settings.selectedProvider) ?? PROVIDER_OPTIONS[0];

  // Claude-web inspired warm palette (Light + Dark studio parity)
  const shellCls = isLight ? 'bg-[#FAF9F5] text-[#141413]' : 'bg-[#262624] text-[#FAF9F5]';
  const subtitleCls = isLight ? 'text-[#6B6860]' : 'text-[#A6A198]';
  const faintCls = isLight ? 'text-[#8C887E]' : 'text-[#8A857D]';
  const topPillCls = isLight
    ? 'border-[#E5E2D9] bg-[#F5F3EE] text-[#4A463F]'
    : 'border-[#3B3A37] bg-[#30302E] text-[#C9C4BC]';
  const composerCls = isLight
    ? 'border-[#E3DFD5] bg-white shadow-[0_2px_12px_rgba(20,20,19,0.05)] focus-within:border-[#CFC8BA] focus-within:shadow-[0_6px_26px_rgba(20,20,19,0.09)]'
    : 'border-[#3D3B37] bg-[#30302E] shadow-[0_2px_16px_rgba(0,0,0,0.24)] focus-within:border-[#55524B] focus-within:shadow-[0_6px_28px_rgba(0,0,0,0.34)]';
  const softBtnCls = isLight
    ? 'text-[#5A574F] hover:bg-black/[0.05] hover:text-[#141413]'
    : 'text-[#B8B3AA] hover:bg-white/[0.07] hover:text-[#FAF9F5]';
  const chipCls = isLight
    ? 'border-[#E5E2D9] bg-[#FFFDF8] text-[#3F3C36] hover:border-[#CFC8BA] hover:bg-white'
    : 'border-[#3B3A37] bg-[#30302E] text-[#D6D2C9] hover:border-[#55524B] hover:bg-[#353532]';
  const popoverCls = isLight
    ? 'border-[#E5E2D9] bg-[#FFFDF8] text-[#141413] shadow-[0_18px_50px_rgba(20,20,19,0.16)]'
    : 'border-[#3D3B37] bg-[#30302E] text-[#FAF9F5] shadow-[0_18px_50px_rgba(0,0,0,0.5)]';
  const inputCls = isLight
    ? 'border-[#E5E2D9] bg-[#FAF9F5] text-[#141413] placeholder:text-[#9A958A] focus:border-[#CFC8BA]'
    : 'border-[#44423D] bg-[#262624] text-[#FAF9F5] placeholder:text-[#807B72] focus:border-[#5E5A52]';
  const rowHoverCls = isLight ? 'hover:bg-black/[0.045]' : 'hover:bg-white/[0.06]';
  const proBadgeCls = isLight
    ? 'border-[#D97757]/30 bg-[#D97757]/10 text-[#9A4A2C]'
    : 'border-[#D97757]/35 bg-[#D97757]/15 text-[#F0B49D]';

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
    textareaRef.current?.focus();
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
    <div className={`relative flex h-full min-w-0 flex-1 overflow-hidden transition-colors ${shellCls}`}>
      {/* Soft warm ambient glow — subtle Claude-web warmth */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background: isLight
            ? 'radial-gradient(ellipse 70% 50% at 50% 0%, rgba(217,119,87,0.075), transparent 65%)'
            : 'radial-gradient(ellipse 70% 50% at 50% 0%, rgba(217,119,87,0.09), transparent 65%)',
        }}
      />

      {/* Minimal Claude-style top bar */}
      <header className="pointer-events-none absolute inset-x-0 top-0 z-20 flex h-14 items-center justify-between gap-3 px-4 sm:px-6">
        <div className="pointer-events-auto flex items-center gap-2">
          <span className="font-serif text-[17px] font-medium tracking-tight sm:hidden">
            MikuPoint
          </span>
          <span
            className={`hidden items-center gap-1.5 rounded-full border px-3 py-1 text-[11.5px] font-medium sm:inline-flex ${topPillCls}`}
          >
            <span className="h-1.5 w-1.5 rounded-full bg-[#D97757]" />
            Trò chuyện mới
          </span>
        </div>
        <div className="pointer-events-auto flex items-center gap-1">
          <button
            type="button"
            onClick={onOpenImport}
            className={`hidden items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[12px] font-medium transition sm:inline-flex ${softBtnCls}`}
            title="Nhập file JSON / HTML có sẵn để chỉnh sửa"
          >
            <Upload className="h-3.5 w-3.5" />
            <span>Nhập bài có sẵn</span>
          </button>
          <button
            type="button"
            onClick={onOpenImport}
            className={`inline-flex h-8 w-8 items-center justify-center rounded-lg transition sm:hidden ${softBtnCls}`}
            title="Nhập file JSON / HTML"
          >
            <Upload className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={onToggleStudioMode}
            className={`inline-flex h-8 w-8 items-center justify-center rounded-lg transition ${softBtnCls}`}
            title={isLight ? 'Chuyển sang chế độ Tối' : 'Chuyển sang chế độ Sáng'}
            aria-label={isLight ? 'Chuyển sang chế độ Tối' : 'Chuyển sang chế độ Sáng'}
          >
            {isLight ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
          </button>
        </div>
      </header>

      <div className="relative z-10 flex h-full w-full flex-1 overflow-y-auto">
        <div className="mx-auto flex min-h-full w-full max-w-[760px] flex-col items-center justify-center px-4 pb-8 pt-16 sm:px-6">
          <div className="w-full">
            {/* Serif greeting — Claude new-chat cadence */}
            <div className="text-center">
              <h1 className="font-serif text-[30px] font-medium leading-[1.15] tracking-[-0.02em] sm:text-[38px]">
                {timeGreeting()}, bạn.
              </h1>
              <p className={`mx-auto mt-2.5 max-w-[480px] text-[13.5px] leading-relaxed sm:text-[14px] ${subtitleCls}`}>
                Hôm nay mình cùng dựng bài thuyết trình nào? Kể mình nghe chủ đề, mình lo phần
                còn lại.
              </p>
            </div>

            {/* 5-sister narrator selector — Claude-clean segmented pill */}
            <div className="mt-5 flex flex-col items-center gap-2">
              <div
                className={`inline-flex max-w-full items-center gap-0.5 overflow-x-auto rounded-full border p-1 shadow-sm ${
                  isLight
                    ? 'border-[#E5E2D9] bg-[#FFFDF8]'
                    : 'border-[#3B3A37] bg-[#2C2C2A]'
                }`}
                title="Chọn người dẫn chuyện & phong cách chủ đề"
              >
                {CHARACTER_LIST.map((ch) => {
                  const active = settings.activeCharacter === ch.id;
                  const locked = !settings.isPro && ch.id !== 'miku';
                  return (
                    <button
                      key={ch.id}
                      type="button"
                      onClick={() => onSelectCharacter(ch.id)}
                      title={`${ch.name} · ${ch.shortRole}${locked ? ' (chủ đề Pro)' : ''}`}
                      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full py-1 pl-1 pr-2 text-[11.5px] font-medium transition ${
                        active
                          ? isLight
                            ? 'bg-[#D97757]/12 text-[#8A4025]'
                            : 'bg-[#D97757]/18 text-[#F4C2AD]'
                          : isLight
                          ? 'text-[#6B6860] hover:bg-black/[0.045] hover:text-[#141413]'
                          : 'text-[#A6A198] hover:bg-white/[0.06] hover:text-[#FAF9F5]'
                      }`}
                    >
                      <span
                        className="inline-flex rounded-full"
                        style={{
                          boxShadow: active
                            ? `0 0 0 2px ${isLight ? '#FFFDF8' : '#2C2C2A'}, 0 0 0 3.5px ${ch.accent}`
                            : undefined,
                        }}
                      >
                        <CharacterAvatar character={ch.id} size={24} ring={false} />
                      </span>
                      <span className="hidden sm:inline">{ch.name}</span>
                      {locked && <Lock className="hidden h-2.5 w-2.5 opacity-55 sm:inline" />}
                    </button>
                  );
                })}
              </div>
              <p className={`text-center text-[11.5px] leading-relaxed ${faintCls}`}>
                <span
                  className="font-medium"
                  style={{ color: isLight ? charMeta.accent : charMeta.accent }}
                >
                  {charMeta.name}
                </span>{' '}
                · {charMeta.tagline}
              </p>
            </div>

            {/* Claude-style composer card */}
            <div className="mt-6 w-full">
              <div
                className={`relative rounded-[24px] border transition-shadow duration-300 ${composerCls}`}
              >
                <textarea
                  ref={textareaRef}
                  rows={3}
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                      e.preventDefault();
                      handleSubmit();
                    }
                  }}
                  placeholder="Mô tả chủ đề, lớp học hoặc ý tưởng bài thuyết trình..."
                  aria-label="Mô tả chủ đề bài thuyết trình"
                  className={`block min-h-[96px] w-full resize-none rounded-t-[24px] bg-transparent px-4 pb-1 pt-4 text-[14.5px] leading-relaxed focus:outline-none sm:px-5 ${
                    isLight
                      ? 'text-[#141413] placeholder:text-[#9A958A]'
                      : 'text-[#FAF9F5] placeholder:text-[#807B72]'
                  }`}
                />

                {/* Composer toolbar: attach + options | model + send */}
                <div className="flex flex-wrap items-center justify-between gap-2 px-3 pb-2.5 pt-1 sm:px-3.5">
                  <div className="flex min-w-0 items-center gap-0.5">
                    <button
                      type="button"
                      onClick={onOpenImport}
                      className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition active:scale-95 ${softBtnCls}`}
                      title="Đính kèm / nhập file JSON hoặc HTML"
                      aria-label="Đính kèm hoặc nhập file"
                    >
                      <Plus className="h-4 w-4" />
                    </button>

                    {/* Options popover */}
                    <div className="relative">
                      <button
                        type="button"
                        onClick={() => {
                          setOptionsOpen((v) => !v);
                          setModelOpen(false);
                        }}
                        className={`inline-flex h-8 max-w-[190px] items-center gap-1.5 rounded-lg px-2.5 text-[12px] font-medium transition active:scale-[0.98] ${softBtnCls}`}
                        title={`Tùy chọn: ${slideCount} slide · ${audience}`}
                      >
                        <SlidersHorizontal className="h-3.5 w-3.5 shrink-0" />
                        <span className="hidden truncate sm:inline">{slideCount} slide</span>
                        <ChevronDown
                          className={`h-3 w-3 shrink-0 opacity-60 transition ${optionsOpen ? 'rotate-180' : ''}`}
                        />
                      </button>

                      {optionsOpen && (
                        <>
                          <div
                            className="fixed inset-0 z-30"
                            onClick={() => setOptionsOpen(false)}
                          />
                          <div
                            className={`animate-ui-pop-in absolute bottom-[calc(100%+14px)] left-0 z-40 w-[288px] max-w-[calc(100vw-32px)] space-y-3.5 rounded-2xl border p-4 text-left ${popoverCls}`}
                          >
                            <div>
                              <label
                                className={`mb-1.5 block text-[11px] font-semibold ${subtitleCls}`}
                              >
                                Đối tượng / Lớp học
                              </label>
                              <input
                                value={audience}
                                onChange={(e) => setAudience(e.target.value)}
                                className={`w-full rounded-xl border px-3 py-2 text-[12.5px] focus:outline-none ${inputCls}`}
                              />
                            </div>
                            <div>
                              <div className="mb-1.5 flex items-center justify-between text-[11.5px]">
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
                                style={{ accentColor: '#D97757' }}
                              />
                              <div className={`mt-1 flex justify-between text-[10px] ${faintCls}`}>
                                <span>Gọn (3)</span>
                                <span>Chi tiết (12)</span>
                              </div>
                            </div>
                            <button
                              type="button"
                              role="switch"
                              aria-checked={includeInteractive}
                              onClick={() => setIncludeInteractive((v) => !v)}
                              className={`flex w-full items-center justify-between gap-3 rounded-xl border px-3 py-2 text-left transition ${
                                isLight
                                  ? 'border-[#E5E2D9] bg-[#FAF9F5] hover:border-[#CFC8BA]'
                                  : 'border-[#44423D] bg-[#262624] hover:border-[#5A564F]'
                              }`}
                            >
                              <span>
                                <span className="block text-[12px] font-medium">
                                  Gợi ý khối tương tác
                                </span>
                                <span className={`block text-[10.5px] ${faintCls}`}>
                                  Quiz, bản đồ, so sánh
                                </span>
                              </span>
                              <span
                                className={`relative inline-flex h-4 w-7 shrink-0 rounded-full transition ${
                                  includeInteractive
                                    ? 'bg-[#D97757]'
                                    : isLight
                                    ? 'bg-[#D8D3C9]'
                                    : 'bg-[#4A4844]'
                                }`}
                              >
                                <span
                                  className={`absolute top-0.5 h-3 w-3 rounded-full bg-white shadow transition-all ${
                                    includeInteractive ? 'left-3.5' : 'left-0.5'
                                  }`}
                                />
                              </span>
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-1">
                    {/* Model selector popover */}
                    <div className="relative">
                      <button
                        type="button"
                        onClick={() => {
                          setModelOpen((o) => !o);
                          setOptionsOpen(false);
                        }}
                        className={`inline-flex h-8 items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 text-[12px] font-medium transition active:scale-[0.98] ${softBtnCls}`}
                        title="Chọn chế độ tạo slide"
                      >
                        {settings.selectedProvider === 'prompt-only' ? (
                          <FileText className="h-3.5 w-3.5 opacity-75" />
                        ) : (
                          <Sparkles className="h-3.5 w-3.5 text-[#D97757]" />
                        )}
                        <span>{activeProviderMeta.shortLabel}</span>
                        <ChevronDown
                          className={`h-3 w-3 opacity-60 transition ${modelOpen ? 'rotate-180' : ''}`}
                        />
                      </button>

                      {modelOpen && (
                        <>
                          <div className="fixed inset-0 z-30" onClick={() => setModelOpen(false)} />
                          <div
                            className={`animate-ui-pop-in absolute bottom-[calc(100%+14px)] right-0 z-40 w-[304px] max-w-[calc(100vw-32px)] overflow-hidden rounded-2xl border p-1.5 text-left ${popoverCls}`}
                          >
                            <div
                              className={`px-2.5 py-1.5 text-[10.5px] font-semibold uppercase tracking-wider ${faintCls}`}
                            >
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
                                        ? 'bg-[#D97757]/10'
                                        : 'bg-[#D97757]/15'
                                      : rowHoverCls
                                  }`}
                                >
                                  <div className="min-w-0">
                                    <div className="flex items-center gap-1.5 text-[12.5px] font-medium">
                                      <span className="whitespace-nowrap">{opt.label}</span>
                                      {opt.isPro && !settings.isPro && (
                                        <span
                                          className={`inline-flex items-center gap-0.5 rounded-full border px-1.5 py-0.5 text-[9.5px] font-semibold ${proBadgeCls}`}
                                        >
                                          <Lock className="h-2 w-2" />
                                          Pro
                                        </span>
                                      )}
                                    </div>
                                    <div className={`mt-0.5 text-[11px] leading-snug ${faintCls}`}>
                                      {opt.desc}
                                    </div>
                                  </div>
                                  {active && (
                                    <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#D97757]" />
                                  )}
                                </button>
                              );
                            })}
                            <div
                              className={`mt-1 flex items-center justify-between border-t px-2.5 py-2 text-[11px] ${
                                isLight ? 'border-[#ECE8DF]' : 'border-[#3F3D38]'
                              } ${subtitleCls}`}
                            >
                              <span>Key lưu cục bộ trong trình duyệt</span>
                              <button
                                type="button"
                                onClick={() => {
                                  setModelOpen(false);
                                  onOpenApiKey();
                                }}
                                className="font-semibold text-[#D97757] hover:underline"
                              >
                                Cấu hình
                              </button>
                            </div>
                          </div>
                        </>
                      )}
                    </div>

                    <button
                      type="button"
                      disabled={!topic.trim() || isGenerating}
                      onClick={handleSubmit}
                      className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#D97757] text-white shadow-sm transition hover:bg-[#C96442] active:scale-95 disabled:cursor-not-allowed disabled:bg-[#D97757]/30 disabled:text-white/80"
                      title={
                        settings.selectedProvider === 'prompt-only'
                          ? 'Tạo Prompt chuẩn biên tập'
                          : 'Tạo slide trực tiếp'
                      }
                      aria-label="Gửi yêu cầu tạo bài thuyết trình"
                    >
                      {isGenerating ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <ArrowUp className="h-4 w-4 stroke-[2.5]" />
                      )}
                    </button>
                  </div>
                </div>
              </div>

              {/* Claude-style suggestion chips */}
              <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                {QUICK_SUGGESTIONS.map((s) => {
                  const active = topic === s.topic;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => applySuggestion(s)}
                      className={`inline-flex max-w-full items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-[12px] font-medium transition active:scale-[0.98] ${
                        active
                          ? isLight
                            ? 'border-[#D97757]/45 bg-[#D97757]/10 text-[#8A4025]'
                            : 'border-[#D97757]/50 bg-[#D97757]/15 text-[#F4C2AD]'
                          : chipCls
                      }`}
                    >
                      {s.id === 'pitch-vn' ? (
                        <Rocket className="h-3.5 w-3.5 shrink-0 text-[#D97757]" />
                      ) : s.id === 'history-7' ? (
                        <FileText className="h-3.5 w-3.5 shrink-0 text-[#D97757]" />
                      ) : s.id === 'climate-10' ? (
                        <Leaf className="h-3.5 w-3.5 shrink-0 text-[#D97757]" />
                      ) : (
                        <GraduationCap className="h-3.5 w-3.5 shrink-0 text-[#D97757]" />
                      )}
                      <span className="truncate">{s.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Quiet Pro notes + Claude-style footnote */}
            <div className="mt-5 flex flex-col items-center gap-2">
              {!settings.isPro && settings.activeCharacter !== 'miku' && (
                <button
                  type="button"
                  onClick={() => onOpenPricing('quint-themes')}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-medium transition ${
                    isLight
                      ? 'border-[#D97757]/25 bg-[#D97757]/[0.06] text-[#8A4025] hover:bg-[#D97757]/10'
                      : 'border-[#D97757]/30 bg-[#D97757]/10 text-[#F0B49D] hover:bg-[#D97757]/15'
                  }`}
                >
                  <Lock className="h-3 w-3" />
                  <span>
                    Chủ đề{' '}
                    <strong className="font-semibold" style={{ color: charMeta.accent }}>
                      {charMeta.name}
                    </strong>{' '}
                    thuộc gói Pro ($2)
                  </span>
                </button>
              )}
              <p className={`max-w-[480px] text-center text-[11px] leading-relaxed ${faintCls}`}>
                MikuPoint là studio trình chiếu chạy hoàn toàn trong trình duyệt. Nội dung do AI
                gợi ý có thể cần bạn kiểm tra lại trước khi trình bày.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
