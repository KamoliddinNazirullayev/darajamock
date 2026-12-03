#!/usr/bin/env python3
"""15-variant (D. Tilavaddinov, "1 – VARIANT") — matnli PDF'dan transkripsiya. Kalit — manbadagi sariq marker.
Manbada ballar ko'rsatilmagan: standart milliy sertifikat ballari (STD_POINTS, v07 bilan bir xil) olindi.
Ishga tushirish: python3 scripts/build_v15.py [PDF yo'li]  (PDF berilsa rasmlar qayta qirqiladi)"""
import sys
import pathlib
sys.path.insert(0, str(pathlib.Path(__file__).parent))
from exambuild import single, chron, matching, table, block, op, part, crop, write, STD_POINTS as P  # noqa: E402

PDF = sys.argv[1] if len(sys.argv) > 1 else None
img = lambda page, rect, name: crop(PDF, page, rect, name) if PDF else f"/exam-img/{name}"
y = lambda text, year: {"text": text, "year": year}
OPEN_PTS = {36: (1.1, 1.1), 37: (1.5, 1.7), 38: (1.5, 1.7), 39: (1.5, 1.7)}
op_pts = lambda n: OPEN_PTS.get(n, (1.1, 1.1))

Q = []
Q.append(single(1, P[1], "Quyidagilardan nomuvofiqlikka yo'l qo'yilgan javobni belgilang.",
    ["Sargon I – Shummer-Akkad davlati hukmdori", "U-Di – Sin sulolasi hukmdori (Xitoy)", "Kiaksar – Midiya davlati podshosi", "Ashoka – Mauriya davlati podshosi"], "B", page=1))
Q.append(single(2, P[2], "Quyida berilgan hukmdorlar va ularga oid ma'lumotlar (faoliyati) TO'G'RI moslashtirilgan javobni aniqlang.\n1) Kir II; 2) Doro I; 3) Oktavian.\na) Falastin va Finikiya hududlari forslar tomonidan bosib olindi; b) Bolqon yarimoroli sharqida joylashgan Frakiya bosib olindi; c) Fors qo'shinlari “Fermopil jangi”da yunonlarga qarshi jang olib bordi; d) Dunay daryosi bo'ylarida yashovchi daklar bilan urushlar olib borildi; e) Spartak qo'zg'olonini bostirishga muvaffaq bo'ldi; f) Brut boshliq Respublika tarafdorlarini tor-mor etadi.",
    ["1 – a; 2 – b; 3 – d", "1 – b; 2 – c; 3 – f", "1 – a; 2 – b; 3 – f", "1 – a; 2 – c; 3 – f"], "C", page=1))
Q.append(single(3, P[3], "Quyidagi javoblardan mantiqan mosini aniqlang.\nO'rta asrlarda janubiy slavyanlar bolgarlar, slovenlar … .",
    ["polyaklar, slovaklar", "ruslar, belaruslar", "chexlar, ukrainlar", "xorvatlar, chernogerlar"], "D", page=1))
Q.append(chron(4, P[4], "Quyidagi ma'lumotlar to'g'ri xronologik ketma-ketlikda berilgan javobni aniqlang.",
    [y("Birinchi Bolqon urushi boshlandi;", 1912), y("AQShda fuqarolar urushi yakunlandi;", 1865), y("“Shimoliy Germaniya Ittifoqi” tashkil topdi;", 1866),
     y("“Xitoy uyushmalari ittifoqi” siyosiy uyushmasi tashkil topdi;", 1905),
     y("Yaponiyada tokugava sulolasining oxirgi syoguni imperator Mutsuxito foydasiga oliy hokimiyatdan voz kechdi;", 1867),
     y("Istanbulda harbiy-tibbiy bilim yurti kursantlari yashirin “Birlik va taraqqiyot” tashkilotini tuzdilar.", 1889)],
    ["2, 3, 5, 6, 4, 1", "6, 3, 2, 5, 1, 4", "2, 5, 3, 6, 4, 1", "2, 3, 6, 5, 4, 1"], "A", 1))
Q.append(matching(5, P[5], "Quyida berilgan atamalar va ularning izohi TO'G'RI moslashtirilgan javobni aniqlang.",
    {"I": "Ssuda", "II": "Subsidiya", "III": "Proteksionizm", "IV": "Anneksiya", "V": "Shovinizm"},
    {"a": "Bir davlat hududini yoki bir qismini boshqa davlatga zo'rlik bilan qo'shib olinishi",
     "b": "Ishlab chiqarish, texnika, texnologik jarayonlarni zamonaviy talablarga moslash, yangilanish jarayoni",
     "c": "Moddiy boyliklar garovi hisobiga foiz to'lash va qaytarib berish sharti bilan muayyan muddatga qarzga beriladigan pul yoki moddiy boylik",
     "d": "Ichki bozorni ma'lum cheklovlar orqali chet el raqobatidan himoyalashga qaratilgan siyosat",
     "e": "Davlat yoki biron-bir muassasa tomonidan boshqa davlat, muassasa, alohida shaxsga ko'rsatilgan moliyaviy yoki moddiy yordam",
     "g": "Kishilarni ko'pincha tor, o'ta mutaassib va ekstremistik qarashlar doirasida birlashishi, umumiy diniy yo'nalishdan chetga chiqish",
     "h": "Irqiy ayirmachilik va milliy nizolarni avj oldirishga urunuvchi o'taketgan millatchilik"},
    ["I – b; II – e; III – d; IV – a; V – h", "I – e; II – c; III – b; IV – a; V – g", "I – c; II – e; III – d; IV – a; V – g", "I – c; II – e; III – d; IV – a; V – h"], "D", 2))
