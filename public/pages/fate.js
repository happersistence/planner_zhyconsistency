/* Lịch Hoàng Đạo, hồ sơ ngày sinh, dải Hoàng đạo và Tarot ở Home */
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

  const palaceOf = (al) => { const t = TuVi.chart(peek('profile')); return t && t.at(Almanac.dayPalace(t, al)); };

  /* Nội dung chi tiết một ngày, dùng ở trang lịch và trong dialog của New Month Things */
  function detail(y, m, d) {
    const x = day(y, m, d), good = x.hours.filter((t) => t.good), mine = !!x.theme, tv = palaceOf(x.lunar);
    return h('div', { class: 'fate-detail' },
      h('div', { class: 'row' }, badge(x), h('span', { class: 'muted' }, `Âm lịch ${lunarText(x.lunar)} năm ${x.lunarYear}`)),
      h('p', {}, `Ngày ${x.day}, tháng ${x.month}. ${x.good ? 'Hoàng đạo' : 'Hắc đạo'} ${x.god}, trực ${x.truc}, tiết ${x.term}.`),
      mine && h('p', {}, 'Chủ đề với bạn: ', h('strong', {}, x.theme.text), ` (${x.theme.god}).`),
      tv && h('p', {}, 'Tử vi, nhật hạn ở cung ', h('strong', {}, tv.name), ` (${TuVi.AREA[tv.name]}). ${TuVi.TIP[tv.name]}`),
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
    const time = h('input', { type: 'time', value: p.time || '', onchange: () => { if (!time.value) return; const n = Number(time.value.slice(0, 2)); hour.value = n === 23 || n === 0 ? String(n) : String(Math.floor((n + 1) / 2) * 2); } });
    hour.addEventListener('change', () => { time.value = ''; });
    const place = h('select', {}, [['', 'Chưa chọn'], ...Object.keys(Astro.PLACES).map((k) => [k, k])].map(([v, t]) => h('option', { value: v, selected: v === (p.place || '') }, t)));
    const field = (label, el) => h('label', { class: 'fate-field' }, h('span', {}, label), el);
    const d = dialog('Ngày giờ sinh', field('Tên', name), field('Ngày sinh (dương lịch)', birth), field('Giờ sinh đúng tới phút (nếu nhớ)', time), field('Hoặc chọn canh giờ', hour), field('Nơi sinh (cho bản đồ sao)', place), field('Giới tính (để lập lá số)', gender), h('p', { class: 'muted' }, 'Chỉ lưu trên máy này.'),
      h('footer', {}, btn('Huỷ', () => d.close()), btn('Lưu', () => {
        if (!birth.value || !birth.validity.valid) { toast('Ngày sinh chưa đúng.'); birth.focus(); return; }
        const doc = get('profile');
        Object.assign(doc, { name: name.value.trim(), birth: birth.value, time: time.value || null, place: place.value || null, hour: time.value ? Number(time.value.slice(0, 2)) : hour.value === '' ? null : Number(hour.value), gender: gender.value || null });
        save('profile'); d.close(); render();
      }, { kind: 'primary' })));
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
      Fate.picker(),
      c ? null : h('section', { class: 'card fate-ask' }, h('p', {}, 'Nhập ngày giờ sinh để lịch xét thêm phần hợp với riêng bạn, rồi xem được lá số Tử vi và Tứ trụ.'), btn('Nhập ngày sinh', editProfile, { kind: 'primary' })),
      h('p', { class: 'muted' }, 'Lịch theo phong tục, xem cho vui và tham khảo. Đừng hoãn khám bệnh hay việc gấp vì ngày xấu.'));
  };

  /* ---------- Dải trên trang Home ---------- */
  /* Ba khung ở Tổng quan; luan null khi chưa có ngày sinh */
  function homePanels() {
    const { face, drawnOn } = TarotPage;
    const { y, m, d } = today(), x = day(y, m, d), r = drawnOn(y, m, d), k = r && Tarot.card(r.card);
    const open = (sec) => h('a', { href: `#/${sec}`, 'aria-label': `Mở ${SECTIONS[sec][0]}`, onclick: () => { ui.y = y; ui.m = m; saveUi(); } }, r || sec === 'almanac' ? 'Mở' : 'Rút lá', icon('right'));
    const lc = Luan.charts(peek('profile')), now = lc && Luan.today(lc, y, m, d);
    return {
      luan: now ? h('section', { class: 'home-panel lu-home', 'data-sec': 'luan', style: { '--h': hueOf('luan') } }, h('header', {}, h('h2', {}, now.title), h('a', { href: '#/luan', 'aria-label': 'Mở Luận giải Đông Tây' }, 'Mở', icon('right'))), h('p', {}, now.lines[0]), h('p', { class: 'muted' }, `Giờ đẹp: ${now.best}.`)) : null,
      almanac: h('section', { class: 'home-panel', 'data-sec': 'almanac', style: { '--h': hueOf('almanac') } }, h('header', {}, h('h2', {}, 'Hôm nay ngày gì'), open('almanac')),
        h('div', { class: 'row' }, badge(x), h('span', { class: 'muted' }, `Âm lịch ${lunarText(x.lunar)}, ngày ${x.day}`)),
        h('p', {}, h('b', {}, 'Nên: '), x.todo.slice(0, 3).join('; ')), x.avoid.length ? h('p', {}, h('b', {}, 'Tránh: '), x.avoid.slice(0, 3).join('; ')) : null),
      tarot: h('section', { class: 'home-panel', 'data-sec': 'tarot', style: { '--h': hueOf('tarot') } }, h('header', {}, h('h2', {}, 'Tarot hôm nay'), open('tarot')),
        k ? h('div', { class: 'tarot-mini' }, face(r.card, r.rev, true), h('div', {}, h('strong', {}, `${k.en}${r.rev ? ' (ngược)' : ''}`), h('p', {}, (r.rev ? k.down : k.up)[1]))) : h('p', { class: 'muted' }, 'Bạn chưa rút lá cho hôm nay.')) };
  }
  return { chart, chip, homePanels, editProfile, openDay };
})();
