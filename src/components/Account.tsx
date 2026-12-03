"use client";
import { useState } from "react";
import { api, type DailyOverview, type HistoryItem, type ProfileDto, type ProfileForm } from "@/lib/api-client";
import { GRADES, REGIONS, TARGET_LEVELS } from "@/lib/profile";
import { haptic } from "@/lib/tg";
import { ParentsSection } from "./Parents";
import { BadgesSection } from "./Badges";
import { IconCheck, IconChevronLeft, IconChevronRight, IconDoc, IconFlag, IconLock, IconPencil } from "./icons";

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
        <h1 className="t-title1" style={{ marginTop: 18 }}>Telegram orqali kirish</h1>
        <p className="lead t-sub">DARAJA hisobingiz Telegram akkauntingizga bog&apos;lanadi. Parol kerak emas.</p>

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
          <li><div className="ficon"><IconLock /></div><div><b>Xavfsiz</b><span>Telegram imzolagan ma&apos;lumot server tomonida tekshiriladi.</span></div></li>
          <li><div className="ficon"><IconDoc /></div><div><b>Natijalaringiz saqlanadi</b><span>Barcha urinishlar, tahlil va reyting shu hisobda qoladi.</span></div></li>
        </ul>
      </div>
      <div className="spacer" />
      <div className="onboard-foot">
        <button className="btn filled block tg-btn" onClick={() => { haptic.tap("medium"); onContinue(); }}><TgLogo /> Telegram orqali kirish</button>
        <p className="fine t-foot muted" style={{ marginTop: 12 }}>Davom etish orqali siz ismingiz va Telegram rasmingiz natijalaringiz bilan saqlanishiga rozilik bildirasiz.</p>
      </div>
    </main>
  );
}

const TgLogo = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M21.5 4.3 18.4 19c-.2 1-.8 1.3-1.7.8l-4.6-3.4-2.2 2.1c-.3.3-.5.5-1 .5l.3-4.7 8.6-7.8c.4-.3-.1-.5-.6-.2L6.6 13 2 11.6c-1-.3-1-1 .2-1.5L20.2 3.1c.8-.3 1.6.2 1.3 1.2Z" /></svg>
);

