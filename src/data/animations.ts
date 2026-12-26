import { EmphasisType, EntranceType, ExitType, TransitionType } from '../types/deck';

export interface EntranceOption {
  id: EntranceType;
  label: string;
  hint: string;
}

export interface TransitionOption {
  id: TransitionType;
  label: string;
  hint: string;
  isPro?: boolean;
}

export const ENTRANCES: EntranceOption[] = [
  { id: 'none', label: 'Không có', hint: 'Phần tử hiện ngay lập tức' },
  { id: 'fade-in', label: 'Fade In — Mờ dần', hint: 'Mờ dần xuất hiện' },
  { id: 'fade-up', label: 'Fade Up — Trượt lên', hint: 'Trượt lên nhẹ nhàng' },
  { id: 'blur-up', label: 'Blur Up — Kiểu Apple Hero', hint: 'Mờ + trượt lên, lấy nét' },
  { id: 'blur-scale', label: 'Blur Scale — Lấy nét sâu', hint: 'Phóng nhẹ rồi rõ dần' },
  { id: 'float-in', label: 'Float In — Nổi nhẹ nghiêng', hint: 'Nổi lên kèm góc nghiêng nhẹ' },
  { id: 'mask-reveal', label: 'Mask Reveal — Mở màn', hint: 'Mở dần từ dưới lên' },
  { id: 'slide-left', label: 'Slide Left — Từ phải sang', hint: 'Trượt vào từ bên phải' },
  { id: 'slide-right', label: 'Slide Right — Từ trái sang', hint: 'Trượt vào từ bên trái' },
  { id: 'scale-in', label: 'Scale In — Phóng nhẹ', hint: 'Phóng nhẹ từ 91%' },
  { id: 'pop', label: 'Pop — Bật nảy lò xo', hint: 'Bật nảy nhẹ kiểu lò xo' },
  { id: 'word-roll', label: 'Word Roll — Tiêu đề hiện từng từ', hint: 'Từng từ trồi lên (tiêu đề)' },
  { id: 'count-up', label: 'Count Up — Đếm số liệu', hint: 'Số đếm tăng dần (dữ liệu)' },
  { id: 'flip-in', label: 'Flip In — Lật 3D', hint: 'Lật vào theo trục dọc' },
  { id: 'tilt-in', label: 'Tilt In — Nghiêng 3D', hint: 'Nghiêng vào từ trên xuống' },
  { id: 'zoom-out', label: 'Zoom Out — Thu nhỏ về khung', hint: 'Thu nhỏ về kích thước thật' },
  { id: 'drop-in', label: 'Drop In — Rơi từ trên xuống', hint: 'Rơi xuống kèm nảy nhẹ' },
  { id: 'wipe-up', label: 'Wipe Up — Mở từ dưới lên', hint: 'Lộ dần từ dưới lên' },
  { id: 'rise-blur', label: 'Rise Blur — Trồi lên rõ dần', hint: 'Trượt lên + mờ dần lấy nét (GPU)' },
  { id: 'clip-reveal-left', label: 'Clip Reveal Left — Mở từ trái', hint: 'Lộ dần từ trái sang (clip-path)' },
  { id: 'clip-reveal-up', label: 'Clip Reveal Up — Mở từ dưới', hint: 'Lộ dần từ dưới lên (clip-path)' },
  { id: 'pop-soft', label: 'Pop Soft — Bật nhẹ', hint: 'Phóng nhẹ êm ái' },
  { id: 'zoom-out-settle', label: 'Zoom Out Settle — Lắng về khung', hint: 'Thu nhẹ về kích thước thật' },
];

export interface EmphasisOption {
  id: EmphasisType;
  label: string;
  hint: string;
}

export interface ExitOption {
  id: ExitType;
  label: string;
  hint: string;
}

export const EMPHASES: EmphasisOption[] = [
  { id: 'none', label: 'Không có', hint: 'Phần tử đứng yên' },
  { id: 'float-gentle', label: 'Float Gentle — Nổi nhẹ', hint: 'Nhấp nhô chậm, tinh tế' },
  { id: 'pulse-soft', label: 'Pulse Soft — Nhịp nhẹ', hint: 'Phóng to thu nhỏ rất nhẹ' },
  { id: 'glow-breathe', label: 'Glow Breathe — Sáng nhẹ', hint: 'Độ sáng/opacity thở đều' },
  { id: 'shake-soft', label: 'Shake Soft — Rung nhẹ', hint: 'Rung ngang nhẹ thu hút chú ý' },
  { id: 'shimmer', label: 'Shimmer — Lấp lánh', hint: 'Ánh sáng quét ngang qua' },
];

export const EXITS: ExitOption[] = [
  { id: 'none', label: 'Không có', hint: 'Biến mất cùng chuyển cảnh' },
  { id: 'fade-down-out', label: 'Fade Down Out — Mờ xuống', hint: 'Mờ dần và trượt xuống' },
  { id: 'scale-out-soft', label: 'Scale Out Soft — Thu nhẹ', hint: 'Thu nhỏ mờ dần' },
  { id: 'slide-right-out', label: 'Slide Right Out — Trượt phải', hint: 'Trượt sang phải rồi mất' },
  { id: 'blur-out', label: 'Blur Out — Mờ nhòe', hint: 'Nhòe dần rồi biến mất' },
  { id: 'wipe-down-out', label: 'Wipe Down Out — Khép xuống', hint: 'Khép dần từ trên xuống (clip-path)' },
];

