import { useEffect, useState } from 'react';
import { Check, ClipboardCopy, Loader2, Sparkles, X } from 'lucide-react';
import { AppSettings, Deck, Slide, ThemePalette } from '../../types/deck';
import {
  buildInteractiveBlockPrompt,
  canUseDirectBYOK,
  extractHtmlSnippetFromRawText,
  generateInteractiveBlockWithBYOK,
} from '../../services/aiClient';

interface CustomInteractiveModalProps {
  open: boolean;
  deck: Deck;
  slide: Slide;
  theme: ThemePalette;
  settings: AppSettings;
  mode: 'create' | 'regenerate';
  initialPrompt?: string;
  initialTitle?: string;
  onClose: () => void;
  onApply: (payload: { title: string; prompt: string; html: string }) => void;
  onOpenApiKey: () => void;
  onToast: (text: string, kind?: 'success' | 'error' | 'info') => void;
}

const QUICK_CHIPS = [
  {
    label: 'Thẻ lật (Flip cards)',
    prompt:
      'Tạo 3 thẻ lật (flip cards) trình bày các ý chính của slide này. Mặt trước là tiêu đề ngắn gọn, mặt sau là giải thích chi tiết. Nhấn vào từng thẻ để lật mượt 3D.',
  },
  {
    label: 'Kéo thả ghép đôi',
    prompt:
      'Tạo trò chơi kéo thả ghép đôi (hoặc nhấn chọn cặp) gồm 4 cặp khái niệm – giải thích dựa trên nội dung slide này, có chấm điểm đúng/sai và nút làm lại.',
  },
  {
    label: 'Thanh trượt so sánh',
    prompt:
      'Tạo thanh trượt so sánh tương tác (range slider) cho 2 trạng thái/góc nhìn chính từ nội dung slide này, hiển thị sự thay đổi trực quan theo vị trí thanh trượt.',
  },
];

