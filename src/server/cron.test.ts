import { describe, expect, it } from "vitest";
import { fanOut } from "./cron";

const later = Date.now() + 60_000;

describe("fanOut — cron xabarlari partiyalab", () => {
  it("partiya ichida parallel, hammasini yuboradi", async () => {
    let active = 0, peak = 0;
    const r = await fanOut(Array.from({ length: 45 }, (_, i) => i), async () => {
      active++; peak = Math.max(peak, active);
      await new Promise((res) => setTimeout(res, 5));
      active--;
      return "ok";
    }, { batch: 20, minMs: 0, deadline: later });
    expect(r).toEqual({ ok: 45, skipped: 0 });
    expect(peak).toBe(20);
  });

  it("deadline o'tsa qolganlarini o'tkazib yuboradi", async () => {
    let calls = 0;
    const deadline = Date.now() + 30;
    const r = await fanOut(Array.from({ length: 100 }, (_, i) => i), async () => {
      calls++;
      await new Promise((res) => setTimeout(res, 20));
      return "ok";
    }, { batch: 10, minMs: 0, deadline });
    expect(r.ok).toBe(calls);
    expect(r.skipped).toBe(100 - calls);
    expect(r.skipped).toBeGreaterThan(0);
  });

  it("bot tokeni yo'q (off) — darhol to'xtaydi; xato butun ishni buzmaydi", async () => {
    let calls = 0;
    const off = await fanOut([1, 2, 3, 4, 5], async () => { calls++; return "off"; }, { batch: 2, minMs: 0, deadline: later });
    expect(off.ok).toBe(0);
    expect(calls).toBe(2);
    const mixed = await fanOut([1, 2, 3], async (x) => { if (x === 2) throw new Error("boom"); return "ok"; }, { batch: 3, minMs: 0, deadline: later });
    expect(mixed).toEqual({ ok: 2, skipped: 0 });
  });

  it("partiyalar orasida kamida minMs kutadi (Telegram limiti)", async () => {
    const t0 = Date.now();
    await fanOut([1, 2, 3, 4, 5], async () => "ok", { batch: 2, minMs: 40, deadline: later });
    expect(Date.now() - t0).toBeGreaterThanOrEqual(75); // 3 partiya → 2 ta pauza
  });
});
