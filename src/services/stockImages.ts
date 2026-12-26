import { Deck, Slide, SlideElement, ThemePalette } from '../types/deck';
import { STAGE_WIDTH } from '../data/themes';

/**
 * Topic-relevant stock photo lookup for AI-generated decks.
 *
 * The app is 100% static: we query public, CORS-enabled image APIs directly from
 * the browser (Wikimedia Commons first, Openverse as fallback) using semantic
 * keywords instead of guessing photo ids. Every lookup degrades gracefully to
 * the existing `src` when offline or rate-limited.
 */

export interface StockImageResult {
  url: string;
  title: string;
  author?: string;
  license?: string;
  source: 'wikimedia' | 'openverse';
  width: number;
  height: number;
}

export interface StockImageOptions {
  /** Prefer wide photos (16:9 slides). Defaults to true. */
  landscape?: boolean;
  /** Minimum width in pixels (default 640). */
  minWidth?: number;
  signal?: AbortSignal;
}

const cache = new Map<string, Promise<StockImageResult | null>>();
const SEARCH_TIMEOUT_MS = 6500;

/** Random/placeholder image hosts that ignore the keyword and return unrelated photos. */
export function isUnrelatedStockUrl(src: string | undefined | null): boolean {
  if (!src) return true;
  const s = src.trim();
  if (!s) return true;
  return /(^|\/\/)(picsum\.photos|loremflickr\.com|placehold\.co|placekitten\.com|source\.unsplash\.com|dummyimage\.com|placeimg\.com|picsum\.dev)\b/i.test(
    s
  );
}

function hashString(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function stripHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/<[^>]*>/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Turns free text (Vietnamese or English) into a compact search query. */
export function normalizeImageQuery(raw: string | undefined | null): string {
  return String(raw ?? '')
    .replace(/[•·|/\\()[\]{}"'“”‘’<>]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 80);
}

async function fetchWithTimeout(url: string, external?: AbortSignal): Promise<Response | null> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), SEARCH_TIMEOUT_MS);
  const onAbort = () => ctrl.abort();
  external?.addEventListener('abort', onAbort);
  try {
    const res = await fetch(url, {
      signal: ctrl.signal,
      headers: { Accept: 'application/json' },
      mode: 'cors',
    });
    if (!res.ok) return null;
    return res;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
    external?.removeEventListener('abort', onAbort);
  }
}

interface WikimediaPage {
  title?: string;
  imageinfo?: Array<{
    thumburl?: string;
    url?: string;
    thumbwidth?: number;
    thumbheight?: number;
    width?: number;
    height?: number;
    mime?: string;
    extmetadata?: Record<string, { value?: string }>;
  }>;
}

