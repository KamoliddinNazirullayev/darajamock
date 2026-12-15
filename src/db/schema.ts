import { bigint, boolean, integer, jsonb, numeric, pgTable, serial, text, timestamp, uniqueIndex, index } from "drizzle-orm/pg-core";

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
  /** o'qituvchi taklif havolasi (t.me/<bot>?start=t_TOKEN): bir martalik, ishlatilgach null */
  teacherToken: text("teacher_token").unique(),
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
  source: text("source"), // birinchi kelgan manba (t.me/<bot>?start=src_NOM yoki startapp), "guruh" — taklif havolasi; o'zgarmaydi
  showInRating: boolean("show_in_rating").notNull().default(true), // reytingda ism va rasm ko'rinsinmi (o'quvchi o'chira oladi)
  // Profil (Mini App ichidagi "Telegram orqali kirish" + anketa)
  lastName: text("last_name"),
  photoUrl: text("photo_url"), // Telegram initData'dan (foydalanuvchi ruxsat bergan bo'lsa)
  fullName: text("full_name"), // anketa: ism-familiya
  region: text("region"), // viloyat id (src/lib/profile.ts)
  district: text("district"), // tuman id (src/lib/districts.ts), ixtiyoriy — tuman reytingi uchun
  school: text("school"),
  grade: text("grade"), // "9".."11", "litsey", "talaba", "boshqa"
  targetLevel: text("target_level"), // A+ .. C
  examDate: text("exam_date"), // Maqsadim: rejalashtirilgan imtihon kuni YYYY-MM-DD (Toshkent)
  registeredAt: timestamp("registered_at", { withTimezone: true }), // anketa to'ldirilgan vaqt; null = yangi foydalanuvchi
  dailyReminder: boolean("daily_reminder").notNull().default(true), // kunlik test eslatmasi (bot)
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
  marked: jsonb("marked").notNull().default([]), // imtihonda "keyin qaytaman" deb belgilangan savollar (yorliqlar)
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
  resolvedAt: timestamp("resolved_at", { withTimezone: true }),
  seenAt: timestamp("seen_at", { withTimezone: true }), // o'quvchi javobni "Mening xabarlarim"da ko'rgan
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

/** Xatolar daftari: savol (variant + yorliq) bo'yicha. Ketma-ket 2 marta to'g'ri yechilsa — cleared. */
export const notebook = pgTable(
  "notebook",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    variantId: text("variant_id").notNull(),
    label: text("label").notNull(),
    topic: text("topic"),
    streak: integer("streak").notNull().default(0), // ketma-ket to'g'ri javoblar
    misses: integer("misses").notNull().default(1),
    addedAt: timestamp("added_at", { withTimezone: true }).notNull().defaultNow(),
    lastSeenAt: timestamp("last_seen_at", { withTimezone: true }),
    clearedAt: timestamp("cleared_at", { withTimezone: true }),
  },
  (t) => [uniqueIndex("notebook_user_question").on(t.userId, t.variantId, t.label)],
);

/** Kunlik mini-test: kuniga bitta (Toshkent kuni), 10 savol, 15 daqiqa (deadline serverda). */
export const dailyTests = pgTable(
  "daily_tests",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    day: text("day").notNull(), // YYYY-MM-DD (Asia/Tashkent)
    items: jsonb("items").notNull(), // [{ variantId, label }]
    answers: jsonb("answers").notNull().default({}), // { "0": "B", ... }
    startedAt: timestamp("started_at", { withTimezone: true }).notNull().defaultNow(),
    deadlineAt: timestamp("deadline_at", { withTimezone: true }).notNull(),
    submittedAt: timestamp("submitted_at", { withTimezone: true }),
    correct: integer("correct"),
    total: integer("total").notNull(),
  },
  (t) => [uniqueIndex("daily_user_day").on(t.userId, t.day)],
);

