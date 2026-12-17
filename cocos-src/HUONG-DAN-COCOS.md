# Đom Đóm – Cocos Creator 3.8 (TypeScript)

Đây là game cuộn len đã đổi chủ đề. Người chơi chạm **lọ đom đóm**, lọ lên **bệ thả**, rồi đom đóm bay ra **thắp sáng bức tranh đêm** từ dưới lên. Đom đóm chỉ thắp được **3 hàng đang sáng** (3 hàng dưới cùng chưa xong); bệ đầy mà không lọ nào thắp được thì thua.

Có sẵn: 100 màn khó dần (4 tranh gốc và 48 chủ đề vẽ tay, mỗi chủ đề một tranh đơn và một tranh cảnh); lọ phủ vải "?"; lọ bị dây leo quấn; xu, sao, bản đồ màn và quà mỗi ngày.
Mọi hình ảnh đều vẽ bằng code (Graphics + Label), **không cần file ảnh nào**.

## Các file code

Code thật nằm trong `D:\game\cocos\DomDom\assets\scripts`:

```
assets/scripts/
├─ FireflyGame.ts        điểm vào (gắn vào Canvas của Main.scene): nối luật chơi với phần vẽ,
│                        điều khiển luồng màn chơi, popup, xu
├─ config/
│  └─ GameConfig.ts      mọi con số cố định: luật, giá, thời gian, kích thước, màu giao diện
├─ core/                 logic thuần, không import 'cc' (chạy được trong tools/picture-test.js)
│  ├─ GameModel.ts       tạo màn, chạm lọ, đom đóm bay, Đom Đóm Chúa, thắng/thua
│  ├─ Display.ts         phép tính cho phần vẽ: mức đồ hoạ chọn trong Cài đặt (Tự động/Cao/Thấp),
│  │                     xếp chữ số của số đếm, khi nào báo "độ nét đổi khi mở lại"
│  ├─ Gallery.ts         Bộ sưu tập: chia trang 12 tranh, đếm tranh đã thắng, màu từng chấm của tranh
│  ├─ Haptics.ts         kiểu rung (ms) cho từng lúc chơi, máy nào hiện dòng Rung
│  ├─ Quests.ts          nhiệm vụ ngày (chọn 3 nhiệm vụ theo ngày), rương ngày, 8 huy hiệu 3 hạng, phần thưởng
│  ├─ Forest.ts          khu rừng: 100 chỗ đốm sáng, 8 món trang trí (giá, chỗ đặt), vùng chữ/nút phải tránh
│  ├─ Melody.ts          đọc bản nhạc dạng chữ ("C5 E5 G5 | …"), bài nào cho màn nào
│  └─ Types.ts           kiểu dữ liệu: điểm tranh, lọ, bệ, trạng thái
├─ data/
│  ├─ Levels.ts          danh sách 100 màn: 4 tranh gốc (mỗi ký tự = 1 điểm sáng) + 96 tranh từ 48 chủ đề vẽ tay
│  ├─ SubjectArt.ts      gom 48 chủ đề; thứ tự màn PLAIN_ORDER (Màn 5–52) và SCENE_ORDER (Màn 53–100)
│  ├─ sprites/           SpritesA–D.ts: nét vẽ từng chủ đề (nhân vật + tranh đơn + tranh cảnh), 12 chủ đề mỗi file
│  ├─ Sprite.ts          dựng nhân vật từ các lớp: lật gương nửa trái, viền đen 1 điểm
│  ├─ Scene.ts           bảng màu đêm dùng chung (NIGHT), trời sao, trăng, mặt đất, đặt nhân vật lên đất
│  ├─ PixelArt.ts        bút vẽ nền và cảnh: hình tròn, đa giác, đường, sóng…
│  ├─ Melodies.ts        10 giai điệu vui tự sáng tác, mỗi bài cho 10 màn
│  └─ Difficulty.ts      bảng độ khó từng màn
├─ services/
│  ├─ Save.ts            lưu xu, sao, màn đã mở, chuỗi quà ngày, cài đặt âm thanh, rung, ngôn ngữ và đồ hoạ,
│  │                     tiến độ nhiệm vụ và huy hiệu, đồ trang trí đã mua (trên máy)
│  ├─ Progress.ts        nối nhiệm vụ/huy hiệu với save: báo sự kiện, nhận thưởng, chữ tên nhiệm vụ và huy hiệu
│  ├─ Haptics.ts         rung nhẹ bằng navigator.vibrate khi người chơi để Rung bật
│  ├─ I18n.ts            Tiếng Việt / English: mọi chữ trên màn hình viết dạng L('tiếng Việt', 'English')
│  ├─ Sound.ts           âm thanh + nhạc nền tạo bằng Web Audio (không cần file âm thanh)
│  └─ Platform.ts        nút Back của Android (bản app và bản web), thoát game, mở trang bảo mật
└─ view/                 phần vẽ
   ├─ TitleScreen.ts     màn hình mở game: linh vật đom đóm 3D, chữ logo, Chơi / Nhiệm vụ / Bộ sưu tập / Cài đặt,
   │                     nút tròn Trang trí, khu rừng sáng dần
   ├─ ForestView.ts      khu rừng trên màn hình mở đầu: một đốm sáng cho mỗi màn đã thắng, đồ trang trí đã mua
   ├─ DecorScreen.ts     bảng Trang trí rừng: 8 món mua bằng xu
   ├─ QuestScreen.ts     bảng Nhiệm vụ: thẻ Hôm nay (3 nhiệm vụ + rương ngày) và thẻ Huy hiệu
   ├─ GalleryScreen.ts   Bộ sưu tập: trang 12 tranh đã thắng (chưa thắng là "?"), bấm vào xem tranh lớn, Chơi lại
   ├─ GalleryArt.ts      vẽ tranh đã thắp sáng bằng canvas, cả trang vào một texture (tự huỷ khi đóng)
   ├─ Tutorial.ts        màn hướng dẫn (các bước dắt tay người chơi mới)
   ├─ Coach.ts           lớp phủ hướng dẫn: vùng sáng, bàn tay chỉ, khung lời dẫn, nút Bỏ qua
   ├─ Art.ts             nạp ảnh atlas (bản thường hoặc nét cao), hàm spr() và sizeSpr()
   ├─ Gfx.ts             mức đồ hoạ: cao (ảnh nét gấp đôi, đom đóm có cánh) hoặc thấp; "Tự động" chọn theo máy
   ├─ Widgets.ts         khối dựng sẵn: nút, nhãn, lọ, Đom Đóm Chúa, dây leo, vương miện; mkCount() viết số
   │                     bằng hình chữ số digit_0…9 (chung atlas với lọ, không vỡ mạch vẽ), atlas cũ thì dùng nhãn chữ
   ├─ Layout.ts          chia chỗ trên màn hình cho từng màn
   ├─ Background.ts      nền rừng đêm, đom đóm bay lượn
   ├─ PictureView.ts     bức tranh trong khung gỗ (vầng sáng và chấm bóng tạo sẵn lúc dựng màn, xem "Số lần vẽ")
   ├─ BoardView.ts       tủ lọ
   ├─ PadsView.ts        bệ thả
   ├─ Effects.ts         đom đóm bay, vòng sáng, chữ bay, màn gọi Chúa
   ├─ Juice.ts           hiệu ứng thêm: vệt sáng khi xong một hàng, chữ khen combo, sóng xung kích + rung khi gọi Chúa
   ├─ Fireworks.ts       pháo sáng khi qua màn
   ├─ Hud.ts             hàng đầu (Màn N, ↻, xu), nút Trợ giúp và Gợi ý, vòng Chúa, thanh tiến độ
   ├─ Toast.ts           thông báo ngắn, có hàng chờ
   ├─ ModalLayer.ts      khung popup, xếp chồng được, biết xử lý nút Back
   └─ Screens.ts         popup thắng (kèm dòng nhiệm vụ/huy hiệu vừa xong), thua, bản đồ (nút Quà, Trang chủ,
                         Nhiệm vụ), quà mỗi ngày, các câu hỏi lại
```

