#!/usr/bin/env python3
"""16-variant — «Milliy sertifikat» (tarix), 2023-yil 3-dekabr imtihonida tushgan savollar
(to'plovchi: J. Boltayev, TESTLIDER). Matnli PDF'dan transkripsiya; kalit — manbadagi sariq/rangli marker
(33–35: rangli belgilar), ochiq savollar — manbadagi "Javob" lar.
Birinchi HAFTALIK RASCH MOCK varianti: hidden=True — natija e'lon qilinguncha barcha hovuzlardan yashirin.
Manbada ballar ko'rsatilmagan: standart milliy sertifikat ballari (STD_POINTS, v07 bilan bir xil).
Ishga tushirish: python3 scripts/build_v16.py [PDF yo'li]  (PDF berilsa rasmlar qayta qirqiladi)"""
import sys
import pathlib
sys.path.insert(0, str(pathlib.Path(__file__).parent))
from exambuild import single, chron, matching, table, block, op, part, crop, write, STD_POINTS as P  # noqa: E402

PDF = sys.argv[1] if len(sys.argv) > 1 else None
img = lambda page, rect, name: crop(PDF, page, rect, name) if PDF else f"/exam-img/{name}"
OPEN_PTS = {37: (1.5, 1.7), 38: (1.5, 1.7), 39: (1.5, 1.7)}
op_pts = lambda n: OPEN_PTS.get(n, (1.1, 1.1))
WATERMARK = "Rasmda manba suv belgisi (J. Boltayev / TESTLIDER) bor"

Q = []
Q.append(single(1, P[1], "Makedoniyalik Aleksandrning O'rta Osiyoga qilgan harbiy yurishi natijasida tashkil topgan davlatni aniqlang.",
    ["Qadimgi Xorazm davlati", "Kidariylar davlati", "Kushonlar podsholigi", "Yunon-Baqtriya davlati"], "D", page=1))
Q.append(single(2, P[2], "Quyidagi tarixiy shaxslarning faoliyati bilan bog'liq bo'lgan ma'lumotlar to'g'ri ko'rsatilgan javobni aniqlang.\n"
    "I. Kir II; II. Kambiz II; III. Doro I; IV. Kserks I.\n"
    "a) mil. avv. VI asr o'rtalarida Kichik Osiyodagi Lidiya podsholigini bo'ysundirgan;\n"
    "b) mil. avv. 519-yilda O'rta Osiyodagi saklar ustiga yurish qilgan;\n"
    "c) uning qo'shini mil. avv. 479-yilda Plateya yaqinidagi jangda yunonlar tomonidan uzil-kesil tor-mor etilgan;\n"
    "d) mil. avv. 525-yilda Pelusiy yaqinidagi jangda g'alaba qozonib, fir'avnlarning XXVII sulolasiga asos solgan;\n"
    "e) Gavgamela yaqinidagi jangda Makedoniyalik Aleksandrdan mag'lubiyatga uchragan;\n"
    "f) Peloponnes urushida Spartaga moliyaviy yordam ko'rsatgan.",
    ["I-b, II-a, III-e, IV-c", "I-a, II-d, III-b, IV-c", "I-b, II-a, III-f, IV-d", "I-a, II-d, III-e, IV-f"], "B", page=1))
Q.append(single(3, P[3], "Tarixiy shaxsni aniqlang.\nX asr oxirida Muqaddas Rim imperiyasi taxtini egallagan bu hukmdor Rimni ulkan davlatning poytaxtiga aylantirishni orzu qilgan. U butun xristian dunyosi Rim imperatori hukmi ostida birlashishi lozim, deb hisoblagan.",
    ["Fridrix I Barbarossa", "Genrix IV", "Otton III", "Otton I"], "C", page=1))
Q.append(chron(4, P[4], "Quyidagi tarixiy voqealar to'g'ri xronologik ketma-ketlikda ko'rsatilgan javobni toping.",
    ["Hindistonning Buyuk Britaniya qirolligi mulki deb e'lon qilinishi;", "Bolgariya milliy-ozodlik harakati yetakchisi Vasil Levskiyning qatl etilishi;",
     "Yaponiyaning Ryukyu orollarini bosib olishi;", "qirolicha Viktoriyaning Hindiston imperatori deb e'lon qilinishi;",
     "Buyuk Britaniyada ikkinchi parlament islohotining o'tkazilishi;", "Fransiyada Uchinchi respublika konstitutsiyasining qabul qilinishi."],
    ["1, 5, 2, 6, 4, 3", "1, 5, 6, 2, 3, 4", "5, 1, 2, 6, 3, 4", "5, 1, 6, 2, 4, 3"], "A", 1))
