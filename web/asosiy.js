import { Tugmalar } from '/web/tugma.js';
// O‘yin mantig‘i: ekranlar, tarmoq, boshqaruv, poyga sikli.
import { MASHINALAR, RANGLAR } from '/umumiy/mashinalar.js'; import { Mashina, toqnash } from '/umumiy/fizika.js'; import { YOL, UZUNLIK, N, X, Z, nuqta, yaqin, startJoy } from '/umumiy/yol.js'; import { HOLAT, VAQT, SNARYAD, BIR, HAMMA, HZ, KOD, yoz, oqi, Uzoq, Soat } from '/umumiy/tarmoq.js'; import { Sahna } from '/web/sahna.js'; import { Ovoz } from '/web/ovoz.js'; import { JangMijoz } from '/web/jang.js'; import { magnitYordam } from '/umumiy/qurol.js';
const $ = id => document.getElementById(id), B = document.body, el = (t, c, m) => { const e = document.createElement(t); if (c) e.className = c; if (m != null) e.textContent = m; return e };
const xotira = { ol(k, a) { try { return JSON.parse(localStorage.getItem('tp_' + k)) ?? a } catch { return a } }, qoy(k, v) { try { localStorage.setItem('tp_' + k, JSON.stringify(v)) } catch { } } };
const LAN_SERVER = new URLSearchParams(location.search).get('server');
const vaqtM = ms => ms == null ? 'yetib kelmadi' : `${Math.floor(ms / 60000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, '0')}.${String(Math.floor(ms % 1000)).padStart(3, '0')}`;

const men = { ism: xotira.ol('ism', ''), mashina: xotira.ol('mashina', 'jiguli'), rang: xotira.ol('rang', RANGLAR[0]) }; if (!MASHINALAR[men.mashina]) men.mashina = 'jiguli'; if (!RANGLAR.includes(men.rang)) men.rang = RANGLAR[0];
const soz = { fps: 60, sifat: 'avto', ovoz: .6, silk: !matchMedia('(prefers-reduced-motion: reduce)').matches, ...xotira.ol('soz', {}) };
let ekran = 'yuklash', sahna, jang, ws, xona = null, id = null, kalit = null, soat = new Soat(), poyga = null, natija = null, manzil = [], xatoT, qaytish = 0, ekranHz = 60;
const ovoz = new Ovoz(), uzoq = new Map(), rasmlar = {};
function ekranga(e) { if (ekran !== e) tugmalar.tozala(); if (ekran === 'poyga' && e !== ekran) sahna.izTozala(); ekran = B.dataset.ekran = e; joylashuv() }
function xato(m) { $('xato').textContent = m; $('xato').classList.add('bor'); clearTimeout(xatoT); xatoT = setTimeout(() => $('xato').classList.remove('bor'), 4200) }

// ---------- Tarmoq ----------
const yubor = m => { if (ws?.readyState === 1) ws.send(m instanceof ArrayBuffer ? m : JSON.stringify(m)) };
function vaqtSora() { const v = new DataView(new ArrayBuffer(9)); v.setUint8(0, VAQT); v.setFloat64(1, performance.now(), true); yubor(v.buffer) }
function ulan(birinchi) {
  const wsHost = LAN_SERVER ? `ws://${LAN_SERVER}:3200` : `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}`;
  const w = ws = new WebSocket(`${wsHost}/ws`); w.binaryType = 'arraybuffer'; soat = new Soat();
  w.onopen = () => { if (ws !== w) return; qaytish = 0; yubor(birinchi); for (let i = 0; i < 8; i++) setTimeout(vaqtSora, i * 60) };
  w.onmessage = e => { if (ws === w) typeof e.data === 'string' ? xabar(JSON.parse(e.data)) : ikkilik(e.data) };
  w.onclose = () => { if (ws !== w) return; ws = null; if (kalit && xona && qaytish++ < 25) setTimeout(() => { if (!ws && kalit) ulan({ t: 'qayt', kod: xona?.kod, kalit }) }, qaytish < 3 ? 300 : 1000); else { xato('Serverga ulanib bo‘lmadi. Server yoqilganini tekshiring.'); bosh() } };
}
setInterval(vaqtSora, 1500);
function bosh() { xona = kalit = id = poyga = null; uzoq.clear(); sessionStorage.removeItem('tp_joy'); jang.tugat(); for (const k of [...sahna.mash.keys()]) sahna.ol(k); ekranga('kirish'); ozim() }
const ketdi = () => { uz(); history.replaceState(null, '', LAN_SERVER ? '/?server=' + encodeURIComponent(LAN_SERVER) : '/'); delete B.dataset.kod; $('kod').value = ''; bosh() };
function uz() { const w = ws; ws = null; w?.close() }
function ikkilik(d) {
  const v = new DataView(d); if (v.getUint8(0) === VAQT) return soat.qosh(v.getFloat64(1, true), v.getFloat64(9, true), performance.now()); if (!poyga) return; const t = soat.hozir(performance.now()); if (v.getUint8(0) === SNARYAD) return jang.paket(v, t); if (v.getUint8(0) !== HOLAT) return;
  for (let i = 0; i < v.getUint8(1); i++) { const j = 2 + i * HAMMA, k = v.getUint8(j); if (k === id) continue; let u = uzoq.get(k); if (!u) uzoq.set(k, u = new Uzoq()); u.qabul(oqi(v, j + 1), t); u.bosib = v.getFloat32(j + 1 + BIR, true) }
}
const XABAR = {
  xato: m => { xato(m.m); if (!xona) uz() }, yopiq: () => { uz(); xato('Xona yopilgan.'); bosh() },
  kirdi: m => { id = m.id; kalit = m.kalit; manzil = m.manzil; xona ??= { kod: m.kod, oy: [], holat: 'lobbi' }; xona.kod = m.kod; try { sessionStorage.setItem('tp_joy', JSON.stringify({ kod: m.kod, kalit })) } catch { } history.replaceState(null, '', '/?kod=' + m.kod + (LAN_SERVER ? '&server=' + encodeURIComponent(LAN_SERVER) : '')); sahna.ol('ozim'); if (ekran === 'kirish') ekranga('lobbi') },
  xona: m => { xona = m; ovoz.tayyorla(m.oy.map(o => o.mashina)); const o = oz(); if (!o) return; if (m.holat === 'lobbi' && (ekran === 'natija' || ekran === 'poyga')) { poyga = null; ekranga('lobbi') } if (!poyga && ekran !== 'natija') ekranga('lobbi'); lobbiChiz() },
  ping: m => { for (const [k, p] of m.p) { const o = xona?.oy.find(o => o.id === k); if (o) o.ping = p; const e = document.querySelector(`#royxat [data-id="${k}"] small`); if (e) e.textContent = p == null ? '' : `${p} ms` } },
  start: m => { if (poyga && poyga.start === m.vaqt) return; boshla(m) },
  aylana: m => { if (!poyga || m.id !== id) return; xabarYoz(`Aylana ${vaqtM(m.vaqt)}`, 2200) },
  marra: m => { if (!poyga) return; poyga.marra.set(m.id, m); if (m.id === id) { poyga.tugadi = true; xabarYoz(m.orin === 1 ? '🏆 SIZ YUTDINGIZ!' : `${m.orin}-o‘rin`, 1e9); ovoz.signal(m.orin === 1 ? 1040 : 880, .5) } else if (!poyga.tugadi) xabarYoz(`${ismi(m.id)} ${m.orin === 1 ? 'yutdi' : 'marraga yetdi'}`, 2500) },
  natija: m => { natija = m; natijaChiz(); poyga = null; jang.tugat(); ekranga('natija') },
};
const xabar = m => { if (!(poyga && jang.xabar(m))) XABAR[m.t]?.(m) }, oz = () => xona?.oy.find(o => o.id === id), ismi = k => xona?.oy.find(o => o.id === k)?.ism ?? 'Haydovchi';

