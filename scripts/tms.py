#!/usr/bin/env python3
"""«TMS N-variant javobi» (B. Hikmatov, H. Xoldorov va b.) matnli PDF'laridan build_vXX.py QORALAMASINI yasaydi.

Manba tuzilishi (LaTeX/Word): sahifa tepasida ikki ustun (o'rtada vertikal chiziq), pastda keng bloklar
(moslashtirish "qutilar"i, 33–35 jadvali, 36–45 ochiq savollar). Kalit: to'g'ri javob variantining "A)" belgisi
sariq marker bilan bo'yalgan; savol matnidagi sariq/yashil/ko'k markerlar — tuzuvchining ishoralari (e'tiborga olinmaydi).
Ba'zi variantlarda (TMS 7, 11…) sariq marker yo'q — kalit qizil rangdagi javob varianti.
Qizil (va boshqa rangli) matn — tuzuvchi izohi (yillar, tuzatishlar): yilga o'xshaganlari tashlanadi, qolganlari
qoldirilib `flags` ga yoziladi — qo'lda tekshiriladi. 33–35 kaliti — savol ortidagi qizil "– F"; ochiq javob —
"Javob: a)" dan keyingi sariq matn.

Ishlatish: python3 scripts/tms.py <pdf> <variant_id> [--force]  →  scripts/build_<id>.py (+ ekranga ogohlantirishlar)
Keyin har savol sahifa rasmi bilan solishtiriladi (moslashtirish qutilari, xarita/rasm, jadval — qo'lda).
"""
import pathlib
import re
import sys

import fitz  # pymupdf

ROOT = pathlib.Path(__file__).resolve().parent.parent
YELLOW = {(1.0, 1.0, 0.0), (1.0, 0.95, 0.0)}  # sariq marker (TMS 23 — biroz boshqa ton)
SKIP = re.compile(r"^(Tarix fanidan namunaviy test topshiriqlari|TARIX$|Diqqat!|Test (mualliflari|tuzuvchi)|Telegram (kanal|guruh)|©)")
YEARISH = re.compile(r"^[\s(\[–-]*(mil\.?\s*avv\.?\s*)?\d{1,4}([-–]\d{1,4})?(-yil\w*)?(\s*\(\d{3,4}\))?([-–]?[IVX]+\s*asr)?[)\]\s;.,]*$")


def is_black(c):
    r, g, b = c >> 16, (c >> 8) & 0xff, c & 0xff
    return max(r, g, b) < 0x50 and max(r, g, b) - min(r, g, b) < 0x30  # qora / to'q kulrang (0x231f20 kabi)


def hl_rects(page):
    out = []
    for dr in page.get_drawings():
        f = dr.get("fill")
        if f and tuple(round(x, 2) for x in f) in YELLOW:
            out.append(dr["rect"])
    return out


def dividers(page):
    return [dr["rect"] for dr in page.get_drawings() if dr["rect"].width < 3 and dr["rect"].height > 80 and 250 < dr["rect"].x0 < 380]


def page_lines(page):
    """[{text, spans:[(x0,text,color,hl)], y0, y1, x0, x1, page}] o'qish tartibida."""
    ys = hl_rects(page)
    divs = dividers(page)
    out = []
    for b in page.get_text("dict")["blocks"]:
        for ln in b.get("lines", []):
            sp = []
            for s in ln["spans"]:
                if not s["text"].strip() and not sp:
                    continue
                x0, y0, x1, y1 = s["bbox"]
                cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
                h = any(r.x0 - 1 <= cx <= r.x1 + 1 and r.y0 - 1 <= cy <= r.y1 + 1 for r in ys)
                sp.append((x0, s["text"], s["color"], h, "Bold" in s["font"] or "bold" in s["font"]))
            if not sp or not "".join(t for _, t, *_ in sp).strip():
                continue
            x0, y0, x1, y1 = ln["bbox"]
            out.append({"spans": sp, "y0": y0, "y1": y1, "x0": x0, "x1": x1, "page": page.number + 1})
    # bir xil balandlikdagi qatorlarni (ustun ichida) birlashtirish
    for L in out:
        cy = (L["y0"] + L["y1"]) / 2
        d = next((r for r in divs if r.y0 - 3 <= cy <= r.y1 + 3), None)
        if d:
            L["zone"] = (d.y0, 0 if L["x0"] + 6 < d.x0 else 1)
        else:
            L["zone"] = (cy, 0)
    merged = []
    for L in sorted(out, key=lambda L: (L["zone"][0], L["zone"][1], round(L["y0"]), L["x0"])):
        prev = merged[-1] if merged else None
        if prev and prev["zone"][1] == L["zone"][1] and abs(prev["y0"] - L["y0"]) < 3 and prev["page"] == L["page"] and L["x0"] > prev["x0"]:
            prev["spans"] += L["spans"]
            prev["x1"] = L["x1"]
        else:
            merged.append(dict(L))
    for L in merged:
        L["spans"].sort(key=lambda s: s[0])
        L["text"] = re.sub(r"\s+", " ", "".join(s[1] for s in L["spans"])).strip()
    return merged


