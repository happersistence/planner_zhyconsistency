/* 78 lá tarot. Mỗi lá: [từ khoá xuôi, lời nhắn xuôi, từ khoá ngược, lời nhắn ngược]. Mã lá 0..21: Ẩn Chính, 22..77: Gậy, Cốc, Kiếm, Tiền (Át..King). */
'use strict';
const Tarot = (() => {
  const MAJOR = [
    ['The Fool', 'Chàng Khờ', 'khởi đầu, tự do', 'Thử một thứ mới mà chưa cần giỏi ngay. Bước đầu tiên quan trọng hơn kế hoạch hoàn hảo.', 'liều lĩnh, chần chừ', 'Nhìn lại một chút trước khi nhảy. Bạn đang vội quá, hoặc đang sợ quá?'],
    ['The Magician', 'Nhà Ảo Thuật', 'chủ động, tài xoay xở', 'Bạn đã có đủ công cụ trong tay. Chọn một việc và dồn sức làm cho ra.', 'phân tán, nói nhiều hơn làm', 'Năng lượng đang chia năm xẻ bảy. Bỏ bớt một việc để việc còn lại chạy được.'],
    ['The High Priestess', 'Nữ Tư Tế', 'trực giác, lắng nghe', 'Hôm nay nghe nhiều hơn nói. Câu trả lời bạn tìm có thể bạn đã biết rồi.', 'bỏ qua linh cảm', 'Có điều gì đó bạn thấy không ổn mà cứ lờ đi. Viết nó ra thử xem.'],
    ['The Empress', 'Hoàng Hậu', 'chăm sóc, nuôi dưỡng', 'Ăn ngon, ngủ đủ, làm gì đó đẹp. Được chăm sóc thì ý tưởng mới lớn.', 'quên mình, bí ý tưởng', 'Bạn chăm người khác hơi nhiều. Hôm nay để dành một phần cho mình.'],
    ['The Emperor', 'Hoàng Đế', 'kỷ luật, nắm quyền', 'Lập khung rõ ràng rồi bám theo. Hôm nay hợp để quyết và sắp xếp.', 'cứng nhắc, kiểm soát', 'Không phải thứ gì cũng cần theo ý mình. Nới một luật nhỏ xem sao.'],
    ['The Hierophant', 'Giáo Hoàng', 'học hỏi, truyền thống', 'Hỏi người đi trước hoặc quay lại phương pháp căn bản. Đường quen có lý do của nó.', 'phá lệ, nghi ngờ khuôn mẫu', 'Cách làm cũ có thể không còn hợp với bạn. Được phép làm khác đi.'],
    ['The Lovers', 'Tình Nhân', 'gắn kết, lựa chọn', 'Chọn điều khớp với giá trị của bạn, không phải điều dễ nhất. Một cuộc nói chuyện thật lòng sẽ có ích.', 'lệch nhịp, phân vân', 'Hai phía đang hiểu khác nhau. Hỏi lại cho rõ trước khi suy diễn.'],
    ['The Chariot', 'Cỗ Xe', 'quyết tâm, tiến lên', 'Giữ tay lái và đi thẳng. Hôm nay sự lì lợm của bạn có ích.', 'mất lái, đuối sức', 'Đang chạy mà không rõ đi đâu. Dừng năm phút để chọn lại hướng.'],
    ['Strength', 'Sức Mạnh', 'can đảm, kiên nhẫn', 'Mềm mà không yếu. Bình tĩnh xử lý sẽ thắng nóng vội.', 'thiếu tự tin, dễ nổi nóng', 'Nhớ lại lần gần nhất bạn vượt qua chuyện khó. Bạn vẫn là người đó.'],
    ['The Hermit', 'Ẩn Sĩ', 'một mình, suy ngẫm', 'Tắt bớt thông báo và ở một mình một lúc. Khoảng lặng sẽ cho bạn câu trả lời.', 'cô lập', 'Một mình hơi lâu rồi. Nhắn cho một người bạn tin.'],
    ['Wheel of Fortune', 'Bánh Xe Số Phận', 'đổi vận, thời cơ', 'Có thứ đang xoay chuyển. Mở lòng với chuyện ngoài kế hoạch.', 'trục trặc, lặp lại', 'Hôm nay có thể hơi trái ý. Vòng nào rồi cũng quay, cứ làm phần của mình.'],
    ['Justice', 'Công Lý', 'công bằng, sự thật', 'Cân nhắc đủ hai phía rồi hãy quyết. Thành thật với chính mình trước.', 'thiên vị, né trách nhiệm', 'Có phần nào là lỗi của mình không? Nhận nó nhẹ hơn là né nó.'],
    ['The Hanged Man', 'Người Treo Ngược', 'tạm dừng, đổi góc nhìn', 'Chưa cần làm gì vội. Nhìn vấn đề từ phía ngược lại.', 'trì hoãn, kẹt', 'Bạn chờ đủ rồi. Làm một bước thật nhỏ để hết kẹt.'],
    ['Death', 'Cái Chết', 'kết thúc, chuyển đổi', 'Một chương đang khép để chỗ cho chương mới. Buông thứ đã hết hạn.', 'níu kéo', 'Bạn biết thứ gì nên dừng rồi. Bắt đầu bằng việc bỏ một món nhỏ.'],
    ['Temperance', 'Tiết Độ', 'cân bằng, vừa phải', 'Mỗi thứ một chút, không quá tay. Nhịp đều sẽ đưa bạn đi xa.', 'quá đà, mất nhịp', 'Có một thứ đang chiếm quá nhiều chỗ. Giảm nó lại hôm nay.'],
    ['The Devil', 'Ác Quỷ', 'cám dỗ, thói quen trói buộc', 'Để ý thứ bạn làm theo quán tính. Gọi tên được là đã bớt lệ thuộc.', 'tháo gỡ, thoát ra', 'Bạn đang gỡ được một thói quen cũ. Đi tiếp, đừng quay lại kiểm tra.'],
    ['The Tower', 'Toà Tháp', 'đổ vỡ, tỉnh ra', 'Có chuyện bất ngờ thì thở trước đã. Thứ đổ là thứ vốn không vững.', 'né tránh thay đổi', 'Vết nứt nhỏ vẫn sửa được. Xử lý sớm, đừng đợi nó to.'],
    ['The Star', 'Ngôi Sao', 'hy vọng, chữa lành', 'Mọi thứ đang dịu lại. Ước một điều và làm một việc nhỏ cho nó.', 'nản lòng', 'Tạm thời chưa thấy ánh sáng thôi. Nghỉ một chút rồi nhìn lại.'],
    ['The Moon', 'Mặt Trăng', 'mơ hồ, lo âu', 'Chưa đủ thông tin thì đừng kết luận. Nhiều nỗi sợ to hơn sự thật.', 'sáng tỏ dần', 'Sương đang tan. Chuyện khiến bạn lo sắp rõ ràng hơn.'],
    ['The Sun', 'Mặt Trời', 'niềm vui, thành công', 'Ngày sáng sủa. Khoe thành quả của mình đi, bạn xứng đáng.', 'vui chưa trọn', 'Niềm vui vẫn ở đó, chỉ bị che thôi. Tìm một điều nhỏ để cười.'],
    ['Judgement', 'Phán Xét', 'thức tỉnh, nhìn lại', 'Tổng kết và tha thứ cho bản thân cũ. Có tiếng gọi mới, thử trả lời nó.', 'tự trách', 'Bạn chấm điểm mình hơi gắt. Nói với mình như nói với bạn thân.'],
    ['The World', 'Thế Giới', 'hoàn thành, trọn vẹn', 'Một vòng đã khép đẹp. Ăn mừng trước khi mở vòng mới.', 'còn dang dở', 'Chỉ thiếu bước cuối. Làm nốt nó hôm nay.'],
  ];
  const RANKS = [['Ace', 'Át'], ['Two', 'Hai'], ['Three', 'Ba'], ['Four', 'Bốn'], ['Five', 'Năm'], ['Six', 'Sáu'], ['Seven', 'Bảy'], ['Eight', 'Tám'], ['Nine', 'Chín'], ['Ten', 'Mười'], ['Page', 'Tiểu Đồng'], ['Knight', 'Hiệp Sĩ'], ['Queen', 'Nữ Hoàng'], ['King', 'Vua']];
  const SUITS = [
    ['Wands', 'Gậy', [
      ['cảm hứng mới', 'Có ý tưởng thì làm bản nháp ngay hôm nay, đừng đợi.', 'mất lửa', 'Chưa có hứng cũng được. Bắt đầu năm phút xem sao.'],
      ['lên kế hoạch', 'Nhìn xa hơn tuần này. Chọn một hướng và phác đường đi.', 'sợ bước ra', 'Kế hoạch đủ rồi, thứ thiếu là bước đầu tiên.'],
      ['mở rộng', 'Việc bạn gieo đang có tín hiệu. Nghĩ tới bước lớn hơn.', 'chậm trễ', 'Kết quả tới muộn hơn mong đợi. Kiểm tra lại, đừng bỏ.'],
      ['ăn mừng, ổn định', 'Dành thời gian cho người nhà hoặc bạn thân.', 'thiếu gắn kết', 'Có khoảng cách nho nhỏ ở nhà hay trong nhóm. Chủ động trước.'],
      ['cạnh tranh, tranh luận', 'Ý kiến trái chiều giúp ý tưởng tốt lên, đừng coi là công kích.', 'né xung đột', 'Nói ra khúc mắc nhẹ hơn là ôm trong lòng.'],
      ['được công nhận', 'Hôm nay dễ được khen. Nhận lời khen, đừng gạt đi.', 'thiếu ghi nhận', 'Tự ghi lại ba việc bạn làm tốt, không cần ai duyệt.'],
      ['giữ vững lập trường', 'Bạn có lý. Bình tĩnh bảo vệ quan điểm.', 'quá tải', 'Không phải trận nào cũng cần đánh. Chọn một.'],
      ['tốc độ, tin tới', 'Mọi thứ chạy nhanh. Trả lời tin nhắn và chốt việc gọn.', 'hấp tấp', 'Đọc lại trước khi bấm gửi.'],
      ['bền bỉ', 'Sắp tới đích rồi. Giữ sức và giữ ranh giới.', 'kiệt sức', 'Mệt là tín hiệu, không phải yếu đuối. Nghỉ đi.'],
      ['gánh nặng', 'Bạn ôm hơi nhiều. Giao bớt hoặc dời bớt một việc.', 'trút bớt', 'Đặt xuống một thứ không phải của bạn.'],
      ['tò mò', 'Học một thứ chỉ vì vui.', 'hứng rồi bỏ', 'Chọn một ý tưởng thôi và theo nó hết tuần.'],
      ['hành động, phiêu lưu', 'Ngày của năng lượng. Vận động và dấn vào việc khó.', 'bốc đồng', 'Đi chậm một nhịp để khỏi phải quay lại sửa.'],
      ['tự tin, ấm áp', 'Sự nhiệt tình của bạn kéo người khác theo. Cứ là mình.', 'ghen tị, nghi ngờ mình', 'So sánh ít lại. Tắt mạng xã hội một buổi.'],
      ['tầm nhìn, dẫn dắt', 'Đứng ra dẫn việc. Nói rõ đích đến cho mọi người.', 'áp đặt', 'Hỏi ý người khác trước khi quyết thay họ.']]],
    ['Cups', 'Cốc', [
      ['cảm xúc mới', 'Mở lòng. Một điều dễ thương có thể tới từ chỗ không ngờ.', 'kìm nén', 'Viết ra điều bạn đang thấy, không cần hay.'],
      ['kết nối đôi bên', 'Một cuộc trò chuyện cân bằng, có cho có nhận.', 'hiểu lầm', 'Hỏi thẳng nhẹ nhàng thay vì đoán.'],
      ['tình bạn, tụ họp', 'Rủ bạn bè một bữa. Niềm vui chia ra thì lớn thêm.', 'quá chén, chuyện bên lề', 'Tránh chuyện nói sau lưng.'],
      ['chán, thờ ơ', 'Có một lời mời bạn đang bỏ qua. Nhìn lại lần nữa.', 'hứng thú trở lại', 'Bạn sẵn sàng thử lại rồi. Nói có với một điều.'],
      ['tiếc nuối', 'Buồn thì cứ buồn, nhưng để ý thứ vẫn còn.', 'nguôi ngoai', 'Bạn đang bước qua rồi. Cho phép mình vui lại.'],
      ['kỷ niệm', 'Nhắn cho một người bạn cũ, hay nghe lại bài nhạc xưa.', 'kẹt ở quá khứ', 'Ngày xưa đẹp, nhưng hôm nay cần bạn hơn.'],
      ['nhiều lựa chọn, mơ mộng', 'Đừng để mơ thay cho làm. Chọn một thứ thật.', 'tỉnh táo', 'Bạn thấy rõ hơn rồi. Bỏ bớt lựa chọn ảo.'],
      ['rời đi', 'Được phép rời thứ không còn nuôi dưỡng mình.', 'chưa dám buông', 'Hỏi mình: ở lại vì muốn, hay vì quen?'],
      ['mãn nguyện', 'Tận hưởng điều bạn đang có. Tự thưởng một chút.', 'chưa thấy đủ', 'Điều bạn thiếu có thật là vật chất không?'],
      ['hạnh phúc gia đình', 'Ngày hợp để ở bên người thương.', 'lệch kỳ vọng', 'Gia đình không cần hoàn hảo để đáng quý.'],
      ['nhạy cảm, bất ngờ', 'Nghe đứa trẻ trong mình. Làm gì đó ngộ nghĩnh.', 'dễ tổn thương', 'Đừng vội tin suy nghĩ lúc đang mệt.'],
      ['lãng mạn, lời mời', 'Nói lời dễ thương với ai đó. Ý tưởng nghệ thuật cũng dễ tới.', 'mơ hồ, hứa suông', 'Xem hành động, đừng chỉ nghe lời.'],
      ['thấu cảm', 'Bạn hiểu người khác rất rõ hôm nay. Nhớ hiểu cả mình.', 'gánh cảm xúc thay người', 'Thương người không có nghĩa là mang hộ.'],
      ['điềm tĩnh', 'Giữ cảm xúc cân bằng giữa lúc người khác rối.', 'dồn nén', 'Bình tĩnh không phải là giấu. Kể với một người tin cậy.']]],
    ['Swords', 'Kiếm', [
      ['sáng rõ', 'Đầu óc sắc bén. Hợp để viết, học và ra quyết định.', 'rối trí', 'Ghi hết ra giấy trước rồi mới nghĩ.'],
      ['phân vân', 'Bạn đang né một lựa chọn. Đặt hạn cho nó.', 'phải chọn', 'Thông tin đủ rồi, chọn thôi.'],
      ['đau lòng', 'Chuyện buồn cần được thở. Nhẹ tay với mình hôm nay.', 'đang lành', 'Vết cũ bớt nhói rồi. Đừng khơi lại.'],
      ['nghỉ ngơi', 'Nghỉ là một phần của công việc. Ngủ sớm.', 'khó yên', 'Tắt màn hình trước khi ngủ một tiếng.'],
      ['thắng mà mệt', 'Thắng cuộc cãi mà mất người thì có đáng?', 'làm hoà', 'Một lời xin lỗi ngắn là đủ mở đường.'],
      ['chuyển tiếp', 'Đang rời chỗ sóng sang chỗ êm. Cứ đi từ từ.', 'hành lý cũ', 'Bỏ lại một nỗi bận tâm không còn cần.'],
      ['khéo léo, kín đáo', 'Tìm cách thông minh hơn, nhưng giữ thành thật.', 'thú nhận', 'Nói thật sớm thì nhẹ sớm.'],
      ['tự trói mình', 'Bạn có nhiều đường hơn bạn nghĩ. Hỏi người ngoài cuộc.', 'gỡ trói', 'Một giới hạn hoá ra chỉ ở trong đầu.'],
      ['lo âu ban đêm', 'Nỗi lo lúc khuya thường phóng đại. Viết ra, sáng tính. Nặng quá thì kể với ai đó.', 'nhẹ lòng', 'Đỡ lo dần rồi. Nhận giúp đỡ khi có người đưa tay.'],
      ['chạm đáy', 'Chuyện này kết thúc rồi, và từ đây chỉ còn đi lên.', 'hồi phục', 'Đứng dậy chậm thôi, vẫn là đứng dậy.'],
      ['ham hỏi', 'Đặt nhiều câu hỏi. Tra cứu trước khi tin.', 'nói mà chưa làm', 'Bớt bàn, làm thử một phần nhỏ.'],
      ['lao tới', 'Tập trung cao và làm nhanh một việc khó.', 'nóng vội', 'Kiểm tra lại số liệu và lời lẽ.'],
      ['thẳng thắn', 'Nói rõ ranh giới, ngắn gọn và tử tế.', 'lạnh lùng', 'Sự thật cũng cần được gói nhẹ.'],
      ['lý trí, công tâm', 'Quyết bằng dữ kiện. Bạn đang nhìn khá khách quan.', 'khắt khe', 'Đúng thôi chưa đủ, còn cần dễ nghe.']]],
    ['Pentacles', 'Tiền', [
      ['cơ hội thực tế', 'Có mầm cho tiền bạc hoặc sức khoẻ. Gieo một thói quen nhỏ.', 'lỡ nhịp', 'Xem lại chi tiết trước khi nhận lời.'],
      ['xoay xở', 'Nhiều việc cùng lúc. Xếp ưu tiên và giữ nhịp.', 'mất cân bằng', 'Bỏ một quả bóng xuống trước khi rơi hết.'],
      ['làm việc nhóm', 'Tay nghề của bạn được để ý. Phối hợp sẽ ra kết quả tốt.', 'lệch ý', 'Thống nhất cách làm trước khi làm tiếp.'],
      ['giữ chặt', 'Tiết kiệm tốt, nhưng đừng siết đến khổ.', 'nới tay', 'Kiểm tra khoản chi theo cảm xúc.'],
      ['thiếu thốn', 'Khó khăn là tạm. Có người sẵn lòng giúp nếu bạn hỏi.', 'khá lên', 'Tình hình đỡ dần. Giữ nhịp chi tiêu gọn.'],
      ['cho và nhận', 'Giúp ai đó một việc nhỏ, hoặc nhận giúp mà không ngại.', 'cho đi lệch', 'Để ý mối quan hệ chỉ có một chiều.'],
      ['kiên nhẫn chờ', 'Cây đang lớn. Nhìn lại tiến độ, chỉnh nhẹ rồi chờ.', 'sốt ruột', 'Đừng nhổ cây lên xem rễ.'],
      ['rèn nghề', 'Lặp lại và làm kỹ. Ngày rất hợp để luyện kỹ năng.', 'làm cho xong', 'Chậm lại, chất lượng hơn số lượng.'],
      ['tự chủ', 'Tận hưởng thành quả tự tay làm ra.', 'phụ thuộc', 'Tự lo được một khoản nhỏ cũng là bước tiến.'],
      ['bền vững, gia đình', 'Nghĩ đường dài: tiền để dành, nhà cửa, người thân.', 'chuyện tiền trong nhà', 'Nói rõ ràng về tiền sẽ đỡ mất lòng.'],
      ['học việc', 'Bắt đầu học một kỹ năng thực tế. Ghi chép kỹ.', 'xao nhãng', 'Dọn bàn, cất điện thoại, học 25 phút.'],
      ['đều đặn', 'Không cần nhanh, cần đều. Làm đúng việc đã hẹn.', 'trì trệ', 'Đổi chỗ ngồi hoặc đổi thứ tự việc cho đỡ ì.'],
      ['chu đáo, thực tế', 'Chăm nhà cửa, bữa ăn và ví tiền của mình.', 'quên chăm mình', 'Bạn cũng nằm trong danh sách cần được chăm.'],
      ['vững vàng', 'Quyết định chắc tay, nghĩ cho lâu dài.', 'chạy theo vật chất', 'Đủ là bao nhiêu? Viết ra con số của bạn.']]],
  ];
  function card(i) {
    const img = `/tarot/${String(i).padStart(2, '0')}.jpg`;   // Rider-Waite-Smith, xem tarot/NGUON.txt
    if (i < 22) { const [en, vi, k, t, rk, rt] = MAJOR[i]; return { id: i, en, vi, img, up: [k, t], down: [rk, rt] }; }
    const [en, vi, list] = SUITS[Math.floor((i - 22) / 14)], r = (i - 22) % 14, [k, t, rk, rt] = list[r];
    return { id: i, en: `${RANKS[r][0]} of ${en}`, vi: `${RANKS[r][1]} ${vi}`, img, up: [k, t], down: [rk, rt] };
  }
  /* Rút ngẫu nhiên thật, đều trên 78 lá; khoảng 1/3 số lần ra lá ngược */
  function draw() {
    const buf = new Uint32Array(2);
    const max = Math.floor(2 ** 32 / 78) * 78;
    do crypto.getRandomValues(buf); while (buf[0] >= max);
    return { card: buf[0] % 78, rev: buf[1] % 3 === 0 };
  }
  return { card, draw, SIZE: 78 };
})();
if (typeof module !== 'undefined') module.exports = Tarot;
