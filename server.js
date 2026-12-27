// Planner server: không cần cài thêm gói nào, chỉ cần Node.js.
//   node server.js          chạy ở http://localhost:4321
//   node server.js --open   chạy và mở trình duyệt
// Mở trên điện thoại: bật bằng nút Điện thoại trong planner, chạy ở cổng 4322, phải nhập mã PIN.
// Dữ liệu nằm ở <thư mục người dùng>/planner-data (đổi bằng biến môi trường PLANNER_DATA).
const http = require('http');
const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');
const zlib = require('zlib');
const { exec } = require('child_process');
const gcalOf = require('./gcal');

const PORT = Number(process.env.PORT) || 4321;
const PUBLIC = path.join(__dirname, 'public');
const DATA = process.env.PLANNER_DATA || path.join(os.homedir(), 'planner-data');
const UPLOADS = path.join(DATA, 'uploads');
const BACKUPS = path.join(DATA, 'backups');
const DB_FILE = path.join(DATA, 'planner.json');
const WIFI_FILE = path.join(DATA, 'wifi.json');
const WIFI_PORT = PORT + 1;
const KEEP_BACKUPS = 30;
const MAX_JSON = 5 * 1024 * 1024;
const MAX_IMAGE = 20 * 1024 * 1024;

const MIME = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.json': 'application/json; charset=utf-8', '.gif': 'image/gif', '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf', '.otf': 'font/otf', '.webmanifest': 'application/manifest+json',
};

const url = `http://localhost:${PORT}`;
const openBrowser = () => {
  if (!process.argv.includes('--open')) return;
  exec(process.platform === 'win32' ? `start "" "${url}"` : process.platform === 'darwin' ? `open ${url}` : `xdg-open ${url}`);
};

fs.mkdirSync(UPLOADS, { recursive: true });
fs.mkdirSync(BACKUPS, { recursive: true });

let db = {};
if (fs.existsSync(DB_FILE)) {
  try {
    db = JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
  } catch (e) {
    // Không chạy tiếp, để khỏi ghi đè lên file hỏng còn cứu được.
    console.error(`Không đọc được ${DB_FILE}: ${e.message}\nHãy chép bản gần nhất trong ${BACKUPS} đè lên file đó rồi chạy lại.`);
    process.exit(1);
  }
}
let rev = Date.now();
const gcal = gcalOf(path.join(DATA, 'gcal.json'));
/* Bản server đang chạy; khác với file trên ổ đĩa nghĩa là vừa git pull mà chưa mở lại */
const fileVersion = () => { try { return crypto.createHash('sha1').update(fs.readFileSync(__filename)).update(fs.readFileSync(path.join(__dirname, 'gcal.js'))).digest('hex').slice(0, 12); } catch (e) { return ''; } };
const VERSION = fileVersion();
/* Dấu của từng mục, để biết mục đó đã bị máy khác sửa hay chưa */
const tagOf = (key) => (db[key] === undefined ? 'none' : crypto.createHash('sha1').update(JSON.stringify(db[key])).digest('hex').slice(0, 16));
const tags = () => Object.fromEntries(Object.keys(db).map((k) => [k, tagOf(k)]));

function backupOncePerDay() {
  if (!fs.existsSync(DB_FILE)) return;
  const n = new Date();
  const day = [n.getFullYear(), String(n.getMonth() + 1).padStart(2, '0'), String(n.getDate()).padStart(2, '0')].join('-');
  const file = path.join(BACKUPS, `planner-${day}.json`);
  if (fs.existsSync(file)) return;
  fs.copyFileSync(DB_FILE, file);
  const all = fs.readdirSync(BACKUPS).filter((f) => /^planner-\d{4}-\d\d-\d\d\.json$/.test(f)).sort();
  all.slice(0, -KEEP_BACKUPS).forEach((f) => fs.unlinkSync(path.join(BACKUPS, f)));
}

function persist() {
  backupOncePerDay();
  const tmp = DB_FILE + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(db, null, 1));
  fs.renameSync(tmp, DB_FILE);
}

function readBody(req, limit) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on('data', (c) => {
      size += c.length;
      if (size > limit) { reject(Object.assign(new Error('File quá lớn'), { status: 413 })); req.resume(); } else chunks.push(c);
    });
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

