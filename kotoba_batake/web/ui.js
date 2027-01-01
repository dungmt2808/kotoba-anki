/* ことば畑 – 1.14: Giao diện tự chỉnh. Mỗi chế độ (màn chính / khi ôn thẻ / trò chơi & báo) một kiểu:
   cảnh sân và ruộng chuyển động / đứng yên / mờ / ẩn, hạt bay theo mùa, mưa tuyết, thú nuôi, linh vật nói, hiệu ứng
   thành tích; màu bảng ôn và cỡ khung thẻ. Python lưu (config.json "ui", chỉ trên máy này) và làm sạch. */
var GardenUI = (function () {
  "use strict";

  const $ = (id) => document.getElementById(id);
  let G = null;
  let ui = null;              // cấu hình đã làm sạch (Python gửi kèm render / uiSaved)
  let mode = "main";
  let lastSig = "";
  let isOpen = false;

  const MODES = [["main", "Màn chính"], ["review", "Khi ôn thẻ"], ["panel", "Trò chơi & báo"]];
  const ROWS = [
    ["yard", "Cảnh sân (nhà, vùng)", [["full", "Chuyển động"], ["still", "Đứng yên"], ["dim", "Mờ, đứng yên"], ["hide", "Ẩn"]]],
    ["field", "Ruộng cây", [["full", "Chuyển động"], ["still", "Đứng yên"], ["dim", "Mờ, đứng yên"], ["hide", "Ẩn"]]],
    ["sky", "Hạt bay theo mùa (nền trang)", [["on", "Bật"], ["off", "Tắt"]]],
    ["weather", "Mưa / tuyết rơi, chớp", [["on", "Bật"], ["off", "Tắt"]]],
    ["pets", "Thú nuôi, khách, StackChan sinh hoạt", [["on", "Bật"], ["off", "Tắt"]]],
    ["mascot", "Linh vật nói chuyện", [["on", "Bật"], ["off", "Tắt"]]],
    ["joy", "Hiệu ứng thành tích", [["on", "Bật"], ["off", "Tắt"]]]
  ];
  const DEF = { yard: "full", field: "full", sky: "on", weather: "on", pets: "on", mascot: "on", joy: "on" };
  const PRESETS = [
    ["full", "Đầy đủ", "Mọi thứ chuyển động."],
    ["focus", "Tập trung khi ôn", "Khi ôn: ẩn sân, ruộng và bé trên khung, tắt hiệu ứng, khung thẻ to."],
    ["calm", "Dịu mắt", "Sân và ruộng đứng yên, không hạt bay, mưa, tuyết."]
  ];      // 1.23: bỏ "Ôn buổi tối" (bảng ôn Đêm vườn) — người dùng thấy không đẹp

  function conf() {
    if (ui) { return ui; }
    const d = G && G.data();
    return (d && d.ui) || null;
  }
  function detect() {
    if ($("kb-panel") && !$("kb-panel").hidden) { return "review"; }
    const ids = ["kb-game", "kb-paper", "kb-fields", "kb-ui", "kb-cal"];     // 1.20: Lịch hoa = chế độ "Trò chơi & báo"
    for (let i = 0; i < ids.length; i++) { const e = $(ids[i]); if (e && !e.hidden) { return "panel"; } }
    return "main";
  }
  function get(k, m) {
    const c = conf();
    const sub = c && c[m || mode];
    return (sub && sub[k]) || DEF[k];
  }
  const GLOB_DEF = { card: "normal", theme: "garden", scene: "normal", start: "last", deco: "on", greet: "on", trans: "on",
    today: "open", buyask: "on", zoom: "off", be: "on" };
  function glob(k) { const c = conf(); return (c && c[k]) || GLOB_DEF[k] || "garden"; }

  // thẻ đang ôn nằm trong iframe: bảng tối thì thêm lớp nightMode (như Anki) + màu nền dịu.
  // 1.23: bỏ bảng "Đêm vườn" → luôn gọi với false (gỡ lớp nếu trang còn giữ từ trước); Anki chế độ tối do garden.js lo
  function syncFrame(night) {
    const f = $("kb-card");
    let doc = null;
    try { doc = f && f.contentDocument; } catch (e) { doc = null; }
    if (!doc || !doc.body) { return; }
    if (doc.body.classList.contains("kb-night") === night) { return; }
    doc.body.classList.toggle("kb-night", night);
    doc.body.classList.toggle("nightMode", night);
    doc.body.classList.toggle("night_mode", night);
    if (night && !doc.getElementById("kb-night-css")) {
      const st = doc.createElement("style");
      st.id = "kb-night-css";
      st.textContent = "body.kb-night{background:#262d5e!important;color:#f4ecd8}" +
        "body.kb-night .card{background-color:transparent!important;color:#f4ecd8!important}" +
        "body.kb-night a{color:#ffd27a}body.kb-night hr{border-color:#4a55a8}";
      (doc.head || doc.documentElement).appendChild(st);
    }
  }

  function apply() {
    mode = detect();
    const app = $("kb-app");
    if (!app) { return; }
    const cls = ["kb-ui-m-" + mode, "kb-ui-yard-" + get("yard"), "kb-ui-field-" + get("field"),
      "kb-ui-th-" + glob("theme"), "kb-ui-card-" + glob("card"), "kb-ui-deco-" + glob("deco"), "kb-ui-today-" + glob("today"),
      "kb-ui-zoom-" + glob("zoom")];
    if (get("sky") === "off") { cls.push("kb-ui-sky-off"); }
    const sig = cls.join(" ");
    syncFrame(glob("theme") === "night");
    if (sig === lastSig) { return; }
    app.className.split(/\s+/).filter((c) => c.indexOf("kb-ui-") === 0).forEach((c) => app.classList.remove(c));
    cls.forEach((c) => app.classList.add(c));
    const first = !lastSig;
    lastSig = sig;
    syncQuick();
    window.dispatchEvent(new Event("kb-ui-change"));
    if (!first) { window.dispatchEvent(new Event("kb-relayout")); }
  }

  // ---- lưu ----
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function full() {
    const c = conf() ? clone(conf()) : {};
    MODES.forEach(([m]) => { c[m] = Object.assign({}, DEF, c[m] || {}); });
    Object.keys(GLOB_DEF).forEach((k) => { c[k] = c[k] || GLOB_DEF[k]; });
    return c;
  }
  function save(c) {
    ui = c;
    const d = G && G.data();
    if (d) { d.ui = c; }
    lastSig = "";
    apply();
    if (G) { G.send("ui:set:" + JSON.stringify(c)); }
    if (isOpen) { render(); }
  }

  // nút nhanh trên bảng ôn: ẩn / hiện sân + ruộng khi ôn thẻ; 1.34: Phóng to (chỉ còn thẻ + nút chấm)
  // 1.35.3 (người dùng: "cho lựa chọn giống bên thẻ học đi, chỉ ẩn vườn, hiện vườn thôi"): nút y hệt trên bảng Trò chơi —
  // đổi Sân + Ruộng của chế độ "Trò chơi & báo" (⚙ → Giao diện), vườn ẩn thì vùng chơi cao kín cửa sổ (garden.css)
  // 1.35.6 (người dùng 19/11: "thêm phần báo có mục ẩn vườn, hiện vườn"): nút thứ ba trên bảng Báo, cùng chế độ "Trò chơi & báo"
  // nên ẩn ở Báo thì Trò chơi cũng ẩn (và ngược lại) — hai nút luôn cùng chữ
  const QUICK = [["kb-rv-garden", "review"], ["kb-g-garden", "panel"], ["kb-p-garden", "panel"]];
  function quickHidden(m) { return get("yard", m) === "hide" && get("field", m) === "hide"; }
  function syncQuick() {
    QUICK.forEach(([id, m]) => {
      const b = $(id);
      if (!b) { return; }
      const hidden = quickHidden(m), t = hidden ? "Hiện vườn" : "Ẩn vườn";
      if (b.textContent !== t) { b.textContent = t; }
      b.setAttribute("aria-pressed", hidden ? "true" : "false");
    });
    const z = $("kb-rv-zoom");
    if (z) {
      const on = glob("zoom") === "on", t = on ? "Thu nhỏ" : "Phóng to";
      if (z.getAttribute("data-on") !== String(on)) {
        z.setAttribute("data-on", String(on));
        z.textContent = t + " ";
        const k = document.createElement("span"); k.className = "kb-key"; k.textContent = "F"; z.appendChild(k);
        z.title = on ? "Trở lại bảng ôn bình thường (F hoặc Esc)" : "Chỉ còn thẻ và nút chấm (F)";
        z.setAttribute("aria-pressed", on ? "true" : "false");
      }
    }
  }
  // 1.34 (góp ý: "ấn Ẩn vườn … ấn lại Hiện vườn thì vùng học lại không được lùi lên, vườn … chỉ có 1 chút xíu"): trước đây
  // Ẩn vườn đổi luôn cỡ khung thẻ sang "To hết chỗ" và lưu lại, Hiện vườn không trả về. Nay Ẩn vườn chỉ ẩn sân + ruộng (khung
  // thẻ tự cao ra khi vườn ẩn — garden.css), Hiện vườn trả khung thẻ về "Vừa" (cả người đã lỡ bấm ở bản cũ).
  function togglePanel() {
    const c = full(), hidden = quickHidden("panel");
    c.panel.yard = hidden ? "full" : "hide";
    c.panel.field = hidden ? "full" : "hide";
    save(c);
    window.scrollTo(0, 0);
  }
  function toggleQuick() {
    const c = full();
    const hidden = c.review.yard === "hide" && c.review.field === "hide";
    c.review.yard = hidden ? "full" : "hide";
    c.review.field = hidden ? "full" : "hide";
    if (hidden && c.card === "tall") { c.card = "normal"; }
    save(c);
  }
  function zoomOn() { return glob("zoom") === "on"; }
  function toggleZoom(on) {
    const c = full();
    const want = typeof on === "boolean" ? on : c.zoom !== "on";
    if ((c.zoom === "on") === want) { return; }
    c.zoom = want ? "on" : "off";
    save(c);
    window.scrollTo(0, 0);
  }

  // ---- bảng Giao diện ----
  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) { e.className = cls; }
    if (text !== undefined && text !== null) { e.textContent = text; }
    if (tag === "button") { e.type = "button"; e.addEventListener("mousedown", (ev) => ev.preventDefault()); }
    return e;
  }
  function render() {
    const st = $("kb-ui-stage");
    if (!st) { return; }
    const c = full();
    st.textContent = "";
    st.appendChild(el("div", "kb-ui-h", "Kiểu có sẵn"));
    const pr = el("div", "kb-ui-presets");
    PRESETS.forEach(([id, name, desc]) => {
      const b = el("button", "kb-btn kb-ui-preset");
      b.appendChild(el("b", null, name));
      b.appendChild(el("span", null, desc));
      b.addEventListener("click", () => {
        if (G) { G.send("ui:preset:" + id); }
        const note = $("kb-ui-note"); if (note) { note.textContent = "Đã chọn “" + name + "”"; }
      });
      pr.appendChild(b);
    });
    st.appendChild(pr);

    // 1.17: "Bảng ôn thẻ" lên trước, phần tự chỉnh từng chế độ gập lại (ít người cần)
    globals();
    const more = document.createElement("details");
    more.className = "kb-ui-more";
    more.open = moreOpen;
    more.addEventListener("toggle", () => { moreOpen = more.open; });
    const sum = document.createElement("summary");
    sum.textContent = "Tự chỉnh từng chế độ (nâng cao)";
    more.appendChild(sum);
    const tb = el("table", "kb-ui-table");
    const hr = el("tr");
    hr.appendChild(el("th", null, ""));
    MODES.forEach(([m, name]) => hr.appendChild(el("th", m === mode ? "is-now" : null, name + (m === mode ? " · đang xem" : ""))));
    tb.appendChild(hr);
    ROWS.forEach(([k, label, opts]) => {
      const tr = el("tr");
      tr.appendChild(el("td", "kb-ui-l", label));
      MODES.forEach(([m]) => {
        const td = el("td");
        const sel = document.createElement("select");
        sel.className = "kb-h-select"; sel.setAttribute("data-mode", m); sel.setAttribute("data-key", k);
        opts.forEach(([v, t]) => { const o = document.createElement("option"); o.value = v; o.textContent = t; sel.appendChild(o); });
        sel.value = c[m][k];
        sel.addEventListener("change", () => { const n = full(); n[m][k] = sel.value; save(n); });
        td.appendChild(sel);
        tr.appendChild(td);
      });
      tb.appendChild(tr);
    });
    more.appendChild(tb);
    st.appendChild(more);
  }
  let moreOpen = false;
  function globals() {
    const st = $("kb-ui-stage"), c = full();
    let g = null;
    const radios = (key, label, list) => {
      const box = el("div", "kb-ui-radio");
      box.appendChild(el("span", "kb-ui-l", label));
      list.forEach(([v, t]) => {
        const lab = el("label", "kb-ui-opt" + (c[key] === v ? " is-on" : ""));
        const r = document.createElement("input"); r.type = "radio"; r.name = "kb-ui-" + key; r.value = v; r.checked = c[key] === v;
        r.addEventListener("change", () => { const n = full(); n[key] = v; save(n); });
        lab.appendChild(r);
        if (key === "theme") { lab.appendChild(el("i", "kb-ui-sw kb-ui-sw-" + v)); }
        lab.appendChild(document.createTextNode(" " + t));
        box.appendChild(lab);
      });
      g.appendChild(box);
    };
    // 1.23: nhóm "Màn chính" — cỡ dải cảnh, cảnh hiện khi mở vườn
    st.appendChild(el("div", "kb-ui-h", "Màn chính"));
    g = el("div", "kb-ui-globals");
    radios("scene", "Cỡ cảnh", [["normal", "Vừa"], ["large", "Lớn"]]);
    radios("start", "Mở vườn ở", [["last", "Cảnh đang xem"], ["yard", "Sân vườn"]]);
    radios("deco", "Dây trang trí", [["on", "Hiện"], ["off", "Ẩn"]]);     // 1.25
    radios("greet", "Chào khi mở vườn", [["on", "Bật"], ["off", "Tắt"]]);     // 1.26
    radios("trans", "Chuyển cảnh", [["on", "Bật"], ["off", "Tắt"]]);
    radios("today", "Bảng Hôm nay", [["open", "Mở"], ["mini", "Thu gọn"]]);       // 1.30.1
    radios("buyask", "Hỏi trước khi trả xu", [["on", "Bật"], ["off", "Tắt"]]);
    st.appendChild(g);
    st.appendChild(el("div", "kb-ui-h", "Bảng ôn thẻ"));
    g = el("div", "kb-ui-globals");
    radios("theme", "Màu bảng", [["garden", "Vàng vườn"], ["paper", "Trắng giấy"]]);
    radios("card", "Khung thẻ", [["normal", "Vừa"], ["tall", "To hết chỗ còn lại"]]);
    radios("be", "Bé trên khung thẻ", [["on", "Hiện"], ["off", "Ẩn"]]);       // 1.37
    st.appendChild(g);
  }
  function open() {
    if (!G) { return; }
    if (G.closeOthers) { G.closeOthers(); }
    isOpen = true;
    $("kb-ui").hidden = false;
    const note = $("kb-ui-note"); if (note) { note.textContent = "Lưu ngay trên máy này"; }
    mode = detect();
    render();
  }
  function close() {
    if (!isOpen) { return; }
    isOpen = false;
    $("kb-ui").hidden = true;
  }

  // ---- 1.30.1: hỏi lại trước khi trả xu ----
  // Người dùng: "thêm xác nhận mua đồ nữa, phòng trường hợp double click". Mọi nút trả xu (mua đồ, xây, mở vùng, nuôi thú,
  // giống, giao diện mùa, chế tác, vé giữ chuỗi, gói báo, gánh hàng…) gọi ask() thay vì gửi lệnh ngay. Hộp hiện giữa cửa sổ;
  // trong 0,45 giây đầu mọi lần bấm đều bỏ qua (bấm đúp không lọt qua). Esc / bấm ra ngoài = Thôi, Enter = đồng ý (trừ khi
  // đang chọn nút Thôi bằng Tab). Tắt ở ⚙ Giao diện → "Hỏi trước khi trả xu". Python vẫn là nơi trừ xu (lệnh như cũ).
  const ASK_GUARD = 450;
  let askBox = null, askThen = null, askAt = 0, askTimer = 0, askFrom = null;
  function askOff() { const d = G && G.data(); return glob("buyask") === "off" || !!(d && d.ask_off); }
  // force: phím Esc (cố ý) — còn lại mọi lần bấm trong 0,45 giây đầu đều bỏ qua: lần bấm thứ hai của cú bấm đúp rơi vào hộp
  // / nền mờ không được mua, cũng không làm hộp vừa mở biến mất
  function askClose(yes, force) {
    if (!askBox || askBox.hidden) { return; }
    if (!force && Date.now() - askAt < ASK_GUARD) { return; }
    askBox.hidden = true;
    clearTimeout(askTimer);
    const fn = askThen; askThen = null;
    // 1.31.1 (audit 14/11 F02): trả focus về nút đã mở hộp (trước: focus mất, Tab tiếp đi từ đầu trang)
    const from = askFrom; askFrom = null;
    if (from && from.isConnected && !from.disabled && typeof from.focus === "function") {
      try { from.focus({ preventScroll: true }); } catch (e) { /* bỏ qua */ }
    }
    if (yes && fn) { try { fn(); } catch (e) { /* lỗi của lệnh sau khi đồng ý: để trang báo như mọi lỗi khác */ setTimeout(() => { throw e; }); } }
  }
  function askBuild() {
    askBox = el("div", "kb-ask");
    askBox.id = "kb-ask"; askBox.hidden = true;
    askBox.setAttribute("role", "dialog"); askBox.setAttribute("aria-modal", "true");
    const card = el("div", "kb-ask-card");
    card.appendChild(el("div", "kb-ask-t"));
    card.appendChild(el("div", "kb-ask-d"));
    card.appendChild(el("div", "kb-ask-n"));
    const row = el("div", "kb-ask-btns");
    const no = el("button", "kb-btn kb-ask-no", "Huỷ"); no.type = "button";      // 1.30.3: "Huỷ" như mọi nút huỷ khác (trước "Thôi")
    const yes = el("button", "kb-btn kb-ask-yes", "Mua"); yes.type = "button";
    no.addEventListener("click", (e) => { e.stopPropagation(); askClose(false); });
    yes.addEventListener("click", (e) => { e.stopPropagation(); askClose(true); });
    row.appendChild(no); row.appendChild(yes);
    card.appendChild(row);
    card.addEventListener("click", (e) => e.stopPropagation());
    card.addEventListener("mousedown", (e) => e.stopPropagation());
    askBox.appendChild(card);
    askBox.addEventListener("mousedown", (e) => { e.stopPropagation(); e.preventDefault(); });
    askBox.addEventListener("click", (e) => { e.stopPropagation(); askClose(false); });
    window.addEventListener("keydown", (e) => {          // window + capture: chạy trước mọi phím tắt khác (Xưởng, Nhà, Esc…)
      if (!askBox || askBox.hidden) { return; }
      // 1.31.1 (F02): phím của bộ gõ đang chọn chữ (IME / Telex) là của bộ gõ — không đóng hộp, không mua (như 1.25.9)
      if (e.isComposing || e.keyCode === 229) { return; }
      if (e.key === "Escape") {        // Esc chỉ đóng hộp hỏi: báo Python là trang đã dùng Esc (không đóng cửa sổ vườn)
        e.preventDefault(); e.stopImmediatePropagation(); window.__kbEscUsed = true; askClose(false, true); return;
      }
      // 1.31.1 (audit 14/11 F02): Tab / Shift+Tab chỉ đi giữa hai nút của hộp (trước: Tab ra nút ở nền mờ rồi Enter ở đó
      // vẫn mua). Enter chỉ mua khi đang chọn nút Mua; ở nút Huỷ = Huỷ; focus lạc chỗ khác → về nút Mua, không mua.
      const no = askBox.querySelector(".kb-ask-no"), yes = askBox.querySelector(".kb-ask-yes"), at = document.activeElement;
      if (e.key === "Tab") {
        e.preventDefault(); e.stopImmediatePropagation();
        const nx = at === yes ? no : at === no ? yes : (e.shiftKey ? no : yes);
        try { nx.focus({ preventScroll: true }); } catch (err) { /* bỏ qua */ }
        return;
      }
      if (e.key === "Enter") {
        e.preventDefault(); e.stopImmediatePropagation();
        if (at === yes) { askClose(true); } else if (at === no) { askClose(false); }
        else { try { yes.focus({ preventScroll: true }); } catch (err) { /* bỏ qua */ } }
        return;
      }
      e.stopImmediatePropagation();      // phím tắt vườn (N, Q, T…) không chạy khi đang hỏi
    }, true);
    // focus không được rời hộp khi đang hỏi (vd. chuột / chương trình đặt focus ra nền mờ)
    document.addEventListener("focusin", (e) => {
      if (askBox && !askBox.hidden && !askBox.contains(e.target)) {
        const yes = askBox.querySelector(".kb-ask-yes");
        try { yes.focus({ preventScroll: true }); } catch (err) { /* bỏ qua */ }
      }
    }, true);
    (document.getElementById("kb-app") || document.body).appendChild(askBox);
  }
  // o: {title, price (xu; 0 / thiếu = không ghi giá), cost (chữ thay cho giá, vd "chuỗi 7 ngày"), yes (chữ nút), note, then,
  //     always}
  function ask(o) {
    if (!o || typeof o.then !== "function") { return; }
    // o.always (1.35.2): hỏi trước khi bỏ chữ của người dùng — không theo ⚙ "Hỏi trước khi trả xu"
    if (o.always ? !!(G && G.data() && G.data().ask_off) : askOff()) { o.then(); return; }
    if (!askBox) { askBuild(); }
    if (!askBox.hidden) { return; }                 // đang hỏi món khác: bỏ lần bấm này
    const d = G && G.data(), have = (d && d.wallet && d.wallet.coins) || 0, price = Math.max(0, Number(o.price) || 0);
    askBox.querySelector(".kb-ask-t").textContent = o.title || "Trả xu?";
    const desc = o.cost ? "Dùng " + o.cost + "." : price ? "Giá " + kbXu(price) + " xu · còn lại " +
      kbXu(Math.max(0, have - price)) + " xu." : "";
    askBox.querySelector(".kb-ask-d").textContent = desc;
    const n = askBox.querySelector(".kb-ask-n");
    n.textContent = o.note || ""; n.hidden = !o.note;
    const yes = askBox.querySelector(".kb-ask-yes");
    yes.textContent = (o.yes || "Mua") + (price && !o.cost ? " · " + kbXu(price) + " xu" : "");
    askThen = o.then; askAt = Date.now();
    const af = document.activeElement;
    askFrom = af && af !== document.body && !askBox.contains(af) ? af : null;
    askBox.hidden = false;
    yes.classList.add("is-wait");
    clearTimeout(askTimer);
    askTimer = setTimeout(() => { yes.classList.remove("is-wait"); }, ASK_GUARD);
    try { yes.focus({ preventScroll: true }); } catch (e) { /* bỏ qua */ }
  }

  return {
    ask: ask,
    asking: () => !!(askBox && !askBox.hidden),
    init: function (helpers) {
      G = helpers;
      const ex = $("kb-ui-exit");
      if (ex) { ex.addEventListener("click", close); }
      const op = $("kb-ui-open");
      if (op) { op.addEventListener("click", () => { const pop = $("kb-sound-pop"); if (pop) { pop.hidden = true; } open(); }); }
      const q = $("kb-rv-garden");
      if (q) { q.addEventListener("mousedown", (e) => e.preventDefault()); q.addEventListener("click", toggleQuick); }
      ["kb-g-garden", "kb-p-garden"].forEach((id) => {
        const qg = $(id);       // mousedown không lấy focus: đang gõ chép chính tả thì ô gõ vẫn giữ con trỏ
        if (qg) { qg.addEventListener("mousedown", (e) => e.preventDefault()); qg.addEventListener("click", togglePanel); }
      });
      const z = $("kb-rv-zoom");
      if (z) { z.addEventListener("mousedown", (e) => e.preventDefault()); z.addEventListener("click", () => toggleZoom()); }
      document.addEventListener("keydown", (e) => {
        if (isOpen && e.key === "Escape" && !e.defaultPrevented) { e.preventDefault(); close(); }     // 1.35.5 (audit #08)
      });
      setInterval(apply, 200);
      // 1.35.4 (người dùng 19/11: "chuyển cảnh từ tưới sang vườn (Esc) hay ngược lại thì nó bị giựt"): trước đây chế độ
      // (Màn chính / Khi ôn thẻ / Trò chơi & báo) chỉ đổi theo vòng 200 ms → bảng ôn hiện / ẩn trước, tới 0,2 giây sau bố cục
      // mới đổi lần nữa (Phóng to / Tập trung khi ôn: Esc → trang trống một nhịp rồi vườn mới hiện). Nay bảng nào hiện / ẩn là
      // đổi chế độ ngay trong cùng khung hình (MutationObserver chạy trước khi trình duyệt vẽ)
      // Cùng lúc: bảng vừa mở mà đầu bảng nằm trên mép cửa sổ → về đầu trang. Trình duyệt "neo cuộn" giữ ruộng đứng yên khi bảng
      // chèn vào phía trên, nên đang cuộn xuống ruộng (vườn nhiều cây) mà bấm R / Tưới ngay / Trò chơi… thì bảng mở ra nằm hẳn
      // ngoài màn hình phía trên (chỉ thấy vườn nhảy, không thấy thẻ)
      if (typeof MutationObserver !== "undefined") {
        const mo = new MutationObserver((list) => {
          apply();
          const shown = list.map((r) => r.target).filter((t) => !t.hidden && (list.some((r) => r.target === t && r.oldValue !== null)));
          if (shown.some((t) => t.getBoundingClientRect().top < 0)) { window.scrollTo(0, 0); }
        });
        ["kb-panel", "kb-game", "kb-home", "kb-paper", "kb-fields", "kb-ui", "kb-cal"].forEach((id) => {
          const e = $(id);
          if (e) { mo.observe(e, { attributes: true, attributeFilter: ["hidden"], attributeOldValue: true }); }
        });
      }
      apply();
    },
    get: get,
    glob: glob,
    mode: () => detect(),     // 1.25.8: chế độ lúc gọi (biến `mode` chỉ cập nhật mỗi 200 ms — vừa đóng bảng vẫn còn "panel")
    allow: (k) => get(k) !== "off",
    zoomOn: zoomOn,             // 1.34: Phóng to khi ôn
    toggleZoom: toggleZoom,
    open: open,
    close: close,
    isOpen: () => isOpen,
    setGlob: function (k, v) { if (GLOB_DEF[k] === undefined) { return; } const n = full(); n[k] = v; save(n); },     // 1.30.1
    saved: function (c) { if (c) { ui = c; const d = G && G.data(); if (d) { d.ui = c; } lastSig = ""; apply(); if (isOpen) { render(); } } },
    refresh: function () { ui = null; lastSig = ""; apply(); },
    _apply: apply
  };
})();
