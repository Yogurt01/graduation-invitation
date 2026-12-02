# Design — Thư mời Lễ tốt nghiệp

Đầu vào: `docs/brief.md`. Hướng: cinematic / vintage, ảnh đen trắng bằng CSS filter, dải phim 2 hàng ngược chiều, mobile trước.
Ý tưởng: trang mở như **khung đầu của một cuộn phim** (hero tối, ảnh xám, hạt phim), rồi chuyển sang **tờ chương trình in trên giấy ngà** (lời mời, thông tin), giữa là **dải phim**, kết bằng **khung cuối** tối.

Tránh "mùi template": căn trái (không căn giữa mọi thứ), không emoji, không icon trang trí, không card đổ bóng bo tròn, không gradient màu. Biểu tượng duy nhất: mũi tên `↗` cho link mở app/tab mới.

## Điều chỉnh khi duyệt (03/12) — ưu tiên hơn phần dưới nếu khác
1. Bản đồ: không iframe. Địa chỉ đầy đủ dạng chữ + nút "Sao chép địa chỉ". Bản đồ bấm-mới-tải: P2.
2. Font: **4 file woff2** (latin + tiếng Việt gộp, subset bằng fonttools từ TTF đầy đủ): Cormorant 600, Cormorant 500 italic, Be Vietnam Pro 400, 500 — tổng 80 KB. Chỉ preload 2 file dùng ở hero (Cormorant 600, Be Vietnam Pro 500 — 40 KB). **Cormorant chỉ dùng từ 28px**, trên nền tối độ đậm ≥ 500. **Mọi chữ nhỏ dùng Be Vietnam Pro ≥ 16px** (lời nhắn riêng chuyển sang Be Vietnam Pro 17px, không nghiêng).
3. Dải phim: dừng animation khi ra khỏi viewport hoặc tab ẩn; `will-change` chỉ bật khi đang chạy. Tối đa 14 ảnh mỗi hàng, ảnh khung ≤ 20 KB. `photos.json` có `focus` (object-position dọc, mặc định 30%) và `focusX` (ngang, mặc định 50%). **Khung 180×120** (≥768px: 240×160), tốc độ tỉ lệ theo: **29 / 22 px/s** (≥768px: 38 / 29 px/s).
4. Nút vang trên nền tối: thêm viền 1px `#C96B78`.
5. `optimize_images.py` in tổng dung lượng dải phim và cảnh báo khi vượt ngân sách.

Sau vòng design-critic 1: Cormorant subset lại giữ `lnum`/`tnum`, `body { font-variant-numeric: lining-nums }` (số kiểu cũ làm "16:00" đọc thành "i6:oo"); nền `body` màu mực, khối giấy tự mang nền; thư ≥768px rộng 40ch; nhóm thầy cô dùng danh xưng `you` ("thầy"/"cô", mặc định "thầy cô").

Phát sinh khi dựng: biến thể khung 1-ảnh dùng `transform-origin` (ảnh 3:2 trong khung 3:2 không dư chỗ cho `object-position`); rail lỗ phim vẽ theo từng khung (10 lỗ/khung) để lặp liền mạch; vùng nhãn trên cùng của hero là 0–12% (chừa safe-area iPhone).

---

## 1. Bảng màu

| Token | Hex | Dùng cho |
|---|---|---|
| `--ink` | `#0C0B0A` | Nền hero, dải phim, khung cuối; màu lớp phủ |
| `--film` | `#1E1915` | Đế phim (rail + viền khung) |
| `--paper` | `#F2EDE3` | Nền giấy ngà; chữ trên nền tối; chữ trên nút vang |
| `--paper-2` | `#E8E1D3` | Khối thông tin (giấy sẫm hơn một bậc); lỗ phim |
| `--text` | `#1A1816` | Chữ chính trên giấy |
| `--muted` | `#5E574E` | Chữ phụ, nhãn trên giấy |
| `--wine` | `#7A1F2B` | **Màu nhấn**: giờ, tiêu đề khối, nút chính, đường kẻ nhấn |
| `--wine-light` | `#C96B78` | Vang khi cần đặt trên nền tối (đường kẻ, viền focus, chữ nhấn nhỏ) |
| `--sub-dark` | `#D9D3C7` | Dòng phụ trên hero |
| `--muted-dark` | `#B8B2A6` | Chữ phụ trên nền tối |
| `--rule` | `rgba(26,24,22,.18)` | Đường kẻ mảnh trên giấy |

