# Báo cáo 1.36.7 — "học lâu, RAM càng ngày càng tăng" (30/11/2026)

Người dùng (30/11, sau khi phát hành 1.36.6 — bản Giáng sinh): "tớ nhận ra 1 lỗi hình như học lâu, RAM càng ngày càng tăng thì
phải, bạn tìm thử xem có đúng không, hoặc học thử 1-2 tiếng xem. có thể do máy tớ. tìm thêm xem còn lỗi gì không, test các bộ test
ngoài bộ test đã có sẵn". Bản gốc: **1.36.6** (đã phát hành). Sửa thành **1.36.7**: chỉ đổi `__init__.py` (+ README, manifest),
**không đổi lưu trữ**. Nhánh `claude/exciting-thompson-6qkn0q`. **Cách sửa Claude chọn, người dùng chưa xem.**

## 1. Kết luận

1. **Đúng là có rò bộ nhớ — nhưng không phải lúc học, mà lúc mở / đóng cửa sổ vườn.** Cửa sổ vườn có cha là cửa sổ chính của Anki,
   nên bấm X / Esc chỉ *ẩn* nó: cả trình duyệt nhúng, khung vẽ, danh sách cây… vẫn nằm trong bộ nhớ tới khi tắt Anki. **Mỗi lần mở /
   đóng vườn mất ~3 MB không bao giờ trả lại** (60 lần: tiến trình Anki 109 → 307 MB). Ai để Anki mở cả ngày, học ở màn ôn của Anki
   rồi thỉnh thoảng mở vườn xem cây / đóng lại thì RAM tăng dần đúng như người dùng thấy. Có từ khi có cửa sổ vườn (mọi bản trước).
   **1.36.7 xoá hẳn cửa sổ khi đóng**: 60 lần mở / đóng 110 → 132 MB (phần còn lại là ảnh thẻ trong bộ nhớ đệm của màn ôn Anki).
2. **Học một mạch 2 tiếng không rò.** Học liên tục trong bảng ôn của vườn (Tưới ngay), thẻ có ảnh JPEG lớn, nhạc / âm thanh / hiệu
   ứng bật như mặc định: bộ nhớ tăng trong ~5 phút đầu (ảnh của thẻ vào bộ nhớ đệm của trình duyệt nhúng — màn ôn của Anki cũng vậy)
   rồi **đứng yên** tới hết 2 tiếng. Bộ thẻ 1.500 ảnh khác nhau (mỗi thẻ một ảnh mới) cũng chững lại sau ~170 thẻ.
3. **Vườn đang mở tốn thêm ~250–280 MB so với Anki một mình** (trang vườn: cảnh vẽ pixel, khung vẽ, nhạc, StackChan…). Đây là mức cố
   định, không tăng theo thời gian — đóng vườn (1.36.7) là trả lại.
4. **Chính Anki cũng rò rất ít** — mỗi lượt chấm (cả ở màn ôn của Anki, cả khi gỡ ことば畑) để lại 2 bộ hẹn giờ `QTimer` dưới cửa sổ
   chính (`aqt/progress.py` `ProgressManager.start` tạo `QTimer(self.mw)` mà `finish` không xoá): ~1,7 KB mỗi cái → **~3,4 MB mỗi
   1.000 thẻ**. Không phải lỗi của add-on, nhỏ, không sửa hộ (xoá hẹn giờ của Anki từ add-on dễ gây lỗi hơn là lợi).
5. **"Có thể do máy tớ"**: phần đo được ở đây (Linux, vẽ bằng CPU) không có GPU; máy có card đồ hoạ dùng thêm bộ nhớ GPU cho khung vẽ
   — vẫn là mức cố định khi vườn mở. Cách tự kiểm trên máy thật: mục 7.

![Mở / đóng cửa sổ vườn](dong_mo_vuon.svg)

## 2. Đo trong Anki thật

Anki 26.9.4 (Qt 6.12, Chromium 140), cửa sổ vườn 1366 × 860, đọc **PSS** của cả cây tiến trình ở `/proc/<pid>/smaps_rollup` (tiến
trình Anki = Python + Qt + phần trình duyệt chính; renderer = trang web; tổng PSS không đếm hai lần phần dùng chung). Loại tiến trình
lấy từ DevTools (`SystemInfo.getProcessInfo` — renderer fork từ zygote nên dòng lệnh không phân biệt được). Không bật
`Runtime.enable` / Debugger lúc đo phiên dài (máy người dùng không có DevTools nối vào).

