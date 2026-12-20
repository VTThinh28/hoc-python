/* Học Python: luồng phụ (module worker) chạy Python thật (Pyodide) để giao diện không bị đứng.
   Nhận {type:"run", id, code, stdin, post, setup, seed, cap, echo}, trả {type:"result", id, result}. */
import { loadPyodide } from "../pyodide/pyodide.mjs";

var BASE = new URL("../pyodide/", self.location.href).href;
var run = null;

async function boot() {
  var py = await loadPyodide({ indexURL: BASE, stdout: function () {}, stderr: function () {} });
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

boot().catch(function (e) {
  postMessage({ type: "fail", error: String((e && e.message) || e) });
});