Q.append(matching(6, P[6], "Quyida berilgan atamalar va ularning izohi TO'G'RI moslashtirilgan javobni aniqlang.",
    {"I": "Konvertatsiya", "II": "Genotsid", "III": "Direktiva", "IV": "Retsessiya", "V": "Koalitsiya"},
    {"a": "Yuqori tashkilotning unga bo'ysunuvchi tashkilotlarga beradigan ko'rsatmasi, bajarilishi lozim bo'lgan hujjat",
     "b": "Irqiy kamsitishning eng ashaddiy ko'rinishi",
     "c": "Milliy valutani amaldagi kurs bo'yicha boshqa xorijiy valutalarga erkin va cheklanmagan miqdorda almashtirilishi",
     "d": "Aholini ayrim guruhlarini yoki butun boshli xalqlarni siyosiy, irqiy, milliy, etnik yoki diniy belgilar asosida qirg'in qilish",
     "e": "Davlat yoki partiya jamoat va olimlar vakillarining muayyan masalani muhokama etish uchun yig'ilishi",
     "g": "Iqtisodiyotda ishlab chiqarishning nisbatan mo'tadil pasayishi yoki iqtisodiy o'sish sur'atlarining sekinlashuvi",
     "h": "Umumiy maqsadga erishish uchun ayrim shaxslar, siyosiy partiyalar, davlatlar o'rtasida tuziladigan ittifoq"},
    ["I – c; II – d; III – a; IV – g; V – h", "I – a; II – d; III – e; IV – g; V – h", "I – c; II – d; III – a; IV – g; V – e", "I – a; II – d; III – c; IV – g; V – e"], "A", 3))
Q.append(single(7, P[7], "Quyidagi ma'lumotlar qaysi tarixiy shaxs haqida ekanligini aniqlang.\nXIX asr oxirida Hindistonda ushbu shaxs rahbarligida “so'l” – radikal oqim shakllandi. U xalqining milliy ongini uyg'otish, milliy g'ururini ko'tarish yo'lidan bordi. Tez orada u Puna shahrida mustaqil o'rta maktab tashkil qildi. “Kesari” gazetasi tashkil etildi. Hindiston sharoitida qurolli qo'zg'olon yo'li bilan ozodlikka chiqishning iloji yo'qligini anglab u qarshi chiqishning “kuch ishlatmaslik” yo'lini tanladi. Bu usulda asosiy e'tibor ingliz tovarlarini boykot qilishga qaratilgan edi.",
    ["Svami Vivekananda", "Mahatma Gandi", "Bal Gangatxara Tilak", "Ramakrishna Paramahamsa"], "C", page=3))
Q.append(single(8, P[8], "Tarixiy shaxsni aniqlang.\nUshbu shaxs 1895-yili Qo'qon uyezdida tug'ilgan. Turkistondagi milliy-ozodlik harakatlarining ko'zga ko'ringan namoyondalaridan. 1920-yil 3-mayda u boshchiligida Turkiston – turk mustaqil islom jumhuriyati tashkil topadi. U shu davrdan boshlab istiqlolchilik harakatlariga bosh bo'ladi. 1921-yil noyabrda u Farg'ona istiqlolchilik tuzilmalari boshqaruvini qo'rboshi Muhiddinga topshirib o'zi Sharqiy Buxoroga so'ngra Afg'onistonga o'tib ketadi.",
    ["Madaminbek", "Katta Ergash", "Shermuhammadbek", "Fuzayl Maxsum"], "C", page=4))
Q.append(single(9, P[9], "Tarixiy davlatni aniqlang.\nTinimsiz o'zaro urushlar, qo'zg'olonlar natijasida XVIII asrga kelib, ushbu davlat ham iqtisodiy, ham siyosiy inqirozga yuz tutdi. Bu esa mamlakatga Yevropa mustamlakachilarining kirib kelishi uchun imkoniyat yaratdi. Bu davrda ushbu davlatga ko'plab Yevropa davlatlari, birinchi o'rinda, Angliya va Fransiya ham chor Rossiyasining mustamlakachilik obyektiga aylandi. Natijada ushbu davlat yuqoridagi davlatlar bilan bir necha bor teng bo'lmagan shartnomalar imzolab, ularning iqtisodiy va siyosiy ekspansiyasiga keng yo'l ochib berdi.",
    ["Turkiya", "Hindiston", "Afg'oniston", "Eron"], "A", page=4,
    flags=["Kalit A (Turkiya) — ta'rif (Angliya, Fransiya va Rossiya bilan teng bo'lmagan shartnomalar, XVIII asr inqirozi) Eronga ham mos; tekshirilsin"]))
Q.append(single(10, P[10], "Tarixiy davlatni aniqlang.\nUshbu davlat XII – XIII asrlarda mavjud bo'lib, poytaxti Bolasog'un shahri bo'lgan. Ushbu davlatning asoschisi Yeylul Dashi. Bu davlatning jangavor qo'shinlari Shosh va Farg'onaga, so'ngra Zarafshon va Qashqadaryo viloyatiga bostirib kiradi. 1137-yili Xo'jand yaqinida qoraxoniylarning eloqxoni Mahmudga qaqshatqich zarba beradi. O'zaro sulh tuzilib, qoraxoniylardan katta tovon olingach, o'z yurtlariga qaytib ketadilar. 1141-yilda Qoraxoniylar davlatini bosib oladi.",
    ["Ko'niya sultonligi", "G'aznaviylar davlati", "Sharqiy Qoraxoniylar davlati", "Qoraxitoylar davlati"], "D", page=4))