Q.append(matching(5, P[5], "Quyida berilgan atamalar va ularning izohi to'g'ri moslashtirilgan javobni toping.",
    {"I": "Dekret", "II": "Izolyatsionizm", "III": "Anneksiya", "IV": "Rezervatsiya"},
    {"a": "Urushda mag'lub bo'lgan davlatning g'olib davlatga to'laydigan majburiy to'lovi",
     "b": "Oliy hokimiyat organi chiqargan, qonun kuchiga ega qaror",
     "c": "Tub joy aholisining omon qolgan qismini zo'rlab joylashtirish uchun ajratilgan hudud",
     "d": "Alohida shaxsning xohish-irodasinigina tan olib, har qanday hokimiyat va davlat tuzumini rad etuvchi ta'limot",
     "e": "Biror davlatning xalqaro muammolarni hal qilishda ishtirok etishdan bosh tortish siyosati",
     "f": "Bir davlat hududining yoki uning bir qismining boshqa davlatga zo'rlik bilan qo'shib olinishi"},
    ["I-b, II-a, III-f, IV-e", "I-f, II-e, III-d, IV-c", "I-b, II-e, III-f, IV-c", "I-f, II-a, III-d, IV-e"], "C", 2))
Q.append(matching(6, P[6], "Quyida berilgan atamalar va ularning izohi to'g'ri moslashtirilgan javobni toping.",
    {"I": "Genotsid", "II": "Senzura", "III": "Okkupatsiya", "IV": "Ultimatum"},
    {"a": "Urushayotgan tomon qurolli kuchlarining boshqa davlat yerlarini bosib olib, vaqtincha egallab turishi",
     "b": "Aholi yoki uning bir qismini zo'rlik bilan boshqa hududga majburan ko'chirish",
     "c": "Aholi guruhlari yoki butun xalqlarni siyosiy, irqiy, milliy, etnik yoki diniy belgilar asosida qirg'in qilish",
     "d": "Bir davlat hukumatining boshqa davlat hukumatiga bayon qilgan, hech qanday e'tirozga o'rin qoldirmaydigan qat'iy talabi",
     "e": "Biror davlat yoki hududni qurshab olib, uning tashqi dunyo bilan aloqalarini uzib qo'yish",
     "f": "Noma'qul yoki zararli deb hisoblangan ma'lumotlarni cheklash maqsadida matbuot ustidan nazorat"},
    ["I-c, II-f, III-a, IV-d", "I-a, II-b, III-e, IV-f", "I-a, II-f, III-e, IV-d", "I-c, II-b, III-a, IV-f"], "A", 2))
Q.append(single(7, P[7], "Tarixiy shaxsni aniqlang.\nU yosh davlat yetakchisi sifatida dastlabki kunlardanoq mustaqil siyosat yuritishga, sovet Rossiyasi va xorijiy davlatlar bilan teng huquqli aloqalar o'rnatishga harakat qilgan. 1922-yilda Berlinga borib, nemis banklari va chet el savdo kompaniyalari bilan mustaqil shartnoma tuzgan.",
    ["Porso Xo'jayev", "Fayzulla Xo'jayev", "Usmon Xo'ja", "Abdurauf Fitrat"], "B", page=3))
Q.append(single(8, P[8], "Tarixiy shaxsni aniqlang.\nU 1905-yilda «Xitoy uyushmalari ittifoqi» (Tunmenxoy) tashkilotini tuzgan va uning dasturi asosida mamlakatni yangilash g'oyalarini ilgari surgan. Xalq unga «Millat otasi» degan nom bergan.",
    ["Chan Kayshi", "Mao Szedun", "Yuan Shikay", "Sun Yatsen"], "D", page=3))
Q.append(single(9, P[9], "Tarixiy davlatni aniqlang.\nUshbu davlat asoschilari V asr boshida sharqdan O'rta Osiyoga kirib kelgan. Davlatning poytaxtlari Poykand va Varaxsha shaharlari bo'lgan. U uzoq yillar sosoniylar bilan kurash olib borgan, VI asrning 60-yillarida esa Sosoniylar davlati va Turk xoqonligi zarbasi ostida parchalanib ketgan.",
    ["Kidariylar davlati", "Xioniylar davlati", "Eftallar davlati", "Turk xoqonligi"], "C", page=3))
