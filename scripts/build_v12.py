#!/usr/bin/env python3
"""12-variant ("Milliy sertifikat – I") — skan PDF'dan qo'lda transkripsiya. Kalit — manbadagi qizil rang.
Ishga tushirish: python3 scripts/build_v12.py [PDF yo'li]  (PDF berilsa rasmlar qayta qirqiladi)"""
import sys
import pathlib
sys.path.insert(0, str(pathlib.Path(__file__).parent))
from exambuild import single, chron, matching, table, block, op, part, crop, write  # noqa: E402

PDF = sys.argv[1] if len(sys.argv) > 1 else None
img = lambda page, rect, name: crop(PDF, page, rect, name) if PDF else f"/exam-img/{name}"
y = lambda text, year: {"text": text, "year": year}

Q = []
Q.append(single(1, 1.3, "Qadimgi Misrda So'nggi podsholikning tugatilishi qaysi voqea natijasida sodir bo'ldi?",
    ["Ko'p yillar mobaynida «nom»lar hukmdorlari o'z mol-mulkini ko'paytirib olishi", "Kambiz II tomonidan Misrning egallanishi",
     "Ichki nizo va bo'ysundirilgan qabilalarning qo'zg'olonlari", "Giksoslarning bosqini"], "B", page=1))
Q.append(single(2, 2.2, "Xamurappi qonunlarining qadimgi Bobil davlati uchun muhim bo'lgan jihatini aniqlang.",
    ["jamiyatda talon-taroj va o'g'rilik kabi jinoyatlarni to'xtatishda katta ahamiyatga ega bo'ldi", "Qurg'oqchilikka barham bergan",
     "Yirik shaharlarning shakllanishida muhim rol o'ynagan", "Bobil va qo'shni o'lkalar o'rtasida savdo ishlarida muhim rol o'ynagan"], "A", page=1))
Q.append(single(3, 1.3, "Quyidagilardan turli davlatlarda XIV asrda hokimiyatga kelgan sulolalarni aniqlang.",
    ["Min va Tyudorlar", "Yuan va Li", "Yuan va Tyudorlar", "Min va Li"], "D", page=1))
Q.append(chron(4, 3.2, "Quyidagi tarixiy voqealar (ma'lumotlar) to'g'ri xronologik ketma-ketlikda ko'rsatilgan javobni toping.",
    [y("“Monro doktrinasi” qabul qilindi;", 1823), y("Hind daryosi bo'yida yashovchi afg'on qabilalari inglizlarga bo'ysundirildi;", 1849),
     y("Angliya-Fransiya o'rtasida savdo shartnomasi imzolandi;", 1860), y("Bolgariyada milliy ozodlik harakatlarining rahbari Vasil Levskiy qatl etildi;", 1873),
     y("Italiya davlati tarkibiga Rim viloyati qo'shib olindi;", 1870), y("Fransiyada Uchinchi Respublikasi e'lon qilindi.", 1870)],
    ["1, 2, 3, 5, 4, 6", "1, 2, 3, 4, 5, 6", "1, 3, 2, 5, 4, 6", "1, 2, 3, 5, 6, 4"], "A", 1,
    flags=["Kalit 1,2,3,5,4,6: 4 (1873) 6 (1870) dan oldin turibdi — 5 va 6 ikkalasi 1870, 4 esa 1873; kalit tekshirilsin"]))
Q.append(matching(5, 3.2, "Quyida berilgan atamalar va ularning izohi to'g'ri moslashtirilgan javobni toping.",
    {"I": "Irratsionallik", "II": "Unifikatsiya", "III": "Populizm", "IV": "Immigratsiya"},
    {"a": "voqelikni bilishda ongning imkoniyatini rad etuvchi yoki uni juda cheklangan deb biluvchi falsafiy konsepsiya",
     "b": "saralangan fuqarolarning ehtiyojlariga emas, xalq ommasi ehtiyojlariga qaratilgan siyosiy pozitsiya yoki nutq shakli",
     "c": "aholining bir mamlakatdan boshqasiga vaqtincha yoki doimiy yashash uchun ko'chib o'tishi",
     "d": "mafkuraviy rejim shakli bo'lib, totalitar jamiyatda aholini keng miqyosda ommaviy ravishda mafkuraviy qayta tarbiyalash vositasidir",
     "e": "bitta tizim yoki shaklga keltirish",
     "f": "suveren davlatlar o'rtasida tovarlar, xizmatlar, moliya, investitsiya, ishchi kuchi erkin harakatlanadigan iqtisodiy kenglikni tashkil qilish jarayoni"},
    ["I-a, II-e, III-f, IV-c", "I-b, II-f, III-e, IV-c", "I-b, II-d, III-f, IV-c", "I-a, II-e, III-b, IV-c"], "D", 1))