// ---------- Ekranlar ----------
const tugma = (c, m, bos) => { const b = el('button', c, m); b.type = 'button'; b.onclick = bos; return b };
function mashinaTanlov(joy, tanla) { joy.replaceChildren(...Object.entries(MASHINALAR).map(([k, p]) => { const b = tugma('msh', null, () => tanla(k)); b.dataset.k = k; b.title = p.izoh; const i = el('img'); i.alt = ''; i.src = rasmlar[k]; const d = el('div'); d.append(el('b', '', p.nom), el('span', '', p.izoh)); b.append(i, d); return b })) }
function rangTanlov(joy, tanla) { joy.replaceChildren(...RANGLAR.map((r, i) => { const b = tugma('rng', null, () => tanla(r)); b.style.setProperty('--r', r); b.dataset.k = r; b.setAttribute('aria-label', `${i + 1}-rang`); return b })) }
const belgila = (joy, k) => { for (const b of joy.children) b.setAttribute('aria-pressed', b.dataset.k === String(k)) };
function ozim() { belgila($('mashinalar'), men.mashina); belgila($('ranglar'), men.rang); xotira.qoy('mashina', men.mashina); xotira.qoy('rang', men.rang); if (ekran === 'kirish') { sahna.qoy('ozim', men.mashina, men.rang, null) } }
function lobbiChiz() {
  if (!xona) return; const o = oz(), boshM = xona.bosh === id; $('xonaKod').value = xona.kod; $('manzil').textContent = manzil[0] ? `Do‘stlaringiz ochadigan manzil: ${manzil.map(m => m.replace('http://', '')).join(' yoki ')}` : '';
  $('royxat').replaceChildren(...xona.oy.map(p => { const li = el('li', p.aloqa ? '' : 'uzuq'); li.dataset.id = p.id; li.style.setProperty('--r', p.rang); const i = el('img'); i.alt = ''; i.src = rasmlar[p.mashina]; const d = el('div'); d.append(el('b', '', p.ism + (p.id === id ? ' (siz)' : '')), el('span', '', MASHINALAR[p.mashina].nom)); const h = el('div', 'hol', !p.aloqa ? 'uzildi' : p.poygada && xona.holat === 'poyga' ? 'poygada' : p.id === xona.bosh ? 'xona egasi' : p.tayyor ? 'tayyor' : 'tanlayapti'); h.append(el('small', '', p.ping == null ? '' : `${p.ping} ms`)); li.append(el('i', 'chiziq'), i, d, h); return li }));
  belgila($('mashinalar2'), o.mashina); belgila($('ranglar2'), o.rang); const band = new Set(xona.oy.filter(p => p.id !== id).map(p => p.rang)); for (const b of $('ranglar2').children) b.disabled = band.has(b.dataset.k); $('almash').hidden = o.tayyor || xona.holat === 'poyga';
  belgila($('aylanalar'), xona.aylana); for (const b of $('aylanalar').children) b.disabled = !boshM; const kut = xona.oy.filter(p => p.id !== id && p.aloqa && !p.tayyor), t = $('tayyor'); t.disabled = xona.holat === 'poyga' || (boshM && kut.length > 0);
  t.textContent = xona.holat === 'poyga' ? 'Poyga tugashini kuting' : boshM ? kut.length ? `Kutilmoqda: ${kut.map(p => p.ism).join(', ')}` : xona.oy.length > 1 ? 'Poygani boshlash' : 'Yolg‘iz boshlash' : o.tayyor ? 'Tayyor emasman' : 'Tayyorman'; if ($('botQosh')) $('botQosh').hidden = !boshM || xona.holat !== 'lobbi' || xona.oy.length >= 8; if (!poyga) saf();
}
function saf() { const bor = new Set(xona.oy.map(o => o.id)); for (const k of [...sahna.mash.keys()]) if (!bor.has(k)) sahna.ol(k); xona.oy.forEach((o, i) => { sahna.qoy(o.id, o.mashina, o.rang, o.id === id ? null : o.ism); o.joy = i }) }
function natijaChiz() { const j = natija.j, o = j.findIndex(n => n.id === id); $('natijaSar').textContent = j.length === 1 ? 'Poyga tugadi' : o < 0 ? 'Natija' : j[o].vaqt == null ? 'Marraga yetmadingiz' : o === 0 ? 'Siz yutdingiz' : `Siz ${o + 1}-o‘rindasiz`; $('natijaJ').replaceChildren(...j.map((n, i) => { const r = el('tr', n.id === id ? 'men' : ''); r.style.setProperty('--r', n.rang); const a = el('td'); a.append(el('i'), n.ism); r.append(el('td', '', n.vaqt == null ? '' : i + 1), a, el('td', '', vaqtM(n.vaqt)), el('td', '', n.eng == null ? '' : vaqtM(n.eng))); return r })); const b = xona?.bosh === id; $('yana').textContent = b ? 'Xonaga qaytish' : 'Xona egasi kutilmoqda'; $('yana').disabled = !b }
function joylashuv() { if (!sahna) return; sahna.olchov(); const panel = ekran === 'kirish' || ekran === 'lobbi'; if (!panel) sahna.siljit(0, 0); else if (innerWidth <= 640) sahna.siljit(0, .3); else sahna.siljit(-Math.min(.24, 220 / innerWidth), 0) }

