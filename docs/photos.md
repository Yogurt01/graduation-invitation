# Ảnh

Ảnh gốc nằm trong `images/` (đã đưa vào `.gitignore`, không commit). `python3 scripts/optimize_images.py` đọc `images/indi`, `images/group` và `images/round5`, ghi ra `assets/photos/` (có commit).

## 1. Bảng tên cũ → tên mới

Đánh số theo thứ tự tên file lúc đổi (không phân biệt hoa thường), đuôi viết thường. `indi_1.png` và `indi_2.png` đã đúng mẫu nên giữ nguyên; các ảnh indi còn lại đánh số từ `indi_3`.

### images/indi/

| Tên cũ | Tên mới |
|---|---|
| DSC04910.JPG | indi_3.jpg |
| DSC04994.JPG | indi_4.jpg |
| IMG_20230320_235256.jpg | indi_5.jpg |
| IMG_20250107_152643.jpg | indi_6.jpg |
| IMG_20250930_170144.jpg | indi_7.jpg |
| received_936173199189230.jpeg | indi_8.jpeg |
| retouch_2024061523252168.jpg | indi_9.jpg |
| retouch_2024062809535429.jpg | indi_10.jpg |
| retouch_2024111123182267.jpg | indi_11.jpg |
| retouch_2024120300021780.jpg | indi_12.jpg |
| retouch_2025091923360569.jpg | indi_13.jpg |
| indi_1.png | indi_1.png (giữ nguyên) |
| indi_2.png | indi_2.png (giữ nguyên) |

### images/round5/ (trình chiếu khung vòm)

| Tên cũ | Tên mới |
|---|---|
| DSC04995.JPG | round5_1.jpg |
| IMG_20230504_225659.jpg | round5_2.jpg |
| indi_12.jpg | round5_3.jpg |
| mrousavy9198742835365363274.jpg | round5_4.jpg |
| received_1282852074008588.jpg | round5_5.jpg |

### images/group/

| Tên cũ | Tên mới |
|---|---|
| 08e918b6-a80d-4933-a98e-32d78cb37998.jpg | group_1.jpg |
| 201-KY-4.JPG | group_2.jpg |
| 28402360-184b-4168-8d39-55dd18e2fde2.jpg | group_3.jpg |
| 482809671_1668573190408340_2043147322332437048_n.jpg | group_4.jpg |
| 518360686_1307845890678320_125130021262258609_n.jpg | group_5.jpg |
| 560040024_1329724885153011_4565881378654846293_n.jpg | group_6.jpg |
| 764065907_1568606351264862_2483977354370674804_n.jpg | group_7.jpg |
| 798261955_1767700457782430_159443620431745284_n.jpg | group_8.jpg |
| 893273629_2372943730174547_8605573413468969457_n.jpeg | group_9.jpeg |
| 907303589_1132133319569137_6549568920465895829_n.jpeg | group_10.jpeg |
| 929595033_2609536969549749_6738839824244620409_n.jpg | group_11.jpg |
| Bản sao của DSC_4506.JPG | group_12.jpg |
| cb1e40d4-d088-4507-93ae-e9cbc014a811.jpg | group_13.jpg |
| FB_IMG_1796416708265.jpg | group_14.jpg |
| FB_IMG_1796416821031.jpg | group_15.jpg |
| FB_IMG_1796416831410.jpg | group_16.jpg |
| FB_IMG_1796416851776.jpg | group_17.jpg |
| FB_IMG_1796416867508.jpg | group_18.jpg |
| FB_IMG_1796416885803.jpg | group_19.jpg |
| FB_IMG_1796417951562.jpg | group_20.jpg |
| IMG_1203.JPG | group_21.jpg |
| IMG_1778075292176_1792680912454.jpg | group_22.jpg |
| IMG_1778075305132_1792680914056.jpg | group_23.jpg |
| IMG_1786003088041_1787129347190.jpg | group_24.jpg |
| IMG_1786003088084_1787129353267.jpg | group_25.jpg |
| IMG_1786369648441_1786383349737.jpg | group_26.jpg |
| IMG_1796415050871_1796415061280.jpg | group_27.jpg |
| IMG_1796415051051_1796415067149.jpg | group_28.jpg |
| IMG_20260807_105813.jpg | group_29.jpg |
| IMG_20260811_003456.jpg | group_30.jpg |
| IMG_2133.jpg | group_31.jpg |
| IMG_4001.jpg | group_32.jpg |
| Locket_1732611651777_12.jpg | group_33.jpg |
| Locket_1735668180858_8.jpg | group_34.jpg |
| Locket_1786262687389_80.jpg | group_35.jpg |
| Messenger_creation_2CB01841-7234-4C82-9A95-02C7007769B7.jpeg | group_36.jpeg |
| NCT_7707.jpg | group_37.jpg |
| received_1696715691469109.jpeg | group_38.jpeg |
| received_2043592812850175.jpeg | group_39.jpeg |
| received_2122064621679169.jpeg | group_40.jpeg |
| received_2327794987650089.jpeg | group_41.jpeg |
| received_803364695865726.jpeg | group_42.jpeg |
| z6808645041376_680d425f93e75b0ad03e2f2980d3ec35.jpg | group_43.jpg |
| FB_IMG_1777854335895.jpg | group_44.jpg |
| FB_IMG_1796417951562.jpg | group_45.jpg |
| IMG_20230123_235439.jpg | group_46.jpg |
| IMG_20230911_194340.jpg | group_47.jpg |
| IMG_20230929_052114.jpg | group_48.jpg |
| IMG_20261205_070615.jpg | group_49.jpg |
| IMG_20261205_070634.jpg | group_50.jpg |
| received_249341230775987.jpg | group_51.jpg |
| received_966037192499983.jpg | group_52.jpg |

