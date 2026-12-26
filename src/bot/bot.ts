import { parseSource } from "@/lib/source";
import { Bot, InlineKeyboard, type Context } from "grammy";
import type { BotFullInfo } from "grammy/types";
import { langFromCode, tr, type Lang } from "@/lib/i18n";

/**
 * Telegram bot: Mini App ga kirish eshigi va yopiq pilot uchun taklif kodlari.
 * Imtihon mantig'i botda emas, /exam sahifasida.
 * web_app tugmalari faqat shaxsiy chatda ishlaydi, shuning uchun guruhlardagi xabarlar e'tiborsiz qoldiriladi.
 */

type TgUser = { id: number; username?: string; first_name?: string; last_name?: string; language_code?: string };
type InviteRow = { code: string; maxUses: number; usedCount: number; disabled: boolean; note: string | null };

/** Ruxsat bilan ishlash (bazaga bog'liq qism tashqaridan beriladi). Berilmasa bot hamma uchun ochiq. */
export type AccessPort = {
  has(user: TgUser): Promise<boolean>;
  redeem(user: TgUser, code: string): Promise<"granted" | "already" | "invalid">;
  isAdmin(telegramId: number): boolean;
  createInvite(adminId: number, maxUses: number, note: string | null): Promise<InviteRow>;
  listInvites(): Promise<InviteRow[]>;
  disableInvite(code: string): Promise<boolean>;
  /** /start t_TOKEN — o'qituvchini guruhga biriktirish (ilovadagi "Guruhlar" havolasi) */
  claimTeacher?(user: TgUser, payload: string): Promise<{ status: "ok"; note: string | null } | { status: "invalid" }>;
};

/** Admin va o'qituvchi hisobotlari (matn tayyor holda qaytadi). */
export type ReportsPort = {
  /** argumentsiz — barcha variantlar; "v08" yoki "8" — shu variant batafsil */
  stats(variant?: string): Promise<string>;
  health(): Promise<string>;
  reports(): Promise<string>;
  /** imtihondan keyingi fikrlar (oxirgi N kun, standart 30) */
  feedback(days?: number): Promise<string>;
  resolve(id: number): Promise<boolean>;
  setTeacher(code: string, teacherId: number | null): Promise<boolean>;
  groups(teacherId: number): Promise<string>;
};

/** Ota-ona hisoboti (bazaga bog'liq qism tashqaridan). Ota-onaga kirish (taklif kodi) shart emas. */
export type ParentsPort = {
  link(parent: TgUser & { last_name?: string }, code: string): Promise<{ status: "linked" | "already" | "invalid" | "self" | "full"; studentName?: string }>;
  reports(parentId: number): Promise<string[]>;
  unlink(parentId: number): Promise<number>;
};

export type BotConfig = {
  token: string;
  /** Mini App manzili, masalan https://daraja.example/exam (faqat https) */
  webAppUrl: string;
  access?: AccessPort;
  reports?: ReportsPort;
  parents?: ParentsPort;
  /** Foydalanuvchi tili (ilovada tanlangan). Berilmasa — Telegram language_code. */
  langOf?: (user: TgUser) => Promise<Lang | null>;
  /** Trafik manbai: /start src_NOM (birinchi manba yoziladi) */
  sources?: { set: (user: TgUser, source: string) => Promise<void> };
  /** Botga yozganlar ro'yxati (ommaviy xabar uchun) va bloklash holati */
  chats?: { seen: (user: TgUser) => Promise<void>; blocked: (telegramId: number, blocked: boolean) => Promise<void> };
  /** Admin botga video / dumaloq video yuborsa — ommaviy xabarga biriktirish uchun saqlanadi */
  media?: { save: (adminTg: number, m: { type: "video" | "video_note"; fileId: string; duration?: number; width?: number; height?: number }) => Promise<void> };
  /** Testlar uchun: berilsa, getMe so'rovi yuborilmaydi */
  botInfo?: BotFullInfo;
};