Q.append(single(10, P[10], "Tarixiy davlatni aniqlang.\nUshbu davlat inqilob natijasida mustaqillikka erishgan. Unda respublika boshqaruvi o'rnatilib, tadbirkorlikka keng yo'l ochilgan. Mamlakatning Mustaqillik deklaratsiyasi va konstitutsiyasi Yevropaning ilg'or ijtimoiy-siyosiy tafakkuriga katta ta'sir ko'rsatgan.",
    ["Braziliya", "Kanada", "AQSH", "Meksika"], "C", page=3))
Q.append(single(11, P[11], "Qo'qon xonligining chegaradosh hududlari to'g'ri moslashtirilgan javobni aniqlang.\n"
    "I. Shimolda; II. Janubda; III. G'arbda; IV. Sharqda.\n"
    "a) Sharqiy Turkiston; b) Eron (Xuroson); c) Qozoq xonliklari yerlari; d) Qorategin, Ko'lob, Darvoz, Sho'g'non; e) Buxoro amirligi va Xiva xonligi; f) turkmanlarning Marv vohasi.",
    ["I-e, II-d, III-f, IV-a", "I-c, II-d, III-e, IV-a", "I-c, II-b, III-e, IV-d", "I-e, II-b, III-f, IV-d"], "B", page=3))
Q.append(single(12, P[12], "Oliy Majlis Qonunchilik palatasiga saylovlarda eng ko'p deputatlik o'rinlarini olgan siyosiy partiya yoki teng miqdorda o'rin olgan bir necha partiya Bosh vazir nomzodini ilgari surishi 2010-yilda qaysi hujjatda belgilangan?",
    ["«Mamlakatimizda demokratik islohotlarni yanada chuqurlashtirish va fuqarolik jamiyatini rivojlantirish konsepsiyasi»",
     "«Kadrlar tayyorlash milliy dasturi»",
     "«2017–2021-yillarda O'zbekiston Respublikasini rivojlantirishning beshta ustuvor yo'nalishi bo'yicha Harakatlar strategiyasi»",
     "«2022–2026-yillarga mo'ljallangan Yangi O'zbekistonning taraqqiyot strategiyasi»"], "A", page=3))
Q.append(single(13, P[13], "Xiva xonligida xonga tegishli yerlarning nomlari ko'rsatilgan javobni aniqlang.\n1) tarxon; 2) mulki xolis; 3) mulki xossa; 4) vaqf; 5) suyurg'ol; 6) amloki xossa; 7) mulki maxsusa; 8) tanho.",
    ["1, 2, 3, 6", "1, 4, 5, 8", "2, 3, 6, 7", "4, 5, 7, 8"], "C", page=4))
Q.append(matching(14, P[14], "Quyida berilgan olimlar va ularning ixtirolari (kashfiyotlari) to'g'ri moslashtirilgan javobni toping.",
    {"1": "S. Arrenius", "2": "G. Daymler", "3": "V. Grinyar", "4": "Tomson"},
    {"a": "Elektr bilan payvandlash usuli", "b": "Elektrolitik dissotsiatsiya nazariyasi", "c": "Diazotlash reaksiyasi",
     "d": "Avtomobil, motorli qayiq va mototsiklga o'rnatiladigan yengil dvigatel", "e": "Plastmassa olish yo'li", "f": "Xilma-xil organik moddalar sintezi"},
    ["1-f, 2-d, 3-e, 4-a", "1-f, 2-c, 3-e, 4-d", "1-b, 2-c, 3-f, 4-d", "1-b, 2-d, 3-f, 4-a"], "D", 4))
Q.append(single(15, P[15], "1899-yilda AQSH davlat kotibi J. Xey Xitoyda «ochiq eshiklar» siyosatini e'lon qilgan notasini yo'llagan davlatlar xaritada qaysi raqamlar bilan belgilangan?",
    ["1, 2, 5, 7", "1, 3, 4, 6", "2, 4, 6, 8", "3, 5, 7, 8"], "B",
    kind="image", page=5, image=img(5, (0.16, 0.13, 0.85, 0.551), "v16_q15_map.png"), flags=[WATERMARK]))
Q.append(table(16, P[16], "Tarixiy voqea va uning natijasi o'zaro mos berilgan qatorlarni aniqlang.",
    {"headers": ["№", "Voqea", "Natija"],
     "rows": [["1", "«Kresi jangi»", "Fransiya ritsar qo'shini ingliz kamonchilaridan mag'lubiyatga uchradi"],
              ["2", "«Vestfal sulhi»", "Shveytsariya va Niderlandiyaning mustaqilligi tan olindi"],
              ["3", "«Utrext sulhi»", "Fransiya Gibraltar va Menorka orolini qo'lga kiritdi"],
              ["4", "«Muz ustidagi jang»", "Livoniya ordenining Rus yerlariga yurishi to'xtatildi"],
              ["5", "«Lepanto jangi»", "Usmoniylar floti Ispaniya va Venetsiya floti ustidan g'alaba qozondi"],
              ["6", "«Kulikovo jangi»", "Moskva knyazligi Oltin O'rda hukmronligidan to'la ozod bo'ldi"],
              ["7", "«Grunvald jangi»", "Tevton ordenining harbiy qudrati sindirildi"]]},
    [], ["1, 2, 4, 7", "1, 2, 5, 6", "1, 3, 4, 6", "2, 3, 5, 7"], "A", 5, kind="table_select"))
