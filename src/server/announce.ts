import { desc, eq, getTableColumns, sql } from "drizzle-orm";
import { announcements, users } from "@/db/schema";
import { ANNOUNCE_LIMITS, ANNOUNCE_TONES, parseLink, type AdminAnnouncementDto, type AnnouncementDto } from "@/lib/announce";
import { adminIds } from "./access";
import { getAccess } from "./mock";
import { ApiError, type Db } from "./attempts";

/**
 * Bosh sahifa e'lonlari (ANONS). Admin ilovada yaratadi; "admin" auditoriyasi — qoralama (faqat adminlar ko'radi).
 * Rasm data URL sifatida bazada, alohida route orqali keshlanadigan URL bilan beriladi.
 */
type Row = typeof announcements.$inferSelect;

/** E'lonlar ro'yxati rasmsiz: rasm (data URL, ~100 KB) faqat bor-yo'qligi bilan, o'zi alohida route'da keshlanib beriladi. */
const { image: _image, ...listCols } = getTableColumns(announcements);
const listSelect = { ...listCols, image: sql<string | null>`case when ${announcements.image} is null then null else '1' end` };

const imageUrl = (r: Row) => (r.image ? `/api/announcements/${r.id}/image?v=${r.updatedAt.getTime()}` : null);

function toDto(r: Row): AnnouncementDto {
  return {
    id: r.id, kind: r.kind === "banner" ? "banner" : "text", tone: (ANNOUNCE_TONES as readonly string[]).includes(r.tone) ? (r.tone as AnnouncementDto["tone"]) : "blue",
    title: r.title, body: r.body, titleRu: r.titleRu, bodyRu: r.bodyRu,
    buttonText: r.buttonText, buttonTextRu: r.buttonTextRu, buttonUrl: r.buttonUrl,
    imageUrl: imageUrl(r), draft: r.audience === "admin", beta: r.audience === "beta",
  };
}

function statusOf(r: Row, now: Date): AdminAnnouncementDto["status"] {
  if (r.endsAt && r.endsAt <= now) return "ended";
  if (r.audience === "admin") return "draft";
  if (r.startsAt && r.startsAt > now) return "scheduled";
  return r.audience === "beta" ? "beta" : "live";
}

const visibleAt = (r: Row, now: Date) => (!r.startsAt || r.startsAt <= now) && (!r.endsAt || r.endsAt > now);

/** Kim nimani ko'radi: admin — hammasi; sinov guruhi (Haftalik Mock sozlamasi) — "beta" va "all"; qolganlar — "all". */
async function viewer(db: Db, userId: number) {
  const [u] = await db.select({ tg: users.telegramId }).from(users).where(eq(users.id, userId));
  const admin = !!u && adminIds().has(u.tg);
  const beta = admin || (!!u && (await getAccess(db)).ids.includes(u.tg));
  return { admin, beta };
}

/** Bosh sahifa: hozir ko'rinadigan e'lonlar (yangilari oldin). Admin qoralamalarni ham ko'radi. */
export async function activeAnnouncements(db: Db, userId: number, now = new Date()): Promise<AnnouncementDto[]> {
  const v = await viewer(db, userId);
  const rows = await db.select(listSelect).from(announcements).orderBy(desc(announcements.createdAt), desc(announcements.id));
  const can = (a: string) => a === "all" || (a === "beta" && v.beta) || v.admin;
  return rows.filter((r) => visibleAt(r, now) && can(r.audience)).slice(0, 10).map(toDto);
}

export async function listAnnouncements(db: Db, now = new Date()): Promise<AdminAnnouncementDto[]> {
  const rows = await db.select(listSelect).from(announcements).orderBy(desc(announcements.createdAt), desc(announcements.id));
  const rank = { live: 0, beta: 1, scheduled: 2, draft: 3, ended: 4 } as const;
  return rows
    .map((r) => ({
      ...toDto(r), audience: (r.audience === "all" || r.audience === "beta" ? r.audience : "admin") as "admin" | "beta" | "all",
      startsAt: r.startsAt?.toISOString() ?? null, endsAt: r.endsAt?.toISOString() ?? null,
      clicks: r.clicks, createdAt: r.createdAt.toISOString(), status: statusOf(r, now),
    }))
    .sort((a, b) => rank[a.status] - rank[b.status]);
}

// --- tekshiruv ---
const str = (v: unknown, max: number, label: string): string | null | undefined => {
  if (v === undefined) return undefined;
  if (v === null) return null;
  if (typeof v !== "string") throw new ApiError(400, `${label} noto'g'ri`);
  const s = v.trim();
  if (s.length > max) throw new ApiError(400, `${label} juda uzun (ko'pi bilan ${max} belgi)`);
  return s || null;
};
const date = (v: unknown, label: string): Date | null | undefined => {
  if (v === undefined) return undefined;
  if (v === null || v === "") return null;
  const d = new Date(String(v));
  if (Number.isNaN(d.getTime())) throw new ApiError(400, `${label} noto'g'ri`);
  return d;
};

