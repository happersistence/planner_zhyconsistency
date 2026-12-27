# Tài liệu kỹ thuật

[Về trang chính](../README.md)

- [Tổng quan](#tổng-quan)
- [Cấu trúc thư mục](#cấu-trúc-thư-mục)
- [Phần tự hiểu và gợi ý](#phần-tự-hiểu-và-gợi-ý)
- [Thang bo góc](#thang-bo-góc)
- [Màu từng phần](#màu-từng-phần)
- [Dữ liệu](#dữ-liệu)
- [API](#api)
- [Lưu và gộp thay đổi](#lưu-và-gộp-thay-đổi)
- [Bảo mật](#bảo-mật)
- [Thêm một trang mới](#thêm-một-trang-mới)
- [Phát triển và kiểm tra](#phát-triển-và-kiểm-tra)

## Tổng quan

Planner gồm một server Node.js trong một file và giao diện JavaScript thuần. Không có `npm install`, không có bước build. Thư viện ngoài đã nằm sẵn trong `public/vendor`.

```mermaid
flowchart LR
  PC["Trình duyệt trên máy tính"] -->|"127.0.0.1:4321"| S["server.js"]
  DT["Điện thoại cùng Wi-Fi"] -->|"cổng 4322, cần PIN"| S
  S --> P["public/<br>giao diện"]
  S --> J["planner.json"]
  S --> U["uploads/"]
  J -->|"mỗi ngày một bản"| B["backups/"]
```

| Biến môi trường | Mặc định | Ý nghĩa |
|---|---|---|
| `PORT` | `4321` | Cổng trên máy tính. Cổng cho điện thoại là `PORT + 1` |
| `PLANNER_DATA` | `~/planner-data` | Thư mục dữ liệu |

Tham số `--open` mở trình duyệt sau khi server chạy.

## Cấu trúc thư mục

```text
server.js              server, API, sao lưu, chế độ Wi-Fi
gcal.js                tải và đọc lịch Google (iCal), tính lịch lặp
start-planner.bat      khởi động trên Windows
public/
├── index.html         danh sách file CSS và JS, nạp theo thứ tự
├── core.js            hàm tạo giao diện, dữ liệu, điều hướng, hộp thoại
├── gcal.js            sự kiện Google cho trang Lịch, Tổng quan; hộp nối lịch
├── todos.js           việc theo ngày: dời, lặp lại. Đọc việc bằng `Todos.of(y, m, d)`
├── smart.js           đọc câu gõ tự nhiên, gợi ý hôm nay, xếp giờ giúp
├── find.js            ô tìm kiếm và ghi nhanh, phím tắt
├── remind.js          nhắc nhở và hộp cài đặt
├── import.js          đọc sao kê CSV, XLSX
├── custom.js          tuỳ biến: danh sách sửa được, mốc số, menu
├── look.js            hộp Giao diện, dọn file
├── fit.js             tự canh ảnh vào khung, hộp Chỉnh khung
├── motion.js          hiệu ứng, hạt bay, sticker động
├── money.js           tính toán tiền bạc, đọc câu ghi nhanh
├── almanac.js         âm lịch, hoàng đạo, tứ trụ
├── battu.js           phần luận của tứ trụ
├── tuvi.js            lá số Tử vi
├── astro.js           bản đồ sao phương Tây
├── luan.js            ghép ba hệ thành lời luận
├── tarot.js           78 lá bài, tarot-more.js là phần mở rộng
├── icons.js           icon và bộ hình nền của từng trang
├── pages/             mỗi file vẽ một hoặc vài trang
├── css/, style.css    kiểu dáng
└── fonts/, tarot/, vendor/
```

Các file trong `public` dùng chung phạm vi toàn cục, nên thứ tự trong `index.html` quan trọng.

File trong `public` được gửi kèm `ETag` và nén gzip. File chưa đổi thì server chỉ trả `304`, nên mở lại trên điện thoại nhanh hơn.

## Phần tự hiểu và gợi ý

Tất cả là luật viết tay chạy trong trình duyệt, không gọi dịch vụ AI nào.

**Đọc câu.** `Smart.read(câu, loại?)` tách dần lặp lại, ngày, thời lượng và giờ khỏi câu, phần còn lại là tên việc. Kết quả có `kind`, `text`, `p` (ngày), `at`, `len` (phút), `rep` và `can` (các loại đổi được). Số tiền do `Money.parse` đọc. `Smart.keep(kết quả)` ghi vào dữ liệu kèm hoàn tác. Thứ tự chọn loại: chữ mở đầu (`nk:`, `mục tiêu:`), quãng đường, số tiền, thời gian học, dịp kỷ niệm, rồi mới tới việc. Câu có ngày sắp tới hoặc có giờ thì luôn là việc, kể cả khi có số tiền.

**Gợi ý.** `Smart.brief()` trả danh sách `{id, w, ico, title, text, acts}`, `w` càng lớn càng đứng trước. Thêm gợi ý mới bằng một dòng `add(...)`. `id` phải ổn định vì `settings.snoozed` ghi theo nó.

**Nhắc nhở.** `Remind.due(ngày, phút)` trả những gì tới giờ, `Remind.tick()` chạy mỗi 20 giây. Khoá đã nhắc nằm trong `localStorage`, nên mở nhiều tab vẫn chỉ nhắc một lần.

**Sao kê.** `Import.xlsx` tự mở file zip bằng `DecompressionStream`. `Import.guessCols` tìm dòng tiêu đề trong 40 dòng đầu, không có thì đoán từ nội dung các cột. Trùng được xét theo ngày, chiều và số tiền, tính cả số lần xuất hiện.

## Thang bo góc

Đừng gõ số px. Mọi cỡ tính từ `--r` (người dùng chỉnh, 4 đến 32), mỗi bậc hơn kém nhau √φ ≈ 1,272, cách một bậc là φ ≈ 1,618. φ được chọn để các cỡ cách đều nhau, không phải vì có bằng chứng là nó đẹp hơn.

| Biến | Khi `--r` = 20 | Dùng cho |
|---|---|---|
| `--r-xl` | 32 | Hộp thoại, thanh menu điện thoại |
| `--r-l` | 25 | Ô ảnh lớn: Side Quest, Vision, Top |
| `--r-b` | 20 | Thẻ, bảng |
| `--r-m` | 16 | Khối trong thẻ, ô ngày |
| `--r-s` | 12 | Ô nhập, dòng danh sách |
| `--r-xs` | 10 | Nhãn, ảnh nhỏ |
| `--r-2xs` | 8 | Việc trong ô lịch |
| `--r-3xs` | 5 | Chấm, cột biểu đồ |

- Khối nằm sát mép khối khác: `max(var(--r-3xs), calc(<bán kính ngoài> - <khoảng cách>))`, để hai đường cong đồng tâm.
- Kèm `corner-shape: var(--cs)` để có góc cong mềm. Trình duyệt có hỗ trợ thì bán kính tự tăng 14%, chưa hỗ trợ (Safari, Firefox) thì là góc tròn thường.
- Nút, thanh chọn: `99px`. Hình tròn: `50%`. Hai loại này không kèm `corner-shape`.

## Màu từng phần

Danh sách phần nằm ở `PAINT` trong `look.js`. Mỗi phần có màu thì `body` mang lớp `p-<phần>` và hai biến `--c-<phần>`, `--i-<phần>` (chữ đọc được trên màu đó). Luật nằm trong `css/paint.css`, nạp sau cùng. Thêm phần mới: một dòng trong `PAINT`, một luật trong `paint.css`, một phần tử `data-p` trong khung xem thử (hoặc xử lý riêng trong `seen` như hộp thoại).

## Dữ liệu

`planner.json` là một đối tượng, mỗi khoá là một **mục** được lưu độc lập:

| Khoá | Nội dung |
|---|---|
| `settings` | Giao diện chung (`look`), giao diện từng trang (`looks`), trong đó `dark` là off, on hoặc auto, `tone` là độ đậm nền, `wall: {k: 'mix', c, a, s}` là nền tự pha, `paint: {day, night}` là màu từng phần, màu, sticker, ảnh, font, cảm xúc tự tạo (`moods`), danh sách đã sửa (`custom`), mốc số (`nums`), gợi ý tiền đã ẩn (`hidden`), gợi ý hôm nay đang ẩn (`snoozed`), nhắc nhở (`remind`), hạn mức chung (`expenseLimit`) và riêng từng tháng (`limits`) |
| `profile` | Tên, ngày giờ sinh, nơi sinh, giới tính |
| `month/Y-M` | To-do, tâm trạng và bài nhật ký theo ngày. Việc có `at`, `len` (phút) là đã xếp giờ ở trang Lịch, `cal` là mã lịch (danh sách `cals` trong Tuỳ biến). `skip` là các chuỗi lặp đã bỏ ở ngày đó |
| `repeat` | Quy tắc lặp của to-do. Lần lặp được tính khi xem, chỉ ghi vào `month` khi bạn tick, sửa hoặc dời |
| `overview/Y` | Ghi chú trên lịch năm |
| `habit/Y`, `study/Y` | Thói quen, giờ học |
| `walk/Y` | Jogging: `goal` (km cả năm), `logs` gồm `{id, m, d, km, note}` |
| `goals/Y`, `vision/Y`, `quest/Y` | Mục tiêu, Vision Board, Side Quest |
| `top/Y` | Top of the Year: mỗi khung một danh sách, thứ tự trong danh sách là hạng |
| `review/Y`, `review/Y-M` | Review năm và tuần; review tháng và ngày |
| `expense/Y-M` | Thu chi trong tháng |
| `money` | Ví, ngân sách, hoá đơn, khoản vay, hũ tiết kiệm, từ đã học |
| `tarot/Y` | Lá mỗi ngày và các lần trải bài |
| `content`, `syllabus` | Bảng tự do |

`Y` là năm bốn chữ số, `M` là tháng không có số 0 ở đầu, ví dụ `month/2026-3`. Khoá phải khớp `^[a-z]+(\/[0-9]{4}(-[0-9]{1,2})?)?$`.

Một bài nhật ký trong `month/Y-M` → `days[ngày].notes`:

```json
{
  "id": "k3f9",
  "at": "2026-12-27T08:10",
  "title": "Cà phê sáng",
  "text": "Viết xong kế hoạch tuần.",
  "tags": ["bình yên"],
  "photos": ["/uploads/43a3f762e1c1c07efbea.webp"],
  "rx": { "post": ["💗"], "l:0": ["🔥"] },
  "cms": [{ "id": "p01x", "at": "2026-12-27T21:00", "text": "Vui thật", "rx": [] }]
}
```

`rx` chứa cảm xúc: `post` cho cả bài, `l:0` cho dòng đầu tiên. `cms` là bình luận.

## API

| Phương thức | Đường dẫn | Việc |
|---|---|---|
| `GET` | `/api/state` | Toàn bộ dữ liệu, `rev` và dấu của từng mục |
| `GET` | `/api/rev` | Số phiên bản hiện tại, giao diện hỏi mỗi 4 giây |
| `PUT` | `/api/doc/<khoá>` | Ghi một mục, tối đa 5 MB. Trả `409` kèm bản mới nếu mục đã bị sửa ở nơi khác |
| `POST` | `/api/upload` | Tải file lên, tối đa 20 MB. Trả `{ "url": "/uploads/..." }` |
| `GET` | `/api/uploads` | Danh sách file, dung lượng, thời gian |
| `DELETE` | `/api/uploads/<tên>` | Xoá hẳn một file |
| `PUT` | `/api/wifi` | Bật, tắt chế độ điện thoại, đổi PIN. Chỉ gọi được từ máy tính |
| `GET` | `/api/gcal?from=&to=` | Sự kiện Google trong khoảng ngày, tối đa 62 ngày. Không bao giờ trả link iCal |
| `PUT` | `/api/gcal` | Nối, ngắt, đổi tên, đổi màu lịch Google. Chỉ gọi được từ máy tính |
| `POST` | `/api/quit` | Tắt server. Chỉ gọi được từ máy tính |
| `POST` | `/api/login` | Đăng nhập bằng PIN. Chỉ có ở cổng điện thoại |

Lỗi trả về dạng `{ "error": "..." }` với mã HTTP tương ứng.

## Lưu và gộp thay đổi

1. Trang sửa `db[khoá]` rồi gọi `save(khoá)`. Các lần sửa liền nhau được gom trong 350 ms.
2. Yêu cầu `PUT` mang header `X-Base`, là dấu SHA-1 rút gọn của bản mà trang đang dựa vào.
3. Dấu khớp thì server ghi vào file tạm rồi đổi tên, tránh để lại file dở dang.
4. Dấu lệch thì server trả `409` kèm bản mới. Trang gộp ba bên (bản gốc, bản của mình, bản mới) rồi gửi lại.

Danh sách có `id` được gộp theo từng phần tử, vì vậy **phần tử trong danh sách mới nên có `id: uid()`**. Nếu hai bên cùng sửa một giá trị, bản đang gửi được giữ.

## Bảo mật

- Server chính chỉ nghe ở `127.0.0.1`. Server cho điện thoại chỉ chạy khi được bật.
- Mọi yêu cầu được kiểm tra `Host` và `Origin`, nên trang web khác không đọc hay ghi được dữ liệu.
- Cổng điện thoại chỉ nhận địa chỉ mạng nội bộ. PIN có 6 số, sai 5 lần thì khoá 60 giây, mỗi đợt sau lâu gấp đôi, tối đa một giờ.
- Phiên đăng nhập dùng cookie `HttpOnly`, `SameSite=Strict`. Server lưu bản băm của phiên, nhưng **mã PIN nằm dạng chữ thường** trong `wifi.json`.
- File tải lên được nhận dạng bằng nội dung, đặt tên theo mã băm. Không nhận SVG hay HTML.
- **Giới hạn:** chế độ điện thoại dùng HTTP không mã hoá, và `planner.json` không mã hoá trên ổ đĩa.

## Thêm một trang mới

Ví dụ trang `books`:

1. Trong `public/core.js`, thêm vào `SECTIONS`: `books: ['Sách đã đọc', 230, 'year']`. Ba giá trị là tên, màu và bộ chọn thời gian (`null`, `'year'` hoặc `'month'`).
2. Thêm `['books', 'Sách']` vào `pages` của một nhóm trong `GROUPS`.
3. Trong `public/icons.js`, thêm `books` vào `SECTION_ART` với danh sách icon.
4. Tạo `public/pages/books.js`:

   ```js
   'use strict';
   PAGES.books = () => {
     const key = `books/${ui.y}`, list = peek(key)?.items || [];
     const add = () => {
       get(key, () => ({ items: [] })).items.push({ id: uid(), name: 'Sách mới' });
       save(key);
       render();
     };
     return h('section', { class: 'card stack' },
       h('ul', {}, list.map((b) => h('li', {}, b.name))),
       btn('Thêm sách', add, { kind: 'primary' }));
   };
   ```
5. Thêm thẻ `<script src="/pages/books.js"></script>` vào `index.html`, trước dòng gọi `boot()`.

### Cho người dùng sửa một danh sách

Khai báo bằng `Custom.def('mã', { title, area, at: ['trang'], cols, make: () => [{ id, name }] })`, rồi đọc bằng `Custom.list('mã')`. Bảng sửa và mục trong nút Tuỳ biến tự có. `id` của dòng gốc phải cố định vì dữ liệu cũ trỏ tới nó. Dòng bị bỏ chỉ mang `hide`, nên tra tên cũ thì dùng `Custom.find`.

| Hàm trong `core.js` | Việc |
|---|---|
| `h(thẻ, thuộc tính, ...con)` | Tạo phần tử HTML |
| `peek(khoá)`, `get(khoá, tạo)` | Đọc; đọc và tạo nếu chưa có |
| `save(khoá)`, `render()` | Lưu; vẽ lại trang |
| `live(hàm, lớp)` | Khối tự vẽ lại khi gọi `.refresh()` |
| `dialog(tên, ...con)`, `toast(chữ, nút)` | Hộp thoại; thông báo |
| `removeWithUndo(khoá, sửa, chữ)` | Xoá kèm nút Hoàn tác |

## Phát triển và kiểm tra

Dùng thư mục dữ liệu riêng để không đụng dữ liệu thật:

```bat
set PORT=5000
set PLANNER_DATA=%TEMP%\planner-thu
node server.js --open
```

```bash
PORT=5000 PLANNER_DATA=/tmp/planner-thu node server.js --open
```

Sửa file trong `public` thì chỉ cần tải lại trang. Sửa `server.js` thì phải chạy lại server. Kiểm tra cú pháp bằng `node --check public/pages/books.js`.

Repo chưa có bộ kiểm thử tự động. Trước khi đưa lên, nên thử tay: thêm, sửa, xoá, hoàn tác, tải lại trang, chế độ tối, khung rộng 375 px và dữ liệu trống.