Q.append(table(17, P[17], "Jadvalda harflar bilan belgilangan kataklarga quyida berilgan ma'lumotlardan moslarini qo'yib to'g'ri javobni toping.",
    {"headers": ["Asr", "O'zbekiston tarixidagi voqea", "Jahon tarixidagi voqea"],
     "rows": [["a", "Qutayba ibn Muslimning Movarounnahrni bosib olishi", "b"], ["XI", "c", "d"],
              ["e", "f", "Angliyada qirol Karl I ning qatl etilishi"], ["g", "h", "Fransiyada Bastiliyaning qo'zg'olonchilar tomonidan egallanishi"],
              ["XX", "i", "j"], ["k", "Amir Temurning Anqara jangida Boyazid I ustidan g'alaba qozonishi", "l"]]},
    ["XVII asr", "Qoraxoniylar davlatining G'arbiy va Sharqiy xoqonliklarga bo'linishi", "Versal tinchlik shartnomasining imzolanishi", "VIII asr",
     "Abulg'ozi Bahodirxonning Xiva taxtiga o'tirishi", "XVIII asr", "arablarning Pireney yarimorolini bosib olishi", "XV asr",
     "Buxoroda mang'itlar sulolasi hukmronligining boshlanishi", "xristian cherkovining katolik va pravoslav cherkovlariga bo'linishi",
     "Turkiston ASSRning tashkil topishi", "Kolumbning Amerika qit'asiga yetib borishi", "XIV asr", "IX asr", "XVI asr",
     "Somoniylar davlatining tashkil topishi", "Shayboniyxonning Movarounnahrni egallashi", "Germaniyada Reformatsiyaning boshlanishi",
     "Buxoro amirligining Rossiya protektoratiga aylanishi", "Fransiyada yakobinchilar diktaturasining o'rnatilishi"],
    ["a-14, b-20, c-17, d-7, e-1, f-9, g-13, h-11, i-5, j-10, k-6, l-18", "a-14, b-20, c-2, d-7, e-15, f-9, g-13, h-11, i-5, j-10, k-6, l-18",
     "a-4, b-7, c-17, d-10, e-15, f-5, g-6, h-9, i-11, j-3, k-8, l-12", "a-4, b-7, c-2, d-10, e-1, f-5, g-6, h-9, i-11, j-3, k-8, l-12"], "D", 6))
Q.append(single(18, P[18], "O'rta Osiyo tarixiga oid quyidagi voqealardan qaysi biri XIX asrda yuz bergan?",
    ["Orenburg-Toshkent temir yo'li qurib bitkazilgan", "Buxoroda yosh buxoroliklar firqasi tashkil topgan",
     "Qo'qon xonligida minglar sulolasining hukmronligi o'rnatilgan", "Buxoro amirligi hududi orqali dastlabki temir yo'l o'tkazilgan"], "D", page=6))
Q.append(single(19, P[19], "Quyida berilgan ma'lumotlarni tahlil qilib, Eyler-Venn diagrammasiga mos keladigan javobni aniqlang.\n"
    "XIX asrning ikkinchi yarmi – XX asr boshi. I — Buyuk Britaniya; II — Fransiya; III — ikkalasiga ham tegishli.\n"
    "a) 1891-yilda Rossiya bilan ittifoq bitimi tuzgan;\nb) 1882-yilda Misrni bosib olgan;\n"
    "c) 1900-yilda Xitoydagi «Ixetuan» qo'zg'oloniga qarshi intervensiyada qatnashgan;\nd) 1881-yilda Tunisni bosib olgan;\n"
    "e) 1907-yilda Rossiya bilan Eronni ta'sir doiralariga bo'lish haqida bitim tuzgan;\nf) 1882-yilda Germaniya va Avstriya-Vengriya bilan harbiy ittifoq tuzgan;\n"
    "g) 1904-yilda Misr va Marokash bo'yicha ta'sir doiralarini o'zaro kelishib olgan;\nh) 1884-yilda Vyetnamni egallab, keyinroq Laos ustidan protektorat o'rnatgan;\n"
    "i) 1899–1902-yillarda Janubiy Afrikada burlarga qarshi urush olib borgan.",
    ["I – c, g, i; II – a, d, h; III – b, e", "I – e, g, i; II – d, f, h; III – b, c", "I – b, e, i; II – a, d, h; III – c, g", "I – b, e, h; II – a, f, i; III – c, g"], "C",
    kind="venn", page=7, image=img(7, (0.28, 0.135, 0.72, 0.295), "v16_q19_venn.png")))
