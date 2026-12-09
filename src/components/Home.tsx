"use client";
import { api, type BlitsOverview, type GoalDto } from "@/lib/api-client";
import type { DailyOverview, ExamInfo, HistoryItem, MeDto, MyAssignment, ProfileDto } from "@/lib/api-client";
import { Avatar } from "./Account";
import { haptic } from "@/lib/tg";
import { NewBadgesBanner } from "./Badges";
import { LevelCard, levelName, planTitle, PLAN_EMOJI } from "./Goal";
import { TillaCard } from "./Rating";
import { AnnounceStrip } from "./Announce";
import { MockCard } from "./Mock";
import type { AppTarget } from "@/lib/announce";
import { EmptyState } from "./Empty";
import { useEffect, useState } from "react";
import { Sheet } from "./Sheet";
import { vname } from "@/lib/variants";
import { T } from "@/lib/i18n";
import { IconDoc, IconBookmark, IconChart, IconCheck, IconChevronRight, IconCloudCheck, IconInfo, IconListCheck, IconPencil, IconTarget, IconTimer, IconTrophy } from "./icons";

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
  onRating: () => void;
  /** e'lon tugmasi ilova bo'limiga olib borsa */
  onAnnounce: (t: AppTarget) => void;
  /** haftalik Rasch mock: boshlash/davom ettirish */
  onMockStart: (mockId: number) => void;
  onMockResult: (mockId: number) => void;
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

