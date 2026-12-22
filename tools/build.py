#!/usr/bin/env python3
"""Dựng nội dung app Học Python.

Đọc các tệp content/*.txt (bài học), content/sotay.txt, content/meohoc.txt, content/caipython.txt, content/tulieu.json,
chạy thử mọi đoạn mã bằng chính bộ chạy của app (docs/js/harness.py) để lấy kết quả đúng,
rồi ghi docs/data/content.json.

Dùng:  python3 -I tools/build.py            (dựng)
       python3 -I tools/build.py --check    (chỉ kiểm, không ghi)

Cú pháp tệp bài học, xem content/HUONG-DAN.md.
"""
import hashlib
import html
import importlib.util
import json
import os
import re
import signal
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "content"
OUT = ROOT / "docs" / "data" / "content.json"

spec = importlib.util.spec_from_file_location("hp_harness", ROOT / "docs" / "js" / "harness.py")
harness = importlib.util.module_from_spec(spec)
spec.loader.exec_module(harness)

errors = []
warnings = []
where = ["?"]


def err(msg):
    errors.append(f"{where[0]}: {msg}")


def warn(msg):
    warnings.append(f"{where[0]}: {msg}")


# ---------- chạy mã ----------
class _Timeout(Exception):
    pass


def _alarm(signum, frame):
    raise _Timeout()


def run(code, stdin=(), post="", setup="", echo=False, seed=1):
    signal.signal(signal.SIGALRM, _alarm)
    signal.alarm(5)
    cwd = os.getcwd()
    try:
        with tempfile.TemporaryDirectory() as d:
            os.chdir(d)
            try:
                return json.loads(harness._hp_run(code, json.dumps(list(stdin)), post, seed, 60000, echo, setup))
            finally:
                os.chdir(cwd)
    except _Timeout:
        return {"status": "timeout", "out": ""}
    finally:
        signal.alarm(0)


def norm(s):
    lines = [ln.rstrip() for ln in s.replace("\r\n", "\n").split("\n")]
    while lines and lines[-1] == "":
        lines.pop()
    return "\n".join(lines)


# ---------- chữ có định dạng ----------
def inline(s):
    spans = []

    def keep(m):
        spans.append("<code>" + html.escape(m.group(1), quote=False) + "</code>")
        return f"\x00{len(spans) - 1}\x00"

    s = re.sub(r"`([^`]+)`", keep, s)
    s = html.escape(s, quote=False)
    s = re.sub(r"\*\*(.+?)\*\*", r"<strong>\1</strong>", s)
    s = re.sub(r"(?<![\w*])\*(\S(?:.*?\S)?)\*(?![\w*])", r"<em>\1</em>", s)
    s = re.sub(r"\[([^\]]+)\]\((https://[^)\s]+)\)", r'<a href="\2" target="_blank" rel="noopener">\1</a>', s)
    return re.sub(r"\x00(\d+)\x00", lambda m: spans[int(m.group(1))], s)


def text_html(lines):
    """Đoạn văn, gạch đầu dòng, ghi chú (> ...), cảnh báo (!> ...), bảng (| a | b |)."""
    out = []
    i = 0
    n = len(lines)
    while i < n:
        ln = lines[i]
        if not ln.strip():
            i += 1
            continue
        if ln.startswith("- "):
            items = []
            while i < n and lines[i].startswith("- "):
                items.append("<li>" + inline(lines[i][2:].strip()) + "</li>")
                i += 1
            out.append("<ul>" + "".join(items) + "</ul>")
        elif re.match(r"\d+\. ", ln):
            items = []
            while i < n and re.match(r"\d+\. ", lines[i]):
                items.append("<li>" + inline(re.sub(r"^\d+\. ", "", lines[i]).strip()) + "</li>")
                i += 1
            out.append("<ol>" + "".join(items) + "</ol>")
        elif ln.startswith("> ") or ln.startswith("!> "):
            kind = "warn" if ln.startswith("!") else "note"
            buf = []
            while i < n and (lines[i].startswith("> ") or lines[i].startswith("!> ")):
                buf.append(lines[i].split("> ", 1)[1].strip())
                i += 1
            out.append(f'<div class="callout {kind}">' + inline(" ".join(buf)) + "</div>")
        elif ln.startswith("|"):
            rows = []
            while i < n and lines[i].startswith("|"):
                cells = re.split(r"(?<!\\)\|", lines[i].strip().strip("|"))
                rows.append([c.strip().replace("\\|", "|") for c in cells])
                i += 1
            head = "<tr>" + "".join(f"<th>{inline(c)}</th>" for c in rows[0]) + "</tr>"
            body = "".join("<tr>" + "".join(f"<td>{inline(c)}</td>" for c in r) + "</tr>" for r in rows[1:])
            out.append(f'<div class="tablewrap"><table><thead>{head}</thead><tbody>{body}</tbody></table></div>')
        else:
            buf = []
            while i < n and lines[i].strip() and not re.match(r"(- |\d+\. |> |!> |\|)", lines[i]):
                buf.append(lines[i].strip())
                i += 1
            out.append("<p>" + inline(" ".join(buf)) + "</p>")
    return "".join(out)


