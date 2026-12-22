/* Học Python: lưu tiến độ học trên máy (localStorage), tính chuỗi ngày học, điểm và lịch ôn tập ngắt quãng. */
"use strict";
window.HP = window.HP || {};

HP.store = (function () {
  var KEY = "hocpython.v1";
  var GAPS = [1, 3, 7, 14, 30, 60]; // số ngày chờ trước lần ôn kế tiếp, theo từng hộp
  var listeners = [];
  var state = fresh();

  function fresh() {
    return {
      v: 1,
      ex: {},        // id bài tập -> {ok: đúng ngay lần đầu, n: số lần làm, t: lúc làm}
      lessons: {},   // id bài học -> {t, score: điểm trên 10}
      extras: {},    // id bài học -> {t, score}: phần luyện thêm của bài đã làm xong
      srs: {},       // id bài tập -> {b: hộp 1..6, d: ngày đến hạn, t}
      days: {},      // "2026-12-21" -> điểm kinh nghiệm trong ngày
      snippets: [],  // đoạn mã lưu ở Sân chơi: {id, name, code, t}
      gone: {},      // id đoạn mã đã xóa -> lúc xóa
      set: { theme: "auto", size: 15, goal: 50, t: 0 },
      drafts: {},    // id bài tập -> mã đang viết dở (chỉ lưu trên máy này)
      pos: null,     // bài đang học dở (chỉ lưu trên máy này)
      guide: 0,      // lúc mở mục "Bắt đầu ở đây" lần đầu (chỉ lưu trên máy này)
      t: 0
    };
  }

  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      if (raw) {
        var saved = JSON.parse(raw);
        var base = fresh();
        for (var k in base) if (saved[k] !== undefined && saved[k] !== null) base[k] = saved[k];
        base.set = Object.assign(fresh().set, base.set);
        state = base;
      }
    } catch (e) { /* không đọc được thì bắt đầu mới */ }
    return state;
  }

  function persist() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* bộ nhớ đầy hoặc bị chặn */ }
  }

  function save(quiet) {
    state.t = Date.now();
    persist();
    if (!quiet) listeners.forEach(function (fn) { try { fn(state); } catch (e) { /* bỏ qua */ } });
  }

  function pad(n) { return n < 10 ? "0" + n : "" + n; }
  function dayKey(d) { d = d || new Date(); return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
  function dayNum(d) { d = d || new Date(); return Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 86400000); }

  function addXP(n) {
    var k = dayKey();
    state.days[k] = (state.days[k] || 0) + n;
  }
  function xpToday() { return state.days[dayKey()] || 0; }
  function xpTotal() { var s = 0; for (var k in state.days) s += state.days[k]; return s; }

  /* Chuỗi ngày học liên tiếp, tính đến hôm nay (hoặc hôm qua nếu hôm nay chưa học). */
  function streak() {
    var d = new Date();
    if (!state.days[dayKey(d)]) d.setDate(d.getDate() - 1);
    var n = 0;
    while (state.days[dayKey(d)]) { n++; d.setDate(d.getDate() - 1); }
    return n;
  }

  /* Bảy ngày gần nhất, cũ trước mới sau: [{label, on, now}] */
  function week() {
    var names = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"];
    var out = [];
    for (var i = 6; i >= 0; i--) {
      var d = new Date();
      d.setDate(d.getDate() - i);
      out.push({ label: names[d.getDay()], on: !!state.days[dayKey(d)], now: i === 0 });
    }
    return out;
  }

  /* Ghi nhận một bài tập đã làm xong. Trả về số điểm được cộng. */
  function solved(id, firstTry) {
    var old = state.ex[id];
    var xp = old ? 2 : (firstTry ? 10 : 5);
    state.ex[id] = { ok: firstTry ? 1 : 0, n: (old ? old.n : 0) + 1, t: Date.now() };
    addXP(xp);
    save();
    return xp;
  }

  function lessonDone(id, score, exerciseIds) {
    var first = !state.lessons[id];
    var best = first ? score : Math.max(score, state.lessons[id].score || 0);
    state.lessons[id] = { t: Date.now(), score: best };
    var xp = first ? 20 : 5;
    addXP(xp);
    var today = dayNum();
    exerciseIds.forEach(function (ex) {
      if (!state.srs[ex]) state.srs[ex] = { b: 1, d: today + GAPS[0], t: Date.now() };
    });
    state.pos = null;
    save();
    return xp;
  }

  /* Làm xong phần luyện thêm của một bài: ghi điểm cao nhất, đưa các câu vào lịch ôn. */
  function extraDone(id, score, exerciseIds) {
    var first = !state.extras[id];
    state.extras[id] = { t: Date.now(), score: first ? score : Math.max(score, state.extras[id].score || 0) };
    var xp = first ? 10 : 2;
    addXP(xp);
    var today = dayNum();
    exerciseIds.forEach(function (ex) {
      if (!state.srs[ex]) state.srs[ex] = { b: 1, d: today + GAPS[0], t: Date.now() };
    });
    save();
    return xp;
  }

  function reviewed(id, correct) {
    var s = state.srs[id] || { b: 0 };
    var b = correct ? Math.min((s.b || 0) + 1, GAPS.length) : 1;
    state.srs[id] = { b: b, d: dayNum() + GAPS[b - 1], t: Date.now() };
    addXP(correct ? 4 : 1);
    save();
  }

  function due() {
    var today = dayNum();
    var ids = [];
    for (var id in state.srs) if (state.srs[id].d <= today) ids.push(id);
    return ids;
  }

  function boxes() {
    var r = { fresh: 0, mid: 0, old: 0 };
    for (var id in state.srs) {
      var b = state.srs[id].b;
      if (b <= 2) r.fresh++; else if (b <= 4) r.mid++; else r.old++;
    }
    return r;
  }

  /* ----- chuyển tiến độ giữa các máy ----- */
  function shareable(s) {
    return { v: 1, ex: s.ex, lessons: s.lessons, extras: s.extras, srs: s.srs, days: s.days, snippets: s.snippets, gone: s.gone, set: s.set, t: s.t };
  }

  function newer(a, b) { return (a && a.t || 0) >= (b && b.t || 0) ? a : b; }

  function mergeMap(mine, theirs) {
    var out = {};
    var k;
    for (k in mine) out[k] = mine[k];
    for (k in theirs) out[k] = out[k] ? newer(out[k], theirs[k]) : theirs[k];
    return out;
  }

  /* Gộp tiến độ từ máy khác vào máy này: mỗi mục giữ bản mới hơn, điểm từng ngày lấy số lớn hơn. */
  function merge(other) {
    if (!other || other.v !== 1) return false;
    state.ex = mergeMap(state.ex, other.ex || {});
    state.lessons = mergeMap(state.lessons, other.lessons || {});
    state.extras = mergeMap(state.extras, other.extras || {});
    state.srs = mergeMap(state.srs, other.srs || {});
    var k;
    for (k in other.days || {}) state.days[k] = Math.max(state.days[k] || 0, other.days[k] || 0);
    for (k in other.gone || {}) state.gone[k] = Math.max(state.gone[k] || 0, other.gone[k]);
    var byId = {};
    state.snippets.concat(other.snippets || []).forEach(function (s) {
      if (s && s.id) byId[s.id] = byId[s.id] ? newer(byId[s.id], s) : s;
    });
    state.snippets = Object.keys(byId).map(function (id) { return byId[id]; })
      .filter(function (s) { return !(state.gone[s.id] >= s.t); })
      .sort(function (a, b) { return b.t - a.t; });
    if (other.set && (other.set.t || 0) > (state.set.t || 0)) state.set = Object.assign(fresh().set, other.set);
    persist();
    return true;
  }

  function exportCode() {
    var json = JSON.stringify(shareable(state));
    var bytes = new TextEncoder().encode(json);
    var bin = "";
    for (var i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return "HP1:" + btoa(bin);
  }

  function importCode(code) {
    code = (code || "").trim();
    if (code.indexOf("HP1:") !== 0) return false;
    try {
      var bin = atob(code.slice(4).replace(/\s+/g, ""));
      var bytes = new Uint8Array(bin.length);
      for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      var ok = merge(JSON.parse(new TextDecoder().decode(bytes)));
      if (ok) save();
      return ok;
    } catch (e) { return false; }
  }

  function reset() { var seen = state.guide; state = fresh(); state.guide = seen; save(); }

  return {
    load: load, save: save, get: function () { return state; },
    watch: function (fn) { listeners.push(fn); },
    xpToday: xpToday, xpTotal: xpTotal, streak: streak, week: week,
    solved: solved, lessonDone: lessonDone, extraDone: extraDone, reviewed: reviewed, due: due, boxes: boxes,
    shareable: function () { return shareable(state); }, merge: merge,
    exportCode: exportCode, importCode: importCode, reset: reset, dayNum: dayNum
  };
})();