def is_red(c):
    return (c >> 16) > 0xb0 and ((c >> 8) & 0xff) < 0x60 and (c & 0xff) < 0x60


def clean(spans, notes, codes=False, red=None):
    """Rangli izohlarni olib tashlaydi; matn va "sariq" ulushi (red=[0] — qizil ulushi shu ro'yxatga yoziladi)."""
    keep, hl_chars, all_chars, red_chars = [], 0, 0, 0
    for x0, t, c, h, bold in spans:
        if not is_black(c):
            if codes and re.fullmatch(r"[\s\d,;IVXa-l–-]+", t):
                pass  # variantdagi kod (1, 3, 5 / I-a) — tuzuvchi bo'yagan, lekin matnning qismi
            elif YEARISH.match(t) or re.fullmatch(r"\s*[–-]\s*[A-F]\s*", t):
                continue
            if t.strip():
                notes.append(t.strip())
        keep.append(t)
        n = len(t.strip())
        all_chars += n
        hl_chars += n if h else 0
        red_chars += n if is_red(c) else 0
    if red is not None:
        red[0] = red_chars / all_chars if all_chars else 0
    t = re.sub(r"\s+", " ", "".join(keep))
    t = re.sub(r"\(\s*[-–]?\s*\)|\(\s*$", "", t)
    return re.sub(r"\s+([;,.])", r"\1", t).strip(), (hl_chars / all_chars if all_chars else 0)


OPT = re.compile(r"(?:(?<=\s)|^)([A-F])\)\s")


def split_options(L):
    """Satrdagi "A) … B) …" bo'laklari: [(letter, spans)]."""
    res, cur = [], None
    for sp in L["spans"]:
        t = sp[1]
        m = re.match(r"^\s*([A-F])\)\s*(.*)$", t, re.S)
        if m:
            cur = [m.group(1), [(sp[0], m.group(2), sp[2], sp[3], sp[4])], sp[3]]
            res.append(cur)
        elif cur is not None:
            cur[1].append(sp)
        else:
            return None
    return res


def parse(pdf):
    d = fitz.open(pdf)
    seq = []
    for p in d:
        for L in page_lines(p):
            if re.search(r"tayyorlov kurslarimiz|Murojaat:", L["text"]):
                break
            if SKIP.match(L["text"]) or re.fullmatch(r"\d{1,2}", L["text"]) and (L["y0"] < 60 or L["y0"] > p.rect.height - 60):
                continue
            seq.append(L)
    qs, cur, nxt = [], None, 1
    for L in seq:
        t = L["text"]
        m = re.match(r"^(\d{1,2})\.\s*(.*)$", t)
        if m and (int(m.group(1)) == nxt or nxt >= 36 and nxt < int(m.group(1)) <= nxt + 3 and L["x0"] < 80) and (L["spans"][0][4] or L["x0"] < 80 or 300 < L["x0"] < 345) and (m.group(2) == "" or nxt >= 33 or len(m.group(2)) > 3):
            if int(m.group(1)) != nxt:
                print(f"  ⚠ {m.group(1)}-raqam {nxt} deb olindi (manbada raqam tashlab ketilgan)", file=sys.stderr)
            cur = {"no": nxt, "lines": [], "opts": [], "page": L["page"], "first": L}
            rest = m.group(2)
            if rest:
                sp = list(L["spans"])
                first = sp[0]
                sp[0] = (first[0], re.sub(r"^\s*\d{1,2}\.\s*", "", first[1]), first[2], first[3], first[4])
                cur["lines"].append({**L, "spans": sp, "text": rest})
            qs.append(cur)
            nxt += 1
            continue
        if re.match(r"^33\s*[-–]\s*35", t):
            continue
        if cur is None:
            continue
        parts = split_options(L) if OPT.match(t) and cur["no"] <= 35 else None
        if parts:
            cur["opts"] += [[letter, sp, h, L["page"], L["y0"]] for letter, sp, h in parts]
        elif cur["opts"] and cur["no"] <= 32 and L["x0"] > cur["opts"][-1][1][0][0] - 30 and not re.match(r"^\d{1,2}\.", t):
            cur["opts"][-1][1] += [(0, " ", 0, False, False)] + L["spans"]
        else:
            cur["lines"].append(L)
    return d, qs


