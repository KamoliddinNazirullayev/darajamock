import writeXlsxFile from "write-excel-file/node";
import { sql, type SQL } from "drizzle-orm";
import { GRADES, REGIONS } from "@/lib/profile";
import { CJM, QUESTIONS, SEGMENTS, TIPS, segmentOf, type Segment } from "@/lib/custdev";
import { adminIds } from "./access";
import type { Db } from "./attempts";
import { tashkentDay } from "./daily";

const dayOf = (col: SQL) => sql`to_char((${col} at time zone 'UTC') + interval '5 hours', 'YYYY-MM-DD')`;
async function q<T>(db: Db, query: SQL): Promise<T[]> {
  const r = (await db.execute(query)) as unknown as { rows?: T[] } | T[];
  return (Array.isArray(r) ? r : r.rows ?? []) as T[];
}
const n = (v: unknown) => Number(v ?? 0) || 0;
const s = (v: unknown) => (v === null || v === undefined ? "" : String(v));

export type CustdevPerson = {
  segment: Segment; name: string; username: string; telegramId: number; inApp: boolean;
  language: string; region: string; grade: string; target: string; examDate: string; source: string; group: string;
  joined: string; lastActive: string; days: number; exams: number; best: number | null; mocks: number;
  diagnostics: number; daily: number; practice: number; blocked: boolean;
  /** yig'ilgan tangalar (jami), oxirgi 7 kundagi Tilla va tanga olgan kunlar soni */
  kumush: number; tilla: number; olmos: number; tilla7: number; coinDays: number;
};

/**
 * CustDev ro'yxati: barcha foydalanuvchilar (ilovaga kirganlar + faqat botda /start bosganlar) segmentlar bo'yicha.
 * Admin akkauntlari chiqarilgan. Tartib: segment, keyin oxirgi faollik (yangisi birinchi).
 */
