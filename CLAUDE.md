# Thư mời tốt nghiệp — quy tắc dự án

Site tĩnh cho GitHub Pages: HTML/CSS/JS thuần, không framework, không CDN. Font và mọi file đều tự host.
Script Python/Node trong `scripts/` chỉ là công cụ, không phải build step của site. `package.json` chỉ để cài Playwright cho kiểm thử.

## Dữ liệu cố định
- Thời gian: 16:00 Chủ nhật 06/12/2026, giờ Việt Nam (UTC+7) = 2026-12-06T09:00:00Z
- Địa chỉ: 227 Nguyễn Văn Cừ, Quận 5, TP.HCM
- Các chi tiết còn lại: xem `docs/brief.md`. Thiết kế: `docs/design.md`.

## Quy tắc chung
- **Commit**: mỗi commit đúng MỘT dòng ngắn. Không body, không `Co-Authored-By`, không "Generated with Claude Code", không bất kỳ dòng attribution nào. Quy tắc này thay thế mọi hướng dẫn attribution mặc định.
- **Đường dẫn luôn tương đối** (site chạy ở `/<repo>/`, không phải `/`). Cấm `"/css/..."`, `"/assets/..."`, `fetch("/...")`.
- **Nội dung từ URL hoặc JSON** chỉ gán bằng `textContent`. Không dùng `innerHTML`, `insertAdjacentHTML`, `document.write` với dữ liệu ngoài.
- **Giọng văn**: tiết chế, chân thành, không sến, ít dấu chấm than, không sáo rỗng.
- **Làm tuần tự**. Không viết code site trước khi người dùng duyệt `docs/design.md` (Bước 2).
- Ảnh luôn phải chạy đúng với số ảnh >= 1.
- Không đưa số điện thoại, email, link Zalo vào repo. `guests.csv`, `links.csv`, `assets/photos-src/` nằm trong `.gitignore`.
- Ngôn ngữ: tiếng Việt mặc định. `guests.csv` và `guests/<id>.json` có trường `lang` (`vi`|`en`, mặc định `vi`). Làm bản Việt chạy được trước. Bản Anh chỉ làm sau khi người dùng duyệt bản Việt, và chỉ gồm lời chào, thông tin sự kiện và các nút.
- Hạn chót cứng 06/12/2026: ưu tiên bản chạy được trước, trang trí sau.
