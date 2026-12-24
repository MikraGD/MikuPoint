import {
  CompareSlideData,
  Deck,
  MapRegionData,
  QuizOption,
  QuizQuestion,
  Slide,
  SlideElement,
  ThemeId,
  ThemePalette,
} from '../types/deck';
import { getTheme } from '../data/themes';

/**
 * Imports standalone HTML presentation decks (e.g. the "Lớp 7/3 – Môi trường nhiệt đới châu Phi"
 * editorial deck format: <section class="slide">, .hero/.full-R/.lay-arch/.cols/.vs/.gal/.quiz/.cmp/.map,
 * <aside> speaker notes, inline JS quiz data) into an editable MikuPoint Deck.
 * 100% client-side using DOMParser — the imported HTML is never injected into the page.
 */

const INK_BG = '#132018';
const INK_TEXT = '#ffffff';
const INK_MUTED = '#e4e2da';
const INK_LINE = 'rgba(255,255,255,0.25)';
const HERO_SHADE =
  'linear-gradient(90deg, rgba(19,32,24,0.97) 0%, rgba(19,32,24,0.84) 42%, rgba(19,32,24,0.15) 100%)';
const OVERLAY_SHADE = 'linear-gradient(90deg, rgba(19,32,24,0.96) 45%, rgba(19,32,24,0.2) 100%)';

let importSeq = 0;
function hid(prefix: string): string {
  importSeq += 1;
  return `${prefix}-imp-${Date.now().toString(36).slice(-4)}${importSeq}`;
}

interface Ctx {
  theme: ThemePalette;
  dark: boolean;
  text: string;
  muted: string;
  line: string;
}

function makeCtx(theme: ThemePalette, dark: boolean): Ctx {
  return {
    theme,
    dark,
    text: dark ? INK_TEXT : theme.text,
    muted: dark ? INK_MUTED : theme.textMuted,
    line: dark ? INK_LINE : theme.border,
  };
}

function text(ctx: Ctx, partial: Partial<SlideElement> & { x: number; y: number; w: number; h: number; text: string }): SlideElement {
  return {
    id: hid('txt'),
    type: 'text',
    fontFamily: ctx.theme.bodyFont,
    fontSize: 20,
    fontWeight: 400,
    lineHeight: 1.5,
    color: ctx.text,
    ...partial,
  };
}

function shape(ctx: Ctx, partial: Partial<SlideElement> & { x: number; y: number; w: number; h: number }): SlideElement {
  return {
    id: hid('shp'),
    type: 'shape',
    shapeKind: 'rect',
    background: ctx.theme.accent,
    ...partial,
  };
}

function image(
  ctx: Ctx,
  partial: Partial<SlideElement> & { x: number; y: number; w: number; h: number; src: string }
): SlideElement {
  return {
    id: hid('img'),
    type: 'image',
    alt: '',
    objectFit: 'cover',
    borderRadius: 22,
    ...partial,
  };
}

/* ------------------------------------------------------------------ */
/* DOM text helpers                                                   */
/* ------------------------------------------------------------------ */

function inlineText(node: Node | null, isRoot = false): string {
  if (!node) return '';
  if (node.nodeType === 3) return node.textContent ?? '';
  if (node.nodeType !== 1) return '';
  const el = node as Element;
  const tag = el.tagName.toLowerCase();
  if (tag === 'br') return '\n';
  // Skip non-content descendants, but allow the root itself (e.g. elText(aside) for speaker notes).
  if (!isRoot && (tag === 'script' || tag === 'style' || tag === 'aside' || tag === 'footer' || tag === 'svg')) return '';
  let out = '';
  Array.from(el.childNodes).forEach((c) => {
    out += inlineText(c);
  });
  return out;
}

