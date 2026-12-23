import { ThemeId, ThemePalette } from '../types/deck';

export const STAGE_WIDTH = 1280;
export const STAGE_HEIGHT = 720;

export const FONT_OPTIONS = [
  { value: 'Be Vietnam Pro', label: 'Be Vietnam Pro — Sans Việt Nam' },
  { value: 'Lora', label: 'Lora — Serif Biên tập VN' },
  { value: 'Playfair Display', label: 'Playfair Display — Display Sang trọng' },
  { value: 'Inter', label: 'Inter — Hiện đại' },
  { value: 'JetBrains Mono', label: 'JetBrains Mono — Kỹ thuật' },
] as const;

export const FONT_STACK_MAP: Record<string, string> = {
  'Be Vietnam Pro': "'Be Vietnam Pro', 'Segoe UI', system-ui, -apple-system, sans-serif",
  Lora: "'Lora', 'Times New Roman', Georgia, serif",
  'Playfair Display': "'Playfair Display', 'Georgia', 'Times New Roman', serif",
  Inter: "'Inter', 'Be Vietnam Pro', 'Segoe UI', system-ui, sans-serif",
  'JetBrains Mono': "'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace",
};

export function getFontStack(fontFamily: string | undefined): string {
  if (!fontFamily) return FONT_STACK_MAP['Be Vietnam Pro'];
  return FONT_STACK_MAP[fontFamily] ?? `'${fontFamily}', 'Be Vietnam Pro', system-ui, sans-serif`;
}

