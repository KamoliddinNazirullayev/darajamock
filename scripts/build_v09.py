#!/usr/bin/env python3
"""9-variant (TMS VI) — skan PDF'dan qo'lda transkripsiya. Kalit — mualliflarniki (qizil rang).
Ishga tushirish: python3 scripts/build_v09.py [PDF yo'li]  (PDF berilsa rasmlar qayta qirqiladi)"""
import sys
import pathlib
sys.path.insert(0, str(pathlib.Path(__file__).parent))
from exambuild import single, chron, matching, table, block, op, part, crop, write  # noqa: E402

PDF = sys.argv[1] if len(sys.argv) > 1 else None
img = lambda page, rect, name: crop(PDF, page, rect, name) if PDF else f"/exam-img/{name}"
y = lambda text, year: {"text": text, "year": year}

Q = []
Q.append(single(1, 1.3, "O'zbekiston hududida mil. avv. VII-VI asrlarda qadimgi shaharlar rivojlanishi qaysi tarixiy jarayon ortida yuz bergan?",
    ["Antik madaniyat kirib kelishi", "O'lkada ahamoniylar o'tkazgan islohotlar natijasida",
     "Kulolchilik, qurolsozlik, zargarlik buyumlarining dovrug'i o'zga yurtlarga ham tarqalishi", "Hunarmandchilik va savdoning rivojlanishi"], "D", page=1))
Q.append(single(2, 2.2, "Yuliy Sezarning mil. avv. 49-yilda Rimda hokimyatni egallashida hal qiluvchi ahamiyatga ega bo'lgan jihatini aniqlang.",
    ["Galliya urushlaridagi zafarli g'alabalari", "Raqibi Pompeyning qo'shinlari Ispaniyada ekanligi",
     "Asosiy raqiblaridan biri Mark Krass halok bo'lishi", "Rim aholisining qo'llab-quvatlashi"], "D", page=1))
Q.append(single(3, 1.3, "O'rta asrlarda Xitoyda ixtiyorida kuchli qo'shindan tashqari sodiq amaldorlari ham mavjud bo'lgan sulolani aniqlang.",
    ["Tan sulolasi", "Suy sulolasi", "Min sulolasi", "Sun sulolasi"], "B", page=1))
Q.append(chron(4, 3.2, "Quyidagi tarixiy voqealar (ma'lumotlar) to'g'ri xronologik ketma-ketlikda ko'rsatilgan javobni toping.",
    [y("Bosniya va Gersegovinada Usmonli davlati mustamlakachiligiga qarshi qo'zg'olon ko'tarildi;", 1875),
     y("Rossiya bosib olgan O'rta Osiyo hududi va Afg'oniston o'rtasidagi chegaraning Pomirdan o'tishi haqida shartnoma imzolandi;", 1891),
     y("Serbiya – Usmonli davlati urushida Usmonli davlatining qo'li baland kela boshladi;", 1876),
     y("Rossiya tomonidan O'rta Osiyo to'liq egallandi;", 1885),
     y("Rossiya bosh vaziri Stolipin otib o'ldirildi;", 1911),
     y("Buyuk Britaniya “Janubiy Afrika Ittifoqi”ni tuzdi;", 1910)],
    ["3, 1, 4, 2, 6, 5", "1, 3, 4, 2, 5, 6", "1, 3, 4, 2, 6, 5", "1, 3, 2, 4, 6, 5"], "C", 1))
Q.append(matching(5, 3.2, "Quyida berilgan atamalar va ularning izohi to'g'ri moslashtirilgan javobni toping.",
    {"I": "Militarizatsiya", "II": "Konservatizm", "III": "Anneksiya", "IV": "Litsenziya"},
    {"a": "Xristian dinining asosiy mazhablaridan biri",
     "b": "Jamiyatning iqtisodiy, siyosiy va ijtimoiy hayotini harbiy maqsadlarga bo'ysundirish",
     "c": "Ma'lum muddatga belgilangan faoliyat turi bilan shug'ullanish",
     "d": "An'anaviy qadriyatlar, urf-odatlar, ijtimoiy va diniy tartiblar tarafdori bo'lgan siyosiy oqim",
     "e": "Mavjud tuzumni keskin o'zgartirmaslik, uni konstitutsiya doirasida rivojlantirish tarafdorlari",
     "f": "Bir davlat hududining yoki bir qismining boshqa davlatga zo'rlik bilan qo'shib olinishi"},
    ["I-b, II-d, III-f, IV-a", "I-b, II-c, III-f, IV-d", "I-b, II-d, III-f, IV-c", "I-b, II-d, III-a, IV-c"], "C", 2))
