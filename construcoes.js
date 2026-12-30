// Portais, lanternas, ponte, templo e enfeites da trilha.
import * as THREE from 'three';
import { TAU, dado, peca, junta, caixa, torno, cor, mistura, pintura, limite, suave, mix, sorte } from './util.js';

export const cil = (r0, r1, h, l = 12) => new THREE.CylinderGeometry(r0, r1, h, l);
const VERM = '#c9331f', VERM2 = '#8f1d14', PRETO = '#241c1c', OURO = '#e8b23c';
/** pinta a peça com luz por cima e sombra embaixo, para o volume aparecer mesmo na névoa */
export const tom = (claro, escuro, y0, y1) => { const a = cor(escuro), b = cor(claro), t = new THREE.Color(); return (x, y, z, nx, ny) => t.copy(a).lerp(b, limite(suave(y0, y1, y) * .75 + .25 * (ny * .5 + .5))); };

/* ---------- desenho da serpente, usado nas bandeiras e no pátio ---------- */
export function emblema(c, x, y, r, pele, fundo) {
  c.save(); c.translate(x, y); c.scale(r / 100, r / 100); c.lineCap = c.lineJoin = 'round';
  c.strokeStyle = pele; c.lineWidth = 19; c.beginPath(); c.moveTo(40, -66); c.bezierCurveTo(-70, -92, -84, -10, -6, 0); c.bezierCurveTo(78, 12, 66, 88, -46, 66); c.stroke();
  c.lineWidth = 9; c.beginPath(); c.moveTo(-46, 66); c.quadraticCurveTo(-74, 60, -80, 40); c.stroke();
  c.fillStyle = pele; c.beginPath(); c.moveTo(26, -82); c.quadraticCurveTo(66, -92, 88, -62); c.quadraticCurveTo(70, -42, 34, -50); c.closePath(); c.fill();
  c.strokeStyle = fundo; c.lineWidth = 4; c.beginPath(); c.moveTo(58, -60); c.lineTo(86, -61); c.stroke(); c.fillStyle = fundo; c.beginPath(); c.ellipse(56, -72, 6, 4, .3, 0, TAU); c.fill();
  c.strokeStyle = pele; c.lineWidth = 3.4; c.beginPath(); c.moveTo(88, -62); c.lineTo(108, -56); c.moveTo(100, -58.4); c.lineTo(110, -66); c.stroke(); c.restore();
}

/* ---------- portal vermelho, atravessado no caminho ---------- */
export function portal({ vao = 5.6, alto = 4.1, grosso = .17, corda = true } = {}) {
  const g = [], z = vao / 2, laca = tom('#e24a2c', '#a32417', 0, alto * .7), cap = '#2a2024';
  for (const s of [-1, 1]) {
    g.push(peca(cil(grosso * .86, grosso, alto, 14), laca, { p: [0, alto / 2, s * z], r: [s * .025, 0, 0] })); g.push(peca(cil(grosso * 1.16, grosso * 1.3, .56, 14), PRETO, { p: [0, .28, s * z * 1.012] })); g.push(peca(cil(grosso * 1.22, grosso * 1.22, .06, 14), OURO, { p: [0, .58, s * z * 1.012] }));
    g.push(peca(caixa(.5, .16, .5, .03), '#8d8a80', { p: [0, .05, s * z * 1.014] })); g.push(peca(cil(grosso * 1.12, grosso * 1.12, .1, 14), cap, { p: [0, alto - .05, s * z * .985] }));
  }
  g.push(peca(caixa(.2, .3, vao + 1.1, .03), laca, { p: [0, alto * .8, 0] })); g.push(peca(caixa(.16, alto * .13, .34, .02), laca, { p: [0, alto * .9, 0] }));
  // viga de cima, curva nas pontas
  const viga = (larg, alt, comp, y, c, curva) => { const b = new THREE.BoxGeometry(larg, alt, comp, 1, 1, 22), P = b.attributes.position; for (let i = 0; i < P.count; i++) { const u = P.getZ(i) / (comp / 2); P.setY(i, P.getY(i) + curva * Math.abs(u) ** 2.6); if (P.getY(i) > 0 || alt < .13) P.setZ(i, P.getZ(i) * 1.012); } b.computeVertexNormals(); return peca(b, c, { p: [0, y, 0] }); };
  g.push(viga(.26, .2, vao + 1.5, alto + .06, laca, .22)); g.push(viga(.36, .17, vao + 1.9, alto + .24, tom('#e24a2c', '#b52a1b', alto, alto + .5), .26)); g.push(viga(.46, .1, vao + 2.05, alto + .37, tom('#4a3a3e', '#241c22', alto, alto + .6), .28));
  // placa
  g.push(peca(caixa(.08, .62, .5, .02), '#241c1c', { p: [-.14, alto * .905, 0] })); g.push(peca(caixa(.03, .5, .38, .01), '#f1d793', { p: [-.19, alto * .905, 0] })); g.push(peca(caixa(.03, .5, .38, .01), '#f1d793', { p: [.19, alto * .905, 0] })); g.push(peca(caixa(.08, .62, .5, .02), '#241c1c', { p: [.14, alto * .905, 0] }));
  if (corda) {
    const N = 40, pt = u => new THREE.Vector3(0, alto * .8 - .24 - .42 * Math.sin(Math.PI * u), (u - .5) * (vao - .3)), q = new THREE.CatmullRomCurve3(Array.from({ length: 13 }, (_, i) => pt(i / 12)));
    for (const f of [0, Math.PI]) { class T extends THREE.Curve { getPoint(u, o = new THREE.Vector3()) { q.getPointAt(limite(u), o); const a = u * 62 + f, r = .034 + .03 * Math.sin(Math.PI * u); o.x += Math.cos(a) * r; o.y += Math.sin(a) * r; return o; } } g.push(peca(new THREE.TubeGeometry(new T(), N * 5, .05, 5), tom('#f0dca4', '#a98a4c', alto * .5, alto * .8))); }
    for (let i = 0; i < 5; i++) { const p = pt((i + .8) / 5.6), w = .15; for (let k = 0; k < 4; k++) g.push(peca(caixa(.012, .17, w, .004), k % 2 ? '#e9e6da' : '#ffffff', { p: [0, p.y - .16 - k * .13, p.z + (k % 2 ? .055 : -.055)], r: [0, 0, 0] })); g.push(peca(cil(.03, .06, .2, 7), '#d9bd77', { p: [0, p.y - .1, p.z + .28] })); }
  }
  return junta(g);
}

