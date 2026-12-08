import { readFileSync } from "node:fs";
import path from "node:path";
import { PDFDocument, rgb, type PDFFont, type PDFPage } from "pdf-lib";
import fontkit from "@pdf-lib/fontkit";
import { existsSync } from "node:fs";
import type { getResult } from "./attempts";
import type { myMockResult } from "./mock-results";
import { localPayload } from "@/lib/question-lang";
import { sortedKeys } from "@/lib/order";
import { LEVEL_THRESHOLDS } from "@/lib/scoring";
import { tr, type Lang } from "@/lib/i18n";

type Result = Awaited<ReturnType<typeof getResult>>;
type MockResult = Awaited<ReturnType<typeof myMockResult>>;

/**
 * Natija PDF (A4): ball, daraja, mavzular, xatolar tahlili (savol matni, sizning javob va to'g'ri javob — matni bilan). "Taxminiy natija" yozuvi har doim bor (3-qoida).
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

type Unit = { key: string; no: number; label: string; given: string | null; expected: string; correct: boolean; points: number };
type QRow = { label: string; type: string; payload: unknown };

/** Xatolar tahlilidagi bitta band: savol matni va ikkala javob o'z matni bilan ("A) 1336 yil"). */
export type ReviewItem = { title: string; lines: string[]; image: string | null; given: string | null; expected: string };

/**
 * Xato va javobsiz birliklar uchun savol matni + javob matnlari. Faqat kalitsiz payload va birlikning `expected`
 * qiymatidan foydalanadi (kalitdagi yillar, izohlar chiqmaydi). Til — payload.ru bo'lsa ruscha.
 */
export function reviewItems(rows: QRow[], units: Unit[], lang: Lang): ReviewItem[] {
  const L = (s: string, v?: Record<string, string | number>) => tr(lang, s, v);
  const byLabel = new Map(rows.map((r) => [r.label, { type: r.type, p: localPayload(r.payload as Record<string, any>, lang) }]));
  const out: ReviewItem[] = [];
  for (const u of units) {
    if (u.correct) continue;
    const q = byLabel.get(u.label);
    if (!q) continue;
    const p = q.p as Record<string, any>;
    const lines: string[] = [];
    let image: string | null = null;
    let opt: (l: string) => string = (l) => l;
    let title = L("{label}-topshiriq", { label: u.label });
    if (q.type === "open") {
      const part = (p.parts as Array<{ label: string; prompt: string }>).find((x) => `${u.label}${x.label}` === u.key);
      if (p.stem) lines.push(p.stem);
      if (part) { title += ` · ${part.label})`; lines.push(`${part.label}) ${part.prompt}`); }
    } else if (q.type === "block_matching") {
      const sub = (p.questions as Array<{ no: number; stem: string }>).find((s) => String(s.no) === u.key);
      title = L("{label}-topshiriq", { label: u.key });
      const shared = p.shared_options as Record<string, { text: string }>;
      if (p.stem) lines.push(p.stem);
      for (const k of sortedKeys(Object.keys(shared))) lines.push(`${k}) ${shared[k].text}`);
      if (sub) lines.push(sub.stem);
      opt = (l) => (shared[l] ? `${l}) ${shared[l].text}` : l);
    } else {
      lines.push(p.stem);
      if (Array.isArray(p.items)) p.items.forEach((it: string | { text: string }, i: number) => lines.push(`${i + 1}. ${typeof it === "string" ? it : it.text}`));
      if (p.left) for (const k of sortedKeys(Object.keys(p.left))) lines.push(`${k}. ${p.left[k]}`);
      if (p.right) for (const k of sortedKeys(Object.keys(p.right))) lines.push(`${k}) ${p.right[k]}`);
      if (p.table) {
        const tb = p.table as { headers: string[]; rows: string[][] };
        lines.push(tb.headers.join(" | "));
        for (const r of tb.rows) lines.push(r.join(" | "));
      }
      if (Array.isArray(p.facts)) p.facts.forEach((f: string, i: number) => lines.push(`${i + 1}. ${f}`));
      if (typeof p.image === "string") image = p.image;
      const options = (p.options ?? {}) as Record<string, string>;
      opt = (l) => (options[l] ? `${l}) ${options[l]}` : l);
    }
    const isOpen = q.type === "open";
    out.push({
      title,
      lines: lines.filter(Boolean),
      image,
      given: u.given === null || u.given === "" ? null : isOpen ? u.given : opt(u.given),
      expected: isOpen ? u.expected : opt(u.expected),
    });
  }
  return out;
}

/** public/exam-img dagi rasm (PNG/JPEG) baytlari; topilmasa null. */
function readImage(src: string) {
  if (!src.startsWith("/exam-img/") || src.includes("..")) return null;
  const file = path.join(process.cwd(), "public", src);
  return existsSync(file) ? readFileSync(file) : null;
}

