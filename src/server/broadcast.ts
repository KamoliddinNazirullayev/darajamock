import { InlineKeyboard, InputFile, type Api } from "grammy";
import { and, desc, eq, isNull, lt, or, sql } from "drizzle-orm";
import { botChats, broadcasts } from "@/db/schema";
import { appUrlFromEnv } from "@/bot/bot";
import { describeTelegramError } from "@/bot/errors";
import { asLang, type Lang } from "@/lib/i18n";
import { adminIds } from "./access";
import { getAccess } from "./mock";
import { telegramApi } from "./notify";
import { getMeta, setMeta } from "./monitor";
import { ApiError, type Db } from "./attempts";
import { surveyById } from "@/lib/survey";

/**
 * Ommaviy bot xabari (admin). Qabul qiluvchilar: `users` (ilovani ochganlar) ∪ `bot_chats` (botga /start bosganlar),
 * botni bloklaganlar chiqariladi. Yuborish partiyalab (`pumpBroadcast`): funksiya vaqt limiti (60 s) ichida bir qismi,
 * qolgani keyingi chaqiruvda `cursor` dan davom etadi; `lock_until` — bir vaqtda faqat bitta yuboruvchi.
 */

export const BROADCAST_LIMITS = { text: 4096, caption: 1024, button: 40, url: 300, image: 1_400_000 } as const;
export const AUDIENCES = ["all", "registered", "beta"] as const;
export type Audience = (typeof AUDIENCES)[number];
type Row = typeof broadcasts.$inferSelect;
type Recipient = { tg: number; lang: Lang };
type Status = "ok" | "blocked" | "error";

const CHUNK = 20; // parallel (Telegram ~30 xabar/s)
const LOCK_MS = 70_000;

// ---------- video (admin botga yuboradi) ----------

/** Video yoki dumaloq video: Telegram file_id (shu botniki). Vercel orqali katta fayl yuklanmaydi — admin videoni botga yuboradi. */
export type BroadcastMedia = { type: "video" | "video_note"; fileId: string; duration?: number; width?: number; height?: number };
const mediaKey = (adminTg: number) => `broadcast.media.${adminTg}`;

/** Bot: admin yuborgan oxirgi video/dumaloq video (keyingi qoralamaga biriktirish uchun). */
export async function saveAdminMedia(db: Db, adminTg: number, m: BroadcastMedia) {
  await setMeta(db, mediaKey(adminTg), m);
}
export async function adminMedia(db: Db, adminTg: number) {
  const r = await getMeta<BroadcastMedia>(db, mediaKey(adminTg));
  return r ? { ...r.value, at: r.at.toISOString() } : null;
}

function cleanMedia(v: unknown): BroadcastMedia | null {
  if (!v || typeof v !== "object") return null;
  const m = v as Record<string, unknown>;
  if (m.type !== "video" && m.type !== "video_note") throw new ApiError(400, "Video turi noto'g'ri");
  if (typeof m.fileId !== "string" || !/^[\w-]{10,300}$/.test(m.fileId)) throw new ApiError(400, "Video topilmadi — botga qayta yuboring");
  const int = (x: unknown) => (Number.isInteger(x) && (x as number) >= 0 && (x as number) < 100_000 ? (x as number) : undefined);
  return { type: m.type, fileId: m.fileId, duration: int(m.duration), width: int(m.width), height: int(m.height) };
}

// ---------- bot chatlari ----------

/** Botga yozgan foydalanuvchini eslab qoladi (har bir shaxsiy xabarda); bloklangan belgisi tozalanadi. */
export async function seenChat(db: Db, u: { id: number; first_name?: string; username?: string; language_code?: string }, now = new Date()) {
  await db.insert(botChats)
    .values({ telegramId: u.id, firstName: u.first_name ?? null, username: u.username ?? null, languageCode: u.language_code ?? null, startedAt: now, lastSeenAt: now })
    .onConflictDoUpdate({
      target: botChats.telegramId,
      set: { firstName: u.first_name ?? null, username: u.username ?? null, languageCode: u.language_code ?? null, lastSeenAt: now, blockedAt: null },
    });
}

