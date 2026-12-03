#!/usr/bin/env python3
"""8-variant (TMS IV) — skan PDF'dan qo'lda transkripsiya. Kalit — mualliflarniki (qizil rang).
Ishga tushirish: python3 scripts/build_v08.py [PDF yo'li]  (PDF berilsa rasmlar qayta qirqiladi)"""
import sys
import pathlib
sys.path.insert(0, str(pathlib.Path(__file__).parent))
from exambuild import single, chron, matching, table, block, op, part, crop, write  # noqa: E402

PDF = sys.argv[1] if len(sys.argv) > 1 else None
img = lambda page, rect, name: crop(PDF, page, rect, name) if PDF else f"/exam-img/{name}"

Q = []
# ---- 1-5 (1-bet, kitob 39) ----
Q.append(single(1, 1.3, "O'rta Osiyo tarixida Antik davr boshlanishi qaysi tarixiy jarayon ortida yuz bergan?",
    ["Yunon-Baqtriya davlati tashkil etilgach", "Ahamoniylar tarkibiga kirishi natijasida",
     "Yunon-makedon istilolari natijasida", "Yozuvning turli namunalari tarqalgach"], "C", page=1))
Q.append(single(2, 2.2, "Makedoniyalik Aleksandrning Panjob o'lkasiga bostirib kirishi Hind vodiysi uchun muhim ahamiyatga ega bo'lgan jihatini aniqlang.",
    ["Yagona Maurya davlati tashkil etilishi", "Yagona Magadha davlati tashkil etilishi",
     "Aleksandr bosqiniga dosh berolmay, yengilishi", "Shimoliy Hindistonda Antik davr boshlanishi"], "A", page=1))
Q.append(single(3, 1.3, "Gabsburglar bilan bir asrda hokimyatga kelgan sulolani aniqlang.",
    ["Min sulolasi", "Tyudorlar sulolasi", "Kapetinglar sulolasi", "Lankasterlar sulolasi"], "B", page=1,
    flags=["Matnda 'hokimyatga' (hokimiyatga) imlo xatosi manbada shunday"]))
Q.append(chron(4, 3.2, "Quyidagi tarixiy voqealar (ma'lumotlar) to'g'ri xronologik ketma-ketlikda ko'rsatilgan javobni toping.",
    ["Avstriya-Vengriya Bosniya va Gersegovinani bosib oldi",
     "Birinchi Jahon urushida “Buyuk chekinish” sodir bo'ldi",
     "AQSH da sentyabrning birinchi dushanbasini “Mehnat kuni” sifatida nishonlash boshlandi",
     "Bolgariya mustaqillikka erishdi",
     "Buyuk Britaniyada erkak aholining 50 foizi saylov huquqiga ega bo'ldi",
     "Suvaysh kanali ochildi"],
    ["2, 1, 3, 4, 5, 6", "5, 6, 4, 3, 1, 2", "3, 6, 2, 5, 4, 1", "2, 3, 1, 4, 6, 5"], "B", 1))
Q.append(matching(5, 3.2, "Quyida berilgan atamalar va ularning izohi to'g'ri moslashtirilgan javobni toping.",
    {"I": "Vaksina", "II": "Mistitsizm", "III": "Irratsionallik", "IV": "Potensial"},
    {"a": "Qaysidir sohada mavjud barcha imkoniyatlar, vositalar yig'indisi",
     "b": "Mistikaga asoslangan diniy-idealistik dunyoqarash shakli",
     "c": "Davlat yoki boshqa biron-bir muassasa tomonidan boshqa davlat, muassasa, alohida shaxsga ko'rsatiladigan moliyaviy yordam",
     "d": "Yuqumli kasalliklarga qarshi emlashda qo'llaniladigan vosita",
     "e": "Ko'zlangan maqsadga erishish uchun qo'llaniladigan usul va vositalar yig'indisi",
     "f": "Voqelikni bilishda ongning imkoniyatini rad etuvchi yoki uni juda cheklangan deb biluvchi falsafiy konsepsiya"},
    ["I-b, II-e, III-f, IV-c", "I-d, II-b, III-f, IV-e", "I-d, II-b, III-f, IV-a", "I-a, II-e, III-b, IV-c"], "C", 1))
