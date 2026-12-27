# My Planner

Planner cá nhân chạy trên máy tính của bạn, gom lịch, nhật ký, mục tiêu, thói quen, tiền bạc và vận mệnh vào một chỗ. Chỉ cần Node.js, không cần tài khoản. Trừ phần nối Google Calendar, mọi thứ dùng được khi không có mạng.

![Trang Tổng quan](docs/anh/tong-quan.webp)

## Bắt đầu nhanh

**Windows**

1. Cài [Node.js](https://nodejs.org) bản LTS (từ 18 trở lên).
2. Tải mã nguồn. Repo riêng tư nên máy cần đăng nhập GitHub.

   ```bat
   cd /d %USERPROFILE%\Documents
   git clone https://github.com/happersistence/planner_zhyconsistency.git
   ```
3. Mở thư mục vừa tải, nhấp đúp `start-planner.bat`. Trình duyệt tự mở <http://localhost:4321>.

**macOS, Linux**

```bash
node server.js --open
```

**Cập nhật bản mới:** chạy `git pull`, mở lại `start-planner.bat`, rồi bấm `Ctrl+F5` trong trình duyệt. File này tự thay bản cũ đang chạy ngầm.

## Dùng hằng ngày

Bấm `Ctrl+K` ở bất kỳ trang nào rồi gõ như nhắn tin. Planner tự hiểu và ghi vào đúng chỗ.

![Ô ghi nhanh](docs/anh/ghi-nhanh.webp)

| Bạn gõ | Planner làm |
|---|---|
| `mai 9h họp nhóm` | Thêm việc vào lịch ngày mai, 9 giờ |
| `mỗi thứ 2 18h tập gym` | Tạo việc lặp hằng tuần |
| `cà phê 45k momo` | Ghi chi 45.000 đ, ví MoMo |
| `học IELTS 45 phút` | Ghi giờ học hôm nay |
| `tarot` | Mở trang Tarot |

Cũng từ một chỗ đó, bạn tìm được việc, bài nhật ký, khoản tiền và mục tiêu cũ. Gõ không dấu vẫn ra.

## Có gì bên trong

| Nhóm | Trang | Dùng để |
|---|---|---|
| **Hôm nay** | Tổng quan, Tháng, Lịch, Năm | Xem việc, thói quen, giờ học và nhật ký trong ngày. Lịch tháng và lịch năm |
| **Nhật ký** | Nhật ký | Đăng nhiều bài mỗi ngày, kèm ảnh, nhãn, bình luận, phổ cảm xúc |
| **Mục tiêu** | Goals, Vision, Side Quest, Top, Review, Cả năm | Đặt mục tiêu, review theo kỳ, xem tổng kết năm |
| **Rèn luyện** | Habit, Study, Jogging, Syllabus, Content | Theo dõi thói quen, bấm giờ học, ghi số km jogging, quản lý bài học và nội dung |
| **Tiền** | Thu chi, Ngân sách, Ví và nợ, Mục tiêu, Cố vấn | Ghi chi tiêu như nhắn tin, nhập sao kê ngân hàng, đặt hạn mức |
| **Vận mệnh** | Luận giải, Hoàng đạo, Bản đồ sao, Tử vi, Tứ trụ, Tarot | Lập lá số Đông và Tây rồi đối chiếu |

Ngoài ra còn có:

- **Gợi ý hôm nay** ở trang Tổng quan: việc còn sót, chuỗi thói quen sắp đứt, khoản chi bất thường, hoá đơn chưa đặt lịch.
- **Nhắc nhở** trước giờ hẹn, hoá đơn, thói quen và nhật ký.
- **Xếp giờ giúp**: đặt các việc chưa có giờ vào chỗ trống trong ngày.

Nút **Tuỳ biến** ở mọi trang cho đổi tên, thêm, xếp lại và bỏ hầu hết danh sách: menu, mục chi, câu hỏi, cảm xúc, cách chia tiền.

<table>
  <tr>
    <td><img src="docs/anh/nhin-lai-nam.webp" alt="Tổng kết cả năm"></td>
    <td><img src="docs/anh/sao-ke.webp" alt="Nhập sao kê ngân hàng"></td>
  </tr>
  <tr>
    <td><img src="docs/anh/nhat-ky.webp" alt="Nhật ký với phổ cảm xúc"></td>
    <td><img src="docs/anh/co-van.webp" alt="Cố vấn tiền bạc"></td>
  </tr>
  <tr>
    <td><img src="docs/anh/luan-giai.webp" alt="Luận giải Đông Tây"></td>
    <td><img src="docs/anh/giao-dien.webp" alt="Hộp Giao diện"></td>
  </tr>
</table>

Dùng được trên điện thoại cùng Wi-Fi, có mã PIN:

![Bốn trang trên điện thoại](docs/anh/dien-thoai.webp)

## Tài liệu

| Tài liệu | Nội dung |
|---|---|
| [Hướng dẫn sử dụng](docs/HUONG-DAN.md) | Ghi nhanh, nhắc nhở, cách dùng từng trang, đổi giao diện, điện thoại, sao lưu, xử lý lỗi |
| [Kỹ thuật](docs/KY-THUAT.md) | Kiến trúc, dữ liệu, API, bảo mật, cách thêm trang mới |
| [Phương pháp luận giải](docs/LUAN-GIAI.md) | Cách tính lá số, cách chấm điểm và giới hạn |

## Dữ liệu và quyền riêng tư

- Dữ liệu nằm ở thư mục `planner-data` trong thư mục người dùng, ví dụ `C:\Users\<tên>\planner-data`. Planner không gửi dữ liệu này lên Internet. Sao kê ngân hàng cũng chỉ được đọc trong trình duyệt.
- Mỗi máy có dữ liệu riêng. `git pull` chỉ cập nhật chương trình.
- Trước lần lưu đầu tiên của mỗi ngày, planner chép một bản sao lưu vào `planner-data/backups` và giữ 30 bản gần nhất.
- Thư mục `data-giahu` trong repo là bản chép dữ liệu cá nhân. **Giữ repo ở chế độ riêng tư.** Nếu muốn công khai, phải xoá thư mục này khỏi cả lịch sử git, vì xoá ở bản mới nhất vẫn xem lại được bản cũ.

## Ghi nhận

Mã của planner dùng Node.js và JavaScript thuần. Thành phần bên ngoài đã kèm sẵn trong repo:

| Thành phần | Dùng cho | Giấy phép |
|---|---|---|
| [iztro](https://github.com/SylarLong/iztro) | An sao Tử vi | MIT |
| [Astronomy Engine](https://github.com/cosinekitty/astronomy) | Vị trí hành tinh | MIT |
| [lottie-web](https://github.com/airbnb/lottie-web) | Sticker động | MIT |
| [Phosphor Icons](https://phosphoricons.com) | Icon | MIT |
| Font trong `public/fonts` | Chữ | SIL OFL |
| [Tranh Rider-Waite-Smith](https://commons.wikimedia.org/wiki/Category:Rider-Waite_tarot_deck) (1909) | 78 lá tarot | Phạm vi công cộng |

Thuật toán âm lịch theo Hồ Ngọc Đức. Bản thân planner chưa chọn giấy phép, nên mặc định giữ mọi quyền.
