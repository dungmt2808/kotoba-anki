# Báo cáo 1.38.0 — nhà có tầng 2 (01/01/2027)

Người dùng thấy nhà "hơi ít diện tích, không trang trí được gì nhiều", xem ba ảnh phác rồi chọn: **"Xây tầng 2"**. Bản gốc: 1.37.0 (`10869cc`).
Nhánh `claude/amazing-euler-ei3fqv`. **Không thêm khoá collection, `config.json` y nguyên, không gọi Gemini.** Chi tiết Claude chọn, người
dùng chưa xem trên máy.

## 1. Đã làm

| Phần | Có gì |
|---|---|
| **Phòng khách** (trên Bếp) | 3.000 xu. Chiếu tatami, vách giấy shoji |
| **Phòng sách** (trên phòng chính) | 4.000 xu. Ốp gỗ, có cửa sổ thấy trời theo giờ và thời tiết |
| **Gác mái** (trên Phòng ngủ) | 5.000 xu. Trần dốc, cửa trời: ngày thấy mây, tối đầy sao, mưa / tuyết rơi trên kính |
| **Chỗ bày** | 84 → **168 ô sàn**, hàng tường gấp đôi; mọi món trong nhà đều bày được ở gian mới |
| **Nền riêng** | Mỗi gian có 4 bộ nền theo kiểu nhà (nhà gỗ, minka, nhà trà, lâu đài); tường và sàn từng gian chọn riêng ở tab Xây nhà, dùng được cả mẫu tự vẽ |
| **Màn chính** | Cỡ cảnh Lớn, cửa sổ đủ cao: thấy cả hai tầng. Cỡ Vừa: ◂ ▸ có thêm chặng "Tầng 2", máy quay trượt lên |
| **Gian chưa xây** | Khung gỗ đang dựng, có biển tên và giá |
| **Ngoài sân** | Mỗi gian đã xây thêm một ô cửa sổ trên mái, tối thì sáng đèn |
| **Thú nuôi, StackChan** | Lên xuống tầng. StackChan thêm 3 việc chỉ có ở tầng 2 (84 việc): nằm lăn trên chiếu, xếp sách, ngắm sao trên gác — đủ chữ 5 thứ tiếng |
| **Ảnh chụp** | Cảnh "Trong nhà" chụp cả hai tầng; hình nền 1920 × 1080 vừa khít ngôi nhà |

Claude tự chọn: xây **từng gian**, gian nào trước cũng được, cần mở rộng nhà (Bếp + Phòng ngủ) trước; gian thứ ba là gác mái chứ không phải
phòng tắm; cấp nhà thứ 7 đổi tên "Gác mái & đèn lồng" → "Cửa sổ mái & đèn lồng" cho khỏi trùng tên.

## 2. Dữ liệu với bản cũ

- Gian và đồ tầng 2 nằm ở `kotoba_batake_nha`, như Bếp và Phòng ngủ: bản từ 1.24 giữ hộ gian lạ.
- Tường / sàn tầng 2 nằm ở khoá con mới `decor2` trong `kotoba_batake_more`. Để chung ở `decor` thì bản 1.30–1.37 xoá mất, vì bản đó chỉ biết
  ba gian (đã thử bằng mã cũ thật).
- Chưa xây tầng 2 thì dữ liệu ghi ra y hệt 1.37.0.

## 3. Test

