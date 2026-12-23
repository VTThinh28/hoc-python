/* Học Python: vẽ từng bước của bài học (thẻ bài giảng và các loại bài tập) và ô chạy mã. */
"use strict";
window.HP = window.HP || {};

HP.el = function (tag, cls, html) {
  var e = document.createElement(tag);
  if (cls) e.className = cls;
  if (html !== undefined) e.innerHTML = html;
  return e;
};

HP.shuffle = function (arr) {
  var a = arr.slice();
  for (var i = a.length - 1; i > 0; i--) {
    var j = Math.floor(Math.random() * (i + 1));
    var t = a[i]; a[i] = a[j]; a[j] = t;
  }
  return a;
};

HP.norm = function (s) {
  var lines = String(s).replace(/\r\n/g, "\n").split("\n").map(function (l) { return l.replace(/\s+$/, ""); });
  while (lines.length && lines[lines.length - 1] === "") lines.pop();
  return lines.join("\n");
};

/* ---------- giải thích lỗi bằng tiếng Việt ---------- */
HP.explain = function (err) {
  var t = err.type, m = err.msg || "";
  if (t === "SyntaxError") {
    if (/was never closed/.test(m)) return "Có dấu ngoặc mở mà chưa đóng. Hãy đếm lại các cặp ngoặc ( ), [ ], { }.";
    if (/unterminated string/.test(m)) return "Chuỗi chưa được đóng. Chuỗi mở bằng dấu nháy nào thì phải đóng bằng đúng dấu nháy đó, trên cùng một dòng.";
    if (/expected ':'/.test(m)) return "Thiếu dấu hai chấm : ở cuối dòng. Các dòng if, elif, else, for, while, def đều kết thúc bằng dấu hai chấm.";
    if (/Missing parentheses/.test(m)) return "Lệnh print phải có ngoặc tròn: print(...).";
    if (/invalid character/.test(m)) return "Có ký tự lạ trong mã, thường là dấu nháy cong “ ” hoặc dấu phẩy, dấu chấm gõ bằng bộ gõ tiếng Việt. Hãy gõ lại ký tự đó.";
    if (/Maybe you meant '=='|cannot assign/.test(m)) return "Dấu = dùng để gán. Muốn so sánh bằng nhau thì dùng hai dấu: ==.";
    if (/unmatched/.test(m)) return "Có dấu ngoặc đóng bị thừa, không có ngoặc mở tương ứng.";
    if (/forgot a comma/.test(m)) return "Có thể bạn quên dấu phẩy giữa các giá trị, hoặc quên đặt chuỗi trong dấu ngoặc kép.";
    return "Lỗi cú pháp: Python không hiểu cách viết ở dòng này. Hãy kiểm tra dấu ngoặc, dấu nháy, dấu hai chấm và chính tả của từ khóa.";
  }
  if (t === "IndentationError" || t === "TabError") {
    if (/expected an indented block/.test(m)) return "Sau dòng kết thúc bằng dấu hai chấm, các lệnh bên trong phải thụt vào 4 dấu cách.";
    if (/unexpected indent/.test(m)) return "Dòng này thụt lề thừa. Các lệnh ngang hàng phải thẳng lề với nhau.";
    return "Lỗi thụt lề: các dòng trong cùng một khối phải thụt vào bằng nhau (4 dấu cách).";
  }
  if (t === "NameError") return "Python chưa biết cái tên này. Hãy kiểm tra chính tả và chữ hoa, chữ thường; xem biến đã được tạo ở dòng phía trên chưa; nếu đó là chữ muốn in thì phải đặt trong ngoặc kép.";
  if (t === "TypeError") {
    if (/can only concatenate str|unsupported operand/.test(m)) return "Hai giá trị khác kiểu nên không tính với nhau được, ví dụ cộng chuỗi với số. Dùng int(), float() hoặc str() để đổi về cùng kiểu.";
    if (/not callable/.test(m)) return "Bạn đang gọi một thứ không phải hàm. Có thể bạn đã đặt biến trùng tên với hàm (như print, input, sum), hoặc thiếu dấu phép tính trước ngoặc.";
    if (/missing .* required positional argument|takes .* positional argument/.test(m)) return "Gọi hàm chưa đúng số tham số. Hãy so lại với dòng def của hàm.";
    if (/not subscriptable|not iterable/.test(m)) return "Giá trị này không phải danh sách hay chuỗi nên không lấy phần tử hoặc duyệt qua được.";
    return "Sai kiểu dữ liệu: phép tính hoặc hàm này không dùng được với kiểu giá trị đang có.";
  }
  if (t === "ValueError") {
    if (/invalid literal for int/.test(m)) return "Chuỗi này không đổi được thành số nguyên. int() chỉ nhận chuỗi toàn chữ số; số có phần thập phân thì dùng float().";
    if (/could not convert string to float/.test(m)) return "Chuỗi này không đổi được thành số. Số thập phân phải viết bằng dấu chấm, ví dụ 7.5.";
    return "Giá trị đưa vào không hợp lệ đối với hàm này.";
  }
  if (t === "ZeroDivisionError") return "Không chia được cho 0. Hãy kiểm tra số chia trước khi chia.";
  if (t === "IndexError") return "Chỉ số vượt ra ngoài. Phần tử đầu có chỉ số 0, phần tử cuối có chỉ số len(...) - 1.";
  if (t === "KeyError") return "Từ điển không có khóa này. Hãy kiểm tra chính tả của khóa, hoặc dùng .get() để lấy giá trị an toàn.";
  if (t === "AttributeError") return "Kiểu dữ liệu này không có phương thức hoặc thuộc tính đó. Hãy kiểm tra chính tả sau dấu chấm.";
  if (t === "ModuleNotFoundError" || t === "ImportError") return "Không tìm thấy thư viện này trong app. App có sẵn thư viện chuẩn của Python (math, random, statistics, fractions, datetime...).";
  if (t === "RecursionError") return "Hàm tự gọi lại chính nó quá nhiều lần. Hãy kiểm tra điều kiện dừng của đệ quy.";
  if (t === "FileNotFoundError") return "Không tìm thấy tệp. Hãy kiểm tra tên tệp, hoặc tạo tệp trước khi đọc.";
  if (t === "UnboundLocalError") return "Biến được dùng trong hàm trước khi gán giá trị. Hãy truyền nó vào hàm qua tham số.";
  if (t === "QuaNhieu") return "Chương trình in ra quá nhiều nên đã bị dừng. Thường là do vòng lặp không có điểm kết thúc.";
  if (t === "KhongTai") return "App chưa tải được bộ chạy Python về máy. Hãy kiểm tra kết nối mạng rồi bấm chạy lại. Lần đầu app cần tải khoảng 13 MB, từ lần sau thì không cần mạng nữa.";
  if (t === "LoiHeThong") return "App gặp trục trặc khi chạy Python: " + m;
  return "Chương trình dừng vì gặp lỗi. Hãy đọc dòng cuối của thông báo: đó là tên lỗi và nguyên nhân.";
};

