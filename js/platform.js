/* Học Python: những việc tùy nơi chạy app.
   - Mở từ địa chỉ web riêng (GitHub Pages): cài như app thật, chạy không cần mạng.
   - Mở trong Claude: hỏi Claude ngay trong app, tiến độ tự đồng bộ theo tài khoản, cài thành app máy tính. */
"use strict";
window.HP = window.HP || {};

HP.platform = (function () {
  var inClaude = !!(window.claude && typeof window.claude.use === "function");
  var installEvent = null;
  var desktop = null;
  var desktopState = "";
  var watchers = [];
  var WEB_URL = "https://vtthinh28.github.io/hoc-python/";

  function changed() { watchers.forEach(function (fn) { try { fn(); } catch (e) { /* bỏ qua */ } }); }

  window.addEventListener("beforeinstallprompt", function (e) { e.preventDefault(); installEvent = e; changed(); });
  window.addEventListener("appinstalled", function () { installEvent = null; changed(); });

  function standalone() {
    return (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches) || window.navigator.standalone === true;
  }

  /* "installed" | "ready" (bấm là cài) | "manual" (cài qua menu trình duyệt) | "claude-ready" | "claude-installed" | "claude" */
  function installState() {
    if (inClaude) return desktopState === "available" ? "claude-ready" : desktopState === "installed" ? "claude-installed" : "claude";
    if (standalone()) return "installed";
    return installEvent ? "ready" : "manual";
  }

  function install() {
    if (installEvent) {
      var ev = installEvent;
      installEvent = null;
      ev.prompt();
      return ev.userChoice.then(function () { changed(); });
    }
    if (desktop && desktop.install) {
      return Promise.resolve(desktopState === "installed" && desktop.install.open ? desktop.install.open() : desktop.install.request())
        .then(refreshDesktop, function () {});
    }
    return Promise.resolve();
  }

  function refreshDesktop() {
    if (!desktop || !desktop.install) return;
    return Promise.resolve(desktop.install.state()).then(function (s) { desktopState = s || ""; changed(); }, function () {});
  }

  /* "" (chưa biết) | "no" (nơi này không lưu được) | "loading" (đang tải về máy) | "ready" (dùng được khi mất mạng) */
  var offline = "";
  function checkOffline(triesLeft) {
    if (!window.caches) { offline = "no"; changed(); return; }
    caches.match("pyodide/pyodide.asm.wasm").then(function (hit) {
      var now = hit ? "ready" : "loading";
      if (now !== offline) { offline = now; changed(); }
      if (!hit && triesLeft > 0) setTimeout(function () { checkOffline(triesLeft - 1); }, 4000);
    }, function () { offline = "no"; changed(); });
  }

  function registerWorker() {
    if (inClaude || !("serviceWorker" in navigator)) { offline = "no"; return; }
    var local = location.hostname === "localhost" || location.hostname === "127.0.0.1";
    if (location.protocol !== "https:" && !local) { offline = "no"; return; }
    navigator.serviceWorker.register("sw.js").then(function () { checkOffline(60); }, function () { offline = "no"; changed(); });
  }

  /* ---------- hỏi Claude ---------- */
  function question(info) {
    var parts = ["Tôi là người mới học Python. Hãy làm gia sư kiên nhẫn, trả lời bằng tiếng Việt, ngắn gọn, dễ hiểu."];
    if (info.lesson) parts.push("Bài đang học: " + info.lesson);
    if (info.task) parts.push("Đề bài: " + info.task.trim());
    parts.push("Mã của tôi:\n```python\n" + (info.code || "").slice(0, 3000) + "\n```");
    var r = info.result;
    if (r && r.status === "error" && r.err) parts.push("Khi chạy thì gặp lỗi:\n" + (r.err.text || r.err.type + ": " + r.err.msg).slice(-900));
    else if (r && r.status === "timeout") parts.push("Khi chạy thì chương trình không dừng.");
    else if (r && r.out) parts.push("Chương trình in ra:\n" + r.out.slice(0, 600));
    parts.push(info.task
      ? "Hãy chỉ ra chỗ tôi hiểu sai và gợi ý từng bước để tôi tự sửa. Đừng viết sẵn toàn bộ lời giải."
      : "Hãy giải thích đoạn mã này chạy thế nào, và nếu có lỗi thì chỉ cho tôi cách sửa.");
    return parts.join("\n\n");
  }

  function tutor(info) {
    var host = info.host;
    var old = host.querySelector(".tutorwrap");
    if (old) old.remove();
    var wrap = HP.el("div", "stack tutorwrap");
    var box = HP.el("div", "tutor");
    wrap.appendChild(box);
    host.appendChild(wrap);
    var text = question(info);

    function fallback(note) {
      box.textContent = note;
      var row = HP.el("div", "runbar");
      var open = HP.el("a", "btn small primary", "Mở Claude với câu hỏi này");
      open.href = "https://claude.ai/new?q=" + encodeURIComponent(text);
      open.target = "_blank";
      open.rel = "noopener";
      var copy = HP.el("button", "btn small", "Chép câu hỏi");
      copy.type = "button";
      copy.addEventListener("click", function () {
        var done = function () { copy.textContent = "Đã chép"; };
        try { navigator.clipboard.writeText(text).then(done, function () { copy.textContent = "Không chép được"; }); }
        catch (e) { copy.textContent = "Không chép được"; }
      });
      row.appendChild(open);
      row.appendChild(copy);
      wrap.appendChild(row);
    }

    if (!inClaude) {
      fallback("App đã soạn sẵn câu hỏi kèm đề bài, mã của bạn và kết quả chạy. Mở Claude để hỏi, hoặc chép câu hỏi rồi dán vào Claude.");
      return;
    }
    box.textContent = "Đang hỏi Claude...";
    window.claude.use("sample").then(function (sample) {
      if (!sample) { fallback("Chưa hỏi được Claude ngay trong app. Bạn mở Claude để hỏi nhé."); return; }
      return sample(text, { onText: function (p) { if (p && p.text) box.textContent = p.text; } }).then(function (res) {
        box.textContent = (res && res.text) || "Claude chưa trả lời được. Hãy thử lại.";
      });
    }).catch(function (e) {
      fallback(e && e.code === "rate_limited" ? "Bạn hỏi hơi nhanh, chờ một lát rồi hỏi lại nhé." : "Chưa hỏi được Claude ngay trong app. Bạn mở Claude để hỏi nhé.");
    });
  }

  /* ---------- đồng bộ tiến độ theo tài khoản Claude ---------- */
  var syncInfo = "";
  function initSync() {
    if (!inClaude) return;
    Promise.all([window.claude.use("db"), window.claude.use("user")]).then(function (caps) {
      var db = caps[0], user = caps[1];
      if (!db || !user) return;
      return Promise.resolve(user.id()).then(function (id) {
        if (!id) return;
        var ref = db.doc("data/users/" + id + "/progress");
        var canWrite = false, writing = false, dirty = false, timer = null;

        function push() {
          if (!canWrite) return;
          if (writing) { dirty = true; return; }
          writing = true;
          dirty = false;
          Promise.resolve(ref.set({ json: JSON.stringify(HP.store.shareable()), t: Date.now() })).then(function () {
            syncInfo = "Đã lưu tiến độ vào tài khoản Claude.";
          }, function () {
            syncInfo = "Chưa lưu được tiến độ lên tài khoản Claude, app vẫn giữ trên máy này.";
          }).then(function () { writing = false; if (dirty) push(); changed(); });
        }

        return Promise.resolve(ref.get()).then(function (snap) {
          var cached = snap && snap.metadata && snap.metadata.fromCache;
          var remoteT = 0;
          if (snap && snap.exists) {
            var d = snap.data() || {};
            remoteT = d.t || 0;
            try { if (d.json && HP.store.merge(JSON.parse(d.json))) HP.store.save(); } catch (e) { /* dữ liệu cũ hỏng thì bỏ qua */ }
          }
          canWrite = !cached;
          syncInfo = "Tiến độ được lưu theo tài khoản Claude của bạn.";
          HP.store.watch(function () { clearTimeout(timer); timer = setTimeout(push, 2500); });
          if (canWrite && (HP.store.get().t || 0) > remoteT && Object.keys(HP.store.get().ex).length) push();
          changed();
        });
      });
    }).catch(function () {});
  }

  function init() {
    registerWorker();
    if (inClaude) {
      window.claude.use("desktop").then(function (d) { desktop = d; return refreshDesktop(); }).catch(function () {});
      initSync();
    }
  }

  return {
    inClaude: inClaude, webUrl: WEB_URL, init: init,
    installState: installState, install: install, tutor: tutor,
    syncInfo: function () { return syncInfo; },
    offlineState: function () { return offline; },
    watch: function (fn) { watchers.push(fn); }
  };
})();
