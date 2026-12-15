# Thiết kế HUD: Đom Đóm

> **Status**: Implemented (code 2026-12-11, đạt mọi tiêu chí nghiệm thu)
> **Author**: [user + Claude]
> **Last Updated**: 2026-12-11
> **Progress**: Triết lý HUD, Kiến trúc thông tin, Vùng bố cục, Đặc tả từng thành phần, Trạng thái HUD theo tình huống, Thứ bậc thông tin, Ngân sách hiển thị, Phản hồi & thông báo, Thích ứng nền tảng, Trợ năng, Tùy chỉnh cho người chơi, Tiêu chí nghiệm thu, Câu hỏi mở
> **Platform Targets**: Android + web, màn dọc 720x1280 (cao tới ~1560), chỉ chạm
> **Template**: HUD Design

---

## Triết lý HUD

**Tranh và tủ lọ là sân khấu, HUD chỉ như ánh đom đóm lặng lẽ xung quanh.** Thứ người chơi cần để chọn lọ tiếp theo thì luôn hiện rõ. Mọi thứ khác nhỏ, dịu, và chỉ sáng lên khi tới lúc dùng.

- **Luôn rõ:** tranh (nhất là 2 hàng đang thắp), tủ lọ và bệ thả.
- **Dịu đi:** hàng đầu (màn, điểm, xu) và các nút phụ (Gợi ý, Chơi lại, Quà).
  - Nút phụ được **làm mờ nhưng vẫn hiện và vẫn chạm được**: tối hơn, ít màu hơn, không bao giờ ẩn hẳn.
  - Không thu nhỏ dưới vùng chạm tối thiểu (~88 px thiết kế).
- **Sáng lên đúng lúc:** vòng Chúa khi sẵn sàng, ô "+1 bệ" khi bệ gần đầy, Gợi ý khi người chơi bị kẹt.
- **Thông báo:** ít, ngắn, không bao giờ che 2 hàng đang thắp.

*Nguồn: lựa chọn của người dùng ("Tối giản", "Làm mờ, vẫn chạm được"). Bản hiện tại trong `buildStatic()` là kiểu "đầy đủ": mọi nút luôn sáng như nhau.*

---

## Kiến trúc thông tin

### Danh sách đầy đủ

| # | Thông tin | Trong code hiện tại | Loại |
|---|---|---|---|
| 1 | 2 hàng đang thắp, điểm đã thắp | `drawPicture()`, dải sáng `picBands` | Luôn hiện |
| 2 | Tiến độ tranh | ô "12/196", `updateCounter()` | Luôn hiện, dịu |
| 3 | Lọ: số đom đóm, lấy được hay chưa, lọ "?", dây leo | `renderBoard()`, `makeJar()` | Luôn hiện |
| 4 | Bệ còn trống mấy ô | `renderPads()` | Luôn hiện |
| 5 | Mức nạp Chúa | vòng vương miện, `drawMeter()` | Luôn hiện: dịu khi đang nạp, sáng khi đầy |
| 6 | Gợi ý (10 xu), Chơi lại | nút bên trái tranh, `buildStatic()` | Luôn hiện, làm mờ |
| 7 | Số màn và nhãn "Khó" | nút "Màn N", `levelBtnLabel` | Luôn hiện, dịu |
| 8 | Số xu | ô phải hàng đầu, `coinLabel` | Luôn hiện, dịu |
| 9 | Ô "+1 bệ" (30 xu) | cuối hàng bệ, `renderPads()` | Theo tình huống: mờ, sáng lên khi bệ gần đầy |
| 10 | Lọ chạm vào sẽ gọi Chúa | vương miện nhỏ, `crownBadge()` | Theo tình huống: khi Chúa sẵn sàng |
| 11 | Bệ sắp đầy | **mới**, chưa có | Theo tình huống |
| 12 | Hướng dẫn đầu màn, mẹo, "Chúa sẵn sàng!", "Đom Đóm Chúa xN" | `toast()`, `floatText()` | Theo tình huống |
| 13 | "Dùng hỗ trợ: tối đa 2 sao" | **mới**, hiện chỉ báo ở màn thắng | Theo tình huống |
| 14 | Túi trợ giúp (7 món mua bằng xu) | nút "Trợ giúp" trên nút Gợi ý, `Hud.bag`, bảng `Screens.helpers()` | Luôn hiện |
| 14 | Còn bao nhiêu điểm thì Chúa sẵn sàng | thông báo khi chạm vòng Chúa | Khi chạm |
| 15 | Quà mỗi ngày | nút bên phải tranh, `refreshGift()` | Bỏ khỏi HUD lúc chơi |