// ---------- Boshqaruv ----------
const tugmalar = new Tugmalar(), TUGMA = { KeyW: 'gaz', KeyS: 'tormoz', KeyA: 'chap', ArrowLeft: 'chap', KeyD: 'ong', ArrowRight: 'ong', Space: 'qol' };
addEventListener('keydown', e => { if (ekran !== 'poyga' || $('sozlama').open) return; const k = TUGMA[e.code]; if (k) { if (!e.repeat) tugmalar.yoz(e.timeStamp, e.code, k); e.preventDefault() } if (/^(ArrowUp|ArrowDown|Tab)$/.test(e.code)) e.preventDefault(); if (e.repeat) return; if (e.code === 'ArrowUp') jang.ot(false); if (e.code === 'ArrowDown') jang.ot(true); if (e.code === 'KeyF') jang.keyingi(); if (/^Digit[123]$/.test(e.code)) jang.tanla(+e.code[5] - 1); if (e.code === 'KeyR') qaytar(); if (e.code === 'KeyC') poyga.kam = 1 - (poyga.kam || 0); if (e.code === 'Escape') { e.preventDefault(); sozOch() } });
addEventListener('keyup', e => { if (TUGMA[e.code] && ekran === 'poyga') tugmalar.yoz(e.timeStamp, e.code, null) }); addEventListener('blur', () => { tugmalar.tozala() });
if (matchMedia('(pointer: coarse)').matches) B.dataset.tegish = ''; addEventListener('touchstart', () => { B.dataset.tegish = '' }, { once: true, passive: true });
const tegishTugmalar = [...document.querySelectorAll('.tegish button')];
let joyTahrir = false, surilayotgan = null;
let tugmaJoylari = xotira.ol('tugmaJoylari', {});
function tugmaJoylariniQoy() {
  for (const b of tegishTugmalar) {
    const p = tugmaJoylari[b.dataset.k];
    if (!p || !Number.isFinite(p.x) || !Number.isFinite(p.y)) continue;
    b.style.left = (p.x * 100) + '%'; b.style.top = (p.y * 100) + '%';
    b.style.right = 'auto'; b.style.bottom = 'auto';
  }
}
function tugmaJoyiniSaqlash(b) {
  const r = b.getBoundingClientRect(), h = $('hud').getBoundingClientRect();
  tugmaJoylari[b.dataset.k] = {
    x: Math.max(0, Math.min(1 - r.width / h.width, (r.left - h.left) / h.width)),
    y: Math.max(0, Math.min(1 - r.height / h.height, (r.top - h.top) / h.height))
  };
}
tugmaJoylariniQoy();
$('joylash').onclick = () => {
  $('sozlama').close(); joyTahrir = true; B.dataset.joyTahrir = '';
  $('joySaqlash').hidden = false;
  $('xabar').textContent = 'Tugmalarni barmog‘ingiz bilan suring. Tugagach “Joylashuvni saqlash”ni bosing.';
};
$('joySaqlash').onclick = () => {
  for (const b of tegishTugmalar) tugmaJoyiniSaqlash(b);
  xotira.qoy('tugmaJoylari', tugmaJoylari); joyTahrir = false;
  delete B.dataset.joyTahrir; $('joySaqlash').hidden = true; $('xabar').textContent = '';
};
$('joyReset').onclick = () => {
  tugmaJoylari = {}; xotira.qoy('tugmaJoylari', tugmaJoylari);
  for (const b of tegishTugmalar) { b.style.left = ''; b.style.top = ''; b.style.right = ''; b.style.bottom = ''; }
};
for (const b of tegishTugmalar) {
  const k = b.dataset.k;
  const off = e => {
    if (joyTahrir) { surilayotgan = null; b.classList.remove('sur'); return; }
    tugmalar.yoz(e.timeStamp, 'touch' + e.pointerId, null); b.classList.remove('bos');
  };
  b.onpointerdown = e => {
    e.preventDefault(); b.setPointerCapture(e.pointerId);
    if (joyTahrir) { surilayotgan = b; b.classList.add('sur'); return; }
    if (k === 'qayt') return qaytar();
    if (k === 'otOld' || k === 'otOrqa') { b.classList.add('bos'); return jang.ot(k === 'otOrqa'); }
    tugmalar.yoz(e.timeStamp, 'touch' + e.pointerId, k); b.classList.add('bos');
  };
  b.onpointermove = e => {
    if (!joyTahrir || surilayotgan !== b) return;
    const h = $('hud').getBoundingClientRect(), r = b.getBoundingClientRect();
    const x = Math.max(0, Math.min(h.width - r.width, e.clientX - h.left - r.width / 2));
    const y = Math.max(0, Math.min(h.height - r.height, e.clientY - h.top - r.height / 2));
    b.style.left = x + 'px'; b.style.top = y + 'px'; b.style.right = 'auto'; b.style.bottom = 'auto';
  };
  b.onpointerup = b.onpointercancel = b.onlostpointercapture = off;
  b.oncontextmenu = e => e.preventDefault();
}
function gamepad() {
  const k = { gaz: 0, tormoz: 0, rul: 0, qol: 0 };
  for (const g of navigator.getGamepads?.() ?? []) { if (!g || g.mapping !== 'standard') continue; const x = g.axes[0], m = Math.max(0, (Math.abs(x) - .1) / .9); if (m && !k.rul) k.rul = -Math.sign(x) * Math.min(1, m) ** 1.18; k.gaz = Math.max(k.gaz, g.buttons[7].value); k.tormoz = Math.max(k.tormoz, g.buttons[6].value); if (g.buttons[0].pressed) k.qol = 1; if (g.buttons[3].pressed && !poyga.gpR) qaytar(); poyga.gpR = g.buttons[3].pressed; const q = [5, 4, 2].map(i => g.buttons[i].pressed), e = poyga.gpQ ?? q; if (q[0] && !e[0]) jang.ot(false); if (q[1] && !e[1]) jang.ot(true); if (q[2] && !e[2]) jang.keyingi(); poyga.gpQ = q; poyga.gp = g }
  return k;
}
const markazga = () => { const p = poyga; if (!p?.m) return; const y = yaqin(p.m.x, p.m.z), n = nuqta(y.s, 0); p.m.qoy(n.x, n.z, n.yaw); p.sak = (p.sak + 1) & 65535; p.qotdi = 0 };
function qaytar() { const p = poyga; if (!p?.m || p.tugadi || jang.olik(soat.hozir(performance.now())) || soat.hozir(performance.now()) < p.start || performance.now() - (p.qayT || 0) < 1200) return; p.qayT = performance.now(); markazga() }

