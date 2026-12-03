/** Profil anketasi uchun ro'yxatlar (server va klient bir xil ishlatadi). */

export const REGIONS = {
  toshkent_sh: "Toshkent shahri",
  toshkent: "Toshkent viloyati",
  andijon: "Andijon",
  buxoro: "Buxoro",
  fargona: "Farg'ona",
  jizzax: "Jizzax",
  xorazm: "Xorazm",
  namangan: "Namangan",
  navoiy: "Navoiy",
  qashqadaryo: "Qashqadaryo",
  qoraqalpogiston: "Qoraqalpog'iston",
  samarqand: "Samarqand",
  sirdaryo: "Sirdaryo",
  surxondaryo: "Surxondaryo",
  xorij: "Xorijda",
} as const;

export const GRADES = {
  "9": "9-sinf",
  "10": "10-sinf",
  "11": "11-sinf",
  litsey: "Litsey / texnikum",
  bitiruvchi: "Bitiruvchi (abituriyent)",
  talaba: "Talaba",
  oqituvchi: "O'qituvchi",
  boshqa: "Boshqa",
} as const;

export const TARGET_LEVELS = ["A+", "A", "B+", "B", "C+", "C"] as const;

export type RegionId = keyof typeof REGIONS;
export type GradeId = keyof typeof GRADES;
export type TargetLevel = (typeof TARGET_LEVELS)[number];

export type ProfileInput = { fullName: string; region: RegionId; school: string | null; grade: GradeId; targetLevel: TargetLevel | null };

/** Anketa tekshiruvi. Xato bo'lsa maydon -> xabar ro'yxati qaytadi. */
export function validateProfile(raw: unknown): { ok: true; value: ProfileInput } | { ok: false; errors: Record<string, string> } {
  const r = (raw ?? {}) as Record<string, unknown>;
  const errors: Record<string, string> = {};
  const fullName = typeof r.fullName === "string" ? r.fullName.trim().replace(/\s+/g, " ") : "";
  if (fullName.length < 3 || !/\p{L}/u.test(fullName)) errors.fullName = "Ism va familiyangizni yozing";
  else if (fullName.length > 80) errors.fullName = "Juda uzun";
  const region = typeof r.region === "string" && r.region in REGIONS ? (r.region as RegionId) : null;
  if (!region) errors.region = "Viloyatni tanlang";
  const grade = typeof r.grade === "string" && r.grade in GRADES ? (r.grade as GradeId) : null;
  if (!grade) errors.grade = "Kim ekanligingizni tanlang";
  const school = typeof r.school === "string" ? r.school.trim().slice(0, 100) || null : null;
  const targetLevel = typeof r.targetLevel === "string" && (TARGET_LEVELS as readonly string[]).includes(r.targetLevel) ? (r.targetLevel as TargetLevel) : null;
  if (Object.keys(errors).length) return { ok: false, errors };
  return { ok: true, value: { fullName, region: region!, school, grade: grade!, targetLevel } };
}

/** Ko'rsatiladigan ism: anketa > Telegram ismi > username. */
export function displayName(u: { fullName?: string | null; firstName?: string | null; lastName?: string | null; username?: string | null }) {
  return u.fullName || [u.firstName, u.lastName].filter(Boolean).join(" ") || (u.username ? `@${u.username}` : "Foydalanuvchi");
}
