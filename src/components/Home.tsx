"use client";
import { api, type BlitsOverview, type GoalDto } from "@/lib/api-client";
import type { DailyOverview, ExamInfo, HistoryItem, MeDto, MyAssignment, ProfileDto } from "@/lib/api-client";
import { Avatar } from "./Account";
import { haptic } from "@/lib/tg";
import { NewBadgesBanner } from "./Badges";
import { Countdown, GoalCard } from "./Goal";
import { EmptyState } from "./Empty";
import { useEffect, useState } from "react";
import { Sheet } from "./Sheet";
import { vname } from "@/lib/variants";
import { T } from "@/lib/i18n";
import { IconDoc, IconBolt, IconBookmark, IconCards, IconChart, IconCheck, IconChevronRight, IconCloudCheck, IconInfo, IconListCheck, IconPencil, IconTarget, IconTimer, IconTrophy } from "./icons";

const STRUCTURE = [
  { range: "1–32", title: "Test topshiriqlari", text: "To'rt variantdan bittasini tanlang" },
  { range: "33–35", title: "Moslashtirish bloki", text: "Umumiy variantlardan mosini tanlang" },
  { range: "36–45", title: "Ochiq topshiriqlar", text: "Javobni o'zingiz yozasiz (a va b qismlar)" },
];

const RULES = [
  { icon: IconTimer, color: "bg-orange", text: "Vaqt serverda hisoblanadi va to'xtamaydi" },
  { icon: IconListCheck, color: "bg-green", text: "Noto'g'ri javob uchun jarima yo'q: bo'sh qoldirmang" },
  { icon: IconCloudCheck, color: "bg-blue", text: "Javoblar avtomatik saqlanadi" },
  { icon: IconInfo, color: "bg-purple", text: "Natija taxminiy: rasmiy Rasch hisobi emas" },
];

/** Bosh sahifa: variant, bugungi vazifalar, mashq, natijalar. Tuzilishi va qoidalar — "Boshlash" oynasida. */
type Props = {
  busy: boolean;
  me: MeDto | null;
  profile: ProfileDto | null;
  daily: DailyOverview | null;
  tasks: MyAssignment[];
  onTask: (t: MyAssignment) => void;
  onDaily: () => void;
  onNotebook: () => void;
  onOpenProfile: () => void;
  onStats: () => void;
  onBadges?: () => void;
  onCards: () => void;
  onGuides: () => void;
  exams: ExamInfo[] | null;
  variant: string;
  onSelectVariant: (variantId: string) => void;
  onStart: () => void;
  onOpenResult: (attemptId: number) => void;
  onPractice: (topic?: string | null) => void;
  onBlits: (resultId?: number) => void;
  onGoalChanged?: (level: string | null) => void;
  onToggleRating: (v: boolean) => void;
};

const fmtDate = (iso: string | null) =>
  iso ? new Date(iso).toLocaleDateString("en-GB", { day: "2-digit", month: "2-digit", timeZone: "Asia/Tashkent" }).replace("/", ".") : "";

/** O'sish grafigi: ball (0..75) urinishlar bo'yicha. */
export function Chart({ items }: { items: HistoryItem[] }) {
  const W = 320, H = 96, pad = 6;
  const xs = (i: number) => (items.length === 1 ? W / 2 : pad + (i * (W - 2 * pad)) / (items.length - 1));
  const ys = (v: number) => H - pad - (v / 75) * (H - 2 * pad);
  const pts = items.map((it, i) => [xs(i), ys(it.scaledScore)] as const);
  const line = pts.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
  const area = `${line} L${pts.at(-1)![0].toFixed(1)},${H} L${pts[0][0].toFixed(1)},${H} Z`;
  return (
    <svg className="chart" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="var(--tint)" stopOpacity=".28" /><stop offset="100%" stopColor="var(--tint)" stopOpacity="0" />
        </linearGradient>
      </defs>
      {[25, 50].map((v) => <line key={v} className="grid" x1="0" x2={W} y1={ys(v)} y2={ys(v)} />)}
      {items.length > 1 && <path className="area" d={area} />}
      {items.length > 1 && <path className="line" d={line} />}
      {pts.map(([x, y], i) => <circle key={i} className="pt" cx={x} cy={y} r="3.5" />)}
    </svg>
  );
}

