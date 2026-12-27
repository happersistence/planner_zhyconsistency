# planner_zhyconsistency

Planner cá nhân chạy trên localhost.

## Chạy trên Windows

1. Cài [Node.js](https://nodejs.org) bản LTS.
2. Tải repo này về máy.
3. Nhấp đúp `start-planner.bat` (hoặc chạy `node server.js` trong thư mục này).
4. Mở http://localhost:4321

`start-planner.bat`, `server.js` và thư mục `public` phải nằm cạnh nhau.

## Mở trên điện thoại

Bấm nút **Điện thoại** ở góc trái trên cùng, chọn **Bật**, rồi mở địa chỉ hiện ra trên
điện thoại cùng Wi-Fi và nhập mã PIN. Chỉ bật ở mạng nhà.

## Dữ liệu

Dữ liệu nằm ở thư mục `planner-data` trong thư mục user của từng máy, không nằm
trong repo. Các máy không tự đồng bộ dữ liệu với nhau.

## Giao diện, tiền, tử vi

- **Giao diện**: nút ở góc phải mỗi trang. Đổi bộ có sẵn, hình nền (cả ảnh của bạn), icon chìm, độ trong của thẻ, font, chế độ tối, màu từng nhóm.
- **Sổ thu chi**: gõ như nhắn tin, ví dụ `cà phê 45k momo`, `đổ xăng 80k hôm qua`, `lương 15tr ck`. Bảng nhập theo ngày cũ nằm ở nút "Bảng tháng", số liệu cũ giữ nguyên.
- **Tử vi, tứ trụ**: lập trên máy này từ ngày giờ sinh, không gửi đi đâu. An sao bằng [iztro](https://github.com/SylarLong/iztro) (MIT).
- **Nhật ký**: mỗi ngày đăng nhiều bài, có giờ, ảnh, nhãn, bình luận và cảm xúc cho bài, từng dòng, từng bình luận. Bài hôm nay hiện ở Tổng quan và ở ô ngày của New Month Things.
- **Hiệu ứng**: chuyển cảnh biến hình, icon nền và kính trong. Đổi mức hoặc tắt ở Giao diện, mục Chuyển động.
- Các font trong `public/fonts` (trừ Inter): giấy phép SIL OFL, xem `public/fonts/OFL-LICENSE.txt`.

## Thêm hình, sticker, hiệu ứng của bạn

Vào **Giao diện** (góc phải mỗi trang), thêm bằng nút trong từng mục rồi bấm **Tất cả trang** hoặc **Chỉ trang này** để lưu.

| Loại | File nhận | Gợi ý |
|---|---|---|
| Sticker | PNG hoặc WEBP nền trong, GIF, Lottie `.json` | khoảng 300 đến 500 px |
| Hình nền | JPG, PNG, WEBP | ngang từ 1920 px, ít chi tiết ở giữa |
| Font | TTF, OTF, WOFF2 | phải có dấu tiếng Việt |

- **Dọn ảnh và file thừa** (cuối hộp Giao diện) xoá hẳn file khỏi máy, không lấy lại được.
- **Chỉnh số tiền** ở Sổ thu chi: sửa số dư, ghi phần lệch, hoặc tính lại từ đầu.
- **Luận giải Đông Tây** ghép Tử vi, Tứ trụ và bản đồ sao. Cần giờ sinh và nơi sinh để có cung mọc. Vị trí sao tính bằng
  [Astronomy Engine](https://github.com/cosinekitty/astronomy) (MIT) ngay trên máy. Lời luận để tham khảo.
- Sticker động chạy bằng [lottie-web](https://github.com/airbnb/lottie-web) (MIT).
