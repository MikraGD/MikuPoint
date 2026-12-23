import { useEffect, useRef, useState } from 'react';
import { CursorMode, QuintId } from '../types/deck';
import { CHARACTERS } from './ui/CharacterAvatar';

interface PresenterCursorProps {
  mode: CursorMode;
  accentColor: string;
  activeSister: QuintId;
}

interface Ripple {
  id: number;
  x: number;
  y: number;
  color: string;
}

const TRAIL_COUNT = 9;

export function PresenterCursor({ mode, accentColor, activeSister }: PresenterCursorProps) {
  const [radius, setRadius] = useState(145);
  const [showRadiusPill, setShowRadiusPill] = useState(false);
  const [ripples, setRipples] = useState<Ripple[]>([]);

  const dotRef = useRef<HTMLDivElement>(null);
  const spotlightRef = useRef<HTMLDivElement>(null);
  const trailRefs = useRef<(HTMLDivElement | null)[]>([]);
  const radiusTimerRef = useRef<number | null>(null);
  const radiusRef = useRef(radius);
  radiusRef.current = radius;

  const sister = CHARACTERS[activeSister];
  const activeColor = mode === 'quints' ? sister.accent : accentColor;

  // Toggle body/root cursor visibility cleanly
  useEffect(() => {
    if (mode === 'laser' || mode === 'quints') {
      document.body.style.cursor = 'none';
    } else {
      document.body.style.cursor = '';
    }
    return () => {
      document.body.style.cursor = '';
    };
  }, [mode]);

  // 60fps requestAnimationFrame lerp engine using pure transform: translate3d
  useEffect(() => {
    if (mode === 'default') return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    let targetX = window.innerWidth / 2;
    let targetY = window.innerHeight / 2;
    let curX = targetX;
    let curY = targetY;
    const trail = Array.from({ length: TRAIL_COUNT }, () => ({ x: targetX, y: targetY }));

    const onMove = (e: PointerEvent) => {
      targetX = e.clientX;
      targetY = e.clientY;
    };

    const onWheel = (e: WheelEvent) => {
      if (mode !== 'spotlight') return;
      const delta = e.deltaY < 0 ? 18 : -18;
      setRadius((r) => {
        const next = Math.max(70, Math.min(340, r + delta));
        radiusRef.current = next;
        return next;
      });
      setShowRadiusPill(true);
      if (radiusTimerRef.current) window.clearTimeout(radiusTimerRef.current);
      radiusTimerRef.current = window.setTimeout(() => setShowRadiusPill(false), 950);
    };

    let rafId = 0;
    const ease = prefersReduced ? 1 : mode === 'spotlight' ? 0.3 : 0.24;

    const tick = () => {
      curX += (targetX - curX) * ease;
      curY += (targetY - curY) * ease;

      if (dotRef.current) {
        dotRef.current.style.transform = `translate3d(${curX}px, ${curY}px, 0) translate3d(-50%, -50%, 0)`;
      }

      if (spotlightRef.current && mode === 'spotlight') {
        const r = radiusRef.current;
        spotlightRef.current.style.background = `radial-gradient(circle ${r}px at ${curX}px ${curY}px, rgba(0,0,0,0) 0%, rgba(0,0,0,0) 76%, rgba(0,0,0,0.62) 100%)`;
      }

      if (mode === 'laser' && !prefersReduced) {
        for (let i = TRAIL_COUNT - 1; i > 0; i--) {
          trail[i].x += (trail[i - 1].x - trail[i].x) * 0.42;
          trail[i].y += (trail[i - 1].y - trail[i].y) * 0.42;
        }
        trail[0].x += (curX - trail[0].x) * 0.55;
        trail[0].y += (curY - trail[0].y) * 0.55;

        for (let i = 0; i < TRAIL_COUNT; i++) {
          const el = trailRefs.current[i];
          if (!el) continue;
          const t = 1 - i / TRAIL_COUNT;
          el.style.transform = `translate3d(${trail[i].x}px, ${trail[i].y}px, 0) translate3d(-50%, -50%, 0) scale(${0.45 + t * 0.55})`;
          el.style.opacity = String(t * 0.48);
        }
      }

      rafId = window.requestAnimationFrame(tick);
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('wheel', onWheel, { passive: true });
    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('wheel', onWheel);
      window.cancelAnimationFrame(rafId);
      if (radiusTimerRef.current) window.clearTimeout(radiusTimerRef.current);
    };
  }, [mode]);

  // Subtle expanding ripple on left-click (works across ALL modes including Interactive Blocks)
  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    let seq = 1;
    const onDown = (e: PointerEvent) => {
      if (e.button !== 0) return;
      const id = seq++;
      setRipples((prev) => [...prev.slice(-4), { id, x: e.clientX, y: e.clientY, color: activeColor }]);
      window.setTimeout(() => {
        setRipples((prev) => prev.filter((r) => r.id !== id));
      }, 540);
    };

    window.addEventListener('pointerdown', onDown, { passive: true });
    return () => window.removeEventListener('pointerdown', onDown);
  }, [activeColor]);

  return (
    <div className="pointer-events-none fixed inset-0 z-[120] overflow-hidden" aria-hidden="true">
      {/* Spotlight dimming mask */}
      {mode === 'spotlight' && (
        <div
          ref={spotlightRef}
          className="pointer-events-none fixed inset-0"
          style={{
            background: `radial-gradient(circle ${radius}px at 50% 50%, rgba(0,0,0,0) 0%, rgba(0,0,0,0) 76%, rgba(0,0,0,0.62) 100%)`,
          }}
        />
      )}

      {/* Spotlight radius readout pill when scrolling */}
      {mode === 'spotlight' && showRadiusPill && (
        <div className="fixed left-1/2 top-5 -translate-x-1/2 rounded-full border border-white/15 bg-black/75 px-3.5 py-1 font-mono text-[12px] text-white/90 backdrop-blur-md">
          Vùng sáng: {radius}px (cuộn để chỉnh)
        </div>
      )}

      {/* Laser fading trail */}
      {mode === 'laser' &&
        Array.from({ length: TRAIL_COUNT }).map((_, i) => (
          <div
            key={i}
            ref={(el) => {
              trailRefs.current[i] = el;
            }}
            className="pointer-events-none fixed left-0 top-0 h-3 w-3 rounded-full will-change-transform"
            style={{
              backgroundColor: accentColor,
              boxShadow: `0 0 10px ${accentColor}`,
              opacity: 0,
            }}
          />
        ))}

      {/* Laser glowing dot */}
      {mode === 'laser' && (
        <div
          ref={dotRef}
          className="pointer-events-none fixed left-0 top-0 h-3.5 w-3.5 rounded-full will-change-transform"
          style={{
            backgroundColor: '#ffffff',
            boxShadow: `0 0 0 3px ${accentColor}, 0 0 18px 5px ${accentColor}cc, 0 0 34px 8px ${accentColor}66`,
          }}
        />
      )}

      {/* Stylized 5-sister themed cursor ring (Pro) */}
      {mode === 'quints' && (
        <div
          ref={dotRef}
          className="pointer-events-none fixed left-0 top-0 flex h-11 w-11 items-center justify-center will-change-transform"
        >
          {/* Outer glowing ring */}
          <div
            className="absolute inset-0 rounded-full"
            style={{
              border: `2px solid ${sister.accent}`,
              boxShadow: `0 0 16px ${sister.accent}88, inset 0 0 10px ${sister.accentSecondary}44`,
            }}
          />

          {/* Sister-specific signature accent detail */}
          {activeSister === 'miku' && (
            <svg viewBox="0 0 44 44" className="absolute inset-0 h-full w-full">
              <path d="M9 24 A13 13 0 0 1 35 24" fill="none" stroke={sister.accentSecondary} strokeWidth="2" strokeLinecap="round" />
              <rect x="6" y="21" width="4" height="7" rx="2" fill={sister.accent} />
              <rect x="34" y="21" width="4" height="7" rx="2" fill={sister.accent} />
            </svg>
          )}
          {activeSister === 'nino' && (
            <svg viewBox="0 0 44 44" className="absolute -top-2 h-5 w-7">
              <path d="M14 10 C8 2 4 10 12 12 C6 16 10 20 14 13 C18 20 22 16 16 12 C24 10 20 2 14 10 Z" fill={sister.accentSecondary} opacity="0.9" />
            </svg>
          )}
          {activeSister === 'ichika' && (
            <span
              className="absolute -bottom-1 -right-0.5 h-3 w-3 rounded-full border border-white/80"
              style={{ backgroundColor: sister.accentSecondary, boxShadow: `0 0 8px ${sister.accent}` }}
            />
          )}
          {activeSister === 'yotsuba' && (
            <div
              className="absolute -inset-1.5 rounded-full opacity-70"
              style={{ border: `1.5px dashed ${sister.accentSecondary}` }}
            />
          )}
          {activeSister === 'itsuki' && (
            <>
              <span
                className="absolute -left-1 -top-1 text-[11px] leading-none"
                style={{ color: '#fbbf24', textShadow: `0 0 6px ${sister.accent}` }}
              >
                ★
              </span>
              <span
                className="absolute -right-1 -top-1 text-[9px] leading-none"
                style={{ color: '#fbbf24', textShadow: `0 0 6px ${sister.accent}` }}
              >
                ★
              </span>
            </>
          )}

          {/* Crisp center pointer dot */}
          <span
            className="h-2.5 w-2.5 rounded-full"
            style={{
              backgroundColor: '#ffffff',
              boxShadow: `0 0 0 2px ${sister.accent}`,
            }}
          />
        </div>
      )}

      {/* Expanding left-click ripple rings */}
      {ripples.map((r) => (
        <div
          key={r.id}
          className="cursor-ripple pointer-events-none fixed h-10 w-10 rounded-full"
          style={{
            left: r.x,
            top: r.y,
            border: `2px solid ${r.color}`,
            boxShadow: `0 0 12px ${r.color}88`,
          }}
        />
      ))}
    </div>
  );
}
