#!/usr/bin/env python3
"""11-variant (TMS X) — skan PDF'dan qo'lda transkripsiya. Kalit — mualliflarniki (qizil rang).
Ishga tushirish: python3 scripts/build_v11.py [PDF yo'li]  (PDF berilsa rasmlar qayta qirqiladi)"""
import sys
import pathlib
sys.path.insert(0, str(pathlib.Path(__file__).parent))
from exambuild import single, chron, matching, table, block, op, part, crop, write  # noqa: E402

PDF = sys.argv[1] if len(sys.argv) > 1 else None
img = lambda page, rect, name: crop(PDF, page, rect, name) if PDF else f"/exam-img/{name}"
y = lambda text, year: {"text": text, "year": year}

Q = []
Q.append(single(1, 1.3, "Yunonistonda shaharlar soni ham ortib borishi qaysi tarixiy jarayon ortidan yuz bergan?",
    ["Zafarli yurishlar natijasida", "Polislar bir-biri bilan tez-tez urushib turishi oqibatida",
     "Dehqonchilik va hunarmandchilik rivoj topishi natijasida", "Makedoniya bilan ittifoqqa kirishgach"], "C", page=1))
Q.append(single(2, 2.2, "1877-yilda Amudaryo xazinasidan topilgan oltin va kumush buyumlarning O'rta Osiyo tarixi uchun muhim ahamiyatga ega bo'lgan jihatini aniqlang.",
    ["Tangalardagi yozuvlar hilma-hilligi", "Zargarlik yuksak darajada rivojiga yorqin misolligi",
     "Savdo-sotiq rivojlanganligi", "Ahamoniy hukmdorlar tasviri mavjud ekanligi"], "B", page=1))
Q.append(single(3, 1.3, "Xitoyda qaysi sulola davrida Hindistonga 7 marta yurishlar tashkil qilinadi?",
    ["Min sulolasi", "Sin sulolasi", "Tan sulolasi", "Yuan sulolasi"], "A", page=1))
Q.append(chron(4, 3.2, "Quyidagi tarixiy voqealar (ma'lumotlar) to'g'ri xronologik ketma-ketlikda ko'rsatilgan javobni toping.",
    [y("Saxalin orolining janubiy qismi Yaponiyaga berildi;", 1905),
     y("Fransiya Marokash ustidan o'z protektoratini o'rnatdi;", 1912),
     y("Ispaniyada inqilob yuz berdi;", 1868),
     y("Eron tarixida birinchi parlament - Majlis tuzildi;", 1906),
     y("Efiopiya-Sudan urushi boshlandi;", 1885),
     y("Buyuk Britaniya Fransiyaning Marokashdagi manfaatlarini tan oldi", 1904)],
    ["3, 5, 6, 1, 4, 2", "5, 3, 6, 1, 4, 2", "3, 5, 1, 6, 4, 2", "3, 4, 6, 1, 5, 2"], "A", 1))
Q.append(matching(5, 3.2, "Quyidagi atamalar va ularning izohi to'g'ri moslashtirilgan javobni toping.",
    {"I": "Avtarkiya", "II": "Desentralizatsiyalash", "III": "Direktiva", "IV": "Demokratizatsiyalash"},
    {"a": "Demokratik tamoyillarni siyosiy tizimga, madaniyatga, turmush tarziga va boshqalarga joriy etish.",
     "b": "Zamonaviy talablar va me'yorlarga muvofiq o'zgartirish.",
     "c": "Hukumatning muhim voqea munosabati bilan xalqqa qilgan yozma murojaati, qonun kuchiga teng hujjat",
     "d": "Yuqori rahbar organlar tomonidan berilgan va bajarilishi majburiy sanalgan rasmiy yo'l-yo'riq, dastur, ko'rsatma.",
     "e": "Mamlakatning o'z-o'zini ta'minlash qoidasiga asoslangan, boshqa mamlakatlar bilan iqtisodiy aloqalardan uzilib qolgan biqiq xo'jalik",
     "f": "Markazlashgan tizimdan markazlashmagan tizimga o'tish yoki o'tkazish"},
    ["I-d, II-f, III-e, IV-a", "I-e, II-f, III-d, IV-a", "I-e, II-d, III-f, IV-a", "I-e, II-f, III-d, IV-b"], "B", 2))
