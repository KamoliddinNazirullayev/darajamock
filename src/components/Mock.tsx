"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { api, type AdminMockDto, type AdminMockResultsDto, type MockCardDto, type MockRatingDto, type MockResultBrief, type MockResultDto, type MockSubmitDto } from "@/lib/api-client";
import { fmtPrice, normalizeMockKey, type MockPhase } from "@/lib/mock";
import { haptic } from "@/lib/tg";
import { useLang } from "@/lib/lang";
import { T } from "@/lib/i18n";
import { openTg } from "./Brand";
import { IconCheck, IconChevronLeft, IconChevronRight, IconClock, IconDoc, IconLink, IconLock, IconTimer, IconTrophy } from "./icons";
import { Avatar } from "./Account";
import { Sheet, Toast } from "./Sheet";
import { LegalLine } from "./LegalLine";
import { MOCK_PRICE } from "@/lib/legal";
import { EmptyState } from "./Empty";

/**
 * Haftalik Rasch Mock: bosh sahifa kartasi (ro'yxat → kalit → boshlash), yakundan keyingi ekran va admin sahifasi.
 * Vaqtlar Toshkent bo'yicha ko'rsatiladi; haqiqiy chegaralar serverda.
 */

const TZ_MS = 5 * 3600_000; // Asia/Tashkent, yozgi vaqt yo'q
const MONTHS = {
  uz: ["yanvar", "fevral", "mart", "aprel", "may", "iyun", "iyul", "avgust", "sentabr", "oktabr", "noyabr", "dekabr"],
  ru: ["января", "февраля", "марта", "апреля", "мая", "июня", "июля", "августа", "сентября", "октября", "ноября", "декабря"],
};
const DAYS = {
  uz: ["yakshanba", "dushanba", "seshanba", "chorshanba", "payshanba", "juma", "shanba"],
  ru: ["воскресенье", "понедельник", "вторник", "среда", "четверг", "пятница", "суббота"],
};
const two = (n: number) => String(n).padStart(2, "0");
/** "14-dekabr, shanba" / "14 декабря, суббота" */
export function tashDay(iso: string, lang: string) {
  const d = new Date(new Date(iso).getTime() + TZ_MS);
  const l = lang === "ru" ? "ru" : "uz";
  const day = d.getUTCDate(), mon = MONTHS[l][d.getUTCMonth()], wd = DAYS[l][d.getUTCDay()];
  return l === "ru" ? `${day} ${mon}, ${wd}` : `${day}-${mon}, ${wd}`;
}
export const tashTime = (iso: string) => {
  const d = new Date(new Date(iso).getTime() + TZ_MS);
  return `${two(d.getUTCHours())}:${two(d.getUTCMinutes())}`;
};
/** Qolgan vaqt: "2 kun 3 soat", "1 soat 20 daqiqa", "12 daqiqa" */
function left(ms: number) {
  const m = Math.max(0, Math.ceil(ms / 60000));
  const d = Math.floor(m / 1440), h = Math.floor((m % 1440) / 60), mm = m % 60;
  if (d) return T("{d} kun {h} soat", { d, h });
  if (h) return T("{h} soat {m} daqiqa", { h, m: mm });
  return T("{m} daqiqa", { m: mm });
}

/** Server vaqtiga moslangan "hozir" (har 20 s yangilanadi). */
function useNow(serverNow: string | undefined) {
  const offset = useMemo(() => (serverNow ? new Date(serverNow).getTime() - Date.now() : 0), [serverNow]);
  const [now, setNow] = useState(() => Date.now() + offset);
  useEffect(() => {
    setNow(Date.now() + offset);
    const t = setInterval(() => setNow(Date.now() + offset), 20_000);
    return () => clearInterval(t);
  }, [offset]);
  return now;
}

function phaseAt(m: MockCardDto, now: number): MockPhase {
  if (now >= +new Date(m.endsAt)) return "ended";
  if (now >= +new Date(m.startsAt)) return "live";
  if (now >= +new Date(m.regClosesAt)) return "closed";
  return "open";
}