def attr(s):
    return html.escape(s, quote=True)


# ---------- tách khối ----------
def split_body(body):
    """Trả về danh sách ('text', [dòng]) | ('fence', tag, mã) theo đúng thứ tự."""
    segs = []
    buf = []
    i = 0
    while i < len(body):
        ln = body[i]
        if ln.startswith("```"):
            if buf:
                segs.append(("text", buf))
                buf = []
            tag = ln[3:].strip()
            i += 1
            code = []
            while i < len(body) and not body[i].startswith("```"):
                code.append(body[i])
                i += 1
            if i >= len(body):
                err("khối mã chưa đóng")
            segs.append(("fence", tag, "\n".join(code)))
        else:
            buf.append(ln)
        i += 1
    if buf:
        segs.append(("text", buf))
    return segs


def make_id(lesson, kind, *parts):
    h = hashlib.sha1("\x1f".join(parts).encode("utf-8")).hexdigest()[:7]
    return f"{lesson}-{kind}-{h}"


def take_directives(segs, names):
    """Tách các dòng 'ten: giá trị' và dòng '? giải thích' khỏi phần chữ."""
    found = {n: [] for n in names}
    why = []
    rest = []
    in_why = False
    for seg in segs:
        if seg[0] != "text":
            rest.append(seg)
            in_why = False
            continue
        keep = []
        for ln in seg[1]:
            m = re.match(r"([a-z]+):(?: (.*))?$", ln)
            if ln.startswith("? "):
                in_why = True
                why.append(ln[2:])
            elif m and m.group(1) in found:
                in_why = False
                found[m.group(1)].append(m.group(2) or "")
            elif in_why and ln.strip():
                why.append(ln)
            else:
                if ln.strip():
                    in_why = False
                keep.append(ln)
        if any(k.strip() for k in keep):
            rest.append(("text", keep))
    return found, text_html(why), rest


def fences(segs, tag):
    return [s[2] for s in segs if s[0] == "fence" and s[1].split()[0:1] == [tag]]


def question(segs):
    lines = []
    for s in segs:
        if s[0] == "text":
            lines += s[1] + [""]
    return lines


# ---------- từng loại bước ----------
def step_card(lesson, title, body):
    parts = []
    for seg in split_body(body):
        if seg[0] == "text":
            parts.append(text_html(seg[1]))
            continue
        tag, code = seg[1], seg[2]
        words = tag.split()
        kind = words[0] if words else "py"
        if kind == "py":
            parts.append(f'<pre class="code" data-py>{html.escape(code, quote=False)}</pre>')
        elif kind == "out":
            parts.append(f'<pre class="out">{html.escape(code, quote=False)}</pre>')
        elif kind == "cmd":
            parts.append(f'<pre class="code cmd">{html.escape(code, quote=False)}</pre>')
        elif kind == "run":
            m_in = re.search(r"\bin=(.*)$", tag)
            stdin = m_in.group(1).split("|") if m_in else []
            want_err = "err" in tag.split("in=")[0].split()[1:]
            r = run(code, stdin, echo=True)
            if r["status"] == "timeout":
                err("đoạn run chạy quá lâu")
            elif r["status"] == "error" and not want_err:
                err(f"đoạn run báo lỗi: {r['err']['type']}: {r['err']['msg']}\n{code}")
            elif r["status"] != "error" and want_err:
                err(f"đoạn run được ghi là có lỗi nhưng chạy tốt:\n{code}")
            parts.append(
                f'<div class="runbox" data-code="{attr(code)}" data-stdin="{attr(json.dumps(stdin, ensure_ascii=False))}"></div>'
            )
        else:
            err(f"không hiểu khối ```{tag}")
    return {"k": "card", "title": title, "html": "".join(parts)}


