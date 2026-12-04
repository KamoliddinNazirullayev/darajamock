"use client";
import { useSyncExternalStore } from "react";
import { getLang, isLang, langFromCode, setLang, subscribeLang, type Lang } from "./i18n";
import { prefs, tg } from "./tg";

/** Til o'zgarganda komponentni qayta chizadi. */
export const useLang = () => useSyncExternalStore(subscribeLang, getLang, () => "uz" as Lang);

/** Ilova ochilganda: saqlangan tanlov, bo'lmasa Telegram tili. */
export function initLang(): Lang {
  const saved = prefs.get("lang");
  const l = isLang(saved) ? saved : langFromCode(tg()?.initDataUnsafe?.user?.language_code);
  setLang(l);
  return l;
}

/** Sozlamalar → Til: saqlaydi va darhol qo'llaydi. */
export function chooseLang(l: Lang) { prefs.set("lang", l); setLang(l); }
