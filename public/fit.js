/* Tự canh ảnh cho vừa khung: tìm phần đáng xem nhất (người, vật nổi bật) rồi giữ phần đó trong khung, dù khung ngang hay dọc.
   Vị trí chỉnh tay lưu ở settings.fit[tên file] = {x, y, z}: x, y là tâm nhìn (0 tới 1), z là độ phóng. Ảnh nền giữ vị trí riêng trong wall. */
'use strict';
const Fit = (() => {
  const UP = '/uploads/', maps = new Map(), inFrame = new WeakMap();
  const saved = (url) => peek('settings')?.fit?.[url.slice(UP.length)];
  const keep = (url, v) => { const s = get('settings'); if (v) (s.fit ??= {})[url.slice(UP.length)] = v; else if (s.fit) delete s.fit[url.slice(UP.length)]; save('settings'); };

  /* Chấm từng điểm của bản thu nhỏ: màu da nặng nhất, rồi nét chi tiết, rồi màu đậm. Gộp thành tổng theo cột và theo hàng */
  function read(img) {
    const url = img.getAttribute('src'); if (maps.has(url)) return maps.get(url);
    const k = 96 / Math.max(img.naturalWidth, img.naturalHeight), w = Math.max(4, Math.round(img.naturalWidth * k)), n = Math.max(4, Math.round(img.naturalHeight * k)), c = h('canvas'); c.width = w; c.height = n;
    const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0, w, n);
    const p = g.getImageData(0, 0, w, n).data, lum = (x, y) => { const i = (clamp(y, 0, n - 1) * w + clamp(x, 0, w - 1)) * 4; return p[i] * 0.3 + p[i + 1] * 0.59 + p[i + 2] * 0.11; }, cols = new Float64Array(w), rows = new Float64Array(n);
    for (let y = 0; y < n; y++) for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4, [r, v, b] = [p[i], p[i + 1], p[i + 2]], l = lum(x, y), hi = Math.max(r, v, b), sat = hi ? (hi - Math.min(r, v, b)) / hi : 0;
      const edge = Math.min(1, Math.abs(4 * l - lum(x - 1, y) - lum(x + 1, y) - lum(x, y - 1) - lum(x, y + 1)) / 90), len = Math.hypot(r, v, b) || 1, skin = l > 50 && l < 245 && r > v && v > b && sat < 0.62 ? Math.max(0, 1 - Math.hypot(r / len - 0.78, v / len - 0.5, b / len - 0.38) * 6) : 0;
      const s = (0.02 + edge + skin * 0.9 + (l > 40 && l < 235 ? sat * 0.25 : 0)) * (p[i + 3] / 255); cols[x] += s; rows[y] += s;
    }
    const m = { cols, rows, ratio: img.naturalWidth / img.naturalHeight }; maps.set(url, m); return m;
  }
  /* Trượt một cửa sổ dài bằng phần thấy được; phần ở giữa cửa sổ được tính nặng hơn. Ngang điểm thì chọn gần giữa; theo chiều dọc thì hơi cao hơn giữa, vì mặt người thường ở phần trên */
  function slide(xs, part, home = 0.5) {
    const n = xs.length, len = Math.max(1, Math.min(n, part * n)), total = sum([...xs]) || 1; let best = 0.5, top = -1;
    for (let at = 0; at <= n - len + 0.01; at += 0.5) {
      let s = 0; for (let i = Math.floor(at); i < Math.min(n, at + len); i++) { const u = Math.abs((i + 0.5 - at) / len * 2 - 1); if (u <= 1) s += xs[i] * (1 - u * u * 0.6); }
      const mid = (at + len / 2) / n; s = s / total - Math.abs(mid - home) * (home < 0.5 ? 0.3 : 0.06); if (s > top) { top = s; best = mid; }
    }
    return best;
  }
  const auto = (img, box) => { const m = read(img), k = m.ratio / box; return k > 1 ? { x: slide(m.cols, 1 / k), y: 0.5, z: 1 } : { x: 0.5, y: slide(m.rows, k, 0.36), z: 1 }; };
  const seen = (img, box) => { const k = img.naturalWidth / img.naturalHeight / box; return Math.min(k, 1 / k); };

  /* Đặt ảnh vào khung theo px, luôn phủ kín khung */
  function place(img, W, H, v) {
    const s = Math.max(W / img.naturalWidth, H / img.naturalHeight) * (v.z || 1), w = img.naturalWidth * s, n = img.naturalHeight * s;
    Object.assign(img.style, { position: 'absolute', maxWidth: 'none', maxHeight: 'none', width: `${w}px`, height: `${n}px`, left: `${clamp(W / 2 - v.x * w, W - w, 0)}px`, top: `${clamp(H / 2 - v.y * n, H - n, 0)}px`, maskImage: '' });
    return [w, n];
  }
  /* Ảnh trong thẻ: chỉ đổi object-position. Ảnh trong khung (bìa, nền): đặt bằng place */
  function draw(img) {
    if (!img.isConnected || !img.naturalWidth) return;
    const f = inFrame.get(img);
    if (f) { const W = f.box.clientWidth, H = f.box.clientHeight; if (W && H) f.run(img, W, H); return; }
    const W = img.clientWidth, H = img.clientHeight; if (!W || !H || getComputedStyle(img).objectFit !== 'cover') return;
    const v = saved(img.getAttribute('src')) || auto(img, W / H), s = Math.max(W / img.naturalWidth, H / img.naturalHeight), at = (c, size, box) => (size - box < 1 ? 50 : clamp((c * size - box / 2) / (size - box), 0, 1) * 100);
    img.style.objectPosition = `${at(v.x, img.naturalWidth * s, W)}% ${at(v.y, img.naturalHeight * s, H)}%`;
  }
  const watch = new ResizeObserver((es) => es.forEach((e) => { const t = e.target; if (t.tagName === 'IMG') draw(t); else t.querySelectorAll('img').forEach((i) => inFrame.has(i) && draw(i)); }));
  document.addEventListener('load', (e) => { const t = e.target; if (t?.tagName !== 'IMG' || !t.getAttribute('src')?.startsWith(UP)) return; draw(t); watch.observe(inFrame.get(t)?.box || t); }, true);

  /* Khung ảnh bìa */
  function cover(url) { const img = h('img', { alt: '', draggable: 'false' }), box = h('div', { class: 'fit-box' }, img); inFrame.set(img, { box, run: (i, W, H) => place(i, W, H, saved(url) || auto(i, W / H)) }); img.src = url; return box; }
  /* Hình nền. Tự động: ảnh dọc trên màn hình ngang mà phủ kín thì mất hơn nửa ảnh, nên hiện trọn ảnh trên chính nó đã làm mờ */
  function wall(w, blur) {
    const img = h('img', { alt: '' }), back = h('img', { alt: '', class: 'fit-back' }), box = h('div', { class: 'wall fit-box', style: { inset: blur ? '-40px' : '0', filter: blur ? `blur(${blur}px)` : '' } }, back, img);
    inFrame.set(img, { box, run: (i, W, H) => {
      const whole = w.fit === 'whole' || (w.fit !== 'cover' && w.x == null && W > H && seen(i, W / H) < 0.46 && i.naturalWidth < i.naturalHeight);
      box.classList.toggle('whole', whole); if (whole) { if (!back.src) back.src = w.url; const k = Math.min(W / i.naturalWidth, H / i.naturalHeight), a = i.naturalWidth * k, b = i.naturalHeight * k; i.removeAttribute('style'); Object.assign(i.style, { width: `${a}px`, height: `${b}px`, left: `${(W - a) / 2}px`, top: `${(H - b) / 2}px`, maskImage: `linear-gradient(${W - a > H - b ? 90 : 180}deg, transparent, #000 9%, #000 91%, transparent)` }); } else place(i, W, H, w.x == null ? auto(i, W / H) : w); } });
    img.src = w.url; return box;
  }

  /* Hộp chỉnh khung: kéo ảnh, phóng to, hoặc để tự động. done(null) nghĩa là tự động */
  function adjust(url, ratio, now, done, { zoom = false } = {}) {
    const img = h('img', { alt: 'Kéo để chọn phần muốn thấy', draggable: 'false' }), box = h('div', { class: 'fit-box fit-edit', tabindex: 0, 'aria-label': 'Kéo ảnh, hoặc dùng phím mũi tên', style: { aspectRatio: String(ratio), maxWidth: `min(100%, calc(56dvh * ${ratio}))` } }, img);
    let v = null, free = !now, size = [1, 1];
    const slider = h('input', { type: 'range', min: 1, max: 3, step: 0.05, value: now?.z || 1, 'aria-label': 'Phóng to', oninput: () => { free = false; v.z = Number(slider.value); show(); } });
    const show = () => { const W = box.clientWidth, H = box.clientHeight; if (!img.naturalWidth || !W) return; v ??= now ? { z: 1, ...now } : auto(img, W / H); size = place(img, W, H, v); v.x = clamp(v.x, W / 2 / size[0], 1 - W / 2 / size[0]); v.y = clamp(v.y, H / 2 / size[1], 1 - H / 2 / size[1]); };
    const move = (dx, dy) => { free = false; v.x -= dx / size[0]; v.y -= dy / size[1]; show(); };
    let last = null;
    box.addEventListener('pointerdown', (e) => { if (!v) return; last = [e.clientX, e.clientY]; box.setPointerCapture(e.pointerId); });
    box.addEventListener('pointermove', (e) => { if (!last) return; move(e.clientX - last[0], e.clientY - last[1]); last = [e.clientX, e.clientY]; });
    for (const n of ['pointerup', 'pointercancel']) box.addEventListener(n, () => { last = null; });
    box.addEventListener('keydown', (e) => { const k = { ArrowLeft: [12, 0], ArrowRight: [-12, 0], ArrowUp: [0, 12], ArrowDown: [0, -12] }[e.key]; if (k && v) { e.preventDefault(); move(...k); } });
    inFrame.set(img, { box, run: show });
    const round = (n) => Math.round(n * 1000) / 1000;
    const d = dialog('Chỉnh khung ảnh', box, h('p', { class: 'muted' }, 'Kéo ảnh để chọn phần muốn thấy.'), zoom ? h('label', { class: 'look-range' }, h('span', {}, 'Phóng to'), slider) : null,
      h('footer', {}, btn('Tự động', () => { free = true; now = v = null; slider.value = 1; show(); }), btn('Lưu', () => { d.close(); if (v || free) done(free ? null : { x: round(v.x), y: round(v.y), z: v.z || 1 }); }, { kind: 'primary' })));
    d.classList.add('fit-dialog'); img.src = url;
  }
  /* Chỉnh một ảnh dùng trong thẻ hoặc bìa, lưu luôn */
  const edit = (url, ratio, opt) => adjust(url, ratio, saved(url), (v) => { keep(url, v); document.querySelectorAll(`img[src^="${UP}"]`).forEach(draw); }, opt);
  return { cover, wall, adjust, edit, auto, forget: (url) => { const s = peek('settings'); if (s?.fit) delete s.fit[url.slice(UP.length)]; } };
})();
