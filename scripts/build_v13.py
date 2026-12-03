#!/usr/bin/env python3
"""13-variant ("Milliy sertifikat – V") — skan PDF'dan qo'lda transkripsiya. Kalit — manbadagi qizil rang.
Ishga tushirish: python3 scripts/build_v13.py [PDF yo'li]  (PDF berilsa rasmlar qayta qirqiladi)"""
import sys
import pathlib
sys.path.insert(0, str(pathlib.Path(__file__).parent))
from exambuild import single, chron, matching, table, block, op, part, crop, write  # noqa: E402

PDF = sys.argv[1] if len(sys.argv) > 1 else None
img = lambda page, rect, name: crop(PDF, page, rect, name) if PDF else f"/exam-img/{name}"
y = lambda text, year: {"text": text, "year": year} if year is not None else text

Q = []
Q.append(single(1, 1.3, "O'rta Osiyoda Salavkiylar, Yunon-Baqtriya va Parfiya singari antik davlatlarning vujudga kelishi qaysi tarixiy jarayon ortida yuz berdi?",
    ["Ahamoniylar hukmronligining o'rnatilishi", "O'rta Osiyo hududiga makedoniyaliklarning bosqini",
     "Makedoniyalik Aleksandrning ahamoniylar sulolasiga barham berishi", "O'rta Osiyoda dastlabki yer egaligi munosabatlarining shakllanishi"], "B", page=1))
Q.append(single(2, 2.2, "O'rta asrlarda sodir bo'lgan “Qizil va oq gullar” urushining Angliya uchun muhim bo'lgan jihatini aniqlang.",
    ["urush Angliyada dehqonlarni ozodlikka chiqishida muhim rol o'ynadi", "urush yakunida Angliyada tyudorlar sulolasi hokimiyat tepasiga keldi",
     "Fransiya talandi va Angliya yetakchi davlatga aylandi", "urush yakunida Angliya Kale portiga ega bo'ldi"], "B", page=1))
Q.append(single(3, 1.3, "XII asrda Germaniyada hukmronlik qilgan sulolani aniqlang.",
    ["Gabsburglar", "Shtaufenlar", "Frankoniyaliklar", "Saksoniyaliklar"], "B", page=1))
Q.append(chron(4, 3.2, "Quyidagi tarixiy voqealar (ma'lumotlar) to'g'ri xronologik ketma-ketlikda ko'rsatilgan javobni toping.",
    [y("Misrda al-Azhar madrasasi mudarrisi Jamoliddin al-Afg'oniy rahbarligida mustamlakachilikka qarshi kurash maqsadida “Hizb ul Vatan” (“Vatan partiyasi”) tashkil etildi;", 1871),
     y("Bosniya va Gersogovinada Turkiya zulmiga qarshi isyon ko'tarildi;", 1875),
     y("Avstriya-Vengriya imperiyasi vujudga keldi;", 1867),
     y("Afg'onistonning shimolida Abdurahmon hokimiyati o'rnatildi;", 1880),
     y("Ingliz-bur urushi yakunlandi;", 1902),
     y("Braziliyada malika Izabel qullarni ozod qilish haqidagi “Oltin qonun” qabul qildi.", 1888)],
    ["3, 1, 2, 4, 5, 6", "3, 2, 1, 4, 6, 5", "3, 1, 2, 4, 6, 5", "1, 3, 2, 4, 6, 5"], "C", 1))
Q.append(matching(5, 3.2, "Quyida berilgan atamalar va ularning izohi to'g'ri moslashtirilgan javobni toping.",
    {"I": "Militarizatsiya", "II": "Konservatizm", "III": "Anneksiya", "IV": "Litsenziya"},
    {"a": "xristian dinining asosiy mazhablaridan biri", "b": "jamiyatning iqtisodiy, siyosiy va ijtimoiy hayotini harbiy maqsadlarga bo'ysundirish",
     "c": "ma'lum muddatga belgilangan faoliyat turi bilan shug'ullanish", "d": "an'anaviy qadriyatlar, urf-odatlar, ijtimoiy va diniy tartiblar tarafdori bo'lgan siyosiy oqim",
     "e": "mavjud tuzumni keskin o'zgartirmaslik, uni konstitutsiya doirasida rivojlantirish tarafdorlari", "f": "bir davlat hududining yoki bir qismining boshqa davlatga zo'rlik bilan qo'shib olinishi"},
    ["I-b, II-e, III-f, IV-c", "I-b, II-f, III-b, IV-c", "I-b, II-d, III-f, IV-c", "I-a, II-e, III-b, IV-c"], "C", 1))