/** telhado de quatro águas com as pontas viradas para cima. Devolve { telha, enfeite } */
export function telhado({ l, f, alto, crista = .45, sobe = .5, y = 0, z = 0, x = 0, grosso = .16, cores = ['#3f5f6b', '#20343f'] }) {
  const lc = l / 2 * crista, prof = v => alto * (1 - v) ** 1.42, P = [], U = [], I = [], ns = 28, nv = 9;
  const ponto = (lado, s, v) => { const e = sobe * Math.abs(s) ** 5 * v ** 2.4, h = prof(v) + e; if (lado < 2) { const k = lado ? -1 : 1; return [k * s * (lc + (l / 2 - lc) * v), h, k * v * f / 2]; } const k = lado === 2 ? 1 : -1; return [k * (lc + (l / 2 - lc) * v), h, -k * s * v * f / 2]; };
  for (let lado = 0; lado < 4; lado++) { const b = P.length / 3, comp = lado < 2 ? l : f, desce = Math.hypot(lado < 2 ? f / 2 : l / 2 - lc, alto); for (let j = 0; j <= nv; j++) for (let i = 0; i <= ns; i++) { const s = i / ns * 2 - 1, v = j / nv, p = ponto(lado, s, v); P.push(...p); U.push((lado < 2 ? p[0] * (lado ? -1 : 1) : p[2] * (lado === 2 ? -1 : 1)) / .62, -v * desce / .5); if (i && j) { const a = b + j * (ns + 1) + i; I.push(a - ns - 2, a - 1, a, a - ns - 2, a, a - ns - 1); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); g.translate(x, y, z);
  const e = [], c1 = tom(mistura(cores[0], '#ffffff', .18), cores[1], y, y + alto), beira = [];
  for (let lado = 0; lado < 4; lado++) { const pts = Array.from({ length: 21 }, (_, i) => new THREE.Vector3(...ponto(lado, i / 10 - 1, 1))); beira.push(new THREE.CatmullRomCurve3(pts)); }
  for (const q of beira) { e.push(peca(new THREE.TubeGeometry(q, 40, grosso * .55, 6), '#6e2318', { p: [x, y - grosso * .5, z] })); e.push(peca(new THREE.TubeGeometry(q, 40, grosso * .3, 6), OURO, { p: [x, y - grosso * .02, z] })); }
  for (const [lado, s] of [[0, 1], [0, -1], [1, 1], [1, -1]]) { const q = new THREE.CatmullRomCurve3(Array.from({ length: 9 }, (_, i) => new THREE.Vector3(...ponto(lado, s, i / 8)))); e.push(peca(new THREE.TubeGeometry(q, 18, grosso * .62, 7), c1, { p: [x, y + grosso * .4, z] })); const p = q.getPoint(1); e.push(peca(new THREE.SphereGeometry(grosso * .95, 10, 8), OURO, { p: [x + p.x, y + p.y + grosso * .5, z + p.z] })); }
  if (lc > .05) { e.push(peca(caixa(lc * 2 + .3, grosso * 1.9, grosso * 1.8, .04), c1, { p: [x, y + alto + grosso * .5, z] })); for (const s of [-1, 1]) { const o = [x + s * (lc + .12), y + alto + grosso * 1.5, z]; e.push(peca(torno([[0, -.1], [.16, -.06], [.2, .08], [.12, .22], [.05, .34], [0, .5]], 10), OURO, { p: o, r: [0, 0, -s * .28], e: grosso * 6 })); } } else e.push(peca(torno([[.02, -.1], [.2, 0], [.16, .12], [.22, .26], [.09, .42], [0, .62]], 12), OURO, { p: [x, y + alto + .05, z], e: grosso * 5 }));
  return { telha: g, enfeite: junta(e) };
}
export const texturaTelha = () => pintura(256, 256, (c, w, h) => {
  c.fillStyle = '#2b4652'; c.fillRect(0, 0, w, h);
  for (let i = 0; i < 2; i++) { const g = c.createLinearGradient(i * w / 2, 0, (i + 1) * w / 2, 0); g.addColorStop(0, '#16272f'); g.addColorStop(.14, '#2a4653'); g.addColorStop(.42, '#7fa3ab'); g.addColorStop(.56, '#5c828c'); g.addColorStop(.86, '#284551'); g.addColorStop(1, '#14242c'); c.fillStyle = g; c.fillRect(i * w / 2, 0, w / 2, h); }
  for (let j = 0; j < 2; j++) { const y = (j + 1) * h / 2; const g = c.createLinearGradient(0, y - 40, 0, y); g.addColorStop(0, 'rgba(10,20,26,0)'); g.addColorStop(.8, 'rgba(10,20,26,.42)'); g.addColorStop(1, 'rgba(8,16,22,.85)'); c.fillStyle = g; c.fillRect(0, y - 40, w, 40); c.fillStyle = 'rgba(210,236,236,.32)'; c.fillRect(0, y - h / 2, w, 7); }
}, { repete: true });

/** lanterna de pedra: { pedra, luz } */
export function lanterna({ tons = ['#c3c2b2', '#6b6f69'], verde = '#7e9c45', luz = ['#ffb545', '#fff2b8'] } = {}) {
  const s = tom(...tons, 0, 1.7), g = [], m = cor(verde), t = new THREE.Color(), claro = cor(luz[1]);
  const musgo = (x, y, z, nx, ny, nz) => t.copy(s(x, y, z, nx, ny)).lerp(m, suave(.55, .95, ny + .3 * Math.sin(x * 23 + z * 17)) * .5);
  g.push(peca(caixa(.66, .15, .66, .03), musgo, { p: [0, .07, 0] })); g.push(peca(torno([[.29, 0], [.29, .06], [.2, .13], [.135, .2], [.125, .42], [.16, .45], [.16, .51], [.125, .54], [.13, .74], [.2, .82], [.3, .88], [.3, .96], [0, .96]], 14), musgo, { p: [0, .14, 0] }));
  for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) g.push(peca(caixa(.075, .3, .075, .01), musgo, { p: [x * .15, 1.24, z * .15] })); g.push(peca(caixa(.4, .05, .4, .01), musgo, { p: [0, 1.12, 0] }));
  const q = telhado({ l: .92, f: .92, alto: .27, crista: 0, sobe: .1, y: 1.4, grosso: .05 }); g.push(peca(q.telha, musgo)); g.push(peca(torno([[.42, 0], [.3, .03], [0, .03]], 4), '#7c7f76', { p: [0, 1.38, 0], r: [0, Math.PI / 4, 0] })); g.push(peca(torno([[.02, 0], [.09, .02], [.07, .07], [.1, .13], [.05, .21], [0, .29]], 10), musgo, { p: [0, 1.66, 0] }));
  return { pedra: junta(g), luz: junta([peca(caixa(.27, .27, .27, .02), (x, y) => t.set(luz[0]).lerp(claro, suave(1.36, 1.14, y)), { p: [0, 1.24, 0] })]) };
}
const m2 = cor('#fff2b8');

/** bandeira comprida: { mastro, pano } (o pano usa textura) */
export function bandeira(alto = 3.7) {
  const g = [peca(cil(.032, .042, alto, 8), tom('#b9c768', '#5e7a34', 0, alto), { p: [0, alto / 2, 0] }), peca(cil(.02, .02, .84, 6), '#8a5a34', { p: [.36, alto - .16, 0], r: [0, 0, Math.PI / 2] }), peca(torno([[0, -.06], [.06, 0], [.05, .06], [0, .15]], 8), OURO, { p: [0, alto + .03, 0] })];
  const p = new THREE.PlaneGeometry(.72, 2.3, 5, 14); p.translate(.41, alto - .2 - 1.15, 0); return { mastro: junta(g), pano: p };
}
export const texturaBandeira = (fundo, escuro, desenho) => pintura(256, 820, (c, w, h) => {
  const g = c.createLinearGradient(0, 0, w, 0); g.addColorStop(0, escuro); g.addColorStop(.12, fundo); g.addColorStop(.88, fundo); g.addColorStop(1, escuro); c.fillStyle = g; c.fillRect(0, 0, w, h);
  c.fillStyle = OURO; c.fillRect(0, 0, w, 20); c.fillRect(0, h - 74, w, 9); c.fillRect(18, 34, 5, h - 120); c.fillRect(w - 23, 34, 5, h - 120);
  emblema(c, w / 2, 190, 88, desenho, fundo); c.fillStyle = desenho; for (let i = 0; i < 4; i++) { const y = 350 + i * 92; c.save(); c.translate(w / 2, y); c.beginPath(); c.moveTo(-58, -20); c.quadraticCurveTo(0, -46, 58, -20); c.lineTo(40, 6); c.quadraticCurveTo(0, -18, -40, 6); c.closePath(); c.fill(); c.beginPath(); c.moveTo(-34, 16); c.quadraticCurveTo(0, -2, 34, 16); c.lineTo(0, 42); c.closePath(); c.fill(); c.restore(); }
  c.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(i * w / 5, h); c.lineTo((i + .5) * w / 5, h - 48); c.lineTo((i + 1) * w / 5, h); c.fill(); }
});

