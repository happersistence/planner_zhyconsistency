/* Nền chung của planner: lưu dữ liệu, dựng DOM, điều hướng, component dùng lại. Xem CONTRACT.md. */
'use strict';

/* ---------- DOM ---------- */
function h(tag, props, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'style') typeof v === 'string' ? (el.style.cssText = v) : Object.entries(v).forEach(([a, b]) => { if (a.startsWith('--')) el.style.setProperty(a, b); else el.style[a] = b; });
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'value' || k === 'checked' || k === 'disabled') el[k] = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  el.append(...kids.flat(9).filter((x) => x != null && x !== false));
  return el;
}

const btn = (label, onclick, { ico, kind = '', ...rest } = {}) => h('button', { type: 'button', class: `btn ${kind}`, onclick, ...rest }, ico && icon(ico), label);
const iconBtn = (ico, label, onclick, { kind = '', ...rest } = {}) => h('button', { type: 'button', class: `ibtn ${kind}`, 'aria-label': label, title: label, onclick, ...rest }, icon(ico));

/* live(fn): vùng tự vẽ lại bằng .refresh() mà không đụng tới ô đang gõ */
function live(fn, cls = 'live') {
  const el = h('div', { class: cls });
  el.refresh = () => el.replaceChildren(...[fn()].flat(9).filter((x) => x != null && x !== false));
  el.refresh();
  return el;
}

/* ---------- Ngày tháng, tiền ---------- */
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const pad = (n) => String(n).padStart(2, '0');
const DOW = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
const daysIn = (y, m) => new Date(y, m, 0).getDate();           // m: 1..12
const dow = (y, m, d) => new Date(y, m - 1, d).getDay();          // 0 = CN
const today = () => { const n = new Date(); return { y: n.getFullYear(), m: n.getMonth() + 1, d: n.getDate() }; };
const isToday = (y, m, d) => { const t = today(); return t.y === y && t.m === m && t.d === d; };
const isFuture = (y, m, d) => { const t = today(); return new Date(y, m - 1, d) > new Date(t.y, t.m - 1, t.d); };
const iso = (y, m, d) => `${y}-${pad(m)}-${pad(d)}`;              // giá trị cho <input type=date>
const clamp = (n, a, b) => Math.min(b, Math.max(a, n));
const pct = (a, b) => (b > 0 ? Math.round((a / b) * 100) : 0);
const sum = (xs) => xs.reduce((a, b) => a + (Number(b) || 0), 0);
const money = (n) => `${Math.round(n || 0).toLocaleString('vi-VN')} đ`;
function moneyShort(n) {
  const a = Math.abs(n || 0);
  if (a >= 1e6) return `${(n / 1e6).toLocaleString('vi-VN', { maximumFractionDigits: 1 })}tr`;
  if (a >= 1e3) return `${Math.round(n / 1e3).toLocaleString('vi-VN')}k`;
  return String(Math.round(n || 0));
}
/* "50k", "1.5tr", "1tr5", "11.000.000", "50k+30k" -> số. Rỗng -> null. Sai -> NaN */
function parseMoney(text, neg = false) {
  const s = String(text).toLowerCase().replace(/[\sđ₫]|vnd/g, '');
  if (!s) return null;
  const sign = neg && s[0] === '-' ? -1 : 1;
  let total = 0;
  for (const part of (sign < 0 ? s.slice(1) : s).split('+')) {
    const m = part.match(/^(\d[\d.,]*)(k|tr|m)?(\d+)?$/);
    if (!m || (m[3] && !/tr|m/.test(m[2] || ''))) return NaN;
    if (m[2]) {
      const grouped = m[2] === 'k' && /^\d{1,3}([.,]\d{3})+$/.test(m[1]);
      const n = Number(grouped ? m[1].replace(/[.,]/g, '') : m[1].replace(',', '.'));
      total += (n + (m[3] ? Number(`0.${m[3]}`) : 0)) * (m[2] === 'k' ? 1e3 : 1e6);
    } else {
      if (/[.,]/.test(m[1]) && !/^\d{1,3}([.,]\d{3})+$/.test(m[1])) return NaN;
      total += Number(m[1].replace(/[.,]/g, ''));
    }
  }
  return sign * Math.round(total);
}
/* Ô nhập tiền. onset(số|null) chỉ gọi khi giá trị hợp lệ và thay đổi. */
function moneyInput(value, onset, { neg = false, label = 'Số tiền', placeholder = '0', ...rest } = {}) {
  let cur = value ?? null;
  const show = () => (cur == null ? '' : cur.toLocaleString('vi-VN'));
  const el = h('input', {
    type: 'text', class: 'money', inputmode: 'text', autocomplete: 'off', 'aria-label': label, placeholder, value: show(),
    onfocus: () => el.select(),
    onchange: () => {
      const n = parseMoney(el.value, neg);
      if (Number.isNaN(n)) { toast('Chưa hiểu số tiền này. Thử gõ như 50k, 1.5tr hoặc 50000.'); el.value = show(); return; }
      const changed = n !== cur;
      cur = n; el.value = show();
      if (changed) onset(n);
    }, ...rest,
  });
  return el;
}

