# Đom Đóm – Hướng dẫn sử dụng

**Link game:** https://domdom-5np.pages.dev
**Trang bảo mật (nộp CH Play):** https://domdom-5np.pages.dev/privacy
**Quản lý server:** https://dash.cloudflare.com → *Workers & Pages* → **domdom**

Game chạy hoàn toàn trên điện thoại người chơi. Server (Cloudflare Pages, gói miễn phí) chỉ phát file, nên đông người vào cùng lúc cũng không chậm. Tiến trình chơi lưu ngay trên máy của từng người.

---

## 1. Sửa game rồi đưa bản mới lên server

1. Mở dự án `D:\game\cocos\DomDom` bằng Cocos Creator 3.8.8 và sửa game. Code nằm trong `assets/scripts`; chi tiết ở `cocos-src/HUONG-DAN-COCOS.md`.
2. **Đóng hẳn Cocos Creator.** Khi editor đang mở thì không build được.
3. **Bấm đúp file `D:\game\DUA-GAME-LEN-SERVER.cmd`.** Nó tự làm 2 việc, mất khoảng 1–2 phút:
   - `1/2 Build game`: tạo bản web trong `cocos\DomDom\build\web-mobile`, khoảng 3 MB.
   - `2/2 Dua len Cloudflare`: đưa bản đó lên server. Chỉ file nào thay đổi mới được tải lên.
4. Khi thấy dòng xanh `Xong. Link game: https://domdom-5np.pages.dev` thì bấm phím bất kỳ để đóng cửa sổ.

**Người chơi nhận bản mới thế nào:** lần tới mở game, điện thoại tải bản mới, kể cả bản app trên CH Play. Không cần nộp lại app. Ai đang mở game thì phải tắt hẳn rồi mở lại.

Muốn chạy từng bước bằng lệnh:

```powershell
powershell -ExecutionPolicy Bypass -File D:\game\tools\build-domdom.ps1
powershell -ExecutionPolicy Bypass -File D:\game\tools\deploy-cloudflare.ps1
```

### Khi có lỗi (chữ đỏ hoặc vàng trong cửa sổ)

| Thông báo | Cách xử lý |
|---|---|
| `Cocos Creator dang mo` | Đóng editor rồi bấm đúp lại file. |
| `Build loi (ma ...)` | Mở file log được ghi ngay sau thông báo. Thường là lỗi code: mở editor, xem tab Console. |
| `Chua dang nhap Cloudflare tren may nay` | Chạy lệnh dưới đây. Trình duyệt sẽ mở trang Cloudflare: đăng nhập rồi bấm **Allow**. Lệnh chỉ xin quyền xem tài khoản và quản lý Pages. |
| Cửa sổ báo xong nhưng web vẫn là bản cũ | Đợi 1–2 phút rồi tắt hẳn game, mở lại. |

```powershell
powershell -ExecutionPolicy Bypass -File D:\game\tools\deploy-cloudflare.ps1 -Login
```

Nếu có lỗi thì server vẫn giữ nguyên bản cũ, người chơi không bị ảnh hưởng.

## 2. Quay lại bản cũ (khi bản mới bị lỗi)

Dashboard Cloudflare → *Workers & Pages* → **domdom** → tab **Deployments** → ở bản muốn quay lại, bấm **⋯ → Rollback to this deployment**. Có tác dụng ngay, không cần build lại.

Mỗi bản cũng có link riêng để thử, dạng `https://<mã>.domdom-5np.pages.dev`. Link này được in ra sau mỗi lần đưa lên.

## 3. Xem người truy cập (Web Analytics)

Dashboard Cloudflare → *Workers & Pages* → **domdom** → tab **Metrics** → **View Web Analytics**.

- **Visits / Page views:** số lượt mở game. Mỗi lần mở game, hoặc mở trang bảo mật, tính là một lượt.
- **Countries, Devices, Browsers, OS:** người chơi ở đâu, dùng máy gì.
- **Referers:** người chơi đến từ đâu, ví dụ link bạn chia sẻ trên Facebook hay Zalo.
- **Core Web Vitals:** tốc độ tải trang thực tế trên máy người chơi.

