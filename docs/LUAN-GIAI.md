# Phương pháp luận giải

[Về trang chính](../README.md)

Trang **Luận giải Đông Tây** ghép ba hệ: Tử vi, Tứ trụ và bản đồ sao phương Tây. Tài liệu này ghi lại phần nào được tính toán, phần nào là quy ước.

> [!IMPORTANT]
> Vị trí thiên thể và lịch là tính toán. Ý nghĩa gán cho chúng là truyền thống và quy ước của planner, chưa có bằng chứng khoa học là dự đoán được tương lai. Đừng dùng thay lời khuyên y tế, pháp lý hay tài chính.

## Phần tính toán

| Hệ | Cách lập | Quy ước |
|---|---|---|
| Âm lịch, tiết khí | Thuật toán Hồ Ngọc Đức | Múi giờ +7 |
| Tứ trụ | Trụ tháng theo tiết khí | Từ 23 giờ tính là ngày hôm sau |
| Tử vi | iztro an sao, ngày âm theo lịch Việt Nam | Cần giờ sinh và giới tính |
| Bản đồ sao | Astronomy Engine | Hoàng đạo nhiệt đới, hệ nhà Placidus |

**Đã đối chiếu.** So bản đồ sao với Swiss Ephemeris trên 400 thời điểm và địa điểm ngẫu nhiên từ 1950 đến 2029:

| Đại lượng | Sai lệch lớn nhất |
|---|---|
| Mười hành tinh (gồm Mặt Trời, Mặt Trăng) | 0,0052° |
| Giao điểm trung bình (La Hầu) | 0,0052° |
| Cung mọc, thiên đỉnh và đỉnh nhà | 0,0001° |

Sai lệch này nhỏ hơn nhiều so với sai số do nhớ nhầm giờ sinh: cung mọc dịch trung bình 1° sau mỗi 4 phút.

**Khi thiếu thông tin.** Thiếu giờ sinh hoặc giới tính thì bỏ Tử vi. Thiếu giờ hoặc nơi sinh thì bỏ cung mọc và 12 nhà. Chỉ biết canh giờ thì cung mọc có thể lệch một cung, trang sẽ báo rõ.

## Chấm điểm một chủ đề

Có năm chủ đề: con người, sự nghiệp, tiền bạc, tình cảm, sức khoẻ. Mỗi hệ $i$ chấm một điểm thô $r_i$ từ −2 đến 2, rồi trừ mặt bằng chung $\mu_i$ của hệ đó:

```math
s_i = \mathrm{clamp}(r_i - \mu_i,\ -2,\ 2) \qquad S = \frac{1}{n}\sum_{i=1}^{n} s_i
```

$n$ là số hệ lập được. $\mu_i$ đo trên 180 lá số ngẫu nhiên. Nhờ bước trừ này, "Thuận" nghĩa là hơn mức thường gặp, không phải ai cũng được khen.

| Điểm $S$ | Kết luận |
|---|---|
| $S \ge 0{,}35$ | Thuận |
| $-0{,}35 < S < 0{,}35$ | Trung hoà |
| $S \le -0{,}35$ | Cần rèn |

Căn cứ của từng hệ:

| Hệ | Dựa vào |
|---|---|
| Tử vi | Chính tinh, phụ tinh và tứ hoá ở cung tương ứng (Mệnh, Quan Lộc, Tài Bạch, Phu Thê, Tật Ách) |
| Tứ trụ | Thân vượng hay nhược, thập thần, ngũ hành, quan hệ của chi ngày |
| Bản đồ sao | Góc chiếu tới các hành tinh liên quan và hành tinh trong nhà tương ứng |

Khi các hệ trái nhau, trang nói rõ hệ nào thấy thuận, hệ nào nhắc cẩn thận, thay vì giấu đi sau điểm trung bình.

## Năm, tháng và hôm nay

- **Năm:** lưu niên Tứ trụ, lưu niên Tử vi, và các hành tinh chậm (từ Sao Mộc tới Diêm Vương) chiếu vào lá số gốc.
- **Tháng:** can chi tháng, nguyệt hạn Tử vi, và các hành tinh trong tháng.
- **Hôm nay:** điểm ngày hoàng đạo theo mệnh, nhật hạn Tử vi, hành tinh trong ngày và tuần trăng.

Điểm năm và tháng cũng được trừ mặt bằng chung như trên.

## Hỏi một việc

```math
A = 0{,}35\,S_{\text{gốc}} + 0{,}30\,S_{\text{năm}} + 0{,}35\,\overline{S}_{\text{3 tháng}}
```

$S_{\text{gốc}}$ là trung bình có trọng số của các chủ đề liên quan. Ví dụ Đổi việc lấy 70% sự nghiệp và 30% con người. Riêng Đầu tư bị trừ thêm 0,15 để thận trọng hơn.

| Điểm $A$ | Trả lời |
|---|---|
| $A \ge 0{,}14$ | Tiến được |
| $-0{,}13 < A < 0{,}14$ | Đi từng bước |
| $A \le -0{,}13$ | Khoan đã |

Trên 180 lá số ngẫu nhiên với 7 câu hỏi, tỷ lệ là khoảng 38% Tiến được, 36% Đi từng bước, 26% Khoan đã. Mỗi câu trả lời kèm một điều kiện thực tế cần có trước khi làm. Điều kiện đó đáng tin hơn điểm số.

## Giới hạn

- Các ngưỡng, trọng số và cách quy ý nghĩa ra điểm là lựa chọn của planner, không lấy từ một trường phái duy nhất.
- Các phái Tử vi và Tứ trụ khác nhau về vài quy tắc, nên kết quả có thể khác một thầy hoặc trang web khác.
- Nơi sinh hiện chỉ chọn được 63 tỉnh thành Việt Nam theo tên cũ.
- Mặt bằng chung đo trên người sinh từ 1960 đến 2009 và vài mốc thời gian mẫu, nên chỉ là ước lượng.

Mã nguồn: [`luan.js`](../public/luan.js), [`almanac.js`](../public/almanac.js), [`battu.js`](../public/battu.js), [`tuvi.js`](../public/tuvi.js), [`astro.js`](../public/astro.js).
