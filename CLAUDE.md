# DARAJA — tarix fanidan milliy sertifikat mock imtihoni

Telegram Mini App (bot kirish eshigi) + Next.js. Stek: TypeScript, Next.js (App Router), Drizzle ORM, PostgreSQL, grammY, Vitest, zod.
Pilot: yopiq, ~20–50 foydalanuvchi, bepul. Kontent: faqat v07 (data/exams/v07.json), qolgan variantlar keyin JSON import bilan.

## Buyruqlar
- `npm test` — barcha testlar (PGlite xotirada, DB shart emas)
- `npm run typecheck`, `npm run build`
- `DATABASE_URL=... npm run import:exam -- data/exams/v07.json` — variantni bazaga yozish (idempotent)
- `npx drizzle-kit generate` / `migrate` — migratsiyalar (drizzle/)
- `TELEGRAM_BOT_TOKEN=... APP_URL=https://... npm run bot:webhook` — webhook, menyu tugmasi va buyruqlarni o'rnatadi (`-- --delete` o'chiradi)
- Vercel `vercel-build`: `db:deploy` (`scripts/migrate.ts` — drizzle-kit o'rniga, ulanish xatosini aniq yozadi; + v07 import, idempotent; javoblar urinishga bog'langan, o'chmaydi) → `next build` → production'da webhook (xato bo'lsa faqat ogohlantirish)
- Webhook maxfiy kaliti `TELEGRAM_WEBHOOK_SECRET` yoki tokendan HMAC (`src/bot/secret.ts`)
- Muhit o'zgaruvchilari: `.env.example`

## Arxitektura
- `src/lib/exam-schema.ts` — imtihon JSON sxemasi (zod) va `flattenUnits` (55 baholanadigan birlik: 32 yopiq + 3 blok(33–35) + 20 ochiq qism)
- `src/lib/normalize.ts`, `scoring.ts` — ochiq javob tekshiruvi, xom ball → taxminiy 75 ballik → daraja
- `src/lib/telegram.ts` — initData HMAC tekshiruvi
- `src/db/schema.ts` — exams, questions (payload=talabaga ko'rinadi; answer_key=kalit), users, attempts, answers
- `src/server/attempts.ts` — start/state/saveAnswer/submit/result; deadline faqat serverda, 5 s grace
- `src/app/api/attempts/**` — HTTP route'lar. Auth: `Authorization: tma <initData>`; lokal devda `DEV_TELEGRAM_ID`
- `src/app/exam/ExamApp.tsx` — Mini App oqimi: tanishtiruv (1-marta, localStorage) → bosh sahifa → imtihon → natija
- `src/components/` — `Onboarding`, `Home`, `QuestionView`, `ResultView`, `icons`; dizayn iOS 18 uslubida (`globals.css` tokenlar, light/dark `<html data-theme>`)
- `src/lib/tg.ts` — Telegram WebApp: tema sinxroni (faqat Telegram ichida colorScheme), haptik, prefs
- `src/bot/bot.ts` — grammY bot: faqat shaxsiy chatda /start, /help → "Imtihonni ochish" web_app tugmasi. Xatolar `errorBoundary` da (webhook'da `bot.catch` ishlamaydi)
- `src/server/access.ts` — yopiq pilot: `invites` jadvali, `redeemInvite` (limit UPDATE ichida, atomik), `hasAccess`. `ACCESS_MODE=invite|open`, `ADMIN_TELEGRAM_IDS`. Ruxsatsiz API so'rovi 403 (dev kirishda tekshirilmaydi)
- Bot buyruqlari: `/start KOD` (deep link `t.me/<bot>?start=KOD`) yoki kodni oddiy xabar bilan; `/id`; o'qituvchi: `/guruh`; admin: `/admin` (ro'yxat), `/invite [joylar] [izoh]`, `/invites`, `/disable KOD`, `/stats`, `/reports`, `/resolve ID`, `/teacher KOD TG_ID|-`
- Guruh = taklif kodi (`users.invite_code`); `invites.teacher_id` — o'qituvchi. Reyting faqat guruh ichida, ism `users.show_in_rating` bilan
- `src/server/`: `reports.ts` ("Savolda xato bor", soatiga 20 ta), `stats.ts` (/stats, eng qiyin birliklar, /guruh), `me.ts` (tarix, reyting), `practice.ts` (mashq: vaqtsiz, saqlanmaydi), `notify.ts` (bot xabarlari, `after()`), `cron.ts` (kunlik: vaqti o'tganlarni yakunlash + natija xabari)
- `vercel.json` cron: `/api/cron/daily` har kuni 04:00 UTC (Hobby: kuniga 1 marta). `CRON_SECRET` bo'lsa Bearer tekshiriladi
- Mavzular: `src/lib/topics.ts`; v07 teglari `scripts/build_v07.py` dagi `TOPICS` (taxminiy, o'qituvchi tekshirsin)
- `src/app/api/bot/route.ts` — webhook; `X-Telegram-Bot-Api-Secret-Token` ≠ `TELEGRAM_WEBHOOK_SECRET` bo'lsa 401

## Qoidalar (buzmang)
1. Kalit (`answerKey`, `correct`, `accepted`, yillar, `key_note`) hech qachon API javobiga/klientga chiqmaydi. Testlar tekshiradi.
2. Vaqt faqat serverda hisoblanadi; klient taymeri faqat ko'rsatish uchun.
3. Ball/daraja TAXMINIY (Rasch emas): natijada doim "Taxminiy natija" yozuvi.
4. Yangi variant = JSON (sxemaga mos) + import; kodga tegilmaydi. Barcha savollar `verified=false` dan boshlanadi.
5. Mualliflik: yozma ruxsatsiz ochiq/pullik ishga tushirmaymiz (Alijonov, Usmonov; Tilavaddinov).

## Holat
- Tayyor va production'da: backend, Mini App (iOS uslubi, tanishtiruv, bosh sahifa), bot webhook, yopiq kirish
- Pilot funksiyalari: xato xabari, /stats, guruhlar, reyting, tarix grafigi, mavzular tahlili, xatolarni ko'rish, mashq rejimi, bot xabarlari, natija kartochkasi
Savol turlari uchun `data/exams/v07.json` ga qarang. O'zbek lotin interfeys.

## Ochiq muammolar
- v07 da 14 ta `flags` (Q33 faktik xato, Q25 noaniq, Q41b javob 1868 tekshirilsin, ...) — o'qituvchi tekshiruvi kerak
- Q17 xaritasida "@tarixplaton" suv belgisi — almashtirish kerak
- Daraja chegaralari va maks. ball qoidasi rasmiy tasdiqlanmagan
Qo'shimcha hujjatlar: claude.ai "Daraja" Project (01–06 hujjatlar).