/** Anketa: birinchi kirishda va profilni tahrirlashda. */
export function ProfileFormView({ p, mode, onSaved, onBack }: { p: ProfileDto; mode: "register" | "edit"; onSaved: (p: ProfileDto) => void; onBack?: () => void }) {
  const [f, setF] = useState<ProfileForm>({
    fullName: p.fullName ?? [p.firstName, p.lastName].filter(Boolean).join(" "),
    region: p.region ?? "",
    school: p.school ?? "",
    grade: p.grade ?? "",
    targetLevel: p.targetLevel,
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const set = <K extends keyof ProfileForm>(k: K, v: ProfileForm[K]) => { setF((x) => ({ ...x, [k]: v })); setErrors((e) => ({ ...e, [k]: "" })); };

  async function submit() {
    setBusy(true);
    try {
      const saved = await api.saveProfile(f);
      haptic.success();
      onSaved(saved);
    } catch (e: any) {
      haptic.warn();
      setErrors(e?.fields ?? { _: e?.message ?? "Saqlab bo'lmadi" });
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <main className="screen enter">
        {onBack && <button className="btn plain" style={{ marginLeft: -8 }} onClick={onBack}><IconChevronLeft size={20} />Orqaga</button>}
        <h1 className="t-large" style={{ marginTop: onBack ? 0 : 8 }}>{mode === "register" ? "Tanishaylik" : "Profilni tahrirlash"}</h1>
        {mode === "register" && <p className="t-sub muted" style={{ margin: "6px 0 0" }}>Bir daqiqa: natijalaringiz va reyting to&apos;g&apos;ri ko&apos;rinishi uchun.</p>}

        <section className="section">
          <h2 className="section-h">Ism va familiya</h2>
          <input className={`field solid${errors.fullName ? " invalid" : ""}`} value={f.fullName} maxLength={80} autoComplete="name" placeholder="Masalan: Ali Valiyev" onChange={(e) => set("fullName", e.target.value)} />
          {errors.fullName && <p className="section-f err">{errors.fullName}</p>}
        </section>

        <section className="section">
          <h2 className="section-h">Viloyat</h2>
          <div className={`select-wrap${errors.region ? " invalid" : ""}`}>
            <select className="field solid" value={f.region} onChange={(e) => { haptic.select(); set("region", e.target.value); }}>
              <option value="" disabled>Tanlang</option>
              {Object.entries(REGIONS).map(([id, name]) => <option key={id} value={id}>{name}</option>)}
            </select>
            <IconChevronRight className="select-chev" size={16} />
          </div>
          {errors.region && <p className="section-f err">{errors.region}</p>}
        </section>

        <section className="section">
          <h2 className="section-h">Siz kimsiz?</h2>
          <div className="chips" role="radiogroup">
            {Object.entries(GRADES).map(([id, name]) => (
              <button key={id} type="button" role="radio" aria-checked={f.grade === id} className="chip-btn" onClick={() => { haptic.select(); set("grade", id); }}>{name}</button>
            ))}
          </div>
          {errors.grade && <p className="section-f err">{errors.grade}</p>}
        </section>

        <section className="section">
          <h2 className="section-h">Maktab yoki o&apos;quv markazi (ixtiyoriy)</h2>
          <input className="field solid" value={f.school} maxLength={100} placeholder="Masalan: 12-maktab, Samarqand" onChange={(e) => set("school", e.target.value)} />
        </section>

        <section className="section">
          <h2 className="section-h">Maqsad qilgan daraja (ixtiyoriy)</h2>
          <div className="segmented" role="radiogroup">
            {TARGET_LEVELS.map((l) => (
              <button key={l} type="button" role="radio" aria-checked={f.targetLevel === l} onClick={() => { haptic.select(); set("targetLevel", f.targetLevel === l ? null : l); }}>{l}</button>
            ))}
          </div>
          <p className="section-f">Natijada maqsadingizgacha qancha qolgani ko&apos;rsatiladi.</p>
        </section>
        {errors._ && <p className="err t-foot" style={{ margin: "16px 4px 0" }}>{errors._}</p>}
      </main>
      <div className="dock">
        <div><button className="btn filled block" onClick={submit} disabled={busy}>{busy ? "…" : mode === "register" ? "Davom etish" : "Saqlash"}</button></div>
      </div>
    </>
  );
}

const fmtDate = (iso: string | null) =>
  iso ? new Date(iso).toLocaleDateString("en-GB", { day: "2-digit", month: "2-digit", year: "numeric", timeZone: "Asia/Tashkent" }).replace(/\//g, ".") : "—";

/** Profil sahifasi: ma'lumotlar, statistika, tahrirlash. */
export function ProfileView({ p, history, onEdit, onBack, onReplayIntro, onOpenAdmin, onOpenTeacher, daily, onToggleReminder }: { p: ProfileDto; history: HistoryItem[]; onEdit: () => void; onBack: () => void; onReplayIntro: () => void; onOpenAdmin?: () => void; onOpenTeacher?: () => void; daily?: DailyOverview | null; onToggleReminder?: (v: boolean) => void }) {
  const best = history.length ? Math.max(...history.map((h) => h.scaledScore)) : null;
  const avg = history.length ? Math.round((history.reduce((s, h) => s + h.scaledScore, 0) / history.length) * 10) / 10 : null;
  const region = p.region ? REGIONS[p.region as keyof typeof REGIONS] ?? p.region : null;
  const grade = p.grade ? GRADES[p.grade as keyof typeof GRADES] ?? p.grade : null;
  return (
    <main className="screen enter">
      <button className="btn plain" style={{ marginLeft: -8 }} onClick={onBack}><IconChevronLeft size={20} />Bosh sahifa</button>
      <section className="profile-head">
        <Avatar p={p} size={88} />
        <h1 className="t-title1" style={{ marginTop: 12 }}>{p.displayName}</h1>
        <p className="t-sub muted" style={{ margin: "2px 0 0" }}>{p.username ? `@${p.username}` : `Telegram ID ${p.telegramId}`}</p>
      </section>

      <div className="mini-stats">
        <div className="mini"><b>{history.length}</b><span>urinish</span></div>
        <div className="mini good"><b>{best ?? "—"}</b><span>eng yaxshi</span></div>
        <div className="mini"><b>{avg ?? "—"}</b><span>o&apos;rtacha</span></div>
      </div>
      {p.targetLevel && best !== null && (
        <p className="section-f" style={{ marginTop: 10 }}>Maqsad: <b>{p.targetLevel}</b> daraja. Natija taxminiy (rasmiy Rasch emas).</p>
      )}

      {daily && (
        <section className="section">
          <h2 className="section-h">Kunlik test</h2>
          <div className="group">
            <div className="row"><span className="grow">🔥 Joriy seriya</span><span className="value">{daily.streak.current} kun</span></div>
            <div className="row"><span className="grow">🏆 Eng uzun seriya</span><span className="value">{daily.streak.best} kun</span></div>
            <div className="row">
              <span className="grow">Bot eslatmasi (09:00)</span>
              <button type="button" role="switch" className="switch" aria-checked={daily.reminder} aria-label="Bot eslatmasi" onClick={() => { haptic.select(); onToggleReminder?.(!daily.reminder); }} />
            </div>
          </div>
        </section>
      )}

      <BadgesSection />

      <ParentsSection />

      <section className="section">
        <h2 className="section-h">Ma&apos;lumotlar</h2>
        <div className="group">
          <div className="row"><span className="grow">Viloyat</span><span className="value">{region ?? "—"}</span></div>
          <div className="row"><span className="grow">Kim</span><span className="value">{grade ?? "—"}</span></div>
          <div className="row"><span className="grow">Maktab</span><span className="value" style={{ maxWidth: "60%", textAlign: "right" }}>{p.school ?? "—"}</span></div>
          <div className="row"><span className="grow">Maqsad</span><span className="value">{p.targetLevel ?? "—"}</span></div>
          <div className="row"><span className="grow">A&apos;zo bo&apos;lgan</span><span className="value">{fmtDate(p.registeredAt ?? p.memberSince)}</span></div>
          {p.group && <div className="row"><span className="grow">Guruh kodi</span><span className="value">{p.group}</span></div>}
        </div>
      </section>

      <section className="section">
        <div className="group">
          <button className="row with-icon" onClick={() => { haptic.tap(); onEdit(); }}>
            <span className="tile bg-blue"><IconPencil /></span><span className="grow">Profilni tahrirlash</span><IconChevronRight className="chev" size={18} />
          </button>
          {onOpenTeacher && (
            <button className="row with-icon" onClick={() => { haptic.tap(); onOpenTeacher(); }}>
              <span className="tile bg-indigo"><IconDoc /></span><span className="grow">O&apos;qituvchi paneli</span><IconChevronRight className="chev" size={18} />
            </button>
          )}
          {onOpenAdmin && (
            <button className="row with-icon" onClick={() => { haptic.tap(); onOpenAdmin(); }}>
              <span className="tile bg-orange"><IconFlag /></span><span className="grow">Kontent paneli</span><IconChevronRight className="chev" size={18} />
            </button>
          )}
          <button className="row with-icon" onClick={onReplayIntro}>
            <span className="tile bg-teal"><IconDoc /></span><span className="grow">Tanishtiruvni qayta ko&apos;rish</span><IconChevronRight className="chev" size={18} />
          </button>
        </div>
        <p className="section-f">Hisobingiz Telegram akkauntingizga bog&apos;langan. Ism va rasm Telegram&apos;dan har kirishda yangilanadi.</p>
      </section>
    </main>
  );
}
