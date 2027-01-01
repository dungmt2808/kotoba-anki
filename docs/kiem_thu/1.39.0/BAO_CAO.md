# Báo cáo 1.39.0 — công trình của làng (01/01/2027)

Người dùng: **"công trình của làng nhé … nhớ có test đầy đủ của các tính năng mới nha"** (trước đó: "càng ngày càng chán dần", mới hai tháng đã mở
gần hết mọi thứ). Bản gốc: 1.38.0 (`a800d12`). Nhánh `claude/amazing-euler-ei3fqv`. Thêm một khoá collection `kotoba_batake_village`,
`config.json` y nguyên, không gọi Gemini. Chi tiết Claude chọn, người dùng mới xem ba ảnh chụp giữa chừng.

## 1. Đã làm

| Phần | Có gì |
|---|---|
| **Hai cảnh mới** | ◂ ▸ có thêm **Làng**; **Đồi trên làng** mở khi có công trình đầu tiên ở đó. Ngày, chiều, tối sáng đèn, mưa, tuyết, băng |
| **12 công trình** | Làng: cầu đá, tiệm bánh mì, tháp đồng hồ, bến thuyền, đài phun nước, thư viện. Đồi: cối xay gió, xích đu, giếng nước, nhà trên cây, nhà kính, đài thiên văn |
| **Chọn 1 trong 3** | Bảng Công trình đưa ba lựa chọn, thường mỗi cỡ một cái. Thứ tự cố định, không may rủi. Đổi giữa chừng được, cái cũ giữ nguyên công |
| **Xây bằng ngày ôn** | Ôn đủ mức thường ngày của chính bạn = 1 ngày công, mỗi ngày tối đa 1. Ôn ít vẫn được phần lẻ. Nghỉ thì đứng chờ, không mất gì |
| **Thấy nó cao dần** | Giàn giáo, tường mọc lên theo từng ngày; chip "Tháp đồng hồ 36%" dưới dải cảnh; dòng trong Tin làng |
| **Khánh thành** | Xây xong thì có pháo giấy, chuông, StackChan và khách ra xem. Đang ở cảnh khác thì vườn nhắc một câu |
| **Sống động** | Bấm công trình: thẻ nhỏ, gõ chuông tháp, phun nước, đẩy xích đu. Đồng hồ chạy theo giờ trong vườn; thư viện đếm số từ đã thuộc |
| **StackChan, dân làng** | 12 việc mới, mỗi công trình một việc (96 việc); khách đã từng gặp ra làng chơi |
| **Trang hoàng** | Không bắt buộc: cờ, hoa, đèn cho công trình đã xong |
| **Chữ** | Tên công trình và câu của StackChan đủ 6 thứ tiếng theo Ngôn ngữ trong vườn |

| Cỡ | Ngày công | Khởi công | Trang hoàng |
|---|---|---|---|
| Nhỏ (cầu đá, đài phun nước, xích đu, giếng) | 6 | 1.500 xu | 3.000 xu |
| Vừa (tiệm bánh, bến thuyền, nhà kính, nhà trên cây) | 10 | 4.000 xu | 8.000 xu |
| Lớn (tháp đồng hồ, thư viện, cối xay gió, đài thiên văn) | 14 | 8.000 xu | 15.000 xu |

Ôn đều mỗi ngày thì xong cả 12 sau **120 ngày**. Khởi công đủ 12: 54.000 xu; trang hoàng hết: thêm 104.000 xu.

"Mức thường ngày" = 80% trung vị lượt ôn của những ngày có ôn trong 30 ngày, chốt lúc khởi công (thấp nhất 20 lượt).

## 2. Dữ liệu với bản cũ

- Khoá mới `kotoba_batake_village`, ghi cùng một lần với xu: ghi lỗi giữa chừng thì hoặc đủ cả hai, hoặc không đổi gì.
- Bản cũ không đụng tới khoá lạ nên máy chưa cập nhật vẫn giữ nguyên làng (đã thử bằng mã cũ thật).
- Đi cùng bản chụp trước đồng bộ như các khoá khác; có bản sao `village.json` theo từng hồ sơ.

## 3. Test