Q.append(single(11, P[11], "Quyidagi hukmdorlarga tegishli ma'lumotlar to'g'ri muvofiqlashtirib berilgan javobni aniqlang.\nA – Aleksandr I; B – Nikolay I.\n1) Eron – Rossiya o'rtasida Turkmanchoy shartnomasi imzolandi; 2) Qrim urushi boshlandi; 3) Rossiya imperiyasi Austerlis jangida ishtirok etdi; 4) Sirdaryoning Orol dengiziga quyilishi joyida Raim qal'asi qurildi; 5) Xiva xonligiga Bekovich-Cherkasskiy boshchiligida harbiy ekspeditsiyasi yuborildi; 6) Rossiya – Xiva o'rtasida “Majburiyatlar akti” imzolandi; 7) Rossiya imperiyasi tomonidan Kichik Juz xonligi bosib olindi; 8) O'rta Osiyoning Rossiya tomonidan bosib olinishining 2-bosqichi boshlandi; 9) Tilzit shartnomasi imzolandi.",
    ["A – 3, 7, 9; B – 1, 2, 4, 6", "A – 3, 5, 9; B – 2, 4, 7, 8", "A – 2, 5, 9; B – 1, 3, 4, 6", "A – 4, 5, 9; B – 1, 4, 6, 8"], "A", page=4))
Q.append(single(12, P[12], "Shayboniylar hukmronligi davrida xonlikda barcha yerlar davlat mulki edi. Yerni tasarruf etish xonning ixtiyorida bo'lgan. Bu davrida bevosita xonning o'ziga tegishli yerlar mulki xos deb atalib, bu yerdan olingan daromadlar nimalar uchun sarflangan?",
    ["qo'shin xarajatlari uchun", "davlatning ziyolilari, olimlari shayxlari ehtiyojlari uchun berilgan",
     "xonning xarajatlariga hamda vaqflarga xayr-ehson uchun", "yangi binolar qurish, suv inshootlari, ko'priklar, bozorlar qurish va ta'mirlash uchun"], "C", page=5))
Q.append(single(13, P[13], "Quyida berilgan ma'lumotlardan qaysi biri XIX asr O'rta Osiyo davlatlari tarixi uchun xos emas?",
    ["“Po'latxon” qo'zg'oloni bo'lib o'tdi", "Yetimxon boshchiligidagi qo'zg'olon bo'lib o'tdi", "Dinnosirbek qo'zg'oloni bo'lib o'tdi", "Jizzaxda mardikorlikka qarshi ommaviy qo'zg'olon bo'lib o'tdi"], "D", page=5))
Q.append(single(14, P[14], "Qo'qon xonligida yer egalik shakliga ko'ra amlok, xususiy va vaqf yerlarga bo'lingan. Amlok yerning ma'lum bir qismi xonga tegishli bo'lib u 3 qismga bo'lingan. Quyida berilganlardan ushbu yerlarning nomlari to'g'ri ko'rsatilgan javobni aniqlang.\n1) xos mulk; 2) amloku xossa; 3) mulki maxsusa; 4) chek yerlar; 5) mulki hur; 6) taqiq yerlar; 7) mulki inju",
    ["1, 4, 7", "1, 4, 6", "2, 4, 6", "3, 5, 6"], "B", page=5))
Q.append(single(15, P[15], "1951-yili qaysi davlatlar ishtirokida Yevropa ko'mir va po'lat birlashmasi (YKPB) nomli tashkilot tuziladi?\n1) Buyuk Britaniya; 2) Fransiya; 3) Italiya; 4) Daniya; 5) Belgiya; 6) GFR; 7) Norvegiya; 8) Niderlandiya; 9) Lyuksemburg",
    ["2, 3, 5, 6, 8, 9", "1, 2, 3, 6, 7, 9", "2, 4, 5, 6, 8, 9", "1, 3, 4, 5, 6, 9"], "A", page=5))
Q.append(chron(16, P[16], "Quyidagi ma'lumotlar to'g'ri xronologik ketma-ketlikda berilgan javobni aniqlang.",
    ["Buxoro xoni Ubaydullaxon poytaxtni Samarqanddan Buxoroga ko'chirtirdi;", "Ibrohimbiy Samarqandni egallab kuyovi Rajab sultonni taxtga o'tqazdi;",
     "Boqi Muhammadxon Eron safaviylariga zarba berib, Balxni qayta egalladi;", "Xiva xoni Arab Muhammadxonning hukmronligi yakunlandi;",
     "Buxoro xoni Abdulazizxonning hukmronlik davri boshlandi;", "Orolbo'yi o'zbeklari va qoraqalpoqlar Xiva xonligi hokimiyatini tan oldi"],
    ["3, 1, 4, 5, 2, 6", "1, 3, 4, 5, 2, 6", "4, 1, 3, 2, 6, 5", "1, 4, 3, 5, 6, 2"], "B", 5))
Q.append(single(17, P[17], "Quyida berilgan xaritadagi qaysi raqamlar ostidagi davlatlar ishtirokida 2015-yil fevralda MINSK – 2 shartnomasini imzolanadi?",
    ["2, 5, 7, 9", "1, 4, 6, 8", "2, 4, 6, 7", "3, 4, 8, 9"], "C",
    kind="image", page=6, image=img(6, (0.13, 0.11, 0.885, 0.462), "v15_q17_map.png"),
    flags=["Xaritada manba suv belgisi ('Tilavaddinov') bor — almashtirish kerak"]))
