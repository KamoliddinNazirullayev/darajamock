import writeXlsxFile from "write-excel-file/node";
import { and, eq, sql } from "drizzle-orm";
import { surveyResponses, users } from "@/db/schema";
import { SEGMENTS, type Segment } from "@/lib/custdev";
import { OTHER_MAX, SURVEYS, surveyById, type Survey, type SurveyAnswer } from "@/lib/survey";
import { ApiError, type Db } from "./attempts";
import { custdevPeople } from "./custdev";
import { tashkentDay } from "./daily";

/**
 * Bot orqali so'rovnoma: o'quvchi tomoni (holat, javob, yakun) va admin natijalari (kesimlar, Excel).
 * Javob Telegram ID ga bog'langan (maxfiy, anonim emas). Kalit yo'q — savollar va variantlar ochiq.
 */
type Answers = Record<string, SurveyAnswer>;

function need(id: string): Survey {
  const s = surveyById(id);
  if (!s) throw new ApiError(404, "So'rovnoma topilmadi");
  return s;
}

const answeredAll = (s: Survey, a: Answers) => s.questions.every((q) => a[q.id]?.o);

/** O'quvchi so'rovnomani ochdi: yozuv yaratiladi ("ochgan, tugatmagan" hisobi uchun), holat qaytadi. */
export async function surveyState(db: Db, userId: number, id: string) {
  const s = need(id);
  if (s.active) await db.insert(surveyResponses).values({ surveyId: id, userId }).onConflictDoNothing();
  const [r] = await db.select().from(surveyResponses).where(and(eq(surveyResponses.surveyId, id), eq(surveyResponses.userId, userId)));
  return { survey: s, answers: (r?.answers ?? {}) as Answers, finished: !!r?.finishedAt, closed: !s.active };
}

/** Bitta savolga javob (darhol saqlanadi). Yakunlangandan keyin o'zgarmaydi. */
export async function surveyAnswer(db: Db, userId: number, id: string, input: { q?: unknown; o?: unknown; other?: unknown }) {
  const s = need(id);
  if (!s.active) throw new ApiError(409, "So'rovnoma yopilgan");
  const q = s.questions.find((x) => x.id === input.q);
  const opt = q?.options.find((x) => x.id === input.o);
  if (!q || !opt) throw new ApiError(400, "Javob noto'g'ri");
  const other = opt.other && typeof input.other === "string" ? input.other.trim().slice(0, OTHER_MAX) : "";
  const value: SurveyAnswer = other ? { o: opt.id, other } : { o: opt.id };
  await db.insert(surveyResponses).values({ surveyId: id, userId }).onConflictDoNothing();
  const [r] = await db.update(surveyResponses)
    .set({ answers: sql`${surveyResponses.answers} || ${JSON.stringify({ [q.id]: value })}::jsonb`, updatedAt: new Date() })
    .where(and(eq(surveyResponses.surveyId, id), eq(surveyResponses.userId, userId), sql`${surveyResponses.finishedAt} is null`))
    .returning({ answers: surveyResponses.answers });
  if (!r) throw new ApiError(409, "Siz bu so'rovnomani allaqachon yakunlagansiz");
  return { answers: r.answers as Answers };
}

/** Yakunlash: barcha savollarga javob berilgan bo'lishi shart. Takror chaqirilsa ham xato emas. */
export async function surveySubmit(db: Db, userId: number, id: string) {
  const s = need(id);
  const [r] = await db.select().from(surveyResponses).where(and(eq(surveyResponses.surveyId, id), eq(surveyResponses.userId, userId)));
  if (r?.finishedAt) return { finished: true };
  if (!s.active) throw new ApiError(409, "So'rovnoma yopilgan");
  if (!r || !answeredAll(s, r.answers as Answers)) throw new ApiError(400, "Avval barcha savollarga javob bering");
  await db.update(surveyResponses).set({ finishedAt: new Date(), updatedAt: new Date() }).where(eq(surveyResponses.id, r.id));
  return { finished: true };
}

// ---------------- admin ----------------