# ---- 6-9 (2-bet) ----
Q.append(matching(6, 3.2, "Quyida berilgan atamalar va ularning izohi to'g'ri moslashtirilgan javobni toping.",
    {"I": "Logistika", "II": "Demografiya", "III": "Proteksionizm", "IV": "Restrukturizatsiya"},
    {"a": "Maxsus usullar yordamida kasallikni erta va tez aniqlash uchun aholini ommaviy tekshirishdan o'tkazish",
     "b": "Qarz yoki kreditni to'lash shartlarini qayta ko'rib chiqish va o'zgartish",
     "c": "Aholi va uning ko'payish qonuniyatlari to'g'risidagi fan",
     "d": "Tovarlar, yuklarni bir hududdan boshqasiga yetkazib berishning tizimini tashkil etish",
     "e": "Ichki bozorni ma'lum cheklovlar orqali chet el raqobatidan himoya qilishga qaratilgan siyosat",
     "f": "Xristian cherkovlari uchun ruhoniylar tayyorlaydigan o'quv yurti"},
    ["I-d, II-c, III-e, IV-b", "I-c, II-d, III-f, IV-a", "I-c, II-d, III-f, IV-a", "I-f, II-d, III-a, IV-b"], "A", 2,
    flags=["B va C variantlari manbada bir xil ('I-c, II-d, III-f, IV-a') — biri xato ko'chirilgan bo'lishi mumkin"]))
Q.append(single(7, 2.2, "Tarixiy shaxsni aniqlang.\nIstiqlolchilik kurashida qisqa muddat davomida uning boshchiligida poytaxt Buxoro tumanlarida lashkar to'plandi va qizil armiyaga qarshi jangovar harakatlar olib borildi. Shuningdek, uning rahbarligida Buxoro, Karmana va Nurota viloyatlarida o'nlab qo'rboshi guruhlari faoliyat ko'rsatdi. Uning qo'l ostida Buxoroning g'arbiy qismida 20 nafar qo'rboshi birlashgan.",
    ["Ibrohimbek", "Davlatmandbek", "Hamro Polvon", "Mulla Abdulqahhor"], "D", page=2))
Q.append(single(8, 2.2, "Tarixiy shaxsni aniqlang.\nU o'z xalqining milliy ongini uyg'otish, milliy g'ururini ko'tarish yo'lidan bordi. Dinga, uning ommani uyushtiruvchi kuchiga katta baho berdi. Tez orada u mustaqil o'rta maktab tashkil qildi. Maktab o'quvchilar ongiga vatanparvarlik g'oyalarini singdira boshladi.",
    ["Mahatma Gandi", "Sun Yat Sen", "Muhammad Tarziy", "Bal Gangadxara Tilak"], "D", page=2))
Q.append(single(9, 2.2, "Tarixiy davlatni aniqlang.\nBu davlat sotsialistik tizim barbod bo'lgandan so'ng tashqi moddiy-texnik va moliyaviy yordamdan mahrum bo'ldi, bu esa, birinchi navbatda, aholining ahvoliga salbiy ta'sir ko'rsatdi. Ammo bu qiyinchiliklarga qaramasdan, XXI asrda ham ijtimoiy davlat bo'lib qolmoqda.",
    ["Rossiya", "Kuba", "Vyetnam", "Shimoliy Koreya"], "B", page=2))
# ---- 10-15 (3-bet) ----
Q.append(single(10, 2.2, "Quyida berilgan ma'lumotlar qaysi tarixiy davlat haqida ekanligini aniqlang.\nBu davlat XIX asrda ham mutlaq monarxiya bo'lib, shoh cheklanmagan huquqqa ega edi. Butun hokimiyat uning qo'lida to'plangan. Shoh huzurida maxfiy kengash tuzilgan bo'lib, uning tarkibiga sadri a'zam, amin-ad-davla, vazir, hakimboshi va shayxulislom kirardi.",
    ["Turkiya", "Xiva xonligi", "Eron", "Buxoro amirligi"], "C", page=3))
Q.append(single(11, 3.2, "Quyidagi tarixiy shaxslarni ularning faoliyatiga aloqador tarixiy tushunchalar/asarlar bilan to'g'ri muvofiqlashtiring.\nTarixiy shaxslar: a) Galileo Galiley; b) Isaak Nyuton; c) Jordano Bruno; d) Leonardo Da Vinchi; e) Tomas Mor; f) Rafael Santi.\nMa'lumotlar: 1) “Sikstin madonnasi”; 2) Ko'zguli teleskop; 3) Teleskop; 4) Inkvizitsiya; 5) “Utopiya”; 6) “San'atlar malikasi”.",
    ["a – 2, b – 3, c – 4, d – 6, e – 5, f – 1", "a – 3, b – 2, c – 1, d – 6, e – 5, f – 4",
     "a – 3, b – 2, c – 4, d – 5, e – 6, f – 1", "a – 3, b – 2, c – 4, d – 6, e – 5, f – 1"], "D", page=3))