### Phân loại

- **Luôn hiện (8):** mục 1–8.
  - Mục 1–4 là chính sân chơi (tranh, lọ, bệ, tiến độ) và hiện rõ.
  - Mục 5–8 được làm dịu theo Triết lý HUD.
- **Theo tình huống (5):** mục 9–13.
- **Khi chạm (1):** mục 14.
- **Ẩn, thế giới game tự cho thấy:** không có mục nào chỉ được truyền qua thế giới game. Riêng tiến độ tranh (mục 2), chính bức tranh sáng dần đã cho thấy; thanh mảnh chỉ bổ sung.

**Thay đổi so với bản hiện tại:**
- **Tiến độ tranh:** bỏ ô số "12/196" ở hàng đầu, thay bằng một thanh sáng mảnh, không có số, ngay dưới khung tranh.
- **Quà mỗi ngày:** chuyển ra bản đồ màn. Nút "Màn N" có chấm đỏ khi có quà chưa nhận.
- **Mới: bệ sắp đầy.** Cách thể hiện xem mục Đặc tả từng thành phần.
- **Mới: "Dùng hỗ trợ: tối đa 2 sao".** Một dòng ngắn, chỉ ở lần đầu dùng Gợi ý hoặc +1 bệ trong mỗi màn; sau đó im lặng.

*Nguồn: lựa chọn của người dùng (thanh mảnh; xu luôn hiện, dịu; Quà ra bản đồ; báo sao lần đầu dùng hỗ trợ).*

---

## Vùng bố cục

Phương án đã chọn: **B, Chơi lại lên hàng đầu; Gợi ý và Chúa đặt thấp hai bên tranh.**

```
┌─────────────────────────────────┐ ← mép trên + vùng an toàn
│ [Màn 5 •] (↻)          [xu 120] │ ① Hàng đầu
│        ┌──────────────┐         │
│        │              │         │
│        │    TRANH     │         │ ② Tranh (+ vùng thông báo)
│ (Gợi ý)│              │ (Chúa)  │ ③ Hai bên tranh, đặt thấp
│        │▬▬▬▬▬▬░░░░░░░░│         │ ④ Thanh tiến độ trên viền gỗ dưới
│        └──────────────┘         │
│   [ ][ ][ ][ ][ ][ ][+1]        │ ⑤ Bệ
│  ┌───────────────────────────┐  │
│  │          tủ lọ            │  │ ⑥ Tủ lọ (gần ngón cái)
│  └───────────────────────────┘  │
└─────────────────────────────────┘
```

1. **Hàng đầu:**
   - Trái: nút "Màn N", có chấm đỏ ở góc khi có quà chưa nhận.
   - Ngay cạnh: nút Chơi lại tròn nhỏ (hình ~64 px, vùng chạm ~88 px).
   - Phải: ô xu. Giữa để trống.
   - Cách mép trên theo vùng an toàn (xem Thích ứng nền tảng).
2. **Tranh:**
   - Khung 400–500 px, cách tính trong `placeLevel()` giữ nguyên.
   - **Vùng thông báo** nằm trên nửa tranh *không* chứa 2 hàng đang thắp: hàng thắp ở nửa dưới thì thông báo ở nửa trên, và ngược lại.
3. **Hai bên tranh** (khe rộng (720 − khung)/2 = 110–160 px):
   - Gợi ý bên trái, giá 10 xu dưới nút. Chúa bên phải, chữ "Chúa" dưới nút.
   - Cả hai đặt **thấp, ngang mép dưới tranh** (vị trí `down` hiện nay trong `placeLevel()`). Nửa trên hai bên để trống.
