#!/usr/bin/env python3
"""guests.csv -> guests/<id>.json (mỗi khách một file) + links.csv

Dùng:
    python3 scripts/make_links.py                 # đọc guests.csv
    python3 scripts/make_links.py --csv guests.sample.csv
    python3 scripts/make_links.py --prune         # xóa guests/*.json không còn trong CSV (vd. khách mẫu)

Cột đọc: name, group, greeting, note, id, self, you, addr (cách gọi ở hero; trống thì theo nhóm), memory (yes|no, trống = no: yes thì link có thêm &memory=yogurt01 để hiện dải phim "Một vài khung hình"; không ghi vào guests/<id>.json). Mọi cột khác (phone, email...) bị bỏ qua
và KHÔNG bao giờ được ghi vào guests/<id>.json.
- id đã có thì giữ nguyên (link đã gửi không hỏng); id mới được ghi ngược vào CSV.
- greeting để trống -> lấy mặc định theo nhóm (scripts/config.py).
- Cũng cập nhật og:url / og:image trong index.html theo BASE_URL.
"""
import argparse
import csv
import json
import re
import secrets
import sys
import unicodedata
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import config as C  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent
GUESTS = ROOT / "guests"
ID_RE = re.compile(r"^[a-z0-9-]{3,40}$")
ALPHABET = "abcdefghijkmnpqrstuvwxyz23456789"  # bỏ 0/o/1/l
PHONE_RE = re.compile(r"(?:\+?84|0)[\s.-]?\d(?:[\s.-]?\d){7,9}")
EMAIL_RE = re.compile(r"[^@\s]+@[^@\s]+\.[^@\s]+")
FIELDS = ["name", "group", "greeting", "note", "id", "self", "you", "addr", "memory"]
MEMORY_PARAM = "&memory=yogurt01"   # khách memory=yes: link có thêm tham số này (chỉ ẩn/hiện dải phim, không phải bảo mật)


def slug(text):
    text = text.replace("đ", "d").replace("Đ", "D")
    text = unicodedata.normalize("NFD", text)
    text = "".join(ch for ch in text if unicodedata.category(ch) != "Mn")
    text = re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-")
    return text


def new_id(name, taken, prefix=""):
    words = slug(name).split("-")
    base = prefix or (words[-1] if words and words[-1] else "khach")[:20]
    if len(base) < 2:
        base = "khach"
    while True:
        cand = f"{base}-{''.join(secrets.choice(ALPHABET) for _ in range(4))}"
        if cand not in taken:
            return cand


KIN = ["gia đình", "thầy", "cô", "ông", "bà", "bác", "chú", "thím", "cậu", "mợ", "dì", "dượng", "anh", "chị", "em"]


def infer_you(group, name, greeting):
    if group == "thayco":
        m = re.search(r"\b(thầy|cô)\b", f"{name} {greeting}", re.I)
        return m.group(1).lower() if m else ""
    if group == "anhchi":
        m = re.match(r"^(anh|chị)\b", name.strip(), re.I)
        return m.group(1).lower() if m else ""
    if group == "giadinh":
        low = name.lower()
        for k in KIN:
            if low == k or low.startswith(k + " "):
                return "cả nhà" if k == "gia đình" else k
    return ""


def has_contact(text):
    return bool(PHONE_RE.search(text) or EMAIL_RE.search(text))


