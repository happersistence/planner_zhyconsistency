/* Content, Syllabus Adjustment (bảng tự thêm cột) và Expense Tracker. */
'use strict';
{
  /* ================= Bảng tự thêm cột ================= */
  const TYPES = { text: 'Chữ', link: 'Link', checkbox: 'Checkbox' };
  const queries = {}; // key -> chữ đang tìm, giữ qua các lần vẽ lại

  const makeDoc = (cols) => () => ({
    cols: cols.map(([name, type]) => ({ id: uid(), name, type })),
    rows: Array.from({ length: 5 }, () => ({ id: uid(), cells: {} })),
  });
  /* Chỉ trả về địa chỉ http/https hợp lệ, còn lại trả về '' */
  const toHref = (raw) => {
    const s = String(raw || '').trim();
    const explicit = /^https?:\/\//i.test(s);
    if (!s || (!explicit && (/\s/.test(s) || /^[a-z][a-z\d+.-]*:(?!\d)/i.test(s)))) return '';
    try {
      const u = new URL(explicit ? s : `https://${s}`);
      if (!/^https?:$/.test(u.protocol)) return '';
      return explicit || u.hostname === 'localhost' || /[^.]\.[^.]/.test(u.hostname) ? u.href : '';
    } catch (e) { return ''; }
  };
  const fold = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase();
  const isBlank = (row, cols) => !cols.some((c) => (c.type === 'checkbox' ? row.cells[`${c.id}:c`] : row.cells[c.id]));
  const composing = (e) => e.isComposing || e.keyCode === 229;

  const columnDialog = (key, doc, col) => {
    const isNew = !col;
    const name = h('input', { type: 'text', value: col?.name || '', placeholder: 'Ví dụ: Ghi chú', autocomplete: 'off', 'aria-describedby': 'tables-colerr' });
    const err = h('p', { id: 'tables-colerr', class: 'tables-err', role: 'alert' });
    const types = h('div', { class: 'tables-types', role: 'radiogroup', 'aria-label': 'Định dạng' }, Object.entries(TYPES).map(([id, label]) =>
      h('label', {}, h('input', { type: 'radio', name: 'tables-type', value: id, checked: (col?.type || 'text') === id }), label)));
    let focusId = col?.id;
    const submit = () => {
      const label = name.value.trim();
      if (!label) { err.textContent = 'Đặt tên cho cột đã nhé.'; name.focus(); return; }
      const type = types.querySelector('input:checked').value;
      if (isNew) {
        const c = { id: uid(), name: label, type };
        doc.cols.push(c); focusId = c.id;
      } else Object.assign(col, { name: label, type });
      save(key); render(); d.close();
    };
    name.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !composing(e)) { e.preventDefault(); submit(); } });

    let left, right;
    const syncMoves = () => {
      const i = doc.cols.indexOf(col);
      left.disabled = i <= 0; right.disabled = i >= doc.cols.length - 1;
    };
    const move = (step) => {
      const i = doc.cols.indexOf(col), j = i + step;
      if (i < 0 || j < 0 || j >= doc.cols.length) return;
      doc.cols.splice(i, 1); doc.cols.splice(j, 0, col);
      save(key); render(); syncMoves();
      const [same, other] = step < 0 ? [left, right] : [right, left];
      (same.disabled ? other : same).focus();
    };
    const remove = () => {
      focusId = null;
      d.close();
      removeWithUndo(key, () => {
        doc.cols = doc.cols.filter((c) => c !== col);
        doc.rows.forEach((r) => { delete r.cells[col.id]; delete r.cells[`${col.id}:c`]; });
      }, `Đã xoá cột ${col.name}`);
    };
    const tools = isNew ? null : h('div', { class: 'row' },
      left = btn('Sang trái', () => move(-1), { ico: 'left', kind: 'small' }),
      right = btn('Sang phải', () => move(1), { ico: 'right', kind: 'small' }),
      btn('Xoá cột', remove, { ico: 'trash', kind: 'small tables-del', disabled: doc.cols.length < 2, title: doc.cols.length < 2 ? 'Bảng cần ít nhất một cột' : null }));
    if (!isNew) syncMoves();

    const d = dialog(isNew ? 'Thêm cột' : 'Sửa cột',
      h('label', { class: 'tables-field' }, h('span', {}, 'Tên cột'), name), err,
      h('div', { class: 'tables-field' }, h('span', {}, 'Định dạng'), types,
        !isNew && h('small', { class: 'muted' }, 'Đổi định dạng không làm mất nội dung đã nhập.')),
      tools,
      h('footer', {}, btn('Huỷ', () => d.close()), btn(isNew ? 'Thêm cột' : 'Lưu', submit, { kind: 'primary' })));
    // Trang có thể đã vẽ lại nên trả focus về nút của cột vừa sửa
    d.addEventListener('close', () => {
      const t = focusId && document.querySelector(`[data-colmenu="${focusId}"]`);
      if (t) t.focus();
    });
    name.focus();
  };

  const tablePage = (key, defaults) => () => {
    const doc = get(key, makeDoc(defaults));
    doc.cols ??= []; doc.rows ??= [];
    doc.rows.forEach((r) => { r.cells ??= {}; });
    const { cols, rows } = doc;
    const lines = []; // [{row, tr}]

    const counters = [];
    const counter = (col) => {
      const el = live(() => {
        const used = rows.filter((r) => !isBlank(r, cols));
        return h('small', { class: 'num', title: 'Số dòng đã tick' }, `${used.filter((r) => r.cells[`${col.id}:c`]).length}/${used.length}`);
      });
      counters.push(el);
      return el;
    };
    const setCell = (row, id, v) => {
      if (v) row.cells[id] = v; else delete row.cells[id];
      save(key);
      counters.forEach((c) => c.refresh());
    };

    const addRow = (colId = cols[0]?.id) => {
      const row = { id: uid(), cells: {} };
      rows.push(row);
      queries[key] = '';
      save(key); render();
      document.querySelector(`[data-row="${row.id}"] [data-col="${colId}"]`)?.focus();
    };
    const onkey = (row, col) => (e) => {
      if (e.key !== 'Enter' || e.shiftKey || e.ctrlKey || e.altKey || composing(e)) return;
      e.preventDefault();
      const shown = lines.filter((l) => !l.tr.hidden);
      const next = shown[shown.findIndex((l) => l.row === row) + 1];
      if (next) next.tr.querySelector(`[data-col="${col.id}"]`)?.focus();
      else if (!queries[key]) addRow(col.id);
    };

    const linkCell = (row, col, label) => {
      const a = h('a', { class: 'ibtn', target: '_blank', rel: 'noopener noreferrer', 'aria-label': `Mở link: ${label}`, title: 'Mở link' }, icon('open'));
      const note = h('small', { class: 'tables-badlink' }, 'Chưa đúng dạng link');
      const input = h('input', {
        type: 'text', inputmode: 'url', class: 'plain', value: row.cells[col.id] || '', placeholder: 'Dán link', spellcheck: 'false', autocomplete: 'off',
        'aria-label': label, 'data-col': col.id, onkeydown: onkey(row, col),
        oninput: () => { setCell(row, col.id, input.value.trim()); sync(false); }, onchange: () => sync(true),
      });
      // Đang gõ dở thì chưa báo sai, chờ rời ô
      const sync = (judge) => {
        const href = toHref(input.value);
        a.hidden = !href;
        if (href) a.href = href; else a.removeAttribute('href');
        const bad = !href && !!input.value.trim();
        if (judge || !bad) { note.hidden = !bad; input.setAttribute('aria-invalid', String(bad)); }
      };
      sync(true);
      return h('div', { class: 'tables-link' }, input, a, note);
    };
    const cell = (row, col, i) => {
      const label = `${col.name}, dòng ${i + 1}`;
      if (col.type === 'link') return linkCell(row, col, label);
      if (col.type === 'checkbox') {
        return h('label', { class: 'tables-check' }, h('input', { type: 'checkbox', checked: !!row.cells[`${col.id}:c`], 'aria-label': label, 'data-col': col.id, onkeydown: onkey(row, col), onchange: (e) => setCell(row, `${col.id}:c`, e.target.checked) }));
      }
      return autoText(row.cells[col.id], (v) => setCell(row, col.id, v), { label, class: 'auto plain', spellcheck: 'false', 'data-col': col.id, onkeydown: onkey(row, col) });
    };
    const removeRow = (row, i) => {
      removeWithUndo(key, () => { rows.splice(rows.indexOf(row), 1); }, 'Đã xoá dòng');
      const dels = document.querySelectorAll('.tables-grid tbody .tables-act button');
      dels[Math.min(i, dels.length - 1)]?.focus();
    };

    rows.forEach((row, i) => lines.push({ row, tr: h('tr', { 'data-row': row.id },
      cols.map((c) => h('td', { class: `tables-${c.type}` }, cell(row, c, i))),
      h('td', { class: 'tables-act' }, iconBtn('trash', `Xoá dòng ${i + 1}`, () => removeRow(row, i)))) }));

    const table = h('table', { class: 'tables-grid' },
      h('thead', {}, h('tr', {},
        cols.map((c) => h('th', { scope: 'col', class: `tables-h-${c.type}` }, h('div', {}, h('span', {}, c.name), c.type === 'checkbox' && counter(c),
          iconBtn('edit', `Sửa cột ${c.name}`, () => columnDialog(key, doc, c), { 'data-colmenu': c.id, 'aria-haspopup': 'dialog' })))),
        h('td', { class: 'tables-act' }))),
      h('tbody', {}, lines.map((l) => l.tr)));

    const found = h('p', { class: 'muted num', role: 'status' });
    const filter = () => {
      const q = fold((queries[key] || '').trim());
      let n = 0;
      for (const { row, tr } of lines) {
        tr.hidden = !!q && !cols.some((c) => c.type !== 'checkbox' && fold(row.cells[c.id] || '').includes(q));
        if (!tr.hidden) n++;
      }
      found.textContent = !q ? '' : n ? `${n} dòng khớp` : 'Không có dòng nào khớp';
    };
    const search = h('input', { type: 'search', class: 'tables-search', placeholder: 'Tìm trong bảng', 'aria-label': 'Tìm trong bảng', value: queries[key] || '',
      oninput: () => { queries[key] = search.value; filter(); growAll(table); } });
    filter();

    return h('div', { class: 'stack' },
      h('div', { class: 'row' }, search, btn('Thêm cột', () => columnDialog(key, doc), { ico: 'plus' }), found),
      h('div', { class: 'scroll tables-scroll', 'data-scroll': key }, table,
        !rows.length && h('p', { class: 'tables-none muted' }, 'Bảng đang trống. Thêm dòng đầu tiên nhé.')),
      h('div', { class: 'row' }, btn('Thêm dòng', () => addRow(), { ico: 'plus', kind: 'primary' }),
        h('span', { class: 'muted' }, 'Enter để xuống dòng kế tiếp, Shift+Enter để ngắt dòng trong ô chữ.')));
  };

  PAGES.content = tablePage('content', [['Kênh', 'text'], ['Skill', 'text'], ['Link', 'link'], ['Design', 'link']]);
  PAGES.syllabus = tablePage('syllabus', [['Unit', 'text'], ['Skill', 'text'], ['Link', 'link'], ['Design', 'link'], ['Đã chỉnh', 'checkbox']]);

  /* ================= Expense Tracker ================= */
  const plainNum = (n) => Math.round(n).toLocaleString('vi-VN');
  /* Đỉnh trục tròn số, chừa chỗ phía trên đường hạn mức */
  const axisTop = (n) => {
    if (!(n > 0)) return 1e6;
    const x = n * 1.08, step = 10 ** Math.floor(Math.log10(x)) / 5;
    return Math.ceil(x / step) * step;
  };
  let shown = '';

  PAGES.expense = () => {
    const { y, m } = ui;
    const key = `expense/${y}-${m}`;
    const doc = get(key, () => ({ income: null, saved: null, days: {} }));
    doc.days ??= {};
    const n = daysIn(y, m);
    const lives = [];
    const watch = (fn, cls) => { const el = live(fn, cls); lives.push(el); return el; };
    const dayTotal = (d) => sum(Object.values(doc.days[d] || {}));
    const catTotal = (id) => sum(Object.values(doc.days).map((d) => d[id]));

    /* --- Bảng theo ngày --- */
    const dayCells = {}, catCells = {}, inputs = {};
    const grand = h('td', { class: 'expense-total' });
    const setCell = (d, cat, v) => {
      const day = (doc.days[d] ??= {});
      if (v == null) delete day[cat]; else day[cat] = v;
      if (!Object.keys(day).length) delete doc.days[d];
      save(key); refresh();
    };
    const onkey = (d, cat) => (e) => {
      if (composing(e)) return;
      const step = e.key === 'ArrowDown' || (e.key === 'Enter' && !e.shiftKey) ? 1 : e.key === 'ArrowUp' || e.key === 'Enter' ? -1 : 0;
      if (!step) return;
      e.preventDefault();
      const next = inputs[`${d + step}-${cat}`];
      if (next) next.focus(); else { e.target.blur(); e.target.focus(); }
    };
    const dayRow = (d) => {
      const wd = dow(y, m, d), now = isToday(y, m, d);
      return h('tr', { class: now ? 'now' : wd % 6 === 0 ? 'weekend' : '', 'aria-current': now ? 'date' : null },
        h('th', { scope: 'row' }, h('span', {}, DOW[wd]), h('b', {}, d)),
        EXPENSE_CATS.map(([id, name]) => h('td', {}, inputs[`${d}-${id}`] = moneyInput(doc.days[d]?.[id], (v) => setCell(d, id, v),
          { label: `${name}, ngày ${d}`, placeholder: '', class: 'money plain', onkeydown: onkey(d, id) }))),
        dayCells[d] = h('td', { class: 'expense-total' }));
    };
    const box = h('div', { class: 'scroll expense-scroll', 'data-scroll': 'expense' }, h('table', { class: 'expense-grid' },
      h('thead', {}, h('tr', {}, h('th', { scope: 'col' }, 'Ngày'), EXPENSE_CATS.map(([, name]) => h('th', { scope: 'col' }, name)), h('th', { scope: 'col' }, 'Tổng ngày'))),
      h('tbody', {}, Array.from({ length: n }, (_, i) => dayRow(i + 1))),
      h('tfoot', {}, h('tr', {}, h('th', { scope: 'row' }, 'Tổng tháng'), EXPENSE_CATS.map(([id]) => (catCells[id] = h('td', {}))), grand))));

    /* --- Tổng kết --- */
    const income = moneyInput(doc.income, (v) => { doc.income = v; save(key); refresh(); }, { label: 'Kiếm được trong tháng', placeholder: 'Ví dụ: 15tr' });
    const saved = moneyInput(doc.saved, (v) => { doc.saved = v; save(key); refresh(); }, { neg: true, label: 'Để dành trong tháng', placeholder: '', 'aria-describedby': 'expense-savedhint' });
    const limit = moneyInput(peek('settings')?.expenseLimit, (v) => {
      const s = get('settings');
      if (v == null) delete s.expenseLimit; else s.expenseLimit = v;
      save('settings'); refresh();
    }, { label: 'Hạn mức chi mỗi tháng', placeholder: '11.000.000', 'aria-describedby': 'expense-limithint' });

    const savedHint = () => {
      const auto = doc.income == null ? null : doc.income - spentOf(y, m);
      if (doc.saved != null) return `Đang dùng số bạn gõ. Xoá trống để quay lại tự tính${auto == null ? '' : ` (${money(auto)})`}.`;
      if (auto == null) return 'Nhập Kiếm được để tự tính, hoặc gõ số để dành vào đây.';
      return `${auto < 0 ? 'Đang chi nhiều hơn kiếm được. ' : ''}Tự tính: kiếm được trừ đã chi. Gõ số để ghi đè, xoá trống để quay lại tự tính.`;
    };
    const capView = () => {
      const cap = expenseLimit(), spent = spentOf(y, m), left = cap - spent, over = left < 0;
      const near = !over && cap > 0 && spent >= cap * 0.8;
      const used = cap > 0 ? `Đã dùng ${pct(spent, cap)}%` : 'Hạn mức đang là 0 đ';
      return [
        cap > 0 ? progress(spent, cap, { label: 'Đã dùng so với hạn mức', over }) : progress(over ? 1 : 0, 1, { label: 'Đã dùng so với hạn mức', over }),
        h('p', { class: `expense-msg${over ? ' over' : near ? ' near' : ''}`, role: 'status' },
          h('strong', { class: 'num' }, over ? `Vượt hạn mức ${money(-left)}` : left === 0 ? 'Vừa chạm hạn mức' : `Còn ${money(left)}`),
          h('span', { class: 'num' }, near && left > 0 ? `${used}, sắp tới hạn mức rồi, chi nhẹ tay chút nhé.` : `${used}.`)),
      ];
    };
    const field = (label, input, ...rest) => h('div', { class: 'expense-field' }, h('span', { 'aria-hidden': 'true' }, label), input, ...rest);
    const summary = h('div', { class: 'expense-summary' },
      h('section', { class: 'card expense-flow', 'aria-label': 'Thu chi trong tháng' },
        field('Kiếm được', income),
        h('div', { class: 'expense-field' }, h('span', {}, 'Đã chi'), watch(() => h('strong', { class: 'num' }, money(spentOf(y, m))))),
        field('Để dành', saved, h('small', { id: 'expense-savedhint' }, watch(savedHint)))),
      h('section', { class: 'card expense-cap', 'aria-label': 'Hạn mức chi tiêu' },
        field('Hạn mức mỗi tháng', limit),
        watch(capView, 'expense-capview'),
        h('small', { id: 'expense-limithint', class: 'muted' }, 'Áp dụng cho mọi tháng. Xoá trống để về 11 triệu.')));

    /* --- Biểu đồ --- */
    const breakdown = watch(() => {
      const total = sum(EXPENSE_CATS.map(([id]) => catTotal(id)));
      if (!total) return h('p', { class: 'muted' }, 'Tháng này chưa ghi khoản chi nào.');
      const items = EXPENSE_CATS.map(([id, name]) => [name, catTotal(id)]).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]);
      return h('ul', { class: 'expense-break' }, items.map(([name, v]) => h('li', {},
        h('span', {}, name), h('span', { class: 'num' }, h('b', {}, money(v)), ` ${v / total < 0.005 ? '<1' : pct(v, total)}%`),
        h('div', { class: 'bar', 'aria-hidden': 'true' }, h('i', { style: { width: `${Math.max((v / total) * 100, 1)}%` } })))));
    });
    const yearChart = watch(() => {
      const cap = expenseLimit(), t = today();
      const totals = Array.from({ length: 12 }, (_, i) => spentOf(y, i + 1));
      return columns(totals.map((v, i) => ({
        label: `T${i + 1}`, value: v || null, now: t.y === y && t.m === i + 1,
        tip: `Tháng ${i + 1}: ${!v ? 'chưa có chi tiêu' : `${money(v)}${v > cap ? `\nVượt hạn mức ${money(v - cap)}` : ''}`}`,
      })), { max: axisTop(Math.max(cap, ...totals)), fmt: moneyShort, line: { value: cap, label: `Hạn mức ${moneyShort(cap)}` }, label: `Tổng chi từng tháng trong năm ${y}` });
    });

    const refresh = () => {
      for (let d = 1; d <= n; d++) dayCells[d].textContent = doc.days[d] ? plainNum(dayTotal(d)) : '';
      EXPENSE_CATS.forEach(([id]) => { catCells[id].textContent = plainNum(catTotal(id)); });
      grand.textContent = plainNum(spentOf(y, m));
      saved.placeholder = doc.income == null ? 'Tự tính' : plainNum(doc.income - spentOf(y, m));
      lives.forEach((l) => l.refresh());
    };
    refresh();

    // Vừa mở trang hoặc đổi tháng: cuộn bảng tới hôm nay (chạy sau khi render() trả lại vị trí cuộn cũ)
    if (drawn !== 'expense' || shown !== key) {
      queueMicrotask(() => {
        const row = box.querySelector('tr.now');
        box.scrollTop = row ? row.offsetTop - box.clientHeight / 2 : 0;
      });
    }
    shown = key;

    return h('div', { class: 'stack' }, summary,
      h('p', { class: 'muted' }, 'Gõ nhanh được 50k, 1.5tr hoặc 50k+30k. Enter để xuống ngày kế tiếp.'),
      box,
      h('div', { class: 'expense-charts' },
        h('section', { class: 'card stack' }, h('h2', {}, `Tháng ${m} chi vào đâu`), breakdown),
        h('section', { class: 'card stack' }, h('h2', {}, `Cả năm ${y}`), yearChart)));
  };
}
