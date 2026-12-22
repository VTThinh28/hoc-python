# Cách viết bài học

Mỗi chương là một tệp `content/cN.txt`. Dựng bằng `python3 -I tools/build.py`. Công cụ dựng chạy mọi đoạn mã, nên bài sai sẽ bị báo ngay.

```
#CHUONG c9 | Tên chương | Mô tả ngắn
#BAI c9l1 | Tên bài | số phút | Mô tả ngắn
```

Trong mỗi bài là các bước, mỗi bước mở bằng một dòng `@loại`. Dòng bắt đầu bằng `//` (ngoài khối mã) là ghi chú.

## Chữ trong bài

Đoạn văn, `- gạch đầu dòng`, `1. danh sách số`, `> ghi chú`, `!> cảnh báo`, bảng `| a | b |` (hàng đầu là tiêu đề, dấu `|` trong ô viết là `\|`), `` `mã` ``, `**đậm**`, `*nghiêng*`, `[chữ](https://...)`.

Khối mã:

| Khối | Ý nghĩa |
| --- | --- |
| ```` ```py ```` | mã chỉ để đọc |
| ```` ```out ```` | kết quả mẫu |
| ```` ```run ```` | ô chạy thử, người học sửa và chạy được |
| ```` ```run in=a\|b ```` | ô chạy thử có `input()`; `a`, `b` là dữ liệu để công cụ dựng chạy kiểm |
| ```` ```run err ```` | ô chạy thử cố ý gây lỗi |

## Các loại bước

**@card Tiêu đề**: bài giảng.

**@mcq**: câu hỏi, có thể kèm khối `py`; `+ đáp án đúng`, `- đáp án sai`, `? giải thích`.

**@predict**: đoán kết quả. Khối `py`, các dòng `- đáp án sai` (ít nhất 2, xuống dòng viết là `\n`), `? giải thích`. Đáp án đúng do công cụ dựng tự chạy mã mà có. Thêm `in: a|b` nếu mã có `input()`.

**@fill**: điền chỗ trống. Khối `py` có chỗ trống `«đáp án»` (nhiều đáp án chấp nhận được: `«a¦b»`), `bank: x | y` là các từ gây nhiễu (từ có chứa `|` thì ngăn bằng `;;`).

**@parsons**: xếp dòng lệnh. Khối `py` là chương trình đúng (từ 3 dòng), `extra: dòng gây nhiễu`.

**@code Tiêu đề** và **@fix**: viết chương trình, sửa lỗi. Đề bài, rồi:

- ```` ```starter ````: mã cho sẵn (không được tự qua bài).
- ```` ```solution ````: lời giải mẫu, bắt buộc.
- `test: a|b`: một lần chấm với dữ liệu nhập `a`, `b`. Không có dòng `test:` thì chấm một lần không nhập gì.
- ```` ```post ````: mã chạy sau bài làm để chấm (dùng cho bài viết hàm). Khi có `post`, app chỉ so phần do `post` in ra.
- ```` ```setup ````: mã chạy trước bài làm, ví dụ tạo sẵn tệp.
- `hint: ...`: gợi ý, hiện lần lượt.
- `must: biểu_thức_chính_quy :: lời nhắc`, `ban: ... :: ...`: bài làm phải có, không được có.
- `? lời nhận xét khi làm đúng`.

Khi chấm, app không in lời mời của `input()`, nên người học đặt lời mời tùy ý.

## Bài tập luyện thêm (`xN.txt`)

Mỗi chương có thêm một tệp `content/xN.txt` chứa bài tập luyện thêm. Tệp này không có `#CHUONG` hay `#BAI`. Mỗi phần mở bằng dòng `#THEM mã_bài` (ví dụ `#THEM c3l2`), theo sau là các bước viết như trong bài học, thường không có `@card`. Trong app, phần này hiện thành dòng "Luyện thêm" dưới bài học, mở ra sau khi người học làm xong bài.

Bài tập luyện thêm chỉ dùng kiến thức đã dạy tới bài đó. Kết quả phải cố định: tránh in số ngẫu nhiên, tránh phép làm tròn rơi đúng điểm giữa.

## Tệp khác

- `sotay.txt`, `meohoc.txt`: các mục `## Tiêu đề`, nội dung viết như bước `@card`.
- `tulieu.json`: danh sách nhóm tư liệu `{group, note, items: [{name, url, desc, tags}]}`.

## Mục "Bắt đầu ở đây": cài Python (`caipython.txt`)

Tệp này thành trang đầu tiên trên màn hình Học. Cấu trúc:

- Phần chữ trước nhóm đầu tiên là lời mở đầu.
- `# Tên nhóm` mở một nhóm. Dòng `: ghi chú` ngay dưới là lời dẫn của nhóm.
- `## [khóa] Tiêu đề` mở một mục gập lại được. Khóa là `win`, `mac`, `android` hoặc `ios`; app mở sẵn mục hợp với máy đang dùng. Mục không cần khóa thì viết `## Tiêu đề`.
- Trong mục, viết như thẻ bài giảng. Lệnh gõ ở Terminal để trong khối ```` ```cmd ````, app không tô màu kiểu Python.

Số phiên bản và tên app trong tệp này đổi theo thời gian, nên xem lại python.org mỗi khi sửa.

