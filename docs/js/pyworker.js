/* Học Python: luồng phụ (module worker) chạy Python thật (Pyodide) để giao diện không bị đứng.
   Nhận {type:"run", id, code, stdin, post, setup, seed, cap, echo}, trả {type:"result", id, result}. */
/* Pyodide đi kèm app nằm ở ../pyodide/ (chạy được khi mất mạng). Nơi nào không có thư mục đó
   (bản mở trong Claude) thì lấy đúng phiên bản ấy từ jsDelivr. */
var LOCAL = new URL("../pyodide/", self.location.href).href;
var CDN = "https://cdn.jsdelivr.net/pyodide/v314.0.8/full/";
var run = null;

async function load() {
  try {
    var here = await import(LOCAL + "pyodide.mjs");
    return await here.loadPyodide({ indexURL: LOCAL, stdout: function () {}, stderr: function () {} });
  } catch (e) {
    var far = await import(CDN + "pyodide.mjs");
    return await far.loadPyodide({ indexURL: CDN, stdout: function () {}, stderr: function () {} });
  }
}

async function boot() {
  var py = await load();
  var src = await (await fetch(new URL("harness.py", self.location.href).href)).text();
  py.runPython(src);
  run = py.globals.get("_hp_run");
  postMessage({ type: "ready", version: py.version });
}

self.onmessage = function (ev) {
  var m = ev.data || {};
  if (m.type !== "run") return;
  var result;
  try {
    var text = run(
      m.code || "",
      JSON.stringify(m.stdin || []),
      m.post || "",
      typeof m.seed === "number" ? m.seed : undefined,
      m.cap || 60000,
      !!m.echo,
      m.setup || ""
    );
    result = JSON.parse(text);
  } catch (e) {
    result = {
      status: "error",
      out: "",
      err: { type: "LoiHeThong", msg: String(e).slice(-600), line: null, text: "" }
    };
  }
  postMessage({ type: "result", id: m.id, result: result });
};

/* Khi một tệp của Pyodide không tải được, lỗi có thể nổi lên ở chỗ khác chứ không làm boot() dừng.
   Trong lúc khởi động, coi mọi lỗi như vậy là khởi động hỏng để giao diện báo ngay cho người học. */
function bootFailed(e) {
  if (run) return;
  var why = e && (e.reason || e.error || e);
  postMessage({ type: "fail", error: String((why && why.message) || why || "không rõ") });
}
self.addEventListener("unhandledrejection", bootFailed);

boot().catch(bootFailed);