4. **Thanh tiến độ:**
   - Nằm **trên viền gỗ dưới của khung tranh**. Viền rộng ~38 px, (khung − `PIC_SIZE`)/2, nên không tốn thêm chiều cao và lọ không nhỏ đi.
   - Thanh mảnh 6–8 px, dài bằng phần tranh.
5. **Bệ:** giữ nguyên, ô "+1" ở cuối hàng.
6. **Tủ lọ:** giữ nguyên.

**Lớp phủ:** chữ bay (`floatText`) xuất hiện gần chỗ xảy ra sự kiện; bảng thắng/thua (`modal`) ở giữa màn như hiện tại.

**Vì sao chọn B:**
- Chơi lại ít dùng và xóa cả ván, nên đặt xa ngón cái để khó bấm nhầm.
- Gợi ý và Chúa gần bệ và gần ngón cái hơn.
- Hai bên tranh thoáng, hợp Triết lý HUD.

*Nguồn: lựa chọn của người dùng (phương án B); số đo từ `placeLevel()` và `buildStatic()`.*

---

## Đặc tả từng thành phần

"Mờ" và "dịu" nghĩa là độ sáng và độ đậm màu thấp hơn, giữ nguyên kích thước và vùng chạm. Mức cụ thể ghi ở mục Tùy chỉnh cho người chơi.

| Thành phần | Loại | Hiện gì, dạng gì | Cập nhật | Chuyển động / khi chạm |
|---|---|---|---|---|
| **Nút "Màn N"** | Luôn hiện, dịu | Nút dài "Màn 5"; màn khó "Màn 5 · Khó" chữ đỏ nhạt. Chấm đỏ góc trên phải khi có quà chưa nhận | Đầu màn; chấm đỏ khi trạng thái quà đổi | Không đập nhịp. Chạm thì mở bản đồ |
| **Chơi lại** | Luôn hiện, mờ | Nút tròn nhỏ ↻ (hình ~64 px, vùng chạm ~88 px) | — | Chạm: nếu đã thắp ≥ 1 điểm thì hỏi lại "Chơi lại màn này?" với 2 nút [Chơi lại] [Tiếp tục]; chưa thắp thì chơi lại ngay |
| **Ô xu** | Luôn hiện, dịu | Đồng xu + số | Khi số xu đổi (`save.onCoins`) | Số nảy nhẹ khi tăng hoặc giảm. Thiếu xu: ô xu rung, kèm thông báo "Không đủ xu" |
| **Thanh tiến độ** | Luôn hiện, dịu | Thanh vàng mảnh trên viền gỗ dưới tranh, dài theo tỉ lệ điểm đã thắp / tổng; không có số | Mỗi điểm thắp | Dài ra mượt (0,2 s). Khi thắng, sáng lóe một lần |
| **Gợi ý** | Mờ; sáng lên khi kẹt | Nút tròn bóng đèn, giá "10 xu" dưới nút | Kiểm tra liên tục | **Kẹt** là khi một trong hai điều sau đúng: bệ chỉ còn 1 ô trống, hoặc 8 giây không chạm *và* không còn đom đóm nào đang bay. Khi kẹt và đủ xu: hết mờ, đập nhịp nhẹ; hết kẹt thì mờ lại. Chạm thì lọ được gợi ý nảy 4 lần (như hiện tại) |
| **Túi trợ giúp** | Luôn hiện | Nút tròn (túi quà; icon `boost_bag` khi có), chữ "Trợ giúp" dưới nút, đặt trên nút Gợi ý 150 px | — | Chạm mở bảng: số xu đang có, 7 dòng (icon, tên, một dòng mô tả, nút giá). Món không dùng được thì mờ và thay mô tả bằng lý do (chữ đỏ nhạt); thiếu xu thì giá đỏ, chạm vẫn báo "Không đủ xu". Mua xong bảng tự đóng. Trong màn hướng dẫn chạm chỉ báo "Xong hướng dẫn rồi mới dùng túi trợ giúp nhé." |
| **Vòng Chúa** | Luôn hiện: dịu khi nạp, sáng khi đầy | Vòng nạp + vương miện, chữ "Chúa" dưới nút | Mỗi điểm thắp | Khi đầy: hào quang, đập nhịp, chữ bay "Chúa sẵn sàng!" (như hiện tại). Chạm thì báo còn bao nhiêu điểm |
| **Bệ** | Luôn hiện | Hàng ô, lọ trên bệ có số đom đóm | Mỗi lần lọ lên hoặc rời bệ | Lọ nảy khi lên bệ. Bệ rung khi đầy mà vẫn chạm lọ (như hiện tại) |
| **Bệ sắp đầy** | Theo tình huống | Ô trống cuối cùng có viền cam nhấp nháy chậm (~1 lần/giây). Không có chữ | Khi chỉ còn đúng 1 ô trống | Viền tắt khi có thêm ô trống hoặc ô đó được lấp |
| **Ô "+1 bệ"** | Mờ; sáng lên khi bệ sắp đầy | Ô bệ khóa, "+1" và giá 30 xu | Cùng lúc với "Bệ sắp đầy" | Sáng lên và đập nhịp nhẹ (nếu đủ xu). Đã mua rồi thì không còn ô này, chỉ còn viền cam |
| **Vương miện trên lọ** | Khi Chúa sẵn sàng | Vương miện nhỏ ở góc lọ đủ bộ 3 | Khi bộ ba thay đổi | Đập nhịp (như hiện tại) |
| **"Dùng hỗ trợ: tối đa 2 sao"** | Lần đầu dùng hỗ trợ trong màn | Chữ bay 1 dòng, cạnh nút vừa bấm (Gợi ý, +1 bệ hoặc túi trợ giúp) | Một lần mỗi màn | Bay lên rồi tan (như `floatText`) |
| **Tủ lọ** | Luôn hiện | Giữ nguyên (`renderBoard()`) | — | Giữ nguyên |

