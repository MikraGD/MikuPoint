import { useCallback, useEffect, useState } from 'react';
import { AIProvider, AppSettings, CursorMode, Deck, PromptRequest, QuintId } from './types/deck';
import { storage } from './services/storage';
import { generateDeckWithBYOK, uid } from './services/aiClient';
import { resolveDeckImages } from './services/stockImages';
import { buildHighCraftPrompt } from './data/promptTemplates';
import { getTheme } from './data/themes';
import { ProFeature, canCreateNewDeck } from './services/entitlements';
import { Sidebar } from './components/Sidebar';
import { HomeView } from './components/HomeView';
import { EditorView } from './components/EditorView';
import { PresenterView } from './components/PresenterView';
import { ApiKeyModal } from './components/modals/ApiKeyModal';
import { PricingModal } from './components/modals/PricingModal';
import { PromptModal } from './components/modals/PromptModal';
import { ImportModal } from './components/modals/ImportModal';
import { ToastContainer, ToastMessage } from './components/ui/Toast';

export default function App() {
  const [decks, setDecks] = useState<Deck[]>(() => storage.loadDecks());
  const [settings, setSettings] = useState<AppSettings>(() => storage.loadSettings());
  const [view, setView] = useState<'home' | 'editor' | 'present'>('home');
  const [activeDeckId, setActiveDeckId] = useState<string | null>(null);
  const [presentStartIdx, setPresentStartIdx] = useState(0);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  // Modals
  const [apiKeyOpen, setApiKeyOpen] = useState(false);
  const [pricingOpen, setPricingOpen] = useState(false);
  const [highlightFeature, setHighlightFeature] = useState<ProFeature | null>(null);
  const [importOpen, setImportOpen] = useState(false);
  const [promptModalOpen, setPromptModalOpen] = useState(false);
  const [craftedPrompt, setCraftedPrompt] = useState('');
  const [promptThemeId, setPromptThemeId] = useState<Deck['themeId']>('obsidian-editorial');

  const [isGenerating, setIsGenerating] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const toast = useCallback((text: string, kind: ToastMessage['kind'] = 'success') => {
    const id = uid('t');
    setToasts((prev) => [...prev, { id, text, kind }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((x) => x.id !== id));
    }, 3200);
  }, []);

  // Persist to localStorage
  useEffect(() => {
    storage.saveDecks(decks);
  }, [decks]);

  useEffect(() => {
    storage.saveSettings(settings);
    document.documentElement.classList.toggle('studio-light', settings.studioMode === 'light');
  }, [settings]);

  const activeDeck = decks.find((d) => d.id === activeDeckId) ?? null;

  const openPricing = (feature?: ProFeature) => {
    setHighlightFeature(feature ?? null);
    setPricingOpen(true);
  };

  const handleSaveSettings = (next: AppSettings) => {
    const toggledPro = next.isPro !== settings.isPro;
    setSettings(next);
    if (toggledPro) {
      toast(
        next.isPro
          ? 'Đã bật Pro Preview — mọi tính năng & 5 theme đã mở khóa!'
          : 'Đã chuyển về gói Free.',
        next.isPro ? 'success' : 'info'
      );
    } else {
      toast('Đã lưu cấu hình API Key vào trình duyệt.');
    }
  };

  const handleUpdateDeck = useCallback((updated: Deck) => {
    setDecks((prev) => prev.map((d) => (d.id === updated.id ? updated : d)));
  }, []);

  const addDeckAndOpen = (deck: Deck) => {
    if (!canCreateNewDeck(settings, decks.length)) {
      openPricing('unlimited-decks');
      return;
    }
    setDecks((prev) => [deck, ...prev]);
    setActiveDeckId(deck.id);
    setView('editor');
    toast(`Đã mở “${deck.title}”`);
  };

  const handleNewBlankDeck = () => {
    if (!canCreateNewDeck(settings, decks.length)) {
      openPricing('unlimited-decks');
      return;
    }
    const theme = getTheme('obsidian-editorial');
    const now = new Date().toISOString();
    const blank: Deck = {
      id: uid('deck'),
      title: 'Bài thuyết trình mới',
      subtitle: 'Nhấn đúp vào tiêu đề để chỉnh sửa',
      themeId: theme.id,
      createdAt: now,
      updatedAt: now,
      slides: [
        {
          id: uid('s'),
          title: 'Bìa',
          background: theme.bg,
          transition: 'fade',
          notes: 'Ghi chú mở đầu bài thuyết trình của bạn.',
          elements: [
            {
              id: 'title-main',
              morphId: 'title-main',
              type: 'text',
              x: 84,
              y: 220,
              w: 960,
              h: 160,
              text: 'Tiêu đề bài thuyết trình',
              fontFamily: theme.headingFont,
              fontSize: 68,
              fontWeight: 600,
              lineHeight: 1.12,
              color: theme.text,
              entrance: 'fade-up',
            },
            {
              id: 'accent-bar',
              morphId: 'accent-bar',
              type: 'shape',
              shapeKind: 'rect',
              x: 84,
              y: 184,
              w: 84,
              h: 5,
              background: theme.accent,
              borderRadius: 99,
            },
            {
              id: 'subtitle-main',
              type: 'text',
              x: 84,
              y: 380,
              w: 720,
              h: 64,
              text: 'Phụ đề ngắn gọn · MikuPoint Studio',
              fontFamily: theme.bodyFont,
              fontSize: 22,
              color: theme.textMuted,
              entrance: 'fade-up',
              entranceDelay: 120,
            },
          ],
        },
      ],
    };
    addDeckAndOpen(blank);
  };

  const handleDeleteDeck = (id: string) => {
    setDecks((prev) => prev.filter((d) => d.id !== id));
    if (activeDeckId === id) {
      setActiveDeckId(null);
      setView('home');
    }
    toast('Đã xóa deck khỏi trình duyệt.', 'info');
  };

  const handleSubmitPrompt = async (req: PromptRequest) => {
    if (!canCreateNewDeck(settings, decks.length)) {
      openPricing('unlimited-decks');
      return;
    }

    // Prompt-Only Mode (Free)
    if (settings.selectedProvider === 'prompt-only') {
      setCraftedPrompt(buildHighCraftPrompt(req));
      setPromptThemeId(req.themeId);
      setPromptModalOpen(true);
      return;
    }

    // BYOK Direct Generation (Pro)
    if (!settings.isPro) {
      openPricing('byok-ai');
      return;
    }

    const provider = settings.selectedProvider;
    const cfg = settings.providers[provider];
    if (!cfg.apiKey?.trim()) {
      setApiKeyOpen(true);
      toast('Vui lòng nhập API key trước khi tạo slide trực tiếp.', 'info');
      return;
    }

    setIsGenerating(true);
    try {
      const deck = await generateDeckWithBYOK(provider, settings, req);
      // Swap placeholder picsum URLs for photos matched to each slide's topic.
      addDeckAndOpen(deck);
      void resolveDeckImages(deck).then((resolved) => {
        if (resolved !== deck) handleUpdateDeck(resolved);
      });
    } catch (err) {
      toast((err as Error).message, 'error');
      // Friendly fallback: also prepare Prompt-Only so user isn't blocked
      setCraftedPrompt(buildHighCraftPrompt(req));
      setPromptThemeId(req.themeId);
      setPromptModalOpen(true);
    } finally {
      setIsGenerating(false);
    }
  };

  const handlePresentDeck = (id: string, startIdx = 0) => {
    setActiveDeckId(id);
    setPresentStartIdx(startIdx);
    setView('present');
  };

  return (
    <div
      className={`flex h-full w-full overflow-hidden transition-colors ${
        settings.studioMode === 'light'
          ? 'bg-[#FAF9F5] text-[#141413]'
          : 'bg-[#262624] text-[#FAF9F5]'
      }`}
    >
      {view !== 'present' && (
        <Sidebar
          collapsed={sidebarCollapsed}
          onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
          decks={decks}
          activeDeckId={activeDeckId}
          activeView={view}
          settings={settings}
          onGoHome={() => setView('home')}
          onNewDeck={handleNewBlankDeck}
          onOpenDeck={(id) => {
            setActiveDeckId(id);
            setView('editor');
          }}
          onPresentDeck={(id) => handlePresentDeck(id, 0)}
          onDeleteDeck={handleDeleteDeck}
          onOpenApiKey={() => setApiKeyOpen(true)}
          onOpenPricing={() => openPricing()}
          onToggleStudioMode={() =>
            setSettings((s) => ({
              ...s,
              studioMode: s.studioMode === 'dark' ? 'light' : 'dark',
            }))
          }
        />
      )}

      {view === 'home' && (
        <HomeView
          settings={settings}
          isGenerating={isGenerating}
          onUpdateProvider={(p: AIProvider) => setSettings((s) => ({ ...s, selectedProvider: p }))}
          onSelectCharacter={(c: QuintId) => setSettings((s) => ({ ...s, activeCharacter: c }))}
          onToggleStudioMode={() =>
            setSettings((s) => ({
              ...s,
              studioMode: s.studioMode === 'dark' ? 'light' : 'dark',
            }))
          }
          onSubmitPrompt={handleSubmitPrompt}
          onOpenImport={() => setImportOpen(true)}
          onOpenApiKey={() => setApiKeyOpen(true)}
          onOpenPricing={(f) => openPricing(f)}
        />
      )}

      {view === 'editor' && activeDeck && (
        <EditorView
          deck={activeDeck}
          settings={settings}
          onSaveDeck={handleUpdateDeck}
          onGoHome={() => setView('home')}
          onPresent={(idx) => {
            setPresentStartIdx(idx);
            setView('present');
          }}
          onRequirePro={(f) => openPricing(f)}
          onToast={toast}
          onOpenImport={() => setImportOpen(true)}
          onOpenApiKey={() => setApiKeyOpen(true)}
        />
      )}

      {view === 'present' && activeDeck && (
        <PresenterView
          deck={activeDeck}
          settings={settings}
          startIndex={presentStartIdx}
          onExit={() => setView('editor')}
          onChangeCursorMode={(mode: CursorMode) =>
            setSettings((s) => ({ ...s, cursorMode: mode }))
          }
          onRequirePro={(f) => openPricing(f)}
        />
      )}

      {/* Modals */}
      <ApiKeyModal
        open={apiKeyOpen}
        onClose={() => setApiKeyOpen(false)}
        settings={settings}
        onSaveSettings={handleSaveSettings}
        onOpenPricing={() => openPricing('byok-ai')}
      />

      <PricingModal
        open={pricingOpen}
        onClose={() => setPricingOpen(false)}
        settings={settings}
        onSaveSettings={handleSaveSettings}
        highlightFeature={highlightFeature}
      />

      <PromptModal
        open={promptModalOpen}
        onClose={() => setPromptModalOpen(false)}
        craftedPrompt={craftedPrompt}
        themeId={promptThemeId}
        onImportDeck={addDeckAndOpen}
      />

      <ImportModal
        open={importOpen}
        onClose={() => setImportOpen(false)}
        onImportDeck={addDeckAndOpen}
      />

      <ToastContainer toasts={toasts} />
    </div>
  );
}
