# Design — Thư mời Lễ tốt nghiệp

Đầu vào: `docs/brief.md`. Hướng: cinematic / vintage, ảnh đen trắng bằng CSS filter, dải phim 2 hàng ngược chiều, mobile trước. Chỉ tiếng Việt.
Ý tưởng: trang mở như **khung đầu của một cuộn phim** (hero tối, ảnh xám, hạt phim), rồi chuyển sang **tờ chương trình in trên giấy ngà** (lời mời, thông tin), giữa là **dải phim**, kết bằng **khung cuối** tối.

Tránh "mùi template": căn trái (không căn giữa mọi thứ), không emoji, không icon trang trí, không card đổ bóng bo tròn, không gradient màu. Biểu tượng duy nhất: mũi tên `↗` cho link mở app/tab mới.

## Lịch sử điều chỉnh (đã gộp vào phần thân)
- **Khi duyệt (03/12)**: bỏ iframe bản đồ, thêm nút "Sao chép địa chỉ"; font còn 4 file, preload 2; Cormorant chỉ từ 28px, chữ nhỏ dùng Be Vietnam Pro ≥ 16px; dải phim dừng khi khuất, `will-change` chỉ khi chạy, khung 180×120, ≤ 14 ảnh/hàng, ảnh khung ≤ 20 KB, trường `focus`; nút vang trên nền tối có viền `#C96B78`; `optimize_images.py` in tổng dung lượng và cảnh báo ngân sách.
- **Sau design-critic vòng 1**: Cormorant subset lại giữ `lnum`/`tnum`; nền `body` màu mực; thư ≥ 768px rộng 40ch; danh xưng `you`.
- **Phát sinh khi dựng**: biến thể khung 1-ảnh dùng `transform-origin`; rail lỗ phim vẽ theo từng khung; nhãn trên cùng của hero nằm trong 0–12%.
- **Sau khi duyệt bản Việt (03/12)**: cột `you` dùng cho mọi nhóm; chữ "I" trong "Sảnh I" dùng Cormorant có chân; bỏ bản tiếng Anh và trường `lang`.

---

## 1. Bảng màu

| Token | Hex | Dùng cho |
|---|---|---|
| `--ink` | `#0C0B0A` | Nền `html`/`body`, hero, dải phim, khung cuối; màu lớp phủ |
| `--film` | `#1E1915` | Đế phim (rail + khe giữa khung) |
| `--paper` | `#F2EDE3` | Nền khối thư và khối đường đến; chữ trên nền tối; chữ trên nút vang |
| `--paper-2` | `#E8E1D3` | Khối thông tin (giấy sẫm hơn một bậc); lỗ phim |
| `--text` | `#1A1816` | Chữ chính trên giấy |
| `--muted` | `#5E574E` | Chữ phụ, nhãn trên giấy |
| `--wine` | `#7A1F2B` | **Màu nhấn**: giờ, tiêu đề khối, ký tên, nút chính, viền nút phụ |
| `--wine-light` | `#C96B78` | Vang trên nền tối: vạch trên tên hero, viền nút vang, viền focus |
| `--sub-dark` | `#D9D3C7` | Dòng phụ trên hero |
| `--muted-dark` | `#B8B2A6` | Chữ phụ trên nền tối |
| `--rule` | `rgba(26,24,22,.18)` | Đường kẻ mảnh trên giấy |

**Quy tắc màu vang**: `#7A1F2B` không bao giờ là chữ trên nền tối (chỉ 1.85:1). Trên nền tối nó chỉ làm **nền nút** (chữ ngà, viền 1px `--wine-light`), còn lại dùng `--wine-light`.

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
| Viền nút phụ vang / giấy (UI) | **8.74:1** | 3 |

---

## 2. Font (self-host trong `assets/fonts/`, giấy phép OFL kèm theo)

4 file woff2, mỗi file gộp latin + tiếng Việt, subset bằng fonttools từ TTF đầy đủ, giữ feature `locl ccmp mark mkmk kern liga lnum tnum`.

| Vai trò | Font | File |
|---|---|---|
| Tên hero, tiêu đề khối, giờ, "Sảnh I" lớn, chữ "I" có chân | Cormorant Garamond 600 | `cormorant-garamond-600.woff2` — 25.3 KB |
| Lời chào, ký tên, "Hẹn gặp ở sảnh I." | Cormorant Garamond 500 italic | `cormorant-garamond-500-italic.woff2` — 26.0 KB |
| Thân thư, lời nhắn riêng, địa chỉ, chữ phụ | Be Vietnam Pro 400 | `be-vietnam-pro-400.woff2` — 14.6 KB |
| Nhãn chữ hoa, nút, dòng phụ hero | Be Vietnam Pro 500 | `be-vietnam-pro-500.woff2` — 15.5 KB |

Tổng **81 KB**. `font-display: swap`. **Preload 2 file dùng ở hero**: Cormorant 600 + Be Vietnam Pro 500 (41 KB). Font dự phòng: `Georgia, "Times New Roman", serif` / `system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`. `body { font-variant-numeric: lining-nums }` để "16:00" không đọc thành "i6:oo".

**Imperial Script + Charm (thay Great Vibes, 05/12)**: Imperial Script cho tên hero, lời chào, ký tên, tiêu đề khối (`.h2`, "Lời cảm ơn", "Có hẹn cùng Bền,") và lời chào trên phong bì; Charm 22px cho thân "Lời cảm ơn". Mỗi font 2 file subset `*-latin.woff2` + `*-vietnamese.woff2` (Imperial 36.1 + 10.4 KB, Charm 20.0 + 5.6 KB) chọn theo `unicode-range`; preload 2 file Imperial. Imperial Script nét mảnh, x-height thấp nên cỡ 52–84px, **line-height ≥ 1.3–1.4**. Kiểm `docs/font-specimen-script.png`: 0 ô bị cắt dấu (nếu đặt `overflow:hidden` quanh chữ phải chừa `padding-inline .2em` vì nét cuối tràn ra ngoài advance). Tổng font ~154 KB. Nhãn chữ hoa nhỏ vẫn là Be Vietnam Pro.

**Quy tắc**: Cormorant chỉ dùng từ **28px** trở lên; trên nền tối độ đậm ≥ 500. Mọi chữ nhỏ dùng **Be Vietnam Pro ≥ 16px**. Ngoại lệ duy nhất: `.serif-i`, chữ "I" của "Sảnh I" trong dòng chữ Be Vietnam Pro, dùng Cormorant 600 cỡ `1.18em` (= cap-height Be Vietnam Pro 0.74 / Cormorant 0.625) để không đọc thành "l".

