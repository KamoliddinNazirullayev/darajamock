#!/usr/bin/env python3
"""v34 — «Milliy sertifikat» (tarix), 2026-yil 5-aprel, 1-smena imtihonida tushgan savollar (to'plovchi: J. Boltayev, TESTLIDER).
scripts/testlider.py bilan matnli PDF'dan avtomatik olingan va qo'lda tekshirilgan qoralama; kalit — manbadagi
sariq marker (33–35: rangli juftlar), ochiq savollar — manbadagi "Javob" lar. Haftalik mock varianti (hidden=True).
Manbada ballar ko'rsatilmagan: standart milliy sertifikat ballari (STD_POINTS). Mavzular taxminiy.
Ishga tushirish: python3 scripts/build_v34.py [PDF yo'li]  (PDF berilsa rasmlar qayta qirqiladi)"""
import sys
import pathlib
sys.path.insert(0, str(pathlib.Path(__file__).parent))
from exambuild import single, chron, matching, table, block, op, part, crop, write, STD_POINTS as P  # noqa: E402,F401

PDF = sys.argv[1] if len(sys.argv) > 1 else None
img = lambda page, rect, name: crop(PDF, page, rect, name) if PDF else f"/exam-img/{name}"  # noqa: E731
OPEN_PTS = {37: (1.5, 1.7), 38: (1.5, 1.7), 39: (1.5, 1.7)}
op_pts = lambda n: OPEN_PTS.get(n, (1.1, 1.1))  # noqa: E731
SOURCE = {'file': 'Milliy sertifikat - 2026-yil 5-aprel, 1-smena (javobli).pdf', 'label': 'Milliy sertifikat · 2026-yil 5-aprel, 1-smena', 'authors': ["Jalol Boltayev (TESTLIDER) — to'plovchi"], 'obtained_from': 'foydalanuvchi', 'note': "Haqiqiy imtihonda tushgan savollar to'plami (javobli)"}

Q = []
Q.append(single(1, P[1], 'Rim imperiyasining milodiy II asrdagi «oltin asri» davrida hukmronlik qilgan sulolani aniqlang.', ['antoninlar', 'flaviylar', 'severlar', 'yuliy-klavdiylar'], 'A', page=1, flags=[]))
Q.append(matching(2, P[2], "Aleksandr Makedonskiy vafotidan so'ng uning davlati bo'linib ketgan qismlar va ularda hukmronlik qilgan sulolalar to'g'ri moslashtirilgan javobni aniqlang.",
    {"I": "Makedoniya", "II": "Suriya", "III": "Misr"},
    {"a": "Antigoniylar", "b": "Salavkiylar", "c": "Ptolemeylar", "d": "Komninlar", "e": "Arshakiylar"},
    ['I-a, II-b, III-c', 'I-a, II-e, III-c', 'I-d, II-b, III-a', 'I-c, II-e, III-a'], 'A', 1))
Q.append(single(3, P[3], 'Ilk oʻrta asrlarda ramziy maʼnoda Osiyo va Yevropani bogʻlaydigan «oltin koʻprik» deb atalgan shaharni aniqlang.', ['Venetsiya', 'Antioxiya', 'Konstantinopol', 'Iskandariya'], 'C', page=1, flags=[]))
Q.append(single(4, P[4], 'Quyida keltirilgan tarixiy voqealar orasidan ENG KEYIN sodir boʻlgan voqeaning natijasi keltirilgan javobni toping.\n1) Birinchi afyun urushi;\n2) Qrim urushi;\n3) rus-yapon urushi;\n4) ingliz-bur urushi.', ['Transvaal va Oranj respublikalari Britaniya mustamlakasiga aylandi', 'Janubiy Saxalin Yaponiya tarkibiga oʻtdi', 'Rossiyaga Qora dengizda harbiy flot saqlash taqiqlandi', 'Gonkong oroli Buyuk Britaniya ixtiyoriga oʻtdi'], 'B', page=1, flags=[]))
Q.append(matching(5, P[5], "Quyida berilgan atamalar va ularning izohi to'g'ri moslashtirilgan javobni toping.",
    {"I": "Dofin", "II": "Yomen", "III": "Kurfyurst", "IV": "Doj"},
    {"a": "Germaniyada qirolni saylash vakolatiga ega bo'lgan yetti nafar imperiya knyazidan biri",
     "b": "XIV asrdan boshlab qirolning avlodidan bo'lgan taxt vorisi, rasman toj kiyish marosimi o'tkazilgunga qadar vaqtinchalik qirol",
     "c": "VIII–XVIII asrlarda Venetsiya respublikasining eng boy va nufuzli oilalardan saylangan rahbari",
     "d": "Angliyada dehqonlarning asosiy qismini tashkil qilgan, erkin hisoblangan va yerga mustaqil ishlov bergan kichik yer egasi",
     "e": "Katolik cherkovining Rim papasidan keyingi eng oliy martabali ruhoniysi",
     "f": "XIII–XIV asrlarda Italiya shahar-davlatlarida hokimiyat boshqaruvi tizimi va idorasi"},
    ['I-d, II-b, III-e, IV-c', 'I-d, II-b, III-a, IV-f', 'I-b, II-d, III-a, IV-c', 'I-b, II-d, III-e, IV-f'], 'C', 2))
