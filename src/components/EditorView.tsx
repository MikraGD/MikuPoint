import React, { useEffect, useRef, useState } from 'react';
import {
  Undo2,
  Redo2,
  Play,
  Download,
  Plus,
  Type,
  Square,
  Image as ImageIcon,
  Map as MapIcon,
  SlidersHorizontal,
  HelpCircle,
  Copy,
  Trash2,
  ChevronLeft,
  ChevronUp,
  ChevronDown,
  Lock,
  FileJson,
  FileCode2,
  Printer,
  Minus,
  BarChart3,
  ListOrdered,
  LayoutTemplate,
  CheckCheck,
  Upload,
  Sparkles,
  RotateCcw,
  Loader2,
  Send,
  Wand2,
  X,
  Check,
} from 'lucide-react';
import { AppSettings, Deck, EmphasisType, EntranceType, ExitType, Slide, SlideElement, ThemeId, TransitionType } from '../types/deck';
import { QUINT_THEMES, STAGE_HEIGHT, STAGE_WIDTH, getFontStack, getTheme } from '../data/themes';
import {
  QUICK_ENTRANCE_PRESETS,
  QUICK_TRANSITION_PRESETS,
  ENTRANCE_DURATION_PRESETS,
  STAGGER_PRESETS,
  StaggerMode,
  entranceLabel,
  exitOption,
  staggerOrder,
  transitionIsPro,
  transitionLabel,
} from '../data/animations';
import { applyThemeToDeck } from '../data/demoDecks';
import { SlideLayoutId, buildSlideFromLayout } from '../data/slideLayouts';
import { QuizInlineEditField } from '../data/quizUtils';
import { isUnrelatedStockUrl, normalizeImageQuery, resolveSlideImages, searchRelevantImage } from '../services/stockImages';
import {
  buildAskAiOpsPrompt,
  buildElementEditPrompt,
  buildSlideEditPrompt,
  canUseDirectBYOK,
  editElementTextWithBYOK,
  editSlideWithBYOK,
  generateSlideOpsWithBYOK,
  SlideOp,
  SlideOpName,
  uid,
} from '../services/aiClient';
import { downloadHtmlDeck, downloadJsonDeck, openPrintToPdf } from '../services/exporter';
import { ProFeature } from '../services/entitlements';
import { SlideElementView } from './SlideElementView';
import { InspectorSidebar } from './InspectorSidebar';
import { LayoutPickerModal } from './modals/LayoutPickerModal';
import { AnimationPickerModal, AnimationPickerTab } from './modals/AnimationPickerModal';
import { CustomInteractiveModal } from './modals/CustomInteractiveModal';
import { QuintMotif } from './ui/QuintMotif';
import { LockBadge } from './ui/LockBadge';

interface EditorViewProps {
  deck: Deck;
  settings: AppSettings;
  onSaveDeck: (deck: Deck) => void;
  onGoHome: () => void;
  onPresent: (startIndex: number) => void;
  onRequirePro: (feature: ProFeature) => void;
  onToast: (text: string, kind?: 'success' | 'error' | 'info') => void;
  onOpenImport: () => void;
  onOpenApiKey: () => void;
}

type HandleDir = 'nw' | 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w';
const HANDLES: { dir: HandleDir; cursor: string; style: React.CSSProperties }[] = [
  { dir: 'nw', cursor: 'nwse-resize', style: { top: -5, left: -5 } },
  { dir: 'n', cursor: 'ns-resize', style: { top: -5, left: '50%', transform: 'translateX(-50%)' } },
  { dir: 'ne', cursor: 'nesw-resize', style: { top: -5, right: -5 } },
  { dir: 'e', cursor: 'ew-resize', style: { top: '50%', right: -5, transform: 'translateY(-50%)' } },
  { dir: 'se', cursor: 'nwse-resize', style: { bottom: -5, right: -5 } },
  { dir: 's', cursor: 'ns-resize', style: { bottom: -5, left: '50%', transform: 'translateX(-50%)' } },
  { dir: 'sw', cursor: 'nesw-resize', style: { bottom: -5, left: -5 } },
  { dir: 'w', cursor: 'ew-resize', style: { top: '50%', left: -5, transform: 'translateY(-50%)' } },
];

interface DragState {
  mode: 'move' | 'resize';
  handle?: HandleDir;
  elId: string;
  startX: number;
  startY: number;
  origX: number;
  origY: number;
  origW: number;
  origH: number;
  /** Undo snapshot is only recorded once the pointer actually moves */
  moved: boolean;
}

interface SnapGuides {
  vx: number | null;
  hy: number | null;
}

interface AiCursorHighlight {
  left: number;
  top: number;
  width: number;
  height: number;
  /** True while a move/resize animation tracks the element frame-by-frame */
  tracking?: boolean;
}

interface AiCursorState {
  visible: boolean;
  x: number;
  y: number;
  label: string;
  highlight: AiCursorHighlight | null;
}

interface AiRevealState {
  token: number;
  elId: string;
  text: string;
  element: SlideElement;
  rect: AiCursorHighlight;
  scale: number;
  duration: number;
}