**Quy tắc màu vang**: `#7A1F2B` không bao giờ là chữ trên nền tối (chỉ 1.85:1). Trên nền tối dùng nó làm **nền nút** (chữ ngà) hoặc dùng `--wine-light`.

### Tương phản đo thật (`python3 scripts/check_contrast.py`)
| Cặp | Tỉ lệ | Yêu cầu |
|---|---|---|
| Chữ chính / giấy | **15.17:1** | 4.5 |
| Chữ phụ / giấy | **6.10:1** | 4.5 |
| Vang / giấy | **8.74:1** | 4.5 |
| Chữ chính / giấy sẫm | **13.61:1** | 4.5 |
| Chữ phụ / giấy sẫm | **5.47:1** | 4.5 |
| Vang / giấy sẫm | **7.84:1** | 4.5 |
| Chữ ngà / nút vang | **8.74:1** | 4.5 |
| Chữ ngà / mực | **16.85:1** | 4.5 |
| Chữ phụ / mực | **9.32:1** | 4.5 |
| Vang sáng / mực | **5.49:1** | 4.5 |
| Lỗ phim / đế phim (đồ họa) | **13.39:1** | 3 |

---

## 2. Font (self-host, đã nằm trong `assets/fonts/`)

| Vai trò | Font | File (latin + vietnamese) |
|---|---|---|
| Tên, tiêu đề, giờ | Cormorant Garamond 600 | 23.4 KB + 6.8 KB |
| Lời chào, lời nhắn, ký tên | Cormorant Garamond 500 italic | 23.9 KB + 6.9 KB |
| Thân thư, chú thích | Be Vietnam Pro 400 | 21.2 KB + 11.5 KB |
| Nhãn, nút (chữ hoa) | Be Vietnam Pro 500 | 21.9 KB + 12.2 KB |

Tổng **128 KB** (8 file woff2, từ gói `@fontsource/*`, giấy phép OFL kèm theo). Mỗi `@font-face` khai báo `unicode-range` đúng subset và `font-display: swap`.
**Preload**: `cormorant-garamond-latin-600-normal.woff2` và `cormorant-garamond-vietnamese-600-normal.woff2` (tên trên hero, nhìn thấy đầu tiên). Font stack dự phòng: `Georgia, "Times New Roman", serif` / `system-ui, sans-serif`.

### Thang chữ (mobile → ≥768px)
| Vai trò | Cỡ | line-height | Ghi chú |
|---|---|---|---|
| Tên trên hero | `clamp(44px, 12.5vw, 64px)` | **1.2** | letter-spacing -0.005em |
| Tiêu đề khối / giờ | 28 → 32px | **1.22** | |
| Lời chào | 26 → 30px italic | **1.3** | |
| Lời nhắn riêng | 19 → 20px italic | 1.45 | màu `--muted` |
| Thân thư | 17px | 1.65 | max-width 34ch |
| Nhãn / nút (CHỮ HOA) | 13–15px, tracking .12em | **1.75** | |
| Chú thích nhỏ | 13–14px | 1.7 | |

