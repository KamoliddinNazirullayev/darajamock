"use client";
import { useState } from "react";
import type { LegalLang } from "@/lib/legal";
import { siteText, TRY_EVENTS } from "@/lib/site";

const ORDER = [...TRY_EVENTS].sort((a, b) => a.year - b.year);
const at = (y: number) => ((y - 1200) / 700) * 100;

/** Saytdagi jonli namuna: bitta xronologiya savoli, javobdan keyin voqealar vaqt chizig'iga tushadi (bazadagi savol emas). */
export function SiteTry({ lang }: { lang: LegalLang }) {
  const t = siteText(lang).tryIt;
  const [pick, setPick] = useState<string | null>(null);
  const ok = pick === ORDER[0].id;
  return (
    <div className="st-try">
      <p className="st-ask" id="try-q">{t.ask}</p>
      <div className="st-opts" role="group" aria-labelledby="try-q">
        {TRY_EVENTS.map((e, i) => (
          <button key={e.id} type="button" disabled={!!pick} onClick={() => setPick(e.id)}
            className={!pick ? "" : e.id === ORDER[0].id ? "good" : e.id === pick ? "bad" : "dim"}>
            <b>{"ABCD"[i]}</b>{e[lang]}
          </button>
        ))}
      </div>
      <div className="st-answer" aria-live="polite">
        {pick && <><p><strong>{ok ? t.right : t.wrong}</strong> {t.more}</p><button type="button" className="st-link" onClick={() => setPick(null)}>{t.again}</button></>}
      </div>
      <ol className={`st-line${pick ? " on" : ""}`} aria-hidden={!pick}>
        {ORDER.map((e) => (
          <li key={e.id} style={{ "--at": `${at(e.year)}%` } as React.CSSProperties}>
            <b>{pick ? e.year : "?"}</b><span>{pick ? e[lang] : ""}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}
