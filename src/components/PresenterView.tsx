import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { TouchEvent as ReactTouchEvent } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  X,
  StickyNote,
  LayoutGrid,
  Moon,
  Clock,
  Maximize2,
  MousePointer2,
  Radio,
  SunMedium,
  Sparkles,
  Lock,
  RotateCcw,
  Pause,
  Play,
  TimerReset,
  List,
} from 'lucide-react';
import { AppSettings, CursorMode, Deck, QuintId, SlideElement } from '../types/deck';
import { STAGE_HEIGHT, STAGE_WIDTH, getTheme } from '../data/themes';
import { SlideElementView } from './SlideElementView';
import { PresenterCursor } from './PresenterCursor';
import { ScaledSlide } from './ui/ScaledSlide';
import { ProFeature } from '../services/entitlements';
import { CHARACTERS } from './ui/CharacterAvatar';

interface PresenterViewProps {
  deck: Deck;
  settings: AppSettings;
  startIndex?: number;
  onExit: () => void;
  onChangeCursorMode: (mode: CursorMode) => void;
  onRequirePro: (feature: ProFeature) => void;
}

const CURSOR_MODES: { id: CursorMode; label: string; isPro?: boolean }[] = [
  { id: 'default', label: 'Mặc định' },
  { id: 'laser', label: 'Laser' },
  { id: 'spotlight', label: 'Spotlight' },
  { id: 'quints', label: '5 chị em', isPro: true },
];

function getMorphKey(el: SlideElement): string {
  return el.morphId || el.id;
}

function formatClock(totalSec: number): string {
  const safe = Math.max(0, Math.floor(totalSec));
  const mm = String(Math.floor(safe / 60)).padStart(2, '0');
  const ss = String(safe % 60).padStart(2, '0');
  return `${mm}:${ss}`;
}

