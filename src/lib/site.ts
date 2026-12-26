import type { LegalLang } from "./legal";

/**
 * Ochiq sayt ("/") matnlari, uz + ru. Mahsulotda bor narsalargina yoziladi; raqam va va'da qo'shsangiz — haqiqatini tekshiring.
 * Ekranlar `public/site/*.jpg` — ilovaning o'zi, namunaviy ma'lumot bilan (390×844).
 */
/** Ochiq to'liq variantlar soni (kamida shuncha — site.test.ts tekshiradi). */
export const VARIANTS = 55;

export const TRY_EVENTS = [
  { id: "panipat", year: 1526, uz: "Boburning Panipat jangidagi g'alabasi", ru: "Победа Бабура в битве при Панипате" },
  { id: "parvon", year: 1221, uz: "Jaloliddin Manguberdining Parvon jangidagi g'alabasi", ru: "Победа Джалалиддина Мангуберди в битве при Парване" },
  { id: "temur", year: 1370, uz: "Amir Temurning hokimiyatga kelishi", ru: "Приход к власти Амира Темура" },
  { id: "qoqon", year: 1876, uz: "Qo'qon xonligining tugatilishi", ru: "Ликвидация Кокандского ханства" },
] as const;

const uz = {
  nav: { exam: "Imtihon", weekly: "Rasch Mock", centers: "Markazlar uchun", faq: "Savollar" },
  open: "Telegram'da ochish",
  hero: {
    title: "Tarixdan milliy sertifikatga tayyorlaning",
    text: "Haqiqiy imtihondagidek 45 ta topshiriqni 90 daqiqada yeching. Yakunda taxminiy ball, darajangiz va har bir xatoning to'g'ri javobi chiqadi.",
    note: "Bepul. Telegram akkauntingiz yetarli, ro'yxatdan o'tish bir daqiqa oladi.",
    alt: "Daraja Mock ilovasi: joriy daraja, maqsad va bugungi reja",
  },
  tryIt: {
    title: "Bitta savolni hozir sinab ko'ring",
    ask: "Bu voqealarning qaysi biri eng oldin bo'lgan?",
    right: "To'g'ri, Parvon jangi 1221-yilda bo'lgan.",
    wrong: "Eng oldingisi Parvon jangi, 1221-yil.",
    more: "Imtihonda xronologiya topshiriqlari shunday bo'ladi. Yillarni ilovadagi sana kartochkalari bilan yodlaysiz.",
    again: "Qaytadan",
  },
  exam: {
    title: "Imtihondan keyin nima qilishni bilib chiqasiz",
    items: [
      { img: "exam", h: "Haqiqiy format", p: `${VARIANTS} ta to'liq variant: test, moslashtirish, xarita, xronologiya va ochiq savollar. Vaqt imtihondagidek boradi, javoblar o'zi saqlanadi.`, alt: "Imtihon savoli va taymer" },
      { img: "result", h: "Ball, daraja va xatolar", p: "Natijada mavzular bo'yicha foiz, xato qilgan savollaringiz va to'g'ri javoblari turadi. Shu variantni qayta yechsangiz, farqi ko'rinadi.", alt: "Imtihon natijasi: 75 balldan 59,8 va B daraja" },
      { img: "rating", h: "Har kuni kirishga sabab", p: "10 savollik kunlik test, xatolar daftari va sana kartochkalari. Mashq uchun tanga olasiz, reytingda o'rningiz ko'tariladi.", alt: "Haftalik reyting" },
    ],
    sample: "Ekranlar ilovaning o'zidan, ism va natijalar namuna.",
  },
  weekly: {
    title: "Haftalik Rasch Mock",
    text: "Hamma bir vaqtda topshiradigan jonli imtihon. Ball qiyin savollarni hisobga oladigan Rasch modeli bo'yicha chiqadi, qatnashchilar orasidagi o'rningiz ham ko'rinadi.",
    steps: [["Ro'yxat", "Sana va narxni ilovada ko'rasiz, to'lovdan keyin kalit olasiz."], ["Jonli imtihon", "Belgilangan vaqtda kalit bilan kirasiz. Test hamma uchun birga tugaydi."], ["Natija", "Ball, daraja, o'rin va xatolar tahlili botga keladi."]],
    per: "bir marta qatnashish",
    terms: "Joriy narx. Har bir imtihonning aniq narxi to'lovdan oldin ko'rsatiladi. Boshlanishidan oldin voz kechsangiz, to'liq summa qaytariladi.",
    offer: "Oferta shartlari",
  },
  centers: {
    title: "O'quv markaz va ustozlar uchun",
    text: "Guruhingizni havola orqali qo'shing, natijalar o'zi yig'iladi.",
    items: [["Guruh natijalari", "Kim necha ball olgani va qaysi mavzu butun guruhga qiyinligi bitta jadvalda."], ["Uyga vazifa", "Variant yoki mavzu berasiz, kim bajarganini ilova belgilaydi."], ["Excel hisobot", "Guruh natijalarini bitta tugma bilan yuklab olasiz."], ["Ota-onaga hisobot", "O'quvchi ruxsat bersa, ota-onasiga har hafta qisqa hisobot boradi."]],
    cta: "Hamkorlik uchun yozish",
  },
  faqTitle: "Ko'p so'raladigan savollar",
  faq: [
    ["Bu rasmiy imtihonmi?", "Yo'q. Daraja Mock mustaqil tayyorgarlik xizmati, milliy sertifikat bermaydi. Ball va daraja taxminiy, ular tayyorgarligingizni ko'rsatadi."],
    ["Nima bepul, nima pullik?", "To'liq variantlar, mashq, kunlik test, kartochkalar va natijalar tahlili bepul. Faqat Haftalik Rasch Mock'da qatnashish pullik."],
    ["Telefonga biror narsa o'rnatish kerakmi?", "Yo'q, ilova Telegram ichida ochiladi. Kompyuterdagi Telegram'da ham ishlaydi."],
    ["Internet uzilib qolsa-chi?", "Saqlangan javoblar o'chmaydi, qayta kirib davom ettirasiz. Lekin vaqt to'xtamaydi."],
    ["Rus tilida bormi?", "Ha. Ilova ham, savollar ham o'zbek va rus tilida."],
  ],
  end: { title: "Birinchi natijangizni bugun biling", text: "10 ta savoldan iborat qisqa diagnostika 8 daqiqa oladi." },
};
type Site = typeof uz;