Q.append(matching(6, 3.2, "Quyida berilgan atamalar va ularning izohi to'g'ri moslashtirilgan javobni toping.",
    {"I": "Intervensiya", "II": "Okkupatsiya", "III": "Sanksiya", "IV": "Anneksiya"},
    {"a": "Xalqaro majburiyatlarga yoki huquq me'yorlariga rioya qilmagan, ularni buzgan davlatlarga nisbatan qarshi qo'llanadigan jazo yoxud ta'sir chorasi",
     "b": "(lotincha - ta'limot) - siyosiy rahbarlik tamoyili",
     "c": "Boshqa bir davlat hududini butunlay yoki qisman egallab olish yoki o'z davlatiga qo'shib olish siyosati",
     "d": "Davlatni boshqarish shakli bo'lib, unda butun hokimiyat harbiylarga tegishli bo'ladi. Odatda harbiy to'ntarish orqali o'rnatiladi",
     "e": "o'zga davlat hududini bosib olish, o'z hukmronligini o'rnatish maqsadida shu davlat ichki ishlariga zo'rlik bilan aralashish",
     "f": "urush olib borayotgan tomon qurolli kuchlarining boshqa davlat yerlarini bosib olib, vaqtincha egallab turishi"},
    ["I-e, II-c, III-a, IV-f", "I-c, II-d, III-a, IV-b", "I-e, II-f, III-c, IV-a", "I-e, II-f, III-a, IV-c"], "D", 2))
Q.append(single(7, 2.2, "Tarixiy shaxsni aniqlang.\nBu shaxs boshchiligidagi harbiy qo'shin 1865-yil aprel oyi oxirida Chirchiq daryosining chap sohilida joylashgan Niyozbek qal'asiga kelib, uni jangsiz topshirishni taklif qiladi, lekin qal'a himoyachilari rad javobini berib, mudofaaga o'tadi. Qal'a to'plardan o'qqa tutilib, devorlari buzib tashlandi.",
    ["Veryovkin", "Krijanovskiy", "Skobelov", "M. Chernyayev"], "D", page=3))
Q.append(single(8, 2.2, "Tarixiy shaxsni aniqlang.\nUshbu shaxs al-Azhar madrasasida mudarris bo'lgan. 1871-yilda “Xizb ul-Vatan” (“Vatan partiyasi”) partiyasini tuzdi. Bu partiya chet elliklarga qarshi “Misr misrliklarniki” shiori ostida kurashdi. “Vatan”chilar hukmdor (Hadiv)ning huquqini cheklovchi konstitutsiya uchun kurashdilar.",
    ["Ahmad Orabibey", "Samore Ture", "Jamoliddin al-Afg'oniy", "Muhammad Tarziy"], "C", page=3))
Q.append(single(9, 2.2, "Tarixiy davlatni aniqlang.\nUshbu davlat 1999-yili ASEANning teng huquqli a'zosi bo'ldi. XXI asr boshlarida og'ir iqtisodiy holatda bo'lib, xalqaro yordam hisobiga kun kechirardi. Mamlakatda «tirik tovar» savdosi keng avj olgan bo'lib, ota-onalar bolalarini arzimagan pulga sotardi.",
    ["Vyetnam", "Kambodja", "Tailand", "Laos"], "B", page=3))
Q.append(single(10, 2.2, "1847-yili bu davlatning tuzilganligi e'lon qilindi. Bu davlatda G'arbiy Yevropa va Shimoliy Amerikadagi ilg'or tartib-qoidalar joriy etildi. U Buyuk Britaniya va Fransiya o'rtasidagi raqobatdan ustalik bilan foydalanib, o'z mustaqilligini saqlab qola oldi.",
    ["Liberiya", "Janubiy Afrika Respublikasi", "Efiopiya", "Afg'oniston"], "A", page=3))
Q.append(single(11, 3.2, "Ma'lumki, Muhammad Rahim vafotidan so'ng Buxoro taxtini Doniyolbiy otaliq egalladi. Xalqdan olinadigan soliqlarni ko'paytirdi. Bundan norozi xalq qo'zg'olon ko'tarar, Doniyolbiy esa ularni bostirishga ulgurmasdi. Uning davrida ba'zi viloyatlarning mustaqillikka intilishlari kuchaydi. Quyida keltirilganlardan ushbu hududlar to'g'ri ko'rsatilgan javobni aniqlang.\n1) Balx; 2) Ko'lob; 3) Qo'qon; 4) O'ratepa; 5) Badaxshon; 6) Marv; 7) Hisor;",
    ["1, 4, 5, 7", "1, 3, 4, 6", "1, 2, 4, 7", "2, 3, 5, 7"], "C", page=3))