Q.append(matching(6, 3.2, "Quyida berilgan atamalar va ularning izohi to'g'ri moslashtirilgan javobni toping.",
    {"I": "Intervensiya", "II": "Anarxizm", "III": "Separatizm", "IV": "Ekspansiya"},
    {"a": "Alohida bir shaxsning xohish-irodasinigina tan olib, har qanday hokimiyat va davlat tuzumini rad etuvchi ta'limot",
     "b": "O'zga davlat hududini bosib olish, o'z hukmronligini o'rnatish maqsadida shu davlat ichki ishlariga zo'rlik bilan aralashish",
     "c": "Ittifoqchi davlatlarning biri tomonidan ittifoqchilar ruxsatisiz va ular bilan kelishmay turib, urashayotgan dushman davlat bilan tuzilgan bitim",
     "d": "Mulkdorlarning boshqalar mehnati mahsulini o'zlashtirib olishi",
     "e": "Bir turdagi mahsulotlar ishlab chiqaradigan korxonalar birlashmasi",
     "f": "Mustamlakachi davlatlarning o'zgalar hududini va bozorlarini, xomashyo manbalarini bosib olishga, ta'sir doiralarini kengaytirishga qaratilgan"},
    ["I-b, II-a, III-c, IV-e", "I-a, II-e, III-c, IV-f", "I-e, II-a, III-c, IV-f", "I-b, II-a, III-c, IV-f"], "D", 2,
    flags=["III (Separatizm) uchun kalitda 'c' (separat sulh ta'rifi) berilgan — atama ta'rifi bilan mos kelmaydi, tekshirilsin"]))
Q.append(single(7, 2.2, "Tarixiy shaxsni aniqlang.\n“1905-yilda Tunminxay degan siyosiy tashkilot tuzdi. Tashkilot uning rahbarligida qabul qilgan dasturda Sin monarxiyasini ag'darish, Respublika ta'sis etish, yerga egalik huquqini tenglashtirish va mustaqillikni tiklash ko'zda tutilgan edi. U ijtimoiy-iqtisodiy jihatdan sust taraqqiy etgan Xitoyda yerga egalik huquqini tenglashtirish yo'li bilan ijtimoiy adolatli tuzum yaratish mumkin, degan fikrda edi”",
    ["Chan Kayshi", "Mao Szedun", "Yuan Shikay", "Sun Yat Sen"], "D", page=3))
Q.append(single(8, 2.2, "Tarixiy shaxsni aniqlang.\nBu shaxs 1942-yili yaratgan va fashizmga qarshi kurashga bag'ishlagan «Qahramonlik simfoniyasi» uchun davlat mukofotiga sazovor bo'ldi. Kompozitor mukofot pulini samolyot va tank kolonnalarini qurish fondiga topshirdi.",
    ["Mutavakkil Burxonov", "Muxtor Ashrafiy", "Abror Hidoyatov", "Olim Xo'jayev"], "B", page=3))
Q.append(single(9, 2.2, "Tarixiy davlatni aniqlang.\nBu davlat XVIII asrdan e'tiboran, inglizlar mustamlakasiga aylana boshladi. Mamlakatdagi iqtisodiy tushkunlik, siyosiy parokandalik va o'zaro urushlar inglizlarning bosib olishi uchun imkoniyat yaratdi.",
    ["Afg'oniston", "Xitoy", "Eron", "Hindiston"], "D", page=3))
Q.append(single(10, 2.2, "Quyida berilgan ma'lumotlar qaysi tarixiy davlat haqida ekanligini aniqlang.\nBozor islohotlari natijasida barqaror iqtisodiy o'sish ta'minlandi, XX asrning so'nggi yillarida bu ko'rsatkich yiliga 9% ni tashkil qildi. Hozir oziq-ovqat eksporti bo'yicha Osiyo mamlakatlari ichida birinchi, sholi eksporti bo'yicha dunyoda ikkinchi o'rinni egallab turibdi.",
    ["Indoneziya", "Vyetnam", "Birma", "Laos"], "B", page=3))
Q.append(single(11, 3.2, "Quyidagi tashkilotlarni ular tashkil etilgan vaqti bilan to'g'ri muvofiqlashtiring.\n1) “Sho'roi Ulamo”; 2) “Sho'roi Islomiya”; 3) “Ittifoqi Muslimin”; 4) “Turkiston o'lka musulmonlar kengashi” (Kraymussovet)\na) 1917-yil aprel; b) 1917-yil sentabr; c) 1917-yil mart; d) 1917-yil iyun.",
    ["1-d, 2-c, 3-b, 4-a", "1-a, 2-c, 3-b, 4-d", "1-d, 2-a, 3-b, 4-c", "1-b, 2-c, 3-d, 4-a"], "A", page=3))
