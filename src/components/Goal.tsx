"use client";
import { useEffect, useState } from "react";
import { api, type GoalDto, type GoalPlanItem } from "@/lib/api-client";
import { TARGET_LEVELS } from "@/lib/profile";
import { haptic } from "@/lib/tg";
import { Sheet } from "./Sheet";
import { IconCheck, IconChevronRight } from "./icons";

const fmtDay = (d: string) => d.split("-").reverse().join(".");
const todayIso = () => new Date(Date.now() + 5 * 3600_000).toISOString().slice(0, 10);
const EMOJI: Record<GoalPlanItem["id"], string> = { daily: "🔥", exam: "📝", practice: "🎯" };

/**
 * Bosh sahifa: Maqsadim — maqsad daraja, imtihongacha kunlar, joriy (taxminiy) daraja va haftalik reja.
 * Maqsad yo'q bo'lsa — qo'yishga taklif.
 */
export function GoalCard({ onDaily, onPractice, onStart, onChanged }: {
  onDaily: () => void; onPractice: (topic: string | null) => void; onStart: () => void; onChanged?: (level: string | null) => void;
}) {
  const [g, setG] = useState<GoalDto | null>(null);
  const [edit, setEdit] = useState(false);
  useEffect(() => { api.goal().then(setG).catch(() => {}); }, []);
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
            <b>Maqsad qo&apos;ying</b>
            <span className="t-foot muted">Daraja va imtihon kunini tanlang — haftalik reja tuzib beramiz</span>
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
      <section className="goal">
        <div className="goal-head">
          <div>
            <div className="eyebrow">Maqsadim</div>
            <div className="goal-title">
              <span className="goal-lvl">{g.level}</span>
              <span>{g.min}+ ball</span>
            </div>
          </div>
          <button className="btn plain small" onClick={open}>O&apos;zgartirish</button>
        </div>

        <div className="goal-nums">
          <div><b>{g.current ?? "—"}</b><span>joriy daraja</span></div>
          <div><b className={g.reached ? "good-t" : ""}>{g.gap === null ? "—" : g.reached ? "✓" : g.gap}</b><span>{g.reached ? "erishdingiz" : "ball qoldi"}</span></div>
          <div><b>{g.daysLeft ?? "—"}</b><span>{g.examDate ? `kun · ${fmtDay(g.examDate)}` : "kun qoldi"}</span></div>
        </div>
        <div className="goal-bar" aria-label={`${pct}%`}><i style={{ width: `${pct}%` }} /><s style={{ left: "100%" }} /></div>
        <p className="t-foot muted goal-note">
          {g.current === null ? "Birinchi imtihonni topshiring — joriy darajangiz shundan hisoblanadi."
            : g.reached ? "Oxirgi imtihonlar o'rtachasi maqsaddan yuqori. Barqaror ushlab turing!"
            : g.perWeek ? `Har hafta o'rtacha +${g.perWeek} ball qo'shish kerak.`
            : !g.examDate ? "Imtihon kunini qo'shsangiz, haftalik sur'atni hisoblaymiz." : ""}
          {" "}Taxminiy: oxirgi 3 imtihon o&apos;rtachasi.
        </p>

        <div className="goal-week-h">
          <span className="t-foot" style={{ fontWeight: 600 }}>Shu hafta · {fmtDay(g.week.start).slice(0, 5)}–{fmtDay(g.week.end).slice(0, 5)}</span>
          <span className={`pill${g.week.done === g.week.plan.length ? " ok" : ""}`}>{g.week.done}/{g.week.plan.length}</span>
        </div>
        <div className="goal-plan">
          {g.week.plan.map((p) => {
            const ok = p.done >= p.target;
            return (
              <button key={p.id} className={`gp${ok ? " done" : ""}`} onClick={() => act(p)}>
                <span className="gp-icon">{ok ? <IconCheck size={16} strokeWidth={3} /> : EMOJI[p.id]}</span>
                <span className="grow">
                  <span className="gp-title">{p.title}</span>
                  <span className="gp-bar"><i style={{ width: `${(p.done / p.target) * 100}%` }} /></span>
                </span>
                <span className="gp-n">{p.done}/{p.target} {p.unit}</span>
              </button>
            );
          })}
        </div>
        {g.weak.length > 1 && (
          <p className="t-foot muted goal-note">Zaif mavzular: {g.weak.map((w) => `${w.label} (${w.percent}%)`).join(", ")}</p>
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
    catch (e) { setError(e instanceof Error ? e.message : "Xatolik"); haptic.warn(); }
    finally { setBusy(false); }
  }
  return (
    <Sheet title="Maqsadim" onClose={onClose}>
      <section className="section" style={{ marginTop: 0 }}>
        <h2 className="section-h">Qaysi darajani olmoqchisiz?</h2>
        <div className="segmented" role="radiogroup">
          {TARGET_LEVELS.map((l) => (
            <button key={l} type="button" role="radio" aria-checked={level === l} onClick={() => { haptic.select(); setLevel(l); }}>{l}</button>
          ))}
        </div>
      </section>
      <section className="section">
        <h2 className="section-h">Imtihon kuni (ixtiyoriy)</h2>
        <input className="field solid" type="date" value={date} min={todayIso()} onChange={(e) => setDate(e.target.value)} />
        <p className="section-f">Sana bo&apos;lsa, har hafta qancha ball qo&apos;shish kerakligini hisoblaymiz.</p>
      </section>
      {error && <p className="err t-foot">{error}</p>}
      <button className="btn filled block" style={{ marginTop: 16 }} disabled={busy || !level} onClick={() => save()}>Saqlash</button>
      {g.level && <button className="btn plain block" style={{ marginTop: 6, color: "var(--red)" }} disabled={busy} onClick={() => save(true)}>Maqsadni o&apos;chirish</button>}
    </Sheet>
  );
}