Q.append(matching(6, 3.2, "Quyida berilgan atamalar va ularning izohi to'g'ri moslashtirilgan javobni toping.",
    {"I": "Yurisdiksiya", "II": "Referendum", "III": "Konvertatsiya", "IV": "Maxsus iqtisodiy zona"},
    {"a": "ilmiy yoki falsafiy ta'limot, nazariya; asosiy nazariy yoki siyosiy", "b": "bu zonalarda bozor iqtisodiyotining ochiq tizimi tashkil etiladi",
     "c": "huquqiy masalalarni hal qilish, sudlov ishlarini olib borish huquqi", "d": "davlat ahamiyatiga ega bo'lgan muhim masalalar bo'yicha o'tkaziladigan umumxalq so'rovi",
     "e": "bu zonalar alohida maqomga ega bo'ladi. Maxsus imtiyoz va chegirmalar asosida savdo, boj imkoniyatlari beriladi",
     "f": "Milliy valutaning amaldagi kurs bo'yicha boshqa xorijiy valutalarga erkin va cheklanmagan miqdorda almashtirilishi"},
    ["I-c, II-d, III-f, IV-e", "I-c, II-d, III-f, IV-b", "I-c, II-d, III-a, IV-e", "I-c, II-d, III-a, IV-b"], "A", 2))
Q.append(single(7, 2.2, "Tarixiy shaxsni aniqlang.\nXX asrning birinchi choragida Buxoro amirligida sovet hokimiyatiga qarshi harakat rahbarlaridan biri edi. Uning boshchiligida poytaxt Buxoro tumanlarida lashkar to'plandi va qizil armiyaga qarshi jangovar harakatlar olib borildi. Uning qo'l ostida Buxoroning g'arbiy qismida 20 nafar qo'rboshi birlashgan. 1924-yilning oxirida Qizilqumda qizil askarlarga qarshi bo'lgan janglarning birida halok bo'lgan.",
    ["Ibrohimbek", "Islom Polvon", "Mulla Abduqahhor", "Davlatmandbek"], "C", page=3))
Q.append(single(8, 2.2, "Tarixiy shaxsni aniqlang.\nIkkinchi jahon urushi qahramoni, urush yillari AQSHning Yevropadagi qo'shinlari qo'mondoni bo'lgan. Keyinroq AQSH prezidenti etib saylangan. Siyosatda u realist bo'lgan. Iqtisodiyot va ijtimoiy sohada davlatning rolini oshirish lozimligini juda tez anglab yetgan. Shu sababli uning ma'muriyati ichki siyosatda, ayniqsa, ijtimoiy sohada o'zidan oldingi demokratlarning siyosatini biroz o'zgarishlar bilan davom ettiradi.",
    ["Jon Kennedi", "Lindon Jonson", "Garri Trumen", "Duayt Eyzenhauer"], "D", page=3))
Q.append(single(9, 2.2, "Tarixiy davlatni aniqlang.\nMamlakatda huquqiy davlat, fuqarolik jamiyati tarkib topa boshladi. Burjua inqilobi va uning g'oyalari boshqa Yevropa mamlakatlari rivojiga katta ta'sir ko'rsatdi. Inqilob e'lon qilgan siyosiy tamoyillar va o'rnatgan iqtisodiy tartib yangi industrial sivilizatsiyaga asos soldi.",
    ["Buyuk Britaniya", "Fransiya", "Germaniya", "AQSH"], "A", page=3,
    flags=["Kalit A (Buyuk Britaniya) — ta'rif (burjua inqilobi g'oyalari Yevropaga ta'siri) Fransiyaga ham mos; tekshirilsin"]))
Q.append(single(10, 2.2, "Quyida berilgan ma'lumotlar qaysi tarixiy davlat haqida ekanligini aniqlang.\nUshbu davlat X asrda Sharqiy Turkiston, Yettisuv va Tyanshanning janubiy yonbag'rida tashkil topgan. Turkiy sulolalar boshqargan. Davlatning barpo etilishida qarluq, chigil va yag'mo qabilalari yetakchi rol o'ynagan.",
    ["Somoniylar davlati", "Qoraxoniylar davlati", "Turk xoqonligi", "Kidariylar davlati"], "B", page=3))