### Thang chữ (mobile; ≥ 768px giữ nguyên cỡ)
| Vai trò | Font / cỡ | line-height | Ghi chú |
|---|---|---|---|
| Tên trên hero | Cormorant 600, `clamp(44px, 12.5vw, 64px)` | **1.2** | letter-spacing -0.005em |
| Tiêu đề khối, giờ, "Sảnh I" | Cormorant 600, 32px | **1.22** | |
| Lời chào, ký tên | Cormorant 500 italic, 30px | **1.3** | ký tên màu `--wine` |
| "Hẹn gặp ở sảnh I." | Cormorant 500 italic, 36px | 1.3 | trên nền mực |
| Thân thư, lời nhắn riêng | Be Vietnam Pro 400, 17px | 1.65 | max-width 34ch (≥ 768px: 40ch); lời nhắn màu `--muted`, không nghiêng |
| Dòng phụ hero | Be Vietnam Pro 500, 16px | 1.6 | `--sub-dark` |
| Nhãn / nút (CHỮ HOA) | Be Vietnam Pro 500, 16px | **1.75** | tracking .1em (nút .08em) |
| Chữ phụ nhỏ (link phụ, trạng thái, gợi ý) | Be Vietnam Pro 400, 16px | 1.65–1.75 | |

### Kiểm chứng dấu tiếng Việt — `docs/font-specimen.png`
Chuỗi thử "Thầy Lê Thanh Tùng · Nguyễn Hữu Bền · ẳ ẵ ỡ ợ ữ ự ỹ" (thường + HOA) ở mọi cỡ trên, trong ô `overflow:hidden`, với 4 file subset.
- Lỗi thật đã gặp: nhãn chữ hoa Be Vietnam Pro ở line-height 1.4 bị cắt dấu chồng: "NGUYỄN" hiện thành "NGUYÊN".
- Đo phần mực glyph: Be Vietnam Pro HOA cao **1.21em** trên baseline (ascent của font chỉ 1.00em) → cần line-height ≥ 1.69; Cormorant HOA cần ≥ 1.22.
- Sau khi áp bảng line-height trên: **0 ô bị cắt**, mọi dấu hiển thị đủ.
- Quy tắc code: **không** đặt `overflow:hidden` hay `line-height` nhỏ hơn bảng trên cho phần tử chứa chữ; nhãn chữ hoa luôn ≥ 1.75.

---

## 3. Bố cục từ trên xuống (mobile 360–430px; ≥ 768px: cột nội dung max 600px)

Khoảng cách: thang 8px. Lề ngang 24px (≥ 768px: 40px), cộng `env(safe-area-inset-*)`.

**0. Nút nhạc** — cố định góc trên phải (top 12px + safe-area), 44×44px, tròn, nền `rgba(12,11,10,.6)`, viền 1px `--paper` 40%. Bên trong 3 vạch dọc vẽ bằng CSS (khi phát: vạch dao động bằng `transform: scaleY`). `aria-pressed`, `aria-label="Bật nhạc nền"/"Tắt nhạc nền"`. Chỉ hiện khi `photos.json` có `audio` là đường dẫn hợp lệ trong `assets/audio/`; file lỗi thì ẩn lại. Hành vi phát hiện hành (bắt đầu khi chạm phong bì, fade, nhớ lựa chọn tắt) xem mục 17.

**1. Hero** (`--ink`, cao `100svh`, tối thiểu 600px)
- `<picture>`: màn hình dọc dùng ảnh đã cắt 9:16 quanh điểm focus (720w/1080w); màn hình ngang dùng 960w/1600w với `object-position: focusX% focus%` từ `photos.json` (mặc định `50% 30%`).
- Lớp phủ gradient màu `--ink` (từ trên xuống): `0% .60 · 12% .60 · 32% .15 · 45% .15 · 55% .62 · 62% .78 · 80% .80 · 92% .86 · 100% .90`, cộng vignette `radial-gradient(ellipse at 50% 42%, transparent 55%, rgba(0,0,0,.45))`, cộng hạt phim.
- Trên cùng (trong 12% đầu, top 14px + safe-area, chừa 72px bên phải cho nút nhạc): nhãn "THƯ MỜI · 06.12.2026", 16px HOA, `--paper`.
- Dưới cùng (khối neo đáy, bottom 24px + safe-area, luôn nằm trong 45% dưới): vạch `--wine-light` 32×1px + "LỄ TỐT NGHIỆP" (nhãn 16px) → **Nguyễn Hữu Bền** → "Cử nhân ngành Khoa học Máy tính" / "Trường Đại học Khoa học Tự nhiên, ĐHQG-HCM" (16px `--sub-dark`) → "Kéo xuống" + vạch 24px (16px `--muted-dark`).
- Chuyển động: `scale(1.04)→scale(1.10) translateY(-1.5%)`, 24s, `alternate`, chỉ `transform`, đặt trên **wrapper** của ảnh; dừng khi hero khuất hoặc tab ẩn.

**2. Lời mời** (`--paper`, padding 72px trên / 64px dưới)
- Lời chào theo nhóm: "Gửi Minh," / "Kính gửi thầy Trần Văn An," / thư mời chung "Thân mời bạn,". Tự thêm dấu phẩy nếu thiếu.
- Lời nhắn riêng (nếu có): Be Vietnam Pro 17px `--muted`, cách lời chào 12px. Không ngoặc kép, không viền trái, không nghiêng.
- Thân thư theo nhóm (`docs/brief.md`), đoạn thứ nhất là câu ngắn đứng riêng. `{self}` = tự xưng, `{you}` = danh xưng người nhận (mặc định "thầy cô" cho thayco, "người nhà" cho giadinh).
- Ký tên theo nhóm ("Em, Nguyễn Hữu Bền" / "Bền" / "Nguyễn Hữu Bền").
- Khi URL có `?id=` hợp lệ: các phần `[data-personal]` `visibility:hidden` tối đa 2.5s chờ JSON (request gửi ngay trong `<head>`); hết giờ hay lỗi thì hiện bản chung.

**3. Thông tin sự kiện** (`--paper-2`, kiểu "bảng slate": hàng nhãn/giá trị, ngăn bằng `--rule`; ≥ 560px nhãn cột 160px)
| Nhãn (16px HOA `--muted`) | Giá trị |
|---|---|
| THỜI GIAN | **16:00 – 17:00** (32px, `--wine`) · "Chủ nhật, 06.12.2026" |
| ĐỊA ĐIỂM | **Sảnh I** (32px) · "Trường Đại học Khoa học Tự nhiên" · "227 Nguyễn Văn Cừ, Quận 5, TP.HCM" |
| KHI ĐẾN | theo nhóm, vd. "Đến trường thì gọi cho {self}, {self} ra đón. Cứ ngồi chờ ở sảnh I." |
| TRANG PHỤC | "Thoải mái, lịch sự." |
- Nút **Thêm vào lịch** (nền `--wine`, chữ ngà, cao 52px, rộng 100% trên mobile) → `invitation.ics`.
- Link phụ "Dùng Google Calendar ↗" (16px, vùng chạm ≥ 44px, gạch chân) cho trình duyệt Zalo/Messenger chặn .ics.

