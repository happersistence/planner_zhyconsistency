/* Số liệu tiền bạc dùng chung.
   expense/Y-M = {income, saved, days: {ngày: {nhóm: số}} (bảng nhập tay), tx: [khoản chi, thu, chuyển]}
   money = {wallets, budgets, bills, debts, pots, words}
   Nhóm và mục sửa được: settings.custom.mgroups, mcats, mincome */
'use strict';
const Money = (() => {
  /* 7 nhóm lớn giữ như bảng cũ; mỗi nhóm có các mục quen thuộc của người Việt: [mã, tên, hình, từ khoá để đoán] */
  const GROUPS_ = [
    ['food', 'Ăn uống', '🍜', [
      ['an', 'Ăn ngoài', '🍜', 'cơm|phở|bún|mì|cháo|xôi|bánh mì|ăn|trưa|sáng|tối|lẩu|nướng|nhậu|bia|buffet|quán|ốc|gà rán|kfc|pizza'],
      ['cho', 'Đi chợ, siêu thị', '🛒', 'đi chợ|chợ|siêu thị|winmart|bách hoá|bách hóa|coopmart|co.opmart|big c|aeon|lotte mart|gs25|circle k|familymart|ministop|rau|thịt|cá|trứng|gạo|trái cây|sữa'],
      ['cafe', 'Cà phê, trà sữa', '🧋', 'cà phê|cafe|cf|cà fê|coffee|trà sữa|trà đá|trà|highlands|phúc long|katinat|starbucks|nước mía|sinh tố'],
      ['ship', 'Đặt đồ ăn', '🛵', 'shopeefood|grabfood|befood|đặt đồ ăn|đồ ăn ship|ship đồ ăn']]],
    ['rental', 'Nhà ở', '🏠', [
      ['nha', 'Tiền nhà', '🏠', 'tiền nhà|thuê nhà|tiền trọ|phòng trọ|trọ|chung cư|phí quản lý'],
      ['dien', 'Điện, nước, gas', '💡', 'điện|evn|tiền nước|nước máy|gas|rác'],
      ['mang', 'Internet, điện thoại', '📶', 'internet|wifi|4g|5g|nạp điện thoại|nạp thẻ|cước|viettel|vina|mobi|fpt']]],
    ['commute', 'Đi lại', '🛵', [
      ['xang', 'Xăng, gửi xe', '⛽', 'xăng|gửi xe|giữ xe|đổ xăng|cầu đường|rửa xe'],
      ['xe', 'Grab, xe buýt', '🚕', 'grab|be|xanh sm|taxi|xe ôm|xe buýt|bus|metro|gojek|vé xe|xe khách'],
      ['sua', 'Sửa xe', '🔧', 'sửa xe|thay nhớt|vá xe|bảo dưỡng|lốp|đăng kiểm']]],
    ['family', 'Gia đình, hiếu hỉ', '👨‍👩‍👧', [
      ['bieu', 'Biếu bố mẹ', '💝', 'biếu|gửi mẹ|gửi bố|gửi ba|bố mẹ|ba mẹ|gửi về nhà|gửi nhà'],
      ['hieuhi', 'Hiếu hỉ', '🧧', 'đám cưới|mừng cưới|đi cưới|đám|phúng|viếng|thôi nôi|đầy tháng|tân gia|mừng'],
      ['le', 'Lễ Tết, quà', '🎁', 'lì xì|quà|tết|sinh nhật|giỗ|cúng|trung thu|8/3|20/10'],
      ['con', 'Con cái', '🧸', 'bỉm|sữa bột|học phí con|đồ chơi|con ']]],
    ['essentials', 'Thiết yếu', '🧴', [
      ['nhu', 'Đồ dùng', '🧴', 'xà phòng|dầu gội|giấy|kem đánh răng|nước giặt|đồ dùng|gia dụng'],
      ['khoe', 'Sức khoẻ', '💊', 'thuốc|khám|bệnh viện|nha sĩ|răng|gym|phòng tập|bác sĩ|vitamin'],
      ['hoc', 'Học tập', '📚', 'học phí|sách|khoá học|khóa học|ielts|toeic|lớp|vở|bút'],
      ['bh', 'Bảo hiểm', '🛡️', 'bảo hiểm|bhyt|bhxh']]],
    ['self', 'Cho bản thân', '🛍️', [
      ['mua', 'Mua sắm', '🛍️', 'shopee|lazada|tiktok|tiki|quần|áo|giày|váy|túi|mua sắm|sale'],
      ['dep', 'Làm đẹp', '💅', 'cắt tóc|tóc|nail|skincare|mỹ phẩm|son|spa'],
      ['giai', 'Giải trí', '🎬', 'phim|netflix|spotify|youtube|game|karaoke|concert|vé|chatgpt|claude'],
      ['dulich', 'Du lịch', '✈️', 'du lịch|khách sạn|homestay|vé máy bay|vietjet|resort']]],
    ['unexpected', 'Phát sinh', '⚡', [
      ['phat', 'Phát sinh', '⚡', 'phát sinh|sửa|hỏng|mất'],
      ['phi', 'Phí, lãi, phạt', '🧾', 'phí|lãi vay|phạt|thuế|trả góp']]],
  ];
  const INCOME = [['luong', 'Lương', '💼', 'lương|salary'], ['thuong', 'Thưởng', '🎉', 'thưởng|bonus|tháng 13'], ['them', 'Làm thêm', '💻', 'làm thêm|freelance|job|dạy thêm|cộng tác'],
    ['cho_', 'Được cho, lì xì', '🧧', 'được cho|mẹ cho|ba cho|bố cho|nhận lì xì'], ['ban', 'Bán đồ', '📦', 'bán'], ['lai', 'Lãi, đầu tư', '📈', 'lãi tiết kiệm|cổ tức|đầu tư'], ['hoan', 'Hoàn tiền', '↩️', 'hoàn tiền|refund|cashback'], ['khac', 'Thu khác', '💰', '']];
  /* Mỗi nhóm thuộc một phần khi chia tiền: thiết yếu, mong muốn, gia đình */
  const KIND = { food: 'need', rental: 'need', commute: 'need', essentials: 'need', family: 'give', self: 'want', unexpected: 'want' };
  const KINDS = [['need', 'Thiết yếu'], ['want', 'Mong muốn'], ['give', 'Gia đình, cho đi']];
  Custom.def('mgroups', { title: 'Nhóm chi', area: 'Tiền', at: ['expense', 'budget'], keep: true, hint: 'Nhóm lớn dùng ở ngân sách, báo cáo và bảng tháng. Khoản cũ của nhóm đã bỏ vẫn được tính.', cols: [['icon', 'Hình', 'icon'], ['name', 'Tên nhóm', 'text'], ['kind', 'Khi chia tiền thì tính vào', 'select', () => KINDS]], blank: () => ({ icon: '🏷️', kind: 'want' }),
    make: () => GROUPS_.map(([id, name, icon]) => ({ id, name, icon, kind: KIND[id] })) });
  Custom.def('mcats', { title: 'Mục chi', area: 'Tiền', at: ['expense', 'budget'], keep: true, hint: 'Từ khoá giúp planner tự nhận ra mục khi bạn gõ nhanh. Cách nhau bằng dấu phẩy.', cols: [['icon', 'Hình', 'icon'], ['name', 'Tên mục', 'text'], ['group', 'Thuộc nhóm', 'select', () => Custom.list('mgroups').map((g) => [g.id, g.name])], ['words', 'Từ khoá', 'long', 'mèo, cát vệ sinh, hạt cho mèo']], blank: () => ({ icon: '🏷️', group: Custom.list('mgroups')[0]?.id || 'unexpected' }),
    make: () => GROUPS_.flatMap(([g, , , list]) => list.map(([id, name, icon, words]) => ({ id, name, icon, group: g, words: words.replaceAll('|', ', ') }))) });
  Custom.def('mincome', { title: 'Nguồn thu', area: 'Tiền', at: ['expense'], keep: true, cols: [['icon', 'Hình', 'icon'], ['name', 'Tên', 'text'], ['words', 'Từ khoá', 'long', 'thưởng nóng, hoa hồng']], blank: () => ({ icon: '💰' }),
    make: () => INCOME.map(([id, name, icon, words]) => ({ id, name, icon, words: words.replaceAll('|', ', ') })) });
  const wordsOf = (s) => (s || '').toLowerCase().normalize('NFC').split(/[,\n|]/).map((w) => w.replace(/^\s+/, '')).filter((w) => w.trim());
  /* Bảng tra mục: dựng lại khi danh sách đổi. drawCount tăng mỗi lần vẽ trang, vì gộp hai máy sửa ngay trên mảng cũ */
  let cats_ = null, seen = [];
  function cats() {
    const c = peek('settings')?.custom || {}, now = [c.mgroups, c.mcats, c.mincome, drawCount];
    if (cats_ && now.every((v, i) => v === seen[i])) return cats_;
    seen = now; cats_ = {};
    for (const g of Custom.all('mgroups')) cats_[g.id] = { ...g, group: g.id };
    for (const x of Custom.all('mcats')) cats_[x.id] = { ...x, words: wordsOf(x.words) };
    for (const x of Custom.all('mincome')) cats_[x.id] = { ...x, group: 'in', words: wordsOf(x.words) };
    return cats_;
  }
  const cat = (id) => cats()[id] || { id, name: 'Khác', icon: '•', group: 'unexpected' };
  /* Các nhóm đang dùng: [mã, tên, hình, [[mã mục, tên, hình]]] */
  const groups = () => Custom.list('mgroups').map((g) => [g.id, g.name, g.icon, Custom.list('mcats').filter((x) => x.group === g.id).map((x) => [x.id, x.name, x.icon])]);
  /* Cột của bảng tháng: thứ tự cũ nếu chưa sửa nhóm, thêm nhóm đã bỏ mà tháng đó còn số */
  function columnsOf(y, m) {
    const g = byGroup(y, m), old = ['rental', 'family', 'food', 'commute', 'essentials', 'unexpected', 'self'], xs = Custom.list('mgroups'), rest = Object.keys(g).filter((id) => g[id] && !xs.some((x) => x.id === id));
    if (!Custom.edited('mgroups')) xs.sort((a, b) => old.indexOf(a.id) - old.indexOf(b.id));
    return [...xs.map((x) => [x.id, x.name]), ...rest.map((id) => [id, cat(id).name])];
  }

  const WALLETS = [{ id: 'cash', name: 'Tiền mặt', icon: '💵', start: 0 }, { id: 'bank', name: 'Ngân hàng', icon: '🏦', start: 0 }, { id: 'momo', name: 'MoMo, ví điện tử', icon: '📱', start: 0 }];
  const WALLET_WORDS = [['momo', /(^|\s)(momo|zalopay|zalo pay|vnpay|ví điện tử|shopeepay)(?=\s|$)/], ['cash', /(^|\s)(tiền mặt|tm|cash)(?=\s|$)/], ['bank', /(^|\s)(ck|chuyển khoản|bank|ngân hàng|vcb|vietcombank|tcb|techcombank|mb|mbbank|bidv|acb|tpbank|vpbank|quét mã|qr)(?=\s|$)/]];
  const doc = () => get('money');
  const wallets = () => peek('money')?.wallets || WALLETS;
  /* Sửa ví, ngân sách...: lấy danh sách thật để ghi */
  const list = (key) => { const d = doc(); d[key] ??= key === 'wallets' ? structuredClone(WALLETS) : []; return d[key]; };
  const monthKey = (y, m) => `expense/${y}-${m}`;
  const month = (y, m) => { const e = get(monthKey(y, m), () => ({ income: null, saved: null, days: {} })); e.days ??= {}; e.tx ??= []; return e; };

  const txs = (y, m) => peek(monthKey(y, m))?.tx || [];
  /* Mọi khoản chi của tháng, gồm cả số trong bảng nhập tay */
  const outs = (y, m) => [...txs(y, m).filter((t) => t.t === 'out'), ...Object.entries(peek(monthKey(y, m))?.days || {}).flatMap(([d, row]) => Object.entries(row).map(([c, amt]) => ({ id: `${d}:${c}`, table: true, t: 'out', d: Number(d), cat: c, amt })))];
  const byGroup = (y, m, upto = 31) => { const r = {}; outs(y, m).forEach((t) => { if (t.d <= upto) { const g = cat(t.cat).group; r[g] = (r[g] || 0) + t.amt; } }); return r; };

  function add(y, m, t) { month(y, m).tx.push({ id: uid(), ...t }); save(monthKey(y, m)); }

  /* Số dư ví = số dư ban đầu + mọi khoản có ghi ví đó, tính từ ngày đặt số dư */
  function balance(w) {
    let b = w.start || 0;
    const from = w.since || '0000-00-00';
    for (const [k, e] of Object.entries(db)) {
      const x = /^expense\/(\d+)-(\d+)$/.exec(k);
      if (!x) continue;
      for (const t of e?.tx || []) {
        if (iso(+x[1], +x[2], t.d) < from) continue;
        if (t.wallet === w.id) b += t.t === 'in' ? t.amt : -t.amt;
        if (t.t === 'move' && t.to === w.id) b += t.amt;
      }
    }
    for (const v of peek('money')?.debts || []) {
      const s = v.dir === 'lent' ? -1 : 1;
      if (v.wallet === w.id && (v.date || '') >= from) b += s * v.amt;
      for (const p of v.pays || []) if (p.wallet === w.id && p.date >= from) b -= s * p.amt;
    }
    return b;
  }

  /* Hoá đơn: bản của một tháng */
  function billsOf(y, m) {
    return (peek('money')?.bills || []).filter((b) => {
      const at = y * 12 + m, from = b.from ? Number(b.from.split('-')[0]) * 12 + Number(b.from.split('-')[1]) : at, to = b.until ? Number(b.until.split('-')[0]) * 12 + Number(b.until.split('-')[1]) : Infinity;
      return at >= from && at <= to && (at - from) % (b.every || 1) === 0;
    }).map((b) => { const paid = txs(y, m).find((t) => t.bill === b.id), day = Math.min(b.day, daysIn(y, m)), t = today();
      const gap = Math.round((new Date(y, m - 1, day) - new Date(t.y, t.m - 1, t.d)) / 864e5);
      return { ...b, day, paid, gap }; }).sort((a, b) => !!a.paid - !!b.paid || a.day - b.day);
  }

  /* Mỗi ngày được tiêu bao nhiêu. Mặc định chia đều cả tháng: (hạn mức - khoản cố định) / số ngày của tháng; chi nhanh quá thì giảm theo phần còn lại.
     settings.dayMode = 'rest' thì dồn hết phần còn lại vào các ngày sau (cuối tháng số sẽ rất to) */
  function pace(y, m) {
    const t = today(), n = daysIn(y, m), now = t.y === y && t.m === m, past = y * 12 + m < t.y * 12 + t.m;
    const day = now ? t.d : past ? n : 0, limit = expenseLimit(y, m), spent = spentOf(y, m);
    const due = sum(billsOf(y, m).filter((b) => !b.paid).map((b) => b.amt));
    const days = n - day + (now ? 1 : 0), left = limit == null ? null : limit - spent - due;
    const todaySpent = now ? sum(outs(y, m).filter((x) => x.d === t.d && !x.bill && x.cat !== 'nha' && x.cat !== 'rental').map((x) => x.amt)) : 0;
    const fixed = sum(txs(y, m).filter((x) => x.t === 'out' && (x.bill || x.cat === 'nha')).map((x) => x.amt)) + sum(Object.values(peek(monthKey(y, m))?.days || {}).map((r) => r.rental));
    // Dự báo: khoản cố định giữ nguyên, phần còn lại chạy theo nhịp tới nay
    const forecast = now && day >= 5 ? fixed + due + ((spent - fixed) / day) * n : null;
    const mode = peek('settings')?.dayMode || 'even', restOf = (v) => (v - spent - due + todaySpent) / days, evenOf = (v) => (v - fixed - due) / n;
    const daily = (v, k = mode) => Math.max(0, Math.floor((k === 'rest' ? restOf(v) : Math.min(restOf(v), evenOf(v))) / 1000) * 1000);
    const monthly = (v, k = mode) => Math.ceil(k === 'rest' ? v * days - todaySpent + spent + due : Math.max(v * days - todaySpent + spent + due, v * n + fixed + due));
    const perDay = now && left != null ? daily(limit) : null, spare = perDay == null ? 0 : Math.max(0, left + todaySpent - perDay * days);
    return { now, past, day, n, limit, spent, due, fixed, left, days, perDay, spare, mode, daily, monthly, todaySpent, forecast };
  }

  /* ---------- Đọc câu gõ nhanh: "cà phê 45k momo hôm qua" ---------- */
  const strip = (s) => s.toLowerCase().normalize('NFC');
  const VAGUE = new Set(['sang', 'quan', 'giay', 'phat', 'mung', 'trung', 'mobi', 'nuong', 'vieng']);   // bỏ dấu là trùng tên người hoặc từ khác
  const flat = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');
  /* Câu có dấu thì so có dấu. Câu không dấu (sao kê ngân hàng) thì so lại lần nữa với từ khoá bỏ dấu, chỉ nhận từ dài hơn 3 chữ */
  const guess = (text, income) => guessIn(text, income, false) || (strip(text) === flat(strip(text)) ? guessIn(text, income, true) : null);
  function guessIn(text, income, bare) {
    const s = ` ${strip(text)} `, words = peek('money')?.words || {};
    const own = words[strip(text).trim()];
    const all = cats();
    if (own && all[own] && !all[own].hide && (all[own].group === 'in') === !!income) return own;
    let best = null, len = 0;
    for (const c of Object.values(all)) {
      if (!c.words || c.hide || all[c.group]?.hide || (c.group === 'in') !== !!income) continue;
      for (const w0 of c.words) { const w = bare ? flat(w0) : w0; if (w && w.length > len && (!bare || (w.trim().length > 3 && !VAGUE.has(w.trim()))) && new RegExp(`(^|[^\\p{L}])${w.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?=$|[^\\p{L}])`, 'u').test(s)) { best = c.id; len = w.length; } }
    }
    return best;
  }
  function parse(text) {
    let s = strip(text).trim();
    if (!s) return null;
    const t = today(), date = new Date(t.y, t.m - 1, t.d);
    let wallet = null, income = false, m;
    const cut = (re) => { m = re.exec(s); if (m) s = `${s.slice(0, m.index)} ${s.slice(m.index + m[0].length)}`.replace(/\s+/g, ' ').trim(); return m; };
    if (cut(/(^|\s)hôm kia(?=\s|$)/)) date.setDate(date.getDate() - 2);
    else if (cut(/(^|\s)(hôm qua|tối qua|hqua)(?=\s|$)/)) date.setDate(date.getDate() - 1);
    else if (cut(/(^|\s)hôm nay(?=\s|$)/)) { /* mặc định */ }
    else if (cut(/(^|\s)(?:ngày\s+)?(\d{1,2})\/(\d{1,2})(?=\s|$)/)) {
      const [d, mm] = [Number(m[2]), Number(m[3])];
      if (mm >= 1 && mm <= 12 && d >= 1 && d <= daysIn(t.y, mm)) date.setFullYear(mm > t.m ? t.y - 1 : t.y, mm - 1, d);
    }
    for (const [id, re] of WALLET_WORDS) if (cut(re)) { wallet = id; break; }
    if (cut(/^\+\s*/)) income = true;
    // Cách nói quen miệng: "2 trăm", "5 chục", "2 triệu rưỡi"
    s = s.replace(/(\d+)\s*trăm(\s*rưỡi)?(\s*(k|nghìn|ngàn))?(?=\s|$)/g, (_, n, half) => `${n * 100 + (half ? 50 : 0)}k`)
      .replace(/(\d+)\s*chục(\s*(k|nghìn|ngàn))?(?=\s|$)/g, (_, n) => `${n * 10}k`)
      .replace(/(\d+)\s*(tr|triệu|củ)\s*rưỡi(?=\s|$)/g, (_, n) => `${n}.5tr`);
    // Số tiền: có k, tr thì hiểu ngay; số trơn dưới 1000 là nghìn đồng
    const nums = [...s.matchAll(/(^|\s)(\d[\d.,]*(?:\s?(?:k|nghìn|ngàn|tr|triệu|củ|m)(?:\d+)?)?(?:\s?[đ₫])?(?:\+\d[\d.,]*(?:k|tr)?)*)(?=\s|$)/g)];
    let amt = null, at = null;
    for (const x of nums) {
      const raw = x[2].replace(/nghìn|ngàn/g, 'k').replace(/triệu|củ/g, 'tr').replace(/\s/g, '');
      const n = parseMoney(raw);
      if (!n || Number.isNaN(n)) continue;
      const v = /^\d{1,3}$/.test(raw) ? n * 1000 : n, strong = /[ktrmđ₫]|\d{4}|[.,]\d{3}/.test(raw);
      if (amt == null || strong) { amt = v; at = x; if (strong) break; }
    }
    if (!amt) return { amt: null };
    const note = `${s.slice(0, at.index)} ${s.slice(at.index + at[0].length)}`.replace(/\s+/g, ' ').trim();
    const inc = guess(note, true), out = guess(note, false);
    if (!income && inc && !out) income = true;
    return { amt, note, t: income ? 'in' : 'out', cat: income ? inc || 'khac' : out || 'phat', sure: !!(income ? inc : out), wallet, y: date.getFullYear(), m: date.getMonth() + 1, d: date.getDate() };
  }
  /* Bạn đổi mục cho một ghi chú thì lần sau đoán theo bạn */
  function learn(note, id) { const k = strip(note).trim(); if (k && k.length < 40 && guess(note, cat(id).group === 'in') !== id) { (doc().words ??= {})[k] = id; save('money'); } }

  /* ---------- Nhận xét ---------- */
  function insights(y, m) {
    const p = pace(y, m), r = [], pm = m === 1 ? 12 : m - 1, py = m === 1 ? y - 1 : y;
    if (p.day < 1 || !p.spent) return r;
    const upto = p.now ? p.day : 31, cur = byGroup(y, m, upto), old = byGroup(py, pm, upto), oldSum = sum(Object.values(old)), curSum = sum(Object.values(cur));
    if (p.forecast && p.limit == null) r.push(['', `Dự kiến cuối tháng chi ${moneyShort(p.forecast)}`, 'Tính theo nhịp chi từ đầu tháng. Đặt hạn mức để biết mỗi ngày còn tiêu được bao nhiêu.']);
    else if (p.forecast && p.forecast > p.limit) r.push(['bad', 'Có thể vượt hạn mức', `Giữ nhịp này thì cuối tháng chi khoảng ${moneyShort(p.forecast)}, hơn hạn mức ${moneyShort(p.forecast - p.limit)}.`]);
    else if (p.forecast) r.push(['good', 'Đang đúng nhịp', `Dự kiến cuối tháng chi khoảng ${moneyShort(p.forecast)}, trong hạn mức.`]);
    if (oldSum) { const k = pct(curSum - oldSum, oldSum); r.push([k > 10 ? 'bad' : 'good', `${k >= 0 ? 'Nhiều hơn' : 'Ít hơn'} tháng trước ${Math.abs(k)}%`, `${p.now ? `Tính tới ngày ${p.day}: ` : ''}${moneyShort(curSum)} so với ${moneyShort(oldSum)}.`]);
      const up = Object.keys(cur).map((g) => [g, cur[g] - (old[g] || 0)]).sort((a, b) => b[1] - a[1])[0];
      if (up && up[1] > 1e5) r.push(['', `${cat(up[0]).icon} ${cat(up[0]).name} tăng nhiều nhất`, `Thêm ${moneyShort(up[1])} so với tháng trước.`]); }
    const cf = sum(txs(y, m).filter((t) => t.cat === 'cafe' || t.cat === 'ship').map((t) => t.amt));
    if (cf > 2e5) r.push(['', '🧋 Cà phê và đồ ăn đặt', `${moneyShort(cf)} tháng này, cả năm sẽ khoảng ${moneyShort((cf / p.day) * 365)}.`]);
    const inc = incomeOf(y, m);
    if (inc && !p.now) r.push([inc >= p.spent ? 'good' : 'bad', `Để dành được ${pct(inc - p.spent, inc)}% thu nhập`, `Mốc của bạn là ${Custom.num('save')}%.`]);
    return r.filter((x) => !Custom.hidden(x[1])).slice(0, 4);
  }
  return { groups, columnsOf, KINDS, cat, wallets, list, month, monthKey, txs, outs, byGroup, add, balance, billsOf, pace, parse, guess, learn, insights };
})();