function imageExt(b) {
  if (b.length < 12) return null;
  if (b.readUInt32BE(0) === 0x89504e47) return '.png';
  if (b[0] === 0xff && b[1] === 0xd8) return '.jpg';
  if (b.toString('latin1', 0, 4) === 'GIF8') return '.gif';
  if (b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP') return '.webp';
  return null;
}
/* Font người dùng tự thêm */
function fontExt(b) {
  if (b.length < 1000) return null;
  return { wOF2: '.woff2', wOFF: '.woff', OTTO: '.otf', '\0\x01\0\0': '.ttf', true: '.ttf' }[b.toString('latin1', 0, 4)] || null;
}

/* Sticker động Lottie: JSON có khung hình và các lớp */
function lottieExt(b) {
  if (b[0] !== 0x7b || b.length > 4 * 1024 * 1024) return null;
  try { const j = JSON.parse(b.toString('utf8')); return Array.isArray(j.layers) && j.w > 0 && j.h > 0 ? '.json' : null; } catch (e) { return null; }
}

function json(res, status, body) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(body));
}

/* Chữ thì nén gzip một lần rồi giữ lại; file chưa đổi thì chỉ trả 304. Điện thoại qua Wi-Fi mở nhanh hơn nhiều */
const zipped = new Map();
function sendFile(res, root, rel, cache) {
  const file = path.normalize(path.join(root, rel));
  const type = MIME[path.extname(file).toLowerCase()];
  if (!file.startsWith(root + path.sep) || !type) return json(res, 404, { error: 'not found' });
  fs.readFile(file, (err, buf) => {
    if (err) return json(res, 404, { error: 'not found' });
    const head = { 'Content-Type': type, 'Cache-Control': cache, 'X-Content-Type-Options': 'nosniff' }, ask = res.req.headers;
    if (cache !== 'no-cache') { res.writeHead(200, head); return res.end(buf); }
    const tag = crypto.createHash('sha1').update(buf).digest('hex').slice(0, 20);
    head.ETag = `"${tag}"`; head.Vary = 'Accept-Encoding';
    if (ask['if-none-match'] === head.ETag) { res.writeHead(304, head); return res.end(); }
    if (!/^(text|application|image\/svg)/.test(type) || buf.length < 1024 || !/\bgzip\b/.test(ask['accept-encoding'] || '')) { res.writeHead(200, head); return res.end(buf); }
    let z = zipped.get(file);
    if (z?.tag !== tag) { z = { tag, buf: zlib.gzipSync(buf) }; zipped.set(file, z); }
    res.writeHead(200, { ...head, 'Content-Encoding': 'gzip' });
    res.end(z.buf);
  });
}

const UPLOAD_NAME = /^[0-9a-f]{20}\.(png|jpg|webp|gif|woff2|woff|ttf|otf|json)$/;
const HOSTS = new Set([`localhost:${PORT}`, `127.0.0.1:${PORT}`]);

/* ---------- Mở trên điện thoại qua Wi-Fi ----------
   Máy chủ thứ hai, chỉ chạy khi được bật. Mọi yêu cầu vào đây đều cần mã PIN; trang trên máy này không đổi. */
let wifi = { on: false, pin: '', sessions: [] };
try { wifi = { ...wifi, ...JSON.parse(fs.readFileSync(WIFI_FILE, 'utf8')) }; } catch (e) { /* chưa bật lần nào */ }
const saveWifi = () => fs.writeFileSync(WIFI_FILE, JSON.stringify(wifi));
const newPin = () => { wifi.pin = String(crypto.randomInt(1e6)).padStart(6, '0'); wifi.sessions = []; };
const sha = (s) => crypto.createHash('sha256').update(s).digest('hex');
let lan = null;
let lanError = '';
let fails = 0;
let lockedUntil = 0;

const isPrivate = (ip) => /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(ip);
/* Địa chỉ của máy này trong mạng nhà. Bỏ card mạng ảo, Wi-Fi đứng đầu */
function addresses() {
  return Object.entries(os.networkInterfaces())
    .filter(([name]) => !/vethernet|virtual|vmware|vbox|wsl|docker|bluetooth|loopback/i.test(name))
    .flatMap(([name, list]) => list.filter((a) => (a.family === 'IPv4' || a.family === 4) && !a.internal && isPrivate(a.address)).map((a) => ({ ip: a.address, wifi: /wi-?fi|wlan|wireless/i.test(name) })))
    .sort((a, b) => b.wifi - a.wifi).map((a) => `${a.ip}:${WIFI_PORT}`);
}
const wifiInfo = () => ({ on: !!lan, error: lanError, pin: lan ? wifi.pin : '', urls: lan ? addresses().map((a) => `http://${a}`) : [], devices: wifi.sessions.length });

