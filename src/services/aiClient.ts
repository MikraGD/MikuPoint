import {
  AIProvider,
  AppSettings,
  Deck,
  FontFamilyKey,
  PromptRequest,
  Slide,
  SlideElement,
  TextAlign,
  ThemePalette,
} from '../types/deck';
import { buildHighCraftPrompt } from '../data/promptTemplates';
import { STAGE_HEIGHT, STAGE_WIDTH, getTheme } from '../data/themes';
import { importDeckFromHtml, looksLikeStandaloneHtml } from './htmlImporter';

export function uid(prefix = 'el'): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 8)}-${Date.now().toString(36).slice(-3)}`;
}

/**
 * Extracts and validates a Deck payload from raw input:
 * - MikuPoint JSON / AI JSON (raw, ```json fences, or embedded <script id="mikupoint-deck">)
 * - Standalone HTML presentation decks (converted to an editable deck via htmlImporter)
 */
export function extractDeckFromRawText(raw: string, fallbackThemeId: Deck['themeId'] = 'obsidian-editorial'): Deck {
  let candidate = raw.trim();

  // 1. MikuPoint exported HTML with embedded deck JSON
  const scriptMatch = candidate.match(/<script[^>]*id=["']mikupoint-deck["'][^>]*>([\s\S]*?)<\/script>/i);
  if (scriptMatch && scriptMatch[1]) {
    candidate = scriptMatch[1].trim();
  } else if (looksLikeStandaloneHtml(candidate)) {
    // 2. Arbitrary standalone HTML presentation (e.g. Lớp 7/3 editorial deck)
    return importDeckFromHtml(raw);
  } else {
    // 3. Markdown code fence from AI responses
    const fenceMatch = candidate.match(/```(?:json)?\s*([\s\S]*?)```/i);
    if (fenceMatch && fenceMatch[1]) {
      candidate = fenceMatch[1].trim();
    } else {
      // 4. Fallback: slice from first { to last }
      const firstBrace = candidate.indexOf('{');
      const lastBrace = candidate.lastIndexOf('}');
      if (firstBrace !== -1 && lastBrace > firstBrace) {
        candidate = candidate.slice(firstBrace, lastBrace + 1);
      }
    }
  }

  let parsed: Partial<Deck>;
  try {
    parsed = JSON.parse(candidate);
  } catch (err) {
    throw new Error(
      `Không đọc được JSON hợp lệ. Hãy chắc chắn bạn copy đúng khối JSON từ AI. (${(err as Error).message})`
    );
  }

  if (!parsed || !Array.isArray(parsed.slides) || parsed.slides.length === 0) {
    throw new Error('JSON thiếu danh sách "slides" hợp lệ.');
  }

  const theme = getTheme(parsed.themeId ?? fallbackThemeId);
  const now = new Date().toISOString();

  const slides: Slide[] = parsed.slides.map((s: Partial<Slide>, sIdx: number) => ({
    id: s.id || uid(`s${sIdx + 1}`),
    title: s.title || `Slide ${sIdx + 1}`,
    background: s.background || theme.bg,
    transition: (['none', 'fade', 'slide', 'zoom', 'blur', 'push3d', 'curtain', 'parallax', 'morph'].includes(String(s.transition))
      ? s.transition
      : 'blur') as Slide['transition'],
    transitionDuration: typeof s.transitionDuration === 'number' ? s.transitionDuration : 550,
    notes: typeof s.notes === 'string' ? s.notes : '',
    elements: Array.isArray(s.elements)
      ? s.elements.map((el: Partial<SlideElement>, eIdx: number) => ({
          id: el.id || uid(`e${sIdx + 1}-${eIdx + 1}`),
          morphId: el.morphId || el.id,
          type: el.type || 'text',
          x: typeof el.x === 'number' ? el.x : 80,
          y: typeof el.y === 'number' ? el.y : 80 + eIdx * 70,
          w: typeof el.w === 'number' ? el.w : 400,
          h: typeof el.h === 'number' ? el.h : 64,
          opacity: typeof el.opacity === 'number' ? el.opacity : 1,
          rotation: typeof el.rotation === 'number' ? el.rotation : 0,
          entrance: el.entrance || 'none',
          entranceDelay: typeof el.entranceDelay === 'number' ? el.entranceDelay : 0,
          text: el.text,
          fontFamily: el.fontFamily || theme.bodyFont,
          fontSize: typeof el.fontSize === 'number' ? el.fontSize : 20,
          fontWeight: typeof el.fontWeight === 'number' ? el.fontWeight : 400,
          fontStyle: el.fontStyle || 'normal',
          color: el.color || theme.text,
          textAlign: el.textAlign || 'left',
          lineHeight: typeof el.lineHeight === 'number' ? el.lineHeight : 1.4,
          letterSpacing: typeof el.letterSpacing === 'number' ? el.letterSpacing : 0,
          background: el.background,
          borderColor: el.borderColor,
          borderWidth: typeof el.borderWidth === 'number' ? el.borderWidth : 0,
          borderRadius: typeof el.borderRadius === 'number' ? el.borderRadius : 0,
          shapeKind: el.shapeKind || 'rect',
          padding: typeof el.padding === 'number' ? el.padding : undefined,
          src: el.src,
          imageQuery: typeof el.imageQuery === 'string' ? el.imageQuery : undefined,
          alt: el.alt,
          objectFit: el.objectFit || 'cover',
          mapData: el.mapData,
          compareData: el.compareData,
          quizData: el.quizData,
          chartData: el.chartData,
          timelineData: el.timelineData,
          customInteractive: el.customInteractive,
        }))
      : [],
  }));

  return {
    id: uid('deck'),
    title: parsed.title?.trim() || 'Bài thuyết trình mới',
    subtitle: parsed.subtitle?.trim() || '',
    themeId: theme.id,
    createdAt: now,
    updatedAt: now,
    slides,
  };
}

export async function callBYOKText(
  provider: Exclude<AIProvider, 'prompt-only'>,
  settings: AppSettings,
  systemPrompt: string,
  userPrompt: string,
  options: { expectJson?: boolean; maxTokens?: number; temperature?: number } = {}
): Promise<string> {
  const cfg = settings.providers[provider];
  if (!cfg.apiKey?.trim()) {
    throw new Error('Bạn chưa nhập API Key cho nhà cung cấp này. Mở Cài đặt API Key để thêm key (chỉ lưu trong trình duyệt).');
  }

  const temperature = options.temperature ?? 0.65;
  const maxTokens = options.maxTokens ?? 4096;
  let text = '';

  if (provider === 'gemini') {
    const model = cfg.model || 'gemini-2.5-flash';
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      model
    )}:generateContent?key=${encodeURIComponent(cfg.apiKey.trim())}`;

    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: systemPrompt ? { parts: [{ text: systemPrompt }] } : undefined,
        contents: [{ parts: [{ text: userPrompt }] }],
        generationConfig: {
          temperature,
          ...(options.expectJson ? { responseMimeType: 'application/json' } : {}),
        },
      }),
    });

    if (!res.ok) {
      const errBody = await res.text();
      throw new Error(`Gemini API lỗi (${res.status}): ${errBody.slice(0, 220)}`);
    }
    const data = await res.json();
    text = data?.candidates?.[0]?.content?.parts?.[0]?.text ?? '';
  } else if (provider === 'claude') {
    const model = cfg.model || 'claude-3-5-sonnet-latest';
    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': cfg.apiKey.trim(),
        'anthropic-version': '2023-06-01',
        'anthropic-dangerous-direct-browser-access': 'true',
      },
      body: JSON.stringify({
        model,
        max_tokens: maxTokens,
        ...(systemPrompt ? { system: systemPrompt } : {}),
        messages: [{ role: 'user', content: userPrompt }],
      }),
    });

    if (!res.ok) {
      const errBody = await res.text();
      throw new Error(`Claude API lỗi (${res.status}): ${errBody.slice(0, 220)}`);
    }
    const data = await res.json();
    text = data?.content?.[0]?.text ?? '';
  } else {
    const baseUrl =
      provider === 'custom'
        ? (cfg.baseUrl || 'https://openrouter.ai/api/v1').replace(/\/+$/, '')
        : 'https://api.openai.com/v1';
    const model = cfg.model || 'gpt-4o-mini';

    const res = await fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${cfg.apiKey.trim()}`,
      },
      body: JSON.stringify({
        model,
        temperature,
        messages: [
          ...(systemPrompt ? [{ role: 'system', content: systemPrompt }] : []),
          { role: 'user', content: userPrompt },
        ],
      }),
    });

    if (!res.ok) {
      const errBody = await res.text();
      throw new Error(`API lỗi (${res.status}): ${errBody.slice(0, 220)}`);
    }
    const data = await res.json();
    text = data?.choices?.[0]?.message?.content ?? '';
  }

  if (!text) {
    throw new Error('Mô hình không trả về nội dung nào. Hãy thử lại hoặc chuyển sang Prompt-Only Mode.');
  }

  return text;
}