Số liệu hiện sau vài phút. Lượt chơi qua app CH Play cũng được đếm, vì app mở chính trang web này. Người dùng trình chặn quảng cáo có thể không được đếm. Thống kê không dùng cookie và không theo dõi từng người. Trang bảo mật đã ghi rõ điều này, nếu tắt thống kê thì sửa lại câu đó trong `cocos/DomDom/build-templates/web-mobile/privacy.html`.

Thống kê này không cho biết diễn biến trong game, ví dụ bao nhiêu người qua Màn 3. Muốn có số liệu đó thì cần thêm phần ghi sự kiện trong game.

## 4. Chơi thử trên điện thoại

Mở link game bằng Chrome (Android) hoặc Safari (iPhone):

- [ ] Màn mở đầu có logo, bấm **Chơi ngay** vào màn hướng dẫn.
- [ ] **Âm thanh:** có tiếng sau lần chạm đầu tiên (trình duyệt không cho tự phát trước đó). Vào **Cài đặt** thử tắt và bật nhạc nền.
- [ ] **Thêm ra màn hình chính:** trên Chrome bấm ⋮ → *Thêm vào màn hình chính* / *Cài đặt ứng dụng*. Trên Safari bấm Chia sẻ → *Thêm vào MH chính*.
- [ ] **Offline:** mở game, đợi khoảng 10 giây, bật chế độ máy bay, tắt hẳn game rồi mở lại từ icon. Game vẫn phải chạy.
- [ ] Chơi qua vài màn, tắt game rồi mở lại: tiến trình còn nguyên.

Muốn chơi lại từ đầu như người mới: xoá dữ liệu trang web của `domdom-5np.pages.dev` trong cài đặt trình duyệt.

## 5. Đóng gói app cho CH Play (PWABuilder)

**Trước khi đóng gói, hãy chốt địa chỉ web.** App Android gắn với tên miền: nếu sau này đổi từ `domdom-5np.pages.dev` sang tên miền riêng thì phải làm lại app. Muốn dùng tên miền riêng, gắn nó trước ở *domdom → Custom domains*.

1. Vào https://www.pwabuilder.com, dán link game, bấm *Start*.
2. Chọn *Package for stores → Android → Generate Package* rồi điền:
   - **Package ID**, ví dụ `com.tencuaban.domdom`. **Không đổi được sau khi đã lên Play.**
   - App name `Đom Đóm`, version code 1, version name 1.0.0.
   - Signing key: *Create new*.
3. Tải file zip về và giải nén. Bên trong có:
   - `*.aab`: file nộp lên CH Play.
   - `*.apk`: cài thử thẳng lên điện thoại Android.
   - `signing.keystore` và `signing-key-info.txt`: **cất giữ cẩn thận, đừng chia sẻ, đừng làm mất.** Mất là không cập nhật được app nữa.
   - `assetlinks.json`: chép vào `D:\game\cocos\DomDom\build-templates\web-mobile\.well-known\assetlinks.json`, rồi bấm đúp `DUA-GAME-LEN-SERVER.cmd`. Kiểm tra mở được `https://domdom-5np.pages.dev/.well-known/assetlinks.json`. Thiếu file này thì app hiện thanh địa chỉ trình duyệt ở trên cùng.
4. Sau khi tải `.aab` lên Play Console: vào *Test and release → App integrity → App signing*, copy **SHA-256** của *App signing key*. Thêm giá trị đó vào mảng `sha256_cert_fingerprints` trong `assetlinks.json`, giữ nguyên giá trị cũ, rồi đưa lên server lại.

Icon và ảnh bìa cho trang CH Play nằm trong `D:\game\design\icon\`: `play-icon-512.png` và `feature-graphic.jpg`.

## 6. Google Play Console

1. Đăng ký tài khoản nhà phát triển tại https://play.google.com/console (phí 25 USD một lần, phải xác minh danh tính).
2. *Create app*: ngôn ngữ mặc định tiếng Việt, loại **Game**, miễn phí.
3. Các mục bắt buộc:
   - **Privacy policy:** `https://domdom-5np.pages.dev/privacy`
   - **Data safety:** game không có tài khoản và không hỏi thông tin cá nhân, nhưng có gửi **số liệu thống kê lượt xem và tốc độ tải** về Cloudflare Web Analytics. Hãy khai đúng phần này: không chia sẻ cho bên khác, không gắn với danh tính, dùng cho phân tích. Đọc kỹ từng câu hỏi trong biểu mẫu.
   - **Ads:** không có quảng cáo.
   - **Content rating:** làm bảng câu hỏi IARC. Game giải đố không bạo lực, thường được xếp mọi lứa tuổi.
   - **Target audience:** nếu chọn có trẻ dưới 13 tuổi thì phải theo chính sách *Families*.
   - **Store listing:** icon 512×512, ảnh bìa 1024×500, ít nhất 2 ảnh chụp màn hình điện thoại, mô tả ngắn và mô tả đầy đủ.
