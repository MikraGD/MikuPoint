import { EntranceType, TransitionType } from '../types/deck';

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
];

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