Q.append(single(20, P[20], "XXI asrda Yevropa Ittifoqiga qo'shilgan davlatlar ko'rsatilgan javobni aniqlang.\n1) Avstriya; 2) Sloveniya; 3) Vengriya; 4) Finlyandiya; 5) Shvetsiya; 6) Malta; 7) Portugaliya; 8) Polsha.",
    ["1, 2, 3, 8", "1, 4, 5, 7", "2, 3, 6, 8", "4, 5, 6, 7"], "C", page=7))
Q.append(single(21, P[21], "1903–1914-yillarda Italiya hukumatini boshqargan J. Jolitti davrida qabul qilingan qonunlar ko'rsatilgan javobni aniqlang.\n"
    "1) tungi smenada bolalar va ayollar mehnatidan foydalanmaslik haqidagi qonun; 2) cherkovni davlatdan ajratish to'g'risidagi qonun; "
    "3) kasaba uyushmalari tuzilishiga ruxsat etuvchi qonun; 4) keksalarga davlat pensiyasi tayinlash to'g'risidagi qonun; "
    "5) sotsialistlar faoliyatini taqiqlovchi «favqulodda qonun»; 6) saylovchilarning mulk va savodxonlik senzini bekor qilish haqidagi qonun.",
    ["1, 2, 4", "1, 3, 6", "2, 5, 6", "3, 4, 5"], "B", page=7))
Q.append(single(22, P[22], "1913-yilda Xiva xonligida bosh vazir Islomxo'ja o'ldirilgach, Asfandiyorxon yerlarni qayta o'lchashni buyurgan. Bu tadbirdan ko'zlangan asosiy maqsad nima edi?",
    ["yangi soliq joriy qilib, xazina daromadini oshirish", "yer-suvni dehqonlar o'rtasida teng taqsimlash", "vaqf yerlarini davlat ixtiyoriga o'tkazish", "rus paxtachilik firmalariga yer ijaraga berish"], "A", page=8))
Q.append(single(23, P[23], "Qadimgi Rimda hukmron tabaqa hisoblangan tub aholi nima deb atalgan?",
    ["evpatridlar", "plebeylar", "klientlar", "patritsiylar"], "D", page=8))
Q.append(single(24, P[24], "Quyidagilardan qaysi biri 2008-yilda YUNESKOning insoniyat nomoddiy madaniy merosi ro'yxatiga kiritilgan?",
    ["Askiya", "Katta ashula", "Navro'z", "Shashmaqom"], "D", page=8))
Q.append(single(25, P[25], "O'zbekiston Respublikasi Qurolli Kuchlarining Shimoli-g'arbiy harbiy okrugi qaysi hududlarni o'z ichiga olgan?",
    ["Qoraqalpog'iston Respublikasi va Xorazm viloyati", "Andijon, Namangan va Farg'ona viloyatlari", "Samarqand, Jizzax va Sirdaryo viloyatlari", "Buxoro, Navoiy, Qashqadaryo va Surxondaryo viloyatlari"], "A", page=8))
Q.append(single(26, P[26], "Buxoro xonligida bevosita xonning o'ziga tegishli bo'lgan mulki xos yerlaridan olingan daromad nimaga sarflangan?",
    ["sug'orish inshootlarini qurish va ta'mirlash uchun", "xonning xarajatlariga hamda vaqflarga xayr-ehson uchun", "amaldorlar va sipohiylarga maosh to'lash uchun", "qo'shinni saqlash va qal'alarni ta'mirlash uchun"], "B", page=8))
Q.append(single(27, P[27], "Uchli arkalar, xochsimon tarhli binolar qurish va derazalariga vitraj qo'yish imkonini bergan me'moriy uslub nima deb atalgan?",
    ["gotika uslubi", "roman uslubi", "barokko uslubi", "vizantiya uslubi"], "A", page=8))