export async function generateDeckWithBYOK(
  provider: Exclude<AIProvider, 'prompt-only'>,
  settings: AppSettings,
  request: PromptRequest
): Promise<Deck> {
  const prompt = buildHighCraftPrompt(request);
  const text = await callBYOKText(
    provider,
    settings,
    'You are an expert editorial slide designer. Respond with valid JSON only.',
    prompt,
    { expectJson: true, maxTokens: 4096, temperature: 0.7 }
  );
  return extractDeckFromRawText(text, request.themeId);
}

// =========================================================================
// Contextual AI Editing (Single Element & Current Slide) + Custom Interactive
// =========================================================================

export function canUseDirectBYOK(settings: AppSettings): boolean {
  if (!settings.isPro || settings.selectedProvider === 'prompt-only') return false;
  return Boolean(settings.providers[settings.selectedProvider]?.apiKey?.trim());
}

export function extractTextSummaryFromSlide(slide: Slide): string {
  const parts: string[] = [];
  for (const el of slide.elements) {
    if (el.type === 'text' && el.text?.trim()) {
      parts.push(el.text.trim());
    } else if (el.type === 'chart' && el.chartData?.title) {
      parts.push(`[Biểu đồ] ${el.chartData.title}`);
    } else if (el.type === 'timeline' && el.timelineData?.title) {
      parts.push(`[Dòng thời gian] ${el.timelineData.title}`);
    } else if (el.type === 'interactive-quiz' && el.quizData?.question) {
      parts.push(`[Quiz] ${el.quizData.question}`);
    } else if (el.type === 'custom-interactive' && el.customInteractive?.title) {
      parts.push(`[Tương tác] ${el.customInteractive.title}`);
    }
  }
  return parts.join('\n').slice(0, 1400);
}

