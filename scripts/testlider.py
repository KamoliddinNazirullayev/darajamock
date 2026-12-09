#!/usr/bin/env python3
"""TESTLIDER (J. Boltayev) «Milliy sertifikat … (javobli)» matnli PDF'laridan build_vXX.py QORALAMASINI yasaydi.

Manba tuzilishi: ikki ustunli sahifa (o'rtada vertikal chiziq), 1–32 — A–D, to'g'ri javob sof sariq marker;
33–35 — A–F, savol raqami va variant bir xil rangli marker bilan juftlangan; 36–45 — ochiq, "Javob: a) …".
Avtomatik: matn, variantlar, kalit, xronologiya/moslashtirish bandlari, ochiq javoblar, jadvallar (find_tables),
rasm (sahifadagi rasm savol hududida bo'lsa). Shubhali joylar `flags` ga va ekranga yoziladi — qo'lda tekshiriladi.

Ishlatish: python3 scripts/testlider.py <pdf> <variant_id> [--force]  →  scripts/build_<id>.py
Keyin: python3 scripts/build_<id>.py <pdf>  →  data/exams/<id>.json (+ rasmlar). Manba PDF repoga qo'shilmaydi.
"""
import json
import pathlib
import re
import sys

import fitz  # pymupdf

ROOT = pathlib.Path(__file__).resolve().parent.parent
OPT = re.compile(r"^([A-F])\)\s*")
ENUM = re.compile(r"^(\d{1,2}\)|[IVX]{1,4}\.|[IVX]{1,4}\)|\d{1,2}\.|[a-h]\))\s")
SKIP = re.compile(r"^(Jalol BOLTAYEV|«Milliy sertifikat» \(tarix\)|\d{4}-YIL |Diqqat! Javoblaringizni)")


def color_of(fill):
    if not fill:
        return None
    c = tuple(round(x, 2) for x in fill)
    if c in ((0.0, 0.0, 0.0), (1.0, 1.0, 1.0)) or (abs(c[0] - c[1]) < 0.05 and abs(c[1] - c[2]) < 0.05):
        return None  # qora/oq/kulrang — chiziqlar
    return c


def page_lines(page):
    """Sahifa satrlari o'qish tartibida: [{text, words:[(x0,y0,x1,y1,t,color)], y0, y1, x0, page}]"""
    marks = [(dr["rect"], color_of(dr.get("fill"))) for dr in page.get_drawings()]
    marks = [(r, c) for r, c in marks if c and r.height > 5]
    divider = None
    for dr in page.get_drawings():
        r = dr["rect"]
        if r.width < 2 and r.height > 150 and 250 < r.x0 < 350:
            divider = r
    words = page.get_text("words")
    # 33–35 bloki: sarlavhadan "36." gacha chap (savollar) va o'ng (A–F) ustunlar
    hdr = [w[1] for w in words if w[4].startswith("33") and "test" in " ".join(x[4] for x in words if abs(x[1] - w[1]) < 2)]
    blk_y0 = min(hdr) if hdr else None
    n36 = [w[1] for w in words if w[4] == "36." and w[0] < 80]
    blk_y1 = min(n36) if n36 else 1e9
    groups = {}
    for x0, y0, x1, y1, t, b, l, _ in words:
        cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
        col = next((c for r, c in marks if r.x0 - 1 <= cx <= r.x1 + 1 and r.y0 - 1 <= cy <= r.y1 + 1), None)
        groups.setdefault((b, l), []).append((x0, y0, x1, y1, t, col))
    lines = []
    for ws in groups.values():
        ws.sort(key=lambda w: w[0])
        y0, y1 = min(w[1] for w in ws), max(w[3] for w in ws)
        x0 = min(w[0] for w in ws)
        text = " ".join(w[4] for w in ws).strip()
        if not text:
            continue
        if divider and divider.y0 - 2 <= (y0 + y1) / 2 <= divider.y1 + 2:
            zone = 1 if x0 < divider.x0 else 2
        elif divider and (y0 + y1) / 2 > divider.y1:
            zone = 3
        else:
            zone = 0
        # chiziqdan tashqarida ham ikki ustun bo'lishi mumkin (33–35 bloki): o'ng ustun chapdan keyin
        in_block = blk_y0 is not None and blk_y0 - 2 <= (y0 + y1) / 2 < blk_y1 - 2
        if in_block:
            zone = 2.5  # ustunlardan keyin, "36." dan oldin
        side = 1 if in_block and x0 >= page.rect.width / 2 - 5 else 0
        lines.append({"text": text, "words": ws, "y0": y0, "y1": y1, "x0": x0, "zone": zone, "side": side, "page": page.number + 1})
    lines.sort(key=lambda L: (L["zone"], L["side"], round(L["y0"], 0), L["x0"]))
    return lines, divider