*Nguồn: lựa chọn của người dùng (bệ sắp đầy: viền cam + "+1" sáng; Gợi ý sáng khi bệ còn 1 ô hoặc 8 giây đứng yên; Chơi lại hỏi lại nếu đã thắp điểm); phần "như hiện tại" lấy từ `drawMeter()`, `renderPads()`, `shakePads()`, `hint()`, `crownBadge()`.*

---

## Trạng thái HUD theo tình huống

| Trạng thái | Khi nào | HUD thay đổi |
|---|---|---|
| Đầu màn | `startLevel()` (bắt đầu hoặc chơi lại) | Thông báo hướng dẫn hoặc tên tranh ở nửa trên tranh (hàng thắp đầu tiên ở dưới cùng). Thanh tiến độ về 0, nút phụ ở mức mờ |
| Chơi bình thường | — | Như mục Đặc tả: nút phụ mờ, hàng đầu dịu |
| Đom đóm đang bay | Lọ trên bệ đang thả đom đóm | HUD không đổi; thanh tiến độ và vòng Chúa tăng dần. Thông báo mới phải chờ (xem Phản hồi & thông báo) |
| Bệ sắp đầy | Còn đúng 1 ô trống | Viền cam ô cuối, "+1 bệ" sáng, Gợi ý sáng (nếu đủ xu) |
| Đứng yên | 8 giây không chạm và không đom đóm nào bay | Gợi ý sáng (nếu đủ xu) |
| Chúa sẵn sàng | Vòng nạp đầy (`onKingReady()`) | Vòng sáng và đập nhịp, chữ bay "Chúa sẵn sàng!", vương miện trên lọ đủ bộ 3 |
| Chúa được gọi | 3 lọ cùng màu hợp lại (`summonKing()`) | Vòng về 0 và dịu lại, chữ bay "Đom Đóm Chúa xN". Lần đầu có thông báo giải thích |
| Có bảng mở | Bản đồ, hỏi chơi lại, thua (`modalOpen > 0`) | HUD đứng yên sau lớp tối; **tạm dừng mọi đập nhịp** (hiện tại vẫn chạy) |
| Thắng | Thắp đủ điểm (`checkWin()`) | Thanh tiến độ sáng lóe, các nút không bấm được, rồi hiện bảng thắng như hiện tại |
| Thua | Bệ đầy mà không thắp được (`lose()`) | Viền cam tắt, hiện bảng "Hết chỗ trên bệ!" như hiện tại |
| Tủ lọ trống | Hết lọ trên tủ, bệ còn đang thả | Gợi ý mờ và không bao giờ sáng lên; bấm vào không trừ xu (như `hint()` hiện tại) |
| Không đủ xu | Xu < 10 (Gợi ý) hoặc < 30 (+1 bệ) | Ô xu vẫn hiện số (kể cả "0"). Nút thiếu xu **không sáng lên** khi kẹt, vẫn hiện mờ, giá xu đổi đỏ nhạt. Bấm vào vẫn báo "Không đủ xu" như hiện tại |

