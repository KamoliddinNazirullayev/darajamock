"use client";
import { vname } from "@/lib/variants";
import { useEffect, useRef, useState } from "react";
import { api, type CardCheck, type CardsOverview, type FlashCard } from "@/lib/api-client";
import { haptic } from "@/lib/tg";
import { IconCheck, IconChevronLeft, IconChevronRight, IconInfo } from "./icons";

const BOX_LABEL = ["Yangi", "1-quti · ertaga", "2-quti · 3 kun", "3-quti · 1 hafta", "4-quti · 16 kun", "5-quti · 35 kun"];
const fmtDay = (d: string) => d.split("-").reverse().slice(0, 2).join(".");

type Item = FlashCard & { retry?: boolean; year?: number };

/**
 * Sana kartochkalari: voqea ko'rsatiladi, o'quvchi yilni yozadi. Birinchi javob serverda tekshiriladi (Leitner qutisi);
 * xato kartochka seans oxirida bir marta qayta chiqadi (bu takror faqat mashq — qutiga ta'sir qilmaydi).
 */
export function CardsView({ onExit }: { onExit: () => void }) {
  const [ov, setOv] = useState<CardsOverview | null>(null);
  const [queue, setQueue] = useState<Item[] | null>(null);
  const [idx, setIdx] = useState(0);
  const [input, setInput] = useState("");
  const [res, setRes] = useState<(CardCheck & { retry?: boolean }) | null>(null);
  const [score, setScore] = useState({ ok: 0, total: 0 });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const load = () => api.cards().then(setOv).catch((e) => setError(e.message));
  useEffect(() => { load(); }, []);
  useEffect(() => { if (queue && !res) inputRef.current?.focus(); }, [queue, idx, res]);

  async function start() {
    haptic.tap(); setError(""); setBusy(true);
    try {
      const { cards } = await api.cardsSession();
      setQueue(cards); setIdx(0); setInput(""); setRes(null); setScore({ ok: 0, total: 0 });
    } catch (e: any) { setError(e.message); } finally { setBusy(false); }
  }

  async function check(answer: string) {
    const card = queue![idx];
    setError("");
    if (card.retry) {
      // takror: yil allaqachon ma'lum, serverga yubormaymiz
      const given = /\d{3,4}/.exec(answer)?.[0];
      const g = given ? Number(given) : null;
      const ok = g === card.year;
      if (ok) haptic.success(); else haptic.warn();
      setRes({ id: card.id, correct: ok, given: g, year: card.year!, box: 1, dueDay: "", diff: g === null ? null : g - card.year!, retry: true });
      return;
    }
    setBusy(true);
    try {
      const r = await api.cardsCheck(card.id, answer);
      setRes(r);
      setScore((s) => ({ ok: s.ok + (r.correct ? 1 : 0), total: s.total + 1 }));
      if (r.correct) haptic.success();
      else { haptic.warn(); setQueue((q) => [...q!, { ...card, retry: true, year: r.year }]); }
    } catch (e: any) { setError(e.message); } finally { setBusy(false); }
  }

  function next() {
    haptic.select(); setIdx((i) => i + 1); setInput(""); setRes(null);
  }

  if (queue) {
    const card = queue[idx];
    if (!card) return (
      <main className="state enter">
        <div className="glyph"><IconCheck /></div>
        <h1 className="t-title2">Seans tugadi</h1>
        <p className="muted">{score.total ? <>Birinchi urinishda: <b>{score.ok} / {score.total}</b> to&apos;g&apos;ri</> : "Bugun takrorlash uchun kartochka yo'q"}</p>
        <button className="btn filled" onClick={() => { setQueue(null); load(); }}>Kartochkalarga qaytish</button>
      </main>
    );
    const firstPass = queue.filter((c) => !c.retry).length;
    return (
      <>
        <header className="navbar">
          <div className="navbar-row">
            <button className="btn plain" onClick={() => { setQueue(null); load(); }}><IconChevronLeft size={20} />Kartochkalar</button>
            <div className="nav-title"><span className="t-headline">{card.retry ? "Takror" : `${Math.min(idx + 1, firstPass)} / ${firstPass}`}</span><span className="t-cap">Sana kartochkalari</span></div>
            <span className="pill">{card.box ? `${card.box}-quti` : "yangi"}</span>
          </div>
          <div className="progress"><i style={{ width: `${(Math.min(idx, queue.length) / queue.length) * 100}%` }} /></div>
        </header>
        <main className="exam-body">
          <div key={`${card.id}:${idx}`} className="flash enter">
            <div className="flash-meta">{card.topicLabel ?? "Tarix"} · {card.variantIds.map((v) => vname(v)).join(", ")}</div>
            <div className="flash-text">{card.text}</div>
            {res ? (
              <div className={`flash-year ${res.correct ? "ok" : "bad"}`}>{res.year}</div>
            ) : (
              <input
                ref={inputRef}
                className="flash-input"
                inputMode="numeric"
                pattern="[0-9]*"
                maxLength={4}
                placeholder="Yil"
                aria-label="Yilni kiriting"
                value={input}
                onChange={(e) => setInput(e.target.value.replace(/\D/g, ""))}
                onKeyDown={(e) => { if (e.key === "Enter" && input.length >= 3 && !busy) check(input); }}
              />
            )}
          </div>
          {res && (
            <div className={`feedback ${res.correct ? "ok" : "bad"}`}>
              {res.correct
                ? <><IconCheck size={20} />To&apos;g&apos;ri!{!res.retry && ` Keyingi takrorlash: ${fmtDay(res.dueDay)}`}</>
                : <><IconInfo size={20} />{res.given === null ? "Yil: " + res.year : `Siz: ${res.given} · ${Math.abs(res.diff!)} yil ${res.diff! > 0 ? "keyin" : "oldin"}`}{!res.retry && " · seans oxirida yana chiqadi"}</>}
            </div>
          )}
          {error && <p className="err t-foot">{error}</p>}
        </main>
        <div className="dock">
          <div>
            {res ? (
              <button className="btn filled block" onClick={next}>Keyingi<IconChevronRight size={20} /></button>
            ) : (
              <div className="btn-row" style={{ marginTop: 0 }}>
                <button className="btn" disabled={busy} onClick={() => check("")}>Bilmayman</button>
                <button className="btn filled" disabled={busy || input.length < 3} onClick={() => check(input)}>{busy ? "…" : "Tekshirish"}</button>
              </div>
            )}
          </div>
        </div>
      </>
    );
  }

  const max = ov ? Math.max(1, ...ov.boxes) : 1;
  return (
    <>
      <main className="screen enter">
        <button className="btn plain back-btn" style={{ marginLeft: -8 }} onClick={onExit}><IconChevronLeft size={20} />Orqaga</button>
        <h1 className="t-large">Sana kartochkalari</h1>
        <p className="t-sub muted" style={{ margin: "6px 0 0" }}>Barcha variantlardagi voqealar va ularning yillari. Yilni yozing: to&apos;g&apos;ri bo&apos;lsa kartochka keyingi qutiga o&apos;tadi va kamroq chiqadi, xato bo&apos;lsa — ertaga yana.</p>
        <div className="mini-stats">
          <div className="mini"><b>{ov?.due ?? "—"}</b><span>takrorlash</span></div>
          <div className="mini"><b>{ov?.fresh ?? "—"}</b><span>yangi</span></div>
          <div className="mini good"><b>{ov ? `${ov.learned}/${ov.total}` : "—"}</b><span>o&apos;rganilgan</span></div>
        </div>
        {ov && ov.boxes.some((b) => b > 0) && (
          <section className="section">
            <h2 className="section-h">Qutilar</h2>
            <div className="group">
              {ov.boxes.map((n, i) => (
                <div className="row box-row" key={i}>
                  <span className="box-l">{BOX_LABEL[i + 1]}</span>
                  <span className="bar grow"><i className={i >= 3 ? "hi" : i >= 1 ? "mid" : "lo"} style={{ width: `${(n / max) * 100}%` }} /></span>
                  <span className="value">{n}</span>
                </div>
              ))}
            </div>
            <p className="section-f">4–5-qutidagi kartochkalar &quot;o&apos;rganilgan&quot; hisoblanadi.</p>
          </section>
        )}
        {ov && ov.hidden > 0 && <p className="section-f" style={{ marginTop: 16 }}>Hozir yechayotgan imtihoningiz tugaguncha {ov.hidden} ta kartochka yashirilgan.</p>}
        {error && <p className="err t-foot">{error}</p>}
      </main>
      <div className="dock">
        <div>
          <button className="btn filled block" disabled={busy || !ov || ov.due + ov.fresh === 0} onClick={start}>
            {!ov ? "…" : ov.due + ov.fresh === 0 ? "Bugunga hammasi takrorlandi ✓" : `Boshlash · ${Math.min(20, ov.due + Math.min(ov.fresh, 10))} ta kartochka`}
          </button>
        </div>
      </div>
    </>
  );
}
