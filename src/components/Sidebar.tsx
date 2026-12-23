import { useMemo, useState } from 'react';
import {
  Plus,
  Search,
  FolderOpen,
  PanelLeftClose,
  PanelLeftOpen,
  KeyRound,
  Trash2,
  Sparkles,
  ChevronDown,
  ChevronRight,
  Globe,
  X,
  Play,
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
}: SidebarProps) {
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [draftsOpen, setDraftsOpen] = useState(false);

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

  const sidebarCls = isLight
    ? 'bg-[#F4F4F4] border-[#E5E5E5] text-[#111111]'
    : 'bg-[#080808] border-[#1F1F1F] text-[#ECECEC]';
  const navHoverCls = isLight ? 'hover:bg-black/5 text-[#3F3F3F]' : 'hover:bg-white/[0.06] text-[#B8B8B8]';
  const navActiveCls = isLight ? 'bg-black/[0.07] text-[#0A0A0A]' : 'bg-white/[0.09] text-white';
  const subtleCls = 'text-[#737373]';
  const dividerCls = isLight ? 'border-[#E5E5E5]' : 'border-[#1F1F1F]';

  if (collapsed) {
    return (
      <aside
        className={`flex h-full w-[60px] shrink-0 flex-col items-center justify-between border-r py-3.5 transition-colors ${sidebarCls}`}
      >
        <div className="flex flex-col items-center gap-2.5">
          <button
            onClick={onGoHome}
            className="rounded-full transition hover:opacity-90"
            title="Trang chủ MikuPoint"
          >
            <CharacterAvatar character={settings.activeCharacter} size={28} ring={false} />
          </button>
          <button
            onClick={onToggleCollapse}
            className={`flex h-9 w-9 items-center justify-center rounded-lg transition ${navHoverCls}`}
            title="Mở thanh bên"
          >
            <PanelLeftOpen className="h-4 w-4" />
          </button>
          <button
            onClick={onNewDeck}
            className={`flex h-9 w-9 items-center justify-center rounded-lg transition ${navHoverCls}`}
            title="Tạo bài mới"
          >
            <Plus className="h-4 w-4" />
          </button>
          <button
            onClick={() => {
              onToggleCollapse();
              setSearchOpen(true);
              setDraftsOpen(true);
            }}
            className={`flex h-9 w-9 items-center justify-center rounded-lg transition ${navHoverCls}`}
            title="Tìm bài thuyết trình"
          >
            <Search className="h-4 w-4" />
          </button>
          <button
            onClick={() => {
              onToggleCollapse();
              setDraftsOpen(true);
            }}
            className={`flex h-9 w-9 items-center justify-center rounded-lg transition ${navHoverCls}`}
            title="Bản nháp / Mẫu"
          >
            <FolderOpen className="h-4 w-4" />
          </button>
        </div>

        <div className="flex flex-col items-center gap-2">
          <button
            onClick={onOpenApiKey}
            className={`relative flex h-9 w-9 items-center justify-center rounded-lg transition ${navHoverCls}`}
            title="Cài đặt / API Key"
          >
            <KeyRound className="h-4 w-4" />
            {hasAnyKey && <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-emerald-400" />}
          </button>
          <button
            onClick={onOpenPricing}
            className="flex h-9 w-9 items-center justify-center rounded-lg transition hover:bg-white/10"
            style={{ color: charMeta.accent }}
            title={settings.isPro ? 'Pro Xem thử $2' : 'Nâng cấp Pro ($2)'}
          >
            <Sparkles className="h-4 w-4" />
          </button>
        </div>
      </aside>
    );
  }

  return (
    <aside
      className={`flex h-full w-[248px] shrink-0 flex-col border-r transition-colors ${sidebarCls}`}
    >
      {/* Top: Tiny circular character avatar + collapse toggle */}
      <div className="flex items-center justify-between px-3.5 pb-3 pt-3.5">
        <button
          onClick={onGoHome}
          className="flex items-center gap-2.5 rounded-lg px-1 py-1 text-left transition hover:opacity-85"
        >
          <CharacterAvatar character={settings.activeCharacter} size={26} ring={false} />
          <span className="text-[14px] font-semibold tracking-tight">MikuPoint</span>
        </button>
        <button
          onClick={onToggleCollapse}
          className={`rounded-lg p-1.5 transition ${navHoverCls}`}
          title="Thu gọn thanh bên"
        >
          <PanelLeftClose className="h-4 w-4" />
        </button>
      </div>

      {/* Primary vertical links */}
      <nav className="flex-1 overflow-y-auto px-2.5">
        <div className="space-y-0.5">
          <button
            onClick={onNewDeck}
            className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] font-medium transition ${
              activeView === 'home' ? navActiveCls : navHoverCls
            }`}
          >
            <Plus className="h-4 w-4 shrink-0" style={{ color: charMeta.accent }} />
            <span className="whitespace-nowrap">Tạo bài mới</span>
          </button>

          <button
            onClick={() => {
              setSearchOpen((v) => !v);
              setDraftsOpen(true);
            }}
            className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] font-medium transition ${navHoverCls}`}
          >
            <Search className="h-4 w-4 shrink-0 opacity-80" />
            <span className="whitespace-nowrap">Tìm bài thuyết trình</span>
          </button>

          <button
            onClick={() => setDraftsOpen((v) => !v)}
            className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-[13px] font-medium transition ${
              draftsOpen ? navActiveCls : navHoverCls
            }`}
          >
            <span className="flex min-w-0 items-center gap-2.5">
              <FolderOpen className="h-4 w-4 shrink-0 opacity-80" />
              <span className="whitespace-nowrap">Bản nháp / Mẫu</span>
            </span>
            <span className={`flex shrink-0 items-center gap-1 whitespace-nowrap text-[11px] ${subtleCls}`}>
              <span>
                {decks.length}
                {!settings.isPro ? `/${FREE_DECK_LIMIT}` : ''}
              </span>
              {draftsOpen ? (
                <ChevronDown className="h-3.5 w-3.5" />
              ) : (
                <ChevronRight className="h-3.5 w-3.5" />
              )}
            </span>
          </button>
        </div>

        {/* Inline search input */}
        {searchOpen && (
          <div className="mt-2 px-1">
            <div
              className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 ${
                isLight ? 'border-[#E0E0E0] bg-white' : 'border-[#242424] bg-[#111111]'
              }`}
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
                  className={`${subtleCls} hover:opacity-100`}
                  title="Xóa tìm kiếm"
                >
                  <X className="h-3 w-3" />
                </button>
              )}
            </div>
          </div>
        )}

        {/* Recent decks neatly inside "Bản nháp / Mẫu" with whitespace-nowrap on slide counts */}
        {draftsOpen && (
          <div className="mt-2 space-y-0.5 pl-2">
            {filteredDecks.map((deck) => {
              const isActive = activeView === 'editor' && deck.id === activeDeckId;
              const t = getTheme(deck.themeId);
              return (
                <div
                  key={deck.id}
                  className={`group flex items-center gap-1.5 rounded-lg px-2 py-1.5 transition ${
                    isActive ? navActiveCls : navHoverCls
                  }`}
                >
                  <button
                    onClick={() => onOpenDeck(deck.id)}
                    className="flex min-w-0 flex-1 items-center gap-2 text-left"
                  >
                    <span
                      className="h-2 w-2 shrink-0 rounded-full"
                      style={{ backgroundColor: t.accent }}
                    />
                    <span className="min-w-0 flex-1 truncate text-[12.5px] font-medium">
                      {deck.title}
                    </span>
                    <span className={`shrink-0 whitespace-nowrap text-[10.5px] ${subtleCls}`}>
                      {deck.slides.length} slide
                    </span>
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onPresentDeck(deck.id);
                    }}
                    className="shrink-0 rounded p-1 opacity-0 transition hover:bg-white/10 group-hover:opacity-100"
                    title="Trình chiếu ngay"
                  >
                    <Play className="h-3 w-3 fill-current" />
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteDeck(deck.id);
                    }}
                    className="shrink-0 rounded p-1 opacity-0 transition hover:bg-rose-500/15 hover:text-rose-400 group-hover:opacity-100"
                    title="Xóa bài"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              );
            })}

            {filteredDecks.length === 0 && (
              <div className={`px-3 py-4 text-[12px] ${subtleCls}`}>
                Không tìm thấy bài thuyết trình phù hợp.
              </div>
            )}
          </div>
        )}
      </nav>

      {/* Bottom section */}
      <div className={`space-y-1.5 border-t px-2.5 py-3 ${dividerCls}`}>
        <button
          onClick={onOpenApiKey}
          className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-[12.5px] font-medium transition ${navHoverCls}`}
        >
          <span className="flex items-center gap-2.5">
            <KeyRound className="h-3.5 w-3.5 opacity-80" />
            <span className="whitespace-nowrap">Cài đặt / API Key</span>
          </span>
          <span
            className={`h-1.5 w-1.5 rounded-full ${hasAnyKey ? 'bg-emerald-400' : 'bg-current opacity-20'}`}
            title={hasAnyKey ? 'Đã lưu API Key cục bộ' : 'Chưa lưu API Key'}
          />
        </button>

        <button
          onClick={onOpenPricing}
          className={`flex w-full items-center justify-between rounded-xl border px-3 py-2 text-[12px] font-medium transition ${
            settings.isPro
              ? isLight
                ? 'border-emerald-600/25 bg-emerald-500/10 text-emerald-700'
                : 'border-emerald-500/25 bg-emerald-500/10 text-emerald-300'
              : isLight
              ? 'border-[#E0E0E0] bg-white text-[#262626] hover:bg-[#F7F7F7]'
              : 'border-[#242424] bg-[#111111] text-[#D4D4D4] hover:border-[#343434]'
          }`}
        >
          <span className="flex items-center gap-2 whitespace-nowrap">
            <Sparkles className="h-3.5 w-3.5" style={{ color: settings.isPro ? undefined : charMeta.accent }} />
            <span>{settings.isPro ? 'Pro Xem thử $2' : 'Miễn phí'}</span>
          </span>
          <span className={`whitespace-nowrap text-[10.5px] ${subtleCls}`}>
            {settings.isPro ? 'Đã mở' : 'Nâng cấp'}
          </span>
        </button>

        <div className={`flex items-center gap-2 px-3 pt-1 text-[11px] ${subtleCls}`}>
          <Globe className="h-3.5 w-3.5" />
          <span className="whitespace-nowrap">Tiếng Việt (VN)</span>
        </div>
      </div>
    </aside>
  );
}