Q.append(single(12, 1.3, "Quyida berilgan ma'lumotlardan qaysi biri XIX asr oxiri – XX asr boshidagi Xiva xonligi tarixi uchun xos emas?",
    ["1917-yil 8-aprelda 150 kishi namoyishga to'plandi;",
     "XIX asrning 90-yillaridan boshlab Rossiya bilan savdo-sotiqning rivojlanishi natijasida paxta yetishtirishga ixtisoslashuv ham jadal kechdi.",
     "Dehqonlar aholining 90% ga yaqinini tashkil etsalarda, sug'oriladigan yerlarning atigi 5% iga egalik qilishardi;",
     "XIX asrning oxirida qariyb 4 ming ruhoniylar oilasi barcha soliqlardan ozod etilgandi."], "A", page=3))
Q.append(single(13, 3.2, "1924-yil 31-oktabrda Fayzullo Xo'jayev raisligida tashkil etilgan O'zbekiston SSR Muvaqqat inqilobiy komiteti (Markaziy revkom) tarkibiga kiritilgan shaxslarni aniqlang.\n1) Rustam Islomov; 2) Usmonxo'ja Po'latxo'jayev; 3) Abdulla Rahimboyev; 4) Is'hoqxo'ja Xo'jayev; 5) Sulton Qori; 6) Rafiq Nishonov; 7) Vladimir Ivanov; 8) A.N.Kuropatkin.",
    ["2, 3, 5, 8", "1, 3, 5, 7", "1, 4, 6, 8", "2, 4, 6, 7"], "B", page=3))
Q.append(single(14, 1.3, "Quyidagilardan “Xalq bilan muloqot va inson manfaatlari yili”da sodir bo'lganini aniqlang.",
    ["“Harakatlar strategiyasi to'g'risida”gi farmon e'lon qilindi;",
     "“Din ishlari bo'yicha qo'mita” tashkil etildi;",
     "“Chevrolet Orlando” ishlab chiqarish boshlandi;",
     "“O'zDAEWOOavto” qo'shma korxonasi ochildi."], "A", page=3))
Q.append(single(15, 2.2, "Quyidagilardan mustaqil O'zbekiston tarixiga oid to'g'ri berilgan ma'lumotlarni aniqlang.",
    ["1, 2, 5, 6, 7", "1, 5, 6", "2, 3, 4, 7", "1, 4, 6"], "B",
    items=["2017-yilda Toshkent xalqaro aeroportiga Islom Karimov nomi berildi;",
           "2001-yilda prezidentlik lavozimi vakolati 5 yildan 7 yilga uzaytirildi;",
           "1992-yil 6-sentabrdagi farmoniga asosan Mudofaa ishlari vazirligi tashkil qilindi;",
           "1997-yildagi qaror bilan har ikki yilda bir marotaba Shaxrisabz shahrida “Sharq taronalari” xalqaro musiqa festivali o'tkazila boshlandi.",
           "1997-yilda Buxoro va Xiva shaharlarining 2500 yillik muborak sanalari Parijda keng nishonlandi;",
           "1995-yil iyul oyida YuNESKO Bosh direktori Federiko Mayorning O'zbekistondagi rasmiy tashrif bilan keldi;",
           "2001-yil “Yoshlar yili” deb nomlandi."], page=3,
    flags=["Manbada kalit izohlari bor: 4-band yonida 'Samarqand', 7-band yonida '2008' (to'g'ri ma'lumot). Talabaga ko'rsatilmadi"]))
# ---- 16-17 (4-bet) ----
Q.append(chron(16, 2.2, "Quyidagi tarixiy voqealar (ma'lumotlar) to'g'ri xronologik ketma-ketlikda ko'rsatilgan javobni toping.",
    ["Dinnosirbek hokimlik qilayotgan Marv viloyati aholisi qo'zg'olon ko'tardi;",
     "Eron Buxoro xonligini qaram davlatga aylantirishga erishdi;",
     "Xiva xonligi Marvni uzil-kesil o'ziga qo'shib oldi;",
     "Madalixon Rossiyaga elchi yubordi.",
     "Buxoroda amir qo'zg'alonchilarga mulki va shaxsiy daxlsizligi xususida yorliq berishga majbur bo'lgan qo'zg'alon bo'lib o'tdi;",
     "Aleksandr Byorns boshchiligida navbatdagi ingliz missiyasi Buxoroga keldi;"],
    ["2, 5, 1, 4, 6, 3", "2, 1, 3, 4, 6, 5", "2, 1, 5, 6, 4, 3", "2, 1, 5, 4, 6, 3"], "D", 4))
