import { Check, Sparkles, X, ToggleLeft, ToggleRight } from 'lucide-react';
import { AppSettings } from '../../types/deck';
import { QUINT_THEMES } from '../../data/themes';
import { QuintMotif } from '../ui/QuintMotif';
import { FEATURE_DESCRIPTIONS, ProFeature } from '../../services/entitlements';

interface PricingModalProps {
  open: boolean;
  onClose: () => void;
  settings: AppSettings;
  onSaveSettings: (next: AppSettings) => void;
  highlightFeature?: ProFeature | null;
}

const FREE_ITEMS = [
  'Tối đa 3 deck lưu trong trình duyệt',
  'Chế độ Prompt-Only (không cần API key)',
  '3 chủ đề nền tảng (Obsidian, Warm Paper, Slate)',
  'Chuyển cảnh cơ bản: None, Fade, Slide',
  'Watermark nhỏ “Made with MikuPoint” khi trình chiếu / xuất file',
];

const PRO_ITEMS = [
  'Không giới hạn deck & zero watermark',
  'BYOK trực tiếp: Gemini, Claude, OpenAI, Custom endpoint',
  'Morph / Magic Move + Zoom & full animation controls',
  'Interactive Slide Blocks: Map SVG, Before/After, Quiz lớp học',
  'Xuất HTML độc lập & Print-to-PDF sạch đẹp',
  'Gói chủ đề độc quyền “Nhà tôi có 5 nàng dâu” (5 nhân vật)',
];

