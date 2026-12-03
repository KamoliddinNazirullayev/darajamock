"use client";
import { vname } from "@/lib/variants";
import { useCallback, useEffect, useRef, useState } from "react";
import { api, unitKeys, type DailyResult, type DailyState, type NotebookCheck, type NotebookDto, type QuestionDto } from "@/lib/api-client";
import { haptic } from "@/lib/tg";
import { QuestionView, type Mark } from "./QuestionView";
import { IconCheck, IconChevronLeft, IconChevronRight, IconGrid, IconInfo, IconListCheck, IconTimer } from "./icons";
import { EmptyState } from "./Empty";

const fmt = (sec: number) => `${String(Math.floor(sec / 60)).padStart(2, "0")}:${String(sec % 60).padStart(2, "0")}`;

/** Kunlik mini-test: 10 savol, 15 daqiqa (deadline serverda), yakunda natija va tahlil. */
export function DailyView({ onExit }: { onExit: () => void }) {
  const [st, setSt] = useState<DailyState | null>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [idx, setIdx] = useState(0);
  const [left, setLeft] = useState(0);
  const [result, setResult] = useState<DailyResult | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const deadline = useRef(0);
  const done = useRef(false);
  const [sure, setSure] = useState(false); // "Yakunlash" ikki bosqichli (native confirm o'rniga)

  useEffect(() => {
    api.dailyStart().then((s) => {
      setSt(s); setAnswers(s.answers);
      if (s.result) { setResult(s.result); return; }
      deadline.current = Date.now() + s.secondsLeft * 1000; setLeft(s.secondsLeft);
    }).catch((e) => setError(e.message));
  }, []);

  const finish = useCallback(async () => {
    if (done.current) return;
    done.current = true; setBusy(true);
    try { const r = await api.dailySubmit(); haptic.success(); setResult(r); window.scrollTo(0, 0); }
    catch (e: any) { done.current = false; setError(e.message); } finally { setBusy(false); }
  }, []);

  useEffect(() => {
    if (!st || result) return;
    const t = setInterval(() => {
      const s = Math.max(0, Math.round((deadline.current - Date.now()) / 1000));
      setLeft(s);
      if (s === 0) finish();
    }, 1000);
    return () => clearInterval(t);
  }, [st, result, finish]);
  useEffect(() => { window.scrollTo(0, 0); }, [idx]);

  if (error && !st) return <main className="state"><p className="err">{error}</p><button className="btn filled" onClick={onExit}>Orqaga</button></main>;
  if (!st) return <main className="state"><div className="spinner" /></main>;
  if (result) return <DailyResultView st={st} r={result} onExit={onExit} />;

  const q = st.questions[idx];
  const answered = Object.keys(answers).length;
  return (
    <>
      <header className="navbar">
        <div className="navbar-row">
          <button className="btn plain" style={sure ? { color: "var(--red)" } : undefined} onClick={() => { haptic.warn(); if (sure) finish(); else { setSure(true); setTimeout(() => setSure(false), 3000); } }}>{sure ? "Tasdiqlang" : "Yakunlash"}</button>
          <div className="nav-title"><span className="t-headline">{idx + 1} / {st.questions.length}</span><span className="t-cap">Kunlik test · {answered} javob</span></div>
          <span className={`pill${left < 120 ? " warn" : ""}`}><IconTimer />{fmt(left)}</span>
        </div>
        <div className="progress"><i style={{ width: `${(answered / st.questions.length) * 100}%` }} /></div>
        <div style={{ height: 8 }} />
      </header>
      <main className="exam-body">
        {q && (
          <div key={q.index} className="enter">
            <div className="t-foot muted" style={{ margin: "0 4px 6px", fontWeight: 600 }}>{vname(q.variantId)}</div>
            <QuestionView
              q={q}
              answers={answers[String(q.index)] ? { [q.label]: answers[String(q.index)] } : {}}
              onChange={async (_k, v) => {
                setAnswers((a) => { const n = { ...a }; if (v) n[String(q.index)] = v; else delete n[String(q.index)]; return n; });
                try { await api.dailyAnswer(q.index, v); } catch (e: any) { if (e?.status === 409) finish(); }
              }}
            />
          </div>
        )}
        {error && <p className="err t-foot">{error}</p>}
      </main>
      <div className="dock">
        <div className="toolbar">
          <button className="btn" disabled={idx === 0} onClick={() => { haptic.select(); setIdx(idx - 1); }}><IconChevronLeft size={20} />Oldingi</button>
          <span />
          {idx < st.questions.length - 1
            ? <button className="btn filled" onClick={() => { haptic.select(); setIdx(idx + 1); }}>Keyingi<IconChevronRight size={20} /></button>
            : <button className="btn filled" disabled={busy} onClick={finish}>{busy ? "…" : "Yakunlash"}</button>}
        </div>
      </div>
    </>
  );
}