### Kiểm chứng dấu tiếng Việt — `docs/font-specimen.png`
Chuỗi thử "Thầy Lê Thanh Tùng · Nguyễn Hữu Bến · ẳ ẵ ỡ ợ ữ ự ỹ" (thường + HOA) ở mọi cỡ trên, trong ô `overflow:hidden`.
- **Lần 1 phát hiện lỗi thật**: nhãn chữ hoa Be Vietnam Pro ở line-height 1.4 bị cắt dấu chồng: "NGUYỄN" hiện thành "NGUYÊN"; 10 ô bị tràn dọc.
- Đo phần mực glyph (canvas `measureText`): Be Vietnam Pro HOA cao **1.21em** trên baseline (ascent của font chỉ 1.00em) → cần line-height ≥ 1.69; Cormorant HOA cần ≥ 1.22.
- Sau khi áp bảng line-height trên: **0/52 ô bị cắt**, mọi dấu hiển thị đủ.
- Quy tắc code: **không** đặt `overflow:hidden` hay `line-height` < bảng trên cho phần tử chứa chữ; nhãn chữ hoa luôn ≥ 1.75.

---

## 3. Bố cục từ trên xuống (mobile 360–430px; ≥768px: cột nội dung max 600px, lề trái theo lưới)

Khoảng cách: thang 8px. Lề ngang mobile 24px (+ `env(safe-area-inset-*)`).

**0. Nút nhạc** — cố định góc trên phải (top 12px + safe-area), 44×44px, tròn, nền `rgba(12,11,10,.6)`, viền 1px `--paper` 40%. Bên trong 3 vạch dọc vẽ bằng CSS (khi phát: vạch dao động bằng `transform: scaleY`). `aria-pressed`, `aria-label="Bật nhạc nền"/"Tắt nhạc nền"`. Ẩn hoàn toàn nếu không có file nhạc (JS thử `HEAD`/`canplay` → lỗi thì giữ `hidden`).

**1. Hero** (`--ink`, cao `100svh`, tối thiểu 600px)
- Ảnh hero `object-fit: cover`, `object-position` lấy từ `photos.json` (mặc định `40% 50%`).
- Lớp phủ gradient (từ trên xuống): `0% .60 · 10% .60 · 30% .15 · 45% .15 · 55% .62 · 65% .72 · 80% .80 · 92% .86 · 100% .90` (màu `--ink`), cộng vignette `radial-gradient(ellipse at 50% 42%, transparent 55%, rgba(0,0,0,.45))`, cộng hạt phim.
- Trên cùng (trong 10% đầu): trái "THƯ MỜI", phải "06 · 12 · 2026" — 13px HOA, `--paper`.
- Dưới cùng (khối neo đáy, luôn nằm trong 45% dưới): vạch vang sáng 32×1px → "LỄ TỐT NGHIỆP" (14px HOA) → **Nguyễn Hữu Bến** (tên) → "Cử nhân ngành Khoa học Máy tính" / "Trường Đại học Khoa học Tự nhiên, ĐHQG-HCM" (15px `--sub-dark`) → "Kéo xuống" + vạch 24px (13px `--muted-dark`).
- Chuyển động: ảnh trôi chậm `scale(1.04)→scale(1.10) translateY(-1.5%)`, 24s, `alternate`, chỉ `transform`, đặt trên **wrapper** của ảnh.

**2. Lời mời** (`--paper`, padding 64px 24px)
- Lời chào: "Gửi Minh," / "Kính gửi thầy Lê Thanh Tùng," (italic 26px, `--text`). Thư mời chung: "Thân mời bạn,".
- Lời nhắn riêng (nếu có): italic 19px `--muted`, cách lời chào 12px. Không ngoặc kép, không viền trái.
- Thân thư theo nhóm (brief), 17px, đoạn thứ nhất là câu ngắn đứng riêng.
- Ký tên: italic 24px theo nhóm ("Em, Nguyễn Hữu Bến" / "Bến"…).
- Khi URL có `?id=` hợp lệ: khối này `visibility:hidden` tối đa 2.5s chờ JSON (request gửi ngay trong `<head>`), hết giờ/lỗi thì hiện bản chung.

