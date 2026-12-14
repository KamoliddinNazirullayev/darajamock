import { beforeEach, describe, expect, it } from "vitest";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { upsertUser, type Db } from "./attempts";
import { award } from "./tilla";
import { bozor, bozorOpen, setBozorOpen } from "./bozor";
import { BOZOR_GOAL, GIFT_CATEGORIES, GIFTS } from "@/lib/bozor";
import { existsSync } from "node:fs";

let db: Db;
beforeEach(async () => {
  db = drizzle(new PGlite()) as unknown as Db;
  await migrate(db as never, { migrationsFolder: path.join(__dirname, "../../drizzle") });
});

describe("Bozor", () => {
  it("standart — yopiq; sovg'alar, balans va foydalanuvchilar soni qaytadi; admin ochadi/yopadi", async () => {
    const u = await upsertUser(db, { id: 1 });
    await upsertUser(db, { id: 2 });
    await award(db, u.id, "practice", "d", 40);
    await award(db, u.id, "exam", "1", 30);
    await award(db, u.id, "mock", "1", 2);
    const r = await bozor(db, u.id);
    expect(r).toMatchObject({ open: false, goal: BOZOR_GOAL, users: 2, balance: { kumush: 40, tilla: 30, olmos: 2 } });
    expect(r.gifts.length).toBe(GIFTS.length);
    await setBozorOpen(db, true);
    expect(await bozorOpen(db)).toBe(true);
    await setBozorOpen(db, false);
    expect((await bozor(db, u.id)).open).toBe(false);
  });

  it("sovg'alar: id noyob, rasm fayli bor, bitta bosh sovrin, toifa ma'lum", () => {
    expect(new Set(GIFTS.map((g) => g.id)).size).toBe(GIFTS.length);
    expect(GIFTS.filter((g) => g.featured)).toHaveLength(1);
    const cats = new Set(GIFT_CATEGORIES.map((c) => c.id));
    for (const g of GIFTS) {
      expect(existsSync(path.join(__dirname, "../../public", g.image))).toBe(true);
      expect(cats.has(g.category)).toBe(true);
    }
  });
});