/** lanternas de papel penduradas em um fio */
export function lanternaDePapel() {
  const t = new THREE.Color(), a = cor('#ff5a30'), b = cor('#ffd27a'), corpo = torno([[.07, 0], [.13, .02], [.2, .1], [.225, .19], [.2, .28], [.13, .36], [.07, .38]], 14);
  return { papel: junta([peca(corpo, (x, y) => t.copy(a).lerp(b, .15 + .85 * Math.sin(Math.PI * limite((y + .4) / .4)) ** 1.6).multiplyScalar(.82 + .18 * Math.sin(y * 95)), { p: [0, -.42, 0] })]), ferro: junta([peca(cil(.075, .075, .035, 12), PRETO, { p: [0, -.03, 0] }), peca(cil(.075, .075, .035, 12), PRETO, { p: [0, -.43, 0] }), peca(cil(.012, .03, .17, 6), '#d8362a', { p: [0, -.54, 0] })]) };
}

/** corrimão da ponte, de x0 a x1 */
export function corrimao(x0, x1, z, alto = .92) {
  const g = [], L = x1 - x0, m = (x0 + x1) / 2, laca = tom('#e0492d', '#a32718', 0, alto), n = Math.round(L / 1.65);
  g.push(peca(caixa(L, .11, .13, .02), laca, { p: [m, alto, z] })); g.push(peca(caixa(L, .08, .08, .015), laca, { p: [m, alto * .55, z] })); g.push(peca(caixa(L + .2, .24, .24, .02), tom('#c43c25', '#7c1c12', -.3, .1), { p: [m, -.02, z] }));
  for (let i = 0; i <= n; i++) { const x = x0 + L * i / n, a = i % 3 === 0; g.push(peca(caixa(a ? .2 : .11, alto + (a ? .3 : .06), a ? .2 : .11, .015), laca, { p: [x, (alto + (a ? .3 : .06)) / 2, z] })); if (a) { g.push(peca(cil(.11, .11, .08, 12), '#3b3430', { p: [x, alto + .32, z] })); g.push(peca(torno([[.07, 0], [.12, .05], [.13, .12], [.08, .2], [.03, .26], [0, .33]], 12), OURO, { p: [x, alto + .35, z] })); } else for (const k of [-.55, .55]) g.push(peca(caixa(.05, alto * .5, .05, .01), laca, { p: [x + k, alto * .28, z] })); }
  return junta(g);
}

