/**
 * CustDev (foydalanuvchilar bilan suhbat) — segmentlar va savollar. Asoschi paneli → "CustDev ro'yxati" Excel'i shundan quriladi.
 * Savollar o'tmishdagi haqiqiy xatti-harakat haqida ("oxirgi marta qachon…"), kelajak va'dalari haqida emas.
 */
export type Segment = "active" | "once" | "start" | "teacher";

export const SEGMENTS: Record<Segment, { label: string; rule: string; goal: string; quota: number }> = {
  active: {
    label: "1. Faol foydalanuvchilar",
    rule: "2+ yakunlangan imtihon (oddiy yoki haftalik mock) yoki 3+ faol kun",
    goal: "Mahsulotga munosabat va qaytib kelish sabablari",
    quota: 4,
  },
  once: {
    label: "2. Bir marta sinab ko'rganlar",
    rule: "Imtihon, diagnostika, kunlik test yoki mashqni boshlagan, lekin faol emas",
    goal: "Nima sababdan davom ettirmagani",
    quota: 4,
  },
  start: {
    label: "3. Faqat start bosganlar",
    rule: "Botga yoki ilovaga kirgan, lekin birorta test boshlamagan",
    goal: "Birinchi foydalanishdagi to'siqlar",
    quota: 4,
  },
  teacher: {
    label: "4. Ustozlar",
    rule: "Guruhga o'qituvchi sifatida biriktirilgan yoki anketada \"O'qituvchi\"",
    goal: "O'quvchilarni tayyorlashda platformadan qanday foydalanish mumkin",
    quota: 3,
  },
};

/** Segmentni aniqlash: o'qituvchi > faol > bir marta > faqat start. */
export function segmentOf(u: { teacher: boolean; exams: number; mocks: number; tried: boolean; days: number }): Segment {
  if (u.teacher) return "teacher";
  if (u.exams + u.mocks >= 2 || u.days >= 3) return "active";
  if (u.tried || u.exams + u.mocks > 0) return "once";
  return "start";
}

export const DIRECTIONS = ["Kirish", "Auditoriya", "Muammo", "Hozirgi yechim", "Mahsulot tajribasi", "Talab", "Yakun"] as const;
type Q = { dir: (typeof DIRECTIONS)[number]; q: string; why: string };

/** Hamma o'quvchi segmentlariga (1–3) umumiy savollar. */
const COMMON_START: Q[] = [
  { dir: "Kirish", q: "Vaqt ajratganingiz uchun rahmat. Suhbat 20–25 daqiqa. To'g'ri yoki noto'g'ri javob yo'q — bizga sizning haqiqiy tajribangiz kerak. Yozib olsam maylimi?", why: "Ruxsat va ishonch" },
  { dir: "Auditoriya", q: "O'zingiz haqingizda qisqacha: nechanchi sinf yoki kursdasiz, qayerda o'qiysiz?", why: "Kim foydalanyapti" },
  { dir: "Auditoriya", q: "Milliy sertifikatni qachon topshirmoqchisiz va qaysi daraja kerak? Nima uchun aynan shu daraja?", why: "Maqsad va muddat — motivatsiya kuchi" },
  { dir: "Auditoriya", q: "Tarixdan tashqari yana qaysi fanlarga tayyorlanyapsiz?", why: "Raqobatdagi vaqt va boshqa fanlarga talab" },
  { dir: "Muammo", q: "Tarixga tayyorlanishda eng qiyin narsa nima? Oxirgi marta shunga qachon duch keldingiz — o'sha vaziyatni aytib bering.", why: "Asosiy og'riq (aniq misol bilan)" },
  { dir: "Muammo", q: "Qaysi mavzu yoki topshiriq turi (test, moslashtirish, ochiq savol) sizga eng ko'p ball yo'qotadi? Buni qanday bilasiz?", why: "Zaif joyni o'zi biladimi" },
  { dir: "Muammo", q: "Darajangizni hozir qanday bilasiz? Oxirgi marta qachon va qayerda tekshirdingiz?", why: "O'z darajasini bilish muammosi" },
  { dir: "Hozirgi yechim", q: "Hozir qanday tayyorlanyapsiz? Odatiy bir haftangizni boshidan oxirigacha aytib bering.", why: "Haqiqiy jarayon" },
  { dir: "Hozirgi yechim", q: "Qaysi kitob, Telegram kanal, ilova, repetitor yoki o'quv markazdan foydalanasiz? Har biriga oyiga qancha pul va vaqt ketadi?", why: "Raqobatchilar va to'lov tayyorligi" },
  { dir: "Hozirgi yechim", q: "Ulardan nimasi yoqadi, nimasi yetishmaydi?", why: "Bo'shliq — bizning imkoniyat" },
  { dir: "Hozirgi yechim", q: "Sinov (mock) imtihonini oxirgi marta qayerda topshirgansiz? Natijasidan keyin nima qildingiz?", why: "Mock'dan keyingi xatti-harakat" },
];

