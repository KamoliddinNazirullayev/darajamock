"""Variant generatorlari uchun umumiy yordamchilar (build_vXX.py).

Har bir build_vXX.py skan/PDF'dan qo'lda ko'chirilgan savollarni shu funksiyalar bilan yozadi
va write() orqali data/exams/vXX.json ga saqlaydi. Sxema: src/lib/exam-schema.ts.
Apostroflar: oʻ gʻ (U+02BB), tutuq belgisi ʼ (U+02BC). Barcha savollar verified=false.
"""
import json
import pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
TOPIC_IDS = {"jahon_qadimgi", "jahon_orta", "jahon_yangi", "jahon_eng_yangi",
             "vatan_orta", "vatan_xonlik", "vatan_xx", "atamalar", "aralash"}

# Milliy sertifikat formatidagi standart ballar (v07 va Alijonov/Usmonov variantlarida bir xil).
# Muallif ball ko'rsatmagan variantlar uchun ishlatiladi.
STD_POINTS = {1: 1.3, 2: 2.2, 3: 1.3, 4: 3.2, 5: 3.2, 6: 3.2, 7: 2.2, 8: 2.2, 9: 2.2, 10: 2.2, 11: 3.2, 12: 1.3,
              13: 3.2, 14: 1.3, 15: 2.2, 16: 2.2, 17: 2.2, 18: 3.2, 19: 3.2, 20: 3.2, 21: 1.3, 22: 2.2, 23: 2.2,
              24: 1.3, 25: 1.3, 26: 2.2, 27: 2.2, 28: 1.3, 29: 1.3, 30: 2.2, 31: 2.2, 32: 1.3, 33: 2.2, 34: 2.2,
              35: 2.2}


def single(no, pts, stem, opts, correct, items=None, flags=None, page=None, kind="single", **kw):
    assert len(opts) == 4 and correct in "ABCD", f"Q{no}: 4 ta variant va A-D javob kerak"
    q = {"no": no, "type": kind, "points": pts, "stem": stem, "items": items,
         "options": dict(zip("ABCD", opts)), "correct": correct,
         "flags": flags or [], "verified": False, "src_page": page}
    q.update(kw)
    return q


def chron(no, pts, stem, items, opts, correct, page, flags=None):
    return single(no, pts, stem, opts, correct, items=items, kind="chronology", page=page, flags=flags)


def matching(no, pts, stem, left, right, opts, correct, page, flags=None):
    return single(no, pts, stem, opts, correct, kind="matching", page=page, flags=flags, left=left, right=right)


def table(no, pts, stem, table_, facts, opts, correct, page, kind="table_fill", flags=None):
    return single(no, pts, stem, opts, correct, kind=kind, page=page, flags=flags, table=table_, facts=facts)


def block(stem, options, subs, page, flags=None):
    """33-35: options = {"A": ("matn", yil|None), ...}; subs = [(33, ball, "savol", "A"), ...]"""
    return {"no": "33-35", "type": "block_matching", "stem": stem,
            "shared_options": {k: ({"text": t, "year": y} if y is not None else {"text": t}) for k, (t, y) in options.items()},
            "questions": [{"no": n, "points": p, "stem": s, "correct": c} for n, p, s, c in subs],
            "flags": flags or [], "verified": False, "src_page": page}


def op(no, stem, parts, page, flags=None):
    return {"no": no, "type": "open", "stem": stem, "parts": parts, "flags": flags or [],
            "verified": False, "src_page": page}


def part(label, prompt, pts, ans, kind="text"):
    if isinstance(ans, str):
        ans = [ans]
    return {"label": label, "prompt": prompt, "points": pts, "kind": kind, "accepted": ans}


def crop(pdf, page, rect, out_name, zoom=3):
    """PDF sahifasidan rasm qirqib public/exam-img/ ga saqlaydi. rect = (x0, y0, x1, y1) sahifa ulushlarida (0..1)."""
    import fitz  # pymupdf: faqat generator ishga tushirilganda kerak
    d = fitz.open(pdf)
    p = d[page - 1]
    r = p.rect
    clip = fitz.Rect(r.x0 + rect[0] * r.width, r.y0 + rect[1] * r.height, r.x0 + rect[2] * r.width, r.y0 + rect[3] * r.height)
    out = ROOT / "public" / "exam-img" / out_name
    out.parent.mkdir(parents=True, exist_ok=True)
    p.get_pixmap(matrix=fitz.Matrix(zoom, zoom), clip=clip).save(str(out))
    return f"/exam-img/{out_name}"


import re

_OG = re.compile(r"([oOgG])['’‘ʻ`]")


def fix(text):
    """Apostroflarni v07 bilan bir xil qiladi: o'/g' -> oʻ/gʻ, qolgan ' -> ʼ (tutuq belgisi)."""
    text = _OG.sub(lambda m: m.group(1) + "ʻ", text)
    return re.sub(r"['’`]", "ʼ", text)


def _fix_all(x):
    if isinstance(x, str):
        return fix(x)
    if isinstance(x, list):
        return [_fix_all(v) for v in x]
    if isinstance(x, dict):
        # kalitlar (A, B, I, a...) va texnik maydonlar o'zgarmaydi
        return {k: (v if k in ("type", "kind", "correct", "label", "image", "topic", "no") else _fix_all(v)) for k, v in x.items()}
    return x


def write(variant_id, source, questions, topics, scoring_note, hidden=False):
    """Tekshiradi va data/exams/<variant_id>.json ga yozadi.
    hidden=True — haftalik mock varianti: import uni har deploy'da draft qiladi (barcha hovuzlardan yashirin)."""
    questions = [_fix_all(q) for q in questions]
    nums = []
    for q in questions:
        if q["type"] == "block_matching":
            nums += [s["no"] for s in q["questions"]]
        else:
            nums.append(q["no"])
    assert nums == list(range(1, 46)), f"raqamlar 1..45 bo'lishi kerak: {nums}"
    for q in questions:
        t = topics[str(q["no"])]
        assert t in TOPIC_IDS, f"noma'lum mavzu {t}"
        q["topic"] = t
    data = {"variant_id": variant_id, "source": source, "scoring_note": scoring_note, "questions": questions}
    if hidden:
        data = {"variant_id": variant_id, "hidden": True, **{k: v for k, v in data.items() if k != "variant_id"}}
    out = ROOT / "data" / "exams" / f"{variant_id}.json"
    out.write_text(json.dumps(data, ensure_ascii=False, indent=1), encoding="utf-8")
    print("wrote", out, len(questions), "entries")
