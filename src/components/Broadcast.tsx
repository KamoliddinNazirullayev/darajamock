"use client";
import { useEffect, useRef, useState } from "react";
import { api, type AdminBroadcastDto, type BroadcastList, type BroadcastMedia } from "@/lib/api-client";
import { haptic } from "@/lib/tg";
import { LINKS, openTg } from "./Brand";
import { IconChevronLeft } from "./icons";
import { Sheet, Toast } from "./Sheet";
import { EmptyState } from "./Empty";
import { SURVEYS } from "@/lib/survey";

/**
 * Ommaviy bot xabari (admin, o'zbekcha). Qoralama → o'zingizga sinov → hammaga yuborish.
 * Yuborish partiyalab: sahifa ochiq turganda `pump` takror chaqiriladi; yopilsa — qaytib ochilganda davom etadi.
 */

type Audience = "all" | "registered" | "beta";
const AUD_LABEL: Record<Audience, string> = { all: "Hamma", registered: "Anketa to'ldirganlar", beta: "Sinov guruhi" };
const STATUS: Record<AdminBroadcastDto["status"], { label: string; cls: string }> = {
  draft: { label: "Qoralama", cls: "st-draft" },
  sending: { label: "Yuborilmoqda", cls: "st-sched" },
  done: { label: "Yuborildi", cls: "st-live" },
  cancelled: { label: "To'xtatildi", cls: "st-ended" },
};
const LIMIT = { text: 4096, caption: 1024, button: 40 };

const fmt = (iso: string) =>
  new Date(iso).toLocaleString("ru-RU", { timeZone: "Asia/Tashkent", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });

/** Rasm: eni ≤ 1280 px, JPEG (Telegram sendPhoto uchun). */
async function shrink(file: File): Promise<string> {
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, 1280 / bmp.width);
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * scale); c.height = Math.round(bmp.height * scale);
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, c.width, c.height); // shaffof PNG qora bo'lib qolmasin
  ctx.drawImage(bmp, 0, 0, c.width, c.height);
  let url = c.toDataURL("image/jpeg", 0.86);
  for (let q = 0.75; url.length > 1_300_000 && q > 0.3; q -= 0.15) url = c.toDataURL("image/jpeg", q);
  return url;
}

const secs = (n?: number) => (n ? `${Math.floor(n / 60)}:${String(n % 60).padStart(2, "0")}` : "");
const MEDIA_LABEL: Record<BroadcastMedia["type"], string> = { video: "Video (reels)", video_note: "Dumaloq video" };

/** Video joyi (Telegram file_id — ilovada ko'rib bo'lmaydi, sinov botda ko'riladi). */
function MediaBox({ m }: { m: BroadcastMedia }) {
  const round = m.type === "video_note";
  return (
    <div className={`bc-media${round ? " round" : ""}`}>
      <span className="bc-play">▶</span>
      <span className="bc-media-meta">{MEDIA_LABEL[m.type]}{m.duration ? ` · ${secs(m.duration)}` : ""}</span>
    </div>
  );
}

/** Telegram xabariga o'xshash ko'rinish. */
function Bubble({ text, image, media, button }: { text: string; image: string | null; media?: BroadcastMedia | null; button: string | null }) {
  // dumaloq video: alohida, matn (bo'lsa) — keyingi xabar
  if (media?.type === "video_note") {
    return (
      <div>
        <MediaBox m={media} />
        {(text || button) && (
          <div className="bc-bubble" style={{ marginTop: 8 }}>
            {text && <div className="bc-text">{text}</div>}
            {button && <div className="bc-btn" style={text ? undefined : { marginTop: 8 }}>{button}</div>}
          </div>
        )}
      </div>
    );
  }
  return (
    <div className="bc-bubble">
      {media && <MediaBox m={media} />}
      {!media && image && <img src={image} alt="" />}
      {(text || !media) && <div className="bc-text">{text || <span className="muted">Matn…</span>}</div>}
      {button && <div className="bc-btn" style={text ? undefined : { marginTop: 8 }}>{button}</div>}
    </div>
  );
}

function Progress({ b }: { b: AdminBroadcastDto }) {
  const done = b.sent + b.failed + b.blocked;
  const pct = b.total ? Math.min(100, Math.round((done / b.total) * 100)) : 0;
  return (
    <div style={{ marginTop: 8 }}>
      {b.status === "sending" && <div className="bar bc-bar"><i style={{ width: `${pct}%` }} /></div>}
      <p className="t-foot muted" style={{ margin: "6px 0 0" }}>
        Yetkazildi {b.sent} / {b.total}{b.blocked ? ` · botni bloklagan ${b.blocked}` : ""}{b.failed ? ` · xato ${b.failed}` : ""}
      </p>
    </div>
  );
}