def step_mcq(lesson, title, body):
    segs = split_body(body)
    found, why, rest = take_directives(segs, [])
    opts = []
    ans = None
    qlines = []
    for s in rest:
        if s[0] != "text":
            continue
        for ln in s[1]:
            if ln.startswith("+ ") or ln.startswith("- "):
                if ln[0] == "+":
                    if ans is not None:
                        err("mcq có hai đáp án đúng")
                    ans = len(opts)
                opts.append(inline(ln[2:].strip()))
            else:
                qlines.append(ln)
    code = fences(rest, "py")
    if ans is None or len(opts) < 2:
        err("mcq thiếu đáp án")
    if len(set(opts)) != len(opts):
        err("mcq có đáp án trùng nhau")
    d = {"k": "mcq", "q": text_html(qlines), "opts": opts, "ans": ans, "why": why}
    if code:
        d["code"] = code[0]
    d["id"] = make_id(lesson, "mcq", d["q"], d.get("code", ""))
    return d


def step_predict(lesson, title, body):
    segs = split_body(body)
    found, why, rest = take_directives(segs, ["in"])
    code = fences(rest, "py")
    if not code:
        err("predict thiếu mã")
        return None
    stdin = found["in"][0].split("|") if found["in"] else []
    r = run(code[0], stdin)
    if r["status"] != "ok":
        err(f"predict: mã không chạy được ({r['status']}): {r.get('err')}")
    right = norm(r["out"])
    if not right:
        err("predict: mã không in ra gì")
    wrong = []
    qlines = []
    for s in rest:
        if s[0] != "text":
            continue
        for ln in s[1]:
            if ln.startswith("- "):
                wrong.append(ln[2:].rstrip().replace("\\n", "\n"))
            else:
                qlines.append(ln)
    if right in wrong:
        err(f"predict: đáp án sai trùng kết quả thật ({right!r})")
    if len(wrong) < 2:
        err("predict cần ít nhất 2 đáp án sai")
    if len(set(wrong)) != len(wrong):
        err("predict có đáp án trùng nhau")
    d = {"k": "predict", "q": text_html(qlines), "code": code[0], "opts": [right] + wrong, "ans": 0, "why": why}
    d["id"] = make_id(lesson, "predict", code[0])
    return d


def step_fill(lesson, title, body):
    segs = split_body(body)
    found, why, rest = take_directives(segs, ["bank", "in"])
    code = fences(rest, "py")
    if not code:
        err("fill thiếu mã")
        return None
    pieces = re.split(r"«(.*?)»", code[0])
    segs_out = []
    answers = []
    full = []
    for i, p in enumerate(pieces):
        if i % 2 == 0:
            if p:
                segs_out.append(p)
            full.append(p)
        else:
            alts = p.split("¦")
            answers.append(alts)
            segs_out.append(len(answers) - 1)
            full.append(alts[0])
    if not answers:
        err("fill không có chỗ trống «...»")
    program = "".join(full)
    stdin = found["in"][0].split("|") if found["in"] else []
    r = run(program, stdin)
    if r["status"] != "ok":
        err(f"fill: mã đã điền không chạy được: {r.get('err')}\n{program}")
    bank = [a[0] for a in answers]
    for b in found["bank"]:
        sep = ";;" if ";;" in b else "|"
        bank += [t.strip() for t in b.split(sep) if t.strip()]
    if len(bank) == len(answers):
        warn("fill không có từ gây nhiễu")
    d = {
        "k": "fill",
        "q": text_html(question(rest)),
        "segs": segs_out,
        "answers": answers,
        "bank": bank,
        "why": why,
        "out": norm(r["out"]),
    }
    d["id"] = make_id(lesson, "fill", code[0])
    return d


