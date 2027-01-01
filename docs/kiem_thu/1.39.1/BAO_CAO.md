# Báo cáo 1.39.1 — đọc lại mã 1.36.7 → 1.39.0 (01/01/2027)

Người dùng: **"review chi tiết lại mã nguồn, xem có còn chỗ nào còn lỗi không, còn vấn đề gì không, chạy thêm các bộ test ngoài bộ test có sẵn"**.
Bản gốc: 1.39.0 (`c68dac7`, nhánh `claude/amazing-euler-ei3fqv`). Không đổi khoá collection, không đổi `config.json`, không gọi Gemini.
Cách sửa Claude chọn, người dùng chưa xem.

## 1. Lỗi tìm thấy, đã sửa

| # | Người dùng gặp gì | Từ bản | Nguyên nhân → cách sửa |
|---|---|---|---|
| 1 | Đang cuộn trong **Nhà & Cửa hàng** thì danh sách nhảy về đầu, nút sắp bấm chạy mất. Xảy ra khi StackChan có sinh hoạt mới, khách ghé, vườn tự cập nhật | ≤ 1.25 | Chỗ cuộn được hẹn trả ở khung hình sau. Dựng lại hai lần liền thì lần sau đọc phải 0; cuộn đúng lúc đang hẹn thì bị ghi đè → trả ngay (`home.js renderList`) |
| 2 | Để **cảnh sân Ẩn** thì công trình xây xong vẫn "khánh thành!" lúc không ai thấy, rồi không bao giờ diễn lại | 1.39.0 | Mã so với giá trị `off` không tồn tại (đúng là `hide`) → đang Ẩn thì để dành; lời nhắc mở bảng Công trình |
| 3 | Cảnh sân **Đứng yên / Mờ**: dải ruy băng đỏ nằm lại trên công trình tới 30 giây | 1.39.0 | Hai chế độ này chỉ vẽ lại mỗi 30 giây → không vẽ ruy băng, chỉ báo bằng chữ |
| 4 | **Đồng hồ máy chạy nhanh** lúc khởi công rồi chỉnh lại: ôn đều mà công trình đứng ở 0% tới tận ngày đó | 1.39.0 | Ngày bắt đầu nằm ở tương lai → kéo về hôm nay (`vil_core.accrue`) |
| 5 | **Chép chính tả tiếng Nhật**: câu rất dài mà cách đọc không khớp chữ có thể làm vườn đứng | 1.36.7 | Thử mọi cách chia theo cấp số nhân → nhớ chỗ đã thử (`ja_core.align`). Hiếm: câu thường 38 chữ chỉ mất 6 mili giây |
| 6 | **Giờ học**: đóng vườn đúng giây cuối, mở lại thành 25 phút mới | 1.37.0 | Số 0 bị coi là "chưa có" (`be.js`) |

Xu, đồ, công đã góp: **không lỗi nào làm mất**.

Lỗi 1 lộ ra vì `e2e_138.js` thỉnh thoảng trượt trên Anki 23.10.1 (gói 1.39.0 gốc: 2 trong 3 lượt). Ảnh chụp lúc trượt cho thấy danh sách ở đầu.

## 2. Test mới (ngoài bộ có sẵn)

| Bộ | 1.39.0 | 1.39.1 |
|---|---|---|
| `core/test_1391.py` + `.js` | đỏ | 12/12 + 12/12 |
| `anki/e2e_1391.js` (Anki 26.9.4 và 23.10.1) | đỏ | 24/24 |
| `anki/e2e_cuon.js` (Anki 26.9.4 và 23.10.1) | 3/12 | 12/12 |

Trong đó:

- **Công trình**: 800 người chơi ngẫu nhiên (ôn, nghỉ, điện thoại đồng bộ về muộn, đổi công trình) không ai mất công hay trả xu hai lần; 600 người
  có đồng hồ máy lâu lâu sai (1.39.0: 445 người bị kẹt, 1.39.1: 0).
- **Xu**: 120 ví × 70 lệnh bừa của Làng và tầng 2, có chèn lỗi ghi, đối chiếu với sổ tính riêng: khớp từng xu. Trong Anki thật: thêm 300 lệnh bừa.
- **Chép chính tả**: 3.000 câu gõ trộn kanji / kana đều nhận, 3.000 câu sai một kana đều bắt được. Bản sửa của `align` ra kết quả y hệt bản cũ
  trên 60.000 cặp ngẫu nhiên.
- **Anki thật**: Esc theo thứ tự, khởi công lúc đang đồng bộ, 48 lần chuyển cảnh × 6 cỡ cửa sổ.

## 3. Bộ test có sẵn, trên gói 1.39.1

| Bộ | Kết quả |
|---|---|
| `run_all.sh` (ngoại tuyến, mọi mục) | TẤT CẢ OK |
| Hồi quy trong Anki 26.9.4 | 47 kịch bản: 43 đạt hết; `116` 14/15, `117` 53/55, `130` 75/76, `1253` 38/39 (xem dưới) |
| Hồi quy trong Anki 23.10.1 | `124` `125` `128` `134` `1355` `136` `1367` `137` `138` `139` `1391` `cuon` `fuzz` đạt hết |
| Cài đè trong Anki thật | từ 1.36.6 và 1.39.0: 5/5 + 19/19 mỗi bản |
| Hạ bản rồi lên lại | về 1.36.6 và về 1.39.0: 4/4 + 10/10 + 22/22 mỗi bản |
| Đồng bộ (máy chủ đồng bộ thật của Anki, chạy cục bộ) | 47/47 |

- `116`, `117`, `130` hụt 4 mục đo bề rộng chữ và chiều cao nút. Chạy 1.39.0 gốc trên cùng máy test cũng hụt **đúng 4 mục đó**, nên không phải do
  1.39.1; có lẽ do font của máy test này.
- `1253` chạy qua `run_versions.sh` luôn hụt một mục vì bộ chạy đó không khởi động lại được Anki. Chạy đúng bằng `run_ui.sh`: 39/39. (Báo cáo
  1.39.0 ghi là "điều kiện của máy test" — không đúng.)
- `138` thỉnh thoảng hụt vì hai lý do: lỗi 1 ở trên (lỗi thật), và bài test bấm vào con thú đang đi sau thẻ "Hôm nay" (sửa bài test). Sau khi sửa:
  9/9 lượt đạt 30/30.
- `1367` và `fuzz` ở 23.10.1 chạy trước khi sửa lỗi 1; các kịch bản còn lại chạy trên gói cuối.

## 4. Chưa kiểm tra

- Máy thật Windows / macOS, AnkiWeb và điện thoại thật.
- Gemini thật (không sửa gì ở phần báo ngoài `ja_core.align`).
- Mã vẽ hình (`be_acts.js`, `do_art.js`, `village_art.js`): đọc lướt + test vẽ tự động, không đọc kỹ từng dòng.

## 5. Xem trên máy thật (khoảng 3 phút)

1. Nhà & Cửa hàng → Xây nhà → cuộn xuống Tầng 2, để yên một lúc: danh sách đứng yên.
2. ⚙ → Giao diện → Cảnh sân: Ẩn. Khi có công trình xây xong: vườn chỉ nhắc, hiện sân lại mới khánh thành.
