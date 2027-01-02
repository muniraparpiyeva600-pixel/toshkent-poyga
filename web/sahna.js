// 3D dunyo: kechki Toshkent, trassa, mashinalar, tutun va kamera. Qurilmaga yengil bo‘lishi uchun soyalar hisoblanmaydi,
// binolar, daraxtlar va chiroqlar bir nechta umumiy bo‘lakka birlashtirilgan.
import * as T from 'three';
import { Tutun, MashinaEffekti } from './effekt.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { MASHINALAR } from '/umumiy/mashinalar.js';
import { N, H, X, Z, TX, TZ, K, EN, DEVOR, UZUNLIK, yaqin, nuqta } from '/umumiy/yol.js';

const V = (x, y, z) => new T.Vector3(x, y, z), OSMON = { tepa: 0x18224f, orta: 0x6a4a86, past: 0xffa878, tuman: 0xb98795 };
let urug = 7; const tas = (a = 0, b = 1) => { urug = (urug * 16807) % 2147483647; return a + (b - a) * (urug / 2147483647) };// har qurilmada bir xil shahar
const lateral = (i, d, y = 0) => { i = ((i % N) + N) % N; return [X[i] + TZ[i] * d, y, Z[i] - TX[i] * d] };
function rasm(w, h, chiz, takror) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; chiz(c.getContext('2d'), w, h);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; if (takror) t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4; return t;
}
const nurRasm = () => rasm(64, 64, (g, w) => { const q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, '#fff'); q.addColorStop(.3, 'rgba(255,255,255,.45)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, w, w) });

// Trassa bo‘ylab tasma: d0..d1 (yon masofa), y0..y1 (balandlik).
function tasma(d0, d1, y0, y1, qadam) {
  const n = Math.max(1, Math.round(UZUNLIK / qadam)), P = [], U = [], I = [];
  for (let i = 0; i <= N; i++) { P.push(...lateral(i, d0, y0), ...lateral(i, d1, y1)); const v = i / N * n; U.push(0, v, 1, v); if (i < N) { const a = i * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2) } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); return g;
}
function bolak(P, U, C) {
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); if (U) g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); if (C) g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.computeVertexNormals(); return g;
}
const tort = (P, a, b, c, d) => P.push(...a, ...b, ...c, ...b, ...d, ...c);