Q.append(single(12, 1.3, "Quyida berilgan ma'lumotlardan qaysi biri XVII asr Yevropa davlatlari tarixi uchun xos emas?",
    ["Germaniya knyazliklari Vena ostonalarida usmoniylarning qo'shini tor-mor keltirdi;", "Prussiya mutlaq monarxiyaga aylandi;",
     "Angliyada «Uzoq muddatli parlament» faoliyat ko'rsatdi;", "Gollandiyaning Ispaniyadan mustaqilligi tan olindi."], "B", page=3,
    flags=["Manbada kalit izohlari bor (1683; Fridrix II davrida (1740—1786); 1640; 1648, Vestfal) — talabaga ko'rsatilmadi"]))
Q.append(single(13, 3.2, "Quyidagilardan bir yilda bo'lib o'tgan voqealar berilgan javobni aniqlang.\n1) SSSR va AQSH o'rtasida SQCH-2 shartnomasi imzolandi; 2) Yevropada Xavfsizlik va hamkorlik kengashining Yakunlovchi akti imzolandi; 3) SSSR bilan AQSH o'rtasida strategik qurollarni cheklash bo'yicha birinchi shartnoma (SQCH-1) imzolandi; 4) Afg'onistonga sovet qo'shinlari kiritildi va xalqaro munosabatlarda yana keskinlik boshlandi.",
    ["2,4", "1,3", "1,2", "1,4"], "D", page=3))
Q.append(single(14, 1.3, "Quyidagi qaysi allomalarimizning 1200 yillik tavallud yubileylari mustaqillik yillarida yurtimizda nishonlangan?\n1) Imom Ismoil Buxoriy; 2) Imom Abu Iso Termiziy; 3) Ahmad al-Farg'oniy; 4) Xoja Ahror Valiyning",
    ["1,2", "2,3", "2,4", "1,4"], "B", page=4))
Q.append(single(15, 2.2, "Quyidagilardan mustaqil O'zbekiston tarixiga oid to'g'ri berilgan ma'lumotlarni aniqlang.\nToshkentda birinchi bo'lib AQShning elchixonasi ochilgan (1) va O'zbekistonning AQShdagi elchixonasi ochilgan (2)\na) 1992-yil b) 1994-yil c) 1996-yil d) 2006-yil",
    ["1-a, 2-c", "1-b, 2-c", "1-b, 2-d", "1-a, 2-d"], "A", page=4))
Q.append(chron(16, 2.2, "Quyidagi tarixiy voqealar (ma'lumotlar) to'g'ri xronologik ketma-ketlikda ko'rsatilgan javobni toping.",
    [y("Vashington konferensiyasida to'rt davlat – AQSH, Buyuk Britaniya, Fransiya va Yaponiya o'rtasida shartnoma imzolanib, ushbu davlatlarning Tinch okeani havzasidagi o'z orollariga egalik qilish huquqlari kafolatlandi;", 1921),
     y("Lozanna tinchlik shartnomasi imzolanib, unda Turkiyaning urushdan keyingi chegaralari belgilab berildi va mustaqilligi tan olindi;", 1923),
     y("Buyuk Britaniya va Fransiya Osiyo va Afrikadagi katta hududlarni boshqarishga mandat oldi.", 1919)],
    ["1,3,2", "3,1,2", "2,3,1", "3,2,1"], "B", 4))
Q.append(single(17, 2.2, "Quyidagi xaritada raqamlar bilan ajratib ko'rsatilgan davlatlarni ularning tarixiga aloqador voqealar bilan to'g'ri muvofiqlashtiring.\na) 1974-yilda chuqur iqtisodiy inqiroz boshlandi; b) 1950 – 1960-yillardagi jadal rivojlanishga qaramasdan, ishchilar harakati avvalgi darajasida qoldi; c) 1980-yillar boshida siyosiy kuchlarda o'zgarish yuz berdi; d) 1960-yillarda sanoat va qishloq xo'jalik mahsulotlarining yirik eksport qiluvchisiga aylandi; e) 1982-yilda Argentina bilan «imperiyachilik tafakkuri»ni namoyon qilgan urush olib bordi.",
    ["1-e; 2-a,d; 3-b; 4-c", "1-e; 2-d; 3-a,b; 4-c", "1-e; 2-b; 3-a,d; 4-c", "1-e; 2-d; 3-a,c; 4-b"], "B",
    kind="image", page=4, image=img(4, (0.527, 0.479, 0.812, 0.652), "v09_q17_map.png")))
