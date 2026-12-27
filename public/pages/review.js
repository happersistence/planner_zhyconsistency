/* Review theo ngày, tuần, tháng, năm. Số liệu tự gom, bạn chỉ viết phần cảm nhận.
   review/Y = {highlights, takeaways, reflection, weeks: {'Y-MM-DD của thứ hai': {...}}}; review/Y-M = {..., days: {ngày: {...}}} */
'use strict';
{
  const ASK = {
    day: [['good', 'Ba điều tốt hôm nay', 'Chuyện nhỏ cũng tính'], ['hard', 'Chỗ chưa ổn', 'Điều gì làm mình mất sức? Phần nào mình chỉnh được?'], ['next', 'Ngày mai', 'Một việc quan trọng nhất, và một điều làm khác đi']],
    week: [['good', 'Thắng lợi của tuần', 'Việc xong, người gặp, khoảnh khắc đáng nhớ'], ['keep', 'Giữ, bỏ, thử', 'Giữ thói quen nào? Bỏ gì? Thử một điều gì mới?'], ['money', 'Bốn câu Kakeibo', 'Có bao nhiêu? Muốn để dành bao nhiêu? Đã tiêu bao nhiêu? Làm sao tốt hơn?'], ['next', 'Ba ưu tiên tuần tới', 'Viết ít để làm được']],
    month: [['highlights', 'Đáng nhớ nhất trong tháng', 'Khoảnh khắc, thành quả, chuyến đi, người đã gặp'], ['takeaways', 'Bài học', 'Tháng này dạy mình điều gì?'], ['next', 'Trọng tâm tháng sau', 'Một chủ đề, và một việc sẽ nói không']],
    year: [['highlights', "Past Year's Highlights", 'Những khoảnh khắc, thành quả, chuyến đi, người đã gặp đáng nhớ nhất trong năm'], ['takeaways', 'Takeaways', 'Năm qua dạy mình điều gì? Điều gì nên giữ, điều gì nên bỏ?'], ['reflection', 'Reflection', 'Mình đã thay đổi thế nào? Muốn nhắn gì cho bản thân năm tới?']],
  };
  const NAMES = { day: 'ngày', week: 'tuần', month: 'tháng', year: 'năm' };
  for (const k of Object.keys(ASK)) Custom.def(`ask_${k}`, { title: `Câu hỏi review ${NAMES[k]}`, area: 'Nhật ký, Review', at: ['review'], hint: 'Bỏ một câu thì những gì đã viết ở câu đó vẫn còn và vẫn hiện.', cols: [['name', 'Câu hỏi', 'text'], ['ph', 'Gợi ý trong ô', 'text']], make: () => ASK[k].map(([id, name, ph]) => ({ id, name, ph })) });
  /* Câu đang dùng, cộng câu đã bỏ mà kỳ này còn chữ */
  const asks = (k, doc) => Custom.all(`ask_${k}`).filter((x) => !x.hide || doc[x.id]?.trim?.());
  let kind = 'day', at = null;                 // at = ngày đang xem {y, m, d}
  const move = (p, n) => { const t = new Date(p.y, p.m - 1, p.d + n); return { y: t.getFullYear(), m: t.getMonth() + 1, d: t.getDate() }; };
  const monday = (p) => move(p, -((dow(p.y, p.m, p.d) + 6) % 7));
  const daysOf = (k, p) => { if (k === 'day') return [p]; if (k === 'week') { const a = monday(p); return Array.from({ length: 7 }, (_, i) => move(a, i)); } if (k === 'month') return Array.from({ length: daysIn(p.y, p.m) }, (_, i) => ({ y: p.y, m: p.m, d: i + 1 })); return Array.from({ length: 12 }, (_, i) => daysOf('month', { y: p.y, m: i + 1 })).flat(); };
  const keyOf = (k, p) => (k === 'year' ? `review/${p.y}` : k === 'week' ? `review/${monday(p).y}` : `review/${p.y}-${p.m}`);
  const slot = (k, p) => { const a = monday(p); return k === 'day' ? ['days', p.d] : k === 'week' ? ['weeks', iso(a.y, a.m, a.d)] : null; };
  const read = (k, p) => { const doc = peek(keyOf(k, p)), s = slot(k, p); return (s ? doc?.[s[0]]?.[s[1]] : doc) || {}; };
  function write(k, p, id, v) {
    const key = keyOf(k, p), doc = get(key), s = slot(k, p), o = s ? ((doc[s[0]] ??= {})[s[1]] ??= {}) : doc;
    if (v.trim()) o[id] = v; else delete o[id];
    if (s && !Object.keys(o).length) delete doc[s[0]][s[1]];
    save(key);
  }
  const range = (p) => { const a = monday(p), b = move(a, 6); return `${a.d}/${a.m} - ${b.d}/${b.m}/${b.y}`; };
  const label = (k, p) => (k === 'day' ? `${dow(p.y, p.m, p.d) ? `Thứ ${dow(p.y, p.m, p.d) + 1}` : 'Chủ nhật'}, ${p.d}/${p.m}/${p.y}` : k === 'week' ? range(p) : k === 'month' ? `Tháng ${p.m}, ${p.y}` : String(p.y));
  const step = (n) => { if (kind === 'day') at = move(at, n); else if (kind === 'week') at = move(at, 7 * n); else { const k = at.y * 12 + at.m - 1 + (kind === 'month' ? n : 12 * n); const y = Math.floor(k / 12), m = (k % 12) + 1; at = { y, m, d: Math.min(at.d, daysIn(y, m)) }; } ui.y = at.y; ui.m = at.m; saveUi(); morph(null, render, null, n < 0 ? 'back' : 'go'); };

  function numbers(k, p) {
    const ds = daysOf(k, p).filter((x) => !isFuture(x.y, x.m, x.d)), es = ds.map((x) => Diary.entry(x.y, x.m, x.d)), todos = ds.flatMap((x) => Todos.of(x.y, x.m, x.d)).filter((t) => t.text?.trim()), moods = es.filter((e) => e.mood).map((e) => e.mood);
    let hit = 0, all = 0; for (const x of ds) { const doc = peek(`habit/${x.y}`); for (const b of doc?.habits || []) { if ((b.from || 1) > x.m) continue; all++; if (doc.log?.[b.id]?.[`${x.m}-${x.d}`]) hit++; } }
    const outs = {}; let spent = 0; for (const x of ds) { const mk = `${x.y}-${x.m}`; (outs[mk] ??= Money.outs(x.y, x.m)).forEach((t) => { if (t.d === x.d) spent += t.amt; }); }
    return { n: ds.length, done: todos.filter((t) => t.done).length, todos: todos.length, habit: all ? pct(hit, all) : null, study: sum(ds.map((x) => studyMin(x.y, x.m, x.d))), spent, posts: sum(es.map((e) => Diary.notesOf(e).length)), mood: moods.length ? sum(moods) / moods.length : null };
  }
  const delta = (a, b, up = 1) => (a == null || !b || a === b ? null : h('small', { class: (a > b) === (up > 0) ? 'm-in' : 'm-bad' }, `${a > b ? '▲' : '▼'} ${Math.abs(pct(a - b, b)) || Math.abs(Math.round((a - b) / b * 100))}%`));
  function stats(k, p) {
    const x = numbers(k, p), q = k === 'day' ? move(p, -1) : k === 'week' ? move(p, -7) : k === 'month' ? (p.m === 1 ? { y: p.y - 1, m: 12, d: 1 } : { y: p.y, m: p.m - 1, d: 1 }) : { ...p, y: p.y - 1, d: 1 }, o = numbers(k, q);
    const cell = (icon_, v, l, dl) => h('div', {}, h('i', {}, icon_), h('strong', { class: 'num' }, v), h('span', {}, l), dl);
    return h('section', { class: 'card rv-stats' }, cell('✅', `${x.done}/${x.todos}`, 'việc xong'), cell('🌱', x.habit == null ? '…' : `${x.habit}%`, 'thói quen', delta(x.habit, o.habit)), cell('📚', hours(x.study), 'học', delta(x.study, o.study)), cell('💸', moneyShort(x.spent), 'đã chi', delta(x.spent, o.spent, -1)), cell('📝', x.posts, 'bài nhật ký', delta(x.posts, o.posts)), cell(x.mood == null ? '🙂' : Diary.mood(Math.round(x.mood * 2) / 2)[1], x.mood == null ? '…' : x.mood.toLocaleString('vi-VN', { maximumFractionDigits: 1 }), 'tâm trạng / 5', delta(x.mood, o.mood)));
  }
  /* Tâm trạng từng ngày (tuần, tháng) hoặc từng tháng (năm) */
  function chart(k, p) {
    if (k === 'day') return null;
    const items = k === 'year' ? Array.from({ length: 12 }, (_, i) => { const v = numbers('month', { y: p.y, m: i + 1, d: 1 }).mood; return { label: `T${i + 1}`, value: v, tip: `Tháng ${i + 1}: ${v ? v.toFixed(1).replace('.', ',') : 'chưa ghi'}` }; }) : daysOf(k, p).map((x) => { const v = Diary.entry(x.y, x.m, x.d).mood || null; return { label: k === 'week' ? DOW[dow(x.y, x.m, x.d)] : x.d, value: v, now: isToday(x.y, x.m, x.d), tip: `${x.d}/${x.m}: ${v ? Diary.mood(v)[2] : 'chưa ghi tâm trạng'}` }; });
    return items.some((i) => i.value) ? h('section', { class: 'card stack' }, h('h2', {}, 'Tâm trạng'), columns(items, { max: 5, label: 'Tâm trạng', every: k === 'month' ? 5 : 1 })) : null;
  }
  /* Những gì đã viết ở cấp nhỏ hơn, để khỏi phải nhớ lại */
  function below(k, p) {
    const open = (kk, q) => () => { kind = kk; at = q; ui.y = q.y; ui.m = q.m; saveUi(); render(); };
    let xs = [];
    if (k === 'day') { const ns = Diary.notesOf(Diary.entry(p.y, p.m, p.d)); return ns.length ? h('section', { class: 'card stack' }, h('h2', {}, 'Nhật ký hôm đó'), ns.map((n) => h('p', { class: 'rv-line' }, n.at ? h('b', { class: 'num' }, `${n.at.slice(11)} `) : null, (n.title || n.text || 'Ảnh').slice(0, 220))), h('div', { class: 'row' }, btn('Mở nhật ký', () => Diary.open(p.y, p.m, p.d), { kind: 'small' }))) : null; }
    if (k === 'week') xs = daysOf('week', p).map((q) => ['day', q, `${DOW[dow(q.y, q.m, q.d)]} ${q.d}/${q.m}`]);
    if (k === 'month') { const seen = new Set(); xs = daysOf('month', p).map(monday).filter((q) => !seen.has(iso(q.y, q.m, q.d)) && seen.add(iso(q.y, q.m, q.d))).map((q) => ['week', q, `Tuần ${range(q)}`]); }
    if (k === 'year') xs = Array.from({ length: 12 }, (_, i) => ['month', { y: p.y, m: i + 1, d: 1 }, `Tháng ${i + 1}`]);
    const rows = xs.map(([kk, q, l]) => { const doc = read(kk, q), text = Custom.all(`ask_${kk}`).map(({ id }) => doc[id]).filter((v) => typeof v === 'string' && v.trim()); return [kk, q, l, text]; });
    return h('section', { class: 'card stack' }, h('h2', {}, { week: 'Review từng ngày', month: 'Review từng tuần', year: 'Review từng tháng' }[k]), h('ul', { class: 'rv-below' }, rows.map(([kk, q, l, text]) => h('li', {}, h('button', { type: 'button', onclick: open(kk, q) }, h('b', { class: 'num' }, l), h('span', { class: text.length ? '' : 'muted' }, text.length ? text.join(' · ').slice(0, 180) : 'Chưa viết'))))));
  }
  PAGES.review = () => {
    if (!at) at = today();
    const doc = read(kind, at), p = at, k = kind;
    return h('div', { class: 'stack' },
      h('div', { class: 'rv-top' }, h('div', { class: 'pick', role: 'group', 'aria-label': 'Kỳ review' }, [['day', 'Ngày'], ['week', 'Tuần'], ['month', 'Tháng'], ['year', 'Năm']].map(([v, l]) => h('button', { type: 'button', 'aria-pressed': String(kind === v), onclick: () => morph(null, () => { kind = v; render(); }, null, 'fade') }, l))),
        stepper(label(kind, at), () => step(-1), () => step(1)), btn('Hôm nay', () => { at = today(); render(); }, { kind: 'small' })),
      stats(k, p),
      h('div', { class: `review-grid rv-${k}` }, asks(k, doc).map(({ id, name: title, ph: placeholder }) => h('section', { class: `review-${id}` }, h('h2', {}, title), autoText(doc[id], (v) => write(k, p, id, v), { label: title, placeholder, class: 'auto review-paper' })))),
      h('div', { class: 'row' }, Custom.link(`ask_${k}`, 'Sửa câu hỏi')),
      h('div', { class: 'm-budget' }, chart(k, p), below(k, p)));
  };
}
