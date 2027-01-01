# Nới nhà cho rộng — ảnh phác (01/01/2027) — **người dùng chọn A "Xây tầng 2", đã làm ở 1.38.0**

Người dùng: "hiện tại coi vậy chứ nhà hơi ít diện tích, không trang trí được gì nhiều". Cách A đã vào add-on ở 1.38.0 (`docs/kiem_thu/1.38.0/BAO_CAO.md`); B không làm; C để sau.

Nhà bây giờ có 3 gian, cả thảy **84 ô sàn** (phòng chính 30, bếp 27, phòng ngủ 27) và một hàng tường mỗi gian: `0_hien_tai.png`.

| Cách | Ảnh | Được thêm | Đổi gì khi xem |
|---|---|---|---|
| **A. Xây tầng 2** — 3 gian mới (phòng khách nhỏ, phòng sách, gác mái có cửa trời) | `A_tang_2.png` | 84 → **168 ô sàn**, tường gấp đôi | Cỡ cảnh Lớn thấy cả hai tầng; cỡ Vừa bấm ◂ ▸ để lên tầng |
| **B. Phòng sâu thêm** — mỗi gian thêm 3 hàng ô về phía trước | `B_phong_sau.png` | 84 → **168 ô sàn**, tường như cũ | Dải cảnh cao thêm khoảng 1/5, ruộng lùi xuống |
| **C. Đặt đồ lên đồ** — đồ nhỏ đặt được lên bàn, tủ, kệ | `C_do_nho.png` | Ô sàn như cũ, thêm chỗ cho khoảng 40 món nhỏ | Không đổi |

## Claude đề xuất: A trước, C sau

- A thêm nhiều chỗ nhất (cả sàn lẫn tường) mà dải cảnh không cao thêm.
- A là chỗ tiêu xu lớn: xây từng gian như đã xây nhà. Giá đề xuất 3.000 / 4.000 / 5.000 xu mỗi gian — **chưa chốt**.
- A hợp với dữ liệu đang có: gian mới là tên cảnh mới, máy còn bản cũ giữ hộ nguyên vẹn. B thêm hàng mà bản cũ coi là ngoài căn phòng, nên
  máy còn bản cũ sẽ đẩy đồ ở hàng đó về kho.
- C làm được với cả A lẫn B, nhỏ hơn, nên để bản sau.

## Claude tự chọn khi làm A (người dùng chưa xem trên máy)
1. Xây **từng gian**, gian nào trước cũng được.
2. Gian thứ ba là **gác mái** có cửa trời (không phải phòng tắm kiểu Nhật).

Ảnh vẽ từ hình thật của add-on trong Anki 26.9.4: `tests/anki/mock_noi_nha.js`, ghép bằng `tests/anki/mock_noi_nha_ghep.py`.
