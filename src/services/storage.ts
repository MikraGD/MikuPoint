import { AppSettings, Deck } from '../types/deck';
import { buildDemoGeographyDeck, buildDemoQuintsDeck } from '../data/demoDecks';

const DECKS_KEY = 'mikupoint.decks.v1';
const SETTINGS_KEY = 'mikupoint.settings.v1';
const INIT_KEY = 'mikupoint.initialized.v1';

export const DEFAULT_SETTINGS: AppSettings = {
  selectedProvider: 'prompt-only',
  providers: {
    gemini: {
      apiKey: '',
      model: 'gemini-2.5-flash',
    },
    claude: {
      apiKey: '',
      model: 'claude-3-5-sonnet-latest',
    },
    openai: {
      apiKey: '',
      model: 'gpt-4o-mini',
    },
    custom: {
      apiKey: '',
      model: 'gpt-4o-mini',
      baseUrl: 'https://openrouter.ai/api/v1',
    },
  },
  isPro: false,
  billingCycle: 'yearly',
  studioMode: 'dark',
  activeCharacter: 'miku',
  cursorMode: 'default',
};

/**
 * Clean StorageAdapter interface so Supabase Auth & Postgres
 * can replace localStorage later with zero UI changes.
 */
export interface StorageAdapter {
  loadDecks(): Deck[];
  saveDecks(decks: Deck[]): void;
  loadSettings(): AppSettings;
  saveSettings(settings: AppSettings): void;
  // Async hooks prepared for future Supabase Auth/DB migration
  syncDeckToCloud?: (deck: Deck) => Promise<void>;
  deleteDeckFromCloud?: (deckId: string) => Promise<void>;
}

export function createLocalStorageAdapter(): StorageAdapter {
  return {
    loadDecks(): Deck[] {
      try {
        const initialized = localStorage.getItem(INIT_KEY);
        const raw = localStorage.getItem(DECKS_KEY);

        if (!initialized || !raw) {
          const demos = [buildDemoGeographyDeck(), buildDemoQuintsDeck()];
          localStorage.setItem(DECKS_KEY, JSON.stringify(demos));
          localStorage.setItem(INIT_KEY, '1');
          return demos;
        }

        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
        const demos = [buildDemoGeographyDeck(), buildDemoQuintsDeck()];
        localStorage.setItem(DECKS_KEY, JSON.stringify(demos));
        return demos;
      } catch {
        return [buildDemoGeographyDeck(), buildDemoQuintsDeck()];
      }
    },

    saveDecks(decks: Deck[]): void {
      try {
        localStorage.setItem(DECKS_KEY, JSON.stringify(decks));
      } catch (e) {
        console.warn('Could not persist decks to localStorage:', e);
      }
    },

    loadSettings(): AppSettings {
      try {
        const raw = localStorage.getItem(SETTINGS_KEY);
        if (!raw) return DEFAULT_SETTINGS;
        const parsed = JSON.parse(raw);
        return {
          ...DEFAULT_SETTINGS,
          ...parsed,
          isPro: Boolean(parsed?.isPro),
          billingCycle: parsed?.billingCycle === 'monthly' ? 'monthly' : 'yearly',
          studioMode: parsed?.studioMode === 'light' ? 'light' : 'dark',
          activeCharacter: ['ichika', 'nino', 'miku', 'yotsuba', 'itsuki'].includes(parsed?.activeCharacter)
            ? parsed.activeCharacter
            : 'miku',
          cursorMode: ['default', 'laser', 'spotlight', 'quints'].includes(parsed?.cursorMode)
            ? parsed.cursorMode
            : 'default',
          providers: {
            gemini: { ...DEFAULT_SETTINGS.providers.gemini, ...(parsed?.providers?.gemini ?? {}) },
            claude: { ...DEFAULT_SETTINGS.providers.claude, ...(parsed?.providers?.claude ?? {}) },
            openai: { ...DEFAULT_SETTINGS.providers.openai, ...(parsed?.providers?.openai ?? {}) },
            custom: { ...DEFAULT_SETTINGS.providers.custom, ...(parsed?.providers?.custom ?? {}) },
          },
        };
      } catch {
        return DEFAULT_SETTINGS;
      }
    },

    saveSettings(settings: AppSettings): void {
      try {
        localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
      } catch (e) {
        console.warn('Could not persist settings to localStorage:', e);
      }
    },
  };
}

/**
 * Placeholder adapter factory for future Supabase integration.
 * Attach a real SupabaseClient here when launching cloud sync.
 */
export function createSupabaseAdapterStub(_supabaseUrl: string, _anonKey: string): Partial<StorageAdapter> {
  return {
    async syncDeckToCloud(deck: Deck) {
      // Future: await supabase.from('decks').upsert(deck)
      void deck;
    },
    async deleteDeckFromCloud(deckId: string) {
      // Future: await supabase.from('decks').delete().eq('id', deckId)
      void deckId;
    },
  };
}

export const storage = createLocalStorageAdapter();