function DailyResultView({ st, r, onExit }: { st: DailyState; r: DailyResult; onExit: () => void }) {
  const [open, setOpen] = useState<number | null>(null);
  const pct = Math.round((r.correct / Math.max(1, r.total)) * 100);
  return (
    <>
      <main className="screen enter">
        <h1 className="t-large" style={{ marginTop: 8 }}>Kunlik test</h1>
        <section className="ring-card">
          <div className="num" style={{ fontSize: 64, fontWeight: 700, lineHeight: 1 }}>{r.correct}<span className="t-title3 muted"> / {r.total}</span></div>
          <p className="t-sub muted" style={{ margin: "8px 0 0" }}>{pct >= 80 ? "Zo'r natija!" : pct >= 50 ? "Yaxshi, davom eting" : "Xatolar daftariga qo'shildi — takrorlang"}</p>
          {r.streak && <div className="level-badge" style={{ background: "color-mix(in srgb, var(--orange) 16%, transparent)", color: "var(--orange)" }}>🔥 {r.streak.current} kun ketma-ket</div>}
        </section>
        <section className="section">
          <h2 className="section-h">Savollar</h2>
          <div className="group">
            {r.items.map((it) => (
              <button className="row" key={it.index} onClick={() => setOpen(open === it.index ? null : it.index)} style={{ flexWrap: "wrap" }}>
                <span className={`tile ${it.correct ? "bg-green" : "bg-red"}`}>{it.correct ? <IconCheck /> : <IconInfo />}</span>
                <span className="grow">{vname(it.variantId)} · {it.label}-topshiriq</span>
                <span className="t-foot muted">{it.given ?? "—"} → <b style={{ color: "var(--green)" }}>{it.expected}</b></span>
                {open === it.index && (() => {
                  const q = st.questions.find((x) => x.index === it.index);
                  if (!q) return null;
                  const marks: Record<string, Mark> = { [q.label]: { correct: it.correct, expected: it.expected ?? "" } };
                  return (
                    <div style={{ width: "100%", marginTop: 10 }} onClick={(e) => e.stopPropagation()}>
                      <QuestionView q={q} answers={it.given ? { [q.label]: it.given } : {}} marks={marks} onChange={() => {}} saveVariant={it.variantId} />
                      {it.explanation && <div className="explain"><b>Izoh</b>{it.explanation}</div>}
                    </div>
                  );
                })()}
              </button>
            ))}
          </div>
          <p className="section-f">Xato javoblar xatolar daftariga tushdi. Ertaga yangi test.</p>
        </section>
      </main>
      <div className="dock"><div><button className="btn filled block" onClick={onExit}>Bosh sahifa</button></div></div>
    </>
  );
}

