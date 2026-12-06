#!/usr/bin/env python3
"""10-variant (TMS VIII) — skan PDF'dan qo'lda transkripsiya. Kalit — mualliflarniki (qizil rang).
Ishga tushirish: python3 scripts/build_v10.py [PDF yo'li]  (PDF berilsa rasmlar qayta qirqiladi)"""
import sys
import pathlib
sys.path.insert(0, str(pathlib.Path(__file__).parent))
from exambuild import single, chron, matching, table, block, op, part, crop, write  # noqa: E402

PDF = sys.argv[1] if len(sys.argv) > 1 else None
img = lambda page, rect, name: crop(PDF, page, rect, name) if PDF else f"/exam-img/{name}"
y = lambda text, year: {"text": text, "year": year}
TERMS = "Quyida berilgan atamalar va ularning izohi to'g'ri moslashtirilgan javobni toping."

Q = []
Q.append(single(1, 1.3, "Mil. avv. I asrda Rimda fuqarolar urushi qaysi tarixiy jarayon ortidan yuz bergan?",
    ["Sezar o'ldirilishi natijasida", "Harbiy boshliqlar real kuchga aylanishi",
     "Brut va Oktavian tarafdorlari kurashi natijasida", "Sarkardalar o'rtasida kurash avj olishi"], "D", page=1))
Q.append(single(2, 2.2, "Puni urushi davrida Zama jangining rimliklar uchun muhim ahamiyatga ega bo'lgan jihatini aniqlang.",
    ["Talangan o'lja va minglab qullar bilan Italiyaga qaytib keldilar", "Karfagen Rimga taslim bo'lishi",
     "Jangda Gannibalning halok bo'lishi", "Puni urushlaridagi eng yirik jang ekanligi"], "B", page=1))
Q.append(single(3, 1.3, "Ilk o'rta asrlarda qulchilikni tiklab, har qanday aybi uchun qulni qattiq jazolagan davlatni aniqlang.",
    ["Vizantiya", "Muqaddas Rim imperiyasi", "Franklar davlati", "Daniyaliklar"], "A", page=1))
Q.append(chron(4, 3.2, "Quyidagi tarixiy voqealar (ma'lumotlar) to'g'ri xronologik ketma-ketlikda ko'rsatilgan javobni toping.",
    [y("Vatikanga boshqa davlatlar bilan diplomatik munosabat o'rnatish huquqi berildi;", 1871),
     y("Xristo Botev turklar bilan bo'lgan jangda qahramonlarcha halok bo'ldi;", 1876),
     y("Peterburgda „Ishchilar sinfini ozod qilish uchun kurash ittifoqi“ tuzildi;", 1895),
     y("O'rta Osiyo hududi va Afg'oniston o'rtasidagi chegaraning Pomirdan o'tishi haqida shartnoma imzolandi;", 1891),
     y("Rossiya Koreyani Yaponiya ta'sir doirasi deb tan oldi;", 1905),
     y("Buyuk Britaniyada haftada 54 soatlik ish vaqti belgilandi;", 1875)],
    ["2, 4, 1, 3, 5, 6", "1, 6, 2, 4, 5, 3", "1, 6, 2, 4, 3, 5", "1, 6, 4, 2, 3, 5"], "C", 1))
Q.append(matching(5, 3.2, TERMS,
    {"I": "Firqa", "II": "Ispravnik", "III": "Avtonomiya", "IV": "Politsiya"},
    {"a": "Biror-bir hududning qonun bilan chegaralangan davlat hokimiyatini mustaqil amalga oshirish huquqi",
     "b": "Turkistonda sovet rejimiga qarshi istiqlolchilik harakati rahbari",
     "c": "Bitta tizim yoki shaklga keltirish",
     "d": "Maqsadi, g'oyasi, dunyoqarashining mushtarakligi jihatidan birlashgan kishilar guruhi",
     "e": "Uyezd politsiyasi boshlig'i",
     "f": "Jamoat xavfsizligini saqlovchi tashkilot"},
    ["I-d, II-f, III-a, IV-e", "I-b, II-c, III-f, IV-b", "I-d, II-e, III-a, IV-f", "I-b, II-f, III-d, IV-c"], "C", 2))