HP.errbox = function (r) {
  var box = HP.el("div", "errbox");
  if (r.status === "timeout") {
    box.innerHTML = "<strong>Chương trình chạy quá lâu nên đã bị dừng.</strong><span>Thường là do vòng lặp không bao giờ kết thúc. Hãy xem lại điều kiện của while.</span>";
    return box;
  }
  var e = r.err;
  var head = e.line ? "Lỗi ở dòng " + e.line : e.type === "KhongTai" ? "Chưa chạy được Python" : "Có lỗi";
  var last = (e.text || "").trim().split("\n").pop() || (e.type + ": " + e.msg);
  box.innerHTML = "<strong>" + head + "</strong>" +
    (e.type === "QuaNhieu" || e.type === "LoiHeThong" || e.type === "KhongTai" ? "" : '<span class="eline">' + HP.esc(last) + "</span>") +
    "<span>" + HP.esc(HP.explain(e)) + "</span>" +
    (e.text ? "<details><summary>Xem nguyên văn thông báo của Python</summary><pre>" + HP.esc(e.text) + "</pre></details>" : "");
  return box;
};

/* ---------- chạy mã có nhập liệu ----------
   Mỗi lần chương trình gọi input() mà chưa có dữ liệu, app hiện ô nhập, rồi chạy lại từ đầu
   với những gì đã nhập. Người học thấy như đang trò chuyện với chương trình. */