def para(lines, notes):
    out = _para(lines, notes)
    res = []
    for t in out:
        # bir qatordagi "1) …; 2) …; 3) …" ro'yxatini bandlarga ajratish
        if re.match(r"^1\)\s", t) and re.search(r"\s2\)\s", t):
            res += [x.strip() for x in re.split(r"\s(?=\d{1,2}\)\s)", t) if x.strip()]
        else:
            res.append(t)
    return res


def _para(lines, notes):
    out = []
    for L in lines:
        t, _ = clean(L["spans"], notes)
        if not t:
            continue
        if out and not re.match(r"^(\d{1,2}\)|[IVX]{1,4}\.|[a-h]\)|Javob:)", t) and not (len(out) == 1 and re.search(r"(aniqlang|toping)\.$", out[0]) and len(out[0]) < 45):
            out[-1] = out[-1][:-1] + t if out[-1].endswith("-") else f"{out[-1]} {t}"
        else:
            out.append(t)
    return out


def boxes(d, q):
    """Moslashtirish "qutilari": {page: [(rect, text)]} + yorliqlar. Qaytaradi (stem_cut_y, left{}, right{}) yoki None."""
    ls = [q["first"]] + q["lines"]
    page = q["first"]["page"]
    pls = [L for L in ls if L["page"] == page] or ls
    pg = d[page - 1]
    y0 = min(L["y0"] for L in pls) - 2
    oy = [o[4] for o in q["opts"] if o[3] == page]
    y1 = min(oy) if oy else pg.rect.height
    rects = []
    for dr in pg.get_drawings():
        r = dr["rect"]
        if 60 < r.width < 420 and 14 < r.height < 140 and y0 <= r.y0 and r.y1 <= y1 + 4:
            if not any(abs(r.x0 - o.x0) < 2 and abs(r.y0 - o.y0) < 2 for o in rects):
                rects.append(r)
    if len(rects) < 4:
        return None
    words = pg.get_text("words")
    inside = lambda w, r: r.x0 - 1 <= (w[0] + w[2]) / 2 <= r.x1 + 1 and r.y0 - 1 <= (w[1] + w[3]) / 2 <= r.y1 + 1  # noqa: E731
    mid = sorted(r.x0 for r in rects)
    gap = max(range(1, len(mid)), key=lambda i: mid[i] - mid[i - 1])
    split = (mid[gap - 1] + mid[gap]) / 2
    left, right = [], []
    for r in rects:
        t = re.sub(r"\s+", " ", " ".join(w[4] for w in words if inside(w, r))).strip()
        (left if r.x0 < split else right).append((r, t))
    labels = [w for w in words if y0 <= w[1] <= y1 + 4 and not any(inside(w, r) for r in rects) and re.fullmatch(r"[IVX]{1,4}|[a-h]|\d", w[4])]

    def lab(r, t, side, i):
        m = re.match(r"^(\d{1,2}|[IVX]{1,4}|[a-h])[.)]\s*(.*)$", t)
        if m:
            return m.group(1), m.group(2)
        cy = (r.y0 + r.y1) / 2
        near = [w for w in labels if w[2] <= r.x0 + 12 and r.x0 - w[2] < 70 and abs((w[1] + w[3]) / 2 - cy) < r.height / 2 + 6]
        if near:
            return max(near, key=lambda w: w[2])[4], t
        return (str(i + 1) if side == "L" else "abcdefghijklmnopqrstuvwxyz"[i % 26]), t
    L = dict(lab(r, t, "L", i) for i, (r, t) in enumerate(sorted(left, key=lambda x: x[0].y0)))
    R = dict(lab(r, t, "R", i) for i, (r, t) in enumerate(sorted(right, key=lambda x: x[0].y0)))
    return min(r.y0 for r in rects), L, R


ROMAN = {"I": "1", "II": "2", "III": "3", "IV": "4", "V": "5", "VI": "6"}


def lit(x):
    return repr(x)


