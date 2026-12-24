import { useRef, useState } from 'react';
import { Upload, X, AlertCircle, FileJson } from 'lucide-react';
import { extractDeckFromRawText } from '../../services/aiClient';
import { Deck } from '../../types/deck';

interface ImportModalProps {
  open: boolean;
  onClose: () => void;
  onImportDeck: (deck: Deck) => void;
}

export function ImportModal({ open, onClose, onImportDeck }: ImportModalProps) {
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  if (!open) return null;

  const handleFile = async (file: File) => {
    setError('');
    try {
      const content = await file.text();
      const deck = extractDeckFromRawText(content);
      onImportDeck(deck);
      setText('');
      onClose();
    } catch (e) {
      setError((e as Error).message);
    }
  };

  const handlePasteImport = () => {
    setError('');
    try {
      const deck = extractDeckFromRawText(text);
      onImportDeck(deck);
      setText('');
      onClose();
    } catch (e) {
      setError((e as Error).message);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="animate-ui-pop-in w-full max-w-[560px] overflow-hidden rounded-2xl border border-white/10 bg-[#1c1c1a] shadow-2xl">
        <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <FileJson className="h-4 w-4 text-[#d97757]" />
            <h2 className="text-[16px] font-semibold text-[#f3f1ec]">Nhập Deck (.json / HTML / AI Output)</h2>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#8a857d] hover:bg-white/5 hover:text-[#f3f1ec]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4 p-6">
          <button
            onClick={() => fileRef.current?.click()}
            className="flex w-full flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-white/15 bg-[#141413] px-4 py-6 text-center transition hover:border-[#d97757]/50 hover:bg-[#191816]"
          >
            <Upload className="h-5 w-5 text-[#d97757]" />
            <span className="text-[13px] font-medium text-[#e5e1d8]">Chọn file .json hoặc .html (MikuPoint / HTML thuyết trình)</span>
            <span className="text-[11.5px] text-[#7c776f]">HTML dạng bài mẫu Lớp 7/3 được tự động chuyển thành slide có thể chỉnh sửa</span>
          </button>
          <input
            ref={fileRef}
            type="file"
            accept=".json,.html,.txt"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) handleFile(f);
            }}
          />

          <div className="relative text-center text-[11px] uppercase tracking-wider text-[#6f6a63]">
            hoặc dán JSON / mã HTML trực tiếp
          </div>

          <textarea
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              if (error) setError('');
            }}
            placeholder='{ "title": "...", "slides": [ ... ] }  hoặc  <section class="slide">...</section>'
            className="h-[140px] w-full resize-none rounded-xl border border-white/10 bg-[#121211] p-3.5 font-mono text-[12px] text-[#f3f1ec] placeholder:text-[#5c5852] focus:border-[#d97757]/60 focus:outline-none"
          />

          {error && (
            <div className="flex items-start gap-2 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-[12px] text-rose-300">
              <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}
        </div>

        <div className="flex justify-end gap-2 border-t border-white/10 bg-[#161614] px-6 py-4">
          <button
            onClick={onClose}
            className="rounded-lg px-3.5 py-2 text-[13px] text-[#a8a39b] hover:bg-white/5 hover:text-[#f3f1ec]"
          >
            Hủy
          </button>
          <button
            onClick={handlePasteImport}
            disabled={!text.trim()}
            className="rounded-lg bg-[#f3f1ec] px-4 py-2 text-[13px] font-semibold text-[#141413] hover:bg-white disabled:opacity-40"
          >
            Nhập & Mở
          </button>
        </div>
      </div>
    </div>
  );
}
