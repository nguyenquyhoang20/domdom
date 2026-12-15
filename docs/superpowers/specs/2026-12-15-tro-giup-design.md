# Trợ giúp mua bằng xu — thiết kế ngắn

Ngày 15/12/2026. Người dùng duyệt ("Ổn, làm luôn đi").

## Vì sao
Game có xu (thắng màn lần đầu 20 + 10/sao, chơi lại 5, quà mỗi ngày 20–150, màn khó +20) nhưng chỉ tiêu được vào gợi ý
(10 xu) và +1 bệ (30 xu). Người dùng muốn thêm các trợ giúp mua bằng xu để xu có giá trị và người chơi có cách gỡ
những lúc kẹt.

## Mục tiêu
- Năm trợ giúp mới, trả xu ngay lúc dùng (không có túi đồ hay cửa hàng):

  | Trợ giúp | Giá | Làm gì | Dùng được khi |
  |---|---|---|---|
  | Soi lọ | 20 | lật mọi lọ "?" trong tủ | còn lọ úp |
  | Gỡ dây leo | 25 | bỏ hết dây leo khoá lọ | còn lọ bị khoá |
  | Xáo tủ | 30 | trộn chỗ các lọ trong tủ, lọ có màu đang cần ra ô với tới được trước | còn ≥ 2 lọ trong tủ |
  | Trả lọ về tủ | 30 | đưa một lọ từ bệ về một ô trống trong tủ, giải phóng bệ | có lọ trên bệ |
  | Nạp vương miện | 50 | Đom Đóm Chúa sẵn sàng ngay | vương miện chưa đầy |

- Nút **Túi trợ giúp** trên màn chơi, phía trên nút bóng đèn. Bấm mở bảng liệt kê cả 7 trợ giúp (gợi ý, +1 bệ và 5
  món mới) với giá và số xu đang có. Món không dùng được thì mờ, kèm lý do ngắn.
- Hộp thoại thua thêm **Trả lọ về tủ** (luôn cứu được vì giải phóng một bệ) và **Nạp vương miện** (chỉ hiện khi nạp xong
  gọi được Chúa ngay), cạnh +1 bệ.
- Mỗi trợ giúp tính là một lần dùng hỗ trợ (luật sao giữ nguyên: 1 lần → tối đa 2 sao, ≥ 2 lần → 1 sao).

## Không làm
Túi đồ/kho trợ giúp, cửa hàng, mua bằng tiền thật, quà tặng trợ giúp. Không đổi giá gợi ý và +1 bệ.

## Ràng buộc
- Logic nằm trong `core/GameModel.ts` (không import `cc`, ES2015), kiểm tra được bằng `node tools/picture-test.js`.
- Tổng số đom đóm trong tủ + bệ + đã thắp luôn bằng tổng số điểm của tranh.
- Không sửa `view/Art.ts`, `view/Widgets.ts`, atlas: nhánh `giao-dien-3d` đang vẽ lại những chỗ đó. Icon trợ giúp tra
  theo tên sprite `boost_bag`, `boost_reveal`, `boost_vines`, `boost_shuffle`, `boost_return`, `boost_king`; chưa có
  thì vẽ tạm bằng hình đơn giản. Session vẽ giao diện sẽ vẽ các sprite đó theo kiểu 3D.

## Cách làm (đã chọn)
Trả xu ngay lúc dùng, như gợi ý và +1 bệ bây giờ — đơn giản nhất, khớp với cách game đang tiêu xu. Phương án mua trước
rồi cất trong túi bị bỏ vì cần thêm cửa hàng, kho và dữ liệu lưu mới; để dành cho khi muốn tặng trợ giúp làm quà.

## Để người làm tự quyết
Vị trí ô trống khi trả lọ (ưu tiên ô với tới được), lọ nào được trả (ưu tiên lọ không còn điểm để thắp, rồi lọ nhiều
đom đóm nhất), cách xáo (ưu tiên màu đang cần), chữ và bố cục bảng.
