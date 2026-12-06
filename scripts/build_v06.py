#!/usr/bin/env python3
"""6-variant (TMS XI) — skan PDF'dan qo'lda transkripsiya. Kalit — mualliflarniki (qizil rang).
Ishga tushirish: python3 scripts/build_v06.py [PDF yo'li]  (PDF berilsa rasmlar qayta qirqiladi)"""
import sys
import pathlib
sys.path.insert(0, str(pathlib.Path(__file__).parent))
from exambuild import single, chron, matching, table, block, op, part, crop, write  # noqa: E402

PDF = sys.argv[1] if len(sys.argv) > 1 else None
img = lambda page, rect, name: crop(PDF, page, rect, name) if PDF else f"/exam-img/{name}"
y = lambda text, year: {"text": text, "year": year}

Q = []
Q.append(single(1, 1.3, "Makedoniyalik Aleksandr tomonidan O'rta Osiyoda Aleksandriya Esxata qal'asi qurilishi qaysi tarixiy jarayon ortidan yuz bergan?",
    ["Sug'diyonaliklarga qarshi kurash uchun qurdiradi", "Qishlash uchun qarorgoh sifatida qurilgan",
     "Saklarga qarshi kurash uchun qurdiradi", "Kelasi yil bahorda hujum qilish maqsadida"], "C", page=1))
Q.append(single(2, 2.2, "«12 jadval qonunlari»ning qabul qilinishi Rim davlati uchun muhim ahamiyatga ega bo'lgan jihati xato berilgan javobni aniqlang.",
    ["Qashshoq rimliklar manfaatlarini ifoda etdi Xalq tribuni", "Xususiy mulkni daxlsiz deb e'lon qildi",
     "Plebeylar isyonini bostirishga xizmat qildi", "Plebeylar va patritsiylar tengsizligini qonunlashtirdi"], "A", page=1,
    flags=["A variant matni manbada shunday ('... ifoda etdi Xalq tribuni') — tahrir kerak bo'lishi mumkin"]))
Q.append(single(3, 1.3, "Koreyaga xitoy yozuv va iyerogliflari qaysi sulola davrida kirib kelgan?",
    ["Pekche sulolasi", "Silla sulolasi", "Koryo sulolasi", "Parxe sulolasi"], "A", page=1))
Q.append(chron(4, 3.2, "Quyidagi tarixiy voqealar (ma'lumotlar) to'g'ri xronologik ketma-ketlikda ko'rsatilgan javobni toping.",
    [y("AQSH Panamada Kolumbiyaga qarshi isyon tashkil etdi;", 1903),
     y("Buyuk Britaniyada 70 yoshga to'lgan kishilarga pensiya tayinlandi;", 1911),
     y("„Yosh Jazoir“ partiyasi tuzildi;", 1912),
     y("„Xitoy uyushmalari ittifoqi“ (Tunminxay) siyosiy tashkiloti tuzildi;", 1905),
     y("Ingliz-Bur urushi boshlandi;", 1899),
     y("„Janubiy Afrika Ittifoqi“ tuzildi", 1910)],
    ["5, 4, 1, 6, 2, 3", "5, 4, 1, 2, 6, 3", "5, 1, 4, 6, 3, 2", "5, 1, 4, 6, 2, 3"], "D", 1))
Q.append(matching(5, 3.2, "Quyidagi atamalar va ularning izohi to'g'ri moslashtirilgan javobni toping.",
    {"I": "Konsepsiya", "II": "Innovatsiya", "III": "Konvertatsiya", "IV": "Diversifikatsiya"},
    {"a": "Demokratik tamoyillarni siyosiy tizimga, madaniyatga, turmush tarziga va boshqalarga joriy etish.",
     "b": "Ishlab chiqarish samaradorligini oshirish maqsadida ishlab chiqariladigan mahsulot assortimentining kengaytirilishi",
     "c": "Milliy valyutaning amaldagi kurs bo'yicha boshqa xorijiy valyutalarga erkin va cheklanmagan miqdorda almashtirilishi.",
     "d": "Ilg'or texnologiya, boshqarish va boshqa sohalardagi yangiliklar va ularning turli sohalarda qo'llanishi",
     "e": "Yangilanish, zamonaviy; davlat, jamiyat, iqtisodiyot, texnologiya va boshqa sohalarning yangilanishi, yangi uslublar, ixtirolarning qo'llanishi",
     "f": "Biror sohani rivojlantirishga qaratilgan keng qamrovli loyiha yoki qarashlar majmui"},
    ["I-b, II-e, III-c, IV-f", "I-f, II-e, III-c, IV-b", "I-f, II-d, III-c, IV-b", "I-e, II-f, III-d, IV-b"], "C", 1))
