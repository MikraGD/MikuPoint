import { useState } from 'react';
import { MapPin } from 'lucide-react';
import { MapRegionData, ThemePalette } from '../../types/deck';
import { getFontStack } from '../../data/themes';

interface InteractiveMapProps {
  title: string;
  subtitle?: string;
  regions: MapRegionData[];
  theme: ThemePalette;
  interactive?: boolean;
}

/** Stylized, clean SVG map silhouettes representing key Southeast Asian countries */
const MAP_SHAPES: Record<string, { path: string; cx: number; cy: number; label: string }> = {
  th: {
    path: 'M148 112 L195 108 L215 148 L206 196 L186 226 L186 270 L166 266 L158 214 L132 162 Z',
    cx: 175,
    cy: 174,
    label: 'Thái Lan',
  },
  vn: {
    path: 'M222 86 L258 92 L266 130 L282 178 L280 226 L254 252 L238 240 L248 208 L242 168 L224 134 Z',
    cx: 256,
    cy: 162,
    label: 'Việt Nam',
  },
  ph: {
    path: 'M370 112 L396 106 L410 156 L422 206 L414 250 L388 242 L378 192 L364 150 Z',
    cx: 394,
    cy: 176,
    label: 'Philippines',
  },
  sg: {
    path: 'M186 300 C196 292 214 292 220 304 C216 318 194 322 186 308 Z',
    cx: 204,
    cy: 304,
    label: 'Singapore',
  },
  id: {
    path: 'M112 316 L182 332 L254 342 L338 336 L396 322 L404 348 L334 366 L246 372 L166 362 L98 342 Z',
    cx: 254,
    cy: 350,
    label: 'Indonesia',
  },
};

export function InteractiveMap({ title, subtitle, regions, theme, interactive = true }: InteractiveMapProps) {
  const [selectedId, setSelectedId] = useState<string>(regions[0]?.id ?? 'vn');
  const active = regions.find((r) => r.id === selectedId) ?? regions[0];

  return (
    <div
      className="flex h-full w-full overflow-hidden rounded-[inherit] border"
      style={{
        backgroundColor: theme.surface,
        borderColor: theme.border,
        color: theme.text,
      }}
    >
      {/* Left SVG Map Canvas */}
      <div
        className="relative flex flex-[1.2] flex-col justify-between p-6"
        style={{ backgroundColor: theme.surfaceAlt }}
      >
        <div>
          <div className="flex items-center gap-2 text-[12px] font-semibold uppercase tracking-[0.14em]" style={{ color: theme.accent }}>
            <MapPin className="h-3.5 w-3.5" />
            <span>{title}</span>
          </div>
          {subtitle && (
            <p className="mt-1 text-[13px]" style={{ color: theme.textMuted }}>
              {subtitle}
            </p>
          )}
        </div>

        <svg viewBox="0 0 490 420" className="my-2 h-full max-h-[340px] w-full select-none">
          {/* Subtle ocean latitude/longitude grid */}
          <defs>
            <pattern id="map-grid" width="40" height="40" patternUnits="userSpaceOnUse">
              <path d="M 40 0 L 0 0 0 40" fill="none" stroke={theme.border} strokeWidth="0.6" opacity="0.55" />
            </pattern>
          </defs>
          <rect width="490" height="420" rx="14" fill="url(#map-grid)" />

          {/* Subtle maritime dashed route through Malacca */}
          <path
            d="M84 260 Q 170 308 228 296 T 346 218"
            fill="none"
            stroke={theme.accentSecondary}
            strokeWidth="1.5"
            strokeDasharray="5 5"
            opacity="0.55"
          />

          {/* Interactive country silhouettes */}
          {regions.map((region) => {
            const shape = MAP_SHAPES[region.id];
            if (!shape) return null;
            const isSelected = region.id === selectedId;
            return (
              <g
                key={region.id}
                onClick={(e) => {
                  if (!interactive) return;
                  e.stopPropagation();
                  setSelectedId(region.id);
                }}
                style={{ cursor: interactive ? 'pointer' : 'default' }}
              >
                <path
                  d={shape.path}
                  fill={isSelected ? theme.accent : theme.bg}
                  fillOpacity={isSelected ? 0.92 : 0.72}
                  stroke={isSelected ? theme.accent : theme.textMuted}
                  strokeWidth={isSelected ? 2.5 : 1.2}
                  style={{ transition: 'fill 180ms ease, stroke 180ms ease' }}
                />
                <circle
                  cx={shape.cx}
                  cy={shape.cy}
                  r={isSelected ? 6 : 4}
                  fill={isSelected ? theme.accentText : theme.accent}
                />
                <text
                  x={shape.cx}
                  y={shape.cy + (region.id === 'sg' ? -12 : 20)}
                  textAnchor="middle"
                  fontSize="12"
                  fontWeight={isSelected ? 700 : 500}
                  fill={theme.text}
                  style={{ fontFamily: "'Be Vietnam Pro', sans-serif", pointerEvents: 'none' }}
                >
                  {shape.label}
                </text>
              </g>
            );
          })}
        </svg>

        {/* Quick region pills */}
        <div className="flex flex-wrap gap-1.5">
          {regions.map((r) => {
            const isSel = r.id === selectedId;
            return (
              <button
                key={r.id}
                type="button"
                onClick={(e) => {
                  if (!interactive) return;
                  e.stopPropagation();
                  setSelectedId(r.id);
                }}
                className="rounded-full border px-3 py-1 text-[12px] font-medium transition"
                style={{
                  backgroundColor: isSel ? theme.accent : 'transparent',
                  color: isSel ? theme.accentText : theme.text,
                  borderColor: isSel ? theme.accent : theme.border,
                }}
              >
                {r.name}
              </button>
            );
          })}
        </div>
      </div>

      {/* Right Info Panel */}
      {active && (
        <div className="flex flex-1 flex-col justify-between p-8">
          <div>
            <span
              className="inline-block rounded-full px-3 py-1 text-[11px] font-semibold uppercase tracking-wider"
              style={{ backgroundColor: `${theme.accent}20`, color: theme.accent }}
            >
              Đang chọn
            </span>
            <h3
              className="mt-4 text-[40px] font-semibold leading-tight"
              style={{ fontFamily: getFontStack(theme.headingFont), color: theme.text }}
            >
              {active.name}
            </h3>
            <p className="mt-4 text-[17px] leading-[1.65]" style={{ color: theme.textMuted }}>
              {active.highlight}
            </p>
          </div>

          <div
            className="grid grid-cols-3 gap-3 rounded-2xl border p-4"
            style={{ backgroundColor: theme.bg, borderColor: theme.border }}
          >
            <div>
              <div className="text-[11px] uppercase tracking-wider" style={{ color: theme.textMuted }}>
                Thủ đô
              </div>
              <div className="mt-1 text-[15px] font-semibold" style={{ color: theme.text }}>
                {active.capital}
              </div>
            </div>
            <div>
              <div className="text-[11px] uppercase tracking-wider" style={{ color: theme.textMuted }}>
                Diện tích
              </div>
              <div className="mt-1 text-[15px] font-semibold" style={{ color: theme.text }}>
                {active.area}
              </div>
            </div>
            <div>
              <div className="text-[11px] uppercase tracking-wider" style={{ color: theme.textMuted }}>
                Dân số
              </div>
              <div className="mt-1 text-[15px] font-semibold" style={{ color: theme.text }}>
                {active.population}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