**Nguyên tắc:**
- `core/` chỉ chứa logic thuần, không import `cc`: luật chơi, và các phép tính nhỏ cho phần vẽ (`Display.ts`), Bộ sưu tập (`Gallery.ts`), kiểu rung (`Haptics.ts`), nhiệm vụ (`Quests.ts`), chỗ đặt trong khu rừng (`Forest.ts`) và bản nhạc (`Melody.ts`) để kiểm tra được bằng `node tools/picture-test.js`. Khi có chuyện xảy ra, nó báo cho `FireflyGame` qua `GameListener`, và `FireflyGame` bảo các phần trong `view/` vẽ lại.
- Muốn đổi một con số (giá, thời gian, cỡ, màu), sửa trong `config/GameConfig.ts`. Các con số của HUD (độ mờ, thời gian đứng yên, cỡ chữ…) nằm trong mục `HUD` của file này.
- Muốn đổi độ khó từng màn, sửa trong `data/Difficulty.ts`.

**Màn chơi và tranh:** game có 100 màn, chia 10 chặng, mỗi chặng 10 màn.
- Màn 1–4 là 4 tranh gốc trong `HAND_DRAWN` (`data/Levels.ts`).
- Màn 5–52: 48 chủ đề ở bản đơn (nhân vật to giữa tranh). Màn 53–100: cùng 48 chủ đề ở bản "cảnh" (thêm trăng, nước, cây…).
- Mỗi chặng tranh to hơn: 20, 21, 22, 24, 25, 26, 28, 30, 33, 36 điểm mỗi cạnh (`TIER_SIZE` trong `Levels.ts`).
- Mọi chủ đề đều vẽ tay; kiểm tra "cả 48 chủ đề đều vẽ tay" báo lỗi nếu một màn thiếu tranh.

**Vẽ một chủ đề** (trong `data/sprites/SpritesA–D.ts`, mỗi chủ đề là một `SubjectArt`):
- **Nhân vật** (`sprite`) là danh sách lớp, lớp sau đè lớp trước. Mỗi ký tự là một điểm, dấu cách là trong suốt.
  - `half`: chỉ vẽ nửa trái, game tự lật gương nửa phải. Mọi hàng của `half` phải dài bằng nhau.
  - `rows`: vẽ đủ cả hàng (cho vật không đối xứng).
  - `at: [x, y]`: chỗ đặt lớp trong nhân vật.
  - `edits: [[x, y, 'ký tự'], …]`: sửa từng điểm sau khi lật gương (ví dụ để đốm sáng hai mắt cùng lệch trái).
  - Mỗi lớp tự có viền đen `k` 1 điểm (4 phía, không viền góc), viền này cắt vào lớp phía sau. `bare: true` bỏ viền (râu, dây, nan xe).
