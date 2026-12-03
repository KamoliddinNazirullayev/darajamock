"use client";
import { useEffect, useState } from "react";
import { api, type Badge, type BadgesDto } from "@/lib/api-client";
import { haptic } from "@/lib/tg";
import { Sheet } from "./Sheet";

const fmt = (d: string) => new Date(d).toLocaleDateString("ru-RU", { day: "2-digit", month: "2-digit", year: "numeric" });

/** Profil: yutuqlar to'ri (olinganlari rangli, qolganlari kulrang + taraqqiyot). */
export function BadgesSection({ page = false }: { page?: boolean }) {
  const [d, setD] = useState<BadgesDto | null>(null);
  const [open, setOpen] = useState<Badge | null>(null);
  useEffect(() => {
    api.badges().then((r) => { setD(r); if (r.fresh.length) api.badgesSeen().catch(() => {}); }).catch(() => {});
  }, []);
  if (!d) return null;
  // olinganlar oldinda, qolganlari taraqqiyot bo'yicha
  const sorted = [...d.badges].sort((a, b) => Number(b.earned) - Number(a.earned) || b.progress / b.goal - a.progress / a.goal);
  return (
    <>
      <section className="section">
        <h2 className="section-h">{page ? `Olingan: ${d.earned} / ${d.total}` : `Yutuqlar · ${d.earned} / ${d.total}`}</h2>
        <div className="badge-grid">
          {sorted.map((b) => (
            <button key={b.id} className={`badge${b.earned ? " on" : ""}${d.fresh.includes(b.id) ? " fresh" : ""}`} onClick={() => { haptic.tap(); setOpen(b); }} aria-label={b.title}>
              <span className="b-emoji">{b.emoji}</span>
              <span className="b-title">{b.title}</span>
              {!b.earned && <span className="b-bar"><i style={{ width: `${(b.progress / b.goal) * 100}%` }} /></span>}
            </button>
          ))}
        </div>
      </section>
      {open && (
        <Sheet title={open.title} onClose={() => setOpen(null)}>
          <div className="badge-detail">
            <div className={`bd-emoji${open.earned ? "" : " off"}`}>{open.emoji}</div>
            <p className="t-sub">{open.desc}</p>
            {open.earned
              ? <p className="good-t" style={{ fontWeight: 600 }}>Olingan · {fmt(open.earnedAt!)}</p>
              : <>
                  <div className="b-bar big"><i style={{ width: `${(open.progress / open.goal) * 100}%` }} /></div>
                  <p className="muted t-foot">{open.progress} / {open.goal}</p>
                </>}
          </div>
        </Sheet>
      )}
    </>
  );
}

/** Bosh sahifa: yangi olingan yutuqlar (bir marta). */
export function NewBadgesBanner({ onOpen }: { onOpen: () => void }) {
  const [fresh, setFresh] = useState<Badge[]>([]);
  useEffect(() => {
    api.badges().then((r) => {
      const f = r.badges.filter((b) => r.fresh.includes(b.id));
      if (f.length) { setFresh(f); haptic.success(); }
    }).catch(() => {});
  }, []);
  if (!fresh.length) return null;
  const close = () => { setFresh([]); api.badgesSeen().catch(() => {}); };
  return (
    <div className="new-badges enter" role="status">
      <span className="nb-emoji">{fresh.slice(0, 3).map((b) => b.emoji).join("")}</span>
      <button className="grow nb-text" onClick={() => { haptic.tap(); onOpen(); }}>
        <b>{fresh.length === 1 ? "Yangi yutuq!" : `${fresh.length} ta yangi yutuq!`}</b>
        <span>{fresh.map((b) => b.title).join(", ")}</span>
      </button>
      <button className="nb-close" aria-label="Yopish" onClick={() => { haptic.select(); close(); }}>✕</button>
    </div>
  );
}