Q.append(single(11, 3.2, "Ma'lumki, Buxoroda amir Muhammad Rahim o'z hokimiyatini mustahkamlash va ichki boshboshdoqlikka barham berish siyosatini olib boradi. Quyida keltirilganlardan shu siyosat davomida to'rt yil davomida bo'ysundirilgan hududlarni aniqlang.\n1) Miyonqol; 2) Nurota; 3) Qo'bodiyon; 4) Boysun; 5) O'ratepa; 6) Shahrisabz; 7) Urgut; 8) Badaxshon.",
    ["1, 2, 3, 4, 5, 6", "1, 2, 3, 4, 6, 8", "1, 2, 3, 4, 6, 7", "1, 2, 3, 4, 5, 8"], "C", page=3))
Q.append(single(12, 1.3, "Quyida berilgan ma'lumotlardan qaysi biri XIX asr O'rta Osiyo davlatlari tarixi uchun xos?",
    ["Xorazmning Eron shohi Nodirshoh tomonidan bosib olinishi", "Xiva xonligining chor Rossiyasi tomonidan protektoratga aylantirilishi",
     "Muhammad Rahimbiy tomonidan Buxoro amirligining tashkil etilishi", "Markazi Qo'qonda bo'lgan Turkiston muxtoriyatining tashkil etilishi"], "B", page=3))
Q.append(single(13, 3.2, "1924-yil 15-iyulda RKP(b) MK O'rta Osiyo byurosi yangi tashkil etiladigan milliy respublikalar va oblastlarning muvaqqat byurosini tashkil etdi. O'zbeklar byurosi tarkibiga kiritilgan shaxslarni aniqlang.\n1) Fayzulla Xo'jayev; 2) Rustam Islomov; 3) Akmal Ikromov; 4) Qori Yo'ldosh Po'latov; 5) Vladimir Ivanov; 6) Sultonbek Xo'janov; 7) N. Krijanovskiy; 8) Muxtorjon Saidjonov.",
    ["1, 2, 3, 4, 8", "1, 2, 3, 6, 8", "2, 3, 4, 7, 8", "2, 3, 4, 5, 8"], "A", page=3))
Q.append(single(14, 1.3, "Quyidagilardan O'zbekiston Respublikasi Oliy Kengashi tomonidan 1992-yil 14-yanvarda qabul qilingan hujjatni aniqlang.",
    ["“O'zbekiston Respublikasi hududida joylashgan SSSR Ichki ishlar vazirligining harbiy qismlari va o'quv muassasalarini O'zbekiston Respublikasi tasarrufiga olish to'g'risida”gi qaror",
     "“O'zbekiston Respublikasi hududida joylashgan harbiy qismlar va harbiy o'quv muassasalari to'g'risida”gi qaror",
     "14-yanvar Vatanimizda “Vatan himoyachilari kuni” deb e'lon qilingan qaror",
     "O'zbekiston Respublikasining “Milliy xavfsizlik konsepsiyasi”"], "B", page=3))
Q.append(single(15, 2.2, "Mustaqillik yillarida ishlab chiqilgan mamlakatda fuqarolik jamiyatini shakllantirish va demokratik islohotlarni yanada chuqurlashtirish konsepsiyasida qanday muhim vazifalar belgilangan edi?\n1) davlat hokimiyati va boshqaruvini demokratlashtirish; 2) sud-huquq tizimi, axborot sohasini isloh qilish; 3) axborot va so'z erkinligini, saylov huquqi erkinligini ta'minlash; 4) fuqarolik jamiyati institutlarini shakllantirish va rivojlantirish; 5) bozor iqtisodiyotini liberallashtirishni yanada chuqurlashtirish; 6) saylov qonunchiligini rivojlantirish.",
    ["1, 5, 6", "1, 2, 3, 4, 6", "1, 2, 3, 4", "1, 2, 3, 4, 5, 6"], "D", page=4))
Q.append(chron(16, 2.2, "Quyidagi tarixiy voqealar (ma'lumotlar) to'g'ri xronologik ketma-ketlikda ko'rsatilgan javobni toping.",
    [y("Ahmad Donish Amir Muzaffar taklifi bilan “Manozir ul-kavokib” asarini yozdi;", None),
     y("o'zbeklar va tojiklar yashaydigan Amudaryoning janubiy sohilidagi hududlar Afg'oniston viloyatiga aylantirildi;", None),
     y("Qo'qon xonligi saroy tarixchisi Muhammad Yunus tomonidan «Xudoyqul anvar» asari yozilgan.", None)],
    ["1, 3, 2", "1, 2, 3", "2, 3, 1", "2, 1, 3"], "C", 4,
    flags=["Manbada yillar ko'rsatilmagan; kalit 2,3,1 — tekshirilsin"]))