export function CustomInteractiveModal({
  open,
  deck,
  slide,
  theme,
  settings,
  mode,
  initialPrompt = '',
  initialTitle = '',
  onClose,
  onApply,
  onOpenApiKey,
  onToast,
}: CustomInteractiveModalProps) {
  const [prompt, setPrompt] = useState(initialPrompt);
  const [title, setTitle] = useState(initialTitle);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [manualHtml, setManualHtml] = useState('');
  const [showManual, setShowManual] = useState(false);

  const hasDirectAI = canUseDirectBYOK(settings);

  useEffect(() => {
    if (!open) return;
    setPrompt(initialPrompt);
    setTitle(initialTitle);
    setError(null);
    setCopied(false);
    setManualHtml('');
    setShowManual(!hasDirectAI);
  }, [open, initialPrompt, initialTitle, hasDirectAI]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !loading) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, loading, onClose]);

  if (!open) return null;

  const builtPrompt = buildInteractiveBlockPrompt(
    prompt.trim() || 'Tạo một khối tương tác minh họa sinh động cho nội dung slide này.',
    slide,
    deck,
    theme
  );

  const handleCopyPrompt = async () => {
    try {
      await navigator.clipboard.writeText(builtPrompt);
      setCopied(true);
      onToast('Đã sao chép Prompt có sẵn ngữ cảnh slide & màu theme!', 'success');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      onToast('Không thể sao chép tự động — hãy chọn và copy thủ công.', 'error');
    }
  };

  const handleGenerate = async () => {
    const clean = prompt.trim();
    if (!clean) {
      setError('Hãy mô tả phần tương tác bạn muốn tạo hoặc chọn 1 gợi ý nhanh.');
      return;
    }
    if (!hasDirectAI) {
      setShowManual(true);
      await handleCopyPrompt();
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const html = await generateInteractiveBlockWithBYOK(settings, clean, slide, deck, theme);
      onApply({
        title: title.trim() || clean.slice(0, 40),
        prompt: clean,
        html,
      });
      onClose();
    } catch (err) {
      setError((err as Error).message || 'Không tạo được khối tương tác.');
    } finally {
      setLoading(false);
    }
  };

  const handleApplyManual = () => {
    try {
      const html = extractHtmlSnippetFromRawText(manualHtml);
      onApply({
        title: title.trim() || prompt.trim().slice(0, 40) || 'Tương tác AI',
        prompt: prompt.trim(),
        html,
      });
      onClose();
    } catch (err) {
      setError((err as Error).message);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[110] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      onClick={() => !loading && onClose()}
    >
      <div
        className="animate-ui-pop-in flex max-h-[90vh] w-full max-w-[600px] flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#1c1b19] text-[#f3f1ec] shadow-[0_30px_90px_rgba(0,0,0,0.65)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-white/10 px-5 py-4">
          <div>
            <div className="flex items-center gap-1.5 text-[#d97757]">
              <Sparkles className="h-4 w-4" />
              <span className="text-[11px] font-semibold uppercase tracking-wider">
                {mode === 'regenerate' ? 'Tạo lại khối tương tác' : 'Tương tác AI'}
              </span>
            </div>
            <h2 className="mt-1 text-[18px] font-semibold tracking-tight">
              {mode === 'regenerate'
                ? 'Cập nhật khối tương tác bằng AI'
                : 'Tạo khối tương tác tự chứa cho slide'}
            </h2>
            <p className="mt-1 text-[12px] text-[#a6a197]">
              Tự động đính kèm tiêu đề, nội dung slide, chủ đề deck và biến màu theme vào prompt.
              Kết quả chạy cô lập trong iframe an toàn.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="rounded-lg p-1.5 text-[#8a857d] transition hover:bg-white/5 hover:text-[#f3f1ec]"
            aria-label="Đóng"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          {/* Quick-fill chips */}
          <div>
            <div className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[#8a857d]">
              Gợi ý nhanh
            </div>
            <div className="flex flex-wrap gap-2">
              {QUICK_CHIPS.map((chip) => {
                const active = prompt === chip.prompt;
                return (
                  <button
                    key={chip.label}
                    type="button"
                    onClick={() => {
                      setPrompt(chip.prompt);
                      if (!title.trim()) setTitle(chip.label);
                      setError(null);
                    }}
                    className={`rounded-full border px-3 py-1.5 text-[12px] font-medium transition ${
                      active
                        ? 'border-[#d97757] bg-[#d97757]/20 text-[#f4c2ad]'
                        : 'border-white/10 bg-white/[0.04] text-[#d6d2c9] hover:border-[#d97757]/50 hover:bg-[#d97757]/10'
                    }`}
                  >
                    {chip.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Prompt textarea */}
          <div>
            <label className="mb-1.5 block text-[12px] font-medium text-[#d6d2c9]">
              Bạn muốn tạo phần tương tác gì?
            </label>
            <textarea
              rows={3}
              value={prompt}
              onChange={(e) => {
                setPrompt(e.target.value);
                setError(null);
              }}
              placeholder="Ví dụ: Tạo 3 thẻ lật so sánh đặc điểm khí hậu nóng ẩm, mùa mưa và mùa khô..."
              className="w-full resize-none rounded-xl border border-white/10 bg-[#141312] p-3 text-[13px] leading-relaxed text-[#f3f1ec] placeholder:text-[#6f6b64] focus:border-[#d97757]/60 focus:outline-none"
            />
          </div>

          {/* Context strip */}
          <div className="flex flex-wrap items-center gap-2 rounded-xl border border-white/10 bg-[#141312] px-3 py-2 text-[11px] text-[#a6a197]">
            <span className="font-semibold text-[#d6d2c9]">Ngữ cảnh tự động:</span>
            <span className="truncate max-w-[180px]">Slide “{slide.title}”</span>
            <span>·</span>
            <span className="flex items-center gap-1">
              Theme
              <span
                className="inline-block h-2.5 w-2.5 rounded-full border border-white/20"
                style={{ backgroundColor: slide.background || theme.bg }}
                title={`bg: ${slide.background || theme.bg}`}
              />
              <span
                className="inline-block h-2.5 w-2.5 rounded-full border border-white/20"
                style={{ backgroundColor: theme.accent }}
                title={`accent: ${theme.accent}`}
              />
            </span>
          </div>

          {/* Optional Manual / Prompt-Only flow */}
          {(showManual || !hasDirectAI) && (
            <div className="space-y-2.5 rounded-xl border border-[#d97757]/25 bg-[#d97757]/[0.06] p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11.5px]">
                <span className="text-[#f0c5b1]">
                  {hasDirectAI
                    ? 'Chế độ dán mã HTML thủ công:'
                    : 'Chưa bật BYOK API Key — bạn có thể sao chép Prompt & dán mã HTML từ ChatGPT / Claude.'}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCopyPrompt}
                    className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/5 px-2.5 py-1 text-[11px] font-medium text-[#f3f1ec] transition hover:bg-white/10"
                  >
                    {copied ? <Check className="h-3 w-3 text-emerald-400" /> : <ClipboardCopy className="h-3 w-3" />}
                    {copied ? 'Đã copy' : 'Copy Prompt'}
                  </button>
                  {!hasDirectAI && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenApiKey();
                      }}
                      className="text-[11px] font-semibold text-[#d97757] hover:underline"
                    >
                      Cài API Key
                    </button>
                  )}
                </div>
              </div>
              <textarea
                rows={4}
                value={manualHtml}
                onChange={(e) => setManualHtml(e.target.value)}
                placeholder="Dán đoạn HTML + CSS + JS (từ phản hồi AI) vào đây..."
                className="w-full resize-none rounded-lg border border-white/10 bg-[#141312] p-2.5 font-mono text-[11.5px] text-[#e5e1d8] placeholder:text-[#6f6b64] focus:border-[#d97757]/60 focus:outline-none"
              />
            </div>
          )}

          {error && (
            <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-[12px] text-rose-200">
              {error}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 bg-[#161514] px-5 py-3">
          {hasDirectAI ? (
            <button
              type="button"
              onClick={() => setShowManual((v) => !v)}
              className="text-[11.5px] text-[#a6a197] hover:text-[#f3f1ec]"
            >
              {showManual ? 'Ẩn ô dán HTML' : 'Dùng Prompt-Only / dán HTML'}
            </button>
          ) : (
            <span className="text-[11px] text-[#8a857d]">
              Chạy trong iframe <code className="font-mono">sandbox="allow-scripts"</code>
            </span>
          )}

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="rounded-lg border border-white/15 px-3.5 py-1.5 text-[12px] font-medium text-[#d6d2c9] transition hover:bg-white/10"
            >
              Hủy
            </button>
            {showManual && manualHtml.trim() ? (
              <button
                type="button"
                onClick={handleApplyManual}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#d97757] px-4 py-1.5 text-[12.5px] font-semibold text-white transition hover:bg-[#c8664a]"
              >
                <Sparkles className="h-3.5 w-3.5" />
                Chèn mã HTML
              </button>
            ) : (
              <button
                type="button"
                onClick={handleGenerate}
                disabled={loading}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#d97757] px-4 py-1.5 text-[12.5px] font-semibold text-white transition hover:bg-[#c8664a] disabled:opacity-60"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Đang tạo...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-3.5 w-3.5" />
                    {hasDirectAI
                      ? mode === 'regenerate'
                        ? 'Tạo lại bằng AI'
                        : 'Tạo khối tương tác'
                      : 'Copy Prompt AI'}
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