export async function custdevPeople(db: Db, now = new Date()): Promise<CustdevPerson[]> {
  const weekAgo = tashkentDay(new Date(now.getTime() - 6 * 86400_000));
  const ids = [...adminIds()];
  const notAdmin = (col: SQL) => (ids.length ? sql`${col} not in (${sql.join(ids.map((i) => sql`${i}`), sql`, `)})` : sql`true`);
  const rows = await q<Record<string, unknown>>(db, sql`
    with act as (
      select user_id, day from events
      union select user_id, ${dayOf(sql`started_at`)} from attempts
      union select user_id, day from daily_tests
      union select user_id, ${dayOf(sql`at`)} from practice_log
      union select user_id, ${dayOf(sql`started_at`)} from blits
      union select user_id, ${dayOf(sql`last_at`)} from card_progress
      union select user_id, ${dayOf(sql`started_at`)} from mock_attempts
    ), coins as (
      select user_id,
        sum(amount) filter (where currency = 'kumush') as kumush, sum(amount) filter (where currency = 'tilla') as tilla,
        sum(amount) filter (where currency = 'olmos') as olmos, sum(amount) filter (where currency = 'tilla' and day >= ${weekAgo}) as tilla7,
        count(distinct day) as coin_days
      from tilla_log group by user_id
    )
    select u.id, u.telegram_id, u.username, coalesce(u.full_name, trim(concat_ws(' ', u.first_name, u.last_name))) as name,
      u.language, u.region, u.grade, u.target_level, u.exam_date, u.source, u.invite_code, ${dayOf(sql`u.created_at`)} as joined,
      (select count(distinct day) from act where act.user_id = u.id) as days,
      (select max(day) from act where act.user_id = u.id) as last_day,
      (select count(*) from attempts a where a.user_id = u.id and a.status <> 'in_progress') as exams,
      (select count(*) from attempts a where a.user_id = u.id) as exams_started,
      (select max(a.scaled_score) from attempts a where a.user_id = u.id and a.status <> 'in_progress') as best,
      (select count(*) from mock_attempts m where m.user_id = u.id and m.status <> 'in_progress') as mocks,
      (select count(*) from blits b where b.user_id = u.id and b.kind = 'blits') as diagnostics,
      (select count(*) from blits b where b.user_id = u.id) as blits_any,
      (select count(*) from daily_tests d where d.user_id = u.id) as daily,
      (select count(*) from practice_log p where p.user_id = u.id) as practice,
      (u.grade = 'oqituvchi' or exists (select 1 from invites i where i.teacher_id = u.telegram_id)) as teacher,
      (select c.blocked_at is not null from bot_chats c where c.telegram_id = u.telegram_id) as blocked,
      coins.kumush, coins.tilla, coins.olmos, coins.tilla7, coins.coin_days
    from users u left join coins on coins.user_id = u.id where ${notAdmin(sql`u.telegram_id`)}`);
  const botOnly = await q<Record<string, unknown>>(db, sql`
    select c.telegram_id, c.username, c.first_name as name, c.language_code as language, ${dayOf(sql`c.started_at`)} as joined,
      ${dayOf(sql`c.last_seen_at`)} as last_day, c.blocked_at is not null as blocked
    from bot_chats c
    where not exists (select 1 from users u where u.telegram_id = c.telegram_id) and ${notAdmin(sql`c.telegram_id`)}`);

  const people: CustdevPerson[] = rows.map((r) => {
    const exams = n(r.exams), mocks = n(r.mocks), days = n(r.days);
    const tried = n(r.exams_started) + n(r.blits_any) + n(r.daily) + n(r.practice) > 0;
    return {
      segment: segmentOf({ teacher: !!r.teacher, exams, mocks, tried, days }),
      name: s(r.name), username: s(r.username), telegramId: n(r.telegram_id), inApp: true,
      language: s(r.language), region: r.region ? (REGIONS as Record<string, string>)[s(r.region)] ?? s(r.region) : "",
      grade: r.grade ? (GRADES as Record<string, string>)[s(r.grade)] ?? s(r.grade) : "",
      target: s(r.target_level), examDate: s(r.exam_date), source: s(r.source), group: s(r.invite_code),
      joined: s(r.joined), lastActive: s(r.last_day) || s(r.joined), days, exams,
      best: r.best === null || r.best === undefined ? null : Number(r.best), mocks,
      diagnostics: n(r.diagnostics), daily: n(r.daily), practice: n(r.practice), blocked: !!r.blocked,
      kumush: n(r.kumush), tilla: n(r.tilla), olmos: n(r.olmos), tilla7: n(r.tilla7), coinDays: n(r.coin_days),
    };
  });
  for (const r of botOnly) {
    people.push({
      segment: "start", name: s(r.name), username: s(r.username), telegramId: n(r.telegram_id), inApp: false,
      language: s(r.language), region: "", grade: "", target: "", examDate: "", source: "", group: "",
      joined: s(r.joined), lastActive: s(r.last_day), days: 0, exams: 0, best: null, mocks: 0,
      diagnostics: 0, daily: 0, practice: 0, blocked: !!r.blocked,
      kumush: 0, tilla: 0, olmos: 0, tilla7: 0, coinDays: 0,
    });
  }
  const order: Segment[] = ["active", "once", "start", "teacher"];
  return people.sort((a, b) => order.indexOf(a.segment) - order.indexOf(b.segment) || b.lastActive.localeCompare(a.lastActive));
}

type Cell = { value?: string | number; fontWeight?: "bold"; wrap?: boolean; color?: string; backgroundColor?: string; type?: unknown } | null;
const head = (v: string): Cell => ({ value: v, fontWeight: "bold", backgroundColor: "#E8EEFF" });
const txt = (v: string | number | null | undefined, wrap = false): Cell => (v === null || v === undefined || v === "" ? null : { value: v, wrap });

/**
 * Suhbat uchun faollar: "faol" segment + tangani 2 va undan ko'p kunda olganlar (ustoz va botni bloklaganlarsiz).
 * Tartib: username'i bor va shu hafta Tilla yig'ganlar (`first`), keyin username'i borlar; ichida Tilla, Kumush bo'yicha.
 */
export function cjmPeople(people: CustdevPerson[]) {
  return people
    .filter((p) => p.inApp && !p.blocked && p.segment !== "teacher" && (p.segment === "active" || p.coinDays >= 2))
    .map((p) => ({ ...p, first: !!p.username && p.tilla7 > 0 }))
    .sort((a, b) => Number(b.first) - Number(a.first) || Number(!!b.username) - Number(!!a.username) || b.tilla - a.tilla || b.kumush - a.kumush || b.days - a.days);
}

