import { useState } from 'react';
import {
  AlignLeft,
  AlignCenter,
  AlignRight,
  Trash2,
  Copy,
  ArrowUp,
  ArrowDown,
  Lock,
  Play,
  RotateCcw,
  Plus,
  LayoutTemplate,
  Sparkles,
  Loader2,
  Send,
  ListChecks,
  ArrowLeftRight,
  MapPin,
  Clock,
  Image as ImageIcon,
  Search,
} from 'lucide-react';
import {
  AppSettings,
  ChartBlockData,
  ChartItem,
  CompareSlideData,
  Deck,
  EntranceType,
  EmphasisType,
  ExitType,
  FontFamilyKey,
  MapRegionData,
  QuizBlockData,
  QuizQuestion,
  Slide,
  SlideElement,
  ThemeId,
  TimelineBlockData,
  TimelineItem,
} from '../types/deck';
import { FONT_OPTIONS, FREE_THEMES, QUINT_THEMES, getFontStack, getTheme } from '../data/themes';
import {
  EMPHASES,
  ENTRANCE_DURATION_PRESETS,
  ENTRANCES,
  EXITS,
  TRANSITIONS,
} from '../data/animations';
import {
  QUIZ_MAX_OPTIONS,
  QUIZ_MIN_OPTIONS,
  addQuizOptionToQuestion,
  getQuizQuestions,
  quizOptionLabel,
  removeQuizOptionFromQuestion,
  updateQuizQuestionAt,
} from '../data/quizUtils';
import {
  StockImageResult,
  normalizeImageQuery,
  searchRelevantImages,
} from '../services/stockImages';
import { QuintMotif } from './ui/QuintMotif';
import { LockBadge } from './ui/LockBadge';
import { ProFeature } from '../services/entitlements';

interface InspectorSidebarProps {
  deck: Deck;
  slide: Slide;
  element: SlideElement | null;
  settings: AppSettings;
  onUpdateDeckTheme: (themeId: ThemeId) => void;
  onUpdateSlide: (patch: Partial<Slide>) => void;
  onUpdateElement: (patch: Partial<SlideElement>) => void;
  /** Debounced-undo content update for typing fields (grouped per field key). */
  onUpdateElementContent?: (patch: Partial<SlideElement>, groupKey: string) => void;
  /** Active multi-question quiz index (synced with the canvas). */
  quizQuestionIdx?: number;
  onQuizQuestionIdxChange?: (index: number) => void;
  onDeleteElement: () => void;
  onDuplicateElement: () => void;
  onLayerMove: (dir: 'up' | 'down') => void;
  onRequirePro: (feature: ProFeature) => void;
  onPreviewSlide: () => void;
  onReplayElement: () => void;
  onReplaceLayout: () => void;
  onRegenerateCustomInteractive?: () => void;
  onApplySlideAI?: (instruction: string) => Promise<boolean>;
  slideAiBusy?: boolean;
  hasDirectAI?: boolean;
}

