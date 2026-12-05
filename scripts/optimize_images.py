#!/usr/bin/env python3
"""images/indi + images/group + images/deco  ->  assets/photos/*.webp + assets/photos/photos.json + assets/og.jpg

Chạy lại mỗi khi thay/thêm ảnh:   python3 scripts/optimize_images.py
Tùy chọn:  --gray   nung đen trắng vào file (nhẹ hơn ~20-30%, dùng khi vượt ngân sách)

Nguồn (ảnh gốc, nằm trong .gitignore):
  images/indi/indi_N.ext    ảnh chân dung
  images/group/group_N.ext  ảnh nhóm cho dải phim (khung 3:2), theo thứ tự số; cũng là nguồn ghép nền khảm (mosaic)
  images/deco/deco_N.ext    ảnh trang trí có màu (khối Bức thư): xuất bản nhỏ 600w + bản lớn (cạnh dài 1600px), GIỮ MÀU
Chỗ dùng ảnh indi sửa ở HERO / GRID (khung vòm: photos.json, mục "arch") bên dưới (và ghi lại trong docs/photos.md).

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
OUT = ROOT / "assets/photos"
AUDIO = ROOT / "assets/audio"
OG = ROOT / "assets/og.jpg"

# Chỗ dùng ảnh indi (tên không có đuôi)
HERO = "indi_1"                    # hero + og.jpg
# Khung vòm ở Hẹn gặp: trình chiếu 5 ảnh (có màu). Danh sách nằm trong photos.json, mục "arch" -> "slides"; sửa ở đó rồi chạy lại.
# Mỗi ảnh: src (tên file trong images/indi hoặc images/deco), face [x%, y%] = tâm khuôn mặt trong ảnh gốc,
# zoom (>= 1, càng lớn càng gần mặt), tuỳ chọn gamma (< 1 làm sáng thêm), alt. Ảnh tối tự được nâng sáng (xem lift()).
ARCH_SLIDES = [
    {"src": "indi_3.jpg", "face": [34, 37], "zoom": 1.25},
    {"src": "indi_4.jpg", "face": [44, 31], "zoom": 1.25},
    {"src": "indi_10.jpg", "face": [43, 35], "zoom": 1.8},
    {"src": "indi_9.jpg", "face": [50, 25], "zoom": 1.5},
    {"src": "indi_7.jpg", "face": [60, 40], "zoom": 1.5},
]
ARCH_FACE_UP = 0.40               # khuôn mặt nằm ở 40% chiều cao khung vòm (chừa chỗ cho tóc/mũ, vai phía dưới)
ARCH_MIN_MEAN = 112               # ảnh sáng trung bình thấp hơn mức này thì nâng gamma cho đủ sáng
GRID = ["indi_2", "indi_4", "indi_5", "indi_6", "indi_7", "indi_8", "indi_9", "indi_13"]  # nền lưới Lời cảm ơn

EXTS = {".jpg", ".jpeg", ".png", ".webp", ".tif", ".tiff"}
STRIP_WIDTHS = (360, 480)         # khung 180x120 (mobile) / 240x160 (>=768px), 3:2
HERO_P = (720, 1080)              # dọc 9:16 cho điện thoại (không phóng to quá ảnh gốc)
HERO_L = (960, 1600)              # ngang, giữ tỉ lệ ảnh gốc
ARCH_W = (380, 760)               # khung vòm 8:9
GRID_W = 320                      # ô vuông
# Ngân sách (KB)
STRIP_FRAME_KB = 20
STRIP_TOTAL_KB = 900              # mỗi bộ biến thể (360w hoặc 480w), 43 ảnh; chỉ tải khi dải phim sắp vào màn hình
HERO_KB = 150
ARCH_KB = 60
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


def load(p):
    im = Image.open(p)
    im = ImageOps.exif_transpose(im).convert("RGB")
    if GRAY:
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


def face_crop(im, aspect, fx, fy, zoom, up):
    """Cắt cửa sổ tỉ lệ aspect quanh khuôn mặt (fx, fy là % trong ảnh gốc). zoom = 1: cửa sổ lớn nhất; lớn hơn: gần mặt hơn.
    Mặt nằm ở `up` (0..1) chiều cao cửa sổ, cửa sổ luôn nằm trong ảnh."""
    W, H = im.size
    if W / H > aspect:
        bw, bh = H * aspect, H
    else:
        bw, bh = W, W / aspect
    ww, wh = bw / zoom, bh / zoom
    x0 = min(max(0, W * fx / 100 - ww / 2), W - ww)
    y0 = min(max(0, H * fy / 100 - wh * up), H - wh)
    return im.crop((round(x0), round(y0), round(x0 + ww), round(y0 + wh)))


def lift(im, gamma=None):
    """Nâng sáng ảnh tối bằng gamma (< 1). gamma=None: tự tính để độ sáng trung bình >= ARCH_MIN_MEAN. Trả (ảnh, gamma dùng)."""
    import math
    if gamma is None:
        m = sum(i * n for i, n in enumerate(im.convert("L").histogram())) / (im.width * im.height)
        gamma = 1.0 if m >= ARCH_MIN_MEAN else max(0.55, math.log(ARCH_MIN_MEAN / 255) / math.log(max(m, 1) / 255))
    if abs(gamma - 1.0) < 0.01:
        return im, 1.0
    lut = [round(255 * (i / 255) ** gamma) for i in range(256)]
    return im.point(lut * 3), gamma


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
            for role in ("hero", "arch"):
                e = d.get(role) or {}
                if e.get("src"):
                    old[(role, e["src"])] = e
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

    print(f"Ảnh nguồn: {len(group)} ảnh group · hero {HERO} · vòm {len(ARCH_SLIDES)} ảnh · lưới {len(GRID)} ảnh" + (" · NUNG ĐEN TRẮNG" if GRAY else ""))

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

    # --- Khung vòm: trình chiếu ----------------------------------------------
    slides_in = ARCH_SLIDES
    try:
        cur = json.loads(pj.read_text(encoding="utf-8")).get("arch", {}).get("slides")
        if isinstance(cur, list) and cur:
            slides_in = cur
    except (OSError, ValueError, AttributeError):
        pass
    arch_out = []
    print(f"\nKhung vòm ({len(slides_in)} ảnh):")
    for i, sl in enumerate(slides_in, 1):
        name = sl["src"]
        ap = SRC_INDI / name if (SRC_INDI / name).is_file() else SRC_DECO / name
        if not ap.is_file():
            sys.exit(f"Khung vòm: không thấy {name} trong images/indi hoặc images/deco")
        fxy = sl.get("face", [50, 35])
        zoom = max(1.0, float(sl.get("zoom", 1.0)))
        base = face_crop(load(ap), 8 / 9, float(fxy[0]), float(fxy[1]), zoom, ARCH_FACE_UP)
        base, g = lift(base, sl.get("gamma"))
        aid = f"arch-{i}"
        for w in ARCH_W:
            data, q = encode(resize_w(base, w), ARCH_KB, q_start=78, q_min=45)
            write(f"{aid}-{w}.webp", data)
            print(f"  {aid}-{w}.webp          {kb(len(data)):>9}  q{q}  ({name}, zoom {zoom}, gamma {g:.2f})")
        arch_out.append({"id": aid, "src": name, "face": [fxy[0], fxy[1]], "zoom": zoom,
                         **({"gamma": sl["gamma"]} if sl.get("gamma") else {}),
                         "alt": sl.get("alt", "Bền, ảnh chân dung")})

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
        "arch": {"slides": arch_out},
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
