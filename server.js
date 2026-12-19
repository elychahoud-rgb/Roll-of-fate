const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const PORT = process.env.PORT || 3000;
// Set DATA_DIR to a Railway Volume mount (for example /data) so accounts survive redeploys.
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, 'data');
fs.mkdirSync(DATA_DIR, { recursive: true });
const DB_FILE = path.join(DATA_DIR, 'db.json');
const PAGE = path.join(__dirname, 'index.html');

let db = { users: {}, sessions: {}, trades: {}, nextTrade: 1 };
try { db = Object.assign(db, JSON.parse(fs.readFileSync(DB_FILE, 'utf8'))); } catch (e) {}
let dirty = false;
function flush() {
  if (!dirty) return;
  dirty = false;
  const tmp = DB_FILE + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(db));
  fs.renameSync(tmp, DB_FILE);
}
const persist = () => { dirty = true; };
setInterval(flush, 2000);
['SIGTERM', 'SIGINT'].forEach(s => process.on(s, () => { flush(); process.exit(0); }));

const send = (res, code, obj) => {
  res.writeHead(code, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(obj));
};
const fail = (res, code, msg) => send(res, code, { error: msg });

function readBody(req) {
  return new Promise((resolve, reject) => {
    let n = 0; const chunks = [];
    req.on('data', c => { n += c.length; if (n > 200000) { reject(new Error('too big')); req.destroy(); } else chunks.push(c); });
    req.on('end', () => { try { resolve(chunks.length ? JSON.parse(Buffer.concat(chunks).toString()) : {}); } catch (e) { reject(new Error('bad json')); } });
    req.on('error', reject);
  });
}

// ---- helpers
const NAME_RE = /^[A-Za-z0-9_]{3,16}$/;
const key = n => String(n || '').toLowerCase();
const hashPw = (pw, salt) => crypto.scryptSync(pw, salt, 32);
const bad = new Map(); // ip -> [timestamps of failed logins]
function tooMany(ip) {
  const now = Date.now();
  const a = (bad.get(ip) || []).filter(t => now - t < 10 * 60000);
  bad.set(ip, a);
  return a.length >= 10;
}
const noteFail = ip => bad.set(ip, [...(bad.get(ip) || []), Date.now()]);

function newSession(u) {
  const t = crypto.randomBytes(32).toString('hex');
  db.sessions[t] = { u, t: Date.now() };
  persist();
  return t;
}
function authUser(req) {
  const h = req.headers.authorization || '';
  const t = h.startsWith('Bearer ') ? h.slice(7) : '';
  const s = db.sessions[t];
  if (!s || Date.now() - s.t > 30 * 86400000) return null;
  return db.users[s.u] ? { k: s.u, u: db.users[s.u] } : null;
}

