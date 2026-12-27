/* Việc theo ngày: đọc, dời ngày, lặp lại.
   month/Y-M.days[ngày] = {todos: [{id, text, done, rep, at, len, cal}], skip: [mã chuỗi đã bỏ ở ngày này]}
   repeat = {rules: [{id, text, from, until, unit: d|w|m|y, n, days: [0..6], at, len, cal}]}
  at = giờ bắt đầu, len = độ dài, đều tính bằng phút; không có at là chưa xếp giờ. cal = mã lịch (Atlanta, Sự kiện...) để tô màu.
   Lần lặp chỉ được tính ra khi xem (virt). Tick, sửa hay dời lần nào thì lần đó mới được ghi vào ngày. */
'use strict';
const Todos = (() => {
  const keyOf = (p) => `month/${p.y}-${p.m}`, day = (p) => iso(p.y, p.m, p.d), read = (s) => { const [y, m, d] = s.split('-').map(Number); return { y, m, d }; };
  const num = (p) => Date.UTC(p.y, p.m - 1, p.d) / 864e5, back = (n) => { const t = new Date(n * 864e5); return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate() }; };
  const rules = () => peek('repeat')?.rules || [], ruleOf = (id) => rules().find((r) => r.id === id);
  const WEEK = [1, 2, 3, 4, 5, 6, 0], same_ = (a, b) => JSON.stringify(a) === JSON.stringify(b);

  function hits(r, p) {
    const at = day(p); if (at < r.from || (r.until && at > r.until)) return false;
    const f = read(r.from), n = r.n || 1;
    if (r.unit === 'd') return (num(p) - num(f)) % n === 0;
    if (r.unit === 'w') { const monday = num(f) - (dow(f.y, f.m, f.d) + 6) % 7; return (r.days || []).includes(dow(p.y, p.m, p.d)) && Math.floor((num(p) - monday) / 7) % n === 0; }
    const last = p.d === Math.min(f.d, daysIn(p.y, p.m)), gap = (p.y - f.y) * 12 + p.m - f.m;      // ngày 31 thì tháng ngắn lấy ngày cuối
    return last && (r.unit === 'm' ? gap % n === 0 : gap % (12 * n) === 0);
  }
  /* k lần tới, tính từ ngày a */
  function next(r, a, k = 1) { const out = []; for (let i = Math.max(num(a), num(read(r.from))), end = i + 14700; i < end && out.length < k; i++) { const p = back(i); if (r.until && day(p) > r.until) break; if (hits(r, p)) out.push(p); } return out; }

  function of(y, m, d) {
    const p = { y, m, d }, e = peek(keyOf(p))?.days?.[d], own = e?.todos || [];
    return [...own, ...rules().filter((r) => hits(r, p) && !e?.skip?.includes(r.id) && !own.some((t) => t.rep === r.id)).map((r) => ({ id: `${r.id}@${day(p)}`, text: r.text, done: false, rep: r.id, ...extra(r), virt: true }))];
  }
  /* Các lịch để phân loại và tô màu, sửa được trong Tuỳ biến */
  const COLORS = ['#ffc9a8', '#a8e6df', '#f7b8d4', '#c3c8f7', '#dbe8a0', '#f5b5b0', '#d9c7b4'];
  Custom.def('cals', { title: 'Các lịch', area: 'Lịch', at: ['schedule', 'month'], keep: true, hint: 'Đặt tên và bấm ô màu để chọn màu tuỳ thích. Bỏ một lịch thì việc bên trong vẫn còn.', cols: [['color', 'Màu', 'color'], ['name', 'Tên lịch', 'text']], blank: () => ({ color: COLORS[Custom.all('cals').length % COLORS.length] }),
    make: () => [['atlanta', 'Atlanta', '#b5e8c3'], ['event', 'Sự kiện', '#b3d9fa'], ['teach', 'Dạy học', '#fbe79a'], ['routine', 'Daily Routine', '#d5c4f7']].map(([id, name, color]) => ({ id, name, color })) });
  const calOf = (t) => (t.cal && Custom.find('cals', t.cal)) || null;
  /* Việc gắn một lịch đang dùng thì chỉ hiện ở trang Lịch, không hiện ở trang Tháng. Bỏ lịch đó thì việc về lại Tháng */
  const apart = (t) => !!t.cal && Custom.list('cals').some((c) => c.id === t.cal);
  /* Giờ và lịch: phần đi theo việc khi đổi cách lặp */
  const extra = (t) => ({ ...slotOf(t), ...(t.cal ? { cal: t.cal } : {}) });
  const SPAN = 90;                                               // việc mới xếp giờ: gợi ý dài 1 tiếng rưỡi
  const slotOf = (t) => (t.at == null ? {} : { at: t.at, len: t.len || 60 });
  const clock = (min) => `${pad(Math.floor(min / 60) % 24)}:${pad(min % 60)}`;
  const clean = ({ virt, ...t }) => t;
  /* Ghi cả ngày: list là danh sách đang thấy, skip là các chuỗi bỏ ở ngày này. Không tự lưu */
  function put(p, list, skip) {
    const doc = get(keyOf(p), () => ({ days: {} })), e = { ...(doc.days ??= {})[p.d] };
    delete e.todos; delete e.skip;
    const todos = list.map(clean); if (todos.length) e.todos = todos; if (skip?.length) e.skip = [...new Set(skip)];
    if (Object.keys(e).length) doc.days[p.d] = e; else delete doc.days[p.d];
  }
  const skipOf = (p) => peek(keyOf(p))?.days?.[p.d]?.skip || [], saved = (list) => list.filter((t) => !t.virt);
  function tick(p, t, done) { t.done = done; delete t.virt; const list = of(p.y, p.m, p.d), x = list.find((z) => z.id === t.id); if (!x) return; x.done = done; delete x.virt; put(p, saved(list), skipOf(p)); save(keyOf(p)); }

  /* Chạy một thay đổi có thể đụng nhiều tháng, chỉ lưu phần đổi, cho hoàn tác cả cụm */
  function run(fn, msg) {
    const keys = () => Object.keys(db).filter((k) => k === 'repeat' || k.startsWith('month/')), old = Object.fromEntries(keys().map((k) => [k, structuredClone(db[k])]));
    fn();
    const hit = keys().filter((k) => !same_(db[k], old[k]));
    hit.forEach(save); render();
    if (hit.length) toast(msg, { label: 'Hoàn tác', run: () => { hit.forEach((k) => { db[k] = old[k] ?? (k === 'repeat' ? { rules: [] } : { days: {} }); save(k); }); render(); } });
  }
  const drop = (p, t) => put(p, saved(of(p.y, p.m, p.d)).filter((x) => x.id !== t.id), [...skipOf(p), ...(t.rep ? [t.rep] : [])]);
  /* Đặt việc vào ngày q, trước việc có id là before. Dời một lần lặp sang ngày khác thì nó thành việc thường */
  function place(p, q, t, before) {
    if (day(p) === day(q)) { const all = of(q.y, q.m, q.d), x = all.find((z) => z.id === t.id), list = all.filter((z) => z !== x), i = list.findIndex((z) => z.id === before); if (!x || before === t.id) return; list.splice(i < 0 ? list.length : i, 0, x); if (!same_(list, all)) put(q, list, skipOf(q)); return; }
    drop(p, t);
    const { rep, ...x } = clean(t), all = of(q.y, q.m, q.d), i = all.findIndex((z) => z.id === before);
    if (rep) x.id = uid();
    if (i < 0) put(q, [...saved(all), x], skipOf(q)); else { all.splice(i, 0, x); put(q, all, skipOf(q)); }
  }
  const move = (p, q, t, before) => run(() => place(p, q, t, before), day(p) === day(q) ? 'Đã đổi thứ tự' : `Đã dời sang ${q.d}/${q.m}${t.rep ? ', chỉ lần này' : ''}`);
  /* Xếp giờ: at = null là bỏ giờ. Với việc lặp thì chỉ đổi lần này */
  function plan(p, q, t, at, len) {
    const moved = day(p) !== day(q), only = t.rep ? ', chỉ lần này' : '';
    run(() => {
      const list = of(p.y, p.m, p.d), x = list.find((z) => z.id === t.id); if (!x) return;
      delete x.at; delete x.len; delete x.virt; if (at != null) Object.assign(x, { at, len });
      put(p, saved(list), skipOf(p));
      if (moved) place(p, q, x);
    }, at == null ? `Đã bỏ giờ${only}` : `Đã xếp ${clock(at)}${moved ? ` ngày ${q.d}/${q.m}` : ''}${only}`);
  }


  /* Dọn các lần đã ghi của một chuỗi từ ngày at: lần chưa xong thì gỡ, lần xong giữ lại */
  function sweep(id, at, to) {
    for (const k of Object.keys(db)) {
      const x = /^month\/(\d+)-(\d+)$/.exec(k); if (!x) continue;
      for (const d of Object.keys(db[k]?.days || {})) { const p = { y: +x[1], m: +x[2], d: +d }, e = db[k].days[d]; if (day(p) < at || !(e.skip?.includes(id) || e.todos?.some((t) => t.rep === id))) continue;
        put(p, (e.todos || []).filter((t) => t.rep !== id || t.done).map((t) => { if (t.rep !== id) return t; const { rep, ...o } = t; return to ? { ...o, rep: to } : o; }), (e.skip || []).flatMap((s) => (s === id ? to || [] : s))); }
    }
  }
  /* Dừng chuỗi từ ngày at */
  function stop(r, at, to) { const doc = get('repeat'), had = next(r, read(r.from))[0]; sweep(r.id, at, to); if (had && day(had) < at) r.until = day(back(num(read(at)) - 1)); else doc.rules = doc.rules.filter((x) => x !== r); }

  /* ---------- Lời mô tả ---------- */
  const names = (days) => WEEK.filter((d) => days.includes(d)).map((d) => (d ? `thứ ${d + 1}` : 'chủ nhật')).join(', ').replace(/, thứ /g, ', ');
  function say(r) {
    const n = r.n || 1, f = read(r.from), base = { d: n === 1 ? 'Mỗi ngày' : n === 2 ? 'Cách ngày' : `Mỗi ${n} ngày`, w: `${n === 1 ? 'Hằng tuần' : `Mỗi ${n} tuần`}: ${names(r.days || [])}`, m: `${n === 1 ? 'Hằng tháng' : `Mỗi ${n} tháng`}, ngày ${f.d}`, y: `${n === 1 ? 'Hằng năm' : `Mỗi ${n} năm`}, ${f.d}/${f.m}` }[r.unit];
    return base + (r.until ? `, tới ${r.until.split('-').reverse().join('/')}` : '');
  }
  const kindOf = (r) => { if (!r) return 'none'; const n = r.n || 1; if (r.unit === 'd' && n < 3) return n === 1 ? 'day' : 'alt'; if (n > 1) return 'custom'; return { w: same_([...r.days].sort(), [1, 2, 3, 4, 5]) ? 'work' : 'week', m: 'month', y: 'year', d: 'custom' }[r.unit]; };

  /* ---------- Hộp sửa một việc: tên, ngày, giờ, lặp lại. t không có id là việc mới ---------- */
  function edit(p, t) {
    const old = t.rep && ruleOf(t.rep), today_ = today(), f = (l, el, hint) => h('label', { class: 'm-field' }, h('span', {}, l), el, hint && h('small', { class: 'muted' }, hint));
    const name = h('input', { type: 'text', value: t.text, autocomplete: 'off' }), when = h('input', { type: 'date', value: day(p), onchange: () => { if (!when.value) when.value = day(p); if (!touched) x.days = [dow(...Object.values(read(when.value)))]; box.refresh(); } });
    const mins = (s) => { const [a, b] = s.split(':').map(Number); return a * 60 + b; };
    const start = h('input', { type: 'time', value: t.at == null ? '' : clock(t.at), onchange: () => { if (start.value) end_.value = clock(Math.min(mins(start.value) + span, 1440)); } }), end_ = h('input', { type: 'time', value: t.at == null ? '' : clock(t.at + (t.len || 60)), onchange: () => { if (start.value && end_.value) { const n = (mins(end_.value) || 1440) - mins(start.value); if (n > 0) span = n; } } });
    let span = t.len || (t.at == null ? SPAN : 60), cal = t.cal || '';
    const cals = live(() => [['', 'Không'], ...Custom.list('cals').map((c) => [c.id, c.name, c.color])].map(([id, l, color]) => h('button', { type: 'button', class: 'td-cal', style: color ? { '--cal': color } : {}, 'aria-pressed': String(cal === id), onclick: () => { cal = id; cals.refresh(); } }, color && h('i'), l)).concat(btn('Tạo, sửa lịch', () => Custom.edit('cals', () => cals.refresh()), { ico: 'edit', kind: 'small' })), 'td-cals');
    /* Giờ đang chọn: {} là chưa xếp, null là sai. Kết thúc 00:00 là nửa đêm */
    const slot = () => { if (!start.value) return end_.value ? null : {}; const at = mins(start.value), len = end_.value ? (mins(end_.value) || 1440) - at : Math.min(span, 1440 - at); return len > 0 ? { at, len } : null; };
    const x = { unit: old?.unit || 'w', n: old?.n || 1, days: old?.days ? [...old.days] : [dow(p.y, p.m, p.d)], until: old?.until || '', times: 10 };
    let kind = kindOf(old), touched = !!old, end = x.until ? 'date' : 'never';
    const KINDS = [['none', 'Không lặp'], ['day', 'Mỗi ngày'], ['alt', 'Cách ngày'], ['work', 'Thứ 2 tới thứ 6'], ['week', 'Hằng tuần'], ['month', 'Hằng tháng'], ['year', 'Hằng năm'], ['custom', 'Tuỳ chỉnh']];
    const build = () => {
      if (kind === 'none') return null;
      const r = { from: when.value, ...{ day: { unit: 'd', n: 1 }, alt: { unit: 'd', n: 2 }, work: { unit: 'w', n: 1, days: [1, 2, 3, 4, 5] }, week: { unit: 'w', n: 1, days: x.days }, month: { unit: 'm', n: 1 }, year: { unit: 'y', n: 1 }, custom: { unit: x.unit, n: x.n, ...(x.unit === 'w' ? { days: x.days } : {}) } }[kind] };
      if (end === 'date' && x.until) r.until = x.until;
      if (end === 'times') { const all = next(r, read(r.from), x.times); if (all.length) r.until = day(all.at(-1)); }
      return r;
    };
    const pick = (label, opts, value, set) => h('div', { class: 'pick wrap', role: 'group', 'aria-label': label }, opts.map(([v, l]) => h('button', { type: 'button', 'aria-pressed': String(v === value), onclick: () => { set(v); box.refresh(); } }, l)));
    const peekNext = live(() => { const r = build(); if (!r) return null; const xs = next(r, read(r.from), 5); return h('p', { class: xs.length ? 'muted' : 'm-bad' }, xs.length ? `${say(r)}. Các lần tới: ${xs.map((q) => `${q.d}/${q.m}`).join(', ')}.` : 'Cách lặp này không rơi vào ngày nào. Chọn lại thứ hoặc ngày kết thúc.'); });
    const box = live(() => { const byWeek = kind === 'week' || (kind === 'custom' && x.unit === 'w');
      return [pick('Lặp lại', KINDS, kind, (v) => { kind = v; }),
        kind === 'custom' ? h('div', { class: 'td-every' }, h('span', {}, 'Cứ mỗi'), h('input', { type: 'number', min: 1, max: 99, value: x.n, 'aria-label': 'Số', oninput: (e) => { x.n = clamp(Math.round(Number(e.target.value)) || 1, 1, 99); peekNext.refresh(); } }), h('select', { 'aria-label': 'Đơn vị', onchange: (e) => { x.unit = e.target.value; box.refresh(); } }, [['d', 'ngày'], ['w', 'tuần'], ['m', 'tháng'], ['y', 'năm']].map(([v, l]) => h('option', { value: v, selected: v === x.unit }, l)))) : null,
        byWeek ? h('div', { class: 'td-days', role: 'group', 'aria-label': 'Các thứ trong tuần' }, WEEK.map((d) => h('button', { type: 'button', 'aria-pressed': String(x.days.includes(d)), 'aria-label': names([d]), onclick: () => { touched = true; x.days = x.days.includes(d) ? x.days.filter((v) => v !== d) : [...x.days, d]; box.refresh(); } }, DOW[d]))) : null,
        kind !== 'none' ? [h('div', { class: 'm-field' }, h('span', {}, 'Kết thúc'), pick('Kết thúc', [['never', 'Không hết'], ['date', 'Đến ngày'], ['times', 'Sau số lần']], end, (v) => { end = v; })),
          end === 'date' ? h('input', { type: 'date', 'aria-label': 'Đến ngày', min: when.value, value: x.until, onchange: (e) => { x.until = e.target.value; peekNext.refresh(); } }) : end === 'times' ? h('input', { type: 'number', min: 1, max: 999, 'aria-label': 'Số lần', value: x.times, oninput: (e) => { x.times = clamp(Math.round(Number(e.target.value)) || 1, 1, 999); peekNext.refresh(); } }) : null, (peekNext.refresh(), peekNext)] : null]; }, 'stack');
    const go = (n) => () => { when.value = day(back(num(n))); when.dispatchEvent(new Event('change')); };
    const submit = () => {
      const text = name.value.trim(), q = read(when.value), r = build(), was = old && (({ id, text: a, from, at, len, cal, ...o }) => o)(old), now = r && (({ from, ...o }) => o)(r);
      if (!text) { toast('Đặt tên việc trước nhé.'); name.focus(); return; }
      const s = slot();
      if (s && cal) s.cal = cal;
      if (!s) { toast('Giờ kết thúc phải sau giờ bắt đầu.'); (start.value ? end_ : start).focus(); return; }
      if (r && !next(r, q).length) { toast('Cách lặp này không rơi vào ngày nào. Chọn lại thứ hoặc ngày kết thúc.'); return; }
      const sameRule = old && r && kindOf(old) === kind && (old.until || '') === (r.until || '') && was.unit === now.unit && (was.n || 1) === now.n && same_([...(was.days || [])].sort(), [...(now.days || [])].sort());
      d.close();
      if (!t.id) {
        run(() => { if (r) (get('repeat').rules ??= []).push({ id: uid(), text, ...r, ...s }); else put(q, [...saved(of(q.y, q.m, q.d)), { id: uid(), text, done: false, ...s }], skipOf(q)); }, 'Đã thêm việc');
        return;
      }
      if (sameRule && text === t.text && same_(s, extra(t))) { if (day(p) !== day(q)) move(p, q, t); return; }
      run(() => {
        const at = day(p) < day(q) ? day(p) : day(q), id = uid();
        if (!old) { if (!r) { const all = saved(of(p.y, p.m, p.d)), z = all.find((v) => v.id === t.id); if (!z) return; delete z.at; delete z.len; delete z.cal; Object.assign(z, { text }, s); put(p, all, skipOf(p)); if (day(p) !== day(q)) place(p, q, z); return; } drop(p, { id: t.id }); } else { stop(old, at, r ? id : null); if (!r) { drop(p, { id: t.id }); put(q, [...saved(of(q.y, q.m, q.d)), { id: uid(), text, done: !!t.done, ...s }], skipOf(q)); return; } }
        (get('repeat').rules ??= []).push({ id, text, ...r, ...s });
        if (t.done && !old && hits(r, q)) put(q, [...saved(of(q.y, q.m, q.d)), { id: `${id}@${day(q)}`, text, done: true, rep: id, ...s }], skipOf(q));
      }, r ? `${say(r)}: ${text}` : old ? 'Đã dừng lặp từ ngày này' : 'Đã lưu việc');
    };
    const del = () => {
      d.close();
      if (!old) { run(() => drop(p, t), 'Đã xoá việc'); return; }
      const c = dialog(`Xoá “${t.text.slice(0, 40)}”`, h('div', { class: 'stack' }, [['Chỉ ngày này', `Bỏ lần ${p.d}/${p.m}, các ngày khác giữ nguyên.`, () => drop(p, t), 'Đã bỏ lần này'], ['Từ ngày này về sau', 'Những ngày trước vẫn còn.', () => stop(old, day(p), null), 'Đã dừng chuỗi việc'], ['Cả chuỗi', 'Chỉ giữ lại các lần đã đánh dấu xong.', () => stop(old, old.from, null), 'Đã xoá cả chuỗi']].map(([l, s, fn, msg]) => h('button', { type: 'button', class: 'm-plan', onclick: () => { c.close(); run(fn, msg); } }, h('b', {}, l), h('span', { class: 'muted' }, s)))));
    };
    const d = dialog(!t.id ? 'Việc mới' : old ? 'Việc lặp lại' : 'Sửa việc', h('form', { class: 'stack', onsubmit: (e) => { e.preventDefault(); submit(); } }, f('Việc', name),
      f('Ngày', when), h('div', { class: 'row' }, btn('Hôm nay', go(today_), { kind: 'small' }), btn('Ngày mai', () => go(back(num(today_) + 1))(), { kind: 'small' }), btn('+1 ngày', () => go(back(num(read(when.value)) + 1))(), { kind: 'small' }), btn('+1 tuần', () => go(back(num(read(when.value)) + 7))(), { kind: 'small' })),
      h('div', { class: 'td-hours' }, f('Bắt đầu', start), f('Kết thúc', end_), btn('Bỏ giờ', () => { start.value = end_.value = ''; })),
      h('div', { class: 'm-field' }, h('span', {}, 'Lịch'), cals, h('small', { class: 'muted' }, 'Việc có chọn lịch chỉ hiện ở trang Lịch, không hiện ở trang Tháng.')),
      h('b', {}, 'Lặp lại'), box, old ? h('p', { class: 'muted' }, 'Đổi tên, giờ, lịch hoặc cách lặp thì áp dụng từ ngày này về sau. Chỉ đổi ngày thì dời riêng lần này. Muốn sửa chữ riêng một ngày thì gõ thẳng trong ô lịch. Muốn đổi giờ riêng một ngày thì kéo trong trang Lịch.') : null,
      h('footer', {}, t.id && btn('Xoá', del, { kind: 'm-del' }), btn('Huỷ', () => d.close()), h('button', { type: 'submit', class: 'btn primary' }, 'Lưu'))));
    d.classList.add('cz-dialog');
    if (!t.id) name.focus();
  }
  /* Giờ của việc, bấm để sửa */
  const badge = (p, t) => { const c = calOf(t), when = t.at == null ? '' : `${clock(t.at)} - ${clock(t.at + (t.len || 60))}`, all = [c?.name, when].filter(Boolean).join(', '); if (!all) return null; return h('button', { type: 'button', class: `td-time${c ? ' has-cal' : ''}`, style: c ? { '--cal': c.color } : {}, title: all, 'aria-label': `${all}. Sửa`, onclick: (e) => { if (!t.text?.trim()) return; e.currentTarget.closest('dialog')?.close(); edit(p, t); } }, when ? clock(t.at) : c.name); };

  /* ---------- Tay cầm: kéo để dời, bấm để mở hộp sửa ---------- */
  function grip(p, t) {
    let from = null, ghost = null, spot = null, dragged = false, frame = 0, at = [0, 0];
    const mark = (el) => { document.querySelectorAll('.td-drop').forEach((z) => z !== el && z.classList.remove('td-drop')); el?.classList.add('td-drop'); };
    const aim = () => { const el = document.elementFromPoint(...at), box = el?.closest('[data-day]'); let li = null, before = null;
      if (box) { const lis = [...box.querySelectorAll('.month-todos > li[data-id]')]; li = lis.find((z) => { const r = z.getBoundingClientRect(); return at[1] < r.top + r.height / 2; }); before = li?.dataset.id || null; }
      document.querySelectorAll('.td-before').forEach((z) => z.classList.remove('td-before')); li?.classList.add('td-before'); mark(box); spot = box && { q: read(box.dataset.day), before }; };
    const roll = () => { if (!from) return; const e = 70, v = at[1] < e ? at[1] - e : at[1] > innerHeight - e ? at[1] - innerHeight + e : 0; if (v && dragged) { scrollBy(0, v / 4); aim(); } frame = requestAnimationFrame(roll); };
    const finish = () => { cancelAnimationFrame(frame); from = null; ghost?.remove(); ghost = null; mark(null); document.querySelectorAll('.td-before').forEach((z) => z.classList.remove('td-before')); document.body.classList.remove('td-dragging'); removeEventListener('keydown', esc, true); };
    const esc = (e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); finish(); } };
    const r = t.rep && ruleOf(t.rep), label = `Dời hoặc lặp lại: ${t.text || 'việc mới'}`;
    return h('button', { type: 'button', class: `td-grip${r ? ' rep' : ''}`, 'aria-label': label, title: r ? `${say(r)}. Kéo để dời, bấm để sửa` : 'Kéo để dời ngày, bấm để đặt giờ, lặp lại',
      onpointerdown: (e) => { if (e.button || !t.text?.trim()) return; from = [e.clientX, e.clientY]; at = [...from]; dragged = false; spot = null; e.currentTarget.setPointerCapture(e.pointerId); addEventListener('keydown', esc, true); frame = requestAnimationFrame(roll); },
      onpointermove: (e) => { if (!from) return; at = [e.clientX, e.clientY]; if (!dragged && Math.hypot(at[0] - from[0], at[1] - from[1]) < 5) return;
        if (!dragged) { dragged = true; ghost = h('div', { class: 'td-ghost', 'aria-hidden': 'true' }, t.text.slice(0, 60)); document.body.append(ghost); document.body.classList.add('td-dragging'); }
        ghost.style.transform = `translate(${at[0] + 10}px, ${at[1] + 8}px)`; aim(); },
      onpointerup: () => { const go = from && dragged && spot; finish(); if (go) move(p, go.q, t, go.before); }, onpointercancel: () => { finish(); },
      onclick: (e) => { if (dragged) { dragged = false; return; } if (!t.text?.trim()) { toast('Gõ tên việc trước, rồi mới dời hoặc đặt lặp lại.'); return; } e.currentTarget.closest('dialog')?.close(); edit(p, t); } }, r ? '↻' : '⠿');
  }

  /* Danh sách mọi việc đang lặp */
  function listAll() {
    const t = today(), xs = rules().filter((r) => !apart(r)).map((r) => [r, next(r, t)[0]]).sort((a, b) => !a[1] - !b[1]);
    const d = dialog('Việc lặp lại', xs.length ? h('ul', { class: 'm-bills' }, xs.map(([r, q]) => h('li', { class: q ? '' : 'paid' }, h('button', { type: 'button', class: 'm-row', onclick: () => { d.close(); const p = q || read(r.from), now = of(p.y, p.m, p.d).find((v) => v.rep === r.id) || { id: `${r.id}@${day(p)}`, text: r.text, rep: r.id, ...extra(r), virt: true }; edit(p, { ...now, text: r.text }); } }, h('span', { class: 'm-what' }, h('b', {}, r.text), h('small', {}, `${say(r)}. ${q ? `Lần tới ${q.d}/${q.m}` : 'Đã kết thúc'}`))), iconBtn('trash', `Xoá chuỗi ${r.text}`, () => { d.close(); run(() => stop(r, r.from, null), 'Đã xoá cả chuỗi'); }))))
      : h('p', { class: 'muted' }, 'Chưa có việc nào lặp lại. Bấm vào dấu ⠿ trước một việc để đặt.'), h('footer', {}, btn('Đóng', () => d.close())));
  }
  return { of, put, run, place, tick, plan, clock, SPAN, calOf, apart, badge, grip, edit, move, listAll, rules, skipOf };
})();
