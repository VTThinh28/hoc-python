# Học Python: bộ chạy bài (dùng chung cho app trong trình duyệt và công cụ dựng nội dung)
# _hp_run chạy mã của người học, thu kết quả in ra, lỗi, và báo khi chương trình cần nhập thêm.
import sys, io, builtins, traceback, linecache, random, json

_HP_FILES = ("main.py", "kiem_tra.py", "chuan_bi.py")


class _HPLimit(BaseException):
    pass


class _HPNeedInput(BaseException):
    pass


class _HPOut(io.TextIOBase):
    def __init__(self, cap):
        self.parts = []
        self.n = 0
        self.cap = cap

    def writable(self):
        return True

    def write(self, s):
        s = str(s)
        self.n += len(s)
        if self.n > self.cap:
            raise _HPLimit()
        self.parts.append(s)
        return len(s)

    def flush(self):
        pass

    def getvalue(self):
        return "".join(self.parts)


def _hp_fmt(e):
    line = None
    if isinstance(e, SyntaxError) and e.filename in _HP_FILES:
        text = "".join(traceback.format_exception_only(type(e), e))
        if e.filename == "main.py":
            line = e.lineno
        msg = e.msg or str(e)
    else:
        tb = e.__traceback__
        while tb is not None and tb.tb_frame.f_code.co_filename not in _HP_FILES:
            tb = tb.tb_next
        text = "".join(traceback.format_exception(type(e), e, tb))
        t = tb
        while t is not None:
            if t.tb_frame.f_code.co_filename == "main.py":
                line = t.tb_lineno
            t = t.tb_next
        msg = str(e)
    return {"type": type(e).__name__, "msg": msg, "line": line, "text": text}


def _hp_src(name, code):
    linecache.cache[name] = (len(code), None, code.splitlines(True), name)
    return compile(code, name, "exec")


def _hp_run(code, stdin_json="[]", post="", seed=None, cap=60000, echo=False, setup=""):
    stdin = json.loads(stdin_json)
    out = _HPOut(cap)
    it = iter(stdin)

    def _input(prompt=""):
        # Khi chấm bài (echo=False) không in lời mời nhập, để người học đặt lời mời tùy ý.
        if echo:
            out.write(str(prompt))
        try:
            line = next(it)
        except StopIteration:
            raise _HPNeedInput(str(prompt)) from None
        if echo:
            out.write(str(line) + "\n")
        return str(line)

    old = (sys.stdout, sys.stderr, builtins.input)
    sys.stdout = out
    sys.stderr = out
    builtins.input = _input
    if isinstance(seed, (int, float)):
        random.seed(int(seed))
    g = {"__name__": "__main__"}
    res = {"status": "ok"}
    try:
        if setup:
            exec(_hp_src("chuan_bi.py", setup), g)
        exec(_hp_src("main.py", code), g)
        if post:
            # Bài chấm bằng đoạn kiểm tra: chỉ so phần do đoạn kiểm tra in ra,
            # nên người học cứ việc để lại các lệnh print chạy thử của mình.
            out.parts.clear()
            out.n = 0
            exec(_hp_src("kiem_tra.py", post), g)
    except _HPNeedInput as e:
        res = {"status": "input", "prompt": str(e)}
    except _HPLimit:
        res = {
            "status": "error",
            "err": {"type": "QuaNhieu", "msg": "Chương trình in ra quá nhiều.", "line": None, "text": ""},
        }
    except SystemExit:
        pass
    except BaseException as e:
        res = {"status": "error", "err": _hp_fmt(e)}
    finally:
        sys.stdout, sys.stderr, builtins.input = old
    res["out"] = out.getvalue()
    return json.dumps(res)