Q.append(table(18, 3.2, "Quyidagi jadvalning qaysi qatorlarida tarixiy voqealarning natijalari to'g'ri berilgan?",
    {"headers": ["№", "Voqea", "Natija"],
     "rows": [["1", "1279-yilda mo'g'ullar tomonidan Xitoyning bosib olinishi", "Xitoyda Yuan sulolasiga asos solinishi"],
              ["2", "Shimoliy Amerikada burjua inqilobi (XVIII asrning ikkinchi yarmi)", "Shimoliy Amerika (AQSh) da respublika tuzumining o'rnatilishi"],
              ["3", "Ubaydullaxonning 1537-1538-yillarda Xorazmga hujumi", "Xiva xonligining Buxoro xonligiga bo'ysundirilishi"],
              ["4", "Sinxay inqilobi", "Xitoyda Min sulolasining ag'darilishi"],
              ["5", "1936-yida Ispaniyada fuqarolar urushining boshlanishi", "Ispaniyada Adolf Gitler diktaturasining o'rnatilishi"],
              ["6", "SSSRda Favqulodda holat davlat komiteti (GKChP) ning tuzilishi", "Sovet Ittifoqining parchalanishi"],
              ["7", "1899-1902-yillardagi ingliz-bur urushi", "Transvaal va Oranjning Buyuk Britaniya mulklariga qo'shib olinishi"]]},
    [], ["1, 2, 3, 6, 7", "2, 3, 4, 5, 6", "1, 3, 4, 5, 7", "2, 4, 5, 6, 7"], "A", 5, kind="table_select"))
Q.append(table(19, 3.2, "Jadvalda harflar bilan belgilangan kataklarga quyida berilgan ma'lumotlardan (1-19) moslarini qo'ying.",
    {"headers": ["Asr", "O'zbekiston tarixidagi voqea", "Jahon tarixidagi voqea"],
     "rows": [["a", "b", "Sechjon Buyuk hukmronligining boshlanishi"], ["XIV", "c", "d"],
              ["e", "Xiva xonligi (Xorazm) poytaxtining Vazir shahridan Urganch shahriga ko'chirilishi", "f"],
              ["g", "h", "Yaponiyada Tokugava sulolasi hukmronligining barham topishi"], ["XVIII", "i", "j"],
              ["k", "Rossiya elchisi I.D.Xoxlovning Buxoro xonligiga tashrif buyurishi", "l"]]},
    ["Movarounnahrda sarbadorlar harakatining vujudga kelishi", "XV asr", "Mirzo Ulug'bek hukmronligining yakun topishi",
     "Angliyada «Qizil va oq gullar» urushi", "Xiva xonligiga A.Bekovich-Cherkasskiy boshchiligida ekspeditsiyaning uyushtirilishi", "XVI asr",
     "Fransiyada qirol Filipp IV hukmronligining tugashi", "Xorazmda Arabshohiylar sulolasining hokimiyatga kelishi", "XIII asr",
     "Rus-yapon urushining boshlanishi", "XIX asr", "Shimoliy Xitoyda dastlabki temiryo'lning ishga tushirilishi",
     "portugaliyalik dengizchi Fernando Magellan ekspeditsiyasining boshlanishi", "XX asr", "Buxoro xonligida ashtarxoniylar sulolasi hukmronligining boshlanishi",
     "Afg'oniston davlatining tashkil topishi", "XVII asr", "Qo'qon xonligining tugatilishi", "Angliyada Karl II ning taxtga kelishi"],
    ["a-2, b-3, c-1, d-7, e-6, f-13, g-11, h-18, i-5, j-16, k-17, l-19", "a-6, b-3, c-1, d-4, e-6, f-12, g-14, h-8, i-15, j-10, k-17, l-19",
     "a-2, b-4, c-1, d-7, e-17, f-19, g-14, h-8, i-5, j-16, k-6, l-13", "a-9, b-1, c-3, d-4, e-6, f-12, g-11, h-18, i-15, j-16, k-17, l-19"], "A", 5))
Q.append(single(20, 3.2, "Quyidagi ma'lumotlarni tahlil qilib, Eyler-Venn diagrammasiga mos keladigan javobni aniqlang.\nI — Shayboniyxon; II — Abdullaxon II; III — ikkalasiga ham tegishli.",
    ["I-3,5; II-2,4; III-1", "I-1,2; II-3,4; III-5", "I-3,4; II-2,5; III-1", "I-2,3; II-4,5; III-1"], "A",
    items=["Uning vafotidan so'ng Xuroson (katta qismi) Eron safaviylari tomonidan bosib olindi;",
           "1583-yilda otasi vafot etgach, rasman xon deb e'lon qilindi;",
           "Markaziy hokimiyatni mustahkamlash maqsadida suyurg'ol yer egaligini joriy qildi;",
           "U shayboniylar sulolasining yorqin vakillaridan biri Jonibek Sultonning nabirasi edi;",
           "Eron hukmdori shoh Ismoil Safaviy qo'shinlari bilan to'qnashishi natijasida vafot etdi."],
    kind="venn", page=6, image=img(6, (0.07, 0.095, 0.37, 0.20), "v09_q20_venn.png")))