Q.append(single(17, 2.2, "Xaritada yulduzcha ostida berilgan davlat (hudud) tarixiga oid ma'lumotlarni toping.\n1) 1806-yilda mustaqil deb e'lon qilindi; 2) 1524-yilda “Buyuk dehqonlar urushi” boshlandi; 3) 1871-yilda birinchi marta imperiya deb e'lon qilindi; 4) 1881-yilda Shimoliy Afrikada joylashgan Tunisni bosib oldi; 5) XIX asr oxirida “Uchlar ittifoqi” tarkibida bo'lgan; 6) 1918-yilga kelib mamlakatda respublika tuzumi e'lon qilindi.",
    ["2, 5, 6", "1, 4, 5", "2, 3, 5", "1, 3, 5"], "A",
    kind="image", page=4, image=img(4, (0.058, 0.333, 0.413, 0.553), "v13_q17_map.png"),
    flags=["Germaniya (yulduzcha): kalit 2,5,6 — 3-band (1871 imperiya) ham Germaniyaga oid; kalit tekshirilsin"]))
Q.append(table(18, 3.2, "Tarixiy voqea va uning natijasi o'zaro mos berilgan qatorlarni aniqlang.",
    {"headers": ["№", "Voqea", "Natija"],
     "rows": [["1", "“Istanbul” konvensiyasi", "Qizil dengizda barcha davlatlarning erkin harakatlanishiga kelishildi"],
              ["2", "“Yetti yillik urush”", "Hindiston va Shimoliy Amerikadagi fransuz mustamlakalari Angliyaga o'tdi"],
              ["3", "Xitoyda Yuan Shikayning prezident sifatida cheklanmagan hokimiyatga ega bo'lishi", "Respublika boshqaruvi shaklining joriy etildi"],
              ["4", "AQSH da fuqarolar urushi", "Dehqon endi pomeshikning ruxsatisiz oila qurish, mustaqil sur'atda shartnoma tuzish huquqiga ega bo'ldi"],
              ["5", "Muhammad Rahim hokimiyatga keldi", "Buxoroda mang'itlar sulolasi hukmronligi boshlandi"],
              ["6", "Ikkinchi afyun urushi", "Buyuk Britaniya Gongkong orolini bosib oldi"],
              ["7", "Rus-yapon urushi (1904-1905)", "Rossiya Koreyani Yaponiya ta'sir doirasi deb tan oldi"]]},
    [], ["2, 4, 7", "2, 5, 7", "1, 3, 4", "3, 5, 7"], "B", 4, kind="table_select"))
Q.append(table(19, 3.2, "Jadvalda harflar bilan belgilangan kataklarga quyida berilgan ma'lumotlardan moslarini qo'yib to'g'ri javobni toping.",
    {"headers": ["Shaxsning otasi", "Shaxs", "Shaxsning vorisi"],
     "rows": [["a", "Umarshayx Mirzo", "b"], ["Jonibek Sulton", "c", "d"], ["e", "f", "Shayboniyxon"]]},
    ["Xo'ja Mahmud Sulton", "Shohbudog' Sulton", "Iskandarxon", "Abdullaxon II", "Sulton Abu Said", "Jahongir Mirzo", "Sulton Ahmad", "Abulxayrxon"],
    ["a – 5, b – 6, c – 3, d – 4, e – 8, f – 2", "a – 5, b – 6, c – 3, d – 4, e – 8, f – 1",
     "a – 7, b – 6, c – 3, d – 4, e – 8, f – 2", "a – 5, b – 6, c – 4, d – 3, e – 8, f – 2"], "A", 5))
