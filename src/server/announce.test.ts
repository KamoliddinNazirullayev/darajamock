import { afterEach, beforeEach, describe, expect, it } from "vitest";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { upsertUser, type Db } from "./attempts";
import { activeAnnouncements, announcementImage, clickAnnouncement, createAnnouncement, deleteAnnouncement, listAnnouncements, updateAnnouncement } from "./announce";
import { localAnnouncement, parseLink } from "@/lib/announce";

let db: Db;
const ADMIN = { id: 900, first_name: "Admin" };
const PNG = "data:image/png;base64,iVBORw0KGgo=";
beforeEach(async () => {
  db = drizzle(new PGlite()) as unknown as Db;
  await migrate(db as never, { migrationsFolder: path.join(__dirname, "../../drizzle") });
  process.env.ADMIN_TELEGRAM_IDS = String(ADMIN.id);
});
afterEach(() => { delete process.env.ADMIN_TELEGRAM_IDS; });

describe("e'lonlar (ANONS)", () => {
  it("qoralama faqat adminga, 'all' hammaga; muddat oynasi", async () => {
    const admin = await upsertUser(db, ADMIN);
    const user = await upsertUser(db, { id: 1, first_name: "Ali" });
    const now = new Date("2026-12-10T10:00:00Z");
    const draft = await createAnnouncement(db, ADMIN.id, { title: "Qoralama" });
    const live = await createAnnouncement(db, ADMIN.id, { title: "Yangilik", body: "Matn", audience: "all" });
    await createAnnouncement(db, ADMIN.id, { title: "Keyin", audience: "all", startsAt: "2026-12-11T00:00:00Z" });
    await createAnnouncement(db, ADMIN.id, { title: "Eski", audience: "all", endsAt: "2026-12-09T00:00:00Z" });

    expect((await activeAnnouncements(db, user.id, now)).map((a) => a.id)).toEqual([live]);
    const forAdmin = await activeAnnouncements(db, admin.id, now);
    expect(forAdmin.map((a) => a.id).sort()).toEqual([draft, live].sort());
    expect(forAdmin.find((a) => a.id === draft)!.draft).toBe(true);

    const list = await listAnnouncements(db, now);
    expect(list.map((a) => a.status)).toEqual(["live", "scheduled", "draft", "ended"]);
  });

  it("sinov guruhi: 'beta' e'lonni faqat sinov guruhi va admin ko'radi", async () => {
    const admin = await upsertUser(db, ADMIN);
    const tester = await upsertUser(db, { id: 5036218937, first_name: "Sinov" });
    const user = await upsertUser(db, { id: 1, first_name: "Ali" });
    const id = await createAnnouncement(db, ADMIN.id, { title: "Beta", audience: "beta" });
    expect((await activeAnnouncements(db, tester.id)).map((a) => a.id)).toEqual([id]);
    expect((await activeAnnouncements(db, tester.id))[0]).toMatchObject({ beta: true, draft: false });
    expect(await activeAnnouncements(db, user.id)).toEqual([]);
    expect((await activeAnnouncements(db, admin.id)).length).toBe(1);
    expect((await listAnnouncements(db))[0].status).toBe("beta");
  });

  it("tekshiruv: banner rasmsiz emas, matnli karta sarlavhasiz emas, havola, muddat", async () => {
    await expect(createAnnouncement(db, ADMIN.id, { kind: "banner" })).rejects.toMatchObject({ status: 400 });
    await expect(createAnnouncement(db, ADMIN.id, { title: "  " })).rejects.toMatchObject({ status: 400 });
    await expect(createAnnouncement(db, ADMIN.id, { title: "x", buttonText: "Ochish", buttonUrl: "javascript:alert(1)" })).rejects.toMatchObject({ status: 400 });
    await expect(createAnnouncement(db, ADMIN.id, { title: "x", buttonText: "Ochish" })).rejects.toMatchObject({ status: 400 });
    await expect(createAnnouncement(db, ADMIN.id, { title: "x", startsAt: "2026-12-10", endsAt: "2026-12-09" })).rejects.toMatchObject({ status: 400 });
    await expect(createAnnouncement(db, ADMIN.id, { kind: "banner", image: "data:image/svg+xml;base64,PHN2Zz4=" })).rejects.toMatchObject({ status: 400 });
    await expect(createAnnouncement(db, ADMIN.id, { title: "x".repeat(81) })).rejects.toMatchObject({ status: 400 });
    await expect(createAnnouncement(db, ADMIN.id, { title: "x", tone: "pink" })).rejects.toMatchObject({ status: 400 });
    const id = await createAnnouncement(db, ADMIN.id, { title: "Mashq", buttonText: "Ochish", buttonUrl: "app:practice", tone: "gold" });
    expect(id).toBeGreaterThan(0);
    // banner → rasmni olib tashlab bo'lmaydi
    const b = await createAnnouncement(db, ADMIN.id, { kind: "banner", image: PNG, buttonUrl: "https://t.me/darajamock" });
    await expect(updateAnnouncement(db, b, { image: null })).rejects.toMatchObject({ status: 400 });
  });

  it("rasm: versiya mos kelishi shart; o'zgartirish versiyani yangilaydi; bosish va o'chirish", async () => {
    const id = await createAnnouncement(db, ADMIN.id, { kind: "banner", image: PNG, audience: "all" });
    const user = await upsertUser(db, { id: 1, first_name: "Ali" });
    const [a] = await activeAnnouncements(db, user.id);
    expect(a.imageUrl).toMatch(new RegExp(`^/api/announcements/${id}/image\\?v=\\d+$`));
    expect(a).not.toHaveProperty("image");
    const v = a.imageUrl!.split("v=")[1];
    const img = await announcementImage(db, id, v);
    expect(img?.type).toBe("image/png");
    expect(img!.bytes.length).toBeGreaterThan(0);
    expect(await announcementImage(db, id, "123")).toBeNull();

    await new Promise((r) => setTimeout(r, 5));
    await updateAnnouncement(db, id, { title: "Yangi" });
    const [b] = await activeAnnouncements(db, user.id);
    expect(b.imageUrl).not.toBe(a.imageUrl);

    await clickAnnouncement(db, id);
    await clickAnnouncement(db, id);
    expect((await listAnnouncements(db))[0].clicks).toBe(2);

    await deleteAnnouncement(db, id);
    expect(await activeAnnouncements(db, user.id)).toEqual([]);
    await expect(deleteAnnouncement(db, id)).rejects.toMatchObject({ status: 404 });
  });

  it("til: ruschasi bo'lmasa o'zbekcha; havolalar", () => {
    const a = { id: 1, kind: "text", tone: "blue", title: "Salom", body: "Matn", titleRu: "Привет", bodyRu: null, buttonText: "Ochish", buttonTextRu: null, buttonUrl: null, imageUrl: null, draft: false, beta: false } as const;
    expect(localAnnouncement(a, "ru")).toEqual({ title: "Привет", body: "Matn", buttonText: "Ochish" });
    expect(localAnnouncement(a, "uz").title).toBe("Salom");
    expect(parseLink("app:rating")).toEqual({ type: "app", target: "rating" });
    expect(parseLink("app:nope")).toBeNull();
    expect(parseLink("http://x.uz")).toBeNull();
    expect(parseLink("https://t.me/darajamock")).toEqual({ type: "url", url: "https://t.me/darajamock" });
  });

  it("ro'yxatlar rasm ma'lumotini tortmaydi (trafik) — faqat URL", async () => {
    const user = await upsertUser(db, { id: 1, first_name: "Ali" });
    await createAnnouncement(db, ADMIN.id, { kind: "banner", image: PNG, audience: "all" });
    const [a] = await activeAnnouncements(db, user.id);
    expect(a.imageUrl).toMatch(/^\/api\/announcements\/\d+\/image\?v=\d+$/);
    expect(JSON.stringify(await activeAnnouncements(db, user.id))).not.toContain("base64");
    expect(JSON.stringify(await listAnnouncements(db))).not.toContain("base64");
  });
});