export function Home({ busy, me, profile, daily, tasks, onTask, onDaily, onNotebook, onCards, onGuides, onOpenProfile, onStats, onBadges, exams, variant, onSelectVariant, onStart, onOpenResult, onPractice, onBlits, onGoalChanged, onToggleRating }: Props) {
  const [rules, setRules] = useState(false);
  const [blits, setBlits] = useState<BlitsOverview | null>(null);
  useEffect(() => { api.blits().then(setBlits).catch(() => {}); }, []);
  const [goal, setGoal] = useState<GoalDto | null>(null);
  useEffect(() => { api.goal().then(setGoal).catch(() => {}); }, []);
  const cur = exams?.find((e) => e.variantId === variant);
  const hist = me?.history ?? [];
  const last = hist.at(-1);
  const prev = hist.at(-2);
  const delta = last && prev ? Math.round((last.scaledScore - prev.scaledScore) * 10) / 10 : null;
  const rating = me?.rating;

  // Bugun: kunlik test, sana kartochkalari, bajarilmagan uyga vazifalar
  const dailyDone = daily?.today?.status === "submitted" || daily?.today?.status === "expired";
  const cardsStarted = !!daily?.cards && daily.cards.fresh < daily.cards.total;
  const cardsDone = !!daily?.cards && cardsStarted && daily.cards.due === 0;
  const openTasks = tasks.filter((t) => !t.done);
  const today = [
    { key: "daily", emoji: "🔥", title: "Kunlik test", done: dailyDone, onClick: onDaily,
      sub: dailyDone ? `${T("Bajarildi")} · ${daily?.today?.correct ?? 0}/${daily?.today?.total ?? 10}` : daily?.today?.status === "in_progress" ? T("Davom ettirish") : `${T("10 savol · 15 daqiqa")}${daily?.streak.current ? ` · ${T("seriya {n}", { n: daily.streak.current })}` : ""}` },
    { key: "cards", emoji: "📅", title: "Sana kartochkalari", done: cardsDone, onClick: onCards, badge: daily?.cards?.due || 0,
      sub: !daily?.cards ? T("Voqea → yil") : daily.cards.due ? T("{n} ta takrorlash", { n: daily.cards.due }) : cardsDone ? T("Bugunga tayyor") : T("{n} ta yangi voqea", { n: Math.min(10, daily.cards.fresh) }) },
  ];
  const doneCount = today.filter((t) => t.done).length;
  const total = today.length;
  const start = () => { haptic.tap(); if (cur?.inProgress) onStart(); else setRules(true); };

  return (
    <>
      <main className="screen wide enter">
        <div className="home-head">
          <div>
            <p className="t-foot muted" style={{ margin: "8px 0 0", textTransform: "uppercase", fontWeight: 600 }}>
              {profile?.registered ? T("Salom, {name}", { name: profile.displayName.split(" ")[0] }) : T("Tarix · Milliy sertifikat")}
            </p>
            <h1 className="t-large">{T("Mock imtihon")}</h1>
          </div>
          {profile && (
            <button className="avatar-btn" onClick={() => { haptic.tap(); onOpenProfile(); }} aria-label={T("Profil")}>
              <Avatar p={profile} size={40} />
            </button>
          )}
        </div>

        <Countdown g={goal} />

        <div className="cols">
        <div className="col">
        <section className="hero">
          <div className="eyebrow">{T("Tarix · Milliy sertifikat")}</div>
          <h2 className="t-title2">{T("Tarix fanidan sinov imtihoni")}</h2>
          <p>{T("{n} topshiriq · {min} daqiqa · haqiqiy format", { n: 45, min: cur?.durationMin ?? 90 })}</p>

          {exams && exams.length > 1 && (
            <div className="vpick">
              <div className="vpick-h">{T("Variantni tanlang")}</div>
              <div className="vpick-row" role="radiogroup" aria-label={T("Variantlar")}>
                {exams.map((e) => (
                  <button key={e.variantId} type="button" role="radio" aria-checked={e.variantId === variant} aria-label={T(e.label)}
                    className={`vtile${e.attempts ? " tried" : ""}${e.inProgress ? " live" : ""}`}
                    onClick={() => { haptic.select(); onSelectVariant(e.variantId); }}>
                    {e.label.match(/\d+/)?.[0] ?? e.variantId}
                  </button>
                ))}
              </div>
              <div className="vpick-info">
                <b>{cur?.label ? T(cur.label) : vname(variant)}</b>
                {" · "}
                {cur?.inProgress ? T("Davom etmoqda") : cur?.attempts ? T("{n} urinish · eng yaxshi {best}", { n: cur.attempts, best: cur.best }) : T("Hali topshirilmagan")}
              </div>
            </div>
          )}

          <button className="hero-btn" onClick={start} disabled={busy}>
            {busy ? <span className="spinner" style={{ width: 20, height: 20 }} /> : <><IconPencil size={20} /> {cur?.inProgress ? T("Davom ettirish") : T("Imtihonni boshlash")}</>}
          </button>
        </section>

        {blits && <BlitsCard o={blits} onOpen={onBlits} />}

        <GoalCard g={goal} onGoal={setGoal} onDaily={onDaily} onPractice={(t) => onPractice(t)} onStart={start} onChanged={onGoalChanged} />

        <NewBadgesBanner onOpen={onBadges ?? onOpenProfile} />

        <section className="today">
          <div className="today-head">
            <h2 className="t-title3">{T("Bugun")}</h2>
            <span className={`pill${doneCount === total ? " ok" : ""}`}>{T("{done}/{total} bajarildi", { done: doneCount, total })}</span>
          </div>
          <div className="today-bar"><i style={{ width: `${(doneCount / total) * 100}%` }} /></div>
          <div className="today-list">
            {today.map((t) => (
              <button key={t.key} className={`today-item${t.done ? " done" : ""}`} onClick={() => { haptic.tap(); t.onClick(); }}>
                <span className="ti-icon">{t.done ? <IconCheck size={18} strokeWidth={3} /> : t.emoji}</span>
                <span className="grow">
                  <span className="ti-title">{T(t.title)}</span>
                  <span className="ti-sub">{t.sub}</span>
                </span>
                {!!t.badge && !t.done && <span className="cb-badge">{t.badge}</span>}
                <IconChevronRight className="chev" size={16} />
              </button>
            ))}
          </div>
        </section>

        {tasks.length > 0 && (
          <section className="section">
            <h2 className="section-h">{T("Uyga vazifalar")}{openTasks.length ? ` · ${openTasks.length}` : ""}</h2>
            <div className="group">
              {tasks.map((t) => (
                <button className="row with-icon" key={t.id} onClick={() => { haptic.tap(); onTask(t); }}>
                  <span className={`tile ${t.done ? "bg-green" : t.overdue ? "bg-red" : "bg-indigo"}`}>{t.done ? <IconCheck /> : <IconPencil />}</span>
                  <span className="grow">
                    <span style={{ display: "block" }}>{T(t.title)}</span>
                    <span className="t-foot muted">
                      {t.done ? `${T("Bajarildi")} ✓` : t.overdue ? T("Muddati o'tgan") : T("Muddat: {date}", { date: t.dueDay.split("-").reverse().join(".") })}
                      {t.kind === "topic" && !t.done ? ` · ${t.progress}/${t.target}` : ""}{t.note ? ` · ${t.note}` : ""}
                    </span>
                  </span>
                  <IconChevronRight className="chev" size={16} />
                </button>
              ))}
            </div>
          </section>
        )}

        <section className="section">
          <h2 className="section-h">{T("Tayyorgarlik bo'limlari")}</h2>
          <div className="prep-grid">
            {[
              { key: "practice", icon: <IconTarget />, color: "green", title: "Mavzular bo'yicha mashq", sub: "Vaqtsiz, javob darhol tekshiriladi", onClick: () => onPractice(), badge: 0 },
              { key: "notebook", icon: <IconBookmark />, color: "red", title: "Xatolar daftari", sub: daily?.notebook ? "Xato qilgan savollaringizni takrorlang" : "Hozircha bo'sh", onClick: onNotebook, badge: daily?.notebook ?? 0 },
              { key: "cards", icon: <IconCards />, color: "purple", title: "Sana kartochkalari", sub: "Voqea → yil", onClick: onCards, badge: daily?.cards?.due ?? 0 },
              { key: "stats", icon: <IconChart />, color: "blue", title: "Statistika", sub: "O'sish, bo'limlar, mavzular", onClick: onStats, badge: 0 },
              { key: "guides", icon: <IconDoc />, color: "red", title: "Qo'llanmalar", sub: "PDF: yilnomalar, shaxslar va boshqalar", onClick: onGuides, badge: 0 },
            ].map((c) => (
              <button key={c.key} className={`prep-card${c.key === "guides" ? " wide" : ""}`} onClick={() => { haptic.tap(); c.onClick(); }}>
                <span className={`prep-icon ${c.color}`}>{c.icon}</span>
                {c.badge > 0 && <span className="cb-badge prep-badge">{c.badge > 99 ? "99+" : c.badge}</span>}
                <b>{T(c.title)}</b>
                <span>{T(c.sub)}</span>
              </button>
            ))}
          </div>
        </section>
        </div>

        <div className="col">

        {me && !last && (
          <EmptyState card icon="📝" tone="indigo" title={T("Birinchi imtihoningiz")}
            text={T("{min} daqiqa, 45 topshiriq. Yuqoridagi \"Imtihonni boshlash\" tugmasini bosing — yakunlagach ball, daraja, mavzular tahlili va o'sish grafigi shu yerda chiqadi.", { min: cur?.durationMin ?? 90 })} />
        )}

        {last && (
          <section className="section">
            <h2 className="section-h">{T("Natijalarim")}</h2>
            <div className="chart-card">
              <div className="chart-head">
                <div>
                  <div className="t-foot muted">{T("Oxirgi natija")}</div>
                  <div className="big">{last.scaledScore}<span className="t-sub muted"> / 75 · {last.level ?? "—"}</span></div>
                </div>
                {delta !== null && <span className={`delta ${delta >= 0 ? "up" : "down"}`}>{delta >= 0 ? "▲" : "▼"} {Math.abs(delta)}</span>}
              </div>
              <Chart items={hist} />
            </div>
            <div className="group" style={{ marginTop: 10 }}>
              {[...hist].reverse().slice(0, 5).map((h) => (
                <button className="row" key={h.attemptId} onClick={() => { haptic.tap(); onOpenResult(h.attemptId); }}>
                  <span className="grow">
                    <span style={{ display: "block" }}>{T("{n} ball", { n: h.scaledScore })} · {h.level ?? "—"}</span>
                    <span className="t-foot muted">{vname(h.variantId)}{h.status === "expired" ? ` · ${T("vaqt tugagan")}` : ""}</span>
                  </span>
                  <span className="t-foot muted">{fmtDate(h.submittedAt)}</span>
                  <IconChevronRight className="chev" size={16} />
                </button>
              ))}
            </div>
          </section>
        )}

        {rating?.group && (
          <section className="section">
            <h2 className="section-h">{T("Reyting")} · {rating.group}</h2>
            <div className="group">
              {rating.rows.length ? rating.rows.map((r) => (
                <div className={`row${r.isMe ? " me" : ""}`} key={r.place}>
                  <span className={`place${r.place <= 3 ? ` p${r.place}` : ""}`}>{r.place}</span>
                  <span className="grow" style={{ fontWeight: r.isMe ? 600 : 400 }}>{r.name === "Siz" || r.name === "Ishtirokchi" ? T(r.name) : r.name}</span>
                  <span className="value">{T("{n} ball", { n: r.best })}</span>
                </div>
              )) : (
                <div className="row with-icon">
                  <span className="tile bg-orange"><IconTrophy /></span>
                  <span className="grow t-sub muted">{T("Guruhda hali hech kim imtihonni yakunlamagan. Birinchi bo'ling!")}</span>
                </div>
              )}
              {rating.me && rating.me.place > rating.rows.length && (
                <div className="row me"><span className="place">{rating.me.place}</span><span className="grow" style={{ fontWeight: 600 }}>{T("Siz")}</span><span className="value">{T("{n} ball", { n: rating.me.best })}</span></div>
              )}
              <div className="row">
                <span className="grow">{T("Ismimni reytingda ko'rsatish")}</span>
                <button type="button" role="switch" className="switch" aria-checked={me?.showInRating ?? false} aria-label={T("Ismimni reytingda ko'rsatish")} onClick={() => { haptic.select(); onToggleRating(!me?.showInRating); }} />
              </div>
            </div>
            <p className="section-f">{T("Eng yaxshi natija bo'yicha, faqat guruhingiz ichida.")}</p>
          </section>
        )}
        </div>
        </div>
      </main>


      {rules && (
        <Sheet title={cur?.label ? T(cur.label) : T("Imtihon")} onClose={() => setRules(false)}>
          <div className="group">
            {STRUCTURE.map((s) => (
              <div className="row" key={s.range}>
                <span className="range">{s.range}</span>
                <div className="grow">
                  <div>{T(s.title)}</div>
                  <div className="t-foot muted">{T(s.text)}</div>
                </div>
              </div>
            ))}
          </div>
          <div className="group" style={{ marginTop: 12 }}>
            {RULES.map(({ icon: Icon, color, text }) => (
              <div className="row with-icon" key={text}>
                <span className={`tile ${color}`}><Icon /></span>
                <div className="grow t-sub">{T(text)}</div>
              </div>
            ))}
          </div>
          <button className="btn filled block" style={{ marginTop: 16 }} disabled={busy} onClick={() => { setRules(false); onStart(); }}>
            {T("Boshlash · {n} daqiqa", { n: cur?.durationMin ?? 90 })}
          </button>
          <p className="section-f" style={{ textAlign: "center" }}>{T("Bosganingizdan so'ng vaqt boshlanadi. Ilovadan chiqsangiz ham davom etadi.")}</p>
        </Sheet>
      )}
    </>
  );
}

