# Nhiệm vụ ngày, huy hiệu, khu rừng sáng dần, tranh biết hát — thiết kế

Ngày 17/12/2026. Người dùng chọn ý 3 (đổi thành "nhiệm vụ ngày"), 5, 6 và 8 trong danh sách ý tưởng, rồi duyệt
thiết kế với giai điệu dân ca ("Dân ca, duyệt").

## Vì sao
Game có 100 màn, xu và quà mỗi ngày, nhưng:
- xu chỉ tiêu vào trợ giúp (10–50 xu), người đã qua Màn 100 gần như không còn gì để tiêu;
- ngoài quà mỗi ngày, không có lý do quay lại hằng ngày hay mục tiêu dài hạn;
- tiếng thắp hàng là chuỗi chuông leo dần giống nhau ở mọi màn.

Mục tiêu chung: người chơi có việc để làm mỗi ngày, có chỗ tiêu xu, và mỗi bức tranh có "giọng" riêng.

## Mục tiêu

### 1. Nhiệm vụ ngày
- Mỗi ngày 3 nhiệm vụ, chọn từ kho dưới đây (giống nhau với mọi người trong cùng ngày: chọn theo ngày, có loại bỏ
  nhiệm vụ không làm được với người chơi đó):

  | id | Nhiệm vụ | Đích | Xu | Điều kiện có mặt |
  |---|---|---|---|---|
  | win | Thắng 2 màn | 2 | 20 | luôn |
  | rows | Thắp 40 hàng tranh | 40 | 15 | luôn |
  | dots | Thắp 300 đốm sáng | 300 | 15 | luôn |
  | king | Gọi Đom Đóm Chúa 2 lần | 2 | 20 | luôn |
  | clean | Thắng 1 màn không dùng trợ giúp | 1 | 25 | luôn |
  | combo | Đạt lời khen "Xuất sắc!" (chuỗi 7 hàng) | 1 | 20 | luôn |
  | replay | Thắng lại 1 màn đã thắng trước đó | 1 | 15 | đã thắng ≥ 1 màn |
  | hard | Thắng 1 màn khó | 1 | 30 | đã mở tới màn khó đầu tiên (Màn 5) |

- Chỉ tính trong màn thật (không tính màn hướng dẫn). Chơi lại màn cũ cũng tính, nên người đã qua Màn 100 vẫn làm được.
- Xong một nhiệm vụ khi đang chơi: hiện thông báo nhỏ "Xong nhiệm vụ: …". Xu chỉ cộng khi bấm **Nhận** trong bảng
  Nhiệm vụ. Nhận đủ cả 3 thì mở **rương ngày**: thêm 50 xu (bấm Nhận).
- Đổi ngày lúc nửa đêm theo giờ máy (như quà mỗi ngày). Nhiệm vụ của hôm qua chưa nhận thì mất.

### 2. Huy hiệu
- 8 huy hiệu, mỗi cái 3 bậc đồng / bạc / vàng, lên bậc được 30 / 80 / 200 xu (bấm Nhận, từng bậc một):

  | id | Huy hiệu | Đồng | Bạc | Vàng | Đếm từ |
  |---|---|---|---|---|---|
  | wins | Thắp sáng tranh (số màn đã thắng) | 10 | 50 | 100 | sao đã lưu |
  | stars | Nhà sưu tầm sao (tổng sao) | 30 | 150 | 300 | sao đã lưu |
  | clean | Tự lực (màn 3 sao) | 10 | 40 | 100 | sao đã lưu |
  | hard | Vượt màn khó (màn khó đã thắng) | 3 | 10 | 20 | sao đã lưu |
  | king | Bạn của Chúa (lần gọi Chúa) | 10 | 50 | 200 | bộ đếm mới |
  | rows | Người thắp đèn (hàng đã thắp) | 100 | 1000 | 5000 | bộ đếm mới |
  | quests | Chăm chỉ (ngày nhận rương ngày) | 3 | 15 | 50 | bộ đếm mới |
  | streak | Ngày nào cũng ghé (chuỗi quà mỗi ngày dài nhất) | 3 | 7 | 30 | chuỗi hiện tại, rồi bộ đếm |

- Người chơi cũ: 4 huy hiệu đầu tính ngay từ sao đã lưu (có thể nhận luôn vài bậc). Bộ đếm mới bắt đầu từ 0, riêng
  "chuỗi dài nhất" lấy chuỗi quà hiện tại làm điểm đầu.
