import { PromptRequest } from '../types/deck';
import { EMPHASES, ENTRANCES, EXITS } from './animations';
import { getTheme } from './themes';

export interface StarterChip {
  id: string;
  label: string;
  topic: string;
  audience: string;
  slideCount: number;
  themeId: PromptRequest['themeId'];
  includeInteractive: boolean;
}

export const STARTER_CHIPS: StarterChip[] = [
  {
    id: 'dia-li-7',
    label: 'Bài thuyết trình Địa lí 7',
    topic: 'Đặc điểm tự nhiên, khí hậu nhiệt đới gió mùa và tài nguyên biển của khu vực Đông Nam Á',
    audience: 'Học sinh lớp 7',
    slideCount: 6,
    themeId: 'warm-paper',
    includeInteractive: true,
  },
  {
    id: 'startup-pitch',
    label: 'Pitch Deck startup',
    topic: 'Gọi vốn Seed cho ứng dụng học ngoại ngữ bằng AI cho học sinh Việt Nam: vấn đề, giải pháp, mô hình kinh doanh và lộ trình',
    audience: 'Nhà đầu tư & Ban giám khảo',
    slideCount: 7,
    themeId: 'obsidian-editorial',
    includeInteractive: false,
  },
  {
    id: 'magazine-style',
    label: 'Slide phong cách tạp chí',
    topic: 'Kiến trúc Đông Dương ở Hà Nội: ký ức, ánh sáng nhiệt đới và cảm hứng thiết kế đương đại',
    audience: 'Sinh viên thiết kế & đại chúng',
    slideCount: 5,
    themeId: 'warm-paper',
    includeInteractive: false,
  },
  {
    id: 'history-miku',
    label: 'Ôn tập Lịch sử ngắn gọn',
    topic: 'Chiến thắng Điện Biên Phủ 1954: bối cảnh, diễn biến 3 đợt và ý nghĩa lịch sử',
    audience: 'Học sinh lớp 9 ôn thi',
    slideCount: 6,
    themeId: 'slate-minimal',
    includeInteractive: true,
  },
];

