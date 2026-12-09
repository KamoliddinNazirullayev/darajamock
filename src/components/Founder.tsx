"use client";
import { useEffect, useState, type ReactNode } from "react";
import { api, type FounderDto } from "@/lib/api-client";
import { haptic } from "@/lib/tg";
import { T } from "@/lib/i18n";
import { cleanSourceName, SOURCE_PREFIX } from "@/lib/source";
import { IconChevronLeft } from "./icons";

/**
 * Asoschi paneli (faqat admin): marketing, sotuv va mahsulot uchun asosiy metrikalar.
 * Admin akkauntlari hisobga kirmaydi. Tuzilishi: davr → 4 ta asosiy raqam → "Diqqat" (nima qilish kerak) →
 * bo'limlar (Umumiy: voronka va qaytish; O'sish: grafiklar; Mahsulot: funksiyalar, natija, fikrlar, sifat; Auditoriya: kimlar, guruhlar).
 */
const PERIODS = [7, 30, 90] as const;
const TABS = [
  { id: "overview", label: "Umumiy|overview" }, { id: "growth", label: "O'sish" }, { id: "product", label: "Mahsulot" }, { id: "audience", label: "Auditoriya" },
] as const;
type Tab = (typeof TABS)[number]["id"];
const pct = (a: number, b: number) => (b ? Math.round((a / b) * 100) : 0);
const fmtDay = (d: string) => `${d.slice(8, 10)}.${d.slice(5, 7)}`;

/** Avtomatik xulosalar: eng katta tushish, tekshirilmagan savollar, xato xabarlari, past baho. */
function insights(d: FounderDto): Array<{ tone: "red" | "orange" | "green"; text: string }> {
  const out: Array<{ tone: "red" | "orange" | "green"; text: string }> = [];
  const f = Object.fromEntries(d.funnel.map((s) => [s.key, s]));
  const steps = [["opened", "profile"], ["profile", "started"], ["started", "finished"]] as const;
  const conv = steps.filter(([a]) => f[a]?.count).map(([a, b]) => ({ a: f[a], b: f[b], p: pct(f[b]?.count ?? 0, f[a].count) }));
  const worst = conv.sort((x, y) => x.p - y.p)[0];
  if (worst && worst.p < 80)
    out.push({ tone: worst.p < 50 ? "red" : "orange", text: T("Eng katta tushish: «{a}» → «{b}» — faqat {p}% o'tadi", { a: T(worst.a.label), b: T(worst.b.label), p: worst.p }) });
  if (d.quality.flagged) out.push({ tone: "orange", text: T("{n} ta shubhali savol hali tekshirilmagan", { n: d.quality.flagged }) });
  if (d.quality.openReports) out.push({ tone: "orange", text: T("{n} ta ochiq xato xabari — Kontent panelida ko'ring", { n: d.quality.openReports }) });
  if (d.quality.errors7d) out.push({ tone: "red", text: T("{n} ta server xatosi (7 kun)", { n: d.quality.errors7d }) });
  if (d.feedback.avg != null && d.feedback.avg <= 3) out.push({ tone: "red", text: T("Imtihondan keyingi o'rtacha baho past: {n}", { n: d.feedback.avg }) });
  if (!out.length) out.push({ tone: "green", text: T("Hammasi joyida — jiddiy muammo yo'q") });
  return out;
}