Q.append(single(20, 3.2, "Quyidagi ma'lumotlarni tahlil qilib, Eyler-Venn diagrammasiga mos keladigan javobni aniqlang.\nXVIII asr boshlari – XIX asr ikkinchi yarmi. I — Eron; II — Afg'oniston; III — ikkalasiga ham tegishli.\na) Rossiya bilan 1826–1828-yillari bo'lgan urushlarda mag'lubiyatga uchradi va Kavkazga bo'lgan da'vosidan voz kechdi; b) 1747-yilda davlat tashkil topgan; c) 1857-yilda Buyuk Britaniya bilan harbiy shartnoma tuzildi; d) 1857-yili Buyuk Britaniya bilan Parij Tinchlik shartnomasi imzolandi; e) 1722-yilda urush harakatlari amalga oshirilgan; f) Rossiya bilan 1853-1856-yillarda urush olib borgan.",
    ["I – a,d; II – b,c; III – e", "I – a,c; II – b,c; III – e", "I – a,d; II – b,f; III – e", "I – a,f; II – b,c; III – e"], "A",
    kind="venn", page=5, image=img(5, (0.058, 0.36, 0.39, 0.468), "v13_q20_venn.png")))
Q.append(single(21, 1.3, "Quyidagilardan V asrda bo'lgan voqeani aniqlang.",
    ["Xunnlarning Sharqdan ko'chishlari va hujumlari ko'plab varvar qabilalarini o'z yerlaridan ko'chishga majbur qilgan",
     "Germanlarda mulkiy tengsizlik kuchayib, jamoalar boylar va kambag'allarga ajrala boshladi va zodogonlar, erkin kishilar va yarim ozod kishilar toifalari shakllandi",
     "Rim legionlari Britaniyani tashlab Italiyaga qaytdi", "Yevropada ikki dalali almashlab ekishga o'tildi"], "C", page=5,
    flags=["A varianti (xunnlar hujumi) IV–V asrlarga oid — kalit tekshirilsin"]))
Q.append(single(22, 2.2, "XVI asr oxiri – XVII asr boshlarida Fransiya jadal iqtisodiy o'sish davrini boshdan kechiradi. Quyidagi qaysi omillar bunga sabab bo'lgan?\n1) qirolning soliqlarni kamaytirishi; 2) manufakturalar uchun qulay moliyaviy sharoit yaratilishi; 3) iqtisodiy sohada “amerikacha” yo'lning tanlanganligi; 4) ishlab chiqarishni rag'batlantiruvchi boj soliqlarini joriy qilinishi; 5) mustamlakalardan kelgan katta daromad; 6) texnik yangiliklarni qo'llab-quvvatlashi orqali erishildi;",
    ["1, 2, 3, 6", "1, 2, 4, 6", "1, 2, 5, 6", "1, 3, 4, 6"], "B", page=5))
Q.append(single(23, 2.2, "Quyida berilgan davlatlardan qaysilari 2008-yilda G-20 («Katta yigirmalik») obro'li klubiga a'zo bo'lgan?\n1) Braziliya; 2) Meksika; 3) Chili; 4) Argentina; 5) Boliviya.",
    ["1, 2, 4", "1, 3, 5", "2, 4, 5", "1, 2, 5"], "A", page=5))
Q.append(single(24, 1.3, "Buxoro xonligida hukmdor uchun yig'iladigan maxsus soliq qanday atalgan?",
    ["ixrojot", "madadi lashkar", "zobitona", "zakot"], "C", page=5))
Q.append(single(25, 1.3, "Xiva xonligida mavjud bo'lgan afanak puli qanday yig'im bo'lgan?",
    ["xirmonlarni xatga olgani uchun amaldorga qo'shimcha maosh uchun yig'iladigan mablag'", "bog'lar va polizlardan olingan daromadlar uchun alohida yig'iladigan mablag'",
     "xon farmonlarini e'lon qiluvchi jarchi foydasiga yig'iladigan mablag'", "soliq haqidagi xabarni yetkazganlik uchun yig'iladigan mablag'"], "C", page=5))
Q.append(single(26, 2.2, "Ikkinchi jahon urushi yillarida butun O'zbekiston mehnatkashlarining kuchlari bilan barpo etilgan suv omborlarini aniqlang.\n1) Shimoliy Farg'ona; 2) Kosonsoy; 3) So'x-Shohimardon; 4) Uchqo'rg'on; 5) Rudasoy; 6) Xonbandi; 7) Yuqori Chirchiq.",
    ["2, 7", "2, 5", "6, 7", "2, 6"], "B", page=6,
    flags=["Kalit 2,5 (Kosonsoy, Rudasoy) — urush yillari suv omborlari ro'yxati tekshirilsin (Kattaqo'rg'on, Xonbandi va h.k.)"]))
