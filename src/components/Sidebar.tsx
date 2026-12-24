import { useMemo, useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  FolderOpen,
  Globe,
  KeyRound,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Play,
  Search,
  Sparkles,
  SquarePen,
  Sun,
  Trash2,
  X,
} from 'lucide-react';
import { AppSettings, Deck } from '../types/deck';
import { FREE_DECK_LIMIT } from '../services/entitlements';
import { getTheme } from '../data/themes';
import { CHARACTERS, CharacterAvatar } from './ui/CharacterAvatar';

interface SidebarProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  decks: Deck[];
  activeDeckId: string | null;
  activeView: 'home' | 'editor' | 'present';
  settings: AppSettings;
  onGoHome: () => void;
  onNewDeck: () => void;
  onOpenDeck: (id: string) => void;
  onPresentDeck: (id: string) => void;
  onDeleteDeck: (id: string) => void;
  onOpenApiKey: () => void;
  onOpenPricing: () => void;
  onToggleStudioMode: () => void;
}

export function Sidebar({
  collapsed,
  onToggleCollapse,
  decks,
  activeDeckId,
  activeView,
  settings,
  onGoHome,
  onNewDeck,
  onOpenDeck,
  onPresentDeck,
  onDeleteDeck,
  onOpenApiKey,
  onOpenPricing,
  onToggleStudioMode,
}: SidebarProps) {
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [recentsOpen, setRecentsOpen] = useState(true);

  const isLight = settings.studioMode === 'light';
  const charMeta = CHARACTERS[settings.activeCharacter];
  const hasAnyKey = Object.values(settings.providers).some((p) => Boolean(p.apiKey?.trim()));

  const filteredDecks = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return decks;
    return decks.filter(
      (d) =>
        d.title.toLowerCase().includes(q) ||
        (d.subtitle || '').toLowerCase().includes(q) ||
        (d.demoTag || '').toLowerCase().includes(q)
    );
  }, [decks, query]);

  // Claude-web inspired warm sidebar palette (Light + Dark parity)
  const sidebarCls = isLight
    ? 'bg-[#F0EEE6] border-[#E2DED4] text-[#141413]'
    : 'bg-[#1F1E1D] border-[#2F2E2B] text-[#F5F3EE]';
  const navHoverCls = isLight
    ? 'hover:bg-black/[0.055] text-[#3F3C36]'
    : 'hover:bg-white/[0.06] text-[#C9C4BC]';
  const navActiveCls = isLight
    ? 'bg-[#E4E0D5] text-[#141413]'
    : 'bg-[#30302E] text-[#FAF9F5]';
  const subtleCls = isLight ? 'text-[#7A766D]' : 'text-[#8F8B83]';
  const dividerCls = isLight ? 'border-[#E0DCD2]' : 'border-[#2F2E2B]';
  const newBtnCls = isLight
    ? 'border-[#DED9CE] bg-[#FFFDF8] text-[#141413] shadow-[0_1px_2px_rgba(20,20,19,0.05)] hover:border-[#CFC9BC] hover:bg-white'
    : 'border-[#3B3A37] bg-[#2A2927] text-[#FAF9F5] hover:border-[#4B4944] hover:bg-[#30302E]';
  const searchCls = isLight
    ? 'border-[#DED9CE] bg-[#FFFDF8] focus-within:border-[#C9C3B5]'
    : 'border-[#3B3A37] bg-[#262624] focus-within:border-[#55524B]';
  const profileCls = isLight
    ? 'border-[#E0DCD2] bg-[#EAE7DE]/75'
    : 'border-[#33322F] bg-[#262624]';
  const planCls = settings.isPro
    ? isLight
      ? 'border-emerald-700/20 bg-emerald-600/10 text-emerald-800 hover:bg-emerald-600/15'
      : 'border-emerald-400/20 bg-emerald-400/10 text-emerald-300 hover:bg-emerald-400/15'
    : isLight
    ? 'border-[#D97757]/25 bg-[#D97757]/[0.08] text-[#8A4025] hover:bg-[#D97757]/[0.13]'
    : 'border-[#D97757]/30 bg-[#D97757]/12 text-[#F0B49D] hover:bg-[#D97757]/18';
  const themeToggleCls = isLight
    ? 'text-[#6B6860] hover:bg-black/[0.055] hover:text-[#141413]'
    : 'text-[#A6A198] hover:bg-white/[0.07] hover:text-[#FAF9F5]';

  if (collapsed) {
    return (
      <aside
        className={`flex h-full w-[60px] shrink-0 flex-col items-center justify-between border-r py-3 transition-colors ${sidebarCls}`}
      >
        <div className="flex flex-col items-center gap-2">
          <button
            onClick={onGoHome}
            className="rounded-full transition hover:opacity-90"
            title="Trang chủ MikuPoint"
          >
            <CharacterAvatar character={settings.activeCharacter} size={28} ring={false} />
          </button>
          <button
            onClick={onToggleCollapse}
            className={`flex h-9 w-9 items-center justify-center rounded-xl transition ${navHoverCls}`}
            title="Mở thanh bên"
          >
            <PanelLeftOpen className="h-4 w-4" />
          </button>
          <button
            onClick={onNewDeck}
            className={`flex h-9 w-9 items-center justify-center rounded-xl transition ${navHoverCls}`}
            title="Tạo bài mới"
          >
            <SquarePen className="h-4 w-4 text-[#D97757]" />
          </button>
          <button
            onClick={() => {
              onToggleCollapse();
              setSearchOpen(true);
              setRecentsOpen(true);
            }}
            className={`flex h-9 w-9 items-center justify-center rounded-xl transition ${navHoverCls}`}
            title="Tìm bài thuyết trình"
          >
            <Search className="h-4 w-4" />
          </button>
          <button
            onClick={() => {
              onToggleCollapse();
              setRecentsOpen(true);
            }}
            className={`flex h-9 w-9 items-center justify-center rounded-xl transition ${navHoverCls}`}
            title="Bài gần đây"
          >
            <FolderOpen className="h-4 w-4" />
          </button>
        </div>

        <div className="flex flex-col items-center gap-1.5">
          <button
            onClick={onOpenApiKey}
            className={`relative flex h-9 w-9 items-center justify-center rounded-xl transition ${navHoverCls}`}
            title="Cài đặt / API Key"
          >
            <KeyRound className="h-4 w-4" />
            {hasAnyKey && (
              <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-emerald-500" />
            )}
          </button>
          <button
            onClick={onOpenPricing}
            className={`flex h-9 w-9 items-center justify-center rounded-xl transition ${navHoverCls}`}
            title={settings.isPro ? 'Pro Xem thử $2' : 'Nâng cấp Pro ($2)'}
          >
            <Sparkles className="h-4 w-4 text-[#D97757]" />
          </button>
          <button
            onClick={onToggleStudioMode}
            className={`flex h-9 w-9 items-center justify-center rounded-xl transition ${themeToggleCls}`}
            title={isLight ? 'Chuyển sang chế độ Tối' : 'Chuyển sang chế độ Sáng'}
          >
            {isLight ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
          </button>
        </div>
      </aside>
    );
  }

  return (
    <aside
      className={`flex h-full w-[260px] shrink-0 flex-col border-r transition-colors ${sidebarCls}`}
    >
      {/* Brand header */}
      <div className="flex items-center justify-between px-3.5 pb-2.5 pt-4">
        <button
          onClick={onGoHome}
          className="flex items-center gap-2 rounded-lg px-1 py-0.5 text-left transition hover:opacity-85"
          title="MikuPoint — Trò chuyện mới"
        >
          <CharacterAvatar character={settings.activeCharacter} size={25} ring={false} />
          <span className="font-serif text-[19px] font-medium leading-none tracking-[-0.01em]">
            MikuPoint
          </span>
        </button>
        <button
          onClick={onToggleCollapse}
          className={`rounded-lg p-1.5 transition ${navHoverCls}`}
          title="Thu gọn thanh bên"
        >
          <PanelLeftClose className="h-4 w-4" />
        </button>
      </div>

      {/* New presentation — Claude "New chat" energy */}
      <div className="px-3 pb-2">
        <button
          onClick={onNewDeck}
          className={`flex w-full items-center gap-2.5 rounded-xl border px-3 py-2 text-[13px] font-medium transition active:scale-[0.99] ${newBtnCls}`}
          title="Tạo bài thuyết trình trống mới"
        >
          <SquarePen className="h-4 w-4 shrink-0 text-[#D97757]" />
          <span className="whitespace-nowrap">Tạo bài mới</span>
        </button>
      </div>

      {/* Search trigger */}
      <div className="px-3 pb-1">
        <button
          onClick={() => {
            setSearchOpen((v) => !v);
            setRecentsOpen(true);
          }}
          className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-[12.5px] font-medium transition ${
            searchOpen ? navActiveCls : navHoverCls
          }`}
        >
          <Search className="h-4 w-4 shrink-0 opacity-75" />
          <span className="whitespace-nowrap">Tìm bài thuyết trình</span>
        </button>
      </div>

      {searchOpen && (
        <div className="px-3 pb-1.5 pt-1">
          <div
            className={`flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 transition-colors ${searchCls}`}
          >
            <Search className={`h-3.5 w-3.5 shrink-0 ${subtleCls}`} />
            <input
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Lọc theo tên..."
              className="w-full bg-transparent text-[12px] focus:outline-none"
            />
            {query && (
              <button
                onClick={() => setQuery('')}
                className={subtleCls}
                title="Xóa tìm kiếm"
              >
                <X className="h-3 w-3" />
              </button>
            )}
          </div>
        </div>
      )}

      {/* Recents — Claude grouped chat list */}
      <nav className="min-h-0 flex-1 overflow-y-auto px-3 pb-2">
        <button
          onClick={() => setRecentsOpen((v) => !v)}
          className={`flex w-full items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] transition ${subtleCls} ${
            isLight ? 'hover:bg-black/[0.035]' : 'hover:bg-white/[0.04]'
          }`}
        >
          <span className="flex items-center gap-2 whitespace-nowrap">
            <FolderOpen className="h-3.5 w-3.5 shrink-0 opacity-70" />
            <span>Gần đây</span>
          </span>
          <span className="flex shrink-0 items-center gap-1 whitespace-nowrap text-[10.5px] font-medium tracking-normal">
            <span>
              {decks.length}
              {!settings.isPro ? `/${FREE_DECK_LIMIT}` : ''}
            </span>
            {recentsOpen ? (
              <ChevronDown className="h-3.5 w-3.5" />
            ) : (
              <ChevronRight className="h-3.5 w-3.5" />
            )}
          </span>
        </button>

        {recentsOpen && (
          <div className="mt-1 space-y-0.5">
            {filteredDecks.map((deck) => {
              const isActive = activeView === 'editor' && deck.id === activeDeckId;
              const t = getTheme(deck.themeId);
              return (
                <div
                  key={deck.id}
                  className={`group relative flex items-center gap-1 rounded-xl px-2 py-2 transition ${
                    isActive ? navActiveCls : navHoverCls
                  }`}
                >
                  {isActive && (
                    <span className="absolute left-0 top-1/2 h-4 w-[2.5px] -translate-y-1/2 rounded-full bg-[#D97757]" />
                  )}
                  <button
                    onClick={() => onOpenDeck(deck.id)}
                    className="flex min-w-0 flex-1 items-center gap-2 text-left"
                    title={deck.title}
                  >
                    <span
                      className="h-1.5 w-1.5 shrink-0 rounded-full"
                      style={{ backgroundColor: t.accent }}
                    />
                    <span
                      className={`min-w-0 flex-1 truncate text-[12.5px] ${
                        isActive ? 'font-semibold' : 'font-medium'
                      }`}
                    >
                      {deck.title}
                    </span>
                    <span
                      className={`shrink-0 whitespace-nowrap text-[10px] tabular-nums group-hover:hidden ${subtleCls}`}
                    >
                      {deck.slides.length} slide
                    </span>
                  </button>
                  <div className="hidden shrink-0 items-center gap-0.5 group-hover:flex">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onPresentDeck(deck.id);
                      }}
                      className={`rounded-md p-1 transition ${
                        isLight ? 'hover:bg-black/10' : 'hover:bg-white/10'
                      }`}
                      title="Trình chiếu ngay"
                    >
                      <Play className="h-3 w-3 fill-current" />
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeleteDeck(deck.id);
                      }}
                      className="rounded-md p-1 text-rose-500 transition hover:bg-rose-500/15"
                      title="Xóa bài"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              );
            })}

            {filteredDecks.length === 0 && (
              <div className={`px-2.5 py-4 text-[12px] leading-relaxed ${subtleCls}`}>
                {decks.length === 0
                  ? 'Chưa có bài nào. Hãy bắt đầu trò chuyện với Miku ở khung bên phải.'
                  : 'Không tìm thấy bài thuyết trình phù hợp.'}
              </div>
            )}
          </div>
        )}
      </nav>

      {/* Bottom account card — Claude profile-footer pattern */}
      <div className={`border-t px-3 py-3 ${dividerCls}`}>
        <div className={`space-y-1 rounded-2xl border p-1.5 ${profileCls}`}>
          <button
            onClick={onOpenApiKey}
            className={`flex w-full items-center gap-2.5 rounded-xl px-1.5 py-1.5 text-left transition ${navHoverCls}`}
            title="Cài đặt & API Key"
          >
            <CharacterAvatar character={settings.activeCharacter} size={30} ring={false} />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[12.5px] font-semibold leading-tight">
                Tài khoản cục bộ
              </span>
              <span className={`mt-0.5 block truncate text-[10.5px] leading-tight ${subtleCls}`}>
                {hasAnyKey ? 'BYOK đã kết nối' : 'Cài đặt API Key'}
              </span>
            </span>
            <KeyRound className={`h-3.5 w-3.5 shrink-0 ${subtleCls}`} />
          </button>

          <button
            onClick={onOpenPricing}
            className={`flex w-full items-center justify-between gap-2 rounded-xl border px-2.5 py-1.5 text-[11.5px] font-medium transition ${planCls}`}
            title={settings.isPro ? 'Pro Xem thử $2 đang bật' : 'Nâng cấp Pro ($2)'}
          >
            <span className="flex items-center gap-1.5 whitespace-nowrap">
              <Sparkles className="h-3.5 w-3.5 shrink-0" style={{ color: settings.isPro ? undefined : charMeta.accent }} />
              <span>{settings.isPro ? 'Pro Xem thử $2' : 'Gói Miễn phí'}</span>
            </span>
            <span className="shrink-0 whitespace-nowrap text-[10.5px] opacity-75">
              {settings.isPro ? 'Đã mở' : 'Nâng cấp'}
            </span>
          </button>
        </div>

        <div className="mt-2 flex items-center justify-between px-1.5">
          <span className={`inline-flex items-center gap-1.5 text-[10.5px] ${subtleCls}`}>
            <Globe className="h-3 w-3" />
            <span className="whitespace-nowrap">Tiếng Việt (VN)</span>
          </span>
          <button
            type="button"
            onClick={onToggleStudioMode}
            className={`inline-flex h-7 w-7 items-center justify-center rounded-lg transition ${themeToggleCls}`}
            title={isLight ? 'Chuyển sang chế độ Tối' : 'Chuyển sang chế độ Sáng'}
            aria-label={isLight ? 'Chuyển sang chế độ Tối' : 'Chuyển sang chế độ Sáng'}
          >
            {isLight ? <Moon className="h-3.5 w-3.5" /> : <Sun className="h-3.5 w-3.5" />}
          </button>
        </div>
      </div>
    </aside>
  );
}
