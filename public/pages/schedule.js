/* Lịch theo giờ: cùng một danh sách việc với New Month Things (month/Y-M), chỉ thêm giờ bắt đầu `at` và độ dài `len` tính bằng phút.
   Kéo việc để đổi giờ, đổi ngày; kéo mép dưới để đổi độ dài; kéo lên hàng trên cùng để bỏ giờ. Màn hình cảm ứng thì chạm để mở hộp sửa. */
'use strict';
{
  const DAY = 1440, SNAP = 15, BIG = 48, DAWN = 6;              // BIG: chiều cao một giờ khi phóng to, px. DAWN: giờ đầu tiên hiện ra
  const KEEP = 'planner-cal', ZOOM = 'planner-cal-zoom', OFF = 'planner-cal-off', WD = ['CN', 'Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7'];
  const shift = (p, n) => { const t = new Date(p.y, p.m - 1, p.d + n); return { y: t.getFullYear(), m: t.getMonth() + 1, d: t.getDate() }; };
  const snap = (min, step = SNAP) => Math.round(min / step) * step;
  const same = (a, b) => iso(a.y, a.m, a.d) === iso(b.y, b.m, b.d);
  const nowMin = () => { const t = new Date(); return t.getHours() * 60 + t.getMinutes(); };
  let picked = null, view = localStorage.getItem(KEEP), stopDrag = null, big = localStorage.getItem(ZOOM) === '1', hour = BIG, high = 600, seen = '', refit = null;
  const muted = new Set(JSON.parse(localStorage.getItem(OFF) || '[]'));      // các lịch đang ẩn trên máy này
  addEventListener('resize', () => section() === 'schedule' && refit?.());

  /* Việc trùng giờ thì chia cột: mỗi cụm chồng nhau có số cột riêng */
  function lanes(items, least) {
    const xs = [...items].sort((a, b) => a.at - b.at || (b.len || 60) - (a.len || 60)), out = new Map();
    let group = [], ends = [], until = -1;
    const close = () => { group.forEach((t) => { out.get(t).of = ends.length; }); group = []; ends = []; };
    for (const t of xs) {
      if (t.at >= until) close();
      const end = t.at + Math.max(t.len || 60, least);
      let i = ends.findIndex((e) => e <= t.at); if (i < 0) i = ends.length;
      ends[i] = end; out.set(t, { i, of: 1 }); group.push(t); until = Math.max(until, end);
    }
    close();
    return out;
  }

  PAGES.schedule = () => {
    stopDrag?.();
    const now = today(), cur = picked || now;                   // chưa chọn ngày thì luôn theo hôm nay, kể cả khi qua nửa đêm
    const wide = view ? view === 'week' : innerWidth > 820;
    const days = wide ? Array.from({ length: 7 }, (_, i) => shift(cur, i - (dow(cur.y, cur.m, cur.d) + 6) % 7)) : [cur];
    const show = (p) => { picked = p && !same(p, now) ? p : null; render(); };
    const setView = (v) => { view = v; localStorage.setItem(KEEP, v); render(); };
    const setBig = (v) => { big = v; localStorage.setItem(ZOOM, v ? '1' : '0'); render(); };
    const cols = [];
    let quiet = false;                                          // vừa kéo xong thì bỏ qua cú click đi kèm
    const hush = () => { quiet = true; setTimeout(() => { quiet = false; }); };

    /* Theo dõi chuột tới khi thả; Esc thì huỷ */
    function track(e, { move, end, cancel }) {
      const from = [e.clientX, e.clientY]; let on = false, last = e, frame = 0, inside = false;         // chỉ tự cuộn khi chuột đã vào hẳn trong khung giờ, để kéo từ hàng trên xuống không bị cuộn ngược
      const step = () => { const r = box.getBoundingClientRect(), y = last.clientY, top = topRow.getBoundingClientRect().bottom, edge = y > r.bottom - 24 ? 1 : y > top && y < top + 20 ? -1 : 0, v = inside ? edge * 7 : 0; if (y > top && !edge) inside = true; if (on && v) { box.scrollTop += v; move(last); } frame = requestAnimationFrame(step); };
      const mv = (ev) => { last = ev; if (!on && Math.hypot(ev.clientX - from[0], ev.clientY - from[1]) < 5) return; if (!on) { on = true; document.body.classList.add('td-dragging'); } move(ev); };
      const off = () => { cancelAnimationFrame(frame); removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('pointercancel', drop); removeEventListener('keydown', esc, true); document.body.classList.remove('td-dragging'); stopDrag = null; };
      const up = (ev) => { off(); if (on) { hush(); end(ev); } };
      const drop = () => { off(); if (on) cancel(); };
      const esc = (ev) => { if (ev.key === 'Escape') { ev.preventDefault(); ev.stopPropagation(); hush(); drop(); } };
      addEventListener('pointermove', mv); addEventListener('pointerup', up); addEventListener('pointercancel', drop); addEventListener('keydown', esc, true);
      frame = requestAnimationFrame(step); stopDrag = drop;
    }
    const minuteAt = (y) => (y - cols[0].el.getBoundingClientRect().top) / hour * 60;
    const colAt = (x) => cols.reduce((a, c) => { const r = c.el.getBoundingClientRect(), gap = x < r.left ? r.left - x : x > r.right ? x - r.right : 0; return !a || gap < a.gap ? { ...c, gap } : a; }, null);
    const put = (el, at, len) => { el.style.top = `calc(var(--hour) * ${at / 60})`; el.style.height = `calc(max(var(--hour) * ${len / 60}, 17px) - 1px)`; };
    const range = (at, len) => `${Todos.clock(at)} - ${Todos.clock(at + len)}`;

    /* Kéo cả việc: tới giờ khác, ngày khác, hoặc lên hàng "Chưa xếp giờ" */
    function drag(e, p, t, el) {
      if (e.button || e.pointerType === 'touch' || e.target.closest('input')) return;
      const len = t.len || (t.at == null ? Todos.SPAN : 60), grab = t.at == null ? 0 : minuteAt(e.clientY) - t.at, ghost = h('div', { class: 'cal-item cal-ghost' }), tag = h('small', {});
      let to = null;
      ghost.append(h('b', {}, t.text), tag);
      const clear = () => { ghost.remove(); el.classList.remove('is-moving'); cols.forEach((c) => c.free.classList.remove('td-drop')); };
      track(e, {
        move: (ev) => {
          el.classList.add('is-moving');
          const c = colAt(ev.clientX), loose = ev.clientY < topRow.getBoundingClientRect().bottom;
          cols.forEach((z) => z.free.classList.toggle('td-drop', loose && z.p === c.p));
          if (loose) { ghost.remove(); to = { p: c.p, at: null }; return; }
          const at = clamp(snap(minuteAt(ev.clientY) - grab), 0, DAY - Math.min(len, DAY));
          put(ghost, at, len); tag.textContent = range(at, len); c.el.append(ghost); to = { p: c.p, at };
        },
        end: () => { clear(); if (to && (!same(p, to.p) || to.at !== (t.at ?? null))) Todos.plan(p, to.p, t, to.at, len); },
        cancel: clear,
      });
    }
    function resize(e, p, t, el) {
      if (e.button || e.pointerType === 'touch') return;
      e.stopPropagation();
      let len = t.len || 60; const was = len, tag = el.querySelector('small');
      track(e, { move: (ev) => { len = clamp(snap(minuteAt(ev.clientY)) - t.at, SNAP, DAY - t.at); put(el, t.at, len); if (tag) tag.textContent = range(t.at, len); }, end: () => { if (len !== was) Todos.plan(p, p, t, t.at, len); }, cancel: () => put(el, t.at, was) });
    }

    function item(p, t, lane) {
      const timed = t.at != null, len = t.len || 60, when = timed ? range(t.at, len) : 'chưa xếp giờ';
      const c = Todos.calOf(t), el = h('div', { style: c ? { '--cal': c.color } : {}, class: `cal-item${c ? ' has-cal' : ''}${timed ? '' : ' is-free'}${t.done ? ' is-done' : ''}`, title: `${t.text}\n${when}${c ? `\n${c.name}` : ''}`, onpointerdown: (e) => drag(e, p, t, el),
        onclick: (e) => { e.stopPropagation(); if (!quiet && !e.target.closest('input')) Todos.edit(p, t); } },
        h('input', { type: 'checkbox', checked: !!t.done, 'aria-label': `Xong: ${t.text}`, onchange: (e) => { Todos.tick(p, t, e.target.checked); render(); } }),
        h('button', { type: 'button', class: 'cal-open', 'aria-label': `${t.text}, ${when}. Sửa` }, h('b', {}, t.rep ? '↻ ' : '', t.text), timed && h('small', {}, when)),
        timed && h('i', { class: 'cal-size', 'aria-hidden': 'true', onpointerdown: (e) => resize(e, p, t, el) }));
      if (timed) { put(el, t.at, Math.min(len, DAY - t.at)); el.style.left = `${lane.i / lane.of * 100}%`; el.style.width = `calc(${100 / lane.of}% - 3px)`; }
      return el;
    }

    /* Sự kiện Google: chỉ xem, không kéo được */
    function guest(e, lane) {
      const f = Gcal.feed(e.feed), el = h('div', { class: `cal-item has-cal is-google${lane ? '' : ' is-free'}`, style: { '--cal': f?.color || '#b3d9fa' }, title: `${e.text}\n${Gcal.span(e)}\nGoogle: ${f?.name || ''}`, onclick: (ev) => { ev.stopPropagation(); if (!quiet) Gcal.view(e); } },
        h('button', { type: 'button', class: 'cal-open', 'aria-label': `${e.text}, ${Gcal.span(e)}, lịch Google ${f?.name || ''}` }, h('b', {}, e.text), lane && h('small', {}, Gcal.span(e))));
      if (lane) { put(el, e.at, Math.max(e.len, SNAP)); el.style.left = `${lane.i / lane.of * 100}%`; el.style.width = `calc(${100 / lane.of}% - 3px)`; }
      return el;
    }
    const guests = new Map(days.map((p) => [p, Gcal.of(p.y, p.m, p.d).filter((e) => !muted.has(e.feed))]));

    const isNow = (p) => isToday(p.y, p.m, p.d);
    const heads = [], frees = [], bodies = [];
    for (const p of days) {
      const shown = new Set(Custom.list('cals').map((c) => c.id));      // lịch đã bỏ thì việc trong đó luôn hiện
      const list = Todos.of(p.y, p.m, p.d).filter((t) => t.text?.trim() && !(muted.has(t.cal) && shown.has(t.cal))), timed = list.filter((t) => t.at != null), google = guests.get(p), at = lanes([...timed, ...google.filter((e) => e.at != null)], big ? 25 : 45), name = `${WD[dow(p.y, p.m, p.d)]} ${p.d}/${p.m}`;
      const event = peek(`overview/${p.y}`)?.[`${p.m}-${p.d}`];
      heads.push(h('div', { class: `cal-day${isNow(p) ? ' today' : ''}` }, h('button', { type: 'button', 'aria-label': `${name}${isNow(p) ? ', hôm nay' : ''}. Xem ngày này`, onclick: () => { picked = same(p, now) ? null : p; setView('day'); } }, h('span', {}, WD[dow(p.y, p.m, p.d)]), h('strong', { class: 'num' }, p.d)), h('button', { type: 'button', class: 'cal-plus', 'aria-label': `Thêm việc chưa xếp giờ, ${name}`, title: 'Thêm việc chưa xếp giờ', onclick: () => Todos.edit(p, { text: '' }) }, icon('plus')), event?.trim() ? h('span', { class: 'cal-event', title: event }, event) : null));
      const free = h('div', { class: 'cal-free' }, google.filter((e) => e.at == null).map((e) => guest(e)), list.filter((t) => t.at == null).map((t) => item(p, t)));
      const el = h('div', { class: `cal-col${isNow(p) ? ' today' : ''}`, role: 'group', 'aria-label': name,
        onclick: (e) => { if (quiet || e.target !== el) return; const at = clamp(Math.floor(minuteAt(e.clientY) / 30) * 30, 0, DAY - 30); Todos.edit(p, { text: '', at, len: Math.min(Todos.SPAN, DAY - at) }); },
        onpointerdown: (e) => {                                 // kéo trên chỗ trống để chọn khoảng giờ
          if (e.button || e.pointerType === 'touch' || e.target !== el) return;
          const a = clamp(Math.floor(minuteAt(e.clientY) / SNAP) * SNAP, 0, DAY - SNAP), ghost = h('div', { class: 'cal-item cal-ghost' }); let s = a, len = SNAP;
          track(e, { move: (ev) => { const b = clamp(snap(minuteAt(ev.clientY)), 0, DAY); s = Math.min(a, b); len = Math.max(SNAP, Math.abs(b - a)); put(ghost, s, len); ghost.textContent = range(s, len); el.append(ghost); }, end: () => { ghost.remove(); Todos.edit(p, { text: '', at: s, len }); }, cancel: () => ghost.remove() });
        } }, google.filter((e) => e.at != null).map((e) => guest(e, at.get(e))), timed.map((t) => item(p, t, at.get(t))));
      if (isNow(p)) {
        const mark = h('div', { class: 'cal-now', 'aria-hidden': 'true' }), draw = () => { mark.style.top = `calc(var(--hour) * ${nowMin() / 60})`; }; draw(); el.append(mark);
        const timer = setInterval(() => { if (mark.isConnected) draw(); else clearInterval(timer); }, 30000);
      }
      frees.push(free); bodies.push(el); cols.push({ p, el, free });
    }
    const topRow = h('div', { class: 'cal-top cal-row' }, h('span'), heads, h('span', { class: 'cal-label' }, 'Chưa xếp giờ'), frees);
    const box = h('div', { class: 'card cal', 'data-scroll': 'cal', tabindex: -1, style: { height: `${high}px` } }, h('div', { class: 'cal-grid', style: { '--n': days.length, '--hour': `${hour}px` } }, topRow,
      h('div', { class: 'cal-row' }, h('div', { class: 'cal-hours', 'aria-hidden': 'true' }, Array.from({ length: 23 }, (_, i) => h('span', { style: { top: `calc(var(--hour) * ${i + 1})` } }, `${pad(i + 1)}:00`))), bodies)));
    /* Vừa màn hình: khung lịch cao tới đáy màn hình, rồi chia đều cho các giờ từ 6h (hoặc sớm hơn nếu có việc sớm) tới nửa đêm */
    const early = Math.min(DAWN, ...days.flatMap((p) => Todos.of(p.y, p.m, p.d).filter((t) => t.at != null).map((t) => Math.floor(t.at / 60))), ...[...guests.values()].flat().filter((e) => e.at > 0).map((e) => Math.floor(e.at / 60)), ...(days.some(isNow) ? [Math.floor(nowMin() / 60)] : []));
    const view_ = [big, wide, iso(days[0].y, days[0].m, days[0].d)].join(), fresh = drawn !== 'schedule' || seen !== view_;
    const fit = (jump) => {
      if (!box.isConnected) return;
      let top = 0; for (let e = box; e; e = e.offsetParent) top += e.offsetTop;
      const room = Math.max(360, innerHeight - top - (innerWidth > 820 ? 16 : 96)), at = box.scrollTop / hour;
      high = room; box.style.height = `${room}px`;
      hour = big ? BIG : Math.max(20, (box.clientHeight - topRow.offsetHeight) / (24 - early));
      box.firstChild.style.setProperty('--hour', `${hour}px`);
      box.scrollTop = (jump ? (big && days.some(isNow) ? clamp(nowMin() / 60 - 2, 0, 16) : early) : at) * hour;
      box.querySelectorAll('.cal-col > .cal-item').forEach((el) => el.classList.toggle('is-short', el.offsetHeight < 36));
    };
    queueMicrotask(() => { fit(fresh); if (fresh) { const n = Math.max(0, days.findIndex(isNow)), col = box.querySelectorAll('.cal-col')[0]; box.scrollLeft = n * (col?.offsetWidth || 0); } seen = view_; }); refit = () => fit(!big);

    const a = days[0], b = days.at(-1), title = wide ? `${a.d}/${a.m} - ${b.d}/${b.m}/${b.y}` : `${WD[dow(a.y, a.m, a.d)]}, ${a.d}/${a.m}/${a.y}`;
    PAGES.schedule.tools = () => h('div', { class: 'cal-bar' },
      stepper(title, () => show(shift(cur, wide ? -7 : -1)), () => show(shift(cur, wide ? 7 : 1))), btn('Hôm nay', () => show(null), { kind: 'small' }),
      h('div', { class: 'pick', role: 'group', 'aria-label': 'Kiểu xem' }, [['day', 'Ngày'], ['week', 'Tuần']].map(([v, l]) => h('button', { type: 'button', 'aria-pressed': String((v === 'week') === wide), onclick: () => setView(v) }, l))),
      h('div', { class: 'pick', role: 'group', 'aria-label': 'Cỡ khung giờ' }, [[false, 'Cả ngày', 'Thu khung giờ cho vừa màn hình'], [true, 'Phóng to', 'Khung giờ cao, dễ kéo từng 15 phút']].map(([v, l, t]) => h('button', { type: 'button', title: t, 'aria-pressed': String(v === big), onclick: () => setBig(v) }, l))),
      btn('Thêm việc', () => Todos.edit(days.find(isNow) || cur, { text: '' }), { ico: 'plus', kind: 'primary' }));
    const toggle = (id) => { if (!muted.delete(id)) muted.add(id); localStorage.setItem(OFF, JSON.stringify([...muted])); render(); };
    return [h('div', { class: 'cal-cals', role: 'group', 'aria-label': 'Các lịch' }, Custom.list('cals').map((c) => h('button', { type: 'button', class: 'td-cal', style: { '--cal': c.color }, 'aria-pressed': String(!muted.has(c.id)), title: muted.has(c.id) ? 'Bấm để hiện' : 'Bấm để ẩn', onclick: () => toggle(c.id) }, h('i'), c.name)),
      Smart.loose(days.find(isNow) || cur).length ? h('button', { type: 'button', class: 'td-cal', title: 'Đặt các việc chưa có giờ vào chỗ trống trong ngày', onclick: () => Smart.arrange(days.find(isNow) || cur) }, '🧩 Xếp giờ giúp') : null,
      h('button', { type: 'button', class: 'td-cal', onclick: () => Custom.edit('cals') }, icon('plus'), 'Tạo, sửa lịch'),
      Gcal.feeds().map((f) => h('button', { type: 'button', class: `td-cal is-google${f.error ? ' is-bad' : ''}`, style: { '--cal': f.color }, 'aria-pressed': String(!muted.has(f.id)), title: f.error || `Google. ${muted.has(f.id) ? 'Bấm để hiện' : 'Bấm để ẩn'}`, onclick: () => toggle(f.id) }, h('i'), f.name, f.error ? ' ⚠' : null)),
      Gcal.feeds().length ? h('button', { type: 'button', class: 'td-cal', title: 'Lấy lịch Google mới nhất', onclick: Gcal.again }, '↻ Google') : null,
      h('button', { type: 'button', class: 'td-cal', onclick: Gcal.manage }, icon('edit'), Gcal.feeds().length ? 'Sửa lịch Google' : 'Nối Google Calendar')), box];
  };
}