Q.append(single(21, 1.3, "Fransiyada 1871-yilda tuzilgan Tyer boshchiligidagi hukumatga nisbatan parijliklarda ishonchsizlik paydo bo'lishiga olib kelgan omillar to'g'ri berilgan javobni aniqlang.\n1) hukumat qarorgohi etib Versal shahri tanlanganligi; 2) soliqlar miqdorining oshirib yuborilganligi; 3) qamaldan so'ng aholining qarzlari bo'yicha to'lovlarni to'lashga majbur bo'la boshlaganligi; 4) Frankfurt shahrida imzolangan Prussiya bilan yarash shartnomasi.",
    ["1,3", "1,4", "1,2", "2,3"], "A", page=6))
Q.append(single(22, 2.2, "Quyidagilardan Germaniyada Bismark hukumati katolik cherkovining ta'sirini kamaytirishga qaratilgan tadbirlari to'g'ri ko'rsatilgan javobni aniqlang.\n1) Maktab cherkovdan ajratildi; 2) ruhoniylarning siyosiy tashviqot olib borishi taqiqlandi; 3) xristian dinining provaslav mazhabi davlat dini e'lon qilindi; 4) cherkovda ibodat erkinligiga cheklovlar qo'yildi; 5) ruhoniy kadrlar tayyorlash, ularni vazifalarga tayinlash ishlarini davlat o'z qo'liga oldi.",
    ["1,2,4", "1,3,4", "1,2,5", "1,3,5"], "C", page=6))
Q.append(single(23, 2.2, "Quyidagilardan Toshkent shaxri bilan bog'liq BO'LMAGAN javobni aniqlang.",
    ["1917-yil 12 – 15-noyabr kunlari “turli musulmon guruhlarining birlashgan kengashi” bo'lib o'tdi;",
     "Turkiston o'lkasini boshqarish uchun 9 kishidan iborat Turkiston komiteti tuzilgan;",
     "Butunturkiston musulmonlarining favqulodda IV qurultoyi bo'lib o'tgan;",
     "1917-yil sentabrda Turkiston va Qozog'iston musulmonlari qurultoyi o'tkazilgan."], "C", page=6,
    flags=["Manbada C yonida kalit izohi 'Qo'qon' — talabaga ko'rsatilmadi"]))
Q.append(single(24, 1.3, "O'rta Osiyo davlatlaridan qaysi birida og'ir yillarda aholiga hatto jizya - jon boshi solig'i solinardi?",
    ["Shayboniylar, Buxoro xonligi", "Minglar, Qo'qon xonligi", "Mang'itlar, Buxoro amirligi", "Qo'ng'irotlar, Xiva xonligi"], "A", page=6))
Q.append(single(25, 1.3, "XVII asrda qaysi davlat parlamentning ittifoqchisi sifatida Angliyaga bostirib kiradi?",
    ["Irlandiya", "Shotlandiya", "Prussiya", "Fransiya"], "B", page=6))
Q.append(single(26, 2.2, "Quyidagi hujjatlarni ular qabul qilingan yillari bilan to'g'ri muvofiqlashtirilgan javobni aniqlang.\n1) O'zbekiston Kompartiyasi MKning “Kollektivlashtirish va quloq xo'jaliklarini tugatish to'g'risida”gi qarori; 2) O'zbekiston SSR MIKning “Suv va suvni natsionalizatsiya qilish to'g'risida” va “yer-suv islohoti to'g'risida”gi dekreti; 3) VKP(b) MK Siyosiy byurosining “Yoppasiga jamoalashtirish rayonlarida quloq xo'jaliklarini tugatish tadbirlari to'g'risida”gi qarori.\na) 1925-yil 2-dekabr; b) 1930-yil 17-fevral; c) 1930-yil 26-yanvar.",
    ["1-b, 2-a, 3-c", "1-c, 2-b, 3-a", "1-a, 2-b, 3-c", "1-b, 2-c, 3-a"], "A", page=7))
Q.append(single(27, 2.2, "Quyidagilardan qadimgi Rim tarixiga oid bo'lgan atamalar to'g'ri izohlangan qatorni aniqlang.\n1) Yepiskop – xristian jamolariga peshvolik qilgan ruhoniylar; 2) Parfeonon – Rimdagi barcha xudolar ibodatxonasi; 3) Apostollar – havoriylar Iso Masih izdoshlari; 4) grammatika – chiroyli so'zlash san'ati; 5) Varvarlar – Rimliklarga nisbatan madaniy rivojlanish jihatidan quyi pog'onada turuvchi qabilalar.",
    ["1,2,5", "1,3,5", "1,4,5", "1,3,4,5"], "B", page=7))