Q.append(matching(6, 3.2, "Quyida berilgan atamalar va ularning izohi to'g'ri moslashtirilgan javobni toping.",
    {"I": "Urbanizatsiya", "II": "Unifikatsiya", "III": "Ultrakonservator", "IV": "Repatriatsiya"},
    {"a": "Jahon mamlakatlarining iqtisodiy, siyosiy, madaniy va diniy jihatdan birlashishi yoki yaqinlashish jarayoni",
     "b": "Vatanga qaytish. Atama, odatda, harbiy asirlar, ko'chirilgan shaxslar, qochoqlar, emigrantlarga nisbatan qo'llaniladi.",
     "c": "Keskin konservativ qarashlarga ega bo'lgan mutaassib kishi.",
     "d": "Aholining bir mamlakatdan boshqasiga vaqtincha yoki doimiy yashash uchun ko'chib o'tishi",
     "e": "Shaharlar soni ko'payib, ularda davlatning siyosiy, iqtisodiy va madaniy hayoti jamlanishi tarixiy jarayoni",
     "f": "Bitta tizim yoki shaklga keltirish."},
    ["I-e, II-f, III-c, IV-b", "I-d, II-f, III-c, IV-b", "I-e, II-a, III-c, IV-b", "I-f, II-d, III-a, IV-b"], "A", 2))
Q.append(single(7, 2.2, "Tarixiy shaxsni aniqlang.\n“U 22 yoshidan boshlab Venada yashadi. Daxshatli kasallik oqibatida qiynalgan va butunlay eshitmay qolgan ... taslim bo'lmadi. U kasallikka qarshi kurashgan yillari ta'sirining qudrati vago'zalligi bilan kishilarni hayratga soladigan asarlar yaratdi”",
    ["Iogann Sebastyan Bax", "Volfgang Amadey Motsart", "Lyudvig van Betxoven", "Fransua Bushe"], "C", page=2))
Q.append(single(8, 2.2, "Tarixiy shaxsni aniqlang.\n1877-yilda Toshkentda «Shahar nizomi» joriy etilgan bo'lib, unga muvofiq shahar boshqaruvi Dumaga o'tgan edi. Dumaga rahbarlik qiluvchi shaxs .......... tavsiyasi bilan harbiy vazir tomonidan tasdiqlangan.",
    ["Imperator", "Bosh vazir", "Siyosiy agentlik vakili", "general-gubernator"], "D", page=2))
Q.append(single(9, 2.2, "Quyida berilgan ma'lumotlar qaysi tarixiy davlat haqida ekanligini aniqlang.\nBu davlat hududi qo'shnilaridan farqli o'laroq, sersuv daryolar, so'lim vodiylar, serhosil yerlarga boy bo'lgan, aholisi soni 3 millionga yaqin bo'lgan.",
    ["Turkiston", "Xiva xonligi", "Qo'qon xonligi", "Buxoro amirligi"], "C", page=2))
Q.append(single(10, 2.2, "Tarixiy hududni aniqlang.\n1865-yilda ......... viloyati Semipalatinsk viloyatining Sergiopol, Kopal va Olatavsk okrugi yerlari va sobiq Turkiston viloyatining bir qismidan iborat holda tashkil qilindi.",
    ["Turkiston", "Yettisuv", "Kaspiyorti", "Sirdaryo"], "B", page=3))
Q.append(single(11, 3.2, "Somoniylar davlatida kumush tangalar faqat hukumat boshlig'i nomidan qaysi hududlardagi zarbxonalarda so'qilgan?\n1) Marv; 2) Qarshi; 3) Eloq; 4) Samarqand; 5) Termiz; 6) Shosh.",
    ["1, 3, 5", "1, 4, 6", "2, 4, 5", "2, 3, 6"], "B", page=3))
Q.append(single(12, 1.3, "Quyida berilgan qaysi me'morchilik inshooti qolganlariga qaraganda keyinroq bunyod etilgan?",
    ["Muhammad Rahimxon madrasasi", "Hazrati Kalon Sohibzoda madrasasi", "Sulton Murodbek madrasasi", "Mo'yi Muborak madrasasi"], "D", page=3,
    flags=["Manbada kalit izohlari bor (1871; 1862; 1872; XX asr boshida) — talabaga ko'rsatilmadi"]))
