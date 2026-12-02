"use client";
import { useEffect, type ReactNode } from "react";

/** iOS bottom sheet: grabber, sarlavha, o'ng tomonda yopish tugmasi. */
export function Sheet({ title, onClose, action, children }: { title: string; onClose: () => void; action?: ReactNode; children: ReactNode }) {
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => { document.body.style.overflow = prev; window.removeEventListener("keydown", onKey); };
  }, [onClose]);
  return (
    <>
      <div className="scrim" onClick={onClose} />
      <div className="sheet" role="dialog" aria-modal="true" aria-label={title}>
        <div className="grabber" />
        <div className="sheet-head">
          <h2 className="t-title3">{title}</h2>
          {action ?? <button className="btn small" onClick={onClose}>Yopish</button>}
        </div>
        {children}
      </div>
    </>
  );
}

/** Pastda qisqa xabar (2.2 s). */
export function Toast({ text }: { text: string }) {
  return <div className="toast" role="status">{text}</div>;
}