Q.append(matching(6, P[6], "Quyida berilgan atamalar va ularning izohi to'g'ri moslashtirilgan javobni toping.",
    {"I": "Diversifikatsiya", "II": "Potensial", "III": "Militarizatsiya", "IV": "Retsessiya"},
    {"a": "Qaysidir soha, jabhada mavjud barcha imkoniyatlar, vositalar yig'indisi",
     "b": "Qog'oz pulning qadrsizlanishi",
     "c": "Korxonalar faoliyati sohalari va ishlab chiqaradigan mahsulotlari turining kengayishi, yangilanib turishi",
     "d": "Iqtisodiyotda ishlab chiqarishning nisbatan mo'tadil pasayishi yoki iqtisodiy o'sishning sekinlashuvi",
     "e": "Qo'shimcha qiymat olishda foydalaniladigan moddiy, intellektual va moliyaviy vositalar yig'indisi",
     "f": "Jamiyatning iqtisodiy, siyosiy va ijtimoiy hayotini harbiy maqsadlarga bo'ysundirish"},
    ['I-c, II-a, III-f, IV-d', 'I-c, II-a, III-e, IV-b', 'I-a, II-c, III-e, IV-d', 'I-a, II-c, III-f, IV-b'], 'A', 2))
Q.append(single(7, P[7], 'Tarixiy shaxsni aniqlang.\nU temuriylar sulolasidan boʻlib, qariyb qirq yil Movarounnahrni boshqargan. Uning buyrugʻi bilan Samarqanddagi Obirahmat ariq boʻyidagi Koʻhak tepaligida uch qavatli rasadxona qurilgan. Shu rasadxonada olib borilgan kuzatishlar asosida 1018 ta yulduzning oʻrni aniqlangan astronomik jadval tuzilgan. U 1409-yilda otasi tomonidan Movarounnahr hokimi etib tayinlangan. Uning buyrugʻi bilan Buxoro, Samarqand va Gʻijduvonda madrasalar qurilgan.', ['Abu Saʼid Mirzo', 'Shohrux Mirzo', 'Mirzo Ulugʻbek', 'Husayn Boyqaro'], 'C', page=3, flags=[]))
Q.append(single(8, P[8], 'Tarixiy shaxsni aniqlang.\nU AQSH prezidentligiga 1960-yilgi saylovda gʻolib chiqqan. Oʻzining «Yangi marralar» deb nom olgan islohotchilik dasturini ilgari surgan. Uning davrida Kubaga sovet raketalari joylashtirilishi sababli Karib inqirozi yuz bergan. 1963-yil noyabrda Dallas shahrida suiqasd natijasida halok boʻlgan. U AQSH tarixidagi birinchi katolik prezident boʻlgan.', ['R. Nikson', 'J. Kennedi', 'D. Eyzenxauer', 'L. Jonson'], 'B', page=3, flags=[]))
Q.append(single(9, P[9], 'Tarixiy davlatni aniqlang. Ushbu davlat IX asrda Movarounnahrda vujudga kelgan, poytaxti Buxoro shahri boʻlgan. Xalifa Muʼtazid safforiylar hukmdori Amr ibn Laysga Movarounnahr ustidan ham hukm yuritish huquqini bergach, ular oʻrtasida urush boshlangan. 900-yilda Balx yaqinidagi jangda Amr ibn Lays magʻlub boʻlib, Xuroson ham shu davlat tarkibiga oʻtgan. Davlat markaziy boshqaruvi devonlar orqali amalga oshirilgan. X asr boshida davlat hududi Movarounnahr va Xurosondan tashqari Eronning bir qismini ham oʻz ichiga olgan.', ['Gʻaznaviylar davlati', 'Qoraxoniylar davlati', 'Tohiriylar davlati', 'Somoniylar davlati'], 'D', page=3, flags=[]))
Q.append(single(10, P[10], 'Tarixiy davlatni aniqlang. Davlatni quyosh xudosining avlodi deb hisoblangan, cheksiz hokimiyatga ega hukmdor boshqargan. Ushbu davlat Janubiy Amerika hindularining hududi va aholisi boʻyicha eng yirik davlati boʻlgan, uning markazi «Quyosh shahri» deb atalgan. Davlatda rasmiy ishlar kechua tilida yuritilgan, biroq rasmiy yozuv boʻlmagan: yozuv oʻrnida tugunli xatlardan foydalanilgan. Zodagonlarning oʻgʻillari poytaxtdagi maktablarda din, tarix va huquqni oʻrgangan. XVI asrning 30-yillarida F. Pisarro boshchiligidagi ispan konkistadorlari tomonidan bosib olingan.', ['Inklar davlati', 'Atsteklar davlati', 'Mayya shahar-davlatlari', 'Tolteklar davlati'], 'A', page=3, flags=[]))
Q.append(single(11, P[11], 'Quyida berilgan maʼlumotga mos yakuniy xulosa (toʻgʻri/notoʻgʻri) keltirilgan javobni toping.', ['1886-yilgi Nizomga koʻra, Turkiston general-gubernatorligi Ichki ishlar vazirligiga boʻysundirilib, harbiy boshqaruv bekor qilingan – TOʻGʻRI', '1892-yilda Toshkentda vabo epidemiyasi paytida joriy etilgan cheklovlar va shahar boshligʻining qoʻpol munosabati «vabo isyoni»ga sabab boʻlgan – NOTOʻGʻRI', '1898-yilgi Andijon qoʻzgʻoloni bostirilgach, unga boshchilik qilgan Muhammad Ali Xalfa (Dukchi eshon) Andijonda dorga osilgan – TOʻGʻRI', '1916-yilgi qoʻzgʻolonga mahalliy aholini front orti ishlariga mardikorlikka olish haqidagi podsho farmoni sabab boʻlgan – NOTOʻGʻRI'], 'C', page=4, flags=[]))
Q.append(single(12, P[12], '2025-yilda Shavkat Mirziyoyev Shanxay hamkorlik tashkiloti (ShHT) yigʻilishida ishtirok etgan shaharni aniqlang.', ['Tyanszin', 'Astana', 'Dushanbe', 'Samarqand'], 'A', page=4, flags=[]))
Q.append(single(13, P[13], '2000-yilda «Shanxay beshligi»ning qaysi shahardagi sammitida Oʻzbekiston birinchi marta kuzatuvchi sifatida ishtirok etgan?', ['Bishkek', 'Moskva', 'Olmaota', 'Dushanbe'], 'D', page=4, flags=[]))
Q.append(chron(14, P[14], 'Quyidagi tarixiy voqealar toʻgʻri xronologik ketma-ketlikda koʻrsatilgan javobni toping.', ['Turkiston muxtoriyatining eʼlon qilinishi;', 'Oʻzbekistonda yer-suv islohotining boshlanishi;', 'Buxoro Xalq Sovet Respublikasining tashkil topishi;', 'Oʻzbekiston SSR poytaxtining Samarqanddan Toshkentga koʻchirilishi;', 'Turkiston ASSRning tashkil topishi;', 'Oʻzbekiston SSRning tashkil topishi.'], ['1, 5, 3, 6, 2, 4', '1, 3, 5, 6, 2, 4', '5, 1, 3, 6, 4, 2', '1, 5, 3, 2, 6, 4'], 'A', 4, flags=[]))
Q.append(single(15, P[15], 'Mangʻitlar davrida Buxoro amirligida Buxoro va Samarqand viloyatlarini sugʻorish, shuningdek, suv taqsimoti bilan bogʻliq ishlar uchun masʼul qilib qoʻyilgan amaldorni aniqlang.', ['otaliq', 'mirob', 'qoʻshbegi', 'amin'], 'A', page=4, flags=[]))
Q.append(single(16, P[16], 'Buxoro amirligida qishloqlarda suv inshootlarining oʻz vaqtida taʼmirlanishini, qishloqlar uchun ajratilgan suvning ariqlar boʻyicha toʻgʻri taqsimlanishini taʼminlagan mansabdorni aniqlang.', ['mutavalli', 'devonbegi', 'otaliq', 'mirob'], 'D', page=4, flags=[]))
Q.append(single(17, P[17], 'Abu Rayhon Beruniyning «Qonuni Masʼudiy» asari qaysi hukmdorga bagʻishlangan?', ['Masʼud Gʻaznaviy', 'Qobus ibn Vushmgir', 'Maʼmun ibn Maʼmun', 'Mahmud Gʻaznaviy'], 'A', page=4, flags=[]))
Q.append(single(18, P[18], 'Amir Temur 1387–1393-yillarda Janubiy Eronni egallab, qaysi sulola hukmronligini tugatgan?', ['muzaffariylar', 'jaloyiriylar', 'sarbadorlar', 'kartlar'], 'A', page=5, flags=[]))
Q.append(single(19, P[19], 'Birinchi jahon urushidan soʻng Suriya va Livan qaysi davlatning mandati ostiga berilgan?', ['Belgiya', 'Buyuk Britaniya', 'Italiya', 'Fransiya'], 'D', page=5, flags=[]))
Q.append(single(20, P[20], 'Quyidagilardan Buyuk Britaniyaning «oq koloniyalari» deb atalgan hududlarini toping.\n1) Kanada;\n2) Hindiston;\n3) Avstraliya;\n4) Seylon;\n5) Birma;\n6) Yangi Zelandiya;\n7) Nigeriya.', ['1, 2, 6', '3, 5, 7', '1, 3, 6', '2, 4, 6'], 'C', page=5, flags=[]))
Q.append(single(21, P[21], 'XIX asrning birinchi yarmida «Mehnat qilib yashash yoki jang qilib oʻlish!» shiori ostida qoʻzgʻolon koʻtargan ishchilarni aniqlang.', ['ingliz chartistlari', 'Sileziya toʻquvchilari', 'ingliz luddchilari', 'Lion toʻquvchilari'], 'D', page=5, flags=[]))
Q.append(single(22, P[22], 'XVIII asrning 70-yillarida Angliyada Jeyms Uatt tomonidan yaratilib, fabrika ishlab chiqarishining yanada rivojlanishiga olib kelgan ixtironi aniqlang.', ['bugʻ mashinasi', '«uchar moki»', '«Jenni» yigiruv dastgohi', 'mexanik toʻquv dastgohi'], 'A', page=5, flags=[]))
Q.append(table(23, P[23], "Tarixiy voqea va uning natijasi o'zaro mos berilgan qatorlarni aniqlang.",
    {"headers": ["№", "Voqea", "Natija"],
     "rows": [["1", "Vena kongressi", "Shveytsariyaning abadiy betaraf davlat maqomi tan olindi"],
              ["2", "Yunonlarning milliy-ozodlik qo'zg'oloni (1821–1829)", "Gretsiyaning mustaqilligi tan olindi"],
              ["3", "Fransiya-Prussiya urushi", "Fransiyada Ikkinchi imperiya o'rnatildi"],
              ["4", "Berlin kongressi", "Bolgariya to'liq mustaqil davlat deb tan olindi"],
              ["5", "Yaponiya-Xitoy urushi (1894–1895)", "Tayvan oroli Yaponiya tarkibiga o'tdi"],
              ["6", "Versal tinchlik shartnomasi", "Elzas va Lotaringiya Fransiyaga qaytarildi"],
              ["7", "Myunxen kelishuvi", "Avstriya Germaniyaga qo'shib olindi"]]},
    [], ['1, 2, 3, 7', '1, 2, 5, 6', '1, 5, 6, 7', '3, 4, 5, 6'], 'B', 5, kind="table_select"))
