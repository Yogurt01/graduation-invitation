# Brief — Thư mời Lễ tốt nghiệp

Kết quả phỏng vấn Bước 1 (03/12/2026). Mục cuối liệt kê giả định tạm.

## Dịp và người mời
- Tên dịp: **Lễ tốt nghiệp**
- Tên hiển thị: **Nguyễn Hữu Bền**
- Dòng phụ: **Cử nhân ngành Khoa học Máy tính · Trường Đại học Khoa học Tự nhiên, ĐHQG-HCM**

## Thời gian và địa điểm
- **16:00 – 17:00, Chủ nhật 06/12/2026** (UTC+7). Không ghi lịch trình.
- File lịch: DTSTART 20261206T090000Z, DTEND 20261206T100000Z.
- Điểm hẹn: **Sảnh I**, Trường ĐH Khoa học Tự nhiên, 227 Nguyễn Văn Cừ, Quận 5, TP.HCM.
- Hướng dẫn trên thư mời: đến trường thì gọi cho {tự xưng}, {tự xưng} ra đón; ngồi chờ ở sảnh I. **Không ghi số điện thoại** (khách đã có số qua kênh nhận link).
- Gửi xe (chọn một): trong trường KHTN · TTTM Nowzone · Trường ĐH Sư phạm · Trường THPT Lê Hồng Phong.
- Trang phục: thoải mái, lịch sự.

## Ngôn ngữ
- Chỉ tiếng Việt. Bỏ bản tiếng Anh và trường `lang` (03/12/2026).

## Nhóm khách và xưng hô
| group | Lời chào mặc định | Tự xưng (`self`) | Ký tên |
|---|---|---|---|
| `thayco` | Kính gửi thầy/cô {name} | em | Em, Nguyễn Hữu Bền |
| `giadinh` | Gửi {name} | con | Nguyễn Hữu Bền |
| `banbe` | Gửi {name} | mình | Bền |
| `anhchi` (anh chị khóa trên, thêm 05/12) | Thân gửi {name} | em (gọi người nhận là "anh"/"chị" theo chữ đầu của tên) | Bền |
| `banrieng` (bạn riêng) | Gửi {given} | mình (gọi người nhận là "cậu") | Bền |
| (không id / id sai) | Thân mời bạn | mình | Nguyễn Hữu Bền |

- Cột `greeting` trong CSV ghi đè lời chào; cột tùy chọn `self` ghi đè đại từ (vd. "cháu" trong nhóm gia đình).
- Cột `note`: lời nhắn riêng, tùy chọn, tối đa 40 chữ (make_links.py cảnh báo nếu vượt), hiện chữ nghiêng nhỏ dưới lời chào, không icon, không ngoặc kép.
- `guests/<id>.json`: `{name, group, greeting, note?, self, you?, signature}`. Không chứa điện thoại/email.
- Cột tùy chọn `you` (mọi nhóm): danh xưng người nhận. Để trống thì make_links.py tự suy từ chữ đầu của tên: "thầy …"/"cô …", "bác …", "chú …"…; "gia đình …" thành "cả nhà". Không suy được thì dùng mặc định: "thầy cô" (thayco), "người nhà" (giadinh), "cậu" (banrieng).
- Nhóm `banrieng` (thêm 05/12/2026): bạn riêng, không thuộc nhóm bạn bè chung; thân thư giống `giadinh` ("… mong được đón {you} ở trường, cùng chụp vài tấm ảnh kỷ niệm."), xưng mình - cậu, ký "Bền".

## Lời mời chính (đã duyệt)
**banbe / thư mời chung** (mình):
> Mình tốt nghiệp rồi.
> Chiều Chủ nhật này, mình muốn được gặp những người đã đi cùng mình suốt mấy năm qua. Ghé trường một lúc, chụp với mình vài tấm ảnh, vậy là đủ vui.

**thayco** (em):
> Em đã hoàn thành chương trình cử nhân.
> Chiều Chủ nhật này, em rất mong được gặp {you} ở trường, để nói lời cảm ơn trực tiếp và chụp cùng nhau vài tấm ảnh.

Khi đến / cuối thư (thayco, sửa sau design-critic): "{You} đến trường thì gọi em, em ra đón ở sảnh I ạ." · "{You} có đến được không, nhắn em một tiếng ạ."

**giadinh** (con/cháu):
> {Self} tốt nghiệp rồi.
> Chiều Chủ nhật này, {self} mong được đón {you} ở trường, cùng chụp vài tấm ảnh kỷ niệm.

(Sửa 03/12: dùng cột `you`. Thư cho cả gia đình ghi name "gia đình …", you "cả nhà"; thư cho một người, vd. "bác Năm", you "bác".)

Dòng cuối thay RSVP: "Đến được hay không, nhắn {self} một tiếng là được."

## Ảnh
- Dự kiến ~27 ảnh thật; hiện có 1 ảnh tạm. Site phải đúng với >= 1 ảnh.
- Hero: file tên bắt đầu `hero`, không có thì ảnh đầu tiên theo tên.
- Dải phim: ảnh còn lại (1 ảnh thì dùng chính hero, mỗi khung đổi object-position/scale). Chia xen kẽ: ảnh lẻ hàng 1, ảnh chẵn hàng 2.
- Không chú thích; chỉ số khung kiểu phim (in mờ) để trang trí.
- Biến thể: 320w (dải phim), 480w, 960w WebP; dải phim lazy-load.

## Hình ảnh và màu
- Cinematic / vintage, ảnh đen trắng bằng CSS filter, dải phim 2 hàng chạy ngược chiều, ưu tiên mobile.
- Màu nhấn: **rượu vang đỏ** (`#7A1F2B` trên nền giấy ngà; tông sáng `#C96B78` nếu cần chữ trên nền tối).

## Nhạc nền
- Có. Nút bật/tắt nhỏ, cố định, >= 44px, **không tự phát**, `preload="none"`, phát lặp, fade khi tắt.
- File đặt trong `assets/audio/`. Chưa có file thì nút tự ẩn.

## RSVP
- Không có. Thay bằng một dòng nhắn nhẹ (xem trên).

## Giả định tạm
- Cổng vào: cổng chính 227 Nguyễn Văn Cừ.
- Bài nhạc: chưa chọn; gợi ý piano/jazz không lời, người dùng tự đảm bảo quyền dùng, `.m4a`/`.mp3` < 1.5MB.
- Tự xưng nhóm `giadinh` mặc định "con".
- Năm học / số năm không ghi (tránh sai).
- BASE_URL: `https://yogurt01.github.io/<repo>/`, sửa sau khi tạo repo.


## Thư theo nhóm (05/12)

Nội dung thư dài nằm ở `letters.json` (không còn trong `js/main.js`): mẫu `banbe` (dùng chung cho `banrieng`), `anhchi`, `giadinh`, `thayco` và `tri_an` (chung cho mọi khách). Placeholder `{addr}`, `{you}`, `{self}`; đứng đầu câu thì tự viết hoa chữ đầu. Cột `name` của nhóm `anhchi` ghi dạng "anh …" / "chị …".