def split_options(line):
    """Bitta satrda bir nechta "A) … B) …" bo'lsa — bo'laklarga."""
    ws = line["words"]
    idx = [i for i, w in enumerate(ws) if re.fullmatch(r"[A-F]\)", w[4])]
    if len(idx) <= 1 or idx[0] != 0:
        return [line]
    out = []
    for k, i in enumerate(idx):
        part = ws[i: idx[k + 1] if k + 1 < len(idx) else len(ws)]
        out.append({**line, "words": part, "text": " ".join(w[4] for w in part), "x0": part[0][0]})
    return out


def join(lines):
    """Satrlarni paragraflarga: band (1), I., a)…) yoki birinchi qisqa ko'rsatma jumlasidan keyin yangi qator."""
    paras = []
    inline = re.compile(r";\s+([IVX]{1,4}\.|\d{1,2}\)|[a-h]\))\s")
    for L in lines:
        t = L["text"]
        if paras and ENUM.match(t) and paras[-1].endswith(";") and inline.search(paras[-1]):
            paras[-1] = f"{paras[-1]} {t}"  # bir qatordagi ro'yxat ("I. …; II. …;") davomi
            continue
        if paras and not ENUM.match(t) and not t.startswith("Javob:") and not (len(paras) == 1 and re.search(r"(aniqlang|toping|tanlang|belgilang)\.$", paras[0]) and len(paras[0]) < 70):
            prev = paras[-1]
            paras[-1] = prev[:-1] + t if prev.endswith("-") and not prev.endswith(" -") else f"{prev} {t}"
        else:
            paras.append(t)
    return [re.sub(r"\s+", " ", p).replace("‒", "–").replace(" (*)", "").strip() for p in paras]


def hl(lines):
    cols = [w[5] for L in lines for w in L["words"] if w[5]]
    return max(set(cols), key=cols.count) if cols else None


def parse(pdf):
    d = fitz.open(pdf)
    seq = []
    for p in d:
        ls, _ = page_lines(p)
        for L in ls:
            if re.search(r"Tarix fanidan «Milliy sertifikat», attestatsiya|ONLAYN yoki OFLAYN", L["text"]):
                break  # oxirgi sahifadagi reklama
            if SKIP.match(L["text"]) or (re.fullmatch(r"\d{1,2}", L["text"]) and (L["y0"] < 80 or L["y0"] > p.rect.height - 90)):
                continue
            seq.extend(split_options(L) if OPT.match(L["text"]) else [L])
    qs, cur, nxt = [], None, 1
    block_stem = None
    for L in seq:
        t = L["text"]
        m = re.match(r"^(\d{1,2})\.\s*(.*)$", t)
        if m and int(m.group(1)) == nxt and (m.group(2) == "" or nxt >= 33):
            cur = {"no": nxt, "lines": [], "opts": [], "page": L["page"], "numcolor": hl([L]) if nxt in (33, 34, 35) else None, "first": L}
            if m.group(2):
                cur["lines"].append({**L, "text": m.group(2)})
            qs.append(cur)
            nxt += 1
            continue
        if t.startswith("33") and "test topshiriqlariga" in t:
            block_stem = t
            continue
        if cur is None:
            continue
        if OPT.match(t) and cur["no"] <= 35:
            cur["opts"].append([L])
        elif cur["opts"] and cur["no"] <= 35:
            cur["opts"][-1].append(L)
        else:
            cur["lines"].append(L)
    return d, qs, block_stem


def options(q):
    out = {}
    for ls in q["opts"]:
        letter = OPT.match(ls[0]["text"]).group(1)
        text = " ".join([OPT.sub("", ls[0]["text"])] + [x["text"] for x in ls[1:]])
        out[letter] = (re.sub(r"\s+", " ", text).replace("‒", "–").strip(), hl(ls))
    return out


def region(q, nxtq):
    """Savol hududi (sahifa, y0, y1, ustun) — rasm/jadval izlash uchun."""
    ls = [q["first"]] + q["lines"] + [L for o in q["opts"] for L in o]
    page = q["first"]["page"]
    ls = [L for L in ls if L["page"] == page]
    return page, min(L["y0"] for L in ls), max(L["y1"] for L in ls), q["first"]["zone"], q["first"]["x0"]


