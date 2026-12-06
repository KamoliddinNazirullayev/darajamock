"use client";
import { useEffect, useMemo, useState } from "react";
import type { CompareDto, ResultDto } from "@/lib/api-client";
import { haptic } from "@/lib/tg";
import { QuestionView, type Mark } from "./QuestionView";
import { ResultCard } from "./ResultCard";
import { FeedbackCard } from "./Feedback";
import { Sheet } from "./Sheet";
import { IconChevronRight, IconDoc, IconInfo, IconShare, IconTarget } from "./icons";
import { api } from "@/lib/api-client";
import { LEVEL_THRESHOLDS } from "@/lib/scoring";
import { T } from "@/lib/i18n";

const R = 84;
const C = 2 * Math.PI * R;
const tone = (p: number) => (p >= 70 ? "hi" : p >= 40 ? "mid" : "lo");

/** Natija: halqa, daraja, statistika, mavzular tahlili, xatolarni ko'rib chiqish, kartochka. */
export function ResultView({ r, onHome, onReport, targetLevel, allowPdf = true, homeLabel }: { r: ResultDto; onHome: () => void; homeLabel?: string; onReport: (variantId: string, label: string) => void; targetLevel?: string | null; allowPdf?: boolean }) {
  homeLabel ??= T("Bosh sahifaga qaytish");
  const [pdfState, setPdfState] = useState<"idle" | "busy" | "sent" | "error">("idle");
  const targetMin = targetLevel ? LEVEL_THRESHOLDS.find(([, l]) => l === targetLevel)?.[0] ?? null : null;
  const [shown, setShown] = useState(0); // halqa va chiziqlar 0 dan to'lib boradi
  const [review, setReview] = useState<string | null>(null); // ko'rilayotgan savol yorlig'i
  const [card, setCard] = useState(false);
  useEffect(() => {
    const t = requestAnimationFrame(() => setShown(1));
    return () => cancelAnimationFrame(t);
  }, [r.attemptId]);

  const wrong = r.units.filter((u) => !u.correct);
  const empty = wrong.filter((u) => !u.given).length;
  const correct = r.units.length - wrong.length;
  const topics = r.topics.filter((t) => t.max > 0);
  const weakest = [...topics].filter((t) => t.total >= 2).sort((a, b) => a.percent - b.percent)[0];

  // xato savollar (yorliq bo'yicha guruhlangan, imtihon tartibida)
  const wrongLabels = useMemo(() => {
    const order = new Map(r.questions.map((q) => [q.label, q.position]));
    return [...new Set(wrong.map((u) => u.label))].sort((a, b) => (order.get(a) ?? 0) - (order.get(b) ?? 0));
  }, [r, wrong]);

  const reviewQ = review ? r.questions.find((q) => q.label === review) : null;
  const { answers, marks } = useMemo(() => {
    const answers: Record<string, string> = {};
    const marks: Record<string, Mark> = {};
    for (const u of r.units) {
      if (u.given) answers[u.key] = u.given;
      marks[u.key] = { correct: u.correct, expected: u.expected };
    }
    return { answers, marks };
  }, [r]);
  const idx = review ? wrongLabels.indexOf(review) : -1;
  const labelOf = useMemo(() => new Map(r.units.map((u) => [u.key, u.label])), [r]);

  return (
    <>
      <main className="screen enter">
        <p className="t-foot muted" style={{ margin: "8px 0 0", textTransform: "uppercase", fontWeight: 600 }}>{T(r.variantName)}</p>
        <h1 className="t-large">{T("Natija")}</h1>

        <section className="ring-card">
          <div className="ring" role="img" aria-label={T("{n} ball, 75 dan", { n: r.scaledScore })}>
            <svg viewBox="0 0 196 196">
              <defs>
                <linearGradient id="ringGrad" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#7DD3FC" /><stop offset="55%" stopColor="#4C8DFF" /><stop offset="100%" stopColor="#2448D8" />
                </linearGradient>
              </defs>
              <circle className="track" cx="98" cy="98" r={R} fill="none" strokeWidth="16" />
              <circle className="bar" cx="98" cy="98" r={R} fill="none" strokeWidth="16" strokeLinecap="round"
                strokeDasharray={C} strokeDashoffset={C * (1 - shown * Math.min(1, r.scaledScore / 75))} />
            </svg>
            <div className="center">
              <div className="num">{r.scaledScore}</div>
              <div className="of">{T("/ 75 ball")}</div>
            </div>
          </div>
          <div className="level-badge">{T("Daraja")}: {r.level}</div>
        </section>

        <div className="mini-stats">
          <div className="mini good"><b>{correct}</b><span>{T("to'g'ri")}</span></div>
          <div className="mini bad"><b>{wrong.length - empty}</b><span>{T("xato")}</span></div>
          <div className="mini"><b>{empty}</b><span>{T("javobsiz")}</span></div>
        </div>

        {r.compare && <CompareCard c={r.compare} labelOf={labelOf} onOpen={(l) => { haptic.tap(); setReview(l); }} />}

        {targetLevel && targetMin !== null && (
          <div className="weak" style={{ display: "flex", gap: 10, alignItems: "center" }}>
            <IconTarget size={22} className="tint" />
            <span>
              {r.scaledScore >= targetMin
                ? <>{T("Maqsadingizga erishdingiz:")} <b>{targetLevel}</b> ({T("{n}+ ball", { n: targetMin })}) 🎉</>
                : <>{T("Maqsad {level} uchun yana {n} ball kerak ({min}+).", { level: targetLevel, n: Math.round((targetMin - r.scaledScore) * 10) / 10, min: targetMin })}</>}
            </span>
          </div>
        )}

        <div className="notice t-foot">
          <IconInfo />
          <div>
            <b>{T(r.disclaimer)}</b> {T("Xom ball: {raw} / {max}. Daraja chegaralari rasmiy tasdiqlanmagan.", { raw: r.rawScore, max: r.maxRaw })}
            {r.status === "expired" && <> {T("Vaqt tugadi, javoblaringiz avtomatik baholandi.")}</>}
          </div>
        </div>

        {allowPdf && <FeedbackCard attemptId={r.attemptId} />}

        {topics.length > 0 && (
          <section className="section">
            <h2 className="section-h">{T("Mavzular bo'yicha")}</h2>
            <div className="group">
              {topics.map((t) => (
                <div className="row topic-row" key={t.id}>
                  <div className="top"><span>{T(t.label)}</span><span className="pct">{t.percent}%</span></div>
                  <div className="bar"><i className={tone(t.percent)} style={{ width: `${shown * t.percent}%` }} /></div>
                  <div className="t-cap muted" style={{ marginTop: 6 }}>{T("{c} / {t} to'g'ri · {s} / {m} ball", { c: t.correct, t: t.total, s: t.score, m: t.max })}</div>
                </div>
              ))}
            </div>
            {weakest && weakest.percent < 70 && (
              <div className="weak">
                💡 {T("Eng ko'p e'tibor kerak:")} <b>{T(weakest.label)}</b> ({weakest.percent}%). {T("Shu mavzuni mashq rejimida takrorlang.")}
              </div>
            )}
            <p className="section-f">{T("Mavzular taxminiy belgilangan, o'qituvchi tekshiruvidan o'tmoqda.")}</p>
          </section>
        )}

        {wrongLabels.length > 0 && (
          <section className="section">
            <h2 className="section-h">{T("Xatolar ustida ishlash")} · {wrongLabels.length}</h2>
            <div className="group">
              {wrongLabels.map((label) => {
                const us = wrong.filter((u) => u.label === label);
                return (
                  <button className="row review-row" key={label} onClick={() => { haptic.tap(); setReview(label); }}>
                    <span className="no">{label}</span>
                    <div className="grow ans">
                      {us.map((u, i) => (
                        <span key={u.key}>
                          {i > 0 && " · "}
                          {us.length > 1 && <span className="muted">{u.key}: </span>}
                          <span className={`given${u.given ? "" : " empty"}`}>{u.given ?? "—"}</span>
                          {" → "}<span className="exp">{u.expected}</span>
                        </span>
                      ))}
                    </div>
                    <IconChevronRight className="chev" size={16} />
                  </button>
                );
              })}
            </div>
            <p className="section-f">{T("Bosing: savolning to'liq matni, sizning javobingiz va to'g'ri javob. Ochiq savollarda boshqa to'g'ri yozilishlar ham qabul qilinishi mumkin.")}</p>
          </section>
        )}

        <section className="section">
          <div className="group">
            {allowPdf && (
              <button className="row with-icon" disabled={pdfState === "busy"} onClick={async () => {
                haptic.tap(); setPdfState("busy");
                try { await api.pdf(r.attemptId); haptic.success(); setPdfState("sent"); }
                catch { setPdfState("error"); window.location.href = `/api/attempts/${r.attemptId}/pdf`; }
              }}>
                <span className="tile bg-red"><IconDoc /></span>
                <span className="grow">
                  <span style={{ display: "block" }}>{T("Natijani PDF qilib olish")}</span>
                  <span className="t-foot muted">{pdfState === "busy" ? T("Tayyorlanmoqda…") : pdfState === "sent" ? T("Botga yuborildi ✓ — chatni oching") : T("Fayl botga yuboriladi: ota-ona yoki o'qituvchiga jo'nating")}</span>
                </span>
                <IconChevronRight className="chev" size={18} />
              </button>
            )}
            <button className="row with-icon" onClick={() => { haptic.tap(); setCard(true); }}>
              <span className="tile bg-purple"><IconShare /></span>
              <span className="grow">{T("Natija kartochkasi")}</span>
              <IconChevronRight className="chev" size={18} />
            </button>
          </div>
        </section>
      </main>

      <div className="dock">
        <div><button className="btn filled block" onClick={onHome}>{homeLabel}</button></div>
      </div>

      {reviewQ && (
        <Sheet title={T("{label}-topshiriq", { label: reviewQ.label })} onClose={() => setReview(null)}>
          <QuestionView q={reviewQ} answers={answers} marks={marks} onChange={() => {}} onReport={() => onReport(r.variantId, reviewQ.label)} saveVariant={r.variantId} />
          {reviewQ.explanation && <div className="explain"><b>{T("Izoh|explain")}</b>{reviewQ.explanation}</div>}
          {idx >= 0 && <div className="btn-row">
            <button className="btn" disabled={idx <= 0} onClick={() => setReview(wrongLabels[idx - 1])}>{T("Oldingi xato")}</button>
            <button className="btn" disabled={idx >= wrongLabels.length - 1} onClick={() => setReview(wrongLabels[idx + 1])}>{T("Keyingi xato")}</button>
          </div>}
        </Sheet>
      )}
      {card && <ResultCard r={r} onClose={() => setCard(false)} />}
    </>
  );
}

