"use client";
import { useEffect, useState } from "react";
import { api, type DailyOverview, type HistoryItem, type ProfileDto, type ProfileForm } from "@/lib/api-client";
import { GRADES, REGIONS, TARGET_LEVELS } from "@/lib/profile";
import { haptic, setThemePref, themePref, type ThemePref } from "@/lib/tg";
import { getLang, LANG_LABEL, LANGS, T } from "@/lib/i18n";
import { districtName, districtsOf } from "@/lib/districts";
import { chooseLang, useLang } from "@/lib/lang";
import { ParentsSection } from "./Parents";
import { IconCheck, IconChevronLeft, IconChevronRight, IconDoc, IconLock } from "./icons";
import { NavBadges, NavCards, NavContent, NavFounder, NavGroups, NavGuides, NavNotebook, NavRating, NavReports, NavResults, NavSaved, NavStats, NavTeacher, NavChannel, NavSupport, NavTilla, NavAnnounce, NavBroadcast, NavMock, NavSettings, NavShield } from "./icons";
import { LINKS, openTg } from "./Brand";
import { Sheet } from "./Sheet";

/** Telegram rasmi yoki bosh harflar (rang telegram id'dan). */
export function Avatar({ p, size = 40 }: { p: Pick<ProfileDto, "photoUrl" | "displayName" | "telegramId">; size?: number }) {
  const [broken, setBroken] = useState(false);
  const initials = p.displayName.replace(/^@/, "").split(/\s+/).map((w) => w[0]).filter(Boolean).slice(0, 2).join("").toUpperCase();
  const hues = [211, 262, 145, 28, 340, 190, 48];
  const hue = hues[Math.abs(p.telegramId) % hues.length];
  if (p.photoUrl && !broken)
    return <img className="avatar" src={p.photoUrl} alt="" width={size} height={size} style={{ width: size, height: size }} onError={() => setBroken(true)} referrerPolicy="no-referrer" />;
  return (
    <span className="avatar initials" style={{ width: size, height: size, fontSize: size * 0.4, background: `linear-gradient(160deg, hsl(${hue} 80% 62%), hsl(${hue} 75% 48%))` }} aria-hidden="true">
      {initials || "?"}
    </span>
  );
}

/** "Telegram orqali kirish": yangi foydalanuvchi o'z akkauntini tasdiqlaydi. */
export function LoginView({ p, onContinue }: { p: ProfileDto; onContinue: () => void }) {
  return (
    <main className="onboard login">
      <div className="enter" style={{ textAlign: "center" }}>
        <div className="login-avatar"><Avatar p={p} size={96} /><span className="tg-badge" aria-hidden="true"><TgLogo /></span></div>
        <h1 className="t-title1" style={{ marginTop: 18 }}>{T("Telegram orqali kirish")}</h1>
        <p className="lead t-sub">{T("DARAJA hisobingiz Telegram akkauntingizga bog'lanadi. Parol kerak emas.")}</p>

        <div className="group" style={{ marginTop: 28, textAlign: "left" }}>
          <div className="row with-icon">
            <Avatar p={p} size={30} />
            <div className="grow">
              <div>{[p.firstName, p.lastName].filter(Boolean).join(" ") || p.displayName}</div>
              <div className="t-foot muted">{p.username ? `@${p.username}` : `ID ${p.telegramId}`}</div>
            </div>
            <IconCheck size={20} className="tint" />
          </div>
        </div>
        <ul className="features" style={{ marginTop: 28, textAlign: "left" }}>
          <li><div className="ficon"><IconLock /></div><div><b>{T("Xavfsiz")}</b><span>{T("Telegram imzolagan ma'lumot server tomonida tekshiriladi.")}</span></div></li>
          <li><div className="ficon"><IconDoc /></div><div><b>{T("Natijalaringiz saqlanadi")}</b><span>{T("Barcha urinishlar, tahlil va reyting shu hisobda qoladi.")}</span></div></li>
        </ul>
      </div>
      <div className="spacer" />
      <div className="onboard-foot">
        <button className="btn filled block tg-btn" onClick={() => { haptic.tap("medium"); onContinue(); }}><TgLogo /> {T("Telegram orqali kirish")}</button>
        <p className="fine t-foot muted" style={{ marginTop: 12 }}>{T("Davom etish orqali siz ismingiz va Telegram rasmingiz natijalaringiz bilan saqlanishiga rozilik bildirasiz.")}</p>
      </div>
    </main>
  );
}