### 2.1 Học liên tục (`tests/anki/e2e_ram.js`)

Deck 4.000 thẻ (nửa có ảnh JPEG 900 × 600, 80 ảnh khác nhau; 1/5 có `[sound:]`), bấm phím như người dùng (Space lật, 1–4 chấm: 10 %
Lại, 8 % Khó, 74 % Được, 8 % Dễ), ~2,5 giây / thẻ, cài đặt như mặc định (nhạc, âm thanh, hiệu ứng, chú thích nổi). Đo mỗi phút; ép dọn
rác JS mỗi 15 phút.

| Chế độ (2 giờ) | Thẻ đã học | Tổng PSS: đầu → phút 30 → hết (MB) | Tiến trình Anki, phần riêng (USS): phút 30 → hết | Trang lớn nhất: phút 30 → hết | Bộ nhớ JS trang vườn sau dọn rác |
|---|---|---|---|---|---|
| **Bảng ôn của vườn** (Tưới ngay) | 2.663 | 418 → 600 → 604 | 153 → 164 | 312 → 307 | 3,4 → 4,8 |
| Màn ôn Anki, **vườn mở phía sau** (mỗi lượt chấm vườn dựng lại) | 2.829 | 404 → 596 → 607 | 148 → 162 | 188 → 194 | 3,3 → 4,4 |
| Màn ôn Anki, vườn chưa mở | 2.835 | 203 → 343 → 327 | 116 → 133 | 145 → 115 | — |
| **Anki không cài ことば畑** (đối chứng) | 2.851 | 182 → 310 → 315 | 100 → 111 | 137 → 114 | — |

![Học liên tục](hoc_lien_tuc.svg)

- **Phút 30 → hết**: tổng bộ nhớ dao động ±20 MB quanh một mức (bộ nhớ đệm ảnh, dọn rác, phần dùng chung giữa các tiến trình khi
  vẽ bằng CPU). Phần **riêng** của tiến trình Anki tăng 11–17 MB trong 1,5 giờ ở **mọi** chế độ — **bằng nhau cả khi không cài
  add-on** (Anki không add-on: 100 → 111 MB): đó là phần Anki tự rò (mục 1.4: ~1.400 thẻ / giờ × 2 `QTimer` × 1,7 KB ≈ 5 MB / giờ)
  cộng bộ nhớ đệm của trình duyệt nhúng. Trang vườn đứng yên (312 → 307 MB); bộ nhớ JS của trang vườn sau dọn rác 3,4 → 4,8 MB suốt
  2 tiếng; số phần tử DOM, bộ nghe sự kiện, vòng vẽ không đổi.
- **Python**: sau 20 lượt chấm trong vườn, dọn rác xong số đối tượng Python về đúng như trước (83.916 → 83.919). Mỗi lượt chấm tạo
  ~420 đối tượng rác vòng (dữ liệu dựng vườn), Anki dọn mỗi 15 phút (Anki tắt dọn rác tự động) — vài MB tạm thời, không tích luỹ.
- Đối chứng **Anki không cài ことば畑** (`tests/anki/run_ram_pure.sh`): cùng dạng — tăng vài phút đầu (ảnh) rồi đứng yên.

### 2.2 Bộ thẻ nhiều ảnh, Giáng sinh "như máy thật"

| Chế độ | Phút / thẻ | Tổng PSS: đầu → phút 30 → hết (MB) | Tiến trình Anki, phần riêng: phút 30 → hết | Trang lớn nhất: phút 30 → hết | Ghi chú |
|---|---|---|---|---|---|
| Bảng ôn của vườn, **1.500 ảnh khác nhau** | 61 / 1.650 | 383 → 627 → 624 | 177 → 201 | 338 → 301 | tiến trình Anki +36 KB mỗi thẻ có ảnh mới |
| Màn ôn Anki, 1.500 ảnh | 61 / 1.758 | 181 → 432 → 411 | 148 → 171 | 216 → 170 | +35 KB mỗi thẻ có ảnh mới |
| **Anki không cài ことば畑**, 1.500 ảnh | 41 / 1.191 | 176 → 470 → 426 | 124 → 132 | 218 → 171 | +25 KB mỗi thẻ có ảnh mới |
| Bảng ôn của vườn, **Giáng sinh 12/12 + StackChan sinh hoạt + màn chào** (như máy thật) | 101 / 2.231 | 377 → 579 → 618 | 152 → 162 | 326 → 323 | bộ nhớ JS sau dọn rác 5,0 → 5,2 MB; phần riêng của Anki +10 MB = đúng số `QTimer` Anki tự rò (1.380 → 4.512 cái × 1,7 KB) |

