/* Trang Luận giải Đông Tây và trang Bản đồ sao */
'use strict';
{
  const need = (text) => h('section', { class: 'card fate-ask' }, art('moon-stars', 'wm'), h('p', {}, text), btn('Nhập ngày giờ sinh', Fate.editProfile, { kind: 'primary' }));
  const tag = (b, t) => h('span', { class: `lu-tag b${b}` }, t);
  const meter = (s, label) => h('span', { class: 'lu-meter', role: 'img', 'aria-label': label }, h('i', { style: { left: `${clamp((s + 2) * 25, 3, 97)}%` } }));
  const bandWord = (s) => ['cẩn thận', 'vừa', 'thuận'][Luan.bandOf(s)];
  const missing = (p, c) => [!c.t && (p.gender ? 'giờ sinh' : p.hour == null ? 'giờ sinh, giới tính' : 'giới tính'), !c.a.place && 'nơi sinh', c.a.place && c.a.known && !c.a.exact && 'giờ đúng tới phút'].filter(Boolean);

  /* Đường thời vận: cột lên là thuận, cột xuống là thử thách */
  const wave = (items, now, pick) => h('div', { class: 'lu-wave' }, items.map((x) => h(pick ? 'button' : 'div', { type: pick && 'button', class: `lu-year${now(x) ? ' now' : ''} b${Luan.bandOf(x.s)}`, 'aria-label': `${x.label}: ${bandWord(x.s)}`, 'data-tip': pick ? null : `${x.label}: ${bandWord(x.s)}`, onclick: pick && (() => pick(x)) }, h('span', { class: 'lu-bar' }, h('i', { style: { height: `${clamp(Math.abs(x.s) * 27, 4, 50)}%`, [x.s >= 0 ? 'bottom' : 'top']: '50%' } })), h('small', { class: 'num' }, x.short))));

  let asked = 'job', yearSel = null, monthSel = null;
  PAGES.luan = () => {
    const p = peek('profile'), c = Luan.charts(p);
    if (!c) return need('Nhập ngày giờ và nơi sinh. Planner lập lá số Tử vi, Tứ trụ và bản đồ sao phương Tây ngay trên máy này, rồi đối chiếu ba bên để rút ra kết luận.');
    const t = today(), ly = Almanac.lunar(t.d, t.m, t.y).y, ts = Object.keys(Luan.THEMES).map((k) => Luan.theme(c, k)), years = Array.from({ length: 10 }, (_, i) => { const x = Luan.year(c, ly + i); return { ...x, label: `Năm ${x.y}`, short: x.y }; });
    const months = Array.from({ length: 12 }, (_, i) => { const k = t.y * 12 + t.m - 1 + i, x = Luan.month(c, Math.floor(k / 12), (k % 12) + 1); return { ...x, label: `Tháng ${x.m}/${x.y}`, short: `T${x.m}` }; });
    const day = Luan.today(c, t.y, t.m, t.d), end = Luan.verdict(c, ts, years, ly), miss = missing(p, c);
    const why = (x) => h('div', { class: 'lu-why' }, h('b', {}, `${x.label}: ${bandWord(x.s)}`), h('ul', {}, x.parts.map(([k, s, text]) => h('li', {}, h('span', {}, h('b', {}, k), ` ${text}.`), meter(s, bandWord(s))))));
    const yBox = live(() => { const x = years.find((v) => v.y === yearSel) || years[0]; return [wave(years, (v) => v === x, (v) => { yearSel = v.y; yBox.refresh(); }), why(x)]; }, 'stack'), mBox = live(() => { const x = months.find((v) => v.m === monthSel) || months[0]; return [wave(months, (v) => v === x, (v) => { monthSel = v.m; mBox.refresh(); }), why(x)]; }, 'stack');
    const askBox = live(() => { const r = Luan.ask(c, asked); return [h('div', { class: 'pick wrap', role: 'group', 'aria-label': 'Việc muốn hỏi' }, Object.entries(Luan.ASKS).map(([k, [n]]) => h('button', { type: 'button', 'aria-pressed': String(k === asked), onclick: () => { asked = k; askBox.refresh(); if (!still()) askBox.querySelector('.lu-answer').animate([{ opacity: 0, transform: 'translateY(14px) scale(.97)' }, { opacity: 1, transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.2, 1.2, .4, 1)' }); } }, n))),
      h('div', { class: `lu-answer b${r.band}` }, h('strong', {}, r.verdict), h('p', {}, r.text), h('p', {}, h('b', {}, 'Điều kiện trước khi làm: '), r.rule)), wave(r.ms.map((x) => ({ ...x, label: `Tháng ${x.m}/${x.y}`, short: `T${x.m}` })), () => false),
      h('details', {}, h('summary', {}, 'Căn cứ'), h('ul', { class: 'lu-list' }, r.why.map(([k, s, text]) => h('li', {}, h('span', {}, h('b', {}, k), ` ${text}.`), meter(s, bandWord(s))))))]; }, 'stack');
    return h('div', { class: 'stack' },
      h('section', { class: 'card lu-end' }, art('yin-yang', 'wm'), h('h2', {}, `Lời kết cho ${p.name || 'bạn'}`), end.map((x) => h('p', {}, x)), h('div', { class: 'row' }, btn('Sửa ngày giờ, nơi sinh', Fate.editProfile, { ico: 'edit', kind: 'small' }), miss.length ? h('span', { class: 'muted' }, `Thêm ${miss.join(' và ')} để luận kỹ hơn.`) : null)),
      h('section', { class: `card lu-day b${day.band}` }, art('sun-horizon', 'wm'), h('h2', {}, day.title), day.lines.map((x) => h('p', {}, x)), h('div', { class: 'lu-do' }, h('span', {}, h('b', {}, 'Giờ đẹp: '), day.best), h('span', {}, h('b', {}, 'Nên: '), day.todo.join('; ')), day.avoid.length ? h('span', {}, h('b', {}, 'Tránh: '), day.avoid.join('; ')) : null, day.retro.length ? h('span', {}, h('b', {}, 'Nghịch hành: '), day.retro.map((b) => Astro.BODIES[b][0]).join(', ')) : null)),
      h('section', { class: 'card stack' }, h('h2', {}, 'Hỏi một việc'), askBox),
      h('section', { class: 'card stack' }, h('h2', {}, 'Các hệ cùng nói gì về bạn'), h('ul', { class: 'lu-traits' }, Luan.traits(c).map((x) => h('li', { class: `n${x.by.length}` }, h('b', {}, x.name), h('small', {}, x.by.join(', ')))))),
      h('div', { class: 'lu-themes' }, ts.map((x) => h('section', { class: 'card lu-card' }, h('header', {}, h('i', {}, x.icon), h('h2', {}, x.name), tag(x.band, x.label)), h('p', { class: 'lu-final' }, x.end), h('p', { class: 'muted' }, x.meet),
        h('details', {}, h('summary', {}, 'Từng hệ nói gì'), x.rows.map((r) => h('div', { class: 'lu-row' }, h('div', {}, h('b', {}, r.sys), h('small', { class: 'muted' }, r.at), meter(r.s, bandWord(r.s))), h('p', {}, r.t))))))),
      h('div', { class: 'd-two' }, h('section', { class: 'card stack' }, h('h2', {}, 'Mười năm tới'), yBox), h('section', { class: 'card stack' }, h('h2', {}, 'Mười hai tháng tới'), mBox)),
      h('p', { class: 'muted' }, 'Vị trí sao, trụ và cung được tính chính xác. Mức thuận hay cẩn thận là so với mặt bằng chung của nhiều lá số. Lời luận theo sách cổ và chiêm tinh truyền thống, chưa có bằng chứng khoa học là dự đoán được tương lai. Dùng để soi mình, đừng thay bác sĩ, luật sư hay lời khuyên tài chính.'));
  };

  /* ---------- Bản đồ sao ---------- */
  function wheel(a) {
    const NS = 'http://www.w3.org/2000/svg', el = (t, at, text) => { const e = document.createElementNS(NS, t); Object.entries(at).forEach(([k, v]) => e.setAttribute(k, v)); if (text != null) e.textContent = text; return e; };
    const base = a.cusps ? a.pos.Asc.lon : 0, xy = (l, r) => { const k = (180 - (l - base)) * Math.PI / 180; return [250 + r * Math.cos(k), 250 + r * Math.sin(k)]; }, f = (v) => v.toFixed(1);
    const s = el('svg', { viewBox: '0 0 500 500', class: 'na-wheel', role: 'img', 'aria-label': 'Bản đồ sao lúc sinh' });
    for (let i = 0; i < 12; i++) { const [x1, y1] = xy(i * 30, 240), [x2, y2] = xy(i * 30 + 30, 240), [x3, y3] = xy(i * 30 + 30, 200), [x4, y4] = xy(i * 30, 200); s.append(el('path', { d: `M${f(x1)},${f(y1)}A240,240 0 0 0 ${f(x2)},${f(y2)}L${f(x3)},${f(y3)}A200,200 0 0 1 ${f(x4)},${f(y4)}Z`, class: `el${i % 4}` })); const [tx, ty] = xy(i * 30 + 15, 220); s.append(el('text', { x: f(tx), y: f(ty), class: 'sg' }, Astro.MARK[i])); }
    s.append(el('circle', { cx: 250, cy: 250, r: 120, class: 'ring' }));
    if (a.cusps) a.cusps.forEach((l, i) => { const [x1, y1] = xy(l, 200), [x2, y2] = xy(l, 120); s.append(el('line', { x1: f(x1), y1: f(y1), x2: f(x2), y2: f(y2), class: i % 3 ? 'cusp' : 'axis' })); const w = (((a.cusps[(i + 1) % 12] - l) % 360) + 360) % 360, [tx, ty] = xy(l + w / 2, 132); s.append(el('text', { x: f(tx), y: f(ty), class: 'hn' }, i + 1)); });
    a.aspects.filter((x) => x.tone && !['Asc', 'MC'].includes(x.a) && !['Asc', 'MC'].includes(x.b)).slice(0, 16).forEach((x) => { const [x1, y1] = xy(a.pos[x.a].lon, 118), [x2, y2] = xy(a.pos[x.b].lon, 118); s.append(el('line', { x1: f(x1), y1: f(y1), x2: f(x2), y2: f(y2), class: x.tone > 0 ? 'soft' : 'hard' })); });
    let last = -99; const ps = [...Astro.PLANETS, 'Node'].map((k) => a.pos[k]).sort((x, y) => x.lon - y.lon); ps.forEach((q, i) => { let l = q.lon; if (l - last < 10 && i) l = last + 10; last = l; const [x, y] = xy(l, 176), [dx, dy] = xy(q.lon, 198), [ex, ey] = xy(q.lon, 192); s.append(el('line', { x1: f(dx), y1: f(dy), x2: f(ex), y2: f(ey), class: 'axis' }), el('text', { x: f(x), y: f(y), class: 'pl' }, `${Astro.BODIES[q.id][1]}\ufe0e`)); const [nx, ny] = xy(l, 153); s.append(el('text', { x: f(nx), y: f(ny), class: 'dg' }, `${Math.floor(q.deg)}°${q.retro ? 'R' : ''}`)); });
    return s;
  }
  PAGES.natal = () => {
    const p = peek('profile'), a = Astro.chart(p);
    if (!a) return need('Nhập ngày giờ và nơi sinh để vẽ bản đồ sao phương Tây.');
    const t = today(), ts = Astro.transits(a, t.y, t.m, t.d).slice(0, 7), at = (q) => `${Astro.SIGNS[q.sign]} ${Math.floor(q.deg)}°${q.retro ? ', nghịch hành' : ''}`, TEN = { Sun: 'cốt lõi', Moon: 'cảm xúc', Asc: 'vẻ ngoài', Mercury: 'cách nghĩ', Venus: 'cách yêu', Mars: 'cách làm' };
    const total = sum(a.el), names = ['Lửa', 'Đất', 'Khí', 'Nước'], ES = ['Hoả', 'Thổ', 'Kim, Mộc', 'Thuỷ'];
    return h('div', { class: 'stack' },
      a.place ? null : h('section', { class: 'card fate-ask' }, h('p', {}, a.known ? 'Thêm nơi sinh để có cung mọc và 12 nhà.' : 'Thêm giờ sinh và nơi sinh để có cung mọc và 12 nhà.'), btn('Bổ sung', Fate.editProfile, { kind: 'primary' })),
      h('div', { class: 'na-top' }, h('section', { class: 'card' }, wheel(a)),
        h('section', { class: 'card stack' }, h('h2', {}, 'Vị trí lúc sinh'), h('ul', { class: 'na-list' }, [...Astro.PLANETS, 'Node', ...(a.cusps ? ['Asc', 'MC'] : [])].map((k) => h('li', {}, h('i', {}, `${Astro.BODIES[k][1]}\ufe0e`), h('b', {}, Astro.BODIES[k][0]), h('span', { class: 'num' }, at(a.pos[k])), h('small', { class: 'muted' }, a.pos[k].house && k !== 'Asc' && k !== 'MC' ? `nhà ${a.pos[k].house}` : '')))),
          !a.moonSure ? h('p', { class: 'muted' }, 'Chưa có giờ sinh, mà hôm đó Mặt Trăng đổi cung, nên cung Mặt Trăng có thể lệch một cung.') : a.cusps && !a.exact ? h('p', { class: 'muted' }, 'Giờ sinh đang lấy giữa canh giờ, cung mọc có thể lệch một cung. Điền giờ đúng tới phút để chính xác.') : null)),
      h('div', { class: 'lu-themes' }, ['Sun', 'Moon', ...(a.cusps ? ['Asc'] : []), 'Mercury', 'Venus', 'Mars'].map((k) => h('section', { class: 'card lu-card' }, h('header', {}, h('i', { class: 'na-mark' }, Astro.MARK[a.pos[k].sign]), h('h2', {}, `${Astro.BODIES[k][0]} ${Astro.SIGNS[a.pos[k].sign]}`)), h('small', { class: 'muted' }, `Nói về ${TEN[k]}${a.pos[k].house && k !== 'Asc' ? `, sống ở nhà ${a.pos[k].house}: ${Luan.HOUSE[a.pos[k].house]}` : ''}`), h('p', {}, Luan.SIGN[a.pos[k].sign][Luan.ROLE[k]])))),
      h('div', { class: 'd-two' },
        h('section', { class: 'card stack' }, h('h2', {}, 'Góc chiếu mạnh nhất'), h('ul', { class: 'd-notes' }, a.aspects.slice(0, 8).map((x) => h('li', { class: x.tone > 0 ? 'up' : x.tone < 0 ? 'down' : '' }, h('b', {}, `${Astro.BODIES[x.a][0]} ${x.name} ${Astro.BODIES[x.b][0]}`), `, lệch ${x.orb.toFixed(1).replace('.', ',')}°. ${x.tone > 0 ? 'Hai phần này đỡ nhau, đến tự nhiên.' : x.tone < 0 ? 'Hai phần này giằng nhau, chỗ để rèn.' : 'Hai phần này hoà làm một.'}`)))),
        h('section', { class: 'card stack' }, h('h2', {}, 'Trời hôm nay với bạn'), ts.length ? h('ul', { class: 'd-notes' }, ts.map((x) => h('li', { class: x.tone > 0 ? 'up' : 'down' }, `${Luan.say(x)}.`))) : h('p', { class: 'muted' }, 'Không có hành tinh nào chạm mạnh.'),
          h('h3', {}, 'Nguyên tố'), h('div', { class: 'fate-hanh' }, names.map((n, i) => [h('span', {}, n), h('div', { class: `bar w${i}` }, h('i', { style: { width: `${a.el[i] / total * 100}%` } })), h('span', { class: 'num' }, `${Math.round(a.el[i] / total * 100)}%`)])), h('p', { class: 'muted' }, `Gần với ngũ hành: ${names.map((n, i) => `${n} như ${ES[i]}`).join(', ')}.`))),
      h('p', { class: 'muted' }, 'Hoàng đạo nhiệt đới, hệ nhà Placidus. Vị trí hành tinh tính bằng thư viện mở Astronomy Engine ngay trên máy này.'));
  };

  /* ---------- Xem ngày cho một việc, đặt ở trang Lịch Hoàng Đạo ---------- */
  const DEEDS = { open: 'Khai trương, đăng bài', sign: 'Ký kết', wed: 'Cưới hỏi', travel: 'Đi xa', move: 'Chuyển nhà', money: 'Chuyện tiền', study: 'Thi, học', social: 'Hẹn gặp', create: 'Sáng tạo', clean: 'Dọn, cắt bỏ' };
  let deed = 'open';
  Fate.picker = () => { const box = live(() => { const c = Luan.charts(peek('profile')), t = today(), xs = Array.from({ length: 60 }, (_, i) => { const n = new Date(t.y, t.m - 1, t.d + i), y = n.getFullYear(), m = n.getMonth() + 1, d = n.getDate(), x = Almanac.day(y, m, d, c?.b || null), mo = Astro.moon(y, m, d); let s = x.score; const why = [];
      if (x.no.includes(deed)) return null; if (x.yes.includes(deed)) { s += 3; why.push(`trực ${x.truc} hợp việc này`); } if (x.good) why.push(`hoàng đạo ${x.god}`);
      if (['open', 'wed', 'move', 'money', 'create'].includes(deed) && mo.angle < 180) { s += 0.7; why.push('trăng đang lên'); } if (deed === 'clean' && mo.angle > 180) { s += 0.8; why.push('trăng đang tàn'); }
      if (['sign', 'open', 'travel', 'study'].includes(deed) && Astro.diff(Astro.sky(y, m, d).Mercury, Astro.sky(...((q) => [q.getFullYear(), q.getMonth() + 1, q.getDate()])(new Date(y, m - 1, d - 1))).Mercury) < 0) { s -= 1; why.push('Sao Thuỷ nghịch hành, đọc kỹ giấy tờ'); }
      if (c) { const v = Luan.flow(Astro.transits(c.a, y, m, d, ['Sun', 'Venus', 'Mars', 'Jupiter', 'Saturn']).slice(0, 4)); s += v * 0.6; if (v > 0.7) why.push('trời thuận với lá số bạn'); }
      return { y, m, d, s, x, why }; }).filter(Boolean).sort((a, b) => b.s - a.s).slice(0, 6);
    return [h('div', { class: 'pick wrap', role: 'group', 'aria-label': 'Việc cần chọn ngày' }, Object.entries(DEEDS).map(([k, n]) => h('button', { type: 'button', 'aria-pressed': String(k === deed), onclick: () => { deed = k; box.refresh(); } }, n))),
      h('div', { class: 'lu-days' }, xs.map((q) => h('button', { type: 'button', onclick: () => Fate.openDay(q.y, q.m, q.d) }, h('b', { class: 'num' }, `${DOW[dow(q.y, q.m, q.d)]} ${q.d}/${q.m}`), h('small', { class: 'muted' }, `âm ${q.x.lunar.d}/${q.x.lunar.m}, ngày ${q.x.day}`), h('span', {}, q.why.slice(0, 3).join(', ') || q.x.label))))]; }, 'stack');
    return h('section', { class: 'card stack' }, h('h2', {}, 'Chọn ngày cho một việc'), h('p', { class: 'muted' }, 'Sáu ngày hợp nhất trong 60 ngày tới, xét cả lịch hoàng đạo, lá số của bạn, tuần trăng và Sao Thuỷ.'), box); };
}
