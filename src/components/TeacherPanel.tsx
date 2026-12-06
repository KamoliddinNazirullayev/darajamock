"use client";
import { vname } from "@/lib/variants";
import { useEffect, useState } from "react";
import { api, type ExamInfo, type ResultDto, type TeacherGroup, type TeacherMember } from "@/lib/api-client";
import { TOPICS } from "@/lib/topics";
import { haptic } from "@/lib/tg";
import { ResultView } from "./ResultView";
import { Toast } from "./Sheet";
import { IconChevronLeft, IconChevronRight, IconDoc, IconPencil, IconShare } from "./icons";
import { T } from "@/lib/i18n";

const fmtDay = (d: string) => d.split("-").reverse().join(".");
const ago = (iso: string | null) => {
  if (!iso) return "—";
  const days = Math.floor((Date.now() - Date.parse(iso)) / 86400_000);
  return days <= 0 ? T("bugun") : days === 1 ? T("kecha") : T("{n} kun oldin", { n: days });
};
const heat = (p: number | undefined) => (p === undefined ? "var(--fill)" : p >= 70 ? "var(--green)" : p >= 40 ? "var(--orange)" : "var(--red)");

type View = { kind: "groups" } | { kind: "group"; code: string } | { kind: "student"; code: string; id: number } | { kind: "result"; code: string; id: number; r: ResultDto };

/** O'qituvchi paneli: guruhlar → a'zolar / xarita / vazifalar → o'quvchi tarixi → natija. */
export function TeacherPanel({ onExit, exams, initialGroup }: { onExit: () => void; exams: ExamInfo[] | null; /** to'g'ridan-to'g'ri shu guruh (admin "Guruhlar" sahifasidan) */ initialGroup?: string }) {
  const [view, setView] = useState<View>(initialGroup ? { kind: "group", code: initialGroup } : { kind: "groups" });
  const [toast, setToast] = useState("");
  const show = (t: string) => { setToast(t); setTimeout(() => setToast(""), 2600); };
  const go = (v: View) => { setView(v); window.scrollTo(0, 0); };
  return (
    <>
      {view.kind === "groups" && <Groups onExit={onExit} onOpen={(code) => go({ kind: "group", code })} />}
      {view.kind === "group" && <Group code={view.code} exams={exams} onBack={() => (initialGroup ? onExit() : go({ kind: "groups" }))} onStudent={(id) => go({ kind: "student", code: view.code, id })} onToast={show} />}
      {view.kind === "student" && <Student id={view.id} onBack={() => go({ kind: "group", code: view.code })} onResult={(r) => go({ kind: "result", code: view.code, id: view.id, r })} />}
      {view.kind === "result" && <ResultView r={view.r} allowPdf={false} onReport={() => {}} onHome={() => go({ kind: "student", code: view.code, id: view.id })} />}
      {toast && <Toast text={toast} />}
    </>
  );
}

function Groups({ onExit, onOpen }: { onExit: () => void; onOpen: (code: string) => void }) {
  const [data, setData] = useState<Awaited<ReturnType<typeof api.teacher>> | null>(null);
  const [error, setError] = useState("");
  useEffect(() => { api.teacher().then(setData).catch((e) => setError(e.message)); }, []);
  return (
    <main className="screen enter">
      <button className="btn plain back-btn" style={{ marginLeft: -8 }} onClick={onExit}><IconChevronLeft size={20} />{T("Profil")}</button>
      <h1 className="t-large">{T("O'qituvchi paneli")}</h1>
      {error && <p className="err t-foot">{error}</p>}
      <section className="section">
        <h2 className="section-h">{T("Guruhlar")}</h2>
        <div className="group">
          {!data && !error && <div className="row"><div className="spinner" style={{ margin: "8px auto" }} /></div>}
          {data?.groups.map((g) => (
            <button className="row" key={g.code} onClick={() => { haptic.tap(); onOpen(g.code); }}>
              <span className="grow">
                <span style={{ display: "block" }}>{g.note ?? g.code}</span>
                <span className="t-foot muted">{T("{n} a'zo · topshirgan {a}", { n: g.size, a: g.active })}{g.avgBest !== null ? ` · ${T("o'rtacha")} ${g.avgBest}` : ""}</span>
              </span>
              <IconChevronRight className="chev" size={18} />
            </button>
          ))}
        </div>
      </section>
    </main>
  );
}