export const TEXTS = {
  start:
    "Assalomu alaykum! DARAJA — tarix fanidan milliy sertifikat mock imtihoni.\n\n" +
    "• 45 ta topshiriq, 90 daqiqa\n" +
    "• Javoblar avtomatik saqlanadi, chiqib ketsangiz davom ettirasiz\n" +
    "• Natija taxminiy (rasmiy Rasch hisobi emas)\n\n" +
    "Boshlash uchun pastdagi tugmani bosing.\n\n" +
    "📢 Yangiliklar: @darajamock",
  help:
    "Imtihonni ochish uchun pastdagi «Imtihonni ochish» tugmasini yoki chat pastidagi menyu tugmasini bosing.\n" +
    "Vaqt serverda hisoblanadi: ilovani yopsangiz ham taymer to'xtamaydi.\n\n" +
    "📢 Yangiliklar: @darajamock\n" +
    "💬 Yordam va savollar: @darajamock_support",
  fallback: "Imtihonni ochish uchun pastdagi tugmani bosing.",
  button: "Imtihonni ochish",
  closed:
    "DARAJA hozir yopiq pilot rejimida.\n\n" +
    "Kirish uchun sizga berilgan taklif havolasini oching yoki taklif kodini shu yerga yuboring (masalan: DRJ-7K3Q9X).",
  granted: "✅ Taklif kodi qabul qilindi, sizga kirish ochildi.",
  /** {name} — o'quvchi ismi */
  parentLinked:
    "✅ Siz {name} hisobotiga ulandingiz.\n\nHar yakshanba ertalab haftalik hisobot keladi: mock imtihon natijalari, kunlik test faolligi, kuchli va zaif mavzular.\n\n/farzand — hozirgi hisobot\n/stop — hisobotni to'xtatish",
  parentInvalid: "Bu havola eskirgan yoki noto'g'ri. Farzandingizdan ilovadagi Profil → «Ota-ona hisoboti» orqali yangi havola so'rang.",
  /** {group} — guruh nomi */
  teacherLinked:
    "✅ Siz «{group}» guruhiga o'qituvchi sifatida biriktirildingiz.\n\nIlovada Profil → «O'qituvchi paneli» bo'limida o'quvchilaringiz natijalari, zaif mavzulari va uyga vazifalar bor.",
  teacherInvalid: "Bu o'qituvchi havolasi eskirgan yoki allaqachon ishlatilgan. Administratordan yangi havola so'rang.",
  invalid: "Bu taklif kodi topilmadi, o'chirilgan yoki joylar tugagan. Kodni tekshirib, qayta yuboring.",
} as const;

/** Oddiy xabar taklif kodiga o'xshaydimi (oddiy so'zlarni kod deb hisoblamaslik uchun raqam yoki "-" shart). */
const looksLikeCode = (s: string) => /^(?=.*[0-9-])[A-Za-z0-9-]{4,32}$/.test(s.trim());