/* ---------- Dữ liệu ---------- */
let db = {};
let rev = 0;
let dataDir = '';
let oldServer = false;
let wifi = null;                        // chỉ có trên máy đang chạy planner
let tags = {};                          // dấu của bản trên máy chủ mà trang này đang giữ
let base = {};                          // chính bản đó, để biết mình đã sửa gì khi phải gộp
let stale = false;                      // đã gộp dữ liệu mới nhưng chưa vẽ lại
function adopt(s) {
  db = s.data; rev = s.rev; tags = s.tags || {};
  base = Object.fromEntries(Object.entries(db).map(([k, v]) => [k, JSON.stringify(v)]));
}

/* Gộp thay đổi của máy khác (theirs) vào bản đang sửa (mine), so với bản gốc chung (old).
   Sửa ngay trên mine vì các ô nhập đang giữ tham chiếu tới nó. Hai bên cùng sửa một ô thì giữ bản mine. */
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const isObj = (x) => x !== null && typeof x === 'object';
const byId = (x) => Array.isArray(x) && x.every((v) => isObj(v) && v.id != null);
function merge(mine, old, theirs) {
  if (Array.isArray(mine)) {
    if (byId(mine) && byId(theirs)) {
      const was = byId(old) ? old : [], find = (list, id) => list.find((v) => v.id === id);
      const keep = mine.filter((v) => { const o = find(was, v.id); return !o || find(theirs, v.id) || !same(o, v); });
      keep.forEach((v) => { const t = find(theirs, v.id); if (t) merge(v, find(was, v.id), t); });
      const added = theirs.filter((v) => !find(keep, v.id) && !find(was, v.id));
      mine.splice(0, mine.length, ...keep, ...added);
      return;
    }
    if (mine.length !== theirs.length) return;
  }
  for (const k of new Set([...Object.keys(theirs), ...Object.keys(mine)])) {
    const m = mine[k], o = old?.[k], t = theirs[k];
    if (same(m, t)) continue;
    if (isObj(m) && isObj(t) && Array.isArray(m) === Array.isArray(t) && !(Array.isArray(m) && !byId(m) && m.length !== t.length)) merge(m, o, t);
    else if (same(m, o)) { if (t === undefined) delete mine[k]; else mine[k] = t; }
  }
}
/* Báo ngay cho các tab khác của trình duyệt này; máy khác thì tự hỏi mỗi 4 giây */
const peers = window.BroadcastChannel ? new BroadcastChannel('planner') : null;
const dirty = new Set();
let saveTimer = null;
let saving = false;
let saveFailed = false;

/* get(key, tạo mặc định): trả về object thật, sửa trực tiếp rồi gọi save(key) */
function get(key, make = () => ({})) {
  if (db[key] == null) db[key] = make();
  return db[key];
}
/* peek: đọc mà không tạo */
const peek = (key) => db[key];

function save(key) {
  if (undoKey === key) hideToast();
  dirty.add(key);
  showSaveState();
  clearTimeout(saveTimer);
  saveTimer = setTimeout(flush, 350);
}
async function flush(leaving = false) {
  if (saving && !leaving) return;
  saving = true;
  clearTimeout(saveTimer);
  try {
    for (const key of [...dirty]) {
      dirty.delete(key);
      const body = JSON.stringify(db[key] ?? null);
      try {
        const r = await fetch(`/api/doc/${key}`, { method: 'PUT', body, headers: { 'X-Base': tags[key] || 'none' }, keepalive: leaving && body.length < 20000 });
        if (r.status === 401) { location.reload(); return; }
        if (r.status === 409) {
          const now = await r.json();
          if (isObj(db[key]) && isObj(now.data)) merge(db[key], JSON.parse(base[key] || 'null'), now.data);
          base[key] = JSON.stringify(now.data); tags[key] = now.tag;
          dirty.add(key); stale = true;
          continue;
        }
        if (!r.ok) throw new Error(r.status);
        const ok = await r.json();
        // Rev nhảy hơn 1 nghĩa là máy khác cũng vừa lưu: giữ rev cũ để lần hỏi sau tải về
        if (ok.rev === rev + 1) rev = ok.rev;
        if (ok.tag) tags[key] = ok.tag;
        base[key] = body;
        saveFailed = false; peers?.postMessage(0);
      } catch (e) { dirty.add(key); saveFailed = true; break; }
    }
  } finally { saving = false; }
  showSaveState();
  if (dirty.size) saveTimer = setTimeout(flush, saveFailed ? 3000 : 350);
}
function showSaveState() {
  const el = document.getElementById('savestate');
  if (!el) return;
  el.classList.toggle('bad', saveFailed);
  el.textContent = saveFailed ? 'Chưa lưu được. Mở lại start-planner.bat, planner sẽ tự lưu tiếp.' : dirty.size || saving ? 'Đang lưu' : 'Đã lưu';
}
addEventListener('pagehide', () => dirty.size && flush(true));
addEventListener('beforeunload', (e) => { if (saveFailed && dirty.size) e.preventDefault(); });

