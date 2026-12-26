"use client";
import { T } from "@/lib/i18n";
import { useLang } from "@/lib/lang";

/** Oferta va maxfiylik siyosatiga havolalar (tanishtiruv, mock to'lovi, yordam). Alohida oynada ochiladi — ilova yopilmaydi. */
export function LegalLine({ text }: { text?: string }) {
  const q = useLang() === "ru" ? "?lang=ru" : "";
  const a = (path: string, label: string) => <a href={`${path}${q}`} target="_blank" rel="noopener">{label}</a>;
  return (
    <p className="legal-line t-foot muted" style={{ textAlign: "center", margin: "10px 0 0" }}>
      {text && <>{T(text)}<br /></>}
      {a("/offer", T("Ommaviy oferta"))} · {a("/privacy", T("Maxfiylik siyosati"))} · {a("/company", T("Rekvizitlar"))}
    </p>
  );
}
