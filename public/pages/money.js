/* Sổ thu chi, Ngân sách và hoá đơn, Ví và vay nợ, hũ tiết kiệm */
'use strict';
const MoneyPages = (() => {
  const { cat } = Money;
  const field = (label, el, hint) => h('label', { class: 'm-field' }, h('span', {}, label), el, hint && h('small', { class: 'muted' }, hint));
  const select = (opts, value, onchange) => h('select', { onchange: (e) => onchange?.(e.target.value) }, opts.map(([v, t]) => h('option', { value: v, selected: v === value }, t)));
  const walletOpts = (none = 'Không ghi ví') => [['', none], ...Money.wallets().map((w) => [w.id, `${w.icon} ${w.name}`])];
  const walletName = (id) => Money.wallets().find((w) => w.id === id)?.name;
  const dayName = (y, m, d) => { const t = today(), k = Math.round((new Date(t.y, t.m - 1, t.d) - new Date(y, m - 1, d)) / 864e5); return k === 0 ? 'Hôm nay' : k === 1 ? 'Hôm qua' : `${dow(y, m, d) ? `Thứ ${dow(y, m, d) + 1}` : 'Chủ nhật'}, ${d}/${m}`; };
  const amountOf = (el) => { const n = parseMoney(el.value); return Number.isNaN(n) ? null : n; };
  const amountInput = (value) => h('input', { type: 'text', class: 'money m-amount', inputmode: 'text', autocomplete: 'off', placeholder: '0', value: value ? value.toLocaleString('vi-VN') : '' });

  /* Lưới chọn mục */
  function catPicker(kind, value, onpick) {
    const one = (c) => h('button', { type: 'button', class: 'm-cat', 'aria-pressed': String(c.id === value), onclick: () => { value = c.id; el.querySelectorAll('.m-cat').forEach((b) => b.setAttribute('aria-pressed', String(b === btnOf[c.id]))); onpick(c.id); } }, h('i', {}, c.icon), c.name);
    const btnOf = {}, mk = (id) => (btnOf[id] = one(cat(id)));
    const el = kind === 'in' ? h('div', { class: 'm-cats' }, Money.INCOME.map(([id]) => mk(id)))
      : h('div', { class: 'm-catgroups' }, Money.GROUPS.map(([, name, , list]) => h('div', {}, h('small', { class: 'muted' }, name), h('div', { class: 'm-cats' }, list.map(([id]) => mk(id))))));
    return el;
  }

  /* Thêm hoặc sửa một khoản */
  function txDialog(y, m, tx = null, preset = {}) {
    const t = today(), x = { t: 'out', d: t.y === y && t.m === m ? t.d : 1, cat: '', wallet: Money.wallets()[0]?.id || '', to: '', note: '', ...preset, ...tx };
    const amt = amountInput(x.amt), note = h('input', { type: 'text', value: x.note || '', placeholder: 'Ví dụ: ăn trưa với Lan', autocomplete: 'off', oninput: () => { if (picked) return; const g = Money.guess(note.value, x.t === 'in'); if (g && g !== x.cat) { x.cat = g; kind.refresh(); } } });
    const date = h('input', { type: 'date', value: iso(y, m, x.d) });
    let picked = !!tx;
    const kind = live(() => [
      h('div', { class: 'pick', role: 'group', 'aria-label': 'Loại' }, [['out', 'Chi'], ['in', 'Thu'], ['move', 'Chuyển ví']].map(([v, l]) => h('button', { type: 'button', 'aria-pressed': String(x.t === v), onclick: () => { x.t = v; x.cat = ''; kind.refresh(); } }, l))),
      x.t === 'move' ? h('div', { class: 'm-two' }, field('Từ ví', select(walletOpts('Chọn ví'), x.wallet, (v) => { x.wallet = v; })), field('Sang ví', select(walletOpts('Chọn ví'), x.to, (v) => { x.to = v; })))
        : [catPicker(x.t, x.cat, (id) => { x.cat = id; picked = true; }), field(x.t === 'in' ? 'Vào ví' : 'Trả bằng', select(walletOpts(), x.wallet, (v) => { x.wallet = v; }))]], 'stack');
    const d = dialog(tx ? 'Sửa khoản này' : 'Ghi một khoản', h('form', { class: 'stack', onsubmit: (e) => {
      e.preventDefault();
      const n = amountOf(amt);
      if (!n) { toast('Nhập số tiền trước nhé, ví dụ 45k.'); amt.focus(); return; }
      if (!date.value) { toast('Chọn ngày trước nhé.'); return; }
      if (x.t === 'move' && (!x.wallet || !x.to || x.wallet === x.to)) { toast('Chọn hai ví khác nhau.'); return; }
      const [yy, mm, dd] = date.value.split('-').map(Number);
      const next = { t: x.t, d: dd, amt: n, note: note.value.trim(), wallet: x.wallet || '', ...(x.t === 'move' ? { to: x.to } : { cat: x.cat || (x.t === 'in' ? 'khac' : 'phat') }), ...(x.bill ? { bill: x.bill } : {}) };
      if (picked && x.cat && next.note) Money.learn(next.note, x.cat);
      const same_ = tx && yy === y && mm === m;
      if (same_) { ['cat', 'to'].forEach((k) => delete tx[k]); Object.assign(tx, next); save(Money.monthKey(y, m)); }
      else { if (tx) { const doc = Money.month(y, m); doc.tx = doc.tx.filter((z) => z !== tx); save(Money.monthKey(y, m)); } Money.add(yy, mm, next); }
      d.close(); render();
    } }, field('Số tiền', amt), field('Ghi chú', note), kind, field('Ngày', date),
    h('footer', {}, tx && btn('Xoá', () => { d.close(); removeWithUndo(Money.monthKey(y, m), () => { const doc = Money.month(y, m); doc.tx = doc.tx.filter((z) => z !== tx); }, 'Đã xoá khoản này'); }, { kind: 'm-del' }), btn('Huỷ', () => d.close()), h('button', { type: 'submit', class: 'btn primary' }, 'Lưu'))));
    amt.focus();
  }

  /* Ô gõ nhanh */
  function quickAdd() {
    const input = h('input', { type: 'text', class: 'm-quick-in', placeholder: 'cà phê 45k momo', 'aria-label': 'Ghi nhanh một khoản', autocomplete: 'off', enterkeyhint: 'done', oninput: () => hint.refresh() });
    const hint = live(() => {
      const p = Money.parse(input.value);
      if (!p) return h('p', { class: 'muted' }, 'Gõ như nhắn tin: ', h('b', {}, 'đổ xăng 80k hôm qua'), ', ', h('b', {}, 'lương 15tr ck'), ', ', h('b', {}, 'mừng cưới 500k 20/12'), '.');
      if (!p.amt) return h('p', { class: 'muted' }, 'Thêm số tiền, ví dụ 45k.');
      const c = cat(p.cat);
      return h('p', { class: 'm-preview', role: 'status' }, h('b', { class: `num ${p.t === 'in' ? 'm-in' : ''}` }, `${p.t === 'in' ? '+' : '−'}${money(p.amt)}`), h('span', {}, `${c.icon} ${c.name}${p.sure ? '' : ' (chưa rõ mục, sửa sau được)'}`), h('span', {}, dayName(p.y, p.m, p.d)), h('span', {}, walletName(p.wallet || Money.wallets()[0]?.id) || ''));
    }, 'm-hint');
    return h('form', { class: 'card m-quick', onsubmit: (e) => {
      e.preventDefault();
      const p = Money.parse(input.value);
      if (!p?.amt) { toast('Thêm số tiền nhé, ví dụ: cà phê 45k.'); input.focus(); return; }
      Money.add(p.y, p.m, { t: p.t, d: p.d, amt: p.amt, cat: p.cat, note: p.note, wallet: p.wallet || Money.wallets()[0]?.id || '' });
      ui.y = p.y; ui.m = p.m; saveUi(); render();
      document.querySelector('.m-quick-in')?.focus();
    } }, h('div', { class: 'm-quick-row' }, input, h('button', { type: 'submit', class: 'btn primary' }, icon('plus'), 'Ghi'), btn('Nhập chi tiết', () => txDialog(ui.y, ui.m))), hint);
  }

  /* ---------- Sổ thu chi ---------- */
  let view = 'list', filter = '';
  function overview(y, m) {
    const p = Money.pace(y, m), inc = incomeOf(y, m), over = p.spent > p.limit;
    return h('div', { class: 'm-top' },
      h('section', { class: 'card m-hero' }, art('wallet', 'wm'),
        p.now ? [h('span', { class: 'muted' }, 'Hôm nay còn tiêu được'), h('strong', { class: `m-big num${p.perDay - p.todaySpent < 0 ? ' m-bad' : ''}` }, money(Math.max(0, p.perDay - p.todaySpent))),
          h('p', { class: 'muted' }, p.left < 0 ? 'Hạn mức tháng này đã hết.' : p.todaySpent > p.perDay ? `Hôm nay đã chi ${money(p.todaySpent)}, quá mức ${money(p.perDay)} một ngày.` : `Đã chi ${money(p.todaySpent)} hôm nay. Mức đều là ${money(p.perDay)} mỗi ngày.`)]
          : [h('span', { class: 'muted' }, `Đã chi trong tháng ${m}`), h('strong', { class: 'm-big num' }, money(p.spent))],
        progress(p.spent, p.limit, { label: 'Đã dùng so với hạn mức', over }),
        h('p', { class: over ? 'm-bad' : 'muted' }, `${money(p.spent)} / ${money(p.limit)}`, p.due ? `, còn ${money(p.due)} hoá đơn chưa trả` : '')),
      h('section', { class: 'card m-flow' }, art('coins', 'wm'),
        h('div', {}, h('span', { class: 'muted' }, 'Thu'), h('strong', { class: 'num m-in' }, inc == null ? 'Chưa ghi' : money(inc))),
        h('div', {}, h('span', { class: 'muted' }, 'Chi'), h('strong', { class: 'num' }, money(p.spent))),
        h('div', {}, h('span', { class: 'muted' }, 'Còn lại'), h('strong', { class: `num${inc != null && inc < p.spent ? ' m-bad' : ''}` }, inc == null ? '…' : money(inc - p.spent)))));
  }
  function listView(y, m) {
    const doc = peek(Money.monthKey(y, m)), all = [...(doc?.tx || []), ...Money.outs(y, m).filter((t) => t.table)];
    const box = live(() => {
      const f = filter.trim().toLowerCase();
      const rows = all.filter((t) => !f || `${t.note || ''} ${t.t === 'move' ? 'chuyển ví' : cat(t.cat).name} ${walletName(t.wallet) || ''}`.toLowerCase().includes(f));
      if (!rows.length) return h('p', { class: 'empty' }, f ? 'Không có khoản nào khớp.' : 'Tháng này chưa có khoản nào. Gõ khoản đầu tiên ở ô phía trên.');
      const days = [...new Set(rows.map((t) => t.d))].sort((a, b) => b - a);
      return days.map((d) => { const its = rows.filter((t) => t.d === d).reverse(), total = sum(its.filter((t) => t.t === 'out').map((t) => t.amt));
        return h('section', { class: 'card m-day' }, h('header', {}, h('h3', {}, dayName(y, m, d)), total ? h('span', { class: 'num muted' }, `−${money(total)}`) : null),
          h('ul', {}, its.map((t) => { const c = t.t === 'move' ? { icon: '🔁', name: 'Chuyển ví' } : cat(t.cat);
            const inner = [h('i', { class: 'm-ico' }, c.icon), h('span', { class: 'm-what' }, h('b', {}, t.note || c.name), h('small', { class: 'muted' }, t.table ? 'Từ bảng nhập' : t.t === 'move' ? `${walletName(t.wallet) || '?'} → ${walletName(t.to) || '?'}` : [t.note && c.name, walletName(t.wallet)].filter(Boolean).join(' · '))),
              h('b', { class: `num${t.t === 'in' ? ' m-in' : ''}` }, `${t.t === 'in' ? '+' : t.t === 'out' ? '−' : ''}${money(t.amt)}`)];
            return h('li', {}, t.table ? h('button', { type: 'button', class: 'm-row', onclick: () => { view = 'table'; render(); } }, inner) : h('button', { type: 'button', class: 'm-row', onclick: () => txDialog(y, m, t) }, inner)); }))); });
    }, 'stack');
    return h('div', { class: 'stack' }, all.length > 6 ? h('input', { type: 'search', class: 'tables-search', placeholder: 'Tìm khoản, mục, ví', 'aria-label': 'Tìm khoản', value: filter, oninput: (e) => { filter = e.target.value; box.refresh(); } }) : null, box);
  }
  function reportView(y, m) {
    const g = Money.byGroup(y, m), total = sum(Object.values(g)), b = peek('money')?.budgets || {}, t = today();
    const subs = {}; Money.outs(y, m).forEach((x) => { subs[x.cat] = (subs[x.cat] || 0) + x.amt; });
    const year = Array.from({ length: 12 }, (_, i) => spentOf(y, i + 1)), cap = expenseLimit(), top = Math.max(cap, ...year) * 1.12;
    const daily = Array.from({ length: daysIn(y, m) }, (_, i) => sum(Money.outs(y, m).filter((x) => x.d === i + 1).map((x) => x.amt)));
    return h('div', { class: 'm-report' },
      h('section', { class: 'card stack' }, h('h2', {}, 'Tiền đi đâu'), total ? h('ul', { class: 'm-break' }, Object.entries(g).sort((x, z) => z[1] - x[1]).map(([id, v]) => h('li', {},
        h('details', {}, h('summary', {}, h('i', { class: 'm-ico' }, cat(id).icon), h('span', {}, cat(id).name), h('span', { class: 'num' }, h('b', {}, money(v)), ` ${pct(v, total)}%`), h('div', { class: 'bar' }, h('i', { style: { width: `${Math.max(1, (v / total) * 100)}%` } }))),
          h('ul', {}, Object.entries(subs).filter(([c]) => cat(c).group === id).sort((x, z) => z[1] - x[1]).map(([c, n]) => h('li', {}, h('span', {}, c === id ? 'Nhập ở bảng' : `${cat(c).icon} ${cat(c).name}`), h('span', { class: 'num' }, money(n))))), b[id] ? h('p', { class: 'muted' }, `Ngân sách ${money(b[id])}`) : null)))) : h('p', { class: 'muted' }, 'Tháng này chưa ghi khoản chi nào.')),
      h('div', { class: 'stack' },
        h('section', { class: 'card stack' }, h('h2', {}, `Chi mỗi ngày, tháng ${m}`), columns(daily.map((v, i) => ({ label: i + 1, value: v || null, now: isToday(y, m, i + 1), tip: `${i + 1}/${m}: ${money(v)}` })), { max: Math.max(1e5, ...daily) * 1.1, fmt: moneyShort, label: 'Chi mỗi ngày', every: 5 })),
        h('section', { class: 'card stack' }, h('h2', {}, `Cả năm ${y}`), columns(year.map((v, i) => ({ label: `T${i + 1}`, value: v || null, now: t.y === y && t.m === i + 1, tip: `Tháng ${i + 1}: ${v ? money(v) : 'chưa có chi tiêu'}` })), { max: top, fmt: moneyShort, line: { value: cap, label: `Hạn mức ${moneyShort(cap)}` }, label: `Chi từng tháng năm ${y}` })),
        btn('Tải file Excel (CSV)', () => exportCsv(y), { ico: 'open' })));
  }
  function exportCsv(y) {
    const q = (s) => { const v = String(s ?? ''); return `"${(/^[=+\-@]/.test(v) ? `'${v}` : v).replace(/"/g, '""')}"`; };
    const rows = [['Ngày', 'Loại', 'Nhóm', 'Mục', 'Số tiền', 'Ví', 'Ghi chú'].map(q).join(',')];
    for (let m = 1; m <= 12; m++) [...Money.txs(y, m), ...Money.outs(y, m).filter((t) => t.table)].sort((a, b) => a.d - b.d).forEach((t) => rows.push([q(`${pad(t.d)}/${pad(m)}/${y}`), q({ in: 'Thu', out: 'Chi', move: 'Chuyển' }[t.t]), q(t.t === 'out' ? cat(cat(t.cat).group).name : ''), q(t.t === 'move' ? '' : cat(t.cat).name), t.amt, q(walletName(t.wallet)), q(t.note)].join(',')));
    const a = h('a', { href: URL.createObjectURL(new Blob([`\ufeff${rows.join('\r\n')}`], { type: 'text/csv' })), download: `thu-chi-${y}.csv` });
    a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }
  const tips = (y, m) => { const xs = Money.insights(y, m); return xs.length ? h('div', { class: 'm-tips' }, xs.map(([k, t, s]) => h('section', { class: `card m-tip ${k}` }, h('b', {}, t), h('p', { class: 'muted' }, s)))) : null; };

  PAGES.expense = () => {
    const { y, m } = ui;
    const bills = Money.billsOf(y, m).filter((b) => !b.paid && b.gap <= 5);
    return h('div', { class: 'stack' }, quickAdd(), Advice.strip(), overview(y, m),
      bills.length ? h('a', { class: 'm-alert', href: '#/budget' }, `🔔 ${bills.length} hoá đơn sắp tới hạn hoặc quá hạn: ${bills.map((b) => b.name).join(', ')}`, icon('right')) : null,
      tips(y, m), h('div', { class: 'row' }, h('a', { class: 'btn small', href: '#/advice' }, 'Xem cố vấn tiền bạc', icon('right'))),
      h('div', { class: 'pick m-view', role: 'group', 'aria-label': 'Cách xem' }, [['list', 'Danh sách'], ['report', 'Báo cáo'], ['table', 'Bảng tháng']].map(([v, l]) => h('button', { type: 'button', 'aria-pressed': String(view === v), onclick: () => { view = v; render(); } }, l))),
      view === 'list' ? listView(y, m) : view === 'report' ? reportView(y, m) : PAGES.expenseTable());
  };

  /* ---------- Ngân sách và hoá đơn ---------- */
  const setLimit = (v) => { const s = get('settings'); if (v == null) delete s.expenseLimit; else s.expenseLimit = v; save('settings'); };
  function planDialog(y, m) {
    const last = Array.from({ length: 3 }, (_, i) => { const k = y * 12 + m - 2 - i; return [Math.floor(k / 12), (k % 12) + 1]; }).filter(([a, b]) => spentOf(a, b) > 0);
    const base_ = incomeOf(y, m) ?? incomeOf(...(last[0] || [y, m]));
    const inc = amountInput(base_), round = (n) => Math.round(n / 5e4) * 5e4;
    const use = (limit, b) => { setLimit(round(limit)); const d = get('money'); d.budgets = Object.fromEntries(Object.entries(b).map(([k, v]) => [k, round(v)])); save('money'); dlg.close(); render(); toast('Đã đặt ngân sách. Chỉnh từng nhóm tuỳ ý.'); };
    const need = () => { const n = amountOf(inc); if (!n) { toast('Nhập thu nhập mỗi tháng trước nhé.'); inc.focus(); } return n; };
    const split = (n, r) => Object.fromEntries(Object.entries(r).map(([k, v]) => [k, n * v]));
    const opt = (title, text, run) => h('button', { type: 'button', class: 'm-plan', onclick: run }, h('b', {}, title), h('span', { class: 'muted' }, text));
    const dlg = dialog('Chia ngân sách giúp tôi', field('Thu nhập mỗi tháng', inc),
      h('div', { class: 'stack' },
        opt('50 / 30 / 20', 'Nửa thu nhập cho thiết yếu, 30% cho bản thân và gia đình, để dành 20%.', () => { const n = need(); if (n) use(n * 0.8, split(n, { rental: 0.2, food: 0.2, commute: 0.05, essentials: 0.05, self: 0.15, family: 0.1, unexpected: 0.05 })); }),
        opt('6 chiếc hũ', 'Thiết yếu 55%, học 10%, hưởng thụ 10%, cho đi 5%. Hai hũ tiết kiệm và đầu tư 20% để dành.', () => { const n = need(); if (n) use(n * 0.8, split(n, { rental: 0.22, food: 0.22, commute: 0.06, essentials: 0.13, self: 0.1, family: 0.05, unexpected: 0.02 })); }),
        last.length ? opt('Theo thói quen của bạn', `Lấy trung bình ${last.length} tháng gần nhất rồi bớt 5%.`, () => { const avg = {}; last.forEach(([a, b]) => Object.entries(Money.byGroup(a, b)).forEach(([k, v]) => { avg[k] = (avg[k] || 0) + (v / last.length) * 0.95; })); use(sum(Object.values(avg)), avg); }) : null),
      h('p', { class: 'muted' }, 'Tỷ lệ chỉ là điểm bắt đầu. Ở trọ hay ở cùng gia đình thì phần nhà ở sẽ khác nhau.'));
  }
  function billDialog(b = null) {
    const { y, m } = ui, x = { name: '', amt: 0, day: 5, cat: 'nha', every: 1, wallet: '', from: `${y}-${m}`, until: '', ...b };
    const name = h('input', { type: 'text', value: x.name, placeholder: 'Ví dụ: Tiền trọ', autocomplete: 'off' }), amt = amountInput(x.amt), day = h('input', { type: 'number', min: 1, max: 31, value: x.day }), left = h('input', { type: 'month', value: x.until ? x.until.split('-').map((v) => pad(v)).join('-') : '' });
    const d = dialog(b ? 'Sửa hoá đơn' : 'Thêm hoá đơn định kỳ', !b && h('div', { class: 'row' }, [['Tiền trọ', 'nha', 5], ['Tiền điện', 'dien', 10], ['Tiền nước', 'dien', 10], ['Internet', 'mang', 15], ['Gói điện thoại', 'mang', 1], ['Trả góp', 'phi', 20], ['Netflix', 'giai', 1], ['Gửi bố mẹ', 'bieu', 5]].map(([n, c, dd]) => btn(n, () => { name.value = n; x.cat = c; catSel.value = c; day.value = dd; amt.focus(); }, { kind: 'small' }))),
      h('form', { class: 'stack', onsubmit: (e) => { e.preventDefault();
        const n = amountOf(amt), dd = Number(day.value);
        if (!name.value.trim() || !n || !(dd >= 1 && dd <= 31)) { toast('Điền tên, số tiền và ngày trả nhé.'); return; }
        const next = { ...x, name: name.value.trim(), amt: n, day: dd, until: left.value ? left.value.split('-').map(Number).join('-') : '' };
        if (b) Object.assign(b, next); else Money.list('bills').push({ ...next, id: uid() });
        save('money'); d.close(); render(); } },
      field('Tên', name), h('div', { class: 'm-two' }, field('Số tiền', amt), field('Trả vào ngày', day)),
      (() => { const s = select(Money.GROUPS.flatMap(([, , , l]) => l.map(([id, n, i]) => [id, `${i} ${n}`])), x.cat, (v) => { x.cat = v; }); s.id = 'bill-cat'; return field('Mục', s); })(),
      h('div', { class: 'm-two' }, field('Lặp lại', select([[1, 'Mỗi tháng'], [3, 'Mỗi 3 tháng'], [6, 'Mỗi 6 tháng'], [12, 'Mỗi năm']], x.every, (v) => { x.every = Number(v); })), field('Tháng cuối', left, 'Dành cho trả góp, để trống nếu không có hạn.')),
      field('Trả bằng', select(walletOpts(), x.wallet, (v) => { x.wallet = v; })),
      h('footer', {}, b && btn('Xoá', () => { d.close(); removeWithUndo('money', () => { const k = get('money'); k.bills = k.bills.filter((z) => z.id !== b.id); }, 'Đã xoá hoá đơn'); }, { kind: 'm-del' }), btn('Huỷ', () => d.close()), h('button', { type: 'submit', class: 'btn primary' }, 'Lưu'))));
    const catSel = d.querySelector('#bill-cat');
  }
  const dueText = (b) => (b.paid ? `Đã trả ngày ${b.paid.d}` : b.gap < 0 ? `Quá hạn ${-b.gap} ngày` : b.gap === 0 ? 'Hạn hôm nay' : `Còn ${b.gap} ngày`);
  PAGES.budget = () => {
    const { y, m } = ui, p = Money.pace(y, m), g = Money.byGroup(y, m), b = peek('money')?.budgets || {}, bills = Money.billsOf(y, m), given = sum(Object.values(b));
    const limit = moneyInput(peek('settings')?.expenseLimit, (v) => { setLimit(v); render(); }, { label: 'Hạn mức chi mỗi tháng', placeholder: '11.000.000' });
    const pay = (x) => { const t = today(), d = t.y === y && t.m === m ? t.d : x.day; Money.add(y, m, { t: 'out', d, amt: x.amt, cat: x.cat, note: x.name, wallet: x.wallet || '', bill: x.id }); render(); };
    return h('div', { class: 'm-budget' },
      h('section', { class: 'card stack' }, h('header', { class: 'm-head' }, h('h2', {}, 'Ngân sách'), btn('Chia giúp tôi', () => planDialog(y, m), { kind: 'small' })),
        field('Hạn mức cả tháng', limit, given ? `Đã chia ${money(given)} cho các nhóm${given > p.limit ? `, nhiều hơn hạn mức ${money(given - p.limit)}` : ''}.` : 'Áp dụng cho mọi tháng. Xoá trống để về 11 triệu.'),
        h('ul', { class: 'm-budgets' }, Money.GROUPS.map(([id, name, ico]) => { const v = g[id] || 0, cap = b[id];
          return h('li', {}, h('i', { class: 'm-ico' }, ico), h('div', {}, h('span', {}, h('b', {}, name), h('span', { class: `num ${cap && v > cap ? 'm-bad' : 'muted'}` }, cap ? (v > cap ? `Vượt ${money(v - cap)}` : `Còn ${money(cap - v)}`) : `Đã chi ${money(v)}`)), progress(v, cap || 0, { label: name, over: cap && v > cap })),
            moneyInput(cap, (n) => { const d = (get('money').budgets ??= {}); if (n) d[id] = n; else delete d[id]; save('money'); render(); }, { label: `Ngân sách ${name}`, placeholder: 'Đặt mức' })); }))),
      h('section', { class: 'card stack' }, art('receipt', 'wm'), h('header', { class: 'm-head' }, h('h2', {}, 'Hoá đơn định kỳ'), btn('Thêm', () => billDialog(), { ico: 'plus', kind: 'small' })),
        bills.length ? [h('p', { class: 'muted' }, `Tháng ${m}: ${money(sum(bills.map((x) => x.amt)))}, còn ${money(p.due)} chưa trả.`),
          h('ul', { class: 'm-bills' }, bills.map((x) => h('li', { class: x.paid ? 'paid' : x.gap < 0 ? 'late' : '' }, h('button', { type: 'button', class: 'm-row', onclick: () => billDialog(peek('money').bills.find((z) => z.id === x.id)) }, h('i', { class: 'm-ico' }, cat(x.cat).icon), h('span', { class: 'm-what' }, h('b', {}, x.name), h('small', {}, `Ngày ${x.day}. ${dueText(x)}`)), h('b', { class: 'num' }, money(x.paid?.amt || x.amt))),
            x.paid ? iconBtn('close', 'Bỏ đánh dấu đã trả', () => removeWithUndo(Money.monthKey(y, m), () => { const doc = Money.month(y, m); doc.tx = doc.tx.filter((t) => t.bill !== x.id); }, 'Đã bỏ đánh dấu, khoản chi cũng được gỡ')) : btn('Đã trả', () => pay(x), { ico: 'check', kind: 'small' }))))]
          : h('p', { class: 'muted' }, 'Thêm tiền trọ, điện, nước, internet, trả góp... Planner sẽ nhắc trước hạn và trừ sẵn khỏi số tiền còn được tiêu.')));
  };

  /* ---------- Ví và vay nợ ---------- */
  function walletDialog(w = null) {
    const x = { name: '', icon: '💳', ...w }, name = h('input', { type: 'text', value: x.name, placeholder: 'Ví dụ: Thẻ tín dụng VIB', autocomplete: 'off' });
    const now = moneyInput(w ? Money.balance(w) : null, () => {}, { neg: true, label: 'Số dư', placeholder: '0' });
    const d = dialog(w ? 'Sửa ví' : 'Thêm ví', h('div', { class: 'pick wrap', role: 'group', 'aria-label': 'Hình' }, ['💵', '🏦', '📱', '💳', '🐷', '📈', '🪙'].map((i) => h('button', { type: 'button', 'aria-pressed': String(i === x.icon), onclick: (e) => { x.icon = i; e.target.parentNode.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b === e.target))); } }, i))),
      field('Tên', name), field('Số dư hiện tại', now, 'Gõ số tiền thật đang có. Thẻ tín dụng đang nợ thì gõ số âm.'),
      h('footer', {}, w && Money.wallets().length > 1 && btn('Xoá', () => { d.close(); removeWithUndo('money', () => { const k = get('money'); k.wallets = Money.list('wallets').filter((z) => z.id !== w.id); }, 'Đã xoá ví'); }, { kind: 'm-del' }), btn('Huỷ', () => d.close()), btn('Lưu', () => {
        const n = parseMoney(now.value, true);
        if (!name.value.trim() || Number.isNaN(n)) { toast('Điền tên và số dư nhé.'); return; }
        const list = Money.list('wallets');
        if (w) { const z = list.find((q) => q.id === w.id); Object.assign(z, { name: name.value.trim(), icon: x.icon }); z.start = (z.start || 0) + ((n || 0) - Money.balance(z)); } else { const z = { id: uid(), name: name.value.trim(), icon: x.icon, start: n || 0 }; list.push(z); }
        save('money'); d.close(); render(); }, { kind: 'primary' })));
  }
  const leftOf = (v) => v.amt - sum((v.pays || []).map((p) => p.amt));
  function debtDialog(v = null) {
    const t = today(), x = { dir: 'lent', who: '', amt: 0, date: iso(t.y, t.m, t.d), due: '', note: '', wallet: '', pays: [], ...v };
    const who = h('input', { type: 'text', value: x.who, placeholder: 'Tên', autocomplete: 'off' }), amt = amountInput(x.amt), date = h('input', { type: 'date', value: x.date }), due = h('input', { type: 'date', value: x.due }), note = h('input', { type: 'text', value: x.note, autocomplete: 'off' });
    const pick = live(() => h('div', { class: 'pick', role: 'group', 'aria-label': 'Loại' }, [['lent', 'Tôi cho vay'], ['owed', 'Tôi đi vay']].map(([k, l]) => h('button', { type: 'button', 'aria-pressed': String(x.dir === k), onclick: () => { x.dir = k; pick.refresh(); } }, l))));
    const d = dialog(v ? 'Sửa khoản vay' : 'Thêm khoản vay', pick, h('form', { class: 'stack', onsubmit: (e) => { e.preventDefault();
      const n = amountOf(amt); if (!who.value.trim() || !n) { toast('Điền tên và số tiền nhé.'); return; }
      const next = { ...x, who: who.value.trim(), amt: n, date: date.value, due: due.value, note: note.value.trim() };
      if (v) Object.assign(v, next); else Money.list('debts').push({ ...next, id: uid() });
      save('money'); d.close(); render(); } },
    h('div', { class: 'm-two' }, field('Với ai', who), field('Số tiền', amt), field('Ngày vay', date), field('Hẹn trả', due)), field('Ví', select(walletOpts(), x.wallet, (k) => { x.wallet = k; })), field('Ghi chú', note),
    h('footer', {}, v && btn('Xoá', () => { d.close(); removeWithUndo('money', () => { const k = get('money'); k.debts = k.debts.filter((z) => z.id !== v.id); }, 'Đã xoá khoản vay'); }, { kind: 'm-del' }), btn('Huỷ', () => d.close()), h('button', { type: 'submit', class: 'btn primary' }, 'Lưu'))));
  }
  function payDialog(v) {
    const amt = amountInput(leftOf(v)), t = today(); let wallet = v.wallet || '';
    const d = dialog(v.dir === 'lent' ? `${v.who} trả bạn` : `Bạn trả ${v.who}`, field('Số tiền', amt, `Còn lại ${money(leftOf(v))}. Trả một phần cũng được.`), field('Ví', select(walletOpts(), wallet, (k) => { wallet = k; })),
      h('footer', {}, btn('Huỷ', () => d.close()), btn('Ghi lại', () => { const n = amountOf(amt); if (!n) { toast('Nhập số tiền nhé.'); return; } (v.pays ??= []).push({ id: uid(), date: iso(t.y, t.m, t.d), amt: Math.min(n, leftOf(v)), wallet }); save('money'); d.close(); render(); }, { kind: 'primary' })));
  }
  PAGES.wallet = () => {
    const ws = Money.wallets(), debts = peek('money')?.debts || [], t = today(), now = iso(t.y, t.m, t.d);
    const total = sum(ws.map(Money.balance)), lent = sum(debts.filter((v) => v.dir === 'lent').map(leftOf)), owed = sum(debts.filter((v) => v.dir !== 'lent').map(leftOf));
    const group = (title, dir, empty) => { const xs = debts.filter((v) => (v.dir === 'lent') === (dir === 'lent')).sort((a, b) => (leftOf(a) <= 0) - (leftOf(b) <= 0) || (a.due || '9').localeCompare(b.due || '9'));
      return h('section', { class: 'card stack' }, h('h2', {}, title), xs.length ? h('ul', { class: 'm-bills' }, xs.map((v) => { const l = leftOf(v), late = l > 0 && v.due && v.due < now;
        return h('li', { class: l <= 0 ? 'paid' : late ? 'late' : '' }, h('button', { type: 'button', class: 'm-row', onclick: () => debtDialog(v) }, h('span', { class: 'm-what' }, h('b', {}, v.who), h('small', {}, l <= 0 ? 'Đã trả xong' : [v.due ? `${late ? 'Quá hẹn' : 'Hẹn'} ${v.due.split('-').reverse().join('/')}` : 'Chưa hẹn ngày', v.note].filter(Boolean).join('. '))), h('b', { class: 'num' }, money(l > 0 ? l : v.amt))), l > 0 ? btn(dir === 'lent' ? 'Được trả' : 'Trả nợ', () => payDialog(v), { kind: 'small' }) : null); })) : h('p', { class: 'muted' }, empty)); };
    return h('div', { class: 'stack' },
      h('section', { class: 'card m-worth' }, art('vault', 'wm'), h('div', {}, h('span', { class: 'muted' }, 'Tài sản ròng'), h('strong', { class: 'm-big num' }, money(total + lent - owed))), h('div', {}, h('span', { class: 'muted' }, 'Trong ví'), h('strong', { class: 'num' }, money(total))), h('div', {}, h('span', { class: 'muted' }, 'Người khác nợ bạn'), h('strong', { class: 'num' }, money(lent))), h('div', {}, h('span', { class: 'muted' }, 'Bạn đang nợ'), h('strong', { class: 'num' }, money(owed)))),
      h('div', { class: 'm-wallets' }, ws.map((w) => { const b = Money.balance(w); return h('button', { type: 'button', class: 'card m-wallet', onclick: () => walletDialog(w) }, h('i', { class: 'm-ico' }, w.icon), h('span', {}, w.name), h('strong', { class: `num${b < 0 ? ' m-bad' : ''}` }, money(b))); }),
        h('button', { type: 'button', class: 'm-addcard', onclick: () => walletDialog() }, icon('plus'), 'Thêm ví')),
      h('p', { class: 'muted' }, 'Bấm vào ví để đặt số dư đang có. Mỗi khoản thu chi có ghi ví sẽ tự cộng trừ.'),
      h('div', { class: 'row' }, btn('Chỉnh số tiền', Advice.balances, { ico: 'edit' }), btn('Chuyển giữa hai ví', () => txDialog(t.y, t.m, null, { t: 'move' })), btn('Thêm khoản vay', () => debtDialog(), { ico: 'plus', kind: 'primary' })),
      h('div', { class: 'm-budget' }, group('Người khác nợ bạn', 'lent', 'Cho bạn bè mượn tiền thì ghi vào đây để khỏi quên.'), group('Bạn đang nợ', 'owed', 'Bạn không nợ ai cả.')));
  };

  /* ---------- Hũ tiết kiệm có đích ---------- */
  function nextTet() { const t = today(); for (let k = 0; k < 420; k++) { const d = new Date(t.y, t.m - 1, t.d + k), a = Almanac.lunar(d.getDate(), d.getMonth() + 1, d.getFullYear()); if (k > 20 && a.d === 1 && a.m === 1) return iso(d.getFullYear(), d.getMonth() + 1, d.getDate()); } return ''; }
  const POTS = [['Quỹ Tết', '🧧', 1e7, nextTet], ['Quỹ dự phòng', '🛟', 3e7], ['Du lịch', '✈️', 8e6], ['Mua xe', '🛵', 4e7], ['Đám cưới, hiếu hỉ', '💒', 6e6], ['Điện thoại, laptop', '💻', 2e7], ['Khoá học', '🎓', 1e7]];
  function potDialog(p = null) {
    const x = { name: '', icon: '🎯', target: 0, have: 0, due: '', ...p };
    const name = h('input', { type: 'text', value: x.name, autocomplete: 'off', placeholder: 'Để dành cho việc gì?' }), target = amountInput(x.target), have = amountInput(x.have), due = h('input', { type: 'date', value: x.due });
    const d = dialog(p ? 'Sửa hũ' : 'Thêm hũ tiết kiệm', !p && h('div', { class: 'row' }, POTS.map(([n, i, a, w]) => btn(`${i} ${n}`, () => { name.value = n; x.icon = i; target.value = a.toLocaleString('vi-VN'); due.value = w ? w() : ''; }, { kind: 'small' }))),
      field('Tên', name), h('div', { class: 'm-two' }, field('Cần bao nhiêu', target), field('Đang có', have)), field('Cần trước ngày', due),
      h('footer', {}, p && btn('Xoá', () => { d.close(); removeWithUndo('money', () => { const k = get('money'); k.pots = k.pots.filter((z) => z.id !== p.id); }, 'Đã xoá hũ'); }, { kind: 'm-del' }), btn('Huỷ', () => d.close()), btn('Lưu', () => { const n = amountOf(target); if (!name.value.trim() || !n) { toast('Điền tên và số tiền cần nhé.'); return; } const next = { ...x, name: name.value.trim(), target: n, have: amountOf(have) || 0, due: due.value }; if (p) Object.assign(p, next); else Money.list('pots').push({ ...next, id: uid() }); save('money'); d.close(); render(); }, { kind: 'primary' })));
  }
  function pots() {
    const xs = peek('money')?.pots || [], t = today();
    const card = (p) => { const left = p.target - p.have, [yy, mm] = (p.due || '').split('-').map(Number), months = p.due ? Math.max(1, (yy - t.y) * 12 + mm - t.m) : 0;
      const put = moneyInput(null, (n) => { if (!n) return; p.have = Math.max(0, p.have + n); save('money'); render(); }, { neg: true, label: `Bỏ thêm vào ${p.name}`, placeholder: '+ bỏ thêm, ví dụ 500k' });
      return h('section', { class: 'card m-pot' }, h('header', { class: 'm-head' }, h('h3', {}, `${p.icon} ${p.name}`), iconBtn('edit', 'Sửa hũ', () => potDialog(p))), h('strong', { class: 'num m-mid' }, money(p.have), h('small', { class: 'muted' }, ` / ${moneyShort(p.target)}`)), progress(p.have, p.target, { label: p.name }),
        h('p', { class: 'muted' }, left <= 0 ? '🎉 Đã đủ!' : months ? `Cần để dành ${money(Math.ceil(left / months / 1e4) * 1e4)} mỗi tháng, tới ${p.due.split('-').reverse().join('/')}.` : `Còn ${money(left)} nữa.`), put); };
    return h('section', { class: 'stack' }, h('header', { class: 'm-head' }, h('h2', {}, 'Hũ tiết kiệm'), btn('Thêm hũ', () => potDialog(), { ico: 'plus', kind: 'primary' })), xs.length ? h('div', { class: 'm-wallets m-pots' }, xs.map(card)) : h('p', { class: 'empty' }, 'Tạo hũ cho Tết, du lịch hay quỹ dự phòng. Planner tính mỗi tháng cần để dành bao nhiêu.'));
  }
  return { pots, quickAdd };
})();
