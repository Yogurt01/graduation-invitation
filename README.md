# Thư mời Lễ tốt nghiệp

Site tĩnh (HTML/CSS/JS thuần) cho GitHub Pages. Script trong `scripts/` chỉ là công cụ, cần `python3` + Pillow.

## Thêm / thay ảnh
Thả ảnh (JPG/PNG/WebP) vào `assets/photos-src/` (thư mục này không lên git). Ảnh tên bắt đầu bằng `hero` sẽ làm ảnh nền; không có thì lấy ảnh đầu tiên theo tên. Rồi chạy:
```
python3 scripts/optimize_images.py
```
Muốn đổi chỗ cắt ảnh: sửa `focus` (dọc, %) / `focusX` (ngang, %) trong `assets/photos/photos.json` rồi chạy lại lệnh trên. Nhạc nền: xem mục "Nhạc nền".

## Nhạc nền
1. Thả một file nhạc (mp3, wav, m4a, aac, ogg, flac) vào `assets/audio/`. Chỉ dùng nhạc có giấy phép cho phép; ghi nguồn và tên tác giả ở đây (hoặc ở cuối trang) nếu giấy phép yêu cầu.
2. Chạy `python3 scripts/make_audio.py` (cần `ffmpeg`; thiếu thì script báo cách cài). Nhiều file thì chọn bằng `--src ten-file`. Script chuẩn hóa âm lượng khoảng -20 LUFS, fade in 2s, fade out 3s (vòng lặp không giật), xuất `assets/audio/bgm.m4a` (AAC 96 kbps; quá 1.5 MB thì cắt còn 120s) và ghi `"audio"` vào `assets/photos/photos.json`.
3. Chỉ `bgm.m4a` được commit; file gốc nằm trong `.gitignore` (`assets/audio/*`).

Trên trang: nhạc không tải trước, chỉ bắt đầu khi khách chạm phong bì (hoặc "Bỏ qua"), tăng dần 0 đến 0.35 trong 3s, lặp lại. Mở thư hoặc ảnh thì nhỏ còn 0.2. Khách tắt nhạc bằng nút tròn góc dưới phải thì lần sau không tự phát (nhớ trong `localStorage`). Không có `bgm.m4a` thì nút nhạc ẩn.

## Thêm khách và sinh link
```
cp guests.sample.csv guests.csv        # lần đầu: xóa 5 dòng mẫu, điền khách thật (guests.csv không lên git)
python3 scripts/make_links.py --prune  # sinh guests/<id>.json + links.csv, xóa file khách mẫu
```
Cột: `name, group (thayco|giadinh|anhchi|banbe|banrieng), greeting, note (≤ 40 chữ), id (để trống), self, you`. Cột `you` là danh xưng người nhận, vd. thầy, cô, bác, cả nhà. Để trống thì tự suy từ chữ đầu của tên ("gia đình …" thành "cả nhà"). Cột `memory` (`yes`|`no`, mặc định `no`): `yes` thì link có thêm `&memory=yogurt01` và khách thấy dải phim "Một vài khung hình"; không có tham số này (hoặc giá trị khác) thì khối bị gỡ khỏi trang, không tải ảnh dải phim. Đây chỉ là ẩn, không phải bảo mật: ai biết tham số vẫn xem được, và các file ảnh dải phim vẫn nằm công khai trong repo. Cột khác (phone, email…) bị bỏ qua. Chạy lại bao nhiêu lần cũng được, id đã có không đổi. Link gửi khách nằm trong `links.csv`.

## Deploy
Sửa `BASE_URL` trong `scripts/config.py` thành `https://<user>.github.io/<repo>/`, chạy lại `make_links.py`, rồi:
```
git add -A && git commit -m "Cập nhật thư mời" && git push
```
GitHub → Settings → Pages → Deploy from a branch → `main` / `(root)`.

## Kiểm tra
`python3 scripts/check_contrast.py` — tương phản chữ trên ảnh hero (kể cả trường hợp ảnh trắng tuyệt đối).
