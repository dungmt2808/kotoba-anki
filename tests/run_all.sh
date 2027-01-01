#!/bin/bash
# run_all.sh [ADDON] — test offline (không mạng, không Qt). Không đưa ADDON thì dùng mã nguồn kotoba_batake/ ở gốc repo (từ 1.23).
#   ANKI_PY=<python có gói anki> để chạy cả test_dict.py (collection Anki thật).
#   OLD_ADDON=<thư mục add-on bản 1.15> để test_116.py chạy cả vòng "máy khác còn bản cũ".
#   OLD116=<thư mục add-on bản 1.16> để test_117.py chạy mã 1.16 thật lưu đè cấu hình trường.
#   OLD118=<thư mục add-on bản 1.18> để test_119.py chạy mã 1.18 thật lưu trạng thái báo (khoá báo tiếng Anh vẫn còn).
#   OLD119=<thư mục add-on bản 1.19.0> để test_1191.py chạy mã 1.19.0 thật lưu trạng thái (khoá deck đã chọn còn nguyên).
#   OLD1191=<thư mục add-on bản 1.19.1> để test_120.py chạy mã 1.19.1 thật lưu ví / báo / cấu hình (khoá nhật ký còn nguyên).
#   OLD120=<thư mục add-on bản 1.20.0> để test_121.py chạy mã 1.20.0 thật lưu ví / báo / cấu hình / nhật ký (khoá album còn nguyên).
#   OLD121=<thư mục add-on bản 1.21.0> để test_122.py chạy mã 1.21.0 thật lưu ví / đặt luật / chế tác (giống tự vẽ còn nguyên).
#   OLD123=<thư mục add-on bản 1.23.0> cho test_124.py (không đặt thì lấy từ git, commit ba0aa5a).
#   OLD124=<thư mục add-on bản 1.24.0> cho test_125.py (không đặt thì lấy từ git, commit bc66f66).
#   OLD125=<thư mục add-on bản 1.25.0> cho test_1251.py (không đặt thì lấy từ git, commit 1912fb7).
#   OLD1261=<thư mục add-on bản 1.26.1> cho test_128.py (không đặt thì lấy từ git, commit 6021c57).
#   OLD128=<thư mục add-on bản 1.28.0> cho test_130.py (không đặt thì lấy từ git, commit 59e43c5).
HERE=$(cd "$(dirname "$0")" && pwd)
ADDON=${1:-$HERE/../kotoba_batake}
FAIL=0
echo "== core/test_offline.py"; python3 "$HERE/core/test_offline.py" "$ADDON" || FAIL=1
echo "== core/test_more.py"
OUT=$(python3 "$HERE/core/test_more.py" "$ADDON" 2>&1); RC=$?
echo "$OUT" | grep -E "✗|KẾT QUẢ"; [ $RC = 0 ] || FAIL=1
echo "== core/test_119.py"
OUT=$(python3 "$HERE/core/test_119.py" "$ADDON" ${OLD118:+"$OLD118"} 2>&1); RC=$?
echo "$OUT" | grep -E "✗|KẾT QUẢ"; [ $RC = 0 ] || FAIL=1
echo "== core/test_116.py"
OUT=$(python3 "$HERE/core/test_116.py" "$ADDON" ${OLD_ADDON:+"$OLD_ADDON"} 2>&1); RC=$?
echo "$OUT" | grep -E "✗|KẾT QUẢ"; [ $RC = 0 ] || FAIL=1
echo "== core/test_1225.py"
OUT=$(python3 "$HERE/core/test_1225.py" "$ADDON" 2>&1); RC=$?
echo "$OUT" | grep -E "✗|KẾT QUẢ"; [ $RC = 0 ] || FAIL=1
echo "== core/test_1226.py"
OUT=$(python3 "$HERE/core/test_1226.py" "$ADDON" 2>&1); RC=$?
echo "$OUT" | grep -E "✗|KẾT QUẢ"; [ $RC = 0 ] || FAIL=1
echo "== core/test_123.py"
OUT=$(python3 "$HERE/core/test_123.py" "$ADDON" 2>&1); RC=$?
echo "$OUT" | grep -E "✗|KẾT QUẢ"; [ $RC = 0 ] || FAIL=1
echo "== core/test_124.py"
OUT=$(python3 "$HERE/core/test_124.py" "$ADDON" ${OLD123:+"$OLD123"} 2>&1); RC=$?
echo "$OUT" | grep -E "✗|KẾT QUẢ"; [ $RC = 0 ] || FAIL=1
echo "== core/test_125.py"
OUT=$(python3 "$HERE/core/test_125.py" "$ADDON" ${OLD124:+"$OLD124"} 2>&1); RC=$?
echo "$OUT" | grep -E "✗|KẾT QUẢ"; [ $RC = 0 ] || FAIL=1
echo "== core/test_1251.py"
OUT=$(python3 "$HERE/core/test_1251.py" "$ADDON" ${OLD125:+"$OLD125"} 2>&1); RC=$?
echo "$OUT" | grep -E "✗|KẾT QUẢ"; [ $RC = 0 ] || FAIL=1
echo "== core/test_1253.py"
OUT=$(python3 "$HERE/core/test_1253.py" "$ADDON" 2>&1); RC=$?
echo "$OUT" | grep -E "✗|KẾT QUẢ"; [ $RC = 0 ] || FAIL=1
echo "== core/test_1255.py"
OUT=$(python3 "$HERE/core/test_1255.py" "$ADDON" 2>&1); RC=$?
echo "$OUT" | grep -E "✗|KẾT QUẢ"; [ $RC = 0 ] || FAIL=1
echo "== core/test_1258.py"
OUT=$(python3 "$HERE/core/test_1258.py" "$ADDON" 2>&1); RC=$?
echo "$OUT" | grep -E "✗|KẾT QUẢ"; [ $RC = 0 ] || FAIL=1
echo "== core/test_1259.py"
OUT=$(python3 "$HERE/core/test_1259.py" "$ADDON" 2>&1); RC=$?
echo "$OUT" | grep -E "✗|KẾT QUẢ"; [ $RC = 0 ] || FAIL=1
echo "== core/test_126.py"
OUT=$(python3 "$HERE/core/test_126.py" "$ADDON" 2>&1); RC=$?
echo "$OUT" | grep -E "✗|KẾT QUẢ"; [ $RC = 0 ] || FAIL=1
echo "== core/test_1261.py"
OUT=$(python3 "$HERE/core/test_1261.py" "$ADDON" 2>&1); RC=$?
echo "$OUT" | grep -E "✗|KẾT QUẢ"; [ $RC = 0 ] || FAIL=1
echo "== core/test_128.py"
OUT=$(python3 "$HERE/core/test_128.py" "$ADDON" ${OLD1261:+"$OLD1261"} 2>&1); RC=$?
echo "$OUT" | grep -E "✗|KẾT QUẢ"; [ $RC = 0 ] || FAIL=1
echo "== core/test_130.py"
OUT=$(python3 "$HERE/core/test_130.py" "$ADDON" ${OLD128:+"$OLD128"} 2>&1); RC=$?
echo "$OUT" | grep -E "✗|KẾT QUẢ"; [ $RC = 0 ] || FAIL=1
echo "== core/test_1301.py (1.30.1: sàn / tường theo kiểu nhà, hỏi trước khi trả xu, thu gọn bảng Hôm nay, liên hệ, câu chữ)"
OUT=$(python3 "$HERE/core/test_1301.py" "$ADDON" 2>&1); RC=$?
echo "$OUT" | grep -E "✗|KẾT QUẢ"; [ $RC = 0 ] || FAIL=1
echo "== core/test_1301.js (1.30.1: khách không đi ngang qua nhà, thú trong nhà đi theo gian)"
OUT=$(node "$HERE/core/test_1301.js" "$ADDON" 2>&1); RC=$?
echo "$OUT" | grep -E "✗|KẾT QUẢ"; [ $RC = 0 ] || FAIL=1
echo "== core/test_1303.py (1.30.3: bảng màu ấm + độ tương phản, câu chữ đồng bộ, số xu một kiểu, vườn mở qua ngày mới, Esc ở ⚙)"
OUT=$(python3 "$HERE/core/test_1303.py" "$ADDON" 2>&1); RC=$?
echo "$OUT" | grep -E "✗|KẾT QUẢ"; [ $RC = 0 ] || FAIL=1
echo "== core/test_131.py (1.31: chuỗi từ lúc cài, chỉ nút Nhà & Cửa hàng mở bảng Nhà, đồ tự vẽ cho StackChan + StackChan sinh hoạt mặc đồ)"
OUT=$(python3 "$HERE/core/test_131.py" "$ADDON" 2>&1); RC=$?
echo "$OUT" | grep -E "✗|KẾT QUẢ"; [ $RC = 0 ] || FAIL=1
echo "== core/test_1311.py (1.31.1: 8 lỗi của audit 14/11 — lưu như một lần (lỗi ghi → không trừ xu, không nửa món), sao lưu theo hồ sơ, đồ mặc trùng chỗ, soát mã Xưởng / hộp hỏi / khoá / chấm thẻ)"
OUT=$("${ANKI_PY:-python3}" "$HERE/core/test_1311.py" "$ADDON" 2>&1); RC=$?
echo "$OUT" | grep -E "✗|KẾT QUẢ|bỏ qua"; [ $RC = 0 ] || FAIL=1
echo "== core/test_1312.py (1.31.2: dấu phiên bản, giữ dữ liệu vườn khi đồng bộ, khoanh vùng hư hại từng nút, lưới an toàn khi đọc hỏng, nối dây đồng bộ / ôn thẻ)"
OUT=$(python3 "$HERE/core/test_1312.py" "$ADDON" 2>&1); RC=$?
echo "$OUT" | grep -E "✗|KẾT QUẢ"; [ $RC = 0 ] || FAIL=1
echo "== core/test_ngau_nhien.py (1.30: thao tác ngẫu nhiên + bất biến của ví)"
OUT=$(python3 "$HERE/core/test_ngau_nhien.py" "$ADDON" 2>&1); RC=$?
echo "$OUT" | grep -E "✗|KẾT QUẢ"; [ $RC = 0 ] || FAIL=1
echo "== core/test_ban_cu.py (1.30: mã thật của 1.23 – 1.28 đọc + lưu vườn 1.30)"
OUT=$(python3 "$HERE/core/test_ban_cu.py" "$ADDON" 2>&1); RC=$?
echo "$OUT" | grep -E "✗|KẾT QUẢ|bỏ qua"; [ $RC = 0 ] || FAIL=1
echo "== audit_20261112/core_audit.py (1.28: lỗi đã sửa → giữ làm kiểm tra hồi quy)"
OUT=$(python3 "$HERE/audit_20261112/core_audit.py" "$ADDON" --out "${TMPDIR:-/tmp}/kb_core_audit.json" 2>&1); RC=$?
echo "$OUT" | grep -E "^FAIL|CORE AUDIT"; [ $RC = 0 ] || FAIL=1
echo "== core/test_kit.py (bộ kotoba_daily)"
OUT=$(python3 "$HERE/core/test_kit.py" "$ADDON" 2>&1); RC=$?
echo "$OUT" | grep -E "✗|KẾT QUẢ"; [ $RC = 0 ] || FAIL=1
if "${ANKI_PY:-python3}" -c "import anki.collection" 2>/dev/null; then
  echo "== core/test_dict.py"
  OUT=$("${ANKI_PY:-python3}" "$HERE/core/test_dict.py" "$ADDON" 2>&1); RC=$?
  echo "$OUT" | grep -E "✗|KẾT QUẢ"; [ $RC = 0 ] || FAIL=1
  echo "== core/test_117.py"
  OUT=$("${ANKI_PY:-python3}" "$HERE/core/test_117.py" "$ADDON" ${OLD116:+"$OLD116"} 2>&1); RC=$?
  echo "$OUT" | grep -E "✗|KẾT QUẢ"; [ $RC = 0 ] || FAIL=1
  echo "== core/test_1191.py"
  OUT=$("${ANKI_PY:-python3}" "$HERE/core/test_1191.py" "$ADDON" ${OLD119:+"$OLD119"} 2>&1); RC=$?
  echo "$OUT" | grep -E "✗|KẾT QUẢ"; [ $RC = 0 ] || FAIL=1
  echo "== core/test_120.py"
  OUT=$("${ANKI_PY:-python3}" "$HERE/core/test_120.py" "$ADDON" ${OLD1191:+"$OLD1191"} 2>&1); RC=$?
  echo "$OUT" | grep -E "✗|KẾT QUẢ"; [ $RC = 0 ] || FAIL=1
  echo "== core/test_121.py"
  OUT=$("${ANKI_PY:-python3}" "$HERE/core/test_121.py" "$ADDON" ${OLD120:+"$OLD120"} 2>&1); RC=$?
  echo "$OUT" | grep -E "✗|KẾT QUẢ"; [ $RC = 0 ] || FAIL=1
  echo "== core/test_122.py"
  OUT=$("${ANKI_PY:-python3}" "$HERE/core/test_122.py" "$ADDON" ${OLD121:+"$OLD121"} 2>&1); RC=$?
  echo "$OUT" | grep -E "✗|KẾT QUẢ"; [ $RC = 0 ] || FAIL=1
  echo "== core/test_118.py"
  OUT=$("${ANKI_PY:-python3}" "$HERE/core/test_118.py" "$ADDON" 2>&1); RC=$?
  echo "$OUT" | grep -E "✗|KẾT QUẢ"; [ $RC = 0 ] || FAIL=1
  # 1.31.1: các lỗi của nhánh audit/release-review-1.31-2026-11-14 đã sửa → giữ bộ test của audit làm kiểm tra hồi quy
  echo "== audit_20261114/core_audit.py (dữ liệu hỏng, xu, điểm ảnh, mã thật 1.30.3 mặc trùng chỗ)"
  OUT=$("${ANKI_PY:-python3}" "$HERE/audit_20261114/core_audit.py" "$ADDON" --out "${TMPDIR:-/tmp}/kb_core_audit_1114.json" 2>&1); RC=$?
  echo "$OUT" | grep -E "^FAIL|CORE AUDIT" | cut -c1-300; [ $RC = 0 ] || FAIL=1
  echo "== audit_20261114/deep_storage_audit.py (lỗi ghi collection Anki thật ở từng khoá, trigger SQLite)"
  OUT=$("${ANKI_PY:-python3}" "$HERE/audit_20261114/deep_storage_audit.py" "$ADDON" --out "${TMPDIR:-/tmp}/kb_deep_storage_1114.json" 2>&1); RC=$?
  echo "$OUT" | grep -E "^FAIL|DEEP STORAGE" | cut -c1-300; [ $RC = 0 ] || FAIL=1
  # 1.31.2: nhiều máy thật (collection Anki) + máy chủ đồng bộ thật của Anki chạy cục bộ (không ra mạng; ~4 phút)
  echo "== dong_bo/test_dong_bo.py (máy chủ đồng bộ thật của Anki: điện thoại đè cấu hình cũ, hai máy tính, đồng bộ toàn bộ, ngẫu nhiên)"
  OUT=$("${ANKI_PY:-python3}" "$HERE/dong_bo/test_dong_bo.py" "$ADDON" 2>&1); RC=$?
  echo "$OUT" | grep -E "✗|KẾT QUẢ|bỏ qua"; [ $RC = 0 ] || FAIL=1
