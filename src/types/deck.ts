export type TransitionType =
  | 'none'
  | 'fade'
  | 'slide'
  | 'zoom'
  | 'blur'
  | 'push3d'
  | 'curtain'
  | 'parallax'
  | 'morph';

export type EntranceType =
  | 'none'
  | 'fade-in'
  | 'fade-up'
  | 'blur-up'
  | 'blur-scale'
  | 'scale-in'
  | 'float-in'
  | 'slide-left'
  | 'slide-right'
  | 'mask-reveal'
  | 'pop'
  | 'word-roll'
  | 'count-up'
  | 'flip-in'
  | 'tilt-in'
  | 'zoom-out'
  | 'drop-in'
  | 'wipe-up'
  | 'rise-blur'
  | 'clip-reveal-left'
  | 'clip-reveal-up'
  | 'pop-soft'
  | 'zoom-out-settle';

/** Looping, non-blocking emphasis animations (transform / opacity / filter only). */
export type EmphasisType =
  | 'none'
  | 'float-gentle'
  | 'pulse-soft'
  | 'glow-breathe'
  | 'shake-soft'
  | 'shimmer';

/** One-shot exit animations played when the slide is left. */
export type ExitType =
  | 'none'
  | 'fade-down-out'
  | 'scale-out-soft'
  | 'slide-right-out'
  | 'blur-out'
  | 'wipe-down-out';

export type ElementType =
  | 'text'
  | 'shape'
  | 'image'
  | 'chart'
  | 'timeline'
  | 'interactive-map'
  | 'interactive-compare'
  | 'interactive-quiz'
  | 'custom-interactive';

export type TextAlign = 'left' | 'center' | 'right';

export type FontFamilyKey =
  | 'Be Vietnam Pro'
  | 'Lora'
  | 'Playfair Display'
  | 'Inter'
  | 'JetBrains Mono';

export interface MapRegionData {
  id: string;
  name: string;
  capital: string;
  area: string;
  population: string;
  highlight: string;
  color?: string;
}

export interface CompareSlideData {
  title: string;
  beforeLabel: string;
  afterLabel: string;
  beforeCaption: string;
  afterCaption: string;
  beforeYear: string;
  afterYear: string;
  theme: 'urban' | 'forest' | 'coastal';
  /** Optional custom scene images (data URLs / http URLs) for imported decks; fall back to the built-in illustrations. */
  beforeImage?: string;
  afterImage?: string;
}

export interface QuizOption {
  id: string;
  label: string;
  text: string;
}

export interface QuizQuestion {
  id: string;
  question: string;
  options: QuizOption[];
  correctId: string;
  explanation?: string;
}

export interface QuizBlockData {
  badge?: string;
  question: string;
  options: QuizOption[];
  correctId: string;
  explanation: string;
  /** Optional multi-question mode (score, next, replay); falls back to the single question fields. */
  questions?: QuizQuestion[];
}

export interface ChartItem {
  id: string;
  label: string;
  value: number;
  color?: string;
}

export interface ChartBlockData {
  badge?: string;
  title: string;
  subtitle?: string;
  /** Đơn vị hiển thị sau mỗi giá trị, ví dụ "%", "triệu tấn" */
  unit?: string;
  items: ChartItem[];
}

export interface TimelineItem {
  id: string;
  time: string;
  title: string;
  description?: string;
}

export interface TimelineBlockData {
  badge?: string;
  title: string;
  items: TimelineItem[];
}

export interface SlideElement {
  id: string;
  type: ElementType;
  /** Optional explicit key for Morph / Magic Move matching (falls back to id) */
  morphId?: string;
  x: number;
  y: number;
  w: number;
  h: number;
  rotation?: number;
  opacity?: number;
  zIndex?: number;
  entrance?: EntranceType;
  entranceDelay?: number;
  /** Optional entrance duration override in ms (Fast 300 / Normal 550 / Slow 850). */
  entranceDuration?: number;
  emphasis?: EmphasisType;
  emphasisDelay?: number;
  exit?: ExitType;
  exitDelay?: number;

  // Text properties
  text?: string;
  fontFamily?: FontFamilyKey;
  fontSize?: number;
  fontWeight?: number;
  fontStyle?: 'normal' | 'italic';
  color?: string;
  textAlign?: TextAlign;
  lineHeight?: number;
  letterSpacing?: number;

  // Box / Shape properties
  background?: string;
  borderColor?: string;
  borderWidth?: number;
  borderRadius?: number;
  shapeKind?: 'rect' | 'pill' | 'circle' | 'line';
  padding?: number;

  // Image properties
  src?: string;
  /** Semantic photo description used to look up a topic-relevant stock image. */
  imageQuery?: string;
  alt?: string;
  objectFit?: 'cover' | 'contain';

  // Interactive block payloads
  mapData?: {
    title: string;
    subtitle?: string;
    regions: MapRegionData[];
  };
  compareData?: CompareSlideData;
  quizData?: QuizBlockData;
  chartData?: ChartBlockData;
  timelineData?: TimelineBlockData;
  customInteractive?: {
    title?: string;
    prompt?: string;
    html: string;
  };
}

export interface Slide {
  id: string;
  title: string;
  background?: string;
  transition: TransitionType;
  transitionDuration?: number;
  notes?: string;
  elements: SlideElement[];
}

export type ThemeId =
  | 'obsidian-editorial'
  | 'warm-paper'
  | 'slate-minimal'
  | 'quint-ichika'
  | 'quint-nino'
  | 'quint-miku'
  | 'quint-yotsuba'
  | 'quint-itsuki';

export interface ThemePalette {
  id: ThemeId;
  name: string;
  collection: 'free' | 'quints';
  isPro: boolean;
  subtitle: string;
  characterName?: string;
  characterTitle?: string;
  motif?: 'earring' | 'butterfly' | 'headphones' | 'ribbon' | 'stars';
  bg: string;
  surface: string;
  surfaceAlt: string;
  text: string;
  textMuted: string;
  accent: string;
  accentSecondary: string;
  accentText: string;
  border: string;
  headingFont: FontFamilyKey;
  bodyFont: FontFamilyKey;
  previewSwatches: [string, string, string, string];
}

export interface Deck {
  id: string;
  title: string;
  subtitle?: string;
  themeId: ThemeId;
  createdAt: string;
  updatedAt: string;
  slides: Slide[];
  isDemo?: boolean;
  demoTag?: string;
}

export type AIProvider =
  | 'prompt-only'
  | 'gemini'
  | 'claude'
  | 'openai'
  | 'custom';

export interface ProviderConfig {
  apiKey: string;
  model: string;
  baseUrl?: string;
}

export type CursorMode = 'default' | 'laser' | 'spotlight' | 'quints';

export type QuintId = 'ichika' | 'nino' | 'miku' | 'yotsuba' | 'itsuki';

export interface AppSettings {
  selectedProvider: AIProvider;
  providers: {
    gemini: ProviderConfig;
    claude: ProviderConfig;
    openai: ProviderConfig;
    custom: ProviderConfig;
  };
  isPro: boolean;
  billingCycle: 'monthly' | 'yearly';
  studioMode: 'dark' | 'light';
  activeCharacter: QuintId;
  cursorMode: CursorMode;
}

export interface PromptRequest {
  topic: string;
  audience: string;
  slideCount: number;
  themeId: ThemeId;
  includeInteractive: boolean;
}
