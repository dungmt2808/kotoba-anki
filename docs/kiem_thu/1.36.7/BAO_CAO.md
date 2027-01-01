# Báo cáo 1.36.7 — báo về ngay khi viết xong, chép chính tả nhận cả kanji lẫn kana (01/01/2027)

Người dùng (01/01/2027): "báo mới làm hơi lâu, có thể thêm option đọc được dài hơn hoặc có nhiều câu hỏi hơn để trả lời, dictation tiếng
nhật nhận cả kanji và hiragana" → "làm 1.36.7 đi". Bản gốc: 1.36.6. Nhánh `claude/amazing-euler-ei3fqv`. **Không đổi lưu trữ, không thêm
khoá / mục cài đặt, không thêm lượt gọi Gemini.** Chi tiết Claude chọn, người dùng chưa xem trên máy.

## 1. Đã làm

| Góp ý | Trước (1.36.6) | Nay (1.36.7) |
|---|---|---|
| Chép chính tả tiếng Nhật | Chỉ đúng khi gõ y nguyên câu gốc hoặc gõ toàn kana | Kanji, kana hay trộn cả hai đều đúng: 昨日のよる = きのうの夜, 30名 = 三十名 = さんじゅうめい, お水を下さい = お水をください |
| Câu của deck không có furigana | Bắt gõ đúng chữ Hán | Gõ kana cũng nhận, kèm lời nhắc "So lại cách đọc chữ Hán nhé" vì không có cách đọc để đối chiếu |
| Báo lâu có | Đợi làm xong giọng đọc mới báo tin | Chữ viết xong là về hòm thư; giọng đọc làm tiếp, câu nào xong hiện nút nghe câu đó, chữ đang gõ giữ nguyên |
| Lúc Google nghẽn | Mỗi model chờ tới 240 giây | Chờ 120–180 giây; đã hai model quá giờ thì sang Flash-Lite, nhớ model chậm 1 giờ |
| Câu "1–2 phút" | Sai với thực tế | "vài phút" |

Chưa làm trong bản này (để 1.37, chờ người dùng chọn): báo dài hơn, nhiều câu hỏi hơn, đổi font.

## 2. Báo nhanh hơn bao nhiêu (Gemini thật, khoá test, sáng 01/01/2027 — lúc Google đang nghẽn)

- **Mã 1.36.6**, viết bản gốc + báo Nhật: bị dừng ở hạn 25 phút của bài đo, **chưa xong** (21 lượt gọi cho riêng bản gốc; Hydrogen quá giờ,
  ba model Flash báo bận).
- **Mã 1.36.7**, viết báo Anh từ bản gốc có sẵn: chữ xong sau **372 giây** (7 lượt gọi, Hydrogen quá giờ sau 120 giây), ba câu chép có giọng
  sau thêm **46 giây** — đó là phần người đọc không phải đợi nữa. Đọc cả bài (`ca_bai`) thì phần này dài hơn nhiều vì mỗi lượt đọc cách nhau
  21 giây.
- Hai lượt đo **khác việc** nên không so trực tiếp được. Nói gọn: bản này bớt phần chờ giọng đọc và phần chờ vô ích lúc nghẽn; **việc viết
  chữ vẫn mất vài phút**. Muốn mở Anki là có báo ngay thì cần viết sẵn số của ngày mai (đề xuất cho 1.37).

## 3. Test

| Bộ | Kết quả trên gói 1.36.7 |
|---|---|
| `core/test_1367.py` (mới) | 78/78 — 1.800 lượt gõ trộn kanji / kana đều đúng; 1.795 lượt sai một chữ kana và 155 lượt bỏ một từ đều bị bắt |
| `anki/e2e_1367.js` (mới, bộ gõ giả lập qua trình duyệt của Anki, Gemini giả) | 39/39 trên Anki 26.9.4 và 23.10.1 |
| Mọi mục của `run_all.sh` | 77/77 |
| Hồi quy trong Anki 26.9.4 | 25 kịch bản đạt hết: `e2e` 24, `e2e_116` 15, `117` 55, `118` 29, `119` 55, `1223` 50, `1226` 40, `123` 66, `1251` 49, `1258` 25, `1259` 36, `1261` 41, `128_fix` 26, `1331` 43, `133` 77, `1332` 36, `1333` 18, `134` 87, `135` 60, `1351` 35, `1352` 33, `1354` 75, `1355` 25, `1356` 36 + `1356b` 16 |
| Anki 23.10.1 | `e2e_1261` 41, `e2e_133` 77, `e2e_1332` 36 |
| Cài đè trong Anki thật | 1.36.6 → 1.36.7: 18/18 · 1.35.6 → 1.36.7: 18/18 |
| Hạ về 1.36.6 rồi lên lại | 4/4 + 10/10 + 19/19 |
| Đồng bộ (máy chủ đồng bộ thật của Anki, chạy tại chỗ) | `test_dong_bo` đạt hết · `e2e_1312` 47/47 |

Lỗi tìm thấy khi test, đã sửa trước khi đóng gói: giọng của câu thứ nhất trong số đang mở phải đợi cả loạt mới hiện (thêm `on_each`); bài
300 chữ Hán không furigana chấm quá lâu (nay 0,24 giây); gợi ý "kanji, kana hay trộn" hiện cả ở dòng nghe một từ (bỏ).

## 4. Bài test phải sửa vì ngày chạy

Lúc chạy, ngày Anki còn là 31/12 nên sự kiện Giáng sinh đang mở: `e2e_1261` (thư ông già Noel hiện trước hướng dẫn 3 bước — bản 1.36.6 cũng
vậy), `e2e_133`, `e2e_135` (khoá `kotoba_batake_le`), `e2e_capnhat` (quà đã tặng trước ngày giả). Đã sửa bài test, không sửa add-on.
`test_dong_bo.py` chờ máy chủ 60 giây thay vì 12 (máy này băm mật khẩu 40 tài khoản mất ~15 giây; gói 1.36.6 cũng trượt như vậy).

## 5. Xem trên máy thật (~5 phút)

1. Báo → Chép chính tả: gõ một câu bằng bộ gõ, cố ý để vài chữ kana → "Đúng rồi". Gõ sai một chữ → "Chưa đúng".
2. Nguồn báo → viết số hôm nay: tin "Báo mới" tới thì mở đọc ngay, dòng **Giọng đọc** còn chạy.
3. Mở số báo lúc giọng đọc chưa xong, gõ dở câu 1 → câu 2 hiện nút nghe, chữ câu 1 còn nguyên.

Ảnh: `nguon_bao_giong_doc.png`, `chep_trong_so_bao.png`.
