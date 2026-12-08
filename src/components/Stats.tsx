"use client";
import { useEffect, useState } from "react";
import { api, type HistoryItem, type MyStats } from "@/lib/api-client";
import { haptic } from "@/lib/tg";
import { vname } from "@/lib/variants";
import { Chart } from "./Home";
import { BadgesSection } from "./Badges";
import { IconChart, IconChevronLeft, IconChevronRight, IconListCheck, IconPencil, IconTarget } from "./icons";
import { EmptyState } from "./Empty";
import { T } from "@/lib/i18n";

const tone = (p: number) => (p >= 70 ? "hi" : p >= 45 ? "mid" : "lo");
const fmtDate = (iso: string | null) =>
  iso ? new Date(iso).toLocaleDateString("en-GB", { day: "2-digit", month: "2-digit", year: "numeric", timeZone: "Asia/Tashkent" }).replace(/\//g, ".") : "—";

function Back({ label, onBack }: { label: string; onBack: () => void }) {
  return <button className="btn plain back-btn" style={{ marginLeft: -8 }} onClick={() => { haptic.select(); onBack(); }}><IconChevronLeft size={20} />{T(label)}</button>;
}


function Bars({ items }: { items: MyStats["topics"] }) {
  return (
    <div className="group">
      {items.map((t) => (
        <div className="row topic-row" key={t.id}>
          <div className="top"><span>{T(t.label)}</span><span className="pct">{t.percent}%</span></div>
          <div className="bar"><i className={tone(t.percent)} style={{ width: `${t.percent}%` }} /></div>
          <div className="t-cap muted" style={{ marginTop: 6 }}>{T("{c} / {t} to'g'ri", { c: t.correct, t: t.total })}</div>
        </div>
      ))}
    </div>
  );
}

/** Statistika: barcha yakunlangan imtihonlar bo'yicha o'sish, bo'limlar, mavzular va faollik. */
export function StatsView({ history, onBack, onPractice, onExam }: { history: HistoryItem[]; onBack: () => void; onPractice?: () => void; onExam?: () => void }) {
  const [s, setS] = useState<MyStats | null>(null);
  const [error, setError] = useState("");
  useEffect(() => { api.myStats().then(setS).catch((e) => setError(e.message)); }, []);
  const done = history.filter((h) => h.status !== "in_progress");
  const growth = s && s.exams >= 2 && s.first !== null && s.last !== null ? Math.round((s.last - s.first) * 10) / 10 : null;
  const weak = s?.topics.filter((t) => t.total >= 3 && t.percent < 60).slice(0, 3) ?? [];

  const activity = s && (
    <section className="section">
            <h2 className="section-h">{T("Faollik")}</h2>
            <div className="group">
              <div className="row"><span className="grow">🔥 {T("Kunlik test")}</span><span className="value">{T("{n} kun", { n: s.daily.days })}{s.daily.days ? ` · ${s.daily.percent}%` : ""}</span></div>
              <div className="row"><span className="grow">🏆 {T("Eng uzun seriya")}</span><span className="value">{T("{n} kun", { n: s.daily.streakBest })}</span></div>
              <div className="row"><span className="grow">✍️ {T("Mashqda yechilgan")}</span><span className="value">{T("{n} ta", { n: s.practice.count })}{s.practice.count ? ` · ${s.practice.percent}%` : ""}</span></div>
              <div className="row"><span className="grow">📅 {T("O'rganilgan sanalar")}</span><span className="value">{s.cards.learned} / {s.cards.total}</span></div>
            </div>
            <p className="section-f">{T("Natijalar taxminiy (rasmiy Rasch hisobi emas).")}</p>
          </section>
  );

  return (
    <main className="screen wide enter">
      <Back label="Profil" onBack={onBack} />
      <h1 className="t-large">{T("Statistika")}</h1>
      {error && <p className="err t-foot">{error}</p>}
      {!s && !error && <div className="spinner" style={{ margin: "40px auto" }} />}
      {s && (
        <>
          <div className="mini-stats">
            <div className="mini"><b>{s.exams}</b><span>{T("imtihon")}</span></div>
            <div className="mini good"><b>{s.best ?? "—"}</b><span>{T("eng yaxshi")}</span></div>
            <div className="mini"><b>{s.avg ?? "—"}</b><span>{T("o'rtacha")}</span></div>
          </div>

          {s.exams === 0 ? (
            <>
              <EmptyState icon={<IconChart />} tone="blue" title="Statistika hali bo'sh"
                text="Birinchi mock imtihonni yakunlang — o'sish grafigi, bo'limlar va zaif mavzular shu yerda paydo bo'ladi."
                actions={[
                  ...(onExam ? [{ label: "Imtihonga o'tish", icon: <IconPencil size={18} />, onClick: onExam, primary: true }] : []),
                  ...(onPractice ? [{ label: "Mashq qilish", icon: <IconTarget size={18} />, onClick: onPractice }] : []),
                ]} />
              {activity}
            </>
          ) : (
            <div className="cols">
            <div className="col">
              {done.length >= 2 && (
                <section className="section">
                  <h2 className="section-h">{T("O'sish")}</h2>
                  <div className="chart-card">
                    <div className="chart-head">
                      <div>
                        <div className="t-foot muted">{T("Birinchi → oxirgi")}</div>
                        <div className="big">{s.first} → {s.last}<span className="t-sub muted"> / 75</span></div>
                      </div>
                      {growth !== null && growth !== 0 && <span className={`delta ${growth > 0 ? "up" : "down"}`}>{growth > 0 ? "▲" : "▼"} {Math.abs(growth)}</span>}
                    </div>
                    <Chart items={done} />
                  </div>
                </section>
              )}

              <section className="section">
                <h2 className="section-h">{T("Bo'limlar bo'yicha")}</h2>
                <Bars items={s.parts} />
                {s.unansweredPct > 0 && <p className="section-f">{T("Javobsiz qoldirilgan: {n}% — bilmasangiz ham taxmin qiling, bo'sh javob ball bermaydi.", { n: s.unansweredPct })}</p>}
              </section>

              {activity}
            </div>
            <div className="col">
              <section className="section">
                <h2 className="section-h">{T("Mavzular · zaifidan boshlab")}</h2>
                <Bars items={s.topics} />
                {weak.length > 0 && (
                  <div className="group" style={{ marginTop: 10 }}>
                    <button className="row with-icon" onClick={() => { haptic.tap(); onPractice?.(); }} disabled={!onPractice}>
                      <span className="tile bg-orange">🎯</span>
                      <span className="grow">
                        <span style={{ display: "block" }}>{T("Zaif mavzularni mashq qilish")}</span>
                        <span className="t-foot muted">{weak.map((t) => T(t.label)).join(", ")}</span>
                      </span>
                      <IconChevronRight className="chev" size={18} />
                    </button>
                  </div>
                )}
              </section>
            </div>
            </div>
          )}

          
        </>
      )}
    </main>
  );
}

/** Natijalarim: barcha urinishlar ro'yxati (yangisi tepada). */
export function ResultsListView({ history, onBack, onOpen, onExam, extra }: { history: HistoryItem[]; onBack: () => void; onOpen: (attemptId: number) => void; onExam?: () => void; extra?: React.ReactNode }) {
  const list = [...history].filter((h) => h.status !== "in_progress").reverse();
  return (
    <main className="screen enter">
      <Back label="Profil" onBack={onBack} />
      <h1 className="t-large">{T("Natijalarim")}</h1>
      {extra}
      {list.length === 0 ? (
        <EmptyState icon={<IconListCheck />} tone="purple" title="Hali natija yo'q"
          text="Har bir yakunlangan imtihon shu yerda saqlanadi: ball, daraja, xatolar tahlili va PDF."
          actions={onExam ? [{ label: "Birinchi imtihonga o'tish", icon: <IconPencil size={18} />, onClick: onExam, primary: true }] : []} />
      ) : (
        <section className="section">
          <div className="group">
            {list.map((h) => (
              <button className="row result-row" key={h.attemptId} onClick={() => { haptic.tap(); onOpen(h.attemptId); }}>
                <span className={`score-orb ${h.scaledScore >= 45 ? "hi" : h.scaledScore >= 26 ? "mid" : "lo"}`}>{h.scaledScore}</span>
                <span className="grow">
                  <span className="rr-title">{vname(h.variantId)}</span>
                  <span className="t-foot muted">{fmtDate(h.submittedAt)}{h.status === "expired" ? ` · ${T("vaqt tugagan")}` : ""}</span>
                </span>
                {h.level && <span className="lvl-chip">{h.level}</span>}
                <IconChevronRight className="chev" size={16} />
              </button>
            ))}
          </div>
          <p className="section-f">{T("Natijalar taxminiy (rasmiy Rasch hisobi emas).")}</p>
        </section>
      )}
    </main>
  );
}

export function BadgesView({ onBack }: { onBack: () => void }) {
  return (
    <main className="screen enter">
      <Back label="Profil" onBack={onBack} />
      <h1 className="t-large">{T("Yutuqlar")}</h1>
      <BadgesSection page />
      <p className="section-f" style={{ marginTop: 12 }}>{T("Yutuqlar faollikdan avtomatik hisoblanadi. Olingan yutuq qaytarib olinmaydi.")}</p>
    </main>
  );
}
