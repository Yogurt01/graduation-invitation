#!/usr/bin/env python3
"""images/indi + images/group + images/deco  ->  assets/photos/*.webp + assets/photos/photos.json + assets/og.jpg

Chạy lại mỗi khi thay/thêm ảnh:   python3 scripts/optimize_images.py
Tùy chọn:  --gray   nung đen trắng vào file (nhẹ hơn ~20-30%, dùng khi vượt ngân sách)

Nguồn (ảnh gốc, nằm trong .gitignore):
  images/indi/indi_N.ext    ảnh chân dung
  images/group/group_N.ext  ảnh nhóm cho dải phim (khung 3:2), theo thứ tự số; cũng là nguồn ghép nền khảm (mosaic)
  images/deco/deco_N.ext    ảnh trang trí có màu (khối Bức thư): xuất bản nhỏ 600w + bản lớn (cạnh dài 1600px), GIỮ MÀU
Chỗ dùng ảnh indi sửa ở HERO / GRID bên dưới (khung vòm: images/round5, ROUND5) (và ghi lại trong docs/photos.md).

photos.json giữ "focus" (vị trí dọc, %, mặc định 35) và "focusX" (ngang, %, mặc định 50) của từng ảnh
theo vai trò + tên file gốc. Sửa số trong photos.json rồi chạy lại để cắt lại.
Nhạc: assets/audio/bgm.m4a (tạo bằng scripts/make_audio.py) được ghi vào photos.json; chưa có thì "audio": null và nút nhạc ẩn.
"""
import io
import json
import random
import re
import sys
from pathlib import Path

from PIL import Image, ImageFilter, ImageOps

ROOT = Path(__file__).resolve().parent.parent
SRC_INDI = ROOT / "images/indi"
SRC_GROUP = ROOT / "images/group"
SRC_DECO = ROOT / "images/deco"
SRC_ROUND5 = ROOT / "images/round5"
OUT = ROOT / "assets/photos"
AUDIO = ROOT / "assets/audio"
OG = ROOT / "assets/og.jpg"

# Chỗ dùng ảnh indi (tên không có đuôi)
HERO = "indi_1"                    # hero + og.jpg
# Khung vòm ở Hẹn gặp: trình chiếu 5 ảnh trong images/round5 (round5_1..5), thứ tự 1 -> 5. Giữ nguyên màu, không bao giờ đen trắng.
# Ảnh xuất nguyên tỉ lệ gốc (không cắt); CSS object-fit + object-position cắt theo focus. Sau lần chạy đầu, focus/fit trong
# photos.json (mục "round5") được giữ lại nên sửa ở đó rồi chạy lại. focus = % theo chiều dọc, focusX = % theo chiều ngang
# (object-position); fit = "cover" hoặc "contain" (contain: nền là chính ảnh phóng to + blur, làm trong CSS).
ROUND5 = [
    {"src": "round5_1.jpg", "focus": 12, "focusX": 50, "fit": "cover", "alt": "Bền trong lễ phục tốt nghiệp, ôm bó hoa"},
    {"src": "round5_2.jpg", "focus": 50, "focusX": 67, "fit": "cover", "alt": "Bền đi trên bãi biển, nhìn ra khơi"},
    {"src": "round5_3.jpg", "focus": 50, "focusX": 8, "fit": "cover", "alt": "Bền ngủ gục trên bàn, nhìn qua màn hình máy ảnh"},
    {"src": "round5_4.jpg", "focus": 50, "focusX": 8, "fit": "cover", "alt": "Bền trong buổi học quân sự"},
    {"src": "round5_5.jpg", "focus": 50, "focusX": 100, "fit": "cover", "alt": "Bền bên chiếc xe đạp cạnh cột chỉ đường"},
]
ROUND5_MIN_MEAN = 100             # độ sáng trung bình (0-255) thấp hơn mức này thì nâng nhẹ bằng gamma
ROUND5_MIN_GAMMA = 0.7            # nâng tối đa tới gamma 0.7 (không làm cháy)
GRID = ["indi_2", "indi_4", "indi_5", "indi_6", "indi_7", "indi_8", "indi_9", "indi_13"]  # nền lưới Lời cảm ơn