const RANKS = ['', 'admin', 'headadmin', 'owner', 'creator'];
const ITEM_RE = /^([a-z]{2,12}\.)?\d-[^|*]{1,30}(\*[a-z]{3,10})?$/;
const THEME_RE = /^[a-z]{2,12}$/;
const isCount = n => Number.isInteger(n) && n >= 0 && n <= 1e12;
function cleanState(s) {
  if (!s || typeof s !== 'object') return null;
  const num = v => (typeof v === 'number' && isFinite(v) && v >= 0 ? v : 0);
  const out = { coins: num(s.coins), credits: Math.floor(num(s.credits)), rolls: Math.floor(num(s.rolls)), lv: {}, found: {}, used: {}, rank: RANKS.includes(s.rank) ? s.rank : '' };
  for (const k of ['luck', 'speed', 'bonus', 'auto']) out.lv[k] = Math.floor(num((s.lv || {})[k]));
  let n = 0;
  for (const [k, v] of Object.entries(s.found || {})) {
    if (n++ > 3000) break;
    if (ITEM_RE.test(k) && isCount(v) && v > 0) out.found[k] = v;
  }
  out.theme = THEME_RE.test(s.theme) ? s.theme : 'classic';
  out.avatar = THEME_RE.test(s.avatar) ? s.avatar : 'rookie';
  out.avatars = (Array.isArray(s.avatars) ? s.avatars : []).filter(x => typeof x === 'string' && THEME_RE.test(x)).slice(0, 30);
  out.themes = (Array.isArray(s.themes) ? s.themes : []).filter(x => typeof x === 'string' && THEME_RE.test(x)).slice(0, 20);
  out.rebirths = Math.min(1e6, Math.floor(num(s.rebirths)));
  out.ips = Math.min(1e30, num(s.ips));
  const hi = s.hi || {};
  out.hi = { tier: Number.isInteger(hi.tier) && hi.tier >= -1 && hi.tier <= 7 ? hi.tier : -1, mut: Math.min(20000, Math.floor(num(hi.mut))), ips: Math.min(1e30, num(hi.ips)) };
  out.ach = {}; n = 0;
  for (const [k, v] of Object.entries(s.ach || {})) { if (n++ > 80) break; if (/^[a-z0-9_]{2,24}$/.test(k) && (v === 1 || v === 2)) out.ach[k] = v; }
  const dl = s.daily || {};
  out.daily = { last: /^\d{4}-\d{2}-\d{2}$/.test(dl.last) ? dl.last : '', streak: Math.min(1e5, Math.floor(num(dl.streak))) };
  const q = s.q || {};
  out.q = { day: /^\d{4}-\d{2}-\d{2}$/.test(q.day) ? q.day : '', prog: {}, claimed: {} };
  n = 0;
  for (const [k, v] of Object.entries(q.prog || {})) { if (n++ > 10) break; if (/^[a-z0-9_]{2,24}$/.test(k)) out.q.prog[k] = Math.min(1e9, Math.floor(num(v))); }
  n = 0;
  for (const k of Object.keys(q.claimed || {})) { if (n++ > 10) break; if (/^[a-z0-9_]{2,24}$/.test(k)) out.q.claimed[k] = 1; }
  n = 0;
  for (const k of Object.keys(s.used || {})) { if (n++ > 500) break; if (/^[0-9a-f]{12}$/.test(k)) out.used[k] = 1; }
  return out;
}
function cleanSide(side) {
  const items = {}; let n = 0;
  for (const [k, v] of Object.entries((side && side.items) || {})) {
    if (n++ >= 10) break;
    if (ITEM_RE.test(k) && Number.isInteger(v) && v > 0 && v <= 1e6) items[k] = v;
  }
  const credits = isCount(side && side.credits) ? side.credits : 0;
  return { items, credits };
}
const sideEmpty = s => !s.credits && !Object.keys(s.items).length;
function owns(user, side) {
  const st = user.state; if (!st) return false;
  if ((st.credits || 0) < side.credits) return false;
  return Object.entries(side.items).every(([k, v]) => (st.found[k] || 0) >= v);
}
function move(from, to, side) {
  from.state.credits -= side.credits; to.state.credits += side.credits;
  for (const [k, v] of Object.entries(side.items)) {
    from.state.found[k] -= v; if (from.state.found[k] <= 0) delete from.state.found[k];
    to.state.found[k] = (to.state.found[k] || 0) + v;
  }
}
const arrDel = (a, v) => { const i = a.indexOf(v); if (i >= 0) a.splice(i, 1); };

function meView(k, u) {
  const trades = Object.values(db.trades)
    .filter(t => t.from === k || t.to === k)
    .sort((a, b) => b.id - a.id).slice(0, 30)
    .map(t => ({ id: t.id, from: db.users[t.from].name, to: db.users[t.to].name, give: t.give, want: t.want, status: t.status, mine: t.from === k }));
  const nm = x => db.users[x] ? db.users[x].name : x;
  const av = {};
  [].concat(u.friends, u.incoming, u.outgoing).forEach(x => { const o = db.users[x]; if (o && o.state && o.state.avatar) av[o.name] = o.state.avatar; });
  return { user: u.name, ver: u.ver, state: u.state, av, friends: u.friends.map(nm), incoming: u.incoming.map(nm), outgoing: u.outgoing.map(nm), trades };
}