export type SurveyStatus = "finished" | "unfinished";
export type SurveyFilter = { segment?: Segment | "admin" | null; status?: SurveyStatus | null; q1?: string | null };
type Row = { tg: number; username: string; name: string; language: string; segment: Segment | "admin"; status: SurveyStatus; started: Date; finished: Date | null; answers: Answers };

/** Javob berganlar + ularning segmenti (CustDev qoidasi; admin akkauntlari "admin"). */
async function rows(db: Db, id: string): Promise<Row[]> {
  const list = await db.select({
    tg: users.telegramId, username: users.username, first: users.firstName, last: users.lastName, full: users.fullName, language: users.language,
    answers: surveyResponses.answers, started: surveyResponses.startedAt, finished: surveyResponses.finishedAt,
  }).from(surveyResponses).innerJoin(users, eq(users.id, surveyResponses.userId)).where(eq(surveyResponses.surveyId, id));
  const seg = new Map((await custdevPeople(db)).map((p) => [p.telegramId, p.segment]));
  return list.map((r) => ({
    tg: r.tg, username: r.username ?? "", name: r.full ?? [r.first, r.last].filter(Boolean).join(" "), language: r.language ?? "",
    segment: seg.get(r.tg) ?? "admin", status: r.finished ? "finished" : "unfinished",
    started: r.started, finished: r.finished, answers: (r.answers ?? {}) as Answers,
  }));
}

const match = (r: Row, f: SurveyFilter) =>
  (!f.segment || r.segment === f.segment) && (!f.status || r.status === f.status) && (!f.q1 || r.answers.q1?.o === f.q1);

/** Admin: so'rovnomalar ro'yxati (ochgan / tugatgan soni). */
export async function surveyList(db: Db) {
  const counts = await db.select({
    id: surveyResponses.surveyId,
    opened: sql<number>`count(*)::int`,
    finished: sql<number>`count(${surveyResponses.finishedAt})::int`,
  }).from(surveyResponses).groupBy(surveyResponses.surveyId);
  const by = new Map(counts.map((c) => [c.id, c]));
  return SURVEYS.map((s) => ({ id: s.id, title: s.title, active: s.active, questions: s.questions.length, opened: by.get(s.id)?.opened ?? 0, finished: by.get(s.id)?.finished ?? 0 }));
}

/** Admin: natijalar — umumiy raqamlar, segmentlar, har savol bo'yicha taqsimot va "Boshqa" matnlari; filtrlar bilan. */
export async function surveyResults(db: Db, id: string, f: SurveyFilter = {}) {
  const s = need(id);
  const all = await rows(db, id);
  const sel = all.filter((r) => match(r, f));
  const segments = (["active", "once", "start", "teacher", "admin"] as const)
    .map((k) => ({ id: k, label: k === "admin" ? "Admin" : SEGMENTS[k].label, count: all.filter((r) => r.segment === k).length }))
    .filter((x) => x.count > 0);
  return {
    survey: { id: s.id, title: s.title, active: s.active },
    totals: { opened: all.length, finished: all.filter((r) => r.status === "finished").length, unfinished: all.filter((r) => r.status === "unfinished").length },
    selected: sel.length,
    segments,
    questions: s.questions.map((q) => {
      const given = sel.filter((r) => r.answers[q.id]?.o);
      return {
        id: q.id, text: q.text, answered: given.length,
        options: q.options.map((o) => ({ id: o.id, text: o.text, count: given.filter((r) => r.answers[q.id].o === o.id).length })),
        others: given.map((r) => r.answers[q.id].other).filter((x): x is string => !!x),
      };
    }),
  };
}

type Cell = { value?: string | number; fontWeight?: "bold"; wrap?: boolean; backgroundColor?: string } | null;
const head = (v: string): Cell => ({ value: v, fontWeight: "bold", backgroundColor: "#E8EEFF" });
const txt = (v: string | number | null | undefined, wrap = false): Cell => (v === null || v === undefined || v === "" ? null : { value: v, wrap });
const tsh = (d: Date | null) => (d ? new Date(d.getTime() + 5 * 3600_000).toISOString().slice(0, 16).replace("T", " ") : "");

