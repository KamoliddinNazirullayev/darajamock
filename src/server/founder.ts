import { botUsername } from "./botname";
import { sql, type SQL } from "drizzle-orm";
import { GRADES, REGIONS } from "@/lib/profile";
import { adminIds } from "./access";
import type { Db } from "./attempts";
import { tashkentDay } from "./daily";

/**
 * Asoschi paneli (faqat admin): o'sish, faollik, voronka, qaytish, funksiyalar, natijalar, sifat, B2B, auditoriya.
 * Hammasi mavjud jadvallardan hisoblanadi; admin akkauntlari hisobga kirmaydi.
 * "Faol kun" = foydalanuvchi shu Toshkent kunida ilovani ochgan (events) yoki biror narsa yechgan
 * (imtihon, kunlik test, mashq, blits, kartochka).
 */
export const FOUNDER_PERIODS = [7, 30, 90] as const;

const dayOf = (col: SQL) => sql`to_char((${col} at time zone 'UTC') + interval '5 hours', 'YYYY-MM-DD')`;
const shift = (day: string, n: number) => new Date(Date.parse(day + "T00:00:00Z") + n * 86400_000).toISOString().slice(0, 10);

async function q<T>(db: Db, query: SQL): Promise<T[]> {
  const r = (await db.execute(query)) as unknown as { rows?: T[] } | T[];
  return (Array.isArray(r) ? r : r.rows ?? []) as T[];
}
const n = (v: unknown) => Number(v ?? 0) || 0;

export type Kpi = { cur: number; prev: number };