- **Màu:** `pal` là màu riêng của chủ đề. Màu nền dùng chung lấy từ `NIGHT` trong `Scene.ts`: `. , ;` trời ba dải, `* @` sao và trăng, `_ -` cỏ, `~ ^` nước, `=` tuyết, `:` cát, `k` viền. Mọi cặp màu trong một tranh phải khác xa nhau (deltaE ≥ 20), và trăng `@` chỉ được giáp trời hoặc sao.
- **Cỡ nhân vật** (tính cả viền): ở tranh đơn, cạnh dài nhất từ 70% cạnh tranh đến cạnh tranh trừ 2 (tranh 25 điểm: 18–23); ở tranh cảnh, ít nhất nửa cạnh tranh. Nhân vật không được lọt ra ngoài tranh.
- **Tranh đơn:** mặc định nhân vật đứng giữa trên mặt đất `ground` dưới trời sao (`plainPicture`). Chủ đề không đứng trên đất (cá dưới nước…) tự vẽ trong `plain()`.
- **Tranh cảnh:** hàm `scene()` tự vẽ nền rồi đặt nhân vật (`placeMain`, `standAt`).
- Code dưới `data/` không được import `cc` và chỉ dùng hàm có từ ES2015 (không `padEnd`, `includes`, `Object.values`…), vì bot và kiểm tra chạy nó trong Node.

**Kiểm tra và xem tranh** (cần Node.js):
- `node tools/picture-test.js`: kiểm mọi luật trên (lưới đúng cỡ, đủ màu, màu khác xa, nhân vật đủ to và không bị cắt, trăng không bị che, tủ lọ không tràn…), cùng mức đồ hoạ, chia trang Bộ sưu tập, kiểu rung, nhiệm vụ, chỗ đặt khu rừng và 10 bài nhạc.
- `node tools/picture-sheet.js <ảnh.png> [--cols=N] <số màn…>`: vẽ các màn đã thắp hết vào một ảnh, ví dụ `node tools/picture-sheet.js nhom.png --cols=6 41 42 43`.
- **Gửi người dùng duyệt:** vẽ xong một nhóm chủ đề thì dựng một ảnh gồm cả bản đơn và bản cảnh của nhóm, lưu trong `docs/superpowers/specs/tranh-ro/` (như `nhom-A.png`), gửi ảnh đó và chờ người dùng duyệt rồi mới làm nhóm sau. Ảnh tổng cả 96 màn: `tat-ca-1.png` … `tat-ca-4.png`.
- Sửa tranh xong thì chạy lại bot cân bằng (mục "Cân bằng độ khó").
- Tên màn có 2 thứ tiếng: `name` (tiếng Việt) và `en` (tiếng Anh).

**Ngôn ngữ:** người chơi đổi Tiếng Việt / English trong Cài đặt. Người chơi mới được chọn sẵn theo ngôn ngữ của máy. Chữ mới trên màn hình viết dạng `L('Chơi lại', 'Replay')` (import `L` từ `services/I18n.ts`).

Code nháp cũ trong `cocos-src/assets` đã lỗi thời, đừng sửa ở đó.

## Hình ảnh

Project thật dùng ảnh thay cho hình vẽ bằng code:
- **Các ảnh:** linh vật đom đóm, lọ thủy tinh, kệ gỗ, khung tranh, nút, đồng xu, icon trợ giúp, nền rừng đêm…
- **Nơi lưu:** `assets/resources/art/`. Mỗi ảnh có hai bản:
  - bản thường: `atlas.png`, `atlas_map.json`, `bg.jpg`;
  - bản nét gấp đôi: `atlas_hd.png`, `atlas_hd_map.json`, `bg_hd.jpg`.
- **Cách nạp:** `Art.ts` nạp bản nét cao khi mức đồ hoạ là "cao" và GPU nhận được ảnh cỡ đó; nếu không thì nạp bản thường. Mức đồ hoạ người chơi chọn trong Cài đặt (Tự động / Cao / Thấp, lưu trong save); "Tự động" để `Gfx.ts` chọn theo số nhân và RAM của máy. Đổi mức thì kiểu đom đóm bay đổi ngay, còn ảnh nét cao chỉ đổi ở lần mở game sau (bảng Cài đặt báo khi còn khác). Ảnh có viền co giãn (9-slice) phải đổi cỡ bằng `sizeSpr()`, không đặt thẳng `setContentSize`, để viền không bị to gấp đôi trên bản nét cao.
- **Tô màu:** ảnh xám (ruột lọ, nút, quả cầu màn chơi, bụng đèn của đom đóm) được tô màu trong game bằng `Sprite.color`.
- **Số lần vẽ (draw call):** hình cùng atlas vẽ chung một lần chỉ khi nằm liền nhau trong bộ đệm vẽ. Nhãn chữ (`Label`) vẽ riêng từng cái, nên số đếm dùng hình chữ số. Hình tạo dần trong lúc chơi (giữa lúc đom đóm bay được tạo rồi xoá) bị rải khắp các bộ đệm và mỗi cái tốn một lần vẽ: lớp nào có nhiều hình thì tạo sẵn cả lớp lúc dựng màn, ẩn bằng màu trong suốt (alpha 0 không tốn gì). Màn 100 nhờ vậy chỉ tốn 25–43 lần vẽ khi chơi (đo: `cc.director.root.device.numDrawCalls`).

**Ảnh được dựng 3D bằng three.js rồi chụp lại** trong `tools/art3d/` (kiểu hoạt hình 3D mềm):
- `firefly.js`: linh vật đom đóm (mặt, mắt, cánh, bụng đèn, vương miện); `pieces.js`: lọ, khung, kệ, xu, nút; `scenery.js`: nền rừng đêm; `boosts.js`: 8 icon trợ giúp; `extras.js`: lọ "?", bóng đèn, khung popup, sao, quà, khoá, bàn tay chỉ; `digits.js`: chữ số `digit_0`…`digit_9` (trắng, cao 64, rộng theo chữ số, game tô màu bằng `Sprite.color`); `forest.js`: 8 món trang trí rừng (`decor_<id>`, cỡ đúng như `DECORS`), huân chương `medal` (trắng, game tô màu theo hạng), icon `decor_btn` (đèn lồng) và `home_btn` (ngôi nhà); `studio.js`: ánh sáng, chất liệu và hàm chụp.
- `build.js` là danh sách mọi ảnh (tên, cỡ, viền 9-slice). Ảnh chưa vẽ lại bằng 3D lấy từ atlas 2D cũ trong `tools/art3d/legacy/`.

