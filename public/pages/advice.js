/* Cố vấn tiền bạc: điểm sức khoẻ tài chính, gợi ý theo số liệu thật, cách chia tiền, máy tính nhỏ, lý thuyết. Và hộp chỉnh số tiền hiện có */
'use strict';
const Advice = (() => {
  const { cat } = Money;
  const field = (label, el, hint) => h('label', { class: 'm-field' }, h('span', {}, label), el, hint && h('small', { class: 'muted' }, hint));
  const input = (value, oninput, placeholder = '0') => h('input', { type: 'text', class: 'money', autocomplete: 'off', placeholder, value: value ? Math.round(value).toLocaleString('vi-VN') : '', oninput });
  const num = (el) => { const n = parseMoney(el.value); return Number.isNaN(n) ? null : n; };
  const nice = (n) => Math.round(n / 1e4) * 1e4;

  /* ---------- Chỉnh số tiền hiện có ---------- */
  function balances() {
    const ws = Money.wallets(), rows = ws.map((w) => ({ w, now: Money.balance(w), el: null })), t = today();
    let how = 'fix';
    const total = h('strong', { class: 'num' }), redo = () => { total.textContent = money(sum(rows.map((r) => parseMoney(r.el.value, true) || 0))); };
    rows.forEach((r) => { r.el = h('input', { type: 'text', class: 'money', autocomplete: 'off', 'aria-label': `Số tiền trong ${r.w.name}`, value: r.now.toLocaleString('vi-VN'), onfocus: (e) => e.target.select(), oninput: redo }); });
    const HOW = { fix: 'Số dư khớp ngay, sổ thu chi giữ nguyên.', log: 'Phần lệch được ghi thành một khoản thu hoặc chi hôm nay.', reset: 'Bắt đầu tính lại từ hôm nay. Khoản cũ vẫn còn trong sổ nhưng không cộng trừ vào ví nữa.' };
    const mode = live(() => [h('div', { class: 'pick wrap', role: 'group', 'aria-label': 'Cách chỉnh' }, [['fix', 'Chỉ sửa số'], ['log', 'Ghi phần lệch'], ['reset', 'Tính lại từ đầu']].map(([v, l]) => h('button', { type: 'button', 'aria-pressed': String(how === v), onclick: () => { how = v; mode.refresh(); } }, l))), h('p', { class: 'muted' }, HOW[how])], 'stack');
    const d = dialog('Số tiền đang có', h('p', { class: 'muted' }, 'Gõ số thật trong từng ví. Thẻ tín dụng đang nợ thì gõ số âm.'), h('div', { class: 'ad-rows' }, rows.map((r) => h('label', {}, h('i', { class: 'm-ico' }, r.w.icon), h('span', {}, r.w.name), r.el))), h('p', { class: 'm-head' }, 'Tổng cộng', total), mode,
      h('footer', {}, btn('Đưa hết về 0', () => { rows.forEach((r) => { r.el.value = '0'; }); redo(); }), btn('Lưu', () => {
        const next = rows.map((r) => parseMoney(r.el.value, true)); if (next.some((n) => Number.isNaN(n))) { toast('Có ô chưa đúng số tiền. Thử gõ như 1.5tr hoặc 500k.'); return; }
        const key = Money.monthKey(t.y, t.m), before = { money: structuredClone(db.money), [key]: structuredClone(db[key]) }, list = Money.list('wallets');
        rows.forEach((r, i) => { const w = list.find((q) => q.id === r.w.id), n = next[i] || 0, gap = n - r.now;
          if (how === 'log') { if (gap) Money.add(t.y, t.m, { t: gap > 0 ? 'in' : 'out', d: t.d, amt: Math.abs(gap), cat: gap > 0 ? 'khac' : 'phat', note: `Điều chỉnh ${w.name}`, wallet: w.id }); return; }
          if (how === 'reset') w.since = iso(t.y, t.m, t.d);
          w.start = (w.start || 0) + (n - Money.balance(w)); });
        save('money'); d.close(); render(); toast('Đã chỉnh số tiền.', { label: 'Hoàn tác', run: () => { for (const [k, v] of Object.entries(before)) { db[k] = v; save(k); } render(); } });
      }, { kind: 'primary' })),
      h('details', {}, h('summary', {}, 'Làm lại sổ của tháng đang xem'), h('div', { class: 'stack' }, h('p', { class: 'muted' }, `Xoá mọi khoản thu chi của tháng ${ui.m}/${ui.y}.`), btn(`Xoá sổ tháng ${ui.m}`, () => { d.close(); removeWithUndo(Money.monthKey(ui.y, ui.m), () => { db[Money.monthKey(ui.y, ui.m)] = { days: {}, tx: [] }; }, `Đã xoá sổ tháng ${ui.m}/${ui.y}`); }, { ico: 'trash', kind: 'small m-del' }))));
    redo();
  }
  /* Thẻ nhỏ ở đầu Sổ thu chi */
  const strip = () => h('section', { class: 'card ad-strip' }, h('div', {}, h('span', { class: 'muted' }, 'Đang có'), h('strong', { class: 'num' }, money(sum(Money.wallets().map(Money.balance))))), h('div', { class: 'ad-mini' }, Money.wallets().map((w) => h('span', {}, `${w.icon} ${w.name} `, h('b', { class: 'num' }, moneyShort(Money.balance(w)))))), btn('Chỉnh số tiền', balances, { ico: 'edit', kind: 'small' }));

  /* ---------- Số liệu nền: trung bình các tháng đã qua, tối đa 3 ---------- */
  const back = (y, m, n) => Array.from({ length: n }, (_, i) => { const k = y * 12 + m - 2 - i; return [Math.floor(k / 12), (k % 12) + 1]; });
  function facts(y, m) {
    const past = back(y, m, 3).filter(([a, b]) => spentOf(a, b) > 0), use = past.length ? past : spentOf(y, m) > 0 ? [[y, m]] : [], avg = (fn) => (use.length ? sum(use.map(([a, b]) => fn(a, b))) / use.length : 0);
    const incs = [[y, m], ...past].map(([a, b]) => incomeOf(a, b)).filter((v) => v > 0), inc = incs.length ? sum(incs) / incs.length : null, spend = avg(spentOf), g = {};
    use.forEach(([a, b]) => Object.entries(Money.byGroup(a, b)).forEach(([k, v]) => { g[k] = (g[k] || 0) + v / use.length; }));
    const need = sum(Custom.all('mgroups').filter((x) => x.kind === 'need').map((x) => g[x.id])), money_ = peek('money') || {}, left = (v) => v.amt - sum((v.pays || []).map((p) => p.amt));
    const debts = (money_.debts || []).filter((v) => v.dir !== 'lent' && left(v) > 0).map((v) => ({ ...v, left: left(v) })), have = sum(Money.wallets().map(Money.balance).filter((b) => b > 0)), pots = money_.pots || [], safe = sum(pots.filter((p) => /dự phòng|khẩn cấp/i.test(p.name)).map((p) => p.have));
    return { months: use.length, inc, spend, g, need, debts, owe: sum(debts.map((v) => v.left)), have, safe, pots, bills: Money.billsOf(y, m) };
  }
  /* Bốn thước đo quen dùng; thiếu số thì bỏ qua, không chấm bừa */
  function score(y, m, f = facts(y, m)) {
    const p = Money.pace(y, m), xs = [];
    const put = (name, v, text) => xs.push({ name, v: v == null ? null : Math.round(clamp(v, 0, 100)), text });
    const rate = f.inc && f.months ? (f.inc - f.spend) / f.inc : null;
    put('Để dành', rate == null ? null : rate / (Custom.num('save') / 100) * 100, rate == null ? 'Ghi thu nhập để tính.' : `${rate < 0 ? 'Chi nhiều hơn thu' : `Giữ lại ${Math.round(rate * 100)}% thu nhập`}, mốc của bạn là ${Custom.num('save')}%.`);
    const months = f.need ? (f.safe || f.have) / f.need : null;
    put('Dự phòng', months == null ? null : months / Custom.num('months') * 100, months == null ? 'Ghi vài khoản chi để tính.' : `Nếu mất thu nhập, sống được khoảng ${months.toLocaleString('vi-VN', { maximumFractionDigits: 1 })} tháng. Mốc của bạn là ${Custom.num('months')} tháng.`);
    put('Nợ', f.inc ? 100 - f.owe / (f.inc * 3) * 100 : f.owe ? null : 100, f.owe ? `Đang nợ ${money(f.owe)}${f.inc ? `, bằng ${(f.owe / f.inc).toLocaleString('vi-VN', { maximumFractionDigits: 1 })} tháng thu nhập` : ''}.` : 'Không có nợ.');
    put('Giữ hạn mức', p.day && p.limit ? (p.forecast || p.spent) <= p.limit ? 100 : 100 - ((p.forecast || p.spent) - p.limit) / p.limit * 200 : null, p.limit == null ? 'Chưa đặt hạn mức nên chưa chấm.' : `${p.forecast ? 'Dự kiến' : 'Đã'} chi ${moneyShort(p.forecast || p.spent)} trên hạn mức ${moneyShort(p.limit)}.`);
    const ok = xs.filter((x) => x.v != null);
    return { xs, all: ok.length >= 2 ? Math.round(sum(ok.map((x) => x.v)) / ok.length) : null };
  }
  /* Gợi ý: mỗi dòng [mức, tựa, lời, nút] chỉ dựa trên số liệu có thật */
  function tips(y, m, f = facts(y, m)) {
    const r = [], p = Money.pace(y, m), push = (k, t, s, go) => r.push([k, t, s, go]), link = (sec, l) => h('a', { class: 'btn small', href: `#/${sec}` }, l);
    if (!f.months) return [['', 'Ghi sổ vài ngày trước đã', 'Khi có số liệu, trang này chỉ ra tiền đang chảy đi đâu và nên bớt chỗ nào.', link('expense', 'Mở sổ thu chi')]];
    if (f.inc == null) push('', 'Ghi thu nhập', 'Chưa có thu nhập nên chưa chia tiền theo tỷ lệ được. Gõ "lương 15tr ck" ở Sổ thu chi.', link('expense', 'Ghi thu nhập'));
    if (f.inc && f.spend > f.inc) push('bad', `Mỗi tháng đang hụt ${money(nice(f.spend - f.inc))}`, 'Chi nhiều hơn thu. Bớt khoản linh hoạt trước: ăn ngoài, mua sắm, đặt đồ ăn. Đừng bù bằng thẻ tín dụng.');
    if (p.now && p.limit == null) push('', 'Đặt hạn mức cho tháng', 'Chọn một mức theo nhu cầu, planner chia ra mỗi ngày còn tiêu được bao nhiêu.', btn('Chọn mức', () => MoneyPages.limitDialog(y, m), { kind: 'small' }));
    if (p.now && p.left > 0 && p.days > 1) push('good', `Từ giờ tới cuối tháng: ${money(p.perDay)} mỗi ngày`, `Còn ${money(p.left)} cho ${p.days} ngày, đã trừ hoá đơn chưa trả.${p.mode === 'even' && p.spare > p.perDay ? ` Giữ mức này thì dư ${money(nice(p.spare))} để dành.` : ''}`);
    const late = f.bills.filter((b) => !b.paid && b.gap <= Custom.num('billDays')); if (late.length) push('bad', `Giữ riêng ${money(sum(late.map((b) => b.amt)))} cho hoá đơn`, `${late.map((b) => b.name).join(', ')} tới hạn trong ${Custom.num('billDays')} ngày hoặc đã quá hạn.`, link('budget', 'Xem hoá đơn'));
    const flex = Money.txs(y, m).concat(...back(y, m, 2).map(([a, b]) => Money.txs(a, b))).filter((t) => t.t === 'out'), by = {}; flex.forEach((t) => { (by[t.cat] ??= []).push(t.amt); });
    const n = Math.max(1, new Set([[y, m], ...back(y, m, 2)].filter(([a, b]) => Money.txs(a, b).length).map(String)).size);
    const leak = ['cafe', 'ship', 'an', 'mua', 'giai'].filter((c) => by[c]?.length >= 4).map((c) => [c, sum(by[c]) / n, by[c].length / n]).sort((a, b) => b[1] - a[1])[0];
    if (leak) push('', `${cat(leak[0]).icon} ${cat(leak[0]).name}: ${money(nice(leak[1]))} mỗi tháng`, `Khoảng ${Math.round(leak[2])} lần một tháng. Bớt một phần ba thì một năm dư thêm ${money(nice(leak[1] * 4))}.`);
    const days = {}; Money.outs(y, m).forEach((t) => { if (t.cat !== 'nha' && !t.bill && t.cat !== 'rental') days[t.d] = (days[t.d] || 0) + t.amt; });
    const we = [], wd = []; for (let d = 1; d <= p.day; d++) (dow(y, m, d) % 6 ? wd : we).push(days[d] || 0);
    if (we.length >= 2 && wd.length >= 5 && sum(we) / we.length > 1.6 * (sum(wd) / wd.length) && sum(wd)) push('', 'Cuối tuần tiêu mạnh tay hơn', `Trung bình ${money(nice(sum(we) / we.length))} mỗi ngày cuối tuần, ngày thường ${money(nice(sum(wd) / wd.length))}. Đặt trước một khoản cho cuối tuần, hết là dừng.`);
    const goal = nice(f.need * Custom.num('months')); if (f.need && (f.safe || 0) < goal) push('', `Quỹ dự phòng nên có ${money(goal)}`, `Bằng ${Custom.num('months')} tháng chi thiết yếu của bạn. Bỏ vào ${money(nice(goal / 12))} mỗi tháng thì đủ sau một năm.`, link('finance', f.safe ? 'Mở hũ' : 'Tạo hũ'));
    if (f.debts.length) { const s = [...f.debts].sort((a, b) => a.left - b.left)[0]; push('', `Trả ${s.who} trước`, `Khoản nhỏ nhất, còn ${money(s.left)}. Xong một khoản thì dồn tiền đó sang khoản kế. Nếu có khoản tính lãi cao, trả khoản đó trước.`, link('wallet', 'Mở vay nợ')); }
    if (f.inc && f.spend < f.inc * (1 - Custom.num('save') / 100)) push('good', `Đang để dành trên ${Custom.num('save')}%`, `Mỗi tháng dư khoảng ${money(nice(f.inc - f.spend))}. Đủ quỹ dự phòng rồi thì cho phần dư đi gửi tiết kiệm, đừng để hết trong ví.`);
    return r.filter((x) => !Custom.hidden(x[1])).slice(0, Custom.num('tips'));
  }

  /* ---------- Các cách chia tiền ---------- */
  const pc = [0, 100];
  Custom.def('ways', { title: 'Cách chia tiền', area: 'Tiền', at: ['advice', 'budget'], hint: 'Bốn phần nên cộng lại bằng 100%. Phần nào để 0 thì gộp vào phần đứng trước.', cols: [['name', 'Tên', 'text'], ['why', 'Hợp khi nào', 'text'], ['need', 'Thiết yếu %', 'num', pc], ['want', 'Mong muốn %', 'num', pc], ['give', 'Gia đình, cho đi %', 'num', pc], ['save', 'Để dành, trả nợ %', 'num', pc]], blank: () => ({ why: '', need: 50, want: 25, give: 5, save: 20 }),
    make: () => [['50/30/20', 'Dễ theo nhất, hợp khi thu nhập đều.', 50, 30, 0, 20], ['6 chiếc hũ', 'Hợp khi muốn mỗi đồng có một việc.', 55, 20, 5, 20], ['80/20', 'Trả cho mình trước rồi tiêu thoải mái phần còn lại.', 80, 0, 0, 20], ['70/20/10', 'Hợp khi đang có nợ hoặc gửi tiền về nhà.', 70, 0, 10, 20]].map(([name, why, need, want, give, save_]) => ({ id: name, name, why, need, want, give, save: save_ })) });
  /* Các phần của một cách chia; phần 0% gộp vào phần trước nó */
  function partsOf(w) {
    const r = [];
    for (const [k, name] of Money.KINDS) { if (w[k] || !r.length) r.push({ name, p: w[k] || 0, kinds: [k] }); else { r.at(-1).kinds.push(k); if (r.length === 1 && r[0].kinds.length === 3) r[0].name = 'Tiêu'; } }
    return [...r, ...(w.save ? [{ name: 'Để dành, trả nợ', p: w.save, kinds: null }] : [])];
  }
  let way = '50/30/20';
  function plan(y, m, f) {
    const g = Money.byGroup(y, m), box = live(() => { const ws = Custom.list('ways'), w = ws.find((x) => x.id === way) || ws[0], inc = incomeOf(y, m) || f.inc, spent = spentOf(y, m);
      if (!w) return h('p', { class: 'muted' }, 'Bạn đã bỏ hết cách chia. Thêm một cách của riêng bạn.');
      const total = sum(['need', 'want', 'give', 'save'].map((k) => w[k]));
      return [h('div', { class: 'pick wrap', role: 'group', 'aria-label': 'Cách chia' }, ws.map((x) => h('button', { type: 'button', 'aria-pressed': String(x === w), onclick: () => { way = x.id; box.refresh(); } }, x.name))), w.why ? h('p', { class: 'muted' }, w.why) : null, total !== 100 ? h('p', { class: 'm-bad' }, `Các phần đang cộng lại bằng ${total}%.`) : null,
        inc ? h('ul', { class: 'ad-plan' }, partsOf(w).map(({ name, p, kinds }) => { const cap = inc * p / 100, v = kinds ? sum(Object.keys(g).filter((k) => kinds.includes(cat(k).kind || 'want')).map((k) => g[k])) : Math.max(0, inc - spent), over = kinds && v > cap;
          return h('li', {}, h('span', {}, h('b', {}, `${name} ${p}%`), h('span', { class: `num ${over ? 'm-bad' : 'muted'}` }, `${moneyShort(v)} / ${moneyShort(cap)}`)), progress(v, cap, { label: name, over }), h('small', { class: 'muted' }, kinds ? over ? `Vượt ${money(nice(v - cap))}.` : `Còn ${money(nice(cap - v))}.` : v >= cap ? 'Đạt mốc.' : `Thiếu ${money(nice(cap - v))} nữa để đạt mốc.`)); })) : h('p', {}, 'Ghi thu nhập tháng này để xem bạn đang lệch ở đâu.')]; }, 'stack');
    return h('section', { class: 'card stack' }, h('header', { class: 'm-head' }, h('h2', {}, 'Chia tiền tháng này'), h('div', { class: 'row' }, Custom.link('ways', 'Sửa cách chia'), h('a', { class: 'btn small', href: '#/budget' }, 'Đặt ngân sách'))), box);
  }

  /* ---------- Máy tính nhỏ ---------- */
  /* Nhớ số bạn đã gõ cho lần sau */
  const keep = (k, el, first) => { el.value = peek('settings')?.tools?.[k] ?? first; el.addEventListener('change', () => { (get('settings').tools ??= {})[k] = el.value; save('settings'); }); queueMicrotask(() => el.dispatchEvent(new Event('input'))); return el; };
  const TOOLS = {
    'Có nên mua?': (f, y, m) => { const what = h('input', { type: 'text', placeholder: 'Ví dụ: tai nghe', autocomplete: 'off' }), el = input(0, () => out.refresh(), '2.500.000'), p = Money.pace(y, m);
      const out = live(() => { const n = num(el); if (!n) return h('p', { class: 'muted' }, 'Gõ giá để xem món đồ này bằng bao nhiêu giờ làm.');
        const noCap = p.left == null, free = noCap ? Math.max(0, f.inc ? f.inc * (1 - Custom.num('save') / 100) - p.spent - p.due : f.have) : p.now ? Math.max(0, p.left) : 0, rest = noCap ? f.inc ? 'thu nhập còn lại sau khi để dành' : 'số tiền đang có trong ví' : 'phần còn lại của tháng', share = free ? n / free : Infinity, h_ = f.inc ? n / (f.inc / Custom.num('hours')) : null, small = n < 2e5 || share < 0.1, wait = n < 1e6 ? 1 : n < 5e6 ? 7 : 30;
        const [k, v] = small && share <= 1 ? ['good', 'Mua được, không ảnh hưởng tháng này.'] : share <= 0.35 ? ['', `Mua được, nhưng chờ ${wait === 1 ? 'qua một đêm' : `${wait} ngày`} rồi quyết.`] : share <= 1 ? ['', `Nặng tay: hết ${Math.round(share * 100)}% ${rest}. Nên chờ ${Math.max(7, wait)} ngày hoặc chia ra để dành.`] : ['bad', noCap && !free ? 'Chưa đủ số liệu. Ghi thu nhập hoặc đặt hạn mức trước.' : `Chưa nên mua lúc này. Vượt ${rest}.`];
        return h('div', { class: `ad-verdict ${k}` }, h('b', {}, v), h('p', {}, [h_ ? `Bằng ${Math.round(h_)} giờ làm việc của bạn (tính ${Custom.num('hours')} giờ một tháng).` : '', share > 0.35 ? ` Để dành ${money(nice(n / 3))} mỗi tháng thì 3 tháng là đủ.` : ''].join('')), h('p', { class: 'muted' }, 'Hỏi mình ba câu: đã có món nào thay được chưa, tháng sau còn thích không, có trả hết một lần được không.')); });
      return [h('div', { class: 'm-two' }, field('Món gì', what), field('Giá', el)), out]; },
    'Chia tiền nhóm': () => { const el = input(0, () => out.refresh(), '1.250.000'), n = h('input', { type: 'number', min: 2, max: 50, value: 4, oninput: () => out.refresh() }), tip = h('input', { type: 'number', min: 0, max: 30, value: 0, oninput: () => out.refresh() });
      const out = live(() => { const v = num(el), k = Number(n.value); if (!v || k < 1) return h('p', { class: 'muted' }, 'Gõ tổng hoá đơn và số người.'); const all = v * (1 + Number(tip.value || 0) / 100), each = Math.ceil(all / k / 1000) * 1000; const text = `Tổng ${money(all)}, ${k} người, mỗi người ${money(each)}.`;
        return h('div', { class: 'ad-verdict' }, h('b', { class: 'num' }, `${money(each)} mỗi người`), h('div', { class: 'row' }, btn('Chép để gửi nhóm', () => navigator.clipboard.writeText(text).then(() => toast('Đã chép.'), () => toast(text)), { kind: 'small' }))); });
      return [field('Tổng hoá đơn', el), h('div', { class: 'm-two' }, field('Số người', n), field('Phí, tip (%)', tip)), out]; },
    'Gửi tiết kiệm': () => { const a = input(0, () => out.refresh(), '10tr'), c = input(0, () => out.refresh(), '1tr'), r = h('input', { type: 'number', step: 0.1, min: 0, value: 5, oninput: () => out.refresh() }), t = h('input', { type: 'number', min: 1, max: 40, value: 5, oninput: () => out.refresh() });
      const out = live(() => { const i = Number(r.value) / 1200, k = Number(t.value) * 12, a0 = num(a) || 0, c0 = num(c) || 0; let v = a0; for (let j = 0; j < k; j++) v = v * (1 + i) + c0; const put = a0 + c0 * k; if (!put) return h('p', { class: 'muted' }, 'Gõ số tiền có sẵn hoặc số bỏ thêm mỗi tháng.'); return h('div', { class: 'ad-verdict good' }, h('b', { class: 'num' }, money(nice(v))), h('p', {}, `Bạn bỏ vào ${money(put)}, tiền lãi ${money(nice(v - put))}. Tính lãi nhập gốc hằng tháng, chưa trừ lạm phát.`)); });
      return [h('div', { class: 'm-two' }, field('Có sẵn', keep('có', a, '')), field('Bỏ thêm mỗi tháng', keep('thêm', c, '')), field('Lãi suất (% một năm)', keep('lãi gửi', r, 5)), field('Số năm', keep('năm', t, 5))), out]; },
    'Trả góp': () => { const a = input(0, () => out.refresh(), '20tr'), r = h('input', { type: 'number', step: 0.1, min: 0, value: 24, oninput: () => out.refresh() }), t = h('input', { type: 'number', min: 1, max: 360, value: 12, oninput: () => out.refresh() });
      const out = live(() => { const p = num(a) || 0; if (!p) return h('p', { class: 'muted' }, 'Gõ số tiền định vay.'); const i = Number(r.value) / 1200, k = Number(t.value) || 1, x = i ? p * i / (1 - (1 + i) ** -k) : p / k, extra = x * k - p; return h('div', { class: `ad-verdict ${extra > p * 0.1 ? 'bad' : ''}` }, h('b', { class: 'num' }, `${money(nice(x))} mỗi tháng`), h('p', {}, `Tổng trả ${money(nice(x * k))}, trong đó lãi ${money(nice(extra))}, đắt thêm ${p ? Math.round(extra / p * 100) : 0}%. Hỏi kỹ phí hồ sơ và bảo hiểm, nhiều nơi quảng cáo 0% nhưng tính ở đó.`)); });
      return [field('Số tiền vay', keep('vay', a, '')), h('div', { class: 'm-two' }, field('Lãi suất dư nợ giảm dần (% một năm)', keep('lãi vay', r, 24)), field('Số tháng', keep('tháng', t, 12))), out]; },
  };
  let tool = 'Có nên mua?';

  const THEORY = [
    ['Trả cho mình trước', 'George Clason, Người giàu có nhất thành Babylon', 'Có lương là chuyển phần để dành đi ngay, rồi mới tiêu phần còn lại.', 'Đặt lệnh chuyển tự động vào đúng ngày nhận lương. Bắt đầu 5% cũng được, mỗi quý tăng thêm 1 đến 2%.'],
    ['50/30/20', 'Elizabeth Warren, All Your Worth', '50% cho thứ bắt buộc, 30% cho thứ mình thích, 20% để dành và trả nợ.', 'Ở trọ thành phố lớn thì phần thiết yếu dễ lên 60%. Khi đó bớt phần mong muốn, giữ phần để dành.'],
    ['6 chiếc hũ (JARS)', 'T. Harv Eker', 'Thiết yếu 55, tự do tài chính 10, tiết kiệm dài hạn 10, giáo dục 10, hưởng thụ 10, cho đi 5.', 'Dùng Hũ tiết kiệm trong planner, hoặc mở nhiều tài khoản con trong app ngân hàng.'],
    ['Quỹ dự phòng', 'Nguyên tắc chung của tư vấn tài chính cá nhân', 'Giữ 3 đến 6 tháng chi thiết yếu ở nơi rút được ngay.', 'Làm tự do hoặc nuôi người khác thì nên 6 tháng trở lên. Đây là khoản cần có trước khi đầu tư.'],
    ['Kakeibo', 'Hani Motoko, Nhật Bản, 1904', 'Ghi tay và tự hỏi bốn câu: có bao nhiêu, muốn để dành bao nhiêu, đang tiêu bao nhiêu, làm sao tốt hơn.', 'Mở Review tuần, trả lời bốn câu này vào tối chủ nhật.'],
    ['Quỹ chìm', 'Sinking fund', 'Chia nhỏ khoản lớn biết trước ra từng tháng: Tết, cưới hỏi, bảo hiểm xe, học phí.', 'Tết cần 10 triệu thì bỏ khoảng 850 nghìn mỗi tháng từ tháng giêng, cuối năm không phải vay.'],
    ['Quả cầu tuyết và tuyết lở', 'Dave Ramsey và cách tính theo lãi', 'Quả cầu tuyết: trả khoản nhỏ nhất trước để có đà. Tuyết lở: trả khoản lãi cao nhất trước để tốn ít tiền nhất.', 'Thẻ tín dụng và vay tiêu dùng lãi cao thì chọn tuyết lở. Nợ bạn bè nhiều khoản nhỏ thì chọn quả cầu tuyết.'],
    ['Luật chờ 24 giờ và 30 ngày', 'Kinh tế học hành vi', 'Ham muốn mua tụt nhanh khi có khoảng dừng.', 'Dưới 1 triệu chờ một đêm, trên 5 triệu chờ 30 ngày. Tắt thông báo sale của app mua sắm.'],
    ['Lạm phát lối sống', 'Lifestyle creep', 'Lương tăng bao nhiêu, chi tăng bấy nhiêu, nên không dư ra.', 'Mỗi lần tăng lương hoặc có thưởng: nửa cho hiện tại, nửa cho tương lai.'],
    ['Ngân sách từ số 0', 'Zero-based budgeting', 'Thu trừ mọi mục đã phân bằng 0: đồng nào cũng có việc.', 'Hợp khi muốn siết trong vài tháng. Chia hết hạn mức cho các nhóm ở trang Ngân sách.'],
  ];

  Custom.def('theory', { title: 'Lý thuyết quản lý tiền', area: 'Tiền', at: ['advice'], hint: 'Bỏ thẻ không hợp, thêm nguyên tắc của riêng bạn.', cols: [['name', 'Tên', 'text'], ['who', 'Nguồn', 'text'], ['what', 'Nội dung', 'long'], ['how', 'Cách áp dụng', 'long']], make: () => THEORY.map(([name, who, what, how], i) => ({ id: `t${i}`, name, who, what, how })) });

  PAGES.advice = () => {
    const { y, m } = ui, f = facts(y, m), s = score(y, m, f), xs = tips(y, m, f), grade = s.all == null ? 'Chưa đủ số liệu' : s.all >= 80 ? 'Vững' : s.all >= 60 ? 'Khá' : s.all >= 40 ? 'Cần chỉnh' : 'Cần siết lại';
    const toolBox = live(() => [h('div', { class: 'pick wrap', role: 'group', 'aria-label': 'Công cụ' }, Object.keys(TOOLS).map((k) => h('button', { type: 'button', 'aria-pressed': String(k === tool), onclick: () => { tool = k; toolBox.refresh(); } }, k))), h('div', { class: 'stack' }, TOOLS[tool](f, y, m))], 'stack');
    return h('div', { class: 'stack' },
      h('section', { class: 'card ad-health' }, h('div', { class: 'ad-ring', role: 'img', 'aria-label': `Điểm tài chính ${s.all ?? 'chưa có'}`, style: { '--p': s.all ?? 0 } }, h('strong', { class: 'num' }, s.all ?? '?'), h('span', {}, grade)),
        h('ul', { class: 'ad-parts' }, s.xs.map((x) => h('li', {}, h('span', {}, h('b', {}, x.name), h('span', { class: 'num muted' }, x.v == null ? 'chưa có' : `${x.v}/100`)), progress(x.v || 0, 100, { label: x.name }), h('small', { class: 'muted' }, x.text))))),
      h('section', { class: 'stack' }, h('h2', {}, 'Gợi ý cho bạn'), h('div', { class: 'm-tips' }, xs.map(Custom.tip), xs.length ? null : h('p', { class: 'muted' }, 'Không có gợi ý nào lúc này.'))),
      h('div', { class: 'm-budget' }, plan(y, m, f), h('section', { class: 'card stack' }, h('h2', {}, 'Tính nhanh'), toolBox)),
      h('section', { class: 'card stack' }, h('h2', {}, 'Lý thuyết quản lý tiền'), h('div', { class: 'ad-theory' }, Custom.list('theory').map(({ name, who, what, how }) => h('details', {}, h('summary', {}, h('b', {}, name), h('small', { class: 'muted' }, who || '')), what ? h('p', {}, what) : null, how ? h('p', {}, h('b', {}, 'Áp dụng: '), how) : null))), h('div', { class: 'row' }, Custom.link('theory', 'Thêm, sửa nguyên tắc'))),
      h('p', { class: 'muted' }, 'Các mốc phần trăm là quy tắc chung, không phải tư vấn đầu tư.'));
  };
  return { strip, balances, facts, score, partsOf };
})();