export function MockCard({ onStart, onResult }: { onStart: (mockId: number) => void; onResult: (mockId: number) => void }) {
  const lang = useLang();
  const [m, setM] = useState<MockCardDto | null>(null);
  const [sheet, setSheet] = useState<"" | "register" | "key">("");
  useEffect(() => { api.mock().then((r) => setM(r.mock)).catch(() => {}); }, []);
  const now = useNow(m?.serverNow);
  if (!m) return null;

  const phase = phaseAt(m, now);
  const done = m.attempt && m.attempt.status !== "in_progress";
  const when = `${tashDay(m.startsAt, lang)} · ${tashTime(m.startsAt)}`;

  let status: React.ReactNode = null;
  let actions: React.ReactNode = null;
  const keyBtn = <button className="btn mock-ghost" onClick={() => { haptic.tap(); setSheet("key"); }}>{T("Kalitim bor")}</button>;

  if (m.result) {
    status = <p className="mock-status live"><IconTrophy size={16} /> {T("Natijalar e'lon qilindi")}</p>;
    actions = (
      <>
        <div className="mock-score">
          <b>{m.result.score}</b><span>{T("/ 75 ball")}</span>
          {m.result.level && <span className="mock-lvl">{m.result.level}</span>}
          {m.result.rank && <span className="mock-rank">{T("{r}-o'rin · {n} ishtirokchi", { r: m.result.rank, n: m.result.participants })}</span>}
        </div>
        <button className="hero-btn" onClick={() => { haptic.tap(); onResult(m.id); }}>{T("Natija va reyting")}</button>
      </>
    );
  } else if (done || (phase === "ended" && m.registered)) {
    status = <p className="mock-status"><IconCheck size={16} /> {done ? T("Javoblaringiz qabul qilindi") : T("Mock yakunlandi")}</p>;
    actions = <p className="mock-note">{T("Natijalar tekshirilgach e'lon qilinadi — bot orqali xabar keladi.")}</p>;
  } else if (m.registered) {
    if (phase === "live") {
      status = <p className="mock-status live"><IconTimer size={16} /> {T("Test ketmoqda · tugashiga {t}", { t: left(+new Date(m.endsAt) - now) })}</p>;
      actions = <button className="hero-btn" onClick={() => { haptic.tap("medium"); onStart(m.id); }}>{m.attempt ? T("Davom ettirish") : T("Testni boshlash")}</button>;
    } else {
      status = <p className="mock-status"><IconCheck size={16} /> {T("Siz ro'yxatdasiz")}</p>;
      actions = <p className="mock-note">{T("Boshlanishiga {t}. Shu vaqtda bu yerda «Testni boshlash» tugmasi chiqadi.", { t: left(+new Date(m.startsAt) - now) })}</p>;
    }
  } else if (phase === "open") {
    status = <p className="mock-status"><IconClock size={16} /> {T("Ro'yxat yopilishiga {t}", { t: left(+new Date(m.regClosesAt) - now) })}</p>;
    actions = (
      <div className="mock-actions">
        <button className="hero-btn" onClick={() => { haptic.tap(); setSheet("register"); }}>{T("Ro'yxatdan o'tish")}</button>
        {keyBtn}
      </div>
    );
  } else if (phase === "ended") {
    return null;
  } else {
    status = <p className="mock-status"><IconLock size={16} /> {phase === "live" ? T("Test ketmoqda") : T("Ro'yxatdan o'tish yopildi")}</p>;
    actions = <div className="mock-actions"><p className="mock-note" style={{ margin: 0 }}>{T("To'lov qilgan bo'lsangiz, kalitni kiriting.")}</p>{keyBtn}</div>;
  }

  return (
    <section className="mock-card">
      <div className="mock-top">
        <span className="eyebrow">{T("Haftalik Rasch Mock")}</span>
        <span className="mock-price">{T("{p} so'm", { p: fmtPrice(m.price) })}</span>
      </div>
      <h2 className="mock-when">{when}</h2>
      <p className="mock-sub">{T("{min} daqiqa · haqiqiy imtihon sharoiti · Rasch bo'yicha baholanadi", { min: m.durationMin })}</p>
      {status}
      {actions}
      {!m.result && m.lastResult && <LastResult r={m.lastResult} onOpen={onResult} />}
      {sheet && <RegisterSheet m={m} keyOnly={sheet === "key"} onClose={() => setSheet("")} onDone={(x) => { setM(x); setSheet(""); }} />}
    </section>
  );
}

function LastResult({ r, onOpen }: { r: MockResultBrief; onOpen: (id: number) => void }) {
  const lang = useLang();
  return (
    <button className="mock-last" onClick={() => { haptic.tap(); onOpen(r.mockId); }}>
      <span className="grow">
        <span className="t-foot" style={{ display: "block", opacity: 0.75 }}>{T("Oldingi mock · {d}", { d: tashDay(r.startsAt, lang).split(",")[0] })}</span>
        <b>{T("{s} ball", { s: r.score })}{r.level ? ` · ${r.level}` : ""}{r.rank ? ` · ${T("{r}-o'rin", { r: r.rank })}` : ""}</b>
      </span>
      <IconChevronRight size={18} />
    </button>
  );
}

function RegisterSheet({ m, keyOnly, onClose, onDone }: { m: MockCardDto; keyOnly: boolean; onClose: () => void; onDone: (m: MockCardDto) => void }) {
  const lang = useLang();
  const [key, setKey] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => { if (keyOnly) input.current?.focus(); }, [keyOnly]);
  const valid = !!normalizeMockKey(key);
  const submit = async () => {
    setBusy(true); setError("");
    try { const r = await api.mockRedeem(key); haptic.success(); onDone(r.mock); }
    catch (e: any) { setError(e.message); haptic.warn(); }
    finally { setBusy(false); }
  };
  // kiritishda avtomatik "XXXX-XXXX"
  const onKey = (v: string) => {
    const s = v.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 8);
    setKey(s.length > 4 ? `${s.slice(0, 4)}-${s.slice(4)}` : s);
  };
  return (
    <Sheet title={keyOnly ? T("Kalitni kiritish") : T("Ro'yxatdan o'tish")} onClose={onClose}>
      {!keyOnly && (
        <>
          <ol className="mock-steps">
            <li><b>{T("Adminga yozing va {p} so'm to'lang", { p: fmtPrice(m.price) })}</b></li>
            <li>{T("Admin sizga 8 belgili kalit yuboradi")}</li>
            <li>{T("Kalitni shu yerga kiriting — joyingiz band bo'ladi")}</li>
          </ol>
          <div className="btn-row grp" style={{ marginTop: 12 }}>
            <button className="btn filled" onClick={() => { haptic.tap(); openTg(m.contact); }}>{T("Adminga yozish")}</button>
          </div>
          <LegalLine text="To'lov qilish orqali oferta shartlarini qabul qilasiz." />
          <p className="t-foot muted" style={{ margin: "10px 0 0" }}>
            {T("Ro'yxat {day} {time} da yopiladi. Kalitni test tugaguncha kiritish mumkin.", { day: tashDay(m.regClosesAt, lang), time: tashTime(m.regClosesAt) })}
          </p>
          <h3 className="section-h" style={{ margin: "20px 0 0" }}>{T("Kalitingiz bormi?")}</h3>
        </>
      )}
      <input ref={input} className="field solid mock-key-input" style={{ marginTop: 8 }} value={key} placeholder="ABCD-1234" autoCapitalize="characters" autoComplete="off" spellCheck={false}
        onChange={(e) => onKey(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && valid && !busy) submit(); }} aria-label={T("Kalit")} />
      {error && <p className="err t-foot" style={{ marginTop: 10 }}>{error}</p>}
      <div className="btn-row grp" style={{ marginTop: 12 }}>
        <button className="btn filled" disabled={!valid || busy} onClick={submit}>{T("Tasdiqlash")}</button>
      </div>
      <p className="t-foot muted" style={{ margin: "10px 0 0" }}>{T("Kalit faqat bitta Telegram akkauntga bog'lanadi.")}</p>
    </Sheet>
  );
}