export function buildElementEditPrompt(
  element: SlideElement,
  instruction: string,
  slideTitle: string
): string {
  return [
    `Bạn là biên tập viên thuyết trình chuyên nghiệp. Hãy chỉnh sửa duy nhất nội dung văn bản của phần tử slide dưới đây theo yêu cầu.`,
    `Ngữ cảnh slide: "${slideTitle}"`,
    `Nội dung hiện tại:\n"""\n${(element.text || '').trim()}\n"""`,
    `Yêu cầu chỉnh sửa: ${instruction}`,
    `Quy tắc: Giữ nguyên id phần tử, vị trí và mọi nội dung không liên quan tới yêu cầu. Giữ tiếng Việt tự nhiên, rõ ràng, cùng độ dài tương đương để không phá bố cục. Chỉ trả về đúng văn bản mới sau khi sửa (không giải thích, không bọc dấu ngoặc kép hay markdown code fence).`,
  ].join('\n\n');
}

export async function editElementTextWithBYOK(
  settings: AppSettings,
  element: SlideElement,
  instruction: string,
  slideTitle: string
): Promise<string> {
  if (settings.selectedProvider === 'prompt-only') {
    throw new Error('Đang ở chế độ Chỉ tạo Prompt.');
  }
  const raw = await callBYOKText(
    settings.selectedProvider,
    settings,
    'You are a concise Vietnamese presentation editor. Return ONLY the rewritten plain text for the slide element.',
    buildElementEditPrompt(element, instruction, slideTitle),
    { expectJson: false, maxTokens: 1024, temperature: 0.6 }
  );
  return raw.replace(/^```[\w]*\s*/i, '').replace(/```$/i, '').trim();
}

export interface SlideEditPatch {
  title?: string;
  background?: string;
  notes?: string;
  elementUpdates?: Array<{ id: string; text?: string; color?: string }>;
}

export function buildSlideEditPrompt(
  slide: Slide,
  instruction: string,
  theme: ThemePalette,
  deckTitle: string
): string {
  const editableElements = slide.elements
    .filter((e) => e.type === 'text')
    .map((e) => ({ id: e.id, text: (e.text || '').slice(0, 400), color: e.color || theme.text }));

  return [
    `Bạn là nhà thiết kế slide chuyên nghiệp. Hãy chỉnh sửa slide hiện tại theo yêu cầu và trả về JSON hợp lệ duy nhất.`,
    `Chủ đề bài thuyết trình: "${deckTitle}"`,
    `Tiêu đề slide hiện tại: "${slide.title}"`,
    `Màu nền hiện tại: "${slide.background || theme.bg}"`,
    `Bảng màu theme: bg=${theme.bg}, surface=${theme.surface}, text=${theme.text}, accent=${theme.accent}`,
    `Danh sách phần tử văn bản (giữ đúng id):\n${JSON.stringify(editableElements, null, 2)}`,
    `Yêu cầu chỉnh sửa slide: ${instruction}`,
    `Chỉ trả về JSON đúng cấu trúc (các trường không cần sửa có thể bỏ qua):\n{\n  "title": "tiêu đề slide mới (tuỳ chọn)",\n  "background": "#hex màu nền mới (tuỳ chọn)",\n  "notes": "ghi chú diễn giả (tuỳ chọn)",\n  "elementUpdates": [{ "id": "id phần tử", "text": "văn bản mới", "color": "#hex (tuỳ chọn)" }]\n}`,
    `Quy tắc: giữ nguyên id phần tử và không sửa nội dung không liên quan; văn bản mới không dài hơn nhiều so với bản cũ để không bị cắt khung; trả về JSON hợp lệ duy nhất, không giải thích ngoài JSON.`,
  ].join('\n\n');
}

export function parseSlideEditResponse(raw: string): SlideEditPatch {
  let candidate = raw.trim();
  const fence = candidate.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fence?.[1]) candidate = fence[1].trim();
  else {
    const start = candidate.indexOf('{');
    const end = candidate.lastIndexOf('}');
    if (start !== -1 && end > start) candidate = candidate.slice(start, end + 1);
  }
  const parsed = JSON.parse(candidate) as SlideEditPatch;
  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Phản hồi không phải JSON hợp lệ.');
  }
  return parsed;
}

export async function editSlideWithBYOK(
  settings: AppSettings,
  slide: Slide,
  instruction: string,
  theme: ThemePalette,
  deckTitle: string
): Promise<SlideEditPatch> {
  if (settings.selectedProvider === 'prompt-only') {
    throw new Error('Đang ở chế độ Chỉ tạo Prompt.');
  }
  const raw = await callBYOKText(
    settings.selectedProvider,
    settings,
    'You are an editorial presentation designer. Respond with valid JSON only.',
    buildSlideEditPrompt(slide, instruction, theme, deckTitle),
    { expectJson: true, maxTokens: 2048, temperature: 0.6 }
  );
  return parseSlideEditResponse(raw);
}

// =========================================================================
// Inline "Ask AI" → Structured Slide Operation Arrays (no whole-slide rewrite)
// =========================================================================

export type SlideOpName = 'updateText' | 'restyle' | 'move' | 'resize' | 'insert' | 'delete';

export interface SlideOpRestylePayload {
  color?: string;
  background?: string;
  fontSize?: number;
  fontWeight?: number;
  fontStyle?: 'normal' | 'italic';
  fontFamily?: FontFamilyKey;
  textAlign?: TextAlign;
  lineHeight?: number;
  letterSpacing?: number;
  opacity?: number;
  borderRadius?: number;
  borderColor?: string;
  borderWidth?: number;
  rotation?: number;
  padding?: number;
}

export interface SlideOpMovePayload {
  x?: number;
  y?: number;
  dx?: number;
  dy?: number;
}

export interface SlideOpResizePayload {
  w?: number;
  h?: number;
  x?: number;
  y?: number;
}

