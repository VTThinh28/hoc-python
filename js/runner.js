/* Học Python: quản lý luồng chạy Python. Giao diện gọi HP.runner.run(...) và nhận kết quả.
   Chương trình chạy quá lâu (vòng lặp vô hạn) thì luồng bị tắt rồi mở lại. */
"use strict";
window.HP = window.HP || {};

HP.runner = (function () {
  var worker = null;
  var ready = null;
  var seq = 0;
  var pending = new Map();
  var status = "idle"; // idle | loading | ready | failed
  var BOOT_LIMIT = 90000;
  var watchers = [];

  function setStatus(s) {
    status = s;
    watchers.forEach(function (fn) {
      try { fn(s); } catch (e) { /* bỏ qua lỗi của người nghe */ }
    });
  }

  function start() {
    if (worker) return ready;
    setStatus("loading");
    var w = new Worker("js/pyworker.js", { type: "module" });
    worker = w;
    ready = new Promise(function (resolve, reject) {
      // Tải quá lâu (mạng rớt giữa chừng) thì báo lỗi thay vì để người học chờ mãi. Lần chạy sau sẽ tải lại.
      var bootTimer = setTimeout(function () {
        if (worker === w && status === "loading") { fail(w, "hết thời gian chờ"); reject(new Error("hết thời gian chờ")); }
      }, BOOT_LIMIT);
      w.onmessage = function (ev) {
        var m = ev.data || {};
        if (m.type === "ready") { clearTimeout(bootTimer); setStatus("ready"); resolve(m.version); }
        else if (m.type === "fail") { clearTimeout(bootTimer); fail(w, m.error); reject(new Error(m.error)); }
        else if (m.type === "result") {
          var p = pending.get(m.id);
          if (p) { pending.delete(m.id); clearTimeout(p.timer); p.resolve(m.result); }
        }
      };
      w.onerror = function (ev) {
        var msg = (ev && ev.message) || "Không tải được Python";
        clearTimeout(bootTimer);
        fail(w, msg);
        reject(new Error(msg));
      };
    });
    ready.catch(function () {});
    return ready;
  }

  function fail(w, msg) {
    if (worker !== w) return;
    try { w.terminate(); } catch (e) { /* đã tắt */ }
    worker = null;
    ready = null;
    var booting = status === "loading";
    setStatus("failed");
    flush({ status: "error", out: "", err: { type: booting ? "KhongTai" : "LoiHeThong", msg: msg, line: null, text: "" } });
  }

  function flush(result) {
    pending.forEach(function (p) { clearTimeout(p.timer); p.resolve(result); });
    pending.clear();
  }

  /* Tắt luồng đang chạy (người học bấm Dừng hoặc hết giờ), rồi khởi động lại sẵn cho lần sau. */
  function stop(reason) {
    if (!worker) return;
    try { worker.terminate(); } catch (e) { /* đã tắt */ }
    worker = null;
    ready = null;
    flush({ status: reason || "stopped", out: "" });
    setStatus("idle");
    start();
  }

  /* opts: {code, stdin, post, setup, seed, echo, cap}; timeout tính bằng mili giây. */
  function run(opts, timeout) {
    var limit = timeout || 10000;
    return start().then(function () {
      return new Promise(function (resolve) {
        var id = ++seq;
        var timer = setTimeout(function () {
          if (pending.has(id)) stop("timeout");
        }, limit);
        pending.set(id, { resolve: resolve, timer: timer });
        var msg = { type: "run", id: id };
        for (var k in opts) msg[k] = opts[k];
        worker.postMessage(msg);
      });
    }, function (e) {
      return { status: "error", out: "", err: { type: "KhongTai", msg: String((e && e.message) || e), line: null, text: "" } };
    });
  }

  return {
    start: start,
    run: run,
    stop: stop,
    status: function () { return status; },
    watch: function (fn) { watchers.push(fn); }
  };
})();
