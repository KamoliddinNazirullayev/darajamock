"use client";
import { useEffect, useRef, useState } from "react";
import { api, type SurveyStateDto } from "@/lib/api-client";
import { OTHER_MAX, localText, type SurveyAnswer } from "@/lib/survey";
import { T } from "@/lib/i18n";
import { useLang } from "@/lib/lang";
import { haptic, tg } from "@/lib/tg";
import { Logo } from "./Brand";
import { IconChevronLeft } from "./icons";

/**
 * So'rovnoma (bot xabaridagi tugmadan to'g'ridan-to'g'ri ochiladi — anketa va bosh sahifasiz).
 * Savollar birma-bir; har javob darhol serverga saqlanadi, oxirgisidan keyin avtomatik yakunlanadi.
 */
export function SurveyView({ id, onDone }: { id: string; onDone: () => void }) {
  const lang = useLang();
  const [d, setD] = useState<SurveyStateDto | null>(null);
  const [err, setErr] = useState("");
  const [step, setStep] = useState(-1); // -1 = kirish, 0..n-1 = savol, n = yakun
  const [answers, setAnswers] = useState<Record<string, SurveyAnswer>>({});
  const [other, setOther] = useState("");
  const [busy, setBusy] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    api.survey(id)
      .then((r) => { setD(r); setAnswers(r.answers); if (r.finished) setStep(r.survey.questions.length); })
      .catch((e) => setErr(e?.message ?? T("Xatolik")));
    return () => { if (timer.current) clearTimeout(timer.current); };
  }, [id]);

  const L = (x: { uz: string; ru: string }) => localText(x, lang);
  if (err && !d) return <Center><p className="t-body">{err}</p><button className="btn filled" onClick={onDone}>{T("Ilovaga o'tish")}</button></Center>;
  if (!d) return <Center><div className="spinner" /></Center>;

  const qs = d.survey.questions;
  const n = qs.length;
  const firstOpen = () => { const i = qs.findIndex((q) => !answers[q.id]); return i < 0 ? n - 1 : i; };

  const finish = async () => {
    setBusy(true); setErr("");
    try { await api.surveySubmit(id); haptic.success(); setStep(n); }
    catch (e: any) { setErr(e?.message ?? T("Xatolik")); haptic.warn(); }
    finally { setBusy(false); }
  };

  const choose = async (qid: string, oid: string, text?: string) => {
    const opt = qs.find((q) => q.id === qid)?.options.find((o) => o.id === oid);
    const value: SurveyAnswer = text ? { o: oid, other: text } : { o: oid };
    setAnswers((a) => ({ ...a, [qid]: value }));
    haptic.select();
    if (opt?.other && text === undefined) { setOther(answers[qid]?.o === oid ? answers[qid]?.other ?? "" : ""); return; } // "Boshqa" — avval matn
    setBusy(true); setErr("");
    try {
      await api.surveyAnswer(id, qid, oid, text);
      const next = step + 1;
      if (next >= n) await finish();
      else timer.current = setTimeout(() => { setStep(next); setOther(""); }, 220);
    } catch (e: any) { setErr(e?.message ?? T("Xatolik")); haptic.warn(); }
    finally { setBusy(false); }
  };

  // --- yakun / yopilgan ---
  if (d.closed && !d.finished && step < n) {
    return <Center><b className="t-title2">{T("So'rovnoma yakunlangan")}</b><p className="t-body muted">{T("Qatnashmoqchi bo'lganingiz uchun rahmat!")}</p><button className="btn filled" onClick={onDone}>{T("Ilovaga o'tish")}</button></Center>;
  }
  if (step >= n) {
    const app = tg();
    return (
      <Center>
        <div className="sv-done" aria-hidden="true">✓</div>
        <b className="t-title2">{T("Rahmat!")}</b>
        <p className="t-body muted" style={{ maxWidth: 320 }}>{T("Javoblaringiz qabul qilindi. Ular Daraja Mock'ni siz uchun yaxshiroq qilishga yordam beradi.")}</p>
        <div className="sv-actions">
          <button className="btn filled large" onClick={onDone}>{T("Ilovaga o'tish")}</button>
          {app?.initData && <button className="btn plain" onClick={() => app.close()}>{T("Yopish")}</button>}
        </div>
      </Center>
    );
  }

  // --- kirish ---
  if (step < 0) {
    const started = Object.keys(answers).length > 0;
    return (
      <main className="screen enter sv">
        <div className="sv-intro">
          <Logo height={34} />
          <h1 className="t-large" style={{ margin: "18px 0 8px" }}>{L(d.survey.title)}</h1>
          <p className="t-body muted">{L(d.survey.intro)}</p>
          <div className="sv-chips"><span>📝 {T("{n} ta savol", { n })}</span><span>⏱ {T("~3 daqiqa")}</span><span>🔒 {T("Maxfiy")}</span></div>
        </div>
        <button className="btn filled large sv-cta" onClick={() => { haptic.tap(); setStep(started ? firstOpen() : 0); }}>
          {started ? T("Davom etish") : T("Boshlash")}
        </button>
      </main>
    );
  }

  // --- savol ---
  const q = qs[step];
  const cur = answers[q.id];
  const curOpt = q.options.find((o) => o.id === cur?.o);
  return (
    <main className="screen sv" key={q.id}>
      <div className="sv-top">
        <button className="btn plain sv-back" disabled={busy} onClick={() => { haptic.select(); setStep(step - 1); setOther(""); }} aria-label={T("Orqaga")}><IconChevronLeft size={20} /></button>
        <div className="bar sv-bar" aria-hidden="true"><i className="fill" style={{ width: `${((step + 1) / n) * 100}%` }} /></div>
        <span className="sv-count">{step + 1}/{n}</span>
      </div>
      <h2 className="sv-q enter">{L(q.text)}</h2>
      <div className="sv-opts enter" role="radiogroup">
        {q.options.map((o) => (
          <button key={o.id} role="radio" aria-checked={cur?.o === o.id} disabled={busy} className={`sv-opt${cur?.o === o.id ? " on" : ""}`} onClick={() => choose(q.id, o.id)}>
            <span className="sv-radio" aria-hidden="true" />{L(o.text)}
          </button>
        ))}
      </div>
      {curOpt?.other && (
        <div className="sv-other enter">
          <textarea className="field solid" rows={2} maxLength={OTHER_MAX} autoFocus value={other} placeholder={T("Qisqacha yozing (ixtiyoriy)")} onChange={(e) => setOther(e.target.value)} />
          <button className="btn filled large" disabled={busy} onClick={() => choose(q.id, curOpt.id, other.trim())}>{step + 1 === n ? T("Yakunlash") : T("Keyingi")}</button>
        </div>
      )}
      {err && <p className="section-f err">{err}</p>}
      {busy && step + 1 === n && <p className="t-foot muted" style={{ textAlign: "center" }}>{T("Yuborilmoqda…")}</p>}
    </main>
  );
}

const Center = ({ children }: { children: React.ReactNode }) => <main className="screen sv sv-center enter">{children}</main>;