const TgLogo = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M21.5 4.3 18.4 19c-.2 1-.8 1.3-1.7.8l-4.6-3.4-2.2 2.1c-.3.3-.5.5-1 .5l.3-4.7 8.6-7.8c.4-.3-.1-.5-.6-.2L6.6 13 2 11.6c-1-.3-1-1 .2-1.5L20.2 3.1c.8-.3 1.6.2 1.3 1.2Z" /></svg>
);

const todayIso = () => new Date(Date.now() + 5 * 3600_000).toISOString().slice(0, 10);

/** Tuman tanlash (viloyatga qarab ro'yxat). */
export function DistrictSelect({ region, value, onChange, invalid }: { region: string; value: string | null; onChange: (v: string | null) => void; invalid?: boolean }) {
  const ru = getLang() === "ru";
  return (
    <div className={`select-wrap${invalid ? " invalid" : ""}`}>
      <select className="field solid" value={value ?? ""} onChange={(e) => { haptic.select(); onChange(e.target.value || null); }}>
        <option value="">{T("Tanlanmagan")}</option>
        {districtsOf(region).map((d) => <option key={d.id} value={d.id}>{ru ? d.ru : d.uz}</option>)}
      </select>
      <IconChevronRight className="select-chev" size={16} />
    </div>
  );
}