| Bộ | Kết quả trên 1.39.0 |
|---|---|
| `core/test_139.py` + `.js` (mới) | 51/51 + 25/25: 600 lịch ôn ngẫu nhiên đối chứng tính tay; chạy hết 12 công trình; xu + sổ khi ghi lỗi từng lần; 3.000 dữ liệu biến dạng; sổ của bản sau; bản cũ thật lưu đè; 384 hình, 768 khung cảnh; bảng, khánh thành |
| `anki/e2e_139.js` (mới) | 30/30 trên Anki 26.9.4 và 23.10.1: người mới → khởi công → ôn thẻ thật → Ctrl+Z → xây xong → khánh thành → trang hoàng → đổi công trình; đang đồng bộ; 620 px |
| Mọi mục của `run_all.sh` | 80/80 (5 mục trượt ở lượt đầu, đã sửa rồi chạy lại đạt: 1 lỗi chữ thật ở mục 4, 4 danh sách khoá dữ liệu của bài test cũ chưa có khoá của Làng) |
| Hồi quy trong Anki 26.9.4 | 40 kịch bản cũ đạt hết, trừ `1253` (38/39 — trượt y hệt ở 1.37.0 và 1.38.0, kiểm điều kiện của máy test chứ không phải add-on): `114` `116` `117` `119` `1223` `1226` `123` `124` `125` `1251` `1253` `1255` `1258` `1259` `126` `1261` `128` `130` `1301` `1303` `131` `1311` `1314` `132` `1322` `132b` `134` `1353` `1354` `1354b` `1355` `1356` `1356b` `136` `1361` `1362` `1363` `1367` `137` `138`; thêm `dongvuon`, `giaodien_noel` và `fuzz` (bấm bừa) |
| Anki 23.10.1 | `124` `125` `128` `130` `1332` `134` `1355` `136` `137` `138` `139` đạt hết |
| Cài đè trong Anki thật | từ 1.35.6 và 1.38.0: 5/5 + 19/19 mỗi bản — Làng bắt đầu từ bãi đất trống, mọi thứ cũ còn nguyên |
| Hạ bản rồi lên lại | về 1.35.6 và về 1.38.0 rồi lên lại: 4/4 + 10/10 + 22/22 mỗi bản — công trình đã xong, đang xây, đã trang hoàng còn nguyên |

Cảnh Làng vẽ 1,6–2,1 mili giây, Đồi 2,7–3,3 mili giây một khung hình (đủ 12 công trình, khung 1900 × 500; Sân vườn trống 0,6–1,1).

Kịch bản trượt ở lượt chạy đầu và lý do:

- `126`, `128`: câu mời của Làng chiếm chỗ tin khác → lỗi thật, đã sửa trong mã (mục 4).
- `130`, `138`: đếm số cảnh / số nhóm việc khi chưa có Làng → sửa số trong bài test.
- `126`, `1259`: phụ thuộc ngày máy (1/1: cả nhà chúc năm mới; "hôm qua" nằm ở tháng trước) → sửa bài test; `1259` còn chỉ ra lỗi Lịch năm (mục 4).

## 4. Lỗi tìm thấy khi test, đã sửa trước khi đóng gói

- StackChan đợi thuyền ở bến bị cầu gỗ che gần hết: nay vẽ sau công trình.
- Xích đu đưa quá rộng, StackChan văng ra ngoài khung: giảm biên độ.
- Dây cờ bến thuyền quá tối, cánh cối xay lởm chởm, tán nhà-trên-cây mùa đông màu xám lệch hẳn cảnh: vẽ lại.
- Câu mời "chọn công trình đầu tiên" chiếm chỗ tin thú nuôi và chỗ lấp lánh, mà lại nằm đó mãi: nay chỉ đứng đầu Tin làng 3 ngày đầu, sau đó lùi
  xuống cuối. Vừa khởi công xong thì dòng Tin làng đổi theo ngay.
- Lỗi có từ trước, lộ ra vì hôm nay là 1/1: Lịch năm ghi "Ôn liền 3 ngày · Liền lâu nhất 0 ngày" khi chuỗi bắt đầu từ năm ngoái. Đã sửa.
- "磨面粉" (xay bột) ghi pinyin *mó*, đúng là *mò* — bộ soát từ điển bắt được, đã sửa.
- Hai việc của StackChan ở làng trùng câu tiếng Nhật với việc cũ: đổi câu.

## 5. Xem trên máy thật (khoảng 5 phút)

1. Bấm ◂ ở Sân vườn để tới **Làng** → bấm một bãi đất trống → chọn công trình → Khởi công.
2. Ôn vài thẻ rồi quay lại: công trình cao thêm, chip ghi phần trăm.
3. Đổi giờ trong vườn sang tối và thử trời tuyết.
4. Hôm sau mở vườn, xem thẻ Hôm nay có dòng Tin làng về công trình.
5. Nói cho Claude: 6 / 10 / 14 ngày có vừa không, giá có vừa túi không.
