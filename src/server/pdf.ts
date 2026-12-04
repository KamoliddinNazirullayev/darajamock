import { readFileSync } from "node:fs";
import path from "node:path";
import { PDFDocument, rgb, type PDFFont, type PDFPage } from "pdf-lib";
import fontkit from "@pdf-lib/fontkit";
import type { getResult } from "./attempts";
import { LEVEL_THRESHOLDS } from "@/lib/scoring";
import { tr, type Lang } from "@/lib/i18n";

type Result = Awaited<ReturnType<typeof getResult>>;

/**
 * Natija PDF (A4): ball, daraja, mavzular, xatolar jadvali. "Taxminiy natija" yozuvi har doim bor (3-qoida).
 * Shrift: Noto Sans (OFL), o'zbekcha ʻ ʼ va “ ” belgilari uchun.
 */
let fonts: { regular: Uint8Array; bold: Uint8Array } | null = null;
function loadFonts() {
  if (fonts) return fonts;
  const dir = path.join(process.cwd(), "assets", "fonts");
  fonts = { regular: readFileSync(path.join(dir, "NotoSans-Regular.ttf")), bold: readFileSync(path.join(dir, "NotoSans-Bold.ttf")) };
  return fonts;
}

const A4: [number, number] = [595.28, 841.89];
const M = 48;
const BLUE = rgb(0, 0.478, 1), GRAY = rgb(0.42, 0.42, 0.46), LIGHT = rgb(0.94, 0.94, 0.96), GREEN = rgb(0.2, 0.7, 0.35), RED = rgb(0.9, 0.23, 0.19), ORANGE = rgb(1, 0.58, 0), BLACK = rgb(0.08, 0.08, 0.1);

/** Matnni kenglikka sig'diradi (so'z bo'yicha). */
function wrap(text: string, font: PDFFont, size: number, width: number) {
  const lines: string[] = [];
  for (const para of text.split("\n")) {
    let line = "";
    for (const word of para.split(/\s+/)) {
      const t = line ? `${line} ${word}` : word;
      if (font.widthOfTextAtSize(t, size) <= width) line = t;
      else { if (line) lines.push(line); line = word; }
    }
    lines.push(line);
  }
  return lines;
}

