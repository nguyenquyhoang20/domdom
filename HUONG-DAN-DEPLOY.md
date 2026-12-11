# Góc Thư Giãn – Hướng dẫn đưa lên server và CH Play

> Tài liệu này dành cho các game HTML cũ trong thư mục `web\`. **Game Đom Đóm (Cocos) dùng `HUONG-DAN-SU-DUNG.md`.**

## Cấu trúc dự án

```
D:\game
├─ web\                      ← TOÀN BỘ thư mục này là thứ được đưa lên server
│  ├─ index.html             menu chọn game
│  ├─ theu-len\index.html    game Thêu Len
│  ├─ don-phong\index.html   game Dọn Phòng Nhỏ
│  ├─ manifest.webmanifest   khai báo PWA (tên app, icon, màu)
│  ├─ sw.js                  service worker – cho chơi offline
│  ├─ privacy.html           chính sách quyền riêng tư (CH Play bắt buộc)
│  └─ icons\                 icon 192/512 + maskable
├─ tools\
│  ├─ serve.ps1              server chạy thử local
│  └─ make-icons.ps1         vẽ lại icon
└─ HUONG-DAN-DEPLOY.md
```

Không cần build: đây là HTML/JS thuần, đưa nguyên thư mục `web` lên là chạy.

## 1. Chạy thử trên máy

```powershell
powershell -ExecutionPolicy Bypass -File D:\game\tools\serve.ps1
```

Mở http://localhost:8080 . Nhấn Ctrl+C để tắt.

## 2. Đưa lên server (HTTPS – bắt buộc cho PWA và CH Play)

Cách dễ nhất, không cần cài gì: **Netlify Drop**

1. Vào https://app.netlify.com/drop , đăng nhập/đăng ký (miễn phí).
2. Kéo thả **thư mục `D:\game\web`** vào trang.
3. Nhận địa chỉ dạng `https://ten-gi-do.netlify.app`. Có thể đổi tên trong *Site configuration → Change site name*.
4. Mỗi lần sửa game: tăng `VERSION` trong `web\sw.js` (v1 → v2…), rồi vào *Deploys* kéo thả lại thư mục `web`.

Lựa chọn khác: Cloudflare Pages (cũng có kéo thả), GitHub Pages (cần git), hoặc VPS riêng có HTTPS.

## 3. Đóng gói file .aab cho CH Play (PWABuilder – không cần Android Studio)

1. Vào https://www.pwabuilder.com , dán địa chỉ HTTPS ở bước 2, bấm *Start*.
2. Chọn *Package for stores → Android → Generate Package* và điền:
   - **Package ID**: ví dụ `com.tencuaban.gocthugian`. **Không đổi được sau khi lên Play.**
   - App name: `Góc Thư Giãn`, version code 1, version name 1.0.0.
   - Signing key: *Create new*.
3. Tải file zip về và giải nén. Bên trong có:
   - `*.aab` → file nộp lên CH Play.
   - `*.apk` → cài thử trực tiếp lên điện thoại Android.
   - `signing.keystore` + `signing-key-info.txt` → **CẤT GIỮ CẨN THẬN, đừng chia sẻ, đừng làm mất.** Mất là không cập nhật được app.
   - `assetlinks.json` → xem bước 4.

## 4. Gắn app với website (Digital Asset Links)

Nếu thiếu bước này, app sẽ hiện thanh địa chỉ trình duyệt ở trên cùng.

1. Tạo thư mục `D:\game\web\.well-known\` và chép `assetlinks.json` vào đó.
2. Deploy lại (bước 2.4). Kiểm tra mở được `https://<site>/.well-known/assetlinks.json`.
3. Sau khi tải lên Play Console: vào *Test and release → App integrity → App signing*, copy **SHA-256** của *App signing key*. Thêm giá trị đó vào mảng `sha256_cert_fingerprints` trong `assetlinks.json`, giữ cả giá trị cũ, rồi deploy lại.

## 5. Google Play Console

1. Đăng ký tài khoản nhà phát triển: https://play.google.com/console (phí **25 USD một lần**, phải xác minh danh tính).
2. *Create app* → tên, ngôn ngữ mặc định tiếng Việt, loại **Game**, miễn phí.
3. Điền các mục bắt buộc:
   - **Privacy policy**: `https://<site>/privacy.html`. Nhớ sửa dòng email liên hệ trong `privacy.html` trước.
   - **Data safety**: không thu thập dữ liệu, không chia sẻ dữ liệu.
   - **Ads**: không có quảng cáo.
   - **Content rating**: làm bảng câu hỏi IARC (game không bạo lực → thường xếp mọi lứa tuổi).
   - **Target audience**: nếu chọn có trẻ em dưới 13 tuổi thì phải theo chính sách *Families*. Chọn 13+ cho đơn giản nếu phù hợp.
   - **Store listing**: icon 512×512 (`web\icons\icon-512.png`), ảnh bìa 1024×500, ít nhất 2 ảnh chụp màn hình điện thoại, mô tả ngắn và mô tả đầy đủ.
4. **Tài khoản cá nhân mới:** Google yêu cầu chạy *Closed testing* với ít nhất **12 người thử trong 14 ngày liên tục** rồi mới được xin lên *Production*. Hãy kiểm tra lại yêu cầu hiện hành trong Play Console.
5. Tải file `.aab` lên track *Closed testing* → mời tester → sau 14 ngày *Apply for production* → gửi duyệt.

## Cập nhật sau khi đã lên Play

- **Sửa game, nội dung:** chỉ cần sửa file trong `web`, tăng `VERSION` trong `sw.js`, rồi deploy lại website. App trên điện thoại tự cập nhật, **không cần nộp lại .aab**.
- **Đổi tên app, icon, package:** tạo gói mới trên PWABuilder bằng **cùng keystore cũ**, tăng version code, rồi tải `.aab` mới lên.

## Lưu ý

- Lần mở app đầu tiên cần có mạng. Từ lần sau chơi được offline.
- Nếu muốn app chạy hoàn toàn không cần server, có thể đổi sang đóng gói bằng Capacitor. Cách này cần cài Node.js và Android Studio.