Q.append(single(12, 1.3, "Quyida berilgan ma'lumotlardan qaysi biri XIX asr O'rta Osiyo davlatlari tarixi uchun xos?",
    ["Buxoro amirligi taxtida Amir Shohmurod hukmronlik qildi;", "Subhonqulixon eshikog'aboshi Shohniyozni Xivaga noib etib tayinladi;",
     "Pahlavon Mahmud maqbarasi bunyod etildi;", "Buxoro amirligida jul deb ataluvchi yangi soliq joriy etildi"], "C", page=3,
    flags=["Manbada kalit izohlari bor (1785-1800, XVIII; 1688, XVII; 1825-1842, XIX) — talabaga ko'rsatilmadi"]))
Q.append(single(13, 3.2, "1925-yil 3-martda Bobon Mavlonbekov raisligida “Davlat apparatini mahalliylashtirish Markaziy komissiyasi” tuzildi. Quyidagilardan ushbu komissiya tarkibiga kiritilgan shaxslarni aniqlang.\n1) Rustam Islomov; 2) Akmal Ikromov; 3) Abdulla Rahimboyev; 4) Rahim Inog'omov; 5) Sa'dulla Qosimov;",
    ["2, 3", "1, 3", "1, 4", "2, 4"], "D", page=4))
Q.append(single(14, 1.3, "O'zbekiston Respublikasi Prezidentining qaysi yilgi qaroriga ko'ra, O'zbekistonda yuridik va jismoniy shaxslar xorijiy valutani hech qanday cheklovlarsiz almashtirishni boshladi?",
    ["2016-yil 2-sentabr", "2017-yil 2-sentabr", "2018-yil 2-sentabr", "2014-yil 2-sentabr"], "B", page=4))
Q.append(single(15, 2.2, "Quyidagilardan 1990-yil 2-iyun kuni e'lon qilingan hujjatni aniqlang.",
    ["O'zbekiston Prezidentining “Ro'za hayitini dam olish kuni deb e'lon qilish to'g'risida”gi farmoni",
     "O'zbekiston Prezidentining “Musulmonlarning Saudiya Arabistoniga haj qilishi to'g'risida”gi farmoni",
     "O'zbekiston Prezidentining “Navro'zni umumxalq bayrami sifatida nishonlash to'g'risida” gi farmoni",
     "O'zbekiston Prezidentining “Atoqli davlat arbobi va yozuvchi Sharof Rashidov tavalludining 100 yilligini nishonlash to'g'risida”gi qarori"], "B", page=4,
    flags=["Manbada kalit izohlari bor (1992-yil 27-mart; 1991-yil 21-mart; 2017-yil 27-mart) — talabaga ko'rsatilmadi"]))
Q.append(chron(16, 2.2, "Quyidagi tarixiy voqealar (ma'lumotlar) to'g'ri xronologik ketma-ketlikda ko'rsatilgan javobni aniqlang.",
    [y("Amir Xudoydot Samarqand tomonga askar tortdi;", 1409), y("Pirmuhammad Pir Ali Toz boshliq fitnachilar qo'lida halok bo'ldi;", 1407),
     y("Ozarbayjon va Iroq temuriylar qo'lidan ketdi;", 1408),
     y("Sulton Husayn Mirzo Amudaryoning chap sohilidagi viloyatlarda o'z hokimiyatini o'rnatmoq niyatida akasiga qarshi bosh ko'tardi.", 1405)],
    ["4, 2, 3, 1", "4, 3, 2, 1", "3, 4, 2, 1", "4, 1, 3, 2"], "A", 4))
Q.append(single(17, 2.2, "Xaritada yulduzcha bilan ajratib ko'rsatilgan davlat tarixiga oid bo'lgan voqeani aniqlang.",
    ["1930-yili hukumatga konservativ oligarxiya rejimi o'rniga liberal-islohotchilar keldi;",
     "1930-yilda ommaviy inqilobiy chiqishlar natijasida iqtisodiy inqirozdan sal oldin hokimiyatga kelgan diktatorlik rejimi ag'darib tashlandi;",
     "Iqtisodiy inqiroz bu yerda hukmronlik qilayotgan «qahva oligarxiyasi»ning pozitsiyasini susaytirdi;",
     "Birinchi jahon urushidan keyin shakarining narxi 11 marta oshib ketdi."], "A",
    kind="image", page=4, image=img(4, (0.527, 0.392, 0.805, 0.598), "v11_q17_map.png"),
    flags=["Manbada variantlar yonida davlat nomlari (Kolumbiya, Chili, Braziliya, Kuba) — talabaga ko'rsatilmadi"]))
