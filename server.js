const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const G = require('./game.js');
G.rnd = () => crypto.randomInt(0, 281474976710655) / 281474976710655;

const PORT = process.env.PORT || 3000;
// Set DATA_DIR to a Railway Volume mount (for example /data) so accounts survive redeploys.
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, 'data');
fs.mkdirSync(DATA_DIR, { recursive: true });
const DB_FILE = path.join(DATA_DIR, 'db.json');
const PAGE = path.join(__dirname, 'index.html');
const GAME = path.join(__dirname, 'game.js');

let db = { users: {}, sessions: {}, trades: {}, nextTrade: 1, codes: {}, giftKey: '' };
let loaded = false;
for (const f of [DB_FILE, DB_FILE + '.bak']) {
  if (loaded) break;
  try { db = Object.assign(db, JSON.parse(fs.readFileSync(f, 'utf8'))); loaded = true; if (f !== DB_FILE) console.error('Recovered data from backup'); } catch (e) {}
}
if (!db.giftKey) { db.giftKey = crypto.randomBytes(24).toString('hex'); }
const GIFT_KEY = process.env.GIFT_KEY || db.giftKey;
for (const u of Object.values(db.users)) { u.state = G.norm(u.state); G.trackHi(u.state); u.acc = Date.now(); }
let dirty = true;
function flush() {
  if (!dirty) return;
  dirty = false;
  const tmp = DB_FILE + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(db));
  fs.renameSync(tmp, DB_FILE);
}
const persist = () => { dirty = true; };
setInterval(flush, 2000);
// keep a backup copy every 10 minutes so a bad write can never lose every account
setInterval(() => { try { if (fs.existsSync(DB_FILE)) fs.copyFileSync(DB_FILE, DB_FILE + '.bak'); } catch (e) {} }, 10 * 60 * 1000);
process.on('uncaughtException', e => console.error('uncaught', e));
process.on('unhandledRejection', e => console.error('unhandled', e));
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
const regs = new Map();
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
  return db.users[s.u] && !db.users[s.u].banned ? { k: s.u, u: db.users[s.u] } : null;
}

const RANKS = ['', 'admin', 'headadmin', 'owner', 'creator'];
const ITEM_RE = /^([a-z]{2,12}\.)?\d-[^|*]{1,30}(\*[a-z]{3,10})?$/;
const THEME_RE = /^[a-z]{2,12}$/;
const isCount = n => Number.isInteger(n) && n >= 0 && n <= 1e12;
const cleanState = s => (s && typeof s === 'object' ? G.norm(s) : null);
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
  const titles = {}; [u.name].concat(u.friends.map(nm)).forEach(n => { const o = db.users[key(n)]; if (o && o.state) titles[n] = G.title(o.state, o.champ); });
  return { user: u.name, offline: Math.floor(u.pendOff || 0), titles, needEmail: !u.email, ver: u.ver, state: u.state, av, friends: u.friends.map(nm), incoming: u.incoming.map(nm), outgoing: u.outgoing.map(nm), trades };
}


