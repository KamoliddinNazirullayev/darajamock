"use client";
import { useEffect, useMemo, useState } from "react";
import { api, type BozorDto } from "@/lib/api-client";
import { GIFT_CATEGORIES, type Gift, type GiftCategory, type Price } from "@/lib/bozor";
import { T } from "@/lib/i18n";
import { haptic } from "@/lib/tg";
import { LINKS, openTg } from "./Brand";
import { IconChevronLeft, IconLock } from "./icons";
import { CurrencyIcon, type CurrencyId } from "./Rating";
import { Sheet } from "./Sheet";

const ORDER: CurrencyId[] = ["kumush", "tilla", "olmos"];
const BOT = "https://t.me/darajamock_bot";

/** Narx belgilangan bo'lsagina ko'rsatiladi (hozircha narxsiz vitrina). */
function PriceTags({ price }: { price?: Price }) {
  const items = ORDER.filter((c) => price?.[c]);
  if (!items.length) return null;
  return (
    <span className="bz-price">
      {items.map((c, i) => (
        <span key={c}>{i > 0 && <em>+</em>}<CurrencyIcon c={c} size={15} /> {price![c]!.toLocaleString("ru-RU")}</span>
      ))}
    </span>
  );
}

const Stock = ({ g }: { g: Gift }) => (g.stock ? <span className="bz-stock">{T("{n} dona", { n: g.stock })}</span> : null);

/** Tanga qayerdan keladi — sovg'a oynasida o'quvchini o'qishga qaytaradi. */
const EARN: Array<{ c: CurrencyId; text: string }> = [
  { c: "olmos", text: "Imtihonda B+, A yoki A+ daraja" },
  { c: "olmos", text: "Haftalik reytingda 1–3-o'rin" },
  { c: "olmos", text: "Haftalik Rasch Mock'da qatnashish" },
  { c: "tilla", text: "Imtihon, kunlik test va 7 kunlik seriya" },
  { c: "kumush", text: "Mashq, kartochkalar va to'g'ri javoblar" },
];

function share() {
  haptic.tap();
  const text = T("Tarixdan milliy sertifikatga Daraja Mock'da tayyorlanaylik — tanga yig'ib, sovg'alar yutamiz!");
  openTg(`https://t.me/share/url?url=${encodeURIComponent(BOT)}&text=${encodeURIComponent(text)}`);
}

/**
 * Bozor: tangalarni sovg'aga almashtirish. Hozircha yopiq ("Tez orada", 5 000 foydalanuvchidan keyin) —
 * sovg'alar vitrinasi ko'rinadi, olib bo'lmaydi. Admin shu sahifada ochadi/yopadi.
 */