// ---------- Poyga ----------
function boshla(m) {
  const o = oz(), i = m.joy.indexOf(id); uzoq.clear(); sahna.izTozala(); poyga = { start: m.vaqt, aylana: m.aylana, joy: m.joy, marra: new Map(), kam: 0, sak: Math.random() * 65535 | 0, oxY: 0, bosib: 0, n: 0, sanoq: -1, tugadi: !!m.davom?.marra, k: {}, xT: 0, qotdi: 0 };
  for (const k of [...sahna.mash.keys()]) if (!m.joy.includes(k)) sahna.ol(k); for (const k of m.joy) { const p = xona.oy.find(p => p.id === k); if (p) sahna.qoy(k, p.mashina, p.rang, k === id ? null : p.ism) }
  if (i >= 0) { const j = m.davom ? { s: m.davom.bosib, d: 0 } : startJoy(i), n = nuqta(j.s, j.d); poyga.m = new Mashina(o.mashina, YOL); poyga.m.qoy(n.x, n.z, n.yaw); poyga.bosib = j.s; poyga.s = (j.s % UZUNLIK + UZUNLIK) % UZUNLIK; poyga.n = m.davom?.n ?? 0 }
  jang.boshla(id); xabarYoz('', 0); $('sozlama').close(); xaritaTayyor(); ekranga('poyga');
}
function xabarYoz(t, ms) { $('xabar').textContent = t; if (poyga) poyga.xT = performance.now() + ms }
let xarFon; const XAR = (x, z) => [(x + 330) / 660 * 280 + 10, (z + 6) / 290 * 120 + 10];
function xaritaTayyor() { if (xarFon) return; xarFon = document.createElement('canvas'); xarFon.width = 300; xarFon.height = 140; const g = xarFon.getContext('2d'); g.lineJoin = 'round'; for (const [w, c] of [[11, 'rgba(13,26,63,.6)'], [5, '#fff']]) { g.beginPath(); for (let i = 0; i <= N; i += 3) g.lineTo(...XAR(X[i % N], Z[i % N])); g.closePath(); g.lineWidth = w; g.strokeStyle = c; g.stroke() } }
function sanoq(q) {// q: startgacha soniya
  const n = q > 3 ? 0 : q > 2 ? 1 : q > 1 ? 2 : q > 0 ? 3 : q > -1.4 ? 'yashil' : null; if (n === poyga.sanoq) return; poyga.sanoq = n; $('sanoq').classList.toggle('bor', n != null); [...$('sanoq').children].forEach((e, i) => { e.className = n === 'yashil' ? 'y' : i < n ? 'q' : '' }); sahna.svetofor(n ?? 0); if (n === 'yashil') ovoz.signal(1040, .6); else if (n) ovoz.signal(520, .2);
}
let hudT = 0, xarT = 0;
function hud(t, n) {
  const p = poyga, q = p.joy.map(k => { const mr = p.marra.get(k), b = k === id ? p.bosib : uzoq.get(k)?.bosib ?? startJoy(p.joy.indexOf(k)).s; return { k, b: mr ? 1e9 - mr.orin * 1e6 : b, x: b } }).filter(e => xona.oy.some(o => o.id === e.k)).sort((a, b) => b.b - a.b), j = q.findIndex(e => e.k === id);
  if (j >= 0) { $('orin').textContent = j + 1; $('orinJami').textContent = `/ ${q.length}` } $('aylana').textContent = `${Math.min(p.aylana, Math.max(1, p.n + 1))}/${p.aylana} aylana`; $('soat').textContent = t < p.start ? '' : p.tugadi ? vaqtM(p.marra.get(id)?.vaqt ?? 0) : vaqtM(t - p.start).slice(0, -2);
  if (q.length > 1) $('jadval').replaceChildren(...q.map(e => { const li = el('li', e.k === id ? 'men' : ''), i = el('i'); i.style.setProperty('--r', xona.oy.find(o => o.id === e.k).rang); i.style.setProperty('--j', (jang.H.get(e.k)?.jon ?? 100) / 100); li.append(i, ismi(e.k)); if (e.k !== id && !p.marra.has(e.k) && p.m) { const f = Math.round(e.x - p.bosib); li.append(el('span', '', `${f > 0 ? '+' : ''}${f} m`)) } return li })); else $('jadval').replaceChildren();
  $('olchov').textContent = `${fpsQ} FPS, ping ${Math.round(soat.ping)} ms`; if (p.xT && n > p.xT) { p.xT = 0; $('xabar').textContent = '' }
}
function xarita(kor) { const g = $('xarita').getContext('2d'); g.clearRect(0, 0, 300, 140); g.drawImage(xarFon, 0, 0); for (const [k, h] of kor) { const [x, y] = XAR(h.x, h.z); g.beginPath(); g.arc(x, y, k === id ? 8 : 6, 0, 7); g.fillStyle = xona.oy.find(o => o.id === k)?.rang ?? '#fff'; g.fill(); g.lineWidth = 2.5; g.strokeStyle = '#15171c'; g.stroke() } }
const zarbaBer = v => { ovoz.zarba(v); sahna.silk = Math.min(2, sahna.silk + v * .12); poyga.gp?.vibrationActuator?.playEffect?.('dual-rumble', { duration: 160, strongMagnitude: Math.min(1, v / 10), weakMagnitude: .4 }).catch(() => { }) };
function poygaKadr(n, dt) {
  const p = poyga, t = soat.hozir(n), q = (p.start - t) / 1000, m = p.m, kor = []; sanoq(q); const men2 = xona && oz(); for (const [k, u] of uzoq) if (u.s) { const h = u.korinish(t); h.tur = xona.oy.find(o => o.id === k)?.mashina; if (h.tur) { h.qalqon = jang.qalqon(k, t); h.s = u.s; h.k = k; kor.push([k, h]) } }
  for (let i = 0; i < p.joy.length; i++) { const k = p.joy[i]; if (k !== id && !uzoq.get(k)?.s) { const o = xona.oy.find(o => o.id === k); if (o) { const j = startJoy(i), a = nuqta(j.s, j.d); kor.push([k, { ...a, vx: 0, vz: 0, r: 0, tur: o.mashina, k, s: { rul: 0, bay: 0, iz: 0, ayl: 900 } }]) } } }
  for (const [k, h] of kor) sahna.joyla(k, { ...h, rul: h.s.rul, tez: Math.hypot(h.vx, h.vz) * (h.s.bay & 8 ? -1 : 1), gaz: (h.s.bay & 4) ? 1 : 0, ayl: h.s.ayl, uz: h.s.uz, tormoz: h.s.bay & 1, qulf: h.s.bay & 2, iz: h.s.iz, og: (h.r * Math.hypot(h.vx, h.vz)) * .0052 }, dt);
  if (m) {
    const olik = jang.olik(t), faol = !olik && !p.tugadi && !$('sozlama').open && !document.hidden;
    const pad = faol ? gamepad() : null;
    const xom = p.tugadi && !olik ? { tormoz: m.tezlik > 9 ? .5 : 0, gaz: m.tezlik < 8 ? .3 : 0, rul: avto(m) } : {}, k = {};
    const magnit = q > 0 ? 0 : jang.kuchlar(m, t, dt, v => ovoz.tiq(v));
    // xom: o‘yinchi bosgani, k: Magnit yordami qo‘shilgani. Har fizika qadamida yangilanadi.
    const kirit = vaqt => { if (faol) tugmalar.ol(vaqt, xom, pad); Object.assign(k, magnit > 0 ? magnitYordam(m, xom, magnit) : xom) };
    kirit(n - (q > 0 ? 0 : dt * 1000));
    p.k = k;
    let z0 = m.zarba;
    if (olik) m.ayl = 900; else if (q <= 0) m.kadr(k, dt, c => { for (const [, h] of kor) if (!(Math.abs(h.x - c.x) > 8 || Math.abs(h.z - c.z) > 8)) toqnash(c, h); if (c.zarba > z0 + 1) zarbaBer(c.zarba); z0 = c.zarba }, qoldiq => kirit(n - qoldiq * 1000));
    m.gazi = q > 0 ? (k.gaz ? .8 : 0) : (k.gaz || 0) * (1 - (k.tormoz || 0));
    if (q > 0) m.ayl = m.gazi ? Math.min(5200, m.ayl + dt * 9000) : Math.max(900, m.ayl - dt * 5000);
    const h = { ...m.korinish(), w: m.w, u: m.u, v: m.v, vx: m.vx, vz: m.vz, ax: m.ax, ay: m.ay, rul: m.rul, tez: m.tezlik * (m.orqaga ? -1 : 1), gaz: m.gazi, ayl: m.ayl, uz: m.uz, tormoz: m.orqaga ? 0 : k.tormoz, qulf: k.qol, iz: m.iz, oz: true }; kor.push([id, h]); sahna.joyla(id, h, dt); p.h = h;
    const y = yaqin(m.x, m.z, m._y?.i ?? -1), ds = ((y.s - p.s + UZUNLIK * 1.5) % UZUNLIK) - UZUNLIK / 2; p.s = y.s; p.bosib += ds; while (p.bosib >= UZUNLIK * (p.n + 1)) p.n++;
    if (q <= 0 && n - p.oxY >= 1000 / HZ - 3) { p.oxY = n; yubor(yoz(m, k, t, p.sak)) }
    // Teskari yurish va tiqilib qolish.
    const old = Math.cos(m.yaw) * y.tx - Math.sin(m.yaw) * y.tz; p.qotdi = !p.tugadi && q < 0 && ((m.tezlik < 1.5 && k.gaz) || (old < -.4 && m.u > 4)) ? p.qotdi + dt : 0; if (p.qotdi > 1.4 && !p.xT) xabarYoz(old < -.4 ? 'Teskari yo‘nalish' : 'tegish' in B.dataset ? 'Trassaga qaytish: ↺' : 'Trassaga qaytish: R', 1200);
    const yaq = kor.filter(e => e[0] !== id).map(([, r]) => ({ r, d: Math.hypot(r.x - m.x, r.z - m.z) })).sort((a, b) => a.d - b.d)[0]; let r = null; if (yaq && yaq.d < 60 && q < 0) { const dx = (yaq.r.x - m.x) / (yaq.d || 1), dz = (yaq.r.z - m.z) / (yaq.d || 1), nis = (yaq.r.vx - m.vx) * dx + (yaq.r.vz - m.vz) * dz; r = { tur: yaq.r.tur, ayl: yaq.r.s.ayl, gaz: yaq.r.s.bay & 4 ? 1 : 0, uzoq: yaq.d, pan: Math.max(-1, Math.min(1, dx * Math.sin(m.yaw) + dz * Math.cos(m.yaw))), dop: Math.max(.7, Math.min(1.4, 340 / (340 + nis))) } } ovoz.yangila(m, r);
    jang.yangila(t, dt, kor, n);
    if (q > 1.2) sahna.lobbi({ x: h.x, z: h.z, yaw: h.yaw }, dt, false); else sahna.kamera(h, dt, p.kam);
    $('tezlik').textContent = Math.round(m.tezlik * 3.6); $('uzatma').textContent = m.orqaga ? 'R' : m.uz; const a = m.ayl / m.p.aylMax, e = $('ayl'); e.style.transform = `scaleX(${Math.min(1, a).toFixed(3)})`; e.classList.toggle('qizil', a > .9);
  } else if (kor[0]) { const h = kor[0][1]; jang.yangila(t, dt, kor, n); sahna.kamera({ ...h, u: 20, v: 0, tez: Math.hypot(h.vx, h.vz) }, dt, 0) } void men2;
  if (n - hudT > 200) { hudT = n; hud(t, n) } if (n - xarT > 66) { xarT = n; xarita(kor) }
}
const avto = m => { const y = yaqin(m.x, m.z), a = nuqta(y.s + 14, 0); let f = Math.atan2(-(a.z - m.z), a.x - m.x) - m.yaw; f = Math.atan2(Math.sin(f), Math.cos(f)); return Math.max(-1, Math.min(1, f * 3)) };