Q.append(single(17, 2.2, "Xaritada yulduzcha ostida berilgan davlat (hudud) tarixiga oid bo'lmagan ma'lumotlarni toping.",
    ["1, 3, 5, 7", "1, 3, 5", "2, 4, 6, 7", "2, 4, 6"], "B",
    items=["1933-yili Adolf Gitler hokimyatga keldi;", "1910-yili Pensiya to'g'risida qonun qabul qilindi;",
           "1875-yilda birinchi marta sotsialistik partiya tashkil etildi;",
           "1881-yilda Shimoliy Afrikada joylashgan Tunisni bosib oldi;",
           "XIX asr 70-yillarida “Madaniyat uchun kurash” siyosati yurgizilgan;",
           "1792-yilda birinchi Respublika davri boshlandi;", "XX asr boshlarida mamlakatda pensiya yoshi 65 yosh edi;"],
    kind="image", page=4, image=img(4, (0.525, 0.148, 0.912, 0.385), "v08_q17_map.png"),
    flags=["Xarita (Fransiya yulduzcha bilan) manbadan qirqib olingan; suv belgisi bor-yo'qligi tekshirilsin"]))
# ---- 18-19 (5-bet) ----
Q.append(table(18, 3.2, "Tarixiy voqea va uning natijasi o'zaro mos berilmagan qatorlarni aniqlang.",
    {"headers": ["№", "Voqea", "Natija"],
     "rows": [["1", "Fransiya-Prussiya urushi", "Prezident Mak-Magon iste'fo berishga majbur bo'ldi"],
              ["2", "Yaponiya-Xitoy urushi", "Parij tinchlik shartnomasi"],
              ["3", "Buyuk Britaniyada qirolicha Viktoriya vafot etdi", "Ingliz diplomatiyasida “Ajoyib izolayatsiya” davri tugadi"],
              ["4", "“Yetti yillik” urush", "Urushdan eng katta foydani Fransiya oldi."],
              ["5", "Murkford elchiligi", "Inglizlar Buxoro amirligini har tomonlama o'rganishga va mahalliy hukmdorlar orasida o'zlariga tarafdor guruhni shakllantirishga muvaffaq bo'ldilar."],
              ["6", "Birinchi Bolqon urushida Turkiya mag'lubiyati", "Albaniya mustaqillikka erishdi"],
              ["7", "Ems depeshasi", "Fransiya –Prussiya urushi"]]},
    [], ["2, 5, 7", "3, 5, 7", "1, 2, 4", "1, 4, 7"], "C", 5, kind="table_select"))
Q.append(table(19, 3.2, "Jadvalda harflar bilan belgilangan kataklarga quyida berilgan ma'lumotlardan moslarini qo'yib to'g'ri javobni toping.",
    {"headers": ["Asr", "O'zbekiston tarixidagi voqea", "Jahon tarixidagi voqea"],
     "rows": [["a", "Somoniylar davlati tashkil etilishi", "b"], ["c", "d", "Gastings jangi bo'lib o'tdi"],
              ["XVII", "e", "f"], ["g", "Turkiston Xalq kutubxonasi ochildi", "h"],
              ["i", "j", "Rapallo shartnomasi imzolandi"], ["X", "k", "l"]]},
    ["Rossiya-Shvetsiya urushi boshlandi", "XVII asr", "Samarqandda Xorazmshohga qarshi isyon ko'tarilishi",
     "Ma'mun akademiyasi tashkil etildi", "XV asr", "XI asr", "Xiva xonligida qurg'oqchilik va hosilsizlik yili bo'ldi",
     "XX asr", "Eftaliylarning O'rta Osiyoga kirib kelishi", "V asr", "Somoniylar sulolasi barham topdi", "IX asr",
     "Muqaddas Rim imperiyasi tashkil topdi", "XIX asr", "Xalqlar jangi bo'lib o'tdi", "Braziliya Qo'shma Shtatlari tashkil topdi",
     "X asr", "Xitoyda Min sulolasi hukmronligining boshlanishi", "Ashtarxoniylar hukmronligi boshlandi",
     "Qo'shiqchi Ziryab yashab o'tgan", "Parij qayta qurildi"],
    ["a – 12, b – 20, c – 6, d – 4, e – 19, f – 1, g – 14, h – 16, i – 8, j – 7, k – 11, l – 13",
     "a – 12, b – 15, c – 6, d – 4, e – 19, f – 21, g – 17, h – 16, i – 8, j – 7, k – 11, l – 13",
     "a – 12, b – 20, c – 6, d – 4, e – 19, f – 15, g – 14, h – 16, i – 8, j – 7, k – 11, l – 13",
     "a – 12, b – 20, c – 5, d – 4, e – 19, f – 15, g – 14, h – 21, i – 8, j – 7, k – 11, l – 13"], "A", 5,
    flags=["Kalitda d – 4 (Ma'mun akademiyasi) 'c' (XI asr) qatoriga, j – 7 (Xiva qurg'oqchiligi) XX asrga qo'yilgan — faktik tekshirilsin"]))