Q.append(single(13, 3.2, "Fevral inqilobidan keyin Yosh buxoroliklar ichida kuchlar nisbatining qayta guruhlanishi yuz bergan edi. Quyidagilardan ular ichida asta-sekin isloh qilish tarafdorlari bo'lgan eski jadidlarga (a) va islohot sohasida faol harakatlarni qo'llovchi yosh jadidlarga (b) misol bo'ladiganlarini aniqlang.\n1) Abdurauf Fitrat 2) Abdulvohid Burhonov 3) Abdulqodir Muhitdinov 4) Fayzulla Xo'jayev 5) Sadriddin Ayniy 6) Mahmudxo'ja Behbudiy",
    ["a-5,6 b-1,4", "a-2,5 b-1,4", "a-1,4 b-2,5", "a-2,3 b-1,4"], "B", page=3))
Q.append(single(14, 1.3, "O'zbekistonning davlat ramzlari qabul qilingan Oliy Kengash sessiyalari to'g'ri muvofiqlashtirib ko'rsatilgan javobni aniqlang.\n1) O'zbekiston Respublikasi Oliy Kengashining 1991-yil 18-noyabrida bo'lib o'tgan (a) sessiyasi “O'zbekiston Respublikasining davlat bayrog'i to'g'risida”gi qonunni qabul qildi;\n2) 1992-yil 2-iyulda O'zbekiston Respublikasi Oliy Kengashining (b) sessiyasida “O'zbekiston Respublikasining davlat gerbi to'g'risida”gi qonun qabul qilindi;\n3) O'zbekiston Respublikasi Oliy Kengashining 1992-yil 10-dekabrida bo'lib o'tgan (c) sessiyasida “O'zbekiston Respublikasining Davlat madhiyasi to'g'risida”gi qonun qabul qilindi.\n1) VIII 2) IX 3) X 4) XI 5) XII",
    ["a-1, b-2, c-4", "a-1, b-3, c-4", "a-1, b-4, c-2", "a-1, b-2, c-5"], "B", page=3))
Q.append(single(15, 2.2, "O'zbekiston mustaqillikka erishganidan keyin transport sohasini boshqarish tizimida tashkil etilgan tashkilotlarni yillari bilan to'g'ri muvofiqlashtiring.\n1) “O'zbekiston havo yo'llari” milliy aviakompaniyasi;\n2) “O'zbekiston avtomobil transporti” (“O'zavtotrans”) davlat-aksiyadorlik korporatsiyasi;\n3) “O'zbekiston temir yo'llari” aksiyadorlik kompaniyasi.\na) 1992-yil b) 1993-yil c) 1994-yil d) 1995-yil e) 1998-yil",
    ["1-a, 2-b, 3-c", "1-a, 2-b, 3-d", "1-a, 2-c, 3-e", "1-b, 2-a, 3-c"], "A", page=3))
Q.append(chron(16, 2.2, "Quyidagi voqealarni to'g'ri xronologik ketma-ketlikda joylashtiring.",
    [y("Abdullatif Termiz, Shahrisabz va Huzorni egalladi, Damashq qishlog'i yaqinida Abdullatif va Ulug'bek qo'shinlari o'rtasida hal qiluvchi jang bo'lib o'tdi", 1449),
     y("Hirotda Boysung'ur tomonidan Abulqosim Firdavsiyning „Shohnoma“si ko'chirildi va 20 ta turli mazmundagi miniaturalar bilan bezaldi", 1430),
     y("Umarshayx Mirzoning avlodi Husayn Bayqaro Xuroson hukmdori sifatida Hirotga tantanavor kirib keldi", 1469)],
    ["2, 3, 1", "1, 2, 3", "2, 1, 3", "1, 3, 2"], "C", 4,
    flags=["Manbada yillar berilmagan — 1449, 1430, 1469 transkripsiyada qo'shildi (kartochkalar uchun), tekshirilsin"]))
Q.append(single(17, 2.2, "Xaritada ajratib ko'rsatilgan davlat (hudud) tarixiga oid to'g'ri ma'lumotni toping.",
    ["Bu shahardagi milliy teatrning tashkil etilishida Mannon Uyg'urning xizmatlari beqiyos edi;",
     "1917-yil 8-aprelda jadidlar namoyishlar o'tkazishdi;",
     "Bu hududda XX asrda Kolizey teatri tashkil etilgan;",
     "Shirmonpaz masjidi qurilgan"], "B",
    kind="image", page=4, image=img(4, (0.535, 0.127, 0.955, 0.325), "v06_q17_map.png"),
    flags=["Manbada variantlar yonida shahar nomlari (Toshkent, Buxoro, Toshkent, Marg'ilon) — talabaga ko'rsatilmadi"]))