Q.append(table(24, P[24], "Jadvalda harflar bilan belgilangan kataklarga quyida berilgan ma'lumotlardan moslarini qo'yib to'g'ri javobni toping.",
    {"headers": ["Asr", "O'zbekiston tarixidagi voqea", "Jahon tarixidagi voqea"],
     "rows": [["a", "Turk xoqonligining tashkil topishi", "b"], ["IX", "c", "d"], ["e", "f", "Kresi jangi"], ["XVI", "g", "h"],
              ["i", "Toshkentning Rossiya imperiyasi qo'shinlari tomonidan bosib olinishi", "j"], ["k", "l", "Ikkinchi jahon urushining boshlanishi"]]},
    ["XIV asr", "Verden shartnomasining imzolanishi", "Ulug'bek rasadxonasining bunyod etilishi", "XX asr", "Yustinian I ning Vizantiya imperatori bo'lishi",
     "Martin Lyuterning «95 tezis» bilan chiqishi", "VIII asr", "O'zbekistonning davlat mustaqilligi e'lon qilinishi", "Kulikovo jangi", "VI asr",
     "Ahmad al-Farg'oniyning Nil daryosi suvi sathini o'lchaydigan inshoot qurishi", "Buxoroda mang'itlar sulolasi hukmronligining boshlanishi", "XIX asr",
     "Zahiriddin Muhammad Boburning Hindistonda boburiylar davlatiga asos solishi", "Iogann Gutenbergning kitob bosish dastgohini ixtiro qilishi",
     "Amir Temurning Movarounnahr taxtiga chiqishi", "XV asr", "Fransiya-Prussiya urushi", "arablarning Movarounnahrni bosib olishi", "Yuz yillik urushning tugashi"],
    ['a-7, b-5, c-19, d-2, e-17, f-3, g-14, h-6, i-13, j-20, k-4, l-8', 'a-10, b-2, c-11, d-5, e-1, f-16, g-12, h-15, i-4, j-18, k-13, l-8', 'a-7, b-5, c-11, d-2, e-17, f-3, g-14, h-15, i-13, j-18, k-4, l-12', 'a-10, b-5, c-11, d-2, e-1, f-16, g-14, h-6, i-13, j-18, k-4, l-8'], 'D', 6))
