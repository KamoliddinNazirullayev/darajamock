import { desc, eq, inArray, sql, type SQL } from "drizzle-orm";
import { invites, ratingMedals, tillaLog, users } from "@/db/schema";
import { GRADES, REGIONS, type GradeId, type RegionId } from "@/lib/profile";
import { districtName } from "@/lib/districts";
import { tr, type Lang } from "@/lib/i18n";
import { adminIds } from "./access";
import { ApiError, type Db } from "./attempts";
import { tashkentDay } from "./daily";
import { weekOf } from "./goal";

/**
 * Uch valyuta (2026-12-13): 🥈 Kumush — oson, kundalik faollik; 🥇 Tilla — o'rta, tugallangan ish (reyting shu bo'yicha);
 * 💎 Olmos — qiyin, natija (yuqori daraja, o'sish, uzun seriya, haftalik top-3, Haftalik Mock).
 * Reyting faqat Tilla: haftalik (Toshkent haftasi Du–Ya) va umumiy; kesimlar: O'zbekiston, viloyat, tuman, sinf, guruh.
 * Har bir mukofot (sabab + ref) bir marta yoziladi; kunlik chegaralilarda ref = kun. Valyuta sababdan aniqlanadi.
 * Mukofot xatosi asosiy amalni buzmaydi (faqat log). 2026-12-13 gacha yozilganlar — Tilla bo'lib qoladi.
 */
export const CURRENCIES = ["kumush", "tilla", "olmos"] as const;
export type Currency = (typeof CURRENCIES)[number];

export const REWARDS = {
  // 🥈 Kumush
  practice: 1, practiceCap: 100, // to'g'ri mashq savoli (bir savol kuniga 1 marta)
  card: 1, cardCap: 30, // to'g'ri kartochka
  dailyCorrect: 2, // kunlik testdagi to'g'ri javob
  examUnit: 1, // imtihondagi to'g'ri birlik
  blits: 15, // diagnostika (kuniga 1)
  // 🥇 Tilla
  exam: 30, // to'liq imtihon yakuni
  daily: 10, // kunlik test yakuni
  streak7: 30, // har 7 kunlik seriya
  notebook: 3, // daftardan chiqqan savol
  badge: 20, // yangi yutuq
  // 💎 Olmos
  levelB: 1, levelA: 2, levelAPlus: 3, // imtihonda B/B+, A, A+ (har variant va daraja uchun bir marta)
  improve: 1, improveMin: 5, // shu variantdagi oldingi natijadan +5 ball va undan ko'p
  streak30: 3, // har 30 kunlik seriya
  weekTop: [0, 3, 2, 1], // haftalik reytingda eng yaxshi o'rin (1/2/3)
  mock: 2, // Haftalik Rasch Mock'da qatnashish
} as const;

/** Eski nom (mavjud importlar uchun). */
export const TILLA = REWARDS;

export const CURRENCY_OF = {
  practice: "kumush", cards: "kumush", daily_correct: "kumush", exam_units: "kumush", blits: "kumush",
  exam: "tilla", daily: "tilla", streak7: "tilla", notebook: "tilla", badge: "tilla",
  level: "olmos", improve: "olmos", streak30: "olmos", week_top: "olmos", mock: "olmos",
} as const satisfies Record<string, Currency>;
export type TillaReason = keyof typeof CURRENCY_OF;
export const TILLA_REASONS = Object.keys(CURRENCY_OF) as TillaReason[];

/** Imtihon darajasi uchun Olmos (B dan past — 0). */
export function levelDiamonds(level: string | null | undefined) {
  if (level === "A+") return REWARDS.levelAPlus;
  if (level === "A") return REWARDS.levelA;
  if (level === "B" || level === "B+") return REWARDS.levelB;
  return 0;
}

export const SCOPES = ["uz", "region", "district", "grade", "group"] as const;
export type Scope = (typeof SCOPES)[number];
export const PERIODS = ["week", "all"] as const;
export type Period = (typeof PERIODS)[number];
export const TOP = 50;