def update_og(base):
    p = ROOT / "index.html"
    if not p.exists():
        return False
    s = p.read_text(encoding="utf-8")
    s2 = re.sub(r'(<meta property="og:url" content=")[^"]*(")', lambda m: m.group(1) + base + m.group(2), s)
    s2 = re.sub(r'(<meta property="og:image" content=")[^"]*(")', lambda m: m.group(1) + base + "assets/og.jpg" + m.group(2), s2)
    if s2 != s:
        p.write_text(s2, encoding="utf-8")
        return True
    return False


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--csv", default=str(ROOT / "guests.csv"))
    ap.add_argument("--prune", action="store_true", help="xóa guests/*.json không có trong CSV")
    args = ap.parse_args()

    base = C.BASE_URL
    if not re.match(r"^https://[^\s\"'<>]+/$", base):
        sys.exit("BASE_URL trong scripts/config.py phải dạng https://.../ (có / ở cuối)")

    src = Path(args.csv)
    if not src.exists():
        sys.exit(f"Không thấy {src}. Sao chép guests.sample.csv thành guests.csv rồi điền khách.")

    with src.open(encoding="utf-8-sig", newline="") as f:
        reader = csv.DictReader(f)
        headers = [h.strip() for h in (reader.fieldnames or [])]
        rows = [{(k or "").strip(): (v or "").strip() for k, v in r.items()} for r in reader]
    if "name" not in headers:
        sys.exit("CSV cần có cột name")
    for col in FIELDS:
        if col not in headers:
            headers.append(col)

    warns = []
    GUESTS.mkdir(exist_ok=True)
    taken = {r["id"] for r in rows if ID_RE.match(r.get("id", ""))}
    taken |= {p.stem for p in GUESTS.glob("*.json")}
    seen, links, written = set(), [], 0

    for n, r in enumerate(rows, start=2):  # dòng 1 là tiêu đề
        name = r.get("name", "")
        if not name:
            continue
        gid = r.get("id", "")
        if gid and not ID_RE.match(gid):
            warns.append(f"Dòng {n}: id '{gid}' sai định dạng -> tạo id mới (link cũ, nếu đã gửi, sẽ không chạy)")
            gid = ""
        if gid in seen:
            warns.append(f"Dòng {n}: id '{gid}' bị trùng -> tạo id mới")
            gid = ""
        if not gid:
            gid = new_id(name, taken, C.GROUPS.get(r.get("group", ""), {}).get("id_prefix", ""))
            taken.add(gid)
        seen.add(gid)
        r["id"] = gid

        group = r.get("group", "").lower()
        if group and group not in C.GROUPS:
            warns.append(f"Dòng {n} ({name}): nhóm '{group}' không có trong {list(C.GROUPS)} -> dùng lời mời chung")
        g = C.GROUPS.get(group, C.DEFAULT_GROUP)

        given = name.split()[-1]
        greeting = r.get("greeting", "") or g["greeting"].format(name=name, given=given)
        if group == "thayco" and not r.get("greeting") and not re.match(r"^(thầy|cô)\b", name, re.I):
            warns.append(f"Dòng {n} ({name}): nhóm thayco nên ghi tên dạng 'thầy …'/'cô …' hoặc điền cột greeting")

        note = r.get("note", "")
        words = len(note.split())
        limit = C.NOTE_MAX_WORDS_BY_GROUP.get(group, C.NOTE_MAX_WORDS)
        if words > limit:
            warns.append(f"Dòng {n} ({name}): lời nhắn {words} chữ > {limit}")

        data = {"name": name, "group": group, "greeting": greeting}
        if note:
            data["note"] = note
        data["self"] = r.get("self", "") or g["self"]
        # Danh xưng người nhận (mọi nhóm): cột you; để trống thì tự suy từ chữ đầu của tên
        # ("thầy …"/"cô …", "bác …", "gia đình …" -> "cả nhà"); không suy được thì dùng mặc định trong js/main.js
        you = r.get("you", "") or infer_you(group, name, greeting) or g.get("you", "")
        if group == "anhchi" and not re.match(r"^(anh|chị)\b", name, re.I):
            warns.append(f"Dòng {n} ({name}): nhóm anhchi nên ghi tên dạng 'anh …'/'chị …'")
        if not you and group == "giadinh":
            warns.append(f"Dòng {n} ({name}): không suy được cột you -> thư sẽ viết 'đón người nhà'; điền you (vd. bác, cả nhà) nếu muốn")
        if you:
            data["you"] = you
        data["signature"] = g["signature"]
        data["addr"] = r.get("addr", "") or g["addr"].format(name=name, given=given)
        data["invite"] = g["invite"]

        bad = [k for k, v in data.items() if isinstance(v, str) and has_contact(v)]
        if bad:
            warns.append(f"Dòng {n} ({name}): {', '.join(bad)} có vẻ chứa số điện thoại/email -> BỎ QUA khách này, hãy sửa CSV")
            continue

        (GUESTS / f"{gid}.json").write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        written += 1
        mem = r.get("memory", "").lower()
        if mem not in ("", "yes", "no"):
            warns.append(f"Dòng {n} ({name}): memory '{mem}' không phải yes/no -> coi như no")
        if not r.get("memory"):
            r["memory"] = "no"
        links.append({"name": name, "group": group, "link": f"{base}?id={gid}" + (MEMORY_PARAM if mem == "yes" else "")})

    # Ghi id ngược vào CSV (giữ nguyên mọi cột khác)
    with src.open("w", encoding="utf-8-sig", newline="") as f:
        w = csv.DictWriter(f, fieldnames=headers, extrasaction="ignore")
        w.writeheader()
        for r in rows:
            w.writerow({h: r.get(h, "") for h in headers})

    out = ROOT / "links.csv"
    with out.open("w", encoding="utf-8-sig", newline="") as f:
        w = csv.DictWriter(f, fieldnames=["name", "group", "link"])
        w.writeheader()
        w.writerows(links)

    removed = []
    if args.prune:
        for p in GUESTS.glob("*.json"):
            if p.stem not in seen:
                p.unlink()
                removed.append(p.name)

    og = update_og(base)

    print(f"Đã ghi {written} file guests/<id>.json, links.csv ({len(links)} link), id ghi ngược vào {src.name}")
    if removed:
        print(f"Đã xóa {len(removed)} file khách không còn trong CSV: {', '.join(sorted(removed))}")
    print(f"BASE_URL: {base}" + ("  (đã cập nhật og:url/og:image trong index.html)" if og else ""))
    if "yogurt01.github.io/graduation-invitation/" in base:
        print("Lưu ý: BASE_URL đang là giá trị mặc định; sửa scripts/config.py nếu tên repo khác.")
    if warns:
        print("\nCẢNH BÁO:")
        for m in warns:
            print("  - " + m)


if __name__ == "__main__":
    main()
