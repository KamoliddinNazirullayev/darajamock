"use client";
import type { DailyOverview, ExamInfo, HistoryItem, MeDto, MyAssignment, ProfileDto } from "@/lib/api-client";
import { Avatar } from "./Account";
import { haptic } from "@/lib/tg";
import { NewBadgesBanner } from "./Badges";
import { IconCheck, IconChevronRight, IconCloudCheck, IconDoc, IconInfo, IconListCheck, IconPencil, IconTarget, IconTimer, IconTrophy } from "./icons";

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

/** Imtihondan oldingi bosh sahifa: variant haqida, tuzilishi va qoidalar. */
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
  onCards: () => void;
  exams: ExamInfo[] | null;
  variant: string;
  onSelectVariant: (variantId: string) => void;
  onStart: () => void;
  onReplayIntro: () => void;
  onOpenResult: (attemptId: number) => void;
  onPractice: () => void;
  onToggleRating: (v: boolean) => void;
};

const fmtDate = (iso: string | null) =>
  iso ? new Date(iso).toLocaleDateString("en-GB", { day: "2-digit", month: "2-digit", timeZone: "Asia/Tashkent" }).replace("/", ".") : "";

/** O'sish grafigi: ball (0..75) urinishlar bo'yicha. */
function Chart({ items }: { items: HistoryItem[] }) {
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

export function Home({ busy, me, profile, daily, tasks, onTask, onDaily, onNotebook, onCards, onOpenProfile, exams, variant, onSelectVariant, onStart, onReplayIntro, onOpenResult, onPractice, onToggleRating }: Props) {
  const cur = exams?.find((e) => e.variantId === variant);
  const vnum = (v: string) => v.replace(/^v0?/i, "");
  const hist = me?.history ?? [];
  const last = hist.at(-1);
  const prev = hist.at(-2);
  const delta = last && prev ? Math.round((last.scaledScore - prev.scaledScore) * 10) / 10 : null;
  const rating = me?.rating;
  return (
    <>
      <main className="screen enter">
        <div className="home-head">
          <div>
            <p className="t-foot muted" style={{ margin: "8px 0 0", textTransform: "uppercase", fontWeight: 600 }}>
              {profile?.registered ? `Salom, ${profile.displayName.split(" ")[0]}` : "Tarix · Milliy sertifikat"}
            </p>
            <h1 className="t-large">Mock imtihon</h1>
          </div>
          {profile && (
            <button className="avatar-btn" onClick={() => { haptic.tap(); onOpenProfile(); }} aria-label="Profil">
              <Avatar p={profile} size={40} />
            </button>
          )}
        </div>

        <section className="hero">
          <div className="eyebrow">Variant {vnum(variant)}{cur?.label ? ` · ${cur.label}` : ""}</div>
          <h2 className="t-title2">Tarix fanidan sinov imtihoni</h2>
          <p>{cur?.authors.length ? `Mualliflar: ${cur.authors.join(", ")}` : "Bilimingizni haqiqiy imtihon sharoitida sinab ko'ring."}</p>
          <div className="stats">
            <div className="stat"><b>45</b><span>topshiriq</span></div>
            <div className="stat"><b>{cur?.durationMin ?? 90}</b><span>daqiqa</span></div>
            <div className="stat"><b>{cur?.best ?? "—"}</b><span>{cur?.best != null ? "eng yaxshi" : "maks. 75"}</span></div>
          </div>
        </section>

        <NewBadgesBanner onOpen={onOpenProfile} />

        <section className="daily-cards">
          <button className="daily-card" onClick={() => { haptic.tap(); onDaily(); }}>
            <span className="dc-top"><span className="flame">🔥</span><b>{daily?.streak.current ?? 0}</b></span>
            <span className="dc-title">Kunlik test</span>
            <span className="dc-sub">
              {daily?.today?.status === "submitted" ? `Bajarildi · ${daily.today.correct}/${daily.today.total}` : daily?.today?.status === "in_progress" ? "Davom ettirish" : "10 savol · 15 daqiqa"}
            </span>
          </button>
          <button className="daily-card nb" onClick={() => { haptic.tap(); onNotebook(); }}>
            <span className="dc-top"><span className="flame">📕</span><b>{daily?.notebook ?? 0}</b></span>
            <span className="dc-title">Xatolar daftari</span>
            <span className="dc-sub">{daily?.notebook ? "Takrorlash" : "Hozircha bo'sh"}</span>
          </button>
        </section>

        <button className="cards-banner" onClick={() => { haptic.tap(); onCards(); }}>
          <span className="cb-icon">📅</span>
          <span className="grow">
            <span className="cb-title">Sana kartochkalari</span>
            <span className="cb-sub">
              {daily?.cards ? (daily.cards.due ? `Bugun ${daily.cards.due} ta takrorlash` : daily.cards.fresh ? `${daily.cards.fresh} ta yangi voqea` : "Bugunga tayyor ✓") + ` · o'rganilgan ${daily.cards.learned}/${daily.cards.total}` : "Voqea → yil"}
            </span>
          </span>
          {!!daily?.cards?.due && <span className="cb-badge">{daily.cards.due}</span>}
          <IconChevronRight className="chev" size={18} />
        </button>

        {tasks.length > 0 && (
          <section className="section">
            <h2 className="section-h">Uyga vazifalar · {tasks.filter((t) => !t.done).length}</h2>
            <div className="group">
              {tasks.map((t) => (
                <button className="row with-icon" key={t.id} onClick={() => { haptic.tap(); onTask(t); }}>
                  <span className={`tile ${t.done ? "bg-green" : t.overdue ? "bg-red" : "bg-indigo"}`}>{t.done ? <IconCheck /> : <IconPencil />}</span>
                  <span className="grow">
                    <span style={{ display: "block" }}>{t.title}</span>
                    <span className="t-foot muted">
                      {t.done ? "Bajarildi ✓" : t.overdue ? "Muddati o'tgan" : `Muddat: ${t.dueDay.split("-").reverse().join(".")}`}
                      {t.kind === "topic" && !t.done ? ` · ${t.progress}/${t.target}` : ""}{t.note ? ` · ${t.note}` : ""}
                    </span>
                  </span>
                  <IconChevronRight className="chev" size={16} />
                </button>
              ))}
            </div>
            <p className="section-f">Bajarilish avtomatik: variantni yakunlang yoki mashq rejimida shu mavzudan savollar yeching.</p>
          </section>
        )}

        {exams && exams.length > 1 && (
          <section className="section">
            <h2 className="section-h">Variantlar · {exams.length}</h2>
            <div className="group choice-list" role="radiogroup">
              {exams.map((e) => (
                <button key={e.variantId} type="button" role="radio" aria-checked={e.variantId === variant} className="row" onClick={() => { haptic.select(); onSelectVariant(e.variantId); }}>
                  <span className="range">{e.variantId.toUpperCase()}</span>
                  <span className="grow">
                    <span style={{ display: "block" }}>{e.label}</span>
                    <span className="t-foot muted">
                      {e.inProgress ? "Davom etmoqda" : e.attempts ? `${e.attempts} urinish · eng yaxshi ${e.best}` : "Hali topshirilmagan"}
                    </span>
                  </span>
                  <span className="radio">{e.variantId === variant && <IconCheck size={14} strokeWidth={3} />}</span>
                </button>
              ))}
            </div>
          </section>
        )}

        {last && (
          <section className="section">
            <h2 className="section-h">Natijalarim</h2>
            <div className="chart-card">
              <div className="chart-head">
                <div>
                  <div className="t-foot muted">Oxirgi natija</div>
                  <div className="big">{last.scaledScore}<span className="t-sub muted"> / 75 · {last.level ?? "—"}</span></div>
                </div>
                {delta !== null && <span className={`delta ${delta >= 0 ? "up" : "down"}`}>{delta >= 0 ? "▲" : "▼"} {Math.abs(delta)}</span>}
              </div>
              <Chart items={hist} />
            </div>
            <div className="group" style={{ marginTop: 10 }}>
              {[...hist].reverse().slice(0, 5).map((h, i) => (
                <button className="row" key={h.attemptId} onClick={() => { haptic.tap(); onOpenResult(h.attemptId); }}>
                  <span className="range">{h.variantId.toUpperCase()}</span>
                  <span className="grow">{h.scaledScore} ball · {h.level ?? "—"}<span className="t-foot muted">{h.status === "expired" ? " · vaqt tugagan" : ""}</span></span>
                  <span className="t-foot muted">{fmtDate(h.submittedAt)}</span>
                  <IconChevronRight className="chev" size={16} />
                </button>
              ))}
            </div>
            <p className="section-f">Har bir natijani ochib, xatolaringizni ko&apos;rib chiqing.</p>
          </section>
        )}

        <section className="section">
          <div className="group">
            <button className="row with-icon" onClick={() => { haptic.tap(); onPractice(); }}>
              <span className="tile bg-green"><IconTarget /></span>
              <span className="grow">
                <span style={{ display: "block" }}>Mashq rejimi</span>
                <span className="t-foot muted">Vaqtsiz, mavzu bo&apos;yicha, javob darhol tekshiriladi</span>
              </span>
              <IconChevronRight className="chev" size={18} />
            </button>
          </div>
        </section>

        {rating?.group && (
          <section className="section">
            <h2 className="section-h">Reyting · {rating.group}</h2>
            <div className="group">
              {rating.rows.length ? rating.rows.map((r) => (
                <div className={`row${r.isMe ? " me" : ""}`} key={r.place}>
                  <span className={`place${r.place <= 3 ? ` p${r.place}` : ""}`}>{r.place}</span>
                  <span className="grow" style={{ fontWeight: r.isMe ? 600 : 400 }}>{r.name}</span>
                  <span className="value">{r.best} ball</span>
                </div>
              )) : (
                <div className="row with-icon">
                  <span className="tile bg-orange"><IconTrophy /></span>
                  <span className="grow t-sub muted">Guruhda hali hech kim imtihonni yakunlamagan. Birinchi bo&apos;ling!</span>
                </div>
              )}
              {rating.me && rating.me.place > rating.rows.length && (
                <div className="row me"><span className="place">{rating.me.place}</span><span className="grow" style={{ fontWeight: 600 }}>Siz</span><span className="value">{rating.me.best} ball</span></div>
              )}
              <div className="row">
                <span className="grow">Ismimni reytingda ko&apos;rsatish</span>
                <button type="button" role="switch" className="switch" aria-checked={me?.showInRating ?? false} aria-label="Ismimni reytingda ko'rsatish" onClick={() => { haptic.select(); onToggleRating(!me?.showInRating); }} />
              </div>
            </div>
            <p className="section-f">Eng yaxshi natija bo&apos;yicha, faqat guruhingiz ichida. Ism yoqilmagan bo&apos;lsa &quot;Ishtirokchi&quot; deb ko&apos;rinadi.</p>
          </section>
        )}

        <section className="section">
          <h2 className="section-h">Tuzilishi</h2>
          <div className="group">
            {STRUCTURE.map((s) => (
              <div className="row" key={s.range}>
                <span className="range">{s.range}</span>
                <div className="grow">
                  <div>{s.title}</div>
                  <div className="t-foot muted">{s.text}</div>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="section">
          <h2 className="section-h">Qoidalar</h2>
          <div className="group">
            {RULES.map(({ icon: Icon, color, text }) => (
              <div className="row with-icon" key={text}>
                <span className={`tile ${color}`}><Icon /></span>
                <div className="grow t-sub">{text}</div>
              </div>
            ))}
          </div>
          <p className="section-f">Agar imtihonni avval boshlagan bo&apos;lsangiz, qolgan joyidan davom etadi.</p>
        </section>

        <section className="section">
          <div className="group">
            <button className="row with-icon" onClick={onReplayIntro}>
              <span className="tile bg-teal"><IconDoc /></span>
              <span className="grow">Tanishtiruvni qayta ko&apos;rish</span>
            </button>
          </div>
        </section>
      </main>

      <div className="dock">
        <div>
          <button className="btn filled block" onClick={onStart} disabled={busy}>
            {busy ? <span className="spinner" style={{ width: 20, height: 20, borderTopColor: "#fff" }} /> : <><IconPencil size={20} /> {cur?.inProgress ? "Davom ettirish" : "Imtihonni boshlash"} · V{vnum(variant)}</>}
          </button>
          <span className="hint t-foot muted">Bosganingizdan so&apos;ng 90 daqiqalik vaqt boshlanadi</span>
        </div>
      </div>
    </>
  );
}
