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
PLACE = "HCMUS – Trường ĐH Khoa học Tự nhiên, 227 Nguyễn Văn Cừ, Quận 5, TP.HCM"
MAP_QUERY = "Trường Đại học Khoa học Tự nhiên, 227 Nguyễn Văn Cừ, Quận 5, TP.HCM"
DETAILS = (
    "Đến cổng trường thì gọi để được ra đón. "
    "Gửi xe: trong trường KHTN, TTTM Nowzone, Trường ĐH Sư phạm hoặc Trường THPT Lê Hồng Phong. "
    "Trang phục thoải mái, lịch sự."
)

# Nhóm khách: lời chào mặc định (khi cột greeting để trống) và đại từ tự xưng.
# {name} = cả cột name, {given} = tên gọi (chữ cuối, vd. "Lâm Gia Minh" -> "Minh")
# addr = cách gọi khách ở hero (cột addr trong CSV; để trống thì dùng mặc định này),
# invite = chữ in nhỏ phía trên cách gọi ("Thân mời," / "Kính mời," với thầy cô)
GROUPS = {
    "thayco":  {"greeting": "Kính gửi {name}", "self": "em",   "signature": "Em, Nguyễn Hữu Bền", "addr": "{name}",     "invite": "Kính mời,"},
    "giadinh": {"greeting": "Gửi {name}",      "self": "con",  "signature": "Nguyễn Hữu Bền",      "addr": "{name}",     "invite": "Thân mời,"},
    "banbe":   {"greeting": "Gửi {given}",      "self": "mình", "signature": "Bền",                 "addr": "bạn {name}", "invite": "Thân mời,"},
    "anhchi":  {"greeting": "Thân gửi {name}", "self": "em",   "signature": "Bền",                 "addr": "{name}",     "invite": "Thân mời,"},  # name ghi dạng "anh ..." / "chị ..."
    "banrieng": {"greeting": "Gửi {given}",     "self": "mình", "signature": "Bền",                 "addr": "bạn {name}", "invite": "Thân mời,"},  # bạn riêng: mình - cậu
    # Nhóm Homestay76: tiếng gọi lấy từ cột self/you của từng khách (mình - An, tui - bà, mình - cả nhóm), mặc định "mình"
    "homestay76": {"greeting": "Gửi {given}",  "self": "mình", "signature": "Bền",                 "addr": "bạn {name}", "invite": "Thân mời,"},
    # Bạn cùng khóa K22 (lớp, đội sinh viên tình nguyện): mình - cậu; lời nhắn riêng đứng ngay sau lời chào (mẫu "k22" trong letters.json)
    "k22":      {"greeting": "Gửi {given}",     "self": "mình", "you": "cậu", "signature": "Bền", "addr": "bạn {name}", "invite": "Thân mời,"},
    # Bạn thân lâu năm (khách đặc biệt): mình - cậu, cách hoạt động như k22 (mẫu "buddy" trong letters.json)
    "buddy":    {"greeting": "Gửi {given}",     "self": "mình", "you": "cậu", "signature": "Bền", "addr": "bạn {name}", "invite": "Thân mời,"},
    # Khách đặc biệt (một người): như buddy, riêng chân trang sau buổi lễ có thêm "đã đến" (mẫu "special" trong letters.json)
    "special":  {"greeting": "Gửi {given}",     "self": "mình", "you": "cậu", "signature": "Bền", "addr": "bạn {name}", "invite": "Thân mời,"},
    # Ba mẹ: con - ba mẹ, thư viết trọn trong mẫu "bame" (không dùng cột note); id sinh ra dạng bame-xxxx (id_prefix)
    "bame":     {"greeting": "Gửi {name}",      "self": "con", "you": "ba mẹ", "signature": "Bền", "addr": "ba mẹ", "invite": "Kính mời,", "id_prefix": "bame"},
}
DEFAULT_GROUP = {"greeting": "Gửi {name}", "self": "mình", "signature": "Nguyễn Hữu Bền", "addr": "bạn {name}", "invite": "Thân mời,"}
NOTE_MAX_WORDS = 40
NOTE_MAX_WORDS_BY_GROUP = {"homestay76": 120, "k22": 120, "buddy": 120, "special": 120, "anhchi": 120}   # nhóm có lời nhắn dài hơn; nhóm khác dùng NOTE_MAX_WORDS