/** Anketa: birinchi kirishda va profilni tahrirlashda. */
export function ProfileFormView({ p, mode, onSaved, onBack }: { p: ProfileDto; mode: "register" | "edit"; onSaved: (p: ProfileDto) => void; onBack?: () => void }) {
  const [f, setF] = useState<ProfileForm>({
    fullName: p.fullName ?? [p.firstName, p.lastName].filter(Boolean).join(" "),
    region: p.region ?? "",
    district: p.district ?? null,
    school: p.school ?? "",
    grade: p.grade ?? "",
    targetLevel: p.targetLevel,
    examDate: p.examDate && p.examDate >= todayIso() ? p.examDate : null,
  });
  const [dateUnknown, setDateUnknown] = useState(mode === "edit" && !(p.examDate && p.examDate >= todayIso()));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const set = <K extends keyof ProfileForm>(k: K, v: ProfileForm[K]) => { setF((x) => ({ ...x, [k]: v })); setErrors((e) => ({ ...e, [k]: "" })); };

  async function submit() {
    setBusy(true);
    try {
      const saved = await api.saveProfile({ ...f, examDate: dateUnknown ? null : f.examDate || null });
      haptic.success();
      onSaved(saved);
    } catch (e: any) {
      haptic.warn();
      setErrors(e?.fields ?? { _: e?.message ?? T("Saqlab bo'lmadi") });
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <main className="screen enter">
        {onBack && <button className="btn plain" style={{ marginLeft: -8 }} onClick={onBack}><IconChevronLeft size={20} />{T("Orqaga")}</button>}
        <h1 className="t-large" style={{ marginTop: onBack ? 0 : 8 }}>{mode === "register" ? T("Tanishaylik") : T("Profilni tahrirlash")}</h1>
        {mode === "register" && <p className="t-sub muted" style={{ margin: "6px 0 0" }}>{T("Bir daqiqa: natijalaringiz va reyting to'g'ri ko'rinishi uchun.")}</p>}

        <section className="section">
          <h2 className="section-h">{T("Ism va familiya")}</h2>
          <input className={`field solid${errors.fullName ? " invalid" : ""}`} value={f.fullName} maxLength={80} autoComplete="name" placeholder={T("Masalan: Ali Valiyev")} onChange={(e) => set("fullName", e.target.value)} />
          {errors.fullName && <p className="section-f err">{errors.fullName}</p>}
        </section>

        <section className="section">
          <h2 className="section-h">{T("Viloyat")}</h2>
          <div className={`select-wrap${errors.region ? " invalid" : ""}`}>
            <select className="field solid" value={f.region} onChange={(e) => { haptic.select(); set("region", e.target.value); set("district", null); }}>
              <option value="" disabled>{T("Tanlang")}</option>
              {Object.entries(REGIONS).map(([id, name]) => <option key={id} value={id}>{T(name)}</option>)}
            </select>
            <IconChevronRight className="select-chev" size={16} />
          </div>
          {errors.region && <p className="section-f err">{errors.region}</p>}
        </section>

        {districtsOf(f.region).length > 0 && (
          <section className="section">
            <h2 className="section-h">{T("Tuman yoki shahar (ixtiyoriy)")}</h2>
            <DistrictSelect region={f.region} value={f.district} invalid={!!errors.district} onChange={(v) => set("district", v)} />
            {errors.district ? <p className="section-f err">{errors.district}</p> : <p className="section-f">{T("Tuman reytingida qatnashish uchun")}</p>}
          </section>
        )}

        <section className="section">
          <h2 className="section-h">{T("Siz kimsiz?")}</h2>
          <div className="chips" role="radiogroup">
            {Object.entries(GRADES).map(([id, name]) => (
              <button key={id} type="button" role="radio" aria-checked={f.grade === id} className="chip-btn" onClick={() => { haptic.select(); set("grade", id); }}>{T(name)}</button>
            ))}
          </div>
          {errors.grade && <p className="section-f err">{errors.grade}</p>}
        </section>

        <section className="section">
          <h2 className="section-h">{T("Maktab yoki o'quv markazi (ixtiyoriy)")}</h2>
          <input className="field solid" value={f.school} maxLength={100} placeholder={T("Masalan: 12-maktab, Samarqand")} onChange={(e) => set("school", e.target.value)} />
        </section>

        <section className="section">
          <h2 className="section-h">{T("Maqsad qilgan daraja (ixtiyoriy)")}</h2>
          <div className="segmented" role="radiogroup">
            {TARGET_LEVELS.map((l) => (
              <button key={l} type="button" role="radio" aria-checked={f.targetLevel === l} onClick={() => { haptic.select(); set("targetLevel", f.targetLevel === l ? null : l); }}>{l}</button>
            ))}
          </div>
          <p className="section-f">{T("Natijada maqsadingizgacha qancha qolgani ko'rsatiladi.")}</p>
        </section>

        <section className="section">
          <h2 className="section-h">{T("Imtihonni qachon topshirasiz?")}</h2>
          <input className={`field solid${errors.examDate ? " invalid" : ""}`} type="date" value={dateUnknown ? "" : f.examDate ?? ""} min={todayIso()} disabled={dateUnknown}
            aria-label={T("Imtihon kuni")} onChange={(e) => set("examDate", e.target.value || null)} />
          <div className="chips" style={{ marginTop: 10 }}>
            <button type="button" role="checkbox" aria-checked={dateUnknown} className="chip-btn" onClick={() => { haptic.select(); setDateUnknown(!dateUnknown); setErrors((x) => ({ ...x, examDate: "" })); }}>{T("Hali bilmayman")}</button>
          </div>
          {errors.examDate ? <p className="section-f err">{errors.examDate}</p> : <p className="section-f">{T("Imtihongacha qolgan kunlar va shaxsiy rejangiz shu sanadan hisoblanadi.")}</p>}
        </section>
        {errors._ && <p className="err t-foot" style={{ margin: "16px 4px 0" }}>{errors._}</p>}
      </main>
      <div className="dock">
        <div><button className="btn filled block" onClick={submit} disabled={busy}>{busy ? "…" : mode === "register" ? T("Davom etish") : T("Saqlash")}</button></div>
      </div>
    </>
  );
}

const fmtDate = (iso: string | null) =>
  iso ? new Date(iso).toLocaleDateString("en-GB", { day: "2-digit", month: "2-digit", year: "numeric", timeZone: "Asia/Tashkent" }).replace(/\//g, ".") : "—";

type Nav = { onReports: () => void; onSaved: () => void; onStats: () => void; onResults: () => void; onBadges: () => void; onNotebook: () => void; onCards: () => void; onGuides: () => void; onRating?: () => void; onTilla?: () => void };

/** Profil to'ldirilganligi: ism, viloyat, kim, maktab, maqsad. */
export function completion(p: ProfileDto) {
  const fields: Array<[string, unknown]> = [["Ism", p.fullName], ["Viloyat", p.region], ["Kim", p.grade], ["Maktab", p.school], ["Maqsad", p.targetLevel]];
  if (districtsOf(p.region).length) fields.splice(2, 0, ["Tuman", p.district]);
  const missing = fields.filter(([, v]) => !v).map(([k]) => T(k));
  return { percent: Math.round(((fields.length - missing.length) / fields.length) * 100), missing };
}

function MenuRow({ tile, icon, label, sub, value, onClick }: { tile: string; icon: React.ReactNode; label: string; sub?: string; value?: React.ReactNode; onClick: () => void }) {
  return (
    <button className="row with-icon" onClick={() => { haptic.tap(); onClick(); }}>
      <span className={`tile ${tile}`}>{icon}</span>
      <span className="grow">
        <span style={{ display: "block" }}>{T(label)}</span>
        {sub && <span className="t-foot muted">{T(sub)}</span>}
      </span>
      {value !== undefined && <span className="value">{value}</span>}
      <IconChevronRight className="chev" size={18} />
    </button>
  );
}

const THEMES: Array<[ThemePref, string]> = [["auto", "Avtomatik"], ["light", "Yorug'"], ["dark", "Qorong'i"]];

/** Profil: guruhlangan menyu — o'qishim, odatlar, ota-ona, sozlamalar. */
export function ProfileView({ p, history, onEdit, onBack, onOpenAdmin, onOpenTeacher, onOpenGroups, onOpenFounder, onOpenAnnounce, onOpenMock, onOpenBroadcast, daily, onToggleReminder, nav }: { p: ProfileDto; history: HistoryItem[]; onEdit: () => void; onBack: () => void; onOpenAdmin?: () => void; onOpenTeacher?: () => void; onOpenGroups?: () => void; onOpenFounder?: () => void; onOpenAnnounce?: () => void; onOpenMock?: () => void; onOpenBroadcast?: () => void; daily?: DailyOverview | null; onToggleReminder?: (v: boolean) => void; nav: Nav }) {
  const [badges, setBadges] = useState<{ earned: number; total: number } | null>(null);
  const [resetOpen, setResetOpen] = useState(false);
  const [reports, setReports] = useState<{ total: number; fresh: number } | null>(null);
  const [theme, setTheme] = useState<ThemePref>("auto");
  const [showName, setShowName] = useState(p.showInRating);
  const toggleName = async (v: boolean) => {
    haptic.select(); setShowName(v);
    try { await api.setShowInRating(v); } catch { setShowName(!v); }
  };
  const lang = useLang();
  useEffect(() => {
    setTheme(themePref());
    api.badges().then((b) => setBadges({ earned: b.earned, total: b.total })).catch(() => {});
    api.myReports().then((r) => setReports({ total: r.items.length, fresh: r.fresh })).catch(() => {});
  }, []);
  const done = history.filter((h) => h.status !== "in_progress");
  const best = done.length ? Math.max(...done.map((h) => h.scaledScore)) : null;
  const region = p.district ? districtName(p.region, p.district, getLang()) : p.region ? T(REGIONS[p.region as keyof typeof REGIONS] ?? p.region) : null;
  const grade = p.grade ? T(GRADES[p.grade as keyof typeof GRADES] ?? p.grade) : null;
  const c = completion(p);
  const [sheet, setSheet] = useState<"settings" | "help" | "admin" | null>(null);
  const close = () => setSheet(null);
  const go = (f?: () => void) => () => { close(); f?.(); };
  const isStaff = !!(onOpenTeacher || onOpenAdmin || onOpenGroups || onOpenFounder || onOpenAnnounce || onOpenMock || onOpenBroadcast);

  // O'qishim to'ri: pastki tab panelidagi bo'limlar (Natijalar, Xatolar, Mashq) takrorlanmaydi
  const tiles: Array<{ key: string; icon: React.ReactNode; color: string; label: string; onClick?: () => void; dot?: number }> = [
    { key: "stats", icon: <NavStats />, color: "indigo", label: "Statistika", onClick: nav.onStats },
    { key: "rating", icon: <NavRating />, color: "yellow", label: "Reyting", onClick: nav.onRating },
    { key: "tilla", icon: <NavTilla />, color: "orange", label: "Tillalar", onClick: nav.onTilla },
    { key: "badges", icon: <NavBadges />, color: "purple", label: "Yutuqlar", onClick: nav.onBadges },
    { key: "saved", icon: <NavSaved />, color: "orange", label: "Saqlangan", onClick: nav.onSaved },
    { key: "cards", icon: <NavCards />, color: "teal", label: "Kartochkalar", onClick: nav.onCards },
    { key: "guides", icon: <NavGuides />, color: "red", label: "Qo'llanmalar", onClick: nav.onGuides },
    { key: "reports", icon: <NavReports />, color: "blue", label: "Xabarlarim", onClick: nav.onReports, dot: reports?.fresh },
  ];

  return (
    <main className="screen wide enter">
      <button className="btn plain back-btn" style={{ marginLeft: -8 }} onClick={onBack}><IconChevronLeft size={20} />{T("Bosh sahifa")}</button>
      <h1 className="t-large">{T("Profil")}</h1>

      <div className="cols">
      <div className="col">
      <section className="pf-card">
        <button className="pf-head" onClick={() => { haptic.tap(); onEdit(); }}>
          <Avatar p={p} size={56} />
          <span className="grow">
            <span className="t-headline" style={{ display: "block" }}>{p.displayName}</span>
            <span className="t-foot muted">{[grade, region].filter(Boolean).join(" · ") || (p.username ? `@${p.username}` : `ID ${p.telegramId}`)}</span>
          </span>
          <span className="pf-edit">{T("Tahrirlash")}</span>
        </button>
        {c.percent < 100 && (
          <button className="pf-complete" onClick={() => { haptic.tap(); onEdit(); }}>
            <span className="t-foot">{T("Profil {n}% to'ldirilgan", { n: c.percent })}</span>
            <span className="bar"><i className="hi" style={{ width: `${c.percent}%` }} /></span>
          </button>
        )}
        <div className="pf-stats">
          <div><b>{done.length}</b><span>{T("imtihon")}</span></div>
          <div><b>{best ?? "—"}</b><span>{T("eng yaxshi")}</span></div>
          <div><b>{p.targetLevel ?? "—"}</b><span>{T("maqsad")}</span></div>
        </div>
      </section>

      <section className="section">
        <h2 className="section-h">{T("O'qishim")}</h2>
        <div className="pf-grid">
          {tiles.filter((t) => t.onClick).map((t) => (
            <button key={t.key} className="pf-tile" onClick={() => { haptic.tap(); t.onClick!(); }}>
              <span className={`pf-ic ${t.color}`}>{t.icon}{!!t.dot && <i className="pf-dot" />}</span>
              <span>{T(t.label)}</span>
            </button>
          ))}
        </div>
      </section>
      </div>

      <div className="col">
      <section className="section">
        <div className="group">
          <MenuRow tile="bg-gray" icon={<NavSettings />} label="Sozlamalar"
            sub={`${LANG_LABEL[lang]} · ${T(THEMES.find(([v]) => v === theme)?.[1] ?? "Avtomatik")}`} onClick={() => setSheet("settings")} />
          <ParentsSection row />
          <MenuRow tile="bg-teal" icon={<NavSupport />} label="Yordam va kanal" onClick={() => setSheet("help")} />
        </div>
      </section>

      {isStaff && (
        <section className="section">
          <div className="group">
            <MenuRow tile="bg-indigo" icon={<NavShield />} label={onOpenFounder ? "Boshqaruv paneli" : "O'qituvchi va kontent"}
              onClick={() => setSheet("admin")} />
          </div>
        </section>
      )}

      <p className="section-f" style={{ marginTop: 24, textAlign: "center" }}>
        Daraja Mock · {T("tarix mock imtihoni")}<br />{T("Ball va daraja taxminiy (rasmiy Rasch hisobi emas). Ism va rasm Telegram'dan yangilanadi.")}
      </p>
      </div>
      </div>

      {sheet === "settings" && (
        <Sheet title={T("Sozlamalar")} onClose={close}>
          <div className="group">
            <div className="row" style={{ display: "block" }}>
              <div style={{ marginBottom: 8 }}>{lang === "ru" ? "Язык · Til" : "Til · Язык"}</div>
              <div className="segmented" role="radiogroup" aria-label="Til / Язык">
                {LANGS.map((l) => (
                  <button key={l} type="button" role="radio" aria-checked={lang === l} onClick={() => { haptic.select(); chooseLang(l); api.setLanguage(l).catch(() => {}); }}>{LANG_LABEL[l]}</button>
                ))}
              </div>
            </div>
            <div className="row" style={{ display: "block" }}>
              <div style={{ marginBottom: 8 }}>{T("Mavzu")}</div>
              <div className="segmented" role="radiogroup" aria-label={T("Mavzu")}>
                {THEMES.map(([v, l]) => (
                  <button key={v} type="button" role="radio" aria-checked={theme === v} onClick={() => { haptic.select(); setTheme(v); setThemePref(v); }}>{T(l)}</button>
                ))}
              </div>
            </div>
          </div>
          <div className="group" style={{ marginTop: 12 }}>
            {daily && (
              <div className="row">
                <span className="grow">
                  <span style={{ display: "block" }}>{T("Bot eslatmasi")}</span>
                  <span className="t-foot muted">{T("Har kuni 09:00 da")}{daily.streak.current ? ` · ${T("seriya {n}", { n: daily.streak.current })}` : ""}</span>
                </span>
                <button type="button" role="switch" className="switch" aria-checked={daily.reminder} aria-label={T("Bot eslatmasi")} onClick={() => { haptic.select(); onToggleReminder?.(!daily.reminder); }} />
              </div>
            )}
            <div className="row">
              <span className="grow">
                <span style={{ display: "block" }}>{T("Reytingda ismim va rasmim")}</span>
                <span className="t-foot muted">{T("O'chiq bo'lsa, boshqalar sizni \"Ishtirokchi\" deb ko'radi.")}</span>
              </span>
              <button type="button" role="switch" className="switch" aria-checked={showName} aria-label={T("Reytingda ismim va rasmim")} onClick={() => toggleName(!showName)} />
            </div>
          </div>
          <div className="group" style={{ marginTop: 12 }}>
            <button className="row" onClick={go(onEdit)}><span className="grow">{T("Profil ma'lumotlari")}</span><IconChevronRight className="chev" size={16} /></button>
            {p.group && <div className="row"><span className="grow">{T("Guruh kodi")}</span><span className="value">{p.group}</span></div>}
            <div className="row"><span className="grow">{T("A'zo bo'lgan")}</span><span className="value">{fmtDate(p.registeredAt ?? p.memberSince)}</span></div>
          </div>
        </Sheet>
      )}

      {sheet === "help" && (
        <Sheet title={T("Yordam va kanal")} onClose={close}>
          <div className="group">
            <MenuRow tile="bg-blue" icon={<NavChannel />} label="Telegram kanal" sub="Yangiliklar va foydali materiallar" onClick={() => openTg(LINKS.channel)} />
            <MenuRow tile="bg-teal" icon={<NavSupport />} label="Yordam" sub="Savol yoki muammo bo'lsa, yozing" onClick={() => openTg(LINKS.support)} />
          </div>
        </Sheet>
      )}

      {sheet === "admin" && (
        <Sheet title={T(onOpenFounder ? "Boshqaruv paneli" : "O'qituvchi va kontent")} onClose={close}>
          <div className="group">
            {onOpenTeacher && <MenuRow tile="bg-indigo" icon={<NavTeacher />} label="O'qituvchi paneli" onClick={go(onOpenTeacher)} />}
            {onOpenFounder && <MenuRow tile="bg-purple" icon={<NavFounder />} label="Asoschi paneli" onClick={go(onOpenFounder)} />}
            {onOpenMock && <MenuRow tile="bg-purple" icon={<NavMock />} label="Haftalik Mock" onClick={go(onOpenMock)} />}
            {onOpenAnnounce && <MenuRow tile="bg-red" icon={<NavAnnounce />} label="E'lonlar" onClick={go(onOpenAnnounce)} />}
            {onOpenBroadcast && <MenuRow tile="bg-blue" icon={<NavBroadcast />} label="Xabar yuborish" onClick={go(onOpenBroadcast)} />}
            {onOpenGroups && <MenuRow tile="bg-teal" icon={<NavGroups />} label="Guruhlar" onClick={go(onOpenGroups)} />}
            {onOpenAdmin && <MenuRow tile="bg-orange" icon={<NavContent />} label="Kontent paneli" onClick={go(onOpenAdmin)} />}
          </div>
          {onOpenFounder && (
            <div className="group" style={{ marginTop: 12 }}>
              <MenuRow tile="bg-red" icon={<NavResults />} label="Natijalarimni tozalash" sub="Faqat sizning akkauntingiz" onClick={() => { close(); setResetOpen(true); }} />
            </div>
          )}
        </Sheet>
      )}

      {resetOpen && <ResetMineSheet onClose={() => setResetOpen(false)} />}
    </main>
  );
}

/** Admin: o'z natijalari va faolligini tozalash (sinovdan keyin toza holat). Tasdiq bilan; boshqa foydalanuvchilarga ta'sir qilmaydi. */
function ResetMineSheet({ onClose }: { onClose: () => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function go() {
    setBusy(true); setError("");
    try { await api.resetMe(); haptic.success(); window.location.reload(); }
    catch (e) { setError(e instanceof Error ? e.message : T("Xatolik")); haptic.warn(); setBusy(false); }
  }
  return (
    <Sheet title={T("Natijalarimni tozalash")} onClose={onClose}>
      <p className="t-sub" style={{ marginTop: 0 }}>{T("Akkauntingiz yangi foydalanuvchidek 0 holatga qaytadi. Bu amalni ortga qaytarib bo'lmaydi.")}</p>
      <div className="group">
        <div className="row"><span className="grow">{T("O'chadi: imtihon natijalari, xatolar daftari, kunlik testlar, mashq, diagnostika, kartochkalar, yutuqlar, Tilla")}</span></div>
        <div className="row"><span className="grow muted">{T("Qoladi: profil, maqsad, saqlangan savollar, xato xabarlari, haftalik mock")}</span></div>
      </div>
      {error && <p className="err t-foot">{error}</p>}
      <button className="btn filled block" style={{ marginTop: 16, background: "var(--red)" }} disabled={busy} onClick={go}>
        {busy ? T("Tozalanmoqda…") : T("Ha, tozalash")}
      </button>
      <button className="btn plain block" style={{ marginTop: 6 }} disabled={busy} onClick={onClose}>{T("Bekor qilish")}</button>
    </Sheet>
  );
}
