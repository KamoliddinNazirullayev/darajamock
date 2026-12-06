"use client";
import { useEffect, useState } from "react";
import { api, type AdminGroup } from "@/lib/api-client";
import { haptic, tg } from "@/lib/tg";
import { IconChevronLeft, IconChevronRight, IconLink, IconShare, IconUser } from "./icons";
import { Sheet, Toast } from "./Sheet";
import { EmptyState } from "./Empty";

/**
 * Admin: guruhlar (taklif kodlari) — yaratish, havolani ulashish, o'qituvchi biriktirish (bir martalik havola),
 * nom/joylarni o'zgartirish, o'chirish. Bot buyruqlari (/invite, /teacher, /disable) shart emas. Faqat o'zbekcha.
 */
export function GroupsView({ onBack, onResults }: { onBack: () => void; /** guruh natijalari (o'qituvchi paneli ko'rinishi) */ onResults: (code: string) => void }) {
  const [groups, setGroups] = useState<AdminGroup[] | null>(null);
  const [error, setError] = useState("");
  const [open, setOpen] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [showOff, setShowOff] = useState(false);
  const [toast, setToast] = useState("");
  const flash = (t: string) => { setToast(t); setTimeout(() => setToast(""), 2000); };

  useEffect(() => { api.groups().then((r) => setGroups(r.groups)).catch((e) => setError(e.message)); }, []);

  const active = groups?.filter((g) => !g.disabled) ?? [];
  const off = groups?.filter((g) => g.disabled) ?? [];
  const cur = groups?.find((g) => g.code === open) ?? null;

  const row = (g: AdminGroup) => (
    <button key={g.code} className="row with-icon" onClick={() => { haptic.tap(); setOpen(g.code); }}>
      <span className={`tile ${g.disabled ? "bg-red" : "bg-indigo"}`}><IconUser /></span>
      <span className="grow">
        <span style={{ display: "block" }}>{g.note || g.code}</span>
        <span className="t-foot muted">
          {g.usedCount}/{g.maxUses} a'zo · {g.teacher ? `o'qituvchi: ${g.teacher.name}` : g.teacherLink ? "o'qituvchi havolasi kutilmoqda" : "o'qituvchi yo'q"}
        </span>
      </span>
      <IconChevronRight className="chev" size={18} />
    </button>
  );

  return (
    <main className="screen enter">
      <button className="btn plain back-btn" style={{ marginLeft: -8 }} onClick={onBack}><IconChevronLeft size={20} />Profil</button>
      <h1 className="t-large">Guruhlar</h1>
      <p className="t-sub muted" style={{ margin: "4px 0 0" }}>Guruh yarating, havolani o'quvchilarga yuboring, o'qituvchini havola orqali biriktiring.</p>
      {error && <p className="err t-foot" style={{ marginTop: 12 }}>{error}</p>}

      <div className="btn-row grp" style={{ marginTop: 16 }}>
        <button className="btn filled" onClick={() => { haptic.tap(); setCreating(true); }}>+ Yangi guruh</button>
      </div>

      {groups && !groups.length && (
        <EmptyState card icon="👥" title="Hali guruh yo'q" text="Birinchi guruhni yarating — o'quvchilar havola orqali kiradi."
          steps={["Guruh nomi va joylar sonini yozing", "O'quvchilar havolasini yuboring", "O'qituvchiga alohida havola yuboring"]} />
      )}
      {!groups && !error && <div className="spinner" style={{ margin: "32px auto" }} />}

      {active.length > 0 && (
        <section className="section">
          <h2 className="section-h">Faol · {active.length}</h2>
          <div className="group">{active.map(row)}</div>
        </section>
      )}
      {off.length > 0 && (
        <section className="section">
          <button className="section-h" style={{ background: "none", border: 0, padding: 0, cursor: "pointer" }} onClick={() => setShowOff(!showOff)}>
            O'chirilgan · {off.length} {showOff ? "▾" : "▸"}
          </button>
          {showOff && <div className="group">{off.map(row)}</div>}
        </section>
      )}

      {creating && <CreateSheet onClose={() => setCreating(false)} onCreated={(code, list) => { setGroups(list); setCreating(false); setOpen(code); flash("Guruh yaratildi"); }} />}
      {cur && <GroupSheet g={cur} onClose={() => setOpen(null)} onChange={setGroups} flash={flash} onResults={() => onResults(cur.code)} />}
      {toast && <Toast text={toast} />}
    </main>
  );
}

function CreateSheet({ onClose, onCreated }: { onClose: () => void; onCreated: (code: string, list: AdminGroup[]) => void }) {
  const [note, setNote] = useState("");
  const [max, setMax] = useState("30");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const submit = async () => {
    setBusy(true); setError("");
    try { const r = await api.createGroup(note, Number(max)); haptic.success(); onCreated(r.code, r.groups); }
    catch (e: any) { setError(e.message); haptic.warn(); }
    finally { setBusy(false); }
  };
  return (
    <Sheet title="Yangi guruh" onClose={onClose}>
      <label className="t-foot muted" htmlFor="g-note">Guruh nomi</label>
      <input id="g-note" className="field solid" style={{ marginTop: 6 }} value={note} maxLength={80} autoFocus placeholder="Masalan: 11-A, Ali aka" onChange={(e) => setNote(e.target.value)} />
      <label className="t-foot muted" htmlFor="g-max" style={{ display: "block", marginTop: 14 }}>Joylar soni (nechta o'quvchi kira oladi)</label>
      <input id="g-max" className="field solid" style={{ marginTop: 6 }} inputMode="numeric" value={max} onChange={(e) => setMax(e.target.value.replace(/\D/g, "").slice(0, 4))} />
      {error && <p className="err t-foot" style={{ marginTop: 10 }}>{error}</p>}
      <div className="btn-row grp" style={{ marginTop: 18 }}>
        <button className="btn filled" disabled={busy || !note.trim() || !max} onClick={submit}>Yaratish</button>
      </div>
    </Sheet>
  );
}

/** Havola: to'liq ko'rinadi (qo'lda nusxa olish mumkin) + Telegram'da ulashish + nusxa. */
function LinkBox({ link, shareText, flash }: { link: string; shareText: string; flash: (t: string) => void }) {
  const share = () => {
    haptic.tap();
    const url = `https://t.me/share/url?url=${encodeURIComponent(link)}&text=${encodeURIComponent(shareText)}`;
    const w = tg();
    if (w?.openTelegramLink && w.initData) w.openTelegramLink(url);
    else window.open(url, "_blank");
  };
  const copy = async () => {
    haptic.select();
    try { await navigator.clipboard.writeText(link); flash("Nusxa olindi"); } catch { flash("Havolani bosib turib nusxa oling"); }
  };
  return (
    <>
      <div className="field solid" style={{ marginTop: 8, userSelect: "all", wordBreak: "break-all", fontSize: 14 }}>{link}</div>
      <div className="btn-row grp" style={{ marginTop: 10 }}>
        <button className="btn" onClick={share}><IconShare size={18} /> Ulashish</button>
        <button className="btn" onClick={copy}><IconLink size={18} /> Nusxa olish</button>
      </div>
    </>
  );
}

