"use client";
import { useEffect, useState } from "react";
import { api, type GoalDto, type GoalPlanItem } from "@/lib/api-client";
import { TARGET_LEVELS } from "@/lib/profile";
import { haptic } from "@/lib/tg";
import { T } from "@/lib/i18n";
import { Sheet } from "./Sheet";
import { IconCheck, IconChevronRight } from "./icons";

const fmtDay = (d: string) => d.split("-").reverse().join(".");
const todayIso = () => new Date(Date.now() + 5 * 3600_000).toISOString().slice(0, 10);
/** Reja bandi nomi: server o'zbekcha matni o'rniga id bo'yicha (tarjima uchun). */
const planTitle = (p: GoalPlanItem, weak?: string) =>
  p.id === "daily" ? T("Kunlik test") : p.id === "exam" ? T("To'liq mock imtihon") : weak ? `${T("Mashq")}: ${T(weak)}` : T("Mavzular bo'yicha mashq");
const EMOJI: Record<GoalPlanItem["id"], string> = { daily: "🔥", exam: "📝", practice: "🎯" };

/**
 * Bosh sahifa: Maqsadim — maqsad daraja, imtihongacha kunlar, joriy (taxminiy) daraja va haftalik reja.
 * Maqsad yo'q bo'lsa — qo'yishga taklif.
 */
export function GoalCard({ g: given, onGoal, onDaily, onPractice, onStart, onChanged }: {
  /** Bosh sahifa ma'lumotni o'zi yuklasa (sanoq bilan umumiy) */ g?: GoalDto | null; onGoal?: (g: GoalDto) => void;
  onDaily: () => void; onPractice: (topic: string | null) => void; onStart: () => void; onChanged?: (level: string | null) => void;
}) {
  const [own, setOwn] = useState<GoalDto | null>(null);
  const [edit, setEdit] = useState(false);
  useEffect(() => { if (given === undefined) api.goal().then(setOwn).catch(() => {}); }, [given]);
  const g = given === undefined ? own : given;
  const setG = (n: GoalDto) => { setOwn(n); onGoal?.(n); };
  if (!g) return null;

  const open = () => { haptic.tap(); setEdit(true); };
  const sheet = edit && (
    <GoalSheet g={g} onClose={() => setEdit(false)} onSaved={(n) => { setG(n); setEdit(false); onChanged?.(n.level); }} />
  );

  if (!g.level) {
    return (
      <>
        <button className="goal goal-empty" onClick={open}>
          <span className="goal-emoji">🎯</span>
          <span className="grow">
            <b>{T("Maqsad qo'ying")}</b>
            <span className="t-foot muted">{T("Daraja va imtihon kunini tanlang — haftalik reja tuzib beramiz")}</span>
          </span>
          <IconChevronRight className="chev" size={18} />
        </button>
        {sheet}
      </>
    );
  }

  // taraqqiyot: joriy ball / maqsad chegarasi
  const pct = g.current !== null && g.min ? Math.min(100, Math.round((g.current / g.min) * 100)) : 0;
  const act = (p: GoalPlanItem) => { haptic.tap(); if (p.id === "daily") onDaily(); else if (p.id === "exam") onStart(); else onPractice(p.topic ?? null); };

  return (
    <>
      <section className="goal" id="goal">
        <div className="goal-head">
          <div>
            <div className="eyebrow">{T("Maqsadim")}</div>
            <div className="goal-title">
              <span className="goal-lvl">{g.level}</span>
              <span>{T("{n}+ ball", { n: g.min })}</span>
            </div>
          </div>
          <button className="btn plain small" onClick={open}>{T("O'zgartirish")}</button>
        </div>

        <div className="goal-nums">
          <div><b>{g.current ?? "—"}</b><span>{T("joriy daraja")}</span></div>
          <div><b className={g.reached ? "good-t" : ""}>{g.gap === null ? "—" : g.reached ? "✓" : g.gap}</b><span>{g.reached ? T("erishdingiz") : T("ball qoldi")}</span></div>
          <div><b>{g.daysLeft ?? "—"}</b><span>{g.examDate ? `${T("kun")} · ${fmtDay(g.examDate)}` : T("kun qoldi")}</span></div>
        </div>
        <div className="goal-bar" aria-label={`${pct}%`}><i style={{ width: `${pct}%` }} /><s style={{ left: "100%" }} /></div>
        <p className="t-foot muted goal-note">
          {g.current === null ? T("Diagnostikadan o'ting yoki imtihon topshiring — joriy darajangiz va rejangiz shundan hisoblanadi.")
            : g.reached ? T("Joriy darajangiz maqsaddan yuqori. Barqaror ushlab turing!")
            : g.perWeek ? T("Har hafta o'rtacha +{n} ball qo'shish kerak.", { n: g.perWeek })
            : !g.examDate ? T("Imtihon kunini qo'shsangiz, haftalik sur'atni hisoblaymiz.") : ""}
          {g.current !== null && <>{" "}{g.source === "blits" ? T("Taxminiy: diagnostika (10 savol) bo'yicha — to'liq imtihon aniqroq.") : T("Taxminiy: oxirgi 3 imtihon o'rtachasi.")}</>}
          {g.intensity === "high" && <>{" "}{T("Vaqt kam — reja zichlashtirildi.")}</>}
        </p>

        <div className="goal-week-h">
          <span className="t-foot" style={{ fontWeight: 600 }}>{T("Shu hafta")} · {fmtDay(g.week.start).slice(0, 5)}–{fmtDay(g.week.end).slice(0, 5)}</span>
          <span className={`pill${g.week.done === g.week.plan.length ? " ok" : ""}`}>{g.week.done}/{g.week.plan.length}</span>
        </div>
        <div className="goal-plan">
          {g.week.plan.map((p) => {
            const ok = p.done >= p.target;
            return (
              <button key={p.id} className={`gp${ok ? " done" : ""}`} onClick={() => act(p)}>
                <span className="gp-icon">{ok ? <IconCheck size={16} strokeWidth={3} /> : EMOJI[p.id]}</span>
                <span className="grow">
                  <span className="gp-title">{planTitle(p, g.weak[0]?.label)}</span>
                  <span className="gp-bar"><i style={{ width: `${(p.done / p.target) * 100}%` }} /></span>
                </span>
                <span className="gp-n">{p.done}/{p.target} {T(p.unit)}</span>
              </button>
            );
          })}
        </div>
        {g.weak.length > 1 && (
          <p className="t-foot muted goal-note">{T("Zaif mavzular: {list}", { list: g.weak.map((w) => `${T(w.label)} (${w.percent}%)`).join(", ") })}</p>
        )}
      </section>
      {sheet}
    </>
  );
}

