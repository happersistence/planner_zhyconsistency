/* Nhìn lại năm: gom số liệu cả năm thành các thẻ, phát như story, hoặc tải thành một ảnh dọc. Không lưu gì thêm. */
'use strict';
{
  const { move } = Smart;
  const num = (n) => n.toLocaleString('vi-VN', { maximumFractionDigits: 1 });
  const FILL = new Set('và là của có cho không được một những các với để này đó thì mà đã đang sẽ rất cũng như khi nên vì nhưng hay hoặc từ trong ngoài trên dưới ra vào lên xuống đi đến tới lại còn nữa thôi rồi mình tôi bạn em anh chị nó họ ai gì nào sao thế vậy ở về bị làm quá hơn nhất nhiều ít mỗi cả hết chỉ vẫn ngày hôm nay qua mai lúc nhé nha à ạ ơi hai ba bốn năm'.split(' '));
  let secret = true;                       // ẩn số tiền: mặc định, để mở trước mặt người khác không ngại

  /* Mốc dài nhất của một dãy ngày */
  const longest = (days, test) => { let n = 0, best = 0, end = null; for (const p of days) { if (test(p)) { n++; if (n > best) { best = n; end = p; } } else n = 0; } return { n: best, end }; };
  function facts(y) {
    const t = today(), days = []; for (let p = { y, m: 1, d: 1 }; p.y === y && !isFuture(p.y, p.m, p.d); p = move(p, 1)) days.push(p);
    const es = days.map((p) => ({ p, e: Diary.entry(p.y, p.m, p.d) })), notes = es.flatMap(({ p, e }) => Diary.notesOf(e).map((n) => ({ p, n }))), moods = es.filter((x) => x.e.mood), byMonth = Array.from({ length: 12 }, (_, i) => { const xs = moods.filter((x) => x.p.m === i + 1).map((x) => x.e.mood); return xs.length >= 3 ? sum(xs) / xs.length : 0; });
    const words = {}, texts = notes.map(({ n }) => n.text || ''); let count = 0;
    for (const s of texts) { const clauses = s.toLowerCase().normalize('NFC').split(/[^\p{L}\s]+/u); for (const c of clauses) { const ws = c.split(/\s+/).filter(Boolean); count += ws.length; for (let i = 0; i + 1 < ws.length; i++) if (!FILL.has(ws[i]) && !FILL.has(ws[i + 1]) && ws[i].length > 1 && ws[i + 1].length > 1) { const k = `${ws[i]} ${ws[i + 1]}`; words[k] = (words[k] || 0) + 1; } } }
    const todos = days.flatMap((p) => Todos.of(p.y, p.m, p.d)).filter((x) => x.text?.trim()), habit = peek(`habit/${y}`), hs = (habit?.habits || []).filter((x) => x.name?.trim()).map((hb) => ({ name: hb.name, n: days.filter((p) => habit.log?.[hb.id]?.[`${p.m}-${p.d}`]).length, run: longest(days, (p) => habit.log?.[hb.id]?.[`${p.m}-${p.d}`]).n })).filter((x) => x.n).sort((a, b) => b.n - a.n);
    const logs = peek(`study/${y}`)?.logs || [], subject = {}; logs.forEach((l) => { const k = (l.note || l.subject || '').trim(); if (k) subject[k] = (subject[k] || 0) + l.min; });
    const runs = peek(`walk/${y}`)?.logs || [], months = Array.from({ length: 12 }, (_, i) => i + 1), group = {}, day = {}; let cafe = 0;
    months.forEach((m) => Money.outs(y, m).forEach((x) => { const g = Money.cat(x.cat).group; group[g] = (group[g] || 0) + x.amt; if (!x.bill && g !== 'rental') day[`${x.d}/${m}`] = (day[`${x.d}/${m}`] || 0) + x.amt; if (x.cat === 'cafe') cafe++; }));
    const income = sum(months.map((m) => incomeOf(y, m) || 0)), spent = sum(months.map((m) => spentOf(y, m))), draws = {}; Object.values(peek(`tarot/${y}`)?.draws || {}).forEach((x) => { draws[x.card] = (draws[x.card] || 0) + 1; });
    const top = (o) => Object.entries(o).sort((a, b) => b[1] - a[1]);
    return { y, days, es, notes, moods, byMonth, count, words: top(words).filter(([, n]) => n >= 3).reduce((o, x) => (o.some(([w]) => w.split(' ').some((k) => x[0].split(' ').includes(k))) ? o : [...o, x]), []).slice(0, 8), photos: notes.flatMap(({ p, n }) => (n.photos || []).map((u) => ({ u, p }))), writing: longest(days, (p) => Diary.written(Diary.entry(p.y, p.m, p.d))), feels: top(es.flatMap((x) => x.e.feels || []).reduce((o, k) => { o[k] = (o[k] || 0) + 1; return o; }, {})),
      todos: { all: todos.length, done: todos.filter((x) => x.done).length }, hs, study: sum(logs.map((l) => l.min)), subject: top(subject), km: Math.round(sum(runs.map((l) => l.km)) * 10) / 10, far: Math.max(0, ...runs.map((l) => l.km)), runs: runs.length, group: top(group), day: top(day), cafe, income, spent,
      goals: peek(`goals/${y}`)?.goals || [], quests: (peek(`quest/${y}`)?.tiles || []).filter((q) => q.text?.trim() || q.img), tops: Custom.list('tops').map((f) => ({ f, x: peek(`top/${y}`)?.[f.id]?.[0] })).filter((z) => z.x), card: top(draws)[0], over: t.y > y };
  }

  /* Một ô vuông mỗi ngày, màu theo tâm trạng */
  function year(f) {
    const by = new Map(f.moods.map((x) => [iso(x.p.y, x.p.m, x.p.d), x.e.mood]));
    return h('div', { class: 'wr-year', role: 'img', 'aria-label': `Tâm trạng ${f.moods.length} ngày trong năm` }, Array.from({ length: 12 }, (_, i) => h('div', {}, h('small', {}, `T${i + 1}`), Array.from({ length: daysIn(f.y, i + 1) }, (_, d) => { const v = by.get(iso(f.y, i + 1, d + 1)); return h('i', { class: v ? `m${clamp(Math.round(v), 1, 5)}` : '', title: `${d + 1}/${i + 1}${v ? `: ${Diary.mood(v)?.[2] || ''}` : ''}` }); }))));
  }
  const bars = (rows) => { const top = Math.max(...rows.map((r) => r[1])); return h('ul', { class: 'wr-bars' }, rows.map(([name, v, label]) => h('li', {}, h('span', {}, name), h('b', { class: 'num' }, label), h('i', { style: { width: `${Math.max(4, (v / top) * 100)}%` } })))); };
  const cash = (n) => (secret ? '•••' : moneyShort(n));

  /* Mỗi thẻ: [mã, màu, tựa nhỏ, số to, lời, phần thêm] */
  function cards(f) {
    const out = [], add = (id, hue, label, big, text, more) => out.push({ id, hue, label, big, text, more }), avg = (xs) => sum(xs) / xs.length;
    if (f.moods.length) { const m = avg(f.moods.map((x) => x.e.mood)), best = f.byMonth.indexOf(Math.max(...f.byMonth)), near = Diary.mood(Math.round(m * 2) / 2); add('mood', 355, 'Tâm trạng cả năm', `${near?.[1] || ''} ${num(m)}/5`, `${f.moods.length} ngày có ghi.${f.byMonth[best] ? ` Tháng ${best + 1} là tháng vui nhất.` : ''}`, year(f)); }
    if (f.notes.length) add('diary', 60, 'Nhật ký', `${num(f.notes.length)} bài`, `${num(f.count)} chữ${f.photos.length ? `, ${f.photos.length} ảnh` : ''}. Dài nhất ${f.writing.n} ngày liền có ghi.`, f.words.length ? h('div', { class: 'wr-words' }, f.words.map(([w, n], i) => h('span', { style: { fontSize: `${26 - i * 1.6}px` }, title: `${n} lần` }, w))) : null);
    if (f.photos.length) { const step = Math.max(1, Math.floor(f.photos.length / 9)), some = f.photos.filter((_, i) => i % step === 0).slice(0, 9); add('photo', 25, 'Khoảnh khắc', `${f.photos.length} ảnh`, '', h('div', { class: `wr-photos n${Math.min(9, some.length)}` }, some.map(({ u, p }) => h('button', { type: 'button', 'aria-label': `Ảnh ngày ${p.d}/${p.m}`, onclick: () => Diary.open(p.y, p.m, p.d) }, h('img', { src: u, alt: '', loading: 'lazy' }))))); }
    if (f.hs.length) add('habit', 145, 'Thói quen bền nhất', f.hs[0].name, `${f.hs[0].n} ngày, chuỗi dài nhất ${f.hs[0].run} ngày.`, bars(f.hs.slice(0, 5).map((x) => [x.name, x.n, `${x.n} ngày`])));
    if (f.todos.done) add('todo', 230, 'Việc đã xong', num(f.todos.done), `Trên ${num(f.todos.all)} việc đã đặt ra, tức ${pct(f.todos.done, f.todos.all)}%.`);
    if (f.study) add('study', 250, 'Giờ học', hours(f.study), f.subject[0] ? `Nhiều nhất là ${f.subject[0][0]}.` : '', f.subject.length > 1 ? bars(f.subject.slice(0, 5).map(([n, v]) => [n, v, hours(v)])) : null);
    if (f.km) add('walk', 170, 'Đã chạy', `${num(f.km)} km`, `${f.runs} lần, lần xa nhất ${num(f.far)} km.`);
    if (f.spent) add('money', 155, 'Tiền đi đâu', cash(f.spent), [!secret && f.income && `Thu ${cash(f.income)}, ${f.income >= f.spent ? `để dành ${pct(f.income - f.spent, f.income)}%` : `chi vượt ${moneyShort(f.spent - f.income)}`}.`, f.cafe && `${f.cafe} lần cà phê, trà sữa.`, f.day[0] && `Ngày tiêu nhiều nhất là ${f.day[0][0]}.`].filter(Boolean).join(' '), f.group.length ? bars(f.group.slice(0, 5).map(([g, v]) => [`${Money.cat(g).icon} ${Money.cat(g).name}`, v, secret ? `${pct(v, f.spent)}%` : moneyShort(v)])) : null);
    if (f.goals.length || f.quests.length) { const won = f.goals.filter((g) => goalPct(g) >= 100), q = f.quests.filter((x) => x.done); add('goal', 40, 'Mục tiêu và thử thách', `${won.length + q.length}/${f.goals.length + f.quests.length}`, 'Mục tiêu và side quest đã hoàn thành.', h('ul', { class: 'wr-list' }, [...f.goals.map((g) => [goalPct(g) >= 100 ? '🏆' : '🎯', g.title, `${goalPct(g)}%`]), ...f.quests.map((x) => [x.done ? '✅' : '🧭', x.text || 'Quest có ảnh', ''])].slice(0, 7).map(([i, t, r]) => h('li', {}, h('span', {}, i), h('span', {}, t || '(chưa đặt tên)'), h('b', { class: 'num' }, r))))); }
    if (f.tops.length) add('top', 325, 'Hạng nhất của năm', f.tops[0].x.name, `${f.tops[0].f.name}${f.tops[0].x.by ? `, ${f.tops[0].x.by}` : ''}`, h('ul', { class: 'wr-list' }, f.tops.map(({ f: t, x }) => h('li', {}, x.img ? h('img', { src: x.img, alt: '' }) : h('span', {}, t.icon), h('span', {}, x.name), h('small', {}, t.name)))));
    if (f.card?.[1] > 1) add('tarot', 295, 'Lá bài hay gặp nhất', Tarot.card(Number(f.card[0])).en, `Rút được ${f.card[1]} lần.`);
    return out;
  }
  const cardEl = (c) => h('section', { class: `wr-card wr-${c.id}`, style: { '--h': c.hue } }, h('h2', {}, c.label), h('strong', { class: `wr-big${String(c.big).length > 14 ? ' long' : ''}` }, c.big), c.text && h('p', {}, c.text), c.more);

  /* Phát như story: tự chuyển, bấm phải trái để đi, giữ để dừng */
  function play(y) {
    const f = facts(y), xs = [{ id: 'start', hue: 40, label: 'My Planner', big: String(y), text: `${f.days.length} ngày đã qua, nhìn lại một chút.` }, ...cards(f), { id: 'end', hue: 300, label: 'Hết rồi', big: '✨', text: f.over ? `Cảm ơn ${y}.` : `Năm ${y} vẫn còn ${Smart.gap(today(), { y, m: 12, d: 31 })} ngày nữa.` }]; let i = 0, timer = null, left = 6000, from = 0, held = false;
    const bar = h('div', { class: 'wr-steps', 'aria-hidden': 'true' }, xs.map(() => h('i', {}, h('b')))), stage = h('div', { class: 'wr-stage', 'aria-live': 'polite' });
    const go = (n) => { i = clamp(n, 0, xs.length - 1); stage.replaceChildren(cardEl(xs[i])); [...bar.children].forEach((e, k) => { e.className = k < i ? 'done' : k === i ? 'now' : ''; }); run(6500); };
    const run = (ms) => { clearTimeout(timer); left = ms; from = Date.now(); if (i < xs.length - 1 && !held && !still()) timer = setTimeout(() => go(i + 1), ms); };
    const hold = (on) => { if (on === held) return; held = on; d.classList.toggle('held', on); if (on) { clearTimeout(timer); left -= Date.now() - from; } else run(Math.max(400, left)); };
    const d = dialog(`Năm ${y}`, bar, stage, h('footer', {}, btn('Trước', () => go(i - 1), { ico: 'left', kind: 'small' }), btn('Tiếp', () => (i === xs.length - 1 ? d.close() : go(i + 1)), { ico: 'right', kind: 'small primary' })));
    d.classList.add('wr-dialog'); d.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight') go(i + 1); if (e.key === 'ArrowLeft') go(i - 1); });
    stage.addEventListener('pointerdown', () => hold(true)); for (const k of ['pointerup', 'pointercancel', 'pointerleave']) stage.addEventListener(k, () => hold(false)); d.addEventListener('close', () => clearTimeout(timer)); go(0);
  }

  /* Ảnh dọc 1080 x 1920, vẽ bằng canvas */
  async function poster(y) {
    const f = facts(y), xs = cards(f).filter((c) => !['photo'].includes(c.id) && !(secret && c.id === 'money')).slice(0, 8), c = h('canvas', { width: 1080, height: 1920 }), g = c.getContext('2d'), css = getComputedStyle(document.body), font = (w, s, v = '--body') => `${w} ${s}px ${css.getPropertyValue(v)}`;
    await Promise.all([document.fonts.load(font(700, 60, '--display')), document.fonts.load(font(500, 30))]).catch(() => {});
    const bg = g.createLinearGradient(0, 0, 1080, 1920); bg.addColorStop(0, '#ffe3ec'); bg.addColorStop(0.45, '#fff1d6'); bg.addColorStop(1, '#dbe6ff'); g.fillStyle = bg; g.fillRect(0, 0, 1080, 1920);
    const fit = (text, x, y_, max, w, size, v) => { let s = size; do { g.font = font(w, s, v); s -= 2; } while (g.measureText(text).width > max && s > 20); let q = String(text); while (g.measureText(q).width > max && q.length > 2) q = `${q.slice(0, -2).trimEnd()}…`; g.fillText(q, x, y_); };
    const ink = '#2b2530', soft = '#655c6b'; g.fillStyle = soft; g.font = font(600, 38); g.fillText('Nhìn lại năm', 80, 150); g.fillStyle = ink; fit(String(y), 74, 330, 900, 800, 210, '--display');
    const name = peek('profile')?.name?.trim(); if (name) { g.textAlign = 'right'; g.fillStyle = soft; fit(name, 1000, 150, 420, 600, 38); g.textAlign = 'left'; }
    const gapX = 20, y0 = 400, lines = Math.ceil(xs.length / 2), tall = Math.min(440, (1400 - (lines - 1) * 20) / lines); xs.forEach((k, i) => { const last = i === xs.length - 1 && i % 2 === 0, wide = last ? 920 : 450, x = 80 + (i % 2) * (450 + gapX), yy = y0 + Math.floor(i / 2) * (tall + 20); g.fillStyle = 'rgba(255,255,255,.78)'; g.beginPath(); g.roundRect(x, yy, wide, tall, 36); g.fill(); g.fillStyle = soft; fit(k.label, x + 34, yy + 66, wide - 68, 600, 28); g.fillStyle = ink; fit(k.big, x + 34, yy + tall * 0.53, wide - 68, 700, tall > 340 ? 84 : 66, '--display'); g.fillStyle = soft; g.font = font(500, 25); const ws = (k.text || '').split(' '); let line = '', ln = 0; for (const w of [...ws, null]) { if (w === null || g.measureText(`${line} ${w}`).width > wide - 68) { if (ln < 2) g.fillText(ln === 1 && w !== null ? `${line}…` : line, x + 34, yy + tall * 0.53 + 54 + ln * 36); ln++; line = w || ''; } else line = line ? `${line} ${w}` : w; } });
    g.fillStyle = soft; g.font = font(600, 28); g.fillText('My Planner', 80, 1850);
    const blob = await new Promise((ok) => c.toBlob(ok, 'image/png')), url = URL.createObjectURL(blob), a = h('a', { class: 'btn primary', href: url, download: `nhin-lai-${y}.png` }, 'Tải ảnh');
    const d = dialog('Ảnh nhìn lại năm', h('img', { src: url, class: 'wr-poster', alt: `Tổng kết năm ${y}` }), h('p', { class: 'muted' }, secret ? 'Số tiền đang ẩn nên thẻ tiền không có trong ảnh.' : 'Ảnh có số tiền của bạn. Kiểm tra trước khi gửi cho ai.'), h('footer', {}, btn('Đóng', () => d.close()), a)); d.addEventListener('close', () => setTimeout(() => URL.revokeObjectURL(url), 4000));
  }

  PAGES.wrap = () => {
    const y = ui.y, xs = cards(facts(y));
    if (!xs.length) return h('p', { class: 'empty' }, `Năm ${y} chưa có gì để nhìn lại. Ghi nhật ký, thói quen hoặc chi tiêu, trang này sẽ tự đầy lên.`);
    return h('div', { class: 'stack' }, h('div', { class: 'row wr-tools' }, btn('Phát', () => play(y), { ico: 'play', kind: 'primary' }), btn('Tạo ảnh', () => poster(y), { ico: 'image' }), btn(secret ? 'Hiện số tiền' : 'Ẩn số tiền', () => { secret = !secret; render(); })), h('div', { class: 'wr-grid' }, xs.map(cardEl)));
  };
}
