import { createI18nProvider, type BuiltinLocaleId, type I18nProvider } from '@kaiyangjs/core';

type LocaleDict = Record<string, string>;

const LOCALE_LOADERS: Record<BuiltinLocaleId, () => Promise<{ default: LocaleDict }>> = {
  'zh-CN': () => import('./locales/zh-CN'),
  'en-US': () => import('./locales/en-US'),
};

const loadedLocales = new Map<BuiltinLocaleId, LocaleDict>();
const inflightLocales = new Map<BuiltinLocaleId, Promise<LocaleDict>>();

export function resolveInitialPlaygroundLocale(): BuiltinLocaleId {
  if (typeof window !== 'undefined') {
    const param = new URLSearchParams(window.location.search).get('lang')?.trim().toLowerCase();
    if (param) {
      if (param.startsWith('en')) return 'en-US';
      if (param.startsWith('zh')) return 'zh-CN';
    }
    const navLang = (window.navigator?.language || '').toLowerCase();
    if (navLang && !navLang.startsWith('zh')) return 'en-US';
  }
  return 'zh-CN';
}

export function loadPlaygroundLocale(locale: BuiltinLocaleId): Promise<LocaleDict> {
  const cached = loadedLocales.get(locale);
  if (cached) return Promise.resolve(cached);
  const pending = inflightLocales.get(locale);
  if (pending) return pending;

  const task = LOCALE_LOADERS[locale]()
    .then((mod) => {
      const dict = mod.default;
      loadedLocales.set(locale, dict);
      return dict;
    })
    .finally(() => {
      inflightLocales.delete(locale);
    });
  inflightLocales.set(locale, task);
  return task;
}

export async function applyPlaygroundLocale(provider: I18nProvider, locale: BuiltinLocaleId): Promise<void> {
  const dict = await loadPlaygroundLocale(locale);
  provider.registerLocale(locale, dict);
  provider.setLocale(locale);
}

export function createPlaygroundI18n(initialLocale: BuiltinLocaleId = 'zh-CN'): I18nProvider {
  const customLocales: Record<string, LocaleDict> = {};
  for (const [loc, dict] of loadedLocales.entries()) {
    customLocales[loc] = dict;
  }
  const provider = createI18nProvider(initialLocale, customLocales);
  if (!loadedLocales.has(initialLocale)) {
    void applyPlaygroundLocale(provider, initialLocale);
  }
  return provider;
}