Q.append(matching(6, 3.2, TERMS,
    {"I": "Paranji", "II": "Chachvon", "III": "Eserlar", "IV": "Kadetlar"},
    {"a": "Sotsial revolyutsionerlar nomidan olingan bo'lib, ular sovetlar ichida dehqonlar manfaatini himoya qiluvchi guruh bo'lgan",
     "b": "Rossiyada 1905-yilda tashkil topgan, konstitutsion-demokratik partiya deb ataluvchi partiyaning a'zolari",
     "c": "Boshga yopinib yuradigan, bichimi keng va uzun to'n shaklidagi, soxta yengli yoping'ich",
     "d": "Shaharning o'zini o'zi boshqarish organi.",
     "e": "Rossiyada 1917-yilda tashkil topgan, konstitutsion-demokratik partiya deb ataluvchi partiyaning a'zolari",
     "f": "Otning dumi qilidan to'qilgan to'r parda"},
    ["I-c, II-f, III-a, IV-e", "I-f, II-c, III-e, IV-b", "I-c, II-b, III-a, IV-f", "I-c, II-f, III-a, IV-b"], "D", 2))
Q.append(single(7, 2.2, "Tarixiy shaxsni aniqlang.\nU yaxshi harbiy tayyorgarlik ko'rgan qo'shin tuza oldi. Yirik feodallarni o'z qo'shiniga ega bo'lish huquqidan mahrum etdi. Mamlakatda iqtisodiyotni yuksaltirishga qaratilgan qator islohotlar o'tkazdi. Fuqarolarni o'zlari oldin shug'ullangan mehnat faoliyatini davom ettirishga chaqirdi.",
    ["Yustinian I", "Filip IV", "Abbos I", "Kassa"], "D", page=3))
Q.append(single(8, 2.2, "Tarixiy shaxsni aniqlang.\nU mamlakat prezidenti etib saylangach SSSR bilan barcha aloqalarni uzib, AQSH bilan yaqinlashdi va uning yordamida iqtisodiy rivojlanishni boshladi. 1981-yil 6-oktabrda uning o'ldirilishi ham yangi iqtisodiy kursni o'zgartira olmadi.",
    ["Jamol Abdul Nosir", "Ja'far Nimeyri", "Anvar Sadat", "Muammar Qazzofiy"], "C", page=3))
Q.append(single(9, 2.2, "Tarixiy davlatni aniqlang.\n1998-yili YIM hajmi 1991-yilga nisbatan ikki marta kamayib ketdi. Mamlakatda oziq-ovqat tanqisligi yuz berdi, aholining yashash darajasi keskin tushib ketdi. Bir qator kundalik iste'mol mollarini fuqarolar o'rtasida bepul tarqatish va xizmatlarni bepul ko'rsatish to'g'risida qaror qabul qilinishi ahvolni biroz yaxshiladi. Gaz qazib chiqarishning o'sishi ham mamlakat iqtisodiga katta madad bo'ldi.",
    ["Belorus", "Turkmaniston", "Qirg'iziston", "Ukraina"], "B", page=3))
Q.append(single(10, 2.2, "Quyida berilgan ma'lumotlar qaysi tarixiy davlat haqida ekanligini aniqlang.\nBu xalqning matematika, astronomiya, geografiya, tibbiyot, botanika va boshqa ilm-fan sohalarida chuqur bilimlari bo'lgan. Ularning aniq taqvimi 12 oyga bo'lingan. Tabiblar insonning bosh suyagida jarrohlik muolajalarini amalga oshirishni bilganlar.",
    ["Inklar", "Hindlar", "Mayyalar", "Asteklar"], "A", page=3))
Q.append(single(11, 3.2, "Abulfayzxon Buxoro taxtiga o'tirgach vaqtini ko'ngilxushlik ishlariga sarflab, davlat ishlarini deyarli nazorat qilmay qo'ydi. Bir qancha hududlar amalda mustaqil bo'lib oldilar. Quyidagilardan ushbu hududlar to'g'ri berilgan javobni aniqlang.\n1) Farg'ona; 2) Turkiston; 3) Samarqand; 4) Toshkent; 5) Badaxshon; 6) Samarqand; 7) Balx; 8) Qarshi;",
    ["1, 4, 5, 6, 7, 8", "1, 3, 5, 6, 7, 8", "1, 2, 5, 6, 7, 8", "1, 2, 4, 6, 7, 8"], "B", page=3,
    flags=["Manbada 3) va 6) ikkalasi ham 'Samarqand' — biri boshqa hudud (masalan, Shahrisabz) bo'lishi kerak; tekshirilsin"]))
Q.append(single(12, 1.3, "Quyida berilgan ma'lumotlardan qaysi biri XIX asr O'rta Osiyo davlatlari tarixi uchun xos emas?",
    ["Amir Avazbiy o'g'li Shermuhammad Xiva xonligida saroy kotibi etib tayinlandi;", "Qo'qon xonligida jami 30 ming askar bor edi;",
     "Qo'qon xonligida nisbatan zamonaviy to'pchi qo'shini tuzildi;", "Xiva xonligida ichkilikni ta'qiqlagan hukmdor vafot etdi"], "A", page=3,
    flags=["Manbadagi qizil izohlar (Munis/1800 y, XIX asr 30-40 y, Xudoyorxon, M. Rahim I/1825) olib tashlandi"]))