export function Home({ busy, me, profile, daily, tasks, onTask, onDaily, onNotebook, onCards, onGuides, onOpenProfile, onStats, onBadges, exams, variant, onSelectVariant, onStart, onOpenResult, onPractice, onBlits, onGoalChanged, onRating, onAnnounce, onMockStart, onMockResult }: Props) {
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

  // Bugungi reja: bugungi vazifalar (kunlik test, kartochkalar) + haftalik reja bandlari (imtihon, mashq). Takrorsiz.
  const dailyStatus = daily?.today?.status;
  const dailyDone = dailyStatus === "submitted" || dailyStatus === "expired";
  const cardsStarted = !!daily?.cards && daily.cards.fresh < daily.cards.total;
  const cardsDone = !!daily?.cards && cardsStarted && daily.cards.due === 0;
  const openTasks = tasks.filter((t) => !t.done);
  const week = goal?.level ? goal.week.plan : [];
  const wk = (id: string) => week.find((p) => p.id === id);
  const weekSub = (id: string) => { const p = wk(id); return p ? T("shu hafta {done}/{target} {unit}", { done: p.done, target: p.target, unit: T(p.unit) }) : ""; };
  const join = (...xs: string[]) => xs.filter(Boolean).join(" · ");
  const plan: Array<{ key: string; emoji: string; title: string; sub: string; done: boolean; onClick: () => void; badge?: number }> = [
    { key: "daily", emoji: "🔥", title: T("Kunlik test"), done: dailyDone, onClick: onDaily,
      sub: dailyStatus === "submitted" ? join(T("Bajarildi · {n}/{total}", { n: daily?.today?.correct ?? 0, total: daily?.today?.total ?? 10 }), weekSub("daily"))
        : dailyStatus === "expired" ? join(T("Vaqt tugadi · {n}/{total}", { n: daily?.today?.correct ?? 0, total: daily?.today?.total ?? 10 }), weekSub("daily"))
        : dailyStatus === "in_progress" ? T("Davom ettirish")
        : join(T("10 savol · 15 daqiqa"), daily?.streak.current ? T("seriya {n}", { n: daily.streak.current }) : weekSub("daily")) },
    { key: "cards", emoji: "📅", title: T("Sana kartochkalari"), done: cardsDone, onClick: onCards, badge: daily?.cards?.due || 0,
      sub: !daily?.cards ? T("Voqea → yil") : daily.cards.due ? T("{n} ta takrorlash", { n: daily.cards.due }) : cardsDone ? T("Bugunga tayyor") : T("{n} ta yangi voqea", { n: Math.min(10, daily.cards.fresh) }) },
    ...week.filter((p) => p.id !== "daily").map((p) => ({
      key: p.id, emoji: PLAN_EMOJI[p.id], title: planTitle(p, goal?.weak[0]?.label), done: p.done >= p.target, sub: weekSub(p.id),
      onClick: () => (p.id === "exam" ? start() : onPractice(p.topic ?? null)),
    })),
  ];
  const doneCount = plan.filter((t) => t.done).length;
  const nextKey = plan.find((t) => !t.done)?.key;
  const [pickOpen, setPickOpen] = useState(false);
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

        <AnnounceStrip onAction={onAnnounce} />
        <MockCard onStart={onMockStart} onResult={onMockResult} />

        <div className="cols">
        <div className="col">
        <LevelCard g={goal} blits={blits} onGoal={setGoal} onBlits={onBlits} onPractice={(t) => onPractice(t)} onChanged={onGoalChanged} />

        <NewBadgesBanner onOpen={onBadges ?? onOpenProfile} />

        <section className="today">
          <div className="today-head">
            <h2 className="t-title3">{T("Bugungi reja")}</h2>
            <span className={`pill${doneCount === plan.length ? " ok" : ""}`}>{doneCount}/{plan.length}</span>
          </div>
          <div className="today-list">
            {plan.map((t) => (
              <button key={t.key} className={`today-item${t.done ? " done" : ""}${t.key === nextKey ? " next" : ""}`} onClick={() => { haptic.tap(); t.onClick(); }}>
                <span className="ti-icon">{t.done ? <IconCheck size={18} strokeWidth={3} /> : t.emoji}</span>
                <span className="grow">
                  {t.key === nextKey && <span className="ti-next">{T("Keyingi qadam")}</span>}
                  <span className="ti-title">{t.title}</span>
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

        <section className="hero">
          <div className="eyebrow">{T("To'liq imtihon")}</div>
          <h2 className="t-title2">{T("Tarix fanidan sinov imtihoni")}</h2>
          <p>{T("{n} topshiriq · {min} daqiqa · haqiqiy format", { n: 45, min: cur?.durationMin ?? 90 })}</p>

          {exams && exams.length > 1 && (
            <button type="button" className="vsel" onClick={() => { haptic.tap(); setPickOpen(true); }}>
              <span className="grow">
                <b>{cur?.label ? T(cur.label) : vname(variant)}</b>
                <span>{cur?.inProgress ? T("Davom etmoqda") : cur?.attempts ? T("{n} urinish · eng yaxshi {best}", { n: cur.attempts, best: cur.best }) : T("Hali topshirilmagan")}</span>
              </span>
              <span className="vsel-ch">{T("O'zgartirish")} <IconChevronRight size={14} /></span>
            </button>
          )}

          <button className="hero-btn" onClick={start} disabled={busy}>
            {busy ? <span className="spinner" style={{ width: 20, height: 20 }} /> : <><IconPencil size={20} /> {cur?.inProgress ? T("Davom ettirish") : T("Imtihonni boshlash")}</>}
          </button>
        </section>
        </div>

        <div className="col">
        <section className="section">
          <h2 className="section-h">{T("Bo'limlar")}</h2>
          <div className="prep-grid">
            {[
              { key: "practice", icon: <IconTarget />, color: "green", title: "Mashq", sub: "Mavzular bo'yicha", onClick: () => onPractice(), badge: 0 },
              { key: "notebook", icon: <IconBookmark />, color: "red", title: "Xatolar daftari", sub: daily?.notebook ? "Xatolarni takrorlang" : "Hozircha bo'sh", onClick: onNotebook, badge: daily?.notebook ?? 0 },
              { key: "stats", icon: <IconChart />, color: "blue", title: "Statistika", sub: "O'sish va mavzular", onClick: onStats, badge: 0 },
              { key: "guides", icon: <IconDoc />, color: "purple", title: "Qo'llanmalar", sub: "PDF materiallar", onClick: onGuides, badge: 0 },
            ].map((c) => (
              <button key={c.key} className="prep-card compact" onClick={() => { haptic.tap(); c.onClick(); }}>
                <span className={`prep-icon ${c.color}`}>{c.icon}</span>
                {c.badge > 0 && <span className="cb-badge prep-badge">{c.badge > 99 ? "99+" : c.badge}</span>}
                <span className="grow">
                  <b>{T(c.title)}</b>
                  <span>{T(c.sub)}</span>
                </span>
              </button>
            ))}
          </div>
        </section>

        <TillaCard onOpen={onRating} />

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
                  <div className="big">{last.scaledScore}<span className="t-sub muted"> / 75 · {levelName(last.level)}</span></div>
                </div>
                {delta !== null && <span className={`delta ${delta >= 0 ? "up" : "down"}`}>{delta >= 0 ? "▲" : "▼"} {Math.abs(delta)}</span>}
              </div>
              <Chart items={hist} />
            </div>
            <div className="group" style={{ marginTop: 10 }}>
              {[...hist].reverse().slice(0, 5).map((h) => (
                <button className="row" key={h.attemptId} onClick={() => { haptic.tap(); onOpenResult(h.attemptId); }}>
                  <span className="grow">
                    <span style={{ display: "block" }}>{T("{n} ball", { n: h.scaledScore })} · {levelName(h.level)}</span>
                    <span className="t-foot muted">{vname(h.variantId)}{h.status === "expired" ? ` · ${T("vaqt tugagan")}` : ""}</span>
                  </span>
                  <span className="t-foot muted">{fmtDate(h.submittedAt)}</span>
                  <IconChevronRight className="chev" size={16} />
                </button>
              ))}
            </div>
          </section>
        )}

        </div>
        </div>
      </main>


      {pickOpen && exams && (
        <Sheet title={T("Variantni tanlang")} onClose={() => setPickOpen(false)}>
          <div className="vpick in-sheet">
            <div className="vpick-row" role="radiogroup" aria-label={T("Variantlar")}>
              {exams.map((e) => (
                <button key={e.variantId} type="button" role="radio" aria-checked={e.variantId === variant} aria-label={T(e.label)}
                  className={`vtile${e.attempts ? " tried" : ""}${e.inProgress ? " live" : ""}`}
                  onClick={() => { haptic.select(); onSelectVariant(e.variantId); setPickOpen(false); }}>
                  {e.label.match(/\d+/)?.[0] ?? e.variantId}
                </button>
              ))}
            </div>
            <div className="vpick-legend t-foot muted">
              <span><i className="dot tried" /> {T("topshirilgan")}</span>
              <span><i className="dot live" /> {T("davom etmoqda")}</span>
            </div>
          </div>
        </Sheet>
      )}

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