HP.runInto = function (out, code, opts) {
  opts = opts || {};
  var stdin = [];
  var seed = Math.floor(Math.random() * 1e9);
  var token = (out._run = (out._run || 0) + 1);
  var errHost = opts.errHost || out.parentNode;

  function clearErr() {
    var old = errHost.querySelector(":scope > .errbox");
    if (old) old.remove();
  }

  function step() {
    var slow = setTimeout(function () {
      if (out._run === token && !out.textContent) {
        out.textContent = HP.runner.status() === "ready" ? "Đang chạy..." : "Đang khởi động Python, lần đầu sẽ hơi lâu...";
      }
    }, 350);
    return HP.runner.run({ code: code, stdin: stdin, echo: true, seed: seed, setup: opts.setup || "" }, opts.timeout || 15000).then(function (r) {
      clearTimeout(slow);
      if (out._run !== token) return r;
      out.textContent = r.out || "";
      clearErr();
      try { out.scrollIntoView({ block: "nearest" }); } catch (e) { /* trình duyệt cũ */ }
      if (opts.onLine) opts.onLine(0);
      if (r.status === "input") {
        return new Promise(function (resolve) {
          var ask = HP.el("form", "ask");
          ask.innerHTML = '<input type="text" autocomplete="off" autocapitalize="off" aria-label="Nhập dữ liệu cho chương trình" placeholder="Gõ rồi bấm Nhập"><button type="submit">Nhập</button>';
          out.appendChild(ask);
          var field = ask.querySelector("input");
          if (opts.focusInput !== false) field.focus({ preventScroll: false });
          ask.addEventListener("submit", function (ev) {
            ev.preventDefault();
            stdin.push(field.value);
            out.textContent = "";
            resolve(step());
          });
        });
      }
      if (r.status === "error" || r.status === "timeout") {
        errHost.insertBefore(HP.errbox(r), out.nextSibling);
        if (opts.onLine && r.err && r.err.line) opts.onLine(r.err.line);
      } else if (r.status === "stopped") {
        out.textContent = (r.out || "") + "\n(Đã dừng)";
      } else if (!r.out) {
        out.textContent = "(Chương trình chạy xong, không in ra gì)";
      }
      return r;
    });
  }
  out.textContent = "";
  clearErr();
  return step();
};

/* Ô chạy thử trong thẻ bài giảng: sửa mã, bấm Chạy, xem kết quả. */
HP.runbox = function (host, code) {
  host.className = "runbox";
  host.innerHTML = '<div class="edhost"></div><div class="runbar"><button type="button" class="btn small primary">Chạy</button>' +
    '<button type="button" class="btn small ghost">Đặt lại</button></div><div class="console" data-empty="Kết quả hiện ở đây" aria-live="polite"></div>';
  var out = host.querySelector(".console");
  var ed = HP.editor(host.querySelector(".edhost"), {
    value: code, minLines: Math.min(code.split("\n").length, 3), label: "Mã ví dụ, sửa được", keys: false,
    onRun: run
  });
  function run() { return HP.runInto(out, ed.get(), { errHost: host, onLine: ed.mark, focusInput: true }); }
  var btns = host.querySelectorAll(".runbar button");
  ed.clearBtn.classList.add("ghost");
  host.querySelector(".runbar").appendChild(ed.clearBtn);
  host.querySelector(".edbar").hidden = true;
  btns[0].addEventListener("click", run);
  btns[1].addEventListener("click", function () { ed.set(code); out.textContent = ""; var e = host.querySelector(".errbox"); if (e) e.remove(); });
  return { run: run };
};