export async function resultPdf(r: Result, who: { name: string; school?: string | null }, now = new Date(), lang: Lang = "uz") {
  const L = (s: string, v?: Record<string, string | number>) => tr(lang, s, v);
  const f = loadFonts();
  const doc = await PDFDocument.create();
  doc.registerFontkit(fontkit);
  // subset: true pdf-lib + fontkit da harflarni yo'qotadi (ma'lum xato) — shrift to'liq joylanadi
  const reg = await doc.embedFont(f.regular, { subset: false });
  const bold = await doc.embedFont(f.bold, { subset: false });
  doc.setTitle(L("DARAJA natija — {name}", { name: who.name }));
  doc.setCreator("DARAJA");

  let page: PDFPage = doc.addPage(A4);
  let y = A4[1] - M;
  const W = A4[0] - 2 * M;
  const text = (s: string, x: number, yy: number, size = 10, font = reg, color = BLACK) => page.drawText(s, { x, y: yy, size, font, color });
  const ensure = (h: number) => { if (y - h < M + 20) { footer(); page = doc.addPage(A4); y = A4[1] - M; } };
  const footer = () => text(L("Taxminiy natija: rasmiy Rasch hisobi emas. DARAJA — tarix fanidan milliy sertifikat mock imtihoni."), M, M - 18, 8, reg, GRAY);

  // Sarlavha
  page.drawRectangle({ x: 0, y: A4[1] - 110, width: A4[0], height: 110, color: BLUE });
  text("DARAJA", M, A4[1] - 52, 22, bold, rgb(1, 1, 1));
  text(L("Tarix · milliy sertifikat mock imtihoni natijasi"), M, A4[1] - 74, 11, reg, rgb(1, 1, 1));
  const date = (r.submittedAt ? new Date(r.submittedAt) : now).toLocaleDateString("en-GB", { timeZone: "Asia/Tashkent" }).replace(/\//g, ".");
  text(`${L(r.variantName)} · ${date}`, M, A4[1] - 94, 10, reg, rgb(1, 1, 1));
  y = A4[1] - 140;

  text(who.name, M, y, 16, bold); y -= 18;
  if (who.school) { text(who.school, M, y, 10, reg, GRAY); y -= 14; }
  y -= 10;

  // Ball kartasi
  const boxH = 86;
  page.drawRectangle({ x: M, y: y - boxH, width: W, height: boxH, color: LIGHT });
  text(String(r.scaledScore), M + 18, y - 56, 40, bold, BLUE);
  const sw = bold.widthOfTextAtSize(String(r.scaledScore), 40);
  text(L("/ 75 ball"), M + 24 + sw, y - 54, 12, reg, GRAY);
  text(L("Daraja: {l}", { l: r.level ?? "—" }), M + 250, y - 34, 16, bold);
  text(L("Xom ball: {a} / {b}", { a: r.rawScore, b: r.maxRaw }), M + 250, y - 54, 10, reg, GRAY);
  const correct = r.units.filter((u) => u.correct).length, empty = r.units.filter((u) => !u.given).length;
  text(L("To'g'ri {c} · xato {w} · javobsiz {e}", { c: correct, w: r.units.length - correct - empty, e: empty }), M + 250, y - 70, 10, reg, GRAY);
  y -= boxH + 10;
  for (const l of wrap(`${L(r.disclaimer)} ${L("Daraja chegaralari rasmiy tasdiqlanmagan ({list}).", { list: LEVEL_THRESHOLDS.map(([s, l]) => `${l} ${s}+`).join(", ") })}`, reg, 8.5, W)) { text(l, M, y, 8.5, reg, GRAY); y -= 11; }
  if (r.status === "expired") { text(L("Vaqt tugadi, javoblar avtomatik baholandi."), M, y, 8.5, reg, ORANGE); y -= 11; }
  y -= 14;

  // Mavzular
  text(L("Mavzular bo'yicha"), M, y, 13, bold); y -= 18;
  for (const t of r.topics.filter((x) => x.max > 0)) {
    ensure(22);
    text(L(t.label), M, y, 10);
    const pct = `${t.percent}%  (${t.correct}/${t.total})`;
    text(pct, M + W - reg.widthOfTextAtSize(pct, 10), y, 10, bold);
    page.drawRectangle({ x: M, y: y - 8, width: W, height: 4, color: LIGHT });
    page.drawRectangle({ x: M, y: y - 8, width: Math.max(2, (W * t.percent) / 100), height: 4, color: t.percent >= 70 ? GREEN : t.percent >= 40 ? ORANGE : RED });
    y -= 22;
  }
  y -= 8;

  // Xatolar jadvali
  const wrong = r.units.filter((u) => !u.correct);
  ensure(40);
  text(`${L("Xatolar va javobsizlar")} · ${wrong.length}`, M, y, 13, bold); y -= 18;
  const cols = [M, M + 60, M + 250];
  const head = () => {
    page.drawRectangle({ x: M, y: y - 4, width: W, height: 16, color: LIGHT });
    text("№", cols[0] + 4, y, 9, bold, GRAY); text(L("Sizning javob"), cols[1], y, 9, bold, GRAY); text(L("To'g'ri javob"), cols[2], y, 9, bold, GRAY);
    y -= 18;
  };
  head();
  for (const u of wrong) {
    const exp = wrap(u.expected, reg, 9.5, W - (cols[2] - M) - 4);
    const giv = wrap(u.given ?? "—", reg, 9.5, cols[2] - cols[1] - 10);
    const h = Math.max(exp.length, giv.length) * 12 + 4;
    if (y - h < M + 20) { footer(); page = doc.addPage(A4); y = A4[1] - M; head(); }
    text(u.key, cols[0] + 4, y, 9.5, bold);
    giv.forEach((l, i) => text(l, cols[1], y - i * 12, 9.5, reg, u.given ? RED : GRAY));
    exp.forEach((l, i) => text(l, cols[2], y - i * 12, 9.5, reg, GREEN));
    y -= h;
    page.drawLine({ start: { x: M, y: y + 6 }, end: { x: M + W, y: y + 6 }, thickness: 0.4, color: LIGHT });
  }
  if (!wrong.length) { text(L("Xato yo'q — barcha javoblar to'g'ri!"), M, y, 10, reg, GREEN); y -= 14; }
  footer();
  const bytes = await doc.save();
  const safe = who.name.replace(/[^\p{L}\p{N}]+/gu, "_").slice(0, 40) || (lang === "ru" ? "rezultat" : "natija");
  return { bytes, fileName: `DARAJA_${r.variantName.replace(/[^\w-]+/g, "")}_${safe}.pdf` };
}
