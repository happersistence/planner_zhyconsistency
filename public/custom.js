/* Tuỳ biến: mọi danh sách có sẵn (mục chi, câu hỏi, cảm xúc, thanh menu...) đều sửa, thêm, xếp lại, bỏ được.
   settings.custom[mã] = [{id, name, ..., hide}] chỉ có khi bạn đã sửa; chưa sửa thì dùng danh sách gốc trong code.
   Bỏ một dòng chỉ đánh dấu hide, nên số liệu cũ vẫn giữ đúng tên. settings.nums = các mốc số, settings.hidden = gợi ý đã ẩn. */
'use strict';
const Custom = (() => {
  const defs = {};
  /* d = {title, hint, at: [trang], area, make: () => [...], cols: [[khoá, nhãn, kiểu, thêm]], closed: không thêm dòng mới, lock: [id không bỏ được]} */
  const def = (id, d) => { defs[id] = { id, cols: [['name', 'Tên', 'text']], at: [], lock: [], ...d }; };
  const all = (id) => {
    const own = peek('settings')?.custom?.[id], d = defs[id];
    if (!own) return d.make();
    return d.closed ? [...own, ...d.make().filter((x) => !own.some((o) => o.id === x.id))] : own;     // bản mới thêm trang thì trang đó vẫn hiện
  };
  const list = (id) => all(id).filter((x) => !x.hide);
  const find = (id, item) => all(id).find((x) => x.id === item) || defs[id].make().find((x) => x.id === item);
  const edited = (id) => !!peek('settings')?.custom?.[id];
  const write = (id, xs) => { const s = get('settings'); (s.custom ??= {})[id] = xs; save('settings'); };

  function edit(id, done) {
    const d = defs[id], base = d.make(), isOwn = (x) => !base.some((b) => b.id === x.id);
    let xs = structuredClone(all(id)), fresh = null;
    const commit = () => write(id, xs);
    const input = (x, [k, label, type = 'text', extra]) => {
      const set = (v) => { x[k] = v; commit(); }, aria = `${label}${x.name ? `: ${x.name}` : ''}`;
      if (type === 'select') { const opts = extra(); return h('select', { 'aria-label': aria, onchange: (e) => set(opts.find(([v]) => String(v) === e.target.value)[0]) }, opts.map(([v, t]) => h('option', { value: v, selected: v === x[k] }, t))); }
      if (type === 'long') return h('textarea', { rows: 2, 'aria-label': aria, placeholder: extra || '', value: x[k] || '', oninput: (e) => set(e.target.value) });
      if (type === 'num') return h('input', { type: 'number', min: extra?.[0] ?? 0, max: extra?.[1] ?? 100, 'aria-label': aria, value: x[k] ?? 0, onchange: (e) => { const v = clamp(Number(e.target.value) || 0, extra?.[0] ?? 0, extra?.[1] ?? 100); e.target.value = v; set(v); } });
      if (type === 'color') return h('input', { type: 'color', class: 'cz-color', title: 'Chọn màu', 'aria-label': aria, value: x[k] || '#888888', oninput: (e) => set(e.target.value) });
      if (type === 'money') return moneyInput(x[k] || null, set, { label: aria, placeholder: 'Để trống' });
      return h('input', { type: 'text', class: type === 'icon' ? 'cz-icon' : null, 'aria-label': aria, placeholder: type === 'icon' ? '🙂' : extra || '', maxlength: type === 'icon' ? 12 : null, autocomplete: 'off', value: x[k] || '', oninput: (e) => set(e.target.value) });
    };
    const inline = d.cols.filter(([k, , t]) => k === 'name' || t === 'icon' || t === 'color'), more = d.cols.filter((c) => !inline.includes(c));
    const move = (x, n) => { const seen = xs.filter((z) => !z.hide), to = seen[seen.indexOf(x) + n]; if (!to) return; xs = xs.filter((z) => z !== x); xs.splice(xs.indexOf(to) + (n > 0 ? 1 : 0), 0, x); commit(); box.refresh(); box.querySelector(`[data-id="${x.id}"] .cz-move`)?.focus(); };
    const box = live(() => { const on = xs.filter((x) => !x.hide), off = xs.filter((x) => x.hide);
      return [on.length ? h('ul', { class: 'cz-list' }, on.map((x, i) => h('li', { 'data-id': x.id },
        h('div', { class: 'cz-row' }, inline.map((c) => input(x, c)),
          d.fixed ? null : [h('button', { type: 'button', class: 'ibtn cz-move', 'aria-label': `Đưa ${x.name || 'dòng này'} lên`, disabled: i === 0, onclick: () => move(x, -1) }, '↑'),
          h('button', { type: 'button', class: 'ibtn', 'aria-label': `Đưa ${x.name || 'dòng này'} xuống`, disabled: i === on.length - 1, onclick: () => move(x, 1) }, '↓')],
          d.lock.includes(x.id) ? !d.fixed && h('span', { class: 'cz-gap' }) : iconBtn('trash', `Bỏ ${x.name || 'dòng này'}`, () => { if (!x.name?.trim() && isOwn(x)) xs = xs.filter((z) => z !== x); else x.hide = true; commit(); box.refresh(); })),
        more.length ? h('details', { open: x.id === fresh }, h('summary', {}, 'Chi tiết'), h('div', { class: 'cz-more' }, more.map((c) => h('label', { class: 'm-field' }, h('span', {}, c[1]), input(x, c))))) : null)))
        : h('p', { class: 'muted' }, 'Danh sách đang trống.'),
      off.length ? h('details', { class: 'cz-off' }, h('summary', {}, `Đã bỏ (${off.length})`), h('div', { class: 'm-cats' }, off.map((x) => h('button', { type: 'button', class: 'm-cat', 'aria-label': `Lấy lại ${x.name}`, onclick: () => { delete x.hide; commit(); box.refresh(); } }, x.icon ? h('i', {}, x.icon) : null, x.name, ' ↩')))) : null]; }, 'stack');
    const dlg = dialog(d.title, d.hint && h('p', { class: 'muted' }, d.hint), box, h('footer', { class: 'cz-foot' },
      btn('Về mặc định', () => { const before = xs; xs = [...base.map((b) => structuredClone(b)), ...(d.keep ? xs.filter(isOwn) : [])]; const s = get('settings'); if (d.keep && xs.length > base.length) commit(); else { delete s.custom?.[id]; save('settings'); } box.refresh(); toast('Đã về danh sách gốc.', { label: 'Hoàn tác', run: () => { xs = before; commit(); box.refresh(); } }); }),
      d.closed ? null : btn('Thêm', () => { const x = { id: uid(), name: '', ...d.blank?.() }; fresh = x.id; xs.push(x); commit(); box.refresh(); const f = box.querySelector(`[data-id="${x.id}"] .cz-row input:not(.cz-icon, .cz-color)`); f.scrollIntoView({ block: 'center' }); f.focus(); }, { ico: 'plus' }),
      btn('Xong', () => dlg.close(), { kind: 'primary' })));
    dlg.classList.add('cz-dialog');
    dlg.addEventListener('close', () => {
      if (edited(id)) { const n = xs.length; let fix = false; xs = xs.filter((x) => x.name?.trim() || !isOwn(x)); xs.forEach((x) => { if (!x.name?.trim()) { x.name = base.find((b) => b.id === x.id).name; fix = true; } }); if (fix || xs.length !== n) commit(); }
      render(); done?.();
    }, { once: true });
    return dlg;
  }
  /* Nút nhỏ mở thẳng một danh sách */
  const link = (id, label = 'Sửa danh sách', done) => btn(label, () => edit(id, done), { ico: 'edit', kind: 'small' });

  /* ---------- Các mốc số ---------- */
  const NUMS = { save: [20, 'Mốc để dành (% thu nhập)', 1, 90], months: [3, 'Quỹ dự phòng (số tháng chi thiết yếu)', 1, 36], hours: [176, 'Số giờ làm mỗi tháng', 1, 500], billDays: [5, 'Nhắc hoá đơn trước (ngày)', 0, 30], tips: [8, 'Số gợi ý tối đa ở Cố vấn', 1, 20] };
  const num = (k) => peek('settings')?.nums?.[k] ?? NUMS[k][0];
  function numsDialog() {
    const d = dialog('Các mốc số', h('p', { class: 'muted' }, 'Planner dùng các mốc này để chấm điểm và gợi ý. Xoá trống ô nào thì ô đó về số gốc.'), h('div', { class: 'cz-more' }, Object.entries(NUMS).map(([k, [def_, label, lo, hi]]) => h('label', { class: 'm-field' }, h('span', {}, label), h('input', { type: 'number', min: lo, max: hi, placeholder: def_, value: peek('settings')?.nums?.[k] ?? '', onchange: (e) => { const n = (get('settings').nums ??= {}); if (e.target.value === '') delete n[k]; else e.target.value = n[k] = clamp(Number(e.target.value), lo, hi); save('settings'); } })))),
      h('footer', {}, btn('Xong', () => d.close(), { kind: 'primary' })));
    d.addEventListener('close', render, { once: true });
  }

  /* ---------- Ẩn từng gợi ý: nhận ra nhau theo lời, bỏ qua con số ---------- */
  const tipKey = (t) => t.replace(/[\d.,]+\s*(đ|tr|k|%)?/g, '#').trim();
  const hidden = (t) => !!peek('settings')?.hidden?.[tipKey(t)];
  const tip = ([k, t, s, go]) => h('section', { class: `card m-tip ${k}` }, h('header', {}, h('b', {}, t), iconBtn('close', 'Ẩn gợi ý này', () => removeWithUndo('settings', () => { (get('settings').hidden ??= {})[tipKey(t)] = 1; }, 'Đã ẩn gợi ý. Bật lại trong nút Tuỳ biến.'))), h('p', { class: 'muted' }, s), go || null);

  /* ---------- Thanh menu ---------- */
  const TABS = GROUPS.map((g) => ({ g, id: g.id, name: g.name, pages: g.pages })), TITLES = Object.fromEntries(Object.entries(SECTIONS).map(([k, v]) => [k, v[0]]));
  def('tabs', { title: 'Nhóm trên thanh menu', hint: 'Đổi tên, xếp lại hoặc bỏ nhóm bạn không dùng. Dữ liệu trong nhóm vẫn còn nguyên.', area: 'Chung', closed: true, lock: ['today'], make: () => TABS.map(({ id, name }) => ({ id, name })) });
  def('pages', { title: 'Các trang', hint: 'Đổi tên, chuyển sang nhóm khác, xếp lại hoặc bỏ khỏi menu.', area: 'Chung', closed: true, lock: ['home'], cols: [['name', 'Tên trên menu', 'text'], ['title', 'Tựa trang', 'text'], ['group', 'Thuộc nhóm', 'select', () => all('tabs').map((t) => [t.id, t.name])]],
    make: () => TABS.flatMap((g) => g.pages.map(([id, name]) => ({ id, name, title: TITLES[id], group: g.id }))) });
  function menu() {
    const ps = all('pages');
    ps.forEach((p) => { if (SECTIONS[p.id]) SECTIONS[p.id][0] = p.title?.trim() || TITLES[p.id]; });
    const tabs = all('tabs').map((t) => { const g = TABS.find((x) => x.id === t.id)?.g; if (g) { g.name = t.name || TABS.find((x) => x.id === t.id).name; g.pages = ps.filter((p) => p.group === t.id && !p.hide && SECTIONS[p.id]).map((p) => [p.id, p.name]); } return !t.hide && g; });
    GROUPS.splice(0, GROUPS.length, ...tabs.filter((g) => g?.pages.length));
  }
  /* Trang đã bỏ khỏi menu mà vẫn mở bằng link: dùng nhóm gốc của nó */
  const homeOf = (sec) => TABS.find((t) => t.id === find('pages', sec)?.group)?.g || TABS[0].g;

  def('home', { title: 'Các khung ở Tổng quan', hint: 'Đổi tên, xếp lại hoặc bỏ khung bạn không cần.', at: ['home'], area: 'Chung', closed: true,
    make: () => [['month', 'Việc hôm nay'], ['habit', 'Thói quen hôm nay'], ['study', 'Học hôm nay'], ['diary', 'Nhật ký hôm nay'], ['expense', 'Tiền hôm nay'], ['overview', 'Sắp tới'], ['goals', 'Mục tiêu'], ['luan', 'Vận khí hôm nay'], ['almanac', 'Hôm nay ngày gì'], ['tarot', 'Tarot hôm nay']].map(([id, name]) => ({ id, name })) });

  /* ---------- Bảng tuỳ biến: trang đang mở trước, rồi mọi thứ còn lại ---------- */
  function open(sec) {
    const item = (label, note, run) => h('button', { type: 'button', class: 'm-plan', onclick: () => { d.close(); run(); } }, h('b', {}, label), note && h('span', { class: 'muted' }, note));
    const one = (x) => item(x.title, `${list(x.id).length} mục${edited(x.id) ? ', đã sửa' : ''}`, () => edit(x.id)), xs = Object.values(defs), here = xs.filter((x) => x.at.includes(sec)), rest = xs.filter((x) => !here.includes(x)), money_ = groupOf(sec).id === 'money';
    const nums = () => item('Các mốc số', 'Mốc để dành, quỹ dự phòng, giờ làm, ngày nhắc hoá đơn', numsDialog), n = Object.keys(peek('settings')?.hidden || {}).length;
    const areas = [...new Set(rest.map((x) => x.area))].sort((a, b) => (b === 'Chung') - (a === 'Chung'));
    const d = dialog('Tuỳ biến', here.length || money_ ? h('section', { class: 'stack' }, h('h3', {}, 'Trang này'), h('div', { class: 'cz-hub' }, money_ && item('Hạn mức chi', 'Chọn mức tháng, tự ra mức mỗi ngày', () => MoneyPages.limitDialog(ui.y, ui.m)), here.map(one), money_ && nums())) : null,
      areas.map((a) => h('section', { class: 'stack' }, h('h3', {}, a), h('div', { class: 'cz-hub' }, rest.filter((x) => x.area === a).map(one), a === 'Tiền' && !money_ ? nums() : null))),
      n ? h('div', { class: 'row' }, btn(`Hiện lại ${n} gợi ý đã ẩn`, () => { delete get('settings').hidden; save('settings'); d.close(); render(); toast('Các gợi ý đã hiện lại.'); }, { kind: 'small' })) : null);
    d.classList.add('cz-dialog');
  }
  return { def, all, list, find, edited, edit, link, num, hidden, tip, menu, homeOf, open, numsDialog, write };
})();
