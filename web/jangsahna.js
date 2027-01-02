// Aslahalarning 3D ko‘rinishi: yo‘ldagi belgilar, snaryadlar, qalqon, nitro olovi, portlash. Hisob-kitob yo‘q, faqat chizish.
// Hamma shakl va material bir marta yaratiladi, poyga paytida faqat ko‘chiriladi: telefonlarda ham qotmasin.
import * as T from 'three';
import { QUROL, TURLAR, BUYUMLAR } from '/umumiy/qurol.js'; import { MASHINALAR } from '/umumiy/mashinalar.js'; import { belgiChiz } from '/web/belgilar.js';

const QOSH = { transparent: true, blending: T.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false }, rang = t => new T.Color(QUROL[t].rang), UCH = 420, TOL = 8;
const qotir = (...a) => { const p = [], n = []; for (const g of a) { const q = g.index ? g.toNonIndexed() : g; p.push(...q.attributes.position.array); n.push(...q.attributes.normal.array) } const b = new T.BufferGeometry(); b.setAttribute('position', new T.Float32BufferAttribute(p, 3)); b.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); return b };

export class JangSahna {
  constructor(S) {
    this.S = S; this.s = S.s; this.vaqt = 0; this.jism = new Map(); this.aura = new Map(); const nur = this.nur = S.nurT;
    const yer = (w, m) => new T.Mesh(new T.PlaneGeometry(w, w).rotateX(-Math.PI / 2), m), nurM = (r, o = 1) => new T.MeshBasicMaterial({ map: nur, color: r, opacity: o, ...QOSH }), spr = (r, o = 1) => new T.SpriteMaterial({ map: nur, color: r, opacity: o, ...QOSH });
    // Yo‘ldagi belgilar.
    this.bm = {}; this.ym = {}; for (const t of TURLAR) { const c = document.createElement('canvas'); c.width = c.height = 192; belgiChiz(c.getContext('2d'), 192, t); const x = new T.CanvasTexture(c); x.colorSpace = T.SRGBColorSpace; this.bm[t] = new T.SpriteMaterial({ map: x, transparent: true, depthWrite: false, fog: false, toneMapped: false }); this.ym[t] = nurM(QUROL[t].rang, .7) }
    const qutiG = new T.BoxGeometry(2.15, 2.15, 2.15);
    this.qutiM = {};
    for (const t of TURLAR) {
      this.qutiM[t] = new T.MeshBasicMaterial({ color: QUROL[t].rang, transparent: true, opacity: .9, toneMapped: false });
    }
    this.buyum = BUYUMLAR.map((b, i) => {
      const g = new T.Group(), quti = new T.Mesh(qutiG, this.qutiM.nitro), qirra = new T.LineSegments(new T.EdgesGeometry(qutiG), new T.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: .8 }));
      const s = new T.Sprite(this.bm.nitro), y = yer(5.2, this.ym.nitro);
      quti.rotation.set(.35, .35, 0); s.position.y = 1.45; s.scale.setScalar(1.65); y.position.y = .05;
      g.add(quti, qirra, s, y); g.position.set(b.x, 0, b.z); g.visible = false;
      this.s.add(g); return { g, quti, qirra, s, y, tur: null, o: 0, f: i * 1.7 };
    });
    // Snaryad shakllari.
    const tikan = [[0, 1, 0], [1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1], [.7, .7, 0], [-.7, .7, 0], [0, .7, .7], [0, .7, -.7]].map(d => new T.ConeGeometry(.13, .42, 6).translate(0, .62, 0).applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), new T.Vector3(...d).normalize())));
    const minaG = qotir(new T.IcosahedronGeometry(.5, 2), ...tikan), minaM = new T.MeshLambertMaterial({ color: 0x3a0d10, emissive: 0xff2a1c, emissiveIntensity: .55 }), sharG = new T.IcosahedronGeometry(.55, 2), sharM = new T.MeshBasicMaterial({ color: 0xffd9ec, toneMapped: false, fog: false }), oqG = new T.CylinderGeometry(.09, .16, 4.2, 6).rotateZ(-Math.PI / 2), oqM = new T.MeshBasicMaterial({ color: 0xf3dcff, toneMapped: false, fog: false });
    const chaq = document.createElement('canvas'); chaq.width = 256; chaq.height = 128; { const g = chaq.getContext('2d'); g.lineJoin = 'round'; for (let k = 0; k < 7; k++) { let x = k * 37 + 18; const p = [[x, 0]]; for (let y = 16; y <= 128; y += 16) p.push([x += (Math.random() - .5) * 32, y]); for (const [w, c] of [[9, 'rgba(69,211,255,.35)'], [2.6, '#fff']]) { g.beginPath(); p.forEach(q => g.lineTo(...q)); g.lineWidth = w; g.strokeStyle = c; g.stroke() } } } const chT = new T.CanvasTexture(chaq); chT.wrapS = T.RepeatWrapping; chT.colorSpace = T.SRGBColorSpace;
    const tokG = new T.CylinderGeometry(2.1, 2.1, 3.6, 20, 1, true).translate(0, 1.8, 0), tokM = new T.MeshBasicMaterial({ map: chT, color: 0x9fe9ff, side: T.DoubleSide, ...QOSH });
    const halqa = this.halqaG = new T.RingGeometry(.84, 1, 48).rotateX(-Math.PI / 2), halM = r => new T.MeshBasicMaterial({ color: r, side: T.DoubleSide, ...QOSH });
    const sM = { shunt: spr(rang('shunt')), bolt: spr(rang('bolt'), .8), mine: spr(rang('mine')) }, yM = { shunt: nurM(rang('shunt'), .8), bolt: nurM(rang('bolt'), .5), mine: nurM(rang('mine'), .6), shock: nurM(rang('shock'), .8) }, hM = { shunt: halM(rang('shunt')), mine: halM(rang('mine')), shock: halM(rang('shock')) };
    const S1 = (m, k, y = 0) => { const q = new T.Sprite(m); q.scale.setScalar(k); q.position.y = y; return q }, Y1 = (m, k) => { const q = yer(1, m); q.scale.setScalar(k); q.position.y = .06; return q }, H1 = (m, k) => { const q = new T.Mesh(halqa, m); q.scale.setScalar(k); q.position.y = .07; return q };
    this.yasa = {
      shunt: j => { const g = new T.Group(), k = new T.Mesh(sharG, sharM), n = S1(sM.shunt, 3.6, .95); k.position.y = .95; g.add(k, n, Y1(yM.shunt, 8)); if (!j.yurar) g.add(H1(hM.shunt, 1.6)); g.nur1 = n; return g },
      bolt: () => { const g = new T.Group(), k = new T.Mesh(oqG, oqM); k.position.y = .8; g.add(k, S1(sM.bolt, 2.4, .8), Y1(yM.bolt, 5)); return g },
      mine: () => { const g = new T.Group(), k = new T.Mesh(minaG, minaM), n = S1(sM.mine, 2.4, .62); k.position.y = .62; g.add(k, n, Y1(yM.mine, 6), H1(hM.mine, 1.35)); g.nur1 = n; g.ayl = k; return g },
      shock: () => { const g = new T.Group(), k = new T.Mesh(tokG, tokM); g.add(k, Y1(yM.shock, 8), H1(hM.shock, 2.1)); g.ayl = k; g.tok = true; return g },
    };
    // Qalqon: chetlari yorug‘, o‘rtasi shaffof.
    this.qalqonG = new T.SphereGeometry(1, 28, 18); this.qalqonM = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { c: { value: rang('shield') }, t: { value: 0 } },
      vertexShader: 'varying vec3 n,e,q;void main(){q=position;vec4 v=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);e=normalize(-v.xyz);gl_Position=projectionMatrix*v;}', fragmentShader: 'varying vec3 n,e,q;uniform vec3 c;uniform float t;void main(){float f=pow(1.-abs(dot(n,e)),2.2),s=.5+.5*sin(q.y*26.-t*7.);gl_FragColor=vec4(c*1.5+vec3(.25)*f,f*.95+.07+.06*s);}' });
    this.olovM = spr(0xffb02e, .95); this.olovM2 = spr(0xfff3b0); this.magM = halM(rang('magnit')); this.magM.opacity = .38; this.magY = nurM(0xffffff, .55);
    // Rangli uchqunlar va yer bo‘ylab yoyiladigan to‘lqinlar.
    const g = this.ug = new T.BufferGeometry(); for (const [n, k] of [['position', 3], ['c', 3], ['q', 2]]) g.setAttribute(n, new T.BufferAttribute(new Float32Array(UCH * k), k).setUsage(T.DynamicDrawUsage));
    this.u = Array.from({ length: UCH }, () => ({ v: 0 })); this.ui = 0; this.up = new T.Points(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { m: { value: nur }, p: S.nuqtaO }, vertexShader: 'attribute vec2 q;attribute vec3 c;varying float a;varying vec3 k;uniform float p;void main(){a=q.y;k=c;vec4 v=modelViewMatrix*vec4(position,1.);gl_PointSize=min(q.x*p/max(-v.z,.5),380.);gl_Position=projectionMatrix*v;}', fragmentShader: 'uniform sampler2D m;varying float a;varying vec3 k;void main(){gl_FragColor=vec4(k,texture2D(m,gl_PointCoord).a*a);}' })); this.up.frustumCulled = false; this.s.add(this.up);
    this.tol = Array.from({ length: TOL }, () => { const m = new T.Mesh(halqa, halM(0xffffff)); m.visible = false; this.s.add(m); return { m, v: 0, V: 1, R: 1 } }); this.ti = 0;
    // Shaderlar oldindan tayyorlanadi, aks holda birinchi otishda ekran qotib olardi.
    const hid = new T.Group(); for (const t in this.yasa) hid.add(this.yasa[t]({ yurar: false })); const bel = this.buyum[0].g; bel.visible = true; hid.add(this._aura().g); hid.children.forEach(q => { q.visible = true }); this.s.add(hid); S.r.compile(this.s, S.kam); this.s.remove(hid); bel.visible = false;
  }
  _aura() {
    const g = new T.Group(), q = new T.Mesh(this.qalqonG, this.qalqonM), o = new T.Group(), m = new T.Group(); for (const z of [-.5, .5]) for (const [M, k] of [[this.olovM, 1.5], [this.olovM2, .7]]) { const s = new T.Sprite(M); s.position.z = z; s.scale.setScalar(k); o.add(s) }
    const h = new T.Mesh(this.halqaG, this.magM), y = new T.Mesh(new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), this.magY); h.position.y = y.position.y = .06; m.add(h, y); q.renderOrder = 3; g.add(q, o, m); return { g, q, o, m };
  }
  tozala() { for (const n of [...this.jism.keys()]) this._ol(n); for (const a of this.aura.values()) this.s.remove(a.g); this.aura.clear(); for (const b of this.buyum) b.tur = null; for (const u of this.u) u.v = 0; for (const t of this.tol) t.v = 0; for (const o of this.S.mash.values()) { o.yoq = o.mil = false; o.hop = null } }
  _ol(n) { const j = this.jism.get(n); if (j) { this.s.remove(j.g); this.jism.delete(n) } }

  buyumQoy(b, tur) { const q = this.buyum[b]; if (!q) return; if (!tur && q.tur) { const c = rang(q.tur), p = q.g.position; for (let i = 0; i < 10; i++) this.uchqun(p.x, 1.2, p.z, (Math.random() - .5) * 7, Math.random() * 4, (Math.random() - .5) * 7, .5, .45, c, 6) } q.tur = tur; q.g.visible = !!tur; if (tur) {
      q.s.material = this.bm[tur]; q.y.material = this.ym[tur];
      q.quti.material = this.qutiM[tur]; q.qirra.material.color.set(QUROL[tur].rang);
      q.o = 0;
    } }
  jismQoy(j) { this._ol(j.n); const g = this.yasa[j.tur](j); g.position.set(j.x, 0, j.z); this.s.add(g); this.jism.set(j.n, { ...j, g, xx: 0, xz: 0, tug: this.vaqt }) }
  jismOl(n, sabab, x, z) { const j = this.jism.get(n); if (!j) return; if (sabab !== 'muddat') this.portla(x, z, j.tur, sabab === 'tegdi' && j.tur !== 'bolt' ? 1 : .4); this._ol(n) }

  uchqun(x, y, z, vx, vy, vz, o, v, c, og = 0) { const u = this.u[this.ui = (this.ui + 1) % UCH]; u.x = x; u.y = y; u.z = z; u.vx = vx; u.vy = vy; u.vz = vz; u.o = o; u.v = u.V = v; u.c = c; u.og = og }
  tolqin(x, z, R, V, c) { const t = this.tol[this.ti = (this.ti + 1) % TOL]; t.m.position.set(x, .3, z); t.R = R; t.v = t.V = V; t.m.material.color.copy(c) }
  portla(x, z, tur, k = 1) {
    const c = rang(tur), oq = new T.Color(1, .95, .85); this.tolqin(x, z, 2 + 6 * k, .45, c); this.uchqun(x, .9, z, 0, 0, 0, 5 + 5 * k, .18, oq);
    for (let i = 0; i < 12 + 26 * k; i++) { const a = Math.random() * 6.28, v = (3 + Math.random() * 11) * (.5 + .6 * k); this.uchqun(x, .7, z, Math.cos(a) * v, 2 + Math.random() * 8 * k, Math.sin(a) * v, .35 + Math.random() * .7, .35 + Math.random() * .5, i % 3 ? c : oq, 14) }
  }
  halokat(x, z) { this.portla(x, z, 'barge', 1.6); this.portla(x, z, 'mine', 1.4); const c = new T.Color(1, .45, .12); for (let i = 0; i < 26; i++) this.uchqun(x + Math.random() - .5, .6, z + Math.random() - .5, (Math.random() - .5) * 3, 1.5 + Math.random() * 4, (Math.random() - .5) * 3, 1.6 + Math.random() * 2, .7 + Math.random() * .9, c, -1) }
  barge(x, z) { const c = rang('barge'); this.tolqin(x, z, 13, .42, c); this.tolqin(x, z, 9, .55, c); for (let i = 0; i < 36; i++) { const a = i / 36 * 6.283; this.uchqun(x + Math.cos(a) * 2, .5, z + Math.sin(a) * 2, Math.cos(a) * 24, .8, Math.sin(a) * 24, .8, .4, c) } }

  // t: server vaqti; kor: Map id -> ko‘rinish; H: Map id -> { shield, nitro, orqa, magnit, himoya, olik } (server vaqti).
  yangila(t, dt, kor, H) {
    this.vaqt += dt; const k = this.S.kam.position, w = this.vaqt; this.qalqonM.uniforms.t.value = w;
    for (const b of this.buyum) { const p = b.g.position, d = (p.x - k.x) ** 2 + (p.z - k.z) ** 2, bor = !!b.tur && d < 160e3; b.g.visible = !!bor; if (!bor) continue; b.o = Math.min(1, b.o + dt * 3); const o = b.o * (2 - b.o); b.s.position.y = 1.45 + Math.sin(w * 2.4 + b.f) * .16; b.s.scale.setScalar(1.65 * o); b.quti.position.y = 1.25 + Math.sin(w * 2.1 + b.f) * .16; b.quti.rotation.x += dt * 1.15; b.quti.rotation.y += dt * 1.8; b.qirra.position.copy(b.quti.position); b.qirra.rotation.copy(b.quti.rotation); b.y.scale.setScalar(o) }
    for (const j of this.jism.values()) {
      const g = j.g; if (j.yurar) { const T1 = Math.min(.3, (t - j.t) / 1000 || 0), f = Math.exp(-(t - (j.tx ?? t)) / 80); g.position.set(j.x + j.vx * T1 + j.xx * f, 0, j.z + j.vz * T1 + j.xz * f); g.rotation.y = Math.atan2(-j.vz, j.vx); if (j.tur === 'shunt') { g.nur1.scale.setScalar(3.4 + Math.sin(w * 30) * .5); j.iz = (j.iz || 0) + dt * 90; while (j.iz > 1) { j.iz--; this.uchqun(g.position.x, .95 + (Math.random() - .5) * .5, g.position.z, j.vx * .15 + (Math.random() - .5) * 3, (Math.random() - .3) * 2, j.vz * .15 + (Math.random() - .5) * 3, .9 + Math.random() * .5, .4, this.shC ??= rang('shunt')) } } continue }
      // Oldinga otilgan mina havodan uchib boradi.
      if (j.dan && t < j.tayyor) { const u = Math.max(0, 1 - (j.tayyor - t) / 500); g.position.set(j.dan.x + (j.x - j.dan.x) * u, 4 * 3.2 * u * (1 - u), j.dan.z + (j.z - j.dan.z) * u) } else g.position.set(j.x, 0, j.z);
      if (g.ayl) g.ayl.rotation.y = w * (g.tok ? 5 : 1.4); if (g.nur1) g.nur1.scale.setScalar(j.tur === 'mine' ? (Math.sin(w * 9 + j.n) > .2 ? 2.8 : 1.3) : 3 + Math.sin(w * 6) * .5); if (g.tok) { const u = Math.min(1, (w - j.tug) * 4); g.scale.set(1, u * (.85 + .3 * Math.random()), 1); if (Math.random() < dt * 14) this.uchqun(j.x + (Math.random() - .5) * 3.6, .3, j.z + (Math.random() - .5) * 3.6, 0, 4 + Math.random() * 4, 0, .5, .35, this.toC ??= rang('shock')) }
    }
    for (const [id, h] of kor) {
      const o = this.S.mash.get(id), x = H.get(id); if (!o || !x) continue; o.yoq = !!x.olik; o.mil = t < x.himoya && Math.sin(w * 26) < -.1; const q = t < x.shield, n = t < x.nitro, m = t < x.magnit; let a = this.aura.get(id); if (!q && !n && !m) { if (a) a.g.visible = false; continue }
      if (!a) { a = this._aura(); this.aura.set(id, a); this.s.add(a.g) } const p = MASHINALAR[o.tur], c = Math.cos(h.yaw), s = Math.sin(h.yaw); a.g.visible = !o.yoq; a.g.position.set(h.x + c * p.mx, 0, h.z - s * p.mx); a.g.rotation.y = h.yaw;
      a.q.visible = q && !(x.shield - t < 900 && Math.sin(w * 24) < 0); a.q.position.y = .55; a.q.scale.set(p.uzun * .64, 1.55, p.en * .92); a.m.visible = m && !(x.magnit - t < 900 && Math.sin(w * 24) < 0); a.m.children[0].scale.set(p.uzun * .62 + Math.sin(w * 8) * .1, 1, p.en * .85); a.m.children[1].scale.set(p.uzun * 1.7, 1, p.en * 2.4); a.o.visible = n; a.o.position.set(x.orqa ? p.uzun * .5 : -p.uzun * .52, .5, 0); a.o.children.forEach((e, i) => e.scale.setScalar((i % 2 ? .7 : 1.5) * (.8 + Math.random() * .5)));
      if (n && !o.yoq) { a.iz = (a.iz || 0) + dt * 70; while (a.iz > 1) { a.iz--; const y = Math.random() < .5 ? -.5 : .5, e = x.orqa ? p.uzun * .5 : -p.uzun * .52; this.uchqun(h.x + c * (p.mx + e) + s * y, .5, h.z - s * (p.mx + e) + c * y, (h.vx || 0) * .45 + Math.random() - .5, Math.random(), (h.vz || 0) * .45 + Math.random() - .5, .9, .28, x.orqa ? this.koC ??= new T.Color(.6, .8, 1) : this.olC ??= new T.Color(1, .55, .1)) } }
    }
    const P = this.ug.attributes.position, C = this.ug.attributes.c, Q = this.ug.attributes.q; this.u.forEach((u, i) => { if (u.v > 0) { u.v -= dt; u.x += u.vx * dt; u.y += u.vy * dt; u.z += u.vz * dt; u.vy -= u.og * dt; if (u.y < .05) { u.y = .05; u.vy *= -.4 } const e = Math.max(0, u.v / u.V); P.setXYZ(i, u.x, u.y, u.z); C.setXYZ(i, u.c.r, u.c.g, u.c.b); Q.setXY(i, u.o * (.4 + .6 * e), e) } else Q.setXY(i, 0, 0) }); P.needsUpdate = C.needsUpdate = Q.needsUpdate = true;
    for (const q of this.tol) { q.v -= dt; q.m.visible = q.v > 0; if (q.v > 0) { const e = 1 - q.v / q.V; q.m.scale.setScalar(.5 + q.R * (1 - (1 - e) ** 2)); q.m.material.opacity = 1 - e } }
  }
  // Serverdan yangi joy keldi: farq birdan emas, asta yo‘qoladi.
  jismJoy(q, t) { const j = this.jism.get(q.n); if (!j) return; const e = j.g.position, T1 = Math.min(.3, Math.max(0, (t - q.t) / 1000)); j.x = q.x; j.z = q.z; j.vx = q.vx; j.vz = q.vz; j.nish = q.nish; if (j.t) { j.xx = e.x - (q.x + q.vx * T1); j.xz = e.z - (q.z + q.vz * T1); if (Math.hypot(j.xx, j.xz) > 8) j.xx = j.xz = 0 } j.t = q.t; j.tx = t }
}
