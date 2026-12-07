"use client";
import { useEffect, useId, useState } from "react";
import { api, type ProfileDto, type TillaBoard, type TillaHistory, type TillaPeriod, type TillaRow, type TillaScope } from "@/lib/api-client";
import { districtsOf } from "@/lib/districts";
import { REGIONS } from "@/lib/profile";
import { haptic, prefs } from "@/lib/tg";
import { T } from "@/lib/i18n";
import { Avatar, DistrictSelect } from "./Account";
import { EmptyState } from "./Empty";
import { Sheet } from "./Sheet";
import { IconBolt, IconChevronLeft, IconChevronRight, IconInfo, IconTrophy } from "./icons";

/** Tilla tangasi (oltin). */
export function TillaCoin({ size = 20 }: { size?: number }) {
  const id = useId().replace(/:/g, "");
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" className="tilla-coin">
      <defs>
        <linearGradient id={`tg${id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#FFE58A" /><stop offset=".55" stopColor="#F5B820" /><stop offset="1" stopColor="#C98500" />
        </linearGradient>
      </defs>
      <circle cx="12" cy="12" r="11" fill={`url(#tg${id})`} />
      <circle cx="12" cy="12" r="8.2" fill="none" stroke="#FFF3C4" strokeOpacity=".75" strokeWidth="1.1" />
      <path d="M12 6.6l1.5 3.1 3.4.5-2.45 2.4.58 3.4L12 14.4 8.97 16l.58-3.4L7.1 10.2l3.4-.5z" fill="#FFF7D6" fillOpacity=".92" />
    </svg>
  );
}

const SCOPES: Array<{ id: TillaScope; label: string }> = [
  { id: "uz", label: "O'zbekiston" }, { id: "region", label: "Viloyat" }, { id: "district", label: "Tuman" }, { id: "grade", label: "Sinf" }, { id: "group", label: "Guruh" },
];

/** Qanday olinadi — server `TILLA` jadvali bilan bir xil. */
export const EARN: Array<{ label: string; value: string }> = [
  { label: "Kunlik test", value: "+10 va har bir to'g'ri javobga +2" },
  { label: "7 kunlik seriya", value: "+30" },
  { label: "To'liq imtihon", value: "+50 va har bir to'g'ri javobga +1" },
  { label: "Diagnostika", value: "+15 (kuniga bir marta)" },
  { label: "Mashq", value: "Har bir to'g'ri javobga +1 (kuniga 100 gacha)" },
  { label: "Sana kartochkalari", value: "Har bir to'g'ri javobga +1 (kuniga 30 gacha)" },
  { label: "Xatolar daftari", value: "O'zlashtirilgan har bir savolga +3" },
  { label: "Yangi yutuq", value: "+25" },
];
const REASON: Record<string, string> = {
  exam: "To'liq imtihon", daily: "Kunlik test", streak7: "7 kunlik seriya", blits: "Diagnostika", practice: "Mashq",
  cards: "Sana kartochkalari", notebook: "Xatolar daftari", badge: "Yangi yutuq",
};
const MEDAL = ["", "🥇", "🥈", "🥉"];
const fmtDay = (d: string) => d.split("-").reverse().slice(0, 2).join(".");

function Back({ onBack }: { onBack: () => void }) {
  return <button className="btn plain back-btn" style={{ marginLeft: -8 }} onClick={() => { haptic.select(); onBack(); }}><IconChevronLeft size={20} />{T("Orqaga")}</button>;
}

const nameOf = (r: TillaRow) => (r.isMe ? T("Siz") : r.name ?? T("Ishtirokchi"));

/**
 * Reyting: faqat o'rinlar. Kesim (O'zbekiston…guruh) va davr (hafta/umumiy), top-3 shohsupa, ro'yxat,
 * pastda "Siz" paneli (o'rin, Tilla, keyingi o'ringacha). Balans va tarix — `TillaView` ("Tillalarim").
 */
export function RatingView({ profile, onBack, onDaily, onProfile, onTilla, onProfileChanged }: {
  profile: ProfileDto | null; onBack: () => void; onDaily: () => void; onProfile: () => void; onTilla: () => void; onProfileChanged?: (p: Partial<ProfileDto>) => void;
}) {
  // kalit yangilandi: eski tanlov (ko'pincha bo'sh "Tuman") o'rniga hamma O'zbekistondan boshlaydi
  const [scope, setScope] = useState<TillaScope>(() => (prefs.get("rscope2") as TillaScope) || "uz");
  const [period, setPeriod] = useState<TillaPeriod>("week");
  const [board, setBoard] = useState<TillaBoard | null>(null);
  const [err, setErr] = useState("");
  const [info, setInfo] = useState(false);
  const [district, setDistrict] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const load = (s = scope, p = period) => {
    setErr("");
    api.tilla(s, p).then(setBoard).catch((e) => setErr(e?.message ?? T("Xatolik")));
  };
  useEffect(() => { load(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const pick = (s: TillaScope) => { haptic.select(); setScope(s); prefs.set("rscope2", s); setBoard(null); load(s, period); };
  const pickPeriod = (p: TillaPeriod) => { haptic.select(); setPeriod(p); setBoard(null); load(scope, p); };
  const scopes = SCOPES.filter((s) => s.id !== "group" || profile?.group);
  const canPickDistrict = !!profile?.region && districtsOf(profile.region).length > 0;

  async function saveDistrict() {
    if (!district) return;
    setSaving(true);
    try {
      await api.setDistrict(district);
      haptic.success();
      onProfileChanged?.({ district });
      load("district", period);
    } catch (e: any) {
      haptic.warn(); setErr(e?.message ?? T("Saqlab bo'lmadi"));
    } finally { setSaving(false); }
  }

  const ready = board && board.scope === scope && board.period === period;
  const rows = ready ? board.rows : [];
  const podium = rows.slice(0, 3);
  const rest = rows.slice(3);
  const me = ready ? board.me : null;
  const above = me && me.place > 1 ? rows.find((r) => r.place === me.place - 1) : null;
  const gap = me && above ? above.total - me.total + 1 : null;

  return (
    <>
    <main className="screen enter rating">
      <Back onBack={onBack} />
      <div className="t-large-row">
        <h1 className="t-large">{T("Reyting")}</h1>
        <button className="btn plain info-btn" aria-label={T("Tilla qanday olinadi?")} onClick={() => { haptic.tap(); setInfo(true); }}><IconInfo size={22} /></button>
      </div>

      <div className="segmented" role="radiogroup" aria-label={T("Davr")} style={{ marginTop: 12 }}>
        {(["week", "all"] as const).map((p) => (
          <button key={p} role="radio" aria-checked={period === p} onClick={() => pickPeriod(p)}>{T(p === "week" ? "Bu hafta" : "Umumiy")}</button>
        ))}
      </div>
      <div className="scope-pills" role="radiogroup" aria-label={T("Kesim")}>
        {scopes.map((s) => (
          <button key={s.id} type="button" role="radio" aria-checked={scope === s.id} className="chip-btn" onClick={() => pick(s.id)}>{T(s.label)}</button>
        ))}
      </div>

      {err && <p className="section-f err">{err}</p>}

      {!ready ? (
        !err && <div className="spinner" style={{ margin: "48px auto" }} />
      ) : board.needs === "district" ? (
        canPickDistrict ? (
          <section className="section">
            <div className="group district-prompt">
              <div className="row with-icon">
                <span className="tile bg-yellow"><TillaCoin size={18} /></span>
                <span className="grow">
                  <b>{T("Tumaningizni tanlang — tuman reytingiga kiring")}</b>
                  <span className="t-foot muted" style={{ display: "block" }}>{T("Tumandoshlaringiz orasida nechanchi ekaningizni ko'ring.")}</span>
                </span>
              </div>
              <div className="row" style={{ display: "grid", gap: 10 }}>
                <DistrictSelect region={profile!.region!} value={district} onChange={setDistrict} />
                <button className="btn filled" disabled={!district || saving} onClick={saveDistrict}>{T("Saqlash")}</button>
              </div>
            </div>
          </section>
        ) : (
          <EmptyState card icon={<IconTrophy />} tone="orange" title="Tuman tanlanmagan"
            text="Tuman reytingida qatnashish uchun profilingizda tumanni tanlang."
            actions={[{ label: "Profilni tahrirlash", onClick: onProfile, primary: true }]} />
        )
      ) : board.needs === "profile" ? (
        <EmptyState card icon={<IconTrophy />} tone="orange" title="Ma'lumot yetarli emas"
          text="Bu kesim uchun profilingizda viloyat va sinfni ko'rsating."
          actions={[{ label: "Profilni tahrirlash", onClick: onProfile, primary: true }]} />
      ) : board.needs === "group" ? (
        <EmptyState card icon={<IconTrophy />} tone="orange" title="Guruh yo'q" text="Siz hech qaysi guruhga a'zo emassiz." />
      ) : rows.length === 0 ? (
        <EmptyState card icon={<TillaCoin size={34} />} tone="orange" title={period === "week" ? "Bu hafta hali hech kim Tilla olmagan" : "Hali hech kim Tilla olmagan"}
          text="Kunlik testni yeching va birinchi bo'lib reytingga chiqing!"
          actions={[{ label: "Kunlik testni boshlash", icon: <IconBolt size={18} />, onClick: onDaily, primary: true }]} />
      ) : (
        <>
          <p className="rating-cap">{board.title}{board.size ? ` · ${T("{n} ishtirokchi", { n: board.size })}` : ""}</p>
          <div className={`podium n${podium.length}`}>
            {[podium[1], podium[0], podium[2]].map((r, i) => r && (
              <div key={r.place} className={`pd pd${r.place}${r.isMe ? " me" : ""}`} style={{ order: i }}>
                <div className="pd-ava">
                  <RowAvatar r={r} size={r.place === 1 ? 72 : 56} />
                  <span className={`place p${r.place}`}>{r.place}</span>
                </div>
                <div className="pd-name">{nameOf(r)}</div>
                <div className="tilla-val">{r.total}<TillaCoin size={14} /></div>
              </div>
            ))}
          </div>
          {rest.length > 0 && (
            <div className="group rating-list">
              {rest.map((r) => (
                <div className={`row rating-row${r.isMe ? " me" : ""}`} key={r.place}>
                  <span className="rr-place">{r.place}</span>
                  <RowAvatar r={r} />
                  <span className="grow rr-name">
                    {nameOf(r)}
                    {r.region && <span className="rr-sub">{T(REGIONS[r.region as keyof typeof REGIONS] ?? r.region)}</span>}
                  </span>
                  <span className="tilla-val">{r.total}<TillaCoin size={15} /></span>
                </div>
              ))}
            </div>
          )}
          {period === "week" && <p className="section-f">{T("Hafta: {a} – {b}. Har dushanba yangilanadi, o'rinlar haqida bot xabar beradi.", { a: fmtDay(board.week.start), b: fmtDay(board.week.end) })}</p>}
        </>
      )}

      {info && <EarnSheet onClose={() => setInfo(false)} />}
    </main>
    {/* main'dan tashqarida: .enter animatsiyasidagi transform fixed panelni sahifa ichiga qamab qo'yadi */}
      {ready && board.eligible && !board.needs && (
        <div className="dock rating-dock">
          <button className="me-bar" onClick={() => { haptic.tap(); onTilla(); }}>
            {me ? (
              <>
                <span className="mb-place"><b>{me.place}</b><span>{T("o'rin")}</span></span>
                <span className="grow">
                  <span className="mb-title">{T("Siz")} · {me.total} {T("Tilla")}</span>
                  <span className="mb-sub">{me.place === 1 ? T("Siz birinchisiz — o'rningizni saqlang!") : gap ? T("Keyingi o'ringa {n} Tilla qoldi", { n: gap }) : T("{n} ishtirokchi", { n: board.size })}</span>
                </span>
              </>
            ) : (
              <span className="grow">
                <span className="mb-title">{T("Siz hali reytingda yo'qsiz")}</span>
                <span className="mb-sub">{T("Kunlik testni yeching — Tilla oling va reytingga chiqing")}</span>
              </span>
            )}
            <IconChevronRight className="chev" size={18} />
          </button>
        </div>
      )}
    </>
  );
}

function EarnSheet({ onClose }: { onClose: () => void }) {
  return (
    <Sheet title={T("Tilla qanday olinadi?")} onClose={onClose}>
      <p className="t-sub muted" style={{ margin: "0 4px 12px" }}>{T("Tilla — Buxoro va Qo'qon xonliklarining oltin tangasi. Bu yerda u har kungi mehnatingiz uchun beriladi.")}</p>
      <EarnList />
      <p className="section-f">{T("Haftalik reytingda 1–3-o'rinlar medal oladi. Reyting faqat o'quvchilar orasida; o'qituvchilar qatnashmaydi.")}</p>
    </Sheet>
  );
}

const EarnList = () => (
  <div className="group">
    {EARN.map((e) => (
      <div className="row" key={e.label}>
        <span className="grow">{T(e.label)}</span>
        <span className="value t-foot" style={{ textAlign: "right", maxWidth: "55%" }}>{T(e.value)}</span>
      </div>
    ))}
  </div>
);

/** "Tillalarim": balans, reytingdagi o'rin, medallar, tarix, qanday olinadi. */
export function TillaView({ onBack, onRating }: { onBack: () => void; onRating: () => void }) {
  const [hist, setHist] = useState<TillaHistory | null>(null);
  const [board, setBoard] = useState<TillaBoard | null>(null);
  const [err, setErr] = useState("");
  useEffect(() => {
    api.tillaHistory().then(setHist).catch((e) => setErr(e?.message ?? T("Xatolik")));
    api.tilla("uz", "week").then(setBoard).catch(() => {});
  }, []);
  const bal = hist?.balance;

  return (
    <main className="screen enter rating">
      <Back onBack={onBack} />
      <h1 className="t-large">{T("Tillalarim")}</h1>

      <section className="tilla-hero">
        <div className="th-coin"><TillaCoin size={46} /></div>
        <div className="grow">
          <div className="th-label">{T("Shu hafta")}</div>
          <div className="th-num">{bal?.week ?? "—"} <span>{T("Tilla")}</span></div>
          <div className="th-sub">{T("Bugun +{n}", { n: bal?.today ?? 0 })} · {T("Jami {n}", { n: bal?.all ?? 0 })}</div>
        </div>
      </section>

      {board?.eligible && (
        <section className="section">
          <div className="group">
            <button className="row with-icon" onClick={() => { haptic.tap(); onRating(); }}>
              <span className="tile bg-yellow"><IconTrophy size={18} /></span>
              <span className="grow">
                <span style={{ display: "block" }}>{T("Reytingdagi o'rnim")}</span>
                <span className="t-foot muted">{board.me ? T("O'zbekiston bo'yicha {p}-o'rin · {n} ishtirokchi", { p: board.me.place, n: board.size }) : T("Kunlik testni yeching — reytingga chiqing")}</span>
              </span>
              <IconChevronRight className="chev" size={18} />
            </button>
          </div>
        </section>
      )}

      {err && <p className="section-f err">{err}</p>}

      {hist && hist.medals.length > 0 && (
        <section className="section">
          <h2 className="section-h">{T("Medallarim")}</h2>
          <div className="group">
            {hist.medals.slice(0, 6).map((m) => (
              <div className="row" key={`${m.week}-${m.scope}`}>
                <span style={{ fontSize: 22 }}>{MEDAL[m.place]}</span>
                <span className="grow">{T(SCOPES.find((s) => s.id === m.scope)?.label ?? m.scope)}</span>
                <span className="value t-foot">{T("{d} haftasi", { d: fmtDay(m.week) })}</span>
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="section">
        <h2 className="section-h">{T("Oxirgi Tillalar")}</h2>
        {hist && hist.items.length === 0 ? (
          <p className="section-f" style={{ marginTop: 0 }}>{T("Siz hali Tilla olmagansiz — kunlik testdan boshlang.")}</p>
        ) : (
          <div className="group">
            {(hist?.items ?? []).slice(0, 20).map((h, i) => (
              <div className="row" key={i}>
                <span className="grow">{T(REASON[h.reason] ?? h.reason)}</span>
                <span className="t-foot muted">{fmtDay(h.day)}</span>
                <span className="tilla-val plus">+{h.amount}<TillaCoin size={15} /></span>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="section">
        <h2 className="section-h">{T("Tilla qanday olinadi?")}</h2>
        <EarnList />
      </section>
    </main>
  );
}

/** Bosh sahifa kartasi: shu haftagi Tilla va O'zbekistondagi o'rin. */
export function TillaCard({ onOpen }: { onOpen: () => void }) {
  const [b, setB] = useState<TillaBoard | null>(null);
  useEffect(() => { api.tilla("uz", "week").then(setB).catch(() => {}); }, []);
  if (!b || !b.eligible) return null;
  const top = b.rows.slice(0, 3);
  return (
    <section className="section">
      <button className="tilla-card" onClick={() => { haptic.tap(); onOpen(); }}>
        <span className="tc-head">
          <TillaCoin size={34} />
          <span className="grow">
            <span className="tc-title">{T("{n} Tilla shu hafta", { n: b.balance.week })}</span>
            <span className="tc-sub">{b.me ? T("O'zbekiston bo'yicha {p}-o'rin · {n} ishtirokchi", { p: b.me.place, n: b.size }) : T("Kunlik testni yeching — reytingga chiqing")}</span>
          </span>
          <IconChevronRight className="chev" size={18} />
        </span>
        {top.length > 0 && (
          <span className="tc-top">
            {top.map((r) => (
              <span key={r.place} className={r.isMe ? "me" : ""}>{MEDAL[r.place]} {r.isMe ? T("Siz") : r.name ?? T("Ishtirokchi")} · {r.total}</span>
            ))}
          </span>
        )}
      </button>
    </section>
  );
}

/** Reyting qatoridagi rasm: Telegram rasmi yoki bosh harflar (ism yashirin bo'lsa — "Ishtirokchi"). */
function RowAvatar({ r, size = 36 }: { r: TillaRow; size?: number }) {
  return <Avatar p={{ photoUrl: r.photo, displayName: nameOf(r), telegramId: r.place + r.total }} size={size} />;
}
