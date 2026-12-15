import { verifyInitData, type TelegramUser } from "@/lib/telegram";
import { ApiError, upsertUser, type Db } from "./attempts";
import { accessMode, adminIds } from "./access";
import { botToken } from "@/bot/secret";
import { parseSource } from "@/lib/source";
import { setSource } from "./sources";

export const NO_ACCESS_MESSAGE =
  "DARAJA hozir yopiq pilot rejimida. Kirish uchun botga taklif havolasi orqali kiring yoki taklif kodini yuboring.";

/**
 * So'rovni autentifikatsiya qiladi: `Authorization: tma <initData>`.
 * Faqat lokal ishlab chiqishda (NODE_ENV !== production) DEV_TELEGRAM_ID orqali kirish mumkin (ruxsat tekshirilmaydi).
 * invite rejimida taklif kodi bilan kirmagan foydalanuvchi 403 oladi (`skipAccess` — so'rovnoma kabi hammaga ochiq yo'llar).
 */
export async function authenticate(db: Db, req: Request, opts: { skipAccess?: boolean } = {}) {
  const header = req.headers.get("authorization") ?? "";
  let tg: TelegramUser | null = null;
  let dev = false;

  if (header.startsWith("tma ")) {
    const token = botToken();
    if (!token) throw new ApiError(500, "Server sozlanmagan");
    tg = verifyInitData(header.slice(4), token);
  } else if (process.env.NODE_ENV !== "production" && process.env.DEV_TELEGRAM_ID) {
    tg = { id: Number(process.env.DEV_TELEGRAM_ID), first_name: "Dev" };
    dev = true;
  }
  if (!tg) throw new ApiError(401, "Avtorizatsiya talab qilinadi");

  const user = await upsertUser(db, tg);
  // Mini App to'g'ridan-to'g'ri havola: t.me/<bot>/<app>?startapp=src_NOM → initData start_param
  if (!user.source && header.startsWith("tma ")) {
    const src = parseSource(new URLSearchParams(header.slice(4)).get("start_param"));
    if (src) { await setSource(db, user.id, src); user.source = src; }
  }
  if (!dev && !opts.skipAccess && accessMode() === "invite" && !user.accessGrantedAt && !adminIds().has(tg.id)) {
    throw new ApiError(403, NO_ACCESS_MESSAGE);
  }
  return user;
}
