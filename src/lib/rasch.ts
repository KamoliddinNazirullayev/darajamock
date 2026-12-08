/**
 * Dixotomik Rasch modeli: P(to'g'ri) = 1 / (1 + e^-(θ − b)).
 * Baholash — JML (joint maximum likelihood, Newton–Raphson), Winsteps uslubida:
 *  - hamma to'g'ri / hamma xato yechgan savollar va to'liq / nol ballli ishtirokchilar kalibrlashdan chiqariladi
 *    (ular uchun chekli baho yo'q), qolganlari bo'yicha qiyinliklar topiladi (o'rtacha 0 ga markazlanadi);
 *  - JML siljishi tuzatiladi: b × (L−1)/L;
 *  - chiqarilgan (chekka) savollarga ham taxminiy qiyinlik beriladi (ball 0.5 ga yaqinlashtirilib),
 *    so'ng har bir ishtirokchining θ si BARCHA savollar bo'yicha baholanadi — shuning uchun θ umumiy to'g'ri
 *    javoblar soniga monoton bog'liq; chekka ballar ham 0.5 ga yaqinlashtiriladi (0 → 0.5, L → L−0.5).
 * Natija TAXMINIY: kichik guruhda (≲30 kishi) qiyinliklar beqaror.
 */

export type RaschFit = {
  /** har bir ishtirokchi uchun θ (logit) */
  theta: number[];
  /** har bir savol qiyinligi (logit); hamma yechgan yoki hech kim yechmagan savol — null */
  b: Array<number | null>;
  /** kalibrlashda qatnashgan ishtirokchilar va savollar soni */
  persons: number;
  items: number;
  iterations: number;
  converged: boolean;
};

const sigmoid = (x: number) => 1 / (1 + Math.exp(-x));
const clampStep = (x: number) => Math.max(-1, Math.min(1, x));

/** Berilgan qiyinliklarda r ballga mos θ (Σ P = r). r chekka bo'lsa 0.5 ga yaqinlashtiriladi. */
export function thetaFor(score: number, b: number[]): number {
  const L = b.length;
  if (!L) return 0;
  const r = Math.min(L - 0.5, Math.max(0.5, score));
  const mean = b.reduce((s, x) => s + x, 0) / L;
  let t = mean + Math.log(r / (L - r));
  for (let k = 0; k < 100; k++) {
    let exp = 0, info = 0;
    for (const bi of b) { const p = sigmoid(t - bi); exp += p; info += p * (1 - p); }
    const step = clampStep((r - exp) / Math.max(info, 1e-9));
    t += step;
    if (Math.abs(step) < 1e-6) break;
  }
  return t;
}

/** X[n][i] ∈ {0,1}: n — ishtirokchi, i — savol. Kalibrlash uchun kamida 2 ishtirokchi va 2 savol kerak, aks holda null. */
export function fitRasch(X: number[][], opts: { maxIter?: number; tol?: number } = {}): RaschFit | null {
  const N = X.length;
  const L = N ? X[0].length : 0;
  const maxIter = opts.maxIter ?? 500, tol = opts.tol ?? 1e-4;

  // chekka savollar va ishtirokchilarni ketma-ket chiqarish (biri chiqsa, boshqasi chekka bo'lib qolishi mumkin)
  let persons = [...Array(N).keys()];
  let items = [...Array(L).keys()];
  for (let changed = true; changed;) {
    changed = false;
    const keepItems = items.filter((i) => {
      let s = 0;
      for (const n of persons) s += X[n][i];
      return s > 0 && s < persons.length;
    });
    const keepPersons = persons.filter((n) => {
      let r = 0;
      for (const i of keepItems) r += X[n][i];
      return r > 0 && r < keepItems.length;
    });
    if (keepItems.length !== items.length || keepPersons.length !== persons.length) changed = true;
    items = keepItems; persons = keepPersons;
    if (persons.length < 2 || items.length < 2) return null;
  }

  const Li = items.length;
  const r = persons.map((n) => items.reduce((s, i) => s + X[n][i], 0));
  const s = items.map((i) => persons.reduce((acc, n) => acc + X[n][i], 0));
  const P = persons.length;
  let b = s.map((si) => Math.log((P - si) / si));
  const center = () => { const m = b.reduce((a, x) => a + x, 0) / Li; b = b.map((x) => x - m); };
  center();
  let t = r.map((rn) => Math.log(rn / (Li - rn)));

  let iterations = 0, converged = false;
  for (; iterations < maxIter; iterations++) {
    let maxChange = 0;
    for (let k = 0; k < P; k++) {
      let exp = 0, info = 0;
      for (let j = 0; j < Li; j++) { const p = sigmoid(t[k] - b[j]); exp += p; info += p * (1 - p); }
      const step = clampStep((r[k] - exp) / Math.max(info, 1e-9));
      t[k] += step;
      maxChange = Math.max(maxChange, Math.abs(step));
    }
    for (let j = 0; j < Li; j++) {
      let exp = 0, info = 0;
      for (let k = 0; k < P; k++) { const p = sigmoid(t[k] - b[j]); exp += p; info += p * (1 - p); }
      const step = clampStep((exp - s[j]) / Math.max(info, 1e-9));
      b[j] += step;
      maxChange = Math.max(maxChange, Math.abs(step));
    }
    center();
    if (maxChange < tol) { converged = true; iterations++; break; }
  }

  // JML siljishini tuzatish
  const corr = (Li - 1) / Li;
  b = b.map((x) => x * corr);

  const full: Array<number | null> = Array(L).fill(null);
  items.forEach((i, j) => { full[i] = b[j]; });
  // chekka savollar: dastlabki θ lar bo'yicha qiyinlik (Σ P = s, s 0.5 ga yaqinlashtirilgan)
  const pre = X.map((row) => thetaFor(items.reduce((acc, i) => acc + row[i], 0), b));
  const all = full.map((x, i) => (x !== null ? x : -thetaFor(X.reduce((acc, row) => acc + row[i], 0), pre.map((t) => -t))));
  const theta = X.map((row) => thetaFor(row.reduce((acc, v) => acc + v, 0), all));
  return { theta, b: full, persons: P, items: Li, iterations, converged };
}

/** T-ball: 50 + 10·Z (Z — guruh ichida standartlashtirilgan θ). */
export function tScores(theta: number[]): { scores: number[]; mean: number; sd: number } {
  const n = theta.length;
  const mean = n ? theta.reduce((a, x) => a + x, 0) / n : 0;
  const sd = n > 1 ? Math.sqrt(theta.reduce((a, x) => a + (x - mean) ** 2, 0) / (n - 1)) : 0;
  return { scores: theta.map((x) => (sd > 1e-9 ? 50 + (10 * (x - mean)) / sd : 50)), mean, sd };
}

/** Musobaqa tartibi: teng ball — bir xil o'rin (1, 2, 2, 4). `keys` kamayish tartibida taqqoslanadi. */
export function competitionRanks(keys: number[][]): number[] {
  const order = keys.map((k, i) => ({ k, i })).sort((x, y) => {
    for (let j = 0; j < x.k.length; j++) if (x.k[j] !== y.k[j]) return y.k[j] - x.k[j];
    return 0;
  });
  const rank: number[] = Array(keys.length);
  order.forEach((o, pos) => {
    const prev = order[pos - 1];
    rank[o.i] = prev && prev.k.every((v, j) => v === o.k[j]) ? rank[prev.i] : pos + 1;
  });
  return rank;
}