export const THEMES: ThemePalette[] = [
  // FREE BASE THEMES
  {
    id: 'obsidian-editorial',
    name: 'Obsidian Editorial',
    collection: 'free',
    isPro: false,
    subtitle: 'Dark charcoal · warm terracotta accent',
    bg: '#161614',
    surface: '#20201d',
    surfaceAlt: '#292925',
    text: '#f3f1ec',
    textMuted: '#a6a197',
    accent: '#d97757',
    accentSecondary: '#8fb3a8',
    accentText: '#161614',
    border: 'rgba(243, 241, 236, 0.14)',
    headingFont: 'Playfair Display',
    bodyFont: 'Be Vietnam Pro',
    previewSwatches: ['#161614', '#20201d', '#f3f1ec', '#d97757'],
  },
  {
    id: 'warm-paper',
    name: 'Warm Paper',
    collection: 'free',
    isPro: false,
    subtitle: 'Editorial ivory · ink charcoal & sienna',
    bg: '#f7f3eb',
    surface: '#ede7db',
    surfaceAlt: '#e3dbcb',
    text: '#1f1d1a',
    textMuted: '#635d52',
    accent: '#b4532a',
    accentSecondary: '#2d5a53',
    accentText: '#fffaf2',
    border: 'rgba(31, 29, 26, 0.14)',
    headingFont: 'Lora',
    bodyFont: 'Be Vietnam Pro',
    previewSwatches: ['#f7f3eb', '#ede7db', '#1f1d1a', '#b4532a'],
  },
  {
    id: 'slate-minimal',
    name: 'Slate Minimal',
    collection: 'free',
    isPro: false,
    subtitle: 'Cool crisp white · deep slate navy',
    bg: '#f4f6f9',
    surface: '#e8edf3',
    surfaceAlt: '#dce4ee',
    text: '#111827',
    textMuted: '#526072',
    accent: '#2563eb',
    accentSecondary: '#0f766e',
    accentText: '#ffffff',
    border: 'rgba(17, 24, 39, 0.12)',
    headingFont: 'Be Vietnam Pro',
    bodyFont: 'Be Vietnam Pro',
    previewSwatches: ['#f4f6f9', '#e8edf3', '#111827', '#2563eb'],
  },

  // PRO PACK: "NHÀ TÔI CÓ 5 NÀNG DÂU" (The Quintessential Quintuplets)
  {
    id: 'quint-ichika',
    name: 'Ichika',
    collection: 'quints',
    isPro: true,
    subtitle: 'Soft pastel pink · editorial chic',
    characterName: 'Ichika Nakano',
    characterTitle: 'Chị cả · Diễn viên & Thanh lịch',
    motif: 'earring',
    bg: '#fdf4f5',
    surface: '#f7e4e7',
    surfaceAlt: '#efd3d8',
    text: '#3a2228',
    textMuted: '#7d5660',
    accent: '#d96c87',
    accentSecondary: '#d9a441',
    accentText: '#fff9fa',
    border: 'rgba(58, 34, 40, 0.13)',
    headingFont: 'Playfair Display',
    bodyFont: 'Be Vietnam Pro',
    previewSwatches: ['#fdf4f5', '#f7e4e7', '#d96c87', '#d9a441'],
  },
  {
    id: 'quint-nino',
    name: 'Nino',
    collection: 'quints',
    isPro: true,
    subtitle: 'Bold violet · modern high-contrast',
    characterName: 'Nino Nakano',
    characterTitle: 'Chị hai · Cá tính & Thời thượng',
    motif: 'butterfly',
    bg: '#160d24',
    surface: '#231438',
    surfaceAlt: '#311d4d',
    text: '#f8f2ff',
    textMuted: '#c5b0df',
    accent: '#c084fc',
    accentSecondary: '#f472b6',
    accentText: '#160d24',
    border: 'rgba(192, 132, 252, 0.28)',
    headingFont: 'Playfair Display',
    bodyFont: 'Be Vietnam Pro',
    previewSwatches: ['#160d24', '#231438', '#c084fc', '#f472b6'],
  },
  {
    id: 'quint-miku',
    name: 'Miku',
    collection: 'quints',
    isPro: true,
    subtitle: 'Calm deep cyan-blue · minimalist classic',
    characterName: 'Miku Nakano',
    characterTitle: 'Em ba · Trầm lắng & Đam mê lịch sử',
    motif: 'headphones',
    bg: '#0d1b24',
    surface: '#142936',
    surfaceAlt: '#1d3849',
    text: '#ecf5f9',
    textMuted: '#91b0c1',
    accent: '#38bdf8',
    accentSecondary: '#67e8f9',
    accentText: '#081822',
    border: 'rgba(56, 189, 248, 0.24)',
    headingFont: 'Lora',
    bodyFont: 'Be Vietnam Pro',
    previewSwatches: ['#0d1b24', '#142936', '#38bdf8', '#91b0c1'],
  },
  {
    id: 'quint-yotsuba',
    name: 'Yotsuba',
    collection: 'quints',
    isPro: true,
    subtitle: 'Warm orange-green · energetic & playful',
    characterName: 'Yotsuba Nakano',
    characterTitle: 'Em tư · Năng động & Tươi sáng',
    motif: 'ribbon',
    bg: '#fff9f0',
    surface: '#ffefd9',
    surfaceAlt: '#eaf7e4',
    text: '#23311e',
    textMuted: '#586c51',
    accent: '#f07124',
    accentSecondary: '#2f9e44',
    accentText: '#fffdf9',
    border: 'rgba(35, 49, 30, 0.14)',
    headingFont: 'Be Vietnam Pro',
    bodyFont: 'Be Vietnam Pro',
    previewSwatches: ['#fff9f0', '#f07124', '#2f9e44', '#ffefd9'],
  },
  {
    id: 'quint-itsuki',
    name: 'Itsuki',
    collection: 'quints',
    isPro: true,
    subtitle: 'Warm crimson-red · structured academic',
    characterName: 'Itsuki Nakano',
    characterTitle: 'Em út · Nghiêm túc & Học thuật',
    motif: 'stars',
    bg: '#faf4f0',
    surface: '#f1e4dc',
    surfaceAlt: '#e6d2c7',
    text: '#2d1618',
    textMuted: '#6f4b4f',
    accent: '#b92b37',
    accentSecondary: '#d99026',
    accentText: '#fffaf7',
    border: 'rgba(185, 43, 55, 0.2)',
    headingFont: 'Lora',
    bodyFont: 'Be Vietnam Pro',
    previewSwatches: ['#faf4f0', '#b92b37', '#d99026', '#2d1618'],
  },
];

export const FREE_THEMES = THEMES.filter((t) => !t.isPro);
export const QUINT_THEMES = THEMES.filter((t) => t.collection === 'quints');

export function getTheme(id: ThemeId | string | undefined): ThemePalette {
  return THEMES.find((t) => t.id === id) ?? THEMES[0];
}

/**
 * Re-maps standard semantic colors in a slide deck when switching themes
 * so users can swap between Free and Quint themes with one click.
 */
export function remapColorForTheme(
  oldTheme: ThemePalette,
  newTheme: ThemePalette,
  color: string | undefined
): string | undefined {
  if (!color) return color;
  const c = color.toLowerCase();
  if (c === oldTheme.bg.toLowerCase()) return newTheme.bg;
  if (c === oldTheme.surface.toLowerCase()) return newTheme.surface;
  if (c === oldTheme.surfaceAlt.toLowerCase()) return newTheme.surfaceAlt;
  if (c === oldTheme.text.toLowerCase()) return newTheme.text;
  if (c === oldTheme.textMuted.toLowerCase()) return newTheme.textMuted;
  if (c === oldTheme.accent.toLowerCase()) return newTheme.accent;
  if (c === oldTheme.accentSecondary.toLowerCase()) return newTheme.accentSecondary;
  if (c === oldTheme.accentText.toLowerCase()) return newTheme.accentText;
  if (c === oldTheme.border.toLowerCase()) return newTheme.border;
  return color;
}