- **Ảnh mới**: trang (renderer) chững lại sau ~170 thẻ (bộ nhớ đệm ảnh đã giải mã có giới hạn); tiến trình Anki tăng dần theo số ảnh
  **chưa từng xem** — có cả khi **không cài add-on** (25 KB / thẻ): bộ nhớ đệm HTTP trong bộ nhớ của trình duyệt nhúng (Anki dùng
  `QWebEngineProfile()` không tên = không ghi đĩa). Chênh ~10 KB / thẻ khi có add-on nằm trong dao động giữa các lần chạy:
  tracemalloc 300 lượt chấm ở màn ôn Anki có add-on → Python chỉ +330 KB tổng (phần lớn là `QTimer` của Anki; sổ phần thưởng của
  add-on có trần 60 mục).
- **Tổng PSS cuối phiên Giáng sinh** cao hơn phút 30 là phần **dùng chung** đổi cách tính khi các Anki khác trên máy test thoát /
  đổi tải (mục 2.4); phần riêng và trang đứng yên.

### 2.3 Mở / đóng cửa sổ vườn (`e2e_ram.js` chế độ `openclose`, mỗi lần xen 3 thẻ ở màn ôn của Anki)

| Lần mở / đóng | 0 | 10 | 20 | 30 | 40 | 50 | 60 | Cửa sổ vườn còn sống sau dọn rác |
|---|---|---|---|---|---|---|---|---|
| **1.36.6** — tiến trình Anki (MB) | 109 | 156 | 185 | 215 | 245 | 276 | **307** | **60** |
| **1.36.7** — tiến trình Anki (MB) | 110 | 122 | 124 | 126 | 128 | 130 | **132** | **0** |

Không xen thẻ (chỉ mở / đóng): 1.36.6 +2,85 MB mỗi lần, đều như đường thẳng; 1.36.7 116 → 125 MB sau 10 lần rồi đứng yên tới 60.
Xoá 70 cửa sổ "ma" của 1.36.6 bằng tay trong Anki đang chạy: tiến trình Anki 349 → 187 MB — chứng tỏ bộ nhớ nằm ở các cửa sổ đó.

### 2.4 Vườn để yên, không học (`e2e_ram.js` chế độ `idle`, 70 phút, đo mỗi phút)

| Biến thể | Tổng PSS: đầu → phút 30 → hết (MB) | Tiến trình Anki, phần riêng: phút 30 → hết | Trang vườn: phút 30 → hết | Bộ nhớ JS sau dọn rác |
|---|---|---|---|---|
| A. Giáng sinh 12/12 + StackChan + nhạc (như máy thật) | 390 → 395 → 390 | 126 → 126 | 141 → 141 | 3,9 → 4,0 |
| B. như A, tắt nhạc | 386 → 386 → 383 (phút 69)* | 125 → 126 | 133 → 134 | 4,0 → 4,0 |
| C. như A, không Giáng sinh | 392 → 394 → 392 | 126 → 127 | 140 → 141 | 3,9 → 3,9 |
| D. như A, không giữ kết nối DevTools giữa hai lần đo | 390 → 396 → 398 | 126 → 126 | 142 → 144 | 4,0 → 4,1 |

\* mẫu đo cuối của B (phút 71: tổng 449, trang 144 MB) rơi đúng lúc 3 Anki của A / C / D thoát (và bật tải CPU cho phép thử quá tải) —
PSS nhảy +65 MB vì thư viện dùng chung (xem dưới).