const uniq = (keys: string[], labelOf: Map<string, string>) => [...new Set(keys.map((k) => labelOf.get(k) ?? k))];

/** Qayta topshirish: oldingi urinish bilan solishtirish (ball farqi, tuzatilgan/yangi xatolar, mavzular). */
function CompareCard({ c, labelOf, onOpen }: { c: CompareDto; labelOf: Map<string, string>; onOpen: (label: string) => void }) {
  const fixed = uniq(c.fixed, labelOf);
  const lost = uniq(c.lost, labelOf);
  const date = c.prevSubmittedAt ? new Date(c.prevSubmittedAt).toLocaleDateString("ru-RU", { day: "2-digit", month: "2-digit" }) : null;
  const sign = c.delta > 0 ? "up" : c.delta < 0 ? "down" : "same";
  return (
    <section className="section">
      <h2 className="section-h">{T("{n}-urinish · oldingisi bilan solishtirish", { n: c.attemptNo })}</h2>
      <div className="group">
        <div className="row compare-head">
          <div className="grow">
            <div className="t-foot muted">{T("Oldingi urinish")}{date ? ` (${date})` : ""}</div>
            <div className="cmp-prev">{T("{n} ball", { n: c.prevScore })}{c.prevLevel && c.prevLevel !== "—" ? ` · ${c.prevLevel}` : ""}</div>
          </div>
          <div className={`cmp-delta ${sign}`}>{c.delta > 0 ? `+${c.delta}` : c.delta === 0 ? "±0" : c.delta}</div>
        </div>
        <div className="row">
          <div className="grow">
            <div>{T("Tuzatilgan xatolar:")} <b className="good-t">{c.fixed.length}</b>{c.lost.length > 0 && <> · {T("yangi xatolar:")} <b className="bad-t">{c.lost.length}</b></>}</div>
            {fixed.length > 0 && <Chips labels={fixed} kind="good" onOpen={onOpen} />}
            {lost.length > 0 && <Chips labels={lost} kind="bad" onOpen={onOpen} />}
          </div>
        </div>
        {c.topics.slice(0, 4).map((t) => (
          <div className="row cmp-topic" key={t.id}>
            <span className="grow">{T(t.label)}</span>
            <span className="muted">{t.before}% → </span>
            <b className={t.after > t.before ? "good-t" : "bad-t"}>{t.after}%</b>
          </div>
        ))}
      </div>
      <p className="section-f">{c.delta > 0 ? T("Zo'r, o'sish bor!") + " " : c.delta < 0 ? T("Bu safar pastroq — yangi xatolarni ko'rib chiqing.") + " " : ""}{T("Yashil — oldin xato, endi to'g'ri; qizil — oldin to'g'ri, endi xato. Bosing: savolni ko'rish.")}</p>
    </section>
  );
}

function Chips({ labels, kind, onOpen }: { labels: string[]; kind: "good" | "bad"; onOpen: (label: string) => void }) {
  return (
    <div className="chips">
      {labels.map((l) => <button key={l} className={`chip ${kind}`} onClick={() => onOpen(l)}>{l}</button>)}
    </div>
  );
}