/** Bosh sahifa: Blits diagnostikasi kartasi. Hali topshirmagan — katta taklif; topshirgan — oxirgi natija. */
function BlitsCard({ o, onOpen }: { o: BlitsOverview; onOpen: (resultId?: number) => void }) {
  if (o.last && !o.inProgress)
    return (
      <button className="blits-card done" onClick={() => { haptic.tap(); onOpen(o.last!.id); }}>
        <span className="bc-icon"><IconBolt /></span>
        <span className="grow">
          <span className="bc-title">{T("Diagnostika")} · {o.last.level === "—" ? T("C dan past") : o.last.level} · {o.last.correct}/{o.last.total}</span>
          <span className="bc-sub">{o.last.weak.length ? `${T("Zaif")}: ${o.last.weak.map((w) => T(w.label)).join(", ")}` : T("Zaif mavzu topilmadi")}</span>
        </span>
        <IconChevronRight className="chev" size={16} />
      </button>
    );
  return (
    <button className="blits-card" onClick={() => { haptic.tap(); onOpen(); }}>
      <span className="bc-icon"><IconBolt /></span>
      <span className="grow">
        <span className="bc-eyebrow">{o.inProgress ? T("Davom etmoqda") : T("5 daqiqalik diagnostika")}</span>
        <span className="bc-title">{o.inProgress ? T("Diagnostikani davom ettiring") : T("Darajangizni bilib oling")}</span>
        <span className="bc-sub">{T("10 savol · har mavzudan bittadan · zaif mavzular")}</span>
      </span>
      <span className="bc-go"><IconChevronRight size={18} /></span>
    </button>
  );
}