EXTS = {".jpg", ".jpeg", ".png", ".webp", ".tif", ".tiff"}
STRIP_WIDTHS = (360, 480)         # khung 180x120 (mobile) / 240x160 (>=768px), 3:2
HERO_P = (720, 1080)              # dọc 9:16 cho điện thoại (không phóng to quá ảnh gốc)
HERO_L = (960, 1600)              # ngang, giữ tỉ lệ ảnh gốc
ROUND5_W = (480, 960)             # khung vòm 3:4.2, ảnh nguyên tỉ lệ gốc
GRID_W = 320                      # ô vuông
# Ngân sách (KB)
STRIP_FRAME_KB = 20
STRIP_TOTAL_KB = 1100             # mỗi bộ biến thể (360w hoặc 480w), 52 ảnh (~21 KB/ảnh); chỉ tải khi dải phim sắp vào màn hình
HERO_KB = 150
ROUND5_KB = 150
ROUND5_KB_OVERRIDE = {("round5_5", 960): 220}   # ảnh phong cảnh nhiều chi tiết (lá cây, đá), 150 KB làm vỡ khối
ROUND5_MIN_Q = 60                 # không hạ quality dưới mức này (tránh vỡ khối); vượt ngân sách thì cảnh báo
GRID_KB = 16
FONTS_KB = 80                     # woff2 trong assets/fonts
INITIAL_KB = 600
AUDIO_KB = 1536
DEFAULT_FOCUS, DEFAULT_FOCUS_X = 35, 50

# Ảnh deco: bản nhỏ rộng 600px (cụm ảnh trên kính), bản lớn cạnh dài 1600px (xem phóng to). Giữ màu.
DECO_SMALL = 600
DECO_LARGE = 1600
DECO_SMALL_KB = 60
DECO_LARGE_KB = 260
# Nền khảm khối Bức thư: ô gần vuông bo góc (~18% cạnh), khe 2px màu #D6DACE, đen trắng; ảnh từ images/group lặp + xáo theo seed cố định.
# Kích thước đủ lớn để không phải phóng to khi phủ 100svh (desktop rộng >= 2400px, mobile >= 1200px).
MOSAIC_CELL = {"landscape": 36, "portrait": 48}   # px mỗi ô (gồm khe) trong file xuất ra
MOSAIC_SPECS = {"landscape": (70, 45), "portrait": (26, 45)}   # (cột, hàng)
MOSAIC_GAP = 2
MOSAIC_GAP_COLOR = (0xD6, 0xDA, 0xCE)
MOSAIC_RADIUS = 0.18
MOSAIC_KB = 450
MOSAIC_BLUR = 0.8
MOSAIC_SEED = 20261206

GRAY = "--gray" in sys.argv


def num(p):
    m = re.search(r"_(\d+)", p.name)
    return int(m.group(1)) if m else 10**6


def load(p, color=False):
    """color=True: luôn giữ màu, bỏ qua --gray (ảnh khung vòm)."""
    im = Image.open(p)
    im = ImageOps.exif_transpose(im).convert("RGB")
    if GRAY and not color:
        im = ImageOps.grayscale(im).convert("RGB")
    return im


def crop_to(im, aspect, fx, fy):
    """Cắt về tỉ lệ aspect (w/h); fx, fy là vị trí cửa sổ cắt (0 = sát trên/trái, 100 = sát dưới/phải)."""
    w, h = im.size
    if w / h > aspect:            # quá rộng -> cắt ngang
        nw = round(h * aspect)
        x = round((w - nw) * fx / 100)
        return im.crop((x, 0, x + nw, h))
    nh = round(w / aspect)        # quá cao -> cắt dọc
    y = round((h - nh) * fy / 100)
    return im.crop((0, y, w, y + nh))


def lift(im):
    """Nâng nhẹ ảnh tối bằng gamma (>= ROUND5_MIN_GAMMA) cho độ sáng trung bình đạt ROUND5_MIN_MEAN; ảnh đủ sáng giữ nguyên.
    Trả (ảnh, gamma dùng, độ sáng trung bình trước khi nâng)."""
    import math
    m = sum(i * n for i, n in enumerate(im.convert("L").histogram())) / (im.width * im.height)
    gamma = 1.0 if m >= ROUND5_MIN_MEAN else max(ROUND5_MIN_GAMMA, math.log(ROUND5_MIN_MEAN / 255) / math.log(max(m, 1) / 255))
    if abs(gamma - 1.0) < 0.01:
        return im, 1.0, m
    lut = [round(255 * (i / 255) ** gamma) for i in range(256)]
    return im.point(lut * 3), gamma, m