| Bộ | Kết quả trên 1.38.0 |
|---|---|
| `core/test_138.py` + `.js` (mới) | 45/45 (gồm 15 của file `.js`): giá, thứ tự xây, thiếu xu, gửi lại lệnh; 8 bản cũ thật (1.37.0 + 7 bản trong `fixtures/ban_cu`) lưu đè rồi lên lại thì tầng 2 còn nguyên; 400 dữ liệu biến dạng; thú đi 3 giờ × 6 cách xây không xuyên tường |
| `anki/e2e_138.js` (mới) | 30/30 trên Anki 26.9.4 và 23.10.1: hộp hỏi, bấm đúp, ◂ ▸, trượt tầng, thú, StackChan, ảnh chụp, 8 cỡ cửa sổ × 2 cỡ cảnh × 3 cách xây. Vẽ cả hai tầng 2,5–4,3 mili giây một lần |
| Mọi mục của `run_all.sh` | 79/79 (một mục trượt ở lượt cuối do bài test phụ thuộc ngày máy, sửa bài test rồi chạy lại đạt) |
| Hồi quy trong Anki 26.9.4 | 43 kịch bản cũ: `114` `116` `117` `119` `1223` `1226` `123` `124` `125` `1251` `1253` `1255` `1258` `1259` `126` `1261` `128` `130` `1301` `1303` `131` `1311` `1314` `132` `1322` `132b` `134` `1353` `1354` `1354b` `1355` `1356` `1356b` `136` `1361` `1362` `1363` `1367` `137` `dongvuon` `fuzz` `giaodien_noel` `nhayanh` |
| Phiên ôn dài | `phiendai` 14/14: 310 lượt, bộ nhớ 4,3 → 4,9 MB, vẫn 60 khung / giây |
| Anki 23.10.1 | `124` `125` `128` `130` `1332` `134` `1355` `136` `137` đạt hết |
| Cài đè trong Anki thật | từ 1.35.6 và 1.37.0: 18/18 mỗi bản |
| Hạ bản rồi lên lại | về 1.35.6 và về 1.37.0 rồi lên lại: 4/4 + 10/10 + 21/21 mỗi bản — hai gian tầng 2, đồ và tường ở đó còn nguyên |

Kịch bản trượt ở lượt chạy đầu và lý do:

- `124`, `125`: thẻ "Mở rộng nhà" bị đếm lẫn với ba thẻ tầng 2 vì dùng chung tên lớp CSS → tách tên lớp trong mã.
- `124`, `126`, `131`, `test_120`: bài test phụ thuộc ngày máy (1/1 — thư Giáng sinh chen vào, "năm nay" mới có một ngày) → sửa bài test.
  `126` và `131` trượt y hệt trên bản 1.37.0.
- `1314`: 51/53 lúc bốn Anki chạy cùng lúc, chạy lại 53/53.
- `habanh`: mục "tường Noel đang dùng" trượt vì từ 1/1 add-on tự cất đồ Noel đúng thiết kế → sửa bài test cho so với lúc bản mới lưu.
- `1253`: vẫn 38/39, trượt y hệt trên 1.37.0. Mục đó kiểm điều kiện của máy test (webview quên localStorage), không phải của add-on.

## 4. Lỗi tìm thấy khi test, đã sửa trước khi đóng gói

- StackChan đang được gọi về tầng 1, người dùng bấm lên tầng 2 thì điểm đến đổi theo, đi lòng vòng: nay chốt gian lúc gọi.
- Bảng Nhà ở cửa sổ 1024 px: thêm ba nút gian thì hàng nút cảnh chiếm ba dòng. Nay hàng đó rộng hết bảng, còn một dòng.
- Nhãn "Ngắm sao qua cửa trời" bị cắt trên chip StackChan: rút thành "Ngắm sao trên gác".
- Câu StackChan nói khi xây xong có hai chữ Hán, chọn ngôn ngữ khác thì bị dịch nửa chừng: viết lại.

## 5. Xem trên máy thật (~10 phút)

1. **Nhà** → tab **Xây nhà** → Tầng 2: xem ba thẻ, giá, hộp hỏi trước khi trả xu. Xây một gian.
2. Ở màn chính bấm ▸ tới "Trong nhà" rồi ▸ nữa để lên tầng; ⚙ → cỡ cảnh **Lớn** xem có thấy cả hai tầng không.
3. Bày vài món ở gian mới, đổi giấy dán tường / sàn của gian đó.
4. Xem lúc tối (⚙ → Trời & giờ): cửa trời có sao, cửa sổ trên mái sáng đèn.
5. Để vườn mở vài phút: mèo và StackChan có lên tầng 2, có chỗ nào đi xuyên tường không.
6. Giá 3.000 / 4.000 / 5.000 xu có hợp không.

Ảnh: `docs/anh/138_a_nha_hai_tang.png`, `docs/anh/138_b_kieu_nha.png` (minka, nhà trà, lâu đài, buổi tối, tuyết, đang xây dở).