Q.append(matching(6, 3.2, "Quyida berilgan atamalar va ularning izohi to'g'ri moslashtirilgan javobni toping.",
    {"I": "Strategiya", "II": "Konsepsiya", "III": "Seminariya", "IV": "Innovatsiya"},
    {"a": "uzoqqa boruvchi ta'sir vositalari va uslublari; maqsadni istiqbolli dinamik aniqlab olish",
     "b": "saralangan fuqarolarning ehtiyojlariga emas, xalq ommasi ehtiyojlariga qaratilgan siyosiy pozitsiya yoki nutq shakli",
     "c": "ilg'or texnologiya, boshqarish va boshqa sohalardagi yangiliklar va ularning turli sohalarda qo'llanishi",
     "d": "xristian cherkovlari uchun ruhoniylar tayyorlaydigan o'quv yurti",
     "e": "biror sohani rivojlantirishga qaratilgan keng qamrovli loyiha yoki qarashlar majmui",
     "f": "suveren davlatlar o'rtasida tovarlar, xizmatlar, moliya, investitsiya, ishchi kuchi erkin harakatlanadigan iqtisodiy kenglikni tashkil qilish jarayoni"},
    ["I-a, II-e, III-f, IV-c", "I-a, II-e, III-d, IV-c", "I-b, II-d, III-f, IV-c", "I-a, II-e, III-b, IV-c"], "B", 2))
Q.append(single(7, 2.2, "Tarixiy shaxsni aniqlang.\n1942-yili yaratgan va fashizmga qarshi kurashga bag'ishlagan «Qahramonlik simfoniyasi» uchun davlat mukofotiga sazovor bo'ldi. Kompozitor mukofot pulini samolyot va tank kolonnalarini qurish fondiga topshirdi.",
    ["M. Burxonov", "T. Jalilov", "M. Ashrafiy", "Eshon Boboxon"], "C", page=2))
Q.append(single(8, 2.2, "Tarixiy shaxsni aniqlang.\nIkkinchi jahon urushi yillarida Fransiyaning ozod bo'lishi uchun kurashgan, 1958-yilda prezident bo'lib saylangan, Fransiyaning buyukligini tiklashga intilgan va u kuchli iqtisodiyot va mustaqil tashqi siyosatga ega bo'lgan davlatni shakllantirishga kirishgan edi.",
    ["Jak Shirak", "Sharl De Goll", "F. Mitteran", "J. Pompidu"], "B", page=2))
Q.append(single(9, 2.2, "Tarixiy davlatni aniqlang.\nXVIII asr oxiriga kelib, G'arb davlatlari bu davlatga suqilib kirish va uni mustamlakaga aylantirish rejasini amalga oshira boshlagan bo'lsalar-da, u Osiyoning eng katta va qudratli davlati bo'lib qolayotgan edi. Ammo iqtisodiy va siyosiy qoloqlik oqibatida G'arb davlatlarining yarimmustamlakasiga aylandi.",
    ["Hindiston", "Yaponiya", "Xitoy", "Turkiya"], "C", page=2))
Q.append(single(10, 2.2, "Tarixiy davlatni aniqlang.\nIX asrning birinchi yarmida Xurosonda hukmronligi boshlangan, davlat poytaxti Marv, keyinchalik Nishopur shaharlari hisoblangan, Talxa va Abul Abbos Abdulloh kabi hukmdorlar davlatni boshqargan.",
    ["Safforiylar davlati", "Turk xoqonligi", "Somoniylar davlati", "Tohiriylar davlati"], "D", page=2))
Q.append(single(11, 3.2, "Ma'lumki, XVIII – XIX asrda Qo'qon xonligida katta bunyodkorlik ishlari amalga oshirilgan. Quyidagilardan ushbu davrda Qo'qon xonligida barpo qilingan madrasalar to'liq va to'g'ri berilgan javobni aniqlang.\n1) Madalixon; 2) Kamol qozi; 3) Tunqator; 4) Haqquli mingboshi; 5) Miyon hazrat; 6) Ernazar elchi; 7) Nodirabegim; 8) Hakim To'ra; 9) Xonxoja eshon; 10) Buzrukxo'ja; 11) Xolmuhammad yasovul; 12) Xojabek.",
    ["1, 2, 3, 6, 7, 8, 9, 10, 11, 12", "1, 4, 5, 6, 7, 8, 9, 10, 11, 12", "1, 2, 3, 4, 5, 8, 9, 10, 11, 12", "1, 2, 3, 4, 5, 6, 7, 10, 11, 12"], "C", page=3))
