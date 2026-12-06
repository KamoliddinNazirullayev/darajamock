import type { RegionId } from "./profile";

/**
 * Tumanlar va viloyatga bo'ysunuvchi shaharlar (reyting uchun, anketada ixtiyoriy).
 * Har bir band: [o'zbekcha, ruscha]. id — o'zbekcha nomdan (`districtId`), o'zgarmasin:
 * bazada `users.district` shu id bilan saqlanadi.
 */
const RAW: Record<Exclude<RegionId, "xorij">, [string, string][]> = {
  toshkent_sh: [
    ["Bektemir tumani", "Бектемирский район"], ["Chilonzor tumani", "Чиланзарский район"], ["Mirobod tumani", "Мирабадский район"],
    ["Mirzo Ulug'bek tumani", "Мирзо-Улугбекский район"], ["Olmazor tumani", "Алмазарский район"], ["Sergeli tumani", "Сергелийский район"],
    ["Shayxontohur tumani", "Шайхантахурский район"], ["Uchtepa tumani", "Учтепинский район"], ["Yakkasaroy tumani", "Яккасарайский район"],
    ["Yangihayot tumani", "Янгихаётский район"], ["Yashnobod tumani", "Яшнабадский район"], ["Yunusobod tumani", "Юнусабадский район"],
  ],
  toshkent: [
    ["Angren shahri", "г. Ангрен"], ["Bekobod shahri", "г. Бекабад"], ["Chirchiq shahri", "г. Чирчик"], ["Nurafshon shahri", "г. Нурафшан"],
    ["Ohangaron shahri", "г. Ахангаран"], ["Olmaliq shahri", "г. Алмалык"], ["Yangiyo'l shahri", "г. Янгиюль"],
    ["Bekobod tumani", "Бекабадский район"], ["Bo'ka tumani", "Букинский район"], ["Bo'stonliq tumani", "Бостанлыкский район"],
    ["Chinoz tumani", "Чиназский район"], ["Ohangaron tumani", "Ахангаранский район"], ["Oqqo'rg'on tumani", "Аккурганский район"],
    ["O'rtachirchiq tumani", "Уртачирчикский район"], ["Parkent tumani", "Паркентский район"], ["Piskent tumani", "Пскентский район"],
    ["Qibray tumani", "Кибрайский район"], ["Quyichirchiq tumani", "Куйичирчикский район"], ["Toshkent tumani", "Ташкентский район"],
    ["Yangiyo'l tumani", "Янгиюльский район"], ["Yuqorichirchiq tumani", "Юкоричирчикский район"], ["Zangiota tumani", "Зангиатинский район"],
  ],
  andijon: [
    ["Andijon shahri", "г. Андижан"], ["Xonobod shahri", "г. Ханабад"],
    ["Andijon tumani", "Андижанский район"], ["Asaka tumani", "Асакинский район"], ["Baliqchi tumani", "Балыкчинский район"],
    ["Bo'z tumani", "Бозский район"], ["Buloqboshi tumani", "Булакбашинский район"], ["Izboskan tumani", "Избасканский район"],
    ["Jalaquduq tumani", "Джалакудукский район"], ["Marhamat tumani", "Мархаматский район"], ["Oltinko'l tumani", "Алтынкульский район"],
    ["Paxtaobod tumani", "Пахтаабадский район"], ["Qo'rg'ontepa tumani", "Кургантепинский район"], ["Shahrixon tumani", "Шахриханский район"],
    ["Ulug'nor tumani", "Улугнорский район"], ["Xo'jaobod tumani", "Ходжаабадский район"],
  ],
  buxoro: [
    ["Buxoro shahri", "г. Бухара"], ["Kogon shahri", "г. Каган"],
    ["Buxoro tumani", "Бухарский район"], ["G'ijduvon tumani", "Гиждуванский район"], ["Jondor tumani", "Жондорский район"],
    ["Kogon tumani", "Каганский район"], ["Olot tumani", "Алатский район"], ["Peshku tumani", "Пешкунский район"],
    ["Qorako'l tumani", "Каракульский район"], ["Qorovulbozor tumani", "Караулбазарский район"], ["Romitan tumani", "Ромитанский район"],
    ["Shofirkon tumani", "Шафирканский район"], ["Vobkent tumani", "Вабкентский район"],
  ],
  fargona: [
    ["Farg'ona shahri", "г. Фергана"], ["Marg'ilon shahri", "г. Маргилан"], ["Qo'qon shahri", "г. Коканд"], ["Quvasoy shahri", "г. Кувасай"],
    ["Bag'dod tumani", "Багдадский район"], ["Beshariq tumani", "Бешарыкский район"], ["Buvayda tumani", "Бувайдинский район"],
    ["Dang'ara tumani", "Дангаринский район"], ["Farg'ona tumani", "Ферганский район"], ["Furqat tumani", "Фуркатский район"],
    ["Oltiariq tumani", "Алтыарыкский район"], ["Qo'shtepa tumani", "Куштепинский район"], ["Quva tumani", "Кувинский район"],
    ["Rishton tumani", "Риштанский район"], ["So'x tumani", "Сохский район"], ["Toshloq tumani", "Ташлакский район"],
    ["Uchko'prik tumani", "Учкуприкский район"], ["O'zbekiston tumani", "Узбекистанский район"], ["Yozyovon tumani", "Язъяванский район"],
  ],
  jizzax: [
    ["Jizzax shahri", "г. Джизак"],
    ["Arnasoy tumani", "Арнасайский район"], ["Baxmal tumani", "Бахмальский район"], ["Do'stlik tumani", "Дустликский район"],
    ["Forish tumani", "Фаришский район"], ["G'allaorol tumani", "Галляаральский район"], ["Mirzacho'l tumani", "Мирзачульский район"],
    ["Paxtakor tumani", "Пахтакорский район"], ["Sharof Rashidov tumani", "Шараф-Рашидовский район"], ["Yangiobod tumani", "Янгиабадский район"],
    ["Zafarobod tumani", "Зафарабадский район"], ["Zarbdor tumani", "Зарбдарский район"], ["Zomin tumani", "Зааминский район"],
  ],
  xorazm: [
    ["Urganch shahri", "г. Ургенч"], ["Xiva shahri", "г. Хива"],
    ["Bog'ot tumani", "Багатский район"], ["Gurlan tumani", "Гурленский район"], ["Hazorasp tumani", "Хазараспский район"],
    ["Qo'shko'pir tumani", "Кошкупырский район"], ["Shovot tumani", "Шаватский район"], ["Tuproqqal'a tumani", "Тупроккалинский район"],
    ["Urganch tumani", "Ургенчский район"], ["Xiva tumani", "Хивинский район"], ["Xonqa tumani", "Ханкинский район"],
    ["Yangiariq tumani", "Янгиарыкский район"], ["Yangibozor tumani", "Янгибазарский район"],
  ],
  namangan: [
    ["Namangan shahri", "г. Наманган"],
    ["Chortoq tumani", "Чартакский район"], ["Chust tumani", "Чустский район"], ["Davlatobod tumani", "Давлатабадский район"],
    ["Kosonsoy tumani", "Касансайский район"], ["Mingbuloq tumani", "Мингбулакский район"], ["Namangan tumani", "Наманганский район"],
    ["Norin tumani", "Нарынский район"], ["Pop tumani", "Папский район"], ["To'raqo'rg'on tumani", "Туракурганский район"],
    ["Uchqo'rg'on tumani", "Учкурганский район"], ["Uychi tumani", "Уйчинский район"], ["Yangi Namangan tumani", "Янгинаманганский район"],
    ["Yangiqo'rg'on tumani", "Янгикурганский район"],
  ],
  navoiy: [
    ["Navoiy shahri", "г. Навои"], ["Zarafshon shahri", "г. Зарафшан"], ["G'ozg'on shahri", "г. Газган"],
    ["Karmana tumani", "Карманинский район"], ["Konimex tumani", "Канимехский район"], ["Navbahor tumani", "Навбахорский район"],
    ["Nurota tumani", "Нуратинский район"], ["Qiziltepa tumani", "Кызылтепинский район"], ["Tomdi tumani", "Тамдынский район"],
    ["Uchquduq tumani", "Учкудукский район"], ["Xatirchi tumani", "Хатырчинский район"],
  ],
  qashqadaryo: [
    ["Qarshi shahri", "г. Карши"], ["Shahrisabz shahri", "г. Шахрисабз"],
    ["Chiroqchi tumani", "Чиракчинский район"], ["Dehqonobod tumani", "Дехканабадский район"], ["G'uzor tumani", "Гузарский район"],
    ["Kasbi tumani", "Касбийский район"], ["Kitob tumani", "Китабский район"], ["Koson tumani", "Касанский район"],
    ["Ko'kdala tumani", "Кукдалинский район"], ["Mirishkor tumani", "Миришкорский район"], ["Muborak tumani", "Мубарекский район"],
    ["Nishon tumani", "Нишанский район"], ["Qamashi tumani", "Камашинский район"], ["Qarshi tumani", "Каршинский район"],
    ["Shahrisabz tumani", "Шахрисабзский район"], ["Yakkabog' tumani", "Яккабагский район"],
  ],
  qoraqalpogiston: [
    ["Nukus shahri", "г. Нукус"],
    ["Amudaryo tumani", "Амударьинский район"], ["Beruniy tumani", "Берунийский район"], ["Bo'zatov tumani", "Бозатауский район"],
    ["Chimboy tumani", "Чимбайский район"], ["Ellikqal'a tumani", "Элликкалинский район"], ["Kegeyli tumani", "Кегейлийский район"],
    ["Mo'ynoq tumani", "Муйнакский район"], ["Nukus tumani", "Нукусский район"], ["Qanliko'l tumani", "Канлыкульский район"],
    ["Qo'ng'irot tumani", "Кунградский район"], ["Qorao'zak tumani", "Караузякский район"], ["Shumanay tumani", "Шуманайский район"],
    ["Taxiatosh tumani", "Тахиаташский район"], ["Taxtako'pir tumani", "Тахтакупырский район"], ["To'rtko'l tumani", "Турткульский район"],
    ["Xo'jayli tumani", "Ходжейлийский район"],
  ],
  samarqand: [
    ["Samarqand shahri", "г. Самарканд"], ["Kattaqo'rg'on shahri", "г. Каттакурган"],
    ["Bulung'ur tumani", "Булунгурский район"], ["Ishtixon tumani", "Иштыханский район"], ["Jomboy tumani", "Джамбайский район"],
    ["Kattaqo'rg'on tumani", "Каттакурганский район"], ["Narpay tumani", "Нарпайский район"], ["Nurobod tumani", "Нурабадский район"],
    ["Oqdaryo tumani", "Акдарьинский район"], ["Pastdarg'om tumani", "Пастдаргомский район"], ["Paxtachi tumani", "Пахтачийский район"],
    ["Payariq tumani", "Пайарыкский район"], ["Qo'shrabot tumani", "Кошрабадский район"], ["Samarqand tumani", "Самаркандский район"],
    ["Toyloq tumani", "Тайлакский район"], ["Urgut tumani", "Ургутский район"],
  ],
  sirdaryo: [
    ["Guliston shahri", "г. Гулистан"], ["Shirin shahri", "г. Ширин"], ["Yangiyer shahri", "г. Янгиер"],
    ["Boyovut tumani", "Баяутский район"], ["Guliston tumani", "Гулистанский район"], ["Mirzaobod tumani", "Мирзаабадский район"],
    ["Oqoltin tumani", "Акалтынский район"], ["Sardoba tumani", "Сардобинский район"], ["Sayxunobod tumani", "Сайхунабадский район"],
    ["Sirdaryo tumani", "Сырдарьинский район"], ["Xovos tumani", "Хавастский район"],
  ],
  surxondaryo: [
    ["Termiz shahri", "г. Термез"],
    ["Angor tumani", "Ангорский район"], ["Bandixon tumani", "Бандиханский район"], ["Boysun tumani", "Байсунский район"],
    ["Denov tumani", "Денауский район"], ["Jarqo'rg'on tumani", "Джаркурганский район"], ["Muzrabot tumani", "Музрабадский район"],
    ["Oltinsoy tumani", "Алтынсайский район"], ["Qiziriq tumani", "Кизирикский район"], ["Qumqo'rg'on tumani", "Кумкурганский район"],
    ["Sariosiyo tumani", "Сариасийский район"], ["Sherobod tumani", "Шерабадский район"], ["Sho'rchi tumani", "Шурчинский район"],
    ["Termiz tumani", "Термезский район"], ["Uzun tumani", "Узунский район"],
  ],
};

export const districtId = (uz: string) => uz.toLowerCase().replace(/['ʻʼ‘’`]/g, "").replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "");

export type District = { id: string; uz: string; ru: string };

/** Viloyat → tumanlar (alifbo tartibida emas: avval shaharlar, keyin tumanlar). */
export const DISTRICTS: Partial<Record<RegionId, District[]>> = Object.fromEntries(
  Object.entries(RAW).map(([r, list]) => [r, list.map(([uz, ru]) => ({ id: districtId(uz), uz, ru }))]),
);

export function districtsOf(region: string | null | undefined): District[] {
  return (region && DISTRICTS[region as RegionId]) || [];
}

export function findDistrict(region: string | null | undefined, id: string | null | undefined): District | null {
  if (!id) return null;
  return districtsOf(region).find((d) => d.id === id) ?? null;
}

export function districtName(region: string | null | undefined, id: string | null | undefined, lang: "uz" | "ru" = "uz") {
  const d = findDistrict(region, id);
  return d ? d[lang] : null;
}
