"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/api-client";
import { FEEDBACK_TAGS, type FeedbackDto, type FeedbackTag } from "@/lib/feedback";
import { haptic } from "@/lib/tg";
import { T } from "@/lib/i18n";

const WORDS = ["", "Yomon", "Qoniqarsiz", "O'rtacha", "Yaxshi", "Ajoyib"];

/** Natija sahifasi: "Imtihon qanday o'tdi?" — 1–5 yulduz, belgilar, izoh. Har bir urinishga bitta, keyin o'zgartirish mumkin. */
export function FeedbackCard({ attemptId }: { attemptId: number }) {
  const [loaded, setLoaded] = useState(false);
  const [saved, setSaved] = useState<FeedbackDto | null>(null);
  const [editing, setEditing] = useState(false);
  const [rating, setRating] = useState(0);
  const [tags, setTags] = useState<FeedbackTag[]>([]);
  const [comment, setComment] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    api.feedback(attemptId).then((r) => { setSaved(r.feedback); setLoaded(true); }).catch(() => setLoaded(false));
  }, [attemptId]);
  if (!loaded) return null;

  const edit = () => {
    haptic.tap();
    setRating(saved?.rating ?? 0); setTags(saved?.tags ?? []); setComment(saved?.comment ?? ""); setEditing(true);
  };
  const rate = (n: number) => { haptic.select(); setRating(n); if (!editing) setEditing(true); };
  const toggle = (t: FeedbackTag) => { haptic.select(); setTags((x) => (x.includes(t) ? x.filter((y) => y !== t) : [...x, t])); };
  async function send() {
    setBusy(true); setError("");
    try {
      const r = await api.sendFeedback(attemptId, { rating, tags, comment: comment.trim() || null });
      haptic.success(); setSaved(r.feedback); setEditing(false);
    } catch (e) { haptic.warn(); setError(e instanceof Error ? e.message : T("Xatolik")); }
    finally { setBusy(false); }
  }

  if (saved && !editing) {
    return (
      <section className="fb fb-done">
        <div className="grow">
          <b>{T("Rahmat! Fikringiz yuborildi")}</b>
          <span className="t-foot muted">{"★".repeat(saved.rating)}{"☆".repeat(5 - saved.rating)} · {T(WORDS[saved.rating])}{saved.tags.length ? ` · ${saved.tags.map((t) => T(FEEDBACK_TAGS[t])).join(", ")}` : ""}</span>
        </div>
        <button className="btn plain small" onClick={edit}>{T("O'zgartirish")}</button>
      </section>
    );
  }

  return (
    <section className="fb">
      <b>{T("Imtihon qanday o'tdi?")}</b>
      <span className="t-foot muted">{T("Fikringiz savollar va ilovani yaxshilashga yordam beradi.")}</span>
      <div className="fb-stars" role="radiogroup" aria-label={T("Baho")}>
        {[1, 2, 3, 4, 5].map((n) => (
          <button key={n} type="button" role="radio" aria-checked={rating === n} aria-label={`${n} — ${T(WORDS[n])}`} className={n <= rating ? "on" : ""} onClick={() => rate(n)}>★</button>
        ))}
      </div>
      {rating > 0 && <div className="fb-word">{T(WORDS[rating])}</div>}
      {editing && rating > 0 && (
        <>
          <div className="fb-tags">
            {(Object.keys(FEEDBACK_TAGS) as FeedbackTag[]).map((t) => (
              <button key={t} type="button" aria-pressed={tags.includes(t)} className={`fb-tag${tags.includes(t) ? " on" : ""}`} onClick={() => toggle(t)}>{T(FEEDBACK_TAGS[t])}</button>
            ))}
          </div>
          <textarea className="field fb-text" rows={3} maxLength={1000} value={comment} placeholder={T("Izoh (ixtiyoriy): nima yoqdi, nima xalaqit berdi?")} onChange={(e) => setComment(e.target.value)} />
          <p className="t-cap muted" style={{ margin: "6px 2px 0" }}>{T("Muayyan savolda xato bo'lsa — savol ichidagi ⚑ tugmasidan foydalaning.")}</p>
          {error && <p className="err t-foot">{error}</p>}
          <div className="btn-row" style={{ marginTop: 12 }}>
            {saved && <button className="btn" disabled={busy} onClick={() => setEditing(false)}>{T("Bekor qilish")}</button>}
            <button className="btn filled" disabled={busy} onClick={send}>{busy ? "…" : T("Yuborish")}</button>
          </div>
        </>
      )}
    </section>
  );
}