def step_parsons(lesson, title, body):
    segs = split_body(body)
    extra = []
    kept = []
    for s in segs:
        if s[0] == "text":
            lines = []
            for ln in s[1]:
                if ln.startswith("extra: "):
                    extra.append(ln[7:])
                else:
                    lines.append(ln)
            kept.append(("text", lines))
        else:
            kept.append(s)
    found, why, rest = take_directives(kept, ["in"])
    code = fences(rest, "py")
    if not code:
        err("parsons thiếu mã")
        return None
    lines = [ln for ln in code[0].split("\n") if ln.strip()]
    stdin = found["in"][0].split("|") if found["in"] else []
    r = run(code[0], stdin)
    if r["status"] != "ok":
        err(f"parsons: mã không chạy được: {r.get('err')}")
    if len(lines) < 3:
        err("parsons cần ít nhất 3 dòng")
    d = {
        "k": "parsons",
        "q": text_html(question(rest)),
        "lines": lines,
        "extra": extra,
        "why": why,
        "out": norm(r["out"]),
        "stdin": stdin,
    }
    d["id"] = make_id(lesson, "parsons", code[0])
    return d


def step_code(lesson, title, body, fix=False):
    segs = split_body(body)
    found, why, rest = take_directives(segs, ["test", "hint", "must", "ban"])
    sol = fences(rest, "solution")
    starter = (fences(rest, "starter") or [""])[0]
    post = (fences(rest, "post") or [""])[0]
    setup = (fences(rest, "setup") or [""])[0]
    if not sol:
        err("code thiếu ```solution")
        return None
    sol = sol[0]
    tests = []
    for t in found["test"] or [""]:
        stdin = t.split("|") if t != "" else []
        r = run(sol, stdin, post, setup)
        if r["status"] != "ok":
            err(f"code: lời giải không chạy được với test {stdin}: {r.get('err') or r['status']}")
        if not norm(r["out"]):
            err(f"code: lời giải không in ra gì với test {stdin}")
        tests.append({"in": stdin, "out": norm(r["out"])})
    rules = []
    for kind in ("must", "ban"):
        for m in found[kind]:
            pat, _, msg = m.partition(" :: ")
            try:
                re.compile(pat)
            except re.error as e:
                err(f"{kind}: biểu thức sai {pat!r}: {e}")
            hit = re.search(pat, sol) is not None
            if (kind == "must") != hit:
                err(f"lời giải mẫu vi phạm luật {kind}: {pat}")
            rules.append({"t": kind, "re": pat, "msg": msg or ""})
    # Mã khởi đầu không được tự qua bài
    passed = True
    for t in tests:
        r = run(starter, t["in"], post, setup) if starter.strip() else {"status": "error", "out": ""}
        if r["status"] != "ok" or norm(r["out"]) != t["out"]:
            passed = False
            break
    if passed and not any(x["t"] == "must" for x in rules):
        err("code: mã khởi đầu đã qua hết test")
    qhtml_parts = []
    for s in rest:
        if s[0] == "text":
            qhtml_parts.append(text_html(s[1]))
        elif s[1].split()[0:1] == ["py"]:
            qhtml_parts.append(f'<pre class="code" data-py>{html.escape(s[2], quote=False)}</pre>')
        elif s[1].split()[0:1] == ["out"]:
            qhtml_parts.append(f'<pre class="out">{html.escape(s[2], quote=False)}</pre>')
    d = {
        "k": "code",
        "q": "".join(qhtml_parts),
        "starter": starter,
        "solution": sol,
        "tests": tests,
        "hints": [inline(h) for h in found["hint"]],
        "why": why,
    }
    if fix:
        d["fix"] = True
    if post:
        d["post"] = post
    if setup:
        d["setup"] = setup
    if rules:
        d["rules"] = rules
    d["id"] = make_id(lesson, "code", d["q"], sol)
    return d