Q.append(table(18, P[18], "Voqea va uning natijasi TO'G'RI ko'rsatilgan javobni aniqlang.",
    {"headers": ["№", "Voqea", "Natija"],
     "rows": [["1", "1877-yil 24-aprel kuni Rossiya imperiyasi Usmonli davlatiga urush e'lon qildi", "San-Stefano shartnomasi imzolandi"],
              ["2", "1911-yil Italiya Liviyaga hujum qildi", "Italiya – Usmonli davlati urushi kelib chiqdi"],
              ["3", "Ikkinchi Bolqon urushida Bolgariya mag'lub bo'ldi", "Bolgariyada hokimiyat tepasiga inglizparast hukumat keldi"],
              ["4", "1894-1895-yilda Yaponiya-Xitoy urushi bo'lib o'tdi", "Simonoseki sulhi imzolandi"],
              ["5", "1914-yili “Yangi Xitoy Konstitutsiyasi” qabul qilindi", "Sun Yat Sen prezident sifatida cheklanmagan hokimiyatga ega bo'ldi"],
              ["6", "1878-yili “Berlin traktati” deb nomlangan hujjat qabul qilindi", "Rossiyaga Kavkazning Botumi, Kars, Ardagan hududlari berildi"],
              ["7", "1904-yilgi Rus-Yapon urushi", "Birinchi rus inqilobi sodir bo'ldi"]]},
    [], ["1, 2, 4, 6, 7", "1, 2, 4, 5, 7", "2, 3, 4, 5, 7", "2, 4, 5, 6, 7"], "A", 6, kind="table_select"))
Q.append(table(19, P[19], "Jadvalda harflar bilan belgilangan kataklarga quyida berilgan ma'lumotlardan moslarini qo'yib, to'g'ri javobni aniqlang.",
    {"headers": ["Asr", "O'zbekiston tarixidagi voqea", "Jahon tarixidagi voqea"],
     "rows": [["a", "Qarluqlarning kattagina qismi musulmon dinini qabul qildi", "b"], ["XVI", "c", "Angliyada hokimiyat tepasiga Yelizaveta I keldi"],
              ["d", "Angliya mintaqaviy aloqalarni yo'lga qo'yish uchun M.Murkfotni Buxoro amirligiga yuboradi", "e"],
              ["XII", "f", "Papa Innokentiy III yangi salib yurishlarini tashkil etishga kirishdi"],
              ["g", "Alouddavla Ulug'bekning katta o'g'li Abdullatifning qo'shinini tor-mor qilib, uni asirga oldi", "h"]]},
    ["IX asr", "Chexiya davlatiga asos solindi", "XVII asr", "asteklar tomonidan katta ko'l o'rtasidagi orollarda Tenochtitland shahriga asos solindi",
     "Hindistondagi Boburiylar saltanati bilan Buxoro xonligi (shayboniylar) o'rtasida o'zaro munosabatlar o'rnatildi",
     "Buxoro xoni Imomqulixon tomonidan Toshkent qozoqlardan ozod qilindi", "XV asr", "Angliyada hokimiyat tepasiga Tyudorlar sulolasi keldi",
     "Rossiya Boltiq dengiziga chiqish huquqini qo'lga kiritdi", "XIX asr", "XVIII asr", "(manbada 12-band yo'q)",
     "AQSh Kongressi janubdagi sobiq isyonchilarga umumiy afv berish to'g'risida qonun qabul qildi", "Albaniya mustaqillikka erishdi",
     "Nishopur, Ray, Marv shaharlari Xorazmshohlar (Anushteginiylar) davlati tarkibiga qo'shib olindi",
     "Buxoroning Torob qishlog'ida mo'g'ullarga qarshi qo'zg'olon ko'tarildi", "X asr"],
    ["a – 17, b – 2, c – 5, d – 11, e – 13, f – 16, g – 7, h – 9", "a – 17, b – 2, c – 5, d – 10, e – 13, f – 15, g – 7, h – 8",
     "a – 1, b – 2, c – 6, d – 10, e – 14, f – 15, g – 3, h – 8", "a – 1, b – 4, c – 5, d – 11, e – 14, f – 16, g – 3, h – 9"], "B", 7,
    flags=["Manba ma'lumotlarida 12-band tushib qolgan (11 dan keyin 13); raqamlash saqlab qolindi"]))
Q.append(single(20, P[20], "Quyidagi ma'lumotlarni tahlil qilib Eyler – Venn diagrammasiga mos keladigan javobni aniqlang.\nXX – XXI asr. I — Buyuk Britaniya; II — Fransiya; III — ikkalasiga ham tegishli.\na) Folklend orollari uchun Argentina bilan urush olib bordi;\nb) 1947-yil oxiriga kelib sanoat ishlab chiqarishning hajmi urushdan oldingi darajasiga yetdi;\nc) 1989-yili inqilob boshlandi;\nd) 1962-yili Jazoirga mustaqillik berildi;\ne) Yevropa Kengashining ta'sischisiga aylandi;\nf) 1958-yil sentyabrda o'tkazilgan referendumda yangi konstitutsiya ma'qullandi;\ng) 1970-yillarning o'rtalarida “To'g'ri yondashuv” nomli dasturiy hujjat qabul qilindi;\nh) 1974-yili chuqur iqtisodiy inqiroz boshlandi;\ni) Yevropa erkin savdo assotsiatsiyasi (YESA)ga a'zo bo'ldi;\nj) Yevropa iqtisodiy hamjamiyati (YIH)ni tuzish haqida Rim shartnomasini imzoladi;\nk) 2016-yil iyun oyida bo'lib o'tgan referendumda mamlakat aholisining 50% dan ortig'i mamlakatning Yevropa Ittifoqidan chiqishi uchun ovoz berdi;\nl) 2007-yili hokimiyat tepasiga “Xalq harakati uchun ittifoq” partiyasi yetakchisi keldi.",
    ["I – a, b, g, i, k; II – d, f, j, l; III – e", "I – a, b, g, j, k; II – d, f, i, l; III – e", "I – a, d, e, g, k; II – b, c, h, l; III – j", "I – a, b, g, j, k; II – d, e, f, l; III – i"], "A",
    kind="venn", page=8, image=img(8, (0.27, 0.105, 0.70, 0.30), "v15_q20_venn.png")))