def find_assets(d, q):
    page, y0, y1, zone, x0 = region(q, None)
    p = d[page - 1]
    W = p.rect.width
    xs = (0, W / 2) if zone == 1 else (W / 2, W) if zone == 2 else (0, W)
    imgs = [r for info in p.get_image_info() for r in [fitz.Rect(info["bbox"])]
            if r.y0 >= y0 - 5 and r.y1 <= y1 + 5 and r.x0 >= xs[0] - 5 and r.x1 <= xs[1] + 5 and r.width > 60 and r.height > 30
            and tuple(round(v) for v in r) not in watermarks(d)]
    return page, imgs, []


_WM = {}


def watermarks(d):
    """Har sahifada takrorlanadigan rasm (suv belgisi) — savol rasmi emas."""
    if id(d) not in _WM:
        seen = {}
        for p in d:
            for info in p.get_image_info():
                k = tuple(round(v) for v in info["bbox"])
                seen[k] = seen.get(k, 0) + 1
        _WM[id(d)] = {k for k, n in seen.items() if n >= 3}
    return _WM[id(d)]


def lit(x):
    return repr(x)


TOPIC_RULES = [
    ("vatan_xx", r"Oʻzbekiston Respublikasi|mustaqil|sovet|SSSR|1917|1920|1924|1991|Turkiston ASSR|Oliy Majlis|Prezident|kolxoz|jadid|Buxoro Xalq|Xorazm Xalq|Qurolli Kuchlari"),
    ("vatan_xonlik", r"xonlig|Shayboniy|Ashtarxoniy|amirlig|Qoʻqon|Xiva|Mangʻit|Turkiston general|Rossiya imperiyasi.*(Turkiston|Buxoro|Xiva)"),
    ("vatan_orta", r"Movarounnahr|Temur|temuriy|Somoniy|Qoraxoniy|Gʻaznaviy|Xorazmshoh|Chigʻatoy|Muqanna|Ulugʻbek|Amir Temur|Saljuq|Turk xoqonligi|Eftal|arab"),
    ("jahon_qadimgi", r"mil\. avv\.|Rim|Yunon|Misr|Ossuriya|Bobil|Ahamoniy|Makedoniyalik|Kushon|Baqtriya|Sugʻd|Xorazm davlati"),
    ("jahon_eng_yangi", r"Birinchi jahon|Ikkinchi jahon|19[0-9]{2}|BMT|NATO|fashist|Gitler"),
    ("jahon_yangi", r"XVI{0,3} asr|XIX asr|18[0-9]{2}|17[0-9]{2}|16[0-9]{2}|inqilob|Napoleon|imperiya"),
    ("jahon_orta", r"V{0,1}I{0,3} asr|IX|X asr|XI|XII|XIII|XIV|XV asr|qirollig|feodal|salib|Vizantiya|xalifa"),
]


def guess_topic(no, text):
    if 36 <= no <= 45 or no in (33, 34, 35):
        pass
    for tid, rx in TOPIC_RULES:
        if re.search(rx, text):
            return tid
    return "aralash"


