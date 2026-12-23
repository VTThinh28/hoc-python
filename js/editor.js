/* Học Python: tô màu mã Python và ô soạn mã nhẹ, gõ tốt trên điện thoại
   (ô textarea thật nằm trên một lớp chữ đã tô màu). */
"use strict";
window.HP = window.HP || {};

HP.esc = function (s) {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
};

HP.highlight = (function () {
  var KW = "False|None|True|and|as|assert|break|class|continue|def|del|elif|else|except|finally|for|from|global|if|import|in|is|lambda|not|or|pass|raise|return|try|while|with|yield";
  var BI = "print|input|int|float|str|bool|len|range|type|round|abs|sum|min|max|sorted|list|dict|set|tuple|open|enumerate|zip|map|filter|isinstance|reversed|any|all|divmod|pow";
  var RE = new RegExp(
    "(#[^\\n]*)" +
    "|((?:[fFrRbB]{1,2})?(?:\"\"\"[\\s\\S]*?(?:\"\"\"|$)|'''[\\s\\S]*?(?:'''|$)|\"(?:\\\\.|[^\"\\\\\\n])*\"?|'(?:\\\\.|[^'\\\\\\n])*'?))" +
    "|\\b(\\d+(?:\\.\\d+)?)\\b" +
    "|\\b(" + KW + ")\\b" +
    "|\\b(" + BI + ")\\b(?=\\s*\\()" +
    "|\\b([A-Za-z_]\\w*)(?=\\s*\\()",
    "g"
  );
  var CLS = ["", "tk-c", "tk-s", "tk-n", "tk-k", "tk-b", "tk-f"];
  return function (code) {
    var out = "";
    var last = 0;
    var m;
    RE.lastIndex = 0;
    while ((m = RE.exec(code))) {
      if (m[0] === "") { RE.lastIndex++; continue; }
      out += HP.esc(code.slice(last, m.index));
      var g = 1;
      while (g < 7 && m[g] === undefined) g++;
      out += '<span class="' + CLS[g] + '">' + HP.esc(m[0]) + "</span>";
      last = m.index + m[0].length;
    }
    return out + HP.esc(code.slice(last));
  };
})();

/* Tô màu mọi <pre data-py> bên trong một phần tử. */
HP.paint = function (root) {
  root.querySelectorAll("pre[data-py]").forEach(function (pre) {
    if (pre.dataset.done) return;
    pre.innerHTML = HP.highlight(pre.textContent);
    pre.dataset.done = "1";
  });
};

