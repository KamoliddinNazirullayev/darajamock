"use client";
import { vname } from "@/lib/variants";
import { useState } from "react";
import { api, type ReportReason } from "@/lib/api-client";
import { haptic } from "@/lib/tg";
import { Sheet } from "./Sheet";
import { T } from "@/lib/i18n";
import { IconCheck } from "./icons";

const REASONS: Array<[ReportReason, string]> = [
  ["question", "Savol matnida xato"],
  ["options", "Javob variantlarida xato"],
  ["answer", "To'g'ri javob noto'g'ri ko'rsatilgan"],
  ["image", "Rasm yoki jadval ko'rinmayapti"],
  ["other", "Boshqa"],
];

/** "Savolda xato bor": sabab + izoh. Yuborilgach adminlarga bot orqali boradi. */
export function ReportSheet({ variantId, label, onClose, onSent }: { variantId: string; label: string; onClose: () => void; onSent: () => void }) {
  const [reason, setReason] = useState<ReportReason | null>(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function send() {
    if (!reason) return;
    setBusy(true);
    setError("");
    try {
      await api.report(variantId, label, reason, message);
      haptic.success();
      onSent();
    } catch (e) {
      setError(e instanceof Error ? e.message : T("Yuborib bo'lmadi"));
      setBusy(false);
    }
  }

  return (
    <Sheet
      title={`${vname(variantId)} · ${T("{label}-topshiriq", { label })}`}
      onClose={onClose}
      action={<button className="btn small" style={{ background: "var(--tint)", color: "#fff" }} onClick={send} disabled={!reason || busy || (reason === "other" && !message.trim())}>{busy ? "…" : T("Yuborish")}</button>}
    >
      <p className="t-sub muted" style={{ margin: "0 4px 14px" }}>{T("Nima noto'g'ri? Xabaringiz o'qituvchiga boradi va savol tekshiriladi.")}</p>
      <div className="group choice-list" role="radiogroup">
        {REASONS.map(([id, text]) => (
          <button key={id} type="button" role="radio" aria-checked={reason === id} className="row" onClick={() => { haptic.select(); setReason(id); }}>
            <span className="grow">{T(text)}</span>
            <span className="radio">{reason === id && <IconCheck size={14} strokeWidth={3} />}</span>
          </button>
        ))}
      </div>
      <h3 className="section-h" style={{ marginTop: 22 }}>{reason === "other" ? T("Izoh") : T("Izoh (ixtiyoriy)")}</h3>
      <textarea className="textarea" maxLength={1000} value={message} onChange={(e) => setMessage(e.target.value)} placeholder={T("Masalan: B variantda yil noto'g'ri yozilgan")} />
      {error && <p className="err t-foot" style={{ margin: "8px 4px 0" }}>{error}</p>}
    </Sheet>
  );
}