Q.append(single(28, 1.3, "Vorislariga barcha diniy e'tiqodlarga birday munosabatda bo'lishni vasiyat qilgan hukumdorni aniqlang.",
    ["O'zbekxon", "Xlodvig", "Chingizxon", "Amir Temur"], "C", page=7))
Q.append(single(29, 1.3, "Dunyo yaratilishidan to 1523-yilgacha bo'lgan O'rta Osiyo, Yaqin va O'rta Sharq mamlakatlarida bo'lib o'tgan ijtimoiy-siyosiy voqealar keng bayon etilgan asar nomi va uning muallifini aniqlang.",
    ["“Habib us-Siyar”, Xondamir", "“Ravzat us-safo”, Muhammad Xovandshoh ibn Mahmud",
     "“Al-Komil fit-tarix”, Ibn al-Asir", "“Firdavs ul-iqbol”, Shermuhammad Munis"], "B", page=7))
Q.append(matching(30, 2.2, "Mualliflar va ularning asarlari to'g'ri moslashtirilgan javobni toping.",
    {"I": "Munavvarqori Abdurashidxonov", "II": "Abdulla Avloniy", "III": "Ismoil G'aspirali"},
    {"a": "“Rahbari muallimin yoki muallimlarga yo'ldosh”", "b": "“Usuli qadim”", "c": "“Adibi soniy”",
     "d": "“Tarjimon”", "e": "“Ikkinchi muallim”", "f": "“Taraqqiy”"},
    ["I – e, II – c, III – a", "I – c, II – e, III – a", "I – e, II – c, III – d", "I – f, II – d, III – c"], "B", 8))
Q.append(matching(31, 2.2, "Chizmada keltirilgan shaxslar va ularga tegishli ma'lumotlar to'g'ri moslashtirilgan javobni toping.",
    {"I": "Kunxo'ja", "II": "Ajiniyoz", "III": "Berdaq"},
    {"a": "“Bo'zatov” dostoni muallifi", "b": "Adabiy merosidan 100 ga yaqin she'r va dostoni yetib kelgan",
     "c": "O'z ijodida ovullarning oddiy ahlini, ularning kundalik mehnati va turmushini kuyladi", "d": "Xivadagi Sherg'ozixon madrasasida o'qigan",
     "e": "1788-1875 yillarda yashab ijod qilgan", "f": "20 yoshdan she'rlar yoza boshlagan"},
    ["I – e, II – a,d, III – f", "I – e, II – d, III – f", "I – c, II – a,d, III – f", "I – f, II – d, III – b"], "C", 8,
    flags=["Kalit (I–c, II–a,d) tekshirilsin: 'Bo'zatov' dostoni odatda Berdaqqa nisbat beriladi"]))
Q.append(single(32, 1.3, "XVI asr 40-yillarida qo'sh hokimiyatchilik tufayli Buxoroda (a) va Samarqandda (b) kimlarning hokimiyati o'rnatildi?",
    ["a-Abdullaxon II; b-Abu Said", "a-Iskandarxon; b-Abdulla Navro'z Ahmadxon", "a-Abdulazizxon; b-Abdulatif", "a-Pirmuhammad; b-Suyunchxo'jaxon"], "C", page=9))
Q.append(block("33-35-test topshiriqlariga mos keluvchi javoblarni (A-F) javob variantlaridan tanlang.",
    {"A": ("XIX asr 70-yillarida Irlandiya muammosi keskinlashdi", 1870), "B": ("Viktoriya vafot etdi va taxtga uning katta o'g'li Eduard VII keldi", 1901),
     "C": ("Fransiya Madagaskarga urush e'lon qildi", 1883), "D": ("Fransiya va Angliya o'rtasida savdo bitimi imzolandi", 1860),
     "E": ("Angliyaning xalqaro mavqeyini yanada yomonlashtirib yuborgan ittifoqchilik shartnomasi imzolandi", 1879),
     "F": ("1899–1902-yillardagi ingliz-bur urushi", 1902)},
    [(33, 2.2, "Berilgan voqealardan qaysi biri eng keyin sodir bo'lgan?", "F"),
     (34, 2.2, "Qaysi voqea natijasi Angliyaning xalqaro maydonda nufuzi tushib ketishiga olib keldi?", "F"),
     (35, 2.2, "Qaysi voqea natijasida Angliya bilan Fransiya o'rtasidagi munosabatlarning iliqlashuvi sodir bo'ldi?", "B")], 9,
    flags=["Kalit rang bilan: 33 va 34 ikkalasi yashil (F), 35 qizil (B). 33 uchun B (1901) va F (1899–1902) yillari yaqin — tekshirilsin",
           "Manba variantlarida yillar yozilgan (C 1883, D 1860, E 'Fransiya, 1879') — talabaga ko'rsatilmadi"]))