HP.editor = function (host, opts) {
  opts = opts || {};
  host.innerHTML =
    '<div class="edbar"><div class="keys" aria-label="Phím gõ nhanh"' + (opts.keys === false ? " hidden" : "") + "></div>" +
    '<button type="button" class="btn small edclear">Xóa hết</button></div>' +
    '<div class="ed"><div class="ed-gutter" aria-hidden="true">1</div><div class="ed-scroll"><div class="ed-inner">' +
    '<pre class="ed-hl" aria-hidden="true"></pre>' +
    '<textarea class="ed-ta" spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off" aria-label="' +
    HP.esc(opts.label || "Ô viết mã Python") + '"></textarea></div></div></div>';
  var ta = host.querySelector("textarea");
  var hl = host.querySelector(".ed-hl");
  var gutter = host.querySelector(".ed-gutter");
  var keys = host.querySelector(".keys");
  var clearBtn = host.querySelector(".edclear");
  var badLine = 0;
  var erased = "";
  if (opts.id) ta.id = opts.id;
  hl.style.setProperty("--min-lines", opts.minLines || 3);

  function render() {
    var v = ta.value;
    hl.innerHTML = HP.highlight(v) + (v.slice(-1) === "\n" || v === "" ? " " : "");
    var n = v.split("\n").length;
    var g = "";
    for (var i = 1; i <= n; i++) g += (i === badLine ? '<span class="bad">' + i + "</span>" : i) + "\n";
    gutter.innerHTML = g;
    /* Ô trống vì vừa bấm Xóa hết thì nút đổi thành Lấy lại; gõ chữ mới vào là trở về Xóa hết. */
    clearBtn.textContent = v === "" && erased ? "Lấy lại" : "Xóa hết";
    clearBtn.title = v === "" && erased ? "Lấy lại phần mã vừa xóa" : "Xóa hết chữ trong khung để gõ lại từ đầu";
    clearBtn.disabled = v === "" && !erased;
  }

  function insert(text) {
    ta.focus();
    var ok = false;
    try { ok = document.execCommand("insertText", false, text); } catch (e) { ok = false; }
    if (!ok) {
      var s = ta.selectionStart;
      ta.setRangeText(text, s, ta.selectionEnd, "end");
      ta.dispatchEvent(new Event("input", { bubbles: true }));
    }
  }

  /* Xóa qua lệnh soạn thảo của trình duyệt để Ctrl+Z vẫn dùng được và bàn phím điện thoại không bị lệch chữ. */
  function clearAll() {
    var old = ta.value;
    if (old === "") {
      var back = erased;
      erased = "";
      insert(back);
      return;
    }
    erased = old.trim() ? old : "";
    ta.focus();
    ta.select();
    try { document.execCommand("delete"); } catch (e) { /* trình duyệt cũ */ }
    if (ta.value !== "") {
      ta.value = "";
      ta.dispatchEvent(new Event("input", { bubbles: true }));
    }
    host.querySelector(".ed-scroll").scrollLeft = 0;
  }

  function lineStart(pos) { return ta.value.lastIndexOf("\n", pos - 1) + 1; }

  function newline() {
    var pos = ta.selectionStart;
    var line = ta.value.slice(lineStart(pos), pos);
    var indent = (line.match(/^ */) || [""])[0];
    if (/:\s*(#.*)?$/.test(line)) indent += "    ";
    insert("\n" + indent);
  }

  function dedent() {
    var pos = ta.selectionStart;
    var start = lineStart(pos);
    var lead = (ta.value.slice(start).match(/^ */) || [""])[0].length;
    var cut = Math.min(4, lead);
    if (!cut) return;
    ta.setSelectionRange(start, start + cut);
    insert("");
    ta.setSelectionRange(Math.max(start, pos - cut), Math.max(start, pos - cut));
  }

  ta.addEventListener("keydown", function (e) {
    if (e.isComposing) return;
    if (e.key === "Tab") {
      e.preventDefault();
      if (e.shiftKey) dedent(); else insert("    ");
    } else if (e.key === "Enter" && !e.ctrlKey && !e.metaKey) {
      e.preventDefault();
      newline();
    } else if (e.key === "Enter" && (e.ctrlKey || e.metaKey) && opts.onRun) {
      e.preventDefault();
      opts.onRun();
    } else if (e.key === "Backspace" && ta.selectionStart === ta.selectionEnd) {
      var pos = ta.selectionStart;
      var before = ta.value.slice(lineStart(pos), pos);
      if (before.length >= 4 && /^ +$/.test(before) && before.length % 4 === 0) {
        e.preventDefault();
        ta.setSelectionRange(pos - 4, pos);
        insert("");
      }
    }
  });
  /* Bàn phím điện thoại thường không báo phím Enter qua keydown, nên bắt thêm ở đây. */
  ta.addEventListener("beforeinput", function (e) {
    if (e.inputType === "insertLineBreak" && !e.isComposing) {
      e.preventDefault();
      newline();
    }
  });
  ta.addEventListener("input", function () {
    badLine = 0;
    render();
    if (opts.onChange) opts.onChange(ta.value);
  });

  /* Ba hàng, mỗi hàng 9 ô: ngoặc và thụt lề; phép tính và so sánh; dấu câu. Nút Xóa hết chiếm 4 ô cuối. */
  var KEYS = [["⇥", "    ", "Thụt lề"], ["⇤", "", "Bớt lề"], ["(", "("], [")", ")"], ["[", "["], ["]", "]"], ["{", "{"], ["}", "}"], [":", ":"],
    ["=", "="], ["+", "+"], ["-", "-"], ["*", "*"], ["/", "/"], ["%", "%"], ["<", "<"], [">", ">"], ["#", "#"],
    ['"', '"'], ["'", "'"], [",", ","], [".", "."], ["_", "_"]];
  KEYS.forEach(function (k, i) {
    var b = document.createElement("button");
    b.type = "button";
    b.textContent = k[0];
    if (k[2]) { b.setAttribute("aria-label", k[2]); b.title = k[2]; }
    b.addEventListener("pointerdown", function (e) { e.preventDefault(); });
    b.addEventListener("click", function () { if (i === 1) dedent(); else insert(k[1]); });
    keys.appendChild(b);
  });

  clearBtn.addEventListener("pointerdown", function (e) { e.preventDefault(); });
  clearBtn.addEventListener("click", clearAll);

  ta.value = opts.value || "";
  render();

  return {
    el: ta,
    clearBtn: clearBtn,
    get: function () { return ta.value; },
    set: function (v) { ta.value = v; badLine = 0; erased = ""; render(); if (opts.onChange) opts.onChange(v); },
    mark: function (line) { badLine = line || 0; render(); },
    focus: function () { ta.focus(); }
  };
};