/** Bot bloklandi (my_chat_member "kicked" yoki 403) / qayta ochildi. */
export async function setChatBlocked(db: Db, telegramId: number, blocked: boolean, now = new Date()) {
  await db.insert(botChats)
    .values({ telegramId, blockedAt: blocked ? now : null, startedAt: now, lastSeenAt: now })
    .onConflictDoUpdate({ target: botChats.telegramId, set: { blockedAt: blocked ? now : null } });
}

// ---------- qabul qiluvchilar ----------

async function betaIds(db: Db) {
  return [...new Set([...(await getAccess(db)).ids, ...adminIds()])].filter((x) => Number.isSafeInteger(x) && x > 0);
}

/** Auditoriya CTE'si: telegram_id ro'yxati (bloklanganlarsiz), tartiblangan. */
async function recipientsSql(db: Db, audience: Audience) {
  if (audience === "beta") {
    const ids = await betaIds(db);
    if (!ids.length) return null;
    return sql`select unnest(${sql.raw(`ARRAY[${ids.join(",")}]::bigint[]`)}) as telegram_id`;
  }
  if (audience === "registered") return sql`select telegram_id from users where registered_at is not null`;
  return sql`select telegram_id from users union select telegram_id from bot_chats`;
}

const rowsOf = <T,>(r: unknown): T[] => ((r as { rows?: T[] }).rows ?? (r as T[]));

export async function countRecipients(db: Db, audience: Audience) {
  const ids = await recipientsSql(db, audience);
  if (!ids) return 0;
  const r = await db.execute(sql`
    with ids as (${ids})
    select count(distinct ids.telegram_id)::int as n from ids
    left join bot_chats bc on bc.telegram_id = ids.telegram_id
    where bc.blocked_at is null`);
  return Number(rowsOf<{ n: number }>(r)[0]?.n ?? 0);
}

async function recipientPage(db: Db, audience: Audience, after: number, limit: number): Promise<Recipient[]> {
  const ids = await recipientsSql(db, audience);
  if (!ids) return [];
  const r = await db.execute(sql`
    with ids as (${ids})
    select distinct ids.telegram_id::bigint as tg, u.language as ulang, bc.language_code as code
    from ids
    left join users u on u.telegram_id = ids.telegram_id
    left join bot_chats bc on bc.telegram_id = ids.telegram_id
    where bc.blocked_at is null and ids.telegram_id > ${after}
    order by tg limit ${limit}`);
  return rowsOf<{ tg: string | number; ulang: string | null; code: string | null }>(r).map((x) => ({
    tg: Number(x.tg),
    lang: x.ulang ? asLang(x.ulang) : x.code && /^(ru|be|kk|ky|tg|uk)\b/i.test(x.code) ? "ru" : "uz",
  }));
}

// ---------- tahrir ----------

export type BroadcastInput = {
  text?: unknown; textRu?: unknown; image?: unknown; media?: unknown; buttonText?: unknown; buttonTextRu?: unknown; buttonUrl?: unknown; audience?: unknown;
};