HP.hydrate = function (root) {
  HP.paint(root);
  root.querySelectorAll("div.runbox[data-code]").forEach(function (box) {
    var code = box.getAttribute("data-code");
    box.removeAttribute("data-code");
    HP.runbox(box, code);
  });
};

/* ---------- các loại bước ---------- */
HP.steps = {};
HP.kindName = { card: "Bài giảng", mcq: "Chọn đáp án", predict: "Đoán kết quả", fill: "Điền chỗ trống", parsons: "Xếp dòng lệnh", code: "Viết chương trình", fix: "Sửa lỗi" };

HP.steps.card = function (step, host) {
  if (step.title) host.appendChild(HP.el("h2", "", HP.esc(step.title)));
  var page = HP.el("div", "page prose", step.html);
  host.appendChild(page);
  HP.hydrate(page);
  return { exercise: false };
};

function choice(step, host, ctx, asOutput) {
  if (step.q) host.appendChild(HP.el("div", "prose", step.q));
  var codeHost = null;
  if (step.code) {
    codeHost = HP.el("div");
    codeHost.appendChild(HP.el("pre", "code", HP.highlight(step.code)));
    host.appendChild(codeHost);
  }
  if (asOutput) host.appendChild(HP.el("div", "label", "Chương trình in ra:"));
  var list = HP.el("div", "opts");
  host.appendChild(list);
  var order = HP.shuffle(step.opts.map(function (_, i) { return i; }));
  var sel = -1, locked = false;
  var btns = order.map(function (oi, pos) {
    var b = HP.el("button", "opt");
    b.type = "button";
    b.innerHTML = '<span class="key">' + "ABCDE"[pos] + "</span>" +
      (asOutput ? "<pre>" + HP.esc(step.opts[oi]) + "</pre>" : '<span class="grow">' + step.opts[oi] + "</span>");
    b.addEventListener("click", function () {
      if (locked || b.disabled) return;
      sel = pos;
      btns.forEach(function (x, i) { x.classList.toggle("sel", i === pos); });
      ctx.changed();
    });
    list.appendChild(b);
    return b;
  });
  return {
    exercise: true,
    ready: function () { return sel >= 0 && !locked; },
    check: function () {
      var b = btns[sel];
      b.classList.remove("sel");
      if (order[sel] === step.ans) {
        locked = true;
        b.classList.add("right");
        btns.forEach(function (x) { x.disabled = true; });
        if (asOutput && codeHost) {
          var more = HP.el("button", "btn small ghost", "Chạy thử và sửa đoạn mã này");
          more.type = "button";
          more.addEventListener("click", function () { codeHost.innerHTML = ""; HP.runbox(codeHost, step.code); });
          host.appendChild(more);
        }
        return Promise.resolve({ ok: true, why: step.why });
      }
      b.classList.add("wrong");
      b.disabled = true;
      sel = -1;
      return Promise.resolve({ ok: false, msg: asOutput ? "Hãy lần theo từng dòng lệnh, như thể bạn là máy tính, rồi chọn lại." : "Hãy đọc lại câu hỏi rồi chọn lại." });
    }
  };
}
HP.steps.mcq = function (step, host, ctx) { return choice(step, host, ctx, false); };
HP.steps.predict = function (step, host, ctx) { return choice(step, host, ctx, true); };

