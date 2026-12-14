# Tranh rõ: vẽ tay lại tranh các màn Đom Đóm

Ngày 13/12/2026. Thiết kế ngắn, người dùng đã duyệt ("Làm tranh mẫu").

## Vì sao
Nhiều tranh hiện tại không cho biết đó là con gì, nhân vật gì: rùa, ốc, mèo ngủ chỉ là những cục màu. Người dùng muốn tranh nhìn vào là nhận ra ngay, rõ như tranh thêu mẫu họ gửi. Mong muốn là người chơi thấy hình hiện dần khi thắp sáng và có cảm giác "à, là con cáo!" khi xong màn.

## Nguyên nhân (đã đo trong code)
- Lưới nhỏ: 15–28 hạt mỗi cạnh (`TIER_SIZE` trong `data/Levels.ts`). Tranh mẫu khoảng 55.
- Tranh ghép tự động từ hình tròn, bầu dục, đa giác (`PixelArt.ts`, `Pictures.ts`). Ở lưới nhỏ, hình bị vỡ thành cục.
- Không có viền tối quanh nhân vật. Nhân vật chỉ chiếm khoảng nửa khung, nhiều con không có mặt.
- Lúc chơi, hạt chưa thắp to bằng 42% ô, hạt đã thắp 80% kèm quầng sáng (`view/PictureView.ts`), nên tranh lấm tấm.

## Mục tiêu
- Mỗi tranh có một nhân vật hoặc đồ vật chính nhận ra ngay. Con vật có mắt và má, chiếm khoảng 2/3 khung.
- Viền tối một hạt quanh nhân vật chính.
- Vẫn là tranh đêm đúng chất đom đóm. Nền ít chi tiết để nhân vật nổi.
- Tranh hoàn thành trông liền như tranh thêu: hạt đã thắp gần khít ô, quầng sáng nhẹ hơn.

## Không làm
- Không chép tranh hay giao diện của game mẫu (nhím dưới lá, cuộn chỉ, bảng đếm). Tranh là của riêng Đom Đóm.
- Không đổi cách chơi (lọ đom đóm, thắp theo hàng).

## Thất bại nếu
- Tranh rõ hơn nhưng điện thoại yếu bị giật.
- Màn đầu dài đến mức người mới bỏ game.

## Ràng buộc
- Mỗi hạt sáng gồm 3 phần vẽ (hạt, quầng, lõi). Lưới to nhất an toàn khoảng 36×36 (1.296 hạt).
- Lưới to thì màn chơi dài hơn: phải cân lại độ khó bằng `tools/level-bot.js`.
- 100 màn, 48 chủ đề, mỗi chủ đề dùng 2 lần (bản đơn và bản có cảnh).

## Cách làm
Đã cân nhắc ba hướng:
- **Vẽ tay từng tranh** (đã chọn). Rõ nhất, miễn phí, đồng bộ phong cách, nhưng tốn công vẽ.
- **AI (Scenario) rồi thu nhỏ xuống lưới hạt.** Cần tài khoản trả phí, ảnh thu nhỏ hay bị nhoè và không đồng bộ.
- **Sửa cách ghép tự động** (thêm viền, thêm mặt). Rẻ nhất, nhưng vẫn là hình khối nên không đủ rõ.

## Kế hoạch đã chốt
1. Làm trước 3 tranh mẫu (cáo, cú, mèo) và ảnh so sánh cũ với mới. Người dùng duyệt xong mới vẽ cả bộ.
2. Vẽ tay lại 48 chủ đề. Màn đầu là nhân vật to, đơn giản; chặng cuối có cảnh đầy đủ.
3. Lưới tăng dần từ 20×20 lên 36×36 theo chặng.
4. Hạt đã thắp to gần khít ô, quầng sáng nhẹ hơn. Hạt chưa thắp vẫn mờ để đoán được hình.
5. Cân lại độ khó và thử trên máy yếu.

## Bổ sung: bình đom đóm rõ và màu khác xa nhau
Người dùng duyệt kế hoạch và muốn "ảnh rõ hơn nữa, cả bình chứa đom đóm". Mẫu: `tranh-ro/mau-binh.png`.