Cách vẽ lại:
1. Cài thư viện một lần: `npm install` trong `tools/art3d`.
2. Chạy cấu hình `art3d` trong `.claude/launch.json` (cổng 8094). Lệnh tương đương:
   `tools/serve.ps1 -Port 8094 -Root . -SaveDir cocos/DomDom/assets/resources/art`
3. Mở http://localhost:8094/tools/art3d/ và gõ `PREVIEW(2)` để xem atlas, hoặc `SAVE()` để ghi cả hai bản vào project.
4. Build lại game.

Trang thử `/tools/art3d/lab.html` (cùng cấu hình) dựng từng phần riêng để xem khi chỉnh: `sheet()` (linh vật), `fliers()` (đom đóm bay theo màu bình), `boosts()` (icon trợ giúp ở cỡ 54 và 46 px), `extras()` (hình nhỏ cũ/mới và popup thắng), `digits()` (chữ số trên huy hiệu lọ và thẻ dây leo), `last()` (7 hình đợt cuối, cũ cạnh mới, và cách chúng hiện trong game), `forest()` (chạy `node tools/forest-lights.js` trước để có `downloads/forest-lights.json`; màn hình mở đầu với hình tạm và với hình 3D, từng món ở cỡ gấp đôi, huân chương 4 hạng, hai nút tròn). Muốn lưu ảnh mẫu mà không đụng atlas thì mở trang thử qua cấu hình `art3d-preview` (cổng 8095): ảnh ghi vào `downloads/`.

Công cụ 2D cũ `tools/art/art.js` (cấu hình `art`) không còn dùng để ghi atlas nữa.

**Bố cục:** `Layout.fit()` trong `view/Layout.ts` chia chiều cao màn hình cho từng màn. Lọ được ưu tiên to nhất có thể, tranh lấy phần còn lại (400–500), chỗ thừa thành khoảng trống, dồn kệ lọ xuống gần ngón tay. Số cột (6 hoặc 8) vẫn giữ như cũ, vì đổi số cột sẽ đổi độ khó. Máy có tai thỏ hoặc thanh cử chỉ: `FireflyGame` đọc vùng an toàn của máy, đẩy hàng đầu xuống dưới tai thỏ và giữ tủ lọ trên thanh cử chỉ.

## Mở game, hướng dẫn, âm thanh

**Luồng mở game:** màn hình chờ của trang web (icon game, chữ "Đang tải…") → màn hình chờ của Cocos → **màn hình mở đầu** (`TitleScreen.ts`). Bấm **Chơi** là vào thẳng màn đang dở; quà mỗi ngày hiện sau đó nếu có.

**Màn hướng dẫn** (level số `-1`, tranh "Hướng dẫn" 8×8 trong `data/Levels.ts`, độ khó cố định trong `tutorialDifficulty`):
- Người chơi mới bấm **Chơi ngay** sẽ vào màn này. Người chơi cũ (đã có sao) được coi như đã xem.
- Các bước nằm trong `view/Tutorial.ts`: chạm lọ vàng → giải thích bức tranh → chạm lọ xanh → giải thích bệ → vương miện sáng → chạm 3 lọ trắng để gọi Đom Đóm Chúa → tự chơi nốt → popup "Bạn đã sẵn sàng!" → Màn 1.
- Khi một bước đang hiện, game dừng và chỉ nhận chạm vào vùng sáng. Nút **Bỏ qua** đưa thẳng vào Màn 1.
- Xem lại: *Cài đặt → Xem lại hướng dẫn* (Cài đặt ở màn hình mở đầu hoặc trên Bản đồ).

**Âm thanh** (`services/Sound.ts`): tiếng chạm, đom đóm thắp sáng, Chúa, thua, xu, nút, và nhạc nền êm. Tất cả được tạo bằng Web Audio lúc chạy, nên không có file âm thanh nào. Âm thanh bắt đầu sau lần chạm đầu tiên (luật của trình duyệt). Bật/tắt riêng âm thanh và nhạc nền trong **Cài đặt** (nút bánh răng trên bản đồ, hoặc ở màn hình mở đầu).

**Bộ sưu tập** (`view/GalleryScreen.ts`): mở từ nút ở màn hình mở đầu hoặc nút "Bộ sưu tập" trong Bản đồ. Mỗi trang 12 tranh (3 cột × 4 hàng), mở ở trang có tranh thắng xa nhất. Tranh đã thắng hiện bản thắp sáng và sao; tranh chưa thắng là ô tối có dấu "?" và số màn. Bấm tranh để xem lớn kèm tên, có nút **Chơi lại** (bấm từ màn hình mở đầu thì quà mỗi ngày vẫn hiện như khi bấm Chơi). Tên không hiện trong lưới vì tên dài mà chữ trên màn hình phải từ 24 px trở lên. Lần đầu thắng một màn, popup thắng có thêm dòng "Tranh mới trong Bộ sưu tập (n/100)". Không lưu thêm gì: tranh đã thắng là màn có sao. Tranh vẽ bằng canvas 2D (`view/GalleryArt.ts`), mỗi trang một texture, huỷ khi popup đóng (kể cả khi mọi popup đóng cùng lúc), không chép vào atlas động, và trả luôn bộ nhớ canvas (iPhone giới hạn bộ nhớ canvas của trang).

