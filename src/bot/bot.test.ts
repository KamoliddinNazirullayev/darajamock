import { beforeEach, describe, expect, it, vi } from "vitest";
import { appUrlFromEnv, createBot, TEXTS, type AccessPort, type ReportsPort } from "./bot";
import { messageUpdate } from "./test-utils";
import { tr } from "@/lib/i18n";

const BOT_INFO = {
  id: 42, is_bot: true as const, first_name: "Daraja", username: "daraja_bot",
  can_join_groups: false, can_read_all_group_messages: false, supports_inline_queries: false,
  can_connect_to_business: false, has_main_web_app: false,
};
const URL = "https://daraja.example/exam";

type Call = { method: string; payload: any };

/** Telegram API'ga hech narsa yubormasdan chaqiruvlarni yozib oladi. */
function setup() {
  const bot = createBot({ token: "123:TEST", webAppUrl: URL, botInfo: BOT_INFO as never });
  const calls: Call[] = [];
  bot.api.config.use(async (_prev, method, payload) => {
    calls.push({ method, payload });
    return { ok: true, result: { message_id: 1, date: 0, chat: { id: 1, type: "private" } } } as never;
  });
  return { bot, calls };
}

const webAppUrlOf = (c: Call) => c.payload.reply_markup.inline_keyboard[0][0].web_app.url;

describe("bot", () => {
  let ctx: ReturnType<typeof setup>;
  beforeEach(() => { ctx = setup(); });

  it("/start src_NOM manbani yozadi va oddiy /start kabi javob beradi (kod deb hisoblamaydi)", async () => {
    const seen: Array<[number, string]> = [];
    const bot = createBot({ token: "123:TEST", webAppUrl: URL, botInfo: BOT_INFO as never, sources: { set: async (u, s) => { seen.push([u.id, s]); } } });
    const calls: Call[] = [];
    bot.api.config.use(async (_prev, method, payload) => { calls.push({ method, payload }); return { ok: true, result: { message_id: 1, date: 0, chat: { id: 1, type: "private" } } } as never; });
    await bot.handleUpdate(messageUpdate("/start src_Kanal"));
    expect(seen).toEqual([[expect.any(Number), "kanal"]]);
    expect(calls[0].payload.text).toBe(TEXTS.start);
    expect(webAppUrlOf(calls[0])).toBe(URL);
  });

  it("shaxsiy xabarda chat eslab qolinadi, botni bloklash belgilanadi (guruhda emas)", async () => {
    const seen: number[] = [], blocked: Array<[number, boolean]> = [];
    const bot = createBot({ token: "123:TEST", webAppUrl: URL, botInfo: BOT_INFO as never,
      chats: { seen: async (u) => { seen.push(u.id); }, blocked: async (id, b) => { blocked.push([id, b]); } } });
    bot.api.config.use(async () => ({ ok: true, result: { message_id: 1, date: 0, chat: { id: 1, type: "private" } } }) as never);
    await bot.handleUpdate(messageUpdate("/start"));
    await bot.handleUpdate(messageUpdate("salom", "group"));
    expect(seen).toEqual([7]);
    const member = (status: string) => ({
      update_id: 999, my_chat_member: { chat: { id: 7, type: "private", first_name: "Ali" }, from: { id: 7, is_bot: false, first_name: "Ali" }, date: 0,
        old_chat_member: { status: "member", user: { id: 1, is_bot: true, first_name: "B" } }, new_chat_member: { status, user: { id: 1, is_bot: true, first_name: "B" }, ...(status === "kicked" ? { until_date: 0 } : {}) } },
    });
    await bot.handleUpdate(member("kicked") as never);
    await bot.handleUpdate(member("member") as never);
    expect(blocked).toEqual([[7, true], [7, false]]);
  });

  it("/start salomlashadi va Mini App tugmasini beradi", async () => {
    await ctx.bot.handleUpdate(messageUpdate("/start"));
    expect(ctx.calls).toHaveLength(1);
    expect(ctx.calls[0].method).toBe("sendMessage");
    expect(ctx.calls[0].payload.text).toBe(TEXTS.start);
    expect(ctx.calls[0].payload.text).toContain("taxminiy");
    expect(webAppUrlOf(ctx.calls[0])).toBe(URL);
  });

  it("rus tilidagi Telegram foydalanuvchiga ruscha javob, ilovada tanlangan til ustun", async () => {
    const u = messageUpdate("/start") as any;
    u.message.from.language_code = "ru";
    await ctx.bot.handleUpdate(u);
    expect(ctx.calls[0].payload.text).toBe(tr("ru", TEXTS.start));
    expect(ctx.calls[0].payload.reply_markup.inline_keyboard[1][0]).toEqual({ text: "📄 Документы и реквизиты", url: "https://daraja.example/company?lang=ru" });
    expect(ctx.calls[0].payload.text).toContain("Здравствуйте");
    expect(ctx.calls[0].payload.reply_markup.inline_keyboard[0][0].text).toBe("Открыть экзамен");

    const bot = createBot({ token: "123:TEST", webAppUrl: URL, botInfo: BOT_INFO as never, langOf: async () => "uz" });
    const calls: Call[] = [];
    bot.api.config.use(async (_prev, method, payload) => { calls.push({ method, payload }); return { ok: true, result: { message_id: 1, date: 0, chat: { id: 1, type: "private" } } } as never; });
    const u2 = messageUpdate("/help") as any;
    u2.message.from.language_code = "ru";
    await bot.handleUpdate(u2);
    expect(calls[0].payload.text).toBe(TEXTS.help);
    const urls = calls[0].payload.reply_markup.inline_keyboard.flat().map((b: { url?: string }) => b.url).filter(Boolean);
    expect(urls).toEqual(["https://daraja.example/offer", "https://daraja.example/company", "https://daraja.example/privacy"]);
  });

  it("/help va oddiy xabar ham tugma bilan javob oladi", async () => {
    await ctx.bot.handleUpdate(messageUpdate("/help"));
    await ctx.bot.handleUpdate(messageUpdate("salom"));
    expect(ctx.calls.map((c) => c.payload.text)).toEqual([TEXTS.help, TEXTS.fallback]);
    expect(ctx.calls.every((c) => webAppUrlOf(c) === URL)).toBe(true);
  });

  it("guruhdagi xabarlarga javob bermaydi (web_app tugmasi u yerda ishlamaydi)", async () => {
    await ctx.bot.handleUpdate(messageUpdate("/start", "group"));
    expect(ctx.calls).toHaveLength(0);
  });

  it("https bo'lmagan manzilni rad etadi", () => {
    expect(() => createBot({ token: "1:T", webAppUrl: "http://x/exam", botInfo: BOT_INFO as never })).toThrow(/https/);
  });

  it("API xatosi update ishlovini yiqitmaydi", async () => {
    const bot = createBot({ token: "1:T", webAppUrl: URL, botInfo: BOT_INFO as never });
    bot.api.config.use(async () => { throw new Error("tarmoq"); });
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    await expect(bot.handleUpdate(messageUpdate("/start"))).resolves.toBeUndefined();
    expect(spy).toHaveBeenCalled();
    spy.mockRestore();
  });
});