Q.append(single(12, 1.3, "Jaloliddin Manguberdi bilan bog'liq bo'lgan quyidagi janglardan qolganlariga qarganda oldinroq sodir bo'lganini aniqlang?",
    ["Isfahon", "Basra", "Garni", "Arzinjon"], "B", page=3,
    flags=["Kalit B (Basra) — Jaloliddin janglari ro'yxatida Basra odatda uchramaydi; tekshirilsin"]))
Q.append(single(13, 3.2, "Quyidagi shaxslarni O'zbekiston SSR Oliy Soveti Prezidiumi raisi lavozimida ishlagan yillari bilan to'g'ri muvofiqlashtiring.\n1) Yodgor Nasriddinova 2) Amin Niyozov 3) Sharof Rashidov 4) Nazar Matchonov 5) Inomjon Usmonxo'jayev.\na) 1950 – 1955-yillar; b) 1947 – 1950-yillar; c) 1950 – 1959-yillar; d) 1959 – 1970-yillar; e) 1970 – 1978-yillar; f) 1978 – 1983-yillar.",
    ["1-d, 2-c, 3-b, 4-e, 5-f", "1-d, 2-a, 3-c, 4-e, 5-f", "1-d, 2-b, 3-c, 4-e, 5-f", "1-d, 2-b, 3-e, 4-c, 5-f"], "C", page=3))
Q.append(single(14, 1.3, "Quyidagilardan bir yilda yubileyi nishonlangan shaharlar juftligi to'g'ri berilmagan javobni aniqlang.",
    ["Shahrisabz – Qarshi", "Xiva – Buxoro", "Samarqand – Marg'ilon", "Termiz – Shahrisabz"], "A", page=3))
Q.append(single(15, 2.2, "Quyidagilardan Mirkomil Mirsharapov haqidagi to'g'ri fikrlarni aniqlang.\n1) XXSR harbiy ishlar noziri sifatida faoliyat olib borgan; 2) Maykopda 1937-yil 28-oktabrda qamoqqa olingan; 3) Uning boshchiligida 19 nafar o'zbek harbiy komandirlar va askarlari Toshkent atrofida 1938-yil 10-oktabrda otib tashlangan; 4) 19-tog'li otliq O'zbek diviziyasi komandiri lavozimlarida ishlagan; 5) U O'zbek diviziyasini milliylashtirish va bu diviziya yordamida O'zbekistonni SSSR tarkibidan ajratib olish va O'rta Osiyo respublikalari assotsiatsiyasini tuzishga harakat qilganlikda ayblanadi.",
    ["1, 2, 3, 4", "1, 2, 5", "1, 2, 4", "1, 2, 3"], "C", page=3))
Q.append(chron(16, 2.2, "Quyidagi voqealarni to'g'ri xronologik ketma-ketlikda joylashtiring.",
    [y("Amir Xudoydot Samarqand tomonga askar tortdi;", 1409), y("Pirmuhammad Pir Ali Toz boshliq fitnachilar qo'lida halok bo'ldi;", 1407),
     y("Ozarbayjon va Iroq temuriylar qo'lidan ketdi;", 1408),
     y("Sulton Husayn Mirzo Amudaryoning chap sohilidagi viloyatlarda o'z hokimiyatini o'rnatmoq niyatida akasiga qarshi bosh ko'tardi.", 1405)],
    ["4, 2, 3, 1", "4, 3, 2, 1", "3, 4, 2, 1", "4, 1, 3, 2"], "A", 3))
Q.append(single(17, 2.2, "Xaritada ajratib ko'rsatilgan davlat tarixiga oid ma'lumotlarni aniqlang.\n1) 1881-yilda birinchi temiryo'l ishga tushirildi; 2) 1876-yilda moliyaviy bankrot deb e'lon qilindi; 3) 1857-yilda Buyuk Britaniya bilan “Parij tinchlik shartnomasi”ni tuzdi; 4) XVI asrda Liviyani o'ziga qo'shib oldi; 5) XII asrda asos solindi; 6) XVI asr boshlarida Jazoirga bostirib kirdi va uning qirg'oq hududlarini egallab oldi.",
    ["2, 3", "3, 4", "2, 4", "2, 6"], "C",
    kind="image", page=4, image=img(4, (0.058, 0.085, 0.40, 0.238), "v12_q17_map.png"),
    flags=["Kalit 2,4: 6-band (XVI asr boshida Jazoir) ham Usmonli davlatiga oid bo'lishi mumkin — tekshirilsin"]))