**Vấn đề đo được:**
- Trong ảnh chụp tủ bình hiện tại:
  - màu bình bị pha trắng nên nhạt;
  - bình chưa lấy được tối gần như đen;
  - đom đóm bên trong chỉ là chấm trắng li ti.
- Nhiều cặp màu trong cùng một tranh gần như trùng nhau (khoảng cách màu ΔE dưới 15): ba màu trời, hai màu cỏ, thân cú và cành cây. Bình mang hai màu này thì không phân biệt được, dù vẽ bình kiểu gì.

**Cách sửa:**
- **Màu trong tranh:** mọi cặp màu trong cùng một tranh cách nhau ΔE ≥ 20 (CIE76).
  - Trời đổi thành xanh đậm, tím chàm và xanh lam. Cỏ sáng hơn.
  - Màn 1–4 và tranh hướng dẫn giữ hình vẽ, chỉ chỉnh màu nào phạm luật.
- **Lòng bình:** đổ đầy chính màu đó, đậm dần lên phía nắp. Đom đóm là một đống hạt sáng vẽ y như hạt đã thắp trên tranh, để người chơi khớp "hạt trong bình" với "hạt trên tranh".
- **Bình lấy được ngay:** sáng, có quầng màu và đốm sáng trên hạt.
- **Bình chưa lấy được:** tối hơn, không quầng, không đốm sáng, nhưng vẫn đọc ra màu.
- **Màu tối (mực, xanh đậm):** hạt có viền sáng mảnh để không chìm vào lòng bình.
- **Giữ nguyên:** nhãn số, bình phủ vải "?", dây leo.

## Để người làm tự quyết
Bảng màu cụ thể, cách lưu tranh vẽ tay trong code, chi tiết từng nền cảnh.

## Đã làm (14/12/2026, nhánh `tranh-ro`)
- **Tranh:** cả 48 chủ đề vẽ tay lại theo 4 nhóm A–D. Người dùng duyệt từng nhóm qua ảnh `tranh-ro/nhom-A.png` … `nhom-D.png`; ảnh tổng 96 màn là `tranh-ro/tat-ca-1.png` … `tat-ca-4.png`. Tranh ghép tự động cũ (`Pictures.ts`) đã bỏ.
- **Lưới:** 20, 21, 22, 24, 25, 26, 28, 30, 33, 36 điểm mỗi cạnh theo chặng.
- **Hạt:** hạt ngủ 0,72 ô, hạt thức 0,84 ô, hạt đã thắp 0,98 ô đúng màu, quầng 1,7 ô nhẹ và đốm sáng. Màu tối chỉ có hạt. Không phải bỏ đốm sáng: Màn 100 (1.296 hạt) dùng 2.310 node và khoảng 15,9 ms một khung, bản cũ 15,6 ms.
- **Bình:** như phần bổ sung; xem `tranh-ro/binh-man48.jpg`.

**Khác với thiết kế:**
- **Luật chơi đổi để giữ độ khó.** Tranh vẽ tay có viền và chi tiết, nên một màu hay bị ngắt bởi dải trời. Lọ chứa điểm ở cả hai phía phải đứng chờ trên bệ suốt dải trời, làm kẹt bệ; từ chặng 4, tỉ lệ thắng thấp hơn mục tiêu 7–31 điểm dù bảng độ khó đã ở mức dễ nhất. Người dùng chọn:
  - chia lọ theo đoạn: một lọ không chứa điểm ở hai phía của hàng thiếu màu đó, tối đa 60 lọ;
  - thắp **3 hàng** một lúc thay vì 2.
  Sau khi cân lại, mọi chặng lệch mục tiêu không quá 1,5 điểm.
- **Thời gian chơi:** Màn 5–14 trung bình 30 giây, tranh cũ 24 giây (tranh to hơn); không màn nào quá 240 giây.
- **Vẽ khác dự tính:** cá Koi vẽ nhìn ngang (nhìn từ trên trông như người); xe đạp vẽ nét không viền (viền lấp kín lòng bánh xe); tia đèn hải đăng chỉ làm sáng một bậc trời và chếch lên.
- **Tên đã đổi:** Mèo ngủ → Mèo tam thể (Calico cat); Moon rabbit → Jade rabbit, Moon palace → The moon palace; Mushroom grove → Mushroom forest; Kite flying → Flying a kite.
