"use client";
import { useEffect, useState } from "react";
import { api, type GuideSection } from "@/lib/api-client";
import { haptic, tg } from "@/lib/tg";
import { T } from "@/lib/i18n";
import { IconChevronLeft, IconDoc } from "./icons";
import { EmptyState } from "./Empty";

type State = "busy" | "sent" | "error";
const size = (kb: number | null) => (kb == null ? "" : kb >= 1024 ? `${(kb / 1024).toFixed(1)} MB` : `${kb} KB`);

/**
 * Qo'llanmalar: o'qituvchilar tayyorlagan PDF'lar (yilnomalar, shaxslar…), bo'limlar bo'yicha.
 * Telegram ichida — fayl botga yuboriladi (Mini App'da yuklab olish ishonchsiz), brauzerda — yuklab olinadi.
 */
export function GuidesView({ onBack }: { onBack: () => void }) {
  const [sections, setSections] = useState<GuideSection[] | null>(null);
  const [error, setError] = useState("");
  const [state, setState] = useState<Record<string, State>>({});
  const [msg, setMsg] = useState("");
  useEffect(() => { api.guides().then((r) => setSections(r.sections)).catch((e) => setError(e.message)); }, []);

  const inTelegram = !!tg()?.initData;
  const ready = sections?.reduce((t, s) => t + s.items.filter((i) => i.available).length, 0) ?? 0;
  const planned = sections?.reduce((t, s) => t + s.items.length, 0) ?? 0;

  const get = async (id: string, title: string) => {
    if (state[id] === "busy") return;
    haptic.tap(); setMsg("");
    setState((s) => ({ ...s, [id]: "busy" }));
    try {
      if (inTelegram) await api.sendGuide(id);
      else await api.downloadGuide(id, `${title}.pdf`);
      haptic.success();
      setState((s) => ({ ...s, [id]: "sent" }));
    } catch (e: any) {
      haptic.warn();
      setMsg(e.message);
      setState((s) => ({ ...s, [id]: "error" }));
    }
  };

  return (
    <main className="screen enter">
      <button className="btn plain back-btn" style={{ marginLeft: -8 }} onClick={onBack}><IconChevronLeft size={20} />{T("Orqaga")}</button>
      <h1 className="t-large">{T("Qo'llanmalar")}</h1>
      <p className="t-sub muted" style={{ margin: "4px 0 0" }}>
        {inTelegram ? T("Foydali PDF qo'llanmalar: yilnomalar, shaxslar va boshqalar. Tanlangan fayl botga yuboriladi.") : T("Foydali PDF qo'llanmalar: yilnomalar, shaxslar va boshqalar.")}
      </p>
      {error && <p className="err t-foot" style={{ marginTop: 12 }}>{error}</p>}
      {msg && <p className="err t-foot" style={{ marginTop: 12 }}>{msg}</p>}
      {!sections && !error && <div className="spinner" style={{ margin: "40px auto" }} />}

      {sections && ready === 0 && (
        <EmptyState card icon={<IconDoc />} tone="blue" title="Qo'llanmalar tayyorlanmoqda"
          text="Yilnomalar, tarixiy shaxslar va boshqa qo'llanmalar shu yerda PDF ko'rinishida chiqadi. Tez orada!" />
      )}

      {sections?.map((s) => (
        <section className="section" key={s.id}>
          <h2 className="section-h">{s.title}</h2>
          <div className="group">
            {s.items.length === 0 && (
              <div className="row"><span className="grow t-sub muted">{T("Tez orada qo'shiladi")}</span></div>
            )}
            {s.items.map((it) => {
              const st = state[it.id];
              const sub = !it.available ? T("Tez orada")
                : st === "busy" ? T("Tayyorlanmoqda…")
                : st === "sent" ? (inTelegram ? T("Botga yuborildi ✓ — chatni oching") : T("Yuklab olindi ✓"))
                : [it.description, size(it.sizeKb)].filter(Boolean).join(" · ");
              return (
                <button key={it.id} className="row with-icon" disabled={!it.available || st === "busy"} style={!it.available ? { opacity: .55 } : undefined}
                  onClick={() => get(it.id, it.title)}>
                  <span className={`tile ${it.available ? "bg-red" : "bg-blue"}`}><IconDoc /></span>
                  <span className="grow">
                    <span style={{ display: "block" }}>{it.title}</span>
                    <span className="t-foot muted">{sub}</span>
                  </span>
                  {it.available ? <span className="pill-btn">{inTelegram ? T("Olish") : T("Yuklab olish")}</span> : <span className="t-foot muted">PDF</span>}
                </button>
              );
            })}
          </div>
        </section>
      ))}

      {sections && planned > 0 && ready < planned && (
        <p className="section-f">{T("Tayyor: {n} / {total}. Qolganlari tez orada qo'shiladi.", { n: ready, total: planned })}</p>
      )}
    </main>
  );
}