/**
 * Excel: "Xulosa" (savollar bo'yicha soni va foiz — tugatganlar), "Javoblar" (har bir odam: Telegram ID, username, segment, holat, javoblar),
 * "Ochmaganlar" (botdagi/ilovadagi, so'rovnomani ochmagan — eslatma uchun).
 */
export async function surveyXlsx(db: Db, id: string, now = new Date()) {
  const s = need(id);
  const all = await rows(db, id);
  const fin = all.filter((r) => r.status === "finished");
  const optText = (qid: string, a?: SurveyAnswer) => {
    if (!a) return "";
    const o = s.questions.find((q) => q.id === qid)?.options.find((x) => x.id === a.o);
    return o ? (a.other ? `${o.text.uz}: ${a.other}` : o.text.uz) : a.o;
  };
  const segLabel = (k: Row["segment"]) => (k === "admin" ? "Admin" : SEGMENTS[k].label);

  const summary: Cell[][] = [
    [{ value: s.title.uz, fontWeight: "bold" }],
    [txt(`Sana: ${tashkentDay(now)} · Ochgan: ${all.length} · Tugatgan: ${fin.length} · Tugatmagan: ${all.length - fin.length}. Foizlar — tugatganlar bo'yicha.`)],
    [],
  ];
  for (const [i, q] of s.questions.entries()) {
    summary.push([head(`${i + 1}. ${q.text.uz}`), head("Soni"), head("%")]);
    for (const o of q.options) {
      const n = fin.filter((r) => r.answers[q.id]?.o === o.id).length;
      summary.push([txt(o.text.uz, true), txt(n), txt(fin.length ? Math.round((n / fin.length) * 1000) / 10 : 0)]);
    }
    const others = fin.map((r) => r.answers[q.id]?.other).filter(Boolean);
    if (others.length) summary.push([txt(`Boshqa (matn): ${others.join(" | ")}`, true)]);
    summary.push([]);
  }

  const answers: Cell[][] = [
    ["Telegram ID", "Username", "Ism", "Segment", "Til", "Holat", "Boshlagan", "Tugatgan", ...s.questions.map((q, i) => `${i + 1}. ${q.text.uz}`)].map(head),
    ...all
      .sort((a, b) => (a.status === b.status ? a.started.getTime() - b.started.getTime() : a.status === "finished" ? -1 : 1))
      .map((r) => [
        txt(String(r.tg)), txt(r.username ? `@${r.username}` : ""), txt(r.name), txt(segLabel(r.segment)), txt(r.language),
        txt(r.status === "finished" ? "tugatgan" : "tugatmagan"), txt(tsh(r.started)), txt(tsh(r.finished)),
        ...s.questions.map((q) => txt(optText(q.id, r.answers[q.id]), true)),
      ]),
  ];

  const opened = new Set(all.map((r) => r.tg));
  const rest = (await custdevPeople(db)).filter((p) => !opened.has(p.telegramId) && !p.blocked);
  const notOpened: Cell[][] = [
    ["Telegram ID", "Username", "Ism", "Segment", "Til", "Oxirgi faollik"].map(head),
    ...rest.map((p) => [txt(String(p.telegramId)), txt(p.username ? `@${p.username}` : ""), txt(p.name), txt(SEGMENTS[p.segment].label), txt(p.language), txt(p.lastActive)]),
  ];

  const buffer = await writeXlsxFile([
    { data: summary, sheet: "Xulosa", columns: [{ width: 70 }, { width: 10 }, { width: 10 }] },
    { data: answers, sheet: "Javoblar", stickyRowsCount: 1, columns: [{ width: 13 }, { width: 18 }, { width: 24 }, { width: 26 }, { width: 6 }, { width: 12 }, { width: 17 }, { width: 17 }, ...s.questions.map(() => ({ width: 34 }))] },
    { data: notOpened, sheet: "Ochmaganlar", stickyRowsCount: 1, columns: [{ width: 13 }, { width: 18 }, { width: 24 }, { width: 26 }, { width: 6 }, { width: 14 }] },
  ] as never).toBuffer();
  return { buffer: buffer as Buffer, fileName: `DarajaMock_Sorovnoma_${tashkentDay(now)}.xlsx`, opened: all.length, finished: fin.length };
}