/** Xatolar daftari: mavzular bo'yicha, savolma-savol takrorlash. */
export function NotebookView({ onExit, onDaily }: { onExit: () => void; onDaily?: () => void }) {
  const [nb, setNb] = useState<NotebookDto | null>(null);
  const [qs, setQs] = useState<Array<QuestionDto & { streak: number }> | null>(null);
  const [idx, setIdx] = useState(0);
  const [ans, setAns] = useState<Record<string, string>>({});
  const [res, setRes] = useState<NotebookCheck | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const load = () => api.notebook().then(setNb).catch((e) => setError(e.message));
  useEffect(() => { load(); }, []);

  async function startReview(topic?: string) {
    haptic.tap();
    setQs(await api.notebookQuestions(topic)); setIdx(0); setAns({}); setRes(null);
  }

  if (qs) {
    const q = qs[idx];
    if (!q) return (
      <main className="state enter">
        <div className="glyph"><IconCheck /></div><h1 className="t-title2">Takrorlash tugadi</h1>
        <button className="btn filled" onClick={() => { setQs(null); load(); }}>Daftarga qaytish</button>
      </main>
    );
    const keys = unitKeys(q);
    const marks = res ? Object.fromEntries(res.units.map((u) => [u.key, { correct: u.correct, expected: u.expected }])) : undefined;
    return (
      <>
        <header className="navbar">
          <div className="navbar-row">
            <button className="btn plain" onClick={() => { setQs(null); load(); }}><IconChevronLeft size={20} />Daftar</button>
            <div className="nav-title"><span className="t-headline">{idx + 1} / {qs.length}</span><span className="t-cap">Xatolar daftari</span></div>
            <span className="pill">{"●".repeat(q.streak)}{"○".repeat(Math.max(0, 2 - q.streak))}</span>
          </div>
          <div style={{ height: 8 }} />
        </header>
        <main className="exam-body">
          <div key={`${q.variantId}:${q.label}`} className="enter">
            <div className="t-foot muted" style={{ margin: "0 4px 6px", fontWeight: 600 }}>{vname(q.variantId)}</div>
            <QuestionView q={q} answers={ans} marks={marks} saveVariant={q.variantId} onChange={(k, v) => setAns((a) => { const n = { ...a }; if (v) n[k] = v; else delete n[k]; return n; })} />
            {res && (
              <div className={`feedback ${res.allCorrect ? "ok" : "bad"}`}>
                {res.allCorrect ? <><IconCheck size={20} />{res.cleared ? "Daftardan chiqdi! 🎉" : `To'g'ri! Yana ${res.need} marta — va daftardan chiqadi`}</> : <><IconInfo size={20} />Xato. Hisob qaytadan boshlandi.</>}
              </div>
            )}
            {res?.explanation && <div className="explain"><b>Izoh</b>{res.explanation}</div>}
            {error && <p className="err t-foot">{error}</p>}
          </div>
        </main>
        <div className="dock">
          <div>
            {res
              ? <button className="btn filled block" onClick={() => { haptic.select(); setIdx(idx + 1); setAns({}); setRes(null); }}>Keyingi<IconChevronRight size={20} /></button>
              : <button className="btn filled block" disabled={busy || !keys.some((k) => ans[k])} onClick={async () => {
                  setBusy(true); setError("");
                  try { const r = await api.notebookCheck(q.variantId!, q.label, ans); setRes(r); if (r.allCorrect) haptic.success(); else haptic.warn(); }
                  catch (e: any) { setError(e.message); } finally { setBusy(false); }
                }}>{busy ? "…" : "Tekshirish"}</button>}
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <main className="screen enter">
        <button className="btn plain back-btn" style={{ marginLeft: -8 }} onClick={onExit}><IconChevronLeft size={20} />Orqaga</button>
        <h1 className="t-large">Xatolar daftari</h1>
        {(!nb || nb.count > 0 || nb.cleared > 0) && <p className="t-sub muted" style={{ margin: "6px 0 0" }}>Xato qilgan savollaringiz shu yerda. Har birini ketma-ket 2 marta to&apos;g&apos;ri yeching — daftardan chiqadi.</p>}
        {(!nb || nb.count > 0) && <div className="mini-stats">
          <div className="mini bad"><b>{nb?.count ?? "—"}</b><span>qolgan</span></div>
          <div className="mini good"><b>{nb?.cleared ?? "—"}</b><span>o&apos;zlashtirilgan</span></div>
          <div className="mini"><b>{nb?.topics.length ?? "—"}</b><span>mavzu</span></div>
        </div>}
        {nb && nb.count > 0 && (
          <section className="section">
            <h2 className="section-h">Mavzular</h2>
            <div className="group">
              {nb.topics.map((t) => (
                <button className="row" key={t.id} onClick={() => startReview(t.id === "other" ? undefined : t.id)}>
                  <span className="grow">{t.label}</span><span className="value">{t.count}</span><IconChevronRight className="chev" size={18} />
                </button>
              ))}
            </div>
          </section>
        )}
        {nb?.count === 0 && (nb.cleared > 0 ? (
          <EmptyState icon="🎉" tone="green" title="Daftar toza!"
            text={`Barcha xatolar o'zlashtirildi: ${nb.cleared} ta savol. Yangi xatolar imtihon va kunlik testdan keyin shu yerga tushadi.`}
            actions={onDaily ? [{ label: "Kunlik testni yechish", onClick: onDaily, primary: true }] : []} />
        ) : (
          <EmptyState icon={<IconListCheck />} tone="red" title="Xatolar daftari bo'sh"
            text="Bu yerda xato qilgan savollaringiz to'planadi — ularni takrorlab o'zlashtirasiz."
            steps={["Imtihon yoki kunlik testni yeching", "Xato savollar avtomatik shu yerga tushadi", "Ketma-ket 2 marta to'g'ri yechsangiz — daftardan chiqadi"]}
            actions={onDaily ? [{ label: "Kunlik testdan boshlash", onClick: onDaily, primary: true }] : []} />
        ))}
        {error && <p className="err t-foot">{error}</p>}
      </main>
      {nb && nb.count > 0 && <div className="dock"><div><button className="btn filled block" onClick={() => startReview()}><IconGrid size={20} /> Hammasini takrorlash</button></div></div>}
    </>
  );
}
