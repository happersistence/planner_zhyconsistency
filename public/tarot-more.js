/* Phần mở rộng của Tarot: nghĩa theo tình cảm, công việc, tiền cho từng lá, trả lời có/không và các kiểu trải bài */
'use strict';
const TarotMore = (() => {
  /* Mỗi lá: tình cảm | công việc | tiền | nghiêng về có (1), không (-1), tuỳ (0) */
  const T = `Gặp gỡ mới mẻ, cứ tự nhiên|Hợp thử việc mới, dự án nhỏ|Đừng liều cả vốn, thử số nhỏ|1
Chủ động nhắn trước|Trình bày ý tưởng, bạn đủ tài liệu rồi|Có cách kiếm thêm từ kỹ năng sẵn có|1
Chưa nên hỏi dồn, để ý điều chưa nói|Quan sát trước khi góp ý|Chờ thêm thông tin rồi hãy chi|0
Tình cảm nở, chăm nhau bằng việc nhỏ|Ý tưởng lớn dần, đừng ép tiến độ|Tiền vào êm, thưởng cho mình vừa phải|1
Cần cam kết và ranh giới rõ|Lập khung giờ, theo tới cùng|Kỷ luật ngân sách sẽ có kết quả|1
Tôn trọng nếp nhà của nhau|Học từ người có kinh nghiệm|Chọn cách an toàn đã được kiểm chứng|0
Đồng điệu, hoặc phải chọn một|Chọn việc hợp giá trị của mình|Bàn chuyện tiền với người liên quan|1
Cùng nhìn một hướng thì đi xa|Dồn lực, về đích được|Đặt mục tiêu tiết kiệm và bám theo|1
Kiên nhẫn và dịu dàng thắng nóng giận|Bền bỉ hơn là nhanh|Kìm một lần mua theo hứng|1
Cần thời gian riêng, không phải hết thương|Làm sâu một mình trước khi họp|Rà lại sổ, cắt khoản không dùng|0
Duyên chuyển, đón lấy|Cơ hội tới bất ngờ|Lên xuống thất thường, giữ dự phòng|1
Công bằng cho cả hai, nói thật|Giấy tờ, hợp đồng cần đọc kỹ|Trả nợ, chia tiền sòng phẳng|0
Đổi góc nhìn, đừng ép câu trả lời|Tạm dừng để thấy cách khác|Hoãn khoản lớn|-1
Khép một chương cũ|Bỏ cách làm hết tác dụng|Cắt hẳn một khoản chi cũ|-1
Hoà nhịp, bớt cực đoan|Chia việc vừa sức|Cân đều chi và để dành|1
Để ý ghen tuông, lệ thuộc|Đang bị cuốn vào việc hao sức|Cẩn thận nợ, mua sắm để xả|-1
Sự thật lộ ra, đau mà sáng|Kế hoạch đổi đột ngột, lo phần cốt lõi|Dùng quỹ dự phòng đúng lúc|-1
Vết thương lành dần, hy vọng có cơ sở|Cảm hứng trở lại|Tình hình khá lên từ từ|1
Đừng suy diễn, hỏi cho rõ|Thông tin mù mờ, kiểm tra lại|Tránh lời mời lãi cao|-1
Vui, cởi mở, được khoe nhau|Thành quả được thấy|Tiền sáng, vui mà không phung phí|1
Tha thứ hoặc quay lại với bài học mới|Được gọi tên, có đợt đánh giá|Chốt khoản tồn đọng|1
Trọn vẹn, sẵn sàng bước tiếp|Xong một chặng lớn|Đạt một mốc tiết kiệm|1
Rung động mới, dám nói|Bắt tay vào ý tưởng nóng|Nguồn thu mới nhen lên|1
Nghĩ xa về chuyện hai người|Lên kế hoạch, chọn hướng|So hai phương án trước khi đầu tư|0
Chờ hồi âm, đang tới|Kết quả bắt đầu thấy|Tiền sắp về, đừng tiêu trước|1
Vui cùng gia đình, bạn bè|Ăn mừng một mốc|Chi cho dịp vui, đặt mức trước|1
Cãi vặt, ai cũng muốn đúng|Cạnh tranh, lắm ý kiến|So giá, đừng đua theo người khác|-1
Được trân trọng, tự tin lên|Được khen, có tiếng|Tiền thưởng hoặc công nhận|1
Giữ lập trường mà vẫn nghe|Bảo vệ ý kiến của mình|Từ chối khoản không cần|0
Tiến nhanh, tin nhắn dồn dập|Việc chạy nhanh, trả lời sớm|Giao dịch nhanh, kiểm số trước khi gửi|1
Phòng thủ vì chuyện cũ|Mệt nhưng gần xong|Giữ phần dự phòng, đừng rút thêm|0
Gánh một mình, nên chia sẻ|Quá tải, giao bớt|Nhiều khoản phải trả, xếp thứ tự|-1
Tán tỉnh vui, chưa cần gọi tên|Tin về cơ hội mới|Ý tưởng kiếm tiền, thử trước|1
Nồng nhiệt, coi chừng vội|Lao vào việc, nhớ kiểm tra|Mua hứng, để qua đêm hãy quyết|0
Cuốn hút, ấm, chủ động|Dẫn nhóm bằng năng lượng|Tự tin thương lượng giá|1
Người có tầm nhìn, giữ lời|Đứng ra dẫn dắt|Đầu tư cho kỹ năng dài hạn|1
Mở lòng, tình mới hoặc làm mới|Làm việc thấy có ý nghĩa|Được giúp, được tặng|1
Hai phía cùng muốn|Hợp tác ăn ý|Hùn vốn rõ ràng thì tốt|1
Bạn bè tác hợp|Nhóm vui, việc chạy|Chi cho tụ tập, đặt mức|1
Chán hoặc chưa để ý điều đang có|Thiếu hứng, đổi cách làm|Có lời mời, xem kỹ trước khi bỏ|0
Tiếc nuối, nhìn phần còn lại|Hụt một việc, rút bài học|Mất một khoản, giữ phần còn|-1
Người cũ, kỷ niệm|Gặp lại đồng nghiệp cũ|Quà, tiền từ gia đình|1
Nhiều lựa chọn, đừng mơ quá|Chọn một việc thôi|Lời hứa lãi lớn cần kiểm chứng|-1
Rời điều không còn nuôi mình|Bỏ việc rút cạn bạn|Dừng khoản đầu tư không hợp|-1
Ước muốn thành, thấy đủ|Hài lòng với kết quả|Thoải mái, vẫn để dành|1
Gia đình êm ấm|Chỗ làm như nhà|Đủ đầy cho cả nhà|1
Lời thương ngây ngô|Ý tưởng sáng tạo|Món quà nhỏ bất ngờ|1
Lời ngỏ lãng mạn|Lời mời hợp tác|Đừng mua vì cảm xúc|1
Thấu hiểu, biết lắng nghe|Chăm người trong nhóm|Tin linh cảm nhưng vẫn ghi sổ|1
Người điềm tĩnh, bao dung|Giữ bình tĩnh khi áp lực|Quyết định tiền khi lòng yên|1
Nói thẳng, hết hiểu lầm|Ý rõ, bắt đầu gọn|Nhìn thẳng con số thật|1
Lưỡng lự, né trả lời|Bế tắc vì thiếu dữ liệu|Hoãn, tìm thêm thông tin|0
Tổn thương, cho mình được buồn|Góp ý khó nghe nhưng có ích|Khoản chi đau, ghi lại để tránh|-1
Nghỉ giữa hai người|Nghỉ để nạp lại|Tạm ngừng chi lớn|0
Thắng mà mất lòng|Tranh cãi không đáng|Tránh hơn thua chuyện tiền|-1
Rời chỗ sóng gió|Chuyển sang việc êm hơn|Ra khỏi giai đoạn chật vật|1
Có điều chưa nói thật|Giữ kỹ thông tin|Cẩn thận lừa đảo, chuyển khoản nhầm|-1
Tự trói mình trong lo sợ|Có lối ra, hỏi thêm người|Kẹt vì nghĩ, liệt kê lựa chọn|-1
Lo mất ngủ, hãy nói ra|Áp lực trong đầu lớn hơn thật|Lo tiền, viết số ra sẽ nhẹ|-1
Kết thúc rõ, rồi sẽ sáng|Việc này tới điểm dừng|Chạm đáy, từ đây đi lên|-1
Tò mò, hỏi nhiều|Học công cụ mới|Tìm hiểu trước khi mua|0
Vội vàng, lời sắc|Làm nhanh, coi chừng sai|Đừng quyết trong lúc nóng|0
Thẳng thắn, cần khoảng riêng|Phân tích sắc, nói gọn|Cắt khoản thừa dứt khoát|0
Lý trí, công bằng|Quyết theo dữ kiện|Theo kế hoạch, bỏ cảm tính|0
Mối quan hệ thực tế, có nền|Cơ hội việc tốt|Mở quỹ hoặc nguồn thu mới|1
Cân giữa yêu và bận|Xoay nhiều việc một lúc|Xoay dòng tiền, ghi từng khoản|0
Cùng nhau xây|Làm nhóm, tay nghề được thấy|Đầu tư cho tay nghề|1
Giữ chặt quá, dễ ngộp|Ngại chia việc|Giữ tiền tốt, đừng keo với mình|0
Thấy bị bỏ rơi, hãy lên tiếng|Khó khăn, có người giúp nếu hỏi|Thiếu trước hụt sau, xin giãn hạn|-1
Cho và nhận cân nhau|Được hỗ trợ hoặc giúp người|Trả nợ, giúp đỡ trong khả năng|1
Vun từ từ, đừng sốt ruột|Chờ kết quả, xem lại cách làm|Đầu tư dài hạn cần thời gian|0
Chăm chút từng ngày|Luyện tay nghề, đều là giỏi|Tiền từ công sức, tăng dần|1
Vui khi ở một mình|Tự chủ, có thành quả riêng|Thoải mái nhờ tích luỹ|1
Tính chuyện lâu dài, gia đình|Nền tảng vững, việc ổn định|Tài sản, nhà cửa, của để dành|1
Chậm mà thật lòng|Bài học mới, cơ hội thực tập|Bắt đầu thói quen tiết kiệm|1
Đáng tin, hơi chậm|Đều đặn, đúng hẹn|Tích từng chút, chắc chắn|1
Ấm áp, biết lo|Vừa làm vừa chăm được|Khéo chi tiêu trong nhà|1
Người vững vàng, lo được|Có vị thế, có thành quả|Quản lý tiền giỏi, nghĩ dài|1`.split('\n').map((l) => l.split('|'));
  const of = (i) => { const [love, work, cash, v] = T[i]; return { love, work, cash, yes: Number(v) }; };
  const TOPIC = { all: 'Chung', love: 'Tình cảm', work: 'Học hành, công việc', cash: 'Tiền bạc' };
  /* [tên, mô tả, vị trí [tên, câu hỏi]] */
  const SPREADS = {
    three: ['Ba lá', 'Nhìn nhanh một chuyện: đã qua, hiện tại, sắp tới.', [['Đã qua', 'Điều dẫn tới chuyện này'], ['Hiện tại', 'Điều đang diễn ra'], ['Sắp tới', 'Hướng đi nếu giữ như bây giờ']]],
    yes: ['Có hay không', 'Một câu hỏi, ba lá cùng bỏ phiếu.', [['Phiếu 1', 'Điều ủng hộ hoặc cản'], ['Phiếu 2', 'Điều ủng hộ hoặc cản'], ['Phiếu 3', 'Điều quyết định']]],
    love: ['Chuyện tình cảm', 'Năm lá về hai người. Độc thân thì xem như người sắp tới.', [['Bạn', 'Bạn đang mang gì vào'], ['Người ấy', 'Năng lượng phía bên kia'], ['Điều gắn kết', 'Hai người gặp nhau ở đâu'], ['Điều cản trở', 'Chỗ cần gỡ'], ['Lời khuyên', 'Việc nên làm tiếp']]],
    pick: ['Chọn một trong hai', 'Đặt tên hai lựa chọn trong câu hỏi, ví dụ: ở lại hay chuyển việc?', [['Lựa chọn 1', 'Nếu đi hướng thứ nhất'], ['Kết quả 1', 'Dễ dẫn tới'], ['Lựa chọn 2', 'Nếu đi hướng thứ hai'], ['Kết quả 2', 'Dễ dẫn tới'], ['Điều cần nhớ', 'Cái gốc của lựa chọn này']]],
    celtic: ['Celtic Cross', 'Mười lá, dành cho chuyện lớn cần nhìn kỹ.', [['Hiện tại', 'Tâm điểm của chuyện này'], ['Thử thách', 'Điều đang cản'], ['Gốc rễ', 'Nguyên nhân sâu'], ['Vừa qua', 'Điều đang lùi lại'], ['Mong muốn', 'Điều bạn hướng tới'], ['Sắp tới', 'Vài tuần tới'], ['Bản thân', 'Cách bạn nhìn mình'], ['Xung quanh', 'Người và hoàn cảnh'], ['Hy vọng, nỗi sợ', 'Điều vừa mong vừa ngại'], ['Kết quả', 'Hướng đi tới']]],
  };
  /* Tóm tắt một trải bài từ các lá, không bịa thêm */
  function sum_(r) {
    const n = r.cards.length, major = r.cards.filter((c) => c.card < 22).length, rev = r.cards.filter((c) => c.rev).length, suit = [0, 0, 0, 0], out = [];
    r.cards.forEach((c) => { if (c.card >= 22) suit[Math.floor((c.card - 22) / 14)]++; });
    if (r.kind === 'yes') { const v = r.cards.reduce((a, c, i) => a + of(c.card).yes * (c.rev ? -0.5 : 1) * (i === 2 ? 1.5 : 1), 0);
      out.push(['Câu trả lời', v >= 2 ? 'Có, khá rõ.' : v > 0.4 ? 'Nghiêng về có, cần thêm chút chuẩn bị.' : v >= -0.4 ? 'Chưa ngã ngũ. Hỏi lại khi có thêm thông tin.' : v > -2 ? 'Nghiêng về không, hoặc chưa phải lúc.' : 'Không, ít nhất là lúc này.']); }
    if (major >= Math.max(2, n * 0.4)) out.push(['Nhiều lá Ẩn Chính', `${major} trên ${n} lá. Chuyện này có sức nặng, đáng để suy nghĩ kỹ.`]);
    const top = suit.indexOf(Math.max(...suit));
    if (suit[top] >= Math.max(2, n * 0.4)) out.push([['Nổi bật bộ Gậy', 'Nổi bật bộ Cốc', 'Nổi bật bộ Kiếm', 'Nổi bật bộ Tiền'][top], ['Chìa khoá là hành động và động lực.', 'Chìa khoá là cảm xúc và mối quan hệ.', 'Chìa khoá là suy nghĩ và lời nói.', 'Chìa khoá là việc thực tế: tiền, sức khoẻ, công việc.'][top]]);
    if (rev > n / 2) out.push(['Nhiều lá ngược', 'Năng lượng đang bị kẹt bên trong. Gỡ phần mình trước rồi hãy trông vào hoàn cảnh.']);
    const last = r.cards[n - 1], k = Tarot.card(last.card);
    if (r.kind !== 'yes') out.push(['Mang theo', (last.rev ? k.down : k.up)[1]]);
    return out;
  }
  return { of, TOPIC, SPREADS, sum: sum_, COUNT: T.length };
})();
