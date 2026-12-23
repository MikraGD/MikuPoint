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
} from 'lucide-react';
import { AppSettings, Deck, Slide, SlideElement, ThemeId } from '../types/deck';
import { QUINT_THEMES, STAGE_HEIGHT, STAGE_WIDTH, getTheme } from '../data/themes';
import { applyThemeToDeck } from '../data/demoDecks';
import { SlideLayoutId, buildSlideFromLayout } from '../data/slideLayouts';
import { uid } from '../services/aiClient';
import { downloadHtmlDeck, downloadJsonDeck, openPrintToPdf } from '../services/exporter';
import { ProFeature } from '../services/entitlements';
import { SlideElementView } from './SlideElementView';
import { InspectorSidebar } from './InspectorSidebar';
import { LayoutPickerModal } from './modals/LayoutPickerModal';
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

export function EditorView({
  deck,
  settings,
  onSaveDeck,
  onGoHome,
  onPresent,
  onRequirePro,
  onToast,
}: EditorViewProps) {
  const [activeSlideIdx, setActiveSlideIdx] = useState(0);
  const [selectedElId, setSelectedElId] = useState<string | null>(null);
  const [editingElId, setEditingElId] = useState<string | null>(null);
  const [addMenuOpen, setAddMenuOpen] = useState(false);
  const [exportMenuOpen, setExportMenuOpen] = useState(false);
  const [snapGuides, setSnapGuides] = useState<SnapGuides>({ vx: null, hy: null });
  const [scale, setScale] = useState(0.62);
  const [manualZoom, setManualZoom] = useState<number | null>(null);
  const [replayNonce, setReplayNonce] = useState(0);
  const [dragSlideIdx, setDragSlideIdx] = useState<number | null>(null);
  const [layoutPickerMode, setLayoutPickerMode] = useState<'new' | 'replace' | null>(null);

  const isLight = settings.studioMode === 'light';
  const topBarCls = isLight ? 'bg-white border-[#E5E5E5] text-[#111111]' : 'bg-[#0C0C0C] border-[#1F1F1F] text-[#F5F5F5]';
  const stripCls = isLight ? 'bg-[#F4F4F4] border-[#E5E5E5]' : 'bg-[#080808] border-[#1F1F1F]';
  const canvasBgCls = isLight ? 'bg-[#EAEAEA]' : 'bg-[#121212]';
  const mutedCls = isLight ? 'text-[#666666]' : 'text-[#8C8C8C]';
  const popoverCls = isLight ? 'border-[#E5E5E5] bg-white text-[#111111] shadow-xl' : 'border-[#262626] bg-[#161616] text-[#F5F5F5] shadow-2xl';
  const iconBtnCls = isLight
    ? 'text-[#555555] hover:bg-black/5 hover:text-[#0A0A0A] disabled:opacity-30'
    : 'text-[#a8a39b] hover:bg-white/10 hover:text-[#f3f1ec] disabled:opacity-30';
  const menuItemCls = isLight
    ? 'text-[#1A1A1A] hover:bg-black/5'
    : 'text-[#e5e1d8] hover:bg-white/10';
  const dividerCls = isLight ? 'bg-black/10' : 'bg-white/10';
  const zoomHoverCls = isLight ? 'hover:bg-black/5' : 'hover:bg-white/10';

  // Undo / Redo stacks
  const [past, setPast] = useState<Deck[]>([]);
  const [future, setFuture] = useState<Deck[]>([]);

  const canvasAreaRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<DragState | null>(null);
  const liveDeckRef = useRef<Deck>(deck);
  liveDeckRef.current = deck;

  const safeSlideIdx = Math.min(activeSlideIdx, Math.max(0, deck.slides.length - 1));
  const slide = deck.slides[safeSlideIdx];
  const theme = getTheme(deck.themeId);
  const selectedEl = slide?.elements.find((e) => e.id === selectedElId) ?? null;

  // Reset selection when deck changes
  useEffect(() => {
    setActiveSlideIdx(0);
    setSelectedElId(null);
    setEditingElId(null);
    setPast([]);
    setFuture([]);
  }, [deck.id]);

  // Fit 1280x720 stage inside center canvas area
  useEffect(() => {
    const el = canvasAreaRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      const rect = el.getBoundingClientRect();
      const padX = 56;
      const padY = 56;
      const next = Math.max(0.25, Math.min((rect.width - padX) / STAGE_WIDTH, (rect.height - padY) / STAGE_HEIGHT, 1.05));
      setScale((prev) => (manualZoom === null ? next : prev));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [manualZoom]);

  const effectiveScale = manualZoom ?? scale;

  const commitDeck = (next: Deck, recordUndo = true) => {
    if (recordUndo) {
      setPast((p) => [...p.slice(-39), deck]);
      setFuture([]);
    }
    onSaveDeck({ ...next, updatedAt: new Date().toISOString() });
  };

  const handleUndo = () => {
    if (past.length === 0) return;
    const previous = past[past.length - 1];
    setPast((p) => p.slice(0, -1));
    setFuture((f) => [deck, ...f]);
    onSaveDeck(previous);
  };

  const handleRedo = () => {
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
    setAddMenuOpen(false);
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
    if (editingElId === el.id) return;
    e.stopPropagation();
    setSelectedElId(el.id);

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

  // Editor keyboard shortcuts
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const inInput =
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable);

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !e.shiftKey && !inInput) {
        e.preventDefault();
        handleUndo();
      } else if (
        ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'z') ||
        ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y')
      ) {
        if (!inInput) {
          e.preventDefault();
          handleRedo();
        }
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
  }, [selectedElId, slide, past, future, deck]);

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

  const isQuintsDemo = deck.id === 'demo-quints-themes';

  return (
    <div className={`flex h-full flex-1 flex-col overflow-hidden transition-colors ${canvasBgCls}`}>
      {/* Minimal Top Toolbar */}
      <header className={`flex h-[52px] shrink-0 items-center justify-between gap-3 border-b px-3.5 transition-colors ${topBarCls}`}>
        {/* Left: Back + Title */}
        <div className="flex min-w-0 items-center gap-2">
          <button
            onClick={onGoHome}
            className={`flex items-center gap-1 rounded-lg px-2 py-1.5 text-[12.5px] transition ${
              isLight ? 'text-[#555555] hover:bg-black/5 hover:text-[#0A0A0A]' : 'text-[#9e9990] hover:bg-white/5 hover:text-[#f3f1ec]'
            }`}
          >
            <ChevronLeft className="h-4 w-4" />
            <span className="hidden sm:inline whitespace-nowrap">Trang chủ</span>
          </button>
          <span className={`h-4 w-[1px] ${dividerCls}`} />
          <input
            value={deck.title}
            onChange={(e) => onSaveDeck({ ...deck, title: e.target.value, updatedAt: new Date().toISOString() })}
            className={`min-w-0 max-w-[260px] truncate rounded-md bg-transparent px-1.5 py-1 text-[13.5px] font-medium focus:outline-none ${
              isLight ? 'text-[#111111] hover:bg-black/5 focus:bg-black/5' : 'text-[#f3f1ec] hover:bg-white/5 focus:bg-white/10'
            }`}
          />
        </div>

        {/* Center: Undo/Redo + Add */}
        <div className="flex items-center gap-1">
          <button
            onClick={handleUndo}
            disabled={past.length === 0}
            className={`rounded-lg p-1.5 ${iconBtnCls}`}
            title="Hoàn tác (Ctrl+Z)"
          >
            <Undo2 className="h-4 w-4" />
          </button>
          <button
            onClick={handleRedo}
            disabled={future.length === 0}
            className={`rounded-lg p-1.5 ${iconBtnCls}`}
            title="Làm lại (Ctrl+Shift+Z)"
          >
            <Redo2 className="h-4 w-4" />
          </button>

          <span className={`mx-1.5 h-4 w-[1px] ${dividerCls}`} />

          {/* Add Element Menu */}
          <div className="relative">
            <button
              onClick={() => setAddMenuOpen((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-[12.5px] font-medium transition ${
                isLight
                  ? 'border-[#DCDCDC] bg-white text-[#1A1A1A] hover:border-[#B5B5B5]'
                  : 'border-white/10 bg-[#1e1e1b] text-[#f3f1ec] hover:border-white/20'
              }`}
            >
              <Plus className="h-3.5 w-3.5 text-[#d97757]" />
              <span>Thêm</span>
            </button>

            {addMenuOpen && (
              <>
                <div className="fixed inset-0 z-30" onClick={() => setAddMenuOpen(false)} />
                <div className={`animate-ui-pop-in absolute left-1/2 top-full z-40 mt-2 w-[264px] -translate-x-1/2 overflow-hidden rounded-xl border p-1.5 ${popoverCls}`}>
                  <div className={`px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider ${mutedCls}`}>
                    Cơ bản (Miễn phí)
                  </div>
                  {[
                    { id: 'text', label: 'Khung văn bản', desc: 'Tiêu đề, đoạn văn, trích dẫn', icon: Type },
                    { id: 'shape', label: 'Hình khối / Thẻ', desc: 'Nền nhấn, thanh kẻ, card', icon: Square },
                    { id: 'image', label: 'Hình ảnh (URL)', desc: 'Chèn ảnh từ đường dẫn', icon: ImageIcon },
                  ].map(({ id, label, desc, icon: Icon }) => (
                    <button
                      key={id}
                      onClick={() => addElement(id as 'text' | 'shape' | 'image')}
                      className={`flex w-full items-start gap-2.5 rounded-lg px-2.5 py-2 text-left transition ${isLight ? 'hover:bg-black/5' : 'hover:bg-white/10'}`}
                    >
                      <Icon className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${mutedCls}`} />
                      <div>
                        <div className="text-[12.5px] font-medium leading-tight">{label}</div>
                        <div className={`text-[10.5px] ${mutedCls}`}>{desc}</div>
                      </div>
                    </button>
                  ))}

                  <div className={`mt-1.5 flex items-center justify-between border-t px-2.5 pb-1 pt-2 ${isLight ? 'border-[#EAEAEA]' : 'border-white/10'}`}>
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-[#d97757]">
                      Dữ liệu & biểu đồ
                    </span>
                    <span className={`text-[10px] ${mutedCls}`}>Miễn phí</span>
                  </div>
                  {[
                    { id: 'chart', label: 'Biểu đồ cột', desc: 'So sánh số liệu trực quan', icon: BarChart3 },
                    { id: 'timeline', label: 'Dòng thời gian', desc: 'Các cột mốc theo trình tự', icon: ListOrdered },
                  ].map(({ id, label, desc, icon: Icon }) => (
                    <button
                      key={id}
                      onClick={() => addElement(id as 'chart' | 'timeline')}
                      className={`flex w-full items-start gap-2.5 rounded-lg px-2.5 py-2 text-left transition ${isLight ? 'hover:bg-black/5' : 'hover:bg-white/10'}`}
                    >
                      <Icon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#d97757]" />
                      <div>
                        <div className="text-[12.5px] font-medium leading-tight">{label}</div>
                        <div className={`text-[10.5px] ${mutedCls}`}>{desc}</div>
                      </div>
                    </button>
                  ))}

                  <div className={`mt-1.5 flex items-center justify-between border-t px-2.5 pb-1 pt-2 ${isLight ? 'border-[#EAEAEA]' : 'border-white/10'}`}>
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-[#d97757]">
                      Khối tương tác
                    </span>
                    {!settings.isPro && <LockBadge compact label="Pro" />}
                  </div>
                  {[
                    { id: 'map', label: 'Bản đồ SVG tương tác', desc: 'Nhấn quốc gia xem thông tin', icon: MapIcon },
                    { id: 'compare', label: 'Thanh trượt Trước / Sau', desc: 'Kéo so sánh trực quan', icon: SlidersHorizontal },
                    { id: 'quiz', label: 'Quiz lớp học', desc: 'Trắc nghiệm phản hồi tức thì', icon: HelpCircle },
                  ].map(({ id, label, desc, icon: Icon }) => (
                    <button
                      key={id}
                      onClick={() => addElement(id as 'map' | 'compare' | 'quiz')}
                      className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left transition ${isLight ? 'hover:bg-black/5' : 'hover:bg-white/10'}`}
                    >
                      <span className="flex items-start gap-2.5">
                        <Icon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#d97757]" />
                        <span>
                          <span className="block text-[12.5px] font-medium leading-tight">{label}</span>
                          <span className={`block text-[10.5px] ${mutedCls}`}>{desc}</span>
                        </span>
                      </span>
                      {!settings.isPro && <Lock className="h-3 w-3 shrink-0 text-[#d97757]" />}
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>

          <button
            onClick={() => {
              setAddMenuOpen(false);
              setLayoutPickerMode('new');
            }}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[12.5px] font-medium transition ${
              isLight
                ? 'border-[#DCDCDC] bg-white text-[#1A1A1A] hover:border-[#B5B5B5]'
                : 'border-white/10 bg-transparent text-[#c7c2b9] hover:border-white/20 hover:text-[#f3f1ec]'
            }`}
            title="Thư viện bố cục slide"
          >
            <LayoutTemplate className="h-3.5 w-3.5 text-[#d97757]" />
            <span className="hidden md:inline">Bố cục</span>
          </button>
        </div>

        {/* Right: Export + Present */}
        <div className="flex items-center gap-2">
          <div className="relative">
            <button
              onClick={() => setExportMenuOpen((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-lg border bg-transparent px-2.5 py-1.5 text-[12.5px] transition ${
                isLight
                  ? 'border-[#DCDCDC] text-[#333333] hover:bg-black/5 hover:text-[#0A0A0A]'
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
                      <FileCode2 className="h-3.5 w-3.5 text-[#38bdf8]" />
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
                        isLight ? 'border-[#EAEAEA]' : 'border-white/10'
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
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-[12.5px] font-semibold transition ${
              isLight ? 'bg-[#141413] text-white hover:bg-black' : 'bg-[#f3f1ec] text-[#141413] hover:bg-white'
            }`}
          >
            <Play className="h-3.5 w-3.5 fill-current" />
            <span className="whitespace-nowrap">Trình chiếu</span>
          </button>
        </div>
      </header>

      {/* Main Editor Body */}
      <div className="flex min-h-0 flex-1 overflow-hidden">
        {/* Left Thumbnail Strip */}
        <div className={`flex h-full w-[176px] shrink-0 flex-col border-r transition-colors ${stripCls}`}>
          <div className="flex items-center justify-between px-3 py-2.5">
            <span className={`text-[10.5px] font-semibold uppercase tracking-wider ${mutedCls}`}>
              Slides ({deck.slides.length})
            </span>
            <button
              onClick={() => setLayoutPickerMode('new')}
              className={`rounded-md p-1 ${iconBtnCls}`}
              title="Thêm slide mới (chọn bố cục)"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="flex-1 space-y-2 overflow-y-auto px-2.5 pb-4">
            {deck.slides.map((s, idx) => {
              const active = idx === safeSlideIdx;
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
                      : isLight
                      ? 'border-[#E2E2E2] bg-white hover:border-[#C4C4C4]'
                      : 'border-white/10 bg-[#171715] hover:border-white/20'
                  }`}
                >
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
                      <span className={`truncate text-[10.5px] font-medium ${isLight ? 'text-[#444444]' : 'text-[#b8b3aa]'}`}>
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
          }}
          className={`relative flex flex-1 flex-col items-center justify-center overflow-hidden transition-colors ${canvasBgCls}`}
        >
          {/* Quick interactive Quintuplets theme switcher bar on demo showcase */}
          {isQuintsDemo && (
            <div
              onPointerDown={(e) => e.stopPropagation()}
              className={`mb-3 flex flex-wrap items-center justify-center gap-1.5 rounded-full border px-2.5 py-1.5 shadow-lg backdrop-blur-md ${
                isLight ? 'border-[#E2E2E2] bg-white/95' : 'border-white/10 bg-[#121211]/90'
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
                      active ? '' : isLight ? 'text-[#444444] hover:bg-black/5' : 'text-[#c9c4bc] hover:bg-white/10'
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
              className="relative origin-top-left overflow-hidden rounded-lg shadow-[0_24px_70px_rgba(0,0,0,0.45)] ring-1 ring-black/15"
              style={{
                width: STAGE_WIDTH,
                height: STAGE_HEIGHT,
                transform: `scale(${effectiveScale})`,
                backgroundColor: slide.background || theme.bg,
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
                const replayClass =
                  isSel && replayNonce > 0 && el.entrance && el.entrance !== 'none'
                    ? `el-enter-${el.entrance}`
                    : '';
                return (
                  <div
                    key={isSel && replayNonce > 0 ? `${el.id}-${replayNonce}` : el.id}
                    className={replayClass}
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
                      left: el.x,
                      top: el.y,
                      width: el.w,
                      height: el.h,
                      opacity: el.opacity ?? 1,
                      transform: el.rotation ? `rotate(${el.rotation}deg)` : undefined,
                      cursor: isEdit ? 'text' : 'move',
                    }}
                  >
                    <SlideElementView
                      element={el}
                      theme={theme}
                      interactive={el.type.startsWith('interactive-') && isSel}
                      isEditing={isEdit}
                      onTextChange={(txt) => updateElement(el.id, { text: txt }, false)}
                      onBlurText={() => setEditingElId(null)}
                    />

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
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Bottom zoom controls */}
          <div
            onPointerDown={(e) => e.stopPropagation()}
            className={`absolute bottom-3 left-1/2 flex -translate-x-1/2 items-center gap-1 rounded-full border px-2 py-1 text-[11px] backdrop-blur-md ${
              isLight ? 'border-[#D8D8D8] bg-white/90 text-[#333]' : 'border-[#242424] bg-[#0E0E0E]/90 text-[#B8B8B8]'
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
    </div>
  );
}
