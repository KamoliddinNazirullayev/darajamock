"use client";
import { useState } from "react";
import { api, type BlitsOverview, type GoalDto, type GoalPlanItem } from "@/lib/api-client";
import { TARGET_LEVELS } from "@/lib/profile";
import { haptic } from "@/lib/tg";
import { T } from "@/lib/i18n";
import { Sheet } from "./Sheet";
import { IconBolt, IconChevronRight } from "./icons";

const fmtDay = (d: string) => d.split("-").reverse().join(".");
const todayIso = () => new Date(Date.now() + 5 * 3600_000).toISOString().slice(0, 10);
/** Reja bandi nomi: server o'zbekcha matni o'rniga id bo'yicha (tarjima uchun). */
export const planTitle = (p: GoalPlanItem, weak?: string) =>
  p.id === "daily" ? T("Kunlik test") : p.id === "exam" ? T("To'liq imtihon") : weak ? `${T("Mashq")}: ${T(weak)}` : T("Mavzular bo'yicha mashq");
export const PLAN_EMOJI: Record<GoalPlanItem["id"], string> = { daily: "🔥", exam: "📝", practice: "🎯" };

/** Daraja nomi: "—" (C dan past) o'quvchiga tushunarli matn bilan. */
export const levelName = (l: string | null | undefined) => (!l || l === "—" ? T("C dan past") : l);

/**
 * Bosh sahifa: "Darajam" — diagnostika, maqsad va imtihongacha sanoq bitta ixcham kartada.
 * Batafsil (raqamlar, zaif mavzular, diagnostika, maqsadni o'zgartirish) — pastdan ochiladigan oynada.
 */