**3. Thông tin sự kiện** (`--paper-2`, kiểu "bảng slate" — hàng nhãn/giá trị, ngăn bằng `--rule`)
| Nhãn (13px HOA `--muted`) | Giá trị |
|---|---|
| THỜI GIAN | **16:00 – 17:00** (32px, `--wine`) · "Chủ nhật, 06.12.2026" |
| ĐỊA ĐIỂM | **Sảnh I** (28px) · "Trường ĐH Khoa học Tự nhiên" · "227 Nguyễn Văn Cừ, Quận 5, TP.HCM" |
| KHI ĐẾN | "Đến trường thì gọi cho {self}, {self} ra đón. Cứ ngồi chờ ở sảnh I." |
| TRANG PHỤC | "Thoải mái, lịch sự." |
- Nút **Thêm vào lịch** (nền `--wine`, chữ ngà, cao 52px, rộng 100% trên mobile) → `invitation.ics`.
- Link phụ "Dùng Google Calendar ↗" (vùng chạm ≥44px, gạch chân) — cho trình duyệt Zalo/Messenger chặn .ics.

**4. Dải phim** (`--ink`, padding 56px 0) — nhãn nhỏ "MỘT VÀI KHUNG HÌNH" (13px HOA `--muted-dark`, lề trái 24px), rồi 2 hàng phim cách nhau 16px, tràn hết chiều ngang (spec ở mục 4). Không có chữ đè lên ảnh.

**5. Đường đến + gửi xe** (`--paper`)
- Tiêu đề "Đường đến" (28px vang).
- Nút **Chỉ đường** (nền `--wine`, 52px) → `https://www.google.com/maps/search/?api=1&query=` + `encodeURIComponent("Trường Đại học Khoa học Tự nhiên, 227 Nguyễn Văn Cừ, Quận 5, TP.HCM")`, `target=_blank rel=noopener`.
- "Gửi xe ở một trong các chỗ sau": 4 hàng (trong trường KHTN · TTTM Nowzone · Trường ĐH Sư phạm · Trường THPT Lê Hồng Phong), mỗi hàng là link mở Google Maps cho chỗ đó, cao ≥48px, `↗` bên phải.
- **Không nhúng bản đồ** (iframe Google Maps là tài nguyên ngoài, nặng ~600KB+, và hay lỗi trong trình duyệt Zalo) — đi ngược quy tắc không CDN và ngân sách tải.

**6. Khung cuối / chân trang** (`--ink`) — thay RSVP
- "Đến được hay không, nhắn {self} một tiếng là được." (17px `--paper`)
- "Hẹn gặp ở sảnh I." (italic 30px `--paper`)
- "06.12.2026 · 16:00 · 227 Nguyễn Văn Cừ" (13px HOA `--muted-dark`), padding đáy + safe-area.

**Focus**: `outline: 2px solid` (`--wine` trên giấy, `--wine-light` trên nền tối), offset 3px. Mọi nút/link ≥ 44×44px.

---

## 4. Spec dải phim

### Kích thước
| | Mobile (<768px) | ≥768px |
|---|---|---|
| Khung ảnh | **150 × 100px** (tỉ lệ 3:2 cố định, `aspect-ratio: 3/2`) | 210 × 140px |
| Khoảng cách giữa khung (đế phim) | 8px | 10px |
| Rail lỗ phim (trên + dưới) | 20px mỗi bên | 24px |
| Tổng chiều cao 1 hàng | 140px | 188px |
| Ảnh | `object-fit: cover` — ảnh dọc/ngang nào cũng vừa | |
| `sizes` | `150px` | `210px` (chọn 320w/480w) |

