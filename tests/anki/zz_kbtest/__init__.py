"""Add-on chỉ dùng để test: nhận đoạn Python qua HTTP 127.0.0.1:9444 rồi chạy ở luồng chính của Anki;
ghi lại mọi lệnh phát âm thanh (máy test không có loa / mpv)."""
import json, os, threading, time, traceback
from http.server import BaseHTTPRequestHandler, HTTPServer
from aqt import mw, gui_hooks
from aqt.sound import av_player

LOG = []


def _play_tags(tags):
    for t in tags:
        LOG.append({"t": round(time.time(), 2), "tag": repr(t)})


# 1.26: màn chào khi mở vườn che trang → các kịch bản cũ tắt nó; kịch bản của màn chào (e2e_126.js) đặt lại False
try:
    import sys as _sys
    _kb = _sys.modules.get("kotoba_batake")
    if _kb is not None:
        _kb.GREET_TEST_OFF = True
        _kb.TOUR_TEST_OFF = True      # 1.26.1: hướng dẫn 3 bước cho người mới (e2e_1261.js bật lại)
        if hasattr(_kb, "vil_core"):
            _kb.vil_core.FRESH_DAYS = 0   # 1.39: 3 ngày đầu câu mời chọn công trình đứng đầu Tin làng — chen tin của kịch bản cũ (e2e_139.js bật lại)
        _kb.ASK_TEST_OFF = True       # 1.30.1: hộp "Hỏi trước khi trả xu" — kịch bản cũ bấm Mua là mua ngay (e2e_1301.js bật lại)
        _kb.LIFE_TEST_OFF = True      # 1.30: tắt StackChan sinh hoạt (không vẽ, không chip, không ghi sổ) cho kịch bản cũ —
        #                               thông báo "Sinh hoạt mới" chen vào hàng chờ thông báo (e2e_1259 F07), StackChan đứng trúng
        #                               điểm ảnh đang đo (e2e_124); e2e_130 / e2e_fuzz / release_sync / shots_130 / audit.js bật lại
        _kb.STREAK_TEST_ALL = True    # 1.31: chuỗi đếm cả lịch sử ôn của collection mẫu (như ≤ 1.30.3) — e2e_131.js đặt lại False
except Exception:
    pass

# 1.36.5: máy test mở được ankiweb.net → Anki hỏi "có bản mới không" lúc mở hồ sơ và so giờ máy chủ với đồng hồ máy giả (run_dongho.sh)
# → hộp "đồng hồ sai" chặn phím / trang. Anki ≤ 24.x không có tuỳ chọn tắt (mkbase.py đặt check_for_updates = False cho bản mới) → tắt ở đây
try:
    import aqt.update as _upd
    _upd.check_for_update = lambda *a, **k: None
except Exception:
    pass

av_player.play_tags = _play_tags
av_player.stop_and_clear_queue = lambda: LOG.append({"t": round(time.time(), 2), "tag": "STOP"})


class H(BaseHTTPRequestHandler):
    def log_message(self, *a):
        pass

    def do_POST(self):
        code = self.rfile.read(int(self.headers["Content-Length"])).decode("utf-8")
        box, ev = {}, threading.Event()

        def run():
            try:
                g = {"mw": mw, "LOG": LOG, "json": json, "os": os}
                exec(code, g)
                box["r"] = g.get("result")
            except Exception:
                box["err"] = traceback.format_exc()
            ev.set()
        mw.taskman.run_on_main(run)
        ev.wait(120)
        out = json.dumps(box, default=str, ensure_ascii=False).encode("utf-8")
        self.send_response(200)
        self.send_header("Content-Type", "application/json")
        self.end_headers()
        self.wfile.write(out)


_srv = []


def _start():
    if _srv:          # mở lại hồ sơ (test đổi hồ sơ, 1.22.6): cổng đã mở từ lần đầu
        return
    srv = HTTPServer(("127.0.0.1", int(os.environ.get("KB_CTRL_PORT", "9444"))), H)
    _srv.append(srv)
    threading.Thread(target=srv.serve_forever, daemon=True).start()


gui_hooks.profile_did_open.append(_start)