// ---------- Kadrlar ----------
// Fizika doim 120 Hz, ekran esa tanlangan FPS da chiziladi. Brauzer monitor tezligidan ko‘p chiza olmaydi.
// Ekran tezligi 3D chizish boshlanmasdan o‘lchanadi: aks holda sust qurilma o‘zini “30 Hz ekran” deb bilib, avto sifat ishlamay qoladi.
const hzTop = d => Math.round(1000 / [...d].sort((a, b) => a - b)[Math.floor(d.length * .22)]);
const hzTayyor = Promise.race([new Promise(ok => { const d = []; let p = 0; const f = n => { if (p) d.push(n - p); p = n; if (d.length < 40) requestAnimationFrame(f); else { ekranHz = hzTop(d); ok() } }; requestAnimationFrame(f) }), new Promise(ok => setTimeout(ok, 2500))]);
let oxir = performance.now(), sanaT = oxir, sana = 0, fpsQ = 0, sekin = 0, raf = 0, rafOx = 0; const rafD = [];
function kadr(n) {
  requestAnimationFrame(kadr); if (rafOx) { rafD.push(n - rafOx); if (rafD.length === 90) { const h = hzTop(rafD); rafD.length = 0; if (h > ekranHz + 2 && h <= 400) { ekranHz = h; fpsIzoh() } } } rafOx = n;
  const or = 1000 / soz.fps, o = n - oxir; if (o < or - 1.5) return; const dt = Math.min(o / 1000, 1); oxir = o > or * 3 ? n : Math.max(n - or, oxir + or); const haq = Math.min((n - raf) / 1000 || dt, 1); raf = n; yur(n, haq); sana++;
  if (n - sanaT >= 1000) { fpsQ = Math.round(sana * 1000 / (n - sanaT)); sana = 0; sanaT = n; sozla() }
}
function yur(n, dt) { if (!sahna || ekran === 'yuklash') return; if (poyga && ekran === 'poyga') poygaKadr(n, dt); else lobbiKadr(dt); if (!document.hidden) sahna.chiz(Math.min(dt, .1)) }
function lobbiKadr(dt) {
  ovoz.yangila(null); const q = xona?.oy.length ? xona.oy.map((o, i) => [o.id, i]) : [['ozim', 0]]; let men1 = null; for (const [k, i] of q) { const j = startJoy(i), a = nuqta(j.s, j.d); sahna.joyla(k, { ...a, oz: true, tez: 0, iz: 0, rul: k === (id ?? 'ozim') ? .35 : 0 }, dt); if (k === (id ?? 'ozim')) men1 = a } sahna.lobbi(men1 ?? nuqta(-6, 3), dt, innerWidth <= 640);
}
// Avto sifat: tanlangan FPS chiqmayotgan bo‘lsa, tasvir aniqligi asta pasayadi, zaxira bo‘lsa qaytadi.
function sozla() { if (soz.sifat !== 'avto' || document.hidden || ekran === 'yuklash') return; const nish = Math.min(soz.fps, ekranHz); if (fpsQ < nish * .92) sekin++; else sekin = Math.min(0, sekin - .25); if (sekin >= 2 && sahna.olcham > .5) { sahna.olchov(Math.max(.5, sahna.olcham - .12)); sekin = 0; if (sahna.olcham < .7) sahna.past = true } else if (sekin <= -6 && sahna.olcham < 1) { sahna.olchov(Math.min(1, sahna.olcham + .08)); sekin = 0 } }
setInterval(() => { if (document.hidden && poyga) { const n = performance.now(); poygaKadr(n, Math.min((n - raf) / 1000, 1)); raf = n } }, 250);// yashirin oynada ham mashina to‘xtab, holat yuborib turadi