### Lỗ phim (không dùng ảnh)
Rail là `::before`/`::after` của **track** (chạy cùng khung, như phim thật), nền `--film`. Lỗ 8×11px, chu kỳ 18px, màu `--paper-2` (như phim soi trên bàn đèn). Bo góc vát 1px bằng 2 lớp gradient chồng:
```css
background:
  repeating-linear-gradient(90deg, transparent 0 5px, var(--paper-2) 5px 13px, transparent 13px 18px) 0 50% / 100% 9px no-repeat,
  repeating-linear-gradient(90deg, transparent 0 6px, var(--paper-2) 6px 12px, transparent 12px 18px) 0 50% / 100% 11px no-repeat,
  var(--film);
```
Mép khung: `border-radius: 2px`, viền trong 1px `rgba(0,0,0,.5)` để tách ảnh khỏi đế.

### Chuyển động
| | Hàng 1 | Hàng 2 |
|---|---|---|
| Hướng | sang trái | sang phải |
| Tốc độ | **24 px/s** | **18 px/s** |
| Keyframes | `translate3d(0,0,0) → translate3d(-50%,0,0)` | `translate3d(-50%,0,0) → translate3d(0,0,0)` |
| Lệch pha | — | `animation-delay: calc(var(--dur) * -0.37)` |

- `--dur` = (chiều rộng nửa track px) / (tốc độ px/s), JS tính và gán từng hàng → tốc độ đúng px/s ở mọi màn hình.
- **Vòng lặp liền mạch**: track = [nửa A] + [nửa A nhân bản, `aria-hidden="true"`, `alt=""`]; `translateX(-50%)` đưa nửa sau về đúng vị trí nửa đầu.
- **Tự lặp ảnh**: JS lặp danh sách ảnh của hàng cho đến khi nửa track ≥ `innerWidth + 1 khung`; tính lại khi đổi kích thước (debounce 200ms, chỉ khi bề rộng đổi).
- **Chia ảnh**: ảnh lẻ → hàng 1, ảnh chẵn → hàng 2 (27 ảnh: hero + 13/13). Chỉ 1–2 ảnh thì cả hai hàng dùng chung danh sách, hàng 2 đảo thứ tự.
- **Chỉ 1 ảnh**: mỗi khung lấy lần lượt 1 trong 6 biến thể `object-position` / `scale` (ảnh `transform: scale()` tĩnh trong khung `overflow:hidden`):
  `20% 30% / 1.0 · 70% 40% / 1.15 · 45% 75% / 1.3 · 85% 25% / 1.1 · 30% 80% / 1.25 · 55% 50% / 1.45`.
- Các khung lặp dùng **cùng URL** → trình duyệt tải mỗi ảnh một lần.
- Chỉ animate `transform`; track có `will-change: transform`. IntersectionObserver đặt `animation-play-state: paused` khi dải phim ra khỏi màn hình.
- Mép trái/phải section có 2 dải mờ 24px (`linear-gradient` từ `--ink` sang trong suốt), tĩnh, nằm trên track.

### Áp grayscale ở lớp nào (để không giật trên máy tầm trung)
- **Đúng**: `filter: grayscale(1) contrast(1.08) brightness(.88)` đặt trên **từng `<img>`** — phần tử tĩnh bên trong track. Track được nâng thành compositor layer (`will-change: transform`), filter chỉ raster **một lần** vào tile của layer; mỗi frame GPU chỉ dịch layer.
- **Sai (cấm)**: filter trên track, trên `.film-row`, trên section hay `body` → filter chạy lại mỗi frame trên GPU / buộc raster lại layer.
- Hero: filter trên `<img>`, chuyển động `transform` trên **wrapper** của ảnh, không trên chính `<img>`.
- Không bao giờ animate `filter`, `opacity` của lớp hạt, `background-position`.

### Hạt phim + vignette
- Hạt: SVG `feTurbulence` (`baseFrequency="0.9" numOctaves="2" stitchTiles="stitch"`) + `feColorMatrix` bão hòa 0, dạng data URI, tile 160px, `opacity: .07`. Chỉ phủ **hero và dải phim** (`::after` absolute trong section, `pointer-events:none`), không phủ khối giấy để chữ thân thư sắc nét. Hạt **tĩnh**.
- Vignette: gradient radial ở hero (mục 3.1); dải phim dùng 2 dải mờ mép.

