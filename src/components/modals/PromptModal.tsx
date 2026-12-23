import { useState } from 'react';
import { Check, Copy, Sparkles, ArrowRight, X, AlertCircle } from 'lucide-react';
import { extractDeckFromRawText } from '../../services/aiClient';
import { Deck, ThemeId } from '../../types/deck';

interface PromptModalProps {
  open: boolean;
  onClose: () => void;
  craftedPrompt: string;
  themeId: ThemeId;
  onImportDeck: (deck: Deck) => void;
}

export function PromptModal({ open, onClose, craftedPrompt, themeId, onImportDeck }: PromptModalProps) {
  const [copied, setCopied] = useState(false);
  const [pasted, setPasted] = useState('');
  const [error, setError] = useState('');

  if (!open) return null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(craftedPrompt);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = craftedPrompt;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleImport = () => {
    setError('');
    try {
      const deck = extractDeckFromRawText(pasted, themeId);
      onImportDeck(deck);
      setPasted('');
      onClose();
    } catch (e) {
      setError((e as Error).message);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="animate-ui-pop-in flex max-h-[90vh] w-full max-w-[740px] flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#1c1c1a] shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-white/10 px-6 py-4">
          <div>
            <div className="flex items-center gap-2 text-[#d97757]">
              <Sparkles className="h-4 w-4" />
              <span className="text-[12px] font-semibold uppercase tracking-wider">Prompt-Only Mode (Miễn phí)</span>
            </div>
            <h2 className="mt-1 text-[18px] font-semibold text-[#f3f1ec]">
              Sao chép prompt chuẩn biên tập → dán lại JSON
            </h2>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#8a857d] transition hover:bg-white/5 hover:text-[#f3f1ec]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
          {/* Step 1 */}
          <div>
            <div className="mb-2 flex items-center justify-between">
              <span className="text-[12.5px] font-medium text-[#d7d3cb]">
                Bước 1 · Copy prompt này vào ChatGPT, Claude hoặc Gemini
              </span>
              <button
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#f3f1ec] px-3 py-1.5 text-[12px] font-semibold text-[#141413] transition hover:bg-white"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                <span>{copied ? 'Đã copy!' : 'Copy Prompt'}</span>
              </button>
            </div>
            <pre className="max-h-[200px] overflow-y-auto whitespace-pre-wrap rounded-xl border border-white/10 bg-[#121211] p-4 font-mono text-[11.5px] leading-relaxed text-[#c9c4bc]">
              {craftedPrompt}
            </pre>
          </div>

          {/* Step 2 */}
          <div>
            <div className="mb-2 text-[12.5px] font-medium text-[#d7d3cb]">
              Bước 2 · Dán kết quả JSON (hoặc cả khối HTML / markdown) từ AI vào đây
            </div>
            <textarea
              value={pasted}
              onChange={(e) => {
                setPasted(e.target.value);
                if (error) setError('');
              }}
              placeholder='Dán ```json { "title": "...", "slides": [...] } ``` vào đây...'
              className="h-[150px] w-full resize-none rounded-xl border border-white/10 bg-[#121211] p-3.5 font-mono text-[12px] text-[#f3f1ec] placeholder:text-[#5c5852] focus:border-[#d97757]/60 focus:outline-none"
            />
            {error && (
              <div className="mt-2 flex items-start gap-2 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-[12px] text-rose-300">
                <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <span>{error}</span>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-white/10 bg-[#161614] px-6 py-4">
          <span className="text-[12px] text-[#7f7a72]">
            Tự động giữ tiếng Việt có dấu, speaker notes & Morph ID
          </span>
          <button
            onClick={handleImport}
            disabled={!pasted.trim()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#d97757] px-4 py-2 text-[13px] font-semibold text-[#141413] transition hover:bg-[#e38768] disabled:cursor-not-allowed disabled:opacity-40"
          >
            <span>Mở trong Editor</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