const ru: Site = {
  nav: { exam: "Экзамен", weekly: "Rasch Mock", centers: "Для центров", faq: "Вопросы" },
  open: "Открыть в Telegram",
  hero: {
    title: "Подготовьтесь к национальному сертификату по истории",
    text: "Решайте 45 заданий за 90 минут, как на настоящем экзамене. В конце вы увидите примерный балл, свой уровень и правильный ответ к каждой ошибке.",
    note: "Бесплатно. Нужен только Telegram, регистрация занимает минуту.",
    alt: "Приложение Daraja Mock: текущий уровень, цель и план на сегодня",
  },
  tryIt: {
    title: "Попробуйте один вопрос прямо сейчас",
    ask: "Какое из этих событий произошло раньше всех?",
    right: "Верно, битва при Парване была в 1221 году.",
    wrong: "Раньше всех была битва при Парване, 1221 год.",
    more: "Так выглядят задания на хронологию. Годы вы запомните с карточками дат в приложении.",
    again: "Ещё раз",
  },
  exam: {
    title: "После экзамена вы знаете, что делать дальше",
    items: [
      { img: "exam", h: "Настоящий формат", p: `Полных вариантов: ${VARIANTS}. Тесты, соответствия, карты, хронология и открытые вопросы. Время идёт как на экзамене, ответы сохраняются сами.`, alt: "Вопрос экзамена и таймер" },
      { img: "result", h: "Балл, уровень и ошибки", p: "В результате видны проценты по темам, вопросы с ошибками и правильные ответы. Решите вариант ещё раз, и приложение покажет разницу.", alt: "Результат экзамена: 59,8 из 75, уровень B" },
      { img: "rating", h: "Повод заходить каждый день", p: "Ежедневный тест из 10 вопросов, тетрадь ошибок и карточки с датами. За практику вы получаете монеты и поднимаетесь в рейтинге.", alt: "Недельный рейтинг" },
    ],
    sample: "Экраны из самого приложения, имена и результаты для примера.",
  },
  weekly: {
    title: "Недельный Rasch Mock",
    text: "Живой экзамен, который все сдают одновременно. Балл считается по модели Раша с учётом сложности вопросов, и вы видите своё место среди участников.",
    steps: [["Запись", "Дату и цену вы видите в приложении, после оплаты получаете ключ."], ["Живой экзамен", "Входите по ключу в назначенное время. Тест заканчивается у всех одновременно."], ["Результат", "Балл, уровень, место и разбор ошибок приходят в бот."]],
    per: "одно участие",
    terms: "Текущая цена. Точная цена каждого экзамена показана до оплаты. При отказе до начала возвращается вся сумма.",
    offer: "Условия оферты",
  },
  centers: {
    title: "Учебным центрам и учителям",
    text: "Добавьте группу по ссылке, результаты соберутся сами.",
    items: [["Результаты группы", "Кто сколько набрал и какая тема трудна всей группе, в одной таблице."], ["Домашнее задание", "Вы задаёте вариант или тему, приложение отмечает, кто выполнил."], ["Отчёт в Excel", "Результаты группы скачиваются одной кнопкой."], ["Отчёт родителям", "Если ученик разрешит, родители каждую неделю получают короткий отчёт."]],
    cta: "Написать о сотрудничестве",
  },
  faqTitle: "Частые вопросы",
  faq: [
    ["Это официальный экзамен?", "Нет. Daraja Mock является независимым сервисом подготовки и не выдаёт национальный сертификат. Балл и уровень примерные, они показывают вашу подготовку."],
    ["Что бесплатно, а что платно?", "Полные варианты, практика, ежедневный тест, карточки и разбор результатов бесплатны. Платное только участие в Недельном Rasch Mock."],
    ["Нужно ли что-то устанавливать?", "Нет, приложение открывается внутри Telegram. В Telegram на компьютере тоже работает."],
    ["А если пропадёт интернет?", "Сохранённые ответы не исчезнут, вы вернётесь и продолжите. Но время не останавливается."],
    ["Есть ли русский язык?", "Да. И приложение, и вопросы доступны на узбекском и русском."],
  ],
  end: { title: "Узнайте свой первый результат сегодня", text: "Короткая диагностика из 10 вопросов занимает 8 минут." },
};
export const siteText = (lang: LegalLang): Site => (lang === "ru" ? ru : uz);