Q.append(table(18, 3.2, "Quyidagi jadvalning qaysi qatorlaridagi ma'lumotlar bir-biriga mos ravishda to'g'ri berilgan?",
    {"headers": ["№", "Davlat", "Voqea"],
     "rows": [["1", "Usmonli davlati", "1913 yanvarda Anvarbey boshchiligida “yosh turklar” davlat to'ntarishi uyushtirdi."],
              ["2", "Argentina", "1880-yilda mamlakatda qulchilik bekor qilindi."],
              ["3", "Fransiya", "1884-yil Vyetnamni egalladi."],
              ["4", "Rossiya", "1910-yil 9-sentabr “qonli yakshanba” bo'lib o'tdi."],
              ["5", "Italiya", "1896-yil 1-avgustda Adua yaqinida “milliy sharmandalik”."],
              ["6", "Buyuk Britaniya", "1882-yil qirolicha Viktoriya Imperator deb e'lon qilindi."]]},
    [], ["1, 3, 5", "2, 4, 6", "1, 4, 5", "2, 3, 6"], "A", 4, kind="table_select"))
Q.append(table(19, 3.2, "Jadvalda harflar bilan belgilangan kataklarga quyida berilgan ma'lumotlardan moslarini qo'yib to'g'ri javobni toping.",
    {"headers": ["Asr", "O'zbekiston tarixidagi voqea", "Jahon tarixidagi voqea"],
     "rows": [["a", "Buxoroda Abruy boshchiligida qo'zg'olon bo'lib o'tdi", "b"], ["c", "d", "Angliyada aholiga qo'shimcha jon solig'i joriy etildi"],
              ["X asr", "e", "f"], ["g", "Qo'qon xonligida Norbo'tabiy tomonidan fals deb atalgan pul zarb etildi", "h"],
              ["i", "j", "Kann yaqinidagi jang bo'lib o'tdi"], ["XII", "k", "l"]]},
    ["VIII asr", "VI asr", "XIV asr", "XV asr", "mil. avv. IV asr", "mil. avv. III asr", "XVIII asr", "XVII asr",
     "Amir Temur tomonidan Xorazm uzil-kesil egallandi", "Baqtriya Salavkiylar davlati tarkibidan ajralib chiqdi",
     "Vizantiyada Yustinian I ning hukmronligi boshlandi", "Qoraxoniylar davlati barham topdi", "Lenyano jangi bo'lib o'tdi",
     "Mansikert jangi bo'lib o'tdi", "AQShda “Mustaqillik deklaratsiyasi” qabul qilindi", "G'aznaviylar davlati tashkil topdi",
     "Avrangzeb Olamgirning hukmronligi boshlandi", "Gana o'z taraqqiyoti cho'qqisiga chiqdi", "London shahri normannlar tomonidan bosib olindi va yoqib yuborildi"],
    ["a-2, b-11, c-3, d-9, e-19, f-18, g-7, h-15, i-5, j-10, k-12, l-14", "a-1, b-18, c-7, d-17, e-13, f-5, g-2, h-8, i-15, j-16, k-14, l-11",
     "a-2, b-11, c-3, d-9, e-16, f-18, g-7, h-17, i-6, j-10, k-12, l-13", "a-2, b-11, c-3, d-9, e-16, f-18, g-5, h-15, i-6, j-10, k-12, l-14"], "C", 5,
    flags=["Kalit C: h-17 (Avrangzeb, XVII asr) g-7 (XVIII asr) bilan bir qatorda — manbada shunday, tekshirilsin"]))
Q.append(single(20, 3.2, "Quyidagi ma'lumotlarni tahlil qilib, Eyler-Venn diagrammasiga mos keladigan javobni aniqlang. (Rossiya bosqini davri)\nI — O'ratepa; II — Jizzax; III — ikkalasiga ham tegishli.",
    ["I-1,3; II-2,5; III-4", "I-1,2; II-3,5; III-4", "I-1,5; II-2,3; III-4", "I-2,3; II-1,5; III-4"], "A",
    items=["Egallash uchun 6 ming piyoda askar, 500 kazak, 28 to'p, 600 arava va 800 ta kerakli tuyadan iborat harbiy qo'shin jalb qilinadi;",
           "Uni bosib olish uchun bo'lgan jangda har ikkala tomondan 6 mingdan ko'proq aholi halok bo'ldi;",
           "bu hududga hujum natijasida 2 ming nafardan ko'proq aholi halok bo'ldi;",
           "Podsho qo'shinlari tomonidan 1866-yilda egallangan;",
           "bu shahar himoyasida Buxoro amirligidan yordamga chiqqan kuchlar kechikib keldi. Ular himoyachilarga hech qanday yordam bera olmasdan orqaga qaytishdi;"],
    kind="venn", page=6, image=img(6, (0.10, 0.125, 0.38, 0.27), "v06_q20_venn.png")))