Q.append(table(18, 2.2, "Quyidagi qaysi qatorda Turkiston muxtoriyati hukumati a'zolari va ularning egallagan lavozimlari nomuvofiq berilgan.",
    {"headers": ["№", "Shaxs", "Lavozim"],
     "rows": [["1", "Muhammadjon Tinishboyev", "Bosh vazir va ichki ishlar vaziri"], ["2", "Ubaydulla Xo'jayev", "Harbiy vazir"],
              ["3", "Obidjon Mahmudov", "Moliya vaziri"], ["4", "Mustafo Cho'qay", "Tashqi ishlar vaziri"],
              ["5", "Solomon Gersfeld", "Oziq-ovqat vaziri"], ["6", "Abdurahmon O'rozayev", "Ichki ishlar vaziri o'rinbosari"],
              ["7", "Yurg'uli Agayev", "Yer va suv boyliklari vaziri"], ["8", "Islom Sulton Shoahmedov", "Bosh vazir o'rinbosari"]]},
    [], ["2, 4", "3, 8", "3, 5", "1, 5"], "C", 4, kind="table_select"))
Q.append(table(19, 3.2, "Tarixiy voqea va uning natijasi o'zaro mos berilmagan javoblar to'liq ko'rsatilgan qatorni aniqlang.",
    {"headers": ["№", "Voqea", "Natija"],
     "rows": [["1", "San Stefano shartnomasi", "Bosniya va Gersogovina Avstriya-Vengriyaga in'om etildi"],
              ["2", "Yaponiya – Xitoy urushi", "Yaponiya Penxu orolini qo'lga kiritdi"],
              ["3", "Afg'onistonda Abdurahmon hokimiyatining o'rnatilishi", "Afg'onistonning yopiq davlatga aylanishi"],
              ["4", "Fransiya burjua inqilobi", "Inqilob feodal mulkchilikka zarba berdi, ammo tugallanmay qoldi, chunki dehqonlarni yerning to'liq egalariga aylantirmadi"],
              ["5", "Rossiyaga Ernazarbiy elchiligi", "Buxoro amirligi va Rossiya o'rtasida savdo aloqalarining rivojlanishi"],
              ["6", "Birinchi ingliz-afg'on urushi", "Buyuk Britaniyaning g'alabasi"],
              ["7", "Angliyada oranyelar sulolasining hokimiyatga kelishi", "Reformatsiyaning yakunlanishi"]]},
    [], ["2, 3, 5, 6", "1, 4, 6, 7", "1, 3, 4, 7", "3, 5, 6, 7"], "A", 4, kind="table_select",
    flags=["Kalit (2,3,5,6 — mos EMAS) tekshirilsin: 1-qator (San Stefano → Bosniya Avstriyaga) ham mos emas ko'rinadi"]))
Q.append(single(20, 3.2, "Quyidagi ma'lumotlarni tahlil qilib, Eyler-Venn diagrammasiga mos keladigan javobni aniqlang.\nI — Usmon Yusupov; II — Sharof Rashidov; III — ikkalasiga ham tegishli.",
    ["I – 1,2; II – 3,6; III – 5", "I – 1,4; II – 2,6; III – 5", "I – 1,4; II – 3,6; III – 5", "I – 1,3; II – 4,6; III – 5"], "C",
    items=["Ikkinchi jahon urushi yillarida o'zbekistonliklarni fashizmga qarshi kurashga safarbar qilishga bosh-qosh bo'lgan;",
           "1947 – 1950-yillarda O'zbekiston SSR Oliy Soveti Prezidiumi raisi lavozimida ishlagan;",
           "1950 – 1959-yillarda O'zbekiston SSR Oliy Soveti Prezidiumi raisi lavozimida ishlagan;",
           "1953 – 1954-yillarda O'zbekiston SSR Ministrlar Soveti raisi bo'lib ishlagan;",
           "O'zbekiston Kompartiyasi MKning birinchi sekretari lavozimida ishlagan;",
           "Toshkent metropoliteni qurilishi uning tashabbusi bilan boshlangan."],
    kind="venn", page=5, image=img(5, (0.07, 0.112, 0.37, 0.215), "v12_q20_venn.png")))
