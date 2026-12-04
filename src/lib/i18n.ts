import { RU } from "./i18n-ru";

/**
 * Ilova tillari: o'zbekcha (asosiy, manba matn) va ruscha.
 * Kalit — o'zbekcha matnning o'zi: `T("Bosh sahifa")` → ruschada "Главная". Tarjima topilmasa o'zbekcha qoladi.
 * O'zgaruvchilar: `T("{n} ball", { n: 5 })`. Server ham shu modulni ishlatadi (`tr(lang, …)`) — bot va bot xabarlari.
 */
export type Lang = "uz" | "ru";
export const LANGS: Lang[] = ["uz", "ru"];
export const LANG_LABEL: Record<Lang, string> = { uz: "O'zbekcha", ru: "Русский" };
export const isLang = (v: unknown): v is Lang => v === "uz" || v === "ru";
/** Bazadagi qiymatdan xavfsiz til (noma'lum → uz). */
export const asLang = (v: unknown): Lang => (isLang(v) ? v : "uz");
/** Telegram language_code → til (ruscha va qo'shni tillar — ruscha, qolgani — o'zbekcha). */
export const langFromCode = (code?: string | null): Lang => (code && /^(ru|be|kk|ky|tg|uk)\b/i.test(code) ? "ru" : "uz");

type Vars = Record<string, string | number | null | undefined>;

/** Dinamik server matnlari (masalan, variant nomlari) uchun andozalar. */
const PATTERNS: Array<[RegExp, (m: RegExpMatchArray) => string]> = [
  [/^(\d+)-variant$/, (m) => `Вариант ${m[1]}`],
  [/^(\d+)-topshiriq$/, (m) => `Задание ${m[1]}`],
  // o'qituvchi vazifalari (server `assignmentTitle`)
  [/^(.+)ni to'liq yechish$/, (m) => `Решить ${tr("ru", m[1])} полностью`],
  [/^(.+): (\d+) ta mashq savoli$/, (m) => `${tr("ru", m[1])}: ${m[2]} вопр. практики`],
];

function fill(s: string, vars?: Vars) {
  if (!vars) return s;
  return s.replace(/\{(\w+)\}/g, (all, k) => (vars[k] === undefined || vars[k] === null ? all : String(vars[k])));
}

/**
 * Kalit — o'zbekcha matn. Bir xil o'zbekcha so'z turli ma'noda bo'lsa, kontekst qo'shimchasi: "Izoh|explain"
 * (o'zbekchada "|explain" olib tashlanadi, rus lug'atida alohida kalit).
 */
export function tr(lang: Lang, key: string, vars?: Vars): string {
  const s = key.replace(/\|[a-z]+$/, "");
  if (lang === "ru") {
    const hit = RU[key] ?? RU[s];
    if (hit !== undefined) return fill(hit, vars);
    for (const [re, f] of PATTERNS) {
      const m = s.match(re);
      if (m) return fill(f(m), vars);
    }
  }
  return fill(s, vars);
}

// --- klient holati (serverda doim "uz", server `tr(lang, …)` ishlatadi) ---
let current: Lang = "uz";
const subs = new Set<() => void>();
export const getLang = () => current;
export function setLang(l: Lang) {
  if (l === current) return;
  current = l;
  if (typeof document !== "undefined") document.documentElement.lang = l;
  subs.forEach((f) => f());
}
export function subscribeLang(f: () => void) { subs.add(f); return () => { subs.delete(f); }; }

/** Joriy tilda tarjima (klient). */
export const T = (s: string, vars?: Vars) => tr(current, s, vars);