describe("appUrlFromEnv", () => {
  it("APP_URL ni oladi va oxiridagi / ni olib tashlaydi", () => {
    expect(appUrlFromEnv({ APP_URL: "https://a.example/" })).toBe("https://a.example");
  });
  it("Vercel production domeniga qaytadi", () => {
    expect(appUrlFromEnv({ VERCEL_PROJECT_PRODUCTION_URL: "daraja.vercel.app" })).toBe("https://daraja.vercel.app");
  });
  it("hech biri bo'lmasa null", () => {
    expect(appUrlFromEnv({})).toBeNull();
  });
});

describe("bot: yopiq pilot (taklif kodlari)", () => {
  const ADMIN = 900;
  function setupWithAccess() {
    const granted = new Set<number>();
    const codes = new Map<string, number>([["DRJ-AAAA22", 1]]); // kod -> qolgan joy
    const created: Array<{ adminId: number; maxUses: number; note: string | null }> = [];
    const access: AccessPort = {
      has: async (u) => granted.has(u.id) || u.id === ADMIN,
      redeem: async (u, code) => {
        if (granted.has(u.id)) return "already";
        const left = codes.get(code.toUpperCase());
        if (!left) return "invalid";
        codes.set(code.toUpperCase(), left - 1);
        granted.add(u.id);
        return "granted";
      },
      isAdmin: (id) => id === ADMIN,
      createInvite: async (adminId, maxUses, note) => {
        created.push({ adminId, maxUses, note });
        return { code: "DRJ-NEW222", maxUses, usedCount: 0, disabled: false, note };
      },
      listInvites: async () => [
        { code: "DRJ-AAAA22", maxUses: 30, usedCount: 4, disabled: false, note: "11-A" },
        { code: "DRJ-OFF222", maxUses: 5, usedCount: 5, disabled: true, note: null },
      ],
      disableInvite: async (code) => code.toUpperCase() === "DRJ-AAAA22",
      claimTeacher: async (u, payload) => {
        if (payload !== "t_GOODTOKEN1") return { status: "invalid" };
        granted.add(u.id);
        return { status: "ok", note: "11-A" };
      },
    };
    const media: Array<{ adminTg: number; m: { type: string; fileId: string } }> = [];
    const bot = createBot({ token: "123:TEST", webAppUrl: URL, access, botInfo: BOT_INFO as never,
      media: { save: async (adminTg, m) => { media.push({ adminTg, m }); } } });
    const calls: Call[] = [];
    bot.api.config.use(async (_prev, method, payload) => {
      calls.push({ method, payload });
      return { ok: true, result: { message_id: 1, date: 0, chat: { id: 1, type: "private" } } } as never;
    });
    const send = (text: string, fromId = 7) => {
      const u = messageUpdate(text) as any;
      u.message.from.id = fromId;
      u.message.chat.id = fromId;
      return bot.handleUpdate(u);
    };
    const sendMedia = (extra: Record<string, unknown>, fromId = ADMIN) => {
      const u = messageUpdate("") as any;
      delete u.message.text;
      Object.assign(u.message, extra);
      u.message.from.id = fromId;
      u.message.chat.id = fromId;
      return bot.handleUpdate(u);
    };
    return { bot, calls, send, sendMedia, media, created, granted };
  }

  const hasButton = (c: Call) => !!c.payload.reply_markup?.inline_keyboard;

  it("admin yuborgan video va dumaloq video ommaviy xabar uchun saqlanadi; boshqalarniki — yo'q", async () => {
    const t = setupWithAccess();
    await t.sendMedia({ video: { file_id: "VID1", file_unique_id: "u1", duration: 12, width: 720, height: 1280 } });
    await t.sendMedia({ video_note: { file_id: "NOTE1", file_unique_id: "u2", duration: 30, length: 384 } });
    expect(t.media).toEqual([
      { adminTg: ADMIN, m: { type: "video", fileId: "VID1", duration: 12, width: 720, height: 1280 } },
      { adminTg: ADMIN, m: { type: "video_note", fileId: "NOTE1", duration: 30, width: 384, height: 384 } },
    ]);
    expect(t.calls[0].payload.text).toContain("Video saqlandi");
    expect(t.calls[1].payload.text).toContain("Dumaloq video saqlandi");
    await t.sendMedia({ video: { file_id: "VID2", file_unique_id: "u3", duration: 5, width: 1, height: 1 } }, 7);
    expect(t.media).toHaveLength(2);
  });

  it("kodsiz /start yopiq xabarini beradi, tugmasiz", async () => {
    const t = setupWithAccess();
    await t.send("/start");
    expect(t.calls[0].payload.text).toBe(TEXTS.closed);
    expect(hasButton(t.calls[0])).toBe(false);
  });

  it("/start KOD (deep link) kirishni ochadi va tugma beradi", async () => {
    const t = setupWithAccess();
    await t.send("/start DRJ-AAAA22");
    expect(t.calls[0].payload.text).toContain(TEXTS.granted);
    expect(webAppUrlOf(t.calls[0])).toBe(URL);
    await t.send("/start");
    expect(t.calls[1].payload.text).toBe(TEXTS.start);
  });

  it("/start t_TOKEN o'qituvchini guruhga biriktiradi; eskirgan havola rad etiladi", async () => {
    const t = setupWithAccess();
    await t.send("/start t_GOODTOKEN1", 50);
    expect(t.calls[0].payload.text).toContain("«11-A»");
    expect(webAppUrlOf(t.calls[0])).toBe(URL);
    await t.send("/start t_OLDTOKEN22", 51);
    expect(t.calls[1].payload.text).toBe(TEXTS.teacherInvalid);
    expect(hasButton(t.calls[1])).toBe(false);
  });

  it("kodni oddiy xabar sifatida yuborish ham ishlaydi (kichik harf bilan)", async () => {
    const t = setupWithAccess();
    await t.send("drj-aaaa22");
    expect(t.calls[0].payload.text).toContain(TEXTS.granted);
  });

  it("noto'g'ri kod va oddiy so'z", async () => {
    const t = setupWithAccess();
    await t.send("/start DRJ-XXXX99");
    expect(t.calls[0].payload.text).toBe(TEXTS.invalid);
    expect(hasButton(t.calls[0])).toBe(false);
    await t.send("salom"); // kodga o'xshamaydi: redeem chaqirilmaydi
    expect(t.calls[1].payload.text).toBe(TEXTS.closed);
  });

  it("/help kirishsiz yopiq xabari", async () => {
    const t = setupWithAccess();
    await t.send("/help");
    expect(t.calls[0].payload.text).toBe(TEXTS.closed);
  });

  it("/id hammaga ID ni aytadi", async () => {
    const t = setupWithAccess();
    await t.send("/id", 12345);
    expect(t.calls[0].payload.text).toContain("12345");
  });

  it("admin /invite joylar soni va izoh bilan kod yaratadi va deep link beradi", async () => {
    const t = setupWithAccess();
    await t.send("/invite 30 11-A sinf", ADMIN);
    expect(t.created).toEqual([{ adminId: ADMIN, maxUses: 30, note: "11-A sinf" }]);
    expect(t.calls[0].payload.text).toContain("https://t.me/daraja_bot?start=DRJ-NEW222");
    await t.send("/invite", ADMIN);
    expect(t.created[1]).toEqual({ adminId: ADMIN, maxUses: 1, note: null });
    await t.send("/invite guruh", ADMIN);
    expect(t.created[2]).toEqual({ adminId: ADMIN, maxUses: 1, note: "guruh" });
  });

  it("admin /invites va /disable", async () => {
    const t = setupWithAccess();
    await t.send("/invites", ADMIN);
    expect(t.calls[0].payload.text).toContain("DRJ-AAAA22 — 4/30 — 11-A");
    expect(t.calls[0].payload.text).toContain("⛔ DRJ-OFF222");
    await t.send("/disable drj-aaaa22", ADMIN);
    expect(t.calls[1].payload.text).toContain("o'chirildi");
  });

  it("admin bo'lmagan /invite ishlata olmaydi", async () => {
    const t = setupWithAccess();
    await t.send("/invite 100");
    expect(t.created).toHaveLength(0);
    expect(t.calls[0].payload.text).toBe(TEXTS.closed);
  });
});

