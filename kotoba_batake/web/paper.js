// 新聞 · Báo & chép chính tả (bản 1.6).
// Python gửi dữ liệu bằng Garden.paperIndex / paperIssue / dictShow / paperResult / paperError.
// Mọi chữ của báo được đưa vào trang bằng textContent (báo do máy viết, coi là dữ liệu không tin cậy).
var GardenPaper = (function () {
  "use strict";
  let H = null;
  let isOpen = false;
  let tab = "issue";
  let index = null;        // danh sách số báo
  let issue = null;        // số báo đang xem
  let daily = null;        // lượt chép chính tả hôm nay
  let wantDate = null;     // số báo người dùng chọn ở kệ
  let busy = {};           // câu đang chờ Python chấm
  let selectedKey = null;
  let aiView = null;       // 1.12: tab Nguồn báo (Gemini / Claude Code)
  let aiFlash = null;      // thông báo của lần bấm gần nhất ({flash, ok})
  let keyOpen = false;     // đang hiện ô dán khoá dù đã có khoá (Đổi khoá)
  let forgetArmed = false;
  let deckOpen = {};       // 1.19.1: báo đang mở danh sách chọn deck ({ja: true})
  // 1.22.3: ô tìm deck + vị trí cuộn của danh sách (tick một deck thì bảng vẽ lại — trước đây nhảy về deck đầu tiên)
  const deckQuery = {}, deckScroll = {};
  // 1.33.1 (người dùng: "bên set up báo hơi nhiều nút"): khối thu gọn "Tuỳ chọn thêm" và dòng Gói báo — nhớ đang mở hay
  // đóng qua các lần bảng vẽ lại (trạng thái Gemini về là vẽ lại); planOpen null = theo mặc định (hết hạn thì mở)
  let moreOpen = false, planOpen = null;

  const $ = (id) => document.getElementById(id);
  const RE = /\{([^{}\[\]|]*)\|([^{}\[\]|]*)\|([^{}\[\]|]*)\}|\[([^{}\[\]|]*)\|([^{}\[\]|]*)\]/g;
  const LOAI = { tin_lang: "Tin làng", truyen: "Truyện dài kỳ", thong_bao: "お知らせ", cot: "Cột ngắn", tin_that: "Tin thật" };
  const LOAI_EN = { tin_lang: "Tin làng", truyen: "Truyện dài kỳ", thong_bao: "Thông báo", cot: "Cột ngắn", tin_that: "Tin thật" };
  // 1.25.1: báo tiếng Việt (Báo Làng Kotoba) — bài thứ ba là "Góc ôn bài" (thẻ đang ôn)
  const LOAI_VI = { tin_lang: "Tin làng", truyen: "Truyện dài kỳ", thong_bao: "Thông báo", cot: "Cột ngắn", tin_that: "Tin thật" };
  const VI_DAYS = ["Chủ Nhật", "Thứ Hai", "Thứ Ba", "Thứ Tư", "Thứ Năm", "Thứ Sáu", "Thứ Bảy"];
  const PAPER_NAME = { ja: "Báo tiếng Nhật", en: "Báo tiếng Anh", vi: "Báo tiếng Việt", zh: "Báo tiếng Trung", ko: "Báo tiếng Hàn",
    de: "Báo tiếng Đức", fr: "Báo tiếng Pháp" };
  // 1.33: tên báo tiếng Trung / tiếng Hàn; 1.35: tiếng Đức / tiếng Pháp (Claude đề xuất, người dùng chọn; sửa cùng
  // ai_zh / ai_ko.MASTHEAD, ai_eu.INFO)
  const MAST = { ja: "畑新聞", en: "The Garden Gazette", vi: "Báo Làng Kotoba", zh: "词田晨报", ko: "말밭 신문", de: "Der Wortgarten",
    fr: "Le Jardin des Mots" };
  const LEARN = ["ja", "en", "zh", "ko", "de", "fr"];      // báo học tiếng (tối đa 2); tiếng Việt đi một mình
  const HTML_LANG = { ja: "ja", en: "en", vi: "vi", zh: "zh", ko: "ko", de: "de", fr: "fr" };
  const DE_MONTHS = ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"];
  const DE_DAYS = ["Sonntag", "Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag"];
  const FR_MONTHS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
  const FR_DAYS = ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"];
  const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

  // 1.30.1: hỏi lại trước khi trả xu cho gói báo
  function subAsk(pn, buy) {
    if (typeof GardenUI !== "undefined" && GardenUI.ask) { GardenUI.ask({ title: "Mua gói báo " + pn.name + "?", price: pn.price, then: buy }); } else { buy(); }
  }
  function sfx(n) { if (typeof GardenFX !== "undefined" && GardenFX.sound) { GardenFX.sound(n); } }
  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) { e.className = cls; }
    if (text !== undefined && text !== null) { e.textContent = text; }
    return e;
  }
  function btn(cls, text, onClick, title) {
    const b = el("button", "kb-btn kb-btn-small " + (cls || ""), text);
    b.type = "button";
    if (title) { b.title = title; }
    if (onClick) { b.addEventListener("click", onClick); }
    return b;
  }
  // 1.33: pinyin nhiều âm tiết (chữ Latinh có dấu thanh, cách nhau dấu cách) — furigana tiếng Nhật không bao giờ khớp
  const PINYIN_RT = /^[a-zü\u00e0-\u01dc\u0300-\u036f]+(?: [a-zü\u00e0-\u01dc\u0300-\u036f]+)+$/i;
  const HAN_CH = /^[\u3400-\u9fff\uf900-\ufaff]$/;
  function ruby(s, r) {
    if (!r) { return document.createTextNode(s); }
    const rb = el("ruby");
    // 1.33: từ tiếng Trung có gạch chân {今天|jīn tiān|…} → mỗi chữ một âm tiết như phần còn lại của bài
    const chars = Array.from(s), syl = PINYIN_RT.test(r) ? r.split(" ") : null;
    if (syl && syl.length === chars.length && chars.every((c) => HAN_CH.test(c))) {
      chars.forEach((c, i) => { rb.appendChild(document.createTextNode(c)); rb.appendChild(el("rt", null, syl[i])); });
      return rb;
    }
    rb.appendChild(document.createTextNode(s));
    rb.appendChild(el("rt", null, r));
    return rb;
  }
  // Chuỗi có đánh dấu [漢字|かんじ] / {表記|よみ|từ gốc} → các nút DOM có furigana
  function md(text, words) {
    const f = document.createDocumentFragment();
    let last = 0, m;
    text = String(text || "");
    RE.lastIndex = 0;
    while ((m = RE.exec(text))) {
      if (m.index > last) { f.appendChild(document.createTextNode(text.slice(last, m.index))); }
      if (m[4] !== undefined) { f.appendChild(ruby(m[4], m[5])); }
      else {
        const node = ruby(m[1], m[2]);
        const info = words && words[m[3]];
        if (info) {
          const s = el("span", "kb-p-w" + (info.moi ? " is-new" : ""));
          s.setAttribute("data-k", m[3]);
          s.tabIndex = 0;
          s.setAttribute("role", "button");
          s.appendChild(node);
          f.appendChild(s);
        } else { f.appendChild(node); }
      }
      last = RE.lastIndex;
    }
    if (last < text.length) { f.appendChild(document.createTextNode(text.slice(last))); }
    return f;
  }
  function plain(text) { return String(text || "").replace(RE, (m0, a, b, c, d) => (d !== undefined ? d : a)); }
  function shortDate(d) { return d ? d.slice(8, 10) + "/" + d.slice(5, 7) : ""; }
  function enDate(d) {        // 1.19: Wednesday, 4 November 2026
    const t = new Date(d + "T00:00:00");
    if (isNaN(t.getTime())) { return d; }
    return DAYS[t.getDay()] + ", " + t.getDate() + " " + MONTHS[t.getMonth()] + " " + t.getFullYear();
  }
  function viDate(d) {        // 1.25.1: Chủ Nhật, 8/11/2026
    const t = new Date(d + "T00:00:00");
    if (isNaN(t.getTime())) { return d; }
    return VI_DAYS[t.getDay()] + ", " + t.getDate() + "/" + (t.getMonth() + 1) + "/" + t.getFullYear();
  }
  function jpDate(d) {
    const t = new Date(d + "T00:00:00");
    if (isNaN(t.getTime())) { return d; }
    return (t.getMonth() + 1) + "月" + t.getDate() + "日（" + "日月火水木金土"[t.getDay()] + "）";
  }
  function zhDate(d) {        // 1.33: 2026年11月16日 星期一
    const t = new Date(d + "T00:00:00");
    if (isNaN(t.getTime())) { return d; }
    return t.getFullYear() + "年" + (t.getMonth() + 1) + "月" + t.getDate() + "日 星期" + "日一二三四五六"[t.getDay()];
  }
  function koDate(d) {        // 1.33: 2026년 11월 16일 월요일
    const t = new Date(d + "T00:00:00");
    if (isNaN(t.getTime())) { return d; }
    return t.getFullYear() + "년 " + (t.getMonth() + 1) + "월 " + t.getDate() + "일 " + "일월화수목금토"[t.getDay()] + "요일";
  }
  function deDate(d) {        // 1.35: Montag, 16. November 2026
    const t = new Date(d + "T00:00:00");
    if (isNaN(t.getTime())) { return d; }
    return DE_DAYS[t.getDay()] + ", " + t.getDate() + ". " + DE_MONTHS[t.getMonth()] + " " + t.getFullYear();
  }
  function frDate(d) {        // 1.35: lundi 16 novembre 2026
    const t = new Date(d + "T00:00:00");
    if (isNaN(t.getTime())) { return d; }
    return FR_DAYS[t.getDay()] + " " + (t.getDate() === 1 ? "1er" : t.getDate()) + " " + FR_MONTHS[t.getMonth()] + " " + t.getFullYear();
  }
  function issueDate(lg, d) {
    return lg === "en" ? enDate(d) : lg === "vi" ? viDate(d) : lg === "zh" ? zhDate(d) : lg === "ko" ? koDate(d)
      : lg === "de" ? deDate(d) : lg === "fr" ? frDate(d) : jpDate(d);
  }
  function issueNo(lg, v) {
    const n = v.so || "?";
    if (lg === "en") { return "No. " + n + (v.rut_gon ? " · short edition" : ""); }
    if (lg === "vi") { return "Số " + n + (v.rut_gon ? " · số ngắn" : ""); }
    if (lg === "zh") { return "第" + n + "期" + (v.rut_gon ? " · 简版" : ""); }
    if (lg === "ko") { return "제" + n + "호" + (v.rut_gon ? " · 요약판" : ""); }
    if (lg === "de") { return "Nr. " + n + (v.rut_gon ? " · Kurzausgabe" : ""); }
    if (lg === "fr") { return "N° " + n + (v.rut_gon ? " · édition courte" : ""); }
    return "第" + n + "号" + (v.rut_gon ? "・短縮版" : "");
  }

  // Gõ romaji cũng được: dùng bộ chuyển của game Đuổi quạ (mọi cách hiểu của "nn"). Câu tiếng Anh: giữ nguyên.
  function variants(raw, latin) {
    const out = [raw];
    if (!latin && /[a-z]/i.test(raw) && typeof GardenGames !== "undefined" && GardenGames._typedKana) {
      try { GardenGames._typedKana(raw, true).forEach((v) => out.push(v)); } catch (e) { /* bỏ qua */ }
    }
    return out.slice(0, 20);
  }

  // 1.36.7: bộ gõ tiếng Nhật đổi kana → kanji: nhớ cặp [chữ cuối cùng, kana đã gõ] để Python biết cách đọc của chữ vừa chọn
  // (câu gốc viết ください mà gõ 下さい vẫn nhận). Ô đang ghép chữ thì chưa vẽ lại (holdDraw).
  const KANA_RE = /^[\u3041-\u3096\u30a1-\u30fa\u30fc]+$/;
  const HAN_RE = /[\u3400-\u9fff\uf900-\ufaff\u3005]/;
  let composing = null, heldDraw = null;
  function watchIme(inp) {
    const got = [];
    let kana = "";
    inp.addEventListener("compositionstart", () => { kana = ""; composing = inp; });
    inp.addEventListener("compositionupdate", (e) => { if (KANA_RE.test(e.data || "")) { kana = e.data; } });
    inp.addEventListener("compositionend", (e) => {
      const d = e.data || "";
      if (kana && HAN_RE.test(d) && d.length <= 120) { got.push([d, kana]); if (got.length > 60) { got.shift(); } }
      kana = "";
      release(inp);
    });
    inp.addEventListener("blur", () => release(inp));
    return function (text) { return got.filter((p) => text.indexOf(p[0]) >= 0).slice(-30); };
  }
  function release(inp) {
    if (composing !== inp) { return; }
    composing = null;
    const f = heldDraw;
    heldDraw = null;
    if (f) { setTimeout(f, 0); }      // sau khi bộ gõ đã ghi chữ vào ô
  }
  function holdDraw(f) {
    if (composing && document.contains(composing)) { heldDraw = f; return true; }
    composing = null;
    return false;
  }

  let infoDefault = false;  // 1.23: ô thông tin đang là gợi ý mặc định (chưa bấm từ nào) → vẽ lại số báo thì cập nhật gợi ý
  function setInfo(nodeOrText, kind) {
    infoDefault = false;
    const box = $("kb-p-info");
    box.className = "kb-p-info" + (kind ? " is-" + kind : "");
    box.textContent = "";
    if (typeof nodeOrText === "string") { box.textContent = nodeOrText; } else { box.appendChild(nodeOrText); }
  }
  // 1.17: ngôn ngữ chiếm đa số trong deck đang xem (theo số cây của từng loại note)
  function deckLang() {
    const n = {};
    ((H && H.data() && H.data().note_types) || []).forEach((t) => { n[t.lang || "ja"] = (n[t.lang || "ja"] || 0) + (t.count || 0); });
    let best = "ja", k = -1;
    Object.keys(n).forEach((l) => { if (n[l] > k) { k = n[l]; best = l; } });
    return best;
  }
  const LANG_NAME = { ja: "tiếng Nhật", en: "tiếng Anh", vi: "tiếng Việt", zh: "tiếng Trung", ko: "tiếng Hàn", de: "tiếng Đức",
    fr: "tiếng Pháp", other: "ngôn ngữ khác" };
  function lvName(x) { return String(x || "").replace(/^(HSK|TOPIK)(\d)$/, "$1 $2"); }     // 1.33: HSK2 → HSK 2
  // 1.33.2: Gemini đang viết báo → khoá các lựa chọn làm đổi số đang viết (Python cũng từ chối); xong là mở lại
  const BUSY = "Gemini đang viết báo — xong mới đổi được.", BUSY_VOICE = "Gemini đang làm giọng đọc — xong mới đổi được.";
  function busyMsg() { return aiView && aiView.gemini && aiView.gemini.job === "giong" ? BUSY_VOICE : BUSY; }      // 1.36.7
  function isBusy(v) { return !!(v && v.gemini && v.gemini.busy); }
  function lock(e, busy) { if (e && busy) { e.disabled = true; e.title = busyMsg(); } return e; }
  // 1.19.1: ngôn ngữ của báo đang đọc (nút chuyển ở Kệ báo; mở bảng thì Python chọn báo có số chưa đọc)
  function paperLang() {
    if (index && index.lang) { return index.lang; }
    const s = H && H.data() && H.data().paper;
    return (s && s.lang) || "ja";
  }
  // 1.23: gợi ý theo đúng số đang xem — nút ▶ chỉ có ở đoạn có giọng đọc (file VOICEVOX / Gemini "Cả bài", hoặc giọng
  // tiếng Nhật của máy); trước đây luôn ghi "▶ để nghe" nên số không có giọng đọc trông như mất nút
  function issueTip() {
    const v = issue;
    // 1.30.3: nối vào câu đầu bằng " · " như các phần khác của dòng gợi ý
    if (!v || !v.bai) { return " · ▶ để nghe"; }
    let t = v.bai.some((b) => (b.audio || []).some(Boolean)) ? " · ▶ để nghe"
      : v.src === "claude" ? " · số này chưa có giọng đọc từng đoạn (cần VOICEVOX)"
        : " · số này chưa có giọng đọc từng đoạn";
    if (v.has_dich) { t += " · Dịch: xem bản dịch"; }
    return t;
  }
  function defaultInfo() {
    const pl = paperLang();
    if (tab === "issue" && pl === "vi") {
      setInfo("Truyện dài kỳ và tin làng hôm nay. Trả lời câu hỏi cuối số để nhận xu.");
    } else if (tab === "issue" && pl === "en") {
      setInfo("Bấm từ gạch chân để tra nghĩa · gạch chấm: từ mới" + issueTip());
    } else if (tab === "issue" && pl === "zh") {          // 1.33
      setInfo("Bấm từ gạch chân để tra nghĩa · gạch chấm: từ mới" + issueTip());
    } else if (tab === "issue" && pl === "ko") {
      setInfo("Bấm từ gạch chân để tra nghĩa · gạch chấm: từ mới" + issueTip());
    } else if (tab === "issue") { setInfo("Bấm từ gạch chân để tra nghĩa · gạch chấm: từ mới" + issueTip()); }
    else if (tab === "dict") {
      const dl = dictLang();
      setInfo(dl === "ja" ? "Nghe rồi gõ lại câu (kanji, kana hay romaji đều được) · Enter để kiểm tra."
        : dl === "zh" ? "Nghe rồi gõ lại bằng chữ Hán · Enter để kiểm tra."
          : dl === "ko" ? "Nghe rồi gõ lại bằng chữ Hàn · Enter để kiểm tra."
            : dl === "de" ? "Nghe rồi gõ lại câu (ä gõ ae, ß gõ ss cũng được) · Enter để kiểm tra."
              : dl === "fr" ? "Nghe rồi gõ lại câu (gõ không dấu cũng được) · Enter để kiểm tra."
            : "Nghe rồi gõ lại câu · Enter để kiểm tra.");
    }
    else if (tab === "src") { setInfo("Chọn báo muốn nhận và ai viết báo."); }
    else { setInfo("Chọn một số báo để đọc."); }
    infoDefault = true;
  }

  // 1.19.1: ngôn ngữ của lượt chép hôm nay = ngôn ngữ của đa số câu (deck tiếng Hàn vẫn có câu báo tiếng Nhật)
  function dictLang() {
    const items = (daily && daily.items) || [];
    if (!items.length) { return deckLang(); }
    const n = {};
    items.forEach((c) => { const l = c.lang || "ja"; n[l] = (n[l] || 0) + 1; });
    let best = "ja", k = -1;
    Object.keys(n).forEach((l) => { if (n[l] > k) { k = n[l]; best = l; } });      // 1.33: zh / ko
    return best === "other" ? "en" : best;
  }
  // 1.35: từ của deck tiếng Đức / Pháp ghi kèm số nhiều / giống ("das Blatt, ¨-er", "l'œil (m)") — ô tra từ dùng dạng gọn
  // (ai_eu.deck_word) → so cả dạng gọn để tìm cây
  function euKey(s) {
    return String(s || "").normalize("NFC").replace(/\[[^\]]*\]|\/[^/\s][^/]*\//g, " ").split(/[;/|]|,(?!\s*[¨̈]?\s*-)/)[0]
      .replace(/,\s*[¨̈]?\s*-[^\s,]*/g, " ").replace(/\([^)]*\)/g, " ").replace(/’/g, "'").replace(/\s+/g, " ").trim().toLowerCase();
  }
  function plantOf(word) {
    const d = H && H.data();
    const plants = (d && d.plants) || [];
    for (let i = 0; i < plants.length; i++) { if (plants[i].word === word) { return plants[i]; } }
    const lg = issue && issue.lang;
    if (lg === "de" || lg === "fr") {
      const k = euKey(word);
      for (let i = 0; i < plants.length; i++) { if (plants[i].lang === lg && k && euKey(plants[i].word) === k) { return plants[i]; } }
    }
    return null;
  }
  function showWord(k) {
    const w = issue && issue.tu[k];
    if (!w) { return; }
    selectedKey = k;
    Array.prototype.forEach.call(document.querySelectorAll(".kb-p-w.is-sel"), (x) => x.classList.remove("is-sel"));
    Array.prototype.forEach.call(document.querySelectorAll(".kb-p-w"), (x) => {
      if (x.getAttribute("data-k") === k) { x.classList.add("is-sel"); }
    });
    const f = document.createDocumentFragment();
    f.appendChild(el("span", "kb-p-iw", w.w));
    if (w.r) { f.appendChild(el("span", "kb-p-ir", w.r)); }
    if (w.m) { f.appendChild(el("span", "kb-p-im", w.m)); }
    const notes = [];
    const vi = issue && issue.lang === "vi";
    if (w.moi) { notes.push("Từ mới trong số này"); }
    else if (w.bai && vi) { notes.push("Thẻ trong " + (w.bai === "deck" ? "deck" : w.bai)); }
    else if (w.bai) { notes.push("Đã học ở " + w.bai); }
    else if (w.thieu) { notes.push("Chưa có nghĩa trong deck"); }      // 1.23: vẫn hiện cách đọc, không để trống
    const p = plantOf(w.w);
    const d = H && H.data();
    if (p && d && d.stage_names) {
      notes.push("Cây trong vườn: " + d.stage_names[p.stage] + (p.wilted ? ", đang héo" : p.thirsty ? ", đang khát" : ""));
    }
    if (notes.length) { f.appendChild(el("span", "kb-p-inote", notes.join(" · "))); }
    setInfo(f);
    sfx("flip");
  }

  // ---------------------------------------------------------------------
  // Khung bảng
  // ---------------------------------------------------------------------
  function stage() { return $("kb-p-stage"); }
  function setTab(t, lang) {
    tab = t;
    Array.prototype.forEach.call(document.querySelectorAll(".kb-p-tab"), (b) => {
      b.classList.toggle("is-on", b.getAttribute("data-ptab") === t);
    });
    defaultInfo();
    // 1.17: chép chính tả của deck tiếng Anh / khác không có furigana → ẩn nút Ẩn furigana (1.19: cả báo tiếng Anh)
    furiButton();
    dichButton();
    stage().textContent = "";
    stage().scrollTop = 0;
    if (t === "issue") {
      if (issue && (!wantDate || isRef(wantDate, issue))) { drawIssue(); }
      else { stage().appendChild(el("div", "kb-p-empty", "Đang mở báo…")); H.send(lang ? "paper:lang:" + lang : "paper:index"); }
    } else if (t === "dict") {
      stage().appendChild(el("div", "kb-p-empty", "Đang chuẩn bị lượt chép chính tả…"));
      H.send("dict:open");
    } else if (t === "src") {
      forgetArmed = false;
      drawSource();
      H.send("ai:status");
    } else {
      stage().appendChild(el("div", "kb-p-empty", "Đang mở kệ báo…"));
      H.send("paper:index");
    }
  }

  // 1.35.6: thêm nút Ẩn vườn → hàng trên cùng của tab Báo cần ~1.044 px (đo bằng font của máy test; font giao diện là font
  // của máy người dùng nên đo thật, không đặt ngưỡng cố định). Bỏ tiêu đề mà hàng thấp đi (bớt được một hàng) thì bỏ — các
  // tab ngay cạnh đã ghi "Báo", "Chép chính tả"; không thấp đi (vừa một hàng, hoặc cửa sổ rất hẹp) thì giữ như 1.35.5.
  // Không tách chữ tiêu đề (glang.js dịch nguyên cụm "新聞 · Báo & chép chính tả")
  function fitTop() {
    const p = $("kb-paper");
    if (!p || p.hidden) { return; }
    const top = p.querySelector(".kb-game-top");
    if (!top) { return; }
    p.classList.remove("kb-p-tight");
    const full = top.getBoundingClientRect().height;
    p.classList.add("kb-p-tight");
    if (top.getBoundingClientRect().height > full - 4) { p.classList.remove("kb-p-tight"); }
  }

  function furiButton() {
    const fb = $("kb-p-furi");       // chỉ có nghĩa ở bài báo và câu chép tiếng Nhật
    if (!fb) { return; }
    try { furiSet(fb); } finally { fitTop(); }
  }
  function furiSet(fb) {
    const issueLang = issue && tab === "issue" ? issue.lang || "ja" : paperLang();
    const lg = tab === "issue" ? issueLang : dictLang();
    fb.hidden = !((tab === "issue" || tab === "dict") && (lg === "ja" || lg === "zh"));
    const word = lg === "zh" ? "pinyin" : "furigana";           // 1.33: báo tiếng Trung có pinyin trên chữ
    fb.textContent = ($("kb-paper").classList.contains("kb-p-nofuri") ? "Hiện " : "Ẩn ") + word;
  }

  function open(which) {
    if (!H) { return; }
    if (H.closeOthers) { H.closeOthers(); }
    isOpen = true;
    $("kb-paper").hidden = false;
    issue = null;
    index = null;            // 1.19.1: mở bảng → Python chọn lại báo có số chưa đọc
    wantDate = null;
    H.send("paper:open");
    setTab(which || defaultTab());
  }
  function defaultTab() {
    const s = H.data() && H.data().paper;
    return s && s.enabled ? "issue" : "dict";
  }
  function close() {
    if (!isOpen) { return; }
    isOpen = false;
    const act = document.activeElement;
    if (act && $("kb-paper").contains(act) && act.blur) { act.blur(); }   // để phím tắt ở màn chính chạy lại ngay
    $("kb-paper").hidden = true;
    H.send("paper:stop");
  }

  // ---------------------------------------------------------------------
  // Kệ báo
  // ---------------------------------------------------------------------
  function onIndex(v) {
    index = v;
    if (!isOpen) { return; }
    defaultInfo();
    if (tab === "issue") {
      if (!v.enabled) { drawSetup(); return; }
      const first = v.issues.filter((x) => !x.read)[0] || v.issues[0] || {};
      const pick = wantDate || first.ref || first.date;
      if (!pick) { drawNoIssue(); return; }
      wantDate = pick;
      H.send("paper:issue:" + pick);
    } else if (tab === "shelf") {
      drawShelf();
    }
  }

  // chưa có nguồn báo: hiện luôn bảng chọn nguồn (Gemini / Claude Code) ngay trong tab Báo
  function drawSetup() {
    setTab("src");
  }
  // 1.19.1: nút chuyển báo tiếng Nhật / tiếng Anh (khi tick cả hai ở "Báo muốn nhận")
  function pickLang(x) {
    index = null; issue = null; wantDate = null;
    if (tab === "issue") { setTab("issue", x); } else { H.send("paper:lang:" + x); }
  }
  function langBar() {
    const langs = (index && index.langs) || [];
    if (langs.length < 2) { return null; }
    const opts = langs.map((x) => [x.lang, "Báo " + x.name + (x.unread ? " · " + x.unread + " mới" : ""), x.issues + " số"]);
    const bar = el("div", "kb-p-langs");
    bar.appendChild(chips(opts, paperLang(), pickLang));
    return bar;
  }
  function source() { const s = H && H.data() && H.data().paper; return (index && index.source) || (s && s.source) || ""; }
  function drawNoIssue() {
    const st = stage();
    st.textContent = "";
    const bar = langBar();             // 1.19.1: hàng chuyển báo ở trên cùng, cùng chỗ với Kệ báo
    if (bar) { st.appendChild(bar); }
    const box = el("div", "kb-p-empty");
    const s = H.data() && H.data().paper;
    const pl = paperLang(), ln = pl === "ja" ? "" : LANG_NAME[pl] + " ";
    const acts = el("div", "kb-p-acts");
    const sub = index && index.sub;
    if (source() === "gemini" && sub && !sub.active && sub.trial_used) {     // 1.25.1: gói báo đã hết hạn
      box.appendChild(el("div", "kb-p-empty-h", "Gói báo đã hết hạn"));
      box.appendChild(el("p", null, "Số cũ vẫn đọc được ở Kệ báo."));
      (sub.plans || []).forEach((pn) => {
        const b = btn("kb-p-go" + (pn.id === "tuan" ? " kb-ai-main" : ""), "Gia hạn " + pn.name + " · " + kbXu(pn.price) + " xu",
          () => subAsk(pn, () => { aiFlash = null; H.send("ai:sub:" + JSON.stringify({ buy: pn.id })); setTab("src"); }),
          (sub.coins || 0) < pn.price ? "Thiếu " + kbXu(pn.price - (sub.coins || 0)) + " xu" : "");
        b.disabled = (sub.coins || 0) < pn.price;
        acts.appendChild(b);
      });
    } else if (source() === "gemini") {
      const busyNow = (s && s.ai_busy) || (index && index.ai_busy) || (aiView && aiView.gemini.running && aiView.gemini.run_lang === paperLang());
      box.appendChild(el("div", "kb-p-empty-h", busyNow ? "Gemini đang viết số đầu tiên" + (ln ? " (" + ln.trim() + ")" : "") + "…"
        : "Chưa có số báo " + ln + "nào"));
      if (busyNow) { box.appendChild(el("p", null, "Thường vài phút. Xong sẽ về hòm thư.")); }
      else { acts.appendChild(btn("kb-p-go kb-ai-main", "Viết số hôm nay", () => { H.send("ai:write:" + JSON.stringify({ lang: paperLang() })); setTab("src"); })); }
    } else {
      box.appendChild(el("div", "kb-p-empty-h", "Chưa có số báo nào"));
      box.appendChild(el("p", null, "Thư mục kotoba_daily chưa có số nào."));
    }
    acts.appendChild(btn("kb-p-go", "Nguồn báo", () => setTab("src")));
    if (pl !== "vi") { acts.appendChild(btn("kb-p-go", "Chép chính tả", () => setTab("dict"))); }
    box.appendChild(acts);
    st.appendChild(box);
    if (tab === "issue") { setInfo("Mỗi sáng có một số báo mới."); }
  }

  // ---------------------------------------------------------------------
  // 1.12: Nguồn báo — Gemini (khoá của người dùng) hoặc Claude Code (kotoba_daily; 1.22.8: chỉ khi đã đặt bao_dir)
  // ---------------------------------------------------------------------
  function aiSet(obj) { aiFlash = null; H.send("ai:set:" + JSON.stringify(obj)); }
  function chips(options, current, onPick, disabled) {
    const box = el("div", "kb-ai-chips");
    options.forEach((o) => {
      const b = btn("kb-ai-chip" + (o[0] === current ? " is-on" : ""), o[1], () => { if (o[0] !== current) { onPick(o[0]); } }, o[2]);
      b.setAttribute("aria-pressed", o[0] === current ? "true" : "false");
      if (disabled) { b.disabled = true; }
      box.appendChild(b);
    });
    return box;
  }
  // 1.33.1: chọn một trong nhiều bằng ô thả xuống (trước: hàng nút — 2 báo là ~50 chỗ bấm). options: [giá trị, chữ,
  // giải thích (title), không chọn được?]
  function pick(options, current, onPick, label) {
    const s = el("select", "kb-ai-sel");
    s.setAttribute("aria-label", label || "");
    options.forEach((o) => {
      const op = el("option", null, o[1]);
      op.value = o[0];
      if (o[2]) { op.title = o[2]; }
      if (o[3]) { op.disabled = true; }
      if (o[0] === current) { op.selected = true; }
      s.appendChild(op);
    });
    const cur = options.filter((o) => o[0] === current)[0];
    if (cur && cur[2]) { s.title = cur[2]; }
    s.addEventListener("change", () => { if (s.value !== current) { onPick(s.value); } });
    return s;
  }
  // 1.25.1: nút chọn nhiều (Chủ đề truyện) — luôn còn ít nhất một nút bật
  function multiChips(options, on, onChange) {
    const box = el("div", "kb-ai-chips kb-ai-multi");
    options.forEach((o) => {
      const yes = on.indexOf(o[0]) >= 0;
      const b = btn("kb-ai-chip" + (yes ? " is-on" : ""), o[1], () => {
        const next = yes ? on.filter((x) => x !== o[0]) : on.concat([o[0]]);
        if (next.length) { onChange(options.map((x) => x[0]).filter((x) => next.indexOf(x) >= 0)); }
      }, yes && on.length === 1 ? "Chọn ít nhất một chủ đề" : o[2]);
      b.setAttribute("aria-pressed", yes ? "true" : "false");
      box.appendChild(b);
    });
    return box;
  }
  function aiRow(parent, label, value, extra, cls) {
    const r = el("div", "kb-ai-row" + (cls ? " " + cls : ""));
    r.appendChild(el("span", "kb-ai-k", label));
    const v = el("span", "kb-ai-v");
    if (typeof value === "string") { GardenIcons.fill(v, value); } else if (value) { v.appendChild(value); }
    r.appendChild(v);
    (extra || []).forEach((x) => { if (x) { r.appendChild(x); } });
    parent.appendChild(r);
    return v;
  }
  function keyForm(g) {
    const box = el("div", "kb-ai-steps");
    const s1 = el("div", "kb-ai-step");
    s1.appendChild(el("b", "kb-ai-n", "1"));
    const t1 = el("div", "kb-ai-st");
    t1.appendChild(el("div", null, "Lấy khoá miễn phí: đăng nhập Google → “Create API key” → “Copy”."));
    const l1 = el("div", "kb-ai-line");
    l1.appendChild(btn("kb-ai-main", "Mở trang lấy khoá ↗", () => H.send("ai:keypage"), "Mở " + ((aiView && aiView.key_page) || "") + " bằng trình duyệt"));
    l1.appendChild(el("span", "kb-ai-url", "aistudio.google.com/apikey"));
    t1.appendChild(l1);
    s1.appendChild(t1);
    box.appendChild(s1);
    const s2 = el("div", "kb-ai-step");
    s2.appendChild(el("b", "kb-ai-n", "2"));
    const t2 = el("div", "kb-ai-st");
    t2.appendChild(el("div", null, "Dán khoá vào đây rồi bấm Thử khoá:"));
    const l2 = el("div", "kb-ai-line");
    const inp = el("input", "kb-p-in kb-ai-key");
    inp.type = "password";
    inp.autocomplete = "off";
    inp.spellcheck = false;
    inp.placeholder = "AQ.… hoặc AIza…";
    inp.setAttribute("aria-label", "Khoá Gemini API");
    const go = btn("kb-ai-main", g.testing ? "Đang thử…" : "Thử khoá", null);
    go.disabled = !!g.testing;
    function test() {
      const v = inp.value.trim();
      if (!v) { inp.focus(); return; }
      aiFlash = null;
      go.disabled = true;
      go.textContent = "Đang thử…";
      H.send("ai:key:" + JSON.stringify({ key: v }));
      inp.value = "";
    }
    go.addEventListener("click", test);
    inp.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && !e.isComposing) { e.preventDefault(); test(); }
      if (e.key !== "Escape") { e.stopPropagation(); }
    });
    l2.appendChild(inp);
    l2.appendChild(go);
    const eye = btn("", "", () => { inp.type = inp.type === "password" ? "text" : "password"; }, "Hiện / ẩn khoá");
    eye.appendChild(GardenIcons.el("eye"));
    eye.setAttribute("aria-label", "Hiện / ẩn khoá");
    l2.appendChild(eye);
    if (g.key) { l2.appendChild(btn("", "Huỷ", () => { keyOpen = false; drawSource(); })); }
    t2.appendChild(l2);
    s2.appendChild(t2);
    box.appendChild(s2);
    const s3 = el("div", "kb-ai-step");
    s3.appendChild(el("b", "kb-ai-n", "3"));
    s3.appendChild(el("div", "kb-ai-st", "Khoá đúng thì số đầu tiên về sau vài phút."));
    box.appendChild(s3);
    setTimeout(() => { try { if (document.activeElement === document.body) { inp.focus(); } } catch (e) { /* bỏ qua */ } }, 30);
    return box;
  }
  // 1.19.1: "Báo muốn nhận: ☑ Tiếng Nhật ☐ Tiếng Anh" — Gemini viết mỗi sáng một số cho mỗi báo đã tick
  function wantRow(v) {
    const busy = isBusy(v);
    const r = el("div", "kb-ai-row kb-ai-want");
    r.appendChild(el("span", "kb-ai-k", "Báo muốn nhận"));
    const val = el("span", "kb-ai-v");
    const on = v.langs_on || [];
    // 1.25.1: thêm báo tiếng Việt; chưa có deck của tiếng đó vẫn tick được (Gemini viết theo trình độ).
    // 1.25.2 "Một làng, một truyện": Nhật và / hoặc Anh, HOẶC chỉ tiếng Việt (báo Nhật / Anh đã có bản dịch tiếng Việt)
    // 1.33 (người dùng chốt 17/11): tối đa 2 báo trong Nhật / Anh / Trung / Hàn; đủ 2 thì các ô còn lại mờ đi
    const learnOn = on.filter((l) => LEARN.indexOf(l) >= 0);
    [["ja", "Tiếng Nhật"], ["en", "Tiếng Anh"], ["zh", "Tiếng Trung"], ["ko", "Tiếng Hàn"], ["de", "Tiếng Đức"], ["fr", "Tiếng Pháp"],
      ["vi", "Chỉ tiếng Việt"]].forEach((x) => {
      const lab = el("label", "kb-ai-tick" + (x[0] === "vi" ? " kb-ai-tick-vi" : ""));
      const cb = el("input");
      cb.type = "checkbox";
      cb.checked = on.indexOf(x[0]) >= 0;
      const none = !((v.decks || {})[x[0]] || []).length;
      const full = x[0] !== "vi" && !cb.checked && learnOn.length >= 2;
      if (busy) { cb.disabled = true; lab.classList.add("is-off"); lab.title = busyMsg(); }
      else if (full) { cb.disabled = true; lab.classList.add("is-off"); lab.title = "Tối đa 2 báo: bỏ tick một báo trước"; }
      else if (x[0] === "vi") { lab.title = "Cho người không học ngoại ngữ: truyện + tin làng bằng tiếng Việt (thay cho các báo kia)"; }
      else if (none) { lab.title = "Chưa có deck " + LANG_NAME[x[0]] + ": báo viết theo trình độ"; }
      cb.addEventListener("change", () => {
        let next;
        if (x[0] === "vi") { next = cb.checked ? ["vi"] : []; }
        else {
          next = learnOn.filter((l) => l !== x[0]);
          if (cb.checked) { next.push(x[0]); }
          if (next.length > 2) { cb.checked = false; return; }
        }
        aiSet({ langs: next });
      });
      lab.appendChild(cb);
      lab.appendChild(document.createTextNode(" " + x[1]));
      val.appendChild(lab);
    });
    if (busy) { val.appendChild(el("span", "kb-ai-hint kb-ai-busyhint", busyMsg())); }
    else if (!on.length) { val.appendChild(el("span", "kb-ai-hint", "chưa chọn báo nào")); }
    else if (on.length > 1) { val.appendChild(el("span", "kb-ai-hint", "hai báo cùng kể một chuyện")); }
    else { val.appendChild(el("span", "kb-ai-hint", "tối đa 2 báo")); }
    r.appendChild(val);
    // 1.33: "Bạn cũng học tiếng X — thêm báo tiếng X?" (Python chọn ngôn ngữ ôn nhiều nhất 30 ngày qua)
    if (v.suggest && LANG_NAME[v.suggest] && !busy) {
      const tip = el("div", "kb-ai-suggest");
      tip.appendChild(el("span", null, "Bạn cũng học " + LANG_NAME[v.suggest] + " — thêm báo " + LANG_NAME[v.suggest] + "?"));
      tip.appendChild(btn("kb-btn-small", "Thêm báo " + LANG_NAME[v.suggest], () => aiSet({ langs: learnOn.concat([v.suggest]) })));
      tip.appendChild(btn("kb-btn-small", "Không", () => aiSet({ suggest_off: v.suggest })));
      r.appendChild(tip);
    }
    return r;
  }
  // nút "Đọc ngay" ở tab Nguồn báo: chuyển sang báo của ngôn ngữ đó
  function readNow(lang, date) { wantDate = date; issue = null; index = null; setTab("issue", lang); }
  // Lấy từ: Mọi deck (ngẫu nhiên) / Chọn deck (tối đa 5). 1.23: bỏ "Giáo trình" (báo Gemini chỉ lấy từ deck)
  function sourcePicker(v, lang) {
    const picked = (v.picked || {})[lang] || [];
    const mode = (v.modes || {})[lang] || "deck";
    const none = !((v.decks || {})[lang] || []).length;
    const vi = lang === "vi";
    const opts = [];
    // chưa có deck nào của tiếng này: hai mục đầu không có gì để lấy (1.33.1: ô thả xuống — mục mờ, không chọn được)
    const noDeck = none ? "Chưa có deck " + (vi ? "nào" : LANG_NAME[lang]) : "";
    opts.push(["all", "Mọi deck", noDeck || (vi ? "Mỗi số lấy ngẫu nhiên 60 thẻ trong các deck không phải tiếng Nhật / tiếng Anh"
      : "Mỗi số lấy ngẫu nhiên 100 từ trong mọi deck " + LANG_NAME[lang]), none]);
    opts.push(["pick", picked.length ? "Deck đã chọn (" + picked.length + ")" : "Chọn deck…", noDeck || "Tối đa " + (v.max_decks || 5) + " deck", none]);
    // 1.25.1: không cần deck — Gemini viết theo trình độ (báo tiếng Việt: kiến thức chung)
    opts.push(["level", "Không dùng deck", vi ? "Tin làng, truyện và kiến thức chung" : "Gemini viết theo trình độ, tự chọn từ đáng học"]);
    // 1.35.4 (người dùng 19/11: chọn "Chọn deck" thì hiện danh sách deck, "chuyển qua Không chọn deck thì cái dropdown đó vẫn
    // giữ"): đang mở danh sách deck thì ô luôn ghi "Chọn deck…" — trước đây đang "Không dùng deck" mà bấm "Chọn deck…" thì
    // danh sách mở nhưng ô vẫn ghi "Không dùng deck", chọn lại mục đó không có sự kiện change → danh sách không đóng được
    const cur = deckOpen[lang] ? "pick" : mode === "level" ? "level" : picked.length ? "pick" : "all";
    return pick(opts, cur, (x) => {
      aiFlash = null;
      if (x === "pick") { deckOpen[lang] = true; drawSource(); return; }
      deckOpen[lang] = false; deckQuery[lang] = ""; deckScroll[lang] = 0; delete deckAuto[lang];
      // vẽ lại ngay theo lựa chọn mới (không đợi Python trả lời — danh sách deck đóng liền tay); Python trả lời thì vẽ lại đúng
      if (v.picked) { v.picked[lang] = []; }
      if (v.modes) { v.modes[lang] = x === "level" ? "level" : "deck"; }
      H.send("ai:decks:" + JSON.stringify(x === "level" ? { lang: lang, decks: [], mode: "level" } : { lang: lang, decks: [] }));
      drawSource();
    }, "Lấy từ cho " + (PAPER_NAME[lang] || "báo"));
  }
  function deckHas(name, q) {
    if (typeof Garden !== "undefined" && Garden.deckMatch) { return Garden.deckMatch(name, q); }
    return String(name).toLowerCase().indexOf(String(q || "").trim().toLowerCase()) >= 0;
  }
  // 1.35.4 (người dùng 19/11: danh sách deck của báo "chưa có gộp deck giống bên anki, giống phần chọn deck ở góc trên bên
  // trái"): cây deck — deck con thụt vào dưới deck cha, ▸ / ▾ thu gọn (nhớ chung với ô deck ở thanh trên, lúc đầu theo Anki;
  // nhánh có deck đã chọn tự mở), gõ chữ là lọc (danh sách phẳng có đường dẫn). Tick deck cha = lấy cả deck con (như words_core
  // .pick): deck con hiện "đã gồm", tick deck cha thì bỏ các deck con đã tick riêng (đỡ tốn chỗ trong 5 deck).
  const deckAuto = {};        // nhánh tự mở vì có deck đã chọn bên trong (không lưu) — {lang: {id: true}}
  function treeOf(decks) {
    if (typeof Garden !== "undefined" && Garden.deckTreeOf) { return Garden.deckTreeOf(decks); }
    return decks.map((d) => ({ id: d.id, name: d.name, full: d.name, depth: 0, kids: false, col: false, parent: null, src: d }));
  }
  function foldOpen(r, lang) {
    if (!r.kids) { return false; }
    if ((deckAuto[lang] || {})[r.id]) { return true; }
    return typeof Garden !== "undefined" && Garden.deckFoldOpen ? Garden.deckFoldOpen(r.id, r.col) : !r.col;
  }
  function deckList(v, lang) {
    const picked = (v.picked || {})[lang] || [], max = v.max_decks || 5;
    const box = el("div", "kb-ai-decks");
    const decks = (v.decks || {})[lang] || [];
    if (!decks.length) { box.appendChild(el("div", "kb-ai-hint", "Chưa có deck " + LANG_NAME[lang] + ".")); }
    const rows = treeOf(decks), byId = {};
    rows.forEach((r) => { byId[r.id] = r; });
    const isPicked = (r) => picked.indexOf(r.id) >= 0;
    const coveredBy = (r) => { for (let p = r.parent; p; p = p.parent) { if (isPicked(p)) { return p; } } return null; };
    if (!deckAuto[lang]) {           // lần mở đầu: mở sẵn nhánh chứa deck đã chọn
      deckAuto[lang] = {};
      rows.forEach((r) => { if (isPicked(r)) { for (let p = r.parent; p; p = p.parent) { deckAuto[lang][p.id] = true; } } });
    }
    const find = el("div", "kb-ai-line kb-ai-dfind");
    const q = el("input", "kb-p-in kb-ai-dq");
    q.type = "text"; q.placeholder = "Tìm deck…"; q.spellcheck = false; q.autocomplete = "off";
    q.setAttribute("aria-label", "Tìm deck " + LANG_NAME[lang]);
    q.setAttribute("data-lang", lang);
    q.value = deckQuery[lang] || "";
    const cnt = el("span", "kb-ai-hint");
    find.appendChild(el("i", "kb-pi kb-pi-search"));
    find.appendChild(q); find.appendChild(cnt);
    if (decks.length > 6) { box.appendChild(find); }
    const list = el("div", "kb-ai-decks-list");
    list.setAttribute("data-lang", lang);
    list.setAttribute("role", "tree");
    list.setAttribute("aria-label", "Deck " + LANG_NAME[lang]);
    const send = (next) => {
      v.picked = v.picked || {};
      v.picked[lang] = next;               // tick liền tay (Python trả lời thì vẽ lại đúng)
      if (v.modes) { v.modes[lang] = "deck"; }
      H.send("ai:decks:" + JSON.stringify({ lang: lang, decks: next, mode: "deck" }));
      draw();
    };
    const tick = (r, on) => {
      let next;
      if (on) {
        const sub = (x) => { for (let p = byId[x] && byId[x].parent; p; p = p.parent) { if (p.id === r.id) { return true; } } return false; };
        next = picked.filter((x) => x !== r.id && !sub(x)).concat([r.id]);
        if (next.length > max) { draw(); return; }
      } else { next = picked.filter((x) => x !== r.id); }
      send(next);
    };
    const toggle = (r) => {
      const open = !foldOpen(r, lang);
      if (!open && deckAuto[lang]) { delete deckAuto[lang][r.id]; }
      if (typeof Garden !== "undefined" && Garden.deckFoldSave) { Garden.deckFoldSave(r.id, open); }
      else { r.col = !open; }
      if (toggleDraw) { toggleDraw(); }
    };
    let toggleDraw = null;
    function draw() { drawSource(); }      // tick: vẽ lại cả tab (dòng "Lấy từ", số deck đã chọn…); drawSource giữ focus + cuộn
    const labs = [];
    rows.forEach((r) => {
      const lab = el("label", "kb-ai-deck");
      lab.setAttribute("role", "treeitem");
      lab.setAttribute("data-id", String(r.id));
      lab.setAttribute("aria-level", String(r.depth + 1));
      lab.style.setProperty("--kb-dd", String(r.depth));
      lab.title = r.full;
      const tg = el("button", "kb-ai-dtog" + (r.kids ? " has-kids" : ""));
      tg.type = "button";
      if (r.kids) {
        tg.setAttribute("data-tog", String(r.id));
        tg.addEventListener("click", (e) => { e.preventDefault(); e.stopPropagation(); toggle(r); });
      } else { tg.tabIndex = -1; tg.setAttribute("aria-hidden", "true"); tg.disabled = true; }
      lab.appendChild(tg);
      const cb = el("input");
      cb.type = "checkbox";
      cb.setAttribute("data-id", String(r.id));
      const cov = coveredBy(r);
      cb.checked = isPicked(r) || !!cov;
      // 1.35.5 (audit 19/11 #17): đã đủ 5 deck mà tick deck cha thì các deck con đã chọn của nó tự bỏ → tổng không tăng; trước
      // đây vẫn khoá ô deck cha (chỉ đếm đủ 5), không gom được 5 deck con thành 1
      const inside = picked.filter((x) => { for (let p = byId[x] && byId[x].parent; p; p = p.parent) { if (p.id === r.id) { return true; } } return false; }).length;
      cb.disabled = (!!cov && !isPicked(r)) || (!cb.checked && picked.length - inside + 1 > max);
      if (cov && !isPicked(r)) { lab.classList.add("is-in"); lab.title = r.full + " · đã gồm trong “" + cov.full + "”"; }
      else if (cb.disabled) { lab.title = r.full + " · đã chọn đủ " + max + " deck"; }
      cb.addEventListener("change", () => tick(r, cb.checked));
      lab.appendChild(cb);
      const nm = el("span", "kb-ai-dname");
      // 1.35.5 (audit 19/11 #27): thiếu deck cha giữa chừng thì tên dòng là "B::C" (A::B::C dưới A) → đường dẫn chỉ phần còn
      // lại ("A ›"), không lặp "A › B › B::C"
      const pp = String(r.full).split("::"), nLeaf = Math.max(1, String(r.name).split("::").length);
      if (pp.length > nLeaf) { nm.appendChild(el("span", "kb-ai-dpath", pp.slice(0, -nLeaf).join(" › ") + " › ")); }      // chỉ hiện khi đang tìm
      nm.appendChild(el("span", "kb-ai-dleaf", r.name));
      lab.appendChild(nm);
      lab.appendChild(el("span", "kb-ai-hint", cov && !isPicked(r) ? "đã gồm" : r.src.notes + " note"));
      list.appendChild(lab);
      labs.push([lab, r, tg]);
    });
    const none = el("div", "kb-ai-hint", "Không có deck nào khớp.");
    list.appendChild(none);
    // lọc / thu gọn ngay trên danh sách (không vẽ lại: gõ bằng bộ gõ tiếng Việt / Nhật đang ghép chữ không bị cắt ngang)
    function apply() {
      const query = String(q.value || "").trim();
      deckQuery[lang] = q.value;
      list.classList.toggle("is-flat", !!query);
      let n = 0, hideBelow = -1;
      labs.forEach(([lab, r, tg]) => {
        let on;
        // đang tìm: khớp nguyên cụm lên trước, khớp rời từng từ sau (như ô deck ở thanh trên); danh sách là flex → dùng order
        lab.style.order = query && !(typeof Garden !== "undefined" && Garden.deckPhrase && Garden.deckPhrase(r.full, query)) ? "1" : "";
        if (query) { on = deckHas(r.full, query); }
        else {
          if (hideBelow >= 0 && r.depth > hideBelow) { on = false; }
          else { hideBelow = -1; on = true; if (r.kids && !foldOpen(r, lang)) { hideBelow = r.depth; } }
        }
        lab.hidden = !on;
        if (on) { n++; }
        if (r.kids) {
          const open = foldOpen(r, lang);
          tg.textContent = query ? "" : open ? "▾" : "▸";
          tg.title = open ? "Thu gọn" : "Mở deck con";
          tg.setAttribute("aria-label", (open ? "Thu gọn " : "Mở deck con của ") + r.full);
          tg.setAttribute("aria-expanded", open ? "true" : "false");
          tg.hidden = !!query;
          lab.setAttribute("aria-expanded", open ? "true" : "false");
        }
      });
      none.hidden = n > 0 || !decks.length;
      cnt.textContent = query ? n + " / " + decks.length + " deck" : decks.length + " deck";
    }
    toggleDraw = apply;
    apply();
    q.addEventListener("input", () => { apply(); list.scrollTop = 0; });
    q.addEventListener("keydown", (e) => {
      e.stopPropagation();                       // gõ chữ không chạy phím tắt của bảng Báo
      // 1.35.5 (audit 19/11 #22): Esc có chữ → xoá chữ; ô trống → rời ô (trước đây Esc ở ô trống không làm gì cả)
      if (e.key === "Escape" && !e.isComposing) { e.preventDefault(); if (q.value) { q.value = ""; apply(); } else { q.blur(); } }
    });
    // ← / → trên một deck như cây của Anki: → mở nhánh, ← thu nhánh (đã thu / không có con thì lên deck cha)
    list.addEventListener("keydown", (e) => {
      if ((e.key !== "ArrowRight" && e.key !== "ArrowLeft") || String(q.value || "").trim()) { return; }
      const lab = e.target.closest && e.target.closest(".kb-ai-deck");
      const r = lab && byId[Number(lab.getAttribute("data-id"))];
      if (!r) { return; }
      e.preventDefault(); e.stopPropagation();
      if (e.key === "ArrowRight" && r.kids && !foldOpen(r, lang)) { toggle(r); }
      else if (e.key === "ArrowLeft" && r.kids && foldOpen(r, lang)) { toggle(r); }
      else if (e.key === "ArrowLeft" && r.parent) {
        const pe = list.querySelector('.kb-ai-deck[data-id="' + r.parent.id + '"] input');
        if (pe && !pe.disabled) { pe.focus(); } else { const t = list.querySelector('[data-tog="' + r.parent.id + '"]'); if (t) { t.focus(); } }
      }
    });
    box.appendChild(list);
    const foot = el("div", "kb-ai-line");
    foot.appendChild(el("span", "kb-ai-hint", "Đã chọn " + picked.length + " / " + max + (rows.some((r) => r.kids) ? " · tick deck cha là lấy cả deck con" : "")));
    foot.appendChild(btn("", "Xong", () => { deckOpen[lang] = false; deckQuery[lang] = ""; deckScroll[lang] = 0; delete deckAuto[lang]; drawSource(); }));
    box.appendChild(foot);
    return box;
  }
  function langBlock(v, lang) {
    const g = v.gemini, L = (g.langs || {})[lang] || {}, en = lang === "en", vi = lang === "vi", busy = isBusy(v);
    const box = el("div", "kb-ai-lang");
    const h = el("div", "kb-ai-lang-h");
    h.appendChild(el("b", null, PAPER_NAME[lang] || "Báo"));
    const nm = el("span", "kb-ai-hint", MAST[lang] || "");
    if (lang !== "vi" && HTML_LANG[lang]) { nm.lang = HTML_LANG[lang]; }      // 1.33: phông chữ Trung / Hàn; 1.35: de / fr
    h.appendChild(nm);
    box.appendChild(h);
    const rows = el("div", "kb-ai-rows");
    // 1.35.5 (audit 19/11 #06): Claude Code chỉ viết báo tiếng Nhật — trước đây `!en` (từ khi chỉ có Nhật / Anh) làm báo
    // Trung / Hàn / Đức / Pháp / Việt (Gemini) chỉ còn một dòng "Nguồn: Claude Code", mất nút Viết / Đọc / Trình độ / deck
    if (lang === "ja" && v.source === "claude") {
      aiRow(rows, "Nguồn", "Claude Code (thẻ bên dưới)");
      box.appendChild(rows);
      return box;
    }
    const voicing = !!L.running && g.job === "giong" && !!L.today;      // 1.36.7: báo đã về, đang làm giọng đọc
    if (L.running && !voicing) {
      const val = aiRow(rows, "Hôm nay", "[i:hourglass] " + (g.msg || "Đang viết…"), null, "is-busy");
      val.id = "kb-ai-busy";
    } else if (L.later) {                    // 1.33.2: thêm sau khi hôm nay đã viết xong báo khác
      aiRow(rows, "Hôm nay", "bắt đầu từ mai");
    } else if ((g.queue || []).indexOf(lang) >= 0 && !L.today) {      // 1.33.2: "Bắt đầu viết" — báo kế tiếp
      aiRow(rows, "Hôm nay", "[i:hourglass] viết sau báo đang viết", null, "is-busy");
    } else if (L.today) {
      const val = el("span", null);
      val.appendChild(document.createTextNode("✓ Số " + L.today.so + ": "));
      const t = el("span", null, L.today.title);
      t.lang = lang;
      val.appendChild(t);
      aiRow(rows, "Hôm nay", val, [
        btn("kb-ai-main", "Đọc", () => readNow(lang, L.today.date)),
        L.today.audio_left && g.audio !== "tat" && !voicing ? lock(btn("", "Tạo giọng đọc (" + L.today.audio_left + ")", () => {
          aiFlash = null; H.send("ai:audio:" + JSON.stringify({ lang: lang }));
        }), busy) : null]);
      if (voicing) { aiRow(rows, "Giọng đọc", "[i:hourglass] " + (g.msg || "Đang làm…"), null, "is-busy").id = "kb-ai-busy"; }
    } else if ((g.waiting || []).indexOf(lang) >= 0 && !L.error) {   // 1.22.3 / 1.22.4: chờ bấm "Bắt đầu viết"
      aiRow(rows, "Hôm nay", "chờ bấm “Bắt đầu viết” bên dưới");
    } else if (L.sub_off && v.sub && !v.sub.active) {                 // 1.25.1: gói báo hết hạn
      aiRow(rows, "Hôm nay", "[i:warn] Gói báo hết hạn — gia hạn ở dòng Gói báo", null, "is-warn");
    } else {
      aiRow(rows, "Hôm nay", L.error ? "✗ " + L.error : "chưa có số", [lock(btn("kb-ai-main", L.error ? "Viết lại" : "Viết",
        () => { aiFlash = null; H.send("ai:write:" + JSON.stringify({ lang: lang })); }), busy)],
        L.error ? "is-bad" : "");
    }
    if (L.focus && L.focus[1] && L.today) { aiRow(rows, vi ? "Thẻ phải ôn" : "Từ phải ôn", "dùng " + L.focus[0] + " / " + L.focus[1] + (vi ? " thẻ" : " từ")); }
    if (L.audio_error && !L.running && !vi) { aiRow(rows, "Giọng đọc", "[i:warn] " + L.audio_error, null, "is-warn"); }
    if ((L.levels || []).length) {      // 1.33.1: ô thả xuống (5–6 nút trước đây)
      aiRow(rows, "Trình độ", lock(pick((L.levels || []).map((x) => [x, lvName(x)]), L.level, (x) => aiSet({ level: x, lang: lang }), "Trình độ của " + (PAPER_NAME[lang] || "báo")), busy));
    }
    const picked = vi ? [] : (v.picked || {})[lang] || [];
    if (!vi) {            // 1.25.2: báo tiếng Việt chỉ truyện + tin làng, không lấy thẻ
      aiRow(rows, "Lấy từ", lock(sourcePicker(v, lang), busy));
      if (L.thieu && ((v.modes || {})[lang] || "deck") !== "level") { aiRow(rows, "", L.thieu, null, "kb-ai-sub-row"); }
    } else { aiRow(rows, "Nội dung", "truyện dài kỳ + tin làng"); }
    if (picked.length && !deckOpen[lang]) {
      const names = ((v.decks || {})[lang] || []).filter((d) => picked.indexOf(d.id) >= 0).map((d) => String(d.name).split("::").join(" › "));
      aiRow(rows, "", names.join(", "), [lock(btn("", "Đổi", () => { deckOpen[lang] = true; drawSource(); }), busy)], "kb-ai-sub-row");
    }
    box.appendChild(rows);
    if (deckOpen[lang] && !busy) { box.appendChild(deckList(v, lang)); }      // 1.33.2: đang viết → ẩn danh sách deck
    if (L.log && L.log.length) {
      const det = el("details", "kb-ai-log");
      det.appendChild(el("summary", null, "Nhật ký" + (L.log_day ? " " + shortDate(L.log_day) : "") +
        (L.scope_text ? " · " + L.scope_text : "")));
      L.log.forEach((l) => det.appendChild(el("div", "kb-ai-logline", l)));
      box.appendChild(det);
    }
    return box;
  }
  // 1.22.3: dán khoá lần đầu thì chưa viết; 1.22.4: báo vừa tick thêm ở "Báo muốn nhận" cũng chờ.
  // Chọn xong trình độ / deck mới bấm nút này.
  function startBlock(v) {
    const g = v.gemini, box = el("div", "kb-ai-start");
    const langs = v.langs_on || [], wait = g.waiting || [];
    const names = wait.map((x) => PAPER_NAME[x] || "Báo");
    const t = el("div", "kb-ai-start-t");
    if (g.first) {
      t.appendChild(el("b", null, "Bước 3 · "));
      t.appendChild(document.createTextNode(langs.length ? "Chọn báo, trình độ, deck ở trên rồi bấm Bắt đầu viết." :
        "Tick ít nhất một báo ở “Báo muốn nhận” trước đã."));
    } else {
      // 1.23: nguồn vừa thành Gemini (bấm "Dùng Gemini", thư mục kotoba_daily không thấy) cũng chờ, không tự viết
      const sw = wait.length && wait.every((x) => (g.switched || []).indexOf(x) >= 0);
      t.appendChild(el("b", null, (sw ? "Chuyển sang Gemini: " : "Vừa bật ") + names.join(", ") + " · "));
      // 1.25.2: báo tiếng Việt không có trình độ / deck
      t.appendChild(document.createTextNode(wait.every((x) => x === "vi") ? "Bấm Bắt đầu viết." :
        "Chọn trình độ, deck ở trên rồi bấm Bắt đầu viết."));
    }
    box.appendChild(t);
    const busy = !!g.running;
    const go = btn("kb-ai-main kb-ai-startbtn", "Bắt đầu viết", () => {
      aiFlash = null; go.disabled = true; H.send("ai:start");
    }, !langs.length ? "Chưa chọn báo nào" : busy ? "Gemini đang viết báo khác, chờ xong rồi bấm" : "");
    go.disabled = !langs.length || busy;
    box.appendChild(go);
    box.appendChild(el("span", "kb-ai-hint", busy ? "Gemini đang viết báo khác, xong thì bấm được" :
      "Mỗi báo vài phút, chạy nền · từ mai tự viết khi mở Anki" + (g.auto ? "" : " (đang tắt)")));
    return box;
  }
  // 1.25.1: Gói báo — mua bằng xu (1 tuần 100 xu / 1 tháng 300 xu), lần đầu tặng 7 ngày, Tự gia hạn.
  // 1.33.1: một dòng thu gọn trong thẻ Gemini (trước: thẻ riêng 3 nút luôn hiện) — bấm dòng mới hiện nút mua + Tự gia hạn;
  // hết hạn thì mở sẵn
  function planBlock(v) {
    const sb = v.sub;
    const warn = !sb.active && !!sb.trial_used;
    const det = el("details", "kb-ai-plan kb-ai-more" + (sb.active ? " is-on" : "") + (warn ? " is-warn" : ""));
    det.open = planOpen === null ? warn : planOpen;
    det.addEventListener("toggle", () => { planOpen = det.open; });
    const until = sb.until ? shortDate(sb.until) : "";
    const state = sb.active ? (sb.in_trial ? "Dùng thử · còn " : "Còn ") + sb.left + " ngày (tới hết " + until + ")"
      : sb.trial_used ? "[i:warn] Đã hết hạn" + (until ? " (" + until + ")" : "") : "Số báo đầu tiên được tặng " + (sb.trial_days || 7) + " ngày";
    const sum = el("summary", "kb-ai-plan-s");
    sum.appendChild(el("span", "kb-ai-k", "Gói báo"));
    sum.appendChild(GardenIcons.fill(el("span", "kb-ai-v"), state));
    sum.appendChild(el("span", "kb-ai-plan-go", sb.active ? "Gia hạn" : "Mua gói"));
    det.appendChild(sum);
    const body = el("div", "kb-ai-plan-b");
    const btns = el("span", "kb-ai-chips");
    (sb.plans || []).forEach((pn) => {
      const over = sb.left + pn.days > (sb.ahead_max || 60), poor = (sb.coins || 0) < pn.price;
      const b = btn(pn.id === "tuan" ? "kb-ai-main" : "", (sb.active ? "Gia hạn " : "Mua ") + pn.name + " · " + kbXu(pn.price) + " xu",
        () => subAsk(pn, () => { aiFlash = null; b.disabled = true; H.send("ai:sub:" + JSON.stringify({ buy: pn.id })); }),
        over ? "Gói còn " + sb.left + " ngày — giữ tối đa " + (sb.ahead_max || 60) + " ngày phía trước" : poor ? "Thiếu " + kbXu(pn.price - (sb.coins || 0)) + " xu" : "");
      b.disabled = over || poor;
      btns.appendChild(b);
    });
    body.appendChild(btns);
    const lab = el("label", "kb-ai-auto");
    const cb = el("input");
    cb.type = "checkbox";
    cb.checked = !!sb.auto;
    cb.addEventListener("change", () => { aiFlash = null; H.send("ai:sub:" + JSON.stringify({ auto: cb.checked })); });
    lab.appendChild(cb);
    lab.appendChild(document.createTextNode(" Tự gia hạn khi hết hạn (nếu đủ xu)"));
    body.appendChild(lab);
    body.appendChild(el("div", "kb-ai-hint", "Gemini viết số mới khi còn gói · số cũ luôn đọc được"));
    det.appendChild(body);
    return det;
  }
  function geminiCard(v) {
    const g = v.gemini, on = !!g.key;
    const card = el("section", "kb-ai-card" + (on ? " is-on" : ""));
    const h = el("div", "kb-ai-h");
    h.appendChild(el("span", "kb-ai-name", "✦ Gemini"));
    h.appendChild(el("span", "kb-ai-sub", "Gemini viết báo mỗi sáng · khoá miễn phí"));
    if (g.key && v.source !== "gemini" && (v.source === "claude" || v.want === "claude")) {
      h.appendChild(lock(btn("", "Dùng Gemini cho báo tiếng Nhật", () => aiSet({ source: "gemini" })), isBusy(v)));
    }
    card.appendChild(h);
    if (!g.key || keyOpen) {
      card.appendChild(keyForm(g));
      if (!g.key) { card.appendChild(privacyNote()); }
    } else {
      if (v.sub) { card.appendChild(planBlock(v)); }
      (v.langs_on || []).forEach((lang) => card.appendChild(langBlock(v, lang)));
      if (g.first || (g.waiting || []).length) { card.appendChild(startBlock(v)); }
    }
    return card;
  }
  function privacyNote() {
    const note = el("details", "kb-ai-note kb-ai-more");
    note.appendChild(el("summary", null, "Khoá lưu trên máy này, không đồng bộ."));
    note.appendChild(el("div", null, "Gemini nhận từ bạn đang học, nội dung báo và nhận xét truyện bạn gõ. Bản miễn phí: Google có thể dùng dữ liệu này."));
    note.appendChild(el("div", null, "Máy kiểm tra từng số, còn lỗi thì không đưa vào hòm thư. Hết lượt miễn phí thì mai viết tiếp."));
    return note;
  }
  // 1.33.1: "Tuỳ chọn thêm" — thứ ít khi đổi (khoá, giọng đọc, truyện, Tự viết, giọng cho câu không có audio, Xoá khoá)
  // gom vào một khối thu gọn; hằng ngày chỉ thấy báo muốn nhận + từng báo (Hôm nay · Trình độ · Lấy từ)
  function moreBlock(v) {
    const g = v.gemini, key = !!g.key && !keyOpen, busy = isBusy(v);
    const dict = (v.langs_on || []).some((x) => x !== "vi") || !(v.langs_on || []).length;   // báo tiếng Việt không chép
    if (!key && !dict) { return null; }
    const det = el("details", "kb-ai-card kb-ai-opts-box kb-ai-more");
    det.open = moreOpen;
    det.addEventListener("toggle", () => { moreOpen = det.open; });
    const sum = el("summary", "kb-ai-h");
    sum.appendChild(el("span", "kb-ai-name", "Tuỳ chọn thêm"));
    const listen = (v.langs_on || []).some((x) => x !== "vi");     // 1.25.1: báo tiếng Việt không có giọng đọc
    sum.appendChild(el("span", "kb-ai-sub", key ? "khoá, " + (listen ? "giọng đọc, " : "") + "truyện, tự viết" : "giọng đọc cho Chép chính tả"));
    det.appendChild(sum);
    if (key) {
      const opts = el("div", "kb-ai-rows kb-ai-opts");
      aiRow(opts, "Khoá", g.key + " ✓", [lock(btn("", "Đổi khoá", () => { keyOpen = true; aiFlash = null; drawSource(); }), busy)]);
      if (g.model) { aiRow(opts, "Model", g.model); }
      if (listen) {
        const voice = el("select", "kb-ai-voice");
        voice.setAttribute("aria-label", "Giọng đọc");
        v.voices.forEach((x) => { const o = el("option", null, x); o.value = x; if (x === g.voice) { o.selected = true; } voice.appendChild(o); });
        voice.addEventListener("change", () => aiSet({ voice: voice.value }));
        lock(voice, busy);
        const row = aiRow(opts, "Giọng đọc", lock(pick([["chinh_ta", "Câu chép", "Chỉ câu chép chính tả: ít lượt gọi nhất"], ["ca_bai", "Cả bài", "Thêm giọng đọc từng đoạn"], ["tat", "Tắt"]],
          g.audio, (x) => aiSet({ audio: x }), "Giọng đọc của báo"), busy), [g.audio !== "tat" ? voice : null]);
        if (!g.has_tts && g.audio !== "tat") { row.parentNode.appendChild(el("span", "kb-ai-hint", "khoá chưa có giọng đọc")); }
      }
      // 1.23: truyện dài kỳ — Hay hơn (lập mạch, biên tập, viết lại) / Tiết kiệm (như cũ, ít lượt gọi) / Tắt
      aiRow(opts, "Truyện", lock(pick([["hay", "Hay hơn", "Lập mạch truyện, biên tập chấm điểm, viết lại khi nhạt (thêm 2–3 lượt gọi mỗi số)"],
        ["tiet_kiem", "Tiết kiệm", "Viết chung một lượt với cả số báo, ít lượt gọi"], ["tat", "Tắt", "Số báo không có truyện"]],
        g.story || "hay", (x) => aiSet({ story: x }), "Truyện dài kỳ"), busy));
      if ((g.story || "hay") !== "tat") {       // 1.25.1: chọn nhiều chủ đề — mỗi đợt 6–8 kỳ một chủ đề, xoay vòng
        const r = el("div", "kb-ai-row kb-ai-tones");
        r.appendChild(el("span", "kb-ai-k", "Chủ đề truyện"));
        const tv = el("span", "kb-ai-v");
        const tc = multiChips(g.tones || [], g.tones_on || [g.tone || "am"], (next) => aiSet({ tones: next }));
        if (busy) { Array.prototype.forEach.call(tc.children, (b) => lock(b, true)); }
        tv.appendChild(tc);
        if ((g.tones_on || []).length > 1) { tv.appendChild(el("span", "kb-ai-hint", "mỗi đợt 6–8 kỳ một chủ đề, lần lượt")); }
        r.appendChild(tv);
        opts.appendChild(r);
      }
      opts.appendChild(restartRow(g, busy));
      const lab = el("label", "kb-ai-auto");
      const cb = el("input");
      cb.type = "checkbox";
      cb.checked = !!g.auto;
      cb.addEventListener("change", () => aiSet({ auto: cb.checked }));
      lab.appendChild(cb);
      lab.appendChild(document.createTextNode(" Tự viết khi mở Anki"));
      opts.appendChild(lab);
      det.appendChild(opts);
    }
    if (dict) { det.appendChild(voiceBox(v)); }
    if (key) {
      det.appendChild(privacyNote());
      const f = btn("kb-ai-forget", forgetArmed ? "Bấm lần nữa để xoá khoá" : "Xoá khoá", () => {
        if (!forgetArmed) { forgetArmed = true; f.textContent = "Bấm lần nữa để xoá khoá"; return; }
        forgetArmed = false; keyOpen = false; aiFlash = null; H.send("ai:forget");
      });
      det.appendChild(lock(f, busy));
    }
    return det;
  }
  // 1.35.2 (người dùng 18/11: "hiện thực tính năng reset báo … vì bây giờ thêm ngôn ngữ mới"): Bắt đầu truyện mới — truyện
  // chung của mọi báo về kỳ 1; truyện cũ cất lại (Python: story_core.restart_story), lấy lại được khi chưa có kỳ mới
  function ddmmIso(s) { return s ? Number(s.slice(8, 10)) + "/" + Number(s.slice(5, 7)) : ""; }
  function restartRow(g, busy) {
    const t = g.truyen || { ky: 0, reset: null, undo: false };
    const r = el("div", "kb-ai-row kb-ai-restart");
    r.appendChild(el("span", "kb-ai-k", "Truyện dài kỳ"));
    const rs = t.reset;
    let text = t.ky ? "đang ở kỳ " + t.ky : "chưa có kỳ nào";
    if (rs && rs.cho) { text = "truyện mới bắt đầu từ số ngày " + ddmmIso(rs.tu_ngay) + " (kỳ 1)"; }
    else if (rs && !t.ky) { text = "số tới bắt đầu truyện mới (kỳ 1)"; }
    r.appendChild(el("span", "kb-ai-v", text));
    if (t.undo) {
      r.appendChild(lock(btn("kb-ai-restart-undo", "Lấy lại truyện cũ", () => {
        aiFlash = null; H.send("ai:restart_undo");
      }, "Truyện mới chưa có kỳ nào: trả lại truyện cũ (kỳ " + (rs ? rs.ky_cu : "") + ") để viết tiếp"), busy));
    } else if (t.ky) {
      r.appendChild(lock(btn("kb-ai-restart-btn", "Bắt đầu truyện mới", () => {
        const go = () => { aiFlash = null; H.send("ai:restart"); };
        if (typeof GardenUI !== "undefined" && GardenUI.ask) {
          GardenUI.ask({ title: "Bắt đầu truyện mới từ kỳ 1?", always: true, yes: "Bắt đầu truyện mới",
            note: "Mọi báo cùng kể một truyện mới từ kỳ 1 (hợp khi vừa thêm báo tiếng khác). Truyện cũ (" + t.ky +
              " kỳ) được cất lại, chưa viết kỳ mới thì lấy lại được. Số báo cũ vẫn ở Kệ báo; xu, gói báo giữ nguyên, số báo đánh tiếp.",
            then: go });
        } else { go(); }
      }, "Mọi báo cùng kể một truyện mới từ kỳ 1"), busy));
    }
    return r;
  }
  function claudeCard(v) {
    const c = v.claude, on = v.source === "claude";
    const card = el("section", "kb-ai-card kb-ai-claude" + (on ? " is-on" : ""));
    const h = el("div", "kb-ai-h");
    h.appendChild(el("span", "kb-ai-name", "Claude Code"));
    h.appendChild(el("span", "kb-ai-sub", "Bộ kotoba_daily · chỉ báo tiếng Nhật"));
    if (on) { h.appendChild(el("span", "kb-p-tag is-done", "Đang dùng")); }
    else if (c.ok) { h.appendChild(lock(btn("", "Dùng Claude Code", () => aiSet({ source: "claude" })), isBusy(v))); }
    card.appendChild(h);
    const rows = el("div", "kb-ai-rows");
    const state = c.ok ? " ✓ " + c.issues + " số" + (c.pham_vi ? " · có pham_vi.json" : "") : c.set ? " ✗ không thấy thư mục" : "";
    aiRow(rows, "Thư mục", (c.path || "chưa chọn") + state, [lock(btn("", "Chọn thư mục", () => { aiFlash = null; H.send("ai:dir"); }), isBusy(v))], c.set && !c.ok ? "is-bad" : "");
    card.appendChild(rows);
    card.appendChild(el("div", "kb-ai-note", "Cách cài: xem HUONG_DAN.md trong thư mục kotoba_daily."));
    return card;
  }
  // 1.13: giọng cho câu chép không có audio (câu ví dụ / từ của deck, câu báo thiếu giọng đọc).
  // 1.33.1: nằm trong "Tuỳ chọn thêm" (trước: thẻ riêng luôn hiện, 3 nút)
  function voiceBox(v) {
    const dv = v.dict_voice || { mode: "auto" };
    const box = el("div", "kb-ai-rows kb-ai-opts kb-ai-dv");
    box.appendChild(GardenIcons.fill(el("div", "kb-ai-dv-h"), "[i:speaker] Giọng cho câu không có audio (Chép chính tả)"));
    aiRow(box, "Dùng", pick([["auto", "Tự động", "Giọng Gemini (nếu có khoá); trong lúc chờ dùng giọng của máy"],
      ["may", "Giọng máy", "Không gửi câu lên Google"], ["tat", "Tắt", "Chỉ chép câu / từ có sẵn audio"]], dv.mode, (x) => aiSet({ dict_voice: x }), "Giọng cho câu không có audio"));
    aiRow(box, "Máy này", dv.tts ? "✓ có giọng tiếng Nhật" : "chưa có giọng tiếng Nhật", null, dv.tts ? "" : "is-warn");
    if (dv.mode === "auto") {
      aiRow(box, "Gemini", dv.running ? "[i:hourglass] đang tạo giọng đọc…" : dv.key ? (dv.error ? "[i:warn] " + dv.error : "✓ tạo giọng đọc khi cần") : "chưa có khoá",
        null, dv.error ? "is-warn" : "");
    }
    if (!dv.tts) {
      const how = el("details", "kb-ai-note kb-ai-more");
      how.appendChild(el("summary", null, "Cách cài giọng tiếng Nhật"));
      how.appendChild(el("div", null, "Windows: Cài đặt → Thời gian & ngôn ngữ → Giọng nói → Thêm giọng nói → Tiếng Nhật."));
      how.appendChild(el("div", null, "macOS: Cài đặt hệ thống → Trợ năng → Nội dung đọc → Giọng hệ thống → Quản lý giọng nói → Tiếng Nhật."));
      how.appendChild(el("div", null, "Cài xong thì mở lại Anki."));
      box.appendChild(how);
    }
    return box;
  }
  function drawSource() {
    if (!isOpen || tab !== "src") { return; }
    const st = stage();
    const keep = st.scrollTop;
    Array.prototype.forEach.call(st.querySelectorAll(".kb-ai-decks-list"), (e) => { deckScroll[e.getAttribute("data-lang")] = e.scrollTop; });
    const ae = document.activeElement;
    const typing = ae && ae.classList && ae.classList.contains("kb-ai-dq") ? { lang: ae.getAttribute("data-lang"), a: ae.selectionStart, b: ae.selectionEnd } : null;
    // 1.35.4: tick deck / ▸ / đổi ô thả xuống bằng bàn phím → vẽ lại xong vẫn đứng đúng chỗ (trước đây focus về đầu trang)
    let refocus = null;
    if (ae && ae !== document.body && st.contains(ae) && !typing) {
      const dl = ae.closest && ae.closest(".kb-ai-decks-list");
      if (dl && ae.getAttribute("data-id")) { refocus = '.kb-ai-decks-list[data-lang="' + dl.getAttribute("data-lang") + '"] input[data-id="' + ae.getAttribute("data-id") + '"]'; }
      else if (dl && ae.getAttribute("data-tog")) { refocus = '.kb-ai-decks-list[data-lang="' + dl.getAttribute("data-lang") + '"] [data-tog="' + ae.getAttribute("data-tog") + '"]'; }
      else if (ae.tagName === "SELECT" && ae.getAttribute("aria-label")) { refocus = 'select[aria-label="' + ae.getAttribute("aria-label").replace(/"/g, '\\"') + '"]'; }
    }
    st.textContent = "";
    const v = aiView;
    if (!v) { st.appendChild(el("div", "kb-p-empty", "Đang mở…")); return; }
    const wrap = el("div", "kb-ai");
    if (!v.gemini.key && !v.claude.ok) {
      const intro = el("div", "kb-p-empty kb-ai-intro");
      intro.appendChild(el("div", "kb-p-empty-h", "Chưa có báo"));
      intro.appendChild(el("p", null, "Dán khoá Gemini (miễn phí) để mỗi sáng có báo viết bằng từ bạn đang học."));
      wrap.appendChild(intro);
    }
    if (aiFlash && aiFlash.flash) { wrap.appendChild(el("div", "kb-ai-flash " + (aiFlash.ok ? "is-ok" : "is-bad"), aiFlash.flash)); }
    wrap.appendChild(wantRow(v));
    wrap.appendChild(geminiCard(v));          // 1.33.1: Gói báo là một dòng trong thẻ Gemini
    // 1.22.8: thẻ Claude Code chỉ hiện khi đã đặt bao_dir trong config (cách nâng cao, hướng dẫn ở config.md / README)
    if (v.claude.set) { wrap.appendChild(claudeCard(v)); }
    // 1.33.1: tuỳ chọn ít khi đổi + giọng cho câu chép chính tả (chỉ khi có báo học tiếng — báo tiếng Việt không chép)
    const more = moreBlock(v);
    if (more) { wrap.appendChild(more); }
    st.appendChild(wrap);
    st.scrollTop = keep;
    Array.prototype.forEach.call(st.querySelectorAll(".kb-ai-decks-list"), (e) => { e.scrollTop = deckScroll[e.getAttribute("data-lang")] || 0; });
    if (typing) {
      const q = st.querySelector('.kb-ai-dq[data-lang="' + typing.lang + '"]');
      if (q) { q.focus(); try { q.setSelectionRange(typing.a, typing.b); } catch (e) { /* bỏ qua */ } }
    } else if (refocus) {
      let f = null;
      try { f = st.querySelector(refocus); } catch (e) { f = null; }
      if (f && !f.disabled) { try { f.focus({ preventScroll: true }); } catch (e) { /* bỏ qua */ } }
    }
  }
  function onAiStatus(v) {
    if (!v) { return; }
    if (v.flash !== undefined) { aiFlash = { flash: v.flash, ok: !!v.ok }; }
    if (v.flash && v.ok && /Khoá dùng được/.test(v.flash)) { keyOpen = false; }
    aiView = v;
    if (index && index.lang === "ja") { index.source = v.source; }
    if (isOpen && tab === "src") { drawSource(); }
  }
  function onAiProgress(p) {
    if (!aiView || !p) { return; }
    aiView.gemini.running = true;
    aiView.gemini.msg = p.msg || "";
    if (p.job) { aiView.gemini.job = p.job; }
    const L = (aiView.gemini.langs || {})[aiView.gemini.run_lang];
    if (L) { L.running = true; }
    const b = document.getElementById("kb-ai-busy");
    if (b) { GardenIcons.fill(b, "[i:hourglass] " + aiView.gemini.msg); }
    else if (isOpen && tab === "src" && !keyOpen) { drawSource(); }
  }

  function drawShelf() {
    const st = stage();
    st.textContent = "";
    if (!index || !index.enabled) { drawSetup(); return; }
    if (!index.issues.length) { drawNoIssue(); return; }
    const bar = langBar();
    if (bar) { st.appendChild(bar); }
    const list = el("div", "kb-p-shelf");
    index.issues.forEach((x) => {
      const en = x.lang === "en", vi = x.lang === "vi";
      const row = el("button", "kb-p-row" + (x.read ? "" : " is-unread"));
      row.type = "button";
      row.appendChild(el("span", "kb-p-row-date", shortDate(x.date)));
      const mid = el("span", "kb-p-row-mid");
      const xl = MAST[x.lang] ? x.lang : "ja";        // 1.33: số báo tiếng Trung / tiếng Hàn (trước: ghi như báo Nhật)
      const t = el("span", "kb-p-row-title", x.title || issueNo(xl, { so: x.so }));
      t.lang = HTML_LANG[xl];
      mid.appendChild(t);
      const meta = [];
      if (x.so) { meta.push("Số " + x.so); }
      if (x.ky) { meta.push("Truyện kỳ " + x.ky); }
      if (x.rut_gon) { meta.push("số ngắn"); }
      if (x.tom_tat) { meta.push(x.tom_tat); }
      mid.appendChild(el("span", "kb-p-row-meta", meta.join(" · ")));
      row.appendChild(mid);
      row.appendChild(el("span", "kb-p-tag" + (x.read ? (x.complete ? " is-done" : "") : " is-new"),
        x.read ? (x.complete ? "Xong +" + kbXu(x.coins) + " xu" : "Đã đọc") : "Mới"));
      if (index.multi && x.src) {      // 1.23: Kệ báo gộp hai nguồn → mỗi số ghi nguồn
        row.appendChild(el("span", "kb-p-tag kb-p-src", x.src === "claude" ? "Claude Code" : "Gemini"));
      }
      row.addEventListener("click", () => { wantDate = x.ref || x.date; issue = null; setTab("issue"); });
      list.appendChild(row);
    });
    st.appendChild(list);
  }

  // ---------------------------------------------------------------------
  // Một số báo
  // ---------------------------------------------------------------------
  // 1.23: mã số báo "ngày@nguồn" (Kệ báo gộp Claude Code + Gemini); ngày trơn = nguồn đang dùng
  function refOf(v) { return (v && (v.ref || v.date)) || ""; }
  function isRef(want, v) { return want === refOf(v) || (want.indexOf("@") < 0 && want === v.date && (!v.src || v.src === (index && index.source) || !index)); }
  function onIssue(v) {
    const same = issue && refOf(issue) === refOf(v);
    issue = v;
    wantDate = refOf(v);
    if (isOpen && tab === "issue") { showIssue(same); }
  }
  // 1.36.7: số đang đọc được gửi lại (giọng đọc vừa xong, bản dịch vừa về). Chỉ có thêm giọng đọc → gắn nút ▶ / ô chép vào
  // đúng chỗ, không vẽ lại cả số (trước: mất chữ đang gõ, đóng bản dịch đang mở). Khác phần khác → vẽ lại, giữ chữ đang gõ.
  function showIssue(same) {
    if (!same) { heldDraw = null; drawIssue(); return; }
    if (patchIssue(issue) || holdDraw(() => { if (isOpen && tab === "issue" && issue) { showIssue(true); } })) { return; }
    keepTyped(drawIssue);
  }
  function issueShape(v) {       // mọi thứ vẽ lên trang trừ giọng đọc và kết quả luyện tập (trang đã tự cập nhật)
    return JSON.stringify([refOf(v), v.bai.map((b) => [b.tieu_de, b.doan, b.dich]), v.tu, v.cau_hoi.map((q) => [q.hoi, q.chon]),
      v.chinh_ta.length, v.mau, v.has_dich, v.can_dich, v.dich_busy, v.fb, v.fb_ok]);
  }
  let drawnShape = "";
  function patchIssue(v) {
    const st = stage(), mast = st.querySelector(".kb-p-mast");
    if (!mast || mast.getAttribute("data-ref") !== refOf(v) || drawnShape !== issueShape(v)) { return false; }
    const arts = st.querySelectorAll(".kb-p-art");
    v.bai.forEach((b, i) => {
      const paras = arts[i] ? arts[i].querySelectorAll(".kb-p-text") : [];
      b.doan.forEach((_p, j) => {
        if (b.audio && b.audio[j] && paras[j] && !paras[j].querySelector(".kb-p-play:not(.kb-p-dbtn)")) {
          paras[j].insertBefore(bodyPlay(v, i, j), paras[j].querySelector(".kb-p-dbtn"));
        }
      });
    });
    patchRows(st, v.chinh_ta, (c, i) => String(i), (c, i) => drawDictRow(c, i, { d: refOf(v), k: "ct", i: i }, "Chép câu " + (i + 1)));
    const cr = st.querySelector(".kb-p-credit");
    if (cr) { cr.textContent = creditText(v); }
    updateCoins(v.coins);
    if (infoDefault) { defaultInfo(); }
    return true;
  }
  // Dòng chép chưa có ô gõ (đang chờ giọng đọc) mà nay nghe được / thôi chờ → thay đúng dòng đó
  function patchRows(box, items, idOf, draw) {
    const rows = {};
    Array.prototype.forEach.call(box.querySelectorAll(".kb-p-ct"), (r) => { rows[r.getAttribute("data-ct")] = r; });
    items.forEach((c, i) => {
      const r = rows[idOf(c, i)];
      if (r && !r.querySelector(".kb-p-in") && (c.audio || c.done || !c.pending === !!r.querySelector(".is-wait"))) {
        r.parentNode.replaceChild(draw(c, i), r);
      }
    });
  }
  // Vẽ lại cả trang mà giữ chữ đang gõ, lời chấm, con trỏ và chỗ đang cuộn
  function keepTyped(draw) {
    const st = stage(), old = {}, top = st.scrollTop, act = document.activeElement;
    Array.prototype.forEach.call(st.querySelectorAll(".kb-p-ct"), (r) => {
      const inp = r.querySelector(".kb-p-in");
      if (inp && (inp.value || inp === act)) {
        old[r.getAttribute("data-ct")] = { v: inp.value, f: inp === act, a: inp.selectionStart, b: inp.selectionEnd,
          fb: r.querySelector(".kb-p-fb"), ans: r.querySelector(".kb-p-ans") };
      }
    });
    draw();
    Array.prototype.forEach.call(st.querySelectorAll(".kb-p-ct"), (r) => {
      const o = old[r.getAttribute("data-ct")], inp = r.querySelector(".kb-p-in");
      if (!o || !inp) { return; }
      inp.value = o.v;
      if (o.fb && o.fb.textContent) {
        const fb = r.querySelector(".kb-p-fb"), ans = r.querySelector(".kb-p-ans");
        fb.className = o.fb.className;
        fb.textContent = o.fb.textContent;
        ans.textContent = "";
        while (o.ans.firstChild) { ans.appendChild(o.ans.firstChild); }
      }
      if (o.f) { try { inp.focus({ preventScroll: true }); inp.setSelectionRange(o.a, o.b); } catch (e) { /* bỏ qua */ } }
    });
    st.scrollTop = top;
  }

  function playBtn(label, payload, title) {
    const b = el("button", "kb-p-play", label);
    b.type = "button";
    b.title = title || "Nghe";
    b.setAttribute("aria-label", title || "Nghe");
    b.addEventListener("click", (e) => { e.stopPropagation(); H.send((payload.id ? "dict" : "paper") + ":play:" + JSON.stringify(payload)); });
    return b;
  }

  function bodyPlay(v, i, j) { return playBtn("▶", { d: refOf(v), k: "bai", i: i, j: j }, "Nghe đoạn này"); }
  function creditText(v) {
    return (v.credit ? "Giọng đọc: " + v.credit + ". " : "") + (v.voice_note ? v.voice_note + " " : "") +
      "Báo do " + (v.may_viet || "Claude") + " viết tự động" + (v.lang === "vi" ? "." : ", có thể còn chỗ chưa tự nhiên.");
  }

  function drawIssue() {
    const v = issue, st = stage();
    const en = v.lang === "en", vi = v.lang === "vi", lg = MAST[v.lang] ? v.lang : "ja";   // 1.19 / 1.25.1 / 1.33 (zh / ko)
    st.textContent = "";
    furiButton();
    const mast = el("div", "kb-p-mast");
    mast.setAttribute("data-ref", refOf(v));
    drawnShape = issueShape(v);
    // 1.35.5: tên báo chữ Latin (Anh / Việt / Đức / Pháp) cùng một kiểu chữ — trước đây Der Wortgarten / Le Jardin des Mots
    // dùng kiểu của 畑新聞 (44 px giãn chữ), lệch với The Garden Gazette / Báo Làng Kotoba
    const name = el("div", "kb-p-name" + (en || vi || lg === "de" || lg === "fr" ? " kb-p-name-en" : ""), MAST[lg]);
    name.lang = HTML_LANG[lg];
    mast.appendChild(name);
    const meta = el("div", "kb-p-meta");
    meta.lang = HTML_LANG[lg];
    meta.appendChild(el("div", null, issueDate(lg, v.date)));
    meta.appendChild(el("div", null, issueNo(lg, v)));
    mast.appendChild(meta);
    st.appendChild(mast);
    if (v.rut_gon) {
      st.appendChild(el("div", "kb-p-note", "Số ngắn vì bạn còn số chưa đọc."));
    }
    v.bai.forEach((b, i) => {
      const art = el("article", "kb-p-art kb-p-" + b.loai);
      art.lang = HTML_LANG[lg];
      const head = el("div", "kb-p-kind", (lg === "ja" ? LOAI : vi ? LOAI_VI : LOAI_EN)[b.loai] + (b.ky ? " · Kỳ " + b.ky : ""));
      head.lang = "vi";
      art.appendChild(head);
      if (b.tieu_de) {
        const h = el("h3", "kb-p-h");
        h.appendChild(md(b.tieu_de, v.tu));
        art.appendChild(h);
      }
      if (b.ky_truoc) {
        const prev = el("div", "kb-p-prev", "Kỳ trước: " + b.ky_truoc);
        prev.lang = "vi";
        art.appendChild(prev);
      }
      if (b.ky_truoc_ngay) {
        const warn = el("div", "kb-p-note");
        warn.lang = "vi";
        warn.appendChild(document.createTextNode("Bạn chưa đọc kỳ " + (b.ky - 1) + " (số ngày " + shortDate(b.ky_truoc_ngay) + "). "));
        warn.appendChild(btn("", "Đọc kỳ trước", () => { wantDate = b.ky_truoc_ngay + (v.src ? "@" + v.src : ""); issue = null; setTab("issue"); }));
        art.appendChild(warn);
      }
      const hasD = b.dich && b.dich.length === b.doan.length;
      b.doan.forEach((p, j) => {
        const para = el("p", "kb-p-text");
        para.appendChild(md(p, v.tu));
        if (b.audio && b.audio[j]) { para.appendChild(bodyPlay(v, i, j)); }
        art.appendChild(para);
        if (hasD && b.dich[j]) {        // 1.23: bản dịch ẩn sẵn, bấm "Dịch" để xem đoạn này
          const tr = el("div", "kb-p-dich", b.dich[j]);
          tr.lang = "vi";
          const db = el("button", "kb-p-play kb-p-dbtn", "Dịch");
          db.type = "button";
          db.title = "Xem / ẩn bản dịch đoạn này";
          db.addEventListener("click", (e) => { e.stopPropagation(); tr.classList.toggle("is-open"); db.classList.toggle("is-on", tr.classList.contains("is-open")); });
          para.appendChild(db);
          art.appendChild(tr);
        }
      });
      if (b.loai === "truyen" && b.ky && v.fb_ok) { art.appendChild(storyFeedback(v, b)); }
      if (b.nguon) {
        const src = el("div", "kb-p-src", "Viết lại từ tin: " + b.nguon);
        src.lang = "vi";
        art.appendChild(src);
      }
      st.appendChild(art);
    });

    if (v.cau_hoi.length || v.chinh_ta.length) {
      const pr = el("section", "kb-p-practice");
      const ph = el("div", "kb-p-ph");
      ph.appendChild(el("span", null, "Luyện tập"));
      ph.appendChild(el("span", "kb-p-reward", "Đúng ngay lần đầu +" + kbXu(v.reward.q) + " xu mỗi câu · làm hết +" + kbXu(v.reward.bonus) + " xu"));
      pr.appendChild(ph);
      v.cau_hoi.forEach((q, i) => pr.appendChild(drawQuestion(q, i, lg)));
      v.chinh_ta.forEach((c, i) => pr.appendChild(drawDictRow(c, i, { d: refOf(v), k: "ct", i: i }, "Chép câu " + (i + 1))));
      st.appendChild(pr);
    }
    if (v.mau.length) {
      const g = el("section", "kb-p-grammar");
      g.appendChild(el("div", "kb-p-ph", "Mẫu câu trong số này"));
      const chips = el("div", "kb-p-chips");
      v.mau.forEach((m) => {
        const c = btn("kb-p-chip", m.mau, () => setInfo(m.mau + ": " + m.nghia + (m.bai ? " (" + m.bai + ")" : "")));
        c.lang = lg;
        chips.appendChild(c);
      });
      g.appendChild(chips);
      st.appendChild(g);
    }
    st.appendChild(el("div", "kb-p-credit", creditText(v)));
    updateCoins(v.coins);
    dichButton();
    if (infoDefault) { defaultInfo(); }
  }

  // 1.23: người đọc chấm kỳ truyện — kỳ sau Gemini (nhà văn + biên tập) đọc phản hồi này
  function storyFeedback(v, b) {
    const cur = (v.fb && v.fb[String(b.ky)]) || {};
    const box = el("div", "kb-p-fbs");
    box.lang = "vi";
    box.appendChild(el("span", "kb-p-fbs-l", "Kỳ này thế nào?"));
    const note = el("input", "kb-p-in kb-p-fbs-in");
    note.type = "text"; note.maxLength = 120; note.spellcheck = false; note.autocomplete = "off";
    note.placeholder = "Một dòng cho Gemini (không bắt buộc)";
    note.value = cur.ghi || "";
    note.setAttribute("aria-label", "Nhận xét kỳ truyện");
    const send = (y) => { H.send("paper:fb:" + JSON.stringify({ d: refOf(v), k: b.ky, y: y, g: note.value.trim() })); sfx("boop"); };
    [["hay", "Kỳ này hay"], ["nhat", "Nhạt"]].forEach(([y, t]) => {
      const x = btn("kb-p-fbs-b" + (cur.y === y ? " is-on" : ""), t, () => send(y));
      x.setAttribute("aria-pressed", cur.y === y ? "true" : "false");
      box.appendChild(x);
    });
    note.addEventListener("keydown", (e) => {
      e.stopPropagation();
      if (e.key === "Enter" && !e.isComposing) { e.preventDefault(); send(cur.y || "hay"); }
      if (e.key === "Escape" && !e.isComposing) { e.preventDefault(); note.blur(); }     // 1.35.5 (audit #22)
    });
    box.appendChild(note);
    return box;
  }
  // 1.23: nút ở đầu bảng: "Hiện bản dịch" (số có bản dịch) / "Dịch số này" (số cũ, Gemini dịch một lần)
  let showDich = false;
  try { showDich = (typeof GardenPrefs !== "undefined" ? GardenPrefs.get("kb-p-dich") : localStorage.getItem("kb-p-dich")) === "1"; } catch (e) { showDich = false; }
  function dichButton() {
    const b = $("kb-p-dich");
    if (!b) { return; }
    try { dichSet(b); } finally { fitTop(); }
  }
  function dichSet(b) {
    const v = tab === "issue" ? issue : null;
    $("kb-paper").classList.toggle("kb-p-showdich", showDich);
    if (!v || (!v.has_dich && !v.can_dich)) { b.hidden = true; return; }
    b.hidden = false;
    b.disabled = !v.has_dich && !!v.dich_busy;
    b.textContent = v.has_dich ? (showDich ? "Ẩn bản dịch" : "Hiện bản dịch") : (v.dich_busy ? "Đang dịch…" : "Dịch số này");
    b.classList.toggle("is-on", !!v.has_dich && showDich);
  }
  function onDichClick() {
    const v = issue;
    if (!v) { return; }
    if (v.has_dich) {
      showDich = !showDich;
      try { if (typeof GardenPrefs !== "undefined") { GardenPrefs.set("kb-p-dich", showDich ? "1" : "0"); } else { localStorage.setItem("kb-p-dich", showDich ? "1" : "0"); } } catch (e) { /* bỏ qua */ }
      Array.prototype.forEach.call(document.querySelectorAll(".kb-p-dich.is-open"), (x) => x.classList.remove("is-open"));
      Array.prototype.forEach.call(document.querySelectorAll(".kb-p-dbtn.is-on"), (x) => x.classList.remove("is-on"));
      dichButton();
    } else if (v.can_dich && !v.dich_busy) {
      v.dich_busy = true; dichButton();
      H.send("paper:dich:" + refOf(v));
    }
  }

  function drawQuestion(q, i, lg) {
    const box = el("div", "kb-p-q");
    box.setAttribute("data-q", i);
    const h = el("div", "kb-p-qh");
    h.lang = lg || "ja";
    h.appendChild(document.createTextNode((i + 1) + ". "));
    h.appendChild(md(q.hoi, null));
    box.appendChild(h);
    const fb = el("div", "kb-p-fb");
    q.chon.forEach((o, j) => {
      const b = el("button", "kb-p-opt");
      b.type = "button";
      b.lang = lg || "ja";
      b.setAttribute("data-c", j);
      b.appendChild(md(o, null));
      b.addEventListener("click", () => {
        if (busy["q" + i]) { return; }
        busy["q" + i] = true;
        box.setAttribute("data-pick", j);
        H.send("paper:q:" + JSON.stringify({ d: refOf(issue), i: i, c: j }));
      });
      box.appendChild(b);
    });
    box.appendChild(fb);
    if (q.done) { markQuestion(box, { dung: q.dung, ok: null, giai_thich: q.giai_thich, first: false, prev: q.first }); }
    return box;
  }
  function markQuestion(box, res) {
    const pick = Number(box.getAttribute("data-pick"));
    Array.prototype.forEach.call(box.querySelectorAll(".kb-p-opt"), (b) => {
      const c = Number(b.getAttribute("data-c"));
      b.classList.toggle("is-right", res.ok === true && c === res.dung);
      b.classList.toggle("is-wrong", res.ok === false && c === pick);
    });
    const fb = box.querySelector(".kb-p-fb");
    if (res.ok === null) {      // đã làm từ trước
      Array.prototype.forEach.call(box.querySelectorAll(".kb-p-opt"), (b) => {
        if (Number(b.getAttribute("data-c")) === res.dung) { b.classList.add("is-right"); }
      });
      fb.className = "kb-p-fb is-ok";
      fb.textContent = (res.prev ? "Đã trả lời đúng. " : "Đã làm. ") + (res.giai_thich || "");
      return;
    }
    if (res.ok) {
      fb.className = "kb-p-fb is-ok";
      fb.textContent = "Đúng" + (res.gained ? " +" + kbXu(res.gained) + " xu" : "") + ". " + (res.giai_thich || "");
    } else {
      fb.className = "kb-p-fb is-bad";
      fb.textContent = "Chưa đúng. Chọn lại nhé" + (res.first ? " (không tính xu)." : ".");
    }
  }

  // Một dòng chép chính tả (dùng chung cho báo và lượt hằng ngày)
  function drawDictRow(c, i, key, label) {
    const row = el("div", "kb-p-ct");
    const isDaily = !!key.id;
    row.setAttribute("data-ct", isDaily ? key.id : String(i));
    const top = el("div", "kb-p-ct-top");
    top.appendChild(el("span", "kb-p-ct-label", label));
    if (c.review) { top.appendChild(el("span", "kb-p-tag is-review", "Ôn lại")); }
    if (c.audio) {
      top.appendChild(playBtn("▶ Nghe", Object.assign({ s: 0 }, key), "Nghe"));
      if (c.slow) { top.appendChild(playBtn("▶ Chậm", Object.assign({ s: 1 }, key), "Nghe chậm")); }
      if (c.voice) { top.appendChild(el("span", "kb-p-tag kb-p-voice", c.voice)); }
    } else if (c.pending) {
      top.appendChild(GardenIcons.fill(el("span", "kb-p-ct-noaudio is-wait"), "[i:hourglass] đang tạo giọng đọc…"));
    } else {
      top.appendChild(el("span", "kb-p-ct-noaudio", "chưa có audio"));
    }
    if (c.len) { top.appendChild(el("span", "kb-p-ct-len", c.len + " " + (c.unit || "ký tự"))); }
    row.appendChild(top);
    if (c.pending && !c.audio && !c.done) {
      row.appendChild(el("div", "kb-p-ct-hint", "Gemini đang đọc câu này…"));
      return row;
    }
    if (!c.audio && !c.done) {
      // không có giọng đọc: không chép chính tả được (câu đang nằm ngay trong bài)
      row.appendChild(el("div", "kb-p-ct-hint", "Câu này chưa có giọng đọc."));
      return row;
    }
    const latin = !!c.lang && c.lang !== "ja";       // 1.17: câu / từ tiếng Anh (hoặc ngôn ngữ khác); 1.33: zh / ko
    const xx = c.lang === "zh" || c.lang === "ko";
    if (c.kana_ok === false && !latin) {          // 1.36.7: gõ kana vẫn nhận, chỉ không soát được cách đọc
      row.appendChild(el("div", "kb-p-ct-hint", "Câu này không có furigana: chỗ nào gõ kana thì tự so lại nhé."));
    }
    const line = el("div", "kb-p-ct-line");
    const inp = el("input", "kb-p-in");
    inp.type = "text";
    inp.lang = latin ? (c.lang === "en" || c.lang === "de" || c.lang === "fr" || xx ? c.lang : "") : "ja";
    inp.autocomplete = "off";
    inp.spellcheck = false;
    inp.placeholder = (c.src === "word" ? "Gõ từ vừa nghe" : "Gõ câu vừa nghe") + (c.lang === "zh" ? " bằng chữ Hán (bộ gõ pinyin)"
      : c.lang === "ko" ? " bằng chữ Hàn (bộ gõ Hangul)" : c.lang === "de" ? " (ä = ae, ß = ss, hoa thường không tính)"
        : c.lang === "fr" ? " (không dấu cũng được, hoa thường không tính)" : latin ? " (hoa thường, dấu câu không tính)"
          : c.src === "word" ? "" : " (kanji, kana hay trộn đều được)");
    inp.setAttribute("aria-label", label);
    const ime = latin ? null : watchIme(inp);
    const chk = btn("kb-p-check", "Kiểm tra", null);
    line.appendChild(inp);
    line.appendChild(chk);
    row.appendChild(line);
    const fb = el("div", "kb-p-fb");
    const ans = el("div", "kb-p-ans");
    ans.lang = latin ? inp.lang : "ja";
    row.appendChild(fb);
    row.appendChild(ans);
    function check() {
      const raw = inp.value.trim();
      if (!raw) { fb.className = "kb-p-fb is-bad"; fb.textContent = "Gõ câu bạn nghe được trước đã."; inp.focus(); return; }
      const id = isDaily ? key.id : "ct" + i;
      if (busy[id]) { return; }
      busy[id] = true;
      fb.className = "kb-p-fb";
      fb.textContent = "Đang chấm…";
      const p = isDaily ? { id: key.id, v: variants(raw, latin) } : { d: key.d, i: i, v: variants(raw, latin) };
      const pairs = ime ? ime(raw) : [];
      if (pairs.length) { p.k = pairs; }
      H.send((isDaily ? "dict:check:" : "paper:ct:") + JSON.stringify(p));
    }
    chk.addEventListener("click", check);
    inp.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && !e.isComposing) { e.preventDefault(); check(); }
      if (e.key !== "Escape") { e.stopPropagation(); }   // Esc vẫn đóng bảng như mọi chỗ khác
    });
    inp.addEventListener("input", () => { if (fb.classList.contains("is-bad")) { fb.textContent = ""; fb.className = "kb-p-fb"; } });
    if (c.done) { markDict(row, { ok: null, cau: c.cau, meaning: c.meaning, prev: c.first }); }
    return row;
  }
  function markDict(row, res) {
    const fb = row.querySelector(".kb-p-fb"), ans = row.querySelector(".kb-p-ans");
    ans.textContent = "";
    if (res.ok === null) {
      fb.className = "kb-p-fb is-ok";
      fb.textContent = res.prev ? "Đã chép đúng." : "Đã làm. Chép lại để luyện thêm (không tính xu).";
    } else if (res.ok) {
      fb.className = "kb-p-fb is-ok";
      // 1.36.7: nghe đúng nhưng chọn chữ khác câu gốc (箸 / 橋, 下さい / ください), hoặc gõ kana ở chữ Hán không có furigana
      fb.textContent = "Đúng rồi" + (res.gained ? " +" + kbXu(res.gained) + " xu" : "") + "." +
        (res.loose ? " So lại cách đọc chữ Hán nhé:" : res.khac ? " Câu gốc viết là:" : "");
    } else {
      fb.className = "kb-p-fb is-bad";
      fb.textContent = "Chưa đúng. Câu đúng là:";
    }
    const g = res.grade;
    if (g && g.marks && g.marks.length && res.ok === false) {
      // 1.33: tiếng Trung chấm từng chữ, tiếng Hàn từng cụm — tô xanh / hồng chỗ đúng / chưa đúng
      fb.textContent = "Gần đúng — " + g.right + "/" + g.total + (res.lang === "ko" ? " cụm" : " chữ") + ". Câu đúng là:";
      const line = el("div", "kb-p-ans-g");
      line.lang = res.lang;
      g.marks.forEach((m, k) => {
        if (k && res.lang === "ko") { line.appendChild(document.createTextNode(" ")); }
        line.appendChild(el("span", m[1] ? "kb-p-g-ok" : "kb-p-g-bad", m[0]));
      });
      ans.appendChild(line);
    } else if (res.cau) { ans.appendChild(md(res.cau, null)); }
    if (g && g.spacing && res.ok) { fb.textContent += " (khác chỗ cách chữ)"; }
    if (res.meaning) { const m = el("div", "kb-p-ans-m", res.meaning); m.lang = "vi"; ans.appendChild(m); }
    if (res.ok === false) {
      const note = el("div", "kb-p-ans-m", (g && g.marks ? "Xanh: đúng · hồng: chưa đúng. " : "") + "Câu này sẽ quay lại để ôn sau 1 ngày.");
      note.lang = "vi";
      ans.appendChild(note);
    }
  }

  // ---------------------------------------------------------------------
  // Chép chính tả hằng ngày
  // ---------------------------------------------------------------------
  function onDaily(v) {
    daily = v;
    if (isOpen && tab === "dict") { showDaily(); }
  }
  // 1.36.7: giọng đọc vừa xong → chỉ thay dòng đang chờ (trước: vẽ lại cả lượt, mất chữ đang gõ ở câu khác)
  function showDaily() {
    const v = daily, st = stage(), rows = Array.prototype.map.call(st.querySelectorAll(".kb-p-ct"), (r) => r.getAttribute("data-ct"));
    const on = !!st.querySelector(".kb-p-dhead");
    if (!on || !rows.length) { heldDraw = null; defaultInfo(); furiButton(); drawDaily(); return; }
    if (rows.length === v.items.length && v.items.every((c, i) => c.id === rows[i])) {
      patchRows(st, v.items, (c) => c.id, (c, i) => drawDictRow(c, i, { id: c.id }, (i + 1) + ". " + c.label));
      const old = st.querySelector(".kb-p-note"), note = waitNote(v);
      if (old && note) { st.replaceChild(note, old); } else if (old) { st.removeChild(old); } else if (note) { st.insertBefore(note, st.querySelector(".kb-p-ct")); }
      const det = st.querySelector(".kb-p-dhint");
      if (det) { st.removeChild(det); }
      dailyHint(v, st);
      updateCoins(v.coins);
      return;
    }
    if (holdDraw(() => { if (isOpen && tab === "dict" && daily) { showDaily(); } })) { return; }
    keepTyped(drawDaily);
  }
  function waitNote(v) {
    return v.voicing && v.pending
      ? GardenIcons.fill(el("div", "kb-p-note"), "[i:hourglass] Gemini đang đọc " + v.pending + " câu — làm câu khác trước nhé.") : null;
  }
  function dailyHint(v, st) {
    if (!v.hint || !v.hint.length) { return; }
    const det = el("details", "kb-p-dhint");
    det.appendChild(el("summary", null, "Có câu chưa nghe được"));
    v.hint.forEach((h) => det.appendChild(GardenIcons.fill(el("p", "kb-p-hint"), h)));
    st.appendChild(det);
  }
  function drawDaily() {
    const v = daily, st = stage();
    st.textContent = "";
    const head = el("div", "kb-p-dhead");
    const dl = dictLang();                          // 1.33: 听写 / 받아쓰기
    const dn = el("div", "kb-p-name kb-p-name-s", dl === "zh" ? "听写" : dl === "ko" ? "받아쓰기" : dl === "de" ? "Diktat"
      : dl === "fr" ? "Dictée" : "書き取り");
    dn.lang = dl === "zh" || dl === "ko" || dl === "de" || dl === "fr" ? dl : "ja";
    head.appendChild(dn);
    const meta = el("div", "kb-p-dmeta");
    meta.appendChild(el("div", "kb-p-dcount", "Hôm nay " + v.done + "/" + v.total + " câu" + (v.complete ? " ✓" : "")));
    meta.appendChild(el("div", "kb-p-reward", "Đúng ngay lần đầu +" + kbXu(v.reward.each) + " xu mỗi câu · làm hết +" + kbXu(v.reward.bonus) + " xu" +
      (v.queue ? " · " + v.queue + " câu đang chờ ôn" : "")));
    head.appendChild(meta);
    st.appendChild(head);
    if (!v.items.length) {
      const box = el("div", "kb-p-empty");
      box.appendChild(el("div", "kb-p-empty-h", "Chưa có câu nào để chép"));
      const hint = v.hint && v.hint.length ? v.hint : ["Lượt chép lấy câu từ báo và câu ví dụ có audio của deck đang xem."];
      hint.forEach((h) => box.appendChild(GardenIcons.fill(el("p", "kb-p-hint"), h)));
      const acts = el("div", "kb-p-acts");
      acts.appendChild(btn("kb-p-go", "Nguồn báo", () => setTab("src")));
      box.appendChild(acts);
      st.appendChild(box);
      updateCoins(v.coins);
      return;
    }
    const note = waitNote(v);
    if (note) { st.appendChild(note); }
    v.items.forEach((c, i) => st.appendChild(drawDictRow(c, i, { id: c.id }, (i + 1) + ". " + c.label)));
    dailyHint(v, st);
    updateCoins(v.coins);
    const first = st.querySelector(".kb-p-in");
    if (first) {
      setTimeout(() => {
        const a = document.activeElement;       // 1.36.7: đang gõ dở ở câu khác thì để yên
        if (a && a.classList && a.classList.contains("kb-p-in")) { return; }
        try { first.focus(); } catch (e) { /* bỏ qua */ }
      }, 30);
    }
  }

  // ---------------------------------------------------------------------
  // Kết quả từ Python
  // ---------------------------------------------------------------------
  function updateCoins(n) { const c = $("kb-p-coins"); if (c) { c.textContent = String(n || 0); } }

  function onResult(res) {
    if (res.wallet && H.setWallet) { H.setWallet(res.wallet); }
    if (res.summary && H.setSummary) { H.setSummary(res.summary); }
    if (res.quests && H.questResult) { H.questResult(res.quests); }
    if (res.gained) { sfx("coin"); } else if (res.ok) { sfx("good"); } else { sfx("again"); }
    if (res.bonus) {
      if (typeof GardenFX !== "undefined" && GardenFX.say) {
        GardenFX.say(res.kind === "dict" ? "書き取り完了！ Xong lượt chép +" + kbXu(res.bonus) + " xu" : "できた！ Đọc xong số báo! +" + kbXu(res.bonus) + " xu", 2600);     // 1.33.3: như "Xong nhiệm vụ"
      }
      if (typeof GardenFX !== "undefined" && GardenFX.mood) { GardenFX.mood("star", 1800); }
    }
    if (res.kind === "q") {
      busy["q" + res.i] = false;
      if (!issue || refOf(issue) !== (res.ref || res.date)) { return; }
      issue.coins = (issue.coins || 0) + (res.gained || 0);
      updateCoins(issue.coins);
      const box = document.querySelector('.kb-p-q[data-q="' + res.i + '"]');
      if (box) { markQuestion(box, res); }
      if (res.first && issue.cau_hoi[res.i]) { issue.cau_hoi[res.i].done = true; issue.cau_hoi[res.i].first = res.ok ? 1 : 0; issue.cau_hoi[res.i].dung = res.dung; issue.cau_hoi[res.i].giai_thich = res.giai_thich; }
    } else if (res.kind === "ct") {
      busy["ct" + res.i] = false;
      if (!issue || refOf(issue) !== (res.ref || res.date)) { return; }
      issue.coins = (issue.coins || 0) + (res.gained || 0);
      updateCoins(issue.coins);
      const row = document.querySelector('.kb-p-practice .kb-p-ct[data-ct="' + res.i + '"]');
      if (row) { markDict(row, res); }
    } else if (res.kind === "dict") {
      busy[res.id] = false;
      if (!daily) { return; }
      daily.coins = (daily.coins || 0) + (res.gained || 0);
      daily.done = res.done;
      daily.complete = res.complete;
      updateCoins(daily.coins);
      const rows = document.querySelectorAll(".kb-p-ct");
      Array.prototype.forEach.call(rows, (row) => { if (row.getAttribute("data-ct") === res.id) { markDict(row, res); } });
      const cnt = document.querySelector(".kb-p-dcount");
      if (cnt) { cnt.textContent = "Hôm nay " + res.done + "/" + res.total + " câu" + (res.complete ? " ✓" : ""); }
    }
  }

  function onError(msg) {
    busy = {};
    sfx("again");
    setInfo(String(msg || "Có lỗi."), "bad");
    Array.prototype.forEach.call(document.querySelectorAll(".kb-p-fb"), (f) => { if (f.textContent === "Đang chấm…") { f.textContent = ""; } });
  }

  function onKey(e) {
    if (!isOpen) { return; }
    if (e.key === "Escape") { if (e.defaultPrevented) { return; } e.preventDefault(); close(); return; }     // 1.35.5 (audit #08)
    const tag = (e.target && e.target.tagName) || "";
    if (tag === "INPUT" || tag === "SELECT" || tag === "TEXTAREA") { return; }
    if ((e.key === "Enter" || e.key === " ") && e.target && e.target.classList && e.target.classList.contains("kb-p-w")) {
      e.preventDefault();
      showWord(e.target.getAttribute("data-k"));
    }
  }

  return {
    init: function (helpers) {
      H = helpers;
      document.addEventListener("keydown", onKey);
      $("kb-p-exit").addEventListener("click", close);
      Array.prototype.forEach.call(document.querySelectorAll(".kb-p-tab"), (b) => {
        b.addEventListener("click", () => { if (b.getAttribute("data-ptab") === "issue") { wantDate = null; issue = null; } setTab(b.getAttribute("data-ptab")); });
      });
      $("kb-p-dich").addEventListener("click", onDichClick);
      $("kb-p-furi").addEventListener("click", (e) => {
        const p = $("kb-paper");
        p.classList.toggle("kb-p-nofuri");
        const word = /pinyin/.test(e.currentTarget.textContent) ? "pinyin" : "furigana";
        e.currentTarget.textContent = (p.classList.contains("kb-p-nofuri") ? "Hiện " : "Ẩn ") + word;
        fitTop();
      });
      window.addEventListener("resize", fitTop);
      window.addEventListener("kb-ui-change", fitTop);       // nút Ẩn vườn ↔ Hiện vườn đổi bề rộng
      if (typeof GardenLang !== "undefined" && GardenLang.onChange) { GardenLang.onChange(fitTop); }   // tiêu đề đổi tiếng
      stage().addEventListener("click", (e) => {
        const w = e.target.closest ? e.target.closest(".kb-p-w") : null;
        if (w) { showWord(w.getAttribute("data-k")); }
      });
    },
    open: open,
    close: close,
    isOpen: function () { return isOpen; },
    index: onIndex,
    issue: onIssue,
    daily: onDaily,
    result: onResult,
    error: onError,
    aiStatus: onAiStatus,
    aiProgress: onAiProgress,
    // cho test
    _state: function () { return { tab: tab, issue: issue && issue.date, lang: paperLang(), issueLang: issue && issue.lang, daily: daily && daily.items.length, selected: selectedKey, ai: aiView, index: index }; },
    _md: function (t) { const d = el("div"); d.appendChild(md(t, null)); return d.innerHTML; },
    _plain: plain
  };
})();