type Input = Record<string, unknown>;

function clean(input: Input) {
  const L = ANNOUNCE_LIMITS;
  const set: Partial<typeof announcements.$inferInsert> = {};
  if (input.kind !== undefined) {
    if (input.kind !== "text" && input.kind !== "banner") throw new ApiError(400, "E'lon turi noto'g'ri");
    set.kind = input.kind;
  }
  if (input.tone !== undefined) {
    if (!(ANNOUNCE_TONES as readonly unknown[]).includes(input.tone)) throw new ApiError(400, "Rang noto'g'ri");
    set.tone = input.tone as string;
  }
  if (input.audience !== undefined) {
    if (input.audience !== "admin" && input.audience !== "beta" && input.audience !== "all") throw new ApiError(400, "Auditoriya noto'g'ri");
    set.audience = input.audience;
  }
  const title = str(input.title, L.title, "Sarlavha");
  if (title !== undefined) set.title = title ?? "";
  const fields = [
    ["body", L.body, "Matn"], ["titleRu", L.title, "Ruscha sarlavha"], ["bodyRu", L.body, "Ruscha matn"],
    ["buttonText", L.button, "Tugma matni"], ["buttonTextRu", L.button, "Ruscha tugma matni"],
  ] as const;
  for (const [k, max, label] of fields) {
    const v = str(input[k], max, label);
    if (v !== undefined) set[k] = v;
  }
  const url = str(input.buttonUrl, L.url, "Havola");
  if (url !== undefined) {
    if (url && !parseLink(url)) throw new ApiError(400, "Havola https:// bilan boshlanishi kerak");
    set.buttonUrl = url;
  }
  if (input.image !== undefined) {
    if (input.image === null || input.image === "") set.image = null;
    else {
      if (typeof input.image !== "string" || !/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(input.image))
        throw new ApiError(400, "Rasm PNG, JPG yoki WEBP bo'lishi kerak");
      if (input.image.length > L.image) throw new ApiError(400, "Rasm juda katta");
      set.image = input.image;
    }
  }
  const startsAt = date(input.startsAt, "Boshlanish vaqti");
  if (startsAt !== undefined) set.startsAt = startsAt;
  const endsAt = date(input.endsAt, "Tugash vaqti");
  if (endsAt !== undefined) set.endsAt = endsAt;
  return set;
}

function checkWhole(r: Pick<Row, "kind" | "title" | "image" | "buttonText" | "buttonUrl" | "startsAt" | "endsAt">) {
  if (r.kind === "banner" && !r.image) throw new ApiError(400, "Banner uchun rasm yuklang");
  if (r.kind === "text" && !r.title) throw new ApiError(400, "Sarlavhani yozing");
  if (r.kind === "text" && r.buttonText && !r.buttonUrl) throw new ApiError(400, "Tugma uchun havolani tanlang");
  if (r.startsAt && r.endsAt && r.endsAt <= r.startsAt) throw new ApiError(400, "Tugash vaqti boshlanishdan keyin bo'lishi kerak");
}

export async function createAnnouncement(db: Db, adminTg: number, input: Input) {
  const set = clean(input);
  const row = { kind: "text", title: "", image: null, buttonText: null, buttonUrl: null, startsAt: null, endsAt: null, ...set };
  checkWhole(row as Row);
  const [r] = await db.insert(announcements).values({ ...set, createdBy: adminTg }).returning({ id: announcements.id });
  return r.id;
}

export async function updateAnnouncement(db: Db, id: number, input: Input) {
  const [cur] = await db.select().from(announcements).where(eq(announcements.id, id));
  if (!cur) throw new ApiError(404, "E'lon topilmadi");
  const set = clean(input);
  checkWhole({ ...cur, ...set } as Row);
  await db.update(announcements).set({ ...set, updatedAt: new Date() }).where(eq(announcements.id, id));
}

export async function deleteAnnouncement(db: Db, id: number) {
  const rows = await db.delete(announcements).where(eq(announcements.id, id)).returning({ id: announcements.id });
  if (!rows.length) throw new ApiError(404, "E'lon topilmadi");
}

/** Tugma/banner bosilganda (statistika uchun). Faqat ko'rinadigan e'lon hisoblanadi. */
export async function clickAnnouncement(db: Db, id: number) {
  await db.update(announcements).set({ clicks: sql`${announcements.clicks} + 1` }).where(eq(announcements.id, id));
}

/** Rasm: `v` (yangilanish vaqti) mos kelmasa — topilmadi (qoralama rasmini taxmin qilib bo'lmaydi). */
export async function announcementImage(db: Db, id: number, v: string | null) {
  const [r] = await db.select({ image: announcements.image, updatedAt: announcements.updatedAt }).from(announcements).where(eq(announcements.id, id));
  if (!r?.image || String(r.updatedAt.getTime()) !== v) return null;
  const m = /^data:(image\/(?:png|jpeg|webp));base64,(.+)$/.exec(r.image);
  if (!m) return null;
  return { type: m[1], bytes: Buffer.from(m[2], "base64") };
}