**4. Dải phim** (`--ink`, padding 56px 0) — nhãn "MỘT VÀI KHUNG HÌNH" (16px HOA `--muted-dark`), rồi 2 hàng phim cách nhau 16px, tràn hết chiều ngang (spec ở mục 4). Không có chữ đè lên ảnh.

**5. Đường đến + gửi xe** (`--paper`, padding 64px 0)
- Tiêu đề "Đường đến" (32px vang).
- Địa chỉ đầy đủ dạng chữ (17px): "**Sảnh I**, Trường Đại học Khoa học Tự nhiên, ĐHQG-HCM / 227 Nguyễn Văn Cừ, Quận 5, TP.HCM".
- Nút **Chỉ đường** (nền `--wine`, 52px) → `https://www.google.com/maps/search/?api=1&query=` + địa chỉ trường, `target=_blank rel=noopener`; nút phụ **Sao chép địa chỉ** (viền vang), kết quả báo trong ô `role="status"` (16px), tự xóa sau 3s.
- "Gửi xe ở một trong các chỗ sau": 4 hàng (trong trường KHTN · TTTM Nowzone · Trường ĐH Sư phạm · Trường THPT Lê Hồng Phong), mỗi hàng là link Google Maps, cao ≥ 52px, `↗` bên phải.
- **Không nhúng bản đồ** (iframe là tài nguyên ngoài, nặng, hay lỗi trong trình duyệt Zalo).

**6. Khung cuối / chân trang** (`--ink`, padding 72px trên, 56px + safe-area dưới) — thay RSVP
- Dòng cuối theo nhóm, vd. "Đến được hay không, nhắn {self} một tiếng là được." (17px `--paper`).
- "Hẹn gặp ở sảnh I." (Cormorant italic 36px `--paper`).
- "06.12.2026 · 16:00 · Sảnh I" (nhãn 16px HOA `--muted-dark`).

**Chữ "I" trong "Sảnh I"**: chỗ nào "Sảnh I" nằm trong dòng chữ Be Vietnam Pro (dòng "Khi đến", địa chỉ, dòng cuối trang) thì chữ "I" bọc trong `<span class="serif-i">`; dòng "Khi đến" do JS dựng lại bằng text node + span, không dùng `innerHTML`. "Sảnh I" 32px và "Hẹn gặp ở sảnh I." vốn đã là Cormorant.

**Focus**: `outline: 2px solid` (`--wine` trên giấy, `--wine-light` trên nền tối), offset 3px. Mọi nút/link ≥ 44×44px.

---

## 4. Spec dải phim

### Kích thước
| | Mobile (< 768px) | ≥ 768px |
|---|---|---|
| Khung ảnh | **180 × 120px** (3:2) | **240 × 160px** |
| Khe giữa khung (đế phim) | 8px | 10px |
| Rail lỗ phim (trên + dưới) | 22px mỗi bên | 26px |
| Tổng chiều cao 1 hàng | 164px | 212px |
| Lỗ phim | 8 × 11px, **10 lỗ/khung** | 10 × 13px, **13 lỗ/khung** |
| Ảnh | `object-fit: cover`, `object-position` từ `focusX`/`focus` | |
| `sizes` | `180px` | `240px` (chọn 360w/480w) |

### Lỗ phim (không dùng ảnh)
Mỗi ô (khung + nửa khe hai bên) tự vẽ rail của nó bằng nền `--film` + gradient, nên lặp bao nhiêu khung cũng liền mạch. Chu kỳ lỗ = (rộng khung + khe) / số lỗ. Lỗ màu `--paper-2` (như phim soi trên bàn đèn), bo góc vát 1px bằng 2 lớp chồng (thấp-rộng + cao-hẹp) cho mỗi rail. Mép khung: `border-radius: 2px`, viền trong 1px `rgba(0,0,0,.5)`.

### Chuyển động
| | Hàng 1 | Hàng 2 |
|---|---|---|
| Hướng | sang trái | sang phải |
| Tốc độ mobile | **29 px/s** | **22 px/s** |
| Tốc độ ≥ 768px | **38 px/s** | **29 px/s** |
| Keyframes | `translate3d(0,0,0) → translate3d(-50%,0,0)` | `translate3d(-50%,0,0) → translate3d(0,0,0)` |
| Lệch pha | — | `animation-delay: calc(var(--dur) * -0.37)` |

- `--dur` = (số px của nửa track) / (tốc độ px/s), JS tính và gán từng hàng → đúng px/s ở mọi màn hình.
- **Vòng lặp liền mạch**: track = [nửa A] + [nửa A nhân bản, `aria-hidden="true"`, `alt=""`]; `translateX(-50%)` đưa nửa sau về đúng vị trí nửa đầu.
- **Tự lặp ảnh**: JS lặp danh sách ảnh của hàng cho đến khi nửa track ≥ `innerWidth + 1 khung`; dựng lại khi bề rộng đổi (debounce 200ms).
- **Chia ảnh**: ảnh lẻ → hàng 1, ảnh chẵn → hàng 2, **tối đa 14 ảnh mỗi hàng** (`optimize_images.py` lấy tối đa 28 ảnh dải phim, rải đều nếu nhiều hơn). 27 ảnh: hero + 13/13. Chỉ 1–2 ảnh thì hai hàng dùng chung danh sách, hàng 2 đảo thứ tự.
- **Ít hơn 4 ảnh**: mỗi khung lấy lần lượt 1 trong 6 biến thể điểm nhìn / độ phóng, áp bằng `transform-origin` + `scale` trên `<img>` (ảnh 3:2 trong khung 3:2 không dư chỗ cho `object-position`):
  `50% 50% / 1.0 · 20% 25% / 1.6 · 75% 35% / 1.35 · 40% 80% / 1.8 · 85% 70% / 1.5 · 30% 45% / 2.1`.
- Các khung lặp dùng **cùng URL** → mỗi ảnh tải một lần. Ảnh đặt ở `data-src`, chỉ gán `src` khi dải phim cách viewport ≤ 600px.
- **Dừng khi không cần**: IntersectionObserver + `visibilitychange` bật/tắt class `.is-running`. Chỉ khi có class này track mới `animation-play-state: running` và `will-change: transform`; khuất màn hình hoặc tab ẩn thì dừng và bỏ `will-change`.
- Mép trái/phải có 2 dải mờ 24px (`--ink` sang trong suốt), tĩnh, nằm trên track.

### Áp grayscale ở lớp nào (để không giật trên máy tầm trung)
- **Đúng**: `filter: grayscale(1) contrast(1.08) brightness(.88)` trên **từng `<img>`**, phần tử tĩnh bên trong track. Khi chạy, track là compositor layer; filter chỉ raster một lần vào tile của layer, mỗi frame GPU chỉ dịch layer.
- **Sai (cấm)**: filter trên track, trên `.film__row`, trên section hay `body`.
- Hero: filter trên `<img>`, chuyển động `transform` trên **wrapper**, không trên chính `<img>`.
- Không bao giờ animate `filter`, `opacity` của lớp hạt, `background-position`.