def encode(im, max_kb, q_start=78, q_min=45):
    """WebP, hạ quality dần đến khi <= max_kb. Trả (bytes, quality)."""
    q = q_start
    while True:
        buf = io.BytesIO()
        im.save(buf, "WEBP", quality=q, method=6)
        data = buf.getvalue()
        if len(data) <= max_kb * 1024 or q <= q_min:
            return data, q
        q -= 4


def resize_w(im, w):
    if im.width <= w:
        return im.copy()
    return im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)


def kb(n):
    return f"{n / 1024:.1f} KB"


def find(folder, stem):
    for p in folder.iterdir():
        if p.stem == stem and p.suffix.lower() in EXTS:
            return p
    sys.exit(f"Không thấy {folder.name}/{stem}.*")


def rounded_mask(size, radius):
    """Mặt nạ bo góc khử răng cưa (vẽ 4x rồi thu nhỏ)."""
    from PIL import ImageDraw
    k = 4
    m = Image.new("L", (size * k, size * k), 0)
    ImageDraw.Draw(m).rounded_rectangle((0, 0, size * k - 1, size * k - 1), radius=radius * k, fill=255)
    return m.resize((size, size), Image.LANCZOS)


def build_mosaic(group_files, focus_of, cols, rows, cell):
    """Ghép ảnh khảm cols x rows ô (cell px, gồm khe MOSAIC_GAP) từ danh sách ảnh group (lặp), xáo theo seed,
    hai ô liền kề (trái, trên) không trùng ảnh. Mỗi ô cắt vuông theo focus, đen trắng, bo góc."""
    inner = cell - MOSAIC_GAP
    mask = rounded_mask(inner, round(inner * MOSAIC_RADIUS))
    tiles = []
    for p in group_files:
        fy, fx = focus_of(p.name)
        sq = crop_to(load(p), 1.0, fx, fy)
        t = ImageOps.grayscale(sq).resize((inner, inner), Image.LANCZOS)
        t = t.filter(ImageFilter.GaussianBlur(MOSAIC_BLUR))   # nền chỉ là hoa văn dưới lớp phủ 55%: bỏ chi tiết mịn cho nhẹ file
        tiles.append(t.convert("RGB"))
    rng = random.Random(MOSAIC_SEED + cols)
    n = len(tiles)
    grid = [[-1] * cols for _ in range(rows)]
    pool = []
    for r in range(rows):
        for c in range(cols):
            if not pool:
                pool = list(range(n))
                rng.shuffle(pool)
            bad = {grid[r][c - 1] if c else -1, grid[r - 1][c] if r else -1}
            k = next((i for i, v in enumerate(pool) if v not in bad), 0)
            grid[r][c] = pool.pop(k)
    out = Image.new("RGB", (cols * cell, rows * cell), MOSAIC_GAP_COLOR)
    off = MOSAIC_GAP // 2
    for r in range(rows):
        for c in range(cols):
            out.paste(tiles[grid[r][c]], (c * cell + off, r * cell + off), mask)
    return out


