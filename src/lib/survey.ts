/**
 * Bot orqali so'rovnomalar (marketing tadqiqoti). Savollar shu yerda (kodda) — admin tahrirlash oynasi hozircha yo'q.
 * O'quvchi bot xabaridagi tugma orqali to'g'ridan-to'g'ri ochadi (`/exam?survey=<id>`), savollar birma-bir.
 * Javoblar Telegram ID ga bog'langan — o'quvchiga "maxfiy" deb yoziladi (anonim EMAS).
 * Matnlar ikki tilda shu faylda (`ru`), i18n lug'atiga kirmaydi.
 */
export type SurveyText = { uz: string; ru: string };
export type SurveyOption = { id: string; text: SurveyText; /** tanlansa qisqa matn maydoni chiqadi ("Boshqa") */ other?: boolean };
export type SurveyQuestion = { id: string; text: SurveyText; options: SurveyOption[] };
export type Survey = { id: string; title: SurveyText; intro: SurveyText; active: boolean; questions: SurveyQuestion[] };
/** Saqlangan javob: tanlangan variant va "Boshqa" matni. */
export type SurveyAnswer = { o: string; other?: string };

export const OTHER_MAX = 200;

const t = (uz: string, ru: string): SurveyText => ({ uz, ru });
const o = (id: string, uz: string, ru: string, other = false): SurveyOption => ({ id, text: t(uz, ru), ...(other ? { other: true } : {}) });