/** fachada do templo. Devolve as partes por material */
export function templo() {
  const g = [], luz = [], telhas = [], enfeites = [], r = dado(5), pedra = tom('#d8cdb8', '#857c70', -.2, 1.1), laca = tom('#d63f27', '#8d1f14', 1, 4.6), t = new THREE.Color();
  // base de pedra com escada
  g.push(peca(caixa(17, 1.02, 6.2, .05), pedra, { p: [0, .5, -3.2] })); g.push(peca(caixa(17.4, .16, 6.6, .04), '#e3d8c2', { p: [0, 1.06, -3.2] })); for (let i = 0; i < 26; i++) g.push(peca(caixa(.58, .4, .06, .02), () => t.set('#a79c8c').multiplyScalar(.85 + .3 * sorte(i)), { p: [-8.05 + i * .645 + (i > 12 ? 0 : 0), i % 2 ? .3 : .68, -.08] }));
  for (let i = 0; i < 5; i++) g.push(peca(caixa(5, .21, .42, .025), i % 2 ? '#cfc4ae' : '#ddd2bd', { p: [0, .1 + i * .21, 1.55 - i * .38] })); for (const s of [-1, 1]) { g.push(peca(caixa(.36, .5, 2.2, .04), pedra, { p: [s * 2.7, .3, .85] })); g.push(peca(caixa(.36, 1.1, .5, .04), pedra, { p: [s * 2.7, .6, .05] })); g.push(peca(torno([[.16, 0], [.24, .06], [.2, .2], [.12, .3], [0, .34]], 12), '#c9beaa', { p: [s * 2.7, .56, 1.7] })); }
  // colunas, paredes e portas com luz por dentro
  for (let i = 0; i < 8; i++) { const x = -7 + i * 2; g.push(peca(cil(.21, .23, 3.5, 16), laca, { p: [x, 2.88, -.75] })); g.push(peca(cil(.3, .34, .16, 16), '#cbbfa8', { p: [x, 1.2, -.75] })); g.push(peca(cil(.245, .245, .12, 16), OURO, { p: [x, 1.36, -.75] })); g.push(peca(cil(.225, .225, .1, 16), OURO, { p: [x, 4.3, -.75] })); for (const [dy, w] of [[0, .74], [.2, 1.02]]) g.push(peca(caixa(w, .16, .5, .03), '#2f5a4a', { p: [x, 4.7 + dy, -.62] })); g.push(peca(caixa(.2, .2, 1.1, .03), OURO, { p: [x, 4.95, -.3] })); }
  g.push(peca(caixa(15.2, .3, .3, .03), tom('#2f6a56', '#1d4236', 4.3, 4.7), { p: [0, 4.52, -.75] })); for (let i = 0; i < 28; i++) g.push(peca(caixa(.2, .13, .05, .01), i % 2 ? OURO : '#d6472c', { p: [-7.2 + i * .533, 4.52, -.58] }));
  g.push(peca(caixa(15, 3.6, .2, .02), '#e9dcc0', { p: [0, 2.9, -2.3] }));
  for (let i = 0; i < 7; i++) { const x = -6 + i * 2, porta = i === 3; luz.push(peca(caixa(porta ? 1.66 : 1.4, porta ? 3 : 1.7, .06, .01), (a, y) => t.set('#ffb347').lerp(m2, suave(porta ? 4.4 : 3.9, 1.4, y)), { p: [x, porta ? 2.7 : 3.02, -2.17] })); const L = porta ? 1.72 : 1.46, A = porta ? 3.06 : 1.76, cy = porta ? 2.7 : 3.02; for (let k = 0; k <= 4; k++) g.push(peca(caixa(k % 4 ? .045 : .11, A, .08, .01), '#6b2a18', { p: [x - L / 2 + k * L / 4, cy, -2.1] })); for (let k = 0; k <= (porta ? 7 : 4); k++) g.push(peca(caixa(L, k % (porta ? 7 : 4) ? .04 : .11, .08, .01), '#6b2a18', { p: [x, cy - A / 2 + k * A / (porta ? 7 : 4), -2.1] })); if (!porta) g.push(peca(caixa(1.66, .7, .12, .02), laca, { p: [x, 1.62, -2.14] })); }
  // dois telhados
  let q = telhado({ l: 19.4, f: 8.6, alto: 2.0, crista: .62, sobe: .95, y: 5.05, z: -3.1, grosso: .2 }); telhas.push(q.telha); enfeites.push(q.enfeite);
  g.push(peca(caixa(9.6, 1.9, 3.4, .04), '#e2d3b4', { p: [0, 7.3, -3.2] })); for (let i = 0; i < 6; i++) { const x = -4.5 + i * 1.8; g.push(peca(cil(.14, .14, 1.7, 12), laca, { p: [x, 7.4, -1.4] })); if (i < 5) { luz.push(peca(caixa(1.16, .84, .05, .01), '#ffc266', { p: [x + .9, 7.42, -1.47] })); for (let k = 0; k <= 4; k++) g.push(peca(caixa(.045, .9, .07, .01), '#6b2a18', { p: [x + .33 + k * .285, 7.42, -1.42] })); } } g.push(peca(caixa(10, .2, .3, .02), '#2f5a4a', { p: [0, 8.3, -1.45] }));
  q = telhado({ l: 13.4, f: 6.6, alto: 1.9, crista: .55, sobe: .85, y: 8.4, z: -3.1, grosso: .19 }); telhas.push(q.telha); enfeites.push(q.enfeite);
  g.push(peca(caixa(1.7, .95, .12, .03), '#231a1c', { p: [0, 5.35, .78], r: [.12, 0, 0] })); g.push(peca(caixa(1.46, .72, .1, .02), OURO, { p: [0, 5.35, .83], r: [.12, 0, 0] }));
  return { fosco: junta([...g, ...enfeites]), luz: junta(luz), telhas };
}
/** muro branco com telhas */
export function muro(L) {
  const g = [peca(caixa(L, .5, .5, .03), '#9b9284', { p: [0, .25, 0] }), peca(caixa(L, 1.5, .34, .02), tom('#f4ead3', '#c9b792', .4, 2), { p: [0, 1.2, 0] }), peca(caixa(L, .14, .4, .02), '#7a2e1d', { p: [0, 1.98, 0] })];
  for (let i = 0; i < L / 2.4; i++) g.push(peca(caixa(.2, 1.5, .4, .02), '#7a2e1d', { p: [-L / 2 + .1 + i * 2.4, 1.2, 0] })); const q = telhado({ l: L + .5, f: 1.2, alto: .36, crista: .97, sobe: .05, y: 2.05, grosso: .07 }); return { fosco: junta([...g, q.enfeite]), telha: q.telha };
}
/** braseiro de ferro: { ferro, brasa } */
export function braseiro() {
  const g = [], f = tom('#6b5f63', '#2b2529', 0, 1.2); g.push(peca(torno([[.1, .72], [.3, .78], [.43, .94], [.46, 1.06], [.42, 1.06], [.38, .97], [.2, .88], [0, .87]], 20), f)); g.push(peca(new THREE.TorusGeometry(.45, .035, 8, 26).rotateX(Math.PI / 2), OURO, { p: [0, 1.06, 0] })); g.push(peca(cil(.07, .1, .7, 10), f, { p: [0, .42, 0] })); for (let i = 0; i < 3; i++) { const a = TAU * i / 3; g.push(peca(cil(.03, .045, .95, 7), f, { p: [Math.cos(a) * .27, .42, Math.sin(a) * .27], r: [Math.sin(a) * .42, 0, -Math.cos(a) * .42] })); } g.push(peca(caixa(.66, .08, .66, .02), '#8d8375', { p: [0, .03, 0] }));
  const t = new THREE.Color(); return { ferro: junta(g), brasa: junta([peca(new THREE.SphereGeometry(.36, 14, 7, 0, TAU, 0, Math.PI / 2), (x, y, z) => t.set('#ff5a14').lerp(m2, .5 + .5 * Math.sin(x * 31) * Math.sin(z * 27)), { p: [0, .93, 0], e: [1, .36, 1] })]) };
}
/** vasos que quebram: três pinturas de cerâmica. Devolve [{g, m, cores}] */
export function vasos() {
  const forma = [[.001, 0], [.13, 0], [.165, .022], [.215, .09], [.262, .18], [.295, .28], [.298, .37], [.268, .465], [.205, .535], [.158, .575], [.15, .605], [.178, .64], [.2, .655], [.186, .668], [.13, .64], [.12, .56], [.001, .54]], curva = new THREE.CatmullRomCurve3(forma.map(([x, y]) => new THREE.Vector3(x, y, 0)), false, 'centripetal'), g = torno(curva.getSpacedPoints(58).map(p => [Math.max(.0005, p.x), p.y]), 40);
  const P = g.attributes.position, U = g.attributes.uv; for (let i = 0; i < P.count; i++) U.setY(i, U.getY(i) > .8 ? .985 : P.getY(i) / .668);
  return [['#1f7f78', '#f2ecd2', '#0f4a48'], ['#b23a26', '#f7e3b8', '#6d1c14'], ['#2f5fae', '#f1f5fb', '#18346a']].map(([a, b, f]) => ({ g, cores: [a, b, f], m: new THREE.MeshStandardMaterial({ roughness: .24, envMapIntensity: 1.25, map: pintura(1024, 512, (c, w, h) => {
    const Y = v => h * (1 - v), faixa = (v0, v1, k) => { c.fillStyle = k; c.fillRect(0, Y(v1), w, Y(v0) - Y(v1)); }, d = c.createLinearGradient(0, h, 0, 0); d.addColorStop(0, f); d.addColorStop(.3, a); d.addColorStop(.75, mistura(a, '#ffffff', .16)); d.addColorStop(1, a); c.fillStyle = d; c.fillRect(0, 0, w, h);
    faixa(.3, .66, b); c.save(); c.beginPath(); c.rect(0, Y(.655), w, Y(.305) - Y(.655)); c.clip(); const n = 16, r = w / n / 2; for (let l = 5; l >= -1; l--) for (let i = -1; i <= n; i++) { const x = (i + (l % 2 ? .5 : 0)) * r * 2, y = Y(.29) - l * r * .92; for (const [k, q] of [[1, a], [.8, b], [.6, a], [.4, b], [.2, a]]) { c.fillStyle = q; c.beginPath(); c.arc(x, y, r * k, 0, TAU); c.fill(); } } c.restore();
    for (const x of [w * .25, w * .75]) { c.fillStyle = b; c.beginPath(); c.arc(x, Y(.48), 82, 0, TAU); c.fill(); c.strokeStyle = '#d9a032'; c.lineWidth = 9; c.beginPath(); c.arc(x, Y(.48), 78, 0, TAU); c.stroke(); emblema(c, x, Y(.48), 56, a, b); }
    for (const v of [.3, .66]) { faixa(v - .014, v + .014, '#d9a032'); faixa(v - .02, v - .014, f); faixa(v + .014, v + .02, f); } faixa(.93, .975, '#d9a032'); faixa(.975, 1, '#1c1512');
  }) }) }));
}
/** cerca baixa de bambu */
export function cerca(L) {
  const g = [], b = tom('#c9c86a', '#6d7d34', 0, .9); for (let i = 0; i <= L / .85; i++) g.push(peca(cil(.045, .05, 1, 8), b, { p: [i * .85, .48, 0], r: [(sorte(i) - .5) * .06, 0, (sorte(i * 3) - .5) * .06] })); for (const y of [.36, .74]) g.push(peca(cil(.032, .032, L, 7), b, { p: [L / 2, y, .05], r: [0, 0, Math.PI / 2] })); for (let i = 0; i <= L / .85; i++) for (const y of [.36, .74]) g.push(peca(caixa(.13, .08, .15, .01), '#5d3a22', { p: [i * .85, y, .02], r: [0, 0, .5] })); return junta(g);
}