Q.append(single(13, 3.2, "1924-yil 15-iyulda RKP(b) MK O'rta Osiyo byurosi yangi tashkil etiladigan milliy respublikalar va oblastlarning muvaqqat byurosini tashkil etdi. O'zbeklar byurosi tarkibiga kiritilgan shaxslarni aniqlang.\n1) Fayzulla Xo'jayev; 2) Usmonxo'ja Po'latxo'jayev; 3) Rustam Islomov; 4) Akmal Ikromov; 5) Qori Yo'ldosh Po'latov; 6) Shamsutdin Badriddinov; 7) Muxtorjon Saidjonov; 8) Kalugin a'zo sifatida; 9) Inoyatov nomzod sifatida",
    ["1, 3, 4, 5, 7, 8, 9", "1, 2, 4, 5, 7, 8, 9", "1, 3, 4, 6, 7, 8, 9", "1, 2, 4, 6, 7, 8, 9"], "A", page=3))
Q.append(single(14, 1.3, "O'zbekiston Respublikasi quyidagi qaysi davlat bilan 2012-yilda “Strategik sheriklik munosabatlari o'rnatish to'g'risidagi qo'shma bayonot” imzolagan?",
    ["Xitoy", "Hindiston", "Rossiya", "AQSh"], "A", page=3))
Q.append(single(15, 2.2, "Mustaqil O'zbekiston tarixi bilan bog'liq TO'G'RI ma'lumotlarni aniqlang.\n1) O'zbekiston Respublikasi Konstitutsiyasining 93-moddasiga muvofiq Prezident mamlakat Qurolli Kuchlarining Oliy Bosh Qo'mondoni hisoblanadi;\n2) O'zbekiston Respublikasining “Tashqi siyosiy faoliyat konsepsiyasi”da O'zbekiston Respublikasi Qurolli Kuchlari xorijdagi tinchlikparvarlik operatsiyalarida ishtirok etadi degan qoida belgilab qo'yilgan;\n3) O'zbekiston Respublikasi Prezidenti Sh.M.Mirziyoyev BMT Bosh Assambleyasining 72-sessiyasida Bosh Assambleyaning “Ma'rifat va diniy bag'rikenglik” deb nomlangan maxsus rezolyutsiyasini qabul qilish taklifini ilgari surdi;\n4) O'zbekiston Respublikasi Prezidenti Sh. M. Mirziyoyev Qozog'iston Prezidenti Nursulton Nazarboyevni “El-yurt hurmati” ordeni bilan taqdirlagan;\n5) O'zbekiston Respublikasi Prezidenti Sh.M.Mirziyoyev tashabbusi bilan 2017-yil “Zulfiya” nomidagi davlat mukofoti ta'sis etildi;\n6) O'zbekiston Liberal-demokratik partiyasi (O'zLiDeP) 1991-yildan 2021-yilga qadar barcha Prezident saylovlarida hamda parlament saylovlarida ishtirok etib, parlamentda o'z fraksiyasini tashkil etishga erishdi;\n7) O'zbekiston Respublikasi Konstitutsiyasining 101-moddasiga ko'ra hokimlarning vakolat muddati – 5 yil.",
    ["1, 3, 4, 7", "2, 3, 6, 7", "1, 4, 5, 6", "2, 4, 5, 7"], "A", page=4,
    flags=["Konstitutsiya moddalari 2023-yilgi yangi tahrirdan oldingi raqamlar bo'yicha — tekshirilsin"]))
Q.append(chron(16, 2.2, "Quyidagi tarixiy voqealar (ma'lumotlar) to'g'ri xronologik ketma-ketlikda ko'rsatilgan javobni toping.",
    [y("Qo'qon xonligiga asos solindi;", 1709),
     y("Xurosonda tohiriylar sulolasi hukmronligi tugadi;", 873),
     y("Xorazmda Anushteginiylar sulolasi hukmronligi boshlandi;", 1097),
     y("Buxoro amirligida Amir Haydarning hukmronligi boshlandi;", 1800),
     y("Xurosonda Abulqosim Boburning hukmronligi tugadi;", 1457),
     y("To'ng Yabg'u hukmronligi davrida G'arbiy Turk xoqonligi nihoyatda kuchaydi.", 618)],
    ["2, 6, 3, 5, 1, 4", "6, 2, 3, 5, 1, 4", "3, 5, 6, 4, 1, 2", "6, 3, 2, 5, 4, 1"], "B", 4,
    flags=["Yillar manbada yo'q — transkripsiyada qo'shildi (kartochkalar uchun), tekshirilsin"]))