/* ---------- Toast, hoàn tác ---------- */
let toastTimer = null;
let undoKey = null;
function hideToast() { undoKey = null; const box = document.getElementById('toast'); box.replaceChildren(); if (box.matches(':popover-open')) box.hidePopover(); }
/* Dialog khoá mọi thứ bên ngoài nó, nên toast phải nằm trong dialog đang mở; popover giữ toast ở trên cùng, sát đáy màn hình */
function placeToast(box) {
  ([...document.querySelectorAll('dialog[open]')].pop() || document.body).append(box);
  if (box.matches(':popover-open')) box.hidePopover();
  box.showPopover();
}
function toast(msg, action) {
  clearTimeout(toastTimer);
  undoKey = null;
  const box = document.getElementById('toast');
  placeToast(box);
  box.replaceChildren(h('div', { class: 'toast' }, msg, action && btn(action.label, () => { hideToast(); action.run(); }, { kind: 'small' })));
  toastTimer = setTimeout(hideToast, 7000);
}
/* removeWithUndo('goals/2026', () => {...xoá...}, 'Đã xoá goal') : xoá, lưu, vẽ lại trang, cho hoàn tác */
function removeWithUndo(key, mutate, msg) {
  const before = structuredClone(db[key]);
  mutate();
  save(key);
  render();
  toast(msg, { label: 'Hoàn tác', run: () => { db[key] = before; save(key); render(); } });
  undoKey = key;
}

/* ---------- Các trang và màu ---------- */
const HUES = { 'Hồng': 355, 'San hô': 25, 'Cam': 52, 'Vàng': 85, 'Chanh': 115, 'Xanh lá': 145, 'Ngọc': 170, 'Lam ngọc': 200, 'Xanh trời': 230, 'Xanh tím': 265, 'Tím': 290, 'Mận': 325 };

/* id: [tên, hue mặc định, chọn thời gian: null|'year'|'month'] */
const SECTIONS = {
  home: ['Home', 355, null], month: ['New Month Things', 355, 'month'], schedule: ['Lịch theo giờ', 355, null], overview: ['Yearly Overview', 355, 'year'],
  diary: ['Nhật ký', 75, 'month'],
  goals: ['Yearly Goals', 40, 'year'], vision: ['Vision Board', 40, 'year'], quest: ['Side Quest of the Year', 40, 'year'], top: ['Top of the Year', 40, 'year'], review: ['Review', 40, null], wrap: ['Nhìn lại năm', 40, 'year'],
  habit: ['Habit Tracker', 230, 'month'], study: ['Study Time Tracker', 230, 'month'], walk: ['Jogging', 230, 'month'], syllabus: ['Syllabus Adjustment', 230, null], content: ['Content', 230, null],
  expense: ['Sổ thu chi', 155, 'month'], budget: ['Ngân sách và hoá đơn', 155, 'month'], wallet: ['Ví và vay nợ', 155, null], advice: ['Cố vấn tiền bạc', 155, 'month'], finance: ['Financial Goals', 155, 'year'],
  luan: ['Luận giải Đông Tây', 300, null], natal: ['Bản đồ sao', 300, null], almanac: ['Lịch Hoàng Đạo', 300, 'month'], tuvi: ['Lá số Tử Vi', 300, null], tutru: ['Tứ Trụ Bát Tự', 300, null], tarot: ['Tarot', 300, 'month'],
};
/* 6 nhóm trên thanh tab: tên, icon, các trang [id, nhãn ngắn trên thanh phân đoạn] */
const GROUPS = [
  { id: 'today', name: 'Hôm nay', art: 'house-line', pages: [['home', 'Tổng quan'], ['month', 'Tháng'], ['schedule', 'Lịch'], ['overview', 'Năm']] },
  { id: 'diary', name: 'Nhật ký', art: 'notebook', pages: [['diary', 'Nhật ký']] },
  { id: 'goal', name: 'Mục tiêu', art: 'target', pages: [['goals', 'Goals'], ['vision', 'Vision'], ['quest', 'Side Quest'], ['top', 'Top'], ['review', 'Review'], ['wrap', 'Cả năm']] },
  { id: 'train', name: 'Rèn luyện', art: 'check-circle', pages: [['habit', 'Habit'], ['study', 'Study'], ['walk', 'Jogging'], ['syllabus', 'Syllabus'], ['content', 'Content']] },
  { id: 'money', name: 'Tiền', art: 'wallet', pages: [['expense', 'Thu chi'], ['budget', 'Ngân sách'], ['wallet', 'Ví, nợ'], ['finance', 'Mục tiêu'], ['advice', 'Cố vấn']] },
  { id: 'fate', name: 'Vận mệnh', art: 'yin-yang', pages: [['luan', 'Luận giải'], ['almanac', 'Hoàng đạo'], ['natal', 'Bản đồ sao'], ['tuvi', 'Tử vi'], ['tutru', 'Tứ trụ'], ['tarot', 'Tarot']] },
];
const groupOf = (sec) => GROUPS.find((g) => g.pages.some(([id]) => id === sec)) || Custom.homeOf(sec);
const hueOf = (sec) => peek('settings')?.hues?.[sec] ?? SECTIONS[sec][1];

