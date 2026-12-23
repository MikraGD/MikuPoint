import { useEffect, useMemo, useState } from 'react';
import { LayoutTemplate, Lock, Sparkles, X } from 'lucide-react';
import { Slide, ThemePalette } from '../../types/deck';
import {
  LAYOUT_CATEGORY_LABELS,
  SLIDE_LAYOUTS,
  SlideLayoutCategory,
  SlideLayoutId,
  previewLayoutElements,
} from '../../data/slideLayouts';
import { ScaledSlide } from '../ui/ScaledSlide';
import { ProFeature } from '../../services/entitlements';

interface LayoutPickerModalProps {
  open: boolean;
  mode: 'new' | 'replace';
  theme: ThemePalette;
  isPro: boolean;
  onClose: () => void;
  onPick: (layoutId: SlideLayoutId) => void;
  onRequirePro: (feature: ProFeature) => void;
}

type Filter = 'all' | SlideLayoutCategory;

const FILTERS: { id: Filter; label: string }[] = [
  { id: 'all', label: 'Tất cả' },
  { id: 'cover', label: LAYOUT_CATEGORY_LABELS.cover },
  { id: 'content', label: LAYOUT_CATEGORY_LABELS.content },
  { id: 'data', label: LAYOUT_CATEGORY_LABELS.data },
  { id: 'closing', label: LAYOUT_CATEGORY_LABELS.closing },
];

export function LayoutPickerModal({
  open,
  mode,
  theme,
  isPro,
  onClose,
  onPick,
  onRequirePro,
}: LayoutPickerModalProps) {
  const [filter, setFilter] = useState<Filter>('all');

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  // Build preview slides once per open/theme so animations don't restart on hover.
  const previews = useMemo(() => {
    if (!open) return {} as Partial<Record<SlideLayoutId, Slide>>;
    const map: Partial<Record<SlideLayoutId, Slide>> = {};
    SLIDE_LAYOUTS.forEach((layout) => {
      map[layout.id] = {
        id: `preview-${layout.id}`,
        title: layout.name,
        background: theme.bg,
        transition: 'none',
        elements: previewLayoutElements(layout.id, theme),
      };
    });
    return map;
  }, [open, theme]);

  if (!open) return null;

  const visible = SLIDE_LAYOUTS.filter((l) => filter === 'all' || l.category === filter);

  const handlePick = (layout: (typeof SLIDE_LAYOUTS)[number]) => {
    if (layout.isPro && !isPro) {
      onRequirePro('interactive-blocks');
      return;
    }
    onPick(layout.id);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="animate-ui-pop-in flex max-h-[92vh] w-full max-w-[1080px] flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#1a1a18] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-white/10 px-6 py-4">
          <div>
            <div className="flex items-center gap-2 text-[#d97757]">
              <LayoutTemplate className="h-4 w-4" />
              <span className="text-[11.5px] font-semibold uppercase tracking-wider">
                {mode === 'new' ? 'Thêm slide mới' : 'Thay bố cục slide hiện tại'}
              </span>
            </div>
            <h2 className="mt-1 text-[19px] font-semibold tracking-tight text-[#f3f1ec]">
              {mode === 'new' ? 'Chọn bố cục khởi đầu' : 'Chọn bố cục mới cho slide này'}
            </h2>
            <p className="mt-1 text-[12.5px] text-[#9a958d]">
              Mọi thành phần đều chỉnh sửa được. Chủ đề đang dùng:{' '}
              <span className="font-medium text-[#e5e1d8]">{theme.name}</span>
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

        {/* Filter chips */}
        <div className="flex flex-wrap items-center gap-1.5 px-6 pt-4">
          {FILTERS.map((f) => {
            const active = filter === f.id;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => setFilter(f.id)}
                className={`rounded-full border px-3 py-1 text-[12px] font-medium transition ${
                  active
                    ? 'border-[#d97757]/60 bg-[#d97757]/15 text-[#f2b59e]'
                    : 'border-white/10 bg-white/[0.03] text-[#a8a39b] hover:border-white/20 hover:text-[#f3f1ec]'
                }`}
              >
                {f.label}
              </button>
            );
          })}
          <span className="ml-auto text-[11.5px] text-[#7e7971]">{visible.length} bố cục</span>
        </div>

        {/* Grid */}
        <div className="flex-1 overflow-y-auto px-6 py-4">
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
            {visible.map((layout) => {
              const locked = Boolean(layout.isPro && !isPro);
              const preview = previews[layout.id];
              return (
                <button
                  key={layout.id}
                  type="button"
                  onClick={() => handlePick(layout)}
                  className="group overflow-hidden rounded-xl border border-white/10 bg-[#141413] text-left transition hover:-translate-y-0.5 hover:border-[#d97757]/60 hover:shadow-[0_14px_36px_rgba(0,0,0,0.45)]"
                >
                  <div className="relative overflow-hidden border-b border-white/10">
                    {preview && <ScaledSlide slide={preview} theme={theme} />}
                    {locked && (
                      <div className="absolute inset-0 flex items-center justify-center bg-black/55 backdrop-blur-[1.5px]">
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#d97757]/50 bg-[#1a1a18]/90 px-3 py-1 text-[11.5px] font-semibold text-[#f2b59e]">
                          <Lock className="h-3 w-3" />
                          Pro
                        </span>
                      </div>
                    )}
                    <span className="pointer-events-none absolute right-2 top-2 rounded-full bg-black/65 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-white/85 opacity-0 backdrop-blur-md transition group-hover:opacity-100">
                      Dùng bố cục
                    </span>
                  </div>
                  <div className="flex items-start justify-between gap-2 px-3.5 py-2.5">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 text-[13px] font-semibold text-[#f3f1ec]">
                        <span className="truncate">{layout.name}</span>
                        {layout.id === 'chart' || layout.id === 'timeline' ? (
                          <Sparkles className="h-3 w-3 shrink-0 text-[#d97757]" />
                        ) : null}
                      </div>
                      <div className="mt-0.5 truncate text-[11.5px] text-[#8a857d]">{layout.description}</div>
                    </div>
                    <span className="mt-0.5 shrink-0 rounded-md border border-white/10 px-1.5 py-0.5 text-[10px] text-[#8a857d]">
                      {LAYOUT_CATEGORY_LABELS[layout.category]}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between gap-3 border-t border-white/10 bg-[#161614] px-6 py-3 text-[11.5px] text-[#7f7a72]">
          <span>
            {mode === 'replace'
              ? 'Thay bố cục sẽ thay toàn bộ phần tử của slide — nhấn Ctrl+Z để hoàn tác.'
              : 'Mẹo: nhân bản một slide để giữ nguyên Morph ID và tạo chuyển động mượt giữa hai trang.'}
          </span>
          <button
            onClick={onClose}
            className="shrink-0 rounded-lg px-3 py-1.5 text-[12.5px] font-medium text-[#a8a39b] transition hover:bg-white/5 hover:text-[#f3f1ec]"
          >
            Hủy (Esc)
          </button>
        </div>
      </div>
    </div>
  );
}