const COMMON_END: Q[] = [
  { dir: "Yakun", q: "Biz so'ramagan, lekin muhim deb bilgan narsa bormi?", why: "Kutilmagan topilmalar" },
  { dir: "Yakun", q: "Tanishlaringiz orasida yana kim bilan gaplashishimiz kerak?", why: "Keyingi suhbatdoshlar" },
  { dir: "Yakun", q: "Yangi funksiyalarni birinchilardan bo'lib sinab ko'rishga rozimisiz?", why: "Beta guruh" },
];

export const QUESTIONS: Record<Segment, Q[]> = {
  active: [
    ...COMMON_START,
    { dir: "Mahsulot tajribasi", q: "Daraja Mock haqida qayerdan eshitdingiz? Birinchi marta nima kutib kirgan edingiz?", why: "Kanal va kutilma" },
    { dir: "Mahsulot tajribasi", q: "Oxirgi marta ilovaga kirganingizda nima qildingiz? Ko'rsatib bera olasizmi?", why: "Haqiqiy foydalanish" },
    { dir: "Mahsulot tajribasi", q: "Qaysi bo'limlardan ko'p foydalanasiz: to'liq imtihon, kunlik test, mashq, xatolar daftari, kartochkalar, diagnostika?", why: "Qiymat qayerda" },
    { dir: "Mahsulot tajribasi", q: "Nima sababdan qaytib kelyapsiz? Qaysi bo'lim bo'lmasa, ishlatmay qo'yardingiz?", why: "Asosiy qiymat (retention sababi)" },
    { dir: "Mahsulot tajribasi", q: "Natija va taxminiy ballga qanchalik ishonasiz? Natijadan keyin nima qilasiz?", why: "Ballga ishonch" },
    { dir: "Mahsulot tajribasi", q: "Nima noqulay, tushunarsiz yoki zerikarli bo'ldi? Savollarda xato yoki noto'g'ri javob uchradimi?", why: "Ishqalanish va kontent sifati" },
    { dir: "Mahsulot tajribasi", q: "Do'stlaringizga tavsiya qilganmisiz? Nima deb aytdingiz?", why: "Tavsiya va so'zlar" },
    { dir: "Talab", q: "Tayyorgarlik uchun oxirgi marta nimaga pul to'lagansiz? Qancha va nima uchun aynan shunga?", why: "To'lov tayyorligi (o'tmish)" },
    { dir: "Talab", q: "Haftalik jonli mock (hamma bir vaqtda, Rasch bo'yicha baho) qatnashganmisiz yoki qatnashardingizmi? Nima uchun?", why: "Pullik mock'ka talab" },
    { dir: "Talab", q: "Ertadan Daraja Mock yopilsa, o'rniga nimani ishlatardingiz?", why: "Haqiqiy alternativa" },
    ...COMMON_END,
  ],
  once: [
    ...COMMON_START,
    { dir: "Mahsulot tajribasi", q: "Daraja Mock'ga birinchi kirganingizni eslang: qayerdan bildingiz, nima uchun kirdingiz?", why: "Kanal va kutilma" },
    { dir: "Mahsulot tajribasi", q: "Ichkarida nima qildingiz? Test yoki diagnostikadan keyin nima bo'ldi?", why: "Birinchi tajriba" },
    { dir: "Mahsulot tajribasi", q: "Natija sizga tushunarli bo'ldimi? Keyin nima qilish kerakligini bildingizmi?", why: "Keyingi qadam aniqmi" },
    { dir: "Mahsulot tajribasi", q: "Nima uchun qaytib kirmadingiz? (unutdim, vaqt yo'q, foydasiz tuyuldi, boshqa vosita bor, qiyin edi…) Aniq sababni aytib bering.", why: "Ketish sababi" },
    { dir: "Mahsulot tajribasi", q: "Botdan kelgan xabarlar (natija, eslatma) foydali bo'ldimi yoki bezovta qildimi?", why: "Qaytarish kanali" },
    { dir: "Talab", q: "Hozir tayyorgarlikni qayerda davom ettiryapsiz? U yerda sizni nima ushlab turibdi?", why: "Raqobatchining kuchi" },
    { dir: "Talab", q: "Nima o'zgarsa, qaytib kirgan bo'lardingiz? Oxirgi marta biror ilovaga nima sababdan qaytgansiz?", why: "Qaytish triggeri" },
    ...COMMON_END,
  ],
  start: [
    ...COMMON_START,
    { dir: "Mahsulot tajribasi", q: "Botni qayerdan topdingiz va nima kutib kirgan edingiz?", why: "Kanal va kutilma" },
    { dir: "Mahsulot tajribasi", q: "Botni ochgandan keyin nima bo'ldi? Qayerda to'xtadingiz? (ilovani ochmadim, ro'yxatdan o'tish, tushunmadim, vaqt yo'q edi…)", why: "Birinchi to'siq" },
    { dir: "Mahsulot tajribasi", q: "Ro'yxatdan o'tish va anketa uzun yoki qiyin tuyuldimi? Qaysi savol ortiqcha edi?", why: "Onboarding ishqalanishi" },
    { dir: "Mahsulot tajribasi", q: "90 daqiqalik to'liq imtihon sizni qaytardimi? 5–10 daqiqalik qisqa test bilan boshlashni afzal ko'rasizmi?", why: "Kirish formati" },
    { dir: "Talab", q: "Hozir 5 daqiqa vaqtingiz bo'lsa, ilovada birinchi nimani sinab ko'rgan bo'lardingiz?", why: "Birinchi qiymat nima bo'lishi kerak" },
    ...COMMON_END,
  ],
  teacher: [
    { dir: "Kirish", q: "Vaqt ajratganingiz uchun rahmat. Suhbat 25–30 daqiqa. Bizga o'quvchilar bilan ishlashdagi haqiqiy tajribangiz kerak. Yozib olsam maylimi?", why: "Ruxsat va ishonch" },
    { dir: "Auditoriya", q: "Nechta o'quvchi tayyorlaysiz va qayerda: o'quv markaz, maktab, individual? Guruhlar qanday hajmda?", why: "B2B hajmi" },
    { dir: "Auditoriya", q: "O'quvchilaringiz asosan qaysi darajani maqsad qiladi va qachon topshiradi?", why: "Auditoriya profili" },
    { dir: "Muammo", q: "O'quvchilarni milliy sertifikatga tayyorlashdagi eng katta muammo nima? Oxirgi misolni aytib bering.", why: "Asosiy og'riq" },
    { dir: "Muammo", q: "O'quvchilarning darajasini qanday bilasiz? Kim tayyor, kim orqada ekanini qanday aniqlaysiz?", why: "Monitoring muammosi" },
    { dir: "Hozirgi yechim", q: "Hozir mock va testlarni qanday o'tkazasiz: qog'oz, Telegram test, boshqa platforma? Tayyorlash, tekshirish va tahlilga qancha vaqt ketadi?", why: "Hozirgi jarayon va vaqt xarajati" },
    { dir: "Hozirgi yechim", q: "Ota-onalarga natija haqida qanday xabar berasiz? Qancha vaqt oladi?", why: "Hisobot ehtiyoji" },
    { dir: "Hozirgi yechim", q: "Test bazasini qayerdan olasiz? Kalitlardagi xatolar muammo bo'ladimi?", why: "Kontent ehtiyoji" },
    { dir: "Mahsulot tajribasi", q: "Daraja Mock'dagi guruh va o'qituvchi panelini ishlatib ko'rdingizmi? Oxirgi marta nima qildingiz?", why: "Haqiqiy foydalanish" },
    { dir: "Mahsulot tajribasi", q: "Guruh natijalari, mavzular issiqlik xaritasi, uyga vazifa, Excel — qaysi biri foydali bo'ldi, qaysi biri keraksiz?", why: "Qiymat qayerda" },
    { dir: "Mahsulot tajribasi", q: "Nima noqulay yoki yetishmadi?", why: "Ishqalanish" },
    { dir: "Talab", q: "Qanday imkoniyat bo'lsa, butun guruhingizni platformaga olib kelardingiz?", why: "B2B talab" },
    { dir: "Talab", q: "Hozir o'quvchilar uchun qaysi xizmat yoki materialga pul to'laysiz (markaz yoki o'zingiz)? Qancha?", why: "To'lov tayyorligi (o'tmish)" },
    { dir: "Talab", q: "Haftalik jonli mock (Rasch bo'yicha) o'quvchilaringiz uchun foydali bo'larmidi? Ular to'larmidi yoki markaz to'larmidi?", why: "Kim to'laydi" },
    { dir: "Yakun", q: "Biz so'ramagan, lekin muhim narsa bormi? Yana qaysi ustozlar bilan gaplashishimiz kerak?", why: "Keyingi suhbatdoshlar" },
  ],
};

