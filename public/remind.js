/* Nhắc nhở. Trang tự xem đồng hồ mỗi 20 giây khi đang mở (kể cả khi tab nằm sau).
   settings.remind = {todo, lead, bill, habit, diary, sound} dùng chung các máy; thông báo của Windows bật riêng từng máy (localStorage). */
'use strict';
const Remind = (() => {
  const OS = 'planner-remind-os', FIRED = 'planner-remind-fired', LATER = 'planner-remind-later';
  const BASE = { todo: true, lead: 10, bill: '09:00', habit: '20:30', diary: '', sound: true };
  const conf = () => ({ ...BASE, ...peek('settings')?.remind });
  const can = () => 'Notification' in window && isSecureContext, live_ = () => can() && Notification.permission === 'granted' && localStorage.getItem(OS) === '1';
  const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } }, put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
  const mins = (s) => { const [a, b] = s.split(':').map(Number); return a * 60 + b; };

  /* Những gì tới giờ nhắc lúc này: {key, title, text, run, done}. Lỡ quá 30 phút (máy ngủ) thì thôi */
  function due(p = today(), now = Smart.nowMin()) {
    const c = conf(), out = [], day = iso(p.y, p.m, p.d), at = (s) => s && now >= mins(s) && now < mins(s) + 180;
    if (c.todo) {
      for (const t of Todos.of(p.y, p.m, p.d)) if (t.at != null && !t.done && t.text?.trim() && now >= t.at - c.lead && now <= t.at + 30) out.push({ key: `t:${t.rep || t.id}:${t.at}`, title: t.text, text: soon(t.at, now), go: 'schedule', done: () => { const x = Todos.of(p.y, p.m, p.d).find((z) => z.id === t.id || (t.rep && z.rep === t.rep)); if (x) { Todos.tick(p, x, true); render(); } } });
      for (const e of Gcal.of(p.y, p.m, p.d)) if (e.at != null && now >= e.at - c.lead && now <= e.at + 30) out.push({ key: `g:${e.text}:${e.at}`, title: e.text, text: soon(e.at, now), go: 'schedule' });
    }
    if (at(c.bill)) { const xs = Money.billsOf(p.y, p.m).filter((b) => !b.paid && b.gap <= 1); if (xs.length) out.push({ key: 'bills', title: xs.length === 1 ? `Trả ${xs[0].name}` : `${xs.length} hoá đơn cần trả`, text: `${xs.map((b) => b.name).join(', ')}: ${money(sum(xs.map((b) => b.amt)))}`, go: 'budget' }); }
    if (at(c.habit)) { const xs = Smart.habitsNow().filter((x) => !Smart.ticked(x, p)); if (xs.length) out.push({ key: 'habit', title: `Còn ${xs.length} thói quen hôm nay`, text: xs.slice(0, 4).map((x) => x.name).join(', '), go: 'habit' }); }
    if (at(c.diary) && !Diary.written(Diary.entry(p.y, p.m, p.d))) out.push({ key: 'diary', title: 'Viết vài dòng cho hôm nay', text: 'Một câu cũng được.', go: 'diary' });
    const later = load(LATER, {}); for (const [k, x] of Object.entries(later)) if (x.day === day && now >= x.at) out.push({ key: k, title: x.title, text: 'Nhắc lại', go: x.go, again: true });
    return out;
  }
  const soon = (at, now) => (at > now ? `Lúc ${Todos.clock(at)}, còn ${hours(at - now)}` : at === now ? 'Bắt đầu bây giờ' : `Bắt đầu lúc ${Todos.clock(at)}`);

  /* Mỗi lời nhắc chỉ hiện một lần trong ngày, dù mở nhiều tab */
  function claim(x) {
    const t = today(), day = iso(t.y, t.m, t.d), f = load(FIRED, {}), had = f.day === day ? f.keys : [];
    if (x.again) { const l = load(LATER, {}); if (!l[x.key]) return false; delete l[x.key]; put(LATER, l); return true; }
    if (had.includes(x.key)) return false;
    put(FIRED, { day, keys: [...had, x.key].slice(-300) }); return true;
  }
  const waiting = [];
  function tick() {
    if (!drawn) return;
    for (const x of due()) if (claim(x)) { waiting.push(x); if (live_()) os(x); else if (conf().sound) beep(); }
    // Hộp đang mở khoá phần còn lại của trang, nên thẻ nhắc chờ tới khi đóng
    if (waiting.length && !document.querySelector('dialog[open]')) waiting.splice(0).forEach(card);
  }
  function os(x) { try { const n = new Notification(x.title, { body: x.text, tag: x.key, icon: '/icon-180.png', silent: !conf().sound }); n.onclick = () => { window.focus(); goto(x.go, today().y, today().m); n.close(); }; } catch (e) { beep(); } }
  let ctx = null;
  function beep() { try { ctx ??= new AudioContext(); if (ctx.state === 'suspended') { ctx.resume(); if (ctx.state === 'suspended') return; } [[660, 0], [880, 0.16]].forEach(([hz, at]) => { const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + at; o.frequency.value = hz; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.12, t + 0.02); g.gain.exponentialRampToValueAtTime(0.001, t + 0.35); o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + 0.4); }); } catch (e) { /* trình duyệt chặn tiếng: vẫn có thẻ nhắc */ } }

  function card(x) {
    let box = document.getElementById('remind'); if (!box) { box = h('div', { id: 'remind', role: 'status', 'aria-live': 'polite' }); document.body.append(box); }
    const off = () => { el.remove(); };
    const el = h('div', { class: 'rm-card' }, h('b', {}, x.title), h('p', {}, x.text), h('div', { class: 'row' }, x.done && btn('Xong', () => { off(); x.done(); }, { kind: 'small primary' }), btn('Mở', () => { off(); goto(x.go, today().y, today().m); }, { kind: 'small' }), btn('10 phút nữa', () => { const t = today(), l = load(LATER, {}), at = Smart.nowMin() + 10; if (at < 1440) { l[x.key] = { day: iso(t.y, t.m, t.d), at, title: x.title, go: x.go }; put(LATER, l); } off(); }, { kind: 'small' })), iconBtn('close', 'Đóng lời nhắc', off));
    box.append(el); while (box.children.length > 4) box.firstChild.remove();
  }

  /* ---------- Hộp cài đặt ---------- */
  function open() {
    const set = (k, v) => { const s = get('settings'); s.remind = { ...s.remind, [k]: v }; save('settings'); body.refresh(); };
    const line = (title, note, on, toggle, extra) => h('div', { class: 'rm-line' }, h('label', {}, h('input', { type: 'checkbox', checked: on, onchange: (e) => toggle(e.target.checked) }), h('span', {}, h('b', {}, title), h('small', { class: 'muted' }, note))), on && extra);
    const timed = (k, title, note, def) => { const v = conf()[k]; return line(title, note, !!v, (on) => set(k, on ? def : ''), h('input', { type: 'time', value: v, 'aria-label': `Giờ nhắc: ${title}`, onchange: (e) => e.target.value && set(k, e.target.value) })); };
    const ask = async () => { const r = await Notification.requestPermission(); if (r === 'granted') { localStorage.setItem(OS, '1'); os({ key: 'test', title: 'Đã bật nhắc nhở', text: 'Lời nhắc của planner sẽ hiện như thế này.', go: 'home' }); } render(); body.refresh(); };
    const body = live(() => { const c = conf();
      return [h('section', { class: 'rm-os' }, !can() ? h('p', {}, 'Trên điện thoại qua Wi-Fi, trình duyệt không cho hiện thông báo của máy. Lời nhắc hiện ngay trong trang khi planner đang mở.')
        : live_() ? [h('p', {}, h('b', {}, 'Thông báo của máy đang bật. '), 'Giữ một tab planner mở, có thể thu nhỏ hoặc để phía sau.'), btn('Tắt trên máy này', () => { localStorage.removeItem(OS); render(); body.refresh(); }, { kind: 'small' })]
          : Notification.permission === 'denied' ? h('p', {}, 'Trình duyệt đang chặn thông báo của planner. Bấm biểu tượng bên trái địa chỉ localhost, mở phần Thông báo, chọn Cho phép, rồi tải lại trang.')
            : [h('p', {}, 'Lời nhắc đang hiện trong trang. Bật thêm thông báo của máy để thấy cả khi đang làm việc khác.'), btn('Bật thông báo của máy', ask, { kind: 'primary', ico: 'bell' })]),
      line('Việc có giờ và lịch Google', 'Nhắc trước khi bắt đầu', c.todo, (v) => set('todo', v), h('select', { 'aria-label': 'Nhắc trước', onchange: (e) => set('lead', Number(e.target.value)) }, [0, 5, 10, 15, 30, 60].map((n) => h('option', { value: n, selected: n === c.lead }, n ? `Trước ${hours(n)}` : 'Đúng giờ')))),
      timed('bill', 'Hoá đơn', 'Nhắc từ hôm trước ngày trả', '09:00'), timed('habit', 'Thói quen chưa làm', 'Chỉ nhắc khi còn sót', '20:30'), timed('diary', 'Nhật ký', 'Chỉ nhắc khi hôm đó chưa viết', '21:30'),
      line('Tiếng báo', 'Hai nốt ngắn', c.sound, (v) => { set('sound', v); if (v) beep(); }),
      line('Khung gợi ý ở Tổng quan', 'Việc sót, chuỗi thói quen, chi bất thường', !peek('settings')?.noBrief, (v) => { const s = get('settings'); if (v) delete s.noBrief; else s.noBrief = true; save('settings'); body.refresh(); }),
      Object.keys(peek('settings')?.snoozed || {}).length ? h('div', { class: 'row' }, btn('Hiện lại các gợi ý đã ẩn', () => { delete get('settings').snoozed; save('settings'); body.refresh(); }, { kind: 'small' })) : null]; }, 'stack rm-set');
    const d = dialog('Nhắc nhở', body, h('footer', {}, btn('Thử một lời nhắc', () => { d.close(); const x = { key: `thu${Date.now()}`, title: 'Lời nhắc thử', text: 'Mọi thứ đang chạy.', go: 'home' }; if (live_()) os(x); else if (conf().sound) beep(); card(x); }), btn('Xong', () => d.close(), { kind: 'primary' })));
    d.addEventListener('close', () => render(), { once: true });
  }
  setInterval(tick, 20000);
  return { open, tick, due, live: live_, card };
})();
