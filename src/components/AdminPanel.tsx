"use client";
import { useCallback, useEffect, useState } from "react";
import { api, type AdminExam, type AdminQuestion, type QueueItem } from "@/lib/api-client";
import { TOPICS } from "@/lib/topics";
import { haptic } from "@/lib/tg";
import { QuestionView, type Mark } from "./QuestionView";
import { Toast } from "./Sheet";
import { IconCheck, IconChevronLeft, IconChevronRight, IconFlag } from "./icons";

type View = { kind: "home" } | { kind: "variant"; variantId: string } | { kind: "edit"; id: number; back: View };

/** Kontent paneli (admin/o'qituvchi): tekshiruv navbati, variantlar, savol muharriri. */
export function AdminPanel({ onExit }: { onExit: () => void }) {
  const [view, setView] = useState<View>({ kind: "home" });
  const [toast, setToast] = useState("");
  const show = (t: string) => { setToast(t); setTimeout(() => setToast(""), 2600); };
  const go = (v: View) => { setView(v); window.scrollTo(0, 0); };
  return (
    <>
      {view.kind === "home" && <AdminHome onExit={onExit} onOpenVariant={(v) => go({ kind: "variant", variantId: v })} onOpenQuestion={(id) => go({ kind: "edit", id, back: view })} />}
      {view.kind === "variant" && <VariantList variantId={view.variantId} onBack={() => go({ kind: "home" })} onOpen={(id) => go({ kind: "edit", id, back: view })} />}
      {view.kind === "edit" && <QuestionEditor id={view.id} onBack={() => go(view.back)} onToast={show} />}
      {toast && <Toast text={toast} />}
    </>
  );
}

