import { bigint, boolean, integer, jsonb, numeric, pgTable, serial, text, timestamp, uniqueIndex } from "drizzle-orm/pg-core";

export const exams = pgTable("exams", {
  id: serial("id").primaryKey(),
  variantId: text("variant_id").notNull().unique(), // masalan "v07"
  title: text("title").notNull(),
  durationMin: integer("duration_min").notNull().default(90),
  status: text("status").notNull().default("draft"), // draft | pilot | published
  source: jsonb("source").notNull(),
  maxRaw: numeric("max_raw", { precision: 6, scale: 2 }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

/** Har bir topshiriq (33-35 blok savollari alohida qatorga ajratilmaydi, payload ichida). */
export const questions = pgTable(
  "questions",
  {
    id: serial("id").primaryKey(),
    examId: integer("exam_id").notNull().references(() => exams.id, { onDelete: "cascade" }),
    position: integer("position").notNull(), // 1..43 (blok 1 ta element)
    label: text("label").notNull(), // "1".."32", "33-35", "36".."45"
    type: text("type").notNull(),
    payload: jsonb("payload").notNull(), // talabaga ko'rinadigan qism (kalitsiz)
    answerKey: jsonb("answer_key").notNull(), // kalit — hech qachon klientga yuborilmaydi
    flags: jsonb("flags").notNull().default([]),
    verified: boolean("verified").notNull().default(false),
    explanation: text("explanation"), // "nega aynan shu javob" — o'quvchiga faqat verified bo'lsa va javobdan keyin
    editedAt: timestamp("edited_at", { withTimezone: true }), // panelda tahrirlangan: deploy importi bu qatorni qayta yozmaydi
    editedBy: bigint("edited_by", { mode: "number" }), // telegram id
  },
  (t) => [uniqueIndex("questions_exam_position").on(t.examId, t.position)],
);

/** Yopiq pilot uchun taklif kodlari: /start KOD yoki t.me/<bot>?start=KOD */
export const invites = pgTable("invites", {
  code: text("code").primaryKey(), // katta harf, [A-Z0-9-]
  maxUses: integer("max_uses").notNull(),
  usedCount: integer("used_count").notNull().default(0),
  note: text("note"),
  disabled: boolean("disabled").notNull().default(false),
  createdBy: bigint("created_by", { mode: "number" }), // admin telegram id
  teacherId: bigint("teacher_id", { mode: "number" }), // guruh o'qituvchisi (telegram id): /guruh bilan natijalarni ko'radi
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  telegramId: bigint("telegram_id", { mode: "number" }).notNull().unique(),
  username: text("username"),
  firstName: text("first_name"),
  language: text("language").notNull().default("uz"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  accessGrantedAt: timestamp("access_granted_at", { withTimezone: true }), // null = kirish yo'q (invite rejimida)
  inviteCode: text("invite_code").references(() => invites.code), // = guruh
  showInRating: boolean("show_in_rating").notNull().default(false), // reytingda ism ko'rinsinmi
  // Profil (Mini App ichidagi "Telegram orqali kirish" + anketa)
  lastName: text("last_name"),
  photoUrl: text("photo_url"), // Telegram initData'dan (foydalanuvchi ruxsat bergan bo'lsa)
  fullName: text("full_name"), // anketa: ism-familiya
  region: text("region"), // viloyat id (src/lib/profile.ts)
  school: text("school"),
  grade: text("grade"), // "9".."11", "litsey", "talaba", "boshqa"
  targetLevel: text("target_level"), // A+ .. C
  registeredAt: timestamp("registered_at", { withTimezone: true }), // anketa to'ldirilgan vaqt; null = yangi foydalanuvchi
});

export const attempts = pgTable("attempts", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id),
  examId: integer("exam_id").notNull().references(() => exams.id),
  startedAt: timestamp("started_at", { withTimezone: true }).notNull().defaultNow(),
  deadlineAt: timestamp("deadline_at", { withTimezone: true }).notNull(),
  submittedAt: timestamp("submitted_at", { withTimezone: true }),
  status: text("status").notNull().default("in_progress"), // in_progress | submitted | expired
  rawScore: numeric("raw_score", { precision: 6, scale: 2 }),
  scaledScore: numeric("scaled_score", { precision: 5, scale: 1 }),
  level: text("level"),
  notifiedAt: timestamp("notified_at", { withTimezone: true }), // natija botga yuborilgan vaqt
});

/** Bitta birlik (key) uchun bitta javob: "1".."35", "36a", "36b"... */
export const answers = pgTable(
  "answers",
  {
    id: serial("id").primaryKey(),
    attemptId: integer("attempt_id").notNull().references(() => attempts.id, { onDelete: "cascade" }),
    unitKey: text("unit_key").notNull(),
    value: text("value").notNull(),
    isCorrect: boolean("is_correct"),
    pointsAwarded: numeric("points_awarded", { precision: 5, scale: 2 }),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("answers_attempt_unit").on(t.attemptId, t.unitKey)],
);

/** "Savolda xato bor" xabarlari. Savol id'si importda o'zgaradi, shuning uchun variant + label saqlanadi. */
export const reports = pgTable("reports", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id),
  variantId: text("variant_id").notNull(),
  questionLabel: text("question_label").notNull(),
  reason: text("reason").notNull(), // question | options | image | answer | other
  message: text("message"),
  resolved: boolean("resolved").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

/** Savol tahrirlari tarixi (admin/o'qituvchi paneli). */
export const questionEdits = pgTable("question_edits", {
  id: serial("id").primaryKey(),
  questionId: integer("question_id").notNull().references(() => questions.id, { onDelete: "cascade" }),
  editorTelegramId: bigint("editor_telegram_id", { mode: "number" }).notNull(),
  before: jsonb("before").notNull(),
  after: jsonb("after").notNull(),
  keyChanged: boolean("key_changed").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});
