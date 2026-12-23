/* Học Python: các màn hình của app (Học, Ôn tập, Sân chơi, Sổ tay, Thêm) và màn hình làm bài. */
"use strict";
(function () {
  var VERSION = "1.3 (23/12/2026)";
  var C = null;
  var lessonById = {}, exById = {}, order = [];
  var player = null;
  var el = HP.el, esc = HP.esc;
  var $app = document.getElementById("app");
  var $view = document.getElementById("view");
  var hostTheme = document.documentElement.getAttribute("data-theme");
  var CARET = '<svg class="caret" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>';

  function toast(msg) {
    var old = document.querySelector(".toast");
    if (old) old.remove();
    var t = el("div", "toast", esc(msg));
    t.setAttribute("role", "status");
    document.body.appendChild(t);
    setTimeout(function () { t.remove(); }, 2600);
  }

  function applySettings() {
    var s = HP.store.get().set;
    var root = document.documentElement;
    if (s.theme === "auto") {
      if (hostTheme) root.setAttribute("data-theme", hostTheme); else root.removeAttribute("data-theme");
    } else root.setAttribute("data-theme", s.theme);
    root.style.setProperty("--code-size", s.size + "px");
  }

  function index() {
    C.chapters.forEach(function (ch, ci) {
      ch.no = ci + 1;
      ch.lessons.forEach(function (le) {
        le.chapter = ch;
        le.no = order.length + 1;
        order.push(le);
        lessonById[le.id] = le;
        le.extra = le.extra || [];
        le.steps.concat(le.extra).forEach(function (st) { if (st.id) exById[st.id] = { step: st, lesson: le }; });
      });
    });
  }

  /* Phần luyện thêm của một bài: n bài tập, done bài đã làm, rec là kết quả lần làm xong (nếu có). */
  function extraState(lesson) {
    var ex = HP.store.get().ex;
    var ids = lesson.extra.filter(function (s) { return s.id; }).map(function (s) { return s.id; });
    return { n: ids.length, done: ids.filter(function (id) { return ex[id]; }).length, rec: HP.store.get().extras[lesson.id] || null };
  }

  function nextLesson() {
    var done = HP.store.get().lessons;
    for (var i = 0; i < order.length; i++) if (!done[order[i].id]) return order[i];
    return null;
  }

  /* ---------- điều hướng ---------- */
  var TABS = { "hoc": home, "on-tap": review, "san-choi": play, "so-tay": cheats, "them": more };
  var PAGES = { "cai-python": setup, "meo-hoc": tips, "tu-lieu": resources, "cai-dat": settings, "cai-app": installPage, "chuyen-may": transfer, "gioi-thieu": about };

  function route() {
    var name = (location.hash || "#hoc").slice(1);
    closePlayer();
    var lesson = name.indexOf("bai-") === 0 ? lessonById[name.slice(4)] : null;
    var extra = name.indexOf("luyen-") === 0 ? lessonById[name.slice(6)] : null;
    if (extra && !extra.extra.length) extra = null;
    var page = lesson || extra ? "hoc" : name === "on-luyen" ? "on-tap" : (TABS[name] || PAGES[name]) ? name : "hoc";
    var tab = TABS[page] ? page : page === "cai-python" ? "hoc" : "them";
    document.querySelectorAll(".nav a").forEach(function (a) {
      if (a.getAttribute("href") === "#" + tab) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
    });
    $view.className = "view" + (page === "san-choi" ? " wide" : "");
    $view.innerHTML = "";
    (TABS[page] || PAGES[page])();
    badge();
    window.scrollTo(0, 0);
    if (lesson) openLesson(lesson);
    else if (extra) openExtra(extra);
    else if (name === "on-luyen") openReview();
  }

  function badge() {
    var n = HP.store.due().filter(function (id) { return exById[id]; }).length;
    var a = document.querySelector('.nav a[href="#on-tap"]');
    var d = a.querySelector(".dot");
    if (d) d.remove();
    if (n) a.appendChild(el("span", "dot", String(n > 99 ? "99+" : n)));
  }

  function head(title, sub, back) {
    var h = el("header", "stack");
    h.style.gap = "4px";
    h.innerHTML = (back ? `<a class="btn small ghost" style="align-self:flex-start;padding-left:0" href="#${back}">‹ Quay lại</a>` : "") +
      `<h1 class="title">${esc(title)}</h1>` + (sub ? `<p class="sub">${esc(sub)}</p>` : "");
    $view.appendChild(h);
  }

  /* ---------- Học ---------- */
  function home() {
    var st = HP.store.get();
    var xp = HP.store.xpToday(), goal = st.set.goal, streak = HP.store.streak();
    head("Học Python", "Mỗi ngày một bài ngắn. Đọc, đoán, rồi tự gõ lệnh và chạy ngay.");

    // Mục đầu tiên: hướng dẫn cài Python lên máy tính, điện thoại và lưu ý khi dùng.
    var start = el("a", "sheet row startcard");
    start.href = "#cai-python";
    start.innerHTML = `<span class="grow"><span class="chip${st.guide ? " green" : ""}">${st.guide ? "Đã xem" : "Bắt đầu ở đây"}</span>` +
      "<strong>Cài Python lên máy tính và điện thoại</strong>" +
      `<span class="sub">Hướng dẫn cài từng bước và những lưu ý khi dùng Python.</span></span>${CARET}`;
    $view.appendChild(start);

    var hero = el("section", "sheet hero");
    hero.innerHTML =
      `<div class="ring" style="--p:${Math.min(100, Math.round(xp / goal * 100))}" role="img" aria-label="Hôm nay ${xp} trên ${goal} điểm"><div>${xp}<small>trên ${goal}</small></div></div>` +
      `<div class="today"><div class="streak">${streak ? "Chuỗi " + streak + " ngày học" : "Bắt đầu chuỗi ngày học"}</div><div class="week">` +
      HP.store.week().map(function (d) { return `<span class="${d.on ? "on" : ""}${d.now ? " now" : ""}">${d.label}</span>`; }).join("") + "</div></div>";
    $view.appendChild(hero);

    var nx = nextLesson();
    var card = el("section", "sheet next stack");
    if (nx) {
      var resume = st.pos && st.pos.id === nx.id && st.pos.i > 0;
      card.innerHTML = `<div><span class="chip">${resume ? "Đang học dở" : "Học tiếp"}</span></div>` +
        `<h2>Bài ${nx.no}. ${esc(nx.title)}</h2><p class="sub">Chương ${nx.chapter.no}: ${esc(nx.chapter.title)}. Khoảng ${nx.mins} phút.</p>` +
        `<a class="btn primary wide" href="#bai-${nx.id}">${resume ? "Học tiếp" : "Bắt đầu"}</a>`;
    } else {
      card.innerHTML = `<div><span class="chip green">Hoàn thành</span></div><h2>Bạn đã học hết ${order.length} bài</h2>` +
        `<p class="sub">Giữ nhịp bằng phần Ôn tập, và thử viết chương trình của riêng mình ở Sân chơi.</p><a class="btn primary wide" href="#san-choi">Mở Sân chơi</a>`;
    }
    $view.appendChild(card);

    var due = HP.store.due().filter(function (id) { return exById[id]; }).length;
    if (due) {
      var rv = el("section", "sheet row");
      rv.innerHTML = `<div class="grow"><strong>Ôn tập hôm nay: ${due} câu</strong><div class="sub">Ôn trước khi học bài mới sẽ nhớ lâu hơn.</div></div><a class="btn small" href="#on-luyen">Ôn ngay</a>`;
      $view.appendChild(rv);
    }
    var left = 0, firstLeft = null;
    order.forEach(function (l) {
      if (!st.lessons[l.id] || !l.extra.length) return;
      var x = extraState(l);
      if (x.rec || x.done >= x.n) return;
      left += x.n - x.done;
      if (!firstLeft) firstLeft = l;
    });
    if (firstLeft) {
      var more = el("section", "sheet row");
      more.innerHTML = `<div class="grow"><strong>Luyện thêm: còn ${left} bài tập</strong><div class="sub">Bài tập thêm của những bài bạn đã học, bắt đầu từ bài ${firstLeft.no}.</div></div><a class="btn small" href="#luyen-${firstLeft.id}">Làm ngay</a>`;
      $view.appendChild(more);
    }
    var ins = HP.platform.installState();
    if (ins === "ready" || ins === "manual" || ins === "claude-ready") {
      var ic = el("section", "sheet row");
      ic.innerHTML = `<div class="grow"><strong>Cài app Học Python lên máy</strong><div class="sub">Mở nhanh từ màn hình chính, học được cả khi không có mạng.</div></div><a class="btn small" href="#cai-app">Xem cách cài</a>`;
      $view.appendChild(ic);
    }

    C.chapters.forEach(function (ch) {
      var done = ch.lessons.filter(function (l) { return st.lessons[l.id]; }).length;
      var d = el("details", "sheet chapter");
      if (nx ? nx.chapter === ch : ch.no === 1) d.open = true;
      d.innerHTML = `<summary><span class="num">${ch.no}</span><span class="grow"><h3>${esc(ch.title)}</h3>` +
        `<span class="sub">${done}/${ch.lessons.length} bài. ${esc(ch.desc)}</span><div class="bar"><i style="width:${done / ch.lessons.length * 100}%"></i></div></span>${CARET}</summary>` +
        '<div class="lessons">' + ch.lessons.map(function (l) {
          var rec = st.lessons[l.id];
          var cls = rec ? "done" : nx === l ? "cur" : "";
          var row = `<a class="lesson ${cls}" href="#bai-${l.id}"><span class="mark">${rec ? rec.score : l.no}</span>` +
            `<span class="grow"><b>${esc(l.title)}</b><small>${esc(l.desc)}</small></span>${CARET}</a>`;
          if (!l.extra.length) return row;
          var x = extraState(l);
          if (!rec) return row + `<span class="extra locked"><span class="grow">Luyện thêm: ${x.n} bài tập</span><span class="st">học bài trước</span></span>`;
          return row + `<a class="extra${x.rec ? " done" : ""}" href="#luyen-${l.id}"><span class="grow">Luyện thêm: ${x.n} bài tập</span>` +
            `<span class="st">${x.rec ? "xong, " + x.rec.score + "đ" : x.done ? "làm " + x.done + "/" + x.n : "chưa làm"}</span>${CARET}</a>`;
        }).join("") + "</div>";
      $view.appendChild(d);
    });
  }

  /* ---------- màn hình làm bài ---------- */
  /* retake: làm lại từ đầu để tính điểm. Bài đã học xong mà không đang làm dở thì mở để xem lại, đi lại tự do giữa các bước. */
  function openLesson(lesson, retake) {
    var st = HP.store.get();
    var resume = st.pos && st.pos.id === lesson.id && st.pos.i < lesson.steps.length;
    var free = !retake && !resume && !!st.lessons[lesson.id];
    openPlayer({ mode: "lesson", lesson: lesson, title: lesson.title, steps: lesson.steps, back: "hoc", free: free }, resume && !retake ? st.pos.i : 0);
  }

  /* Phần luyện thêm của một bài. Đã làm xong thì mở để xem lại; đang làm dở thì vào tiếp bài tập đầu tiên chưa làm. */
  function openExtra(lesson, retake) {
    var x = extraState(lesson);
    var ex = HP.store.get().ex;
    var start = 0;
    var free = !retake && !!x.rec;
    if (!retake && !free) {
      while (start < lesson.extra.length - 1 && (!lesson.extra[start].id || ex[lesson.extra[start].id])) start++;
    }
    openPlayer({ mode: "extra", lesson: lesson, title: "Luyện thêm: " + lesson.title, steps: lesson.extra, back: "hoc", free: free }, start);
  }

  function openReview() {
    var due = HP.store.due().filter(function (id) { return exById[id]; });
    var mode = "review";
    var ids = HP.shuffle(due);
    if (!ids.length) {
      mode = "practice";
      ids = HP.shuffle(Object.keys(HP.store.get().srs).filter(function (id) { return exById[id]; }));
    }
    var steps = [], codes = 0;
    ids.forEach(function (id) {
      var s = exById[id].step;
      var long = s.k === "code";
      if (steps.length >= 10 || (long && (codes >= 2 || mode === "practice"))) return;
      if (long) codes++;
      steps.push(s);
    });
    if (!steps.length) { location.hash = "#on-tap"; return; }
    openPlayer({ mode: mode, title: "Ôn tập", steps: steps, back: "on-tap" }, 0);
  }

  function openPlayer(cfg, start) {
    var root = el("div", "player");
    root.setAttribute("role", "dialog");
    root.setAttribute("aria-label", cfg.title);
    root.innerHTML =
      `<div class="ptop"><a class="iconbtn" href="#${cfg.back}" aria-label="Đóng bài"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></a>` +
      `<div class="ruler" style="--n:${cfg.steps.length};--i:0"><i></i></div>` +
      '<button type="button" class="pcount" aria-label="Danh sách các bước của bài" aria-expanded="false"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg><span></span></button></div>' +
      '<div class="pbody"><div class="pstep"></div></div>' +
      '<div class="pfoot"><div class="inner"><div class="verdict" hidden></div><div class="pnav">' +
      '<button type="button" class="btn navbtn" id="prev-step" aria-label="Xem lại bước trước"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg></button>' +
      '<button type="button" class="btn primary wide" id="main-action">Tiếp tục</button>' +
      '<button type="button" class="btn navbtn" id="next-step" aria-label="Sang bước sau" hidden><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg></button>' +
      "</div></div></div>";
    document.body.appendChild(root);
    $app.inert = true;
    // max: bước xa nhất đã tới. Các bước trước max là bước đã qua: xem lại được, làm lại không tính điểm.
    player = { cfg: cfg, i: start, max: cfg.free ? cfg.steps.length - 1 : start, free: !!cfg.free, seen: false, solved: {}, first: {}, tries: 0, ctl: null, root: root, state: "idle", busy: false };
    root.querySelector("#main-action").addEventListener("click", mainAction);
    root.querySelector("#prev-step").addEventListener("click", function () { goStep(player.i - 1); });
    root.querySelector("#next-step").addEventListener("click", function () { if (player.i < player.max) goStep(player.i + 1); else if (player.free) advance(); });
    root.querySelector(".pcount").addEventListener("click", stepList);
    show();
  }

  function goStep(i) {
    var p = player;
    if (!p || p.busy || !p.ctl || i < 0 || i > p.max || i === p.i) return;
    p.i = i;
    show();
  }

  /* Danh sách các bước của bài: bấm vào bước đã qua để xem lại. */
  function stepList() {
    var p = player;
    if (!p || p.busy || !p.ctl) return;
    var old = p.root.querySelector(".psteps");
    var btn = p.root.querySelector(".pcount");
    function shut() { var b = p.root.querySelector(".psteps"); if (b) b.remove(); p.root.classList.remove("listing"); btn.setAttribute("aria-expanded", "false"); }
    if (old) { shut(); return; }
    var box = el("div", "psteps");
    box.innerHTML = `<div class="inner"><h2>Các bước của bài</h2><p class="sub">Bấm vào bước đã qua để xem lại.${p.free ? "" : " Bước chưa tới sẽ mở khi bạn làm xong bước trước nó."}</p><ol></ol></div>`;
    var ol = box.querySelector("ol");
    p.cfg.steps.forEach(function (st, i) {
      var kind = HP.kindName[st.fix ? "fix" : st.k];
      var li = el("li", "");
      var b = el("button", i === p.i ? "cur" : "", `<span class="n">${i + 1}</span><span class="grow"><b>${esc(st.k === "card" && st.title ? st.title : kind)}</b>` +
        `<small>${st.k === "card" ? "Bài giảng" : "Bài tập"}${i === p.i ? ", đang xem" : i > p.max ? ", chưa tới" : ""}</small></span>`);
      b.type = "button";
      b.disabled = i > p.max;
      b.addEventListener("click", function () { shut(); goStep(i); });
      li.appendChild(b);
      ol.appendChild(li);
    });
    p.root.querySelector(".pbody").after(box);
    p.root.classList.add("listing");
    btn.setAttribute("aria-expanded", "true");
    var cur = ol.querySelector(".cur");
    if (cur) cur.scrollIntoView({ block: "nearest" });
  }

  function closePlayer() {
    if (!player) return;
    player.root.remove();
    player = null;
    $app.inert = false;
  }

  function foot(state, html) {
    var p = player;
    var f = p.root.querySelector(".pfoot");
    var v = f.querySelector(".verdict");
    var b = f.querySelector("#main-action");
    p.state = state;
    f.className = "pfoot" + (state === "ok" ? " ok" : state === "no" ? " no" : "");
    v.hidden = !html;
    v.className = "verdict " + (state === "ok" ? "ok" : "no");
    v.innerHTML = html || "";
    b.className = "btn wide " + (state === "ok" ? "good" : "primary");
    var pass = state === "ok" || state === "seen" || !p.ctl.exercise;
    b.textContent = pass ? "Tiếp tục" : "Kiểm tra";
    b.disabled = !pass && !p.ctl.ready();
  }

  function show() {
    var p = player;
    var step = p.cfg.steps[p.i];
    if (p.i > p.max) p.max = p.i;
    p.seen = p.free || p.i < p.max || !!p.solved[p.i];
    var list = p.root.querySelector(".psteps");
    if (list) list.remove();
    p.root.classList.remove("listing");
    p.root.querySelector(".ruler").style.setProperty("--i", p.i);
    p.root.querySelector(".pcount span").textContent = (p.i + 1) + "/" + p.cfg.steps.length;
    p.root.querySelector(".pcount").setAttribute("aria-expanded", "false");
    p.root.querySelector("#prev-step").disabled = p.i === 0;
    p.root.querySelector("#next-step").hidden = !(p.i < p.max || p.free);
    var host = p.root.querySelector(".pstep");
    host.innerHTML = "";
    p.root.querySelector(".pbody").scrollTop = 0;
    p.tries = 0;
    var kind = step.fix ? "fix" : step.k;
    host.appendChild(el("div", "kind", HP.kindName[kind] + (p.seen ? '<span class="chip">Xem lại</span>' : "")));
    p.ctl = HP.steps[step.k](step, host, {
      review: p.cfg.mode === "review" || p.cfg.mode === "practice",
      lessonTitle: (step.id && exById[step.id] ? exById[step.id].lesson.title : p.cfg.title),
      changed: function () { if (player === p && p.state !== "ok") foot("idle", ""); }
    });
    foot(p.seen ? "seen" : "idle", "");
    if (p.cfg.mode === "lesson" && !p.free) {
      HP.store.get().pos = { id: p.cfg.lesson.id, i: p.max };
      HP.store.save(true);
    }
  }

  function mainAction() {
    var p = player;
    if (!p || p.busy) return;
    if (p.state === "ok" || p.state === "seen" || !p.ctl.exercise) { advance(); return; }
    var step = p.cfg.steps[p.i];
    var b = p.root.querySelector("#main-action");
    p.busy = true;
    b.disabled = true;
    b.textContent = "Đang chấm...";
    p.ctl.check().then(function (res) {
      if (player !== p) return;
      p.busy = false;
      if (res.ok && p.seen) {
        // Bước đã qua, làm lại để hiểu thêm: không ghi điểm, không đổi lịch ôn.
        foot("ok", `<span class="tick" aria-hidden="true">Đ</span><div><strong>Đúng rồi!</strong><div class="why">${res.why || ""}</div></div>`);
        HP.paint(p.root.querySelector(".verdict"));
      } else if (res.ok) {
        var firstTry = p.tries === 0;
        p.first[step.id] = firstTry;
        p.solved[p.i] = true;
        var xp = 0;
        if (p.cfg.mode === "review") { HP.store.reviewed(step.id, firstTry); xp = firstTry ? 4 : 1; }
        else xp = HP.store.solved(step.id, firstTry);
        foot("ok", `<span class="tick" aria-hidden="true">Đ</span><div><strong>Đúng rồi!</strong> <span class="chip green">+${xp} điểm</span><div class="why">${res.why || ""}</div></div>`);
        HP.paint(p.root.querySelector(".verdict"));
      } else {
        p.tries++;
        if (p.cfg.mode === "review" && p.tries === 1 && !p.seen) HP.store.reviewed(step.id, false);
        foot("no", `<span class="tick" aria-hidden="true">S</span><div><strong>Chưa đúng.</strong><div class="why">${res.msg || ""}</div></div>`);
      }
    }, function () {
      if (player !== p) return;
      p.busy = false;
      foot("no", '<div><strong>App chưa chấm được.</strong><div class="why">Hãy bấm Kiểm tra lần nữa.</div></div>');
    });
  }

  function advance() {
    var p = player;
    p.i++;
    if (p.i < p.cfg.steps.length) { show(); return; }
    finish();
  }

  function finish() {
    var p = player;
    var ids = p.cfg.steps.filter(function (s) { return s.id; }).map(function (s) { return s.id; });
    var exs = HP.store.get().ex;
    // Luyện thêm làm dở rồi vào làm tiếp: câu đã làm ở lần trước lấy kết quả đã ghi.
    var right = ids.filter(function (id) { return id in p.first ? p.first[id] : p.cfg.mode === "extra" && exs[id] && exs[id].ok; }).length;
    var score = ids.length ? Math.round(10 * right / ids.length) : 10;
    var host = p.root.querySelector(".pstep");
    var f = p.root.querySelector(".pfoot .inner");
    p.root.querySelector(".ruler").style.setProperty("--i", p.cfg.steps.length);
    p.root.querySelector(".pcount").textContent = "Xong";
    p.root.querySelector(".pcount").disabled = true;
    p.root.querySelector(".pfoot").className = "pfoot";
    var remark = score >= 9 ? "Giỏi. Phát huy nhé!" : score >= 7 ? "Khá. Cẩn thận hơn là đạt điểm cao." : score >= 5 ? "Đạt. Nên ôn lại bài này." : "Chưa đạt. Học lại rồi làm lại nhé.";
    var circle = '<svg viewBox="0 0 150 130" aria-hidden="true"><path d="M78 12C120 8 143 36 138 68C133 104 98 122 66 118C30 114 8 90 12 60C16 28 50 6 92 15"/></svg>';
    var body, buttons;
    if (p.free) {
      var isExtra = p.cfg.mode === "extra";
      body = `<h2>Đã xem lại ${isExtra ? "phần luyện thêm của " : ""}bài ${p.cfg.lesson.no}: ${esc(p.cfg.lesson.title)}</h2>` +
        '<p class="sub">Điểm và lịch ôn tập vẫn giữ nguyên. Muốn làm lại từ đầu để lấy điểm cao hơn thì bấm nút dưới đây.</p>';
      host.innerHTML = "";
      host.appendChild(el("div", "grade", body));
      p.root.querySelector(".pbody").scrollTop = 0;
      f.innerHTML = '<a class="btn primary wide" href="#hoc">Về lộ trình</a><button type="button" class="btn wide" id="retake">Làm lại từ đầu để tính điểm</button>';
      f.querySelector("#retake").addEventListener("click", function () { var l = p.cfg.lesson; closePlayer(); if (isExtra) openExtra(l, true); else openLesson(l, true); });
      p.ctl = null;
      return;
    }
    if (p.cfg.mode === "lesson") {
      var lesson = p.cfg.lesson;
      HP.store.lessonDone(lesson.id, score, ids);
      var nx = order[lesson.no] || null;
      body = `<h2>Xong bài ${lesson.no}: ${esc(lesson.title)}</h2><div class="score" role="img" aria-label="Điểm ${score} trên 10"><b>${score}</b>${circle}</div><div class="remark">${remark}</div>` +
        `<div class="stats"><div><b>${right}/${ids.length}</b><span>đúng ngay lần đầu</span></div><div><b>${HP.store.xpToday()}</b><span>điểm hôm nay</span></div><div><b>${HP.store.streak()}</b><span>ngày liên tiếp</span></div></div>` +
        '<p class="sub">Các câu trong bài sẽ quay lại ở phần Ôn tập vào ngày mai, rồi thưa dần.</p>';
      var nExtra = lesson.extra.filter(function (s) { return s.id; }).length;
      buttons = (nx ? `<a class="btn primary wide" href="#bai-${nx.id}">Bài tiếp theo: ${esc(nx.title)}</a>` : "") +
        (nExtra ? `<a class="btn wide" href="#luyen-${lesson.id}">Luyện thêm: ${nExtra} bài tập của bài này</a>` : "") +
        `<a class="btn wide${nx ? " ghost" : " primary"}" href="#hoc">Về lộ trình</a>`;
    } else if (p.cfg.mode === "extra") {
      var le = p.cfg.lesson;
      HP.store.extraDone(le.id, score, ids);
      var todo = nextLesson();
      body = `<h2>Xong phần luyện thêm của bài ${le.no}</h2><div class="score" role="img" aria-label="Điểm ${score} trên 10"><b>${score}</b>${circle}</div><div class="remark">${remark}</div>` +
        `<div class="stats"><div><b>${right}/${ids.length}</b><span>đúng ngay lần đầu</span></div><div><b>${HP.store.xpToday()}</b><span>điểm hôm nay</span></div><div><b>${HP.store.streak()}</b><span>ngày liên tiếp</span></div></div>` +
        '<p class="sub">Các câu này cũng sẽ quay lại ở phần Ôn tập.</p>';
      buttons = (todo ? `<a class="btn primary wide" href="#bai-${todo.id}">Học tiếp bài ${todo.no}: ${esc(todo.title)}</a>` : "") + `<a class="btn wide${todo ? "" : " primary"}" href="#hoc">Về lộ trình</a>`;
    } else {
      body = `<h2>${p.cfg.mode === "review" ? "Xong lượt ôn tập" : "Xong lượt luyện thêm"}</h2><div class="score" role="img" aria-label="Điểm ${score} trên 10"><b>${score}</b>${circle}</div><div class="remark">${remark}</div>` +
        `<div class="stats"><div><b>${ids.length}</b><span>câu đã ôn</span></div><div><b>${right}</b><span>đúng ngay lần đầu</span></div><div><b>${HP.store.xpToday()}</b><span>điểm hôm nay</span></div></div>` +
        '<p class="sub">Câu nào sai sẽ quay lại vào ngày mai. Câu đúng sẽ hẹn xa hơn.</p>';
      buttons = '<a class="btn primary wide" href="#on-tap">Xong</a>';
    }
    host.innerHTML = "";
    host.appendChild(el("div", "grade", body));
    p.root.querySelector(".pbody").scrollTop = 0;
    f.innerHTML = buttons;
    p.ctl = null;
  }

  document.addEventListener("keydown", function (e) {
    if (!player || e.key !== "Enter" || e.defaultPrevented) return;
    var t = e.target;
    if (t && (t.tagName === "TEXTAREA" || t.tagName === "INPUT" || t.tagName === "BUTTON" || t.tagName === "A")) return;
    var b = player.root.querySelector("#main-action");
    if (b && !b.disabled) b.click();
  });

  /* ---------- Ôn tập ---------- */
  function review() {
    head("Ôn tập", "Nhắc lại đúng lúc sắp quên là cách nhớ lâu nhất.");
    var due = HP.store.due().filter(function (id) { return exById[id]; }).length;
    var learned = Object.keys(HP.store.get().srs).length;
    var s = el("section", "sheet stack");
    if (due) s.innerHTML = `<h2>Hôm nay có ${due} câu đến hạn</h2><p class="sub">Mỗi lượt tối đa 10 câu, lấy lẫn từ nhiều bài đã học.</p><a class="btn primary wide" href="#on-luyen">Ôn ngay</a>`;
    else if (learned) s.innerHTML = '<h2>Hôm nay không có câu nào đến hạn</h2><p class="sub">Bạn có thể học bài mới, hoặc luyện thêm vài câu ngẫu nhiên từ các bài đã học.</p><a class="btn wide" href="#on-luyen">Luyện thêm</a>';
    else s.innerHTML = '<h2>Chưa có gì để ôn</h2><p class="sub">Học xong bài đầu tiên, các câu hỏi của bài sẽ tự vào lịch ôn tập.</p><a class="btn primary wide" href="#hoc">Vào học</a>';
    $view.appendChild(s);
    var b = HP.store.boxes();
    $view.appendChild(el("section", "boxes", `<div><b>${b.fresh}</b><span>câu mới học</span></div><div><b>${b.mid}</b><span>câu đang nhớ</span></div><div><b>${b.old}</b><span>câu nhớ lâu</span></div>`));
    $view.appendChild(el("section", "sheet prose",
      "<h3>Lịch ôn hoạt động thế nào?</h3><p>Sau khi học xong một bài, mỗi câu hỏi sẽ quay lại sau <strong>1 ngày</strong>. Trả lời đúng ngay thì lần sau hẹn xa hơn: 3, 7, 14, 30 rồi 60 ngày. Trả lời sai thì câu đó quay về hẹn 1 ngày.</p>" +
      "<p>Cách này gọi là <strong>ôn tập ngắt quãng</strong>. Cố nhớ lại khi đã hơi quên giúp kiến thức bám lâu hơn nhiều so với đọc lại bài.</p>"));
  }

  /* ---------- Sân chơi ---------- */
  var SAMPLES = [
    ["Bảng cửu chương", 'n = int(input("Bảng cửu chương mấy? "))\nfor i in range(1, 11):\n    print(f"{n} x {i} = {n * i}")\n'],
    ["Ước chung lớn nhất", "def ucln(a, b):\n    while b != 0:\n        a, b = b, a % b\n    return a\n\nprint(ucln(84, 126))\n"],
    ["Các số nguyên tố dưới 50", "def nguyen_to(n):\n    if n < 2:\n        return False\n    for u in range(2, int(n ** 0.5) + 1):\n        if n % u == 0:\n            return False\n    return True\n\nprint([n for n in range(50) if nguyen_to(n)])\n"],
    ["Giải phương trình bậc hai", 'import math\n\na, b, c = 1, -5, 6\ndelta = b * b - 4 * a * c\nif delta < 0:\n    print("Phương trình vô nghiệm")\nelif delta == 0:\n    print("Nghiệm kép x =", -b / (2 * a))\nelse:\n    x1 = (-b + math.sqrt(delta)) / (2 * a)\n    x2 = (-b - math.sqrt(delta)) / (2 * a)\n    print("Hai nghiệm:", x1, x2)\n'],
    ["Thống kê điểm một lớp", 'import statistics\n\ndiem = [8, 6.5, 9, 7, 5, 10, 7.5, 8]\nprint("Sĩ số:", len(diem))\nprint("Trung bình:", round(statistics.mean(diem), 2))\nprint("Trung vị:", statistics.median(diem))\nprint("Cao nhất:", max(diem), "- Thấp nhất:", min(diem))\nprint("Số em từ 8 trở lên:", len([d for d in diem if d >= 8]))\n'],
    ["Trò chơi đoán số", 'import random\n\nbi_mat = random.randint(1, 20)\nlan = 0\nwhile True:\n    doan = int(input("Đoán một số từ 1 đến 20: "))\n    lan += 1\n    if doan < bi_mat:\n        print("Lớn hơn nữa")\n    elif doan > bi_mat:\n        print("Nhỏ hơn nữa")\n    else:\n        print(f"Đúng rồi! Bạn đoán {lan} lần.")\n        break\n']
  ];

  function play() {
    var st = HP.store.get();
    head("Sân chơi", "Viết gì tùy thích rồi bấm Chạy. Mã bạn viết được giữ lại trên máy này.");
    var wrap = el("div", "play");
    wrap.innerHTML = '<div class="stack"><div class="field"><label for="sample-pick">Mở một ví dụ mẫu</label><select id="sample-pick" class="search"><option value="">Chọn ví dụ...</option>' +
      SAMPLES.map(function (s, i) { return `<option value="${i}">${esc(s[0])}</option>`; }).join("") + "</select></div>" +
      '<div class="edhost"></div><div class="runbar"><button type="button" class="btn small primary">Chạy</button><button type="button" class="btn small">Dừng</button>' +
      '<button type="button" class="btn small">Lưu</button><button type="button" class="btn small ghost">Hỏi Claude</button><span class="pystate" aria-live="polite"></span></div></div>' +
      '<div class="stack"><div class="runbox"><div class="console" data-empty="Kết quả hiện ở đây" aria-live="polite"></div></div><div class="stack extra"></div>' +
      '<section class="sheet stack"><h3>Đoạn mã đã lưu</h3><div class="snips"></div></section></div>';
    $view.appendChild(wrap);
    var out = wrap.querySelector(".console");
    var last = null;
    var timer = null;
    var ed = HP.editor(wrap.querySelector(".edhost"), {
      id: "play-code", value: st.drafts.__play !== undefined ? st.drafts.__play : SAMPLES[0][1], minLines: 8, label: "Ô viết mã ở Sân chơi", onRun: run,
      onChange: function (v) { st.drafts.__play = v; clearTimeout(timer); timer = setTimeout(function () { HP.store.save(true); }, 800); }
    });
    function run() {
      return HP.runInto(out, ed.get(), { errHost: wrap.querySelector(".runbox"), onLine: ed.mark, timeout: 30000 }).then(function (r) { last = r; });
    }
    var b = wrap.querySelectorAll(".runbar button");
    b[0].addEventListener("click", run);
    b[1].addEventListener("click", function () { HP.runner.stop("stopped"); });
    b[2].addEventListener("click", function () {
      var code = ed.get();
      if (!code.trim()) return;
      var first = (code.split("\n").filter(function (l) { return l.trim(); })[0] || "Đoạn mã").replace(/^#\s*/, "").slice(0, 40);
      st.snippets.unshift({ id: "s" + Date.now().toString(36), name: first, code: code, t: Date.now() });
      HP.store.save();
      snips();
      toast("Đã lưu đoạn mã");
    });
    b[3].addEventListener("click", function () { HP.platform.tutor({ code: ed.get(), result: last, host: wrap.querySelector(".extra") }); });
    wrap.querySelector("#sample-pick").addEventListener("change", function (e) {
      if (e.target.value !== "") ed.set(SAMPLES[+e.target.value][1]);
      e.target.value = "";
    });
    function snips() {
      var box = wrap.querySelector(".snips");
      box.innerHTML = st.snippets.length ? "" : '<p class="sub">Chưa có. Bấm Lưu để giữ lại đoạn mã đang viết.</p>';
      st.snippets.forEach(function (s) {
        var row = el("div", "snip");
        var open = el("button", "name", esc(s.name));
        open.type = "button";
        open.addEventListener("click", function () { ed.set(s.code); window.scrollTo(0, 0); });
        var del = el("button", "btn small ghost", "Xóa");
        del.type = "button";
        del.addEventListener("click", function () {
          if (del.dataset.sure) {
            st.snippets = st.snippets.filter(function (x) { return x.id !== s.id; });
            st.gone[s.id] = Date.now();
            HP.store.save();
            snips();
          } else { del.dataset.sure = "1"; del.textContent = "Xóa thật?"; }
        });
        row.appendChild(open);
        row.appendChild(del);
        box.appendChild(row);
      });
    }
    snips();
    var state = wrap.querySelector(".pystate");
    function py(s) { if (state.isConnected) state.textContent = s === "loading" ? "Đang khởi động Python..." : s === "failed" ? "Chưa tải được Python, kiểm tra mạng rồi thử lại." : ""; }
    py(HP.runner.status());
    HP.runner.watch(py);
  }

  /* ---------- Sổ tay ---------- */
  function cheats() {
    head("Sổ tay", "Tra nhanh cú pháp khi quên. Mọi ví dụ đều chạy thử được.");
    var q = el("input", "search");
    q.type = "search";
    q.id = "cheat-search";
    q.placeholder = "Tìm trong sổ tay, ví dụ: vòng lặp, f-string";
    q.setAttribute("aria-label", "Tìm trong sổ tay");
    $view.appendChild(q);
    var items = C.cheats.map(function (c) {
      var d = el("details", "sheet acc");
      d.innerHTML = `<summary>${esc(c.title)}${CARET}</summary><div class="prose"></div>`;
      d.addEventListener("toggle", function () {
        var body = d.querySelector(".prose");
        if (d.open && !body.dataset.done) { body.innerHTML = c.html; HP.hydrate(body); body.dataset.done = "1"; }
      });
      $view.appendChild(d);
      return { d: d, text: (c.title + " " + el("div", "", c.html).textContent).toLowerCase() };
    });
    q.addEventListener("input", function () {
      var k = q.value.trim().toLowerCase();
      items.forEach(function (it) { it.d.hidden = k !== "" && it.text.indexOf(k) < 0; });
    });
  }

  /* ---------- Thêm ---------- */
  function more() {
    head("Thêm", "");
    var st = HP.store.get();
    var done = Object.keys(st.lessons).length;
    $view.appendChild(el("section", "boxes", `<div><b>${done}/${order.length}</b><span>bài đã học</span></div><div><b>${HP.store.xpTotal()}</b><span>tổng điểm</span></div><div><b>${HP.store.streak()}</b><span>ngày liên tiếp</span></div>`));
    var m = el("nav", "sheet menu");
    m.setAttribute("aria-label", "Các mục khác");
    m.innerHTML = [
      ["cai-python", "Cài Python lên máy tính và điện thoại", "Hướng dẫn cài từng bước và lưu ý khi dùng"],
      ["meo-hoc", "Cách học Python hiệu quả", "Những cách học đã được nghiên cứu kiểm chứng"],
      ["tu-lieu", "Tư liệu chọn lọc", "Khóa học, sách, trang luyện tập đáng tin, phần lớn miễn phí"],
      ["cai-app", "Cài app Học Python lên máy", "Điện thoại và máy tính, dùng được khi không có mạng"],
      ["chuyen-may", "Chuyển tiến độ sang máy khác", "Mang kết quả học từ điện thoại sang máy tính và ngược lại"],
      ["cai-dat", "Cài đặt", "Giao diện sáng tối, cỡ chữ mã, mục tiêu mỗi ngày"],
      ["gioi-thieu", "Giới thiệu", "App này gồm những gì"]
    ].map(function (r) { return `<a href="#${r[0]}"><span class="grow"><strong>${r[1]}</strong><small>${r[2]}</small></span>${CARET}</a>`; }).join("");
    $view.appendChild(m);
    // Trong Claude: nút chia sẻ của nền tảng (tự ẩn ở nơi không dùng được).
    if (HP.platform.inClaude) $view.appendChild(el("div", "sharerow", "<claude-share></claude-share>"));
  }

  /* Máy đang dùng, để mở sẵn mục hướng dẫn hợp với nó. */
  function device() {
    var ua = navigator.userAgent || "";
    if (/Android/i.test(ua)) return "android";
    if (/iPhone|iPad|iPod/i.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)) return "ios";
    if (/Mac/i.test(navigator.platform || "")) return "mac";
    return "win";
  }

  function setup() {
    var st = HP.store.get();
    if (!st.guide) { st.guide = Date.now(); HP.store.save(true); }
    head("Cài Python lên máy", "Cách cài trên máy tính, trên điện thoại và những lưu ý khi dùng Python.", "hoc");
    var G = C.setup || { intro: "", groups: [] };
    if (G.intro) $view.appendChild(el("div", "prose", G.intro));
    var mine = device();
    G.groups.forEach(function (g) {
      var h = el("h2", "grouphead", esc(g.group));
      $view.appendChild(h);
      if (g.note) $view.appendChild(el("p", "sub groupnote", g.note));
      g.items.forEach(function (it) {
        var d = el("details", "sheet acc");
        d.innerHTML = `<summary>${esc(it.title)}${it.key === mine ? '<span class="chip">Máy này</span>' : ""}${CARET}</summary><div class="prose"></div>`;
        function fill() {
          var body = d.querySelector(".prose");
          if (d.open && !body.dataset.done) { body.innerHTML = it.html; HP.hydrate(body); body.dataset.done = "1"; }
        }
        d.addEventListener("toggle", fill);
        if (it.key === mine) { d.open = true; fill(); }
        $view.appendChild(d);
      });
    });
    var go = el("a", "btn primary wide", Object.keys(st.lessons).length ? "Quay lại học" : "Vào học bài đầu tiên");
    go.href = "#hoc";
    $view.appendChild(go);
  }

  function tips() {
    head("Cách học Python hiệu quả", "Rút từ nghiên cứu về dạy và học lập trình. App này được thiết kế theo đúng những cách đó.", "them");
    C.tips.forEach(function (t) {
      var s = el("section", "sheet prose", `<h3>${esc(t.title)}</h3>${t.html}`);
      HP.hydrate(s);
      $view.appendChild(s);
    });
  }

  function resources() {
    head("Tư liệu chọn lọc", "Dùng kèm với app này khi muốn học sâu hơn. Đường dẫn mở ở trình duyệt.", "them");
    C.resources.forEach(function (g) {
      var s = el("section", "sheet stack");
      s.innerHTML = `<h3>${esc(g.group)}</h3>` + (g.note ? `<p class="sub">${esc(g.note)}</p>` : "") + "<div>" + g.items.map(function (it) {
        return `<div class="res"><a href="${esc(it.url)}" target="_blank" rel="noopener">${esc(it.name)}</a><span>${esc(it.desc)}</span>` +
          `<div class="tags">${(it.tags || []).map(function (t) { return `<span>${esc(t)}</span>`; }).join("")}</div></div>`;
      }).join("") + "</div>";
      $view.appendChild(s);
    });
  }

  function seg(label, options, current, onPick) {
    var f = el("div", "field");
    f.appendChild(el("span", "label", esc(label)));
    var s = el("div", "seg");
    s.setAttribute("role", "group");
    s.setAttribute("aria-label", label);
    options.forEach(function (o) {
      var b = el("button", "", esc(o[1]));
      b.type = "button";
      b.setAttribute("aria-pressed", String(o[0] === current));
      b.addEventListener("click", function () {
        s.querySelectorAll("button").forEach(function (x) { x.setAttribute("aria-pressed", "false"); });
        b.setAttribute("aria-pressed", "true");
        onPick(o[0]);
      });
      s.appendChild(b);
    });
    f.appendChild(s);
    return f;
  }

  function settings() {
    head("Cài đặt", "", "them");
    var st = HP.store.get();
    function set(k, v) { st.set[k] = v; st.set.t = Date.now(); HP.store.save(); applySettings(); }
    var s = el("section", "sheet stack");
    s.appendChild(seg("Giao diện", [["auto", "Theo máy"], ["light", "Sáng"], ["dark", "Tối"]], st.set.theme, function (v) { set("theme", v); }));
    s.appendChild(seg("Cỡ chữ của mã lệnh", [[13, "Nhỏ"], [15, "Vừa"], [17, "Lớn"]], st.set.size, function (v) { set("size", v); }));
    s.appendChild(seg("Mục tiêu mỗi ngày", [[30, "30 điểm"], [50, "50 điểm"], [100, "100 điểm"]], st.set.goal, function (v) { set("goal", v); }));
    s.appendChild(el("p", "sub", "Một bài học cho khoảng 60 đến 100 điểm. Mức 50 điểm tương đương nửa bài mỗi ngày, vừa sức để giữ đều."));
    $view.appendChild(s);
    var d = el("section", "sheet stack");
    d.innerHTML = '<h3>Xóa tiến độ</h3><p class="sub">Xóa hết bài đã học, điểm và lịch ôn tập trên máy này để học lại từ đầu.</p>';
    var b = el("button", "btn", "Xóa toàn bộ tiến độ");
    b.type = "button";
    b.addEventListener("click", function () {
      if (b.dataset.sure) { HP.store.reset(); applySettings(); toast("Đã xóa tiến độ"); location.hash = "#hoc"; }
      else { b.dataset.sure = "1"; b.textContent = "Bấm lần nữa để xóa, không lấy lại được"; }
    });
    d.appendChild(b);
    $view.appendChild(d);
  }

  var installShown = "", installWatching = false;
  function installPage() {
    head("Cài app Học Python lên máy", "Cài xong, app có biểu tượng riêng, mở như mọi ứng dụng khác và học được khi không có mạng.", "them");
    var state = HP.platform.installState();
    var s = el("section", "sheet stack");
    if (state === "installed") s.innerHTML = '<h3>App đã được cài trên máy này</h3><p class="sub">Bạn đang mở app từ biểu tượng đã cài.</p>';
    else if (state === "ready") {
      s.innerHTML = '<h3>Cài ngay trên máy này</h3><p class="sub">Trình duyệt sẽ hỏi lại một lần, bạn bấm Cài đặt.</p>';
      var b = el("button", "btn primary wide", "Cài app Học Python");
      b.type = "button";
      b.addEventListener("click", function () { HP.platform.install(); });
      s.appendChild(b);
    } else if (state.indexOf("claude") === 0) {
      s.innerHTML = "<h3>Bạn đang mở app trong Claude</h3>" +
        '<p>Để cài lên <strong>điện thoại</strong> và dùng được khi không có mạng, hãy mở địa chỉ dưới đây bằng Chrome trên điện thoại rồi làm theo hướng dẫn bên dưới.</p>' +
        `<p><a href="${HP.platform.webUrl}" target="_blank" rel="noopener">${HP.platform.webUrl}</a></p>`;
      if (state !== "claude") {
        var cb = el("button", "btn primary wide", state === "claude-installed" ? "Mở app đã cài trên máy tính" : "Cài thành app trên máy tính này");
        cb.type = "button";
        cb.addEventListener("click", function () { HP.platform.install(); });
        s.appendChild(cb);
      }
    } else s.innerHTML = '<h3>Cài qua menu của trình duyệt</h3><p class="sub">Trình duyệt này chưa hiện nút cài tự động. Bạn làm theo hướng dẫn bên dưới.</p>';
    $view.appendChild(s);
    var off = HP.platform.offlineState();
    if (off === "ready") $view.appendChild(el("div", "callout good", "<strong>Đã lưu đủ về máy.</strong> Từ giờ bạn mở app và chạy Python được cả khi không có mạng."));
    else if (off === "loading") $view.appendChild(el("div", "callout", "<strong>Đang lưu app về máy</strong> (khoảng 13 MB, chỉ tải một lần). Hãy giữ app mở thêm một lát. Xong thì dòng này sẽ đổi."));
    $view.appendChild(el("section", "sheet qrbox",
      '<img src="icons/qr.svg" width="132" height="132" alt="Mã QR dẫn tới địa chỉ của app">' +
      `<div><h3>Mở app trên điện thoại</h3><p class="sub">Đưa camera điện thoại vào mã QR này, hoặc gõ địa chỉ:</p><p class="addr">${esc(HP.platform.webUrl.replace("https://", ""))}</p></div>`));
    $view.appendChild(el("section", "sheet prose",
      "<h3>Điện thoại Android (Chrome)</h3><ol><li>Mở app bằng Chrome.</li><li>Bấm nút ba chấm ở góc trên bên phải.</li><li>Chọn <strong>Thêm vào màn hình chính</strong>, rồi chọn <strong>Cài đặt</strong>.</li><li>Biểu tượng Học Python xuất hiện ở màn hình chính.</li></ol>" +
      "<h3>Điện thoại Samsung (Samsung Internet)</h3><ol><li>Bấm nút ba gạch ở góc dưới.</li><li>Chọn <strong>Thêm vào</strong>, rồi chọn <strong>Màn hình chờ</strong>.</li></ol>" +
      "<h3>iPhone, iPad (Safari)</h3><ol><li>Bấm nút Chia sẻ.</li><li>Chọn <strong>Thêm vào Màn hình chính</strong>.</li></ol>" +
      "<h3>Máy tính (Chrome hoặc Edge)</h3><ol><li>Mở app bằng Chrome hoặc Edge.</li><li>Bấm biểu tượng cài đặt ở cuối thanh địa chỉ, hoặc mở menu ba chấm, chọn <strong>Truyền, lưu và chia sẻ</strong>, rồi <strong>Cài đặt trang dưới dạng ứng dụng</strong>.</li><li>App mở trong cửa sổ riêng và có trong menu Start.</li></ol>" +
      '<div class="callout">Lần đầu mở, app tải bộ chạy Python về máy (khoảng 13 MB). Từ lần sau app chạy được cả khi không có mạng.</div>'));
    installShown = state + "|" + off;
    if (!installWatching) {
      installWatching = true;
      HP.platform.watch(function () {
        if (location.hash === "#cai-app" && HP.platform.installState() + "|" + HP.platform.offlineState() !== installShown) route();
      });
    }
  }

  function transfer() {
    head("Chuyển tiến độ sang máy khác", "Tiến độ lưu riêng trên từng máy. Dùng mã dưới đây để mang sang máy khác; hai bên sẽ được gộp lại, không mất gì.", "them");
    if (HP.platform.inClaude) $view.appendChild(el("div", "callout", esc(HP.platform.syncInfo() || "Khi mở trong Claude, tiến độ được lưu theo tài khoản Claude của bạn.")));
    var a = el("section", "sheet stack");
    a.innerHTML = '<h3>Bước 1. Ở máy đang có tiến độ</h3><div class="field"><label for="code-out">Mã tiến độ của máy này</label><textarea class="box" id="code-out" readonly></textarea></div>';
    a.querySelector("textarea").value = HP.store.exportCode();
    var cp = el("button", "btn", "Chép mã");
    cp.type = "button";
    cp.addEventListener("click", function () {
      var ta = a.querySelector("textarea");
      try { navigator.clipboard.writeText(ta.value).then(function () { toast("Đã chép mã"); }, function () { ta.select(); toast("Hãy giữ tay vào ô mã rồi chọn Sao chép"); }); }
      catch (e) { ta.select(); toast("Hãy giữ tay vào ô mã rồi chọn Sao chép"); }
    });
    a.appendChild(cp);
    a.appendChild(el("p", "sub", "Gửi mã này cho chính mình qua Zalo hoặc email, rồi mở trên máy kia."));
    $view.appendChild(a);
    var b = el("section", "sheet stack");
    b.innerHTML = '<h3>Bước 2. Ở máy muốn nhận</h3><div class="field"><label for="code-in">Dán mã vào đây</label><textarea class="box" id="code-in" placeholder="HP1:..."></textarea></div>';
    var go = el("button", "btn primary", "Nhập tiến độ");
    go.type = "button";
    go.addEventListener("click", function () {
      if (HP.store.importCode(b.querySelector("textarea").value)) { applySettings(); toast("Đã gộp tiến độ"); location.hash = "#hoc"; }
      else toast("Mã chưa đúng. Hãy chép lại toàn bộ mã, bắt đầu bằng HP1:");
    });
    b.appendChild(go);
    $view.appendChild(b);
  }

  function about() {
    head("Giới thiệu", "", "them");
    var ex = Object.keys(exById).length;
    $view.appendChild(el("section", "sheet prose",
      `<p><strong>Học Python</strong> là app tự học lập trình Python bằng tiếng Việt, đi từ con số 0. App có ${C.chapters.length} chương, ${order.length} bài học và ${ex} bài tập.</p>` +
      "<p>Mã Python chạy <strong>ngay trên máy của bạn</strong> bằng Pyodide, tức là bản Python 3.14 thật chạy trong trình duyệt. Mã bạn viết không gửi lên máy chủ nào; chỉ khi bạn bấm Hỏi Claude thì câu hỏi mới được chuyển cho Claude. Sau lần mở đầu tiên, app chạy được khi không có mạng.</p>" +
      "<ul><li><strong>Học</strong>: lộ trình bài học ngắn, mỗi bài 6 đến 10 phút. Trong bài, bấm mũi tên trái để xem lại bước trước, hoặc bấm ô số bước ở góc trên để mở danh sách các bước. Bài đã học xong mở lại được để xem lý thuyết. Ở bài viết chương trình, nút Xóa hết xóa sạch khung để gõ lại từ đầu; lỡ bấm thì bấm Lấy lại.</li><li><strong>Luyện thêm</strong>: mỗi bài học có thêm 5 đến 8 bài tập, mở ra sau khi học xong bài đó.</li><li><strong>Ôn tập</strong>: câu hỏi cũ quay lại theo lịch ngắt quãng.</li><li><strong>Sân chơi</strong>: viết và chạy chương trình tùy ý.</li><li><strong>Sổ tay</strong>: tra nhanh cú pháp.</li></ul>" +
      `<p class="sub">Phiên bản ${VERSION}. Chữ: Be Vietnam Pro, Patrick Hand, JetBrains Mono.</p>`));
  }

  /* ---------- khởi động ---------- */
  HP.store.load();
  applySettings();
  fetch("data/content.json").then(function (r) { return r.json(); }).then(function (data) {
    C = data;
    index();
    window.addEventListener("hashchange", route);
    route();
    HP.platform.init();
    HP.platform.watch(function () { if ((location.hash || "#hoc") === "#hoc" && !player) route(); });
    setTimeout(function () { HP.runner.start(); }, 1200);
  }).catch(function () {
    $view.innerHTML = '<section class="sheet stack"><h2>Chưa tải được bài học</h2><p class="sub">Hãy kiểm tra mạng rồi mở lại app.</p></section>';
  });
  document.addEventListener("visibilitychange", function () { if (document.hidden) HP.store.save(true); });
  HP.debug = { lessons: function () { return order; }, ex: function () { return exById; } };
})();