**Nhiệm vụ ngày** (`core/Quests.ts`, bảng `view/QuestScreen.ts`, mở từ nút **Nhiệm vụ** ở màn hình mở đầu hoặc trên Bản đồ):
- Mỗi ngày 3 nhiệm vụ, chọn theo ngày từ 8 loại (thắng màn, thắp hàng, thắp đốm, gọi Chúa, thắng không trợ giúp, được khen "Xuất sắc!", thắng lại màn đã thắng, thắng màn khó). Ai cũng nhận cùng bộ trong một ngày; người mới không gặp "chơi lại" hay "màn khó". Đổi bộ lúc nửa đêm.
- Xong nhiệm vụ thì có thông báo ngắn giữa màn, hoặc dòng trong popup thắng. Bấm **Nhận** để lấy xu; nhận đủ 3 thì mở **rương ngày** (+50 xu).
- Màn hướng dẫn không tính. Đốm do Chúa thắp cũng tính vào "thắp đốm".

**Huy hiệu** (cùng bảng, thẻ **Huy hiệu**): 8 huy hiệu (thắng màn, sao, 3 sao, màn khó, gọi Chúa, hàng đã thắp, số ngày mở rương, chuỗi ngày), mỗi cái 3 hạng đồng – bạc – vàng, thưởng 30 / 80 / 200 xu. Huân chương là một hình trắng, tô màu theo hạng. Có thưởng chờ nhận thì nút Nhiệm vụ và nút Màn trên đầu màn chơi có chấm đỏ.

**Khu rừng sáng dần** (`view/ForestView.ts`, chỗ đặt ở `core/Forest.ts`): màn hình mở đầu có một đốm sáng cho mỗi màn đã thắng. 40 đốm đầu nằm trong tán cây, sau đó lên trời (nhỏ và dịu hơn, như ở xa). Máy bật "giảm chuyển động" thì đốm không nhấp nháy, không bừng lên. Đốm mới (từ lần mở trước) bừng sáng lần lượt; save nhớ các đốm đã thấy (`forest.seen`). Chỗ đặt tính theo toạ độ ảnh nền, và bài kiểm tra đảm bảo không đốm nào, không món nào đè linh vật, logo, nút hay chân trang trên mọi máy cao 1280–1600.

**Trang trí rừng** (`view/DecorScreen.ts`, nút tròn **Trang trí** góc trên trái màn hình mở đầu): 8 món mua một lần bằng xu, mỗi món một chỗ cố định: dây đèn lồng 100, vòng nấm phát sáng 150, cột đèn đom đóm 200, xích đu trên cây 250, cầu gỗ nhỏ 300, ao sen 400, nhà gỗ nhỏ 500, cây đào nở hoa 600 (tổng 2.500 xu). Mua xong bảng đóng lại và món mới nảy lên trong rừng. Thiếu xu thì báo còn thiếu bao nhiêu.

**Nút Trang chủ** (góc trên trái thẻ Bản đồ): đóng Bản đồ, hiện màn hình mở đầu trên màn đang chơi. Nút Chơi thành "Chơi tiếp · Màn N" và đưa về đúng màn đó (hoặc popup thắng/thua của nó).

**Tranh biết hát** (bài ở `data/Melodies.ts`, đọc bằng `core/Melody.ts`, phát ở `services/Sound.ts`): 10 giai điệu vui tự sáng tác, giọng Đô trưởng; Màn 1–10 hát bài 1, Màn 11–20 bài 2…, màn hướng dẫn hát bài 1. Mỗi hàng tranh sáng phát nốt kế tiếp của bài (bỏ qua chỗ nghỉ, hết bài thì quay lại đầu); nhiều hàng sáng cùng lúc thì các nốt nối nhau cách 0,11 giây. Thắp xong tranh phát câu đầu của bài (4–7 giây) thay tiếng thắng cũ, nhạc nền nhỏ còn 30% trong lúc đó. Tranh lớn trong Bộ sưu tập có nút tròn **♪** phát câu đầu; đóng tranh thì dừng. Tắt cùng nút **Âm thanh**.
- Cách viết bài: nốt + quãng tám / số phách (một phách = 0,2 giây), ví dụ `C5/1 G4/1.5`; `-/1` là nghỉ; một dấu `|` sau câu đầu. Mỗi dòng là một ô nhịp. Bài kiểm tra bắt lỗi gõ sai nốt, nốt ngoài C4–C6, câu đầu ngắn hơn 4 hay dài hơn 7 giây.
- Nghe thử: `node tools/nghe-giai-dieu.js` làm trang `downloads/nghe-giai-dieu.html` phát cả 10 bài bằng đúng tiếng đàn của game (từng bài, câu đầu, và kiểu từng hàng một nốt).

**Rung nhẹ** (`services/Haptics.ts`, kiểu rung ở `core/Haptics.ts`): chạm lọ 15 ms (ngắn hơn thì mô tơ rung của máy rẻ không kịp quay), xong một hàng 25 ms, gọi Chúa 45 ms, thắng là chuỗi nhịp ngắn, thua 80 ms. Dòng **Rung** trong Cài đặt chỉ hiện trên điện thoại rung được (Android, bản app); iPhone và máy tính không có. Mặc định bật.

**Hình đã vẽ lại 3D** (`tools/art3d`): mọi hình trong atlas, trừ 5 hình hiệu ứng mềm (`glow`, `ring`, `spark`, `core`, `band`) vẫn lấy từ atlas 2D cũ. Đợt cuối nằm trong `tools/art3d/last.js`: dây leo, thẻ gỗ trên dây leo, huy hiệu số trên lọ, bánh răng, mũi tên chơi lại, ô mua bệ (nét đứt trên viền để "+1" và giá nằm gọn bên trong) và chữ logo "Đom Đóm" có chiều sâu.

