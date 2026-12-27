/* Ô lệnh chung: tìm mọi thứ, nhảy trang, và ghi nhanh. Ctrl+K hoặc / để tìm, N để ghi nhanh. */
'use strict';
const Find = (() => {
  const { plain } = Smart, RECENT = 'planner-recent';
  const recent = () => { try { return JSON.parse(localStorage.getItem(RECENT) || '[]').filter((x) => SECTIONS[x]); } catch (e) { return []; } };
  const visit = (sec) => localStorage.setItem(RECENT, JSON.stringify([sec, ...recent().filter((x) => x !== sec)].slice(0, 6)));
  /* Từ khác cũng dẫn tới trang đó */
  const ALIAS = { home: 'trang chủ tổng quan hôm nay', month: 'lịch tháng to do việc', schedule: 'lịch giờ tuần google calendar', overview: 'lịch năm sinh nhật sự kiện', diary: 'nhật ký diary bài viết tâm trạng ảnh', goals: 'mục tiêu goal', vision: 'vision board bảng tầm nhìn', quest: 'side quest thử thách', top: 'xếp hạng nhạc phim video', review: 'nhìn lại đánh giá tuần tháng', wrap: 'tổng kết nhìn lại năm wrapped', habit: 'thói quen', study: 'giờ học bấm giờ timer', walk: 'chạy bộ jogging km', syllabus: 'giáo trình bài học', content: 'nội dung', expense: 'thu chi tiền chi tiêu sổ', budget: 'ngân sách hoá đơn hạn mức', wallet: 'ví nợ vay', finance: 'mục tiêu tài chính quỹ hũ', advice: 'cố vấn sức khoẻ tài chính', luan: 'luận giải', natal: 'bản đồ sao chiêm tinh cung hoàng đạo', almanac: 'ngày tốt hoàng đạo âm lịch', tuvi: 'tử vi lá số', tutru: 'tứ trụ bát tự', tarot: 'tarot bài' };

  const actions = () => [
    ['🌗', 'Đổi sáng, tối', 'dark mode light nền', Look.flip],
    ['🎨', 'Đổi giao diện', 'hình nền font màu sticker theme', () => Look.open(section())],
    ['✏️', 'Tuỳ biến trang này', 'sửa danh sách menu', () => Custom.open(section())],
    ['🔔', 'Cài đặt nhắc nhở', 'thông báo reminder', Remind.open],
    ['📥', 'Nhập sao kê ngân hàng', 'csv excel import', Import.open],
    ['💸', 'Ghi một khoản chi tiết', 'thu chi tiền', () => { const t = today(); MoneyPages.txDialog(t.y, t.m); }],
    ['🧩', 'Xếp giờ giúp cho hôm nay', 'lịch tự động', () => Smart.arrange()],
    ['💾', 'Tải bản sao lưu', 'backup dữ liệu json xuất', backup],
    ['⌨️', 'Phím tắt', 'keyboard trợ giúp help', keys],
    ...(wifi ? [['📱', 'Mở trên điện thoại', 'wifi pin', phoneDialog]] : []),
  ].map(([ico, title, words, run]) => ({ group: 'Lệnh', ico, title, hay: `${title} ${words}`, run }));
  function backup() {
    const t = today(), a = h('a', { href: URL.createObjectURL(new Blob([JSON.stringify(db)], { type: 'application/json' })), download: `planner-${iso(t.y, t.m, t.d)}.json` });
    a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); toast('Đã tải bản sao lưu. File này không gồm ảnh; ảnh nằm trong thư mục planner-data/uploads.');
  }

  /* Gom mọi thứ tìm được. Dựng lại mỗi lần mở, dữ liệu cá nhân vài năm vẫn dưới vài chục mili giây */
  function index() {
    const out = [], t = today(), add = (group, ico, title, sub, p, hay, run) => title?.trim() && out.push({ group, ico, title: title.trim().replace(/\s+/g, ' ').slice(0, 140), sub, day: p ? Date.UTC(p.y, p.m - 1, p.d || 1) : 0, hay, run });
    for (const g of GROUPS) for (const [id, label] of g.pages) out.push({ group: 'Trang', ico: '', art: SECTION_ART[id]?.[0], title: SECTIONS[id][0], sub: label === SECTIONS[id][0] ? g.name : `${g.name}, ${label}`, hay: `${SECTIONS[id][0]} ${label} ${ALIAS[id] || ''}`, page: id, run: () => goto(id) });
    out.push(...actions());
    for (const hb of Smart.habitsNow()) { const on = Smart.ticked(hb, t); out.push({ group: 'Thói quen', ico: on ? '✅' : '⬜', title: hb.name, sub: on ? 'Hôm nay đã làm. Bấm để bỏ dấu' : 'Bấm để đánh dấu đã làm hôm nay', hay: hb.name, run: () => Smart.tickHabit(hb, !on) }); }
    for (const r of Todos.rules()) { const [y, m, d] = r.from.split('-').map(Number); add('Việc', '↻', r.text, 'Việc lặp lại', { y, m, d }, r.text, () => Todos.listAll()); }
    for (const [key, doc] of Object.entries(db)) {
      const x = /^([a-z]+)\/(\d+)(?:-(\d+))?$/.exec(key); if (!x || !doc) continue;
      const kind = x[1], y = +x[2], m = +x[3];
      if (kind === 'month') for (const [d, e] of Object.entries(doc.days || {})) {
        const p = { y, m, d: +d };
        for (const td of e.todos || []) add('Việc', td.done ? '✅' : '⬜', td.text, `${Smart.when(p)}${td.at == null ? '' : `, ${Todos.clock(td.at)}`}`, p, td.text, () => { const now = Todos.of(y, m, +d).find((z) => z.id === td.id); if (now) Todos.edit(p, now); else goto('month', y, m); });
        for (const n of Diary.notesOf(e)) add('Nhật ký', '📔', n.title || n.text || (n.photos?.length ? 'Ảnh' : ''), Smart.when(p), p, [n.title, n.text, ...(n.tags || []), ...(n.cms || []).map((c) => c.text)].join(' '), () => Diary.open(y, m, +d));
      }
      if (kind === 'expense') for (const tx of doc.tx || []) { const c = tx.t === 'move' ? { icon: '🔁', name: 'Chuyển ví' } : Money.cat(tx.cat), p = { y, m, d: tx.d }; add('Tiền', c.icon, `${tx.note || c.name}`, `${tx.t === 'in' ? '+' : tx.t === 'out' ? '−' : ''}${money(tx.amt)}, ${Smart.when(p).toLowerCase()}`, p, `${tx.note || ''} ${c.name} ${tx.amt}`, () => { goto('expense', y, m); MoneyPages.txDialog(y, m, tx); }); }
      if (kind === 'overview') for (const [k, text] of Object.entries(doc)) { const [mm, d] = k.split('-').map(Number); add('Sự kiện', '🎈', text, `${d}/${mm}/${y}`, { y, m: mm, d }, text, () => goto('overview', y, mm)); }
      if (kind === 'goals') for (const g of doc.goals || []) { add('Mục tiêu', '🎯', g.title, `${y}, ${goalPct(g)}%`, { y, m: 1 }, `${g.title} ${g.note || ''} ${(g.steps || []).map((z) => z.text).join(' ')}`, () => goto('goals', y)); }
      if (kind === 'quest') for (const q of doc.tiles || []) add('Mục tiêu', '🧭', q.text, `Side Quest ${y}`, { y, m: 1 }, q.text, () => goto('quest', y));
      if (kind === 'vision') for (const a of doc.areas || []) for (const c of a.cells || []) add('Mục tiêu', '🖼️', c?.text, `Vision Board ${y}`, { y, m: 1 }, c?.text, () => goto('vision', y));
      if (kind === 'top') for (const list of Object.values(doc)) if (Array.isArray(list)) list.forEach((z, i) => add('Mục tiêu', '⭐', z.name, `Top ${y}, hạng ${i + 1}${z.by ? `, ${z.by}` : ''}`, { y, m: 1 }, `${z.name} ${z.by || ''} ${z.note || ''}`, () => goto('top', y)));
      if (kind === 'study') { const seen = new Set(); for (const l of [...(doc.logs || [])].reverse()) { const k = plain(l.note); if (!k || seen.has(k)) continue; seen.add(k); const all = doc.logs.filter((z) => plain(z.note) === k); add('Học', '📚', l.note, `${hours(sum(all.map((z) => z.min)))} trong ${y}`, { y, m: l.m, d: l.d }, l.note, () => goto('study', y, l.m)); } }
      if (kind === 'review') { const walk = (o, sub) => { for (const [k, v] of Object.entries(o || {})) { if (typeof v === 'string') add('Nhật ký', '📝', v, sub, { y, m: m || 12 }, v, () => goto('review', y, m || undefined)); else if (v && typeof v === 'object') walk(v, k === 'weeks' || k === 'days' ? sub : `Review ${m ? `${/^\d+$/.test(k) ? `${k}/` : ''}${m}/${y}` : k.split('-').reverse().join('/')}`); } }; walk(doc, `Review ${m ? `tháng ${m}/` : 'năm '}${y}`); }
    }
    for (const b of peek('money')?.bills || []) add('Tiền', '🧾', b.name, `Hoá đơn, ${money(b.amt)} ngày ${b.day}`, null, b.name, () => goto('budget'));
    for (const v of peek('money')?.debts || []) add('Tiền', '🤝', v.name || v.who, 'Vay nợ', null, `${v.name || ''} ${v.who || ''} ${v.note || ''}`, () => goto('wallet'));
    for (const x of out) { x.low = (x.hay || '').toLowerCase().normalize('NFC'); x.flat = plain(x.hay); x.head = plain(x.title); }
    return out;
  }
  /* Mọi từ đều phải có mặt. Gõ có dấu thì chỗ khớp dấu đứng trước */
  function search(list, q) {
    const low = q.toLowerCase().normalize('NFC').trim(), flat = plain(q).trim(), words = flat.split(/\s+/).filter(Boolean);
    if (!words.length) return [];
    const mark = (x) => { if (!words.every((w) => x.flat.includes(w))) return 0; const starts = words.every((w) => new RegExp(`(^|[^a-z0-9])${w.replace(/[^a-z0-9]/g, '\\$&')}`).test(x.flat));
      return 10 + (starts ? 20 : 0) + (x.low.includes(low) ? 14 : 0) + (x.head === flat ? 40 : x.head.startsWith(flat) ? 26 : x.head.includes(flat) ? 10 : 0) + ({ Trang: 16, 'Thói quen': 10, Lệnh: 8 }[x.group] || 0); };
    return list.map((x) => [mark(x), x]).filter(([n, x]) => n >= (['Trang', 'Lệnh'].includes(x.group) ? 30 : 1) || (n && flat.length > 2)).sort((a, b) => b[0] - a[0] || b[1].day - a[1].day);
  }

  const TRY = ['mai 9h họp nhóm', 'cà phê 45k momo', 'học IELTS 45 phút', 'mỗi thứ 2 18h tập gym', 'chạy 3km', 'sinh nhật Lan 15/3'];
  let shown = null;
  function open(mode = 'find', start = '') {
    if (shown) return;
    const all = index(), writing = mode === 'add';
    let rows = [], at = 0, force = null;
    const input = h('input', { type: 'text', class: 'fd-in', role: 'combobox', 'aria-expanded': 'true', 'aria-controls': 'fd-list', 'aria-label': writing ? 'Ghi nhanh' : 'Tìm hoặc ghi nhanh', autocomplete: 'off', spellcheck: 'false', enterkeyhint: 'go', placeholder: writing ? 'Gõ việc, khoản chi, giờ học…' : 'Tìm, hoặc gõ để ghi nhanh', value: start,
      oninput: () => { at = 0; if (!input.value.trim()) force = null; list.refresh(); },
      onkeydown: (e) => {
        if (e.isComposing) return;
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (rows.length) { at = (at + (e.key === 'ArrowDown' ? 1 : -1) + rows.length) % rows.length; paint(); } }
        else if (e.key === 'Enter') { e.preventDefault(); run(rows[at]); }
        else if (e.key === 'Tab' && r_ && !e.shiftKey) { e.preventDefault(); force = r_.can[(r_.can.indexOf(r_.kind) + 1) % r_.can.length]; list.refresh(); }
      } });
    let r_ = null;
    const run = (x) => { if (!x) return; d.close(); x.run(); };
    const paint = () => { box().forEach((el, i) => el.setAttribute('aria-selected', String(i === at))); const el = box()[at]; el?.scrollIntoView({ block: 'nearest' }); if (el) input.setAttribute('aria-activedescendant', el.id); else input.removeAttribute('aria-activedescendant'); };
    const box = () => [...list.querySelectorAll('[role=option]')];
    const row = (x) => { const i = rows.push(x) - 1; return h('button', { type: 'button', role: 'option', tabindex: -1, id: `fd-${i}`, class: 'fd-row', onclick: () => run(x), onpointermove: () => { if (at !== i) { at = i; paint(); } } }, h('i', { 'aria-hidden': 'true' }, x.art ? art(x.art, 'mini') : x.ico), h('span', {}, h('b', {}, x.title), x.sub && h('small', {}, x.sub))); };
    const list = live(() => {
      rows = []; const q = input.value; r_ = Smart.read(q, force);
      if (!r_) { const rec = recent().filter((x) => x !== section()).map((id) => all.find((x) => x.page === id)).filter(Boolean);
        queueMicrotask(paint);
        return [h('div', { class: 'fd-try' }, h('small', { class: 'muted' }, 'Gõ thử'), h('div', { class: 'm-cats' }, TRY.map((s) => h('button', { type: 'button', class: 'm-cat', onclick: () => { input.value = s; force = null; at = 0; list.refresh(); input.focus(); } }, s)))),
          writing ? null : [rec.length ? h('section', {}, h('h3', {}, 'Vừa mở'), rec.map(row)) : null, h('section', {}, h('h3', {}, 'Lệnh'), all.filter((x) => x.group === 'Lệnh').map(row))]]; }
      const got = search(all, q), strong = got[0]?.[0] >= 60 && ['Trang', 'Lệnh', 'Thói quen'].includes(got[0][1].group), first = writing || force || (r_.sure && !strong) || !got.length;
      const add = () => { const r = r_, x = { ico: Smart.KINDS[r.kind][0], title: r.kind === 'money' ? r.cash.note || Money.cat(r.cash.cat).name : r.text, sub: Smart.say(r), run: () => Smart.keep(r) };
        return h('section', { class: 'fd-add' }, h('h3', {}, 'Ghi nhanh'), row(x), h('div', { class: 'pick wrap', role: 'group', 'aria-label': 'Ghi thành' }, r.can.map((k) => h('button', { type: 'button', tabindex: -1, 'aria-pressed': String(k === r.kind), onclick: () => { force = k; at = 0; list.refresh(); input.focus(); } }, Smart.KINDS[k][1])))); };
      const groups = []; for (const [, x] of got) { let g = groups.find((z) => z.name === x.group); if (!g) groups.push(g = { name: x.group, list: [], n: 0 }); g.n++; if (g.list.length < (groups.length === 1 ? 7 : 5)) g.list.push(x); }
      const results = () => groups.map((g) => h('section', {}, h('h3', {}, g.name, g.n > g.list.length ? h('small', { class: 'muted num' }, ` ${g.list.length} trên ${g.n}`) : null), g.list.map(row)));
      const kids = first ? [add(), results()] : [results(), add()];
      queueMicrotask(paint); return kids;
    }, 'fd-list');
    list.id = 'fd-list'; list.setAttribute('role', 'listbox'); list.setAttribute('aria-label', 'Kết quả');
    const d = dialog(writing ? 'Ghi nhanh' : 'Tìm kiếm', h('div', { class: 'fd-top' }, icon(writing ? 'bolt' : 'search'), input), list, h('p', { class: 'fd-keys muted' }, h('kbd', {}, '↑↓'), ' chọn ', h('kbd', {}, 'Enter'), ' mở hoặc ghi ', h('kbd', {}, 'Tab'), ' đổi loại ghi'));
    d.classList.add('fd-dialog'); shown = d; d.addEventListener('close', () => { shown = null; });
    input.focus();
  }

  /* ---------- Phím tắt ---------- */
  function keys() {
    const row = (k, t) => h('li', {}, h('span', {}, k.map((x) => h('kbd', {}, x))), h('span', {}, t));
    dialog('Phím tắt', h('ul', { class: 'fd-help' }, row(['Ctrl', 'K'], 'Tìm kiếm chung, dùng được cả khi đang gõ'), row(['/'], 'Tìm kiếm chung'), row(['N'], 'Ghi nhanh một câu'), row(['1', '…', String(GROUPS.length)], 'Mở nhóm trên thanh menu'), row(['[', ']'], 'Trang trước, trang sau trong nhóm'), row(['D'], 'Đổi sáng, tối'), row(['Esc'], 'Đóng hộp đang mở'), row(['?'], 'Xem bảng này')));
  }
  addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === 'k') { if (!drawn) return; e.preventDefault(); if (shown) shown.close(); else if (!document.querySelector('dialog[open]')) open(); return; }
    if (!drawn || e.ctrlKey || e.metaKey || e.altKey || e.isComposing || e.repeat || document.querySelector('dialog[open]') || e.target.closest?.('input, textarea, select, [contenteditable]')) return;
    const g = groupOf(section()), i = g.pages.findIndex(([id]) => id === section()), n = Number(e.key);
    const run = e.key === '/' ? () => open() : /^n$/i.test(e.key) ? () => open('add') : /^d$/i.test(e.key) ? Look.flip : e.key === '?' ? keys : e.key === '[' && i > 0 ? () => goto(g.pages[i - 1][0]) : e.key === ']' && i >= 0 && i < g.pages.length - 1 ? () => goto(g.pages[i + 1][0]) : n >= 1 && n <= GROUPS.length ? () => goto((GROUPS[n - 1] !== g && GROUPS[n - 1].last) || GROUPS[n - 1].pages[0][0]) : null;
    if (run) { e.preventDefault(); run(); }
  });
  /* Nút trên thanh menu (máy tính) và nút tròn (điện thoại) */
  const bar = () => h('div', { class: 'nav-tools' }, h('button', { type: 'button', class: 'nav-find', 'aria-label': 'Tìm kiếm hoặc ghi nhanh', 'aria-keyshortcuts': 'Control+K', title: 'Ctrl+K', onclick: () => open() }, icon('search'), h('span', {}, 'Tìm'), h('kbd', { 'data-k': 'Ctrl K' })), iconBtn('bell', 'Nhắc nhở', () => Remind.open(), { kind: `nav-bell${Remind.live() ? ' on' : ''}` }));
  const fab = () => h('button', { type: 'button', class: 'fab', 'aria-label': 'Ghi nhanh hoặc tìm', onclick: () => open() }, icon('plus'));
  return { open, visit, bar, fab, index, search, keys };
})();