/* ---------- Dialog ---------- */
function dialog(title, ...body) {
  const d = h('dialog', { onclose: () => { const t = d.querySelector('#toast'); if (t) { document.body.append(t); if (t.firstChild) placeToast(t); } d.remove(); }, onmousedown: (e) => { if (e.target === d) d.close(); } },
    h('div', { class: 'dlg' }, h('header', {}, h('h2', {}, title), iconBtn('close', 'Đóng', () => d.close())), ...body));
  d.style.setProperty('--h', getComputedStyle(document.body).getPropertyValue('--h'));
  document.body.append(d);
  d.showModal();
  const t = document.getElementById('toast');
  if (t.firstChild) placeToast(t);
  return d;
}

/* ---------- Ảnh ---------- */
/* Ảnh lớn cho bìa và hình nền: vừa cỡ thì gửi nguyên file gốc, không nén lại; to quá mới thu về 4K */
const SHARP = 3840;
async function uploadImage(file, size = 1400) {
  if (!file || !file.type.startsWith('image/')) { toast('File này không phải ảnh.'); return null; }
  try {
    let blob = file;
    // Ảnh động (GIF, WEBP, PNG động) gửi nguyên file, vẽ lại qua canvas sẽ mất chuyển động
    const top = file.type === 'image/webp' || file.type === 'image/png' ? new TextDecoder('latin1').decode(await file.slice(0, 4096).arrayBuffer()) : '';
    if (file.type !== 'image/gif' && !/ANIM|acTL/.test(top)) {
      const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' });
      const k = Math.min(1, size / Math.max(bmp.width, bmp.height)), sharp = size >= SHARP;
      if (!(sharp && k === 1 && file.size < 15e6 && /^image\/(jpeg|png|webp)$/.test(file.type))) {
      const c = h('canvas'); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
      const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(bmp, 0, 0, c.width, c.height);
      blob = (await new Promise((ok) => c.toBlob(ok, 'image/webp', sharp ? 0.95 : 0.88))) || file;
      }
      bmp.close();
    }
    const r = await fetch('/api/upload', { method: 'POST', body: blob });
    const j = await r.json();
    if (!r.ok) throw new Error(j.error);
    return j.url;
  } catch (e) {
    toast(e instanceof TypeError ? 'Không gửi được ảnh. Planner còn đang chạy không?' : 'Không đọc được ảnh này. Thử JPG, PNG hoặc WEBP.');
    return null;
  }
}
/* Hộp sửa một ô có chữ và hình. cell = {text, img}. onsave({text, img}) */
function editCell(title, cell, onsave, { placeholder = 'Viết gì đó', ratio = 4 / 3 } = {}) {
  let img = cell.img || '';
  const preview = live(() => (img ? [h('img', { src: img, alt: '' }), btn('Chỉnh khung', () => Fit.edit(img, ratio), { ico: 'image', kind: 'small' }), btn('Bỏ hình', () => { img = ''; preview.refresh(); }, { ico: 'trash', kind: 'small' })]
    : h('p', {}, 'Kéo thả hình vào đây, dán bằng Ctrl+V, hoặc chọn file.')), 'drop');
  const take = async (file) => { if (!file) return; const u = await uploadImage(file); if (u) { img = u; preview.refresh(); } };
  const file = h('input', { type: 'file', accept: 'image/*', hidden: true, onchange: () => { take(file.files[0]); file.value = ''; } });
  const text = h('textarea', { rows: 3, placeholder, 'aria-label': 'Nội dung', value: cell.text || '' });
  const done = () => { onsave({ text: text.value.trim(), img }); d.close(); };
  text.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); done(); } });
  const d = dialog(title, text, preview, file,
    h('div', { class: 'row' }, btn('Chọn hình từ máy', () => file.click(), { ico: 'image' })),
    h('footer', {}, btn('Huỷ', () => d.close()), btn('Lưu', done, { kind: 'primary' })));
  d.addEventListener('paste', (e) => { const f = [...e.clipboardData.files][0]; if (f) { e.preventDefault(); take(f); } });
  d.addEventListener('dragover', (e) => e.preventDefault());
  d.addEventListener('drop', (e) => { e.preventDefault(); take(e.dataTransfer.files[0]); });
  text.focus();
  return d;
}