export function buildJsonSchemaSnippet(themeId: PromptRequest['themeId']): string {
  const theme = getTheme(themeId);
  return `{
  "title": "Tiêu đề ngắn gọn (tiếng Việt có dấu đầy đủ)",
  "subtitle": "Phụ đề 1 câu súc tích",
  "themeId": "${theme.id}",
  "slides": [
    {
      "id": "s1",
      "title": "Bìa",
      "background": "${theme.bg}",
      "transition": "fade",
      "notes": "Lời chào và giới thiệu ngắn 2-3 câu cho người thuyết trình.",
      "elements": [
        {
          "id": "cover-photo",
          "type": "image",
          "x": 0, "y": 0, "w": 1280, "h": 720,
          "imageQuery": "mô tả ngắn bằng tiếng Anh về ảnh cần tìm, ví dụ: african savanna landscape",
          "src": "",
          "alt": "Mô tả ảnh bằng tiếng Việt",
          "objectFit": "cover",
          "borderRadius": 0
        },
        {
          "id": "cover-shade",
          "type": "shape",
          "x": 0, "y": 0, "w": 1280, "h": 720,
          "background": "linear-gradient(90deg, rgba(12,18,14,0.96) 0%, rgba(12,18,14,0.84) 44%, rgba(12,18,14,0.2) 100%)",
          "borderRadius": 0,
          "entrance": "fade-in"
        },
        {
          "id": "hero-kicker",
          "type": "text",
          "x": 84, "y": 128, "w": 640, "h": 28,
          "text": "BÀI THUYẾT TRÌNH · 2026",
          "fontFamily": "${theme.bodyFont}",
          "fontSize": 14, "fontWeight": 600, "letterSpacing": 2.4,
          "color": "${theme.accent}",
          "entrance": "fade-up"
        },
        {
          "id": "hero-title",
          "morphId": "hero-title",
          "type": "text",
          "x": 84, "y": 172, "w": 780, "h": 232,
          "text": "Tiêu đề chính\\ncủa bài thuyết trình",
          "fontFamily": "${theme.headingFont}",
          "fontSize": 60, "fontWeight": 600, "lineHeight": 1.18,
          "color": "#ffffff",
          "entrance": "word-roll"
        },
        {
          "id": "hero-lead",
          "type": "text",
          "x": 84, "y": 424, "w": 620, "h": 92,
          "text": "Một câu phụ đề ngắn gọn, súc tích nêu bật thông điệp chính.",
          "fontFamily": "${theme.bodyFont}",
          "fontSize": 21, "lineHeight": 1.6,
          "color": "rgba(255,255,255,0.82)",
          "entrance": "fade-up", "entranceDelay": 200
        }
      ]
    },
    {
      "id": "s2",
      "title": "Ảnh chia phải",
      "background": "${theme.bg}",
      "transition": "blur",
      "notes": "Lời dẫn cho phần nội dung đầu tiên (2-3 câu).",
      "elements": [
        {
          "id": "split-photo",
          "type": "image",
          "x": 756, "y": 24, "w": 500, "h": 640,
          "imageQuery": "mô tả ngắn bằng tiếng Anh về ảnh cần tìm",
          "src": "",
          "alt": "Mô tả ảnh",
          "borderRadius": 28, "objectFit": "cover",
          "entrance": "blur-scale"
        },
        {
          "id": "split-kicker",
          "type": "text",
          "x": 64, "y": 96, "w": 652, "h": 26,
          "text": "PHẦN 01 · NỘI DUNG",
          "fontFamily": "${theme.bodyFont}",
          "fontSize": 13, "fontWeight": 600, "letterSpacing": 2.3,
          "color": "${theme.accent}",
          "entrance": "fade-up"
        },
        {
          "id": "split-title",
          "type": "text",
          "x": 64, "y": 130, "w": 652, "h": 112,
          "text": "Tiêu đề nội dung\\ncủa phần này",
          "fontFamily": "${theme.headingFont}",
          "fontSize": 42, "fontWeight": 600, "lineHeight": 1.2,
          "color": "${theme.text}",
          "entrance": "word-roll"
        },
        {
          "id": "split-line-1",
          "type": "shape",
          "x": 64, "y": 262, "w": 652, "h": 1,
          "background": "${theme.border}",
          "entrance": "fade-up"
        },
        {
          "id": "split-item-1",
          "type": "text",
          "x": 64, "y": 275, "w": 652, "h": 76,
          "text": "Ý thứ nhất: một câu ngắn gọn, giàu hình ảnh.",
          "fontFamily": "${theme.bodyFont}",
          "fontSize": 20, "lineHeight": 1.5,
          "color": "${theme.text}",
          "entrance": "fade-up", "entranceDelay": 140
        }
      ]
    }
  ]
}`;
}