export function BozorView({ onBack, isAdmin }: { onBack: () => void; isAdmin?: boolean }) {
  const [d, setD] = useState<BozorDto | null>(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [cat, setCat] = useState<GiftCategory | "all">("all");
  const [open, setOpen] = useState<Gift | null>(null);
  useEffect(() => { api.bozor().then(setD).catch((e) => setErr(e?.message ?? T("Xatolik"))); }, []);

  const toggle = async () => {
    if (!d) return;
    setBusy(true);
    try { const r = await api.setBozorOpen(!d.open); setD({ ...d, open: r.open }); haptic.success(); }
    catch (e: any) { setErr(e?.message ?? T("Xatolik")); }
    finally { setBusy(false); }
  };

  const hero = d?.gifts.find((g) => g.featured) ?? null;
  const cats = useMemo(() => GIFT_CATEGORIES.filter((c) => d?.gifts.some((g) => g.category === c.id)), [d]);
  const list = (d?.gifts ?? []).filter((g) => g !== hero && (cat === "all" || g.category === cat));
  const show = (g: Gift) => { haptic.select(); setOpen(g); };
  const pct = d ? Math.min(100, Math.round((d.users / d.goal) * 100)) : 0;

  return (
    <main className="screen enter">
      <button className="btn plain back-btn" style={{ marginLeft: -8 }} onClick={() => { haptic.select(); onBack(); }}><IconChevronLeft size={20} />{T("Orqaga")}</button>
      <h1 className="t-large">{T("Bozor")}</h1>
      <p className="t-sub muted" style={{ margin: "4px 0 0" }}>{T("Kumush, Tilla va Olmos yig'ing — ularni haqiqiy sovg'alarga almashtirasiz.")}</p>

      {d && (
        <section className="bz-wallet" aria-label={T("Hamyon")}>
          {ORDER.map((c) => <span key={c}><CurrencyIcon c={c} size={18} /> <b>{d.balance[c].toLocaleString("ru-RU")}</b></span>)}
        </section>
      )}

      {err && <p className="section-f err">{err}</p>}
      {!d && !err && <div className="spinner" style={{ margin: "32px auto" }} />}

      {d && !d.open && (
        <section className="bz-lock">
          <div className="bz-lock-row">
            <div className="bz-lock-ic"><IconLock size={20} /></div>
            <div className="grow">
              <b>{T("{n} o'quvchida ochiladi", { n: d.goal.toLocaleString("ru-RU") })}</b>
              <span>{T("Tangalaringiz saqlanadi — hozirdan yig'ib boring.")}</span>
            </div>
          </div>
          <div className="bar bz-bar"><i style={{ width: `${Math.max(pct, 2)}%` }} /></div>
          <div className="bz-lock-foot">
            <span>{T("{a} / {b} o'quvchi", { a: d.users.toLocaleString("ru-RU"), b: d.goal.toLocaleString("ru-RU") })}</span>
            <button className="btn plain small" onClick={share}>{T("Do'stlarni taklif qilish")}</button>
          </div>
        </section>
      )}

      {d && hero && (
        <button className="bz-hero" onClick={() => show(hero)}>
          <span className="bz-tag">🏆 {T("Bosh sovrin")}{hero.stock ? ` · ${T("{n} dona", { n: hero.stock })}` : ""}</span>
          <img src={hero.image} alt="" className="bz-hero-img" />
          <b className="bz-hero-t">{T(hero.title)}</b>
          <span className="bz-hero-s">{T(hero.text)}</span>
          <PriceTags price={hero.price} />
          {!d.open && <span className="bz-soon"><IconLock size={13} /> {T("Tez orada")}</span>}
        </button>
      )}

      {d && (
        <section className="section">
          <div className="bz-cats" role="tablist">
            <button role="tab" aria-selected={cat === "all"} className={cat === "all" ? "on" : ""} onClick={() => { haptic.select(); setCat("all"); }}>{T("Hammasi")}</button>
            {cats.map((c) => (
              <button key={c.id} role="tab" aria-selected={cat === c.id} className={cat === c.id ? "on" : ""} onClick={() => { haptic.select(); setCat(c.id); }}>{T(c.label)}</button>
            ))}
          </div>
          <div className={`bz-grid${d.open ? "" : " locked"}`}>
            {list.map((g) => (
              <button key={g.id} className="bz-card" onClick={() => show(g)}>
                <span className="bz-img"><img src={g.image} alt="" loading="lazy" /></span>
                <b>{T(g.title)}</b>
                <PriceTags price={g.price} />
                <span className="bz-meta">
                  {d.open ? <Stock g={g} /> : <span className="bz-soon"><IconLock size={12} /> {T("Tez orada")}</span>}
                </span>
              </button>
            ))}
          </div>
          <p className="section-f">{T("Rasmlar namunaviy. Sovg'alar ro'yxati va shartlar ochilishda e'lon qilinadi.")}</p>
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

      {open && d && (
        <Sheet title={T(open.title)} onClose={() => setOpen(null)}>
          <div className="bz-sheet">
            <div className="bz-sheet-img"><img src={open.image} alt="" /></div>
            <p className="bz-sheet-text">{T(open.text)}</p>
            <div className="bz-sheet-meta">
              {open.featured && <span className="bz-tag">🏆 {T("Bosh sovrin")}</span>}
              <Stock g={open} />
              <PriceTags price={open.price} />
            </div>
            <h3 className="section-h" style={{ margin: "16px 0 8px" }}>{T("Tangalarni qanday yig'aman?")}</h3>
            <div className="group">
              {EARN.map((e) => (
                <div key={e.text} className="row"><CurrencyIcon c={e.c} size={18} /><span className="grow">{T(e.text)}</span></div>
              ))}
            </div>
            {d.open ? (
              <button className="btn filled large" style={{ width: "100%", marginTop: 16 }} onClick={() => { haptic.tap(); openTg(LINKS.support); }}>{T("Olish uchun yozish")}</button>
            ) : (
              <p className="section-f" style={{ textAlign: "center", marginTop: 14 }}><IconLock size={13} /> {T("Bozor {n} o'quvchida ochiladi. Tangalaringiz saqlanadi.", { n: d.goal.toLocaleString("ru-RU") })}</p>
            )}
          </div>
        </Sheet>
      )}
    </main>
  );
}