function Group({ code, exams, onBack, onStudent, onToast }: { code: string; exams: ExamInfo[] | null; onBack: () => void; onStudent: (id: number) => void; onToast: (t: string) => void }) {
  const [g, setG] = useState<TeacherGroup | null>(null);
  const [tab, setTab] = useState<"members" | "map" | "tasks">("members");
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState<{ kind: "variant" | "topic"; variantId: string; topic: string; target: number; dueDay: string; note: string } | null>(null);
  const [error, setError] = useState("");
  const load = () => api.teacherGroup(code).then(setG).catch((e) => setError(e.message));
  useEffect(() => { load(); }, [code]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!g) return <main className="state">{error ? <p className="err">{error}</p> : <div className="spinner" />}</main>;

  async function exportXlsx() {
    setBusy(true);
    try { await api.teacherExport(code); haptic.success(); onToast(T("Excel fayl botga yuborildi 📎")); }
    catch { window.location.href = `/api/teacher/export?code=${encodeURIComponent(code)}`; }
    finally { setBusy(false); }
  }
  async function assign() {
    if (!form) return;
    setBusy(true); setError("");
    try {
      const r = await api.teacherAssign({ code, kind: form.kind, variantId: form.variantId, topic: form.topic, target: form.target, dueDay: form.dueDay, note: form.note });
      haptic.success(); onToast(T("Vazifa berildi · {n} kishiga xabar", { n: r.notified })); setForm(null); load();
    } catch (e: any) { setError(e.message); } finally { setBusy(false); }
  }
  const tomorrow = new Date(Date.now() + 5 * 3600_000 + 86400_000 * 3).toISOString().slice(0, 10);

  return (
    <>
      <main className="screen enter">
        <button className="btn plain" style={{ marginLeft: -8 }} onClick={onBack}><IconChevronLeft size={20} />{T("Guruhlar")}</button>
        <h1 className="t-large">{g.note ?? g.code}</h1>
        <p className="t-sub muted" style={{ margin: "4px 0 0" }}>{T("{n} a'zo · kod {code}", { n: g.members.length, code: g.code })}</p>
        <div className="segmented" style={{ marginTop: 16 }}>
          <button aria-checked={tab === "members"} onClick={() => setTab("members")}>{T("A'zolar")}</button>
          <button aria-checked={tab === "map"} onClick={() => setTab("map")}>{T("Mavzular")}</button>
          <button aria-checked={tab === "tasks"} onClick={() => setTab("tasks")}>{T("Vazifalar")}</button>
        </div>

        {tab === "members" && (
          <section className="section" style={{ marginTop: 16 }}>
            <div className="group">
              {g.members.map((m, i) => (
                <button className="row" key={m.userId} onClick={() => { haptic.tap(); onStudent(m.userId); }}>
                  <span className="place">{i + 1}</span>
                  <span className="grow">
                    <span style={{ display: "block" }}>{m.name}</span>
                    <span className="t-foot muted">{m.attempts ? T("{n} urinish · oxirgi {s} ({l})", { n: m.attempts, s: m.last?.score ?? "—", l: m.last?.level ?? "—" }) : T("hali topshirmagan")} · {ago(m.lastActive)}</span>
                  </span>
                  <span className="value" style={{ fontWeight: 600 }}>{m.best ?? "—"}</span>
                  <IconChevronRight className="chev" size={16} />
                </button>
              ))}
              {!g.members.length && <div className="row"><span className="grow muted t-sub">{T("Hali hech kim qo'shilmagan. Taklif havolasini yuboring.")}</span></div>}
            </div>
            <p className="section-f">{T("O'ngda — eng yaxshi ball (75 dan, taxminiy).")}</p>
          </section>
        )}

        {tab === "map" && (
          <section className="section" style={{ marginTop: 16 }}>
            <div className="heatmap" style={{ gridTemplateColumns: `minmax(90px, 1.4fr) repeat(${g.topics.length}, minmax(34px, 1fr))` }}>
              <span />
              {g.topics.map((t) => <span key={t.id} className="hm-h" title={T(t.label)}>{T(t.label).replace(/^(Jahon|O'zbekiston|Мир|Узбекистан): /, "").slice(0, 9)}</span>)}
              {g.members.filter((m) => m.attempts).map((m: TeacherMember) => (
                <Row key={m.userId} m={m} topics={g.topics} />
              ))}
            </div>
            <p className="section-f">{T("Har katak — mavzu bo'yicha to'g'ri javoblar foizi: 🟩 70%+ · 🟧 40–69% · 🟥 40% dan past.")}</p>
          </section>
        )}

        {tab === "tasks" && (
          <section className="section" style={{ marginTop: 16 }}>
            <div className="group">
              {g.assignments.map((a) => (
                <div className="row" key={a.id} style={{ display: "block" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}><span>{T(a.title)}</span><b className="t-sub">{a.done}/{a.total}</b></div>
                  <div className="bar"><i className={a.done === a.total ? "hi" : "mid"} style={{ width: `${a.total ? (a.done / a.total) * 100 : 0}%` }} /></div>
                  <div className="t-cap muted" style={{ marginTop: 4 }}>{T("Muddat")}: {fmtDay(a.dueDay)}{a.note ? ` · ${a.note}` : ""}</div>
                </div>
              ))}
              {!g.assignments.length && <div className="row"><span className="grow muted t-sub">{T("Hali vazifa berilmagan.")}</span></div>}
            </div>
            {form ? (
              <div className="card" style={{ marginTop: 12 }}>
                <div className="segmented">
                  <button aria-checked={form.kind === "variant"} onClick={() => setForm({ ...form, kind: "variant" })}>{T("Variant")}</button>
                  <button aria-checked={form.kind === "topic"} onClick={() => setForm({ ...form, kind: "topic" })}>{T("Mavzu")}</button>
                </div>
                <div className="select-wrap" style={{ marginTop: 10 }}>
                  {form.kind === "variant"
                    ? <select className="field" value={form.variantId} onChange={(e) => setForm({ ...form, variantId: e.target.value })}>{(exams ?? []).map((e) => <option key={e.variantId} value={e.variantId}>{e.variantId.toUpperCase()} · {T(e.label)}</option>)}</select>
                    : <select className="field" value={form.topic} onChange={(e) => setForm({ ...form, topic: e.target.value })}>{Object.entries(TOPICS).map(([id, l]) => <option key={id} value={id}>{T(l)}</option>)}</select>}
                  <IconChevronRight className="select-chev" size={16} />
                </div>
                {form.kind === "topic" && (
                  <div className="row" style={{ padding: "10px 0 0" }}><span className="grow t-sub">{T("Savollar soni")}</span>
                    <input className="field" style={{ width: 80, textAlign: "right" }} inputMode="numeric" value={form.target} onChange={(e) => setForm({ ...form, target: Number(e.target.value) || 0 })} /></div>
                )}
                <div className="row" style={{ padding: "10px 0 0" }}><span className="grow t-sub">{T("Muddat")}</span>
                  <input className="field" type="date" style={{ width: 170 }} value={form.dueDay} onChange={(e) => setForm({ ...form, dueDay: e.target.value })} /></div>
                <input className="field" style={{ marginTop: 10 }} placeholder={T("Izoh (ixtiyoriy)")} maxLength={300} value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} />
                {error && <p className="err t-foot">{error}</p>}
                <div className="btn-row">
                  <button className="btn" onClick={() => setForm(null)}>{T("Bekor qilish")}</button>
                  <button className="btn filled" disabled={busy} onClick={assign}>{busy ? "…" : T("Berish")}</button>
                </div>
              </div>
            ) : (
              <button className="btn block" style={{ marginTop: 12 }} onClick={() => setForm({ kind: "variant", variantId: exams?.[0]?.variantId ?? "v07", topic: "jahon_orta", target: 10, dueDay: tomorrow, note: "" })}>
                <IconPencil size={18} /> {T("Yangi vazifa")}
              </button>
            )}
            <p className="section-f">{T("Vazifa berilganda guruhga bot xabari boradi, muddatdan bir kun oldin bajarmaganlarga eslatma. Bajarilish avtomatik hisoblanadi.")}</p>
          </section>
        )}
      </main>
      <div className="dock"><div><button className="btn filled block" disabled={busy} onClick={exportXlsx}><IconShare size={18} /> {T("Excel'ga yuklash")}</button></div></div>
    </>
  );
}

function Row({ m, topics }: { m: TeacherMember; topics: Array<{ id: string }> }) {
  return (
    <>
      <span className="hm-name">{m.name.split(" ")[0]}</span>
      {topics.map((t) => (
        <span key={t.id} className="hm-cell" style={{ background: heat(m.topics[t.id]), color: m.topics[t.id] === undefined ? "var(--label-3)" : "#fff" }}>
          {m.topics[t.id] ?? "·"}
        </span>
      ))}
    </>
  );
}

function Student({ id, onBack, onResult }: { id: number; onBack: () => void; onResult: (r: ResultDto) => void }) {
  const [s, setS] = useState<Awaited<ReturnType<typeof api.teacherStudent>> | null>(null);
  const [error, setError] = useState("");
  useEffect(() => { api.teacherStudent(id).then(setS).catch((e) => setError(e.message)); }, [id]);
  if (!s) return <main className="state">{error ? <p className="err">{error}</p> : <div className="spinner" />}</main>;
  return (
    <main className="screen enter">
      <button className="btn plain" style={{ marginLeft: -8 }} onClick={onBack}><IconChevronLeft size={20} />{T("Guruh")}</button>
      <h1 className="t-large">{s.name}</h1>
      {s.school && <p className="t-sub muted" style={{ margin: "4px 0 0" }}>{s.school}</p>}
      <section className="section">
        <h2 className="section-h">{T("Natijalar")} · {s.history.length}</h2>
        <div className="group">
          {[...s.history].reverse().map((h) => (
            <button className="row" key={h.attemptId} onClick={async () => { haptic.tap(); onResult(await api.teacherResult(h.attemptId)); }}>
              <span className="range">{vname(h.variantId)}</span>
              <span className="grow">{T("{n} ball", { n: h.scaledScore })} · {h.level ?? "—"}</span>
              <span className="t-foot muted">{h.submittedAt ? new Date(h.submittedAt).toLocaleDateString("en-GB") : ""}</span>
              <IconChevronRight className="chev" size={16} />
            </button>
          ))}
          {!s.history.length && <div className="row"><span className="grow muted t-sub">{T("Hali imtihon topshirmagan.")}</span></div>}
        </div>
        <p className="section-f"><IconDoc size={12} /> {T("Natijani ochib, xatolarni savolma-savol ko'rishingiz mumkin.")}</p>
      </section>
    </main>
  );
}
