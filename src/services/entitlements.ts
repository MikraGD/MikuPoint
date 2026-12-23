import { AppSettings } from '../types/deck';

export const FREE_DECK_LIMIT = 3;

export type ProFeature =
  | 'unlimited-decks'
  | 'byok-ai'
  | 'morph-transitions'
  | 'zoom-transitions'
  | 'interactive-blocks'
  | 'quint-themes'
  | 'quint-cursor'
  | 'clean-export';

export function hasProFeature(settings: AppSettings, _feature: ProFeature): boolean {
  return Boolean(settings.isPro);
}

export function canCreateNewDeck(settings: AppSettings, currentDeckCount: number): boolean {
  if (settings.isPro) return true;
  return currentDeckCount < FREE_DECK_LIMIT;
}

export const FEATURE_DESCRIPTIONS: Record<ProFeature, { title: string; subtitle: string }> = {
  'unlimited-decks': {
    title: 'Không giới hạn số lượng deck',
    subtitle: 'Bản Free lưu tối đa 3 deck. Nâng cấp Pro ($2) để tạo và lưu trữ không giới hạn.',
  },
  'byok-ai': {
    title: 'Tạo slide trực tiếp bằng API Key (BYOK)',
    subtitle: 'Gọi trực tiếp Gemini, Claude, OpenAI hoặc endpoint tương thích ngay từ trình duyệt.',
  },
  'morph-transitions': {
    title: 'Hiệu ứng Morph / Magic Move',
    subtitle: 'Chuyển động mượt mà giữa các phần tử cùng ID qua nhiều slide liên tiếp.',
  },
  'zoom-transitions': {
    title: 'Hiệu ứng chuyển cảnh Zoom & nâng cao',
    subtitle: 'Mở khóa toàn bộ hiệu ứng chuyển slide điện ảnh và điều khiển hoạt ảnh chi tiết.',
  },
  'interactive-blocks': {
    title: 'Interactive Slide Blocks',
    subtitle: 'Thêm Bản đồ SVG tương tác, Thanh trượt Trước/Sau và Quiz lớp học chỉ với 1 cú nhấp.',
  },
  'quint-themes': {
    title: 'Gói chủ đề “Nhà tôi có 5 nàng dâu”',
    subtitle: 'Mở khóa 5 bộ màu & typography độc quyền: Ichika, Nino, Miku, Yotsuba và Itsuki.',
  },
  'quint-cursor': {
    title: 'Con trỏ trình chiếu “5 chị em”',
    subtitle: 'Mở khóa hiệu ứng vòng sáng & con trỏ mang dấu ấn riêng của từng chị em Nakano khi trình chiếu.',
  },
  'clean-export': {
    title: 'Xuất HTML & Print-to-PDF không watermark',
    subtitle: 'Bản xuất sạch chuyên nghiệp, sẵn sàng gửi học sinh, khách hàng hoặc in ấn.',
  },
};