### Hạt phim + vignette
- Hạt: SVG `feTurbulence` (`baseFrequency=".9" numOctaves="2" stitchTiles="stitch"`) + `feColorMatrix` bão hòa 0, dạng data URI, tile 160px, `opacity: .07`. Chỉ phủ **hero và dải phim** (`::after`, `pointer-events:none`), không phủ khối giấy. Hạt **tĩnh**.
- Vignette: gradient radial ở hero; dải phim dùng 2 dải mờ mép.

---

## 5. Tương phản chữ trên nền ảnh chuyển động

`scripts/check_contrast.py` mô phỏng: grayscale CSS (0.2126/0.7152/0.0722 trên sRGB) → `contrast(1.08)` → `brightness(.88)` → lấy **percentile 95** độ chói của từng vùng chữ → trộn lớp phủ `--ink` với alpha **nhỏ nhất** trong vùng → tỉ lệ WCAG. Chạy trên ảnh thật (cả khung và cắt dọc 390×844) **và trên ảnh trắng tuyệt đối**, nên lớp phủ đủ cho mọi ảnh thay vào sau này.

| Vùng chữ (vị trí theo chiều cao hero) | alpha phủ tối thiểu | Ảnh tạm (cắt dọc) | **Worst case ảnh trắng** | Yêu cầu |
|---|---|---|---|---|
| Nhãn trên cùng 16px (0–12%) | .60 | 5.80:1 | **5.37:1** | 4.5 |
| "LỄ TỐT NGHIỆP" 16px (55–65%) | .62 | 5.72:1 | **5.72:1** | 4.5 |
| Tên Great Vibes 42–76px, đỏ `#E2665F` (62–80%) | .78 | 3.40:1 | **3.40:1** | 3.0 |
| Dòng phụ 16px (80–92%) | .80 | 8.58:1 | **8.12:1** | 4.5 |
| "Kéo xuống" 16px (92–100%) | .86 | 7.44:1 | **6.88:1** | 4.5 |

Ràng buộc code: khối chữ dưới của hero **không được vượt lên trên 55%** chiều cao hero (hero tối thiểu 600px). Dải phim không có chữ đè ảnh.

---

## 6. prefers-reduced-motion: reduce
- Dừng mọi animation (hero trôi, dải phim, vạch nhạc); không bật `will-change`.
- JS **không nhân đôi** track; mỗi hàng thành vùng cuộn ngang thủ công: `overflow-x: auto; scroll-snap-type: x mandatory; overscroll-behavior-x: contain`, khung `scroll-snap-align: start`.
- Hiện dòng gợi ý "Vuốt ngang để xem" (16px `--muted-dark`) dưới nhãn dải phim; ẩn 2 dải mờ mép.

---

## 7. Ảnh và ngân sách tải
- `optimize_images.py` sinh: **hero** dọc 720w/1080w (cắt 9:16 quanh `focusX`/`focus`) và ngang 960w/1600w, WebP, hạ quality đến khi **≤ 150 KB**; **dải phim** 360w/480w cắt 3:2, mỗi ảnh **≤ 20 KB**, in tổng dung lượng mỗi bộ và cảnh báo khi vượt **450 KB**; `og.jpg` 1200×630 (đen trắng nung sẵn, vì ảnh xem trước của Zalo/Facebook không có CSS filter); `photos.json` (`hero`, `strip[]` với `focus` dọc mặc định 30% và `focusX` ngang mặc định 50%, `audio`). Cờ `--gray` nung đen trắng vào file nếu cần giảm dung lượng.
- Mọi `<img>` có `width`/`height`, `decoding="async"`; hero `fetchpriority="high"`.
- Lần tải đầu: HTML + CSS + JS ~44 KB (chưa nén), font 81 KB, hero ≤ 150 KB → **≤ 300 KB** (ngân sách 600 KB). Đo Slow 4G: 194–260 KB, tải xong 2.4–2.6s. Dải phim tải sau khi cuộn tới.
- Ảnh lưu màu, đen trắng bằng CSS.

## 8. Để sau (P2)
- Bản đồ bấm-mới-tải.
- Số khung kiểu phim Kodak in trên rail.
- Địa chỉ đang xuất hiện 3 lần trên trang (khối thông tin, đường đến, file lịch).

## 9. Ba bảng màu nền (đã chọn bảng A, áp dụng 05/12)
Giữ nguyên bố cục; chỉ đổi màu. Tên riêng dùng đỏ (nền tối / nền sáng), điểm nhấn thứ hai là đồng.

| | Nền | Chữ trên nền | Đỏ tên riêng | Đồng |
|---|---|---|---|---|
| **A. Rêu đêm** | `#1C2A23` | `#EFE8D8` | `#E2665F` | `#C2A06A` |
| **B. Navy mực** | `#131B2E` | `#EFE8D8` | `#E2665F` | `#C2A06A` |
| **C. Giấy xám xanh** | `#E3E6DC` | `#1D1F1B` | `#A3242B` | `#7D6232` |

- A, B là nền tối (chữ `#EFE8D8`, đỏ `#E2665F`, đồng `#C2A06A`); C là nền sáng (chữ `#1D1F1B`, đỏ `#A3242B`, đồng `#7D6232`).
- **Đã áp dụng bảng A** (xem mục 11). B, C giữ lại để tham khảo.

## 10. Cập nhật 05/12 (đã dựng)
- **Tên riêng đỏ**: `<span class="name">` — `#A3242B` trên nền sáng (6.33:1 giấy, 5.67:1 giấy sẫm), `#E2665F` trên nền tối (5.90:1 mực, 5.23:1 đế phim). Trên ảnh hero phải tăng lớp phủ vùng tên lên `.78` (xem mục 5).
- **Màn mở đầu** (chỉ khi `<html class="js">`; nội dung trang vẫn nằm sẵn trong DOM, tắt JS hoặc `main.js` không chạy sau 5s thì ẩn): nền `--ink`, phong bì CSS có ánh sáng nhịp 2.8s; lời chào từ JSON (không id: "Gửi bạn"); bấm → đếm 3-2-1 (0.7s/số) → nắp lật 0.9s → thư trượt ra → mờ 0.9s vào trang. Bấm lần nữa hoặc "Bỏ qua" để vào thẳng; `prefers-reduced-motion`: không đếm, chỉ mờ 0.5s. Phong bì là `<button>`; trang bên dưới `inert` trong lúc mở. Nhạc (nếu có) phát ở lần chạm đầu.
- **Hiện dần khi cuộn**: opacity + dịch lên 16px, lệch 100ms trong một nhóm, hiện một lần; bắt đầu khi màn mở đầu mờ đi; `prefers-reduced-motion` thì không ẩn.
- **Khối mới (vị trí tạm, sau khối thông tin)**: "Lời cảm ơn" (nền `--paper`) và "Hẹn gặp" (nền `--paper-2`, đồng hồ đếm ngược đến 09:00Z 06/12/2026; hết giờ đổi thành "Cảm ơn {you} đã đến.").