interface AiGhostState {
  elId: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

interface AiRunHandle {
  skip: boolean;
  waiters: Set<() => void>;
  slideIndex: number;
  slideId: string;
  deckId: string;
}

interface AiRunState {
  index: number;
  total: number;
  label: string;
  skipping: boolean;
}

const ASK_AI_CHIPS: { label: string; instruction: string }[] = [
  {
    label: 'Shorten',
    instruction: 'Rút gọn nội dung thật súc tích, giữ nguyên ý chính và phong cách trình bày.',
  },
  {
    label: 'Make punchier',
    instruction: 'Làm câu chữ mạnh mẽ, cuốn hút và có nhịp hơn, giữ nguyên thông tin cốt lõi.',
  },
  {
    label: 'VI ↔ EN',
    instruction:
      'Đổi ngôn ngữ VI ↔ EN: nếu nội dung đang là tiếng Việt thì dịch sang tiếng Anh; nếu đang là tiếng Anh thì dịch sang tiếng Việt. Giữ nguyên bố cục và định dạng.',
  },
  {
    label: 'Bullets',
    instruction:
      'Chuyển nội dung thành các gạch đầu dòng ngắn gọn, dễ quét bằng mắt (mỗi ý một dòng, bắt đầu bằng "• ").',
  },
  {
    label: 'Fix layout',
    instruction:
      'Căn chỉnh lại bố cục cho cân đối, dễ đọc: di chuyển / đổi kích thước / đổi style nếu cần để không chồng lấn, không tràn lề và có khoảng thở hợp lý.',
  },
];

const AI_OP_LABELS: Record<SlideOpName, string> = {
  updateText: 'Đang viết lại nội dung…',
  restyle: 'Đang tinh chỉnh phong cách…',
  move: 'Đang di chuyển phần tử…',
  resize: 'Đang căn lại kích thước…',
  insert: 'Đang chèn phần tử mới…',
  delete: 'Đang xóa phần tử…',
};

/** Word-by-word blur/fade reveal used inside the animated AI cursor overlay. */
function renderAiRevealWords(text: string, duration: number): React.ReactNode {
  let wordIndex = 0;
  const maxDelay = Math.max(0, duration - 320);
  return text.split('\n').map((line, lineIdx) => (
    <React.Fragment key={`ai-ln-${lineIdx}`}>
      {lineIdx > 0 && <br />}
      {line
        .split(/(\s+)/)
        .filter((part) => part.length > 0)
        .map((part, partIdx) => {
          if (/^\s+$/.test(part)) {
            return <React.Fragment key={`ai-sp-${lineIdx}-${partIdx}`}>{part}</React.Fragment>;
          }
          const d = wordIndex++;
          const delay = Math.min(d * 48, maxDelay);
          return (
            <span
              key={`ai-w-${lineIdx}-${partIdx}`}
              className="ai-word-in"
              style={{ animationDelay: `${delay}ms` }}
            >
              {part}
            </span>
          );
        })}
    </React.Fragment>
  ));
}

export function EditorView({
  deck,
  settings,
  onSaveDeck,
  onGoHome,
  onPresent,
  onRequirePro,
  onToast,
  onOpenImport,
  onOpenApiKey,
}: EditorViewProps) {
  const [activeSlideIdx, setActiveSlideIdx] = useState(0);
  const [selectedSlideIds, setSelectedSlideIds] = useState<string[]>([]);
  const [selectedElId, setSelectedElId] = useState<string | null>(null);
  const [editingElId, setEditingElId] = useState<string | null>(null);
  // Inline quiz editing target on the canvas + active question for multi-question quizzes
  const [quizEdit, setQuizEdit] = useState<{
    elId: string;
    field: QuizInlineEditField;
    optionId?: string;
  } | null>(null);
  const [quizQuestionIdx, setQuizQuestionIdx] = useState(0);
  const [exportMenuOpen, setExportMenuOpen] = useState(false);
  const [snapGuides, setSnapGuides] = useState<SnapGuides>({ vx: null, hy: null });
  const [scale, setScale] = useState(0.62);
  const [manualZoom, setManualZoom] = useState<number | null>(null);
  const [replayNonce, setReplayNonce] = useState(0);
  const [slidePreviewNonce, setSlidePreviewNonce] = useState(0);
  const [previewSlideNonce, setPreviewSlideNonce] = useState(0);
  const [dragSlideIdx, setDragSlideIdx] = useState<number | null>(null);
  const [layoutPickerMode, setLayoutPickerMode] = useState<'new' | 'replace' | null>(null);
  const [animPickerOpen, setAnimPickerOpen] = useState(false);
  const [animPickerTab, setAnimPickerTab] = useState<AnimationPickerTab>('entrance');
  const [customAiMode, setCustomAiMode] = useState<'create' | 'regenerate' | null>(null);
  const [elAiOpen, setElAiOpen] = useState(false);
  const [elAiPrompt, setElAiPrompt] = useState('');
  const [elAiBusy, setElAiBusy] = useState(false);
  const [slideAiBusy, setSlideAiBusy] = useState(false);

  // Inline "Ask AI" bar + animated AI editing cursor
  const [askAiOpen, setAskAiOpen] = useState(false);
  const [askAiPrompt, setAskAiPrompt] = useState('');
  const [askAiBusy, setAskAiBusy] = useState(false);
  const [askAiNotice, setAskAiNotice] = useState<{
    kind: 'info' | 'success' | 'error';
    text: string;
  } | null>(null);
  const [aiRun, setAiRun] = useState<AiRunState | null>(null);
  const [aiCursor, setAiCursor] = useState<AiCursorState>({
    visible: false,
    x: 0,
    y: 0,
    label: 'Miku AI',
    highlight: null,
  });
  const [aiGhost, setAiGhost] = useState<AiGhostState | null>(null);
  const [aiReveal, setAiReveal] = useState<AiRevealState | null>(null);

  const isLight = settings.studioMode === 'light';
  const topBarCls = isLight
    ? 'bg-[#FAF9F5] border-[#E5E2D9] text-[#141413]'
    : 'bg-[#1F1E1D] border-[#30302E] text-[#FAF9F5]';
  const ribbonCls = isLight
    ? 'bg-[#F5F3EE] border-[#E5E2D9]'
    : 'bg-[#1A1918] border-[#2B2A27]';
  const stripCls = isLight
    ? 'bg-[#F0EEE6] border-[#E5E2D9]'
    : 'bg-[#181716] border-[#2B2A27]';
  const canvasBgCls = isLight ? 'bg-[#E9E6DD]' : 'bg-[#141413]';
  const mutedCls = isLight ? 'text-[#6B6860]' : 'text-[#A6A198]';
  const popoverCls = isLight
    ? 'border-[#E5E2D9] bg-[#FFFDF8] text-[#141413] shadow-xl'
    : 'border-[#33322F] bg-[#262624] text-[#FAF9F5] shadow-2xl';
  const iconBtnCls = isLight
    ? 'text-[#5A574F] hover:bg-black/5 hover:text-[#141413] disabled:opacity-30'
    : 'text-[#b8b3aa] hover:bg-white/10 hover:text-[#faf9f5] disabled:opacity-30';
  const menuItemCls = isLight
    ? 'text-[#1F1E1D] hover:bg-black/[0.05]'
    : 'text-[#ece9e2] hover:bg-white/[0.08]';
  const dividerCls = isLight ? 'bg-black/10' : 'bg-white/10';
  const zoomHoverCls = isLight ? 'hover:bg-black/5' : 'hover:bg-white/10';
  const ribbonDividerCls = isLight ? 'bg-[#DDD8CD]' : 'bg-white/10';
  const ribbonBtnCls = `inline-flex h-[42px] min-w-[54px] shrink-0 flex-col items-center justify-center gap-1 rounded-lg px-2 py-0.5 text-[10.5px] font-medium leading-none transition active:scale-[0.96] ${
    isLight ? 'text-[#3F3C36] hover:bg-black/[0.055]' : 'text-[#d6d2c9] hover:bg-white/[0.07]'
  }`;

  // Undo / Redo stacks
  const [past, setPast] = useState<Deck[]>([]);
  const [future, setFuture] = useState<Deck[]>([]);

  const canvasAreaRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const askAiInputRef = useRef<HTMLInputElement>(null);
  const dragRef = useRef<DragState | null>(null);
  const liveDeckRef = useRef<Deck>(deck);
  liveDeckRef.current = deck;
  const aiRunRef = useRef<AiRunHandle | null>(null);
  const aiCursorPosRef = useRef({ x: 0, y: 0 });
  const aiRevealSeqRef = useRef(0);
  const aiAliveRef = useRef(true);

  // Debounced undo grouping for text/content edits (one snapshot per typing burst)
  const contentEditRef = useRef<{ key: string } | null>(null);
  const contentEditTimerRef = useRef<number | null>(null);
  const endContentEditSession = () => {
    if (contentEditTimerRef.current !== null) {
      window.clearTimeout(contentEditTimerRef.current);
      contentEditTimerRef.current = null;
    }
    contentEditRef.current = null;
  };

  const safeSlideIdx = Math.min(activeSlideIdx, Math.max(0, deck.slides.length - 1));
  const slide = deck.slides[safeSlideIdx];
  const theme = getTheme(deck.themeId);
  const selectedEl = slide?.elements.find((e) => e.id === selectedElId) ?? null;
  const hasDirectAI = canUseDirectBYOK(settings);

  // Reset selection when deck changes
  useEffect(() => {
    setActiveSlideIdx(0);
    setSelectedElId(null);
    setEditingElId(null);
    setQuizEdit(null);
    setQuizQuestionIdx(0);
    endContentEditSession();
    setElAiOpen(false);
    setElAiPrompt('');
    setPast([]);
    setFuture([]);
    setAskAiOpen(false);
    setAskAiPrompt('');
    setAskAiNotice(null);
    setAskAiBusy(false);
    setAiRun(null);
    setAiGhost(null);
    setAiReveal(null);
    setAiCursor((prev) => ({ ...prev, visible: false, highlight: null }));
    const run = aiRunRef.current;
    if (run) {
      run.skip = true;
      aiRunRef.current = null;
      run.waiters.forEach((fn) => fn());
      run.waiters.clear();
    }
  }, [deck.id]);

  // Focus the inline Ask AI input whenever the bar opens
  useEffect(() => {
    if (!askAiOpen) return;
    const t = window.setTimeout(() => {
      askAiInputRef.current?.focus();
      askAiInputRef.current?.select();
    }, 30);
    return () => window.clearTimeout(t);
  }, [askAiOpen]);

  // Cancel any in-flight AI animation if the editor unmounts
  useEffect(() => {
    aiAliveRef.current = true;
    return () => {
      aiAliveRef.current = false;
      if (contentEditTimerRef.current !== null) {
        window.clearTimeout(contentEditTimerRef.current);
        contentEditTimerRef.current = null;
      }
      const run = aiRunRef.current;
      if (run) {
        run.skip = true;
        run.waiters.forEach((fn) => fn());
        run.waiters.clear();
      }
    };
  }, []);

  // Close floating element AI popover when selection changes; reset quiz question tab
  useEffect(() => {
    setElAiOpen(false);
    setElAiPrompt('');
  }, [selectedElId, activeSlideIdx]);

  useEffect(() => {
    setQuizQuestionIdx(0);
  }, [selectedElId, activeSlideIdx]);

  // Fit 1280x720 stage inside center canvas area
  useEffect(() => {
    const el = canvasAreaRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      const rect = el.getBoundingClientRect();
      const padX = 56;
      // Reserve room for the floating quick-animation dock on top + zoom bar below.
      const padY = 128;
      const next = Math.max(0.25, Math.min((rect.width - padX) / STAGE_WIDTH, (rect.height - padY) / STAGE_HEIGHT, 1.05));
      setScale((prev) => (manualZoom === null ? next : prev));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [manualZoom]);

  const effectiveScale = manualZoom ?? scale;

  const commitDeck = (next: Deck, recordUndo = true) => {
    if (recordUndo) {
      // Immediate edits (structural changes, drags, select) close any open
      // typing undo group so later keystrokes record a fresh snapshot.
      endContentEditSession();
      setPast((p) => [...p.slice(-39), deck]);
      setFuture([]);
    }
    onSaveDeck({ ...next, updatedAt: new Date().toISOString() });
  };

  const handleUndo = () => {
    endContentEditSession();
    if (past.length === 0) return;
    const previous = past[past.length - 1];
    setPast((p) => p.slice(0, -1));
    setFuture((f) => [deck, ...f]);
    onSaveDeck(previous);
  };

  const handleRedo = () => {
    endContentEditSession();
    if (future.length === 0) return;
    const next = future[0];
    setFuture((f) => f.slice(1));
    setPast((p) => [...p, deck]);
    onSaveDeck(next);
  };

  const updateSlide = (patch: Partial<Slide>, recordUndo = true) => {
    const slides = deck.slides.map((s, i) => (i === safeSlideIdx ? { ...s, ...patch } : s));
    commitDeck({ ...deck, slides }, recordUndo);
  };

  const updateElement = (elId: string, patch: Partial<SlideElement>, recordUndo = true) => {
    const slides = deck.slides.map((s, i) =>
      i === safeSlideIdx
        ? {
            ...s,
            elements: s.elements.map((e) => (e.id === elId ? { ...e, ...patch } : e)),
          }
        : s
    );
    commitDeck({ ...deck, slides }, recordUndo);
  };

  /**
   * Content-editing update with debounced undo grouping: the first keystroke
   * records one snapshot of the pre-edit deck, subsequent keystrokes in the same
   * field within 900ms reuse it, so Ctrl+Z reverts the whole typing burst.
   */
  const updateElementContent = (elId: string, patch: Partial<SlideElement>, groupKey: string) => {
    const key = `${elId}:${groupKey}`;
    if (!contentEditRef.current || contentEditRef.current.key !== key) {
      setPast((p) => [...p.slice(-39), liveDeckRef.current]);
      setFuture([]);
      contentEditRef.current = { key };
    }
    if (contentEditTimerRef.current !== null) window.clearTimeout(contentEditTimerRef.current);
    contentEditTimerRef.current = window.setTimeout(() => {
      contentEditRef.current = null;
      contentEditTimerRef.current = null;
    }, 900);
    updateElement(elId, patch, false);
  };

  const startQuizInlineEdit = (elId: string, field: QuizInlineEditField, optionId?: string) => {
    setSelectedElId(elId);
    setEditingElId(elId);
    setQuizEdit({ elId, field, optionId });
  };

  const endQuizInlineEdit = () => {
    setEditingElId(null);
    setQuizEdit(null);
    endContentEditSession();
  };

  const deleteElement = (elId: string) => {
    const slides = deck.slides.map((s, i) =>
      i === safeSlideIdx ? { ...s, elements: s.elements.filter((e) => e.id !== elId) } : s
    );
    commitDeck({ ...deck, slides });
    setSelectedElId(null);
    setEditingElId(null);
  };

  const duplicateElement = (elId: string) => {
    const orig = slide.elements.find((e) => e.id === elId);
    if (!orig) return;
    const copy: SlideElement = {
      ...orig,
      id: uid('el'),
      morphId: undefined,
      x: Math.min(STAGE_WIDTH - 40, orig.x + 28),
      y: Math.min(STAGE_HEIGHT - 40, orig.y + 28),
    };
    const slides = deck.slides.map((s, i) =>
      i === safeSlideIdx ? { ...s, elements: [...s.elements, copy] } : s
    );
    commitDeck({ ...deck, slides });
    setSelectedElId(copy.id);
  };

  const layerMove = (dir: 'up' | 'down') => {
    if (!selectedElId) return;
    const els = [...slide.elements];
    const idx = els.findIndex((e) => e.id === selectedElId);
    if (idx === -1) return;
    const swapIdx = dir === 'up' ? idx + 1 : idx - 1;
    if (swapIdx < 0 || swapIdx >= els.length) return;
    [els[idx], els[swapIdx]] = [els[swapIdx], els[idx]];
    updateSlide({ elements: els });
  };

  // Slide management
  const handlePickLayout = (layoutId: SlideLayoutId) => {
    if (layoutPickerMode === 'replace') {
      const fresh = buildSlideFromLayout(layoutId, theme, safeSlideIdx + 1, slide.title);
      updateSlide({
        background: fresh.background,
        elements: fresh.elements,
      });
      setSelectedElId(null);
      setEditingElId(null);
      onToast('Đã áp dụng bố cục mới — nhấn Ctrl+Z để hoàn tác.', 'info');
      return;
    }
    const newSlide = buildSlideFromLayout(layoutId, theme, deck.slides.length + 1);
    const nextSlides = [...deck.slides];
    nextSlides.splice(safeSlideIdx + 1, 0, newSlide);
    commitDeck({ ...deck, slides: nextSlides });
    setActiveSlideIdx(safeSlideIdx + 1);
    setSelectedElId(null);
    setEditingElId(null);
  };

  const duplicateSlide = (idx: number) => {
    const src = deck.slides[idx];
    const cloned: Slide = {
      ...src,
      id: uid('slide'),
      title: `${src.title} (bản sao)`,
      // Keep morphId so Morph transitions work seamlessly on duplicate + move!
      elements: src.elements.map((e) => ({ ...e, id: e.id, morphId: e.morphId || e.id })),
    };
    const nextSlides = [...deck.slides];
    nextSlides.splice(idx + 1, 0, cloned);
    commitDeck({ ...deck, slides: nextSlides });
    setActiveSlideIdx(idx + 1);
    onToast('Đã nhân bản slide — giữ nguyên Morph ID để tạo chuyển động!', 'info');
  };

  const deleteSlide = (idx: number) => {
    if (deck.slides.length <= 1) {
      onToast('Deck cần có ít nhất 1 slide.', 'error');
      return;
    }
    const nextSlides = deck.slides.filter((_, i) => i !== idx);
    commitDeck({ ...deck, slides: nextSlides });
    setActiveSlideIdx(Math.max(0, Math.min(idx, nextSlides.length - 1)));
    setSelectedElId(null);
  };

  // Multi-slide selection (bulk actions)
  const allSlidesSelected =
    deck.slides.length > 0 && selectedSlideIds.length === deck.slides.length;

  const toggleSelectAllSlides = () => {
    setSelectedSlideIds(allSlidesSelected ? [] : deck.slides.map((s) => s.id));
  };

  const toggleSlideSelected = (id: string) => {
    setSelectedSlideIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const deleteSelectedSlides = () => {
    const ids = new Set(selectedSlideIds);
    const kept = deck.slides.filter((s) => !ids.has(s.id));
    if (kept.length === 0) {
      onToast('Deck cần có ít nhất 1 slide.', 'error');
      return;
    }
    commitDeck({ ...deck, slides: kept });
    setActiveSlideIdx((i) => Math.max(0, Math.min(i, kept.length - 1)));
    setSelectedElId(null);
    setEditingElId(null);
    setSelectedSlideIds([]);
    onToast(`Đã xóa ${deck.slides.length - kept.length} slide.`, 'info');
  };

  const duplicateSelectedSlides = () => {
    const ids = new Set(selectedSlideIds);
    const nextSlides: Slide[] = [];
    deck.slides.forEach((s) => {
      nextSlides.push(s);
      if (ids.has(s.id)) {
        nextSlides.push({
          ...s,
          id: uid('slide'),
          title: `${s.title} (bản sao)`,
          elements: s.elements.map((e) => ({ ...e, id: e.id, morphId: e.morphId || e.id })),
        });
      }
    });
    commitDeck({ ...deck, slides: nextSlides });
    setSelectedSlideIds([]);
    onToast(`Đã nhân bản ${ids.size} slide.`, 'info');
  };

  const moveSlide = (from: number, to: number) => {
    if (to < 0 || to >= deck.slides.length || from === to) return;
    const next = [...deck.slides];
    const [item] = next.splice(from, 1);
    next.splice(to, 0, item);
    commitDeck({ ...deck, slides: next });
    setActiveSlideIdx(to);
  };

  // Add elements
  const addElement = (kind: 'text' | 'shape' | 'image' | 'chart' | 'timeline' | 'map' | 'compare' | 'quiz') => {
    if ((kind === 'map' || kind === 'compare' || kind === 'quiz') && !settings.isPro) {
      onRequirePro('interactive-blocks');
      return;
    }

    let el: SlideElement;
    if (kind === 'text') {
      el = {
        id: uid('el'),
        type: 'text',
        x: 160,
        y: 260,
        w: 520,
        h: 72,
        text: 'Nội dung mới (nhấn đúp để sửa)',
        fontFamily: theme.bodyFont,
        fontSize: 26,
        fontWeight: 500,
        color: theme.text,
        entrance: 'fade-up',
      };
    } else if (kind === 'shape') {
      el = {
        id: uid('el'),
        type: 'shape',
        shapeKind: 'rect',
        x: 420,
        y: 220,
        w: 320,
        h: 200,
        background: theme.accent,
        borderRadius: 20,
        opacity: 0.9,
      };
    } else if (kind === 'image') {
      const url = window.prompt('Nhập đường dẫn URL ảnh (hoặc để trống dùng khung mẫu):', '');
      if (url === null) return;
      el = {
        id: uid('el'),
        type: 'image',
        x: 340,
        y: 160,
        w: 540,
        h: 340,
        src: url.trim(),
        alt: 'Hình minh họa',
        borderRadius: 16,
        objectFit: 'cover',
      };
    } else if (kind === 'chart') {
      el = {
        id: uid('chart'),
        type: 'chart',
        x: 84,
        y: 104,
        w: 1112,
        h: 520,
        borderRadius: 22,
        entrance: 'fade-up',
        chartData: {
          badge: 'BIỂU ĐỒ · DỮ LIỆU',
          title: 'Tỷ lệ che phủ rừng',
          subtitle: 'Một số quốc gia Đông Nam Á, ước tính (%)',
          unit: '%',
          items: [
            { id: uid('ci'), label: 'Indonesia', value: 48 },
            { id: uid('ci'), label: 'Malaysia', value: 58 },
            { id: uid('ci'), label: 'Việt Nam', value: 47 },
            { id: uid('ci'), label: 'Thái Lan', value: 32 },
            { id: uid('ci'), label: 'Philippines', value: 24 },
          ],
        },
      };
    } else if (kind === 'timeline') {
      el = {
        id: uid('timeline'),
        type: 'timeline',
        x: 84,
        y: 104,
        w: 1112,
        h: 520,
        borderRadius: 22,
        entrance: 'fade-up',
        timelineData: {
          badge: 'DÒNG THỜI GIAN',
          title: 'Các cột mốc quan trọng',
          items: [
            { id: uid('ti'), time: '1995', title: 'Khởi đầu', description: 'Đặt nền móng và xác định mục tiêu đầu tiên.' },
            { id: uid('ti'), time: '2005', title: 'Mở rộng', description: 'Quy mô tăng nhanh, mở rộng sang lĩnh vực mới.' },
            { id: uid('ti'), time: '2015', title: 'Chuyển mình', description: 'Đổi mới cách làm nhờ công nghệ và dữ liệu.' },
            { id: uid('ti'), time: '2025', title: 'Bứt phá', description: 'Khẳng định vị thế và hướng tới tương lai.' },
          ],
        },
      };
    } else if (kind === 'map') {
      el = {
        id: uid('map'),
        type: 'interactive-map',
        x: 72,
        y: 140,
        w: 1136,
        h: 500,
        borderRadius: 18,
        mapData: {
          title: 'Bản đồ tương tác Đông Nam Á',
          subtitle: 'Nhấn chọn quốc gia để xem dữ liệu',
          regions: [
            { id: 'vn', name: 'Việt Nam', capital: 'Hà Nội', area: '331.212 km²', population: '~100 triệu', highlight: 'Đất nước hình chữ S nằm bên bờ Biển Đông.' },
            { id: 'th', name: 'Thái Lan', capital: 'Bangkok', area: '513.120 km²', population: '~71 triệu', highlight: 'Trung tâm bán đảo Trung Ấn, xuất khẩu gạo hàng đầu.' },
            { id: 'id', name: 'Indonesia', capital: 'Jakarta', area: '1.904.569 km²', population: '~279 triệu', highlight: 'Quốc gia vạn đảo rộng lớn nhất khu vực.' },
            { id: 'sg', name: 'Singapore', capital: 'Singapore', area: '734 km²', population: '~5,9 triệu', highlight: 'Trung tâm tài chính & cảng biển tại eo Malacca.' },
          ],
        },
      };
    } else if (kind === 'compare') {
      el = {
        id: uid('cmp'),
        type: 'interactive-compare',
        x: 72,
        y: 140,
        w: 1136,
        h: 500,
        borderRadius: 18,
        compareData: {
          title: 'So sánh Trước & Sau',
          beforeLabel: 'Trước thay đổi',
          afterLabel: 'Sau thay đổi',
          beforeYear: '2000',
          afterYear: '2025',
          beforeCaption: 'Cảnh quan tự nhiên xanh mát, ít công trình kiên cố.',
          afterCaption: 'Đô thị hóa nhanh với hạ tầng giao thông hiện đại.',
          theme: 'urban',
        },
      };
    } else {
      el = {
        id: uid('quiz'),
        type: 'interactive-quiz',
        x: 84,
        y: 110,
        w: 1112,
        h: 520,
        borderRadius: 20,
        quizData: {
          badge: 'QUIZ LỚP HỌC',
          question: 'Đâu là đặc điểm nổi bật nhất của khí hậu nhiệt đới gió mùa?',
          options: [
            { id: 'a', label: 'A', text: 'Nhiệt độ quanh năm dưới 0°C' },
            { id: 'b', label: 'B', text: 'Hai mùa mưa – khô rõ rệt' },
            { id: 'c', label: 'C', text: 'Không có mưa suốt cả năm' },
            { id: 'd', label: 'D', text: 'Chỉ có tuyết rơi mùa hè' },
          ],
          correctId: 'b',
          explanation: 'Chính xác! Gió mùa thổi theo mùa tạo nên sự phân hóa hai mùa mưa và khô rõ rệt.',
        },
      };
    }

    updateSlide({ elements: [...slide.elements, el] });
    setSelectedElId(el.id);
  };

  // Drag & 8-point resize handlers
  const beginDrag = (e: React.PointerEvent, el: SlideElement, mode: 'move' | 'resize', handle?: HandleDir) => {
    if (editingElId === el.id) {
      // Keep clicks inside an inline-edited element from reaching the canvas
      // background handler (which would otherwise deselect & exit editing).
      e.stopPropagation();
      return;
    }
    e.stopPropagation();
    setSelectedElId(el.id);
    if (editingElId && editingElId !== el.id) {
      setEditingElId(null);
      setQuizEdit(null);
      endContentEditSession();
    }

    dragRef.current = {
      mode,
      handle,
      elId: el.id,
      startX: e.clientX,
      startY: e.clientY,
      origX: el.x,
      origY: el.y,
      origW: el.w,
      origH: el.h,
      moved: false,
    };
  };

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      const d = dragRef.current;
      if (!d) return;

      const dx = (e.clientX - d.startX) / effectiveScale;
      const dy = (e.clientY - d.startY) / effectiveScale;
      if (!d.moved) {
        if (dx === 0 && dy === 0) return;
        d.moved = true;
        // Record a single undo snapshot for the whole drag gesture
        setPast((p) => [...p.slice(-39), liveDeckRef.current]);
        setFuture([]);
      }
      const curDeck = liveDeckRef.current;
      const curSlide = curDeck.slides[safeSlideIdx];
      if (!curSlide) return;

      let nx = d.origX;
      let ny = d.origY;
      let nw = d.origW;
      let nh = d.origH;
      let vx: number | null = null;
      let hy: number | null = null;

      if (d.mode === 'move') {
        nx = d.origX + dx;
        ny = d.origY + dy;

        // Smart snap guides (center + safe margin 72/84 + sibling edges)
        const SNAP = 8;
        const cxTargets = [STAGE_WIDTH / 2];
        const cyTargets = [STAGE_HEIGHT / 2];
        const leftTargets = [72, 84, STAGE_WIDTH - 72];
        const topTargets = [56, 72, STAGE_HEIGHT - 64];

        curSlide.elements.forEach((other) => {
          if (other.id === d.elId) return;
          leftTargets.push(other.x, other.x + other.w);
          topTargets.push(other.y, other.y + other.h);
          cxTargets.push(other.x + other.w / 2);
          cyTargets.push(other.y + other.h / 2);
        });

        for (const t of cxTargets) {
          if (Math.abs(nx + nw / 2 - t) < SNAP) {
            nx = t - nw / 2;
            vx = t;
            break;
          }
        }
        if (vx === null) {
          for (const t of leftTargets) {
            if (Math.abs(nx - t) < SNAP) {
              nx = t;
              vx = t;
              break;
            }
          }
        }
        for (const t of cyTargets) {
          if (Math.abs(ny + nh / 2 - t) < SNAP) {
            ny = t - nh / 2;
            hy = t;
            break;
          }
        }
        if (hy === null) {
          for (const t of topTargets) {
            if (Math.abs(ny - t) < SNAP) {
              ny = t;
              hy = t;
              break;
            }
          }
        }
      } else if (d.handle) {
        const h = d.handle;
        if (h.includes('e')) nw = Math.max(40, d.origW + dx);
        if (h.includes('s')) nh = Math.max(24, d.origH + dy);
        if (h.includes('w')) {
          const proposed = Math.max(40, d.origW - dx);
          nx = d.origX + (d.origW - proposed);
          nw = proposed;
        }
        if (h.includes('n')) {
          const proposed = Math.max(24, d.origH - dy);
          ny = d.origY + (d.origH - proposed);
          nh = proposed;
        }
      }

      setSnapGuides({ vx, hy });
      const slides = curDeck.slides.map((s, i) =>
        i === safeSlideIdx
          ? {
              ...s,
              elements: s.elements.map((el) =>
                el.id === d.elId ? { ...el, x: nx, y: ny, w: nw, h: nh } : el
              ),
            }
          : s
      );
      onSaveDeck({ ...curDeck, slides, updatedAt: new Date().toISOString() });
    };

    const onUp = () => {
      if (dragRef.current) {
        dragRef.current = null;
        setSnapGuides({ vx: null, hy: null });
      }
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
  }, [effectiveScale, safeSlideIdx, onSaveDeck]);

  const handleDeckThemeChange = (newThemeId: ThemeId) => {
    const next = applyThemeToDeck(deck, newThemeId);
    commitDeck(next);
    onToast(`Đã áp dụng chủ đề ${getTheme(newThemeId).name}`);
  };

  const handleExportHtml = () => {
    setExportMenuOpen(false);
    downloadHtmlDeck(deck, !settings.isPro);
    onToast(
      settings.isPro ? 'Đã xuất HTML sạch (không watermark).' : 'Đã xuất HTML (có watermark Free).'
    );
  };

  const handleExportPdf = () => {
    setExportMenuOpen(false);
    openPrintToPdf(deck, !settings.isPro);
  };

  // ---- Quick animation dock + shared animation library actions ----
  const openAnimPicker = (tab: AnimationPickerTab) => {
    setAnimPickerTab(tab);
    setAnimPickerOpen(true);
  };

  const replaySelectedElement = () => setReplayNonce((n) => n + 1);
  const replaySlideTransition = () => setSlidePreviewNonce((n) => n + 1);
  /** Replay every element's staggered entrance on the canvas ("Preview Slide"). */
  const previewSlideSequence = () => {
    setPreviewSlideNonce((n) => n + 1);
    replaySlideTransition();
  };

  const quickSetEmphasis = (id: EmphasisType) => {
    if (!selectedElId) return;
    updateElement(selectedElId, { emphasis: id });
    replaySelectedElement();
  };

  const quickSetExit = (id: ExitType) => {
    if (!selectedElId) return;
    updateElement(selectedElId, { exit: id });
    onToast(`Đã gán hiệu ứng thoát “${exitOption(id).label.split(' — ')[0]}”.`, 'info');
  };

  /** Reveal Sequence: assign increasing entranceDelay in Left → Right / Top → Bottom / Hero first order. */
  const applyStaggerSequence = (mode: StaggerMode) => {
    const order = staggerOrder(slide.elements, mode);
    const rank = new Map(order.map((id, i) => [id, i]));
    updateSlide({
      elements: slide.elements.map((el) => ({
        ...el,
        entranceDelay: (rank.get(el.id) ?? 0) * 90,
      })),
    });
    previewSlideSequence();
    onToast(`Đã xếp chuỗi xuất hiện: ${STAGGER_PRESETS.find((s) => s.id === mode)?.label}.`, 'info');
  };

  const applyEntranceDurationAll = (ms: number) => {
    if (!selectedElId) return;
    updateElement(selectedElId, { entranceDuration: ms });
    replaySelectedElement();
  };

  const [refetchImagesBusy, setRefetchImagesBusy] = useState(false);

  /** Re-resolve every image on the current slide (placeholders, broken links, keyword-only). */
  const refetchSlideImages = async () => {
    if (refetchImagesBusy) return;
    const hasImages = slide.elements.some((el) => el.type === 'image');
    if (!hasImages) {
      onToast('Slide này chưa có ảnh nào để tìm lại.', 'info');
      return;
    }
    setRefetchImagesBusy(true);
    try {
      const resolved = await resolveSlideImages(slide, slide.title || deck.title);
      if (resolved === slide) {
        onToast('Không tìm thấy ảnh phù hợp hơn cho slide này.', 'info');
        return;
      }
      updateSlide({ elements: resolved.elements });
      onToast('Đã cập nhật ảnh khớp chủ đề cho slide này.', 'info');
    } catch {
      onToast('Không tra được ảnh (mạng bị chặn?). Thử lại sau.', 'error');
    } finally {
      setRefetchImagesBusy(false);
    }
  };

  const gateTransition = (id: TransitionType): boolean => {
    if (transitionIsPro(id) && !settings.isPro) {
      onRequirePro(id === 'morph' ? 'morph-transitions' : 'zoom-transitions');
      return false;
    }
    return true;
  };

  const quickSetEntrance = (id: EntranceType) => {
    if (!selectedElId) return;
    if ((selectedEl?.entrance || 'none') === id) {
      replaySelectedElement();
      return;
    }
    updateElement(selectedElId, { entrance: id });
    replaySelectedElement();
  };

  const quickSetTransition = (id: TransitionType) => {
    if (!gateTransition(id)) return;
    if (slide.transition === id) {
      replaySlideTransition();
      return;
    }
    updateSlide({ transition: id });
    replaySlideTransition();
  };

  const applyEntranceToAll = (id: EntranceType) => {
    updateSlide({
      elements: slide.elements.map((el) => ({ ...el, entrance: id })),
    });
    replaySelectedElement();
    onToast(`Đã gán “${entranceLabel(id)}” cho mọi phần tử trong slide.`, 'info');
  };

  const applyTransitionToAll = (id: TransitionType) => {
    if (!gateTransition(id)) return;
    commitDeck({
      ...deck,
      slides: deck.slides.map((s) => ({ ...s, transition: id })),
    });
    replaySlideTransition();
    onToast(`Đã gán chuyển cảnh “${transitionLabel(id)}” cho toàn bộ ${deck.slides.length} slide.`, 'info');
  };

  // ---- Contextual AI Editing (Single Element & Current Slide) ----
  const handleElementAI = async (instruction: string) => {
    if (!selectedEl || selectedEl.type !== 'text' || elAiBusy) return;
    const clean = instruction.trim();
    if (!clean) return;

    if (!hasDirectAI) {
      const prompt = buildElementEditPrompt(selectedEl, clean, slide.title);
      try {
        await navigator.clipboard.writeText(prompt);
        onToast('Đã copy Prompt sửa phần tử! (Thêm API Key để AI sửa trực tiếp)', 'info');
      } catch {
        onToast('Hãy bật API Key (BYOK) trong Cài đặt để AI sửa trực tiếp.', 'info');
      }
      setElAiOpen(false);
      return;
    }

    setElAiBusy(true);
    try {
      const nextText = await editElementTextWithBYOK(settings, selectedEl, clean, slide.title);
      if (!nextText) throw new Error('AI không trả về nội dung mới.');
      // Always record undo snapshot before applying AI edit
      updateElement(selectedEl.id, { text: nextText }, true);
      setElAiOpen(false);
      setElAiPrompt('');
      onToast('Đã cập nhật bằng AI — nhấn Ctrl+Z để hoàn tác.', 'success');
    } catch (err) {
      onToast((err as Error).message || 'Không sửa được phần tử bằng AI.', 'error');
    } finally {
      setElAiBusy(false);
    }
  };

  const handleSlideAI = async (instruction: string): Promise<boolean> => {
    const clean = instruction.trim();
    if (!clean || slideAiBusy) return false;

    if (!hasDirectAI) {
      const prompt = buildSlideEditPrompt(slide, clean, theme, deck.title);
      try {
        await navigator.clipboard.writeText(prompt);
        onToast('Đã copy Prompt sửa slide! (Thêm API Key để AI sửa trực tiếp)', 'info');
      } catch {
        onToast('Hãy bật API Key (BYOK) trong Cài đặt để AI sửa trực tiếp.', 'info');
      }
      return true;
    }

    setSlideAiBusy(true);
    try {
      const patch = await editSlideWithBYOK(settings, slide, clean, theme, deck.title);
      const nextElements = Array.isArray(patch.elementUpdates) && patch.elementUpdates.length > 0
        ? slide.elements.map((el) => {
            const upd = patch.elementUpdates!.find((u) => u.id === el.id);
            if (!upd) return el;
            return {
              ...el,
              ...(typeof upd.text === 'string' ? { text: upd.text } : {}),
              ...(typeof upd.color === 'string' && upd.color.startsWith('#') ? { color: upd.color } : {}),
            };
          })
        : slide.elements;

      // Always record undo snapshot before applying AI edit
      updateSlide(
        {
          ...(typeof patch.title === 'string' && patch.title.trim() ? { title: patch.title.trim() } : {}),
          ...(typeof patch.background === 'string' && patch.background.startsWith('#')
            ? { background: patch.background }
            : {}),
          ...(typeof patch.notes === 'string' ? { notes: patch.notes } : {}),
          elements: nextElements,
        },
        true
      );
      onToast('Đã cập nhật slide bằng AI — nhấn Ctrl+Z để hoàn tác.', 'success');
      return true;
    } catch (err) {
      onToast((err as Error).message || 'Không sửa được slide bằng AI.', 'error');
      return false;
    } finally {
      setSlideAiBusy(false);
    }
  };

  const handleApplyCustomInteractive = (payload: { title: string; prompt: string; html: string }) => {
    if (customAiMode === 'regenerate' && selectedEl?.type === 'custom-interactive') {
      updateElement(selectedEl.id, { customInteractive: payload }, true);
      onToast('Đã tạo lại khối tương tác AI — nhấn Ctrl+Z để hoàn tác.', 'success');
      return;
    }
    const el: SlideElement = {
      id: uid('cai'),
      type: 'custom-interactive',
      x: 112,
      y: 120,
      w: 1056,
      h: 490,
      borderRadius: 18,
      entrance: 'fade-up',
      customInteractive: payload,
    };
    updateSlide({ elements: [...slide.elements, el] }, true);
    setSelectedElId(el.id);
    onToast('Đã chèn khối tương tác AI — kéo viền để di chuyển.', 'success');
  };

  // ---- Inline "Ask AI" bar → structured ops with animated AI editing cursor ----
  const wakeAiRun = (run: AiRunHandle) => {
    run.waiters.forEach((fn) => fn());
    run.waiters.clear();
  };

  const aiWait = (run: AiRunHandle, ms: number): Promise<void> => {
    if (run.skip || ms <= 0) return Promise.resolve();
    return new Promise((resolve) => {
      let done = false;
      const finish = () => {
        if (done) return;
        done = true;
        window.clearTimeout(timer);
        run.waiters.delete(finish);
        resolve();
      };
      const timer = window.setTimeout(finish, ms);
      run.waiters.add(finish);
    });
  };

  const nextPaint = (): Promise<void> =>
    new Promise((resolve) => {
      let done = false;
      let timer = 0;
      const finish = () => {
        if (done) return;
        done = true;
        window.clearTimeout(timer);
        resolve();
      };
      requestAnimationFrame(finish);
      // Fallback when the tab is occluded/backgrounded and rAF is throttled
      timer = window.setTimeout(finish, 60);
    });

  const handleAiStop = () => {
    const run = aiRunRef.current;
    if (!run) return;
    run.skip = true;
    wakeAiRun(run);
    setAiRun((prev) => (prev ? { ...prev, skipping: true, label: 'Đang hoàn tất ngay…' } : prev));
  };

  const openAskAiBar = () => {
    if (aiRunRef.current) return;
    setExportMenuOpen(false);
    setElAiOpen(false);
    setAskAiNotice((prev) => (prev?.kind === 'error' ? null : prev));
    setAskAiOpen(true);
    requestAnimationFrame(() => {
      askAiInputRef.current?.focus();
      askAiInputRef.current?.select();
    });
  };

  const closeAskAiBar = () => {
    setAskAiOpen(false);
    setAskAiNotice(null);
  };

  const clampNum = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

  const getStageRect = (): DOMRect | null => stageRef.current?.getBoundingClientRect() ?? null;

  const getStageScale = (): number => {
    const r = getStageRect();
    return r && r.width > 0 ? r.width / STAGE_WIDTH : effectiveScale;
  };

  const logicalToClientRect = (
    x: number,
    y: number,
    w: number,
    h: number
  ): AiCursorHighlight | null => {
    const r = getStageRect();
    if (!r) return null;
    const s = r.width / STAGE_WIDTH;
    return {
      left: r.left + x * s,
      top: r.top + y * s,
      width: Math.max(0, w * s),
      height: Math.max(0, h * s),
    };
  };

  const getDomElementRect = (id: string): AiCursorHighlight | null => {
    const root = stageRef.current;
    if (!root) return null;
    const nodes = Array.from(root.querySelectorAll<HTMLElement>('[data-ai-el-id]'));
    for (const node of nodes) {
      if (node.dataset.aiElId === id) {
        const r = node.getBoundingClientRect();
        return { left: r.left, top: r.top, width: r.width, height: r.height };
      }
    }
    return null;
  };

  const buildInsertedElement = (partial: Partial<SlideElement>): SlideElement => {
    const type: SlideElement['type'] = partial.type || 'text';
    const defaultSize: Record<SlideElement['type'], [number, number]> = {
      text: [560, 72],
      shape: [320, 180],
      image: [520, 320],
      chart: [1080, 480],
      timeline: [1080, 480],
      'interactive-map': [1100, 480],
      'interactive-compare': [1100, 480],
      'interactive-quiz': [1080, 480],
      'custom-interactive': [920, 440],
    };
    const [defW, defH] = defaultSize[type] || [520, 120];
    const w = Math.round(clampNum(partial.w ?? defW, 24, STAGE_WIDTH));
    const h = Math.round(clampNum(partial.h ?? defH, 20, STAGE_HEIGHT));
    const x = Math.round(clampNum(partial.x ?? (STAGE_WIDTH - w) / 2, 0, Math.max(0, STAGE_WIDTH - w)));
    const y = Math.round(clampNum(partial.y ?? (STAGE_HEIGHT - h) / 2, 0, Math.max(0, STAGE_HEIGHT - h)));

    const base: SlideElement = {
      ...partial,
      id: uid(type === 'text' ? 'el' : `ai-${type}`),
      type,
      x,
      y,
      w,
      h,
      rotation: partial.rotation ?? 0,
      opacity: partial.opacity ?? 1,
      borderRadius: partial.borderRadius ?? (type === 'text' ? 0 : 18),
      entrance: 'fade-up',
      entranceDelay: 0,
    };

    if (type === 'text') {
      return {
        ...base,
        fontFamily: partial.fontFamily || theme.bodyFont,
        fontSize: partial.fontSize ?? 26,
        fontWeight: partial.fontWeight ?? 500,
        fontStyle: partial.fontStyle || 'normal',
        color: partial.color || theme.text,
        textAlign: partial.textAlign || 'left',
        lineHeight: partial.lineHeight ?? 1.35,
        letterSpacing: partial.letterSpacing ?? 0,
        text: partial.text ?? 'Nội dung mới',
      };
    }
    if (type === 'shape') {
      return {
        ...base,
        shapeKind: partial.shapeKind || 'rect',
        background: partial.background || theme.accent,
        borderRadius: partial.borderRadius ?? 18,
      };
    }
    return base;
  };

  const animateGhostTo = async (
    run: AiRunHandle,
    from: AiGhostState,
    to: AiGhostState,
    duration = 560
  ) => {
    if (run.skip) {
      setAiGhost(to);
      const r = logicalToClientRect(to.x, to.y, to.w, to.h);
      if (r) setAiCursor((prev) => ({ ...prev, highlight: { ...r, tracking: true } }));
      await nextPaint();
      return;
    }
    await new Promise<void>((resolve) => {
      const started = performance.now();
      const step = (now: number) => {
        if (!aiAliveRef.current) {
          resolve();
          return;
        }
        const t = run.skip ? 1 : Math.min(1, (now - started) / duration);
        const eased = 1 - Math.pow(1 - t, 3);
        const cur: AiGhostState = {
          elId: from.elId,
          x: from.x + (to.x - from.x) * eased,
          y: from.y + (to.y - from.y) * eased,
          w: from.w + (to.w - from.w) * eased,
          h: from.h + (to.h - from.h) * eased,
        };
        setAiGhost(cur);
        const rect = logicalToClientRect(cur.x, cur.y, cur.w, cur.h);
        if (rect) setAiCursor((prev) => ({ ...prev, highlight: { ...rect, tracking: true } }));
        if (t >= 1) resolve();
        else requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
  };

  const glideAiCursorTo = async (
    run: AiRunHandle,
    rect: AiCursorHighlight | null,
    label: string
  ) => {
    if (!rect) {
      setAiCursor((prev) => ({ ...prev, visible: true, label, highlight: null }));
      await aiWait(run, run.skip ? 0 : 180);
      return;
    }
    const point = { x: rect.left + rect.width * 0.5, y: rect.top + rect.height * 0.46 };
    const prev = aiCursorPosRef.current;
    const dist = Math.hypot(point.x - prev.x, point.y - prev.y);
    aiCursorPosRef.current = point;
    setAiCursor((p) => ({ ...p, visible: true, x: point.x, y: point.y, label, highlight: null }));
    // Glide ~430ms along cubic-bezier(0.22, 1, 0.36, 1), then flash the accent highlight
    await aiWait(run, run.skip ? 0 : dist < 8 ? 150 : 430);
    setAiCursor((p) => ({ ...p, highlight: rect }));
    await aiWait(run, run.skip ? 0 : 150);
  };

  const executeAiOp = async (
    run: AiRunHandle,
    baseDeck: Deck,
    op: SlideOp
  ): Promise<{ deck: Deck; applied: boolean }> => {
    const slideIdx = run.slideIndex;
    const workSlide = baseDeck.slides[slideIdx];
    if (!workSlide) return { deck: baseDeck, applied: false };

    const withElements = (elements: SlideElement[]): Deck => ({
      ...baseDeck,
      slides: baseDeck.slides.map((s, i) => (i === slideIdx ? { ...s, elements } : s)),
    });
    const label = AI_OP_LABELS[op.op];

    if (op.op === 'insert') {
      const newEl = buildInsertedElement(op.payload.element);
      // AI never supplies real photo URLs; resolve a topic-matched stock photo
      // before the element is committed so an unrelated placeholder never shows.
      if (newEl.type === 'image' && (!newEl.src || isUnrelatedStockUrl(newEl.src))) {
        const query = newEl.imageQuery || newEl.alt || slide.title;
        const photo = await searchRelevantImage(query);
        if (photo) {
          newEl.src = photo.url;
          if (!newEl.alt || newEl.alt === 'Ảnh minh họa') newEl.alt = photo.title;
        } else if (!newEl.imageQuery) {
          newEl.imageQuery = normalizeImageQuery(query) || undefined;
        }
      }
      const targetRect = logicalToClientRect(newEl.x, newEl.y, newEl.w, newEl.h);
      await glideAiCursorTo(run, targetRect, label);
      if (!aiAliveRef.current) return { deck: baseDeck, applied: false };

      const scale = getStageScale();
      const wordCount = (newEl.text || '').trim()
        ? (newEl.text || '').trim().split(/\s+/).length
        : 0;
      const revealDur = Math.min(1600, 300 + wordCount * 50);
      const shouldReveal =
        !run.skip && newEl.type === 'text' && wordCount > 0 && Boolean(targetRect);
      if (shouldReveal && targetRect) {
        const token = ++aiRevealSeqRef.current;
        setAiReveal({
          token,
          elId: newEl.id,
          text: newEl.text || '',
          element: newEl,
          rect: targetRect,
          scale,
          duration: revealDur,
        });
      }
      const nextDeck = withElements([...workSlide.elements, newEl]);
      commitDeck(nextDeck, false);
      setSelectedElId(newEl.id);
      setEditingElId(null);
      await nextPaint();
      await nextPaint();
      const afterRect = getDomElementRect(newEl.id) ?? targetRect;
      if (afterRect) setAiCursor((p) => ({ ...p, highlight: afterRect }));
      if (shouldReveal) {
        await aiWait(run, revealDur);
        setAiReveal(null);
        await aiWait(run, run.skip ? 0 : 180);
      } else {
        await aiWait(run, run.skip ? 0 : 300);
      }
      return { deck: nextDeck, applied: true };
    }

    const cur = workSlide.elements.find((e) => e.id === op.targetId);
    if (!cur) return { deck: baseDeck, applied: false };
    const curRect = getDomElementRect(cur.id) ?? logicalToClientRect(cur.x, cur.y, cur.w, cur.h);
    await glideAiCursorTo(run, curRect, label);
    if (!aiAliveRef.current) return { deck: baseDeck, applied: false };

    if (op.op === 'updateText') {
      const nextEl: SlideElement = { ...cur, text: op.payload.text };
      const nextElements = workSlide.elements.map((e) => (e.id === cur.id ? nextEl : e));
      const scale = getStageScale();
      const text = nextEl.text || '';
      const wordCount = text.trim() ? text.trim().split(/\s+/).length : 0;
      const revealDur = Math.min(1600, 300 + wordCount * 50);
      const shouldReveal = !run.skip && cur.type === 'text' && wordCount > 0 && Boolean(curRect);
      if (shouldReveal && curRect) {
        const token = ++aiRevealSeqRef.current;
        setAiReveal({
          token,
          elId: cur.id,
          text,
          element: nextEl,
          rect: curRect,
          scale,
          duration: revealDur,
        });
      }
      const nextDeck = withElements(nextElements);
      commitDeck(nextDeck, false);
      await nextPaint();
      await nextPaint();
      if (shouldReveal) {
        await aiWait(run, revealDur);
        setAiReveal(null);
        await aiWait(run, run.skip ? 0 : 180);
      } else {
        await aiWait(run, run.skip ? 0 : 200);
      }
      return { deck: nextDeck, applied: true };
    }

    if (op.op === 'restyle') {
      const nextEl: SlideElement = { ...cur, ...op.payload };
      const nextDeck = withElements(workSlide.elements.map((e) => (e.id === cur.id ? nextEl : e)));
      commitDeck(nextDeck, false);
      await nextPaint();
      await nextPaint();
      const afterRect = getDomElementRect(cur.id) ?? curRect;
      if (afterRect) setAiCursor((p) => ({ ...p, highlight: afterRect }));
      await aiWait(run, run.skip ? 0 : 440);
      return { deck: nextDeck, applied: true };
    }

    if (op.op === 'move' || op.op === 'resize') {
      let finalEl: SlideElement;
      if (op.op === 'move') {
        const rawX = op.payload.x ?? cur.x + (op.payload.dx ?? 0);
        const rawY = op.payload.y ?? cur.y + (op.payload.dy ?? 0);
        finalEl = {
          ...cur,
          x: Math.round(clampNum(rawX, 0, Math.max(0, STAGE_WIDTH - cur.w))),
          y: Math.round(clampNum(rawY, 0, Math.max(0, STAGE_HEIGHT - cur.h))),
        };
      } else {
        const w = Math.round(clampNum(op.payload.w ?? cur.w, 24, STAGE_WIDTH));
        const h = Math.round(clampNum(op.payload.h ?? cur.h, 20, STAGE_HEIGHT));
        const x = Math.round(clampNum(op.payload.x ?? cur.x, 0, Math.max(0, STAGE_WIDTH - w)));
        const y = Math.round(clampNum(op.payload.y ?? cur.y, 0, Math.max(0, STAGE_HEIGHT - h)));
        finalEl = { ...cur, x, y, w, h };
      }
      const nextDeck = withElements(workSlide.elements.map((e) => (e.id === cur.id ? finalEl : e)));

      if (run.skip) {
        setAiGhost(null);
        commitDeck(nextDeck, false);
        await nextPaint();
        const finalRect = logicalToClientRect(finalEl.x, finalEl.y, finalEl.w, finalEl.h);
        if (finalRect) setAiCursor((p) => ({ ...p, highlight: finalRect }));
        return { deck: nextDeck, applied: true };
      }

      const from: AiGhostState = { elId: cur.id, x: cur.x, y: cur.y, w: cur.w, h: cur.h };
      const to: AiGhostState = { elId: cur.id, x: finalEl.x, y: finalEl.y, w: finalEl.w, h: finalEl.h };
      setAiGhost(from);
      await animateGhostTo(run, from, to, 580);
      if (!aiAliveRef.current) {
        setAiGhost(null);
        return { deck: baseDeck, applied: false };
      }
      commitDeck(nextDeck, false);
      setAiGhost(null);
      await nextPaint();
      await nextPaint();
      const afterRect =
        getDomElementRect(cur.id) ??
        logicalToClientRect(finalEl.x, finalEl.y, finalEl.w, finalEl.h);
      if (afterRect) setAiCursor((p) => ({ ...p, highlight: afterRect }));
      await aiWait(run, run.skip ? 0 : 180);
      return { deck: nextDeck, applied: true };
    }

    // delete
    setAiCursor((p) => ({ ...p, highlight: curRect }));
    await aiWait(run, run.skip ? 0 : 260);
    const nextDeck = withElements(workSlide.elements.filter((e) => e.id !== cur.id));
    commitDeck(nextDeck, false);
    if (selectedElId === cur.id) {
      setSelectedElId(null);
      setEditingElId(null);
    }
    await aiWait(run, run.skip ? 0 : 180);
    return { deck: nextDeck, applied: true };
  };

  const handleAskAiSubmit = async (overrideInstruction?: string) => {
    const clean = (overrideInstruction ?? askAiPrompt).trim();
    if (!clean || askAiBusy || aiRunRef.current) return;

    const scopeEl = selectedEl;
    const promptSlide = slide;
    const promptDeck = deck;
    const promptTheme = theme;
    const runSlideIndex = safeSlideIdx;

    if (!hasDirectAI) {
      const prompt = buildAskAiOpsPrompt(clean, promptSlide, promptDeck, promptTheme, scopeEl);
      try {
        await Promise.race([
          navigator.clipboard.writeText(prompt),
          new Promise((_, reject) =>
            window.setTimeout(() => reject(new Error('clipboard-timeout')), 1500)
          ),
        ]);
        setAskAiNotice({
          kind: 'info',
          text: 'Đã copy prompt (kèm JSON phần tử/slide + biến CSS theme). Dán vào AI bất kỳ hoặc thêm API Key để Miku AI tự thực hiện.',
        });
        onToast('Đã copy Prompt Ask AI! (Thêm API Key để AI tự chạy animation)', 'info');
      } catch {
        setAskAiNotice({
          kind: 'error',
          text: 'Không thể copy tự động — hãy thêm API Key (BYOK) để AI thực hiện trực tiếp.',
        });
        onToast('Hãy bật API Key (BYOK) trong Cài đặt để AI thực hiện trực tiếp.', 'info');
      }
      return;
    }

    setAskAiBusy(true);
    setAskAiNotice({
      kind: 'info',
      text: scopeEl ? 'Miku AI đang đọc phần tử đang chọn…' : 'Miku AI đang đọc toàn bộ slide…',
    });

    let ops: SlideOp[];
    try {
      ops = await generateSlideOpsWithBYOK(
        settings,
        clean,
        promptSlide,
        promptDeck,
        promptTheme,
        scopeEl
      );
    } catch (err) {
      const msg = (err as Error).message || 'Không lấy được thao tác AI.';
      setAskAiBusy(false);
      setAskAiNotice({ kind: 'error', text: msg });
      onToast(msg, 'error');
      return;
    }
    setAskAiBusy(false);

    const baseline = liveDeckRef.current;
    if (baseline.id !== promptDeck.id || baseline.slides[runSlideIndex]?.id !== promptSlide.id) {
      const msg = 'Slide hoặc deck đã thay đổi trong lúc AI xử lý — hãy thử lại.';
      setAskAiNotice({ kind: 'error', text: msg });
      onToast(msg, 'error');
      return;
    }

    const opsToRun = ops.slice(0, 10);
    const run: AiRunHandle = {
      skip: false,
      waiters: new Set(),
      slideIndex: runSlideIndex,
      slideId: promptSlide.id,
      deckId: promptDeck.id,
    };
    aiRunRef.current = run;

    // UNDO SNAPSHOT: one snapshot before any AI op is applied → Ctrl+Z reverts the whole AI edit
    setPast((p) => [...p.slice(-39), baseline]);
    setFuture([]);

    let workingDeck = baseline;
    let applied = 0;
    setAiRun({ index: 0, total: opsToRun.length, label: 'Khởi động Miku AI…', skipping: false });
    setAiReveal(null);
    setAiGhost(null);

    const startX = window.innerWidth * 0.74;
    const startY = window.innerHeight * 0.7;
    aiCursorPosRef.current = { x: startX, y: startY };
    setAiCursor({ visible: true, x: startX, y: startY, label: 'Miku AI', highlight: null });
    await aiWait(run, 130);

    try {
      for (let i = 0; i < opsToRun.length; i++) {
        if (!aiAliveRef.current) break;
        if (liveDeckRef.current.id !== run.deckId) break;
        setAiRun({
          index: i + 1,
          total: opsToRun.length,
          label: AI_OP_LABELS[opsToRun[i].op],
          skipping: run.skip,
        });
        const result = await executeAiOp(run, workingDeck, opsToRun[i]);
        if (result.applied) {
          workingDeck = result.deck;
          applied++;
        }
      }
    } catch (err) {
      console.error('[Ask AI] op execution failed', err);
      onToast((err as Error).message || 'Có lỗi khi thực hiện thao tác AI.', 'error');
    }

    setAiGhost(null);
    setAiReveal(null);
    if (applied === 0) {
      setPast((p) => (p[p.length - 1] === baseline ? p.slice(0, -1) : p));
    }

    const parkX = Math.max(24, window.innerWidth - 96);
    const parkY = Math.max(24, window.innerHeight - 38);
    aiCursorPosRef.current = { x: parkX, y: parkY };
    setAiCursor((p) => ({
      ...p,
      x: parkX,
      y: parkY,
      label: applied > 0 ? 'Đã xong' : 'Miku AI',
      highlight: null,
    }));
    await aiWait(run, 280);
    setAiCursor((p) => ({ ...p, visible: false, highlight: null }));
    if (aiRunRef.current === run) aiRunRef.current = null;
    setAiRun(null);

    if (applied > 0) {
      setAskAiPrompt('');
      const msg = `Đã áp dụng ${applied}/${opsToRun.length} thao tác AI — nhấn Ctrl+Z để hoàn tác.`;
      setAskAiNotice({ kind: 'success', text: msg });
      onToast(msg, 'success');
    } else if (opsToRun.length > 0) {
      const msg = 'Không có thao tác AI nào khớp phần tử trên slide này.';
      setAskAiNotice({ kind: 'error', text: msg });
      onToast(msg, 'error');
    }
  };

  // Editor keyboard shortcuts
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const inInput = Boolean(
        target &&
          (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)
      );

      const inContentEditor = Boolean(
        target && typeof target.closest === 'function' && target.closest('[data-mp-content-editor]')
      );
      // Content-editor fields map Ctrl+Z/Y to the deck undo stack; other inputs
      // (search, notes, AI prompts, inline canvas fields) keep native editing.
      const allowDeckUndo = !inInput || inContentEditor;

      // Ctrl/Cmd+K → open & focus the inline Ask AI bar
      if ((e.ctrlKey || e.metaKey) && !e.altKey && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (layoutPickerMode || animPickerOpen || customAiMode !== null || aiRunRef.current) return;
        openAskAiBar();
        return;
      }

      if (e.key === 'Escape') {
        if (aiRunRef.current) {
          e.preventDefault();
          handleAiStop();
          return;
        }
        if (askAiOpen) {
          e.preventDefault();
          closeAskAiBar();
          askAiInputRef.current?.blur();
          return;
        }
        if (!inInput && (selectedElId || editingElId || quizEdit)) {
          setSelectedElId(null);
          setEditingElId(null);
          setQuizEdit(null);
          endContentEditSession();
        }
        return;
      }

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !e.shiftKey && allowDeckUndo) {
        e.preventDefault();
        if (!aiRunRef.current) handleUndo();
      } else if (
        ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'z') ||
        ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y')
      ) {
        if (allowDeckUndo) {
          e.preventDefault();
          if (!aiRunRef.current) handleRedo();
        }
      } else if (
        !inInput &&
        e.key.toLowerCase() === 'r' &&
        !e.ctrlKey &&
        !e.metaKey &&
        !e.altKey
      ) {
        e.preventDefault();
        if (selectedElId) setReplayNonce((n) => n + 1);
        else setSlidePreviewNonce((n) => n + 1);
      } else if (!inInput && selectedElId) {
        if (e.key === 'Delete' || e.key === 'Backspace') {
          e.preventDefault();
          deleteElement(selectedElId);
        } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'd') {
          e.preventDefault();
          duplicateElement(selectedElId);
        } else if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) {
          e.preventDefault();
          const step = e.shiftKey ? 10 : 1;
          const el = slide.elements.find((x) => x.id === selectedElId);
          if (!el) return;
          updateElement(selectedElId, {
            x: el.x + (e.key === 'ArrowRight' ? step : e.key === 'ArrowLeft' ? -step : 0),
            y: el.y + (e.key === 'ArrowDown' ? step : e.key === 'ArrowUp' ? -step : 0),
          });
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [
    selectedElId,
    slide,
    past,
    future,
    deck,
    askAiOpen,
    layoutPickerMode,
    animPickerOpen,
    customAiMode,
  ]);

  const isQuintsDemo = deck.id === 'demo-quints-themes';
  const slideTransitionClass =
    slide.transition === 'none'
      ? ''
      : slide.transition === 'slide'
      ? 'transition-slide-next'
      : slide.transition === 'push3d'
      ? 'transition-push3d-next'
      : slide.transition === 'morph'
      ? 'transition-zoom'
      : `transition-${slide.transition}`;
  const elementKindLabel = selectedEl
    ? ({
        text: 'Văn bản',
        shape: 'Hình khối',
        image: 'Hình ảnh',
        chart: 'Biểu đồ',
        timeline: 'Dòng thời gian',
        'interactive-map': 'Bản đồ tương tác',
        'interactive-compare': 'So sánh trước/sau',
        'interactive-quiz': 'Quiz lớp học',
        'custom-interactive': 'Tương tác AI',
      } as Record<string, string>)[selectedEl.type] || 'Phần tử'
    : '';

  return (
    <div className={`flex h-full flex-1 flex-col overflow-hidden transition-colors ${canvasBgCls}`}>
      {/* Top bar: deck title + file actions */}
      <header className={`flex h-[50px] shrink-0 items-center justify-between gap-3 border-b px-3.5 transition-colors ${topBarCls}`}>
        {/* Left: Back + Title */}
        <div className="flex min-w-0 items-center gap-2">
          <button
            onClick={onGoHome}
            className={`flex items-center gap-1 rounded-lg px-2 py-1.5 text-[12.5px] transition ${
              isLight ? 'text-[#5A574F] hover:bg-black/5 hover:text-[#141413]' : 'text-[#9e9990] hover:bg-white/5 hover:text-[#f3f1ec]'
            }`}
            title="Về trang chat MikuPoint"
          >
            <ChevronLeft className="h-4 w-4" />
            <span className="hidden sm:inline whitespace-nowrap">Chat</span>
          </button>
          <span className={`h-4 w-[1px] ${dividerCls}`} />
          <input
            value={deck.title}
            onChange={(e) => onSaveDeck({ ...deck, title: e.target.value, updatedAt: new Date().toISOString() })}
            className={`min-w-0 max-w-[300px] truncate rounded-md bg-transparent px-1.5 py-1 text-[13.5px] font-medium focus:outline-none ${
              isLight ? 'text-[#1F1E1D] hover:bg-black/5 focus:bg-black/5' : 'text-[#f3f1ec] hover:bg-white/5 focus:bg-white/10'
            }`}
          />
          <span
            className={`hidden items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-[10.5px] font-medium lg:inline-flex ${
              isLight ? 'bg-emerald-600/10 text-emerald-700' : 'bg-emerald-400/10 text-emerald-300'
            }`}
          >
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
            Đã lưu
          </span>
        </div>

        {/* Right: Undo/Redo + Import + Export + Present */}
        <div className="flex items-center gap-1.5">
          <button
            onClick={handleUndo}
            disabled={past.length === 0 || Boolean(aiRun)}
            className={`rounded-lg p-1.5 ${iconBtnCls}`}
            title="Hoàn tác (Ctrl+Z)"
          >
            <Undo2 className="h-4 w-4" />
          </button>
          <button
            onClick={handleRedo}
            disabled={future.length === 0 || Boolean(aiRun)}
            className={`rounded-lg p-1.5 ${iconBtnCls}`}
            title="Làm lại (Ctrl+Shift+Z)"
          >
            <Redo2 className="h-4 w-4" />
          </button>

          <span className={`mx-1 h-4 w-[1px] ${dividerCls}`} />

          <button
            onClick={onOpenImport}
            className={`inline-flex items-center gap-1.5 rounded-lg border bg-transparent px-2.5 py-1.5 text-[12.5px] transition ${
              isLight
                ? 'border-[#E2DDD2] text-[#3F3B35] hover:bg-black/5 hover:text-[#141413]'
                : 'border-white/10 text-[#c7c2b9] hover:bg-white/5 hover:text-[#f3f1ec]'
            }`}
            title="Nhập file JSON / HTML hoặc dán mã HTML"
          >
            <Upload className="h-3.5 w-3.5" />
            <span className="hidden md:inline">Nhập HTML</span>
          </button>
          <div className="relative">
            <button
              onClick={() => setExportMenuOpen((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-lg border bg-transparent px-2.5 py-1.5 text-[12.5px] transition ${
                isLight
                  ? 'border-[#E2DDD2] text-[#3F3B35] hover:bg-black/5 hover:text-[#141413]'
                  : 'border-white/10 text-[#c7c2b9] hover:bg-white/5 hover:text-[#f3f1ec]'
              }`}
            >
              <Download className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Xuất</span>
            </button>

            {exportMenuOpen && (
              <>
                <div className="fixed inset-0 z-30" onClick={() => setExportMenuOpen(false)} />
                <div className={`animate-ui-pop-in absolute right-0 top-full z-40 mt-2 w-[238px] overflow-hidden rounded-xl border p-1.5 ${popoverCls}`}>
                  <button
                    onClick={() => {
                      setExportMenuOpen(false);
                      downloadJsonDeck(deck);
                      onToast('Đã tải xuống file .json');
                    }}
                    className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-[12.5px] ${menuItemCls}`}
                  >
                    <FileJson className={`h-3.5 w-3.5 ${mutedCls}`} />
                    <span>Xuất JSON (.json)</span>
                  </button>
                  <button
                    onClick={handleExportHtml}
                    className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-[12.5px] ${menuItemCls}`}
                  >
                    <span className="flex items-center gap-2.5">
                      <FileCode2 className="h-3.5 w-3.5 text-[#D97757]" />
                      <span>Xuất HTML độc lập</span>
                    </span>
                    {!settings.isPro && <span className={`text-[10px] ${mutedCls}`}>WM</span>}
                  </button>
                  <button
                    onClick={handleExportPdf}
                    className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-[12.5px] ${menuItemCls}`}
                  >
                    <span className="flex items-center gap-2.5">
                      <Printer className="h-3.5 w-3.5 text-[#d97757]" />
                      <span>In / Lưu PDF</span>
                    </span>
                    {!settings.isPro && <span className={`text-[10px] ${mutedCls}`}>WM</span>}
                  </button>
                  {!settings.isPro && (
                    <button
                      onClick={() => {
                        setExportMenuOpen(false);
                        onRequirePro('clean-export');
                      }}
                      className={`mt-1 flex w-full items-center justify-between border-t px-2.5 pb-1.5 pt-2 text-[11px] font-medium text-[#d97757] hover:underline ${
                        isLight ? 'border-[#EAE5DB]' : 'border-white/10'
                      }`}
                    >
                      <span>Bỏ watermark với Pro ($2)</span>
                      <Lock className="h-3 w-3" />
                    </button>
                  )}
                </div>
              </>
            )}
          </div>

          <button
            onClick={() => onPresent(safeSlideIdx)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#D97757] px-3.5 py-1.5 text-[12.5px] font-semibold text-white shadow-sm transition hover:bg-[#c8664a] active:scale-[0.98]"
          >
            <Play className="h-3.5 w-3.5 fill-current" />
            <span className="whitespace-nowrap">Trình chiếu</span>
          </button>
        </div>
      </header>

      {/* Ribbon: PowerPoint-style quick actions with a Canva-AI flavour */}
      <div className={`flex h-[50px] shrink-0 items-center gap-0.5 overflow-x-auto border-b px-3 transition-colors ${ribbonCls}`}>
        {[
          { id: 'text', label: 'Văn bản', icon: Type },
          { id: 'shape', label: 'Hình khối', icon: Square },
          { id: 'image', label: 'Ảnh', icon: ImageIcon },
          { id: 'chart', label: 'Biểu đồ', icon: BarChart3 },
          { id: 'timeline', label: 'Dòng thời gian', icon: ListOrdered },
        ].map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => addElement(id as 'text' | 'shape' | 'image' | 'chart' | 'timeline')}
            className={ribbonBtnCls}
            title={`Chèn ${label.toLowerCase()} vào slide hiện tại`}
          >
            <Icon className="h-4 w-4" />
            <span className="whitespace-nowrap">{label}</span>
          </button>
        ))}
        <span className={`mx-1.5 h-7 w-px shrink-0 ${ribbonDividerCls}`} />
        {[
          { id: 'map', label: 'Bản đồ', icon: MapIcon },
          { id: 'compare', label: 'So sánh', icon: SlidersHorizontal },
          { id: 'quiz', label: 'Quiz', icon: HelpCircle },
        ].map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => addElement(id as 'map' | 'compare' | 'quiz')}
            className={`relative ${ribbonBtnCls}`}
            title={settings.isPro ? `Chèn ${label.toLowerCase()} tương tác` : `${label} tương tác thuộc gói Pro ($2)`}
          >
            <Icon className="h-4 w-4 text-[#d97757]" />
            <span className="whitespace-nowrap">{label}</span>
            {!settings.isPro && <Lock className="absolute right-1 top-0.5 h-2.5 w-2.5 text-[#d97757]" />}
          </button>
        ))}
        <button
          onClick={() => setCustomAiMode('create')}
          className={`${ribbonBtnCls} ${
            isLight
              ? 'bg-[#d97757]/10 text-[#9a4a2c] hover:bg-[#d97757]/18'
              : 'bg-[#d97757]/15 text-[#f4c2ad] hover:bg-[#d97757]/25'
          }`}
          title="Tạo khối tương tác HTML/CSS/JS tự chứa bằng AI"
        >
          <Wand2 className="h-4 w-4 text-[#d97757]" />
          <span className="whitespace-nowrap">Tương tác AI</span>
        </button>
        <span className={`mx-1.5 h-7 w-px shrink-0 ${ribbonDividerCls}`} />
        <button
          onClick={() => openAnimPicker('entrance')}
          className={`${ribbonBtnCls} ${
            isLight
              ? 'bg-[#d97757]/10 text-[#9a4a2c] hover:bg-[#d97757]/15'
              : 'bg-[#d97757]/15 text-[#f4c2ad] hover:bg-[#d97757]/25'
          }`}
          title="Mở thư viện hiệu ứng xuất hiện & chuyển cảnh"
        >
          <Sparkles className="h-4 w-4 text-[#d97757]" />
          <span className="whitespace-nowrap">Hiệu ứng</span>
        </button>
        <button
          onClick={() => {
            setLayoutPickerMode('new');
          }}
          className={ribbonBtnCls}
          title="Thêm slide mới từ thư viện bố cục"
        >
          <LayoutTemplate className="h-4 w-4" />
          <span className="whitespace-nowrap">Bố cục</span>
        </button>
        <button
          onClick={() => duplicateSlide(safeSlideIdx)}
          className={ribbonBtnCls}
          title="Nhân bản slide hiện tại"
        >
          <Copy className="h-4 w-4" />
          <span className="whitespace-nowrap">Nhân bản</span>
        </button>
        <button
          onClick={() => deleteSlide(safeSlideIdx)}
          className={ribbonBtnCls}
          title="Xóa slide hiện tại"
        >
          <Trash2 className="h-4 w-4" />
          <span className="whitespace-nowrap">Xóa trang</span>
        </button>
        <span className={`mx-1.5 h-7 w-px shrink-0 ${ribbonDividerCls}`} />
        <button
          onClick={() => onPresent(safeSlideIdx)}
          className={ribbonBtnCls}
          title="Xem thử trình chiếu từ slide hiện tại"
        >
          <Play className="h-4 w-4" />
          <span className="whitespace-nowrap">Xem thử</span>
        </button>
        <span className={`mx-1.5 h-7 w-px shrink-0 ${ribbonDividerCls}`} />
        <button
          onClick={onGoHome}
          className={`flex h-[40px] shrink-0 items-center gap-1.5 rounded-lg border px-3 text-[11.5px] font-semibold transition active:scale-[0.98] ${
            isLight
              ? 'border-[#D97757]/35 bg-[#D97757]/10 text-[#9a3f22] hover:bg-[#D97757]/18'
              : 'border-[#D97757]/40 bg-[#D97757]/15 text-[#f4c2ad] hover:bg-[#D97757]/25'
          }`}
          title="Mở chat AI để tạo bài thuyết trình mới hoặc viết lại nội dung"
        >
          <Sparkles className="h-3.5 w-3.5 text-[#d97757]" />
          <span className="whitespace-nowrap">Hỏi AI tạo bài</span>
        </button>
      </div>

      {/* Main Editor Body */}
      <div className="flex min-h-0 flex-1 overflow-hidden">
        {/* Left Thumbnail Strip */}
        <div className={`flex h-full w-[176px] shrink-0 flex-col border-r transition-colors ${stripCls}`}>
          <div className="flex items-center justify-between gap-2 px-3 py-2.5">
            <span className={`whitespace-nowrap text-[10.5px] font-semibold uppercase tracking-wider ${mutedCls}`}>
              Slides ({deck.slides.length})
            </span>
            <div className="flex shrink-0 items-center gap-0.5">
              <button
                onClick={toggleSelectAllSlides}
                className={`flex h-6 w-6 items-center justify-center rounded-md transition ${
                  allSlidesSelected
                    ? 'bg-[#d97757]/20 text-[#d97757]'
                    : isLight
                    ? 'text-[#6B6860] hover:bg-black/5 hover:text-[#141413]'
                    : 'text-[#a8a39b] hover:bg-white/10 hover:text-[#FAF9F5]'
                }`}
                title={allSlidesSelected ? 'Bỏ chọn tất cả slide' : 'Chọn tất cả slide'}
                aria-label={allSlidesSelected ? 'Bỏ chọn tất cả slide' : 'Chọn tất cả slide'}
              >
                <CheckCheck className="h-3.5 w-3.5" />
              </button>
              <button
                onClick={() => setLayoutPickerMode('new')}
                className={`rounded-md p-1 ${iconBtnCls}`}
                title="Thêm slide mới (chọn bố cục)"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {selectedSlideIds.length > 0 && (
            <div
              className={`mx-2.5 mb-2 flex items-center justify-between gap-1 rounded-lg border px-2 py-1.5 ${
                isLight ? 'border-[#d97757]/40 bg-[#d97757]/10' : 'border-[#d97757]/40 bg-[#d97757]/15'
              }`}
            >
              <span className="text-[10.5px] font-semibold text-[#d97757]">
                {selectedSlideIds.length} đã chọn
              </span>
              <div className="flex items-center gap-0.5">
                <button
                  onClick={duplicateSelectedSlides}
                  className={`rounded p-1 ${iconBtnCls}`}
                  title="Nhân bản các slide đã chọn"
                >
                  <Copy className="h-3.5 w-3.5" />
                </button>
                <button
                  onClick={deleteSelectedSlides}
                  className="rounded p-1 text-rose-300 hover:bg-rose-500/25"
                  title="Xóa các slide đã chọn"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
                <button
                  onClick={() => setSelectedSlideIds([])}
                  className={`rounded px-1.5 py-1 text-[10px] font-medium ${mutedCls} hover:underline`}
                  title="Bỏ chọn"
                >
                  Bỏ chọn
                </button>
              </div>
            </div>
          )}

          <div className="flex-1 space-y-2 overflow-y-auto px-2.5 pb-4">
            {deck.slides.map((s, idx) => {
              const active = idx === safeSlideIdx;
              const checked = selectedSlideIds.includes(s.id);
              return (
                <div
                  key={s.id}
                  draggable
                  onDragStart={() => setDragSlideIdx(idx)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => {
                    if (dragSlideIdx !== null) moveSlide(dragSlideIdx, idx);
                    setDragSlideIdx(null);
                  }}
                  className={`group relative rounded-xl border p-1 transition ${
                    active
                      ? 'border-[#d97757] bg-[#d97757]/10'
                      : checked
                      ? 'border-[#d97757]/60 bg-[#d97757]/5'
                      : isLight
                      ? 'border-[#E5E2D9] bg-[#FFFDF8] hover:border-[#CFC8BA]'
                      : 'border-white/10 bg-[#171715] hover:border-white/20'
                  }`}
                >
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleSlideSelected(s.id);
                    }}
                    className={`absolute left-1.5 top-1.5 z-10 flex h-4 w-4 items-center justify-center rounded border transition ${
                      checked
                        ? 'border-[#d97757] bg-[#d97757] text-white'
                        : 'border-white/40 bg-black/40 text-transparent opacity-0 group-hover:opacity-100'
                    }`}
                    title={checked ? 'Bỏ chọn slide' : 'Chọn slide'}
                  >
                    <svg viewBox="0 0 12 12" className="h-2.5 w-2.5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M2 6.5 4.6 9 10 3.5" />
                    </svg>
                  </button>
                  <button
                    onClick={() => {
                      setActiveSlideIdx(idx);
                      setSelectedElId(null);
                      setEditingElId(null);
                    }}
                    className="block w-full text-left"
                  >
                    <div
                      className="relative aspect-video w-full overflow-hidden rounded-[7px]"
                      style={{ backgroundColor: s.background || theme.bg }}
                    >
                      <div
                        className="pointer-events-none origin-top-left"
                        style={{
                          width: STAGE_WIDTH,
                          height: STAGE_HEIGHT,
                          transform: 'scale(0.116)',
                        }}
                      >
                        {s.elements.map((el) => (
                          <div
                            key={el.id}
                            style={{
                              position: 'absolute',
                              left: el.x,
                              top: el.y,
                              width: el.w,
                              height: el.h,
                              opacity: el.opacity ?? 1,
                            }}
                          >
                            <SlideElementView element={el} theme={theme} />
                          </div>
                        ))}
                      </div>
                    </div>
                    <div className="mt-1 flex items-center justify-between px-1">
                      <span className={`truncate text-[10.5px] font-medium ${isLight ? 'text-[#4A463F]' : 'text-[#b8b3aa]'}`}>
                        {idx + 1}. {s.title}
                      </span>
                      {s.transition === 'morph' && (
                        <span
                          className={`ml-1 shrink-0 rounded px-1 text-[8.5px] font-semibold uppercase ${
                            isLight ? 'bg-[#d97757]/15 text-[#b4532a]' : 'bg-[#d97757]/20 text-[#eab19c]'
                          }`}
                        >
                          M
                        </span>
                      )}
                    </div>
                  </button>

                  {/* Hover actions */}
                  <div className="absolute right-2 top-2 hidden items-center gap-0.5 rounded-md bg-black/75 p-0.5 backdrop-blur-sm group-hover:flex">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        moveSlide(idx, idx - 1);
                      }}
                      className="rounded p-0.5 text-white/80 hover:bg-white/15"
                      title="Lên"
                    >
                      <ChevronUp className="h-3 w-3" />
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        moveSlide(idx, idx + 1);
                      }}
                      className="rounded p-0.5 text-white/80 hover:bg-white/15"
                      title="Xuống"
                    >
                      <ChevronDown className="h-3 w-3" />
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        duplicateSlide(idx);
                      }}
                      className="rounded p-0.5 text-white/80 hover:bg-white/15"
                      title="Nhân bản slide"
                    >
                      <Copy className="h-3 w-3" />
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        deleteSlide(idx);
                      }}
                      className="rounded p-0.5 text-rose-300 hover:bg-rose-500/25"
                      title="Xóa slide"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Center Canvas Viewport */}
        <div
          ref={canvasAreaRef}
          onPointerDown={() => {
            setSelectedElId(null);
            setEditingElId(null);
            setQuizEdit(null);
            endContentEditSession();
          }}
          className={`relative flex flex-1 flex-col items-center justify-center overflow-hidden pt-[64px] transition-colors ${canvasBgCls}`}
        >
          {/* Inline Ask AI bar — edit selected element or the whole slide via structured AI ops */}
          {askAiOpen && (
            <div
              onPointerDown={(e) => e.stopPropagation()}
              className={`animate-ui-pop-in absolute left-1/2 top-[62px] z-40 w-[min(720px,calc(100%-20px))] -translate-x-1/2 rounded-2xl border p-2.5 backdrop-blur-xl ${
                isLight
                  ? 'border-[#E5E2D9] bg-[#FFFDF8]/95 text-[#141413] shadow-[0_18px_50px_rgba(60,40,20,0.2)]'
                  : 'border-[#3B3935] bg-[#262624]/95 text-[#FAF9F5] shadow-[0_18px_50px_rgba(0,0,0,0.55)]'
              }`}
            >
              <div className="flex items-center justify-between gap-2 px-0.5 pb-2">
                <div className="flex min-w-0 items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 text-[12px] font-semibold">
                    <Sparkles className="h-3.5 w-3.5 text-[#d97757]" />
                    Ask AI
                  </span>
                  <span
                    className={`truncate rounded-full px-2 py-0.5 text-[10.5px] font-medium ${
                      selectedEl
                        ? isLight
                          ? 'bg-[#D97757]/10 text-[#8A4025]'
                          : 'bg-[#D97757]/15 text-[#F4C2AD]'
                        : isLight
                        ? 'bg-black/[0.055] text-[#5A574F]'
                        : 'bg-white/[0.08] text-[#D6D2C9]'
                    }`}
                    title={
                      selectedEl
                        ? 'Ngữ cảnh gửi AI: JSON phần tử đang chọn + biến CSS theme + chủ đề deck'
                        : 'Ngữ cảnh gửi AI: JSON toàn bộ slide hiện tại + biến CSS theme + chủ đề deck'
                    }
                  >
                    {selectedEl
                      ? `Phần tử · ${elementKindLabel}`
                      : `Toàn slide · ${slide.elements.length} phần tử`}
                  </span>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  {!hasDirectAI && (
                    <button
                      type="button"
                      onClick={onOpenApiKey}
                      className={`rounded-full border px-2 py-0.5 text-[10.5px] font-semibold transition ${
                        isLight
                          ? 'border-[#D97757]/40 bg-[#D97757]/10 text-[#8A4025] hover:bg-[#D97757]/15'
                          : 'border-[#D97757]/40 bg-[#D97757]/15 text-[#F4C2AD] hover:bg-[#D97757]/25'
                      }`}
                      title="Thêm API Key để Miku AI tự thực hiện thao tác và chạy cursor"
                    >
                      Copy prompt · Thêm API Key
                    </button>
                  )}
                  <span
                    className={`hidden rounded border px-1.5 py-0.5 font-mono text-[9.5px] leading-none sm:inline ${
                      isLight
                        ? 'border-[#E5E2D9] bg-black/[0.03] text-[#6B6860]'
                        : 'border-white/10 bg-white/[0.05] text-[#A6A198]'
                    }`}
                  >
                    ⌘K
                  </span>
                  <button
                    type="button"
                    onClick={closeAskAiBar}
                    disabled={Boolean(aiRun)}
                    className={`rounded-lg p-1 transition disabled:opacity-40 ${
                      isLight
                        ? 'text-[#6B6860] hover:bg-black/5 hover:text-[#141413]'
                        : 'text-[#A6A198] hover:bg-white/10 hover:text-[#FAF9F5]'
                    }`}
                    title="Đóng Ask AI (Esc)"
                    aria-label="Đóng Ask AI"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleAskAiSubmit();
                }}
                className={`flex items-center gap-1.5 rounded-xl border p-1.5 transition focus-within:border-[#d97757]/65 ${
                  isLight
                    ? 'border-[#E5E2D9] bg-white'
                    : 'border-[#3B3935] bg-[#1F1E1D]'
                }`}
              >
                <Sparkles className="ml-1 h-3.5 w-3.5 shrink-0 text-[#d97757]" />
                <input
                  ref={askAiInputRef}
                  value={askAiPrompt}
                  onChange={(e) => {
                    setAskAiPrompt(e.target.value);
                    if (askAiNotice?.kind === 'error') setAskAiNotice(null);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Escape') {
                      e.preventDefault();
                      e.stopPropagation();
                      closeAskAiBar();
                    }
                  }}
                  disabled={askAiBusy || Boolean(aiRun)}
                  placeholder={
                    selectedEl
                      ? `Yêu cầu AI sửa “${(selectedEl.text || elementKindLabel).slice(0, 34)}”…`
                      : 'Yêu cầu AI sửa slide này (VD: làm chữ punchier, sửa bố cục…)…'
                  }
                  className="min-w-0 flex-1 bg-transparent px-1 py-1.5 text-[12.5px] focus:outline-none disabled:opacity-55"
                />
                <button
                  type="submit"
                  disabled={!askAiPrompt.trim() || askAiBusy || Boolean(aiRun)}
                  className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#d97757] text-white transition hover:bg-[#c8664a] active:scale-95 disabled:cursor-not-allowed disabled:opacity-40"
                  title={hasDirectAI ? 'Chạy Ask AI (Enter)' : 'Copy Prompt cho AI'}
                >
                  {askAiBusy ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Send className="h-3.5 w-3.5" />
                  )}
                </button>
              </form>

              <div className="mt-2 flex flex-wrap items-center gap-1.5 px-0.5">
                {ASK_AI_CHIPS.map((chip) => (
                  <button
                    key={chip.label}
                    type="button"
                    disabled={askAiBusy || Boolean(aiRun)}
                    onClick={() => handleAskAiSubmit(chip.instruction)}
                    className={`rounded-full border px-2.5 py-1 text-[11px] font-medium transition active:scale-95 disabled:cursor-not-allowed disabled:opacity-45 ${
                      isLight
                        ? 'border-[#E5E2D9] bg-[#FAF9F5] text-[#4A463F] hover:border-[#D97757]/50 hover:bg-[#D97757]/10 hover:text-[#8A4025]'
                        : 'border-[#3B3935] bg-[#1F1E1D] text-[#D6D2C9] hover:border-[#D97757]/50 hover:bg-[#D97757]/15 hover:text-[#F4C2AD]'
                    }`}
                    title={chip.instruction}
                  >
                    {chip.label}
                  </button>
                ))}
                <span className={`ml-auto hidden items-center gap-1 text-[10px] md:flex ${mutedCls}`}>
                  {aiRun
                    ? `${aiRun.index}/${aiRun.total} · ${aiRun.label}`
                    : selectedEl
                    ? 'Ngữ cảnh: phần tử đang chọn + theme'
                    : 'Ngữ cảnh: toàn slide + theme'}
                </span>
              </div>

              {askAiNotice && (
                <div
                  className={`mt-2 flex items-start gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] leading-snug ${
                    askAiNotice.kind === 'error'
                      ? isLight
                        ? 'border-rose-300/70 bg-rose-50 text-rose-700'
                        : 'border-rose-400/30 bg-rose-500/10 text-rose-200'
                      : askAiNotice.kind === 'success'
                      ? isLight
                        ? 'border-emerald-300/70 bg-emerald-50 text-emerald-800'
                        : 'border-emerald-400/30 bg-emerald-500/10 text-emerald-200'
                      : isLight
                      ? 'border-[#D97757]/25 bg-[#D97757]/[0.07] text-[#7A3E25]'
                      : 'border-[#D97757]/30 bg-[#D97757]/10 text-[#F4C2AD]'
                  }`}
                >
                  {askAiNotice.kind === 'error' ? (
                    <X className="mt-0.5 h-3 w-3 shrink-0" />
                  ) : askAiNotice.kind === 'success' ? (
                    <Check className="mt-0.5 h-3 w-3 shrink-0" />
                  ) : (
                    <Sparkles className="mt-0.5 h-3 w-3 shrink-0" />
                  )}
                  <span>{askAiNotice.text}</span>
                </div>
              )}
            </div>
          )}

          {/* Floating Quick Animation Dock — one click to change & replay entrance / transition */}
          <div
            onPointerDown={(e) => e.stopPropagation()}
            className={`absolute left-1/2 top-3 z-30 flex max-w-[calc(100%-24px)] -translate-x-1/2 items-center gap-1 rounded-2xl border px-2 py-1.5 shadow-[0_12px_34px_rgba(0,0,0,0.14)] backdrop-blur-md ${
              isLight
                ? 'border-[#E5E2D9] bg-[#FFFDF8]/95 text-[#141413]'
                : 'border-[#33322F] bg-[#262624]/95 text-[#FAF9F5]'
            }`}
          >
            <span
              className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-2 py-1 text-[11px] font-semibold ${
                isLight ? 'text-[#9a4a2c]' : 'text-[#f0a887]'
              }`}
              title={selectedEl ? 'Hiệu ứng xuất hiện của phần tử đang chọn' : 'Chuyển cảnh của slide hiện tại'}
            >
              <Sparkles className="h-3.5 w-3.5 text-[#d97757]" />
              <span className="hidden sm:inline">{selectedEl ? 'Hiệu ứng' : 'Chuyển cảnh'}</span>
            </span>

            <div className="no-scrollbar flex min-w-0 items-center gap-1 overflow-x-auto">
              {selectedEl
                ? QUICK_ENTRANCE_PRESETS.map((preset) => {
                    const active = (selectedEl.entrance || 'none') === preset.id;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => quickSetEntrance(preset.id)}
                        className={`shrink-0 whitespace-nowrap rounded-full border px-2.5 py-1 text-[11px] font-medium transition active:scale-95 ${
                          active
                            ? 'border-[#d97757] bg-[#d97757] text-white shadow-sm'
                            : isLight
                            ? 'border-transparent bg-black/[0.035] text-[#4A463F] hover:border-[#D9D3C7] hover:bg-white'
                            : 'border-transparent bg-white/[0.05] text-[#D6D2C9] hover:border-white/15 hover:bg-white/[0.09]'
                        }`}
                        title={`Đổi hiệu ứng xuất hiện sang ${preset.label}`}
                      >
                        {preset.label}
                      </button>
                    );
                  })
                : QUICK_TRANSITION_PRESETS.map((preset) => {
                    const active = (slide.transition || 'fade') === preset.id;
                    const locked = transitionIsPro(preset.id) && !settings.isPro;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => quickSetTransition(preset.id)}
                        className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border px-2.5 py-1 text-[11px] font-medium transition active:scale-95 ${
                          active
                            ? 'border-[#d97757] bg-[#d97757] text-white shadow-sm'
                            : isLight
                            ? 'border-transparent bg-black/[0.035] text-[#4A463F] hover:border-[#D9D3C7] hover:bg-white'
                            : 'border-transparent bg-white/[0.05] text-[#D6D2C9] hover:border-white/15 hover:bg-white/[0.09]'
                        }`}
                        title={`Đổi chuyển cảnh sang ${preset.label}${locked ? ' (Pro)' : ''}`}
                      >
                        {preset.label}
                        {locked && <Lock className="h-2.5 w-2.5 opacity-75" />}
                      </button>
                    );
                  })}
            </div>

            <span className={`mx-0.5 h-5 w-px shrink-0 ${ribbonDividerCls}`} />

            <button
              type="button"
              onClick={previewSlideSequence}
              className={`inline-flex h-7 shrink-0 items-center gap-1 whitespace-nowrap rounded-lg px-2 text-[11px] font-medium transition active:scale-95 ${
                isLight
                  ? 'text-[#5A574F] hover:bg-black/[0.06] hover:text-[#141413]'
                  : 'text-[#C9C4BC] hover:bg-white/[0.08] hover:text-white'
              }`}
              title="Phát lại chuỗi xuất hiện của mọi phần tử trên slide này"
            >
              <Play className="h-3 w-3 fill-current" />
              <span className="hidden md:inline">Preview Slide</span>
            </button>
            <button
              type="button"
              onClick={() => void refetchSlideImages()}
              disabled={refetchImagesBusy}
              className={`inline-flex h-7 shrink-0 items-center gap-1 whitespace-nowrap rounded-lg px-2 text-[11px] font-medium transition active:scale-95 disabled:opacity-50 ${
                isLight
                  ? 'text-[#5A574F] hover:bg-black/[0.06] hover:text-[#141413]'
                  : 'text-[#C9C4BC] hover:bg-white/[0.08] hover:text-white'
              }`}
              title="Tìm lại ảnh khớp chủ đề cho mọi ảnh trong slide này"
            >
              {refetchImagesBusy ? (
                <Loader2 className="h-3 w-3 animate-spin" />
              ) : (
                <ImageIcon className="h-3 w-3" />
              )}
              <span className="hidden md:inline">Tìm lại ảnh</span>
            </button>
            <button
              type="button"
              onClick={selectedEl ? replaySelectedElement : replaySlideTransition}
              className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg transition active:scale-95 ${
                isLight ? 'text-[#5A574F] hover:bg-black/[0.06] hover:text-[#141413]' : 'text-[#C9C4BC] hover:bg-white/[0.08] hover:text-white'
              }`}
              title={selectedEl ? 'Chạy lại hiệu ứng (phím R)' : 'Xem lại chuyển cảnh (phím R)'}
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => openAnimPicker(selectedEl ? 'entrance' : 'transition')}
              className={`inline-flex h-7 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-2 text-[11px] font-semibold transition active:scale-95 ${
                isLight
                  ? 'text-[#9a4a2c] hover:bg-[#d97757]/10'
                  : 'text-[#f0a887] hover:bg-[#d97757]/15'
              }`}
              title="Mở thư viện đầy đủ hiệu ứng & chuyển cảnh"
            >
              <SlidersHorizontal className="h-3 w-3" />
              Tất cả
            </button>
          </div>

          {/* Quick interactive Quintuplets theme switcher bar on demo showcase */}
          {isQuintsDemo && (
            <div
              onPointerDown={(e) => e.stopPropagation()}
              className={`mb-3 flex flex-wrap items-center justify-center gap-1.5 rounded-full border px-2.5 py-1.5 shadow-lg backdrop-blur-md ${
                isLight ? 'border-[#E5E2D9] bg-[#FFFDF8]/95' : 'border-[#3B3A37] bg-[#1F1E1D]/90'
              }`}
            >
              <span className={`px-2 text-[11px] font-medium ${mutedCls}`}>5 Nàng Dâu:</span>
              {QUINT_THEMES.map((qt, i) => {
                const active = activeSlideIdx === i;
                return (
                  <button
                    key={qt.id}
                    onClick={() => {
                      setActiveSlideIdx(i);
                      setSelectedElId(null);
                    }}
                    className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11.5px] font-medium transition ${
                      active ? '' : isLight ? 'text-[#4A463F] hover:bg-black/5' : 'text-[#c9c4bc] hover:bg-white/10'
                    }`}
                    style={active ? { backgroundColor: qt.accent, color: qt.accentText } : undefined}
                  >
                    <QuintMotif motif={qt.motif} color={active ? qt.accentText : qt.accent} size={13} />
                    <span>{qt.name}</span>
                  </button>
                );
              })}
            </div>
          )}

          {/* 16:9 Scaled Stage */}
          <div
            style={{
              width: STAGE_WIDTH * effectiveScale,
              height: STAGE_HEIGHT * effectiveScale,
              position: 'relative',
            }}
          >
            <div
              ref={stageRef}
              className="relative origin-top-left overflow-hidden rounded-lg shadow-[0_24px_70px_rgba(0,0,0,0.45)] ring-1 ring-black/15"
              style={{
                width: STAGE_WIDTH,
                height: STAGE_HEIGHT,
                transform: `scale(${effectiveScale})`,
                backgroundColor: slide.background || theme.bg,
              }}
            >
              {/* Slide transition preview wrapper (remounts to replay on slide change / quick transition) */}
              <div
                key={`${slide.id}-${slidePreviewNonce}`}
                className={`absolute inset-0 ${slideTransitionClass}`}
                style={{
                  animationDuration:
                    slide.transition !== 'none' ? `${slide.transitionDuration ?? 680}ms` : undefined,
                }}
              >
              {/* Smart snap guide lines */}
              {snapGuides.vx !== null && (
                <div
                  className="pointer-events-none absolute inset-y-0 z-50 w-[1.5px] bg-[#d97757]"
                  style={{ left: snapGuides.vx }}
                />
              )}
              {snapGuides.hy !== null && (
                <div
                  className="pointer-events-none absolute inset-x-0 z-50 h-[1.5px] bg-[#d97757]"
                  style={{ top: snapGuides.hy }}
                />
              )}

              {/* Elements */}
              {slide.elements.map((el) => {
                const isSel = el.id === selectedElId;
                const isEdit = el.id === editingElId;
                const quizEditTarget =
                  isEdit && el.type === 'interactive-quiz' && quizEdit && quizEdit.elId === el.id
                    ? { field: quizEdit.field, optionId: quizEdit.optionId }
                    : null;
                const ghost = aiGhost?.elId === el.id ? aiGhost : null;
                const isRevealing = aiReveal?.elId === el.id;
                const replayClass =
                  isSel && replayNonce > 0 && el.entrance && el.entrance !== 'none'
                    ? `el-enter-${el.entrance}`
                    : '';
                const seqClass =
                  previewSlideNonce > 0 && el.entrance && el.entrance !== 'none'
                    ? `el-enter-${el.entrance}`
                    : '';
                const emphasisClass =
                  el.emphasis && el.emphasis !== 'none' ? `el-emphasis-${el.emphasis}` : '';
                return (
                  <div
                    key={
                      (isSel && replayNonce > 0 ? `${el.id}-${replayNonce}` : el.id) +
                      (previewSlideNonce > 0 ? `-seq${previewSlideNonce}` : '')
                    }
                    data-ai-el-id={el.id}
                    className={`${replayClass || seqClass} ${emphasisClass}`.trim()}
                    onPointerDown={(e) => beginDrag(e, el, 'move')}
                    onDoubleClick={(e) => {
                      e.stopPropagation();
                      if (el.type === 'text') {
                        setSelectedElId(el.id);
                        setEditingElId(el.id);
                      }
                    }}
                    style={{
                      position: 'absolute',
                      left: ghost ? ghost.x : el.x,
                      top: ghost ? ghost.y : el.y,
                      width: ghost ? ghost.w : el.w,
                      height: ghost ? ghost.h : el.h,
                      opacity: el.opacity ?? 1,
                      transform: el.rotation ? `rotate(${el.rotation}deg)` : undefined,
                      cursor: isEdit ? (el.type === 'interactive-quiz' ? 'default' : 'text') : 'move',
                      zIndex: ghost ? 20 : undefined,
                      animationDelay:
                        seqClass && el.entranceDelay ? `${el.entranceDelay}ms` : undefined,
                      animationDuration:
                        seqClass && el.entranceDuration ? `${el.entranceDuration}ms` : undefined,
                    }}
                  >
                    <div
                      className="h-full w-full"
                      style={{ visibility: isRevealing ? 'hidden' : undefined }}
                    >
                      <SlideElementView
                        element={el}
                        theme={theme}
                        interactive={(el.type.startsWith('interactive-') || el.type === 'custom-interactive') && isSel}
                        isEditing={isEdit}
                        onTextChange={(txt) => updateElement(el.id, { text: txt }, false)}
                        onBlurText={() => setEditingElId(null)}
                        quizEditTarget={quizEditTarget}
                        onQuizDataChange={(nextQuiz, groupKey) =>
                          updateElementContent(el.id, { quizData: nextQuiz }, groupKey)
                        }
                        onQuizEditEnd={endQuizInlineEdit}
                        onQuizRequestEdit={(field, optionId) => startQuizInlineEdit(el.id, field, optionId)}
                        quizQuestionIndex={quizQuestionIdx}
                        onQuizQuestionIndexChange={setQuizQuestionIdx}
                      />
                    </div>

                    {/* Selection outline & 8-point resize handles */}
                    {isSel && (
                      <div className="pointer-events-none absolute inset-0 rounded-[2px] ring-2 ring-[#d97757]">
                        {!isEdit &&
                          HANDLES.map((h) => (
                            <div
                              key={h.dir}
                              onPointerDown={(e) => beginDrag(e, el, 'resize', h.dir)}
                              className="pointer-events-auto absolute h-2.5 w-2.5 rounded-full border-2 border-[#d97757] bg-white shadow"
                              style={{ ...h.style, cursor: h.cursor }}
                            />
                          ))}

                        {/* Floating contextual AI edit button & popover for selected text element */}
                        {!isEdit && el.type === 'text' && (
                          <div
                            className="pointer-events-auto absolute left-0 -top-2 z-50 origin-bottom-left"
                            style={{
                              transform: `translateY(-100%) scale(${1 / Math.max(0.25, effectiveScale)})`,
                            }}
                            onPointerDown={(e) => e.stopPropagation()}
                          >
                            <button
                              type="button"
                              onClick={() => setElAiOpen((v) => !v)}
                              className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-1 text-[11.5px] font-semibold shadow-lg backdrop-blur-md transition active:scale-95 ${
                                elAiOpen
                                  ? 'border-[#d97757] bg-[#d97757] text-white'
                                  : isLight
                                  ? 'border-[#E5E2D9] bg-[#FFFDF8]/95 text-[#8A4025] hover:border-[#d97757]/60'
                                  : 'border-[#3D3B37] bg-[#262624]/95 text-[#F4C2AD] hover:border-[#d97757]/60'
                              }`}
                              title="Chỉnh sửa nhanh phần tử này bằng AI"
                            >
                              <Sparkles className="h-3 w-3" />
                              <span>Sửa bằng AI</span>
                            </button>

                            {elAiOpen && (
                              <div
                                className={`animate-ui-pop-in mt-1.5 w-[270px] rounded-2xl border p-2.5 shadow-2xl ${popoverCls}`}
                              >
                                <div className="mb-2 flex flex-wrap gap-1.5">
                                  {['Ngắn hơn', 'Hay hơn', 'Đổi thành 3 ý'].map((label) => (
                                    <button
                                      key={label}
                                      type="button"
                                      disabled={elAiBusy}
                                      onClick={() => handleElementAI(label)}
                                      className={`rounded-full border px-2.5 py-1 text-[11px] font-medium transition disabled:opacity-50 ${
                                        isLight
                                          ? 'border-[#E5E2D9] bg-[#FAF9F5] text-[#3F3C36] hover:border-[#d97757]/50 hover:bg-[#d97757]/10 hover:text-[#8A4025]'
                                          : 'border-[#3B3A37] bg-[#1F1E1D] text-[#D6D2C9] hover:border-[#d97757]/50 hover:bg-[#d97757]/15 hover:text-[#F4C2AD]'
                                      }`}
                                    >
                                      {label}
                                    </button>
                                  ))}
                                </div>
                                <form
                                  onSubmit={(e) => {
                                    e.preventDefault();
                                    handleElementAI(elAiPrompt);
                                  }}
                                  className={`flex items-center gap-1 rounded-xl border p-1 ${
                                    isLight
                                      ? 'border-[#E5E2D9] bg-[#FAF9F5]'
                                      : 'border-[#3B3A37] bg-[#1F1E1D]'
                                  }`}
                                >
                                  <input
                                    autoFocus
                                    value={elAiPrompt}
                                    onChange={(e) => setElAiPrompt(e.target.value)}
                                    disabled={elAiBusy}
                                    placeholder="Yêu cầu chỉnh sửa..."
                                    className="min-w-0 flex-1 bg-transparent px-2 py-1 text-[11.5px] focus:outline-none disabled:opacity-50"
                                  />
                                  <button
                                    type="submit"
                                    disabled={!elAiPrompt.trim() || elAiBusy}
                                    className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-[#d97757] text-white transition hover:bg-[#c8664a] disabled:opacity-40"
                                    title={hasDirectAI ? 'Áp dụng AI' : 'Copy Prompt'}
                                  >
                                    {elAiBusy ? (
                                      <Loader2 className="h-3 w-3 animate-spin" />
                                    ) : (
                                      <Send className="h-3 w-3" />
                                    )}
                                  </button>
                                </form>
                                {!hasDirectAI && (
                                  <div className={`mt-1.5 flex items-center justify-between px-1 text-[10px] ${mutedCls}`}>
                                    <span>Chế độ Copy Prompt</span>
                                    <button
                                      type="button"
                                      onClick={onOpenApiKey}
                                      className="font-semibold text-[#d97757] hover:underline"
                                    >
                                      Cài API Key
                                    </button>
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
              </div>
            </div>
          </div>

          {/* Canvas floating Ask AI trigger / Stop (while Miku AI runs) */}
          {aiRun ? (
            <button
              type="button"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={handleAiStop}
              disabled={aiRun.skipping}
              className={`absolute bottom-3 left-3 z-50 inline-flex items-center gap-1.5 rounded-full border px-3 py-2 text-[12px] font-semibold shadow-[0_10px_30px_rgba(0,0,0,0.25)] backdrop-blur-md transition active:scale-95 disabled:cursor-wait disabled:opacity-80 ${
                isLight
                  ? 'border-rose-400/60 bg-white/95 text-rose-600 hover:bg-rose-50'
                  : 'border-rose-400/40 bg-[#262624]/95 text-rose-300 hover:bg-rose-500/20'
              }`}
              title="Stop: dừng animation & hoàn tất ngay (Esc)"
            >
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-rose-500 opacity-70" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-rose-500" />
              </span>
              <Square className="h-3 w-3 fill-current" />
              <span>Stop</span>
              <span className={`font-mono text-[10.5px] ${mutedCls}`}>
                {aiRun.index}/{aiRun.total}
              </span>
            </button>
          ) : (
            <button
              type="button"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={openAskAiBar}
              className={`absolute bottom-3 left-3 z-30 inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11.5px] font-semibold shadow-[0_10px_26px_rgba(0,0,0,0.18)] backdrop-blur-md transition active:scale-95 ${
                askAiOpen
                  ? 'border-[#d97757] bg-[#d97757] text-white shadow-[0_0_24px_rgba(217,119,87,0.45)]'
                  : isLight
                  ? 'border-[#E5E2D9] bg-[#FFFDF8]/95 text-[#8A4025] hover:border-[#d97757]/70 hover:bg-white'
                  : 'border-[#3B3935] bg-[#262624]/95 text-[#F4C2AD] hover:border-[#d97757]/70 hover:bg-[#2E2D2A]'
              }`}
              title="Ask AI — sửa phần tử/slide bằng thao tác có cấu trúc (Ctrl+K)"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>Ask AI</span>
              <kbd
                className={`hidden rounded border px-1 py-0.5 font-mono text-[9px] leading-none sm:inline ${
                  askAiOpen
                    ? 'border-white/30 bg-white/15 text-white'
                    : isLight
                    ? 'border-[#E2DDD2] bg-black/[0.04] text-[#6B6860]'
                    : 'border-white/10 bg-white/[0.06] text-[#A6A198]'
                }`}
              >
                ⌘K
              </kbd>
            </button>
          )}

          {/* Bottom zoom controls */}
          <div
            onPointerDown={(e) => e.stopPropagation()}
            className={`absolute bottom-3 left-1/2 flex -translate-x-1/2 items-center gap-1 rounded-full border px-2 py-1 text-[11px] backdrop-blur-md ${
              isLight ? 'border-[#E5E2D9] bg-[#FFFDF8]/95 text-[#3F3B35]' : 'border-[#33322F] bg-[#1F1E1D]/90 text-[#C9C4BC]'
            }`}
          >
            <button
              onClick={() => setManualZoom(Math.max(0.25, +(effectiveScale - 0.1).toFixed(2)))}
              className={`rounded-full p-1 ${zoomHoverCls}`}
              title="Thu nhỏ"
            >
              <Minus className="h-3 w-3" />
            </button>
            <span className="min-w-[44px] text-center font-mono">{Math.round(effectiveScale * 100)}%</span>
            <button
              onClick={() => setManualZoom(Math.min(1.4, +(effectiveScale + 0.1).toFixed(2)))}
              className={`rounded-full p-1 ${zoomHoverCls}`}
              title="Phóng to"
            >
              <Plus className="h-3 w-3" />
            </button>
            {manualZoom !== null && (
              <button
                onClick={() => setManualZoom(null)}
                className={`ml-0.5 rounded-full px-2 py-0.5 text-[10.5px] font-medium ${zoomHoverCls}`}
              >
                Vừa
              </button>
            )}
          </div>
        </div>

        {/* Right Inspector Sidebar */}
        <InspectorSidebar
          deck={deck}
          slide={slide}
          element={selectedEl}
          settings={settings}
          onUpdateDeckTheme={handleDeckThemeChange}
          onUpdateSlide={(patch) => updateSlide(patch)}
          onUpdateElement={(patch) => {
            if (selectedElId) updateElement(selectedElId, patch);
          }}
          onUpdateElementContent={(patch, groupKey) => {
            if (selectedElId) updateElementContent(selectedElId, patch, groupKey);
          }}
          quizQuestionIdx={quizQuestionIdx}
          onQuizQuestionIdxChange={setQuizQuestionIdx}
          onDeleteElement={() => {
            if (selectedElId) deleteElement(selectedElId);
          }}
          onDuplicateElement={() => {
            if (selectedElId) duplicateElement(selectedElId);
          }}
          onLayerMove={layerMove}
          onRequirePro={onRequirePro}
          onPreviewSlide={() => onPresent(safeSlideIdx)}
          onReplayElement={() => setReplayNonce((n) => n + 1)}
          onReplaceLayout={() => {
            setSelectedElId(null);
            setEditingElId(null);
            setLayoutPickerMode('replace');
          }}
          onRegenerateCustomInteractive={() => setCustomAiMode('regenerate')}
          onApplySlideAI={handleSlideAI}
          slideAiBusy={slideAiBusy}
          hasDirectAI={hasDirectAI}
        />
      </div>

      <LayoutPickerModal
        open={layoutPickerMode !== null}
        mode={layoutPickerMode ?? 'new'}
        theme={theme}
        isPro={settings.isPro}
        onClose={() => setLayoutPickerMode(null)}
        onPick={handlePickLayout}
        onRequirePro={(feature) => {
          setLayoutPickerMode(null);
          onRequirePro(feature);
        }}
      />

      <AnimationPickerModal
        open={animPickerOpen}
        initialTab={animPickerTab}
        hasElement={Boolean(selectedEl)}
        elementLabel={
          selectedEl ? `${elementKindLabel} · ${entranceLabel(selectedEl.entrance)}` : undefined
        }
        isPro={settings.isPro}
        currentEntrance={selectedEl?.entrance || 'none'}
        currentEmphasis={selectedEl?.emphasis || 'none'}
        currentExit={selectedEl?.exit || 'none'}
        currentTransition={slide.transition}
        currentDelay={selectedEl?.entranceDelay ?? 0}
        currentDuration={slide.transitionDuration ?? 680}
        currentEntranceDuration={selectedEl?.entranceDuration ?? 550}
        onClose={() => setAnimPickerOpen(false)}
        onSelectEntrance={quickSetEntrance}
        onSelectEntranceAll={applyEntranceToAll}
        onSelectEmphasis={quickSetEmphasis}
        onSelectExit={quickSetExit}
        onSelectTransition={quickSetTransition}
        onSelectTransitionAll={applyTransitionToAll}
        onDelayChange={(ms) => {
          if (selectedElId) updateElement(selectedElId, { entranceDelay: ms });
        }}
        onDurationChange={(ms) => updateSlide({ transitionDuration: ms })}
        onEntranceDurationChange={(ms) => {
          if (selectedElId) applyEntranceDurationAll(ms);
        }}
        onApplyStagger={applyStaggerSequence}
        onReplay={replaySelectedElement}
        onPreviewSlide={() => {
          setAnimPickerOpen(false);
          onPresent(safeSlideIdx);
        }}
        onRequirePro={(feature) => {
          setAnimPickerOpen(false);
          onRequirePro(feature);
        }}
      />

      <CustomInteractiveModal
        open={customAiMode !== null}
        mode={customAiMode ?? 'create'}
        deck={deck}
        slide={slide}
        theme={theme}
        settings={settings}
        initialPrompt={
          customAiMode === 'regenerate' ? selectedEl?.customInteractive?.prompt || '' : ''
        }
        initialTitle={
          customAiMode === 'regenerate' ? selectedEl?.customInteractive?.title || '' : ''
        }
        onClose={() => setCustomAiMode(null)}
        onApply={handleApplyCustomInteractive}
        onOpenApiKey={onOpenApiKey}
        onToast={onToast}
      />

      {/* Single animated AI editing cursor overlay — pointer-events:none so editing, drag/resize & iframes stay intact */}
      <div
        id="ai-cursor"
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-[95]"
        style={{ opacity: aiCursor.visible ? 1 : 0, transition: 'opacity 280ms ease' }}
      >
        {aiCursor.visible && aiCursor.highlight && (
          <div
            className={`absolute rounded-[10px] border-2 border-[#d97757] ${
              aiCursor.highlight.tracking ? '' : 'ai-highlight-glow'
            }`}
            style={{
              left: aiCursor.highlight.left,
              top: aiCursor.highlight.top,
              width: aiCursor.highlight.width,
              height: aiCursor.highlight.height,
              background: 'rgba(217,119,87,0.07)',
              boxShadow: '0 0 0 4px rgba(217,119,87,0.16), 0 0 28px rgba(217,119,87,0.42)',
              transition: aiCursor.highlight.tracking
                ? 'none'
                : 'left 280ms cubic-bezier(0.22,1,0.36,1), top 280ms cubic-bezier(0.22,1,0.36,1), width 280ms cubic-bezier(0.22,1,0.36,1), height 280ms cubic-bezier(0.22,1,0.36,1)',
            }}
          >
            <span className="absolute -left-[3px] -top-[3px] h-2.5 w-2.5 rounded-full border-2 border-white bg-[#d97757] shadow-[0_0_10px_rgba(217,119,87,0.8)]" />
            <span className="absolute -bottom-[3px] -right-[3px] h-2.5 w-2.5 rounded-full border-2 border-white bg-[#d97757] shadow-[0_0_10px_rgba(217,119,87,0.8)]" />
          </div>
        )}

        {aiReveal && (
          <div
            key={`ai-reveal-${aiReveal.token}`}
            className="absolute"
            style={{
              left: aiReveal.rect.left,
              top: aiReveal.rect.top,
              width: aiReveal.rect.width,
              height: aiReveal.rect.height,
              fontFamily: getFontStack(aiReveal.element.fontFamily || theme.bodyFont),
              fontSize: `${(aiReveal.element.fontSize ?? 22) * aiReveal.scale}px`,
              fontWeight: aiReveal.element.fontWeight ?? 400,
              fontStyle: aiReveal.element.fontStyle || 'normal',
              color: aiReveal.element.color || theme.text,
              textAlign: aiReveal.element.textAlign || 'left',
              lineHeight: aiReveal.element.lineHeight ?? 1.4,
              letterSpacing: `${(aiReveal.element.letterSpacing ?? 0) * aiReveal.scale}px`,
              background: aiReveal.element.background,
              borderRadius: aiReveal.element.borderRadius
                ? `${aiReveal.element.borderRadius * aiReveal.scale}px`
                : undefined,
              padding: aiReveal.element.padding
                ? `${aiReveal.element.padding * aiReveal.scale}px`
                : undefined,
              whiteSpace: 'pre-wrap',
              wordBreak: 'break-word',
            }}
          >
            {renderAiRevealWords(aiReveal.text, aiReveal.duration)}
          </div>
        )}

        <div
          className="absolute left-0 top-0 will-change-transform"
          style={{
            transform: `translate3d(${aiCursor.x - 4}px, ${aiCursor.y - 3}px, 0)`,
            transition: 'transform 430ms cubic-bezier(0.22, 1, 0.36, 1)',
          }}
        >
          <svg
            width="24"
            height="26"
            viewBox="0 0 24 26"
            fill="none"
            className="drop-shadow-[0_3px_6px_rgba(0,0,0,0.35)]"
          >
            <path
              d="M4 2.8v17.4c0 .8.9 1.2 1.5.7l4.6-4.2 3.2 6.6c.3.6 1 .8 1.6.5l1.9-.9c.6-.3.8-1 .5-1.6l-3.1-6.2h5.4c.9 0 1.3-1 .7-1.6L5.5 2.2C4.9 1.7 4 2 4 2.8Z"
              fill="#FAF9F5"
              stroke="#D97757"
              strokeWidth="1.7"
              strokeLinejoin="round"
            />
          </svg>
          <div className="absolute left-[17px] top-[18px] flex items-center gap-1.5 whitespace-nowrap rounded-full border border-[#d97757]/60 bg-[#1F1E1D]/95 px-2.5 py-1 text-[11px] font-semibold text-[#FAF9F5] shadow-[0_0_24px_rgba(217,119,87,0.55)] backdrop-blur-md">
            <span className="relative flex h-1.5 w-1.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#d97757] opacity-80" />
              <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-[#d97757]" />
            </span>
            <span className="text-[#F4C2AD]">Miku AI</span>
            {aiCursor.label && aiCursor.label !== 'Miku AI' && (
              <span className="font-medium text-[#FAF9F5]">· {aiCursor.label}</span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
