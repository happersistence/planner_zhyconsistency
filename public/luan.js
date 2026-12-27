/* Luận giải Đông Tây: ghép Tử vi, Tứ trụ và bản đồ sao. Mỗi hệ tự chấm từng chủ đề từ -2 tới 2 và nêu căn cứ;
   nhiều hệ cùng chiều thì kết luận mạnh, ngược chiều thì nói rõ chỗ vênh. Mọi câu đều lần ngược được về sao, trụ hoặc góc chiếu. */
'use strict';
const Luan = (() => {
  const { HANH, CAN, CHI, CHI_HANH } = Almanac, mod = (a, n) => ((a % n) + n) % n, avg = (xs) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0), cap = (s) => s[0].toUpperCase() + s.slice(1), low = (s) => s[0].toLowerCase() + s.slice(1);
  /* Mỗi cung hoàng đạo: Mặt Trời (cốt lõi), Mặt Trăng (cảm xúc), cung mọc (vẻ ngoài), Sao Thuỷ (cách nghĩ), Sao Kim (cách yêu, tiêu), Sao Hoả (cách làm) */
  const SIGN = [
    ['Bạn sống bằng lửa khởi đầu: thấy đáng là làm, không đợi ai cho phép.', 'Cảm xúc đến nhanh, bùng rồi tắt. Bạn cần được nói ngay, không cần được dỗ.', 'Người khác thấy bạn thẳng, nhanh, hơi vội.', 'Nghĩ nhanh, nói thẳng, chán họp dài.', 'Yêu là chủ động, thích có chút thử thách.', 'Làm theo đợt bứt tốc, giỏi mở màn.'],
    ['Bạn cần thứ sờ được: tiền trong tay, món ngon, người ở lại.', 'Bình yên khi mọi thứ quen thuộc. Bị giục là lì.', 'Người khác thấy bạn điềm, chắc, khó lay.', 'Nghĩ chậm mà nhớ lâu, cần ví dụ cụ thể.', 'Yêu bằng chăm sóc và chung thủy, thích đồ bền, đẹp.', 'Làm đều như kéo cày, càng dài hơi càng thắng.'],
    ['Bạn sống bằng tò mò: học hai thứ một lúc, nói chuyện được với đủ kiểu người.', 'Cần nói ra mới hiểu mình đang buồn gì.', 'Người khác thấy bạn lanh, trẻ, dễ bắt chuyện.', 'Bắt ý cực nhanh, dễ nhảy chủ đề.', 'Phải lòng qua câu chuyện, sợ nhạt hơn sợ xa.', 'Làm nhiều việc nhỏ cùng lúc, cần chốt từng việc.'],
    ['Bạn sống bằng gắn bó: nhớ ngày, nhớ lời, giữ người.', 'Nhạy như triều lên xuống. Nhà là nơi sạc lại.', 'Người khác thấy bạn dịu, hơi dè lúc đầu.', 'Nhớ bằng cảm xúc, học tốt khi thấy an toàn.', 'Yêu bằng nuôi nấng, cần được đáp lại.', 'Mạnh nhất khi bảo vệ người mình thương.'],
    ['Bạn sống để toả ra: khi được là mình trước mọi người, bạn sáng nhất.', 'Cần được nhìn thấy và khen thật lòng.', 'Người khác thấy bạn ấm, có khí chất.', 'Nói có hồn, giỏi kể chuyện, ghét bị cắt lời.', 'Yêu rộng tay, lãng mạn, thích được tự hào về nhau.', 'Làm hết mình khi việc mang tên mình.'],
    ['Bạn sống bằng sự tỉ mỉ: thấy chỗ lệch trước mọi người và lặng lẽ sửa.', 'Lo thì đi dọn dẹp. Yên lòng khi mọi thứ có trật tự.', 'Người khác thấy bạn gọn, khiêm tốn, hơi giữ kẽ.', 'Phân tích sắc, dễ kẹt ở chi tiết.', 'Yêu bằng việc làm nhỏ mỗi ngày, ít nói lời to.', 'Làm có quy trình, giỏi nâng chất lượng.'],
    ['Bạn sống bằng cân bằng: đẹp, công bằng, có người cùng đi.', 'Khó chịu khi quanh mình căng. Hay nhịn để giữ hoà khí.', 'Người khác thấy bạn duyên, lịch thiệp.', 'Nhìn được hai phía, nên quyết chậm.', 'Yêu là tri kỷ và thẩm mỹ, sợ cãi vã.', 'Làm tốt khi có cộng sự, cần tập nói không.'],
    ['Bạn sống ở tầng sâu: hoặc hết lòng hoặc thôi.', 'Cảm xúc ngầm và mạnh, nhớ rất lâu.', 'Người khác thấy bạn kín, ánh nhìn có lực.', 'Hỏi tới tận gốc, giỏi điều tra.', 'Yêu trọn vẹn, cần tin tuyệt đối.', 'Bền bỉ âm thầm, giỏi đi qua khủng hoảng.'],
    ['Bạn sống bằng chân trời: đi, học, tin vào điều lớn hơn mình.', 'Vui lại rất nhanh khi được đi đâu đó.', 'Người khác thấy bạn thoáng, vui, thật.', 'Thấy bức tranh lớn, hay bỏ sót chi tiết.', 'Yêu người cho mình tự do, thích cùng khám phá.', 'Làm vì ý nghĩa, dễ hứa nhiều hơn sức.'],
    ['Bạn sống bằng leo núi: chậm, có kế hoạch, và tới đỉnh.', 'Giấu buồn sau việc. Cần được phép yếu lòng.', 'Người khác thấy bạn chín, đáng tin, hơi xa.', 'Nghĩ thực tế, có đầu có cuối.', 'Yêu nghiêm túc, thể hiện bằng trách nhiệm.', 'Kỷ luật cao, giỏi việc dài năm.'],
    ['Bạn sống bằng khác biệt: nghĩ trước thời, ghét bị đóng khung.', 'Lùi ra xa để hiểu cảm xúc, nên người khác tưởng bạn lạnh.', 'Người khác thấy bạn lạ, thân thiện mà có khoảng cách.', 'Nghĩ hệ thống, nhiều ý mới.', 'Yêu từ tình bạn, cần không gian riêng.', 'Làm theo cách riêng, hợp nhóm có lý tưởng.'],
    ['Bạn sống bằng cảm nhận: thấm được điều người khác chưa nói.', 'Dễ hút buồn của người khác. Cần giờ một mình để xả.', 'Người khác thấy bạn mơ, hiền, khó nắm.', 'Nghĩ bằng hình ảnh, trực giác tốt.', 'Yêu lãng mạn, dễ lý tưởng hoá người ta.', 'Làm theo cảm hứng, cần khung giờ để giữ nhịp.'],
  ];
  const ROLE = { Sun: 0, Moon: 1, Asc: 2, Mercury: 3, Venus: 4, Mars: 5 };
  const BODY = ['đầu, sốt nóng', 'cổ, họng', 'phổi, vai, thần kinh', 'dạ dày', 'tim, lưng', 'ruột, tiêu hoá', 'thận, da', 'nội tiết, cơ quan sinh sản', 'hông, gan', 'xương, khớp, răng', 'tuần hoàn, cổ chân', 'miễn dịch, bàn chân'];
  const HOUSE = ['', 'bản thân', 'tiền tự kiếm', 'học, viết, anh em', 'nhà cửa, gốc gác', 'sáng tạo, tình yêu', 'công việc hằng ngày, sức khoẻ', 'bạn đời, đối tác', 'tiền chung, biến đổi', 'đi xa, học cao', 'sự nghiệp, danh tiếng', 'bạn bè, cộng đồng', 'nội tâm, chuyện ẩn'];
  const MCJOB = ['việc mở đường, tự làm chủ', 'tài chính, ẩm thực, thứ bền và đẹp', 'viết, truyền thông, giảng dạy', 'chăm sóc, giáo dục, nhà cửa', 'dẫn dắt, sân khấu, thương hiệu cá nhân', 'phân tích, y tế, dịch vụ chất lượng cao', 'thiết kế, luật, đối ngoại', 'nghiên cứu, tâm lý, tài chính rủi ro', 'du lịch, xuất bản, học thuật', 'quản lý, tổ chức lớn', 'công nghệ, cộng đồng', 'nghệ thuật, chữa lành'];
  const ORGAN = ['gan, mắt, gân', 'tim, mạch, giấc ngủ', 'dạ dày, tiêu hoá', 'phổi, da, mũi họng', 'thận, tai, lưng dưới'];
  /* Nét chung giữa các hệ, để đếm xem mấy hệ cùng nói */
  const TRAIT = { lead: 'dẫn dắt', art: 'sáng tạo, có gu', feel: 'nhạy cảm, tinh ý', order: 'kỷ luật, có trách nhiệm', talk: 'giỏi nói, giỏi kết nối', free: 'ưa tự do, đổi mới', solid: 'thực tế, giữ chắc', deep: 'nghĩ sâu, thích tìm gốc', care: 'biết chăm người', drive: 'gan góc, chịu áp lực' };
  const T_SIGN = [['lead', 'drive'], ['solid', 'art'], ['talk', 'free'], ['care', 'feel'], ['lead', 'art'], ['order', 'deep'], ['art', 'talk'], ['deep', 'drive'], ['free', 'talk'], ['order', 'solid'], ['free', 'deep'], ['feel', 'art']];
  const T_STAR = { 'Tử Vi': ['lead', 'order'], 'Thiên Cơ': ['deep', 'talk'], 'Thái Dương': ['lead', 'care'], 'Vũ Khúc': ['solid', 'drive'], 'Thiên Đồng': ['care', 'feel'], 'Liêm Trinh': ['order', 'drive'], 'Thiên Phủ': ['solid', 'care'], 'Thái Âm': ['feel', 'art'], 'Tham Lang': ['talk', 'art'], 'Cự Môn': ['talk', 'deep'], 'Thiên Tướng': ['order', 'care'], 'Thiên Lương': ['care', 'order'], 'Thất Sát': ['drive', 'free'], 'Phá Quân': ['free', 'drive'] };
  const T_GOD = { 'Tỷ Kiên': ['drive'], 'Kiếp Tài': ['drive', 'free'], 'Thực Thần': ['art', 'care'], 'Thương Quan': ['art', 'talk', 'free'], 'Thiên Tài': ['talk', 'free'], 'Chính Tài': ['solid', 'order'], 'Thất Sát': ['drive', 'lead'], 'Chính Quan': ['order', 'lead'], 'Thiên Ấn': ['deep', 'feel'], 'Chính Ấn': ['deep', 'care'] };
  const T_ME = [['lead'], ['feel', 'talk'], ['lead', 'talk'], ['feel', 'care'], ['solid'], ['care', 'solid'], ['drive', 'order'], ['art', 'order'], ['free', 'talk'], ['deep', 'feel']];

  const THEMES = { self: ['Con người', '🪞', 'Mệnh'], work: ['Sự nghiệp', '⛰️', 'Quan Lộc'], money: ['Tiền bạc', '🪙', 'Tài Bạch'], love: ['Tình cảm', '🌹', 'Phu Thê'], health: ['Sức khoẻ', '🌿', 'Tật Ách'] };

  /* Gom ba lá số; hệ nào thiếu dữ kiện thì để null */
  let memo = ['', null];
  function charts(p) {
    const key = JSON.stringify([p?.birth, p?.hour, p?.time, p?.place, p?.gender]);
    if (memo[0] === key) return memo[1];
    const b = Almanac.chart(p), a = Astro.chart(p);
    memo = [key, b && a ? { p, b, a, t: TuVi.chart(p), gods: BatTu.gods(b) } : null];
    return memo[1];
  }

  /* Độ thuận của một hành tinh gốc: cộng các góc chiếu nó nhận */
  const toneOf = (a, id) => clamp(a.aspects.filter((x) => x.a === id || x.b === id).reduce((s, x) => { const o = x.a === id ? x.b : x.a, w = 1 - x.orb / 10; return s + (x.tone ? x.tone * w : { Jupiter: 1, Venus: 1, Saturn: -0.7, Mars: -0.4, Pluto: -0.4 }[o] * w || 0); }, 0) * 0.7, -2, 2);
  const topAspect = (a, ids) => { const x = a.aspects.find((v) => (ids.includes(v.a) || ids.includes(v.b)) && v.b !== 'MC' && v.b !== 'Asc'); return x ? `${Astro.BODIES[x.a][0]} ${x.name} ${Astro.BODIES[x.b][0]}, ${x.tone > 0 ? 'dòng chảy thuận' : x.tone < 0 ? 'có lực kéo ngược, càng rèn càng mạnh' : 'hai nét này luôn đi cùng nhau'}` : ''; };
  const planetsIn = (a, houses) => Astro.PLANETS.filter((k) => houses.includes(a.pos[k].house)).map((k) => Astro.BODIES[k][0]);

  function east1(c, th) {                       // Tử vi
    if (!c.t) return null;
    const q = c.t.by(THEMES[th][2]), r = TuVi.read(q), star = r.main[0], note = r.notes.filter(([k]) => k).sort((x, y) => Math.abs(y[0]) - Math.abs(x[0]))[0];
    return { s: r.level[1], at: `Cung ${q.name}: ${r.main.map((m) => m.star.name).join(', ')}`, t: `${star.text} ${star.more}${note ? ` ${note[1]}` : ''}` };
  }
  function east2(c, th) {                       // Tứ trụ
    const { b, gods } = c, me = b.me, el = { money: mod(me + 2, 5), work: mod(me + 3, 5), out: mod(me + 1, 5), help: mod(me + 4, 5) }, has = (...n) => gods.filter(([g]) => n.includes(g)).reduce((s, [, w]) => s + w, 0), day = b.pillars.day;
    const pct_ = (i) => `${HANH[i]} ${b.elements[i]}%`, strong = b.level === 'vượng', weak = b.level === 'nhược';
    if (th === 'self') { const sp = Math.max(...b.elements) - Math.min(...b.elements), m = BatTu.ME[day.can]; return { s: sp < 25 ? 1 : sp > 45 ? -1 : 0, at: `Nhật chủ ${CAN[day.can]} ${HANH[me]}, thân ${b.level}`, t: `${cap(m[0])}. ${m[1]} ${strong ? 'Sức dư nên cần việc đủ lớn để xả.' : weak ? 'Sức mỏng nên chọn đúng người đi cùng quan trọng hơn cố một mình.' : 'Sức vừa, giữ nhịp đều là thắng.'}` }; }
    if (th === 'work') { const q = has('Chính Quan', 'Thất Sát'), a = has('Chính Ấn', 'Thiên Ấn'), e = has('Thực Thần', 'Thương Quan'), top = [[q, 'Quan Sát', 'hợp tổ chức có thứ bậc, nhận trách nhiệm thì lên'], [a, 'Ấn', 'hợp nghề cần bằng cấp, chuyên môn sâu, có thầy dẫn'], [e, 'Thực Thương', 'hợp nghề bán tài năng: sáng tạo, nói, viết, kỹ thuật']].sort((x, y) => y[0] - x[0])[0]; return { s: clamp(b.fit[el.work] * (q > 0.8 ? 1 : 0.4) + (q > 0.5 && a > 0.5 ? 1 : 0) + (top[0] > 1.5 ? 0.5 : 0), -2, 2), at: `${top[1]} nổi, ${pct_(el.work)} (hành chủ sự nghiệp)`, t: `${cap(top[2])}. ${b.fit[el.work] < 0 ? 'Áp lực công việc dễ rút sức bạn, nên chọn nơi có người đỡ đầu.' : 'Áp lực vừa phải lại làm bạn giỏi lên.'}` }; }
    if (th === 'money') { const w = has('Chính Tài', 'Thiên Tài'), rob = has('Kiếp Tài', 'Tỷ Kiên'); return { s: clamp(b.fit[el.money] * 0.8 + (w > 1.2 ? 0.8 : w < 0.4 ? -0.6 : 0) - (rob > 2 ? 0.8 : 0), -2, 2), at: `Tài tinh ${w.toFixed(1).replace('.', ',')} điểm, ${pct_(el.money)}`, t: weak && w > 1.2 ? 'Thân nhược mà Tài nhiều: thấy tiền nhiều nơi nhưng giữ khó. Đi chắc một nguồn trước, chung vốn phải có giấy tờ.' : w < 0.4 ? 'Tài mỏng trong lá số: tiền đến từ tay nghề và uy tín, ít từ may mắn. Đừng trông vào lướt sóng.' : rob > 2 ? 'Tỷ Kiếp mạnh nên tiền dễ chảy theo bạn bè, anh em. Tách tài khoản để dành ra riêng.' : 'Tài có gốc: làm đều thì tích được, hợp dòng tiền ổn định.' }; }
    if (th === 'love') { const male = c.p.gender === 'nam', star = !c.p.gender ? null : male ? has('Chính Tài', 'Thiên Tài') : has('Chính Quan', 'Thất Sát'), ties = BatTu.ties(b).filter(([, t]) => t.includes('(ngày)')), bad = ties.some(([r]) => r === 'xung' || r === 'hại'), good = ties.some(([r]) => /hợp/.test(r)); return { s: clamp((good ? 1 : 0) - (bad ? 1.2 : 0) + (star == null ? 0 : star > 0.6 && star < 2.6 ? 0.7 : star >= 2.6 ? -0.5 : -0.3), -2, 2), at: `Cung phối ngẫu là chi ngày ${CHI[day.chi]}${ties[0] ? `, ${ties[0][0]} trong lá số` : ''}`, t: bad ? 'Chi ngày bị xung hoặc hại: tình cảm hay gặp lúc chuyển chỗ, chuyển việc. Bàn trước chuyện tiền và chỗ ở thì bền.' : good ? 'Chi ngày được hợp: dễ có người gắn bó, thường gặp qua người quen hoặc công việc.' : star != null && star >= 2.6 ? 'Nhiều lựa chọn nên dễ phân vân. Chậm lại để biết ai hợp lối sống mình.' : 'Chi ngày yên: tình cảm lớn lên từ thời gian bên nhau hơn là sét đánh.' }; }
    const hi = b.elements.indexOf(Math.max(...b.elements)), lo = b.elements.indexOf(Math.min(...b.elements)), sp = b.elements[hi] - b.elements[lo]; return { s: sp < 25 ? 1 : sp < 38 ? 0 : sp < 50 ? -1 : -1.6, at: `${pct_(hi)} dư, ${pct_(lo)} thiếu`, t: `Để ý ${ORGAN[lo]} trước, rồi tới ${ORGAN[hi]}. Bồi hành ${HANH[lo]}: ${BatTu.NEED[lo][2]}.` };
  }
  function west(c, th) {                        // Bản đồ sao
    const { a } = c, g = (id) => Astro.SIGNS[a.pos[id].sign], line = (id) => SIGN[a.pos[id].sign][ROLE[id]], tail = (s) => (s ? ` ${s}.` : '');
    if (th === 'self') return { s: clamp((toneOf(a, 'Sun') + toneOf(a, 'Moon')) * 0.7, -2, 2), at: `Mặt Trời ${g('Sun')}, Mặt Trăng ${g('Moon')}${a.pos.Asc ? `, mọc ${g('Asc')}` : ''}`, t: `${line('Sun')} ${line('Moon')}${a.pos.Asc ? ` ${line('Asc')}` : ''}` };
    if (th === 'work') { const h_ = a.cusps ? planetsIn(a, [10, 6]) : []; return { s: clamp(toneOf(a, 'Saturn') * 0.6 + toneOf(a, a.pos.MC ? 'MC' : 'Sun') * 0.6 + (h_.includes('Sao Mộc') ? 0.7 : 0), -2, 2), at: a.pos.MC ? `Thiên đỉnh ${g('MC')}${h_.length ? `, ${h_.slice(0, 3).join(', ')} ở nhà sự nghiệp và công việc` : ''}` : `Sao Hoả ${g('Mars')}, Sao Thổ ${g('Saturn')}`, t: `${a.pos.MC ? `Đường danh nghiệp nghiêng về ${MCJOB[a.pos.MC.sign]}. ` : ''}${line('Mars')}${tail(topAspect(a, ['Saturn', 'Mars']))}` }; }
    if (th === 'money') { const h_ = a.cusps ? planetsIn(a, [2, 8]) : []; return { s: clamp(toneOf(a, 'Venus') * 0.6 + toneOf(a, 'Jupiter') * 0.7 + (h_.includes('Sao Mộc') || h_.includes('Sao Kim') ? 0.6 : 0) - (h_.includes('Hải Vương') ? 0.5 : 0), -2, 2), at: `Sao Mộc ${g('Jupiter')}${a.cusps ? `, nhà tiền bạc ở ${Astro.SIGNS[Math.floor(a.cusps[1] / 30)]}` : ''}`, t: `${a.cusps ? `Cách kiếm tiền mang màu ${Astro.SIGNS[Math.floor(a.cusps[1] / 30)]}: ${MCJOB[Math.floor(a.cusps[1] / 30)]}. ` : ''}${cap(topAspect(a, ['Jupiter', 'Venus']) || 'Sao Mộc đứng riêng, may mắn đến khi bạn chủ động mở rộng')}.` }; }
    if (th === 'love') { const h_ = a.cusps ? planetsIn(a, [7]) : []; return { s: clamp(toneOf(a, 'Venus') * 0.8 + toneOf(a, 'Moon') * 0.5 - (h_.includes('Sao Thổ') ? 0.5 : 0), -2, 2), at: `Sao Kim ${g('Venus')}${a.cusps ? `, nhà bạn đời ở ${Astro.SIGNS[a.pos.Asc.sign < 6 ? a.pos.Asc.sign + 6 : a.pos.Asc.sign - 6]}` : ''}`, t: `${line('Venus')}${a.cusps ? ` Bạn bị hút về người có nét ${T_SIGN[mod(a.pos.Asc.sign + 6, 12)].map((k) => TRAIT[k]).join(', ')}.` : ''}${tail(topAspect(a, ['Venus']))}` }; }
    const s6 = a.cusps ? Math.floor(a.cusps[5] / 30) : a.pos.Sun.sign; return { s: clamp(toneOf(a, 'Mars') * 0.5 + toneOf(a, 'Moon') * 0.5, -2, 2), at: a.cusps ? `Nhà sức khoẻ ở ${Astro.SIGNS[s6]}` : `Mặt Trời ${g('Sun')}`, t: `Chỗ dễ lên tiếng trước: ${BODY[s6]}. ${toneOf(a, 'Moon') < -0.5 ? 'Mặt Trăng bị căng nên cảm xúc kéo cơ thể xuống theo. Ngủ là thuốc.' : 'Cảm xúc khá đỡ cơ thể, giữ giờ ngủ là ổn.'}` };
  }

  /* Lời kết theo chủ đề và mức */
  const WORDS = {
    self: ['Bên trong bạn có hai lực kéo nhau. Đó là lý do bạn hay mệt dù ngoài mặt ổn. Đừng ép mình về một kiểu người, hãy chia đời sống thành chỗ để làm và chỗ để thở.', 'Con người bạn nhiều lớp, hợp cảnh thì sáng, sai cảnh thì mờ. Chọn môi trường quan trọng ngang với cố gắng.', 'Gốc của bạn chắc. Điều bạn tin về mình phần lớn là đúng, cứ đi theo đường đó và bớt so với người khác.'],
    work: ['Đường sự nghiệp không trải thảm, thường phải đổi hướng một lần rồi mới vào đúng chỗ. Lấy nghề làm gốc, chức danh tính sau.', 'Sự nghiệp lên theo công sức, ít đột biến. Mỗi hai ba năm thêm một kỹ năng khó là cách leo chắc nhất.', 'Sự nghiệp là chỗ bạn có lực. Khi được giao trách nhiệm thật, bạn lớn rất nhanh. Dám nhận phần khó.'],
    money: ['Tiền là bài học của bạn: vào được nhưng dễ rò. Quỹ dự phòng trước, đầu tư sau, và không đứng tên vay hộ ai.', 'Tiền theo kiểu nước chảy chậm. Có hệ thống để dành tự động thì tới ba, bốn năm sẽ thấy khác hẳn.', 'Cửa tiền bạc sáng. Nhưng sáng thì dễ chủ quan: mỗi lần thu nhập tăng, giữ lại một nửa phần tăng.'],
    love: ['Tình cảm cần thời gian để đúng. Yêu sớm thì dễ là bài tập, muộn hơn thì vững hơn. Nói ra điều mình cần, đừng đợi người ta đoán.', 'Tình cảm bình thường mà bền nếu cả hai cùng vun. Cái đáng lo là im lặng, cãi nhau thì vẫn gỡ được.', 'Bạn có duyên và biết giữ người. Chọn người cùng nhịp sống, phần còn lại tự khớp.'],
    health: ['Cơ thể bạn báo trước rất rõ, vấn đề là bạn hay bỏ qua. Khám định kỳ và ngủ đủ là hai việc không mặc cả.', 'Sức khoẻ trung bình khá, lên xuống theo giờ giấc. Giữ giờ ngủ cố định là đòn bẩy lớn nhất.', 'Nền thể lực tốt, hồi nhanh. Đừng lấy đó làm cớ để thức khuya mãi.'],
  };
  const bandOf = (s) => (s >= 0.35 ? 2 : s <= -0.35 ? 0 : 1);
  /* Mặt bằng chung đo trên 180 lá số ngẫu nhiên. Trừ đi để điểm là so với người thường, không phải ai cũng được khen */
  const BASE = { 'Tử vi': { self: 0.8, work: 0.8, money: 0.7, love: 0.75, health: 0.7 }, 'Tứ trụ': { self: 0.1, work: 0.8, money: -0.1, love: 0.3, health: -0.1 }, 'Bản đồ sao': { self: 0.15, work: 0.2, money: 0.25, love: 0.15, health: 0.05 } };
  const LABEL = ['Cần rèn', 'Trung hoà', 'Thuận'];
  function theme(c, th) {
    const rows = [['Tử vi', east1(c, th)], ['Tứ trụ', east2(c, th)], ['Bản đồ sao', west(c, th)]].filter(([, r]) => r).map(([sys, r]) => ({ sys, ...r, s: clamp(r.s - BASE[sys][th], -2, 2) })), s = avg(rows.map((r) => r.s)), b = bandOf(s), up = rows.filter((r) => r.s >= 0.5), down = rows.filter((r) => r.s <= -0.5);
    const names = (xs) => xs.map((r) => r.sys).join(' và ');
    const meet = up.length === rows.length ? `Cả ${rows.length} hệ cùng nói thuận, đây là điểm chắc nhất.` : down.length === rows.length ? `Cả ${rows.length} hệ cùng nhắc cẩn thận, nên coi đây là việc phải rèn.` : up.length && down.length ? `${names(up)} thấy thuận, ${names(down)} lại nhắc cẩn thận. Tức là có lực nhưng kèm điều kiện, làm đúng cách mới ra.` : up.length ? `${names(up)} thấy thuận, phần còn lại trung tính.` : down.length ? `${names(down)} nhắc cẩn thận, phần còn lại trung tính.` : 'Các hệ đều ở mức giữa: kết quả nằm ở cách bạn sống.';
    return { id: th, name: THEMES[th][0], icon: THEMES[th][1], rows, s, band: b, label: LABEL[b], meet, end: WORDS[th][b], agree: up.length === rows.length || down.length === rows.length };
  }
  function traits(c) {
    const n = {}, put = (sys, ks) => ks.forEach((k) => ((n[k] ??= {})[sys] = 1)), { a, b, t, gods } = c;
    put('Bản đồ sao', [...T_SIGN[a.pos.Sun.sign], ...T_SIGN[a.pos.Moon.sign], ...(a.pos.Asc ? T_SIGN[a.pos.Asc.sign] : [])]); put('Tứ trụ', [...T_ME[b.pillars.day.can], ...gods.slice(0, 2).flatMap(([g]) => T_GOD[g] || [])]);
    if (t) { const q = t.by('Mệnh'); put('Tử vi', (q.main.length ? q.main : q.borrow.main).flatMap((s) => T_STAR[s.name] || [])); }
    return Object.entries(n).map(([k, v]) => ({ name: TRAIT[k], by: Object.keys(v) })).sort((x, y) => y.by.length - x.by.length).slice(0, 6);
  }

  /* ---------- Thời vận ---------- */
  const TOPIC = { self: ['Sun', 'Moon', 'Asc'], work: ['MC', 'Sun', 'Saturn', 'Mars'], money: ['Venus', 'Jupiter', 'Sun'], love: ['Venus', 'Moon', 'Mars'], health: ['Mars', 'Moon', 'Asc'], study: ['Mercury', 'Jupiter', 'Sun'], home: ['Moon', 'Venus', 'Saturn'], travel: ['Jupiter', 'Sun', 'Mercury'] };
  const PAL = { self: 'Mệnh', work: 'Quan Lộc', money: 'Tài Bạch', love: 'Phu Thê', health: 'Tật Ách', study: 'Quan Lộc', home: 'Điền Trạch', travel: 'Thiên Di' };
  const GODS = { work: { 'Chính Quan': 1, 'Chính Ấn': 0.7, 'Thất Sát': 0.2, 'Thương Quan': -0.6 }, money: { 'Chính Tài': 1, 'Thiên Tài': 1, 'Thực Thần': 0.6, 'Kiếp Tài': -1, 'Tỷ Kiên': -0.4 }, love: { 'Chính Tài': 0.6, 'Chính Quan': 0.6, 'Thực Thần': 0.4, 'Kiếp Tài': -0.5, 'Thương Quan': -0.4 }, study: { 'Chính Ấn': 1, 'Thiên Ấn': 0.6, 'Thực Thần': 0.4, 'Thiên Tài': -0.4 }, health: { 'Thực Thần': 0.6, 'Chính Ấn': 0.5, 'Thất Sát': -0.8 }, home: { 'Chính Ấn': 0.8, 'Chính Tài': 0.6, 'Kiếp Tài': -0.6 }, travel: { 'Thiên Tài': 0.5, 'Thực Thần': 0.5, 'Thương Quan': 0.3 }, self: {} };
  const SLOW = ['Jupiter', 'Saturn', 'Uranus', 'Neptune', 'Pluto'];
  const flow = (xs) => clamp(xs.reduce((s, x) => s + x.tone * x.power, 0) / 2.2, -2, 2);
  const pillarOf = (name) => { const [x, y] = name.split(' '); return { can: CAN.indexOf(x), chi: CHI.indexOf(y) }; };
  function bazi(b, p, th) { const me = b.pillars.day, g = Almanac.tenGod(me.can, p.can), r = Almanac.relation(p.chi, me.chi); return { g, r, s: clamp(b.fit[p.can >> 1] * 0.7 + b.fit[CHI_HANH[p.chi]] * 0.7 + ({ xung: -1, 'lục hợp': 0.7, 'tam hợp': 0.7, 'hại': -0.4, 'hình': -0.4 }[r] || 0) + (GODS[th]?.[g] || 0), -2, 2) }; }
  const center = (parts, by) => parts.map(([k, v, t]) => [k, clamp(v - by[k], -2, 2), t]);
  function year(c, y, th = 'self') {
    const e = BatTu.year(c.b, y), parts = [['Tứ trụ', clamp(e.level[1] + (GODS[th]?.[e.god] || 0) * 0.6, -2, 2), `${e.name}, ${e.god}: ${e.theme}`]], al = { y, m: 1, d: 1 };
    if (c.t) { const L = TuVi.luck(c.t, y, al), key = L.hoa.find((x) => x.palace?.name === PAL[th]); parts.push(['Tử vi', clamp(TuVi.levelOf(L.year.score)[1] * 0.8 + (key ? (key.k === 'Kỵ' ? -1 : 0.8) : 0), -2, 2), `Lưu niên cung ${L.year.name}${key ? `, Hoá ${key.k} vào cung ${key.palace.name}` : ''}`]); }
    const seen = {}; for (const m of [2, 5, 8, 11]) Astro.transits(c.a, y, m, 15, SLOW).filter((x) => TOPIC[th].includes(x.b) || x.power > 2.2).forEach((x) => { const k = x.a + x.b; if (!seen[k] || seen[k].power < x.power) seen[k] = x; });
    const ts = Object.values(seen).sort((p, q) => q.power - p.power).slice(0, 5); parts.push(['Bản đồ sao', flow(ts), ts[0] ? say(ts[0]) : 'Không có hành tinh chậm nào chạm mạnh']);
    const ps = center(parts, { 'Tứ trụ': 0.35, 'Tử vi': 0.8, 'Bản đồ sao': 0.25 }); return { y, name: e.name, parts: ps, s: avg(ps.map((x) => x[1])) };
  }
  function month(c, y, m, th = 'self') {
    const al = Almanac.lunar(15, m, y), b = bazi(c.b, pillarOf(Almanac.day(y, m, 15).month), th), parts = [['Tứ trụ', b.s, `Tháng ${Almanac.day(y, m, 15).month}, ${b.g}: ${Almanac.THAN[b.g][0]}`]];
    if (c.t) { const q = TuVi.luck(c.t, y, al).month; parts.push(['Tử vi', clamp(TuVi.levelOf(q.score)[1] * (q.name === PAL[th] ? 1.2 : 0.7), -2, 2), `Nguyệt hạn cung ${q.name}`]); }
    const seen = {}; for (const d of [5, 15, 25]) Astro.transits(c.a, y, m, d, ['Sun', 'Venus', 'Mars', ...SLOW]).filter((x) => TOPIC[th].includes(x.b)).forEach((x) => { const k = x.a + x.b; if (!seen[k] || seen[k].power < x.power) seen[k] = x; });
    const ts = Object.values(seen).sort((p, q) => q.power - p.power).slice(0, 5); parts.push(['Bản đồ sao', flow(ts), ts[0] ? say(ts[0]) : 'Trời khá yên']);
    const ps = center(parts, { 'Tứ trụ': 0.25, 'Tử vi': 0.6, 'Bản đồ sao': 0.13 }); return { y, m, parts: ps, s: avg(ps.map((x) => x[1])) };
  }
  const MOVE = { Sun: ['được chú ý', 'dễ bị soi'], Moon: ['lòng dễ chịu', 'tâm trạng chao'], Mercury: ['nói và viết trôi chảy', 'dễ hiểu lầm, sai giấy tờ'], Venus: ['ấm áp, có duyên, có quà', 'chiều mình quá tay'], Mars: ['có lực để làm', 'nóng, dễ va chạm'], Jupiter: ['cửa mở, gặp người giúp', 'tự tin quá đà, hứa quá sức'], Saturn: ['công sức kết trái, được giao việc thật', 'bị thử, việc chậm lại để làm cho chắc'], Uranus: ['đổi mới có lợi', 'biến động bất ngờ'], Neptune: ['cảm hứng, trực giác sáng', 'mơ hồ, dễ tin nhầm'], Pluto: ['lột xác, mạnh hẳn lên', 'áp lực buộc phải buông cái cũ'] };
  const SPOT = { Sun: 'hướng đi của bạn', Moon: 'cảm xúc và gia đình', Asc: 'bản thân và cơ thể', MC: 'sự nghiệp', Mercury: 'học hành, giấy tờ', Venus: 'tình cảm và tiền', Mars: 'sức làm việc', Jupiter: 'cơ hội', Saturn: 'trách nhiệm' };
  const say = (x) => `${Astro.BODIES[x.a][0]} ${x.name} ${Astro.BODIES[x.b][0]} gốc: ${MOVE[x.a][x.tone > 0 ? 0 : 1]}, rõ nhất ở ${SPOT[x.b]}`;

  /* Hôm nay: một lời gọn, ghép ngày hoàng đạo, nhật hạn và trời */
  function today_(c, y, m, d) {
    const day = Almanac.day(y, m, d, c.b), al = day.lunar, ts = Astro.transits(c.a, y, m, d), fast = ts.filter((x) => !SLOW.slice(1).includes(x.a)), q = c.t && c.t.at(Almanac.dayPalace(c.t, al)), mo = Astro.moon(y, m, d), sky = flow(fast.slice(0, 5));
    const parts = [day.level, ...(q ? [TuVi.levelOf(q.score)[1] * 0.6] : []), sky], s = avg(parts), b = s >= 0.6 ? 2 : s <= -0.6 ? 0 : 1, best = day.hours.filter((x) => x.good && x.own >= 0).sort((p, r) => r.own - p.own).filter((x) => x.from >= 5 && x.from < 22)[0] || day.hours.filter((x) => x.good)[0];
    return { s, band: b, day, moon: mo, retro: Astro.retro(y, m, d), title: ['Hôm nay giữ sức', 'Hôm nay đi đều', 'Hôm nay có gió thuận'][b],
      lines: [fast[0] ? `${say(fast[0])}.` : 'Trời yên, không hành tinh nào chạm mạnh vào lá số.', q ? `Nhật hạn ở cung ${q.name}: ${low(TuVi.TIP[q.name])}` : '', day.theme ? `Ngày ${day.day} với bạn là ngày ${day.theme.text}.` : '', `${cap(mo.phase.toLowerCase())} ở ${Astro.SIGNS[mo.sign]}: ${['khởi động, bớt nóng', 'ăn ngon, chăm thân', 'nhắn tin, học cái mới', 'về nhà, nấu ăn', 'vui chơi, thể hiện', 'dọn dẹp, sửa chi tiết', 'gặp gỡ, làm đẹp', 'việc cần tập trung sâu', 'ra ngoài, lên kế hoạch xa', 'việc nghiêm túc, chốt mục tiêu', 'họp nhóm, thử cách mới', 'nghỉ, nghe nhạc, sáng tác'][mo.sign]}.`].filter(Boolean),
      best: `Giờ ${best.chi} (${best.from}h-${best.to}h)`, todo: day.todo.slice(0, 3), avoid: day.avoid.slice(0, 2) };
  }

  /* ---------- Hỏi một việc ---------- */
  const ASKS = { job: ['Đổi việc', { work: 0.7, self: 0.3 }, 'work', 'Có lời mời viết ra giấy rồi mới nộp đơn nghỉ, và đủ 3 tháng chi tiêu trong quỹ dự phòng.'], biz: ['Mở kinh doanh', { money: 0.6, work: 0.4 }, 'money', 'Bán thử cho 10 khách thật trước khi thuê mặt bằng. Đặt sẵn mức lỗ sẽ dừng.'], love: ['Yêu, cưới', { love: 0.8, self: 0.2 }, 'love', 'Nói chuyện tiền, con cái, chỗ ở trước khi chọn ngày.'], home: ['Mua nhà, xe', { money: 0.8, self: 0.2 }, 'home', 'Tiền trả góp dưới 30% thu nhập và còn quỹ dự phòng sau khi mua.'], away: ['Đi xa, du học', { self: 0.5, work: 0.5 }, 'travel', 'Giấy tờ làm sớm hơn hạn một tháng, có một người quen ở nơi đến.'], study: ['Thi cử, học thêm', { work: 0.6, self: 0.4 }, 'study', 'Mỗi ngày một khung giờ cố định, tuần nào cũng có một buổi tự kiểm tra.'], invest: ['Đầu tư', { money: 1 }, 'money', 'Chỉ dùng tiền không cần đến trong 3 năm, chia nhiều phần, bỏ qua ai hứa lãi chắc chắn.'] };
  function ask(c, id, from = today()) {
    const [name, w, topic, rule] = ASKS[id], root = Object.entries(w).reduce((s, [k, v]) => s + theme(c, k).s * v, 0), ms = Array.from({ length: 12 }, (_, i) => { const k = from.y * 12 + from.m - 1 + i; return month(c, Math.floor(k / 12), (k % 12) + 1, topic); });
    const yr = year(c, Almanac.lunar(from.d, from.m, from.y).y, topic), near = avg(ms.slice(0, 3).map((x) => x.s)), s = root * 0.35 + yr.s * 0.3 + near * 0.35 - (id === 'invest' ? 0.15 : 0), rank = [...ms].sort((a, b) => b.s - a.s), b = s >= 0.14 ? 2 : s <= -0.13 ? 0 : 1, good = rank.slice(0, 3).filter((x) => x.s > 0).sort((p, q) => p.y * 12 + p.m - q.y * 12 - q.m), bad = rank.slice(-2).filter((x) => x.s < 0);
    const nm = (x) => `tháng ${x.m}/${x.y}`;
    return { name, s, band: b, ms, verdict: ['Khoan đã', 'Đi từng bước', 'Tiến được'][b],
      text: [`Nền lá số về việc này ${root >= 0.3 ? 'có lực' : root <= -0.3 ? 'còn mỏng, phải bù bằng chuẩn bị' : 'ở mức giữa'}, năm nay ${yr.s >= 0.35 ? 'thuận' : yr.s <= -0.35 ? 'nhiều thử thách' : 'bình'}, ba tháng tới ${near >= 0.25 ? 'gió đẩy tới' : near <= -0.25 ? 'gió ngược' : 'yên'}.`, good.length ? `Cửa sáng nhất trong 12 tháng tới: ${good.map(nm).join(', ')}.` : 'Trong 12 tháng tới chưa có tháng nào thật sáng cho việc này, nên lấy thời gian để chuẩn bị.', bad.length ? `Tránh chốt chuyện lớn vào ${bad.map(nm).join(', ')}.` : ''].filter(Boolean).join(' '),
      why: [...yr.parts.map(([k, v, t]) => [k, v, `Năm: ${t}`]), ...(good[0] || ms[0]).parts.map(([k, v, t]) => [k, v, `${cap(nm(good[0] || ms[0]))}: ${t}`])], rule };
  }

  /* Lời kết chung */
  function verdict(c, ts, years, now) {
    const s = [...ts].sort((a, b) => b.s - a.s), top = s[0], low_ = s.at(-1), me = BatTu.ME[c.b.pillars.day.can], el = c.a.el.indexOf(Math.max(...c.a.el)), W = ['Lửa', 'Đất', 'Khí', 'Nước'][el], E = c.b.elements.indexOf(Math.max(...c.b.elements)), same_ = [1, 2, 3, 4][el] === E, need = c.b.fit.map((v, i) => [v, i]).filter(([v]) => v > 0).sort((a, b) => c.b.elements[a[1]] - c.b.elements[b[1]])[0]?.[1], best = [...years].filter((x) => x.y >= now).sort((a, b) => b.s - a.s)[0], cur = years.find((x) => x.y === now), tr = traits(c).filter((x) => x.by.length > 1).slice(0, 2).map((x) => x.name);
    return [`Phương Đông gọi bạn là ${me[0]}, hành ${HANH[c.b.me]}. Phương Tây thấy bạn là Mặt Trời ${Astro.SIGNS[c.a.pos.Sun.sign]}, nguyên tố ${W} trội. ${same_ ? `Hai bên gặp nhau: ${HANH[E]} và ${W} là một thứ, nên nét này của bạn rất rõ, tốt hay dở đều rõ.` : `Đông thấy ${HANH[E]} nhiều nhất, Tây thấy ${W}. Bạn có hai nhịp, bên ngoài và bên trong không giống nhau.`}`,
      tr.length ? `Nét được nhiều hệ cùng chỉ ra là ${tr.join(' và ')}. Đây là vốn thật, nên xây nghề và các mối quan hệ quanh nó.` : '',
      `Chỗ có lực nhất là ${low(top.name)}, chỗ cần rèn nhất là ${low(low_.name)}. ${low_.end}`,
      need != null ? `Hành cần bồi là ${HANH[need]}: ${BatTu.NEED[need][2]}.` : '',
      cur ? `Năm ${cur.name} ${cur.s >= 0.35 ? 'là năm nên tiến, đừng để qua' : cur.s <= -0.35 ? 'là năm nên giữ, sửa nền, hoàn tất việc cũ' : 'là năm đi đều, gieo nhiều hơn gặt'}.${best && best.y !== now ? ` Năm sáng nhất trong mười năm tới là ${best.y}, nên việc lớn chuẩn bị dần từ giờ.` : ''}` : ''].filter(Boolean);
  }
  return { charts, theme, traits, year, month, today: today_, ask, verdict, say, flow, THEMES, ASKS, SIGN, ROLE, HOUSE, LABEL, bandOf };
})();