**Không rò khi vườn để yên.** Lần chạy `idle` đầu tiên thấy tổng PSS 381 → 567 MB trong 60 phút, phần "riêng" (USS) của tiến trình
Anki nhảy 137 → 214 MB; bản sao y hệt tham số (deck 4.000 thẻ, gói đã đóng) cũng nhảy 142 → 214 MB ở phút 52. **Nguyên nhân là cách đo
trên máy test, không phải bộ nhớ thật**: các Anki chạy song song trên máy test nạp chung thư viện Qt WebEngine (~200 MB, cùng một file);
khi **một Anki khác thoát**, các trang thư viện trước kia dùng chung bị tính thành "riêng" của Anki còn lại. Bước nhảy ở bản sao rơi đúng
phút mình tắt Anki đối chứng (08:35); kiểm chứng trực tiếp — hai Anki, tắt một cái, đo cái còn lại:

| Anki còn lại | PSS | Pss_File (thư viện) | Private_Clean | **Private_Dirty / Pss_Anon (bộ nhớ cấp phát thật)** |
|---|---|---|---|---|
| lúc Anki kia còn chạy | 130 MB | 45 MB | 0 MB | **84 MB** |
| sau khi Anki kia thoát | 175 MB | 89 MB | 70 MB | **84 MB** |

Máy người dùng chỉ chạy một Anki nên không có hiện tượng này. Các bước nhảy nhỏ lúc bật / tắt tải CPU của phép thử quá tải cũng là
phần dùng chung (khung hình vẽ bằng CPU). Từ 30/11 tối `e2e_ram.js` ghi thêm `Pss_Anon` / `Private_Dirty` (không lệch khi tiến
trình khác thoát) và `ram_phan_tich.py` có cột "Anki ẩn danh"; các bảng ở trên dùng USS nên có thể lệch lên (không bao giờ lệch xuống)
— không đổi kết luận "không rò".

Thử thêm **máy quá tải** (5 tiến trình chiếm hết 4 nhân CPU, 40 phút, Giáng sinh + nhạc): vườn để yên vẫn phẳng (tổng 449 → 422 → 419
MB, phần riêng của Anki 125 → 127, trang 145 → 145); cửa sổ hoạt hình đối chứng trong Anki **không cài add-on** (canvas 60 khung / giây
+ WebAudio như nhạc nền) cũng phẳng.

## 3. Nguyên nhân + cách sửa

`GardenDialog.__init__` gọi `super().__init__(mw, …)` — cửa sổ chính làm cha, Qt giữ cửa sổ con tới khi cha bị xoá; `closeEvent` chỉ
dọn trang (`web.cleanup()`) mà không xoá cửa sổ. Mỗi lần mở vườn, `open_garden` tạo **cửa sổ mới** (`_dialog = None` lúc đóng). 1.36.5 đã
dừng đồng hồ 60 giây của cửa sổ cũ (hết "cửa sổ ma chạy ngầm") nhưng ghi rõ "không xoá cửa sổ … vì thao tác chấm thẻ chạy nền còn giữ
cửa sổ làm cha — để sau phát hành". 1.36.7 làm phần đó:

- `closeEvent` (dọn **một lần** — `_closed`; chỉ bỏ `_dialog` khi đúng là cửa sổ này) → cuối cùng gọi **`_release_closed(self)`**.
- `_release_closed`: lượt chấm / hoàn tác đang lưu ở luồng nền (`_busy` — cửa sổ là cha của thao tác `answer_card` / `undo`), đang xuất
  PDF (trang con), hoặc **còn hộp thoại con đang mở** (báo lỗi, chọn file) → hẹn 1 giây xét lại; quá `RELEASE_WAIT` (120) lần thì để
  yên như trước (an toàn hơn xoá). Hết bận → bỏ danh sách cây / thẻ, `deleteLater()`.
- Gọi lại muộn không đụng cửa sổ đã xoá: Esc (`_on_esc` → `close()` chỉ khi cửa sổ còn), sửa điều ước bằng Gemini xong
  (`_le_fix_done`: `_dialog is self and not _qt_deleted(self) and isVisible()`), **lượt chấm lỗi lúc vườn vừa đóng** → hộp báo lỗi lấy
  cửa sổ chính làm cha và không bảo "bấm chấm lại" (trước: hộp báo lỗi gắn vào cửa sổ đã đóng, bảo chấm lại trên bảng không còn).
- `sip` lấy từ `aqt.qt` (có ở mọi bản Anki add-on hỗ trợ, 23.10 → 26.9).

## 4. Test mới (ngoài bộ có sẵn)