export function createBot({ token, webAppUrl, access, reports, parents, langOf, sources, chats, media, botInfo }: BotConfig) {
  if (!/^https:\/\//.test(webAppUrl)) throw new Error("Mini App manzili https:// bilan boshlanishi kerak");

  const bot = new Bot(token, botInfo ? { botInfo } : undefined);
  const has = (u: TgUser) => (access ? access.has(u) : Promise.resolve(true));
  /** Foydalanuvchi tilidagi matn funksiyasi (admin buyruqlari o'zbekcha qoladi). */
  async function say(u: TgUser) {
    const lang = (langOf ? await langOf(u).catch(() => null) : null) ?? langFromCode(u.language_code);
    const L = (s: string, v?: Record<string, string | number>) => tr(lang, s, v);
    const site = new URL(webAppUrl).origin, q = lang === "ru" ? "?lang=ru" : "";
    const keyboard = () => new InlineKeyboard().webApp(L(TEXTS.button), webAppUrl);
    return {
      L, keyboard,
      /** /start: ilova tugmasi ostida rekvizitlar sahifasi (u yerdan oferta va siyosatga ham o'tiladi) */
      startKeyboard: () => keyboard().row().url(`📄 ${L("Hujjatlar va rekvizitlar")}`, `${site}/company${q}`),
      /** /help: uchta hujjat alohida */
      helpKeyboard: () => keyboard().row().url(L("Ommaviy oferta"), `${site}/offer${q}`).url(L("Rekvizitlar"), `${site}/company${q}`).row().url(L("Maxfiylik siyosati"), `${site}/privacy${q}`),
    };
  }

  /** Kodni ishlatib, natijaga qarab javob beradi. */
  async function redeemAndReply(ctx: Context & { from: TgUser }, code: string) {
    const result = access ? await access.redeem(ctx.from, code) : "already";
    const { L, keyboard } = await say(ctx.from);
    if (result === "invalid") {
      return (await has(ctx.from))
        ? ctx.reply(`${L(TEXTS.invalid)}\n\n${L("Sizda kirish allaqachon bor.")}`, { reply_markup: keyboard() })
        : ctx.reply(L(TEXTS.invalid));
    }
    const text = result === "granted" ? `${L(TEXTS.granted)}\n\n${L(TEXTS.start)}` : L(TEXTS.start);
    return ctx.reply(text, { reply_markup: keyboard() });
  }

  // Webhook rejimida bot.catch ishlamaydi: xato tashqariga chiqsa route 500 qaytaradi va Telegram
  // o'sha update'ni qayta-qayta yuboradi. errorBoundary xatoni shu yerda yozib, 200 qaytarishga imkon beradi.
  if (chats) {
    // har bir shaxsiy xabar: chatni eslab qolamiz (ilovani ochmagan bo'lsa ham — ommaviy xabar yetib borishi uchun)
    bot.use(async (ctx, next) => {
      // xato javobni to'xtatmasin (baza ishlamasa ham bot javob beradi)
      if (ctx.chat?.type === "private" && ctx.from && ctx.message) {
        try { await chats.seen(ctx.from); } catch (e) { console.error("BOT CHAT:", e); }
      }
      await next();
    });
    // botni bloklash / qayta ochish
    bot.on("my_chat_member", async (ctx) => {
      if (ctx.chat.type !== "private") return;
      const status = ctx.myChatMember.new_chat_member.status;
      try { await chats.blocked(ctx.from.id, status === "kicked"); } catch (e) { console.error("BOT CHAT:", e); }
    });
  }

  const pm = bot.errorBoundary((err) => console.error("Bot xatosi:", err.error)).chatType("private");

  pm.command("start", async (ctx) => {
    let payload = ctx.match.trim(); // t.me/<bot>?start=KOD
    // reklama/tarqatish havolasi: manbani yozib, oddiy /start kabi javob
    const src = parseSource(payload);
    if (src) {
      await sources?.set(ctx.from, src).catch((e) => console.error("MANBA:", e));
      payload = "";
    }
    if (parents && /^p_/i.test(payload)) {
      // ota-ona odatda ilovada ro'yxatdan o'tmagan: tili Telegram'dan
      const L = (s: string, v?: Record<string, string | number>) => tr(langFromCode(ctx.from.language_code), s, v);
      const r = await parents.link(ctx.from, payload);
      if (r.status === "linked" || r.status === "already")
        return ctx.reply(r.status === "linked" ? L(TEXTS.parentLinked, { name: r.studentName! }) : L("Siz allaqachon {name} hisobotiga ulangansiz.\n\n/farzand — hozirgi hisobot, /stop — to'xtatish.", { name: r.studentName! }));
      return ctx.reply(r.status === "self" ? L("Bu havola ota-onangiz uchun — uni ularga yuboring.") : r.status === "full" ? L("Bu o'quvchiga ulanish limiti tugagan.") : L(TEXTS.parentInvalid));
    }
    if (access?.claimTeacher && /^t_/.test(payload)) {
      const r = await access.claimTeacher(ctx.from, payload);
      const { L, keyboard } = await say(ctx.from);
      if (r.status === "invalid") return ctx.reply(L(TEXTS.teacherInvalid));
      return ctx.reply(L(TEXTS.teacherLinked, { group: r.note ?? "—" }), { reply_markup: keyboard() });
    }
    if (payload) return redeemAndReply(ctx, payload);
    const { L, startKeyboard } = await say(ctx.from);
    if (await has(ctx.from)) return ctx.reply(L(TEXTS.start), { reply_markup: startKeyboard() });
    return ctx.reply(L(TEXTS.closed));
  });

  pm.command("help", async (ctx) => {
    const { L, helpKeyboard } = await say(ctx.from);
    return (await has(ctx.from)) ? ctx.reply(L(TEXTS.help), { reply_markup: helpKeyboard() }) : ctx.reply(L(TEXTS.closed));
  });

  if (parents) {
    pm.command("farzand", async (ctx) => {
      const texts = await parents.reports(ctx.from.id);
      if (!texts.length) return ctx.reply(tr(langFromCode(ctx.from.language_code), "Siz hech bir o'quvchi hisobotiga ulanmagansiz. Farzandingizdan havola so'rang."));
      for (const t of texts) await ctx.reply(t);
    });
    pm.command("stop", async (ctx) => {
      const n = await parents.unlink(ctx.from.id);
      const L = (s: string) => tr(langFromCode(ctx.from.language_code), s);
      return ctx.reply(n ? L("Hisobot to'xtatildi. Qayta ulanish uchun farzandingizdan yangi havola so'rang.") : L("Sizda faol hisobot yo'q."));
    });
  }

  // ADMIN_TELEGRAM_IDS ga qo'shish uchun o'z ID'ingizni bilish
  pm.command("id", async (ctx) => ctx.reply((await say(ctx.from)).L("Sizning Telegram ID: {id}", { id: ctx.from.id })));

  // O'qituvchi: o'ziga biriktirilgan guruh(lar) natijalari
  if (reports) pm.command("guruh", async (ctx) => ctx.reply(await reports.groups(ctx.from.id)));

  if (access) {
    const admin = pm.filter((ctx) => access.isAdmin(ctx.from.id));

    // /invite [joylar soni] [izoh]  →  /invite 30 11-A sinf
    admin.command("invite", async (ctx) => {
      const [first, ...rest] = ctx.match.trim().split(/\s+/).filter(Boolean);
      const maxUses = first && /^\d+$/.test(first) ? Number(first) : 1;
      const note = (first && !/^\d+$/.test(first) ? [first, ...rest] : rest).join(" ") || null;
      if (maxUses < 1 || maxUses > 1000) return ctx.reply("Joylar soni 1 dan 1000 gacha bo'lishi kerak.");
      const inv = await access.createInvite(ctx.from.id, maxUses, note);
      const link = `https://t.me/${ctx.me.username}?start=${inv.code}`;
      return ctx.reply(
        `Yangi taklif kodi: ${inv.code}\nJoylar: ${inv.maxUses}${inv.note ? `\nIzoh: ${inv.note}` : ""}\n\nHavola (shuni yuboring):\n${link}`,
        { link_preview_options: { is_disabled: true } },
      );
    });

    admin.command("invites", async (ctx) => {
      const rows = await access.listInvites();
      if (!rows.length) return ctx.reply("Hali taklif kodlari yo'q. Yaratish: /invite 30 izoh");
      const lines = rows.map((r) => `${r.disabled ? "⛔" : "•"} ${r.code} — ${r.usedCount}/${r.maxUses}${r.note ? ` — ${r.note}` : ""}`);
      return ctx.reply(`Oxirgi taklif kodlari:\n${lines.join("\n")}`);
    });

    admin.command("admin", (ctx) =>
      ctx.reply(
        "Admin buyruqlari:\n(savollarni tahrirlash: ilovada Profil → Kontent paneli)\n" +
          "/invite 30 11-A — taklif havolasi (30 joy)\n/invites — kodlar ro'yxati\n/disable KOD — kodni o'chirish\n" +
          (reports
            ? "/health — server holati (baza, cron, webhook, xatolar)\n/stats — barcha variantlar · /stats v08 — batafsil, eng qiyin savollar\n/reports — xato xabarlari\n/feedback — imtihon fikrlari (30 kun) · /feedback 7\n/resolve ID — xabarni hal qilindi deb belgilash\n" +
              "/teacher KOD TELEGRAM_ID — guruhga o'qituvchi biriktirish (o'qituvchi /guruh bilan natijalarni ko'radi)\n/teacher KOD - — biriktirishni olib tashlash"
            : ""),
      ),
    );

    if (reports) {
      admin.command("health", async (ctx) => ctx.reply(await reports.health()));
      admin.command("stats", async (ctx) => ctx.reply(await reports.stats(ctx.match.trim() || undefined)));
      admin.command("reports", async (ctx) => ctx.reply(await reports.reports()));
      admin.command("feedback", async (ctx) => {
        const n = Number(ctx.match.trim());
        return ctx.reply(await reports.feedback(Number.isInteger(n) && n > 0 && n <= 365 ? n : undefined));
      });
      admin.command("resolve", async (ctx) => {
        const id = Number(ctx.match.trim());
        if (!Number.isInteger(id) || id <= 0) return ctx.reply("Foydalanish: /resolve 12");
        return ctx.reply((await reports.resolve(id)) ? `#${id} hal qilindi deb belgilandi.` : "Bunday xabar topilmadi.");
      });
      admin.command("teacher", async (ctx) => {
        const [code, who] = ctx.match.trim().split(/\s+/);
        const teacherId = who === "-" ? null : Number(who);
        if (!code || (teacherId !== null && (!Number.isSafeInteger(teacherId) || teacherId <= 0))) {
          return ctx.reply("Foydalanish: /teacher KOD TELEGRAM_ID\nO'qituvchi o'z ID'sini botga /id yozib biladi.");
        }
        const ok = await reports.setTeacher(code, teacherId);
        if (!ok) return ctx.reply("Bunday kod topilmadi.");
        return ctx.reply(teacherId ? `${code.toUpperCase()} guruhiga o'qituvchi (${teacherId}) biriktirildi. U /guruh buyrug'i bilan natijalarni ko'radi.` : `${code.toUpperCase()} dan o'qituvchi olib tashlandi.`);
      });
    }

    admin.command("disable", async (ctx) => {
      const code = ctx.match.trim();
      if (!code) return ctx.reply("Foydalanish: /disable KOD");
      return ctx.reply((await access.disableInvite(code)) ? `${code.toUpperCase()} o'chirildi.` : "Bunday kod topilmadi.");
    });
  }

  // Admin: video yoki dumaloq video → "Xabar yuborish" qoralamasiga biriktirish uchun
  if (access && media) {
    const adm = pm.filter((ctx) => access.isAdmin(ctx.from.id));
    const howTo = "Ilovada: Boshqaruv paneli → Xabar yuborish → qoralamada \"Botdagi videoni biriktirish\".";
    adm.on("message:video", async (ctx) => {
      const v = ctx.message.video;
      await media.save(ctx.from.id, { type: "video", fileId: v.file_id, duration: v.duration, width: v.width, height: v.height });
      return ctx.reply(`🎬 Video saqlandi. ${howTo}`);
    });
    adm.on("message:video_note", async (ctx) => {
      const v = ctx.message.video_note;
      await media.save(ctx.from.id, { type: "video_note", fileId: v.file_id, duration: v.duration, width: v.length, height: v.length });
      return ctx.reply(`⭕ Dumaloq video saqlandi. ${howTo}`);
    });
    adm.on("message:document", async (ctx, next) => {
      if (!ctx.message.document.mime_type?.startsWith("video/")) return next();
      return ctx.reply("Videoni fayl sifatida emas, oddiy video qilib yuboring (\"Fayl\" emas, galereyadan).");
    });
  }

  pm.on("message", async (ctx) => {
    // Kod kirish bor bo'lsa ham ishlatiladi (ochiq rejimda guruhga qo'shilish uchun)
    const text = ctx.message.text ?? "";
    if (looksLikeCode(text)) return redeemAndReply(ctx, text.trim());
    const { L, keyboard } = await say(ctx.from);
    if (await has(ctx.from)) return ctx.reply(L(TEXTS.fallback), { reply_markup: keyboard() });
    return ctx.reply(L(TEXTS.closed));
  });

  return bot;
}

/** APP_URL (yoki Vercel'da VERCEL_PROJECT_PRODUCTION_URL) dan ilova manzilini oladi, oxiridagi / siz. */
export function appUrlFromEnv(env: Record<string, string | undefined> = process.env): string | null {
  const raw = env.APP_URL || (env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${env.VERCEL_PROJECT_PRODUCTION_URL}` : "");
  return raw ? raw.replace(/\/+$/, "") : null;
}
