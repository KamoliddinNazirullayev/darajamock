"use client";
import { useEffect, useState } from "react";
import { api, type HistoryItem, type MyStats } from "@/lib/api-client";
import { haptic } from "@/lib/tg";
import { vname } from "@/lib/variants";
import { Chart } from "./Home";
import { BadgesSection } from "./Badges";
import { IconChart, IconChevronLeft, IconChevronRight, IconListCheck, IconPencil, IconTarget } from "./icons";
import { EmptyState } from "./Empty";

const tone = (p: number) => (p >= 70 ? "hi" : p >= 45 ? "mid" : "lo");
const fmtDate = (iso: string | null) =>
  iso ? new Date(iso).toLocaleDateString("en-GB", { day: "2-digit", month: "2-digit", year: "numeric", timeZone: "Asia/Tashkent" }).replace(/\//g, ".") : "—";

function Back({ label, onBack }: { label: string; onBack: () => void }) {
  return <button className="btn plain back-btn" style={{ marginLeft: -8 }} onClick={() => { haptic.select(); onBack(); }}><IconChevronLeft size={20} />{label}</button>;
}


function Bars({ items }: { items: MyStats["topics"] }) {
  return (
    <div className="group">
      {items.map((t) => (
        <div className="row topic-row" key={t.id}>
          <div className="top"><span>{t.label}</span><span className="pct">{t.percent}%</span></div>
          <div className="bar"><i className={tone(t.percent)} style={{ width: `${t.percent}%` }} /></div>
          <div className="t-cap muted" style={{ marginTop: 6 }}>{t.correct} / {t.total} to&apos;g&apos;ri</div>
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
            <h2 className="section-h">Faollik</h2>
            <div className="group">
              <div className="row"><span className="grow">🔥 Kunlik test</span><span className="value">{s.daily.days} kun{s.daily.days ? ` · ${s.daily.percent}%` : ""}</span></div>
              <div className="row"><span className="grow">🏆 Eng uzun seriya</span><span className="value">{s.daily.streakBest} kun</span></div>
              <div className="row"><span className="grow">✍️ Mashqda yechilgan</span><span className="value">{s.practice.count} ta{s.practice.count ? ` · ${s.practice.percent}%` : ""}</span></div>
              <div className="row"><span className="grow">📅 O&apos;rganilgan sanalar</span><span className="value">{s.cards.learned} / {s.cards.total}</span></div>
            </div>
            <p className="section-f">Natijalar taxminiy (rasmiy Rasch hisobi emas).</p>
          </section>
  );

  return (
    <main className="screen wide enter">
      <Back label="Profil" onBack={onBack} />
      <h1 className="t-large">Statistika</h1>
      {error && <p className="err t-foot">{error}</p>}
      {!s && !error && <div className="spinner" style={{ margin: "40px auto" }} />}
      {s && (
        <>
          <div className="mini-stats">
            <div className="mini"><b>{s.exams}</b><span>imtihon</span></div>
            <div className="mini good"><b>{s.best ?? "—"}</b><span>eng yaxshi</span></div>
            <div className="mini"><b>{s.avg ?? "—"}</b><span>o&apos;rtacha</span></div>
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
                  <h2 className="section-h">O&apos;sish</h2>
                  <div className="chart-card">
                    <div className="chart-head">
                      <div>
                        <div className="t-foot muted">Birinchi → oxirgi</div>
                        <div className="big">{s.first} → {s.last}<span className="t-sub muted"> / 75</span></div>
                      </div>
                      {growth !== null && growth !== 0 && <span className={`delta ${growth > 0 ? "up" : "down"}`}>{growth > 0 ? "▲" : "▼"} {Math.abs(growth)}</span>}
                    </div>
                    <Chart items={done} />
                  </div>
                </section>
              )}

              <section className="section">
                <h2 className="section-h">Bo&apos;limlar bo&apos;yicha</h2>
                <Bars items={s.parts} />
                {s.unansweredPct > 0 && <p className="section-f">Javobsiz qoldirilgan: {s.unansweredPct}% — bilmasangiz ham taxmin qiling, bo&apos;sh javob ball bermaydi.</p>}
              </section>

              {activity}
            </div>
            <div className="col">
              <section className="section">
                <h2 className="section-h">Mavzular · zaifidan boshlab</h2>
                <Bars items={s.topics} />
                {weak.length > 0 && (
                  <div className="group" style={{ marginTop: 10 }}>
                    <button className="row with-icon" onClick={() => { haptic.tap(); onPractice?.(); }} disabled={!onPractice}>
                      <span className="tile bg-orange">🎯</span>
                      <span className="grow">
                        <span style={{ display: "block" }}>Zaif mavzularni mashq qilish</span>
                        <span className="t-foot muted">{weak.map((t) => t.label).join(", ")}</span>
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
export function ResultsListView({ history, onBack, onOpen, onExam }: { history: HistoryItem[]; onBack: () => void; onOpen: (attemptId: number) => void; onExam?: () => void }) {
  const list = [...history].filter((h) => h.status !== "in_progress").reverse();
  return (
    <main className="screen enter">
      <Back label="Profil" onBack={onBack} />
      <h1 className="t-large">Natijalarim</h1>
      {list.length === 0 ? (
        <EmptyState icon={<IconListCheck />} tone="purple" title="Hali natija yo'q"
          text="Har bir yakunlangan imtihon shu yerda saqlanadi: ball, daraja, xatolar tahlili va PDF."
          actions={onExam ? [{ label: "Birinchi imtihonga o'tish", icon: <IconPencil size={18} />, onClick: onExam, primary: true }] : []} />
      ) : (
        <section className="section">
          <div className="group">
            {list.map((h) => (
              <button className="row" key={h.attemptId} onClick={() => { haptic.tap(); onOpen(h.attemptId); }}>
                <span className="grow">
                  <span style={{ display: "block" }}>{h.scaledScore} ball · {h.level ?? "—"}</span>
                  <span className="t-foot muted">{vname(h.variantId)}{h.status === "expired" ? " · vaqt tugagan" : ""}</span>
                </span>
                <span className="t-foot muted">{fmtDate(h.submittedAt)}</span>
                <IconChevronRight className="chev" size={16} />
              </button>
            ))}
          </div>
          <p className="section-f">Natijalar taxminiy (rasmiy Rasch hisobi emas).</p>
        </section>
      )}
    </main>
  );
}

export function BadgesView({ onBack }: { onBack: () => void }) {
  return (
    <main className="screen enter">
      <Back label="Profil" onBack={onBack} />
      <h1 className="t-large">Yutuqlar</h1>
      <BadgesSection page />
      <p className="section-f" style={{ marginTop: 12 }}>Yutuqlar faollikdan avtomatik hisoblanadi. Olingan yutuq qaytarib olinmaydi.</p>
    </main>
  );
}
