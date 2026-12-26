import { Slide, SlideElement, ThemePalette } from '../types/deck';
import { normalizeImageQuery } from '../services/stockImages';

export type SlideLayoutId =
  | 'blank'
  | 'cover'
  | 'hero-photo'
  | 'section'
  | 'statement'
  | 'bullets'
  | 'two-column'
  | 'big-number'
  | 'quote'
  | 'photo-split-right'
  | 'photo-split-left'
  | 'arch-number'
  | 'photo-overlay'
  | 'photo-top'
  | 'problem-solution'
  | 'gallery'
  | 'timeline'
  | 'chart'
  | 'closing'
  | 'quiz';

export type SlideLayoutCategory = 'cover' | 'content' | 'data' | 'closing';

export interface SlideLayoutDef {
  id: SlideLayoutId;
  name: string;
  description: string;
  category: SlideLayoutCategory;
  defaultTitle: string;
  isPro?: boolean;
}

export const LAYOUT_CATEGORY_LABELS: Record<SlideLayoutCategory, string> = {
  cover: 'Mở đầu',
  content: 'Nội dung',
  data: 'Dữ liệu & Tương tác',
  closing: 'Kết thúc',
};

export const SLIDE_LAYOUTS: SlideLayoutDef[] = [
  { id: 'cover', name: 'Bìa mở đầu', description: 'Tiêu đề lớn + thẻ màu nhấn bên phải', category: 'cover', defaultTitle: 'Bìa' },
  { id: 'hero-photo', name: 'Bìa ảnh toàn màn', description: 'Ảnh nền tràn viền, lớp phủ tối + tiêu đề hiện từng từ', category: 'cover', defaultTitle: 'Bìa ảnh' },
  { id: 'section', name: 'Chuyển mục', description: 'Dải màu + số thứ tự phần', category: 'cover', defaultTitle: 'Chuyển mục' },
  { id: 'statement', name: 'Luận điểm lớn', description: 'Một câu duy nhất ở trung tâm', category: 'content', defaultTitle: 'Luận điểm' },
  { id: 'bullets', name: '3 Ý chính', description: 'Ba cột đánh số, quét nhanh', category: 'content', defaultTitle: 'Các ý chính' },
  { id: 'two-column', name: 'Hai cột', description: 'So sánh hoặc đối chiếu A – B', category: 'content', defaultTitle: 'So sánh hai cột' },
  { id: 'big-number', name: 'Số liệu nổi bật', description: 'Con số lớn + diễn giải', category: 'content', defaultTitle: 'Số liệu nổi bật' },
  { id: 'quote', name: 'Trích dẫn', description: 'Câu nói lớn kèm tác giả', category: 'content', defaultTitle: 'Trích dẫn' },
  { id: 'photo-split-right', name: 'Ảnh chia phải', description: 'Ảnh bo góc bên phải, tiêu đề + gạch đầu dòng bên trái', category: 'content', defaultTitle: 'Ảnh chia phải' },
  { id: 'photo-split-left', name: 'Ảnh chia trái', description: 'Ảnh bo góc bên trái, nội dung bên phải', category: 'content', defaultTitle: 'Ảnh chia trái' },
  { id: 'arch-number', name: 'Số lớn + ảnh vòm', description: 'Con số khổng lồ đếm lên + ảnh dạng vòm', category: 'content', defaultTitle: 'Số lớn & ảnh vòm' },
  { id: 'photo-overlay', name: 'Ảnh nền + danh sách', description: 'Ảnh tràn viền tối, danh sách chữ trắng', category: 'content', defaultTitle: 'Ảnh nền & danh sách' },
  { id: 'photo-top', name: 'Ảnh trên + 3 cột', description: 'Ảnh lớn phía trên, 3 ý chính phía dưới', category: 'content', defaultTitle: 'Ảnh trên & 3 cột' },
  { id: 'problem-solution', name: 'Vấn đề – Giải pháp', description: 'Hai cột đối chiếu có ảnh minh họa', category: 'content', defaultTitle: 'Vấn đề & Giải pháp' },
  { id: 'gallery', name: 'Bộ ba ảnh', description: 'Ba ảnh thư viện kèm chú thích', category: 'content', defaultTitle: 'Góc ảnh' },
  { id: 'chart', name: 'Biểu đồ cột', description: 'Khối biểu đồ dữ liệu tự vẽ', category: 'data', defaultTitle: 'Biểu đồ dữ liệu' },
  { id: 'timeline', name: 'Dòng thời gian', description: '2–6 cột mốc theo trình tự', category: 'data', defaultTitle: 'Dòng thời gian' },
  { id: 'quiz', name: 'Quiz lớp học', description: 'Trắc nghiệm tương tác 4 đáp án', category: 'data', defaultTitle: 'Quiz lớp học', isPro: true },
  { id: 'closing', name: 'Cảm ơn', description: 'Lời kết + thông tin liên hệ', category: 'closing', defaultTitle: 'Kết thúc' },
  { id: 'blank', name: 'Trang trống', description: 'Bắt đầu từ canvas 16:9 trắng', category: 'closing', defaultTitle: 'Slide mới' },
];

/** Curated editorial photography (same visual language as the sample Lớp 7/3 deck). */
export const EDITORIAL_PHOTOS = [
  'https://images.unsplash.com/photo-1547471080-7cc2caa01a7e?w=1600&q=80',
  'https://images.unsplash.com/photo-1516426122078-c23e76319801?w=1200&q=80',
  'https://images.unsplash.com/photo-1547471080-7cc2caa01a7e?w=900&q=80',
  'https://images.unsplash.com/photo-1523805009345-7448845a9e53?w=1920&q=80',
  'https://images.unsplash.com/photo-1578319439584-104c94d37305?w=1400&q=80',
  'https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?w=1200&q=80',
  'https://images.unsplash.com/photo-1500382017468-9049fed747ef?w=900&q=80',
  'https://images.unsplash.com/photo-1441974231531-c6227db76b6e?w=900&q=80',
];