export function PresenterView({
  deck,
  settings,
  startIndex = 0,
  onExit,
  onChangeCursorMode,
  onRequirePro,
}: PresenterViewProps) {
  const [index, setIndex] = useState(() => {
    const fromHash = parseInt((window.location.hash || '').replace('#', ''), 10);
    if (Number.isFinite(fromHash) && fromHash >= 1 && fromHash <= deck.slides.length) {
      return fromHash - 1;
    }
    return Math.max(0, Math.min(deck.slides.length - 1, startIndex));
  });
  const [prevIndex, setPrevIndex] = useState<number | null>(null);
  const [direction, setDirection] = useState<'next' | 'prev'>('next');
  const [replayKey, setReplayKey] = useState(0);
  const [exiting, setExiting] = useState(false);
  const exitTimerRef = useRef<number | null>(null);
  const [showNotes, setShowNotes] = useState(false);
  const [showGrid, setShowGrid] = useState(false);
  const [showToc, setShowToc] = useState(false);
  const [autoPlay, setAutoPlay] = useState(false);
  const [blackout, setBlackout] = useState(false);
  const [cursorMenuOpen, setCursorMenuOpen] = useState(false);
  const [cursorNotice, setCursorNotice] = useState<string | null>(null);
  const [showIntroHint, setShowIntroHint] = useState(true);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [slideElapsedSec, setSlideElapsedSec] = useState(0);
  const [timerRunning, setTimerRunning] = useState(true);
  const [scale, setScale] = useState(1);

  const stageRef = useRef<HTMLDivElement>(null);
  const parallaxWrapRef = useRef<HTMLDivElement>(null);
  const elRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const noticeTimerRef = useRef<number | null>(null);
  const touchXRef = useRef<number | null>(null);

  const slide = deck.slides[index];
  const nextSlide = index < deck.slides.length - 1 ? deck.slides[index + 1] : null;
  const prevSlide = prevIndex !== null ? deck.slides[prevIndex] : null;
  const theme = getTheme(deck.themeId);

  const deckSister: QuintId | null = deck.themeId.startsWith('quint-')
    ? (deck.themeId.replace('quint-', '') as QuintId)
    : null;
  const activeSister: QuintId =
    deck.id === 'demo-quints-themes'
      ? (['ichika', 'nino', 'miku', 'yotsuba', 'itsuki'][index] as QuintId) ?? settings.activeCharacter
      : deckSister ?? settings.activeCharacter;

  const cursorMode: CursorMode =
    settings.cursorMode === 'quints' && !settings.isPro && deck.id !== 'demo-quints-themes'
      ? 'default'
      : settings.cursorMode;

  const flashCursorNotice = (label: string) => {
    setCursorNotice(label);
    if (noticeTimerRef.current) window.clearTimeout(noticeTimerRef.current);
    noticeTimerRef.current = window.setTimeout(() => setCursorNotice(null), 1200);
  };

  const selectCursorMode = (mode: CursorMode) => {
    if (mode === 'quints' && !settings.isPro && deck.id !== 'demo-quints-themes') {
      setCursorMenuOpen(false);
      onRequirePro('quint-cursor');
      return;
    }
    onChangeCursorMode(mode);
    setCursorMenuOpen(false);
    const meta = CURSOR_MODES.find((m) => m.id === mode);
    flashCursorNotice(
      mode === 'quints'
        ? `Con trỏ: ${CHARACTERS[activeSister].name}`
        : `Con trỏ: ${meta?.label ?? mode}`
    );
  };

  const cycleCursorMode = () => {
    const canUseQuints = settings.isPro || deck.id === 'demo-quints-themes';
    const order: CursorMode[] = canUseQuints
      ? ['default', 'laser', 'spotlight', 'quints']
      : ['default', 'laser', 'spotlight'];
    const pos = order.indexOf(cursorMode);
    selectCursorMode(order[(pos + 1) % order.length]);
  };

  // Auto-hide shortcut hint after 3.8s
  useEffect(() => {
    const t = window.setTimeout(() => setShowIntroHint(false), 3800);
    return () => window.clearTimeout(t);
  }, []);

  // Responsive viewport scaling for 1280x720 stage
  useEffect(() => {
    const updateScale = () => {
      const availW = window.innerWidth - (showNotes ? 340 : 0);
      const availH = window.innerHeight;
      setScale(Math.min(availW / STAGE_WIDTH, availH / STAGE_HEIGHT));
    };
    updateScale();
    window.addEventListener('resize', updateScale);
    return () => window.removeEventListener('resize', updateScale);
  }, [showNotes]);

  // Presenter timer (pausable) + per-slide timer
  useEffect(() => {
    if (!timerRunning) return;
    const t = setInterval(() => {
      setElapsedSec((s) => s + 1);
      setSlideElapsedSec((s) => s + 1);
    }, 1000);
    return () => clearInterval(t);
  }, [timerRunning]);

  useEffect(() => {
    setSlideElapsedSec(0);
  }, [index]);

  // Hash routing (#3) so a slide can be bookmarked / restored on refresh
  useEffect(() => {
    try {
      window.history.replaceState(null, '', `#${index + 1}`);
    } catch {
      /* ignore sandboxed history */
    }
  }, [index]);

  useEffect(() => {
    return () => {
      try {
        window.history.replaceState(null, '', window.location.pathname + window.location.search);
      } catch {
        /* ignore */
      }
    };
  }, []);

  // Auto-play: advance every 12s like a self-running kiosk presentation
  useEffect(() => {
    if (!autoPlay) return;
    if (index >= deck.slides.length - 1) {
      setAutoPlay(false);
      return;
    }
    const t = window.setTimeout(() => {
      setDirection('next');
      setPrevIndex(index);
      setIndex((i) => Math.min(deck.slides.length - 1, i + 1));
    }, 12000);
    return () => window.clearTimeout(t);
  }, [autoPlay, index, deck.slides.length]);

  // Subtle Apple-style interactive 3D tilt when transition === 'parallax'
  useEffect(() => {
    if (slide.transition !== 'parallax') {
      if (parallaxWrapRef.current) {
        parallaxWrapRef.current.style.transform = '';
      }
      return;
    }
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    let rx = 0;
    let ry = 0;
    let trx = 0;
    let try_ = 0;
    let raf = 0;

    const onMove = (e: PointerEvent) => {
      const nx = (e.clientX / window.innerWidth - 0.5) * 2;
      const ny = (e.clientY / window.innerHeight - 0.5) * 2;
      try_ = nx * 2.2;
      trx = -ny * 1.6;
    };

    const tick = () => {
      rx += (trx - rx) * 0.08;
      ry += (try_ - ry) * 0.08;
      if (parallaxWrapRef.current) {
        parallaxWrapRef.current.style.transform = `perspective(1600px) rotateX(${rx}deg) rotateY(${ry}deg)`;
      }
      raf = window.requestAnimationFrame(tick);
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    raf = window.requestAnimationFrame(tick);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.cancelAnimationFrame(raf);
      if (parallaxWrapRef.current) parallaxWrapRef.current.style.transform = '';
    };
  }, [slide.transition, index]);

  // Upgraded Morph / Magic Move FLIP engine (position + scale + rotation + opacity + Apple focus enter)
  useLayoutEffect(() => {
    if (!prevSlide || slide.transition !== 'morph') return;

    const prevMap = new Map<string, SlideElement>();
    prevSlide.elements.forEach((el) => prevMap.set(getMorphKey(el), el));

    const duration = slide.transitionDuration ?? 740;
    const animations: Animation[] = [];
    let unmatchedIdx = 0;

    slide.elements.forEach((el) => {
      const node = elRefs.current[el.id];
      if (!node || typeof node.animate !== 'function') return;

      const prevEl = prevMap.get(getMorphKey(el));
      if (prevEl) {
        const dx = prevEl.x - el.x;
        const dy = prevEl.y - el.y;
        const sx = prevEl.w > 0 && el.w > 0 ? prevEl.w / el.w : 1;
        const sy = prevEl.h > 0 && el.h > 0 ? prevEl.h / el.h : 1;
        const prevRot = prevEl.rotation ?? 0;
        const nextRot = el.rotation ?? 0;
        const prevOpacity = prevEl.opacity ?? 1;
        const nextOpacity = el.opacity ?? 1;

        if (
          dx !== 0 ||
          dy !== 0 ||
          sx !== 1 ||
          sy !== 1 ||
          prevRot !== nextRot ||
          prevOpacity !== nextOpacity
        ) {
          node.style.transformOrigin = 'top left';
          const anim = node.animate(
            [
              {
                transform: `translate3d(${dx}px, ${dy}px, 0) scale(${sx}, ${sy}) rotate(${prevRot}deg)`,
                opacity: prevOpacity,
              },
              {
                transform: `translate3d(0px, 0px, 0) scale(1, 1) rotate(${nextRot}deg)`,
                opacity: nextOpacity,
              },
            ],
            {
              duration,
              easing: 'cubic-bezier(0.77, 0, 0.175, 1)',
              fill: 'both',
            }
          );
          animations.push(anim);
        }
      } else {
        // Apple focus-in stagger for new elements entering during Morph
        const delay = Math.min(340, 120 + unmatchedIdx * 55);
        unmatchedIdx++;
        const anim = node.animate(
          [
            { opacity: 0, filter: 'blur(8px)', transform: 'translate3d(0, 22px, 0) scale(0.98)' },
            { opacity: el.opacity ?? 1, filter: 'blur(0px)', transform: 'translate3d(0, 0, 0) scale(1)' },
          ],
          {
            duration: Math.min(620, duration),
            delay,
            easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
            fill: 'both',
          }
        );
        animations.push(anim);
      }
    });

    return () => {
      animations.forEach((a) => a.cancel());
    };
  }, [index, prevSlide, slide, replayKey]);

  const goTo = (target: number) => {
    const clamped = Math.max(0, Math.min(deck.slides.length - 1, target));
    if (clamped === index && !exiting) {
      setShowToc(false);
      return;
    }
    // Rapid Next/Prev: drop the pending exit and switch immediately so input never lags.
    if (exitTimerRef.current !== null) {
      window.clearTimeout(exitTimerRef.current);
      exitTimerRef.current = null;
      setExiting(false);
      commitGoTo(clamped);
      return;
    }
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const hasExit =
      !reduced && slide.elements.some((el) => el.exit && el.exit !== 'none');
    if (!hasExit || clamped === index) {
      commitGoTo(clamped);
      return;
    }
    setExiting(true);
    exitTimerRef.current = window.setTimeout(() => {
      exitTimerRef.current = null;
      setExiting(false);
      commitGoTo(clamped);
    }, 350);
  };

  const commitGoTo = (clamped: number) => {
    if (clamped === index) {
      setShowToc(false);
      return;
    }
    setDirection(clamped > index ? 'next' : 'prev');
    setPrevIndex(index);
    setIndex(clamped);
    setShowGrid(false);
    setShowToc(false);
    setBlackout(false);
  };

  // Never leave an exit timer running after unmount
  useEffect(() => {
    return () => {
      if (exitTimerRef.current !== null) window.clearTimeout(exitTimerRef.current);
    };
  }, []);

  const toggleAutoPlay = () => {
    const next = !autoPlay;
    setAutoPlay(next);
    flashCursorNotice(next ? 'Tự chạy: 12 giây / slide' : 'Đã dừng tự chạy');
  };

  const onStageTouchStart = (e: ReactTouchEvent<HTMLDivElement>) => {
    touchXRef.current = e.touches[0]?.clientX ?? null;
  };

  const onStageTouchEnd = (e: ReactTouchEvent<HTMLDivElement>) => {
    const x0 = touchXRef.current;
    touchXRef.current = null;
    if (x0 === null) return;
    const target = e.target as HTMLElement | null;
    if (target?.closest('button, input, a, [contenteditable="true"]')) return;
    const dx = (e.changedTouches[0]?.clientX ?? x0) - x0;
    if (Math.abs(dx) > 60) goTo(index + (dx < 0 ? 1 : -1));
  };

  const replayAnimation = () => {
    setReplayKey((k) => k + 1);
    flashCursorNotice('Phát lại hiệu ứng');
  };

  // Keyboard shortcuts
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' || e.key === ' ' || e.key === 'PageDown') {
        e.preventDefault();
        goTo(index + 1);
      } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
        e.preventDefault();
        goTo(index - 1);
      } else if (e.key === 'Home') {
        e.preventDefault();
        goTo(0);
      } else if (e.key === 'End') {
        e.preventDefault();
        goTo(deck.slides.length - 1);
      } else if (e.key === 'Escape') {
        if (showToc) setShowToc(false);
        else if (showGrid) setShowGrid(false);
        else if (blackout) setBlackout(false);
        else onExit();
      } else if (e.key.toLowerCase() === 'n') {
        setShowNotes((v) => !v);
      } else if (e.key.toLowerCase() === 'g') {
        setShowGrid((v) => !v);
      } else if (e.key.toLowerCase() === 'm') {
        setShowToc((v) => !v);
      } else if (e.key.toLowerCase() === 'a') {
        toggleAutoPlay();
      } else if (e.key.toLowerCase() === 'b') {
        setBlackout((v) => !v);
      } else if (e.key.toLowerCase() === 'l') {
        e.preventDefault();
        cycleCursorMode();
      } else if (e.key.toLowerCase() === 'r') {
        e.preventDefault();
        replayAnimation();
      } else if (e.key.toLowerCase() === 't') {
        toggleTimer();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [index, showGrid, showToc, blackout, cursorMode, settings.isPro, activeSister, timerRunning, autoPlay, deck.slides.length]);

  const requestFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  };

  const mm = String(Math.floor(elapsedSec / 60)).padStart(2, '0');
  const ss = String(elapsedSec % 60).padStart(2, '0');
  const progressPct = ((index + 1) / deck.slides.length) * 100;
  const resetTimer = () => {
    setElapsedSec(0);
    setSlideElapsedSec(0);
    flashCursorNotice('Đã đặt lại đồng hồ');
  };
  const toggleTimer = () => {
    setTimerRunning((v) => !v);
    flashCursorNotice(timerRunning ? 'Đã tạm dừng đồng hồ' : 'Đồng hồ tiếp tục chạy');
  };

  const transitionClass =
    slide.transition === 'fade'
      ? 'transition-fade'
      : slide.transition === 'slide'
      ? direction === 'next'
        ? 'transition-slide-next'
        : 'transition-slide-prev'
      : slide.transition === 'zoom'
      ? 'transition-zoom'
      : slide.transition === 'blur'
      ? 'transition-blur'
      : slide.transition === 'push3d'
      ? direction === 'next'
        ? 'transition-push3d-next'
        : 'transition-push3d-prev'
      : slide.transition === 'curtain'
      ? 'transition-curtain'
      : slide.transition === 'parallax'
      ? 'transition-parallax'
      : '';

  return (
    <div className="fixed inset-0 z-[90] flex bg-[#050505] text-[#f5f5f5]">
      <PresenterCursor
        mode={cursorMode}
        accentColor={theme.accent}
        activeSister={activeSister}
      />

      {cursorNotice && (
        <div className="animate-ui-pop-in pointer-events-none fixed left-1/2 top-5 z-[130] -translate-x-1/2 rounded-full border border-white/15 bg-black/80 px-3.5 py-1 text-[12px] font-medium text-white backdrop-blur-xl">
          {cursorNotice}
        </div>
      )}

      {showIntroHint && !cursorNotice && (
        <div className="animate-ui-fade-up pointer-events-none fixed left-1/2 top-5 z-[125] -translate-x-1/2 rounded-full border border-white/10 bg-black/70 px-4 py-1.5 text-[11.5px] text-white/80 backdrop-blur-xl">
          ← → chuyển slide · <strong>M</strong> mục lục · <strong>A</strong> tự chạy · <strong>L</strong> con trỏ · <strong>N</strong> ghi chú · <strong>Esc</strong> thoát
        </div>
      )}

      {/* Stage container */}
      <div
        className="relative flex flex-1 items-center justify-center overflow-hidden"
        onTouchStart={onStageTouchStart}
        onTouchEnd={onStageTouchEnd}
      >
        <div ref={parallaxWrapRef} className="will-change-transform">
          <div
            ref={stageRef}
            key={slide.transition === 'morph' ? `morph-stage-${replayKey}` : `${slide.id}-${replayKey}`}
            className={`relative overflow-hidden shadow-[0_32px_90px_rgba(0,0,0,0.78)] ${transitionClass}`}
            style={{
              width: STAGE_WIDTH,
              height: STAGE_HEIGHT,
              transform: `scale(${scale})`,
              transformOrigin: 'center center',
              backgroundColor: slide.background || theme.bg,
            }}
          >
            {slide.elements.map((el, elIdx) => {
              const hasExplicitEntrance = Boolean(el.entrance && el.entrance !== 'none');
              const entranceClass =
                slide.transition !== 'morph' && hasExplicitEntrance
                  ? `el-enter-${el.entrance}`
                  : '';
              const delayMs =
                el.entranceDelay !== undefined && el.entranceDelay > 0
                  ? el.entranceDelay
                  : hasExplicitEntrance
                  ? Math.min(360, elIdx * 52)
                  : 0;
              const kenBurns = el.type === 'image' && Boolean(el.src) ? 'el-kenburns' : '';
              const emphasisClass =
                !exiting && el.emphasis && el.emphasis !== 'none'
                  ? `el-emphasis-${el.emphasis}`
                  : '';
              const exitClass =
                exiting && el.exit && el.exit !== 'none' ? `el-exit-${el.exit}` : '';

              return (
                <div
                  key={el.id}
                  ref={(node) => {
                    elRefs.current[el.id] = node;
                  }}
                  className={`${entranceClass} ${emphasisClass} ${exitClass} ${kenBurns}`.trim()}
                  style={{
                    position: 'absolute',
                    left: el.x,
                    top: el.y,
                    width: el.w,
                    height: el.h,
                    opacity: el.opacity ?? 1,
                    transform: el.rotation ? `rotate(${el.rotation}deg)` : undefined,
                    animationDelay: delayMs ? `${delayMs}ms` : undefined,
                    animationDuration:
                      entranceClass && el.entranceDuration
                        ? `${el.entranceDuration}ms`
                        : undefined,
                  }}
                >
                  <SlideElementView element={el} theme={theme} interactive />
                </div>
              );
            })}

            {/* Subtle watermark on Free plan */}
            {!settings.isPro && (
              <div
                className="pointer-events-none absolute bottom-4 right-6 select-none text-[12px] tracking-wide opacity-45"
                style={{ color: theme.textMuted }}
              >
                Made with MikuPoint
              </div>
            )}
          </div>
        </div>

        {/* Blackout overlay (B) */}
        {blackout && (
          <div
            onClick={() => setBlackout(false)}
            className="absolute inset-0 z-30 flex cursor-pointer items-center justify-center bg-black text-[13px] text-white/35"
          >
            Nhấn B hoặc nhấp chuột để quay lại slide
          </div>
        )}

        {/* Grid overview overlay (G) */}
        {showGrid && (
          <div className="animate-ui-fade-up absolute inset-0 z-40 overflow-y-auto bg-[#070707]/95 p-8 backdrop-blur-xl">
            <div className="mx-auto max-w-[1160px]">
              <div className="mb-6 flex items-center justify-between">
                <h3 className="text-[18px] font-semibold">Tổng quan ({deck.slides.length} slide)</h3>
                <button
                  onClick={() => setShowGrid(false)}
                  className="rounded-lg border border-white/10 px-3 py-1.5 text-[12.5px] hover:bg-white/10"
                >
                  Đóng (G)
                </button>
              </div>
              <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-4">
                {deck.slides.map((s, i) => (
                  <button
                    key={s.id}
                    onClick={() => goTo(i)}
                    className={`group overflow-hidden rounded-xl border text-left transition active:scale-[0.98] ${
                      i === index
                        ? 'border-[#38bdf8] ring-2 ring-[#38bdf8]/30'
                        : 'border-white/10 hover:border-white/35'
                    }`}
                  >
                    <div
                      className="relative aspect-video w-full overflow-hidden"
                      style={{ backgroundColor: s.background || theme.bg }}
                    >
                      <div
                        className="pointer-events-none origin-top-left"
                        style={{
                          width: STAGE_WIDTH,
                          height: STAGE_HEIGHT,
                          transform: 'scale(0.21)',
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
                    <div className="flex items-center justify-between bg-[#121212] px-3 py-2 text-[11.5px]">
                      <span className="truncate font-medium">{s.title}</span>
                      <span className="text-[#7e7e7e]">{i + 1}</span>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Table of contents overlay (M) */}
        {showToc && (
          <div
            className="absolute inset-0 z-40 flex justify-start bg-black/55 backdrop-blur-sm"
            onClick={() => setShowToc(false)}
          >
            <aside
              className="animate-ui-fade-up flex h-full w-[360px] max-w-[88vw] flex-col border-r border-white/10 bg-[#0B0B0B]/95 p-5 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between border-b border-[#1F1F1F] pb-3">
                <div>
                  <div className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: theme.accent }}>
                    Mục lục
                  </div>
                  <div className="mt-0.5 text-[14px] font-medium text-[#f5f5f5]">
                    {deck.title}
                    <span className="ml-2 font-mono text-[11px] text-[#7e7e7e]">{deck.slides.length} slide</span>
                  </div>
                </div>
                <button
                  onClick={() => setShowToc(false)}
                  className="rounded-lg p-1.5 text-[#8a8a8a] hover:bg-white/10 hover:text-white"
                  title="Đóng (Esc)"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="mt-3 flex-1 space-y-1 overflow-y-auto pr-1">
                {deck.slides.map((s, i) => {
                  const active = i === index;
                  return (
                    <button
                      key={s.id}
                      onClick={() => goTo(i)}
                      className={`flex w-full items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition ${
                        active
                          ? 'border-white/20 bg-white/10 text-white'
                          : 'border-transparent text-[#b8b8b8] hover:border-white/10 hover:bg-white/5 hover:text-white'
                      }`}
                    >
                      <span
                        className="w-6 shrink-0 font-mono text-[11px]"
                        style={{ color: active ? theme.accent : undefined }}
                      >
                        {String(i + 1).padStart(2, '0')}
                      </span>
                      <span className="min-w-0 flex-1 truncate text-[13px] font-medium">{s.title}</span>
                      {s.transition === 'morph' && (
                        <span className="shrink-0 rounded bg-[#d97757]/20 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-[#eab19c]">
                          Morph
                        </span>
                      )}
                      {active && (
                        <span
                          className="h-1.5 w-1.5 shrink-0 rounded-full"
                          style={{ backgroundColor: theme.accent }}
                        />
                      )}
                    </button>
                  );
                })}
              </div>
              <div className="mt-3 border-t border-[#1F1F1F] pt-3 text-[11.5px] leading-relaxed text-[#737373]">
                Nhấn <strong>M</strong> để đóng/mở mục lục · <strong>A</strong> tự chạy 12 giây/slide
              </div>
            </aside>
          </div>
        )}

        {/* Bottom floating Apple frosted-glass presenter HUD */}
        <div className="fixed bottom-5 left-1/2 z-20 flex -translate-x-1/2 items-center gap-1 rounded-full border border-white/15 bg-[#111111]/80 px-2.5 py-1.5 text-[12.5px] shadow-2xl backdrop-blur-xl transition hover:bg-[#171717]/90">
          <button
            onClick={() => setShowToc((v) => !v)}
            className={`rounded-full p-1.5 transition active:scale-95 ${
              showToc ? 'bg-white/15 text-white' : 'text-[#d7d7d7] hover:bg-white/10'
            }`}
            title="Mục lục (M)"
          >
            <List className="h-4 w-4" />
          </button>
          <button
            onClick={() => goTo(index - 1)}
            disabled={index === 0}
            className="rounded-full p-1.5 text-[#d7d7d7] transition hover:bg-white/10 active:scale-95 disabled:opacity-30"
            title="Slide trước (←)"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span className="min-w-[54px] whitespace-nowrap text-center font-mono text-[12px] text-[#f0f0f0]">
            {index + 1} / {deck.slides.length}
          </span>
          <button
            onClick={() => goTo(index + 1)}
            disabled={index === deck.slides.length - 1}
            className="rounded-full p-1.5 text-[#d7d7d7] transition hover:bg-white/10 active:scale-95 disabled:opacity-30"
            title="Slide sau (→)"
          >
            <ChevronRight className="h-4 w-4" />
          </button>

          <button
            onClick={toggleAutoPlay}
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1.5 text-[11.5px] font-medium transition active:scale-95 ${
              autoPlay ? 'bg-white/15 text-white' : 'text-[#b8b8b8] hover:bg-white/10'
            }`}
            title="Tự chạy 12 giây / slide (A)"
          >
            {autoPlay ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            <span className="hidden whitespace-nowrap md:inline">{autoPlay ? 'Dừng' : 'Tự chạy'}</span>
          </button>

          <span className="mx-1 h-4 w-[1px] bg-white/10" />

          <button
            onClick={toggleTimer}
            className="flex items-center gap-1 whitespace-nowrap rounded-full px-1.5 py-1 font-mono text-[11.5px] text-[#a3a3a3] transition hover:bg-white/10"
            title={timerRunning ? 'Tạm dừng đồng hồ (T)' : 'Tiếp tục đồng hồ (T)'}
          >
            <Clock className="h-3 w-3" />
            {mm}:{ss}
            {!timerRunning && <Pause className="h-3 w-3 text-amber-300" />}
          </button>

          <span className="mx-1 h-4 w-[1px] bg-white/10" />

          {/* Cursor mode selector (L) */}
          <div className="relative">
            <button
              onClick={() => setCursorMenuOpen((v) => !v)}
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1.5 text-[11.5px] font-medium transition active:scale-95 ${
                cursorMode !== 'default'
                  ? 'bg-white/15 text-white'
                  : 'text-[#b8b8b8] hover:bg-white/10'
              }`}
              title="Chế độ con trỏ trình chiếu (L)"
            >
              {cursorMode === 'laser' ? (
                <Radio className="h-3.5 w-3.5" style={{ color: theme.accent }} />
              ) : cursorMode === 'spotlight' ? (
                <SunMedium className="h-3.5 w-3.5 text-amber-300" />
              ) : cursorMode === 'quints' ? (
                <Sparkles className="h-3.5 w-3.5" style={{ color: CHARACTERS[activeSister].accent }} />
              ) : (
                <MousePointer2 className="h-3.5 w-3.5" />
              )}
              <span className="hidden whitespace-nowrap sm:inline">
                {cursorMode === 'quints'
                  ? CHARACTERS[activeSister].name
                  : CURSOR_MODES.find((m) => m.id === cursorMode)?.label}
              </span>
            </button>

            {cursorMenuOpen && (
              <>
                <div className="fixed inset-0 z-10" onClick={() => setCursorMenuOpen(false)} />
                <div className="animate-ui-pop-in absolute bottom-full left-1/2 z-30 mb-2.5 w-[188px] -translate-x-1/2 overflow-hidden rounded-xl border border-white/15 bg-[#141414]/95 p-1 shadow-2xl backdrop-blur-xl">
                  <div className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-[#7e7e7e]">
                    Con trỏ (phím L)
                  </div>
                  {CURSOR_MODES.map((m) => {
                    const active = cursorMode === m.id;
                    const locked = Boolean(m.isPro && !settings.isPro && deck.id !== 'demo-quints-themes');
                    return (
                      <button
                        key={m.id}
                        onClick={() => selectCursorMode(m.id)}
                        className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-[12px] transition ${
                          active ? 'bg-white/15 text-white' : 'text-[#c9c9c9] hover:bg-white/10'
                        }`}
                      >
                        <span className="whitespace-nowrap">{m.label}</span>
                        {locked && <Lock className="h-3 w-3 text-[#d97757]" />}
                      </button>
                    );
                  })}
                </div>
              </>
            )}
          </div>

          <button
            onClick={replayAnimation}
            className="rounded-full p-1.5 text-[#b8b8b8] transition hover:bg-white/10 active:scale-95"
            title="Phát lại hiệu ứng (R)"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
          <button
            onClick={() => setShowNotes((v) => !v)}
            className={`rounded-full p-1.5 transition active:scale-95 ${
              showNotes ? 'bg-white/15 text-white' : 'text-[#b8b8b8] hover:bg-white/10'
            }`}
            title="Ghi chú diễn giả (N)"
          >
            <StickyNote className="h-3.5 w-3.5" />
          </button>
          <button
            onClick={() => setShowGrid((v) => !v)}
            className={`rounded-full p-1.5 transition active:scale-95 ${
              showGrid ? 'bg-white/15 text-white' : 'text-[#b8b8b8] hover:bg-white/10'
            }`}
            title="Tổng quan slide (G)"
          >
            <LayoutGrid className="h-3.5 w-3.5" />
          </button>
          <button
            onClick={() => setBlackout((v) => !v)}
            className={`rounded-full p-1.5 transition active:scale-95 ${
              blackout ? 'bg-white/20 text-white' : 'text-[#b8b8b8] hover:bg-white/10'
            }`}
            title="Màn hình đen (B)"
          >
            <Moon className="h-3.5 w-3.5" />
          </button>
          <button
            onClick={requestFullscreen}
            className="rounded-full p-1.5 text-[#b8b8b8] transition hover:bg-white/10 active:scale-95"
            title="Toàn màn hình"
          >
            <Maximize2 className="h-3.5 w-3.5" />
          </button>
          <button
            onClick={onExit}
            className="ml-0.5 rounded-full p-1.5 text-[#d7d7d7] transition hover:bg-rose-500/20 hover:text-rose-300 active:scale-95"
            title="Thoát (Esc)"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Bottom progress bar */}
        <div className="fixed bottom-0 left-0 right-0 z-30 h-[3px] bg-white/10">
          <div
            className="h-full transition-all duration-500"
            style={{
              width: `${progressPct}%`,
              backgroundColor: theme.accent,
              transitionTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)',
            }}
          />
        </div>
      </div>

      {/* Presenter Cockpit: Speaker Notes + Timer + Next-slide preview (N) */}
      {showNotes && (
        <aside className="animate-ui-fade-up flex h-full w-[340px] shrink-0 flex-col border-l border-[#1F1F1F] bg-[#0B0B0B] p-5">
          <div className="flex items-center justify-between border-b border-[#1F1F1F] pb-3">
            <div className="min-w-0">
              <div className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: theme.accent }}>
                Ghi chú diễn giả
              </div>
              <div className="mt-0.5 truncate text-[14px] font-medium text-[#f5f5f5]">{slide.title}</div>
            </div>
            <button
              onClick={() => setShowNotes(false)}
              className="rounded-lg p-1.5 text-[#8a8a8a] hover:bg-white/10 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Cockpit timer */}
          <div className="mt-4 flex items-center justify-between gap-2 rounded-xl border border-[#1F1F1F] bg-[#121212] px-3.5 py-2.5">
            <div>
              <div className="text-[10px] uppercase tracking-wider text-[#7e7e7e]">Tổng thời gian</div>
              <div className="font-mono text-[24px] font-semibold leading-tight tabular-nums" style={{ color: theme.accent }}>
                {mm}:{ss}
              </div>
            </div>
            <div className="text-right">
              <div className="text-[10px] uppercase tracking-wider text-[#7e7e7e]">Slide này</div>
              <div className="font-mono text-[14px] font-medium tabular-nums text-[#d7d7d7]">
                {formatClock(slideElapsedSec)}
              </div>
              <div className="mt-0.5 text-[10px] text-[#7e7e7e]">
                Slide {index + 1} / {deck.slides.length}
              </div>
            </div>
            <div className="flex items-center gap-1">
              <button
                onClick={toggleTimer}
                className="rounded-lg border border-[#2A2A2A] p-2 text-[#d7d7d7] transition hover:border-white/25 hover:bg-white/10 hover:text-white active:scale-95"
                title={timerRunning ? 'Tạm dừng đồng hồ (T)' : 'Tiếp tục đồng hồ (T)'}
              >
                {timerRunning ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              </button>
              <button
                onClick={resetTimer}
                className="rounded-lg border border-[#2A2A2A] p-2 text-[#d7d7d7] transition hover:border-white/25 hover:bg-white/10 hover:text-white active:scale-95"
                title="Đặt lại đồng hồ"
              >
                <TimerReset className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <div className="mt-4 flex-1 overflow-y-auto pr-0.5">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-[#7e7e7e]">Lời dẫn</div>
            <div className="mt-1.5 whitespace-pre-wrap text-[15px] leading-relaxed text-[#d7d7d7]">
              {slide.notes?.trim() || 'Slide này chưa có ghi chú diễn giả.'}
            </div>

            {/* Next slide preview */}
            <div className="mt-6">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-[#7e7e7e]">Slide tiếp theo</span>
                {nextSlide && (
                  <span className="font-mono text-[10.5px] text-[#7e7e7e]">
                    {index + 2} / {deck.slides.length}
                  </span>
                )}
              </div>
              {nextSlide ? (
                <button
                  onClick={() => goTo(index + 1)}
                  className="group block w-full overflow-hidden rounded-xl border border-[#262626] text-left transition hover:border-white/30 active:scale-[0.985]"
                  title="Chuyển tới slide tiếp theo"
                >
                  <ScaledSlide slide={nextSlide} theme={theme} />
                  <div className="flex items-center justify-between gap-2 bg-[#121212] px-3 py-2">
                    <span className="truncate text-[12px] font-medium text-[#e5e5e5]">{nextSlide.title}</span>
                    {nextSlide.transition === 'morph' && (
                      <span className="shrink-0 rounded bg-[#d97757]/20 px-1.5 py-0.5 text-[9.5px] font-semibold uppercase tracking-wider text-[#eab19c]">
                        Morph
                      </span>
                    )}
                  </div>
                </button>
              ) : (
                <div className="rounded-xl border border-dashed border-[#262626] px-3 py-6 text-center text-[12px] text-[#7e7e7e]">
                  Bạn đang ở slide cuối cùng — sẵn sàng cho phần hỏi đáp.
                </div>
              )}
            </div>

            {nextSlide?.notes?.trim() && (
              <div className="mt-4 rounded-xl border border-[#1F1F1F] bg-[#111111] px-3.5 py-3">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-[#7e7e7e]">
                  Ghi chú slide kế
                </div>
                <div className="mt-1 line-clamp-4 whitespace-pre-wrap text-[12.5px] leading-relaxed text-[#a3a3a3]">
                  {nextSlide.notes.trim()}
                </div>
              </div>
            )}
          </div>

          <div className="mt-4 border-t border-[#1F1F1F] pt-3 text-[11.5px] leading-relaxed text-[#737373]">
            ← → chuyển · M mục lục · A tự chạy · L con trỏ · R phát lại · N ghi chú · T đồng hồ · G lưới · B màn đen · Esc thoát
          </div>
        </aside>
      )}
    </div>
  );
}