function clean(input: BroadcastInput, prev?: Row) {
  const str = (v: unknown) => (typeof v === "string" ? v.trim() : "");
  const text = str(input.text);
  const textRu = str(input.textRu) || null;
  let image: string | null | undefined;
  if (input.image === null) image = null;
  else if (typeof input.image === "string" && input.image) {
    if (!/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(input.image)) throw new ApiError(400, "Rasm JPEG formatida bo'lishi kerak");
    if (input.image.length > BROADCAST_LIMITS.image) throw new ApiError(400, "Rasm juda katta");
    image = input.image;
  }
  // video: berilmasa — avvalgisi qoladi; null — olib tashlanadi. Video bilan rasm birga bo'lmaydi.
  const media = input.media === undefined ? ((prev?.media as BroadcastMedia | null) ?? null) : cleanMedia(input.media);
  if (media) image = null;
  const hasImage = image === undefined ? !!prev?.image : !!image;
  // dumaloq videoga izoh yozib bo'lmaydi — matn alohida xabar bo'lib boradi
  const captioned = hasImage || media?.type === "video";
  const max = captioned ? BROADCAST_LIMITS.caption : BROADCAST_LIMITS.text;
  if (!text && !media) throw new ApiError(400, "Xabar matni bo'sh");
  if (text.length > max || (textRu && textRu.length > max))
    throw new ApiError(400, captioned ? "Rasm yoki videoli xabar matni 1024 belgidan oshmasin" : "Xabar matni 4096 belgidan oshmasin");
  const buttonUrl = str(input.buttonUrl) || null;
  const survey = buttonUrl?.startsWith("survey:") ? buttonUrl.slice(7) : null; // so'rovnoma: Mini App to'g'ridan-to'g'ri shu sahifada ochiladi
  if (survey !== null && !surveyById(survey)) throw new ApiError(400, "So'rovnoma topilmadi");
  if (buttonUrl && buttonUrl !== "app" && survey === null && !(/^https:\/\/\S+$/.test(buttonUrl) && buttonUrl.length <= BROADCAST_LIMITS.url))
    throw new ApiError(400, "Havola https:// bilan boshlanishi kerak");
  const buttonText = buttonUrl ? str(input.buttonText).slice(0, BROADCAST_LIMITS.button) || null : null;
  if (buttonUrl && !buttonText) throw new ApiError(400, "Tugma matnini yozing");
  const buttonTextRu = buttonUrl ? str(input.buttonTextRu).slice(0, BROADCAST_LIMITS.button) || null : null;
  const audience = (AUDIENCES as readonly string[]).includes(String(input.audience)) ? (input.audience as Audience) : "all";
  return { text, textRu, buttonText, buttonTextRu, buttonUrl, audience, media, ...(image !== undefined ? { image, photoFileId: null } : {}) };
}

async function load(db: Db, id: number) {
  const [b] = await db.select().from(broadcasts).where(eq(broadcasts.id, id));
  if (!b) throw new ApiError(404, "Xabar topilmadi");
  return b;
}

export async function createBroadcast(db: Db, adminTg: number, input: BroadcastInput) {
  const [b] = await db.insert(broadcasts).values({ ...clean(input), createdBy: adminTg }).returning({ id: broadcasts.id });
  return b.id;
}

export async function updateBroadcast(db: Db, id: number, input: BroadcastInput) {
  const b = await load(db, id);
  if (b.status !== "draft") throw new ApiError(409, "Yuborilgan xabarni o'zgartirib bo'lmaydi");
  await db.update(broadcasts).set(clean(input, b)).where(eq(broadcasts.id, id));
}

export async function deleteBroadcast(db: Db, id: number) {
  const b = await load(db, id);
  if (b.status === "sending") throw new ApiError(409, "Avval yuborishni to'xtating");
  await db.delete(broadcasts).where(eq(broadcasts.id, id));
}

export type AdminBroadcastDto = {
  id: number; text: string; textRu: string | null; image: string | null; media: BroadcastMedia | null; buttonText: string | null; buttonTextRu: string | null; buttonUrl: string | null;
  audience: Audience; status: "draft" | "sending" | "done" | "cancelled"; total: number; sent: number; failed: number; blocked: number;
  /** yuborish hozir boshqa so'rovda davom etmoqda */
  running: boolean; createdAt: string; startedAt: string | null; finishedAt: string | null;
};

const dto = (b: Row, now = new Date()): AdminBroadcastDto => ({
  id: b.id, text: b.text, textRu: b.textRu, image: b.image, media: (b.media as BroadcastMedia | null) ?? null, buttonText: b.buttonText, buttonTextRu: b.buttonTextRu, buttonUrl: b.buttonUrl,
  audience: b.audience as Audience, status: b.status as AdminBroadcastDto["status"], total: b.total, sent: b.sent, failed: b.failed, blocked: b.blocked,
  running: b.status === "sending" && !!b.lockUntil && b.lockUntil > now,
  createdAt: b.createdAt.toISOString(), startedAt: b.startedAt?.toISOString() ?? null, finishedAt: b.finishedAt?.toISOString() ?? null,
});

export async function listBroadcasts(db: Db) {
  const rows = await db.select().from(broadcasts).orderBy(desc(broadcasts.id)).limit(20);
  const counts = Object.fromEntries(await Promise.all(AUDIENCES.map(async (a) => [a, await countRecipients(db, a)] as const))) as Record<Audience, number>;
  return { items: rows.map((b) => dto(b)), counts };
}

