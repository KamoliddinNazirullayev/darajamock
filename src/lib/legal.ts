/**
 * Yuridik sahifalar: /company (rekvizitlar), /privacy (maxfiylik siyosati), /offer (ommaviy oferta) va bosh sahifa "/".
 * To'lov tizimi (Rahmat / Multicard) komplayensi talab qilgan (2026-12-26). Rekvizitlar faqat COMPANY da — bitta joyda.
 * null — hali berilmagan: sahifada "TO'LDIRILMAGAN" belgisi chiqadi. TAXMIN QILIB YOZMANG, faqat asoschi bergan ma'lumot.
 * Matnlar ikki tilda shu faylda (`?lang=ru`), i18n lug'atiga kirmaydi. Oferta tuzilishi — O'RQ-792, 16-modda.
 */
export type LegalLang = "uz" | "ru";
type Two = { uz: string; ru: string };

export const COMPANY: Record<"name" | "registration" | "address" | "phone" | "email" | "bank" | "account" | "mfo" | "oked", string | null> = {
  name: "YaTT Nazirullayev Kamoliddin Saloxidin o'g'li",
  // JShShIR (14 raqam) shaxsiy identifikator — saytga va repoga yozilmaydi, to'lov tizimiga alohida beriladi
  registration: "№ 7426258, 19.01.2026",
  address: "Andijon viloyati, Jalaquduq tumani, Oyim, Olmazor mahallasi, Osoyishta ko'chasi, 6-uy",
  phone: "+998 94 077 16 01",
  email: "kamoliddinnazirullayev@gmail.com",
  bank: "Aloqabank",
  account: "23120000900000401001", // asoschi bank bilan tasdiqlagan (2026-12-26); odatda YaTT hisobi 20218… — o'zgarsa shu yerda almashtiring
  mfo: "00401",
  oked: "85.59.0",
};
export const COMPANY_LABELS: Record<keyof typeof COMPANY, Two> = {
  name: { uz: "To'liq nomi", ru: "Полное наименование" },
  registration: { uz: "Davlat ro'yxatidan o'tgani", ru: "Государственная регистрация" },
  address: { uz: "Yuridik va pochta manzili", ru: "Юридический и почтовый адрес" },
  phone: { uz: "Telefon", ru: "Телефон" },
  email: { uz: "Elektron pochta", ru: "Электронная почта" },
  bank: { uz: "Bank", ru: "Банк" },
  account: { uz: "Hisob raqami", ru: "Расчётный счёт" },
  mfo: { uz: "MFO", ru: "МФО" },
  oked: { uz: "OKED", ru: "ОКЭД" },
};
export const missingCompany = () => (Object.keys(COMPANY) as Array<keyof typeof COMPANY>).filter((k) => !COMPANY[k]);

export const SITE = "darajamock.vercel.app";
export const BOT_URL = "https://t.me/darajamock_bot";
export const SUPPORT = "@darajamock_support";
export const UPDATED: Two = { uz: "2026-yil 26-dekabr", ru: "26 декабря 2026 года" };
/** Haftalik Rasch Mock'ning joriy narxi, so'm (asoschi, 2026-12-26; o'zgarib turadi). Yangi mock formasida ham standart; o'zgarsa UPDATED ni ham yangilang. */
export const MOCK_PRICE = 29_000;
export const REFUND_DAYS = 10;
export const priceText = (lang: LegalLang) => `${MOCK_PRICE.toLocaleString("ru-RU").replace(/\s/g, " ")} ${lang === "ru" ? "сум" : "so'm"}`;

export type LegalSection = { h: string; p?: string[]; li?: string[] };
export type LegalDoc = { title: string; intro: string; sections: LegalSection[] };

const seller = (lang: LegalLang) => COMPANY.name ?? (lang === "ru" ? "[НАИМЕНОВАНИЕ НЕ ЗАПОЛНЕНО]" : "[NOMI TO'LDIRILMAGAN]");