Q.append(table(18, 3.2, "Quyidagi jadvalning qaysi qatorlarida tarixiy voqealarning natijalari to'g'ri berilgan?",
    {"headers": ["№", "Voqea", "Natija"],
     "rows": [["1", "Koreyada Yapon mahsulotlari bojsiz sotiladigan bo'ldi", "Koreya Xitoy ta'siridan ajratib olindi."],
              ["2", "Amerikadan oltin va kumushlar ko'plab keltirildi", "Germaniya misining ahamiyati kamaydi"],
              ["3", "Rossiyaga Polvonqul qurchi elchiligi yuborildi", "Rossiya Buxoroda masjid qurish uchun pul ajratdi"],
              ["4", "Kubada “Burjua inqilobi” bo'lib o'tdi", "Demokratik ruhdagi konstitutsiya qabul qilindi"],
              ["5", "“Ems depeshasi”", "Fransiya-Prussiya urushi bo'lib o'tdi"],
              ["6", "SSSR Finlandiyaga hujum qildi", "Sovet davlati Millatlar Ligasidan chiqarildi"],
              ["7", "Buyuk Britaniya va Fransiya ittifoq shartnomasini imzoladi", "Buyuk Britaniya Marokashga da'vo qilmaydigan bo'ldi"]]},
    [], ["1, 2, 5, 6, 7", "2, 3, 4, 5, 6", "1, 3, 4, 5, 7", "2, 4, 5, 6, 7"], "A", 5, kind="table_select"))
Q.append(table(19, 3.2, "Jadvalda harflar bilan belgilangan kataklarga quyida berilgan ma'lumotlardan moslarini qo'yib to'g'ri javobni toping.",
    {"headers": ["Asr", "O'zbekiston tarixidagi voqea", "Jahon tarixidagi voqea"],
     "rows": [["a", "Xivada Muhammad Amin hukmronlik qildi", "b"], ["c", "d", "Bolgariya ikkiga bo'lib yuborildi"],
              ["XIV asr", "e", "f"], ["g", "Xiva shaxri bunyod etildi", "h"], ["i", "j", "Gollandiya mustaqillikka erishdi"], ["XIII", "k", "l"]]},
    ["Xorazmni Saljuqiylar davlatiga qaramlik davri boshlandi", "mil.avv V asr", "Eron tarixida Qojarlar sulolasi hukmronligi boshlandi",
     "XVIII asr", "Rus knyazliklarida boj yig'ish borasida Moskva knyazligi ustunlikka erishdi", "Xiva xonligida bojxona xizmati tashkil etildi",
     "XIX asr", "Yunonistonda Parfenon ibodatxonasi bunyod etildi", "XX asr", "“Tarixi Jahonkushoy” asari yozildi",
     "Fransiya qiroli sakkizinchi Salib yurishini tashkilladi", "XVIII asr", "Temuriylar davlati vujudga keldi", "G'aznaviylar davlati tugatildi",
     "XVII asr", "Tillakori madrasa-masjidi bunyod etildi", "Xitoyda Tan sulolasi hukmronligining boshlanishi",
     "Turkiya Rossiya bilan bir necha bor urushlar olib bordi, biroq yengildi", "Amir Temur Hindistonga harbiy yurish qilib, Dehlini zabt etdi"],
    ["a-4, b-18, c-7, d-11, e-1, f-18, g-2, h-8, i-15, j-16, k-10, l-11", "a-4, b-18, c-7, d-6, e-13, f-5, g-2, h-8, i-15, j-16, k-10, l-11",
     "a-4, b-18, c-7, d-6, e-1, f-17, g-2, h-5, i-15, j-6, k-10, l-3", "a-7, b-18, c-15, d-16, e-5, f-19, g-4, h-3, i-12, j-6, k-6, l-11"], "B", 5,
    flags=["Ma'lumotlarda 4) va 12) ikkalasi ham 'XVIII asr' — manbada shunday"]))