export type SlideOp =
  | { op: 'updateText'; targetId: string; payload: { text: string } }
  | { op: 'restyle'; targetId: string; payload: SlideOpRestylePayload }
  | { op: 'move'; targetId: string; payload: SlideOpMovePayload }
  | { op: 'resize'; targetId: string; payload: SlideOpResizePayload }
  | { op: 'insert'; targetId: ''; payload: { element: Partial<SlideElement> } }
  | { op: 'delete'; targetId: string; payload: Record<string, never> };

const OP_NAMES: readonly SlideOpName[] = ['updateText', 'restyle', 'move', 'resize', 'insert', 'delete'];
const FONT_FAMILY_VALUES: readonly FontFamilyKey[] = [
  'Be Vietnam Pro',
  'Lora',
  'Playfair Display',
  'Inter',
  'JetBrains Mono',
];
const ELEMENT_TYPE_VALUES: readonly SlideElement['type'][] = [
  'text',
  'shape',
  'image',
  'chart',
  'timeline',
  'interactive-map',
  'interactive-compare',
  'interactive-quiz',
  'custom-interactive',
];

/** Compact JSON for prompts; huge embedded HTML / data URLs are elided to stay inside context windows. */
function stringifyPromptContext(value: unknown): string {
  return JSON.stringify(
    value,
    (key, val) => {
      if (
        typeof val === 'string' &&
        val.length > 1400 &&
        (key === 'html' || key === 'src' || key === 'beforeImage' || key === 'afterImage')
      ) {
        return `${val.slice(0, 1400)}… [đã rút gọn ${val.length - 1400} ký tự]`;
      }
      return val;
    },
    2
  );
}

export function buildAskAiOpsPrompt(
  instruction: string,
  slide: Slide,
  deck: Deck,
  theme: ThemePalette,
  selectedElement: SlideElement | null
): string {
  const cssVars = [
    ':root {',
    `  --bg: ${slide.background || theme.bg};`,
    `  --surface: ${theme.surface};`,
    `  --surface-alt: ${theme.surfaceAlt};`,
    `  --text: ${theme.text};`,
    `  --text-muted: ${theme.textMuted};`,
    `  --accent: ${theme.accent};`,
    `  --accent-secondary: ${theme.accentSecondary};`,
    `  --accent-text: ${theme.accentText};`,
    `  --border: ${theme.border};`,
    '}',
  ].join('\n');

  const scopeBlock = selectedElement
    ? `Phạm vi thao tác: PHẦN TỬ ĐANG ĐƯỢC CHỌN (id="${selectedElement.id}", loại="${selectedElement.type}").\nJSON phần tử đang chọn:\n${stringifyPromptContext(selectedElement)}`
    : `Phạm vi thao tác: TOÀN BỘ SLIDE HIỆN TẠI (slide "${slide.title}", id="${slide.id}").\nJSON slide hiện tại (đầy đủ các phần tử):\n${stringifyPromptContext(slide)}`;

  const scopeRule = selectedElement
    ? `- Vì đang chọn 1 phần tử: mọi thao tác updateText / restyle / move / resize / delete PHẢI có targetId = "${selectedElement.id}". Chỉ dùng insert nếu thật sự cần thêm phần tử mới.`
    : `- Vì đang sửa toàn slide: targetId của updateText / restyle / move / resize / delete phải là id của một phần tử có thật trong JSON slide ở trên. Có thể dùng nhiều thao tác liên tiếp trên nhiều phần tử.`;

  const exampleTarget = selectedElement ? selectedElement.id : slide.elements[0]?.id || 'id-phan-tu';

  return [
    `Bạn là "Miku AI" — trợ lý chỉnh sửa trực tiếp slide thuyết trình. Hãy thực hiện yêu cầu người dùng bằng MỘT MẢNG CÁC THAO TÁC CÓ CẤU TRÚC (không viết lại toàn bộ slide).`,
    `Chủ đề bài thuyết trình: "${deck.title}"${deck.subtitle ? ` — ${deck.subtitle}` : ''}`,
    `Tiêu đề slide hiện tại: "${slide.title}"`,
    `Khung toạ độ slide: ${STAGE_WIDTH} × ${STAGE_HEIGHT} (gốc trên-trái; x ngang, y dọc, w rộng, h cao).`,
    `Biến CSS theme (dùng đúng mã màu hex khi cần đổi màu):\n${cssVars}`,
    scopeBlock,
    `Yêu cầu chỉnh sửa của người dùng: ${instruction.trim()}`,
    `ĐỊNH DẠNG BẮT BUỘC — chỉ trả về đúng một mảng JSON (không markdown, không giải thích):\n` +
      `[\n` +
      `  { "op": "updateText", "targetId": "${exampleTarget}", "payload": { "text": "Nội dung chữ mới" } },\n` +
      `  { "op": "restyle", "targetId": "${exampleTarget}", "payload": { "color": "#141413", "fontSize": 30, "fontWeight": 600 } },\n` +
      `  { "op": "move", "targetId": "${exampleTarget}", "payload": { "x": 120, "y": 240 } },\n` +
      `  { "op": "resize", "targetId": "${exampleTarget}", "payload": { "w": 560, "h": 120 } },\n` +
      `  { "op": "insert", "targetId": "", "payload": { "element": { "type": "text", "x": 120, "y": 480, "w": 640, "h": 64, "text": "Nhãn mới", "fontSize": 24, "color": "#141413" } } },\n` +
      `  { "op": "delete", "targetId": "${exampleTarget}", "payload": {} }\n` +
      `]`,
    `QUY TẮC BẮT BUỘC:\n` +
      `- Chỉ dùng 6 op: updateText, restyle, move, resize, insert, delete.\n` +
      `- Mỗi phần tử trong mảng có dạng { "op": "...", "targetId": "...", "payload": { ... } }.\n` +
      scopeRule + '\n' +
      `- updateText: payload.text là chuỗi văn bản mới (giữ tiếng Việt tự nhiên, có thể dùng \\n cho xuống dòng hoặc gạch đầu dòng "• ").\n` +
      `- restyle: payload chỉ gồm các khoá hợp lệ như color, background (mã hex hoặc gradient), fontSize, fontWeight, fontStyle, fontFamily, textAlign, lineHeight, letterSpacing, opacity, borderRadius, borderColor, borderWidth, rotation, padding.\n` +
      `- move: payload dùng toạ độ tuyệt đối x, y (hoặc dx, dy tương đối) trong khung ${STAGE_WIDTH}×${STAGE_HEIGHT}; giữ phần tử nằm gọn trong slide.\n` +
      `- resize: payload dùng w, h (và x, y nếu cần) trong khung ${STAGE_WIDTH}×${STAGE_HEIGHT}.\n` +
      `- insert: targetId luôn là ""; payload.element là phần tử mới (type "text" hoặc "shape" hoặc "image", kèm x, y, w, h, text/màu/phông nếu cần). Chỉ chèn khi thật sự cần.\n` +
      `- delete: targetId là id phần tử cần xóa; không xóa toàn bộ nội dung slide.\n` +
      `- Với yêu cầu "VI ↔ EN": nếu nội dung đang là tiếng Việt thì dịch sang tiếng Anh, nếu đang là tiếng Anh thì dịch sang tiếng Việt; giữ bố cục.\n` +
      `- Với "Fix layout": ưu tiên move / resize / restyle để căn chỉnh cân đối, tránh chồng lấn, giữ chữ dễ đọc.\n` +
      `- GIỮ NGUYÊN id phần tử hiện có; không đổi vị trí/kích thước/nội dung của phần tử không liên quan tới yêu cầu.\n` +
      `- Nếu yêu cầu đổi hiệu ứng, restyle chỉ nhận entrance/entranceDelay/entranceDuration/emphasis/exit là ID hợp lệ đã có.\n` +
      `- Trả về ít nhất 1 thao tác hợp lệ và tối đa 10 thao tác. Không trả về toàn bộ slide, không giải thích, không bọc \`\`\`.\n\n` +
      `TỰ KIỂM TRA NGẮN TRƯỚC KHI TRẢ LỜI:\n` +
      `1. Đầu ra là một mảng JSON hợp lệ, mọi thao tác đúng 6 op đã cho, đúng targetId có thật.\n` +
      `2. Văn bản mới không bị cắt khung khi đặt vào w×h hiện tại (ước lượng 1 dòng 28–32px ≈ 45–55 ký tự).\n` +
      `3. Không dùng ID animation lạ, không chứa URL ngoài (http/https) hay CSS không an toàn.\n` +
      `4. Không sửa các phần tử ngoài phạm vi yêu cầu.`,
  ].join('\n\n');
}

