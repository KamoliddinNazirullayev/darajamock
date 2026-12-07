import { describe, expect, it } from "vitest";
import { cleanSourceName, parseSource } from "./source";

describe("trafik manbai", () => {
  it("src_ havolasini o'qiydi, boshqasini emas", () => {
    expect(parseSource("src_Kanal")).toBe("kanal");
    expect(parseSource(" src_maktab-12 ")).toBe("maktab-12");
    expect(parseSource("DRJ-AAAA22")).toBeNull(); // taklif kodi
    expect(parseSource("t_TOKEN")).toBeNull();
    expect(parseSource("src_")).toBeNull();
    expect(parseSource("src_" + "a".repeat(33))).toBeNull();
    expect(parseSource(null)).toBeNull();
  });
  it("admin kiritgan nomni tozalaydi", () => {
    expect(cleanSourceName(" Instagram Reklama ")).toBe("instagram_reklama");
    expect(cleanSourceName("Maktab №12")).toBe("maktab_12");
    expect(cleanSourceName("—")).toBeNull();
    expect(cleanSourceName("_x")).toBeNull();
  });
});
