/* Chuyển động nền: sticker trôi theo chuột, hạt bay, thẻ nghiêng, số chạy lên, khung hiện dần. Mức đặt ở Giao diện, mục Chuyển động */
'use strict';
const Motion = (() => {
  const on = () => document.body.dataset.motion === 'on', some = () => document.body.dataset.motion !== 'off';
  const TILT = '.home-panel:not(.home-diary), .m-wallet, .m-pot, .m-tip, .look-theme, .t-kind, .lu-card, .tarot-card';
  let tilted = null, last = null, frame = 0;
  const flat = () => { if (tilted) { tilted.style.transform = ''; tilted = null; } };
  function move() {
    frame = 0;
    const e = last, x = e.clientX / innerWidth - 0.5, y = e.clientY / innerHeight - 0.5;
    document.querySelectorAll('#scene .layer').forEach((l, i) => { const k = i ? 46 : 20; l.style.transform = `translate(${-x * k}px, ${-y * k}px)`; });
    const t = e.target.closest?.(TILT);
    if (t !== tilted) flat();
    if (!t || t.contains(document.activeElement) && document.activeElement.matches('input, textarea')) return;
    const r = t.getBoundingClientRect(), a = (e.clientX - r.left) / r.width - 0.5, b = (e.clientY - r.top) / r.height - 0.5, k = Math.min(7, 1600 / r.width);
    tilted = t; t.classList.add('tilt'); t.style.transform = `perspective(900px) rotateX(${-b * k}deg) rotateY(${a * k}deg) translateY(-3px)`;
  }
  function wire() {
    addEventListener('pointermove', (e) => { if (!on() || e.pointerType === 'touch') return; last = e; frame ||= requestAnimationFrame(move); }, { passive: true });
    document.documentElement.addEventListener('pointerleave', flat);
    addEventListener('pointerdown', (e) => { const b = e.target.closest?.('.btn, .ibtn, .m-cat, .tabs a, .seg a, .pick button, .dy-smile, .dy-mood'); if (b && some()) b.animate([{ scale: 1 }, { scale: 0.9 }, { scale: 1.05 }, { scale: 1 }], { duration: 340, easing: 'ease-out' }); }, { passive: true });
    addEventListener('change', (e) => { if (on() && e.target.matches?.('input[type=checkbox]') && e.target.checked) burst(e.target, ['✨', '⭐', '🌟', '💫'][Math.floor(Math.random() * 4)]); });
  }
  /* Số tiền, số đếm chạy từ 0 lên */
  function count(el) {
    const m = /^([−-]?)(\d{1,3}(?:\.\d{3})*|\d+)( đ)?$/.exec(el.textContent.trim());
    if (!m || el.children.length) return;
    const text = el.textContent, end = Number(m[2].replace(/\./g, '')), t0 = performance.now();
    if (end < 3) return;
    const step = (t) => { const k = Math.min(1, (t - t0) / 800); if (!el.isConnected) return; el.textContent = k < 1 ? `${m[1]}${Math.round(end * (1 - (1 - k) ** 4)).toLocaleString('vi-VN')}${m[3] || ''}` : text; if (k < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  }
  let eye = null;
  function enter(page) {
    eye?.disconnect();
    if (!some()) return;
    let n = 0;
    eye = new IntersectionObserver((xs) => { for (const x of xs) { if (!x.isIntersecting) continue; eye.unobserve(x.target); const soft = !on();
      x.target.animate([{ opacity: 0, transform: soft ? 'none' : 'translateY(34px) scale(.96)' }, { opacity: 1, transform: 'none' }], { duration: soft ? 260 : 620, delay: soft ? 0 : Math.min(n++, 9) * 55, easing: 'cubic-bezier(.2, 1, .3, 1)', fill: 'backwards' }); } setTimeout(() => { n = 0; }, 300); }, { rootMargin: '0px 0px -4% 0px' });
    page.querySelectorAll('.card, .home-panel, .month-day, .goals-card, .d-months li, .lu-year').forEach((el) => { if (!el.parentElement.closest('.card, .home-panel')) eye.observe(el); });
    if (on()) page.querySelectorAll('.m-big, .home-big, .m-flow strong, .m-wallet strong, .m-worth strong, .dy-stats strong, .rv-stats strong').forEach(count);
  }

  /* ---------- Hạt bay trên nền ---------- */
  const FX = { glow: ['Đốm sáng', ''], petal: ['Cánh hoa', '🌸'], leaf: ['Lá rơi', '🍃'], snow: ['Tuyết', '❄️'], heart: ['Tim', '💗'], bubble: ['Bong bóng', 'o'], star: ['Lấp lánh', '✨'] };
  let run = 0;
  function particles(box, kind) {
    const me = ++run;
    if (!FX[kind]) return;
    const c = h('canvas', { class: 'fx' }), g = c.getContext('2d'), dpr = Math.min(2, devicePixelRatio || 1), n = innerWidth < 700 ? 14 : 26, up = kind === 'glow' || kind === 'bubble' || kind === 'heart';
    box.append(c);
    const stamp = h('canvas'); stamp.width = stamp.height = 64; const s = stamp.getContext('2d');
    if (kind === 'glow') { const r = s.createRadialGradient(32, 32, 0, 32, 32, 30); r.addColorStop(0, 'rgba(255,255,255,.95)'); r.addColorStop(0.35, 'rgba(255,255,255,.5)'); r.addColorStop(1, 'rgba(255,255,255,0)'); s.fillStyle = r; s.fillRect(0, 0, 64, 64); }
    else if (kind === 'bubble') { s.strokeStyle = 'rgba(255,255,255,.9)'; s.lineWidth = 2.5; s.beginPath(); s.arc(32, 32, 27, 0, 7); s.stroke(); s.fillStyle = 'rgba(255,255,255,.2)'; s.fill(); s.beginPath(); s.arc(22, 22, 5, 0, 7); s.fillStyle = 'rgba(255,255,255,.9)'; s.fill(); }
    else { s.font = '46px "Segoe UI Emoji", "Apple Color Emoji", "Noto Color Emoji", sans-serif'; s.textAlign = 'center'; s.textBaseline = 'middle'; s.fillText(FX[kind][1], 32, 35); }
    const R = Math.random, ps = Array.from({ length: n }, () => ({ x: R(), y: R(), v: 0.012 + R() * 0.026, w: R() * 7, z: 10 + R() * 20, a: 0.35 + R() * 0.6, r: (R() - 0.5) * 1.4 }));
    let W, H, old = 0;
    const tick = (t) => {
      if (me !== run || !c.isConnected) return;
      requestAnimationFrame(tick);
      if (document.hidden || t - old < 32) return;
      const dt = Math.min(0.1, (t - old) / 1000); old = t;
      if (W !== innerWidth || H !== innerHeight) { W = innerWidth; H = innerHeight; c.width = W * dpr; c.height = H * dpr; }
      g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
      for (const p of ps) {
        p.y += (up ? -p.v : p.v) * dt; if (p.y > 1.06) { p.y = -0.06; p.x = R(); } if (p.y < -0.06) { p.y = 1.06; p.x = R(); }
        const x = (p.x + Math.sin(t / 2600 + p.w) * 0.02) * W, tw = kind === 'star' || kind === 'glow' ? 0.55 + 0.45 * Math.sin(t / 700 + p.w * 3) : 1;
        g.globalAlpha = p.a * tw; g.save(); g.translate(x, p.y * H); if (!up) g.rotate(t / 1500 * p.r + p.w); g.drawImage(stamp, -p.z / 2, -p.z / 2, p.z, p.z); g.restore();
      }
    };
    requestAnimationFrame(tick);
  }
  /* Sticker động Lottie (.json): thư viện chỉ tải khi có dùng */
  let lib = null;
  const lottieLib = () => (lib ??= new Promise((ok, no) => { const s = h('script', { src: '/vendor/lottie_light.min.js', onload: () => ok(window.lottie), onerror: no }); document.head.append(s); }));
  function sticker(u, cls = '', style = '') {
    if (!u.endsWith('.json')) return h('img', { src: u, alt: '', class: cls, style });
    const el = h('span', { class: cls, style });
    Promise.all([lottieLib(), fetch(u).then((r) => r.json())]).then(([l, animationData]) => { if (el.isConnected) l.loadAnimation({ container: el, renderer: 'svg', loop: true, autoplay: some(), animationData }); }).catch(() => {});
    return el;
  }
  return { on, wire, enter, particles, sticker, FX };
})();