Q.append(matching(28, P[28], "Quyida berilgan mualliflar va ularning asarlari to'g'ri moslashtirilgan javobni toping.",
    {"1": "Muhammad Husayniy Buxoriy", "2": "Muhammad Sharif Buxoriy", "3": "Hofiz Tanish al-Buxoriy", "4": "Muhammad Amin Buxoriy"},
    {"a": "«Qibla topish ma'rifati»", "b": "«Ubaydullanoma»", "c": "«Tarixi Muqimxoniy»", "d": "«Sharafnomayi shohiy»",
     "e": "«Xoqonga foydali maslahatlar»", "f": "«Abulfayzxon tarixi»"},
    ["1-d, 2-e, 3-f, 4-b", "1-a, 2-e, 3-d, 4-b", "1-a, 2-c, 3-d, 4-e", "1-d, 2-c, 3-f, 4-e"], "B", 9))
Q.append(single(29, P[29], "Turkiston ASSR MIK raisi, O'lka musulmonlar byurosi raisi T. Risqulov 1920-yilda MIK oldiga qo'ygan talablar ko'rsatilgan javobni aniqlang.\n"
    "1) Turkiston ASSR konstitutsiyasini qayta ko'rib chiqish; 2) Turkistonni milliy belgilar asosida bir necha respublikaga bo'lish; "
    "3) Turkkomissiyaning o'lkadagi vakolatlarini kengaytirish; 4) musulmonlarning alohida armiyasini tuzish, Qizil Armiyaning musulmon bo'lmagan qismlarini Turkistondan olib chiqish; "
    "5) Turkkomissiya va Turkfrontni tugatish; 6) Turkiston Kompartiyasini RKP(b)ning tarkibiy qismi deb belgilash; "
    "7) o'lkada oziq-ovqat razvyorstkasini kuchaytirish; 8) respublikani Turk Respublikasi deb atash, yagona Turk kommunistik partiyasini tuzish.",
    ["1, 3, 6, 8", "1, 4, 5, 8", "2, 3, 4, 7", "2, 5, 6, 7"], "B", page=9))
Q.append(single(30, P[30], "Qadimgi sivilizatsiyalar, ularning xudolari va xudolarning vazifasi o'rtasida o'zaro muvofiqlik SAQLANMAGAN javobni toping.\n"
    "1) Misr; 2) Mesopotamiya; 3) Yunoniston; 4) Rim.\n"
    "a) Osiris; b) Shamash; c) Poseydon; d) Vulqon; e) Ea; f) Yupiter; g) Neptun; h) Amon-Ra.\n"
    "I. olov va temirchilik xudosi; II. suv xudosi; III. yer osti saltanati xudosi; IV. momaqaldiroq va yashin xudosi; V. dengiz xudosi; VI. Quyosh xudosi.",
    ["1-h-VI; 3-d-I; 4-f-IV", "2-b-VI; 3-c-V; 4-g-V", "1-a-III; 2-e-II; 4-f-IV", "1-h-VI; 2-e-II; 3-c-V"], "A", page=9))
Q.append(chron(31, P[31], "Quyidagi tarixiy voqealar to'g'ri xronologik ketma-ketlikda ko'rsatilgan javobni toping.",
    ["Rossiya elchisi Florio Beneveni Buxoroga yuborilishi;", "Nodirshohning Xivani bosib olishi;", "Balx hokimi Mahmudbiyning o'zini xon deb e'lon qilishi;",
     "Sherg'oziyxonning Xiva taxtiga o'tirishi;", "Abdulkarimbiyning Qo'qon taxtini egallashi;", "Farg'ona vodiysining Buxoro xonligidan ajralib chiqishi."],
    ["3, 6, 1, 4, 2, 5", "3, 6, 4, 1, 5, 2", "6, 3, 1, 4, 5, 2", "6, 3, 4, 1, 2, 5"], "B", 10))
Q.append(single(32, P[32], "Tarixiy shaxsni aniqlang.\nU XX asrning birinchi yarmida iqtisodiy nazariyada yangi yo'nalish – makroiqtisodiyotni yaratgan ingliz iqtisodchisi bo'lib, iqtisodiy inqirozlardan chiqish uchun davlatning iqtisodiyotga faol aralashuvi zarurligini asoslab bergan.",
    ["Adam Smit", "Devid Rikardo", "Milton Fridmen", "Jon Keyns"], "D", page=10))