export function PricingModal({
  open,
  onClose,
  settings,
  onSaveSettings,
  highlightFeature,
}: PricingModalProps) {
  if (!open) return null;

  const isYearly = settings.billingCycle === 'yearly';
  const highlighted = highlightFeature ? FEATURE_DESCRIPTIONS[highlightFeature] : null;

  const togglePro = () => {
    onSaveSettings({ ...settings, isPro: !settings.isPro });
  };

  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="animate-ui-pop-in max-h-[92vh] w-full max-w-[760px] overflow-y-auto rounded-2xl border border-white/10 bg-[#1a1a18] shadow-2xl">
        {/* Top bar */}
        <div className="flex items-start justify-between border-b border-white/10 px-6 py-5">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full border border-[#d97757]/30 bg-[#d97757]/10 px-2.5 py-0.5 text-[11px] font-semibold text-[#eab19c]">
              <Sparkles className="h-3 w-3" />
              <span>MikuPoint Pro</span>
            </div>
            <h2 className="mt-2.5 font-display text-[28px] font-semibold leading-tight text-[#f3f1ec]">
              {highlighted ? highlighted.title : 'Công cụ tạo slide biên tập — chỉ $2'}
            </h2>
            <p className="mt-1.5 max-w-[560px] text-[13.5px] leading-relaxed text-[#a8a39b]">
              {highlighted
                ? highlighted.subtitle
                : 'Rẻ không tưởng vì không tốn chi phí server AI: bạn dùng API key riêng (BYOK) hoặc Prompt-Only Mode. Mọi thứ chạy 100% trên trình duyệt.'}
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

        {/* Billing switch + Demo Toggle */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-6 pt-5">
          <div className="inline-flex rounded-xl border border-white/10 bg-[#131312] p-1">
            <button
              onClick={() => onSaveSettings({ ...settings, billingCycle: 'monthly' })}
              className={`rounded-lg px-3.5 py-1.5 text-[12.5px] font-medium transition ${
                !isYearly ? 'bg-white/10 text-[#f3f1ec]' : 'text-[#8e8980] hover:text-[#f3f1ec]'
              }`}
            >
              $2 / tháng
            </button>
            <button
              onClick={() => onSaveSettings({ ...settings, billingCycle: 'yearly' })}
              className={`flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-[12.5px] font-medium transition ${
                isYearly ? 'bg-white/10 text-[#f3f1ec]' : 'text-[#8e8980] hover:text-[#f3f1ec]'
              }`}
            >
              <span>$2 / năm</span>
              <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-300">
                Ưu đãi sớm
              </span>
            </button>
          </div>

          {/* Mock preview toggle */}
          <button
            onClick={togglePro}
            className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-[12.5px] font-medium transition ${
              settings.isPro
                ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                : 'border-white/10 bg-white/5 text-[#d7d3cb] hover:bg-white/10'
            }`}
          >
            {settings.isPro ? (
              <ToggleRight className="h-4 w-4 text-emerald-400" />
            ) : (
              <ToggleLeft className="h-4 w-4 text-[#8e8980]" />
            )}
            <span>Toggle Pro Preview: {settings.isPro ? 'ON' : 'OFF'}</span>
          </button>
        </div>

        {/* Plans grid */}
        <div className="grid gap-4 p-6 sm:grid-cols-2">
          {/* Free */}
          <div className="flex flex-col rounded-2xl border border-white/10 bg-[#141413] p-5">
            <div className="text-[13px] font-semibold text-[#b8b3aa]">Free</div>
            <div className="mt-2 flex items-baseline gap-1.5">
              <span className="font-display text-[36px] font-semibold text-[#f3f1ec]">$0</span>
              <span className="text-[13px] text-[#7e7971]">mãi mãi</span>
            </div>
            <p className="mt-1.5 text-[12.5px] text-[#8a857d]">
              Đủ dùng để soạn bài học và thuyết trình cá nhân hằng ngày.
            </p>
            <ul className="mt-5 flex-1 space-y-2.5 text-[13px] text-[#c7c3bc]">
              {FREE_ITEMS.map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#7e7971]" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
            <button
              onClick={() => {
                onSaveSettings({ ...settings, isPro: false });
                onClose();
              }}
              className="mt-6 w-full rounded-xl border border-white/10 bg-white/5 py-2.5 text-[13px] font-medium text-[#d7d3cb] transition hover:bg-white/10"
            >
              {!settings.isPro ? 'Đang sử dụng gói Free' : 'Chuyển về Free'}
            </button>
          </div>

          {/* Pro */}
          <div className="relative flex flex-col overflow-hidden rounded-2xl border border-[#d97757]/45 bg-gradient-to-b from-[#261f1b] to-[#171614] p-5">
            <div className="flex items-center justify-between">
              <span className="text-[13px] font-semibold text-[#f2b59e]">Pro Studio</span>
              <span className="rounded-full bg-[#d97757]/20 px-2 py-0.5 text-[10.5px] font-semibold text-[#f2b59e]">
                BYOK & No Watermark
              </span>
            </div>
            <div className="mt-2 flex items-baseline gap-1.5">
              <span className="font-display text-[36px] font-semibold text-[#f3f1ec]">$2</span>
              <span className="text-[13px] text-[#b8b3aa]">/ {isYearly ? 'năm' : 'tháng'}</span>
            </div>
            <p className="mt-1.5 text-[12.5px] text-[#c5bbb2]">
              Giá cực mềm vì bạn tự giữ key & quota — không phụ thuộc chi phí token server.
            </p>
            <ul className="mt-5 flex-1 space-y-2.5 text-[13px] text-[#efeae2]">
              {PRO_ITEMS.map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#d97757]" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
            <button
              onClick={() => {
                onSaveSettings({ ...settings, isPro: true });
                onClose();
              }}
              className="mt-6 w-full rounded-xl bg-[#d97757] py-2.5 text-[13.5px] font-semibold text-[#141413] transition hover:bg-[#e38768]"
            >
              {settings.isPro ? 'Đang bật Pro Preview ✓' : `Dùng thử Pro ($2/${isYearly ? 'năm' : 'tháng'})`}
            </button>
          </div>
        </div>

        {/* Quint Pack preview strip */}
        <div className="border-t border-white/10 bg-[#141413]/70 px-6 py-4">
          <div className="flex items-center justify-between text-[12px] text-[#a8a39b]">
            <span className="font-medium text-[#e5e1d8]">
              Gói chủ đề độc quyền: “Nhà tôi có 5 nàng dâu”
            </span>
            <span className="text-[11px] text-[#7e7971]">Mở khóa cùng Pro</span>
          </div>
          <div className="mt-3 grid grid-cols-5 gap-2">
            {QUINT_THEMES.map((qt) => (
              <div
                key={qt.id}
                className="flex flex-col items-center gap-1.5 rounded-xl border border-white/10 p-2.5 text-center"
                style={{ backgroundColor: qt.bg, color: qt.text }}
              >
                <QuintMotif motif={qt.motif} color={qt.accent} size={18} />
                <span className="text-[11px] font-semibold leading-none">{qt.name}</span>
                <div className="mt-0.5 flex gap-1">
                  {qt.previewSwatches.slice(0, 3).map((sw, idx) => (
                    <span
                      key={idx}
                      className="h-2 w-2 rounded-full border border-black/15"
                      style={{ backgroundColor: sw }}
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
