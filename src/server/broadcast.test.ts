import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { Api } from "grammy";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { eq } from "drizzle-orm";
import { botChats, broadcasts, users } from "@/db/schema";
import { upsertUser, type Db } from "./attempts";
import { setTelegramApi } from "./notify";
import {
  adminMedia, cancelBroadcast, countRecipients, getBroadcast, saveAdminMedia, createBroadcast, deleteBroadcast, pumpBroadcast, seenChat, setChatBlocked, startBroadcast, testBroadcast, updateBroadcast,
} from "./broadcast";

let db: Db;
const ADMIN = 900;
const JPEG = "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/wAALCAABAAEBAREA/8QAFAABAAAAAAAAAAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQEAAD8AKp//2Q==";

type Sent = { method: "sendMessage" | "sendPhoto" | "sendVideo" | "sendVideoNote"; chat: number; text: string; photo?: unknown; markup?: any };
function fakeApi(opts: { blocked?: number[] } = {}) {
  const sent: Sent[] = [];
  const fail = (chat: number) => { if (opts.blocked?.includes(chat)) throw Object.assign(new Error("Forbidden"), { error_code: 403, description: "Forbidden: bot was blocked by the user" }); };
  setTelegramApi({
    sendMessage: async (chat: number, text: string, o: any) => { fail(chat); sent.push({ method: "sendMessage", chat, text, markup: o?.reply_markup }); return {}; },
    sendPhoto: async (chat: number, photo: unknown, o: any) => {
      fail(chat);
      sent.push({ method: "sendPhoto", chat, text: o.caption, photo, markup: o?.reply_markup });
      return { photo: [{ file_id: "small" }, { file_id: "BIG_FILE_ID" }] };
    },
    sendVideo: async (chat: number, video: unknown, o: any) => { fail(chat); sent.push({ method: "sendVideo", chat, text: o?.caption, photo: video, markup: o?.reply_markup }); return {}; },
    sendVideoNote: async (chat: number, note: unknown, o: any) => { fail(chat); sent.push({ method: "sendVideoNote", chat, text: "", photo: note, markup: o?.reply_markup }); return {}; },
  } as unknown as Api);
  return sent;
}

beforeEach(async () => {
  db = drizzle(new PGlite()) as unknown as Db;
  await migrate(db as never, { migrationsFolder: path.join(__dirname, "../../drizzle") });
  process.env.ADMIN_TELEGRAM_IDS = String(ADMIN);
  process.env.APP_URL = "https://daraja.test";
  // ilovani ochganlar: 101 (anketa to'ldirgan, rus tili), 102 (anketasiz); botga faqat /start bosganlar: 201, 202 (bloklagan)
  const a = await upsertUser(db, { id: 101, first_name: "Ali" });
  await db.update(users).set({ registeredAt: new Date(), language: "ru" }).where(eq(users.id, a.id));
  await upsertUser(db, { id: 102, first_name: "Vali" });
  await seenChat(db, { id: 101, first_name: "Ali" });
  await seenChat(db, { id: 201, first_name: "Botir", language_code: "ru" });
  await seenChat(db, { id: 202 });
  await setChatBlocked(db, 202, true);
});
afterEach(() => { delete process.env.ADMIN_TELEGRAM_IDS; delete process.env.APP_URL; setTelegramApi(undefined); });