Q.append(single(21, 1.3, "O'rta asrlarda qaysi amerika xalqlari maxsus tepaliklar yasab, baland poydevorlar ustida o'zlarining zinapoyali ehromlarini, saroy va ibodatxonalarini barpo etganlar?",
    ["mayyalar", "asteklar", "kechualar", "olmeklar"], "A", page=5))
Q.append(single(22, 2.2, "Quyidagi ma'lumotlarni ularga aloqador davlatlar bilan to'g'ri muvofiqlashtiring.\n1) 2014-yildan MDH faoliyatida qatnashmasligini ma'lum qildi. 2) MDH ning bir qator tuzilmalarida kuzatuvchi sifatida ishtirok etib kelmoqda. 3) 2008-yili MDHga kirish istagini bildirib, hozir MDH parlamentlararo assambleyasida kuzatuvchi sifatida ishtirok etmoqda.\na) Mo'g'uliston b) Afg'oniston c) Gruziya d) Ukraina",
    ["1 – d, 2 – a, 3 – b", "1 – d, 2 – b, 3 – c", "1 – c, 2 – a, 3 – b", "1 – c, 2 – d, 3 – a"], "A", page=5))
Q.append(single(23, 2.2, "XVIII asrda qaysi davlat (lar) da konstitutsiya qabul qilingan edi?\n1) Buyuk Britaniya 2) Italiya 3) Fransiya 4) Germaniya 5) AQSH",
    ["1, 5", "3", "5", "3, 5"], "D", page=5))
Q.append(single(24, 1.3, "Qo'qon xonligida qanday yer egaligidan olingan daromad saroy ahli va soqchilari xarajatlari uchun sarflangan?",
    ["xos mulk", "taqiq yer", "chek yer", "vaqf yeri"], "A", page=5))
Q.append(single(25, 1.3, "Qo'qon xonligida harbiylarga berilgan yerlar qanday nom bilan atalgan?",
    ["muki hur xolis", "tarxon yerlari", "chek yerlari", "tanho yerlari"], "D", page=5))
Q.append(single(26, 2.2, "Ilk o'rta asrlardagi shahriston qurilishi qaysi shaharlardagi arxeologik tadqiqotlar orqali o'rganilgan?\n1) Quva 2) Panjikent 3) Poykand 4) Afrosiyob 5) Varaxsha 6) Vardonze",
    ["2, 3, 4", "2, 4, 6", "2, 3, 5", "2, 4, 5"], "D", page=5))
Q.append(single(27, 2.2, "O'zaro muvofiqlik saqlangan javobni toping.\nI. Qadimgi Misr; II. Qadimgi O'rta Osiyo; III. Mesopotamiya; IV. Qadimgi Hindiston;\na) Anahita; b) Sina; c) Anubis; d) Ganesha;\n1) marhumlar va mumiyolanganlar xudosi; 2) hosildorlik va suv ilohasi; 3) donishmandlik xudosi; 4) Oy xudosi.",
    ["I – c – 1; II – a – 2; III – b – 4; IV – d – 3", "I – d – 1; II – a – 3; III – b – 4; IV – c – 2",
     "I – c – 2, II – d – 1; III – a – 3; IV – b – 4", "I – a – 4; II – d – 2; III – c – 1; IV – b – 3"], "A", page=5))
Q.append(single(28, 1.3, "O'rta Osiyoga arablar bosqini arafasida Xorazmda qaysi sulola hukmronlik qilayotgan edi?",
    ["Ma'muniylar", "Anushteginiylar", "Afrig'iylar", "Siyovushlar"], "C", page=5))
Q.append(single(29, 1.3, "O'zbekistonning davlat ramzlari qabul qilingan Oliy Kengash sessiyalari to'g'ri muvofiqlashtirib ko'rsatilgan javobni aniqlang.\n1) O'zbekiston Respublikasi Oliy Kengashining 1991-yil 18-noyabrida bo'lib o'tgan (a) sessiyasi “O'zbekiston Respublikasining davlat bayrog'i to'g'risida”gi qonunni qabul qildi; 2) 1992-yil 2-iyulda O'zbekiston Respublikasi Oliy Kengashining (b) sessiyasida “O'zbekiston Respublikasining davlat gerbi to'g'risida”gi qonun qabul qilindi; 3) O'zbekiston Respublikasi Oliy Kengashining 1992-yil 10-dekabrida bo'lib o'tgan (c) sessiyasida “O'zbekiston Respublikasining Davlat madhiyasi to'g'risida”gi qonun qabul qilindi.\n1) VIII 2) IX 3) X 4) XI 5) XII",
    ["a – 1, b – 2, c – 4", "a – 1, b – 3, c – 4", "a – 1, b – 4, c – 2", "a – 1, b – 2, c – 5"], "B", page=5))
