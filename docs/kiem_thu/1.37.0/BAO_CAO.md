# Báo cáo 1.37.0 — bé trên khung thẻ, giờ học, 26 món mới (01/01/2027)

Người dùng xem bản mẫu bé rồi dặn: "có nhé, với thêm nhiều động tác nữa nhé, động tác liên quan đến mùa nè, và nếu được thì vẽ thêm nhiều
vật phẩm nữa nhé. 1 điều là hiện tại coi vậy chứ nhà hơi ít diện tích, không trang trí được gì nhiều". Bản gốc: 1.36.7. Nhánh
`claude/amazing-euler-ei3fqv`. **Không thêm khoá lưu trữ, `config.json` y nguyên, không gọi Gemini.** Chi tiết Claude chọn, người dùng chưa xem trên máy.

## 1. Đã làm

| Phần | Có gì |
|---|---|
| **Bé trên khung thẻ** | StackChan nhỏ đứng ở chỗ trống sẵn có giữa tên cây và số thẻ. 54 việc bé tự chọn, 30 việc theo mùa / dịp: kotatsu + quýt, giã mochi, múa lân, nồi bánh chưng, hứng hoa anh đào, cưỡi cờ cá chép, che ô, đập dưa hấu, đá bào, pháo hoa que, rước đèn ông sao, nướng khoai, nhảy vào đống lá, khắc bí ngô, trượt tuyết… Xem nhanh: `docs/video/be_theo_mua.gif` |
| **Phản ứng khi chấm thẻ** | Khoảng một giây rồi làm tiếp việc đang dở. "Lại" thì cổ vũ, không buồn. Bấm vào bé thì bé vui |
| **Mặc đồ** | Đúng bộ StackChan đang mặc, kể cả đồ tự vẽ; mùa đông mà cổ trống thì quàng khăn đỏ |
| **Giờ học (pomodoro)** | Nút cạnh nút chấm: 25 / 15 / 45 phút, nghỉ 5 / 3 / 10. Bé đi tới lá cờ; giờ nghỉ bé xếp một món 5 bước, mỗi giờ nghỉ một món khác. Không chặn thẻ, không tính xu, để yên 3 phút thì đồng hồ đợi |
| **26 món mới** | Trong nhà 15: tủ sách lớn, lò sưởi, bàn máy tính, cây mèo, máy hát đĩa, ghế lười, kệ cây treo tường, bản đồ thế giới, rèm vải chàm, lò nướng bánh, máy pha cà phê, tủ bánh ngọt, kính thiên văn, đống thú bông, chuông trăng sao. Ngoài sân 11: lều cắm trại, bếp lửa trại, xe đạp giỏ hoa, võng, hố cát, cầu trượt, chuồng thỏ, giàn nho, xe kem, cối xay gió, nhà trên cây. Giá 160–980 xu, cả bộ 9.980 xu |
| **14 việc mới của StackChan** | Gắn với món mới (81 việc): nằm võng, cho thỏ ăn, nướng bánh mì, ngắm sao bằng kính… mỗi việc một câu tiếng Nhật, đủ chữ Anh / Trung / Hàn / Đức / Pháp |
| **Nới nhà** | **Chưa làm vào add-on** — 3 cách, có ảnh: `docs/ke_hoach_noi_nha/KE_HOACH.md` |

Tắt bé: ⚙ → Giao diện → **Bé trên khung thẻ** → Ẩn. Cảnh khi ôn để Đứng yên / Mờ, hoặc máy bật giảm chuyển động: bé ngồi yên. Phóng to thẻ:
bé ẩn. Cửa sổ hẹp dưới khoảng 800 px: không đủ chỗ nên bé ẩn.

## 2. Test

