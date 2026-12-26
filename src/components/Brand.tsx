"use client";
import { tg } from "@/lib/tg";

/** Ijtimoiy tarmoqlar (bot xabarlarida ham shu manzillar — src/bot/bot.ts TEXTS). */
export const LINKS = {
  channel: "https://t.me/darajamock",
  support: "https://t.me/darajamock_support",
} as const;

/** Telegram ichida — openTelegramLink (ilova yopilmaydi), brauzerda — yangi oyna. */
export function openTg(url: string) {
  const w = tg();
  if (w?.openTelegramLink && w.initData) return w.openTelegramLink(url);
  window.open(url, "_blank", "noopener");
}

/** Saytdagi sahifa (oferta, rekvizitlar): Telegram ichida — ilova yopilmasdan alohida oynada. */
export function openSite(path: string) {
  const url = new URL(path, window.location.origin).href;
  const w = tg();
  if (w?.openLink && w.initData) return w.openLink(url);
  window.open(url, "_blank", "noopener");
}

/** "Daraja Mock" logotipi: yorug' va qorong'i mavzu uchun alohida rasm (CSS almashtiradi). */
export function Logo({ height = 40, className = "" }: { height?: number; className?: string }) {
  return (
    <span className={`logo ${className}`} style={{ height }} role="img" aria-label="Daraja Mock">
      <img className="logo-on-light" src="/brand/logo-light.png" alt="" height={height} />
      <img className="logo-on-dark" src="/brand/logo-dark.png" alt="" height={height} />
    </span>
  );
}

/** Faqat belgi (yon menyu yig'ilganda). */
export const LogoMark = ({ size = 32 }: { size?: number }) => (
  <img className="logo-mark" src="/brand/mark.png" alt="" height={size} />
);