Q.append(single(21, 1.3, "Quyidagi Angliya qirollarini ular hukmronlik qilgan davri bo'yicha to'g'ri xronologik ketma-ketlikda berilgan javobni toping.\n1) Karl II 2) Georg I 3) Karl I 4) Yakov I 5) Yakov II",
    ["3, 1, 4, 5, 2", "4, 3, 1, 5, 2", "3, 4, 2, 1, 5", "4, 3, 5, 1, 2"], "B", page=6))
Q.append(single(22, 2.2, "Quyidagi voqealardan qaysi biri boshqalariga qaraganda avvalroq bo'lib o'tgan?",
    ["Germaniya imperiya deb, Prussiya qiroli Vilgelm I Germaniya imperatori deb e'lon qilindi;",
     "Fransiya hukumatining armiyasi kommunachilarga qarshi hujumga o'tdi;",
     "Parijda bo'lib o'tgan Kommunaga saylovlardan so'ng Kommuna Kengashi tuzildi;",
     "Parij Prussiya armiyasi tomonidan qurshab olindi."], "D", page=6))
Q.append(single(23, 2.2, "Suriya prezidenti B. Asad otasidan farqli ravishda tashqi siyosatda «yumshoq» kurs olib bordi. Bular qutidagi qaysi jarayonlarda ko'zga tashlangan edi?\n1) Isroil bilan Jo'lan tepaliklari masalasida muzokaralarni tikladi; 2) Misrdagi yangi tuzilgan hukumatni tan oldi; 3) 30 yildan beri Livanda turgan Suriya qo'shinlarini u yerdan olib chiqdi; 4) Liviya hukmdori M.Kaddafiyni qo'llab quvvatladi; 5) Iroq diktatori Saddam Husayn bilan yarashdi.",
    ["1, 2, 3", "1, 4, 5", "1, 3, 4", "1, 3, 5"], "D", page=6))
Q.append(single(24, 1.3, "Buxoro amirligida xazinaga eng ko'p soliq qaysi yer egaligidan tushgan? (XVIII – XIX asrlar)",
    ["suyurg'ol yerlari", "tanho yerlari", "vaqf yerlari", "amlok yerlari"], "B", page=6,
    flags=["Kalit 'tanho' — odatda xazinaga eng ko'p soliq amlok yerlardan tushgan deyiladi; o'qituvchi tekshirsin"]))
Q.append(single(25, 1.3, "“Tarbiyayi atfol” jamiyatini tashkil qilgan ma'rifatparvar jadidlar qaysi qatorda to'g'ri berilgan?\n1) Abduvohid Burhonov; 2) Abdurauf Abdurahim o'g'li; 3) Polvoniyoz Yusupov; 4) Ahmadjon Abdusaidov; 5) Hoji Muin; 6) Saidahmad Siddiqiy-Ajziy; 7) Mukammil Burhonov; 8) Mahmudxo'ja Behbudiy; 9) Hamidxo'ja Mehriy; 10) Sadriddin Ayniy",
    ["1, 3, 4, 9", "2, 3, 5, 7", "1, 4, 7, 9", "2, 4, 6, 9"], "C", page=6))
Q.append(single(26, 2.2, "1917-yil noyabrda tashkil etilgan Turkiston o'lka Xalq Komissarlari Soveti qaysi partiya vakillaridan iborat edi?\n1) bolsheviklar; 2) eserlar; 3) kadetlar; 4) maksimalistlar; 5) mensheviklar.",
    ["1, 2, 3", "1, 3, 4", "1, 2, 4", "1, 2, 5"], "C", page=6))
Q.append(single(27, 2.2, "Ilk paleolitga oid hisoblanadigan qadimgi odam turlarini toping.\n1) sinantrop 2) kromanyon 3) pitekantrop 4) zinjantrop 5) avstralopitek 6) neandertal",
    ["1, 3, 4, 5", "1, 2, 3, 5", "2, 4, 5, 6", "1, 3, 5, 6"], "A", page=6))
Q.append(single(28, 1.3, "Quyidagilardan VI asrda bo'lgan voqealarni aniqlang.\n1) Xisrav I tomonidan Yamanni istilo qilindi;\n2) Arab xalifaligida umaviylar sulolasi hukmronligi davri boshlandi;\n3) Arablarda aholi soni ko'payib, qabilalar orasida suv manbalari va yaylovlar uchun kurash kuchaygan;\n4) Muhammad payg'ambarimiz (s.a.v.) Madinaga hijrat qildilar.",
    ["1,4", "2,3", "1,3", "2,4"], "C", page=7))
