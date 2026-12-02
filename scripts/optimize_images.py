#!/usr/bin/env python3
"""assets/photos-src/* -> assets/photos/*.webp + assets/photos/photos.json + assets/og.jpg

Chạy lại mỗi khi thay/thêm ảnh:   python3 scripts/optimize_images.py
Tùy chọn:  --gray   nung đen trắng vào file (nhẹ hơn ~20-30%, dùng khi vượt ngân sách)

- Hero: file tên bắt đầu bằng "hero" (không phân biệt hoa thường), không có thì ảnh đầu tiên theo tên.
- Dải phim: các ảnh còn lại (nếu chỉ có 1 ảnh thì dùng chính ảnh hero). Tối đa 28 ảnh (14 mỗi hàng).
- photos.json giữ lại "focus" (vị trí dọc, %, mặc định 30) và "focusX" (ngang, %, mặc định 50)
  mà bạn đã sửa tay cho từng ảnh (theo tên file gốc). Sửa xong chạy lại lệnh này để cắt lại ảnh.
- Nhạc: file đầu tiên trong assets/audio/ (.m4a/.mp3/.ogg/.opus) được ghi vào photos.json.
"""
import io
import json
import sys
from pathlib import Path

from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "assets/photos-src"
OUT = ROOT / "assets/photos"
AUDIO = ROOT / "assets/audio"
OG = ROOT / "assets/og.jpg"

EXTS = {".jpg", ".jpeg", ".png", ".webp", ".tif", ".tiff"}
AUDIO_EXTS = {".m4a", ".mp3", ".ogg", ".opus"}
MAX_STRIP = 28                    # 14 ảnh mỗi hàng
STRIP_WIDTHS = (360, 480)         # khung 180x120 (mobile) / 240x160 (>=768px), 3:2
HERO_P = (720, 1080)              # dọc 9:16 cho điện thoại
HERO_L = (960, 1600)              # ngang, giữ tỉ lệ ảnh gốc
# Ngân sách (KB)
STRIP_FRAME_KB = 20
STRIP_TOTAL_KB = 450              # mỗi bộ biến thể (360w hoặc 480w)
HERO_KB = 150
FONTS_KB = 80                     # 4 file woff2 trong assets/fonts
INITIAL_KB = 600
AUDIO_KB = 1536
DEFAULT_FOCUS, DEFAULT_FOCUS_X = 30, 50

GRAY = "--gray" in sys.argv


def load(p):
    im = Image.open(p)
    im = ImageOps.exif_transpose(im).convert("RGB")
    if GRAY:
        im = ImageOps.grayscale(im).convert("RGB")
    return im


def crop_to(im, aspect, fx, fy):
    """Cắt về tỉ lệ aspect (w/h), giữ điểm (fx%, fy%) càng gần tâm càng tốt."""
    w, h = im.size
    if w / h > aspect:            # quá rộng -> cắt ngang
        nw = round(h * aspect)
        x = round((w - nw) * fx / 100)
        return im.crop((x, 0, x + nw, h))
    nh = round(w / aspect)        # quá cao -> cắt dọc
    y = round((h - nh) * fy / 100)
    return im.crop((0, y, w, y + nh))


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