/** Bir martalik mukofot (takror chaqirilsa — e'tiborsiz). */
export async function award(db: Db, userId: number, reason: TillaReason, ref: string, amount: number, now = new Date()) {
  if (amount <= 0) return;
  try {
    await db.insert(tillaLog).values({ userId, reason, currency: CURRENCY_OF[reason], ref, amount, day: tashkentDay(now), createdAt: now }).onConflictDoNothing();
  } catch (e) {
    console.error("TILLA XATOSI:", e);
  }
}

/** Kunlik chegarali mukofot: shu kungi yozuv oshib boradi, `cap` dan oshmaydi. */
export async function awardCapped(db: Db, userId: number, reason: TillaReason, amount: number, cap: number, now = new Date()) {
  const day = tashkentDay(now);
  try {
    await db.insert(tillaLog).values({ userId, reason, currency: CURRENCY_OF[reason], ref: day, amount: Math.min(amount, cap), day, createdAt: now })
      .onConflictDoUpdate({
        target: [tillaLog.userId, tillaLog.reason, tillaLog.ref],
        set: { amount: sql`least(${cap}, ${tillaLog.amount} + ${amount})`, createdAt: now },
      });
  } catch (e) {
    console.error("TILLA XATOSI:", e);
  }
}

async function rows<T>(db: Db, query: SQL): Promise<T[]> {
  const r = (await db.execute(query)) as unknown as { rows?: T[] } | T[];
  return (Array.isArray(r) ? r : r.rows ?? []) as T[];
}

type Me = typeof users.$inferSelect;

/** Kesim filtri va sarlavhasi; kerakli maydon bo'lmasa — `needs`. */
type Needs = "profile" | "district" | "group";
function scopeOf(me: Me, scope: Scope, lang: Lang, groupName?: string | null): { where: SQL; title: string } | { needs: Needs } {
  switch (scope) {
    case "uz": return { where: sql`true`, title: tr(lang, "O'zbekiston") };
    case "region":
      if (!me.region || me.region === "xorij") return { needs: "profile" };
      return { where: sql`u.region = ${me.region}`, title: tr(lang, REGIONS[me.region as RegionId] ?? me.region) };
    case "district": {
      const name = districtName(me.region, me.district, lang);
      if (!name) return { needs: "district" };
      return { where: sql`u.region = ${me.region} and u.district = ${me.district}`, title: name };
    }
    case "grade":
      if (!me.grade) return { needs: "profile" };
      return { where: sql`u.grade = ${me.grade}`, title: tr(lang, GRADES[me.grade as GradeId] ?? me.grade) };
    case "group":
      if (!me.inviteCode) return { needs: "group" };
      return { where: sql`u.invite_code = ${me.inviteCode}`, title: groupName || me.inviteCode };
  }
}

/** Reytingda qatnashadiganlar: anketa to'ldirgan, o'qituvchi va admin emas. */
function eligible() {
  const ids = [...adminIds()];
  const notAdmin = ids.length ? sql`u.telegram_id not in (${sql.join(ids.map((i) => sql`${i}`), sql`, `)})` : sql`true`;
  return sql`u.registered_at is not null and u.grade is distinct from 'oqituvchi' and ${notAdmin}`;
}

type RankRow = { user_id: number; total: number; place: number; full_name: string | null; first_name: string | null; show: boolean; photo_url: string | null; region: string | null };

async function ranking(db: Db, where: SQL, from: string | null, to: string | null, opts: { limit?: number; userId?: number } = {}) {
  const period = from && to ? sql`t.day between ${from} and ${to}` : sql`true`;
  const limit = opts.limit ?? TOP;
  const r = await rows<RankRow & { size: number }>(db, sql`
    with s as (
      select t.user_id, sum(t.amount)::int as total, max(t.created_at) as last
      from tilla_log t join users u on u.id = t.user_id
      where t.currency = 'tilla' and ${period} and ${where} and ${eligible()}
      group by t.user_id having sum(t.amount) > 0
    ), r as (
      select s.*, row_number() over (order by s.total desc, s.last asc, s.user_id asc)::int as place, count(*) over ()::int as size from s
    )
    select r.user_id, r.total, r.place, r.size, u.full_name, u.first_name, u.show_in_rating as show, u.photo_url, u.region
    from r join users u on u.id = r.user_id
    where r.place <= ${limit} ${opts.userId ? sql`or r.user_id = ${opts.userId}` : sql``}
    order by r.place`);
  return { rows: r.map((x) => ({ ...x, user_id: Number(x.user_id), total: Number(x.total), place: Number(x.place) })), size: r.length ? Number(r[0].size) : 0 };
}