def build(pdf, vid):
    d, qs, block_stem = parse(pdf)
    nums = [q["no"] for q in qs]
    warn = []
    if nums != list(range(1, 46)):
        warn.append(f"raqamlar: {nums}")
    out = []
    topics = {}
    imgn = 0
    for q in qs:
        n = q["no"]
        paras = join(q["lines"])
        stem_all = " ".join(paras)
        if n <= 32:
            opts = options(q)
            letters = "".join(sorted(opts))
            flags = []
            yellow = [k for k, (_, c) in opts.items() if c]
            if letters != "ABCD":
                flags.append(f"variantlar {letters}")
            if len(yellow) != 1:
                flags.append(f"kalit aniqlanmadi ({''.join(yellow) or '-'})")
            correct = yellow[0] if len(yellow) == 1 else "A"
            page, imgs, tables = find_assets(d, q)
            o = [opts.get(k, ("?", None))[0] for k in "ABCD"]
            kind, extra = "single", ""
            if re.search(r"[Jj]adval|qatorlar", stem_all):
                flags.append("TODO jadval qo'lda yozilsin (table)")
            items = [p for p in paras[1:] if re.match(r"^\d{1,2}\)\s", p)]
            left = [p for p in paras[1:] if re.match(r"^([IVX]{1,4}|\d{1,2})\.\s", p)]
            right = [p for p in paras[1:] if re.match(r"^[a-h]\)\s", p)]
            if tables:
                rows = [[(c or "").replace("\n", " ").strip() for c in r] for r in tables[0]]
                kind = "table"
                flags.append("TODO jadval va faktlar tekshirilsin")
                facts = [re.sub(r"^\d{1,2}[.)]\s*", "", p) for p in paras[1:] if re.match(r"^\d{1,2}[.)]\s", p)]
                tk = "table_select" if re.search(r"mos (keladigan|kelgan) qatorlar|qatorlarni", stem_all) else "table_fill"
                out.append(f"Q.append(table({n}, P[{n}], {lit(paras[0])}, {lit({'headers': rows[0], 'rows': rows[1:]})}, {lit(facts or None)}, {lit(o)}, {lit(correct)}, {page}, kind={lit(tk)}, flags={lit(flags)}))")
            elif imgs or re.search(r"xarita|Venn|diagramma|rasmda|tasvir", stem_all):
                imgn += 1
                kind = "venn" if "Venn" in stem_all else "image"
                p = d[page - 1]
                if imgs:
                    r = imgs[0]
                    rect = (round(r.x0 / p.rect.width, 3), round(r.y0 / p.rect.height, 3), round(r.x1 / p.rect.width, 3), round(r.y1 / p.rect.height, 3))
                else:
                    rect = None
                    flags.append("TODO rasm hududi topilmadi — qo'lda qirqing")
                flags.append("TODO rasm tekshirilsin (kalit belgisi kirmasin)")
                name = f"{vid}_q{n}_{'venn' if kind == 'venn' else 'img'}.png"
                stem = "\n".join(paras)
                extra = f", image=img({page}, {lit(rect)}, {lit(name)})"
                out.append(f"Q.append(single({n}, P[{n}], {lit(stem)}, {lit(o)}, {lit(correct)}, page={page}, kind={lit(kind)}, flags={lit(flags)}{extra}))")
            elif "xronologik" in stem_all and len(items) >= 3:
                rest = [p for p in paras[1:] if p not in items]
                stem = "\n".join([paras[0]] + rest)
                its = [re.sub(r"^\d{1,2}\)\s*", "", p) for p in items]
                out.append(f"Q.append(chron({n}, P[{n}], {lit(stem)}, {lit(its)}, {lit(o)}, {lit(correct)}, {page}, flags={lit(flags)}))")
            elif len(left) >= 3 and len(right) >= 3 and len(paras) == 1 + len(left) + len(right):
                L = {re.match(r"^([IVX]{1,4}|\d{1,2})\.", p).group(1): re.sub(r"^([IVX]{1,4}|\d{1,2})\.\s*", "", p) for p in left}
                R = {p[0]: re.sub(r"^[a-h]\)\s*", "", p) for p in right}
                out.append(f"Q.append(matching({n}, P[{n}], {lit(paras[0])}, {lit(L)}, {lit(R)}, {lit(o)}, {lit(correct)}, {page}, flags={lit(flags)}))")
            else:
                out.append(f"Q.append(single({n}, P[{n}], {lit(chr(10).join(paras))}, {lit(o)}, {lit(correct)}, page={page}, flags={lit(flags)}))")
            for f in flags:
                warn.append(f"#{n}: {f}")
        elif n == 33:
            block_qs = [x for x in qs if x["no"] in (33, 34, 35)]
            opts = options({"opts": [o for b in block_qs for o in b["opts"]]})
            shared = {k: (v[0], None) for k, v in opts.items()}
            subs, flags = [], []
            for b in block_qs:
                c = b["numcolor"]
                match = [k for k, (_, oc) in opts.items() if c and oc == c]
                if len(match) != 1:
                    flags.append(f"{b['no']}: kalit rangi topilmadi")
                subs.append((b["no"], f"P[{b['no']}]", " ".join(join(b["lines"])), match[0] if len(match) == 1 else "A"))
            for f in flags:
                warn.append(f"#33-35: {f}")
            subs_s = "[" + ", ".join(f"({no}, {pp}, {lit(s)}, {lit(c)})" for no, pp, s, c in subs) + "]"
            bstem = re.sub(r"\s+", " ", block_stem or "33–35-test topshiriqlariga mos keluvchi javoblarni (A–F) javob variantlaridan tanlang.")
            out.append(f"Q.append(block({lit(bstem)}, {lit(shared)}, {subs_s}, {q['page']}, flags={lit(flags)}))")
            topics["33-35"] = guess_topic(33, " ".join(s for _, _, s, _ in subs) + " " + " ".join(v[0] for v in shared.values()))
            continue
        elif n in (34, 35):
            continue
        else:
            # ochiq: kontekst, a) savol, Javob: a) …, b) …, Javob: b) …
            text = paras
            ctx, parts, cur = [], {}, None
            for p in text:
                ma = re.match(r"^Javob:\s*([ab])\)\s*(.*)$", p)
                mq = re.match(r"^([ab])\)\s*(.*)$", p)
                if ma:
                    parts.setdefault(ma.group(1), {})["ans"] = ma.group(2).strip()
                    cur = None
                elif mq and not ("ans" in parts.get(mq.group(1), {})):
                    cur = mq.group(1)
                    parts.setdefault(cur, {})["prompt"] = mq.group(2)
                elif cur:
                    parts[cur]["prompt"] += " " + p
                else:
                    ctx.append(p)
            pp = []
            for lab in "ab":
                x = parts.get(lab, {})
                ans = x.get("ans", "?")
                if "ans" not in x or "prompt" not in x:
                    warn.append(f"#{n}{lab}: ochiq savol to'liq ajratilmadi")
                alts = [ans] + [a.strip() for a in re.split(r"(?<!\d)\s*/\s*(?!\d)|;\s*|\s+yoki\s+", ans) if a.strip() and a.strip() != ans]
                alts += [a.replace("«", "").replace("»", "") for a in alts if "«" in a and a.replace("«", "").replace("»", "") not in alts]
                kind = "year" if re.fullmatch(r"\d{3,4}(-yil(da)?)?", ans) else "number" if re.fullmatch(r"\d+", ans) else "text"
                pts = "op_pts(%d)[%d]" % (n, 0 if lab == "a" else 1)
                pp.append(f"part({lit(lab)}, {lit(x.get('prompt', '?'))}, {pts}, {lit(alts)}, {lit(kind)})")
            out.append(f"Q.append(op({n}, {lit(' '.join(ctx))}, [{', '.join(pp)}], {q['page']}))")
        topics[str(n)] = guess_topic(n, stem_all)
    return out, topics, warn


