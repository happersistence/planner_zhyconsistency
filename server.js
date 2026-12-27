// Planner server: không cần cài thêm gói nào, chỉ cần Node.js.
//   node server.js          chạy ở http://localhost:4321
//   node server.js --open   chạy và mở trình duyệt
// Dữ liệu nằm ở <thư mục người dùng>/planner-data (đổi bằng biến môi trường PLANNER_DATA).
const http = require('http');
const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');
const { exec } = require('child_process');

const PORT = Number(process.env.PORT) || 4321;
const PUBLIC = path.join(__dirname, 'public');
const DATA = process.env.PLANNER_DATA || path.join(os.homedir(), 'planner-data');
const UPLOADS = path.join(DATA, 'uploads');
const BACKUPS = path.join(DATA, 'backups');
const DB_FILE = path.join(DATA, 'planner.json');
const KEEP_BACKUPS = 30;
const MAX_JSON = 5 * 1024 * 1024;
const MAX_IMAGE = 20 * 1024 * 1024;

const MIME = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.gif': 'image/gif', '.woff2': 'font/woff2',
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

function json(res, status, body) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(body));
}

function sendFile(res, root, rel, cache) {
  const file = path.normalize(path.join(root, rel));
  const type = MIME[path.extname(file).toLowerCase()];
  if (!file.startsWith(root + path.sep) || !type) return json(res, 404, { error: 'not found' });
  fs.readFile(file, (err, buf) => {
    if (err) return json(res, 404, { error: 'not found' });
    res.writeHead(200, { 'Content-Type': type, 'Cache-Control': cache, 'X-Content-Type-Options': 'nosniff' });
    res.end(buf);
  });
}

const HOSTS = new Set([`localhost:${PORT}`, `127.0.0.1:${PORT}`]);

const server = http.createServer(async (req, res) => {
  try {
    // Chỉ nhận yêu cầu từ chính trang planner, trang web khác không đọc hay ghi được.
    if (!HOSTS.has(req.headers.host)) return json(res, 403, { error: 'forbidden' });
    const origin = req.headers.origin;
    if (origin && !HOSTS.has(origin.replace(/^http:\/\//, ''))) return json(res, 403, { error: 'forbidden' });

    const p = decodeURIComponent(new URL(req.url, url).pathname);

    if (req.method === 'GET' && p === '/api/state') return json(res, 200, { app: 'planner', rev, data: db, dir: DATA });

    if (req.method === 'PUT' && p.startsWith('/api/doc/')) {
      const key = p.slice('/api/doc/'.length);
      if (!/^[a-z]+(\/[0-9]{4}(-[0-9]{1,2})?)?$/.test(key)) return json(res, 400, { error: 'bad key' });
      const value = JSON.parse((await readBody(req, MAX_JSON)).toString('utf8'));
      const before = db[key];
      db[key] = value;
      try { persist(); } catch (e) { db[key] = before; throw e; }
      return json(res, 200, { rev: ++rev });
    }

    if (req.method === 'POST' && p === '/api/upload') {
      const buf = await readBody(req, MAX_IMAGE);
      const ext = imageExt(buf);
      if (!ext) return json(res, 415, { error: 'Chỉ nhận ảnh PNG, JPG, WEBP hoặc GIF' });
      const name = crypto.createHash('sha1').update(buf).digest('hex').slice(0, 20) + ext;
      fs.writeFileSync(path.join(UPLOADS, name), buf);
      return json(res, 200, { url: `/uploads/${name}` });
    }

    if (req.method !== 'GET') return json(res, 405, { error: 'method' });
    if (p.startsWith('/uploads/')) return sendFile(res, UPLOADS, p.slice(9), 'max-age=31536000, immutable');
    return sendFile(res, PUBLIC, p === '/' ? 'index.html' : p, 'no-cache');
  } catch (e) {
    console.error(e);
    if (!res.headersSent) json(res, e.status || (e instanceof SyntaxError || e instanceof URIError ? 400 : 500), { error: e.message });
  }
});

server.on('error', (e) => {
  if (e.code !== 'EADDRINUSE') throw e;
  // Có thể planner đang chạy sẵn: khi đó chỉ cần mở trình duyệt.
  fetch(`${url}/api/state`).then((r) => r.json()).then((s) => {
    if (s.app !== 'planner') throw new Error();
    console.log(`Planner đang chạy sẵn ở ${url}`);
    openBrowser();
  }).catch(() => {
    console.error(`Cổng ${PORT} đang bị chương trình khác dùng. Đổi cổng bằng biến môi trường PORT.`);
    process.exitCode = 1;
  });
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`Planner: ${url}\nDữ liệu: ${DATA}`);
  openBrowser();
});
