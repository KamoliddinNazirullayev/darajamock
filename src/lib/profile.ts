/** Profil anketasi uchun ro'yxatlar (server va klient bir xil ishlatadi). */
import { findDistrict } from "./districts";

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

export type ProfileInput = { fullName: string; region: RegionId; school: string | null; grade: GradeId; targetLevel: TargetLevel | null;
  /** imtihon kuni YYYY-MM-DD (Toshkent); kalit berilmasa — o'zgarmaydi, null — "hali bilmayman" */
  examDate?: string | null;
  /** tuman id (src/lib/districts.ts); kalit berilmasa — o'zgarmaydi, null — tanlanmagan */
  district?: string | null };

const addDaysIso = (day: string, n: number) => new Date(Date.parse(day + "T00:00:00Z") + n * 86400_000).toISOString().slice(0, 10);

/** Anketa tekshiruvi. Xato bo'lsa maydon -> xabar ro'yxati qaytadi. */
export function validateProfile(raw: unknown, today?: string): { ok: true; value: ProfileInput } | { ok: false; errors: Record<string, string> } {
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
  let examDate: string | null | undefined;
  if ("examDate" in r) {
    examDate = r.examDate == null || r.examDate === "" ? null : String(r.examDate);
    if (examDate !== null) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(examDate) || Number.isNaN(Date.parse(examDate + "T00:00:00Z"))) errors.examDate = "Sana noto'g'ri";
      else if (today && examDate < today) errors.examDate = "Sana o'tib ketgan";
      else if (today && examDate > addDaysIso(today, 400)) errors.examDate = "Sana juda uzoq";
    }
  }
  let district: string | null | undefined;
  if ("district" in r) {
    district = typeof r.district === "string" && r.district ? r.district : null;
    if (district !== null && region && !findDistrict(region, district)) errors.district = "Tumanni tanlang";
  }
  if (Object.keys(errors).length) return { ok: false, errors };
  return { ok: true, value: { fullName, region: region!, school, grade: grade!, targetLevel,
    ...(examDate !== undefined ? { examDate } : {}), ...(district !== undefined ? { district } : {}) } };
}

/** Ko'rsatiladigan ism: anketa > Telegram ismi > username. */
export function displayName(u: { fullName?: string | null; firstName?: string | null; lastName?: string | null; username?: string | null }) {
  return u.fullName || [u.firstName, u.lastName].filter(Boolean).join(" ") || (u.username ? `@${u.username}` : "Foydalanuvchi");
}
