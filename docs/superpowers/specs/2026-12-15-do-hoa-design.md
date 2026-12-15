# Cài đặt mức đồ hoạ và số đếm bằng hình (15/12/2026)

## Vì sao

Đo Màn 100 (tranh 36×36, 1296 đom đóm, tối đa 70–80 con bay cùng lúc), trên máy tính dev:

- Mức cao: 54–58 khung/giây, xử lý 5–8 ms mỗi khung, khoảng 180–230 lần vẽ.
- Mức thấp: gần như không nhẹ hơn (7 ms, 140–170 lần vẽ).
- Màn đứng yên: đã tốn khoảng 125 lần vẽ.

Nguyên nhân nặng nhất là 59 nhãn chữ trong tủ: 41 số đếm trên lọ, 10 số trên thẻ dây leo. Mỗi `Label` có texture riêng nên cắt mạch vẽ hai lần mỗi lọ. Ngoài ra số đếm trên bệ đổi liên tục khi đom đóm bay, mỗi lần đổi phải vẽ lại chữ. Đom đóm bay kiểu mới chỉ thêm khoảng 1 lần vẽ mỗi con.

Người dùng hỏi thêm một màn cài đặt mức đồ hoạ, và đã duyệt cả hai việc ("Làm cả hai").

## Mục tiêu

1. **Cài đặt "Đồ hoạ"** trong bảng Cài đặt, bấm để đổi vòng Tự động → Cao → Thấp, có lưu lại.
   - Tự động: đoán theo máy như hiện nay (`autoTier`). Nút ghi "Tự động (Cao)" hoặc "Tự động (Thấp)" để người chơi biết máy đang ở mức nào.
   - Kiểu đom đóm bay (`gfx.fancy`) đổi ngay khi bấm.
   - Độ nét ảnh (atlas HD) đổi ở lần mở game sau. Khi mức đã chọn khác với ảnh đang dùng, bảng hiện dòng chữ nhỏ báo điều này. Không tải lại game, để không mất màn đang chơi.
2. **Số đếm bằng hình:** số trên lọ (cả trong tủ lẫn trên bệ) và số trên thẻ dây leo vẽ bằng sprite `digit_0`…`digit_9`, nằm chung atlas với lọ. Nhờ vậy cả tủ vẽ được trong vài lần.
   - Sprite chữ số do phiên vẽ 3D làm (nét trắng, tô màu bằng `Sprite.color`, cao 64 px, rộng theo từng chữ).
   - Chưa có các sprite này thì game giữ nhãn chữ như cũ, nên hai nhánh gộp theo thứ tự nào cũng chạy.

## Không làm

- Không đổi luật chơi, giá, bố cục màn chơi.
- Không đổi các nhãn còn lại: chữ trên nút, giá "+1"/30 trên ô mua bệ, HUD. Các nhãn này ít, nằm ngoài tủ.
- Không tải lại atlas ngay trong lúc chơi.

## Cách làm (đã chọn)

- Logic thuần đặt trong `core/Display.ts` (không import `cc`) để kiểm tra được bằng `tools/picture-test.js`. Gồm đọc lựa chọn đã lưu, lựa chọn kế tiếp, mức thực tế và cách xếp chữ số.
- `Save.settings.gfx: 'auto' | 'high' | 'low'`. Save cũ không có trường này thì coi là 'auto'.
- `Widgets.mkCount()` trả về `{ node, set(n) }`: dùng sprite chữ số khi `hasArt('digit_0')`, còn không thì dùng `Label`. `makeJar` và `drawVines` dùng hàm này. `PadsView.updateCounts` gọi `set`.

Hướng khác đã cân nhắc: đưa nhãn số lên một lớp riêng phía trên tủ, đặt chế độ cache CHAR. Hướng này bỏ, vì nhãn phải bám theo lọ khi lọ nảy, lật hay bay, và mỗi lần đổi số vẫn phải vẽ lại chữ.

## Kiểm tra

- `node tools/picture-test.js`: thêm kiểm tra cho logic trong `core/Display.ts`.
- tsc, build, mở trong trình duyệt:
  - Bảng Cài đặt đủ chỗ ở cả hai thứ tiếng.
  - Đổi mức thì đom đóm bay đổi kiểu ngay, và mức đã chọn còn nguyên sau khi tải lại trang.
- Sau khi có sprite chữ số: đo lại Màn 100 (số lần vẽ lúc đứng yên và khi chơi, thời gian mỗi khung), so với số liệu ở trên.