export async function getBroadcast(db: Db, id: number) {
  return dto(await load(db, id));
}

// ---------- yuborish ----------

function content(b: Row, lang: Lang) {
  const text = lang === "ru" && b.textRu ? b.textRu : b.text;
  const label = lang === "ru" && b.buttonTextRu ? b.buttonTextRu : b.buttonText;
  let markup: InlineKeyboard | undefined;
  if (b.buttonUrl && label) {
    if (b.buttonUrl === "app" || b.buttonUrl.startsWith("survey:")) {
      const app = appUrlFromEnv();
      const path = b.buttonUrl === "app" ? "/exam" : `/exam?survey=${encodeURIComponent(b.buttonUrl.slice(7))}`;
      if (app) markup = new InlineKeyboard().webApp(label, `${app}${path}`);
    } else markup = new InlineKeyboard().url(label, b.buttonUrl);
  }
  return { text, markup };
}

async function deliver(api: Api, b: Row, to: Recipient, photo: { fileId: string | null }): Promise<Status> {
  const { text, markup } = content(b, to.lang);
  const media = b.media as BroadcastMedia | null;
  let noteSent = false; // qayta urinishda dumaloq video ikki marta bormasin
  const once = async () => {
    if (media?.type === "video") {
      await api.sendVideo(to.tg, media.fileId, {
        caption: text || undefined, reply_markup: markup, supports_streaming: true,
        duration: media.duration, width: media.width, height: media.height,
      });
    } else if (media?.type === "video_note") {
      // dumaloq videoda izoh yo'q: matn bo'lsa — tugma bilan alohida xabar, bo'lmasa tugma videoning o'zida
      if (!noteSent) { await api.sendVideoNote(to.tg, media.fileId, text ? {} : { reply_markup: markup }); noteSent = true; }
      if (text) await api.sendMessage(to.tg, text, { reply_markup: markup });
    } else if (b.image) {
      const src = photo.fileId ?? new InputFile(Buffer.from(b.image.split(",")[1], "base64"), "daraja.jpg");
      const m = await api.sendPhoto(to.tg, src, { caption: text, reply_markup: markup });
      if (!photo.fileId) photo.fileId = m.photo?.[m.photo.length - 1]?.file_id ?? null;
    } else {
      await api.sendMessage(to.tg, text, { reply_markup: markup });
    }
  };
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      await once();
      return "ok";
    } catch (e: any) {
      const code = e?.error_code;
      if (code === 403 || (code === 400 && /chat not found|user is deactivated/i.test(e?.description ?? ""))) return "blocked";
      const wait = Number(e?.parameters?.retry_after ?? 0);
      if (code === 429 && attempt === 0 && wait <= 10) { await new Promise((r) => setTimeout(r, wait * 1000)); continue; }
      console.error(`OMMAVIY XABAR (${to.tg}): ${describeTelegramError(e)}`);
      return "error";
    }
  }
  return "error";
}

/** Sinov: faqat adminning o'ziga (o'zbekcha, ruschasi bo'lsa — u ham). */
export async function testBroadcast(db: Db, id: number, adminTg: number) {
  const b = await load(db, id);
  const api = telegramApi();
  if (!api) throw new ApiError(503, "Bot sozlanmagan");
  const photo = { fileId: b.photoFileId };
  const langs: Lang[] = b.textRu || b.buttonTextRu ? ["uz", "ru"] : ["uz"];
  for (const lang of langs) {
    const s = await deliver(api, b, { tg: adminTg, lang }, photo);
    if (s !== "ok") throw new ApiError(502, s === "blocked" ? "Bot sizga yoza olmadi — botda /start bosing" : "Telegram xabarni qabul qilmadi");
  }
  if (photo.fileId && photo.fileId !== b.photoFileId) await db.update(broadcasts).set({ photoFileId: photo.fileId }).where(eq(broadcasts.id, id));
  return { sent: langs.length };
}