Q.append(op(36, "Xitoyda Tan sulolasi davrida barcha yerlar davlatniki deb e'lon qilinadi.", [
    part("a", "Nechanchi yilda qabul qilingan qonunga ko'ra Xitoyda, har bir xo'jalik uy-hovlisidan tashqari 80 mugacha yerni ijaraga olishi mumkinligini aniqlang va yozing.", 1.1, "624", "year"),
    part("b", "1 mu necha sotixga teng ekanligini yozing.", 1.1, "6", "number")], 9))
Q.append(op(37, "Italiya xalqi o'z ahvolini yaxshilash va o'z haq-huquqlari uchun kurash olib borishga majbur bo'lgan.", [
    part("a", "Bu kurash oqibatida, Italiyada qanday partiya tuzilganligini yozing.", 1.5, ["Sotsialistik", "Sotsialistik partiya"]),
    part("b", "1898-yilda Italiyaning qaysi hududida ro'y bergan umumiy ish tashlash 5 kunlik barrikada janglariga aylanib ketdi?", 1.7, ["Milan", "Milanda"])], 10))
Q.append(op(38, "Yapon «iqtisodiy mo'jizasi» arzon neftga asoslangan bo'lib, 1970-yillardagi neft inqirozi Yaponiyani o'z iqtisodiy tizimini keskin o'zgartirishga majbur qildi.", [
    part("a", "1980-yillardan Yaponiyada nechta texnopolislar tashkil qilinganini aniqlang va yozing.", 1.5, "26", "number"),
    part("b", "«Yapon iqtisodiy mo'jizasi» deb yiliga necha foizdan rivojlanishiga aytiladi?", 1.7, "11", "number")], 10))
Q.append(op(39, "XXR rahbariyati tomonidan XXI asrning boshidagi davrga iqtisodiy, harbiy, tashqi siyosiy qudratni oshirish va jahonda sifat jihatidan yangi o'rinni egallash uchun «strategik imkoniyatlar bosqichi» sifatida qaraldi.", [
    part("a", "Xitoy nechanchi yili Jahon savdo tashkilotiga (JST) a'zo bo'lganini yozing.", 1.5, "2001", "year"),
    part("b", "2017-yil oktabrda bo'lib o'tgan XKPning 19-Umumxitoy syezdida qaysi shaxs Xitoy kommunistlarining azaliy maqsadi xitoy xalqining baxti uchun kurash va xitoy millatini tiklash ekanligini ta'kidlaganligini aniqlang va yozing.", 1.7, ["Si Szinpin", "Si Tszinpin", "Si Jinping"])], 10))
Q.append(op(40, "Rossiyada 1613-yildan 1917-yilga qadar Romanovlar sulolasi hukmronlik qilgan.", [
    part("a", "Ushbu sulolaning birinchi (1) va oxirgi (2) vakilini yozing.", 1.1, ["M. Romanov, Nikolay II", "Mixail Romanov, Nikolay II", "Mixail Fyodorovich, Nikolay II"]),
    part("b", "Qaysi hukmdor davrida Rossiya imperiyaga aylanadi?", 1.1, ["Pyotr I", "Buyuk Pyotr"])], 11))
Q.append(op(41, "Fashizmga qarshi kurashda Italyan – German qo'shinlari tomonidan zabt etilgan hududlardagi milliy-vatanparvar kuchlari – general (a)......... boshchiligidagi «Ozod Fransiya» Qarshilik harakati, (b)......... boshchiligidagi Yugoslaviyaning ozodlik harakati katta rol o'ynadi.\nNuqtalar o'rniga mos keluvchi javoblarni yozing.", [
    part("a", "(a) o'rniga mos shaxsni yozing.", 1.1, ["de Goll", "Sharl de Goll"]),
    part("b", "(b) o'rniga mos shaxsni yozing.", 1.1, ["I.B.Tito", "Tito", "Iosip Broz Tito"])], 11))
Q.append(op(42, "Uvaysiy oilasi o'z davrining ilg'or va ma'rifatli oilalaridan edi. Otasi ham o'zbek, ham tojik tilida qalam tebratgan.", [
    part("a", "Amir Umarxon qayerning hokimi bo'lib turgan yillarda Uvaysiy el orasida tanilgan shoira edi?", 1.1, "Marg'ilon"),
    part("b", "Uvaysiyda ijod qobiliyatini yuzaga chiqargan omilni yozing.", 1.1, ["Oiladagi muhit", "Oila muhiti"])], 11,
    flags=["a) qism uchun ball manbada ko'rsatilmagan — 1,1 deb olindi"]))