function startLan() {
  return new Promise((resolve) => {
    if (lan) return resolve();
    const s = http.createServer((req, res) => handle(req, res, true));
    s.once('error', (e) => { lanError = e.code === 'EADDRINUSE' ? `Cổng ${WIFI_PORT} đang bị chương trình khác dùng.` : e.message; resolve(); });
    s.listen(WIFI_PORT, '0.0.0.0', () => { lan = s; lanError = ''; resolve(); });
  });
}
function stopLan() {
  if (!lan) return;
  lan.close(); lan.closeAllConnections?.();
  lan = null;
}
const loggedIn = (req) => {
  const t = /(?:^|;\s*)planner=([0-9a-f]{64})/.exec(req.headers.cookie || '');
  return !!t && wifi.sessions.includes(sha(t[1]));
};
async function login(req, res) {
  const wait = Math.ceil((lockedUntil - Date.now()) / 1000);
  if (wait > 0) return json(res, 429, { error: `Nhập sai nhiều lần. Thử lại sau ${wait} giây.` });
  const pin = String(JSON.parse((await readBody(req, 1024)).toString('utf8'))?.pin ?? '');
  if (Date.now() < lockedUntil) return json(res, 429, { error: 'Nhập sai nhiều lần. Chờ một chút rồi thử lại.' });
  if (!wifi.pin || !crypto.timingSafeEqual(Buffer.from(sha(pin)), Buffer.from(sha(wifi.pin)))) {
    // Cứ 5 lần sai thì khoá, mỗi đợt lâu gấp đôi, tối đa 1 giờ
    if (++fails % 5 === 0) lockedUntil = Date.now() + Math.min(3600, 60 * 2 ** (fails / 5 - 1)) * 1000;
    return json(res, 401, { error: 'Mã PIN chưa đúng.' });
  }
  fails = 0;
  const token = crypto.randomBytes(32).toString('hex');
  wifi.sessions = [...wifi.sessions, sha(token)].slice(-10);
  saveWifi();
  res.setHeader('Set-Cookie', `planner=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${180 * 86400}`);
  return json(res, 200, { ok: true });
}
const OPEN_FILES = ['/icon.svg', '/icon-180.png', '/app.webmanifest', '/fonts/inter.woff2'];

async function handle(req, res, remote) {
  try {
    // Chỉ nhận yêu cầu từ chính trang planner, trang web khác không đọc hay ghi được.
    const hosts = remote ? new Set(addresses()) : HOSTS;
    if (!hosts.has(req.headers.host) || (remote && !isPrivate((req.socket.remoteAddress || '').replace('::ffff:', '')))) return json(res, 403, { error: 'forbidden' });
    const origin = req.headers.origin;
    if (origin && origin !== `http://${req.headers.host}`) return json(res, 403, { error: 'forbidden' });

    const p = decodeURIComponent(new URL(req.url, url).pathname);

    if (remote) {
      if (req.method === 'POST' && p === '/api/login') return await login(req, res);
      if (!loggedIn(req)) {
        if (req.method === 'GET' && OPEN_FILES.includes(p)) return sendFile(res, PUBLIC, p, 'no-cache');
        if (req.method === 'GET' && p === '/') return sendFile(res, PUBLIC, 'login.html', 'no-store');
        return json(res, 401, { error: 'login' });
      }
    } else if (req.method === 'POST' && p === '/api/quit') {
      json(res, 200, { ok: true });
      setTimeout(() => process.exit(0), 100);
      return;
    } else if (req.method === 'PUT' && p === '/api/wifi') {
      const want = JSON.parse((await readBody(req, 1024)).toString('utf8'));
      if (want.newPin || !wifi.pin) newPin();
      if (want.on === true) await startLan();
      if (want.on === false) { stopLan(); lanError = ''; }
      wifi.on = !!lan;
      saveWifi();
      return json(res, 200, wifiInfo());
    }

    if (p === '/api/gcal' && req.method === 'GET') { const q = new URL(req.url, url).searchParams; return json(res, 200, await gcal.read(q.get('from'), q.get('to'), q.has('force'))); }
    if (p === '/api/gcal' && req.method === 'PUT' && !remote) return json(res, 200, await gcal.change(JSON.parse((await readBody(req, 4096)).toString('utf8')) || {}));

    if (req.method === 'GET' && p === '/api/rev') return json(res, 200, { rev });
    if (req.method === 'GET' && p === '/api/state') return json(res, 200, { app: 'planner', rev, tags: tags(), data: db, ...(remote ? {} : { dir: DATA, wifi: wifiInfo(), version: VERSION, outdated: fileVersion() !== VERSION }) });

    if (req.method === 'PUT' && p.startsWith('/api/doc/')) {
      const key = p.slice('/api/doc/'.length);
      if (!/^[a-z]+(\/[0-9]{4}(-[0-9]{1,2})?)?$/.test(key)) return json(res, 400, { error: 'bad key' });
      const value = JSON.parse((await readBody(req, MAX_JSON)).toString('utf8'));
      // Máy khác vừa sửa mục này: trả bản mới về để trang gộp lại, không ghi đè
      const seen = req.headers['x-base'];
      if (seen && seen !== tagOf(key)) return json(res, 409, { data: db[key] ?? null, tag: tagOf(key) });
      const before = db[key];
      db[key] = value;
      try { persist(); } catch (e) { db[key] = before; throw e; }
      return json(res, 200, { rev: ++rev, tag: tagOf(key) });
    }

    if (req.method === 'POST' && p === '/api/upload') {
      const buf = await readBody(req, MAX_IMAGE);
      const ext = imageExt(buf) || fontExt(buf) || lottieExt(buf);
      if (!ext) return json(res, 415, { error: 'Chỉ nhận ảnh PNG, JPG, WEBP, GIF, font TTF, OTF, WOFF hoặc Lottie' });
      const name = crypto.createHash('sha1').update(buf).digest('hex').slice(0, 20) + ext;
      fs.writeFileSync(path.join(UPLOADS, name), buf);
      return json(res, 200, { url: `/uploads/${name}` });
    }

    if (req.method === 'GET' && p === '/api/uploads') return json(res, 200, { files: fs.readdirSync(UPLOADS).filter((n) => UPLOAD_NAME.test(n)).map((name) => { const s = fs.statSync(path.join(UPLOADS, name)); return { name, size: s.size, time: s.mtimeMs }; }) });
    if (req.method === 'DELETE' && p.startsWith('/api/uploads/')) {
      const name = p.slice('/api/uploads/'.length);
      if (!UPLOAD_NAME.test(name)) return json(res, 400, { error: 'bad name' });
      fs.rmSync(path.join(UPLOADS, name), { force: true });
      return json(res, 200, { ok: true });
    }

    if (req.method !== 'GET') return json(res, 405, { error: 'method' });
    if (p.startsWith('/uploads/')) return sendFile(res, UPLOADS, p.slice(9), 'max-age=31536000, immutable');
    return sendFile(res, PUBLIC, p === '/' ? 'index.html' : p, 'no-cache');
  } catch (e) {
    if (!e.status) console.error(e);
    if (!res.headersSent) json(res, e.status || (e instanceof SyntaxError || e instanceof URIError ? 400 : 500), { error: e.message });
  }
}
const server = http.createServer((req, res) => handle(req, res, false));