| Test | Nội dung | 1.36.6 | 1.36.7 |
|---|---|---|---|
| `tests/anki/e2e_ram.js` (+ `run_ram_pure.sh`, `ram_phan_tich.py`, `ram_bieu_do.py`) | đo bộ nhớ phiên học dài: 6 chế độ `garden` / `anki` / `anki_bg` / `idle` / `openclose` / `pure`, `KB_RAM_LE=1` Giáng sinh, `KB_RAM_IMG` số ảnh, `KB_RAM_REAL` StackChan + màn chào như máy thật | rò ở `openclose` | xem mục 2 |
| `tests/anki/e2e_1367.js` | lặp từng thao tác + đo PSS / bộ nhớ JS / DOM / bộ nghe: A Tưới ngay ↔ Dừng ×40, B bảng Nhà / Trò chơi / Báo / Lịch hoa / Nhiệm vụ / ⚙ ×20, C đổi cảnh ×60, D đổi cỡ cửa sổ ×30, E mở / đóng vườn ×40, F đóng lúc đang lưu / đang hoàn tác / lượt chấm lỗi, G Esc rồi mở lại học tiếp | **đỏ 7** (E, F, G) | **36/36** (26.9.4 và 23.10.1) |
| `tests/anki/e2e_1367b.js` | bấm bừa có hạt (`KB_SEED`, `KB_OPS`): mở / đóng / Esc / chấm / Ctrl+Z / bảng / đổi cỡ / chấm ở màn ôn Anki / đóng ngay sau lượt chấm, 0–400 ms; không lỗi Python / JS / traceback, tối đa một cửa sổ sống | — | hạt 1367 / 2026 / 77, 300–400 thao tác: **8/8** mỗi hạt (37–40 lượt chấm trong vườn, 8–11 lần đóng vườn lúc lượt chấm / hoàn tác đang lưu); 23.10.1: **8/8** |
| `tests/core/test_1367.py` | hàm thật `_release_closed` với Qt / mw giả (bận, PDF, hộp thoại con, quá hạn, đã xoá, lỗi), soát mã `closeEvent` / gọi lại muộn, hợp đồng dữ liệu = 1.36.6 | đỏ | **36/36** |

Khối A–D (thao tác trong một cửa sổ vườn) **không rò** ở cả hai bản: bộ nhớ JS sau dọn rác 4,6 → 4,8 MB, DOM / bộ nghe không đổi sau
vòng đầu (vòng đầu mỗi bảng dựng DOM của nó một lần: 600 → 1.074 phần tử, rồi đứng yên), trang vườn ±15 MB.

## 5. Hồi quy

| Bộ | Kết quả trên gói 1.36.7 (giải nén) |
|---|---|
| `tests/run_all.sh` (`ANKI_PY` = aqt 26.9.4, `PY39` = aqt 23.10.1) | **86 mục, TỔNG: TẤT CẢ OK** (mới: `core/test_1367.py` 36/36; `trang/test_trang.py` 44/44 sau khi chạy lại `node site/tools/xuat_hinh.js` — dữ liệu trang web mang số phiên bản) |
| Cập nhật đè trong Anki thật (`anki/run_capnhat.sh`) | **1.36.6 (đang trên AnkiWeb) → 1.36.7: 18/18** · **1.31.3 → 1.36.7: 18/18** — mọi khoá collection, file `user_files/`, cấu hình giữ nguyên |
| Đồng bộ thật (`dong_bo/run_e2e.sh`, máy chủ đồng bộ của Anki chạy cục bộ) | **47/47** |
| Anki 26.9.4 | `e2e_1367` 36/36, `e2e_1367b` 8/8 ×3 hạt, `e2e_dongvuon` 10/10, `e2e_tour` 12/12, `e2e_134` 87/87, `e2e_1314` (Ctrl+Z, có "đóng vườn khi đang hoàn tác") 53/53, `e2e_1322` (✎ Sửa thẻ) 40/40, `e2e_1355` 25/25, `e2e_1362` 40/40, `e2e_1354` 75/75, `e2e_136` 66/66, `e2e_1361` 81/81, `e2e_126` 39/39, `e2e_fuzz` 6/6, `e2e_fuzz_noel` 5/5, `e2e_nhayanh` 5/5, `e2e_1303` (vườn để mở tự sang ngày) 49/49, `e2e_1311` 42/42, `e2e_131` 89/89, `e2e_phiendai` 14/14 |
| Anki 23.10.1 (Qt 6.6, bản cũ nhất add-on hỗ trợ) | `e2e_1367` 36/36, `e2e_1367b` 8/8, `e2e_tour` 12/12, `e2e_134` 87/87, `e2e_1314` 53/53, `e2e_dongvuon` 10/10 |