async function searchWikimedia(
  query: string,
  opts: Required<Pick<StockImageOptions, 'landscape' | 'minWidth'>> & { signal?: AbortSignal }
): Promise<StockImageResult[]> {
  const params = new URLSearchParams({
    action: 'query',
    format: 'json',
    origin: '*',
    generator: 'search',
    gsrnamespace: '6',
    gsrsearch: `filetype:bitmap ${query}`,
    gsrlimit: '12',
    prop: 'imageinfo',
    iiprop: 'url|size|mime|extmetadata',
    iiurlwidth: '1600',
  });
  const res = await fetchWithTimeout(
    `https://commons.wikimedia.org/w/api.php?${params.toString()}`,
    opts.signal
  );
  if (!res) return [];
  let json: unknown;
  try {
    json = await res.json();
  } catch {
    return [];
  }
  const pages = (json as { query?: { pages?: Record<string, WikimediaPage> } })?.query?.pages;
  if (!pages) return [];
  const out: StockImageResult[] = [];
  for (const page of Object.values(pages)) {
    const info = page?.imageinfo?.[0];
    if (!info) continue;
    const mime = info.mime || '';
    if (mime && !/^image\/(jpeg|png|webp)$/i.test(mime)) continue;
    const width = info.width || 0;
    const height = info.height || 0;
    const url = info.thumburl || info.url || '';
    if (!url || !/^https:\/\//i.test(url)) continue;
    if (width > 0 && width < opts.minWidth) continue;
    if (opts.landscape && width > 0 && height > 0) {
      const ratio = width / height;
      if (ratio < 1.15 || ratio > 2.6) continue;
    }
    const meta = info.extmetadata || {};
    out.push({
      url: url.replace(/[?&]utm_[^&]+/g, ''),
      title: stripHtml(page.title || '').replace(/^File:/i, '').replace(/\.(jpe?g|png|webp)$/i, ''),
      author: stripHtml(meta.Artist?.value) || undefined,
      license: stripHtml(meta.LicenseShortName?.value) || undefined,
      source: 'wikimedia',
      width,
      height,
    });
  }
  return out;
}

interface OpenverseResult {
  url?: string;
  title?: string;
  creator?: string;
  license?: string;
  width?: number;
  height?: number;
  mature?: boolean;
}

async function searchOpenverse(
  query: string,
  opts: Required<Pick<StockImageOptions, 'landscape' | 'minWidth'>> & { signal?: AbortSignal }
): Promise<StockImageResult[]> {
  const params = new URLSearchParams({
    q: query,
    page_size: '12',
    license_type: 'commercial',
    mature: 'false',
    ...(opts.landscape ? { aspect_ratio: 'wide' } : {}),
  });
  const res = await fetchWithTimeout(
    `https://api.openverse.org/v1/images/?${params.toString()}`,
    opts.signal
  );
  if (!res) return [];
  let json: unknown;
  try {
    json = await res.json();
  } catch {
    return [];
  }
  const results = (json as { results?: OpenverseResult[] })?.results;
  if (!Array.isArray(results)) return [];
  const out: StockImageResult[] = [];
  for (const r of results) {
    if (!r?.url || r.mature) continue;
    if (!/^https:\/\//i.test(r.url)) continue;
    const width = r.width || 0;
    const height = r.height || 0;
    if (width > 0 && width < opts.minWidth) continue;
    out.push({
      url: r.url,
      title: normalizeImageQuery(r.title || query),
      author: r.creator || undefined,
      license: r.license || undefined,
      source: 'openverse',
      width,
      height,
    });
  }
  return out;
}

/**
 * Finds a topic-relevant photo for a keyword query. Deterministic for the same
 * query (first result from a stable, shuffled-by-hash slice of the top hits).
 */
export async function searchRelevantImage(
  rawQuery: string,
  options: StockImageOptions = {}
): Promise<StockImageResult | null> {
  const query = normalizeImageQuery(rawQuery);
  if (!query) return null;
  const opts = {
    landscape: options.landscape ?? true,
    minWidth: options.minWidth ?? 640,
    signal: options.signal,
  };
  const cacheKey = `${query}|${opts.landscape ? 'w' : 'a'}|${opts.minWidth}`;
  const hit = cache.get(cacheKey);
  if (hit) return hit;

  const job = (async () => {
    let results = await searchWikimedia(query, opts);
    if (results.length === 0) results = await searchOpenverse(query, opts);
    if (results.length === 0) return null;
    // Stable pick so regenerating the same topic keeps the same photo.
    const top = results.slice(0, Math.min(4, results.length));
    return top[hashString(query) % top.length];
  })();

  cache.set(cacheKey, job);
  const result = await job;
  if (!result) cache.delete(cacheKey);
  return result;
}

/**
 * Returns up to `limit` distinct topic matches so the inspector can show a small
 * gallery the user picks from (the auto path still uses searchRelevantImage).
 */
export async function searchRelevantImages(
  rawQuery: string,
  options: StockImageOptions & { limit?: number } = {}
): Promise<StockImageResult[]> {
  const query = normalizeImageQuery(rawQuery);
  if (!query) return [];
  const limit = Math.max(1, Math.min(12, options.limit ?? 6));
  const opts = {
    landscape: options.landscape ?? true,
    minWidth: options.minWidth ?? 640,
    signal: options.signal,
  };
  const results = await searchWikimedia(query, opts);
  if (results.length < limit) {
    const extra = await searchOpenverse(query, opts);
    const seen = new Set(results.map((r) => r.url));
    for (const r of extra) {
      if (results.length >= limit) break;
      if (seen.has(r.url)) continue;
      seen.add(r.url);
      results.push(r);
    }
  }
  const seen = new Set<string>();
  const unique: StockImageResult[] = [];
  for (const r of results) {
    if (seen.has(r.url)) continue;
    seen.add(r.url);
    unique.push(r);
    if (unique.length >= limit) break;
  }
  return unique;
}

/** Resolves a usable image URL for an element, or null when nothing relevant was found. */
export async function resolveImageSrcForElement(
  element: SlideElement,
  slideTitle: string,
  options: StockImageOptions = {}
): Promise<string | null> {
  const query =
    normalizeImageQuery(element.imageQuery) ||
    (isUnrelatedStockUrl(element.src) ? normalizeImageQuery(element.alt) : '') ||
    normalizeImageQuery(element.alt) ||
    normalizeImageQuery(slideTitle);
  if (!query) return null;
  const result = await searchRelevantImage(query, options);
  return result?.url ?? null;
}

function elementNeedsImageResolution(el: SlideElement): boolean {
  if (el.type !== 'image') return false;
  if (el.imageQuery && el.imageQuery.trim()) return true;
  return isUnrelatedStockUrl(el.src);
}

/**
 * Replaces placeholder / keyword-less stock URLs on image elements with real
 * topic-matched photos. Elements that already have a concrete URL and no
 * `imageQuery` are left untouched, so user-provided images are never changed.
 */
export async function resolveDeckImages(deck: Deck): Promise<Deck> {
  const slides: Slide[] = [];
  let anyChanged = false;
  for (const slide of deck.slides) {
    let slideChanged = false;
    const elements: SlideElement[] = [];
    for (const el of slide.elements) {
      if (!elementNeedsImageResolution(el)) {
        elements.push(el);
        continue;
      }
      const result = await searchRelevantImage(
        el.imageQuery || el.alt || slide.title || deck.title
      );
      if (result) {
        slideChanged = true;
        elements.push({ ...el, src: result.url, alt: el.alt || result.title });
      } else {
        elements.push(el);
      }
    }
    if (slideChanged) anyChanged = true;
    slides.push(slideChanged ? { ...slide, elements } : slide);
  }
  return anyChanged ? { ...deck, slides } : deck;
}

/** Same as resolveDeckImages but for a single slide (used by layout insertion). */
export async function resolveSlideImages(slide: Slide, topicHint?: string): Promise<Slide> {
  let changed = false;
  const elements: SlideElement[] = [];
  for (const el of slide.elements) {
    if (!elementNeedsImageResolution(el)) {
      elements.push(el);
      continue;
    }
    const result = await searchRelevantImage(
      el.imageQuery || el.alt || topicHint || slide.title
    );
    if (result) {
      changed = true;
      elements.push({ ...el, src: result.url, alt: el.alt || result.title });
    } else {
      elements.push(el);
    }
  }
  return changed ? { ...slide, elements } : slide;
}

/** Small helper for layout builders: tags image elements with a topic query. */
export function withImageQuery(el: SlideElement, query: string): SlideElement {
  return { ...el, imageQuery: normalizeImageQuery(query) || undefined };
}

export function imageQueryFromTitle(slideTitle: string | undefined, theme?: ThemePalette): string {
  return normalizeImageQuery(slideTitle) || normalizeImageQuery(theme?.name) || 'abstract background';
}

export const STOCK_STAGE_WIDTH = STAGE_WIDTH;