Q.append(single(27, 2.2, "O'zaro muvofiqlik saqlangan javobni toping.\nI. Yassaviya tariqati; II. Naqshbandiya tariqati; III. Kubroviya tariqati.\na) XI asr; b) XII asr; c) XIII asr; d) XIV asr.\n1) mashaqqatli mehnat va aziyat shariat yo'lida bo'lmog'i hamda tarkidunyochilik targ'ib etilsada, inson zoti sharif darajasida ulug'lanadi; 2) xalqqa va Vatanga bo'lgan muhabbat nihoyatda kuchli bo'lib, har qanday og'ir damlarda ham omma bilan birga bo'lish, Vatanni mudofaa qilish va uning mustaqilligi uchun kurashga da'vat etiladi; 3) insonlarni halol va pok bo'lishga, o'z mehnati bilan kun kechirishga, muhtojlarga xayr-ehson berishga, sofdil va kamtar bo'lishga chaqiradi.",
    ["I – a,1; II – d,3; III – b,2", "I – b,1; II – d,3; III – b,2", "I – b,1; II – d,3; III – c,2", "I – a,1; II – c,3; III – b,2"], "B", page=6))
Q.append(single(28, 1.3, "Qaysi davrda ilk bor milliy koreys universitetiga asos solinib, unda mumtoz xitoy adabiyoti o'rgatiladi?",
    ["XIV asr", "XV asr", "XVIII asr", "XIX asr"], "B", page=6))
Q.append(single(29, 1.3, "“Uchinchi Respublika”ning illatlari, hukmron doiralarning ma'naviy buzilishi, siyosat arboblarining sotqinligi, monarxlarning fitnalari keskin, oshkora kulgi ostiga olingan asar va uning muallifini aniqlang.",
    ["“Silvester Bonnarning jinoyati”, Emil Zolya", "“Silvester Bonnarning jinoyati”, A. Frans", "“Rugon-Makkarlar”, Emil Zolya", "“Rugon-Makkarlar”, A. Frans"], "B", page=6))
Q.append(matching(30, 2.2, "Mualliflar va ularning asarlari to'g'ri moslashtirilgan javobni toping.",
    {"I": "Naoe Kinosito", "II": "Bernard Shou", "III": "A. P. Chexov"},
    {"a": "“Olovli ustun” romani", "b": "“Olchazor bog'” pyesasi", "c": "“Kurosivo” romani", "d": "“Azizim” romani",
     "e": "“Zardusht tavallosi” romani", "f": "“Qurol va inson” romani"},
    ["I – c, II – f, III – b", "I – a, II – f, III – b", "I – a, II – e, III – b", "I – c, II – e, III – b"], "B", 7))
Q.append(matching(31, 2.2, "Chizmada nomi keltirilgan shaxslar va ularga tegishli ma'lumotlar to'g'ri moslashtirilgan javobni toping.",
    {"I": "R. Kirxgof", "II": "Charlz Bebbij", "III": "G. Daymler"},
    {"a": "Samalyotlarni avtomatik boshqarishni kashf qildi", "b": "Metallurgiyada avtomatlashtirishni kashf qildi", "c": "Elektrolit yo'li bilan aluminiy ajratib olishni kashf qildi",
     "d": "Plasmassa olish yo'lini aniqladi", "e": "Raqamli hisoblash mashinalarini kashf qildi", "f": "Benzin bilan ishlaydigan yengil dvigatellarni yaratdi"},
    ["I – c, II – e, III – f", "I – b, II – e, III – f", "I – b, II – e, III – d", "I – b, II – d, III – f"], "B", 7))
Q.append(single(32, 1.3, "Internetning o'tmishdoshi – ARPANET yaratilgan yilni aniqlang.",
    ["1962-yil", "1960-yil", "1969-yil", "1957-yil"], "C", page=8))
Q.append(block("33-35-test topshiriqlariga mos keluvchi javoblarni (A-F) javob variantlaridan tanlang.",
    {"A": ("Germaniyada sotsialistlarga qarshi favqulodda qonun qabul qilindi", 1878), "B": ("“Berlin traktati” qabul qilindi", 1878),
     "C": ("Fransiya tomonidan Laos bosib olindi", 1893), "D": ("“Halol qo'llar” operatsiyasi o'tkazildi", 1992),
     "E": ("Yaponiya va Xitoy o'rtasida Simoneseki sulhi imzolandi", 1895), "F": ("Mobutuning diktatorlik rejimi ag'darildi", 1997)},
    [(33, 2.2, "Berilgan voqealardan qaysi biri keyinroq sodir bo'lgan?", "F"),
     (34, 2.2, "Qaysi voqea natijasida Buyuk Britaniyaga Kipr oroli in'om etildi?", "B"),
     (35, 2.2, "Afrika mamlakatlaridan biri tarixiga oid javobni aniqlang.", "F")], 8,
    flags=["33 va 35 ikkalasi F — manbada shunday"]))
