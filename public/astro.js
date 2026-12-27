/* Chiêm tinh phương Tây: vị trí hành tinh (thư viện astronomy-engine), cung mọc, 12 nhà Placidus, góc chiếu, hành tinh đi qua. Hoàng đạo nhiệt đới */
'use strict';
const Astro = (() => {
  const A = Astronomy, D = Math.PI / 180, mod = (a, n = 360) => ((a % n) + n) % n, sin = (x) => Math.sin(x * D), cos = (x) => Math.cos(x * D), tan = (x) => Math.tan(x * D);
  const SIGNS = ['Bạch Dương', 'Kim Ngưu', 'Song Tử', 'Cự Giải', 'Sư Tử', 'Xử Nữ', 'Thiên Bình', 'Bọ Cạp', 'Nhân Mã', 'Ma Kết', 'Bảo Bình', 'Song Ngư'], MARK = ['♈', '♉', '♊', '♋', '♌', '♍', '♎', '♏', '♐', '♑', '♒', '♓'].map((s) => `${s}\ufe0e`);
  const BODIES = { Sun: ['Mặt Trời', '☉'], Moon: ['Mặt Trăng', '☽'], Mercury: ['Sao Thuỷ', '☿'], Venus: ['Sao Kim', '♀'], Mars: ['Sao Hoả', '♂'], Jupiter: ['Sao Mộc', '♃'], Saturn: ['Sao Thổ', '♄'], Uranus: ['Thiên Vương', '♅'], Neptune: ['Hải Vương', '♆'], Pluto: ['Diêm Vương', '♇'], Node: ['La Hầu', '☊'], Asc: ['Cung mọc', 'AC'], MC: ['Thiên đỉnh', 'MC'] };
  const PLANETS = Object.keys(BODIES).slice(0, 10);
  /* Nơi sinh: [vĩ độ, kinh độ] */
  const PLACES = { 'Hà Nội': [21.03, 105.85], 'TP. Hồ Chí Minh': [10.78, 106.7], 'Đà Nẵng': [16.07, 108.22], 'Hải Phòng': [20.86, 106.68], 'Cần Thơ': [10.03, 105.78], 'Huế': [16.46, 107.6], 'An Giang': [10.38, 105.44], 'Bà Rịa, Vũng Tàu': [10.35, 107.08], 'Bạc Liêu': [9.29, 105.72], 'Bắc Giang': [21.27, 106.19], 'Bắc Kạn': [22.15, 105.83], 'Bắc Ninh': [21.19, 106.07], 'Bến Tre': [10.24, 106.38], 'Bình Dương': [10.98, 106.65], 'Bình Định': [13.78, 109.22], 'Bình Phước': [11.53, 106.88], 'Bình Thuận': [10.93, 108.1], 'Cà Mau': [9.18, 105.15], 'Cao Bằng': [22.67, 106.26], 'Đắk Lắk': [12.67, 108.04], 'Đắk Nông': [12, 107.69], 'Điện Biên': [21.39, 103.02], 'Đồng Nai': [10.95, 106.82], 'Đồng Tháp': [10.46, 105.63], 'Gia Lai': [13.98, 108], 'Hà Giang': [22.82, 104.98], 'Hà Nam': [20.54, 105.91], 'Hà Tĩnh': [18.34, 105.91], 'Hải Dương': [20.94, 106.33], 'Hậu Giang': [9.78, 105.47], 'Hoà Bình': [20.82, 105.34], 'Hưng Yên': [20.65, 106.05], 'Khánh Hoà': [12.24, 109.19], 'Kiên Giang': [10.01, 105.08], 'Kon Tum': [14.35, 108], 'Lai Châu': [22.4, 103.46], 'Lạng Sơn': [21.85, 106.76], 'Lào Cai': [22.48, 103.97], 'Lâm Đồng': [11.94, 108.44], 'Long An': [10.54, 106.41], 'Nam Định': [20.42, 106.17], 'Nghệ An': [18.67, 105.69], 'Ninh Bình': [20.25, 105.97], 'Ninh Thuận': [11.57, 108.99], 'Phú Thọ': [21.32, 105.4], 'Phú Yên': [13.09, 109.32], 'Quảng Bình': [17.47, 106.62], 'Quảng Nam': [15.57, 108.47], 'Quảng Ngãi': [15.12, 108.8], 'Quảng Ninh': [20.95, 107.08], 'Quảng Trị': [16.82, 107.1], 'Sóc Trăng': [9.6, 105.97], 'Sơn La': [21.33, 103.91], 'Tây Ninh': [11.31, 106.1], 'Thái Bình': [20.45, 106.34], 'Thái Nguyên': [21.59, 105.85], 'Thanh Hoá': [19.81, 105.78], 'Tiền Giang': [10.36, 106.36], 'Trà Vinh': [9.93, 106.34], 'Tuyên Quang': [21.82, 105.21], 'Vĩnh Long': [10.25, 105.97], 'Vĩnh Phúc': [21.31, 105.6], 'Yên Bái': [21.7, 104.87] };

  /* Giờ Việt Nam đổi theo thời kỳ: miền Nam dùng +8 từ 1960 tới 13/6/1975, miền Bắc +8 từ 1955 tới 1967 */
  const offset = (d, lat) => (d >= '1960-01-01' && d < '1975-06-13' && lat < 17 ? 8 : d >= '1955-07-01' && d < '1968-01-01' && lat >= 17 ? 8 : 7);
  function lon(body, t) {
    if (body === 'Moon') return mod(A.EclipticGeoMoon(t).lon);
    if (body === 'Sun') return mod(A.SunPosition(t).elon);
    if (body === 'Node') { const T = t.tt / 36525; return mod(125.04452 - 1934.136261 * T + 0.0020708 * T * T); }
    return mod(A.Ecliptic(A.GeoVector(body, t, true)).elon);
  }
  const diff = (a, b) => mod(a - b + 180) - 180;
  const speed = (body, date) => diff(lon(body, A.MakeTime(new Date(+date + 432e5))), lon(body, A.MakeTime(new Date(+date - 432e5))));

  function angles(t, lat, lng) {
    const T = t.tt / 36525, e = A.e_tilt ? A.e_tilt(t).tobl : 23.4392911 - 0.0130042 * T, ramc = mod(A.SiderealTime(t) * 15 + lng);
    const mc = mod(Math.atan2(sin(ramc), cos(ramc) * cos(e)) / D), asc = mod(Math.atan2(cos(ramc), -(sin(ramc) * cos(e) + tan(lat) * sin(e))) / D);
    // Placidus: lặp tới khi cung giờ của đỉnh nhà chia đúng một phần ba
    const cusp = (off, f, night) => { let ra = mod(ramc + off); for (let i = 0; i < 30; i++) { const l = mod(Math.atan2(sin(ra), cos(ra) * cos(e)) / D), dec = Math.asin(sin(e) * sin(l)) / D, ad = Math.asin(clamp1(tan(lat) * tan(dec))) / D; ra = night ? mod(ramc + 180 - f * (90 - ad)) : mod(ramc + f * (90 + ad)); } return mod(Math.atan2(sin(ra), cos(ra) * cos(e)) / D); };
    const c11 = cusp(30, 1 / 3, false), c12 = cusp(60, 2 / 3, false), c2 = cusp(120, 2 / 3, true), c3 = cusp(150, 1 / 3, true);
    return { asc, mc, cusps: [asc, c2, c3, mod(mc + 180), mod(c11 + 180), mod(c12 + 180), mod(asc + 180), mod(c2 + 180), mod(c3 + 180), mc, c11, c12] };
  }
  const clamp1 = (x) => Math.max(-1, Math.min(1, x));
  const houseOf = (cusps, l) => { for (let i = 0; i < 12; i++) if (mod(l - cusps[i]) < mod(cusps[(i + 1) % 12] - cusps[i])) return i + 1; return 1; };

  /* Góc chiếu: [tên, độ, sai số, tính: 1 thuận, -1 căng, 0 hoà vào nhau] */
  const ASPECTS = [['trùng tụ', 0, 8, 0], ['lục hợp', 60, 4.5, 1], ['vuông góc', 90, 7, -1], ['tam hợp', 120, 7, 1], ['đối đỉnh', 180, 8, -1]];
  function aspect(a, b, k = 1) { const g = Math.abs(diff(a, b)); for (const [name, deg, orb, tone] of ASPECTS) if (Math.abs(g - deg) <= orb * k) return { name, deg, tone, orb: Math.abs(g - deg) }; return null; }

  let memo = ['', null];
  /* time 'HH:MM' là giờ đúng; chỉ có giờ con giáp thì lấy giữa canh giờ và coi cung mọc là gần đúng */
  function chart(p) {
    if (!/^\d{4}-\d\d-\d\d$/.test(p?.birth || '')) return null;
    const known = !!p.time || (p.hour != null && p.hour !== ''), exact = !!p.time, place = p.place && PLACES[p.place] ? PLACES[p.place] : null, key = [p.birth, p.time, p.hour, p.place].join();
    if (memo[0] === key) return memo[1];
    const [lat, lng] = place || PLACES['Hà Nội'], hhmm = p.time || (known ? `${String(Math.floor(p.hour)).padStart(2, '0')}:00` : '12:00');
    const [y, m, d] = p.birth.split('-').map(Number), [hh, mi] = hhmm.split(':').map(Number), utc = new Date(Date.UTC(y, m - 1, d, hh - offset(p.birth, lat), mi)), t = A.MakeTime(utc);
    const pos = {}; [...PLANETS, 'Node'].forEach((b) => { const l = lon(b, t); pos[b] = { id: b, lon: l, sign: Math.floor(l / 30), deg: l % 30, retro: b !== 'Sun' && b !== 'Moon' && b !== 'Node' && speed(b, utc) < 0 }; });
    let cusps = null;
    if (known && place) { const g = angles(t, lat, lng); cusps = g.cusps; for (const [k, l] of [['Asc', g.asc], ['MC', g.mc]]) pos[k] = { id: k, lon: l, sign: Math.floor(l / 30), deg: l % 30 }; Object.values(pos).forEach((q) => { q.house = houseOf(cusps, q.lon); }); }
    const ids = [...PLANETS, ...(cusps ? ['Asc', 'MC'] : [])], aspects = [];
    ids.forEach((a, i) => ids.slice(i + 1).forEach((b) => { if (a === 'Asc' && b === 'MC') return; const x = aspect(pos[a].lon, pos[b].lon, a === 'Sun' || a === 'Moon' ? 1 : 0.85); if (x) aspects.push({ a, b, ...x }); }));
    aspects.sort((a, b) => a.orb - b.orb);
    const el = [0, 0, 0, 0], mode = [0, 0, 0]; ids.forEach((k) => { const w = { Sun: 3, Moon: 3, Asc: 3, Mercury: 2, Venus: 2, Mars: 2 }[k] || 1; el[pos[k].sign % 4] += w; mode[pos[k].sign % 3] += w; });
    memo = [key, { pos, cusps, aspects, el, mode, exact, known, place: place ? p.place : null, moonSure: known || Math.floor(mod(pos.Moon.lon - 6.6) / 30) === Math.floor(mod(pos.Moon.lon + 6.6) / 30) }];
    return memo[1];
  }

  const cache = new Map();
  const noon = (y, m, d) => new Date(Date.UTC(y, m - 1, d, 5));
  function sky(y, m, d) { const k = `${y}-${m}-${d}`; if (cache.has(k)) return cache.get(k); const at = noon(y, m, d), t = A.MakeTime(at), r = Object.fromEntries(PLANETS.map((b) => [b, lon(b, t)])); if (cache.size > 900) cache.clear(); cache.set(k, r); return r; }
  /* Hành tinh hôm đó chạm vào lá số: sai số hẹp, xếp theo độ mạnh */
  const WEIGHT = { Sun: 1, Moon: 0.6, Mercury: 0.7, Venus: 0.9, Mars: 1.1, Jupiter: 2.2, Saturn: 2.4, Uranus: 2, Neptune: 1.8, Pluto: 2 };
  /* Mộc và Kim nghiêng về thuận, Thổ và Hoả nghiêng về thử thách khi trùng tụ */
  const NATURE = { Jupiter: 1, Venus: 1, Sun: 0.4, Moon: 0.2, Mercury: 0.2, Mars: -0.4, Saturn: -0.8, Uranus: -0.2, Neptune: -0.3, Pluto: -0.5 };
  function transits(c, y, m, d, movers = PLANETS) {
    const s = sky(y, m, d), out = [];
    for (const a of movers) for (const b of ['Sun', 'Moon', 'Asc', 'MC', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn']) { const q = c.pos[b]; if (!q) continue; const slow = 'JupiterSaturnUranusNeptunePluto'.includes(a), x = aspect(s[a], q.lon, slow ? 0.42 : 0.35); if (!x) continue;
      const tone = x.tone || NATURE[a], power = WEIGHT[a] * ({ Sun: 1.4, Moon: 1.3, Asc: 1.3, MC: 1.2 }[b] || 1) * (1 - x.orb / 4); if (power > 0.15) out.push({ a, b, ...x, tone, power }); }
    return out.sort((p, q) => q.power - p.power);
  }
  const PHASES = ['Trăng non', 'Lưỡi liềm đầu tháng', 'Thượng huyền', 'Trăng khuyết đầu tháng', 'Trăng tròn', 'Trăng khuyết cuối tháng', 'Hạ huyền', 'Trăng tàn'];
  const moon = (y, m, d) => { const s = sky(y, m, d), g = mod(s.Moon - s.Sun); return { sign: Math.floor(s.Moon / 30), angle: g, phase: PHASES[Math.floor(mod(g + 22.5) / 45)] }; };
  const retro = (y, m, d) => ['Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn'].filter((b) => speed(b, noon(y, m, d)) < 0);
  return { SIGNS, MARK, BODIES, PLANETS, PLACES, ASPECTS, chart, sky, transits, moon, retro, lon, angles, offset, aspect, diff };
})();
if (typeof module !== 'undefined') module.exports = Astro;