Q.append(op(43, "Turkiston taraqqiyparvar sarmoyadorlari yoshlarni chet ellarga yuborib, zarur kasblarni egallab, xalqqa foydali xizmat qiladigan yoshlarni va ular uchun qayg'urgan jadidlarni qo'llab-quvvatladilar.", [
    part("a", "Andijonlik qaysi shaxs o'z hisobidan ana shu ishga katta miqdorda mablag' ajratganligini aniqlang va yozing.", 1.1, ["Mirkomil Mirmo'minboyev", "Mirkomilboy Mirmo'minboyev"]),
    part("b", "Shu maqsadda tashkil etilgan “Tarbiyai atfol” jamiyati 1911-yilda 15 nafar, 1912-yilda esa 30 nafar talabani qaysi davlatga o'qishga yuborganlar?", 1.1, ["Turkiya", "Usmonli Turkiya"])], 12))
Q.append(op(44, "1976-yili Amerika Qo'shma Shtatlari o'z mustaqilligining 200 yilligini katta tantanalar bilan nishonladi.", [
    part("a", "Shu yili o'tkazilgan prezidentlik saylovlarida demokratik partiyadan kim g'alaba qozondi?", 1.1, ["Jimmi Karter", "Karter"]),
    part("b", "Uning prezidentlik davrini, ayniqsa, olib borgan tashqi siyosatini muvaffaqiyatli deb bo'lmaydi. Qo'shma Shtatlar siyosati va obro'yiga berilgan juda katta zarbalardan biri 1979-yilgi qaysi davlatdagi inqilob bo'ldi?", 1.1, "Eron")], 12))
Q.append(op(45, "Vatanimiz hududida V–VII asrlarda dehqonchilik maydonlari kengayib, mahsulotlarning ortib borishi, hunarmandchilik buyum va jihozlarga bo'lgan ehtiyoj, savdo-sotiqning avj olishi shaharlarning ravnaqiga ta'sir etdi.", [
    part("a", "Bu davrda maydoni jihatidan eng yirik shahar qaysi ekanligini aniqlang va yozing.", 1.1, "Samarqand"),
    part("b", "Bu davrda qaysi shaharning maydoni 20 gektardan oshmagan? (2 ta shahar nomini yozing)", 1.1, ["Buxoro va Poykand", "Buxoro, Poykand"])], 12))

SOURCE = {
    "file": "Tarix Milliy Sertifikat №9 Javobli.pdf",
    "label": "TMS VI variant",
    "authors": ["Azizjon Alijonov", "Javohir Usmonov"],
    "book_pages": "62-73",
    "obtained_from": "foydalanuvchi (mualliflar do'stlari)",
    "permission_status": "yozma ruxsat kutilmoqda",
    "transcription": "skan sahifalardan qo'lda (vizual) transkripsiya; kalit = mualliflarniki (qizil rang)",
}
TOPICS = {
    "1": "vatan_orta", "2": "jahon_qadimgi", "3": "jahon_orta", "4": "jahon_yangi", "5": "atamalar",
    "6": "atamalar", "7": "jahon_eng_yangi", "8": "vatan_xx", "9": "jahon_yangi", "10": "jahon_eng_yangi",
    "11": "vatan_xx", "12": "jahon_yangi", "13": "jahon_eng_yangi", "14": "vatan_xx", "15": "vatan_xx",
    "16": "jahon_eng_yangi", "17": "jahon_eng_yangi", "18": "aralash", "19": "aralash", "20": "vatan_xonlik",
    "21": "jahon_yangi", "22": "jahon_yangi", "23": "vatan_xx", "24": "vatan_xonlik", "25": "jahon_yangi",
    "26": "vatan_xx", "27": "jahon_qadimgi", "28": "jahon_orta", "29": "vatan_orta", "30": "vatan_xx",
    "31": "vatan_xonlik", "32": "vatan_xonlik", "33-35": "jahon_yangi", "36": "jahon_orta", "37": "jahon_yangi",
    "38": "jahon_eng_yangi", "39": "jahon_eng_yangi", "40": "jahon_yangi", "41": "jahon_eng_yangi", "42": "vatan_xonlik",
    "43": "vatan_xx", "44": "jahon_eng_yangi", "45": "vatan_orta",
}
write("v09", SOURCE, Q, TOPICS, "points — mualliflar ko'rsatgan og'irliklar (rasmiy emas)")