export function LevelCard({ g, blits, onGoal, onBlits, onPractice, onChanged }: {
  g: GoalDto | null; blits: BlitsOverview | null; onGoal: (g: GoalDto) => void;
  onBlits: (resultId?: number) => void; onPractice: (topic: string | null) => void; onChanged?: (level: string | null) => void;
}) {
  const [sheet, setSheet] = useState<"detail" | "edit" | null>(null);
  if (!g) return null;
  const tap = (f: () => void) => () => { haptic.tap(); f(); };
  const edit = sheet === "edit" && (
    <GoalSheet g={g} onClose={() => setSheet(null)} onSaved={(n) => { onGoal(n); setSheet(null); onChanged?.(n.level); }} />
  );

  // daraja hali noma'lum: diagnostikaga taklif
  if (g.current === null || blits?.inProgress) {
    const cont = !!blits?.inProgress;
    return (
      <>
        <button className="lvl-card lvl-invite" onClick={tap(() => onBlits())}>
          <span className="bc-icon"><IconBolt /></span>
          <span className="grow">
            <span className="lvl-eyebrow">{cont ? T("Davom etmoqda") : T("5 daqiqalik diagnostika")}</span>
            <b className="lvl-invite-t">{cont ? T("Diagnostikani davom ettiring") : T("Darajangizni bilib oling")}</b>
            <span className="t-foot muted">{g.level ? T("Maqsad: {level} · 10 savol", { level: g.level }) : T("10 savol · har mavzudan bittadan")}</span>
          </span>
          <IconChevronRight className="chev" size={18} />
        </button>
        {edit}
      </>
    );
  }

  const pct = g.min ? Math.max(3, Math.min(100, Math.round((g.current / g.min) * 100))) : 0;
  const basis = g.source === "blits" ? T("diagnostika bo'yicha") : T("oxirgi imtihonlar bo'yicha");
  return (
    <>
      <button className="lvl-card" onClick={tap(() => setSheet("detail"))} aria-label={T("Darajam")}>
        <span className="lvl-top">
          <span className="lvl-eyebrow">{T("Darajam")}</span>
          {g.daysLeft !== null && <span className="lvl-days"><b>{g.daysLeft}</b> {T("kun qoldi")}</span>}
        </span>
        <span className="lvl-row">
          <span className="lvl-cur">{levelName(g.currentLevel)}</span>
          {g.level && <><span className="lvl-arrow">→</span><span className="lvl-goal">{g.level}</span></>}
        </span>
        {g.level && <span className="goal-bar"><i style={{ width: `${pct}%` }} /></span>}
        <span className="t-foot muted lvl-note">
          {!g.level ? T("Maqsad qo'ysangiz, haftalik reja tuzamiz.")
            : g.reached ? T("Maqsadga erishdingiz. Barqaror ushlab turing!")
            : T("Maqsadgacha {n} ball", { n: g.gap ?? 0 })}
          {" · "}{T("taxminiy, {basis}", { basis })}
        </span>
        <span className="lvl-more">{T("Batafsil")} <IconChevronRight size={14} /></span>
      </button>

      {sheet === "detail" && (
        <Sheet title={T("Darajam")} onClose={() => setSheet(null)}>
          <div className="goal-nums" style={{ marginTop: 0 }}>
            <div><b>{g.current}</b><span>{T("joriy ball")}</span></div>
            <div><b className={g.reached ? "good-t" : ""}>{g.gap === null ? "—" : g.reached ? "✓" : g.gap}</b><span>{g.gap === null ? T("maqsad yo'q") : g.reached ? T("erishdingiz") : T("ball qoldi")}</span></div>
            <div><b>{g.daysLeft ?? "—"}</b><span>{g.examDate ? `${T("kun")} · ${fmtDay(g.examDate)}` : T("sana yo'q")}</span></div>
          </div>
          <p className="t-foot muted goal-note">
            {g.perWeek && !g.reached ? <>{T("Har hafta o'rtacha +{n} ball qo'shish kerak.", { n: g.perWeek })}{" "}</> : null}
            {!g.examDate && g.level ? <>{T("Imtihon kunini qo'shsangiz, haftalik sur'atni hisoblaymiz.")}{" "}</> : null}
            {g.source === "blits" ? T("Taxminiy: diagnostika (10 savol) bo'yicha — to'liq imtihon aniqroq.") : T("Taxminiy: oxirgi 3 imtihon o'rtachasi.")}
            {g.intensity === "high" && <>{" "}{T("Vaqt kam — reja zichlashtirildi.")}</>}
          </p>

          {g.weak.length > 0 && (
            <section className="section">
              <h2 className="section-h">{T("Zaif mavzular")}</h2>
              <div className="group">
                {g.weak.map((w) => (
                  <button key={w.id} className="row" onClick={tap(() => { setSheet(null); onPractice(w.id); })}>
                    <span className="grow">{T(w.label)}</span>
                    {g.source === "exam" && <span className="t-foot muted">{w.percent}%</span>}
                    <span className="t-foot" style={{ color: "var(--tint)" }}>{T("Mashq")}</span>
                    <IconChevronRight className="chev" size={16} />
                  </button>
                ))}
              </div>
            </section>
          )}

          <section className="section">
            <h2 className="section-h">{T("Diagnostika")}</h2>
            <div className="group">
              {blits?.last && (
                <button className="row" onClick={tap(() => { setSheet(null); onBlits(blits.last!.id); })}>
                  <span className="grow">{T("Oxirgi natija")}: {levelName(blits.last.level)} · {blits.last.correct}/{blits.last.total}</span>
                  <IconChevronRight className="chev" size={16} />
                </button>
              )}
              <button className="row" onClick={tap(() => { setSheet(null); onBlits(); })}>
                <span className="grow" style={{ color: "var(--tint)" }}>{blits?.last ? T("Qayta topshirish") : T("Diagnostikadan o'tish")}</span>
                <IconChevronRight className="chev" size={16} />
              </button>
            </div>
          </section>

          <button className="btn filled block" style={{ marginTop: 16 }} onClick={tap(() => setSheet("edit"))}>
            {g.level ? T("Maqsadni o'zgartirish") : T("Maqsad qo'yish")}
          </button>
        </Sheet>
      )}
      {edit}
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