function GroupSheet({ g, onClose, onChange, flash, onResults }: { g: AdminGroup; onClose: () => void; onChange: (l: AdminGroup[]) => void; flash: (t: string) => void; onResults: () => void }) {
  const [note, setNote] = useState(g.note ?? "");
  const [max, setMax] = useState(String(g.maxUses));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sure, setSure] = useState<"" | "teacher" | "off">("");
  const dirty = note.trim() !== (g.note ?? "") || Number(max) !== g.maxUses;

  const run = async (f: () => Promise<{ groups: AdminGroup[] }>, done?: string) => {
    setBusy(true); setError("");
    try { onChange((await f()).groups); setSure(""); if (done) { haptic.success(); flash(done); } }
    catch (e: any) { setError(e.message); haptic.warn(); }
    finally { setBusy(false); }
  };

  return (
    <Sheet title={g.note || g.code} onClose={onClose}>
      <p className="t-foot muted" style={{ marginTop: 0 }}>Kod: <b>{g.code}</b> · {g.usedCount}/{g.maxUses} a'zo{g.disabled ? " · o'chirilgan" : ""}</p>
      {g.usedCount > 0 && (
        <div className="btn-row grp" style={{ marginTop: 12 }}>
          <button className="btn filled" onClick={() => { haptic.tap(); onResults(); }}>Natijalarni ko'rish</button>
        </div>
      )}

      {!g.disabled && (
        <section style={{ marginTop: 16 }}>
          <h3 className="section-h" style={{ margin: 0 }}>O'quvchilar uchun havola</h3>
          {g.link
            ? <LinkBox link={g.link} shareText="DARAJA — tarix fanidan mock imtihon. Kirish uchun havolani oching:" flash={flash} />
            : <p className="t-foot muted">Bot nomi aniqlanmadi. O'quvchilar botga shu kodni yuborishi mumkin: <b>{g.code}</b></p>}
        </section>
      )}

      <section style={{ marginTop: 22 }}>
        <h3 className="section-h" style={{ margin: 0 }}>O'qituvchi</h3>
        {g.teacher && (
          <div className="row" style={{ padding: "10px 0" }}>
            <span className="grow">{g.teacher.name}</span>
            {sure === "teacher"
              ? <button className="btn plain" style={{ color: "var(--red)" }} disabled={busy} onClick={() => run(() => api.removeGroupTeacher(g.code), "O'qituvchi olib tashlandi")}>Tasdiqlang</button>
              : <button className="btn plain" style={{ color: "var(--red)" }} onClick={() => { setSure("teacher"); setTimeout(() => setSure(""), 3000); }}>Olib tashlash</button>}
          </div>
        )}
        {g.teacherLink ? (
          <>
            <p className="t-foot muted" style={{ margin: "6px 0 0" }}>
              Shu havolani o'qituvchiga yuboring. U bossa, guruhga avtomatik biriktiriladi{g.teacher ? " (hozirgi o'qituvchi o'rniga)" : ""}. Havola bir marta ishlaydi.
            </p>
            <LinkBox link={g.teacherLink} shareText="DARAJA: o'qituvchi sifatida guruhingizni kuzatish uchun havolani oching:" flash={flash} />
            {!g.teacher && <button className="btn plain" style={{ marginTop: 6, color: "var(--red)" }} disabled={busy} onClick={() => run(() => api.removeGroupTeacher(g.code), "Havola bekor qilindi")}>Havolani bekor qilish</button>}
          </>
        ) : (
          !g.disabled && (
            <>
              {!g.teacher && <p className="t-foot muted" style={{ margin: "6px 0 0" }}>O'qituvchi guruh natijalari, zaif mavzular va uyga vazifalarni ilovada ko'radi.</p>}
              <div className="btn-row grp" style={{ marginTop: 10 }}>
                <button className="btn" disabled={busy} onClick={() => run(() => api.groupTeacherLink(g.code))}>
                  {g.teacher ? "Boshqa o'qituvchiga havola" : "O'qituvchi havolasini yaratish"}
                </button>
              </div>
            </>
          )
        )}
      </section>

      <section style={{ marginTop: 22 }}>
        <h3 className="section-h" style={{ margin: 0 }}>Sozlamalar</h3>
        <label className="t-foot muted" htmlFor="gs-note" style={{ display: "block", marginTop: 8 }}>Nomi</label>
        <input id="gs-note" className="field solid" style={{ marginTop: 6 }} value={note} maxLength={80} onChange={(e) => setNote(e.target.value)} />
        <label className="t-foot muted" htmlFor="gs-max" style={{ display: "block", marginTop: 12 }}>Joylar soni</label>
        <input id="gs-max" className="field solid" style={{ marginTop: 6 }} inputMode="numeric" value={max} onChange={(e) => setMax(e.target.value.replace(/\D/g, "").slice(0, 4))} />
        {dirty && (
          <div className="btn-row grp" style={{ marginTop: 12 }}>
            <button className="btn filled" disabled={busy || !note.trim() || !max} onClick={() => run(() => api.updateGroup(g.code, { note, maxUses: Number(max) }), "Saqlandi")}>Saqlash</button>
          </div>
        )}
      </section>

      {error && <p className="err t-foot" style={{ marginTop: 12 }}>{error}</p>}

      <div className="btn-row grp" style={{ marginTop: 22 }}>
        {g.disabled
          ? <button className="btn" disabled={busy} onClick={() => run(() => api.updateGroup(g.code, { disabled: false }), "Guruh qayta yoqildi")}>Qayta yoqish</button>
          : sure === "off"
            ? <button className="btn" style={{ color: "var(--red)" }} disabled={busy} onClick={() => run(() => api.updateGroup(g.code, { disabled: true }), "Guruh o'chirildi")}>Tasdiqlang: o'chirish</button>
            : <button className="btn" style={{ color: "var(--red)" }} onClick={() => { setSure("off"); setTimeout(() => setSure(""), 3000); }}>Guruhni o'chirish</button>}
      </div>
      {!g.disabled && <p className="t-foot muted" style={{ marginTop: 8 }}>O'chirilsa, havola orqali yangi o'quvchi kira olmaydi. Mavjud a'zolar va natijalar saqlanadi.</p>}
    </Sheet>
  );
}