export async function startBroadcast(db: Db, id: number, now = new Date()) {
  const b = await load(db, id);
  if (b.status !== "draft") throw new ApiError(409, "Bu xabar allaqachon yuborilgan");
  const total = await countRecipients(db, b.audience as Audience);
  if (!total) throw new ApiError(400, "Qabul qiluvchi yo'q");
  const [r] = await db.update(broadcasts).set({ status: "sending", total, startedAt: now, cursor: 0 })
    .where(and(eq(broadcasts.id, id), eq(broadcasts.status, "draft"))).returning();
  if (!r) throw new ApiError(409, "Bu xabar allaqachon yuborilgan");
  return dto(r, now);
}

export async function cancelBroadcast(db: Db, id: number, now = new Date()) {
  await db.update(broadcasts).set({ status: "cancelled", finishedAt: now, lockUntil: null })
    .where(and(eq(broadcasts.id, id), eq(broadcasts.status, "sending")));
  return dto(await load(db, id), now);
}

/**
 * Navbatdagi qismni yuboradi (`budgetMs` gacha). Boshqa so'rov yuborayotgan bo'lsa — hech narsa qilmay holatni qaytaradi.
 * Har partiyadan keyin hisoblagichlar va `cursor` saqlanadi: funksiya to'xtab qolsa, ko'pi bilan bitta partiya takrorlanadi.
 */
export async function pumpBroadcast(db: Db, id: number, opts: { budgetMs?: number; pauseMs?: number; /** testlar uchun: ko'pi bilan nechta partiya */ maxBatches?: number } = {}) {
  const now = new Date();
  const [b] = await db.update(broadcasts).set({ lockUntil: new Date(now.getTime() + LOCK_MS) })
    .where(and(eq(broadcasts.id, id), eq(broadcasts.status, "sending"), or(isNull(broadcasts.lockUntil), lt(broadcasts.lockUntil, now))))
    .returning();
  if (!b) return dto(await load(db, id));
  const api = telegramApi();
  if (!api) {
    await db.update(broadcasts).set({ lockUntil: null }).where(eq(broadcasts.id, id));
    throw new ApiError(503, "Bot sozlanmagan");
  }
  const deadline = Date.now() + (opts.budgetMs ?? 45_000);
  const pause = opts.pauseMs ?? 1000;
  const photo = { fileId: b.photoFileId };
  let cursor = b.cursor;
  for (let batch = 0; ; batch++) {
    if (Date.now() >= deadline || (opts.maxBatches !== undefined && batch >= opts.maxBatches)) break;
    const page = await recipientPage(db, b.audience as Audience, cursor, CHUNK);
    if (!page.length) {
      await db.update(broadcasts).set({ status: "done", finishedAt: new Date(), lockUntil: null })
        .where(and(eq(broadcasts.id, id), eq(broadcasts.status, "sending")));
      return dto(await load(db, id));
    }
    const t0 = Date.now();
    // rasm birinchi marta: bittasiga yuklab, file_id ni qolganlarga ishlatamiz
    const res: Status[] = [];
    let rest = page;
    if (b.image && !photo.fileId) { res.push(await deliver(api, b, page[0], photo)); rest = page.slice(1); }
    res.push(...(await Promise.all(rest.map((to) => deliver(api, b, to, photo)))));
    const blockedIds = page.filter((_, i) => res[i] === "blocked").map((x) => x.tg);
    for (const tg of blockedIds) await setChatBlocked(db, tg, true);
    cursor = page[page.length - 1].tg;
    const [cur] = await db.update(broadcasts).set({
      sent: sql`${broadcasts.sent} + ${res.filter((r) => r === "ok").length}`,
      failed: sql`${broadcasts.failed} + ${res.filter((r) => r === "error").length}`,
      blocked: sql`${broadcasts.blocked} + ${blockedIds.length}`,
      cursor, photoFileId: photo.fileId, lockUntil: new Date(Date.now() + LOCK_MS),
    }).where(eq(broadcasts.id, id)).returning({ status: broadcasts.status });
    if (cur?.status !== "sending") break; // to'xtatildi
    const wait = pause - (Date.now() - t0);
    if (wait > 0) await new Promise((r) => setTimeout(r, wait));
  }
  await db.update(broadcasts).set({ lockUntil: null }).where(and(eq(broadcasts.id, id), eq(broadcasts.status, "sending")));
  return dto(await load(db, id));
}