*Nguồn: lựa chọn "Không sáng khi thiếu xu"; các trạng thái lấy từ `update()`, `onKingReady()`, `summonKing()`, `checkWin()`, `lose()`.*

---

## Thứ bậc thông tin

| Bậc | Thành phần | Lý do | Khi bị ẩn thì cái gì thay thế |
|---|---|---|---|
| **Phải giữ** | Tranh và 2 hàng đang thắp, tủ lọ, bệ | Đây là sân chơi, không có chúng thì không chơi được | — |
| **Nên giữ** | Vòng Chúa, Gợi ý, ô xu, nút "Màn N", Chơi lại | Công cụ và thông tin để ra quyết định | — |
| **Có thể ẩn** | Thanh tiến độ, thông báo mẹo đã xem, chữ bay, viền cam | Phụ trợ | Tranh tự cho thấy tiến độ; "+1 bệ" sáng và bệ rung thay cho viền cam |
| **Luôn ẩn** | Ô số "12/196", nút Quà | Đã bỏ hoặc chuyển đi | Thanh tiến độ; chấm đỏ trên nút "Màn N" |

Khi màn hình quá chật, bỏ dần từ bậc "Có thể ẩn" trước.

---

## Ngân sách hiển thị

- **Luôn có 6 thứ:** nút "Màn N", Chơi lại, ô xu, Gợi ý, vòng Chúa, thanh tiến độ. Tất cả nằm ở hàng đầu, hai khe bên tranh và viền khung, **không đè lên tranh, bệ hay tủ lọ**.
- **Thêm tối đa cùng lúc:** 1 thông báo, 2 chữ bay, 1 viền cam. Tổng cộng không quá 10 thứ.
- **Diện tích:** hàng đầu chiếm ~7% chiều cao màn. Chỉ thông báo được đè lên tranh, và tối đa nửa tranh: nửa không có hàng đang thắp.
- **Đập nhịp:** tối đa **2 nút đập nhịp cùng lúc**. Thứ tự ưu tiên: Chúa, rồi "+1 bệ", rồi Gợi ý. Nút thứ 3 chỉ sáng, không đập nhịp. Vương miện trên lọ thuộc tủ lọ nên không tính.
- **Khi vượt ngân sách**, bỏ theo thứ tự: thông báo mẹo, rồi chữ bay, rồi viền cam, rồi thanh tiến độ.

---

## Phản hồi & thông báo

| Loại | Khi nào | Ở đâu | Thời gian | Ưu tiên | Nếu đang có thông báo khác |
|---|---|---|---|---|---|
| Không đủ xu | Bấm Gợi ý hoặc "+1 bệ" khi thiếu xu (`spend()`) | Vùng thông báo | 2,2 s | Cao | Thay ngay |
| Còn N điểm tới Chúa | Chạm vòng Chúa | Vùng thông báo | 2,4 s | Cao | Thay ngay |
| Giải thích Chúa lần đầu | Lần gọi Chúa đầu tiên | Vùng thông báo | 3,5 s | Cao | Chờ thông báo trước tan; **không bao giờ bị bỏ** |
| Đầu màn: hướng dẫn màn 1, màn khó, mẹo Chúa, tên tranh | `startLevel()` | Vùng thông báo | 1,4–4,5 s (như hiện tại) | Vừa | Chờ; nếu chờ quá 5 s thì bỏ |
| "Chúa sẵn sàng!" | Vòng Chúa đầy | Chữ bay trên vòng Chúa | ~1,2 s | — | Không xếp hàng, hiện ngay |
| "Đom Đóm Chúa xN" | Gọi Chúa | Chữ bay tại chỗ Chúa xuất hiện | ~1,2 s | — | Không xếp hàng |
| "Dùng hỗ trợ: tối đa 2 sao" | Lần đầu dùng hỗ trợ trong màn | Chữ bay cạnh nút vừa bấm | ~1,2 s | — | Không xếp hàng |