Q.append(matching(25, P[25], "Qadimgi xalqlar va ular bilan bog'liq ixtirolar to'g'ri moslashtirilgan javobni toping.",
    {"I": "Finikiyaliklar", "II": "Shumerlar", "III": "Xitoyliklar", "IV": "Misrliklar"},
    {"a": "Faqat undosh tovushlarni ifodalovchi 22 harfdan iborat alifbo yozuvi", "b": "Ho'l loy taxtachalarga qamish tayoqcha bilan bosib yoziladigan mixxat",
     "c": "Daraxt po'stlog'i, latta va baliq to'ri qoldiqlaridan tayyorlangan qog'oz", "d": "Nil bo'yida o'sadigan o'simlik poyasidan tayyorlangan yozuv materiali",
     "e": "Temirni eritib, undan mustahkam qurol va mehnat qurollari yasash usuli", "f": "Qimmatbaho metalldan muhrlangan dastlabki tangalarni zarb etish"},
    ['I-f, II-e, III-c, IV-d', 'I-a, II-b, III-c, IV-d', 'I-a, II-b, III-d, IV-c', 'I-f, II-e, III-d, IV-c'], 'B', 6))
Q.append(single(26, P[26], "Quyida berilgan ma'lumotlarni tahlil qilib, Eyler-Venn diagrammasiga mos keladigan javobni aniqlang.\n"
    "XX asrning ikkinchi yarmi – XXI asr boshlari. I — Indoneziya; II — Filippin; III — ikkalasiga ham tegishli.\n"
    "a) 350 yildan ortiq Ispaniya, 50 yilga yaqin AQSh mustamlakasi bo'lgan;\n"
    "b) mamlakatni 32 yil muttasil boshqargan prezident «Osiyo inqirozi» davrida iste'foga chiqqan;\n"
    "c) Janubi-sharqiy Osiyodagi orol davlat;\n"
    "d) XX asrning o'rtalarigacha Buyuk Britaniya mustamlakasi bo'lgan;\n"
    "e) 1999-yilgi referendumdan so'ng orol hududlaridan biri mustaqil davlatga aylangan;\n"
    "f) 1946-yil 4-iyulda mustaqilligini e'lon qilgan;\n"
    "g) respublika boshqaruv shakliga ega davlat;\n"
    "h) musulmonlar orasida g'alayonlar, xristianlarni qirg'in qilish, turli hududlarda ayirmachilik chiqishlari boshlangan;\n"
    "i) narkotik savdosiga qarshi kampaniya davridagi prezidenti 2025-yilda Xalqaro jinoyat sudi tomonidan qamoqqa olingan.",
    ['I – d, f, i; II – a, b, g; III – c, e', 'I – b, e, h; II – a, f, i; III – c, g', 'I – a, f, h; II – c, g, i; III – d, e', 'I – a, e, i; II – b, c, f; III – d, g'], 'B', page=7, kind='venn'))
