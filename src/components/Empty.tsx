"use client";
import type { ReactNode } from "react";
import { haptic } from "@/lib/tg";
import { T } from "@/lib/i18n";

export type EmptyAction = { label: string; onClick: () => void; icon?: ReactNode; primary?: boolean };
type Tone = "blue" | "green" | "orange" | "purple" | "red" | "indigo" | "teal";

/**
 * Bo'sh holat: rangli belgi, sarlavha, tushuntirish va 1–2 ta keyingi qadam tugmasi.
 * `card` — sahifa ichidagi kichikroq kartochka (masalan bosh sahifada).
 * Matnlar (sarlavha, matn-satr, qadamlar, tugmalar) shu yerda tarjima qilinadi — o'zbekcha bering.
 */
export function EmptyState({ icon, tone = "blue", title, text, actions = [], card = false, steps }: {
  icon: ReactNode; tone?: Tone; title: string; text?: ReactNode; actions?: EmptyAction[]; card?: boolean;
  /** qisqa "qanday ishlaydi" qadamlari */
  steps?: string[];
}) {
  return (
    <section className={`empty-state${card ? " card" : ""}`} data-tone={tone}>
      <div className="es-art" aria-hidden="true">
        <span className="es-ring" />
        <span className="es-icon">{icon}</span>
      </div>
      <h2 className="es-title">{T(title)}</h2>
      {text && <p className="es-text">{typeof text === "string" ? T(text) : text}</p>}
      {steps && steps.length > 0 && (
        <ol className="es-steps">
          {steps.map((s, i) => <li key={i}><span>{i + 1}</span>{T(s)}</li>)}
        </ol>
      )}
      {actions.length > 0 && (
        <div className="es-actions">
          {actions.map((a) => (
            <button key={a.label} className={`btn ${a.primary ? "filled" : "tinted"}`} onClick={() => { haptic.tap(); a.onClick(); }}>
              {a.icon}{T(a.label)}
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