async function groupNote(db: Db, code: string | null) {
  if (!code) return null;
  const [g] = await db.select({ note: invites.note }).from(invites).where(eq(invites.code, code));
  return g?.note ?? null;
}

const nameOf = (r: Pick<RankRow, "full_name" | "first_name" | "show">) => (r.show && (r.full_name || r.first_name)) || null;

/** Balans: Tilla (bugun, shu hafta, jami — reyting uchun) va har uch valyutaning jami. */
export async function balance(db: Db, userId: number, now = new Date()) {
  const w = weekOf(now);
  const t = sql`${tillaLog.currency} = 'tilla'`;
  const [b] = await db.select({
    today: sql<number>`coalesce(sum(${tillaLog.amount}) filter (where ${t} and ${tillaLog.day} = ${w.today}), 0)::int`,
    week: sql<number>`coalesce(sum(${tillaLog.amount}) filter (where ${t} and ${tillaLog.day} between ${w.start} and ${w.end}), 0)::int`,
    all: sql<number>`coalesce(sum(${tillaLog.amount}) filter (where ${t}), 0)::int`,
    kumush: sql<number>`coalesce(sum(${tillaLog.amount}) filter (where ${tillaLog.currency} = 'kumush'), 0)::int`,
    olmos: sql<number>`coalesce(sum(${tillaLog.amount}) filter (where ${tillaLog.currency} = 'olmos'), 0)::int`,
    kumushToday: sql<number>`coalesce(sum(${tillaLog.amount}) filter (where ${tillaLog.currency} = 'kumush' and ${tillaLog.day} = ${w.today}), 0)::int`,
  }).from(tillaLog).where(eq(tillaLog.userId, userId));
  return {
    today: Number(b?.today ?? 0), week: Number(b?.week ?? 0), all: Number(b?.all ?? 0),
    kumush: Number(b?.kumush ?? 0), olmos: Number(b?.olmos ?? 0), kumushToday: Number(b?.kumushToday ?? 0),
  };
}

/** Reyting sahifasi: top-50 + "Siz — N-o'rin". */
export async function leaderboard(db: Db, userId: number, scopeRaw: unknown, periodRaw: unknown, now = new Date()) {
  const scope = (SCOPES as readonly string[]).includes(String(scopeRaw)) ? (scopeRaw as Scope) : "uz";
  const period = (PERIODS as readonly string[]).includes(String(periodRaw)) ? (periodRaw as Period) : "week";
  const [me] = await db.select().from(users).where(eq(users.id, userId));
  if (!me) throw new ApiError(404, "Foydalanuvchi topilmadi");
  const lang: Lang = me.language === "ru" ? "ru" : "uz";
  const w = weekOf(now);
  const base = { scope, period, week: { start: w.start, end: w.end }, balance: await balance(db, userId, now),
    showInRating: me.showInRating, district: me.district, region: me.region, eligible: me.grade !== "oqituvchi" && !adminIds().has(me.telegramId) };
  const sc = scopeOf(me, scope, lang, await groupNote(db, me.inviteCode));
  if ("needs" in sc) return { ...base, needs: sc.needs, title: null, rows: [], me: null, size: 0 };
  const r = await ranking(db, sc.where, period === "week" ? w.start : null, period === "week" ? w.end : null, { userId });
  const out = r.rows.map((x) => ({
    place: x.place, total: x.total, isMe: x.user_id === userId,
    name: x.user_id === userId ? null : nameOf(x),
    photo: x.show || x.user_id === userId ? x.photo_url : null, // o'z rasmi doim ko'rinadi
    region: scope === "uz" ? x.region : null,
  }));
  const mine = out.find((x) => x.isMe) ?? null;
  return { ...base, needs: null, title: sc.title, rows: out.filter((x) => x.place <= TOP), me: mine, size: r.size };
}