// ---------- Sozlama ----------
function fpsIzoh() { $('fpsIzoh').textContent = soz.fps > ekranHz + 2 ? `Ekraningiz ${ekranHz} Hz, shuning uchun brauzer ${ekranHz} FPS dan oshira olmaydi.` : `Ekraningiz ${ekranHz} Hz. Kamroq FPS batareyani tejaydi.` }
function sozQoy() { xotira.qoy('soz', soz); $('fps').value = soz.fps; $('fpsQ').value = soz.fps; $('ovoz').value = soz.ovoz; $('silk').checked = soz.silk; belgila($('sifat'), soz.sifat); ovoz.ovozi(soz.ovoz); if (sahna) { sahna.kamSilk = soz.silk; sahna.past = soz.sifat === 'past'; const q = { past: .6, orta: .8, yuqori: 1, avto: sahna.olcham }[soz.sifat]; if (q !== sahna.olcham) sahna.olchov(q) } fpsIzoh() }
function sozOch() { tugmalar.tozala(); $('tark').hidden = !poyga; $('sozlama').showModal() }
$('sozOch').onclick = $('sozBtn').onclick = sozOch; $('fps').oninput = e => { soz.fps = +e.target.value; sozQoy() }; $('ovoz').oninput = e => { soz.ovoz = +e.target.value; sozQoy() }; $('silk').onchange = e => { soz.silk = e.target.checked; sozQoy() };
$('tark').onclick = () => { $('sozlama').close(); yubor({ t: 'chiq' }); ketdi() };
$('sifat').replaceChildren(...[['avto', 'Avto'], ['past', 'Past'], ['orta', 'O‘rta'], ['yuqori', 'Yuqori']].map(([k, m]) => { const b = tugma('tn', m, () => { soz.sifat = k; sozQoy() }); b.dataset.k = k; return b }));
$('aylanalar').replaceChildren(...[1, 2, 3, 5].map(k => { const b = tugma('tn', k, () => yubor({ t: 'sozla', aylana: k })); b.dataset.k = k; return b }));

