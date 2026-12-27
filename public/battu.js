/* Phần luận sâu của Tứ Trụ: tàng can, thập thần, nạp âm, trường sinh, thần sát, lưu niên. Phần tính trụ nằm ở almanac.js */
'use strict';
const BatTu = (() => {
  const mod = (a, n) => ((a % n) + n) % n;
  const NAP = ['Hải Trung Kim (vàng trong biển)', 'Lư Trung Hoả (lửa trong lò)', 'Đại Lâm Mộc (cây rừng lớn)', 'Lộ Bàng Thổ (đất ven đường)', 'Kiếm Phong Kim (vàng mũi kiếm)', 'Sơn Đầu Hoả (lửa trên núi)', 'Giản Hạ Thuỷ (nước khe suối)', 'Thành Đầu Thổ (đất trên thành)', 'Bạch Lạp Kim (vàng nến trắng)', 'Dương Liễu Mộc (cây dương liễu)',
    'Tuyền Trung Thuỷ (nước trong suối)', 'Ốc Thượng Thổ (đất trên mái)', 'Tích Lịch Hoả (lửa sấm sét)', 'Tùng Bách Mộc (cây tùng bách)', 'Trường Lưu Thuỷ (nước chảy dài)', 'Sa Trung Kim (vàng trong cát)', 'Sơn Hạ Hoả (lửa chân núi)', 'Bình Địa Mộc (cây đồng bằng)', 'Bích Thượng Thổ (đất trên vách)', 'Kim Bạch Kim (vàng lá)',
    'Phúc Đăng Hoả (lửa đèn dầu)', 'Thiên Hà Thuỷ (nước trên trời)', 'Đại Trạch Thổ (đất nền lớn)', 'Thoa Xuyến Kim (vàng trang sức)', 'Tang Đố Mộc (cây dâu)', 'Đại Khê Thuỷ (nước suối lớn)', 'Sa Trung Thổ (đất pha cát)', 'Thiên Thượng Hoả (lửa trên trời)', 'Thạch Lựu Mộc (cây lựu)', 'Đại Hải Thuỷ (nước biển lớn)'];
  const napAm = (p) => NAP[mod(6 * p.can - 5 * p.chi, 60) >> 1];
  const SINH = ['Trường sinh', 'Mộc dục', 'Quan đới', 'Lâm quan', 'Đế vượng', 'Suy', 'Bệnh', 'Tử', 'Mộ', 'Tuyệt', 'Thai', 'Dưỡng'], START = [11, 6, 2, 9, 2, 9, 5, 0, 8, 3];
  const sinh = (can, chi) => SINH[mod(can % 2 ? START[can] - chi : chi - START[can], 12)];
  /* Nhật chủ: [hình ảnh, tính, hợp việc, nhắc nhở] */
  const ME = [
    ['cây lớn', 'Thẳng, có chí, thích vươn lên và che chở người khác.', 'giáo dục, quản lý, việc xây từ gốc', 'Cây cứng dễ gãy. Tập đổi ý khi có thông tin mới.'],
    ['dây leo, hoa cỏ', 'Mềm mại, khéo, thích nghi giỏi và bền hơn vẻ ngoài.', 'thiết kế, tư vấn, chăm sóc, kinh doanh nhỏ', 'Đừng dựa mãi vào một chỗ. Tự có rễ riêng.'],
    ['mặt trời', 'Rộng rãi, nhiệt tình, vào phòng là sáng lên.', 'truyền thông, giảng dạy, bán hàng, sân khấu', 'Đừng cháy hết trong một ngày. Chừa sức cho việc dài.'],
    ['ngọn đèn', 'Ấm, tinh ý, chăm người bằng những việc nhỏ.', 'viết, tâm lý, nghệ thuật, nghiên cứu', 'Cảm xúc dễ chao theo gió. Có một người để trút lòng.'],
    ['núi', 'Vững, đáng tin, chậm mà chắc.', 'vận hành, bất động sản, tài chính, quản lý', 'Giữ lời là tốt, giữ định kiến thì không.'],
    ['đất vườn', 'Bao dung, chu đáo, nuôi được nhiều thứ cùng lúc.', 'nhân sự, giáo dục, ẩm thực, chăm sóc', 'Đừng nhận hết lo lắng của người khác về mình.'],
    ['quặng, thanh kiếm', 'Dứt khoát, nghĩa khí, thích rõ ràng đúng sai.', 'kỹ thuật, luật, thể thao, điều hành', 'Nói thật mà nhẹ thì vẫn là nói thật.'],
    ['trang sức', 'Tinh tế, có gu, tiêu chuẩn cao.', 'thời trang, tài chính, ngôn ngữ, kỹ nghệ tinh', 'Bớt soi lỗi của mình. Xong tốt hơn hoàn hảo.'],
    ['sông lớn, biển', 'Rộng đường, linh hoạt, ham khám phá.', 'thương mại, du lịch, công nghệ, truyền thông', 'Nước cần bờ. Đặt giới hạn để khỏi tràn.'],
    ['mưa, sương', 'Nhạy, sâu, trực giác tốt, âm thầm mà thấm.', 'nghiên cứu, sáng tạo, tâm lý, dữ liệu', 'Đừng để suy nghĩ đọng lại lâu. Nói ra cho trong.'],
  ];
  /* Hành cần bồi: màu, hướng, thói quen, nghề */
  const NEED = [
    ['xanh lá', 'Đông', 'trồng cây, đi bộ nơi nhiều cây, đọc sách, dậy sớm', 'giáo dục, xuất bản, thời trang, nông nghiệp'],
    ['đỏ, hồng, cam', 'Nam', 'ra nắng sáng, vận động ra mồ hôi, gặp người vui', 'truyền thông, năng lượng, ẩm thực, công nghệ hiển thị'],
    ['vàng đất, nâu', 'Đông Bắc, Tây Nam', 'ăn đúng bữa, dọn nhà, giữ lịch sinh hoạt đều', 'bất động sản, xây dựng, nhân sự, vận hành'],
    ['trắng, ánh kim', 'Tây', 'tập thở, sắp xếp đồ đạc, giữ kỷ luật tiền bạc', 'tài chính, cơ khí, luật, công nghệ phần cứng'],
    ['đen, xanh dương', 'Bắc', 'uống đủ nước, bơi, ngủ sớm, viết nhật ký', 'thương mại, vận chuyển, du lịch, nghiên cứu'],
  ];
  const GOD = {
    'Tỷ Kiên': 'tự lập, coi trọng bạn bè, không thích bị chỉ đạo', 'Kiếp Tài': 'dám cạnh tranh, rộng tay, cần giữ ví', 'Thực Thần': 'hưởng thụ, sáng tạo, hiền', 'Thương Quan': 'thông minh, nói sắc, ghét khuôn phép', 'Thiên Tài': 'nhạy cơ hội, xoay tiền giỏi, hào phóng',
    'Chính Tài': 'chăm, thực tế, giữ tiền đều', 'Thất Sát': 'quyết liệt, chịu áp lực, dễ căng', 'Chính Quan': 'kỷ luật, trọng danh dự, hợp tổ chức', 'Thiên Ấn': 'nghĩ sâu, khác lạ, hơi khép', 'Chính Ấn': 'ham học, được nâng đỡ, hiền' };
  const SAT = {
    'Đào hoa': 'có duyên, dễ được để ý', 'Dịch mã': 'đi nhiều, hay đổi chỗ, hợp việc di chuyển', 'Hoa cái': 'có khiếu nghệ thuật, thích một mình', 'Tướng tinh': 'có tố chất dẫn dắt', 'Thiên Ất quý nhân': 'gặp khó có người giúp', 'Văn xương': 'sáng dạ, thi cử thuận', 'Lộc thần': 'có lộc ăn, tự kiếm sống tốt', 'Kình dương': 'mạnh, dễ nóng, để ý va chạm', 'Không vong': 'chuyện ở trụ này đến muộn hoặc hụt lần đầu', 'Hồng loan': 'chuyện vui về tình cảm', 'Thiên hỷ': 'hay có tin vui' };
  const TRU = { year: 'gốc gác, thời nhỏ', month: 'cha mẹ, công việc, tuổi trẻ', day: 'bản thân, người bạn đời', hour: 'con cái, về sau' };
  const LOC = [2, 3, 5, 6, 5, 6, 8, 9, 11, 0], VAN = [5, 6, 8, 9, 8, 9, 11, 0, 2, 3], QUY = [[1, 7], [0, 8], [11, 9], [11, 9], [1, 7], [0, 8], [1, 7], [2, 6], [5, 3], [5, 3]];
  /* Tam hợp cục theo chi % 4: Thân Tý Thìn (0), Tỵ Dậu Sửu (1), Dần Ngọ Tuất (2), Hợi Mão Mùi (3) */
  const SET = { 'Đào hoa': [9, 6, 3, 0], 'Dịch mã': [2, 11, 8, 5], 'Hoa cái': [4, 1, 10, 7], 'Tướng tinh': [0, 9, 6, 3] };
  function sats(c) {
    const { year, month, day, hour } = c.pillars, all = { year, month, day, hour }, r = { year: [], month: [], day: [], hour: [] }, voids = [mod(day.chi - day.can - 2, 12), mod(day.chi - day.can - 1, 12)];
    for (const [k, p] of Object.entries(all)) {
      if (!p) continue;
      const put = (n, ok) => ok && !r[k].includes(n) && r[k].push(n);
      for (const [n, t] of Object.entries(SET)) put(n, (k !== 'day' && t[day.chi % 4] === p.chi) || (k !== 'year' && t[year.chi % 4] === p.chi));
      put('Thiên Ất quý nhân', QUY[day.can].includes(p.chi)); put('Văn xương', VAN[day.can] === p.chi); put('Lộc thần', LOC[day.can] === p.chi);
      put('Kình dương', day.can % 2 === 0 && mod(LOC[day.can] + 1, 12) === p.chi); put('Không vong', k !== 'day' && voids.includes(p.chi));
      put('Hồng loan', k !== 'year' && mod(3 - year.chi, 12) === p.chi); put('Thiên hỷ', k !== 'year' && mod(9 - year.chi, 12) === p.chi);
    }
    return r;
  }
  /* Bốn cột chi tiết */
  function detail(c) {
    const me = c.pillars.day, s = sats(c);
    return ['hour', 'day', 'month', 'year'].map((k) => { const p = c.pillars[k];
      return p && { key: k, about: TRU[k], can: p.can, chi: p.chi, god: k === 'day' ? 'Nhật chủ' : Almanac.tenGod(me.can, p.can), hidden: Almanac.TANG[p.chi].map(([x]) => [Almanac.CAN[x], Almanac.tenGod(me.can, x)]), nap: napAm(p), sinh: sinh(me.can, p.chi), sats: s[k] }; });
  }
  /* Thập thần nổi bật: đếm cả can lộ và can tàng */
  function gods(c) {
    const w = {}, me = c.pillars.day.can;
    for (const [k, p] of Object.entries(c.pillars)) { if (!p) continue; if (k !== 'day') { const g = Almanac.tenGod(me, p.can); w[g] = (w[g] || 0) + 1; } for (const [x, v] of Almanac.TANG[p.chi]) { const g = Almanac.tenGod(me, x); w[g] = (w[g] || 0) + v * (k === 'month' ? 1.5 : 1); } }
    return Object.entries(w).sort((a, b) => b[1] - a[1]);
  }
  /* Quan hệ giữa các chi trong lá số */
  function ties(c) {
    const n = { year: 'năm', month: 'tháng', day: 'ngày', hour: 'giờ' }, ks = Object.keys(n).filter((k) => c.pillars[k]), out = [];
    ks.forEach((a, i) => ks.slice(i + 1).forEach((b) => { const r = Almanac.relation(c.pillars[a].chi, c.pillars[b].chi); if (r) out.push([r, `${Almanac.CHI[c.pillars[a].chi]} (${n[a]}) và ${Almanac.CHI[c.pillars[b].chi]} (${n[b]})`]); }));
    return out;
  }
  /* Một năm so với lá số: [mức, lời] */
  function year(c, y) {
    const p = { can: mod(y - 4, 10), chi: mod(y - 4, 12) }, me = c.pillars.day, g = Almanac.tenGod(me.can, p.can), r = Almanac.relation(p.chi, me.chi), ry = Almanac.relation(p.chi, c.pillars.year.chi);
    let s = c.fit[p.can >> 1] + c.fit[Almanac.CHI_HANH[p.chi]];
    s += { xung: -1.5, 'lục hợp': 1, 'tam hợp': 1, 'hại': -0.5, 'hình': -0.5 }[r] || 0;
    s += { xung: -1, 'lục hợp': 0.5, 'tam hợp': 0.5 }[ry] || 0;
    const notes = [];
    if (p.chi === c.pillars.year.chi) { notes.push('Năm tuổi, nên giữ nhịp ổn định'); s -= 0.5; }
    if (r === 'xung') notes.push('Xung trụ ngày: dễ đổi chỗ ở, việc hoặc quan hệ');
    if (r === 'lục hợp' || r === 'tam hợp') notes.push('Hợp trụ ngày: thuận tình cảm, hợp tác');
    if (ry === 'xung') notes.push('Xung tuổi: tránh quyết định vội');
    return { y, name: Almanac.name(p), god: g, theme: Almanac.THAN[g][0], notes, level: s >= 2 ? ['Thuận', 2] : s >= 0.5 ? ['Khá', 1] : s > -1 ? ['Bình', 0] : s > -2.5 ? ['Cẩn trọng', -1] : ['Nhiều thử thách', -2] };
  }
  return { detail, gods, ties, year, napAm, sinh, ME, NEED, GOD, SAT };
})();