else
  echo "– bỏ qua core/test_dict.py, core/test_117.py, core/test_1191.py, core/test_120.py, core/test_121.py, core/test_122.py, core/test_118.py, dong_bo/test_dong_bo.py (cần gói anki: ANKI_PY=<python có anki==26.9.3>)"
fi
echo "== core/test_guests.js"
OUT=$(node "$HERE/core/test_guests.js" "$ADDON" 2>&1); RC=$?
echo "$OUT" | grep -E "✗|KẾT QUẢ"; [ $RC = 0 ] || FAIL=1
echo "== core/test_life.js"
OUT=$(node "$HERE/core/test_life.js" "$ADDON" 2>&1); RC=$?
echo "$OUT" | grep -E "✗|KẾT QUẢ"; [ $RC = 0 ] || FAIL=1
echo "== core/test_colors.js"
OUT=$(node "$HERE/core/test_colors.js" "$ADDON" 2>&1); RC=$?
echo "$OUT" | grep -E "✗|KẾT QUẢ"; [ $RC = 0 ] || FAIL=1
echo "== core/test_music.js"
OUT=$(node "$HERE/core/test_music.js" "$ADDON" 2>&1); RC=$?
echo "$OUT" | grep -E "✗|KẾT QUẢ"; [ $RC = 0 ] || FAIL=1
for f in "$ADDON"/web/*.js; do node --check "$f" || FAIL=1; done
echo "== core/test_1313.py (1.31.3: Xưởng mở trang web chung — chỉ mục có tên; Báo lỗi → Gửi qua GitHub)"
OUT=$(python3 "$HERE/core/test_1313.py" "$ADDON" 2>&1); RC=$?
echo "$OUT" | grep -E "✗|KẾT QUẢ"; [ $RC = 0 ] || FAIL=1
echo "== core/test_1314.py (1.31.4: hợp đồng dữ liệu với bản đã phát hành 1.31.3, deck tiếng Trung không còn nhận là tiếng Nhật, Ctrl+Z trong bảng ôn)"
OUT=$("${ANKI_PY:-python3}" -W ignore "$HERE/core/test_1314.py" "$ADDON" 2>&1); RC=$?
echo "$OUT" | grep -E "✗|KẾT QUẢ|bỏ qua"; [ $RC = 0 ] || FAIL=1
echo "== core/test_1315.py (1.31.5: Gemini 4 Hydrogen + chia việc theo model, giọng đọc ≤ 3 / phút, Sổ tay làng 1 năm không thêm lượt gọi)"
OUT=$("${ANKI_PY:-python3}" -W ignore "$HERE/core/test_1315.py" "$ADDON" 2>&1); RC=$?
echo "$OUT" | grep -E "✗|KẾT QUẢ|bỏ qua"; [ $RC = 0 ] || FAIL=1
echo "== core/test_132.py (1.32: Ngôn ngữ trong vườn — soát chữ Anh / Trung / Hàn bằng công cụ độc lập; deck tiếng Trung / Hàn, lưu cho bản cũ)"
OUT=$("${ANKI_PY:-python3}" -W ignore "$HERE/core/test_132.py" "$ADDON" 2>&1); RC=$?
echo "$OUT" | grep -E "✗|KẾT QUẢ|JS:"; [ $RC = 0 ] || FAIL=1
echo "== core/test_132b.py (1.32: kiểm tra lần cuối — 3 bản (1.31.3, 1.31.5, 1.32) thay nhau lưu Cấu hình trường 3.000 lần, dữ liệu hỏng, deck tiếng Trung cấu hình ở bản cũ, chữ người dùng không bị dịch)"
OUT=$("${ANKI_PY:-python3}" -W ignore "$HERE/core/test_132b.py" "$ADDON" 2>&1); RC=$?
echo "$OUT" | grep -E "✗|KẾT QUẢ"; [ $RC = 0 ] || FAIL=1
echo "== core/test_1322.py (1.32.2: pinyin trên từng chữ — đối chiếu 2.000 từ pypinyin, không bao giờ ghép sai; deck Nhật / Anh không đổi)"
OUT=$("${ANKI_PY:-python3}" -W ignore "$HERE/core/test_1322.py" "$ADDON" 2>&1); RC=$?
echo "$OUT" | grep -E "✗|KẾT QUẢ|bỏ qua"; [ $RC = 0 ] || FAIL=1
echo "== core/test_133.py (1.33: báo tiếng Trung / tiếng Hàn — tối đa 2 báo, soát pinyin từng chữ, tiểu từ / đuôi tiếng Hàn, cả quy trình với Gemini giả, lời nhắc tiếng Anh không đổi, hợp đồng dữ liệu)"
OUT=$("${ANKI_PY:-python3}" -W ignore "$HERE/core/test_133.py" "$ADDON" 2>&1); RC=$?
echo "$OUT" | grep -E "✗|KẾT QUẢ|Traceback"; [ $RC = 0 ] || FAIL=1
echo "== core/test_1331.py (1.33.1: File → Import .colpkg giữ bản vừa khôi phục + không trừ xu, tab Nguồn báo gọn hơn, hợp đồng dữ liệu = 1.33.0)"
OUT=$(python3 "$HERE/core/test_1331.py" "$ADDON" 2>&1); RC=$?
echo "$OUT" | grep -E "✗|KẾT QUẢ"; [ $RC = 0 ] || FAIL=1
echo "== core/test_1332.py (1.33.2: đang viết báo thì khoá lựa chọn của báo, báo thêm sau khi viết xong thì từ mai, đang đồng bộ thì báo một câu, câu chữ gọn, ⚙ thu gọn)"
OUT=$(python3 "$HERE/core/test_1332.py" "$ADDON" 2>&1); RC=$?
echo "$OUT" | grep -E "✗|KẾT QUẢ"; [ $RC = 0 ] || FAIL=1
if "${ANKI_PY:-python3}" -c "import anki.collection" 2>/dev/null; then
  echo "== core/test_1333.py (1.33.3: lỗi audit 17/11 — đọc lỗi kéo dài ở từng kho, trả lại sau đồng bộ lỗi, lưu chung một lần, Anki tắt giữa sổ bù xu và ví, mã 1.31.3 thật xen kẽ, thử ngẫu nhiên có đối chứng, chữ không lẫn ngôn ngữ)"
  OUT=$("${ANKI_PY:-python3}" -W ignore "$HERE/core/test_1333.py" "$ADDON" 2>&1); RC=$?
  echo "$OUT" | grep -E "✗|KẾT QUẢ"; [ $RC = 0 ] || FAIL=1
  # 1.33.3: lỗi của nhánh audit/release-review-1.33.2-2026-11-17 đã sửa → giữ bộ phục hồi của audit làm kiểm tra hồi quy
  echo "== core/test_134.py (1.34: Trang trí thử — làm sạch bản thử, dùng bản thử mua + bày một lần, lỗi ghi từng khoá, 600 bản ngẫu nhiên có đối chứng, lưu theo hồ sơ, mã 1.31.3 mở cùng collection; cây deck = deck_due_tree; Phóng to; soát mã bảng ôn)"
  OUT=$("${ANKI_PY:-python3}" -W ignore "$HERE/core/test_134.py" "$ADDON" 2>&1); RC=$?
  echo "$OUT" | grep -E "✗|KẾT QUẢ|Traceback"; [ $RC = 0 ] || FAIL=1
  echo "== audit_20261117/recovery_round2.py (trả lại sau đồng bộ lỗi × 3 khoá × 3 cách tiếp tục, dừng tiến trình giữa hai lần ghi)"
  OUT=$("${ANKI_PY:-python3}" "$HERE/audit_20261117/recovery_round2.py" "$ADDON" --out "${TMPDIR:-/tmp}/kb_recovery_1117.json" 2>&1); RC=$?
  echo "$OUT" | grep -E "^FAIL|ROUND2"; [ $RC = 0 ] || FAIL=1
else
  echo "– bỏ qua core/test_1333.py, core/test_134.py, audit_20261117/recovery_round2.py (cần gói anki: ANKI_PY)"
fi
echo "== core/test_132c.py (1.34.1 kiểm tra thêm: Đuổi quạ so đáp án với deck / bộ gõ thật, đoán ngôn ngữ ~30 kiểu deck ngoài đời, Python 3.9 nếu có PY39)"
OUT=$("${ANKI_PY:-python3}" -W ignore "$HERE/core/test_132c.py" "$ADDON" 2>&1); RC=$?
echo "$OUT" | grep -E "✗|KẾT QUẢ"; [ $RC = 0 ] || FAIL=1
echo "== core/test_135.py (1.35: tiếng Đức / tiếng Pháp — lưu lang3 với mã 1.31.3 / 1.34.1 thay nhau lưu, nhận từ trong câu, báo Der Wortgarten / Le Jardin des Mots với Gemini giả, lời nhắc, bảng EU soát hunspell, Đuổi quạ / glang / ngày báo trong node)"
OUT=$("${ANKI_PY:-python3}" -W ignore "$HERE/core/test_135.py" "$ADDON" 2>&1); RC=$?
echo "$OUT" | grep -E "✗|KẾT QUẢ"; [ $RC = 0 ] || FAIL=1
# trang web chung (site/, GitHub Pages): đăng mã, dữ liệu trang khớp add-on (đổi hình mà quên `node site/tools/xuat_hinh.js` là báo)
echo "== core/test_1351.py (1.35.1: kiểm tra lại 1.35 — từ đồng hình Đức / Pháp, động từ tách / tiền tố, đoán ngôn ngữ Ý / Tây Ban Nha / Phần Lan, từ một chữ tiếng Trung, tiếng Hàn 쉬어요 / 도와줘요, Trang trí thử không mất bản thử lúc đồng bộ / file hỏng, câu chữ)"
OUT=$("${ANKI_PY:-python3}" -W ignore "$HERE/core/test_1351.py" "$ADDON" 2>&1); RC=$?
echo "$OUT" | grep -E "✗|KẾT QUẢ|Traceback"; [ $RC = 0 ] || FAIL=1
echo "== core/test_1352.py (1.35.2: lỗi audit 18/11 — Trang trí thử đọc lỗi một lần, chữ tách dấu NFD, deck có trường nghĩa tiếng Trung / Hàn, Điền vào câu mã HTML, kệ nhật ký, bộ đệm tra từ, viết hoa tiếng Đức, hai báo cùng ngày; Bắt đầu truyện mới với Gemini giả + mã 1.31.3)"
OUT=$("${ANKI_PY:-python3}" -W ignore "$HERE/core/test_1352.py" "$ADDON" 2>&1); RC=$?
echo "$OUT" | grep -E "✗|KẾT QUẢ|Traceback"; [ $RC = 0 ] || FAIL=1
echo "== core/test_1354.py (1.35.4: cây deck của báo như ô deck ở thanh trên (2.000 cây ngẫu nhiên), Lấy từ không kẹt \"Không dùng deck\", chuyển cảnh Tưới ↔ vườn: bề ngang vườn không đổi theo thanh cuộn, đổi chế độ cùng khung hình, mỗi lúc một bảng nổi; không thêm khoá / mục config)"
OUT=$("${ANKI_PY:-python3}" -W ignore "$HERE/core/test_1354.py" "$ADDON" 2>&1); RC=$?
echo "$OUT" | grep -E "✗|KẾT QUẢ|Traceback"; [ $RC = 0 ] || FAIL=1
echo "== core/test_1355.py (1.35.5: lỗi audit 19/11 — khoá ghi lúc đồng bộ tới khi so xong, bản chờ trả lại không mất, mốc chuỗi, báo Gemini khi tiếng Nhật dùng Claude Code, Lịch hoa, Esc một lớp, truyện mới / kỳ trước, trò chơi Đức / katakana, Ä Ö Ü, tiếng Hàn, từ mới, mã chia sẻ có dấu, Cloze của Anki; không thêm khoá / mục config)"
OUT=$("${ANKI_PY:-python3}" -W ignore "$HERE/core/test_1355.py" "$ADDON" 2>&1); RC=$?
echo "$OUT" | grep -E "✗|KẾT QUẢ"; [ $RC = 0 ] || FAIL=1
echo "== core/test_1356.py (1.35.6: nút Ẩn vườn / Hiện vườn trên bảng Báo — so với 1.35.5 chỉ đổi web/ + số bản, 1.31.3 đọc được ui.panel, soát mã)"
OUT=$(python3 -W ignore "$HERE/core/test_1356.py" "$ADDON" 2>&1); RC=$?
echo "$OUT" | grep -E "✗|KẾT QUẢ|Traceback"; [ $RC = 0 ] || FAIL=1
echo "== core/test_136.py (1.36: sự kiện Giáng sinh — tủ lịch 24 ngăn: luật mở / mở bù / vé giữ chuỗi, 2.000 tháng ngẫu nhiên có đối chứng, hộp quà, tặng / bù quà cho từng kiểu người dùng, kho + sổ ghi cùng một lần, hai máy gộp, mã 1.31.3 thật, Tin làng)"
OUT=$(python3 -W ignore "$HERE/core/test_136.py" "$ADDON" 2>&1); RC=$?
echo "$OUT" | grep -E "✗|KẾT QUẢ|Traceback"; [ $RC = 0 ] || FAIL=1
echo "== core/test_1361.py (1.36.1: thiệp + điều ước + mã thiệp, ông già Noel / thư theo ngày Anki + giờ máy, cất đồ 1/1, gộp hai máy 400 lượt ngẫu nhiên, mã 1.36.0 thật chạy chen, Tin làng)"
OUT=$(python3 -W ignore "$HERE/core/test_1361.py" "$ADDON" 2>&1); RC=$?
echo "$OUT" | grep -E "✗|KẾT QUẢ|Traceback"; [ $RC = 0 ] || FAIL=1
echo "== core/test_1362.py (1.36.2: sửa lỗi audit 24/11 — thiệp nhận xoá rồi giữ lại qua collection + 400 lượt hai máy, cắt sổ sau khi gộp, ca biên ngày giờ, mã 1.36.1 thật chạy chen, soát cầu nối)"
OUT=$(python3 -W ignore "$HERE/core/test_1362.py" "$ADDON" 2>&1); RC=$?
echo "$OUT" | grep -E "✗|KẾT QUẢ|Traceback"; [ $RC = 0 ] || FAIL=1
echo "== core/test_1363.py (1.36.3: vẽ tay cho Giáng sinh — hình vẽ trên thiệp: giải mã chặt, mã thiệp + giới hạn, quả châu tự vẽ: luật ngày, gộp hai máy 400 lượt có đối chứng, ông già Noel thấy, mã 1.36.2 thật chạy chen, hợp đồng dữ liệu)"
OUT=$(python3 -W ignore "$HERE/core/test_1363.py" "$ADDON" 2>&1); RC=$?
echo "$OUT" | grep -E "✗|KẾT QUẢ|Traceback"; [ $RC = 0 ] || FAIL=1
echo "== core/test_1364.py (1.36.4: kiểm tra lần cuối — người mới cài trong mùa Giáng sinh vẫn có hướng dẫn 3 bước, cảnh tối 24 / thư 25 chờ màn chào xong (hàm thật bằng node), hợp đồng dữ liệu = 1.36.3)"
OUT=$(python3 -W ignore "$HERE/core/test_1364.py" "$ADDON" 2>&1); RC=$?
echo "$OUT" | grep -E "✗|KẾT QUẢ|Traceback"; [ $RC = 0 ] || FAIL=1
echo "== core/test_1365.py (1.36.5: cửa sổ vườn đã đóng không chạy ngầm, hợp đồng dữ liệu = 1.36.4; kiểm tra 1.36.4 lần 2: ổ đĩa đầy khi ghi sổ Giáng sinh, giờ đổi ngày 0 / 4 / 23, ngày rất xa / đồng hồ lùi)"
OUT=$(python3 -W ignore "$HERE/core/test_1365.py" "$ADDON" 2>&1); RC=$?
echo "$OUT" | grep -E "✗|KẾT QUẢ"; [ $RC = 0 ] || FAIL=1
echo "== core/test_1367.py (1.36.7: chép chính tả tiếng Nhật nhận kanji lẫn kana — trộn, số, bộ gõ, sai vẫn sai; thời gian chờ Gemini theo model, model chậm; giọng đọc làm sau, dùng lại giọng có sẵn)"
OUT=$(python3 -W ignore "$HERE/core/test_1367.py" "$ADDON" 2>&1); RC=$?
echo "$OUT" | grep -E "✗|KẾT QUẢ"; [ $RC = 0 ] || FAIL=1
echo "== core/test_137.py (1.37.0: 26 món mới — danh mục, hình, mua / đặt / lưu, máy còn 1.36.7 lưu đè rồi lên lại; 14 việc mới; cài đặt bé trên khung thẻ; test_137.js: mọi động tác, mùa, đồng hồ giờ học)"
OUT=$(python3 -W ignore "$HERE/core/test_137.py" "$ADDON" 2>&1); RC=$?
echo "$OUT" | grep -E "✗|KẾT QUẢ"; [ $RC = 0 ] || FAIL=1
echo "== core/test_138.py (1.38.0: tầng 2 — xây từng gian, bày đồ, tường / sàn riêng, 8 bản cũ thật lưu đè rồi lên lại, 400 biến dạng; test_138.js: thú không đi xuyên tường 3 giờ × 6 cách xây, StackChan đúng tầng)"
OUT=$(python3 -W ignore "$HERE/core/test_138.py" "$ADDON" 2>&1); RC=$?
echo "$OUT" | grep -E "✗|KẾT QUẢ"; [ $RC = 0 ] || FAIL=1
echo "== core/test_139.py (1.39.0: công trình của làng — 600 lịch ôn đối chứng tính tay, xu + sổ ghi một lần khi ghi lỗi, 3.000 biến dạng, bản cũ thật lưu đè; test_139.js: 384 hình, 768 khung cảnh, bảng, khánh thành)"
OUT=$(python3 -W ignore "$HERE/core/test_139.py" "$ADDON" 2>&1); RC=$?
echo "$OUT" | grep -E "✗|KẾT QUẢ"; [ $RC = 0 ] || FAIL=1
echo "== core/test_1391.py (1.39.1: kiểm tra lại mã — công trình khi đồng hồ máy sai, 800 người chơi ngẫu nhiên, 120 ví × 70 lệnh bừa + lỗi ghi, 6.000 câu chép chính tả, câu dài không treo; test_1391.js: khánh thành khi sân Ẩn / Đứng yên, Giờ học ở giây cuối)"
OUT=$(python3 -W ignore "$HERE/core/test_1391.py" "$ADDON" 2>&1); RC=$?
echo "$OUT" | grep -E "✗|KẾT QUẢ"; [ $RC = 0 ] || FAIL=1
echo "== trang/test_trang.py (trang web: đăng / gỡ mã, biểu mẫu issue, GitHub Actions, dữ liệu khớp add-on)"
OUT=$(python3 "$HERE/trang/test_trang.py" "$ADDON" 2>&1); RC=$?
echo "$OUT" | grep -E "✗|KẾT QUẢ"; [ $RC = 0 ] || FAIL=1
if node -e "require('playwright')" 2>/dev/null; then
  echo "== core/test_1353.js (1.35.3: cỡ cảnh Lớn ban đêm — đèn sáng của dây trang trí nằm trên dây, không thành dây thứ hai ngang trời)"
  OUT=$(node "$HERE/core/test_1353.js" "$ADDON" 2>&1); RC=$?
  echo "$OUT" | grep -E "✗|KẾT QUẢ"; [ $RC = 0 ] || FAIL=1
  echo "== core/test_1356.js (1.35.6: nút Ẩn vườn của bảng Báo trong Chromium — ui:set, khung báo cao kín cửa sổ, hàng trên cùng 4.716 bố cục × 6 kiểu font)"
  OUT=$(node "$HERE/core/test_1356.js" "$ADDON" 2>&1); RC=$?
  echo "$OUT" | grep -E "✗|KẾT QUẢ|LỖI"; [ $RC = 0 ] || FAIL=1
  echo "== core/test_136.js (1.36: cây thông theo ngăn = cây gốc từng điểm ảnh, áo nhà 4 kiểu, đèn sân ≤ 400 bóng, quét ném lỗi, Dịu mắt đứng yên, tốc độ vẽ)"
  OUT=$(node "$HERE/core/test_136.js" "$ADDON" 2>&1); RC=$?
  echo "$OUT" | grep -E "✗|KẾT QUẢ"; [ $RC = 0 ] || FAIL=1
  echo "== core/test_1361.js (1.36.1: vẽ thiệp mọi khung / sticker, xưởng thiệp 4 cỡ cửa sổ, tự lưu, Esc từng lớp, cảnh đêm 24 × 7 kiểu sân, thư 7 tiếng, cất đồ, tự mở, Kỷ niệm)"
  OUT=$(node "$HERE/core/test_1361.js" "$ADDON" 2>&1); RC=$?
  echo "$OUT" | grep -E "✗|KẾT QUẢ"; [ $RC = 0 ] || FAIL=1
  echo "== core/test_1362.js (1.36.2: Esc Esc nhanh trên bảng Giáng sinh, bản Gemini sửa với điều ước xuống dòng, lưu thiệp lúc đồng bộ / đổi ô, trả lời đúng ô, tự mở khi ⚙ mở, cất đồ trống, thông báo nổi)"
  OUT=$(node "$HERE/core/test_1362.js" "$ADDON" 2>&1); RC=$?
  echo "$OUT" | grep -E "✗|KẾT QUẢ"; [ $RC = 0 ] || FAIL=1
  echo "== core/test_1363.js (1.36.3: thẻ ✎ Vẽ của xưởng thiệp — bút / tẩy / cỡ / hoàn tác / đồng hồ mã, bảng quả châu, cây ngoài sân, Kỷ niệm, lưu lúc đồng bộ)"
  OUT=$(node "$HERE/core/test_1363.js" "$ADDON" 2>&1); RC=$?
  echo "$OUT" | grep -E "✗|KẾT QUẢ"; [ $RC = 0 ] || FAIL=1
  echo "== core/test_1366.js (1.36.6: khung thẻ của bảng ôn tải sẵn + giải mã ảnh trước khi thay — thẻ mới không hiện chữ trước rồi ảnh mới bật vào; giới hạn 200 ms, gọi liền nhau, script chạy một lần, ảnh lỗi, hẹn giờ cũ)"
  OUT=$(node "$HERE/core/test_1366.js" "$ADDON" 2>&1); RC=$?
  echo "$OUT" | grep -E "✗|KẾT QUẢ"; [ $RC = 0 ] || FAIL=1
  echo "== trang/kiem_tra_trang.js (trang web trong Chromium: vùng vẽ khớp add-on từng điểm ảnh, giải mã = add-on, chạy cả trang)"
  OUT=$(node "$HERE/trang/kiem_tra_trang.js" "$ADDON" 2>&1); RC=$?
  echo "$OUT" | grep -E "✗|KẾT QUẢ"; [ $RC = 0 ] || FAIL=1
else
  echo "– bỏ qua trang/kiem_tra_trang.js (cần Playwright + Chromium)"
fi
[ $FAIL = 0 ] && echo "TỔNG: TẤT CẢ OK" || echo "TỔNG: CÓ LỖI"
exit $FAIL
