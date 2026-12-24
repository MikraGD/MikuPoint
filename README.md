# MikuPoint — AI Presentation Studio

Lightweight, editorial, static web-based AI presentation studio (16:9 `1280×720` virtual stage). Zero backend required — deployable directly on **Cloudflare Pages**.

## Features

- **Claude-Web Chat Home & Warm Sidebar**: warm cream/charcoal palette (`#FAF9F5` / `#F0EEE6` light, `#262624` / `#1F1E1D` dark, terracotta `#D97757` accent), serif time-based greeting (*Lora*), 5-sister narrator selector, rounded prompt composer with inline `+` import trigger, options popover (audience, slide count, interactive blocks), model/provider selector (**Prompt-Only Mode**, Gemini, Claude, OpenAI, Custom OpenAI-compatible endpoint), starter prompt chips, collapsible sidebar with search and expanded recent decks, and Light / Dark studio toggle.
- **PowerPoint × Canva 16:9 Canvas Editor & Presenter**: top header bar (Back to Chat, inline title, saved indicator, Undo/Redo, Import HTML, Export, Present) paired with a compact icon-over-label **Ribbon** (Insert Text/Shape/Image/Chart/Timeline/Map/Compare/Quiz, Animation Library, Layout Picker, Duplicate/Delete Slide, Preview, Ask AI). Supports inline `contenteditable` editing (caret-safe for Vietnamese diacritics), drag-to-move, 8-point resize handles, smart snap guides, slide thumbnail reordering & duplication, right-hand Inspector (Vietnamese fonts: `Be Vietnam Pro`, `Lora`, `Playfair Display`), Morph / Magic Move GPU FLIP transitions, entrance animations, and full **Light / Dark studio parity**.
- **Fast Animation Dock & Full Library Modal**: a floating quick-animation dock sits above the canvas and switches context automatically — showing one-click **entrance presets** (*Không, Trượt lên, Mờ nét, Phóng nhẹ, Bật nảy, Từng từ, Lật 3D*) when an element is selected, or **slide transition presets** (*Không, Mờ dần, Trượt, Zoom, Blur, Morph* with Pro gating) when none is selected. Includes a pinned **Replay (`R`)** button and **Tất cả** button to open the full Animation Library modal (`src/components/modals/AnimationPickerModal.tsx`) with live hover/click preview tiles for all 18 entrances & 9 transitions, delay/duration sliders, and one-click *Áp dụng cho mọi phần tử / mọi slide*.
- **Slide Layout Library (20 layouts)**: Cover, **Hero Photo** (full-bleed photo + dark gradient shade + word-by-word title), Section, Statement, 3 Points, Two Columns, Big Number, Quote, **Photo Split Right / Left**, **Arch Number** (count-up numeral + capsule photo), **Photo Overlay**, **Photo Top + 3 Columns**, **Problem – Solution**, **Gallery**, Chart, Timeline, Quiz (Pro), Closing and Blank — each rendered live in the current theme as a miniature 16:9 preview. Insert a new slide from any layout or swap the current slide's layout (undoable).
- **Editorial Photo-Split Style**: the layout library, the AI prompt template and the HTML importer all share the same magazine language as the sample *Lớp 7/3* deck — curated Unsplash photography with rounded corners, hairline bullet dividers, serif display headings with the `word-roll` reveal, `count-up` statistics and CSS-gradient shades over full-bleed images.
- **Data Blocks (self-contained, no chart library)**: horizontal **Bar Chart** and **Timeline** blocks with staggered reveal animations, plus inline editors in the Inspector for titles, units, items, values and milestones. Both render identically in the editor, presenter, thumbnails and exported HTML.
- **Contextual AI Editing & Custom Interactive Blocks**: select any text element to open the floating **Sửa bằng AI** popover (quick chips *Ngắn hơn / Hay hơn / Đổi thành 3 ý* + free-form request); the Inspector also offers slide-level AI rewriting and theme-aware edits. The **Tương tác AI** ribbon button generates a self-contained HTML/CSS/JS interactive block (flip cards, drag-to-match, comparison slider…) wrapped in a sandboxed `iframe srcdoc` that stays editable, movable, exportable and interactive when selected. Works directly via BYOK when Pro + API Key are available, otherwise copies a context-rich prompt for Prompt-Only Mode.
- **Inline Ask AI Bar & Animated AI Editing Cursor**: a small floating **Ask AI** button on the canvas (or `Ctrl/Cmd+K`) opens an inline bar scoped to the selected element's JSON + theme CSS variables + deck topic, or the whole current slide when nothing is selected. Quick chips (**Shorten**, **Make punchier**, **VI ↔ EN**, **Bullets**, **Fix layout**) or free-form prompts make Miku AI return a structured operation array (`updateText`, `restyle`, `move`, `resize`, `insert`, `delete`) instead of rewriting the whole slide. A single `pointer-events: none` overlay (`#ai-cursor`) glides sequentially between targets with an accent highlight, word-by-word text reveal and animated move/resize ghosts, then parks and fades out; a floating **Stop** button (or `Esc`) skips the rest of the animation instantly. Edits take one undo snapshot, so a single `Ctrl+Z` reverts the whole AI pass while drag, resize, selection, undo/redo and interactive iframes keep working.
- **Presenter Cockpit**: press `N` while presenting to open notes alongside a live **next-slide preview** (click to jump), a pausable **presentation timer** (`T`), a per-slide timer, and total progress. Also: Slide TOC drawer (`M`), auto-play 12s per slide (`A`), touch swipe, deep links (`#n`), Grid Overview (`G`), Blackout (`B`), replay (`R`), Home/End, laser/spotlight/Quint cursor modes (`L`), and progress bar. Headings roll in word-by-word, statistics count up, photos get a slow Ken Burns settle, and the **Quiz block supports multiple questions** with live score, "Câu tiếp theo" / "Chơi lại" and confetti.
- **Standalone HTML & Print-to-PDF Export**: the exported file is a full player with the same experience as the sample editorial deck — bottom control bar (TOC, prev/next, slide counter, auto-play, notes, laser pointer, fullscreen, timer), notes panel, grid overview, blackout mode, hash routing, keyboard + touch swipe, progress bar and print mode. It replays entrance animations and slide transitions (fade, slide, zoom, blur, push 3D, curtain, parallax; Morph falls back to a zoom reveal), renders all blocks (map, compare slider with custom scenes, multi-question quiz with score & confetti, chart, timeline) and embeds the deck JSON (`<script id="mikupoint-deck">`) for re-import.
- **Import HTML / JSON Decks**: import MikuPoint `.json` / `.html` exports or paste raw AI output — and standalone editorial HTML decks like the sample *Lớp 7/3* file (`.hero`, `.full-R/.full-L`, `.lay-arch`, `.lay-over`, `.lay-top`, `.cols`, `.vs`, `.gal`, `.quiz`, `.cmp`, inline SVG maps, `<aside>` speaker notes) are converted client-side into fully editable 14-slide decks with notes, images, interactive compare scenes, quiz questions and theme detection.
- **Freemium & $2 Pro Plan** (client-side feature flag + mock Toggle Pro Preview switch): Free plan (3 decks, Prompt-Only, basic transitions, subtle watermark) vs Pro plan ($2/mo or $2/yr — unlimited decks, BYOK direct API calls, Morph/Zoom, Interactive Slide Blocks, clean HTML/PDF export, and the exclusive **Nhà tôi có 5 nàng dâu** theme pack: Ichika, Nino, Miku, Yotsuba, Itsuki).
- **Preloaded Demos**:
  1. `Địa lí 7: Đông Nam Á` (Morph + clickable SVG Map + Before/After Slider + Classroom Quiz)
  2. `Nhà tôi có 5 nàng dâu — Themes` (5-character theme showcase & quick switcher)

## Local Development

```bash
npm install
npm run dev
```

## Deploy to Cloudflare Pages

1. Build the static bundle:
   ```bash
   npm run build
   ```
2. Deploy `dist/` via Cloudflare Pages Git integration (build command: `npm run build`, output directory: `dist`) or Wrangler:
   ```bash
   npx wrangler pages deploy dist --project-name=mikupoint
   ```

`public/_headers` and `public/_redirects` are included for clean SPA routing and security headers.