def main():
    warns = []
    for d in (SRC_INDI, SRC_GROUP):
        if not d.is_dir():
            sys.exit(f"Không thấy thư mục {d}")
    group = sorted((p for p in SRC_GROUP.iterdir() if p.suffix.lower() in EXTS), key=num)
    if not group:
        sys.exit("images/group/ chưa có ảnh nào.")
    for d in (SRC_INDI, SRC_GROUP):
        for p in d.iterdir():
            if p.is_file() and p.suffix.lower() not in EXTS and not p.name.startswith("."):
                warns.append(f"Bỏ qua {p.name} (định dạng không hỗ trợ; HEIC hãy đổi sang JPG trước)")

    # Giữ focus từ lần chạy trước, theo (vai trò, tên file gốc)
    old = {}
    pj = OUT / "photos.json"
    if pj.exists():
        try:
            d = json.loads(pj.read_text(encoding="utf-8"))
            for role in ("hero",):
                e = d.get(role) or {}
                if e.get("src"):
                    old[(role, e["src"])] = e
            for e in (d.get("round5") or {}).get("slides") or []:
                if e.get("src"):
                    old[("round5", e["src"])] = e
            for role in ("strip", "grid", "deco"):
                for e in d.get(role) or []:
                    if e.get("src"):
                        old[(role, e["src"])] = e
        except (ValueError, AttributeError, TypeError):
            warns.append("photos.json cũ hỏng, dùng focus mặc định")

    def focus(role, name):
        o = old.get((role, name), {})
        fy = o.get("focus", DEFAULT_FOCUS)
        fx = o.get("focusX", DEFAULT_FOCUS_X)
        return max(0, min(100, int(fy))), max(0, min(100, int(fx)))

    OUT.mkdir(parents=True, exist_ok=True)
    for f in OUT.glob("*.webp"):
        f.unlink()
    total = 0

    def write(name, data):
        nonlocal total
        (OUT / name).write_bytes(data)
        total += len(data)

    print(f"Ảnh nguồn: {len(group)} ảnh group · hero {HERO} · vòm {len(ROUND5)} ảnh · lưới {len(GRID)} ảnh" + (" · NUNG ĐEN TRẮNG" if GRAY else ""))

    # --- Hero ---------------------------------------------------------------
    hp = find(SRC_INDI, HERO)
    fy, fx = focus("hero", hp.name)
    im = load(hp)
    hero_sizes = {}
    portrait = crop_to(im, 9 / 16, fx, fy)
    pw = portrait.width
    for w in sorted({min(w, pw) for w in HERO_P}):
        data, q = encode(resize_w(portrait, w), HERO_KB, q_start=78, q_min=40)
        name = f"hero-p-{w}.webp"
        write(name, data)
        hero_sizes[name] = (len(data), q)
    for w in sorted({min(w, im.width) for w in HERO_L}):
        data, q = encode(resize_w(im, w), HERO_KB, q_start=78, q_min=40)
        name = f"hero-l-{w}.webp"
        write(name, data)
        hero_sizes[name] = (len(data), q)
    print(f"\nHero ({hp.name}, {im.width}x{im.height}, bản dọc {portrait.width}x{portrait.height}):")
    for n, (s, q) in hero_sizes.items():
        flag = "" if s <= HERO_KB * 1024 else f"  <-- VƯỢT {HERO_KB} KB"
        print(f"  {n:22} {kb(s):>9}  q{q}{flag}")
        if flag:
            warns.append(f"{n} vượt {HERO_KB} KB")
    if pw < HERO_P[0]:
        warns.append(f"Ảnh hero dọc chỉ rộng {pw}px (< {HERO_P[0]}px): sẽ hơi mềm trên điện thoại màn lớn")

    # og.jpg 1200x630, đen trắng nung sẵn (preview Zalo/Facebook không có CSS filter)
    og = crop_to(im, 1200 / 630, 50, 20).resize((1200, 630), Image.LANCZOS)
    og = ImageOps.autocontrast(ImageOps.grayscale(og), cutoff=0.5)
    og.convert("RGB").save(OG, "JPEG", quality=82, optimize=True, progressive=True)
    total += OG.stat().st_size
    print(f"  og.jpg                 {kb(OG.stat().st_size):>9}  1200x630 (từ {hp.name})")

    # --- Khung vòm: trình chiếu 5 ảnh round5 -----------------------------------
    r5_out = []
    print(f"\nKhung vòm (round5, {len(ROUND5)} ảnh, nguyên tỉ lệ gốc, có màu):")
    for i, d0 in enumerate(ROUND5, 1):
        name = d0["src"]
        ap = SRC_ROUND5 / name
        if not ap.is_file():
            sys.exit(f"Khung vòm: không thấy images/round5/{name} (đặt tên round5_1..5, xem docs/photos.md)")
        o = old.get(("round5", name), {})
        ry = max(0, min(100, int(o.get("focus", d0["focus"]))))
        rx = max(0, min(100, int(o.get("focusX", d0["focusX"]))))
        fit = o.get("fit", d0["fit"])
        fit = fit if fit in ("cover", "contain") else "cover"
        src_im = load(ap, color=True)
        base, g, m0 = lift(src_im)
        rid = ap.stem
        dims = None
        for w in ROUND5_W:
            out = resize_w(base, w)
            budget = ROUND5_KB_OVERRIDE.get((rid, w), ROUND5_KB)
            data, q = encode(out, budget, q_start=80, q_min=ROUND5_MIN_Q)
            write(f"{rid}-{w}.webp", data)
            flag = "" if len(data) <= budget * 1024 else f"  <-- VƯỢT {budget} KB"
            if flag:
                warns.append(f"{rid}-{w}.webp vượt {budget} KB")
            print(f"  {rid}-{w}.webp   {kb(len(data)):>9}  q{q}  {out.width}x{out.height}{flag}")
            dims = out.size if w == ROUND5_W[-1] else dims
        print(f"    gốc {src_im.width}x{src_im.height}, tỉ lệ {src_im.width / src_im.height:.3f}; sáng TB {m0:.0f}" + (f" -> gamma {g:.2f}" if g != 1.0 else " (giữ nguyên)") + f"; focus {ry}/{rx} {fit}")
        r5_out.append({"id": rid, "src": name, "w": dims[0], "h": dims[1], "focus": ry, "focusX": rx, "fit": fit, "alt": o.get("alt", d0["alt"])})

    # --- Lưới nền Lời cảm ơn --------------------------------------------------
    grid = []
    print(f"\nLưới nền ({len(GRID)} ô vuông {GRID_W}px):")
    for i, stem in enumerate(GRID, 1):
        p = find(SRC_INDI, stem)
        gfy, gfx = focus("grid", p.name)
        base = crop_to(load(p), 1.0, gfx, gfy)
        gid = f"grid-{i:02d}"
        data, q = encode(resize_w(base, GRID_W), GRID_KB, q_start=72, q_min=40)
        write(f"{gid}-{GRID_W}.webp", data)
        grid.append({"id": gid, "src": p.name, "focus": gfy, "focusX": gfx})
        print(f"  {gid}-{GRID_W}.webp          {kb(len(data)):>9}  ({p.name})")

    # --- Dải phim -----------------------------------------------------------
    strip = []
    totals = {w: 0 for w in STRIP_WIDTHS}
    over = []
    for i, p in enumerate(group, 1):
        sfy, sfx = focus("strip", p.name)
        base = crop_to(load(p), 3 / 2, sfx, sfy)
        sid = f"strip-{i:02d}"
        for w in STRIP_WIDTHS:
            data, q = encode(resize_w(base, w), STRIP_FRAME_KB, q_start=76, q_min=40)
            write(f"{sid}-{w}.webp", data)
            totals[w] += len(data)
            if len(data) > STRIP_FRAME_KB * 1024:
                over.append(f"{sid}-{w}.webp ({kb(len(data))})")
        strip.append({"id": sid, "src": p.name, "focus": sfy, "focusX": sfx})
    print(f"\nDải phim ({len(strip)} ảnh group, khung 3:2):")
    for w in STRIP_WIDTHS:
        flag = "" if totals[w] <= STRIP_TOTAL_KB * 1024 else f"  <-- VƯỢT ngân sách {STRIP_TOTAL_KB} KB"
        print(f"  Tổng bộ {w}w: {kb(totals[w]):>9}  (trung bình {kb(totals[w] / len(strip))}/ảnh){flag}")
        if flag:
            warns.append(f"Dải phim {w}w tổng {kb(totals[w])} > {STRIP_TOTAL_KB} KB. Thử --gray hoặc bớt ảnh.")
    if over:
        warns.append(f"{len(over)} ảnh khung > {STRIP_FRAME_KB} KB dù đã hạ quality: " + ", ".join(over[:5]))

    # --- Ảnh deco (có màu) ----------------------------------------------------
    deco = []
    deco_files = []
    if SRC_DECO.is_dir():
        deco_files = sorted((p for p in SRC_DECO.iterdir() if p.suffix.lower() in EXTS), key=num)
    if not deco_files:
        warns.append("images/deco/ chưa có ảnh: khối Bức thư sẽ không có cụm ảnh")
    print(f"\nẢnh deco ({len(deco_files)} ảnh, giữ màu):")
    for i, p in enumerate(deco_files, 1):
        base = ImageOps.exif_transpose(Image.open(p)).convert("RGB")   # không grayscale, cả khi --gray
        did = f"deco-{i}"
        small = resize_w(base, DECO_SMALL)
        s_data, sq = encode(small, DECO_SMALL_KB, q_start=80, q_min=50)
        write(f"{did}-{DECO_SMALL}.webp", s_data)
        k = min(1.0, DECO_LARGE / max(base.size))
        large = base if k >= 1 else base.resize((round(base.width * k), round(base.height * k)), Image.LANCZOS)
        l_data, lq = encode(large, DECO_LARGE_KB, q_start=82, q_min=55)
        write(f"{did}-{DECO_LARGE}.webp", l_data)
        o = old.get(("deco", p.name), {})
        deco.append({"id": did, "src": p.name, "w": small.width, "h": small.height,
                     "lw": large.width, "lh": large.height, "alt": o.get("alt") or "Bền trong ngày nhận bằng"})
        flag = ""
        if len(s_data) > DECO_SMALL_KB * 1024:
            flag = " <-- VƯỢT"; warns.append(f"{did}-{DECO_SMALL}.webp vượt {DECO_SMALL_KB} KB")
        if len(l_data) > DECO_LARGE_KB * 1024:
            flag = " <-- VƯỢT"; warns.append(f"{did}-{DECO_LARGE}.webp vượt {DECO_LARGE_KB} KB")
        print(f"  {did}  {small.width}x{small.height} {kb(len(s_data)):>9} q{sq} · {large.width}x{large.height} {kb(len(l_data)):>9} q{lq}  ({p.name}){flag}")

    # --- Nền khảm khối Bức thư --------------------------------------------------
    print(f"\nNền khảm (ô {MOSAIC_CELL['landscape']}/{MOSAIC_CELL['portrait']}px, khe {MOSAIC_GAP}px, ảnh group lặp + xáo seed {MOSAIC_SEED}):")
    mosaic = {}
    for orient, (cols, rows) in MOSAIC_SPECS.items():
        im = build_mosaic(group, lambda n: focus("strip", n), cols, rows, MOSAIC_CELL[orient])
        data, q = encode(im, MOSAIC_KB, q_start=70, q_min=12)
        name = f"mosaic-{orient}.webp"
        write(name, data)
        mosaic[orient] = {"file": name, "w": im.width, "h": im.height, "cols": cols, "rows": rows}
        flag = "" if len(data) <= MOSAIC_KB * 1024 else f"  <-- VƯỢT {MOSAIC_KB} KB"
        print(f"  {name:24} {im.width}x{im.height} {kb(len(data)):>9} q{q}{flag}")
        if flag:
            warns.append(f"{name} vượt {MOSAIC_KB} KB")

    # --- Nhạc: chỉ assets/audio/bgm.m4a (do scripts/make_audio.py tạo) -------------
    bgm = AUDIO / "bgm.m4a"
    audio = bgm.relative_to(ROOT).as_posix() if bgm.is_file() else None
    if audio:
        s = bgm.stat().st_size
        print(f"\nNhạc: {audio} ({kb(s)})")
        if s > AUDIO_KB * 1024:
            warns.append(f"bgm.m4a {kb(s)} > {AUDIO_KB // 1024} MB, chạy lại scripts/make_audio.py")
    else:
        print("\nNhạc: chưa có assets/audio/bgm.m4a (chạy scripts/make_audio.py) -> nút nhạc sẽ ẩn")

    manifest = {
        "hero": {"src": hp.name, "focus": fy, "focusX": fx, "w": im.width, "h": im.height},
        "round5": {"slides": r5_out},
        "grid": grid,
        "strip": strip,
        "deco": deco,
        "mosaic": mosaic,
        "audio": audio,
    }
    pj.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    first = hero_sizes[f"hero-p-{min(HERO_P[-1], pw)}.webp"][0] + FONTS_KB * 1024
    print(f"\nƯớc tính ảnh + font tải lần đầu (DPR 3): {kb(first)} / ngân sách {INITIAL_KB} KB (chưa gồm HTML/CSS/JS ~25 KB)")
    if first > INITIAL_KB * 1024:
        warns.append("Tải lần đầu vượt ngân sách")
    print(f"Tổng dung lượng assets/photos + og.jpg: {total / 1024 / 1024:.2f} MB ({kb(total)})")

    print("\nĐã ghi assets/photos/photos.json")
    if warns:
        print("\nCẢNH BÁO:")
        for w in warns:
            print("  - " + w)
    else:
        print("Không có cảnh báo.")


if __name__ == "__main__":
    main()