## 2. Ảnh group cho dải phim (khung 3:2)

Mỗi ảnh được cắt về 3:2 quanh điểm focus: `focus` = vị trí dọc (%, 0 = sát trên), `focusX` = vị trí ngang (%). Mặc định 35% dọc, 50% ngang. Số đã đặt tay sau khi xem từng ảnh, nằm trong `assets/photos/photos.json` (sửa rồi chạy lại `optimize_images.py`). "Cắt" là phần diện tích ảnh bị bỏ khi về 3:2.

| Ảnh | Kích thước | Tỉ lệ | Hướng | Cắt | focus dọc | focus ngang |
|---|---|---|---|---|---|---|
| group_1.jpg | 2448×2448 | 1.00 | vuông | 33% | 25 | 50 |
| group_2.jpg | 6000×4000 | 1.50 | ngang | 0% | 35 | 50 |
| group_3.jpg | 2448×2448 | 1.00 | vuông | 33% | 75 | 50 |
| group_4.jpg | 2048×1151 | 1.78 | ngang | 16% | 35 | 40 |
| group_5.jpg | 2048×1365 | 1.50 | ngang | 0% | 35 | 50 |
| group_6.jpg | 2048×1536 | 1.33 | ngang | 11% | 80 | 50 |
| group_7.jpg | 2048×1152 | 1.78 | ngang | 16% | 35 | 60 |
| group_8.jpg | 2048×1367 | 1.50 | ngang | 0% | 35 | 50 |
| group_9.jpeg | 1280×854 | 1.50 | ngang | 0% | 35 | 50 |
| group_10.jpeg | 2048×1536 | 1.33 | ngang | 11% | 70 | 50 |
| group_11.jpg | 1920×1080 | 1.78 | ngang | 16% | 35 | 50 |
| group_12.jpg | 4512×3008 | 1.50 | ngang | 0% | 35 | 50 |
| group_13.jpg | 2448×2448 | 1.00 | vuông | 33% | 75 | 50 |
| group_14.jpg | 2048×1152 | 1.78 | ngang | 16% | 35 | 60 |
| group_15.jpg | 2048×1365 | 1.50 | ngang | 0% | 35 | 50 |
| group_16.jpg | 2048×1366 | 1.50 | ngang | 0% | 35 | 50 |
| group_17.jpg | 1440×960 | 1.50 | ngang | 0% | 35 | 50 |
| group_18.jpg | 2048×1365 | 1.50 | ngang | 0% | 35 | 50 |
| group_19.jpg | 2048×1152 | 1.78 | ngang | 16% | 35 | 50 |
| group_20.jpg | 2048×1536 | 1.33 | ngang | 11% | 50 | 50 |
| group_21.jpg | 4032×3024 | 1.33 | ngang | 11% | 100 | 50 |
| group_22.jpg | 2560×1707 | 1.50 | ngang | 0% | 35 | 50 |
| group_23.jpg | 1707×2560 | 0.67 | dọc | 56% | 40 | 50 |
| group_24.jpg | 1920×2560 | 0.75 | dọc | 50% | 80 | 50 |
| group_25.jpg | 1920×2560 | 0.75 | dọc | 50% | 60 | 50 |
| group_26.jpg | 2048×1365 | 1.50 | ngang | 0% | 35 | 50 |
| group_27.jpg | 2560×1920 | 1.33 | ngang | 11% | 50 | 50 |
| group_28.jpg | 1440×1440 | 1.00 | vuông | 33% | 70 | 50 |
| group_29.jpg | 1920×2560 | 0.75 | dọc | 50% | 85 | 50 |
| group_30.jpg | 2561×1818 | 1.41 | ngang | 6% | 35 | 50 |
| group_31.jpg | 5399×3037 | 1.78 | ngang | 16% | 35 | 50 |
| group_32.jpg | 5781×3854 | 1.50 | ngang | 0% | 35 | 50 |
| group_33.jpg | 1020×1020 | 1.00 | vuông | 33% | 20 | 50 |
| group_34.jpg | 1020×1020 | 1.00 | vuông | 33% | 100 | 50 |
| group_35.jpg | 1020×1020 | 1.00 | vuông | 33% | 100 | 50 |
| group_36.jpeg | 4096×2730 | 1.50 | ngang | 0% | 35 | 50 |
| group_37.jpg | 5191×3465 | 1.50 | ngang | 0% | 35 | 50 |
| group_38.jpeg | 3024×4032 | 0.75 | dọc | 50% | 40 | 50 |
| group_39.jpeg | 2048×1536 | 1.33 | ngang | 11% | 10 | 50 |
| group_40.jpeg | 2048×1536 | 1.33 | ngang | 11% | 20 | 50 |
| group_41.jpeg | 3024×4032 | 0.75 | dọc | 50% | 65 | 50 |
| group_42.jpeg | 4032×3024 | 1.33 | ngang | 11% | 60 | 50 |
| group_43.jpg | 2560×1920 | 1.33 | ngang | 11% | 50 | 50 |
| group_44.jpg | 1872×1403 | 1.33 | ngang | 11% | 35 | 50 |
| group_45.jpg | 2048×1536 | 1.33 | ngang | 11% | 35 | 50 |
| group_46.jpg | 1796×2556 | 0.70 | dọc | 53% | 35 | 50 |
| group_47.jpg | 2568×1926 | 1.33 | ngang | 11% | 35 | 50 |
| group_48.jpg | 2568×1926 | 1.33 | ngang | 11% | 35 | 50 |
| group_49.jpg | 949×1280 | 0.74 | dọc | 51% | 35 | 50 |
| group_50.jpg | 1924×2560 | 0.75 | dọc | 50% | 35 | 50 |
| group_51.jpg | 1080×810 | 1.33 | ngang | 11% | 35 | 50 |
| group_52.jpg | 4032×3024 | 1.33 | ngang | 11% | 35 | 50 |