STEPS = {
    "card": step_card,
    "mcq": step_mcq,
    "predict": step_predict,
    "fill": step_fill,
    "parsons": step_parsons,
    "code": step_code,
    "fix": lambda lesson, title, body: step_code(lesson, title, body, fix=True),
}


def parse_lessons(path, extras_for=None):
    """Tệp bài học (#CHUONG, #BAI). Khi có extras_for (id bài -> bài), tệp là bài tập luyện thêm:
    dòng '#THEM id_bài' rồi các bước, được nối vào lesson["extra"] của bài đó."""
    chapters = []
    chapter = None
    lesson = None
    target = None  # danh sách nhận các bước
    block = None  # [kind, title, lines, lineno]
    in_fence = False

    def close():
        nonlocal block
        if block is None:
            return
        kind, title, body, lineno = block
        where[0] = f"{path.name}:{lineno} @{kind}"
        if lesson is None:
            err("khối nằm ngoài bài học")
        elif kind not in STEPS:
            err(f"không có loại @{kind}")
        else:
            st = STEPS[kind](lesson["id"], title, body)
            if st:
                target.append(st)
        block = None

    for lineno, ln in enumerate(path.read_text(encoding="utf-8").split("\n"), 1):
        if ln.startswith("```"):
            in_fence = not in_fence
        if extras_for is not None and not in_fence and ln.startswith("#THEM "):
            close()
            lid = ln[6:].strip()
            lesson = extras_for.get(lid)
            if lesson is None:
                where[0] = f"{path.name}:{lineno}"
                err(f"không có bài {lid} để gắn bài tập luyện thêm")
            else:
                target = lesson.setdefault("extra", [])
        elif extras_for is not None and not in_fence and (ln.startswith("#CHUONG ") or ln.startswith("#BAI ")):
            where[0] = f"{path.name}:{lineno}"
            err("tệp luyện thêm chỉ dùng dòng #THEM")
        elif not in_fence and ln.startswith("#CHUONG "):
            close()
            cid, title, desc = [x.strip() for x in ln[8:].split("|")]
            chapter = {"id": cid, "title": title, "desc": desc, "lessons": []}
            chapters.append(chapter)
            lesson = None
        elif not in_fence and ln.startswith("#BAI "):
            close()
            lid, title, mins, desc = [x.strip() for x in ln[5:].split("|")]
            lesson = {"id": lid, "title": title, "mins": int(mins), "desc": desc, "steps": []}
            target = lesson["steps"]
            chapter["lessons"].append(lesson)
        elif not in_fence and re.match(r"@[a-z]+( |$)", ln):
            close()
            kind, _, title = ln[1:].partition(" ")
            block = [kind, title.strip(), [], lineno]
        elif not in_fence and ln.startswith("//"):
            continue
        elif block is not None:
            block[2].append(ln)
        elif ln.strip():
            where[0] = f"{path.name}:{lineno}"
            err("dòng nằm ngoài khối: " + ln[:50])
    close()
    return chapters


def parse_sections(path):
    """Tệp gồm các mục '## Tiêu đề' rồi chữ và khối mã (sổ tay, mẹo học)."""
    secs = []
    cur = None
    in_fence = False
    for ln in path.read_text(encoding="utf-8").split("\n"):
        if ln.startswith("```"):
            in_fence = not in_fence
        if not in_fence and ln.startswith("## "):
            cur = {"title": ln[3:].strip(), "body": []}
            secs.append(cur)
        elif cur is not None:
            cur["body"].append(ln)
    out = []
    for s in secs:
        where[0] = f"{path.name} / {s['title']}"
        card = step_card("x", s["title"], s["body"])
        out.append({"title": s["title"], "html": card["html"]})
    return out