Q.append(single(17, 2.2, "Xaritada yulduzcha ostida berilgan davlat tarixiga oid bo'lmagan ma'lumotlarni toping.",
    ["2, 3, 4, 6", "1, 2, 5, 6", "1, 3, 4, 5", "3, 4, 5, 6"], "A",
    items=["Xonlikning janubiy chegaralari Qorategin, Ko'lob, Darvoz, Sho'g'non singari tog'li o'lkalarni o'z ichiga olgan;",
           "Askarlik xizmatida bo'lganlar soliqlardan ozod qilingan;",
           "Tarkibida 40 ta viloyat bo'lgan;",
           "Asosiy soliq solg'ut deb atalgan. Harbiy majburiyatda har bir erkak kishi oziq-ovqati, qurol-aslahasi bilan birga qatnashishi kerak bo'lgan;",
           "Hududida yirik sug'orish inshootlari – Shahrixonsoy, Andijonsoy, Marg'ilonsoy, Yangiariq, Ulug'nor, Qoradaryo kabilar bo'lgan;",
           "18 ta beklik, 2 ta noiblikka bo'lingan va ularni xon tomonidan tayinlangan beklar va to'ralar boshqargan."],
    kind="image", page=4, image=img(4, (0.525, 0.403, 0.925, 0.583), "v10_q17_map.png"),
    flags=["Manbadagi qizil izohlar (Xiva, Buxoro) olib tashlandi"]))
Q.append(table(18, 3.2, "Tarixiy voqea va uning natijasi o'zaro mos berilmagan qatorlarni aniqlang.",
    {"headers": ["№", "Voqea", "Natija"],
     "rows": [["1", "Gandimiyon shartnomasi imzolandi", "Xiva xonligi 1 million rubl miqdoridagi tovonni 20 yil davomida to'lashi belgilandi"],
              ["2", "Zirabuloq shartnomasi imzolandi", "Samarqand, Kattaqo'rg'on shaharlari Rossiya imperiyasi ixtiyoriga o'tdi"],
              ["3", "Xiva xonligiga Perovskiy hujumi", "Muvaffaqiyatsiz tugagan"],
              ["4", "M. Chernyayev tezlik bilan Toshkentni bosib olmoqchi bo'ldi.", "Himoyachilar Turkistonga chekinishga majbur qildi"],
              ["5", "Buxoroga A. Byorns elchiligi", "Amir tomonidan qatl qilinadi"]]},
    [], ["2, 3, 5", "3, 4, 5", "1, 3, 4", "1, 4, 5"], "D", 5, kind="table_select",
    flags=["Manbadagi qizil izohlar (2 mln 200 ming, Chimkent, Ch. Stoddart) olib tashlandi"]))
Q.append(table(19, 3.2, "Jadvalda harflar bilan belgilangan kataklarga quyida berilgan ma'lumotlardan moslarini qo'yib to'g'ri javobni toping.",
    {"headers": ["Asr", "O'zbekiston tarixidagi voqea", "Jahon tarixidagi voqea"],
     "rows": [["a", "Turk xoqonligining ikki qismga bo'linib ketishi", "b"], ["c", "d", "Fransiyada “Jakeriya” qo'zg'olonining sodir bo'lishi"],
              ["X", "e", "f"], ["g", "Somoniylar sulolasidan bo'lgan hukmdor Ismoil Somoniy hukmronligining boshlanishi", "h"],
              ["i", "j", "Rossiya mutlaq monarxiyaga aylandi"], ["XIX", "k", "l"]]},
    ["Birinchi slavyan davlati Bolgariyaning tashkil topishi", "XVII asr", "Samarqandda Xorazmshohga qarshi isyon ko'tarilishi",
     "Chig'atoy ulusining ikki qismga bo'linishi", "XV asr", "XIV asr", "Buxoroga Florio Beneveni elchiligining kelishi", "XVIII asr",
     "Eftaliylarning O'rta Osiyoga kirib kelishi", "V asr", "Qo'qon xonligida “Po'latxon” qo'zg'olonining sodir bo'lishi", "VI asr",
     "Xalqaro sotsialistik ishchi partiyalari uyushmasi – II Internatsionalning tashkil etilishi", "IX asr",
     "Xitoyda Sun sulolasining hukmronligining boshlanishi", "Oleg Kiev Rusi davlatiga asos soldi", "X asr",
     "Xitoyda Suy sulolasi hukmronligining boshlanishi",
     "O'rta Osiyoda yirik mansabdorlarning davlat oldidagi xizmati uchun yer va suvdan iborat katta-katta mulklar iqto tarzida in'om qilina boshlaydi",
     "Vizantiyaga slavyan qabilalari ko'chib kelib o'rnasha boshladi"],
    ["a-12, b-20, c-6, d-4, e-19, f-15, g-14, h-16, i-2, j-7, k-11, l-13", "a-12, b-20, c-6, d-4, e-19, f-15, g-17, h-16, i-8, j-7, k-11, l-13",
     "a-12, b-20, c-6, d-4, e-19, f-15, g-14, h-16, i-8, j-7, k-11, l-13", "a-12, b-20, c-5, d-4, e-19, f-15, g-14, h-16, i-8, j-7, k-11, l-13"], "C", 5))