export function BroadcastAdminView({ onBack }: { onBack: () => void }) {
  const [data, setData] = useState<BroadcastList | null>(null);
  const [error, setError] = useState("");
  const [edit, setEdit] = useState<AdminBroadcastDto | "new" | null>(null);
  const [toast, setToast] = useState("");
  const flash = (t: string) => { setToast(t); setTimeout(() => setToast(""), 2200); };
  const load = () => api.adminBroadcasts().then(setData).catch((e) => setError(e.message));
  useEffect(() => { void load(); }, []);

  // yuborilayotgan xabar: sahifa ochiq turganda navbatdagi qismlarni yuboramiz
  const sending = data?.items.find((b) => b.status === "sending");
  const alive = useRef(true);
  useEffect(() => () => { alive.current = false; }, []);
  useEffect(() => {
    if (!sending) return;
    let stop = false;
    const tick = async () => {
      try {
        const b = sending.running
          ? (await new Promise((r) => setTimeout(r, 3000)), await api.broadcastAction(sending.id, "pump"))
          : await api.broadcastAction(sending.id, "pump");
        if (stop || !alive.current) return;
        setData((d) => (d ? { ...d, items: d.items.map((x) => (x.id === b.id ? b : x)) } : d));
        if (b.status === "done") { haptic.success(); flash("Xabar hammaga yuborildi"); }
      } catch (e: any) {
        if (!stop) setError(e.message);
      }
    };
    void tick();
    return () => { stop = true; };
  }, [sending]);

  return (
    <main className="screen enter">
      <button className="btn plain back-btn" style={{ marginLeft: -8 }} onClick={onBack}><IconChevronLeft size={20} />Profil</button>
      <h1 className="t-large">Xabar yuborish</h1>
      <p className="t-sub muted" style={{ margin: "4px 0 0" }}>
        Bot orqali o'quvchilarga yangilik. Avval o'zingizga sinov yuboring, keyin hammaga.
      </p>
      {data && (
        <p className="t-foot muted" style={{ margin: "8px 0 0" }}>
          Hamma: <b>{data.counts.all}</b> · Anketa to'ldirganlar: <b>{data.counts.registered}</b> · Sinov guruhi: <b>{data.counts.beta}</b>
          <br />Botni bloklaganlar hisobga olinmaydi.
        </p>
      )}
      {error && <p className="err t-foot" style={{ marginTop: 12 }}>{error}</p>}
      <div className="btn-row grp" style={{ marginTop: 16 }}>
        <button className="btn filled" disabled={!!sending} onClick={() => { haptic.tap(); setEdit("new"); }}>+ Yangi xabar</button>
      </div>

      {!data && !error && <div className="spinner" style={{ margin: "32px auto" }} />}
      {data && !data.items.length && (
        <EmptyState card icon="✉️" title="Hali xabar yo'q" text="Yangi mock, funksiya yoki aksiya haqida botga /start bosgan hammaga xabar yuboring."
          steps={["Matn yozing, xohlasangiz rasm, video yoki dumaloq video va tugma qo'shing", "\"Menga sinov\" — xabar qanday ko'rinishini botda tekshiring", "\"Hammaga yuborish\" — partiyalab yuboriladi"]} />
      )}
      {data && data.items.length > 0 && (
        <div className="ann-admin-list">
          {data.items.map((b) => (
            <button key={b.id} type="button" className="ann-admin-item" onClick={() => { haptic.tap(); setEdit(b); }}>
              <div className="ann-admin-preview"><Bubble text={b.text.length > 280 ? `${b.text.slice(0, 280)}…` : b.text} image={b.image} media={b.media} button={b.buttonText} /></div>
              <div className="ann-admin-meta t-foot">
                <span className={`ann-st ${STATUS[b.status].cls}`}>{STATUS[b.status].label}</span>
                <span className="muted">{AUD_LABEL[b.audience]} · {fmt(b.startedAt ?? b.createdAt)}</span>
              </div>
              {b.status !== "draft" && <Progress b={b} />}
            </button>
          ))}
        </div>
      )}
      {edit && data && (
        <EditSheet
          b={edit === "new" ? null : data.items.find((x) => x.id === edit.id) ?? edit}
          counts={data.counts}
          onClose={() => setEdit(null)}
          onList={(l) => setData(l)}
          onMessage={flash}
        />
      )}
      {toast && <Toast text={toast} />}
    </main>
  );
}