def parse_guide(path):
    """Tệp hướng dẫn chia nhóm (caipython.txt): phần mở đầu, rồi '# Tên nhóm', dòng ': ghi chú của nhóm',
    và các mục '## [khóa] Tiêu đề'. Khóa (win, mac, android, ios) để app mở sẵn mục hợp với máy đang dùng."""
    intro = []
    groups = []
    item = None
    in_fence = False
    for ln in path.read_text(encoding="utf-8").split("\n"):
        if ln.startswith("```"):
            in_fence = not in_fence
        if not in_fence and ln.startswith("# "):
            groups.append({"group": ln[2:].strip(), "note": "", "items": []})
            item = None
        elif not in_fence and ln.startswith("## "):
            if not groups:
                err(f"{path.name}: mục '{ln}' nằm trước nhóm đầu tiên")
                continue
            m = re.match(r"## (?:\[(\w+)\] )?(.+)$", ln)
            item = {"key": m.group(1) or "", "title": m.group(2).strip(), "body": []}
            groups[-1]["items"].append(item)
        elif item is not None:
            item["body"].append(ln)
        elif groups and ln.startswith(": "):
            groups[-1]["note"] = (groups[-1]["note"] + " " + ln[2:].strip()).strip()
        elif not groups:
            intro.append(ln)
    where[0] = f"{path.name} / mở đầu"
    out = {"intro": step_card("x", "", intro)["html"], "groups": []}
    for g in groups:
        items = []
        for it in g["items"]:
            where[0] = f"{path.name} / {it['title']}"
            items.append({"key": it["key"], "title": it["title"], "html": step_card("x", it["title"], it["body"])["html"]})
        out["groups"].append({"group": g["group"], "note": inline(g["note"]) if g["note"] else "", "items": items})
    return out


def main():
    check = "--check" in sys.argv
    chapters = []
    for p in sorted(SRC.glob("c[0-9]*.txt")):
        chapters += parse_lessons(p)
    by_id = {le["id"]: le for ch in chapters for le in ch["lessons"]}
    for p in sorted(SRC.glob("x[0-9]*.txt")):
        parse_lessons(p, extras_for=by_id)
    seen = {}
    counts = {}
    n_extra = 0
    for ch in chapters:
        for le in ch["lessons"]:
            where[0] = le["id"]
            if not le["steps"]:
                err("bài không có bước nào")
            if sum(1 for s in le["steps"] if s["k"] != "card") < 3:
                warn("bài có dưới 3 bài tập")
            n_extra += sum(1 for s in le.get("extra", []) if s["k"] != "card")
            for st in le["steps"] + le.get("extra", []):
                counts[st["k"]] = counts.get(st["k"], 0) + 1
                if "id" in st:
                    if st["id"] in seen:
                        err(f"trùng mã bài tập {st['id']}")
                    seen[st["id"]] = 1
    data = {
        "chapters": chapters,
        "cheats": parse_sections(SRC / "sotay.txt") if (SRC / "sotay.txt").exists() else [],
        "tips": parse_sections(SRC / "meohoc.txt") if (SRC / "meohoc.txt").exists() else [],
        "resources": json.loads((SRC / "tulieu.json").read_text(encoding="utf-8")) if (SRC / "tulieu.json").exists() else [],
        "setup": parse_guide(SRC / "caipython.txt") if (SRC / "caipython.txt").exists() else {"intro": "", "groups": []},
    }
    n_lessons = sum(len(c["lessons"]) for c in chapters)
    for ch in chapters:
        print(f"  {ch['id']}  {ch['title']}: " + ", ".join(f"{le['id']}({len(le['steps'])}+{len(le.get('extra', []))})" for le in ch["lessons"]))
    print(f"{len(chapters)} chương, {n_lessons} bài, các bước: {counts}")
    n_ex = sum(v for k, v in counts.items() if k != "card")
    print(f"bài tập: {n_ex}, trong đó luyện thêm: {n_extra}")
    for w in warnings:
        print("LƯU Ý  ", w)
    for e in errors:
        print("LỖI    ", e)
    if errors:
        print(f"{len(errors)} lỗi, không ghi tệp.")
        sys.exit(1)
    if not check:
        OUT.parent.mkdir(parents=True, exist_ok=True)
        OUT.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
        print(f"Đã ghi {OUT.relative_to(ROOT)} ({OUT.stat().st_size // 1024} KB)")


if __name__ == "__main__":
    main()