# ---- 20-26 (6-bet) ----
Q.append(single(20, 3.2, "Quyidagi ma'lumotlarni tahlil qilib, Eyler-Venn diagrammasiga mos keladigan javobni aniqlang.\nI — Sharof Rashidov; II — Amin Niyozov; III — ikkalasiga ham tegishli.",
    ["I – 2; II – 1,3; III – 5", "I – 1,4; II – 2; III – 3", "I – 1; II – 2,3; III – 4", "I – 1,4; II – 2; III – 5"], "A",
    items=["Uning davrida O'zbekiston ziyolilariga qarshi qatag'onchilik siyosati amalga oshirildi;",
           "Toshkent metropoliteni qurilishi uning tashabbusi bilan boshlangan;",
           "1947–1950-yillarda O'zbekiston SSR Oliy Soveti Prezidiumi raisi lavozimida ishlagan;",
           "Paxta xarid narxini oshirishni Markaz oldiga qo'yib buni uddaladi;",
           "O'zbekiston Kompartiyasi Markaziy Komitetining birinchi sekretari lavozimida ishlagan."],
    kind="venn", page=6, image=img(6, (0.07, 0.125, 0.42, 0.215), "v08_q20_venn.png")))
Q.append(single(21, 1.3, "Quyidagilardan o'z asarini Mo'g'uliston, O'rta Osiyo hamda Eronning XIII asrdagi tarixiga bag'ishlagan shaxsni aniqlang.",
    ["Xondamir", "Mirxond", "Juvayniy", "Sharafiddin Ali Yazdiy"], "C", page=6))
Q.append(single(22, 2.2, "Quyidagilardan XIX asrning 60-yillari ikkinchi yarmidan boshlab Fransiya imperatori Napoleon III mavqeyiga putur yetishiga sabab bo'lgan javobni belgilang.",
    ["Hokimiyatning mutlaq cheklanmaganligi",
     "Fransiya hukmron doiralarining 1870-yildagi Buyuk Britaniya – Fransiya savdo shartnomasidan noroziligi",
     "Fransiyaning Prussiya bilan urushdagi mag'lubiyati",
     "Fransiyaning iqtisodiy taraqqiyot bo'yicha o'z qo'shnilari bo'lgan Buyuk Britaniya va Germaniyadan tobora orqada qolayotganligi"], "D", page=6))
Q.append(single(23, 2.2, "Quyidagilardan bir yilda bo'lgan voqealar berilgan javobni aniqlang.",
    ["1, 4", "2, 3", "1, 2", "2, 4"], "B",
    items=["Tarixda ilk bor harakatlanuvchi tasvirni electron nurli trubka yordamida masofaga uzatishni Boris Grabovskiy va Ivan Belyanskiy Toshkentda amalga oshirdilar;",
           "Nyu-Yorkda namoyish qilingan «Jaz kuychisi» filmini mutaxassislar birinchi ovozli kino deb tan olishgan;",
           "Buyuk Britaniyaning mashhur radiokorporatsiyasi Bi-bi-si tashkil qilindi;",
           "Aleksandr Fleming Nobel mukofotiga sazovor bo'ldi."], page=6))
Q.append(single(24, 1.3, "Xiva xonligida mavjud bo'lgan afanak puli solig'i qanday yig'im bo'lgan?",
    ["xirmonlarni xatga olgani uchun amaldorga qo'shimcha maosh uchun yig'iladigan mablag'",
     "bog'lar va polizlardan olingan daromadlar uchun alohida yig'iladigan mablag'",
     "xon farmonlarini e'lon qiluvchi jarchi foydasiga yig'iladigan mablag'",
     "soliq haqidagi xabarni yetkazganlik uchun yig'iladigan mablag'"], "C", page=6))
Q.append(single(25, 1.3, "Urush paytlarida qoraqalpoqlar Xiva xonligiga to'lagan (a) va Qo'qon xonligida harbiy xarajatlarni qoplash uchun joriy etilgan (b) soliqlarni aniqlang.",
    ["a – miltiq puli; b – jo'l solig'i", "a – qalqon puli; b – madadi lashkar",
     "a – qozon puli; b – miltiq puli", "a – ushr solig'i; b – zobitona"], "C", page=6))