## Màn chơi (HUD)

Đặc tả đầy đủ ở `design/ux/hud.md`. Tóm tắt những gì đã làm:
- **Hàng đầu:** nút "Màn N" (mở bản đồ, chấm đỏ khi có quà chưa nhận), nút ↻ nhỏ, ô xu. Không còn ô "12/196" và nút Quà cạnh tranh.
- **Cạnh tranh, phía dưới:** nút Gợi ý bên trái (giá ghi bên dưới, chuyển đỏ khi thiếu xu), vòng Chúa bên phải.
- **Túi trợ giúp:** nút "Trợ giúp" trên nút Gợi ý mở bảng 7 món mua bằng xu: Gợi ý 10, +1 bệ 30, Soi lọ 20, Gỡ dây leo 25, Xáo tủ 30, Trả lọ về tủ 30, Nạp vương miện 50 (giá ở `config/GameConfig.ts`, luật ở `core/GameModel.ts`). Món không dùng được thì mờ kèm lý do. Hộp thua có thêm "Trả lọ về tủ" và "Nạp vương miện". Mỗi món tính một lần dùng hỗ trợ. Icon lấy sprite `boost_<món>` nếu atlas có, không thì dùng hình có sẵn.
- **Thanh tiến độ:** vạch sáng mảnh trên viền gỗ dưới tranh, dài ra theo điểm đã thắp, lóe sáng khi thắng.
- **Nút sáng đúng lúc:** Gợi ý, ↻, "+1 bệ" thường để mờ, vẫn bấm được.
  - Gợi ý sáng và đập nhịp khi bệ còn 1 ô, hoặc khi đứng yên 8 giây mà không có đom đóm nào đang bay. Không sáng khi thiếu xu.
  - Bệ còn 1 ô: ô trống có viền cam nhấp nháy, "+1 bệ" sáng nếu đủ 30 xu.
  - Vòng Chúa đập nhịp khi Chúa sẵn sàng.
  - Tối đa 2 nút đập nhịp cùng lúc, theo thứ tự ưu tiên Chúa > "+1 bệ" > Gợi ý. Khi đang mở popup thì không nút nào đập nhịp.
- **Thông báo:** hiện ở nửa tranh không có hàng đang thắp.
  - Thông báo tự phát xếp hàng chờ. Riêng "Không đủ xu" hiện ngay.
  - Chạm vào thông báo thì nó tắt.
  - Viết mỗi dòng tối đa khoảng 26 ký tự, vì nửa dưới tranh chỉ rộng chừng đó. Xuống dòng bằng `\n`.
- **Nút ↻:** đã thắp điểm nào thì hỏi "Chơi lại màn này?", chưa thắp thì chơi lại ngay.
- **Nút Back (và phím Esc khi thử trên máy tính):** có popup thì đóng popup; đang chơi thì mở bản đồ; ở bản đồ thì muốn thoát game. Cách thoát tùy bản:
  - Bản app Android: hỏi "Thoát game?".
  - Bản web và bản Play Store đóng gói từ web: báo "Bấm Back lần nữa để thoát". Bản web không tự đóng được, nên Back lần hai trong 2 giây mới thoát.
- **Quà mỗi ngày:** chuyển vào nút Quà ở góc trên phải của bản đồ. Đây là chỗ đặt tạm, chờ đặc tả màn bản đồ.

## Cân bằng độ khó

- **Đom Đóm Chúa:** 3 lọ cùng màu trên bệ hợp lại, thắp ngay mọi điểm của chúng và giải phóng bệ. Chúa phải được **nạp**: vòng vương miện bên phải tranh (phía dưới) đầy dần khi đom đóm thắp tranh. Nếu Chúa lúc nào cũng dùng được thì game gần như không thể thua.
- **Màn khó:** màn 5, 10, 15… có vòng đỏ và nhãn "KHÓ" trên bản đồ, thắng lần đầu được thêm 20 xu. Màn ngay sau màn khó dễ thở hơn.
- **Cách chia lọ** (`GameModel.start`): điểm mỗi màu được chia thành lọ chừng bằng nhau, nhưng một lọ không bao giờ chứa điểm ở hai phía của một hàng thiếu màu đó (ví dụ phần dưới và phần trên nhân vật, cách nhau dải trời). Nếu không, lọ đó phải đứng chờ trên bệ suốt dải trời và làm kẹt bệ. Cách chia này có thể thêm lọ, tối đa 60 lọ một màn.
- **Bảng `TUNED` trong `Difficulty.ts`:** ghi cho từng màn 1–100 ba thông số.
  - **độ xáo:** lọ cần dùng có thể bị vùi xa đến đâu.
  - **số bệ.**
  - **hệ số cỡ lọ:** số lớn hơn nghĩa là lọ nhỏ hơn và nhiều lọ hơn.
- **Độ khó tăng theo chặng:** cứ qua 10 màn, khả năng thua của "người chơi thường" (15% chạm bừa) tăng 1,5 lần (`targetWinRate` trong `Difficulty.ts`):
  - Màn 1–3: 100% thắng.
  - Chặng 1 thua khoảng 1%, chặng 2 khoảng 2%, rồi 3%, 4%, 6%, 9%, 13%, 20%, 30%, đến chặng 10 thua khoảng 45%.
  - Màn khó (5, 10, 15…) khó hơn thêm 15 điểm; màn ngay sau nó dễ thở hơn.
  - Không nhân 1,5 lần thẳng vào số lọ hay độ xáo, vì 1,5^10 ≈ 58 lần sẽ không ai chơi nổi.