## 11. Bảng màu A áp dụng toàn trang (05/12, thay mục 1)
Nền `--bg #1C2A23`; nền khối thông tin/hẹn gặp `--bg-2 #22342A`; dải phim + khung cuối `--bg-deep #141F19`; chữ `--fg #EFE8D8`, phụ `--fg-muted #BDBBA9`; đồng `--copper #C2A06A` (tiêu đề, nút chính, đường kẻ `--rule` = đồng 60%, icon); tên riêng `--name #E2665F`; tờ giấy/phong bì `--sheet #F2EDE0` (chữ `#1D1F1B`, tên `#A3242B`). **Màn mở đầu vẫn nền đen** `#0C0B0A`. Lớp phủ hero dùng rêu rất sẫm `rgb(13,20,16)` (tối hơn `--bg`) để giữ tương phản chữ trên ảnh; chữ tên đỏ trên ảnh đạt 3.12:1 (cần 3.0). `scripts/check_contrast.py` đã cập nhật: tất cả đạt. Tên riêng đỏ `#E2665F` chỉ dùng cho **chữ lớn ≥ 40px** (4.48:1 trên `--bg`, 3.96:1 trên `--bg-2`).
- **Thông tin**: mỗi dòng có icon SVG nét mảnh 1.2px màu đồng (lịch, đồng hồ, ghim, điện thoại, móc áo) + đường kẻ đồng; ngày dạng "6 | Tháng 12, 2026 · Chủ nhật".
- **Lời cảm ơn**: tờ giấy `--sheet` có vân (SVG feTurbulence), xoay -1.5°, bóng mảnh, trượt lên + xoay từ -4.5° về -1.5° khi cuộn tới, trên lưới ảnh đen trắng mờ (opacity .25, blur 1.5px) lặp từ `photos.json`; ký "Bền" Imperial Script đỏ.
- **Hẹn gặp**: "Có hẹn cùng Bền," / "có {you} là vui." (dòng 2 đỏ), ảnh hero tạm trong khung vòm `border-radius: 999px 999px 0 0`, đồng hồ 4 ô, "Hẹn gặp ở sảnh I." (khung cuối không còn dòng này).

## 12. Bảng màu C "giấy xám xanh" áp dụng toàn trang (05/12, thay mục 11)
Nền `--bg #E3E6DC`; nền khối phụ (thông tin, hẹn gặp) `--bg-2 #EEF0E8`; chữ `--fg #1D1F1B`, phụ `--fg-muted #4B4E45`; đồng `--copper #7D6232` (tiêu đề, nút, icon, đường kẻ 65%); tên riêng `--name #A3242B`; tờ giấy `--sheet #F6F4EA`. **Vùng tối cục bộ** (`.on-dark`: hero, dải phim, khung cuối; và màn mở đầu): nền `#1D1F1B` (màn mở đầu `#0C0B0A`), chữ `#EFE8D8`, phụ `#BDBBA9`, đồng `#C2A06A`, tên `#E2665F`. Lớp phủ hero `rgb(14,15,13)`.

| Cặp | Tương phản | Yêu cầu |
|---|---|---|
| Chữ `#1D1F1B` / nền `#E3E6DC` | 13.15:1 | 4.5 |
| Chữ / nền phụ `#EEF0E8` | 14.45:1 | 4.5 |
| Chữ phụ `#4B4E45` / nền · nền phụ | 6.71 · 7.38:1 | 4.5 |
| Đồng `#7D6232` / nền · nền phụ | 4.53 · 4.98:1 | 4.5 |
| Chữ nền trên nút đồng | 4.53:1 | 4.5 |
| Tên `#A3242B` / nền · nền phụ · tờ giấy | 5.84 · 6.42 · 6.70:1 | 4.5 |
| Đường kẻ đồng / nền (đồ họa) | 4.53:1 | 3 |
| Ngà `#EFE8D8` / `#1D1F1B` | 13.61:1 | 4.5 |
| Chữ phụ tối `#BDBBA9` / `#1D1F1B` | 8.58:1 | 4.5 |
| Tên đỏ sáng `#E2665F` / `#1D1F1B` (chữ lớn) | 4.98:1 | 3 |
| Màn mở đầu: ngà · tên đỏ / `#0C0B0A` | 16.11 · 5.90:1 | 4.5 |
| Chữ nhạt `#F3D9D3` / sáp đỏ `#A3242B` | 5.51:1 | 3 |
| Tên đỏ sáng trên ảnh hero (worst case ảnh trắng, lớp phủ .84) | 3.92:1 | 3 |

`scripts/check_contrast.py` đã cập nhật: tất cả đạt.

## 13. Trời đêm và kính mờ (05/12)
- **Trời đêm**: nền `linear-gradient(#070B14 → #000)`; một `<canvas>` (DPR tối đa 2) vẽ 120–180 sao (0.5–1.6px, `#EFE8D8`), nhấp nháy chu kỳ 2–6s lệch pha ngẫu nhiên, 10% trôi ngang rất chậm (≈1.5–4.7px/s). Sao băng 4–9s/lần, tối đa 1 vệt, chéo từ trên phải xuống trái, dài 80–140px, sống 0.8s. Dùng ở **màn mở đầu** và **khối "Hẹn gặp"**.
  - Màn mở đầu: lúc đếm ngược canvas mờ còn 40% và tắt sao băng; vào trang chính thì dừng `requestAnimationFrame` và gỡ canvas khỏi DOM. Sao nằm sau dòng chào chỉ còn 12% độ sáng để giữ tương phản (xem bảng `check_contrast.py`).
  - Hẹn gặp: chỉ chạy khi khối nằm trong viewport và tab đang hiện.
  - `prefers-reduced-motion`: sao tĩnh, không nhấp nháy, không sao băng.
  - Đo trong Chromium headless, CPU throttle 4x, 390×844 và 1440×900: màn mở đầu ~60 fps lúc rảnh và lúc đếm ngược (yêu cầu ≥ 50).
- **Kính mờ, chỉ 4 chỗ** (có `@supports not (backdrop-filter)` thay bằng nền đặc gần cùng màu; không đặt kính lên phần tử chuyển động như dải phim):
  - Khối thông tin: bảng `rgba(239,232,216,.55)`, `blur(14px) saturate(120%)`, viền `rgba(255,255,255,.45)`, bo 16px, trên dải ảnh đen trắng từ `photos.json` có lớp ngà 38% nâng đáy sáng. Trong kính, chữ phụ `#2F322B` và đồng `#5E4724` (đậm hơn bảng C một bậc). Ảnh tối nhất: chữ 6.93:1, chữ phụ 5.44:1, icon 3.65:1; ảnh sáng nhất: 14.39 / 11.28 / 7.57:1.
  - 4 ô đếm ngược: `rgba(255,255,255,.08)`, `blur(10px)`, viền `rgba(255,255,255,.18)`, chữ `#EFE8D8` (13.53:1).
  - Nút nhạc (viên thuốc 64×44, nền `rgba(29,31,27,.55)` để biểu tượng ngà ≥ 3:1 trên cả nền trắng) và nút "Bỏ qua" (viên thuốc, ≥ 44px).