Q.append(matching(30, 2.2, "Mualliflar va ularning asarlari to'g'ri moslashtirilgan javobni toping.",
    {"1": "Abduraxmon Tole", "2": "Sayido Nasafiy", "3": "Fazliy Namangoniy"},
    {"a": "“Ubaydullanoma”", "b": "“Majmuai shoiron”", "c": "“Hayvonotnoma”", "d": "“Hayotnoma”", "e": "“Abulfayzxon tarixi”"},
    ["1-e, 2-d, 3-b", "1-e, 2-c, 3-b", "1-e, 2-f, 3-c", "1-a, 2-c, 3-b"], "B", 6))
Q.append(matching(31, 3.2, "Chizmada nomi keltirilgan shaxslar va ularga tegishli ma'lumotlar to'g'ri moslashtirilgan javobni toping.",
    {"1": "Jukovskiy", "2": "Kurks", "3": "Rezerford"},
    {"a": "Barcha kimyoviy elementlar o'rtasidagi bog'liqlikni kashf qildi va davriy jadval yaratdi", "b": "Hamma atomlar og'ir yadroga ega ekanligini isbotladi",
     "c": "Xilma-xil organik moddalarni sintez qilish usulini kashf qildi", "d": "Siyraklashtirilgan havodasi katod nurlarini kashf qildi",
     "e": "Qanotning ko'tarish kuchi formulasini kashf qildi"},
    ["1-e, 2-d, 3-a", "1-e, 2-d, 3-b", "1-e, 2-a, 3-b", "1-c, 2-a, 3-e"], "B", 6))
Q.append(single(32, 1.3, "O'zbekiston SSRda XX asr 40-yillar oxiri va 50-yillar boshlaridagi qatag'onlar asosan kimlarga qarshi qaratilgan edi?",
    ["siyosiy elita va huquq tizimi a'zolariga", "madaniyat va fan arboblariga", "maorif va huquq tizimi arboblariga", "harbiylar va siyosiy elita vakillariga"], "B", page=6))
Q.append(block("33-35-test topshiriqlariga mos keluvchi javoblarni (A-F) javob variantlaridan tanlang.",
    {"A": ("Avstriya-Vengriya Serbiyaga urush e'lon qildi;", 1914), "B": ("BMT Xavfsizlik Kengashi Falastin bo'yicha rezolutsiya qabul qildi;", None),
     "C": ("Iroqda hokimiyatga Arab sotsialistik uyg'onish (BAAS) partiyasi keldi.", 1968), "D": ("Yaponlar uchun Koreya “ochiq” mamlakat deb e'lon qilindi;", 1876),
     "E": ("«Oydin yo'l» qo'zg'olonchi terrorchilik tashkiloti faollashdi;", 1980), "F": ("muzokaralar natijasida Isroil va FATX birbirini tan olganligi e'lon qilindi", 1993)},
    [(33, 2.2, "Berilgan voqealardan qaysi biri eng avval sodir bo'lgan?", "D"),
     (34, 2.2, "Qaysi voqea natijasida birinchi jahon urushi boshlandi?", "A"),
     (35, 2.2, "Qadimgi Lotin Amerikasi davlatlari tarixida yuz bergan voqeani aniqlang.", "E")], 7,
    flags=["35-savol matnida 'Qadimgi' — E (Peru, 1980-yillar) bilan mos emas; matn tekshirilsin"]))
Q.append(op(36, "1206 – 1526-yillarda Dehli sultonligi faoliyat yuritgan.", [
    part("a", "Ushbu davlat hukmdorlaridan qaysi biri Bengaliyani bo'ysundiradi?", 1.1, ["Shamsiddin Eltutmish", "Eltutmish"]),
    part("b", "Ushbu davlatda qanday yer egaligidan tushgan soliq davlat xarajatlari va maxsus qo'shinni ta'minlash uchun ishlatilgan?", 1.1, "Xolisa")], 7))