// ---- boss fights: a boss appears for 10 minutes every 30 minutes; all players share its health.
const BOSSES = [
  { n: 'Slime King', e: '👑', hp: 6000 }, { n: 'Stone Golem', e: '🗿', hp: 15000 }, { n: 'Frost Wyrm', e: '🐉', hp: 40000 },
  { n: 'Shadow Reaper', e: '💀', hp: 100000 }, { n: 'Storm Titan', e: '⚡', hp: 250000 }, { n: 'Void Devourer', e: '🌀', hp: 600000 },
  { n: 'Cosmic Leviathan', e: '🐙', hp: 1500000 },
  { n: 'Lava Colossus', e: '🌋', hp: 4000000 }, { n: 'Clockwork Hydra', e: '🦑', hp: 10000000 }, { n: 'The Final Dice', e: '🎲', hp: 30000000 }
];
const BOSS_MODS = [{ id: '', n: '', dm: 1, rw: 1 }, { id: 'armor', n: '🛡️ Armored (damage ÷2, rewards ×1.75)', dm: 0.5, rw: 1.75 }, { id: 'frenzy', n: '🔥 Frenzied (damage ×2, rewards ×0.75)', dm: 2, rw: 0.75 }, { id: 'gold', n: '💰 Golden (rewards ×2)', dm: 1, rw: 2 }];
const bossMod = slot => BOSS_MODS[Math.floor(slot / BOSSES.length) % BOSS_MODS.length];
const BOSS_PERIOD = 30 * 60000, BOSS_LEN = 10 * 60000;
const bossDmg = (S, slot) => Math.max(1, Math.floor(10 * (1 + S.rebirths * 0.5) * (1 + S.lv.bonus * 0.25) * (1 + Math.log10(1 + (S.ips || 0))) * (1 + G.petB(S, 'boss')) * (1 + 0.05 * S.gb) * G.event(Date.now()).boss * bossMod(slot).dm));
function bossRun(slot) {
  if (!db.boss) db.boss = {};
  if (!db.boss[slot]) {
    db.boss[slot] = { hp: BOSSES[slot % BOSSES.length].hp, dmg: {} };
    Object.keys(db.boss).map(Number).sort((a, z) => a - z).slice(0, -6).forEach(x => delete db.boss[x]);
  }
  return db.boss[slot];
}
function bossView(u, now) {
  const slot = Math.floor(now / BOSS_PERIOD), into = now % BOSS_PERIOD, active = into < BOSS_LEN;
  const b = BOSSES[slot % BOSSES.length], run = active ? bossRun(slot) : null;
  const claim = Object.keys(db.boss || {}).map(Number).filter(x => db.boss[x].hp <= 0 && db.boss[x].dmg[u.name] > 0 && !u.state.bc.includes(x)).map(x => ({ slot: x, n: BOSSES[x % BOSSES.length].n, e: BOSSES[x % BOSSES.length].e }));
  const out = { active, next: active ? 0 : BOSS_PERIOD - into, left: active ? BOSS_LEN - into : 0, slot, boss: { n: b.n, e: b.e, max: b.hp }, claim, dmg: bossDmg(u.state, slot), mod: bossMod(slot).n, ev: { n: G.event(now).n, e: G.event(now).e, d: G.event(now).d } };
  if (run) { out.hp = Math.max(0, run.hp); out.my = run.dmg[u.name] || 0; out.top = Object.entries(run.dmg).sort((a, z) => z[1] - a[1]).slice(0, 5).map(([name, d]) => ({ name, d })); }
  return out;
}
// ---- seasons: the top 3 of last month become Season Champions
function settleSeason(now) {
  const d = new Date(now); d.setUTCDate(1); d.setUTCMonth(d.getUTCMonth() - 1);
  const prev = d.toISOString().slice(0, 7);
  if (!db.champs) db.champs = {};
  if (db.champs[prev]) return;
  const rows = Object.values(db.users).filter(x => x.state && x.state.sea && x.state.sea.m === prev && x.state.sea.s > 0).sort((a, z) => z.state.sea.s - a.state.sea.s).slice(0, 3);
  db.champs[prev] = rows.map(x => x.name);
  rows.forEach(x => { x.champ = (x.champ || 0) + 1; x.state.credits += 5000; x.ver++; });
  persist();
}


// ---- guilds
const guildOf = u => (u.guild && db.guilds && db.guilds[u.guild]) || null;
const guildSize = u => { const g = guildOf(u); return g ? Math.min(20, g.members.length) : 0; };
const guildName = n => String(n || '').trim().replace(/\s+/g, ' ');


