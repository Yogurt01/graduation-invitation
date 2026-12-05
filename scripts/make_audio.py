#!/usr/bin/env python3
"""Nhạc gốc trong assets/audio/  ->  assets/audio/bgm.m4a (AAC 96 kbps) dùng làm nhạc nền.

Dùng:
    python3 scripts/make_audio.py                 # tự tìm file nhạc gốc duy nhất trong assets/audio/
    python3 scripts/make_audio.py --src ten-file.mp3

Việc làm (cần ffmpeg):
  - chuẩn hóa âm lượng loudnorm về khoảng -20 LUFS (đo 2 lượt cho chính xác)
  - fade in 2s, fade out 3s ở cuối để vòng lặp không giật
  - xuất AAC 96 kbps; nếu > 1.5 MB thì cắt còn 120s (vẫn có fade out)
  - ghi "audio" vào assets/photos/photos.json để trang biết có nhạc (không có thì nút nhạc ẩn)
File gốc KHÔNG commit (assets/audio/* nằm trong .gitignore, chỉ bgm.m4a được commit).
Chỉ dùng nhạc có giấy phép phù hợp; ghi nguồn nếu giấy phép yêu cầu (xem README).
"""
import argparse
import json
import shutil
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
AUDIO = ROOT / "assets/audio"
OUT = AUDIO / "bgm.m4a"
MANIFEST = ROOT / "assets/photos/photos.json"
EXTS = {".mp3", ".wav", ".m4a", ".aac", ".ogg", ".flac", ".opus"}
LUFS, TP, LRA = -20, -2, 11
FADE_IN, FADE_OUT = 2, 3
MAX_BYTES = int(1.5 * 1024 * 1024)
CUT_SECONDS = 120
BITRATE = "96k"


def need_ffmpeg():
    if shutil.which("ffmpeg") and shutil.which("ffprobe"):
        return
    sys.exit(
        "Không thấy ffmpeg/ffprobe. Cài ffmpeg rồi chạy lại:\n"
        "  Ubuntu/Debian: sudo apt install ffmpeg\n"
        "  macOS:         brew install ffmpeg\n"
        "  Windows:       winget install ffmpeg   (hoặc tải từ https://ffmpeg.org/download.html)"
    )


def duration(path):
    r = subprocess.run(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "default=nw=1:nk=1", str(path)],
        capture_output=True, text=True, check=True,
    )
    return float(r.stdout.strip())


def measure(src, limit):
    """Lượt 1 của loudnorm: đo số liệu của file (trong phần sẽ dùng)."""
    cmd = ["ffmpeg", "-hide_banner", "-nostats", "-i", str(src)]
    if limit:
        cmd += ["-t", str(limit)]
    cmd += ["-af", f"loudnorm=I={LUFS}:TP={TP}:LRA={LRA}:print_format=json", "-f", "null", "-"]
    r = subprocess.run(cmd, capture_output=True, text=True)
    text = r.stderr
    start = text.rfind("{")
    end = text.rfind("}")
    if r.returncode != 0 or start < 0:
        sys.exit("ffmpeg đo âm lượng lỗi:\n" + text[-800:])
    return json.loads(text[start:end + 1])


def encode(src, dur, limit):
    m = measure(src, limit)
    length = min(dur, limit) if limit else dur
    ln = (
        f"loudnorm=I={LUFS}:TP={TP}:LRA={LRA}:measured_I={m['input_i']}:measured_TP={m['input_tp']}"
        f":measured_LRA={m['input_lra']}:measured_thresh={m['input_thresh']}:offset={m['target_offset']}:linear=true"
    )
    fx = f"{ln},afade=t=in:st=0:d={FADE_IN},afade=t=out:st={max(0, length - FADE_OUT):.3f}:d={FADE_OUT}"
    cmd = ["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", "-i", str(src)]
    if limit:
        cmd += ["-t", str(limit)]
    cmd += ["-vn", "-af", fx, "-ar", "44100", "-c:a", "aac", "-b:a", BITRATE, "-movflags", "+faststart", str(OUT)]
    subprocess.run(cmd, check=True)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--src", help="tên file nhạc gốc trong assets/audio/ (bắt buộc khi có nhiều file)")
    args = ap.parse_args()
    need_ffmpeg()

    if args.src:
        src = AUDIO / args.src
        if not src.is_file():
            sys.exit(f"Không thấy {src}")
    else:
        found = sorted(p for p in AUDIO.glob("*") if p.suffix.lower() in EXTS and p.name != OUT.name)
        if not found:
            sys.exit("Không có file nhạc gốc trong assets/audio/ (mp3/wav/m4a/aac/ogg/flac). Thả file vào rồi chạy lại.")
        if len(found) > 1:
            sys.exit("Có nhiều file nhạc, chọn một bằng --src:\n  " + "\n  ".join(p.name for p in found))
        src = found[0]

    dur = duration(src)
    print(f"Nguồn: {src.name} ({dur:.1f}s, {src.stat().st_size / 1024 / 1024:.2f} MB)")
    encode(src, dur, None)
    if OUT.stat().st_size > MAX_BYTES and dur > CUT_SECONDS:
        print(f"File {OUT.stat().st_size / 1024 / 1024:.2f} MB > 1.5 MB -> cắt còn {CUT_SECONDS}s (vẫn có fade out)")
        encode(src, dur, CUT_SECONDS)

    size = OUT.stat().st_size
    print(f"Đã ghi {OUT.relative_to(ROOT)}: {size / 1024:.0f} KB ({size / 1024 / 1024:.2f} MB), {duration(OUT):.1f}s, AAC {BITRATE}")
    if size > MAX_BYTES:
        print("CẢNH BÁO: vẫn > 1.5 MB, nên cắt ngắn hơn.")

    if MANIFEST.exists():
        d = json.loads(MANIFEST.read_text(encoding="utf-8"))
        d["audio"] = OUT.relative_to(ROOT).as_posix()
        MANIFEST.write_text(json.dumps(d, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        print("Đã ghi \"audio\" vào assets/photos/photos.json")
    else:
        print("Chưa có assets/photos/photos.json: chạy scripts/optimize_images.py (nó cũng ghi \"audio\" khi có bgm.m4a).")


if __name__ == "__main__":
    main()