**Luật chung:**
- **Một thông báo mỗi lúc.**
  - Phản hồi cho thao tác của người chơi thì hiện ngay, thay thông báo đang có.
  - Thông báo do game tự phát thì xếp hàng chờ.
  - Hiện tại `toast()` luôn xóa thông báo cũ và chưa có hàng chờ, nên phần này cần sửa code.
- **Chạm vào thông báo để tắt sớm.** Khi đó thông báo kế tiếp trong hàng chờ hiện luôn.
- **Khi có bảng mở**, thông báo chờ tới lúc bảng đóng.
- **Bắt đầu màn mới** thì xóa hàng chờ.
- **Chữ bay:** tối đa 2 cùng lúc. Chữ thứ 3 thay chữ cũ nhất.

*Nguồn: lựa chọn của người dùng (ngân sách, hàng chờ, chạm để tắt); thời gian lấy từ các lệnh `toast()` trong `FireflyGame.ts`.*

---

## Thích ứng nền tảng

- **Màn 16:9 (720x1280) và web trên máy tính:** không có khoảng thừa, tranh thường chỉ 400 px. Bố cục như mục Vùng bố cục.
- **Máy màn dài (~720x1560):** khoảng thừa chia như `placeLevel()` hiện nay; hàng đầu luôn sát mép trên.
- **Vùng an toàn** (tai thỏ, camera đục lỗ, góc bo, thanh vuốt Android):
  - **Mép trên:** hàng đầu tránh tai thỏ, dùng `sys.getSafeAreaRect()`.
  - **Mép dưới:** tủ lọ tránh thanh vuốt, để người chơi không lỡ tay vuốt về màn hình chính khi chạm hàng lọ cuối.
  - **Chỗ lấy bù:** lấy từ khoảng thừa trước. Chỉ khi không còn khoảng thừa thì lọ mới nhỏ đi vài px; điều này chỉ xảy ra trên máy vừa ngắn vừa có tai thỏ.
  - Hiện code chưa xử lý vùng an toàn.
- **Web trên máy tính:** HUD nằm gọn trong cột 720 ở giữa; chuột hoạt động như chạm.
- **Nút Back của Android** (hiện không làm gì):

  | Đang ở đâu | Back làm gì |
  |---|---|
  | Có bảng hỏi (chơi lại?, mua thêm bệ…) | Đóng bảng, giống bấm "Tiếp tục" hoặc nút không phải hành động |
  | Bảng thắng hoặc thua | Mở bản đồ màn |
  | Đang chơi, không có bảng | Mở bản đồ màn |
  | Đang ở bản đồ màn | Hỏi "Thoát game?" |

- **Hướng màn hình:** luôn dọc.

*Nguồn: lựa chọn của người dùng (Back: đóng bảng / mở bản đồ); `placeLevel()`, `layout()`.*

---

## Trợ năng

Chưa có mức trợ năng cho cả project (`design/accessibility-requirements.md` chưa có), xem Câu hỏi mở. Kiểm tra riêng phần HUD:

- **Vùng chạm ≥ 88 px thiết kế (~44 pt):**
  - Nút "Màn N" chỉ cao 58 → nới vùng chạm vô hình lên 88.
  - Chơi lại: hình 64, vùng chạm 88.
  - Gợi ý và Chúa 92: đạt.
  - Ô bệ và "+1 bệ" 80: thiếu một chút, chấp nhận.
  - Lọ ở màn 8 cột ~79 px và sát nhau: **giới hạn đã biết** (muốn to hơn phải bớt cột, tức là đổi độ khó).
- **Cỡ chữ:**
  - Mọi chữ trong HUD **tối thiểu 24 px thiết kế** (~12 px trên điện thoại rộng 360). Chú thích dưới nút ("Chúa", giá xu) đang 20–22 px, cần nâng lên.
  - **Chữ trong ô thông báo 28 px** (~14 px thật, mức tối thiểu của luật game-ui-design cho chữ đọc nhiều dòng). Hiện đang 24 px.