const DARK_HERO_GRADIENT =
  'linear-gradient(90deg, rgba(12,18,14,0.96) 0%, rgba(12,18,14,0.84) 44%, rgba(12,18,14,0.2) 100%)';
const DARK_OVERLAY_GRADIENT =
  'linear-gradient(90deg, rgba(12,18,14,0.96) 42%, rgba(12,18,14,0.22) 100%)';

function isDarkColor(color: string): boolean {
  const m = color.trim().match(/^#([0-9a-f]{6})$/i);
  if (!m) return false;
  const n = parseInt(m[1], 16);
  const r = ((n >> 16) & 255) / 255;
  const g = ((n >> 8) & 255) / 255;
  const b = (n & 255) / 255;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b < 0.45;
}

let layoutSeq = 0;
function lid(prefix: string): string {
  layoutSeq += 1;
  return `lp-${prefix}-${Date.now().toString(36).slice(-3)}${layoutSeq}`;
}

interface LayoutContext {
  t: ThemePalette;
  index: number;
}

function textEl(partial: Partial<SlideElement> & { x: number; y: number; w: number; h: number; text: string }, t: ThemePalette): SlideElement {
  return {
    id: lid('txt'),
    type: 'text',
    fontFamily: t.bodyFont,
    fontSize: 20,
    fontWeight: 400,
    lineHeight: 1.45,
    color: t.text,
    ...partial,
  };
}

function shapeEl(partial: Partial<SlideElement> & { x: number; y: number; w: number; h: number }, t: ThemePalette): SlideElement {
  return {
    id: lid('shp'),
    type: 'shape',
    shapeKind: 'rect',
    background: t.accent,
    ...partial,
  };
}

function imageEl(
  partial: Partial<SlideElement> & { x: number; y: number; w: number; h: number; src: string }
): SlideElement {
  return {
    id: lid('img'),
    type: 'image',
    alt: 'Ảnh minh họa',
    objectFit: 'cover',
    borderRadius: 28,
    ...partial,
  };
}

interface BulletOpts {
  t: ThemePalette;
  items: string[];
  x: number;
  y: number;
  w: number;
  fontSize: number;
  lineHeight: number;
  color: string;
  lineColor: string;
  baseDelay: number;
}

/** Editorial list: hairline divider above each item, staggered fade-up reveal. */
function editorialBullets(o: BulletOpts): { elements: SlideElement[]; endY: number } {
  const elements: SlideElement[] = [];
  let y = o.y;
  const charsPerLine = Math.max(18, Math.floor(o.w / (o.fontSize * 0.54)));
  o.items.forEach((text, i) => {
    const lines = Math.max(1, Math.ceil(text.length / charsPerLine));
    const textH = Math.ceil(lines * o.fontSize * o.lineHeight) + 8;
    elements.push(
      shapeEl(
        { x: o.x, y, w: o.w, h: 1, background: o.lineColor, borderRadius: 0, entrance: 'fade-up', entranceDelay: o.baseDelay + i * 90 },
        o.t
      ),
      textEl(
        {
          x: o.x,
          y: y + 13,
          w: o.w,
          h: textH,
          text,
          fontSize: o.fontSize,
          lineHeight: o.lineHeight,
          color: o.color,
          entrance: 'fade-up',
          entranceDelay: o.baseDelay + i * 90 + 20,
        },
        o.t
      )
    );
    y += 13 + textH + 15;
  });
  return { elements, endY: y };
}

function buildPhotoSplit(t: ThemePalette, side: 'left' | 'right', index: number): SlideElement[] {
  const num = String(index).padStart(2, '0');
  const isRight = side === 'right';
  const textX = isRight ? 64 : 564;
  const textW = 652;
  const photoX = isRight ? 756 : 24;
  const elements: SlideElement[] = [
    imageEl({ x: photoX, y: 24, w: 500, h: 640, src: EDITORIAL_PHOTOS[1], alt: 'Ảnh minh họa nội dung', borderRadius: 28, entrance: 'blur-scale' }),
    textEl(
      {
        x: textX,
        y: 96,
        w: textW,
        h: 26,
        text: `PHẦN ${num} · NỘI DUNG`,
        fontSize: 13,
        fontWeight: 600,
        letterSpacing: 2.3,
        color: t.accent,
        entrance: 'fade-up',
      },
      t
    ),
    textEl(
      {
        x: textX,
        y: 130,
        w: textW,
        h: 112,
        text: 'Tiêu đề nội dung\ncủa phần này',
        fontFamily: t.headingFont,
        fontSize: 42,
        fontWeight: 600,
        lineHeight: 1.2,
        color: t.text,
        entrance: 'word-roll',
      },
      t
    ),
  ];
  const list = editorialBullets({
    t,
    items: [
      'Ý thứ nhất: nêu bối cảnh hoặc đặc điểm nổi bật bằng một câu ngắn gọn, dễ nhớ.',
      'Ý thứ hai: bổ sung bằng chứng, số liệu hoặc ví dụ cụ thể để tăng sức thuyết phục.',
      'Ý thứ ba: phân tích hệ quả hoặc mối liên hệ với nội dung xung quanh.',
      'Ý thứ tư: kết lại bằng thông điệp hành động hoặc câu hỏi gợi mở cho người nghe.',
    ],
    x: textX,
    y: 262,
    w: textW,
    fontSize: 20,
    lineHeight: 1.5,
    color: t.text,
    lineColor: t.border,
    baseDelay: 120,
  });
  elements.push(...list.elements);
  elements.push(
    textEl(
      {
        x: textX,
        y: 680,
        w: textW,
        h: 22,
        text: `${num} · Tên phần trình bày`,
        fontSize: 13,
        color: t.textMuted,
        textAlign: isRight ? 'left' : 'right',
      },
      t
    )
  );
  return elements;
}

function buildArchNumber(t: ThemePalette, index: number): SlideElement[] {
  const num = String(index).padStart(2, '0');
  const elements: SlideElement[] = [
    imageEl({ x: 926, y: 56, w: 306, h: 604, src: EDITORIAL_PHOTOS[2], alt: 'Ảnh vòm', borderRadius: 153, entrance: 'blur-scale' }),
    textEl(
      {
        x: 56,
        y: 190,
        w: 272,
        h: 260,
        text: num,
        fontFamily: t.headingFont,
        fontSize: num.length >= 2 ? 190 : 230,
        fontWeight: 700,
        lineHeight: 1,
        color: t.accent,
        entrance: 'count-up',
      },
      t
    ),
    textEl({ x: 340, y: 118, w: 560, h: 26, text: 'ĐIỂM NHẤN', fontSize: 13, fontWeight: 600, letterSpacing: 2.3, color: t.accent, entrance: 'fade-up' }, t),
    textEl(
      {
        x: 340,
        y: 154,
        w: 560,
        h: 112,
        text: 'Hai mùa quyết định\ncách sản xuất',
        fontFamily: t.headingFont,
        fontSize: 42,
        fontWeight: 600,
        lineHeight: 1.2,
        color: t.text,
        entrance: 'word-roll',
      },
      t
    ),
  ];
  const list = editorialBullets({
    t,
    items: [
      'Mùa mưa cây cối xanh tốt, người dân gieo trồng thuận lợi.',
      'Mùa khô thiếu nước, cỏ úa vàng và dễ cháy.',
      'Vì vậy, cách sản xuất phải phù hợp với từng mùa.',
    ],
    x: 340,
    y: 296,
    w: 560,
    fontSize: 20,
    lineHeight: 1.5,
    color: t.text,
    lineColor: t.border,
    baseDelay: 140,
  });
  elements.push(...list.elements);
  elements.push(
    textEl({ x: 916, y: 680, w: 300, h: 22, text: `${num} · Tên phần trình bày`, fontSize: 13, color: t.textMuted, textAlign: 'right' }, t)
  );
  return elements;
}

function buildPhotoOverlay(t: ThemePalette, index: number): SlideElement[] {
  const num = String(index).padStart(2, '0');
  const elements: SlideElement[] = [
    imageEl({ x: 0, y: 0, w: 1280, h: 720, src: EDITORIAL_PHOTOS[3], alt: 'Ảnh nền toàn màn hình', borderRadius: 0, entrance: 'fade-in' }),
    shapeEl({ x: 0, y: 0, w: 1280, h: 720, background: DARK_OVERLAY_GRADIENT, borderRadius: 0, entrance: 'fade-in' }, t),
    textEl(
      { x: 72, y: 108, w: 640, h: 26, text: `PHẦN ${num} · NỘI DUNG`, fontSize: 13, fontWeight: 600, letterSpacing: 2.3, color: t.accent, entrance: 'fade-up' },
      t
    ),
    textEl(
      {
        x: 72,
        y: 144,
        w: 680,
        h: 112,
        text: 'Tiêu đề nổi bật\ntrên nền ảnh',
        fontFamily: t.headingFont,
        fontSize: 42,
        fontWeight: 600,
        lineHeight: 1.2,
        color: '#ffffff',
        entrance: 'word-roll',
      },
      t
    ),
  ];
  const list = editorialBullets({
    t,
    items: [
      'Ý thứ nhất được viết ngắn gọn, đi thẳng vào trọng tâm của phần trình bày.',
      'Ý thứ hai bổ sung dẫn chứng hoặc số liệu cụ thể để người nghe dễ hình dung.',
      'Ý thứ ba nêu hệ quả hoặc bài học rút ra từ nội dung vừa trình bày.',
      'Ý thứ tư kết lại bằng một thông điệp có sức gợi mở.',
    ],
    x: 72,
    y: 288,
    w: 640,
    fontSize: 20,
    lineHeight: 1.5,
    color: '#ffffff',
    lineColor: 'rgba(255,255,255,0.25)',
    baseDelay: 120,
  });
  elements.push(...list.elements);
  elements.push(
    textEl({ x: 800, y: 680, w: 408, h: 22, text: `${num} · Tên phần trình bày`, fontSize: 13, color: 'rgba(255,255,255,0.7)', textAlign: 'right' }, t)
  );
  return elements;
}

function buildPhotoTop(t: ThemePalette, index: number): SlideElement[] {
  const num = String(index).padStart(2, '0');
  const elements: SlideElement[] = [
    imageEl({ x: 24, y: 24, w: 1232, h: 316, src: EDITORIAL_PHOTOS[4], alt: 'Ảnh minh họa phía trên', borderRadius: 28, entrance: 'blur-scale' }),
    textEl({ x: 64, y: 362, w: 600, h: 24, text: 'GÓC NHÌN · 3 Ý CHÍNH', fontSize: 13, fontWeight: 600, letterSpacing: 2.3, color: t.accent, entrance: 'fade-up' }, t),
    textEl(
      {
        x: 64,
        y: 394,
        w: 1100,
        h: 54,
        text: 'Ba ý chính dưới chân ảnh',
        fontFamily: t.headingFont,
        fontSize: 36,
        fontWeight: 600,
        lineHeight: 1.2,
        color: t.text,
        entrance: 'word-roll',
      },
      t
    ),
  ];
  const items = [
    { title: 'Ý thứ nhất', desc: 'Giải thích ngắn gọn, rõ ràng bằng một hoặc hai câu có trọng tâm.' },
    { title: 'Ý thứ hai', desc: 'Bổ sung bằng chứng, ví dụ hoặc số liệu để tăng sức thuyết phục.' },
    { title: 'Ý thứ ba', desc: 'Kết lại bằng thông điệp hành động hoặc câu hỏi gợi mở.' },
  ];
  items.forEach((it, i) => {
    const x = 64 + i * 392;
    elements.push(
      shapeEl({ x, y: 476, w: 360, h: 1, background: t.border, borderRadius: 0, entrance: 'fade-up', entranceDelay: 100 + i * 90 }, t),
      textEl(
        { x, y: 490, w: 360, h: 34, text: it.title, fontFamily: t.headingFont, fontSize: 23, fontWeight: 600, color: t.text, entrance: 'fade-up', entranceDelay: 110 + i * 90 },
        t
      ),
      textEl(
        { x, y: 530, w: 360, h: 120, text: it.desc, fontSize: 19, lineHeight: 1.55, color: t.textMuted, entrance: 'fade-up', entranceDelay: 130 + i * 90 },
        t
      )
    );
  });
  elements.push(
    textEl({ x: 880, y: 680, w: 336, h: 22, text: `${num} · Tên phần trình bày`, fontSize: 13, color: t.textMuted, textAlign: 'right' }, t)
  );
  return elements;
}

function buildProblemSolution(t: ThemePalette, index: number): SlideElement[] {
  const num = String(index).padStart(2, '0');
  const colW = 536;
  const cols = [
    {
      x: 72,
      img: EDITORIAL_PHOTOS[0],
      heading: 'Vấn đề',
      color: t.accentSecondary,
      lines: ['Đất bị xói mòn, bạc màu dần', 'Hoang mạc hóa ngày càng lan rộng', 'Diện tích rừng và xavan bị thu hẹp', 'Động vật hoang dã bị săn bắt trái phép'],
    },
    {
      x: 672,
      img: EDITORIAL_PHOTOS[5],
      heading: 'Giải pháp',
      color: t.accent,
      lines: ['Canh tác hợp lí và che phủ đất', 'Làm thủy lợi, chăn thả với số lượng vừa phải', 'Trồng rừng và bảo vệ rừng hiện có', 'Lập vườn quốc gia, cấm săn bắt trộm'],
    },
  ];
  const elements: SlideElement[] = [
    textEl({ x: 72, y: 62, w: 600, h: 24, text: 'NHÌN LẠI', fontSize: 13, fontWeight: 600, letterSpacing: 2.3, color: t.accent, entrance: 'fade-up' }, t),
    textEl(
      {
        x: 72,
        y: 94,
        w: 1136,
        h: 60,
        text: 'Vấn đề nào, cách giải quyết nấy',
        fontFamily: t.headingFont,
        fontSize: 42,
        fontWeight: 600,
        lineHeight: 1.2,
        color: t.text,
        entrance: 'word-roll',
      },
      t
    ),
    shapeEl({ x: 640, y: 200, w: 1, h: 446, background: t.border, borderRadius: 0, entrance: 'fade-in' }, t),
  ];
  cols.forEach((c, i) => {
    elements.push(
      imageEl({ x: c.x, y: 196, w: colW, h: 118, src: c.img, alt: c.heading, borderRadius: 18, entrance: 'blur-scale' }),
      textEl(
        { x: c.x, y: 330, w: colW, h: 40, text: c.heading, fontFamily: t.headingFont, fontSize: 28, fontWeight: 600, color: c.color, entrance: 'fade-up', entranceDelay: 100 + i * 120 },
        t
      ),
      textEl(
        {
          x: c.x,
          y: 378,
          w: colW,
          h: 250,
          text: c.lines.map((l) => `•  ${l}`).join('\n\n'),
          fontSize: 19,
          lineHeight: 1.55,
          color: t.text,
          entrance: 'fade-up',
          entranceDelay: 160 + i * 120,
        },
        t
      )
    );
  });
  elements.push(
    textEl({ x: 880, y: 680, w: 336, h: 22, text: `${num} · Tên phần trình bày`, fontSize: 13, color: t.textMuted, textAlign: 'right' }, t)
  );
  return elements;
}

function buildGallery(t: ThemePalette, index: number): SlideElement[] {
  const num = String(index).padStart(2, '0');
  const photos = [
    { src: EDITORIAL_PHOTOS[1], caption: 'Động vật và xavan' },
    { src: EDITORIAL_PHOTOS[6], caption: 'Đất trồng trọt' },
    { src: EDITORIAL_PHOTOS[7], caption: 'Rừng cây' },
  ];
  const elements: SlideElement[] = [
    textEl({ x: 72, y: 70, w: 600, h: 24, text: 'GÓC ẢNH', fontSize: 13, fontWeight: 600, letterSpacing: 2.3, color: t.accent, entrance: 'fade-up' }, t),
    textEl(
      {
        x: 72,
        y: 102,
        w: 1100,
        h: 56,
        text: 'Những điều cần gìn giữ',
        fontFamily: t.headingFont,
        fontSize: 42,
        fontWeight: 600,
        lineHeight: 1.2,
        color: t.text,
        entrance: 'word-roll',
      },
      t
    ),
    textEl(
      {
        x: 72,
        y: 168,
        w: 1040,
        h: 62,
        text: 'Động vật, đất và rừng đều là tài nguyên quý. Sử dụng bừa bãi thì con người sẽ mất nguồn sống.',
        fontSize: 20,
        lineHeight: 1.5,
        color: t.textMuted,
        entrance: 'fade-up',
        entranceDelay: 100,
      },
      t
    ),
  ];
  photos.forEach((p, i) => {
    const x = 72 + i * 384;
    elements.push(
      imageEl({ x, y: 254, w: 368, h: 310, src: p.src, alt: p.caption, borderRadius: 22, entrance: 'blur-up', entranceDelay: 140 + i * 110 }),
      textEl({ x, y: 580, w: 368, h: 30, text: p.caption, fontSize: 18, fontWeight: 500, color: t.text, entrance: 'fade-up', entranceDelay: 200 + i * 110 }, t)
    );
  });
  elements.push(
    textEl({ x: 72, y: 640, w: 1100, h: 28, text: 'Đất, nước, rừng và động vật cần được sử dụng hợp lí.', fontSize: 15, color: t.textMuted }, t),
    textEl({ x: 880, y: 680, w: 336, h: 22, text: `${num} · Tên phần trình bày`, fontSize: 13, color: t.textMuted, textAlign: 'right' }, t)
  );
  return elements;
}

function buildLayoutElements(layoutId: SlideLayoutId, { t, index }: LayoutContext): SlideElement[] {
  const num = String(index).padStart(2, '0');

  switch (layoutId) {
    case 'blank':
      return [];

    case 'cover':
      return [
        shapeEl({ x: 920, y: 88, w: 276, h: 544, background: t.accent, borderRadius: 24, entrance: 'blur-scale' }, t),
        shapeEl({ x: 84, y: 152, w: 72, h: 5, background: t.accent, borderRadius: 99 }, t),
        textEl(
          {
            x: 84,
            y: 108,
            w: 640,
            h: 30,
            text: 'BÀI THUYẾT TRÌNH  ·  2026',
            fontSize: 14,
            fontWeight: 600,
            letterSpacing: 2.2,
            color: t.accent,
            entrance: 'fade-in',
          },
          t
        ),
        textEl(
          {
            x: 84,
            y: 188,
            w: 780,
            h: 226,
            text: 'Tiêu đề lớn của\nbài thuyết trình',
            fontFamily: t.headingFont,
            fontSize: 68,
            fontWeight: 600,
            lineHeight: 1.16,
            color: t.text,
            entrance: 'blur-up',
          },
          t
        ),
        textEl(
          {
            x: 84,
            y: 436,
            w: 690,
            h: 84,
            text: 'Một câu phụ đề ngắn gọn, súc tích nêu bật thông điệp chính của bạn.',
            fontSize: 21,
            lineHeight: 1.55,
            color: t.textMuted,
            entrance: 'fade-up',
            entranceDelay: 140,
          },
          t
        ),
        textEl({ x: 84, y: 632, w: 600, h: 28, text: 'Tên diễn giả  ·  Lớp học / Đơn vị', fontSize: 14, color: t.textMuted }, t),
        textEl(
          {
            x: 952,
            y: 140,
            w: 212,
            h: 124,
            text: num,
            fontFamily: t.headingFont,
            fontSize: 104,
            fontWeight: 600,
            lineHeight: 1,
            color: t.accentText,
            opacity: 0.92,
          },
          t
        ),
        textEl(
          {
            x: 952,
            y: 286,
            w: 212,
            h: 76,
            text: 'Mở đầu\n& giới thiệu',
            fontSize: 21,
            fontWeight: 600,
            lineHeight: 1.35,
            color: t.accentText,
          },
          t
        ),
        shapeEl({ x: 952, y: 540, w: 212, h: 1, background: t.accentText, opacity: 0.32 }, t),
        textEl(
          {
            x: 952,
            y: 556,
            w: 212,
            h: 52,
            text: 'MikuPoint Studio\nBiên tập & trình chiếu',
            fontSize: 13.5,
            lineHeight: 1.5,
            color: t.accentText,
            opacity: 0.86,
          },
          t
        ),
      ];

    case 'section':
      return [
        shapeEl({ x: 0, y: 0, w: 400, h: 720, background: t.accent, borderRadius: 0 }, t),
        textEl(
          {
            x: 56,
            y: 228,
            w: 300,
            h: 170,
            text: num,
            fontFamily: t.headingFont,
            fontSize: 148,
            fontWeight: 600,
            lineHeight: 1,
            color: t.accentText,
            opacity: 0.94,
          },
          t
        ),
        textEl(
          {
            x: 60,
            y: 418,
            w: 300,
            h: 34,
            text: 'PHẦN TIẾP THEO',
            fontSize: 14,
            fontWeight: 700,
            letterSpacing: 2.4,
            color: t.accentText,
            opacity: 0.86,
          },
          t
        ),
        textEl(
          {
            x: 488,
            y: 250,
            w: 700,
            h: 150,
            text: 'Tên phần\nhoặc luận điểm',
            fontFamily: t.headingFont,
            fontSize: 58,
            fontWeight: 600,
            lineHeight: 1.2,
            color: t.text,
            entrance: 'fade-up',
          },
          t
        ),
        shapeEl({ x: 490, y: 430, w: 56, h: 4, background: t.accent, borderRadius: 99 }, t),
        textEl(
          {
            x: 488,
            y: 458,
            w: 640,
            h: 80,
            text: 'Một hai câu dẫn dắt giúp người nghe nắm được nội dung sắp trình bày.',
            fontSize: 20,
            lineHeight: 1.55,
            color: t.textMuted,
            entrance: 'fade-up',
            entranceDelay: 140,
          },
          t
        ),
      ];

    case 'statement':
      return [
        textEl(
          {
            x: 340,
            y: 148,
            w: 600,
            h: 30,
            text: 'LUẬN ĐIỂM TRUNG TÂM',
            fontSize: 14,
            fontWeight: 600,
            letterSpacing: 2.4,
            color: t.accent,
            textAlign: 'center',
          },
          t
        ),
        textEl(
          {
            x: 140,
            y: 224,
            w: 1000,
            h: 204,
            text: 'Một ý tưởng lớn\nđược đặt ở trung tâm.',
            fontFamily: t.headingFont,
            fontSize: 58,
            fontWeight: 600,
            lineHeight: 1.28,
            color: t.text,
            textAlign: 'center',
            entrance: 'blur-up',
          },
          t
        ),
        shapeEl({ x: 600, y: 456, w: 80, h: 4, background: t.accent, borderRadius: 99 }, t),
        textEl(
          {
            x: 290,
            y: 488,
            w: 700,
            h: 64,
            text: 'Một câu giải thích ngắn làm rõ vì sao luận điểm này quan trọng.',
            fontSize: 20,
            lineHeight: 1.55,
            color: t.textMuted,
            textAlign: 'center',
            entrance: 'fade-up',
            entranceDelay: 140,
          },
          t
        ),
      ];

    case 'bullets': {
      const points = [
        { title: 'Ý chính thứ nhất', desc: 'Giải thích ngắn gọn, rõ ràng bằng một hoặc hai câu có trọng tâm.' },
        { title: 'Ý chính thứ hai', desc: 'Bổ sung bằng chứng, ví dụ hoặc số liệu để tăng sức thuyết phục.' },
        { title: 'Ý chính thứ ba', desc: 'Kết lại bằng thông điệp hành động hoặc câu hỏi gợi mở cho người nghe.' },
      ];
      const elements: SlideElement[] = [
        textEl({ x: 84, y: 84, w: 600, h: 28, text: 'NỘI DUNG CHÍNH', fontSize: 14, fontWeight: 600, letterSpacing: 2.2, color: t.accent }, t),
        textEl(
          {
            x: 84,
            y: 122,
            w: 900,
            h: 84,
            text: 'Ba ý chính cần ghi nhớ',
            fontFamily: t.headingFont,
            fontSize: 46,
            fontWeight: 600,
            lineHeight: 1.2,
            color: t.text,
            entrance: 'fade-up',
          },
          t
        ),
      ];
      points.forEach((p, i) => {
        const x = 84 + i * 384;
        elements.push(
          shapeEl({ x, y: 262, w: 48, h: 4, background: t.accent, borderRadius: 99 }, t),
          textEl({ x, y: 284, w: 200, h: 24, text: `0${i + 1}`, fontFamily: 'JetBrains Mono', fontSize: 15, fontWeight: 600, color: t.accent }, t),
          textEl(
            {
              x,
              y: 320,
              w: 330,
              h: 76,
              text: p.title,
              fontFamily: t.headingFont,
              fontSize: 27,
              fontWeight: 600,
              lineHeight: 1.25,
              color: t.text,
              entrance: 'fade-up',
              entranceDelay: 100 + i * 110,
            },
            t
          ),
          textEl(
            {
              x,
              y: 402,
              w: 330,
              h: 150,
              text: p.desc,
              fontSize: 17.5,
              lineHeight: 1.6,
              color: t.textMuted,
              entrance: 'fade-up',
              entranceDelay: 160 + i * 110,
            },
            t
          )
        );
      });
      return elements;
    }

    case 'two-column':
      return [
        textEl({ x: 84, y: 84, w: 600, h: 28, text: 'ĐỐI CHIẾU', fontSize: 14, fontWeight: 600, letterSpacing: 2.2, color: t.accent }, t),
        textEl(
          {
            x: 84,
            y: 120,
            w: 900,
            h: 84,
            text: 'Hai góc nhìn cần cân bằng',
            fontFamily: t.headingFont,
            fontSize: 46,
            fontWeight: 600,
            lineHeight: 1.2,
            color: t.text,
            entrance: 'fade-up',
          },
          t
        ),
        shapeEl({ x: 84, y: 244, w: 540, h: 388, background: t.surface, borderRadius: 22, borderColor: t.border, borderWidth: 1, entrance: 'fade-up', entranceDelay: 80 }, t),
        shapeEl({ x: 656, y: 244, w: 540, h: 388, background: t.surfaceAlt, borderRadius: 22, entrance: 'fade-up', entranceDelay: 160 }, t),
        textEl({ x: 120, y: 280, w: 468, h: 40, text: 'Phương án A', fontFamily: t.headingFont, fontSize: 26, fontWeight: 600, color: t.accent }, t),
        textEl(
          {
            x: 120,
            y: 332,
            w: 468,
            h: 270,
            text: '•  Điểm mạnh thứ nhất\n•  Điểm mạnh thứ hai\n•  Điểm mạnh thứ ba\n\nMô tả ngắn gọn bối cảnh áp dụng.',
            fontSize: 18,
            lineHeight: 1.7,
            color: t.textMuted,
          },
          t
        ),
        textEl({ x: 692, y: 280, w: 468, h: 40, text: 'Phương án B', fontFamily: t.headingFont, fontSize: 26, fontWeight: 600, color: t.accentSecondary }, t),
        textEl(
          {
            x: 692,
            y: 332,
            w: 468,
            h: 270,
            text: '•  Điểm mạnh thứ nhất\n•  Điểm mạnh thứ hai\n•  Điểm mạnh thứ ba\n\nMô tả ngắn gọn bối cảnh áp dụng.',
            fontSize: 18,
            lineHeight: 1.7,
            color: t.textMuted,
          },
          t
        ),
      ];

    case 'big-number':
      return [
        textEl({ x: 84, y: 96, w: 600, h: 28, text: 'ĐIỂM NHẤN', fontSize: 14, fontWeight: 600, letterSpacing: 2.4, color: t.accent }, t),
        textEl(
          {
            x: 76,
            y: 150,
            w: 620,
            h: 250,
            text: '87%',
            fontFamily: t.headingFont,
            fontSize: 200,
            fontWeight: 600,
            lineHeight: 1,
            color: t.accent,
            entrance: 'blur-scale',
          },
          t
        ),
        textEl(
          {
            x: 84,
            y: 420,
            w: 560,
            h: 44,
            text: 'mô tả ngắn gọn con số này',
            fontSize: 26,
            fontWeight: 600,
            color: t.text,
            entrance: 'fade-up',
            entranceDelay: 100,
          },
          t
        ),
        textEl(
          {
            x: 84,
            y: 478,
            w: 540,
            h: 110,
            text: 'Thêm nguồn dữ liệu, thời điểm thống kê hoặc một câu bình luận để con số trở nên đáng tin cậy.',
            fontSize: 18,
            lineHeight: 1.6,
            color: t.textMuted,
            entrance: 'fade-up',
            entranceDelay: 160,
          },
          t
        ),
        shapeEl({ x: 704, y: 148, w: 492, h: 470, background: t.surface, borderRadius: 24, borderColor: t.border, borderWidth: 1, entrance: 'fade-up', entranceDelay: 120 }, t),
        textEl({ x: 744, y: 196, w: 412, h: 76, text: 'Điều này\ncó nghĩa gì?', fontFamily: t.headingFont, fontSize: 32, fontWeight: 600, lineHeight: 1.25, color: t.text }, t),
        shapeEl({ x: 744, y: 300, w: 48, h: 3, background: t.accent, borderRadius: 99 }, t),
        textEl(
          {
            x: 744,
            y: 330,
            w: 412,
            h: 250,
            text: '•  Hệ quả thứ nhất\n\n•  Hệ quả thứ hai\n\n•  Hành động đề xuất',
            fontSize: 18,
            lineHeight: 1.55,
            color: t.textMuted,
          },
          t
        ),
      ];

    case 'quote':
      return [
        textEl(
          {
            x: 78,
            y: 70,
            w: 180,
            h: 190,
            text: '“',
            fontFamily: t.headingFont,
            fontSize: 190,
            fontWeight: 600,
            lineHeight: 1,
            color: t.accent,
            opacity: 0.9,
          },
          t
        ),
        textEl(
          {
            x: 132,
            y: 226,
            w: 1010,
            h: 210,
            text: 'Câu trích dẫn truyền cảm hứng\nđược đặt ở vị trí trung tâm.',
            fontFamily: t.headingFont,
            fontSize: 44,
            fontWeight: 500,
            fontStyle: 'italic',
            lineHeight: 1.42,
            color: t.text,
            entrance: 'blur-up',
          },
          t
        ),
        shapeEl({ x: 134, y: 474, w: 56, h: 4, background: t.accent, borderRadius: 99 }, t),
        textEl({ x: 134, y: 498, w: 760, h: 36, text: 'Tên tác giả', fontSize: 19, fontWeight: 600, color: t.text }, t),
        textEl({ x: 134, y: 534, w: 760, h: 30, text: 'Chức danh · Nguồn trích dẫn', fontSize: 15, color: t.textMuted }, t),
      ];

    case 'hero-photo':
      return [
        imageEl({ x: 0, y: 0, w: 1280, h: 720, src: EDITORIAL_PHOTOS[0], alt: 'Ảnh nền toàn màn hình', borderRadius: 0 }),
        shapeEl({ x: 0, y: 0, w: 1280, h: 720, background: DARK_HERO_GRADIENT, borderRadius: 0, entrance: 'fade-in' }, t),
        textEl(
          { x: 84, y: 128, w: 640, h: 26, text: 'BÀI THUYẾT TRÌNH · 2026', fontSize: 14, fontWeight: 600, letterSpacing: 2.4, color: t.accent, entrance: 'fade-up' },
          t
        ),
        textEl(
          {
            x: 84,
            y: 172,
            w: 780,
            h: 232,
            text: 'Tiêu đề lớn\ncủa bài thuyết trình',
            fontFamily: t.headingFont,
            fontSize: 60,
            fontWeight: 600,
            lineHeight: 1.18,
            color: '#ffffff',
            entrance: 'word-roll',
          },
          t
        ),
        textEl(
          {
            x: 84,
            y: 424,
            w: 620,
            h: 92,
            text: 'Một câu phụ đề ngắn gọn, súc tích nêu bật thông điệp chính của bài trình bày.',
            fontSize: 21,
            lineHeight: 1.6,
            color: 'rgba(255,255,255,0.82)',
            entrance: 'fade-up',
            entranceDelay: 200,
          },
          t
        ),
        shapeEl({ x: 84, y: 552, w: 64, h: 4, background: t.accent, borderRadius: 99 }, t),
        textEl({ x: 84, y: 678, w: 620, h: 24, text: 'Tên diễn giả  ·  Lớp học / Đơn vị', fontSize: 13.5, color: 'rgba(255,255,255,0.7)' }, t),
      ];

    case 'photo-split-right':
      return buildPhotoSplit(t, 'right', index);

    case 'photo-split-left':
      return buildPhotoSplit(t, 'left', index);

    case 'arch-number':
      return buildArchNumber(t, index);

    case 'photo-overlay':
      return buildPhotoOverlay(t, index);

    case 'photo-top':
      return buildPhotoTop(t, index);

    case 'problem-solution':
      return buildProblemSolution(t, index);

    case 'gallery':
      return buildGallery(t, index);

    case 'timeline':
      return [
        {
          id: lid('tl'),
          type: 'timeline',
          x: 72,
          y: 96,
          w: 1136,
          h: 528,
          borderRadius: 22,
          entrance: 'fade-up',
          timelineData: {
            badge: 'DÒNG THỜI GIAN',
            title: 'Các cột mốc quan trọng',
            items: [
              { id: lid('tli'), time: '1995', title: 'Khởi đầu', description: 'Đặt nền móng và xác định mục tiêu đầu tiên.' },
              { id: lid('tli'), time: '2005', title: 'Mở rộng', description: 'Quy mô tăng nhanh, mở rộng sang lĩnh vực mới.' },
              { id: lid('tli'), time: '2015', title: 'Chuyển mình', description: 'Đổi mới cách làm nhờ công nghệ và dữ liệu.' },
              { id: lid('tli'), time: '2025', title: 'Bứt phá', description: 'Khẳng định vị thế và hướng tới tương lai.' },
            ],
          },
        },
      ];

    case 'chart':
      return [
        {
          id: lid('ch'),
          type: 'chart',
          x: 72,
          y: 96,
          w: 1136,
          h: 528,
          borderRadius: 22,
          entrance: 'fade-up',
          chartData: {
            badge: 'BIỂU ĐỒ · DỮ LIỆU',
            title: 'Tỷ lệ che phủ rừng',
            subtitle: 'Một số quốc gia Đông Nam Á, ước tính (%)',
            unit: '%',
            items: [
              { id: lid('chi'), label: 'Indonesia', value: 48 },
              { id: lid('chi'), label: 'Malaysia', value: 58 },
              { id: lid('chi'), label: 'Việt Nam', value: 47 },
              { id: lid('chi'), label: 'Thái Lan', value: 32 },
              { id: lid('chi'), label: 'Philippines', value: 24 },
            ],
          },
        },
      ];

    case 'quiz':
      return [
        {
          id: lid('qz'),
          type: 'interactive-quiz',
          x: 84,
          y: 96,
          w: 1112,
          h: 528,
          borderRadius: 22,
          entrance: 'fade-up',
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
        },
      ];

    case 'closing':
      return [
        textEl(
          {
            x: 340,
            y: 132,
            w: 600,
            h: 28,
            text: 'KẾT LUẬN',
            fontSize: 14,
            fontWeight: 600,
            letterSpacing: 2.4,
            color: t.accent,
            textAlign: 'center',
          },
          t
        ),
        textEl(
          {
            x: 140,
            y: 214,
            w: 1000,
            h: 150,
            text: 'Cảm ơn đã lắng nghe!',
            fontFamily: t.headingFont,
            fontSize: 84,
            fontWeight: 600,
            lineHeight: 1.15,
            color: t.text,
            textAlign: 'center',
            entrance: 'blur-up',
          },
          t
        ),
        shapeEl({ x: 608, y: 402, w: 64, h: 4, background: t.accent, borderRadius: 99 }, t),
        textEl(
          {
            x: 290,
            y: 432,
            w: 700,
            h: 56,
            text: 'Câu hỏi & thảo luận',
            fontSize: 22,
            color: t.textMuted,
            textAlign: 'center',
            entrance: 'fade-up',
            entranceDelay: 140,
          },
          t
        ),
        textEl(
          {
            x: 340,
            y: 604,
            w: 600,
            h: 30,
            text: 'Tên diễn giả  ·  email@example.com',
            fontSize: 15,
            color: t.textMuted,
            textAlign: 'center',
          },
          t
        ),
      ];
  }
}

export function getSlideLayout(id: SlideLayoutId): SlideLayoutDef {
  return SLIDE_LAYOUTS.find((l) => l.id === id) ?? SLIDE_LAYOUTS[0];
}

export function buildSlideFromLayout(
  layoutId: SlideLayoutId,
  theme: ThemePalette,
  slideIndex = 1,
  titleOverride?: string
): Slide {
  const layout = getSlideLayout(layoutId);
  const title = titleOverride || layout.defaultTitle;
  const elements = buildLayoutElements(layoutId, { t: theme, index: slideIndex }).map((el) =>
    el.type === 'image'
      ? { ...el, imageQuery: el.imageQuery || normalizeImageQuery(title) || undefined }
      : el
  );
  return {
    id: lid('slide'),
    title,
    background: theme.bg,
    transition: 'fade',
    transitionDuration: 680,
    notes: '',
    elements,
  };
}

/** Preview elements for the layout picker (does not consume a slide id). */
export function previewLayoutElements(layoutId: SlideLayoutId, theme: ThemePalette): SlideElement[] {
  return buildLayoutElements(layoutId, { t: theme, index: 2 });
}
