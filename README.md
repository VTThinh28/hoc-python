# Học Python

App tự học lập trình Python bằng tiếng Việt, đi từ con số 0. Cài được trên điện thoại và máy tính, chạy được khi không có mạng.

Mở app: https://vtthinh28.github.io/hoc-python/

## App có gì

- **8 chương, 42 bài học ngắn**: mỗi bài đi từ ví dụ chạy được, qua đoán kết quả, điền chỗ trống, xếp dòng lệnh, rồi mới tự viết chương trình.
- **Python thật chạy ngay trong trình duyệt** (Pyodide 314.0.8, Python 3.14), không cần cài gì thêm.
- **Ôn tập ngắt quãng**: câu hỏi cũ quay lại sau 1, 3, 7, 14, 30, 60 ngày.
- **Sân chơi** để viết chương trình tùy ý, **Sổ tay** tra nhanh cú pháp, trang **Cách học hiệu quả** và **Tư liệu chọn lọc**.
- Ví dụ lấy từ Toán phổ thông và công việc của giáo viên: ƯCLN, số nguyên tố, phương trình bậc hai, bảng tần số, sổ điểm, sinh phiếu bài tập.

## Cấu trúc kho

| Thư mục | Nội dung |
| --- | --- |
| `docs/` | App đã dựng xong. GitHub Pages phát từ nhánh `gh-pages`, là bản tách của thư mục này |
| `docs/js/` | Mã của app; `harness.py` là bộ chạy và chấm bài dùng chung cho app và công cụ dựng |
| `docs/pyodide/` | Pyodide tự lưu trữ, để app chạy được khi không có mạng |
| `content/` | Bài học viết bằng văn bản thuần, xem `content/HUONG-DAN.md`. `c1.txt` đến `c8.txt` là bài học, `x1.txt` đến `x8.txt` là bài tập luyện thêm của từng bài, `caipython.txt` là mục đầu tiên: hướng dẫn cài Python và lưu ý khi dùng |
| `tools/build.py` | Dựng `content/` thành `docs/data/content.json`, chạy kiểm mọi đoạn mã |
| `tools/t_*.cjs` | Chạy thử app trong Chrome không giao diện |
| `trang-claude/` | Trang lối vào đặt trong Claude: nút mở app, mã QR, cách cài. Trang trong Claude không tải được Pyodide nên không chạy app ở đó |

## Sửa bài học

```
python3 -I tools/build.py
```

Lệnh này đọc `content/*.txt`, chạy mọi ví dụ và lời giải bằng Python thật để lấy kết quả đúng, báo lỗi nếu có bài sai, rồi ghi `docs/data/content.json`.

Chạy thử app trên máy:

```
cd docs && python3 -m http.server 8765
NODE_PATH=$(npm root -g) node tools/t_app.cjs mobile     # đi hết 42 bài như người học
EXTRA=1 NODE_PATH=$(npm root -g) node tools/t_app.cjs mobile   # đi hết phần luyện thêm của 42 bài
NODE_PATH=$(npm root -g) node tools/t_nav.cjs            # thử nút quay lại, danh sách bước, xem lại bài, luyện thêm, nút Xóa hết
NODE_PATH=$(npm root -g) node tools/t_offline.cjs        # thử khi mất mạng
```

## Đưa bản mới lên trang

```
git push origin main
git push origin $(git subtree split --prefix docs main):refs/heads/gh-pages
```

Vỏ app (HTML, CSS, JS, dữ liệu bài học) lấy bản trên mạng trước, nên máy đã cài tự nhận bản mới khi có mạng. Khi thêm tệp mới vào vỏ app thì ghi tệp đó vào `SHELL_FILES` và tăng số trong `SHELL` ở `docs/sw.js`, để tệp được lưu sẵn cho lúc mất mạng.

## Giấy phép của các phần đi kèm

Pyodide (MPL-2.0), phông Be Vietnam Pro, Patrick Hand, JetBrains Mono (SIL Open Font License 1.1).