/* Cổng đang bận: nếu là planner bản này thì chỉ mở trình duyệt, nếu là planner bản cũ còn chạy ngầm thì thay nó */
const run = (cmd) => new Promise((ok) => exec(cmd, { windowsHide: true }, (e, out) => ok(e ? '' : String(out))));
async function stopOld() {
  const r = await fetch(`${url}/api/quit`, { method: 'POST' }).catch(() => null);
  if (r?.ok) return true;
  if (process.platform !== 'win32') return false;
  // Bản cũ chưa có lệnh tắt: tìm đúng tiến trình đang giữ cổng này. Dữ liệu đã ghi xong sau mỗi lần sửa nên tắt được
  const row = (await run('netstat -ano -p tcp')).split(/\r?\n/).map((l) => l.trim().split(/\s+/)).find((c) => c[1] === `127.0.0.1:${PORT}` && /:0$/.test(c[2] || ''));
  return !!row && /^\d+$/.test(row[4]) && !!(await run(`taskkill /F /PID ${row[4]}`));
}
let tries = 0;
server.on('error', async (e) => {
  if (e.code !== 'EADDRINUSE') throw e;
  if (tries > 0 && tries < 10) { tries++; setTimeout(listen, 300); return; }
  const s = await fetch(`${url}/api/state`).then((r) => r.json()).catch(() => null);
  if (s?.app === 'planner' && s.version === VERSION) { console.log(`Planner đang chạy sẵn ở ${url}`); openBrowser(); return; }
  if (s?.app === 'planner' && tries === 0) {
    console.log('Đang thay planner bản cũ...');
    tries = 1;
    if (await stopOld()) { setTimeout(listen, 300); return; }
  }
  console.error(s?.app === 'planner' ? 'Planner bản cũ vẫn đang chạy. Đóng cửa sổ "My Planner" ở thanh taskbar rồi mở lại.' : `Cổng ${PORT} đang bị chương trình khác dùng. Đổi cổng bằng biến môi trường PORT.`);
  process.exitCode = 1;
});

const listen = () => server.listen(PORT, '127.0.0.1');
server.on('listening', () => {
  console.log(`Planner: ${url}\nDữ liệu: ${DATA}`);
  openBrowser();
  if (wifi.on) startLan().then(() => console.log(lan ? `Điện thoại: ${wifiInfo().urls.join('  ')}` : `Không bật được Wi-Fi: ${lanError}`));
});
listen();
