// Đọc Google Calendar bằng "Địa chỉ bí mật ở định dạng iCal". Chỉ đọc, không cần tài khoản Google Cloud.
// Link nằm trong <dữ liệu>/gcal.json trên máy này. Ai có link là đọc được lịch, nên không bao giờ gửi link ra trang web.
const fs = require('fs');
const crypto = require('crypto');

const DAY = 864e5, FRESH = 10 * 60e3, MAX = 20 * 1024 * 1024;
const LINK = /^https:\/\/calendar\.google\.com\/calendar\/ical\/[^\s/?#]+\/(?:private-[\w-]+|public)\/(?:basic|full)\.ics$/;
const pad = (n) => String(n).padStart(2, '0');
const WD = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];

/* ---------- Giờ: "wall" là giờ trên đồng hồ, tính như UTC; "abs" là thời điểm thật ---------- */
const zones = new Map();
function offset(zone, abs) {
  if (!zones.has(zone)) {
    let f = null;
    try { f = new Intl.DateTimeFormat('en-US', { timeZone: zone, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' }); } catch (e) { /* múi giờ lạ: coi như giờ máy này */ }
    zones.set(zone, f);
  }
  const f = zones.get(zone);
  if (!f) return -new Date(abs).getTimezoneOffset() * 60e3;
  const p = Object.fromEntries(f.formatToParts(abs).map((x) => [x.type, Number(x.value)]));
  return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) - Math.floor(abs / 1000) * 1000;
}
const toAbs = (wall, zone) => { if (zone === 'UTC') return wall; const a = wall - offset(zone, wall); return wall - offset(zone, a); };
const HERE = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
const toHere = (abs) => abs + offset(HERE, abs);
const dayOf = (wall) => new Date(wall).toISOString().slice(0, 10);

/* ---------- Đọc file iCal ---------- */
const plain = (s) => s.replace(/\\([nN,;\\])/g, (_, c) => (c === 'n' || c === 'N' ? '\n' : c)).trim();
function when(value, params) {
  const m = /^(\d{4})(\d\d)(\d\d)(?:T(\d\d)(\d\d)(\d\d)?(Z)?)?$/.exec(value.trim());
  if (!m) return null;
  const wall = Date.UTC(m[1], m[2] - 1, m[3], m[4] || 0, m[5] || 0, m[6] || 0);
  if (m[4] === undefined) return { all: true, wall, abs: wall };
  const zone = m[7] ? 'UTC' : params.TZID || HERE;
  return { all: false, wall, zone, abs: toAbs(wall, zone) };
}
function parse(text) {
  const out = { name: '', events: [] };
  let e = null, depth = 0;
  for (const line of text.replace(/\r?\n[ \t]/g, '').split(/\r?\n/)) {
    const m = /^([\w-]+)((?:;[\w-]+=(?:"[^"]*"|[^;:"]*))*):(.*)$/.exec(line);
    if (!m) continue;
    const [, key, raw, value] = m;
    if (key === 'BEGIN') { if (e) depth++; else if (value === 'VEVENT') { e = { ex: [], extra: [] }; depth = 0; } continue; }
    if (key === 'END') { if (e && depth) depth--; else if (e && value === 'VEVENT') { if (e.start) out.events.push(e); e = null; } continue; }
    if (!e) { if (key === 'X-WR-CALNAME') out.name = plain(value); continue; }
    if (depth) continue;                                        // VALARM nằm trong VEVENT
    const params = Object.fromEntries([...raw.matchAll(/;([\w-]+)=("[^"]*"|[^;]*)/g)].map((x) => [x[1].toUpperCase(), x[2].replace(/^"|"$/g, '')]));
    if (key === 'DTSTART') e.start = when(value, params);
    else if (key === 'DTEND') e.end = when(value, params);
    else if (key === 'DURATION') { const d = /^P(?:(\d+)W)?(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?$/.exec(value); if (d) e.dur = ((+d[1] || 0) * 7 + (+d[2] || 0)) * DAY + ((+d[3] || 0) * 3600 + (+d[4] || 0) * 60 + (+d[5] || 0)) * 1000; }
    else if (key === 'SUMMARY') e.text = plain(value);
    else if (key === 'LOCATION') e.where = plain(value);
    else if (key === 'UID') e.uid = value;
    else if (key === 'STATUS') e.gone = value === 'CANCELLED';
    else if (key === 'RRULE') e.rule = Object.fromEntries(value.split(';').map((x) => x.split('=')));
    else if (key === 'EXDATE' || key === 'RDATE') e[key === 'EXDATE' ? 'ex' : 'extra'].push(...value.split(',').map((v) => when(v, params)).filter(Boolean));
    else if (key === 'RECURRENCE-ID') e.was = when(value, params);
  }
  return out;
}

/* ---------- Lịch lặp: các giờ bắt đầu (wall) từ đầu tới hết `to` ---------- */
function repeats(e, from, to) {
  const r = e.rule, first = e.start.wall, step = Math.max(1, Number(r.INTERVAL) || 1), count = Number(r.COUNT) || Infinity, out = [];
  const until = r.UNTIL ? when(r.UNTIL, { TZID: e.start.zone }) : null, clock = first % DAY, day0 = first - clock, s = new Date(day0);
  const late = (w) => until && (until.all || e.start.all ? w - w % DAY > until.wall - until.wall % DAY : toAbs(w, e.start.zone) > until.abs);
  const list = (k) => (r[k] ? r[k].split(',') : null), by = list('BYDAY')?.map((x) => { const m = /^([+-]?\d+)?(\w\w)$/.exec(x); return m && { n: Number(m[1]) || 0, d: WD.indexOf(m[2]) }; }).filter(Boolean);
  const months = list('BYMONTH')?.map(Number), dates = list('BYMONTHDAY')?.map(Number), pos = list('BYSETPOS')?.map(Number);
  const span = (y, m) => new Date(Date.UTC(y, m + 1, 0)).getUTCDate(), wd = (d) => new Date(d).getUTCDay();
  const ordinal = (days) => days.filter((d) => by.some((b) => { if (wd(d) !== b.d) return false; if (!b.n) return true; const same = days.filter((z) => wd(z) === b.d); return same.at(b.n > 0 ? b.n - 1 : b.n) === d; }));
  const inMonth = (y, m) => {
    const n = span(y, m); let days = Array.from({ length: n }, (_, i) => Date.UTC(y, m, i + 1));
    if (dates) days = days.filter((_, i) => dates.includes(i + 1) || dates.includes(i - n));
    if (by) days = dates ? days.filter((d) => by.some((b) => b.d === wd(d))) : ordinal(days);
    return dates || by ? days : days.filter((_, i) => i + 1 === s.getUTCDate());
  };
  const week = { MO: 1, SU: 0 }[r.WKST] ?? 1, monday = day0 - ((wd(day0) - week + 7) % 7) * DAY;
  const freq = { DAILY: DAY * step, WEEKLY: 7 * DAY * step }[r.FREQ];
  // Không đếm số lần thì nhảy thẳng tới gần khoảng cần xem
  let i = 0;
  if (count === Infinity) {
    if (freq) i = Math.max(0, Math.floor((from - day0) / freq) - 1);
    else { const f = new Date(from), gap = (f.getUTCFullYear() - s.getUTCFullYear()) * 12 + f.getUTCMonth() - s.getUTCMonth(); i = Math.max(0, Math.floor(gap / (r.FREQ === 'YEARLY' ? 12 * step : step)) - 1); }
  }
  let seen = 0;
  for (let guard = 0; guard < 40000; guard++, i++) {
    let days, base;
    if (r.FREQ === 'DAILY') { base = day0 + i * freq; days = [base].filter((d) => (!by || by.some((b) => b.d === wd(d))) && (!dates || dates.includes(new Date(d).getUTCDate()))); }
    else if (r.FREQ === 'WEEKLY') { base = monday + i * freq; days = Array.from({ length: 7 }, (_, k) => base + k * DAY).filter((d) => (by ? by.some((b) => b.d === wd(d)) : wd(d) === wd(day0))); }
    else if (r.FREQ === 'MONTHLY') { const m = s.getUTCMonth() + i * step; base = Date.UTC(s.getUTCFullYear(), m, 1); const b = new Date(base); days = inMonth(b.getUTCFullYear(), b.getUTCMonth()); }
    else if (r.FREQ === 'YEARLY') {
      const y = s.getUTCFullYear() + i * step; base = Date.UTC(y, 0, 1);
      if (by && !months && !dates) days = ordinal(Array.from({ length: (Date.UTC(y + 1, 0, 1) - base) / DAY }, (_, k) => base + k * DAY));
      else days = (months ? months.map((m) => m - 1) : dates ? [...Array(12).keys()] : [s.getUTCMonth()]).sort((a, b) => a - b).flatMap((m) => inMonth(y, m));
    } else return [first];                                      // kiểu lặp theo giờ, phút: Google không tạo ra
    if (base > to) break;
    if (months && r.FREQ !== 'YEARLY') days = days.filter((d) => months.includes(new Date(d).getUTCMonth() + 1));
    if (pos) days = days.filter((_, k) => pos.includes(k + 1) || pos.includes(k - days.length));
    for (const d of days) {
      const w = d + clock;
      if (w < first) continue;
      if (late(w) || ++seen > count) return out;
      out.push(w);
    }
  }
  return out;
}

/* Các sự kiện chạm vào khoảng ngày from..to (YYYY-MM-DD), theo giờ máy này, mỗi ngày một mảnh */
function between(cal, from, to) {
  const a = Date.parse(from), b = Date.parse(to) + DAY, out = [], moved = new Map();
  for (const e of cal.events) if (e.was) (moved.get(e.uid) || moved.set(e.uid, new Set()).get(e.uid)).add(e.was.abs);
  for (const e of cal.events) {
    if (e.gone) continue;
    const all = e.start.all, len = Math.max(0, e.end ? (all ? e.end.wall - e.start.wall : e.end.abs - e.start.abs) : e.dur ?? (all ? DAY : 0)), zone = e.start.zone;
    const abs = (w) => (all ? w : toAbs(w, zone));
    const skip = new Set(e.ex.map((x) => x.abs)), swap = e.was ? null : moved.get(e.uid);
    const walls = e.rule && !e.was ? repeats(e, a - len - 2 * DAY, b + 2 * DAY) : [e.start.wall];
    const starts = [...new Set([...walls.map(abs), ...(e.was ? [] : e.extra.map((x) => x.abs))])].filter((t) => !skip.has(t) && !swap?.has(t));
    for (const t of starts) {
      const s = all ? t : toHere(t), end = s + (all ? Math.max(DAY, len) : len);
      if (s >= b || (end <= a && s < a)) continue;
      const id = crypto.createHash('sha1').update(`${e.uid}|${t}`).digest('hex').slice(0, 12), info = { id, text: e.text || '(không tên)', ...(e.where ? { where: e.where } : {}) };
      for (let d = Math.max(s - s % DAY, a); d < b && (d < end || d === s - s % DAY); d += DAY) {
        const at = Math.max(0, Math.floor((s - d) / 60e3)), stop = Math.min(1440, Math.ceil((end - d) / 60e3));
        // Dài trọn ngày thì để ở hàng trên cùng, như Google
        out.push(all || (at === 0 && stop === 1440) ? { ...info, day: dayOf(d) } : { ...info, day: dayOf(d), at, len: Math.max(0, stop - at) });
      }
    }
  }
  return out;
}

/* ---------- Danh sách lịch đã nối và bộ nhớ tạm ---------- */
module.exports = (file) => {
  let feeds = [];
  try { feeds = JSON.parse(fs.readFileSync(file, 'utf8')).feeds || []; } catch (e) { /* chưa nối lịch nào */ }
  const save = () => { fs.writeFileSync(file + '.tmp', JSON.stringify({ feeds }, null, 1), { mode: 0o600 }); fs.renameSync(file + '.tmp', file); };
  const cache = new Map();                                      // id -> {cal, time, tried, error, wait}
  const fail = (msg) => Object.assign(new Error(msg), { status: 400 });

  async function download(link) {
    let r;
    try { r = await fetch(link, { redirect: 'error', signal: AbortSignal.timeout(20000) }); } catch (e) { throw fail('Không kết nối được Google. Kiểm tra mạng rồi thử lại.'); }
    if (r.status === 404 || r.status === 403) throw fail('Google không nhận link này. Có thể link đã được đặt lại. Lấy link mới trong cài đặt lịch.');
    if (!r.ok) throw fail(`Google báo lỗi ${r.status}. Thử lại sau.`);
    const text = await r.text();
    if (text.length > MAX || !text.startsWith('BEGIN:VCALENDAR')) throw fail('Link này không phải lịch iCal.');
    return parse(text);
  }
  function refresh(f, force) {
    const c = cache.get(f.id) || cache.set(f.id, { tried: 0 }).get(f.id);
    if (c.wait) return c.wait;
    if (Date.now() - c.tried < (force ? 5000 : FRESH)) return null;
    c.tried = Date.now();
    c.wait = download(f.url).then((cal) => { c.cal = cal; c.time = Date.now(); c.error = ''; }, (e) => { c.error = e.message; }).finally(() => { c.wait = null; });
    return c.wait;
  }
  const show = (f) => { const c = cache.get(f.id) || {}; return { id: f.id, name: f.name, color: f.color, time: c.time || 0, error: c.error || '' }; };

  return {
    async read(from, to, force) {
      const ok = (s) => /^\d{4}-\d\d-\d\d$/.test(s || '') && !Number.isNaN(Date.parse(s));
      if (!ok(from) || !ok(to) || to < from || Date.parse(to) - Date.parse(from) > 62 * DAY) throw fail('Khoảng ngày chưa đúng.');
      // Có bản cũ thì trả ngay, tải bản mới phía sau; chưa có thì chờ
      await Promise.all(feeds.map((f) => { const w = refresh(f, force); return force || !cache.get(f.id)?.cal ? w : null; }));
      return { feeds: feeds.map(show), events: feeds.flatMap((f) => { const c = cache.get(f.id)?.cal; return c ? between(c, from, to).map((e) => ({ ...e, feed: f.id })) : []; }) };
    },
    async change(want) {
      if (want.add) {
        const link = String(want.add).trim().replace(/^webcal:/, 'https:');
        if (!LINK.test(link)) throw fail('Link chưa đúng. Cần "Địa chỉ bí mật ở định dạng iCal", kết thúc bằng basic.ics.');
        if (feeds.some((f) => f.url === link)) throw fail('Lịch này đã nối rồi.');
        if (feeds.length >= 40) throw fail('Tối đa 40 lịch.');
        const cal = await download(link), f = { id: crypto.randomBytes(6).toString('hex'), name: (cal.name || 'Google Calendar').slice(0, 80), color: /^#[0-9a-f]{6}$/i.test(want.color) ? want.color : '#b3d9fa', url: link };
        if (feeds.some((x) => x.url === link)) throw fail('Lịch này đã nối rồi.');
        feeds.push(f); cache.set(f.id, { cal, time: Date.now(), tried: Date.now(), error: '' });
      } else {
        const f = feeds.find((x) => x.id === want.id);
        if (!f) throw fail('Không thấy lịch này.');
        if (want.remove === true) { feeds = feeds.filter((x) => x !== f); cache.delete(f.id); }
        if (typeof want.name === 'string' && want.name.trim()) f.name = want.name.trim().slice(0, 80);
        if (/^#[0-9a-f]{6}$/i.test(want.color)) f.color = want.color;
      }
      save();
      return { feeds: feeds.map(show) };
    },
    parse, between,
  };
};