export const SURVEYS: Survey[] = [
  {
    id: "research-2026-12",
    active: true,
    title: t("Daraja Mock so'rovnomasi", "Опрос Daraja Mock"),
    intro: t(
      "11 ta qisqa savol, taxminan 3 daqiqa. Javoblaringiz maxfiy — faqat Daraja Mock jamoasi ichida tahlil qilinadi va hech kimga ko'rsatilmaydi.",
      "11 коротких вопросов, примерно 3 минуты. Ваши ответы конфиденциальны — анализируются только внутри команды Daraja Mock и никому не показываются.",
    ),
    questions: [
      {
        id: "q1",
        text: t("Hozirgi holatingiz qaysi biriga mos keladi?", "Что лучше всего описывает вас сейчас?"),
        options: [
          o("g9", "9-sinf o‘quvchisiman", "Ученик 9 класса"),
          o("g10", "10-sinf o‘quvchisiman", "Ученик 10 класса"),
          o("g11", "11-sinf o‘quvchisiman", "Ученик 11 класса"),
          o("abit", "Abituriyentman", "Абитуриент"),
          o("student", "Universitet talabasiman", "Студент университета"),
          o("teacher", "Tarix fanidan o‘qituvchiman", "Учитель истории"),
          o("other", "Boshqa", "Другое", true),
        ],
      },
      {
        id: "q2",
        text: t("Daraja Mock botini qayerdan eshitgansiz?", "Откуда вы узнали о боте Daraja Mock?"),
        options: [
          o("tg_channels", "Telegram kanallardan", "Из Telegram-каналов"),
          o("tg_ads", "Telegram Ads reklamasi orqali", "Через рекламу Telegram Ads"),
          o("instagram", "Instagram orqali", "Через Instagram"),
          o("friends", "Do‘stlarim yoki tanishlarim tavsiyasi orqali", "По рекомендации друзей или знакомых"),
          o("teacher", "O‘qituvchim tavsiyasi orqali", "По рекомендации учителя"),
          o("other_platform", "Boshqa Telegram bot yoki platformadan", "Из другого Telegram-бота или платформы"),
          o("search", "Internet qidiruvi orqali", "Через поиск в интернете"),
          o("other", "Boshqa", "Другое", true),
        ],
      },
      {
        id: "q3",
        text: t("Tarix fanidan Milliy sertifikat bo‘yicha maqsadingiz qanday?", "Какая у вас цель по национальному сертификату по истории?"),
        options: [
          o("a_plus", "A+ darajasini olish", "Получить уровень A+"),
          o("a", "A darajasini olish", "Получить уровень A"),
          o("b", "B+ yoki B darajasini olish", "Получить уровень B+ или B"),
          o("c", "C+ yoki C darajasini olish", "Получить уровень C+ или C"),
          o("undecided", "Hali aniq maqsad belgilamaganman", "Пока не определил(а) цель"),
          o("no_plan", "Hozircha sertifikat topshirish rejam yo‘q", "Пока не планирую сдавать сертификат"),
        ],
      },
      {
        id: "q4",
        text: t("Hozir tarix fanidan tayyorlanishda siz uchun eng katta qiyinchilik nima?", "Что сейчас для вас самое сложное в подготовке по истории?"),
        options: [
          o("unknown_result", "Imtihonda qanday natija olishimni bilmayman", "Не знаю, какой результат получу на экзамене"),
          o("no_tests", "Sifatli test variantlarini topish qiyin", "Трудно найти качественные тестовые варианты"),
          o("analysis", "Test ishlayman, lekin xatolarimni tahlil qilish qiyin", "Решаю тесты, но трудно разбирать свои ошибки"),
          o("gaps", "Bilimimdagi bo‘shliqlarni aniqlay olmayman", "Не могу определить пробелы в знаниях"),
          o("time", "Vaqtni to‘g‘ri taqsimlashda qiynalaman", "Трудно правильно распределять время"),
          o("motivation", "Muntazam tayyorlanishga motivatsiya yetishmaydi", "Не хватает мотивации готовиться регулярно"),
          o("other", "Boshqa", "Другое", true),
        ],
      },
      {
        id: "q5",
        text: t("Hozir tarix fanidan qanday tayyorlanyapsiz?", "Как вы сейчас готовитесь по истории?"),
        options: [
          o("free_pdf", "Telegram kanallardagi bepul PDF testlar orqali", "По бесплатным PDF-тестам из Telegram-каналов"),
          o("paid_pdf", "Pullik PDF test va kitoblar orqali", "По платным PDF-тестам и книгам"),
          o("tutor", "Repetitor bilan", "С репетитором"),
          o("center", "O‘quv markazida", "В учебном центре"),
          o("books", "Mustaqil ravishda kitoblardan", "Самостоятельно по книгам"),
          o("online", "Telegram botlar va onlayn platformalar orqali", "Через Telegram-боты и онлайн-платформы"),
          o("mixed", "Bir nechtasidan foydalanaman", "Использую несколько способов"),
        ],
      },
      {
        id: "q6",
        text: t("Daraja Mock'dan hozirgacha qanday foydalandingiz?", "Как вы пользовались Daraja Mock до сих пор?"),
        options: [
          o("full_mocks", "Bir nechta to‘liq mock imtihon ishladim", "Решил(а) несколько полных пробных экзаменов"),
          o("blits", "Faqat Blits diagnostikasidan foydalandim", "Пользовался(-ась) только Блиц-диагностикой"),
          o("daily", "Kunlik test va mashqlarni ishladim", "Решал(а) ежедневные тесты и практику"),
          o("once", "Bir marta test ishladim", "Решил(а) тест один раз"),
          o("none", "Platformaga kirganman, lekin test ishlamaganman", "Заходил(а) на платформу, но тесты не решал(а)"),
        ],
      },
      {
        id: "q7",
        text: t("Daraja Mock'da qaysi imkoniyat siz uchun eng foydali bo‘lardi?", "Какая возможность в Daraja Mock была бы для вас самой полезной?"),
        options: [
          o("rasch", "Rasch modeli asosida bilim darajamni baholash", "Оценка уровня знаний по модели Раша"),
          o("analysis", "Xato ishlagan savollarimning batafsil tahlili", "Подробный разбор вопросов, где я ошибся(-лась)"),
          o("timed", "Haqiqiy imtihonga o‘xshash, vaqt bilan cheklangan mock testlar", "Пробные тесты с ограничением времени, как на настоящем экзамене"),
          o("daily_new", "Har kuni yangi test variantlari", "Новые тестовые варианты каждый день"),
          o("progress", "O‘z natijalarim va progressimni kuzatish", "Отслеживание своих результатов и прогресса"),
          o("video", "Milliy sertifikatga tayyorlanish uchun video darslar va qo‘llanmalar", "Видеоуроки и пособия для подготовки к нацсертификату"),
          o("other", "Boshqa", "Другое", true),
        ],
      },
      {
        id: "q8",
        text: t(
          "Agar Daraja Mock'da muntazam tayyorlanish, testlar va natijalar tahlilidan foydalanish imkoniyati berilsa, bir oylik obuna uchun qancha to‘lash sizga ma'qul?",
          "Если в Daraja Mock будет регулярная подготовка, тесты и разбор результатов, сколько вам комфортно платить за месячную подписку?",
        ),
        options: [
          o("free", "Bepul foydalanishni xohlayman", "Хочу пользоваться бесплатно"),
          o("29_49", "29 000–49 000 so‘m", "29 000–49 000 сум"),
          o("50_79", "50 000–79 000 so‘m", "50 000–79 000 сум"),
          o("80_99", "80 000–99 000 so‘m", "80 000–99 000 сум"),
          o("100_149", "100 000–149 000 so‘m", "100 000–149 000 сум"),
          o("150_plus", "150 000 so‘mdan yuqori", "Больше 150 000 сум"),
        ],
      },
      {
        id: "q9",
        text: t("Hozir tarix fanidan tayyorlanish uchun oyiga qancha mablag‘ sarflaysiz?", "Сколько вы сейчас тратите в месяц на подготовку по истории?"),
        options: [
          o("0", "Hozircha hech narsa sarflamayman", "Пока ничего не трачу"),
          o("lt50", "50 000 so‘mgacha", "До 50 000 сум"),
          o("50_100", "50 000–100 000 so‘m", "50 000–100 000 сум"),
          o("100_200", "100 000–200 000 so‘m", "100 000–200 000 сум"),
          o("200_500", "200 000–500 000 so‘m", "200 000–500 000 сум"),
          o("500_plus", "500 000 so‘mdan yuqori", "Больше 500 000 сум"),
        ],
      },
      {
        id: "q10",
        text: t(
          "Daraja Mock'ning Rasch modeli asosidagi pullik sinov imtihoni haqida xabar oldingizmi? Agar olgan bo‘lsangiz, nima sababdan qatnashishga qaror qilmadingiz?",
          "Вы получали сообщение о платном пробном экзамене Daraja Mock по модели Раша? Если да, почему решили не участвовать?",
        ),
        options: [
          o("first_time", "Bu haqda birinchi marta eshityapman", "Слышу об этом впервые"),
          o("expensive", "Narxi men uchun qimmat", "Для меня это дорого"),
          o("no_need", "Hozir pullik testga ehtiyojim yo‘q", "Сейчас мне не нужен платный тест"),
          o("rasch_unclear", "Rasch modeli qanday ishlashini tushunmadim", "Не понял(а), как работает модель Раша"),
          o("trust", "Natijalar ishonchliligiga amin emasman", "Не уверен(а) в надёжности результатов"),
          o("time", "Vaqti menga to‘g‘ri kelmadi", "Не подошло время"),
          o("free_enough", "Bepul testlardan foydalanish menga yetarli", "Мне достаточно бесплатных тестов"),
          o("missed_reg", "Qatnashishni xohlagandim, lekin ro‘yxatdan o‘tishga ulgurmadim", "Хотел(а) участвовать, но не успел(а) зарегистрироваться"),
          o("other", "Boshqa sabab", "Другая причина", true),
        ],
      },
      {
        id: "q11",
        text: t(
          "Daraja Mock'da har hafta Rasch modeli asosida 45 ta savolli sinov imtihoni tashkil qilinsa, bir martalik qatnashish narxi 39 000 so‘m bo‘lsa, qatnashishga munosabatingiz qanday?",
          "Если в Daraja Mock каждую неделю будет пробный экзамен из 45 вопросов по модели Раша, а участие стоит 39 000 сум, как вы к этому отнесётесь?",
        ),
        options: [
          o("yes_39", "Ha, shu narxda qatnashishga tayyorman", "Да, готов(а) участвовать по этой цене"),
          o("yes_29", "Narx 29 000 so‘m bo‘lsa, qatnashaman", "Буду участвовать, если цена будет 29 000 сум"),
          o("learn_more", "Avval natijalar va baholash tizimi haqida ko‘proq bilmoqchiman", "Сначала хочу больше узнать о результатах и системе оценки"),
          o("no_need", "Hozircha pullik testga ehtiyojim yo‘q", "Пока мне не нужен платный тест"),
          o("not_interested", "Bunday testga qiziqmayman", "Мне не интересен такой тест"),
        ],
      },
    ],
  },
];

export const surveyById = (id: string) => SURVEYS.find((s) => s.id === id) ?? null;
export const localText = (x: SurveyText, lang: string) => (lang === "ru" ? x.ru : x.uz);