type LinkKind = "none" | "app" | "channel" | "url" | `survey:${string}`;
const linkKind = (u: string | null): LinkKind =>
  (!u ? "none" : u === "app" ? "app" : u.startsWith("survey:") ? (u as LinkKind) : u === LINKS.channel ? "channel" : "url");

function EditSheet({ b, counts, onClose, onList, onMessage }: {
  b: AdminBroadcastDto | null; counts: BroadcastList["counts"]; onClose: () => void; onList: (l: BroadcastList) => void; onMessage: (t: string) => void;
}) {
  const [id, setId] = useState<number | null>(b?.id ?? null);
  const [text, setText] = useState(b?.text ?? "");
  const [image, setImage] = useState<string | null>(b?.image ?? null);
  const [media, setMedia] = useState<BroadcastMedia | null>(b?.media ?? null);
  const [kind, setKind] = useState<"none" | "image" | "video">(b?.media ? "video" : b?.image ? "image" : "none");
  const [lk, setLk] = useState<LinkKind>(linkKind(b?.buttonUrl ?? null));
  const [url, setUrl] = useState(b?.buttonUrl && linkKind(b.buttonUrl) === "url" ? b.buttonUrl : "https://");
  const [btn, setBtn] = useState(b?.buttonText ?? "Ilovani ochish");
  const [showRu, setShowRu] = useState(!!(b?.textRu || b?.buttonTextRu));
  const [textRu, setTextRu] = useState(b?.textRu ?? "");
  const [btnRu, setBtnRu] = useState(b?.buttonTextRu ?? "Открыть приложение");
  const [audience, setAudience] = useState<Audience>(b?.audience ?? "all");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [confirm, setConfirm] = useState(false);
  const [sure, setSure] = useState(false);

  const readOnly = !!b && b.status !== "draft";
  const img = kind === "image" ? image : null;
  const vid = kind === "video" ? media : null;
  const max = img || vid?.type === "video" ? LIMIT.caption : LIMIT.text;
  const canSave = !!text.trim() || !!vid;
  const buttonUrl = lk === "none" ? null : lk === "app" || lk.startsWith("survey:") ? lk : lk === "channel" ? LINKS.channel : url.trim();
  const payload = () => ({
    text, textRu: showRu ? textRu : null, image: img, media: vid, buttonUrl,
    buttonText: buttonUrl ? btn : null, buttonTextRu: showRu && buttonUrl ? btnRu : null, audience,
  });

  /** saqlaydi (yangi bo'lsa yaratadi) va id ni qaytaradi */
  const save = async () => {
    if (id) { onList(await api.updateBroadcast(id, payload())); return id; }
    const r = await api.createBroadcast(payload());
    setId(r.id); onList(r);
    return r.id;
  };
  const run = async (fn: () => Promise<void>) => {
    setBusy(true); setError("");
    try { await fn(); } catch (e: any) { setError(e.message); haptic.warn(); } finally { setBusy(false); }
  };

  const pick = async (f: File | undefined) => {
    if (!f) return;
    setError("");
    try { setImage(await shrink(f)); } catch { setError("Rasmni o'qib bo'lmadi"); }
  };

  /** botga oxirgi yuborilgan video / dumaloq videoni oladi */
  const attach = () => run(async () => {
    const r = await api.broadcastMedia();
    if (!r.media) throw new Error("Botda video topilmadi. Avval videoni @darajamock_bot ga yuboring");
    setMedia(r.media); haptic.success();
  });

  const label = (t: string, htmlFor?: string) => <label className="t-foot muted" htmlFor={htmlFor} style={{ display: "block", marginTop: 14 }}>{t}</label>;

  if (readOnly && b) {
    return (
      <Sheet title="Xabar" onClose={onClose}>
        <Bubble text={b.text} image={b.image} media={b.media} button={b.buttonText} />
        <p className="t-foot muted" style={{ marginTop: 10 }}>{AUD_LABEL[b.audience]} · {STATUS[b.status].label}{b.finishedAt ? ` · ${fmt(b.finishedAt)}` : ""}</p>
        <Progress b={b} />
        {b.status === "sending" && (
          <>
            <p className="t-foot muted" style={{ marginTop: 10 }}>Yuborish shu sahifa ochiq turganda davom etadi. Yopsangiz — qaytib ochganingizda davom etadi.</p>
            <div className="btn-row grp" style={{ marginTop: 12 }}>
              <button className="btn" disabled={busy} onClick={() => run(async () => { await api.broadcastAction(b.id, "cancel"); onList(await api.adminBroadcasts()); onMessage("To'xtatildi"); })}>To'xtatish</button>
            </div>
          </>
        )}
        {b.status !== "sending" && (
          <div className="btn-row grp" style={{ marginTop: 14 }}>
            <button className="btn plain" style={{ color: "var(--red)" }} disabled={busy} onClick={() => run(async () => { onList(await api.deleteBroadcast(b.id)); onClose(); })}>Ro'yxatdan o'chirish</button>
          </div>
        )}
        {error && <p className="err t-foot" style={{ marginTop: 12 }}>{error}</p>}
      </Sheet>
    );
  }

  return (
    <Sheet title={id ? "Xabarni tahrirlash" : "Yangi xabar"} onClose={onClose}>
      <Bubble text={text} image={img} media={vid} button={buttonUrl ? btn : null} />

      {label(`Matn · ${text.length}/${max}`, "bc-text")}
      <textarea id="bc-text" className="field solid" rows={6} style={{ marginTop: 6 }} value={text} maxLength={max}
        placeholder="Masalan: Shanba kuni 20:00 da Rasch Mock! Ro'yxatdan o'tish — 18:00 gacha." onChange={(e) => setText(e.target.value)} />
      {max === LIMIT.caption && text.length > LIMIT.caption && <p className="err t-foot">Rasm yoki videoli xabarda matn 1024 belgidan oshmasin.</p>}
      {vid?.type === "video_note" && <p className="t-foot muted" style={{ margin: "6px 0 0" }}>Dumaloq videoga matn yozib bo'lmaydi — matn (bo'lsa) undan keyin alohida xabar bo'lib boradi. Matnsiz ham yuborsa bo'ladi.</p>}

      {label("Rasm yoki video (ixtiyoriy)")}
      <div className="segmented" role="radiogroup" style={{ marginTop: 6 }}>
        {([["none", "Yo'q"], ["image", "Rasm"], ["video", "Video"]] as const).map(([k, t]) => (
          <button key={k} type="button" role="radio" aria-checked={kind === k} onClick={() => setKind(k)}>{t}</button>
        ))}
      </div>
      {kind === "image" && (
        <div className="btn-row grp" style={{ marginTop: 8 }}>
          <label className="btn" style={{ display: "inline-flex" }}>
            {image ? "Boshqa rasm" : "Rasm tanlash"}
            <input type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={(e) => pick(e.target.files?.[0])} />
          </label>
          {image && <button type="button" className="btn plain" onClick={() => setImage(null)}>Rasmni olib tashlash</button>}
        </div>
      )}
      {kind === "video" && (
        <div className="bc-howto">
          <ol className="t-foot">
            <li>Videoni <b>@darajamock_bot</b> ga yuboring: oddiy video (reels, vertikal 9:16) yoki dumaloq video (Telegramda mikrofon yonidagi tugmani bosib, kamera rejimida yozing).</li>
            <li>Bot "Video saqlandi" deb javob beradi.</li>
            <li>Shu yerda "Botdagi videoni biriktirish" ni bosing.</li>
          </ol>
          <div className="btn-row grp" style={{ marginTop: 8 }}>
            <button type="button" className="btn" disabled={busy} onClick={attach}>{media ? "Yangisini biriktirish" : "Botdagi videoni biriktirish"}</button>
            <button type="button" className="btn plain" onClick={() => openTg("https://t.me/darajamock_bot")}>Botni ochish</button>
          </div>
          {media && <p className="t-foot muted" style={{ margin: "6px 0 0" }}>Biriktirildi: {MEDIA_LABEL[media.type]}{media.duration ? ` · ${secs(media.duration)}` : ""}. Videoni botdagi sinovda ko'ring.</p>}
        </div>
      )}

      {label("Tugma", "bc-link")}
      <select id="bc-link" className="field solid" style={{ marginTop: 6 }} value={lk} onChange={(e) => setLk(e.target.value as LinkKind)}>
        <option value="none">Tugmasiz</option>
        <option value="app">Ilovani ochish (Mini App)</option>
        {SURVEYS.filter((x) => x.active).map((x) => <option key={x.id} value={`survey:${x.id}`}>So'rovnoma: {x.title.uz}</option>)}
        <option value="channel">Telegram kanal (@darajamock)</option>
        <option value="url">Boshqa havola</option>
      </select>
      {lk === "url" && <input className="field solid" style={{ marginTop: 8 }} value={url} inputMode="url" maxLength={300} onChange={(e) => setUrl(e.target.value)} />}
      {lk !== "none" && <input className="field solid" style={{ marginTop: 8 }} value={btn} maxLength={LIMIT.button} placeholder="Tugma matni" onChange={(e) => setBtn(e.target.value)} />}

      <button type="button" className="btn plain" style={{ marginTop: 14, paddingLeft: 0 }} onClick={() => setShowRu(!showRu)}>
        {showRu ? "▾" : "▸"} Ruscha matn (ixtiyoriy)
      </button>
      {showRu && (
        <>
          <p className="t-foot muted" style={{ margin: 0 }}>Rus tilini tanlaganlarga shu boradi. Bo'sh qolsa — o'zbekchasi.</p>
          <textarea className="field solid" rows={5} style={{ marginTop: 8 }} value={textRu} maxLength={max} placeholder="Текст" onChange={(e) => setTextRu(e.target.value)} />
          {lk !== "none" && <input className="field solid" style={{ marginTop: 8 }} value={btnRu} maxLength={LIMIT.button} placeholder="Кнопка" onChange={(e) => setBtnRu(e.target.value)} />}
        </>
      )}

      {label("Kimga")}
      <div className="segmented" role="radiogroup" style={{ marginTop: 6 }}>
        {(["all", "registered", "beta"] as const).map((a) => (
          <button key={a} type="button" role="radio" aria-checked={audience === a} onClick={() => setAudience(a)}>{AUD_LABEL[a]} · {counts[a]}</button>
        ))}
      </div>
      <p className="t-foot muted" style={{ margin: "6px 0 0" }}>
        Hamma — ilovani ochgan yoki botga /start bosgan har kim. Sinov guruhi — "Haftalik Mock" sahifasidagi ID'lar va adminlar.
      </p>

      {error && <p className="err t-foot" style={{ marginTop: 12 }}>{error}</p>}
      <div className="btn-row grp" style={{ marginTop: 18 }}>
        <button className="btn" disabled={busy || !canSave} onClick={() => run(async () => { await save(); haptic.success(); onMessage("Qoralama saqlandi"); })}>Saqlash</button>
        <button className="btn" disabled={busy || !canSave} onClick={() => run(async () => {
          const bid = await save();
          await api.broadcastAction(bid, "test");
          haptic.success(); onMessage("Sinov xabari botga yuborildi — tekshiring");
        })}>Menga sinov</button>
      </div>
      <div className="btn-row grp" style={{ marginTop: 10 }}>
        <button className="btn filled" disabled={busy || !canSave || !counts[audience]} onClick={() => { setSure(false); setConfirm(true); }}>
          Yuborish: {AUD_LABEL[audience]} ({counts[audience]})
        </button>
      </div>
      {id && (
        <div className="btn-row grp" style={{ marginTop: 10 }}>
          <button className="btn plain" style={{ color: "var(--red)" }} disabled={busy} onClick={() => run(async () => { onList(await api.deleteBroadcast(id)); onClose(); })}>Qoralamani o'chirish</button>
        </div>
      )}

      {confirm && (
        <div className="bc-confirm" ref={(el) => el?.scrollIntoView({ behavior: "smooth", block: "nearest" })}>
          <p className="t-sub" style={{ marginTop: 0 }}><b>Yuborishni tasdiqlang.</b>{" "}
            Xabar <b>{counts[audience]}</b> kishiga ({AUD_LABEL[audience].toLowerCase()}) yuboriladi. Yuborilgan xabarni qaytarib olib bo'lmaydi.
          </p>
          <label className="t-foot" style={{ display: "flex", gap: 8, alignItems: "center", marginTop: 8 }}>
            <input type="checkbox" checked={sure} onChange={(e) => setSure(e.target.checked)} /> Sinov xabarini ko'rdim, matn to'g'ri
          </label>
          <div className="btn-row grp" style={{ marginTop: 14 }}>
            <button className="btn filled" disabled={busy || !sure} onClick={() => run(async () => {
              const bid = await save();
              await api.broadcastAction(bid, "start");
              onList(await api.adminBroadcasts());
              haptic.success(); onMessage("Yuborish boshlandi");
              setConfirm(false); onClose();
            })}>Ha, yuborish</button>
            <button className="btn" onClick={() => setConfirm(false)}>Bekor qilish</button>
          </div>
        </div>
      )}
    </Sheet>
  );
}
