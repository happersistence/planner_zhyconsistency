/* Giao diện tuỳ chỉnh: bộ giao diện, hình nền, icon chìm, độ trong của thẻ, font, chế độ tối. Lưu ở settings.look */
'use strict';
const Look = (() => {
  const WALLS = {
    mesh: ['Theo màu nhóm', ''],
    candy: ['Kẹo bông', 'radial-gradient(60vw 60vh at 10% 0%, #ffd6e8, transparent 70%), radial-gradient(60vw 70vh at 100% 20%, #d9d7ff, transparent 70%), radial-gradient(70vw 60vh at 50% 110%, #cdeeff, transparent 70%), #fbe9f4'],
    sunset: ['Hoàng hôn', 'linear-gradient(165deg, #ffd9a8, #ffb3a7 38%, #e7a5d0 70%, #a9a4e8)'],
    ocean: ['Biển sớm', 'radial-gradient(70vw 50vh at 80% 0%, #fff3cf, transparent 65%), linear-gradient(180deg, #cfeaf7, #9fd8e8 55%, #7cc3d8)'],
    matcha: ['Matcha', 'radial-gradient(60vw 60vh at 90% 10%, #f6f3d7, transparent 70%), linear-gradient(150deg, #e3efcf, #bcd9b0 60%, #a3c9a8)'],
    peach: ['Đào chín', 'radial-gradient(60vw 60vh at 0% 100%, #ffc9b5, transparent 70%), linear-gradient(140deg, #fff1df, #ffdcc8 60%, #ffcfd6)'],
    lavender: ['Oải hương', 'radial-gradient(50vw 60vh at 100% 100%, #f7c9e6, transparent 70%), linear-gradient(150deg, #ece6ff, #cfc4f5)'],
    grid: ['Vở ô ly', 'linear-gradient(#c9d6ee 1px, transparent 1px) 0 0 / 28px 28px, linear-gradient(90deg, #c9d6ee 1px, transparent 1px) 0 0 / 28px 28px, #f7faff'],
    dots: ['Chấm bullet journal', 'radial-gradient(#cdbfb0 1.4px, transparent 1.8px) 0 0 / 24px 24px, #fbf6ee'],
    lined: ['Giấy kẻ', 'linear-gradient(90deg, transparent 63px, #f2a9a9 63px 65px, transparent 65px), linear-gradient(transparent 31px, #cfdcec 31px) 0 0 / 100% 32px, #fffdf6'],
    plain: ['Trơn', 'none'],
    night: ['Đêm sao', 'radial-gradient(1.5px 1.5px at 12% 18%, #fff, transparent), radial-gradient(1px 1px at 32% 62%, #fff, transparent), radial-gradient(2px 2px at 58% 12%, #ffe9b8, transparent), radial-gradient(1px 1px at 74% 44%, #fff, transparent), radial-gradient(1.5px 1.5px at 88% 78%, #fff, transparent), radial-gradient(1px 1px at 46% 88%, #fff, transparent), radial-gradient(70vw 60vh at 80% 0%, #3b2f6b, transparent 70%), linear-gradient(170deg, #14162e, #232450 60%, #3a2a55)'],
    aurora: ['Cực quang', 'radial-gradient(60vw 45vh at 20% 10%, #1f7a6d, transparent 70%), radial-gradient(60vw 50vh at 85% 25%, #4b3a93, transparent 70%), #0f1a2b'],
  };
  const FONTS = { inter: ['Inter', "'Planner Inter'"], vietnam: ['Be Vietnam', "'Planner Vietnam'"], nunito: ['Nunito tròn', "'Planner Nunito'"], quicksand: ['Quicksand', "'Planner Quicksand'"], mali: ['Viết tay', "'Planner Mali'"] };
  const BASE = { wall: { k: 'mesh' }, walls: {}, icons: 2, solid: 80, radius: 20, font: 'inter', dark: 'off', wash: 30, blur: 0 };
  /* Bộ có sẵn: chọn một lần đổi hết */
  const THEMES = {
    'Pastel icon': {},
    'Kính mờ': { wall: { k: 'candy' }, icons: 1, solid: 55, radius: 26 },
    'Sổ tay': { wall: { k: 'dots' }, icons: 1, solid: 90, radius: 12, font: 'mali' },
    'Vở học trò': { wall: { k: 'grid' }, icons: 1, solid: 88, radius: 14, font: 'quicksand' },
    'Matcha': { wall: { k: 'matcha' }, icons: 2, solid: 78, radius: 22, font: 'nunito' },
    'Hoàng hôn': { wall: { k: 'sunset' }, icons: 1, solid: 68, radius: 24, font: 'vietnam' },
    'Đêm sao': { wall: { k: 'night' }, icons: 1, solid: 66, radius: 22, dark: 'on' },
    'Tối giản': { wall: { k: 'plain' }, icons: 0, solid: 100, radius: 18 },
  };
  const get_ = () => ({ ...BASE, ...peek('settings')?.look });
  const wallOf = (g) => { const l = get_(); return l.walls?.[g.id] || l.wall; };
  const isDark = () => { const d = get_().dark; return d === 'on' || (d === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches); };
  const bgOf = (w) => (w.k === 'img' ? `url("${w.url}") center / cover no-repeat` : WALLS[w.k]?.[1]);

  let shown = '';
  function apply(sec) {
    const l = get_(), g = groupOf(sec), w = wallOf(g), b = document.body, scene = document.getElementById('scene');
    b.classList.toggle('dark', isDark());
    b.classList.toggle('see', l.solid < 97);
    b.dataset.wall = w.k;
    b.style.setProperty('--op', `${l.solid}%`);
    b.style.setProperty('--r', `${l.radius}px`);
    b.style.setProperty('--body', `${FONTS[l.font]?.[1] || FONTS.inter[1]}, 'Segoe UI', system-ui, sans-serif`);
    const now = JSON.stringify([sec, w, l.icons, l.wash, l.blur]);
    if (now === shown) return;
    shown = now;
    const bg = bgOf(w);
    scene.replaceChildren(
      ...(bg ? [h('div', { class: 'wall', style: { background: bg, filter: w.k === 'img' && l.blur ? `blur(${l.blur}px)` : '' } })] : []),
      ...(w.k === 'img' ? [h('div', { class: 'wash', style: { opacity: l.wash / 100 } })] : []),
      ...(l.icons ? [h('div', { class: `icons i${l.icons}` }, scatter(SECTION_ART[sec]))] : []));
  }

  function open(sec) {
    const g = groupOf(sec);
    let only = !!get_().walls?.[g.id];
    const set = (patch) => { const s = get('settings'); s.look = { ...get_(), ...patch }; save('settings'); apply(sec); body.refresh(); };
    const setWall = (w) => { const l = get_(); if (only) set({ walls: { ...l.walls, [g.id]: w } }); else { const walls = { ...l.walls }; delete walls[g.id]; set({ wall: w, walls }); } };
    const photos = () => peek('settings')?.photos || [];
    const file = h('input', { type: 'file', accept: 'image/*', hidden: true, onchange: async () => {
      const u = await uploadImage(file.files[0], 2400); file.value = '';
      if (!u) return;
      const s = get('settings'); s.photos = [u, ...photos().filter((x) => x !== u)].slice(0, 12);
      setWall({ k: 'img', url: u });
    } });
    const range = (label, key, min, max, step, unit) => {
      const out = h('span', { class: 'num muted' }, `${get_()[key]}${unit}`);
      return h('label', { class: 'look-range' }, h('span', {}, label), h('input', { type: 'range', min, max, step, value: get_()[key],
        oninput: (e) => { const s = get('settings'); s.look = { ...get_(), [key]: Number(e.target.value) }; out.textContent = `${e.target.value}${unit}`; save('settings'); apply(sec); } }), out);
    };
    const seg = (label, key, opts) => h('div', { class: 'look-row' }, h('span', {}, label), h('div', { class: 'pick', role: 'group', 'aria-label': label }, opts.map(([v, t]) => h('button', { type: 'button', 'aria-pressed': String(get_()[key] === v), onclick: () => set({ [key]: v }) }, t))));
    const body = live(() => {
      const l = get_(), w = wallOf(g), same_ = (t) => same({ ...BASE, ...t }, { ...l, walls: {} }) && !Object.keys(l.walls || {}).length;
      const wallBtn = (x, name) => h('button', { type: 'button', class: 'look-wall', 'aria-pressed': String(same(x, w)), 'aria-label': `Hình nền ${name}`, onclick: () => setWall(x) },
        h('i', { style: { background: bgOf(x) || 'linear-gradient(120deg, oklch(0.93 0.05 var(--h)), oklch(0.87 0.09 var(--h)) 60%, oklch(0.88 0.08 calc(var(--h) + 40)))' } }), h('span', {}, name));
      return [
        h('h3', {}, 'Bộ có sẵn'),
        h('div', { class: 'look-themes' }, Object.entries(THEMES).map(([name, t]) => { const x = { ...BASE, ...t };
          return h('button', { type: 'button', class: `look-theme${x.dark === 'on' ? ' night' : ''}`, 'aria-pressed': String(same_(t)), style: { background: bgOf(x.wall) && bgOf(x.wall) !== 'none' ? bgOf(x.wall) : 'var(--mid)' }, onclick: () => { only = false; set({ ...BASE, ...t }); } },
            h('span', { style: { fontFamily: FONTS[x.font][1], borderRadius: `${x.radius / 2}px`, '--op': `${x.solid}%` } }, name)); })),
        h('h3', {}, 'Hình nền'),
        h('div', { class: 'pick', role: 'group', 'aria-label': 'Áp dụng hình nền cho' }, [[false, 'Mọi trang'], [true, `Chỉ nhóm ${g.name}`]].map(([v, t]) => h('button', { type: 'button', 'aria-pressed': String(only === v), onclick: () => { only = v; if (v) setWall(w); else setWall(w); } }, t))),
        h('div', { class: 'look-walls' },
          h('button', { type: 'button', class: 'look-wall look-add', onclick: () => file.click() }, h('i', {}, icon('image')), h('span', {}, 'Ảnh của bạn')),
          photos().map((u, i) => wallBtn({ k: 'img', url: u }, `Ảnh ${i + 1}`)), Object.entries(WALLS).map(([k, [name]]) => wallBtn({ k }, name))),
        w.k === 'img' && [range('Phủ nhạt ảnh', 'wash', 0, 85, 5, '%'), range('Làm mờ ảnh', 'blur', 0, 30, 2, 'px'),
          btn('Bỏ ảnh này khỏi danh sách', () => { const s = get('settings'); s.photos = photos().filter((u) => u !== w.url); setWall({ k: 'mesh' }); }, { ico: 'trash', kind: 'small' })],
        seg('Icon chìm', 'icons', [[0, 'Tắt'], [1, 'Nhẹ'], [2, 'Vừa'], [3, 'Rõ']]),
        h('h3', {}, 'Thẻ và chữ'),
        range('Thẻ đặc hay trong', 'solid', 40, 100, 5, '%'), range('Bo góc', 'radius', 4, 32, 2, 'px'),
        h('div', { class: 'look-row' }, h('span', {}, 'Font'), h('div', { class: 'pick wrap', role: 'group', 'aria-label': 'Font' }, Object.entries(FONTS).map(([k, [t, f]]) => h('button', { type: 'button', style: { fontFamily: f }, 'aria-pressed': String(l.font === k), onclick: () => set({ font: k }) }, t)))),
        seg('Chế độ tối', 'dark', [['off', 'Tắt'], ['on', 'Bật'], ['auto', 'Theo máy']]),
        h('h3', {}, `Màu nhóm ${g.name}`),
        h('div', { class: 'look-hues' }, Object.entries(HUES).map(([name, hue]) => h('button', { type: 'button', style: { '--h': hue }, title: name, 'aria-label': name, 'aria-pressed': String(Math.round(hueOf(sec)) === hue), onclick: () => {
          const hues = (get('settings').hues ??= {}); g.pages.forEach(([id]) => { hues[id] = hue; }); save('settings'); render(); d.style.setProperty('--h', hue); body.refresh();
        } }))),
        h('footer', {}, btn('Về mặc định', () => { only = false; set({ ...BASE }); }), btn('Xong', () => d.close(), { kind: 'primary' })),
      ];
    }, 'stack look');
    const d = dialog('Giao diện', body, file);
    d.classList.add('look-dialog');
  }
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => drawn && apply(section()));
  return { apply, open };
})();