Q.append(single(29, 1.3, "XV-XIX asrlar Turkiston tarixi, jumladan, Toshkent tarixi, Qo'qon xonligi tarixi ilmiy nuqtayi nazaridan yozilgan asar va muallifini aniqlang.",
    ["Muhammad Solih – “Tarixi jadidayi Toshkand”", "Mulla Olim Mahdum hoji – “Tarixi Turkiston”",
     "Sulton Muhammad Hofiz Toshkandiy – “Tarixi jadidayi Toshkand”", "Mirzo Qalandar Mushrif Isfarangiy – “Shohnomayi nusratpayom”"], "A", page=7))
Q.append(matching(30, 2.2, "Quyidagilardan hududlar va bu yerda faoliyat ko'rsatgan jadidchilik harakati rahbarlari to'g'ri moslashtirilgan javobni toping.",
    {"I": "Buxoro", "II": "Samarqand", "III": "Xiva", "IV": "Farg'ona"},
    {"a": "Abdulla Avloniy", "b": "Sadriddin Ayniy", "c": "Bobooxun Salimov", "d": "Abdulhamid Cho'lpon",
     "e": "Ubaydullaxo'ja Asadullaxo'jayev", "f": "Saidahmad Siddiqiy-Ajziy"},
    ["I-b, II-f, III-a, IV-d", "I-a, II-f, III-c, IV-e", "I-b, II-f, III-e, IV-d", "I-b, II-f, III-c, IV-d"], "D", 7))
Q.append(matching(31, 2.2, "Elchilar va ularning O'rta Osiyoga kelgan yillari, yuborgan davlat to'g'ri moslashtirilgan javobni toping.",
    {"I": "A. Byorns", "II": "M. Murkford", "III": "Ch. Stoddart"},
    {"a": "1842-yil, Angliya", "b": "1825-yil, Rossiya", "c": "1825-yil, Angliya", "d": "1842-yil, Rossiya", "e": "1832-yil, Angliya", "f": "1832-yil, Rossiya"},
    ["I – e, II – c, III – d", "I – f, II – b, III – d", "I – e, II – b, III – d", "I – e, II – c, III – a"], "D", 8,
    flags=["Stoddart Buxoroga 1838-yilda kelgan, 1842-yilda qatl etilgan — kalit (III-a, 1842) tekshirilsin"]))
Q.append(single(32, 1.3, "Quyidagilardan XX asrning ikkinchi yarmida fotografiya san'atining rivojlanishiga o'ziga xos javob tarzida paydo bo'lgan san'at yo'nalishini aniqlang.",
    ["Abstraksionizm", "Pop-art", "Realizm", "Postmodernizm"], "A", page=8,
    flags=["Kalit 'Abstraksionizm' (XX asr boshida paydo bo'lgan) — savol 'XX asrning ikkinchi yarmi' deydi; tekshirilsin"]))
Q.append(block("33-35-test topshiriqlariga mos keluvchi javoblarni (A-F) javob variantlaridan tanlang.",
    {"A": ("Vena kongressi bo'lib o'tdi", 1814), "B": ("“Sayudis” (“Harakat”) tashkiloti tuzildi", 1988),
     "C": ("Frankfurt shahrida Fransiya-Germaniya o'rtasida sulh shartnomasi imzolandi", 1871),
     "D": ("“Atirgullar” inqilobidan so'ng, “yangi demokratlar” hokimiyatga keldi", 2003),
     "E": ("V Osiyo o'yinlari o'tkazildi", 1966), "F": ("“Myunxen” kelishuvi imzolandi", 1938)},
    [(33, 2.2, "Berilgan voqealardan qaysi biri eng avval sodir bo'lgan?", "A"),
     (34, 2.2, "Qaysi voqea natijasida Elzas va Lotaringiya hududlari Germaniyaga o'tkazilgan?", "C"),
     (35, 2.2, "Kavkazorti davlatlari tarixida yuz bergan voqeani aniqlang.", "D")], 9,
    flags=["Manbada yillar berilmagan — 1814, 1988, 1871, 2003, 1966, 1938 transkripsiyada qo'shildi (kartochkalar uchun), tekshirilsin"]))
