"use client";
import { useEffect, useState } from "react";
import type { ResultDto } from "@/lib/api-client";
import { IconInfo } from "./icons";

const R = 84;
const C = 2 * Math.PI * R;

/** Natija: halqali ko'rsatkich, daraja, qisqa statistika va xatolar ro'yxati. */
export function ResultView({ r, onHome }: { r: ResultDto; onHome: () => void }) {
  const [shown, setShown] = useState(0); // halqa 0 dan to'lib boradi
  useEffect(() => {
    const t = requestAnimationFrame(() => setShown(Math.min(1, r.scaledScore / 75)));
    return () => cancelAnimationFrame(t);
  }, [r.scaledScore]);

  const wrong = r.units.filter((u) => !u.correct);
  const empty = wrong.filter((u) => !u.given).length;
  const correct = r.units.length - wrong.length;

  return (
    <>
      <main className="screen enter">
        <h1 className="t-large" style={{ marginTop: 8 }}>Natija</h1>

        <section className="ring-card">
          <div className="ring" role="img" aria-label={`${r.scaledScore} ball, 75 dan`}>
            <svg viewBox="0 0 196 196">
              <defs>
                <linearGradient id="ringGrad" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#5AC8FA" /><stop offset="55%" stopColor="#007AFF" /><stop offset="100%" stopColor="#AF52DE" />
                </linearGradient>
              </defs>
              <circle className="track" cx="98" cy="98" r={R} fill="none" strokeWidth="16" />
              <circle className="bar" cx="98" cy="98" r={R} fill="none" strokeWidth="16" strokeLinecap="round"
                strokeDasharray={C} strokeDashoffset={C * (1 - shown)} />
            </svg>
            <div className="center">
              <div className="num">{r.scaledScore}</div>
              <div className="of">/ 75 ball</div>
            </div>
          </div>
          <div className="level-badge">Daraja: {r.level}</div>
        </section>

        <div className="mini-stats">
          <div className="mini good"><b>{correct}</b><span>to&apos;g&apos;ri</span></div>
          <div className="mini bad"><b>{wrong.length - empty}</b><span>xato</span></div>
          <div className="mini"><b>{empty}</b><span>javobsiz</span></div>
        </div>

        <div className="notice t-foot">
          <IconInfo />
          <div>
            <b>{r.disclaimer}</b> Xom ball: {r.rawScore} / {r.maxRaw}. Daraja chegaralari rasmiy tasdiqlanmagan.
            {r.status === "expired" && <> Vaqt tugadi, javoblaringiz avtomatik baholandi.</>}
          </div>
        </div>

        {wrong.length > 0 && (
          <section className="section">
            <h2 className="section-h">Xatolar va javobsizlar · {wrong.length}</h2>
            <div className="group">
              {wrong.map((u) => (
                <div className="row review-row" key={u.key}>
                  <span className="no">{u.key}</span>
                  <div className="grow ans">
                    <span className={`given${u.given ? "" : " empty"}`}>{u.given ?? "javob yo'q"}</span>
                    {"  →  "}
                    <span className="exp">{u.expected}</span>
                  </div>
                </div>
              ))}
            </div>
            <p className="section-f">Ochiq savollarda boshqa to&apos;g&apos;ri yozilishlar ham qabul qilinishi mumkin: ko&apos;rsatilgani asosiy variant.</p>
          </section>
        )}
      </main>

      <div className="dock">
        <div><button className="btn filled block" onClick={onHome}>Bosh sahifaga qaytish</button></div>
      </div>
    </>
  );
}
