"use client";
import { useEffect, useRef, useState } from "react";
import { api, type AdminAnnouncementDto, type AnnouncementDto } from "@/lib/api-client";
import { ANNOUNCE_LIMITS, ANNOUNCE_TONES, APP_TARGETS, BANNER_SIZE, localAnnouncement, parseLink, type AnnounceTone, type AppTarget } from "@/lib/announce";
import { haptic, tg } from "@/lib/tg";
import { useLang } from "@/lib/lang";
import { T } from "@/lib/i18n";
import { LINKS, openTg } from "./Brand";
import { IconChevronLeft, IconChevronRight } from "./icons";
import { Sheet, Toast } from "./Sheet";
import { EmptyState } from "./Empty";

/** Tashqi havola: t.me — Telegram ichida, boshqasi — tashqi brauzerda. */
function openUrl(url: string) {
  if (/^https:\/\/t\.me\//i.test(url)) return openTg(url);
  const w = tg() as unknown as { openLink?: (u: string) => void; initData?: string } | undefined;
  if (w?.openLink && w.initData) return w.openLink(url);
  window.open(url, "_blank", "noopener");
}

/** Bitta e'lon kartasi (bosh sahifa va admin oldindan ko'rish). */
export function AnnounceCard({ a, onAction, preview = false }: { a: AnnouncementDto; onAction?: (t: AppTarget) => void; preview?: boolean }) {
  const lang = useLang();
  const { title, body, buttonText } = localAnnouncement(a, lang);
  const link = parseLink(a.buttonUrl);
  const go = () => {
    if (!link || preview) return;
    haptic.tap();
    api.announceClick(a.id).catch(() => {});
    if (link.type === "app") onAction?.(link.target);
    else openUrl(link.url);
  };
  const draft = (a.draft || a.beta) && <span className="ann-draft">{a.draft ? T("Qoralama") : T("Sinov")}</span>;

  const img = a.imageUrl && <img src={a.imageUrl} alt={title} draggable={false} />;
  // oldindan ko'rishda (admin ro'yxati tugma ichida) — ichma-ich <button> bo'lmasin
  if (a.kind === "banner")
    return preview
      ? <div className="ann ann-banner">{img}{draft}</div>
      : (
        <button type="button" className="ann ann-banner" onClick={go} disabled={!link} aria-label={title || T("E'lon")}>
          {img}{draft}
        </button>
      );
  return (
    <div className={`ann ann-text tone-${a.tone}`}>
      {draft}
      <div className="ann-eyebrow">{T("Anons")}</div>
      <h3 className="ann-title">{title}</h3>
      {body && <p className="ann-body">{body}</p>}
      {buttonText && link && (preview
        ? <span className="ann-btn">{buttonText}<IconChevronRight size={16} /></span>
        : <button type="button" className="ann-btn" onClick={go}>{buttonText}<IconChevronRight size={16} /></button>)}
    </div>
  );
}

/** Bosh sahifa tepasidagi e'lonlar karuseli: suriladi, nuqtalar, 6 s da o'zi almashadi (teginganda to'xtaydi). */
export function AnnounceStrip({ onAction }: { onAction: (t: AppTarget) => void }) {
  const [items, setItems] = useState<AnnouncementDto[] | null>(null);
  const [idx, setIdx] = useState(0);
  const ref = useRef<HTMLDivElement>(null);
  const paused = useRef(false);
  useEffect(() => { api.announcements().then((r) => setItems(r.items)).catch(() => setItems([])); }, []);

  const n = items?.length ?? 0;
  const scrollTo = (i: number) => {
    const el = ref.current;
    const slide = el?.children[i] as HTMLElement | undefined;
    if (el && slide) el.scrollTo({ left: slide.offsetLeft - el.offsetLeft, behavior: "smooth" });
  };
  useEffect(() => {
    if (n < 2) return;
    const t = setInterval(() => {
      const el = ref.current;
      if (paused.current || !el || el.scrollWidth <= el.clientWidth + 4) return;
      scrollTo((idx + 1) % n);
    }, 6000);
    return () => clearInterval(t);
  }, [n, idx]);

  if (!n) return null;
  const onScroll = () => {
    const el = ref.current;
    if (!el) return;
    const w = (el.children[0] as HTMLElement).offsetWidth + 12;
    setIdx(Math.min(n - 1, Math.round(el.scrollLeft / w)));
  };
  return (
    <section className="ann-strip" aria-label={T("Anons")} onPointerDown={() => { paused.current = true; }}>
      <div className="ann-track" ref={ref} onScroll={onScroll}>
        {items!.map((a) => <div className="ann-slide" key={a.id}><AnnounceCard a={a} onAction={onAction} /></div>)}
      </div>
      {n > 1 && (
        <div className="ann-dots" role="tablist">
          {items!.map((a, i) => (
            <button key={a.id} type="button" role="tab" aria-selected={i === idx} aria-label={`${i + 1}/${n}`} onClick={() => { paused.current = true; scrollTo(i); }} />
          ))}
        </div>
      )}
    </section>
  );
}

// ---------------- Admin: e'lonlar (faqat o'zbekcha) ----------------

const STATUS: Record<AdminAnnouncementDto["status"], { label: string; cls: string }> = {
  live: { label: "Faol", cls: "st-live" },
  scheduled: { label: "Rejalashtirilgan", cls: "st-sched" },
  draft: { label: "Qoralama · faqat siz", cls: "st-draft" },
  beta: { label: "Sinov guruhi", cls: "st-sched" },
  ended: { label: "Muddati o'tgan", cls: "st-ended" },
};
const TONE_LABEL: Record<AnnounceTone, string> = { blue: "Ko'k", purple: "Binafsha", green: "Yashil", gold: "Oltin", red: "Qizil" };

const fmt = (iso: string | null) => iso ? new Date(iso).toLocaleString("ru-RU", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Tashkent" }) : "";

export function AnnounceAdminView({ onBack }: { onBack: () => void }) {
  const [items, setItems] = useState<AdminAnnouncementDto[] | null>(null);
  const [error, setError] = useState("");
  const [edit, setEdit] = useState<AdminAnnouncementDto | "new" | null>(null);
  const [toast, setToast] = useState("");
  const flash = (t: string) => { setToast(t); setTimeout(() => setToast(""), 2000); };
  useEffect(() => { api.adminAnnouncements().then((r) => setItems(r.items)).catch((e) => setError(e.message)); }, []);

  return (
    <main className="screen enter">
      <button className="btn plain back-btn" style={{ marginLeft: -8 }} onClick={onBack}><IconChevronLeft size={20} />Profil</button>
      <h1 className="t-large">E'lonlar</h1>
      <p className="t-sub muted" style={{ margin: "4px 0 0" }}>Bosh sahifa tepasidagi anons. Avval qoralama sifatida saqlang — faqat siz ko'rasiz, keyin hammaga chiqaring.</p>
      {error && <p className="err t-foot" style={{ marginTop: 12 }}>{error}</p>}
      <div className="btn-row grp" style={{ marginTop: 16 }}>
        <button className="btn filled" onClick={() => { haptic.tap(); setEdit("new"); }}>+ Yangi e'lon</button>
      </div>

      {!items && !error && <div className="spinner" style={{ margin: "32px auto" }} />}
      {items && !items.length && (
        <EmptyState card icon="📣" title="Hali e'lon yo'q" text="Yangilik, aksiya yoki yangi funksiya haqida o'quvchilarga xabar bering."
          steps={["Matnli karta yoki tayyor banner rasmini tanlang", "Qoralama sifatida saqlab, bosh sahifada ko'ring", "\"Hammaga\" qilib e'lon qiling"]} />
      )}
      {items && items.length > 0 && (
        <div className="ann-admin-list">
          {items.map((a) => (
            <button key={a.id} type="button" className="ann-admin-item" onClick={() => { haptic.tap(); setEdit(a); }}>
              <div className="ann-admin-preview"><AnnounceCard a={a} preview /></div>
              <div className="ann-admin-meta t-foot">
                <span className={`ann-st ${STATUS[a.status].cls}`}>{STATUS[a.status].label}</span>
                <span className="muted">{a.clicks} bosish{a.startsAt ? ` · ${fmt(a.startsAt)} dan` : ""}{a.endsAt ? ` · ${fmt(a.endsAt)} gacha` : ""}</span>
              </div>
            </button>
          ))}
        </div>
      )}
      {edit && <EditSheet a={edit === "new" ? null : edit} onClose={() => setEdit(null)} onSaved={(list, msg) => { setItems(list); setEdit(null); flash(msg); }} />}
      {toast && <Toast text={toast} />}
    </main>
  );
}

/** datetime-local qiymati (qurilma vaqti) ↔ ISO */
const toLocal = (iso: string | null) => {
  if (!iso) return "";
  const d = new Date(iso);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
};
const fromLocal = (v: string) => (v ? new Date(v).toISOString() : null);

/** Rasmni kichraytirish: eni ≤ 1200 px, WEBP (bo'lmasa JPEG). */
async function shrink(file: File): Promise<string> {
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, BANNER_SIZE.w / bmp.width);
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * scale); c.height = Math.round(bmp.height * scale);
  c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
  let url = c.toDataURL("image/webp", 0.86);
  if (!url.startsWith("data:image/webp")) url = c.toDataURL("image/jpeg", 0.86);
  for (let q = 0.75; url.length > ANNOUNCE_LIMITS.image && q > 0.3; q -= 0.15) url = c.toDataURL("image/jpeg", q);
  return url;
}

