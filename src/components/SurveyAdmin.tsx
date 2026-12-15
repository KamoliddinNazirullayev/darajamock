"use client";
import { useCallback, useEffect, useState } from "react";
import { api, type SurveyListItem, type SurveyResultsDto } from "@/lib/api-client";
import { haptic } from "@/lib/tg";
import { IconChevronLeft, NavSurvey } from "./icons";
import { EmptyState } from "./Empty";

/**
 * Admin: so'rovnoma natijalari (Profil → Boshqaruv → "So'rovnomalar", yon menyu). Admin sahifasi o'zbekcha.
 * Raqamlar (ochgan/tugatgan), kesimlar (holat, segment, 1-savol), har savol bo'yicha foiz chiziqlari, "Boshqa" matnlari, Excel.
 */
export function SurveyAdminView({ onBack }: { onBack: () => void }) {
  const [list, setList] = useState<SurveyListItem[] | null>(null);
  const [id, setId] = useState<string | null>(null);
  const [err, setErr] = useState("");
  useEffect(() => {
    api.surveys().then((r) => { setList(r.items); if (r.items.length === 1) setId(r.items[0].id); }).catch((e) => setErr(e?.message ?? "Xatolik"));
  }, []);

  return (
    <main className="screen enter">
      <button className="btn plain back-btn" style={{ marginLeft: -8 }} onClick={() => { haptic.select(); id && list && list.length > 1 ? setId(null) : onBack(); }}><IconChevronLeft size={20} />Orqaga</button>
      <h1 className="t-large">So&apos;rovnomalar</h1>
      {err && <p className="section-f err">{err}</p>}
      {!list && !err && <div className="spinner" style={{ margin: "32px auto" }} />}
      {list && !id && (
        list.length ? (
          <div className="group" style={{ marginTop: 14 }}>
            {list.map((s) => (
              <button key={s.id} className="row" onClick={() => setId(s.id)}>
                <span className="grow"><b>{s.title.uz}</b><br /><span className="t-foot muted">Ochgan {s.opened} · Tugatgan {s.finished}{s.active ? "" : " · yopilgan"}</span></span>
              </button>
            ))}
          </div>
        ) : <EmptyState card icon={<NavSurvey />} title="So'rovnoma yo'q" text="So'rovnomalar src/lib/survey.ts faylida qo'shiladi." />
      )}
      {id && <Results id={id} />}
    </main>
  );
}

const STATUS = [{ id: "", label: "Hammasi" }, { id: "finished", label: "Tugatgan" }, { id: "unfinished", label: "Tugatmagan" }] as const;
const pct = (a: number, b: number) => (b ? Math.round((a / b) * 100) : 0);

function Results({ id }: { id: string }) {
  const [f, setF] = useState<{ status: string; segment: string; q1: string }>({ status: "", segment: "", q1: "" });
  const [d, setD] = useState<SurveyResultsDto | null>(null);
  const [err, setErr] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const load = useCallback(() => {
    api.surveyResults(id, f).then((r) => { setD(r); setErr(""); }).catch((e) => setErr(e?.message ?? "Xatolik"));
  }, [id, f]);
  useEffect(() => { load(); }, [load]);

  const excel = async (how: "bot" | "file") => {
    haptic.tap(); setBusy(true); setMsg("");
    try {
      if (how === "bot") { await api.surveyExcel(id); setMsg("Excel botga yuborildi"); }
      else await api.downloadSurveyExcel(id);
      haptic.success();
    } catch (e) { setMsg(e instanceof Error ? e.message : "Xatolik"); haptic.warn(); }
    finally { setBusy(false); }
  };

  if (!d) return err ? <p className="section-f err">{err}</p> : <div className="spinner" style={{ margin: "32px auto" }} />;
  const q1 = d.questions.find((q) => q.id === "q1");
  const set = (k: keyof typeof f, v: string) => { haptic.select(); setF((x) => ({ ...x, [k]: v })); };

  return (
    <>
      <p className="t-sub muted" style={{ margin: "4px 0 0" }}>{d.survey.title.uz}</p>
      <div className="svr-stats">
        <div><b>{d.totals.opened}</b><span>Ochgan</span></div>
        <div><b>{d.totals.finished}</b><span>Tugatgan</span></div>
        <div><b>{d.totals.unfinished}</b><span>Tugatmagan</span></div>
        <div><b>{pct(d.totals.finished, d.totals.opened)}%</b><span>Yakunlash</span></div>
      </div>

      <section className="section">
        <h2 className="section-h">Kesim</h2>
        <div className="bz-cats">{STATUS.map((s) => <button key={s.id} className={f.status === s.id ? "on" : ""} onClick={() => set("status", s.id)}>{s.label}</button>)}</div>
        <div className="bz-cats">
          <button className={!f.segment ? "on" : ""} onClick={() => set("segment", "")}>Barcha segmentlar</button>
          {d.segments.map((s) => <button key={s.id} className={f.segment === s.id ? "on" : ""} onClick={() => set("segment", s.id)}>{s.label.replace(/^\d\.\s*/, "")} · {s.count}</button>)}
        </div>
        {q1 && (
          <select className="field solid" value={f.q1} onChange={(e) => set("q1", e.target.value)}>
            <option value="">1-savol: hammasi</option>
            {q1.options.map((o) => <option key={o.id} value={o.id}>{o.text.uz}</option>)}
          </select>
        )}
        <p className="section-f">Tanlangan: {d.selected} kishi. Foizlar — shu savolga javob berganlar bo&apos;yicha.</p>
      </section>

      {d.questions.map((q, i) => (
        <section key={q.id} className="section">
          <h2 className="svr-q">{i + 1}. {q.text.uz}</h2>
          <div className="group svr-card">
            {[...q.options].sort((a, b) => b.count - a.count).map((o) => (
              <div key={o.id} className="svr-row">
                <div className="svr-line"><span>{o.text.uz}</span><b>{o.count} · {pct(o.count, q.answered)}%</b></div>
                <div className="bar"><i className="fill" style={{ width: `${pct(o.count, q.answered)}%` }} /></div>
              </div>
            ))}
            <p className="t-foot muted" style={{ margin: "8px 0 0" }}>Javob berdi: {q.answered}</p>
            {q.others.length > 0 && (
              <details className="svr-others">
                <summary>&quot;Boshqa&quot; javoblari · {q.others.length}</summary>
                <ul>{q.others.map((t, k) => <li key={k}>{t}</li>)}</ul>
              </details>
            )}
          </div>
        </section>
      ))}

      <section className="section">
        <h2 className="section-h">Excel</h2>
        <p className="section-f" style={{ marginTop: 0 }}>Varaqlar: Xulosa, Javoblar (Telegram ID, username, segment, holat, javoblar), Ochmaganlar.</p>
        <div className="svr-actions">
          <button className="btn filled" disabled={busy} onClick={() => excel("bot")}>{busy ? "Tayyorlanmoqda…" : "Botga yuborish"}</button>
          <button className="btn" disabled={busy} onClick={() => excel("file")}>Yuklab olish</button>
        </div>
        {msg && <p className="t-foot muted" style={{ marginTop: 8 }}>{msg}</p>}
      </section>
    </>
  );
}
