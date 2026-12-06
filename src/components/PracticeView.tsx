"use client";
import { vname } from "@/lib/variants";
import { useEffect, useState } from "react";
import { api, unitKeys, type CheckDto, type PracticeDto } from "@/lib/api-client";
import { haptic } from "@/lib/tg";
import { QuestionView, type Mark } from "./QuestionView";
import { IconCheck, IconChevronLeft, IconChevronRight, IconInfo, IconTarget } from "./icons";
import { EmptyState } from "./Empty";
import { T } from "@/lib/i18n";

/**
 * Mashq rejimi: mavzu tanlanadi, savollar birma-bir; "Tekshirish" javobni darhol baholaydi.
 * Vaqt yo'q, javoblar saqlanmaydi va natijaga kirmaydi.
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

  useEffect(() => {
    api.practice().then((d) => {
      setTopics(d.topics); setHidden(d.hidden ?? 0);
      // Maqsadim rejasidan: zaif mavzu darhol ochiladi
      const t = topic ? d.topics.find((x) => x.id === topic) : undefined;
      if (t) pick(t.id, t.label);
    }).catch((e) => setError(e.message));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => { window.scrollTo(0, 0); }, [idx, set]);

  async function pick(id: string, label: string) {
    haptic.tap();
    setBusy(true);
    setError("");
    try {
      setSet(await api.practice(id));
      setTopicLabel(label);
      setIdx(0); setAnswers({}); setChecked({});
    } catch (e) {
      setError(e instanceof Error ? e.message : T("Xatolik"));
    } finally {
      setBusy(false);
    }
  }

  // --- mavzu tanlash ---
  if (!set) {
    return (
      <main className="screen enter">
        <button className="btn plain back-btn" style={{ marginLeft: -8 }} onClick={onExit}><IconChevronLeft size={20} />{T("Orqaga")}</button>
        <h1 className="t-large">{T("Mashq")}</h1>
        <p className="t-sub muted" style={{ margin: "6px 0 0" }}>{T("Mavzuni tanlang. Vaqt yo'q, har bir javob darhol tekshiriladi va natijaga kirmaydi.")}</p>
        {topics?.length === 0 && (
          <EmptyState icon={<IconTarget />} tone="green" title="Hozircha mashq savoli yo'q"
            text={hidden > 0 ? "Hozir yechayotgan imtihoningiz varianti tugaguncha mashqda yopiq. Imtihonni yakunlang — savollar qaytadi." : "Savollar bazasi hali yuklanmagan. Birozdan so'ng qayta urinib ko'ring."}
            actions={[{ label: "Orqaga", onClick: onExit, primary: true }]} />
        )}
        {topics?.length !== 0 && <section className="section">
          <h2 className="section-h">{T("Mavzular")}</h2>
          <div className="group">
            {!topics && !error && <div className="row"><div className="spinner" style={{ margin: "8px auto" }} /></div>}
            {topics?.map((t) => (
              <button className="row" key={t.id} onClick={() => pick(t.id, t.label)} disabled={busy}>
                <span className="grow">{T(t.label)}</span>
                <span className="value num">{t.count}</span>
                <IconChevronRight className="chev" size={18} />
              </button>
            ))}
          </div>
          {hidden > 0 && <p className="section-f">{T("Hozir yechayotgan imtihoningiz varianti tugaguncha mashqda yo'q.")}</p>}
          {error && <p className="err t-foot" style={{ margin: "8px 16px 0" }}>{error}</p>}
        </section>}
      </main>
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
          <button className="btn plain" onClick={() => setSet(null)}><IconChevronLeft size={20} />{T("Mavzular")}</button>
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
              : <button className="btn filled" onClick={() => setSet(null)}>{T("Tugatish")}</button>
          ) : (
            <button className="btn filled" disabled={!answered || busy} onClick={check}>{busy ? "…" : T("Tekshirish")}</button>
          )}
        </div>
      </div>
    </>
  );
}
