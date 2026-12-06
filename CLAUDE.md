# DARAJA — tarix fanidan milliy sertifikat mock imtihoni

Telegram Mini App (bot kirish eshigi) + Next.js. Stek: TypeScript, Next.js (App Router), Drizzle ORM, PostgreSQL, grammY, Vitest, zod.
Pilot: yopiq, ~20–50 foydalanuvchi, bepul. Kontent: 7 variant — v07, v08, v09, v11 (Alijonov/Usmonov TMS), v12, v13 (muallif noma'lum), v15 (Tilavaddinov) — data/exams/*.json.

## Buyruqlar
- `npm test` — barcha testlar (PGlite xotirada, DB shart emas)
- `npm run typecheck`, `npm run build`
- `DATABASE_URL=... npm run import:exam -- data/exams` — papkadagi barcha variantlarni bazaga yozish (idempotent; avval hammasi tekshiriladi). **Baza — asosiy manba:** panelda tahrirlangan savollar (`questions.edited_at`) import qilinganda qayta yozilmaydi; JSON faqat yangi/tahrirlanmagan savollar uchun
- Yangi variant: `scripts/build_vXX.py` (yordamchilar `scripts/exambuild.py`: `fix()` apostroflarni oʻ/gʻ/ʼ qiladi, `crop()` PDF'dan rasm qirqadi — `pymupdf` kerak) → `python3 scripts/build_vXX.py <pdf>` → `data/exams/vXX.json` + `public/exam-img/`. Manba PDF'lar repoga qo'shilmaydi (mualliflik)
- `npx drizzle-kit generate` / `migrate` — migratsiyalar (drizzle/)
- `TELEGRAM_BOT_TOKEN=... APP_URL=https://... npm run bot:webhook` — webhook, menyu tugmasi va buyruqlarni o'rnatadi (`-- --delete` o'chiradi)
- Vercel `vercel-build`: `db:deploy` (`scripts/migrate.ts` — drizzle-kit o'rniga, ulanish xatosini aniq yozadi; + `data/exams` dagi barcha variantlar importi, idempotent; javoblar urinishga bog'langan, o'chmaydi) → `next build` → production'da webhook (xato bo'lsa faqat ogohlantirish)
- Webhook maxfiy kaliti `TELEGRAM_WEBHOOK_SECRET` yoki tokendan HMAC (`src/bot/secret.ts`)
- Muhit o'zgaruvchilari: `.env.example`

## Arxitektura
- `src/lib/exam-schema.ts` — imtihon JSON sxemasi (zod) va `flattenUnits` (55 baholanadigan birlik: 32 yopiq + 3 blok(33–35) + 20 ochiq qism)
- `src/lib/normalize.ts`, `scoring.ts` — ochiq javob tekshiruvi, xom ball → taxminiy 75 ballik → daraja
- `src/lib/telegram.ts` — initData HMAC tekshiruvi
- `src/db/schema.ts` — exams, questions (payload=talabaga ko'rinadi; answer_key=kalit), users, attempts, answers
- `src/server/attempts.ts` — start/state/saveAnswer/submit/result; deadline faqat serverda, 5 s grace
- `src/app/api/attempts/**` — HTTP route'lar. Auth: `Authorization: tma <initData>`; lokal devda `DEV_TELEGRAM_ID`
- `src/app/exam/ExamApp.tsx` — Mini App oqimi: yangi foydalanuvchi: tanishtiruv → "Telegram orqali kirish" → anketa → bosh sahifa; ro'yxatdan o'tgan: darhol bosh sahifa → imtihon → natija
- Akkaunt: `src/components/Account.tsx` (Avatar, LoginView, ProfileFormView, ProfileView), `src/lib/profile.ts` (viloyatlar, sinflar, `validateProfile`), `GET/PUT /api/profile`. `users.registered_at` null = anketa to'ldirilmagan. Telegram rasmi/familiyasi initData'dan har kirishda yangilanadi
- `src/components/` — `Onboarding`, `Home`, `QuestionView`, `ResultView`, `icons`; dizayn iOS 18 uslubida (`globals.css` tokenlar, light/dark `<html data-theme>`); responsive: telefon <600 (asosiy), planshet 600–1023 (760px ustun), kompyuter ≥1024 — `.screen.wide` + `.cols/.col` ikki ustun (Home, Profil, Statistika)
- Kompyuter qobig'i (`src/components/Shell.tsx`, ≥1024px): chapda guruhlangan yon menyu (yig'iladi, prefs `side`), tepada sahifa nomi + 🔥 seriya + mavzu tugmasi. `ExamApp` da `wrap()` bilan; imtihon, kirish, anketa ekranlari qobiqsiz. Telefon/planshetda (<1024px) o'rniga pastki tab paneli: Asosiy, Mashq, Xatolar (daftar soni), Natijalar, Profil (`TABS`; ichki sahifalar ota tabini yoritadi — `TAB_OF`). Kunlik test tab emas (ochilishi bilan taymer boshlanadi). Tab ildiz sahifalarida (`.tab-root`) yuqori `.back-btn` yashirin; o'z `.navbar`i bor diqqat ekranlarida (mashq savollari, kunlik test, kartochkalar) tab paneli yashirin (`:has(.navbar)`); `.dock` tab paneli ustida. Kompyuterda qobiq ichida yuqori darajadagi `.back-btn` yashiriladi
- Bo'sh holatlar: `src/components/Empty.tsx` (`EmptyState`: rangli belgi, sarlavha, matn, `steps` — qanday ishlaydi, 1–2 tugma; `card` — sahifa ichida). Statistika, Natijalarim, Saqlanganlar, Mening xabarlarim, Xatolar daftari (bo'sh / toza), Mashq, bosh sahifa (birinchi imtihon). Yangi ro'yxat sahifasi qo'shsangiz — shundan foydalaning
- `src/lib/tg.ts` — Telegram WebApp: tema sinxroni (faqat Telegram ichida colorScheme), haptik, prefs
- `src/bot/bot.ts` — grammY bot: faqat shaxsiy chatda /start, /help → "Imtihonni ochish" web_app tugmasi. Xatolar `errorBoundary` da (webhook'da `bot.catch` ishlamaydi)
- `src/server/access.ts` — yopiq pilot: `invites` jadvali, `redeemInvite` (limit UPDATE ichida, atomik), `hasAccess`. `ACCESS_MODE=invite|open`, `ADMIN_TELEGRAM_IDS`. Ruxsatsiz API so'rovi 403 (dev kirishda tekshirilmaydi)
- Bot buyruqlari: `/start KOD` (deep link `t.me/<bot>?start=KOD`) yoki kodni oddiy xabar bilan; `/id`; o'qituvchi: `/guruh`; ota-ona: `/farzand`, `/stop`; admin: `/admin` (ro'yxat), `/invite [joylar] [izoh]`, `/invites`, `/disable KOD`, `/stats`, `/reports`, `/feedback`, `/resolve ID`, `/teacher KOD TG_ID|-`
- Guruh = taklif kodi (`users.invite_code`); `invites.teacher_id` — o'qituvchi. Reyting faqat guruh ichida, ism `users.show_in_rating` bilan
- `src/server/`: `reports.ts` ("Savolda xato bor", soatiga 20 ta), `stats.ts` (/stats, eng qiyin birliklar, /guruh), `me.ts` (tarix, reyting), `practice.ts` (mashq: vaqtsiz, saqlanmaydi), `notify.ts` (bot xabarlari, `after()`), `cron.ts` (kunlik: vaqti o'tganlarni yakunlash + natija xabari)
- `vercel.json` cron: `/api/cron/daily` har kuni 04:00 UTC (Hobby: kuniga 1 marta). `CRON_SECRET` bo'lsa Bearer tekshiriladi
- Mavzular: `src/lib/topics.ts`; teglar har bir `scripts/build_vXX.py` dagi `TOPICS` (taxminiy, o'qituvchi tekshirsin)
- Kontent paneli (Profil → "Kontent paneli", admin va o'qituvchilar): `src/server/admin.ts`, `src/components/AdminPanel.tsx`, `/api/admin/**`. Savol matni/kalit/ball/mavzu/izoh/belgilar tahrirlanadi (tuzilish — savol turi, qismlar, harflar — o'zgarmaydi), `question_edits` tarixi, "Tekshirildi" (`verified`). Kalit yoki ball o'zgarsa `regradeExam` barcha yakunlangan urinishlarni qayta baholaydi va o'quvchilarga bot xabari boradi. Tekshiruv navbati: flags + ochiq xato xabarlari + 5+ urinishda ≤15% to'g'ri. Izoh (`explanation`) o'quvchiga faqat `verified` savolda, natija tahlili va mashq tekshiruvidan keyin ko'rinadi
- Kundalik o'qish (`src/server/daily.ts`, `src/components/Daily.tsx`): **xatolar daftari** (`notebook`: imtihon yakunlanganda (`finalize`) va kunlik testda xato savollar; ketma-ket 2 marta to'g'ri → chiqadi), **kunlik test** (`daily_tests`: Toshkent kuni bo'yicha bitta, 10 yopiq savol — daftar ≤5, zaif mavzular ≤3, qolgani tasodifiy, 7 kun takrorlanmaydi; 15 daqiqa, deadline serverda), **streak** (yakunlangan kunlik testlar ketma-ketligi), bot eslatmasi 09:00 (`users.daily_reminder`, cron; bloklaganlarda avtomatik o'chadi)
- O'qituvchi paneli (`src/server/teacher.ts`, `src/components/TeacherPanel.tsx`, `/api/teacher/**`): faqat o'z guruhlari (admin — hammasi); a'zolar, mavzular issiqlik xaritasi, o'quvchi tarixi/natijasi, Excel (`write-excel-file`, botga `sendDocument`, zaxira — GET yuklab olish), uyga vazifa (`assignments`: variant yoki mavzu+N savol; bajarilish avtomatik — yakunlangan urinish yoki `practice_log`), cron: muddatdan 1 kun oldin eslatma
- Monitoring (`src/server/monitor.ts`, `docs/operations.md`): 500/webhook/cron xatolari adminlarga (`error_log`, imzo bo'yicha 10 daqiqada 1 marta, `scrub()` maxfiylarni olib tashlaydi), kunlik hisobot cron'da (kechagi kun + voronka `events`: app_open → profile_done → exam_started → exam_finished), bot `/health`. Zaxira: `npm run db:backup` / `db:restore-check` (Neon bepul rejasida tiklash oynasi 6 soat)
- Natija PDF (`src/server/pdf.ts`, `/api/attempts/:id/pdf`): pdf-lib + Noto Sans (`assets/fonts`, OFL; `next.config.ts` outputFileTracingIncludes; subset o'chirilgan — pdf-lib xatosi). POST — botga `sendDocument`, GET — yuklab olish
- Sana kartochkalari (`src/server/cards.ts`, `src/components/Cards.tsx`, `/api/cards`, `/session`, `/check`): bazadagi chronology bandlari + 33–35 blok variantlaridan "voqea → yil" (takrorlar xesh bo'yicha birlashadi), Leitner 5 quti (1/3/7/16/35 kun), `card_progress`. Yil faqat javobdan keyin; o'quvchi yechayotgan variant kartochkalari imtihon tugaguncha yashirin
- Ota-ona hisoboti (`src/server/parents.ts`, `src/components/Parents.tsx`, `/api/parents`): o'quvchi profilda havola yaratadi (`parent_codes`, 7 kun) → ota-ona botda `/start p_KOD` (taklif kodi shart emas) → `parent_links` (≤3). Yakshanba cron'da haftalik hisobot; bot `/farzand`, `/stop`; o'quvchiga ulanish haqida xabar, profilda uzish. Javoblar yuborilmaydi
- Yutuqlar (`src/server/badges.ts` — `BADGES` ro'yxati, `src/components/Badges.tsx`, `/api/badges`, `/seen`): mavjud ma'lumotdan hisoblanadi, olingani `user_badges` ga yoziladi (qaytarib olinmaydi), yangisi bosh sahifada bir marta; profilda to'r + taraqqiyot
- Maqsadim (`src/server/goal.ts`, `src/components/Goal.tsx` — bosh sahifa kartasi + tahrir oynasi, `GET/PUT /api/me/goal`): `users.target_level` (anketadagi bilan bir xil) + `users.exam_date`. Joriy daraja = oxirgi 3 yakunlangan imtihon o'rtachasi (taxminiy), farq, haftasiga kerakli ball. Haftalik reja (Toshkent haftasi Du–Ya, `weekOf`): kunlik test 5 kun, to'liq imtihon 1 (farq >10 va ≤4 hafta bo'lsa 2), eng zaif mavzu bo'yicha 30 mashq savoli (`PracticeView topic` — mavzu darhol ochiladi)
- Imtihondan keyingi fikr (`src/server/feedback.ts`, `src/lib/feedback.ts` — belgilar, `src/components/Feedback.tsx` — `ResultView` da, faqat o'z natijasida; `GET/PUT /api/attempts/:id/feedback`): `exam_feedback` (urinishga bitta, o'zgartiriladi): 1–5 baho, belgilar, izoh. Birinchi marta baho ≤2 yoki izoh bo'lsa — adminlarga bot xabari; admin `/feedback [kun]` — o'rtacha, taqsimot, belgilar, variantlar, oxirgi izohlar
- Qayta topshirish: `compareWithPrevious` (`attempts.ts`) — `getResult.compare`: shu variantdagi oldingi yakunlangan urinish bilan ball farqi, tuzatilgan/yangi xatolar (birlik kalitlari), mavzu foizlari; natija bot xabarida ham farq. UI: `ResultView` → `CompareCard`
- Profil menyusi (`ProfileView` — `Account.tsx`): profil kartasi + "Profilingizni to'ldiring · N%" (`completion`), guruhlar O'qishim (Natijalarim, Statistika, Yutuqlar, Xatolar daftari, Sana kartochkalari), Kunlik odat, Ota-ona, Sozlamalar (Mavzu: Avtomatik/Yorug'/Qorong'i — `setThemePref`, prefs `theme`), Boshqaruv. Sahifalar `src/components/Stats.tsx` (`StatsView`, `ResultsListView`, `BadgesView`); statistika `src/server/mystats.ts` + `GET /api/me/stats` (bo'limlar test/blok/ochiq, mavzular zaifidan, o'sish, faollik; kalitsiz)
- Saqlanganlar (`src/server/saved.ts`, `src/components/Saved.tsx`, `src/lib/saved.ts` — umumiy holat, `/api/saved`, `/api/saved/check`): `QuestionView` `saveVariant` prop bilan ☆ tugma (mashq, xatolar daftari, natija va kunlik test tahlili; imtihon va kunlik test davomida yo'q). `saved_questions` (≤300). Qayta yechish ballga ta'sir qilmaydi; yechilayotgan variant savollari imtihon tugaguncha yashirin, tekshiruv 403
- Mening xabarlarim (`myReports`, `markReportsSeen`, `notifyResolved` — `src/server/reports.ts`; `src/components/Reports.tsx`; `/api/me/reports`, `/seen`): holat open → fixed (xabardan keyin savol `edited_at` bo'lsa) / reviewed. `reports.resolved_at`, `seen_at`. Yopilganda (panel yoki bot `/resolve`) o'quvchiga bot xabari, faqat bir marta
- Variant nomlari o'quvchiga "1-variant", "2-variant"… (`src/lib/variants.ts`: raqam bo'yicha tartib; klientda `vname`, serverda `variantNames(db)`); mualliflar UI'da ko'rsatilmaydi (manba JSON'da qoladi); `v07` faqat admin/o'qituvchi joylarida
- Variantlar: `src/server/exams.ts` + `GET /api/exams` (bosh sahifada tanlash, tanlov localStorage'da); mashq rejimi barcha variantlardan; `/stats` — umumiy, `/stats v08` — batafsil
- Tillar (o'zbek + rus): `src/lib/i18n.ts` — `T("o'zbekcha matn", {var})` (klient), `tr(lang, …)` (server); kalit = o'zbekcha matn, tarjimalar `src/lib/i18n-ru.ts` (`RU`), topilmasa o'zbekcha qoladi. Naqshlar (`PATTERNS`): "N-variant", "N-topshiriq", vazifa nomlari. Bir so'z turli ma'noda — kontekst: `T("Izoh|explain")`. Til: `src/lib/lang.ts` (`useLang`, `chooseLang`; prefs `lang`, bo'lmasa Telegram `language_code`), tanishtiruvda va Profil → Sozlamalar → Til; `users.language` (`PUT /api/me {language}`) — bot javoblari, bot xabarlari, PDF shu tilda; ota-ona hisoboti `parent_links.language` (ota-onaning Telegram tili). Klient har so'rovda `x-lang` yuboradi; server xato xabarlari klientda `T()` bilan tarjima qilinadi. Yangi matn qo'shsangiz — `T()` ga o'rang va `RU` ga tarjima yozing: `src/lib/i18n.test.ts` koddagi barcha `T/L/tr("…")`, `ApiError` xabarlari va `{o'zgaruvchilar}` ni tekshiradi. Kontent paneli, admin buyruqlari, o'qituvchi Excel'i — o'zbekcha. Savollar matni hozircha faqat o'zbekcha
- `src/db/variants.test.ts` — har bir variant: sxema, 55 birlik, verified=false, kalit payload'da yo'q, rasmlar bor
- Lokal PGlite socket serveri bilan `DATABASE_POOL_MAX=1` (parallel ulanishlarni aralashtiradi)
- `src/app/api/bot/route.ts` — webhook; `X-Telegram-Bot-Api-Secret-Token` ≠ `TELEGRAM_WEBHOOK_SECRET` bo'lsa 401

## Qoidalar (buzmang)
1. Kalit (`answerKey`, `correct`, `accepted`, yillar, `key_note`) hech qachon API javobiga/klientga chiqmaydi. Testlar tekshiradi. O'quvchi hozir yechayotgan variant (`src/server/guard.ts`: `activeVariants`, `assertNotActive`) mashq, daftar, saqlanganlar, kartochkalar, kunlik test tahlili, eski natija/PDF'da imtihon tugaguncha yopiq (403) — yangi kalit ko'rsatadigan yo'l qo'shsangiz, guard qo'shing (`guard.test.ts`).
2. Vaqt faqat serverda hisoblanadi; klient taymeri faqat ko'rsatish uchun.
3. Ball/daraja TAXMINIY (Rasch emas): natijada doim "Taxminiy natija" yozuvi.
4. Yangi variant = JSON (sxemaga mos) + import; kodga tegilmaydi. Barcha savollar `verified=false` dan boshlanadi.
5. Mualliflik: yozma ruxsatsiz ochiq/pullik ishga tushirmaymiz (Alijonov, Usmonov; Tilavaddinov).

## Holat
- Tayyor va production'da: backend, Mini App (iOS uslubi, tanishtiruv, bosh sahifa), bot webhook, yopiq kirish
- Pilot funksiyalari: xato xabari, /stats, guruhlar, reyting, tarix grafigi, mavzular tahlili, xatolarni ko'rish, mashq rejimi, bot xabarlari, natija kartochkasi
Savol turlari uchun `data/exams/v07.json` ga qarang. O'zbek lotin interfeys.

## Ochiq muammolar
- Barcha variantlarda `flags` bor (v07: 11 savol, v08–v15: 5–9 tadan; kalit shubhalari, manba imlo xatolari) — o'qituvchi tekshiruvi kerak
- v12, v13 muallifi noma'lum; v15 xaritasida 'Tilavaddinov' suv belgisi; v15 ballari manbada yo'q (standart ballar)
- Q17 xaritasida "@tarixplaton" suv belgisi — almashtirish kerak
- Daraja chegaralari va maks. ball qoidasi rasmiy tasdiqlanmagan
Qo'shimcha hujjatlar: claude.ai "Daraja" Project (01–06 hujjatlar).