Q.append(op(37, "1840 – 1842-yillarda Buyuk Britaniya Xitoyga qarshi urush harakatlarini olib bordi.", [
    part("a", "Urush tarixga qanday nom bilan kirganligini aniqlang va yozing.", 1.5, ["Birinchi afyun urushi", "Afyun urushi"]),
    part("b", "Urush yakuniga ko'ra Buyuk Britaniya qayerni bosib olgan edi?", 1.7, ["Gongkong oroli", "Gonkong"])], 7))
Q.append(op(38, "2016 – 2017-yillari Boltiqbo'yi mamlakatlariga NATOning kichik sonli harbiy texnikasi va qo'shinlari joylashtirildi.", [
    part("a", "Bu davrda «G'arb – 2017» harbiy mashqlari qaysi davlatlar tomonidan o'tkazilgan?", 1.5, ["Rossiya va Belorus", "Rossiya va Belarus", "Rossiya, Belorus"]),
    part("b", "Qaysi voqeadan so'ng Rossiyaning tajovuzkor siyosatidan xavotirga tushgan Boltiqbo'yi davlatlari va NATO rahbarlari bu mamlakatlardagi NATO harbiy kuchlarini ko'paytirishga kirishdi?", 1.7, ["Ukraina inqirozi", "Ukrainadagi inqiroz"])], 8,
    flags=["38a javobi 23-topshiriq (v11) bilan bir xil mavzuda — variantlar orasida takror"]))
Q.append(op(39, "XX asr oxiri – XXI asr boshlarida Misr iqtisodiy rivojlanishda, qishloq xo'jaligi, madaniyatda katta yutuqlarni qo'lga kiritdi. Lekin mamlakatda islom fundamentalizmi ham faollashdi.", [
    part("a", "Bu davrda iste'foga chiqqan Misr prezidentini aniqlang.", 1.5, ["Husni Muborak", "Muborak"]),
    part("b", "XX asr boshlarida hokimiyatga kelgan Muhammad Mursi qaysi tashkilot yetakchisi edi?", 1.7, ["Musulmon birodarlar", "Musulmon birodarlar radikal tashkiloti"])], 8,
    flags=["39b savolida 'XX asr boshlarida' — Mursi 2012-yilda (XXI asr) hokimiyatga kelgan; matn tekshirilsin"]))
Q.append(op(40, "Koreya yarimorolining janubiy qismida III – IV asrlarda Pekche davlati vujudga keldi.", [
    part("a", "Pekche qachon markazlashgan davlatga aylanadi?", 1.1, ["IV asrda", "IV asr"]),
    part("b", "Pekche sulolasi hukmdorlari orqali qayerga xitoy yozuv va iyerogliflari hamda buddizm kirib keladi?", 1.1, ["Koreya", "Yaponiya"])], 8,
    flags=["40b kaliti 'Koreya' — tarixda Pekche orqali buddizm va yozuv Yaponiyaga kirgan; kalit tekshirilsin (hozircha ikkalasi qabul qilinadi)"]))
Q.append(op(41, "V asrda .... da (a) nisbatan qadimiyroq bo'lgan qishloq o'rniga umumiy maydoni 18 gektar bo'lgan yangi shahar barpo etiladi. IV asrdan boshlab .... (b) Turonning yirik madaniy va iqtisodiy markazlaridan biri bo'lgan. Shuningdek, bu davrda shaharning yettita darvozasi bo'lib, mazkur holat uning muhim savdo-tranzit yo'li ustida joylashganligidan dalolat beradi.\nNuqtalar o'rniga mos keluvchi javoblarni yozing.", [
    part("a", "(a) o'rniga mos shaharni yozing.", 1.1, "Panjikent"),
    part("b", "(b) o'rniga mos shaharni yozing.", 1.1, "Buxoro")], 9))
Q.append(op(42, "XIX asr boshlarida shoh Mahmud Afg'onistonda hokimiyatni ikkinchi marta egalladi.", [
    part("a", "Mahmudning hokimiyatni qayta egallashiga yordam ko'rsatgan Xiva xonini aniqlang va yozing.", 1.1, ["Muhammad Rahimxon I", "Muhammad Rahimxon"]),
    part("b", "Shoh Mahmud qaysi sulola vakili ekanligini aniqlang va yozing.", 1.1, ["abdali (durroniy)", "Abdali", "Durroniy", "Durroniylar"])], 9))