// ---- player market
const marketOf = u => (db.market || []).filter(l => l.seller === u.name);
const ACT_MARKET = {
  'market/list': (S, b, c) => {
    const k = String(b.key || ''), price = Math.floor(Number(b.price));
    if (!(S.found[k] > 0) || !G.oddsOfKey(k)) return { error: 'You do not own that card' };
    if (!(price >= 1 && price <= 1e9)) return { error: 'Price must be 1 to 1,000,000,000 credits' };
    if (!db.market) db.market = [];
    if (marketOf(c.u).length >= 3) return { error: 'You can have 3 listings at once' };
    S.found[k]--; if (!S.found[k]) delete S.found[k];
    db.market.push({ id: crypto.randomBytes(5).toString('hex'), seller: c.u.name, key: k, price, t: c.now });
    return { ok: true };
  },
  'market/cancel': (S, b, c) => {
    const i = (db.market || []).findIndex(l => l.id === b.id && l.seller === c.u.name);
    if (i < 0) return { error: 'Listing not found' };
    const l = db.market.splice(i, 1)[0]; S.found[l.key] = (S.found[l.key] || 0) + 1; return { ok: true };
  },
  'market/buy': (S, b, c) => {
    const i = (db.market || []).findIndex(l => l.id === b.id);
    if (i < 0) return { error: 'Already sold' };
    const l = db.market[i];
    if (l.seller === c.u.name) return { error: 'That is your own listing' };
    if (S.rank !== 'creator') { if (S.credits < l.price) return { error: 'Not enough credits' }; S.credits -= l.price; }
    db.market.splice(i, 1);
    S.found[l.key] = (S.found[l.key] || 0) + 1;
    const sel = db.users[key(l.seller)];
    if (sel && sel.state) { sel.state.credits += Math.floor(l.price * 0.95); sel.ver++; }
    const p = G.parseKey(l.key.split('*')[0]); if (p) S.hi.tier = Math.max(S.hi.tier, p.ti);
    return { ok: true };
  }
};


// ---- password reset by email (sends through Resend: set RESEND_API_KEY and MAIL_FROM on the server)
async function sendMail(to, subject, text) {
  if (!process.env.RESEND_API_KEY) { console.log('[mail not configured] to=' + to + ' :: ' + text); return false; }
  try {
    const r = await fetch('https://api.resend.com/emails', { method: 'POST', headers: { Authorization: 'Bearer ' + process.env.RESEND_API_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: process.env.MAIL_FROM || 'Roll of Fate <onboarding@resend.dev>', to: [to], subject, text }) });
    if (!r.ok) console.error('mail failed', r.status, await r.text());
    return r.ok;
  } catch (e) { console.error('mail error', e); return false; }
}
const resetHits = {};