- **Độ tương phản:** khi làm mờ nút, chỉ làm mờ nền và biểu tượng; chữ giá và chú thích giữ độ tương phản ≥ 4.5:1 trên nền đêm (đã có bóng chữ `shadowed()`).
- **Không chỉ dựa vào màu:**
  - "Bệ sắp đầy" có cả viền nhấp nháy, không chỉ màu cam.
  - Màn khó có chữ "Khó", không chỉ màu đỏ.
  - Thiếu xu thì nút không sáng, giá đổi đỏ.
  - Chuyện ghép màu lọ cho người mù màu là vấn đề của cả game, xem Câu hỏi mở.
- **Giảm chuyển động:** mọi nhịp đập và nhấp nháy chậm hơn 3 lần/giây, không có chớp sáng toàn màn hình. Tùy chọn tắt chuyển động cần màn Cài đặt (chưa có), xem Câu hỏi mở.
- **Trình đọc màn hình:** không hỗ trợ, vì Cocos vẽ lên canvas. **Giới hạn đã biết.**

*Nguồn: lựa chọn của người dùng (chữ tối thiểu 24 px); kích thước lấy từ `buildStatic()`, `renderPads()`, `placeLevel()`.*

---

## Tùy chỉnh cho người chơi

**Game chưa có màn Cài đặt**, nên người chơi chưa chỉnh được gì. Nếu thêm màn này sau, nên có: âm thanh và nhạc (khi game có tiếng), rung, giảm chuyển động, và dấu phụ cho người mù màu.

**Thông số cho người làm game** (hằng số trong code, chỉnh khi chơi thử):

| Thông số | Mặc định |
|---|---|
| Nút mờ: độ sáng / độ đậm màu | 70% / 60% |
| Thời gian "đứng yên" trước khi Gợi ý sáng | 8 s |
| Ngưỡng "bệ sắp đầy" | còn 1 ô trống |
| Số nút đập nhịp tối đa cùng lúc | 2 |
| Thông báo mẹo chờ tối đa | 5 s |
| Nhịp nhấp nháy viền cam | ~1 lần/giây |
| Cỡ chữ tối thiểu | 24 px thiết kế; chữ thông báo 28 px |

---

## Tiêu chí nghiệm thu

Kiểm tra trong trình duyệt ở khổ 720x1280 và 720x1560.

- [x] Không thành phần HUD nào đè lên khung tranh, bệ hay tủ lọ, trừ thông báo nằm trong nửa tranh không có hàng đang thắp.
- [x] Hàng đầu chỉ có "Màn N", nút ↻ và ô xu; không còn ô "12/196", không còn nút Quà cạnh tranh; "Màn N" có chấm đỏ khi có quà chưa nhận.
- [x] Thanh tiến độ trên viền gỗ dài ra theo điểm thắp và đầy khi thắng. Cỡ lọ (`cell`) ở màn 1 và màn 5 bằng đúng trước khi sửa.
- [x] Gợi ý và Chơi lại mờ khi chơi bình thường. Gợi ý sáng và đập nhịp khi bệ còn 1 ô hoặc sau 8 s đứng yên, nhưng không sáng khi xu < 10.
- [x] Bệ còn đúng 1 ô trống: ô đó có viền cam nhấp nháy; "+1 bệ" sáng nếu đủ 30 xu. Viền tắt khi có thêm ô trống.
- [x] Không bao giờ có quá 2 nút đập nhịp cùng lúc.
- [x] Hai thông báo tự phát liên tiếp: cái sau chờ cái trước tan. Chạm vào thông báo thì nó tắt. "Không đủ xu" hiện ngay lập tức.
- [x] Bấm ↻ sau khi đã thắp điểm thì có bảng hỏi lại; chưa thắp điểm nào thì chơi lại ngay.
- [x] Nút Back: có bảng thì đóng bảng; đang chơi thì mở bản đồ; ở bản đồ thì hỏi thoát game.
- [x] Mọi chữ trong HUD ≥ 24 px, chữ thông báo 28 px; vùng chạm của "Màn N", ↻, Gợi ý, Chúa ≥ 88 px.
- [x] Giả lập máy có tai thỏ: hàng đầu không bị che.
- [x] Bot cân bằng (`tools/balance-bot.js`) cho tỉ lệ thắng như trước, tức độ khó không đổi.