---

## 5. Tương phản chữ trên nền ảnh chuyển động

`scripts/check_contrast.py` mô phỏng: grayscale CSS (0.2126/0.7152/0.0722 trên sRGB) → `contrast(1.08)` → `brightness(.88)` → lấy **percentile 95** độ chói của từng vùng chữ → trộn lớp phủ `--ink` với alpha **nhỏ nhất** trong vùng → tỉ lệ WCAG. Chạy trên ảnh thật (cả khung và cắt dọc 390×844 như `object-fit: cover`) **và trên ảnh trắng tuyệt đối** → lớp phủ đủ cho mọi ảnh thay vào sau này.

| Vùng chữ (vị trí theo chiều cao hero) | alpha phủ tối thiểu | Ảnh tạm (cắt dọc) | **Worst case ảnh trắng** | Yêu cầu |
|---|---|---|---|---|
| Nhãn trên cùng 13px (0–10%) | .60 | 5.74:1 | **5.37:1** | 4.5 |
| "LỄ TỐT NGHIỆP" 14px (55–65%) | .62 | 5.72:1 | **5.72:1** | 4.5 |
| Tên 44–64px (62–80%) | .69 | 7.23:1 | **7.23:1** | 3.0 |
| Dòng phụ 15px (80–92%) | .80 | 8.58:1 | **8.12:1** | 4.5 |
| "Kéo xuống" 13px (92–100%) | .86 | 7.44:1 | **6.88:1** | 4.5 |

Ảnh tạm có P95 = 255 (áo trắng) ở hầu hết vùng — thực chất đã là worst case. Ràng buộc code: khối chữ dưới của hero **không được vượt lên trên 55%** chiều cao hero (CSS `max-height: 45%` cho khối đáy; hero tối thiểu 600px). Dải phim không có chữ đè ảnh.

---

## 6. prefers-reduced-motion: reduce
- Dừng mọi animation (hero trôi, dải phim, vạch nhạc).
- JS **không nhân đôi** track; mỗi hàng thành vùng cuộn ngang thủ công: `overflow-x: auto; scroll-snap-type: x mandatory; overscroll-behavior-x: contain`, khung `scroll-snap-align: start`, `tabindex="0"`, `role="region"`, `aria-label="Dải ảnh, vuốt ngang để xem"`.
- Hiện dòng gợi ý "Vuốt ngang để xem" (13px `--muted-dark`) dưới nhãn dải phim.

---

## 7. Ảnh và ngân sách tải
- `optimize_images.py` sinh: **hero** dạng `<picture>` — dọc (`orientation: portrait`) 720w/1080w cắt 9:16 quanh `object-position`; ngang 960w/1600w — WebP q≈78 (hero giảm q đến khi ≤150KB); **dải phim** 320w/480w cắt 3:2; `og.jpg` 1200×630 (đen trắng nung sẵn, vì ảnh preview Zalo/Facebook không có CSS filter); `photos.json`.
- Mọi `<img>` có `width`/`height`, `decoding="async"`; `loading="lazy"` trừ hero (`fetchpriority="high"`).
- Ước tính lần tải đầu: HTML+CSS+JS ~25KB + font 128KB + hero ≤150KB ≈ **≤300KB** (ngân sách 600KB). Dải phim (~26 × 15–20KB) tải sau khi cuộn tới.
- Ảnh lưu màu, đen trắng bằng CSS. Phương án dự phòng nếu vượt ngân sách: nung grayscale vào file (giảm ~20–30%).

## 8. Ngoài phạm vi bản Việt đầu tiên (P2)
- Số khung kiểu phim Kodak in trên rail (đã đề xuất ở Bước 1) — để sau khi bản chạy được ổn định.
- Bản tiếng Anh (chỉ lời chào, thông tin sự kiện, nút) — sau khi duyệt bản Việt.