export type StaggerMode = 'left-right' | 'top-bottom' | 'hero-first';

export const STAGGER_PRESETS: { id: StaggerMode; label: string; hint: string }[] = [
  { id: 'left-right', label: 'Trái → Phải', hint: 'Theo trục X' },
  { id: 'top-bottom', label: 'Trên → Dưới', hint: 'Theo trục Y' },
  { id: 'hero-first', label: 'Hero trước', hint: 'Tiêu đề lớn nhất lên trước' },
];

/** Order element ids for reveal sequences. */
export function staggerOrder(
  elements: { id: string; x: number; y: number; w: number; h: number; type?: string }[],
  mode: StaggerMode
): string[] {
  const list = [...elements];
  if (mode === 'left-right') list.sort((a, b) => a.x - b.x || a.y - b.y);
  else if (mode === 'top-bottom') list.sort((a, b) => a.y - b.y || a.x - b.x);
  else if (mode === 'hero-first') {
    const score = (e: { w: number; h: number; type?: string }) =>
      (e.type === 'text' ? 1e6 : 0) + e.w * e.h;
    list.sort((a, b) => score(b) - score(a));
  }
  return list.map((e) => e.id);
}

export const ENTRANCE_DURATION_PRESETS: { label: string; ms: number }[] = [
  { label: 'Fast 0.3s', ms: 300 },
  { label: 'Normal 0.55s', ms: 550 },
  { label: 'Slow 0.85s', ms: 850 },
];

export function emphasisOption(id: EmphasisType | undefined): EmphasisOption {
  return EMPHASES.find((e) => e.id === (id || 'none')) ?? EMPHASES[0];
}

export function exitOption(id: ExitType | undefined): ExitOption {
  return EXITS.find((e) => e.id === (id || 'none')) ?? EXITS[0];
}

export const TRANSITIONS: TransitionOption[] = [
  { id: 'none', label: 'Không', hint: 'Chuyển trang tức thì' },
  { id: 'fade', label: 'Mờ dần', hint: 'Hòa tan mềm mại' },
  { id: 'slide', label: 'Trượt', hint: 'Trượt ngang theo hướng đi' },
  { id: 'zoom', label: 'Thu phóng', hint: 'Phóng nhẹ khi vào trang', isPro: true },
  { id: 'blur', label: 'Blur Reveal', hint: 'Mờ ảo rồi lấy nét', isPro: true },
  { id: 'push3d', label: 'Push 3D', hint: 'Đẩy 3D xoay nhẹ', isPro: true },
  { id: 'curtain', label: 'Curtain', hint: 'Mở màn từ trái sang', isPro: true },
  { id: 'parallax', label: 'Parallax', hint: 'Lướt theo con trỏ chuột', isPro: true },
  { id: 'morph', label: 'Morph', hint: 'Biến hình phần tử cùng Morph ID', isPro: true },
];

/** Fast-access presets surfaced on the floating quick-animation dock in the editor. */
export const QUICK_ENTRANCE_PRESETS: { id: EntranceType; label: string }[] = [
  { id: 'none', label: 'Không' },
  { id: 'fade-up', label: 'Trượt lên' },
  { id: 'blur-up', label: 'Mờ nét' },
  { id: 'scale-in', label: 'Phóng nhẹ' },
  { id: 'pop', label: 'Bật nảy' },
  { id: 'word-roll', label: 'Từng từ' },
  { id: 'flip-in', label: 'Lật 3D' },
  { id: 'rise-blur', label: 'Trồi mờ' },
  { id: 'clip-reveal-up', label: 'Mở dưới' },
  { id: 'pop-soft', label: 'Bật nhẹ' },
];

export const QUICK_TRANSITION_PRESETS: { id: TransitionType; label: string }[] = [
  { id: 'none', label: 'Không' },
  { id: 'fade', label: 'Mờ dần' },
  { id: 'slide', label: 'Trượt' },
  { id: 'zoom', label: 'Zoom' },
  { id: 'blur', label: 'Blur' },
  { id: 'morph', label: 'Morph' },
];

export function entranceOption(id: EntranceType | undefined): EntranceOption {
  return ENTRANCES.find((e) => e.id === (id || 'none')) ?? ENTRANCES[0];
}

export function entranceLabel(id: EntranceType | undefined): string {
  return entranceOption(id).label.split(' — ')[0];
}

export function transitionOption(id: TransitionType | undefined): TransitionOption {
  return TRANSITIONS.find((t) => t.id === (id || 'fade')) ?? TRANSITIONS[1];
}

export function transitionLabel(id: TransitionType | undefined): string {
  return transitionOption(id).label;
}

export function transitionIsPro(id: TransitionType): boolean {
  return Boolean(TRANSITIONS.find((t) => t.id === id)?.isPro);
}