Q.append(single(21, P[21], "Mamlakatimizning birinchi prezidenti Islom Karimov 2015-yil 29-martda bo'lib o'tgan prezidentlik saylovlarida qaysi partiyadan o'z nomzodini ilgari surgan edi?",
    ["O'zbekiston “Milliy tiklanish” demokratik partiyasi", "O'zbekiston xalq demokratik partiyasi", "O'zbekiston “Adolat” sotsial-demokratik partiyasi", "O'zbekiston Liberal-demokratik partiyasi"], "D", page=8))
Q.append(single(22, P[22], "1924-yil 15-iyulda RKP(b) MK O'rta Osiyo byurosi yangi tashkil etiladigan milliy respublikalar va oblastlarning muvaqqat byurosini tashkil etadi. Unda O'zbeklar byurosi tarkibiga kimlar a'zo sifatida kiritilgan edi?\n1) Porso Xo'jayev; 2) Fayzulla Xo'jayev; 3) Rustam Islomov; 4) Turor Risqulov; 5) Qalandar Odinayev; 6) Akmal Ikromov; 7) Qori Yo'ldosh Po'latov; 8) Vladimir Ivanov; 9) Muxtorjon Saidjonov; 10) Kalugin.",
    ["1, 5, 6, 8, 9, 10", "2, 3, 4, 7, 8, 10", "2, 3, 6, 7, 8, 10", "2, 3, 6, 7, 9, 10"], "D", page=9))
Q.append(single(23, P[23], "XIX asrning birinchi yarmida Qo'qon xonligini boshqargan Muhammad Alixon davriga oid ma'lumotlar to'g'ri berilgan javobni aniqlang.\n1) Toshkentdan chaqirilgan qo'shin bilan qipchoqlar qirg'inini uyushtirdi; 2) Xonlikning janubida joylashgan, asosan, tojik o'troq aholisi yashaydigan Qorategin, Darvoz va Ko'lob hududlarini egalladi; 3) Qashqar aholisining Manjurlarning Sin davlati (Xitoy)ga qarshi ozodlik kurashini qo'llab-quvvatladi; 4) Ohangaron vohasi, Chimkent, Sayram, Turkiston hududlari xonlik tarkibiga qo'shib olindi; 5) Usmonli sultoniga maktub yo'llab Qo'qonga qurol-aslaha ustalarini yuborilishini so'radi; 6) Xonlikning muntazam qo'shinlari soni 12 ming kishiga yetkazildi; 7) Pekinda Xitoy-Qo'qon shartnomasi imzolandi; 8) Raim istehkomini qurilganligidan norozi ekanligini Rossiya imperatoriga ma'lum qildi.",
    ["2, 3, 5, 7", "1, 4, 5, 8", "2, 4, 6, 7", "2, 3, 5, 6"], "A", page=9))
Q.append(single(24, P[24], "Qadimgi Yunonistonning janubidagi Peloponnes yarimorolida joylashgan shahar (davlat) nomi noto'g'ri ko'rsatilgan javob variantini aniqlang.",
    ["Efes", "Olimpiya", "Messena", "Pilos"], "A", page=9,
    flags=["Manbada 'Yunonistonning shimolidagi Peloponnes' — Peloponnes janubda; matn tuzatildi ('janubidagi'), tekshirilsin"]))
Q.append(single(25, P[25], "Xiva xonligida XIX asrning ikkinchi yarmida butun qoraqalpoq urug'larini boshqarish, soliqlarni undirish, harbiy xizmatni o'tash majburiyatlariga doir ishlarni tartibga solish maqsadida qaysi lavozim joriy etiladi?",
    ["Biylar og'asi", "Inoq", "Mahram", "Beklarbegi"], "D", page=9))
Q.append(single(26, P[26], "Buxoro xonligi (shayboniylar)da mavjud bo'lgan lavozimlar va ularning vazifalari to'g'ri moslashtirilgan javobni aniqlang.\nI – To'qsoba; II – Qushbegi; III – Miroxur.\na) Oliy hukmdor bilan shaxzodalar o'rtasidagi aloqalarni o'rnatilgan tartiblar asosida yo'lga qo'yish ishi bilan shug'ullangan; b) ovqat suzish va ichimlik quyish bilan shug'ullangan; c) hukmdor tomonidan tortiq qilingan kiyimlar, harbiy asbob-anjomlar, shuningdek, soliq daftarlariga yig'ilgan xirojni yozib borish bilan shug'ullangan; d) Oliy hukmdor chiqargan hukmlar, yorliqlarni ijrochilarga, muayyan amalga tayinlangan amaldorga yetkazish bilan shug'ullangan; e) ov qurol-aslahalari va ov qushlari, itlariga mas'ul bo'lgan; f) oliy hukmdorga tegishli yilqi, ot-ulov, ularning ta'minoti bilan shug'ullangan; g) elchilarni qabul qilish, elchilarni kutib olish va kuzatish ishlarini tashkil etgan va o'zi ham elchi sifatida boshqa mamlakatlarga borib kelgan.",
    ["I – b, II – g, III – f", "I – a, II – c, III – g", "I – b, II – e, III – f", "I – b, II – c, III – f"], "C", page=9))