- Khối Hẹn gặp căn trái; "có {you} là vui." chỉ tô đỏ {you}.

## 14. Màn mở đầu mới, hero hai cột, Nhắn nhủ (05/12)
- **Ảnh**: ảnh gốc ở `images/` (không commit), `scripts/optimize_images.py` → `assets/photos/`. Hero và `og.jpg` từ `indi_1`; khung vòm: trình chiếu 5 ảnh `images/round5` (mục 17); nền lưới Lời cảm ơn `indi_2, 4–9, 13` (ảnh dải nền `indi_10` đã bỏ, không còn dùng); dải phim và nền khảm toàn bộ 52 ảnh group (xem `docs/photos.md`).
- **Màn mở đầu**: dòng chào "Gửi {name}, …" (tên đỏ `#E2665F`, cỡ `clamp(40px, 4.5vw, 64px)`) → chạm → thư bị xé theo đường răng cưa (dải trên bay lên 700ms, 6 mẩu giấy rơi, con dấu trái tim tách đôi, phần còn lại mờ dần) → đếm 3-2-1 bằng Imperial Script `clamp(120px, 34vw, 220px)` giữa khung 100dvh trên trời đêm + hạt phim (mỗi số: hiện 400ms mờ 14px/scale 1.04 → nét, giữ 350ms, mờ đi 450ms blur 12px; số sau vào khi số trước mờ được nửa) → tối dần về đen 700ms, giữ 200ms → gỡ màn mở đầu, hero hiện từng phần. Chọn Imperial Script cho số vì đọc rõ 3/2/1 (`docs/font-specimen-count.png`). Tâm nét chữ lệch ≤ 1.5px so với tâm màn hình (dịch từng số theo `em` vì chữ nghiêng).
- **Hero**: ảnh nền mờ vào 900ms, rồi từng phần tử `[data-seq]` fade + dịch lên 12px, cách nhau 120ms, bảng thông tin cuối cùng. Khối chữ: "Thư mời tốt nghiệp" → "Thân mời,"/"Kính mời," (thầy cô) → cách gọi (cột `addr`, mặc định theo nhóm) → "Đến tham dự buổi lễ tốt nghiệp của" → tên → "Tân cử nhân / Khoa học Máy tính". Desktop ≥ 900px: chữ trái, bảng phải, **ảnh lật ngang** để người nằm bên phải, không đè khối chữ. Mobile: xếp chồng, hero cao hơn màn hình, ảnh chỉ phủ phần đầu.
- **Bảng thông tin (kính tối)**: `rgba(14,15,13,.58)`, `blur(16px) saturate(120%)`, viền `rgba(255,255,255,.28)`, 3 dòng ngày / giờ / địa điểm. Gợi ý cuộn: vạch dọc 40px + chấm sáng, ẩn khi cuộn quá 80px.
- **Nhắn nhủ**: sau Đường đến, trước chân trang; khi đến, trang phục, gửi xe (nhắc 1 dòng, danh sách vẫn ở Đường đến), nút Thêm vào lịch. Dùng lại dải ảnh B/W + kính sáng của khối thông tin cũ.
- **Đo tương phản hero bằng pixel thật** (ẩn chữ, chụp nền, lấy phân vị 98% độ sáng trong khung từng phần tử; chữ lớn/đậm cần 3:1, còn lại 4.5:1), tất cả đạt ở 320×640, 390×844, 1440×900. Số thấp nhất: tên đỏ 3.85:1 (mobile), 4.33:1 (desktop); "THÁNG 12" dùng Be Vietnam Pro 600 16px màu san hô `#F2918A` (5.39:1 desktop, 8.17:1 mobile; đỏ `#E2665F` chỉ đạt 3.64:1 nên không dùng cho chữ nhỏ); chữ ngà ≥ 6.14:1. Hero ảnh dọc lấy focusX 32% để thấy mặt. Kết quả đầy đủ ở lần đo cuối.

## 15. Mở thư, hero viết tay, khối Bức thư (05/12)