HEADER = '''#!/usr/bin/env python3
"""{vid} — «Milliy sertifikat» (tarix), {label} imtihonida tushgan savollar (to'plovchi: J. Boltayev, TESTLIDER).
scripts/testlider.py bilan matnli PDF'dan avtomatik olingan va qo'lda tekshirilgan qoralama; kalit — manbadagi
sariq marker (33–35: rangli juftlar), ochiq savollar — manbadagi "Javob" lar. Haftalik mock varianti (hidden=True).
Manbada ballar ko'rsatilmagan: standart milliy sertifikat ballari (STD_POINTS). Mavzular taxminiy.
Ishga tushirish: python3 scripts/build_{vid}.py [PDF yo'li]  (PDF berilsa rasmlar qayta qirqiladi)"""
import sys
import pathlib
sys.path.insert(0, str(pathlib.Path(__file__).parent))
from exambuild import single, chron, matching, table, block, op, part, crop, write, STD_POINTS as P  # noqa: E402,F401

PDF = sys.argv[1] if len(sys.argv) > 1 else None
img = lambda page, rect, name: crop(PDF, page, rect, name) if PDF else f"/exam-img/{{name}}"  # noqa: E731
OPEN_PTS = {{37: (1.5, 1.7), 38: (1.5, 1.7), 39: (1.5, 1.7)}}
op_pts = lambda n: OPEN_PTS.get(n, (1.1, 1.1))  # noqa: E731
SOURCE = {source}

Q = []
'''


def main():
    pdf, vid = sys.argv[1], sys.argv[2]
    target = ROOT / "scripts" / f"build_{vid}.py"
    if target.exists() and "--force" not in sys.argv:
        sys.exit(f"{target} bor (qayta yozish uchun --force)")
    name = pathlib.Path(pdf).name
    m = re.search(r"(\d{4})-yil ([^()]+?) \(javobli\)", name)
    label = f"{m.group(1)}-yil {m.group(2)}" if m else name
    source = {"file": name, "label": f"Milliy sertifikat · {label}", "authors": ["Jalol Boltayev (TESTLIDER) — to'plovchi"],
              "obtained_from": "foydalanuvchi", "note": "Haqiqiy imtihonda tushgan savollar to'plami (javobli)"}
    lines, topics, warn = build(pdf, vid)
    body = HEADER.format(vid=vid, label=label, source=lit(source)) + "\n".join(lines) + "\n\nTOPICS = " + lit(topics) + "\n\n" + \
        f'write({lit(vid)}, SOURCE, Q, TOPICS, "Manbada ballar ko\'rsatilmagan — standart milliy sertifikat ballari.", hidden=True)\n'
    target.write_text(body, encoding="utf-8")
    print(f"yozildi: {target}")
    for w in warn:
        print("  ⚠", w)


if __name__ == "__main__":
    main()
