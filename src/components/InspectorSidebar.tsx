import {
  AlignLeft,
  AlignCenter,
  AlignRight,
  Trash2,
  Copy,
  ArrowUp,
  ArrowDown,
  Lock,
  Play,
  RotateCcw,
  Plus,
  LayoutTemplate,
} from 'lucide-react';
import {
  AppSettings,
  ChartBlockData,
  ChartItem,
  Deck,
  EntranceType,
  FontFamilyKey,
  Slide,
  SlideElement,
  ThemeId,
  TimelineBlockData,
  TimelineItem,
  TransitionType,
} from '../types/deck';
import { FONT_OPTIONS, FREE_THEMES, QUINT_THEMES, getFontStack, getTheme } from '../data/themes';
import { QuintMotif } from './ui/QuintMotif';
import { LockBadge } from './ui/LockBadge';
import { ProFeature } from '../services/entitlements';

interface InspectorSidebarProps {
  deck: Deck;
  slide: Slide;
  element: SlideElement | null;
  settings: AppSettings;
  onUpdateDeckTheme: (themeId: ThemeId) => void;
  onUpdateSlide: (patch: Partial<Slide>) => void;
  onUpdateElement: (patch: Partial<SlideElement>) => void;
  onDeleteElement: () => void;
  onDuplicateElement: () => void;
  onLayerMove: (dir: 'up' | 'down') => void;
  onRequirePro: (feature: ProFeature) => void;
  onPreviewSlide: () => void;
  onReplayElement: () => void;
  onReplaceLayout: () => void;
}

const TRANSITIONS: { id: TransitionType; label: string; isPro?: boolean }[] = [
  { id: 'none', label: 'Không' },
  { id: 'fade', label: 'Mờ dần' },
  { id: 'slide', label: 'Trượt' },
  { id: 'zoom', label: 'Thu phóng', isPro: true },
  { id: 'blur', label: 'Blur Reveal', isPro: true },
  { id: 'push3d', label: 'Push 3D', isPro: true },
  { id: 'curtain', label: 'Curtain', isPro: true },
  { id: 'parallax', label: 'Parallax', isPro: true },
  { id: 'morph', label: 'Morph', isPro: true },
];

const ENTRANCES: { id: EntranceType; label: string }[] = [
  { id: 'none', label: 'Không có' },
  { id: 'fade-in', label: 'Fade In — Mờ dần' },
  { id: 'fade-up', label: 'Fade Up — Trượt lên' },
  { id: 'blur-up', label: 'Blur Up — Kiểu Apple Hero' },
  { id: 'blur-scale', label: 'Blur Scale — Lấy nét sâu' },
  { id: 'float-in', label: 'Float In — Nổi nhẹ nghiêng' },
  { id: 'mask-reveal', label: 'Mask Reveal — Mở màn' },
  { id: 'slide-left', label: 'Slide Left — Từ phải sang' },
  { id: 'slide-right', label: 'Slide Right — Từ trái sang' },
  { id: 'scale-in', label: 'Scale In — Phóng nhẹ' },
  { id: 'pop', label: 'Pop — Bật nảy lò xo' },
  { id: 'word-roll', label: 'Word Roll — Tiêu đề hiện từng từ' },
  { id: 'count-up', label: 'Count Up — Đếm số liệu' },
];