export async function founderStats(db: Db, days: number, now = new Date()) {
  const period = (FOUNDER_PERIODS as readonly number[]).includes(days) ? days : 30;
  const today = tashkentDay(now);
  const from = shift(today, -(period - 1));
  const prevFrom = shift(from, -period);
  const prevTo = shift(from, -1);

  const ids = [...adminIds()];
  const notAdmin = ids.length ? sql`u.telegram_id not in (${sql.join(ids.map((i) => sql`${i}`), sql`, `)})` : sql`true`;
  // umumiy CTE: haqiqiy foydalanuvchilar va faol kunlar
  const base = sql`
    real as (select u.id, ${dayOf(sql`u.created_at`)} as cday, u.registered_at, u.grade, u.region, u.target_level, u.language, u.invite_code, u.source
             from users u where ${notAdmin}),
    act as (
      select user_id, day from events
      union select user_id, ${dayOf(sql`started_at`)} from attempts
      union select user_id, day from daily_tests
      union select user_id, ${dayOf(sql`at`)} from practice_log
      union select user_id, ${dayOf(sql`started_at`)} from blits
      union select user_id, ${dayOf(sql`last_at`)} from card_progress
    ),
    ract as (select a.user_id, a.day from act a join real r on r.id = a.user_id)`;

  // --- asosiy raqamlar (joriy va oldingi davr) ---
  const [k] = await q<Record<string, unknown>>(db, sql`with ${base}
    select
      (select count(*) from real where cday between ${from} and ${today}) as new_cur,
      (select count(*) from real where cday between ${prevFrom} and ${prevTo}) as new_prev,
      (select count(distinct user_id) from ract where day between ${from} and ${today}) as act_cur,
      (select count(distinct user_id) from ract where day between ${prevFrom} and ${prevTo}) as act_prev,
      (select count(*) from attempts a join real r on r.id = a.user_id where a.submitted_at is not null and ${dayOf(sql`a.submitted_at`)} between ${from} and ${today}) as ex_cur,
      (select count(*) from attempts a join real r on r.id = a.user_id where a.submitted_at is not null and ${dayOf(sql`a.submitted_at`)} between ${prevFrom} and ${prevTo}) as ex_prev,
      (select count(distinct user_id) from ract where day = ${today}) as dau,
      (select count(distinct user_id) from ract where day between ${shift(today, -6)} and ${today}) as wau,
      (select count(distinct user_id) from ract where day between ${shift(today, -29)} and ${today}) as mau,
      (select count(*) from real) as total_users,
      (select count(*) from real where registered_at is not null) as registered`);

  // --- qaytish: ro'yxatdan o'tgandan N kun o'tib yana kirganlar (yetarlicha eski foydalanuvchilar orasida) ---
  const retention = [];
  for (const d of [1, 7, 30]) {
    const [r] = await q<Record<string, unknown>>(db, sql`with ${base}
      select count(*) as cohort,
        count(*) filter (where exists (select 1 from ract a where a.user_id = real.id and a.day::date - real.cday::date >= ${d})) as back
      from real where real.cday <= ${shift(today, -d)}`);
    retention.push({ day: d, cohort: n(r.cohort), back: n(r.back) });
  }
  // 7-kun qaytish oldingi davr uchun (taqqoslash): shu davrgacha ro'yxatdan o'tganlar
  const ret7 = retention[1];

  // --- voronka: davrda kelgan yangi foydalanuvchilar ---
  const [f] = await q<Record<string, unknown>>(db, sql`with ${base}, c as (select * from real where cday between ${from} and ${today})
    select count(*) as opened,
      count(*) filter (where registered_at is not null) as profile,
      count(*) filter (where exists (select 1 from blits b where b.user_id = c.id and b.kind = 'blits' and b.submitted_at is not null)) as blits,
      count(*) filter (where exists (select 1 from attempts a where a.user_id = c.id)) as started,
      count(*) filter (where exists (select 1 from attempts a where a.user_id = c.id and a.submitted_at is not null)) as finished,
      count(*) filter (where exists (select 1 from ract a where a.user_id = c.id and a.day > c.cday)) as returned
    from c`);

  // --- manbalar: davrda kelganlar, birinchi manba bo'yicha ---
  const src = await q<Record<string, unknown>>(db, sql`with ${base}, c as (select * from real where cday between ${from} and ${today})
    select coalesce(source, '') as s, count(*) as came,
      count(*) filter (where registered_at is not null) as profile,
      count(*) filter (where exists (select 1 from attempts a where a.user_id = c.id and a.submitted_at is not null)) as finished,
      count(*) filter (where exists (select 1 from ract a where a.user_id = c.id and a.day > c.cday)) as returned
    from c group by 1 order by 2 desc, 1`);
  const sources = src.map((r) => ({ key: String(r.s), came: n(r.came), profile: n(r.profile), finished: n(r.finished), returned: n(r.returned) }));

  // --- kunlik grafik ---
  const series = await q<{ day: string; new: unknown; active: unknown }>(db, sql`with ${base},
    days as (select to_char(g, 'YYYY-MM-DD') as day from generate_series(${from}::date, ${today}::date, interval '1 day') g)
    select d.day,
      (select count(*) from real where cday = d.day) as new,
      (select count(distinct user_id) from ract where day = d.day) as active
    from days d order by d.day`);

  // --- funksiyalar (davrda: nechta odam, nechta marta) ---
  const [u] = await q<Record<string, unknown>>(db, sql`with ${base}
    select
      (select count(distinct a.user_id) from attempts a join real r on r.id = a.user_id where ${dayOf(sql`a.started_at`)} between ${from} and ${today}) as exam_u,
      (select count(*) from attempts a join real r on r.id = a.user_id where ${dayOf(sql`a.started_at`)} between ${from} and ${today}) as exam_n,
      (select count(distinct t.user_id) from daily_tests t join real r on r.id = t.user_id where t.day between ${from} and ${today}) as daily_u,
      (select count(*) from daily_tests t join real r on r.id = t.user_id where t.day between ${from} and ${today}) as daily_n,
      (select count(distinct p.user_id) from practice_log p join real r on r.id = p.user_id where ${dayOf(sql`p.at`)} between ${from} and ${today}) as prac_u,
      (select count(*) from practice_log p join real r on r.id = p.user_id where ${dayOf(sql`p.at`)} between ${from} and ${today}) as prac_n,
      (select count(distinct b.user_id) from blits b join real r on r.id = b.user_id where b.kind = 'blits' and ${dayOf(sql`b.started_at`)} between ${from} and ${today}) as blits_u,
      (select count(*) from blits b join real r on r.id = b.user_id where b.kind = 'blits' and ${dayOf(sql`b.started_at`)} between ${from} and ${today}) as blits_n,
      (select count(distinct c.user_id) from card_progress c join real r on r.id = c.user_id where ${dayOf(sql`c.last_at`)} between ${from} and ${today}) as cards_u,
      (select count(distinct s.user_id) from saved_questions s join real r on r.id = s.user_id where ${dayOf(sql`s.created_at`)} between ${from} and ${today}) as saved_u,
      (select count(distinct e.user_id) from events e join real r on r.id = e.user_id where e.name = 'guide_sent' and e.day between ${from} and ${today}) as guide_u,
      (select count(*) from (select t.user_id from daily_tests t join real r on r.id = t.user_id
         where t.submitted_at is not null and t.day between ${shift(today, -6)} and ${today} group by t.user_id having count(*) >= 3) h) as habit`);

  // --- natijalar: o'sish (2+ yakunlangan imtihon) va davrdagi ballar ---
  const [g] = await q<Record<string, unknown>>(db, sql`with ${base},
    fa as (select a.user_id, a.scaled_score::float as s, row_number() over (partition by a.user_id order by a.submitted_at) as i,
             count(*) over (partition by a.user_id) as c
           from attempts a join real r on r.id = a.user_id where a.submitted_at is not null),
    pu as (select user_id, max(s) filter (where i = c) - max(s) filter (where i = 1) as delta from fa where c >= 2 group by user_id)
    select (select count(*) from pu) as users, (select round(avg(delta)::numeric, 1) from pu) as avg_delta,
      (select count(*) from pu where delta > 0) as improved,
      (select round(avg(a.scaled_score)::numeric, 1) from attempts a join real r on r.id = a.user_id
         where a.submitted_at is not null and ${dayOf(sql`a.submitted_at`)} between ${from} and ${today}) as avg_score`);
  const levels = await q<{ level: string; c: unknown }>(db, sql`with ${base}
    select a.level, count(*) as c from attempts a join real r on r.id = a.user_id
    where a.submitted_at is not null and a.level is not null and ${dayOf(sql`a.submitted_at`)} between ${from} and ${today}
    group by a.level`);

  // --- fikrlar ---
  const [fb] = await q<Record<string, unknown>>(db, sql`with ${base}
    select count(*) as c, round(avg(e.rating)::numeric, 2) as avg from exam_feedback e join real r on r.id = e.user_id
    where ${dayOf(sql`e.updated_at`)} between ${from} and ${today}`);
  const comments = await q<{ rating: unknown; comment: string; at: string }>(db, sql`with ${base}
    select e.rating, e.comment, ${dayOf(sql`e.updated_at`)} as at from exam_feedback e join real r on r.id = e.user_id
    where e.comment is not null and e.comment <> '' order by e.updated_at desc limit 5`);

  // --- sifat ---
  const [qa] = await q<Record<string, unknown>>(db, sql`select
    (select count(*) from reports where resolved_at is null) as open_reports,
    (select count(*) from questions) as questions,
    (select count(*) from questions where verified) as verified,
    (select count(*) from questions where not verified and jsonb_array_length(flags) > 0) as flagged,
    (select count(*) from error_log where last_at > ${now.toISOString()}::timestamptz - interval '7 days') as errors`);

  // --- B2B: guruhlar, o'qituvchilar, ota-onalar ---
  const [b] = await q<Record<string, unknown>>(db, sql`with ${base}
    select
      (select count(*) from invites where not disabled) as groups,
      (select count(*) from invites where not disabled and teacher_id is not null) as with_teacher,
      (select count(distinct teacher_id) from invites where teacher_id is not null) as teachers,
      (select count(*) from real where invite_code is not null) as members,
      (select count(*) from parent_links pl join real r on r.id = pl.student_id) as parents,
      (select count(*) from parent_links pl join real r on r.id = pl.student_id where ${dayOf(sql`pl.created_at`)} between ${from} and ${today}) as parents_new,
      (select count(*) from assignments where ${dayOf(sql`created_at`)} between ${from} and ${today}) as assignments`);
  const groups = await q<{ code: string; note: string | null; members: unknown; active: unknown; teacher: boolean }>(db, sql`with ${base}
    select i.code, i.note, i.teacher_id is not null as teacher,
      (select count(*) from real r where r.invite_code = i.code) as members,
      (select count(distinct a.user_id) from ract a join real r on r.id = a.user_id where r.invite_code = i.code and a.day between ${from} and ${today}) as active
    from invites i where not i.disabled
    order by active desc, members desc limit 8`);

  // --- auditoriya (anketa to'ldirganlar) ---
  const dist = async (col: "grade" | "region" | "target_level" | "language") =>
    (await q<{ k: string | null; c: unknown }>(db, sql`with ${base}
      select ${sql.raw(col)} as k, count(*) as c from real where registered_at is not null group by 1 order by 2 desc`))
      .map((r) => ({ key: r.k ?? "—", count: n(r.c) }));
  const [grade, region, target, language] = await Promise.all([dist("grade"), dist("region"), dist("target_level"), dist("language")]);
  const label = (m: Record<string, string>) => (x: { key: string; count: number }) => ({ ...x, label: m[x.key] ?? x.key });

  return {
    period, from, today,
    kpi: {
      newUsers: { cur: n(k.new_cur), prev: n(k.new_prev) } satisfies Kpi,
      active: { cur: n(k.act_cur), prev: n(k.act_prev) } satisfies Kpi,
      examsFinished: { cur: n(k.ex_cur), prev: n(k.ex_prev) } satisfies Kpi,
      retention7: ret7,
    },
    sources, bot: await botUsername(),
    totals: { users: n(k.total_users), registered: n(k.registered), dau: n(k.dau), wau: n(k.wau), mau: n(k.mau) },
    retention,
    funnel: [
      { key: "opened", label: "Ilovani ochdi", count: n(f.opened) },
      { key: "profile", label: "Anketani to'ldirdi", count: n(f.profile) },
      { key: "blits", label: "Diagnostika (Blits)", count: n(f.blits) },
      { key: "started", label: "Imtihon boshladi", count: n(f.started) },
      { key: "finished", label: "Imtihonni yakunladi", count: n(f.finished) },
      { key: "returned", label: "Keyingi kunlari qaytdi", count: n(f.returned) },
    ],
    series: series.map((s) => ({ day: s.day, new: n(s.new), active: n(s.active) })),
    features: [
      { key: "exam", label: "Mock imtihon", users: n(u.exam_u), count: n(u.exam_n) },
      { key: "daily", label: "Kunlik test", users: n(u.daily_u), count: n(u.daily_n) },
      { key: "practice", label: "Mashq (savollar)", users: n(u.prac_u), count: n(u.prac_n) },
      { key: "blits", label: "Blits", users: n(u.blits_u), count: n(u.blits_n) },
      { key: "cards", label: "Sana kartochkalari", users: n(u.cards_u), count: null },
      { key: "saved", label: "Saqlanganlar", users: n(u.saved_u), count: null },
      { key: "guides", label: "Qo'llanmalar (PDF)", users: n(u.guide_u), count: null },
    ],
    habit: n(u.habit),
    outcomes: {
      repeatUsers: n(g.users), avgDelta: g.avg_delta == null ? null : n(g.avg_delta), improved: n(g.improved),
      avgScore: g.avg_score == null ? null : n(g.avg_score),
      levels: levels.map((l) => ({ level: l.level, count: n(l.c) })),
    },
    feedback: { count: n(fb.c), avg: fb.avg == null ? null : n(fb.avg), comments: comments.map((c) => ({ rating: n(c.rating), comment: c.comment, at: c.at })) },
    quality: { openReports: n(qa.open_reports), questions: n(qa.questions), verified: n(qa.verified), flagged: n(qa.flagged), errors7d: n(qa.errors) },
    b2b: {
      groups: n(b.groups), withTeacher: n(b.with_teacher), teachers: n(b.teachers), members: n(b.members),
      parents: n(b.parents), parentsNew: n(b.parents_new), assignments: n(b.assignments),
      top: groups.map((x) => ({ code: x.code, note: x.note, members: n(x.members), active: n(x.active), teacher: !!x.teacher })),
    },
    audience: {
      grade: grade.map(label(GRADES)),
      region: region.map(label(REGIONS)),
      target: target.map((x) => ({ ...x, label: x.key })),
      language: language.map((x) => ({ ...x, label: x.key === "ru" ? "Ruscha" : x.key === "uz" ? "O'zbekcha" : x.key })),
    },
  };
}

export type FounderStats = Awaited<ReturnType<typeof founderStats>>;