Q.append(op(36, "XX asr oxirida Yaponiya ichki siyosatida LDP yetakchilikni saqlab qoldi.", [
    part("a", "Yangicha diplomatiyani namoyish qilib, tashqi siyosatda «yevroosiyochilik» konsepsiyasini tatbiq etishga uringan bosh vazirni aniqlang.", 1.1, ["R. Xosimoto", "Xosimoto", "Ryutaro Xosimoto", "Xashimoto"]),
    part("b", "2000-yil Yaponiya bosh vaziri Keydzo Obuti vafot etgandan so'ng bu lavozimni kim egalladi?", 1.1, ["Yosiro Mori", "Mori"])], 9))
Q.append(op(37, "1877-yilda Toshkentda «Shahar nizomi» joriy etilgan bo'lib, unga muvofiq shahar boshqaruvi Dumaga o'tgan edi. Duma a'zolarining 1/3 qismi Eski shahar, 2/3 qismi esa Yangi shahar hududidan saylangan.", [
    part("a", "Bunga ko'ra shaharning 80 minglik mahalliy aholisidan necha nafar deputat olingan?", 1.1, "21", "number"),
    part("b", "Asosan ruslardan iborat Yangi shahar aholisidan esa necha nafar deputat qatnashgan?", 1.1, "48", "number")], 10))
Q.append(op(38, "XIX asr oxirida O'rta Osiyoda shakllangan ma'rifatchilik harakati hududiy xususiyatlariga ko'ra uchga bo'linadi.", [
    part("a", "Qaysi hududdagi jadidchilik harakati Turkiston o'lkasiga nisbatan og'ir ijtimoiy-siyosiy sharoitda yuzaga keldi. Uning tarkibi, asosan, mayda do'kondorlar, o'qituvchilar, hunarmandlar, savdogarlardan iborat edi?", 1.1, ["Buxoro", "Buxoroda"]),
    part("b", "1910-yildan boshlab qayerda jadidchilik harakati siyosiy tashkilot sifatida shakllana boshladi?", 1.1, ["Buxoro", "Buxoroda"])], 10))
Q.append(op(39, "XIX asr oxirida Markaziy Amerikaning bir qancha davlatlari yagona davlat – Buyuk Markaziy Amerika Respublikasiga birlashdilar.", [
    part("a", "Ushbu ittifoqqa kirgan davlatlarni aniqlang va yozing.", 1.5, ["Gonduras, Salvador, Nikaragua"]),
    part("b", "Ushbu davlatlar ittifoqining tuzilishi qaysi davlatni tashvishga solganligini aniqlang va yozing.", 1.7, ["AQSH", "Amerika Qo'shma Shtatlari"])], 10))
Q.append(op(40, "IX asrning birinchi choragida Xurosonda Tohiriylar davlatiga asos solindi.", [
    part("a", "Ushbu davlatning tugatilishi qaysi sulola nomi bilan bog'liqligini aniqlang va yozing.", 1.1, ["Safforiylar"]),
    part("b", "Ushbu davlatning poytaxti bo'lgan shaharlarni aniqlang va yozing.", 1.1, ["Marv va Nishopur"])], 11))
Q.append(op(41, "(a)....... da o'ng tomonida hukmdor tasviri tushirilgan kumush va mis tangalar zarb etilgan.\n(b)....... da V-VI asrlarda orqa tomonida tik turgan kamonchi tasviri tushirilgan kumush tangalar chiqarilgan.\nNuqtalar o'rniga mos keluvchi javoblarni yozing.", [
    part("a", "(a) o'rniga mos javob", 1.1, ["Buxoro Sug'di"]),
    part("b", "(b) o'rniga mos javob", 1.1, ["Samarqand Sug'di"])], 11))
Q.append(op(42, "XX asrga kelib mamlakatda bir tomondan turli ijtimoiy-siyosiy jarayonlar natijasida tartib va iqtisodiy munosabatlar vujudga kelayotgan edi,", [
    part("a", "Shulardan biri «Fuqaho jamiyati» qaysi shaharda tashkil topdi?", 1.1, ["Toshkent", "Toshkentda"]),
    part("b", "Jadidlar ko'plab yoshlarni rivojlangan xorijiy davlatlarga, jumladan, qaysi davlatga o'qishga yuborish, u yerda ular tahsil olib kelib, yurt va millat uchun xizmat qilishi g'oyalarini ilgari surdi?", 1.1, ["Germaniya", "Germaniyaga"])], 11,
    flags=["42a uchun ball manbada ko'rsatilmagan — 1,1 deb olindi"]))
