/* Nhập sao kê ngân hàng: CSV, TSV hoặc Excel .xlsx. File được đọc ngay trong trình duyệt, không gửi đi đâu.
   Tìm dòng tiêu đề, đoán cột, bỏ khoản đã có trong sổ, rồi cho xem lại trước khi ghi. */
'use strict';
const Import = (() => {
  const { plain } = Smart;

  /* ---------- Đọc file thành bảng chữ ---------- */
  function decode(buf) {
    const b = new Uint8Array(buf);
    if (b[0] === 0xff && b[1] === 0xfe) return new TextDecoder('utf-16le').decode(b);
    if (b[0] === 0xfe && b[1] === 0xff) return new TextDecoder('utf-16be').decode(b);
    try { return new TextDecoder('utf-8', { fatal: true }).decode(b); } catch (e) { return new TextDecoder('windows-1258').decode(b).normalize('NFC'); }
  }
  function csv(text) {
    const s = text.replace(/^\ufeff/, ''), head = s.split(/\r?\n/).slice(0, 40).join('\n').replace(/"[^"]*"/g, ''), sep = [',', ';', '\t', '|'].map((c) => [c, head.split(c).length]).sort((a, b) => b[1] - a[1])[0][0];
    const rows = []; let row = [], cell = '', quoted = false;
    for (let i = 0; i < s.length; i++) { const c = s[i];
      if (quoted) { if (c === '"') { if (s[i + 1] === '"') { cell += '"'; i++; } else quoted = false; } else cell += c; }
      else if (c === '"' && !cell.trim()) { quoted = true; cell = ''; } else if (c === sep) { row.push(cell); cell = ''; } else if (c === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; } else if (c !== '\r') cell += c; }
    if (cell || row.length) { row.push(cell); rows.push(row); }
    return rows.map((r) => r.map((x) => x.trim())).filter((r) => r.some(Boolean));
  }
  /* .xlsx là file zip chứa XML */
  async function xlsx(buf) {
    const v = new DataView(buf), u = new Uint8Array(buf), names = new TextDecoder(); let e = buf.byteLength - 22;
    while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--;
    if (e < 0) throw new Error('zip');
    const files = {}; let p = v.getUint32(e + 16, true);
    for (let i = v.getUint16(e + 10, true); i > 0; i--) { if (v.getUint32(p, true) !== 0x02014b50) throw new Error('zip'); const nl = v.getUint16(p + 28, true); files[names.decode(u.subarray(p + 46, p + 46 + nl))] = { how: v.getUint16(p + 10, true), size: v.getUint32(p + 20, true), full: v.getUint32(p + 24, true), at: v.getUint32(p + 42, true) }; p += 46 + nl + v.getUint16(p + 30, true) + v.getUint16(p + 32, true); }
    const read = async (name) => { const f = files[name]; if (!f) return null; if (f.full > 60e6) throw new Error('to quá'); const a = f.at + 30 + v.getUint16(f.at + 26, true) + v.getUint16(f.at + 28, true), raw = u.subarray(a, a + f.size); const text = f.how === 0 ? names.decode(raw) : await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text(); return new DOMParser().parseFromString(text, 'application/xml'); };
    const tag = (el, n) => [...el.getElementsByTagNameNS('*', n)], words = await read('xl/sharedStrings.xml'), shared = words ? tag(words, 'si').map((s) => tag(s, 't').filter((t) => t.parentNode.localName !== 'rPh').map((t) => t.textContent).join('')) : [];
    const sheets = Object.keys(files).filter((n) => /^xl\/worksheets\/[^/]+\.xml$/.test(n)).sort((a, b) => a.localeCompare(b, 'en', { numeric: true })); let best = [];
    for (const n of sheets.slice(0, 8)) { const doc = await read(n), rows = tag(doc, 'row').map((r) => { const out = []; let i = 0; for (const c of tag(r, 'c')) { const ref = /^[A-Z]+/.exec(c.getAttribute('r') || '')?.[0]; if (ref) i = [...ref].reduce((a, ch) => a * 26 + ch.charCodeAt(0) - 64, 0) - 1; const t = c.getAttribute('t'), val = tag(c, 'v')[0]?.textContent ?? ''; out[i++] = (t === 's' ? shared[Number(val)] ?? '' : t === 'inlineStr' ? tag(c, 't').map((x) => x.textContent).join('') : val).trim(); } return Array.from(out, (x) => x || ''); }).filter((r) => r.some(Boolean)); if (rows.length > best.length) best = rows; }
    return best;
  }

  /* ---------- Hiểu từng ô ---------- */
  /* "1,234,567.00", "1.234.567", "- 500.000 VND", "(500,000)", "2.5E+6" */
  function amount(s) {
    let t = String(s || '').replace(/vnd|vnđ|đ|₫/gi, '').replace(/[\s\u00a0]/g, ''); if (!t) return null;
    if (/^[+-]?\d+(\.\d+)?e[+-]?\d+$/i.test(t)) return Math.round(Number(t));
    const neg = /^-|^\(.*\)$|-$/.test(t); t = t.replace(/[()+-]/g, ''); if (!/^\d[\d.,]*$/.test(t)) return null;
    const tail = /^(.*)([.,])(\d+)$/.exec(t);
    if (tail) { const other = tail[1].includes(tail[2] === '.' ? ',' : '.'), again = tail[1].includes(tail[2]); if (!again && (tail[3].length !== 3 || other || tail[1] === '0')) t = `${tail[1].replace(/[.,]/g, '')}.${tail[3]}`; else t = t.replace(/[.,]/g, ''); }
    const n = Math.round(Number(t)); return Number.isFinite(n) ? (neg ? -n : n) : null;
  }
  function dateOf(s, us) {
    const t = String(s || '').trim(); let m, y, mo, d;
    if ((m = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/.exec(t))) [y, mo, d] = [+m[1], +m[2], +m[3]];
    else if ((m = /(?:^|\s)(\d{1,2})[-/.](\d{1,2})[-/.](\d{4}|\d{2})(?!\d)/.exec(t))) { [d, mo, y] = [+m[1], +m[2], +m[3]]; if (us) [d, mo] = [mo, d]; if (y < 100) y += 2000; }
    else if (/^\d{5}(\.\d+)?$/.test(t) && +t > 36000 && +t < 73000) { const x = new Date(Math.floor(+t) * 864e5 - 25569 * 864e5); [y, mo, d] = [x.getUTCFullYear(), x.getUTCMonth() + 1, x.getUTCDate()]; }
    else return null;
    return y >= 2000 && y <= 2100 && mo >= 1 && mo <= 12 && d >= 1 && d <= daysIn(y, mo) ? { y, m: mo, d } : null;
  }
  /* Tháng/ngày kiểu Mỹ chỉ khi có ô bắt buộc phải hiểu vậy */
  const isUs = (xs) => { let a = 0, b = 0; for (const s of xs) { const m = /(?:^|\s)(\d{1,2})[-/.](\d{1,2})[-/.]\d{2,4}/.exec(s || ''); if (m) { if (+m[1] > 12) a++; if (+m[2] > 12) b++; } } return b > 0 && a === 0; };

  const COLS = { date: [/ngay|date|thoi gian|time/], note: [/noi dung|dien giai|mo ta|description|detail|remark|ghi chu|narrative|chi tiet/], out: [/ghi no|debit|rut|tien ra|so tien chi|\bchi\b|withdraw|phat sinh no|\bno\b/], in: [/ghi co|credit|gui vao|tien vao|so tien thu|\bthu\b|deposit|phat sinh co|\bco\b/], amt: [/so tien|amount|gia tri|phat sinh|transaction amount/], type: [/^loai|loai giao dich|loai gd|type|dr\/cr|\+\/-/] };
  const SKIP = /so du|balance|so tai khoan|account|ma giao dich|so tham chieu|reference|stt|so ct|phi|fee/;
  function guessCols(rows) {
    let best = { score: 0, head: -1, map: {} };
    rows.slice(0, 40).forEach((r, i) => { const map = {}; r.forEach((c, j) => { const k = plain(c).trim(); if (!k || k.length > 60) return; for (const [name, [re]] of Object.entries(COLS)) if (map[name] == null && re.test(k) && !(SKIP.test(k) && !['date', 'note'].includes(name)) && !Object.values(map).includes(j)) { map[name] = j; break; } });
      const score = (map.date != null ? 3 : 0) + (map.note != null ? 2 : 0) + (map.amt != null || map.out != null || map.in != null ? 3 : 0) + Object.keys(map).length * 0.1; if (score > best.score) best = { score, head: i, map }; });
    if (best.score >= 6) return best;
    // Không có tiêu đề: nhìn vào chính dữ liệu
    const w = Math.max(...rows.map((r) => r.length)), rate = (j, f) => rows.filter((r) => f(r[j])).length / rows.length, map = {}, js = Array.from({ length: w }, (_, j) => j);
    map.date = js.find((j) => rate(j, (x) => dateOf(x)) > 0.6); map.amt = js.find((j) => j !== map.date && rate(j, (x) => Math.abs(amount(x) || 0) >= 1000) > 0.6); map.note = js.filter((j) => j !== map.date && j !== map.amt).sort((a, b) => sum(rows.map((r) => (r[b] || '').length)) - sum(rows.map((r) => (r[a] || '').length)))[0];
    for (const k of Object.keys(map)) if (map[k] == null) delete map[k];
    return { score: 0, head: -1, map };
  }
  /* Bỏ mã giao dịch dài để ghi chú gọn và để nhớ được mục */
  const tidy = (s) => { const t = (s || '').replace(/\s+/g, ' ').replace(/\b(?=[\w.-]*\d)[A-Za-z0-9][\w.-]{8,}\b/g, ' ').replace(/\b(MBVCB|FT|IBFT|CT DEN|CT DI|REF|GD|TRACE|NAPAS)\b[:.\s]*/g, ' ').replace(/\s+/g, ' ').replace(/^[\s.,;:*/-]+|[\s.,;:*/-]+$/g, ''); return (t || (s || '').trim()).slice(0, 90); };

  function build(rows, g) {
    const { map, head } = g, data = rows.slice(head + 1), us = isUs(data.map((r) => r[map.date])), out = []; let bad = 0;
    for (const r of data) {
      const p = dateOf(r[map.date], us); if (!p) { bad++; continue; }
      let n = null, a = map.out != null ? amount(r[map.out]) : null, b = map.in != null ? amount(r[map.in]) : null;
      if (a) n = -Math.abs(a); else if (b) n = Math.abs(b); else if (map.amt != null) { n = amount(r[map.amt]); const k = map.type != null ? plain(r[map.type]) : ''; if (n && /(^|\W)(chi|debit|dr|no|rut|tien ra|-)(\W|$)/.test(k)) n = -Math.abs(n); else if (n && /(^|\W)(thu|credit|cr|co|nap|tien vao|\+)(\W|$)/.test(k)) n = Math.abs(n); else if (n > 0 && map.type == null && g.flip) n = -n; }
      if (!n) { bad++; continue; }
      const note = tidy(map.note != null ? r[map.note] : ''), inc = n > 0; out.push({ ...p, t: inc ? 'in' : 'out', amt: Math.abs(n), note, cat: Money.guess(note, inc) || (inc ? 'khac' : 'phat'), sure: !!Money.guess(note, inc), on: true });
    }
    // Đã có trong sổ: cùng ngày, cùng số tiền, cùng chiều. Hai khoản giống nhau thật thì chỉ bỏ đúng số khoản đã có
    const have = {}; for (const x of out) { const k = `${x.y}-${x.m}`; if (have[k]) continue; have[k] = {}; for (const t of Money.txs(x.y, x.m)) { const z = `${t.d}|${t.t}|${t.amt}`; have[k][z] = (have[k][z] || 0) + 1; } }
    for (const x of out) { const h_ = have[`${x.y}-${x.m}`], z = `${x.d}|${x.t}|${x.amt}`; if (h_[z] > 0) { h_[z]--; x.dup = true; x.on = false; } }
    out.sort((a, b) => iso(b.y, b.m, b.d).localeCompare(iso(a.y, a.m, a.d)));
    return { list: out, bad };
  }

  /* ---------- Hộp nhập ---------- */
  function open() {
    let rows = null, g = null, got = null, wallet = Money.wallets().find((w) => w.id === 'bank')?.id || Money.wallets()[0]?.id || '', only = 'all', name = '';
    const file = h('input', { type: 'file', accept: '.csv,.tsv,.txt,.xlsx', hidden: true, onchange: () => { take(file.files[0]); file.value = ''; } });
    const redo = () => { got = build(rows, g); body.refresh(); };
    async function take(f) {
      if (!f) return;
      try {
        if (f.size > 15e6) { toast('File lớn hơn 15 MB. Xuất sao kê theo từng quý rồi thử lại.'); return; }
        const buf = await f.arrayBuffer(), b = new Uint8Array(buf);
        if (b[0] === 0xd0 && b[1] === 0xcf) { toast('Đây là file Excel đời cũ (.xls) hoặc file có mật khẩu. Mở bằng Excel, lưu thành .xlsx hoặc .csv rồi thả lại.'); return; }
        if (b[0] === 0x25 && b[1] === 0x50) { toast('Planner chưa đọc được PDF. Trong app ngân hàng, chọn xuất sao kê Excel hoặc CSV.'); return; }
        rows = b[0] === 0x50 && b[1] === 0x4b ? await xlsx(buf) : csv(decode(buf)); name = f.name;
        if (rows.length < 2) { rows = null; toast('File này không có dòng giao dịch nào.'); return; }
        g = guessCols(rows); const amts = rows.slice(g.head + 1).map((r) => amount(r[g.map.amt])).filter(Boolean); g.flip = g.map.amt != null && g.map.type == null && amts.every((x) => x > 0); redo();
      } catch (e) { rows = null; body.refresh(); toast('Không đọc được file này. Thử xuất lại dạng CSV hoặc .xlsx.'); }
    }
    const colPick = (k, label) => h('label', { class: 'm-field' }, h('span', {}, label), h('select', { onchange: (e) => { if (e.target.value === '') delete g.map[k]; else g.map[k] = Number(e.target.value); redo(); } }, h('option', { value: '' }, 'Không có'), (rows[Math.max(0, g.head)] || []).map((c, j) => h('option', { value: j, selected: g.map[k] === j }, `${j + 1}. ${(g.head >= 0 ? c : '') || rows[g.head + 1]?.[j] || 'trống'}`.slice(0, 40)))));
    const catSel = (x) => h('select', { 'aria-label': `Mục của ${x.note || money(x.amt)}`, class: x.sure ? '' : 'unsure', onchange: (e) => { const k = plain(x.note); for (const z of got.list) if (z === x || (k && z.t === x.t && plain(z.note) === k)) { z.cat = e.target.value; z.sure = true; z.learn = true; } body.refresh(); } },
      x.t === 'in' ? Custom.list('mincome').map((c) => h('option', { value: c.id, selected: c.id === x.cat }, `${c.icon} ${c.name}`)) : Money.groups().map(([, gn, , list]) => h('optgroup', { label: gn }, list.map(([id, n, ico]) => h('option', { value: id, selected: id === x.cat }, `${ico} ${n}`)))));
    const body = live(() => {
      if (!rows) return [h('div', { class: 'drop im-drop', role: 'group' }, icon('upload'), h('p', {}, h('b', {}, 'Thả file sao kê vào đây')), h('p', { class: 'muted' }, 'CSV hoặc Excel .xlsx, tải từ app hoặc trang web ngân hàng, ví điện tử.'), btn('Chọn file', () => file.click(), { kind: 'primary' })), h('p', { class: 'muted' }, 'File chỉ được đọc trên máy này, không gửi đi đâu. Bạn xem lại từng khoản trước khi ghi vào sổ.')];
      const xs = got.list, on = xs.filter((x) => x.on), show = xs.filter((x) => only === 'all' || (only === 'dup' ? x.dup : !x.sure && !x.dup)), unsure = xs.filter((x) => !x.sure && !x.dup).length, dup = xs.filter((x) => x.dup).length;
      return [h('div', { class: 'im-top' }, h('div', {}, h('b', {}, name), h('p', { class: 'muted' }, `Đọc được ${xs.length} khoản${got.bad ? `, bỏ ${got.bad} dòng không phải giao dịch` : ''}.`)), h('label', { class: 'm-field' }, h('span', {}, 'Ghi vào ví'), h('select', { onchange: (e) => { wallet = e.target.value; } }, Money.wallets().map((w) => h('option', { value: w.id, selected: w.id === wallet }, `${w.icon} ${w.name}`))))),
        h('details', { open: !xs.length }, h('summary', {}, 'Cột của file'), h('div', { class: 'cz-more' }, colPick('date', 'Ngày'), colPick('note', 'Nội dung'), colPick('out', 'Tiền ra'), colPick('in', 'Tiền vào'), colPick('amt', 'Số tiền (một cột)'), colPick('type', 'Loại thu, chi')), g.map.amt != null && g.map.type == null ? h('label', { class: 'im-flip' }, h('input', { type: 'checkbox', checked: !!g.flip, onchange: (e) => { g.flip = e.target.checked; redo(); } }), 'Số không có dấu là tiền chi') : null),
        !xs.length ? h('p', { class: 'home-bad' }, 'Chưa nhận ra giao dịch nào. Chọn lại cột Ngày và cột Số tiền ở trên.') : [
          h('div', { class: 'pick wrap', role: 'group', 'aria-label': 'Lọc' }, [['all', `Tất cả ${xs.length}`], ['unsure', `Chưa rõ mục ${unsure}`], ['dup', `Đã có trong sổ ${dup}`]].map(([v, l]) => h('button', { type: 'button', 'aria-pressed': String(only === v), onclick: () => { only = v; body.refresh(); } }, l))),
          h('ul', { class: 'im-list' }, show.slice(0, 400).map((x) => h('li', { class: x.on ? '' : 'off' }, h('label', {}, h('input', { type: 'checkbox', checked: x.on, onchange: (e) => { x.on = e.target.checked; body.refresh(); } }), h('span', {}, h('b', {}, x.note || '(không có nội dung)'), h('small', { class: 'muted num' }, `${x.d}/${x.m}/${x.y}${x.dup ? ', đã có trong sổ' : ''}`))), catSel(x), h('b', { class: `num${x.t === 'in' ? ' m-in' : ''}` }, `${x.t === 'in' ? '+' : '−'}${money(x.amt)}`)))), show.length > 400 ? h('p', { class: 'muted' }, `Đang hiện 400 trên ${show.length} khoản. Mọi khoản đang chọn đều được ghi.`) : null, show.length ? null : h('p', { class: 'muted' }, 'Không có khoản nào ở mục này.')],
        h('footer', { class: 'im-foot' }, h('span', { class: 'muted num' }, `Thu ${moneyShort(sum(on.filter((x) => x.t === 'in').map((x) => x.amt)))}, chi ${moneyShort(sum(on.filter((x) => x.t === 'out').map((x) => x.amt)))}`), btn('Chọn file khác', () => file.click()), btn(`Ghi ${on.length} khoản`, () => write(on), { kind: 'primary', disabled: !on.length }))];
    }, 'stack');
    function write(on) {
      const keys = [...new Set(on.map((x) => Money.monthKey(x.y, x.m)))], last = on[0]; d.close(); ui.y = last.y; ui.m = last.m; saveUi();
      const learn = on.filter((x) => x.learn && x.note);
      Smart.change([...keys, 'money'], () => { for (const x of [...on].reverse()) Money.month(x.y, x.m).tx.push({ id: uid(), t: x.t, d: x.d, amt: x.amt, cat: x.cat, note: x.note, wallet }); get('money'); learn.forEach((x) => Money.learn(x.note, x.cat)); }, `Đã ghi ${on.length} khoản vào ${keys.length} tháng`);
      goto('expense', last.y, last.m);
    }
    const d = dialog('Nhập sao kê', body, file); d.classList.add('im-dialog');
    d.addEventListener('dragover', (e) => { e.preventDefault(); d.classList.add('is-over'); }); d.addEventListener('dragleave', () => d.classList.remove('is-over')); d.addEventListener('drop', (e) => { e.preventDefault(); d.classList.remove('is-over'); take(e.dataTransfer.files[0]); });
  }
  return { open, csv, xlsx, amount, dateOf, guessCols, build, tidy };
})();
