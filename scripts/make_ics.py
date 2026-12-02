#!/usr/bin/env python3
"""Sinh invitation.ics (UTC, 2 lời nhắc: trước 1 ngày và 2 giờ) và in link Google Calendar.
Chỉ cần chạy lại nếu đổi giờ/địa điểm trong scripts/config.py."""
import sys
from pathlib import Path
from urllib.parse import quote

sys.path.insert(0, str(Path(__file__).resolve().parent))
import config as C  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent


def esc(s):
    return s.replace("\\", "\\\\").replace(";", "\\;").replace(",", "\\,").replace("\n", "\\n")


def fold(line):
    """Gấp dòng ở 75 octet UTF-8, không cắt giữa ký tự nhiều byte (RFC 5545 §3.1)."""
    out, cur, size = [], "", 0
    for ch in line:
        n = len(ch.encode("utf-8"))
        limit = 75 if not out else 74  # dòng tiếp theo có 1 khoảng trắng đầu
        if size + n > limit:
            out.append(cur)
            cur, size = ch, n
        else:
            cur += ch
            size += n
    out.append(cur)
    return "\r\n ".join(out)


def main():
    lines = [
        "BEGIN:VCALENDAR",
        "VERSION:2.0",
        "PRODID:-//thu-moi-tot-nghiep//VI",
        "CALSCALE:GREGORIAN",
        "METHOD:PUBLISH",
        "BEGIN:VEVENT",
        "UID:le-tot-nghiep-20261206@thu-moi",
        "DTSTAMP:20261203T000000Z",
        f"DTSTART:{C.START_UTC}",
        f"DTEND:{C.END_UTC}",
        f"SUMMARY:{esc(C.TITLE)}",
        f"LOCATION:{esc(C.PLACE)}",
        f"DESCRIPTION:{esc(C.DETAILS)}",
        "BEGIN:VALARM",
        "ACTION:DISPLAY",
        f"DESCRIPTION:{esc('Ngày mai: ' + C.TITLE)}",
        "TRIGGER:-P1D",
        "END:VALARM",
        "BEGIN:VALARM",
        "ACTION:DISPLAY",
        f"DESCRIPTION:{esc('2 giờ nữa: ' + C.TITLE)}",
        "TRIGGER:-PT2H",
        "END:VALARM",
        "END:VEVENT",
        "END:VCALENDAR",
    ]
    data = "\r\n".join(fold(l) for l in lines) + "\r\n"
    (ROOT / "invitation.ics").write_bytes(data.encode("utf-8"))
    print("Đã ghi invitation.ics")

    gcal = (
        "https://calendar.google.com/calendar/render?action=TEMPLATE"
        f"&text={quote(C.TITLE)}"
        f"&dates={C.START_LOCAL}/{C.END_LOCAL}"
        f"&ctz={quote(C.TZ, safe='')}"
        f"&location={quote(C.PLACE)}"
        f"&details={quote(C.DETAILS)}"
    )
    maps = "https://www.google.com/maps/search/?api=1&query=" + quote(C.MAP_QUERY)
    print("Google Calendar:", gcal)
    print("Chỉ đường:", maps)


if __name__ == "__main__":
    main()
