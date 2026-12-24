import React, { useRef, useState } from 'react';
import { MoveHorizontal } from 'lucide-react';
import { CompareSlideData, ThemePalette } from '../../types/deck';

interface BeforeAfterSliderProps {
  data: CompareSlideData;
  theme: ThemePalette;
  interactive?: boolean;
}

/** Stylized vector landscape scenes for Before / After comparisons (100% self-contained) */
function LandscapeScene({ variant, theme }: { variant: 'before' | 'after'; theme: ThemePalette }) {
  if (variant === 'before') {
    return (
      <svg viewBox="0 0 1136 420" preserveAspectRatio="xMidYMid slice" className="h-full w-full">
        <defs>
          <linearGradient id="skyBefore" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#88b8a8" />
            <stop offset="100%" stopColor="#dce9d8" />
          </linearGradient>
        </defs>
        <rect width="1136" height="420" fill="url(#skyBefore)" />
        {/* Sun */}
        <circle cx="910" cy="96" r="44" fill="#fff5d6" opacity="0.88" />
        {/* Distant hills */}
        <path d="M0 245 Q220 155 460 220 T920 198 T1136 240 L1136 420 L0 420 Z" fill="#5e9178" />
        <path d="M0 278 Q280 218 590 268 T1136 250 L1136 420 L0 420 Z" fill="#3f7359" />
        {/* River */}
        <path d="M0 326 Q320 296 640 342 T1136 320 L1136 420 L0 420 Z" fill="#4f92a3" opacity="0.88" />
        {/* Traditional cottages & lush trees */}
        {[140, 210, 290, 410, 520, 690, 790, 930, 1020].map((cx, i) => (
          <g key={i}>
            <rect x={cx - 4} y={248 + (i % 2) * 10} width="8" height="36" fill="#5a4332" />
            <circle cx={cx} cy={238 + (i % 2) * 10} r={22 + (i % 3) * 6} fill={i % 2 === 0 ? '#2b5d46' : '#3a7a56'} />
          </g>
        ))}
        {/* Small houses */}
        <g transform="translate(340, 272)">
          <rect x="0" y="16" width="38" height="22" fill="#efe4d2" />
          <polygon points="-6,16 19,0 44,16" fill={theme.accent} />
        </g>
        <g transform="translate(610, 280)">
          <rect x="0" y="14" width="34" height="20" fill="#efe4d2" />
          <polygon points="-5,14 17,0 39,14" fill={theme.accent} />
        </g>
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 1136 420" preserveAspectRatio="xMidYMid slice" className="h-full w-full">
      <defs>
        <linearGradient id="skyAfter" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#263547" />
          <stop offset="100%" stopColor="#7b8ea1" />
        </linearGradient>
      </defs>
      <rect width="1136" height="420" fill="url(#skyAfter)" />
      {/* Urban skyline */}
      {[
        [60, 148, 62, 200, '#334155'],
        [134, 96, 74, 252, '#1e293b'],
        [222, 170, 56, 178, '#475569'],
        [292, 74, 88, 274, '#0f172a'],
        [394, 128, 72, 220, '#334155'],
        [480, 160, 54, 188, '#475569'],
        [548, 64, 96, 284, '#1e293b'],
        [662, 118, 76, 230, '#334155'],
        [752, 92, 82, 256, '#0f172a'],
        [850, 144, 68, 204, '#475569'],
        [932, 110, 88, 238, '#1e293b'],
        [1032, 152, 68, 196, '#334155'],
      ].map(([x, y, w, h, c], idx) => (
        <g key={idx}>
          <rect x={Number(x)} y={Number(y)} width={Number(w)} height={Number(h)} rx="4" fill={String(c)} />
          {/* Lit windows */}
          <rect x={Number(x) + 12} y={Number(y) + 20} width={Number(w) - 24} height="4" fill="#fcd34d" opacity="0.65" />
          <rect x={Number(x) + 12} y={Number(y) + 38} width={Number(w) - 24} height="4" fill="#93c5fd" opacity="0.5" />
          <rect x={Number(x) + 12} y={Number(y) + 56} width={Number(w) - 24} height="4" fill="#fcd34d" opacity="0.45" />
          <rect x={Number(x) + 12} y={Number(y) + 74} width={Number(w) - 24} height="4" fill="#e2e8f0" opacity="0.35" />
        </g>
      ))}
      {/* Modern bridge & river */}
      <rect x="0" y="330" width="1136" height="90" fill="#1e3a52" />
      <rect x="0" y="302" width="1136" height="16" fill="#94a3b8" />
      <path d="M220 302 Q420 218 620 302" fill="none" stroke="#e2e8f0" strokeWidth="3" opacity="0.7" />
      <path d="M620 302 Q820 218 1020 302" fill="none" stroke="#e2e8f0" strokeWidth="3" opacity="0.7" />
      {/* Highway lights */}
      {[120, 260, 400, 540, 680, 820, 960].map((lx) => (
        <circle key={lx} cx={lx} cy="306" r="3" fill="#fde68a" />
      ))}
    </svg>
  );
}

export function BeforeAfterSlider({ data, theme, interactive = true }: BeforeAfterSliderProps) {
  const [pos, setPos] = useState(50);
  const containerRef = useRef<HTMLDivElement>(null);
  const draggingRef = useRef(false);

  const updateFromClientX = (clientX: number) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;
    const pct = Math.max(4, Math.min(96, ((clientX - rect.left) / rect.width) * 100));
    setPos(pct);
  };

  const handlePointerDown = (e: React.PointerEvent) => {
    if (!interactive) return;
    e.stopPropagation();
    draggingRef.current = true;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    updateFromClientX(e.clientX);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!draggingRef.current) return;
    e.stopPropagation();
    updateFromClientX(e.clientX);
  };

  const handlePointerUp = () => {
    draggingRef.current = false;
  };

  return (
    <div
      className="flex h-full w-full flex-col overflow-hidden rounded-[inherit] border"
      style={{ backgroundColor: theme.surface, borderColor: theme.border, color: theme.text }}
    >
      {/* Visual split viewport */}
      <div
        ref={containerRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className="relative flex-1 touch-none select-none overflow-hidden"
        style={{ cursor: interactive ? 'ew-resize' : 'default' }}
      >
        {/* After layer (full base) */}
        <div className="absolute inset-0">
          {data.afterImage ? (
            <img src={data.afterImage} alt={data.afterLabel || 'Sau'} className="h-full w-full select-none object-cover" draggable={false} />
          ) : (
            <LandscapeScene variant="after" theme={theme} />
          )}
        </div>

        {/* Before layer (clipped) */}
        <div
          className="absolute inset-0 overflow-hidden"
          style={{ clipPath: `inset(0 ${100 - pos}% 0 0)` }}
        >
          {data.beforeImage ? (
            <img src={data.beforeImage} alt={data.beforeLabel || 'Trước'} className="h-full w-full select-none object-cover" draggable={false} />
          ) : (
            <LandscapeScene variant="before" theme={theme} />
          )}
        </div>

        {/* Badges */}
        {(data.beforeYear || data.beforeLabel) && (
          <div className="pointer-events-none absolute left-5 top-5 rounded-full bg-black/55 px-3.5 py-1.5 text-[13px] font-semibold text-white backdrop-blur-md">
            {[data.beforeYear, data.beforeLabel].filter(Boolean).join(' · ')}
          </div>
        )}
        {(data.afterYear || data.afterLabel) && (
          <div className="pointer-events-none absolute right-5 top-5 rounded-full bg-black/55 px-3.5 py-1.5 text-[13px] font-semibold text-white backdrop-blur-md">
            {[data.afterYear, data.afterLabel].filter(Boolean).join(' · ')}
          </div>
        )}

        {/* Divider handle */}
        <div
          className="pointer-events-none absolute inset-y-0 w-[3px] bg-white shadow-[0_0_20px_rgba(0,0,0,0.6)]"
          style={{ left: `${pos}%`, transform: 'translateX(-50%)' }}
        >
          <div className="absolute left-1/2 top-1/2 flex h-11 w-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-white bg-[#141413]/85 text-white shadow-xl backdrop-blur-md">
            <MoveHorizontal className="h-5 w-5" />
          </div>
        </div>
      </div>

      {/* Caption row */}
      {(data.beforeCaption || data.afterCaption || ((data.beforeYear || data.beforeLabel) && (data.afterYear || data.afterLabel))) && (
        <div
          className="grid grid-cols-2 gap-6 border-t px-6 py-4"
          style={{ borderColor: theme.border, backgroundColor: theme.surface }}
        >
          <div>
            <div className="text-[12px] font-bold uppercase tracking-wider" style={{ color: theme.accentSecondary }}>
              {[data.beforeYear, data.beforeLabel].filter(Boolean).join(' — ')}
            </div>
            <p className="mt-1 text-[14px] leading-snug" style={{ color: theme.textMuted }}>
              {data.beforeCaption}
            </p>
          </div>
          <div>
            <div className="text-[12px] font-bold uppercase tracking-wider" style={{ color: theme.accent }}>
              {[data.afterYear, data.afterLabel].filter(Boolean).join(' — ')}
            </div>
            <p className="mt-1 text-[14px] leading-snug" style={{ color: theme.textMuted }}>
              {data.afterCaption}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