Q.append(single(20, 3.2, "Quyidagi ma'lumotlarni tahlil qilib, Eyler-Venn diagrammasiga mos keladigan javobni aniqlang.\nI — “Qosimovchilik”; II — “Narkompros”; III — ikkalasiga ham tegishli.",
    ["I-3,4; II-2,5,6; III-1", "I-2,3; II-4,5,6; III-1", "I-2,3,4; II-5,6; III-1", "I-3; II-2,4,5,6; III-1"], "A",
    items=["a'zolariga 10 yillik qamoq jazosining berilishi;", "Botu;", "Spiridinov;", "B.Sharipov;", "Oltoy;", "Nodir Saidov"],
    kind="venn", page=6, image=img(6, (0.07, 0.158, 0.37, 0.258), "v11_q20_venn.png")))
Q.append(single(21, 1.3, "XVI asr boshlariga kelib, qaysi davlatda agrar soha rivojlanishning ancha yuqori darajasiga erishgan bo'lib, u mamlakat iqtisodida muhim o'rin tutardi?",
    ["Yaponiya", "Eron", "Xitoy", "Hindiston"], "C", page=6))
Q.append(single(22, 2.2, "XIX asr oxiri va XX asr boshlarida shakllangan monopolistik kapitalizm erkin kapitalizm bosqichidan bir qancha asosiy belgilari bilan ajralib turadi. Quyidagilardan ushbu asosiy belgilarga oid BO'LMAGAN javobni aniqlang.\n1) Ishlab chiqarish sohasida monopoliyalarning vujudga kelganligi; 2) Davlatlar o'rtasida yirik harbiy-siyosiy bloklar vujudga kelganligi; 3) Xalqaro monopoliyalarning dunyoni iqtisodiy jihatdan bo'lib olishi; 4) Industrial davlatlarda ishchilar harakati faollashishi; 5) Dunyoni industrial davlatlar tomonidan hududiy jihatdan taqsimlab olish uchun kurash kuchaydi. 6) Chetga kapital chiqarish muhim ahamiyat kasb etdi; 7) Moliya oligarxiyasining vujudga kelganligi;",
    ["1, 2", "3, 4", "2, 4", "3, 5"], "C", page=6))
Q.append(single(23, 2.2, "“G'arb — 2017” harbiy mashqlari qaysi davlatlar tomonidan hamkorlikda o'tkazilgan?",
    ["Rossiya va Belarussiya", "Ukraina va Rossiya", "Rossiya va Moldaviya", "Ruminiya va Rossiya"], "A", page=6))
Q.append(single(24, 1.3, "Buxoro milliy ziyolilarining harakati Turkiston o'lkasiga nisbatan og'ir ijtimoiy-siyosiy sharoitda yuzaga keldi. Jadidlar iqtisod va boshqaruv sohasida bir qator talablar, chunonchi, qanday talabni ilgari surgan edilar?",
    ["soliqlarni kamaytirish;", "yerlarni xalq mulki deb e'lon qilish;", "tabiiy boyliklarni himoya qilish;", "narxlarni arzonlashtirish."], "A", page=6))
Q.append(single(25, 1.3, "Quyidagilardan Amir Temur bilan yuzma-yuz o'tirib suhbatlashishga muyassar bo'lgan shaxsni aniqlang?",
    ["Ibn Arabshox", "Ibn Xaldun", "Ibn Xavqal", "Ishtaxriy"], "B", page=6))
Q.append(single(26, 2.2, "1931-yilning avgustida 3871 xo'jalik “quloq oilasi” sifatida quyidagi qaysi hududlarga surgun qilingan?\n1) Belorus; 2) Sibir; 3) Astraxan; 4) Shimoliy Kavkaz; 5) Ukraina.",
    ["1,2,4", "2,3,4", "2,4,5", "1,2,5"], "C", page=6))
Q.append(single(27, 2.2, "Quyidagilardan mil.avv. VI asrda bo'lgan voqealar muvofiq kelgan javobni aniqlang.\n1) Kir II massagetlar ustiga yurish qildi; 2) Kserks qo'shinlari shimoliy Yunonistonni ishg'ol qildi; 3) Doro I saklar ustiga yurish qildi; 4) O'rta Osiyo hududida dastlabki tanga pullar tarqaldi; 5) Marg'iyonada forslarga qarshi Frada boshchiligida qo'zg'olon bo'lib o'tdi; 6) Xorazm Ahamoniylar davlatidan ajralib chiqdi.",
    ["2, 4, 6", "1, 2, 5", "1, 3, 5", "1, 2, 3"], "C", page=6))