type Spec = {
  docTitle: string;
  subtitle: string;
  meta: string;
  who: { name: string; school?: string | null };
  score: number;
  /** ball kartasining o'ng tomoni: birinchisi katta (daraja), qolganlari kulrang */
  side: string[];
  notes: string[];
  warn?: string | null;
  footer: string;
  topics: Array<{ label: string; percent: number; correct: number; total: number; max: number }>;
  review: ReviewItem[];
  fileBase: string;
};

async function buildPdf(s: Spec, lang: Lang) {
  const L = (x: string, v?: Record<string, string | number>) => tr(lang, x, v);
  const f = loadFonts();
  const doc = await PDFDocument.create();
  doc.registerFontkit(fontkit);
  // subset: true pdf-lib + fontkit da harflarni yo'qotadi (ma'lum xato) — shrift to'liq joylanadi
  const reg = await doc.embedFont(f.regular, { subset: false });
  const bold = await doc.embedFont(f.bold, { subset: false });
  doc.setTitle(s.docTitle);
  doc.setCreator("DARAJA");

  let page: PDFPage = doc.addPage(A4);
  let y = A4[1] - M;
  const W = A4[0] - 2 * M;
  const text = (str: string, x: number, yy: number, size = 10, font = reg, color = BLACK) => page.drawText(str, { x, y: yy, size, font, color });
  const footer = () => text(s.footer, M, M - 18, 8, reg, GRAY);
  const newPage = () => { footer(); page = doc.addPage(A4); y = A4[1] - M; };
  const ensure = (h: number) => { if (y - h < M + 20) newPage(); };
  /** o'ralgan matn, kerak bo'lsa yangi sahifada davom etadi */
  const para = (str: string, size: number, font: PDFFont, color: ReturnType<typeof rgb>, x = M, width = W, lh = size + 3) => {
    for (const l of wrap(str, font, size, width)) { ensure(lh); text(l, x, y, size, font, color); y -= lh; }
  };

  // Sarlavha
  page.drawRectangle({ x: 0, y: A4[1] - 110, width: A4[0], height: 110, color: BLUE });
  text("DARAJA", M, A4[1] - 52, 22, bold, rgb(1, 1, 1));
  text(s.subtitle, M, A4[1] - 74, 11, reg, rgb(1, 1, 1));
  text(s.meta, M, A4[1] - 94, 10, reg, rgb(1, 1, 1));
  y = A4[1] - 140;

  text(s.who.name, M, y, 16, bold); y -= 18;
  if (s.who.school) { text(s.who.school, M, y, 10, reg, GRAY); y -= 14; }
  y -= 10;

  // Ball kartasi
  const boxH = 86;
  page.drawRectangle({ x: M, y: y - boxH, width: W, height: boxH, color: LIGHT });
  text(String(s.score), M + 18, y - 56, 40, bold, BLUE);
  const sw = bold.widthOfTextAtSize(String(s.score), 40);
  text(L("/ 75 ball"), M + 24 + sw, y - 54, 12, reg, GRAY);
  s.side.forEach((l, i) => (i === 0 ? text(l, M + 250, y - 34, 16, bold) : text(l, M + 250, y - 38 - i * 16, 10, reg, GRAY)));
  y -= boxH + 10;
  for (const n of s.notes) for (const l of wrap(n, reg, 8.5, W)) { text(l, M, y, 8.5, reg, GRAY); y -= 11; }
  if (s.warn) { text(s.warn, M, y, 8.5, reg, ORANGE); y -= 11; }
  y -= 14;

  // Mavzular
  text(L("Mavzular bo'yicha"), M, y, 13, bold); y -= 18;
  for (const t of s.topics.filter((x) => x.max > 0)) {
    ensure(22);
    text(L(t.label), M, y, 10);
    const pct = `${t.percent}%  (${t.correct}/${t.total})`;
    text(pct, M + W - reg.widthOfTextAtSize(pct, 10), y, 10, bold);
    page.drawRectangle({ x: M, y: y - 8, width: W, height: 4, color: LIGHT });
    page.drawRectangle({ x: M, y: y - 8, width: Math.max(2, (W * t.percent) / 100), height: 4, color: t.percent >= 70 ? GREEN : t.percent >= 40 ? ORANGE : RED });
    y -= 22;
  }
  y -= 8;

  // Xatolar tahlili: savol matni, sizning javob, to'g'ri javob
  ensure(60);
  text(`${L("Xatolar va javobsizlar")} · ${s.review.length}`, M, y, 13, bold); y -= 20;
  if (!s.review.length) { text(L("Xato yo'q — barcha javoblar to'g'ri!"), M, y, 10, reg, GREEN); y -= 14; }
  const images = new Map<string, Awaited<ReturnType<typeof doc.embedPng>> | null>();
  for (const it of s.review) {
    ensure(70);
    page.drawRectangle({ x: M, y: y - 5, width: W, height: 18, color: LIGHT });
    text(it.title, M + 6, y, 10.5, bold, BLUE); y -= 22;
    for (const l of it.lines) para(l, 9.5, reg, BLACK, M + 6, W - 12);
    if (it.image) {
      if (!images.has(it.image)) {
        const b = readImage(it.image);
        let img = null;
        try { img = b ? (it.image.endsWith(".png") ? await doc.embedPng(b) : await doc.embedJpg(b)) : null; } catch { img = null; }
        images.set(it.image, img);
      }
      const img = images.get(it.image);
      if (img) {
        const scale = Math.min((W - 12) / img.width, 300 / img.height);
        const w = img.width * scale, h = img.height * scale;
        ensure(h + 8);
        page.drawImage(img, { x: M + 6, y: y - h + 6, width: w, height: h });
        y -= h + 8;
      }
    }
    y -= 4;
    const lab = 118;
    const ans = (label: string, val: string, color: ReturnType<typeof rgb>) => {
      const ls = wrap(val, bold, 10, W - lab - 12);
      ensure(ls.length * 13 + 2);
      text(label, M + 6, y, 10, reg, GRAY);
      ls.forEach((l, i) => text(l, M + lab, y - i * 13, 10, bold, color));
      y -= ls.length * 13 + 2;
    };
    ensure(32); // ikkala javob qatori bir sahifada
    ans(L("Sizning javobingiz:"), it.given ?? L("javob berilmagan"), it.given ? RED : GRAY);
    ans(L("To'g'ri javob:"), it.expected, GREEN);
    y -= 12;
  }
  footer();
  const bytes = await doc.save();
  const safe = s.who.name.replace(/[^\p{L}\p{N}]+/gu, "_").slice(0, 40) || (lang === "ru" ? "rezultat" : "natija");
  return { bytes, fileName: `DARAJA_${s.fileBase}_${safe}.pdf` };
}

