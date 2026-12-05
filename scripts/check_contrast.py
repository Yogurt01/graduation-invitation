#!/usr/bin/env python3
"""Đo tương phản chữ trên ảnh nền (hero) sau CSS filter + lớp phủ gradient.

Mô phỏng đúng thứ tự trình duyệt làm:
  1. CSS filter trên <img>: grayscale(1) -> contrast(c) -> brightness(b)  (tính trên giá trị sRGB)
  2. Lớp phủ màu overlay với độ mờ alpha tại vùng có chữ (alpha-blend trong sRGB)
  3. Lấy điểm sáng nhất "thực tế" = percentile 95 độ chói của vùng đó
  4. Tỉ lệ tương phản WCAG giữa màu chữ và điểm đó

Ngoài ảnh thật, script luôn chạy thêm "ảnh trắng tuyệt đối" (worst case),
để chứng minh lớp phủ đủ dày cho BẤT KỲ ảnh nào thả vào sau này.

Dùng:  python3 scripts/check_contrast.py [ảnh ...]
       (mặc định: images/indi/indi_1.*, ảnh hero)
"""
import sys
from pathlib import Path

from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parent.parent

# --- Phải khớp với css (xem docs/design.md) ---------------------------------
FILTER = {"contrast": 1.08, "brightness": 0.88}
OVERLAY_RGB = (14, 15, 13)  # lớp phủ hero: gần đen trung tính, tối hơn nền để giữ tương phản chữ trên ảnh
# Mỗi vùng chữ: (tên, vùng theo tỉ lệ khung hero [y0, y1], alpha lớp phủ NHỎ NHẤT trong vùng, màu chữ, cỡ lớn?)
ZONES = [
    # Gradient lớp phủ hero (css/site.css .hero__shade): 0% .60 · 12% .60 · 32% .15 · 45% .15 · 45% .15 · 51% .40 · 57% .84 · 80% .84 · 92% .88 · 100% .90
    ("Nhãn trên cùng (16px caps)", (0.00, 0.12), 0.60, "#EFE8D8", False),
    ("Tên dịp (16px caps)", (0.55, 0.65), 0.69, "#EFE8D8", False),
    ("Tên người mời (48-92px, đỏ sáng)", (0.58, 0.80), 0.84, "#E2665F", True),
    ("Dòng phụ (16px)", (0.80, 0.92), 0.84, "#D8D3C2", False),
    ("Gợi ý cuộn (16px)", (0.92, 1.00), 0.88, "#BDBBA9", False),
]
P = 95
# Cặp màu chữ/nền cố định của bảng màu: (tên, chữ, nền, cỡ lớn?)
PALETTE = [
    ("Chữ chính trên nền (bảng C)", "#1D1F1B", "#E3E6DC", False),
    ("Chữ chính trên nền phụ", "#1D1F1B", "#EEF0E8", False),
    ("Chữ phụ trên nền", "#4B4E45", "#E3E6DC", False),
    ("Chữ phụ trên nền phụ", "#4B4E45", "#EEF0E8", False),
    ("Đồng (tiêu đề, link, nút, icon) trên nền", "#7D6232", "#E3E6DC", False),
    ("Đồng trên nền phụ", "#7D6232", "#EEF0E8", False),
    ("Chữ nền trên nút đồng", "#E3E6DC", "#7D6232", False),
    ("Tên riêng đỏ trên nền", "#A3242B", "#E3E6DC", False),
    ("Tên riêng đỏ trên nền phụ", "#A3242B", "#EEF0E8", False),
    ("Tên riêng đỏ trên tờ giấy", "#A3242B", "#F6F4EA", False),
    ("Chữ trên tờ giấy", "#1D1F1B", "#F6F4EA", False),
    ("Đường kẻ đồng trên nền — đồ họa 3:1", "#7D6232", "#E3E6DC", True),
    ("Chữ ngà trên nền tối (hero, dải phim, khung cuối)", "#EFE8D8", "#1D1F1B", False),
    ("Chữ phụ trên nền tối", "#BDBBA9", "#1D1F1B", False),
    ("Đồng sáng trên nền tối", "#C2A06A", "#1D1F1B", False),
    ("Tên riêng đỏ sáng trên nền tối (chữ lớn >= 40px)", "#E2665F", "#1D1F1B", True),
    ("Lỗ phim (giấy) trên đế phim — đồ họa 3:1", "#E8E1D3", "#141512", True),
    ("Màn mở đầu: ngà trên đen", "#EFE8D8", "#0C0B0A", False),
    ("Màn mở đầu: tên đỏ trên đen", "#E2665F", "#0C0B0A", False),
    ("Màn mở đầu: dòng chào ngà trên đáy trời đêm #070B14", "#EFE8D8", "#070B14", False),
    ("Màn mở đầu: dòng chào ngà trên sao đã giảm còn 12% (worst case)", "#EFE8D8", "#23262C", False),
    ("Màn mở đầu: tên đỏ sáng trên sao đã giảm còn 12% (chữ lớn)", "#E2665F", "#23262C", True),
    ("Hẹn gặp: chữ ngà trên trời đêm", "#EFE8D8", "#070B14", False),
    ("Kính (ảnh tối nhất (đen)): chữ chính", "#1D1F1B", "#ACA79C", False),
    ("Kính (ảnh tối nhất (đen)): chữ phụ #2F322B", "#2F322B", "#ACA79C", False),
    ("Kính (ảnh tối nhất (đen)): đồng đậm #5E4724 (icon, đồ họa 3:1)", "#5E4724", "#ACA79C", True),
    ("Kính (ảnh tối nhất (đen)): nút đồng, chữ nền #E3E6DC", "#E3E6DC", "#7D6232", False),
    ("Kính (ảnh sáng nhất (trắng)): chữ chính", "#1D1F1B", "#F4EEE3", False),
    ("Kính (ảnh sáng nhất (trắng)): chữ phụ #2F322B", "#2F322B", "#F4EEE3", False),
    ("Kính (ảnh sáng nhất (trắng)): đồng đậm #5E4724 (icon, đồ họa 3:1)", "#5E4724", "#F4EEE3", True),
    ("Kính (ảnh sáng nhất (trắng)): nút đồng, chữ nền #E3E6DC", "#E3E6DC", "#7D6232", False),
    ("Ô đếm ngược kính: ngà trên kính 8% trên trời đêm", "#EFE8D8", "#1B1F27", False),
    ("Ô đếm ngược kính: ngà trên kính 8% khi sau blur có 5% sao ngà (rất dư: sao phủ < 0.2% diện tích)", "#EFE8D8", "#262930", False),
    ("Ô đếm ngược kính: chữ phụ #BDBBA9 trên kính 8% trên trời đêm", "#BDBBA9", "#1B1F27", False),
    ("Nút nhạc kính: biểu tượng ngà trên nền sáng của trang (#E3E6DC) — đồ họa 3:1", "#EFE8D8", "#767773", True),
    ("Nút nhạc kính: biểu tượng ngà trên nền trắng tuyệt đối (worst case) — đồ họa 3:1", "#EFE8D8", "#838383", True),
    ("Nút Bỏ qua kính: chữ ngà trên kính 10% trên trời đêm", "#EFE8D8", "#20232C", False),
    ("Con dấu: chữ nhạt trên đỏ sáp", "#F3D9D3", "#A3242B", True),
]
# ---------------------------------------------------------------------------