function cleanText(s: string): string {
  return s
    .replace(/\u00a0/g, ' ')
    .split('\n')
    .map((line) => line.replace(/[ \t]+/g, ' ').trim())
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function elText(node: Node | null): string {
  return cleanText(inlineText(node, true));
}

function estLines(text: string, width: number, fontSize: number): number {
  const cpl = Math.max(8, Math.floor(width / (fontSize * 0.54)));
  return text.split('\n').reduce((n, line) => n + Math.max(1, Math.ceil(line.length / cpl)), 0);
}

function textHeight(text: string, width: number, fontSize: number, lineHeight: number): number {
  return Math.ceil(estLines(text, width, fontSize) * fontSize * lineHeight + 8);
}

function matchStyle(style: string, prop: string): string | null {
  const m = style.match(new RegExp(`(?:^|;)\\s*${prop}\\s*:\\s*([^;]+)`, 'i'));
  return m ? m[1].trim() : null;
}

function parsePx(value: string | null | undefined): number | null {
  if (!value) return null;
  const m = value.match(/(-?\d+(?:\.\d+)?)px/);
  return m ? Number(m[1]) : null;
}

function cleanSrc(src: string | null | undefined): string {
  const s = (src || '').trim();
  if (!s) return '';
  if (/^data:image\//i.test(s) || /^https?:\/\//i.test(s) || s.startsWith('/')) return s;
  return '';
}

function directChildren(el: Element, tag: string): Element[] {
  return Array.from(el.children).filter((c) => c.tagName.toLowerCase() === tag);
}

function serializeSvg(svg: Element): string {
  try {
    const clone = svg.cloneNode(true) as Element;
    Array.from(clone.querySelectorAll('script')).forEach((n) => n.remove());
    Array.from(clone.querySelectorAll('*')).forEach((n) => {
      Array.from(n.attributes).forEach((a) => {
        if (/^on/i.test(a.name)) n.removeAttribute(a.name);
      });
    });
    clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    const xml = new XMLSerializer().serializeToString(clone);
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(xml)}`;
  } catch {
    return '';
  }
}

/* ------------------------------------------------------------------ */
/* Quiz data extraction (JS array literal in inline <script>)         */
/* ------------------------------------------------------------------ */

function parseJsLiteral(src: string): unknown {
  let i = 0;
  const n = src.length;
  const skipWs = () => {
    while (i < n) {
      const c = src[i];
      if (c === ' ' || c === '\n' || c === '\r' || c === '\t') {
        i++;
        continue;
      }
      if (c === '/' && src[i + 1] === '/') {
        while (i < n && src[i] !== '\n') i++;
        continue;
      }
      if (c === '/' && src[i + 1] === '*') {
        i += 2;
        while (i < n && !(src[i] === '*' && src[i + 1] === '/')) i++;
        i += 2;
        continue;
      }
      break;
    }
  };
  const parseString = (): string => {
    const quote = src[i];
    i++;
    let out = '';
    while (i < n) {
      const c = src[i];
      if (c === '\\') {
        const nx = src[i + 1];
        i += 2;
        if (nx === 'n') out += '\n';
        else if (nx === 't') out += '\t';
        else if (nx === 'r') out += '\r';
        else if (nx === 'u') {
          const hex = src.slice(i, i + 4);
          out += String.fromCharCode(parseInt(hex, 16) || 0);
          i += 4;
        } else out += nx ?? '';
        continue;
      }
      if (c === quote) {
        i++;
        break;
      }
      out += c;
      i++;
    }
    return out;
  };
  const parseValue = (): unknown => {
    skipWs();
    const c = src[i];
    if (c === '[') {
      i++;
      const arr: unknown[] = [];
      while (i < n) {
        skipWs();
        if (src[i] === ']') {
          i++;
          break;
        }
        arr.push(parseValue());
        skipWs();
        if (src[i] === ',') i++;
        else if (src[i] === ']') {
          i++;
          break;
        } else i++;
      }
      return arr;
    }
    if (c === '"' || c === "'" || c === '`') return parseString();
    if (c === '-' || c === '+' || (c >= '0' && c <= '9') || c === '.') {
      const start = i;
      i++;
      while (i < n && /[0-9.eE+-]/.test(src[i])) i++;
      const num = Number(src.slice(start, i));
      return Number.isFinite(num) ? num : 0;
    }
    if (src.startsWith('true', i)) {
      i += 4;
      return true;
    }
    if (src.startsWith('false', i)) {
      i += 5;
      return false;
    }
    if (src.startsWith('null', i)) {
      i += 4;
      return null;
    }
    const start = i;
    while (i < n && !/[,\][{]/.test(src[i])) i++;
    if (i === start) i++;
    return src.slice(start, i).trim();
  };
  return parseValue();
}

function toQuizQuestions(raw: unknown): QuizQuestion[] {
  if (!Array.isArray(raw)) return [];
  const out: QuizQuestion[] = [];
  raw.forEach((item) => {
    if (!Array.isArray(item)) return;
    const question = String(item[0] ?? '').trim();
    const optsRaw = Array.isArray(item[1]) ? item[1] : [];
    const correctIdx = Number(item[2] ?? 0);
    if (!question || optsRaw.length === 0) return;
    const options: QuizOption[] = optsRaw.map((o, i) => ({
      id: String.fromCharCode(97 + i),
      label: String.fromCharCode(65 + i),
      text: String(o),
    }));
    const correct = options[correctIdx] ?? options[0];
    out.push({ id: `q${out.length + 1}`, question, options, correctId: correct.id, explanation: '' });
  });
  return out;
}

function extractQuizQuestions(doc: Document): QuizQuestion[] {
  const scripts = Array.from(doc.querySelectorAll('script'))
    .map((s) => s.textContent || '')
    .join('\n');
  const m = scripts.match(/(?:const|let|var)\s+Q\s*=\s*(\[[\s\S]*?\])\s*;/);
  if (!m) return [];
  try {
    return toQuizQuestions(parseJsLiteral(m[1]));
  } catch {
    return [];
  }
}

function parseCompareData(sec: Element, title: string): CompareSlideData {
  const cmp = sec.querySelector('.cmp');
  let caption = '';
  if (cmp && cmp.nextElementSibling) caption = elText(cmp.nextElementSibling);
  const left = caption.match(/Bên trái:\s*([^.]+?)(?:\.|$)/i)?.[1]?.trim();
  const right = caption.match(/Bên phải:\s*([^.]+?)(?:\.|$)/i)?.[1]?.trim();
  // Original layout: the `.after` layer is clipped to the LEFT (revealed) side, the base <svg> stays on the RIGHT.
  // MikuPoint slider: the "before" layer is clipped on the left, "after" is the base layer on the right.
  // So the original `.after` scene becomes beforeImage (left) and the base scene becomes afterImage (right).
  let beforeImage: string | undefined;
  let afterImage: string | undefined;
  if (cmp) {
    const baseSvg = Array.from(cmp.children).find((c) => c.tagName.toLowerCase() === 'svg');
    const afterSvg = cmp.querySelector('.after svg');
    if (baseSvg && afterSvg) {
      const rightUrl = serializeSvg(baseSvg);
      const leftUrl = serializeSvg(afterSvg);
      if (leftUrl) beforeImage = leftUrl;
      if (rightUrl) afterImage = rightUrl;
    }
  }
  const hasCaption = Boolean(left || right);
  const hasCustomScenes = Boolean(beforeImage && afterImage);
  return {
    title,
    // Custom scenes (imported from editorial HTML) already carry their own labels, so no overlay badges/caption row.
    beforeLabel: hasCustomScenes ? '' : left || 'Trước',
    afterLabel: hasCustomScenes ? '' : right || 'Sau',
    beforeCaption: '',
    afterCaption: '',
    beforeYear: hasCustomScenes ? '' : hasCaption ? 'Bên trái' : 'Trước',
    afterYear: hasCustomScenes ? '' : hasCaption ? 'Bên phải' : 'Sau',
    theme: 'forest',
    beforeImage,
    afterImage,
  };
}

/* ------------------------------------------------------------------ */
/* Layout builders                                                    */
/* ------------------------------------------------------------------ */

function addFooter(elements: SlideElement[], ctx: Ctx, footerEl: Element | null, align: 'left' | 'right'): void {
  const txt = elText(footerEl);
  if (!txt) return;
  elements.push(
    text(ctx, {
      x: align === 'left' ? 64 : 816,
      y: 678,
      w: 400,
      h: 24,
      text: txt,
      fontSize: 13,
      lineHeight: 1.3,
      color: ctx.dark ? INK_MUTED : ctx.theme.textMuted,
      textAlign: align,
      opacity: ctx.dark ? 0.82 : 1,
    })
  );
}

function buildCover(sec: Element, ctx: Ctx, footerEl: Element | null): SlideElement[] {
  const { theme } = ctx;
  const elements: SlideElement[] = [];
  const img = sec.querySelector('img.full') || directChildren(sec, 'img')[0] || sec.querySelector('.photo img');
  if (img) {
    const src = cleanSrc(img.getAttribute('src'));
    if (src) {
      elements.push(
        image(ctx, { x: 0, y: 0, w: 1280, h: 720, src, alt: img.getAttribute('alt') || '', borderRadius: 0, entrance: 'fade-in' })
      );
    }
  }
  if (sec.querySelector('.shade') || elements.length > 0) {
    elements.push(shape(ctx, { x: 0, y: 0, w: 1280, h: 720, background: HERO_SHADE, borderRadius: 0, entrance: 'fade-in' }));
  }
  const hero = sec.querySelector('.hero');
  const heroStyle = hero?.getAttribute('style') || '';
  const heroLeft = parsePx(matchStyle(heroStyle, 'left')) ?? 80;
  const heroTop = parsePx(matchStyle(heroStyle, 'top')) ?? 170;
  const heroWidth = parsePx(matchStyle(heroStyle, 'width')) ?? 780;
  let y = heroTop;

  const k = hero?.querySelector('.k');
  if (k) {
    const t = elText(k);
    if (t) {
      elements.push(
        text(ctx, {
          x: heroLeft,
          y,
          w: heroWidth,
          h: 24,
          text: t.toLocaleUpperCase('vi-VN'),
          fontSize: 13,
          fontWeight: 600,
          letterSpacing: 2.3,
          color: theme.accent,
          entrance: 'fade-up',
        })
      );
      y += 34;
    }
  }

  const h1 = hero?.querySelector('h1, h2') || sec.querySelector('h1, h2');
  if (h1) {
    const t = elText(h1);
    if (t) {
      const fs = t.length > 70 ? 46 : 54;
      const h = textHeight(t, heroWidth, fs, 1.18);
      elements.push(
        text(ctx, {
          x: heroLeft,
          y,
          w: heroWidth,
          h,
          text: t,
          fontFamily: theme.headingFont,
          fontSize: fs,
          fontWeight: 700,
          lineHeight: 1.18,
          color: '#ffffff',
          entrance: 'word-roll',
        })
      );
      y += h + 18;
    }
  }

  const p = hero?.querySelector('p') || sec.querySelector('p');
  if (p) {
    const t = elText(p);
    if (t) {
      const w = Math.min(heroWidth, 760);
      const h = textHeight(t, w, 21, 1.6);
      elements.push(
        text(ctx, {
          x: heroLeft,
          y,
          w,
          h,
          text: t,
          fontSize: 21,
          lineHeight: 1.6,
          color: INK_MUTED,
          entrance: 'fade-up',
          entranceDelay: 260,
        })
      );
    }
  }
  addFooter(elements, ctx, footerEl, 'right');
  return elements;
}

function buildSplit(sec: Element, ctx: Ctx, leftPhoto: boolean, full: boolean, footerEl: Element | null): SlideElement[] {
  const { theme } = ctx;
  const elements: SlideElement[] = [];
  let photoX: number;
  let photoY: number;
  let photoW: number;
  let photoH: number;
  let radius: number;
  let contentX: number;
  let contentW: number;

  if (full) {
    // Original CSS: .full-R/.full-L .photo { top:24px; bottom:56px; border-radius:28px } with width 500.
    photoW = 500;
    photoX = leftPhoto ? 24 : 756;
    photoY = 24;
    photoH = 640;
    radius = 28;
    contentX = leftPhoto ? 564 : 64;
    contentW = 652;
  } else if (leftPhoto) {
    photoW = 560;
    photoX = 0;
    photoY = 0;
    photoH = 720;
    radius = 0;
    contentX = 560 + 72;
    contentW = 576;
  } else {
    photoW = 640;
    photoX = 640;
    photoY = 0;
    photoH = 720;
    radius = 0;
    contentX = 72;
    contentW = 496;
  }

  const img = sec.querySelector('.photo img');
  if (img) {
    const src = cleanSrc(img.getAttribute('src'));
    if (src) {
      elements.push(
        image(ctx, {
          x: photoX,
          y: photoY,
          w: photoW,
          h: photoH,
          src,
          alt: img.getAttribute('alt') || '',
          borderRadius: radius,
          entrance: 'blur-scale',
        })
      );
    }
  }

  const textBox = sec.querySelector('.text') || sec;
  const kickerEl = textBox.querySelector('.k');
  const h2 = textBox.querySelector('h2, h1');
  const leadEl = textBox.querySelector('p.lead, p');
  const lis = Array.from(textBox.querySelectorAll('li'))
    .map((li) => elText(li))
    .filter(Boolean);

  const blocks: SlideElement[] = [];
  let cursor = 0;
  if (kickerEl) {
    const t = elText(kickerEl);
    if (t) {
      blocks.push(
        text(ctx, {
          x: contentX,
          y: 0,
          w: contentW,
          h: 24,
          text: t.toLocaleUpperCase('vi-VN'),
          fontSize: 13,
          fontWeight: 600,
          letterSpacing: 2.3,
          color: theme.accent,
          entrance: 'fade-up',
        })
      );
      cursor += 32;
    }
  }
  if (h2) {
    const t = elText(h2);
    if (t) {
      const fs = 40;
      const h = textHeight(t, contentW, fs, 1.22);
      blocks.push(
        text(ctx, {
          x: contentX,
          y: 0,
          w: contentW,
          h,
          text: t,
          fontFamily: theme.headingFont,
          fontSize: fs,
          fontWeight: 600,
          lineHeight: 1.22,
          color: ctx.text,
          entrance: 'word-roll',
        })
      );
      cursor += h + 20;
    }
  }
  if (leadEl) {
    const t = elText(leadEl);
    if (t) {
      const h = textHeight(t, contentW, 20, 1.5);
      blocks.push(
        text(ctx, { x: contentX, y: 0, w: contentW, h, text: t, fontSize: 20, lineHeight: 1.5, color: ctx.text, entrance: 'fade-up', entranceDelay: 100 })
      );
      cursor += h + 10;
    }
  }
  lis.forEach((t, i) => {
    const h = textHeight(t, contentW, 22, 1.55);
    blocks.push(
      shape(ctx, {
        x: contentX,
        y: 0,
        w: contentW,
        h: 1,
        background: ctx.line,
        borderRadius: 0,
        entrance: 'fade-up',
        entranceDelay: 120 + i * 90,
      }),
      text(ctx, {
        x: contentX,
        y: 0,
        w: contentW,
        h,
        text: t,
        fontSize: 22,
        lineHeight: 1.55,
        color: ctx.text,
        entrance: 'fade-up',
        entranceDelay: 140 + i * 90,
      })
    );
    cursor += 14 + h + 16;
  });

  const startY = Math.max(56, Math.round((720 - cursor) / 2) - 6);
  let y = startY;
  blocks.forEach((b) => {
    b.y = y;
    elements.push(b);
    // Advance the flow cursor based on element type
    if (b.type === 'shape') {
      y += 1;
    } else if (b.fontSize && b.fontSize >= 40) {
      y += (b.h || 0) + 20;
    } else if (b.letterSpacing && b.letterSpacing >= 2) {
      y += 32;
    } else if (b.fontSize === 22) {
      y += (b.h || 0) + 16 + 14;
    } else {
      y += (b.h || 0) + 10;
    }
  });

  addFooter(elements, ctx, footerEl, full && !leftPhoto ? 'left' : 'right');
  return elements;
}

function buildArch(sec: Element, ctx: Ctx, footerEl: Element | null): SlideElement[] {
  const { theme } = ctx;
  const elements: SlideElement[] = [];
  const img = sec.querySelector('.photo img');
  if (img) {
    const src = cleanSrc(img.getAttribute('src'));
    if (src) {
      elements.push(
        image(ctx, {
          x: 926,
          y: 56,
          w: 306,
          h: 604,
          src,
          alt: img.getAttribute('alt') || '',
          borderRadius: 153,
          entrance: 'blur-scale',
        })
      );
    }
  }
  const big = sec.querySelector('.big');
  if (big) {
    const t = elText(big);
    if (t) {
      const fs = t.length <= 1 ? 250 : t.length === 2 ? 200 : 140;
      elements.push(
        text(ctx, {
          x: 56,
          y: 168,
          w: 260,
          h: 310,
          text: t,
          fontFamily: theme.headingFont,
          fontSize: fs,
          fontWeight: 700,
          lineHeight: 1,
          color: theme.accent,
          entrance: 'count-up',
        })
      );
    }
  }

  const textBox = sec.querySelector('.text') || sec;
  const contentX = 340;
  const contentW = 560;
  const h2 = textBox.querySelector('h2, h1');
  const lis = Array.from(textBox.querySelectorAll('li'))
    .map((li) => elText(li))
    .filter(Boolean);

  const blocks: SlideElement[] = [];
  let cursor = 0;
  if (h2) {
    const t = elText(h2);
    if (t) {
      const h = textHeight(t, contentW, 40, 1.22);
      blocks.push(
        text(ctx, {
          x: contentX,
          y: 0,
          w: contentW,
          h,
          text: t,
          fontFamily: theme.headingFont,
          fontSize: 40,
          fontWeight: 600,
          lineHeight: 1.22,
          color: ctx.text,
          entrance: 'word-roll',
        })
      );
      cursor += h + 22;
    }
  }
  lis.forEach((t, i) => {
    const h = textHeight(t, contentW, 21, 1.55);
    blocks.push(
      shape(ctx, {
        x: contentX,
        y: 0,
        w: contentW,
        h: 1,
        background: ctx.line,
        borderRadius: 0,
        entrance: 'fade-up',
        entranceDelay: 120 + i * 90,
      }),
      text(ctx, {
        x: contentX,
        y: 0,
        w: contentW,
        h,
        text: t,
        fontSize: 21,
        lineHeight: 1.55,
        color: ctx.text,
        entrance: 'fade-up',
        entranceDelay: 140 + i * 90,
      })
    );
    cursor += 14 + h + 16;
  });
  let y = Math.max(96, Math.round((720 - cursor) / 2) - 8);
  blocks.forEach((b) => {
    b.y = y;
    elements.push(b);
    if (b.type === 'shape') y += 1;
    else if (b.fontSize && b.fontSize >= 40) y += (b.h || 0) + 22;
    else y += (b.h || 0) + 16 + 14;
  });
  addFooter(elements, ctx, footerEl, 'right');
  return elements;
}

function buildOverlay(sec: Element, ctx: Ctx, footerEl: Element | null): SlideElement[] {
  const { theme } = ctx;
  const elements: SlideElement[] = [];
  const img = sec.querySelector('.photo img');
  if (img) {
    const src = cleanSrc(img.getAttribute('src'));
    if (src) {
      elements.push(image(ctx, { x: 0, y: 0, w: 1280, h: 720, src, alt: img.getAttribute('alt') || '', borderRadius: 0, entrance: 'fade-in' }));
    }
  }
  elements.push(shape(ctx, { x: 0, y: 0, w: 1280, h: 720, background: OVERLAY_SHADE, borderRadius: 0, entrance: 'fade-in' }));

  const contentX = 72;
  const contentW = 648;
  const textBox = sec.querySelector('.text') || sec;
  const h2 = textBox.querySelector('h2, h1');
  const lis = Array.from(textBox.querySelectorAll('li'))
    .map((li) => elText(li))
    .filter(Boolean);
  const blocks: SlideElement[] = [];
  let cursor = 0;
  if (h2) {
    const t = elText(h2);
    if (t) {
      const h = textHeight(t, contentW, 40, 1.22);
      blocks.push(
        text(ctx, {
          x: contentX,
          y: 0,
          w: contentW,
          h,
          text: t,
          fontFamily: theme.headingFont,
          fontSize: 40,
          fontWeight: 600,
          lineHeight: 1.22,
          color: '#ffffff',
          entrance: 'word-roll',
        })
      );
      cursor += h + 22;
    }
  }
  lis.forEach((t, i) => {
    const h = textHeight(t, contentW, 21, 1.55);
    blocks.push(
      shape(ctx, {
        x: contentX,
        y: 0,
        w: contentW,
        h: 1,
        background: 'rgba(255,255,255,0.25)',
        borderRadius: 0,
        entrance: 'fade-up',
        entranceDelay: 120 + i * 90,
      }),
      text(ctx, {
        x: contentX,
        y: 0,
        w: contentW,
        h,
        text: t,
        fontSize: 21,
        lineHeight: 1.55,
        color: '#ffffff',
        entrance: 'fade-up',
        entranceDelay: 140 + i * 90,
      })
    );
    cursor += 14 + h + 16;
  });
  let y = Math.max(88, Math.round((720 - cursor) / 2) - 8);
  blocks.forEach((b) => {
    b.y = y;
    elements.push(b);
    if (b.type === 'shape') y += 1;
    else if (b.fontSize && b.fontSize >= 40) y += (b.h || 0) + 22;
    else y += (b.h || 0) + 16 + 14;
  });
  addFooter(elements, ctx, footerEl, 'right');
  return elements;
}

function buildTop(sec: Element, ctx: Ctx, footerEl: Element | null): SlideElement[] {
  const { theme } = ctx;
  const elements: SlideElement[] = [];
  const img = sec.querySelector('.photo img');
  if (img) {
    const src = cleanSrc(img.getAttribute('src'));
    if (src) {
      elements.push(
        image(ctx, { x: 24, y: 24, w: 1232, h: 320, src, alt: img.getAttribute('alt') || '', borderRadius: 28, entrance: 'blur-scale' })
      );
    }
  }
  const textBox = sec.querySelector('.text') || sec;
  const h2 = textBox.querySelector('h2, h1');
  let y = 372;
  if (h2) {
    const t = elText(h2);
    if (t) {
      const h = textHeight(t, 1152, 38, 1.22);
      elements.push(
        text(ctx, {
          x: 64,
          y,
          w: 1152,
          h,
          text: t,
          fontFamily: theme.headingFont,
          fontSize: 38,
          fontWeight: 600,
          lineHeight: 1.22,
          color: ctx.text,
          entrance: 'word-roll',
        })
      );
      y += h + 16;
    }
  }
  const lis = Array.from(textBox.querySelectorAll('li'))
    .map((li) => elText(li))
    .filter(Boolean);
  const n = Math.max(1, Math.min(lis.length, 4));
  const gap = 32;
  const colW = Math.floor((1152 - gap * (n - 1)) / n);
  lis.forEach((t, i) => {
    const col = i % n;
    const row = Math.floor(i / n);
    const cx = 64 + col * (colW + gap);
    const cy = y + row * 150;
    elements.push(
      shape(ctx, { x: cx, y: cy, w: colW, h: 1, background: ctx.line, borderRadius: 0, entrance: 'fade-up', entranceDelay: 110 + i * 90 }),
      text(ctx, {
        x: cx,
        y: cy + 14,
        w: colW,
        h: 130,
        text: t,
        fontSize: 20,
        lineHeight: 1.55,
        color: ctx.text,
        entrance: 'fade-up',
        entranceDelay: 130 + i * 90,
      })
    );
  });
  addFooter(elements, ctx, footerEl, 'right');
  return elements;
}

function buildWide(sec: Element, ctx: Ctx, quizQuestions: QuizQuestion[], hasMap: boolean, footerEl: Element | null): SlideElement[] {
  const { theme } = ctx;
  const elements: SlideElement[] = [];
  const pad = sec.querySelector('.pad');
  const padStyle = pad?.getAttribute('style') || '';
  const left = parsePx(matchStyle(padStyle, 'left')) ?? 72;
  const top = parsePx(matchStyle(padStyle, 'top')) ?? 88;
  const rightInset = parsePx(matchStyle(padStyle, 'right'));
  const width = rightInset !== null ? Math.max(320, 1280 - left - rightInset) : 1136;
  let y = top;

  const host = pad ?? sec;
  const children = Array.from(host.children).filter(
    (c) => !['ASIDE', 'FOOTER', 'SCRIPT', 'STYLE', 'SVG', 'NAV'].includes(c.tagName)
  );

  for (const child of children) {
    const tag = child.tagName.toLowerCase();
    const cls = child.classList;
    if (cls.contains('photo') || cls.contains('shade') || cls.contains('hero')) continue;

    if (cls.contains('k')) {
      const t = elText(child);
      if (t) {
        elements.push(
          text(ctx, {
            x: left,
            y,
            w: width,
            h: 24,
            text: t.toLocaleUpperCase('vi-VN'),
            fontSize: 13,
            fontWeight: 600,
            letterSpacing: 2.3,
            color: theme.accent,
            entrance: 'fade-up',
          })
        );
        y += 34;
      }
      continue;
    }

    if (tag === 'h2' || tag === 'h1') {
      const t = elText(child);
      if (!t) continue;
      const fs = t.length > 52 ? 36 : 40;
      const h = textHeight(t, width, fs, 1.22);
      elements.push(
        text(ctx, {
          x: left,
          y,
          w: width,
          h,
          text: t,
          fontFamily: theme.headingFont,
          fontSize: fs,
          fontWeight: 600,
          lineHeight: 1.22,
          color: ctx.text,
          entrance: 'word-roll',
        })
      );
      y += h + 18;
      continue;
    }

    if (tag === 'h3') {
      const t = elText(child);
      if (!t) continue;
      const h = textHeight(t, width, 28, 1.3);
      elements.push(
        text(ctx, {
          x: left,
          y,
          w: width,
          h,
          text: t,
          fontFamily: theme.headingFont,
          fontSize: 28,
          fontWeight: 600,
          lineHeight: 1.3,
          color: ctx.text,
          entrance: 'fade-up',
        })
      );
      y += h + 10;
      continue;
    }

    if (tag === 'p') {
      if (cls.contains('tip')) continue;
      if ((cls.contains('q') || cls.contains('fb') || cls.contains('score')) && quizQuestions.length > 0) continue;
      const t = elText(child);
      if (!t) continue;
      const isLead = cls.contains('lead');
      const isMuted = cls.contains('muted');
      const fs = isLead ? 20 : isMuted ? 17 : 19;
      const h = textHeight(t, width, fs, 1.5);
      elements.push(
        text(ctx, {
          x: left,
          y,
          w: width,
          h,
          text: t,
          fontSize: fs,
          lineHeight: 1.5,
          color: isLead ? ctx.text : isMuted ? ctx.muted : ctx.text,
          entrance: isLead ? 'fade-up' : 'none',
          entranceDelay: isLead ? 100 : 0,
        })
      );
      y += h + (isLead ? 10 : 8);
      continue;
    }

    if (cls.contains('stat')) {
      const b = child.querySelector('b');
      const num = elText(b);
      const full = elText(child);
      const label = num && full.startsWith(num) ? full.slice(num.length).trim() : full;
      if (num) {
        // Original CSS: .stat b { font: 700 52px 'Lora'; color: accent; margin-right: 8px } with 18px muted label.
        // Count-up formats with vi-VN grouping (e.g. 8000 → 8.000), so size the box from the formatted digits.
        const formatted = /^\d+$/.test(num) ? Number(num).toLocaleString('vi-VN') : num;
        const numW = Math.max(48, Math.ceil(formatted.length * 52 * 0.62) + 8);
        elements.push(
          text(ctx, {
            x: left,
            y,
            w: numW,
            h: 64,
            text: num,
            fontFamily: theme.headingFont,
            fontSize: 52,
            fontWeight: 700,
            lineHeight: 1.1,
            color: theme.accent,
            entrance: 'count-up',
          })
        );
        if (label) {
          elements.push(
            text(ctx, {
              x: left + numW + 8,
              y: y + 24,
              w: Math.max(120, width - numW - 8),
              h: 28,
              text: label,
              fontSize: 18,
              lineHeight: 1.5,
              color: ctx.muted,
              entrance: 'none',
            })
          );
        }
        y += 64 + 6;
        continue;
      }
      if (full) {
        elements.push(
          text(ctx, {
            x: left,
            y,
            w: width,
            h: 40,
            text: full,
            fontSize: 20,
            fontWeight: 500,
            lineHeight: 1.4,
            color: ctx.text,
            entrance: 'count-up',
          })
        );
        y += 48;
      }
      continue;
    }

    if (cls.contains('cols')) {
      const cards = Array.from(child.children).filter((c) => {
        const tg = c.tagName.toLowerCase();
        return tg === 'div' || tg === 'figure';
      });
      const n = Math.max(1, cards.length);
      const gap = 28;
      const cardW = Math.floor((width - gap * (n - 1)) / n);
      const startY = y + 8;
      let bottom = startY;
      cards.forEach((card, i) => {
        const cx = left + i * (cardW + gap);
        let cy = startY;
        const numEl = card.querySelector('.num');
        const cardImg = card.querySelector('img');
        const h3 = card.querySelector('h3');
        const p = card.querySelector('p');
        elements.push(
          shape(ctx, {
            x: cx,
            y: cy,
            w: cardW,
            h: 1.5,
            background: ctx.text,
            borderRadius: 0,
            entrance: 'fade-up',
            entranceDelay: 80 + i * 90,
          })
        );
        cy += 16;
        if (cardImg) {
          const src = cleanSrc(cardImg.getAttribute('src'));
          if (src) {
            elements.push(
              image(ctx, {
                x: cx,
                y: cy,
                w: cardW,
                h: 122,
                src,
                alt: cardImg.getAttribute('alt') || '',
                borderRadius: 14,
                entrance: 'blur-up',
                entranceDelay: 90 + i * 90,
              })
            );
            cy += 136;
          }
        }
        if (numEl) {
          const t = elText(numEl);
          if (t) {
            elements.push(
              text(ctx, {
                x: cx,
                y: cy,
                w: cardW,
                h: 78,
                text: t,
                fontFamily: theme.headingFont,
                fontSize: 68,
                fontWeight: 700,
                lineHeight: 1,
                color: ctx.muted,
                opacity: 0.55,
                entrance: 'fade-up',
                entranceDelay: 100 + i * 90,
              })
            );
            cy += 84;
          }
        }
        if (h3) {
          const t = elText(h3);
          if (t) {
            const h = textHeight(t, cardW, 23, 1.3);
            elements.push(
              text(ctx, {
                x: cx,
                y: cy,
                w: cardW,
                h,
                text: t,
                fontFamily: theme.headingFont,
                fontSize: 23,
                fontWeight: 600,
                lineHeight: 1.3,
                color: ctx.text,
                entrance: 'fade-up',
                entranceDelay: 130 + i * 90,
              })
            );
            cy += h + 2;
          }
        }
        if (p) {
          const t = elText(p);
          if (t) {
            const h = textHeight(t, cardW, 17.5, 1.5);
            elements.push(
              text(ctx, {
                x: cx,
                y: cy,
                w: cardW,
                h,
                text: t,
                fontSize: 17.5,
                lineHeight: 1.5,
                color: ctx.muted,
                entrance: 'fade-up',
                entranceDelay: 160 + i * 90,
              })
            );
            cy += h;
          }
        }
        bottom = Math.max(bottom, cy);
      });
      y = bottom + 16;
      continue;
    }

    if (cls.contains('vs')) {
      const cols = Array.from(child.children).filter((c) => !['I', 'HR', 'BR'].includes(c.tagName));
      const n = Math.max(1, cols.length);
      const gap = 64;
      const colW = Math.floor((width - gap * (n - 1) - 1) / n);
      const startY = y + 8;
      let bottom = startY;
      elements.push(
        shape(ctx, {
          x: left + Math.floor(width / 2),
          y: startY,
          w: 1,
          h: 410,
          background: theme.border,
          borderRadius: 0,
          entrance: 'fade-in',
        })
      );
      cols.forEach((col, i) => {
        const cx = left + i * (colW + gap + 1);
        let cy = startY;
        const colImg = col.querySelector('img');
        if (colImg) {
          const src = cleanSrc(colImg.getAttribute('src'));
          if (src) {
            elements.push(
              image(ctx, {
                x: cx,
                y: cy,
                w: colW,
                h: 112,
                src,
                alt: colImg.getAttribute('alt') || '',
                borderRadius: 16,
                entrance: 'blur-up',
                entranceDelay: 90 + i * 120,
              })
            );
            cy += 124;
          }
        }
        const h3 = col.querySelector('h3');
        if (h3) {
          const t = elText(h3);
          if (t) {
            elements.push(
              text(ctx, {
                x: cx,
                y: cy,
                w: colW,
                h: 40,
                text: t,
                fontFamily: theme.headingFont,
                fontSize: 28,
                fontWeight: 600,
                color: i === 0 ? theme.accentSecondary : theme.accent,
                entrance: 'fade-up',
                entranceDelay: 110 + i * 120,
              })
            );
            cy += 44;
          }
        }
        const lis = Array.from(col.querySelectorAll('li'))
          .map((li) => elText(li))
          .filter(Boolean);
        const body = lis.length ? lis.map((l) => `•  ${l}`).join('\n\n') : elText(col);
        if (body) {
          const h = textHeight(body, colW, 19, 1.55);
          elements.push(
            text(ctx, {
              x: cx,
              y: cy,
              w: colW,
              h,
              text: body,
              fontSize: 19,
              lineHeight: 1.55,
              color: ctx.text,
              entrance: 'fade-up',
              entranceDelay: 150 + i * 120,
            })
          );
          cy += h;
        }
        bottom = Math.max(bottom, cy);
      });
      y = bottom + 12;
      continue;
    }

    if (cls.contains('gal')) {
      const figs = Array.from(child.querySelectorAll('figure'));
      const items = figs.length ? figs : Array.from(child.children);
      const n = Math.max(1, items.length);
      const gap = 16;
      const w = Math.floor((width - gap * (n - 1)) / n);
      const startY = y + 8;
      let bottom = startY;
      items.forEach((fig, i) => {
        const cx = left + i * (w + gap);
        const figImg = fig.querySelector('img');
        if (figImg) {
          const src = cleanSrc(figImg.getAttribute('src'));
          if (src) {
            elements.push(
              image(ctx, {
                x: cx,
                y: startY,
                w,
                h: 300,
                src,
                alt: figImg.getAttribute('alt') || '',
                borderRadius: 22,
                entrance: 'blur-up',
                entranceDelay: 100 + i * 110,
              })
            );
          }
        }
        const cap = fig.querySelector('figcaption');
        const capText = cap ? elText(cap) : '';
        if (capText) {
          elements.push(
            text(ctx, {
              x: cx,
              y: startY + 310,
              w,
              h: 30,
              text: capText,
              fontSize: 18,
              fontWeight: 500,
              color: ctx.text,
              entrance: 'fade-up',
              entranceDelay: 160 + i * 110,
            })
          );
        }
        bottom = startY + 310 + (capText ? 34 : 0);
      });
      y = bottom + 10;
      continue;
    }

    if (cls.contains('cmp')) {
      const cmpTitle = elText(sec.querySelector('h2, h1')) || 'So sánh trước – sau';
      const cmpH = Math.max(280, Math.min(440, 672 - y - 44));
      elements.push({
        id: hid('cmp'),
        type: 'interactive-compare',
        x: left,
        y,
        w: width,
        h: cmpH,
        borderRadius: 24,
        entrance: 'fade-up',
        compareData: parseCompareData(sec, cmpTitle),
      });
      y += cmpH + 14;
      continue;
    }

    if (cls.contains('quiz')) {
      if (quizQuestions.length > 0) {
        const first = quizQuestions[0];
        const qy = Math.max(y, 124);
        const qh = Math.max(360, Math.min(548, 676 - qy));
        elements.push({
          id: hid('quiz'),
          type: 'interactive-quiz',
          x: left,
          y: qy,
          w: width,
          h: qh,
          borderRadius: 22,
          entrance: 'fade-up',
          quizData: {
            badge: 'QUIZ LỚP HỌC',
            question: first.question,
            options: first.options,
            correctId: first.correctId,
            explanation: first.explanation || '',
            questions: quizQuestions,
          },
        });
      }
      continue;
    }

    if (tag === 'button') continue;

    if (tag === 'img') {
      const src = cleanSrc(child.getAttribute('src'));
      if (src) {
        elements.push(
          image(ctx, { x: left, y, w: Math.min(width, 560), h: 220, src, alt: child.getAttribute('alt') || '', borderRadius: 22, entrance: 'fade-up' })
        );
        y += 232;
      }
      continue;
    }

    if (tag === 'ul') {
      const lis = Array.from(child.querySelectorAll('li'))
        .map((li) => elText(li))
        .filter(Boolean);
      const body = lis.map((l) => `•  ${l}`).join('\n');
      if (body) {
        const h = textHeight(body, width, 20, 1.55);
        elements.push(text(ctx, { x: left, y, w: width, h, text: body, fontSize: 20, lineHeight: 1.55, color: ctx.text }));
        y += h + 8;
      }
      continue;
    }

    if (tag === 'figure') {
      const figImg = child.querySelector('img');
      const cap = child.querySelector('figcaption');
      if (figImg) {
        const src = cleanSrc(figImg.getAttribute('src'));
        if (src) {
          elements.push(
            image(ctx, { x: left, y, w: Math.min(width, 480), h: 240, src, alt: figImg.getAttribute('alt') || '', borderRadius: 22, entrance: 'fade-up' })
          );
          y += 252;
        }
      }
      if (cap) {
        const t = elText(cap);
        if (t) {
          elements.push(text(ctx, { x: left, y, w: width, h: 30, text: t, fontSize: 17, color: ctx.muted }));
          y += 36;
        }
      }
      continue;
    }
  }

  // Custom SVG map next to the text column
  if (hasMap) {
    const svgMap = sec.querySelector('svg.map') || sec.querySelector('svg');
    if (svgMap) {
      const dots = Array.from(svgMap.querySelectorAll('.hot'));
      const knownIds = ['th', 'vn', 'ph', 'sg', 'id'];
      const regionDots = dots.filter((d) => knownIds.includes((d.getAttribute('data-region') || '').toLowerCase()));
      if (dots.length > 0 && regionDots.length === dots.length) {
        const regions: MapRegionData[] = dots.map((d) => {
          const raw = d.getAttribute('data-t') || '';
          const [namePart, ...rest] = raw.split(':');
          const name = (d.querySelector('title')?.textContent || namePart || '').trim();
          return {
            id: (d.getAttribute('data-region') || '').toLowerCase(),
            name,
            capital: '',
            area: '',
            population: '',
            highlight: rest.join(':').trim(),
          };
        });
        elements.push({
          id: hid('map'),
          type: 'interactive-map',
          x: 660,
          y: 60,
          w: 560,
          h: 600,
          borderRadius: 22,
          entrance: 'fade-up',
          mapData: { title: elText(sec.querySelector('h2, h1')) || 'Bản đồ tương tác', subtitle: '', regions },
        });
      } else {
        const dataUrl = serializeSvg(svgMap);
        if (dataUrl) {
          elements.push(
            image(ctx, {
              x: 620,
              y: 50,
              w: 600,
              h: 610,
              src: dataUrl,
              alt: 'Bản đồ minh họa',
              borderRadius: 0,
              background: 'transparent',
              entrance: 'fade-in',
            })
          );
        }
      }
    }
  }

  addFooter(elements, ctx, footerEl, 'right');
  return elements;
}

function buildFallback(sec: Element, ctx: Ctx, footerEl: Element | null): SlideElement[] {
  const { theme } = ctx;
  const elements: SlideElement[] = [];
  const left = 64;
  const width = 1152;
  let y = 72;

  const walk = (root: Element) => {
    Array.from(root.children).forEach((child) => {
      const tag = child.tagName.toLowerCase();
      const cls = child.classList;
      if (['aside', 'footer', 'script', 'style', 'svg', 'button'].includes(tag)) return;
      if (cls.contains('shade')) return;
      if (cls.contains('hero') || cls.contains('text') || cls.contains('pad')) {
        walk(child);
        return;
      }
      if (tag === 'img') {
        const src = cleanSrc(child.getAttribute('src'));
        if (src && y < 560) {
          const full = cls.contains('full');
          elements.push(
            image(ctx, {
              x: full ? 0 : left,
              y: full ? 0 : y,
              w: full ? 1280 : width,
              h: full ? 720 : 240,
              src,
              alt: child.getAttribute('alt') || '',
              borderRadius: full ? 0 : 22,
              entrance: 'fade-up',
            })
          );
          if (!full) y += 252;
        }
        return;
      }
      if (tag === 'h1' || tag === 'h2') {
        const t = elText(child);
        if (!t) return;
        const fs = tag === 'h1' ? 48 : 38;
        const h = textHeight(t, width, fs, 1.2);
        elements.push(
          text(ctx, {
            x: left,
            y,
            w: width,
            h,
            text: t,
            fontFamily: theme.headingFont,
            fontSize: fs,
            fontWeight: 600,
            lineHeight: 1.2,
            color: ctx.text,
            entrance: 'word-roll',
          })
        );
        y += h + 14;
        return;
      }
      if (tag === 'h3') {
        const t = elText(child);
        if (!t) return;
        elements.push(
          text(ctx, { x: left, y, w: width, h: 40, text: t, fontFamily: theme.headingFont, fontSize: 26, fontWeight: 600, color: ctx.text })
        );
        y += 44;
        return;
      }
      if (tag === 'p' || tag === 'li' || cls.contains('k')) {
        const t = elText(child);
        if (!t) return;
        const isK = cls.contains('k');
        const fs = isK ? 13 : tag === 'li' ? 19 : 19;
        const h = textHeight(t, width, fs, 1.5);
        elements.push(
          text(ctx, {
            x: left,
            y,
            w: width,
            h,
            text: isK ? t.toLocaleUpperCase('vi-VN') : t,
            fontSize: fs,
            fontWeight: isK ? 600 : 400,
            letterSpacing: isK ? 2.2 : 0,
            lineHeight: 1.5,
            color: isK ? theme.accent : ctx.text,
          })
        );
        y += h + (isK ? 8 : 6);
        return;
      }
      if (tag === 'ul' || tag === 'ol') {
        Array.from(child.children).forEach((li) => {
          const t = elText(li);
          if (!t) return;
          const h = textHeight(t, width, 19, 1.5);
          elements.push(text(ctx, { x: left, y, w: width, h, text: `•  ${t}`, fontSize: 19, lineHeight: 1.5, color: ctx.text }));
          y += h + 4;
        });
        return;
      }
      walk(child);
    });
  };
  walk(sec);
  addFooter(elements, ctx, footerEl, 'right');
  return elements;
}

function buildSlide(sec: Element, idx: number, theme: ThemePalette, quizQuestions: QuizQuestion[]): Slide {
  const cls = sec.classList;
  const dark = cls.contains('dark');
  const ctx = makeCtx(theme, dark);
  const footerEl = directChildren(sec, 'footer')[0] ?? sec.querySelector('footer');
  const notes = elText(sec.querySelector('aside'));
  const heading = elText(sec.querySelector('h1, h2, h3'));
  const title = heading || `Slide ${idx + 1}`;

  const hasMap = Boolean(sec.querySelector('svg.map'));
  let elements: SlideElement[];

  if (cls.contains('lay-over')) {
    elements = buildOverlay(sec, ctx, footerEl);
  } else if (cls.contains('lay-arch')) {
    elements = buildArch(sec, ctx, footerEl);
  } else if (cls.contains('lay-top')) {
    elements = buildTop(sec, ctx, footerEl);
  } else if (cls.contains('full-R') || cls.contains('full-L') || cls.contains('R') || cls.contains('L')) {
    const leftPhoto = cls.contains('full-L') || cls.contains('L');
    const full = cls.contains('full-R') || cls.contains('full-L');
    elements = buildSplit(sec, ctx, leftPhoto, full, footerEl);
  } else if (dark && (sec.querySelector('.hero') || sec.querySelector('img.full') || directChildren(sec, 'img').length > 0)) {
    elements = buildCover(sec, ctx, footerEl);
  } else if (sec.querySelector('.pad') || cls.contains('wide')) {
    elements = buildWide(sec, ctx, quizQuestions, hasMap, footerEl);
  } else {
    elements = buildFallback(sec, ctx, footerEl);
  }

  return {
    id: hid(`slide${idx + 1}`),
    title,
    background: dark ? INK_BG : theme.bg,
    transition: 'fade',
    transitionDuration: 560,
    notes,
    elements,
  };
}

/* ------------------------------------------------------------------ */
/* Public API                                                         */
/* ------------------------------------------------------------------ */

export function looksLikeStandaloneHtml(raw: string): boolean {
  const s = raw.trim();
  if (/^<!doctype\s+html/i.test(s) || /^<html[\s>]/i.test(s)) return true;
  return /<section[^>]*class=["'][^"']*\bslide\b/i.test(s);
}

export function importDeckFromHtml(raw: string): Deck {
  const parser = new DOMParser();
  const doc = parser.parseFromString(raw, 'text/html');
  const slideEls = Array.from(doc.querySelectorAll('section.slide, .slide')).filter(
    (el) => !el.parentElement?.closest('.slide')
  );
  if (slideEls.length === 0) {
    throw new Error(
      'Không tìm thấy slide nào trong mã HTML. Cần các thẻ <section class="slide"> (như bài mẫu Lớp 7/3).'
    );
  }

  const styleText = Array.from(doc.querySelectorAll('style'))
    .map((s) => s.textContent || '')
    .join('\n');
  const looksLight =
    /#f6f4ee|#f7f3eb|#fbfaf7|#faf7f0|#fff\b/i.test(styleText) ||
    slideEls.some((s) => !s.classList.contains('dark'));
  const themeId: ThemeId = looksLight ? 'warm-paper' : 'obsidian-editorial';
  const theme = getTheme(themeId);
  const quizQuestions = extractQuizQuestions(doc);

  const slides = slideEls.map((sec, idx) => buildSlide(sec, idx, theme, quizQuestions));
  const now = new Date().toISOString();
  const firstHeading = elText(slideEls[0].querySelector('h1, h2'));
  const deckTitle = (doc.title || '').trim() || firstHeading || 'Bài thuyết trình nhập từ HTML';
  const firstLead = elText(slideEls[0].querySelector('.hero p, p'));

  return {
    id: hid('deck'),
    title: deckTitle,
    subtitle: firstLead.split('\n')[0]?.slice(0, 140) || '',
    themeId: theme.id,
    createdAt: now,
    updatedAt: now,
    slides,
  };
}