Q.append(op(43, "1980-yillar – 1990-yillarning boshlari neokonservatizm g'oyasining tantanasi davri bo'ldi.", [
    part("a", "1994-yilgi oraliq saylovlarda qaysi partiya qaqshatqich mag'lubiyatga uchraganligini aniqlang va yozing.", 1.1, ["Demokratlar partiyasi", "Demokratlar", "Demokratik partiya"]),
    part("b", "Bu davrda qaysi prezident ma'muriyati ijtimoiy sohani o'z siyosatining ustuvor yo'nalishi deb e'lon qildi?", 1.1, ["B. Klinton", "Klinton", "Bill Klinton"])], 12))
Q.append(op(44, "AQSH prezidenti Vudro Vilsonning quyida keltirilgan so'zlarini o'qing va shu asosda berilgan topshiriqlarni bajaring.\n“Biz dunyoda kata rol o'ynashimiz mumkin. Siz bir faktga e'tibor beryapsizmi, oxirgi bir yoki ikki yil ichida biz qarzdor davlatdan qarz beruvchi davlatga aylandik. Jahondagi ortiqcha oltinning shu qadar ko'p qismi bizning qo'limizdaki, ilgari hech qachon bunchalik oltinga ega bo'lmaganmiz. Shu vaqtdan boshlab bizning ishimiz qarz berish, kata xalqaro korxonalarga yordamlashish va ular ishini ilgari siljitishdan iborat bo'lib qoldi”", [
    part("a", "1915-yilda AQSH qaysi davlatlar bilan 500 mln. dollar qarz berish to'g'risida shartnoma imzoladi?", 1.1, ["Buyuk Britaniya va Fransiya", "Angliya va Fransiya"]),
    part("b", "Ushbu davrdan boshlab Yevropadagi nechta davlatning qarzi 10 mlrd. dollardan oshdi?", 1.1, "20", "number")], 12))
Q.append(op(45, "Movarounnahrni bevosita idora etish ishlari hali Movarounnahr zabt etilmasdan ilgari Chingizxon huzurida xizmat qilgan xorazmlik savdogar Mahmud Yalavochga beriladi.", [
    part("a", "U qaysi shaharni o'ziga qarorgoh qilib oladi?", 1.1, ["Xo'jand", "Xo'jandni"]),
    part("b", "Harbiy hokimiyat, aholini ro'yxatdan o'tkazish, soliq yig'ish ishlari nima deb ataluvchi mo'g'ul amaldorlari qo'lida bo'lardi?", 1.1, ["dorug'alar", "dorug'a", "doruga", "darug'alar", "darug'a"])], 12,
    flags=["45b javobi manbada berilmagan — 'dorug'alar' transkripsiyada yozildi, o'qituvchi tekshirsin"]))

SOURCE = {
    "file": "Tarix Milliy Sertifikat №6 Javobli.pdf",
    "label": "TMS XI variant",
    "authors": ["Azizjon Alijonov", "Javohir Usmonov"],
    "book_pages": "123-134",
    "obtained_from": "foydalanuvchi (mualliflar do'stlari)",
    "permission_status": "huquqshunoslar bilan maslahatlashilgan (2026-12-06, egasi so'zi)",
    "transcription": "skan sahifalardan qo'lda (vizual) transkripsiya; kalit = mualliflarniki (qizil rang)",
}
TOPICS = {
    "1": "jahon_qadimgi", "2": "jahon_qadimgi", "3": "jahon_orta", "4": "jahon_yangi", "5": "atamalar",
    "6": "atamalar", "7": "jahon_yangi", "8": "vatan_xonlik", "9": "vatan_xonlik", "10": "vatan_xonlik",
    "11": "vatan_orta", "12": "vatan_xonlik", "13": "vatan_xx", "14": "vatan_xx", "15": "vatan_xx",
    "16": "vatan_orta", "17": "vatan_xx", "18": "jahon_yangi", "19": "aralash", "20": "vatan_xonlik",
    "21": "jahon_yangi", "22": "jahon_yangi", "23": "jahon_eng_yangi", "24": "vatan_xonlik", "25": "vatan_xx",
    "26": "vatan_xx", "27": "jahon_qadimgi", "28": "jahon_orta", "29": "vatan_xonlik", "30": "vatan_xx",
    "31": "vatan_xonlik", "32": "jahon_eng_yangi", "33-35": "aralash", "36": "jahon_eng_yangi", "37": "vatan_xonlik",
    "38": "vatan_xx", "39": "jahon_yangi", "40": "vatan_orta", "41": "vatan_orta", "42": "vatan_xx",
    "43": "jahon_eng_yangi", "44": "jahon_eng_yangi", "45": "vatan_orta",
}
write("v06", SOURCE, Q, TOPICS, "points — mualliflar ko'rsatgan og'irliklar (rasmiy emas)")