- Lên bậc khi đang chơi: thông báo nhỏ "Huy hiệu mới: …".

### 3. Bảng Nhiệm vụ
- Mở từ nút **Nhiệm vụ** trên màn hình mở đầu (thay chỗ "Hướng dẫn"; "Xem lại hướng dẫn" vẫn ở trong Cài đặt) và từ
  nút **Nhiệm vụ** trong bảng Bản đồ (xếp chồng như Bộ sưu tập).
- Chấm đỏ: trên nút Nhiệm vụ của màn hình mở đầu và (gộp với quà mỗi ngày) trên nút màn chơi ở HUD khi có thứ chờ nhận.
- Hai thẻ ở trên: **Hôm nay** / **Huy hiệu**.
  - Hôm nay: 3 dòng (biểu tượng, tên, thanh tiến độ n/đích, số xu, nút Nhận khi xong, dấu ✓ khi đã nhận), rồi dòng
    rương ngày, rồi chữ nhỏ "Nhiệm vụ mới lúc nửa đêm".
  - Huy hiệu: 8 dòng (huân chương màu bậc đang có hoặc xám, tên, "đang/đích của bậc kế", nút Nhận khi tới bậc).
- Chữ ≥ 24 px (luật HUD).

### 4. Khu rừng sáng dần
- Trên màn hình mở đầu, mỗi màn đã thắng có một đốm sáng cố định trong tán cây (100 chỗ, cố định cho mọi người,
  rải trong vùng cây của ảnh nền, tránh mặt trăng và giữa màn hình chỗ có logo). Đốm sáng nhấp nháy nhẹ, lệch pha.
- Đốm mới (thắng từ lần trước nhìn thấy màn hình mở đầu) hiện ra với một nhịp "bừng sáng".
- Nút tròn **Trang trí** ở góc trên bên trái màn hình mở đầu mở **bảng Trang trí rừng**: 8 món, mỗi món một chỗ cố
  định trong ảnh nền:

  | id | Món | Giá | Chỗ |
  |---|---|---|---|
  | lanterns | Dây đèn lồng | 100 | giữa hai cây bên trái |
  | mushrooms | Vòng nấm phát sáng | 150 | bãi cỏ bên phải |
  | lamp | Cột đèn đom đóm | 200 | lối đi bên trái |
  | swing | Xích đu trên cây | 250 | cành cây bên phải |
  | bridge | Cầu gỗ nhỏ | 300 | lối đi phía dưới |
  | pond | Ao sen | 400 | bãi cỏ phía dưới bên trái |
  | house | Nhà gỗ nhỏ | 500 | sau hàng cây bên phải |
  | peach | Cây đào nở hoa | 600 | bên trái phía dưới |

  Tổng 2500 xu. Mua: trừ xu, món hiện ngay tại chỗ với nhịp nảy. Không bán lại, không di chuyển.
- Chỗ đặt tính theo toạ độ ảnh nền nên luôn nằm đúng trên cây/cỏ dù màn hình cao hay thấp. Món không được che logo,
  nút Chơi và hàng nút.
- Hình 3D vẽ bằng `tools/art3d` như mọi hình khác; gửi người dùng ảnh mẫu duyệt trước khi ghi vào atlas.

### 5. Tranh biết hát
- 10 bài dân ca, mỗi nhóm 10 màn một bài (Màn 1–10 bài 1, …). Màn hướng dẫn dùng bài 1.
- Mỗi hàng tranh sáng lên phát **nốt tiếp theo** của bài (hết bài thì quay lại đầu), thay cho chuông leo dần. Giữ
  tiếng lấp lánh nhỏ đi kèm.
- Thắp xong tranh: phát **câu đầu của bài** (khoảng 4–6 giây) thay tiếng thắng cũ; nhạc nền nhỏ đi trong lúc đó.
- Xem tranh lớn trong Bộ sưu tập: có nút "♪" phát câu đầu của bài của tranh đó.
- Tắt cùng nút **Âm thanh** trong Cài đặt.
- Chỉ giai điệu (không lời). Dân ca truyền thống, không dùng bản phối hay bài có tác giả.
- Nốt nhạc chép theo trí nhớ, nên trước khi đưa vào game làm **trang nghe thử** (cùng tiếng đàn của game) để người
  dùng nghe từng bài và duyệt; bài nào sai thì sửa hoặc thay bài khác.