const fmtDate = (d: Date) => d.toLocaleDateString("en-GB", { timeZone: "Asia/Tashkent" }).replace(/\//g, ".");

/** Oddiy imtihon natijasi. */
export async function resultPdf(r: Result, who: { name: string; school?: string | null }, now = new Date(), lang: Lang = "uz") {
  const L = (s: string, v?: Record<string, string | number>) => tr(lang, s, v);
  const correct = r.units.filter((u) => u.correct).length, empty = r.units.filter((u) => !u.given).length;
  return buildPdf({
    docTitle: L("DARAJA natija — {name}", { name: who.name }),
    subtitle: L("Tarix · milliy sertifikat mock imtihoni natijasi"),
    meta: `${L(r.variantName)} · ${fmtDate(r.submittedAt ? new Date(r.submittedAt) : now)}`,
    who,
    score: r.scaledScore,
    side: [
      L("Daraja: {l}", { l: r.level ?? "—" }),
      L("Xom ball: {a} / {b}", { a: r.rawScore, b: r.maxRaw }),
      L("To'g'ri {c} · xato {w} · javobsiz {e}", { c: correct, w: r.units.length - correct - empty, e: empty }),
    ],
    notes: [`${L(r.disclaimer)} ${L("Daraja chegaralari rasmiy tasdiqlanmagan ({list}).", { list: LEVEL_THRESHOLDS.map(([s, l]) => `${l} ${s}+`).join(", ") })}`],
    warn: r.status === "expired" ? L("Vaqt tugadi, javoblar avtomatik baholandi.") : null,
    footer: L("Taxminiy natija: rasmiy Rasch hisobi emas. DARAJA — tarix fanidan milliy sertifikat mock imtihoni."),
    topics: r.topics,
    review: reviewItems(r.questions, r.units, lang),
    fileBase: r.variantName.replace(/[^\w-]+/g, ""),
  }, lang);
}

/** Haftalik Rasch mock natijasi (faqat e'londan keyin — myMockResult tekshiradi). */
export async function mockResultPdf(r: MockResult, rows: QRow[], who: { name: string; school?: string | null }, lang: Lang = "uz") {
  const L = (s: string, v?: Record<string, string | number>) => tr(lang, s, v);
  const empty = r.units.filter((u) => !u.given).length;
  return buildPdf({
    docTitle: L("DARAJA natija — {name}", { name: who.name }),
    subtitle: L("Haftalik Rasch Mock natijasi"),
    meta: `${r.title} · ${fmtDate(new Date(r.startsAt))}`,
    who,
    score: r.score,
    side: [
      L("Daraja: {l}", { l: r.level ?? "—" }),
      r.rank ? `${L("{r}-o'rin", { r: r.rank })} · ${L("{n} ishtirokchi", { n: r.participants })}` : L("{n} ishtirokchi", { n: r.participants }),
      L("To'g'ri {c} · xato {w} · javobsiz {e}", { c: r.correct, w: r.total - r.correct - empty, e: empty }),
    ],
    notes: [`${L(r.disclaimer)}${r.method === "raw" ? ` ${L("Ishtirokchilar kam bo'lgani uchun ball to'g'ri javoblar ulushidan hisoblandi.")}` : ""}`],
    footer: L("Taxminiy natija. DARAJA — tarix fanidan milliy sertifikat mock imtihoni."),
    topics: r.topics,
    review: reviewItems(rows, r.units, lang),
    fileBase: "Mock",
  }, lang);
}