**Kết quả kiểm tra 2026-12-11** (bản web, khổ 720x1559 và 720x1280):
- Cỡ lọ màn 1 là 109, màn 5 là 81, giống code trước khi sửa, kể cả khi giả lập tai thỏ 80 px và thanh cử chỉ 40 px.
- Bot, người chơi thường, 2000 ván mỗi màn: màn 6 thắng khoảng 94,5%, màn 15 khoảng 78,6%.
- Nút Back ở bản đồ: bản app Android hỏi "Thoát game?". Bản web, kể cả bản Play Store đóng gói từ web, không tự đóng được, nên báo "Bấm Back lần nữa để thoát" và Back lần hai trong 2 giây mới thoát.
- Câu thông báo được viết lại, mỗi dòng ≤ ~26 ký tự, để không bị xuống dòng lẻ khi hiện ở nửa dưới tranh.

---

## Câu hỏi mở

1. Chưa có bản đồ hành trình người chơi; ngữ cảnh trong spec này được suy ra từ code.
2. Chưa có mức trợ năng cho cả project, kể cả chuyện người mù màu ghép màu lọ → chạy `/ux-design accessibility`.
3. Quà chuyển ra bản đồ màn thì bản đồ cần nút Quà → spec `/ux-design map`. *(Tạm thời: nút Quà ở góc trên phải thẻ bản đồ, có chấm đỏ.)*
4. Có thêm màn Cài đặt không, và nút của nó đặt ở đâu (hàng đầu có chỗ trống ở giữa)?
5. Game chưa có âm thanh và rung, mọi phản hồi hiện chỉ bằng hình.
6. Dùng hỗ trợ lần 2 thì còn 1 sao nhưng spec chỉ báo ở lần đầu. Có cần báo thêm không?
7. ~~`cocos-src/HUONG-DAN-COCOS.md` vẫn ghi vòng Chúa "cạnh nút Chơi lại".~~ Đã sửa 2026-12-11.
8. Ba mẫu tương tác mới chưa có trong thư viện mẫu (`design/ux/interaction-patterns.md` chưa có), làm sau bằng `/ux-design patterns`:
   - "làm mờ, sáng lên đúng lúc"
   - "hàng chờ thông báo"
   - "hỏi lại trước khi xóa tiến độ"

---

## Túi trợ giúp (15/12/2026)

| Món | Giá | Làm gì | Mờ khi |
|---|---|---|---|
| Gợi ý | 10 | lọ nên chạm nảy 4 lần | không có lọ chạm được |
| Thêm 1 bệ | 30 | mở ô bệ khoá | đã mở |
| Soi lọ | 20 | lật mọi lọ "?" đang bị úp | không còn lọ úp ngoài tầm với |
| Gỡ dây leo | 25 | bỏ hết dây leo | không còn dây leo |
| Xáo tủ | 30 | chia lại lọ trên các ô cũ: màu đang cần ra ô với tới được trước, lọ có dây leo xuống cuối | tủ còn dưới 2 lọ |
| Trả lọ về tủ | 30 | lọ trên bệ (ưu tiên lọ hết chỗ thắp, rồi lọ nhiều đom đóm) về ô trống chạm được | bệ trống |
| Nạp vương miện | 50 | vương miện đầy ngay; có sẵn 3 lọ cùng màu trên bệ thì Chúa bay luôn | vương miện đã đầy |

Mỗi món tính một lần dùng hỗ trợ (1 lần: tối đa 2 sao; từ 2 lần: 1 sao). **Hộp thua** xếp các cách cứu thành nút dài:
"+1 bệ" (nếu còn khoá), "Trả lọ về tủ" (nếu có lọ trên bệ), "Nạp vương miện" (chỉ khi nạp xong gọi được Chúa ngay); nút "Chơi lại" ở dưới.