export function privacyDoc(lang: LegalLang): LegalDoc {
  if (lang === "ru") return {
    title: "Политика конфиденциальности",
    intro: `Как ${seller(lang)} (далее «Оператор») обрабатывает данные пользователей Daraja Mock: сайта ${SITE}, Telegram-бота @darajamock_bot и мини-приложения (далее «Сервис»). Политика составлена с учётом Закона Республики Узбекистан «О персональных данных» (ЗРУ-547).`,
    sections: [
      { h: "1. Какие данные мы собираем", li: [
        "Из Telegram: ID, имя, фамилия, имя пользователя, фото профиля и язык. Пароль от Telegram и номер телефона мы не получаем.",
        "Из анкеты: имя, область, класс или род занятий. По желанию: район, школа, целевой уровень и дата экзамена.",
        "Данные об учёбе: ответы на задания, результаты, время, ошибки, сохранённые вопросы, монеты и место в рейтинге.",
        "Обращения и отзывы: сообщения об ошибках, оценки, ответы на опросы.",
        "Технические данные: события в приложении, источник перехода, сведения об ошибках.",
        "При оплате: сумма, время, статус и номер операции. Номер карты и код подтверждения вводятся на стороне платёжной организации, мы их не видим и не храним.",
      ] },
      { h: "2. Зачем мы их используем", li: [
        "чтобы предоставить Сервис: экзамены, результаты, разбор ошибок и рейтинг;",
        "чтобы принять оплату, выдать доступ и оформить возврат;",
        "чтобы отправлять результаты и напоминания через бота (напоминания можно отключить в настройках);",
        "чтобы отвечать на обращения, исправлять ошибки, защищать и улучшать Сервис.",
      ], p: ["Данные не продаются и не передаются для чужой рекламы."] },
      { h: "3. Основание обработки", p: ["Согласие пользователя, исполнение договора (публичной оферты) и требования законодательства. Согласие можно отозвать в любое время, написав нам."] },
      { h: "4. Несовершеннолетние", p: [
        "Сервисом пользуются школьники. Для обработки данных лица младше 18 лет требуется согласие родителя или иного законного представителя в письменной форме, в том числе в виде электронного документа.",
        "Родитель вправе узнать, какие данные ребёнка обрабатываются, исправить их, отозвать согласие и потребовать удаления.",
      ] },
      { h: "5. Кто может видеть данные", li: [
        "Другие пользователи: имя, фото и монеты в рейтинге. Показ имени и фото отключается в настройках профиля.",
        "Учитель группы, в которую вступил ученик: результаты и активность ученика.",
        "Родитель, которому ученик сам отправил ссылку: еженедельный отчёт без ответов.",
        "Поставщики инфраструктуры: Vercel (сайт), Neon (база данных), Telegram (бот и мини-приложение).",
        "Платёжная организация: сведения, необходимые для оплаты и возврата.",
        "Государственные органы: только в случаях, предусмотренных законом.",
      ] },
      { h: "6. Где хранятся данные", p: ["База данных размещена в дата-центре в Европейском союзе (Германия), сайт обслуживают серверы Vercel, в том числе в США. То есть данные обрабатываются за пределами Узбекистана. Биометрические и генетические данные мы не собираем."] },
      { h: "7. Срок хранения и удаление", p: [
        "Данные хранятся, пока пользователь пользуется Сервисом. По запросу мы удаляем аккаунт и связанные с ним данные в течение 10 рабочих дней.",
        "Сведения об оплатах хранятся в течение срока, установленного законодательством.",
      ] },
      { h: "8. Ваши права", li: ["узнать, какие ваши данные обрабатываются;", "исправить неточные данные (большую часть можно изменить в профиле);", "отозвать согласие и потребовать удаления данных;", "обратиться в уполномоченный государственный орган или суд."], p: [`Для этого напишите в Telegram ${SUPPORT} или по контактам на странице «Реквизиты».`] },
      { h: "9. Защита и cookie", p: ["Передача данных идёт по защищённому соединению, доступ к базе ограничен. Сервис хранит на вашем устройстве только настройки (язык, тема) и не использует рекламные cookie."] },
      { h: "10. Изменения", p: ["Новая редакция публикуется на этой странице с датой обновления. О существенных изменениях сообщим через бота."] },
    ],
  };
  return {
    title: "Maxfiylik siyosati",
    intro: `${seller(lang)} (keyingi o'rinlarda «Operator») Daraja Mock foydalanuvchilarining ma'lumotlari bilan qanday ishlashi: ${SITE} sayti, @darajamock_bot Telegram boti va mini-ilova (keyingi o'rinlarda «Xizmat»). Siyosat O'zbekiston Respublikasining «Shaxsga doir ma'lumotlar to'g'risida»gi Qonunini (O'RQ-547) hisobga olib tuzilgan.`,
    sections: [
      { h: "1. Qanday ma'lumotlarni yig'amiz", li: [
        "Telegram'dan: ID, ism, familiya, username, profil rasmi va til. Telegram parolingiz va telefon raqamingiz bizga kelmaydi.",
        "Anketadan: ism, viloyat, sinf yoki mashg'ulot. Ixtiyoriy: tuman, maktab, maqsad qilingan daraja va imtihon sanasi.",
        "O'qish ma'lumotlari: topshiriqlarga javoblar, natijalar, vaqt, xatolar, saqlangan savollar, tangalar va reytingdagi o'rin.",
        "Murojaat va fikrlar: xato haqidagi xabarlar, baholar, so'rovnoma javoblari.",
        "Texnik ma'lumotlar: ilovadagi hodisalar, qayerdan kelgani, xatoliklar haqidagi yozuvlar.",
        "To'lovda: summa, vaqt, holat va operatsiya raqami. Karta raqami va tasdiqlash kodi to'lov tashkiloti tomonida kiritiladi, biz ularni ko'rmaymiz va saqlamaymiz.",
      ] },
      { h: "2. Nima uchun ishlatamiz", li: [
        "Xizmatni ko'rsatish: imtihon, natija, xatolar tahlili va reyting;",
        "to'lovni qabul qilish, kirish berish va pulni qaytarish;",
        "bot orqali natija va eslatma yuborish (eslatmani sozlamalarda o'chirish mumkin);",
        "murojaatlarga javob berish, xatolarni tuzatish, Xizmatni himoya qilish va yaxshilash.",
      ], p: ["Ma'lumotlar sotilmaydi va boshqalarning reklamasi uchun berilmaydi."] },
      { h: "3. Ishlov berish asosi", p: ["Foydalanuvchining roziligi, shartnomani (ommaviy ofertani) bajarish va qonunchilik talablari. Rozilikni istalgan vaqtda bizga yozib, qaytarib olish mumkin."] },
      { h: "4. Voyaga yetmaganlar", p: [
        "Xizmatdan maktab o'quvchilari foydalanadi. 18 yoshga to'lmagan shaxsning ma'lumotlariga ishlov berish uchun ota-onasi yoki boshqa qonuniy vakilining yozma, shu jumladan elektron hujjat shaklidagi roziligi kerak.",
        "Ota-ona farzandining qaysi ma'lumotlari ishlatilayotganini bilish, ularni tuzatish, rozilikni qaytarib olish va o'chirishni talab qilish huquqiga ega.",
      ] },
      { h: "5. Ma'lumotlarni kim ko'rishi mumkin", li: [
        "Boshqa foydalanuvchilar: reytingdagi ism, rasm va tangalar. Ism va rasmni profil sozlamalarida yashirish mumkin.",
        "O'quvchi qo'shilgan guruh o'qituvchisi: o'quvchining natijalari va faolligi.",
        "O'quvchi o'zi havola yuborgan ota-ona: haftalik hisobot, javoblarsiz.",
        "Texnik xizmatlar: Vercel (sayt), Neon (ma'lumotlar bazasi), Telegram (bot va mini-ilova).",
        "To'lov tashkiloti: to'lov va qaytarish uchun zarur ma'lumotlar.",
        "Davlat organlari: faqat qonunda belgilangan hollarda.",
      ] },
      { h: "6. Ma'lumotlar qayerda saqlanadi", p: ["Ma'lumotlar bazasi Yevropa Ittifoqidagi (Germaniya) ma'lumotlar markazida joylashgan, saytga Vercel serverlari, jumladan AQShdagi serverlar xizmat qiladi. Ya'ni ma'lumotlarga O'zbekistondan tashqarida ishlov beriladi. Biometrik va genetik ma'lumotlarni yig'maymiz."] },
      { h: "7. Saqlash muddati va o'chirish", p: [
        "Ma'lumotlar foydalanuvchi Xizmatdan foydalanayotgan davrda saqlanadi. So'rov bo'lsa, akkaunt va unga bog'liq ma'lumotlarni 10 ish kuni ichida o'chiramiz.",
        "To'lovlar haqidagi ma'lumotlar qonunchilikda belgilangan muddat davomida saqlanadi.",
      ] },
      { h: "8. Huquqlaringiz", li: ["qaysi ma'lumotlaringiz ishlatilayotganini bilish;", "noto'g'ri ma'lumotni tuzatish (ko'pini profilda o'zgartirish mumkin);", "rozilikni qaytarib olish va ma'lumotlarni o'chirishni talab qilish;", "vakolatli davlat organiga yoki sudga murojaat qilish."], p: [`Buning uchun Telegram'da ${SUPPORT} ga yoki «Rekvizitlar» sahifasidagi manzillarga yozing.`] },
      { h: "9. Himoya va cookie", p: ["Ma'lumotlar himoyalangan ulanish orqali uzatiladi, bazaga kirish cheklangan. Xizmat qurilmangizda faqat sozlamalarni (til, mavzu) saqlaydi, reklama cookie fayllaridan foydalanmaydi."] },
      { h: "10. O'zgarishlar", p: ["Yangi tahrir shu sahifada yangilangan sanasi bilan e'lon qilinadi. Muhim o'zgarishlar haqida bot orqali xabar beramiz."] },
    ],
  };
}