type LinkKind = "none" | "channel" | "support" | "app" | "url";
function linkKind(url: string | null): LinkKind {
  if (!url) return "none";
  if (url === LINKS.channel) return "channel";
  if (url === LINKS.support) return "support";
  return url.startsWith("app:") ? "app" : "url";
}

function EditSheet({ a, onClose, onSaved }: { a: AdminAnnouncementDto | null; onClose: () => void; onSaved: (l: AdminAnnouncementDto[], msg: string) => void }) {
  const [kind, setKind] = useState<"text" | "banner">(a?.kind ?? "text");
  const [tone, setTone] = useState<AnnounceTone>(a?.tone ?? "blue");
  const [title, setTitle] = useState(a?.title ?? "");
  const [body, setBody] = useState(a?.body ?? "");
  const [btn, setBtn] = useState(a?.buttonText ?? "");
  const [lk, setLk] = useState<LinkKind>(linkKind(a?.buttonUrl ?? null));
  const [url, setUrl] = useState(a?.buttonUrl && linkKind(a.buttonUrl) === "url" ? a.buttonUrl : "https://");
  const [target, setTarget] = useState<AppTarget>(a?.buttonUrl?.startsWith("app:") ? (a.buttonUrl.slice(4) as AppTarget) : "practice");
  const [showRu, setShowRu] = useState(!!(a?.titleRu || a?.bodyRu || a?.buttonTextRu));
  const [titleRu, setTitleRu] = useState(a?.titleRu ?? "");
  const [bodyRu, setBodyRu] = useState(a?.bodyRu ?? "");
  const [btnRu, setBtnRu] = useState(a?.buttonTextRu ?? "");
  const [image, setImage] = useState<string | null>(null); // yangi yuklangan (data URL)
  const [audience, setAudience] = useState<"admin" | "beta" | "all">(a?.audience ?? "admin");
  const [startsAt, setStartsAt] = useState(toLocal(a?.startsAt ?? null));
  const [endsAt, setEndsAt] = useState(toLocal(a?.endsAt ?? null));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sure, setSure] = useState(false);

  const buttonUrl = lk === "none" ? null : lk === "channel" ? LINKS.channel : lk === "support" ? LINKS.support : lk === "app" ? `app:${target}` : url.trim();
  const preview: AnnouncementDto = {
    id: a?.id ?? 0, kind, tone, title: title.trim(), body: body.trim() || null, titleRu: null, bodyRu: null,
    buttonText: kind === "text" ? (btn.trim() || null) : null, buttonTextRu: null, buttonUrl, imageUrl: image ?? a?.imageUrl ?? null, draft: audience === "admin", beta: audience === "beta",
  };

  const pick = async (f: File | undefined) => {
    if (!f) return;
    setError("");
    try { setImage(await shrink(f)); } catch { setError("Rasmni o'qib bo'lmadi"); }
  };

  const save = async () => {
    setBusy(true); setError("");
    const payload: Record<string, unknown> = {
      kind, tone, title, body, buttonText: kind === "text" ? btn : null, buttonUrl,
      titleRu: showRu ? titleRu : null, bodyRu: showRu ? bodyRu : null, buttonTextRu: showRu && kind === "text" ? btnRu : null,
      audience, startsAt: fromLocal(startsAt), endsAt: fromLocal(endsAt),
    };
    if (image) payload.image = image;
    try {
      const r = a ? await api.updateAnnouncement(a.id, payload) : await api.createAnnouncement(payload);
      haptic.success();
      onSaved(r.items, audience === "all" ? "E'lon qilindi" : "Qoralama saqlandi");
    } catch (e: any) { setError(e.message); haptic.warn(); }
    finally { setBusy(false); }
  };
  const remove = async () => {
    if (!a) return;
    setBusy(true);
    try { onSaved((await api.deleteAnnouncement(a.id)).items, "O'chirildi"); }
    catch (e: any) { setError(e.message); }
    finally { setBusy(false); }
  };

  const L = ANNOUNCE_LIMITS;
  const label = (t: string, id?: string) => <label className="t-foot muted" htmlFor={id} style={{ display: "block", marginTop: 14 }}>{t}</label>;
  return (
    <Sheet title={a ? "E'lonni tahrirlash" : "Yangi e'lon"} onClose={onClose}>
      <div className="ann-edit-preview"><AnnounceCard a={preview} preview /></div>

      {label("Turi")}
      <div className="segmented" role="radiogroup" style={{ marginTop: 6 }}>
        {(["text", "banner"] as const).map((k) => (
          <button key={k} type="button" role="radio" aria-checked={kind === k} onClick={() => setKind(k)}>{k === "text" ? "Matnli karta" : "Rasm-banner"}</button>
        ))}
      </div>

      {kind === "banner" ? (
        <>
          {label("Rasm")}
          <p className="t-foot muted" style={{ margin: "4px 0 0" }}>Tavsiya: {BANNER_SIZE.w}×{BANNER_SIZE.h} px (12:5). Muhim matnni chetlardan uzoqroq joylang.</p>
          <label className="btn" style={{ marginTop: 8, display: "inline-flex" }}>
            {image || a?.imageUrl ? "Boshqa rasm tanlash" : "Rasm tanlash"}
            <input type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={(e) => pick(e.target.files?.[0])} />
          </label>
          {label("Rasm tavsifi (ixtiyoriy, ekran o'quvchilari uchun)", "an-title")}
          <input id="an-title" className="field solid" style={{ marginTop: 6 }} value={title} maxLength={L.title} onChange={(e) => setTitle(e.target.value)} />
        </>
      ) : (
        <>
          {label("Sarlavha", "an-title")}
          <input id="an-title" className="field solid" style={{ marginTop: 6 }} value={title} maxLength={L.title} placeholder="Masalan: Shanba kuni Rasch Mock!" onChange={(e) => setTitle(e.target.value)} />
          {label(`Matn (ixtiyoriy) · ${body.length}/${L.body}`, "an-body")}
          <textarea id="an-body" className="field solid" rows={3} style={{ marginTop: 6 }} value={body} maxLength={L.body} onChange={(e) => setBody(e.target.value)} />
          {label("Rang")}
          <div className="ann-tones">
            {ANNOUNCE_TONES.map((t) => (
              <button key={t} type="button" className={`ann-tone tone-${t}`} aria-pressed={tone === t} aria-label={TONE_LABEL[t]} title={TONE_LABEL[t]} onClick={() => setTone(t)} />
            ))}
          </div>
          {label("Tugma matni (ixtiyoriy)", "an-btn")}
          <input id="an-btn" className="field solid" style={{ marginTop: 6 }} value={btn} maxLength={L.button} placeholder="Masalan: Batafsil" onChange={(e) => setBtn(e.target.value)} />
        </>
      )}

      {label(kind === "banner" ? "Bosilganda ochiladi" : "Tugma qayerga olib boradi", "an-link")}
      <select id="an-link" className="field solid" style={{ marginTop: 6 }} value={lk} onChange={(e) => setLk(e.target.value as LinkKind)}>
        <option value="none">Hech qayerga</option>
        <option value="channel">Telegram kanal (@darajamock)</option>
        <option value="support">Yordam (@darajamock_support)</option>
        <option value="app">Ilova bo'limi</option>
        <option value="url">Boshqa havola</option>
      </select>
      {lk === "app" && (
        <select className="field solid" style={{ marginTop: 8 }} value={target} onChange={(e) => setTarget(e.target.value as AppTarget)}>
          {(Object.keys(APP_TARGETS) as AppTarget[]).map((k) => <option key={k} value={k}>{APP_TARGETS[k]}</option>)}
        </select>
      )}
      {lk === "url" && <input className="field solid" style={{ marginTop: 8 }} value={url} inputMode="url" maxLength={L.url} onChange={(e) => setUrl(e.target.value)} />}

      {kind === "text" && (
        <>
          <button type="button" className="btn plain" style={{ marginTop: 14, paddingLeft: 0 }} onClick={() => setShowRu(!showRu)}>
            {showRu ? "▾" : "▸"} Ruscha matn (ixtiyoriy)
          </button>
          {showRu && (
            <>
              <p className="t-foot muted" style={{ margin: 0 }}>Bo'sh qolsa, rus tilidagi o'quvchilar o'zbekchasini ko'radi.</p>
              <input className="field solid" style={{ marginTop: 8 }} value={titleRu} maxLength={L.title} placeholder="Заголовок" onChange={(e) => setTitleRu(e.target.value)} />
              <textarea className="field solid" rows={3} style={{ marginTop: 8 }} value={bodyRu} maxLength={L.body} placeholder="Текст" onChange={(e) => setBodyRu(e.target.value)} />
              <input className="field solid" style={{ marginTop: 8 }} value={btnRu} maxLength={L.button} placeholder="Кнопка" onChange={(e) => setBtnRu(e.target.value)} />
            </>
          )}
        </>
      )}

      {label("Kimga ko'rinadi")}
      <div className="segmented" role="radiogroup" style={{ marginTop: 6 }}>
        <button type="button" role="radio" aria-checked={audience === "admin"} onClick={() => setAudience("admin")}>Faqat men</button>
        <button type="button" role="radio" aria-checked={audience === "beta"} onClick={() => setAudience("beta")}>Sinov guruhi</button>
        <button type="button" role="radio" aria-checked={audience === "all"} onClick={() => setAudience("all")}>Hammaga</button>
      </div>
      <p className="t-foot muted" style={{ margin: "6px 0 0" }}>Sinov guruhi — "Haftalik Mock" sahifasidagi Telegram ID'lar.</p>

      <div className="ann-dates">
        <div>{label("Boshlanish (ixtiyoriy)", "an-start")}<input id="an-start" type="datetime-local" className="field solid" style={{ marginTop: 6 }} value={startsAt} onChange={(e) => setStartsAt(e.target.value)} /></div>
        <div>{label("Tugash (ixtiyoriy)", "an-end")}<input id="an-end" type="datetime-local" className="field solid" style={{ marginTop: 6 }} value={endsAt} onChange={(e) => setEndsAt(e.target.value)} /></div>
      </div>
      <p className="t-foot muted" style={{ margin: "6px 0 0" }}>Tugash vaqti o'tgach e'lon o'zi yashirinadi.</p>

      {error && <p className="err t-foot" style={{ marginTop: 12 }}>{error}</p>}
      <div className="btn-row grp" style={{ marginTop: 18 }}>
        <button className="btn filled" disabled={busy || (kind === "text" ? !title.trim() : !(image || a?.imageUrl))} onClick={save}>
          {audience === "all" ? "Saqlash va e'lon qilish" : "Qoralama sifatida saqlash"}
        </button>
      </div>
      {a && (
        <div className="btn-row grp" style={{ marginTop: 10 }}>
          {sure
            ? <button className="btn" style={{ color: "var(--red)" }} disabled={busy} onClick={remove}>Tasdiqlang: o'chirish</button>
            : <button className="btn" style={{ color: "var(--red)" }} onClick={() => { setSure(true); setTimeout(() => setSure(false), 3000); }}>E'lonni o'chirish</button>}
        </div>
      )}
    </Sheet>
  );
}