Q.append(single(20, 3.2, "Quyidagi ma'lumotlarni tahlil qilib, Eyler-Venn diagrammasiga mos keladigan javobni aniqlang. (XIX asrning II yarmi – XX asrning I yarmi)\nI — Italiya; II — Avstriya-Vengriya; III — ikkalasiga ham tegishli.",
    ["I – 3; II – 1,2; III – 5", "I – 1,4; II – 2; III – 5", "I – 1; II – 3; III – 5", "I – 1,2; II – 3; III – 4"], "B",
    items=["Usmonli davlati bilan bo'lgan jangda g'alaba qozonadi;",
           "XIX asr oxirida ayrim siyosatchi arboblar trializm talabi bilan chiqdilar;",
           "Bu davrda Yevropada maydoni bo'yicha 3-o'rinda edi;",
           "Bu davrda mamlakat tashqi siyosatida “Irredentizm” tarafdorlarining ta'siri kuchaydi;",
           "“Uchlar ittifoqi” tarkibiga kirgan;",
           "Bu davrda armiyasida xizmat qilayotgan rus zobitlarini nemis zobitlari bilan almashtirdi."],
    kind="venn", page=6, image=img(6, (0.06, 0.112, 0.45, 0.235), "v10_q20_venn.png"),
    flags=["Kalit B da 3 va 6-ma'lumotlar hech qaysi to'plamga kirmaydi (Avstriya-Vengriya maydoni bo'yicha Yevropada 2-o'rinda edi) — tekshirilsin"]))
Q.append(single(21, 1.3, "O'rta asrlarda Angliyada qaysi hukmdor davrida qirol hokimiyati kuchayib borgan?",
    ["Amvrosiy Avrelian", "Genrix VII Tyudor", "Genrix II", "Richard II"], "B", page=6))
Q.append(single(22, 2.2, "XIX asr 80-yillarida AQSH Kongressi hindularga fermerlik faoliyati bilan shug'ullanishga imkon beruvchi qonun qabul qildi. Biroq qonun amalga oshmay qolaverdi.\nQuyida keltirilgan omillardan qaysilari bunga sabab BO'LGAN?\n1) Hindularga ajratilgan yer maydonlarining unumsizligi; 2) Yirik pomeshchiklar tazyiqlari; 3) Hindularning birlasha olmaganliklari; 4) Fermerlik hindularning jamoaviy turmush tarziga zid kelishi.",
    ["1, 4", "1, 2", "2, 3", "3, 4"], "A", page=6))
Q.append(single(23, 2.2, "Quyidagi qaysi davlatda 2006-yili mamlakatda ikki yuzdan oshiq kishi, jumladan, yetti nafar balog'at yoshiga yetmagan bolalar qatl qilindi?",
    ["Afg'oniston", "Eron", "Kuba", "Xitoy"], "B", page=6))
Q.append(single(24, 1.3, "XVIII asr boshlarida quyidagi qaysi davlat/hududda aholi pul islohotidagi adolatsizlikka chiday olmay qo'zg'olon ko'tardi, biroq qo'zg'olon shafqatsizlarcha bostirildi?",
    ["Qoraqalpoqlarda", "Buxoro xonligida", "Qo'qon xonligida", "Xiva xonligida"], "B", page=6))
Q.append(single(25, 1.3, "Buxoro xonligida qaysi xon o'tkazgan islohotlar oqibatida davlatchilik asoslari zaiflashganini aniqlang?",
    ["Vali Muhammad", "Abulfayzxon", "Abdulazizxon", "Nodir Muhammad"], "D", page=6))