// ---- API
async function api(req, res, route) {
  const ip = (req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim();
  let body = {};
  if (req.method !== 'GET') { try { body = await readBody(req); } catch (e) { return fail(res, 400, e.message); } }

  if (route === 'register') {
    if (tooMany(ip)) return fail(res, 429, 'Too many attempts. Try again later.');
    const name = String(body.user || ''), pw = String(body.pass || '');
    if (!NAME_RE.test(name)) return fail(res, 400, 'Username: 3-16 letters, numbers or _');
    if (pw.length < 6 || pw.length > 64) return fail(res, 400, 'Password must be 6-64 characters');
    if (db.users[key(name)]) { noteFail(ip); return fail(res, 409, 'That username is taken'); }
    if (Object.keys(db.users).length >= 5000) return fail(res, 503, 'Server is full');
    const salt = crypto.randomBytes(16).toString('hex');
    db.users[key(name)] = { name, salt, hash: hashPw(pw, salt).toString('hex'), state: cleanState(body.state) || cleanState({}), ver: 0, friends: [], incoming: [], outgoing: [] };
    persist();
    return send(res, 200, { token: newSession(key(name)) });
  }
  if (route === 'login') {
    if (tooMany(ip)) return fail(res, 429, 'Too many attempts. Try again later.');
    const u = db.users[key(body.user)];
    let ok = false;
    if (u) { try { ok = crypto.timingSafeEqual(hashPw(String(body.pass || ''), u.salt), Buffer.from(u.hash, 'hex')); } catch (e) {} }
    if (!ok) { noteFail(ip); return fail(res, 401, 'Wrong username or password'); }
    return send(res, 200, { token: newSession(key(body.user)) });
  }

  const a = authUser(req);
  if (!a) return fail(res, 401, 'Please sign in');
  const { k, u } = a;

  if (route === 'logout') { delete db.sessions[(req.headers.authorization || '').slice(7)]; persist(); return send(res, 200, { ok: true }); }
  if (route === 'me') return send(res, 200, meView(k, u));
  if (route === 'leaderboard') {
    const all = Object.values(db.users).filter(x => x.state).map(x => ({ name: x.name, av: x.state.avatar || 'rookie', s: x.state }));
    const rareKey = s => (s.hi && s.hi.tier >= 0 ? (s.hi.tier + 1) * 1e6 + (s.hi.mut || 0) : 0);
    const cats = { ips: s => s.ips || 0, rebirths: s => s.rebirths || 0, rare: rareKey };
    const out = { me: {} };
    for (const [c, f] of Object.entries(cats)) {
      const rows = all.map(x => ({ name: x.name, av: x.av, v: f(x.s) })).filter(r => r.v > 0).sort((a, b) => b.v - a.v);
      out[c] = rows.slice(0, 10);
      const i = rows.findIndex(r => r.name === u.name);
      out.me[c] = i >= 0 ? i + 1 : 0;
    }
    return send(res, 200, out);
  }
  if (route === 'state') {
    if (body.ver !== u.ver) return fail(res, 409, 'Out of date');
    const s = cleanState(body.state); if (!s) return fail(res, 400, 'Bad state');
    u.state = s; persist();
    return send(res, 200, { ok: true, ver: u.ver });
  }

  if (route === 'friend/request') {
    const tk = key(body.user), t = db.users[tk];
    if (!t) return fail(res, 404, 'No player with that username');
    if (tk === k) return fail(res, 400, "You can't add yourself");
    if (u.friends.includes(tk)) return fail(res, 400, 'Already friends');
    if (u.incoming.includes(tk)) { // they already asked me: accept
      arrDel(u.incoming, tk); arrDel(t.outgoing, k); u.friends.push(tk); t.friends.push(k);
    } else if (!t.incoming.includes(k)) {
      if (t.incoming.length >= 50) return fail(res, 400, 'That player has too many requests');
      t.incoming.push(k); u.outgoing.push(tk);
    }
    persist(); return send(res, 200, { ok: true });
  }
  if (route === 'friend/respond') {
    const tk = key(body.user), t = db.users[tk];
    if (!t || !u.incoming.includes(tk)) return fail(res, 404, 'No such request');
    arrDel(u.incoming, tk); arrDel(t.outgoing, k);
    if (body.accept) { u.friends.push(tk); t.friends.push(k); }
    persist(); return send(res, 200, { ok: true });
  }
  if (route === 'friend/remove') {
    const tk = key(body.user), t = db.users[tk];
    arrDel(u.friends, tk); arrDel(u.outgoing, tk); arrDel(u.incoming, tk);
    if (t) { arrDel(t.friends, k); arrDel(t.outgoing, k); arrDel(t.incoming, k); }
    persist(); return send(res, 200, { ok: true });
  }

  if (route === 'trade/offer') {
    const tk = key(body.to), t = db.users[tk];
    if (!t || !u.friends.includes(tk)) return fail(res, 400, 'You can only trade with friends');
    const give = cleanSide(body.give), want = cleanSide(body.want);
    if (sideEmpty(give) && sideEmpty(want)) return fail(res, 400, 'The offer is empty');
    if (!owns(u, give)) return fail(res, 400, "You don't have everything you are offering");
    if (Object.values(db.trades).filter(x => x.from === k && x.status === 'pending').length >= 20) return fail(res, 400, 'Too many open offers');
    const id = db.nextTrade++;
    db.trades[id] = { id, from: k, to: tk, give, want, status: 'pending', t: Date.now() };
    // keep the table small: drop finished trades older than 7 days
    for (const [i, x] of Object.entries(db.trades)) if (x.status !== 'pending' && Date.now() - x.t > 7 * 86400000) delete db.trades[i];
    persist(); return send(res, 200, { ok: true, id });
  }
  if (route === 'trade/cancel') {
    const t = db.trades[body.id];
    if (!t || t.from !== k || t.status !== 'pending') return fail(res, 404, 'No such open offer');
    t.status = 'cancelled'; t.t = Date.now(); persist(); return send(res, 200, { ok: true });
  }
  if (route === 'trade/respond') {
    const t = db.trades[body.id];
    if (!t || t.to !== k || t.status !== 'pending') return fail(res, 404, 'No such open offer');
    t.t = Date.now();
    if (!body.accept) { t.status = 'declined'; persist(); return send(res, 200, { ok: true }); }
    const from = db.users[t.from];
    if (!from || !u.friends.includes(t.from)) { t.status = 'failed'; persist(); return fail(res, 400, 'You are no longer friends'); }
    if (!owns(from, t.give)) { t.status = 'failed'; persist(); return fail(res, 400, 'The sender no longer has those items'); }
    if (!owns(u, t.want)) return fail(res, 400, "You don't have everything they asked for");
    move(from, u, t.give); move(u, from, t.want);
    from.ver++; u.ver++; t.status = 'done';
    persist(); return send(res, 200, { ok: true });
  }
  return fail(res, 404, 'Unknown route');
}

http.createServer((req, res) => {
  const p = new URL(req.url, 'http://x').pathname;
  if (p === '/healthz') { res.writeHead(200); return res.end('ok'); }
  if (p.startsWith('/api/')) return api(req, res, p.slice(5)).catch(() => fail(res, 500, 'Server error'));
  if (p === '/' || p === '/index.html') {
    return fs.readFile(PAGE, (err, data) => {
      if (err) { res.writeHead(500); return res.end('Error'); }
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache' });
      res.end(data);
    });
  }
  res.writeHead(404); res.end('Not found');
}).listen(PORT, () => console.log('Roll of Fate on port ' + PORT));