- **Đo lại sau khi thêm hoặc sửa tranh** (cần Node.js):
  - `node tools/level-bot.js report 1 100`: tỉ lệ thắng từng màn của 3 kiểu người chơi.
  - `node tools/level-bot.js calibrate 5 100 150`: dò lại thông số cho Màn 5–100 (khoảng 1 phút), in ra bảng để chép vào `TUNED` trong `data/Difficulty.ts` (giữ nguyên 4 hàng đầu của Màn 1–4). Mỗi màn chỉ 150 ván nên trung bình chặng có thể lệch 2–3 điểm do may rủi; đo lại chặng đó với 300–600 ván trước khi kết luận.
  - `tools/balance-bot.js` là bản chạy trong Console của Chrome (F12), dùng khi muốn đo ngay trên game đang mở.

  Bot chạy trên một bản luật chơi riêng (`core/GameModel.ts`), không vẽ gì và không đụng vào ván đang chơi. Nhờ vậy nó rất nhanh, khoảng 300 ván mỗi giây, nên có thể dùng 200–300 ván mỗi màn để kết quả ít dao động.

## 1. Cài Cocos Creator

1. Tải **Cocos Dashboard** tại https://www.cocos.com/en/creator-download, cài và đăng nhập tài khoản Cocos (miễn phí).
2. Vào *Install*, cài **Cocos Creator 3.8.x** (bản 3.8 mới nhất).

