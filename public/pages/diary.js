/* Nhật ký: mỗi ngày nhiều bài, mỗi bài có giờ, ảnh, nhãn, bình luận nối tiếp và cảm xúc thả vào bài, từng dòng hoặc từng bình luận.
   month/Y-M.days[ngày] = {todos, mood 1..5, thanks [3], notes: [bài], diary (chữ kiểu cũ), old (phần thêm của chữ kiểu cũ)}
   bài = {id, at 'YYYY-MM-DDTHH:MM', title, text, tags [], photos [], rx {post: [], 'l:<dòng>': []}, cms: [{id, at, text, rx []}]}
   Chữ ghi ở ô Diary cũ không bị sửa: nó hiện như một bài có id 'old', không có giờ. */
'use strict';
const Diary = (() => {
  /* Phổ tâm trạng 1 đến 5, mỗi nấc nửa điểm. Mỗi vùng có những từ gọi tên cảm xúc riêng; e.feels giữ các từ đã chọn, 'c:<id>' là cảm xúc bạn tự tạo (settings.moods) */
  const MOODS = [[5, '🤩', 'Tuyệt vời'], [4.5, '😄', 'Rất vui'], [4, '😊', 'Vui'], [3.5, '🙂', 'Dễ chịu'], [3, '😐', 'Bình thường'], [2.5, '😕', 'Hơi chùng'], [2, '😔', 'Buồn'], [1.5, '😣', 'Tệ'], [1, '😭', 'Rất tệ']];
  Custom.def('moods', { title: 'Chín nấc tâm trạng', area: 'Nhật ký, Review', at: ['diary'], closed: true, fixed: true, lock: MOODS.map(([v]) => String(v)), hint: 'Đổi hình và tên từng nấc, từ tuyệt vời xuống rất tệ.', cols: [['icon', 'Hình', 'icon'], ['name', 'Tên', 'text']], make: () => MOODS.map(([v, icon, name]) => ({ id: String(v), icon, name })) });
  const moods = () => MOODS.map(([v]) => mood(v));
  const mood = (v) => { const x = v && Custom.find('moods', String(v)); return x ? [v, x.icon, x.name] : undefined; };
  const FEELS = {
    5: [['🥰', 'Hạnh phúc'], ['🥳', 'Phấn khích'], ['😎', 'Tự hào'], ['🥹', 'Biết ơn'], ['💗', 'Được yêu'], ['⚡', 'Tràn năng lượng'], ['🌈', 'Nhẹ nhõm']],
    4: [['😌', 'Thư giãn'], ['☺️', 'Hài lòng'], ['🌱', 'Hy vọng'], ['🧐', 'Tò mò'], ['💪', 'Tự tin'], ['🫶', 'Ấm áp'], ['😋', 'Thoả mãn']],
    3: [['😶', 'Bình thản'], ['🤔', 'Trầm ngâm'], ['🥱', 'Mệt'], ['🫤', 'Chán'], ['🌀', 'Rối đầu'], ['☁️', 'Lửng lơ'], ['😴', 'Buồn ngủ']],
    2: [['🌧️', 'Cô đơn'], ['😟', 'Lo lắng'], ['😞', 'Hụt hẫng'], ['🥺', 'Tủi thân'], ['😖', 'Căng thẳng'], ['😒', 'Bực mình'], ['🫥', 'Trống rỗng'], ['😳', 'Xấu hổ']],
    1: [['😵‍💫', 'Kiệt sức'], ['😡', 'Tức giận'], ['💔', 'Đau lòng'], ['😱', 'Hoảng sợ'], ['😩', 'Bất lực'], ['😢', 'Muốn khóc'], ['🥀', 'Thất vọng']],
  };
  const BANDS = [[5, 'Rất vui'], [4, 'Vui'], [3, 'Bình thường'], [2, 'Buồn'], [1, 'Rất tệ']];
  /* id của từ có sẵn là chính tên gốc, vì bài cũ lưu theo tên */
  Custom.def('feels', { title: 'Từ gọi tên cảm xúc', area: 'Nhật ký, Review', at: ['diary'], keep: true, cols: [['icon', 'Hình', 'icon'], ['name', 'Tên', 'text'], ['band', 'Hiện khi đang', 'select', () => BANDS]], blank: () => ({ icon: '🙂', band: 3 }), make: () => [5, 4, 3, 2, 1].flatMap((b) => FEELS[b].map(([icon, name]) => ({ id: name, icon, name, band: b }))) });
  const band = (v) => clamp(Math.round(v), 1, 5);
  const customs = () => peek('settings')?.moods || [];
  const feelOf = (k) => { if (k.startsWith('c:')) { const c = customs().find((x) => x.id === k.slice(2)); return c && [c.face, c.name]; } const f = Custom.find('feels', k); return f ? [f.icon, f.name] : null; };
  const faceNode = (f) => (f?.[0] === '/' ? Motion.sticker(f, 'dy-sticker') : f);
  /* Mặt của một ngày: cảm xúc tự tạo đứng trước, rồi tới nấc trên phổ */
  const faceOf = (e) => { const own = (e.feels || []).find((k) => k.startsWith('c:') && feelOf(k)); return own ? faceNode(feelOf(own)[0]) : e.mood ? mood(e.mood)?.[1] : null; };
  const ASKS = {
    5: ['Khoảnh khắc nào hôm nay bạn muốn giữ mãi?', 'Ai đã góp vào niềm vui này?', 'Bạn đã làm gì để có ngày hôm nay?', 'Cơ thể bạn đang cảm thấy vui ở đâu?', 'Làm sao để mai có thêm một chút như vầy?'],
    4: ['Điều nhỏ nào làm hôm nay dễ chịu?', 'Bạn đã tử tế với ai, hay ai tử tế với bạn?', 'Có gì bạn đang mong chờ?', 'Hôm nay bạn thấy mình giỏi ở chỗ nào?'],
    3: ['Nếu hôm nay là một màu, đó là màu gì?', 'Điều gì trôi qua mà bạn suýt không để ý?', 'Bạn cần thêm điều gì: nghỉ, vui, hay người nói chuyện?', 'Có việc gì đang treo trong đầu?'],
    2: ['Chuyện gì đè nặng nhất lúc này?', 'Bạn muốn ai đó nói với mình câu gì?', 'Phần nào nằm trong tay bạn, phần nào không?', 'Lần trước buồn thế này, điều gì đã giúp?', 'Một việc nhỏ dễ chịu bạn làm được trong 10 phút?'],
    1: ['Hôm nay khó thật. Kể ra cho nhẹ, không cần gọn gàng.', 'Lúc này bạn cần gì nhất: ngủ, ăn, khóc hay một người bên cạnh?', 'Nếu bạn thân gặp chuyện này, bạn sẽ nói gì với họ?', 'Điều gì vẫn còn đứng vững trong đời bạn?', 'Ai là người bạn gọi được ngay bây giờ?'],
  };
  const TAGS = ['Hằng ngày', 'Riêng tư', 'Niềm vui nho nhỏ', 'Gia đình', 'Bạn bè', 'Công việc', 'Học tập', 'Sức khoẻ', 'Đi chơi', 'Suy nghĩ'];
  const REACT = ['❤️', '😂', '🥹', '😮', '😢', '😤', '🔥', '👏', '💪', '🙏', '✨', '💯'];
  const ASK = ['Điều gì hôm nay khiến bạn mỉm cười?', 'Hôm nay bạn học được gì về bản thân?', 'Ai làm ngày của bạn tốt hơn? Vì sao?', 'Có điều gì bạn muốn nói mà chưa nói?', 'Nếu được làm lại hôm nay, bạn đổi điều gì?', 'Việc nào hôm nay bạn thấy tự hào?', 'Điều gì đang làm bạn lo? Phần nào nằm trong tay bạn?', 'Tả lại một khoảnh khắc hôm nay bằng năm giác quan.', 'Bạn đã tử tế với mình thế nào hôm nay?', 'Điều gì lấy đi nhiều năng lượng nhất?', 'Viết vài dòng cho bạn của một năm sau.', 'Một điều nhỏ bạn muốn làm khác vào ngày mai?', 'Bài hát nào hợp với hôm nay?', 'Bạn đang mong chờ điều gì?', 'Có thói quen nào bạn muốn buông không?', 'Lần gần nhất bạn thấy bình yên là khi nào?', 'Hôm nay bạn nợ ai một lời cảm ơn?', 'Điều gì khó mà bạn vẫn làm được?', 'Bạn ước ai đó hiểu điều gì về mình?', 'Bạn đang trì hoãn chuyện gì? Bước nhỏ nhất là gì?', 'Hôm nay cơ thể bạn cảm thấy thế nào?'];
  const has = (s) => !!s && s.trim() !== '';
  const keyOf = (y, m) => `month/${y}-${m}`;
  const entry = (y, m, d) => peek(keyOf(y, m))?.days?.[d] || {};
  const alive = (n) => has(n.text) || has(n.title) || n.photos?.length || n.cms?.length;
  const notesOf = (e) => [...(has(e.diary) || e.old ? [{ id: 'old', text: e.diary || '', ...e.old }] : []), ...(e.notes || [])].filter(alive).sort((a, b) => (a.at || '').localeCompare(b.at || ''));
  const written = (e) => notesOf(e).length > 0 || !!e.mood || !!e.thanks?.some(has);
  const nowAt = () => { const t = new Date(); return `${iso(t.getFullYear(), t.getMonth() + 1, t.getDate())}T${pad(t.getHours())}:${pad(t.getMinutes())}`; };

  /* Mọi thay đổi của một ngày đi qua đây; ngày trống thì gỡ khỏi dữ liệu */
  function change(y, m, d, fn) {
    const doc = get(keyOf(y, m), () => ({ days: {} })), e = ((doc.days ??= {})[d] ??= {});
    fn(e);
    if (e.notes) { e.notes = e.notes.filter((n) => alive(n) || n.id === typing); if (!e.notes.length) delete e.notes; }
    if (!e.mood) delete e.mood;
    if (!e.feels?.length) delete e.feels;
    if (!e.thanks?.some(has)) delete e.thanks;
    if (!written(e) && !e.notes && !e.todos?.length && !e.skip?.length) delete doc.days[d];
    save(keyOf(y, m));
  }
  let typing = null;
  const edit = (p, id, fn) => change(p.y, p.m, p.d, (e) => {
    if (id !== 'old') { const n = e.notes?.find((x) => x.id === id); if (n) fn(n); return; }
    const { ...n } = { text: e.diary || '', ...structuredClone(e.old || {}) }; fn(n);
    const { text, ...rest } = n; e.diary = text; if (Object.keys(rest).length) e.old = rest; else delete e.old;
  });
  const drop = (p, id) => change(p.y, p.m, p.d, (e) => { if (id === 'old') { delete e.diary; delete e.old; } else e.notes = (e.notes || []).filter((n) => n.id !== id); });

  const all = () => Object.keys(db).flatMap((k) => { const x = /^month\/(\d+)-(\d+)$/.exec(k); return x ? Object.entries(db[k]?.days || {}).flatMap(([d, e]) => notesOf(e).map((n) => ({ y: +x[1], m: +x[2], d: +d, n }))) : []; })
    .sort((a, b) => b.y - a.y || b.m - a.m || b.d - a.d || (b.n.at || '').localeCompare(a.n.at || ''));
  const shift = (y, m, d, n) => { const t = new Date(y, m - 1, d + n); return { y: t.getFullYear(), m: t.getMonth() + 1, d: t.getDate() }; };
  const dayName = (y, m, d) => (dow(y, m, d) ? `Thứ ${dow(y, m, d) + 1}` : 'Chủ nhật');
  const timeOf = (p, n) => (!n.at ? '' : n.at.slice(0, 10) === iso(p.y, p.m, p.d) ? n.at.slice(11) : `${n.at.slice(11)}, ghi ngày ${n.at.slice(8, 10)}/${n.at.slice(5, 7)}`);
  const cut = (s, n) => { const t = (s || '').trim().replace(/\s+/g, ' '); return t.length > n ? `${t.slice(0, n).trimEnd()}…` : t; };
  const titleOf = (n) => n.title?.trim() || cut((n.text || '').trim().split('\n')[0], 70) || (n.photos?.length ? 'Ảnh' : 'Bài viết');
  /* Câu hỏi đổi theo ngày, theo giờ viết và theo tâm trạng vừa chọn */
  Custom.def('tags', { title: 'Nhãn nhật ký', area: 'Nhật ký, Review', at: ['diary'], hint: 'Đổi tên nhãn chỉ áp dụng cho bài viết sau này.', make: () => [...new Set([...TAGS, ...(peek('settings')?.diaryTags || [])])].map((t) => ({ id: t, name: t })) });
  Custom.def('react', { title: 'Hình thả cảm xúc', area: 'Nhật ký, Review', at: ['diary'], cols: [['name', 'Emoji', 'text', 'Dán emoji']], make: () => REACT.map((r) => ({ id: r, name: r })) });
  Custom.def('prompts', { title: 'Câu hỏi gợi viết', area: 'Nhật ký, Review', at: ['diary'], hint: 'Mỗi ngày planner chọn một câu để bạn dễ bắt đầu.', cols: [['name', 'Câu hỏi', 'text']], make: () => ASK.map((name, i) => ({ id: `q${i}`, name })) });
  Custom.def('moodasks', { title: 'Câu hỏi theo tâm trạng', area: 'Nhật ký, Review', at: ['diary'], cols: [['name', 'Câu hỏi', 'text'], ['band', 'Hiện khi đang', 'select', () => BANDS]], blank: () => ({ band: 3 }), make: () => [5, 4, 3, 2, 1].flatMap((b) => ASKS[b].map((name, i) => ({ id: `${b}-${i}`, name, band: b }))) });
  const askOf = (p, n = 0) => { const v = entry(p.y, p.m, p.d).mood, base = Custom.list('prompts').map((x) => x.name), mix = v ? [...Custom.list('moodasks').filter((x) => x.band === band(v)).map((x) => x.name), ...base.filter((_, i) => i % 3 === n % 3)] : base, l = mix.length ? mix : base.length ? base : ['Hôm nay thế nào?']; return l[(Math.floor(Date.UTC(p.y, p.m - 1, p.d) / 864e5) * 7 + new Date().getHours() + n) % l.length]; };
  const isNow = (p) => isToday(p.y, p.m, p.d);
  function streak() {
    let c = today(), n = 0;
    if (!written(entry(c.y, c.m, c.d))) c = shift(c.y, c.m, c.d, -1);
    while (written(entry(c.y, c.m, c.d))) { n++; c = shift(c.y, c.m, c.d, -1); }
    return n;
  }

  function moodPick(y, m, d, onchange) {
    let every = false;
    const now = () => entry(y, m, d), put = (fn) => { change(y, m, d, fn); onchange?.(); };
    const big = h('span', { class: 'dy-face', 'aria-hidden': 'true' }), name = h('strong', {}), slide = h('input', { type: 'range', min: 1, max: 5, step: 0.5, 'aria-label': 'Tâm trạng, từ rất tệ tới tuyệt vời', oninput: () => { const v = Number(slide.value), was = now().mood; if (v === was) return; put((e) => { e.mood = v; }); head(); if (band(v) !== (was && band(was))) words.refresh(); if (!still()) big.animate([{ transform: 'scale(.7) rotate(-14deg)' }, { transform: 'scale(1.18) rotate(6deg)' }, { transform: 'none' }], { duration: 380, easing: 'ease-out' }); } });
    const head = () => { const e = now(), k = mood(e.mood); big.replaceChildren(faceOf(e) || '🫥'); name.textContent = k ? k[2] : 'Hôm nay thấy sao?'; slide.value = e.mood || 3; slide.setAttribute('aria-valuetext', k ? k[2] : 'chưa chọn'); el.classList.toggle('blank', !k); clear.hidden = !k && !e.feels?.length; };
    const clear = iconBtn('close', 'Bỏ chọn tâm trạng', () => { put((e) => { delete e.mood; delete e.feels; }); head(); words.refresh(); });
    slide.addEventListener('click', () => { if (!now().mood) { put((e) => { e.mood = Number(slide.value); }); head(); words.refresh(); } });
    const chip = ([f, n], key, v) => h('button', { type: 'button', class: 'dy-feel', 'aria-pressed': String(!!now().feels?.includes(key)), onclick: (ev) => { const add = !now().feels?.includes(key); if (add && f[0] !== '/') burst(ev.currentTarget, f); put((e) => { e.feels = add ? [...(e.feels || []), key] : e.feels.filter((x) => x !== key); if (!e.feels.length) delete e.feels; if (add && !e.mood) e.mood = v; }); head(); words.refresh(); } }, h('i', {}, faceNode(f)), n);
    const words = live(() => { const e = now(), b = e.mood ? band(e.mood) : 0, show = every ? [5, 4, 3, 2, 1] : b ? [b] : [], extra = (e.feels || []).filter((k) => !k.startsWith('c:') && !Custom.list('feels').some((x) => x.id === k && show.includes(x.band)));
      return [show.flatMap((v) => Custom.list('feels').filter((x) => x.band === v).map((x) => chip([x.icon, x.name], x.id, v))), extra.map((k) => feelOf(k) && chip(feelOf(k), k, 3)), customs().map((c) => chip([c.face, c.name], `c:${c.id}`, c.v)),
        h('button', { type: 'button', class: 'dy-feel more', onclick: () => { every = !every; words.refresh(); } }, every ? 'Thu gọn' : b ? 'Cảm xúc khác' : 'Chọn từ cảm xúc'), h('button', { type: 'button', class: 'dy-feel more', onclick: () => ownMood(() => { words.refresh(); head(); }) }, '+ Tự tạo'), h('button', { type: 'button', class: 'dy-feel more', onclick: () => Custom.edit('feels') }, 'Sửa danh sách')]; }, 'dy-feels');
    const el = h('div', { class: 'dy-moodbox' }, h('div', { class: 'dy-spec' }, big, h('div', {}, h('div', { class: 'dy-specname' }, name, clear), slide, h('div', { class: 'dy-ends', 'aria-hidden': 'true' }, h('span', {}, 'Rất tệ'), h('span', {}, 'Tuyệt vời')))), words);
    head();
    return el;
  }
  /* Cảm xúc tự tạo: tên, emoji hoặc sticker, chỗ đứng trên phổ */
  function ownMood(done, c = null) {
    const x = { name: '', face: '🫠', v: 3, ...c }, name = h('input', { type: 'text', value: x.name, maxlength: 20, placeholder: 'Ví dụ: Lười chảy nước', autocomplete: 'off' });
    const emoji = h('input', { type: 'text', value: x.face[0] === '/' ? '' : x.face, maxlength: 8, placeholder: 'Dán emoji', autocomplete: 'off', oninput: () => { const v = emoji.value.trim(); if (v) { x.face = v; pics.refresh(); } } }), v = h('input', { type: 'range', min: 1, max: 5, step: 0.5, value: x.v, oninput: () => { x.v = Number(v.value); at.textContent = mood(x.v)[2]; } }), at = h('small', { class: 'muted' }, mood(x.v)[2]);
    const file = h('input', { type: 'file', accept: 'image/*', hidden: true, onchange: async () => { const u = await uploadImage(file.files[0], 256); file.value = ''; if (u) { const s = get('settings'); s.stickers = [u, ...(s.stickers || []).filter((k) => k !== u)].slice(0, 40); save('settings'); x.face = u; pics.refresh(); } } });
    const pics = live(() => [h('span', { class: 'dy-face' }, faceNode(x.face)), h('div', { class: 'dy-stickers' }, ['🫠', '🤡', '🐸', '🧸', '🦋', '🔋', '🪫', '🌻', '🍵', '🎧', '🫧', '🐢'].map((f) => h('button', { type: 'button', 'aria-label': `Chọn ${f}`, onclick: () => { x.face = f; emoji.value = f; pics.refresh(); } }, f)), (peek('settings')?.stickers || []).map((u) => h('button', { type: 'button', 'aria-label': 'Chọn sticker này', onclick: () => { x.face = u; pics.refresh(); } }, Motion.sticker(u, 'dy-sticker'))), h('button', { type: 'button', 'aria-label': 'Tải sticker lên', onclick: () => file.click() }, icon('image')))], 'dy-own');
    const d = dialog(c ? 'Sửa cảm xúc' : 'Cảm xúc của riêng bạn', h('label', { class: 'm-field' }, h('span', {}, 'Tên cảm xúc'), name), pics, h('label', { class: 'm-field' }, h('span', {}, 'Emoji khác'), emoji), h('label', { class: 'm-field' }, h('span', {}, 'Gần với mức nào'), v, at), file,
      !c && customs().length ? h('div', { class: 'm-cats' }, customs().map((k) => h('button', { type: 'button', class: 'm-cat', onclick: () => { d.close(); ownMood(done, k); } }, h('i', {}, faceNode(k.face)), `Sửa ${k.name}`))) : null,
      h('footer', {}, c && btn('Xoá', () => { d.close(); removeWithUndo('settings', () => { const s = get('settings'); s.moods = customs().filter((k) => k.id !== c.id); }, `Đã xoá cảm xúc ${c.name}`); }, { kind: 'm-del' }), btn('Huỷ', () => d.close()), btn('Lưu', () => { const n = name.value.trim(); if (!n) { toast('Đặt tên cho cảm xúc này nhé.'); name.focus(); return; } const s = get('settings'), next = { id: c?.id || uid(), name: n, face: x.face, v: x.v }; s.moods = c ? customs().map((k) => (k.id === c.id ? next : k)) : [...customs(), next]; save('settings'); d.close(); done(); }, { kind: 'primary' })));
    name.focus();
  }

  /* ---------- Thả cảm xúc ---------- */
  function pickReact(at, mine, toggle) {
    document.querySelector('.dy-pop')?.remove();
    const pop = h('div', { class: 'dy-pop', popover: 'auto', role: 'group', 'aria-label': 'Thả cảm xúc' }, [...new Set([...Custom.list('react').map((x) => x.name), ...mine])].filter(Boolean).map((r) => h('button', { type: 'button', 'aria-pressed': String(mine.includes(r)), 'aria-label': `Thả ${r}`, onclick: () => { pop.hidePopover(); if (!mine.includes(r)) burst(at, r); toggle(r); } }, r)));
    pop.addEventListener('toggle', (e) => { if (e.newState === 'closed') pop.remove(); });
    (at.closest('dialog') || document.body).append(pop); pop.showPopover();
    const a = at.getBoundingClientRect(), b = pop.getBoundingClientRect();
    pop.style.left = `${clamp(a.left + a.width / 2 - b.width / 2, 8, innerWidth - b.width - 8)}px`; pop.style.top = `${a.top - b.height - 6 > 8 ? a.top - b.height - 6 : a.bottom + 6}px`;
    pop.querySelector('button').focus({ preventScroll: true });
  }
  const chips = (mine, toggle) => (mine.length ? h('span', { class: 'dy-chips' }, mine.map((r) => h('button', { type: 'button', 'aria-label': `Bỏ ${r}`, onclick: () => toggle(r) }, r))) : null);
  const smile = (what, mine, toggle, label) => h('button', { type: 'button', class: `dy-smile${label ? ' wide' : ''}`, 'aria-label': `${label ? `${label}: thả` : 'Thả'} cảm xúc cho ${what}`, onclick: (e) => pickReact(e.currentTarget, mine, toggle) }, h('i', { 'aria-hidden': 'true' }, '☺'), label);
  const flip = (list, r) => (list.includes(r) ? list.filter((x) => x !== r) : [...list, r]);
  const lineKey = (s) => `l:${s.trim().slice(0, 160)}`;
  /* Sửa bài: dòng đổi chữ mà vẫn ở chỗ cũ thì giữ cảm xúc đã thả */
  function keepLines(n, before) {
    if (!n.rx) return;
    const was = before.split('\n'), now = (n.text || '').split('\n'), keys = new Set(now.map(lineKey));
    was.forEach((s, i) => { const k = lineKey(s); if (!n.rx[k] || keys.has(k)) return; const to = was.length === now.length && has(now[i]) ? lineKey(now[i]) : null; if (to && !n.rx[to]) n.rx[to] = n.rx[k]; delete n.rx[k]; });
  }

  const avatar = () => { const s = peek('settings') || {}, name = peek('profile')?.name?.trim(); return h('span', { class: 'dy-ava', 'aria-hidden': 'true' }, s.avatar ? h('img', { src: s.avatar, alt: '' }) : name ? name.split(/\s+/).at(-1)[0].toUpperCase() : icon('edit')); };
  async function addPhotos(files) { const out = []; for (const f of files) { const u = await uploadImage(f, 2560); if (u) out.push(u); } return out; }
  const fileInput = (run) => { const f = h('input', { type: 'file', accept: 'image/*', multiple: true, hidden: true, onchange: async () => { const fs = [...f.files]; f.value = ''; run(await addPhotos(fs)); } }); return f; };
  const tagPick = (now, toggle) => { const el = live(() => { const mine = now(), list = [...new Set([...Custom.list('tags').map((x) => x.name).filter(Boolean), ...mine])];
    return [list.map((t) => h('button', { type: 'button', class: 'm-cat', 'aria-pressed': String(mine.includes(t)), onclick: () => { toggle(t); el.refresh(); } }, t)),
      h('input', { type: 'text', class: 'dy-newtag', placeholder: '+ nhãn mới', 'aria-label': 'Thêm nhãn mới', maxlength: 24, onkeydown: (ev) => { if (ev.key !== 'Enter' || ev.isComposing) return; ev.preventDefault(); ev.stopPropagation(); const t = ev.target.value.trim(); if (!t) return; const xs = structuredClone(Custom.all('tags')), was = xs.find((x) => x.name === t); if (was) delete was.hide; else xs.push({ id: uid(), name: t }); Custom.write('tags', xs); if (!now().includes(t)) toggle(t); el.refresh(); el.querySelector('input').focus(); } }), h('button', { type: 'button', class: 'm-cat', onclick: () => Custom.edit('tags', () => el.refresh()) }, 'Sửa nhãn')]; }, 'm-cats'); return el; };

  /* ---------- Ô viết: lưu ngay từ chữ đầu tiên, giờ là lúc bắt đầu gõ ----------
     small: bản gọn trong ô lịch tháng, Enter là đăng */
  function composer(p, onpost, { small = false, rows = 2 } = {}) {
    typing = null;
    let id = null, asked = 0, showTags = false;
    const cur = () => entry(p.y, p.m, p.d).notes?.find((n) => n.id === id);
    const need = () => { if (cur()) return; id = typing = uid(); change(p.y, p.m, p.d, (e) => { (e.notes ??= []).push({ id, at: nowAt(), text: '' }); }); };
    const set = (fn) => { need(); edit(p, id, fn); };
    const post = () => { const n = cur(); typing = null; if (!n || !alive(n)) { if (n) drop(p, id); id = null; if (!small) text.focus(); return; } id = null; change(p.y, p.m, p.d, () => {}); onpost(n.id); };
    const text = autoText('', (v) => { if (!has(v) && !cur()) return; set((n) => { n.text = v; }); if (!small) extra.refresh(); }, { label: `Viết nhật ký ngày ${p.d}/${p.m}`, placeholder: small ? 'Diary...' : isNow(p) ? askOf(p) : `Viết cho ngày ${p.d}/${p.m}`, class: small ? 'auto month-diary' : 'auto dy-text', rows: small ? 1 : rows,
      onkeydown: (e) => { if (e.key !== 'Enter' || e.isComposing || e.keyCode === 229) return; if (small ? !e.shiftKey : e.ctrlKey || e.metaKey) { e.preventDefault(); post(); } } });
    if (small) { text.addEventListener('blur', () => { if (cur()) post(); }); text.enterKeyHint = 'done'; return text; }
    const file = fileInput((us) => { if (us.length) { set((n) => { n.photos = [...new Set([...(n.photos || []), ...us])]; }); extra.refresh(); } });
    const extra = live(() => { const n = cur() || {}; return [n.photos?.length ? h('div', { class: 'dy-photos' }, n.photos.map((u) => h('button', { type: 'button', class: 'dy-thumb', 'aria-label': 'Bỏ ảnh này', onclick: () => { set((x) => { x.photos = x.photos.filter((v) => v !== u); }); extra.refresh(); } }, h('img', { src: u, alt: '' }), icon('close')))) : null,
      showTags ? tagPick(() => cur()?.tags || [], (t) => set((x) => { x.tags = flip(x.tags || [], t); })) : null,
      h('div', { class: 'dy-tools' }, btn('Ảnh', () => file.click(), { ico: 'image', kind: 'small' }), btn('Nhãn', () => { showTags = !showTags; extra.refresh(); }, { kind: 'small' }), btn('Gợi ý', () => { const q = askOf(p, asked++); set((x) => { x.text = has(x.text) ? `${x.text.trimEnd()}\n\n${q}\n` : `${q}\n`; }); text.value = cur().text; grow(text); text.focus(); }, { ico: 'edit', kind: 'small' }), cur()?.at ? h('span', { class: 'muted' }, `${cur().at.slice(11)}, đã lưu`) : null, btn('Đăng', post, { kind: 'primary' }))]; }, 'dy-extra');
    return h('div', { class: 'dy-compose' }, avatar(), h('div', {}, text, extra, file));
  }

  function photoView(u, p, id, refresh) { const d = dialog('Ảnh', h('img', { src: u, alt: '', class: 'dy-big' }), h('footer', {}, btn('Bỏ ảnh', () => { d.close(); removeWithUndo(keyOf(p.y, p.m), () => edit(p, id, (n) => { n.photos = n.photos.filter((x) => x !== u); }), 'Đã bỏ ảnh'); }, { kind: 'm-del' }), btn('Chỉnh khung', () => { d.close(); frameDialog(p, id, u); }), btn('Dùng làm ảnh bìa', () => { get('settings').diaryCover = u; save('settings'); d.close(); render(); }), btn('Đóng', () => d.close()))); d.classList.add('t-dialog'); }

  /* ---------- Khung ảnh của bài: n.pic = {w: bề rộng %, r: tỉ lệ ngang/dọc của mỗi ô}. Không có thì để tự động ---------- */
  const picOf = (p, id) => notesOf(entry(p.y, p.m, p.d)).find((x) => x.id === id)?.pic || {};
  const setPic = (p, id, v) => edit(p, id, (x) => { const n = { ...x.pic, ...v }; if (!n.w || n.w > 99) delete n.w; if (!n.r) delete n.r; if (n.w || n.r) x.pic = n; else delete x.pic; });
  const tileOf = (id) => { const b = document.querySelector(`[data-post="${id}"] .dy-pic:last-child button:last-child`); return b?.clientHeight ? b.clientWidth / b.clientHeight : 4 / 3; };
  function frameDialog(p, id, u) {
    const first = tileOf(id), NAMES = [[0, 'Tự động'], [1, 'Vuông'], [4 / 3, 'Ngang 4:3'], [16 / 9, 'Rộng 16:9'], [3 / 4, 'Dọc 3:4'], [9 / 16, 'Dọc 9:16']], near = (a, b) => Math.abs(a - b) < 0.02, before = structuredClone(picOf(p, id));
    const view = live(() => { const v = picOf(p, id); return h('div', { class: 'dy-frame', style: { width: `${v.w || 100}%`, aspectRatio: String(v.r || first) } }, Fit.cover(u)); }, 'dy-framebox');
    const shape = live(() => { const r = picOf(p, id).r || 0, own = r && !NAMES.some(([v]) => near(v, r)); return h('div', { class: 'pick wrap', role: 'group', 'aria-label': 'Khổ ảnh' }, [...NAMES, ...(own ? [[r, 'Tự kéo']] : [])].map(([v, l]) => h('button', { type: 'button', 'aria-pressed': String(near(v, r)), onclick: () => { setPic(p, id, { r: v }); shape.refresh(); view.refresh(); } }, l))); });
    const wide = h('input', { type: 'range', min: 25, max: 100, step: 5, value: picOf(p, id).w || 100, oninput: () => { setPic(p, id, { w: Number(wide.value) }); view.refresh(); } });
    const d = dialog('Khung ảnh', view, h('div', { class: 'm-field' }, h('span', {}, 'Khổ ảnh'), shape), h('label', { class: 'm-field' }, h('span', {}, 'Bề rộng'), wide), h('p', { class: 'muted' }, 'Áp dụng cho mọi ảnh trong bài. Ngoài bài, kéo góc dưới bên phải của ảnh cũng đổi được cỡ.'),
      h('div', { class: 'row' }, btn('Chọn phần ảnh hiện ra', () => { if (!picOf(p, id).r) setPic(p, id, { r: Math.round(first * 1000) / 1000 }); d.close(); Fit.edit(u, picOf(p, id).r, { zoom: true }); }, { ico: 'image', kind: 'small' })),
      h('footer', {}, btn('Huỷ', () => { edit(p, id, (x) => { if (Object.keys(before).length) x.pic = before; else delete x.pic; }); d.close(); }), btn('Xong', () => d.close(), { kind: 'primary' })));
    d.addEventListener('close', render, { once: true });
  }
  /* Kéo một tay cầm: move(dx, dy) khi đang kéo, end() khi thả, tap() khi chỉ bấm, key(dx, dy) cho phím mũi tên */
  function dragger(cls, label, { start, move, end, tap }) {
    let at = null, moved = false;
    const el = h('button', { type: 'button', class: cls, 'aria-label': label, title: label,
      onpointerdown: (e) => { if (e.button) return; at = [e.clientX, e.clientY]; moved = false; el.setPointerCapture(e.pointerId); start(); },
      onpointermove: (e) => { if (!at) return; const dx = e.clientX - at[0], dy = e.clientY - at[1]; if (!moved && Math.hypot(dx, dy) < 4) return; moved = true; move(dx, dy); },
      onpointerup: () => { if (at && moved) end(); at = null; }, onpointercancel: () => { if (at && moved) end(); at = null; },
      onclick: () => { if (moved) { moved = false; return; } tap(); },
      onkeydown: (e) => { const k = { ArrowLeft: [-24, 0], ArrowRight: [24, 0], ArrowUp: [0, -24], ArrowDown: [0, 24] }[e.key]; if (!k) return; e.preventDefault(); start(); move(...k); end(); } });
    return el;
  }
  function gallery(p, id, n, brief, redo) {
    const pic = brief ? {} : n.pic || {}, count = n.photos.length;
    const box = h('div', { class: `dy-pics n${Math.min(count, 4)}${pic.r ? ' sized' : ''}`, style: pic.r ? { '--ar': pic.r } : {} }, n.photos.map((u, i) => h('span', { class: 'dy-pic' }, iconBtn('trash', 'Xoá ảnh này', () => removeWithUndo(keyOf(p.y, p.m), () => edit(p, id, (x) => { x.photos = x.photos.filter((v) => v !== u); }), 'Đã xoá ảnh')), h('button', { type: 'button', 'aria-label': `Xem ảnh ${i + 1}`, onclick: (e) => { const im = e.currentTarget.firstChild; morph(im, () => photoView(u, p, id), () => document.querySelector('dialog .dy-big')); } }, pic.r ? Fit.cover(u) : h('img', { src: u, alt: '', loading: 'lazy' })))));
    if (brief) return box;
    const wrap = h('div', { class: 'dy-picbox', style: { width: pic.w ? `${pic.w}%` : '' } }, box);
    let W, H, full, tw, th, rows, next;
    wrap.append(dragger('dy-size', 'Kéo để đổi cỡ ảnh, bấm để chọn khổ', {
      start: () => { const t = box.querySelector('.dy-pic:last-child').getBoundingClientRect(); W = wrap.offsetWidth; full = wrap.parentElement.clientWidth - parseFloat(getComputedStyle(wrap.parentElement).paddingLeft) * 2; tw = t.width; th = t.height; rows = Math.ceil(count / 2); next = null; },
      move: (dx, dy) => { const w = clamp((W + dx) / full * 100, 25, 100), r = clamp(tw * (w * full / 100 / W) / Math.max(40, th + dy / rows), 0.4, 5); next = { w: Math.round(w), r: Math.round(r * 1000) / 1000 }; wrap.style.width = `${next.w}%`; box.classList.add('sized'); box.style.setProperty('--ar', next.r); },
      end: () => { if (next) { setPic(p, id, next); redo(); document.querySelector(`[data-post="${id}"] .dy-size`)?.focus({ preventScroll: true }); } },
      tap: () => frameDialog(p, id, n.photos[0]) }));
    return wrap;
  }

  function editPost(p, id) {
    const n = notesOf(entry(p.y, p.m, p.d)).find((x) => x.id === id), before = n.text || '';
    const title = h('input', { type: 'text', value: n.title || '', placeholder: 'Không bắt buộc', oninput: () => edit(p, id, (x) => { if (has(title.value)) x.title = title.value; else delete x.title; }) });
    const body = autoText(n.text, (v) => edit(p, id, (x) => { x.text = v; }), { label: 'Nội dung', class: 'auto dy-text dy-edit', rows: 6 });
    const file = fileInput((us) => { edit(p, id, (x) => { x.photos = [...new Set([...(x.photos || []), ...us])]; }); pics.refresh(); });
    const pics = live(() => h('span', { class: 'muted' }, `${(notesOf(entry(p.y, p.m, p.d)).find((x) => x.id === id)?.photos || []).length} ảnh`), 'dy-count');
    const day = h('input', { type: 'date', value: iso(p.y, p.m, p.d) }), time = h('input', { type: 'time', value: n.at?.slice(11) || '' });
    const field = (l, el) => h('label', { class: 'm-field' }, h('span', {}, l), el);
    const d = dialog('Sửa bài', field('Tiêu đề', title), body, tagPick(() => notesOf(entry(p.y, p.m, p.d)).find((x) => x.id === id)?.tags || [], (t) => edit(p, id, (x) => { x.tags = flip(x.tags || [], t); if (!x.tags.length) delete x.tags; })),
      h('div', { class: 'row' }, btn('Thêm ảnh', () => file.click(), { ico: 'image', kind: 'small' }), pics, file), h('div', { class: 'm-two' }, field('Của ngày', day), field('Giờ', time)), h('footer', {}, btn('Xoá bài', () => { gone = true; d.close(); removeWithUndo(keyOf(p.y, p.m), () => drop(p, id), 'Đã xoá bài'); }, { ico: 'trash', kind: 'm-del' }), btn('Xong', () => d.close(), { kind: 'primary' })));
    let gone = false;
    d.addEventListener('close', () => {
      if (gone) return;
      edit(p, id, (x) => { keepLines(x, before); if (time.value && time.value !== x.at?.slice(11)) x.at = `${x.at?.slice(0, 10) || iso(p.y, p.m, p.d)}T${time.value}`; });
      const [yy, mm, dd] = day.value.split('-').map(Number), cur = notesOf(entry(p.y, p.m, p.d)).find((x) => x.id === id);
      if (dd && cur && day.value !== iso(p.y, p.m, p.d)) { const move = structuredClone(cur); if (id === 'old') move.id = uid(); if (move.at) move.at = `${day.value}T${move.at.slice(11)}`; drop(p, id); change(yy, mm, dd, (e) => { (e.notes ??= []).push(move); }); toast(`Đã chuyển bài sang ngày ${dd}/${mm}.`); }
      render();
    }, { once: true });
    d.classList.add('d-dialog'); growAll(d); body.focus();
  }

  /* ---------- Một bài ---------- */
  function postCard(p, id, { changed = () => {}, brief = false } = {}) {
    let openAll = false;
    const el = live(() => {
      const n = notesOf(entry(p.y, p.m, p.d)).find((x) => x.id === id);
      if (!n) return null;
      const rx = (k) => n.rx?.[k] || [], react = (k) => (r) => { edit(p, id, (x) => { const v = flip(x.rx?.[k] || [], r); (x.rx ??= {})[k] = v; if (!v.length) delete x.rx[k]; if (!Object.keys(x.rx).length) delete x.rx; }); el.refresh(); };
      const lines = (n.text || '').trim().split('\n'), long = !openAll && (brief ? lines.length > 5 || n.text?.length > 500 : lines.length > 30), shown = long ? lines.slice(0, brief ? 5 : 25) : lines;
      const cms = n.cms || [], cmSet = (cid, fn) => { edit(p, id, (x) => { fn(x.cms.find((c) => c.id === cid)); }); el.refresh(); };
      const reply = h('input', { type: 'text', class: 'dy-reply', placeholder: 'Bình luận cho chính mình…', 'aria-label': 'Bình luận', autocomplete: 'off', enterkeyhint: 'send', value: drafts[id] || '', oninput: () => { drafts[id] = reply.value; } });
      return [
        h('header', {}, avatar(), h('div', {}, h('b', {}, n.title?.trim() || peek('profile')?.name || 'Mình'), h('small', { class: 'muted' }, h('time', { class: 'num' }, timeOf(p, n) || 'Ghi từ trước'), n.tags?.map((t) => h('span', { class: 'dy-tag' }, t)))),
          h('span', { class: 'dy-acts' }, iconBtn('edit', 'Sửa bài', () => editPost(p, id)), iconBtn('trash', 'Xoá bài', () => removeWithUndo(keyOf(p.y, p.m), () => drop(p, id), 'Đã xoá bài')))),
        has(n.text) ? h('div', { class: 'dy-body' }, shown.map((s) => { if (!has(s)) return h('div', { class: 'dy-gap' }); const k = lineKey(s), t = react(k); return h('div', { class: 'dy-line', ondblclick: (e) => { getSelection().removeAllRanges(); burst(e.currentTarget, '❤️'); t('❤️'); } }, h('span', {}, s), chips(rx(k), t), smile(`dòng: ${cut(s, 40)}`, rx(k), t)); }), long ? btn('Xem thêm', () => { openAll = true; el.refresh(); }, { kind: 'small' }) : null) : null,
        n.photos?.length ? gallery(p, id, n, brief, () => el.refresh()) : null,
        h('div', { class: 'dy-foot' }, smile('bài này', rx('post'), react('post'), 'React'), chips(rx('post'), react('post')), h('button', { type: 'button', class: 'dy-cbtn', onclick: () => reply.focus() }, cms.length ? `${cms.length} bình luận` : 'Bình luận')),
        cms.length ? h('ul', { class: 'dy-cms' }, cms.map((c) => { const t = (r) => cmSet(c.id, (x) => { x.rx = flip(x.rx || [], r); if (!x.rx.length) delete x.rx; });
          return h('li', {}, avatar(), h('div', {}, h('div', { class: 'dy-bub', ondblclick: (e) => { getSelection().removeAllRanges(); burst(e.currentTarget, '❤️'); t('❤️'); } }, c.text), h('small', { class: 'muted' }, h('time', { class: 'num' }, timeOf(p, c)), smile('bình luận', c.rx || [], t), chips(c.rx || [], t),
            h('button', { type: 'button', onclick: () => { const f = autoText(c.text, () => {}, { label: 'Sửa bình luận', rows: 2 }), dl = dialog('Sửa bình luận', f, h('footer', {}, btn('Xoá', () => { dl.close(); removeWithUndo(keyOf(p.y, p.m), () => edit(p, id, (x) => { x.cms = x.cms.filter((z) => z.id !== c.id); if (!x.cms.length) delete x.cms; }), 'Đã xoá bình luận'); }, { kind: 'm-del' }), btn('Huỷ', () => dl.close()), btn('Lưu', () => { if (has(f.value)) cmSet(c.id, (x) => { x.text = f.value.trim(); }); dl.close(); }, { kind: 'primary' }))); growAll(dl); f.focus(); } }, 'Sửa')))); })) : null,
        h('form', { class: 'dy-replyrow', onsubmit: (e) => { e.preventDefault(); const v = reply.value.trim(); if (!v) return; delete drafts[id]; edit(p, id, (x) => { (x.cms ??= []).push({ id: uid(), at: nowAt(), text: v }); }); el.refresh(); changed(); el.querySelector('.dy-reply').focus(); } }, avatar(), reply, h('button', { type: 'submit', class: 'btn small' }, 'Gửi'))];
    }, 'card dy-post');
    el.dataset.post = id;
    return el;
  }
  const drafts = {};

  function facts({ y, m, d }) {
    const out = [], e = entry(y, m, d), todos = Todos.of(y, m, d).filter((t) => has(t.text)), done = todos.filter((t) => t.done), hb = peek(`habit/${y}`), ticks = (hb?.habits || []).filter((x) => hb.log?.[x.id]?.[`${m}-${d}`]), mins = studyMin(y, m, d);
    const spent = sum(Money.outs(y, m).filter((t) => t.d === d).map((t) => t.amt)), event = peek(`overview/${y}`)?.[`${m}-${d}`], card = TarotPage.drawnOn(y, m, d);
    if (has(event)) out.push(['📌', event, 'overview']);
    if (todos.length) out.push(['✅', `Xong ${done.length}/${todos.length} việc`, 'month']);
    if (ticks.length) out.push(['🌱', ticks.map((x) => x.name).join(', '), 'habit']);
    if (mins) out.push(['📚', `Học ${hours(mins)}`, 'study']);
    if (spent) out.push(['💸', `Chi ${money(spent)}`, 'expense']);
    if (card) out.push(['🔮', Tarot.card(card.card).en, 'tarot']);
    return out.length ? h('ul', { class: 'dy-facts' }, out.map(([i, t, sec]) => h('li', {}, h('a', { href: `#/${sec}`, onclick: () => { ui.y = y; ui.m = m; saveUi(); } }, h('i', {}, i), t)))) : null;
  }

  /* ---------- Trang ---------- */
  let sel = null, view = 'feed', query = '', tag = '';
  const choose = (p) => { sel = p; view = 'feed'; if (p && (p.y !== ui.y || p.m !== ui.m)) { ui.y = p.y; ui.m = p.m; saveUi(); } render(); };
  const postEl = (id) => document.querySelector(`[data-post="${id}"]`);
  const showPost = (p, id, from) => morph(from, () => { choose({ y: p.y, m: p.m, d: p.d }); postEl(id)?.scrollIntoView({ block: 'center' }); }, () => postEl(id));
  /* Bài vừa đăng hiện ra */
  const born = (id) => { render(); const el = postEl(id); if (el && !still()) el.animate([{ opacity: 0, transform: 'translateY(-26px) scale(.94)' }, { opacity: 1, transform: 'none' }], { duration: 480, easing: 'cubic-bezier(.3, 1.4, .5, 1)' }); };

  function cover() {
    const u = peek('settings')?.diaryCover, f = h('input', { type: 'file', accept: 'image/*', hidden: true, onchange: async () => { const v = await uploadImage(f.files[0], SHARP); if (v) { get('settings').diaryCover = v; save('settings'); render(); } } });
    const r = peek('settings')?.diaryCoverR; let high, now;
    const box = h('div', { class: `dy-cover${u ? '' : ' plain'}${r ? ' sized' : ''}`, style: r ? { '--ar': r } : {} }, u ? Fit.cover(u) : SECTION_ART.diary.map((n, i) => art(n, '', `left:${4 + i * 17}%;top:${i % 2 ? 38 : -8}%;width:${i % 2 ? 90 : 120}px;rotate:${i % 2 ? 12 : -10}deg`)),
      h('span', { class: 'row' }, btn(u ? 'Đổi ảnh bìa' : 'Thêm ảnh bìa', () => f.click(), { ico: 'image', kind: 'small' }), u && btn('Chỉnh khung', () => { const b = document.querySelector('.dy-cover'); Fit.edit(u, b.clientWidth / b.clientHeight, { zoom: true }); }, { kind: 'small' }), u && btn('Bỏ', () => { delete get('settings').diaryCover; save('settings'); render(); }, { kind: 'small' })), f);
    // Kéo mép dưới để đổi chiều cao, lưu theo tỉ lệ để máy nào cũng cân
    box.append(dragger('dy-coversize', 'Kéo lên xuống để đổi chiều cao ảnh bìa, bấm để về cỡ gốc', {
      start: () => { high = box.offsetHeight; now = null; },
      move: (dx, dy) => { now = clamp(high + dy, 90, innerHeight * 0.75); box.classList.add('sized'); box.style.setProperty('--ar', box.offsetWidth / now); },
      end: () => { if (now) { get('settings').diaryCoverR = Math.round(box.offsetWidth / now * 1000) / 1000; save('settings'); } },
      tap: () => { if (peek('settings')?.diaryCoverR) { const old = peek('settings').diaryCoverR; delete get('settings').diaryCoverR; save('settings'); render(); toast('Ảnh bìa về cỡ gốc.', { label: 'Hoàn tác', run: () => { get('settings').diaryCoverR = old; save('settings'); render(); } }); } } }));
    return box;
  }
  function miniCal(p) {
    const { y, m } = ui;
    return [h('div', { class: 'dy-cal' }, [1, 2, 3, 4, 5, 6, 0].map((w) => h('div', { class: 'month-dow', 'aria-hidden': 'true' }, DOW[w])), Array.from({ length: (dow(y, m, 1) + 6) % 7 }, () => h('div')),
      Array.from({ length: daysIn(y, m) }, (_, i) => { const d = i + 1, e = entry(y, m, d), k = notesOf(e).length; return h('button', { type: 'button', class: `dy-day${e.mood ? ` m${band(e.mood)}` : k ? ' has' : ''}${isToday(y, m, d) ? ' today' : ''}`, 'aria-pressed': String(sel?.d === d), 'aria-label': `${d}/${m}${e.mood ? `, ${mood(e.mood)[2]}` : ''}${k ? `, ${k} bài` : ''}`, onclick: () => choose(sel?.d === d ? null : { y, m, d }) }, e.mood ? h('i', {}, faceOf(e)) : null, h('span', { class: 'num' }, d)); }))];
  }
  function stats() {
    const { y, m } = ui, xs = Array.from({ length: daysIn(y, m) }, (_, i) => entry(y, m, i + 1)), ms = xs.filter((e) => e.mood), avg = ms.length ? sum(ms.map((e) => e.mood)) / ms.length : 0;
    // Nhãn đi cùng ngày vui: cần ít nhất 3 ngày có nhãn đó
    const tagsOf = (e) => [...new Set(notesOf(e).flatMap((n) => n.tags || []))], lift = [...new Set(ms.flatMap(tagsOf))].map((t) => { const w = ms.filter((e) => tagsOf(e).includes(t)); return [t, sum(w.map((e) => e.mood)) / w.length - avg, w.length]; }).filter(([, k, c]) => c >= 3 && c < ms.length && k >= 0.3).sort((a, b) => b[1] - a[1])[0];
    return [h('div', { class: 'dy-stats' }, h('div', {}, h('strong', { class: 'num' }, streak()), h('span', {}, 'ngày liên tiếp')), h('div', {}, h('strong', { class: 'num' }, sum(xs.map((e) => notesOf(e).length))), h('span', {}, `bài tháng ${m}`)), h('div', {}, h('strong', {}, ms.length ? mood(Math.round(avg * 2) / 2)[1] : '…'), h('span', {}, 'tâm trạng chung'))),
      ms.length ? h('div', { class: 'dy-bar', role: 'img', 'aria-label': moods().map(([v, , t]) => `${t} ${ms.filter((e) => e.mood === v).length} ngày`).join(', ') }, MOODS.map(([v]) => { const c = ms.filter((e) => e.mood === v).length; return c ? h('i', { class: `m${band(v)}`, style: { flexGrow: c }, 'data-tip': `${mood(v)[2]}: ${c} ngày` }, mood(v)[1]) : null; })) : null,
      lift ? h('p', {}, 'Ngày có ', h('b', {}, lift[0]), ' thường vui hơn.') : null];
  }
  function memories() {
    const t = today(), xs = [];
    for (let k = 1; k <= 10; k++) if (t.d <= daysIn(t.y - k, t.m)) xs.push([`${k} năm trước`, { y: t.y - k, m: t.m, d: t.d }]);
    const pm = t.m === 1 ? { y: t.y - 1, m: 12 } : { y: t.y, m: t.m - 1 };
    if (t.d <= daysIn(pm.y, pm.m)) xs.push(['Tháng trước', { ...pm, d: t.d }]);
    xs.push(['Tuần trước', shift(t.y, t.m, t.d, -7)]);
    const got = xs.flatMap(([l, p]) => { const n = notesOf(entry(p.y, p.m, p.d))[0]; return n ? [[l, p, n]] : []; }).slice(0, 3);
    return got.length ? h('section', { class: 'card dy-side-card' }, h('h3', {}, 'Nhìn lại'), got.map(([l, p, n]) => h('button', { type: 'button', class: 'dy-mem', onclick: (e) => showPost(p, n.id, e.currentTarget) }, n.photos?.[0] && h('img', { src: n.photos[0], alt: '' }), h('span', {}, h('small', { class: 'muted' }, l), h('b', {}, titleOf(n)))))) : null;
  }
  function feed() {
    const { y, m } = ui, t = today(), p = sel || (t.y === y && t.m === m ? t : { y, m, d: 1 }), cal = live(miniCal, 'card dy-side-card'), st = live(stats, 'card dy-side-card'), sync = () => { cal.refresh(); st.refresh(); };
    const days = (sel ? [sel.d] : Array.from({ length: daysIn(y, m) }, (_, i) => daysIn(y, m) - i)).filter((d) => notesOf(entry(y, m, d)).length);
    const thanks = [0, 1, 2].map((i) => h('label', { class: 'dy-thank' }, h('b', { 'aria-hidden': 'true' }, i + 1), h('input', { type: 'text', value: entry(p.y, p.m, p.d).thanks?.[i] || '', 'aria-label': `Điều biết ơn ${i + 1}`, placeholder: ['Một người', 'Một điều nhỏ', 'Một điều về chính mình'][i], oninput: (ev) => change(p.y, p.m, p.d, (e) => { const v = [0, 1, 2].map((k) => e.thanks?.[k] || ''); v[i] = ev.target.value; e.thanks = v; }) })));
    return h('div', { class: 'dy-layout' }, h('div', { class: 'dy-main' },
      h('section', { class: 'card dy-now' }, h('header', { class: 'dy-head' }, iconBtn('left', 'Ngày trước', () => choose(shift(p.y, p.m, p.d, -1))), h('div', {}, h('h2', {}, `${dayName(p.y, p.m, p.d)}, ${p.d} tháng ${p.m}`), h('p', { class: 'muted' }, `${isNow(p) ? 'Hôm nay, â' : 'Â'}m lịch ${(() => { const a = Almanac.lunar(p.d, p.m, p.y); return `${a.d}/${a.m}`; })()}`)), iconBtn('right', 'Ngày sau', () => choose(shift(p.y, p.m, p.d, 1)))),
        moodPick(p.y, p.m, p.d, sync), composer(p, born, { rows: 3 }), facts(p),
        h('details', { open: !!entry(p.y, p.m, p.d).thanks }, h('summary', {}, 'Ba điều biết ơn'), h('div', { class: 'dy-block' }, thanks))),
      sel ? h('div', { class: 'm-head' }, h('p', { class: 'muted' }, `Đang xem riêng ngày ${sel.d}/${sel.m}.`), btn('Xem cả tháng', () => choose(null), { kind: 'small' })) : null,
      days.length ? days.map((d) => { const e = entry(y, m, d), q = { y, m, d }; return h('section', { class: 'dy-daygroup' }, h('h3', {}, isNow(q) ? 'Hôm nay' : `${dayName(y, m, d)}, ${d}/${m}`, e.mood ? [' ', faceOf(e)] : null, e.feels?.length ? h('small', { class: 'muted' }, ` ${e.feels.map((k) => feelOf(k)?.[1]).filter(Boolean).join(', ')}`) : null), notesOf(e).reverse().map((n) => postCard(q, n.id, { changed: sync }))); })
        : h('p', { class: 'empty' }, sel ? 'Ngày này chưa có bài nào.' : 'Tháng này chưa có bài nào. Viết một dòng ở trên rồi bấm Đăng.')),
      h('aside', { class: 'dy-side' }, cal, st, memories()));
  }
  function month() {
    const { y, m } = ui;
    return h('div', { class: 'card dy-monthwrap' }, h('div', { class: 'dy-month' }, [1, 2, 3, 4, 5, 6, 0].map((w) => h('div', { class: 'month-dow', 'aria-hidden': 'true' }, DOW[w])), Array.from({ length: (dow(y, m, 1) + 6) % 7 }, () => h('div', { class: 'dy-blank' })),
      Array.from({ length: daysIn(y, m) }, (_, i) => { const d = i + 1, e = entry(y, m, d), ns = notesOf(e), p = { y, m, d }; return h('section', { class: isToday(y, m, d) ? 'today' : '', 'aria-label': `${d}/${m}` }, h('header', {}, e.mood ? h('i', {}, faceOf(e)) : null, h('button', { type: 'button', class: 'num', 'aria-label': `Viết ngày ${d}/${m}`, onclick: () => choose(p) }, d)),
        ns.slice(0, 4).map((n) => h('button', { type: 'button', class: 'dy-chip', onclick: (e) => showPost(p, n.id, e.currentTarget) }, n.photos?.[0] && h('img', { src: n.photos[0], alt: '', loading: 'lazy' }), h('b', {}, titleOf(n)), h('small', { class: 'num' }, n.at?.slice(11) || ''))), ns.length > 4 ? h('button', { type: 'button', class: 'dy-chip', onclick: () => choose(p) }, `+${ns.length - 4} bài`) : null); })));
  }
  function table() {
    const xs = all(), tags = [...new Set(xs.flatMap((x) => x.n.tags || []))];
    if (tag && !tags.includes(tag)) tag = '';
    const list = live(() => { const f = query.trim().toLowerCase(), got = xs.filter(({ n }) => (!tag || n.tags?.includes(tag)) && (!f || [n.title, n.text, ...(n.tags || []), ...(n.cms || []).map((c) => c.text)].join(' ').toLowerCase().includes(f)));
      return got.length ? [h('ul', { class: 'card dy-table' }, got.slice(0, 200).map(({ n, ...p }) => h('li', {}, h('button', { type: 'button', onclick: (e) => showPost(p, n.id, e.currentTarget) }, art(n.photos?.length ? 'image' : 'note', 'mini'), h('b', {}, titleOf(n)), n.cms?.length ? h('small', { class: 'muted num' }, `💬 ${n.cms.length}`) : null, n.rx?.post ? h('span', {}, n.rx.post.slice(0, 3).join('')) : null, h('span', { class: 'dy-tags' }, n.tags?.map((t) => h('span', { class: 'dy-tag' }, t))), h('time', { class: 'muted num' }, `${pad(p.d)}/${pad(p.m)}/${p.y}${n.at ? ` ${n.at.slice(11)}` : ''}`)), iconBtn('trash', `Xoá bài ${titleOf(n)}`, () => removeWithUndo(keyOf(p.y, p.m), () => drop(p, n.id), 'Đã xoá bài'))))), got.length > 200 ? h('p', { class: 'muted' }, `Hiện 200 trên ${got.length} bài. Gõ ô tìm để lọc.`) : null] : h('p', { class: 'empty' }, f || tag ? 'Không có bài nào khớp.' : 'Chưa có bài nào.'); }, 'stack');
    return h('div', { class: 'stack' }, h('div', { class: 'dy-find' }, h('input', { type: 'search', placeholder: 'Tìm bài và bình luận, mọi năm', 'aria-label': 'Tìm trong nhật ký', value: query, oninput: (e) => { query = e.target.value; list.refresh(); } }), tags.length ? h('div', { class: 'm-cats' }, ['', ...tags].map((t) => h('button', { type: 'button', class: 'm-cat', 'aria-pressed': String(tag === t), onclick: () => { tag = t; render(); } }, t || 'Tất cả'))) : null), list);
  }
  PAGES.diary = () => {
    if (sel && (sel.y !== ui.y || sel.m !== ui.m)) sel = null;
    return h('div', { class: 'stack' }, cover(), h('div', { class: 'pick m-view', role: 'group', 'aria-label': 'Cách xem' }, [['feed', 'Bài viết'], ['month', 'Lịch'], ['all', 'Tất cả bài']].map(([v, l]) => h('button', { type: 'button', 'aria-pressed': String(view === v), onclick: () => { morph(null, () => { view = v; render(); }, null, 'fade'); } }, l))), view === 'month' ? month() : view === 'all' ? table() : feed());
  };

  /* Trang Tổng quan: viết nhanh và xem các bài hôm nay */
  function homePanel() {
    const p = today(), box = live(() => { const e = entry(p.y, p.m, p.d), ns = notesOf(e).reverse(), n = streak();
      return [ns.length ? h('div', { class: 'dy-homeposts' }, ns.slice(0, 4).map((x) => postCard(p, x.id, { brief: true }))) : null, h('p', { class: 'muted' }, ns.length > 4 ? `Còn ${ns.length - 4} bài nữa trong Nhật ký.` : n > 1 ? `🔥 Bạn đã viết ${n} ngày liên tiếp.` : 'Một câu mỗi ngày là đủ.')]; }, 'stack');
    return h('section', { class: 'home-panel home-diary', 'data-sec': 'diary', style: { '--h': hueOf('diary') } }, h('header', {}, h('h2', {}, 'Nhật ký hôm nay'), h('a', { href: '#/diary', 'aria-label': 'Mở Nhật ký', onclick: () => { sel = null; view = 'feed'; ui.y = p.y; ui.m = p.m; saveUi(); } }, 'Mở', icon('right'))),
      moodPick(p.y, p.m, p.d), composer(p, born), box);
  }
  /* Ô ngày của New Month Things: các bài kèm giờ, và ô viết gọn */
  function cell(y, m, d, onchange) {
    const p = { y, m, d }, list = live(() => notesOf(entry(y, m, d)).filter((n) => n.id !== typing).map((n) => h('button', { type: 'button', class: 'dy-cellnote', title: 'Mở trong Nhật ký', onclick: () => { document.querySelector('dialog[open]')?.close(); view = 'feed'; sel = p; goto('diary', y, m); requestAnimationFrame(() => setTimeout(() => document.querySelector(`[data-post="${n.id}"]`)?.scrollIntoView({ block: 'center' }), 60)); } }, n.at ? h('time', { class: 'num' }, n.at.slice(11)) : null, h('span', {}, cut(n.title || n.text, 90) || 'Ảnh'))), 'dy-cell');
    const text = composer(p, () => { text.value = ''; if (!FIELD_SIZING) grow(text); list.refresh(); onchange(); }, { small: true });
    return [list, text];
  }
  return { homePanel, cell, entry, written, mood, faceOf, moodPick, notesOf, change, open: (y, m, d) => { view = 'feed'; sel = { y, m, d }; goto('diary', y, m); } };
})();
