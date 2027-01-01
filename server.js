import http from 'node:http'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import zlib from 'node:zlib';
import { randomInt, randomBytes } from 'node:crypto'; import { fileURLToPath } from 'node:url'; import { WebSocketServer } from 'ws';
import { MASHINALAR, RANGLAR } from './umumiy/mashinalar.js'; import { Mashina } from './umumiy/fizika.js'; import { YOL, UZUNLIK, yaqin, nuqta, startJoy } from './umumiy/yol.js'; import { HOLAT, VAQT, BIR, HAMMA, HZ, KOD, yoz, oqi } from './umumiy/tarmoq.js'; import { Jang } from './jang.js';

const PORT = +(process.env.PORT ?? 3200), ILDIZ = path.dirname(fileURLToPath(import.meta.url)), ENG_KOP = 8, XONALAR = 300, AYLANALAR = [1, 2, 3, 5];
const KUTISH = 4500, MARRADAN_KEYIN = 45e3, JOY_SAQLASH = 25e3, BOSH_XONA = 20 * 60e3, ENG_TEZ = 95;
const BOT_ISMLAR = ['Aziz', 'Sardor', 'Jasur', 'Bekzod', 'Timur', 'Dilshod', 'Javohir', 'Farrux', 'Bobur', 'Shoxrux', 'Ulug‘bek', 'Doston', 'Otabek', 'Rustam', 'Sanjar', 'Kamol'];
const hozir = () => performance.now(), log = s => console.log(new Date().toTimeString().slice(0, 8), s);

const TUR = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.glb': 'model/gltf-binary', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.png': 'image/png', '.wav': 'audio/wav' };
const fayl = new Map();
function qosh(url, joy) {
  const t = TUR[path.extname(joy)]; if (!t) return; const b = fs.readFileSync(joy), siq = /text|svg|gltf/.test(t) ? zlib.gzipSync(b, { level: 9 }) : null;
  fayl.set(url, { t, b, siq: siq && siq.length < b.length * 0.95 ? siq : null, tag: `"${b.length.toString(36)}-${zlib.crc32?.(b).toString(36) ?? Math.trunc(fs.statSync(joy).mtimeMs).toString(36)}"` });
}
function oqiFayllar() {
  for (const p of ['web', 'umumiy', 'modellar', 'ovozlar']) for (const f of fs.readdirSync(path.join(ILDIZ, p))) qosh(`/${p}/${f}`, path.join(ILDIZ, p, f));
  qosh('/', path.join(ILDIZ, 'web/index.html'));
  const T = path.join(ILDIZ, 'node_modules/three'); if (!fs.existsSync(T)) { console.error('Kutubxonalar yo‘q. Avval shu papkada "npm install" buyrug‘ini bering.'); process.exit(1) }
  qosh('/three/three.js', path.join(T, 'build/three.module.min.js'));
  for (const f of ['loaders/GLTFLoader.js', 'utils/BufferGeometryUtils.js', 'libs/meshopt_decoder.module.js']) qosh('/three/' + f, path.join(T, 'examples/jsm', f));
}
oqiFayllar();

