"use client";
import { useEffect, useState } from "react";
import { api, unitKeys, type SavedCheck, type SavedDto, type SavedItem } from "@/lib/api-client";
import { haptic } from "@/lib/tg";
import { vname } from "@/lib/variants";
import { QuestionView } from "./QuestionView";
import { IconCheck, IconChevronLeft, IconChevronRight, IconGrid, IconInfo, IconStar, IconTarget } from "./icons";
import { EmptyState } from "./Empty";
import { T, getLang } from "@/lib/i18n";
import { localPayload } from "@/lib/question-lang";

const snippet = (q: SavedItem) => {
  const p = localPayload(q.payload ?? {}, getLang());
  const t = String(p.stem ?? p.title ?? p.instruction ?? "").replace(/\s+/g, " ").trim();
  return t.length > 90 ? t.slice(0, 88) + "…" : t;
};

/** Saqlanganlar: o'quvchi belgilagan savollar; qayta yechish (ballga ta'sir qilmaydi). */
export function SavedView({ onExit, onPractice }: { onExit: () => void; onPractice?: () => void }) {
  const [d, setD] = useState<SavedDto | null>(null);
  const [qs, setQs] = useState<SavedItem[] | null>(null);
  const [idx, setIdx] = useState(0);
  const [ans, setAns] = useState<Record<string, string>>({});
  const [res, setRes] = useState<SavedCheck | null>(null);
  const [score, setScore] = useState({ ok: 0, total: 0 });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const load = () => api.saved().then(setD).catch((e) => setError(e.message));
  useEffect(() => { load(); }, []);

  const start = (list: SavedItem[]) => { haptic.tap(); setQs(list); setIdx(0); setAns({}); setRes(null); setScore({ ok: 0, total: 0 }); setError(""); };
  const back = () => { setQs(null); load(); window.scrollTo(0, 0); };

  if (qs) {
    const q = qs[idx];
    if (!q) return (
      <main className="state enter">
        <div className="glyph"><IconCheck /></div>
        <h1 className="t-title2">{T("Tugadi")}</h1>
        <p className="muted">{T("To'g'ri:")} <b>{score.ok} / {score.total}</b></p>
        <button className="btn filled" onClick={back}>{T("Saqlanganlarga qaytish")}</button>
      </main>
    );
    const keys = unitKeys(q);
    const marks = res ? Object.fromEntries(res.units.map((u) => [u.key, { correct: u.correct, expected: u.expected }])) : undefined;
    return (
      <>
        <header className="navbar">
          <div className="navbar-row">
            <button className="btn plain" onClick={back}><IconChevronLeft size={20} />{T("Saqlanganlar")}</button>
            <div className="nav-title"><span className="t-headline">{idx + 1} / {qs.length}</span><span className="t-cap">{T("Saqlanganlar")}</span></div>
            <span className="pill"><IconCheck />{score.ok}/{score.total}</span>
          </div>
          <div className="progress"><i style={{ width: `${(idx / qs.length) * 100}%` }} /></div>
        </header>
        <main className="exam-body">
          <div key={`${q.variantId}:${q.label}`} className="enter">
            <div className="t-foot muted" style={{ margin: "0 4px 6px", fontWeight: 600 }}>{vname(q.variantId)} · {T(q.topicLabel)}</div>
            <QuestionView q={q} answers={ans} marks={marks} saveVariant={q.variantId}
              onChange={(k, v) => { if (res) return; setAns((a) => { const n = { ...a }; if (v) n[k] = v; else delete n[k]; return n; }); }} />
            {res && (
              <div className={`feedback ${res.allCorrect ? "ok" : "bad"}`}>
                {res.allCorrect ? <><IconCheck size={20} />{T("To'g'ri!")}</> : <><IconInfo size={20} />{T("Xato. To'g'ri javob yashil bilan belgilangan.")}</>}
              </div>
            )}
            {res?.explanation && <div className="explain"><b>{T("Izoh|explain")}</b>{res.explanation}</div>}
            {error && <p className="err t-foot">{error}</p>}
          </div>
        </main>
        <div className="dock">
          <div>
            {res
              ? <button className="btn filled block" onClick={() => { haptic.select(); setIdx(idx + 1); setAns({}); setRes(null); window.scrollTo(0, 0); }}>{T("Keyingi")}<IconChevronRight size={20} /></button>
              : <button className="btn filled block" disabled={busy || !keys.some((k) => ans[k])} onClick={async () => {
                  setBusy(true); setError("");
                  try {
                    const r = await api.savedCheck(q.variantId, q.label, ans);
                    setRes(r); setScore((s) => ({ ok: s.ok + (r.allCorrect ? 1 : 0), total: s.total + 1 }));
                    if (r.allCorrect) haptic.success(); else haptic.warn();
                  } catch (e: any) { setError(e.message); } finally { setBusy(false); }
                }}>{busy ? "…" : T("Tekshirish")}</button>}
          </div>
        </div>
      </>
    );
  }

  const items = d?.items ?? [];
  return (
    <>
      <main className="screen enter">
        <button className="btn plain back-btn" style={{ marginLeft: -8 }} onClick={onExit}><IconChevronLeft size={20} />{T("Profil")}</button>
        <h1 className="t-large">{T("Saqlanganlar")}</h1>
        {items.length > 0 && <p className="t-sub muted" style={{ margin: "6px 0 0" }}>{T("Mashq yoki natija tahlilida ☆ Saqlash tugmasini bosing — savol shu yerga tushadi. Bu yerda qayta yechasiz, ballga ta'sir qilmaydi.")}</p>}
        {!d && !error && <div className="spinner" style={{ margin: "40px auto" }} />}
        {d && items.length === 0 && (
          <EmptyState icon={<IconStar />} tone="orange" title="Saqlanganlar bo'sh"
            text="Qiyin yoki qiziq savollarni keyinroq qayta yechish uchun saqlab qo'ying."
            steps={["Mashq, xatolar daftari yoki natija tahlilida savolni oching", "Sarlavhadagi ☆ Saqlash tugmasini bosing", "Savol shu yerda — istalgan payt qayta yeching, ballga ta'sir qilmaydi"]}
            actions={onPractice ? [{ label: "Mashqqa o'tish", icon: <IconTarget size={18} />, onClick: onPractice, primary: true }] : []} />
        )}
        {items.length > 0 && (
          <section className="section">
            <h2 className="section-h">{T("{n} ta savol", { n: items.length })}</h2>
            <div className="group">
              {items.map((q, i) => (
                <button className="row" key={`${q.variantId}:${q.label}`} onClick={() => start([...items.slice(i), ...items.slice(0, i)])}>
                  <span className="grow">
                    <span className="saved-text">{snippet(q) || T("{label}-topshiriq", { label: q.label })}</span>
                    <span className="t-foot muted">{vname(q.variantId)} · {T("{label}-topshiriq", { label: q.label })} · {T(q.topicLabel)}</span>
                  </span>
                  <IconChevronRight className="chev" size={16} />
                </button>
              ))}
            </div>
          </section>
        )}
        {d && d.hidden > 0 && <p className="section-f" style={{ marginTop: 16 }}>{T("Hozir yechayotgan imtihoningiz tugaguncha {n} ta savol yashirilgan.", { n: d.hidden })}</p>}
        {error && <p className="err t-foot">{error}</p>}
      </main>
      {items.length > 0 && <div className="dock"><div><button className="btn filled block" onClick={() => start(items)}><IconGrid size={20} /> {T("Hammasini yechish")}</button></div></div>}
    </>
  );
}