HP.steps.fill = function (step, host, ctx) {
  if (step.q) host.appendChild(HP.el("div", "prose", step.q));
  var pre = HP.el("pre", "code fillcode");
  var blanks = [];
  var filled = step.answers.map(function () { return -1; });
  var done = false;
  step.segs.forEach(function (seg) {
    if (typeof seg === "string") { pre.appendChild(document.createTextNode(seg)); return; }
    var b = HP.el("button", "blank");
    b.type = "button";
    b.setAttribute("aria-label", "Chỗ trống " + (seg + 1));
    b.addEventListener("click", function () {
      if (done || filled[seg] < 0) return;
      toks[filled[seg]].classList.remove("used");
      filled[seg] = -1;
      paint();
      ctx.changed();
    });
    blanks[seg] = b;
    pre.appendChild(b);
  });
  host.appendChild(pre);
  host.appendChild(HP.el("div", "label", "Chạm vào từ để điền, chạm vào ô đã điền để bỏ ra:"));
  var bank = HP.el("div", "bank");
  var words = HP.shuffle(step.bank);
  var toks = words.map(function (w, i) {
    var t = HP.el("button", "tok");
    t.type = "button";
    t.textContent = w;
    t.addEventListener("click", function () {
      if (done) return;
      var at = filled.indexOf(-1);
      if (at < 0) return;
      filled[at] = i;
      t.classList.add("used");
      paint();
      ctx.changed();
    });
    bank.appendChild(t);
    return t;
  });
  host.appendChild(bank);
  function paint() {
    var next = filled.indexOf(-1);
    blanks.forEach(function (b, i) {
      b.textContent = filled[i] >= 0 ? words[filled[i]] : " ";
      b.className = "blank" + (filled[i] >= 0 ? " filled" : "") + (i === next ? " next" : "");
    });
  }
  paint();
  return {
    exercise: true,
    ready: function () { return !done && filled.indexOf(-1) < 0; },
    check: function () {
      var bad = [];
      filled.forEach(function (ti, i) { if (step.answers[i].indexOf(words[ti]) < 0) bad.push(i); });
      if (!bad.length) {
        done = true;
        bank.hidden = true;
        bank.previousSibling.hidden = true;
        if (step.out) { host.appendChild(HP.el("div", "label", "Chạy chương trình này sẽ in ra:")); host.appendChild(HP.el("pre", "out", HP.esc(step.out))); }
        return Promise.resolve({ ok: true, why: step.why });
      }
      bad.forEach(function (i) {
        blanks[i].classList.add("bad");
        toks[filled[i]].classList.remove("used");
        filled[i] = -1;
      });
      setTimeout(paint, 900);
      return Promise.resolve({ ok: false, msg: "Ô tô đỏ chưa đúng. Hãy điền lại các ô đó." });
    }
  };
};