const server = http.createServer((q, r) => {
  const u = q.url.split('?')[0];
  if (u === '/holat') { const X = [...xonalar.values()]; return r.writeHead(200, { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' }).end(`ok, ${X.length} xona, ${X.reduce((n, x) => n + x.oy.length, 0)} o‘yinchi, ${X.filter(x => x.holat === 'poyga').length} poyga ketyapti\n`) }
  if (u === '/xonalar') {
    const list = [...xonalar.values()].filter(x => x.holat === 'lobbi' && x.oy.length < ENG_KOP).map(x => ({ kod: x.kod, soni: x.oy.length, max: ENG_KOP, aylana: x.aylana, bosh: x.oy.find(o => o.id === x.bosh)?.ism ?? 'Xona' }));
    return r.writeHead(200, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }).end(JSON.stringify(list));
  }
  if (process.env.DEV) oqiFayllar();
  const f = q.method === 'GET' || q.method === 'HEAD' ? fayl.get(u) : null; if (!f) return r.writeHead(404).end();
  const h = { 'content-type': f.t, etag: f.tag, 'cache-control': 'no-cache', 'x-content-type-options': 'nosniff' };
  if (q.headers['if-none-match'] === f.tag) return r.writeHead(304, h).end();
  const gz = f.siq && /\bgzip\b/.test(q.headers['accept-encoding'] || ''); if (gz) h['content-encoding'] = 'gzip';
  r.writeHead(200, h).end(q.method === 'HEAD' ? undefined : gz ? f.siq : f.b);
});

const wifi = n => /^(wl|wi-?fi)/i.test(n) ? 1 : 0;
export function manzillar() {
  const h = Object.entries(os.networkInterfaces()).filter(([n]) => !/^(docker|br-|veth|virbr|vmnet|tun|tap)/.test(n)).sort(([a], [b]) => wifi(b) - wifi(a)).flatMap(([, a]) => a).filter(a => a.family === 'IPv4' && !a.internal && !a.address.startsWith('169.254.'));
  const haq = h.filter(a => !/^(0a:00:27|00:50:56|00:15:5d)/i.test(a.mac)); return (haq.length ? haq : h).map(a => `http://${a.address}:${server.address()?.port ?? PORT}`);
}

const xonalar = new Map();
const yubor = (ws, m) => { if (ws?.readyState === 1) ws.send(typeof m === 'string' ? m : JSON.stringify(m)) };
const hammaga = (X, m) => { const s = JSON.stringify(m); for (const o of X.oy) yubor(o.ws, s) };
const xato = (ws, m) => yubor(ws, { t: 'xato', m });
const ismTozala = s => String(s ?? '').normalize('NFC').replace(/[\p{C}\p{Zl}\p{Zp}]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 16);

function royxat(X) {
  X.vaqt = hozir();
  hammaga(X, { t: 'xona', kod: X.kod, bosh: X.bosh, holat: X.holat, aylana: X.aylana, oy: X.oy.map(o => ({ id: o.id, ism: o.ism, mashina: o.mashina, rang: o.rang, tayyor: o.tayyor, aloqa: !!o.ws || !!o.bot, ping: o.ping, poygada: o.poygada })) });
}
const boshRang = (X, xoh, oz) => { const band = new Set(X.oy.filter(o => o !== oz).map(o => o.rang)); return RANGLAR.includes(xoh) && !band.has(xoh) ? xoh : RANGLAR.find(r => !band.has(r)) };

function joyla(ws, X, m) {
  let ism = ismTozala(m.ism) || 'Haydovchi'; const band = new Set(X.oy.map(o => o.ism)); if (band.has(ism)) { let n = 2; while (band.has(`${ism.slice(0, 13)} ${n}`)) n++; ism = `${ism.slice(0, 13)} ${n}` }
  let id = 0; while (X.oy.some(o => o.id === id) || (X.holat !== 'lobbi' && X.natija.has(id))) id++;
  const o = { id, ism, mashina: Object.hasOwn(MASHINALAR, m.mashina) ? m.mashina : 'jiguli', rang: null, tayyor: false, ping: null, kalit: randomBytes(12).toString('hex'), ws, uzildi: 0, poygada: false }; o.rang = boshRang(X, m.rang, o);
  X.oy.push(o); ws.x = X; ws.o = o; if (X.bosh == null) X.bosh = id;
  yubor(ws, { t: 'kirdi', kod: X.kod, id, kalit: o.kalit, manzil: ws.mahalliy ? manzillar() : [] }); royxat(X);
}

function chiqar(X, o) {
  X.oy = X.oy.filter(q => q !== o); X.jang?.ol(o.id); if (o.ws) { o.ws.x = o.ws.o = null }
  if (!X.oy.some(q => !q.bot)) return xonalar.delete(X.kod);
  if (X.bosh === o.id) X.bosh = (X.oy.find(q => q.ws) ?? X.oy.find(q => !q.bot) ?? X.oy[0]).id;
  royxat(X); tugadimi(X);
}

function tugadimi(X) {
  if (X.holat !== 'poyga') return; const q = X.oy.filter(o => o.poygada);
  if (q.length && q.some(o => !o.marra && o.ws) && !(X.muddat && hozir() > X.muddat)) return;
  X.holat = 'natija'; X.jang = null; const j = [...X.natija.values()].sort((a, b) => (a.vaqt ?? 1e12) - (b.vaqt ?? 1e12) || b.bosib - a.bosib);
  for (const o of X.oy) { o.tayyor = !!o.bot; o.poygada = false }
  hammaga(X, { t: 'natija', aylana: X.aylana, j: j.map(n => ({ id: n.id, ism: n.ism, mashina: n.mashina, rang: n.rang, vaqt: n.vaqt, eng: n.eng })) }); royxat(X); log(`xona ${X.kod}: poyga tugadi, ${j.filter(n => n.vaqt).length}/${j.length} marraga yetdi`);
}

function botQosh(X) {
  if (X.oy.length >= ENG_KOP) return;
  let id = 0; while (X.oy.some(p => p.id === id)) id++;
  const band = new Set(X.oy.map(p => p.ism));
  const boshIsmlar = BOT_ISMLAR.filter(i => !band.has(i));
  const ism = boshIsmlar.length ? boshIsmlar[randomInt(boshIsmlar.length)] : `Bot ${id + 1}`;
  const turlar = Object.keys(MASHINALAR), mashina = turlar[randomInt(turlar.length)];
  const b = { id, ism, mashina, rang: null, tayyor: true, ping: 0, kalit: null, ws: null, bot: true, uzildi: 0, poygada: false };
  b.rang = boshRang(X, null, b); X.oy.push(b);
}

function poygaBoshla(X) {
  const q = X.oy.filter(p => p.ws || p.bot);
  X.holat = 'poyga'; X.start = hozir() + KUTISH; X.muddat = 0; X.natija = new Map(); X.marralar = 0; X.kutishT = 0;
  q.forEach((p, i) => {
    const j = startJoy(i);
    Object.assign(p, { poygada: true, marra: false, bosib: j.s, s: (j.s + UZUNLIK) % UZUNLIK, i: -1, oxir: null, yangi: null, aylanaB: X.start, n: 0 });
    if (p.bot) { const n = nuqta(j.s, j.d); p.m = new Mashina(p.mashina, YOL); p.m.qoy(n.x, n.z, n.yaw); p.botD = (Math.random() - 0.5) * 4; p.botTez = 0.8 + Math.random() * 0.2; }
    X.natija.set(p.id, { id: p.id, ism: p.ism, mashina: p.mashina, rang: p.rang, vaqt: null, eng: null, bosib: j.s });
  });
  royxat(X); hammaga(X, { t: 'start', vaqt: X.start, aylana: X.aylana, joy: q.map(p => p.id) });
  X.jang = new Jang(q.map(p => ({ id: p.id, mashina: p.mashina })), { hozir: hozir(), yubor: (m, id) => id == null ? hammaga(X, m) : yubor(X.oy.find(p => p.id === id)?.ws, m) });
  for (const p of q) yubor(p.ws, X.jang.manzara(p.id));
  log(`xona ${X.kod}: poyga, ${q.length} kishi, ${X.aylana} aylana`);
}

const AMAL = {
  yarat(ws, m) {
    if (ws.x) return; if (xonalar.size >= XONALAR) return xato(ws, 'Server to‘la. Birozdan keyin urinib ko‘ring.');
    let kod; do kod = String(randomInt(10 ** KOD)).padStart(KOD, '0'); while (xonalar.has(kod));
    const X = { kod, bosh: null, holat: 'lobbi', aylana: 3, oy: [], natija: new Map(), vaqt: hozir(), start: 0, muddat: 0 }; xonalar.set(kod, X); joyla(ws, X, m); log(`xona ${kod}: ochildi`);
  },
  multiplayer(ws, m) {
    if (ws.x) return; if (xonalar.size >= XONALAR) return xato(ws, 'Server to‘la. Birozdan keyin urinib ko‘ring.');
    let X = [...xonalar.values()].find(x => x.auto && x.holat === 'lobbi' && x.oy.length < ENG_KOP);
    if (!X) {
      let kod; do kod = String(randomInt(10 ** KOD)).padStart(KOD, '0'); while (xonalar.has(kod));
      X = { kod, bosh: null, holat: 'lobbi', aylana: 3, oy: [], natija: new Map(), vaqt: hozir(), start: 0, muddat: 0, auto: true, kutishT: 0 };
      xonalar.set(kod, X); log(`xona ${kod}: avto-multiplayer ochildi`);
    }
    joyla(ws, X, m);
    ws.o.tayyor = true; royxat(X);
    const odamlar = X.oy.filter(p => !p.bot && p.ws).length;
    if (odamlar >= ENG_KOP) return poygaBoshla(X);
    if (odamlar >= 2 && !X.kutishT) { X.kutishT = hozir() + 30000; hammaga(X, { t: 'kutish', qoldi: 30 }); }
    else if (odamlar < 2) hammaga(X, { t: 'kutish', qoldi: null });
  },
  botPoyga(ws, m) {
    if (ws.x) return; if (xonalar.size >= XONALAR) return xato(ws, 'Server to‘la. Birozdan keyin urinib ko‘ring.');
    let kod; do kod = String(randomInt(10 ** KOD)).padStart(KOD, '0'); while (xonalar.has(kod));
    const X = { kod, bosh: null, holat: 'lobbi', aylana: 3, oy: [], natija: new Map(), vaqt: hozir(), start: 0, muddat: 0 };
    xonalar.set(kod, X); joyla(ws, X, m);
    while (X.oy.length < ENG_KOP) botQosh(X);
    poygaBoshla(X);
  },
  kir(ws, m) {
    if (ws.x) return; if (ws.xatoKod >= 12) return xato(ws, 'Juda ko‘p noto‘g‘ri kod. Bir daqiqa kuting.');
    const X = xonalar.get(String(m.kod)); if (!X) { ws.xatoKod++; return xato(ws, 'Bunday xona yo‘q. Kodni tekshiring.') }
    if (X.oy.length >= ENG_KOP) return xato(ws, `Xona to‘la: ${ENG_KOP} kishi.`); joyla(ws, X, m);
  },
  qayt(ws, m) {
    const X = xonalar.get(String(m.kod)), o = typeof m.kalit === 'string' && X?.oy.find(q => q.kalit === m.kalit); if (!o || ws.x) return yubor(ws, { t: 'yopiq' });
    if (o.ws && o.ws !== ws) { o.ws.x = o.ws.o = null; o.ws.terminate() } o.ws = ws; o.uzildi = 0; ws.x = X; ws.o = o;
    yubor(ws, { t: 'kirdi', kod: X.kod, id: o.id, kalit: o.kalit, manzil: ws.mahalliy ? manzillar() : [], qaytdi: true }); royxat(X);
    if (o.poygada) yubor(ws, { t: 'start', vaqt: X.start, aylana: X.aylana, joy: [...X.natija.keys()], davom: { bosib: o.bosib, n: o.n, marra: o.marra } }), yubor(ws, X.jang.manzara(o.id));
  },
  tanla(ws, m) { const { x: X, o } = ws; if (!X || o.poygada || o.tayyor) return; if (Object.hasOwn(MASHINALAR, m.mashina)) o.mashina = m.mashina; if (m.rang) o.rang = boshRang(X, m.rang === o.rang || !X.oy.some(q => q !== o && q.rang === m.rang) ? m.rang : o.rang, o); royxat(X) },
  tayyor(ws, m) { const { x: X, o } = ws; if (!X || X.holat === 'poyga') return; o.tayyor = !!m.v; royxat(X) },
  sozla(ws, m) { const { x: X, o } = ws; if (!X || X.bosh !== o.id || X.holat === 'poyga' || !AYLANALAR.includes(m.aylana)) return; X.aylana = m.aylana; royxat(X) },
  bot(ws) {
    const { x: X, o } = ws; if (!X || X.bosh !== o.id || X.holat !== 'lobbi' || X.oy.length >= ENG_KOP) return;
    botQosh(X); royxat(X);
  },
  boshla(ws) {
    const { x: X, o } = ws; if (!X || X.bosh !== o.id || X.holat === 'poyga') return;
    const q = X.oy.filter(p => p.ws || p.bot), kut = q.filter(p => p !== o && !p.tayyor); if (kut.length) return xato(ws, `Hali tayyor emas: ${kut.map(p => p.ism).join(', ')}`);
    poygaBoshla(X);
  },
  ot(ws, m) { const { x: X, o } = ws; if (X?.jang && o.poygada && hozir() >= X.start) X.jang.ot(o.id, m.i | 0, m.orqa === true, hozir()) },
  urildi(ws, m) { const { x: X, o } = ws; if (X?.jang && o.poygada && Number.isFinite(m.v)) X.jang.devor(o.id, m.v, hozir()) },
  lobbi(ws) { const { x: X, o } = ws; if (!X || X.bosh !== o.id || X.holat !== 'natija') return; X.holat = 'lobbi'; royxat(X) },
  chiq(ws) { if (ws.x) chiqar(ws.x, ws.o) },
};

function holat(ws, b) {
  const { x: X, o } = ws; if (!X || X.holat !== 'poyga' || !o.poygada || b.byteLength !== 1 + BIR) return;
  const h = oqi(new DataView(b.buffer, b.byteOffset, b.byteLength), 1), n = hozir(), e = o.oxir;
  if (![h.x, h.z].every(Number.isFinite) || h.t > n + 250 || h.t < n - 5000 || h.t < X.start || (e && h.t <= e.t)) return;
  const y = yaqin(h.x, h.z, o.i), dt = e ? (h.t - e.t) / 1000 : 0; if (Math.abs(y.d) > 14 || Math.hypot(h.vx, h.vz) > ENG_TEZ) return;
  if (e && Math.hypot(h.x - e.x, h.z - e.z) > ENG_TEZ * dt + 5 && !(h.sakrash !== e.sakrash && Math.hypot(h.x - e.x, h.z - e.z) < 40)) { o.rad = (o.rad || 0) + 1; return }
  const ds = ((y.s - o.s + UZUNLIK * 1.5) % UZUNLIK) - UZUNLIK / 2, oldin = o.bosib; if (!e && Math.abs(ds) > 30) return;
  o.s = y.s; o.i = y.i; o.bosib += ds; o.oxir = h; o.yangi = b.subarray(1); if (o.marra) return;
  const N = X.natija.get(o.id); N.bosib = o.bosib; X.jang.harakat(o.id, h, o.bosib, n);
  while (o.bosib >= UZUNLIK * (o.n + 1)) {
    const u = ds > 0 && e ? Math.min(1, Math.max(0, (UZUNLIK * (o.n + 1) - oldin) / ds)) : 1, t = e ? e.t + (h.t - e.t) * u : h.t, v = t - o.aylanaB; o.n++; o.aylanaB = t; if (N.eng == null || v < N.eng) N.eng = v;
    if (o.n >= X.aylana) { o.marra = true; X.jang.tugat(o.id); N.vaqt = t - X.start; X.marralar++; X.muddat ||= n + MARRADAN_KEYIN; hammaga(X, { t: 'marra', id: o.id, vaqt: N.vaqt, orin: X.marralar, eng: N.eng, muddat: X.muddat }); tugadimi(X); return }
    hammaga(X, { t: 'aylana', id: o.id, n: o.n, vaqt: v });
  }
}

function tarqat() {
  for (const X of xonalar.values()) {
    if (X.holat !== 'poyga') continue;
    const n = hozir();
    if (X.muddat && n > X.muddat) { tugadimi(X); continue }
    for (const o of X.oy) {
      if (!o.bot || !o.poygada || !o.m || n < X.start) continue;
      const y = yaqin(o.m.x, o.m.z, o.i), old = nuqta(y.s + 14 + o.m.tezlik * 0.35, o.botD);
      let f = Math.atan2(-(old.z - o.m.z), old.x - o.m.x) - o.m.yaw; f = Math.atan2(Math.sin(f), Math.cos(f));
      const rul = Math.max(-1, Math.min(1, f * 2.5)), tormoz = Math.abs(f) > 0.45 && o.m.tezlik > 22 ? 0.6 : 0, k = { gaz: o.marra || tormoz ? 0 : o.botTez, tormoz: o.marra ? 0.5 : tormoz, rul, qol: 0 };
      o.m.kadr(k, 1 / HZ);
      const y2 = yaqin(o.m.x, o.m.z, o.i), ds = ((y2.s - o.s + UZUNLIK * 1.5) % UZUNLIK) - UZUNLIK / 2;
      o.s = y2.s; o.i = y2.i; o.bosib += ds; o.yangi = Buffer.from(yoz(o.m, k, n, 0)).subarray(1);
      if (!o.marra) {
        const N = X.natija.get(o.id); N.bosib = o.bosib;
        X.jang.harakat(o.id, { x: o.m.x, z: o.m.z, yaw: o.m.yaw, vx: o.m.vx, vz: o.m.vz }, o.bosib, n);
        while (o.bosib >= UZUNLIK * (o.n + 1)) {
          o.n++; const v = n - o.aylanaB; o.aylanaB = n; if (N.eng == null || v < N.eng) N.eng = v;
          if (o.n >= X.aylana) { o.marra = true; X.jang.tugat(o.id); N.vaqt = n - X.start; X.marralar++; X.muddat ||= n + MARRADAN_KEYIN; hammaga(X, { t: 'marra', id: o.id, vaqt: N.vaqt, orin: X.marralar, eng: N.eng, muddat: X.muddat }); tugadimi(X); break; }
        }
      }
    }
    X.jang.qadam(n); const J = X.jang.paket(n); if (J) for (const o of X.oy) if (o.ws?.readyState === 1 && o.ws.bufferedAmount < 32768) o.ws.send(J, { binary: true });
    const q = X.oy.filter(o => o.yangi); if (!q.length) continue;
    const b = Buffer.allocUnsafe(2 + q.length * HAMMA); b[0] = HOLAT; b[1] = q.length; q.forEach((o, i) => { const j = 2 + i * HAMMA; b[j] = o.id; b.set(o.yangi, j + 1); b.writeFloatLE(o.bosib, j + 1 + BIR); o.yangi = null });
    for (const o of X.oy) if (o.ws?.readyState === 1 && o.ws.bufferedAmount < 32768) o.ws.send(b, { binary: true });
  }
}

const wss = new WebSocketServer({ server, path: '/ws', maxPayload: 1024, perMessageDeflate: false }); wss.on('error', () => {});
wss.on('connection', (ws, q) => {
  ws.mahalliy = /^(::1|127\.|::ffff:127\.)/.test(q.socket.remoteAddress); ws.soni = ws.xatoKod = ws.jim = 0; ws.x = ws.o = null;
  ws.on('error', () => {}); ws.on('pong', () => { ws.jim = 0; if (ws.o && ws.pingT) { ws.o.ping = Math.round(hozir() - ws.pingT) } });
  ws.on('close', () => { const { x: X, o } = ws; if (!X) return; o.ws = null; o.uzildi = hozir(); o.tayyor = false; ws.x = ws.o = null; royxat(X); tugadimi(X) });
  ws.on('message', (d, bin) => {
    if (++ws.soni > 120) return ws.terminate();
    try {
      if (bin) { if (d[0] === HOLAT) return holat(ws, d); if (d[0] === VAQT && d.length === 9) { const b = Buffer.allocUnsafe(17); d.copy(b); b.writeDoubleLE(hozir(), 9); ws.send(b) } return }
      const m = JSON.parse(d); if (m && Object.hasOwn(AMAL, m.t)) AMAL[m.t](ws, m);
    } catch (e) { if (!(e instanceof SyntaxError)) console.error(e) }
  });
});

const soat = [
  setInterval(tarqat, 1000 / HZ),
  setInterval(() => { for (const ws of wss.clients) ws.soni = 0 }, 1000),
  setInterval(() => { for (const ws of wss.clients) ws.xatoKod = 0 }, 60e3),
  setInterval(() => { for (const ws of wss.clients) { if (++ws.jim > 5) { ws.terminate(); continue } ws.pingT = hozir(); ws.ping() } }, 2000),
  setInterval(() => {
    const n = hozir();
    for (const X of [...xonalar.values()]) {
      for (const o of [...X.oy]) if (!o.ws && !o.bot && n - o.uzildi > (X.holat === 'poyga' ? JOY_SAQLASH : 10e3)) chiqar(X, o);
      if (X.oy.length && X.holat !== 'poyga') hammaga(X, { t: 'ping', p: X.oy.map(o => [o.id, o.ping]) });
      if (n - X.vaqt > BOSH_XONA && X.holat !== 'poyga') { hammaga(X, { t: 'yopiq' }); for (const o of X.oy) if (o.ws) o.ws.x = o.ws.o = null; xonalar.delete(X.kod) }
    }
  }, 2000),
  setInterval(() => {
    const n = hozir();
    for (const X of xonalar.values()) {
      if (!X.auto || X.holat !== 'lobbi') continue;
      const odamlar = X.oy.filter(p => !p.bot && p.ws).length;
      if (odamlar < 2) { if (X.kutishT) { X.kutishT = 0; hammaga(X, { t: 'kutish', qoldi: null }); } continue; }
      if (!X.kutishT) X.kutishT = n + 30000;
      const qoldi = Math.ceil((X.kutishT - n) / 1000);
      if (qoldi <= 0) {
        while (X.oy.length < ENG_KOP) botQosh(X);
        poygaBoshla(X);
      } else hammaga(X, { t: 'kutish', qoldi });
    }
  }, 1000)
];

export const yop = () => { soat.forEach(clearInterval); for (const w of wss.clients) w.terminate(); server.close() };
server.on('error', e => { console.error(e.code === 'EADDRINUSE' ? `${PORT}-port band. Boshqasini tanlang: PORT=3201 npm start` : e); process.exit(1) });
export const tayyor = new Promise(ok => server.listen(PORT, '0.0.0.0', () => {
  const p = server.address().port; ok(p); console.log(`\nToshkent poyga yoqildi.\n\n  Shu kompyuterda:        http://localhost:${p}`); for (const m of manzillar()) console.log(`  Boshqa qurilmalarda:    ${m}`); console.log('\nHammasi bitta Wi-Fi’da bo‘lsin. To‘xtatish: Ctrl+C\n');
}));