Q.append(single(26, 2.2, "Ilk o'rta asrlardagi shahriston qurilishi qaysi shaharlardagi arxeologik tadqiqotlar orqali o'rganilgan?\n1) Quva 2) Panjikent 3) Poykand 4) Afrosiyob 5) Varaxsha 6) Vardonze",
    ["2, 3, 4", "2, 4, 6", "2, 3, 5", "2, 4, 5"], "D", page=6))
Q.append(single(27, 2.2, "O'zaro muvofiqlik saqlangan javobni toping.\nI. Yassaviya tariqati; II. Naqshbandiya tariqati; III. Kubroviya tariqati.\na) XI asr; b) XII asr; c) XIII asr; d) XIV asr.\n1) mashaqqatli mehnat va aziyat shariat yo'lida bo'lmog'i hamda tarkidunyochilik targ'ib etilsada, inson zoti sharif darajasida ulug'lanadi\n2) xalqqa va Vatanga bo'lgan muhabbat nihoyatda kuchli bo'lib, har qanday og'ir damlarda ham omma bilan birga bo'lish, Vatanni mudofaa qilish va uning mustaqilligi uchun kurashga da'vat etiladi\n3) insonlarni halol va pok bo'lishga, o'z mehnati bilan kun kechirishga, muhtojlarga xayr-ehson berishga, sofdil va kamtar bo'lishga chaqiradi",
    ["I – a,1; II – d,3; III – b,2", "I – b,1; II – d,3; III – b,2", "I – b,1; II – d,3; III – c,2", "I – a,1; II – c,3; III – b,2"], "B", page=7))
Q.append(single(28, 1.3, "Mil. avv. IV asrda Afina akademiyasiga kim asos solgan?",
    ["Suqrot", "Platon", "Demokrit", "Arximed"], "B", page=7))
Q.append(single(29, 1.3, "Quyidagi qaysi asarda, uni yozgan muallifning xalqparvarligi va xalq holiga befarq emasligi yorqin ifodasini topgan?",
    ["«Qish» g'azali", "“Irfon”", "“Manozir ul-kavokib”", "“Tarixi muxojiron”"], "A", page=7))
Q.append(matching(30, 2.2, "Mualliflar va ularning asarlari to'g'ri moslashtirilgan javobni toping.",
    {"I": "L. N. Tolstoy", "II": "F. M. Dostoyevskiy", "III": "A. S. Pushkin"},
    {"a": "«Kapitan qizi»", "b": "«Uxlayotgan go'zal»", "c": "«Shayton shogirdi»", "d": "«Kazaklar»", "e": "«Shelkunchik»", "f": "«Telba»"},
    ["I – a, II – b, III – d", "I – d, II – f, III – a", "I – f, II – a, III – d", "I – a, II – f, III – d"], "B", 7))
Q.append(matching(31, 2.2, "Chizmada keltirilgan shaxslar va ularga tegishli ma'lumotlar to'g'ri moslashtirilgan javobni toping.",
    {"I": "Rokfeller", "II": "Morgan", "III": "Karnegi"},
    {"a": "Po'lat sohasida monopoliya o'rnatgan edi", "b": "„Standart oyl“ trestini tashkil etadi", "c": "Moliya sohasida monopoliya o'rnatgan edi",
     "d": "Neft sohasida monopoliya o'rnatgan edi", "e": "XX asr boshlarida o'zining ko'p millionli mulkini sotgan", "f": "Avtomobil qiroliga aylangan"},
    ["I – b,d; II – c,e; III – d", "I – b,d; II – c; III – a,e", "I – a,e; II – c; III – b,d", "I – b,f; II – e; III – d,c"], "B", 8))
Q.append(single(32, 1.3, "XX asr boshida qaysi davlatda ijtimoiy harakatda ikki asosiy oqim mavjud edi. Ulardan biri – jamiyatni parlament yo'li bilan (islohotlar orqali) qayta qurish, ikkinchisi esa noqonuniy yo'l bilan (qurolli qo'zg'olon) qayta qurish yo'li edi. Ikkinchi yo'l bora-bora o'z ta'sirini butunlay yo'qotdi?",
    ["Buyuk Britaniya", "Germaniya", "Rossiya", "Fransiya"], "D", page=8))
