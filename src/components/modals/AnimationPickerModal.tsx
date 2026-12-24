import { useEffect, useState } from 'react';
import { Check, Lock, Play, RotateCcw, Sparkles, X } from 'lucide-react';
import { EntranceType, TransitionType } from '../../types/deck';
import {
  ENTRANCES,
  TRANSITIONS,
  transitionIsPro,
} from '../../data/animations';
import { ProFeature } from '../../services/entitlements';

interface AnimationPickerModalProps {
  open: boolean;
  initialTab: 'entrance' | 'transition';
  hasElement: boolean;
  elementLabel?: string;
  isPro: boolean;
  currentEntrance: EntranceType;
  currentTransition: TransitionType;
  currentDelay: number;
  currentDuration: number;
  onClose: () => void;
  onSelectEntrance: (id: EntranceType) => void;
  onSelectEntranceAll: (id: EntranceType) => void;
  onSelectTransition: (id: TransitionType) => void;
  onSelectTransitionAll: (id: TransitionType) => void;
  onDelayChange: (ms: number) => void;
  onDurationChange: (ms: number) => void;
  onReplay: () => void;
  onPreviewSlide: () => void;
  onRequirePro: (feature: ProFeature) => void;
}

export function AnimationPickerModal({
  open,
  initialTab,
  hasElement,
  elementLabel,
  isPro,
  currentEntrance,
  currentTransition,
  currentDelay,
  currentDuration,
  onClose,
  onSelectEntrance,
  onSelectEntranceAll,
  onSelectTransition,
  onSelectTransitionAll,
  onDelayChange,
  onDurationChange,
  onReplay,
  onPreviewSlide,
  onRequirePro,
}: AnimationPickerModalProps) {
  const [tab, setTab] = useState<'entrance' | 'transition'>(initialTab);
  const [previewKey, setPreviewKey] = useState(1);

  useEffect(() => {
    if (!open) return;
    setTab(hasElement ? initialTab : 'transition');
    setPreviewKey((k) => k + 1);
  }, [open, initialTab, hasElement]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const activeTab = hasElement ? tab : 'transition';

  return (
    <div
      className="fixed inset-0 z-[110] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="animate-ui-pop-in flex max-h-[92vh] w-full max-w-[1020px] flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#1c1b19] text-[#f3f1ec] shadow-[0_30px_90px_rgba(0,0,0,0.65)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-white/10 px-6 py-4">
          <div>
            <div className="flex items-center gap-2 text-[#d97757]">
              <Sparkles className="h-4 w-4" />
              <span className="text-[11.5px] font-semibold uppercase tracking-wider">
                Hiệu ứng nhanh
              </span>
            </div>
            <h2 className="mt-1 text-[20px] font-semibold tracking-tight">
              Chọn hiệu ứng trong một cú nhấp
            </h2>
            <p className="mt-1 text-[12.5px] text-[#a6a197]">
              {elementLabel
                ? `Đang chỉnh: ${elementLabel} · Di chuột hoặc nhấp để xem trước.`
                : 'Chọn một phần tử trên slide để gán hiệu ứng xuất hiện, hoặc đổi chuyển cảnh cho slide.'}
            </p>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#8a857d] transition hover:bg-white/5 hover:text-[#f3f1ec]"
            aria-label="Đóng"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex flex-wrap items-center gap-2 px-6 pt-4">
          <button
            type="button"
            disabled={!hasElement}
            onClick={() => setTab('entrance')}
            className={`rounded-full border px-3.5 py-1.5 text-[12px] font-medium transition ${
              activeTab === 'entrance'
                ? 'border-[#d97757]/70 bg-[#d97757]/20 text-[#f4c2ad]'
                : hasElement
                ? 'border-white/10 bg-white/[0.03] text-[#a6a197] hover:border-white/20 hover:text-[#f3f1ec]'
                : 'cursor-not-allowed border-white/5 bg-white/[0.02] text-[#5c5853]'
            }`}
            title={hasElement ? 'Hiệu ứng xuất hiện của phần tử đang chọn' : 'Chọn một phần tử trên slide trước'}
          >
            Xuất hiện · Phần tử
          </button>
          <button
            type="button"
            onClick={() => setTab('transition')}
            className={`rounded-full border px-3.5 py-1.5 text-[12px] font-medium transition ${
              activeTab === 'transition'
                ? 'border-[#d97757]/70 bg-[#d97757]/20 text-[#f4c2ad]'
                : 'border-white/10 bg-white/[0.03] text-[#a6a197] hover:border-white/20 hover:text-[#f3f1ec]'
            }`}
          >
            Chuyển cảnh · Slide
          </button>
          <span className="ml-auto text-[11.5px] text-[#7f7a72]">
            {activeTab === 'entrance' ? `${ENTRANCES.length} hiệu ứng` : `${TRANSITIONS.length} chuyển cảnh`}
          </span>
        </div>

        {/* Body */}
        <div className="min-h-0 flex-1 overflow-y-auto px-6 py-4">
          {activeTab === 'entrance' ? (
            <>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                {ENTRANCES.map((en) => {
                  const active = currentEntrance === en.id;
                  return (
                    <button
                      key={en.id}
                      type="button"
                      onClick={() => {
                        onSelectEntrance(en.id);
                        setPreviewKey((k) => k + 1);
                      }}
                      onMouseEnter={() => setPreviewKey((k) => k + 1)}
                      className={`group overflow-hidden rounded-xl border text-left transition ${
                        active
                          ? 'border-[#d97757] bg-[#d97757]/12 shadow-[0_0_0_1px_rgba(217,119,87,0.45)]'
                          : 'border-white/10 bg-[#141312] hover:-translate-y-0.5 hover:border-white/25'
                      }`}
                    >
                      <div className="relative flex h-[92px] items-center justify-center overflow-hidden border-b border-white/10 bg-[radial-gradient(circle_at_30%_20%,rgba(217,119,87,0.18),transparent_55%),linear-gradient(135deg,#f6f2ea,#e8e1d4)]">
                        <div
                          key={`${en.id}-${previewKey}`}
                          className={`px-4 text-center font-serif text-[22px] font-semibold leading-tight text-[#1f1d1a] ${
                            en.id === 'none' ? '' : `el-enter-${en.id}`
                          }`}
                          style={{ fontFamily: "'Lora', Georgia, serif" }}
                        >
                          {en.id === 'word-roll' ? (
                            <>
                              <span className="mp-word">
                                <span>Miku</span>
                              </span>{' '}
                              <span className="mp-word">
                                <span style={{ ['--d' as string]: 1 } as React.CSSProperties}>Point</span>
                              </span>
                            </>
                          ) : en.id === 'count-up' ? (
                            '2.026'
                          ) : (
                            'MikuPoint'
                          )}
                        </div>
                        {active && (
                          <span className="absolute right-2 top-2 flex h-5 w-5 items-center justify-center rounded-full bg-[#d97757] text-white">
                            <Check className="h-3 w-3" />
                          </span>
                        )}
                      </div>
                      <div className="px-3 py-2.5">
                        <div className="flex items-center gap-1.5 text-[12.5px] font-semibold">
                          <span className="truncate">{en.label.split(' — ')[0]}</span>
                        </div>
                        <div className="mt-0.5 truncate text-[10.5px] text-[#8a857d]">
                          {en.label.includes(' — ') ? en.label.split(' — ')[1] : en.hint}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Selected element tuning */}
              <div className="mt-5 rounded-2xl border border-white/10 bg-[#141312] p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-[200px] flex-1">
                    <div className="mb-1 flex justify-between text-[11.5px]">
                      <span className="text-[#a6a197]">Độ trễ sau khi slide vào (Delay)</span>
                      <span className="font-mono">{currentDelay}ms</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={800}
                      step={40}
                      value={currentDelay}
                      onChange={(e) => onDelayChange(Number(e.target.value))}
                      className="studio-range w-full"
                    />
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onSelectEntranceAll(currentEntrance);
                        setPreviewKey((k) => k + 1);
                      }}
                      className="rounded-lg border border-white/15 bg-white/[0.04] px-3 py-2 text-[12px] font-medium text-[#e5e1d8] transition hover:border-white/30 hover:bg-white/10"
                      title="Gán cùng hiệu ứng xuất hiện cho mọi phần tử trong slide này"
                    >
                      Áp dụng cho mọi phần tử
                    </button>
                    <button
                      type="button"
                      onClick={onReplay}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#d97757]/50 bg-[#d97757]/15 px-3 py-2 text-[12px] font-semibold text-[#f4c2ad] transition hover:bg-[#d97757]/25"
                      title="Chạy thử hiệu ứng trên canvas"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      Chạy thử
                    </button>
                  </div>
                </div>
              </div>
            </>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {TRANSITIONS.map((tr) => {
                  const locked = Boolean(tr.isPro && !isPro);
                  const active = currentTransition === tr.id;
                  const animClass =
                    tr.id === 'none'
                      ? ''
                      : tr.id === 'slide'
                      ? 'transition-slide-next'
                      : tr.id === 'push3d'
                      ? 'transition-push3d-next'
                      : tr.id === 'morph'
                      ? 'transition-zoom'
                      : `transition-${tr.id}`;
                  return (
                    <button
                      key={tr.id}
                      type="button"
                      onClick={() => {
                        if (locked) {
                          onRequirePro(tr.id === 'morph' ? 'morph-transitions' : 'zoom-transitions');
                          return;
                        }
                        onSelectTransition(tr.id);
                        setPreviewKey((k) => k + 1);
                      }}
                      onMouseEnter={() => setPreviewKey((k) => k + 1)}
                      className={`group overflow-hidden rounded-xl border text-left transition ${
                        active
                          ? 'border-[#d97757] bg-[#d97757]/12 shadow-[0_0_0_1px_rgba(217,119,87,0.45)]'
                          : 'border-white/10 bg-[#141312] hover:-translate-y-0.5 hover:border-white/25'
                      }`}
                    >
                      <div className="relative flex h-[118px] items-center justify-center overflow-hidden border-b border-white/10 bg-[#0e0e0d] p-3">
                        <div className="relative aspect-video w-full overflow-hidden rounded-md border border-black/30 bg-[#f7f3eb] shadow-[0_10px_24px_rgba(0,0,0,0.4)]">
                          <div
                            key={`${tr.id}-${previewKey}`}
                            className={`flex h-full w-full flex-col justify-center gap-1.5 px-4 ${animClass}`}
                          >
                            <span className="h-1.5 w-10 rounded-full bg-[#b4532a]" />
                            <span
                              className="text-[15px] font-semibold leading-tight text-[#1f1d1a]"
                              style={{ fontFamily: "'Lora', Georgia, serif" }}
                            >
                              Trang mới
                            </span>
                            <span className="h-1 w-3/4 rounded-full bg-[#1f1d1a]/15" />
                            <span className="h-1 w-1/2 rounded-full bg-[#1f1d1a]/10" />
                          </div>
                          {locked && (
                            <div className="absolute inset-0 flex items-center justify-center bg-black/55 backdrop-blur-[1.5px]">
                              <span className="inline-flex items-center gap-1 rounded-full border border-[#d97757]/50 bg-[#1a1a18]/90 px-2.5 py-0.5 text-[10.5px] font-semibold text-[#f2b59e]">
                                <Lock className="h-2.5 w-2.5" />
                                Pro
                              </span>
                            </div>
                          )}
                          {active && (
                            <span className="absolute right-1.5 top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-[#d97757] text-white">
                              <Check className="h-3 w-3" />
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center justify-between gap-2 px-3.5 py-2.5">
                        <div className="min-w-0">
                          <div className="truncate text-[12.5px] font-semibold">{tr.label}</div>
                          <div className="mt-0.5 truncate text-[10.5px] text-[#8a857d]">{tr.hint}</div>
                        </div>
                        {locked && <Lock className="h-3 w-3 shrink-0 text-[#d97757]" />}
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="mt-5 flex flex-wrap items-end gap-4 rounded-2xl border border-white/10 bg-[#141312] p-4">
                <div className="min-w-[220px] flex-1">
                  <div className="mb-1 flex justify-between text-[11.5px]">
                    <span className="text-[#a6a197]">Thời lượng chuyển cảnh</span>
                    <span className="font-mono">{currentDuration}ms</span>
                  </div>
                  <input
                    type="range"
                    min={240}
                    max={1400}
                    step={40}
                    value={currentDuration}
                    onChange={(e) => onDurationChange(Number(e.target.value))}
                    className="studio-range w-full"
                  />
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const pro = transitionIsPro(currentTransition);
                      if (pro && !isPro) {
                        onRequirePro(
                          currentTransition === 'morph' ? 'morph-transitions' : 'zoom-transitions'
                        );
                        return;
                      }
                      onSelectTransitionAll(currentTransition);
                      setPreviewKey((k) => k + 1);
                    }}
                    className="rounded-lg border border-white/15 bg-white/[0.04] px-3 py-2 text-[12px] font-medium text-[#e5e1d8] transition hover:border-white/30 hover:bg-white/10"
                    title="Gán cùng chuyển cảnh cho mọi slide trong bài"
                  >
                    Áp dụng cho mọi slide
                  </button>
                  <button
                    type="button"
                    onClick={onPreviewSlide}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#d97757]/50 bg-[#d97757]/15 px-3 py-2 text-[12px] font-semibold text-[#f4c2ad] transition hover:bg-[#d97757]/25"
                  >
                    <Play className="h-3.5 w-3.5 fill-current" />
                    Trình chiếu thử
                  </button>
                </div>
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between gap-3 border-t border-white/10 bg-[#161514] px-6 py-3 text-[11.5px] text-[#7f7a72]">
          <span>
            Mẹo: nhấn <strong className="text-[#c9c4bc]">R</strong> khi trình chiếu để phát lại hiệu ứng của slide.
          </span>
          <button
            onClick={onClose}
            className="shrink-0 rounded-lg border border-white/15 px-4 py-1.5 text-[12.5px] font-medium text-[#e5e1d8] transition hover:bg-white/10"
          >
            Xong
          </button>
        </div>
      </div>
    </div>
  );
}