### Ảnh dọc (để bạn quyết, chưa loại ảnh nào)

group_23.jpg, group_24.jpg, group_25.jpg, group_29.jpg, group_38.jpeg, group_41.jpeg, group_46.jpg, group_49.jpg, group_50.jpg. Cả 9 ảnh bị cắt 50–56% khi về 3:2; ảnh mới (46, 49, 50) là ảnh gia đình chụp dọc, đầu mọi người vẫn nằm trong khung ở focus mặc định 35%.

### Ảnh bị cắt quá 40%

Trùng đúng 9 ảnh dọc ở trên (không có ảnh ngang hay vuông nào vượt 40%: ảnh vuông cắt 33%, ảnh 16:9 cắt 16%).

Ghi chú thêm (chưa loại): `group_33` là ảnh chụp màn hình máy tính (đã chọn focus 20% để tránh thanh taskbar); `group_34`, `group_35` là ảnh selfie, mặt nằm thấp trong khung nên focus 100%; `group_1`, `group_3`, `group_13`, `group_28` là ảnh vuông cắt 33%.

## 3. Ảnh indi: chỗ dùng (áp dụng tạm, đổi ở đầu `scripts/optimize_images.py`)

| Chỗ dùng | Ảnh | Ghi chú |
|---|---|---|
| Hero + `og.jpg` | indi_1 (1536×1024, ngang) | Bản dọc 9:16 cắt 576×1024, focus ngang 15% để lấy đầu, tay và hộp quà. Ảnh gốc chỉ 1536px nên bản dọc hơi mềm trên điện thoại màn lớn. Cắt dọc này cũng loại mẩu logo ở góc dưới phải ảnh. |
| Khung vòm Hẹn gặp | 5 ảnh trong `images/round5` (round5_1..5) | Giữ màu, xuất nguyên tỉ lệ gốc 480w/960w; focus và fit từng ảnh ở `photos.json`, mục `round5`. Xem docs/design.md. |
| Nền lưới Lời cảm ơn | indi_2, 4, 5, 6, 7, 8, 9, 13 | Ô vuông 320px, đen trắng mờ bằng CSS, mỗi ảnh có focus riêng để không cắt mất đầu. Lặp lại đến đủ 30 ô. |
| Dải ảnh nền dưới bảng kính (khối thông tin) | indi_10 | Đã bỏ (khối Nhắn nhủ nay dùng nền trời sao), không còn sinh ảnh band. |
| Chưa dùng | indi_11 (ảnh mờ chụp từ sau lưng), indi_12 (ảnh chụp màn hình máy ảnh) | Chất lượng/nội dung chưa hợp làm nền, bạn quyết. |
| Dải phim | toàn bộ ảnh group (52 ảnh, 26 ảnh mỗi hàng) | Dải phim chỉ dùng ảnh group, không lẫn ảnh indi. |

