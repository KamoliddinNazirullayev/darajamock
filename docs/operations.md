# DARAJA — operatsion qo'llanma

## Monitoring
- **Server xatosi** (API 500, bot webhook, cron) → adminlarga (`ADMIN_TELEGRAM_IDS`) bot xabari: route, xato turi, qisqa matn, vaqt.
  Bir xil xato (imzo) **10 daqiqada bir martadan** ko'p yuborilmaydi (`error_log.notified_at`, instansiyalar orasida ham).
  Token, initData, baza manzili, o'quvchi javoblari xabarga yozilmaydi (`scrub()`).
- **Kunlik hisobot** — har kuni 09:00 (Toshkent) cron bilan: kechagi yangi foydalanuvchilar, profil to'ldirganlar,
  imtihonlar, o'rtacha ball, ochiq "Xato bor" xabarlari, server xatolari va voronka
  (ochgan → profil → boshlagan → yakunlagan, noyob foydalanuvchilar).
- **`/health`** (botda, faqat admin): baza ulanishi va kechikishi, oxirgi cron, webhook navbati va oxirgi xato, 24 soatdagi xatolar.

## Zaxira va tiklash
### Neon'ning o'zi
- **Bepul rejada tiklash oynasi atigi 6 soat** (instant restore / point-in-time, root branch). Launch — 7 kungacha, Scale — 30 kungacha.
  Manba: https://neon.com/docs/postgres/backup-restore/history-window
- Bepul rejada **1 ta qo'lda snapshot** bor: muhim o'zgarishdan oldin Neon Console → Backup & Restore → snapshot oling.
  Manba: https://neon.com/docs/postgres/backup-restore/backups
- Xato aniqlansa (6 soat ichida): Neon Console → Backup & Restore → vaqtni tanlang → **avval yangi branch'ga tiklab tekshiring**,
  keyin asosiy branch'ni tiklang. Vercel'dagi `DATABASE_URL` o'zgarmaydi (bir xil branch).

### O'zimizning zaxira (6 soatdan uzoqroq saqlash uchun)
```bash
DATABASE_URL_UNPOOLED='postgresql://...' npm run db:backup        # backups/daraja-<vaqt>.json
npm run db:restore-check -- backups/daraja-<vaqt>.json             # xotiradagi PGlite'ga tiklab, qatorlar sonini solishtiradi
```
- Fayl shaxsiy ma'lumotga ega (ism, telegram id, javoblar): **repoga qo'shilmaydi** (`backups/` .gitignore'da), shifrlangan joyda saqlang.
- Haqiqiy tiklash (favqulodda): yangi Neon branch → `npm run db:migrate` → har jadval uchun
  `insert into t select * from json_populate_recordset(null::t, <json>)` (`scripts/restore-check.ts` dagi `restoreInto` bilan bir xil tartib),
  so'ng `select setval(pg_get_serial_sequence('t','id'), max(id)) from t` serial jadvallar uchun.

### Haftalik avtomatik zaxira (ixtiyoriy, hozir o'chiq)
`docs/backup-workflow.example.yml` — tayyor namuna (repoga workflow sifatida qo'shilmagan). Yoqish uchun:
0. Faylni `.github/workflows/backup.yml` ga ko'chiring (GitHub saytida *Add file* orqali yoki o'zingizning git'ingiz bilan).
1. GitHub → Settings → Secrets → Actions → **`BACKUP_DATABASE_URL`** (Neon'ning *unpooled* manzili; iloji bo'lsa faqat o'qish huquqli rol).
2. Workflow'dagi `schedule` qatorini izohdan chiqaring.
Natija 14 kun saqlanadigan Actions artefakti sifatida yuklanadi (repoga emas). Repo ochiq bo'lsa, artefaktlarni ko'rish huquqiga e'tibor bering.

## Muhit o'zgaruvchilari (monitoring uchun yangilari yo'q)
`ADMIN_TELEGRAM_IDS` — xabarlar shu ID'larga boradi. `CRON_SECRET` — ixtiyoriy (cron himoyasi).