Q.append(block("33-35-test topshiriqlariga mos keluvchi javoblarni (A-F) javob variantlaridan tanlang.",
    {"A": ("Argentinada defolt e'lon qilindi", 2001), "B": ("Peruda «Oydin yo'l» qo'zg'olonchi-terrorchilik tashkiloti faollashdi", 1992),
     "C": ("Meksikada 1994-yil dekabrda moliyaviy-iqtisodiy inqiroz boshlandi", 1994), "D": ("Birinchi jahon urushi", 1914),
     "E": ("Turkiya o'zini moliyaviy bankrot deb e'lon qildi", 1876), "F": ("“Qrim urushi”da Turkiya qo'li baland keldi", 1853)},
    [(33, 2.2, "Berilgan voqealardan qaysi biri eng avval sodir bo'lgan?", "F"),
     (34, 2.2, "Qaysi voqea Lotin Amerikasi mamlakatlaridagi neoliberal tajribalarga nuqta qo'ydi?", "A"),
     (35, 2.2, "Qaysi voqea natijasida Turkiyaning Buyuk Britaniya va Fransiyaga qaramligi yanada kuchaydi?", "F")], 9,
    flags=["Kalit manbadagi rang belgilaridan olingan: 33 va 35 ikkalasi ham F (Qrim urushi) — 35 uchun E (bankrot) ham mumkin; tekshirilsin",
           "Yillar manbadagi izohlardan; E manbada 1876 (odatda 1875-yil deyiladi)"]))
Q.append(op(36, "Mali davlat sifatida VIII asrda vujudga keladi.", [
    part("a", "Uning keyingi rivojlanishiga qaysi davlatning rivoji to'sqinlik qilganini aniqlang va yozing.", 1.1, ["Gana"]),
    part("b", "Mali aholisi nechanchi asrda islomni qabul qilganligini yozing.", 1.1, ["XI asr", "XI", "11-asr"])], 9))
Q.append(op(37, "1870-yilning 3-oktabrida Fransiya qo'shini himoyasida bo'lgan italyan qo'shini tomonidan egallangan Rim shahri Italiya qirolligi poytaxtiga aylantirildi.", [
    part("a", "Papa hokimiyati qaysi saroy bilan cheklab qo'yildi.", 1.5, ["Vatikan", "Vatikan saroyi"]),
    part("b", "Bungacha qaysi papa Rim shahrining Italiyaga qo'shilishiga qarshilik qilayotgan edi?", 1.7, ["Piy IX", "papa Piy IX"])], 9,
    flags=["37-savol shartida 'Fransiya qo'shini himoyasida bo'lgan Rim' nazarda tutilgan bo'lishi mumkin — manba matni o'zgartirilmadi"]))
Q.append(op(38, "1950-yili Amerikaning “Aramko” kompaniyasi bilan neft qazib olish to'g'risida kelishuvga erishgandan so'ng Saudiya Arabistoni mamlakati boylikning timsoliga aylandi.", [
    part("a", "1960-yillarda musulmon dunyosida qaysi Saudiya podshohining obro'si ortib bordi?", 1.3, ["Feysal", "Faysal"]),
    part("b", "Qaysi shaharda bo'lgan Arab mamlakatlari rahbarlari kengashida ushbu Saudiya podshosining taklifi bilan “Islom konferensiyasi” tashkiloti tuzildi?", 1.7, ["Rabot", "Rabat"])], 10))
Q.append(op(39, "XX asr 1990-yillarida «neoliberal islohot yutuqlarining namoyishi» bo'lgan Argentina iqtisodiyoti qattiq zarar ko'rdi.", [
    part("a", "Nechanchi yili Argentinada defolt e'lon qilinishi jahon tarixidagi eng yirik bankrot holati bo'ldi?", 1.5, "2001", "year"),
    part("b", "XX asrning 90-yillarida qaysi davlatda bo'lgan iqtisodiy inqirozda milliy valuta – peso keskin tushib ketdi, amalda milliy moliya tizimi izdan chiqdi, 20 ming korxona xonavayron bo'ldi, mamlakat YIMi keskin tushib ketdi?", 1.7, ["Meksika"])], 10))
Q.append(op(40, "Yevropa davlatlari Turkiya ichki ishlariga aralashishni tobora kuchaytirdilar.", [
    part("a", "Nechanchi yili Rossiyaning Turkiyaga qaram o'lkalarda mustahkamlanib olishga urinishlari ular o'rtasidagi urushni keltirib chiqardi?", 1.1, "1853", "year"),
    part("b", "Bu vaqtda Rossiya imperatori kim ekanligini aniqlang va yozing.", 1.1, ["Nikolay I"])], 10))
Q.append(op(41, "Hindiston – XXI asrda dunyoning iqtisodiy yetakchilaridan biriga aylanishga da'vo qilayotgan mamlakat. (a).....-yili Hindiston bosh vaziri bo'lgan (b).........ham islohotlar siyosatini davom ettirmoqda.\nNuqtalar o'rniga mos keluvchi javoblarni yozing.", [
    part("a", "(a) o'rniga mos javob", 1.1, "2014", "year"),
    part("b", "(b) o'rniga mos javob", 1.1, ["Narendra Modi", "Modi"])], 11))