def build(pdf, vid):
    d, qs = parse(pdf)
    warn, out, topics = [], [], {}
    nums = [q["no"] for q in qs]
    if nums != list(range(1, 46)):
        warn.append(f"raqamlar: {nums}")
    for q in qs:
        n = q["no"]
        notes = []
        paras = para(q["lines"], notes)
        flags = []
        if 1 <= n <= 32:
            opts, reds = {}, []
            for letter, sp, h, *_ in q["opts"]:
                rf = [0]
                t, frac = clean(sp, notes, codes=True, red=rf)
                opts[letter] = (t, h or frac > 0.5)
                if rf[0] > 0.6:
                    reds.append(letter)
            yellow = [k for k, (_, h) in opts.items() if h]
            if not yellow and len(reds) == 1:
                yellow = reds  # ba'zi variantlarda kalit — qizil rangdagi javob (sariq marker yo'q)
            if "".join(sorted(opts)) != "ABCD":
                flags.append(f"TODO variantlar {''.join(sorted(opts))}")
            if len(yellow) != 1:
                flags.append(f"TODO kalit aniqlanmadi ({''.join(yellow) or '-'})")
            if notes:
                flags.append("TODO izoh matnlari: " + " | ".join(notes)[:200])
            o = [opts.get(k, ("?", 0))[0] for k in "ABCD"]
            correct = yellow[0] if len(yellow) == 1 else "A"
            stem_all = " ".join(paras)
            items = [p for p in paras[1:] if re.match(r"^\d{1,2}\)\s", p)]
            if "xronologik" in stem_all and len(items) >= 3:
                rest = [p for p in paras[1:] if p not in items]
                its = [re.sub(r"^\d{1,2}\)\s*", "", p) for p in items]
                out.append(f"Q.append(chron({n}, P[{n}], {lit(chr(10).join([paras[0]] + rest))}, {lit(its)}, {lit(o)}, {lit(correct)}, {q['page']}, flags={lit(flags)}))")
            elif (bx := boxes(d, q)) and re.search(r"moslashtiril|mos(lab| ravishda)|moslarini", stem_all):
                cut, Lb, Rb = bx
                stem_lines = [L for L in q["lines"] if not (L["page"] == q["first"]["page"] and L["y0"] >= cut - 2)]
                stem = " ".join(para(stem_lines, []))
                if re.match(r"^\d", o[0] or "") and all(k in ROMAN for k in Lb):
                    Lb = {ROMAN[k]: v for k, v in Lb.items()}
                flags.append("TODO qutilar tekshirilsin")
                out.append(f"Q.append(matching({n}, P[{n}], {lit(stem)}, {lit(Lb)}, {lit(Rb)}, {lit(o)}, {lit(correct)}, {q['page']}, flags={lit(flags)}))")
            else:
                if re.search(r"moslashtiril|xarita|rasm|jadval|Venn", stem_all):
                    flags.append("TODO tuzilma (moslashtirish/rasm/jadval) qo'lda")
                out.append(f"Q.append(single({n}, P[{n}], {lit(chr(10).join(paras))}, {lit(o)}, {lit(correct)}, page={q['page']}, flags={lit(flags)}))")
        elif n == 33:
            bq = [x for x in qs if x["no"] in (33, 34, 35)]
            opts = {}
            for x in bq:
                for letter, sp, h, *_ in x["opts"]:
                    yrs = [s[1].strip() for s in sp if not is_black(s[2]) and re.search(r"\d{3,4}", s[1])]
                    t, _ = clean(sp, notes)
                    y = re.search(r"\d{3,4}", yrs[0]).group(0) if yrs else None
                    opts[letter] = (t, int(y) if y else None)
            subs = []
            for x in bq:
                raw = " ".join(s[1] for L in x["lines"] for s in L["spans"])
                m = re.search(r"[–-]\s*([A-F])\s*$", raw.strip())
                if not m:
                    flags.append(f"TODO {x['no']}: kalit topilmadi")
                subs.append((x["no"], f"P[{x['no']}]", " ".join(para(x["lines"], notes)), m.group(1) if m else "A"))
            if "".join(sorted(opts)) != "ABCDEF":
                flags.append(f"TODO blok variantlari {''.join(sorted(opts))}")
            subs_s = "[" + ", ".join(f"({a}, {b}, {lit(c)}, {lit(e)})" for a, b, c, e in subs) + "]"
            out.append(f"Q.append(block('33–35-test topshiriqlariga mos keluvchi javoblarni (A–F) javob variantlaridan tanlang.', {lit(dict(sorted(opts.items())))}, {subs_s}, {q['page']}, flags={lit(flags)}))")
            topics["33-35"] = "aralash"
        elif n in (34, 35):
            continue
        else:
            ctx, parts, cur = [], {}, None
            for L in q["lines"]:
                t, _ = clean(L["spans"], [])
                mj = re.match(r"^Javob:?\s*([ab])?\)?\s*(.*)$", t)
                mq = re.match(r"^([ab])\)\s*(.*)$", t)
                if mj:
                    hl = re.sub(r"\s+", " ", "".join(s[1] for s in L["spans"] if s[3])).strip()
                    hl = re.sub(r"^[ab]\)\s*", "", hl).strip(" ;.")
                    lab = mj.group(1) or cur or ("a" if "a" not in parts or "ans" in parts.get("a", {}) and "b" not in parts else "b")
                    parts.setdefault(lab, {})["ans"] = hl or mj.group(2)
                    if not hl:
                        flags.append(f"TODO {lab}: sariq javob yo'q")
                    cur = None
                elif mq and "ans" not in parts.get(mq.group(1), {}):
                    cur = mq.group(1)
                    parts.setdefault(cur, {})["prompt"] = mq.group(2)
                elif cur:
                    parts[cur]["prompt"] += " " + t
                else:
                    ctx.append(t)
            pp = []
            for lab in "ab":
                x = parts.get(lab, {})
                if "ans" not in x or "prompt" not in x:
                    flags.append(f"TODO {lab}: to'liq ajratilmadi")
                ans = re.sub(r"_{2,}", " ", x.get("ans", "?")).strip(" /;") or "?"
                alts = [ans] + [a.strip() for a in re.split(r",\s*|;\s*|\s+yoki\s+|/", ans) if a.strip() and a.strip() != ans and len(a.strip()) > 2]
                kind = "year" if re.fullmatch(r"\d{3,4}(-yil(da)?)?", ans) else "number" if re.fullmatch(r"\d+", ans) else "text"
                pp.append(f"part({lit(lab)}, {lit(x.get('prompt', '?').strip())}, op_pts({n})[{0 if lab == 'a' else 1}], {lit(alts)}, {lit(kind)})")
            ctx = [re.sub(r"\s*https?://\S+", "", c).strip() for c in ctx]
            out.append(f"Q.append(op({n}, {lit(' '.join(c for c in ctx if c))}, [{', '.join(pp)}], {q['page']}, flags={lit(flags)}))")
        for f in flags:
            warn.append(f"#{n}: {f}")
        topics.setdefault(str(n), "aralash")
    return out, topics, warn