/* ---------- Component ---------- */
function progress(value, max, { label = 'Tiến độ', over = false } = {}) {
  const p = pct(value, max);
  return h('div', { class: `bar${over ? ' over' : ''}`, role: 'progressbar', 'aria-label': label, 'aria-valuenow': clamp(p, 0, 100), 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-valuetext': `${p}%` },
    h('i', { style: { width: `${clamp(p, 0, 100)}%` } }));
}
const stat = (label, value, note) => h('div', { class: 'stat' }, h('span', {}, label), h('strong', {}, value), note && h('small', {}, note));

/* Textarea tự cao theo nội dung */
function autoText(value, oninput, { label, placeholder = '', ...rest } = {}) {
  const el = h('textarea', { class: 'auto', rows: 1, 'aria-label': label, placeholder, value: value || '', oninput: () => { oninput(el.value); if (!FIELD_SIZING) grow(el); }, ...rest });
  return el;
}
const FIELD_SIZING = CSS.supports('field-sizing', 'content');
const grow = (el) => { el.style.height = 'auto'; el.style.height = `${el.scrollHeight + 2}px`; };
const growAll = (root) => { if (!FIELD_SIZING) root.querySelectorAll('textarea.auto').forEach((el) => el.value && grow(el)); };

/* Biểu đồ cột một màu. items: [{label, value, tip, now}], value null = chưa có. line: {value, label} */
function columns(items, { max, fmt = String, line, label, every = 1 }) {
  const top = max || 1;
  return h('figure', { class: 'cols', role: 'group', 'aria-label': label },
    h('div', { class: 'cols-y', 'aria-hidden': 'true' }, [top, top / 2, 0].map((v) => h('span', {}, fmt(v)))),
    h('div', { class: 'cols-plot' },
      items.map((it) => h('div', { class: `col${it.now ? ' now' : ''}`, tabindex: 0, role: 'img', 'aria-label': it.tip, 'data-tip': it.tip },
        it.value ? h('i', { style: { height: `${clamp((it.value / top) * 100, 1, 100)}%` } }) : null)),
      line && line.value <= top ? h('div', { class: 'cols-line', style: { bottom: `${(line.value / top) * 100}%` } }, h('span', {}, line.label)) : null),
    h('div', { class: 'cols-x', 'aria-hidden': 'true' }, items.map((it, i) => h('span', { class: it.now ? 'now' : '' }, i % every === 0 || it.now ? it.label : ''))));
}

function stepper(label, prev, next) {
  return h('div', { class: 'stepper' }, iconBtn('left', 'Trước', prev), h('strong', {}, label), iconBtn('right', 'Sau', next));
}
function periodPicker(kind) {
  const go = (y, m) => { if (y < 2000 || y > 2100) return; ui.y = y; ui.m = m; saveUi(); render(); };
  if (kind === 'year') return stepper(String(ui.y), () => go(ui.y - 1, ui.m), () => go(ui.y + 1, ui.m));
  const step = (n) => { const k = ui.y * 12 + ui.m - 1 + n; go(Math.floor(k / 12), (k % 12) + 1); };
  return stepper(h('button', { type: 'button', class: 'period-open', 'aria-haspopup': 'dialog', onclick: () => pickMonth(go) }, `Tháng ${ui.m}, ${ui.y}`), () => step(-1), () => step(1));
}
function pickMonth(go) {
  let y = ui.y;
  const t = today(), pick = (yy, m) => { d.close(); go(yy, m); };
  const move = (n) => { y = clamp(y + n, 2000, 2100); grid.refresh(); };
  const grid = live(() => [stepper(String(y), () => move(-1), () => move(1)),
    h('div', { class: 'months', role: 'group', 'aria-label': 'Chọn tháng' }, Array.from({ length: 12 }, (_, i) =>
      h('button', { type: 'button', 'aria-pressed': String(ui.y === y && ui.m === i + 1), class: t.y === y && t.m === i + 1 ? 'now' : '', onclick: () => pick(y, i + 1) }, `Tháng ${i + 1}`)))]);
  const d = dialog('Chọn tháng', grid, h('footer', {}, btn('Về tháng này', () => pick(t.y, t.m))));
}

/* ---------- Số liệu dùng chung giữa các trang ---------- */
/* Hạn mức chi: mức riêng của tháng nếu có, rồi tới mức chung. Chưa đặt thì null, không bịa số mẫu */
const expenseLimit = (y, m) => { const s = peek('settings') || {}; return (s.limits?.[`${y}-${m}`] ?? s.expenseLimit) || null; };
const spentOf = (y, m) => sum(Object.values(peek(`expense/${y}-${m}`)?.days || {}).flatMap((d) => Object.values(d))) + sum((peek(`expense/${y}-${m}`)?.tx || []).filter((t) => t.t === 'out').map((t) => t.amt));
/* Thu = số tổng tự gõ + các khoản thu trong sổ; chưa có gì thì null */
const incomeOf = (y, m) => { const e = peek(`expense/${y}-${m}`), tx = (e?.tx || []).filter((t) => t.t === 'in'); return e?.income == null && !tx.length ? null : (e.income || 0) + sum(tx.map((t) => t.amt)); };
/* Để dành: số tự gõ, nếu không có thì thu - chi, chưa có thu thì null */
const savedOf = (y, m) => { const e = peek(`expense/${y}-${m}`), inc = incomeOf(y, m); return !e ? null : e.saved != null ? e.saved : inc != null ? inc - spentOf(y, m) : null; };
const goalPct = (g) => (g.steps?.length ? pct(g.steps.filter((s) => s.done).length, g.steps.length) : g.manual || 0);
const studyMin = (y, m, d) => sum((peek(`study/${y}`)?.logs || []).filter((l) => l.m === m && (d == null || l.d === d)).map((l) => l.min));
const hours = (min) => { const a = Math.round(min || 0); return a < 60 ? `${a} phút` : `${Math.floor(a / 60)}h${a % 60 ? pad(a % 60) : ''}`; };
/* % thói quen: chỉ tính ngày đã qua, từ ngày 1 của tháng bắt đầu thói quen. m = null: cả năm. null = chưa có gì để tính */
function habitPct(y, m = null, habitId = null) {
  const doc = peek(`habit/${y}`);
  let hit = 0, all = 0;
  for (const hb of doc?.habits || []) {
    if (habitId && hb.id !== habitId) continue;
    const ticks = Object.keys(doc.log?.[hb.id] || {}).map((k) => k.split('-').map(Number));
    const start = Math.min(hb.from || 1, ...ticks.map((t) => t[0]));
    for (let mm = m || 1; mm <= (m || 12); mm++) {
      if (mm < start) continue;
      for (let d = 1; d <= daysIn(y, mm) && !isFuture(y, mm, d); d++) all++;
    }
    hit += ticks.filter((t) => (!m || t[0] === m) && !isFuture(y, t[0], t[1])).length;
  }
  return all ? Math.round((hit / all) * 100) : null;
}

/* ---------- Điều hướng ---------- */
const PAGES = {};                       // PAGES.habit = () => [node, node...]
const ui = { ...today(), ...JSON.parse(localStorage.getItem('planner-ui') || '{}') };
const saveUi = () => localStorage.setItem('planner-ui', JSON.stringify({ y: ui.y, m: ui.m }));
const section = () => { const s = location.hash.replace(/^#\/?/, ''); return SECTIONS[s] ? s : 'home'; };
const goto = (sec, y, m) => { if (y) ui.y = y; if (m) ui.m = m; saveUi(); if (section() === sec) render(); else location.hash = `#/${sec}`; };

/* ---------- Chuyển cảnh ----------
   morph(từ, cập nhật, tới): phần tử cũ biến hình thành phần tử mới. Trình duyệt không hỗ trợ hoặc máy tắt chuyển động thì chỉ cập nhật. */
const still = () => document.body.dataset.motion === 'off';
function morph(from, update, to, dir = '') {
  if (!document.startViewTransition || document.hidden || still()) { update(); return; }
  const name = (el, v) => { if (el) el.style.viewTransitionName = v; };
  let end = null;
  document.documentElement.dataset.dir = dir;
  name(from, 'hero');
  const vt = document.startViewTransition(() => { name(from, ''); update(); end = to?.(); name(end, 'hero'); });
  vt.updateCallbackDone.catch((e) => console.error(e));
  vt.ready.catch(() => {});                                   // bị bỏ qua vì có lần chuyển mới: không sao
  vt.finished.catch(() => {}).then(() => name(end, ''));
}
/* Đổi trang: khung ở Tổng quan nở ra thành trang, và thu lại khi về */
function navigate() {
  const prev = drawn, next = section(), order = GROUPS.flatMap((g) => g.pages.map(([id]) => id)), first = () => document.querySelector('#page > .pagehead')?.nextElementSibling, panel = (sec) => document.querySelector(`.home-panel[data-sec="${sec}"]`);
  const near = (el) => { const r = el?.getBoundingClientRect(); return r && r.bottom > 0 && r.top < innerHeight ? el : null; };
  if (prev === 'home' && near(panel(next))) morph(panel(next), render, first);
  else if (next === 'home' && prev) { const old = near(first()); morph(old, render, () => near(panel(prev))); }
  else morph(null, render, null, order.indexOf(next) < order.indexOf(prev) ? 'back' : 'go');
}
/* Vài hình bay lên từ chỗ vừa bấm */
function burst(at, mark) {
  if (still() || document.body.dataset.motion === 'soft') return;
  const r = at.getBoundingClientRect(), box = h('div', { class: 'burst', 'aria-hidden': 'true' });
  (at.closest('dialog') || document.body).append(box);
  const runs = Array.from({ length: 9 }, (_, i) => { const s = h('span', {}, mark), a = (i / 9) * Math.PI * 2 + Math.random(), k = 34 + Math.random() * 44; s.style.left = `${r.left + r.width / 2}px`; s.style.top = `${r.top + r.height / 2}px`; box.append(s);
    return s.animate([{ transform: 'translate(-50%, -50%) scale(.3)', opacity: 1 }, { transform: `translate(calc(-50% + ${Math.cos(a) * k}px), calc(-50% + ${Math.sin(a) * k - 34}px)) scale(${0.8 + Math.random() * 0.7}) rotate(${Math.random() * 60 - 30}deg)`, opacity: 1, offset: 0.55 }, { transform: `translate(calc(-50% + ${Math.cos(a) * k * 1.2}px), calc(-50% + ${Math.sin(a) * k - 74}px)) scale(.6)`, opacity: 0 }], { duration: 750 + Math.random() * 350, easing: 'cubic-bezier(.2, .7, .3, 1)', fill: 'forwards' }).finished; });
  Promise.allSettled(runs).then(() => box.remove());
}

let drawn = null;
let drawCount = 0;                      // số lần vẽ trang, để biết khi nào bảng tra cần dựng lại
let drawnDay = '';
function render() {
  drawCount++;
  Custom.menu();
  const sec = section();
  const page = document.getElementById('page');
  const same = drawn === sec;
  const scrolls = same ? [...page.querySelectorAll('[data-scroll]')].map((e) => [e.dataset.scroll, e.scrollLeft, e.scrollTop]) : [];
  const y = same ? scrollY : 0;
  document.body.style.setProperty('--h', hueOf(sec));
  document.body.dataset.section = sec;
  Look.apply(sec);
  page.classList.toggle('enter', !same);
  document.title = sec === 'home' ? 'My Planner' : `${SECTIONS[sec][0]} | My Planner`;
  const group = groupOf(sec);
  group.last = sec;
  if (!same) Find.visit(sec);
  // Bấm nhóm khác thì về trang xem gần nhất của nhóm đó, bấm nhóm đang mở thì về trang đầu
  document.getElementById('nav').replaceChildren(...[
    h('div', { class: 'nav-left' }, wifi ? h('button', { type: 'button', class: 'phone-btn', onclick: phoneDialog }, art('device-mobile-camera', 'mini'), h('span', {}, 'Điện thoại')) : null, h('div', { id: 'savestate', title: dataDir && `Dữ liệu nằm ở ${dataDir}` })),
    h('div', { class: 'tabs' }, GROUPS.map((g) => h('a', { href: `#/${(g !== group && g.last) || g.pages[0][0]}`, style: { '--h': hueOf(g.pages[0][0]) }, 'aria-current': g === group ? 'true' : null }, g === group ? h('i', { class: 'pill tabpill' }) : null, art(g.art, 'mini'), h('span', {}, g.name)))),
    Find.bar()].filter(Boolean));
  if (!document.querySelector('.fab')) document.body.append(Find.fab());
  let body;
  try { body = PAGES[sec](); } catch (e) { console.error(e); body = h('p', { class: 'empty' }, `Trang này bị lỗi: ${e.message}`); }
  const head = h('header', { class: 'pagehead' },
    group.pages.length < 2 ? null : h('nav', { class: 'seg', 'aria-label': `Các trang trong nhóm ${group.name}` }, group.pages.map(([id, label]) => h('a', { href: `#/${id}`, 'aria-current': id === sec ? 'page' : null }, id === sec ? h('i', { class: 'pill segpill' }) : null, label))),
    h('div', { class: 'pagetitle' }, sec === 'home' ? PAGES.homeTitle() : h('h1', {}, SECTIONS[sec][0]),
      SECTIONS[sec][2] && periodPicker(SECTIONS[sec][2]), PAGES[sec].tools?.(),
      h('div', { class: 'pagetools' }, Look.flipBtn(), h('button', { type: 'button', class: 'swatch', 'aria-label': 'Tuỳ biến', onclick: () => Custom.open(sec) }, icon('edit'), 'Tuỳ biến'),
        h('button', { type: 'button', class: 'swatch', 'aria-label': 'Giao diện', onclick: () => Look.open(sec) }, icon('image'), 'Giao diện'))));
  const warn = oldServer && h('p', { class: 'oldserver', role: 'alert' }, 'Planner vừa được cập nhật nhưng bản cũ vẫn chạy ngầm, nên thiếu tính năng mới. Đóng cửa sổ My Planner ở thanh taskbar, rồi mở lại start-planner.bat.');
  page.replaceChildren(...[warn, head, body].flat(9).filter((x) => x != null && x !== false));
  growAll(page);
  scrolls.forEach(([k, l, t]) => { const e = page.querySelector(`[data-scroll="${k}"]`); if (e) { e.scrollLeft = l; e.scrollTop = t; } });
  scrollTo(0, y);
  drawn = sec;
  drawnDay = JSON.stringify(today());
  if (!same) { Motion.enter(page); page.querySelector('.seg [aria-current]')?.scrollIntoView({ block: 'nearest', inline: 'center' }); }
  showSaveState();
}

function wireTips() {
  const tip = document.getElementById('tip');
  const show = (e) => {
    const t = e.target.closest?.('[data-tip]');
    if (!t) { tip.hidden = true; return; }
    tip.textContent = t.dataset.tip; tip.hidden = false;
    const r = t.getBoundingClientRect(), b = tip.getBoundingClientRect();
    tip.style.left = `${clamp(r.left + r.width / 2 - b.width / 2, 6, innerWidth - b.width - 6)}px`;
    tip.style.top = `${r.top - b.height - 8 < 4 ? r.bottom + 8 : r.top - b.height - 8}px`;
  };
  addEventListener('mouseover', show); addEventListener('focusin', show);
  addEventListener('scroll', () => { tip.hidden = true; }, true);
}

/* ---------- Mở trên điện thoại ---------- */
function phoneDialog() {
  const change = async (want) => {
    try {
      const r = await fetch('/api/wifi', { method: 'PUT', body: JSON.stringify(want) });
      if (!r.ok) throw new Error(r.status);
      wifi = await r.json(); body.refresh();
    } catch (e) { toast('Không đổi được. Planner còn đang chạy không?'); }
  };
  const body = live(() => (wifi.on ? [
    h('ol', { class: 'phone-steps' },
      h('li', {}, 'Cho điện thoại vào cùng Wi-Fi với máy tính này.'),
      h('li', {}, 'Mở trình duyệt trên điện thoại, gõ địa chỉ:', wifi.urls.length ? wifi.urls.map((u) => h('strong', { class: 'phone-code' }, u)) : h('p', { class: 'home-bad' }, 'Máy tính chưa vào mạng nào.')),
      h('li', {}, 'Nhập mã PIN:', h('strong', { class: 'phone-code num' }, wifi.pin))),
    h('p', { class: 'muted' }, 'Không vào được? Khi Windows hỏi về tường lửa, bấm Cho phép (Allow). Máy tính phải bật và planner phải đang chạy.'),
    h('p', { class: 'muted' }, 'Chỉ bật ở Wi-Fi nhà. Đừng bật ở quán cà phê hay Wi-Fi công cộng.'),
    h('footer', {}, btn('Đổi mã PIN', () => change({ newPin: true }), { title: 'Mọi điện thoại đã đăng nhập phải nhập mã mới' }), btn('Tắt', () => change({ on: false })))]
    : [h('p', {}, 'Mở planner này trên điện thoại khi cùng Wi-Fi với máy tính. Hai máy dùng chung dữ liệu, và điện thoại phải nhập mã PIN.'),
      wifi.error && h('p', { class: 'home-bad' }, wifi.error),
      h('footer', {}, btn('Bật', () => change({ on: true }), { kind: 'primary' }))]), 'stack');
  dialog('Mở trên điện thoại', body);
}

async function load() {
  const r = await fetch('/api/state');
  if (!r.ok) throw new Error(r.status);
  const s = await r.json();
  adopt(s); dataDir = s.dir; wifi = s.wifi;
  // Trang mới nhưng server cũ vẫn chạy ngầm (dir chỉ có trên máy tính)
  oldServer = !!s.dir && (!s.version || s.outdated);
}
async function boot() {
  try { await load(); } catch (e) {
    document.getElementById('page').replaceChildren(h('p', { class: 'empty' }, 'Không đọc được dữ liệu. Mở start-planner.bat rồi tải lại trang này.'));
    return;
  }
  wireTips(); Motion.wire();
  addEventListener('hashchange', () => { document.querySelectorAll('dialog').forEach((d) => d.close()); navigate(); });
  // Lấy dữ liệu mới khi máy khác vừa sửa, hoặc sang ngày mới. Đang gõ dở thì chờ
  let typed = 0;
  addEventListener('input', () => { typed = Date.now(); }, true);
  const busy = () => dirty.size || saving || document.querySelector('dialog[open]') || (document.activeElement?.matches('input, textarea, select') && Date.now() - typed < 15000);
  let asking = false;
  const sync = async () => {
    if (asking || document.hidden || busy()) return;
    asking = true;
    try {
      const r = await fetch('/api/rev');
      if (r.status === 401) { location.reload(); return; }
      if (!r.ok || busy()) return;
      if ((await r.json()).rev !== rev) {
        const s = await fetch('/api/state');
        if (!s.ok) return;
        const next = await s.json();
        if (busy()) return;
        adopt(next); stale = true;
      }
      if (stale || drawnDay !== JSON.stringify(today())) { stale = false; render(); }
    } catch (e) { /* server tắt: lần lưu tới sẽ báo */ } finally { asking = false; }
  };
  document.addEventListener('visibilitychange', sync);
  if (peers) peers.onmessage = sync;
  setInterval(sync, 4000);
  render();
}