export function InspectorSidebar({
  deck,
  slide,
  element,
  settings,
  onUpdateDeckTheme,
  onUpdateSlide,
  onUpdateElement,
  onDeleteElement,
  onDuplicateElement,
  onLayerMove,
  onRequirePro,
  onPreviewSlide,
  onReplayElement,
  onReplaceLayout,
}: InspectorSidebarProps) {
  const theme = getTheme(deck.themeId);
  const isLight = settings.studioMode === 'light';

  const panelCls = isLight
    ? 'bg-[#FAFAFA] border-[#E5E5E5] text-[#1A1A1A]'
    : 'bg-[#0C0C0C] border-[#1F1F1F] text-[#ECECEC]';
  const cardCls = isLight
    ? 'border-[#E5E5E5] bg-white text-[#111111]'
    : 'border-[#242424] bg-[#141414] text-[#F2F2F2]';
  const dividerCls = isLight ? 'divide-[#E8E8E8]' : 'divide-[#1F1F1F]';
  const borderCls = isLight ? 'border-[#E5E5E5]' : 'border-[#1F1F1F]';
  const mutedCls = isLight ? 'text-[#666666]' : 'text-[#8C8C8C]';
  const btnGhostCls = isLight ? 'hover:bg-black/5 text-[#404040]' : 'hover:bg-white/10 text-[#B8B8B8]';

  const handleSelectTransition = (tr: (typeof TRANSITIONS)[number]) => {
    if (tr.isPro && !settings.isPro) {
      onRequirePro(tr.id === 'morph' ? 'morph-transitions' : 'zoom-transitions');
      return;
    }
    onUpdateSlide({ transition: tr.id });
  };

  const handleThemeClick = (id: ThemeId, isPro: boolean) => {
    if (isPro && !settings.isPro) {
      onRequirePro('quint-themes');
      return;
    }
    onUpdateDeckTheme(id);
  };

  const activeFont = element?.fontFamily || theme.bodyFont;

  const updateChart = (patch: Partial<ChartBlockData>) => {
    if (!element?.chartData) return;
    onUpdateElement({ chartData: { ...element.chartData, ...patch } });
  };
  const updateChartItem = (id: string, patch: Partial<ChartItem>) => {
    if (!element?.chartData) return;
    updateChart({
      items: element.chartData.items.map((it) => (it.id === id ? { ...it, ...patch } : it)),
    });
  };
  const addChartItem = () => {
    if (!element?.chartData) return;
    updateChart({
      items: [
        ...element.chartData.items,
        { id: `ci-${Date.now().toString(36)}`, label: 'Hạng mục mới', value: 50 },
      ],
    });
  };
  const removeChartItem = (id: string) => {
    if (!element?.chartData) return;
    updateChart({ items: element.chartData.items.filter((it) => it.id !== id) });
  };

  const updateTimeline = (patch: Partial<TimelineBlockData>) => {
    if (!element?.timelineData) return;
    onUpdateElement({ timelineData: { ...element.timelineData, ...patch } });
  };
  const updateTimelineItem = (id: string, patch: Partial<TimelineItem>) => {
    if (!element?.timelineData) return;
    updateTimeline({
      items: element.timelineData.items.map((it) => (it.id === id ? { ...it, ...patch } : it)),
    });
  };
  const addTimelineItem = () => {
    if (!element?.timelineData) return;
    const items = element.timelineData.items;
    if (items.length >= 6) return;
    updateTimeline({
      items: [
        ...items,
        {
          id: `ti-${Date.now().toString(36)}`,
          time: '2026',
          title: 'Cột mốc mới',
          description: 'Mô tả ngắn gọn cột mốc này.',
        },
      ],
    });
  };
  const removeTimelineItem = (id: string) => {
    if (!element?.timelineData) return;
    updateTimeline({ items: element.timelineData.items.filter((it) => it.id !== id) });
  };

  return (
    <aside className={`flex h-full w-[288px] shrink-0 flex-col overflow-y-auto border-l transition-colors ${panelCls}`}>
      {/* Header */}
      <div className={`flex items-center justify-between border-b px-4 py-3 ${borderCls}`}>
        <span className={`text-[11px] font-semibold uppercase tracking-wider ${mutedCls}`}>
          {element ? `Phần tử · ${element.type}` : 'Thuộc tính Slide'}
        </span>
        <button
          onClick={onPreviewSlide}
          className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium transition active:scale-95 ${btnGhostCls}`}
          title="Xem thử trình chiếu từ slide này"
        >
          <Play className="h-3 w-3 fill-current" />
          <span className="whitespace-nowrap">Xem thử</span>
        </button>
      </div>

      {/* Selected Element Controls */}
      {element ? (
        <div className={`divide-y ${dividerCls}`}>
          {/* Quick actions */}
          <div className="flex items-center justify-between px-4 py-2.5">
            <div className="flex items-center gap-1">
              <button
                onClick={() => onLayerMove('up')}
                className={`rounded-lg p-1.5 transition ${btnGhostCls}`}
                title="Đưa lên lớp trên"
              >
                <ArrowUp className="h-3.5 w-3.5" />
              </button>
              <button
                onClick={() => onLayerMove('down')}
                className={`rounded-lg p-1.5 transition ${btnGhostCls}`}
                title="Đưa xuống lớp dưới"
              >
                <ArrowDown className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="flex items-center gap-1">
              <button
                onClick={onDuplicateElement}
                className={`rounded-lg p-1.5 transition ${btnGhostCls}`}
                title="Nhân bản (Ctrl+D)"
              >
                <Copy className="h-3.5 w-3.5" />
              </button>
              <button
                onClick={onDeleteElement}
                className="rounded-lg p-1.5 text-[#8c8c8c] transition hover:bg-rose-500/15 hover:text-rose-500"
                title="Xóa (Delete)"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* Position & Size + Rotation */}
          <div className="space-y-2.5 p-4">
            <div className={`text-[11px] font-semibold uppercase tracking-wider ${mutedCls}`}>
              Vị trí, kích thước & xoay
            </div>
            <div className="grid grid-cols-2 gap-2">
              {(['x', 'y', 'w', 'h'] as const).map((key) => (
                <label
                  key={key}
                  className={`flex items-center justify-between rounded-lg border px-2.5 py-1.5 ${cardCls}`}
                >
                  <span className={`text-[11px] font-semibold uppercase ${mutedCls}`}>{key}</span>
                  <input
                    type="number"
                    value={Math.round(element[key])}
                    onChange={(e) => onUpdateElement({ [key]: Number(e.target.value) || 0 })}
                    className="w-16 bg-transparent text-right font-mono text-[12px] focus:outline-none"
                  />
                </label>
              ))}
            </div>
            <div>
              <div className="mb-1 flex justify-between text-[11.5px]">
                <span className={mutedCls}>Góc xoay</span>
                <span className="font-mono">{element.rotation ?? 0}°</span>
              </div>
              <input
                type="range"
                min={-45}
                max={45}
                value={element.rotation ?? 0}
                onChange={(e) => onUpdateElement({ rotation: Number(e.target.value) })}
                className="studio-range w-full"
              />
            </div>
          </div>

          {/* Typography (Vietnamese preview) */}
          {element.type === 'text' && (
            <div className="space-y-3 p-4">
              <div className={`text-[11px] font-semibold uppercase tracking-wider ${mutedCls}`}>
                Phông chữ (Hỗ trợ VN)
              </div>

              <select
                value={activeFont}
                onChange={(e) => onUpdateElement({ fontFamily: e.target.value as FontFamilyKey })}
                className={`w-full rounded-lg border px-2.5 py-2 text-[12.5px] focus:outline-none ${cardCls}`}
                style={{ fontFamily: getFontStack(activeFont) }}
              >
                {FONT_OPTIONS.map((f) => (
                  <option key={f.value} value={f.value}>
                    {f.label}
                  </option>
                ))}
              </select>

              {/* Live Vietnamese diacritic preview line */}
              <div
                className={`rounded-lg border px-3 py-2 text-[13px] leading-snug ${cardCls}`}
                style={{
                  fontFamily: getFontStack(activeFont),
                  fontWeight: element.fontWeight ?? 400,
                  fontStyle: element.fontStyle || 'normal',
                }}
              >
                Tiếng Việt rõ nét · Ă Â Đ Ê Ô Ơ Ư
              </div>

              <div className="grid grid-cols-2 gap-2">
                <label className={`flex items-center justify-between rounded-lg border px-2.5 py-1.5 ${cardCls}`}>
                  <span className={`text-[11px] ${mutedCls}`}>Cỡ</span>
                  <input
                    type="number"
                    min={8}
                    max={180}
                    value={element.fontSize ?? 22}
                    onChange={(e) => onUpdateElement({ fontSize: Number(e.target.value) || 12 })}
                    className="w-14 bg-transparent text-right font-mono text-[12px] focus:outline-none"
                  />
                </label>
                <select
                  value={element.fontWeight ?? 400}
                  onChange={(e) => onUpdateElement({ fontWeight: Number(e.target.value) })}
                  className={`rounded-lg border px-2 py-1.5 text-[12px] focus:outline-none ${cardCls}`}
                >
                  <option value={300}>Mảnh (300)</option>
                  <option value={400}>Thường (400)</option>
                  <option value={500}>Vừa (500)</option>
                  <option value={600}>Đậm vừa (600)</option>
                  <option value={700}>Đậm (700)</option>
                </select>
              </div>

              <div>
                <div className="mb-1 flex justify-between text-[11.5px]">
                  <span className={mutedCls}>Giãn dòng</span>
                  <span className="font-mono">{(element.lineHeight ?? 1.4).toFixed(2)}</span>
                </div>
                <input
                  type="range"
                  min={105}
                  max={200}
                  value={Math.round((element.lineHeight ?? 1.4) * 100)}
                  onChange={(e) => onUpdateElement({ lineHeight: Number(e.target.value) / 100 })}
                  className="studio-range w-full"
                />
              </div>

              <div className="flex items-center justify-between gap-2">
                <div className={`flex flex-1 overflow-hidden rounded-lg border p-0.5 ${cardCls}`}>
                  {(
                    [
                      ['left', AlignLeft],
                      ['center', AlignCenter],
                      ['right', AlignRight],
                    ] as const
                  ).map(([align, Icon]) => (
                    <button
                      key={align}
                      onClick={() => onUpdateElement({ textAlign: align })}
                      className={`flex flex-1 items-center justify-center rounded-md py-1 transition ${
                        (element.textAlign || 'left') === align
                          ? isLight
                            ? 'bg-black/10 text-black'
                            : 'bg-white/15 text-white'
                          : mutedCls
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                    </button>
                  ))}
                </div>

                <button
                  onClick={() =>
                    onUpdateElement({ fontStyle: element.fontStyle === 'italic' ? 'normal' : 'italic' })
                  }
                  className={`rounded-lg border px-2.5 py-1.5 font-serif text-[12.5px] italic transition ${
                    element.fontStyle === 'italic'
                      ? 'border-[#38bdf8]/60 bg-[#38bdf8]/15'
                      : cardCls
                  }`}
                  title="In nghiêng"
                >
                  I
                </button>
              </div>

              <label className="flex items-center justify-between gap-2 text-[12px]">
                <span className={mutedCls}>Màu chữ</span>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={element.color?.startsWith('#') ? element.color : '#f5f5f5'}
                    onChange={(e) => onUpdateElement({ color: e.target.value })}
                    className="h-6 w-6 cursor-pointer rounded border border-white/15 bg-transparent"
                  />
                  <span className={`w-16 font-mono text-[11px] ${mutedCls}`}>
                    {element.color || theme.text}
                  </span>
                </div>
              </label>
            </div>
          )}

          {/* Image URL editor */}
          {element.type === 'image' && (
            <div className="space-y-2.5 p-4">
              <div className={`text-[11px] font-semibold uppercase tracking-wider ${mutedCls}`}>Hình ảnh</div>
              <input
                type="text"
                value={element.src || ''}
                onChange={(e) => onUpdateElement({ src: e.target.value })}
                placeholder="https://... hoặc data:image/..."
                className={`w-full rounded-lg border px-2.5 py-1.5 font-mono text-[11.5px] focus:outline-none ${cardCls}`}
              />
            </div>
          )}

          {/* Chart data editor */}
          {element.type === 'chart' && element.chartData && (
            <div className="space-y-2.5 p-4">
              <div className="flex items-center justify-between">
                <span className={`text-[11px] font-semibold uppercase tracking-wider ${mutedCls}`}>
                  Dữ liệu biểu đồ
                </span>
                <span className={`text-[10.5px] ${mutedCls}`}>{element.chartData.items.length} hạng mục</span>
              </div>
              <input
                type="text"
                value={element.chartData.badge || ''}
                onChange={(e) => updateChart({ badge: e.target.value })}
                placeholder="Nhãn nhỏ (VD: BIỂU ĐỒ · 2026)"
                className={`w-full rounded-lg border px-2.5 py-1.5 text-[12px] focus:outline-none ${cardCls}`}
              />
              <input
                type="text"
                value={element.chartData.title}
                onChange={(e) => updateChart({ title: e.target.value })}
                placeholder="Tiêu đề biểu đồ"
                className={`w-full rounded-lg border px-2.5 py-1.5 text-[12.5px] font-medium focus:outline-none ${cardCls}`}
              />
              <div className="grid grid-cols-[1fr_74px] gap-2">
                <input
                  type="text"
                  value={element.chartData.subtitle || ''}
                  onChange={(e) => updateChart({ subtitle: e.target.value })}
                  placeholder="Mô tả ngắn"
                  className={`min-w-0 rounded-lg border px-2.5 py-1.5 text-[12px] focus:outline-none ${cardCls}`}
                />
                <input
                  type="text"
                  value={element.chartData.unit || ''}
                  onChange={(e) => updateChart({ unit: e.target.value })}
                  placeholder="Đơn vị"
                  className={`min-w-0 rounded-lg border px-2.5 py-1.5 text-[12px] focus:outline-none ${cardCls}`}
                />
              </div>
              <div className="space-y-1.5">
                {element.chartData.items.map((item, idx) => (
                  <div key={item.id} className="flex items-center gap-1.5">
                    <span className={`w-4 shrink-0 text-center font-mono text-[10.5px] ${mutedCls}`}>{idx + 1}</span>
                    <input
                      type="text"
                      value={item.label}
                      onChange={(e) => updateChartItem(item.id, { label: e.target.value })}
                      placeholder="Tên hạng mục"
                      className={`min-w-0 flex-1 rounded-lg border px-2 py-1.5 text-[12px] focus:outline-none ${cardCls}`}
                    />
                    <input
                      type="number"
                      value={item.value}
                      onChange={(e) => updateChartItem(item.id, { value: Number(e.target.value) || 0 })}
                      className={`w-[62px] shrink-0 rounded-lg border px-2 py-1.5 text-right font-mono text-[12px] focus:outline-none ${cardCls}`}
                    />
                    <button
                      onClick={() => removeChartItem(item.id)}
                      disabled={element.chartData!.items.length <= 1}
                      className="shrink-0 rounded-lg p-1.5 text-[#8c8c8c] transition hover:bg-rose-500/15 hover:text-rose-500 disabled:opacity-30"
                      title="Xóa hạng mục"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
              <button
                onClick={addChartItem}
                disabled={element.chartData.items.length >= 8}
                className={`flex w-full items-center justify-center gap-1.5 rounded-lg border border-dashed px-2.5 py-1.5 text-[12px] font-medium transition disabled:opacity-40 ${isLight ? 'border-[#D4D4D4] text-[#404040] hover:bg-black/5' : 'border-white/15 text-[#c7c2b9] hover:bg-white/10'}`}
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Thêm hạng mục (tối đa 8)</span>
              </button>
              <p className={`text-[11px] leading-relaxed ${mutedCls}`}>
                Giá trị có thể âm hoặc dương. Biểu đồ tự chuẩn hóa theo giá trị lớn nhất.
              </p>
            </div>
          )}

          {/* Timeline data editor */}
          {element.type === 'timeline' && element.timelineData && (
            <div className="space-y-2.5 p-4">
              <div className="flex items-center justify-between">
                <span className={`text-[11px] font-semibold uppercase tracking-wider ${mutedCls}`}>
                  Dữ liệu dòng thời gian
                </span>
                <span className={`text-[10.5px] ${mutedCls}`}>{element.timelineData.items.length} cột mốc</span>
              </div>
              <input
                type="text"
                value={element.timelineData.badge || ''}
                onChange={(e) => updateTimeline({ badge: e.target.value })}
                placeholder="Nhãn nhỏ (VD: DÒNG THỜI GIAN)"
                className={`w-full rounded-lg border px-2.5 py-1.5 text-[12px] focus:outline-none ${cardCls}`}
              />
              <input
                type="text"
                value={element.timelineData.title}
                onChange={(e) => updateTimeline({ title: e.target.value })}
                placeholder="Tiêu đề dòng thời gian"
                className={`w-full rounded-lg border px-2.5 py-1.5 text-[12.5px] font-medium focus:outline-none ${cardCls}`}
              />
              <div className="space-y-2">
                {element.timelineData.items.map((item, idx) => (
                  <div key={item.id} className={`space-y-1.5 rounded-xl border p-2.5 ${cardCls}`}>
                    <div className="flex items-center gap-1.5">
                      <span className={`w-4 shrink-0 text-center font-mono text-[10.5px] ${mutedCls}`}>{idx + 1}</span>
                      <input
                        type="text"
                        value={item.time}
                        onChange={(e) => updateTimelineItem(item.id, { time: e.target.value })}
                        placeholder="Mốc"
                        className={`w-[74px] shrink-0 rounded-md border px-2 py-1 font-mono text-[11.5px] font-semibold focus:outline-none ${cardCls}`}
                      />
                      <input
                        type="text"
                        value={item.title}
                        onChange={(e) => updateTimelineItem(item.id, { title: e.target.value })}
                        placeholder="Tên cột mốc"
                        className={`min-w-0 flex-1 rounded-md border px-2 py-1 text-[12px] font-medium focus:outline-none ${cardCls}`}
                      />
                      <button
                        onClick={() => removeTimelineItem(item.id)}
                        disabled={element.timelineData!.items.length <= 2}
                        className="shrink-0 rounded-md p-1 text-[#8c8c8c] transition hover:bg-rose-500/15 hover:text-rose-500 disabled:opacity-30"
                        title="Xóa cột mốc"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <textarea
                      rows={2}
                      value={item.description || ''}
                      onChange={(e) => updateTimelineItem(item.id, { description: e.target.value })}
                      placeholder="Mô tả ngắn..."
                      className={`w-full resize-none rounded-md border px-2 py-1 text-[11.5px] leading-relaxed focus:outline-none ${cardCls}`}
                    />
                  </div>
                ))}
              </div>
              <button
                onClick={addTimelineItem}
                disabled={element.timelineData.items.length >= 6}
                className={`flex w-full items-center justify-center gap-1.5 rounded-lg border border-dashed px-2.5 py-1.5 text-[12px] font-medium transition disabled:opacity-40 ${isLight ? 'border-[#D4D4D4] text-[#404040] hover:bg-black/5' : 'border-white/15 text-[#c7c2b9] hover:bg-white/10'}`}
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Thêm cột mốc (2–6)</span>
              </button>
            </div>
          )}

          {/* Appearance */}
          <div className="space-y-3 p-4">
            <div className={`text-[11px] font-semibold uppercase tracking-wider ${mutedCls}`}>
              Giao diện
            </div>

            {element.type === 'shape' && (
              <label className="flex items-center justify-between gap-2 text-[12px]">
                <span className={mutedCls}>Màu nền</span>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={element.background?.startsWith('#') ? element.background : theme.accent}
                    onChange={(e) => onUpdateElement({ background: e.target.value })}
                    className="h-6 w-6 cursor-pointer rounded border border-white/15 bg-transparent"
                  />
                  <span className={`w-16 font-mono text-[11px] ${mutedCls}`}>
                    {element.background || theme.surface}
                  </span>
                </div>
              </label>
            )}

            <div>
              <div className="mb-1 flex justify-between text-[11.5px]">
                <span className={mutedCls}>Bo góc</span>
                <span className="font-mono">{element.borderRadius ?? 0}px</span>
              </div>
              <input
                type="range"
                min={0}
                max={64}
                value={element.borderRadius ?? 0}
                onChange={(e) => onUpdateElement({ borderRadius: Number(e.target.value) })}
                className="studio-range w-full"
              />
            </div>

            <div>
              <div className="mb-1 flex justify-between text-[11.5px]">
                <span className={mutedCls}>Độ mờ</span>
                <span className="font-mono">{Math.round((element.opacity ?? 1) * 100)}%</span>
              </div>
              <input
                type="range"
                min={10}
                max={100}
                value={Math.round((element.opacity ?? 1) * 100)}
                onChange={(e) => onUpdateElement({ opacity: Number(e.target.value) / 100 })}
                className="studio-range w-full"
              />
            </div>
          </div>

          {/* Animation & Morph */}
          <div className="space-y-3 p-4">
            <div className="flex items-center justify-between">
              <span className={`text-[11px] font-semibold uppercase tracking-wider ${mutedCls}`}>
                Hiệu ứng & Morph
              </span>
              <button
                onClick={onReplayElement}
                className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-medium transition active:scale-95 ${btnGhostCls}`}
                title="Chạy thử hiệu ứng ngay trên canvas"
              >
                <RotateCcw className="h-3 w-3" />
                <span>Chạy thử</span>
              </button>
            </div>

            <div>
              <label className={`mb-1 block text-[11.5px] ${mutedCls}`}>Hiệu ứng xuất hiện</label>
              <select
                value={element.entrance || 'none'}
                onChange={(e) => onUpdateElement({ entrance: e.target.value as EntranceType })}
                className={`w-full rounded-lg border px-2.5 py-1.5 text-[12px] focus:outline-none ${cardCls}`}
              >
                {ENTRANCES.map((en) => (
                  <option key={en.id} value={en.id}>
                    {en.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <div className="mb-1 flex justify-between text-[11.5px]">
                <span className={mutedCls}>Độ trễ (Delay)</span>
                <span className="font-mono">{element.entranceDelay ?? 0}ms</span>
              </div>
              <input
                type="range"
                min={0}
                max={800}
                step={40}
                value={element.entranceDelay ?? 0}
                onChange={(e) => onUpdateElement({ entranceDelay: Number(e.target.value) })}
                className="studio-range w-full"
              />
            </div>

            <div>
              <label className={`mb-1 block text-[11.5px] ${mutedCls}`}>
                Morph ID <span className="opacity-65">(khớp qua 2 slide)</span>
              </label>
              <input
                type="text"
                value={element.morphId || ''}
                onChange={(e) => onUpdateElement({ morphId: e.target.value })}
                placeholder={element.id}
                className={`w-full rounded-lg border px-2.5 py-1.5 font-mono text-[11.5px] focus:outline-none ${cardCls}`}
              />
            </div>
          </div>
        </div>
      ) : (
        /* Slide & Theme Settings when no element is selected */
        <div className={`divide-y ${dividerCls}`}>
          {/* Friendly guidance */}
          <div className={`px-4 py-3 text-[12px] leading-relaxed ${mutedCls}`}>
            Nhấn vào phần tử trên slide để chỉnh phông chữ, màu & hiệu ứng — hoặc nhấn đúp chữ để gõ trực tiếp.
          </div>

          {/* Slide Title & Background */}
          <div className="space-y-3 p-4">
            <div className={`text-[11px] font-semibold uppercase tracking-wider ${mutedCls}`}>
              Slide hiện tại
            </div>
            <input
              value={slide.title}
              onChange={(e) => onUpdateSlide({ title: e.target.value })}
              placeholder="Tên slide..."
              className={`w-full rounded-lg border px-2.5 py-1.5 text-[12.5px] focus:outline-none ${cardCls}`}
            />
            <label className="flex items-center justify-between gap-2 text-[12px]">
              <span className={mutedCls}>Màu nền</span>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={slide.background?.startsWith('#') ? slide.background : theme.bg}
                  onChange={(e) => onUpdateSlide({ background: e.target.value })}
                  className="h-6 w-6 cursor-pointer rounded border border-white/15 bg-transparent"
                />
                <span className={`w-16 font-mono text-[11px] ${mutedCls}`}>
                  {slide.background || theme.bg}
                </span>
              </div>
            </label>
            <button
              onClick={onReplaceLayout}
              className={`flex w-full items-center justify-center gap-1.5 rounded-lg border px-2.5 py-2 text-[12px] font-medium transition active:scale-[0.98] ${
                isLight
                  ? 'border-[#DCDCDC] bg-white text-[#1A1A1A] hover:border-[#B5B5B5] hover:bg-[#F7F7F7]'
                  : 'border-white/10 bg-[#161616] text-[#E5E1D8] hover:border-white/25 hover:bg-white/5'
              }`}
              title="Chọn bố cục dựng sẵn cho slide này"
            >
              <LayoutTemplate className="h-3.5 w-3.5 text-[#d97757]" />
              <span>Đổi bố cục slide</span>
            </button>
          </div>

          {/* Transitions (9 Apple-calibrated transitions) */}
          <div className="space-y-2.5 p-4">
            <div className="flex items-center justify-between">
              <span className={`text-[11px] font-semibold uppercase tracking-wider ${mutedCls}`}>
                Chuyển cảnh
              </span>
              {!settings.isPro && <LockBadge compact label="Pro" />}
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {TRANSITIONS.map((tr) => {
                const active = slide.transition === tr.id;
                const locked = Boolean(tr.isPro && !settings.isPro);
                return (
                  <button
                    key={tr.id}
                    onClick={() => handleSelectTransition(tr)}
                    className={`relative flex items-center justify-center gap-1 rounded-lg border px-1.5 py-1.5 text-[11px] font-medium transition active:scale-95 ${
                      active
                        ? 'border-[#38bdf8]/60 bg-[#38bdf8]/15'
                        : cardCls
                    }`}
                  >
                    <span className="truncate">{tr.label}</span>
                    {locked && <Lock className="h-2.5 w-2.5 shrink-0 text-[#d97757]" />}
                  </button>
                );
              })}
            </div>
            <div className="pt-1">
              <div className="mb-1 flex justify-between text-[11px]">
                <span className={mutedCls}>Thời lượng</span>
                <span className="font-mono">{slide.transitionDuration ?? 680}ms</span>
              </div>
              <input
                type="range"
                min={240}
                max={1400}
                step={40}
                value={slide.transitionDuration ?? 680}
                onChange={(e) => onUpdateSlide({ transitionDuration: Number(e.target.value) })}
                className="studio-range w-full"
              />
            </div>
            {slide.transition === 'parallax' && (
              <p className={`text-[11px] leading-relaxed ${mutedCls}`}>
                Slide nghiêng nhẹ theo con trỏ chuột (3D Perspective) kiểu trang sản phẩm Apple khi trình chiếu.
              </p>
            )}
            {slide.transition === 'morph' && (
              <p className={`text-[11px] leading-relaxed ${mutedCls}`}>
                Các phần tử cùng ID / Morph ID giữa 2 slide liên tiếp sẽ tự động lướt, phóng, xoay mượt bằng GPU.
              </p>
            )}
          </div>

          {/* Speaker Notes */}
          <div className="space-y-2 p-4">
            <div className={`text-[11px] font-semibold uppercase tracking-wider ${mutedCls}`}>
              Ghi chú diễn giả (phím N)
            </div>
            <textarea
              rows={3}
              value={slide.notes || ''}
              onChange={(e) => onUpdateSlide({ notes: e.target.value })}
              placeholder="Thêm lời dẫn hoặc câu hỏi gợi mở..."
              className={`w-full resize-none rounded-lg border p-2.5 text-[12px] leading-relaxed focus:outline-none ${cardCls}`}
            />
          </div>

          {/* Theme Switcher */}
          <div className="space-y-3 p-4">
            <div className={`text-[11px] font-semibold uppercase tracking-wider ${mutedCls}`}>
              Chủ đề cơ bản (Miễn phí)
            </div>
            <div className="space-y-1.5">
              {FREE_THEMES.map((t) => {
                const active = deck.themeId === t.id;
                return (
                  <button
                    key={t.id}
                    onClick={() => handleThemeClick(t.id, false)}
                    className={`flex w-full items-center justify-between rounded-xl border px-2.5 py-2 text-left transition ${
                      active ? 'border-[#38bdf8]/60 bg-[#38bdf8]/10' : cardCls
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-[12px] font-medium">{t.name}</div>
                      <div className={`truncate text-[10.5px] ${mutedCls}`}>{t.subtitle}</div>
                    </div>
                    <div className="flex shrink-0 gap-1">
                      {t.previewSwatches.slice(0, 3).map((sw, i) => (
                        <span
                          key={i}
                          className="h-3 w-3 rounded-full border border-black/15"
                          style={{ backgroundColor: sw }}
                        />
                      ))}
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="pt-2">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#d97757]">
                  Nhà tôi có 5 nàng dâu
                </span>
                {!settings.isPro && <LockBadge compact label="Pro" />}
              </div>
              <div className="space-y-1.5">
                {QUINT_THEMES.map((qt) => {
                  const active = deck.themeId === qt.id;
                  return (
                    <button
                      key={qt.id}
                      onClick={() => handleThemeClick(qt.id, true)}
                      className={`flex w-full items-center justify-between rounded-xl border px-2.5 py-2 text-left transition ${
                        active ? 'border-[#d97757]/60 bg-[#d97757]/10' : cardCls
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-2">
                        <span
                          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-black/15"
                          style={{ backgroundColor: qt.bg }}
                        >
                          <QuintMotif motif={qt.motif} color={qt.accent} size={15} />
                        </span>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 text-[12px] font-semibold">
                            <span>{qt.name}</span>
                            {!settings.isPro && <Lock className="h-2.5 w-2.5 text-[#d97757]" />}
                          </div>
                          <div className={`truncate text-[10.5px] ${mutedCls}`}>{qt.subtitle}</div>
                        </div>
                      </div>
                      <div className="flex shrink-0 gap-1">
                        <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: qt.accent }} />
                        <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: qt.accentSecondary }} />
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}
    </aside>
  );
}