Q.append(single(28, 1.3, "Quyidagilardan bir asrda hukmronligi boshlangan shaxslar berilgan javobni aniqlang.\n1) Muhammad Tug'luq 2) Shamsiddin Eltutmish 3) Sundiata Keyt 4) Li Son Ge 5) Bahlul Lo'diy",
    ["2, 4", "1, 4", "2, 3", "4, 5"], "B", page=7))
Q.append(single(29, 1.3, "Quyidagi qaysi asarning birinchi qismi Buxoroning qadimgi tarixi, uning hukmdorlari shajarasi bayoniga bag'ishlangan, asarning ikkinchi qismida esa O'rta Osiyoning XVIII va XIX asr boshlaridagi tarixi bayon etilgan?",
    ["“Gulshan ul-muluk”", "“Fathnomayi sultoniy”", "“Husn-u Dil”", "“Tarixi Amir Haydar”"], "A", page=7))
Q.append(matching(30, 2.2, "Mualliflar va ularning asarlari to'g'ri moslashtirilgan javobni toping.",
    {"I": "Stiven Kreyn", "II": "Frenk Norris", "III": "Emil Zolya"},
    {"a": "“Qurol va inson”", "b": "“Hayot”", "c": "“Girdob”", "d": "“Tor-mor”", "e": "“To'qson uchinchi yil”", "f": "“Jasoratning qonli belgisi”"},
    ["I – c, II – f, III – d", "I – f, II – c, III – d", "I – e, II – a, III – b", "I – b, II – c, III – d"], "B", 7))
Q.append(matching(31, 2.2, "Chizmada keltirilgan shaxslar va ularga tegishli ma'lumotlar to'g'ri moslashtirilgan javobni toping.",
    {"I": "Teodor Ruzvelt", "II": "Vudro Vilson", "III": "Avraam Linkoln"},
    {"a": "Qora tanlilarning fuqarolik va siyosiy huquqlari oq tanlilarniki bilan", "b": "Uning davrida hukumatda quldorlar hukmronligiga barham berildi",
     "c": "AQSH konstitutsiyaga tuzatish kiritdi", "d": "Saylov tizimida islohot o'tkazildi", "e": "Tashqi savdoda proteksionizm siyosatiga qarshi chiqdi",
     "f": "Uning monopoliyalarga qarshi kurash siyosati “Adolatli yo'l” deb nom oldi"},
    ["I – a, II – d, III – b", "I – f, II – d, III – b", "I – f, II – d, III – c", "I – d, II – f, III – c"], "B", 8))
Q.append(single(32, 1.3, "Quyidagi qaysi jarayon kapitalistik xo'jalik shaklining XIX asr oxiri – XX asr boshlari uchun xos bo'lgan tarixiy evolutsiyasini yakunladi?",
    ["Birinchi jahon urushi;", "1929 – 1933-yillar jahon iqtisodiy inqirozi;", "Ikkinchi jahon urushi;", "SSSR parchalanishi"], "B", page=8))
Q.append(block("33-35-test topshiriqlariga mos keluvchi javoblarni (A-F) javob variantlaridan tanlang.",
    {"A": ("1980-yilgi zilzilada Italiya hukumatining faoliyatsizligi", 1980), "B": ("GFR Natoga a'zo bo'ldi", 1955),
     "C": ("Italiya “Marshall rejasi”ga qo'shildi", 1947), "D": ("GDRda inqilob boshlandi.", 1989),
     "E": ("Italiyada inflatsiya yuqori cho'qqisiga chiqdi.", None), "F": ("GDR hududidan GFR ga aholi ommaviy qochib o'ta boshladi", None)},
    [(33, 2.2, "Berilgan voqealardan qaysi biri eng avval sodir bo'lgan?", "C"),
     (34, 2.2, "Qaysi voqea natijasida Italiyada 1970-yillar oxiri – 1980-yillar boshlari Italiyada siyosiy inqirozning chuqurlashuvi, terrorizm to'lqinining kuchayishi yuz berdi?", "A"),
     (35, 2.2, "Qaysi voqea natijasida Berlin devori buzib tashlandi?", "D")], 9,
    flags=["Kalit rang bilan: 33 yashil–C, 34 ko'k–A, 35 qizil–D — tekshirilsin",
           "Manbada variantlar yonida yillar (1955, 1947, 1989, XX asr 80-yillari) — talabaga ko'rsatilmadi"]))