/** Mashq javoblari jurnali (uyga vazifa bajarilishi va tahlil uchun). */
export const practiceLog = pgTable("practice_log", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  variantId: text("variant_id").notNull(),
  label: text("label").notNull(),
  topic: text("topic"),
  correct: boolean("correct").notNull(),
  at: timestamp("at", { withTimezone: true }).notNull().defaultNow(),
});

/** Uyga vazifa: guruhga (taklif kodi) to'liq variant yoki mavzu bo'yicha N ta mashq savoli. */
export const assignments = pgTable("assignments", {
  id: serial("id").primaryKey(),
  inviteCode: text("invite_code").notNull().references(() => invites.code),
  teacherTelegramId: bigint("teacher_telegram_id", { mode: "number" }).notNull(),
  kind: text("kind").notNull(), // variant | topic
  variantId: text("variant_id"),
  topic: text("topic"),
  target: integer("target").notNull().default(1), // topic: nechta savol; variant: 1
  note: text("note"),
  dueDay: text("due_day").notNull(), // YYYY-MM-DD (Toshkent), shu kun oxirigacha
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  remindedAt: timestamp("reminded_at", { withTimezone: true }),
});

/** Server xatolari (imzo bo'yicha guruhlangan): adminlarga xabarni 10 daqiqada bir martadan ko'p yubormaslik uchun. */
export const errorLog = pgTable("error_log", {
  signature: text("signature").primaryKey(), // route + xato turi + qisqa matn
  route: text("route").notNull(),
  message: text("message").notNull(),
  count: integer("count").notNull().default(1),
  firstAt: timestamp("first_at", { withTimezone: true }).notNull().defaultNow(),
  lastAt: timestamp("last_at", { withTimezone: true }).notNull().defaultNow(),
  notifiedAt: timestamp("notified_at", { withTimezone: true }),
});

/** Voronka hodisalari: foydalanuvchi + hodisa + kun bo'yicha bitta qator (app_open, profile_done, exam_started, exam_finished). */
/** Vaqtli test seanslari: kind="blits" — 10 savollik diagnostika (har mavzudan bittadan); kind="practice" — vaqtli mashq (tanlangan mavzular, N savol). */
export const blits = pgTable(
  "blits",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    kind: text("kind").notNull().default("blits"), // blits | practice
    items: jsonb("items").notNull(), // [{ variantId, label, topic }]
    answers: jsonb("answers").notNull().default({}), // { "0": "B", ... }
    startedAt: timestamp("started_at", { withTimezone: true }).notNull().defaultNow(),
    deadlineAt: timestamp("deadline_at", { withTimezone: true }).notNull(),
    submittedAt: timestamp("submitted_at", { withTimezone: true }),
    correct: integer("correct"),
    total: integer("total").notNull(),
  },
  (t) => [index("blits_user").on(t.userId, t.startedAt)],
);