export function FounderView({ onBack }: { onBack: () => void }) {
  const [days, setDays] = useState<number>(30);
  const [tab, setTab] = useState<Tab>("overview");
  const [d, setD] = useState<FounderDto | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    setError("");
    api.founder(days).then(setD).catch((e) => setError(e.message));
  }, [days]);

  return (
    <main className="screen wide enter founder">
      <button className="btn plain back-btn" style={{ marginLeft: -8 }} onClick={onBack}><IconChevronLeft size={20} />{T("Profil")}</button>
      <div className="fd-head">
        <h1 className="t-large">{T("Asoschi paneli")}</h1>
        <div className="segmented fd-period" role="radiogroup" aria-label={T("Davr")}>
          {PERIODS.map((p) => (
            <button key={p} role="radio" aria-checked={days === p} onClick={() => { haptic.select(); setDays(p); }}>{T("{n} kun", { n: p })}</button>
          ))}
        </div>
      </div>

      {error && <p className="err t-foot" style={{ marginTop: 12 }}>{T(error)}</p>}
      {!d && !error && <div className="spinner" style={{ margin: "40px auto" }} />}
      {d && (
        <div style={{ opacity: d.period === days ? 1 : 0.5, transition: "opacity .2s" }}>
          <div className="kpi-grid">
            <Kpi label="Yangi foydalanuvchilar" value={d.kpi.newUsers.cur} prev={d.kpi.newUsers.prev} />
            <Kpi label="Faol foydalanuvchilar" value={d.kpi.active.cur} prev={d.kpi.active.prev} />
            <Kpi label="Yakunlangan imtihonlar" value={d.kpi.examsFinished.cur} prev={d.kpi.examsFinished.prev} />
            <div className="kpi">
              <span className="kpi-l">{T("7 kundan keyin qaytgan")}</span>
              <b className="kpi-v">{d.kpi.retention7.cohort ? `${pct(d.kpi.retention7.back, d.kpi.retention7.cohort)}%` : "—"}</b>
              <span className="kpi-h">{d.kpi.retention7.cohort ? T("{a} / {b} foydalanuvchi", { a: d.kpi.retention7.back, b: d.kpi.retention7.cohort }) : T("Hali ma'lumot yo'q")}</span>
            </div>
          </div>
          <p className="section-f" style={{ marginTop: 10 }}>
            {T("Bugun faol: {a} · 7 kunda: {b} · Jami: {c} (anketa: {d})", { a: d.totals.dau, b: d.totals.wau, c: d.totals.users, d: d.totals.registered })}
          </p>

          <div className="segmented fd-tabs" role="tablist" aria-label={T("Bo'lim")}>
            {TABS.map((t) => (
              <button key={t.id} role="tab" aria-selected={tab === t.id} aria-checked={tab === t.id} onClick={() => { haptic.select(); setTab(t.id); }}>{T(t.label)}</button>
            ))}
          </div>

          {tab === "overview" && (
            <div className="cols">
              <div className="col">
                <Section title={T("Voronka · oxirgi {n} kunda kelganlar", { n: d.period })} hint={T("Eng katta tushish qayerda bo'lsa — keyingi ish o'sha yerda.")}>
                  <div className="group fn">
                    {d.funnel.map((s) => {
                      const top = d.funnel[0].count;
                      return (
                        <div className="row fn-row" key={s.key}>
                          <div className="fn-top">
                            <span className="grow">{T(s.label)}</span>
                            <b className="num">{s.count}</b>
                            <span className="t-foot muted fn-p">{pct(s.count, top)}%</span>
                          </div>
                          <div className="bar"><i className="fill" style={{ width: `${pct(s.count, top)}%` }} /></div>
                        </div>
                      );
                    })}
                  </div>
                </Section>
              </div>
              <div className="col">
                <Section title={T("Diqqat")}>
                  <div className="group">
                    {insights(d).map((x, i) => (
                      <div className="row fd-alert" key={i}><i className={`dot ${x.tone}`} /><span className="grow">{x.text}</span></div>
                    ))}
                  </div>
                </Section>
                <Section title={T("Qaytib kelish")} hint={T("Ro'yxatdan o'tgandan N kun o'tib yana kirganlar. Reklamaga pul sarflashdan oldin shu raqam o'sishi kerak.")}>
                  <div className="mini-stats">
                    {d.retention.map((r) => (
                      <div className="mini" key={r.day}><b>{r.cohort ? `${pct(r.back, r.cohort)}%` : "—"}</b><span>{T("{n} kundan keyin", { n: r.day })} · {r.back}/{r.cohort}</span></div>
                    ))}
                  </div>
                </Section>
              </div>
            </div>
          )}

          {tab === "growth" && (
            <>
            <Sources d={d} />
            <div className="cols">
              <div className="col">
                <Section title={T("Faol foydalanuvchilar, kunlik")}>
                  <div className="chart-card"><BarChart data={d.series.map((s) => ({ x: s.day, y: s.active }))} unit={T("faol")} /></div>
                </Section>
              </div>
              <div className="col">
                <Section title={T("Yangi foydalanuvchilar, kunlik")} hint={T("Reklama yoki havola tarqatilgan kunlarni shu yerda ko'rasiz.")}>
                  <div className="chart-card"><BarChart data={d.series.map((s) => ({ x: s.day, y: s.new }))} unit={T("yangi")} /></div>
                </Section>
              </div>
            </div>
            </>
          )}

          {tab === "product" && (
            <div className="cols">
              <div className="col">
                <Section title={T("Nima ishlatiladi · {n} kun", { n: d.period })} hint={T("Foiz — faol foydalanuvchilardan. Ishlatilmayotgan funksiyani soddalashtirish yoki ko'rinarliroq qilish kerak.")}>
                  <div className="group">
                    {[...d.features].sort((a, b) => b.users - a.users).map((f) => (
                      <Line key={f.key} label={T(f.label)} value={T("{n} odam", { n: f.users })} sub={`${pct(f.users, d.kpi.active.cur)}%`} pctv={pct(f.users, d.kpi.active.cur)} />
                    ))}
                    <Line label={T("Odat: 7 kunda 3+ kunlik test")} value={T("{n} odam", { n: d.habit })} sub="" pctv={pct(d.habit, d.totals.wau)} />
                  </div>
                </Section>
              </div>
              <div className="col">
                <Section title={T("Natija: o'quvchilar o'syaptimi?")} hint={T("Sotuvdagi eng kuchli dalil — qayta topshirganlarning ball o'sishi. Ball taxminiy.")}>
                  <div className="mini-stats">
                    <div className="mini"><b>{d.outcomes.avgScore ?? "—"}</b><span>{T("o'rtacha ball")}</span></div>
                    <div className="mini good"><b>{d.outcomes.avgDelta == null ? "—" : `${d.outcomes.avgDelta > 0 ? "+" : ""}${d.outcomes.avgDelta}`}</b><span>{T("o'sish (1-chi → oxirgi)")}</span></div>
                    <div className="mini"><b>{d.outcomes.improved}/{d.outcomes.repeatUsers}</b><span>{T("ball oshganlar")}</span></div>
                  </div>
                </Section>
                <Section title={T("Fikrlar va sifat")}>
                  <div className="mini-stats">
                    <div className="mini"><b>{d.feedback.avg ?? "—"}</b><span>{T("o'rtacha baho")} · {T("{n} fikr", { n: d.feedback.count })}</span></div>
                    <div className="mini"><b>{d.quality.verified}/{d.quality.questions}</b><span>{T("tekshirilgan savol")}</span></div>
                    <div className="mini"><b>{d.quality.openReports}</b><span>{T("ochiq xato xabari")}</span></div>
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
              </div>
            </div>
          )}

          {tab === "audience" && (
            <div className="cols">
              <div className="col">
                <CustdevCard />
                <Section title={T("Viloyat")}><Dist items={d.audience.region} limit={8} /></Section>
                <Section title={T("Sinf")}><Dist items={d.audience.grade} /></Section>
              </div>
              <div className="col">
                <Section title={T("Maqsad daraja")}>
                  <Dist items={d.audience.target.map((x) => ({ ...x, label: x.key === "—" ? "Tanlanmagan" : x.label }))} sort={["A+", "A", "B+", "B", "C+", "C", "Tanlanmagan"]} />
                </Section>
                <Section title={T("Til")}><Dist items={d.audience.language} /></Section>
                <Section title={T("Guruhlar va ota-onalar")} hint={T("Kelajakda to'lov maktab/o'qituvchi yoki ota-ona orqali bo'lishi mumkin — shu raqamlar o'sha yo'lning signali.")}>
                  <div className="mini-stats">
                    <div className="mini"><b>{d.b2b.groups}</b><span>{T("faol guruh")} · {T("{n} o'qituvchili", { n: d.b2b.withTeacher })}</span></div>
                    <div className="mini"><b>{d.b2b.members}</b><span>{T("guruhdagi o'quvchi")}</span></div>
                    <div className="mini"><b>{d.b2b.parents}</b><span>{T("ota-ona ulangan")}</span></div>
                  </div>
                  {d.b2b.top.length > 0 && (
                    <div className="group" style={{ marginTop: 12 }}>
                      {d.b2b.top.map((g) => (
                        <div className="row" key={g.code}>
                          <span className="grow">{g.note || g.code}{g.teacher ? " · 👩‍🏫" : ""}</span>
                          <span className="t-foot muted">{T("{a} faol / {b} a'zo", { a: g.active, b: g.members })}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </Section>
              </div>
            </div>
          )}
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

function Kpi({ label, value, prev }: { label: string; value: number; prev: number }) {
  const diff = value - prev;
  return (
    <div className="kpi">
      <span className="kpi-l">{T(label)}</span>
      <b className="kpi-v">{value}</b>
      <span className="kpi-h">
        {diff === 0 ? T("o'zgarishsiz") : <span className={`delta ${diff > 0 ? "up" : "down"}`} style={{ fontSize: 12 }}>{diff > 0 ? "▲" : "▼"} {Math.abs(diff)}{prev ? ` (${diff > 0 ? "+" : "−"}${Math.abs(pct(diff, prev))}%)` : ""}</span>}
        {" "}{T("oldingi davrga nisbatan")}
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
  if (!items.length) return <p className="t-foot muted">{T("Ma'lumot yo'q")}</p>;
  let list = [...items];
  if (sort) list.sort((a, b) => sort.indexOf(a.label) - sort.indexOf(b.label));
  const total = list.reduce((t, x) => t + x.count, 0);
  const rest = limit && list.length > limit ? list.slice(limit).reduce((t, x) => t + x.count, 0) : 0;
  if (limit) list = list.slice(0, limit);
  if (rest) list.push({ label: "Boshqalar", count: rest });
  return (
    <div className="group">
      {list.map((x) => <Line key={x.label} label={T(x.label)} value={String(x.count)} sub={`${pct(x.count, total)}%`} pctv={pct(x.count, total)} />)}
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
        {h ? <><b className="num" style={{ color: "var(--label)" }}>{h.y}</b> {unit} · {fmtDay(h.x)}</> : <>{T("Jami")}: <b className="num" style={{ color: "var(--label)" }}>{total}</b> · {T("eng ko'p")}: {max === 1 && total === 0 ? 0 : max}</>}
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

const srcLabel = (k: string) => (k === "" ? T("Noma'lum (to'g'ridan-to'g'ri)") : k === "guruh" ? T("Guruh havolasi") : k);

/** Manbalar: davrda kelganlar birinchi manbasi bo'yicha + havola yaratish. */
function Sources({ d }: { d: FounderDto }) {
  const [name, setName] = useState("");
  const [copied, setCopied] = useState(false);
  const clean = cleanSourceName(name);
  const link = clean && d.bot ? `https://t.me/${d.bot}?start=${SOURCE_PREFIX}${clean}` : null;
  const total = d.sources.reduce((t, x) => t + x.came, 0);
  const copy = async () => {
    if (!link) return;
    try { await navigator.clipboard.writeText(link); haptic.success(); setCopied(true); setTimeout(() => setCopied(false), 1500); } catch { haptic.warn(); }
  };
  return (
    <div className="cols">
      <div className="col">
        <Section title={T("Manbalar · oxirgi {n} kunda kelganlar", { n: d.period })} hint={T("Har bir foydalanuvchining birinchi kelgan joyi. Qaysi manbadan kelganlar imtihongacha yetib boryapti — pulni o'sha yerga sarflang.")}>
          {d.sources.length === 0 ? <p className="t-foot muted">{T("Ma'lumot yo'q")}</p> : (
            <div className="group">
              {d.sources.map((x) => (
                <div className="row fn-row" key={x.key}>
                  <div className="fn-top">
                    <span className="grow"><b>{srcLabel(x.key)}</b></span>
                    <b className="num">{x.came}</b>
                    <span className="t-foot muted fn-p">{pct(x.came, total)}%</span>
                  </div>
                  <div className="bar"><i className="fill" style={{ width: `${pct(x.came, total)}%` }} /></div>
                  <span className="t-foot muted">{T("anketa {a}% · imtihon {b}% · qaytdi {c}%", { a: pct(x.profile, x.came), b: pct(x.finished, x.came), c: pct(x.returned, x.came) })}</span>
                </div>
              ))}
            </div>
          )}
        </Section>
      </div>
      <div className="col">
        <Section title={T("Havola yaratish")} hint={T("Har bir joy uchun alohida nom bering: kanal, instagram, maktab12, reklama1. Havola botni ochadi, manba avtomatik yoziladi.")}>
          <div className="group">
            <div className="row" style={{ display: "grid", gap: 10 }}>
              <input className="field solid" value={name} onChange={(e) => setName(e.target.value)} placeholder={T("Manba nomi, masalan: kanal")} maxLength={40} autoCapitalize="off" autoCorrect="off" spellCheck={false} />
              {!d.bot ? <span className="t-foot muted">{T("Bot nomi aniqlanmadi")}</span> : link ? (
                <>
                  <code className="src-link">{link}</code>
                  <button className="btn filled" onClick={copy}>{copied ? T("Nusxalandi ✓") : T("Nusxa olish")}</button>
                </>
              ) : <span className="t-foot muted">{T("Lotin harflari, raqam, _ yoki -")}</span>}
            </div>
          </div>
        </Section>
      </div>
    </div>
  );
}

/** CustDev: segmentlangan mijozlar bazasi + suhbat savollari Excel'i botga yuboriladi. */
function CustdevCard() {
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const send = async () => {
    haptic.tap(); setBusy(true); setMsg("");
    try {
      const r = await api.custdev();
      haptic.success();
      setMsg(T("Botga yuborildi: {n} kishi", { n: r.total }));
    } catch (e) { setMsg(e instanceof Error ? T(e.message) : T("Xatolik")); haptic.warn(); }
    finally { setBusy(false); }
  };
  return (
    <Section title={T("CustDev ro'yxati")} hint={T("Foydalanuvchilar 4 segmentga ajratiladi (faol, bir marta sinagan, faqat start, ustozlar), suhbat savollari va jurnal bilan bitta Excel faylda.")}>
      <button className="btn filled block" disabled={busy} onClick={send}>{busy ? T("Tayyorlanmoqda…") : T("Excel'ni botga yuborish")}</button>
      {msg && <p className="t-foot muted" style={{ marginTop: 8 }}>{msg}</p>}
    </Section>
  );
}
