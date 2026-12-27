/* Top of the Year: mỗi năm vài bảng xếp hạng (bài hát, phim, video...). Hạng là thứ tự trong danh sách.
   top/Y = {mã khung: [{id, name, by, link, note, img}]} */
'use strict';
{
  const SHAPES = [['square', 'Vuông (bìa nhạc, sách)'], ['tall', 'Dọc (poster phim)'], ['wide', 'Ngang (video)']];
  const RATIO = { square: 1, tall: 2 / 3, wide: 16 / 9 };
  /* Lời riêng cho ba khung gốc; khung tự thêm thì dùng lời chung */
  const WORDS = {
    songs: { one: 'bài hát', by: 'Ca sĩ', add: 'Tên bài - Ca sĩ' },
    movies: { one: 'phim', by: 'Đạo diễn, năm', add: 'Tên phim' },
    videos: { one: 'video', by: 'Kênh', add: 'Tên video' },
  };
  const words = (id) => WORDS[id] || { one: 'mục', by: 'Của ai', add: 'Tên' };
  Custom.def('tops', { title: 'Các khung Top of the Year', area: 'Mục tiêu', at: ['top'], keep: true, hint: 'Đổi tên, xếp lại hoặc thêm khung mới như Top Books, Top Places. Bỏ khung thì danh sách bên trong vẫn còn.',
    cols: [['icon', 'Hình', 'icon'], ['name', 'Tên khung', 'text'], ['shape', 'Khổ ảnh', 'select', () => SHAPES]], blank: () => ({ icon: '⭐', shape: 'square' }),
    make: () => [['songs', 'Top Songs', '🎵', 'square'], ['movies', 'Top Movies', '🎬', 'tall'], ['videos', 'Top Videos', '📺', 'wide']].map(([id, name, icon, shape]) => ({ id, name, icon, shape })) });

  /* Chỉ nhận link web; gõ thiếu https:// thì thêm vào. Rỗng -> '', sai -> null */
  function webLink(text) {
    const s = text.trim();
    if (!s) return '';
    try {
      const u = new URL(/^[a-z][a-z\d+.-]*:/i.test(s) ? s : `https://${s}`);
      return /^https?:$/.test(u.protocol) && u.hostname.includes('.') ? u.href : null;
    } catch (e) { return null; }
  }

  PAGES.top = () => {
    const key = `top/${ui.y}`;
    const listOf = (id) => peek(key)?.[id] || [];
    const own = (id) => (get(key)[id] ??= []);

    function frame(f) {
      const w = words(f.id), ratio = RATIO[f.shape] || 1;
      const place = (t, rank) => { const xs = own(f.id), at = xs.indexOf(t); if (at >= 0) xs.splice(at, 1); xs.splice(clamp(rank, 0, xs.length), 0, t); };
      const cover = (t, cls) => h('span', { class: `top-cover ${cls}`, style: { aspectRatio: String(ratio) } }, t?.img ? h('img', { src: t.img, alt: '', draggable: 'false' }) : h('i', { 'aria-hidden': 'true' }, f.icon));
      const link = (t) => t.link && webLink(t.link) && h('a', { class: 'ibtn', href: webLink(t.link), target: '_blank', rel: 'noopener noreferrer', title: 'Mở link', 'aria-label': `Mở link ${t.name}` }, icon('play'));

      /* Hộp thêm hoặc sửa. id = null là thêm mới */
      function edit(id, start = {}) {
        const old = id ? listOf(f.id).find((t) => t.id === id) : null, t = { ...start, ...old }, n = listOf(f.id).length + (old ? 0 : 1);
        const field = (label, el) => h('label', { class: 'm-field' }, h('span', {}, label), el);
        const input = (k, extra) => h('input', { type: 'text', autocomplete: 'off', value: t[k] || '', ...extra });
        const name = input('name'), by = input('by'), url = input('link', { inputmode: 'url', placeholder: 'https://' }), note = h('textarea', { rows: 2, placeholder: 'Vì sao thích, gặp nó lúc nào', value: t.note || '' });
        const now = old ? listOf(f.id).indexOf(old) : n - 1;
        const rank = h('select', {}, Array.from({ length: n }, (_, i) => h('option', { value: i, selected: i === now }, `Hạng ${i + 1}`)));
        let img = t.img || '';
        const preview = live(() => (img ? [h('img', { src: img, alt: '' }), h('div', { class: 'row' }, btn('Chỉnh khung', () => Fit.edit(img, ratio), { ico: 'image', kind: 'small' }), btn('Bỏ hình', () => { img = ''; preview.refresh(); }, { ico: 'trash', kind: 'small' }))]
          : [h('p', {}, 'Kéo thả ảnh bìa vào đây, dán bằng Ctrl+V, hoặc chọn file.'), btn('Chọn hình từ máy', () => file.click(), { ico: 'image', kind: 'small' })]), 'drop');
        const take = async (x) => { if (!x) return; const u = await uploadImage(x); if (u) { img = u; preview.refresh(); } };
        const file = h('input', { type: 'file', accept: 'image/*', hidden: true, onchange: () => { take(file.files[0]); file.value = ''; } });
        const done = () => {
          const href = webLink(url.value);
          if (!name.value.trim()) { toast('Cần có tên.'); name.focus(); return; }
          if (href === null) { toast('Link này chưa đúng. Thử dán lại, hoặc để trống.'); url.focus(); return; }
          // Tìm lại theo id: dữ liệu có thể vừa được gộp từ máy khác
          const item = (id && own(f.id).find((x) => x.id === id)) || { id: uid() };
          Object.assign(item, { name: name.value.trim(), by: by.value.trim(), link: href, note: note.value.trim(), img });
          place(item, Number(rank.value));
          save(key); d.close(); render();
        };
        const d = dialog(old ? `Sửa ${w.one}` : `Thêm ${w.one}`, field('Tên', name), h('div', { class: 'top-two' }, field(w.by, by), field('Xếp hạng', rank)), field('Link', url), field('Ghi chú', note), preview, file,
          h('footer', {}, old && btn('Xoá', () => { d.close(); removeWithUndo(key, () => { const xs = own(f.id); xs.splice(xs.findIndex((x) => x.id === id), 1); }, `Đã xoá ${old.name}`); }, { ico: 'trash', class: 'btn top-del' }), btn('Lưu', done, { kind: 'primary' })));
        d.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.isComposing && e.target.matches('input')) { e.preventDefault(); done(); } });
        d.addEventListener('paste', (e) => { const x = [...e.clipboardData.files][0]; if (x) { e.preventDefault(); take(x); } });
        d.addEventListener('dragover', (e) => e.preventDefault());
        d.addEventListener('drop', (e) => { if (e.dataTransfer.files[0]) { e.preventDefault(); take(e.dataTransfer.files[0]); } });
        name.focus();
      }

      /* Lên một hạng, giữ focus ở đúng dòng để bấm tiếp */
      const up = (t) => {
        place(t, listOf(f.id).indexOf(t) - 1);
        save(key); box.refresh();
        (box.querySelector(`[data-id="${t.id}"] .top-up`) || box.querySelector('.top-first'))?.focus({ preventScroll: true });
      };
      const row = (t, i) => h('li', { 'data-id': t.id },
        h('span', { class: 'top-rank num' }, i + 1),
        h('button', { type: 'button', class: 'top-open', 'aria-label': `Hạng ${i + 1}: ${t.name}. Sửa`, onclick: () => edit(t.id) }, cover(t, 'is-small'),
          h('span', { class: 'top-text' }, h('b', {}, t.name), t.by && h('small', {}, t.by), t.note && h('small', { class: 'top-note' }, t.note))),
        link(t), h('button', { type: 'button', class: 'ibtn top-up', 'aria-label': `Đưa ${t.name} lên hạng ${i}`, title: `Lên hạng ${i}`, onclick: () => up(t) }, '↑'));
      const box = live(() => {
        const xs = listOf(f.id), first = xs[0];
        return [h('header', { class: 'top-head' }, h('span', { 'aria-hidden': 'true' }, f.icon), h('h2', {}, f.name), xs.length ? h('span', { class: 'muted num' }, `${xs.length} ${w.one}`) : null),
          h('div', { class: 'top-hero' },
            h('button', { type: 'button', class: `top-first${first ? '' : ' is-empty'}`, 'aria-label': first ? `Hạng 1: ${first.name}. Sửa` : `Chọn ${w.one} số 1 của năm ${ui.y}`, onclick: () => edit(first?.id) },
              h('span', { class: 'top-stage' }, cover(first, 'is-big'), first && h('span', { class: 'top-medal num' }, '1')),
              h('span', { class: 'top-text' }, h('b', {}, first ? first.name : 'Số 1 của năm là gì?'), first?.by && h('small', {}, first.by), first?.note && h('small', { class: 'top-note' }, first.note), !first && h('small', {}, `Bấm để chọn ${w.one} bạn thích nhất`))),
            first && link(first)),
          xs.length > 1 ? h('ol', { class: 'top-list', start: 2 }, xs.slice(1).map((t, i) => row(t, i + 1))) : null];
      }, 'top-body');

      const add = h('input', { type: 'text', autocomplete: 'off', 'aria-label': `Thêm vào ${f.name}`, placeholder: w.add });
      const submit = (e) => {
        e.preventDefault();
        const s = add.value.trim();
        if (!s) { edit(null); return; }
        add.value = '';
        if (/^https?:\/\//i.test(s)) { edit(null, { link: s }); return; }              // dán link thì hỏi thêm tên
        const cut = f.id === 'songs' ? s.search(/\s[-–—]\s/) : -1;
        own(f.id).push({ id: uid(), name: cut > 0 ? s.slice(0, cut).trim() : s, by: cut > 0 ? s.slice(cut + 3).trim() : '', link: '', note: '', img: '' });
        save(key); box.refresh();
      };
      return h('section', { class: 'card top-card', 'aria-label': f.name }, box,
        h('form', { class: 'top-add', onsubmit: submit }, add, h('button', { type: 'submit', class: 'btn' }, icon('plus'), 'Thêm')));
    }

    const frames = Custom.list('tops');
    return h('div', { class: 'stack' },
      h('p', { class: 'muted' }, `Những thứ bạn thích nhất năm ${ui.y}. Bấm vào từng mục để thêm ảnh bìa, link, ghi chú hoặc đổi hạng.`),
      frames.length ? h('div', { class: 'top-grid' }, frames.map(frame)) : h('div', { class: 'empty' }, h('p', {}, 'Chưa có khung nào.'), Custom.link('tops', 'Chọn khung')));
  };
}