export const events = pgTable(
  "events",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    day: text("day").notNull(), // YYYY-MM-DD (Toshkent)
    at: timestamp("at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("events_user_name_day").on(t.userId, t.name, t.day)],
);

/** Kichik kalit-qiymat ombori (masalan, oxirgi cron ishga tushishi). */
export const meta = pgTable("meta", {
  key: text("key").primaryKey(),
  value: jsonb("value").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

/** Sana kartochkalari (Leitner): har bir o'quvchi × kartochka uchun quti va keyingi takrorlash kuni. */
export const cardProgress = pgTable(
  "card_progress",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    cardId: text("card_id").notNull(), // voqea matni + yil xeshi (variantlar orasida bir xil voqea — bitta kartochka)
    box: integer("box").notNull().default(1), // 1..5
    dueDay: text("due_day").notNull(), // Toshkent kuni, YYYY-MM-DD
    seen: integer("seen").notNull().default(0),
    correct: integer("correct").notNull().default(0),
    lastAt: timestamp("last_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("card_progress_user_card").on(t.userId, t.cardId)],
);

/** Ota-onani ulash kodi: o'quvchi yaratadi (7 kun amal qiladi), ota-ona botda /start p_KOD bilan ulanadi. */
export const parentCodes = pgTable("parent_codes", {
  code: text("code").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
});

/** Ota-ona ↔ o'quvchi: haftalik hisobot bot orqali. O'quvchi istalgan vaqtda uzadi, ota-ona /stop bilan. */
export const parentLinks = pgTable(
  "parent_links",
  {
    id: serial("id").primaryKey(),
    studentId: integer("student_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    parentTelegramId: bigint("parent_telegram_id", { mode: "number" }).notNull(),
    parentName: text("parent_name"),
    /** ota-onaning Telegram tili (hisobot shu tilda) */
    language: text("language").notNull().default("uz"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    lastSentAt: timestamp("last_sent_at", { withTimezone: true }),
  },
  (t) => [uniqueIndex("parent_links_student_parent").on(t.studentId, t.parentTelegramId)],
);

/** Yutuqlar: qachon olingani va o'quvchi ko'rganmi (yangi yutuq bildirishnomasi uchun). */
export const userBadges = pgTable(
  "user_badges",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    badge: text("badge").notNull(),
    earnedAt: timestamp("earned_at", { withTimezone: true }).notNull().defaultNow(),
    seenAt: timestamp("seen_at", { withTimezone: true }),
  },
  (t) => [uniqueIndex("user_badges_user_badge").on(t.userId, t.badge)],
);

/** Saqlangan savollar (o'quvchi o'zi belgilaydi; keyin "Saqlanganlar" sahifasida yechadi). */
export const savedQuestions = pgTable(
  "saved_questions",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    variantId: text("variant_id").notNull(),
    label: text("label").notNull(),
    topic: text("topic"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("saved_questions_user_question").on(t.userId, t.variantId, t.label)],
);

/** Imtihondan keyingi fikr: har bir yakunlangan urinishga bitta (o'zgartirish mumkin). */
export const examFeedback = pgTable("exam_feedback", {
  id: serial("id").primaryKey(),
  attemptId: integer("attempt_id").notNull().unique().references(() => attempts.id, { onDelete: "cascade" }),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  rating: integer("rating").notNull(), // 1..5
  tags: jsonb("tags").notNull().default([]), // FEEDBACK_TAGS kalitlari
  comment: text("comment"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

/**
 * Tilla — faollik uchun beriladigan tangalar (reyting). Har bir yozuv: sabab + ref (takrorlanmaslik uchun noyob).
 * Kunlik chegarali sabablarda (mashq, kartochka) ref = kun, amount shu kun ichida oshib boradi.
 */
export const tillaLog = pgTable(
  "tilla_log",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    amount: integer("amount").notNull(),
    currency: text("currency").notNull().default("tilla"), // kumush (oson) | tilla (o'rta, reyting) | olmos (qiyin)
    reason: text("reason").notNull(), // CURRENCY_OF (src/server/tilla.ts) dagi sabablar
    ref: text("ref").notNull(),
    day: text("day").notNull(), // Toshkent kuni YYYY-MM-DD
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("tilla_log_user_reason_ref").on(t.userId, t.reason, t.ref), index("tilla_log_day").on(t.day)],
);

/** Haftalik reyting medallari (dushanba cron'i yozadi): o'tgan haftada qaysi kesimda nechanchi o'rin (1–3). */
export const ratingMedals = pgTable(
  "rating_medals",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    week: text("week").notNull(), // hafta boshi (dushanba) YYYY-MM-DD
    scope: text("scope").notNull(), // uz | region | district | grade | group
    place: integer("place").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("rating_medals_user_week_scope").on(t.userId, t.week, t.scope)],
);

/**
 * Bosh sahifa e'lonlari (ANONS): matnli karta yoki rasm-banner, ixtiyoriy tugma.
 * audience: "admin" — qoralama (faqat adminlar ko'radi), "all" — hamma. Muddat: starts_at..ends_at (null — cheksiz).
 * Rasm data URL ko'rinishida saqlanadi (klientda kichraytiriladi), /api/announcements/:id/image orqali beriladi.
 */
export const announcements = pgTable("announcements", {
  id: serial("id").primaryKey(),
  kind: text("kind").notNull().default("text"), // text | banner
  tone: text("tone").notNull().default("blue"),
  title: text("title").notNull().default(""),
  body: text("body"),
  titleRu: text("title_ru"),
  bodyRu: text("body_ru"),
  image: text("image"),
  buttonText: text("button_text"),
  buttonTextRu: text("button_text_ru"),
  buttonUrl: text("button_url"),
  audience: text("audience").notNull().default("admin"),
  startsAt: timestamp("starts_at", { withTimezone: true }),
  endsAt: timestamp("ends_at", { withTimezone: true }),
  clicks: integer("clicks").notNull().default(0),
  createdBy: bigint("created_by", { mode: "number" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

/**
 * Haftalik jonli mock (Rasch): belgilangan vaqtda hamma uchun bir xil oyna (starts_at..ends_at).
 * Ro'yxat reg_closes_at gacha (to'lov adminga), kalit ends_at gacha kiritiladi. Natija admin tasdiqlagach.
 * Urinishlar oddiy imtihonlardan alohida (mock_attempts) — tarix, reyting, Tilla, daftarga aralashmaydi.
 */
export const mocks = pgTable("mocks", {
  id: serial("id").primaryKey(),
  title: text("title").notNull().default("Rasch Mock"),
  examId: integer("exam_id").notNull().references(() => exams.id),
  startsAt: timestamp("starts_at", { withTimezone: true }).notNull(),
  endsAt: timestamp("ends_at", { withTimezone: true }).notNull(),
  regClosesAt: timestamp("reg_closes_at", { withTimezone: true }).notNull(),
  price: integer("price").notNull().default(49000),
  contact: text("contact").notNull().default("https://t.me/darajamock_support"),
  publishedAt: timestamp("published_at", { withTimezone: true }), // natijalar e'lon qilingan
  computedAt: timestamp("computed_at", { withTimezone: true }), // Rasch hisobi (e'lon qilinguncha qayta hisoblash mumkin)
  results: jsonb("results"), // { method, n, mean, sd, items: [{ key, label, p, b }] }
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

/** To'lovdan keyin admin beradigan bir martalik kalit; o'quvchi kiritganda unga bog'lanadi (= ro'yxatdan o'tgan). */
export const mockKeys = pgTable(
  "mock_keys",
  {
    id: serial("id").primaryKey(),
    mockId: integer("mock_id").notNull().references(() => mocks.id, { onDelete: "cascade" }),
    code: text("code").notNull().unique(),
    note: text("note"),
    userId: integer("user_id").references(() => users.id, { onDelete: "set null" }),
    redeemedAt: timestamp("redeemed_at", { withTimezone: true }),
    revoked: boolean("revoked").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("mock_keys_mock_user").on(t.mockId, t.userId)],
);

export const mockAttempts = pgTable(
  "mock_attempts",
  {
    id: serial("id").primaryKey(),
    mockId: integer("mock_id").notNull().references(() => mocks.id, { onDelete: "cascade" }),
    userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    startedAt: timestamp("started_at", { withTimezone: true }).notNull().defaultNow(),
    deadlineAt: timestamp("deadline_at", { withTimezone: true }).notNull(),
    submittedAt: timestamp("submitted_at", { withTimezone: true }),
    status: text("status").notNull().default("in_progress"), // in_progress | submitted | expired
    marked: jsonb("marked").notNull().default([]),
    // natija (admin hisoblaganda yoziladi, e'lon qilingach o'quvchiga ko'rinadi)
    correct: integer("correct"),
    rawScore: numeric("raw_score", { precision: 6, scale: 2 }),
    theta: numeric("theta", { precision: 8, scale: 4 }),
    score: numeric("score", { precision: 4, scale: 1 }),
    level: text("level"),
    rank: integer("rank"),
    notifiedAt: timestamp("notified_at", { withTimezone: true }),
  },
  (t) => [uniqueIndex("mock_attempts_mock_user").on(t.mockId, t.userId)],
);

export const mockAnswers = pgTable(
  "mock_answers",
  {
    id: serial("id").primaryKey(),
    attemptId: integer("attempt_id").notNull().references(() => mockAttempts.id, { onDelete: "cascade" }),
    unitKey: text("unit_key").notNull(),
    value: text("value").notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("mock_answers_attempt_unit").on(t.attemptId, t.unitKey)],
);

/**
 * Botga yozgan (/start bosgan) har bir shaxsiy chat — ilovani ochmagan bo'lsa ham. Ommaviy xabar shu ro'yxat
 * va `users` birlashmasiga boradi. blocked_at — botni bloklagan (my_chat_member "kicked" yoki 403); qayta yozsa tozalanadi.
 */
export const botChats = pgTable("bot_chats", {
  telegramId: bigint("telegram_id", { mode: "number" }).primaryKey(),
  firstName: text("first_name"),
  username: text("username"),
  languageCode: text("language_code"),
  startedAt: timestamp("started_at", { withTimezone: true }).notNull().defaultNow(),
  lastSeenAt: timestamp("last_seen_at", { withTimezone: true }).notNull().defaultNow(),
  blockedAt: timestamp("blocked_at", { withTimezone: true }),
});

/**
 * Ommaviy bot xabari (admin, Profil → Boshqaruv → "Xabar yuborish"). draft → sending → done | cancelled.
 * Yuborish partiyalab: `cursor` — oxirgi yuborilgan telegram_id (tartib bo'yicha), `lock_until` — bir vaqtda bitta yuboruvchi.
 */
export const broadcasts = pgTable("broadcasts", {
  id: serial("id").primaryKey(),
  text: text("text").notNull(),
  textRu: text("text_ru"),
  image: text("image"), // data URL (JPEG)
  photoFileId: text("photo_file_id"), // birinchi yuborilgandan keyin Telegram file_id (qayta yuklamaslik uchun)
  /** video yoki dumaloq video (admin botga yuboradi → file_id): { type: "video" | "video_note", fileId, duration?, width?, height? } */
  media: jsonb("media"),
  buttonText: text("button_text"),
  buttonTextRu: text("button_text_ru"),
  buttonUrl: text("button_url"), // "app" — Mini App, yoki https://
  audience: text("audience").notNull().default("all"), // all | registered | beta
  status: text("status").notNull().default("draft"),
  total: integer("total").notNull().default(0),
  sent: integer("sent").notNull().default(0),
  failed: integer("failed").notNull().default(0),
  blocked: integer("blocked").notNull().default(0),
  cursor: bigint("cursor", { mode: "number" }).notNull().default(0),
  lockUntil: timestamp("lock_until", { withTimezone: true }),
  createdBy: bigint("created_by", { mode: "number" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  startedAt: timestamp("started_at", { withTimezone: true }),
  finishedAt: timestamp("finished_at", { withTimezone: true }),
});

/**
 * Bot orqali so'rovnoma (marketing tadqiqoti). Savollar kodda (`src/lib/survey.ts`), javoblar shu yerda.
 * Javob Telegram ID ga bog'langan (asoschi qarori, 2026-12-15) — o'quvchiga "anonim" deb yozilmaydi, "maxfiy" deyiladi.
 * Har javob darhol saqlanadi (`answers` {q1: {o: "a", other?: "…"}}), `finished_at` — oxirigacha yuborilgan.
 */
export const surveyResponses = pgTable("survey_responses", {
  id: serial("id").primaryKey(),
  surveyId: text("survey_id").notNull(),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  answers: jsonb("answers").notNull().default({}),
  startedAt: timestamp("started_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  finishedAt: timestamp("finished_at", { withTimezone: true }),
}, (t) => [uniqueIndex("survey_responses_uq").on(t.surveyId, t.userId)]);