Q.append(single(26, 2.2, "O'zbekiston SSRda 1925-yil 3-martda tashkil etilgan “Davlat apparatini mahalliylashtirish Markaziy komissiyasi”ning qaysi viloyatlarda bo'limlari ochilgan?\n1) Buxoro; 2) Samarqand; 3) Zarafshon; 4) Sirdaryo; 5) Toshkent; 6) Farg'ona.",
    ["2,3,5,6", "1,3,5,6", "2,3,4,5", "2,3,4,6"], "A", page=6))
# ---- 27-29 (7-bet) ----
Q.append(single(27, 2.2, "O'zaro muvofiqlik saqlangan javobni toping.\nI. Qadimgi Yunoniston; II. Qadimgi Hindiston; III. Mesopotamiya; IV. Qadimgi Misr;\na) Apollon; b) Tot; c) Braxma; d) Ea;\n1) oliy xudo xudosi; 2) suv xudosi; 3) donishmandlik xudosi; 4) yorug'lik, musiqa, she'riyat xudosi.",
    ["I-a-2; II-c-1; III-a-3; IV-b-4", "I-a-4; II-c-1; III-d-2; IV-b-3", "I-c-1; II-d-2; III-b-4; IV-a-3", "I-a-4; II-a-3; III-b-4; IV-c-2"], "B", page=7))
Q.append(single(28, 1.3, "Quyidagilardan Turkistonda birinchi o'zbek milliy teatriga asos solgan shaxsni aniqlang.",
    ["Mannon Uyg'ur", "Abdulla Avloniy", "Mahmudxo'ja Behbudiy", "Hamza Hakimzoda Niyoziy"], "C", page=7))
Q.append(single(29, 1.3, "Bu asar ikki qismdan iborat bo'lib, birinchi qismi Buxoroning qadimgi tarixi, uning hukmdorlari shajarasi bayoniga bag'ishlangan. Asarning ikkinchi qismida esa O'rta Osiyoning XVIII va XIX asr boshlaridagi tarixi bayon etilgan.\nUshbu ta'rif berilgan asar muallifi va asar nomini aniqlang.",
    ["Muhammad Ya'qub ibn Doniyolbiy – “Gulshan ul-muluk”", "Fazlulloh ibn Ro'zbexon – “Mehmonnomayi Buxoro”",
     "Mulla Olim Maxdum hoji – “Tarixi Turkiston”", "Mir Olim Buxoriy – “Fathnomayi Sultoniy”"], "A", page=7))
Q.append(matching(30, 2.2, "Mualliflar va ularning asarlari to'g'ri moslashtirilgan javobni toping.",
    {"I": "Mirzo Shams Buxoriy", "II": "Muhammad Husayni Buxoriy", "III": "Muhammad Amin Buxoriy"},
    {"a": "“Bayoni ba'zi havodisoti Buxoro, Ho'qand, Qoshg'ar”", "b": "“Shayboniynoma”", "c": "“Ubaydullanoma”",
     "d": "“Fathnomayi Sultoniy”", "e": "“Qibla tomonini topish ma'rifati”", "f": "“Xoqonga foydali masalahatlar”"},
    ["I – a, II – e, III – c", "I – a, II – c, III – e", "I – b, II – e, III – d", "I – b, II – e, III – a"], "A", 7))
# ---- 31-32 (8-bet) ----
Q.append(matching(31, 2.2, "Chizmada keltirilgan shaxslar va ularga tegishli ma'lumotlar to'g'ri moslashtirilgan javobni toping.",
    {"I": "Mendeleyev", "II": "V. Grinyar", "III": "T. Shvan"},
    {"a": "Barcha kimyoviy elementlar o'rtasidagi bog'liqlikni kashf qildi va davriy jadval yaratdi",
     "b": "Hamma atomlar og'ir yadroga ega ekanligini isbotladi", "c": "Xilma-xil organik moddalarni sintez qilish usulini kashf qildi",
     "d": "Siyraklashtirilgan havodagi katod nurlarini kashf qildi", "e": "Barcha organizmlarning hujayrali tuzilishi", "f": "“X” nurlarni kashf qildi"},
    ["I – c, II – e, III – f", "I – a, II – c, III – e", "I – b, II – e, III – f", "I – b, II – d, III – f"], "B", 8))
Q.append(single(32, 1.3, "Quyidagi Buyuk Britaniya bosh vazirlaridan qaysi biri davrida Yevropada eng ko'p ish o'rinlari yaratganligini aniqlang.",
    ["J.Meyjor", "U.Cherchill", "M.Tetcher", "D.Kameron"], "C", page=8))