export function offerDoc(lang: LegalLang): LegalDoc {
  const price = priceText(lang);
  if (lang === "ru") return {
    title: "Публичная оферта",
    intro: `Предложение ${seller(lang)} (далее «Исполнитель») заключить договор на оказание платных онлайн-услуг Daraja Mock на изложенных ниже условиях. Адрес, телефон и реквизиты Исполнителя указаны в конце оферты.`,
    sections: [
      { h: "1. Предмет договора", p: [
        "Исполнитель предоставляет Заказчику доступ к пробным экзаменам по истории в электронном виде через Telegram-бота и мини-приложение, Заказчик оплачивает выбранную платную услугу.",
        "Результаты и уровни пробного экзамена примерные. Сервис не является официальным экзаменом, не выдаёт национальный сертификат и не гарантирует результат официального экзамена.",
      ] },
      { h: "2. Услуги и цены", li: [
        `Недельный Rasch Mock: участие в одном онлайн-экзамене в назначенное время, расчёт результата по модели Раша, место в рейтинге и разбор ошибок. Цена: ${price} за одно участие.`,
        "Обычные варианты, практика, ежедневный тест и карточки: бесплатно.",
      ], p: ["Это текущая цена, Исполнитель вправе изменить её для следующих экзаменов. Окончательная цена каждого экзамена показана в сумах на его карточке до оплаты, и применяется именно она. Цена оплаченного экзамена не меняется."] },
      { h: "3. Заключение договора", p: [
        "Заказчик выбирает услугу, видит дату, время, длительность и цену, знакомится с офертой и оплачивает. Полная оплата означает принятие (акцепт) оферты.",
        "До оплаты Заказчик может отказаться без объяснений. После оплаты отказ оформляется по разделу 6.",
        "Индивидуальные условия возможны только по письменному соглашению сторон. Исполнитель вправе изменить оферту; для уже оплаченных услуг действует редакция на дату оплаты.",
      ] },
      { h: "4. Оплата", p: ["Оплата производится безналично через платёжные организации, доступные при оформлении. Данные карты вводятся на стороне платёжной организации. Чек направляется Заказчику в порядке, установленном законодательством."] },
      { h: "5. Оказание услуги", li: [
        "После оплаты Заказчик получает электронный доступ (ключ) в Telegram, не позднее начала экзамена.",
        "Ключ действует для одного аккаунта и одного экзамена.",
        "Экзамен заканчивается для всех одновременно. При позднем входе время не продлевается.",
        "Услуга оказана, когда экзамен завершён и результат опубликован в приложении.",
      ] },
      { h: "6. Отказ и возврат денег", li: [
        "До начала экзамена: возвращается вся сумма.",
        "Экзамен отменён или не состоялся по вине Исполнителя: возвращается вся сумма либо, по выбору Заказчика, участие переносится на другую дату.",
        "Заказчик не смог пройти экзамен из-за сбоя на стороне Сервиса: возвращается вся сумма или предоставляется новое участие.",
        "Заказчик начал экзамен либо не вошёл в назначенное время по своей причине: деньги не возвращаются, если законодательством не предусмотрено иное.",
      ], p: [
        `Для возврата напишите ${SUPPORT}: имя, дату оплаты и номер операции. Деньги возвращаются тем же способом, которым произведена оплата, в течение ${REFUND_DAYS} рабочих дней с получения заявления. Расходы на возврат несёт Исполнитель.`,
      ] },
      { h: "7. Права и обязанности", li: [
        "Исполнитель обязуется предоставить доступ, обеспечить работу Сервиса, хранить данные Заказчика и отвечать на обращения.",
        "Заказчик обязуется указывать верные данные, не передавать ключ другим, не копировать и не распространять задания, не использовать помощь посторонних и технические средства обхода.",
        "При нарушении этих правил Исполнитель вправе аннулировать результат и закрыть доступ к экзамену.",
      ] },
      { h: "8. Несовершеннолетние", p: ["Договор от имени лица младше 18 лет заключает родитель или иной законный представитель либо сам несовершеннолетний с его согласия в случаях, допускаемых законодательством."] },
      { h: "9. Монеты", p: ["Монеты в приложении (Кумуш, Тилля, Олмос) начисляются бесплатно за учёбу, не являются деньгами или электронными деньгами, не продаются и не обмениваются на деньги."] },
      { h: "10. Ответственность и споры", p: [
        "Стороны отвечают по законодательству Республики Узбекистан. Исполнитель не отвечает за сбои связи и устройства Заказчика и за обстоятельства непреодолимой силы.",
        "Претензия рассматривается в течение 10 рабочих дней. Если договориться не удалось, спор рассматривает суд в порядке, установленном законодательством.",
      ] },
      { h: "11. Срок действия и документы", p: ["Оферта действует с даты публикации до отзыва или замены новой редакцией. Обработка данных описана в Политике конфиденциальности, она является частью договора."] },
    ],
  };
  return {
    title: "Ommaviy oferta",
    intro: `${seller(lang)} (keyingi o'rinlarda «Ijrochi») Daraja Mock'ning pullik onlayn xizmatlari bo'yicha quyidagi shartlarda shartnoma tuzishni taklif qiladi. Ijrochining manzili, telefoni va rekvizitlari oferta oxirida ko'rsatilgan.`,
    sections: [
      { h: "1. Shartnoma predmeti", p: [
        "Ijrochi Buyurtmachiga tarix fanidan sinov imtihonlariga Telegram bot va mini-ilova orqali elektron kirish beradi, Buyurtmachi esa tanlagan pullik xizmati uchun to'laydi.",
        "Sinov imtihonining natijalari va darajalari taxminiy. Xizmat rasmiy imtihon emas, milliy sertifikat bermaydi va rasmiy imtihon natijasini kafolatlamaydi.",
      ] },
      { h: "2. Xizmatlar va narxlar", li: [
        `Haftalik Rasch Mock: belgilangan vaqtdagi bitta onlayn imtihonda qatnashish, Rasch modeli bo'yicha natija, reytingdagi o'rin va xatolar tahlili. Narxi: bir marta qatnashish uchun ${price}.`,
        "Oddiy variantlar, mashq, kunlik test va kartochkalar: bepul.",
      ], p: ["Bu joriy narx, Ijrochi uni keyingi imtihonlar uchun o'zgartirishi mumkin. Har bir imtihonning yakuniy narxi to'lovdan oldin uning kartasida so'mda ko'rsatiladi va aynan o'sha narx amal qiladi. To'langan imtihon narxi o'zgarmaydi."] },
      { h: "3. Shartnoma tuzish", p: [
        "Buyurtmachi xizmatni tanlaydi, sana, vaqt, davomiylik va narxni ko'radi, oferta bilan tanishadi va to'laydi. To'liq to'lov ofertani qabul qilish (aksept) hisoblanadi.",
        "To'lovgacha Buyurtmachi sababini aytmasdan voz kechishi mumkin. To'lovdan keyin voz kechish 6-bo'lim bo'yicha amalga oshiriladi.",
        "Alohida shartlar faqat tomonlarning yozma kelishuvi bilan belgilanadi. Ijrochi ofertani o'zgartirishi mumkin; to'langan xizmatga to'lov kunidagi tahrir amal qiladi.",
      ] },
      { h: "4. To'lov", p: ["To'lov naqd pulsiz, rasmiylashtirishda ko'rsatilgan to'lov tashkilotlari orqali amalga oshiriladi. Karta ma'lumotlari to'lov tashkiloti tomonida kiritiladi. Chek Buyurtmachiga qonunchilikda belgilangan tartibda yuboriladi."] },
      { h: "5. Xizmat ko'rsatish", li: [
        "To'lovdan keyin Buyurtmachi Telegram orqali elektron kirish kalitini oladi, imtihon boshlanishidan kechikmay.",
        "Kalit bitta akkaunt va bitta imtihon uchun amal qiladi.",
        "Imtihon hamma uchun bir vaqtda tugaydi. Kech kirilsa, vaqt uzaytirilmaydi.",
        "Imtihon yakunlanib, natija ilovada e'lon qilinganda xizmat ko'rsatilgan hisoblanadi.",
      ] },
      { h: "6. Voz kechish va pulni qaytarish", li: [
        "Imtihon boshlanishidan oldin: to'liq summa qaytariladi.",
        "Imtihon Ijrochi aybi bilan bekor bo'lsa yoki o'tmasa: to'liq summa qaytariladi yoki Buyurtmachi xohlasa, qatnashish boshqa sanaga ko'chiriladi.",
        "Buyurtmachi Xizmat tomonidagi nosozlik sababli imtihonni topshira olmasa: to'liq summa qaytariladi yoki qayta qatnashish beriladi.",
        "Buyurtmachi imtihonni boshlagan yoki o'z sababi bilan belgilangan vaqtda kirmagan bo'lsa: qonunchilikda boshqacha belgilanmagan bo'lsa, pul qaytarilmaydi.",
      ], p: [
        `Qaytarish uchun ${SUPPORT} ga ismingiz, to'lov sanasi va operatsiya raqamini yozing. Pul ariza olingandan keyin ${REFUND_DAYS} ish kuni ichida, to'lov qilingan usulda qaytariladi. Qaytarish xarajatlari Ijrochi zimmasida.`,
      ] },
      { h: "7. Huquq va majburiyatlar", li: [
        "Ijrochi kirish berish, Xizmat ishlashini ta'minlash, Buyurtmachi ma'lumotlarini saqlash va murojaatlarga javob berish majburiyatini oladi.",
        "Buyurtmachi to'g'ri ma'lumot berish, kalitni boshqalarga bermaslik, topshiriqlarni nusxalamaslik va tarqatmaslik, begona yordam va aylanib o'tish vositalaridan foydalanmaslik majburiyatini oladi.",
        "Bu qoidalar buzilsa, Ijrochi natijani bekor qilishi va imtihonga kirishni yopishi mumkin.",
      ] },
      { h: "8. Voyaga yetmaganlar", p: ["18 yoshga to'lmagan shaxs nomidan shartnomani ota-onasi yoki boshqa qonuniy vakili tuzadi, qonunchilik yo'l qo'ygan hollarda esa voyaga yetmaganning o'zi ularning roziligi bilan tuzadi."] },
      { h: "9. Tangalar", p: ["Ilovadagi tangalar (Kumush, Tilla, Olmos) o'qish uchun bepul beriladi. Ular pul yoki elektron pul emas, sotilmaydi va pulga almashtirilmaydi."] },
      { h: "10. Javobgarlik va nizolar", p: [
        "Tomonlar O'zbekiston Respublikasi qonunchiligiga muvofiq javob beradi. Ijrochi Buyurtmachining aloqasi va qurilmasidagi nosozliklar hamda yengib bo'lmas kuch holatlari uchun javob bermaydi.",
        "Da'vo 10 ish kuni ichida ko'rib chiqiladi. Kelishib bo'lmasa, nizoni qonunchilikda belgilangan tartibda sud hal qiladi.",
      ] },
      { h: "11. Amal qilish muddati va hujjatlar", p: ["Oferta e'lon qilingan kundan boshlab, qaytarib olinguncha yoki yangi tahrir bilan almashtirilguncha amal qiladi. Ma'lumotlarga ishlov berish Maxfiylik siyosatida yozilgan, u shartnomaning bir qismi hisoblanadi."] },
    ],
  };
}
