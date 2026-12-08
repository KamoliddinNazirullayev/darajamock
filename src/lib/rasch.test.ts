import { describe, expect, it } from "vitest";
import { competitionRanks, fitRasch, thetaFor, tScores } from "./rasch";

/** takrorlanadigan tasodifiy sonlar (mulberry32) */
function rng(seed: number) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const normal = (r: () => number) => Math.sqrt(-2 * Math.log(r() || 1e-12)) * Math.cos(2 * Math.PI * r());
const corr = (a: number[], b: number[]) => {
  const ma = a.reduce((s, x) => s + x, 0) / a.length, mb = b.reduce((s, x) => s + x, 0) / b.length;
  let num = 0, da = 0, db = 0;
  a.forEach((x, i) => { num += (x - ma) * (b[i] - mb); da += (x - ma) ** 2; db += (b[i] - mb) ** 2; });
  return num / Math.sqrt(da * db);
};

describe("Rasch (JML)", () => {
  it("simulyatsiya qilingan javoblardan qobiliyat va qiyinlikni tiklaydi", () => {
    const r = rng(42);
    const trueT = Array.from({ length: 200 }, () => normal(r));
    const trueB = Array.from({ length: 55 }, () => normal(r) * 1.2);
    const X = trueT.map((t) => trueB.map((b) => (r() < 1 / (1 + Math.exp(-(t - b))) ? 1 : 0)));
    const fit = fitRasch(X)!;
    expect(fit.converged).toBe(true);
    const bs = fit.b.map((x, i) => [x, trueB[i]] as const).filter(([x]) => x !== null) as Array<[number, number]>;
    expect(corr(bs.map((x) => x[0]), bs.map((x) => x[1]))).toBeGreaterThan(0.95);
    expect(corr(fit.theta, trueT)).toBeGreaterThan(0.9);
    // qiyinliklar o'rtachasi 0 atrofida
    expect(Math.abs(bs.reduce((s, x) => s + x[0], 0) / bs.length)).toBeLessThan(0.01);
  });

  it("ko'proq to'g'ri javob — yuqoriroq θ; chekka ballar chekli", () => {
    const X = [
      [1, 1, 1, 1, 1], // hammasi to'g'ri
      [1, 1, 1, 0, 0],
      [1, 1, 0, 1, 0],
      [1, 0, 0, 0, 0],
      [0, 0, 0, 0, 0], // hech narsa
      [1, 1, 1, 1, 0],
    ];
    const fit = fitRasch(X)!;
    expect(fit.theta.every(Number.isFinite)).toBe(true);
    expect(fit.theta[0]).toBeGreaterThan(fit.theta[5]);
    expect(fit.theta[5]).toBeGreaterThan(fit.theta[1]);
    expect(Math.abs(fit.theta[1] - fit.theta[2])).toBeLessThan(1e-6); // bir xil ball — bir xil θ
    expect(fit.theta[3]).toBeGreaterThan(fit.theta[4]);
    // θ umumiy ballga monoton bog'liq
    const raw = X.map((r) => r.reduce((a, v) => a + v, 0));
    for (let i = 0; i < X.length; i++) for (let j = 0; j < X.length; j++) if (raw[i] > raw[j]) expect(fit.theta[i]).toBeGreaterThan(fit.theta[j]);
  });

  it("hamma yechgan / hech kim yechmagan savolning qiyinligi yo'q; ma'lumot yetmasa null", () => {
    const fit = fitRasch([[1, 1, 0, 0], [1, 0, 1, 0], [1, 1, 1, 0]])!;
    expect(fit.b[0]).toBeNull();
    expect(fit.b[3]).toBeNull();
    expect(fit.items).toBe(2);
    expect(fitRasch([[1, 0, 1]])).toBeNull();
    expect(fitRasch([[1, 1], [0, 0]])).toBeNull();
    expect(fitRasch([])).toBeNull();
  });

  it("thetaFor: ball oshsa θ oshadi", () => {
    const b = [-1, 0, 1, 2];
    const t = [0, 1, 2, 3, 4].map((x) => thetaFor(x, b));
    for (let i = 1; i < t.length; i++) expect(t[i]).toBeGreaterThan(t[i - 1]);
  });

  it("T-ball va o'rinlar", () => {
    const { scores, mean, sd } = tScores([-1, 0, 1]);
    expect(mean).toBe(0);
    expect(sd).toBe(1);
    expect(scores).toEqual([40, 50, 60]);
    expect(tScores([2]).scores).toEqual([50]);
    expect(competitionRanks([[60, 30], [70, 40], [60, 30], [60, 20]])).toEqual([2, 1, 2, 4]);
  });
});