## 4. Kết quả chạy `optimize_images.py`

Tổng `assets/photos/` + `og.jpg` ≈ 4.5 MB (gồm deco, nền khảm, 5 ảnh round5). Hero dọc 51 KB, hero ngang 66 / 123 KB, dải phim 52 ảnh: bộ 360w 797 KB, bộ 480w 1038 KB (chỉ tải khi dải phim gần vào màn hình, tải lần đầu ≈ 140 KB gồm font).

## 5. Ảnh deco (có màu) và nền khảm

Ảnh deco nằm ở `images/deco/` (bị ignore), đã đổi tên `deco_1..deco_4` (giữ đuôi, viết thường). Đây là chỗ có màu duy nhất trong thiệp (cụm ảnh khối Bức thư).

| Tên cũ | Tên mới | Kích thước gốc | Ghi chú |
|---|---|---|---|
| DSC04910.JPG | deco_1.jpg | 4000×6000 (dọc) | Mũ, khung bằng, chỉ tay |
| DSC04994.JPG | deco_2.jpg | 4000×6000 (dọc) | Bó hoa |
| indi_1.png | deco_3.png | 1536×1024 (ngang) | Cúi nhặt hoa và giấy khen |
| indi_2.png | deco_4.png | 1536×1024 (ngang) | Áo cử nhân, cúi nhìn xuống |

`optimize_images.py` xuất mỗi ảnh hai bản WebP **giữ màu**: `deco-N-600.webp` (rộng 600px, ~35–60 KB) và `deco-N-1600.webp` (cạnh dài 1600px, ~135–145 KB; ảnh dọc thành 1067×1600). Kích thước ghi trong `photos.json` (`deco[]`) để giữ chỗ khi tải. Thêm/đổi ảnh: sửa `images/deco/`, chạy lại script. Câu `alt` sửa trong `photos.json`, script giữ lại.

Nền khảm `mosaic-landscape.webp` (70×45 ô, 2520×1620) và `mosaic-portrait.webp` (26×45 ô, 1248×2160): ghép sẵn từ toàn bộ `images/group`, mỗi ô cắt vuông theo focus đã đặt cho dải phim, đen trắng, hơi mờ (blur 0.8) cho nhẹ file, bo góc 18% cạnh, khe 2px màu #D6DACE; ảnh lặp, thứ tự xáo theo seed cố định (hai ô liền kề trái/trên không trùng ảnh). Mỗi file ≤ 450 KB (441 / 449 KB). Thêm ảnh group chỉ cần chạy lại script.
