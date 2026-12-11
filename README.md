# Đom Đóm

Game giải đố thắp sáng bức tranh đêm bằng những lọ đom đóm. Làm bằng Cocos Creator 3.8.8 (TypeScript), chạy trên web và đóng gói thành app Android.

**Chơi thử:** https://domdom-5np.pages.dev

## Thư mục

| Thư mục | Nội dung |
|---|---|
| `cocos/DomDom/` | Dự án Cocos Creator. Code nằm trong `assets/scripts/`. |
| `cocos/DomDom/build-templates/web-mobile/` | Trang web bọc game: màn hình chờ, icon, chính sách bảo mật, service worker (chơi offline), quy tắc bộ nhớ đệm. |
| `tools/` | Script build và đưa lên server, công cụ vẽ hình và icon, bot cân bằng độ khó. |
| `design/` | Icon, ảnh bìa CH Play, tài liệu thiết kế. |
| `web/` | Các game HTML cũ (Góc Thư Giãn). |

## Build và đưa lên server

Đóng Cocos Creator rồi bấm đúp `DUA-GAME-LEN-SERVER.cmd` (Windows). Chi tiết:

- [HUONG-DAN-SU-DUNG.md](HUONG-DAN-SU-DUNG.md): build, đưa lên Cloudflare Pages, xem thống kê, đóng gói CH Play.
- [cocos-src/HUONG-DAN-COCOS.md](cocos-src/HUONG-DAN-COCOS.md): cấu trúc code, màn chơi, độ khó, hình ảnh.
