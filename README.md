# My Planner

Planner cá nhân chạy ngay trên máy tính của bạn: nhật ký, mục tiêu, thói quen, tiền bạc và vận mệnh trong một chỗ. Không cần tài khoản, không cần mạng, không cài thêm gói nào ngoài Node.js.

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

## Có gì bên trong

| Nhóm | Trang | Dùng để |
|---|---|---|
| **Hôm nay** | Tổng quan, Tháng, Lịch, Năm | Xem việc, thói quen, giờ học và nhật ký trong ngày. Lịch tháng và lịch năm |
| **Nhật ký** | Nhật ký | Đăng nhiều bài mỗi ngày, kèm ảnh, nhãn, bình luận, phổ cảm xúc |
| **Mục tiêu** | Goals, Vision, Side Quest, Top, Review | Đặt mục tiêu và nhìn lại theo ngày, tuần, tháng, năm |
| **Rèn luyện** | Habit, Study, Jogging, Syllabus, Content | Theo dõi thói quen, bấm giờ học, ghi số km jogging, quản lý bài học và nội dung |
| **Tiền** | Thu chi, Ngân sách, Ví và nợ, Mục tiêu, Cố vấn | Ghi chi tiêu như nhắn tin, đặt hạn mức, nhận gợi ý |
| **Vận mệnh** | Luận giải, Hoàng đạo, Bản đồ sao, Tử vi, Tứ trụ, Tarot | Lập lá số Đông và Tây rồi đối chiếu |

Nút **Tuỳ biến** ở mọi trang cho đổi tên, thêm, xếp lại và bỏ hầu hết danh sách: menu, mục chi, câu hỏi, cảm xúc, cách chia tiền.

<table>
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
| [Hướng dẫn sử dụng](docs/HUONG-DAN.md) | Cách dùng từng trang, đổi giao diện, mở trên điện thoại, sao lưu, xử lý lỗi |
| [Kỹ thuật](docs/KY-THUAT.md) | Kiến trúc, dữ liệu, API, bảo mật, cách thêm trang mới |
| [Phương pháp luận giải](docs/LUAN-GIAI.md) | Cách tính lá số, cách chấm điểm và giới hạn |

## Dữ liệu và quyền riêng tư

- Dữ liệu nằm ở thư mục `planner-data` trong thư mục người dùng, ví dụ `C:\Users\<tên>\planner-data`. Planner không gửi dữ liệu này lên Internet.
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
