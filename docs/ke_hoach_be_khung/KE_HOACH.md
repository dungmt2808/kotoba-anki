# Bé trên mép khung — bản mẫu động (01/01/2027)

> **Người dùng đồng ý ("có nhé") — đã làm thật ở 1.37.0** với nhiều động tác hơn, theo mùa: `kotoba_batake/web/be.js`, `be_acts.js`; PHAT_TRIEN.md mục 2.6z33.

Người dùng gửi ảnh trang claude.ai có linh vật ngồi trên mép khung nhập: "tớ muốn làm giống 1 bé giống claude á, ở khung màn hình ví dụ
lúc đang pomodoro hoặc đang học thẻ", "bé đó có nhiều chuyển động hay lắm, kiểu khá ấn tượng á. với cái xây người tuyết trên khung chat
của claude web nữa". Đây là bản mẫu đầu tiên để duyệt.

| File | Nội dung |
|---|---|
| `index.html` + `be.js` | Mở bằng trình duyệt, bấm thử được: chấm thẻ, từng động tác, giờ học 25 phút (tua nhanh) |
| `be_01_nguoi_tuyet.gif` | Đắp người tuyết trên bảng ôn thật (Anki 26.9.4) |
| `be_02_cham_the.gif` | Phản ứng khi chấm Được / Lại / Dễ / Khó |
| `be_03_lat_vat.gif` | Trốn rồi ló đầu, đọc sách, ngủ gật, mèo ghé chơi |

Quay lại GIF: `KB_SCRIPTS=mock_be_khung.js tests/anki/run_ui.sh kotoba_batake docs/ke_hoach_be_khung` (cần ffmpeg).

## Cách làm
- Nhân vật là **StackChan nhỏ của vườn** (không chép linh vật của Claude). Vẽ bằng mã từng khung: tay, chân, đầu, mắt cử động riêng.
- Đứng ở **khoảng trống sẵn có** của hàng trên bảng ôn, giữa tên cây và số thẻ. Khung thẻ không đổi cỡ, không che chữ, không chặn chuột.
- **Học thẻ**: 8 việc — ngồi đung đưa chân, đi dọc mép, trốn rồi ló đầu, ngủ gật, đọc sách, uống trà, mèo ghé chơi, đắp người tuyết.
- **Chấm thẻ**: bé phản ứng khoảng một giây rồi làm tiếp việc đang dở. "Lại" thì cổ vũ, không buồn.
- **Giờ học (pomodoro)**: bé đi tới lá cờ = 25 phút; giờ nghỉ bé đắp người tuyết, đội mũ xong = 5 phút. Mỗi giờ học xong để lại một người tuyết.

## Khi làm thật cần thêm
- Bé mặc đúng đồ đang mặc của StackChan; màu khăn theo mùa; mùa khác đắp lâu đài cát, đống lá, hoa anh đào.
- Kiểu Dịu mắt / máy bật giảm chuyển động: bé ngồi yên, chỉ chớp mắt. Có công tắc tắt hẳn trong ⚙. Phóng to thẻ thì ẩn.
- Đồng hồ pomodoro là phần mới, chưa có trong vườn: cần chốt số phút và có thưởng xu hay không.
- Không thêm lượt gọi Gemini, không thêm khoá lưu trữ (trừ cài đặt).