Q.append(op(36, "Saljuqiylar davlati 1038 – 1308-yillarda mavjud bo'lgan.", [
    part("a", "Ushbu davlat asoschisini yozing.", 1.1, ["Sulton To'g'rulbek", "To'g'rulbek"]),
    part("b", "Ushbu davlatda yer egaligiga asoslangan jamiyat uzil-kesil shakllangan davrni aniqlang va yozing.", 1.1, ["XII-XIII asrlar", "XII-XIII"])], 8))
Q.append(op(37, "XIX asr oxirida Markaziy Amerikaning bir qancha davlatlari yagona davlat – Buyuk Markaziy Amerika Respublikasiga birlashdilar.", [
    part("a", "Ushbu ittifoqqa kirgan davlatlarni aniqlang va yozing.", 1.5, ["Gonduras, Salvador, Nikaragua", "Gonduras, Salvador va Nikaragua"]),
    part("b", "Ushbu davlatlar ittifoqining tuzilishi qaysi davlatni tashvishga solganligini aniqlang va yozing.", 1.7, "AQSH")], 8))
Q.append(op(38, "1980-yillar – 1990-yillarning boshlari neokonservatizm g'oyasining tantanasi davri bo'ldi.", [
    part("a", "1994-yilgi oraliq saylovlarda qaysi partiya qaqshatqich mag'lubiyatga uchraganligini aniqlang va yozing.", 1.5, ["Demokratlar partiyasi", "Demokratik partiya", "Demokratlar"]),
    part("b", "Bu davrda qaysi prezident ma'muriyati ijtimoiy sohani o'z siyosatining ustuvor yo'nalishi deb e'lon qildi?", 1.7, ["B. Klinton", "Bill Klinton", "Klinton"])], 9))
Q.append(op(39, "Germaniyada «Merkel davri» mamlakat tarixidagi muhim davr bo'lib, unda Germaniya Yevropa Ittifoqining yetakchi davlatiga aylandi.", [
    part("a", "Merkel qaysi partiya yetakchisi edi?", 1.5, ["XDI xristian demokratik ittifoq", "Xristian demokratik ittifoq", "XDI"]),
    part("b", "2017-yil sentabrda bo'lib o'tgan parlament saylovlarida A. Merkel boshchiligidagi koalitsiya qancha foiz ovoz olganligini aniqlang va yozing.", 1.7, "33", "number")], 9))
Q.append(op(40, "IX asrning birinchi choragida Xurosonda Tohiriylar davlatiga asos solindi.", [
    part("a", "Ushbu davlatning tugatilishi qaysi sulola nomi bilan bog'liqligini aniqlang va yozing.", 1.1, "Safforiylar"),
    part("b", "Ushbu davlatning poytaxti bo'lgan shaharlarni aniqlang va yozing.", 1.1, ["Marv va Nishopur", "Marv, Nishopur"])], 9))
Q.append(op(41, "Ilk o'rta asrlarda Sug'd va Farg'onada oliy hukmdor – «ixshid», Toxaristonda – «malikshoh», Xorazmda – «xorazmshoh», Keshda – «...(a)», Buxoroda – «xudot», Ustrushonada – «....(b)», Chochda – «tudun» deb atalgan.\nNuqtalar o'rniga mos keluvchi javoblarni yozing.", [
    part("a", "(a) o'rniga mos unvonni yozing.", 1.1, "Ixrid"),
    part("b", "(b) o'rniga mos unvonni yozing.", 1.1, "Afshin")], 10))
Q.append(op(42, "Bobur Mirzo 1500-yilning kuzida Samarqandga yurish boshladi va taxtni ikkinchi marta egalladi.", [
    part("a", "Bu vaqtda Shayboniyxon qayerda edi?", 1.1, ["Konigil", "Konigilda"]),
    part("b", "Bobur Mirzoni taxtni egallashga undagan shaxslarga kim rahbarlik qilganligini aniqlang va yozing.", 1.1, ["Shayxulislom Abulmakorim", "Abulmakorim"])], 10))
