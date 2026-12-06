"use client";
import { useEffect, useState, type ReactNode } from "react";
import { api, type FounderDto } from "@/lib/api-client";
import { haptic } from "@/lib/tg";
import { IconChevronLeft } from "./icons";

/**
 * Asoschi paneli (faqat admin): marketing, sotuv va mahsulot uchun asosiy metrikalar.
 * Admin akkauntlari hisobga kirmaydi. Faqat o'zbekcha (admin bo'limi).
 */
const PERIODS = [7, 30, 90] as const;
const pct = (a: number, b: number) => (b ? Math.round((a / b) * 100) : 0);
const fmtDay = (d: string) => `${d.slice(8, 10)}.${d.slice(5, 7)}`;

export function FounderView({ onBack }: { onBack: () => void }) {
  const [days, setDays] = useState<number>(30);
  const [d, setD] = useState<FounderDto | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    setError("");
    api.founder(days).then(setD).catch((e) => setError(e.message));
  }, [days]);

  const prevLabel = `oldingi ${days} kunga nisbatan`;
  return (
    <main className="screen wide enter founder">
      <button className="btn plain back-btn" style={{ marginLeft: -8 }} onClick={onBack}><IconChevronLeft size={20} />Profil</button>
      <h1 className="t-large">Asoschi paneli</h1>
      <p className="t-sub muted" style={{ margin: "4px 0 0" }}>Marketing, sotuv va mahsulot ko'rsatkichlari. Admin akkauntlari hisobga kirmaydi, kunlar Toshkent vaqti bilan.</p>

      <div className="segmented" style={{ marginTop: 16, maxWidth: 360 }} role="tablist" aria-label="Davr">
        {PERIODS.map((p) => (
          <button key={p} role="tab" aria-checked={days === p} onClick={() => { haptic.select(); setDays(p); }}>{p} kun</button>
        ))}
      </div>

      {error && <p className="err t-foot" style={{ marginTop: 12 }}>{error}</p>}
      {!d && !error && <div className="spinner" style={{ margin: "40px auto" }} />}
      {d && (
        <div style={{ opacity: d.period === days ? 1 : 0.5, transition: "opacity .2s" }}>
          <div className="kpi-grid">
            <Kpi label="Yangi foydalanuvchilar" value={d.kpi.newUsers.cur} prev={d.kpi.newUsers.prev} hint={prevLabel} />
            <Kpi label="Faol foydalanuvchilar" value={d.kpi.active.cur} prev={d.kpi.active.prev} hint={prevLabel} />
            <Kpi label="Yakunlangan imtihonlar" value={d.kpi.examsFinished.cur} prev={d.kpi.examsFinished.prev} hint={prevLabel} />
            <div className="kpi">
              <span className="kpi-l">7 kundan keyin qaytgan</span>
              <b className="kpi-v">{d.kpi.retention7.cohort ? `${pct(d.kpi.retention7.back, d.kpi.retention7.cohort)}%` : "—"}</b>
              <span className="kpi-h">{d.kpi.retention7.back} / {d.kpi.retention7.cohort} foydalanuvchi · barcha vaqt</span>
            </div>
          </div>
          <p className="section-f" style={{ marginTop: 10 }}>
            Bugun faol: <b>{d.totals.dau}</b> · 7 kunda: <b>{d.totals.wau}</b> · 30 kunda: <b>{d.totals.mau}</b> · Jami: <b>{d.totals.users}</b> (anketa to'ldirgan: {d.totals.registered})
          </p>

          <div className="cols">
            <div className="col">
              <Section title="Faol foydalanuvchilar, kunlik" hint="Har kuni nechta odam ilovani ochgan yoki biror narsa yechgan.">
                <div className="chart-card"><BarChart data={d.series.map((s) => ({ x: s.day, y: s.active }))} unit="faol" /></div>
              </Section>
              <Section title="Yangi foydalanuvchilar, kunlik" hint="Reklama yoki havola tarqatilgan kunlarni shu yerda ko'rasiz.">
                <div className="chart-card"><BarChart data={d.series.map((s) => ({ x: s.day, y: s.new }))} unit="yangi" /></div>
              </Section>

              <Section title={`Voronka · oxirgi ${d.period} kunda kelganlar`} hint="Eng katta tushish qayerda bo'lsa — keyingi ish o'sha yerda.">
                <div className="group fn">
                  {d.funnel.map((s, i) => {
                    const top = d.funnel[0].count;
                    const prev = i ? d.funnel[i - 1].count : top;
                    return (
                      <div className="row fn-row" key={s.key}>
                        <div className="fn-top">
                          <span className="grow">{s.label}</span>
                          <b className="num">{s.count}</b>
                          <span className="t-foot muted fn-p">{pct(s.count, top)}%</span>
                        </div>
                        <div className="bar"><i className="fill" style={{ width: `${pct(s.count, top)}%` }} /></div>
                        {(s.key === "profile" || s.key === "started" || s.key === "finished") && <span className="t-foot muted">oldingi qadamdan {pct(s.count, s.key === "started" ? d.funnel[1].count : prev)}%</span>}
                      </div>
                    );
                  })}
                </div>
              </Section>

              <Section title="Qaytib kelish" hint="Ro'yxatdan o'tgandan N kun o'tib yana kirganlar. Marketingga pul sarflashdan oldin shu raqam o'sishi kerak.">
                <div className="group">
                  {d.retention.map((r) => (
                    <Line key={r.day} label={`${r.day} kundan keyin`} value={r.cohort ? `${pct(r.back, r.cohort)}%` : "—"} sub={`${r.back} / ${r.cohort}`} pctv={pct(r.back, r.cohort)} />
                  ))}
                </div>
              </Section>

              <Section title={`Nima ishlatiladi · ${d.period} kun`} hint="Nechta odam ishlatgan (foiz — faol foydalanuvchilardan). Ishlatilmayotgan funksiya — soddalashtirish yoki ko'rinarliroq qilish belgisi.">
                <div className="group">
                  {d.features.map((f) => (
                    <Line key={f.key} label={f.label} value={`${f.users} odam`} sub={f.count != null ? `${f.count} marta` : ""} pctv={pct(f.users, d.kpi.active.cur)} />
                  ))}
                  <Line label="Odat: 7 kunda 3+ kunlik test" value={`${d.habit} odam`} sub="" pctv={pct(d.habit, d.totals.wau)} />
                </div>
              </Section>
            </div>

            <div className="col">
              <Section title="Natija: o'quvchilar o'syaptimi?" hint="Sotuvdagi eng kuchli dalil — qayta topshirganlarning ball o'sishi. Ball taxminiy.">
                <div className="mini-stats">
                  <div className="mini"><b>{d.outcomes.avgScore ?? "—"}</b><span>o'rtacha ball · {d.period} kun</span></div>
                  <div className="mini good"><b>{d.outcomes.avgDelta == null ? "—" : `${d.outcomes.avgDelta > 0 ? "+" : ""}${d.outcomes.avgDelta}`}</b><span>o'sish (1-chi → oxirgi)</span></div>
                  <div className="mini"><b>{d.outcomes.improved}/{d.outcomes.repeatUsers}</b><span>ball oshganlar</span></div>
                </div>
                {d.outcomes.levels.length > 0 && <Dist items={d.outcomes.levels.map((l) => ({ label: l.level === "—" ? "C dan past" : l.level, count: l.count }))} sort={["A+", "A", "B+", "B", "C+", "C", "C dan past"]} />}
              </Section>

              <Section title={`Sotuv: guruhlar va o'qituvchilar`} hint="Hozir bepul. Kelajakda to'lov maktab/o'qituvchi (B2B) yoki ota-ona orqali — shu raqamlar o'sha yo'lning signali.">
                <div className="mini-stats">
                  <div className="mini"><b>{d.b2b.groups}</b><span>faol guruh</span></div>
                  <div className="mini"><b>{d.b2b.withTeacher}</b><span>o'qituvchili</span></div>
                  <div className="mini"><b>{d.b2b.members}</b><span>guruhdagi o'quvchi</span></div>
                </div>
                <div className="mini-stats">
                  <div className="mini"><b>{d.b2b.parents}</b><span>ota-ona ulangan</span></div>
                  <div className="mini"><b>+{d.b2b.parentsNew}</b><span>yangi · {d.period} kun</span></div>
                  <div className="mini"><b>{d.b2b.assignments}</b><span>uyga vazifa · {d.period} kun</span></div>
                </div>
                {d.b2b.top.length > 0 && (
                  <div className="group" style={{ marginTop: 12 }}>
                    {d.b2b.top.map((g) => (
                      <div className="row" key={g.code}>
                        <span className="grow">{g.note || g.code}{g.teacher ? " · 👩‍🏫" : ""}</span>
                        <span className="t-foot muted">{g.active} faol / {g.members} a'zo</span>
                      </div>
                    ))}
                  </div>
                )}
              </Section>

              <Section title={`Fikrlar · ${d.period} kun`} hint="Imtihondan keyingi baho (1–5) va izohlar.">
                <div className="mini-stats">
                  <div className="mini"><b>{d.feedback.avg ?? "—"}</b><span>o'rtacha baho</span></div>
                  <div className="mini"><b>{d.feedback.count}</b><span>fikr</span></div>
                  <div className="mini"><b>{d.quality.openReports}</b><span>ochiq xato xabari</span></div>
                </div>
                {d.feedback.comments.length > 0 && (
                  <div className="group" style={{ marginTop: 12 }}>
                    {d.feedback.comments.map((c, i) => (
                      <div className="row" key={i} style={{ alignItems: "flex-start" }}>
                        <span className="num" style={{ minWidth: 28 }}>{"★".repeat(c.rating)}</span>
                        <span className="grow" style={{ whiteSpace: "pre-wrap" }}>{c.comment}<span className="t-foot muted" style={{ display: "block" }}>{fmtDay(c.at)}</span></span>
                      </div>
                    ))}
                  </div>
                )}
              </Section>

              <Section title="Kontent sifati" hint="Tekshirilmagan savollar — mualliflar/o'qituvchi tekshiruvi kerak.">
                <div className="group">
                  <Line label="Tekshirilgan savollar" value={`${d.quality.verified} / ${d.quality.questions}`} sub="" pctv={pct(d.quality.verified, d.quality.questions)} />
                  <Line label="Shubhali (flags), tekshirilmagan" value={String(d.quality.flagged)} sub="" />
                  <Line label="Server xatolari · 7 kun" value={String(d.quality.errors7d)} sub="" />
                </div>
              </Section>

              <Section title="Auditoriya (anketa to'ldirganlar)" hint="Kimlar uchun reklama qilish va qaysi viloyatda kuchliroq ekanimiz.">
                <h3 className="t-foot muted aud-h">Sinf</h3>
                <Dist items={d.audience.grade} />
                <h3 className="t-foot muted aud-h">Viloyat</h3>
                <Dist items={d.audience.region} limit={8} />
                <h3 className="t-foot muted aud-h">Maqsad daraja</h3>
                <Dist items={d.audience.target.map((x) => ({ ...x, label: x.key === "—" ? "Tanlanmagan" : x.label }))} sort={["A+", "A", "B+", "B", "C+", "C", "Tanlanmagan"]} />
                <h3 className="t-foot muted aud-h">Til</h3>
                <Dist items={d.audience.language} />
              </Section>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}

function Section({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <section className="section">
      <h2 className="section-h">{title}</h2>
      {children}
      {hint && <p className="section-f">{hint}</p>}
    </section>
  );
}

function Kpi({ label, value, prev, hint }: { label: string; value: number; prev: number; hint: string }) {
  const diff = value - prev;
  return (
    <div className="kpi">
      <span className="kpi-l">{label}</span>
      <b className="kpi-v">{value}</b>
      <span className="kpi-h">
        {diff === 0 ? "o'zgarishsiz" : <span className={`delta ${diff > 0 ? "up" : "down"}`} style={{ fontSize: 12 }}>{diff > 0 ? "▲" : "▼"} {Math.abs(diff)}{prev ? ` (${diff > 0 ? "+" : "−"}${Math.abs(pct(diff, prev))}%)` : ""}</span>}
        {" "}{hint}
      </span>
    </div>
  );
}

function Line({ label, value, sub, pctv }: { label: string; value: string; sub: string; pctv?: number }) {
  return (
    <div className="row fn-row">
      <div className="fn-top">
        <span className="grow">{label}</span>
        <b className="num">{value}</b>
        {sub && <span className="t-foot muted fn-p">{sub}</span>}
      </div>
      {pctv !== undefined && <div className="bar"><i className="fill" style={{ width: `${Math.min(100, pctv)}%` }} /></div>}
    </div>
  );
}

function Dist({ items, limit, sort }: { items: Array<{ label: string; count: number; key?: string }>; limit?: number; sort?: string[] }) {
  if (!items.length) return <p className="t-foot muted">Ma'lumot yo'q</p>;
  let list = [...items];
  if (sort) list.sort((a, b) => sort.indexOf(a.label) - sort.indexOf(b.label));
  const total = list.reduce((t, x) => t + x.count, 0);
  const rest = limit && list.length > limit ? list.slice(limit).reduce((t, x) => t + x.count, 0) : 0;
  if (limit) list = list.slice(0, limit);
  if (rest) list.push({ label: "Boshqalar", count: rest });
  return (
    <div className="group">
      {list.map((x) => <Line key={x.label} label={x.label} value={String(x.count)} sub={`${pct(x.count, total)}%`} pctv={pct(x.count, total)} />)}
    </div>
  );
}

/** Kunlik ustunli grafik: bitta qator, sichqoncha/barmoq bilan qiymat ko'rinadi. */
function BarChart({ data, unit }: { data: Array<{ x: string; y: number }>; unit: string }) {
  const [hover, setHover] = useState<number | null>(null);
  const W = 600, H = 150, PAD_T = 8, PAD_B = 18;
  const max = Math.max(1, ...data.map((p) => p.y));
  const step = W / Math.max(1, data.length);
  const bw = Math.max(2, Math.min(18, step - 2));
  const total = data.reduce((t, p) => t + p.y, 0);
  const h = hover != null ? data[hover] : null;
  const ticks = data.length <= 7 ? data.map((_, i) => i) : [0, Math.floor((data.length - 1) / 2), data.length - 1];
  return (
    <div className="bc">
      <div className="bc-head t-foot muted">
        {h ? <><b className="num" style={{ color: "var(--label)" }}>{h.y}</b> {unit} · {fmtDay(h.x)}</> : <>Jami: <b className="num" style={{ color: "var(--label)" }}>{total}</b> · eng ko'p: {max === 1 && total === 0 ? 0 : max}</>}
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label={`${unit}: ${data.map((p) => `${fmtDay(p.x)} ${p.y}`).join(", ")}`} onMouseLeave={() => setHover(null)}>
        <line x1="0" x2={W} y1={H - PAD_B} y2={H - PAD_B} stroke="var(--sep)" strokeWidth="1" />
        {data.map((p, i) => {
          const bh = p.y ? Math.max(3, ((H - PAD_T - PAD_B) * p.y) / max) : 0;
          const x = i * step + (step - bw) / 2;
          return (
            <g key={p.x} onMouseEnter={() => setHover(i)} onTouchStart={() => setHover(i)}>
              <rect x={i * step} y={0} width={step} height={H - PAD_B} fill="transparent" />
              {bh > 0 && <rect x={x} y={H - PAD_B - bh} width={bw} height={bh} rx={Math.min(4, bw / 2)} fill="var(--tint)" opacity={hover == null || hover === i ? 1 : 0.45} />}
            </g>
          );
        })}
        {ticks.map((i) => (
          <text key={i} x={i * step + step / 2} y={H - 4} textAnchor={i === 0 ? "start" : i === data.length - 1 ? "end" : "middle"} fontSize="11" fill="var(--label-3)">{fmtDay(data[i].x)}</text>
        ))}
      </svg>
    </div>
  );
}