export class Sahna {
  constructor(canvas) {
    // Telefonlarda GPU/xotira yukini keskin kamaytirish.
    // Ayniqsa Redmi 10C kabi qurilmalarda WebGL haddan tashqari yuklansa APK yopilib qolishi mumkin.
    this.mobil = matchMedia('(pointer: coarse)').matches || innerWidth <= 800;
    this.r = new T.WebGLRenderer({
      canvas,
      antialias: !this.mobil,
      powerPreference: this.mobil ? 'low-power' : 'high-performance',
      preserveDrawingBuffer: false
    }); this.r.toneMapping = T.ACESFilmicToneMapping; this.r.toneMappingExposure = 1.12;
    this.s = new T.Scene(); this.s.fog = new T.Fog(OSMON.tuman, 90, 620); this.kam = new T.PerspectiveCamera(62, 1, 0.1, 1500);
    this.mash = new Map(); this.model = {}; this.vaqt = 0; this.silk = 0; this.kp = V(0, 6, 20); this.kq = V(0, 1, 0); this.kv = V(0, 0, 0); this.olcham = 1; this.nurT = nurRasm();
    this.osmon(); this.yol(); this.shahar(); this.belgi(); this.effekt();
  }
  osmon() {
    const m = new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: { a: { value: new T.Color(OSMON.tepa) }, b: { value: new T.Color(OSMON.orta) }, c: { value: new T.Color(OSMON.past) }, d: { value: new T.Color(OSMON.tuman) } },
      vertexShader: 'varying vec3 v;void main(){v=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: 'varying vec3 v;uniform vec3 a,b,c,d;void main(){vec3 n=normalize(v);float h=clamp(n.y,0.,1.),q=pow(max(dot(normalize(vec3(n.x,0.,n.z)),vec3(.97,0.,.24)),0.),3.);vec3 past=mix(d,c,.25+.75*q);vec3 k=mix(past,b,smoothstep(.0,.26,h));k=mix(k,a,smoothstep(.16,.62,h));float s=max(dot(n,normalize(vec3(.97,.045,.24))),0.);k+=vec3(1.,.62,.32)*(pow(s,900.)*2.5+pow(s,24.)*.28);gl_FragColor=vec4(k,1.);\n#include <colorspace_fragment>\n}' });
    const d = new T.Mesh(new T.SphereGeometry(1200, 32, 16), m); d.renderOrder = -1; d.frustumCulled = false; this.s.add(d); this.gumbazOsmon = d;
    this.s.add(new T.HemisphereLight(0x9fb0ff, 0x6b5a58, 1.55)); const q = new T.DirectionalLight(0xffb27a, 2.3); q.position.set(97, 26, 24); this.s.add(q);
    const p = new T.PMREMGenerator(this.r), e = new T.Scene(); e.add(d.clone()); const yer = new T.Mesh(new T.CircleGeometry(900, 24), new T.MeshBasicMaterial({ color: 0x3a3440 })); yer.rotation.x = -Math.PI / 2; yer.position.y = -8; e.add(yer);
    // Mobil qurilmada PMREM juda ko‘p GPU/xotira talab qiladi.
    this.muhit = this.mobil ? null : p.fromScene(e, 0.02, 0.1, 2000).texture;
    p.dispose();
  }
  yol() {
    const s = this.s, yer = new T.Mesh(new T.PlaneGeometry(2400, 2400), new T.MeshLambertMaterial({ color: 0x3c423a })); yer.rotation.x = -Math.PI / 2; yer.position.y = -0.12; s.add(yer);
    const asfalt = rasm(512, 512, (g, w, h) => {
      g.fillStyle = '#4a4b52'; g.fillRect(0, 0, w, h); for (let i = 0; i < 9000; i++) { const q = 58 + Math.random() * 34 | 0; g.fillStyle = `rgba(${q},${q},${q + 6},.55)`; g.fillRect(Math.random() * w, Math.random() * h, 2, 2) }
      for (const x of [.24, .4, .6, .76]) { const q = g.createLinearGradient((x - .06) * w, 0, (x + .06) * w, 0); q.addColorStop(0, 'rgba(25,25,30,0)'); q.addColorStop(.5, 'rgba(25,25,30,.3)'); q.addColorStop(1, 'rgba(25,25,30,0)'); g.fillStyle = q; g.fillRect((x - .06) * w, 0, .12 * w, h) }
      g.fillStyle = '#eceae2'; g.fillRect(.022 * w, 0, 7, h); g.fillRect(.978 * w - 7, 0, 7, h); g.fillRect(w / 3 - 3, h * .1, 6, h * .42); g.fillRect(w * 2 / 3 - 3, h * .1, 6, h * .42);
    }, true);
    s.add(new T.Mesh(tasma(-EN, EN, 0, 0, 13), new T.MeshLambertMaterial({ map: asfalt, side: T.DoubleSide })));
    const plitka = rasm(128, 128, (g, w) => { g.fillStyle = '#8b8480'; g.fillRect(0, 0, w, w); g.fillStyle = '#9b938d'; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2) g.fillRect(i * 32, j * 32, 31, 31) }, true), mp = new T.MeshLambertMaterial({ map: plitka, side: T.DoubleSide });
    for (const t of [-1, 1]) s.add(new T.Mesh(tasma(t * EN, t * (DEVOR + .1), -.01, .06, 2.7), mp), new T.Mesh(tasma(t * (DEVOR + .5), t * (DEVOR + 5), .1, .02, 9), new T.MeshLambertMaterial({ color: 0x4e5a3d, side: T.DoubleSide })));
    // Bordyur: burilishlarda oq-qizil.
    const P = [], C = [], oq = [.93, .92, .9], qiz = [.78, .1, .13]; for (let i = 0; i < N; i++) if (Math.max(Math.abs(K[i]), Math.abs(K[(i + 6) % N]), Math.abs(K[(i + N - 6) % N])) > .007) for (const t of [-1, 1]) { tort(P, lateral(i, t * (EN - .25), .015), lateral(i, t * (EN + .75), .07), lateral(i + 1, t * (EN - .25), .015), lateral(i + 1, t * (EN + .75), .07)); for (let k = 0; k < 6; k++) C.push(...(i % 2 ? oq : qiz)) }
    s.add(new T.Mesh(bolak(P, null, C), new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })));
    // Devor va tashqi tomonda yo‘nalish belgilari.
    const devor = rasm(256, 64, (g, w, h) => { g.fillStyle = '#d9d6cf'; g.fillRect(0, 0, w, h); g.fillStyle = '#3f86e0'; g.fillRect(0, 0, w, 14); g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(0, h - 10, w, 10); g.fillRect(w - 3, 0, 3, h) }, true), md = new T.MeshLambertMaterial({ map: devor, side: T.DoubleSide });
    for (const t of [-1, 1]) { const g = tasma(t * (DEVOR + .12), t * (DEVOR + .12), 0, .95, 4), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getY(i), u.getX(i)); s.add(new T.Mesh(g, md)) }
    const Q = [], U = []; for (let i = 0; i < N; i++) if (Math.abs(K[i]) > .013) { const t = Math.sign(K[i]) * (DEVOR + .2); tort(Q, lateral(i, t, .95), lateral(i, t, 2.35), lateral(i + 1, t, .95), lateral(i + 1, t, 2.35)); U.push(0, 0, 0, 1, 1, 0, 0, 1, 1, 1, 1, 0) }
    s.add(new T.Mesh(bolak(Q, U), new T.MeshBasicMaterial({ side: T.DoubleSide, map: rasm(128, 96, (g, w, h) => { g.fillStyle = '#c3122c'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(22, 8); g.lineTo(62, 8); g.lineTo(104, 48); g.lineTo(62, 88); g.lineTo(22, 88); g.lineTo(64, 48); g.fill() }, true) })));
    // Start chizig‘i va o‘rinlar.
    const st = new T.Mesh(new T.PlaneGeometry(2.4, EN * 2), new T.MeshLambertMaterial({ map: rasm(32, 256, (g, w, h) => { for (let i = 0; i < 2; i++) for (let j = 0; j < 16; j++) { g.fillStyle = (i + j) % 2 ? '#f4f4f0' : '#17181c'; g.fillRect(i * 16, j * 16, 16, 16) } }) })); st.rotation.x = -Math.PI / 2; const b = nuqta(0); st.rotation.z = b.yaw; st.position.set(b.x, .02, b.z); s.add(st);
  }
  shahar() {
    const s = this.s, oyna = yoniq => rasm(256, 256, (g, w) => { urug = 99; g.fillStyle = yoniq ? '#000' : '#fff'; g.fillRect(0, 0, w, w); for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { const y = tas() < .38, k = ['#ffd38a', '#ffe9c4', '#ffb765', '#bfe0ff'][tas(0, 4) | 0]; g.fillStyle = y ? k : yoniq ? '#000' : '#77829e'; g.fillRect(i * 32 + 7, j * 32 + 7, 18, 17) } if (!yoniq) { g.fillStyle = 'rgba(0,0,0,.1)'; for (let j = 0; j < 8; j++) g.fillRect(0, j * 32, w, 3) } }, true);
    const P = [], U = [], C = [], rang = [[.80, .72, .62], [.72, .66, .62], [.86, .80, .70], [.62, .62, .68], [.70, .58, .50], [.55, .66, .70]], c = new T.Color(); urug = 4242;
    const quti = (x, z, w, d, h, a, r) => {
      const co = Math.cos(a), si = Math.sin(a), q = (lx, y, lz) => [x + lx * co + lz * si, y, z - lx * si + lz * co], b = [[-w, -d], [w, -d], [w, d], [-w, d]].map(e => e.map(k => k / 2)), o = (tas(0, 8) | 0) / 8, uy = h / 25;
      for (let i = 0; i < 4; i++) { const e = b[i], f = b[(i + 1) % 4], L = Math.round((i % 2 ? d : w) / 3) / 8; tort(P, q(f[0], 0, f[1]), q(e[0], 0, e[1]), q(f[0], h, f[1]), q(e[0], h, e[1])); U.push(o, 0, o + L, 0, o, uy, o + L, 0, o + L, uy, o, uy) }
      tort(P, q(...[b[0][0], h, b[0][1]]), q(b[3][0], h, b[3][1]), q(b[1][0], h, b[1][1]), q(b[2][0], h, b[2][1])); for (let i = 0; i < 6; i++) U.push(.01, .01); for (let i = 0; i < 30; i++) C.push(...(i > 23 ? r.map(k => k * .55) : r));
    };
    const y = {};
    const qadamShahar = this.mobil ? 46 : 31;
    for (let x = -520; x < 540; x += qadamShahar) for (let z = -190; z < 440; z += qadamShahar) { const px = x + tas(-5, 5), pz = z + tas(-5, 5), n = yaqin(px, pz, -1, y), m = Math.hypot(px - X[n.i], pz - Z[n.i]); if (m < 30 || Math.hypot(px + 38, pz - 190) < 62 || (px > 330 && Math.abs(pz) < 34) || tas() < .1) continue; const uz = Math.min(1, m / 160), r = rang[tas(0, 6) | 0], h = tas(9, 17) + (tas() < .3 ? tas(8, 26) : 0) * (.6 + uz); quti(px, pz, tas(13, 23), tas(12, 19), h, m < 60 ? Math.atan2(-TZ[n.i], TX[n.i]) : 0, r.map(k => k * tas(.85, 1.05))) }
    s.add(new T.Mesh(bolak(P, U, C), new T.MeshLambertMaterial({ map: oyna(false), emissiveMap: oyna(true), emissive: 0xffffff, emissiveIntensity: .95, vertexColors: true })));
    // Chinorlar va chiroqlar.
    const jo = [], ch = []; for (let i = 0; i < N; i += this.mobil ? 12 : 7) for (const t of [-1, 1]) { const d = t * (DEVOR + tas(3.4, 6)), [x, , z] = lateral(i + (tas(0, 5) | 0), d), n = yaqin(x, z, -1, y); if (Math.abs(n.d) > DEVOR + 3 && tas() < .8 && !(n.s < 14 || n.s > UZUNLIK - 6)) jo.push([x, z, tas(.8, 1.35)]) }
    const tana = new T.InstancedMesh(new T.CylinderGeometry(.16, .28, 4, 6).translate(0, 2, 0), new T.MeshLambertMaterial({ color: 0x8d7f6d }), jo.length), barg = new T.InstancedMesh(new T.IcosahedronGeometry(2.3, 1).scale(1, 1.25, 1).translate(0, 5.7, 0), new T.MeshLambertMaterial({ flatShading: true }), jo.length), o = new T.Object3D();
    jo.forEach(([x, z, k], i) => { o.position.set(x, 0, z); o.scale.setScalar(k); o.rotation.y = k * 9; o.updateMatrix(); tana.setMatrixAt(i, o.matrix); barg.setMatrixAt(i, o.matrix); barg.setColorAt(i, c.setHSL(tas(.22, .31), tas(.25, .4), tas(.2, .3))) }); s.add(tana, barg);
    for (let i = 4, t = 1; i < N - 6; i += this.mobil ? 28 : 17, t = -t) ch.push([...lateral(i, t * (DEVOR + 1.1)), Math.atan2(-TZ[i], TX[i]) + (t > 0 ? Math.PI : 0), lateral(i, t * 4.2), lateral(i, t * (DEVOR - 1.4), 7.7)]);
    const ust = new T.InstancedMesh(new T.CylinderGeometry(.07, .12, 7.8, 5).translate(0, 3.9, 0), new T.MeshLambertMaterial({ color: 0x3a3f4a }), ch.length), qol = new T.InstancedMesh(new T.BoxGeometry(.16, .12, 2.7).translate(0, 7.8, -1.2), ust.material, ch.length), dog = new T.InstancedMesh(new T.PlaneGeometry(17, 15).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map: this.nurT, color: 0xffb765, transparent: true, opacity: .34, blending: T.AdditiveBlending, depthWrite: false, fog: false }), ch.length), G = [];
    ch.forEach(([x, , z, a, p, g], i) => { o.position.set(x, 0, z); o.scale.setScalar(1); o.rotation.y = a; o.updateMatrix(); ust.setMatrixAt(i, o.matrix); qol.setMatrixAt(i, o.matrix); o.position.set(p[0], .035, p[2]); o.updateMatrix(); dog.setMatrixAt(i, o.matrix); G.push(...g) }); s.add(ust, qol, dog);
    const gg = new T.BufferGeometry(); gg.setAttribute('position', new T.Float32BufferAttribute(G, 3)); s.add(new T.Points(gg, new T.PointsMaterial({ map: this.nurT, color: 0xffd9a0, size: 3.4, transparent: true, blending: T.AdditiveBlending, depthWrite: false })));
  }
  belgi() {
    const s = this.s, m = (c, e = 0) => new T.MeshLambertMaterial({ color: c, emissive: c, emissiveIntensity: e });
    // Teleminora: uzun to‘g‘ri yo‘lning oxirida turadi.
    const tm = new T.Group(), kul = new T.MeshLambertMaterial({ color: 0x8c90a6, fog: false, emissive: 0x3a3558, emissiveIntensity: .6 }); const sil = (a, b, h, y) => { const q = new T.Mesh(new T.CylinderGeometry(a, b, h, 10), kul); q.position.y = y; tm.add(q) };
    sil(3.4, 5.4, 110, 55); sil(9, 6, 7, 66); sil(7, 9, 4, 71.5); sil(1.6, 3, 60, 140); sil(5, 4, 4, 116); sil(.4, 1.2, 60, 200); for (let i = 0; i < 3; i++) { const a = i * 2.094 + .5, q = new T.Mesh(new T.CylinderGeometry(1.5, 2.4, 78, 6), kul); q.position.set(Math.cos(a) * 14, 35, Math.sin(a) * 14); q.rotation.set(Math.sin(a) * -.37, 0, Math.cos(a) * .37); tm.add(q) }
    const qz = new T.BufferGeometry(); qz.setAttribute('position', new T.Float32BufferAttribute([0, 231, 0, 5, 118, 0, -5, 118, 0, 0, 118, 5, 9, 74, 0, -9, 74, 0, 0, 74, 9, 0, 74, -9], 3)); tm.add(new T.Points(qz, new T.PointsMaterial({ map: this.nurT, color: 0xff4a4a, size: 9, transparent: true, blending: T.AdditiveBlending, depthWrite: false, fog: false }))); tm.position.set(610, 0, 4); s.add(tm);
    // Chorsu gumbazi: trassa uni aylanib o‘tadi.
    const koshin = rasm(512, 256, (g, w, h) => { g.fillStyle = '#1fa3a6'; g.fillRect(0, 0, w, h); for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? '#178b95' : '#27b3b0'; g.fillRect(i * 32, 0, 32, h); g.fillStyle = '#f3ead2'; g.fillRect(i * 32, 0, 3, h); for (let j = 0; j < 6; j++) { g.save(); g.translate(i * 32 + 17, j * 42 + 22); g.rotate(Math.PI / 4); g.fillStyle = j % 2 ? '#f0c05a' : '#0c5d86'; g.fillRect(-6, -6, 12, 12); g.restore() } } }, true); koshin.repeat.set(2, 1);
    const gz = new T.Group(), gu = new T.Mesh(new T.SphereGeometry(37, 48, 16, 0, 7, 0, 1.45).scale(1, .62, 1), new T.MeshLambertMaterial({ map: koshin, emissive: 0x0d4a50, emissiveIntensity: .8 })); gu.position.y = 7; gz.add(gu); const asos = new T.Mesh(new T.CylinderGeometry(37.5, 38.5, 11, 48, 1, true), new T.MeshLambertMaterial({ side: T.DoubleSide, map: rasm(512, 128, (g, w, h) => { g.fillStyle = '#d8c7a4'; g.fillRect(0, 0, w, h); for (let i = 0; i < 8; i++) { g.fillStyle = '#ffd287'; g.beginPath(); g.moveTo(i * 64 + 14, h); g.lineTo(i * 64 + 14, 62); g.quadraticCurveTo(i * 64 + 16, 34, i * 64 + 32, 22); g.quadraticCurveTo(i * 64 + 48, 34, i * 64 + 50, 62); g.lineTo(i * 64 + 50, h); g.fill() } }, true), emissive: 0xffc070, emissiveIntensity: .22 })); asos.material.map.repeat.set(3, 1); asos.position.y = 5.5; const uchi = new T.Mesh(new T.ConeGeometry(1.2, 7, 8), m(0xe8b64c, .4)); uchi.position.y = 32; gz.add(asos, uchi); gz.position.set(-38, 0, 190); s.add(gz);
    // Start darvozasi va svetofor.
    const dv = new T.Group(), b = nuqta(0), k = DEVOR + 1; for (const t of [-1, 1]) { const u = new T.Mesh(new T.BoxGeometry(.9, 8.6, .9), m(0x1257b0, .15)); u.position.set(0, 4.3, t * k); dv.add(u) }
    const yoz = rasm(1024, 96, (g, w, h) => { g.fillStyle = '#1257b0'; g.fillRect(0, 0, w, h); g.strokeStyle = '#fff'; g.lineWidth = 5; g.strokeRect(8, 8, w - 16, h - 16); g.fillStyle = '#fff'; g.font = '700 60px Barlow, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('Toshkent poyga', w / 2, h / 2 + 4) });
    const to = new T.Mesh(new T.BoxGeometry(.5, 2, k * 2 + .9), [new T.MeshBasicMaterial({ map: yoz }), new T.MeshBasicMaterial({ map: yoz }), ...Array(4).fill(m(0x1257b0, .15))]); to.position.y = 7.6; dv.add(to);
    this.svet = [0, 1, 2].map(i => { const q = new T.Mesh(new T.SphereGeometry(.42, 14, 10), new T.MeshBasicMaterial({ color: 0x2a1115 })); q.position.set(-.35, 5.9, (i - 1) * 1.25); dv.add(q); return q }); const qt = new T.Mesh(new T.BoxGeometry(.3, 1.15, 3.9), new T.MeshLambertMaterial({ color: 0x14161c })); qt.position.set(-.05, 5.9, 0); dv.add(qt); dv.position.set(b.x + 1.5, 0, b.z); dv.rotation.y = b.yaw; s.add(dv);
    // LED ekranlar.
    [['Somsa issiq', 150, 1, '#d8432b'], ['Choy damlandi', 520, 1, '#0f7f5d'], ['Metro 5 daqiqa', 905, -1, '#1257b0'], ['Non tandirdan', 1290, 1, '#b5661a'], ['Tez, lekin ehtiyot', 1640, 1, '#6a2f8f']].forEach(([y, q, t, r]) => { const n = nuqta(q, t * (DEVOR + 7)), g = new T.Group(), e = new T.Mesh(new T.PlaneGeometry(9, 4.2), new T.MeshBasicMaterial({ side: T.DoubleSide, map: rasm(512, 240, (c, w, h) => { c.fillStyle = r; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(255,255,255,.13)'; for (let i = 0; i < 7; i++) { c.beginPath(); c.moveTo(i * 90 - 40, h); c.lineTo(i * 90 + 5, h - 70); c.lineTo(i * 90 + 50, h); c.fill() } c.fillStyle = '#fff'; c.font = '700 66px Barlow, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(y, w / 2, h / 2 - 8, w - 50) }) })); e.position.y = 6.6; const u = new T.Mesh(new T.CylinderGeometry(.18, .22, 5, 6), m(0x444a55)); u.position.y = 2.4; g.add(e, u); g.position.set(n.x, 0, n.z); g.rotation.y = n.yaw - Math.PI / 2 + t * .45; s.add(g) });
  }
  nuqtaO = { value: 500 };// nuqtalarning ekrandagi o‘lchami, oyna balandligiga bog‘liq
  effekt() {
    this.tutun = new Tutun(this.s);
    // Shina izlari: aylanma ro‘yxat.
    const k = this.in = 900, e = this.izG = new T.BufferGeometry();
    this.ii = 0;
    for (const [key,size] of [['position',3],['uv',2],['color',4]]) {
      e.setAttribute(key,new T.BufferAttribute(new Float32Array(k*6*size),size).setUsage(T.DynamicDrawUsage));
    }
    const map=rasm(64,128,(ctx,w,h)=>{
      const gradient=ctx.createLinearGradient(0,0,w,0);
      for (const [x,a] of [[0,0],[.08,.8],[.48,1],[.93,.85],[1,0]]) gradient.addColorStop(x,'rgba(255,255,255,'+a+')');
      ctx.fillStyle=gradient; ctx.fillRect(0,0,w,h);
      ctx.globalCompositeOperation='destination-out';
      for(const x of [14,25,38,49]) { ctx.globalAlpha=.52; ctx.fillRect(x,0,2,h) }
      for(let i=0;i<1400;i++){
        ctx.globalAlpha=Math.random()*.43;
        ctx.fillRect(Math.random()*w,Math.random()*h,1,3);
      }
    },true);
    const iz=new T.Mesh(e,new T.MeshBasicMaterial({map,vertexColors:true,color:0x100f18,transparent:true,opacity:.67,depthWrite:false,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2}));
    iz.material.forceSinglePass=true;
    iz.frustumCulled=false;
    this.s.add(iz);
  }
  async yukla(foiz) {
    const l = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder); let n = 0; const nom = Object.keys(MASHINALAR).flatMap(t => [t, t + '-uzoq']);
    await Promise.all(nom.map(async f => { const g = await l.loadAsync(`/modellar/${f}.glb`); g.scene.traverse(o => { if (o.material) { o.material.envMap = this.muhit; o.material.envMapIntensity = 1.15 } }); this.model[f] = g.scene; foiz?.(++n / nom.length) }));
  }
  _nusxa(f, tur, rang) {
    const p = MASHINALAR[tur], g = this.model[f].clone(), kuz = new T.Group(), gil = []; let boyoq = null; g.updateMatrixWorld(true);
    for (const o of [...g.children]) {
      const nm = o.name; o.traverse(q => { if (q.material?.name === 'boyoq') { boyoq ??= q.material.clone(); q.material = boyoq } });
      if (nm.startsWith('gild')) { const old = nm[4] === 'F', pv = new T.Group(); pv.position.set(old ? p.a : -p.b, p.gildirak, (nm[5] === 'L' ? -1 : 1) * p.iz / 2); pv.rotation.order = 'YXZ'; o.position.x += p.mx - pv.position.x; o.position.y -= pv.position.y; o.position.z -= pv.position.z; pv.add(o); pv.old = old; pv.indeks = (old ? 0 : 2) + (nm[5] === 'L' ? 0 : 1); gil.push(pv) } else { o.position.x += p.mx; kuz.add(o) }
    }
    if (tur === 'jiguli') { kuz.position.y = -.075; kuz.rotation.z = -.012 }
    const c = new T.Color(rang); if (tur === 'batmobil') c.multiplyScalar(.3).add(new T.Color(.008, .008, .01)); boyoq?.color.copy(c); const G = new T.Group(), og = new T.Group(); og.add(kuz); G.add(og, ...gil); return { G, og, gil, boyoq };
  }
  // Ro‘yxat uchun kichik rasm.
  rasmi(tur) {
    const p0 = { jiguli: 9.4, bmw: 10.6, batmobil: 12, chiron: 10.2, aventador: 10.4, italia: 10 }[tur] ?? 12, w = 276, h = 138, s = new T.Scene(), k = new T.PerspectiveCamera(p0, 2, .1, 60), n = this._nusxa(tur, tur, MASHINALAR[tur].rang ?? '#dfe5ee'), p = MASHINALAR[tur]; s.add(n.G, new T.HemisphereLight(0xffffff, 0x8a8f99, 2.2)); const q = new T.DirectionalLight(0xffffff, 2.4); q.position.set(3, 6, 5); s.add(q); k.position.set(p.mx + 8.2, 3.1, 13); k.lookAt(p.mx, .52, 0);
    const t = new T.WebGLRenderTarget(w, h, { samples: 4, colorSpace: T.SRGBColorSpace }), a = new Uint8Array(w * h * 4), e = this.r.toneMapping; this.r.setRenderTarget(t); this.r.setClearColor(0, 0); this.r.clear(); this.r.render(s, k); this.r.readRenderTargetPixels(t, 0, 0, w, h, a); this.r.setRenderTarget(null); this.r.toneMapping = e; t.dispose();
    const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), d = g.createImageData(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4, j = ((h - 1 - y) * w + x) * 4, al = a[i + 3] / 255 || 1; for (let m = 0; m < 3; m++) d.data[j + m] = 255 * Math.min(1, (a[i + m] / 255 / al)) ** .454; d.data[j + 3] = a[i + 3] } g.putImageData(d, 0, 0); return c.toDataURL('image/png');
  }
  // Mashinani qo‘shish yoki yangilash.
  qoy(id, tur, rang, ism) {
    const e = this.mash.get(id); if (e && e.tur === tur && e.rang === rang && e.ism === ism) return e; if (e) this.ol(id); const p = MASHINALAR[tur], g = new T.Group(), yaqinM = this._nusxa(tur, tur, rang), uzoqM = this._nusxa(tur + '-uzoq', tur, rang); g.add(yaqinM.G, uzoqM.G); uzoqM.G.visible = false;
    const tekis = (w, h, m, x, y) => { const q = new T.Mesh(new T.PlaneGeometry(w, h).rotateX(-Math.PI / 2), m); q.position.set(x, y, 0); g.add(q); return q }, qo = (r, o) => new T.MeshBasicMaterial({ map: this.nurT, color: r, transparent: true, opacity: o, blending: T.AdditiveBlending, depthWrite: false, fog: false });
    const soya = tekis(p.uzun * 1.25, p.en * 1.5, new T.MeshBasicMaterial({ map: this.nurT, color: 0x000000, transparent: true, opacity: .85, depthWrite: false }), p.mx, .03); soya.renderOrder = 1;
    const nur = tekis(p.uzun * 1.75, p.en * 2.5, qo(rang, .75), p.mx, .045); nur.renderOrder = 2; const fara = tekis(19, 8, qo(0xfff0cf, .3), p.mx + p.uzun / 2 + 7.5, .05); fara.renderOrder = 2;
    let yor = null; if (ism) { const mt = new T.SpriteMaterial({ depthTest: false, transparent: true, map: rasm(512, 96, (c, w, h) => { c.font = '600 54px Barlow, sans-serif'; const L = Math.min(w - 20, c.measureText(ism).width + 56), x = (w - L) / 2; c.fillStyle = 'rgba(14,20,44,.78)'; c.beginPath(); c.roundRect(x, 8, L, 78, 14); c.fill(); c.fillStyle = rang; c.fillRect(x + 14, 22, 9, 50); c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(ism, w / 2 + 10, 50, w - 90) }) }); yor = new T.Sprite(mt); yor.scale.set(4.2, .79, 1); yor.position.set(0, 2.35, 0); yor.renderOrder = 9; g.add(yor) }
    const o = { id, tur, rang, ism, p, g, yaqinM, uzoqM, nur, yor, ayl: new Float64Array(4), izE: null, og: 0, eg: 0 }; o.fx = new MashinaEffekti(o); this.s.add(g); this.mash.set(id, o); return o;
  }
  ol(id) { const e = this.mash.get(id); if (!e) return; this.s.remove(e.g); e.fx.yop(); for (const m of e.g.children) if (m.isMesh) { m.geometry.dispose(); m.material.dispose() } e.yor?.material.map.dispose(); e.yor?.material.dispose(); e.yaqinM.boyoq?.dispose(); e.uzoqM.boyoq?.dispose(); this.mash.delete(id) }
  // h: { x, z, yaw, og, eg, rul, tez (m/s), tormoz, iz 0..1 }
  joyla(id, h, dt) {
    const o = this.mash.get(id); if (!o) return; o.g.position.set(h.x, 0, h.z); o.g.rotation.y = h.yaw;  const uz = o.g.position.distanceToSquared(this.kam.position), past = !h.oz && uz > (this.past ? 500 : 2500); o.yaqinM.G.visible = !past; o.uzoqM.G.visible = past; const M = past ? o.uzoqM : o.yaqinM;
    M.og.rotation.set(h.og || 0, 0, h.eg || 0);
    for (let i=0; i<4; i++) {
      const omega = h.w?.[i] ?? (h.qulf && i>=2 ? 0 : h.tez / o.p.gildirak);
      o.ayl[i] -= omega * dt;
    }
    for (const w of M.gil) w.rotation.set(0, w.old ? h.rul || 0 : 0, o.ayl[w.indeks]);
    o.fx.yangila(o, h, Math.min(.1, dt), this, uz, past, M);
    // Raketa yoki mina zarbasi: mashina havoda bir marta ag‘darilib tushadi. Faqat ko‘rinish, fizika tekislikda qoladi.
    if (o.hop) { o.hop.t += dt; const u = Math.min(1, o.hop.t / .85), a = u < 1 ? u * u * (3 - 2 * u) * Math.PI * 2 * o.hop.ish : 0; for (const G of [o.yaqinM.G, o.uzoqM.G]) { G.rotation.x = a; G.position.set(0, 7.2 * u * (1 - u) + .6 * (1 - Math.cos(a)), -.6 * Math.sin(a)) } if (u >= 1) o.hop = null }
    o.g.visible = !o.yoq && !o.mil && (!!h.oz || uz > 18);// kamera ichiga kirib qolgan mashina ekranni to‘smasin
    if (o.yor) { o.yor.visible = uz < 14000 && uz > 45; const k = Math.max(.32, Math.sqrt(uz) / 27); o.yor.scale.set(4.2 * k, .79 * k, 1); o.yor.position.y = 1.75 + .55 * k }
    // Shina izi faqat sirpanishda qoladi.
    if (h.iz > .06 && uz < 6400) this.shinaIzi(o,h);
    else o.izE = null;
  }
  agdar(id) { const o = this.mash.get(id); if (o) o.hop = { t: 0, ish: Math.random() < .5 ? -1 : 1 } }
  shinaIzi(o,h) {
    const c=Math.cos(h.yaw), n=Math.sin(h.yaw);
    const q=[-1,1].map(t=>[h.x-o.p.b*c+t*o.p.iz*.5*n,h.z+o.p.b*n+t*o.p.iz*.5*c]);
    const prev=o.izE;
    if (prev) {
      const d=Math.hypot(q[0][0]-prev[0][0],q[0][1]-prev[0][1]);
      if (d<.32) return;
      if (d<7) {
        const {position,uv,color}=this.izG.attributes;
        const width=o.p.en*.062;
        for(let i=0;i<2;i++){
          const [x0,z0]=prev[i], [x1,z1]=q[i];
          const len=Math.hypot(x1-x0,z1-z0);
          if (len<.001) continue;
          const wx=(z1-z0)/len*width,wz=(x0-x1)/len*width,verts=[];
          tort(verts,[x0-wx,.021,z0-wz],[x0+wx,.021,z0+wz],[x1-wx,.021,z1-wz],[x1+wx,.021,z1+wz]);
          const j=this.ii++%this.in;
          position.array.set(verts,j*18);
          uv.array.set([0,0,1,0,0,len,1,0,1,len,0,len],j*12);
          for(let v=0;v<6;v++) color.setXYZW(j*6+v,1,1,1,Math.min(1,h.iz*1.35));
          for(const attr of [position,uv,color]){
            attr.addUpdateRange(j*6*attr.itemSize,6*attr.itemSize);
            attr.needsUpdate=true;
          }
        }
      }
    }
    o.izE=q;
  }
  izTozala() { this.tutun.tozala(); for(const o of this.mash.values()) o.izE=null; this.izG.attributes.position.array.fill(0); this.izG.attributes.position.clearUpdateRanges(); this.izG.attributes.position.needsUpdate = true }
  svetofor(n) { this.svet.forEach((q, i) => q.material.color.setHex(n === 'yashil' ? 0x2dff6a : i < n ? 0xff2b2b : 0x2a1115)) }

  // Orqadan quvuvchi kamera: prujina bilan ergashadi, tezlikda kengayadi, tormozda engashadi.
  kamera(h, dt, tur) {
    const v = h.tez, u = Math.min(1, v / 60), yon = h.v > 0 || h.v < 0 ? Math.atan2(h.v, Math.max(6, Math.abs(h.u))) : 0, a = h.yaw + yon * .55, c = Math.cos(a), s = Math.sin(a), k = this.kam;
    if (tur === 1) { k.position.set(h.x + Math.cos(h.yaw) * .35, 1.32, h.z - Math.sin(h.yaw) * .35); k.up.set(0, 1, 0); k.lookAt(h.x + Math.cos(h.yaw) * 30, 1.05, h.z - Math.sin(h.yaw) * 30); k.fov = 68 + 20 * u * u; this.kp.copy(k.position) } else {
      const uzoq = 5.9 + u * 1.1 + Math.max(-.5, Math.min(1, (h.ax || 0) * .08)), nx = h.x - c * uzoq, nz = h.z + s * uzoq, ny = 2.25 + u * .25, f = 1 - Math.exp(-dt * 11), g = 1 - Math.exp(-dt * 16);
      // Kamera mashina bilan birga siljiydi, prujina faqat farqqa ishlaydi: katta tezlikda orqada qolib ketmaydi.
      this.kp.x += (h.vx || 0) * dt; this.kp.z += (h.vz || 0) * dt; this.kp.lerp(V(nx, ny, nz), f); this.kq.x += (h.vx || 0) * dt; this.kq.z += (h.vz || 0) * dt; this.kq.lerp(V(h.x + c * 5, 1.05 + Math.min(0, (h.ax || 0) * .02), h.z - s * 5), g);
      k.position.copy(this.kp); k.up.set(0, 1, 0); k.lookAt(this.kq); k.rotateZ(Math.max(-.045, Math.min(.045, -(h.ay || 0) * .0032))); k.fov = 60 + 26 * u * u;
    }
    this.silk = Math.max(this.silk * Math.exp(-dt * 7), 0); const t = this.vaqt * 40, m = this.silk * .16 + (u > .75 ? (u - .75) * .035 : 0); if (this.kamSilk !== false) { k.position.x += Math.sin(t * 1.3) * m; k.position.y += Math.sin(t * 1.7 + 1) * m * .7 } k.updateProjectionMatrix();
  }
  // Lobbi: start chizig‘i atrofida sekin aylanish. siljish: panel ostida qolmasligi uchun markazni suradi.
  lobbi(joy, dt, qisqa) {
    const t = this.vaqt * .11, R = qisqa ? 9.5 : 7.6, a = joy.yaw + .62 + Math.sin(t) * .42, n = V(joy.x + Math.cos(a) * R, 1.75 + Math.sin(t * .7) * .35, joy.z - Math.sin(a) * R), f = 1 - Math.exp(-dt * 2.6); this.kp.lerp(n, f); this.kq.lerp(V(joy.x - Math.cos(joy.yaw) * 1.2, .75, joy.z + Math.sin(joy.yaw) * 1.2), f);
    this.kam.position.copy(this.kp); this.kam.up.set(0, 1, 0); this.kam.lookAt(this.kq); this.kam.fov += (46 - this.kam.fov) * f; this.kam.updateProjectionMatrix();
  }
  siljit(fx, fy) { const { clientWidth: w, clientHeight: h } = this.r.domElement; if (fx || fy) this.kam.setViewOffset(w, h, w * fx, h * fy, w, h); else this.kam.clearViewOffset() }
  olchov(olcham = this.olcham) {
    this.olcham = olcham; const c = this.r.domElement, w = innerWidth, h = innerHeight;
    // Telefonda 1x pixel ratio yetarli: bu GPU yukini ancha kamaytiradi.
    const pr = Math.min(devicePixelRatio, this.mobil ? 1.15 : 2) * olcham; this.r.setPixelRatio(pr); this.r.setSize(w, h, false); this.kam.aspect = w / h; this.kam.updateProjectionMatrix(); this.nuqtaO.value = h * pr * .8;
  }
  chiz(dt) {
    this.vaqt += dt; this.gumbazOsmon.position.copy(this.kam.position);
    this.tutun.chiz(dt);
    this.r.render(this.s, this.kam); for (const a of Object.values(this.izG.attributes)) a.clearUpdateRanges();
  }
}