Q.append(op(43, "1873-yilda Buxoro amirligi va Rossiya imperiyasi o'rtasida amirlikda Rossiyaga o'z vakilini tayinlash huquqini beruvchi shartnoma imzolandi.", [
    part("a", "Shartnoma imzolagan Buxoro amirini aniqlang.", 1.1, ["amir Muzaffar", "Muzaffar"]),
    part("b", "bu vaqtdagi Rossiya imperatorini aniqlang.", 1.1, "Aleksandr II")], 9))
Q.append(op(44, "Ushbu matnni o'qing va shu asosda berilgan savollarga javoblar yozing.\n“Fashizmga qarshi kurashishda front ortida matonat bilan mehnat qilgan, evakuatsiya qilinganlarga mehr bergan ko'p millatli O'zbekiston xalqining – oddiy, shu bilan birga qalbidaryo va irodali insonlarning birdamligi muhim omillardan biri bo'ldi. Uni – «mamlakat ichkarisidagi marshal» deb atashar edi. Urushning dastlabki vaqtidayoq jamoalarda zarbdorlar harakati rivojlandi. Kuniga ikki normani bajarib kelayotgan ishchilar uch va undan ortiq norma bera boshlashdi. Kunlik rejalar 350–470 foizgacha yetkazib bajarildi. «Frontchasiga ishlash» ortidagi millionlab vatandoshlarimizning mehnati dushmanni tormor keltirib, g'alaba qozonish uchun zarur qurol va mahsulotlar bilan ta'minlash jihatidan hal qiluvchi ahamiyatga ega bo'ldi.”", [
    part("a", "Xalq kuchi va imkoniyatlarini jipslashtirishda o'sha vaqtda respublikaga rahbarlik qilgan qaysi shaxsning xizmati katta bo'ldi?", 1.1, "Usmon Yusupov"),
    part("b", "Urush yillarida 10 nafar yetim bolani asrab olgan shaxsni aniqlang va yozing.", 1.1, "Fotima Qosimova")], 9))
Q.append(op(45, "Vatanimiz hududida V–VII asrlarda dehqonchilik maydonlari kengayib, mahsulotlarning ortib borishi, hunarmandchilik buyum va jihozlarga bo'lgan ehtiyoj, savdo-sotiqning avj olishi shaharlarning ravnaqiga ta'sir etdi.", [
    part("a", "bu davrda maydoni jihatidan eng yirik shahar qaysi ekanligini aniqlang va yozing.", 1.1, "Samarqand"),
    part("b", "bu davrda qaysi shaharning maydoni 20 gektardan oshmagan? (2 ta shahar nomini yozing)", 1.1, ["Buxoro va Poykand", "Buxoro, Poykand"])], 9))

SOURCE = {
    "file": "Tarix Milliy Sertifikat №12 Javobli.pdf",
    "label": "Milliy sertifikat – I",
    "authors": [],
    "book_pages": "2-10",
    "obtained_from": "foydalanuvchi",
    "permission_status": "muallif ko'rsatilmagan — aniqlanishi va yozma ruxsat olinishi kerak",
    "transcription": "skan sahifalardan qo'lda (vizual) transkripsiya; kalit = manbadagi qizil rang",
}
TOPICS = {
    "1": "jahon_qadimgi", "2": "jahon_qadimgi", "3": "jahon_orta", "4": "jahon_yangi", "5": "atamalar",
    "6": "atamalar", "7": "vatan_xx", "8": "jahon_eng_yangi", "9": "jahon_yangi", "10": "vatan_orta",
    "11": "vatan_xonlik", "12": "vatan_orta", "13": "vatan_xx", "14": "vatan_xx", "15": "vatan_xx",
    "16": "vatan_orta", "17": "jahon_yangi", "18": "vatan_xx", "19": "aralash", "20": "vatan_xx",
    "21": "jahon_orta", "22": "jahon_eng_yangi", "23": "jahon_yangi", "24": "vatan_xonlik", "25": "vatan_xonlik",
    "26": "vatan_orta", "27": "jahon_qadimgi", "28": "vatan_orta", "29": "vatan_xx", "30": "vatan_xonlik",
    "31": "jahon_eng_yangi", "32": "vatan_xx", "33-35": "aralash", "36": "jahon_orta", "37": "jahon_yangi",
    "38": "jahon_eng_yangi", "39": "jahon_eng_yangi", "40": "jahon_qadimgi", "41": "vatan_orta", "42": "vatan_xonlik",
    "43": "vatan_xonlik", "44": "vatan_xx", "45": "vatan_orta",
}
write("v12", SOURCE, Q, TOPICS, "points — manbada ko'rsatilgan og'irliklar (rasmiy emas)")