Q.append(block("33–35-test topshiriqlariga mos keluvchi javoblarni (A–F) javob variantlaridan tanlang.",
    {"A": ("1898-yilgi Parij shartnomasi", 1898), "B": ("Versal tinchlik shartnomasi", 1919), "C": ("fashistik harbiy blokning tor-mor etilishi", 1945),
     "D": ("Myunxen kelishuvi", 1938), "E": ("1991-yilgi avgust inqirozi", 1991), "F": ("Karib inqirozi", 1962)},
    [(33, P[33], "Qaysi hujjat imzolanishi ortidan Kuba Ispaniya hukmronligidan ozod bo'lib, AQSHga qaram mamlakatga aylandi?", "A"),
     (34, P[34], "1940-yilda tuzilgan Uchlar paktining tarqalib ketishi qaysi tarixiy jarayon ortidan yuz bergan?", "C"),
     (35, P[35], "SSSR va KPSSning tarqalib ketishi qaysi voqea natijasida yuz bergan?", "E")], 10))
a, b = op_pts(36)
Q.append(op(36, "Yuz yillik urush yillarida Fransiyada dehqonlarning ahvoli keskin og'irlashdi.", [
    part("a", "Qaysi voqea natijasida feodallar dehqonlarni to'lov evaziga shaxsiy qaramlikdan ozod etishni tezlatgan? Voqeaning nomini yozing.", a, ["Jakeriya qo'zg'oloni", "Jakeriya"]),
    part("b", "Ushbu voqea yuz bergan paytda Fransiyada qaysi sulola hukmron bo'lgan?", b, ["valualar", "Valua", "Valualar sulolasi"])], 10))
a, b = op_pts(37)
Q.append(op(37, "XIX asrning 60-yillarida Prussiya Germaniya yerlarini o'z atrofida birlashtirishga kirishdi.", [
    part("a", "Prussiya 1866-yilda qaysi davlat ustidan qozongan g'alabasi natijasida Shimoliy Germaniya ittifoqi tuzilgan?", a, "Avstriya"),
    part("b", "Shimoliy Germaniya ittifoqi tuzilganda Prussiya hukumatini kim boshqargan?", b, ["Otto fon Bismark", "Bismark"])], 11))
a, b = op_pts(38)
Q.append(op(38, "XX asrning ikkinchi yarmida Lotin Amerikasi mamlakatlarida turli modernizatsiya yo'llari sinab ko'rildi.", [
    part("a", "1958-yilda sanoat mahsulotlarining umumiy hajmi bo'yicha qaysi mamlakat Lotin Amerikasida birinchi o'ringa chiqqan?", a, "Meksika"),
    part("b", "1990-yillardagi neoliberal islohotlarning salbiy oqibatlarini bartaraf qilish jarayonida bir qator mamlakatlarda saylov yo'li bilan hukumatlar almashdi. Bu jarayon qanday nom bilan butun dunyoning e'tiborini tortgan?", b, ["So'l burilish", "Chapga burilish"])], 11))
a, b = op_pts(39)
Q.append(op(39, "Shayboniylar davrida Buxoro xonligi qo'shini tuzilishiga ko'ra bir necha qismlarga bo'lingan.", [
    part("a", "Harbiy yurish vaqtida bir qism qo'shin oldida borib, yo'lning xavfsizligini va pistirma qo'yilgan-qo'yilmaganligini aniqlagan. Bu qism qanday atalgan?", a, "ilg'or"),
    part("b", "Qalbni dushmanning bexosdan qilinadigan hujumidan saqlash vazifasi qaysi qismga yuklatilgan?", b, "manglay")], 11))
a, b = op_pts(40)
Q.append(op(40, "Jaloliddin Manguberdi Shimoliy Hindistonda uch yil hukmronlik qildi.", [
    part("a", "Jaloliddinning qaysi lashkarboshilari xiyonat qilib, Shamsiddin Eltutmish tomoniga o'tgan?", a,
         ["Yazidak pahlavon va Sunqurjiq", "Yazidak va Sunqurjiq", "Yazidak pahlavon, Sunqurjiq", "Sunqurjiq va Yazidak pahlavon"]),
    part("b", "1224-yilda Jaloliddin Hindistonda o'z noiblarini tayinlab, o'zi qayerga yo'l olgan?", b, "Iroq")], 11))
a, b = op_pts(41)
Q.append(op(41, "Mirzo Ulug'bek Movarounnahr hokimi deb e'lon qilingan bo'lsa-da, uning tasarrufidagi hudud dastlab ancha tor bo'lgan.", [
    part("a", "Ulug'bek hokimiyati dastlab qaysi shahar va viloyatlar bilan cheklangan?", a, ["Samarqand, Buxoro va Nasaf", "Samarqand, Buxoro, Nasaf"]),
    part("b", "Shohrux tomonidan Farg'onadan O'zgangacha bo'lgan hudud kimga berilgan?", b, "Amirak Ahmad")], 12))
