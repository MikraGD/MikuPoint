# MikuPoint — AI Presentation Studio

Lightweight, editorial, static web-based AI presentation studio (16:9 `1280×720` virtual stage). Zero backend required — deployable directly on **Cloudflare Pages**.

## Features

- **Minimalist Home / New Chat Screen** (Claude / ChatGPT-inspired): collapsible sidebar, rounded prompt composer, inline model selector (**Prompt-Only Mode**, Gemini, Claude, OpenAI, Custom OpenAI-compatible endpoint), starter prompt chips, and local-only BYOK API key modal.
- **16:9 Canvas Editor & Presenter**: inline `contenteditable` editing (caret-safe for Vietnamese diacritics), drag-to-move, 8-point resize handles, smart snap guides, Undo/Redo, slide thumbnail reordering & duplication, right-hand Inspector (Vietnamese fonts: `Be Vietnam Pro`, `Lora`, `Playfair Display`), Morph / Magic Move GPU FLIP transitions, entrance animations, and full **Light / Dark studio parity**.
- **Slide Layout Library (12 layouts)**: Cover, Section, Statement, 3 Points, Two Columns, Big Number, Quote, Chart, Timeline, Quiz (Pro), Closing and Blank — each rendered live in the current theme as a miniature 16:9 preview. Insert a new slide from any layout or swap the current slide's layout (undoable).
- **Data Blocks (self-contained, no chart library)**: horizontal **Bar Chart** and **Timeline** blocks with staggered reveal animations, plus inline editors in the Inspector for titles, units, items, values and milestones. Both render identically in the editor, presenter, thumbnails and exported HTML.
- **Presenter Cockpit**: press `N` while presenting to open notes alongside a live **next-slide preview** (click to jump), a pausable **presentation timer** (`T`), a per-slide timer, and total progress. Also: Speaker Notes, Grid Overview (`G`), Blackout (`B`), replay (`R`), laser/spotlight/Quint cursor modes (`L`), and progress bar.
- **Standalone HTML & Print-to-PDF Export**: exported HTML replays **entrance animations and slide transitions** (fade, slide, zoom, blur, push 3D, curtain, parallax; Morph falls back to a zoom reveal), renders all blocks (map, compare, quiz, chart, timeline), includes a laser pointer + click ripples, keyboard navigation, fullscreen and an optional print mode.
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