/** estátua da serpente: duas voltas no chão, pescoço em S e cabeça virada para a trilha */
export function serpenteDePedra() {
  const t = new THREE.Color(), a = cor('#676c68'), b = cor('#a9aca0'), m = cor('#7d9c42'), g = [], pele = (x, y, z, nx, ny, nz) => t.copy(a).lerp(b, limite(.45 + .5 * ny + .2 * nz)).lerp(m, suave(.45, .95, ny + .35 * Math.sin(x * 9 + z * 7)) * .55), pt = u => {
    const k = limite(u / .62), v = limite((u - .62) / .38), an = -1.1 + k * 3.35 * Math.PI, R = mix(.86, .5, k), c = [Math.cos(an) * R, .2 + .52 * k, Math.sin(an) * R * .82];
    if (!v) return new THREE.Vector3(...c); const e = v * v * (3 - 2 * v); return new THREE.Vector3(mix(c[0], .02, e) + .3 * Math.sin(v * Math.PI * 1.15) * (1 - .3 * v), c[1] + 1.34 * v ** .8, mix(c[2], .16, e) - .26 * Math.sin(v * Math.PI));
  }, N = 120, curva = new THREE.CatmullRomCurve3(Array.from({ length: 41 }, (_, i) => pt(i / 40))), raio = u => .235 * Math.min(1, .16 + u * 5) * (1 - .36 * suave(.55, 1, u)) , q = new THREE.TubeGeometry(curva, N, 1, 14), P = q.attributes.position, U = q.attributes.uv, c = new THREE.Vector3(), w = new THREE.Vector3();
  for (let i = 0; i < P.count; i++) { const u = U.getX(i), v = U.getY(i); curva.getPointAt(limite(u), c); w.fromBufferAttribute(P, i).sub(c).multiplyScalar(raio(u) * (1 + .035 * Math.sin(u * 420) * Math.sin(v * TAU * 5))); P.setXYZ(i, c.x + w.x, c.y + w.y, c.z + w.z); } q.computeVertexNormals(); g.push(peca(q, pele));
  const h = curva.getPointAt(1), cab = new THREE.SphereGeometry(1, 26, 18), C = cab.attributes.position; for (let i = 0; i < C.count; i++) { let x = C.getX(i), y = C.getY(i), z = C.getZ(i); const fr = Math.max(0, z); x *= .27 * (1 - .42 * fr ** 1.3) * (1 + .22 * Math.max(0, -z)); y = y * .165 * (1 - .22 * fr) - .07 * fr * fr + (y > 0 ? .035 * (1 - fr) : 0); z = z * (z > 0 ? .5 : .26); C.setXYZ(i, x, y, z); } cab.computeVertexNormals(); g.push(peca(cab, pele, { p: [h.x, h.y + .02, h.z + .1], r: [.5, 0, 0] }));
  // capelo aberto atrás da cabeça
  const cap = new THREE.SphereGeometry(1, 26, 18), K = cap.attributes.position; for (let i = 0; i < K.count; i++) { const x = K.getX(i), y = K.getY(i), z = K.getZ(i), l = .5 * Math.sqrt(Math.max(0, 1 - y * y)) ** .75 * (1 - .32 * y); K.setXYZ(i, Math.sign(x) * Math.abs(x / Math.max(.001, Math.hypot(x, z))) * l, y * .56, z * .085 + .13 * (x * x) * 1.2); } cap.computeVertexNormals(); g.push(peca(cap, (x, y, z, nx, ny, nz) => { const q = pele(x, y, z, nx, ny, nz); const f = Math.abs(((y * 9.5 + Math.abs(x) * 2.4) % 1 + 1) % 1 - .5); return nz > .3 ? q.multiplyScalar(f < .12 ? .62 : 1.04) : q; }, { p: [h.x, h.y - .4, h.z - .1], r: [-.08, 0, 0] }));
  for (const s of [-1, 1]) { g.push(peca(new THREE.SphereGeometry(.05, 12, 10), '#ffc52e', { p: [h.x + s * .165, h.y + .045, h.z + .31] })); g.push(peca(new THREE.SphereGeometry(.024, 8, 8), '#241a10', { p: [h.x + s * .178, h.y + .04, h.z + .347], e: [.5, 1.3, .6] })); g.push(peca(new THREE.SphereGeometry(.085, 12, 8), pele, { p: [h.x + s * .16, h.y + .11, h.z + .28], e: [1.05, .42, 1.25], r: [.62, 0, -s * .5] })); g.push(peca(new THREE.ConeGeometry(.024, .13, 7), '#efe9d6', { p: [h.x + s * .085, h.y - .2, h.z + .46], r: [Math.PI, 0, 0] })); g.push(peca(new THREE.SphereGeometry(.014, 6, 6), '#33352f', { p: [h.x + s * .045, h.y - .12, h.z + .565] })); }
  // pedestal, pano vermelho e oferendas
  g.push(peca(caixa(2.5, .3, 2.1, .05), tom('#a8a99c', '#5f645c', -.1, .3), { p: [0, -.02, 0] })); g.push(peca(caixa(2.8, .16, 2.4, .05), tom('#8d9085', '#545a52', -.2, .1), { p: [0, -.12, 0] }));
  const n = curva.getPointAt(.8), pano = new THREE.CylinderGeometry(.21, .36, .36, 18, 1, true); g.push(peca(pano, tom('#e2402c', '#9c1f1a', 0, 2), { p: [n.x, n.y - .08, n.z + .03], r: [.16, 0, 0] })); g.push(peca(new THREE.TorusGeometry(.215, .04, 8, 18).rotateX(Math.PI / 2), '#f3dc9a', { p: [n.x, n.y + .09, n.z + .005], r: [.16, 0, 0] }));
  for (const [x, k] of [[-.8, 1], [.82, 1]]) { g.push(peca(torno([[0, 0], [.1, 0], [.13, .05], [.12, .16], [.09, .17], [.09, .12], [0, .12]], 12), '#e9e2cc', { p: [x, .13, .82] })); g.push(peca(cil(.035, .035, .16, 8), '#fff6dc', { p: [x, .3, .82] })); }
  const luz = [-.8, .82].map(x => peca(torno([[0, 0], [.03, .03], [.026, .07], [0, .15]], 8), '#ffd35a', { p: [x, .38, .82] })); return { pedra: junta(g), luz: junta(luz) };
}
/** espeto de treino e placa de madeira */
export function placa(texto = null) { return junta([peca(cil(.05, .06, 1.25, 8), tom('#a9713f', '#6b4224', 0, 1.2), { p: [0, .6, 0] }), peca(caixa(1.1, .46, .07, .02), tom('#c98f55', '#8a5a30', .8, 1.3), { p: [.12, 1.05, .06], r: [0, 0, .03] })]); }