4. **Tài khoản cá nhân mới:** Google yêu cầu *Closed testing* với ít nhất 12 người thử trong 14 ngày liên tục rồi mới cho lên *Production*. Kiểm tra lại yêu cầu hiện hành trong Play Console.

## 7. Lưu code lên GitHub

Code nằm ở **https://github.com/nguyenquyhoang20/domdom** (repo công khai: ai cũng xem được). Mỗi lần sửa xong một phần, **bấm đúp `D:\game\LUU-CODE-LEN-GITHUB.cmd`**: cửa sổ hiện danh sách file đã đổi, bạn gõ một câu mô tả ngắn rồi nhấn Enter, script sẽ commit và đẩy lên. Thấy dòng xanh `Xong. Code da len ...` là được.

Muốn gõ lệnh thì mở PowerShell rồi chạy:

```powershell
cd D:\game
git add -A
git commit -m "Mô tả ngắn điều bạn vừa sửa"
git push
```

Nếu báo `git is not recognized`, nghĩa là cửa sổ đó được mở trước khi cài Git. Mở cửa sổ PowerShell mới (hoặc khởi động lại app Claude nếu dùng Terminal trong app), hoặc dùng file bấm đúp ở trên.

- `git status` cho biết file nào đã đổi. `git log --oneline` liệt kê các lần lưu trước.
- File build, thư viện tạm của Cocos, thư mục `downloads`, `backups`, công cụ cài trên máy và file khoá ký app (`*.keystore`) **không** được đưa lên. Danh sách nằm trong `.gitignore`.
- Commit dùng email ẩn của GitHub, nên Gmail của bạn không hiện trong lịch sử code.
- Máy này đã đăng nhập GitHub qua GitHub CLI (`tools\gh\bin\gh.exe`). Nếu `git push` báo lỗi đăng nhập, chạy `tools\gh\bin\gh.exe auth login --web` rồi làm theo hướng dẫn.
- Đưa code lên GitHub **không** cập nhật game trên server. Muốn người chơi có bản mới thì vẫn bấm đúp `DUA-GAME-LEN-SERVER.cmd`.

## 8. Các file quan trọng

| File / thư mục | Dùng để |
|---|---|
| `DUA-GAME-LEN-SERVER.cmd` | Bấm đúp: build và đưa game lên server. |
| `LUU-CODE-LEN-GITHUB.cmd` | Bấm đúp: lưu code lên GitHub (commit + push). |
| `cocos\DomDom\` | Dự án Cocos Creator (mở bằng editor). |
| `cocos\DomDom\build-templates\web-mobile\` | Trang web bọc game: màn hình chờ, icon, `privacy.html`, `sw.js` (chơi offline), `_headers` (bộ nhớ đệm). |
| `cocos\DomDom\build\web-mobile\` | Bản build mới nhất, thứ được đưa lên server. Tạo lại mỗi lần build, đừng sửa tay. |
| `tools\build-domdom.ps1`, `tools\deploy-cloudflare.ps1` | Hai bước mà file `.cmd` chạy. |
| `tools\cloudflare\` | Wrangler, công cụ của Cloudflare để đưa game lên. |
| `cocos-src\HUONG-DAN-COCOS.md` | Hướng dẫn kỹ thuật: cấu trúc code, màn chơi, độ khó, hình ảnh. |
| `design\icon\` | Icon và ảnh bìa CH Play. |

Máy này đã đăng nhập Cloudflare qua Wrangler. Muốn gỡ đăng nhập thì chạy `tools\cloudflare\node_modules\.bin\wrangler.cmd logout`.