Q.append(op(42, "XVIII-XIX asrning birinchi yarmida qoraqalpoq adabiyotining ko'zga ko'ringan bir nechta namoyandalari qalam tebratganlar.", [
    part("a", "Qaysi adib boshlang'ich ta'limni Mo'ynoqdagi eski maktabda o'qidi. Keyin Xivadagi Sherg'ozixon madrasasida ilm oladi?", 1.1, ["Ajiniyoz"]),
    part("b", "Ushbu adibning „Qiz Mengesh bilan aytishuv“ asari qachon yozilgan?", 1.1, "1878", "year")], 11,
    flags=["42b: kalit 1878 — Ajiniyoz 1878-yilda vafot etgan, asar odatda 1850-yillarga oid deyiladi; tekshirilsin"]))
Q.append(op(43, "1856—1860-yillari Ikkinchi afyun urushi ro'y berdi.", [
    part("a", "Xitoy qaysi davlatlarning birlashgan qo'shinlaridan qaqshatqich zarbaga uchradi?", 1.1, ["Britaniya va Fransiya", "Buyuk Britaniya va Fransiya", "Angliya va Fransiya"]),
    part("b", "Dengiz savdosida ustunlikni egallagan qaysi davlat Xitoyda hammadan ko'proq imtiyozga ega bo'lib oldi?", 1.1, ["Buyuk Britaniya", "Angliya", "Britaniya"])], 11))
Q.append(op(44, "XX asrning 60-yillari AQSHda ommaviy norozilik harakatlari avj oldi.", [
    part("a", "1968-yil 4-aprel kuni qaysi shaharda fuqarolar tengligi uchun harakatning eng mashhur rahbari, ruhoniy Martin Lyuter King o'ldirildi?", 1.1, ["Memfis", "Memfisda"]),
    part("b", "Shunday murakkab sharoitda 1968-yili bo'lib o'tgan saylovlarda respublikachilardan kim AQSH prezidenti etib saylandi?", 1.1, ["Richard Nikson", "Nikson"])], 11))
Q.append(op(45, "VIII asr o'rtalarida Yettisuv o'lkasida Qarluqlar davlati tashkil topdi.", [
    part("a", "Bu davlatning poytaxti qaysi shahar ekanligini aniqlang va yozing.", 1.1, ["Suyob"]),
    part("b", "Nechanchi asrda qarluqlarning kattagina qismi musulmon bo'lgan?", 1.1, ["X asr", "X asr o'rtalari", "10-asr"])], 11))

SOURCE = {
    "file": "Tarix Milliy Sertifikat №10 Javobli.pdf",
    "label": "TMS VIII variant",
    "authors": ["Azizjon Alijonov", "Javohir Usmonov"],
    "book_pages": "87-97",
    "obtained_from": "foydalanuvchi (mualliflar do'stlari)",
    "permission_status": "huquqshunoslar bilan maslahatlashilgan (2026-12-06, egasi so'zi)",
    "transcription": "skan sahifalardan qo'lda (vizual) transkripsiya; kalit = mualliflarniki (qizil rang)",
}
TOPICS = {
    "1": "jahon_qadimgi", "2": "jahon_qadimgi", "3": "jahon_orta", "4": "jahon_yangi", "5": "atamalar",
    "6": "atamalar", "7": "jahon_yangi", "8": "jahon_eng_yangi", "9": "jahon_eng_yangi", "10": "jahon_orta",
    "11": "vatan_xonlik", "12": "vatan_xonlik", "13": "vatan_xx", "14": "vatan_xx", "15": "vatan_xx",
    "16": "aralash", "17": "vatan_xonlik", "18": "vatan_xonlik", "19": "aralash", "20": "jahon_yangi",
    "21": "jahon_orta", "22": "jahon_yangi", "23": "jahon_eng_yangi", "24": "vatan_xonlik", "25": "vatan_xonlik",
    "26": "vatan_orta", "27": "vatan_orta", "28": "jahon_qadimgi", "29": "vatan_xx", "30": "jahon_yangi",
    "31": "jahon_yangi", "32": "jahon_yangi", "33-35": "aralash", "36": "jahon_orta", "37": "jahon_yangi",
    "38": "jahon_eng_yangi", "39": "jahon_eng_yangi", "40": "jahon_yangi", "41": "jahon_eng_yangi", "42": "vatan_xonlik",
    "43": "jahon_yangi", "44": "jahon_eng_yangi", "45": "vatan_orta",
}
write("v10", SOURCE, Q, TOPICS, "points — mualliflar ko'rsatgan og'irliklar (rasmiy emas)")