function GoalSheet({ g, onClose, onSaved }: { g: GoalDto; onClose: () => void; onSaved: (g: GoalDto) => void }) {
  const [level, setLevel] = useState<string | null>(g.level ?? "B");
  const [date, setDate] = useState(g.examDate ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function save(clear = false) {
    setBusy(true); setError("");
    try { const n = await api.setGoal(clear ? null : level, clear ? null : date || null); haptic.success(); onSaved(n); }
    catch (e) { setError(e instanceof Error ? e.message : T("Xatolik")); haptic.warn(); }
    finally { setBusy(false); }
  }
  return (
    <Sheet title={T("Maqsadim")} onClose={onClose}>
      <section className="section" style={{ marginTop: 0 }}>
        <h2 className="section-h">{T("Qaysi darajani olmoqchisiz?")}</h2>
        <div className="segmented" role="radiogroup">
          {TARGET_LEVELS.map((l) => (
            <button key={l} type="button" role="radio" aria-checked={level === l} onClick={() => { haptic.select(); setLevel(l); }}>{l}</button>
          ))}
        </div>
      </section>
      <section className="section">
        <h2 className="section-h">{T("Imtihon kuni (ixtiyoriy)")}</h2>
        <input className="field solid" type="date" value={date} min={todayIso()} onChange={(e) => setDate(e.target.value)} />
        <p className="section-f">{T("Sana bo'lsa, har hafta qancha ball qo'shish kerakligini hisoblaymiz.")}</p>
      </section>
      {error && <p className="err t-foot">{error}</p>}
      <button className="btn filled block" style={{ marginTop: 16 }} disabled={busy || !level} onClick={() => save()}>{T("Saqlash")}</button>
      {g.level && <button className="btn plain block" style={{ marginTop: 6, color: "var(--red)" }} disabled={busy} onClick={() => save(true)}>{T("Maqsadni o'chirish")}</button>}
    </Sheet>
  );
}

/**
 * Bosh sahifa tepasidagi sanoq: imtihongacha kunlar va joriy → maqsad daraja (taxminiy). Bosilsa — Maqsadim kartasiga.
 * Imtihon kuni bo'lmasa ko'rinmaydi (Maqsadim kartasi sana so'raydi).
 */
export function Countdown({ g }: { g: GoalDto | null }) {
  if (!g?.examDate || g.daysLeft === null) return null;
  const go = () => { haptic.tap(); document.getElementById("goal")?.scrollIntoView({ behavior: "smooth", block: "start" }); };
  const weeks = Math.floor(g.daysLeft / 7);
  return (
    <button className="countdown" onClick={go} aria-label={T("Imtihongacha {n} kun", { n: g.daysLeft })}>
      <span className="cd-num"><b>{g.daysLeft}</b><span>{T("kun")}</span></span>
      <span className="grow">
        <span className="cd-title">{g.daysLeft === 0 ? T("Imtihon bugun! Omad!") : T("Imtihongacha")}</span>
        <span className="t-foot muted">{fmtDay(g.examDate)}{weeks >= 1 ? ` · ${T("{n} hafta", { n: weeks })}` : ""}</span>
      </span>
      {g.level && (
        <span className="cd-lvl">
          {g.currentLevel ? <><span className="cd-cur">{g.currentLevel === "—" ? T("C dan past") : g.currentLevel}</span><span className="muted">→</span></> : null}
          <span className="cd-goal">{g.level}</span>
        </span>
      )}
    </button>
  );
}
