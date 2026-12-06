"use client";
import { useEffect, useState } from "react";
import type { ResultDto } from "@/lib/api-client";
import { haptic } from "@/lib/tg";
import { Sheet } from "./Sheet";
import { T } from "@/lib/i18n";
import { IconShare } from "./icons";

/** Natija kartochkasi: canvas'da 1080×1350 rasm (Instagram/Telegram uchun qulay nisbat). */
function drawCard(r: ResultDto): string {
  const W = 1080, H = 1350;
  const c = document.createElement("canvas");
  c.width = W; c.height = H;
  const g = c.getContext("2d")!;
  const font = (w: number, s: number) => `${w} ${s}px -apple-system, BlinkMacSystemFont, "SF Pro Display", "Helvetica Neue", Arial, sans-serif`;

  const bg = g.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, "#2B6BFF"); bg.addColorStop(.55, "#1D3FB8"); bg.addColorStop(1, "#0B1638");
  g.fillStyle = bg; g.fillRect(0, 0, W, H);
  g.fillStyle = "rgba(255,255,255,.10)";
  g.beginPath(); g.arc(W - 60, 120, 260, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.arc(80, H - 80, 200, 0, Math.PI * 2); g.fill();

  g.fillStyle = "#fff"; g.textBaseline = "alphabetic";
  g.font = font(800, 56); g.fillText("DARAJA", 80, 140);
  g.globalAlpha = .85; g.font = font(500, 34); g.fillText(T("Tarix · milliy sertifikat mock imtihoni"), 80, 196); g.globalAlpha = 1;

  // halqa
  const cx = W / 2, cy = 560, R = 230;
  g.lineWidth = 44; g.lineCap = "round";
  g.strokeStyle = "rgba(255,255,255,.22)"; g.beginPath(); g.arc(cx, cy, R, 0, Math.PI * 2); g.stroke();
  g.strokeStyle = "#fff"; g.beginPath(); g.arc(cx, cy, R, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, r.scaledScore / 75)); g.stroke();
  g.textAlign = "center";
  g.font = font(800, 150); g.fillText(String(r.scaledScore), cx, cy + 40);
  g.globalAlpha = .85; g.font = font(500, 40); g.fillText(T("/ 75 ball"), cx, cy + 105); g.globalAlpha = 1;

  // daraja
  g.font = font(700, 52);
  const lv = `${T("Daraja")}: ${r.level}`;
  const lw = g.measureText(lv).width + 80;
  g.fillStyle = "rgba(255,255,255,.2)";
  g.beginPath(); g.roundRect(cx - lw / 2, 860, lw, 96, 48); g.fill();
  g.fillStyle = "#fff"; g.fillText(lv, cx, 926);

  // eng kuchli 3 mavzu
  const top = [...r.topics].filter((t) => t.max > 0).sort((a, b) => b.percent - a.percent).slice(0, 3);
  g.textAlign = "left";
  let y = 1040;
  for (const t of top) {
    g.font = font(600, 32); g.fillText(T(t.label), 120, y);
    g.textAlign = "right"; g.fillText(`${t.percent}%`, W - 120, y); g.textAlign = "left";
    g.fillStyle = "rgba(255,255,255,.22)"; g.beginPath(); g.roundRect(120, y + 18, W - 240, 14, 7); g.fill();
    g.fillStyle = "#fff"; g.beginPath(); g.roundRect(120, y + 18, Math.max(14, ((W - 240) * t.percent) / 100), 14, 7); g.fill();
    y += 88;
  }
  g.globalAlpha = .75; g.font = font(500, 26); g.textAlign = "center";
  g.fillText(T("Taxminiy natija: rasmiy Rasch hisobi emas"), cx, H - 50);
  return c.toDataURL("image/png");
}

export function ResultCard({ r, onClose }: { r: ResultDto; onClose: () => void }) {
  const [src, setSrc] = useState("");
  const [note, setNote] = useState("");
  useEffect(() => { setSrc(drawCard(r)); }, [r]);

  async function share() {
    haptic.tap();
    try {
      const blob = await (await fetch(src)).blob();
      const file = new File([blob], "daraja-natija.png", { type: "image/png" });
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: T("DARAJA natijam") });
        return;
      }
    } catch (e) {
      if ((e as Error)?.name === "AbortError") return;
    }
    // Ulashish imkoni bo'lmasa (masalan Telegram Desktop): yuklab olish
    const a = document.createElement("a");
    a.href = src; a.download = "daraja-natija.png"; a.click();
    setNote(T("Agar rasm saqlanmasa: rasmni bosib turing va “Saqlash”ni tanlang."));
  }

  return (
    <Sheet title={T("Natija kartochkasi")} onClose={onClose}>
      {src ? <img className="card-img" src={src} alt={T("Natija: {n} ball, daraja {level}", { n: r.scaledScore, level: r.level })} /> : <div className="spinner" style={{ margin: "40px auto" }} />}
      <button className="btn filled block" style={{ marginTop: 14 }} onClick={share} disabled={!src}><IconShare size={20} /> {T("Ulashish yoki saqlash")}</button>
      <p className="section-f">{note || T("Rasmni do'stlaringiz yoki o'qituvchingizga yuboring.")}</p>
    </Sheet>
  );
}
