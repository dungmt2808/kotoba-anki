#!/bin/bash
# run_ram_pure.sh OUT — đối chứng cho e2e_ram.js: Anki 26.9.4 KHÔNG cài ことば畑 (chỉ add-on test zz_kbtest), học ở màn ôn của Anki.
# Biến như e2e_ram.js (KB_RAM_MIN, KB_RAM_PACE…); KB_SLOT (mặc định 4).
HERE=$(cd "$(dirname "$0")" && pwd); OUT=$1; slot=${KB_SLOT:-4}
export KB_CDP_PORT=$((9500 + slot)) KB_CTRL_PORT=$((9600 + slot)) ANKI_SINGLE_INSTANCE_KEY=kbv$slot USER=kbv$slot LOGNAME=kbv$slot KB_RAM_MODE=pure
unset RUST_BACKTRACE
BASE=/tmp/kb_anki_v$slot; PY=${ANKI_PY:-$HOME/venvs/aqt-26.9.4/bin/python}
mkdir -p "$OUT"
ANKI_PY=$PY "$HERE/setup_base.sh" "$BASE" "$HERE/../../kotoba_batake" > "$OUT/setup.log" 2>&1 || { echo "dựng thư mục Anki LỖI"; exit 1; }
rm -rf "$BASE/addons21/kotoba_batake"
(
  export QT_QPA_PLATFORM=offscreen QTWEBENGINE_REMOTE_DEBUGGING=$KB_CDP_PORT QTWEBENGINE_DISABLE_SANDBOX=1 ANKI_NOHIGHDPI=1
  export QTWEBENGINE_CHROMIUM_FLAGS="--no-sandbox --disable-gpu --remote-allow-origins=*"
  exec "$PY" -c "import aqt as A; A.run()" -b "$BASE" -p Test > "$OUT/anki.log" 2>&1
) &
APID=$!
for i in $(seq 1 90); do curl -s -X POST "127.0.0.1:$KB_CTRL_PORT" -d 'result = bool(mw.col)' 2>/dev/null | grep -q true && break; sleep 1; done
(cd "$HERE" && timeout ${KB_TIMEOUT:-8400} node e2e_ram.js "$OUT") > "$OUT/e2e_ram.out" 2>&1
echo "pure: $(grep -E 'KẾT QUẢ|LỖI' "$OUT/e2e_ram.out" | tail -1)"
kill $APID 2>/dev/null; sleep 3; kill -9 $APID 2>/dev/null
