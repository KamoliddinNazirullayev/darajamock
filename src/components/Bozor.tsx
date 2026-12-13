"use client";
import { useEffect, useState } from "react";
import { api, type BozorDto } from "@/lib/api-client";
import type { Gift, Price } from "@/lib/bozor";
import { T } from "@/lib/i18n";
import { haptic } from "@/lib/tg";
import { LINKS, openTg } from "./Brand";
import { IconChevronLeft, IconLock } from "./icons";
import { CurrencyIcon, type CurrencyId } from "./Rating";

const ORDER: CurrencyId[] = ["kumush", "tilla", "olmos"];

function PriceTags({ price }: { price: Price }) {
  return (
    <span className="bz-price">
      {ORDER.filter((c) => price[c]).map((c, i) => (
        <span key={c}>{i > 0 && <em>+</em>}<CurrencyIcon c={c} size={15} /> {price[c]!.toLocaleString("ru-RU")}</span>
      ))}
    </span>
  );
}

const enough = (g: Gift, b: BozorDto["balance"]) => ORDER.every((c) => (g.price[c] ?? 0) <= b[c]);

/**
 * Bozor: tangalarni sovg'aga almashtirish. Hozircha yopiq ("Tez orada", 5 000 foydalanuvchidan keyin) —
 * ro'yxat va narxlar ko'rinadi, olib bo'lmaydi. Admin shu sahifada ochadi/yopadi.
 */
export function BozorView({ onBack, isAdmin }: { onBack: () => void; isAdmin?: boolean }) {
  const [d, setD] = useState<BozorDto | null>(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => { api.bozor().then(setD).catch((e) => setErr(e?.message ?? T("Xatolik"))); }, []);

  const toggle = async () => {
    if (!d) return;
    setBusy(true);
    try { const r = await api.setBozorOpen(!d.open); setD({ ...d, open: r.open }); haptic.success(); }
    catch (e: any) { setErr(e?.message ?? T("Xatolik")); }
    finally { setBusy(false); }
  };

  const pct = d ? Math.min(100, Math.round((d.users / d.goal) * 100)) : 0;
  return (
    <main className="screen enter">
      <button className="btn plain back-btn" style={{ marginLeft: -8 }} onClick={() => { haptic.select(); onBack(); }}><IconChevronLeft size={20} />{T("Orqaga")}</button>
      <h1 className="t-large">{T("Bozor")}</h1>
      <p className="t-sub muted" style={{ margin: "4px 0 0" }}>{T("Yig'gan Kumush, Tilla va Olmosingizni sovg'alarga almashtiring.")}</p>

      {d && (
        <section className="bz-wallet">
          {ORDER.map((c) => <span key={c}><CurrencyIcon c={c} size={18} /> <b>{d.balance[c].toLocaleString("ru-RU")}</b></span>)}
        </section>
      )}

      {d && !d.open && (
        <section className="bz-lock">
          <div className="bz-lock-ic"><IconLock size={22} /></div>
          <div className="grow">
            <b>{T("Tez orada ochiladi")}</b>
            <span>{T("Bozor {n} foydalanuvchiga yetganimizda ochiladi. Hozircha tangalarni yig'ib boring — ular yo'qolmaydi.", { n: d.goal.toLocaleString("ru-RU") })}</span>
            <div className="bar bz-bar"><i style={{ width: `${pct}%` }} /></div>
            <span className="t-foot muted">{T("{a} / {b} foydalanuvchi", { a: d.users.toLocaleString("ru-RU"), b: d.goal.toLocaleString("ru-RU") })}</span>
          </div>
        </section>
      )}

      {err && <p className="section-f err">{err}</p>}
      {!d && !err && <div className="spinner" style={{ margin: "32px auto" }} />}

      {d && (
        <section className="section">
          <h2 className="section-h">{T("Sovg'alar")}</h2>
          <div className={`bz-grid${d.open ? "" : " locked"}`}>
            {d.gifts.map((g) => (
              <div key={g.id} className="bz-card">
                <span className="bz-emoji" aria-hidden="true">{g.emoji}</span>
                <b>{T(g.title)}</b>
                <span className="t-foot muted">{T(g.text)}</span>
                <PriceTags price={g.price} />
                {d.open ? (
                  <button className="btn filled small" disabled={!enough(g, d.balance)} onClick={() => { haptic.tap(); openTg(LINKS.support); }}>
                    {enough(g, d.balance) ? T("Olish") : T("Yetarli emas")}
                  </button>
                ) : (
                  <span className="bz-soon"><IconLock size={13} /> {T("Tez orada")}</span>
                )}
              </div>
            ))}
          </div>
          <p className="section-f">{d.open ? T("Sovg'ani olish uchun yordam xizmatiga yozing — tangalar tekshirilib, sovg'a yuboriladi.") : T("Sovg'alar va narxlar namunaviy — ochilishda o'zgarishi mumkin.")}</p>
        </section>
      )}

      {d && isAdmin && (
        <section className="section">
          <h2 className="section-h">{T("Admin")}</h2>
          <div className="group">
            <div className="row">
              <span className="grow">{d.open ? T("Bozor ochiq — hamma ko'radi") : T("Bozor yopiq (Tez orada)")}</span>
              <button className="btn small" disabled={busy} onClick={toggle}>{d.open ? T("Yopish") : T("Ochish")}</button>
            </div>
          </div>
        </section>
      )}
    </main>
  );
}