export function buildHighCraftPrompt(req: PromptRequest): string {
  const theme = getTheme(req.themeId);
  const entranceIds = ENTRANCES.filter((e) => e.id !== 'none')
    .map((e) => `"${e.id}"`)
    .join(' | ');
  const isVietnamese = /[ăâđêôơưàảãáạằẳẵắặầẩẫấậèẻẽéẹềểễếệìỉĩíịòỏõóọồổỗốộờởỡớợùủũúụừửữứựỳỷỹýỵ]/i.test(
    `${req.topic} ${req.audience}`
  );
  const interactiveClause = req.includeInteractive
    ? `\n- Include at least 1 interactive block slide (element type "interactive-quiz" with quizData: { badge, question, options:[{id,label,text}], correctId, explanation, questions?: [{ question, options:[{id,label,text}], correctId, explanation }] } — use "questions" for a multi-question round with live score). Optionally use "interactive-compare" (compareData: { title, beforeLabel, afterLabel, beforeCaption, afterCaption, beforeYear, afterYear, theme: "forest" }) or "interactive-map" (mapData: { title, subtitle, regions:[{id:"vn", name, capital, area, population, highlight}] }) when geographically relevant (supported region ids: th, vn, ph, sg, id).`
    : '';

  return `Bạn là một giám đốc nghệ thuật & thiết kế slide theo phong cách tạp chí biên tập (editorial), chuyên làm slide cho lớp học chiếu máy chiếu.
Hãy tạo một bộ slide thuyết trình **${req.slideCount} trang** trên khung 16:9 ảo **1280 × 720px**, trả về **DUY NHẤT một khối JSON hợp lệ** (không kèm giải thích, nhận xét hay chữ nào ngoài khối JSON).

CHỦ ĐỀ: ${req.topic}
ĐỐI TƯỢNG: ${req.audience}
THEME & BẢNG MÀU BẮT BUỘC (${theme.name}):
- background: ${theme.bg}
- surface: ${theme.surface}
- text: ${theme.text}
- textMuted: ${theme.textMuted}
- accent: ${theme.accent}
- accentSecondary: ${theme.accentSecondary}
- accentText: ${theme.accentText}
- border: ${theme.border}
- headingFont: "${theme.headingFont}" (hỗ trợ đầy đủ tiếng Việt)
- bodyFont: "${theme.bodyFont}"

PHONG CÁCH BẮT BUỘC — "EDITORIAL PHOTO-SPLIT" (giống bài mẫu Lớp 7/3):
- Mỗi slide nội dung là một trang tạp chí: ảnh lớn bo góc (borderRadius 22–28) + tiêu đề serif lớn + danh sách gạch đầu dòng ngăn bằng đường kẻ mảnh 1px màu ${theme.border}.
- Ảnh dùng element type "image" (objectFit "cover"). ĐIỀN \`imageQuery\` = cụm từ khoá **tiếng Anh, 2–5 từ, cụ thể và đúng chủ đề** (ví dụ: "african savanna acacia", "rice terrace vietnam", "ha long bay"). Để \`src\` là chuỗi rỗng "" — hệ thống sẽ tự tìm ảnh thật khớp với \`imageQuery\`. TUYỆT ĐỐI không dùng picsum.photos, source.unsplash.com, loremflickr hay URL ảnh tự bịa.
- Bìa & trang kết: ảnh tràn viền 0,0,1280,720 + shape lớp phủ tối "linear-gradient(90deg, rgba(12,18,14,0.96) 0%, rgba(12,18,14,0.84) 44%, rgba(12,18,14,0.2) 100%)" + tiêu đề chữ trắng, kicker màu accent.
- Tiêu đề lớn (h1/h2) dùng entrance "word-roll" (hiện từng từ); con số nhấn dùng "count-up"; ảnh dùng "blur-scale" hoặc "blur-up"; gạch đầu dòng dùng "fade-up" với entranceDelay tăng dần 80–120ms.

CÔNG THỨC BỐ CỤC (mỗi slide chọn một công thức khác nhau, TUYỆT ĐỐI không lặp layout):
1. Bìa ảnh toàn màn: image 0,0,1280,720 + shape gradient tối + kicker (13–14px, letterSpacing 2.3, màu accent) + tiêu đề 54–60px trắng "word-roll" + đoạn dẫn 21px + dòng tên diễn giả ở y≈678.
2. Ảnh chia phải / trái: image 756,24,500,640 (hoặc 24,24,500,640) bo góc 28; cột chữ rộng 652 bên còn lại: kicker, tiêu đề 42px "word-roll", 3–4 mục gạch đầu dòng (mỗi mục gồm shape đường kẻ 1px + text 20px, cách nhau ~96px theo trục y).
3. Số lớn + ảnh vòm: text số 200–230px màu accent "count-up" ở trái (x≈56); ảnh vòm 306×604 bo góc 153 ở phải (x=926); cột tiêu đề 42px + 3 mục ở giữa (x=340, rộng 560).
4. Ảnh nền + danh sách: image 0,0,1280,720 + gradient tối "linear-gradient(90deg, rgba(12,18,14,0.96) 42%, rgba(12,18,14,0.22) 100%)" + tiêu đề trắng + 4 mục chữ trắng, đường kẻ rgba(255,255,255,0.25).
5. Ảnh trên + 3 cột: image 24,24,1232,316 bo góc 28; tiêu đề 36px ở y≈394; 3 cột ý chính (x = 64, 456, 848; rộng 360) mỗi cột có đường kẻ + tiêu đề phụ 23px + mô tả 19px.
6. Vấn đề – Giải pháp: hai cột rộng 536px (x=72 và x=672) ngăn bởi đường kẻ dọc x=640; mỗi cột có ảnh 536×118 bo góc 18, tiêu đề 28px (màu accentSecondary / accent) và 4 gạch đầu dòng.
7. Bộ ba ảnh: 3 ảnh 368×310 bo góc 22 (x=72, 456, 840; y=254) + chú thích 18px bên dưới + tiêu đề + đoạn dẫn.
8. Slide dữ liệu / tương tác: dùng element type "chart" (chartData: { badge, title, subtitle, unit, items:[{id,label,value}] }) hoặc "timeline" (timelineData: { badge, title, items:[{id,time,title,description}] }) khi cần biểu đồ hoặc cột mốc.

QUY TẮC NỘI DUNG (máy chiếu lớp học):
1. Viết bằng **${isVietnamese ? 'tiếng Việt' : 'ngôn ngữ mà người dùng đã dùng để mô tả chủ đề'} chuẩn xác, đầy đủ dấu thanh** (nếu là tiếng Việt). Câu ngắn, từ ngữ đời thường, học sinh đọc được từ cuối lớp.
2. Tiêu đề slide ngắn (≤ 8 từ). Mỗi slide chỉ 3–4 gạch đầu dòng, mỗi dòng 1 câu ngắn ≤ 90 ký tự, không nhồi đoạn văn.
3. Cỡ chữ theo bậc rõ ràng: tiêu đề 36–48px, thân bài 28–32px, chú thích 18–20px; không dùng chữ dưới 16px cho nội dung chính.
4. TUYỆT ĐỐI không bịa số liệu, ngày tháng, trích dẫn hay nguồn không có trong chủ đề. Khi cần con số minh hoạ, ghi rõ đó là ví dụ hoặc dùng từ định tính.
5. Chừa lề an toàn 64–72px; các khung chữ (x, y, w, h) không chồng đè nhau; ước lượng mỗi dòng 28–32px chứa khoảng 45–55 ký tự để không bị cắt chữ.
6. Không lặp cùng một công thức bố cục cho 2 slide liền kề — xoay vòng các công thức ở trên.
7. Giữ lại cùng giá trị \`id\` / \`morphId\` cho 2–3 phần tử giữa hai slide liền kề để kích hoạt hiệu ứng **Morph / Magic Move**.
8. Dùng \`transition\` đa dạng kiểu Apple Keynote: "fade", "blur", "push3d", "curtain", "parallax", "zoom", "slide", "morph".
9. Mỗi slide đều có \`notes\` (lời dẫn thuyết trình 2–4 câu tự nhiên cho giáo viên/diễn giả, như phần <aside> trong bài mẫu).
10. Element \`entrance\`: CHỈ chọn trong danh sách ID hợp lệ sau: ${entranceIds}. Không tự bịa ID mới. \`emphasis\`: "none" | "float-gentle" | "pulse-soft" | "glow-breathe" | "shake-soft" | "shimmer" (tuỳ chọn). \`exit\`: "none" | "fade-down-out" | "scale-out-soft" | "slide-right-out" | "blur-out" | "wipe-down-out" (tuỳ chọn).${interactiveClause}
11. Với chữ tối trên nền ảnh, luôn thêm lớp shape gradient tối phía sau để bảo đảm độ tương phản.
12. Chuỗi xuất hiện: dùng \`entranceDelay\` tăng dần 80–120ms giữa các gạch đầu dòng để tạo nhịp kể chuyện.

TỰ KIỂM TRA TRƯỚC KHI TRẢ LỜI (bắt buộc):
- [ ] JSON hợp lệ, không có dấu phẩy thừa, không có chú thích ngoài \`\`\`json ... \`\`\`.
- [ ] Đúng các trường trong schema (title, subtitle, themeId, slides[].elements[]).
- [ ] Mọi \`entrance\` / \`emphasis\` / \`exit\` đều nằm trong danh sách ID hợp lệ ở trên.
- [ ] Không có chữ nào bị cắt hoặc tràn khung; cỡ chữ thân bài 28–32px.
- [ ] Không có số liệu/nguồn bịa đặt.

CẤU TRÚC JSON MẪU:
${buildJsonSchemaSnippet(req.themeId)}

Chỉ trả về JSON hợp lệ trong \`\`\`json ... \`\`\`.`;
}