describe("bot: admin hisobotlari va o'qituvchi", () => {
  const ADMIN = 900;
  function setupReports() {
    const resolved: number[] = [];
    const teachers: Array<[string, number | null]> = [];
    const access: AccessPort = {
      has: async () => true,
      redeem: async () => "already",
      isAdmin: (id) => id === ADMIN,
      createInvite: async () => ({ code: "X", maxUses: 1, usedCount: 0, disabled: false, note: null }),
      listInvites: async () => [],
      disableInvite: async () => false,
    };
    const reports: ReportsPort = {
      stats: async () => "STATS",
      health: async () => "HEALTH",
      reports: async () => "REPORTS",
      feedback: async (d) => `FEEDBACK ${d ?? "-"}`,
      resolve: async (id) => { resolved.push(id); return id === 5; },
      setTeacher: async (code, id) => { teachers.push([code, id]); return code.toUpperCase() === "DRJ-AAAA22"; },
      groups: async (id) => `GROUPS ${id}`,
    };
    const bot = createBot({ token: "123:TEST", webAppUrl: URL, access, reports, botInfo: BOT_INFO as never });
    const calls: Call[] = [];
    bot.api.config.use(async (_prev, method, payload) => {
      calls.push({ method, payload });
      return { ok: true, result: { message_id: 1, date: 0, chat: { id: 1, type: "private" } } } as never;
    });
    const send = (text: string, fromId = ADMIN) => {
      const u = messageUpdate(text) as any;
      u.message.from.id = fromId;
      u.message.chat.id = fromId;
      return bot.handleUpdate(u);
    };
    const last = () => calls.at(-1)?.payload.text as string;
    return { send, last, resolved, teachers, calls };
  }

  it("admin /stats, /reports, /resolve", async () => {
    const t = setupReports();
    await t.send("/stats");
    expect(t.last()).toBe("STATS");
    await t.send("/reports");
    expect(t.last()).toBe("REPORTS");
    await t.send("/feedback");
    expect(t.last()).toBe("FEEDBACK -");
    await t.send("/feedback 7");
    expect(t.last()).toBe("FEEDBACK 7");
    await t.send("/resolve 5");
    expect(t.last()).toContain("hal qilindi");
    await t.send("/resolve 6");
    expect(t.last()).toContain("topilmadi");
    await t.send("/resolve abc");
    expect(t.last()).toContain("Foydalanish");
    expect(t.resolved).toEqual([5, 6]);
  });

  it("admin /teacher kodga o'qituvchi biriktiradi va olib tashlaydi", async () => {
    const t = setupReports();
    await t.send("/teacher drj-aaaa22 12345");
    expect(t.last()).toContain("biriktirildi");
    await t.send("/teacher DRJ-AAAA22 -");
    expect(t.last()).toContain("olib tashlandi");
    await t.send("/teacher DRJ-AAAA22 x");
    expect(t.last()).toContain("Foydalanish");
    expect(t.teachers).toEqual([["drj-aaaa22", 12345], ["DRJ-AAAA22", null]]);
  });

  it("admin bo'lmagan /stats ishlata olmaydi, /guruh esa hammaga (o'z ID'si bilan)", async () => {
    const t = setupReports();
    await t.send("/stats", 7);
    expect(t.last()).not.toBe("STATS");
    await t.send("/guruh", 7);
    expect(t.last()).toBe("GROUPS 7");
  });
});