function clampNumber(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function numberIn(value: unknown, min: number, max: number): number | undefined {
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) return undefined;
    return clampNumber(value, min, max);
  }
  if (typeof value === 'string' && value.trim() !== '') {
    const n = Number(value);
    if (!Number.isFinite(n)) return undefined;
    return clampNumber(n, min, max);
  }
  return undefined;
}

function finiteNumber(value: unknown, min: number, max: number): number | undefined {
  const n = typeof value === 'string' && value.trim() !== '' ? Number(value) : value;
  if (typeof n !== 'number' || !Number.isFinite(n)) return undefined;
  return clampNumber(n, min, max);
}

function sanitizeColor(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  const s = value.trim();
  if (!s || s.length > 96) return undefined;
  if (/^#[0-9a-f]{3,8}$/i.test(s)) return s;
  if (/^(rgb|hsl)a?\(\s*[\d.]+%?\s*(?:,\s*[\d.]+%?\s*){2,3}\)$/i.test(s)) return s;
  if (/^[a-z]{3,20}$/i.test(s)) return s;
  return undefined;
}

function sanitizeBackground(value: unknown): string | undefined {
  const color = sanitizeColor(value);
  if (color) return color;
  if (typeof value !== 'string') return undefined;
  const s = value.trim();
  if (!s || s.length > 260) return undefined;
  if (/url\s*\(|expression\s*\(|javascript:|[;{}<>]/i.test(s)) return undefined;
  if (/^(repeating-)?(linear|radial|conic)-gradient\([\w\s#%.,()/\-]+\)$/i.test(s)) return s;
  return undefined;
}

function sanitizeRestylePayload(raw: unknown): SlideOpRestylePayload | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  const payload: SlideOpRestylePayload = {};

  const color = sanitizeColor(r.color);
  if (color) payload.color = color;
  const background = sanitizeBackground(r.background);
  if (background) payload.background = background;

  const fontSize = numberIn(r.fontSize, 8, 180);
  if (fontSize !== undefined) payload.fontSize = fontSize;
  const fontWeight = numberIn(r.fontWeight, 100, 900);
  if (fontWeight !== undefined) payload.fontWeight = Math.round(fontWeight / 100) * 100;
  if (r.fontStyle === 'normal' || r.fontStyle === 'italic') payload.fontStyle = r.fontStyle;
  if (typeof r.fontFamily === 'string' && (FONT_FAMILY_VALUES as readonly string[]).includes(r.fontFamily)) {
    payload.fontFamily = r.fontFamily as FontFamilyKey;
  }
  if (r.textAlign === 'left' || r.textAlign === 'center' || r.textAlign === 'right') {
    payload.textAlign = r.textAlign;
  }
  const lineHeight = numberIn(r.lineHeight, 0.8, 2.5);
  if (lineHeight !== undefined) payload.lineHeight = lineHeight;
  const letterSpacing = finiteNumber(r.letterSpacing, -5, 20);
  if (letterSpacing !== undefined) payload.letterSpacing = letterSpacing;
  const opacity = numberIn(r.opacity, 0.05, 1);
  if (opacity !== undefined) payload.opacity = opacity;
  const borderRadius = numberIn(r.borderRadius, 0, 999);
  if (borderRadius !== undefined) payload.borderRadius = borderRadius;
  const borderColor = sanitizeColor(r.borderColor);
  if (borderColor) payload.borderColor = borderColor;
  const borderWidth = numberIn(r.borderWidth, 0, 24);
  if (borderWidth !== undefined) payload.borderWidth = borderWidth;
  const rotation = finiteNumber(r.rotation, -45, 45);
  if (rotation !== undefined) payload.rotation = rotation;
  const padding = numberIn(r.padding, 0, 120);
  if (padding !== undefined) payload.padding = padding;

  return Object.keys(payload).length > 0 ? payload : null;
}

function sanitizeMovePayload(raw: unknown): SlideOpMovePayload | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  const payload: SlideOpMovePayload = {};
  const x = finiteNumber(r.x, -2000, 3000);
  if (x !== undefined) payload.x = x;
  const y = finiteNumber(r.y, -2000, 3000);
  if (y !== undefined) payload.y = y;
  const dx = finiteNumber(r.dx, -3000, 3000);
  if (dx !== undefined) payload.dx = dx;
  const dy = finiteNumber(r.dy, -3000, 3000);
  if (dy !== undefined) payload.dy = dy;
  return Object.keys(payload).length > 0 ? payload : null;
}

function sanitizeResizePayload(raw: unknown): SlideOpResizePayload | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  const payload: SlideOpResizePayload = {};
  const w = numberIn(r.w, 24, STAGE_WIDTH);
  if (w !== undefined) payload.w = w;
  const h = numberIn(r.h, 20, STAGE_HEIGHT);
  if (h !== undefined) payload.h = h;
  const x = numberIn(r.x, 0, STAGE_WIDTH);
  if (x !== undefined) payload.x = x;
  const y = numberIn(r.y, 0, STAGE_HEIGHT);
  if (y !== undefined) payload.y = y;
  return Object.keys(payload).length > 0 ? payload : null;
}

function isPlainJsonObject(value: unknown, maxLength = 60000): boolean {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  try {
    return JSON.stringify(value).length <= maxLength;
  } catch {
    return false;
  }
}

function sanitizeInsertElement(raw: unknown): Partial<SlideElement> {
  const src = raw && typeof raw === 'object' && !Array.isArray(raw) ? (raw as Record<string, unknown>) : {};
  const type = (ELEMENT_TYPE_VALUES as readonly string[]).includes(String(src.type))
    ? (src.type as SlideElement['type'])
    : 'text';
  const out: Partial<SlideElement> = { type };

  const x = numberIn(src.x, 0, STAGE_WIDTH);
  if (x !== undefined) out.x = x;
  const y = numberIn(src.y, 0, STAGE_HEIGHT);
  if (y !== undefined) out.y = y;
  const w = numberIn(src.w, 24, STAGE_WIDTH);
  if (w !== undefined) out.w = w;
  const h = numberIn(src.h, 20, STAGE_HEIGHT);
  if (h !== undefined) out.h = h;

  if (typeof src.text === 'string') out.text = src.text.slice(0, 4000);
  if (typeof src.fontFamily === 'string' && (FONT_FAMILY_VALUES as readonly string[]).includes(src.fontFamily)) {
    out.fontFamily = src.fontFamily as FontFamilyKey;
  }
  const fontSize = numberIn(src.fontSize, 8, 180);
  if (fontSize !== undefined) out.fontSize = fontSize;
  const fontWeight = numberIn(src.fontWeight, 100, 900);
  if (fontWeight !== undefined) out.fontWeight = Math.round(fontWeight / 100) * 100;
  if (src.fontStyle === 'normal' || src.fontStyle === 'italic') out.fontStyle = src.fontStyle;
  const color = sanitizeColor(src.color);
  if (color) out.color = color;
  if (src.textAlign === 'left' || src.textAlign === 'center' || src.textAlign === 'right') {
    out.textAlign = src.textAlign;
  }
  const lineHeight = numberIn(src.lineHeight, 0.8, 2.5);
  if (lineHeight !== undefined) out.lineHeight = lineHeight;
  const letterSpacing = finiteNumber(src.letterSpacing, -5, 20);
  if (letterSpacing !== undefined) out.letterSpacing = letterSpacing;
  const background = sanitizeBackground(src.background);
  if (background) out.background = background;
  const borderColor = sanitizeColor(src.borderColor);
  if (borderColor) out.borderColor = borderColor;
  const borderWidth = numberIn(src.borderWidth, 0, 24);
  if (borderWidth !== undefined) out.borderWidth = borderWidth;
  const borderRadius = numberIn(src.borderRadius, 0, 999);
  if (borderRadius !== undefined) out.borderRadius = borderRadius;
  const opacity = numberIn(src.opacity, 0.05, 1);
  if (opacity !== undefined) out.opacity = opacity;
  const rotation = finiteNumber(src.rotation, -45, 45);
  if (rotation !== undefined) out.rotation = rotation;
  const padding = numberIn(src.padding, 0, 120);
  if (padding !== undefined) out.padding = padding;
  if (src.shapeKind === 'rect' || src.shapeKind === 'pill' || src.shapeKind === 'circle' || src.shapeKind === 'line') {
    out.shapeKind = src.shapeKind;
  }
  if (typeof src.src === 'string' && src.src.length <= 200000) out.src = src.src;
  if (typeof src.imageQuery === 'string') out.imageQuery = src.imageQuery.trim().slice(0, 120) || undefined;
  if (typeof src.alt === 'string') out.alt = src.alt.slice(0, 300);
  if (src.objectFit === 'cover' || src.objectFit === 'contain') out.objectFit = src.objectFit;

  if (isPlainJsonObject(src.chartData)) out.chartData = src.chartData as SlideElement['chartData'];
  if (isPlainJsonObject(src.timelineData)) out.timelineData = src.timelineData as SlideElement['timelineData'];
  if (isPlainJsonObject(src.mapData)) out.mapData = src.mapData as SlideElement['mapData'];
  if (isPlainJsonObject(src.compareData)) out.compareData = src.compareData as SlideElement['compareData'];
  if (isPlainJsonObject(src.quizData)) out.quizData = src.quizData as SlideElement['quizData'];
  if (isPlainJsonObject(src.customInteractive)) {
    out.customInteractive = src.customInteractive as SlideElement['customInteractive'];
  }

  return out;
}

function sanitizeSlideOp(raw: unknown): SlideOp | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  const op = typeof r.op === 'string' ? (r.op.trim() as SlideOpName) : ('' as SlideOpName);
  if (!OP_NAMES.includes(op)) return null;
  const targetId = typeof r.targetId === 'string' ? r.targetId.trim() : '';
  const payload = r.payload;

  if (op === 'insert') {
    const payloadObj = payload && typeof payload === 'object' ? (payload as Record<string, unknown>) : {};
    const rawElement = payloadObj.element ?? payload;
    return {
      op: 'insert',
      targetId: '',
      payload: { element: sanitizeInsertElement(rawElement) },
    };
  }

  if (!targetId) return null;

  if (op === 'updateText') {
    if (!payload || typeof payload !== 'object') return null;
    const text = (payload as Record<string, unknown>).text;
    if (typeof text !== 'string') return null;
    return { op: 'updateText', targetId, payload: { text: text.slice(0, 8000) } };
  }
  if (op === 'restyle') {
    const p = sanitizeRestylePayload(payload);
    return p ? { op: 'restyle', targetId, payload: p } : null;
  }
  if (op === 'move') {
    const p = sanitizeMovePayload(payload);
    return p ? { op: 'move', targetId, payload: p } : null;
  }
  if (op === 'resize') {
    const p = sanitizeResizePayload(payload);
    return p ? { op: 'resize', targetId, payload: p } : null;
  }
  return { op: 'delete', targetId, payload: {} };
}

/** Parses & validates the AI's operation array (`[{ op, targetId, payload }]`). */
export function parseSlideOpsResponse(raw: string): SlideOp[] {
  const text = raw.trim();
  const fence = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidates: string[] = [];
  if (fence?.[1]) candidates.push(fence[1].trim());
  const arrStart = text.indexOf('[');
  const arrEnd = text.lastIndexOf(']');
  if (arrStart !== -1 && arrEnd > arrStart) candidates.push(text.slice(arrStart, arrEnd + 1));
  const objStart = text.indexOf('{');
  const objEnd = text.lastIndexOf('}');
  if (objStart !== -1 && objEnd > objStart) candidates.push(text.slice(objStart, objEnd + 1));
  candidates.push(text);

  let parsed: unknown = undefined;
  for (const candidate of candidates) {
    try {
      parsed = JSON.parse(candidate);
      break;
    } catch {
      // try the next candidate
    }
  }
  if (parsed === undefined) {
    throw new Error('AI không trả về mảng JSON thao tác hợp lệ. Hãy thử lại.');
  }

  let list: unknown[] | null = null;
  if (Array.isArray(parsed)) list = parsed;
  else if (parsed && typeof parsed === 'object') {
    const obj = parsed as Record<string, unknown>;
    if (Array.isArray(obj.ops)) list = obj.ops;
    else if (Array.isArray(obj.operations)) list = obj.operations;
    else if (typeof obj.op === 'string') list = [obj];
  }
  if (!list) {
    throw new Error('AI phải trả về mảng thao tác [{ op, targetId, payload }].');
  }

  const ops = list
    .map(sanitizeSlideOp)
    .filter((o): o is SlideOp => Boolean(o))
    .slice(0, 12);
  if (ops.length === 0) {
    throw new Error('AI không trả về thao tác hợp lệ nào (updateText / restyle / move / resize / insert / delete).');
  }
  return ops;
}

export async function generateSlideOpsWithBYOK(
  settings: AppSettings,
  instruction: string,
  slide: Slide,
  deck: Deck,
  theme: ThemePalette,
  selectedElement: SlideElement | null
): Promise<SlideOp[]> {
  if (settings.selectedProvider === 'prompt-only') {
    throw new Error('Đang ở chế độ Chỉ tạo Prompt.');
  }
  const raw = await callBYOKText(
    settings.selectedProvider,
    settings,
    'You are Miku AI, a precise slide-editing agent. Respond ONLY with a valid JSON array of structured edit operations (updateText, restyle, move, resize, insert, delete). Never rewrite the whole slide. No markdown fences, no commentary.',
    buildAskAiOpsPrompt(instruction, slide, deck, theme, selectedElement),
    { expectJson: true, maxTokens: 1800, temperature: 0.35 }
  );
  return parseSlideOpsResponse(raw);
}

export function buildInteractiveBlockPrompt(
  userRequest: string,
  slide: Slide,
  deck: Deck,
  theme: ThemePalette
): string {
  const slideText = extractTextSummaryFromSlide(slide) || '(Slide chưa có nội dung văn bản)';
  return [
    `Hãy tạo một khối tương tác HTML + CSS + JavaScript hoàn toàn tự chứa (self-contained) để nhúng trực tiếp vào 1 ô trên slide thuyết trình.`,
    `Yêu cầu của người dùng: ${userRequest}`,
    `Ngữ cảnh bài thuyết trình: "${deck.title}"${deck.subtitle ? ` — ${deck.subtitle}` : ''}`,
    `Tiêu đề slide hiện tại: "${slide.title}"`,
    `Nội dung slide hiện tại:\n"""\n${slideText}\n"""`,
    `Biến CSS theme đang dùng (bắt buộc dùng var(...) để đồng bộ sáng/tối):\n` +
      `--bg: ${slide.background || theme.bg};\n` +
      `--surface: ${theme.surface};\n` +
      `--surface-alt: ${theme.surfaceAlt};\n` +
      `--text: ${theme.text};\n` +
      `--text-muted: ${theme.textMuted};\n` +
      `--accent: ${theme.accent};\n` +
      `--accent-text: ${theme.accentText};\n` +
      `--border: ${theme.border};`,
    `Yêu cầu kỹ thuật BẮT BUỘC:\n` +
      `- Chỉ trả về đúng MỘT đoạn mã tự chứa: <style>...</style> + HTML + <script>...</script>. KHÔNG giải thích, không bọc chữ nào ngoài snippet.\n` +
      `- TUYỆT ĐỐI không dùng thư viện ngoài, không CDN, không font từ mạng, không fetch/XHR/WebSocket/import. Hình ảnh/icon chỉ dùng SVG inline hoặc emoji.\n` +
      `- Khung hiển thị: html, body { margin:0; padding:0; } mọi phần tử dùng box-sizing: border-box; khung gốc width:100%; height:100%; overflow:hidden (hoặc overflow:auto nếu bảng dài) — không tràn viền, không tạo thanh cuộn ngang.\n` +
      `- Chữ tối thiểu 16px, tương phản cao (>= 4.5:1) trên nền; mọi màu lấy từ biến theme var(--...) ở trên (kể cả các trạng thái hover/active/đúng/sai).\n` +
      `- Không dùng position:fixed, không dùng alert()/prompt(), không tự mở link ra ngoài.\n` +
      `- Toàn bộ chữ hiển thị bằng tiếng Việt có dấu, bám sát nội dung slide ở trên.` + `\n` +
      `- Tự kiểm tra trước khi trả lời: (1) không có URL http(s) nào trong code, (2) mọi nút đều có phản hồi khi bấm, (3) nội dung vừa khung 100% mà không bị cắt.`,
  ].join('\n\n');
}

export function extractHtmlSnippetFromRawText(raw: string): string {
  let text = raw.trim();
  const fence = text.match(/```(?:html|htm)?\s*([\s\S]*?)```/i);
  if (fence?.[1]) text = fence[1].trim();
  if (!text) throw new Error('Không tìm thấy mã HTML hợp lệ trong phản hồi.');
  return text;
}

export async function generateInteractiveBlockWithBYOK(
  settings: AppSettings,
  userRequest: string,
  slide: Slide,
  deck: Deck,
  theme: ThemePalette
): Promise<string> {
  if (settings.selectedProvider === 'prompt-only') {
    throw new Error('Đang ở chế độ Chỉ tạo Prompt.');
  }
  const raw = await callBYOKText(
    settings.selectedProvider,
    settings,
    'You are an expert front-end UI engineer building self-contained interactive educational widgets for presentation slides. Return ONLY a self-contained HTML + CSS + JS snippet with zero external dependencies.',
    buildInteractiveBlockPrompt(userRequest, slide, deck, theme),
    { expectJson: false, maxTokens: 4096, temperature: 0.5 }
  );
  return extractHtmlSnippetFromRawText(raw);
}

/** Wraps a user/AI HTML snippet into a sandboxed iframe srcdoc with theme CSS variables. */
export function wrapCustomInteractiveSrcdoc(snippet: string, theme: ThemePalette, slideBg?: string): string {
  const isFullDoc = /<!doctype\s+html/i.test(snippet) || /<html[\s>]/i.test(snippet);
  const bg = slideBg || theme.bg;
  const varsCss = `:root{--bg:${bg};--surface:${theme.surface};--surface-alt:${theme.surfaceAlt};--text:${theme.text};--text-muted:${theme.textMuted};--accent:${theme.accent};--accent-text:${theme.accentText};--border:${theme.border};}*,*::before,*::after{box-sizing:border-box;}html,body{margin:0;padding:0;width:100%;height:100%;background:transparent;color:var(--text);font-family:"Be Vietnam Pro",system-ui,-apple-system,sans-serif;overflow:auto;}`;

  if (isFullDoc) {
    if (/<head[\s>]/i.test(snippet)) {
      return snippet.replace(/<head[^>]*>/i, (m) => `${m}<style>${varsCss}</style>`);
    }
    return `<style>${varsCss}</style>${snippet}`;
  }

  return `<!DOCTYPE html><html lang="vi"><head><meta charset="utf-8" /><meta name="viewport" content="width=device-width,initial-scale=1" /><style>${varsCss}</style></head><body>${snippet}</body></html>`;
}