# ---- 33-35 (9-bet): kalit rang bilan: 33 yashil=D, 34 qizil=C, 35 ko'k=B ----
Q.append(block("33-35-test topshiriqlariga mos keluvchi javoblarni (A-F) javob variantlaridan tanlang.",
    {"A": ("GFR NATOga a'zo bo'ldi", 1955), "B": ("1900-1903-yillardagi jahon iqtisodiy inqirozi bo'lib o'tdi", 1900),
     "C": ("“Berlin traktati” qabul qilindi", 1878),
     "D": ("Lyuksemburgning Shengen shahrida Fransiya hukumati Shengen kelishuvini imzoladi", 1985),
     "E": ("Birinchi jahon urushi Antantaning g'alabasi bilan tugadi", 1918), "F": ("San Stefano shartnomasi imzolandi", 1878)},
    [(33, 2.2, "Berilgan voqealardan qaysi biri keyiroq sodir bo'lgan?", "D"),
     (34, 2.2, "Qaysi voqea natijasida Avstriya – Vengriya Bosniya va Gersegovinani bosib olish huquqini qo'lga kiritdi?", "C"),
     (35, 2.2, "Qaysi voqea natijasida Germaniyada ishsizlikning ortishi, ish haqining yanada kamayishi sodir bo'ldi?", "B")], 9,
    flags=["Kalit manbada rang bilan ko'rsatilgan (33 yashil–D, 34 qizil–C, 35 ko'k–B) — tekshirilsin"]))
# ---- 36-45 ochiq ----
Q.append(op(36, "1943-yil 20-oktyabrda Toshkent shahrida musulmon vakillari qurultoyi bo'lib o'tdi. Unda O'rta Osiyo va Qozog'iston musulmonlari diniy boshqarmasining ta'sis etilishi asosiy masala qilib qo'yildi.", [
    part("a", "1943-yili O'rta Osiyo va Qozog'iston musulmonlari diniy boshqarmasining muftiysi etib saylanganligini aniqlang va yozing.", 1.1, ["Eshon Boboxon", "Eshon Boboxon ibn Abdulmajidxon", "Boboxon"]),
    part("b", "Nechanchi yilda bosh muftiy boshchiligida vakillar birinchi bor Saudiya Arabistoniga haj safariga yo'l oldilar.", 1.1, "1944", "year")], 9))
Q.append(op(37, "1860-yil – Angliya-Fransiya o'rtasida savdo shartnomasi imzolandi.", [
    part("a", "Bu davrda Fransiyada kim hukmronlik qilayotganligini aniqlang va yozing.", 1.5, ["Napoleon III", "Lui Napoleon Bonapart"]),
    part("b", "Bu davrda Napoleon III qaysi davlatning birlashishiga to'sqinlik qila olmay qoldi?", 1.7, "Germaniya")], 9))
Q.append(op(38, "VIII asrning boshlariga kelib mamlakatimizda Arab xalifaligi o'rnatildi.", [
    part("a", "Arab xalifaligi tomonidan O'rta Osiyoning egallanishiga kim boshchilik qilganligini aniqlang va yozing.", 1.5, ["Qutayba ibn Muslim", "Qutayba"]),
    part("b", "Qaysi arab xalifasi davrida Rofe ibn Lays boshchiligida Samarqandda qo'zg'olon boshlangan?", 1.7, ["Horun ar-Rashid", "Xorun ar-Rashid"])], 10))
Q.append(op(39, "IX asrda Tohiriylar davlat sifatida vujudga kelgan.", [
    part("a", "Ushbu davlatda qaysi hukmdor davrida davlat poytaxti ko'chirganligini aniqlang va yozing.", 1.5, ["Abul Abbos Abdulloh", "Abdulloh ibn Tohir", "Abdulloh"]),
    part("b", "Davlatning tugatilishida rol o'ynagan sulolani aniqlang.", 1.7, ["Safforiylar", "Safforiylar"])], 10))
Q.append(op(40, "1886-yildagi «Nizom»da hukumat tasarrufida qolayotgan bo'sh turgan davlat yerlariga rus aholisini joylashtirish muhim ekanligi qat'iy belgilab qo'yildi.", [
    part("a", "Ko'chib kelganlar necha yil davomida soliqlardan ozod etilganligini yozing.", 1.1, "5 yil", "number"),
    part("b", "Keyingi necha yil davomida soliqlarning yarmini to'lagan.", 1.1, "5 yil", "number")], 10))
Q.append(op(41, "“...........(a) o'lkasi boshqa o'lkalarga nisbatan tarixiy o'tmishi, etnografik xususiyatlarini hisobga olgan holda alohida e'tibor berilishini talab qiladi”, degan edi .......(b).\nNuqtalar o'rniga mos keluvchi javoblarni yozing.", [
    part("a", "(a) o'rniga mos so'zni yozing.", 1.1, "Turkiston"),
    part("b", "(b) o'rniga mos shaxsni yozing.", 1.1, ["Duxovskoy", "Duxovskiy"])], 10))