// ---- game actions (the server is the only place game state changes)
const hashHex = t => crypto.createHash('sha256').update(t).digest('hex');
const RANK_HASH = {
  admin: '2420fcb50911b7c2c5115c77dc8cc3a63e80bd8c87eba7118edcd2fda0a884cd',
  headadmin: '959b1c4764333ffe11106e2af5f1fbbf57646dcfdf09c46e53573ededef268f2',
  owner: '10f0e72ba9c426bf325f18754b7b4e345802b2deb75136e93044b46d8a07c870',
  creator: '5efe3cfdf69a7121da173bcdbe44671cfcba00aab0db0e87b682e3f8d3ecbb7d'
};
const b64e = s => Buffer.from(s).toString('base64url');
const sign = p => crypto.createHmac('sha256', GIFT_KEY).update(p).digest('hex').slice(0, 16);
const makeGift = (type, val) => { const p = type + '|' + val + '|' + crypto.randomBytes(6).toString('hex'); return 'RG-' + b64e(p) + '.' + sign(p); };
function accrue(u, now) {
  const S = u.state, dt = Math.min(12, Math.max(0, (now - (u.acc || now)) / 1000));
  u.acc = now;
  const gap = (now - (u.lastSeen || now)) / 1000;
  if (gap > 120) u.pendOff = (u.pendOff || 0) + G.income(S) * Math.min(gap, 7200) * 0.5;
  u.lastSeen = now;
  const inc = G.income(S); S.coins += inc * dt; G.trackHi(S);
}
const ACTIONS = {
  ping: (S, b, c) => ({ ok: true }),
  'offline/claim': (S, b, c) => { const g = Math.floor(c.u.pendOff || 0); c.u.pendOff = 0; S.coins += g; return { ok: true, gain: g }; },
  roll: (S, b, c) => {
    const min = G.delay(S) * 0.5;
    if (c.u.lastRoll && c.now - c.u.lastRoll < min) return { error: 'Too fast' };
    c.u.lastRoll = c.now;
    const r = G.roll(S, c.now);
    const mu = r.mu && G.MUT[r.mu];
    if (r.ti >= 6 || (mu && mu.o >= 20000)) {
      const it = G.THEMES[S.theme].items[r.ti][r.j];
      if (!db.feed) db.feed = [];
      db.feed.push({ n: c.u.name, e: it[0], c: it[1], ti: r.ti, mu: r.mu || '', t: c.now });
      if (db.feed.length > 30) db.feed.splice(0, db.feed.length - 30);
    }
    return { ok: true, result: r };
  },
  upgrade: (S, b) => G.upgrade(S, String(b.id)),
  'theme/unlock': (S, b) => G.unlockTheme(S, String(b.id)),
  'theme/set': (S, b) => G.setTheme(S, String(b.id)),
  'flip': (S, b) => G.flip(S, b.bet),
  'chest/open': S => G.openChest(S),
  'pet/hatch': S => G.hatch(S),
  'pet/equip': (S, b) => G.petEquip(S, String(b.id || '')),
  'guild/create': (S, b, c) => {
    const nm = guildName(b.name), k2 = nm.toLowerCase();
    if (c.u.guild && guildOf(c.u)) return { error: 'Leave your guild first' };
    if (!/^[A-Za-z0-9 _]{3,16}$/.test(nm)) return { error: 'Guild name: 3-16 letters, numbers, spaces' };
    if (!db.guilds) db.guilds = {};
    if (db.guilds[k2]) return { error: 'That guild name is taken' };
    if (S.rank !== 'creator') { if (S.credits < 500) return { error: 'Creating a guild costs 500 credits' }; S.credits -= 500; }
    db.guilds[k2] = { name: nm, owner: key(c.u.name), members: [key(c.u.name)] }; c.u.guild = k2; return { ok: true };
  },
  'guild/join': (S, b, c) => {
    if (c.u.guild && guildOf(c.u)) return { error: 'Leave your guild first' };
    const g = db.guilds && db.guilds[guildName(b.name).toLowerCase()];
    if (!g) return { error: 'No such guild' };
    if (g.members.length >= 20) return { error: 'That guild is full (20 members)' };
    g.members.push(key(c.u.name)); c.u.guild = guildName(b.name).toLowerCase(); return { ok: true };
  },
  'guild/leave': (S, b, c) => {
    const g = guildOf(c.u); if (!g) return { error: 'You are not in a guild' };
    g.members = g.members.filter(x => x !== key(c.u.name));
    if (!g.members.length) delete db.guilds[c.u.guild]; else if (g.owner === key(c.u.name)) g.owner = g.members[0];
    c.u.guild = ''; return { ok: true };
  },
  'inv/upgrade': S => G.invUpgrade(S),
  'market/list': (S, b, c) => ACT_MARKET['market/list'](S, b, c),
  'market/cancel': (S, b, c) => ACT_MARKET['market/cancel'](S, b, c),
  'market/buy': (S, b, c) => ACT_MARKET['market/buy'](S, b, c),
  'craft': (S, b) => G.craft(S, String(b.key || '')),
  'index/claim': (S, b) => G.claimIndex(S, b.n),
  'merchant/buy': (S, b, c) => G.buyMerchant(S, b.i, c.now),
  'dshop/buy': (S, b, c) => G.buyShop(S, b.i, c.now),
  'boss/claim': (S, b, c) => {
    const slot = Math.floor(+b.slot), run = db.boss && db.boss[slot];
    if (!run || run.hp > 0 || !(run.dmg[c.u.name] > 0)) return { error: 'Nothing to claim' };
    if (S.bc.includes(slot)) return { error: 'Already claimed' };
    const bi = slot % BOSSES.length, tier = bi + 1;
    const top = Object.entries(run.dmg).sort((a, z) => z[1] - a[1])[0][0] === c.u.name;
    const rw = bossMod(slot).rw, cr = Math.ceil(150 * tier * (top ? 2 : 1) * rw), pts = Math.max(1000, Math.ceil(G.income(S) * 600 * tier * rw)), ch = Math.ceil((tier + (top ? 2 : 0)) * rw);
    S.credits += cr; S.coins += pts; S.chests = Math.min(999, S.chests + ch); S.bc.push(slot);
    return { ok: true, credits: cr, points: pts, chests: ch, top };
  },
  'wheel/spin': (S, b, c) => G.spinWheel(S, c.now),
  'vault/buy': (S, b) => G.buyVault(S, String(b.id), !!b.max),
  'potion/buy': (S, b) => G.buyPotion(S, String(b.id)),
  'avatar/buy': (S, b) => G.buyAvatar(S, String(b.id)),
  'avatar/equip': (S, b) => G.equipAvatar(S, String(b.id)),
  rebirth: (S, b) => G.rebirth(S, !!b.max),
  daily: (S, b, c) => G.daily(S, c.now),
  'quest/claim': (S, b, c) => G.claimQuest(S, String(b.id), c.now),
  'ach/claim': (S, b) => G.claimAch(S, String(b.id)),
  reset: (S, b, c) => { c.u.state = G.fresh(); return { ok: true }; },
  redeem: (S, b, c) => {
    const raw = String(b.code || '').trim();
    const bad = { error: 'Invalid code.' };
    if (!raw.startsWith('RG-') || !raw.includes('.')) return bad;
    const [bb, sg] = raw.slice(3).split('.');
    let p; try { p = Buffer.from(bb, 'base64url').toString(); } catch (e) { return bad; }
    const want = sign(p);
    if (!sg || sg.length !== want.length || !crypto.timingSafeEqual(Buffer.from(sg), Buffer.from(want))) return bad;
    const [type, val, nc] = p.split('|');
    if (db.codes[nc]) return { error: 'That code was already used.' };
    if (type === 'c') { const n = Math.floor(+val); if (!(n > 0 && n < 1e18)) return bad; S.credits += n; db.codes[nc] = c.u.name; return { ok: true, msg: 'Got ' + n.toLocaleString() + ' credits!' }; }
    if (type === 'r' && G.RANKS[val] && val !== 'creator') { S.rank = val; db.codes[nc] = c.u.name; return { ok: true, msg: 'You are now ' + G.RANKS[val].n + '!' }; }
    return bad;
  },
  'staff/login': (S, b, c) => {
    if (tooMany('s' + c.ip)) return { error: 'Too many attempts. Try later.' };
    const h = hashHex(String(b.code || '').trim());
    const k = Object.keys(RANK_HASH).find(x => RANK_HASH[x] === h);
    if (!k) { noteFail('s' + c.ip); return { error: 'Wrong code' }; }
    S.rank = k; return { ok: true };
  },
  'staff/logout': S => { S.rank = ''; return { ok: true }; },
  'staff/points': (S, b) => {
    const r = G.RANKS[S.rank]; if (!r) return { error: 'Not staff' };
    const n = Math.floor(+b.amount); if (!(n > 0)) return { error: 'Enter an amount.' };
    if (r.cap === Infinity) { S.coins += n; return { ok: true, msg: 'Added ' + n.toLocaleString() + '.' }; }
    if (S.coins >= r.cap) return { error: 'You are already at your limit.' };
    const add = Math.min(n, r.cap - S.coins); S.coins += add; return { ok: true, msg: 'Added ' + Math.floor(add).toLocaleString() + (add < n ? ' (limit reached).' : '.') };
  },
  'staff/gift': (S, b) => {
    if (!G.RANKS[S.rank]) return { error: 'Not staff' };
    if (b.type === 'r') {
      if (S.rank !== 'creator') return { error: 'Only the creator can give ranks.' };
      if (!G.RANKS[b.val] || b.val === 'creator') return { error: 'Bad rank' };
      return { ok: true, code: makeGift('r', b.val) };
    }
    const n = Math.floor(+b.val); if (!(n > 0)) return { error: 'Enter an amount.' };
    if (S.rank !== 'creator' && n > G.GIFT_CAP) return { error: 'Your limit is ' + G.GIFT_CAP.toLocaleString() + ' credits per gift code.' };
    if (n > 1e18) return { error: 'Too big' };
    return { ok: true, code: makeGift('c', n) };
  },
  'staff/self': (S, b) => {
    if (S.rank !== 'creator') return { error: 'Creator only (staff login may have expired - log in again)' };
    let n = Math.floor(+b.amount); if (!(n > 0)) return { error: 'Enter an amount above 0.' };
    n = Math.min(n, 1e36); S.credits = Math.min(S.credits + n, 1e36); return { ok: true, added: n };
  },
  'staff/item': (S, b) => {
    if (!G.RANKS[S.rank]) return { error: 'Not staff' };
    const k = String(b.key || ''); if (!G.ODDS[k]) return { error: 'Unknown item' };
    S.found[k] = (S.found[k] || 0) + 1; G.trackHi(S);
    return { ok: true };
  }
};
function runAction(route, body, k, u, ip, res) {
  const now = Date.now(), c = { u, now, ip };
  accrue(u, now);
  u.state.gb = guildSize(u);
  const r = ACTIONS[route](u.state, body || {}, c);
  u.state.gb = guildSize(u);
  if (r.error) return fail(res, 400, r.error);
  u.state = G.norm(u.state); G.trackHi(u.state);
  u.ver++; persist();
  return send(res, 200, Object.assign({}, r, { state: u.state, ver: u.ver, now }));
}