export function InspectorSidebar({
  deck,
  slide,
  element,
  settings,
  onUpdateDeckTheme,
  onUpdateSlide,
  onUpdateElement,
  onUpdateElementContent,
  quizQuestionIdx,
  onQuizQuestionIdxChange,
  onDeleteElement,
  onDuplicateElement,
  onLayerMove,
  onRequirePro,
  onPreviewSlide,
  onReplayElement,
  onReplaceLayout,
  onRegenerateCustomInteractive,
  onApplySlideAI,
  slideAiBusy = false,
  hasDirectAI = false,
}: InspectorSidebarProps) {
  const [slideAiPrompt, setSlideAiPrompt] = useState('');
  const [localQuizIdx, setLocalQuizIdx] = useState(0);
  const [photoQuery, setPhotoQuery] = useState('');
  const [photoResults, setPhotoResults] = useState<StockImageResult[]>([]);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [photoError, setPhotoError] = useState('');
  const [photoHint, setPhotoHint] = useState<string>('');
  const theme = getTheme(deck.themeId);
  const isLight = settings.studioMode === 'light';

  const submitSlideAi = async () => {
    const clean = slideAiPrompt.trim();
    if (!clean || !onApplySlideAI || slideAiBusy) return;
    const ok = await onApplySlideAI(clean);
    if (ok) setSlideAiPrompt('');
  };

  const runPhotoSearch = async (rawQuery: string) => {
    const query = normalizeImageQuery(rawQuery);
    if (!query) {
      setPhotoError('Nhập vài từ khoá mô tả ảnh bạn muốn (ví dụ: “ruộng bậc thang Sa Pa”).');
      return;
    }
    setPhotoBusy(true);
    setPhotoError('');
    setPhotoHint('');
    try {
      const results = await searchRelevantImages(query, { limit: 6 });
      setPhotoResults(results);
      if (results.length === 0) {
        setPhotoError('Không tìm thấy ảnh phù hợp. Thử từ khoá chung hơn (tiếng Anh thường khớp tốt hơn).');
      }
    } catch {
      setPhotoError('Không tra được ảnh (mạng bị chặn?). Thử lại hoặc dán URL ảnh trực tiếp.');
    } finally {
      setPhotoBusy(false);
    }
  };

  const pickPhoto = (photo: StockImageResult) => {
    onUpdateElement({
      src: photo.url,
      imageQuery: normalizeImageQuery(photo.title) || undefined,
      alt: photo.title || element?.alt,
    });
    setPhotoHint(
      `Đã dùng ảnh: ${photo.title}${photo.author ? ` · ${photo.author}` : ''}${
        photo.license ? ` · ${photo.license}` : ''
      }`
    );
  };

  const panelCls = isLight
    ? 'bg-[#FBFAF7] border-[#E5E2D9] text-[#1F1E1D]'
    : 'bg-[#1F1E1D] border-[#2B2A27] text-[#F5F3EE]';
  const cardCls = isLight
    ? 'border-[#E5E2D9] bg-white text-[#141413]'
    : 'border-[#33322F] bg-[#262624] text-[#F5F3EE]';
  const dividerCls = isLight ? 'divide-[#ECE8DF]' : 'divide-[#2B2A27]';
  const borderCls = isLight ? 'border-[#E5E2D9]' : 'border-[#2B2A27]';
  const mutedCls = isLight ? 'text-[#6B6860]' : 'text-[#A6A198]';
  const btnGhostCls = isLight
    ? 'hover:bg-black/5 text-[#4A463F]'
    : 'hover:bg-white/10 text-[#C9C4BC]';
  const dashedBtnCls = `flex w-full items-center justify-center gap-1.5 rounded-lg border border-dashed px-2.5 py-1.5 text-[12px] font-medium transition disabled:opacity-40 ${
    isLight
      ? 'border-[#D4D4D4] text-[#404040] hover:bg-black/5'
      : 'border-white/15 text-[#c7c2b9] hover:bg-white/10'
  }`;
  const fieldLabelCls = `mb-1 block text-[11.5px] ${mutedCls}`;
  const contentInputCls = `w-full rounded-lg border px-2.5 py-1.5 text-[12px] focus:outline-none ${cardCls}`;

  const handleSelectTransition = (tr: (typeof TRANSITIONS)[number]) => {
    if (tr.isPro && !settings.isPro) {
      onRequirePro(tr.id === 'morph' ? 'morph-transitions' : 'zoom-transitions');
      return;
    }
    onUpdateSlide({ transition: tr.id });
  };

  const handleThemeClick = (id: ThemeId, isPro: boolean) => {
    if (isPro && !settings.isPro) {
      onRequirePro('quint-themes');
      return;
    }
    onUpdateDeckTheme(id);
  };

  const activeFont = element?.fontFamily || theme.bodyFont;

  const quizData = element?.type === 'interactive-quiz' ? element.quizData : undefined;
  const quizQuestions = quizData ? getQuizQuestions(quizData) : [];
  const rawQuizIdx = quizQuestionIdx ?? localQuizIdx;
  const activeQuizIdx = Math.max(0, Math.min(rawQuizIdx, Math.max(0, quizQuestions.length - 1)));
  const activeQuizQuestion = quizQuestions[activeQuizIdx];
  const selectQuizIdx = (idx: number) => {
    if (onQuizQuestionIdxChange) onQuizQuestionIdxChange(idx);
    else setLocalQuizIdx(idx);
  };

  /** Typing-friendly update: one debounced undo snapshot per field edit burst. */
  const updateContent = (patch: Partial<SlideElement>, groupKey: string) => {
    if (onUpdateElementContent) onUpdateElementContent(patch, groupKey);
    else onUpdateElement(patch);
  };

  // ---- Quiz content ----
  const updateQuizData = (
    updater: (prev: QuizBlockData) => QuizBlockData,
    groupKey?: string
  ) => {
    if (!element?.quizData) return;
    const next = updater(element.quizData);
    if (groupKey) updateContent({ quizData: next }, groupKey);
    else onUpdateElement({ quizData: next });
  };
  const updateActiveQuizQuestion = (patch: Partial<QuizQuestion>, groupKey?: string) => {
    if (!element?.quizData) return;
    const next = updateQuizQuestionAt(element.quizData, activeQuizIdx, patch);
    if (groupKey) updateContent({ quizData: next }, groupKey);
    else onUpdateElement({ quizData: next });
  };
  const updateQuizBadge = (value: string) => {
    updateQuizData((prev) => ({ ...prev, badge: value }), 'quiz-badge');
  };
  const updateQuizQuestionText = (value: string) => {
    updateActiveQuizQuestion({ question: value }, `quiz-q${activeQuizIdx}-question`);
  };
  const updateQuizOptionText = (optId: string, value: string) => {
    if (!activeQuizQuestion) return;
    updateActiveQuizQuestion(
      {
        options: activeQuizQuestion.options.map((o) => (o.id === optId ? { ...o, text: value } : o)),
      },
      `quiz-q${activeQuizIdx}-opt-${optId}`
    );
  };
  const updateQuizCorrect = (optId: string) => {
    updateActiveQuizQuestion({ correctId: optId });
  };
  const addQuizOption = () => {
    if (!activeQuizQuestion) return;
    updateActiveQuizQuestion(addQuizOptionToQuestion(activeQuizQuestion));
  };
  const removeQuizOption = (optId: string) => {
    if (!activeQuizQuestion) return;
    updateActiveQuizQuestion(removeQuizOptionFromQuestion(activeQuizQuestion, optId));
  };
  const updateQuizExplanation = (value: string) => {
    updateActiveQuizQuestion({ explanation: value }, `quiz-q${activeQuizIdx}-explanation`);
  };

  // ---- Compare content ----
  const updateCompare = (patch: Partial<CompareSlideData>, groupKey?: string) => {
    if (!element?.compareData) return;
    const next = { ...element.compareData, ...patch };
    if (groupKey) updateContent({ compareData: next }, groupKey);
    else onUpdateElement({ compareData: next });
  };

  // ---- Map content ----
  const updateMap = (patch: Partial<NonNullable<SlideElement['mapData']>>, groupKey?: string) => {
    if (!element?.mapData) return;
    const next = { ...element.mapData, ...patch };
    if (groupKey) updateContent({ mapData: next }, groupKey);
    else onUpdateElement({ mapData: next });
  };
  const updateMapRegion = (id: string, patch: Partial<MapRegionData>, groupKey?: string) => {
    if (!element?.mapData) return;
    updateMap(
      { regions: element.mapData.regions.map((r) => (r.id === id ? { ...r, ...patch } : r)) },
      groupKey
    );
  };

  // ---- Chart content ----
  const updateChart = (patch: Partial<ChartBlockData>, groupKey?: string) => {
    if (!element?.chartData) return;
    const next = { ...element.chartData, ...patch };
    if (groupKey) updateContent({ chartData: next }, groupKey);
    else onUpdateElement({ chartData: next });
  };
  const updateChartItem = (id: string, patch: Partial<ChartItem>, groupKey?: string) => {
    if (!element?.chartData) return;
    updateChart(
      {
        items: element.chartData.items.map((it) => (it.id === id ? { ...it, ...patch } : it)),
      },
      groupKey
    );
  };
  const addChartItem = () => {
    if (!element?.chartData) return;
    updateChart({
      items: [
        ...element.chartData.items,
        { id: `ci-${Date.now().toString(36)}`, label: 'Hạng mục mới', value: 50 },
      ],
    });
  };
  const removeChartItem = (id: string) => {
    if (!element?.chartData) return;
    updateChart({ items: element.chartData.items.filter((it) => it.id !== id) });
  };

  // ---- Timeline content ----
  const updateTimeline = (patch: Partial<TimelineBlockData>, groupKey?: string) => {
    if (!element?.timelineData) return;
    const next = { ...element.timelineData, ...patch };
    if (groupKey) updateContent({ timelineData: next }, groupKey);
    else onUpdateElement({ timelineData: next });
  };
  const updateTimelineItem = (id: string, patch: Partial<TimelineItem>, groupKey?: string) => {
    if (!element?.timelineData) return;
    updateTimeline(
      {
        items: element.timelineData.items.map((it) => (it.id === id ? { ...it, ...patch } : it)),
      },
      groupKey
    );
  };
  const addTimelineItem = () => {
    if (!element?.timelineData) return;
    const items = element.timelineData.items;
    if (items.length >= 6) return;
    updateTimeline({
      items: [
        ...items,
        {
          id: `ti-${Date.now().toString(36)}`,
          time: '2026',
          title: 'Cột mốc mới',
          description: 'Mô tả ngắn gọn cột mốc này.',
        },
      ],
    });
  };
  const removeTimelineItem = (id: string) => {
    if (!element?.timelineData) return;
    updateTimeline({ items: element.timelineData.items.filter((it) => it.id !== id) });
  };

  return (
    <aside className={`flex h-full w-[288px] shrink-0 flex-col overflow-y-auto border-l transition-colors ${panelCls}`}>
      {/* Header */}
      <div className={`flex items-center justify-between border-b px-4 py-3 ${borderCls}`}>
        <span className={`text-[11px] font-semibold uppercase tracking-wider ${mutedCls}`}>
          {element ? `Phần tử · ${element.type}` : 'Thuộc tính Slide'}
        </span>
        <button
          onClick={onPreviewSlide}
          className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium transition active:scale-95 ${btnGhostCls}`}
          title="Xem thử trình chiếu từ slide này"
        >
          <Play className="h-3 w-3 fill-current" />
          <span className="whitespace-nowrap">Xem thử</span>
        </button>
      </div>

      {/* Selected Element Controls */}
      {element ? (
        <div className={`divide-y ${dividerCls}`}>
          {/* ---- Content editor: Quiz (top, above Position & Size) ---- */}
          {element.type === 'interactive-quiz' && element.quizData && activeQuizQuestion && (
            <div className="space-y-2.5 p-4" data-mp-content-editor="quiz">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#d97757]">
                  <ListChecks className="h-3.5 w-3.5" />
                  NỘI DUNG QUIZ
                </span>
                <span className={`text-[10.5px] ${mutedCls}`}>
                  {quizQuestions.length} câu
                </span>
              </div>

              {quizQuestions.length > 1 && (
                <div className="flex flex-wrap gap-1.5">
                  {quizQuestions.map((q, idx) => (
                    <button
                      key={q.id || idx}
                      type="button"
                      onClick={() => selectQuizIdx(idx)}
                      className={`rounded-full border px-2.5 py-1 text-[11px] font-medium transition ${
                        idx === activeQuizIdx
                          ? isLight
                            ? 'border-[#D97757] bg-[#D97757]/15 text-[#8A4025]'
                            : 'border-[#D97757] bg-[#D97757]/20 text-[#F4C2AD]'
                          : `${cardCls} hover:border-[#D97757]/50`
                      }`}
                      title={`Sửa câu ${idx + 1}`}
                    >
                      Câu {idx + 1}
                    </button>
                  ))}
                </div>
              )}

              <div>
                <label className={fieldLabelCls}>Nhãn quiz</label>
                <input
                  type="text"
                  value={element.quizData.badge || ''}
                  onChange={(e) => updateQuizBadge(e.target.value)}
                  placeholder="VD: QUIZ LỚP HỌC"
                  className={contentInputCls}
                />
              </div>

              <div>
                <label className={fieldLabelCls}>Câu hỏi</label>
                <textarea
                  rows={3}
                  value={activeQuizQuestion.question}
                  onChange={(e) => updateQuizQuestionText(e.target.value)}
                  placeholder="Nhập câu hỏi..."
                  className={`w-full resize-none rounded-lg border px-2.5 py-1.5 text-[12px] leading-relaxed focus:outline-none ${cardCls}`}
                />
              </div>

              <div>
                <div className="mb-1 flex items-center justify-between gap-2">
                  <span className={`text-[11.5px] ${mutedCls}`}>Đáp án</span>
                  <span className={`text-[10px] ${mutedCls}`}>Chọn ô tròn = đáp án đúng</span>
                </div>
                <div className="space-y-1.5">
                  {activeQuizQuestion.options.map((opt, idx) => {
                    const isCorrect = opt.id === activeQuizQuestion.correctId;
                    const letter = opt.label || quizOptionLabel(idx);
                    return (
                      <div
                        key={opt.id}
                        className={`flex items-center gap-1.5 rounded-lg border px-1.5 py-1 ${
                          isCorrect
                            ? isLight
                              ? 'border-[#D97757]/55 bg-[#D97757]/[0.07]'
                              : 'border-[#D97757]/55 bg-[#D97757]/10'
                            : cardCls
                        }`}
                      >
                        <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-[#d97757]/15 text-[10.5px] font-bold text-[#d97757]">
                          {letter}
                        </span>
                        <input
                          type="text"
                          value={opt.text}
                          onChange={(e) => updateQuizOptionText(opt.id, e.target.value)}
                          placeholder={`Đáp án ${letter}`}
                          className="min-w-0 flex-1 bg-transparent px-1 py-1 text-[12px] focus:outline-none"
                        />
                        <input
                          type="radio"
                          name={`quiz-correct-${element.id}`}
                          checked={isCorrect}
                          onChange={() => updateQuizCorrect(opt.id)}
                          className="h-3.5 w-3.5 shrink-0 cursor-pointer accent-[#d97757]"
                          title={`Đánh dấu ${letter} là đáp án đúng`}
                          aria-label={`Đánh dấu ${letter} là đáp án đúng`}
                        />
                        <button
                          type="button"
                          onClick={() => removeQuizOption(opt.id)}
                          disabled={activeQuizQuestion.options.length <= QUIZ_MIN_OPTIONS}
                          className="shrink-0 rounded-md p-1 text-[#8c8c8c] transition hover:bg-rose-500/15 hover:text-rose-500 disabled:opacity-30"
                          title="Xóa đáp án"
                          aria-label="Xóa đáp án"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    );
                  })}
                </div>
                <button
                  type="button"
                  onClick={addQuizOption}
                  disabled={activeQuizQuestion.options.length >= QUIZ_MAX_OPTIONS}
                  className={`mt-1.5 ${dashedBtnCls}`}
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Thêm đáp án (2–6)</span>
                </button>
              </div>

              <div>
                <label className={fieldLabelCls}>Giải thích (hiện khi chọn đáp án)</label>
                <textarea
                  rows={3}
                  value={activeQuizQuestion.explanation || ''}
                  onChange={(e) => updateQuizExplanation(e.target.value)}
                  placeholder="Giải thích đáp án đúng..."
                  className={`w-full resize-none rounded-lg border px-2.5 py-1.5 text-[12px] leading-relaxed focus:outline-none ${cardCls}`}
                />
              </div>

              <p className={`text-[10.5px] leading-relaxed ${mutedCls}`}>
                Nhấp đúp câu hỏi hoặc đáp án trên canvas để sửa nhanh. Thay đổi tự lưu và gộp thành một bước hoàn tác.
              </p>
            </div>
          )}

          {/* ---- Content editor: Compare ---- */}
          {element.type === 'interactive-compare' && element.compareData && (
            <div className="space-y-2.5 p-4" data-mp-content-editor="compare">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#d97757]">
                  <ArrowLeftRight className="h-3.5 w-3.5" />
                  NỘI DUNG SO SÁNH
                </span>
                <span className={`text-[10.5px] ${mutedCls}`}>Trước / Sau</span>
              </div>

              <div className="grid grid-cols-2 gap-1.5">
                <div>
                  <label className={fieldLabelCls}>Mốc trước</label>
                  <input
                    type="text"
                    value={element.compareData.beforeYear || ''}
                    onChange={(e) => updateCompare({ beforeYear: e.target.value }, 'compare-before-year')}
                    placeholder="VD: 2000"
                    className={contentInputCls}
                  />
                </div>
                <div>
                  <label className={fieldLabelCls}>Mốc sau</label>
                  <input
                    type="text"
                    value={element.compareData.afterYear || ''}
                    onChange={(e) => updateCompare({ afterYear: e.target.value }, 'compare-after-year')}
                    placeholder="VD: 2025"
                    className={contentInputCls}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-1.5">
                <div>
                  <label className={fieldLabelCls}>Nhãn trước</label>
                  <input
                    type="text"
                    value={element.compareData.beforeLabel || ''}
                    onChange={(e) => updateCompare({ beforeLabel: e.target.value }, 'compare-before-label')}
                    placeholder="VD: Trước thay đổi"
                    className={contentInputCls}
                  />
                </div>
                <div>
                  <label className={fieldLabelCls}>Nhãn sau</label>
                  <input
                    type="text"
                    value={element.compareData.afterLabel || ''}
                    onChange={(e) => updateCompare({ afterLabel: e.target.value }, 'compare-after-label')}
                    placeholder="VD: Sau thay đổi"
                    className={contentInputCls}
                  />
                </div>
              </div>

              <div>
                <label className={fieldLabelCls}>Chú thích trước</label>
                <textarea
                  rows={2}
                  value={element.compareData.beforeCaption || ''}
                  onChange={(e) => updateCompare({ beforeCaption: e.target.value }, 'compare-before-caption')}
                  placeholder="Mô tả trạng thái trước..."
                  className={`w-full resize-none rounded-lg border px-2.5 py-1.5 text-[12px] leading-relaxed focus:outline-none ${cardCls}`}
                />
              </div>

              <div>
                <label className={fieldLabelCls}>Chú thích sau</label>
                <textarea
                  rows={2}
                  value={element.compareData.afterCaption || ''}
                  onChange={(e) => updateCompare({ afterCaption: e.target.value }, 'compare-after-caption')}
                  placeholder="Mô tả trạng thái sau..."
                  className={`w-full resize-none rounded-lg border px-2.5 py-1.5 text-[12px] leading-relaxed focus:outline-none ${cardCls}`}
                />
              </div>
            </div>
          )}

          {/* ---- Content editor: Interactive map ---- */}
          {element.type === 'interactive-map' && element.mapData && (
            <div className="space-y-2.5 p-4" data-mp-content-editor="map">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#d97757]">
                  <MapPin className="h-3.5 w-3.5" />
                  NỘI DUNG BẢN ĐỒ
                </span>
                <span className={`text-[10.5px] ${mutedCls}`}>
                  {element.mapData.regions.length} quốc gia
                </span>
              </div>

              <div>
                <label className={fieldLabelCls}>Tiêu đề bản đồ</label>
                <input
                  type="text"
                  value={element.mapData.title}
                  onChange={(e) => updateMap({ title: e.target.value }, 'map-title')}
                  placeholder="VD: Bản đồ tương tác Đông Nam Á"
                  className={contentInputCls}
                />
              </div>
              <div>
                <label className={fieldLabelCls}>Mô tả ngắn</label>
                <input
                  type="text"
                  value={element.mapData.subtitle || ''}
                  onChange={(e) => updateMap({ subtitle: e.target.value }, 'map-subtitle')}
                  placeholder="VD: Nhấn chọn quốc gia để xem dữ liệu"
                  className={contentInputCls}
                />
              </div>

              <div className="space-y-2">
                {element.mapData.regions.map((region) => (
                  <div key={region.id} className={`space-y-1.5 rounded-xl border p-2.5 ${cardCls}`}>
                    <div className="flex items-center gap-1.5">
                      <span className="shrink-0 rounded bg-[#d97757]/15 px-1.5 py-0.5 font-mono text-[9.5px] font-semibold uppercase text-[#d97757]">
                        {region.id}
                      </span>
                      <input
                        type="text"
                        value={region.name}
                        onChange={(e) =>
                          updateMapRegion(region.id, { name: e.target.value }, `map-${region.id}-name`)
                        }
                        placeholder="Tên quốc gia"
                        className={`min-w-0 flex-1 rounded-md border px-2 py-1 text-[12px] font-medium focus:outline-none ${cardCls}`}
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      <input
                        type="text"
                        value={region.capital}
                        onChange={(e) =>
                          updateMapRegion(region.id, { capital: e.target.value }, `map-${region.id}-capital`)
                        }
                        placeholder="Thủ đô"
                        className={`min-w-0 rounded-md border px-2 py-1 text-[11.5px] focus:outline-none ${cardCls}`}
                      />
                      <input
                        type="text"
                        value={region.area}
                        onChange={(e) =>
                          updateMapRegion(region.id, { area: e.target.value }, `map-${region.id}-area`)
                        }
                        placeholder="Diện tích"
                        className={`min-w-0 rounded-md border px-2 py-1 text-[11.5px] focus:outline-none ${cardCls}`}
                      />
                      <input
                        type="text"
                        value={region.population}
                        onChange={(e) =>
                          updateMapRegion(
                            region.id,
                            { population: e.target.value },
                            `map-${region.id}-population`
                          )
                        }
                        placeholder="Dân số"
                        className={`col-span-2 min-w-0 rounded-md border px-2 py-1 text-[11.5px] focus:outline-none ${cardCls}`}
                      />
                    </div>
                    <textarea
                      rows={2}
                      value={region.highlight}
                      onChange={(e) =>
                        updateMapRegion(region.id, { highlight: e.target.value }, `map-${region.id}-highlight`)
                      }
                      placeholder="Điểm nổi bật..."
                      className={`w-full resize-none rounded-md border px-2 py-1 text-[11.5px] leading-relaxed focus:outline-none ${cardCls}`}
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ---- Content editor: Timeline ---- */}
          {element.type === 'timeline' && element.timelineData && (
            <div className="space-y-2.5 p-4" data-mp-content-editor="timeline">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#d97757]">
                  <Clock className="h-3.5 w-3.5" />
                  NỘI DUNG DÒNG THỜI GIAN
                </span>
                <span className={`text-[10.5px] ${mutedCls}`}>
                  {element.timelineData.items.length} cột mốc
                </span>
              </div>
              <input
                type="text"
                value={element.timelineData.badge || ''}
                onChange={(e) => updateTimeline({ badge: e.target.value }, 'timeline-badge')}
                placeholder="Nhãn nhỏ (VD: DÒNG THỜI GIAN)"
                className={contentInputCls}
              />
              <input
                type="text"
                value={element.timelineData.title}
                onChange={(e) => updateTimeline({ title: e.target.value }, 'timeline-title')}
                placeholder="Tiêu đề dòng thời gian"
                className={`w-full rounded-lg border px-2.5 py-1.5 text-[12.5px] font-medium focus:outline-none ${cardCls}`}
              />
              <div className="space-y-2">
                {element.timelineData.items.map((item, idx) => (
                  <div key={item.id} className={`space-y-1.5 rounded-xl border p-2.5 ${cardCls}`}>
                    <div className="flex items-center gap-1.5">
                      <span className={`w-4 shrink-0 text-center font-mono text-[10.5px] ${mutedCls}`}>{idx + 1}</span>
                      <input
                        type="text"
                        value={item.time}
                        onChange={(e) =>
                          updateTimelineItem(item.id, { time: e.target.value }, `timeline-${item.id}-time`)
                        }
                        placeholder="Mốc"
                        className={`w-[74px] shrink-0 rounded-md border px-2 py-1 font-mono text-[11.5px] font-semibold focus:outline-none ${cardCls}`}
                      />
                      <input
                        type="text"
                        value={item.title}
                        onChange={(e) =>
                          updateTimelineItem(item.id, { title: e.target.value }, `timeline-${item.id}-title`)
                        }
                        placeholder="Tên cột mốc"
                        className={`min-w-0 flex-1 rounded-md border px-2 py-1 text-[12px] font-medium focus:outline-none ${cardCls}`}
                      />
                      <button
                        type="button"
                        onClick={() => removeTimelineItem(item.id)}
                        disabled={element.timelineData!.items.length <= 2}
                        className="shrink-0 rounded-md p-1 text-[#8c8c8c] transition hover:bg-rose-500/15 hover:text-rose-500 disabled:opacity-30"
                        title="Xóa cột mốc"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <textarea
                      rows={2}
                      value={item.description || ''}
                      onChange={(e) =>
                        updateTimelineItem(
                          item.id,
                          { description: e.target.value },
                          `timeline-${item.id}-desc`
                        )
                      }
                      placeholder="Mô tả ngắn..."
                      className={`w-full resize-none rounded-md border px-2 py-1 text-[11.5px] leading-relaxed focus:outline-none ${cardCls}`}
                    />
                  </div>
                ))}
              </div>
              <button
                type="button"
                onClick={addTimelineItem}
                disabled={element.timelineData.items.length >= 6}
                className={dashedBtnCls}
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Thêm cột mốc (2–6)</span>
              </button>
            </div>
          )}

          {/* Quick actions */}
          <div className="flex items-center justify-between px-4 py-2.5">
            <div className="flex items-center gap-1">
              <button
                onClick={() => onLayerMove('up')}
                className={`rounded-lg p-1.5 transition ${btnGhostCls}`}
                title="Đưa lên lớp trên"
              >
                <ArrowUp className="h-3.5 w-3.5" />
              </button>
              <button
                onClick={() => onLayerMove('down')}
                className={`rounded-lg p-1.5 transition ${btnGhostCls}`}
                title="Đưa xuống lớp dưới"
              >
                <ArrowDown className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="flex items-center gap-1">
              <button
                onClick={onDuplicateElement}
                className={`rounded-lg p-1.5 transition ${btnGhostCls}`}
                title="Nhân bản (Ctrl+D)"
              >
                <Copy className="h-3.5 w-3.5" />
              </button>
              <button
                onClick={onDeleteElement}
                className="rounded-lg p-1.5 text-[#8c8c8c] transition hover:bg-rose-500/15 hover:text-rose-500"
                title="Xóa (Delete)"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* Position & Size + Rotation */}
          <div className="space-y-2.5 p-4">
            <div className={`text-[11px] font-semibold uppercase tracking-wider ${mutedCls}`}>
              Vị trí, kích thước & xoay
            </div>
            <div className="grid grid-cols-2 gap-2">
              {(['x', 'y', 'w', 'h'] as const).map((key) => (
                <label
                  key={key}
                  className={`flex items-center justify-between rounded-lg border px-2.5 py-1.5 ${cardCls}`}
                >
                  <span className={`text-[11px] font-semibold uppercase ${mutedCls}`}>{key}</span>
                  <input
                    type="number"
                    value={Math.round(element[key])}
                    onChange={(e) => onUpdateElement({ [key]: Number(e.target.value) || 0 })}
                    className="w-16 bg-transparent text-right font-mono text-[12px] focus:outline-none"
                  />
                </label>
              ))}
            </div>
            <div>
              <div className="mb-1 flex justify-between text-[11.5px]">
                <span className={mutedCls}>Góc xoay</span>
                <span className="font-mono">{element.rotation ?? 0}°</span>
              </div>
              <input
                type="range"
                min={-45}
                max={45}
                value={element.rotation ?? 0}
                onChange={(e) => onUpdateElement({ rotation: Number(e.target.value) })}
                className="studio-range w-full"
              />
            </div>
          </div>

          {/* Typography (Vietnamese preview) */}
          {element.type === 'text' && (
            <div className="space-y-3 p-4">
              <div className={`text-[11px] font-semibold uppercase tracking-wider ${mutedCls}`}>
                Phông chữ (Hỗ trợ VN)
              </div>

              <select
                value={activeFont}
                onChange={(e) => onUpdateElement({ fontFamily: e.target.value as FontFamilyKey })}
                className={`w-full rounded-lg border px-2.5 py-2 text-[12.5px] focus:outline-none ${cardCls}`}
                style={{ fontFamily: getFontStack(activeFont) }}
              >
                {FONT_OPTIONS.map((f) => (
                  <option key={f.value} value={f.value}>
                    {f.label}
                  </option>
                ))}
              </select>

              {/* Live Vietnamese diacritic preview line */}
              <div
                className={`rounded-lg border px-3 py-2 text-[13px] leading-snug ${cardCls}`}
                style={{
                  fontFamily: getFontStack(activeFont),
                  fontWeight: element.fontWeight ?? 400,
                  fontStyle: element.fontStyle || 'normal',
                }}
              >
                Tiếng Việt rõ nét · Ă Â Đ Ê Ô Ơ Ư
              </div>

              <div className="grid grid-cols-2 gap-2">
                <label className={`flex items-center justify-between rounded-lg border px-2.5 py-1.5 ${cardCls}`}>
                  <span className={`text-[11px] ${mutedCls}`}>Cỡ</span>
                  <input
                    type="number"
                    min={8}
                    max={180}
                    value={element.fontSize ?? 22}
                    onChange={(e) => onUpdateElement({ fontSize: Number(e.target.value) || 12 })}
                    className="w-14 bg-transparent text-right font-mono text-[12px] focus:outline-none"
                  />
                </label>
                <select
                  value={element.fontWeight ?? 400}
                  onChange={(e) => onUpdateElement({ fontWeight: Number(e.target.value) })}
                  className={`rounded-lg border px-2 py-1.5 text-[12px] focus:outline-none ${cardCls}`}
                >
                  <option value={300}>Mảnh (300)</option>
                  <option value={400}>Thường (400)</option>
                  <option value={500}>Vừa (500)</option>
                  <option value={600}>Đậm vừa (600)</option>
                  <option value={700}>Đậm (700)</option>
                </select>
              </div>

              <div>
                <div className="mb-1 flex justify-between text-[11.5px]">
                  <span className={mutedCls}>Giãn dòng</span>
                  <span className="font-mono">{(element.lineHeight ?? 1.4).toFixed(2)}</span>
                </div>
                <input
                  type="range"
                  min={105}
                  max={200}
                  value={Math.round((element.lineHeight ?? 1.4) * 100)}
                  onChange={(e) => onUpdateElement({ lineHeight: Number(e.target.value) / 100 })}
                  className="studio-range w-full"
                />
              </div>

              <div className="flex items-center justify-between gap-2">
                <div className={`flex flex-1 overflow-hidden rounded-lg border p-0.5 ${cardCls}`}>
                  {(
                    [
                      ['left', AlignLeft],
                      ['center', AlignCenter],
                      ['right', AlignRight],
                    ] as const
                  ).map(([align, Icon]) => (
                    <button
                      key={align}
                      onClick={() => onUpdateElement({ textAlign: align })}
                      className={`flex flex-1 items-center justify-center rounded-md py-1 transition ${
                        (element.textAlign || 'left') === align
                          ? isLight
                            ? 'bg-black/10 text-black'
                            : 'bg-white/15 text-white'
                          : mutedCls
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                    </button>
                  ))}
                </div>

                <button
                  onClick={() =>
                    onUpdateElement({ fontStyle: element.fontStyle === 'italic' ? 'normal' : 'italic' })
                  }
                  className={`rounded-lg border px-2.5 py-1.5 font-serif text-[12.5px] italic transition ${
                    element.fontStyle === 'italic'
                      ? 'border-[#d97757]/60 bg-[#d97757]/15'
                      : cardCls
                  }`}
                  title="In nghiêng"
                >
                  I
                </button>
              </div>

              <label className="flex items-center justify-between gap-2 text-[12px]">
                <span className={mutedCls}>Màu chữ</span>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={element.color?.startsWith('#') ? element.color : '#f5f5f5'}
                    onChange={(e) => onUpdateElement({ color: e.target.value })}
                    className="h-6 w-6 cursor-pointer rounded border border-white/15 bg-transparent"
                  />
                  <span className={`w-16 font-mono text-[11px] ${mutedCls}`}>
                    {element.color || theme.text}
                  </span>
                </div>
              </label>
            </div>
          )}

          {/* Image URL editor */}
          {element.type === 'custom-interactive' && element.customInteractive && (
            <div className="space-y-3 p-4">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#d97757]">
                <Sparkles className="h-3.5 w-3.5" />
                Khối tương tác AI
              </div>
              <div>
                <label className={`mb-1 block text-[11.5px] ${mutedCls}`}>Tên khối</label>
                <input
                  value={element.customInteractive.title || ''}
                  onChange={(e) =>
                    onUpdateElement({
                      customInteractive: {
                        ...element.customInteractive!,
                        title: e.target.value,
                      },
                    })
                  }
                  placeholder="Khối tương tác AI"
                  className={`w-full rounded-lg border px-2.5 py-1.5 text-[12px] focus:outline-none ${cardCls}`}
                />
              </div>
              {element.customInteractive.prompt && (
                <p className={`rounded-lg border px-2.5 py-2 text-[11px] leading-relaxed ${borderCls} ${mutedCls}`}>
                  “{element.customInteractive.prompt}”
                </p>
              )}
              {onRegenerateCustomInteractive && (
                <button
                  type="button"
                  onClick={onRegenerateCustomInteractive}
                  className={`flex w-full items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-[12px] font-semibold transition active:scale-[0.98] ${
                    isLight
                      ? 'border-[#D97757]/40 bg-[#D97757]/10 text-[#8A4025] hover:bg-[#D97757]/18'
                      : 'border-[#D97757]/40 bg-[#D97757]/15 text-[#F4C2AD] hover:bg-[#D97757]/25'
                  }`}
                >
                  <Sparkles className="h-3.5 w-3.5 text-[#d97757]" />
                  <span>Tạo lại bằng AI</span>
                </button>
              )}
              <p className={`text-[10.5px] leading-relaxed ${mutedCls}`}>
                Khối chạy cô lập trong iframe an toàn. Kéo viền để di chuyển, kéo 8 chấm để đổi kích thước.
              </p>
            </div>
          )}

          {element.type === 'image' && (
            <div className="space-y-3 p-4">
              <div className={`text-[11px] font-semibold uppercase tracking-wider ${mutedCls}`}>Hình ảnh</div>
              <input
                type="text"
                value={element.src || ''}
                onChange={(e) => onUpdateElement({ src: e.target.value })}
                placeholder="https://... hoặc data:image/..."
                className={`w-full rounded-lg border px-2.5 py-1.5 font-mono text-[11.5px] focus:outline-none ${cardCls}`}
              />

              <div className={`space-y-2 rounded-xl border p-2.5 ${cardCls}`}>
                <div className="flex items-center gap-1.5">
                  <ImageIcon className={`h-3.5 w-3.5 shrink-0 ${mutedCls}`} />
                  <span className={`text-[11.5px] font-medium ${mutedCls}`}>Tìm ảnh theo chủ đề</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <div className="relative min-w-0 flex-1">
                    <Search className={`pointer-events-none absolute left-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 ${mutedCls}`} />
                    <input
                      type="text"
                      value={photoQuery}
                      onChange={(e) => setPhotoQuery(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          void runPhotoSearch(photoQuery);
                        }
                      }}
                      placeholder={element.imageQuery || 'ví dụ: rice terrace vietnam'}
                      className={`w-full rounded-lg border py-1.5 pl-7 pr-2 text-[12px] focus:outline-none ${cardCls}`}
                    />
                  </div>
                  <button
                    type="button"
                    disabled={photoBusy}
                    onClick={() => void runPhotoSearch(photoQuery || element.imageQuery || element.alt || '')}
                    className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-[#d97757]/50 bg-[#d97757]/15 px-2.5 py-1.5 text-[11.5px] font-semibold text-[#b4532a] transition hover:bg-[#d97757]/25 disabled:opacity-50"
                  >
                    {photoBusy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Search className="h-3.5 w-3.5" />}
                    Tìm
                  </button>
                </div>

                {photoError && <p className="text-[10.5px] leading-relaxed text-[#c2554a]">{photoError}</p>}
                {!photoError && photoHint && (
                  <p className="text-[10.5px] leading-relaxed text-[#3f7a52]">{photoHint}</p>
                )}

                {photoResults.length > 0 && (
                  <div className="grid grid-cols-3 gap-1.5">
                    {photoResults.map((photo) => {
                      const active = element.src === photo.url;
                      return (
                        <button
                          key={photo.url}
                          type="button"
                          onClick={() => pickPhoto(photo)}
                          title={`${photo.title}${photo.license ? ` · ${photo.license}` : ''}`}
                          className={`group relative aspect-[4/3] overflow-hidden rounded-lg border transition ${
                            active
                              ? 'border-[#d97757] ring-1 ring-[#d97757]'
                              : isLight
                              ? 'border-[#E5E2D9] hover:border-[#d97757]/70'
                              : 'border-white/10 hover:border-[#d97757]/70'
                          }`}
                        >
                          <img
                            src={photo.url}
                            alt={photo.title}
                            loading="lazy"
                            className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.06]"
                          />
                          <span className="absolute inset-x-0 bottom-0 truncate bg-black/55 px-1 py-0.5 text-left text-[9px] font-medium text-white opacity-0 transition group-hover:opacity-100">
                            Dùng ảnh này
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}

                <p className={`text-[10px] leading-relaxed ${mutedCls}`}>
                  Ảnh lấy từ Wikimedia Commons / Openverse. Nhấp một ảnh để dùng cho phần tử đang chọn.
                </p>
              </div>
            </div>
          )}

          {/* Chart data editor */}
          {element.type === 'chart' && element.chartData && (
            <div className="space-y-2.5 p-4" data-mp-content-editor="chart">
              <div className="flex items-center justify-between">
                <span className={`text-[11px] font-semibold uppercase tracking-wider ${mutedCls}`}>
                  Dữ liệu biểu đồ
                </span>
                <span className={`text-[10.5px] ${mutedCls}`}>{element.chartData.items.length} hạng mục</span>
              </div>
              <input
                type="text"
                value={element.chartData.badge || ''}
                onChange={(e) => updateChart({ badge: e.target.value }, 'chart-badge')}
                placeholder="Nhãn nhỏ (VD: BIỂU ĐỒ · 2026)"
                className={`w-full rounded-lg border px-2.5 py-1.5 text-[12px] focus:outline-none ${cardCls}`}
              />
              <input
                type="text"
                value={element.chartData.title}
                onChange={(e) => updateChart({ title: e.target.value }, 'chart-title')}
                placeholder="Tiêu đề biểu đồ"
                className={`w-full rounded-lg border px-2.5 py-1.5 text-[12.5px] font-medium focus:outline-none ${cardCls}`}
              />
              <div className="grid grid-cols-[1fr_74px] gap-2">
                <input
                  type="text"
                  value={element.chartData.subtitle || ''}
                  onChange={(e) => updateChart({ subtitle: e.target.value }, 'chart-subtitle')}
                  placeholder="Mô tả ngắn"
                  className={`min-w-0 rounded-lg border px-2.5 py-1.5 text-[12px] focus:outline-none ${cardCls}`}
                />
                <input
                  type="text"
                  value={element.chartData.unit || ''}
                  onChange={(e) => updateChart({ unit: e.target.value }, 'chart-unit')}
                  placeholder="Đơn vị"
                  className={`min-w-0 rounded-lg border px-2.5 py-1.5 text-[12px] focus:outline-none ${cardCls}`}
                />
              </div>
              <div className="space-y-1.5">
                {element.chartData.items.map((item, idx) => (
                  <div key={item.id} className="flex items-center gap-1.5">
                    <span className={`w-4 shrink-0 text-center font-mono text-[10.5px] ${mutedCls}`}>{idx + 1}</span>
                    <input
                      type="text"
                      value={item.label}
                      onChange={(e) =>
                        updateChartItem(item.id, { label: e.target.value }, `chart-${item.id}-label`)
                      }
                      placeholder="Tên hạng mục"
                      className={`min-w-0 flex-1 rounded-lg border px-2 py-1.5 text-[12px] focus:outline-none ${cardCls}`}
                    />
                    <input
                      type="number"
                      value={item.value}
                      onChange={(e) =>
                        updateChartItem(
                          item.id,
                          { value: Number(e.target.value) || 0 },
                          `chart-${item.id}-value`
                        )
                      }
                      className={`w-[62px] shrink-0 rounded-lg border px-2 py-1.5 text-right font-mono text-[12px] focus:outline-none ${cardCls}`}
                    />
                    <button
                      onClick={() => removeChartItem(item.id)}
                      disabled={element.chartData!.items.length <= 1}
                      className="shrink-0 rounded-lg p-1.5 text-[#8c8c8c] transition hover:bg-rose-500/15 hover:text-rose-500 disabled:opacity-30"
                      title="Xóa hạng mục"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
              <button
                onClick={addChartItem}
                disabled={element.chartData.items.length >= 8}
                className={`flex w-full items-center justify-center gap-1.5 rounded-lg border border-dashed px-2.5 py-1.5 text-[12px] font-medium transition disabled:opacity-40 ${isLight ? 'border-[#D4D4D4] text-[#404040] hover:bg-black/5' : 'border-white/15 text-[#c7c2b9] hover:bg-white/10'}`}
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Thêm hạng mục (tối đa 8)</span>
              </button>
              <p className={`text-[11px] leading-relaxed ${mutedCls}`}>
                Giá trị có thể âm hoặc dương. Biểu đồ tự chuẩn hóa theo giá trị lớn nhất.
              </p>
            </div>
          )}

          {/* Appearance */}
          <div className="space-y-3 p-4">
            <div className={`text-[11px] font-semibold uppercase tracking-wider ${mutedCls}`}>
              Giao diện
            </div>

            {element.type === 'shape' && (
              <label className="flex items-center justify-between gap-2 text-[12px]">
                <span className={mutedCls}>Màu nền</span>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={element.background?.startsWith('#') ? element.background : theme.accent}
                    onChange={(e) => onUpdateElement({ background: e.target.value })}
                    className="h-6 w-6 cursor-pointer rounded border border-white/15 bg-transparent"
                  />
                  <span className={`w-16 font-mono text-[11px] ${mutedCls}`}>
                    {element.background || theme.surface}
                  </span>
                </div>
              </label>
            )}

            <div>
              <div className="mb-1 flex justify-between text-[11.5px]">
                <span className={mutedCls}>Bo góc</span>
                <span className="font-mono">{element.borderRadius ?? 0}px</span>
              </div>
              <input
                type="range"
                min={0}
                max={64}
                value={element.borderRadius ?? 0}
                onChange={(e) => onUpdateElement({ borderRadius: Number(e.target.value) })}
                className="studio-range w-full"
              />
            </div>

            <div>
              <div className="mb-1 flex justify-between text-[11.5px]">
                <span className={mutedCls}>Độ mờ</span>
                <span className="font-mono">{Math.round((element.opacity ?? 1) * 100)}%</span>
              </div>
              <input
                type="range"
                min={10}
                max={100}
                value={Math.round((element.opacity ?? 1) * 100)}
                onChange={(e) => onUpdateElement({ opacity: Number(e.target.value) / 100 })}
                className="studio-range w-full"
              />
            </div>
          </div>

          {/* Animation & Morph */}
          <div className="space-y-3 p-4">
            <div className="flex items-center justify-between">
              <span className={`text-[11px] font-semibold uppercase tracking-wider ${mutedCls}`}>
                Hiệu ứng & Morph
              </span>
              <button
                onClick={onReplayElement}
                className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-medium transition active:scale-95 ${btnGhostCls}`}
                title="Chạy thử hiệu ứng ngay trên canvas"
              >
                <RotateCcw className="h-3 w-3" />
                <span>Chạy thử</span>
              </button>
            </div>

            <div>
              <label className={`mb-1 block text-[11.5px] ${mutedCls}`}>Hiệu ứng xuất hiện</label>
              <select
                value={element.entrance || 'none'}
                onChange={(e) => onUpdateElement({ entrance: e.target.value as EntranceType })}
                className={`w-full rounded-lg border px-2.5 py-1.5 text-[12px] focus:outline-none ${cardCls}`}
              >
                {ENTRANCES.map((en) => (
                  <option key={en.id} value={en.id}>
                    {en.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className={`mb-1 block text-[11.5px] ${mutedCls}`}>
                Thời lượng xuất hiện
              </label>
              <div className="flex flex-wrap gap-1.5">
                {ENTRANCE_DURATION_PRESETS.map((p) => {
                  const active = (element.entranceDuration ?? 550) === p.ms;
                  return (
                    <button
                      key={p.ms}
                      type="button"
                      onClick={() => onUpdateElement({ entranceDuration: p.ms })}
                      className={`rounded-md border px-2 py-1 text-[11px] font-medium transition ${
                        active
                          ? 'border-[#d97757] bg-[#d97757]/15 text-[#b4532a]'
                          : isLight
                          ? 'border-[#E5E2D9] bg-white text-[#5A574F] hover:border-[#D5D0C4]'
                          : 'border-white/10 bg-white/[0.04] text-[#c9c4bc] hover:border-white/25'
                      }`}
                    >
                      {p.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className={`mb-1 block text-[11.5px] ${mutedCls}`}>
                Hiệu ứng nhấn nhá (lặp lại)
              </label>
              <select
                value={element.emphasis || 'none'}
                onChange={(e) => onUpdateElement({ emphasis: e.target.value as EmphasisType })}
                className={`w-full rounded-lg border px-2.5 py-1.5 text-[12px] focus:outline-none ${cardCls}`}
              >
                {EMPHASES.map((em) => (
                  <option key={em.id} value={em.id}>
                    {em.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className={`mb-1 block text-[11.5px] ${mutedCls}`}>
                Hiệu ứng thoát (khi rời slide)
              </label>
              <select
                value={element.exit || 'none'}
                onChange={(e) => onUpdateElement({ exit: e.target.value as ExitType })}
                className={`w-full rounded-lg border px-2.5 py-1.5 text-[12px] focus:outline-none ${cardCls}`}
              >
                {EXITS.map((ex) => (
                  <option key={ex.id} value={ex.id}>
                    {ex.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <div className="mb-1 flex justify-between text-[11.5px]">
                <span className={mutedCls}>Độ trễ (Delay)</span>
                <span className="font-mono">{element.entranceDelay ?? 0}ms</span>
              </div>
              <input
                type="range"
                min={0}
                max={800}
                step={40}
                value={element.entranceDelay ?? 0}
                onChange={(e) => onUpdateElement({ entranceDelay: Number(e.target.value) })}
                className="studio-range w-full"
              />
            </div>

            <div>
              <label className={`mb-1 block text-[11.5px] ${mutedCls}`}>
                Morph ID <span className="opacity-65">(khớp qua 2 slide)</span>
              </label>
              <input
                type="text"
                value={element.morphId || ''}
                onChange={(e) => onUpdateElement({ morphId: e.target.value })}
                placeholder={element.id}
                className={`w-full rounded-lg border px-2.5 py-1.5 font-mono text-[11.5px] focus:outline-none ${cardCls}`}
              />
            </div>
          </div>
        </div>
      ) : (
        /* Slide & Theme Settings when no element is selected */
        <div className={`divide-y ${dividerCls}`}>
          {/* Compact one-line AI prompt for editing the current slide */}
          {onApplySlideAI && (
            <div className="space-y-2 p-4">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#d97757]">
                  <Sparkles className="h-3 w-3" />
                  Sửa slide bằng AI
                </span>
                <span className={`text-[10px] ${mutedCls}`}>
                  {hasDirectAI ? 'BYOK trực tiếp' : 'Copy prompt'}
                </span>
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  submitSlideAi();
                }}
                className={`flex items-center gap-1 rounded-xl border p-1 transition focus-within:border-[#d97757]/60 ${cardCls}`}
              >
                <input
                  value={slideAiPrompt}
                  onChange={(e) => setSlideAiPrompt(e.target.value)}
                  disabled={slideAiBusy}
                  placeholder="VD: Viết ngắn gọn hơn, nhấn mạnh số liệu..."
                  className="min-w-0 flex-1 bg-transparent px-2 py-1 text-[12px] focus:outline-none disabled:opacity-60"
                />
                <button
                  type="submit"
                  disabled={!slideAiPrompt.trim() || slideAiBusy}
                  className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#d97757] text-white transition hover:bg-[#c8664a] disabled:cursor-not-allowed disabled:opacity-40"
                  title={hasDirectAI ? 'Áp dụng chỉnh sửa AI cho slide này' : 'Sao chép Prompt sửa slide'}
                >
                  {slideAiBusy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
                </button>
              </form>
            </div>
          )}

          {/* Friendly guidance */}
          <div className={`px-4 py-3 text-[12px] leading-relaxed ${mutedCls}`}>
            Nhấn vào phần tử trên slide để chỉnh phông chữ, màu & hiệu ứng — hoặc nhấn đúp chữ để gõ trực tiếp.
          </div>

          {/* Slide Title & Background */}
          <div className="space-y-3 p-4">
            <div className={`text-[11px] font-semibold uppercase tracking-wider ${mutedCls}`}>
              Slide hiện tại
            </div>
            <input
              value={slide.title}
              onChange={(e) => onUpdateSlide({ title: e.target.value })}
              placeholder="Tên slide..."
              className={`w-full rounded-lg border px-2.5 py-1.5 text-[12.5px] focus:outline-none ${cardCls}`}
            />
            <label className="flex items-center justify-between gap-2 text-[12px]">
              <span className={mutedCls}>Màu nền</span>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={slide.background?.startsWith('#') ? slide.background : theme.bg}
                  onChange={(e) => onUpdateSlide({ background: e.target.value })}
                  className="h-6 w-6 cursor-pointer rounded border border-white/15 bg-transparent"
                />
                <span className={`w-16 font-mono text-[11px] ${mutedCls}`}>
                  {slide.background || theme.bg}
                </span>
              </div>
            </label>
            <button
              onClick={onReplaceLayout}
              className={`flex w-full items-center justify-center gap-1.5 rounded-lg border px-2.5 py-2 text-[12px] font-medium transition active:scale-[0.98] ${
                isLight
                  ? 'border-[#D97757]/35 bg-[#D97757]/10 text-[#8A4025] hover:border-[#D97757]/55 hover:bg-[#D97757]/15'
                  : 'border-[#D97757]/35 bg-[#D97757]/12 text-[#F0B49D] hover:border-[#D97757]/55 hover:bg-[#D97757]/18'
              }`}
              title="Chọn bố cục dựng sẵn cho slide này"
            >
              <LayoutTemplate className="h-3.5 w-3.5 text-[#d97757]" />
              <span>Đổi bố cục slide</span>
            </button>
          </div>

          {/* Transitions (9 Apple-calibrated transitions) */}
          <div className="space-y-2.5 p-4">
            <div className="flex items-center justify-between">
              <span className={`text-[11px] font-semibold uppercase tracking-wider ${mutedCls}`}>
                Chuyển cảnh
              </span>
              {!settings.isPro && <LockBadge compact label="Pro" />}
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {TRANSITIONS.map((tr) => {
                const active = slide.transition === tr.id;
                const locked = Boolean(tr.isPro && !settings.isPro);
                return (
                  <button
                    key={tr.id}
                    onClick={() => handleSelectTransition(tr)}
                    className={`relative flex items-center justify-center gap-1 rounded-lg border px-1.5 py-1.5 text-[11px] font-medium transition active:scale-95 ${
                      active
                        ? 'border-[#d97757]/60 bg-[#d97757]/15'
                        : cardCls
                    }`}
                  >
                    <span className="truncate">{tr.label}</span>
                    {locked && <Lock className="h-2.5 w-2.5 shrink-0 text-[#d97757]" />}
                  </button>
                );
              })}
            </div>
            <div className="pt-1">
              <div className="mb-1 flex justify-between text-[11px]">
                <span className={mutedCls}>Thời lượng</span>
                <span className="font-mono">{slide.transitionDuration ?? 680}ms</span>
              </div>
              <input
                type="range"
                min={240}
                max={1400}
                step={40}
                value={slide.transitionDuration ?? 680}
                onChange={(e) => onUpdateSlide({ transitionDuration: Number(e.target.value) })}
                className="studio-range w-full"
              />
            </div>
            {slide.transition === 'parallax' && (
              <p className={`text-[11px] leading-relaxed ${mutedCls}`}>
                Slide nghiêng nhẹ theo con trỏ chuột (3D Perspective) kiểu trang sản phẩm Apple khi trình chiếu.
              </p>
            )}
            {slide.transition === 'morph' && (
              <p className={`text-[11px] leading-relaxed ${mutedCls}`}>
                Các phần tử cùng ID / Morph ID giữa 2 slide liên tiếp sẽ tự động lướt, phóng, xoay mượt bằng GPU.
              </p>
            )}
          </div>

          {/* Speaker Notes */}
          <div className="space-y-2 p-4">
            <div className={`text-[11px] font-semibold uppercase tracking-wider ${mutedCls}`}>
              Ghi chú diễn giả (phím N)
            </div>
            <textarea
              rows={3}
              value={slide.notes || ''}
              onChange={(e) => onUpdateSlide({ notes: e.target.value })}
              placeholder="Thêm lời dẫn hoặc câu hỏi gợi mở..."
              className={`w-full resize-none rounded-lg border p-2.5 text-[12px] leading-relaxed focus:outline-none ${cardCls}`}
            />
          </div>

          {/* Theme Switcher */}
          <div className="space-y-3 p-4">
            <div className={`text-[11px] font-semibold uppercase tracking-wider ${mutedCls}`}>
              Chủ đề cơ bản (Miễn phí)
            </div>
            <div className="space-y-1.5">
              {FREE_THEMES.map((t) => {
                const active = deck.themeId === t.id;
                return (
                  <button
                    key={t.id}
                    onClick={() => handleThemeClick(t.id, false)}
                    className={`flex w-full items-center justify-between rounded-xl border px-2.5 py-2 text-left transition ${
                      active ? 'border-[#d97757]/60 bg-[#d97757]/10' : cardCls
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-[12px] font-medium">{t.name}</div>
                      <div className={`truncate text-[10.5px] ${mutedCls}`}>{t.subtitle}</div>
                    </div>
                    <div className="flex shrink-0 gap-1">
                      {t.previewSwatches.slice(0, 3).map((sw, i) => (
                        <span
                          key={i}
                          className="h-3 w-3 rounded-full border border-black/15"
                          style={{ backgroundColor: sw }}
                        />
                      ))}
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="pt-2">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#d97757]">
                  Nhà tôi có 5 nàng dâu
                </span>
                {!settings.isPro && <LockBadge compact label="Pro" />}
              </div>
              <div className="space-y-1.5">
                {QUINT_THEMES.map((qt) => {
                  const active = deck.themeId === qt.id;
                  return (
                    <button
                      key={qt.id}
                      onClick={() => handleThemeClick(qt.id, true)}
                      className={`flex w-full items-center justify-between rounded-xl border px-2.5 py-2 text-left transition ${
                        active ? 'border-[#d97757]/60 bg-[#d97757]/10' : cardCls
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-2">
                        <span
                          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-black/15"
                          style={{ backgroundColor: qt.bg }}
                        >
                          <QuintMotif motif={qt.motif} color={qt.accent} size={15} />
                        </span>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 text-[12px] font-semibold">
                            <span>{qt.name}</span>
                            {!settings.isPro && <Lock className="h-2.5 w-2.5 text-[#d97757]" />}
                          </div>
                          <div className={`truncate text-[10.5px] ${mutedCls}`}>{qt.subtitle}</div>
                        </div>
                      </div>
                      <div className="flex shrink-0 gap-1">
                        <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: qt.accent }} />
                        <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: qt.accentSecondary }} />
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}
    </aside>
  );
}
