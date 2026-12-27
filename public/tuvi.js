/* Lá số Tử Vi: an sao bằng thư viện iztro (MIT, chạy ngay trên máy), lời luận viết riêng cho planner.
   Ngày âm lấy từ Almanac.lunar (lịch Việt Nam). */
'use strict';
const TuVi = (() => {
  const mod = (a, n) => ((a % n) + n) % n;
  /* Lĩnh vực của 12 cung, thứ tự khớp với các câu trong STARS */
  const PALACES = ['Mệnh', 'Phụ Mẫu', 'Phúc Đức', 'Điền Trạch', 'Quan Lộc', 'Nô Bộc', 'Thiên Di', 'Tật Ách', 'Tài Bạch', 'Tử Nữ', 'Phu Thê', 'Huynh Đệ'];
  const AREA = { 'Mệnh': 'con người và tính cách', 'Phụ Mẫu': 'cha mẹ, cấp trên, giấy tờ', 'Phúc Đức': 'đời sống tinh thần, phúc phần', 'Điền Trạch': 'nhà cửa, chỗ ở', 'Quan Lộc': 'học hành, công việc', 'Nô Bộc': 'bạn bè, đồng nghiệp',
    'Thiên Di': 'đi xa, giao tiếp bên ngoài', 'Tật Ách': 'sức khoẻ', 'Tài Bạch': 'tiền bạc', 'Tử Nữ': 'con cái, sáng tạo', 'Phu Thê': 'tình cảm, hôn nhân', 'Huynh Đệ': 'anh chị em, bạn thân' };
  const TIP = { 'Mệnh': 'Tập trung vào bản thân, làm điều mình thật sự muốn.', 'Phụ Mẫu': 'Hợp gọi về nhà, làm giấy tờ, xin ý kiến người đi trước.', 'Phúc Đức': 'Cho đầu óc nghỉ, làm điều khiến mình vui.', 'Điền Trạch': 'Hợp dọn nhà, sắp lại góc học tập hoặc làm việc.',
    'Quan Lộc': 'Dồn sức cho việc quan trọng nhất ở trường hoặc chỗ làm.', 'Nô Bộc': 'Hợp gặp bạn, làm việc nhóm. Rõ ràng chuyện tiền với bạn bè.', 'Thiên Di': 'Hợp ra ngoài, gặp người mới, đổi không khí.', 'Tật Ách': 'Chăm cơ thể trước: ngủ đủ, uống nước, đừng cố quá.',
    'Tài Bạch': 'Xem lại thu chi, chốt các khoản còn treo.', 'Tử Nữ': 'Hợp sáng tạo, chơi với trẻ nhỏ, làm điều mới.', 'Phu Thê': 'Dành thời gian cho người thương, nói rõ điều mình cần.', 'Huynh Đệ': 'Hợp nhắn cho anh chị em hoặc bạn thân.' };
  /* 14 chính tinh: [hình ảnh, điểm mạnh, điểm cần để ý, 12 câu theo PALACES] */
  const STARS = {
    'Tử Vi': ['Vua', 'đĩnh đạc, biết gánh vác', 'tự ái cao, khó nhận mình sai', [
      'Bạn có dáng người dẫn đường, thích tự quyết và ghét bị coi thường.', 'Cha mẹ hoặc sếp có vị thế, kỳ vọng cao. Tôn trọng đúng mực thì được nâng đỡ nhiều.', 'Bạn cần cảm giác được nể trọng mới thấy yên lòng.', 'Hợp nhà gọn gàng, tử tế. Dễ có nhà đẹp nhưng cũng dễ chi quá tay cho nó.', 'Hợp quản lý, tổ chức, việc có quyền tự quyết.', 'Bạn bè có người giỏi, người có vị trí. Đừng để tình bạn thành cấp trên cấp dưới.', 'Ra ngoài được nể, dễ gặp quý nhân.', 'Thể trạng khá, để ý dạ dày và căng thẳng do ôm việc.', 'Kiếm tiền nhờ uy tín và vị trí. Hay chi để giữ thể diện.', 'Con cái có cá tính mạnh, dạy bằng lý lẽ tốt hơn ra lệnh.', 'Người bạn đời có chính kiến, đáng nể. Hai người cần chia việc quyết định cho rõ.', 'Anh chị em có người thành đạt, có thể nhờ cậy.']],
    'Thiên Cơ': ['Quân sư', 'nhanh trí, giỏi tính toán', 'nghĩ nhiều, hay đổi ý', [
      'Đầu óc bạn chạy liên tục, học nhanh và thích hiểu tận gốc.', 'Cha mẹ hay lo xa. Nói chuyện bằng kế hoạch cụ thể sẽ dễ được ủng hộ.', 'Khó tắt suy nghĩ. Viết ra giấy trước khi ngủ sẽ nhẹ hơn.', 'Dễ chuyển chỗ ở vài lần. Hợp nơi yên tĩnh, có cây.', 'Hợp phân tích, lập kế hoạch, công nghệ, tư vấn, dạy học.', 'Bạn bè thông minh, đến đi theo từng giai đoạn.', 'Đi nhiều thì sáng ra nhiều. Hợp học hoặc làm xa nhà.', 'Để ý thần kinh, giấc ngủ, gan.', 'Tiền đến từ chất xám, lên xuống theo từng việc. Nên có khoản cố định.', 'Con lanh lợi, hay hỏi. Bạn cũng có nhiều ý tưởng cần được làm ra.', 'Hợp người nói chuyện được lâu. Tránh thử lòng nhau.', 'Anh chị em nhanh nhẹn, ít khi ở gần lâu.']],
    'Thái Dương': ['Mặt trời', 'hào sảng, sống có trách nhiệm', 'cho đi quá sức, nóng vội', [
      'Bạn ấm áp, thẳng thắn, thích giúp người và cần được ghi nhận.', 'Cha có ảnh hưởng lớn tới bạn. Hợp làm với sếp rõ ràng.', 'Vui khi thấy mình có ích. Nhớ chừa sức cho mình.', 'Hợp nhà nhiều ánh sáng, hướng mở.', 'Hợp việc trước công chúng: truyền thông, giáo dục, nhà nước, y tế.', 'Bạn bè đông, bạn thường là người giúp trước.', 'Ra ngoài nổi bật, càng đi càng được biết tới.', 'Để ý mắt, tim, huyết áp, đau đầu.', 'Danh đến trước, tiền theo sau. Đừng ngại nói giá.', 'Con cởi mở, năng động.', 'Người ấy nhiệt tình, bận rộn. Cần hẹn giờ dành riêng cho nhau.', 'Anh chị em hào phóng, có người gánh vác việc nhà.']],
    'Vũ Khúc': ['Thần tài kiếm sĩ', 'quyết đoán, làm tới nơi', 'cứng, ít nói ra cảm xúc', [
      'Bạn thực tế, chịu khó, nói được làm được.', 'Cha mẹ nghiêm, thương bằng hành động nhiều hơn lời.', 'Khó thả lỏng khi việc chưa xong. Đặt giờ nghỉ như đặt lịch họp.', 'Có khả năng tự mua nhà nhờ tích luỹ đều.', 'Hợp tài chính, kỹ thuật, kinh doanh, việc đo được bằng kết quả.', 'Ít bạn nhưng chắc. Chuyện tiền nong cần ghi rõ.', 'Ra ngoài kiếm được tiền, hợp đi xa lập nghiệp.', 'Để ý phổi, đường thở, răng, chấn thương khi vội.', 'Đây là chỗ rất hợp của sao tiền: kiếm bằng tay nghề, giữ được của.', 'Dạy con hơi nghiêm, nhớ khen nhiều hơn.', 'Tình cảm chân thành mà khô. Nói lời thương ra miệng sẽ khác hẳn.', 'Anh chị em sòng phẳng, tự lập.']],
    'Thiên Đồng': ['Đứa trẻ', 'hiền hoà, dễ mến', 'ngại va chạm, dễ trì hoãn', [
      'Bạn dễ chịu, biết tận hưởng, ghét căng thẳng.', 'Cha mẹ hiền, gần gũi, có lúc chiều quá.', 'Có phúc hưởng những niềm vui nhỏ, ít để bụng.', 'Hợp nhà ấm cúng, có góc để lười.', 'Hợp dịch vụ, chăm sóc, sáng tạo, nơi không khí dễ thở.', 'Bạn bè vui, dễ rủ nhau đi ăn chơi.', 'Ra ngoài được quý, hợp du lịch.', 'Để ý thận, bàng quang, ăn ngọt.', 'Tiền đến nhẹ nhàng, không vội. Cần tự đặt mức tiết kiệm.', 'Con ngoan, tình cảm. Bạn hợp chơi hơn là dạy nghiêm.', 'Tình cảm êm, cần thêm chút chủ động để khỏi nhạt.', 'Anh chị em hoà thuận.']],
    'Liêm Trinh': ['Người gác cổng', 'có nguyên tắc, cuốn hút', 'cực đoan khi bị ép', [
      'Bạn vừa nghiêm vừa duyên, đã tin thì theo tới cùng.', 'Quan hệ với cha mẹ có lúc căng vì ai cũng có lý của mình.', 'Cảm xúc mạnh, cần chỗ để xả như vận động, nghệ thuật.', 'Kỹ giấy tờ khi thuê hoặc mua nhà.', 'Hợp luật, an ninh, thiết kế, kỹ thuật, việc cần kỷ luật.', 'Bạn bè chọn lọc, đã ghét thì khó làm lành.', 'Ra ngoài gây ấn tượng, tránh lời qua tiếng lại.', 'Để ý tim, máu, viêm nhiễm.', 'Kiếm tiền trong cạnh tranh tốt. Tránh khoản mập mờ.', 'Con cá tính, cần luật rõ và công bằng.', 'Yêu mãnh liệt, hay ghen. Nói thẳng thay vì im lặng.', 'Anh chị em mỗi người một ý, giữ khoảng cách vừa đủ.']],
    'Thiên Phủ': ['Kho bạc', 'vững vàng, biết giữ', 'chậm đổi mới, thích an toàn', [
      'Bạn điềm đạm, bao dung, người khác thấy yên tâm khi ở cạnh.', 'Cha mẹ là chỗ dựa tốt, có của để lại hoặc nếp nhà tốt.', 'Tâm khá ổn, thích đủ đầy hơn ồn ào.', 'Rất hợp giữ nhà đất, tích luỹ dài hạn.', 'Hợp quản trị, ngân hàng, hành chính, vận hành.', 'Bạn bè tử tế, giúp nhau thật.', 'Ra ngoài được tin cậy.', 'Sức khoẻ khá, để ý dạ dày và cân nặng.', 'Giữ tiền giỏi. Chia thành từng quỹ là hợp nhất.', 'Con được lo đủ, nhớ để con tự làm.', 'Người ấy chững chạc, biết vun vén.', 'Anh chị em đùm bọc.']],
    'Thái Âm': ['Mặt trăng', 'tinh tế, chu đáo', 'giấu lòng, dễ tủi', [
      'Bạn nhạy cảm, để ý chi tiết, có gu.', 'Mẹ ảnh hưởng nhiều tới bạn.', 'Cần khoảng lặng riêng mỗi ngày.', 'Rất hợp nhà đất, thích trang trí chỗ ở.', 'Hợp nghệ thuật, thiết kế, nghiên cứu, tài chính, chăm sóc.', 'Bạn bè nữ giúp nhiều. Ít mà sâu.', 'Đi xa hợp, nhất là nơi có nước, về đêm làm việc tốt.', 'Để ý nội tiết, mắt, giấc ngủ.', 'Tích tiểu thành đại, tiền vào đều.', 'Con tình cảm, có khiếu nghệ thuật.', 'Người ấy dịu dàng, tinh ý. Đừng bắt nhau phải đoán.', 'Chị em gái thân thiết.']],
    'Tham Lang': ['Người ham sống', 'đa tài, khéo giao tiếp', 'ham nhiều thứ một lúc', [
      'Bạn tò mò, duyên, học gì cũng biết một ít.', 'Cha mẹ khéo xã giao, quan điểm sống cởi mở.', 'Vui khi có cái mới. Tập dừng khi đủ.', 'Nhà hay có khách, thích sắm đồ.', 'Hợp bán hàng, giải trí, làm đẹp, sáng tạo nội dung.', 'Bạn bè đủ kiểu, nhớ chọn người đáng tin.', 'Ra ngoài rất có duyên, dễ có cơ hội.', 'Để ý gan, thận, chuyện ăn uống thức khuya.', 'Nhiều nguồn thu, cũng nhiều chỗ tiêu. Cần hạn mức rõ.', 'Con lanh, nhiều sở thích.', 'Đào hoa. Hợp người cùng khám phá, cần rõ ranh giới.', 'Anh chị em vui tính, mỗi người một thú.']],
    'Cự Môn': ['Người tra hỏi', 'phân tích sâu, nói có lý', 'đa nghi, lời nói dễ gây hiểu lầm', [
      'Bạn hay đặt câu hỏi, không tin ngay điều người khác nói.', 'Với cha mẹ dễ bất đồng vì lời nói. Chọn lúc bình tĩnh mà bàn.', 'Hay nghĩ tới mặt xấu của vấn đề. Kiểm chứng rồi hãy lo.', 'Xem kỹ hợp đồng nhà, ống nước, hàng xóm.', 'Hợp luật, dạy học, viết, bán hàng, nghiên cứu, y khoa.', 'Tránh chuyện kể sau lưng. Bạn thật là người nói thẳng.', 'Ra ngoài dùng lời mà nên việc, cũng vì lời mà gặp rắc rối.', 'Để ý dạ dày, miệng, họng.', 'Kiếm tiền bằng lời nói và chuyên môn.', 'Con hay cãi lý, nghe hết rồi hãy dạy.', 'Hay tranh luận. Cãi để hiểu, đừng cãi để thắng.', 'Anh chị em dễ hiểu lầm, nên nói trực tiếp.']],
    'Thiên Tướng': ['Tể tướng', 'công bằng, chỉn chu', 'nể nang, ôm việc người khác', [
      'Bạn đáng tin, thích giúp, để ý hình thức.', 'Cha mẹ mẫu mực, hay che chở.', 'Thấy yên khi mọi thứ đâu vào đấy.', 'Nhà ngăn nắp, dễ có người giúp khi mua bán.', 'Hợp trợ lý cấp cao, nhân sự, hành chính, thiết kế, dịch vụ.', 'Bạn bè tốt, hay nhờ vả. Tập nói không.', 'Ra ngoài có người đỡ đầu.', 'Để ý da, đường tiết niệu.', 'Tiền ổn, cẩn thận khi đứng tên hoặc bảo lãnh giúp.', 'Con lễ phép, biết điều.', 'Người ấy chu đáo, chăm vẻ ngoài. Hợp yêu từ tình bạn.', 'Anh chị em biết giúp nhau.']],
    'Thiên Lương': ['Người già thông thái', 'nhân hậu, che chở', 'hay dạy đời, cầu toàn', [
      'Bạn chín chắn sớm, thích giúp và cho lời khuyên.', 'Được người lớn tuổi thương và phù hộ.', 'Gặp khó hay có người gỡ. Hợp thiền, việc thiện.', 'Có duyên với nhà cũ, nhà ông bà.', 'Hợp y tế, giáo dục, luật, công tác xã hội, bảo hiểm.', 'Bạn bè lớn tuổi hoặc chín chắn, đáng học.', 'Đi xa gặp may, tai qua nạn khỏi.', 'Có bệnh thường gặp thầy gặp thuốc. Vẫn nên khám định kỳ.', 'Không ham tiền nên hay quên tính. Đặt giá đúng công sức.', 'Con hiểu chuyện, bớt giảng giải là thân hơn.', 'Hợp người chín chắn. Đừng biến mình thành phụ huynh của người ấy.', 'Có anh chị che chở.']],
    'Thất Sát': ['Tướng tiên phong', 'gan, làm nhanh', 'nóng, thích một mình một ngựa', [
      'Bạn độc lập, dám đổi, chịu áp lực tốt.', 'Sớm tự lập, có lúc khác ý cha mẹ.', 'Khó ngồi yên. Vận động là cách xả tốt nhất.', 'Chỗ ở hay thay đổi, tự tay gây dựng.', 'Hợp khởi nghiệp, kỹ thuật, thể thao, việc cần bản lĩnh.', 'Bạn bè thẳng tính, ít mà chất.', 'Ra ngoài mạnh mẽ, nhớ mềm lại khi thương lượng.', 'Để ý chấn thương, phổi, tập quá sức.', 'Tiền lên xuống mạnh. Quỹ dự phòng là bắt buộc.', 'Con mạnh mẽ, cần được tin tưởng.', 'Yêu nhanh, quyết nhanh. Chậm lại một nhịp trước chuyện lớn.', 'Anh chị em mỗi người một phương.']],
    'Phá Quân': ['Người phá cái cũ', 'dám làm lại từ đầu', 'chán nhanh, tiêu mạnh', [
      'Bạn thích cái mới, không ngại đập đi xây lại.', 'Khác thế hệ, khác cách nghĩ. Khoảng cách vừa đủ thì hoà.', 'Hay bứt rứt khi mọi thứ lặp lại.', 'Nhà hay sửa, hay đổi. Tính chi phí trước.', 'Hợp cải tổ, sáng tạo, công nghệ, việc mới mở.', 'Bạn bè thay đổi theo giai đoạn.', 'Ra ngoài nhiều biến động, cũng nhiều cơ hội.', 'Để ý thận, xương khớp, kiệt sức.', 'Tiền vào nhanh ra nhanh. Trích tiết kiệm ngay khi có tiền.', 'Con nghịch, sáng tạo, đừng gò quá.', 'Tình cảm nhiều thăng trầm. Muộn một chút thường vững hơn.', 'Anh chị em ít gần, nên chủ động liên lạc.']],
  };
  /* Phụ tinh đáng nói: [1 tốt, -1 khó, 0 tuỳ, câu] */
  const MINOR = {
    'Tả Phù': [1, 'có người giúp ngang hàng'], 'Hữu Bật': [1, 'có người giúp âm thầm'], 'Văn Xương': [1, 'học hành, giấy tờ thuận'], 'Văn Khúc': [1, 'có khiếu nói và nghệ thuật'], 'Thiên Khôi': [1, 'quý nhân lớn tuổi'], 'Thiên Việt': [1, 'quý nhân giúp kín đáo'],
    'Lộc Tồn': [1, 'giữ được của, hơi dè sẻn'], 'Thiên Mã': [1, 'đi nhiều, đổi chỗ có lợi'], 'Kình Dương': [-1, 'dễ va chạm, cần bớt gắt'], 'Đà La': [-1, 'việc hay kéo dài, cần kiên nhẫn'], 'Hỏa Tinh': [-1, 'bốc nhanh, nóng nảy'], 'Linh Tinh': [-1, 'nóng ngầm, hay để bụng'],
    'Địa Không': [-1, 'dễ hụt, đừng dồn hết vào một chỗ'], 'Địa Kiếp': [-1, 'có mất mát bất ngờ, nên giữ dự phòng'], 'Hồng Loan': [1, 'có duyên, chuyện vui'], 'Thiên Hỷ': [1, 'tin vui'], 'Hàm Trì': [0, 'đào hoa, có sức hút'], 'Thiên Hình': [-1, 'cẩn thận luật lệ, dao kéo'],
    'Cô Thần': [-1, 'có lúc thấy một mình'], 'Quả Tú': [-1, 'thích yên, dễ khép lòng'], 'Hoa Cái': [0, 'có khiếu nghệ thuật, tâm linh'], 'Long Trì': [1, 'tài lẻ, thanh lịch'], 'Phụng Các': [1, 'có gu, tài lẻ'], 'Thiên Khốc': [-1, 'dễ buồn'], 'Thiên Hư': [-1, 'dễ hao tâm'],
    'Thiên Diêu': [0, 'lãng mạn, dễ xao lòng'], 'Tam Thai': [1, 'được nâng vị thế'], 'Bát Tọa': [1, 'được nâng vị thế'], 'Ân Quang': [1, 'được ghi nhận'], 'Thiên Quý': [1, 'được quý mến'], 'Nguyệt Đức': [1, 'hiền hoà, gỡ bớt chuyện xấu'], 'Thiên Đức': [1, 'phúc, gỡ bớt chuyện xấu'], 'Giải Thần': [1, 'gỡ rối'],
  };
  const HOA = { 'Lộc': [1, 'Hoá Lộc: thuận lợi, có lộc'], 'Quyền': [1, 'Hoá Quyền: nắm quyền chủ động'], 'Khoa': [1, 'Hoá Khoa: được tiếng tốt, gặp thầy'], 'Kỵ': [-1, 'Hoá Kỵ: chỗ hay vướng, cần để tâm nhất'] };
  /* Tứ hoá theo can năm: Lộc, Quyền, Khoa, Kỵ */
  const TUHOA = [['Liêm Trinh', 'Phá Quân', 'Vũ Khúc', 'Thái Dương'], ['Thiên Cơ', 'Thiên Lương', 'Tử Vi', 'Thái Âm'], ['Thiên Đồng', 'Thiên Cơ', 'Văn Xương', 'Liêm Trinh'], ['Thái Âm', 'Thiên Đồng', 'Thiên Cơ', 'Cự Môn'], ['Tham Lang', 'Thái Âm', 'Hữu Bật', 'Thiên Cơ'],
    ['Vũ Khúc', 'Tham Lang', 'Thiên Lương', 'Văn Khúc'], ['Thái Dương', 'Vũ Khúc', 'Thái Âm', 'Thiên Đồng'], ['Cự Môn', 'Thái Dương', 'Văn Khúc', 'Văn Xương'], ['Thiên Lương', 'Tử Vi', 'Tả Phù', 'Vũ Khúc'], ['Phá Quân', 'Cự Môn', 'Thái Âm', 'Tham Lang']];
  const BRIGHT = { 'Miếu': 2, 'Vượng': 2, 'Đắc': 1, 'Lợi': 1, 'Bình': 0, 'Bất': -1, 'Hãm': -2 };

  let memo = ['', null];
  /* Lá số từ hồ sơ; thiếu giờ hoặc giới tính thì trả null */
  function chart(p) {
    if (!/^\d{4}-\d\d-\d\d$/.test(p?.birth || '') || p.hour == null || p.hour === '' || !['nam', 'nữ'].includes(p.gender)) return null;
    const key = `${p.birth} ${p.hour} ${p.gender}`;
    if (memo[0] === key) return memo[1];
    const [y, m, d] = p.birth.split('-').map(Number), hr = Number(p.hour), al = Almanac.lunar(d, m, y), ti = hr === 23 ? 12 : Math.floor((hr + 1) / 2);
    let raw;
    try { raw = iztro.astro.byLunar(`${al.y}-${al.m}-${al.d}`, ti, p.gender === 'nam' ? 'Nam' : 'Nữ', al.leap, true, 'vi-VN'); }
    catch { try { raw = iztro.astro.bySolar(p.birth, ti, p.gender === 'nam' ? 'Nam' : 'Nữ', true, 'vi-VN'); } catch { return null; } }   // tháng nhuận Việt Nam và Trung Quốc lệch nhau
    const can = mod(al.y - 4, 10), chi = mod(al.y - 4, 12), hourChi = ti % 12;
    const triet = [[8, 9], [6, 7], [4, 5], [2, 3], [0, 1]][can % 5], tuan = [mod(chi - can - 2, 12), mod(chi - can - 1, 12)];
    const palaces = raw.palaces.map((q) => {
      const c = Almanac.CHI.indexOf(q.earthlyBranch), star = (s) => ({ name: s.name, light: s.brightness || '', hoa: s.mutagen || '' });
      return { name: q.name, chi: c, can: Almanac.CAN.indexOf(q.heavenlyStem), than: q.isBodyPalace, main: q.majorStars.map(star), minor: [...q.minorStars.map(star), ...q.adjectiveStars.filter((s) => !/^(Triệt Lộ|Không Vong|Tuần Không)$/.test(s.name)).map(star)],
        from: q.decadal.range[0], to: q.decadal.range[1], sinh: q.changsheng12, triet: triet.includes(c), tuan: tuan.includes(c) };
    });
    const at = (c) => palaces.find((q) => q.chi === mod(c, 12));
    palaces.forEach((q) => { q.borrow = q.main.length ? null : at(q.chi + 6); q.score = scoreOf(q); });
    memo = [key, { palaces, at, by: (n) => palaces.find((q) => q.name === n), cuc: raw.fiveElementsClass, soul: raw.soul, body: raw.body, can, chi, lunar: al, hourChi,
      // cung tháng giêng của năm Tý; mỗi năm tiến một cung (xem Almanac.dayPalace)
      month1: { year: 2020, chi: mod(0 - (al.m - 1) + hourChi, 12) } }];
    return memo[1];
  }
  function scoreOf(q) {
    const main = q.main.length ? q.main : q.borrow?.main || [];
    let s = 0;
    main.forEach((x) => { s += (BRIGHT[x.light] ?? 0) * (q.main.length ? 1 : 0.5) + (x.hoa ? HOA[x.hoa][0] * 1.5 : 0); });
    q.minor.forEach((x) => { s += (MINOR[x.name]?.[0] || 0) * (/^(Kình|Đà|Hỏa|Linh|Địa|Tả|Hữu|Văn|Thiên Khôi|Thiên Việt|Lộc)/.test(x.name) ? 1 : 0.4) + (x.hoa ? HOA[x.hoa][0] * 1.5 : 0); });
    if (q.triet || q.tuan) s *= 0.7;
    return s;
  }
  const levelOf = (s) => (s >= 3 ? ['Rất sáng', 2] : s >= 1 ? ['Sáng', 1] : s > -1 ? ['Trung bình', 0] : s > -3 ? ['Cần để tâm', -1] : ['Nhiều thử thách', -2]);
  /* Lời luận một cung */
  function read(q) {
    const i = PALACES.indexOf(q.name), from = q.main.length ? q.main : q.borrow.main, all = [...q.main, ...q.minor], notes = [];
    const main = from.map((s) => { const t = STARS[s.name], b = BRIGHT[s.light] ?? 0;
      return { star: s, text: t[3][i], more: b <= -1 ? `Sao ở thế yếu nên dễ lộ mặt ${t[2]}.` : b >= 1 ? `Sao ở thế sáng nên phát huy được nét ${t[1]}.` : `Có nét ${t[1]}, lúc mệt thì ${t[2]}.` }; });
    if (!q.main.length) notes.push([0, `Cung không có chính tinh, mượn sao cung ${q.borrow.name} đối diện. Phần này linh hoạt, chịu ảnh hưởng nhiều từ hoàn cảnh.`]);
    all.filter((s) => s.hoa).forEach((s) => notes.push([HOA[s.hoa][0], `${s.name} ${HOA[s.hoa][1]}.`]));
    q.minor.filter((s) => MINOR[s.name]).sort((a, b) => Math.abs(MINOR[b.name][0]) - Math.abs(MINOR[a.name][0])).slice(0, 7).forEach((s) => notes.push([MINOR[s.name][0], `${s.name}: ${MINOR[s.name][1]}.`]));
    if (q.triet) notes.push([0, 'Có Triệt: chuyện ở cung này hay bị ngắt quãng lúc trẻ, về sau nhẹ dần. Triệt cũng làm giảm bớt sao xấu.']);
    if (q.tuan) notes.push([0, 'Có Tuần: mọi thứ đến chậm hơn, cả tốt lẫn xấu đều bớt.']);
    return { main, notes, level: levelOf(q.score) };
  }
  /* Hạn: đại hạn, năm, tháng, ngày */
  function luck(c, y, al) {
    const age = al.y - c.lunar.y + 1, era = c.palaces.find((q) => age >= q.from && age <= q.to) || null, can = mod(al.y - 4, 10);
    const m1 = c.month1.chi + (al.y - c.month1.year);
    const find = (name) => c.palaces.find((q) => [...q.main, ...q.minor].some((s) => s.name === name));
    return { age, era, year: c.at(al.y - 4), month: c.at(m1 + al.m - 1), day: c.at(Almanac.dayPalace(c, al)), months: Array.from({ length: 12 }, (_, i) => c.at(m1 + i)), hoa: ['Lộc', 'Quyền', 'Khoa', 'Kỵ'].map((k, i) => ({ k, star: TUHOA[can][i], palace: find(TUHOA[can][i]) })), yearName: Almanac.name({ can, chi: mod(al.y - 4, 12) }) };
  }
  return { chart, read, luck, levelOf, AREA, TIP, STARS, MINOR, HOA };
})();