Q.append(op(42, "1857-yil – Buyuk Britaniya-Eron o'rtasida “Parij tinchlik shartnomasi” imzolandi.", [
    part("a", "Ushbu vaqtda Eronda qaysi sulola hukmronlik qilayotganligini aniqlang va yozing.", 1.1, ["Qojarlar", "Qajarlar"]),
    part("b", "Ushbu shartnomaga binoan Eron qayerlardan voz kechdi?", 1.1, ["Hirot va Afg'oniston", "Hirot, Afg'oniston"])], 11))
Q.append(op(43, "1873-yilda Xiva va Rossiya o'rtasida sulh shartnomasi imzolandi.", [
    part("a", "Ushbu shartnoma imzolangan qishloq nomini aniqlang va yozing.", 1.1, ["Gandimiyon", "Gandumiyon"]),
    part("b", "Ushbu shartnomaga binoan Xiva xonligi 2 million 200 ming rubl miqdoridagi tovonni necha yil davomida to'lashi belgilandi?", 1.1, "20 yil", "number")], 11))
Q.append(op(44, "Ushbu matnni o'qing va shu asosda berilgan topshiriqlarni bajaring.\nSovet hukumati bu jarayonni o'tkazishdan quyidagi maqsadlarni ko'zlagan edi: birinchidan, o'zbek xalqining tarixan tarkib topgan milliy axloqiy sharqona an'ana va qadriyatlarini yo'qotish va ma'naviyatimizga zarba berish; ikkinchidan, «xotinqizlarni ozod qilish» bahonasida sanoat korxonalari, kolxoz va sovxozlarda arzongarovda ishlaydigan qo'shimcha ishchi kuchlari sifatida ulardan foydalanish edi.", [
    part("a", "Harakatning sovet davridagi rasmiy nomini yozing.", 1.1, ["Hujum harakati", "Hujum"]),
    part("b", "Ushbu harakat eng faol o'tkazilgan yillarni aniqlang va yozing.", 1.1, ["1927-1928-yillar", "1927-1928"], "number")], 11))
Q.append(op(45, "XIV-XV asrlarda Temuriylar davrida ilm-fan va madaniyat yuksak darajada rivojlandi.", [
    part("a", "Ushbu davrda geometriya fani qanday atalganligini yozing?", 1.1, "Handasa"),
    part("b", "Ushbu davrda Hirot hududida nechta madrasa bo'lganligini aniqlang va yozing.", 1.1, "36 ta", "number")], 11))

SOURCE = {
    "file": "Tarix Milliy Sertifikat №8 Javobli.pdf",
    "label": "TMS IV variant",
    "authors": ["Azizjon Alijonov", "Javohir Usmonov"],
    "book_pages": "39-49",
    "obtained_from": "foydalanuvchi (mualliflar do'stlari)",
    "permission_status": "yozma ruxsat kutilmoqda",
    "transcription": "skan sahifalardan qo'lda (vizual) transkripsiya; kalit = mualliflarniki (qizil rang)",
}
TOPICS = {
    "1": "vatan_orta", "2": "jahon_qadimgi", "3": "jahon_orta", "4": "jahon_yangi", "5": "atamalar",
    "6": "atamalar", "7": "vatan_xx", "8": "jahon_yangi", "9": "jahon_eng_yangi", "10": "jahon_yangi",
    "11": "jahon_orta", "12": "vatan_xonlik", "13": "vatan_xx", "14": "vatan_xx", "15": "vatan_xx",
    "16": "vatan_xonlik", "17": "jahon_yangi", "18": "jahon_yangi", "19": "aralash", "20": "vatan_xx",
    "21": "vatan_orta", "22": "jahon_yangi", "23": "jahon_eng_yangi", "24": "vatan_xonlik", "25": "vatan_xonlik",
    "26": "vatan_xx", "27": "jahon_qadimgi", "28": "vatan_xx", "29": "vatan_xonlik", "30": "vatan_xonlik",
    "31": "jahon_yangi", "32": "jahon_eng_yangi", "33-35": "jahon_yangi", "36": "vatan_xx", "37": "jahon_yangi",
    "38": "vatan_orta", "39": "vatan_orta", "40": "vatan_xonlik", "41": "vatan_xonlik", "42": "jahon_yangi",
    "43": "vatan_xonlik", "44": "vatan_xx", "45": "vatan_orta",
}
write("v08", SOURCE, Q, TOPICS, "points — mualliflar ko'rsatgan og'irliklar (rasmiy emas)")
