import { telegramApi } from "./notify";

let username: string | null | undefined;
/** Bot nomi (havolalar uchun): BOT_USERNAME yoki getMe, bir marta. */
export async function botUsername() {
  if (username !== undefined) return username;
  if (process.env.BOT_USERNAME) return (username = process.env.BOT_USERNAME.replace(/^@/, ""));
  try { username = (await telegramApi()?.getMe())?.username ?? null; } catch { username = null; }
  return username;
}
