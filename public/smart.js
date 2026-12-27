/* Phần hiểu và gợi ý.
   Smart.read(câu)  đọc một câu gõ tự nhiên thành việc, khoản tiền, nhật ký, giờ học, km chạy, sự kiện hoặc mục tiêu.
   Smart.keep(r)    ghi kết quả đó vào đúng chỗ, có hoàn tác.
   Smart.brief()    các gợi ý cho hôm nay, xếp theo mức cần làm ngay. settings.snoozed[mã] = ngày hiện lại.
   Smart.arrange()  xếp giờ cho các việc chưa có giờ vào chỗ trống trong ngày. */
'use strict';
const Smart = (() => {
  const plain = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');
  const move = (p, n) => { const t = new Date(p.y, p.m - 1, p.d + n); return { y: t.getFullYear(), m: t.getMonth() + 1, d: t.getDate() }; };
  const dayOf = (p) => iso(p.y, p.m, p.d), fromIso = (s) => { const [y, m, d] = s.split('-').map(Number); return { y, m, d }; };
  const gap = (a, b) => Math.round((new Date(b.y, b.m - 1, b.d) - new Date(a.y, a.m - 1, a.d)) / 864e5);
  const nowMin = () => { const t = new Date(); return t.getHours() * 60 + t.getMinutes(); };
  const wd = (p) => dow(p.y, p.m, p.d), WD = ['Chủ nhật', 'Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7'];
  const when = (p) => { const n = gap(today(), p); return n === 0 ? 'Hôm nay' : n === 1 ? 'Ngày mai' : n === -1 ? 'Hôm qua' : `${WD[wd(p)]}, ${p.d}/${p.m}${p.y === today().y ? '' : `/${p.y}`}`; };

  /* ---------- Đọc câu ---------- */
  const KINDS = { todo: ['✅', 'Việc'], money: ['💸', 'Tiền'], diary: ['📔', 'Nhật ký'], study: ['📚', 'Giờ học'], walk: ['👟', 'Jogging'], event: ['🎈', 'Lịch năm'], goal: ['🎯', 'Mục tiêu'] };
  const NAMES = { hai: 1, ba: 2, tư: 3, bốn: 3, năm: 4, sáu: 5, bảy: 6 };
  const weekday = (s) => { const k = s.toLowerCase().trim(); if (/^(cn|chủ nhật)$/.test(k)) return 0; const x = k.replace(/^(thứ\s*|t(?=\d))/, ''); return NAMES[x] ?? (/^[2-7]$/.test(x) ? Number(x) - 1 : null); };
  const DAY_ = '(?:thứ\\s*(?:[2-7]|hai|ba|tư|bốn|năm|sáu|bảy)|t[2-7]|chủ nhật|cn)';
  const MONEY = /\d\s?(k|nghìn|ngàn|tr|triệu|củ|trăm|chục|đ|₫)(?=\d|\s|\+|$)|(^|\s)\d{1,3}([.,]\d{3})+(?=\s|$)|(^|\s)\d{5,}(?=\s|$)/i;

  function read(text, force) {
    const raw = text.trim().normalize('NFC');
    if (!raw) return null;
    let s = ` ${raw.replace(/\s+/g, ' ')} `, m, part = '', date = null, dm = null, at = null, len = null, rep = null, past = false, sign = false;
    const cut = (src, flags = 'iu') => { m = new RegExp(`(?<=[\\s,.;(])${src}(?=[\\s,.;)!?])`, flags).exec(s); if (m) s = `${s.slice(0, m.index)} ${s.slice(m.index + m[0].length)}`; return m; };
    const t = today();

    /* Loại do chữ đầu câu nói rõ */
    let kind = null;
    if (/^\s*(nk|nhật ký|note|ghi chú|diary)\s*[:,-]?\s/i.test(s)) { kind = 'diary'; s = ` ${s.replace(/^\s*(nk|nhật ký|note|ghi chú|diary)\s*[:,-]?\s/i, '')}`; }
    else if (/^\s*(mục tiêu|goal)\s*[:,-]?\s/i.test(s)) { kind = 'goal'; s = ` ${s.replace(/^\s*(mục tiêu|goal)\s*[:,-]?\s/i, '')}`; }
    else if (/^\s*(việc|todo)\s*:\s/i.test(s)) { kind = 'todo'; s = ` ${s.replace(/^\s*(việc|todo)\s*:\s/i, '')}`; }
    const body = s.trim(), studying = /^((sáng|trưa|chiều|tối) (nay|qua) |hôm (nay|qua|kia) )?(đã |vừa |mới )?(học|ôn|luyện|đọc)\s/i.test(body);

    /* Lặp lại */
    if (cut('cách ngày')) rep = { unit: 'd', n: 2 };
    else if (cut(`(?:mỗi|hằng|hàng)\\s+(${DAY_}(?:\\s*(?:,|và)?\\s*(?:${DAY_}|[2-7](?![\\dhg:/])))*)`)) { const days = [...m[1].matchAll(new RegExp(`${DAY_}|[2-7]`, 'giu'))].map((x) => weekday(x[0])).filter((x) => x != null); rep = { unit: 'w', n: 1, days: [...new Set(days)] }; }
    else if (cut('(?:mỗi|hằng|hàng)\\s+(sáng|trưa|chiều|tối)')) { rep = { unit: 'd', n: 1 }; part = m[1].toLowerCase(); }
    else if (cut('(?:mỗi|hằng|hàng)\\s+(ngày|tuần|tháng|năm)')) rep = { unit: { ngày: 'd', tuần: 'w', tháng: 'm', năm: 'y' }[m[1].toLowerCase()], n: 1 };

    /* Ngày. "Mai" viết hoa giữa câu là tên người */
    if (cut('(sáng|trưa|chiều|tối|đêm)\\s+(nay|mai|qua)')) { part = m[1].toLowerCase(); const k = m[2].toLowerCase(); date = move(t, { nay: 0, mai: 1, qua: -1 }[k]); past = k === 'qua'; }
    else if (cut('ngày mai') || (/^\s*Mai\s/.test(s) ? cut('mai') : cut('mai', 'u'))) date = move(t, 1);
    else if (cut('(ngày kia|ngày mốt|mốt)')) date = move(t, 2);
    else if (cut('hôm nay')) date = t;
    else if (cut('hôm qua')) { date = move(t, -1); past = true; }
    else if (cut('hôm kia')) { date = move(t, -2); past = true; }
    else if (cut('(\\d{1,3})\\s+ngày nữa')) date = move(t, Number(m[1]));
    else if (cut('(\\d{1,2})\\s+tuần nữa')) date = move(t, 7 * Number(m[1]));
    else if (cut(`(?:vào\\s+)?(${DAY_})\\s+(?:tuần\\s+)?(sau|tới|này)`)) { const n = weekday(m[1]), mon = move(t, -((wd(t) + 6) % 7)); if (/này/i.test(m[2])) date = move(mon, (n + 6) % 7); else if (/tuần/i.test(m[0])) date = move(mon, 7 + (n + 6) % 7); else date = move(t, (n - wd(t) + 7) % 7 || 7); }
    else if (!rep && cut(`(?:vào\\s+)?(${DAY_})`)) date = move(t, (weekday(m[1]) - wd(t) + 7) % 7 || 7);
    else if (cut('cuối tuần(?:\\s+(?:này|tới))?')) date = move(t, (6 - wd(t) + 7) % 7);
    else if (cut('tuần (?:sau|tới)')) date = move(t, 7);
    else if (cut('(?:ngày\\s+)?(\\d{1,2})[/-](\\d{1,2})(?:[/-](\\d{4}))?') || cut('ngày\\s+(\\d{1,2})(?:\\s+tháng\\s+(\\d{1,2}))?')) {
      const d = Number(m[1]), mm = Number(m[2] || t.m), y = Number(m[3]) || t.y;
      if (mm >= 1 && mm <= 12 && d >= 1 && d <= daysIn(m[3] ? y : 2024, mm)) dm = { d, m: mm, y, fixed: !!m[3], month: !!m[2] }; else s = ` ${body} `;
    }

    /* Thời lượng: "45 phút", "2 tiếng rưỡi", "1 tiếng 30 phút" */
    if (cut('(?:trong\\s+|khoảng\\s+)?(\\d{1,2}(?:[.,]\\d+)?)\\s*tiếng(?:\\s*(rưỡi)|\\s*(\\d{1,2})\\s*(?:phút|p|ph)?)?')) len = Math.round(Number(m[1].replace(',', '.')) * 60) + (m[2] ? 30 : Number(m[3]) || 0);
    else if (cut('(?:trong\\s+|khoảng\\s+)?(\\d{1,3})\\s*(?:phút|ph|p)')) len = Number(m[1]);
    else if (studying && !/lúc/i.test(s) && !/(sáng|trưa|chiều|tối|đêm)/i.test(s) && !part && cut('([1-6])h(\\d{2})?')) len = Number(m[1]) * 60 + Number(m[2] || 0);

    /* Giờ: "9h", "9h30", "9:30", "9 giờ rưỡi tối", "9h-11h" */
    const HOUR = '(\\d{1,2})(?:\\s*(?:h|giờ)\\s*(\\d{2}|rưỡi)?|[:g](\\d{2}))', PART = '(?:\\s*(sáng|trưa|chiều|tối|đêm|am|pm)(?!\\s+(?:nay|mai|qua)))?';
    const clock = (hh, mm, p) => { let a = Number(hh), b = mm === 'rưỡi' ? 30 : Number(mm || 0); if (a > 24 || b > 59) return null; const q = (p || part).toLowerCase(); if (a < 12 && (/chiều|tối|pm/.test(q) || (q === 'trưa' && a < 5) || (q === 'đêm' && a >= 6))) a += 12; else if (!q && a >= 1 && a <= 5) a += 12; return (a % 24) * 60 + b; };
    const before = s;
    if (cut(`(?:lúc\\s+|từ\\s+)?${HOUR}${PART}(?:\\s*(?:-|–|đến|tới)\\s*${HOUR}${PART})?`)) {
      at = clock(m[1], (m[2] || m[3] || '').toLowerCase(), m[4] || m[8]);
      if (at == null) s = before;
      else if (m[5]) { let end = clock(m[5], (m[6] || m[7] || '').toLowerCase(), m[8] || m[4]); if (end != null) { if (end <= at) end += end + 720 > at && end + 720 <= 1440 ? 720 : 1440; len = Math.min(end - at, 1440 - at); } }
    } else if (!part && cut('(?:buổi\\s+)(sáng|trưa|chiều|tối)')) part = m[1].toLowerCase();
    sign = !!(date || dm || at != null || rep || len);

    const clean = (x) => { let v = x.replace(/\s+/g, ' ').replace(/\s+([,.;!?])/g, '$1').trim(), old; do { old = v; v = v.replace(/^(lúc|vào|từ|và|,|\.|;|-)\s+/i, '').replace(/[\s,;-]+$/, '').replace(/\s+(lúc|vào|từ|ngày)$/i, ''); } while (v !== old); return v && v[0].toUpperCase() + v.slice(1); };
    let words = clean(s) || clean(body);
    /* Ngày chỉ có ngày tháng: việc sắp tới thì lấy lần tới, chuyện đã qua thì lấy lần gần nhất */
    const settle = (ahead) => { if (date) return date; if (!dm) return null; const p = { y: dm.y, m: dm.m, d: Math.min(dm.d, daysIn(dm.y, dm.m)) }; if (dm.fixed) return p; const n = gap(t, p), k = dm.month ? 12 : 1; if ((ahead && n < 0) || (!ahead && n > 0)) { const i = p.y * 12 + p.m - 1 + (ahead ? k : -k), y = Math.floor(i / 12), mm = (i % 12) + 1; return { y, m: mm, d: Math.min(dm.d, daysIn(y, mm)) }; } return p; };
    const next = settle(true), prev = settle(false), future = (date && gap(t, date) > 0) || (dm && dm.fixed && gap(t, next) > 0);

    const cash = Money.parse(raw), km = /(\d+(?:[.,]\d+)?)\s*(?:km|cây số|cây)(?=\s|$)/i.exec(raw), can = ['todo'];
    if (cash?.amt) can.push('money');
    if (len) can.push('study');
    if (km && Number(km[1].replace(',', '.')) > 0) can.push('walk');
    can.push('diary', 'event', 'goal');
    if (!kind) {
      if (km && /(chạy|jog|đi bộ|run)/i.test(raw) && !/chạy (xe|grab|ship)/i.test(raw) && !future && at == null) kind = 'walk';
      else if (cash?.amt && MONEY.test(raw) && !future && at == null && !rep) kind = 'money';
      else if (studying && len && !future && at == null && !rep) kind = 'study';
      else if (/(sinh nhật|giỗ|kỷ niệm|kỉ niệm|đám cưới|ngày cưới)/i.test(raw) && (date || dm) && at == null && !past) kind = 'event';
      else if (raw.length > 140 || raw.includes('\n')) kind = 'diary';
      else kind = 'todo';
    }
    const sure = kind !== 'todo' || sign;
    if (force && can.includes(force)) kind = force;
    const r = { kind, can, sure, raw, text: words, at, len };
    if (kind === 'todo') Object.assign(r, { p: next || t, rep: rep && { ...rep, ...(rep.unit === 'w' && !rep.days ? { days: [wd(next || t)] } : {}) } });
    if (kind === 'todo' && r.rep?.unit === 'w' && !date && !dm) { let p = t; for (let i = 0; i < 7 && !r.rep.days.includes(wd(p)); i++) p = move(t, i + 1); r.p = p; }
    if (kind === 'money') Object.assign(r, { cash, p: { y: cash.y, m: cash.m, d: cash.d } });
    if (kind === 'diary') Object.assign(r, { p: past || (prev && !future && dm) ? prev : t, text: past ? body : body });
    if (kind === 'study') Object.assign(r, { p: prev && gap(prev, t) >= 0 ? prev : t, text: words.replace(/^(đã|vừa|mới)\s+/i, '').replace(/^(học|ôn)\s+(?=\S)/i, '').replace(/^./, (c) => c.toUpperCase()) });
    if (kind === 'walk') Object.assign(r, { p: prev && gap(prev, t) >= 0 ? prev : t, km: Math.round(Number(km[1].replace(',', '.')) * 100) / 100 });
    if (kind === 'event') Object.assign(r, { p: next || t });
    if (kind === 'goal') r.text = clean(body);
    return r;
  }

  const sayRep = (r) => (r.unit === 'd' ? (r.n === 2 ? 'cách ngày' : 'mỗi ngày') : r.unit === 'w' ? `mỗi ${r.days.map((d) => WD[d].toLowerCase()).join(', ')}` : r.unit === 'm' ? 'mỗi tháng' : 'mỗi năm');
  /* Một dòng cho biết planner hiểu câu đó thế nào */
  function say(r) {
    const time = r.at == null ? '' : `${Todos.clock(r.at)}${r.len ? ` - ${Todos.clock(Math.min(1440, r.at + r.len))}` : ''}`;
    if (r.kind === 'todo') return [when(r.p), time, r.rep && sayRep(r.rep)].filter(Boolean).join(', ');
    if (r.kind === 'money') { const c = Money.cat(r.cash.cat), w = Money.wallets().find((x) => x.id === r.cash.wallet) || Money.wallets()[0]; return [`${r.cash.t === 'in' ? 'Thu' : 'Chi'} ${money(r.cash.amt)}`, `${c.icon} ${c.name}`, when(r.p), w?.name].filter(Boolean).join(', '); }
    if (r.kind === 'study') return `Ghi ${hours(r.len)}, ${when(r.p).toLowerCase()}`;
    if (r.kind === 'walk') return `Ghi ${r.km.toLocaleString('vi-VN')} km, ${when(r.p).toLowerCase()}`;
    if (r.kind === 'event') return `Ghi vào lịch năm, ${when(r.p).toLowerCase()}${r.p.y === today().y ? '' : ` ${r.p.y}`}`;
    if (r.kind === 'goal') return `Thêm vào Yearly Goals ${today().y}`;
    return `Đăng vào nhật ký, ${when(r.p).toLowerCase()}`;
  }

  /* Sửa vài mục dữ liệu trong một lần, cho hoàn tác cả cụm */
  function change(keys, fn, msg) {
    const old = Object.fromEntries(keys.map((k) => [k, structuredClone(db[k])]));
    fn(); keys.forEach(save); render();
    toast(msg, { label: 'Hoàn tác', run: () => { for (const k of keys) { db[k] = old[k] ?? null; save(k); } render(); } });
  }
  function keep(r) {
    const { p, text } = r, mk = p && `month/${p.y}-${p.m}`;
    if (r.kind === 'todo') {
      const slot = r.at == null ? {} : { at: r.at, len: r.len || Math.min(Todos.SPAN, 1440 - r.at) };
      if (r.rep) change(['repeat'], () => { const doc = get('repeat'); (doc.rules ??= []).push({ id: uid(), text, from: dayOf(p), ...r.rep, ...slot }); }, `Đã thêm việc lặp: ${sayRep(r.rep)}`);
      else change([mk], () => { const days = (get(mk, () => ({ days: {} })).days ??= {}); ((days[p.d] ??= {}).todos ??= []).push({ id: uid(), text, done: false, ...slot }); }, `Đã thêm việc: ${when(p).toLowerCase()}${r.at == null ? '' : ` lúc ${Todos.clock(r.at)}`}`);
    } else if (r.kind === 'money') {
      const c = r.cash; change([Money.monthKey(c.y, c.m)], () => Money.month(c.y, c.m).tx.push({ id: uid(), t: c.t, d: c.d, amt: c.amt, cat: c.cat, note: c.note, wallet: c.wallet || Money.wallets()[0]?.id || '' }), `Đã ghi ${c.t === 'in' ? 'thu' : 'chi'} ${money(c.amt)}`);
    } else if (r.kind === 'study') change([`study/${p.y}`], () => { const x = get(`study/${p.y}`, () => ({ logs: [] })); (x.logs ??= []).push({ id: uid(), m: p.m, d: p.d, min: Math.min(r.len, 1440), note: text }); }, `Đã ghi ${hours(r.len)} học`);
    else if (r.kind === 'walk') change([`walk/${p.y}`], () => { const x = get(`walk/${p.y}`, () => ({ goal: null, logs: [] })); (x.logs ??= []).push({ id: uid(), m: p.m, d: p.d, km: r.km, note: '' }); }, `Đã ghi ${r.km.toLocaleString('vi-VN')} km`);
    else if (r.kind === 'event') change([`overview/${p.y}`], () => { const x = get(`overview/${p.y}`), k = `${p.m}-${p.d}`; x[k] = x[k] ? `${x[k]}, ${text}` : text; }, `Đã ghi vào lịch năm: ${p.d}/${p.m}/${p.y}`);
    else if (r.kind === 'goal') { const y = today().y; change([`goals/${y}`], () => { const x = get(`goals/${y}`); (x.goals ??= []).push({ id: uid(), title: text, note: '', due: '', steps: [], manual: 0 }); }, 'Đã thêm mục tiêu'); }
    else { const n = new Date(); change([mk], () => { const days = (get(mk, () => ({ days: {} })).days ??= {}); ((days[p.d] ??= {}).notes ??= []).push({ id: uid(), at: `${iso(n.getFullYear(), n.getMonth() + 1, n.getDate())}T${pad(n.getHours())}:${pad(n.getMinutes())}`, text }); }, 'Đã đăng vào nhật ký'); }
  }

  /* ---------- Thói quen ---------- */
  const ticked = (hb, p) => !!peek(`habit/${p.y}`)?.log?.[hb.id]?.[`${p.m}-${p.d}`];
  /* Chuỗi ngày liền. Hôm nay chưa làm thì đếm từ hôm qua */
  function streakOf(hb) { let p = today(), n = 0; if (!ticked(hb, p)) p = move(p, -1); while (n < 2000 && ticked(hb, p)) { n++; p = move(p, -1); } return n; }
  function tickHabit(hb, on = true) { const p = today(), key = `habit/${p.y}`, k = `${p.m}-${p.d}`; change([key], () => { const log = ((get(key).log ??= {})[hb.id] ??= {}); if (on) log[k] = 1; else delete log[k]; }, on ? `Đã làm: ${hb.name}` : `Đã bỏ dấu: ${hb.name}`); }
  const habitsNow = () => (peek(`habit/${today().y}`)?.habits || []).filter((x) => x.name?.trim() && (x.from || 1) <= today().m);

  /* ---------- Xếp giờ giúp ---------- */
  function slots(p, jobs, from = 8 * 60, to = 22 * 60) {
    const busy = [...Todos.of(p.y, p.m, p.d).filter((t) => t.at != null && !t.done).map((t) => [t.at, t.at + (t.len || 60)]), ...Gcal.of(p.y, p.m, p.d).filter((e) => e.at != null).map((e) => [e.at, e.at + (e.len || 30)])];
    let start = from; if (gap(today(), p) === 0) start = Math.max(from, Math.ceil((nowMin() + 5) / 15) * 15);
    return jobs.map((j) => { for (let at = start; at + j.len <= to; at += 15) if (!busy.some(([a, b]) => at < b && at + j.len > a)) { busy.push([at, at + j.len + 10]); return { ...j, at }; } return { ...j, at: null }; });
  }
  /* Độ dài thường gặp của việc cùng tên trong 3 tháng qua, không có thì 1 tiếng */
  function usual(text) { const t = today(), k = plain(text), xs = []; for (let i = 1; i <= 90; i++) { const p = move(t, -i); for (const x of peek(`month/${p.y}-${p.m}`)?.days?.[p.d]?.todos || []) if (x.at != null && x.len && plain(x.text) === k) xs.push(x.len); } xs.sort((a, b) => a - b); return xs[xs.length >> 1] || 60; }
  const loose = (p) => Todos.of(p.y, p.m, p.d).filter((t) => t.at == null && !t.done && t.text?.trim());
  function arrange(p = today()) {
    const list = loose(p);
    if (!list.length) { toast('Ngày này không còn việc nào chưa xếp giờ.'); return; }
    let from = 8, to = 22; const jobs = list.map((t) => ({ t, len: usual(t.text), on: true }));
    const body = live(() => { const got = slots(p, jobs.filter((j) => j.on), from * 60, to * 60);
      return [h('div', { class: 'sm-range' }, h('span', {}, 'Xếp trong khoảng'), h('select', { 'aria-label': 'Từ giờ', onchange: (e) => { from = Number(e.target.value); if (to <= from) to = from + 1; body.refresh(); } }, Array.from({ length: 23 }, (_, i) => h('option', { value: i, selected: i === from }, `${pad(i)}:00`))), h('span', {}, 'đến'), h('select', { 'aria-label': 'Đến giờ', onchange: (e) => { to = Number(e.target.value); if (from >= to) from = to - 1; body.refresh(); } }, Array.from({ length: 24 }, (_, i) => h('option', { value: i + 1, selected: i + 1 === to }, `${pad(i + 1)}:00`)))),
        h('ul', { class: 'sm-plan' }, jobs.map((j) => { const g = got.find((x) => x.t === j.t); return h('li', { class: j.on ? '' : 'off' }, h('label', {}, h('input', { type: 'checkbox', checked: j.on, onchange: (e) => { j.on = e.target.checked; body.refresh(); } }), h('span', {}, j.t.text)),
          h('select', { 'aria-label': `Độ dài: ${j.t.text}`, onchange: (e) => { j.len = Number(e.target.value); body.refresh(); } }, [...new Set([15, 30, 45, 60, 90, 120, 180, 240, j.len])].sort((a, b) => a - b).map((n) => h('option', { value: n, selected: n === j.len }, hours(n)))), h('b', { class: `num${g?.at == null ? ' muted' : ''}` }, !j.on ? '' : g.at == null ? 'Hết chỗ' : `${Todos.clock(g.at)} - ${Todos.clock(g.at + g.len)}`)); })),
        h('p', { class: 'muted' }, 'Tránh các việc đã có giờ và sự kiện Google, chừa 10 phút giữa hai việc.')]; }, 'stack');
    const d = dialog(`Xếp giờ giúp: ${when(p).toLowerCase()}`, body, h('footer', {}, btn('Huỷ', () => d.close()), btn('Xếp vào lịch', () => {
      const got = slots(p, jobs.filter((j) => j.on), from * 60, to * 60).filter((x) => x.at != null); d.close();
      if (!got.length) { toast('Không còn chỗ trống trong khoảng giờ này.'); return; }
      Todos.run(() => { const all = Todos.of(p.y, p.m, p.d); for (const g of got) { const x = all.find((z) => z.id === g.t.id); if (x) { Object.assign(x, { at: g.at, len: g.len }); delete x.virt; } } Todos.put(p, all.filter((x) => !x.virt), Todos.skipOf(p)); }, `Đã xếp giờ cho ${got.length} việc`);
    }, { kind: 'primary' })));
  }

  /* ---------- Gợi ý hôm nay ---------- */
  const avg = (xs) => (xs.length ? sum(xs) / xs.length : 0), one = (n) => n.toLocaleString('vi-VN', { maximumFractionDigits: 1 });
  /* Ngày có làm X so với ngày không làm X: tâm trạng khác nhau bao nhiêu */
  function moodLink() {
    const t = today(), days = Array.from({ length: 120 }, (_, i) => move(t, -i - 1)).map((p) => ({ p, v: Diary.entry(p.y, p.m, p.d).mood })).filter((x) => x.v);
    if (days.length < 16) return null;
    const tests = [...habitsNow().map((hb) => [`làm "${hb.name}"`, (p) => ticked(hb, p)]), ['học', (p) => studyMin(p.y, p.m, p.d) > 0], ['chạy bộ', (p) => (peek(`walk/${p.y}`)?.logs || []).some((l) => l.m === p.m && l.d === p.d)]];
    return tests.map(([name, test]) => { const yes = days.filter((x) => test(x.p)).map((x) => x.v), no = days.filter((x) => !test(x.p)).map((x) => x.v); return { name, n: yes.length, k: no.length, diff: avg(yes) - avg(no) }; }).filter((x) => x.n >= 8 && x.k >= 8 && x.diff >= 0.4).sort((a, b) => b.diff - a.diff)[0] || null;
  }
  /* Khoản chi giống nhau mỗi tháng mà chưa đặt thành hoá đơn */
  function hiddenBill() {
    const t = today(), seen = {}, bills = (peek('money')?.bills || []).map((b) => plain(b.name));
    for (let i = 1; i <= 4; i++) { const k = t.y * 12 + t.m - 1 - i, y = Math.floor(k / 12), m = (k % 12) + 1; for (const x of Money.txs(y, m)) { if (x.t !== 'out' || x.bill || !x.note?.trim()) continue; const n = plain(x.note).trim(); ((seen[n] ??= {})[i] ??= []).push(x); } }
    for (const [n, by] of Object.entries(seen)) {
      const months = Object.values(by); if (months.length < 3 || !by[1] || months.some((xs) => xs.length > 1) || bills.some((b) => b.includes(n) || n.includes(b))) continue;
      const xs = months.map((q) => q[0]), a = avg(xs.map((x) => x.amt)); if (a < 20000 || xs.some((x) => Math.abs(x.amt - a) > a * 0.15)) continue;
      return { key: n, name: xs[0].note, amt: by[1][0].amt, day: Math.round(avg(xs.map((x) => x.d))), cat: xs[0].cat, wallet: xs[0].wallet };
    }
    return null;
  }
  /* Việc tự gõ lại mỗi tuần vào cùng một thứ */
  function hiddenRepeat() {
    const t = today(), seen = {}, has = Todos.rules().map((r) => plain(r.text).trim());
    for (let i = 0; i <= 35; i++) { const p = move(t, -i); for (const x of peek(`month/${p.y}-${p.m}`)?.days?.[p.d]?.todos || []) { const k = plain(x.text).trim(); if (x.rep || k.length < 3 || has.includes(k)) continue; ((seen[`${wd(p)}|${k}`] ??= { text: x.text, d: wd(p), days: new Set(), at: x.at, len: x.len }).days).add(dayOf(p)); } }
    return Object.values(seen).find((x) => x.days.size >= 3) || null;
  }

  function brief() {
    const t = today(), min = nowMin(), out = [], add = (id, w, ico, title, text, ...acts) => out.push({ id, w, ico, title, text, acts: acts.filter(Boolean) });
    const open = (label, sec, y = t.y, m = t.m) => [label, () => goto(sec, y, m)];
    const now = Todos.of(t.y, t.m, t.d).filter((x) => x.text?.trim());

    const late = []; for (let i = 1; i <= 7; i++) { const p = move(t, -i); for (const x of Todos.of(p.y, p.m, p.d)) if (!x.done && !x.rep && x.text?.trim()) late.push([p, x]); }
    if (late.length) add('late', 90, '⏳', `${late.length} việc tuần qua chưa xong`, late.slice(0, 3).map(([, x]) => x.text).join(', ') + (late.length > 3 ? '…' : ''), ['Dời hết sang hôm nay', () => Todos.run(() => late.forEach(([p, x]) => { const { at, len, ...y } = x; Todos.place(p, t, y); }), `Đã dời ${late.length} việc sang hôm nay`)]);

    const coming = [...now.filter((x) => x.at != null && !x.done).map((x) => ({ at: x.at, text: x.text })), ...Gcal.of(t.y, t.m, t.d).filter((e) => e.at != null).map((e) => ({ at: e.at, text: e.text }))].filter((x) => x.at >= min && x.at - min <= 180).sort((a, b) => a.at - b.at)[0];
    if (coming) add(`next-${coming.at}-${coming.text}`, 95 - (coming.at - min) / 10, '🕘', `${Todos.clock(coming.at)}: ${coming.text}`, coming.at - min < 1 ? 'Bắt đầu ngay bây giờ.' : `Còn ${hours(coming.at - min)} nữa.`, open('Mở lịch', 'schedule'));

    const bills = Money.billsOf(t.y, t.m).filter((b) => !b.paid && b.gap <= Custom.num('billDays'));
    if (bills.length) add('bills', bills.some((b) => b.gap <= 1) ? 92 : 70, '🔔', bills.length === 1 ? `${bills[0].name}: ${bills[0].gap < 0 ? `trễ ${-bills[0].gap} ngày` : bills[0].gap === 0 ? 'trả hôm nay' : `còn ${bills[0].gap} ngày`}` : `${bills.length} hoá đơn cần trả`, `${bills.map((b) => b.name).slice(0, 3).join(', ')}: ${money(sum(bills.map((b) => b.amt)))}`, open('Xem hoá đơn', 'budget'));

    const risk = habitsNow().filter((hb) => !ticked(hb, t)).map((hb) => [hb, streakOf(hb)]).filter(([, n]) => n >= 3).sort((a, b) => b[1] - a[1])[0];
    if (risk && min >= 17 * 60) add(`streak-${risk[0].id}`, 80, '🔥', `Giữ chuỗi ${risk[1]} ngày`, `Hôm nay chưa làm "${risk[0].name}".`, ['Đã làm rồi', () => tickHabit(risk[0])]);

    const free = loose(t); if (free.length >= 3 && min < 20 * 60) add('arrange', 60, '🧩', `${free.length} việc hôm nay chưa có giờ`, 'Xếp thử vào các khoảng trống trong ngày, xem trước rồi mới lưu.', ['Xếp giờ giúp', () => arrange(t)]);
    const load = sum(now.filter((x) => x.at != null && !x.done).map((x) => x.len || 60)); if (load > 600) add('heavy', 58, '🫠', `Hôm nay kín ${hours(load)}`, 'Dời bớt một việc sang ngày mai để có lúc nghỉ.', open('Mở lịch', 'schedule'));

    const pc = Money.pace(t.y, t.m);
    if (pc.perDay != null && pc.todaySpent > pc.perDay && pc.perDay > 0) add('over', 72, '💸', `Hôm nay chi quá mức ${moneyShort(pc.todaySpent - pc.perDay)}`, `Mức mỗi ngày là ${money(pc.perDay)}.`, open('Xem sổ', 'expense'));
    if (t.d >= 7) { const cur = Money.byGroup(t.y, t.m, t.d), olds = [1, 2, 3].map((i) => { const k = t.y * 12 + t.m - 1 - i; return Money.byGroup(Math.floor(k / 12), (k % 12) + 1, t.d); }).filter((g) => Object.keys(g).length);
      if (olds.length >= 2) { const up = Object.entries(cur).map(([g, v]) => [g, v, avg(olds.map((o) => o[g] || 0))]).filter(([, v, a]) => a > 0 && v > a * 1.5 && v - a > 2e5).sort((a, b) => (b[1] - b[2]) - (a[1] - a[2]))[0]; if (up) add(`up-${up[0]}-${t.m}`, 55, Money.cat(up[0]).icon, `${Money.cat(up[0]).name} cao hơn thường lệ`, `${moneyShort(up[1])} tới hôm nay, mọi tháng khoảng ${moneyShort(up[2])}.`, open('Xem sổ', 'expense')); } }
    const hb = hiddenBill(); if (hb) add(`bill-${hb.key}`, 50, '🧾', `"${hb.name}" lặp lại mỗi tháng`, `Khoảng ${money(hb.amt)}, ngày ${hb.day}. Đặt thành hoá đơn thì planner sẽ nhắc trước hạn.`, ['Đặt hoá đơn', () => change(['money'], () => { const n = t.y * 12 + t.m - 1 + (hb.day < t.d || Money.txs(t.y, t.m).some((x) => plain(x.note).trim() === hb.key) ? 1 : 0); Money.list('bills').push({ id: uid(), name: hb.name, amt: hb.amt, day: hb.day, cat: hb.cat, every: 1, wallet: hb.wallet || '', from: `${Math.floor(n / 12)}-${(n % 12) + 1}`, until: '' }); }, `Đã thêm hoá đơn ${hb.name}`)]);
    const hr = hiddenRepeat(); if (hr) add(`rep-${plain(hr.text)}`, 48, '↻', `"${hr.text}" lặp lại mỗi ${WD[hr.d].toLowerCase()}`, 'Đặt lặp lại thì lần sau khỏi gõ.', ['Đặt lặp lại', () => change(['repeat'], () => { let p = move(t, 1); while (wd(p) !== hr.d) p = move(p, 1); (get('repeat').rules ??= []).push({ id: uid(), text: hr.text, from: dayOf(p), unit: 'w', n: 1, days: [hr.d], ...(hr.at == null ? {} : { at: hr.at, len: hr.len || 60 }) }); }, 'Đã đặt lặp lại hằng tuần')]);

    for (const y of [t.y, t.y + 1]) for (const [k, text] of Object.entries(peek(`overview/${y}`) || {})) { const [m, d] = k.split('-').map(Number), n = gap(t, { y, m, d }); if (text && n >= 0 && n <= 3) add(`ev-${y}-${k}`, 76 - n * 3, /sinh nhật/i.test(text) ? '🎂' : '🎈', text, n === 0 ? 'Là hôm nay.' : `Còn ${n} ngày, ${d}/${m}.`, open('Mở lịch năm', 'overview', y, m)); }
    for (const g of peek(`goals/${t.y}`)?.goals || []) if (/^\d{4}-\d/.test(g.due || '') && goalPct(g) < 100) { const n = gap(t, fromIso(g.due)); if (n >= 0 && n <= 14) add(`goal-${g.id}`, 62, '🎯', `${g.title || 'Mục tiêu'} còn ${n} ngày`, `Đang được ${goalPct(g)}%.`, open('Mở mục tiêu', 'goals')); }

    const link = moodLink(); if (link) add(`mood-${plain(link.name)}`, 35, '💡', `Ngày ${link.name}, bạn vui hơn ${one(link.diff)} điểm`, `So ${link.n} ngày có với ${link.k} ngày không, thang 5. Đi cùng nhau, chưa chắc là nguyên nhân.`, open('Xem review', 'review'));
    const low = [0, 1, 2].map((i) => { const p = move(t, -i); return Diary.entry(p.y, p.m, p.d).mood; }).filter(Boolean); if (low.length >= 2 && avg(low) <= 2) add('low', 66, '🫶', 'Mấy hôm nay hơi nặng', 'Viết vài dòng cho nhẹ, hoặc gọi cho người mình tin.', ['Viết nhật ký', () => Diary.open(t.y, t.m, t.d)]);
    const ago = Diary.notesOf(Diary.entry(t.y - 1, t.m, t.d))[0]; if (ago) add(`ago-${t.m}-${t.d}`, 40, '📸', 'Ngày này năm ngoái', (ago.title || ago.text || 'Có ảnh').trim().slice(0, 110), ['Đọc lại', () => Diary.open(t.y - 1, t.m, t.d)]);
    if (min >= 20 * 60 && !Diary.written(Diary.entry(t.y, t.m, t.d))) add('write', 45, '📔', 'Hôm nay chưa ghi gì', 'Một dòng cũng được.', ['Viết', () => Diary.open(t.y, t.m, t.d)]);
    if (wd(t) === 0 && min >= 16 * 60) add('week', 44, '🗓️', 'Nhìn lại tuần này', 'Số liệu đã gom sẵn, chỉ cần viết cảm nhận.', open('Mở review', 'review'));
    if (t.m === 12 && t.d >= 20) add('wrap', 52, '🎁', `Năm ${t.y} của bạn đã sẵn sàng`, 'Tổng kết cả năm trong vài thẻ, tải về thành ảnh được.', open('Xem', 'wrap'));

    const off = peek('settings')?.snoozed || {}, day = dayOf(t);
    return out.filter((x) => !(off[x.id] > day)).sort((a, b) => b.w - a.w);
  }
  /* Ẩn một gợi ý trong 7 ngày */
  const snooze = (id, days = 7) => { const s = get('settings'), day = dayOf(today()); s.snoozed = { ...Object.fromEntries(Object.entries(s.snoozed || {}).filter(([, v]) => v > day)), [id]: dayOf(move(today(), days)) }; save('settings'); };

  let more = false;
  /* Khung gợi ý ở đầu trang Tổng quan */
  function panel() {
    if (peek('settings')?.noBrief) return null;
    const box = live(() => { const xs = brief(), few = more || matchMedia('(max-width: 820px)').matches ? xs : xs.slice(0, 3);
      box_(xs.length);
      return xs.length ? [h('ul', { class: 'sm-list' }, few.map((x) => h('li', { class: 'sm-tip' }, h('i', { 'aria-hidden': 'true' }, x.ico), h('div', {}, h('b', {}, x.title), h('p', { class: 'muted' }, x.text)), x.acts.map(([label, run]) => btn(label, run, { kind: 'small' })), iconBtn('close', `Ẩn gợi ý: ${x.title}`, () => { snooze(x.id); box.refresh(); toast('Đã ẩn trong 7 ngày.', { label: 'Hoàn tác', run: () => { delete get('settings').snoozed?.[x.id]; save('settings'); render(); } }); })))),
        xs.length > 3 ? h('button', { type: 'button', class: 'sm-more', 'aria-expanded': String(more), onclick: () => { more = !more; box.refresh(); } }, more ? 'Thu gọn' : `Xem thêm ${xs.length - 3} gợi ý`) : null] : null; });
    const el = h('section', { class: 'sm-brief', 'aria-label': 'Gợi ý hôm nay' }, box);
    function box_(n) { queueMicrotask(() => { el.hidden = !n; }); }
    return el;
  }
  return { read, say, keep, KINDS, brief, panel, arrange, slots, loose, streakOf, ticked, tickHabit, habitsNow, moodLink, hiddenBill, hiddenRepeat, plain, move, gap, when, change, nowMin };
})();