> **Trạng thái hiện tại:** bước 2 và 3 bên dưới đã xong. Project thật nằm ở `D:\game\cocos\DomDom`:
> code ở `assets/scripts`, scene `assets/Main.scene` đã gắn sẵn `FireflyGame`, độ phân giải 720×1280.
> Thư mục `cocos-src` chỉ là bản nháp ban đầu, **hãy sửa code trong `D:\game\cocos\DomDom\assets\scripts`**.
> Tạo lại scene nếu lỡ xoá: `powershell -ExecutionPolicy Bypass -File D:\game\tools\make-cocos-scene.ps1` (đóng Cocos Creator trước).
> Chạy thử bản build web: cấu hình `domdom` trong `.claude/launch.json` (http://localhost:8090).
> Nút ▶ Preview đã đặt cố định chạy `Main.scene`. Nếu preview ra màn hình xám trống: vào
> **Project → Project Settings → Preview → Start Scene** chọn `Main`, hoặc bấm đúp `Main.scene` trong Assets rồi preview lại.

## 2. Tạo project và chép code vào

1. Trong Dashboard chọn *Projects → New Project*, chọn mẫu **Empty (2D)**, đường dẫn `D:\game\cocos`, tên `DomDom`, rồi *Create*.
2. Chép thư mục `D:\game\cocos-src\assets\scripts` vào `D:\game\cocos\DomDom\assets\`. Có thể báo Claude để Claude chép giúp.
3. Quay lại cửa sổ Cocos Creator, đợi editor tự biên dịch (xem thanh tiến trình ở góc dưới).

## 3. Gắn game vào scene (làm 1 lần)

1. Ở panel **Assets**, chuột phải chọn *Create → Scene*, đặt tên `Main`, rồi bấm đúp để mở.
2. Ở panel **Hierarchy**, nếu chưa có node `Canvas` thì chuột phải chọn *Create → UI Component → Canvas*.
3. Chọn node **Canvas**. Ở panel **Inspector**, bấm *Add Component*, gõ `FireflyGame` rồi chọn.
4. Lưu scene bằng `Ctrl+S`.
5. Vào *Project → Project Settings → Project Data*: đặt **Design Width = 720**, **Design Height = 1280**, tick **Fit Width**.
6. Bấm nút **▶ (Preview)** ở trên cùng để chơi thử trong trình duyệt.

## 4. Build

Có 2 cách.

**A. Web Mobile.** Game web đặt trên Cloudflare Pages, đóng gói thành app bằng PWABuilder (file .aab). Có 2 cách build:
- **Một lệnh** (đóng Cocos Creator trước): `powershell -ExecutionPolicy Bypass -File D:\game\tools\build-domdom.ps1`. Cấu hình nằm trong `tools/domdom-build.json`: bản release, có `md5Cache`, tức tên file đổi theo nội dung, nên điện thoại không giữ bản cũ sau khi cập nhật. Thêm `-Project <thư mục>` để build một bản sao khác của project (ví dụ một git worktree); kết quả nằm trong `build\web-mobile` của bản đó. Mỗi lần chỉ chạy một build: hai build Cocos cùng lúc dùng chung thư mục dữ liệu của editor.
- **Trong editor:** *Project → Build* → Platform **Web Mobile** → Start Scene `Main` → tick **MD5 Cache** → *Build*.

Các file trang web nằm trong `cocos/DomDom/build-templates/web-mobile/`; Cocos tự chép chúng vào mỗi bản build:
- `index.ejs`: tên game, icon, màn hình chờ, đăng ký service worker.
- `manifest.webmanifest` và `icons/`.
- `privacy.html`: **chính sách bảo mật**, CH Play bắt buộc phải có. Email liên hệ đã điền sẵn ở 2 chỗ (phần tiếng Việt và tiếng Anh); đổi email thì sửa cả hai. Trang này có ghi việc dùng Cloudflare Web Analytics; nếu tắt hoặc đổi công cụ thống kê thì sửa lại cho đúng. Link nộp lên Play Console: `https://domdom-5np.pages.dev/privacy`.
- `sw.js`: service worker, giúp chơi được khi mất mạng và mở lại nhanh.
- `_headers`: quy tắc bộ nhớ đệm (Cloudflare Pages và Netlify đều đọc file này).

Nên build bằng **lệnh một dòng**. Script đó còn làm thêm mấy việc mà build trong editor không làm:
- Trả lại tên cố định cho `sw.js`, `privacy.html`, `_headers` (MD5 Cache đổi tên cả chúng).
- Ghi danh sách file và mã phiên bản vào `sw.js`.
- Thêm luật "giữ 1 năm" cho từng file có mã hash vào `_headers`.

**Engine đã được thu gọn** (`settings/v2/packages/engine.json`): chỉ giữ base, WebGL, 2D, UI, Graphics, Tween, render pipeline. Đã bỏ vật lý 3D (bullet), Spine, DragonBones, 3D, particle, audio, video… Nhờ vậy bản build giảm từ 7,2 MB xuống 3 MB. Nếu sau này dùng thêm tính năng nào (ví dụ `AudioSource`, `Mask`, `RichText`), bật lại module đó trong *Project → Project Settings → Feature Cropping*.

**Màn hình chờ của Cocos** (logo Cocos 2 giây trước màn hình mở đầu) chưa đổi. Muốn thay bằng logo game: *Project → Project Settings → Splash Screen*. Cocos có thể yêu cầu đăng ký qua form của họ để dùng tính năng này; đừng sửa tay file build để vượt qua bước đó.

**Icon** (linh vật đom đóm 3D đội vương miện trên trời đêm) được dựng trong `tools/art3d/icon.js`. Muốn sửa icon: chạy cấu hình `icon3d` trong `.claude/launch.json`, mở `http://localhost:8098/tools/art3d/icon.html`, gõ `PREVIEW_ICON()` để xem ở các cỡ 512/192/64/48, rồi `SAVE_ICONS()`. Lệnh này ghi các file sau vào `design/icon/`:
- `play-icon-512.png`: icon cho CH Play.
- `adaptive-fg-432.png` và `adaptive-bg-432.png`: hai lớp icon cho bản Android native.
- `web-*.png`: icon cho bản web. Chép các file này vào `build-templates/web-mobile/icons/` (bỏ chữ `web-` ở đầu tên) rồi build lại.

**Ảnh bìa CH Play** (feature graphic, vẫn là hình 2D cũ): chạy cấu hình `icon`, mở `http://localhost:8092/icon/index.html` và gõ `SAVE_FEATURE()`. Lệnh này ghi file `design/icon/feature-graphic.jpg` (1024×500, JPEG không có kênh trong suốt, đúng yêu cầu của Google Play). Code vẽ ảnh nằm ở hàm `drawFeature` trong `tools/icon/icon.js`.

Khi tạo trang ứng dụng trên Play Console, tải lên:
- `play-icon-512.png` vào mục *Biểu tượng ứng dụng*.
- `feature-graphic.jpg` vào mục *Hình ảnh nổi bật*.

Kết quả nằm ở `build/web-mobile` (khoảng 3 MB; khi tải qua mạng có nén thì người chơi mới tải khoảng 1 MB).

**Đưa lên server (Cloudflare Pages).** Game đang ở **https://domdom-5np.pages.dev** (dự án `domdom` trong tài khoản Cloudflare của bạn). Mỗi lần cập nhật, build xong thì chạy:

    powershell -ExecutionPolicy Bypass -File D:\game\tools\deploy-cloudflare.ps1

- Lần đầu trên máy mới thì thêm `-Login`: trình duyệt mở trang Cloudflare, đăng nhập rồi bấm *Allow*. Script chỉ xin quyền xem tài khoản và quản lý Pages.
- Script dùng Wrangler (công cụ của Cloudflare, cài sẵn trong `tools/cloudflare`). Mỗi lần chạy là một phiên bản mới; các bản cũ vẫn nằm trong *Workers & Pages → domdom → Deployments*, bấm *Rollback* để quay lại.
- Cloudflare tự bỏ đuôi `.html`: `privacy.html` chuyển thành `/privacy`, `index.html` thành `/`. Service worker đã xử lý chuyện này để chế độ offline vẫn chạy.
- **Thống kê người truy cập:** *Workers & Pages → domdom → Metrics → Web Analytics*. Xem số lượt truy cập, quốc gia, thiết bị, trình duyệt, trang giới thiệu, tốc độ tải.
- Hoặc bấm đúp `D:\game\DUA-GAME-LEN-SERVER.cmd`: build rồi đưa lên trong một bước.
- Sau đó đóng gói app bằng PWABuilder như trong `D:\game\HUONG-DAN-SU-DUNG.md`, dùng link Cloudflare. Chốt tên miền trước khi đóng gói: app Android gắn với tên miền, đổi tên miền thì phải làm lại app.

**Chịu tải (ví dụ 1000 người chơi cùng lúc):** game chạy hoàn toàn trên máy người chơi, không có server riêng. Server chỉ phát file tĩnh qua CDN của Cloudflare, nên số người chơi cùng lúc không làm game chậm hay sập.
- Người chơi mới tải khoảng 1 MB. 1000 người mới tốn khoảng 1 GB.
- Người chơi quay lại gần như không tải gì, nhờ `_headers` (file giữ 1 năm) và service worker.
- Gói miễn phí của Cloudflare Pages không tính tiền băng thông, tối đa 500 lần deploy mỗi tháng và 20.000 file mỗi site.

**B. Android native.** Ra file .aab trực tiếp, chạy offline hoàn toàn:
1. Cài **Android Studio** để lấy Android SDK và NDK, cùng **JDK 17**.
2. Trong Cocos Creator, mở *Preferences → Program Manager* và trỏ đến đường dẫn SDK, NDK.
3. *Project → Build* → Platform **Android**, đặt Package Name (ví dụ `com.tencuaban.domdom`), Orientation **Portrait**, tạo keystore, rồi *Build* → *Make*.

## Gặp lỗi?

Mở panel **Console** trong Cocos Creator. Chụp lỗi màu đỏ gửi cho Claude để sửa.