Q.append(matching(27, P[27], "Quyida nomi keltirilgan olimlar va ularning fanga qo'shgan hissasi to'g'ri moslashtirilgan javobni toping.",
    {"1": "N. Bor", "2": "I. Mechnikov", "3": "E. Rezerford", "4": "L. Paster"},
    {"a": "Barcha atomlar og'ir yadroga ega ekanini isbotlab, atomning planetar modelini yasagan", "b": "Elektronlar bir orbitadan ikkinchisiga sakrab o'tganda energiya porsiyasi (kvant) chiqarishini ko'rsatgan",
     "c": "Organizmlarni mikroblardan himoya qilish haqida yangi ta'limot yaratgan", "d": "Quturishning oldini oluvchi emlash usulini yaratib, immunitet haqidagi fanga asos solgan",
     "e": "Nisbiylik nazariyasining asosiy g'oyalarini e'lon qilgan", "f": "Uranga qaraganda kuchliroq nur chiqaradigan ikki radioaktiv elementni ajratib olgan"},
    ['1-c, 2-b, 3-e, 4-d', '1-c, 2-b, 3-a, 4-f', '1-b, 2-c, 3-e, 4-f', '1-b, 2-c, 3-a, 4-d'], 'D', 8))
Q.append(single(28, P[28], "Xaritada raqamlar bilan belgilangan davlatlardan 1949-yilda Shimoliy Atlantika shartnomasi tashkiloti (NATO)ga asos solganlari to'g'ri ko'rsatilgan javobni belgilang.\nYevropa, XX asrning ikkinchi yarmi.", ['2, 4, 5, 7', '1, 3, 5, 7', '1, 5, 7, 8', '1, 3, 6, 8'], 'B', page=8, kind='image', image=img(8, (0.214, 0.557, 0.786, 0.913), 'v34_q28_img.png')))
Q.append(single(29, P[29], '1966-yilgi Toshkent zilzilasi yuz bergan paytda Oʻzbekiston Kompartiyasi Markaziy Komitetining birinchi kotibi (a) hamda Oʻzbekiston SSR Oliy Soveti Prezidiumi raisi (b) boʻlgan shaxslar toʻgʻri koʻrsatilgan javobni aniqlang.', ['a – Sh. Rashidov; b – Y. Nasriddinova', 'a – N. Muhiddinov; b – Y. Nasriddinova', 'a – N. Muhiddinov; b – N. Matchonov', 'a – Sh. Rashidov; b – N. Matchonov'], 'A', page=9, flags=[]))
Q.append(single(30, P[30], 'Buxoro xonligida sugʻoriladigan yerdan olinib, daromadning 30 foizdan 40 foizgachasini tashkil qilgan asosiy soliqni aniqlang.', ['xiroj', 'zakot', 'zobitona', 'ixrojot'], 'A', page=9, flags=[]))
Q.append(single(31, P[31], '1029 ta yulduzning koordinatalari jamlangan jadvalni tuzgan olimni aniqlang.', ['Ahmad al-Fargʻoniy', 'Muhammad al-Xorazmiy', 'Mirzo Ulugʻbek', 'Abu Rayhon Beruniy'], 'D', page=9, flags=[]))
Q.append(single(32, P[32], 'Quyidagi maʼlumotlar orasidan toʻgʻri berilgan javobni aniqlang.', ['IX asrda Ispaniyada paydo boʻlgan Salamanka tibbiyot maktabi 1213-yilda universitet maqomini olgan', 'IX asrda Italiyada paydo boʻlgan Salerno tibbiyot maktabi 1213-yilda universitet maqomini olgan', 'oʻrta asrlarda Oksford universiteti huquqshunoslik fanlarini oʻqitish markazi sifatida mashhur boʻlgan', 'oʻrta asrlarda Bolonya universiteti tibbiyot fanlarini oʻqitish markazi sifatida mashhur boʻlgan'], 'B', page=9, flags=[]))
Q.append(block('33‒35-test topshiriqlariga mos keluvchi javoblarni (A-F) javob variantlaridan tanlang.', {'A': ('Gandimiyon shartnomasi', None), 'B': ('Gandamak shartnomasi', None), 'C': ('Turkmanchoy shartnomasi', None), 'D': ('Guliston shartnomasi', None), 'E': ('Peshovar shartnomasi', None), 'F': ('Peterburg shartnomasi', None)}, [(33, P[33], 'Qaysi hujjatga koʻra Xiva xonligi Rossiya imperiyasining vassaliga aylangan?', 'A'), (34, P[34], 'Qaysi hujjat bilan Eron Erivan va Naxichevan xonliklarini Rossiyaga bergan?', 'C'), (35, P[35], 'Qaysi hujjatga koʻra Afgʻoniston amalda mustaqilligini yoʻqotgan?', 'B')], 9, flags=[]))
Q.append(op(36, 'Normandlar Angliyani bosib olgach, mamlakatda koʻplab qalʼalar qurdilar. Ulardan eng mashhuri Londonda qurilgan qalʼa boʻlib, keyinchalik u davlat qamoqxonasi sifatida ham foydalanilgan.', [part('a', 'normandlar tomonidan Londonda qurilgan ushbu mashhur qalʼaning nomini yozing.', op_pts(36)[0], ['Tauer'], 'text'), part('b', '«Utopiya» asari muallifi boʻlgan qaysi ingliz gumanisti ushbu qalʼada qamalib, 1535-yilda qatl etilgan?', op_pts(36)[1], ['Tomas Mor', 'Mor'], 'text')], 10))
Q.append(op(37, '1846–1848-yillarda AQSH bilan Meksika oʻrtasida urush boʻlib oʻtdi. Urush natijasida Meksika katta hududlaridan ayrildi.', [part('a', 'urush arafasida, 1845-yilda AQSH tarkibiga qoʻshib olingan sobiq Meksika hududining nomini yozing.', op_pts(37)[0], ['Texas'], 'text'), part('b', 'ushbu urushni yakunlagan 1848-yilgi tinchlik shartnomasi qanday nomlangan?', op_pts(37)[1], ['Gvadalupe-Idalgo shartnomasi', 'Gvadalupe-Idalgo'], 'text')], 10))
Q.append(op(38, '1918–1924-yillarda Buyuk Britaniyada ikki partiyali tizim inqirozi yuz berdi: anʼanaviy partiyalardan biri oʻz mavqeyini yoʻqota boshladi, leyboristlar esa kuchayib bordi.', [part('a', '1923-yilda Buyuk Britaniyada hukumatni boshqargan partiyaning nomini yozing.', op_pts(38)[0], ['Konservatorlar partiyasi', 'konservatorlar'], 'text'), part('b', 'ushbu partiya yetakchisi sifatida 1923-yil mayda bosh vazir lavozimini egallagan shaxsni yozing.', op_pts(38)[1], ['Stenli Bolduin', 'Bolduin'], 'text')], 10))
Q.append(op(39, '1989-yilda Xitoyda demokratik islohotlar talabi bilan talabalarning ommaviy namoyishi boʻlib oʻtdi. Namoyish hukumat tomonidan kuch bilan bostirildi.', [part('a', 'namoyish boʻlib oʻtgan shaharni yozing.', op_pts(39)[0], ['Pekin'], 'text'), part('b', 'ushbu shahardagi qaysi maydonda namoyish boʻlib oʻtgan?', op_pts(39)[1], ['Tyananmen maydoni', 'Tyananmen'], 'text')], 10))
Q.append(op(40, 'XIII asr boshida moʻgʻul qabilalari yagona davlatga birlashtirildi. 1206-yilda qurultoyda bu davlat asoschisi buyuk xon deb eʼlon qilindi.', [part('a', 'Moʻgʻullar davlatiga asos solgan hukmdorning nomini yozing.', op_pts(40)[0], ['Chingizxon'], 'text'), part('b', 'ushbu hukmdor qaysi qalʼani oʻz davlatining poytaxtiga aylantirgan?', op_pts(40)[1], ['Qoraqurum'], 'text')], 11))
Q.append(op(41, 'Qoraxoniylar davlatida qarluq, chigil va yagʻmo qabilalari yetakchi rol oʻynagan. Hukmdorlar arslonxon, bugʻroxon va tavgʻachxon unvonlarini olgan.', [part('a', '«arslonxon» unvoni qaysi qabilaning totemi (arslon) bilan bogʻlanadi?', op_pts(41)[0], ['chigil'], 'text'), part('b', '«bugʻroxon» unvoni qaysi qabilaning totemi (bugʻra – tuya) bilan bogʻlanadi?', op_pts(41)[1], ['yagʻmo'], 'text')], 11))
Q.append(op(42, 'XVIII asr boshida Buxoro xonligidan Fargʻona vodiysi va Sirdaryoning quyi qismigacha boʻlgan hududlar ajralib chiqib, mustaqil Qoʻqon xonligi tashkil topdi.', [part('a', 'Qoʻqon xonligi sharqda qaysi hudud bilan chegaradosh boʻlgan?', op_pts(42)[0], ['Sharqiy Turkiston'], 'text'), part('b', 'Qoʻqon xonligi gʻarbda qaysi davlatlar bilan chegaradosh boʻlgan? (ikkalasini yozing)', op_pts(42)[1], ['Buxoro, Xiva'], 'text')], 11))
Q.append(op(43, '1868-yilda Buxoro amirligi Rossiya imperiyasi qoʻshinlaridan magʻlub boʻldi. Amirlikdan tortib olingan Samarqand va Kattaqoʻrgʻon yerlarida yangi maʼmuriy birlik tuzildi.', [part('a', 'ushbu maʼmuriy birlikning nomini yozing.', op_pts(43)[0], ['Zarafshon okrugi', 'Zarafshon'], 'text'), part('b', 'ushbu maʼmuriy birlikka boshliq qilib tayinlangan generalning familiyasini yozing.', op_pts(43)[1], ['Abramov'], 'text')], 11))
Q.append(op(44, '1929–1931-yillarda Munavvarqori Abdurashidxonov boshchiligidagi 87 kishi qamoqqa olinib, 1931-yil aprelda sud qilindi.', [part('a', 'ularga qaysi ikki tashkilot aʼzolari degan ayb qoʻyilgan? (ikkalasini yozing)', op_pts(44)[0], ['Milliy ittihod, Milliy istiqlol'], 'text'), part('b', 'ulardan otishga hukm qilingan 15 nafari qaysi shahar atrofida otib tashlangan?', op_pts(44)[1], ['Moskva'], 'text')], 11))
Q.append(op(45, 'Buxoro amirligida sugʻoriladigan yerlar ularni sugʻoradigan ariq va kanallarga qarab maʼmuriy-xoʻjalik birliklariga boʻlingan.', [part('a', 'bir nechta ariq va kanal orqali sugʻoriladigan 100 ming tanob yer qanday nomlangan?', op_pts(45)[0], ['tuman'], 'text'), part('b', 'bitta katta ariq bilan sugʻoriladigan 50 ming tanob yer qanday nomlangan?', op_pts(45)[1], ['hazora'], 'text')], 12))

