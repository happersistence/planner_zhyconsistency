/* Trang Lá số Tử Vi và trang Tứ Trụ */
'use strict';
const Destiny = (() => {
  const { CAN, CHI, HANH } = Almanac;
  const SPOT = { 5: [1, 1], 6: [1, 2], 7: [1, 3], 8: [1, 4], 4: [2, 1], 9: [2, 4], 3: [3, 1], 10: [3, 4], 2: [4, 1], 1: [4, 2], 0: [4, 3], 11: [4, 4] };
  const NOTE = 'Luận theo phong tục và sách cũ, xem để tham khảo. Đừng dùng thay cho bác sĩ hay lời khuyên tài chính.';
  const starName = (s) => `${s.name}${s.light ? ` (${s.light.toLowerCase()})` : ''}`;
  const pill = ([t, l]) => h('span', { class: `d-pill l${l < 0 ? 'm' : ''}${Math.abs(l)}` }, t);
  const list = (notes) => h('ul', { class: 'd-notes' }, notes.map(([k, t]) => h('li', { class: k > 0 ? 'up' : k < 0 ? 'down' : '' }, t)));
  const ask = (text) => h('section', { class: 'card fate-ask' }, art('moon-stars', 'wm'), h('p', {}, text), btn('Nhập ngày giờ sinh', Fate.editProfile, { kind: 'primary' }));

  /* Lời luận một cung, dùng trong dialog và trong phần đọc theo chủ đề */
  function reading(q) {
    const r = TuVi.read(q);
    return h('div', { class: 'stack' }, h('div', { class: 'row' }, pill(r.level), h('span', { class: 'muted' }, `Nói về ${TuVi.AREA[q.name]}. ${CAN[q.can]} ${CHI[q.chi]}, vòng Tràng sinh: ${q.sinh}.`)),
      r.main.map(({ star, text, more }) => h('div', { class: 'd-star' }, h('b', {}, `${star.name}, ${TuVi.STARS[star.name][0].toLowerCase()}`), h('p', {}, `${text} ${more}`))), r.notes.length ? list(r.notes) : null);
  }
  const old = (q) => peek('tuvi')?.palaces?.find((p) => p.name === q.name && p.chi === q.chi)?.note;
  const openPalace = (q) => { const d = dialog(`Cung ${q.name}`, reading(q), old(q) ? h('p', {}, h('b', {}, 'Ghi chú lá số cũ: '), old(q)) : null,
    h('dl', { class: 'tuvi-stars' }, h('dt', {}, 'Đại hạn'), h('dd', {}, `${q.from}-${q.to} tuổi âm`), h('dt', {}, 'Ngày vào cung này'), h('dd', {}, TuVi.TIP[q.name]), h('dt', {}, 'Các sao khác'), h('dd', {}, q.minor.map(starName).join(', ') || 'Không có'))); d.classList.add('d-dialog'); };

  let topic = 'Mệnh', tuviAge = null;
  const TOPICS = [['Mệnh', 'Con người'], ['Quan Lộc', 'Công việc'], ['Tài Bạch', 'Tiền bạc'], ['Phu Thê', 'Tình cảm'], ['Tật Ách', 'Sức khoẻ'], ['Thiên Di', 'Đi xa'], ['Phúc Đức', 'Tinh thần'], ['Điền Trạch', 'Nhà cửa'], ['Phụ Mẫu', 'Cha mẹ'], ['Huynh Đệ', 'Anh em'], ['Nô Bộc', 'Bạn bè'], ['Tử Nữ', 'Con cái']];
  PAGES.tuvi = () => {
    const p = peek('profile'), c = TuVi.chart(p);
    if (!c) return ask(p?.birth ? 'Lá số tử vi cần đủ giờ sinh và giới tính. Bổ sung hai ô đó là planner tự lập lá số.' : 'Nhập ngày giờ sinh và giới tính, planner tự lập lá số ngay trên máy này.');
    const n = today(), al = Almanac.lunar(n.d, n.m, n.y), L = TuVi.luck(c, n.y, al), era = L.era;
    const grid = h('div', { class: 'tuvi-grid' },
      h('div', { class: 'tuvi-mid' }, art('yin-yang', 'wm'), h('strong', {}, p.name || 'Lá số của bạn'), h('span', {}, `${p.birth.split('-').reverse().join('/')}, giờ ${CHI[c.hourChi]}, ${p.gender}`), h('span', {}, `Âm lịch ${c.lunar.d}/${c.lunar.m}${c.lunar.leap ? ' nhuận' : ''} năm ${CAN[c.can]} ${CHI[c.chi]}`),
        h('span', {}, `Bản mệnh ${BatTu.napAm(c)}`), h('span', {}, `${c.cuc}. Mệnh chủ ${c.soul}, thân chủ ${c.body}`), h('span', {}, `Thân cư ${c.palaces.find((q) => q.than).name}`), btn('Sửa ngày giờ sinh', Fate.editProfile, { ico: 'edit', kind: 'small' })),
      c.palaces.map((q) => h('button', { type: 'button', class: `tuvi-cung${q === L.year ? ' day' : ''}${q === era ? ' era' : ''}`, style: { '--r': SPOT[q.chi][0], '--c': SPOT[q.chi][1] }, 'aria-label': `Cung ${q.name}, xem lời luận`, onclick: (e) => morph(e.currentTarget, () => openPalace(q), () => document.querySelector('dialog[open]')) },
        h('span', { class: 'tuvi-top' }, h('small', {}, `${CAN[q.can]} ${CHI[q.chi]}`), h('small', { class: 'num' }, `${q.from}-${q.to}`)), h('b', {}, q.name),
        h('span', { class: 'tuvi-main' }, q.main.length ? q.main.map((s) => h('span', {}, starName(s), s.hoa && h('em', { class: `hoa ${s.hoa === 'Kỵ' ? 'ky' : ''}` }, s.hoa))) : h('span', { class: 'muted' }, `Mượn ${q.borrow.main.map((s) => s.name).join(', ')}`)),
        h('span', { class: 'tuvi-minor' }, q.minor.filter((s) => TuVi.MINOR[s.name]).slice(0, 7).map((s) => h('span', { class: TuVi.MINOR[s.name][0] < 0 ? 'down' : '' }, s.name, s.hoa && h('em', { class: `hoa ${s.hoa === 'Kỵ' ? 'ky' : ''}` }, s.hoa)))),
        h('span', { class: 'tuvi-tags' }, q === era && h('em', {}, 'Đại hạn'), q === L.year && h('em', {}, `Năm ${al.y}`), q.than && h('em', {}, 'Thân'), q.triet && h('em', { class: 'cut' }, 'Triệt'), q.tuan && h('em', { class: 'cut' }, 'Tuần')))));
    const rank = [...c.palaces].sort((a, b) => b.score - a.score), read = live(() => [
      h('div', { class: 'pick wrap', role: 'group', 'aria-label': 'Chủ đề' }, TOPICS.map(([k, t]) => h('button', { type: 'button', 'aria-pressed': String(topic === k), onclick: () => { topic = k; read.refresh(); } }, t))), reading(c.by(topic))], 'stack');
    const eras = [...c.palaces].sort((a, b) => a.from - b.from), eraBox = live(() => { const q = eras.find((x) => x.from === tuviAge) || era || eras[0]; const r = TuVi.read(q);
      return [h('div', { class: 'd-eras' }, eras.map((x) => h('button', { type: 'button', 'aria-pressed': String(x === q), class: x === era ? 'now' : '', onclick: () => { tuviAge = x.from; eraBox.refresh(); } }, h('b', { class: 'num' }, `${x.from}-${x.to}`), h('span', {}, x.name), pill(TuVi.levelOf(x.score))))),
        h('p', {}, h('b', {}, `${q.from}-${q.to} tuổi âm (${c.lunar.y + q.from - 1}-${c.lunar.y + q.to - 1}), cung ${q.name}: `), `trọng tâm là ${TuVi.AREA[q.name]}. ${r.main.map((m) => m.text).join(' ')}`), list(r.notes.slice(0, 5))]; }, 'stack');
    return h('div', { class: 'stack' },
      h('section', { class: 'card d-now' }, art('star', 'wm'), h('h2', {}, `Năm ${L.yearName}, bạn ${L.age} tuổi âm`),
        h('div', { class: 'd-three' }, [[`Đại hạn${era ? ` ${era.from}-${era.to}` : ''}`, era], [`Lưu niên ${al.y}`, L.year], [`Tháng ${al.m} âm`, L.month], ['Hôm nay', L.day]].filter(([, q]) => q).map(([t, q]) => h('button', { type: 'button', onclick: () => openPalace(q) }, h('small', {}, t), h('b', {}, `Cung ${q.name}`), pill(TuVi.levelOf(q.score)), h('span', {}, TuVi.TIP[q.name])))),
        h('h3', {}, 'Tứ hoá của năm'), h('ul', { class: 'd-hoa' }, L.hoa.map(({ k, star, palace }) => h('li', {}, h('em', { class: `hoa ${k === 'Kỵ' ? 'ky' : ''}` }, k), h('span', {}, h('b', {}, `${star} vào cung ${palace?.name || '?'}. `), palace ? { 'Lộc': `Dễ có lộc về ${TuVi.AREA[palace.name]}.`, 'Quyền': `Nên chủ động về ${TuVi.AREA[palace.name]}.`, 'Khoa': `Được giúp, được tiếng tốt về ${TuVi.AREA[palace.name]}.`, 'Kỵ': `Cẩn thận hơn về ${TuVi.AREA[palace.name]}.` }[k] : ''))))),
      grid,
      h('p', { class: 'muted' }, 'Bấm vào một cung để đọc lời luận. Khung đậm là đại hạn và cung của năm nay.'),
      h('section', { class: 'card stack' }, h('h2', {}, 'Đọc theo chủ đề'), h('p', { class: 'muted' }, `Sáng nhất: ${rank.slice(0, 3).map((q) => q.name).join(', ')}. Cần để tâm: ${rank.slice(-2).map((q) => q.name).join(', ')}.`), read),
      h('section', { class: 'card stack' }, h('h2', {}, 'Đại hạn từng mười năm'), eraBox),
      h('section', { class: 'card stack' }, h('h2', {}, `12 tháng âm lịch năm ${al.y}`), h('ul', { class: 'd-months' }, L.months.map((q, i) => h('li', { class: i + 1 === al.m ? 'now' : '' }, h('b', {}, `Tháng ${i + 1}`), h('span', {}, q.name), pill(TuVi.levelOf(q.score)), h('small', { class: 'muted' }, TuVi.TIP[q.name]))))),
      h('p', { class: 'muted' }, `${NOTE} An sao bằng thư viện mã nguồn mở iztro, chạy trên máy này nên ngày sinh không gửi đi đâu.`));
  };

  /* ---------- Tứ trụ ---------- */
  const KEYS = { hour: 'Giờ', day: 'Ngày', month: 'Tháng', year: 'Năm' };
  PAGES.tutru = () => {
    const p = peek('profile'), c = Almanac.chart(p);
    if (!c) return ask('Nhập ngày giờ sinh để lập tứ trụ. Không nhớ giờ sinh vẫn xem được ba trụ.');
    const cols = BatTu.detail(c), me = c.pillars.day, [img, nature, jobs, warn] = BatTu.ME[me.can], gods = BatTu.gods(c), ties = BatTu.ties(c), n = today();
    const need = HANH.map((_, i) => i).filter((i) => c.fit[i] === 1), avoid = HANH.map((_, i) => i).filter((i) => c.fit[i] === -1);
    const luck = Almanac.luck(p || {}), now = new Date(), cur = luck?.find((v) => now >= v.from && now < v.to), ly = Almanac.lunar(n.d, n.m, n.y).y;
    const years = Array.from({ length: 10 }, (_, i) => BatTu.year(c, ly - 1 + i));
    const stars = cols.filter(Boolean).flatMap((x) => x.sats.map((s) => [s, KEYS[x.key]])), byStar = {}; stars.forEach(([s, k]) => { (byStar[s] ??= []).push(k.toLowerCase()); });
    return h('div', { class: 'stack' },
      h('section', { class: 'card d-me' }, art('flower-lotus', 'wm'), h('div', {}, h('span', { class: 'muted' }, `Nhật chủ của ${p.name || 'bạn'}`), h('h2', { class: 'd-big' }, `${CAN[me.can]} ${HANH[c.me]}, ${img}`), h('p', {}, nature), h('p', {}, h('b', {}, 'Hợp: '), `${jobs}.`), h('p', {}, h('b', {}, 'Nhắc nhỏ: '), warn)), btn('Sửa ngày giờ sinh', Fate.editProfile, { ico: 'edit', kind: 'small' })),
      h('section', { class: 'card stack' }, h('h2', {}, 'Bốn trụ'), h('div', { class: 'd-cols' }, cols.map((x, i) => (x ? h('div', { class: x.key === 'day' ? 'me' : '' }, h('span', { class: 'muted' }, KEYS[x.key]), h('small', {}, x.god), h('strong', { class: `e${x.can >> 1}` }, CAN[x.can]), h('strong', { class: `e${Almanac.CHI_HANH[x.chi]}` }, CHI[x.chi]),
        h('small', { class: 'd-hid' }, x.hidden.map(([k, g]) => h('span', {}, h('b', {}, k), ` ${g}`))), h('small', {}, x.nap), h('small', { class: 'muted' }, x.sinh), h('small', { class: 'muted' }, x.about)) : h('div', {}, h('span', { class: 'muted' }, KEYS[['hour', 'day', 'month', 'year'][i]]), h('p', { class: 'muted' }, 'Chưa rõ giờ sinh'))))),
        ties.length ? h('p', {}, h('b', {}, 'Quan hệ giữa các chi: '), ties.map(([r, t]) => `${t} ${r}`).join('; '), '.') : null),
      h('div', { class: 'd-two' },
        h('section', { class: 'card stack' }, h('h2', {}, 'Ngũ hành'), h('div', { class: 'fate-hanh' }, HANH.map((k, i) => [h('span', {}, k), h('div', { class: `bar e${i}` }, h('i', { style: { width: `${c.elements[i]}%` } })), h('span', { class: 'num' }, `${c.elements[i]}%`)])),
          h('p', {}, `Thân ${c.level}. `, c.level === 'nhược' ? 'Cần được nâng đỡ: học thêm, có người đồng hành, đừng ôm hết.' : c.level === 'vượng' ? 'Sức mạnh dư: cần việc để xả, cho đi, thử thách mới.' : 'Khá cân bằng: giữ nhịp đều là tốt nhất.', c.season != null ? (c.season === 1 ? ' Sinh mùa đông nên cần thêm Hoả cho ấm.' : ' Sinh mùa hè nên cần thêm Thuỷ cho mát.') : '')),
        h('section', { class: 'card stack' }, h('h2', {}, 'Nên bồi hành nào'), need.length ? h('ul', { class: 'd-need' }, need.map((i) => { const [col, dir, habit, job] = BatTu.NEED[i]; return h('li', {}, h('strong', { class: `e${i}` }, HANH[i]), h('span', {}, `Màu ${col}. Hướng ${dir}. Thói quen: ${habit}. Nghề gần hành này: ${job}.`)); })) : h('p', {}, 'Lá số cân bằng, không cần bồi riêng hành nào. Giữ sinh hoạt đều là đủ.'), avoid.length ? h('p', { class: 'muted' }, `Bớt quá đà với hành ${avoid.map((i) => HANH[i]).join(', ')}.`) : null)),
      h('div', { class: 'd-two' },
        h('section', { class: 'card stack' }, h('h2', {}, 'Nét tính cách nổi bật'), h('ul', { class: 'd-gods' }, gods.slice(0, 4).map(([g, w]) => h('li', {}, h('b', {}, g), h('span', {}, BatTu.GOD[g]), progress(w, gods[0][1], { label: g }))))),
        h('section', { class: 'card stack' }, h('h2', {}, 'Thần sát'), Object.keys(byStar).length ? h('ul', { class: 'd-gods' }, Object.entries(byStar).map(([s, k]) => h('li', {}, h('b', {}, s), h('span', {}, `${BatTu.SAT[s]} (trụ ${k.join(', ')})`)))) : h('p', { class: 'muted' }, 'Không có thần sát đáng kể.'))),
      luck ? h('section', { class: 'card stack' }, h('h2', {}, 'Đại vận'), cur && h('p', {}, 'Bạn đang ở vận ', h('b', {}, `${CAN[cur.can]} ${CHI[cur.chi]}`), `, chủ đề ${cur.theme}. ${cur.god}: ${BatTu.GOD[cur.god]}.`),
        h('ol', { class: 'fate-luck' }, luck.map((v) => h('li', { class: v === cur ? 'now' : '' }, h('strong', {}, `${CAN[v.can]} ${CHI[v.chi]}`), h('span', { class: 'num' }, `${v.from.getFullYear()}-${v.to.getFullYear()}`), h('small', {}, v.god), h('small', {}, v.fit > 0 ? 'thuận' : v.fit < 0 ? 'nhiều thử thách' : 'trung bình'))))) : h('p', { class: 'muted' }, 'Thêm giới tính để tính đại vận.'),
      h('section', { class: 'card stack' }, h('h2', {}, 'Từng năm'), h('ul', { class: 'd-years' }, years.map((x) => h('li', { class: x.y === ly ? 'now' : '' }, h('b', {}, h('span', { class: 'num' }, x.y), ` ${x.name}`), pill(x.level), h('span', {}, `${x.god}: ${x.theme}${x.notes.length ? `. ${x.notes.join('. ')}` : ''}.`))))),
      h('p', { class: 'muted' }, NOTE));
  };
  return { openPalace };
})();
