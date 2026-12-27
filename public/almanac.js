/* Bộ tính lịch hoàng đạo và tứ trụ (chỉ tính toán, không đụng giao diện; chạy được cả trong Node để kiểm tra).
   - Âm lịch, tiết khí: thuật toán thiên văn của Hồ Ngọc Đức, múi giờ +7.
   - Hoàng đạo/hắc đạo ngày: theo tháng ÂM LỊCH và chi ngày. Giờ hoàng đạo: theo chi ngày.
   - 12 trực, trụ tháng: theo tháng TIẾT KHÍ, ngày giao tiết tính luôn vào tháng mới.
   - Điểm hợp mệnh là quy ước riêng của planner, xem score(). */
'use strict';
const Almanac = (() => {
  const CAN = ['Giáp', 'Ất', 'Bính', 'Đinh', 'Mậu', 'Kỷ', 'Canh', 'Tân', 'Nhâm', 'Quý'];
  const CHI = ['Tý', 'Sửu', 'Dần', 'Mão', 'Thìn', 'Tỵ', 'Ngọ', 'Mùi', 'Thân', 'Dậu', 'Tuất', 'Hợi'];
  const HANH = ['Mộc', 'Hoả', 'Thổ', 'Kim', 'Thuỷ'];
  const TIET = ['Xuân phân', 'Thanh minh', 'Cốc vũ', 'Lập hạ', 'Tiểu mãn', 'Mang chủng', 'Hạ chí', 'Tiểu thử', 'Đại thử', 'Lập thu', 'Xử thử', 'Bạch lộ',
    'Thu phân', 'Hàn lộ', 'Sương giáng', 'Lập đông', 'Tiểu tuyết', 'Đại tuyết', 'Đông chí', 'Tiểu hàn', 'Đại hàn', 'Lập xuân', 'Vũ thuỷ', 'Kinh trập'];
  const CHI_HANH = [4, 2, 0, 0, 2, 1, 1, 2, 3, 3, 2, 4];
  const canHanh = (c) => c >> 1;
  const mod = (a, n) => ((a % n) + n) % n;
  const INT = Math.floor, PI = Math.PI, TZ = 7;

  /* ---------- Thiên văn, âm lịch ---------- */
  function jdn(d, m, y) {
    const a = INT((14 - m) / 12), yy = y + 4800 - a, mm = m + 12 * a - 3;
    return d + INT((153 * mm + 2) / 5) + 365 * yy + INT(yy / 4) - INT(yy / 100) + INT(yy / 400) - 32045;
  }
  function newMoonDay(k) {
    const T = k / 1236.85, T2 = T * T, T3 = T2 * T, dr = PI / 180;
    let J = 2415020.75933 + 29.53058868 * k + 0.0001178 * T2 - 0.000000155 * T3 + 0.00033 * Math.sin((166.56 + 132.87 * T - 0.009173 * T2) * dr);
    const M = 359.2242 + 29.10535608 * k - 0.0000333 * T2 - 0.00000347 * T3;
    const N = 306.0253 + 385.81691806 * k + 0.0107306 * T2 + 0.00001236 * T3;
    const F = 21.2964 + 390.67050646 * k - 0.0016528 * T2 - 0.00000239 * T3;
    const s = (x) => Math.sin(x * dr);
    const C = (0.1734 - 0.000393 * T) * s(M) + 0.0021 * s(2 * M) - 0.4068 * s(N) + 0.0161 * s(2 * N) - 0.0004 * s(3 * N) + 0.0104 * s(2 * F) - 0.0051 * s(M + N)
      - 0.0074 * s(M - N) + 0.0004 * s(2 * F + M) - 0.0004 * s(2 * F - M) - 0.0006 * s(2 * F + N) + 0.001 * s(2 * F - N) + 0.0005 * s(2 * N + M);
    const dt = T < -11 ? 0.001 + 0.000839 * T + 0.0002261 * T2 - 0.00000845 * T3 - 0.000000081 * T * T3 : -0.000278 + 0.000265 * T + 0.000262 * T2;
    return INT(J + C - dt + 0.5 + TZ / 24);
  }
  /* Kinh độ mặt trời (độ) lúc 0h + h giờ (giờ Việt Nam) của ngày Julius jd */
  function sunLong(jd, h = 0) {
    const T = (jd - 2451545.5 + (h - TZ) / 24) / 36525, dr = PI / 180;
    const M = 357.5291 + 35999.0503 * T - 0.0001559 * T * T - 0.00000048 * T * T * T;
    const L0 = 280.46645 + 36000.76983 * T + 0.0003032 * T * T;
    const DL = (1.9146 - 0.004817 * T - 0.000014 * T * T) * Math.sin(M * dr) + (0.019993 - 0.000101 * T) * Math.sin(2 * M * dr) + 0.00029 * Math.sin(3 * M * dr);
    return mod(L0 + DL - 0.00569 - 0.00478 * Math.sin((125.04 - 1934.136 * T) * dr), 360);
  }
  const sector = (jd) => INT(sunLong(jd) / 30);
  function month11(y) {
    const k = INT((jdn(31, 12, y) - 2415021) / 29.530588853);
    const nm = newMoonDay(k);
    return sector(nm) >= 9 ? newMoonDay(k - 1) : nm;
  }
  function lunar(d, m, y) {
    const day = jdn(d, m, y);
    const k = INT((day - 2415021.076998695) / 29.530588853);
    let start = newMoonDay(k + 1);
    if (start > day) start = newMoonDay(k);
    let a11 = month11(y), b11 = a11, ly = y;
    if (a11 >= start) a11 = month11(y - 1); else { ly = y + 1; b11 = month11(y + 1); }
    const diff = INT((start - a11) / 29);
    let lm = diff + 11, leap = false;
    if (b11 - a11 > 365) {
      const kk = INT((a11 - 2415021.076998695) / 29.530588853 + 0.5);
      let i = 1, last, arc = sector(newMoonDay(kk + 1));
      do { last = arc; i++; arc = sector(newMoonDay(kk + i)); } while (arc !== last && i < 14);
      const leapDiff = i - 1;
      if (diff >= leapDiff) { lm = diff + 10; leap = diff === leapDiff; }
    }
    if (lm > 12) lm -= 12;
    if (lm >= 11 && diff < 4) ly--;
    return { d: day - start + 1, m: lm, y: ly, leap };
  }

  /* ---------- Can chi ---------- */
  const name = (p) => `${CAN[p.can]} ${CHI[p.chi]}`;
  const dayPillar = (jd) => ({ can: mod(jd + 9, 10), chi: mod(jd + 1, 12) });
  /* Trụ năm và tháng tại kinh độ mặt trời L: năm đổi ở Lập xuân (315°), tháng đổi ở các tiết */
  function yearMonthPillar(L, m, y) {
    const idx = INT(mod(L - 315, 360) / 30);                 // 0 = tháng Dần
    const yy = m <= 2 && idx >= 10 ? y - 1 : y;              // tháng 1, 2 mà còn ở tháng Tý/Sửu: chưa qua Lập xuân
    const year = { can: mod(yy - 4, 10), chi: mod(yy - 4, 12) };
    return { year, month: { can: mod(year.can * 2 + 2 + idx, 10), chi: mod(idx + 2, 12) } };
  }

  /* ---------- Hoàng đạo, trực ---------- */
  const GODS = [['Thanh Long', 1], ['Minh Đường', 1], ['Thiên Hình', 0], ['Chu Tước', 0], ['Kim Quỹ', 1], ['Kim Đường', 1], ['Bạch Hổ', 0], ['Ngọc Đường', 1], ['Thiên Lao', 0], ['Huyền Vũ', 0], ['Tư Mệnh', 1], ['Câu Trận', 0]];
  const dayGod = (lm, chi) => GODS[mod(chi - 2 * mod(lm - 1, 6), 12)];
  const hourGod = (dayChi, chi) => GODS[mod(chi - (2 * mod(dayChi, 6) + 8), 12)];

  const ACT = {
    open: 'Khai trương, ra mắt, đăng thứ mới', start: 'Khởi sự việc lớn', sign: 'Ký kết, chốt thoả thuận', money: 'Cầu tài, bàn chuyện tiền', travel: 'Xuất hành, đi xa',
    move: 'Chuyển chỗ ở', wed: 'Cưới hỏi', build: 'Động thổ, xây sửa', clean: 'Dọn dẹp, bỏ thứ cũ, dứt việc dở', routine: 'Việc thường ngày', social: 'Gặp gỡ, làm việc nhóm',
    harvest: 'Thu tiền, chốt sổ, hoàn tất việc đang làm', worship: 'Cúng lễ, cầu phúc', keep: 'Cất giữ, để dành, củng cố', rest: 'Nghỉ ngơi, làm chậm lại',
    study: 'Học bài, đọc sách, ôn thi', create: 'Viết, quay, làm nội dung sáng tạo', duty: 'Nộp bài, gặp cấp trên, việc cần kỷ luật', train: 'Tập thể dục, việc cần sức',
    dispute: 'Tranh cãi, kiện tụng', lend: 'Cho vay, hùn vốn', spend: 'Mua sắm theo hứng', rush: 'Quyết định vội', over: 'Ôm quá nhiều việc',
  };
  /* [tên, điểm, nên, tránh, ghi chú] */
  const TRUC = [
    ['Kiến', 0.5, ['travel', 'wed'], ['build'], 'ngày khởi đầu'],
    ['Trừ', 1, ['clean', 'routine'], ['wed', 'open'], 'ngày bỏ cái cũ'],
    ['Mãn', 1, ['money', 'worship', 'open'], [], 'ngày đầy đủ'],
    ['Bình', 0.5, ['routine', 'social'], [], 'ngày bằng phẳng'],
    ['Định', 1, ['sign', 'money', 'social'], ['dispute'], 'ngày ổn định'],
    ['Chấp', 0, ['build', 'keep'], ['travel', 'move', 'open'], 'ngày giữ chắc'],
    ['Phá', -1, ['clean'], ['open', 'sign', 'wed'], 'ngày phá bỏ'],
    ['Nguy', -1, ['rest', 'routine'], ['start', 'travel'], 'ngày cần cẩn thận'],
    ['Thành', 1, ['open', 'travel', 'wed'], ['dispute'], 'ngày thành tựu'],
    ['Thu', 0, ['harvest'], ['start', 'travel', 'build'], 'ngày thu về'],
    ['Khai', 1, ['open', 'start'], ['build'], 'ngày mở ra'],
    ['Bế', -1, ['keep', 'rest'], ['open', 'start', 'travel'], 'ngày đóng lại'],
  ];
  /* Thập thần của can ngày so với nhật chủ: chủ đề của ngày với riêng người xem */
  const THAN = {
    'Tỷ Kiên': ['bạn bè, đồng đội', ['social', 'train'], ['lend']], 'Kiếp Tài': ['cạnh tranh, dễ hao tiền', ['social', 'train'], ['lend', 'spend']],
    'Thực Thần': ['sáng tạo thong thả', ['create', 'rest'], ['over']], 'Thương Quan': ['ý tưởng mạnh, lời nói sắc', ['create'], ['dispute']],
    'Thiên Tài': ['cơ hội tiền bạc bất ngờ', ['money', 'social'], ['spend', 'rush']], 'Chính Tài': ['tiền bạc đều đặn', ['harvest', 'money'], ['spend']],
    'Thất Sát': ['áp lực, thử thách', ['train', 'duty'], ['dispute', 'over']], 'Chính Quan': ['trách nhiệm, kỷ luật', ['duty', 'sign'], ['rush']],
    'Thiên Ấn': ['suy ngẫm, học sâu', ['study', 'rest'], ['rush']], 'Chính Ấn': ['học tập, được nâng đỡ', ['study', 'duty'], []],
  };
  const GOD_PAIR = [['Tỷ Kiên', 'Kiếp Tài'], ['Thực Thần', 'Thương Quan'], ['Thiên Tài', 'Chính Tài'], ['Thất Sát', 'Chính Quan'], ['Thiên Ấn', 'Chính Ấn']];
  const tenGod = (me, can) => GOD_PAIR[mod(canHanh(can) - canHanh(me), 5)][(me ^ can) & 1];

  /* ---------- Quan hệ địa chi ---------- */
  const HAI = [7, 6, 5, 4, 3, 2, 1, 0, 11, 10, 9, 8];
  const HINH = { 0: [3], 3: [0], 2: [5, 8], 5: [2, 8], 8: [2, 5], 1: [10, 7], 10: [1, 7], 7: [1, 10], 4: [4], 6: [6], 9: [9], 11: [11] };
  function relation(a, b) {
    if (mod(a - b, 12) === 6) return 'xung';
    if (mod(a + b, 12) === 1) return 'lục hợp';
    if (a !== b && mod(a - b, 4) === 0) return 'tam hợp';
    if (HAI[a] === b) return 'hại';
    if (HINH[a].includes(b)) return 'hình';
    return null;
  }

  /* ---------- Tứ trụ ---------- */
  const TANG = [[[9, 1]], [[5, 0.6], [9, 0.3], [7, 0.1]], [[0, 0.6], [2, 0.3], [4, 0.1]], [[1, 1]], [[4, 0.6], [1, 0.3], [9, 0.1]], [[2, 0.6], [6, 0.3], [4, 0.1]],
    [[3, 0.7], [5, 0.3]], [[5, 0.6], [3, 0.3], [1, 0.1]], [[6, 0.6], [8, 0.3], [4, 0.1]], [[7, 1]], [[4, 0.6], [7, 0.3], [3, 0.1]], [[8, 0.7], [0, 0.3]]];
  /* profile = {birth:'YYYY-MM-DD', hour: 0..23 | null} */
  function chart(profile) {
    if (!/^\d{4}-\d\d-\d\d$/.test(profile?.birth || '')) return null;
    const [y, m, d] = profile.birth.split('-').map(Number);
    const hr = profile.hour == null || profile.hour === '' ? null : Number(profile.hour);
    const jd = jdn(d, m, y);
    const { year, month } = yearMonthPillar(sunLong(jd, hr == null ? 12 : hr + 0.5), m, y);
    const day = dayPillar(jd + (hr === 23 ? 1 : 0));         // từ 23h là giờ Tý của ngày sau
    const hourChi = hr == null ? null : INT(mod(hr + 1, 24) / 2);
    const hour = hr == null ? null : { can: mod(day.can * 2 + hourChi, 10), chi: hourChi };
    const pillars = { year, month, day, hour };

    const w = [0, 0, 0, 0, 0];
    for (const [k, p] of Object.entries(pillars)) {
      if (!p) continue;
      w[canHanh(p.can)] += 1;
      for (const [c, x] of TANG[p.chi]) w[canHanh(c)] += x * (k === 'month' ? 3 : 1);   // tháng sinh nặng nhất
    }
    const me = canHanh(day.can), all = w.reduce((a, b) => a + b, 0);
    // Phần nâng đỡ: cùng hành và hành sinh ra mình, không tính chính nhật chủ
    const support = (w[me] - 1 + w[mod(me - 1, 5)]) / (all - 1);
    const level = support < 0.42 ? 'nhược' : support > 0.56 ? 'vượng' : 'trung hoà';
    const fit = [0, 0, 0, 0, 0];                              // 1 = hợp, -1 = kỵ, 0 = trung tính
    if (level === 'nhược') { fit[me] = fit[mod(me - 1, 5)] = 1; fit[mod(me + 2, 5)] = fit[mod(me + 3, 5)] = -1; }
    if (level === 'vượng') { fit[me] = fit[mod(me - 1, 5)] = -1; fit[mod(me + 1, 5)] = fit[mod(me + 2, 5)] = fit[mod(me + 3, 5)] = 1; }
    // Điều hậu: sinh mùa đông cần ấm (Hoả), mùa hè cần mát (Thuỷ)
    const season = [11, 0, 1].includes(month.chi) ? 1 : [5, 6, 7].includes(month.chi) ? 4 : null;
    if (season != null) { fit[season] = 1; if (level === 'trung hoà') fit[season === 1 ? 4 : 1] = -1; }
    return { pillars, elements: w.map((x) => Math.round((x / all) * 100)), me, support: Math.round(support * 100), level, fit, season };
  }

  /* ---------- Đại vận (bát tự) ----------
     Nam tuổi dương, nữ tuổi âm đi thuận; ngược lại đi nghịch. Khởi vận: số ngày tới tiết gần nhất theo chiều đi, 3 ngày = 1 năm. */
  function luck(profile) {
    const c = chart(profile);
    if (!c || !['nam', 'nữ'].includes(profile.gender)) return null;
    const [y, m, d] = profile.birth.split('-').map(Number), jd = jdn(d, m, y), h0 = profile.hour == null ? 12 : Number(profile.hour) + 0.5;
    const dir = (c.pillars.year.can % 2 === 0) === (profile.gender === 'nam') ? 1 : -1;
    const seg = (h) => INT(mod(sunLong(jd, h) - 315, 360) / 30);
    let a = h0, b = h0;
    while (seg(b) === seg(h0)) b += dir * 24;
    for (let i = 0; i < 40; i++) { const mid = (a + b) / 2; if (seg(mid) === seg(h0)) a = mid; else b = mid; }
    const years = Math.abs(b - h0) / 24 / 3;
    const first = new Date(y, m - 1, d); first.setDate(first.getDate() + Math.round(years * 365.2425));
    return Array.from({ length: 8 }, (_, i) => {
      const n = dir * (i + 1), can = mod(c.pillars.month.can + n, 10), chi = mod(c.pillars.month.chi + n, 12);
      return { can, chi, from: new Date(first.getFullYear() + i * 10, first.getMonth(), first.getDate()), to: new Date(first.getFullYear() + i * 10 + 10, first.getMonth(), first.getDate()),
        god: tenGod(c.pillars.day.can, can), theme: THAN[tenGod(c.pillars.day.can, can)][0], fit: c.fit[canHanh(can)] + c.fit[CHI_HANH[chi]], hanh: [HANH[canHanh(can)], HANH[CHI_HANH[chi]]] };
    });
  }

  /* ---------- Tử vi: cung nhật hạn ----------
     tuvi.month1 = cung tháng giêng của một năm đã biết (lấy từ lá số). Mỗi năm tiến một cung; từ cung tháng, mùng 1 rồi đếm thuận theo ngày âm. */
  const dayPalace = (tuvi, al) => mod(tuvi.month1.chi + (al.y - tuvi.month1.year) + al.m - 1 + al.d - 1, 12);

  /* ---------- Một ngày ---------- */
  const LEVELS = [['Rất tốt', 2], ['Tốt', 1], ['Thường', 0], ['Cẩn trọng', -1], ['Xấu', -2]];
  const levelOf = (s) => LEVELS[s >= 3 ? 0 : s >= 1 ? 1 : s > -1.5 ? 2 : s > -3.5 ? 3 : 4];

  function day(y, m, d, c = null) {
    const jd = jdn(d, m, y), al = lunar(d, m, y), p = dayPillar(jd), L = sunLong(jd + 1);
    const { month, year } = yearMonthPillar(L, m, y);
    const [god, good] = dayGod(al.m, p.chi);
    const truc = TRUC[mod(p.chi - month.chi, 12)];
    const reasons = [];                                       // [điểm, chữ]
    const add = (pts, text) => reasons.push([pts, text]);
    const yes = [], no = [];
    add(good ? 1 : -1, `${good ? 'Hoàng đạo' : 'Hắc đạo'} ${god}`);
    add(truc[1], `Trực ${truc[0]}, ${truc[4]}`);
    const tamNuong = [3, 7, 13, 18, 22, 27].includes(al.d), nguyetKy = [5, 14, 23].includes(al.d);
    if (tamNuong) { add(-1, `Ngày ${al.d} âm lịch là Tam Nương`); no.push('open', 'wed'); }
    if (nguyetKy) { add(-1, `Ngày ${al.d} âm lịch là Nguyệt Kỵ`); no.push('travel', 'start'); }

    let theme = null, clash = false;
    if (c) {
      const me = c.pillars.day, eC = canHanh(p.can), eZ = CHI_HANH[p.chi];
      const t = tenGod(me.can, p.can);
      theme = { god: t, text: THAN[t][0] };
      if (c.fit[eC]) add(c.fit[eC], `Can ${CAN[p.can]} hành ${HANH[eC]}, hành ${c.fit[eC] > 0 ? 'hợp' : 'kỵ'} với lá số`);
      if (c.fit[eZ]) add(c.fit[eZ], `Chi ${CHI[p.chi]} hành ${HANH[eZ]}, hành ${c.fit[eZ] > 0 ? 'hợp' : 'kỵ'} với lá số`);
      const r = relation(p.chi, me.chi), ry = relation(p.chi, c.pillars.year.chi);
      const word = { xung: 'xung', 'lục hợp': 'lục hợp', 'tam hợp': 'tam hợp', hại: 'hại', hình: 'hình' };
      if (r) add({ xung: -2, 'lục hợp': 1, 'tam hợp': 1, hại: -1, hình: -1 }[r], `${CHI[p.chi]} ${word[r]} với chi ngày sinh ${CHI[me.chi]}`);
      if (ry) add({ xung: -1, 'lục hợp': 0.5, 'tam hợp': 0.5, hại: -0.5, hình: -0.5 }[ry], `${CHI[p.chi]} ${word[ry]} với tuổi ${CHI[c.pillars.year.chi]}`);
      clash = r === 'xung' || ry === 'xung';
      if (clash) no.push('travel', 'sign', 'dispute');
      if (r === 'hại' || r === 'hình') no.push('dispute', 'lend');
      yes.push(...THAN[t][1]);
      if (r === 'lục hợp' || r === 'tam hợp') yes.push('social', 'sign');
      no.push(...THAN[t][2]);
    }
    const score = reasons.reduce((a, [x]) => a + x, 0);
    const [label, level] = levelOf(score);
    if (level <= -1) no.unshift('start');
    // Trực và chủ đề riêng xen kẽ nhau; việc cần tránh thắng việc nên làm
    const avoid = [...new Set([...no.slice(0, 1), ...truc[3], ...no])].slice(0, 5);
    const all = new Set([...no, ...truc[3]]);
    const mix = truc[2].flatMap((a, i) => [a, yes[i]]).concat(yes).filter(Boolean);
    let todo = [...new Set(mix)].filter((a) => !all.has(a));
    if (level <= -1) todo = todo.filter((a) => !['open', 'start', 'wed', 'build', 'money', 'sign'].includes(a));
    if (level <= -1 && !todo.includes('rest')) todo.push('rest');
    if (!todo.length) todo.push('routine');

    const hours = CHI.map((_, chi) => {
      const [g, ok] = hourGod(p.chi, chi), r = c && relation(chi, c.pillars.day.chi);
      return { chi: CHI[chi], from: mod(chi * 2 - 1, 24), to: chi * 2 + 1, god: g, good: !!ok, own: !ok || !c ? 0 : r === 'xung' ? -1 : c.fit[CHI_HANH[chi]] > 0 || r === 'lục hợp' || r === 'tam hợp' ? 1 : 0 };
    });
    return { lunar: al, day: name(p), month: name(month), year: name(year), lunarYear: `${CAN[mod(al.y - 4, 10)]} ${CHI[mod(al.y - 4, 12)]}`, term: TIET[INT(L / 15)], god, good: !!good, truc: truc[0],
      tamNuong, nguyetKy, theme, clash, score, label, level, reasons: reasons.filter(([x]) => x), yes: [...truc[2], ...yes], no: [...new Set([...no, ...truc[3]])], todo: todo.slice(0, 4).map((a) => ACT[a]), avoid: avoid.map((a) => ACT[a]), hours };
  }
  return { CAN, CHI, HANH, CHI_HANH, TANG, THAN, name, lunar, chart, day, tenGod, luck, dayPalace, relation };
})();
if (typeof module !== 'undefined') module.exports = Almanac;
