import { describe, expect, it } from "vitest";
import { cleanDbUrl, describeDbUrl, migrationDbUrl } from "./url";

const NEON = "postgresql://user:p4ss@ep-x-123.eu-central-1.aws.neon.tech/neondb?sslmode=require&channel_binding=require";

describe("baza manzili", () => {
  it("UNPOOLED afzal, bo'lmasa DATABASE_URL", () => {
    expect(migrationDbUrl({ DATABASE_URL: "postgres://a/b", DATABASE_URL_UNPOOLED: NEON }).source).toBe("DATABASE_URL_UNPOOLED");
    expect(migrationDbUrl({ DATABASE_URL: NEON, DATABASE_URL_UNPOOLED: "  " }).source).toBe("DATABASE_URL");
  });

  it("manzil yo'q bo'lsa tushunarli xato", () => {
    expect(() => migrationDbUrl({})).toThrow(/DATABASE_URL topilmadi/);
  });

  it("psql '...' va qo'shtirnoqli nusxalarni tozalaydi", () => {
    expect(cleanDbUrl(`psql '${NEON}'`)).toBe(NEON);
    expect(cleanDbUrl(` "${NEON}" `)).toBe(NEON);
  });

  it("yaroqsiz qiymatlar", () => {
    expect(() => cleanDbUrl("neondb")).toThrow(/yaroqli manzil emas/);
    expect(() => cleanDbUrl("https://ep-x.neon.tech/db")).toThrow(/postgresql/);
  });

  it("logga parolsiz chiqadi", () => {
    const d = describeDbUrl(NEON);
    expect(d).toBe("ep-x-123.eu-central-1.aws.neon.tech/neondb");
    expect(d).not.toContain("p4ss");
  });
});