def main():
    warns = []
    if not SRC.is_dir():
        sys.exit(f"Không thấy thư mục {SRC}")
    files = sorted(p for p in SRC.iterdir() if p.suffix.lower() in EXTS)
    skipped = sorted(p.name for p in SRC.iterdir() if p.is_file() and p.suffix.lower() not in EXTS and not p.name.startswith("."))
    for n in skipped:
        warns.append(f"Bỏ qua {n} (định dạng không hỗ trợ; HEIC hãy đổi sang JPG trước)")
    if not files:
        sys.exit("assets/photos-src/ chưa có ảnh nào.")

    # Giữ focus đã chỉnh tay từ lần chạy trước
    # Hero và dải phim giữ focus riêng (cùng một ảnh có thể cần cắt khác nhau)
    old = {"hero": {}, "strip": {}}
    pj = OUT / "photos.json"
    if pj.exists():
        try:
            d = json.loads(pj.read_text(encoding="utf-8"))
            for role, entries in (("hero", [d.get("hero") or {}]), ("strip", d.get("strip") or [])):
                for e in entries:
                    if e.get("src"):
                        old[role][e["src"]] = {k: e[k] for k in ("focus", "focusX") if k in e}
        except (ValueError, AttributeError, TypeError):
            warns.append("photos.json cũ hỏng, dùng focus mặc định")

    def focus(name, role="strip"):
        o = old[role].get(name, {})
        fy = o.get("focus", DEFAULT_FOCUS)
        fx = o.get("focusX", DEFAULT_FOCUS_X)
        return max(0, min(100, int(fy))), max(0, min(100, int(fx)))

    heroes = [p for p in files if p.name.lower().startswith("hero")]
    hero = heroes[0] if heroes else files[0]
    strip_src = [p for p in files if p != hero] or [hero]
    if len(strip_src) > MAX_STRIP:
        step = len(strip_src) / MAX_STRIP
        strip_src = [strip_src[int(i * step)] for i in range(MAX_STRIP)]
        warns.append(f"Có {len(files) - 1} ảnh cho dải phim, chỉ lấy {MAX_STRIP} ảnh rải đều")

    OUT.mkdir(parents=True, exist_ok=True)
    for f in OUT.glob("*.webp"):
        f.unlink()

    print(f"Ảnh nguồn: {len(files)} · hero: {hero.name} · dải phim: {len(strip_src)} ảnh" + (" · NUNG ĐEN TRẮNG" if GRAY else ""))

    # --- Hero ---------------------------------------------------------------
    fy, fx = focus(hero.name, "hero")
    im = load(hero)
    hero_sizes = {}
    portrait = crop_to(im, 9 / 16, fx, fy)
    for w in HERO_P:
        data, q = encode(resize_w(portrait, w), HERO_KB, q_start=78, q_min=40)
        name = f"hero-p-{w}.webp"
        (OUT / name).write_bytes(data)
        hero_sizes[name] = (len(data), q)
    for w in HERO_L:
        data, q = encode(resize_w(im, w), HERO_KB, q_start=78, q_min=40)
        name = f"hero-l-{w}.webp"
        (OUT / name).write_bytes(data)
        hero_sizes[name] = (len(data), q)
    print("\nHero:")
    for n, (s, q) in hero_sizes.items():
        flag = "" if s <= HERO_KB * 1024 else f"  <-- VƯỢT {HERO_KB} KB"
        print(f"  {n:22} {kb(s):>9}  q{q}{flag}")
        if flag:
            warns.append(f"{n} vượt {HERO_KB} KB")

    # og.jpg 1200x630, đen trắng nung sẵn (preview Zalo/Facebook không có CSS filter)
    og = crop_to(im, 1200 / 630, fx, fy).resize((1200, 630), Image.LANCZOS)
    og = ImageOps.autocontrast(ImageOps.grayscale(og), cutoff=0.5)
    og.convert("RGB").save(OG, "JPEG", quality=82, optimize=True, progressive=True)
    print(f"  og.jpg                 {kb(OG.stat().st_size):>9}  1200x630")

    # --- Dải phim -----------------------------------------------------------
    strip = []
    totals = {w: 0 for w in STRIP_WIDTHS}
    over = []
    for i, p in enumerate(strip_src, 1):
        fy, fx = focus(p.name)
        base = crop_to(load(p), 3 / 2, fx, fy)
        sid = f"strip-{i:02d}"
        for w in STRIP_WIDTHS:
            data, q = encode(resize_w(base, w), STRIP_FRAME_KB, q_start=76, q_min=40)
            (OUT / f"{sid}-{w}.webp").write_bytes(data)
            totals[w] += len(data)
            if len(data) > STRIP_FRAME_KB * 1024:
                over.append(f"{sid}-{w}.webp ({kb(len(data))})")
        strip.append({"id": sid, "src": p.name, "focus": fy, "focusX": fx})
    print(f"\nDải phim ({len(strip)} ảnh, khung 3:2):")
    for w in STRIP_WIDTHS:
        flag = "" if totals[w] <= STRIP_TOTAL_KB * 1024 else f"  <-- VƯỢT ngân sách {STRIP_TOTAL_KB} KB"
        print(f"  Tổng bộ {w}w: {kb(totals[w]):>9}  (trung bình {kb(totals[w] / len(strip))}/ảnh){flag}")
        if flag:
            warns.append(f"Dải phim {w}w tổng {kb(totals[w])} > {STRIP_TOTAL_KB} KB. Thử --gray hoặc bớt ảnh.")
    if over:
        warns.append(f"{len(over)} ảnh khung > {STRIP_FRAME_KB} KB dù đã hạ quality: " + ", ".join(over[:5]))

    # --- Nhạc ---------------------------------------------------------------
    audio = None
    if AUDIO.is_dir():
        tracks = sorted(p for p in AUDIO.iterdir() if p.suffix.lower() in AUDIO_EXTS)
        if tracks:
            audio = tracks[0].relative_to(ROOT).as_posix()
            s = tracks[0].stat().st_size
            print(f"\nNhạc: {audio} ({kb(s)})")
            if s > AUDIO_KB * 1024:
                warns.append(f"File nhạc {kb(s)} > {AUDIO_KB // 1024} MB, nên nén lại (vd. AAC 96 kbps, ~1 phút)")
    if not audio:
        print("\nNhạc: chưa có file trong assets/audio/ -> nút nhạc sẽ ẩn")

    hw, hh = im.size
    pf = focus(hero.name, "hero")
    manifest = {
        "hero": {"src": hero.name, "focus": pf[0], "focusX": pf[1], "w": hw, "h": hh},
        "strip": strip,
        "audio": audio,
    }
    pj.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    # --- Ước tính tải lần đầu (điện thoại DPR 3 lấy hero-p-1080) -----------
    first = hero_sizes["hero-p-1080.webp"][0] + FONTS_KB * 1024
    print(f"\nƯớc tính ảnh + font tải lần đầu (DPR 3): {kb(first)} / ngân sách {INITIAL_KB} KB (chưa gồm HTML/CSS/JS ~25 KB)")
    if first > INITIAL_KB * 1024:
        warns.append("Tải lần đầu vượt ngân sách")

    print("\nĐã ghi assets/photos/photos.json")
    if warns:
        print("\nCẢNH BÁO:")
        for w in warns:
            print("  - " + w)
    else:
        print("Không có cảnh báo.")


if __name__ == "__main__":
    main()
