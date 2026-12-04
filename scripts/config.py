"""Cấu hình chung cho các script. Sửa BASE_URL sau khi biết URL GitHub Pages
(dạng https://<user>.github.io/<repo>/ — có dấu / ở cuối), rồi chạy:
    python3 scripts/make_links.py
make_links.py sẽ cập nhật luôn og:url / og:image trong index.html.
"""
BASE_URL = "https://yogurt01.github.io/graduation-invitation/"

# Sự kiện (dùng cho invitation.ics và link Google Calendar)
TITLE = "Lễ tốt nghiệp · Nguyễn Hữu Bền"
START_UTC = "20261206T090000Z"   # 16:00 giờ Việt Nam
END_UTC = "20261206T100000Z"     # 17:00 giờ Việt Nam
START_LOCAL = "20261206T160000"
END_LOCAL = "20261206T170000"
TZ = "Asia/Ho_Chi_Minh"
PLACE = "Sảnh I, Trường Đại học Khoa học Tự nhiên, 227 Nguyễn Văn Cừ, Quận 5, TP.HCM"
MAP_QUERY = "Trường Đại học Khoa học Tự nhiên, 227 Nguyễn Văn Cừ, Quận 5, TP.HCM"
DETAILS = (
    "Đến trường thì gọi để được ra đón; ngồi chờ ở sảnh I. "
    "Gửi xe: trong trường KHTN, TTTM Nowzone, Trường ĐH Sư phạm hoặc Trường THPT Lê Hồng Phong. "
    "Trang phục thoải mái, lịch sự."
)

# Nhóm khách: lời chào mặc định (khi cột greeting để trống) và đại từ tự xưng.
# {name} = cả cột name, {given} = tên gọi (chữ cuối, vd. "Lâm Gia Minh" -> "Minh")
GROUPS = {
    "thayco":  {"greeting": "Kính gửi {name}", "self": "em",   "signature": "Em, Nguyễn Hữu Bền"},
    "giadinh": {"greeting": "Gửi {name}",      "self": "con",  "signature": "Nguyễn Hữu Bền"},
    "banbe":   {"greeting": "Gửi {given}",      "self": "mình", "signature": "Bền"},
    "banrieng": {"greeting": "Gửi {given}",     "self": "mình", "signature": "Bền"},  # bạn riêng: mình - cậu
}
NOTE_MAX_WORDS = 40
