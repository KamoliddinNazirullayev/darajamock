"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { api, type BlitsResult, type BlitsState } from "@/lib/api-client";
import { vname } from "@/lib/variants";
import { haptic } from "@/lib/tg";
import { T } from "@/lib/i18n";
import { QuestionView, type Mark } from "./QuestionView";
import { IconBolt, IconCheck, IconChevronLeft, IconChevronRight, IconInfo, IconPencil, IconTarget, IconTimer } from "./icons";

const fmt = (sec: number) => `${String(Math.floor(sec / 60)).padStart(2, "0")}:${String(sec % 60).padStart(2, "0")}`;

/** practice berilsa — vaqtli mashq: kirish ekranisiz darhol boshlanadi, natijada daraja ko'rsatilmaydi. */
type Practice = { topics: string[]; count: number; title: string };
type Props = { resultId?: number | null; practice?: Practice; /** ro'yxatdan keyin: shaxsiy reja uchun, "Keyinroq" bilan */ onboarding?: boolean; onExit: () => void; onExam: () => void; onPractice: (topic: string) => void };

/**
 * Blits — 10 savollik qisqa diagnostika (8 daqiqa, deadline serverda).
 * Kirish ekrani → test → natija: taxminiy daraja, zaif mavzular, tahlil, keyingi qadam.
 */
