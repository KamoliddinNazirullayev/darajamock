"use client";
import { vname } from "@/lib/variants";
import { useEffect, useState } from "react";
import { api, unitKeys, type CheckDto, type PracticeDto } from "@/lib/api-client";
import { haptic } from "@/lib/tg";
import { QuestionView, type Mark } from "./QuestionView";
import { IconCheck, IconChevronLeft, IconChevronRight, IconInfo, IconTarget, IconTimer } from "./icons";
import { EmptyState } from "./Empty";
import { BlitsView, PracticeScore } from "./Blits";
import { T } from "@/lib/i18n";

const COUNTS = [10, 20, 30] as const;

/**
 * Mashq: mavzular belgilanadi (bir nechtasi — aralash, hech biri — barcha mavzulardan), savollar soni 10/20/30 va rejim:
 * vaqtsiz — har javob darhol tekshiriladi; vaqtli — faqat test savollari, deadline serverda, natija oxirida (BlitsView).
 * Ballga kirmaydi; xato javoblar xatolar daftariga tushadi.
 */
export function PracticeView({ onExit, onReport, topic }: { onExit: () => void; onReport: (variantId: string, label: string) => void; topic?: string | null }) {
  const [topics, setTopics] = useState<PracticeDto["topics"] | null>(null);
  const [hidden, setHidden] = useState(0);
  const [set, setSet] = useState<PracticeDto | null>(null);
  const [topicLabel, setTopicLabel] = useState("");
  const [idx, setIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [checked, setChecked] = useState<Record<string, CheckDto>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sel, setSel] = useState<string[]>([]);
  const [count, setCount] = useState<number>(10);
  const [timed, setTimed] = useState(false);
  const [timedRun, setTimedRun] = useState<{ topics: string[]; count: number; title: string } | null>(null);
  const [summary, setSummary] = useState(false);

  useEffect(() => {
    api.practice().then((d) => {
      setTopics(d.topics); setHidden(d.hidden ?? 0);
      // Maqsadim rejasidan: zaif mavzu darhol ochiladi
      const t = topic ? d.topics.find((x) => x.id === topic) : undefined;
      if (t) { setSel([t.id]); pick([t.id], T(t.label), 10); }
    }).catch((e) => setError(e.message));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => { window.scrollTo(0, 0); }, [idx, set]);

  async function pick(ids: string[], label: string, n: number) {
    haptic.tap();
    setBusy(true);
    setError("");
    try {
      setSet(await api.practice(ids.length ? ids.join(",") : "all", n));
      setTopicLabel(label);
      setIdx(0); setAnswers({}); setChecked({}); setSummary(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : T("Xatolik"));
    } finally {
      setBusy(false);
    }
  }

  const selLabel = () => {
    if (!sel.length) return T("Barcha mavzular aralash");
    if (sel.length === 1) return T(topics?.find((t) => t.id === sel[0])?.label ?? "");
    return T("{n} ta mavzu aralash", { n: sel.length });
  };
  const startSession = () => {
    if (timed) { haptic.tap(); setTimedRun({ topics: sel.length ? sel : ["all"], count, title: selLabel() }); }
    else pick(sel, selLabel(), count);
  };
  const toggle = (id: string) => { haptic.select(); setSel((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id])); };

  if (timedRun)
    return <BlitsView key={JSON.stringify(timedRun)} practice={timedRun} onExit={() => setTimedRun(null)} onExam={onExit}
      onPractice={(t) => { setTimedRun(null); setTimed(false); setSel([t]); pick([t], T(topics?.find((x) => x.id === t)?.label ?? ""), 10); }} />;

  // --- mavzu tanlash ---
  if (!set) {
    return (
      <>
      <main className="screen enter">
        <button className="btn plain back-btn" style={{ marginLeft: -8 }} onClick={onExit}><IconChevronLeft size={20} />{T("Orqaga")}</button>
        <h1 className="t-large">{T("Mashq")}</h1>
        <p className="t-sub muted" style={{ margin: "6px 0 0" }}>{T("Mavzularni belgilang, savollar sonini va rejimni tanlang. Mashq ballga kirmaydi, xatolar daftarga tushadi.")}</p>
        {topics?.length === 0 && (
          <EmptyState icon={<IconTarget />} tone="green" title="Hozircha mashq savoli yo'q"
            text={hidden > 0 ? "Hozir yechayotgan imtihoningiz varianti tugaguncha mashqda yopiq. Imtihonni yakunlang — savollar qaytadi." : "Savollar bazasi hali yuklanmagan. Birozdan so'ng qayta urinib ko'ring."}
            actions={[{ label: "Orqaga", onClick: onExit, primary: true }]} />
        )}
        {topics?.length !== 0 && <>
        <section className="section">
          <h2 className="section-h">{T("Sozlamalar")}</h2>
          <div className="group pset">
            <div className="row"><span className="grow">{T("Savollar soni")}</span>
              <div className="segmented pseg" role="radiogroup">
                {COUNTS.map((n) => <button key={n} role="radio" aria-checked={count === n} onClick={() => { haptic.select(); setCount(n); }}>{n}</button>)}
              </div>
            </div>
            <div className="row"><span className="grow">{T("Rejim")}</span>
              <div className="segmented pseg wide" role="radiogroup">
                <button role="radio" aria-checked={!timed} onClick={() => { haptic.select(); setTimed(false); }}>{T("Vaqtsiz")}</button>
                <button role="radio" aria-checked={timed} onClick={() => { haptic.select(); setTimed(true); }}><IconTimer size={15} /> {T("Vaqtli")}</button>
              </div>
            </div>
          </div>
          <p className="section-f">{timed
            ? T("Vaqtli: faqat test savollari, har savolga 1,5 daqiqa, natija oxirida.")
            : T("Vaqtsiz: har bir javob darhol tekshiriladi.")}</p>
        </section>
        <section className="section">
          <h2 className="section-h">{T("Mavzular")}{sel.length ? ` · ${sel.length}` : ""}</h2>
          <div className="group">
            {!topics && !error && <div className="row"><div className="spinner" style={{ margin: "8px auto" }} /></div>}
            {topics?.map((t) => {
              const on = sel.includes(t.id);
              return (
                <button className={`row pick-row${on ? " on" : ""}`} key={t.id} role="checkbox" aria-checked={on} onClick={() => toggle(t.id)} disabled={busy}>
                  <span className="pick-box">{on && <IconCheck size={14} strokeWidth={3} />}</span>
                  <span className="grow">{T(t.label)}</span>
                  <span className="value num">{t.count}</span>
                </button>
              );
            })}
          </div>
          <p className="section-f">{T("Bir nechta mavzuni belgilasangiz — aralash. Hech birini belgilamasangiz — barcha mavzulardan.")}</p>
          {hidden > 0 && <p className="section-f">{T("Hozir yechayotgan imtihoningiz varianti tugaguncha mashqda yo'q.")}</p>}
          {error && <p className="err t-foot" style={{ margin: "8px 16px 0" }}>{error}</p>}
        </section>
        </>}
      </main>
      {topics && topics.length > 0 && (
        <div className="dock"><div>
          <button className="btn filled block" disabled={busy} onClick={startSession}>
            {busy ? "…" : <>{timed ? <IconTimer size={20} /> : <IconTarget size={20} />}{T("Boshlash · {n} savol", { n: count })}</>}
          </button>
          <span className="hint t-cap muted">{selLabel()}</span>
        </div></div>
      )}
      </>
    );
  }

  if (summary) {
    // vaqtsiz mashqni o'rtada tugatish mumkin — foiz faqat tekshirilgan savollardan
    const total = Object.keys(checked).length;
    const right = Object.values(checked).filter((c) => c.units.every((u) => u.correct)).length;
    const wrong = Object.keys(checked).length - right;
    return (
      <>
        <main className="screen enter">
          <h1 className="t-large">{T("Mashq natijasi")}</h1>
          <PracticeScore correct={right} total={total} title={topicLabel} />
          <p className="section-f">{T("Tekshirilgan: {n} ta", { n: total })}{wrong ? ` · ${T("{n} ta xato daftarga tushdi", { n: wrong })}` : ""}</p>
          <div className="btn-row">
            <button className="btn" onClick={() => pick(sel, topicLabel, count)}>{T("Yana {n} ta", { n: count })}</button>
            <button className="btn" onClick={() => { setSet(null); setSummary(false); }}>{T("Mavzular")}</button>
          </div>
        </main>
      </>
    );
  }

  const q = set.questions[idx];
  const qid = q ? `${q.variantId}:${q.label}` : "";
  const res = q ? checked[qid] : undefined;
  const marks: Record<string, Mark> | undefined = res
    ? Object.fromEntries(res.units.map((u) => [u.key, { correct: u.correct, expected: u.expected }]))
    : undefined;
  const keys = q ? unitKeys(q) : [];
  const answered = keys.some((k) => answers[qid + k]);
  // javoblar variant+yorliq bo'yicha saqlanadi (turli variantlarda bir xil kalitlar bor)
  const qAnswers = Object.fromEntries(keys.filter((k) => answers[qid + k]).map((k) => [k, answers[qid + k]]));
  const allRight = res?.units.every((u) => u.correct);
  const doneCount = Object.keys(checked).length;
  const rightCount = Object.values(checked).filter((c) => c.units.every((u) => u.correct)).length;

  async function check() {
    if (!q) return;
    setBusy(true);
    setError("");
    try {
      const r = await api.check(q.variantId ?? "v07", q.label, Object.fromEntries(keys.map((k) => [k, answers[qid + k] ?? ""])));
      setChecked((c) => ({ ...c, [qid]: r }));
      if (r.units.every((u) => u.correct)) haptic.success(); else haptic.warn();
    } catch (e) {
      setError(e instanceof Error ? e.message : T("Tekshirib bo'lmadi"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <header className="navbar">
        <div className="navbar-row">
          <button className="btn plain" onClick={() => (Object.keys(checked).length ? setSummary(true) : setSet(null))}><IconChevronLeft size={20} />{T("Mavzular")}</button>
          <div className="nav-title">
            <span className="t-headline">{idx + 1} / {set.questions.length}</span>
            <span className="t-cap">{T(topicLabel)}</span>
          </div>
          <span className="pill"><IconCheck />{rightCount}/{doneCount}</span>
        </div>
        <div className="progress" aria-hidden="true"><i style={{ width: `${((idx + 1) / set.questions.length) * 100}%` }} /></div>
        <div style={{ height: 8 }} />
      </header>

      <main className="exam-body">
        {q && (
          <div key={qid} className="enter">
            <div className="t-foot muted" style={{ margin: "0 4px 6px", fontWeight: 600 }}>{vname(q.variantId)}</div>
            <QuestionView
              q={q}
              answers={qAnswers}
              marks={marks}
              saveVariant={q.variantId}
              onReport={() => onReport(q.variantId ?? "v07", q.label)}
              onChange={(k, v) => setAnswers((a) => { const n = { ...a }; if (v) n[qid + k] = v; else delete n[qid + k]; return n; })}
            />
            {res && (
              <div className={`feedback ${allRight ? "ok" : "bad"}`}>
                {allRight ? <><IconCheck size={20} /> {T("To'g'ri!")}</> : <><IconInfo size={20} /> {T("Xato. To'g'ri javob yashil bilan belgilangan.")}</>}
              </div>
            )}
            {res?.explanation && <div className="explain"><b>{T("Izoh|explain")}</b>{res.explanation}</div>}
            {error && <p className="err t-foot" style={{ margin: "10px 4px 0" }}>{error}</p>}
          </div>
        )}
      </main>

      <div className="dock">
        <div className="toolbar">
          <button className="btn" disabled={idx === 0} onClick={() => { haptic.select(); setIdx(idx - 1); }}><IconChevronLeft size={20} />{T("Oldingi")}</button>
          <span />
          {res ? (
            idx < set.questions.length - 1
              ? <button className="btn filled" onClick={() => { haptic.select(); setIdx(idx + 1); }}>{T("Keyingi")}<IconChevronRight size={20} /></button>
              : <button className="btn filled" onClick={() => { haptic.success(); setSummary(true); window.scrollTo(0, 0); }}>{T("Tugatish")}</button>
          ) : (
            <button className="btn filled" disabled={!answered || busy} onClick={check}>{busy ? "…" : T("Tekshirish")}</button>
          )}
        </div>
      </div>
    </>
  );
}