const LINE = "#D5D9E2", DARK = "#1F2A44", FIRST_ROWS = 10;
/** "Faol — CJM": odamlar tepadan pastga, bosqich va savollar chapdan o'ngga, kataklar javob uchun bo'sh. */
function cjmSheets(people: CustdevPerson[]) {
  const cell = (value: string | number, o: object = {}): Cell => ({ value, wrap: true, alignVertical: "top", borderColor: LINE, ...o }) as Cell;
  const blank = (): Cell => ({ borderColor: LINE }) as Cell;
  const info = ["№", "Ism", "Telegram", "Tilla", "7 kunda Tilla", "Kumush", "Olmos", "Tanga olgan kunlari", "Sinf", "Maqsad", "Faolligi", "Oxirgi faollik", "Holat"];
  const band = (value: string, span: number, o: object): Cell[] => [cell(value, { fontWeight: "bold", align: "center", alignVertical: "center", columnSpan: span, ...o }), ...Array.from({ length: span - 1 }, () => null)];
  const dark = { backgroundColor: DARK, textColor: "#FFFFFF" };
  const h = { fontWeight: "bold", alignVertical: "center", height: 76 };
  let no = 0;
  const title = (x: { q: string; star?: boolean }) => `${x.star ? "★ " : ""}${++no}. ${x.q}`;
  const list = cjmPeople(people);
  const grid: Cell[][] = [
    [...band("Kim", 3, dark), ...band("Tangalari", 5, dark), ...band("Ma'lumot", 5, dark), ...CJM.flatMap((s) => band(s.stage, s.questions.length, { backgroundColor: s.color })), ...band("Xulosa", 2, dark)],
    [...info.map((x) => cell(x, { ...h, backgroundColor: "#EEF1F7" })), ...CJM.flatMap((s) => s.questions.map((x) => cell(title(x), { ...h, backgroundColor: s.color }))), ...["Asosiy topilma", "Eng yorqin iqtibos"].map((x) => cell(x, { ...h, backgroundColor: "#EEF1F7" }))],
    ...list.map((p, i) => {
      const o = { height: 58, ...(i < FIRST_ROWS && p.first ? { backgroundColor: "#FFF8DC" } : {}) };
      const did = [`${p.days} kun`, p.exams + p.mocks && `${p.exams + p.mocks} imtihon`, p.daily && `${p.daily} kunlik test`, p.practice && `${p.practice} mashq savoli`].filter(Boolean).join(", ");
      return [
        ...[i + 1, p.name || "Ismsiz", p.username ? `https://t.me/${p.username}` : `ID ${p.telegramId} (faqat bot orqali)`, p.tilla, p.tilla7, p.kumush, p.olmos, p.coinDays, p.grade, p.target, did, p.lastActive, ""]
          .map((v) => (v === "" ? ({ borderColor: LINE, ...o }) as Cell : cell(v, o))),
        ...Array.from({ length: no + 2 }, blank),
      ];
    }),
  ];
  let k = 0;
  const guide: Cell[][] = [
    ["CJM bosqichi", "№", "Savol", "Chuqurlashtirish uchun", "Nimani bilamiz"].map((x) => cell(x, { fontWeight: "bold", ...dark })),
    ...CJM.flatMap((s) => s.questions.map((x, i): Cell[] => [
      i ? null : cell(s.stage, { rowSpan: s.questions.length, fontWeight: "bold", alignVertical: "center", backgroundColor: s.color }),
      cell(++k, { backgroundColor: s.color, height: 36 }), cell(`${x.star ? "★ " : ""}${x.q}`, x.star ? { fontWeight: "bold" } : {}), cell(x.more), cell(x.why),
    ])),
    [],
    [null, null, cell("★ — vaqt kam bo'lsa ham albatta so'raladi. \"Faol — CJM\" varag'idagi sariq qatorlar — birinchi navbatda gaplashiladiganlar: username'i bor va shu hafta Tilla yig'gan.", { borderColor: undefined })],
  ];
  return [
    { data: grid, sheet: "Faol — CJM", stickyRowsCount: 2, stickyColumnsCount: 2, columns: [5, 22, 28, 8, 10, 9, 8, 11, 14, 9, 26, 13, 13, ...Array.from({ length: no + 2 }, () => 36)].map((width) => ({ width })) },
    { data: guide, sheet: "CJM savollari", stickyRowsCount: 1, columns: [20, 6, 58, 46, 40].map((width) => ({ width })) },
  ];
}