Q.append(op(36, "Koryo sulolasiga lashkarboshi Van Gon tomonidan asos solingan.", [
    part("a", "Ushbu sulola Koreyada nechanchi yillarda mavjud bo'lganligini yozing.", 1.1, "918-1392", "number"),
    part("b", "Ushbu davlat poytaxti qaysi shaxar bo'lgan?", 1.1, ["Sonak", "Kesong"])], 9,
    flags=["36b: manbada 'Sonak' — tarixiy nomi Kesong (Kaesong); qabul qilinadigan javoblar tekshirilsin"]))
Q.append(op(37, "Yaponiyada 1889-yilda konstitutsiya qabul qilindi.", [
    part("a", "Ushbu Konstitutsiyaga ko'ra Yaponiyada saylov yoshi necha yosh qilib belgilandi?", 1.5, "25", "number"),
    part("b", "Ushbu konstitutsiya qaysi davlat konstitutsiyasi namunasi asosida tuzilgan?", 1.7, "Prussiya")], 9))
Q.append(op(38, "Buyuk Britaniyaning o'zini o'zi boshqaruvchi dominioni sifatida Janubiy Afrika Ittifoqini (JAI) tuzdi.", [
    part("a", "Ushbu ittifoq nechanchi yil tuzilganligini aniqlang.", 1.1, "1910", "year"),
    part("b", "Janubiy Afrika Ittifoqining konstitutsiyasi qabul qilindi. U necha yil amal qildi?", 1.1, "50", "number")], 10))
Q.append(op(39, "1990-yillari Pokistonda qizg'in siyosiy jarayonlar va hokimiyatning yuqori pog'onasida korrupsiya bilan bog'liq mojarolar davom etdi.", [
    part("a", "1990-yili o'tkazilgan saylovlarda g'olib chiqqan Musulmon ligasi partiyasining rahbarini aniqlang.", 1.5, ["Navoz Sharif", "Navaz Sharif"]),
    part("b", "Ammo, 1993-yili prezident G'ulom Is'hoqxon yangi hukumatni ..... va .....da ayblab, iste'foga chiqardi?", 1.7, ["korrupsiya va qarindosh-urug'chilik", "korrupsiya va qarindosh-urug'chilikda"])], 10))
Q.append(op(40, "Chingizxon hujumi vaqtida Urganch himoyasida zamonining buyuk allomasi shayx Najmiddin Kubro ham qatnashadi.", [
    part("a", "Najmiddin Kubroning yashagan yillarini aniqlang.", 1.5, "1145-1221", "number"),
    part("b", "Uning taxallusi qanday ma'no anglatishini yozing.", 1.7, ["dinning ulug' yulduzi", "dinning katta yulduzi"])], 10))
Q.append(op(41, "1929-1933-yillardagi jahon iqtisodiy inqirozi Lotin Amerikasidagi siyosiy vaziyatga ham o'z ta'sirini o'tkazdi.", [
    part("a", "Ushbu inqiroz tufayli 1930-yilda qaysi davlatda konservativ oligarxiya rejimi o'rniga liberal-islohotchilar hokimiyatga keldi?", 1.5, "Kolumbiya"),
    part("b", "Ushbu holat tufayli 1930-yilda yuz bergan harbiy to'ntarish tufayli Argentinada kimning ikkinchi hukumati ag'darib tashlanadi?", 1.7, ["Ipolito Irigoyen", "Irigoyen"])], 11,
    flags=["41a javobi 17-topshiriq A varianti bilan bir xil (Kolumbiya, 1930) — talaba 17 dan javobni olishi mumkin"]))
Q.append(op(42, "XX asrga kelib mamlakatda bir tomondan turli ijtimoiy-siyosiy jarayonlar natijasida tartib va iqtisodiy munosabatlar vujudga kelayotgan edi,", [
    part("a", "Shulardan biri «Fuqaho jamiyati» qaysi shaharda tashkil topdi?", 1.1, "Toshkent"),
    part("b", "Jadidlar ko'plab yoshlarni rivojlangan xorijiy davlatlarga, jumladan, qaysi davlatga o'qishga yuborish, u yerda ular tahsil olib kelib, yurt va millat uchun xizmat qilishi g'oyalarini ilgari surdi?", 1.1, ["Germaniya", "Germaniyaga"])], 11,
    flags=["42a uchun ball manbada ko'rsatilmagan — 1,1 deb olindi"]))
