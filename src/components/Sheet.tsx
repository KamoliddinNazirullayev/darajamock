"use client";
import { useEffect, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { T } from "@/lib/i18n";

/** iOS bottom sheet: grabber, sarlavha, o'ng tomonda yopish tugmasi. */
export function Sheet({ title, onClose, action, children }: { title: string; onClose: () => void; action?: ReactNode; children: ReactNode }) {
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => { document.body.style.overflow = prev; window.removeEventListener("keydown", onKey); };
  }, [onClose]);
  // body'ga portal: ota elementdagi transform (kirish animatsiyasi) position:fixed ni buzmasin
  return createPortal(
    <>
      <div className="scrim" onClick={onClose} />
      <div className="sheet" role="dialog" aria-modal="true" aria-label={title}>
        <div className="grabber" />
        <div className="sheet-head">
          <h2 className="t-title3">{title}</h2>
          {action ?? <button className="btn small" onClick={onClose}>{T("Yopish")}</button>}
        </div>
        {children}
      </div>
    </>,
    document.body,
  );
}

/** Pastda qisqa xabar (2.2 s). */
export function Toast({ text }: { text: string }) {
  return <div className="toast" role="status">{text}</div>;
}
