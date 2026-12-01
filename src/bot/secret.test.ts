import { describe, expect, it } from "vitest";
import { GrammyError, HttpError } from "grammy";
import { botToken, webhookSecret } from "./secret";
import { describeTelegramError } from "./errors";

describe("webhookSecret", () => {
  it("TELEGRAM_WEBHOOK_SECRET berilsa o'shani qaytaradi", () => {
    expect(webhookSecret({ TELEGRAM_WEBHOOK_SECRET: "abc_123", TELEGRAM_BOT_TOKEN: "1:T" })).toBe("abc_123");
  });

  it("aks holda tokendan barqaror, Telegram qabul qiladigan kalit hosil qiladi", () => {
    const a = webhookSecret({ TELEGRAM_BOT_TOKEN: "1:T" });
    expect(a).toMatch(/^[0-9a-f]{64}$/);
    expect(webhookSecret({ TELEGRAM_BOT_TOKEN: "1:T" })).toBe(a);
    expect(webhookSecret({ TELEGRAM_BOT_TOKEN: "2:T" })).not.toBe(a);
    expect(a).not.toContain("1:T");
  });

  it("token ham, kalit ham bo'lmasa null", () => {
    expect(webhookSecret({})).toBeNull();
  });
});

describe("botToken", () => {
  it("nusxalashda qolgan bo'sh joy, qo'shtirnoq va prefiksni tozalaydi", () => {
    expect(botToken({ TELEGRAM_BOT_TOKEN: " 123:ABC \n" })).toBe("123:ABC");
    expect(botToken({ TELEGRAM_BOT_TOKEN: '"123:ABC"' })).toBe("123:ABC");
    expect(botToken({ TELEGRAM_BOT_TOKEN: "TELEGRAM_BOT_TOKEN=123:ABC" })).toBe("123:ABC");
    expect(botToken({ TELEGRAM_BOT_TOKEN: "  " })).toBeNull();
    expect(botToken({})).toBeNull();
  });

  it("tozalangan token bilan webhook kaliti bir xil chiqadi", () => {
    expect(webhookSecret({ TELEGRAM_BOT_TOKEN: " 1:T " })).toBe(webhookSecret({ TELEGRAM_BOT_TOKEN: "1:T" }));
  });
});

describe("describeTelegramError", () => {
  it("401/404 ni noto'g'ri token deb tushuntiradi", () => {
    const e = new GrammyError("x", { ok: false, error_code: 401, description: "Unauthorized" }, "getMe", {});
    expect(describeTelegramError(e)).toMatch(/TELEGRAM_BOT_TOKEN noto'g'ri/);
    const nf = new GrammyError("x", { ok: false, error_code: 404, description: "Not Found" }, "getMe", {});
    expect(describeTelegramError(nf)).toMatch(/TELEGRAM_BOT_TOKEN noto'g'ri/);
  });

  it("boshqa xatolar", () => {
    const e = new GrammyError("x", { ok: false, error_code: 400, description: "Bad Request" }, "sendMessage", {});
    expect(describeTelegramError(e)).toBe("Telegram API xatosi sendMessage: 400 Bad Request");
    expect(describeTelegramError(new HttpError("x", new Error("ETIMEDOUT")))).toMatch(/ulanib bo'lmadi/);
    expect(describeTelegramError(new Error("boshqa"))).toBe("boshqa");
  });
});