def hex_rgb(h):
    h = h.lstrip("#")
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))


def lin(c):
    c = c / 255
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def lum(rgb):
    r, g, b = (lin(v) for v in rgb)
    return 0.2126 * r + 0.7152 * g + 0.0722 * b


def ratio(a, b):
    la, lb = sorted((lum(a), lum(b)))
    return (lb + 0.05) / (la + 0.05)


def blend(fg, a, bg):
    return tuple(round(f * a + b * (1 - a)) for f, b in zip(fg, bg))


def hx(rgb):
    return "#%02X%02X%02X" % rgb


# Section Nhắn nhủ: thẻ kính tối rgba(255,255,255,.06) trên đáy trời đêm (#070B14, chỗ sáng nhất của gradient nền).
# Sao sau kính bị blur 16px nên chỉ còn nâng nền một chút: đo thêm trường hợp rất dư (+8% sao ngà phủ đều sau kính).
_SKY = hex_rgb("#070B14")
_GLASS = blend((255, 255, 255), 0.06, _SKY)
_GLASS_STAR = blend(hex_rgb("#EFE8D8"), 0.08, _GLASS)
_FALLBACK = blend((20, 24, 32), 0.85, _SKY)  # khi trình duyệt không có backdrop-filter
NOTES = []
for _tag, _bg in (("kính", _GLASS), ("kính + sao dư 8%", _GLASS_STAR), ("nền dự phòng không backdrop-filter", _FALLBACK)):
    NOTES += [
        (f"Nhắn nhủ ({_tag}): chữ chính ngà #EFE8D8", "#EFE8D8", hx(_bg), False),
        (f"Nhắn nhủ ({_tag}): chữ phụ #B8B2A6", "#B8B2A6", hx(_bg), False),
        (f"Nhắn nhủ ({_tag}): icon, đường kẻ #C2A06A — đồ họa 3:1", "#C2A06A", hx(_bg), True),
        (f"Nhắn nhủ ({_tag}): tên {{you}} #E2665F (tiêu đề >= 38px)", "#E2665F", hx(_bg), True),
    ]
