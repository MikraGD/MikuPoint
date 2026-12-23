import { AIProvider, AppSettings, Deck, PromptRequest, Slide, SlideElement } from '../types/deck';
import { buildHighCraftPrompt } from '../data/promptTemplates';
import { getTheme } from '../data/themes';

export function uid(prefix = 'el'): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 8)}-${Date.now().toString(36).slice(-3)}`;
}

/**
 * Extracts and validates a Deck JSON payload from raw AI responses
 * (handles raw JSON, ```json fences, or embedded JSON inside HTML/text).
 */
export function extractDeckFromRawText(raw: string, fallbackThemeId: Deck['themeId'] = 'obsidian-editorial'): Deck {
  let candidate = raw.trim();

  // Extract from markdown code fence if present
  const fenceMatch = candidate.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenceMatch && fenceMatch[1]) {
    candidate = fenceMatch[1].trim();
  } else {
    // Try extracting embedded script tag JSON from HTML
    const scriptMatch = candidate.match(/<script[^>]*id=["']mikupoint-deck["'][^>]*>([\s\S]*?)<\/script>/i);
    if (scriptMatch && scriptMatch[1]) {
      candidate = scriptMatch[1].trim();
    } else {
      // Fallback: slice from first { to last }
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
          src: el.src,
          alt: el.alt,
          objectFit: el.objectFit || 'cover',
          mapData: el.mapData,
          compareData: el.compareData,
          quizData: el.quizData,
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

export async function generateDeckWithBYOK(
  provider: Exclude<AIProvider, 'prompt-only'>,
  settings: AppSettings,
  request: PromptRequest
): Promise<Deck> {
  const cfg = settings.providers[provider];
  if (!cfg.apiKey?.trim()) {
    throw new Error('Bạn chưa nhập API Key cho nhà cung cấp này. Mở Settings để thêm key (chỉ lưu trong trình duyệt).');
  }

  const prompt = buildHighCraftPrompt(request);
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
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.7,
          responseMimeType: 'application/json',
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
        max_tokens: 4096,
        messages: [{ role: 'user', content: prompt }],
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
        temperature: 0.7,
        messages: [
          {
            role: 'system',
            content: 'You are an expert editorial slide designer. Respond with valid JSON only.',
          },
          { role: 'user', content: prompt },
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

  return extractDeckFromRawText(text, request.themeId);
}