Ghi chú khi chạy:
- `e2e_126` "thú đi chơi → StackChan báo nhẹ" đỏ ở **cả 1.36.6 lẫn 1.36.7** khi chạy ngày 30/11: màn chào chỉ có 3 tin, mùa Giáng sinh
  (15/11 → 31/12) tin tủ lịch "Mai mở Lịch chờ Giáng sinh" đứng trước nên tin "Cho ăn" bị đẩy ra — câu của StackChan vẫn nhắc "Mít đi
  chơi rồi — cho ăn là về nhé." và thẻ Hôm nay vẫn có dòng thú nuôi. Đúng thiết kế (như ngày có gánh hàng rong, 1.31.2) → sửa kịch bản.
- Lượt đầu có 3 kịch bản đỏ vì **mình chạy hai lô trên cùng một slot** (trùng cổng điều khiển → `zz_kbtest` không mở được cổng,
  kịch bản điều khiển nhầm Anki kia); chạy lại mỗi lô một slot: đạt hết (số ở bảng trên).
- `e2e_nhayanh` cần Pillow trong `KB_PIL_PY` (môi trường mới chưa có → `uv pip install pillow`).

## 6. Thêm: những điều tìm thấy khi đo

- **Đo bộ nhớ khi chạy nhiều Anki song song**: USS (Private_Clean + Private_Dirty) của một Anki nhảy +70 MB khi Anki khác thoát (thư viện
  dùng chung thành "riêng") — dùng Pss_Anon / Private_Dirty để so (mục 2.4).
- **Môi trường test**: `col.decks.update_config` với giới hạn 99.999 thẻ mới / ngày bị Anki bỏ qua lặng lẽ (tối đa 9.999) — deck của
  kịch bản ở lại 20 thẻ / ngày. `e2e_ram.js` dùng 9.999 và kiểm lại sau khi đặt.
- Ở màn ôn của Anki, khi ことば畑 hiện chú thích nổi (cây lên giai đoạn, xong nhiệm vụ) thì `tooltip()` của Anki cũng để lại một
  `QTimer` dưới cửa sổ chính (`progress.timer(parent=aw)`) — cùng loại với mục 1.4, rất nhỏ.
- Vòng vẽ của vườn đã tự giảm nhịp khi cửa sổ không được chọn (`document.hasFocus()`) và dừng vẽ khi trang ẩn. Học ở màn ôn của Anki
  với vườn mở phía sau tốn ngang học trong vườn (~600 MB) và cũng không tăng theo thời gian (chế độ `anki_bg`).
- Bộ nhớ đệm trong mã (từ của báo, cây thông, đèn sân, đồ của StackChan, hàng đợi thông báo ≤ 5, hiệu ứng…) đều có giới hạn.

## 7. Người dùng kiểm tra trên máy thật (~5 phút)

1. Mở Anki (chưa mở vườn), mở **Task Manager** (Windows: Ctrl+Shift+Esc → tab *Details*, cột *Memory (private working set)*; macOS:
   Activity Monitor): ghi tổng bộ nhớ của `anki.exe` + các `QtWebEngineProcess.exe`.
2. Mở vườn → đóng (X hoặc Esc), lặp ~15 lần. Bản 1.36.6: `anki.exe` tăng đều ~3 MB mỗi lần, không giảm. Bản 1.36.7: tăng ít lần đầu
   rồi đứng yên.
3. (Tuỳ) Học 20–30 phút trong vườn: tăng vài phút đầu rồi đứng yên. Vườn mở thì cao hơn Anki một mình ~250–280 MB — là bình thường.
4. (Tuỳ) Để vườn mở, không học, 30–60 phút (máy đang làm việc khác cũng được): tổng bộ nhớ nên đứng yên. Nếu thấy tăng đều thì báo lại
   kèm ảnh Task Manager trước / sau.