NOTES += [
    ("Nhắn nhủ: chữ nút chính #1D1F1B trên nền nút ngà #EFE8D8", "#1D1F1B", "#EFE8D8", False),
    ("Chân trang: chữ ngà trên #1D1F1B", "#EFE8D8", "#1D1F1B", False),
    ("Chân trang: chữ phụ #BDBBA9 trên #1D1F1B", "#BDBBA9", "#1D1F1B", False),
]


def css_filter(gray):
    """gray: giá trị 0..255 sau grayscale(1). Áp contrast rồi brightness như CSS."""
    v = gray / 255
    v = (v - 0.5) * FILTER["contrast"] + 0.5
    v = min(max(v, 0), 1) * FILTER["brightness"]
    return min(max(v, 0), 1) * 255


def grayscale_css(im):
    # CSS grayscale(1): 0.2126R + 0.7152G + 0.0722B trên giá trị sRGB
    r, g, b = im.split()
    return Image.merge("RGB", (r, g, b)).convert(
        "L", (0.2126, 0.7152, 0.0722, 0)
    )


def percentile(hist, p):
    total = sum(hist)
    target = total * p / 100
    acc = 0
    for i, n in enumerate(hist):
        acc += n
        if acc >= target:
            return i
    return 255


def measure(name, gray_img):
    w, h = gray_img.size
    rows = []
    for zname, (y0, y1), alpha, text, large in ZONES:
        crop = gray_img.crop((0, int(h * y0), w, max(int(h * y1), int(h * y0) + 1)))
        g95 = percentile(crop.histogram(), P)
        v = css_filter(g95)
        bg = tuple(round(o * alpha + v * (1 - alpha)) for o in OVERLAY_RGB)
        r = ratio(hex_rgb(text), bg)
        need = 3.0 if large else 4.5
        rows.append((zname, g95, alpha, bg, text, r, need, r >= need))
    print(f"\n## {name}")
    print(f"| Vùng | P{P} gốc | alpha phủ | nền sau phủ | chữ | tương phản | yêu cầu | |")
    print("|---|---|---|---|---|---|---|---|")
    ok = True
    for zname, g95, alpha, bg, text, r, need, passed in rows:
        ok &= passed
        print(f"| {zname} | {g95} | {alpha:.2f} | #{bg[0]:02X}{bg[1]:02X}{bg[2]:02X} | {text} | "
              f"**{r:.2f}:1** | {need}:1 | {'đạt' if passed else 'KHÔNG ĐẠT'} |")
    return ok


def hero_crop(im, aspect=390 / 844, pos_x=0.4):
    """Mô phỏng object-fit: cover trên màn hình dọc điện thoại."""
    w, h = im.size
    if w / h > aspect:
        nw = int(h * aspect)
        x = int((w - nw) * pos_x)
        return im.crop((x, 0, x + nw, h))
    nh = int(w / aspect)
    return im.crop((0, (h - nh) // 2, w, (h - nh) // 2 + nh))


def main():
    # Chữ trên ảnh hero (bố cục 05/12 hai cột, ảnh lật trên desktop) được đo bằng pixel thật sau khi dựng trang,
    # xem docs/design.md mục 14. Đường dẫn ảnh truyền vào dòng lệnh vẫn đo theo kiểu cũ (vùng cắt dọc 390x844, bố cục cũ).
    paths = [Path(p) for p in sys.argv[1:]]
    all_ok = True
    print("## Bảng màu (nền phẳng)")
    print("| Cặp | chữ | nền | tương phản | yêu cầu | |")
    print("|---|---|---|---|---|---|")
    for n, t, b, large in PALETTE + NOTES:
        r = ratio(hex_rgb(t), hex_rgb(b)); need = 3.0 if large else 4.5
        all_ok &= r >= need
        print(f"| {n} | {t} | {b} | **{r:.2f}:1** | {need}:1 | {'đạt' if r >= need else 'KHÔNG ĐẠT'} |")
    for p in paths:
        im = ImageOps.exif_transpose(Image.open(p)).convert("RGB")
        im.thumbnail((1600, 1600))
        g = grayscale_css(im)
        all_ok &= measure(f"{p.name} — cả khung ảnh (màn hình ngang/tablet)", g)
        all_ok &= measure(f"{p.name} — cắt dọc 390x844 (object-fit: cover)", hero_crop(g))
    all_ok &= measure("Ảnh trắng tuyệt đối (worst case cho mọi ảnh)", Image.new("L", (100, 100), 255))
    print("\nKẾT QUẢ:", "tất cả đạt" if all_ok else "có vùng KHÔNG ĐẠT")
    sys.exit(0 if all_ok else 1)


if __name__ == "__main__":
    main()