- Danh sách dự kiến (chốt trên trang nghe thử): Bắc kim thang, Lý cây bông, Trống cơm, Cò lả, Inh lả ơi, Lý ngựa ô,
  Qua cầu gió bay, Lý cây đa, Ru con Nam Bộ, Đi cấy.

## Không làm
Bảng xếp hạng, nhiệm vụ cần mạng, mua bằng tiền thật, kéo thả đồ trang trí, bán lại đồ, nhiệm vụ tuần. Không đổi luật
chơi, giá trợ giúp hay quà mỗi ngày.

## Ràng buộc
- `core/` thuần logic (không import `cc`), kiểm bằng `node tools/picture-test.js`; file .ts mới có .meta tự tạo.
- Save: thêm trường mới với giá trị mặc định cho người chơi cũ; không đổi khoá lưu `domdom.save.v1`.
- Chữ ≥ 24 px; vùng chạm ≥ 88 px với nút chính.
- Số lần vẽ: các đốm sáng và đồ trang trí dùng atlas chung, tạo sẵn theo lớp (không xen nhãn chữ giữa các hình).
- Ngôn ngữ: mọi chữ mới có bản Việt và Anh (`L(vi, en)`).
- Hỏi người dùng trước khi gộp, đưa lên web hay đẩy lên GitHub.

## Cách làm (đã chọn)
- **Nhiệm vụ và huy hiệu:** một module thuần `core/Quests.ts` (kho nhiệm vụ, chọn theo ngày, cộng tiến độ từ sự
  kiện, nhận thưởng, bậc huy hiệu) + trường mới trong Save + một màn hình `view/QuestScreen.ts`. FireflyGame báo sự
  kiện (thắng, hàng sáng, đốm sáng, gọi Chúa, lời khen). Phương án bỏ: lưu riêng một khoá khác (thêm chỗ lệch dữ liệu,
  không có lợi gì).
- **Khu rừng:** module thuần `core/Forest.ts` (100 chỗ đốm sáng sinh theo hạt giống trong các vùng cây, danh sách
  đồ trang trí với giá và chỗ) + lớp vẽ trên ảnh nền của màn hình mở đầu + bảng Trang trí. Phương án bỏ: cho kéo thả
  đồ (khó trên màn hình nhỏ, dễ che nút).
- **Giai điệu:** dân ca (người dùng chọn) thay vì giai điệu tự sinh. Bài hát là dữ liệu chữ (tên nốt + độ dài) trong
  `data/Melodies.ts`, phát bằng bộ tạo tiếng sẵn có của `services/Sound.ts`.

## Quyết định sau khi soát (tôi tự quyết, người dùng có thể đổi)
Một người đọc độc lập soát bản thiết kế và nêu hai chỗ phải đoán:
- **Quay lại màn hình mở đầu.** Màn hình mở đầu chỉ hiện lúc mở game (`showTitle()` gọi một lần), nên khu rừng và
  bảng Trang trí sẽ khó thấy, nhất là trên app Android ít khi mở lại. Thêm nút tròn **Trang chủ** (hình ngôi nhà) ở góc
  trên bên trái bảng Bản đồ: đóng bản đồ, hiện màn hình mở đầu trên màn đang chơi (vẫn tạm dừng bên dưới); "Chơi" quay
  lại đúng màn đó. Đốm sáng mới bừng lên mỗi lần màn hình mở đầu hiện (so với những đốm đã thấy, lưu trong save).
- **Đồ trang trí va với chữ/nút.** Logo và nút đặt theo tâm màn hình, còn ảnh nền dịch theo chiều cao, nên giữa máy
  16:9 và 20:9 chúng lệch nhau khoảng 100 px. Giữ nguyên bố cục màn hình mở đầu; mỗi món đặt ở chỗ trống trên **mọi**
  chiều cao 1280–1600 (có kiểm tra tự động), cột "Chỗ" ở trên chỉ là gợi ý, cỡ món có thể nhỏ lại cho vừa. Chỗ đặt
  chốt trước khi vẽ hình 3D và có trong ảnh mẫu gửi duyệt.

## Để người làm tự quyết
Bố cục chi tiết bảng Nhiệm vụ và bảng Trang trí, biểu tượng từng nhiệm vụ (dùng hình sẵn có), hình huân chương,
hiệu ứng bừng sáng, cách sinh 100 chỗ đốm sáng, tốc độ phát nốt.
