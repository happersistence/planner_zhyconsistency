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
    cloud: ['Mây sáng', 'radial-gradient(60vw 50vh at 85% 5%, #e4efff, transparent 70%), radial-gradient(60vw 60vh at 5% 95%, #fdeef4, transparent 70%), linear-gradient(160deg, #ffffff, #f3f7fd)'],
    dawn: ['Bình minh', 'radial-gradient(70vw 60vh at 100% 0%, #fff0c9, transparent 70%), linear-gradient(160deg, #fff8ee, #ffe6dc 55%, #fbdcea)'],
    berry: ['Kem dâu', 'radial-gradient(60vw 60vh at 0% 0%, #ffffff, transparent 70%), linear-gradient(150deg, #fff1f5, #ffd9e5 70%, #ffe9dd)'],
    mint: ['Bạc hà', 'radial-gradient(60vw 60vh at 100% 100%, #d8f0ff, transparent 70%), linear-gradient(150deg, #f4fffa, #d4f5e6)'],
    lemon: ['Chanh vàng', 'radial-gradient(60vw 60vh at 100% 0%, #e3f7d4, transparent 70%), linear-gradient(150deg, #fffef0, #fff3bd)'],
    rainbow: ['Cầu vồng nhạt', 'linear-gradient(120deg, #ffe3e3, #ffeed6 20%, #fcfadb 38%, #dff6e3 56%, #dbeefd 76%, #ebe1fb)'],
    silk: ['Lụa kem', 'radial-gradient(70vw 60vh at 100% 0%, #fffaf0, transparent 70%), radial-gradient(60vw 70vh at 0% 100%, #e9dcc8, transparent 75%), linear-gradient(135deg, #f7f0e4, #efe4d3)'],
    pearl: ['Ngọc trai', 'radial-gradient(50vw 60vh at 15% 10%, #ffffff, transparent 70%), radial-gradient(50vw 60vh at 90% 85%, #e2dfe8, transparent 75%), linear-gradient(135deg, #f4f2f5, #ebe9ee)'],
    plain: ['Trơn', 'none'],
    night: ['Đêm sao', 'radial-gradient(1.5px 1.5px at 12% 18%, #fff, transparent), radial-gradient(1px 1px at 32% 62%, #fff, transparent), radial-gradient(2px 2px at 58% 12%, #ffe9b8, transparent), radial-gradient(1px 1px at 74% 44%, #fff, transparent), radial-gradient(1.5px 1.5px at 88% 78%, #fff, transparent), radial-gradient(1px 1px at 46% 88%, #fff, transparent), radial-gradient(70vw 60vh at 80% 0%, #3b2f6b, transparent 70%), linear-gradient(170deg, #14162e, #232450 60%, #3a2a55)'],
    aurora: ['Cực quang', 'radial-gradient(60vw 45vh at 20% 10%, #1f7a6d, transparent 70%), radial-gradient(60vw 50vh at 85% 25%, #4b3a93, transparent 70%), #0f1a2b'],
  };
  const FONTS = { inter: ['Inter', "'Planner Inter'"], vietnam: ['Be Vietnam', "'Planner Vietnam'"], nunito: ['Nunito tròn', "'Planner Nunito'"], quicksand: ['Quicksand', "'Planner Quicksand'"], mali: ['Mali viết tay', "'Planner Mali'"],
    lato: ['Lato', "'Planner Lato'"], montserrat: ['Montserrat', "'Planner Montserrat'"], raleway: ['Raleway', "'Planner Raleway'"], josefin: ['Josefin Sans', "'Planner Josefin'"],
    playfair: ['Playfair Display', "'Planner Playfair'", 1], cormorant: ['Cormorant', "'Planner Cormorant'", 1], garamond: ['EB Garamond', "'Planner Garamond'", 1], lora: ['Lora', "'Planner Lora'", 1], dancing: ['Dancing Script', "'Planner Dancing'", 1], charm: ['Charm', "'Planner Charm'", 1] };
  /* Cặp phối sẵn: [tên, tiêu đề, nội dung, nhật ký] */
  const PAIRS = [['Tạp chí', 'playfair', 'lato', 'lora'], ['Quý phái', 'cormorant', 'montserrat', 'cormorant'], ['Tiểu thuyết', 'garamond', 'garamond', 'garamond'], ['Phòng tranh', 'josefin', 'raleway', 'charm'], ['Thư tay', 'lora', 'lato', 'dancing']];
  /* Font bạn tự tải lên: settings.fonts = [{url, name}] */
  const mine = () => peek('settings')?.fonts || [];
  const loaded = new Set();
  const famOf = (k) => { const x = mine().find((f) => f.url === k); if (!x) return (FONTS[k] || FONTS.inter)[1];
    const fam = `Own ${k.slice(9, 29)}`; if (!loaded.has(fam)) { loaded.add(fam); const f = new FontFace(fam, `url("${k}")`, { display: 'swap' }); document.fonts.add(f); f.load().catch(() => {}); } return `'${fam}', 'Planner Inter'`; };
  const BASE = { wall: { k: 'mesh' }, icons: 2, tint: 'white', size: 1, stick: 'icon', fx: 'glow', solid: 80, radius: 20, font: 'inter', head: '', hand: '', motion: 'on', dark: 'off', tone: 60, wash: 30, blur: 0 };
  /* Bộ có sẵn: chọn một lần đổi hết */
  const THEMES = {
    'Pastel icon': {},
    'Tạp chí': { wall: { k: 'silk' }, icons: 1, solid: 82, radius: 14, font: 'lato', head: 'playfair', hand: 'lora' },
    'Quý phái': { wall: { k: 'pearl' }, icons: 1, solid: 80, radius: 18, font: 'montserrat', head: 'cormorant', hand: 'cormorant' },
    'Kính mờ': { wall: { k: 'candy' }, icons: 1, solid: 55, radius: 26 },
    'Sổ tay': { wall: { k: 'dots' }, icons: 1, solid: 90, radius: 12, font: 'mali' },
    'Vở học trò': { wall: { k: 'grid' }, icons: 1, solid: 88, radius: 14, font: 'quicksand' },
    'Matcha': { wall: { k: 'matcha' }, icons: 2, solid: 78, radius: 22, font: 'nunito' },
    'Hoàng hôn': { wall: { k: 'sunset' }, icons: 1, solid: 68, radius: 24, font: 'vietnam' },
    'Đêm sao': { wall: { k: 'night' }, icons: 1, solid: 66, radius: 22, dark: 'on' },
    'Sáng dịu': { wall: { k: 'cloud' }, icons: 1, solid: 90, radius: 20, tone: 80 },
    'Tối êm': { icons: 1, solid: 88, radius: 20, dark: 'on', tone: 25 },
    'Tối giản': { wall: { k: 'plain' }, icons: 0, solid: 100, radius: 18 },
  };
  /* settings.look = chung cho mọi trang; settings.looks[trang] = bản riêng của một trang. draft = bản đang thử trong hộp Giao diện, chưa lưu */
  let draft = null;
  const lookOf = (sec) => { if (draft?.sec === sec) return draft.l; const s = peek('settings') || {}, { walls, ...l } = s.look || {}, w = walls?.[groupOf(sec).id]; return { ...BASE, ...l, ...(w ? { wall: w } : {}), ...s.looks?.[sec] }; };
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const isDark = (l) => l.dark === 'on' || (l.dark === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches);
  /* Nền tự pha: {k: 'mix', c: [2 hoặc 3 màu], a: góc, s: 'blend' là loang} */
  const MIX = { k: 'mix', c: ['#ffd9e8', '#d9e6ff', '#fff3cf'], a: 135, s: 'line' };
  const mixOf = ({ c, a = 135, s }) => (s === 'blend' ? `radial-gradient(75vw 75vh at 5% 5%, ${c[0]}, transparent 75%), radial-gradient(75vw 75vh at 95% ${c[2] ? 25 : 95}%, ${c[1]}, transparent 75%), ${c[2] || `color-mix(in oklab, ${c[0]}, ${c[1]})`}` : `linear-gradient(${a}deg, ${c.filter(Boolean).join(', ')})`);
  const bgOf = (w) => (w.k === 'mix' ? mixOf(w) : w.k === 'img' ? `url("${w.url}") center / cover no-repeat` : WALLS[w.k]?.[1]);

  /* Lớp phủ làm nhạt nền theo độ đậm đã chọn (0..1). Ở chế độ sáng, nền có màu tối thì phủ thêm tới khi chữ đọc được */
  const PAPER = ['grid', 'dots', 'lined', 'plain'];
  function veilOf(l) {
    const w = l.wall, dark = isDark(l); if (w.k === 'img' || (PAPER.includes(w.k))) return 0;
    let v = dark ? Math.max(0, 0.6 - l.tone / 100) * 1.4 : (1 - l.tone / 100) * 0.9;
    const lin = (x) => (x <= 0.04 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4), lum = (c, k) => [1, 3, 5].reduce((s, i, n) => s + [0.2126, 0.7152, 0.0722][n] * lin((parseInt(c.slice(i, i + 2), 16) / 255) * (1 - k) + 0.96 * k), 0);
    if (!dark) for (const c of (bgOf(w) || '').match(/#[0-9a-f]{6}\b/gi) || []) while (v < 0.95 && lum(c, v) < 0.73) v += 0.02;
    return v;
  }

  /* ---------- Màu từng phần ----------
     look.paint = {day: {phần: '#rrggbb'}, night: {...}}. Phần không có màu thì theo màu trang.
     Kiểu 'paper': nền có chữ thường bên trên, tự làm nhạt (sáng) hoặc sẫm (tối) tới khi chữ đọc được.
     Kiểu 'fill': giữ đúng màu đã chọn, chữ tự đổi đen hoặc trắng. Kiểu 'text': màu chữ. */
  const PAINT = [['nav', 'Thanh menu', 'Header trên cùng', 'fill'], ['on', 'Mục đang mở', 'Trên thanh menu', 'fill'], ['seg', 'Thanh trang con', 'Tổng quan, Tháng, Lịch…', 'fill'], ['title', 'Tên trang', 'Chữ lớn đầu trang', 'text'], ['tools', 'Nút đầu trang', 'Chọn tháng, Tuỳ biến', 'fill'], ['main', 'Nút bấm chính', 'Thêm, Ghi, Lưu', 'fill'], ['soft', 'Nút bấm phụ', 'Các nút nhạt còn lại', 'fill'], ['field', 'Ô nhập', 'Chỗ gõ chữ, chọn ngày', 'paper'], ['tick', 'Dấu tick, lựa chọn', 'Việc xong, ô đang chọn', 'fill'], ['bar', 'Tiến độ, biểu đồ', 'Thanh chạy và cột', 'fill'], ['card', 'Thẻ, bảng', 'Nền các khung', 'paper'], ['box', 'Hộp thoại', 'Nền hộp như hộp này', 'paper']];
  const INK = '#1b1a1e', rgb = (x) => [1, 3, 5].map((i) => parseInt(x.slice(i, i + 2), 16)), toHex = (a) => `#${a.map((v) => clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0')).join('')}`;
  const light = (x) => rgb(x).reduce((s, v, i) => { v /= 255; return s + [0.2126, 0.7152, 0.0722][i] * (v <= 0.04 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4); }, 0), ratio = (a, b) => { const [x, y] = [light(a), light(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  const blend = (a, b, k) => toHex(rgb(a).map((v, i) => v + (rgb(b)[i] - v) * k)), until = (c, to, ok) => { let k = 0, x = c; while (k < 1 && !ok(x)) x = blend(c, to, k += 0.03); return x; };
  const inkOn = (c) => (ratio(c, INK) >= ratio(c, '#ffffff') ? INK : '#ffffff');
  /* Màu dùng thật cho một phần */
  function tune(c, kind, dark) {
    if (kind === 'paper') return dark ? until(c, '#16141d', (x) => light(x) <= 0.05) : until(c, '#ffffff', (x) => light(x) >= 0.72);
    if (kind === 'text') return dark ? until(c, '#ffffff', (x) => ratio(x, '#3a2c3a') >= 4.6) : until(c, INK, (x) => ratio(x, '#ecdce4') >= 4.6);
    return c;
  }
  const paintOf = (l) => { const dark = isDark(l), day = l.paint?.day || {}, own = (dark ? l.paint?.night : day) || {}; return Object.fromEntries(PAINT.flatMap(([k, , , kind]) => { const c = own[k] || day[k]; if (!/^#[0-9a-f]{6}$/i.test(c || '')) return []; const x = tune(c, kind, dark); return [[k, dark && !own[k] && ['nav', 'seg', 'tools', 'soft'].includes(k) ? until(x, '#16141d', (z) => light(z) <= 0.1) : x]]; })); };
  function paint(l) {
    const b = document.body, p = paintOf(l);
    for (const [k] of PAINT) { b.classList.toggle(`p-${k}`, !!p[k]); if (p[k]) { b.style.setProperty(`--c-${k}`, p[k]); b.style.setProperty(`--i-${k}`, inkOn(p[k])); } else { b.style.removeProperty(`--c-${k}`); b.style.removeProperty(`--i-${k}`); } }
  }
  /* Đổi màu CSS bất kỳ ra #rrggbb bằng một điểm ảnh */
  const dot = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  const hexOf = (css) => { dot.clearRect(0, 0, 1, 1); dot.fillStyle = css; dot.fillRect(0, 0, 1, 1); const [r, g, b, a] = dot.getImageData(0, 0, 1, 1).data; return a < 20 ? '#ffffff' : toHex([r, g, b]); };
  const hueFrom = (x) => { const [r, g, b] = rgb(x).map((v) => { v /= 255; return v <= 0.04 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }), L = Math.cbrt(0.4122 * r + 0.5363 * g + 0.0815 * b), M = Math.cbrt(0.2119 * r + 0.6807 * g + 0.1074 * b), S_ = Math.cbrt(0.0883 * r + 0.2817 * g + 0.63 * b), a = 1.978 * L - 2.4286 * M + 0.4506 * S_, e = 0.0259 * L + 0.7828 * M - 0.8087 * S_; return { h: (Math.atan2(e, a) * 180) / Math.PI, c: Math.min(1, Math.hypot(a, e) / 0.1) }; };
  /* Phối cả bộ từ một màu. Mỗi phần: [độ sáng, độ đậm, lệch góc màu] cho nền sáng, rồi cho nền tối */
  const MIXES = { tone: ['Cùng tông', 0, 0], bold: ['Menu đậm', 0, 0], two: ['Hai màu', 165, 0], three: ['Ba màu', 120, -120] };
  function harmony(base, style, dark) {
    const { h: H, c: C } = hueFrom(base), [, x, y] = MIXES[style], deep = style === 'bold', col = (L, c, dh = 0) => hexOf(`oklch(${L} ${c * C} ${H + dh})`);
    return dark ? { nav: deep ? col(.42, .12) : col(.27, .05), on: col(.5, .14), seg: col(.33, .05), title: col(.88, .07), tools: col(.34, .055), main: col(.6, .16, x), soft: col(.37, .07, x), field: col(.3, .03, y), tick: col(.6, .16, x), bar: col(.7, .14, y) }
      : { nav: deep ? col(.42, .13) : col(.93, .045), on: deep ? col(.56, .15) : col(.85, .085), seg: col(.9, .045), title: col(.38, .12), tools: col(.955, .03), main: col(.53, .17, x), soft: col(.91, .055, x), field: col(.965, .02, y), tick: col(.55, .16, x), bar: col(.66, .16, y) };
  }

  /* Rải sticker: lưới lệch cố định để không dồn cụm; hàng chẵn trôi gần, hàng lẻ trôi xa */
  function doodles(sec, l) {
    const own = peek('settings')?.stickers || [], names = SECTION_ART[sec], phone = innerWidth < 700, cols = phone ? 3 : 6, rows = phone ? 6 : 4, layers = [h('div', { class: 'layer' }), h('div', { class: 'layer' })];
    const src = l.stick === 'mine' && own.length ? own : l.stick === 'mix' && own.length ? null : names, rnd = (i, k) => { const v = Math.sin((i + 1) * 12.9898 * k) * 43758.5453; return v - Math.floor(v); };
    for (let i = 0; i < cols * rows; i++) {
      const c = i % cols, r = Math.floor(i / cols), x = ((c + 0.12 + rnd(i, 1) * 0.6) / cols) * 100, y = ((r + 0.1 + rnd(i, 2) * 0.6) / rows) * 100, z = (34 + rnd(i, 3) * 34) * l.size;
      const pick = src ? src[i % src.length] : i % 2 ? own[(i >> 1) % own.length] : names[(i >> 1) % names.length], style = `left:${x}%;top:${y}%;width:${z}px;rotate:${rnd(i, 4) * 44 - 22}deg;--t:${7 + rnd(i, 5) * 8}s;--w:${-rnd(i, 6) * 12}s`;
      layers[(c + r) % 2].append(pick[0] === '/' ? Motion.sticker(pick, 'stk', style) : art(pick, 'doo', style));
    }
    return h('div', { class: `icons i${l.icons} ${l.tint}` }, layers);
  }

  let shown = '';
  function apply(sec) {
    const l = lookOf(sec), w = l.wall, b = document.body, scene = document.getElementById('scene');
    b.classList.toggle('dark', isDark(l));
    b.classList.toggle('see', l.solid < 97);
    b.dataset.wall = w.k; b.dataset.motion = l.motion === 'auto' ? (reduced.matches ? 'off' : 'on') : l.motion;
    b.style.setProperty('--h', l.hue ?? hueOf(sec));
    b.style.setProperty('--op', `${l.solid}%`);
    b.style.setProperty('--r', `${l.radius}px`);
    paint(l);
    for (const [v, k] of [['--body', l.font], ['--display', l.head || l.font], ['--hand', l.hand || l.font]]) b.style.setProperty(v, `${famOf(k)}, 'Segoe UI', system-ui, sans-serif`);
    const now = JSON.stringify([sec, w, l.icons, l.tint, l.size, l.stick, l.fx, b.dataset.motion, l.stick === 'icon' ? 0 : peek('settings')?.stickers, l.wash, l.blur, l.tone, isDark(l)]);
    if (now === shown) return;
    shown = now;
    const bg = bgOf(w);
    scene.replaceChildren(
      ...(w.k === 'img' ? [Fit.wall(w, l.blur)] : bg ? [h('div', { class: 'wall', style: { background: bg } })] : []),
      ...(w.k === 'img' ? [h('div', { class: 'wash', style: { opacity: l.wash / 100 } })] : []),
      ...(veilOf(l) > 0.01 ? [h('div', { class: 'wash', style: { opacity: veilOf(l).toFixed(2) } })] : []),
      ...(l.icons ? [doodles(sec, l)] : []));
    document.querySelector('meta[name=theme-color]').content = isDark(l) ? '#201f2a' : '#f7f1f3';
    Motion.particles(scene, Motion.on() ? l.fx : '');
  }

  /* Chữ có dấu nào font không có thì máy mượn font khác: đo bề rộng với hai font dự phòng khác nhau để biết */
  const lacksViet = (fam) => { const c = document.createElement('canvas').getContext('2d'), w = (b, t) => { c.font = `40px ${fam}, ${b}`; return c.measureText(t).width; }; return ['ệ', 'ữ', 'ặ', 'Đ', 'ơ'].some((t) => w('monospace', t) !== w('serif', t)); };
  async function uploadFont(file) {
    if (!file) return null;
    try {
      const buf = await file.arrayBuffer(), fam = `Test ${uid()}`, f = new FontFace(fam, buf); await f.load(); document.fonts.add(f);
      const bad = lacksViet(`'${fam}'`); document.fonts.delete(f);
      const r = await fetch('/api/upload', { method: 'POST', body: file }), j = await r.json(); if (!r.ok) throw new Error(j.error);
      const s = get('settings'), name = file.name.replace(/\.[^.]+$/, '').slice(0, 40); s.fonts = [{ url: j.url, name }, ...mine().filter((x) => x.url !== j.url)].slice(0, 12); save('settings');
      toast(bad ? `Đã thêm ${name}, nhưng font này thiếu dấu tiếng Việt nên vài chữ sẽ lệch kiểu.` : `Đã thêm font ${name}.`);
      return j.url;
    } catch { toast('Không đọc được font này. Dùng file .ttf, .otf hoặc .woff2, và khởi động lại planner nếu vừa cập nhật.'); return null; }
  }

  /* Ảnh, sticker, font tự thêm: xoá khỏi danh sách; file nằm lại cho tới khi dọn ở mục Dọn dẹp */
  const lib = (key) => peek('settings')?.[key] || [];
  const dropItem = (key, test) => { const s = get('settings'); s[key] = lib(key).filter((x) => !test(x)); save('settings'); };
  const x_ = (label, run) => h('button', { type: 'button', class: 'look-x', 'aria-label': label, title: label, onclick: (e) => { e.stopPropagation(); run(); } }, icon('close'));

  /* Đổi sáng tối cho mọi trang bằng một nút */
  function flip() {
    const to = isDark(lookOf(section())) ? 'off' : 'on', s = get('settings'), before = structuredClone(s);
    s.look = { ...s.look, dark: to };
    for (const x of Object.values(s.looks || {})) x.dark = to;
    save('settings'); render();
    toast(to === 'on' ? 'Đã bật nền tối cho mọi trang.' : 'Đã bật nền sáng cho mọi trang.', { label: 'Hoàn tác', run: () => { const now = get('settings'); now.look = { ...now.look, dark: before.look?.dark || 'off' }; for (const [k, x] of Object.entries(now.looks || {})) x.dark = before.looks?.[k]?.dark || 'off'; save('settings'); render(); } });
  }
  const flipBtn = () => { const on = isDark(lookOf(section())); return h('button', { type: 'button', class: 'swatch flip', 'aria-label': on ? 'Đổi sang nền sáng' : 'Đổi sang nền tối', title: on ? 'Nền sáng' : 'Nền tối', onclick: flip }, art(on ? 'sun' : 'moon-stars', 'mini')); };

  let role = 'all';
  function open(sec) {
    const g = groupOf(sec), first = JSON.stringify(lookOf(sec)), pageName = g.pages.find(([id]) => id === sec)[1];
    draft = { sec, l: JSON.parse(first) };
    let saved = false;
    const show = () => { apply(sec); d.style.setProperty('--h', draft.l.hue ?? hueOf(sec)); };
    const set = (patch) => { Object.assign(draft.l, patch); show(); body.refresh(); };
    const setWall = (w) => set({ wall: w });
    const undoable = (msg, fn) => { const before = structuredClone(get('settings')); fn(get('settings')); save('settings'); saved = true; d.close(); toast(msg, { label: 'Hoàn tác', run: () => { db.settings = before; save('settings'); render(); } }); };
    const keepPage = () => undoable(`Đã lưu giao diện cho trang ${pageName}.`, (s) => { const { hue, ...l } = draft.l; (s.looks ??= {})[sec] = { ...l, paint: l.paint || {} }; if (hue != null) (s.hues ??= {})[sec] = hue; });
    const keepAll = () => undoable('Đã lưu cho tất cả trang.', (s) => { const { hue, ...l } = draft.l; s.look = l; delete s.looks; if (hue != null) s.hues = Object.fromEntries(Object.keys(SECTIONS).map((k) => [k, hue])); });
    const picker = (accept, run) => { const f = h('input', { type: 'file', accept, multiple: true, hidden: true, onchange: async () => { const fs = [...f.files]; f.value = ''; await run(fs); } }); return f; };
    const add = (key, u, max) => { const s = get('settings'); s[key] = [u, ...lib(key).filter((x) => x !== u)].slice(0, max); save('settings'); };
    const file = picker('image/*', async (fs) => { for (const f of fs) { const u = await uploadImage(f, SHARP); if (u) { add('photos', u, 24); setWall({ k: 'img', url: u }); } } });
    const stickFile = picker('image/*,.json', async (fs) => { let n = 0; for (const f of fs) { const u = /\.json$/i.test(f.name) ? await uploadLottie(f) : await uploadImage(f, 400); if (u) { add('stickers', u, 40); n++; } } if (n) set({ stick: draft.l.stick === 'icon' ? 'mine' : draft.l.stick, icons: draft.l.icons || 2 }); });
    const fontFile = picker('.ttf,.otf,.woff,.woff2', async (fs) => { const u = await uploadFont(fs[0]); if (u) set(role === 'all' ? { font: u, head: '', hand: '' } : { [role]: u }); });
    const range = (label, key, min, max, step, unit, fmt = (v) => v) => {
      const out = h('span', { class: 'num muted' }, `${fmt(draft.l[key])}${unit}`);
      return h('label', { class: 'look-range' }, h('span', {}, label), h('input', { type: 'range', min, max, step, value: draft.l[key], oninput: (e) => { draft.l[key] = Number(e.target.value); out.textContent = `${fmt(draft.l[key])}${unit}`; show(); } }), out);
    };
    const seg = (label, key, opts) => h('div', { class: 'look-row' }, h('span', {}, label), h('div', { class: 'pick wrap', role: 'group', 'aria-label': label }, opts.map(([v, t]) => h('button', { type: 'button', 'aria-pressed': String(draft.l[key] === v), onclick: () => set({ [key]: v }) }, t))));
    const part = (title, open_, ...kids) => { const el = h('details', { class: 'look-part', open: parts[title] ?? open_, ontoggle: () => { parts[title] = el.open; } }, h('summary', {}, title), h('div', { class: 'stack' }, ...kids)); return el; };
    /* Mục Màu từng phần: khung xem thử bấm được, phối tự động, và ô màu cho từng phần */
    let hot = '', base_ = null;
    const setPaint = (k, c, quiet) => { const mode = isDark(draft.l) ? 'night' : 'day', p = structuredClone(draft.l.paint || {}); if (k === null) delete p[mode]; else if (typeof k === 'object') p[mode] = { ...p[mode], ...k }; else if (c) (p[mode] ??= {})[k] = c; else { delete p[mode]?.[k]; if (mode === 'night') delete p.day?.[k]; }
      for (const m of ['day', 'night']) if (p[m] && !Object.keys(p[m]).length) delete p[m]; if (Object.keys(p).length) draft.l.paint = p; else delete draft.l.paint; show(); if (!quiet) body.refresh(); };
    function paintPart(l) {
      const dark = isDark(l), used = paintOf(l), own = (dark ? l.paint?.night : l.paint?.day) || {}, any = Object.keys(used).length;
      const demo = h('div', { class: 'pt-demo', role: 'group', 'aria-label': 'Xem thử, bấm vào phần muốn đổi màu', onclick: (e) => { const k = e.target.closest('[data-p]')?.dataset.p; if (!k) return; e.preventDefault(); hot = k; for (const li of list.children) li.classList.toggle('hot', li.dataset.k === k); const inp = list.querySelector(`[data-k=${k}] input`); inp.closest('li').scrollIntoView({ block: 'nearest' }); inp.focus({ preventScroll: true }); try { inp.showPicker(); } catch (x) { /* trình duyệt không cho mở sẵn bảng màu: ô màu đã được chọn */ } } },
        h('div', { class: 'pt-nav', 'data-p': 'nav' }, h('span', { class: 'pt-on', 'data-p': 'on' }, 'Hôm nay'), h('span', {}, 'Nhật ký'), h('span', {}, 'Tiền')),
        h('div', { class: 'pt-line' }, h('span', { class: 'pt-title', 'data-p': 'title' }, 'Tên trang'), h('div', { class: 'seg pt-seg', 'data-p': 'seg' }, h('span', {}, 'Tháng'), h('span', {}, 'Năm')), h('span', { class: 'pt-tools', 'data-p': 'tools' }, 'Tháng 12')),
        h('div', { class: 'pt-card', 'data-p': 'card' }, h('input', { type: 'text', readonly: true, tabindex: -1, placeholder: 'Ô nhập', 'aria-label': 'Ô nhập mẫu', 'data-p': 'field' }), h('span', { class: 'btn small primary', 'data-p': 'main' }, 'Nút chính'), h('span', { class: 'btn small', 'data-p': 'soft' }, 'Nút phụ'), h('input', { type: 'checkbox', checked: true, tabindex: -1, 'aria-label': 'Dấu tick mẫu', 'data-p': 'tick' }), h('div', { class: 'bar', 'data-p': 'bar' }, h('i', { style: { width: '62%' } }))));
      /* Phần chưa đặt màu: ô màu hiện màu đang thấy trong khung xem thử */
      const seen = (k) => { const el = k === 'box' ? d : demo.querySelector(`[data-p=${k}]`), c = getComputedStyle(k === 'bar' ? el.firstChild : el); return hexOf(k === 'title' ? c.color : c.backgroundColor); };
      const list = h('ul', { class: 'pt-list' }, PAINT.map(([k, name, note, kind]) => { const softened = own[k] && kind !== 'fill' && used[k] !== own[k].toLowerCase(), id = `pt-${k}`;
        const inp = h('input', { type: 'color', id, class: used[k] ? '' : 'off', value: own[k] || used[k] || '#ffffff', oninput: (e) => { setPaint(k, e.target.value, true); }, onchange: () => { hot = k; body.refresh(); } });
        if (!used[k]) requestAnimationFrame(() => { if (inp.isConnected && !own[k]) inp.value = seen(k); });
        return h('li', { 'data-k': k, class: hot === k ? 'hot' : '' }, inp, h('label', { for: id }, name, h('small', {}, softened ? (kind === 'text' || dark ? 'Đã chỉnh nhẹ để đọc rõ' : 'Đã làm nhạt để đọc rõ') : used[k] ? note : 'Theo màu trang')), used[k] ? iconBtn('close', `Bỏ màu riêng: ${name}`, () => setPaint(k)) : null); }));
      return part('Màu từng phần', true, h('p', { class: 'muted' }, `Bấm vào phần muốn đổi. ${dark ? 'Đang chỉnh cho nền tối.' : 'Nền tối tự lấy theo, muốn khác thì đổi sang Tối rồi chỉnh riêng.'}`), demo,
        h('div', { class: 'pt-auto' }, h('span', {}, 'Phối từ một màu'), h('input', { type: 'color', 'aria-label': 'Màu gốc để phối', value: base_ ??= hexOf(getComputedStyle(document.querySelector('.fab') || document.body).getPropertyValue('--accent')), oninput: (e) => { base_ = e.target.value; } }), h('div', { class: 'pick wrap', role: 'group', 'aria-label': 'Kiểu phối' }, Object.entries(MIXES).map(([v, [t]]) => h('button', { type: 'button', onclick: () => setPaint(harmony(base_, v, dark)) }, t)))),
        list, any ? h('div', { class: 'row' }, btn('Bỏ hết màu riêng', () => { delete draft.l.paint; set({}); }, { kind: 'small' })) : null);
    }
    const body = live(() => {
      const l = draft.l, w = l.wall, core = ({ hue, paint: q, ...x }) => (q && Object.keys(q).length ? { ...x, paint: q } : x), hue = l.hue ?? hueOf(sec);
      const wallBtn = (x, name, del) => h('span', { class: 'look-cell' }, h('button', { type: 'button', class: 'look-wall', 'aria-pressed': String(x.k === 'img' ? x.url === w.url : same(x, w)), 'aria-label': `Hình nền ${name}`, onclick: () => { if (x.k !== 'img' || x.url !== w.url) setWall(x); } },
        h('i', { style: { background: bgOf(x) || 'linear-gradient(120deg, oklch(0.93 0.05 var(--h)), oklch(0.87 0.09 var(--h)) 60%, oklch(0.88 0.08 calc(var(--h) + 40)))' } }), h('span', {}, name)), del);
      const themeBtn = (name, t, del) => { const x = { ...BASE, ...t }; return h('span', { class: 'look-cell' }, h('button', { type: 'button', class: `look-theme${x.dark === 'on' ? ' night' : ''}`, 'aria-pressed': String(same(core(x), core(l))), style: { background: bgOf(x.wall) && bgOf(x.wall) !== 'none' ? bgOf(x.wall) : 'var(--mid)' }, onclick: () => { const h_ = t.hue ?? l.hue; draft.l = { ...x }; if (h_ != null) draft.l.hue = h_; set({}); } },
        h('span', { style: { fontFamily: famOf(x.head || x.font), borderRadius: `${x.radius / 1.618}px`, '--op': `${x.solid}%` } }, name)), del); };
      const name = h('input', { type: 'text', placeholder: 'Đặt tên bộ này', 'aria-label': 'Tên bộ giao diện', maxlength: 24 });
      const mix = (patch) => setWall({ ...draft.l.wall, ...patch });
      return [
        part('Sáng, tối và nền màu', true, seg('Chế độ', 'dark', [['off', 'Sáng'], ['on', 'Tối'], ['auto', 'Theo máy']]),
          w.k === 'img' ? null : range('Độ đậm màu nền', 'tone', 0, 100, 5, '%'),
          h('div', { class: 'look-row' }, h('span', {}, 'Nền tự pha'), w.k === 'mix' ? [w.c.map((c, i) => h('input', { type: 'color', class: 'cz-color', 'aria-label': `Màu nền ${i + 1}`, value: c, oninput: (e) => { w.c[i] = e.target.value; show(); }, onchange: () => body.refresh() })),
            w.c.length < 3 ? btn('Thêm màu', () => mix({ c: [...w.c, '#ffffff'] }), { ico: 'plus', kind: 'small' }) : btn('Bớt màu', () => mix({ c: w.c.slice(0, 2) }), { kind: 'small' })] : btn('Tự pha màu', () => setWall(structuredClone(lastMix || MIX)), { ico: 'plus', kind: 'small' })),
          w.k === 'mix' ? [h('div', { class: 'look-row' }, h('span', {}, 'Kiểu đổ màu'), h('div', { class: 'pick wrap', role: 'group', 'aria-label': 'Kiểu đổ màu' }, [['line', 'Dải thẳng'], ['blend', 'Loang mềm']].map(([v, t]) => h('button', { type: 'button', 'aria-pressed': String((w.s || 'line') === v), onclick: () => mix({ s: v }) }, t)))),
            w.s === 'blend' ? null : h('label', { class: 'look-range' }, h('span', {}, 'Hướng'), h('input', { type: 'range', min: 0, max: 345, step: 15, value: w.a, oninput: (e) => { w.a = Number(e.target.value); e.target.nextSibling.textContent = `${w.a}°`; show(); } }), h('span', { class: 'num muted' }, `${w.a}°`)), btn('Bỏ nền tự pha', () => { lastMix = structuredClone(w); setWall({ k: 'mesh' }); }, { kind: 'small' })] : null),
        paintPart(l),
        part('Bộ giao diện', true, h('div', { class: 'look-themes' }, lib('themes').map((t) => themeBtn(t.name, t.look, x_(`Xoá bộ ${t.name}`, () => { dropItem('themes', (z) => z.id === t.id); body.refresh(); }))), Object.entries(THEMES).map(([n, t]) => themeBtn(n, t))),
          h('form', { class: 'look-name', onsubmit: (e) => { e.preventDefault(); const n = name.value.trim(); if (!n) { name.focus(); return; } const s = get('settings'); (s.themes ??= []).unshift({ id: uid(), name: n, look: structuredClone(draft.l) }); save('settings'); body.refresh(); } }, name, h('button', { type: 'submit', class: 'btn small' }, 'Lưu thành bộ của tôi'))),
        part('Hình nền', true, h('div', { class: 'look-walls' }, h('button', { type: 'button', class: 'look-wall look-add', onclick: () => file.click() }, h('i', {}, icon('image')), h('span', {}, 'Ảnh của bạn')),
          lib('photos').map((u, i) => wallBtn({ k: 'img', url: u }, `Ảnh ${i + 1}`, x_(`Xoá ảnh ${i + 1}`, () => { dropItem('photos', (z) => z === u); if (w.url === u) setWall({ k: 'mesh' }); else body.refresh(); }))), Object.entries(WALLS).map(([k, [n]]) => wallBtn({ k }, n))),
          w.k === 'img' && [h('div', { class: 'look-row' }, h('span', {}, 'Cách hiện ảnh'), h('div', { class: 'pick wrap', role: 'group', 'aria-label': 'Cách hiện ảnh' }, [['', 'Tự canh'], ['cover', 'Phủ kín'], ['whole', 'Trọn ảnh']].map(([v, t]) => h('button', { type: 'button', 'aria-pressed': String((w.x != null ? 'cover' : w.fit || '') === v), onclick: () => setWall({ k: 'img', url: w.url, ...(v && { fit: v }) }) }, t))),
              btn('Chỉnh khung ảnh', () => Fit.adjust(w.url, innerWidth / innerHeight, w.x == null ? null : w, (p) => setWall({ k: 'img', url: w.url, ...(p ? { fit: 'cover', ...p } : {}) }), { zoom: true }), { ico: 'image', kind: 'small' })), range('Phủ nhạt ảnh', 'wash', 0, 85, 5, '%'), range('Làm mờ ảnh', 'blur', 0, 30, 2, 'px')]),
        part('Sticker và hạt bay', true, seg('Độ rõ sticker', 'icons', [[0, 'Tắt'], [1, 'Nhẹ'], [2, 'Vừa'], [3, 'Rõ']]), seg('Màu', 'tint', [['white', 'Trắng doodle'], ['color', 'Theo màu trang']]), range('Cỡ sticker', 'size', 0.6, 2.4, 0.1, '%', (v) => Math.round(v * 100)),
          lib('stickers').length ? seg('Dùng', 'stick', [['icon', 'Có sẵn'], ['mine', 'Của tôi'], ['mix', 'Trộn cả hai']]) : null,
          h('div', { class: 'look-sticks' }, h('button', { type: 'button', class: 'look-stick add', onclick: () => stickFile.click() }, icon('plus'), h('small', {}, 'Thêm sticker')), lib('stickers').map((u) => h('span', { class: 'look-cell look-stick' }, Motion.sticker(u), x_('Xoá sticker này', () => { dropItem('stickers', (z) => z === u); set(lib('stickers').length ? {} : { stick: 'icon' }); })))),
          h('p', { class: 'muted' }, 'Nhận PNG nền trong, WEBP, GIF động và Lottie (.json).'), seg('Hạt bay', 'fx', [['', 'Tắt'], ...Object.entries(Motion.FX).map(([k, [t]]) => [k, t])])),
        part('Thẻ, màu, chuyển động', false, range('Thẻ đặc hay trong', 'solid', 40, 100, 5, '%'), range('Bo góc', 'radius', 4, 32, 2, 'px'),
          seg('Chuyển động', 'motion', [['on', 'Sống động'], ['soft', 'Nhẹ'], ['off', 'Tắt'], ['auto', 'Theo máy']]), reduced.matches ? h('p', { class: 'muted' }, 'Máy bạn đang tắt hiệu ứng trong Windows. Planner vẫn chạy hiệu ứng, trừ khi chọn Tắt hoặc Theo máy.') : null,
          h('div', { class: 'look-hues' }, Object.entries(HUES).map(([n, v]) => h('button', { type: 'button', style: { '--h': v }, title: n, 'aria-label': `Màu ${n}`, 'aria-pressed': String(Math.round(hue) === v), onclick: () => set({ hue: v }) })))),
        part('Font', false, h('div', { class: 'look-themes' }, PAIRS.map(([n, head, font, hand]) => h('button', { type: 'button', class: 'look-font', 'aria-pressed': String(l.head === head && l.font === font && l.hand === hand), onclick: () => set({ head, font, hand }) }, h('b', { style: { fontFamily: famOf(head) } }, n), h('small', {}, `${FONTS[head][0]}${font === head ? '' : ` + ${FONTS[font][0]}`}`)))),
          h('div', { class: 'pick wrap', role: 'group', 'aria-label': 'Đổi font cho' }, [['all', 'Cả trang'], ['head', 'Tiêu đề'], ['font', 'Nội dung'], ['hand', 'Nhật ký']].map(([v, t]) => h('button', { type: 'button', 'aria-pressed': String(role === v), onclick: () => { role = v; body.refresh(); } }, t))),
          h('div', { class: 'look-fonts' }, [...mine().map((f) => [f.url, f.name, 1]), ...Object.entries(FONTS).map(([k, [t]]) => [k, t])].map(([k, t, own]) => { const on = role === 'all' ? l.font === k && !l.head && !l.hand : (l[role] || l.font) === k;
            return h('span', { class: 'look-cell' }, h('button', { type: 'button', class: 'look-font', 'aria-pressed': String(on), onclick: () => set(role === 'all' ? { font: k, head: '', hand: '' } : { [role]: k }) }, h('b', { style: { fontFamily: famOf(k) } }, 'Nhật ký'), h('small', {}, t)),
              own ? x_(`Xoá font ${t}`, () => { dropItem('fonts', (z) => z.url === k); set(Object.fromEntries(['font', 'head', 'hand'].filter((r) => l[r] === k).map((r) => [r, r === 'font' ? 'inter' : '']))); }) : null); }),
          h('button', { type: 'button', class: 'look-font', onclick: () => fontFile.click() }, h('b', {}, '+ Font'), h('small', {}, 'File .ttf, .otf, .woff2')))),
        h('div', { class: 'row' }, btn('Dọn ảnh và file thừa', () => { d.close(); Storage_.open(); }, { ico: 'trash', kind: 'small' }), btn('Về mặc định', () => { draft.l = structuredClone(BASE); set({}); }, { kind: 'small' })),
      ];
    }, 'stack look');
    const d = dialog(`Giao diện: ${pageName}`, body, file, fontFile, stickFile, h('footer', { class: 'look-foot' }, h('span', { class: 'muted' }, 'Đang xem thử. Lưu cho:'), btn('Tất cả trang', keepAll), btn('Chỉ trang này', keepPage, { kind: 'primary' })));
    d.classList.add('look-dialog');
    d.addEventListener('close', () => { const l = draft.l, changed = JSON.stringify(l) !== first; draft = null; render(); if (saved || !changed) return;
      toast('Chưa lưu nên đã trả về giao diện cũ.', { label: 'Lưu cho trang này', run: () => { const { hue, ...x } = l, s = get('settings'); (s.looks ??= {})[sec] = { ...x, paint: x.paint || {} }; if (hue != null) (s.hues ??= {})[sec] = hue; save('settings'); render(); } }); });
  }
  const parts = {};
  let lastMix = null;
  for (const q of ['(prefers-color-scheme: dark)', '(prefers-reduced-motion: reduce)']) matchMedia(q).addEventListener('change', () => { if (!drawn) return; apply(section()); document.querySelector('.flip')?.replaceWith(flipBtn()); });
  return { apply, open, flip, flipBtn };
})();

async function uploadLottie(file) {
  try { const j = JSON.parse(await file.text()); if (!Array.isArray(j.layers) || !j.w) throw new Error();
    const r = await fetch('/api/upload', { method: 'POST', body: file }), k = await r.json(); if (!r.ok) throw new Error(k.error); return k.url;
  } catch { toast('File này không phải Lottie. Trên LottieFiles, chọn tải dạng Lottie JSON.'); return null; }
}

/* ---------- Dọn dẹp: mọi ảnh, font, sticker đã tải lên ---------- */
const Storage_ = (() => {
  const mb = (n) => (n > 1e6 ? `${(n / 1048576).toLocaleString('vi-VN', { maximumFractionDigits: 1 })} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);
  const PLACE = { month: 'Nhật ký', settings: 'Giao diện', vision: 'Vision Board', quest: 'Side Quest', top: 'Top of the Year', content: 'Content', goals: 'Goals', money: 'Tiền', profile: 'Hồ sơ' };
  const usedIn = (u) => Object.keys(db).filter((k) => JSON.stringify(db[k] ?? null).includes(u));
  /* Gỡ mọi chỗ trỏ tới file đã xoá */
  function scrub(x, u) {
    if (Array.isArray(x)) { for (let i = x.length - 1; i >= 0; i--) if (x[i] === u || (isObj(x[i]) && x[i].url === u)) x.splice(i, 1); else if (isObj(x[i])) scrub(x[i], u); return; }
    for (const [k, v] of Object.entries(x)) if (v === u) delete x[k]; else if (isObj(v)) { if (v.k === 'img' && v.url === u) x[k] = { k: 'mesh' }; else scrub(v, u); }
  }
  async function open() {
    let files;
    try { const r = await fetch('/api/uploads'); if (!r.ok) throw new Error(); files = (await r.json()).files; } catch { toast('Chưa đọc được danh sách file. Mở lại start-planner.bat rồi thử lại.'); return; }
    const picked = new Set(), rows = files.map((f) => ({ ...f, url: `/uploads/${f.name}`, at: usedIn(`/uploads/${f.name}`) })).sort((a, b) => b.size - a.size), spare = (f) => !f.at.length && Date.now() - f.time > 6e5;
    const remove = async () => {
      const list = rows.filter((f) => picked.has(f.name)), used = list.filter((f) => f.at.length).length;
      const c = dialog('Xoá hẳn các file này?', h('p', {}, `${list.length} file, ${mb(sum(list.map((f) => f.size)))}. ${used ? `${used} file đang được dùng, ảnh ở các chỗ đó cũng mất. ` : ''}Không lấy lại được.`), h('footer', {}, btn('Huỷ', () => c.close()), btn('Xoá hẳn', async () => {
        c.close(); let gone = 0;
        for (const f of list) { try { const r = await fetch(`/api/uploads/${f.name}`, { method: 'DELETE' }); if (!r.ok) continue; gone += f.size; f.at.forEach((k) => { scrub(db[k], f.url); save(k); }); Fit.forget(f.url); rows.splice(rows.indexOf(f), 1); picked.delete(f.name); } catch { break; } }
        body.refresh(); render(); toast(`Đã xoá, nhẹ bớt ${mb(gone)}.`);
      }, { kind: 'primary' })));
    };
    const body = live(() => { const free = rows.filter(spare);
      return [h('p', {}, h('b', {}, mb(sum(rows.map((f) => f.size)))), ` trong ${rows.length} file. `, free.length ? `${free.length} file không còn dùng ở đâu (${mb(sum(free.map((f) => f.size)))}).` : 'Không có file thừa.'),
        h('div', { class: 'row' }, free.length ? btn('Chọn hết file thừa', () => { free.forEach((f) => picked.add(f.name)); body.refresh(); }, { kind: 'small' }) : null, picked.size ? btn(`Xoá ${picked.size} file đã chọn`, remove, { ico: 'trash', kind: 'small m-del' }) : null),
        rows.length ? h('div', { class: 'sto-grid' }, rows.map((f) => { const pic = /\.(png|jpg|webp|gif)$/.test(f.name); return h('button', { type: 'button', class: 'sto', 'aria-pressed': String(picked.has(f.name)), onclick: () => { if (!picked.delete(f.name)) picked.add(f.name); body.refresh(); } }, pic ? h('img', { src: f.url, alt: '', loading: 'lazy' }) : h('i', {}, f.name.endsWith('.json') ? '🎞️' : 'Aa'), h('b', { class: 'num' }, mb(f.size)), h('small', {}, f.at.length ? [...new Set(f.at.map((k) => PLACE[k.split('/')[0]] || 'Đang dùng'))].join(', ') : 'Không dùng')); })) : null]; }, 'stack');
    dialog('Dọn dẹp', body).classList.add('look-dialog');
  }
  return { open };
})();