export function BlitsView({ resultId, practice, onboarding, onExit, onExam, onPractice }: Props) {
  const [mode, setMode] = useState<"loading" | "intro" | "test" | "result">("loading");
  const [st, setSt] = useState<BlitsState | null>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [idx, setIdx] = useState(0);
  const [left, setLeft] = useState(0);
  const [result, setResult] = useState<BlitsResult | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [sure, setSure] = useState(false);
  const deadline = useRef(0);
  const done = useRef(false);

  const begin = useCallback(async () => {
    setBusy(true); setError("");
    try {
      const s = practice ? await api.practiceSession(practice.topics, practice.count) : await api.blitsStart();
      setSt(s); setAnswers(s.answers); setIdx(0); setResult(null); done.current = false;
      deadline.current = Date.now() + s.secondsLeft * 1000; setLeft(s.secondsLeft);
      setMode("test"); window.scrollTo(0, 0);
    } catch (e: any) { setError(e.message); if (practice) setMode("intro"); } finally { setBusy(false); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (resultId) {
      api.blitsResult(resultId).then((r) => { setResult(r); setSt(r.state ?? null); setMode("result"); }).catch((e) => { setError(e.message); setMode("intro"); });
      return;
    }
    if (practice) { begin(); return; }
    api.blits().then((o) => { if (o.inProgress) begin(); else setMode("intro"); }).catch(() => setMode("intro"));
  }, [resultId, begin]);

  const finish = useCallback(async () => {
    if (done.current || !st) return;
    done.current = true; setBusy(true);
    try { const r = await api.blitsSubmit(st.id); haptic.success(); setResult(r); setMode("result"); window.scrollTo(0, 0); }
    catch (e: any) { done.current = false; setError(e.message); } finally { setBusy(false); }
  }, [st]);

  useEffect(() => {
    if (mode !== "test") return;
    const t = setInterval(() => {
      const s = Math.max(0, Math.round((deadline.current - Date.now()) / 1000));
      setLeft(s);
      if (s === 0) finish();
    }, 1000);
    return () => clearInterval(t);
  }, [mode, finish]);
  useEffect(() => { if (mode === "test") window.scrollTo(0, 0); }, [idx, mode]);

  if (mode === "loading") return <main className="state"><div className="spinner" /></main>;

  if (mode === "intro" && practice)
    return <main className="state"><p className="err">{error}</p><button className="btn filled" onClick={onExit}>{T("Orqaga")}</button></main>;

  if (mode === "intro")
    return (
      <>
        <main className="screen enter">
          <h1 className="t-large">{onboarding ? T("Darajangizni bilib oling") : T("Diagnostika")}</h1>
          <p className="t-sub muted">{onboarding
            ? T("10 ta savol — har mavzudan bittadan. Natija bo'yicha imtihongacha shaxsiy reja tuzamiz: nimani va qancha mashq qilish kerak.")
            : T("10 ta savol — har mavzudan bittadan. Taxminiy darajangiz va zaif mavzularingizni bilib olasiz.")}</p>
          <section className="blits-intro">
            <div className="bi-mark"><IconBolt /></div>
            <div className="bi-facts">
              <div><b>10</b><span>{T("savol")}</span></div>
              <div><b>8</b><span>{T("daqiqa")}</span></div>
            </div>
          </section>
          <ol className="es-steps blits-steps">
            <li><span>1</span>{T("Har savolga bitta javob tanlang — bilmasangiz ham taxmin qiling")}</li>
            <li><span>2</span>{T("Vaqt tugasa yoki «Yakunlash»ni bossangiz — natija darhol chiqadi")}</li>
            <li><span>3</span>{T("Xatolar daftarga tushadi, zaif mavzularni mashq qilasiz")}</li>
          </ol>
          <p className="section-f">{T("Natija taxminiy: 10 savol bo'yicha. Aniq natija — to'liq imtihonda.")}</p>
          {error && <p className="err t-foot">{error}</p>}
        </main>
        <div className="dock"><div>
          <button className="btn filled block" disabled={busy} onClick={() => { haptic.tap(); begin(); }}>{busy ? "…" : <><IconBolt size={20} />{T("Diagnostikani boshlash")}</>}</button>
          {onboarding && <button className="btn plain block" style={{ marginTop: 4 }} disabled={busy} onClick={() => { haptic.select(); onExit(); }}>{T("Keyinroq")}</button>}
        </div></div>
      </>
    );

  if (mode === "result" && result) return <BlitsResultView r={result} st={st} practice={practice} onboarding={onboarding} onExam={onExam} onPractice={onPractice} onAgain={begin} onExit={onExit} busy={busy} />;

  if (!st) return <main className="state"><p className="err">{error}</p><button className="btn filled" onClick={onExit}>{T("Orqaga")}</button></main>;
  const q = st.questions[idx];
  const answered = Object.keys(answers).length;
  return (
    <>
      <header className="navbar">
        <div className="navbar-row">
          <button className="btn plain" style={sure ? { color: "var(--red)" } : undefined} onClick={() => { haptic.warn(); if (sure) finish(); else { setSure(true); setTimeout(() => setSure(false), 3000); } }}>{sure ? T("Tasdiqlang") : T("Yakunlash")}</button>
          <div className="nav-title"><span className="t-headline">{idx + 1} / {st.questions.length}</span><span className="t-cap">{practice ? T("Vaqtli mashq") : T("Diagnostika")} · {T("{n} javob", { n: answered })}</span></div>
          <span className={`pill${left < 60 ? " warn" : ""}`}><IconTimer />{fmt(left)}</span>
        </div>
        <div className="progress"><i style={{ width: `${(answered / st.questions.length) * 100}%` }} /></div>
        <div style={{ height: 8 }} />
      </header>
      <main className="exam-body">
        {q && (
          <div key={q.index} className="enter">
            <QuestionView
              q={q}
              answers={answers[String(q.index)] ? { [q.label]: answers[String(q.index)] } : {}}
              onChange={async (_k, v) => {
                setAnswers((a) => { const n = { ...a }; if (v) n[String(q.index)] = v; else delete n[String(q.index)]; return n; });
                try { await api.blitsAnswer(st.id, q.index, v); } catch (e: any) { if (e?.status === 409) finish(); }
              }}
            />
          </div>
        )}
        {error && <p className="err t-foot">{error}</p>}
      </main>
      <div className="dock">
        <div className="toolbar">
          <button className="btn" disabled={idx === 0} onClick={() => { haptic.select(); setIdx(idx - 1); }}><IconChevronLeft size={20} />{T("Oldingi")}</button>
          <span />
          {idx < st.questions.length - 1
            ? <button className="btn filled" onClick={() => { haptic.select(); setIdx(idx + 1); }}>{T("Keyingi")}<IconChevronRight size={20} /></button>
            : <button className="btn filled" disabled={busy} onClick={finish}>{busy ? "…" : T("Yakunlash")}</button>}
        </div>
      </div>
    </>
  );
}

function BlitsResultView({ r, st, practice, onboarding, onExam, onPractice, onAgain, onExit, busy }: { r: BlitsResult; st: BlitsState | null; practice?: Practice; onboarding?: boolean; onExam: () => void; onPractice: (t: string) => void; onAgain: () => void; onExit: () => void; busy: boolean }) {
  const [open, setOpen] = useState<number | null>(null);
  const pct = Math.round((r.correct / Math.max(1, r.total)) * 100);
  const strong = r.topics.filter((t) => t.correct === t.total);
  return (
    <>
      <main className="screen enter">
        <h1 className="t-large">{practice ? T("Mashq natijasi") : T("Diagnostika natijasi")}</h1>
        {practice ? <PracticeScore correct={r.correct} total={r.total} title={practice.title} /> : <section className="blits-score">
          <div className="bs-level">
            <span className="bs-cap">{T("Taxminiy daraja")}</span>
            <b>{r.level === "—" ? T("C dan past") : r.level}</b>
          </div>
          <div className="bs-nums">
            <div><b>{r.correct}<small>/{r.total}</small></b><span>{T("to'g'ri")}</span></div>
            <div><b>~{r.scaled}<small>/75</small></b><span>{T("ball")}</span></div>
          </div>
          <div className="bar"><i className={pct >= 70 ? "hi" : pct >= 45 ? "mid" : "lo"} style={{ width: `${pct}%` }} /></div>
          <p className="bs-note">{T("Taxminiy natija: 10 savol bo'yicha. Aniq natija — to'liq imtihonda.")}</p>
        </section>}

        <section className="section">
          <h2 className="section-h">{T("Zaif mavzular")}</h2>
          {r.weak.length ? (
            <div className="group">
              {r.weak.map((t) => (
                <button className="row with-icon" key={t.id} onClick={() => { haptic.tap(); onPractice(t.id); }}>
                  <span className="tile bg-red"><IconTarget /></span>
                  <span className="grow"><span style={{ display: "block" }}>{T(t.label)}</span><span className="t-foot muted">{T("Mashq qilish")}</span></span>
                  <IconChevronRight className="chev" size={16} />
                </button>
              ))}
            </div>
          ) : <p className="section-f" style={{ marginTop: 0 }}>{T("Zaif mavzu topilmadi — barakalla! Endi to'liq imtihonni sinab ko'ring.")}</p>}
          {strong.length > 0 && <p className="section-f">{T("Yaxshi")}: {strong.map((t) => T(t.label)).join(", ")}</p>}
        </section>

        <section className="section">
          <h2 className="section-h">{T("Savollar")}</h2>
          <div className="group">
            {r.items.map((it) => (
              <div className="row" role="button" tabIndex={0} key={it.index} aria-expanded={open === it.index} style={{ flexWrap: "wrap", cursor: "pointer" }}
                onClick={() => setOpen(open === it.index ? null : it.index)}
                onKeyDown={(e) => { if (e.target === e.currentTarget && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); setOpen(open === it.index ? null : it.index); } }}>
                <span className={`tile ${it.correct ? "bg-green" : "bg-red"}`}>{it.correct ? <IconCheck /> : <IconInfo />}</span>
                <span className="grow">{vname(it.variantId)} · {T("{label}-topshiriq", { label: it.label })}</span>
                <span className="t-foot muted">{it.given ?? "—"}{it.expected ? <> → <b style={{ color: "var(--green)" }}>{it.expected}</b></> : null}</span>
                {open === it.index && st && (() => {
                  const q = st.questions.find((x) => x.index === it.index);
                  if (!q) return null;
                  const marks: Record<string, Mark> | undefined = it.expected ? { [q.label]: { correct: it.correct, expected: it.expected } } : undefined;
                  return (
                    <div style={{ width: "100%", marginTop: 10 }} onClick={(e) => e.stopPropagation()}>
                      <QuestionView q={q} answers={it.given ? { [q.label]: it.given } : {}} marks={marks} onChange={() => {}} saveVariant={it.expected ? it.variantId : undefined} />
                      {it.explanation && <div className="explain"><b>{T("Izoh|explain")}</b>{it.explanation}</div>}
                    </div>
                  );
                })()}
              </div>
            ))}
          </div>
          <p className="section-f">{T("Xato javoblar xatolar daftariga tushdi.")}</p>
        </section>
        <div className="btn-row">
          <button className="btn" disabled={busy} onClick={() => { haptic.tap(); onAgain(); }}>{practice ? T("Yana {n} ta", { n: practice.count }) : T("Qayta topshirish")}</button>
          <button className="btn" onClick={onExit}>{practice ? T("Mavzular") : T("Bosh sahifa")}</button>
        </div>
      </main>
      {!practice && <div className="dock"><div>{onboarding
        ? <button className="btn filled block" onClick={() => { haptic.tap(); onExit(); }}><IconTarget size={20} />{T("Shaxsiy rejamni ko'rish")}</button>
        : <button className="btn filled block" onClick={() => { haptic.tap(); onExam(); }}><IconPencil size={20} />{T("To'liq imtihonga o'tish")}</button>}</div></div>}
    </>
  );
}

/** Mashq xulosasi: to'g'ri/jami, foiz va mavzu nomi (vaqtsiz va vaqtli mashqda umumiy). */
export function PracticeScore({ correct, total, title }: { correct: number; total: number; title: string }) {
  const pct = Math.round((correct / Math.max(1, total)) * 100);
  return (
    <section className="blits-score">
      <div className="bs-level">
        <span className="bs-cap">{title}</span>
        <b>{correct}<small style={{ fontSize: 22, opacity: .7 }}> / {total}</small></b>
      </div>
      <div className="bar"><i className={pct >= 70 ? "hi" : pct >= 45 ? "mid" : "lo"} style={{ width: `${pct}%` }} /></div>
      <p className="bs-note">{pct >= 80 ? T("Zo'r natija!") : pct >= 50 ? T("Yaxshi, davom eting") : T("Xatolar daftariga qo'shildi — takrorlang")} · {pct}%</p>
    </section>
  );
}
