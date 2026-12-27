/* Lịch Hoàng Đạo và Tarot mỗi ngày */
'use strict';
const Fate = (() => {
  const SIGN = { 2: '++', 1: '+', 0: '·', '-1': '−', '-2': '−−' };
  const DAYNAMES = ['Chủ nhật', 'Thứ hai', 'Thứ ba', 'Thứ tư', 'Thứ năm', 'Thứ sáu', 'Thứ bảy'];
  const chart = () => Almanac.chart(peek('profile'));
  const day = (y, m, d, c = chart()) => Almanac.day(y, m, d, c);
  const lunarText = (l) => `${l.d}/${l.m}${l.leap ? ' nhuận' : ''}`;
  const lv = (x) => `fate-l${x.level < 0 ? `m${-x.level}` : x.level}`;
  const badge = (x) => h('span', { class: `fate-badge ${lv(x)}` }, x.label);
  const range = (t) => `${t.from}h-${t.to}h`;

  const palaceOf = (al) => { const t = peek('tuvi'); return t && t.palaces.find((p) => p.chi === Almanac.dayPalace(t, al)); };

  /* Nội dung chi tiết một ngày, dùng ở trang lịch và trong dialog của New Month Things */
  function detail(y, m, d) {
    const x = day(y, m, d), good = x.hours.filter((t) => t.good), mine = !!x.theme, tv = palaceOf(x.lunar);
    return h('div', { class: 'fate-detail' },
      h('div', { class: 'row' }, badge(x), h('span', { class: 'muted' }, `Âm lịch ${lunarText(x.lunar)} năm ${x.lunarYear}`)),
      h('p', {}, `Ngày ${x.day}, tháng ${x.month}. ${x.good ? 'Hoàng đạo' : 'Hắc đạo'} ${x.god}, trực ${x.truc}, tiết ${x.term}.`),
      mine && h('p', {}, 'Chủ đề với bạn: ', h('strong', {}, x.theme.text), ` (${x.theme.god}).`),
      tv && h('p', {}, 'Tử vi, nhật hạn ở cung ', h('strong', {}, tv.name), ` (${tv.area}). ${tv.tip}`),
      h('div', { class: 'fate-do' },
        h('div', {}, h('h3', {}, 'Nên làm'), h('ul', {}, x.todo.map((t) => h('li', {}, icon('check'), t)))),
        h('div', { class: 'fate-no' }, h('h3', {}, 'Nên tránh'), x.avoid.length ? h('ul', {}, x.avoid.map((t) => h('li', {}, icon('close'), t))) : h('p', { class: 'muted' }, 'Không có gì đặc biệt.'))),
      h('div', {}, h('h3', {}, 'Giờ hoàng đạo'), h('ul', { class: 'fate-hours' }, good.map((t) => h('li', { class: t.own > 0 ? 'own' : t.own < 0 ? 'off' : '' }, h('b', {}, t.chi), ` ${range(t)}`, t.own > 0 ? h('small', {}, 'hợp bạn') : t.own < 0 ? h('small', {}, 'xung bạn') : null)))),
      h('details', {}, h('summary', {}, 'Vì sao xếp mức này'), h('ul', { class: 'fate-why' }, x.reasons.map(([p, t]) => h('li', {}, h('b', { class: 'num' }, `${p > 0 ? '+' : '−'}${String(Math.abs(p)).replace('.', ',')}`), t)))));
  }
  const openDay = (y, m, d) => dialog(`${DAYNAMES[dow(y, m, d)]}, ${d}/${m}/${y}`, detail(y, m, d));
  /* Nhãn nhỏ trong từng ô ngày của New Month Things */
  const chip = (y, m, d, c) => {
    const x = day(y, m, d, c);
    return h('button', { type: 'button', class: `fate-chip ${lv(x)}`, 'aria-label': `Lịch hoàng đạo ${d}/${m}: ${x.label}, âm lịch ${lunarText(x.lunar)}`, 'data-tip': `Nên: ${x.todo.slice(0, 2).join('; ')}\nTránh: ${x.avoid.slice(0, 2).join('; ') || 'không có'}`,
      onclick: () => openDay(y, m, d) }, h('span', { class: 'num' }, lunarText(x.lunar).replace(' nhuận', 'n')), h('b', {}, x.label));
  };

  /* ---------- Lá số ---------- */
  const HOURS = [['', 'Không nhớ'], ['0', 'Tý (0h-1h)'], ...Almanac.CHI.slice(1).map((c, i) => [String(i * 2 + 2), `${c} (${i * 2 + 1}h-${i * 2 + 3}h)`]), ['23', 'Tý (23h-24h)']];
  function editProfile() {
    const p = peek('profile') || {};
    const name = h('input', { type: 'text', value: p.name || '', autocomplete: 'off' });
    const birth = h('input', { type: 'date', value: p.birth || '', min: '1900-01-01', max: iso(today().y, today().m, today().d) });
    const cur = p.hour == null ? '' : p.hour === 23 || p.hour === 0 ? String(p.hour) : String(Math.floor((p.hour + 1) / 2) * 2);
    const hour = h('select', {}, HOURS.map(([v, t]) => h('option', { value: v, selected: v === cur }, t)));
    const gender = h('select', {}, [['', 'Chưa chọn'], ['nam', 'Nam'], ['nữ', 'Nữ']].map(([v, t]) => h('option', { value: v, selected: v === (p.gender || '') }, t)));
    const field = (label, el) => h('label', { class: 'fate-field' }, h('span', {}, label), el);
    const d = dialog('Ngày giờ sinh', field('Tên', name), field('Ngày sinh (dương lịch)', birth), field('Giờ sinh', hour), field('Giới tính (để tính đại vận)', gender), h('p', { class: 'muted' }, 'Chỉ lưu trên máy này.'),
      h('footer', {}, btn('Huỷ', () => d.close()), btn('Lưu', () => {
        if (!birth.value || !birth.validity.valid) { toast('Ngày sinh chưa đúng.'); birth.focus(); return; }
        const doc = get('profile');
        Object.assign(doc, { name: name.value.trim(), birth: birth.value, hour: hour.value === '' ? null : Number(hour.value), gender: gender.value || null });
        save('profile'); d.close(); render();
      }, { kind: 'primary' })));
  }
  function chartCard(c) {
    const { CAN, CHI, HANH } = Almanac, p = peek('profile');
    if (!c) return h('section', { class: 'card fate-ask' }, h('p', {}, 'Nhập ngày giờ sinh để lịch xét thêm phần hợp với riêng bạn.'), btn('Nhập ngày sinh', editProfile, { kind: 'primary' }));
    const me = c.pillars.day, names = { hour: 'Giờ', day: 'Ngày', month: 'Tháng', year: 'Năm' };
    const pick = (v) => HANH.filter((_, i) => c.fit[i] === v).join(', ') || 'không có';
    const [y, m, d] = p.birth.split('-').map(Number);
    return h('section', { class: 'card fate-chart' },
      h('header', { class: 'row' }, h('h2', {}, `Tứ trụ${p.name ? ` của ${p.name}` : ''}`), iconBtn('edit', 'Sửa ngày giờ sinh', editProfile)),
      h('div', { class: 'stack' }, h('div', { class: 'fate-pillars' }, ['hour', 'day', 'month', 'year'].map((k) => h('div', { class: k === 'day' ? 'me' : '' }, h('span', {}, names[k]),
        c.pillars[k] ? [h('strong', {}, CAN[c.pillars[k].can]), h('strong', {}, CHI[c.pillars[k].chi])] : h('small', {}, 'chưa rõ')))),
      h('p', {}, `Sinh ${d}/${m}/${y}. Nhật chủ `, h('strong', {}, `${CAN[me.can]} ${HANH[c.me]}`), `, thân ${c.level}. Ngày thuộc hành `, h('strong', {}, pick(1)), ' được cộng điểm, hành ', h('strong', {}, pick(-1)), ' bị trừ.'),
      c.season != null && h('p', { class: 'muted' }, c.season === 1 ? 'Bạn sinh mùa đông, lá số lạnh nên cần thêm Hoả để ấm.' : 'Bạn sinh mùa hè, lá số nóng nên cần thêm Thuỷ để mát.')),
      h('div', { class: 'fate-hanh' }, HANH.map((n, i) => [h('span', {}, n), progress(c.elements[i], 100, { label: `Hành ${n}` }), h('span', { class: 'num' }, `${c.elements[i]}%`)])));
  }

  /* ---------- Đại vận ---------- */
  function luckCard() {
    const { CAN, CHI } = Almanac, list = Almanac.luck(peek('profile') || {}), now = new Date();
    if (!list) return null;
    const cur = list.find((v) => now >= v.from && now < v.to), my = (x) => `${x.getMonth() + 1}/${x.getFullYear()}`;
    const fit = (v) => (v.fit > 0 ? 'thuận' : v.fit < 0 ? 'nhiều thử thách' : 'trung bình');
    return h('section', { class: 'card stack' }, h('h2', {}, 'Đại vận theo tứ trụ'),
      cur && h('p', {}, 'Bạn đang ở vận ', h('strong', {}, `${CAN[cur.can]} ${CHI[cur.chi]}`), ` (${my(cur.from)} tới ${my(cur.to)}): ${cur.theme}. Hành ${[...new Set(cur.hanh)].join(' và ')}, mức ${fit(cur)}.`),
      h('ol', { class: 'fate-luck' }, list.map((v) => h('li', { class: v === cur ? 'now' : '', 'aria-current': v === cur ? 'true' : null }, h('strong', {}, `${CAN[v.can]} ${CHI[v.chi]}`), h('span', { class: 'num' }, `${v.from.getFullYear()}-${v.to.getFullYear()}`), h('small', {}, v.god), h('small', {}, fit(v))))));
  }

  /* ---------- Lá số tử vi ---------- */
  const SPOT = { 5: [1, 1], 6: [1, 2], 7: [1, 3], 8: [1, 4], 4: [2, 1], 9: [2, 4], 3: [3, 1], 10: [3, 4], 2: [4, 1], 1: [4, 2], 0: [4, 3], 11: [4, 4] };
  function tuviCard() {
    const t = peek('tuvi'), birth = peek('profile')?.birth;
    if (!t) return null;
    const { CHI } = Almanac, n = today(), al = Almanac.lunar(n.d, n.m, n.y), dayAt = Almanac.dayPalace(t, al);
    const age = birth ? al.y - Almanac.lunar(...birth.split('-').map(Number).reverse()).y + 1 : null;   // tuổi âm
    const era = age == null ? null : t.palaces.find((p) => age >= p.age && age < p.age + 10);
    const cut = (p) => [t.triet?.includes(p.chi) && 'Triệt', t.tuan?.includes(p.chi) && 'Tuần'].filter(Boolean);
    const open = (p) => dialog(`Cung ${p.name}, ${p.can} ${CHI[p.chi]}`, h('p', { class: 'muted' }, `Nói về ${p.area}. Đại hạn ${p.age}-${p.age + 9} tuổi.`), h('p', {}, p.note), h('p', {}, h('b', {}, 'Ngày vào cung này: '), p.tip),
      h('dl', { class: 'tuvi-stars' }, [['Chính tinh', p.main.length ? p.main : ['Vô chính diệu']], ['Sao tốt', p.good], ['Sao xấu', p.bad], [`Sao lưu ${t.yearView}`, p.year], ['Án ngữ', cut(p)]].filter(([, v]) => v.length).map(([k, v]) => [h('dt', {}, k), h('dd', {}, v.join(', '))])));
    return h('section', { class: 'card stack' }, h('h2', {}, 'Lá số tử vi'),
      h('div', { class: 'tuvi-grid' },
        h('div', { class: 'tuvi-mid' }, h('strong', {}, peek('profile')?.name || ''), h('span', {}, `${t.amduong}, mệnh ${t.menh}, ${t.cuc}`), h('span', {}, `Thân cư ${t.than}. Chủ mệnh ${t.chumenh}, chủ thân ${t.chuthan}`), h('span', {}, `Cách cục ${t.cach}`),
          era && h('p', {}, `Đại hạn hiện tại (${era.age}-${era.age + 9} tuổi âm) ở cung `, h('b', {}, era.name), '. Hôm nay nhật hạn ở cung ', h('b', {}, t.palaces.find((p) => p.chi === dayAt).name), '.')),
        t.palaces.map((p) => h('button', { type: 'button', class: `tuvi-cung${p.chi === dayAt ? ' day' : ''}${p === era ? ' era' : ''}`, style: { '--r': SPOT[p.chi][0], '--c': SPOT[p.chi][1] }, onclick: () => open(p) },
          h('span', { class: 'tuvi-top' }, h('small', {}, CHI[p.chi]), h('small', { class: 'num' }, p.age)), h('b', {}, p.name), h('span', { class: 'tuvi-main' }, p.main.length ? p.main.join(', ') : 'Vô chính diệu'),
          h('span', { class: 'tuvi-tags' }, p.chi === dayAt && h('em', {}, 'Hôm nay'), p === era && h('em', {}, 'Đại hạn'), p.name === t.than && h('em', {}, 'Thân'), cut(p).map((k) => h('em', { class: 'cut' }, k)))))),
      h('p', { class: 'muted' }, 'Bấm vào một cung để xem các sao và lời luận ngắn. (M) miếu, (V) vượng, (Đ) đắc, (H) hãm.'));
  }

  /* ---------- Trang Lịch Hoàng Đạo ---------- */
  let sel = null;
  PAGES.almanac = () => {
    const { y, m } = ui, c = chart(), t = today();
    if (!sel || sel.y !== y || sel.m !== m) sel = { y, m, d: t.y === y && t.m === m ? t.d : 1 };
    const side = live(() => [h('h2', {}, `${DAYNAMES[dow(y, m, sel.d)]}, ${sel.d}/${m}`), detail(y, m, sel.d)], 'card fate-side');
    const cells = Array.from({ length: daysIn(y, m) }, (_, i) => {
      const d = i + 1, x = day(y, m, d, c);
      return h('button', { type: 'button', class: `fate-day ${lv(x)}${isToday(y, m, d) ? ' today' : ''}`, 'aria-pressed': String(sel.d === d), 'aria-label': `${d}/${m}, âm lịch ${lunarText(x.lunar)}, ngày ${x.day}, ${x.good ? 'hoàng đạo' : 'hắc đạo'}, ${x.label}`,
        onclick: () => {
          cells[sel.d - 1].setAttribute('aria-pressed', 'false');
          sel.d = d; cells[i].setAttribute('aria-pressed', 'true'); side.refresh();
          if (innerWidth <= 1100) side.scrollIntoView({ block: 'nearest' });
        } },
      h('span', { class: 'fate-top' }, h('strong', {}, d), h('small', { class: 'num' }, x.lunar.d === 1 || d === 1 ? lunarText(x.lunar) : x.lunar.d)),
      h('span', { class: 'fate-cc' }, x.day), h('span', { class: 'fate-lb' }, h('i', { class: x.good ? 'hd' : '', 'aria-hidden': 'true' }), h('b', {}, x.label)), h('span', { class: 'fate-sg', 'aria-hidden': 'true' }, SIGN[x.level]));
    });
    return h('div', { class: 'stack' },
      h('div', { class: 'fate-layout' },
        h('div', {}, h('div', { class: 'fate-grid' }, [1, 2, 3, 4, 5, 6, 0].map((w) => h('div', { class: 'month-dow', 'aria-hidden': 'true' }, DOW[w])),
          Array.from({ length: (dow(y, m, 1) + 6) % 7 }, () => h('div')), cells),
        h('p', { class: 'fate-key muted' }, h('i', { class: 'hd' }), 'hoàng đạo', h('i'), 'hắc đạo. Số nhỏ là ngày âm lịch.')),
        side),
      chartCard(c), luckCard(), tuviCard(),
      h('p', { class: 'muted' }, 'Lịch theo phong tục, xem cho vui và tham khảo. Đừng hoãn khám bệnh hay việc gấp vì ngày xấu.'));
  };

  /* ---------- Tarot ---------- */
  const face = (i, rev, small) => h('img', { class: `tarot-card${rev ? ' rev' : ''}${small ? ' small' : ''}`, src: Tarot.card(i).img, alt: `${Tarot.card(i).en}${rev ? ', lá ngược' : ''}`, width: 500, height: 863 });
  const drawnOn = (y, m, d) => peek(`tarot/${y}`)?.draws?.[`${m}-${d}`];
  function reading(y, m, d, onnote) {
    const r = drawnOn(y, m, d), k = Tarot.card(r.card), [key, text] = r.rev ? k.down : k.up;
    return h('div', { class: 'tarot-read' }, face(r.card, r.rev),
      h('div', { class: 'stack' }, h('div', {}, h('h2', {}, k.en), h('p', { class: 'muted' }, `${k.vi}, ${r.rev ? 'lá ngược' : 'lá xuôi'}`)),
        h('p', { class: 'tarot-key' }, key), h('p', { class: 'tarot-msg' }, text),
        h('label', { class: 'fate-field' }, h('span', {}, 'Cảm nhận của bạn'), autoText(r.note, (v) => { const doc = get(`tarot/${y}`); doc.draws[`${m}-${d}`].note = v; save(`tarot/${y}`); onnote?.(); }, { label: 'Cảm nhận của bạn', placeholder: 'Lá này nhắc bạn nhớ tới chuyện gì?' }))));
  }
  PAGES.tarot = () => {
    const { y, m } = ui, t = today();
    const past = Array.from({ length: daysIn(y, m) }, (_, i) => i + 1).filter((d) => drawnOn(y, m, d)).reverse();
    const pick = () => {
      if (drawnOn(t.y, t.m, t.d)) { render(); return; }
      const doc = get(`tarot/${t.y}`, () => ({ draws: {} }));
      (doc.draws ??= {})[`${t.m}-${t.d}`] = { ...Tarot.draw(), note: '' };
      save(`tarot/${t.y}`); render();
      document.querySelector('.tarot-today .tarot-card')?.classList.add('flip');
    };
    return h('div', { class: 'stack' },
      h('section', { class: 'card tarot-today' }, drawnOn(t.y, t.m, t.d) ? [h('h3', {}, `Lá của hôm nay, ${t.d}/${t.m}`), reading(t.y, t.m, t.d)]
        : [h('h2', {}, 'Rút lá cho hôm nay'), h('p', { class: 'muted' }, 'Nghĩ về ngày của bạn rồi chọn một lá. Mỗi ngày chỉ rút một lần.'),
          h('div', { class: 'tarot-fan' }, Array.from({ length: 7 }, (_, i) => h('button', { type: 'button', class: 'tarot-back', style: { '--i': i - 3 }, 'aria-label': `Chọn lá úp thứ ${i + 1}`, onclick: pick }, icon('star'))))]),
      h('h2', {}, `Các lá đã rút trong tháng ${m}`),
      past.length ? h('div', { class: 'tarot-past' }, past.map((d) => { const r = drawnOn(y, m, d);
        return h('button', { type: 'button', 'aria-label': `Xem lá ngày ${d}/${m}: ${Tarot.card(r.card).en}`, onclick: () => { const dlg = dialog(`Lá ngày ${d}/${m}/${y}`, reading(y, m, d)); dlg.classList.add('tarot-dlg'); growAll(dlg); } }, face(r.card, r.rev, true), h('span', { class: 'num' }, `${d}/${m}`), h('small', { class: 'muted' }, Tarot.card(r.card).en)); }))
        : h('p', { class: 'empty' }, 'Tháng này chưa rút lá nào.'));
  };

  /* ---------- Dải trên trang Home ---------- */
  function homeStrip() {
    const { y, m, d } = today(), x = day(y, m, d), r = drawnOn(y, m, d), k = r && Tarot.card(r.card);
    const open = (sec) => h('a', { href: `#/${sec}`, 'aria-label': `Mở ${SECTIONS[sec][0]}`, onclick: () => { ui.y = y; ui.m = m; saveUi(); } }, r || sec === 'almanac' ? 'Mở' : 'Rút lá', icon('right'));
    return h('div', { class: 'home-fate' },
      h('section', { class: 'home-panel', style: { '--h': hueOf('almanac') } }, h('header', {}, h('h2', {}, 'Hôm nay ngày gì'), open('almanac')),
        h('div', { class: 'row' }, badge(x), h('span', { class: 'muted' }, `Âm lịch ${lunarText(x.lunar)}, ngày ${x.day}`)),
        h('p', {}, h('b', {}, 'Nên: '), x.todo.slice(0, 3).join('; ')), x.avoid.length ? h('p', {}, h('b', {}, 'Tránh: '), x.avoid.slice(0, 3).join('; ')) : null),
      h('section', { class: 'home-panel', style: { '--h': hueOf('tarot') } }, h('header', {}, h('h2', {}, 'Tarot hôm nay'), open('tarot')),
        k ? h('div', { class: 'tarot-mini' }, face(r.card, r.rev, true), h('div', {}, h('strong', {}, `${k.en}${r.rev ? ' (ngược)' : ''}`), h('p', {}, (r.rev ? k.down : k.up)[1]))) : h('p', { class: 'muted' }, 'Bạn chưa rút lá cho hôm nay.')));
  }
  return { chart, chip, homeStrip };
})();