/** Mock yakunlangandan keyin: ball ko'rsatilmaydi (natija admin tasdiqlagach). */
export function MockDoneView({ r, onHome }: { r: MockSubmitDto; onHome: () => void }) {
  return (
    <main className="state enter">
      <div className="glyph" style={{ color: "var(--green)" }}><IconCheck size={40} /></div>
      <h1 className="t-title2">{T("Javoblaringiz qabul qilindi")}</h1>
      <p className="t-sub muted">{T("{n} ta javob saqlandi.", { n: r.answered })}</p>
      <p className="t-sub muted">{T("Natijalar barcha qatnashchilar javoblari bo'yicha Rasch modeli bilan hisoblanadi va tekshirilgach e'lon qilinadi. Bot orqali xabar keladi.")}</p>
      <button className="btn filled" style={{ marginTop: 18, minWidth: 220 }} onClick={onHome}>{T("Bosh sahifaga")}</button>
    </main>
  );
}

// ---------------- O'quvchi: natija va reyting ----------------
const R = 84, C = 2 * Math.PI * R;
const tone = (p: number) => (p >= 70 ? "hi" : p >= 40 ? "mid" : "lo");

/** E'lon qilingan mock natijasi: ball, daraja, o'rin, bo'limlar, mavzular, xatolar; ikkinchi tab — mock reytingi. */
export function MockResultView({ mockId, onBack }: { mockId: number; onBack: () => void }) {
  const lang = useLang();
  const [r, setR] = useState<MockResultDto | null>(null);
  const [rating, setRating] = useState<MockRatingDto | null>(null);
  const [tab, setTab] = useState<"result" | "rating">("result");
  const [error, setError] = useState("");
  const [pdf, setPdf] = useState<"idle" | "busy" | "sent" | "error">("idle");
  useEffect(() => {
    api.mockResult(mockId).then(setR).catch((e) => setError(e.message));
    api.mockRating(mockId).then(setRating).catch(() => {});
  }, [mockId]);
  const back = <button className="btn plain back-btn" style={{ marginLeft: -8 }} onClick={() => { haptic.select(); onBack(); }}><IconChevronLeft size={20} />{T("Orqaga")}</button>;
  if (error) return <main className="screen enter">{back}<EmptyState card icon="📊" title="Natija hozircha yo'q" text={error} /></main>;
  if (!r) return <main className="screen enter">{back}<div className="spinner" style={{ margin: "48px auto" }} /></main>;

  const wrong = r.units.filter((u) => !u.correct);
  const empty = wrong.filter((u) => u.given === null).length;
  return (
    <main className="screen enter">
      {back}
      <p className="t-foot muted" style={{ margin: "8px 0 0", textTransform: "uppercase", fontWeight: 600 }}>{r.title} · {tashDay(r.startsAt, lang)}</p>
      <h1 className="t-large">{T("Mock natijasi")}</h1>
      <div className="segmented" role="radiogroup" style={{ marginTop: 12 }}>
        <button type="button" role="radio" aria-checked={tab === "result"} onClick={() => setTab("result")}>{T("Natija")}</button>
        <button type="button" role="radio" aria-checked={tab === "rating"} onClick={() => setTab("rating")}>{T("Reyting")}</button>
      </div>

      {tab === "result" ? (
        <>
          <section className="ring-card">
            <div className="ring" role="img" aria-label={T("{n} ball, 75 dan", { n: r.score })}>
              <svg viewBox="0 0 196 196">
                <defs>
                  <linearGradient id="ringGrad" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#FFD27A" /><stop offset="55%" stopColor="#A78BFA" /><stop offset="100%" stopColor="#6D28D9" />
                  </linearGradient>
                </defs>
                <circle className="track" cx="98" cy="98" r={R} fill="none" strokeWidth="16" />
                <circle className="bar" cx="98" cy="98" r={R} fill="none" strokeWidth="16" strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C * (1 - Math.min(1, r.score / 75))} />
              </svg>
              <div className="center"><div className="num">{r.score}</div><div className="of">{T("/ 75 ball")}</div></div>
            </div>
            <div className="level-badge">{T("Daraja")}: {r.level ?? "—"}</div>
            {r.rank && (
              <p className="t-sub" style={{ margin: "12px 0 0" }}>
                <b>{T("{r}-o'rin", { r: r.rank })}</b> · {T("{n} ishtirokchi", { n: r.participants })}
                {r.participants > 1 && <span className="muted" style={{ display: "block", fontSize: 14 }}>{T("Ishtirokchilarning {p}% idan yuqori natija", { p: r.percentile })}</span>}
              </p>
            )}
          </section>
          <p className="section-f" style={{ marginTop: 8 }}>
            {T(r.disclaimer)}{r.method === "raw" ? ` ${T("Ishtirokchilar kam bo'lgani uchun ball to'g'ri javoblar ulushidan hisoblandi.")}` : ""}
          </p>

          <div className="mini-stats">
            <div className="mini good"><b>{r.correct}</b><span>{T("to'g'ri")}</span></div>
            <div className="mini bad"><b>{wrong.length - empty}</b><span>{T("xato")}</span></div>
            <div className="mini"><b>{empty}</b><span>{T("javobsiz")}</span></div>
          </div>

          <section className="section">
            <div className="group">
              <button className="row with-icon" disabled={pdf === "busy"} onClick={async () => {
                haptic.tap(); setPdf("busy");
                try { await api.mockPdf(mockId); haptic.success(); setPdf("sent"); }
                catch { setPdf("error"); window.location.href = `/api/mock/${mockId}/pdf`; }
              }}>
                <span className="tile bg-red"><IconDoc /></span>
                <span className="grow">
                  <span style={{ display: "block" }}>{T("Natijani PDF qilib olish")}</span>
                  <span className="t-foot muted">{pdf === "busy" ? T("Tayyorlanmoqda…") : pdf === "sent" ? T("Botga yuborildi ✓ — chatni oching") : T("Xatolar savol matni va javoblar bilan — fayl botga yuboriladi")}</span>
                </span>
                <IconChevronRight className="chev" size={18} />
              </button>
            </div>
          </section>

          <section className="section">
            <h2 className="section-h">{T("Bo'limlar")}</h2>
            <div className="group">
              {r.sections.map((s) => {
                const pct = s.total ? Math.round((s.correct / s.total) * 100) : 0;
                return (
                  <div className="row topic-row" key={s.id}>
                    <div className="top"><span>{T(s.name)}</span><span className="pct">{s.correct} / {s.total}</span></div>
                    <div className="bar"><i className={tone(pct)} style={{ width: `${pct}%` }} /></div>
                  </div>
                );
              })}
            </div>
          </section>

          {r.topics.length > 1 && (
            <section className="section">
              <h2 className="section-h">{T("Mavzular")}</h2>
              <div className="group">
                {r.topics.map((t) => (
                  <div className="row topic-row" key={t.id}>
                    <div className="top"><span>{T(t.label)}</span><span className="pct">{t.percent}%</span></div>
                    <div className="bar"><i className={tone(t.percent)} style={{ width: `${t.percent}%` }} /></div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {wrong.length > 0 && (
            <section className="section">
              <h2 className="section-h">{T("Xatolar va to'g'ri javoblar")}</h2>
              <div className="group">
                {wrong.map((u) => (
                  <div className="row mock-ans" key={u.key}>
                    <span className="mock-no">{u.key}</span>
                    <span className="grow">
                      <span className="t-foot muted" style={{ display: "block" }}>{T("Sizning javobingiz")}: {u.given ?? "—"}</span>
                      <span>{T("To'g'ri javob")}: <b>{u.expected}</b></span>
                    </span>
                  </div>
                ))}
              </div>
            </section>
          )}
        </>
      ) : (
        <MockRatingList d={rating} />
      )}
    </main>
  );
}

function MockRatingList({ d }: { d: MockRatingDto | null }) {
  if (!d) return <div className="spinner" style={{ margin: "48px auto" }} />;
  const name = (x: MockRatingDto["top"][number]) => (x.me ? T("Siz") : x.name ?? T("Ishtirokchi"));
  const row = (x: MockRatingDto["top"][number]) => (
    <div className={`row rating-row${x.me ? " me" : ""}`} key={`${x.rank}-${x.me}-${x.name}`}>
      <span className="rr-place">{x.rank}</span>
      <Avatar p={{ photoUrl: x.photo, displayName: name(x), telegramId: x.rank * 7 + Math.round(x.score) }} size={36} />
      <span className="grow rr-name">{name(x)}</span>
      <span className="lvl-chip">{x.level ?? "—"}</span>
      <b style={{ minWidth: 44, textAlign: "right" }}>{x.score}</b>
    </div>
  );
  const meInTop = d.top.some((x) => x.me);
  return (
    <section className="section">
      <p className="rating-cap" style={{ marginTop: 0 }}>{d.title} · {T("{n} ishtirokchi", { n: d.participants })}</p>
      <div className="group rating-list">{d.top.map(row)}</div>
      {!meInTop && <div className="group rating-list" style={{ marginTop: 10 }}>{row(d.me)}</div>}
      <p className="section-f">{T("Ball — Rasch modeli bo'yicha (taxminiy). Teng ballda ko'proq to'g'ri javob yuqorida. Ismingizni Profil → Sozlamalar'da yashirishingiz mumkin.")}</p>
    </section>
  );
}

/** "Natijalarim" sahifasidagi bo'lim: e'lon qilingan mock natijalari. */
export function MockResultsSection({ onOpen }: { onOpen: (mockId: number) => void }) {
  const lang = useLang();
  const [list, setList] = useState<MockResultBrief[]>([]);
  useEffect(() => { api.mockResults().then((r) => setList(r.results)).catch(() => {}); }, []);
  if (!list.length) return null;
  return (
    <section className="section">
      <h2 className="section-h">{T("Haftalik Rasch Mock")}</h2>
      <div className="group">
        {list.map((r) => (
          <button className="row result-row" key={r.mockId} onClick={() => { haptic.tap(); onOpen(r.mockId); }}>
            <span className={`score-orb ${r.score >= 55 ? "hi" : r.score >= 46 ? "mid" : "lo"}`}>{r.score}</span>
            <span className="grow">
              <span className="rr-title">{r.title}</span>
              <span className="t-foot muted">{tashDay(r.startsAt, lang)}{r.rank ? ` · ${T("{r}-o'rin · {n} ishtirokchi", { r: r.rank, n: r.participants })}` : ""}</span>
            </span>
            {r.level && <span className="lvl-chip">{r.level}</span>}
            <IconChevronRight className="chev" size={16} />
          </button>
        ))}
      </div>
    </section>
  );
}

// ---------------- Admin: Haftalik Mock (faqat o'zbekcha) ----------------
type AdminMock = AdminMockDto["mocks"][number];
const PHASE: Record<MockPhase, { label: string; cls: string }> = {
  open: { label: "Ro'yxat ochiq", cls: "st-live" },
  closed: { label: "Ro'yxat yopilgan", cls: "st-sched" },
  live: { label: "Test ketmoqda", cls: "st-draft" },
  ended: { label: "Tugagan", cls: "st-ended" },
};
const fmtWhen = (iso: string) => `${tashDay(iso, "uz")} · ${tashTime(iso)}`;

export function MockAdminView({ onBack }: { onBack: () => void }) {
  const [d, setD] = useState<AdminMockDto | null>(null);
  const [error, setError] = useState("");
  const [edit, setEdit] = useState<AdminMock | "new" | null>(null);
  const [open, setOpen] = useState<number | null>(null);
  const [toast, setToast] = useState("");
  const flash = (t: string) => { setToast(t); setTimeout(() => setToast(""), 2000); };
  useEffect(() => { api.adminMock().then(setD).catch((e) => setError(e.message)); }, []);
  const cur = d?.mocks.find((m) => m.id === open) ?? null;

  return (
    <main className="screen enter">
      <button className="btn plain back-btn" style={{ marginLeft: -8 }} onClick={onBack}><IconChevronLeft size={20} />Profil</button>
      <h1 className="t-large">Haftalik Mock</h1>
      <p className="t-sub muted" style={{ margin: "4px 0 0" }}>Shanba kungi Rasch mock: vaqt, narx, kalitlar; tugagach — Rasch hisobi va natijalarni e'lon qilish.</p>
      {error && <p className="err t-foot" style={{ marginTop: 12 }}>{error}</p>}
      {!d && !error && <div className="spinner" style={{ margin: "32px auto" }} />}
      {d && (
        <>
          <LaunchChecklist d={d} />
          <AccessBox d={d} onChange={setD} flash={flash} />
          <div className="btn-row grp" style={{ marginTop: 18 }}>
            <button className="btn filled" onClick={() => { haptic.tap(); setEdit("new"); }}>+ Yangi mock</button>
          </div>
          {!d.mocks.length && (
            <EmptyState card icon="🗓️" title="Hali mock yo'q" text="Shanba kungi mockni yarating — o'quvchilar bosh sahifada ko'radi."
              steps={["Sana, narx va variantni tanlang", "To'lov qilganlarga kalit yarating", "20:00 da o'quvchilar kalit bilan kiradi"]} />
          )}
          {d.mocks.length > 0 && (
            <section className="section">
              <h2 className="section-h">Mocklar</h2>
              <div className="group">
                {d.mocks.map((m) => (
                  <button key={m.id} className="row with-icon" onClick={() => { haptic.tap(); setOpen(m.id); }}>
                    <span className="tile bg-purple"><IconClock size={18} /></span>
                    <span className="grow">
                      <span style={{ display: "block" }}>{m.title} · {fmtWhen(m.startsAt)}</span>
                      <span className="t-foot muted">
                        <span className={`ann-st ${PHASE[m.phase].cls}`}>{m.publishedAt ? "Natija e'lon qilingan" : m.computedAt ? "Hisoblangan, e'lon kutilmoqda" : PHASE[m.phase].label}</span>{" "}
                        {m.stats.keys} kalit · {m.stats.registered} ro'yxatda · {m.stats.started} boshlagan
                      </span>
                    </span>
                    <IconChevronRight className="chev" size={18} />
                  </button>
                ))}
              </div>
            </section>
          )}
        </>
      )}
      {d && edit && <MockEditSheet d={d} m={edit === "new" ? null : edit} onClose={() => setEdit(null)}
        onSaved={(x, id) => { setD(x); setEdit(null); flash("Saqlandi"); if (id) setOpen(id); }} />}
      {cur && !edit && <MockSheet m={cur} onClose={() => setOpen(null)} onChange={setD} onEdit={() => setEdit(cur)} flash={flash} />}
      {toast && <Toast text={toast} />}
    </main>
  );
}

/** Ommaga chiqarishdan oldingi tekshiruv: eng yaqin mock, yashirin variant, ko'rinish, kalitlar. */
function LaunchChecklist({ d }: { d: AdminMockDto }) {
  const next = [...d.mocks].filter((m) => m.phase !== "ended").sort((a, b) => +new Date(a.startsAt) - +new Date(b.startsAt))[0];
  const items: Array<[boolean, string]> = [
    [!!next, next ? `Yaqin mock: ${next.title} · ${fmtWhen(next.startsAt)}` : "Yaqin mock yaratilmagan — \"+ Yangi mock\""],
    [!!next && next.variantHidden, next ? (next.variantHidden ? `Variant ${next.variantId} yashirin` : `Variant ${next.variantId} o'quvchilarga ochiq — yashirin variant tanlang`) : "Variant: yashirin (hidden) variant tanlang"],
    [d.access.mode === "all", d.access.mode === "all" ? "Ko'rinish: hamma o'quvchilar" : "Ko'rinish: hali hamma uchun emas — pastda \"Hamma\" ni tanlang"],
    [!!next && next.stats.registered > 0, next ? `Ro'yxatda: ${next.stats.registered} kishi · ${next.stats.keys} kalit` : "Ro'yxatda: —"],
  ];
  const ready = items.every(([ok]) => ok);
  return (
    <section className="section">
      <h2 className="section-h">Ishga tushirish</h2>
      <div className="group">
        {items.map(([ok, text]) => (
          <div key={text} className="row">
            <span style={{ width: 22, color: ok ? "var(--green)" : "var(--orange)", fontWeight: 700 }}>{ok ? "✓" : "!"}</span>
            <span className="grow">{text}</span>
          </div>
        ))}
      </div>
      <p className="section-f">
        {ready ? "Hammasi tayyor. " : ""}E'lonlar bo'limida mock haqida banner qo'ying (tugma: bosh sahifa). Mock kuni 09:00 da ro'yxatdagilarga bot eslatma yuboradi; 21:30 dan keyin "Natijalar" bo'limida hisoblab, e'lon qiling.
      </p>
    </section>
  );
}

function AccessBox({ d, onChange, flash }: { d: AdminMockDto; onChange: (d: AdminMockDto) => void; flash: (t: string) => void }) {
  const [id, setId] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const run = async (body: { mode?: string; ids?: number[] }, msg: string) => {
    setBusy(true); setError("");
    try { onChange(await api.adminMockAccess(body)); haptic.success(); flash(msg); }
    catch (e: any) { setError(e.message); }
    finally { setBusy(false); }
  };
  const ids = d.access.testers.map((t) => t.telegramId);
  const modes = [["admin", "Faqat adminlar"], ["beta", "Sinov guruhi"], ["all", "Hamma"]] as const;
  return (
    <section className="section">
      <h2 className="section-h">Kimga ko'rinadi</h2>
      <div className="segmented" role="radiogroup">
        {modes.map(([k, l]) => (
          <button key={k} type="button" role="radio" aria-checked={d.access.mode === k} disabled={busy} onClick={() => d.access.mode !== k && run({ mode: k }, "Saqlandi")}>{l}</button>
        ))}
      </div>
      <p className="section-f" style={{ marginTop: 6 }}>
        {d.access.mode === "all" ? "Mock kartasi barcha o'quvchilarga ko'rinadi." : d.access.mode === "beta" ? "Adminlar va pastdagi sinov guruhi ko'radi. \"Sinov guruhi\" e'lonlari ham ularga ko'rinadi." : "Faqat adminlar ko'radi."}
      </p>
      <div className="group" style={{ marginTop: 10 }}>
        {d.access.testers.map((t) => (
          <div key={t.telegramId} className="row">
            <span className="grow">
              <span style={{ display: "block" }}>{t.name ?? "Hali botga kirmagan"}</span>
              <span className="t-foot muted">ID {t.telegramId}</span>
            </span>
            <button className="btn plain" style={{ color: "var(--red)" }} disabled={busy} onClick={() => run({ ids: ids.filter((x) => x !== t.telegramId) }, "Olib tashlandi")}>Olib tashlash</button>
          </div>
        ))}
        <div className="row">
          <input className="field solid grow" inputMode="numeric" placeholder="Telegram ID qo'shish" value={id} onChange={(e) => setId(e.target.value.replace(/\D/g, "").slice(0, 15))} />
          <button className="btn plain" disabled={busy || !id} onClick={() => { run({ ids: [...ids, Number(id)] }, "Qo'shildi"); setId(""); }}>Qo'shish</button>
        </div>
      </div>
      <p className="section-f" style={{ marginTop: 6 }}>O'quvchi o'z ID sini botga /id yozib bilib oladi.</p>
      {error && <p className="err t-foot">{error}</p>}
    </section>
  );
}

/** datetime-local (Toshkent vaqti) ↔ ISO — qurilma vaqt mintaqasidan qat'i nazar. */
const toTashLocal = (iso: string) => new Date(new Date(iso).getTime() + TZ_MS).toISOString().slice(0, 16);
const fromTashLocal = (v: string) => new Date(new Date(`${v}:00Z`).getTime() - TZ_MS).toISOString();
/** Keyingi shanba 20:00 (Toshkent) */
function nextSaturday() {
  const t = new Date(Date.now() + TZ_MS);
  const add = (6 - t.getUTCDay() + 7) % 7 || (t.getUTCHours() >= 20 ? 7 : 0);
  const d = new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth(), t.getUTCDate() + add, 20, 0));
  return d.toISOString().slice(0, 16);
}

function MockEditSheet({ d, m, onClose, onSaved }: { d: AdminMockDto; m: AdminMock | null; onClose: () => void; onSaved: (d: AdminMockDto, id?: number) => void }) {
  const [title, setTitle] = useState(m?.title ?? "Rasch Mock");
  const [start, setStart] = useState(m ? toTashLocal(m.startsAt) : nextSaturday());
  const [dur, setDur] = useState(String(m?.durationMin ?? 90));
  const [close, setClose] = useState(String(m?.regCloseHours ?? 2));
  const [price, setPrice] = useState(String(m?.price ?? MOCK_PRICE));
  const [variant, setVariant] = useState(m?.variantId ?? d.variants.find((v) => v.hidden)?.variantId ?? "");
  const [contact, setContact] = useState(m?.contact ?? "https://t.me/darajamock_support");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const v = d.variants.find((x) => x.variantId === variant);
  const save = async () => {
    setBusy(true); setError("");
    const body = { title, startsAt: fromTashLocal(start), durationMin: Number(dur), regCloseHours: Number(close), price: Number(price), variantId: variant, contact };
    try {
      if (m) onSaved(await api.updateMock(m.id, body));
      else { const r = await api.createMock(body); onSaved(r, r.id); }
      haptic.success();
    } catch (e: any) { setError(e.message); haptic.warn(); }
    finally { setBusy(false); }
  };
  const label = (t: string) => <label className="t-foot muted" style={{ display: "block", marginTop: 14 }}>{t}</label>;
  return (
    <Sheet title={m ? "Mockni tahrirlash" : "Yangi mock"} onClose={onClose}>
      {label("Nomi")}
      <input className="field solid" style={{ marginTop: 6 }} value={title} maxLength={60} onChange={(e) => setTitle(e.target.value)} />
      {label("Boshlanish (Toshkent vaqti)")}
      <input type="datetime-local" className="field solid" style={{ marginTop: 6 }} value={start} onChange={(e) => setStart(e.target.value)} />
      <div className="ann-dates">
        <div>{label("Davomiyligi, daqiqa")}<input className="field solid" style={{ marginTop: 6 }} inputMode="numeric" value={dur} onChange={(e) => setDur(e.target.value.replace(/\D/g, "").slice(0, 3))} /></div>
        <div>{label("Ro'yxat yopiladi, soat oldin")}<input className="field solid" style={{ marginTop: 6 }} inputMode="decimal" value={close} onChange={(e) => setClose(e.target.value.replace(/[^\d.]/g, "").slice(0, 4))} /></div>
      </div>
      {start && dur && close && (
        <p className="t-foot muted" style={{ margin: "6px 0 0" }}>
          Ro'yxat {fmtWhen(new Date(+new Date(fromTashLocal(start)) - Number(close) * 3600_000).toISOString())} da yopiladi · test {tashTime(new Date(+new Date(fromTashLocal(start)) + Number(dur) * 60000).toISOString())} da tugaydi
        </p>
      )}
      {label("Narx, so'm")}
      <input className="field solid" style={{ marginTop: 6 }} inputMode="numeric" value={price} onChange={(e) => setPrice(e.target.value.replace(/\D/g, "").slice(0, 8))} />
      {label("Variant")}
      <select className="field solid" style={{ marginTop: 6 }} value={variant} onChange={(e) => setVariant(e.target.value)}>
        <option value="" disabled>Tanlang</option>
        {d.variants.map((x) => <option key={x.variantId} value={x.variantId}>{x.variantId} · {x.hidden ? "yashirin ✓" : `${x.name} (ochiq)`}</option>)}
      </select>
      {v && !v.hidden && <p className="t-foot" style={{ margin: "6px 0 0", color: "var(--orange)" }}>⚠ Bu variant o'quvchilarga ochiq — faqat sinov uchun. Haqiqiy mock uchun yangi variant yashirin import qilinadi.</p>}
      {label("To'lov uchun kimga yozishadi (havola)")}
      <input className="field solid" style={{ marginTop: 6 }} value={contact} inputMode="url" onChange={(e) => setContact(e.target.value)} />
      {error && <p className="err t-foot" style={{ marginTop: 12 }}>{error}</p>}
      <div className="btn-row grp" style={{ marginTop: 18 }}>
        <button className="btn filled" disabled={busy || !title.trim() || !start || !variant} onClick={save}>{m ? "Saqlash" : "Yaratish"}</button>
      </div>
    </Sheet>
  );
}

const keyMessage = (m: AdminMock, code: string) =>
  `Daraja Mock · ${m.title}\n${fmtWhen(m.startsAt)}\n\nKalitingiz: ${code}\n\nIlovada: Bosh sahifa → "Kalitim bor" → kalitni kiriting. Test ${tashTime(m.startsAt)} da ochiladi.`;

function MockSheet({ m, onClose, onChange, onEdit, flash }: { m: AdminMock; onClose: () => void; onChange: (d: AdminMockDto) => void; onEdit: () => void; flash: (t: string) => void }) {
  const [count, setCount] = useState("1");
  const [note, setNote] = useState("");
  const [fresh, setFresh] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sure, setSure] = useState<number | "del" | null>(null);
  const [showAll, setShowAll] = useState(false);
  const copy = async (text: string, msg = "Nusxa olindi") => {
    haptic.select();
    try { await navigator.clipboard.writeText(text); flash(msg); } catch { flash("Nusxa olib bo'lmadi"); }
  };
  const run = async <R extends AdminMockDto>(f: () => Promise<R>, done?: string) => {
    setBusy(true); setError("");
    try { const r = await f(); onChange(r); setSure(null); if (done) { haptic.success(); flash(done); } return r; }
    catch (e: any) { setError(e.message); haptic.warn(); return null; }
    finally { setBusy(false); }
  };
  const keys = m.keys.filter((k) => showAll || !k.revoked);
  return (
    <Sheet title={m.title} onClose={onClose}>
      <p className="t-foot muted" style={{ marginTop: 0 }}>
        {fmtWhen(m.startsAt)}–{tashTime(m.endsAt)} · ro'yxat {fmtWhen(m.regClosesAt)} gacha · {fmtPrice(m.price)} so'm · {m.variantId}{m.variantHidden ? " (yashirin)" : " (ochiq!)"}
      </p>
      <div className="mock-stats">
        {[["Kalit", m.stats.keys], ["Ro'yxatda", m.stats.registered], ["Boshlagan", m.stats.started], ["Yakunlagan", m.stats.finished]].map(([l, n]) => (
          <div key={l as string}><b>{n}</b><span>{l}</span></div>
        ))}
      </div>

      {m.phase !== "ended" && (
        <section style={{ marginTop: 18 }}>
          <h3 className="section-h" style={{ margin: 0 }}>Kalit yaratish</h3>
          <p className="t-foot muted" style={{ margin: "4px 0 0" }}>To'lov qilgan o'quvchiga bitta kalit bering. Izohga kimligini yozing.</p>
          <div className="ann-dates">
            <input className="field solid" style={{ marginTop: 8 }} inputMode="numeric" value={count} onChange={(e) => setCount(e.target.value.replace(/\D/g, "").slice(0, 2))} aria-label="Soni" />
            <input className="field solid" style={{ marginTop: 8 }} value={note} maxLength={80} placeholder="Izoh: @username, ism" onChange={(e) => setNote(e.target.value)} />
          </div>
          <div className="btn-row grp" style={{ marginTop: 10 }}>
            <button className="btn filled" disabled={busy || !count} onClick={async () => {
              const r = await run(() => api.mockKeys(m.id, Number(count), note), "Kalit yaratildi");
              if (r) { setFresh(r.codes); setNote(""); setCount("1"); }
            }}>Yaratish</button>
          </div>
          {fresh.length > 0 && (
            <div className="mock-fresh">
              {fresh.map((c) => (
                <div key={c} className="row">
                  <code className="mock-code grow">{c}</code>
                  <button className="btn plain" onClick={() => copy(keyMessage(m, c), "Xabar nusxalandi — o'quvchiga yuboring")}><IconLink size={16} /> Xabar</button>
                </div>
              ))}
              {fresh.length > 1 && <button className="btn plain" onClick={() => copy(fresh.join("\n"))}>Hammasini nusxalash</button>}
            </div>
          )}
        </section>
      )}

      {m.phase === "ended" && <ResultsAdmin m={m} onChange={onChange} flash={flash} />}

      <section style={{ marginTop: 20 }}>
        <h3 className="section-h" style={{ margin: 0 }}>Kalitlar · {m.stats.keys}</h3>
        {!m.keys.length && <p className="t-foot muted">Hali kalit yo'q.</p>}
        <div className="group" style={{ marginTop: 8 }}>
          {keys.map((k) => (
            <div key={k.id} className="row" style={{ opacity: k.revoked ? 0.5 : 1 }}>
              <span className="grow">
                <code className="mock-code">{k.code}</code>
                <span className="t-foot muted" style={{ display: "block" }}>
                  {k.revoked ? "bekor qilingan" : k.user ? `${k.user}${k.started ? " · testni boshlagan" : " · ro'yxatda"}` : "hali kiritilmagan"}{k.note ? ` · ${k.note}` : ""}
                </span>
              </span>
              {!k.revoked && !k.user && <button className="btn plain" onClick={() => copy(keyMessage(m, k.code), "Xabar nusxalandi")}>Nusxa</button>}
              {!k.revoked && !k.started && (sure === k.id
                ? <button className="btn plain" style={{ color: "var(--red)" }} disabled={busy} onClick={() => run(() => api.revokeMockKey(k.id), "Bekor qilindi")}>Tasdiqlang</button>
                : <button className="btn plain" style={{ color: "var(--red)" }} onClick={() => { setSure(k.id); setTimeout(() => setSure(null), 3000); }}>Bekor</button>)}
            </div>
          ))}
        </div>
        {m.keys.some((k) => k.revoked) && <button className="btn plain" onClick={() => setShowAll(!showAll)}>{showAll ? "Bekor qilinganlarni yashirish" : "Bekor qilinganlarni ko'rsatish"}</button>}
      </section>

      {error && <p className="err t-foot" style={{ marginTop: 12 }}>{error}</p>}
      <div className="btn-row grp" style={{ marginTop: 22 }}>
        <button className="btn" onClick={onEdit}>Tahrirlash</button>
        {m.stats.registered === 0 && (sure === "del"
          ? <button className="btn" style={{ color: "var(--red)" }} disabled={busy} onClick={() => run(() => api.deleteMock(m.id), "O'chirildi").then((r) => r && onClose())}>Tasdiqlang: o'chirish</button>
          : <button className="btn" style={{ color: "var(--red)" }} onClick={() => { setSure("del"); setTimeout(() => setSure(null), 3000); }}>O'chirish</button>)}
      </div>
    </Sheet>
  );
}

/** Admin: mock tugagach — Rasch hisobi, natijalar jadvali, savollar statistikasi va e'lon qilish. */
function ResultsAdmin({ m, onChange, flash }: { m: AdminMock; onChange: (d: AdminMockDto) => void; flash: (t: string) => void }) {
  const [r, setR] = useState<AdminMockResultsDto | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sure, setSure] = useState(false);
  const [all, setAll] = useState(false);
  useEffect(() => { if (m.computedAt) api.adminMockResults(m.id).then(setR).catch((e) => setError(e.message)); }, [m.id, m.computedAt]);
  const run = async (f: () => Promise<AdminMockResultsDto>, done: string) => {
    setBusy(true); setError("");
    try { setR(await f()); onChange(await api.adminMock()); haptic.success(); flash(done); setSure(false); }
    catch (e: any) { setError(e.message); haptic.warn(); }
    finally { setBusy(false); }
  };
  const published = !!r?.publishedAt;
  const rows = r ? (all ? r.rows : r.rows.slice(0, 15)) : [];
  const hardest = [...(r?.items ?? [])].sort((a, b) => a.p - b.p).slice(0, 5);
  const unsent = r ? r.rows.filter((x) => !x.notified).length : 0;
  return (
    <section style={{ marginTop: 20 }}>
      <h3 className="section-h" style={{ margin: 0 }}>Natijalar</h3>
      {!r && !m.computedAt && (
        <p className="t-foot muted" style={{ margin: "4px 0 0" }}>
          Barcha urinishlar baholanadi va Rasch (JML) bo'yicha ball topiladi: T = 50 + 10·Z, 0–75 → daraja. E'lon qilinguncha o'quvchilar ko'rmaydi, qayta hisoblash mumkin.
        </p>
      )}
      {r && (
        <>
          <p className="t-foot muted" style={{ margin: "4px 0 0" }}>
            {r.method === "rasch" ? `Rasch · ${r.n} ishtirokchi · θ o'rtacha ${r.mean}, SD ${r.sd}` : `Oddiy ball (ishtirokchi ${r.minRasch} tadan kam) · ${r.n} ishtirokchi`}
            {r.computedAt && ` · hisoblandi ${tashTime(r.computedAt)}`}
          </p>
          {r.n < r.reliableN && <p className="t-foot" style={{ margin: "6px 0 0", color: "var(--orange)" }}>⚠ Ishtirokchi {r.reliableN} tadan kam — Rasch qiyinliklari beqaror, ball taxminiy.</p>}
          {published && <p className="t-foot" style={{ margin: "6px 0 0", color: "var(--green)" }}>✓ E'lon qilingan: {fmtWhen(r.publishedAt!)} · xabar {r.rows.length - unsent}/{r.rows.length}</p>}
          <div className="group" style={{ marginTop: 8 }}>
            {rows.map((x) => (
              <div key={x.attemptId} className="row">
                <span className="rr-place">{x.rank ?? "—"}</span>
                <span className="grow">
                  <span style={{ display: "block" }}>{x.name}</span>
                  <span className="t-foot muted">{x.correct ?? 0}/55 to'g'ri{x.theta !== null ? ` · θ ${x.theta.toFixed(2)}` : ""}{x.status === "expired" ? " · vaqt tugagan" : ""}</span>
                </span>
                <span className="lvl-chip">{x.level ?? "—"}</span>
                <b style={{ minWidth: 44, textAlign: "right" }}>{x.score ?? "—"}</b>
              </div>
            ))}
            {!r.rows.length && <div className="row"><span className="muted">Hech kim qatnashmagan.</span></div>}
          </div>
          {r.rows.length > 15 && <button className="btn plain" onClick={() => setAll(!all)}>{all ? "Qisqartirish" : `Hammasi (${r.rows.length})`}</button>}
          {hardest.length > 0 && (
            <p className="t-foot muted" style={{ margin: "8px 0 0" }}>
              Eng qiyin: {hardest.map((i) => `${i.key} (${i.p}%)`).join(", ")}
            </p>
          )}
        </>
      )}
      {error && <p className="err t-foot" style={{ marginTop: 10 }}>{error}</p>}
      <div className="btn-row grp" style={{ marginTop: 10 }}>
        {!published && (
          <button className="btn" disabled={busy} onClick={() => run(() => api.computeMockResults(m.id), "Hisoblandi")}>{r ? "Qayta hisoblash" : "Natijalarni hisoblash"}</button>
        )}
        {r && !published && r.rows.length > 0 && (sure
          ? <button className="btn filled" disabled={busy} onClick={() => run(() => api.publishMockResults(m.id), "E'lon qilindi — xabarlar yuborilmoqda")}>Tasdiqlang: e'lon qilish</button>
          : <button className="btn filled" onClick={() => { setSure(true); setTimeout(() => setSure(false), 4000); }}>E'lon qilish</button>)}
        {published && unsent > 0 && (
          <button className="btn" disabled={busy} onClick={() => run(() => api.notifyMockResults(m.id), "Xabarlar yuborildi")}>Xabarlarni qayta yuborish ({unsent})</button>
        )}
      </div>
      {r && !published && <p className="t-foot muted" style={{ margin: "6px 0 0" }}>E'londan keyin qayta hisoblab bo'lmaydi. Har bir ishtirokchiga bot orqali ball, daraja va o'rin yuboriladi.</p>}
      {published && m.variantHidden && <p className="t-foot muted" style={{ margin: "6px 0 0" }}>Variantni boshqalarga ochish uchun JSON'dan "hidden" ni olib tashlab, deploy qiling.</p>}
    </section>
  );
}