a, b = op_pts(42)
Q.append(op(42, "1867-yilda Rossiya imperiyasi tomonidan Turkiston general-gubernatorligi tashkil qilindi.", [
    part("a", "Turkiston general-gubernatorligining oxirgi general-gubernatori kim bo'lgan?", a, ["A. N. Kuropatkin", "Kuropatkin", "Aleksey Kuropatkin"]),
    part("b", "General-gubernatorlik dastlab ma'muriy jihatdan qaysi ikki viloyatga bo'lingan?", b, ["Sirdaryo va Yettisuv viloyatlari", "Sirdaryo va Yettisuv", "Sirdaryo, Yettisuv"])], 12))
a, b = op_pts(43)
Q.append(op(43, "Ikkinchi jahon urushidan keyin Janubi-g'arbiy Osiyo mamlakatlarida chet el qo'shinlari olib chiqilgan bo'lsa-da, chet el ta'siri saqlanib qoldi.", [
    part("a", "1948-yilda qaysi davlat «erkin mamlakat» deb e'lon qilingan?", a, "Livan"),
    part("b", "1988-yilda Iordaniya G'arbiy qirg'oq bilan aloqalarini uzgan. Bu hudud 1967-yilgi urushda qaysi davlat tomonidan bosib olingan edi?", b, "Isroil")], 12))
a, b = op_pts(44)
Q.append(op(44, "1925-yilda O'zbekiston SSR Sovetlarining I qurultoyida respublikaning oliy davlat organlari tuzildi.", [
    part("a", "O'zSSR Xalq Komissarlari Sovetining birinchi raisi kim bo'lgan?", a, ["Fayzulla Xo'jayev", "F. Xo'jayev"]),
    part("b", "O'zSSR Markaziy Ijroiya Qo'mitasining birinchi raisi kim bo'lgan?", b, ["Yo'ldosh Oxunboboyev", "Oxunboboyev", "Y. Oxunboboyev"])], 12))
a, b = op_pts(45)
Q.append(op(45, "Arablar istilosidan keyin Movarounnahrda yer egaligi va soliq tizimi xalifalik manfaatlariga bo'ysundirildi.", [
    part("a", "Arablar istilosidan so'ng dehqonlar kimga bo'ysungan?", a, ["amirga", "amir"]),
    part("b", "Soliqlarning xalifa xazinasiga tushishida kimlar vositachilik qilgan?", b, ["amirlar va dehqonlar", "dehqonlar va amirlar"])], 12))

SOURCE = {
    "file": "Milliy sertifikat - 2023-yil 3-dekabr (javobli).pdf",
    "label": "Milliy sertifikat · 2023-yil 3-dekabr",
    "authors": ["Jalol Boltayev (TESTLIDER) — to'plovchi"],
    "book_pages": "1-12",
    "obtained_from": "foydalanuvchi",
    "permission_status": "egasi ruxsati (2026-12-06 qarori bo'yicha)",
    "transcription": "matnli PDF'dan ko'chirildi; kalit = sariq/rangli marker, ochiq savollar — manbadagi javoblar; ballar manbada yo'q — standart ballar",
}
TOPICS = {
    "1": "vatan_orta", "2": "jahon_qadimgi", "3": "jahon_orta", "4": "jahon_yangi", "5": "atamalar",
    "6": "atamalar", "7": "vatan_xx", "8": "jahon_yangi", "9": "vatan_orta", "10": "jahon_yangi",
    "11": "vatan_xonlik", "12": "vatan_xx", "13": "vatan_xonlik", "14": "jahon_yangi", "15": "jahon_yangi",
    "16": "jahon_orta", "17": "aralash", "18": "vatan_xonlik", "19": "jahon_yangi", "20": "jahon_eng_yangi",
    "21": "jahon_yangi", "22": "vatan_xonlik", "23": "jahon_qadimgi", "24": "vatan_xx", "25": "vatan_xx",
    "26": "vatan_xonlik", "27": "jahon_orta", "28": "vatan_xonlik", "29": "vatan_xx", "30": "jahon_qadimgi",
    "31": "vatan_xonlik", "32": "jahon_eng_yangi", "33-35": "jahon_eng_yangi", "36": "jahon_orta", "37": "jahon_yangi",
    "38": "jahon_eng_yangi", "39": "vatan_xonlik", "40": "vatan_orta", "41": "vatan_orta", "42": "vatan_xonlik",
    "43": "jahon_eng_yangi", "44": "vatan_xx", "45": "vatan_orta",
}
write("v16", SOURCE, Q, TOPICS, "points — manbada ko'rsatilmagan: standart milliy sertifikat ballari (v07 bilan bir xil)", hidden=True)