| Bộ | Kết quả trên gói 1.37.0 |
|---|---|
| `core/test_137.py` + `.js` (mới) | 34/34 + 20/20: 26 món mua / đặt / lưu; mã 1.36.7 thật mở ví đó, mua thêm, lưu, rồi lên lại 1.37 vẫn đủ 26 món đúng chỗ; 54 việc × 6 bề ngang; 20.000 khung hình với lệnh bừa; 300 dữ liệu đồng hồ hỏng |
| `anki/e2e_137.js` (mới) | 39/39 trên Anki 26.9.4 và 23.10.1: bé đúng mép khung, không đè chữ ở 9 cỡ cửa sổ × 2 mặt thẻ |
| Mọi mục của `run_all.sh` | 78/78 |
| Hồi quy trong Anki 26.9.4 | 36 kịch bản cũ đạt: `114` `116` `117` `119` `1223` `1226` `123` `1251` `1259` `1261` `128` `128_fix` `130` `1301` `1303` `131` `1311` `1314` `132` `1322` `132b` `134` `1353` `1354` `1354b` `1355` `1356` `1356b` `136` `1361` `1362` `1363` `1367` `dongvuon` `fuzz` `nhayanh` (ảnh trong thẻ vẫn 0 khung nháy) |
| Anki 23.10.1 | `134` 87, `128` 72, `1355` 25 |
| Cài đè trong Anki thật | từ 1.35.6, 1.36.6, 1.36.7: 18/18 mỗi bản |
| Hạ về 1.36.7 rồi lên lại | 4/4 + 10/10 + 19/19 |
| Độ nặng của bé | trung bình 0,05 mili giây mỗi khung, 12 khung / giây (đo trong Chromium của máy test) |

Ba kịch bản cũ không đạt ở lượt chạy đầu: `1303` là lỗi thật (nhãn "Mới", mục 3); `130` đếm nút Album trong khi từ 1/1 có thêm nút Kỷ niệm của
Giáng sinh (sửa bài test); `131` trượt 3 mục bấm vào khách, chạy lại thì 89/89 và bản 1.36.7 cũng 89/89 — nhiều khả năng do chó Shiba đi
ngẫu nhiên ngang qua chỗ bấm, chưa bắt lại được lần nào để chắc chắn. Phần sửa màu nhãn và ô của bé làm sau lượt hồi quy lớn; sau đó chạy lại
`run_all.sh`, `137`, `130`, `1303`, `134`, `128`, `1355`, `nhayanh`, cài đè và hạ bản.

## 3. Lỗi tìm thấy khi test, đã sửa trước khi đóng gói

- Bấm vào bé không có phản ứng: hàng trên của bảng ôn thấp hơn chân bé một khe, cú bấm rơi vào khe (sửa: bắt ở cả bảng ôn).
- "Nghỉ luôn" giữa giờ vẫn được tính là xong một giờ học.
- Bé nhảy lúc cầm ô hoặc nâng đồ thì nóc ô / món đồ bị cắt ở mép trên.
- Ba giờ nghỉ liền xếp ba người tuyết giống nhau: nay mỗi giờ nghỉ một món (thêm chồng sách, bánh kem, mâm bánh trăng).
- Cửa sổ hơi hẹp là bé biến mất: nay vẽ nhỏ lại trước, hết chỗ mới ẩn.
- Nhãn "Mới" trong cửa hàng chữ trắng trên hồng nhạt khó đọc (độ tương phản 2,8): đổi sang nền đỏ đậm (≥ 5).
- Câu báo hết giờ dài, đè qua chân bé: rút còn "Xong giờ học. Nghỉ 5 phút nhé."

## 4. Xem trên máy thật (~10 phút)

1. **Tưới ngay** → nhìn bé 1–2 phút, chấm vài thẻ đủ bốn nút, bấm vào bé.
2. Bấm **Giờ học** → Học 15 phút; rời tay 3 phút xem đồng hồ có ghi "Chờ bạn"; Nghỉ luôn → bé xếp đồ.
3. Kéo cửa sổ hẹp dần: bé nhỏ lại rồi ẩn, không đè lên chữ.
4. **Nhà** → Nội thất, Trang trí sân: món có nhãn "Mới" nằm trên đầu; đặt thử vài món, xem lúc tối.

Ảnh: `docs/anh/137_a_be_bang_on.png`, `docs/anh/137_b_do_moi.png`.