TOPICS = {'1': 'jahon_qadimgi', '2': 'jahon_qadimgi', '3': 'jahon_orta', '4': 'jahon_yangi', '5': 'atamalar', '6': 'atamalar', '7': 'vatan_orta', '8': 'jahon_eng_yangi', '9': 'vatan_orta', '10': 'jahon_orta', '11': 'vatan_xonlik', '12': 'vatan_xx', '13': 'vatan_xx', '14': 'vatan_xx', '15': 'vatan_xonlik', '16': 'vatan_xonlik', '17': 'vatan_orta', '18': 'vatan_orta', '19': 'jahon_eng_yangi', '20': 'jahon_yangi', '21': 'jahon_yangi', '22': 'jahon_yangi', '23': 'aralash', '24': 'aralash', '25': 'jahon_qadimgi', '26': 'jahon_eng_yangi', '27': 'jahon_yangi', '28': 'jahon_eng_yangi', '29': 'vatan_xx', '30': 'vatan_xonlik', '31': 'vatan_orta', '32': 'jahon_orta', '33-35': 'jahon_yangi', '36': 'jahon_orta', '37': 'jahon_yangi', '38': 'jahon_eng_yangi', '39': 'jahon_eng_yangi', '40': 'vatan_orta', '41': 'vatan_orta', '42': 'vatan_xonlik', '43': 'vatan_xonlik', '44': 'vatan_xx', '45': 'vatan_xonlik'}

write('v34', SOURCE, Q, TOPICS, "Manbada ballar ko'rsatilmagan — standart milliy sertifikat ballari.", hidden=True)