Q.append(single(27, P[27], "O'zaro MUVOFIQLIK SAQLANGAN javobni aniqlang.\nI) Qadimgi Misr; II) Zardushtiylik; III) Qadimgi Yunoniston; IV) Qadimgi Rim\na) Xapi; b) Shamash; c) Ganesha; d) Mars; e) Amon-Ra; f) Anaxita; g) Apollon; h) Merkuriy\n1) savdo-sotiq ma'budi; 2) Nil ma'budi; 3) urush ma'budi; 4) Quyosh ma'budi; 5) donishmandlik ma'budi; 6) yorug'lik, musiqa va she'riyat ma'budi; 7) hosildorlik ma'budi",
    ["I-a-2; II-f-5; III-g-6; IV-h-1", "I-a-2; II-f-4; III-h-1; IV-d-3", "I-a-2; II-f-7; III-g-6; IV-h-1", "I-a-2; II-f-7; III-b-4; IV-d-6"], "C", page=10))
Q.append(single(28, P[28], "Rossiya – Usmonli urushi davrida (Qrim urushi) ruslar Sevastopol shahrini ingliz, fransuz va turklardan 350 kun himoya qilishgan. Ushbu mudofaa jangida qatnashgan buyuk rus yozuvchisi to'g'ri ko'rsatilgan javobni aniqlang.",
    ["N.V. Gogol", "F.M. Dostoyevskiy", "A.P.Chexov", "L.N. Tolstoy"], "D", page=10))
Q.append(single(29, P[29], "Arab xalifaligi davrida qurilgan “Qaroviyin” ilm dargohi faoliyat ko'rsatgan hudud (davlat) nomi to'g'ri berilgan javobni aniqlang.",
    ["Iroq", "Misr", "Tunis", "Marokash"], "D", page=10))
Q.append(single(30, P[30], "To'g'ri ma'lumot berilgan javobni aniqlang.",
    ["1994-yili Xorazmda davlat qo'g'irchoq teatrlari ish boshladi", "2000-yil O'zbek davlat akademik drama teatriga Prezident farmoni bilan “Milliy teatr” maqomi berildi",
     "2008-yili Boysun madaniy muhiti YuNESKO tomonidan yuritiladigan insoniyatning nomoddiy madaniy merosi ro'yxatiga kiritildi",
     "2004-yili Toshkent davlat konservatoriyasi O'zbekiston davlat konservatoriyasiga aylantirildi"], "C", page=10))
Q.append(matching(31, P[31], "Mualliflar va ularning asarlari TO'G'RI moslashtirilgan javobni aniqlang.",
    {"1": "Hofiz Tanish Buxoriy", "2": "Sulton Ali", "3": "Muhammad Hakimxon", "4": "Shodmon Vohidov", "5": "Azamat Ziyo"},
    {"a": "“O'zbek davlatchiligi tarixi”", "b": "“Muzakkiri ahbob”", "c": "“O'zbek xalqining kelib chiqish tarixi”", "d": "“Abdullanoma”",
     "e": "“Muqaddimayi dastur al-iloj”", "f": "“Muntaxabi Jome' va tavorixi shoni”", "g": "“Qo'qon xonligi tarixi”", "h": "“Muntaxab at-tavorix”"},
    ["1 – d, 2 – e, 3 – h, 4 – g, 5 – a", "1 – b, 2 – f, 3 – d, 4 – a, 5 – g", "1 – d, 2 – f, 3 – h, 4 – c, 5 – a", "1 – h, 2 – e, 3 – f, 4 – g, 5 – c"], "A", 11))
Q.append(matching(32, P[32], "Mualliflar va ularning asarlari TO'G'RI moslashtirilgan javobni aniqlang.",
    {"1": "Lyudvig van Betxoven", "2": "Iogann Sebastyan Bax", "3": "Rixard Shtraus", "4": "Gustav Maler", "5": "Naoe Kinosito"},
    {"a": "“Fantaziya yo'lida sonata”", "b": "“Gullar oshig'i”", "c": "“Yashamagan yaxshi”", "d": "“Jasoratning qonli belgisi”",
     "e": "“Bolaning sehrli shoxi”", "f": "“Figaroning uylanishi”", "g": "“Olovli ustun”", "h": "“Matto bayon etgan buyuk musibat”"},
    ["1 – h, 2 – a, 3 – b, 4 – f, 5 – g", "1 – a, 2 – f, 3 – d, 4 – h, 5 – c", "1 – a, 2 – h, 3 – b, 4 – e, 5 – g", "1 – a, 2 – f, 3 – b, 4 – h, 5 – g"], "C", 11))
Q.append(block("33-35 – TEST topshiriqlariga mos keluvchi javoblarni (A – F) javob variantlaridan tanlang.",
    {"A": ("Tehron konferensiyasi", 1943), "B": ("Sevr shartnomasi", 1920), "C": ("Brest-Litovsk shartnomasi", 1918),
     "D": ("Bryussel konferensiyasi", 1890), "E": ("Berlin traktati", 1878), "F": ("Myunxen kelishuvi", 1938)},
    [(33, P[33], "Qaysi voqea natijasida qul savdosi taqiqlanadi va Afrikadan qullarni maxfiy olib ketilishiga qarshi kurash boshlanadi?", "D"),
     (34, P[34], "Qaysi voqea natijasida Rossiyaning Kavkazdagi Kars, Ardagan, Botumi hududlari Usmonli davlatiga berildi?", "C"),
     (35, P[35], "Quyidagi voqealar orasidan ENG KEYIN sodir bo'lganini aniqlang.", "A")], 12))