// ---- API
async function api(req, res, route) {
  const ip = (req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim();
  let body = {};
  if (req.method !== 'GET') { try { body = await readBody(req); } catch (e) { return fail(res, 400, e.message); } }

  if (route === 'register') {
    if (tooMany(ip)) return fail(res, 429, 'Too many attempts. Try again later.');
    { const now = Date.now(), a = (regs.get(ip) || []).filter(t => now - t < 3600000); regs.set(ip, a); if (a.length >= 5) return fail(res, 429, 'Too many new accounts from your network. Try later.'); a.push(now); }
    const name = String(body.user || ''), pw = String(body.pass || '');
    if (!NAME_RE.test(name)) return fail(res, 400, 'Username: 3-16 letters, numbers or _');
    if (pw.length < 6 || pw.length > 64) return fail(res, 400, 'Password must be 6-64 characters');
    const email = String(body.email || '').trim().toLowerCase();
    if (email.length > 100 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return fail(res, 400, 'Enter a valid email address');
    if (Object.values(db.users).some(u => u.email === email)) return fail(res, 409, 'That email is already used');
    if (db.users[key(name)]) { noteFail(ip); return fail(res, 409, 'That username is taken'); }
    if (Object.keys(db.users).length >= 5000) return fail(res, 503, 'Server is full');
    const salt = crypto.randomBytes(16).toString('hex');
    db.users[key(name)] = { name, email, salt, hash: hashPw(pw, salt).toString('hex'), state: (() => { const st = G.fresh(); const p = (Array.isArray(body.themes) ? body.themes : []).filter((t, i, a) => G.THEMES[t] && a.indexOf(t) === i).slice(0, 11); if (p.length) { st.themes = p; st.theme = p[0]; } return st; })(), acc: Date.now(), ver: 0, friends: [], incoming: [], outgoing: [] };
    persist();
    return send(res, 200, { token: newSession(key(name)) });
  }
  if (route === 'forgot') {
    const email = String(body.email || '').trim().toLowerCase(), now = Date.now();
    const hits = (resetHits[ip] = (resetHits[ip] || []).filter(t => now - t < 3600e3));
    if (hits.length >= 5) return fail(res, 429, 'Too many requests. Try again in an hour.');
    hits.push(now);
    const u = email && Object.values(db.users).find(x => x.email === email);
    if (u && !u.banned && now - (u.lastReset || 0) > 60e3) {
      u.lastReset = now;
      const tok = crypto.randomBytes(24).toString('hex');
      if (!db.resets) db.resets = {};
      for (const h of Object.keys(db.resets)) if (db.resets[h].exp < now || db.resets[h].u === key(u.name)) delete db.resets[h];
      db.resets[hashHex(tok)] = { u: key(u.name), exp: now + 30 * 60e3 };
      persist();
      const base = process.env.PUBLIC_URL || ('https://' + req.headers.host);
      sendMail(u.email, 'Reset your Roll of Fate password', 'Hi ' + u.name + ',\n\nSomeone asked to reset the password for your Roll of Fate account (username: ' + u.name + ').\n\nOpen this link to choose a new password (valid for 30 minutes):\n' + base + '/?reset=' + tok + '\n\nIf this was not you, ignore this email. Your password stays the same.');
    }
    return send(res, 200, { ok: true });
  }
  if (route === 'reset') {
    const rec = db.resets && db.resets[hashHex(String(body.token || ''))], pw = String(body.pass || '');
    if (!rec || rec.exp < Date.now() || !db.users[rec.u]) return fail(res, 400, 'This reset link is invalid or has expired. Request a new one.');
    if (pw.length < 6 || pw.length > 64) return fail(res, 400, 'Password must be 6-64 characters');
    const t = db.users[rec.u];
    t.salt = crypto.randomBytes(16).toString('hex'); t.hash = hashPw(pw, t.salt).toString('hex');
    for (const tok of Object.keys(db.sessions)) if (db.sessions[tok].u === rec.u) delete db.sessions[tok];
    delete db.resets[hashHex(String(body.token))]; persist();
    return send(res, 200, { ok: true, user: t.name });
  }
  if (route === 'login') {
    if (tooMany(ip)) return fail(res, 429, 'Too many attempts. Try again later.');
    const u = db.users[key(body.user)];
    let ok = false;
    if (u) { try { ok = crypto.timingSafeEqual(hashPw(String(body.pass || ''), u.salt), Buffer.from(u.hash, 'hex')); } catch (e) {} }
    if (!ok) { noteFail(ip); return fail(res, 401, 'Wrong username or password'); }
    if (u.banned) return fail(res, 403, 'This account is banned.');
    return send(res, 200, { token: newSession(key(body.user)) });
  }

  const a = authUser(req);
  if (!a) return fail(res, 401, 'Please sign in');
  const { k, u } = a;

  if (route === 'logout') { delete db.sessions[(req.headers.authorization || '').slice(7)]; persist(); return send(res, 200, { ok: true }); }
  if (route === 'me') return send(res, 200, meView(k, u));
  if (route === 'boss/state') { settleSeason(Date.now()); return send(res, 200, bossView(u, Date.now())); }
  if (route === 'boss/hit') {
    const now = Date.now(); settleSeason(now);
    const v = bossView(u, now); if (!v.active) return fail(res, 400, 'No boss right now');
    if (now - (u.lastHit || 0) < 650) return fail(res, 429, 'Too fast');
    const run = bossRun(v.slot); if (run.hp <= 0) return fail(res, 400, 'Already defeated');
    u.lastHit = now; u.state.gb = guildSize(u); const d = Math.min(bossDmg(u.state, v.slot), run.hp); if (u.state.pets.act) u.state.pets.own[u.state.pets.act] = Math.min(1e9, (u.state.pets.own[u.state.pets.act] || 0) + 1);
    run.hp -= d; run.dmg[u.name] = (run.dmg[u.name] || 0) + d; G.seaAdd(u.state, now, d / 50); persist();
    return send(res, 200, Object.assign(bossView(u, now), { hit: d }));
  }
  if (route === 'guild/info') {
    const g = guildOf(u), top = Object.values(db.guilds || {}).sort((a, z) => z.members.length - a.members.length).slice(0, 8).map(x => ({ name: x.name, n: x.members.length }));
    return send(res, 200, { top, guild: g ? { name: g.name, owner: db.users[g.owner] ? db.users[g.owner].name : '', members: g.members.filter(x => db.users[x]).map(x => ({ name: db.users[x].name, t: G.title(db.users[x].state, db.users[x].champ), ips: db.users[x].state.ips || 0 })).sort((a, z) => z.ips - a.ips) } : null });
  }
  if (route === 'feed') return send(res, 200, { feed: (db.feed || []).slice().reverse().slice(0, 20) });
  if (route === 'market') return send(res, 200, { list: (db.market || []).slice().reverse().slice(0, 40) });
  if (route === 'email/set') {
    if (u.email) return fail(res, 400, 'Email already set');
    const email = String(body.email || '').trim().toLowerCase();
    if (email.length > 100 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return fail(res, 400, 'Enter a valid email address');
    if (Object.values(db.users).some(x => x.email === email)) return fail(res, 409, 'That email is already used');
    u.email = email; persist(); return send(res, 200, { ok: true });
  }
  if (route.startsWith('staff/') && ['users', 'ban', 'resetpw'].includes(route.slice(6))) {
    const rk = RANKS.indexOf((u.state && u.state.rank) || '');
    const sub = route.slice(6);
    if (sub === 'users') {
      if (rk < 4) return fail(res, 403, 'Creator only');
      return send(res, 200, { users: Object.values(db.users).map(x => ({ name: x.name, email: x.email || '', banned: !!x.banned })).sort((p, q) => p.name.localeCompare(q.name)) });
    }
    if (sub === 'ban') {
      if (rk < 2) return fail(res, 403, 'Head Admin or higher only');
      const tk = key(body.user), t = db.users[tk];
      if (!t) return fail(res, 404, 'No such player');
      if (tk === k) return fail(res, 400, 'You cannot ban yourself');
      const trk = RANKS.indexOf((t.state && t.state.rank) || '');
      if (trk >= rk && rk < 4) return fail(res, 403, 'You cannot ban someone of your rank or higher');
      t.banned = body.ban !== false;
      if (t.banned) for (const tok of Object.keys(db.sessions)) if (db.sessions[tok].u === tk) delete db.sessions[tok];
      persist(); return send(res, 200, { ok: true, banned: t.banned });
    }
    if (rk < 4) return fail(res, 403, 'Creator only');
    const tk = key(body.user), t = db.users[tk], pw = String(body.pass || '');
    if (!t) return fail(res, 404, 'No such player');
    if (pw.length < 6 || pw.length > 64) return fail(res, 400, 'Password must be 6-64 characters');
    t.salt = crypto.randomBytes(16).toString('hex'); t.hash = hashPw(pw, t.salt).toString('hex');
    for (const tok of Object.keys(db.sessions)) if (db.sessions[tok].u === tk) delete db.sessions[tok];
    persist(); return send(res, 200, { ok: true });
  }
  if (Object.prototype.hasOwnProperty.call(ACTIONS, route)) return runAction(route, body, k, u, ip, res);
  if (route === 'leaderboard') {
    settleSeason(Date.now()); const mon = G.monthStr(Date.now());
    const all = Object.values(db.users).filter(x => x.state).map(x => ({ name: x.name, av: x.state.avatar || 'rookie', s: x.state, t: G.title(x.state, x.champ) }));
    const rareKey = s => (s.hi && s.hi.tier >= 0 ? (s.hi.tier + 1) * 1e6 + (s.hi.mut || 0) : 0);
    const cats = { season: s => (s.sea && s.sea.m === mon ? s.sea.s : 0), ips: s => s.ips || 0, rebirths: s => s.rebirths || 0, rare: rareKey };
    const out = { me: {} };
    for (const [c, f] of Object.entries(cats)) {
      const rows = all.map(x => ({ name: x.name, av: x.av, t: x.t, v: f(x.s) })).filter(r => r.v > 0).sort((a, b) => b.v - a.v);
      out[c] = rows.slice(0, 10);
      const i = rows.findIndex(r => r.name === u.name);
      out.me[c] = i >= 0 ? i + 1 : 0;
    }
    return send(res, 200, out);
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
  if (p.startsWith('/api/')) return api(req, res, p.slice(5)).catch(e => { console.error(e); fail(res, 500, 'Server error'); });
  if (p === '/' || p === '/index.html') {
    return fs.readFile(PAGE, (err, data) => {
      if (err) { res.writeHead(500); return res.end('Error'); }
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache' });
      res.end(data);
    });
  }
  const STATIC = { '/manifest.webmanifest': 'application/manifest+json', '/sw.js': 'application/javascript; charset=utf-8', '/icon-192.png': 'image/png', '/icon-512.png': 'image/png', '/icon-maskable-512.png': 'image/png', '/apple-touch-icon.png': 'image/png' };
  if (Object.prototype.hasOwnProperty.call(STATIC, p)) return fs.readFile(path.join(__dirname, 'public', p), (err, data) => { if (err) { res.writeHead(404); return res.end('Not found'); } res.writeHead(200, { 'Content-Type': STATIC[p], 'Cache-Control': p === '/sw.js' ? 'no-cache' : 'public, max-age=86400', 'Service-Worker-Allowed': '/' }); res.end(data); });
  if (p === '/game.js') return fs.readFile(GAME, (err, data) => { if (err) { res.writeHead(500); return res.end('Error'); } res.writeHead(200, { 'Content-Type': 'application/javascript; charset=utf-8', 'Cache-Control': 'no-cache' }); res.end(data); });
  res.writeHead(404); res.end('Not found');
}).listen(PORT, () => console.log('Roll of Fate on port ' + PORT));