HEADER = '''#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""{vid} — «{label}» (tarix fanidan Milliy sertifikat namunasidagi test; mualliflar: {authors}).
scripts/tms.py bilan matnli PDF'dan avtomatik olingan va sahifa rasmlari bilan qo'lda tekshirilgan; kalit — manbadagi
sariq marker, 33–35 — qizil "– X", ochiq savollar — "Javob" dagi sariq matn. Tuzuvchining qizil izohlari olib tashlangan.
Manbada ballar ko'rsatilmagan: standart milliy sertifikat ballari (STD_POINTS). Mavzular taxminiy. Hamma uchun ochiq variant.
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
    m = re.search(r"TMS (\d+|Namunaviy)", name)
    label = f"TMS {m.group(1)}-variant" if m and m.group(1).isdigit() else "TMS namunaviy variant"
    authors = ["Zaxiriddin Jumanazarov", "Bahrom Hikmatov", "Husanboy Xoldorov"]
    source = {"file": name, "label": label, "authors": authors, "obtained_from": "foydalanuvchi",
              "note": "Milliy sertifikat namunasidagi mualliflik testi (javobli)"}
    lines, topics, warn = build(pdf, vid)
    body = HEADER.format(vid=vid, label=label, authors=", ".join(authors), source=lit(source)) + "\n".join(lines) + "\n\nTOPICS = " + lit(topics) + "\n\n" + \
        f'write({lit(vid)}, SOURCE, Q, TOPICS, "Manbada ballar ko\'rsatilmagan — standart milliy sertifikat ballari.")\n'
    target.write_text(body, encoding="utf-8")
    print(f"yozildi: {target}")
    for w in warn:
        print("  ⚠", w)


if __name__ == "__main__":
    main()