a, b = op_pts(36)
Q.append(op(36, "919-yili Saksoniya gersogi Genrix Sharqiy Frank davlati hukmdori deb e'lon qilindi. 962-yilda Otton I qirollik unvoniga qanoatlanmay, Italiyaga yurish qilib, Rim papasi Ioann XII tomonidan imperator deb e'lon qilishiga erishadi. Shu tariqa Muqaddas Rim imperiyasi paydo bo'ldi.", [
    part("a", "Ikkinchi salib yurishlari davrida Muqaddas Rim imperiyasi hukmdori bo'lgan shaxs ismini aniqlang va to'liq yozing.", a, "Konrad III"),
    part("b", "Ushbu hukmdor qaysi sulola vakili ekanligini aniqlang va yozing.", b, ["Shtaufen", "Shtaufenlar"])], 12))
a, b = op_pts(37)
Q.append(op(37, "1948-yili Isroil va Falastin davlatini tuzish rejasini arab aholisi adolatsiz deb hisobladi va qabul qilmadi. Shu davrdan boshlab falastin xalqining o'z davlatini tuzish uchun kurashi boshlanadi.", [
    part("a", "Isroil va FATX delegatsiyalari Falastin avtonomiyasini tuzish to'g'risida kelishuv shartnomasi qaysi davlatda boshlangan muzokaralar natijasida imzolangan?", a, "Norvegiya"),
    part("b", "Ushbu kelishuv shartnomasiga guvoh va kafil sifatida ishtirok etgan AQSh prezidentini aniqlang va yozing.", b, ["Bill Klinton", "Klinton"])], 12))
a, b = op_pts(38)
Q.append(op(38, "1909-yilda Rossiya imperiyasi va Italiya o'rtasida Bolqon yarimorolidagi o'z manfaatlarini quvvatlovchi shartnoma imzolandi.", [
    part("a", "Ushbu shartnomaga ko'ra Rossiya va Italiya qaysi davlatning Bolqon mamlakatlariga suqilib kirishiga qat'iy qarshilik ko'rsatishga kelishib oldilar?", a, "Avstriya-Vengriya"),
    part("b", "Ushbu shartnoma imzolangan davrda Italiya qiroli bo'lgan shaxsni aniqlang va to'liq yozing.", b, "Viktor Emmanuel III")], 13))
a, b = op_pts(39)
Q.append(op(39, "G'aznaviylar davlati hududi Mahmud G'aznaviy hukmronligi davrida ancha kengaytirildi. Uning davrida G'aznaviylar davlati Sharqning eng qudratli davlatlaridan biriga aylangan.", [
    part("a", "1017-yili Mahmud G'aznaviy kuyovi xorazmshoh Ma'mun ibn Ma'munga uyushtirilgan suiqasddan so'ng shu yilning bahorida Xorazmga yurish qiladi. G'aznaviylar va Xorazm o'rtasida jang qayerda bo'lganini aniqlang va yozing.", a, "Hazorasp"),
    part("b", "Xorazm egallangach, ushbu hududga noib etib tayinlangan shaxs nomini aniqlang va yozing.", b, "Oltuntosh")], 13))
a, b = op_pts(40)
Q.append(op(40, "Ikkinchi jahon urushi tugashi bilan Hindistondagi hind va musulmon diniy jamoalari o'rtasida kelishmovchilik yanada keskinlashdi. Shunday murakkab sharoitda 1947-yil 15-avgust kuni ikki mustaqil davlat – Hindiston va Pokiston tashkil topganligi e'lon qilindi. Ammo Hindistonning bo'linishi paytidagi mojarolarda odamlarning ommaviy o'ldirilishi uzoq yillar davom etgan Hindiston va Pokiston o'rtasidagi o'zaro dushmanlik hissini shakllantirdi.", [
    part("a", "Hindiston va Pokiston o'rtasidagi “Toshkent deklaratsiyasi”ni imzolagan Hindiston hukumati boshlig'i nomini aniqlang va yozing.", a, ["Shastriy", "Lal Bahodur Shastriy"]),
    part("b", "Ushbu davrda O'zbekiston SSR Ministrlar sovetining raisi lavozimida faoliyat yuritayotgan shaxs nomini aniqlang va yozing.", b, "Rahmonqul Qurbonov")], 13))
a, b = op_pts(41)
Q.append(op(41, "XV asr o'rtalariga kelib Temuriylar davlatida taxt uchun kurashlar kuchayib ketadi. Mirzo Ulug'bekning o'g'li Abdullatif fitna natijasida o'ldirilgach, muxolifatchi kuchlar Samarqandda Shohruxning nabirasi Mirzo Abdulloni, Buxoroda Mironshohning nabirasi Abu Saidni hukmdor qilib ko'tarishdi. Oqibatda ular o'rtasida hokimiyat uchun kurash boshlanib ketdi.", [
    part("a", "1451-yili Abulxayrxon katta qo'shin bilan Abu Said yordami va ishtirokida qaysi hududlar orqali Samarqandga, Mirzo Abdulloga qarshi yurish qiladi (3 ta hudud nomini yozing).", a, ["Toshkent, Chinoz, Jizzax", "Toshkent, Chinoz va Jizzax"]),
    part("b", "Bu davrda Xuroson kimning tasarrufida edi?", b, ["Alouddavla", "Alouddavla Mirzo"])], 14))