function kir(m) { men.ism = $('ism').value.trim(); if (!men.ism) { $('ism').focus(); return xato('Avval ismingizni yozing.') } xotira.qoy('ism', men.ism); ovoz.yoq(); uz(); ulan({ ...m, ism: men.ism, mashina: men.mashina, rang: men.rang }) }

function offlineBoshlash() {
  men.ism = $('ism').value.trim();
  if (!men.ism) { $('ism').focus(); return xato('Avval ismingizni yozing.') }
  xotira.qoy('ism', men.ism);
  ovoz.yoq();
  uz();

  id = 0;
  xona = {
    kod: '000',
    bosh: 0,
    holat: 'poyga',
    aylana: 3,
    oy: [{ id: 0, ism: men.ism, mashina: men.mashina, rang: men.rang, tayyor: true, aloqa: true, poygada: true }]
  };

  boshla({ vaqt: performance.now() + 3200, aylana: 3, joy: [0] });
}

$('yarat').onclick = offlineBoshlash;
$('botBilan').hidden = true;
$('kirForm').hidden = true; $('kirForm').onsubmit = e => { e.preventDefault(); const k = $('kod').value.replace(/\D/g, ''); if (k.length !== KOD) { $('kod').focus(); return xato(`Kod ${KOD} ta raqamdan iborat.`) } kir({ t: 'kir', kod: k }) }; $('kod').oninput = e => { e.target.value = e.target.value.replace(/\D/g, '').slice(0, KOD) };
$('botQosh').onclick = () => yubor({ t: 'bot' });
$('tayyor').onclick = () => { ovoz.yoq(); const o = oz(); if (xona.bosh === id) yubor({ t: 'boshla' }); else yubor({ t: 'tayyor', v: !o.tayyor }) }; $('yana').onclick = () => yubor({ t: 'lobbi' }); $('chiq').onclick = () => { yubor({ t: 'chiq' }); ketdi() };
$('nusxa').onclick = async () => { const h = `${manzil[0] ?? location.origin}/?kod=${xona.kod}`; let ok = false; try { await navigator.clipboard.writeText(h); ok = true } catch { const t = el('textarea'); t.value = h; document.body.append(t); t.select(); ok = document.execCommand('copy'); t.remove() } $('nusxa').textContent = ok ? 'Havola nusxalandi' : h; setTimeout(() => { $('nusxa').textContent = 'Havolani nusxalash' }, 2500) };
addEventListener('resize', joylashuv); addEventListener('pointerdown', () => ovoz.c && ovoz.yoq()); addEventListener('beforeunload', e => { if (poyga && !poyga.tugadi) e.preventDefault() });

