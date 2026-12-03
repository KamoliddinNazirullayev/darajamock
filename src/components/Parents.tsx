"use client";
import { useEffect, useState } from "react";
import { api, type ParentsDto } from "@/lib/api-client";
import { haptic, tg } from "@/lib/tg";
import { IconChevronRight, IconShare } from "./icons";
import { Sheet } from "./Sheet";

const fmt = (d: string) => new Date(d).toLocaleDateString("ru-RU", { day: "2-digit", month: "2-digit", year: "numeric" });

/** Profil: ota-onani bot hisobotiga ulash (havola), ulanganlar ro'yxati va uzish. */
export function ParentsSection() {
  const [d, setD] = useState<ParentsDto | null>(null);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const [confirm, setConfirm] = useState<number | null>(null);
  useEffect(() => { api.parents().then(setD).catch(() => {}); }, []);

  const run = async (f: () => Promise<ParentsDto>) => {
    setBusy(true); setError("");
    try { setD(await f()); } catch (e: any) { setError(e.message); } finally { setBusy(false); }
  };
  const share = async () => {
    if (!d?.link) return;
    haptic.tap();
    const text = "Mening DARAJA (tarix mock imtihoni) haftalik hisobotimni kuzatish uchun shu havolani oching:";
    const url = `https://t.me/share/url?url=${encodeURIComponent(d.link)}&text=${encodeURIComponent(text)}`;
    const w = tg();
    if (w?.openTelegramLink && w.initData) return w.openTelegramLink(url);
    try { await navigator.clipboard.writeText(d.link); setCopied(true); } catch { window.open(url, "_blank"); }
  };

  return (
    <>
      <section className="section">
        <h2 className="section-h">Ota-ona hisoboti</h2>
        <div className="group">
          <button className="row with-icon" onClick={() => { haptic.tap(); setOpen(true); }}>
            <span className="tile bg-green">👨‍👩‍👦</span>
            <span className="grow">
              <span style={{ display: "block" }}>{d?.parents.length ? `Ulangan: ${d.parents.map((p) => p.name).join(", ")}` : "Ota-onani ulash"}</span>
              <span className="t-foot muted">Har yakshanba botga haftalik hisobot</span>
            </span>
            <IconChevronRight className="chev" size={18} />
          </button>
        </div>
      </section>

      {open && (
        <Sheet title="Ota-ona hisoboti" onClose={() => { setOpen(false); setConfirm(null); setCopied(false); }}>
          <p className="t-sub" style={{ marginTop: 0 }}>
            Ota-onangiz botda har yakshanba hisobot oladi: mock imtihon ballari, kunlik test faolligi, kuchli va zaif mavzular.
            Javoblaringiz va boshqa shaxsiy ma&apos;lumot yuborilmaydi. Istalgan vaqtda uzishingiz mumkin.
          </p>

          {d && d.parents.length > 0 && (
            <div className="group" style={{ marginTop: 12 }}>
              {d.parents.map((p) => (
                <div className="row" key={p.id}>
                  <span className="grow">
                    <span style={{ display: "block" }}>{p.name}</span>
                    <span className="t-foot muted">{fmt(p.since)} dan</span>
                  </span>
                  {confirm === p.id
                    ? <button className="btn small danger" disabled={busy} onClick={() => run(() => api.removeParent(p.id)).then(() => setConfirm(null))}>Tasdiqlang</button>
                    : <button className="btn small" onClick={() => { haptic.select(); setConfirm(p.id); }}>Uzish</button>}
                </div>
              ))}
            </div>
          )}

          {d && d.parents.length < d.max && (
            d.code ? (
              <div className="parent-link">
                <div className="t-foot muted">Havola {fmt(d.code.expiresAt)} gacha amal qiladi</div>
                {d.link
                  ? <div className="pl-url">{d.link.replace("https://", "")}</div>
                  : <div className="pl-url">Botga yuboring: {d.startCommand}</div>}
                <div className="btn-row">
                  <button className="btn filled" disabled={!d.link} onClick={share}><IconShare size={18} />{copied ? "Nusxalandi ✓" : "Yuborish"}</button>
                  <button className="btn" disabled={busy} onClick={() => { haptic.tap(); run(api.parentCode); setCopied(false); }}>Yangi havola</button>
                </div>
              </div>
            ) : (
              <button className="btn filled block" style={{ marginTop: 16 }} disabled={busy} onClick={() => { haptic.tap(); run(api.parentCode); }}>
                {busy ? "…" : "Havola yaratish"}
              </button>
            )
          )}
          {d && d.parents.length >= d.max && <p className="section-f">Ko&apos;pi bilan {d.max} ta ota-ona ulash mumkin.</p>}
          {error && <p className="err t-foot">{error}</p>}
        </Sheet>
      )}
    </>
  );
}
