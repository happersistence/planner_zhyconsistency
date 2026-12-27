/* Google Calendar trong planner: chỉ đọc. Server tải lịch bằng link iCal bí mật; trang chỉ nhận tên, giờ, nơi và màu. */
'use strict';
const Gcal = (() => {
  const AGE = 5 * 60e3, seen = new Map();                       // tháng "Y-M" -> {time, days: {iso: [sự kiện]}, wait}
  let feeds = [], known = false, broken = false;
  const COLORS = ['#b3d9fa', '#b5e8c3', '#fbe79a', '#d5c4f7', '#ffc9a8', '#a8e6df', '#f7b8d4', '#dbe8a0', '#f5b5b0'];
  const feed = (id) => feeds.find((f) => f.id === id);
  /* Không vẽ lại khi đang gõ, đang kéo hay đang mở hộp */
  const calm = () => !document.querySelector('dialog[open]') && !document.body.classList.contains('td-dragging') && !document.activeElement?.matches('input:not([type=checkbox]), textarea, select');
  const paint = () => { if (!['schedule', 'home'].includes(section())) return; if (calm()) render(); else setTimeout(paint, 1500); };

  async function load(y, m, force) {
    const k = `${y}-${m}`, c = seen.get(k) || seen.set(k, { time: 0, days: {} }).get(k);
    if (c.wait) return c.wait;
    c.wait = (async () => {
      try {
        const r = await fetch(`/api/gcal?from=${iso(y, m, 1)}&to=${iso(y, m, daysIn(y, m))}${force ? '&force=1' : ''}`);
        if (!r.ok) throw new Error((await r.json()).error);
        const got = await r.json(), days = {};
        for (const e of got.events) (days[e.day] ??= []).push(e);
        const old = JSON.stringify([feeds.map((f) => [f.id, f.name, f.color, f.error]), c.days]);
        feeds = got.feeds; known = true; broken = false; c.days = days;
        if (old !== JSON.stringify([feeds.map((f) => [f.id, f.name, f.color, f.error]), days])) paint();
      } catch (e) { broken = true; } finally { c.time = Date.now(); c.wait = null; }
    })();
    return c.wait;
  }
  function of(y, m, d) {
    const c = seen.get(`${y}-${m}`);
    if (!c || Date.now() - c.time > AGE) load(y, m);
    return c?.days[iso(y, m, d)] || [];
  }
  setInterval(() => { if (!document.hidden && known && feeds.length && ['schedule', 'home'].includes(section())) { const t = today(); for (const k of new Set([...seen.keys()].slice(-3).concat(`${t.y}-${t.m}`))) { const [y, m] = k.split('-').map(Number); of(y, m, 1); } } }, 60e3);
  const reset = async () => { seen.clear(); const t = today(); await load(t.y, t.m); };

  const span = (e) => (e.at == null ? 'Cả ngày' : `${Todos.clock(e.at)} - ${Todos.clock(e.at + e.len)}`);
  function view(e) {
    const f = feed(e.feed), [y, m, d] = e.day.split('-').map(Number);
    const box = dialog(e.text, h('p', {}, `${dow(y, m, d) ? `Thứ ${dow(y, m, d) + 1}` : 'Chủ nhật'}, ${d}/${m}/${y}. ${span(e)}`), e.where && h('p', { class: 'gc-where' }, e.where),
      h('p', { class: 'muted' }, `Lịch Google: ${f?.name || ''}. Chỉ xem, muốn sửa thì mở Google Calendar.`),
      h('footer', {}, h('a', { class: 'btn', href: `https://calendar.google.com/calendar/r/day/${y}/${m}/${d}`, target: '_blank', rel: 'noopener noreferrer' }, 'Mở Google Calendar'), btn('Đóng', () => box.close(), { kind: 'primary' })));
  }

  /* Hộp nối lịch. Chỉ mở được trên máy đang chạy planner (wifi là null trên điện thoại) */
  function manage() {
    if (!wifi) { toast('Nối Google Calendar trên máy tính đang chạy planner. Điện thoại sẽ tự thấy lịch.'); return; }
    const send = async (want) => { const r = await fetch('/api/gcal', { method: 'PUT', body: JSON.stringify(want) }).catch(() => null); if (!r) throw new Error('Không gọi được planner. Mở lại start-planner.bat.'); const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(r.status === 405 || r.status === 404 ? 'Planner bản cũ còn chạy. Đóng cửa sổ My Planner rồi mở lại start-planner.bat.' : j.error || 'Không lưu được.'); feeds = j.feeds; known = true; };
    const err = h('p', { class: 'm-bad', role: 'alert' }), tell = (e) => { err.textContent = e.message || e; };
    const list = live(() => (feeds.length ? h('ul', { class: 'cz-list' }, feeds.map((f) => h('li', {}, h('div', { class: 'cz-row' },
      h('input', { type: 'color', class: 'cz-color', 'aria-label': `Màu ${f.name}`, value: f.color, onchange: (e) => send({ id: f.id, color: e.target.value }).catch(tell) }),
      h('input', { type: 'text', 'aria-label': 'Tên lịch', value: f.name, onchange: (e) => send({ id: f.id, name: e.target.value }).catch(tell) }),
      iconBtn('trash', `Ngắt ${f.name}`, () => send({ id: f.id, remove: true }).then(() => { list.refresh(); toast(`Đã ngắt ${f.name}. Lịch trên Google vẫn còn.`); }, tell))), f.error ? h('p', { class: 'm-bad' }, f.error) : null))) : h('p', { class: 'muted' }, 'Chưa nối lịch nào.')));
    const links = h('textarea', { rows: 3, spellcheck: 'false', 'aria-label': 'Link iCal', placeholder: 'https://calendar.google.com/calendar/ical/.../basic.ics' });
    const go = h('button', { type: 'button', class: 'btn primary', onclick: async () => {
      const xs = [...new Set(links.value.split(/\s+/).filter(Boolean))]; if (!xs.length) { tell('Dán link trước nhé.'); links.focus(); return; }
      go.disabled = true; err.textContent = 'Đang nối...'; const bad = [], why = [];
      for (const x of xs) { try { await send({ add: x, color: COLORS[feeds.length % COLORS.length] }); list.refresh(); } catch (e) { bad.push(x); why.push(e.message); } }
      links.value = bad.join('\n'); go.disabled = false; tell([...new Set(why)].join(' ')); if (xs.length > bad.length) toast(`Đã nối ${xs.length - bad.length} lịch`);
    } }, 'Nối lịch');
    const d = dialog('Google Calendar', list,
      h('ol', { class: 'gc-steps' }, h('li', {}, 'Đăng nhập đúng tài khoản Google, mở ', h('a', { href: 'https://calendar.google.com/calendar/r/settings', target: '_blank', rel: 'noopener noreferrer' }, 'Cài đặt Google Calendar'), ' trên máy tính.'),
        h('li', {}, 'Ở cột trái, bấm tên lịch cần nối.'), h('li', {}, 'Kéo xuống mục ', h('b', {}, 'Tích hợp lịch'), ', chép ', h('b', {}, 'Địa chỉ bí mật ở định dạng iCal'), '.'), h('li', {}, 'Dán vào đây. Nhiều lịch thì mỗi dòng một link, tài khoản nào cũng được.')),
      links, err, h('p', { class: 'muted' }, 'Planner chỉ đọc, không sửa được lịch Google. Ai có link này cũng xem được lịch của bạn, nên đừng gửi cho người khác hay dán vào chat. Link chỉ lưu trên máy này.'),
      h('footer', {}, btn('Đóng', () => d.close()), go));
    d.classList.add('cz-dialog');
    d.addEventListener('close', () => { reset().then(paint); });
    reset().then(() => { if (d.open && !d.contains(document.activeElement?.closest('.cz-list'))) list.refresh(); if (broken) tell('Planner bản cũ còn chạy. Đóng cửa sổ My Planner rồi mở lại start-planner.bat.'); });
  }
  const again = async () => { const ks = [...seen.keys()].slice(-2); seen.clear(); for (const k of ks) { const [y, m] = k.split('-').map(Number); await load(y, m, true); } paint(); const bad = feeds.filter((f) => f.error); toast(broken ? 'Không tải được lịch Google.' : bad.length ? `${bad.map((f) => f.name).join(', ')}: ${bad[0].error}` : 'Đã lấy lịch Google mới nhất.'); };
  return { of, feed, feeds: () => feeds, view, span, manage, again };
})();