Q.append(op(43, "1865-yilda Toshkent oqsoqollardan 9 nafari M. Chernyayev bilan shaharni «ixtiyoriy ravishda topshirish» to'g'risidagi sulhni imzolashga majbur bo'lishdi.", [
    part("a", "Ushbu davrda Qo'qon xonligida hukmronlik qilgan xon nomini yozing.", 1.1, ["Xudoyorxon", "Xudoyor"]),
    part("b", "Ushbu shartnomani imzolashdan bosh tortgan shaxslarni aniqlang va yozing.", 1.1, ["Solihbek dodxoh, Abulqosim eshon, Hakimxo'ja", "Solihbek dodxoh, Abulqosim eshon va Hakimxo'ja"])], 10))
Q.append(op(44, "Ushbu matnni o'qing va shu asosda berilgan topshiriqlarni bajaring.\nSovet hukumati bu jarayonni o'tkazishdan quyidagi maqsadlarni ko'zlagan edi: birinchidan, o'zbek xalqining tarixan tarkib topgan milliy axloqiy sharqona an'ana va qadriyatlarini yo'qotish va ma'naviyatimizga zarba berish; ikkinchidan, «xotinqizlarni ozod qilish» bahonasida sanoat korxonalari, kolxoz va sovxozlarda arzongarovda ishlaydigan qo'shimcha ishchi kuchlari sifatida ulardan foydalanish edi.", [
    part("a", "Harakatning sovet davridagi rasmiy nomini yozing.", 1.1, ["Hujum harakati", "Hujum"]),
    part("b", "Ushbu harakat eng faol o'tkazilgan yillarni aniqlang va yozing.", 1.1, "1927-1928", "number")], 10))
Q.append(op(45, "XIV asrning birinchi yarmida Chig'atoy ulusida mo'g'ullarning o'troqlikka o'tish jarayoni kuchayib, ularning ijtimoiy hayotida jiddiy o'zgarishlar sodir bo'la boshlaydi.", [
    part("a", "Ushbu davrda ma'muriy va pul islohoti o'tkazgan hukmdorni aniqlang va yozing.", 1.1, ["Kebekxon", "Kebek"]),
    part("b", "Ushbu hukmdor tomonidan joriy qilingan tangalar qaysi shaharlarda zarb qilinganligini aniqlang va yozing. (1 ta shahar nomini yozing)", 1.1, ["Buxoro", "Samarqand", "Buxoro va Samarqand"])], 11))

SOURCE = {
    "file": "Tarix Milliy Sertifikat №13 Javobli.pdf",
    "label": "Milliy sertifikat – V",
    "authors": [],
    "book_pages": "43-53",
    "obtained_from": "foydalanuvchi",
    "permission_status": "muallif ko'rsatilmagan — aniqlanishi va yozma ruxsat olinishi kerak",
    "transcription": "skan sahifalardan qo'lda (vizual) transkripsiya; kalit = manbadagi qizil rang",
}
TOPICS = {
    "1": "vatan_orta", "2": "jahon_orta", "3": "jahon_orta", "4": "jahon_yangi", "5": "atamalar",
    "6": "atamalar", "7": "vatan_xx", "8": "jahon_eng_yangi", "9": "jahon_yangi", "10": "vatan_orta",
    "11": "vatan_xonlik", "12": "vatan_xonlik", "13": "vatan_xx", "14": "vatan_xx", "15": "vatan_xx",
    "16": "vatan_xonlik", "17": "jahon_yangi", "18": "aralash", "19": "vatan_orta", "20": "jahon_yangi",
    "21": "jahon_orta", "22": "jahon_yangi", "23": "jahon_eng_yangi", "24": "vatan_xonlik", "25": "vatan_xonlik",
    "26": "vatan_xx", "27": "vatan_orta", "28": "jahon_orta", "29": "jahon_yangi", "30": "jahon_eng_yangi",
    "31": "jahon_yangi", "32": "jahon_eng_yangi", "33-35": "aralash", "36": "jahon_orta", "37": "jahon_yangi",
    "38": "jahon_eng_yangi", "39": "jahon_eng_yangi", "40": "vatan_orta", "41": "vatan_orta", "42": "vatan_orta",
    "43": "vatan_xonlik", "44": "vatan_xx", "45": "vatan_orta",
}
write("v13", SOURCE, Q, TOPICS, "points — manbada ko'rsatilgan og'irliklar (rasmiy emas)")