HP.steps.parsons = function (step, host, ctx) {
  if (step.q) host.appendChild(HP.el("div", "prose", step.q));
  host.appendChild(HP.el("div", "label", "Chương trình của bạn:"));
  var area = HP.el("div", "parea");
  host.appendChild(area);
  host.appendChild(HP.el("div", "label", "Các dòng lệnh" + (step.extra.length ? " (có dòng thừa, đừng dùng):" : ":")));
  var pool = HP.el("div", "plines");
  host.appendChild(pool);
  var done = false;
  HP.shuffle(step.lines.concat(step.extra)).forEach(function (text) {
    var b = HP.el("button", "pline");
    b.type = "button";
    b.textContent = text;
    b.addEventListener("click", function () {
      if (done) return;
      (b.parentNode === pool ? area : pool).appendChild(b);
      area.querySelectorAll(".bad").forEach(function (x) { x.classList.remove("bad"); });
      ctx.changed();
    });
    pool.appendChild(b);
  });
  function chosen() { return Array.prototype.map.call(area.children, function (b) { return b.textContent; }); }
  function finish() {
    done = true;
    if (step.out) { host.appendChild(HP.el("div", "label", "Chạy chương trình này sẽ in ra:")); host.appendChild(HP.el("pre", "out", HP.esc(step.out))); }
    return { ok: true, why: step.why };
  }
  return {
    exercise: true,
    ready: function () { return !done && area.children.length > 0; },
    check: function () {
      var mine = chosen();
      var need = step.lines.length;
      if (mine.length !== need) {
        return Promise.resolve({ ok: false, msg: "Chương trình đúng có " + need + " dòng, bạn đang xếp " + mine.length + " dòng." });
      }
      var same = mine.every(function (l, i) { return l === step.lines[i]; });
      if (same) return Promise.resolve(finish());
      /* Thứ tự khác mẫu vẫn có thể đúng: chạy thử rồi so kết quả. */
      return HP.runner.run({ code: mine.join("\n"), stdin: step.stdin || [], seed: 1 }, 6000).then(function (r) {
        if (r.status === "ok" && HP.norm(r.out) === step.out && step.out !== "") return finish();
        Array.prototype.forEach.call(area.children, function (b, i) { if (b.textContent !== step.lines[i]) b.classList.add("bad"); });
        var msg = r.status === "error" && r.err ? "Chạy thử thì gặp lỗi " + r.err.type + ". Dòng viền đỏ đang sai vị trí hoặc là dòng thừa." : "Dòng viền đỏ đang sai vị trí hoặc là dòng thừa. Chạm vào để trả về rồi xếp lại.";
        return { ok: false, msg: msg };
      });
    }
  };
};

