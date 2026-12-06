import { beforeEach, describe, expect, it, vi } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { prepareExam } from "@/lib/exam-import";
import { importExam } from "@/db/import";
import { startAttempt, submitAttempt, upsertUser, type Db } from "./attempts";
import { buildDeck, cardsCheck, cardsOverview, cardsSession, parseYear, NEW_PER_SESSION } from "./cards";
import { signInitData } from "@/lib/telegram";

const dir = path.join(__dirname, "../../data/exams");
const load = (f: string) => JSON.parse(readFileSync(path.join(dir, f), "utf-8"));
const T0 = new Date("2026-12-01T06:00:00Z"); // Toshkent: 2026-12-01
const day = (n: number) => new Date(T0.getTime() + n * 86400_000);

let db: Db;
beforeEach(async () => {
  db = drizzle(new PGlite()) as unknown as Db;
  await migrate(db as never, { migrationsFolder: path.join(__dirname, "../../drizzle") });
  await importExam(db, prepareExam(load("v07.json")));
  await importExam(db, prepareExam(load("v09.json")));
});

describe("sana kartochkalari", () => {
  it("to'plam: barcha variantlardan, yilli, takrorlarsiz", async () => {
    for (const f of readdirSync(dir).filter((f) => f.endsWith(".json") && !["v07.json", "v09.json", "v10.json"].includes(f))) await importExam(db, prepareExam(load(f)));
    const deck = await buildDeck(db);
    expect(deck.length).toBeGreaterThan(60);
    expect(new Set(deck.map((c) => c.id)).size).toBe(deck.length);
    expect(deck.every((c) => c.year >= 1000 && c.year <= 2100 && c.text.length > 3)).toBe(true);
    expect(deck.find((c) => c.text.includes("Panama kanali"))?.year).toBe(1914);
  });

  it("seans yilni bermaydi; to'g'ri → keyingi quti, xato → 1-quti ertaga; o'rganilgan hisob", async () => {
    const u = await upsertUser(db, { id: 1 });
    const deck = await buildDeck(db);
    const s = await cardsSession(db, u.id, T0, () => 0.5);
    expect(s.cards).toHaveLength(NEW_PER_SESSION);
    expect(JSON.stringify(s)).not.toMatch(/"year"/);
    const [a, b] = s.cards;
    const ya = deck.find((c) => c.id === a.id)!.year;
    const yb = deck.find((c) => c.id === b.id)!.year;

    const ra = await cardsCheck(db, u.id, a.id, `${ya}-yil`, T0);
    expect(ra).toMatchObject({ correct: true, box: 1, dueDay: "2026-12-02", year: ya });
    const rb = await cardsCheck(db, u.id, b.id, String(yb + 3), T0);
    expect(rb).toMatchObject({ correct: false, box: 1, dueDay: "2026-12-02", diff: 3 });
    expect((await cardsCheck(db, u.id, b.id, "", T0)).given).toBeNull();

    // ertaga: ikkalasi ham takrorlashda, birinchi bo'lib chiqadi
    const ov = await cardsOverview(db, u.id, day(1));
    expect(ov.due).toBe(2);
    expect(ov.fresh).toBe(deck.length - 2);
    const s2 = await cardsSession(db, u.id, day(1));
    expect(s2.cards.slice(0, 2).map((c) => c.id).sort()).toEqual([a.id, b.id].sort());
    expect(s2.cards).toHaveLength(2 + NEW_PER_SESSION);

    // a ni 3 marta to'g'ri: 1 → 2 (3 kun) → 3 (7 kun) → 4 (o'rganilgan)
    expect((await cardsCheck(db, u.id, a.id, String(ya), day(1))).dueDay).toBe("2026-12-05");
    await cardsCheck(db, u.id, a.id, String(ya), day(4));
    const r4 = await cardsCheck(db, u.id, a.id, String(ya), day(11));
    expect(r4.box).toBe(4);
    expect((await cardsOverview(db, u.id, day(11))).learned).toBe(1);
    // xato — qaytadan 1-quti
    expect((await cardsCheck(db, u.id, a.id, "1000", day(12))).box).toBe(1);
  });

  it("imtihon davomida shu variant kartochkalari yashiriladi", async () => {
    const u = await upsertUser(db, { id: 2 });
    const deck = await buildDeck(db);
    const v07only = deck.find((c) => c.variantIds.length === 1 && c.variantIds[0] === "v07")!;
    const { attemptId } = await startAttempt(db, u.id, "v07", T0);
    const ov = await cardsOverview(db, u.id, T0);
    expect(ov.hidden).toBeGreaterThan(0);
    expect(ov.fresh).toBe(deck.length - ov.hidden);
    const s = await cardsSession(db, u.id, T0);
    expect(s.cards.every((c) => !c.variantIds.includes("v07"))).toBe(true);
    await expect(cardsCheck(db, u.id, v07only.id, "1900", T0)).rejects.toMatchObject({ status: 404 });
    await submitAttempt(db, u.id, attemptId, new Date(T0.getTime() + 60_000));
    expect((await cardsOverview(db, u.id, T0)).hidden).toBe(0);
    expect((await cardsCheck(db, u.id, v07only.id, String(v07only.year), T0)).correct).toBe(true);
  });

  it("parseYear", () => {
    expect(parseYear("1868")).toBe(1868);
    expect(parseYear(" 1868-yil")).toBe(1868);
    expect(parseYear("")).toBeNull();
    expect(parseYear(12)).toBeNull();
  });

  it("HTTP: seans javobida yil yo'q", async () => {
    vi.resetModules();
    vi.doMock("@/db/client", () => ({ getDb: () => db }));
    const TOKEN = "123:TEST";
    process.env.TELEGRAM_BOT_TOKEN = TOKEN;
    process.env.ACCESS_MODE = "open";
    const auth = { authorization: `tma ${signInitData({ id: 88, first_name: "S" }, TOKEN)}` };
    const { GET } = await import("@/app/api/cards/session/route");
    const res = await GET(new Request("http://x/api/cards/session", { headers: auth }));
    expect(res.status).toBe(200);
    const text = await res.text();
    expect(text).toContain('"cards"');
    expect(text).not.toMatch(/"year"|"answerKey"|"years"/);
    delete process.env.ACCESS_MODE;
    vi.doUnmock("@/db/client");
  });
});
