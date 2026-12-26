"use client";

/** Telegram WebApp ning biz ishlatadigan qismi (https://core.telegram.org/bots/webapps). */
export type TgWebApp = {
  initData: string;
  initDataUnsafe?: { user?: { language_code?: string } };
  colorScheme?: "light" | "dark";
  ready(): void;
  expand(): void;
  close(): void;
  setHeaderColor?(color: string): void;
  setBackgroundColor?(color: string): void;
  setBottomBarColor?(color: string): void;
  onEvent?(event: string, cb: () => void): void;
  offEvent?(event: string, cb: () => void): void;
  isVersionAtLeast?(v: string): boolean;
  openTelegramLink?(url: string): void;
  openLink?(url: string, options?: { try_instant_view?: boolean }): void;
  HapticFeedback?: {
    impactOccurred(style: "light" | "medium" | "heavy" | "rigid" | "soft"): void;
    notificationOccurred(type: "error" | "success" | "warning"): void;
    selectionChanged(): void;
  };
};

declare global {
  interface Window {
    Telegram?: { WebApp?: TgWebApp };
  }
}

export const tg = (): TgWebApp | undefined => (typeof window === "undefined" ? undefined : window.Telegram?.WebApp);

/** Haptik javob: Telegram tashqarisida jim ishlamaydi. */
export const haptic = {
  select: () => { try { tg()?.HapticFeedback?.selectionChanged(); } catch {} },
  tap: (s: "light" | "medium" | "soft" = "light") => { try { tg()?.HapticFeedback?.impactOccurred(s); } catch {} },
  success: () => { try { tg()?.HapticFeedback?.notificationOccurred("success"); } catch {} },
  warn: () => { try { tg()?.HapticFeedback?.notificationOccurred("warning"); } catch {} },
};

// iOS tizim fonlari (systemGroupedBackground)
const BG = { light: "#F3F5FA", dark: "#05070D" } as const;

/**
 * Yorug'/qorong'i rejimni Telegram'dan (yo'q bo'lsa tizimdan) olib <html data-theme> ga yozadi
 * va Telegram sarlavha/fon rangini ilova foniga moslaydi. Tozalash funksiyasini qaytaradi.
 */
export type ThemePref = "auto" | "light" | "dark";
export const themePref = (): ThemePref => { const v = prefs.get("theme"); return v === "light" || v === "dark" ? v : "auto"; };
let reapplyTheme: (() => void) | null = null;
/** Profil → Mavzu: tanlov saqlanadi va darhol qo'llanadi ("auto" — Telegram/tizim). */
export function setThemePref(v: ThemePref) { prefs.set("theme", v); reapplyTheme?.(); }

export function syncTheme(): () => void {
  const app = tg();
  const mq = window.matchMedia?.("(prefers-color-scheme: dark)");
  const apply = () => {
    // telegram-web-app.js Telegram tashqarisida ham colorScheme="light" beradi: faqat Telegram ichida ishonamiz
    const inTelegram = !!app?.initData;
    const pref = themePref();
    const scheme: "light" | "dark" = pref !== "auto" ? pref : inTelegram && app?.colorScheme ? app.colorScheme : mq?.matches ? "dark" : "light";
    document.documentElement.dataset.theme = scheme;
    try {
      app?.setHeaderColor?.(BG[scheme]);
      app?.setBackgroundColor?.(BG[scheme]);
      app?.setBottomBarColor?.(BG[scheme]);
    } catch {}
  };
  apply();
  reapplyTheme = apply;
  app?.onEvent?.("themeChanged", apply);
  mq?.addEventListener?.("change", apply);
  return () => {
    if (reapplyTheme === apply) reapplyTheme = null;
    app?.offEvent?.("themeChanged", apply);
    mq?.removeEventListener?.("change", apply);
  };
}

/** Bir martalik sozlamalar (masalan, tanishtiruv ko'rilganmi). Saqlab bo'lmasa ham ilova ishlaydi. */
export const prefs = {
  get(key: string): string | null { try { return localStorage.getItem(`daraja.${key}`); } catch { return null; } },
  set(key: string, v: string) { try { localStorage.setItem(`daraja.${key}`, v); } catch {} },
};