describe("ommaviy bot xabari", () => {
  it("auditoriya: ilova foydalanuvchilari ∪ botga yozganlar, bloklaganlarsiz", async () => {
    expect(await countRecipients(db, "all")).toBe(3); // 101, 102, 201
    expect(await countRecipients(db, "registered")).toBe(1);
    expect(await countRecipients(db, "beta")).toBe(3); // standart sinov guruhi (2 ta ID) + admin
    await seenChat(db, { id: 202 }); // qayta yozdi — blok olib tashlanadi
    expect(await countRecipients(db, "all")).toBe(4);
  });

  it("tekshiruv: bo'sh matn, noto'g'ri havola, rasmli xabarda uzun matn, yuborilganni tahrirlash", async () => {
    await expect(createBroadcast(db, ADMIN, { text: "  " })).rejects.toMatchObject({ status: 400 });
    await expect(createBroadcast(db, ADMIN, { text: "Salom", buttonUrl: "http://x.uz", buttonText: "Ochish" })).rejects.toMatchObject({ status: 400 });
    await expect(createBroadcast(db, ADMIN, { text: "Salom", buttonUrl: "app" })).rejects.toMatchObject({ status: 400 }); // tugma matni yo'q
    await expect(createBroadcast(db, ADMIN, { text: "x".repeat(1100), image: JPEG })).rejects.toMatchObject({ status: 400 });
    await expect(createBroadcast(db, ADMIN, { text: "Salom", image: "data:image/png;base64,AAAA" })).rejects.toMatchObject({ status: 400 });
    const id = await createBroadcast(db, ADMIN, { text: "x".repeat(1100) });
    await expect(updateBroadcast(db, id, { text: "x".repeat(1100), image: JPEG })).rejects.toMatchObject({ status: 400 });
    fakeApi();
    await startBroadcast(db, id);
    await expect(updateBroadcast(db, id, { text: "Yangi" })).rejects.toMatchObject({ status: 409 });
    await expect(startBroadcast(db, id)).rejects.toMatchObject({ status: 409 });
    await expect(deleteBroadcast(db, id)).rejects.toMatchObject({ status: 409 });
  });

  it("sinov faqat adminga: o'zbekcha va ruscha", async () => {
    const sent = fakeApi();
    const id = await createBroadcast(db, ADMIN, { text: "Salom!", textRu: "Привет!", buttonUrl: "app", buttonText: "Ilovani ochish", buttonTextRu: "Открыть" });
    expect(await testBroadcast(db, id, ADMIN)).toEqual({ sent: 2 });
    expect(sent.map((s) => [s.chat, s.text])).toEqual([[ADMIN, "Salom!"], [ADMIN, "Привет!"]]);
    expect(sent[0].markup.inline_keyboard[0][0]).toEqual({ text: "Ilovani ochish", web_app: { url: "https://daraja.test/exam" } });
    expect(sent[1].markup.inline_keyboard[0][0].text).toBe("Открыть");
    const [b] = await db.select().from(broadcasts);
    expect(b.status).toBe("draft");
  });

  it("so'rovnoma tugmasi: Mini App to'g'ridan-to'g'ri so'rovnoma sahifasida ochiladi; noma'lum so'rovnoma rad", async () => {
    const sent = fakeApi();
    await expect(createBroadcast(db, ADMIN, { text: "So'rovnoma", buttonUrl: "survey:yoq", buttonText: "Boshlash" })).rejects.toMatchObject({ status: 400 });
    const id = await createBroadcast(db, ADMIN, { text: "So'rovnoma", buttonUrl: "survey:research-2026-12", buttonText: "Boshlash" });
    await testBroadcast(db, id, ADMIN);
    expect(sent[0].markup.inline_keyboard[0][0]).toEqual({ text: "Boshlash", web_app: { url: "https://daraja.test/exam?survey=research-2026-12" } });
  });

  it("yuborish: har biriga o'z tilida, bloklaganlar belgilanadi, takror yuborilmaydi", async () => {
    const sent = fakeApi({ blocked: [102] });
    const id = await createBroadcast(db, ADMIN, { text: "Shanba 20:00 — mock!", textRu: "Суббота 20:00 — мок!", buttonUrl: "https://t.me/darajamock", buttonText: "Kanal" });
    expect((await startBroadcast(db, id)).total).toBe(3);
    const r = await pumpBroadcast(db, id, { pauseMs: 0 });
    expect(r).toMatchObject({ status: "done", sent: 2, blocked: 1, failed: 0 });
    expect(sent.map((s) => [s.chat, s.text])).toEqual([[101, "Суббота 20:00 — мок!"], [201, "Суббота 20:00 — мок!"]]);
    expect(sent[0].markup.inline_keyboard[0][0]).toEqual({ text: "Kanal", url: "https://t.me/darajamock" });
    const [c] = await db.select().from(botChats).where(eq(botChats.telegramId, 102));
    expect(c.blockedAt).not.toBeNull();
    expect(await countRecipients(db, "all")).toBe(2);
    await pumpBroadcast(db, id, { pauseMs: 0 });
    expect(sent).toHaveLength(2);
  });

  it("rasm bir marta yuklanadi, keyin file_id bilan", async () => {
    const sent = fakeApi();
    for (const tg of [301, 302, 303]) await seenChat(db, { id: tg });
    const id = await createBroadcast(db, ADMIN, { text: "Rasmli", image: JPEG });
    await startBroadcast(db, id);
    await pumpBroadcast(db, id, { pauseMs: 0 });
    expect(sent.every((s) => s.method === "sendPhoto")).toBe(true);
    expect(typeof sent[0].photo).not.toBe("string");
    expect(sent.slice(1).every((s) => s.photo === "BIG_FILE_ID")).toBe(true);
  });

  it("partiyalar: vaqt tugasa cursor'dan davom etadi; band bo'lsa ikkinchi so'rov yubormaydi; to'xtatish", async () => {
    const sent = fakeApi();
    for (let i = 0; i < 45; i++) await seenChat(db, { id: 1000 + i });
    const id = await createBroadcast(db, ADMIN, { text: "Ko'p" });
    await startBroadcast(db, id);
    const r1 = await pumpBroadcast(db, id, { pauseMs: 0, maxBatches: 1 }); // bitta partiya
    expect(r1.status).toBe("sending");
    expect(sent.length).toBe(20);
    // boshqa so'rov yuborayotgan bo'lsa
    await db.update(broadcasts).set({ lockUntil: new Date(Date.now() + 60_000) }).where(eq(broadcasts.id, id));
    expect((await pumpBroadcast(db, id, { pauseMs: 0 })).running).toBe(true);
    expect(sent.length).toBe(20);
    await db.update(broadcasts).set({ lockUntil: null }).where(eq(broadcasts.id, id));
    await pumpBroadcast(db, id, { pauseMs: 0, maxBatches: 1 });
    expect(sent.length).toBe(40);
    expect(new Set(sent.map((s) => s.chat)).size).toBe(40); // takrorsiz
    expect((await cancelBroadcast(db, id)).status).toBe("cancelled");
    await pumpBroadcast(db, id, { pauseMs: 0 });
    expect(sent.length).toBe(40);
  });

  it("video (reels): izoh va tugma bilan; rasm o'rniga", async () => {
    const sent = fakeApi();
    await saveAdminMedia(db, ADMIN, { type: "video", fileId: "VIDEO_FILE_ID_123", duration: 30, width: 720, height: 1280 });
    const m = await adminMedia(db, ADMIN);
    expect(m?.fileId).toBe("VIDEO_FILE_ID_123");
    expect(await adminMedia(db, 777)).toBeNull(); // boshqa admin videosi emas
    // izohi 1024 dan oshmasin
    await expect(createBroadcast(db, ADMIN, { text: "x".repeat(1100), media: m })).rejects.toMatchObject({ status: 400 });
    await expect(createBroadcast(db, ADMIN, { text: "x", media: { type: "gif", fileId: "VIDEO_FILE_ID_123" } })).rejects.toMatchObject({ status: 400 });
    const id = await createBroadcast(db, ADMIN, { text: "Yangi video!", image: JPEG, media: m, buttonUrl: "app", buttonText: "Ochish" });
    const dto = await getBroadcast(db, id);
    expect(dto.image).toBeNull(); // video bilan rasm birga bo'lmaydi
    expect(dto.media?.type).toBe("video");
    await startBroadcast(db, id);
    await pumpBroadcast(db, id, { pauseMs: 0 });
    expect(sent.map((s) => s.method)).toEqual(["sendVideo", "sendVideo", "sendVideo"]);
    expect(sent.every((s) => s.photo === "VIDEO_FILE_ID_123" && s.text === "Yangi video!" && s.markup)).toBe(true);
  });

  it("dumaloq video: matn alohida xabar; matnsiz — tugma videoda", async () => {
    const sent = fakeApi();
    const note = { type: "video_note" as const, fileId: "NOTE_FILE_ID_456", duration: 40, width: 384, height: 384 };
    const id = await createBroadcast(db, ADMIN, { text: "x".repeat(2000), media: note }); // izoh emas — 4096 gacha
    await testBroadcast(db, id, ADMIN);
    expect(sent.map((s) => s.method)).toEqual(["sendVideoNote", "sendMessage"]);
    sent.length = 0;
    const id2 = await createBroadcast(db, ADMIN, { text: "", media: note, buttonUrl: "app", buttonText: "Ochish" });
    await updateBroadcast(db, id2, { text: "", buttonUrl: "app", buttonText: "Ochish" }); // media berilmasa — qoladi
    expect((await getBroadcast(db, id2)).media?.type).toBe("video_note");
    await testBroadcast(db, id2, ADMIN);
    expect(sent).toHaveLength(1);
    expect(sent[0]).toMatchObject({ method: "sendVideoNote", photo: "NOTE_FILE_ID_456" });
    expect(sent[0].markup).toBeTruthy();
    // videoni olib tashlasa — matn majburiy
    await expect(updateBroadcast(db, id2, { text: "", media: null })).rejects.toMatchObject({ status: 400 });
    await updateBroadcast(db, id2, { text: "Faqat matn", media: null });
    expect((await getBroadcast(db, id2)).media).toBeNull();
  });
});