function AdminHome({ onExit, onOpenVariant, onOpenQuestion }: { onExit: () => void; onOpenVariant: (v: string) => void; onOpenQuestion: (id: number) => void }) {
  const [tab, setTab] = useState<"queue" | "variants">("queue");
  const [exams, setExams] = useState<AdminExam[] | null>(null);
  const [queue, setQueue] = useState<QueueItem[] | null>(null);
  const [role, setRole] = useState("");
  const [error, setError] = useState("");
  useEffect(() => {
    api.admin().then((r) => { setExams(r.exams); setRole(r.role); }).catch((e) => setError(e.message));
    api.adminQueue().then((r) => setQueue(r.items)).catch((e) => setError(e.message));
  }, []);
  const total = exams?.reduce((s, e) => s + e.total, 0) ?? 0;
  const verified = exams?.reduce((s, e) => s + e.verified, 0) ?? 0;
  return (
    <main className="screen enter">
      <button className="btn plain back-btn" style={{ marginLeft: -8 }} onClick={onExit}><IconChevronLeft size={20} />Profil</button>
      <h1 className="t-large">Kontent paneli</h1>
      <p className="t-sub muted" style={{ margin: "4px 0 0" }}>{role === "admin" ? "Administrator" : "O'qituvchi"} · tekshirilgan {verified} / {total}</p>
      <div className="progress" style={{ margin: "10px 0 0", height: 6 }}><i style={{ width: `${total ? (verified / total) * 100 : 0}%`, background: "var(--green)" }} /></div>
      {error && <p className="err t-foot" style={{ marginTop: 12 }}>{error}</p>}

      <div className="segmented" style={{ marginTop: 18 }} role="tablist">
        <button role="tab" aria-checked={tab === "queue"} onClick={() => setTab("queue")}>Navbat{queue ? ` · ${queue.length}` : ""}</button>
        <button role="tab" aria-checked={tab === "variants"} onClick={() => setTab("variants")}>Variantlar</button>
      </div>

      {tab === "queue" && (
        <section className="section" style={{ marginTop: 16 }}>
          <div className="group">
            {!queue && <div className="row"><div className="spinner" style={{ margin: "8px auto" }} /></div>}
            {queue?.length === 0 && <div className="row"><span className="grow muted t-sub">Navbat bo&apos;sh ✅</span></div>}
            {queue?.map((q) => (
              <button className="row" key={q.id} onClick={() => { haptic.tap(); onOpenQuestion(q.id); }} style={{ alignItems: "flex-start" }}>
                <span className="range">{q.variantId.toUpperCase()}·{q.label}</span>
                <span className="grow t-foot" style={{ lineHeight: "18px" }}>
                  {q.reasons.slice(0, 3).map((r, i) => <span key={i} style={{ display: "block" }}>{r}</span>)}
                  {q.reasons.length > 3 && <span className="muted">+{q.reasons.length - 3} ta</span>}
                </span>
                <IconChevronRight className="chev" size={16} />
              </button>
            ))}
          </div>
          <p className="section-f">⚑ manbadagi shubha · 💬 o&apos;quvchi xabari · 📉 juda kam to&apos;g&apos;ri javob (kalit xato bo&apos;lishi mumkin)</p>
        </section>
      )}

      {tab === "variants" && (
        <section className="section" style={{ marginTop: 16 }}>
          <div className="group">
            {exams?.map((e) => (
              <button className="row" key={e.variantId} onClick={() => { haptic.tap(); onOpenVariant(e.variantId); }}>
                <span className="range">{e.variantId.toUpperCase()}</span>
                <span className="grow">
                  <span style={{ display: "block" }}>{e.label}</span>
                  <span className="t-foot muted">tekshirilgan {e.verified}/{e.total}{e.flagged ? ` · ⚑ ${e.flagged}` : ""}</span>
                </span>
                <IconChevronRight className="chev" size={16} />
              </button>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}

function VariantList({ variantId, onBack, onOpen }: { variantId: string; onBack: () => void; onOpen: (id: number) => void }) {
  const [qs, setQs] = useState<AdminQuestion[] | null>(null);
  useEffect(() => { api.adminQuestions(variantId).then(setQs).catch(() => setQs([])); }, [variantId]);
  return (
    <main className="screen enter">
      <button className="btn plain" style={{ marginLeft: -8 }} onClick={onBack}><IconChevronLeft size={20} />Panel</button>
      <h1 className="t-large">{variantId.toUpperCase()}</h1>
      <section className="section">
        <div className="group">
          {!qs && <div className="row"><div className="spinner" style={{ margin: "8px auto" }} /></div>}
          {qs?.map((q) => (
            <button className="row" key={q.id} onClick={() => { haptic.tap(); onOpen(q.id); }}>
              <span className="range">{q.label}</span>
              <span className="grow t-foot" style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{String(q.payload.stem).split("\n")[0]}</span>
              {q.flags.length > 0 && <IconFlag size={14} className="muted" />}
              {q.verified ? <IconCheck size={18} style={{ color: "var(--green)" }} /> : <span className="t-cap muted">—</span>}
            </button>
          ))}
        </div>
      </section>
    </main>
  );
}

/** Savol muharriri: tuzilish saqlanadi, matn/kalit/ball/mavzu/izoh/belgilar tahrirlanadi. */
function QuestionEditor({ id, onBack, onToast }: { id: number; onBack: () => void; onToast: (t: string) => void }) {
  const [q, setQ] = useState<AdminQuestion | null>(null);
  const [d, setD] = useState<any>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback((x: AdminQuestion) => {
    setQ(x);
    const p = x.payload, k = x.answerKey;
    setD({
      stem: p.stem, topic: p.topic ?? null, explanation: x.explanation ?? "", verified: x.verified, flags: [...x.flags],
      options: p.options ? { ...p.options } : undefined, correct: k.correct && typeof k.correct === "string" ? k.correct : undefined, points: p.points,
      sharedOptions: p.shared_options ? Object.fromEntries(Object.entries(p.shared_options).map(([l, v]: any) => [l, v.text])) : undefined,
      subs: p.questions ? p.questions.map((s: any) => ({ stem: s.stem, points: s.points, correct: k.correct[String(s.no)] })) : undefined,
      parts: p.parts ? p.parts.map((pp: any) => ({ prompt: pp.prompt, points: pp.points, kind: pp.kind, accepted: (k.parts.find((x: any) => x.label === pp.label)?.accepted ?? []).join("\n") })) : undefined,
    });
  }, []);
  useEffect(() => { api.adminQuestion(id).then(load).catch((e) => setError(e.message)); }, [id, load]);
  if (!q || !d) return <main className="state">{error ? <p className="err">{error}</p> : <div className="spinner" />}</main>;
  const set = (patch: any) => setD((x: any) => ({ ...x, ...patch }));

  async function save() {
    setBusy(true); setError("");
    try {
      const body: any = { stem: d.stem, topic: d.topic, explanation: d.explanation, verified: d.verified, flags: d.flags };
      if (q!.type === "open") body.parts = d.parts.map((p: any) => ({ prompt: p.prompt, points: Number(p.points), accepted: p.accepted.split("\n").map((s: string) => s.trim()).filter(Boolean) }));
      else if (q!.type === "block_matching") { body.sharedOptions = d.sharedOptions; body.subs = d.subs.map((s: any) => ({ ...s, points: Number(s.points) })); }
      else { body.options = d.options; body.correct = d.correct; body.points = Number(d.points); }
      const r = await api.adminSave(q!.id, body);
      haptic.success();
      load(r.question);
      onToast(!r.changed ? "O'zgarish yo'q" : r.regraded ? `Saqlandi · ${r.regraded.changed} ta natija qayta hisoblandi` : "Saqlandi");
    } catch (e: any) { haptic.warn(); setError(e.message); } finally { setBusy(false); }
  }

  // ko'rinish: to'g'ri javob yashil
  const marks: Record<string, Mark> = {};
  if (q.type === "open") q.answerKey.parts.forEach((p: any) => (marks[`${q.label}${p.label}`] = { correct: false, expected: p.accepted[0] }));
  else if (q.type === "block_matching") Object.entries(q.answerKey.correct).forEach(([no, c]) => (marks[no] = { correct: true, expected: c as string }));
  else marks[q.label] = { correct: true, expected: q.answerKey.correct };
  const answers = q.type === "single" || !["open", "block_matching"].includes(q.type) ? { [q.label]: q.answerKey.correct } : q.type === "block_matching" ? q.answerKey.correct : {};
  const reportCount = q.flags.length;

  return (
    <>
      <main className="screen enter">
        <button className="btn plain" style={{ marginLeft: -8 }} onClick={onBack}><IconChevronLeft size={20} />Orqaga</button>
        <h1 className="t-title1">{q.variantId.toUpperCase()} · {q.label}-topshiriq</h1>
        <p className="t-foot muted" style={{ margin: "4px 0 12px" }}>{q.type}{q.editedAt ? ` · tahrirlangan ${new Date(q.editedAt).toLocaleDateString("en-GB")}` : ""}</p>

        <QuestionView q={{ position: q.position, label: q.label, type: q.type, payload: q.payload }} answers={answers} marks={marks} onChange={() => {}} />

        <section className="section">
          <h2 className="section-h">Savol matni</h2>
          <textarea className="textarea" rows={4} value={d.stem} onChange={(e) => set({ stem: e.target.value })} />
        </section>

        {d.options && (
          <section className="section">
            <h2 className="section-h">Variantlar va to&apos;g&apos;ri javob</h2>
            <div className="group">
              {["A", "B", "C", "D"].map((l) => (
                <div className="row" key={l} style={{ gap: 10 }}>
                  <button type="button" className={`letter-pick${d.correct === l ? " on" : ""}`} onClick={() => { haptic.select(); set({ correct: l }); }} aria-label={`${l} to'g'ri`}>{l}</button>
                  <input className="field" value={d.options[l]} onChange={(e) => set({ options: { ...d.options, [l]: e.target.value } })} />
                </div>
              ))}
            </div>
            <p className="section-f">Harfni bosing — to&apos;g&apos;ri javob. Hozirgi kalit: <b>{q.answerKey.correct}</b></p>
            <PointsField v={d.points} on={(v) => set({ points: v })} />
          </section>
        )}

        {d.sharedOptions && (
          <section className="section">
            <h2 className="section-h">Umumiy variantlar</h2>
            <div className="group">
              {Object.keys(d.sharedOptions).map((l) => (
                <div className="row" key={l} style={{ gap: 10 }}><b className="tint" style={{ width: 18 }}>{l}</b>
                  <input className="field" value={d.sharedOptions[l]} onChange={(e) => set({ sharedOptions: { ...d.sharedOptions, [l]: e.target.value } })} /></div>
              ))}
            </div>
            {d.subs.map((s: any, i: number) => (
              <div className="card sub" key={i}>
                <textarea className="textarea" rows={2} value={s.stem} onChange={(e) => set({ subs: d.subs.map((x: any, j: number) => (j === i ? { ...x, stem: e.target.value } : x)) })} />
                <div className="segmented" style={{ marginTop: 8 }}>
                  {Object.keys(d.sharedOptions).map((l) => (
                    <button key={l} type="button" aria-checked={s.correct === l} onClick={() => set({ subs: d.subs.map((x: any, j: number) => (j === i ? { ...x, correct: l } : x)) })}>{l}</button>
                  ))}
                </div>
              </div>
            ))}
          </section>
        )}

        {d.parts && (
          <section className="section">
            <h2 className="section-h">Qismlar va qabul qilinadigan javoblar</h2>
            {d.parts.map((p: any, i: number) => (
              <div className="card sub" key={i}>
                <textarea className="textarea" rows={2} value={p.prompt} onChange={(e) => set({ parts: d.parts.map((x: any, j: number) => (j === i ? { ...x, prompt: e.target.value } : x)) })} />
                <p className="t-foot muted" style={{ margin: "8px 0 4px" }}>To&apos;g&apos;ri javoblar (har biri yangi qatorda){p.kind !== "text" ? " — raqam bo'lishi shart" : ""}</p>
                <textarea className="textarea" rows={3} value={p.accepted} onChange={(e) => set({ parts: d.parts.map((x: any, j: number) => (j === i ? { ...x, accepted: e.target.value } : x)) })} />
                <PointsField v={p.points} on={(v) => set({ parts: d.parts.map((x: any, j: number) => (j === i ? { ...x, points: v } : x)) })} />
              </div>
            ))}
          </section>
        )}

        <section className="section">
          <h2 className="section-h">Mavzu</h2>
          <div className="select-wrap">
            <select className="field solid" value={d.topic ?? ""} onChange={(e) => set({ topic: e.target.value || null })}>
              <option value="">—</option>
              {Object.entries(TOPICS).map(([idt, name]) => <option key={idt} value={idt}>{name}</option>)}
            </select>
            <IconChevronRight className="select-chev" size={16} />
          </div>
        </section>

        <section className="section">
          <h2 className="section-h">Izoh (nega aynan shu javob)</h2>
          <textarea className="textarea" rows={4} value={d.explanation} placeholder="O'quvchiga javob berilgandan keyin ko'rsatiladi (faqat tekshirilgan savollarda)" onChange={(e) => set({ explanation: e.target.value })} />
        </section>

        {d.flags.length > 0 && (
          <section className="section">
            <h2 className="section-h">Shubha belgilari · {d.flags.length}</h2>
            <div className="group">
              {d.flags.map((f: string, i: number) => (
                <div className="row" key={i} style={{ alignItems: "flex-start" }}>
                  <span className="grow t-foot">⚑ {f}</span>
                  <button className="btn small" onClick={() => set({ flags: d.flags.filter((_: string, j: number) => j !== i) })}>Hal qilindi</button>
                </div>
              ))}
            </div>
          </section>
        )}

        <section className="section">
          <div className="group">
            <div className="row">
              <span className="grow">Tekshirildi ✓</span>
              <button type="button" role="switch" className="switch" aria-checked={d.verified} onClick={() => { haptic.select(); set({ verified: !d.verified }); }} aria-label="Tekshirildi" />
            </div>
            <button className="row" onClick={async () => { const r = await api.adminResolve(q.variantId, q.label); onToast(`${r.resolved} ta xabar yopildi`); }}>
              <span className="grow tint">O&apos;quvchi xabarlarini yopish</span>
            </button>
          </div>
          <p className="section-f">Kalit yoki ball o&apos;zgarsa, shu variantning barcha natijalari qayta hisoblanadi va o&apos;quvchilarga bot orqali xabar boradi.{reportCount ? "" : ""}</p>
          {q.history?.length ? <p className="section-f">Tarix: {q.history.map((h) => `${new Date(h.at).toLocaleDateString("en-GB")}${h.keyChanged ? " (kalit)" : ""}`).join(", ")}</p> : null}
        </section>
        {error && <p className="err t-foot" style={{ margin: "12px 4px 0" }}>{error}</p>}
      </main>
      <div className="dock"><div><button className="btn filled block" onClick={save} disabled={busy}>{busy ? "…" : "Saqlash"}</button></div></div>
    </>
  );
}

function PointsField({ v, on }: { v: number; on: (v: number) => void }) {
  return (
    <div className="row" style={{ paddingLeft: 4, paddingRight: 4 }}>
      <span className="grow t-foot muted">Ball</span>
      <input className="field" style={{ width: 90, textAlign: "right" }} inputMode="decimal" value={String(v)} onChange={(e) => on(Number(e.target.value.replace(",", ".")) || 0)} />
    </div>
  );
}
