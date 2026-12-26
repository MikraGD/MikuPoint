import { wrapCustomInteractiveSrcdoc } from './aiClient';
import {
  ChartBlockData,
  CompareSlideData,
  Deck,
  MapRegionData,
  QuizBlockData,
  Slide,
  SlideElement,
  ThemePalette,
  TimelineBlockData,
} from '../types/deck';
import { getFontStack, getTheme, STAGE_HEIGHT, STAGE_WIDTH } from '../data/themes';
import { getQuizQuestions } from '../data/quizUtils';

function escapeHtml(str: string | undefined): string {
  return (str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function slugifyTitle(title: string): string {
  return (
    title
      .toLowerCase()
      .replace(/[^a-z0-9\u00C0-\u1EF9]+/gi, '-')
      .replace(/^-|-$/g, '') || 'mikupoint-deck'
  );
}

export function downloadJsonDeck(deck: Deck): void {
  const blob = new Blob([JSON.stringify(deck, null, 2)], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${slugifyTitle(deck.title)}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

const numberFormatter = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 2 });

function chartBlockHtml(data: ChartBlockData, theme: ThemePalette): string {
  const items = data.items ?? [];
  const max = Math.max(1, ...items.map((it) => Math.abs(Number(it.value) || 0)));
  const total = items.reduce((sum, it) => sum + (Number(it.value) || 0), 0);

  const bars = items
    .map((item, idx) => {
      const value = Number(item.value) || 0;
      const pct = Math.max(2.5, (Math.abs(value) / max) * 100);
      const barColor = item.color || theme.accent;
      const barOpacity = item.color ? 1 : Math.max(0.42, 1 - idx * 0.11);
      return `<div style="display:flex;align-items:center;gap:16px;">
        <div style="width:186px;flex-shrink:0;text-align:right;font-size:16.5px;font-weight:500;color:${theme.text};white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(item.label)}</div>
        <div style="position:relative;height:34px;flex:1;border-radius:8px;background:${theme.surfaceAlt};overflow:hidden;">
          <div style="position:absolute;top:0;bottom:0;left:0;width:${pct}%;border-radius:8px;background:${barColor};opacity:${barOpacity};"></div>
        </div>
        <div style="width:132px;flex-shrink:0;text-align:right;white-space:nowrap;font-family:'JetBrains Mono',monospace;font-size:18px;font-weight:600;color:${theme.text};">${numberFormatter.format(value)}${
          data.unit
            ? ` <span style="font-size:12.5px;font-weight:500;color:${theme.textMuted};">${escapeHtml(data.unit)}</span>`
            : ''
        }</div>
      </div>`;
    })
    .join('');

  return `<div style="width:100%;height:100%;box-sizing:border-box;display:flex;flex-direction:column;overflow:hidden;border:1px solid ${theme.border};padding:36px;background:${theme.surface};color:${theme.text};font-family:'Be Vietnam Pro',sans-serif;">
    <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:24px;">
      <div style="min-width:0;">
        ${
          data.badge
            ? `<span style="display:inline-block;border-radius:999px;padding:4px 12px;font-size:11.5px;font-weight:700;letter-spacing:0.14em;text-transform:uppercase;background:${theme.accent}1f;color:${theme.accent};">${escapeHtml(data.badge)}</span>`
            : ''
        }
        <div style="margin-top:12px;font-family:${getFontStack(theme.headingFont)};font-size:34px;font-weight:600;line-height:1.2;">${escapeHtml(data.title)}</div>
        ${
          data.subtitle
            ? `<div style="margin-top:6px;font-size:16px;line-height:1.35;color:${theme.textMuted};">${escapeHtml(data.subtitle)}</div>`
            : ''
        }
      </div>
      ${
        data.unit
          ? `<div style="flex-shrink:0;white-space:nowrap;border:1px solid ${theme.border};border-radius:999px;padding:6px 14px;font-size:12px;font-weight:600;letter-spacing:0.12em;text-transform:uppercase;color:${theme.textMuted};">Đơn vị: ${escapeHtml(data.unit)}</div>`
          : ''
      }
    </div>
    <div style="margin-top:28px;flex:1;display:flex;flex-direction:column;justify-content:center;gap:16px;">${bars}</div>
    ${
      items.length > 0
        ? `<div style="margin-top:20px;border-top:1px solid ${theme.border};padding-top:14px;display:flex;justify-content:space-between;font-size:12.5px;color:${theme.textMuted};">
            <span>${items.length} hạng mục</span>
            <span>Tổng: <strong style="font-family:'JetBrains Mono',monospace;font-weight:600;color:${theme.text};">${numberFormatter.format(total)}</strong>${
              data.unit ? ` ${escapeHtml(data.unit)}` : ''
            }</span>
          </div>`
        : ''
    }
  </div>`;
}

function timelineBlockHtml(data: TimelineBlockData, theme: ThemePalette): string {
  const items = data.items ?? [];
  const nodes = items
    .map((item, idx) => {
      const isLast = idx === items.length - 1;
      return `<div style="position:relative;flex:1;min-width:0;display:flex;flex-direction:column;align-items:center;padding:0 8px;text-align:center;">
        <div style="height:34px;display:flex;align-items:center;white-space:nowrap;font-family:'JetBrains Mono',monospace;font-size:15px;font-weight:700;letter-spacing:0.08em;color:${theme.accent};">${escapeHtml(item.time)}</div>
        <div style="position:relative;height:36px;width:100%;display:flex;align-items:center;justify-content:center;">
          ${idx > 0 ? `<span style="position:absolute;right:50%;top:50%;width:50%;height:2px;transform:translateY(-50%);background:${theme.border};"></span>` : ''}
          ${
            !isLast
              ? `<span style="position:absolute;left:50%;top:50%;width:50%;height:2px;transform:translateY(-50%);background:${theme.border};"></span>`
              : ''
          }
          <span style="position:relative;z-index:1;width:15px;height:15px;border-radius:999px;background:${theme.accent};box-shadow:0 0 0 4px ${theme.surface}, 0 0 0 6px ${theme.accent}55;"></span>
        </div>
        <div style="margin-top:16px;width:100%;box-sizing:border-box;border:1px solid ${theme.border};border-radius:16px;padding:12px 14px;background:${theme.surfaceAlt};text-align:left;">
          <div style="font-family:${getFontStack(theme.headingFont)};font-size:19px;font-weight:600;line-height:1.3;color:${theme.text};">${escapeHtml(item.title)}</div>
          ${
            item.description
              ? `<div style="margin-top:6px;font-size:14px;line-height:1.55;color:${theme.textMuted};">${escapeHtml(item.description)}</div>`
              : ''
          }
        </div>
      </div>`;
    })
    .join('');

  return `<div style="width:100%;height:100%;box-sizing:border-box;display:flex;flex-direction:column;overflow:hidden;border:1px solid ${theme.border};padding:36px;background:${theme.surface};color:${theme.text};font-family:'Be Vietnam Pro',sans-serif;">
    <div style="display:flex;align-items:flex-end;justify-content:space-between;gap:24px;">
      <div style="min-width:0;">
        ${
          data.badge
            ? `<span style="display:inline-block;border-radius:999px;padding:4px 12px;font-size:11.5px;font-weight:700;letter-spacing:0.14em;text-transform:uppercase;background:${theme.accent}1f;color:${theme.accent};">${escapeHtml(data.badge)}</span>`
            : ''
        }
        <div style="margin-top:12px;font-family:${getFontStack(theme.headingFont)};font-size:34px;font-weight:600;line-height:1.2;">${escapeHtml(data.title)}</div>
      </div>
      <span style="flex-shrink:0;white-space:nowrap;font-size:12.5px;font-weight:500;letter-spacing:0.14em;text-transform:uppercase;color:${theme.textMuted};">${items.length} cột mốc</span>
    </div>
    <div style="margin-top:32px;flex:1;display:flex;align-items:flex-start;">${nodes}</div>
  </div>`;
}

/* ------------------------------------------------------------------ */
/* Interactive blocks (exported as self-contained HTML + vanilla JS)  */
/* ------------------------------------------------------------------ */

function quizBlockHtml(data: QuizBlockData, theme: ThemePalette, radius: number): string {
  const questions = getQuizQuestions(data);
  const multi = questions.length > 1;
  const first = questions[0];
  const opts = first.options
    .map(
      (o) => `<button type="button" class="mp-quiz-opt" data-opt="${escapeHtml(o.id)}">
        <span class="mp-quiz-badge">${escapeHtml(o.label)}</span>
        <span class="mp-quiz-text">${escapeHtml(o.text)}</span>
        <span class="mp-quiz-mark" aria-hidden="true"></span>
      </button>`
    )
    .join('');
  const safeQuestions = JSON.stringify(questions).replace(/</g, '\\u003c');

  return `<div class="mp-quiz" style="width:100%;height:100%;box-sizing:border-box;border-radius:${radius}px;overflow:hidden;background:${theme.surface};border:1px solid ${theme.border};padding:32px 40px;display:flex;flex-direction:column;justify-content:space-between;color:${theme.text};font-family:'Be Vietnam Pro',sans-serif;">
    <div>
      <div style="display:flex;align-items:center;justify-content:space-between;gap:16px;">
        <span style="display:inline-block;border-radius:999px;padding:5px 14px;font-size:12px;font-weight:700;letter-spacing:0.14em;text-transform:uppercase;background:${theme.accent}1f;color:${theme.accent};">${escapeHtml(
    data.badge || 'QUIZ LỚP HỌC'
  )}</span>
        <div style="display:flex;align-items:center;gap:12px;">
          ${multi ? `<span class="mp-quiz-score" style="border-radius:999px;padding:5px 14px;font:600 12.5px 'JetBrains Mono',monospace;background:${theme.surfaceAlt};color:${theme.text};">Điểm: 0 / ${
    questions.length
  }</span>` : ''}
          <button type="button" class="mp-quiz-reset" style="display:none;background:none;border:1px solid ${theme.border};border-radius:10px;padding:6px 12px;font:500 12.5px 'Be Vietnam Pro',sans-serif;color:${theme.textMuted};cursor:pointer;">↺ Làm lại</button>
        </div>
      </div>
      <div class="mp-quiz-q" style="margin-top:16px;font-family:${getFontStack(theme.headingFont)};font-size:31px;font-weight:600;line-height:1.28;">${
    multi ? '1. ' : ''
  }${escapeHtml(first.question)}</div>
    </div>
    <div class="mp-quiz-opts">${opts}</div>
    <div class="mp-quiz-fb" style="min-height:64px;box-sizing:border-box;display:flex;align-items:center;border-radius:16px;border:1px solid ${theme.border};background:${theme.surfaceAlt};padding:12px 18px;font-size:15.5px;line-height:1.5;color:${theme.textMuted};">${
    multi ? 'Chọn một đáp án — điểm sẽ được tính sau mỗi câu.' : 'Nhấn chọn một đáp án để xem giải thích trực tiếp trên slide.'
  }</div>
    <script type="application/json" class="mp-quiz-data">${safeQuestions}</script>
  </div>`;
}

function compareSceneSvg(variant: 'before' | 'after', accent: string): string {
  if (variant === 'before') {
    const trees = [140, 210, 290, 410, 520, 690, 790, 930, 1020]
      .map(
        (cx, i) =>
          `<rect x="${cx - 4}" y="${248 + (i % 2) * 10}" width="8" height="36" fill="#5a4332"/><circle cx="${cx}" cy="${
            238 + (i % 2) * 10
          }" r="${22 + (i % 3) * 6}" fill="${i % 2 === 0 ? '#2b5d46' : '#3a7a56'}"/>`
      )
      .join('');
    return `<svg viewBox="0 0 1136 420" preserveAspectRatio="xMidYMid slice" style="position:absolute;inset:0;width:100%;height:100%;display:block;">
      <defs><linearGradient id="mpSkyB" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#88b8a8"/><stop offset="100%" stop-color="#dce9d8"/></linearGradient></defs>
      <rect width="1136" height="420" fill="url(#mpSkyB)"/>
      <circle cx="910" cy="96" r="44" fill="#fff5d6" opacity="0.88"/>
      <path d="M0 245 Q220 155 460 220 T920 198 T1136 240 L1136 420 L0 420 Z" fill="#5e9178"/>
      <path d="M0 278 Q280 218 590 268 T1136 250 L1136 420 L0 420 Z" fill="#3f7359"/>
      <path d="M0 326 Q320 296 640 342 T1136 320 L1136 420 L0 420 Z" fill="#4f92a3" opacity="0.88"/>
      ${trees}
      <g transform="translate(340, 272)"><rect x="0" y="16" width="38" height="22" fill="#efe4d2"/><polygon points="-6,16 19,0 44,16" fill="${accent}"/></g>
      <g transform="translate(610, 280)"><rect x="0" y="14" width="34" height="20" fill="#efe4d2"/><polygon points="-5,14 17,0 39,14" fill="${accent}"/></g>
    </svg>`;
  }
  const buildings: [number, number, number, number, string][] = [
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
  ];
  const skyline = buildings
    .map(
      ([x, y, w, h, c]) => `<g><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4" fill="${c}"/>
        <rect x="${x + 12}" y="${y + 20}" width="${w - 24}" height="4" fill="#fcd34d" opacity="0.65"/>
        <rect x="${x + 12}" y="${y + 38}" width="${w - 24}" height="4" fill="#93c5fd" opacity="0.5"/>
        <rect x="${x + 12}" y="${y + 56}" width="${w - 24}" height="4" fill="#fcd34d" opacity="0.45"/></g>`
    )
    .join('');
  return `<svg viewBox="0 0 1136 420" preserveAspectRatio="xMidYMid slice" style="position:absolute;inset:0;width:100%;height:100%;display:block;">
    <defs><linearGradient id="mpSkyA" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#263547"/><stop offset="100%" stop-color="#7b8ea1"/></linearGradient></defs>
    <rect width="1136" height="420" fill="url(#mpSkyA)"/>
    ${skyline}
    <rect x="0" y="330" width="1136" height="90" fill="#1e3a52"/>
    <rect x="0" y="302" width="1136" height="16" fill="#94a3b8"/>
    <path d="M220 302 Q420 218 620 302" fill="none" stroke="#e2e8f0" stroke-width="3" opacity="0.7"/>
    <path d="M620 302 Q820 218 1020 302" fill="none" stroke="#e2e8f0" stroke-width="3" opacity="0.7"/>
  </svg>`;
}

function compareBlockHtml(data: CompareSlideData, theme: ThemePalette, radius: number): string {
  const sceneFill = 'position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block;pointer-events:none;';
  const afterLayer = data.afterImage
    ? `<img src="${escapeHtml(data.afterImage)}" alt="" draggable="false" style="${sceneFill}">`
    : compareSceneSvg('after', theme.accent);
  const beforeLayer = data.beforeImage
    ? `<img src="${escapeHtml(data.beforeImage)}" alt="" draggable="false" style="${sceneFill}">`
    : compareSceneSvg('before', theme.accent);
  const beforeBadge = [data.beforeYear, data.beforeLabel].filter(Boolean).join(' · ');
  const afterBadge = [data.afterYear, data.afterLabel].filter(Boolean).join(' · ');
  const hasCaptionRow = Boolean(
    data.beforeCaption || data.afterCaption || (beforeBadge && afterBadge)
  );
  return `<div class="mp-cmp" style="--x:50%;width:100%;height:100%;box-sizing:border-box;border-radius:${radius}px;overflow:hidden;background:${theme.surface};border:1px solid ${theme.border};display:flex;flex-direction:column;color:${theme.text};font-family:'Be Vietnam Pro',sans-serif;">
    <div style="position:relative;flex:1;overflow:hidden;touch-action:none;">
      ${afterLayer}
      <div class="mp-cmp-before" style="position:absolute;inset:0;clip-path:inset(0 calc(100% - var(--x)) 0 0);">${beforeLayer}</div>
      ${
        beforeBadge
          ? `<div style="position:absolute;left:18px;top:18px;border-radius:999px;background:rgba(0,0,0,0.55);padding:6px 14px;font-size:13px;font-weight:600;color:#fff;backdrop-filter:blur(8px);pointer-events:none;">${escapeHtml(beforeBadge)}</div>`
          : ''
      }
      ${
        afterBadge
          ? `<div style="position:absolute;right:18px;top:18px;border-radius:999px;background:rgba(0,0,0,0.55);padding:6px 14px;font-size:13px;font-weight:600;color:#fff;backdrop-filter:blur(8px);pointer-events:none;">${escapeHtml(afterBadge)}</div>`
          : ''
      }
      <div style="position:absolute;top:0;bottom:0;left:var(--x);width:3px;background:#fff;transform:translateX(-50%);pointer-events:none;box-shadow:0 0 20px rgba(0,0,0,0.55);">
        <span style="position:absolute;left:50%;top:50%;width:44px;height:44px;margin:-22px 0 0 -22px;border-radius:999px;border:2px solid #fff;background:rgba(20,20,19,0.85);display:flex;align-items:center;justify-content:center;color:#fff;font-size:17px;line-height:1;">↔</span>
      </div>
      <input type="range" min="0" max="100" value="50" aria-label="Kéo để so sánh" style="position:absolute;inset:0;width:100%;height:100%;opacity:0;cursor:ew-resize;z-index:2;margin:0;">
    </div>
    ${
      hasCaptionRow
        ? `<div style="display:grid;grid-template-columns:1fr 1fr;gap:24px;border-top:1px solid ${theme.border};padding:14px 24px;background:${theme.surface};">
      <div>
        <div style="font-size:12px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:${theme.accentSecondary};">${escapeHtml(
          [data.beforeYear, data.beforeLabel].filter(Boolean).join(' — ')
        )}</div>
        <div style="margin-top:4px;font-size:14px;line-height:1.4;color:${theme.textMuted};">${escapeHtml(data.beforeCaption)}</div>
      </div>
      <div>
        <div style="font-size:12px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:${theme.accent};">${escapeHtml(
          [data.afterYear, data.afterLabel].filter(Boolean).join(' — ')
        )}</div>
        <div style="margin-top:4px;font-size:14px;line-height:1.4;color:${theme.textMuted};">${escapeHtml(data.afterCaption)}</div>
      </div>
    </div>`
        : ''
    }
  </div>`;
}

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

function mapBlockHtml(
  mapData: { title: string; subtitle?: string; regions: MapRegionData[] },
  theme: ThemePalette,
  radius: number
): string {
  const regions = mapData.regions ?? [];
  const firstId = regions[0]?.id ?? '';
  const shapes = regions
    .map((r) => {
      const shape = MAP_SHAPES[r.id];
      if (!shape) return '';
      return `<g class="mp-map-shape${r.id === firstId ? ' is-sel' : ''}" data-region="${escapeHtml(r.id)}" style="cursor:pointer;">
        <path d="${shape.path}" fill="${r.id === firstId ? theme.accent : theme.bg}" fill-opacity="${r.id === firstId ? 0.92 : 0.72}" stroke="${
        r.id === firstId ? theme.accent : theme.textMuted
      }" stroke-width="${r.id === firstId ? 2.5 : 1.2}"/>
        <circle cx="${shape.cx}" cy="${shape.cy}" r="${r.id === firstId ? 6 : 4}" fill="${r.id === firstId ? theme.accentText : theme.accent}"/>
        <text x="${shape.cx}" y="${shape.cy + (r.id === 'sg' ? -12 : 20)}" text-anchor="middle" font-size="12" font-weight="600" fill="${theme.text}" style="font-family:'Be Vietnam Pro',sans-serif;pointer-events:none;">${escapeHtml(
        shape.label
      )}</text>
      </g>`;
    })
    .join('');
  const pills = regions
    .map(
      (r) =>
        `<button type="button" class="mp-map-pill${r.id === firstId ? ' is-sel' : ''}" data-region="${escapeHtml(r.id)}">${escapeHtml(
          r.name
        )}</button>`
    )
    .join('');
  const panels = regions
    .map(
      (r) => `<div class="mp-region-info${r.id === firstId ? ' on' : ''}" data-region="${escapeHtml(r.id)}">
        <span style="display:inline-block;border-radius:999px;padding:4px 12px;font-size:11px;font-weight:600;letter-spacing:0.08em;text-transform:uppercase;background:${theme.accent}20;color:${theme.accent};">Đang chọn</span>
        <div style="margin-top:14px;font-family:${getFontStack(theme.headingFont)};font-size:36px;font-weight:600;line-height:1.15;color:${theme.text};">${escapeHtml(
        r.name
      )}</div>
        <p style="margin-top:12px;font-size:16px;line-height:1.6;color:${theme.textMuted};">${escapeHtml(r.highlight)}</p>
        <div style="margin-top:18px;display:grid;grid-template-columns:repeat(3,1fr);gap:10px;border:1px solid ${theme.border};border-radius:16px;padding:14px;background:${theme.bg};">
          <div><div style="font-size:10.5px;letter-spacing:0.08em;text-transform:uppercase;color:${theme.textMuted};">Thủ đô</div><div style="margin-top:4px;font-size:14px;font-weight:600;color:${theme.text};">${escapeHtml(
        r.capital
      )}</div></div>
          <div><div style="font-size:10.5px;letter-spacing:0.08em;text-transform:uppercase;color:${theme.textMuted};">Diện tích</div><div style="margin-top:4px;font-size:14px;font-weight:600;color:${theme.text};">${escapeHtml(
        r.area
      )}</div></div>
          <div><div style="font-size:10.5px;letter-spacing:0.08em;text-transform:uppercase;color:${theme.textMuted};">Dân số</div><div style="margin-top:4px;font-size:14px;font-weight:600;color:${theme.text};">${escapeHtml(
        r.population
      )}</div></div>
        </div>
      </div>`
    )
    .join('');

  return `<div class="mp-map" style="width:100%;height:100%;box-sizing:border-box;border-radius:${radius}px;overflow:hidden;background:${theme.surface};border:1px solid ${theme.border};display:flex;color:${theme.text};font-family:'Be Vietnam Pro',sans-serif;">
    <div style="flex:1.2;min-width:0;background:${theme.surfaceAlt};padding:22px;display:flex;flex-direction:column;justify-content:space-between;gap:10px;">
      <div>
        <div style="font-size:12px;font-weight:600;letter-spacing:0.14em;text-transform:uppercase;color:${theme.accent};">${escapeHtml(
          mapData.title
        )}</div>
        ${
          mapData.subtitle
            ? `<div style="margin-top:4px;font-size:13px;color:${theme.textMuted};">${escapeHtml(mapData.subtitle)}</div>`
            : ''
        }
      </div>
      <svg viewBox="0 0 490 420" style="width:100%;flex:1;min-height:0;max-height:340px;user-select:none;">
        <rect width="490" height="420" rx="14" fill="none" stroke="${theme.border}" stroke-width="1"/>
        ${shapes}
      </svg>
      <div style="display:flex;flex-wrap:wrap;gap:6px;">${pills}</div>
    </div>
    <div style="flex:1;min-width:0;padding:26px;display:flex;flex-direction:column;justify-content:center;position:relative;">
      ${panels}
    </div>
  </div>`;
}

/* ------------------------------------------------------------------ */
/* Elements                                                           */
/* ------------------------------------------------------------------ */

interface CountParts {
  prefix: string;
  target: number;
  decimals: number;
  suffix: string;
}

function parseCountParts(raw: string): CountParts | null {
  const m = raw.match(/^([^\d]*?)(\d[\d.,]*)([\s\S]*)$/);
  if (!m) return null;
  const rawNum = m[2];
  const trailing = rawNum.match(/[.,]+$/)?.[0] ?? '';
  const numStr = rawNum.replace(/[.,]+$/, '');
  if (!numStr) return null;
  const hasComma = numStr.includes(',');
  const hasDot = numStr.includes('.');
  let normalized = numStr;
  if (hasComma && hasDot) {
    normalized =
      numStr.lastIndexOf(',') > numStr.lastIndexOf('.')
        ? numStr.replace(/\./g, '').replace(',', '.')
        : numStr.replace(/,/g, '');
  } else if (hasComma) {
    const after = numStr.split(',')[1] ?? '';
    normalized = after.length <= 2 ? numStr.replace(',', '.') : numStr.replace(/,/g, '');
  } else if (hasDot) {
    const parts = numStr.split('.');
    const after = parts[parts.length - 1] ?? '';
    if (parts.length > 2 || after.length === 3) normalized = numStr.replace(/\./g, '');
  }
  const target = Number(normalized);
  if (!Number.isFinite(target)) return null;
  const decimals = normalized.includes('.') ? normalized.split('.')[1].length : 0;
  return { prefix: m[1] || '', target, decimals, suffix: trailing + (m[3] || '') };
}

function wordRollHtml(text: string): string {
  let d = 0;
  return text
    .split('\n')
    .map((line) =>
      line
        .split(/\s+/)
        .filter(Boolean)
        .map((word) => `<span class="mp-word"><span style="--d:${d++}">${escapeHtml(word)}</span></span>`)
        .join(' ')
    )
    .join('<br>');
}

/** Inner (100% × 100%) markup for an element; positioning/animation is handled by the wrapper. */
function renderElementContent(el: SlideElement, theme: ThemePalette, morphSlide: boolean): string {
  const radius = el.shapeKind === 'circle' || el.shapeKind === 'pill' ? 9999 : el.borderRadius ?? 0;

  if (el.type === 'shape') {
    const border =
      el.borderWidth && el.borderWidth > 0
        ? `border:${el.borderWidth}px solid ${el.borderColor || theme.border};`
        : el.borderColor
        ? `border:1px solid ${el.borderColor};`
        : '';
    return `<div style="width:100%;height:100%;box-sizing:border-box;background:${el.background || theme.surface};${border}border-radius:${radius}px;"></div>`;
  }

  if (el.type === 'image') {
    if (!el.src) {
      return `<div style="width:100%;height:100%;border-radius:${radius}px;background:${theme.surfaceAlt};display:flex;align-items:center;justify-content:center;font-size:16px;color:${theme.textMuted};">Chưa có ảnh</div>`;
    }
    return `<img src="${escapeHtml(el.src)}" alt="${escapeHtml(el.alt)}" style="display:block;width:100%;height:100%;object-fit:${el.objectFit || 'cover'};border-radius:${radius}px;" />`;
  }

  if (el.type === 'chart' && el.chartData) {
    return `<div style="width:100%;height:100%;border-radius:${radius}px;overflow:hidden;">${chartBlockHtml(el.chartData, theme)}</div>`;
  }

  if (el.type === 'timeline' && el.timelineData) {
    return `<div style="width:100%;height:100%;border-radius:${radius}px;overflow:hidden;">${timelineBlockHtml(el.timelineData, theme)}</div>`;
  }

  if (el.type === 'interactive-map' && el.mapData) {
    return mapBlockHtml(el.mapData, theme, radius);
  }

  if (el.type === 'interactive-compare' && el.compareData) {
    return compareBlockHtml(el.compareData, theme, radius);
  }

  if (el.type === 'interactive-quiz' && el.quizData) {
    return quizBlockHtml(el.quizData, theme, radius);
  }

  if (el.type === 'custom-interactive' && el.customInteractive) {
    const r = radius || 16;
    const srcdoc = escapeHtml(wrapCustomInteractiveSrcdoc(el.customInteractive.html, theme));
    return `<div style="width:100%;height:100%;border-radius:${r}px;overflow:hidden;border:1px solid ${el.borderColor || theme.border};background:${el.background || theme.surface};"><iframe title="${escapeHtml(el.customInteractive.title || 'Khối tương tác AI')}" sandbox="allow-scripts" srcdoc="${srcdoc}" style="width:100%;height:100%;border:0;display:block;"></iframe></div>`;
  }

  const textStyle = [
    'width:100%',
    'height:100%',
    'box-sizing:border-box',
    `font-family:${getFontStack(el.fontFamily || theme.bodyFont)}`,
    `font-size:${el.fontSize ?? 20}px`,
    `font-weight:${el.fontWeight ?? 400}`,
    `font-style:${el.fontStyle || 'normal'}`,
    `color:${el.color || theme.text}`,
    `text-align:${el.textAlign || 'left'}`,
    `line-height:${el.lineHeight ?? 1.4}`,
    `letter-spacing:${el.letterSpacing ?? 0}px`,
    'white-space:pre-wrap',
    'word-break:break-word',
    el.background ? `background:${el.background}` : '',
    radius ? `border-radius:${radius}px` : '',
    el.padding ? `padding:${el.padding}px` : '',
  ]
    .filter(Boolean)
    .join(';');

  const raw = el.text || '';
  if (!morphSlide && el.entrance === 'word-roll' && raw.trim()) {
    return `<div style="${textStyle}">${wordRollHtml(raw)}</div>`;
  }
  if (!morphSlide && el.entrance === 'count-up') {
    const parts = parseCountParts(raw);
    if (parts) {
      return `<div style="${textStyle}"><span class="mp-count" data-to="${parts.target}" data-decimals="${parts.decimals}" data-prefix="${escapeHtml(
        parts.prefix
      )}" data-suffix="${escapeHtml(parts.suffix)}">${escapeHtml(raw)}</span></div>`;
    }
  }

  return `<div style="${textStyle}">${escapeHtml(raw)}</div>`;
}

function renderElementToHtml(el: SlideElement, theme: ThemePalette, morphSlide: boolean): string {
  const hasEntrance = Boolean(el.entrance && el.entrance !== 'none');
  const entranceClass = hasEntrance && !morphSlide ? `el-enter-${el.entrance}` : '';
  const emphasisClass =
    el.emphasis && el.emphasis !== 'none' ? `el-emphasis-${el.emphasis}` : '';
  const exitClass = el.exit && el.exit !== 'none' ? `el-exit-${el.exit}` : '';
  const delay = hasEntrance ? el.entranceDelay ?? 0 : 0;
  const imgClass = el.type === 'image' && el.src ? 'el-img' : '';

  const wrapperStyle = [
    'position:absolute',
    `left:${el.x}px`,
    `top:${el.y}px`,
    `width:${el.w}px`,
    `height:${el.h}px`,
    `opacity:${el.opacity ?? 1}`,
    el.rotation ? `transform:rotate(${el.rotation}deg)` : '',
    delay > 0 ? `animation-delay:${delay}ms` : '',
    hasEntrance && !morphSlide && el.entranceDuration
      ? `animation-duration:${el.entranceDuration}ms`
      : '',
    el.emphasisDelay && el.emphasisDelay > 0 ? `--emphasis-delay:${el.emphasisDelay}ms` : '',
    el.exitDelay && el.exitDelay > 0 ? `--exit-delay:${el.exitDelay}ms` : '',
    'box-sizing:border-box',
  ]
    .filter(Boolean)
    .join(';');

  return `<div class="el ${imgClass} ${entranceClass} ${emphasisClass} ${exitClass}" data-enter="${
    hasEntrance ? el.entrance : ''
  }" data-exit="${el.exit && el.exit !== 'none' ? el.exit : ''}" style="${wrapperStyle}">${renderElementContent(
    el,
    theme,
    morphSlide
  )}</div>`;
}

/* ------------------------------------------------------------------ */
/* Standalone player CSS                                              */
/* ------------------------------------------------------------------ */

const EXPORT_PLAYER_CSS = `
  @keyframes slideInFade { from { opacity: 0; } to { opacity: 1; } }
  @keyframes slideInRight { from { opacity: 0; transform: translate3d(72px, 0, 0); } to { opacity: 1; transform: translate3d(0, 0, 0); } }
  @keyframes slideInLeft { from { opacity: 0; transform: translate3d(-72px, 0, 0); } to { opacity: 1; transform: translate3d(0, 0, 0); } }
  @keyframes slideInZoom { from { opacity: 0; transform: scale(0.92); } to { opacity: 1; transform: scale(1); } }
  @keyframes slideInBlur { from { opacity: 0; filter: blur(16px); transform: scale(1.045); } to { opacity: 1; filter: blur(0px); transform: scale(1); } }
  @keyframes slideInPush3dNext { from { opacity: 0; transform: perspective(1400px) translate3d(90px, 0, -120px) rotateY(-12deg) scale(0.94); } to { opacity: 1; transform: perspective(1400px) translate3d(0, 0, 0) rotateY(0deg) scale(1); } }
  @keyframes slideInPush3dPrev { from { opacity: 0; transform: perspective(1400px) translate3d(-90px, 0, -120px) rotateY(12deg) scale(0.94); } to { opacity: 1; transform: perspective(1400px) translate3d(0, 0, 0) rotateY(0deg) scale(1); } }
  @keyframes slideInCurtain { from { opacity: 0.4; clip-path: inset(0% 100% 0% 0%); } to { opacity: 1; clip-path: inset(0% 0% 0% 0%); } }
  @keyframes slideInParallax { from { opacity: 0; transform: translate3d(0, 28px, 0) scale(0.96); filter: blur(6px); } to { opacity: 1; transform: translate3d(0, 0, 0) scale(1); filter: blur(0px); } }
  .slide.active.transition-fade { animation: slideInFade var(--slide-dur, 500ms) var(--ease-apple) both; }
  .slide.active.transition-slide-next { animation: slideInRight var(--slide-dur, 560ms) var(--ease-apple) both; }
  .slide.active.transition-slide-prev { animation: slideInLeft var(--slide-dur, 560ms) var(--ease-apple) both; }
  .slide.active.transition-zoom { animation: slideInZoom var(--slide-dur, 600ms) var(--ease-apple) both; }
  .slide.active.transition-blur { animation: slideInBlur var(--slide-dur, 720ms) var(--ease-apple) both; }
  .slide.active.transition-push3d-next { animation: slideInPush3dNext var(--slide-dur, 740ms) var(--ease-apple) both; }
  .slide.active.transition-push3d-prev { animation: slideInPush3dPrev var(--slide-dur, 740ms) var(--ease-apple) both; }
  .slide.active.transition-curtain { animation: slideInCurtain var(--slide-dur, 680ms) var(--ease-in-out) both; }
  .slide.active.transition-parallax { animation: slideInParallax var(--slide-dur, 700ms) var(--ease-apple) both; }
  @keyframes elFadeIn { from { opacity: 0; } to { opacity: 1; } }
  @keyframes elFadeUp { from { opacity: 0; transform: translate3d(0, 32px, 0); } to { opacity: 1; transform: translate3d(0, 0, 0); } }
  @keyframes elBlurUp { from { opacity: 0; filter: blur(12px); transform: translate3d(0, 36px, 0) scale(0.98); } to { opacity: 1; filter: blur(0px); transform: translate3d(0, 0, 0) scale(1); } }
  @keyframes elBlurScale { from { opacity: 0; filter: blur(14px); transform: scale(1.06); } to { opacity: 1; filter: blur(0px); transform: scale(1); } }
  @keyframes elScaleIn { from { opacity: 0; transform: scale(0.91); } to { opacity: 1; transform: scale(1); } }
  @keyframes elFloatIn { 0% { opacity: 0; transform: translate3d(0, 40px, 0) rotate(-1.6deg) scale(0.96); } 100% { opacity: 1; transform: translate3d(0, 0, 0) rotate(0deg) scale(1); } }
  @keyframes elSlideLeft { from { opacity: 0; transform: translate3d(52px, 0, 0); } to { opacity: 1; transform: translate3d(0, 0, 0); } }
  @keyframes elSlideRight { from { opacity: 0; transform: translate3d(-52px, 0, 0); } to { opacity: 1; transform: translate3d(0, 0, 0); } }
  @keyframes elMaskReveal { from { opacity: 0.01; clip-path: inset(100% 0% 0% 0%); transform: translate3d(0, 18px, 0); } to { opacity: 1; clip-path: inset(0% 0% 0% 0%); transform: translate3d(0, 0, 0); } }
  @keyframes elPop { 0% { opacity: 0; transform: scale(0.88); } 65% { opacity: 1; transform: scale(1.035); } 100% { opacity: 1; transform: scale(1); } }
  .el-enter-fade-in { animation: elFadeIn 560ms var(--ease-apple) both; }
  .el-enter-fade-up { animation: elFadeUp 680ms var(--ease-apple) both; }
  .el-enter-blur-up { animation: elBlurUp 820ms var(--ease-apple) both; }
  .el-enter-blur-scale { animation: elBlurScale 840ms var(--ease-apple) both; }
  .el-enter-scale-in { animation: elScaleIn 640ms var(--ease-apple) both; }
  .el-enter-float-in { animation: elFloatIn 820ms var(--ease-apple) both; }
  .el-enter-slide-left { animation: elSlideLeft 660ms var(--ease-apple) both; }
  .el-enter-slide-right { animation: elSlideRight 660ms var(--ease-apple) both; }
  .el-enter-mask-reveal { animation: elMaskReveal 740ms var(--ease-apple) both; }
  .el-enter-pop { animation: elPop 580ms var(--ease-spring) both; }
  .el-enter-count-up { animation: elFadeIn 420ms var(--ease-apple) both; }
  @keyframes elFlipIn { from { opacity: 0; transform: perspective(1200px) rotateY(72deg); } to { opacity: 1; transform: perspective(1200px) rotateY(0deg); } }
  @keyframes elTiltIn { from { opacity: 0; transform: perspective(1200px) rotateX(-24deg) translate3d(0, 44px, 0); } to { opacity: 1; transform: perspective(1200px) rotateX(0deg) translate3d(0, 0, 0); } }
  @keyframes elZoomOut { from { opacity: 0; transform: scale(1.16); } to { opacity: 1; transform: scale(1); } }
  @keyframes elDropIn { 0% { opacity: 0; transform: translate3d(0, -56px, 0); } 70% { opacity: 1; transform: translate3d(0, 6px, 0); } 100% { opacity: 1; transform: translate3d(0, 0, 0); } }
  @keyframes elWipeUp { from { opacity: 0.01; clip-path: inset(100% 0% 0% 0%); } to { opacity: 1; clip-path: inset(0% 0% 0% 0%); } }
  .el-enter-flip-in { animation: elFlipIn 780ms var(--ease-apple) both; transform-origin: left center; }
  .el-enter-tilt-in { animation: elTiltIn 760ms var(--ease-apple) both; }
  .el-enter-zoom-out { animation: elZoomOut 820ms var(--ease-apple) both; }
  .el-enter-drop-in { animation: elDropIn 720ms var(--ease-spring) both; }
  .el-enter-wipe-up { animation: elWipeUp 720ms var(--ease-apple) both; }
  @keyframes elRiseBlur { from { opacity: 0; transform: translate3d(0, 28px, 0) scale(0.985); filter: blur(10px); } to { opacity: 1; transform: translate3d(0, 0, 0) scale(1); filter: blur(0px); } }
  @keyframes elClipRevealLeft { from { opacity: 0.4; clip-path: inset(0% 100% 0% 0%); transform: translate3d(-14px, 0, 0); } to { opacity: 1; clip-path: inset(0% 0% 0% 0%); transform: translate3d(0, 0, 0); } }
  @keyframes elClipRevealUp { from { opacity: 0.4; clip-path: inset(100% 0% 0% 0%); transform: translate3d(0, 14px, 0); } to { opacity: 1; clip-path: inset(0% 0% 0% 0%); transform: translate3d(0, 0, 0); } }
  @keyframes elPopSoft { 0% { opacity: 0; transform: scale(0.94); } 70% { opacity: 1; transform: scale(1.012); } 100% { opacity: 1; transform: scale(1); } }
  @keyframes elZoomOutSettle { from { opacity: 0; transform: scale(1.1); } to { opacity: 1; transform: scale(1); } }
  .el-enter-rise-blur { animation: elRiseBlur 760ms var(--ease-apple) both; }
  .el-enter-clip-reveal-left { animation: elClipRevealLeft 720ms var(--ease-apple) both; }
  .el-enter-clip-reveal-up { animation: elClipRevealUp 720ms var(--ease-apple) both; }
  .el-enter-pop-soft { animation: elPopSoft 620ms var(--ease-spring) both; }
  .el-enter-zoom-out-settle { animation: elZoomOutSettle 780ms var(--ease-apple) both; }
  @keyframes elFloatGentle { 0%,100% { transform: translate3d(0,0,0); } 50% { transform: translate3d(0,-7px,0); } }
  @keyframes elPulseSoft { 0%,100% { transform: scale(1); opacity: 1; } 50% { transform: scale(1.025); opacity: 0.94; } }
  @keyframes elGlowBreathe { 0%,100% { filter: brightness(1); opacity: 1; } 50% { filter: brightness(1.14); opacity: 0.92; } }
  @keyframes elShakeSoft { 0%,100% { transform: translate3d(0,0,0); } 25% { transform: translate3d(-2px,0,0); } 75% { transform: translate3d(2px,0,0); } }
  @keyframes elShimmer { 0% { opacity: 0.82; } 50% { opacity: 1; } 100% { opacity: 0.82; } }
  .el-emphasis-float-gentle { animation: elFloatGentle 4.2s ease-in-out infinite; }
  .el-emphasis-pulse-soft { animation: elPulseSoft 2.8s ease-in-out infinite; }
  .el-emphasis-glow-breathe { animation: elGlowBreathe 3.4s ease-in-out infinite; }
  .el-emphasis-shake-soft { animation: elShakeSoft 2.4s ease-in-out infinite; }
  .el-emphasis-shimmer { animation: elShimmer 2.6s ease-in-out infinite; }
  @keyframes elFadeDownOut { from { opacity: 1; transform: translate3d(0,0,0); } to { opacity: 0; transform: translate3d(0,24px,0); } }
  @keyframes elScaleOutSoft { from { opacity: 1; transform: scale(1); } to { opacity: 0; transform: scale(0.94); } }
  @keyframes elSlideRightOut { from { opacity: 1; transform: translate3d(0,0,0); } to { opacity: 0; transform: translate3d(48px,0,0); } }
  @keyframes elBlurOut { from { opacity: 1; filter: blur(0px); } to { opacity: 0; filter: blur(12px); } }
  @keyframes elWipeDownOut { from { opacity: 1; clip-path: inset(0% 0% 0% 0%); } to { opacity: 0.4; clip-path: inset(0% 0% 100% 0%); } }
  .el-exit-fade-down-out { animation: elFadeDownOut 320ms var(--ease-apple) both; }
  .el-exit-scale-out-soft { animation: elScaleOutSoft 320ms var(--ease-apple) both; }
  .el-exit-slide-right-out { animation: elSlideRightOut 320ms var(--ease-apple) both; }
  .el-exit-blur-out { animation: elBlurOut 340ms var(--ease-apple) both; }
  .el-exit-wipe-down-out { animation: elWipeDownOut 340ms var(--ease-apple) both; }
  .el-stagger { animation-delay: calc(var(--i, 0) * 90ms + var(--stagger-base, 0ms)); }
  @keyframes elWordRoll { from { transform: translateY(118%); } to { transform: translateY(0); } }
  .mp-word { display: inline-block; overflow: hidden; vertical-align: top; padding: 0.16em 0.04em; margin: -0.16em -0.04em; }
  .mp-word > span { display: inline-block; }
  .el-enter-word-roll .mp-word > span { animation: elWordRoll 900ms var(--ease-apple) both; animation-delay: calc(var(--d, 0) * 70ms + 90ms); }
  @keyframes mpKenBurns { from { transform: scale(1.08); } to { transform: scale(1); } }
  .slide.active .el-img img { animation: mpKenBurns 14s ease-out both; }

  /* Quiz */
  .mp-quiz-opts { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; margin: 18px 0; }
  .mp-quiz-opt { display: flex; align-items: center; gap: 14px; width: 100%; text-align: left; background: var(--mp-bg, #f6f4ee); border: 2px solid var(--mp-border, rgba(0,0,0,0.14)); border-radius: 16px; padding: 14px 16px; cursor: pointer; font-family: inherit; color: var(--mp-text, #1b1e1c); transition: transform .18s var(--ease-apple), border-color .18s, background .18s; }
  .mp-quiz-opt:hover { transform: translateY(-2px); border-color: var(--mp-accent, #b85d3b); }
  .mp-quiz-badge { display: flex; align-items: center; justify-content: center; width: 38px; height: 38px; flex-shrink: 0; border-radius: 12px; font-weight: 700; font-size: 16px; background: var(--mp-surface-alt, #e9e3d7); color: var(--mp-accent, #b85d3b); }
  .mp-quiz-text { flex: 1; font-size: 18.5px; font-weight: 500; line-height: 1.35; }
  .mp-quiz-mark { width: 22px; height: 22px; flex-shrink: 0; border-radius: 999px; display: none; align-items: center; justify-content: center; color: #fff; font-size: 13px; font-weight: 700; }
  .mp-quiz-opt.is-correct { background: rgba(16, 185, 129, 0.14); border-color: #10b981; }
  .mp-quiz-opt.is-correct .mp-quiz-badge { background: #10b981; color: #fff; }
  .mp-quiz-opt.is-correct .mp-quiz-mark { display: inline-flex; background: #10b981; }
  .mp-quiz-opt.is-correct .mp-quiz-mark::after { content: "✓"; }
  .mp-quiz-opt.is-wrong { background: rgba(244, 63, 94, 0.14); border-color: #f43f5e; }
  .mp-quiz-opt.is-wrong .mp-quiz-badge { background: #f43f5e; color: #fff; }
  .mp-quiz-opt.is-wrong .mp-quiz-mark { display: inline-flex; background: #f43f5e; }
  .mp-quiz-opt.is-wrong .mp-quiz-mark::after { content: "✕"; }
  .mp-quiz-opt.is-locked { cursor: default; }
  .mp-quiz-fb.is-correct { background: rgba(16, 185, 129, 0.1) !important; border-color: rgba(16, 185, 129, 0.4) !important; color: var(--mp-text, #1b1e1c) !important; }
  .mp-quiz-fb.is-wrong { background: rgba(244, 63, 94, 0.1) !important; border-color: rgba(244, 63, 94, 0.4) !important; color: var(--mp-text, #1b1e1c) !important; }

  /* Map */
  .mp-map-pill { border: 1px solid var(--mp-border, rgba(0,0,0,0.14)); background: transparent; color: var(--mp-text, #1b1e1c); border-radius: 999px; padding: 5px 11px; font: 500 12px 'Be Vietnam Pro', sans-serif; cursor: pointer; transition: background .18s, color .18s; }
  .mp-map-pill.is-sel { background: var(--mp-accent, #b85d3b); border-color: var(--mp-accent, #b85d3b); color: var(--mp-accent-text, #fff); }
  .mp-map-shape path { transition: fill .2s, stroke .2s; }
  .mp-region-info { display: none; }
  .mp-region-info.on { display: block; animation: mpRegionIn 380ms var(--ease-apple) both; }
  @keyframes mpRegionIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: none; } }

  /* Print */
  @page { size: 1280px 720px; margin: 0; }
  @media print {
    * { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    html, body { width: 1280px; height: auto !important; padding: 0 !important; overflow: visible !important; background: #fff !important; display: block !important; }
    .viewport { transform: none !important; width: 1280px !important; height: auto !important; box-shadow: none !important; overflow: visible !important; }
    .slide { position: relative !important; inset: auto !important; width: 1280px !important; height: 720px !important; opacity: 1 !important; visibility: visible !important; pointer-events: auto !important; animation: none !important; break-after: page; page-break-after: always; }
    .slide:last-of-type { break-after: auto; page-break-after: auto; }
    .el, .el *, .mp-word > span, .el-img img { animation: none !important; }
    #bar, #menu, #notes, #grid, #black, #mp-laser, .mp-ripple { display: none !important; }
  }
`;

export function buildStandaloneHtml(deck: Deck, showWatermark: boolean, printMode = false): string {
  const theme = getTheme(deck.themeId);
  const watermarkHtml = showWatermark
    ? `<div class="mp-watermark">Made with MikuPoint</div>`
    : '';

  const slidesHtml = deck.slides
    .map(
      (s: Slide, i: number) => `
      <section class="slide ${i === 0 ? 'active' : ''}" data-index="${i}" data-transition="${s.transition || 'fade'}" data-duration="${
        s.transitionDuration ?? 680
      }" style="background:${s.background || theme.bg};">
        ${s.elements.map((el) => renderElementToHtml(el, theme, s.transition === 'morph')).join('\n')}
        ${watermarkHtml}
      </section>`
    )
    .join('\n');

  const safeJson = JSON.stringify(deck).replace(/</g, '\\u003c');

  return `<!doctype html>
<html lang="vi">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width,initial-scale=1.0" />
<title>${escapeHtml(deck.title)} — MikuPoint</title>
<link href="https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:ital,wght@0,400;0,500;0,600;0,700;1,400;1,600&family=Lora:ital,wght@0,400;0,500;0,600;0,700;1,400;1,600&family=Playfair+Display:ital,wght@0,500;0,600;0,700;1,400;1,500;1,600&family=JetBrains+Mono:wght@400;500;600&display=swap" rel="stylesheet" />
<style>
  :root { --ease-apple: cubic-bezier(0.16, 1, 0.3, 1); --ease-in-out: cubic-bezier(0.77, 0, 0.175, 1); --ease-spring: cubic-bezier(0.34, 1.42, 0.64, 1); }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { background: #0c0c0b; color: #f3f1ec; font-family: 'Be Vietnam Pro', sans-serif; height: 100vh; padding-bottom: 56px; overflow: hidden; display: flex; align-items: center; justify-content: center; }
  .viewport { position: relative; width: ${STAGE_WIDTH}px; height: ${STAGE_HEIGHT}px; transform-origin: center center; overflow: hidden; box-shadow: 0 24px 80px rgba(0,0,0,0.6); }
  .slide { position: absolute; inset: 0; opacity: 0; visibility: hidden; pointer-events: none; overflow: hidden; }
  .slide.active { opacity: 1; visibility: visible; pointer-events: auto; }
  .mp-watermark { position: absolute; right: 24px; bottom: 18px; font-size: 12px; letter-spacing: 0.4px; opacity: 0.45; font-family: 'Be Vietnam Pro', sans-serif; color: ${theme.textMuted}; pointer-events: none; }

  /* Bottom control bar */
  #bar { position: fixed; left: 0; right: 0; bottom: 0; height: 56px; display: flex; gap: 4px; align-items: center; justify-content: center; background: rgba(14, 16, 15, 0.96); color: #fff; z-index: 60; border-top: 1px solid rgba(255,255,255,0.08); backdrop-filter: blur(14px); }
  #bar button { background: none; border: 0; color: inherit; font: 500 13.5px 'Be Vietnam Pro', sans-serif; padding: 10px 12px; border-radius: 10px; cursor: pointer; white-space: nowrap; transition: background .18s, color .18s; }
  #bar button:hover { background: rgba(255,255,255,0.08); color: #f3b89f; }
  #bar button.active { background: rgba(255,255,255,0.14); color: #fff; }
  #bar #count { min-width: 52px; text-align: center; font-family: 'JetBrains Mono', monospace; font-size: 12.5px; color: #d8d4cc; }
  #bar #bt { font-family: 'JetBrains Mono', monospace; font-size: 12.5px; color: #d8d4cc; }
  #prog { position: absolute; top: 0; left: 0; height: 3px; width: 0%; background: ${theme.accent}; transition: width 420ms var(--ease-apple); }

  /* Table of contents drawer */
  #menu { display: none; position: fixed; left: 0; top: 0; bottom: 56px; width: min(370px, 90vw); overflow: auto; background: #111413; color: #fff; z-index: 61; padding: 18px; border-right: 1px solid rgba(255,255,255,0.08); box-shadow: 24px 0 60px rgba(0,0,0,0.5); }
  #menu.on { display: block; }
  #menu h3 { font-size: 11.5px; font-weight: 700; letter-spacing: 0.14em; text-transform: uppercase; color: ${theme.accent}; margin: 4px 8px 10px; }
  #menu button { display: flex; align-items: center; gap: 12px; width: 100%; text-align: left; background: none; border: 0; color: #d8d4cc; font: 500 13.5px 'Be Vietnam Pro', sans-serif; padding: 11px 10px; border-radius: 10px; cursor: pointer; }
  #menu button:hover { background: rgba(255,255,255,0.08); color: #fff; }
  #menu button span.n { font-family: 'JetBrains Mono', monospace; font-size: 11px; color: #8a857d; }
  #menu button.active { background: rgba(255,255,255,0.12); color: #fff; }
  #menu button.active span.n { color: ${theme.accent}; }

  /* Speaker notes sheet */
  #notes { display: none; position: fixed; left: 0; right: 0; bottom: 56px; max-height: 30vh; overflow: auto; background: #fbfaf7; color: #1b1e1c; padding: 16px 32px; font-size: 17px; line-height: 1.6; z-index: 59; border-top: 3px solid ${theme.accent}; }
  #notes.on { display: block; }
  #notes .nlabel { font-size: 11px; font-weight: 700; letter-spacing: 0.14em; text-transform: uppercase; color: ${theme.accent}; margin-bottom: 4px; }

  /* Grid overview + blackout */
  #grid, #black { display: none; position: fixed; inset: 0; z-index: 70; background: #000; }
  #black.on { display: block; }
  #black { cursor: pointer; }
  #black::after { content: "Nhấn B hoặc nhấp chuột để quay lại slide"; position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%); color: rgba(255,255,255,0.35); font-size: 13px; }
  #grid { background: #0b0d0c; overflow: auto; padding: 24px; grid-template-columns: repeat(auto-fill, 256px); gap: 16px; justify-content: center; align-content: start; }
  #grid.on { display: grid; }
  #grid > div { width: 256px; height: 144px; position: relative; overflow: hidden; cursor: pointer; border-radius: 10px; border: 1px solid rgba(255,255,255,0.12); }
  #grid > div:hover { border-color: ${theme.accent}; }
  #grid .slide { display: block !important; position: absolute !important; left: 0; top: 0; inset: auto; opacity: 1 !important; visibility: visible !important; transform: scale(0.2); transform-origin: 0 0; animation: none !important; pointer-events: none; }
  #grid .el, #grid .el * { animation: none !important; }

  #mp-laser { position: fixed; left: 0; top: 0; width: 14px; height: 14px; border-radius: 9999px; background: #fff; box-shadow: 0 0 0 3px ${theme.accent}, 0 0 20px 6px ${theme.accent}aa; pointer-events: none; z-index: 200; opacity: 0; will-change: transform; }
  .mp-ripple { position: fixed; width: 38px; height: 38px; border-radius: 9999px; border: 2px solid ${theme.accent}; pointer-events: none; z-index: 199; animation: mpRipple 500ms cubic-bezier(0.23,1,0.32,1) forwards; }
  @keyframes mpRipple { from { opacity: 0.8; transform: translate3d(-50%,-50%,0) scale(0.35); } to { opacity: 0; transform: translate3d(-50%,-50%,0) scale(1.9); } }
  ${EXPORT_PLAYER_CSS}
  @media (prefers-reduced-motion: reduce) {
    .slide.active, .el, .el *, .mp-word > span, .el-img img { animation: none !important; }
  }
</style>
</head>
<body>
<div class="viewport" id="stage">
  ${slidesHtml}
</div>
<nav id="bar">
  <div id="prog"></div>
  <button id="bm" title="Mục lục (M)">☰ Mục lục</button>
  <button id="bp" title="Slide trước (←)">‹ Trước</button>
  <span id="count">1 / ${deck.slides.length}</span>
  <button id="bx" title="Slide sau (→)">Sau ›</button>
  <button id="ba" title="Tự chạy 12 giây / slide (A)">▶ Tự chạy</button>
  <button id="bn" title="Ghi chú diễn giả (N)">Ghi chú</button>
  <button id="bl" title="Bật/tắt Laser (L)">Laser</button>
  <button id="bf" title="Toàn màn hình (F)">Toàn màn hình</button>
  <button id="bt" title="Bấm để đặt lại đồng hồ">00:00</button>
</nav>
<div id="menu"><h3>Mục lục</h3><div id="menuList"></div></div>
<div id="notes"><div class="nlabel">Ghi chú diễn giả</div><div id="notesText"></div></div>
<div id="grid"></div>
<div id="black"></div>
<div id="mp-laser"></div>
<script id="mikupoint-deck" type="application/json">${safeJson}</script>
<script>
(function () {
  var deck = JSON.parse(document.getElementById('mikupoint-deck').textContent);
  var slides = Array.prototype.slice.call(document.querySelectorAll('.slide'));
  var stage = document.getElementById('stage');
  var counter = document.getElementById('count');
  var progress = document.getElementById('prog');
  var menu = document.getElementById('menu');
  var menuList = document.getElementById('menuList');
  var notesEl = document.getElementById('notes');
  var notesText = document.getElementById('notesText');
  var grid = document.getElementById('grid');
  var black = document.getElementById('black');
  var reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var idx = 0, autoTimer = null, autoOn = false, sec = 0, x0 = null;

  function slideNotes(i) {
    var s = deck.slides && deck.slides[i];
    return (s && s.notes ? String(s.notes) : '').trim();
  }
  function slideTitle(i) {
    var s = deck.slides && deck.slides[i];
    return (s && s.title) || ('Slide ' + (i + 1));
  }
  function fit() {
    if (window.matchMedia('print').matches) return;
    var scale = Math.min(window.innerWidth / ${STAGE_WIDTH}, (window.innerHeight - 56) / ${STAGE_HEIGHT});
    stage.style.transform = 'scale(' + scale + ')';
  }
  function transitionClasses(slide, dir) {
    var t = slide.dataset.transition || 'fade';
    if (t === 'slide') return ['transition-slide-' + (dir === 'prev' ? 'prev' : 'next')];
    if (t === 'push3d') return ['transition-push3d-' + (dir === 'prev' ? 'prev' : 'next')];
    if (t === 'zoom') return ['transition-zoom'];
    if (t === 'blur') return ['transition-blur'];
    if (t === 'curtain') return ['transition-curtain'];
    if (t === 'parallax') return ['transition-parallax'];
    if (t === 'morph') return ['transition-zoom'];
    if (t === 'none') return [];
    return ['transition-fade'];
  }
  function runCount(root) {
    var node = root.querySelector('.mp-count');
    if (!node || reducedMotion) return;
    var to = Number(node.dataset.to || 0), dec = Number(node.dataset.decimals || 0);
    var pre = node.dataset.prefix || '', suf = node.dataset.suffix || '';
    var fmt = function (v) { return pre + v.toLocaleString('vi-VN', { minimumFractionDigits: dec, maximumFractionDigits: dec }) + suf; };
    var t0 = performance.now(), dur = 1200;
    function tick(now) {
      var k = Math.min(1, (now - t0) / dur);
      var e = 1 - Math.pow(1 - k, 3);
      node.textContent = k >= 1 ? fmt(to) : fmt(to * e);
      if (k < 1) requestAnimationFrame(tick);
    }
    node.textContent = fmt(0);
    requestAnimationFrame(tick);
  }
  function playEntrances(slide) {
    if (reducedMotion) return;
    var els = slide.querySelectorAll('.el[data-enter]');
    Array.prototype.forEach.call(els, function (el) {
      var enter = el.dataset.enter;
      if (!enter || enter === 'none') return;
      var cls = 'el-enter-' + enter;
      el.classList.remove(cls);
      void el.offsetWidth;
      el.classList.add(cls);
      if (enter === 'count-up') runCount(el);
    });
  }
  /* Exit choreography: play mapped exit animations on the outgoing slide, then
     switch. A pending timer is cancelled when the user navigates again so rapid
     Next/Prev presses never feel laggy. */
  var exitTimer = null;
  function cancelExit() {
    if (exitTimer) { clearTimeout(exitTimer); exitTimer = null; }
    Array.prototype.forEach.call(document.querySelectorAll('.el.el-exiting'), function (el) {
      el.classList.remove('el-exiting');
      var exitName = el.dataset.exit;
      if (exitName) el.classList.remove('el-exit-' + exitName);
    });
  }
  function runExit(slide, done) {
    var els = slide ? slide.querySelectorAll('.el[data-exit]') : [];
    var any = false;
    var longest = 0;
    Array.prototype.forEach.call(els, function (el) {
      var exitName = el.dataset.exit;
      if (!exitName || exitName === 'none') return;
      any = true;
      el.classList.add('el-exiting');
      var cls = 'el-exit-' + exitName;
      el.classList.remove(cls);
      void el.offsetWidth;
      el.classList.add(cls);
      var delay = Number(el.style.getPropertyValue('--exit-delay').replace('ms', '')) || 0;
      longest = Math.max(longest, delay + 340);
    });
    if (!any || reducedMotion) { done(); return; }
    exitTimer = setTimeout(function () { exitTimer = null; done(); }, Math.min(380, longest));
  }
  function show(n, immediate) {
    var next = Math.max(0, Math.min(slides.length - 1, n));
    var dir = next < idx ? 'prev' : 'next';
    var changed = next !== idx || immediate;
    if (!changed || immediate || reducedMotion) { cancelExit(); commitShow(next, dir, changed, immediate); return; }
    var from = slides[idx];
    var hasExit = from && from.querySelector('.el[data-exit]:not([data-exit="none"])');
    if (!hasExit) { cancelExit(); commitShow(next, dir, changed, immediate); return; }
    /* Rapid navigation: an exit is still pending → skip it and switch at once. */
    if (exitTimer) { cancelExit(); commitShow(next, dir, changed, immediate); return; }
    runExit(from, function () { commitShow(next, dir, changed, immediate); });
  }
  function commitShow(next, dir, changed, immediate) {
    idx = next;
    slides.forEach(function (s, i) {
      if (i !== idx) {
        s.classList.remove('active');
        Array.prototype.slice.call(s.classList).forEach(function (c) { if (c.indexOf('transition-') === 0) s.classList.remove(c); });
      }
    });
    var cur = slides[idx];
    var dur = Number(cur.dataset.duration || 680);
    cur.style.setProperty('--slide-dur', Math.max(160, dur) + 'ms');
    Array.prototype.slice.call(cur.classList).forEach(function (c) { if (c.indexOf('transition-') === 0) cur.classList.remove(c); });
    cur.classList.add('active');
    if (!immediate && cur.dataset.transition !== 'none') {
      void cur.offsetWidth;
      transitionClasses(cur, dir).forEach(function (c) { cur.classList.add(c); });
    }
    counter.textContent = (idx + 1) + ' / ' + slides.length;
    progress.style.width = (((idx + 1) / slides.length) * 100) + '%';
    notesText.textContent = slideNotes(idx) || 'Slide này chưa có ghi chú diễn giả.';
    Array.prototype.forEach.call(menuList.children, function (b, i) { b.classList.toggle('active', i === idx); });
    try { history.replaceState(null, '', '#' + (idx + 1)); } catch (e) {}
    if (changed) {
      if (immediate) playEntrances(cur);
      else setTimeout(function () { if (idx === next) playEntrances(cur); }, 140);
    }
  }

  /* Table of contents */
  slides.forEach(function (s, i) {
    var b = document.createElement('button');
    var num = document.createElement('span'); num.className = 'n'; num.textContent = String(i + 1).padStart(2, '0');
    var label = document.createElement('span'); label.textContent = slideTitle(i);
    b.appendChild(num); b.appendChild(label);
    b.onclick = function () { show(i); menu.classList.remove('on'); };
    menuList.appendChild(b);
  });

  /* Auto-play */
  function setAuto(on) {
    if (autoTimer) { clearInterval(autoTimer); autoTimer = null; }
    autoOn = on;
    document.getElementById('ba').textContent = on ? '❚❚ Dừng' : '▶ Tự chạy';
    document.getElementById('ba').classList.toggle('active', on);
    if (on) autoTimer = setInterval(function () { if (idx < slides.length - 1) show(idx + 1); else setAuto(false); }, 12000);
  }
  document.getElementById('ba').onclick = function () { setAuto(!autoOn); };

  document.getElementById('bm').onclick = function () { menu.classList.toggle('on'); };
  document.getElementById('bp').onclick = function () { show(idx - 1); };
  document.getElementById('bx').onclick = function () { show(idx + 1); };
  document.getElementById('bn').onclick = function () { notesEl.classList.toggle('on'); };
  document.getElementById('bf').onclick = function () {
    if (!document.fullscreenElement) { if (document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(function () {}); }
    else if (document.exitFullscreen) document.exitFullscreen().catch(function () {});
  };
  document.getElementById('bt').onclick = function () { sec = 0; document.getElementById('bt').textContent = '00:00'; };
  setInterval(function () {
    sec++;
    document.getElementById('bt').textContent = String(Math.floor(sec / 60)).padStart(2, '0') + ':' + String(sec % 60).padStart(2, '0');
  }, 1000);
  black.onclick = function () { black.classList.remove('on'); };

  /* Grid overview */
  function toggleGrid() {
    if (!grid.children.length) {
      slides.forEach(function (s, i) {
        var b = document.createElement('div');
        var c = s.cloneNode(true);
        c.classList.remove('active');
        c.removeAttribute('style');
        c.inert = true;
        b.appendChild(c);
        b.tabIndex = 0;
        b.onclick = function () { show(i); grid.classList.remove('on'); };
        b.onkeydown = function (ev) { if (ev.key === 'Enter') b.onclick(); };
        grid.appendChild(b);
      });
    }
    grid.classList.toggle('on');
  }

  /* Keyboard */
  window.addEventListener('keydown', function (e) {
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
    if (e.ctrlKey || e.metaKey) return;
    var k = e.key.toLowerCase();
    if (['arrowright', 'pagedown', ' '].indexOf(k) !== -1) { e.preventDefault(); show(idx + 1); }
    else if (['arrowleft', 'pageup'].indexOf(k) !== -1) { e.preventDefault(); show(idx - 1); }
    else if (k === 'home') show(0);
    else if (k === 'end') show(slides.length - 1);
    else if (k === 'n') notesEl.classList.toggle('on');
    else if (k === 'f') document.getElementById('bf').onclick();
    else if (k === 'g') toggleGrid();
    else if (k === 'm') menu.classList.toggle('on');
    else if (k === 'a') setAuto(!autoOn);
    else if (k === 'b') black.classList.toggle('on');
    else if (k === 'l') toggleLaser();
    else if (k === 'escape') { menu.classList.remove('on'); grid.classList.remove('on'); black.classList.remove('on'); }
  });

  /* Touch swipe */
  window.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; }, { passive: true });
  window.addEventListener('touchend', function (e) {
    if (x0 === null) return;
    var t = e.target;
    if (t && t.closest && t.closest('.mp-cmp, .mp-map, .mp-quiz, #grid, #menu, #bar, #notes')) { x0 = null; return; }
    var d = e.changedTouches[0].clientX - x0;
    x0 = null;
    if (Math.abs(d) > 60) show(idx + (d < 0 ? 1 : -1));
  }, { passive: true });

  /* Laser pointer + click ripples */
  var laserEl = document.getElementById('mp-laser');
  var laserBtn = document.getElementById('bl');
  var laserOn = false, lx = 0, ly = 0, tx = 0, ty = 0;
  function toggleLaser() {
    laserOn = !laserOn;
    laserBtn.classList.toggle('active', laserOn);
    laserEl.style.opacity = laserOn ? '1' : '0';
    document.body.style.cursor = laserOn ? 'none' : '';
  }
  laserBtn.onclick = toggleLaser;
  window.addEventListener('pointermove', function (e) { tx = e.clientX; ty = e.clientY; }, { passive: true });
  window.addEventListener('pointerdown', function (e) {
    if (e.button !== 0) return;
    var r = document.createElement('div');
    r.className = 'mp-ripple';
    r.style.left = e.clientX + 'px';
    r.style.top = e.clientY + 'px';
    document.body.appendChild(r);
    setTimeout(function () { r.remove(); }, 520);
  }, { passive: true });
  (function loop() {
    if (laserOn) {
      lx += (tx - lx) * 0.25;
      ly += (ty - ly) * 0.25;
      laserEl.style.transform = 'translate3d(' + lx + 'px,' + ly + 'px,0) translate3d(-50%,-50%,0)';
    }
    requestAnimationFrame(loop);
  })();

  /* Interactive quizzes */
  function confetti() {
    if (reducedMotion) return;
    var colors = ['#B85D3B', '#c9a45c', '#4f7d3f'];
    for (var j = 0; j < 36; j++) {
      var d = document.createElement('i');
      d.style.cssText = 'position:fixed;z-index:120;left:50%;top:55%;width:7px;height:11px;pointer-events:none;background:' + colors[j % 3];
      document.body.appendChild(d);
      var anim = d.animate([
        { transform: 'none', opacity: 1 },
        { transform: 'translate(' + (Math.random() * 500 - 250) + 'px,' + (Math.random() * 300 - 100) + 'px) rotate(' + (Math.random() * 720) + 'deg)', opacity: 0 }
      ], { duration: 1300, easing: 'ease-out' });
      anim.onfinish = (function (node) { return function () { node.remove(); }; })(d);
    }
  }
  Array.prototype.forEach.call(document.querySelectorAll('.mp-quiz'), function (root) {
    var dataEl = root.querySelector('.mp-quiz-data');
    var qs = [];
    try { qs = JSON.parse(dataEl ? dataEl.textContent : '[]'); } catch (e) {}
    if (!qs.length) return;
    var qEl = root.querySelector('.mp-quiz-q');
    var optsEl = root.querySelector('.mp-quiz-opts');
    var fb = root.querySelector('.mp-quiz-fb');
    var scoreEl = root.querySelector('.mp-quiz-score');
    var reset = root.querySelector('.mp-quiz-reset');
    var qi = 0, score = 0, locked = false;
    function render() {
      var q = qs[qi];
      locked = false;
      qEl.textContent = (qs.length > 1 ? (qi + 1) + '. ' : '') + q.question;
      if (scoreEl) scoreEl.textContent = 'Điểm: ' + score + ' / ' + qs.length;
      optsEl.innerHTML = '';
      q.options.forEach(function (o) {
        var b = document.createElement('button');
        b.type = 'button'; b.className = 'mp-quiz-opt'; b.dataset.opt = o.id;
        var badge = document.createElement('span'); badge.className = 'mp-quiz-badge'; badge.textContent = o.label;
        var text = document.createElement('span'); text.className = 'mp-quiz-text'; text.textContent = o.text;
        var mark = document.createElement('span'); mark.className = 'mp-quiz-mark'; mark.setAttribute('aria-hidden', 'true');
        b.appendChild(badge); b.appendChild(text); b.appendChild(mark);
        b.addEventListener('click', function () { pick(b, q); });
        optsEl.appendChild(b);
      });
      fb.className = 'mp-quiz-fb';
      fb.textContent = qs.length > 1 ? 'Chọn một đáp án — điểm sẽ được tính sau mỗi câu.' : 'Nhấn chọn một đáp án để xem giải thích trực tiếp trên slide.';
      reset.style.display = 'none';
    }
    function pick(btn, q) {
      if (locked) return;
      locked = true;
      var ok = btn.dataset.opt === q.correctId;
      var opts = optsEl.querySelectorAll('.mp-quiz-opt');
      var rightText = '';
      Array.prototype.forEach.call(opts, function (b) {
        b.classList.add('is-locked');
        if (b.dataset.opt === q.correctId) { b.classList.add('is-correct'); rightText = b.querySelector('.mp-quiz-text').textContent; }
      });
      if (!ok) btn.classList.add('is-wrong');
      if (ok) { score++; if (scoreEl) scoreEl.textContent = 'Điểm: ' + score + ' / ' + qs.length; confetti(); }
      fb.className = 'mp-quiz-fb ' + (ok ? 'is-correct' : 'is-wrong');
      var explain = q.explanation || '';
      fb.textContent = ok ? ('Chính xác! ' + explain) : ('Chưa đúng rồi. Đáp án đúng: ' + rightText + (explain ? ' — ' + explain : ''));
      reset.style.display = 'inline-block';
      reset.textContent = qs.length > 1 ? (qi < qs.length - 1 ? 'Câu tiếp theo →' : '↺ Chơi lại') : '↺ Làm lại';
    }
    reset.onclick = function () {
      if (qs.length > 1) {
        if (qi < qs.length - 1) { qi++; }
        else { qi = 0; score = 0; if (scoreEl) scoreEl.textContent = 'Điểm: 0 / ' + qs.length; }
      }
      render();
    };
    render();
  });

  /* Before / After sliders */
  Array.prototype.forEach.call(document.querySelectorAll('.mp-cmp'), function (cmp) {
    var input = cmp.querySelector('input[type="range"]');
    if (input) input.addEventListener('input', function () { cmp.style.setProperty('--x', input.value + '%'); });
  });

  /* Interactive maps */
  Array.prototype.forEach.call(document.querySelectorAll('.mp-map'), function (root) {
    function select(id) {
      Array.prototype.forEach.call(root.querySelectorAll('[data-region]'), function (node) {
        var on = node.dataset.region === id;
        if (node.classList.contains('mp-region-info')) node.classList.toggle('on', on);
        else node.classList.toggle('is-sel', on);
        if (node.tagName === 'g') {
          var path = node.querySelector('path');
          var dot = node.querySelector('circle');
          if (path) { path.setAttribute('fill', on ? '${theme.accent}' : '${theme.bg}'); path.setAttribute('fill-opacity', on ? '0.92' : '0.72'); path.setAttribute('stroke', on ? '${theme.accent}' : '${theme.textMuted}'); path.setAttribute('stroke-width', on ? '2.5' : '1.2'); }
          if (dot) dot.setAttribute('r', on ? '6' : '4');
        }
      });
    }
    Array.prototype.forEach.call(root.querySelectorAll('[data-region]'), function (node) {
      node.addEventListener('click', function () { select(node.dataset.region); });
    });
  });

  window.addEventListener('resize', fit);
  window.addEventListener('beforeprint', function () { slides.forEach(function (s) { s.style.removeProperty('display'); }); });
  fit();
  var startFromHash = parseInt((window.location.hash || '').replace('#', ''), 10);
  show(startFromHash >= 1 ? startFromHash - 1 : 0, true);
  ${printMode ? 'window.addEventListener("load", function () { setTimeout(function () { window.print(); }, 450); });' : ''}
})();
</script>
</body>
</html>`;
}

export function downloadHtmlDeck(deck: Deck, showWatermark: boolean): void {
  const html = buildStandaloneHtml(deck, showWatermark, false);
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${slugifyTitle(deck.title)}.html`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function openPrintToPdf(deck: Deck, showWatermark: boolean): void {
  const html = buildStandaloneHtml(deck, showWatermark, true);
  const win = window.open('', '_blank', 'width=1280,height=780');
  if (!win) {
    alert('Trình duyệt đã chặn cửa sổ pop-up. Vui lòng cho phép pop-up để in PDF.');
    return;
  }
  win.document.open();
  win.document.write(html);
  win.document.close();
}