Q.append(op(43, "1756-yilda Buxoro xonligi taxtiga mang'itlar sulolasi keldi.", [
    part("a", "Ushbu sulola a'zolaridan qaysi biri mang'it beklariga katta yer mulkni tanho qilib berdi?", 1.1, ["Doniyolbiy otaliq", "Doniyolbiy"]),
    part("b", "Ushbu shaxs davrida qaysi viloyatlarning mustaqillika intilish jarayoni kuchayadi. (kamida 2 ta hudud)", 1.1, ["Balx, Hisor, Ko'lob, O'ratepa", "Balx, Hisor", "Ko'lob, O'ratepa", "Balx, Ko'lob", "Hisor, O'ratepa", "Balx, O'ratepa", "Hisor, Ko'lob"])], 11,
    flags=["43b: 'kamida 2 ta hudud' — avtomatik tekshiruv faqat ro'yxatdagi juftliklarni qabul qiladi; 11-topshiriq javobi bilan bog'liq"]))
Q.append(op(44, "Turkiston general-gubernatori (a).....: «Turkiston o'lkasi boshqa o'lkalarga nisbatan tarixiy o'tmishi, etnografik xususiyatlarini hisobga olgan holda alohida e'tibor berilishini talab qiladi», – degan edi.", [
    part("a", "Nuqatalar o'rnidagi shaxs nomini aniqlang va yozing.", 1.1, ["S.Duxovskoy", "Duxovskoy", "Duxovskiy"]),
    part("b", "Ushbu nutq muallifi nechanchi yillarda Turkiston general-gubernatori bo'lib faoliyat yuritgan?", 1.1, "1898-1901", "number")], 12))
Q.append(op(45, "Sarbadorlar harakati XIV asrning 60-yillarida Movarounnahrda mo'g'ul xonlarining hujumi munosabati bilan vujudga keldi.", [
    part("a", "Ushbu harakatga boshchilik qilganlardan mudarris kim ekanligini aniqlang.", 1.1, ["Mavlonozoda Samarqandiy", "Mavlonozoda"]),
    part("b", "1366-yilning bahorida Konigil mavzeyida Amir Husayn buyrug'iga ko'ra dorga tortilgan sarbadorlar harakati rahbarlari nomini aniqlang va yozing. (Ikkita shaxs nomini yozing)", 1.1, ["Abu Bakr Kalaviy va Xurdaki Buxoriy", "Abu Bakr Kalaviy, Xurdaki Buxoriy"])], 12))

SOURCE = {
    "file": "Milliy Sertifikat №11 Javobli.pdf",
    "label": "TMS X variant",
    "authors": ["Azizjon Alijonov", "Javohir Usmonov"],
    "book_pages": "111-122",
    "obtained_from": "foydalanuvchi (mualliflar do'stlari)",
    "permission_status": "yozma ruxsat kutilmoqda",
    "transcription": "skan sahifalardan qo'lda (vizual) transkripsiya; kalit = mualliflarniki (qizil rang)",
}
TOPICS = {
    "1": "jahon_qadimgi", "2": "vatan_orta", "3": "jahon_orta", "4": "jahon_yangi", "5": "atamalar",
    "6": "atamalar", "7": "vatan_xonlik", "8": "jahon_yangi", "9": "jahon_eng_yangi", "10": "jahon_yangi",
    "11": "vatan_xonlik", "12": "vatan_xonlik", "13": "vatan_xx", "14": "vatan_xx", "15": "vatan_xx",
    "16": "vatan_orta", "17": "jahon_eng_yangi", "18": "aralash", "19": "aralash", "20": "vatan_xx",
    "21": "jahon_orta", "22": "jahon_yangi", "23": "jahon_eng_yangi", "24": "vatan_xx", "25": "vatan_orta",
    "26": "vatan_xx", "27": "vatan_orta", "28": "jahon_orta", "29": "vatan_xonlik", "30": "jahon_yangi",
    "31": "jahon_yangi", "32": "jahon_eng_yangi", "33-35": "jahon_eng_yangi", "36": "jahon_orta", "37": "jahon_yangi",
    "38": "jahon_eng_yangi", "39": "jahon_eng_yangi", "40": "vatan_orta", "41": "jahon_eng_yangi", "42": "vatan_xx",
    "43": "vatan_xonlik", "44": "vatan_xonlik", "45": "vatan_orta",
}
write("v11", SOURCE, Q, TOPICS, "points — mualliflar ko'rsatgan og'irliklar (rasmiy emas)")
