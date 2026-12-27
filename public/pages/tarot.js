/* Trang Tarot: lá mỗi ngày, trải bài theo câu hỏi, nhật ký, thư viện 78 lá */
'use strict';
const TarotPage = (() => {
  const { SPREADS, TOPIC, of } = TarotMore;
  /* Mỗi vị trí một dòng "Tên: ý nghĩa". Trải bài giữ lại vị trí lúc rút, nên sửa kiểu trải sau này không làm sai bài cũ */
  Custom.def('spreads', { title: 'Kiểu trải bài', area: 'Vận mệnh', at: ['tarot'], hint: 'Tự đặt kiểu trải của bạn, từ 1 đến 12 lá.', cols: [['name', 'Tên', 'text'], ['about', 'Dùng khi nào', 'text'], ['spots', 'Vị trí, mỗi dòng một lá', 'long', 'Mình: đang ở đâu\nBước tiếp: việc nên làm']], blank: () => ({ about: '', spots: 'Lá 1: Điều cần biết\nLá 2: Điều nên làm' }),
    make: () => Object.entries(SPREADS).map(([id, [name, about, spots]]) => ({ id, name, about, spots: spots.map(([a, b]) => `${a}: ${b}`).join('\n') })) });
  const spreadOf = (id) => { const x = Custom.find('spreads', id), spots = (x?.spots || '').split('\n').filter((l) => l.trim()).slice(0, 12).map((l) => { const i = l.indexOf(':'); return i < 0 ? [l.trim(), ''] : [l.slice(0, i).trim(), l.slice(i + 1).trim()]; }); return [x?.name || 'Trải bài', x?.about || '', spots.length ? spots : [['Lá 1', 'Điều cần biết']]]; };
  const face = (i, rev, small) => h('img', { class: `tarot-card${rev ? ' rev' : ''}${small ? ' small' : ''}`, src: Tarot.card(i).img, alt: `${Tarot.card(i).en}${rev ? ', lá ngược' : ''}`, width: 500, height: 863, loading: small ? 'lazy' : 'eager' });
  const drawnOn = (y, m, d) => peek(`tarot/${y}`)?.draws?.[`${m}-${d}`];
  const topics = (i) => { const t = of(i); return h('dl', { class: 'tarot-topics' }, [['Tình cảm', t.love], ['Công việc', t.work], ['Tiền bạc', t.cash]].map(([k, v]) => [h('dt', {}, k), h('dd', {}, v)])); };
  function reading(y, m, d, onnote) {
    const r = drawnOn(y, m, d), k = Tarot.card(r.card), [key, text] = r.rev ? k.down : k.up;
    return h('div', { class: 'tarot-read' }, face(r.card, r.rev),
      h('div', { class: 'stack' }, h('div', {}, h('h2', {}, k.en), h('p', { class: 'muted' }, `${k.vi}, ${r.rev ? 'lá ngược' : 'lá xuôi'}`)), h('p', { class: 'tarot-key' }, key), h('p', { class: 'tarot-msg' }, text),
        r.rev ? h('p', { class: 'muted' }, 'Lá ngược: các gợi ý dưới đây đang bị cản hoặc đến chậm hơn.') : null, topics(r.card),
        h('label', { class: 'fate-field' }, h('span', {}, 'Cảm nhận của bạn'), autoText(r.note, (v) => { const doc = get(`tarot/${y}`); doc.draws[`${m}-${d}`].note = v; save(`tarot/${y}`); onnote?.(); }, { label: 'Cảm nhận của bạn', placeholder: 'Lá này nhắc bạn nhớ tới chuyện gì?' }))));
  }
  const openCard = (i) => { const k = Tarot.card(i), d = dialog(k.en, h('div', { class: 'tarot-read' }, face(i, false), h('div', { class: 'stack' }, h('p', { class: 'muted' }, k.vi), h('p', {}, h('b', {}, 'Xuôi: '), `${k.up[0]}. ${k.up[1]}`), h('p', {}, h('b', {}, 'Ngược: '), `${k.down[0]}. ${k.down[1]}`), topics(i)))); d.classList.add('tarot-dlg'); };

  /* ---------- Trải bài ---------- */
  function start(kind) {
    const [name, about, spots] = spreadOf(kind); let topic = kind === 'love' ? 'love' : 'all';
    const q = h('input', { type: 'text', autocomplete: 'off', maxlength: 200, placeholder: kind === 'pick' ? 'Ở lại hay chuyển việc?' : 'Điều bạn muốn hỏi (để trống cũng được)' });
    const pick = live(() => h('div', { class: 'pick wrap', role: 'group', 'aria-label': 'Chủ đề' }, Object.entries(TOPIC).map(([k, t]) => h('button', { type: 'button', 'aria-pressed': String(topic === k), onclick: () => { topic = k; pick.refresh(); } }, t))));
    const d = dialog(name, h('p', { class: 'muted' }, about), h('label', { class: 'fate-field' }, h('span', {}, 'Câu hỏi'), q), pick, h('footer', {}, btn('Huỷ', () => d.close()), btn(`Trải ${spots.length} lá`, () => {
      const cards = []; while (cards.length < spots.length) { const c = Tarot.draw(); if (!cards.some((x) => x.card === c.card)) cards.push(c); }
      const t = today(), doc = get(`tarot/${t.y}`, () => ({ draws: {} })), r = { id: uid(), m: t.m, d: t.d, kind, topic, q: q.value.trim(), cards, spots, note: '' };
      (doc.spreads ??= []).push(r); save(`tarot/${t.y}`); d.close(); ui.y = t.y; ui.m = t.m; saveUi(); render(); openSpread(t.y, r, true);
    }, { kind: 'primary' })));
    q.focus();
  }
  function openSpread(y, r, fresh) {
    const [name, , now_] = spreadOf(r.kind), old = r.spots || now_, spots = r.cards.map((_, i) => old[i] || [`Lá ${i + 1}`, '']), key = `tarot/${y}`, shown = r.cards.map(() => !fresh);
    const box = live(() => [
      h('div', { class: `t-spread n${spots.length}` }, r.cards.map((c, i) => h('div', {}, shown[i] ? h('button', { type: 'button', class: 't-face', 'aria-label': `${spots[i][0]}: ${Tarot.card(c.card).en}, xem nghĩa lá`, onclick: () => openCard(c.card) }, face(c.card, c.rev, true)) : h('button', { type: 'button', class: 'tarot-back t-back', 'aria-label': `Lật lá ${spots[i][0]}`, onclick: () => { shown[i] = true; box.refresh(); } }, icon('star')), h('b', {}, spots[i][0])))),
      shown.some((x) => !x) ? h('div', { class: 'row' }, h('span', { class: 'muted' }, 'Bấm từng lá để lật.'), btn('Lật hết', () => { shown.fill(true); box.refresh(); }, { kind: 'small' })) : null,
      h('ol', { class: 't-lines' }, r.cards.map((c, i) => { if (!shown[i]) return null; const k = Tarot.card(c.card), [w, t] = c.rev ? k.down : k.up, tp = of(c.card)[r.topic];
        return h('li', {}, h('small', { class: 'muted' }, spots[i].filter(Boolean).join('. ')), h('b', {}, `${k.en}${c.rev ? ' (ngược)' : ''}: ${w}`), h('p', {}, t), tp ? h('p', { class: 't-topic' }, `${TOPIC[r.topic]}: ${tp}.${c.rev ? ' Lá ngược nên phần này đang bị cản hoặc chậm lại.' : ''}`) : null); })),
      shown.every(Boolean) ? h('section', { class: 't-sum' }, h('h3', {}, 'Nhìn chung'), TarotMore.sum(r).map(([k, t]) => h('p', {}, h('b', {}, `${k}: `), t))) : null], 'stack');
    const d = dialog(name, r.q ? h('p', { class: 't-q' }, `“${r.q}”`) : null, box, h('label', { class: 'fate-field' }, h('span', {}, 'Ghi lại suy nghĩ'), autoText(r.note, (v) => { const x = get(key).spreads.find((z) => z.id === r.id); if (x) { x.note = v; save(key); } }, { label: 'Ghi lại suy nghĩ', placeholder: 'Sau này đọc lại xem có đúng không' })),
      h('footer', {}, btn('Xoá', () => { d.close(); removeWithUndo(key, () => { const doc = get(key); doc.spreads = doc.spreads.filter((z) => z.id !== r.id); }, 'Đã xoá trải bài'); }, { kind: 'm-del' }), btn('Đóng', () => d.close())));
    d.classList.add('t-dialog'); d.addEventListener('close', render, { once: true }); growAll(d);
  }

  let view = 'day', suit = 'all';
  function dayView(y, m) {
    const t = today(), past = Array.from({ length: daysIn(y, m) }, (_, i) => i + 1).filter((d) => drawnOn(y, m, d)).reverse();
    const pick = () => {
      if (drawnOn(t.y, t.m, t.d)) { render(); return; }
      const doc = get(`tarot/${t.y}`, () => ({ draws: {} }));
      (doc.draws ??= {})[`${t.m}-${t.d}`] = { ...Tarot.draw(), note: '' };
      save(`tarot/${t.y}`); render();
      document.querySelector('.tarot-today .tarot-card')?.classList.add('flip');
    };
    return [h('section', { class: 'card tarot-today' }, drawnOn(t.y, t.m, t.d) ? [h('h3', {}, `Lá của hôm nay, ${t.d}/${t.m}`), reading(t.y, t.m, t.d)]
      : [h('h2', {}, 'Rút lá cho hôm nay'), h('p', { class: 'muted' }, 'Nghĩ về ngày của bạn rồi chọn một lá. Mỗi ngày chỉ rút một lần.'),
        h('div', { class: 'tarot-fan' }, Array.from({ length: 7 }, (_, i) => h('button', { type: 'button', class: 'tarot-back', style: { '--i': i - 3 }, 'aria-label': `Chọn lá úp thứ ${i + 1}`, onclick: pick }, icon('star'))))]),
    h('h2', {}, `Các lá đã rút trong tháng ${m}`),
    past.length ? h('div', { class: 'tarot-past' }, past.map((d) => { const r = drawnOn(y, m, d);
      return h('button', { type: 'button', 'aria-label': `Xem lá ngày ${d}/${m}: ${Tarot.card(r.card).en}`, onclick: () => { const dlg = dialog(`Lá ngày ${d}/${m}/${y}`, reading(y, m, d)); dlg.classList.add('tarot-dlg'); growAll(dlg); } }, face(r.card, r.rev, true), h('span', { class: 'num' }, `${d}/${m}`), h('small', { class: 'muted' }, Tarot.card(r.card).en)); }))
      : h('p', { class: 'empty' }, 'Tháng này chưa rút lá nào.')];
  }
  function spreadView(y, m) {
    const xs = (peek(`tarot/${y}`)?.spreads || []).filter((r) => r.m === m).reverse();
    return [h('div', { class: 't-kinds' }, Custom.list('spreads').map(({ id: k }) => [k, spreadOf(k)]).map(([k, [name, about, spots]]) => h('button', { type: 'button', class: 'card t-kind', onclick: () => start(k) }, h('span', { class: 't-dots', 'aria-hidden': 'true' }, spots.map(() => h('i'))), h('b', {}, name), h('span', { class: 'muted' }, about)))), h('div', { class: 'row' }, Custom.link('spreads', 'Thêm, sửa kiểu trải')),
      h('h2', {}, `Đã trải trong tháng ${m}`),
      xs.length ? h('ul', { class: 't-log' }, xs.map((r) => h('li', {}, h('button', { type: 'button', class: 'card', onclick: () => openSpread(y, r) }, h('span', { class: 't-thumbs' }, r.cards.slice(0, 5).map((c) => face(c.card, c.rev, true))), h('span', { class: 'm-what' }, h('b', {}, r.q || spreadOf(r.kind)[0]), h('small', {}, `${r.d}/${r.m}, ${spreadOf(r.kind)[0]}${r.note ? `. ${r.note.slice(0, 80)}` : ''}`)))))) : h('p', { class: 'empty' }, 'Chưa có trải bài nào. Chọn một kiểu ở trên để bắt đầu.')];
  }
  function libraryView(y) {
    const seen = {}, doc = peek(`tarot/${y}`); [...Object.values(doc?.draws || {}), ...(doc?.spreads || []).flatMap((r) => r.cards)].forEach((c) => { seen[c.card] = (seen[c.card] || 0) + 1; });
    const SUITS = [['all', 'Tất cả'], ['m', 'Ẩn Chính'], ['0', 'Gậy'], ['1', 'Cốc'], ['2', 'Kiếm'], ['3', 'Tiền']], ids = Array.from({ length: 78 }, (_, i) => i).filter((i) => suit === 'all' || (suit === 'm' ? i < 22 : i >= 22 && Math.floor((i - 22) / 14) === Number(suit)));
    const top = Object.entries(seen).sort((a, b) => b[1] - a[1])[0];
    return [h('div', { class: 'pick wrap', role: 'group', 'aria-label': 'Bộ bài' }, SUITS.map(([k, t]) => h('button', { type: 'button', 'aria-pressed': String(suit === k), onclick: () => { suit = k; render(); } }, t))),
      top && top[1] > 1 ? h('p', { class: 'muted' }, `Năm ${y}, lá theo bạn nhiều nhất là ${Tarot.card(Number(top[0])).en} (${top[1]} lần).`) : null,
      h('div', { class: 'tarot-past' }, ids.map((i) => h('button', { type: 'button', onclick: (e) => { const im = e.currentTarget.firstChild; morph(im, () => openCard(i), () => document.querySelector('dialog .tarot-card')); } }, face(i, false, true), h('small', {}, Tarot.card(i).en), seen[i] ? h('small', { class: 'muted' }, `gặp ${seen[i]} lần`) : null)))];
  }
  PAGES.tarot = () => h('div', { class: 'stack' }, h('div', { class: 'pick m-view', role: 'group', 'aria-label': 'Cách xem' }, [['day', 'Mỗi ngày'], ['spread', 'Trải bài'], ['lib', '78 lá']].map(([v, l]) => h('button', { type: 'button', 'aria-pressed': String(view === v), onclick: () => { view = v; render(); } }, l))),
    ...(view === 'day' ? dayView(ui.y, ui.m) : view === 'spread' ? spreadView(ui.y, ui.m) : libraryView(ui.y)));
  return { face, drawnOn };
})();