HP.steps.code = function (step, host, ctx) {
  var st = HP.store.get();
  host.appendChild(HP.el("div", "prose", step.q));
  HP.paint(host);
  var edHost = HP.el("div");
  host.appendChild(edHost);
  if (step.post) {
    var pd = HP.el("details", "postcode");
    pd.innerHTML = "<summary>Xem đoạn mã app dùng để chấm</summary>" +
      '<p class="muted small">Khi bạn bấm Kiểm tra, app chạy chương trình của bạn, rồi chạy tiếp đoạn dưới đây và so những gì đoạn này in ra.</p>' +
      '<pre class="code">' + HP.highlight(step.post) + "</pre>";
    host.appendChild(pd);
  }
  var saveTimer = null;
  var ed = HP.editor(edHost, {
    value: st.drafts[step.id] !== undefined && !ctx.review ? st.drafts[step.id] : step.starter,
    minLines: 6, label: "Ô viết chương trình",
    onRun: run,
    onChange: function (v) {
      if (ctx.changed) ctx.changed();
      if (ctx.review) return;
      st.drafts[step.id] = v;
      clearTimeout(saveTimer);
      saveTimer = setTimeout(function () { HP.store.save(true); }, 800);
    }
  });
  var bar = HP.el("div", "runbar");
  bar.innerHTML = '<button type="button" class="btn small">Chạy thử</button><button type="button" class="btn small ghost">Gợi ý</button>' +
    '<button type="button" class="btn small ghost">Đặt lại</button><button type="button" class="btn small ghost">Hỏi Claude</button>';
  host.appendChild(bar);
  var out = HP.el("div", "console");
  out.setAttribute("data-empty", "Bấm Chạy thử để xem chương trình in ra gì. Bấm Kiểm tra khi đã làm xong.");
  out.setAttribute("aria-live", "polite");
  var runHost = HP.el("div", "runbox");
  runHost.appendChild(out);
  host.appendChild(runHost);
  var extra = HP.el("div", "stack");
  host.appendChild(extra);
  var b = bar.querySelectorAll("button");
  var hintAt = 0, fails = 0, done = false, lastResult = null;

  function run() {
    return HP.runInto(out, ed.get(), { errHost: runHost, onLine: ed.mark, setup: step.setup || "" }).then(function (r) { lastResult = r; return r; });
  }
  b[0].addEventListener("click", run);
  if (!step.hints.length) b[1].hidden = true;
  b[1].addEventListener("click", function () {
    if (hintAt >= step.hints.length) return;
    extra.appendChild(HP.el("div", "hint", "<strong>Gợi ý " + (hintAt + 1) + ":</strong> " + step.hints[hintAt]));
    hintAt++;
    b[1].textContent = hintAt < step.hints.length ? "Gợi ý tiếp" : "Hết gợi ý";
    b[1].disabled = hintAt >= step.hints.length;
  });
  b[2].addEventListener("click", function () { ed.set(step.starter); });
  b[3].addEventListener("click", function () {
    HP.platform.tutor({
      lesson: ctx.lessonTitle, task: HP.el("div", "", step.q).textContent, code: ed.get(),
      result: lastResult, host: extra
    });
  });

  function showSolution() {
    if (extra.querySelector(".sol")) return;
    var box = HP.el("div", "stack sol");
    box.appendChild(HP.el("div", "label", "Lời giải mẫu. Hãy đọc hiểu rồi tự gõ lại, đừng chép nguyên:"));
    box.appendChild(HP.el("pre", "code", HP.highlight(step.solution)));
    extra.appendChild(box);
  }

  return {
    exercise: true,
    ready: function () { return !done && ed.get().trim() !== ""; },
    check: function () {
      var code = ed.get();
      var rules = step.rules || [];
      for (var i = 0; i < rules.length; i++) {
        var hit = new RegExp(rules[i].re).test(code);
        if ((rules[i].t === "must") !== hit) {
          return Promise.resolve({ ok: false, msg: HP.esc(rules[i].msg || "Bài làm chưa theo đúng yêu cầu của đề.") });
        }
      }
      var old = host.querySelector(".tests");
      if (old) old.remove();
      var list = HP.el("div", "tests");
      var passed = 0;
      var seq = Promise.resolve();
      step.tests.forEach(function (t, idx) {
        seq = seq.then(function () {
          return HP.runner.run({ code: code, stdin: t.in, post: step.post || "", setup: step.setup || "", seed: 1 }, 8000);
        }).then(function (r) {
          var good = r.status === "ok" && HP.norm(r.out) === t.out;
          if (good) passed++;
          var row = HP.el("div", "test " + (good ? "ok" : "no"));
          var head = "<strong>Lần chấm " + (idx + 1) + ": " + (good ? "đúng" : "chưa đúng") + "</strong>";
          if (!good) {
            if (t.in.length) head += '<div class="muted">Dữ liệu nhập: ' + HP.esc(t.in.join(", ")) + "</div>";
            if (r.status === "input") head += "<div>Chương trình gọi input() nhiều lần hơn số dữ liệu đề cho.</div>";
            else if (r.status === "error" || r.status === "timeout") { row.innerHTML = head; row.appendChild(HP.errbox(r)); list.appendChild(row); if (r.err && r.err.line) ed.mark(r.err.line); return; }
            head += '<div class="cols"><div><span class="label">Kết quả cần có</span><pre>' + HP.esc(t.out) + '</pre></div><div><span class="label">Chương trình của bạn in ra</span><pre>' +
              HP.esc(HP.norm(r.out) || "(không in gì)") + "</pre></div></div>";
          }
          row.innerHTML = head;
          list.appendChild(row);
        });
      });
      return seq.then(function () {
        host.insertBefore(list, extra);
        if (passed === step.tests.length) {
          done = true;
          delete st.drafts[step.id];
          return { ok: true, why: step.why };
        }
        fails++;
        if (fails >= 2 && !extra.querySelector(".solbtn")) {
          var sb = HP.el("button", "btn small ghost solbtn", "Xem lời giải mẫu");
          sb.type = "button";
          sb.addEventListener("click", function () { showSolution(); sb.remove(); });
          extra.appendChild(sb);
        }
        return { ok: false, msg: "Đúng " + passed + " trên " + step.tests.length + " lần chấm. Xem chỗ khác nhau ở trên rồi sửa lại." };
      });
    }
  };
};
HP.steps.fix = HP.steps.code;