/** CustDev Excel: Faol — CJM, CJM savollari, Xulosa, Mijozlar bazasi, Savollar, Suhbatlar (jurnal). */
export async function custdevXlsx(db: Db, now = new Date()) {
  const people = await custdevPeople(db, now);
  const order: Segment[] = ["active", "once", "start", "teacher"];
  const count = (sg: Segment) => people.filter((p) => p.segment === sg).length;

  const summary: Cell[][] = [
    [{ value: "Daraja Mock — CustDev", fontWeight: "bold" }],
    [txt(`Sana: ${tashkentDay(now)} · Jami: ${people.length} (ilovada ${people.filter((p) => p.inApp).length}, faqat botda ${people.filter((p) => !p.inApp).length}). Admin akkauntlari kirmagan.`)],
    [],
    [head("Segment"), head("Qoida"), head("Nimani o'rganamiz"), head("Odam soni"), head("Suhbat (tavsiya)")],
    ...order.map((sg) => [txt(SEGMENTS[sg].label), txt(SEGMENTS[sg].rule, true), txt(SEGMENTS[sg].goal, true), txt(count(sg)), txt(SEGMENTS[sg].quota)]),
    [],
    [head("Suhbat qoidalari")],
    ...TIPS.map((t) => [txt(t, true)]),
  ];

  const base: Cell[][] = [
    ["Segment", "Ism", "Username", "Telegram havola", "Telegram ID", "Ilovada", "Til", "Viloyat", "Sinf", "Maqsad", "Imtihon sanasi",
      "Manba", "Guruh", "Kelgan", "Oxirgi faollik", "Faol kunlar", "Imtihonlar", "Eng yaxshi ball", "Haftalik mock", "Diagnostika",
      "Kunlik testlar", "Mashq savollari", "Tilla", "Kumush", "Olmos", "Botni bloklagan", "Suhbat holati", "Izoh"].map(head),
    ...people.map((p) => [
      txt(SEGMENTS[p.segment].label), txt(p.name), txt(p.username ? `@${p.username}` : ""), txt(p.username ? `https://t.me/${p.username}` : ""),
      txt(String(p.telegramId)), txt(p.inApp ? "ha" : "faqat bot"), txt(p.language), txt(p.region), txt(p.grade), txt(p.target), txt(p.examDate),
      txt(p.source), txt(p.group), txt(p.joined), txt(p.lastActive), txt(p.days), txt(p.exams), txt(p.best), txt(p.mocks), txt(p.diagnostics),
      txt(p.daily), txt(p.practice), txt(p.tilla), txt(p.kumush), txt(p.olmos), txt(p.blocked ? "ha" : ""), null, null,
    ]),
  ];

  const questions: Cell[][] = [[head("Segment"), head("Yo'nalish"), head("№"), head("Savol"), head("Nimani bilamiz")]];
  for (const sg of order) {
    QUESTIONS[sg].forEach((x, i) => questions.push([txt(SEGMENTS[sg].label), txt(x.dir), txt(i + 1), txt(x.q, true), txt(x.why, true)]));
    questions.push([]);
  }

  const log: Cell[][] = [
    ["Sana", "Suhbatdosh (username)", "Segment", "Kim o'tkazdi", "Davomiyligi, daq", "Auditoriya", "Asosiy muammo", "Hozirgi yechim",
      "Mahsulotda yoqdi", "Mahsulotda noqulay", "Nima bo'lsa muntazam foydalanadi", "Eng yorqin iqtibos", "Keyingi qadam"].map(head),
    ...Array.from({ length: 15 }, () => []),
  ];

  const buffer = await writeXlsxFile([
    ...cjmSheets(people),
    { data: summary, sheet: "Xulosa", columns: [{ width: 30 }, { width: 50 }, { width: 40 }, { width: 12 }, { width: 16 }] },
    { data: base, sheet: "Mijozlar bazasi", stickyRowsCount: 1, columns: [{ width: 26 }, { width: 24 }, { width: 18 }, { width: 28 }, { width: 13 }, ...Array.from({ length: 23 }, () => ({ width: 14 }))] },
    { data: questions, sheet: "Savollar", stickyRowsCount: 1, columns: [{ width: 26 }, { width: 18 }, { width: 5 }, { width: 80 }, { width: 34 }] },
    { data: log, sheet: "Suhbatlar", stickyRowsCount: 1, columns: Array.from({ length: 13 }, (_, i) => ({ width: i < 5 ? 16 : 30 })) },
  ] as never).toBuffer();
  return { buffer: buffer as Buffer, fileName: `DarajaMock_CustDev_${tashkentDay(now)}.xlsx`, counts: Object.fromEntries(order.map((sg) => [sg, count(sg)])), total: people.length };
}