/** Suhbat qoidalari (Xulosa varag'ida). */
export const TIPS = [
  "Har segmentdan tavsiya etilgan sonda suhbat: 4 faol, 4 bir marta sinagan, 4 faqat start, 3 ustoz (jami 15).",
  "Suhbatdoshni ro'yxatdan oxirgi faolligi yaqinroq bo'lganlardan tanlang — ular tajribani yaxshiroq eslaydi.",
  "Kelajak haqida emas, o'tmish haqida so'rang: \"oxirgi marta qachon…\", \"aytib bering…\". \"Foydalanardingizmi?\" savoliga \"ha\" javobi hech narsa bermaydi.",
  "Mahsulotni sotmang va tushuntirmang. Ko'proq tinglang, \"nima uchun?\" deb qayta so'rang.",
  "Har suhbatdan keyin \"Suhbatlar\" varag'iga 3 ta asosiy topilma va bitta iqtibos yozing.",
  "Username bo'lmasa, Telegram ID orqali faqat bot xabari bilan bog'lanish mumkin (Boshqaruv → Xabar yuborish).",
];

/**
 * Faol foydalanuvchilar bilan suhbat: CJM (mijoz yo'li) ketma-ketligidagi savollar. Excel'da odamlar qatorlarda,
 * bosqich va savollar ustunlarda ("Faol — CJM" varag'i); `star` — vaqt kam bo'lsa ham albatta so'raladi.
 */