a, b = op_pts(42)
Q.append(op(42, "1511-yili Xorazmda shaybon avlodi bo'lgan arabshohiylar sulolasi hokimiyat tepasiga keldi. Shu tariqa O'rta Osiyoda ikkinchi o'zbek davlati – Xiva xonligi tashkil topdi.", [
    part("a", "Elbarsxon hukmronligi davrida Xiva xonligi janubda qayerlargacha bo'lgan hududlarni bo'ysundirishga erishadi?", a, ["Atrok, Saraxs", "Atrok va Saraxs"]),
    part("b", "1538-yili Xorazmga noib etib tayinlangan Buxoro xonining o'g'li – Abdulazizni Xorazmdan quvib chiqargan shaxs nomini aniqlang va yozing.", b, ["Dinmuhammad sulton", "Dinmuhammad"])], 14))
a, b = op_pts(43)
Q.append(op(43, "Ikkinchi jahon urushidan so'ng qudratli davlatga aylangan AQSh SSSR bilan sovuq urushga kirishdi, Koreya, Vyetnam, va Osiyoning boshqa hududlarida bir qator urushlar olib bordi.", [
    part("a", "Qaysi AQSh prezidenti davrida sodir bo'lgan voqea Janubi-sharqiy Osiyoda Amerika tajovuzining to'liq mag'lubiyatga uchraganini ko'rsatib berdi?", a, ["Richard Nikson", "Nikson"]),
    part("b", "Ushbu voqea (a) natijasida yagona mamlakat bo'lib birlashgan davlat nomini aniqlang va yozing.", b, "Vyetnam")], 15,
    flags=["43a: Saygon 1975-yilda (Ford davrida) qulagan; kalit 'Nikson' tekshirilsin"]))
a, b = op_pts(44)
Q.append(op(44, "Rossiya imperiyasi tomonidan 1847-1885-yillarda amalga oshirilgan harbiy yurishlar natijasida O'rta Osiyo hududida bir necha viloyatlar (guberniyalar) tashkil qilinadi.", [
    part("a", "Tarkibiga Krasnovodsk, Mang'ishloq va Tajan kabi hududlar kirgan viloyat nomini aniqlang va yozing.", a, ["Kaspiyorti viloyati", "Kaspiyorti"]),
    part("b", "Tarkibiga G'azali, Chimkent, Avliyoota kabi hududlar kirgan viloyat nomini aniqlang va yozing.", b, ["Sirdaryo viloyati", "Sirdaryo"])], 15))
a, b = op_pts(45)
Q.append(op(45, "O'zbekiston SSR tarkibida Tojikiston Avtonom Sovet Sotsialistik Respublikasi (Tojikiston ASSR) tuzilganligi haqida deklaratsiya qabul qilingan yili O'zbekiston SSR MKning birinchi kotibi (a), hamda O'zbekiston SSR Xalq Komissarlari Sovetining raisi (b) lavozimlarida faoliyat yuritayotgan shaxslar nomini aniqlang va yozing.", [
    part("a", "(a) shaxs nomini yozing.", a, ["Vladimir Ivanov", "V. Ivanov"]),
    part("b", "(b) shaxs nomini yozing.", b, "Fayzulla Xo'jayev")], 15))

SOURCE = {
    "file": "Milliy Sertifikat №15 JAVOBLI.pdf",
    "label": "Tilavaddinov · 1-variant",
    "authors": ["Davlatmirzo Tilavaddinov"],
    "book_pages": "1-15",
    "obtained_from": "foydalanuvchi",
    "permission_status": "yozma ruxsat kutilmoqda",
    "transcription": "matnli PDF'dan ko'chirildi; kalit = sariq marker; ballar manbada yo'q — standart ballar",
}
TOPICS = {
    "1": "jahon_qadimgi", "2": "jahon_qadimgi", "3": "jahon_orta", "4": "jahon_yangi", "5": "atamalar",
    "6": "atamalar", "7": "jahon_yangi", "8": "vatan_xx", "9": "jahon_yangi", "10": "vatan_orta",
    "11": "vatan_xonlik", "12": "vatan_xonlik", "13": "vatan_xonlik", "14": "vatan_xonlik", "15": "jahon_eng_yangi",
    "16": "vatan_xonlik", "17": "jahon_eng_yangi", "18": "jahon_yangi", "19": "aralash", "20": "jahon_eng_yangi",
    "21": "vatan_xx", "22": "vatan_xx", "23": "vatan_xonlik", "24": "jahon_qadimgi", "25": "vatan_xonlik",
    "26": "vatan_xonlik", "27": "jahon_qadimgi", "28": "jahon_yangi", "29": "jahon_orta", "30": "vatan_xx",
    "31": "vatan_xonlik", "32": "jahon_yangi", "33-35": "jahon_yangi", "36": "jahon_orta", "37": "jahon_eng_yangi",
    "38": "jahon_yangi", "39": "vatan_orta", "40": "jahon_eng_yangi", "41": "vatan_orta", "42": "vatan_xonlik",
    "43": "jahon_eng_yangi", "44": "vatan_xonlik", "45": "vatan_xx",
}
write("v15", SOURCE, Q, TOPICS, "points — manbada ko'rsatilmagan: standart milliy sertifikat ballari (v07 bilan bir xil)")