(async () => {
  try { await Promise.all([500, 600, 700].map(w => document.fonts.load(`${w} 20px Barlow`))) } catch { }
  try { sahna = new Sahna($('sahna')) } catch (e) { console.error(e); $('yuklash').textContent = 'Bu brauzerda WebGL ishlamayapti. Chrome yoki Firefox’ning yangi versiyasini oching.'; return }
  try { await sahna.yukla(f => { $('foiz').value = f }) } catch (e) { console.error(e); $('yuklash').textContent = 'Mashinalar yuklanmadi. Sahifani yangilang.'; return }
  await hzTayyor;
  jang = new JangMijoz({ sahna, ovoz, yubor, ismi, xabarYoz, mashina: () => poyga?.m, joyla: markazga, titra: k => poyga?.gp?.vibrationActuator?.playEffect?.('dual-rumble', { duration: 260, strongMagnitude: k, weakMagnitude: k * .6 }).catch(() => { }) });
  // Ro‘yxat uchun mashina rasmlari shu sahnaning o‘zidan olinadi.
  for (const k in MASHINALAR) rasmlar[k] = sahna.rasmi(k); mashinaTanlov($('mashinalar'), k => { if (k !== men.mashina) men.rang = MASHINALAR[k].rang ?? men.rang; men.mashina = k; ozim() }); rangTanlov($('ranglar'), r => { men.rang = r; ozim() }); mashinaTanlov($('mashinalar2'), k => { men.mashina = k; xotira.qoy('mashina', k); yubor({ t: 'tanla', mashina: k }) }); rangTanlov($('ranglar2'), r => { men.rang = r; xotira.qoy('rang', r); yubor({ t: 'tanla', rang: r }) });
  $('ism').value = men.ism; const k = new URLSearchParams(location.search).get('kod')?.replace(/\D/g, ''); if (k?.length === KOD) { $('kod').value = k; B.dataset.kod = '' } sozQoy(); ekranga('kirish'); ozim(); requestAnimationFrame(kadr);
  let j = null; try { j = JSON.parse(sessionStorage.getItem('tp_joy')) } catch { } if (j?.kalit) { xona = { kod: j.kod, oy: [], holat: 'lobbi' }; kalit = j.kalit; ulan({ t: 'qayt', kod: j.kod, kalit }) }
})();
if (new URLSearchParams(location.search).has('sinov')) window.O = { get poyga() { return poyga }, get xona() { return xona }, get sahna() { return sahna }, get fps() { return fpsQ }, get hz() { return ekranHz }, get soat() { return soat }, get jang() { return jang }, uzoq, tugmalar, rafD };