**Màn mở đầu.** Trình tự: sao hiện (0.7s) → phong bì hiện rõ hẳn (hết blur, 1.2s) → `document.fonts.load` Imperial Script + có tên khách → mặt nạ dòng chào quét trái → phải 1.6s → gợi ý bấm. Mặt nạ rộng 250%, `mask-position: 100%` nên che kín 100% đến lúc quét (đã kiểm bằng chụp mỗi 100ms trong 3s đầu, không frame nào lộ nét chữ). Chạm: gợi ý tắt, con dấu tách đôi và mờ 350ms, nắp `rotateX` lật lên 600ms (từ 350ms), thư trượt lên 35% (từ 950ms, 600ms), phong bì + thư blur và mờ 400ms (từ 1550ms), đếm 3-2-1 (từ 1950ms), tối dần 700ms (từ 5100ms), gỡ màn mở đầu (6000ms). Nắp tối hơn thân một bậc (#C3C9B8 → #B3B9A8), mép có bóng mảnh. Con dấu: glow .26, thêm vân sáp (`#seal-vein`). Icon bàn tay nét viền (SVG chung `#hand-art`/`#hand-rays` trong `<svg class="seal-defs">` ngoài màn mở đầu): stroke #EFE8D8 1.5, viền tối mỏng phía sau để đọc được trên giấy sáng. "Bỏ qua" là icon mũi tên có vạch dừng, `aria-label="Bỏ qua"`, 56×44px, kính mờ.

**Hero.** Thứ tự: ảnh nền 800ms → lớp tối 1000ms → từng dòng từ trên xuống (chữ viết tay: mặt nạ quét 900ms; chữ in: fade + dịch 10px 300ms; cách nhau 150ms) → bảng thông tin 500ms → gợi ý cuộn. Hằng số ở `SEQ` trong `js/main.js` (tổng ≈ 7.3s). Cuộn/chạm/phím trong lúc hiện: `.is-done` hoàn tất ngay. Tiêu đề "Graduation" (#E2665F) "Ceremony" (#EFE8D8), Imperial Script, `lang="en"`. "Nguyễn Hữu Bền" một hàng (`white-space: nowrap`), `fitName()` đo sau khi font tải, 34–120px.

**Khối Bức thư** (ngay sau hero, thay lá thư cũ và Lời cảm ơn). Nền khảm `mosaic-landscape/portrait.webp` + lớp #E3E6DC 55%. Hai lá thư rút gọn (chất giấy cũ) xoay -3°/+2.5°, cụm 4 ảnh deco có màu trên kính (blur 14px, rgba(239,232,216,.35), viền 1px rgba(255,255,255,.5), bo 18px): hai cột so le, ô lớn/vừa/nhỏ chia theo tỉ lệ ảnh (ảnh dọc vào ô lớn/vừa), ảnh không cắt, viền trắng 6px, xoay khác nhau. Chuyển động khi chưa bấm: trôi ±4px (5.5-7s), viền sáng conic-gradient chạy quanh lá "Thân gửi" (3.5s + nghỉ 1.5s) và lần lượt từng ảnh (mỗi lúc một ảnh), bàn tay gõ vào lá "Thân gửi" mỗi 2.5s (tắt sau lần mở đầu tiên); tất cả chỉ chạy khi khối nằm trong viewport; reduced-motion tắt hết. Bấm: FLIP 500ms từ đúng vị trí phần tử, nền rgba(0,0,0,.72) + blur(4px); thư rộng ≤ 680px, cao ≤ 86dvh, chữ Charm; đánh máy theo grapheme (`Intl.Segmenter`) 22ms/ký tự, nghỉ 250ms sau dấu chấm cuối câu, chạm = hiện hết, mở lại = hiện đủ ngay; toàn văn có sẵn cho trình đọc màn hình, bản gõ `aria-hidden`; xong thì nút X phát sóng + bàn tay gõ 2 lần. Đóng: X, Esc, chạm ra ngoài; trả focus về phần tử gốc; `role="dialog" aria-modal`, giữ focus trong hộp, khóa cuộn trang. Mẫu thư: `letters.json`. Lời nhắn riêng (cột note) nếu có được thêm một đoạn trước lời kết của thư riêng.

**Cập nhật nhịp hero (05/12, lần 2).** Ảnh 500ms, lớp tối 600ms (chồng 200ms), chữ viết tay quét 550ms, chữ in 250ms, cách nhau 100ms, bảng thông tin 400ms, rồi gợi ý cuộn (tổng ≈ 4.8s, hằng số `SEQ` trong `js/main.js`). Thay các số 800/1000/900/300/150/500 ở trên.

**Cập nhật khối Bức thư (05/12).** Section `min-height: 100svh`, nền khảm phủ kín mép; desktop cụm thư + ảnh ≈ 90vw x 82svh căn giữa dọc, mobile xếp chồng (16px lề), kính co theo cụm ảnh. Lời cảm ơn là lá chính (≈1.4 lần, xoay +1.5°, thêm vài dòng đầu thư mờ dần ở đáy); lá Thân gửi nhỏ hơn, xoay -4°, đè góc trên-trái và nằm trên; bỏ chữ ký "Bền" ở cả hai lá rút gọn. Ảnh deco bo 14px, viền 1px rgba(255,255,255,.6) + bóng mềm, không viền trắng kiểu ảnh in; lightbox cũng bo 14px. Viền sáng chạy màu trắng (rgba(255,255,255,.95) mờ dần), theo bo góc từng phần tử. Nút X nằm ngoài thư/ảnh (tròn 44px, viền #EFE8D8, nền rgba(0,0,0,.35) + blur 8px), cách góc 16px; nếu không đủ chỗ thì cố định góc trên-phải màn hình (`.x-fixed`) và hộp chừa 72px phía trên. Mosaic: 45 hàng, 70 cột (ngang) / 26 cột (dọc), ô bo ~18%, khe 2px #D6DACE.

## 16. Trang "Nhắn nhủ" (05/12, thay các khối Hẹn gặp, Nhắn nhủ, Đường đến)

Ba khối cũ gộp thành một `<section class="notes">` (id `notes`) sau Bức thư (và sau dải phim nếu có). Các mô tả về `.meet`, `.route`, `.info`, bảng `.slate`, kính be `.glass-panel` ở các mục trước không còn áp dụng.

- **Khung**: `min-height: 100svh`, nền gradient #070B14 → #000, canvas sao + sao băng dùng lại `createSky` (chỉ chạy khi section trong viewport và tab đang hiện).
- **Tiêu đề** (Imperial Script, ngà #EFE8D8, {you} #E2665F): "Một chút nhắn nhủ cho {you} vào ngày hôm đó…".
- **Bố cục**: >= 1024px ba thẻ ngang hàng, cùng chiều cao, khoảng cách 24px; dưới 1024px xếp chồng 1-2-3 (tối đa 560px, giữa trang).
- **Thẻ 1 (Hẹn gặp)**: "Chỉ cần {you} đến, / vậy là đủ." + ảnh vòm + đồng hồ 4 ô (số 0 đầu) + "Hẹn gặp {you} tại HCMUS." Sau 16:00 06/12/2026: ẩn dòng tiêu đề thẻ và đồng hồ, dòng cuối thành "Cảm ơn {you} đã đến."
- **Thẻ 2 (Vài điều nhỏ)**: "Khi đến" (điện thoại, câu theo nhóm, số điện thoại là link `tel:`, vùng chạm >= 44px), "Trang phục", nút "Thêm vào lịch" + link "Google Calendar". Không còn dòng "Gửi xe".
- **Thẻ 3 (Đường đến)**: "HCMUS · 227 Nguyễn Văn Cừ, Quận 5, TP.HCM", nút "Chỉ đường", nhãn "Gửi xe" + 4 link gọn. Không còn nút sao chép địa chỉ.
- **Kính tối chung cho cả ba thẻ**: nền rgba(255,255,255,.06), `backdrop-filter: blur(16px) saturate(120%)`, viền 1px rgba(255,255,255,.14), `inset 0 1px 0 rgba(255,255,255,.12)`, bo 18px. Chữ #EFE8D8, chữ phụ #B8B2A6, icon và đường kẻ #C2A06A, tên #E2665F. Nút chính nền #EFE8D8 chữ #1D1F1B; nút phụ là link gạch chân. Không hỗ trợ backdrop-filter: nền rgba(20,24,32,.85).
- **Câu chữ** ({you}, {self} theo khách; đầu câu viết hoa; chỉ `textContent`): "Khi đến" = "Đến cổng trường thì gọi cho {self}, {self} ra đón {you}." (thầy cô thêm "ạ"). Không có `?id=`: {you} = bạn, {self} = mình.
- **Chân trang** (Cormorant italic, ngà) + "Bền · 06.12.2026" (chữ in nhỏ, giãn chữ). Câu cuối theo nhóm (`closingText()` trong `js/main.js`). Anh chị, gia đình, thầy cô: "Thật vinh dự nếu {self} được chụp cùng {you} một tấm hình vào ngày đặc biệt của {self}." (khi {self} là "mình" bỏ {self} đầu câu; thầy cô thêm "ạ" cuối câu). Bạn bè, bạn riêng và khi không có `?id=`: "Mong được chụp cùng {you} một tấm hình vào ngày đặc biệt của mình." Sau 16:00 06/12/2026: nhóm trên thành "Thật vinh dự vì đã được chụp cùng {you} một tấm hình vào ngày đặc biệt của {self}.", nhóm bạn thành "Cảm ơn {you} đã chụp cùng mình một tấm hình vào ngày đặc biệt này."
- **Dải phim "Một vài khung hình"**: chỉ có khi URL có `memory=yogurt01`. Không có (hoặc giá trị khác): `js/main.js` gỡ hẳn `.film` khỏi DOM, không dựng khung, không tải ảnh strip; CSS `html:not(.memory) .film { display: none }` che trước khi JS chạy. Đây chỉ là ẩn, không phải bảo mật.
- **Địa điểm**: "Sảnh I" đổi thành "HCMUS" ở mọi nơi. Tên đầy đủ "Trường Đại học Khoa học Tự nhiên, ĐHQG-HCM" chỉ ghi một lần ở hero; lịch và meta dùng "HCMUS – Trường ĐH Khoa học Tự nhiên, 227 Nguyễn Văn Cừ, Quận 5, TP.HCM".

**Tương phản trên nền sao** (`python3 scripts/check_contrast.py`, thêm các cặp "Nhắn nhủ" và "Chân trang"). Nền thẻ = đáy trời #070B14 + 6% trắng = #161A22; sao sau kính bị blur 16px nên chỉ nâng nền một chút, đo thêm trường hợp rất dư (+8% sao ngà phủ đều, #272A31).

| Cặp | kính #161A22 | kính + sao dư #272A31 | nền dự phòng #12161E | yêu cầu |
|---|---|---|---|---|
| chữ ngà #EFE8D8 | 14.28:1 | 11.77:1 | 14.84:1 | 4.5:1 |
| chữ phụ #B8B2A6 | 8.26:1 | 6.81:1 | 8.59:1 | 4.5:1 |
| icon, đường kẻ #C2A06A | 7.08:1 | 5.84:1 | 7.36:1 | 3:1 |
| tên #E2665F (>= 38px) | 5.23:1 | 4.31:1 | 5.43:1 | 3:1 |
| chữ nút #1D1F1B trên #EFE8D8 | 13.61:1 | | | 4.5:1 |

Đo bằng pixel thật (ẩn chữ trong thẻ, chụp 6 khung hình, lấy điểm sáng nhất kể cả viền và vệt sao): 1440 là (46,49,56), ngà 10.67:1, phụ 6.17:1, đồng 5.29:1, đỏ 3.91:1; 390 là (34,38,47), ngà 12.41:1, phụ 7.18:1, đồng 6.15:1, đỏ 4.54:1. Tất cả đạt.

**Bức thư (sửa nhỏ)**: kính cụm ảnh co sát ảnh, lề trong 20px trên desktop, khoảng thừa mỗi cạnh <= 24px (đo ở 1920, 1440, 1280, 1024, 768, 390, 320). Hộp thư mở cao tối đa 86dvh kể cả khi nút X cố định góc màn hình. Bỏ vạch gợi ý cuộn dưới khối.

## 17. Khung vòm, nhạc nền, memory (05/12, cập nhật mục 14 và 16)

**Khung vòm ở thẻ Hẹn gặp** (thay ảnh `indi_3` cắt cận mặt):
- **Hình khối**: tỉ lệ 3:4.2 (rộng 220px, cao 308px), `border-radius: 999px 999px 0 0`, viền 1px `rgba(239,232,216,.6)`; phía sau vầng sáng ấm rất nhẹ `radial-gradient(rgba(226,160,120,.12))` lan ra 40px. Thẻ Hẹn gặp cao cố định (706px ở 390 và 1440x900) nên khung cao hơn không đẩy thẻ ra ngoài khung hình.
- **Ảnh**: 5 ảnh màu `round5_1..5` (xem `docs/photos.md`), xuất nguyên tỉ lệ gốc 480w/960w, không đen trắng, không filter, không lớp tối. Chỉ ảnh tối (round5_3) được nâng nhẹ gamma 0.7 ngay trong `optimize_images.py`. Mỗi ảnh có `focus`/`focusX` (object-position) và `fit` (`cover` hoặc `contain`) trong `photos.json`, mục `round5`. Hiện cả 5 dùng `cover` và thấy trọn nhân vật; `contain` dùng nền là chính ảnh phóng to + blur 20px + tối nhẹ, đã làm sẵn nhưng chưa ảnh nào cần.
- **Trình chiếu**: mỗi ảnh 4s, crossfade 900ms, zoom chậm scale 1 -> 1.03 (nhỏ để không cắt mất chân). 5 chấm dưới khung (vùng chạm 44px), chấm đang hiện `#E2665F`, bấm để chuyển ảnh. Chỉ tải trước 1 ảnh kế tiếp; dừng khi thẻ ngoài viewport hoặc tab ẩn. `prefers-reduced-motion`: không zoom, 6s mỗi ảnh, chỉ fade.

**Nhắn nhủ**: xem mục 16 (ba thẻ Hẹn gặp, Vài điều nhỏ, Đường đến trên nền trời sao; chân trang theo nhóm khách). Màn mở đầu lấy lời chào từ cột `greeting` của khách (tên đỏ), không còn lấy cột `name`.

**Nhạc nền**: `assets/audio/bgm.m4a` (chuẩn hóa -20 LUFS, fade 2s/3s). Không tải trước; bắt đầu khi khách chạm phong bì (hoặc "Bỏ qua"), âm lượng tăng 0 -> 0.35 trong 3s bằng Web Audio, lặp lại; mở thư hoặc ảnh thì nhỏ còn 0.2. Nút tròn 44px; tắt nhạc thì lần sau không tự phát (`localStorage`, khóa `bgm-off`). Không có file thì nút ẩn.

**Nút nhạc tránh nội dung**: phần tử có `data-avoid-music` (chữ hero, bảng ngày giờ, đồng hồ đếm ngược, "Thêm vào lịch", số điện thoại, nút X của hộp thư) mà bị khung nút chạm (đệm 6px) thì nút mờ còn 0.35 và `pointer-events: none`, hết chạm thì về bình thường. Mặc định xét khung từng dòng chữ; `data-avoid-music="box"` xét khung cả phần tử. Hero dưới 400px: khối chữ có `padding-right` chừa chỗ nút (tổng 68px), tên tự co theo bề rộng còn lại.

**Khối memory (`?memory=yogurt01`)**: chỉ khi URL có đúng giá trị này mới có dải phim "Một vài khung hình" (52 ảnh group, mỗi hàng tối đa 26). Không có memory: `.film` bị gỡ khỏi DOM và không tải ảnh strip (chỉ là ẩn, không phải bảo mật). Nền khảm của Bức thư vẫn hiện cho mọi khách (ô nhỏ, đen trắng, dựng sẵn thành 2 file mosaic từ cùng ảnh group).