export type CjmQuestion = { q: string; more: string; why: string; star?: boolean };
export const CJM: Array<{ stage: string; color: string; questions: CjmQuestion[] }> = [
  { stage: "1. Ehtiyoj", color: "#DCE8FF", questions: [
    { q: "Tarixdan sertifikat olishga qachon va nima sababdan qaror qildingiz?", more: "O'sha kuni nima bo'lgan edi? Kim ta'sir qildi?", why: "Tayyorgarlikni nima boshlab beradi" },
    { q: "Tayyorgarlikda eng qiynalgan paytingizni aytib bering. Oxirgi marta qachon bo'ldi?", more: "O'shanda nima qildingiz? Hal bo'ldimi?", why: "Asosiy og'riq, aniq misol bilan", star: true },
  ] },
  { stage: "2. Izlash", color: "#D9F2EE", questions: [
    { q: "Bizgacha qanday tayyorlangansiz? Nimalarni sinab ko'rgansiz?", more: "Qaysi biri yoqdi? Qaysi birini tashlab yubordingiz, nega?", why: "Raqobatchilar va ularning kamchiligi" },
    { q: "Daraja Mock'ni qayerdan bildingiz? Ochishga nima turtki bo'ldi?", more: "Nima kutib kirgan edingiz?", why: "Ishlaydigan kanal va kutilma" },
  ] },
  { stage: "3. Birinchi kirish", color: "#FFF1CC", questions: [
    { q: "Birinchi marta kirgan kuningizni eslang: nima qildingiz, qadam-baqadam?", more: "Birinchi bo'lib nimani bosdingiz?", why: "Haqiqiy birinchi yo'l" },
    { q: "Qayerda to'xtab qoldingiz yoki tushunmadingiz?", more: "Qanday davom ettirdingiz? Birovdan so'radingizmi?", why: "Kirishdagi to'siqlar" },
  ] },
  { stage: "4. Birinchi natija", color: "#FFE3D1", questions: [
    { q: "Birinchi test natijasini ko'rganda nima his qildingiz? Keyin nima qildingiz?", more: "Natijani kimgadir ko'rsatdingizmi?", why: "Birinchi «voy» lahzasi bormi", star: true },
    { q: "Chiqqan ball va darajaga ishondingizmi? Nimaga qarab?", more: "Boshqa joydagi natijangiz bilan solishtirganmisiz?", why: "Ballga ishonch" },
  ] },
  { stage: "5. Odat", color: "#E6DEFA", questions: [
    { q: "Oxirgi marta qachon kirdingiz va aynan nima qildingiz? Ko'rsatib bera olasizmi?", more: "Kirishingizga nima sabab bo'ldi: eslatma, vaqt, dars?", why: "Haqiqiy foydalanish va turtki" },
    { q: "Nima sizni qayta-qayta qaytaryapti? Qaysi bo'lim yo'qolsa, ishlatmay qo'yardingiz?", more: "Kirmay qo'ygan haftangiz bo'lganmi? Nega?", why: "Asosiy qiymat", star: true },
    { q: "Tanga va reytingga oxirgi marta qachon qaradingiz? Tanga uchun ataylab biror narsa qilganmisiz?", more: "Tanga bo'lmaganda ham shuni qilarmidingiz?", why: "Tanga haqiqatan ushlab turibdimi", star: true },
    { q: "Yig'gan tangalaringizni nimaga ishlatmoqchisiz? Bozorni ochib ko'rganmisiz?", more: "Qaysi sovg'aga qaradingiz? Yetib olaman deb o'ylaysizmi?", why: "Tangadan kutilma va Bozor sovg'alarining kuchi" },
  ] },
  { stage: "6. O'sish", color: "#DDF3D8", questions: [
    { q: "Daraja Mock'dan keyin tayyorgarligingizda nima o'zgardi? Bitta misol ayting.", more: "Buni qayerdan bildingiz: ball, mavzu, ishonch?", why: "Haqiqiy foyda" },
    { q: "Nima yetishmayapti yoki jahlingizni chiqaradi? Oxirgi holatni aytib bering.", more: "O'shanda o'rniga nimani ishlatdingiz?", why: "Keyingi tuzatish va funksiyalar", star: true },
  ] },
  { stage: "7. To'lov", color: "#FFD9E1", questions: [
    { q: "Tayyorgarlik uchun oxirgi marta nimaga pul to'ladingiz? Qancha?", more: "Pulni kim to'ladi: o'zingiz yoki ota-onangiz? Nega aynan shunga?", why: "To'lovga tayyorlik, real xarajat", star: true },
    { q: "Pullik mock'ni ko'rganmisiz yoki qatnashganmisiz? Qaroringizga nima ta'sir qildi?", more: "Narx, vaqt, ishonch: qaysi biri hal qildi?", why: "Pullik mock'dagi to'siq" },
  ] },
  { stage: "8. Tavsiya", color: "#E3E6EC", questions: [
    { q: "Kimgadir Daraja Mock haqida aytganmisiz? Aynan nima dedingiz?", more: "U kirdimi? Nima deb javob berdi?", why: "Reklama uchun tayyor so'zlar" },
    { q: "Yana kim bilan gaplashsak bo'ladi? Biz so'ramagan muhim narsa bormi?", more: "Telegram manzilini bera olasizmi?", why: "Keyingi suhbatdosh" },
  ] },
];