/** Oxirgi mukofotlar (tarix). */
export async function history(db: Db, userId: number, limit = 20) {
  const r = await db.select({ amount: tillaLog.amount, reason: tillaLog.reason, currency: tillaLog.currency, day: tillaLog.day, at: tillaLog.createdAt })
    .from(tillaLog).where(eq(tillaLog.userId, userId)).orderBy(desc(tillaLog.createdAt), desc(tillaLog.id)).limit(limit);
  return { items: r };
}

export async function medalsOf(db: Db, userId: number) {
  return db.select({ week: ratingMedals.week, scope: ratingMedals.scope, place: ratingMedals.place })
    .from(ratingMedals).where(eq(ratingMedals.userId, userId)).orderBy(desc(ratingMedals.week));
}

const MEDAL = ["", "🥇", "🥈", "🥉"];

/**
 * Dushanba: o'tgan hafta yakunlari. Har bir kesimdagi 1–3-o'rinlar `rating_medals` ga yoziladi,
 * o'tgan hafta Tilla olgan har bir o'quvchiga o'z o'rinlari haqida xabar matni qaytariladi.
 * Takror chaqirilsa medallar qayta yozilmaydi (noyob indeks); xabarlarni yuborishni chaqiruvchi bir marta qiladi.
 */
export async function weeklyResults(db: Db, now = new Date()) {
  const prev = weekOf(new Date(now.getTime() - 7 * 86400_000));
  const totals = await rows<{ user_id: number; total: number }>(db, sql`
    select t.user_id, sum(t.amount)::int as total from tilla_log t join users u on u.id = t.user_id
    where t.currency = 'tilla' and t.day between ${prev.start} and ${prev.end} and ${eligible()}
    group by t.user_id having sum(t.amount) > 0`);
  const totalOf = new Map(totals.map((t) => [Number(t.user_id), Number(t.total)]));
  const active = totalOf.size ? await db.select().from(users).where(inArray(users.id, [...totalOf.keys()])) : [];
  const cache = new Map<string, Map<number, { place: number; size: number }>>();
  const placeIn = async (key: string, where: SQL, userId: number) => {
    if (!cache.has(key)) {
      const r = await ranking(db, where, prev.start, prev.end, { limit: 1_000_000 });
      cache.set(key, new Map(r.rows.map((x) => [x.user_id, { place: x.place, size: r.size }])));
    }
    return cache.get(key)!.get(userId) ?? null;
  };
  const out: { userId: number; telegramId: number; text: string }[] = [];
  for (const u of active) {
    const lang: Lang = u.language === "ru" ? "ru" : "uz";
    const lines: string[] = [];
    let best = 99;
    for (const scope of SCOPES) {
      const sc = scopeOf(u, scope, lang, scope === "group" ? await groupNote(db, u.inviteCode) : null);
      if ("needs" in sc) continue;
      const key = scope === "uz" ? "uz" : scope === "region" ? `r:${u.region}` : scope === "district" ? `d:${u.region}:${u.district}` : scope === "grade" ? `g:${u.grade}` : `i:${u.inviteCode}`;
      const p = await placeIn(key, sc.where, u.id);
      if (!p) continue;
      if (p.place <= 3) {
        best = Math.min(best, p.place);
        await db.insert(ratingMedals).values({ userId: u.id, week: prev.start, scope, place: p.place, createdAt: now }).onConflictDoNothing();
      }
      const where = scope === "group" ? tr(lang, "Guruh: {name}", { name: sc.title }) : sc.title;
      lines.push(`${MEDAL[p.place] ?? "•"} ${tr(lang, "{where}: {place}-o'rin ({size} ishtirokchidan)", { where, place: p.place, size: p.size })}`);
    }
    if (!lines.length) continue;
    // 💎 eng yaxshi o'rin uchun bir marta (haftasiga)
    if (best <= 3) await award(db, u.id, "week_top", prev.start, REWARDS.weekTop[best], now);
    const head = tr(lang, "🏅 O'tgan hafta yakunlari: {n} Tilla", { n: totalOf.get(u.id) ?? 0 });
    const tail = tr(lang, "Yangi hafta boshlandi — kunlik test bilan reytingda ko'tariling!");
    out.push({ userId: u.id, telegramId: u.telegramId, text: [head, "", ...lines, "", tail].join("\n") });
  }
  return { week: prev.start, messages: out };
}
