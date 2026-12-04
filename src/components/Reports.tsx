"use client";
import { useEffect, useState } from "react";
import { api, type MyReportsDto } from "@/lib/api-client";
import { haptic } from "@/lib/tg";
import { IconChevronLeft, IconFlag } from "./icons";
import { EmptyState } from "./Empty";
import { T } from "@/lib/i18n";

const STATUS = {
  open: { label: "Ko'rib chiqilmoqda", cls: "st-open" },
  fixed: { label: "Tuzatildi", cls: "st-fixed" },
  reviewed: { label: "Ko'rib chiqildi", cls: "st-reviewed" },
} as const;

const fmt = (iso: string) =>
  new Date(iso).toLocaleDateString("en-GB", { day: "2-digit", month: "2-digit", year: "numeric", timeZone: "Asia/Tashkent" }).replace(/\//g, ".");

/** Mening xabarlarim: "Savolda xato bor" xabarlari va ularning holati. */
export function ReportsView({ onBack }: { onBack: () => void }) {
  const [d, setD] = useState<MyReportsDto | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    api.myReports().then((r) => { setD(r); if (r.fresh) api.myReportsSeen().catch(() => {}); }).catch((e) => setError(e.message));
  }, []);

  return (
    <main className="screen enter">
      <button className="btn plain back-btn" style={{ marginLeft: -8 }} onClick={() => { haptic.select(); onBack(); }}><IconChevronLeft size={20} />{T("Profil")}</button>
      <h1 className="t-large">{T("Mening xabarlarim")}</h1>
      {!!d?.items.length && <p className="t-sub muted" style={{ margin: "6px 0 0" }}>{T("Savolda xato topsangiz, savol sarlavhasidagi ⚑ Xato bor tugmasini bosing. Mualliflar tekshiradi, javobi shu yerda va botda chiqadi.")}</p>}
      {error && <p className="err t-foot">{error}</p>}
      {!d && !error && <div className="spinner" style={{ margin: "40px auto" }} />}
      {d && d.items.length === 0 && (
        <EmptyState icon={<IconFlag />} tone="indigo" title="Hali xabar yo'q"
          text="Savolda xato ko'rsangiz, bizga yozing — mualliflar tekshiradi va tuzatadi."
          steps={["Savol sarlavhasidagi ⚑ Xato bor tugmasini bosing", "Sababini tanlang, kerak bo'lsa izoh yozing", "Holati shu yerda va botda ko'rinadi"]} />
      )}
      {d && d.items.length > 0 && (
        <>
          <div className="mini-stats">
            <div className="mini"><b>{d.items.length}</b><span>{T("yuborilgan")}</span></div>
            <div className="mini good"><b>{d.fixed}</b><span>{T("tuzatildi")}</span></div>
            <div className="mini"><b>{d.open}</b><span>{T("kutilmoqda")}</span></div>
          </div>
          <section className="section">
            <div className="group">
              {d.items.map((r) => (
                <div className="row report-row" key={r.id}>
                  <span className="grow">
                    <span className="rr-top">
                      <b>{T(r.variantName)}, {T("{label}-topshiriq", { label: r.label })}</b>
                      {r.fresh && <span className="dot" aria-label={T("yangi")} />}
                    </span>
                    <span className="t-foot muted" style={{ display: "block" }}>{T(r.reason)}{r.message ? ` · «${r.message}»` : ""}</span>
                    <span className="t-cap muted">{fmt(r.createdAt)}{r.resolvedAt && r.status !== "open" ? ` → ${fmt(r.resolvedAt)}` : ""}</span>
                  </span>
                  <span className={`status ${STATUS[r.status].cls}`}>{T(STATUS[r.status].label)}</span>
                </div>
              ))}
            </div>
            <p className="section-f">{T("«Ko'rib chiqildi» — tekshirildi, lekin savolni o'zgartirish kerak bo'lmadi.")}</p>
          </section>
        </>
      )}
    </main>
  );
}
