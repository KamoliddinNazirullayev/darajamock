import { getDb } from "@/db/client";
import { accessMode, adminIds, createInvite, disableInvite, hasAccess, listInvites, redeemInvite } from "@/server/access";
import { appUrlFromEnv, createBot, type AccessPort, type ParentsPort, type ReportsPort } from "./bot";
import { linkParent, parentReports, unlinkParent } from "@/server/parents";
import { sendSafe } from "@/server/notify";
import { claimTeacher } from "@/server/groups";
import { eq } from "drizzle-orm";
import { invites, users } from "@/db/schema";
import { asLang, tr } from "@/lib/i18n";
import { examStats, groupsText, overviewText, statsText, teacherGroups } from "@/server/stats";
import { listReports, REPORT_REASONS, resolveReport, type ReportReason } from "@/server/reports";
import { normalizeCode } from "@/server/access";
import { health } from "@/server/monitor";
import { feedbackSummary } from "@/server/feedback";
import { botToken } from "./secret";
import { setSource } from "@/server/sources";
import { upsertUser } from "@/server/attempts";
import { seenChat, setChatBlocked, saveAdminMedia } from "@/server/broadcast";

let cached: ReturnType<typeof createBot> | null = null;

/** Ruxsat funksiyalarini bazaga ulaydi. ACCESS_MODE=open bo'lsa ham admin buyruqlari ishlaydi. */
function dbAccess(): AccessPort {
  const admins = adminIds();
  return {
    has: async (u) => accessMode() === "open" || admins.has(u.id) || hasAccess(getDb(), u),
    // Ochiq rejimda ham kod ishlatiladi: kirish uchun shart emas, lekin o'quvchini guruhga (users.invite_code) biriktiradi
    redeem: async (u, code) => {
      const r = await redeemInvite(getDb(), u, code);
      // manbasi yo'q o'quvchi guruh havolasi bilan kelgan
      if (r !== "invalid") await upsertUser(getDb(), u).then((x) => setSource(getDb(), x.id, "guruh")).catch(() => {});
      return r;
    },
    isAdmin: (id) => admins.has(id),
    createInvite: (adminId, maxUses, note) => createInvite(getDb(), { maxUses, note, createdBy: adminId }),
    listInvites: () => listInvites(getDb()),
    disableInvite: (code) => disableInvite(getDb(), code),
    claimTeacher: async (u, payload) => {
      const r = await claimTeacher(getDb(), u, payload);
      if (r.status === "ok") {
        const who = [u.first_name, u.last_name].filter(Boolean).join(" ") || (u.username ? `@${u.username}` : String(u.id));
        for (const id of admins) if (id !== u.id) await sendSafe(id, `👩‍🏫 ${who} «${r.note ?? "—"}» guruhiga o'qituvchi sifatida biriktirildi.`);
      }
      return r;
    },
  };
}

function dbReports(): ReportsPort {
  return {
    stats: async (arg) => {
      if (!arg) return overviewText(getDb());
      const id = /^\d+$/.test(arg) ? `v${arg.padStart(2, "0")}` : arg.toLowerCase();
      const s = await examStats(getDb(), id);
      return s ? statsText(s) : `${arg} varianti topilmadi.`;
    },
    health: async () => (await health(getDb())).text,
    reports: async () => {
      const rows = await listReports(getDb(), { openOnly: true });
      if (!rows.length) return "Ochiq xato xabarlari yo'q ✅";
      return "Ochiq xato xabarlari:\n\n" + rows
        .map((r) => `#${r.id} · ${r.label}-topshiriq · ${REPORT_REASONS[r.reason as ReportReason] ?? r.reason}${r.message ? `\n   «${r.message}»` : ""}\n   ${r.user}`)
        .join("\n") + "\n\nHal qilingach: /resolve ID";
    },
    feedback: async (days) => (await feedbackSummary(getDb(), days)).text,
    resolve: (id) => resolveReport(getDb(), id),
    setTeacher: async (raw, teacherId) => {
      const code = normalizeCode(raw);
      if (!code) return false;
      const rows = await getDb().update(invites).set({ teacherId }).where(eq(invites.code, code)).returning({ code: invites.code });
      return rows.length > 0;
    },
    groups: async (teacherId) => groupsText(await teacherGroups(getDb(), teacherId)),
  };
}

/** Ilovada tanlangan til (foydalanuvchi bazada bo'lmasa — null). */
async function userLangOrNull(telegramId: number) {
  const [u] = await getDb().select({ lang: users.language }).from(users).where(eq(users.telegramId, telegramId));
  return u ? asLang(u.lang) : null;
}
const userLang = async (telegramId: number) => (await userLangOrNull(telegramId)) ?? "uz";

function dbParents(): ParentsPort {
  return {
    link: async (parent, code) => {
      const r = await linkParent(getDb(), parent, code);
      // xavfsizlik: o'quvchi kim ulanganini biladi va kerak bo'lsa profilda uzadi
      if (r.status === "linked") {
        const lang = await userLang(r.studentTelegramId);
        const who = [parent.first_name, parent.last_name].filter(Boolean).join(" ") || tr(lang, "Kimdir");
        await sendSafe(r.studentTelegramId, tr(lang, "👨‍👩‍👦 {who} haftalik hisobotingizga ulandi.\nBu siz bo'lmasangiz yoki xato bo'lsa: ilovada Profil → «Ota-ona hisoboti» → uzish.", { who }));
      }
      return r;
    },
    reports: (parentId) => parentReports(getDb(), parentId),
    unlink: async (parentId) => {
      const students = await unlinkParent(getDb(), parentId);
      for (const tg of students) await sendSafe(tg, tr(await userLang(tg), "Ota-onangiz haftalik hisobotni to'xtatdi."));
      return students.length;
    },
  };
}

/** Serverless muhitda bitta bot nusxasi; getMe faqat birinchi update'da bir marta chaqiriladi. */
export function getBot() {
  if (cached) return cached;
  const token = botToken();
  const appUrl = appUrlFromEnv();
  if (!token) throw new Error("TELEGRAM_BOT_TOKEN o'rnatilmagan");
  if (!appUrl) throw new Error("APP_URL o'rnatilmagan");
  cached = createBot({ token, webAppUrl: `${appUrl}/exam`, access: dbAccess(), reports: dbReports(), parents: dbParents(), langOf: (u) => userLangOrNull(u.id),
    sources: { set: async (u, src) => { const x = await upsertUser(getDb(), u); await setSource(getDb(), x.id, src); } },
    chats: { seen: async (u) => seenChat(getDb(), u), blocked: async (id, b) => setChatBlocked(getDb(), id, b) },
    media: { save: async (tg, m) => saveAdminMedia(getDb(), tg, m) } });
  return cached;
}
