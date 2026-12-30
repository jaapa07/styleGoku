// O corpo vivo. Emenda um movimento no outro levando o embalo, e soma por cima da gravação o que muda a cada instante:
// peso ao arrancar e frear, cabeça que segue o rival, respiração, pancada que balança, pés que ficam no chão e cabelo solto.
import * as THREE from 'three';
import { limite, giro, TAU } from './util.js';
import { combinado } from './acaso.js';

/* ---------- contas com giros guardados em vetores (x, y, z, w) ---------- */
const mul = (o, k, a, i, b, j) => { const ax = a[i], ay = a[i + 1], az = a[i + 2], aw = a[i + 3], bx = b[j], by = b[j + 1], bz = b[j + 2], bw = b[j + 3]; o[k] = aw * bx + ax * bw + ay * bz - az * by; o[k + 1] = aw * by - ax * bz + ay * bw + az * bx; o[k + 2] = aw * bz + ax * by - ay * bx + az * bw; o[k + 3] = aw * bw - ax * bx - ay * by - az * bz; };
/** a · b⁻¹ */
const mulInv = (o, k, a, i, b, j) => { const ax = a[i], ay = a[i + 1], az = a[i + 2], aw = a[i + 3], bx = -b[j], by = -b[j + 1], bz = -b[j + 2], bw = b[j + 3]; o[k] = aw * bx + ax * bw + ay * bz - az * by; o[k + 1] = aw * by - ax * bz + ay * bw + az * bx; o[k + 2] = aw * bz + ax * by - ay * bx + az * bw; o[k + 3] = aw * bw - ax * bx - ay * by - az * bz; };
/** a⁻¹ · b */
const invMul = (o, k, a, i, b, j) => { const ax = -a[i], ay = -a[i + 1], az = -a[i + 2], aw = a[i + 3], bx = b[j], by = b[j + 1], bz = b[j + 2], bw = b[j + 3]; o[k] = aw * bx + ax * bw + ay * bz - az * by; o[k + 1] = aw * by - ax * bz + ay * bw + az * bx; o[k + 2] = aw * bz + ax * by - ay * bx + az * bw; o[k + 3] = aw * bw - ax * bx - ay * by - az * bz; };
const roda = (o, k, q, i, x, y, z) => { const qx = q[i], qy = q[i + 1], qz = q[i + 2], qw = q[i + 3], tx = 2 * (qy * z - qz * y), ty = 2 * (qz * x - qx * z), tz = 2 * (qx * y - qy * x); o[k] = x + qw * tx + qy * tz - qz * ty; o[k + 1] = y + qw * ty + qz * tx - qx * tz; o[k + 2] = z + qw * tz + qx * ty - qy * tx; };
/** giro -> eixo vezes ângulo, pelo caminho mais curto */
const log = (o, k, q, i) => { const s = q[i + 3] < 0 ? -1 : 1, x = q[i] * s, y = q[i + 1] * s, z = q[i + 2] * s, m = Math.hypot(x, y, z), f = m < 1e-7 ? 2 : 2 * Math.atan2(m, q[i + 3] * s) / m; o[k] = x * f; o[k + 1] = y * f; o[k + 2] = z * f; };
const exp = (o, k, x, y, z) => { const a = Math.hypot(x, y, z), f = a < 1e-7 ? .5 : Math.sin(a / 2) / a; o[k] = x * f; o[k + 1] = y * f; o[k + 2] = z * f; o[k + 3] = Math.cos(a / 2); };
/** menor giro que leva a direção a até b */
const arco = (o, k, ax, ay, az, bx, by, bz) => { const la = Math.hypot(ax, ay, az) || 1, lb = Math.hypot(bx, by, bz) || 1, d = (ax * bx + ay * by + az * bz) / (la * lb); let x = (ay * bz - az * by) / (la * lb), y = (az * bx - ax * bz) / (la * lb), z = (ax * by - ay * bx) / (la * lb), w = 1 + d; const l = Math.hypot(x, y, z, w) || 1; o[k] = x / l; o[k + 1] = y / l; o[k + 2] = z / l; o[k + 3] = w / l; };
const norma = (q, i) => { const l = 1 / (Math.hypot(q[i], q[i + 1], q[i + 2], q[i + 3]) || 1); q[i] *= l; q[i + 1] *= l; q[i + 2] *= l; q[i + 3] *= l; };

/** mola: x volta a zero (ou ao alvo) balançando. f = balanços por segundo, z = o quanto amortece */
class Mola {
  constructor(f, z, n = 3) { this.w = TAU * f; this.z = z; this.x = new Float32Array(n); this.v = new Float32Array(n); this.a = new Float32Array(n); }
  passo(dt) { for (let s = Math.max(1, Math.ceil(dt * 150)), h = dt / s; s--;) for (let i = 0; i < this.x.length; i++) { this.v[i] += (this.w * this.w * (this.a[i] - this.x[i]) - 2 * this.z * this.w * this.v[i]) * h; this.x[i] += this.v[i] * h; } }
  zera() { this.x.fill(0); this.v.fill(0); this.a.fill(0); }
}
/** sorteio só do corpo: não mexe no sorteio das regras do jogo */
let semente = 7; export const ale = () => (semente = semente * 16807 % 2147483647) / 2147483647, entre = a => (ale() * 2 - 1) * a;
/** ruído macio, de -1 a 1 */
const onda = (t, s) => Math.sin(t * 1.0 + s) * .5 + Math.sin(t * 1.73 + s * 2.3) * .3 + Math.sin(t * 2.91 + s * 4.1) * .2;

/** quanto de cada coisa cada movimento aceita: i = inclinar, o = olhar, r = respirar, p = segurar os pés */
const PESO = { golpe: [.45, .6, .25, 1], ar: [.5, .5, .2, 0], gira: [0, 0, 0, 0], solto: [1, .9, 1, 1], preso: [.35, .35, .6, 1] };
const JEITO = {}; for (const [k, l] of Object.entries({ golpe: 'attack jab direto cruzado gancho ganchao frontal circular lateral medio joelhada baixo martelo martelao estocada faca umdois', ar: 'pulo salto voadora', gira: 'rola mortal estrela borboleta giratorio cai_costas cai_torce cai_frente escorrega levanta_costas levanta_bruco fall rise dash gorila', preso: 'power win stun hit hit2 tropeco vence cura tonto' })) for (const m of l.split(' ')) JEITO[m] = k;
/** partes que chegam antes e partes que chegam depois: é isso que tira o jeito de robô das emendas */
const ATRASO = n => /^pelvis|^thigh|^calf/.test(n) ? .8 : /^foot|^ball/.test(n) ? .7 : /^neck/.test(n) ? 1.25 : /^head/i.test(n) ? 1.5 : /^hand/.test(n) ? 1.45 : /^lowerarm/.test(n) ? 1.2 : /^(hair|cape|flap|coat|tasset|earring)/i.test(n) ? 1.9 : 1;
const SOLTO = [[/^hair_(front|bang)/i, 'Head', [0, .8, .6], 3.4, .2, .8], [/^hair_top/i, 'Head', [0, 1, -.1], 3, .18, 1], [/^hair_back/i, 'Head', [0, .15, -1], 2.7, .2, 1], [/^earring/i, 'Head', [0, -1, 0], 3.8, .12, 1.6], [/^cape/i, 'spine_03', [0, -1, -.15], 1.9, .26, 1.1], [/^flap/i, 'pelvis', [0, -1, 0], 2.5, .24, .9], [/^coat_(front|side)/i, 'pelvis', [0, -1, 0], 2.4, .24, .9], [/^coat_back/i, 'pelvis', [0, -1, -.12], 2, .22, 1.1], [/^tasset/i, 'pelvis', [0, -1, 0], 3, .35, .4]];

export class Vivo {
  constructor(l) {
    const n = this.n = l.nomes.length, id = new Map(l.nomes.map((x, i) => [x, i])), F = k => new Float32Array(n * k); this.l = l; this.pai = new Int16Array(n); this.mq = F(4); this.mp = F(3); this.lp = F(3); const M = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3(), fundo = [];
    l.lista.forEach((o, i) => { M.identity(); let a = o.parent; while (a && a !== l.corpo && !id.has(a.name)) { a.updateMatrix(); M.premultiply(a.matrix); a = a.parent; } this.pai[i] = a && a !== l.corpo ? id.get(a.name) : -1; M.decompose(p, q, s); q.toArray(this.mq, i * 4); p.toArray(this.mp, i * 3); o.position.toArray(this.lp, i * 3); }); for (let i = 0; i < n; i++) { let k = 0, a = i; while ((a = this.pai[a]) >= 0) k++; fundo.push([k, i]); } this.ordem = fundo.sort((a, b) => a[0] - b[0]).map(x => x[1]);
    const I = x => id.has(x) ? id.get(x) : -1; this.iq = l.nomes.indexOf(l.quadril.name); this.QR = F(4); this.XR = F(3); this.Q = F(4); this.X = F(3); this.pq = new Float32Array(8); l.quadril.position.toArray(this.lp, this.iq * 3); this.fk(l.repouso, this.lp.slice(this.iq * 3, this.iq * 3 + 3), this.QR, this.XR);
    this.esp = l.nomes.map((x, i) => { const y = x.replace(/_l$/, '_#').replace(/_r$/, '_l').replace('_#', '_r'); return id.has(y) ? id.get(y) : i; }); this.lento = Float32Array.from(l.nomes, ATRASO); this.meias = l.nomes.map((x, i) => x.includes('_half') ? [i, I(x.replace('_half', ''))] : null).filter(x => x && x[1] >= 0);
    this.b = { q: this.iq, c1: I('spine_01'), c2: I('spine_02'), c3: I('spine_03'), pe: I('neck_01'), ca: I('Head') < 0 ? I('head') : I('Head') }; for (const s of ['l', 'r']) for (const [k, x] of [['om', 'clavicle'], ['br', 'upperarm'], ['an', 'lowerarm'], ['ma', 'hand'], ['cx', 'thigh'], ['cn', 'calf'], ['pp', 'foot'], ['dd', 'ball']]) this.b[k + s] = I(`${x}_${s}`);
    // emendas: diferença entre a pose que se via e a do movimento novo, com a velocidade que ela tinha
    this.o = F(3); this.ov = F(3); this.op = new Float32Array(3); this.opv = new Float32Array(3); this.U = F(4); this.up = new Float32Array(3); this.uv = F(3); this.upv = new Float32Array(3); this.S0 = F(4); this.S1 = F(4); this.p0 = new Float32Array(3); this.p1 = new Float32Array(3); this.meia = .04; this.novo = true; this.D = F(4); this.tem = new Uint8Array(n); this.t4 = new Float32Array(16); this.t3 = new Float32Array(24); this.Q2 = F(4); this.X2 = F(3);
    this.inclina = new Mola(2.6, .75); this.olha = new Mola(1.9, .95, 2); this.tronco = new Mola(3.9, .3); this.nuca = new Mola(5.2, .28); this.recua = new Mola(3.2, .5); this.peso = { i: 0, o: 0, r: 0, p: 0 }; this.jeito = new Mola(2.4, 1, 6); this.w0 = ale() * 40; this.fase = ale() * 9; this.tr = ale() * 50; this.v = [0, 0, 0]; this.vl = [0, 0]; this.antes = null; this.olho = { t: 0, y: 0, p: 0 }; this.folego = 0;
    this.soltos = l.nomes.map((x, i) => { const r = SOLTO.find(q => q[0].test(x)); if (!r) return null; const nv = Math.max(0, +(x.match(/_0(\d)$/)?.[1] || 1) - 1), lateral = /_l$|_l_0/.test(x) ? .3 : /_r$|_r_0/.test(x) ? -.3 : 0, d = [r[2][0] + (/^hair_back/i.test(x) ? lateral : 0), r[2][1], r[2][2]], m = Math.hypot(...d), w = TAU * r[3] * (1 - .12 * nv) * (1 + entre(.12)); return { i, a: I(r[1]), d: d.map(c => c / m), w, z: r[4], g: r[5] * (nv ? .7 : 1), r: [0, 0, 0], v: [0, 0, 0] }; }).filter(Boolean); this.ancora = {};
  }
  /** posição e giro de cada osso no corpo inteiro */
  fk(P, pos, Q, X) {
    const { pai, mq, mp, lp, iq, pq } = this; for (const i of this.ordem) { const a = pai[i], i4 = i * 4, i3 = i * 3; let x = mp[i3], y = mp[i3 + 1], z = mp[i3 + 2]; if (a < 0) { pq[0] = mq[i4]; pq[1] = mq[i4 + 1]; pq[2] = mq[i4 + 2]; pq[3] = mq[i4 + 3]; } else { mul(pq, 0, Q, a * 4, mq, i4); roda(pq, 4, Q, a * 4, x, y, z); x = pq[4] + X[a * 3]; y = pq[5] + X[a * 3 + 1]; z = pq[6] + X[a * 3 + 2]; } i === iq ? roda(pq, 4, pq, 0, pos[0], pos[1], pos[2]) : roda(pq, 4, pq, 0, lp[i3], lp[i3 + 1], lp[i3 + 2]); X[i3] = x + pq[4]; X[i3 + 1] = y + pq[5]; X[i3 + 2] = z + pq[6]; mul(Q, i4, pq, 0, P, i4); }
  }
  /** a mesma pose vista no espelho: esquerda vira direita. O corpo troca de lado sem dar um salto */
  espelha(P, pos) {
    const { Q, X, Q2, QR, esp, n, pai, mq, mp, iq, pq, t4 } = this; this.fk(P, pos, Q, X); for (let i = 0; i < n; i++) { mulInv(t4, 0, Q, i * 4, QR, i * 4); t4[1] = -t4[1]; t4[2] = -t4[2]; mul(Q2, esp[i] * 4, t4, 0, QR, esp[i] * 4); }
    for (let i = 0; i < n; i++) { const a = pai[i]; if (a < 0) for (let j = 0; j < 4; j++) pq[j] = mq[i * 4 + j]; else mul(pq, 0, Q2, a * 4, mq, i * 4); invMul(P, i * 4, pq, 0, Q2, i * 4); }
    const i3 = iq * 3; for (let j = 0; j < 4; j++) pq[j] = mq[iq * 4 + j]; pq[0] = -pq[0]; pq[1] = -pq[1]; pq[2] = -pq[2]; roda(pq, 4, pq, 0, -X[i3] - mp[i3], X[i3 + 1] - mp[i3 + 1], X[i3 + 2] - mp[i3 + 2]); pos[0] = pq[4]; pos[1] = pq[5]; pos[2] = pq[6];
  }
  /** guarda a distância entre o que se via e o movimento que começa agora; ela some aos poucos, com o embalo que o corpo já tinha */
  emenda(mescla, m, t, ritmo) {
    const { n, U, S0, S1, o, ov, uv, t4, t3 } = this, e = .012; if (mescla <= 0) { o.fill(0); ov.fill(0); this.op.fill(0); this.opv.fill(0); this.novo = true; return; } this.meia = mescla * .42; this.l.le(m, t, S0, this.p0); this.l.le(m, t + e * (ritmo || 1), S1, this.p1);
    for (let i = 0; i < n; i++) { const a = i * 4, b = i * 3; norma(S0, a); norma(S1, a); mulInv(t4, 0, U, a, S0, a); log(o, b, t4, 0); mulInv(t4, 0, S1, a, S0, a); log(t3, 0, t4, 0); for (let j = 0; j < 3; j++) ov[b + j] = limite(uv[b + j] - t3[j] / e, -16, 16); }
    for (let j = 0; j < 3; j++) { this.op[j] = this.up[j] - this.p0[j]; this.opv[j] = limite(this.upv[j] - (this.p1[j] - this.p0[j]) / e, -3, 3); }
  }
  /** aplica a emenda em P e lembra a pose e a velocidade para a próxima */
  suaviza(P, pos, dt) {
    const { n, o, ov, U, uv, t4, t3, lento } = this, passa = (x, v, i, h) => { const y = 1.3863 / h, j = v[i] + x[i] * y, e = Math.exp(-y * dt); x[i] = e * (x[i] + j * dt); v[i] = e * (v[i] - j * y * dt); };
    for (let i = 0; i < n; i++) { const a = i * 4, b = i * 3; if (Math.abs(o[b]) + Math.abs(o[b + 1]) + Math.abs(o[b + 2]) + Math.abs(ov[b]) + Math.abs(ov[b + 1]) + Math.abs(ov[b + 2]) > 1e-5) { if (dt > 0) { const h = this.meia * lento[i]; passa(o, ov, b, h); passa(o, ov, b + 1, h); passa(o, ov, b + 2, h); } exp(t4, 0, o[b], o[b + 1], o[b + 2]); mul(P, a, t4, 0, P, a); } norma(P, a); }
    for (let j = 0; j < 3; j++) { if (dt > 0) passa(this.op, this.opv, j, this.meia * .8); pos[j] += this.op[j]; }
    if (dt > 0) { for (let i = 0; i < n; i++) { mulInv(t4, 0, P, i * 4, U, i * 4); log(t3, 0, t4, 0); for (let j = 0; j < 3; j++) uv[i * 3 + j] = this.novo ? 0 : limite(t3[j] / dt, -22, 22); } for (let j = 0; j < 3; j++) this.upv[j] = this.novo ? 0 : limite((pos[j] - this.up[j]) / dt, -5, 5); this.novo = false; } U.set(P); this.up.set(pos);
  }

  /** pancada: dx, dz = para onde o corpo é jogado (no mundo), forca de 0 a 1, alto = 1 na cabeça, 0 no meio, -1 nas pernas */
  bate(dx, dz, forca, alto = .6) { const a = this.antes?.ang ?? 0, l = this.l.lado, f = dx * Math.sin(a) + dz * Math.cos(a), s = l * (dx * Math.cos(a) - dz * Math.sin(a)), g = Math.min(1.4, forca) * 13; const T = this.tronco.v, N = this.nuca.v; T[0] += f * g * (alto >= 0 ? 1 : -.8); T[2] -= s * g; T[1] += entre(.5) * g + s * g * .3; N[0] += f * g * (alto > .3 ? .9 : -.8); N[2] += s * g * .9; N[1] += entre(.7) * g; const R = this.recua.v; R[0] += s * forca * 1.3; R[2] += f * forca * 1.5; R[1] -= forca * .7; }
  /** pernas que absorvem: queda, pisão, arranque */
  pousa(q) { this.recua.v[1] -= q; this.tronco.v[0] += q * 1.6; }
  /** cada golpe sai um pouco diferente do anterior */
  varia(q = 1) { for (let i = 0; i < 6; i++) this.jeito.a[i] = entre([.05, .085, .05, .09, .09, .06][i]) * q; }
  /** o corpo trocou de lado: o que era esquerda agora é direita */
  vira(m, t, ritmo) { if (this.novo) return; this.espelha(this.U, this.up); this.uv.fill(0); this.upv.fill(0); this.emenda(.15, m, t, ritmo); this.ov.fill(0); this.opv.fill(0); for (const [q, l] of [[this.inclina, [1, 2]], [this.olha, [0]], [this.tronco, [1, 2]], [this.nuca, [1, 2]], [this.recua, [0]], [this.jeito, [1, 2]]]) for (const i of l) { q.x[i] = -q.x[i]; q.v[i] = -q.v[i]; } }
  /** em que ponto de um movimento em ciclo o corpo já está mais perto da pose de agora: é por ali que se entra nele */
  parecida(m) {
    // com um amigo na partida, compara com o movimento que está tocando, e não com o corpo desenhado: cada aparelho desenha num ritmo
    const c = this.l.clipes[m], n = this.n, e = combinado() && this.l.clipes[this.l.mov], o = e ? limite(Math.round(this.l.t * 60), 0, e.T - 1) * n * 4 : 0, U = e ? e.r.subarray(o, o + n * 4) : this.U, r = c.r; if (e ? this.l.mov === m : this.novo || combinado()) return e ? this.l.t : 0; let q = 0, melhor = 1e9; this.pesos ??= this.l.nomes.map(x => /^(thigh|calf)/.test(x) ? 3 : /^(pelvis|spine|upperarm|foot)/.test(x) ? 1.5 : /^lowerarm/.test(x) ? 1 : 0);
    for (let f = 0; f < c.T - 1; f += 2) { let s = 0; for (let i = 0; i < n; i++) { const p = this.pesos[i]; if (!p) continue; const a = i * 4, b = (f * n + i) * 4; s += p * (1 - Math.abs(U[a] * r[b] + U[a + 1] * r[b + 1] + U[a + 2] * r[b + 2] + U[a + 3] * r[b + 3])); } if (s < melhor) { melhor = s; q = f; } } return q / 60;
  }
  quieto() { for (const m of [this.inclina, this.olha, this.tronco, this.nuca, this.recua, this.jeito]) m.zera(); this.antes = null; for (const s of this.soltos) { s.r.fill(0); s.v.fill(0); } }

  /** m = { x, y, z, ang, alvo: {x, y, z} ou null, cansa: 0 a 1, chao: true } */
  soma(P, pos, dt, m) {
    const { l, b, Q, X, D, tem, t4, t3, QR } = this, k = l.k, lado = l.lado, S = Math.sin(m.ang), C = Math.cos(m.ang), A = this.antes, J = PESO[JEITO[l.mov] || 'solto'], w = this.peso, cola = 1 - Math.pow(.5, dt / .06); w.i += (J[0] - w.i) * cola; w.o += (J[1] - w.o) * cola; w.r += (J[2] - w.r) * cola; w.p += ((m.y > .02 ? 0 : J[3]) - w.p) * (J[3] ? cola : 1);
    let vx = 0, vz = 0, vy = 0, gy = 0; if (A && dt > 0) { vx = (m.x - A.x) / dt; vz = (m.z - A.z) / dt; vy = (m.y - A.y) / dt; gy = giro(m.ang - A.ang) / dt; const v = Math.hypot(vx, vz); if (v > 16) vx = vz = 0; } else if (A) { vx = this.v[0]; vz = this.v[2]; } if (dt > 0) { this.v[0] = vx; this.v[2] = vz; }
    // peso: o tronco fica para trás do que o corpo acabou de decidir
    const q = 1 - Math.pow(.5, dt / .1); this.vl[0] += (vx - this.vl[0]) * q; this.vl[1] += (vz - this.vl[1]) * q; const ax = vx - this.vl[0], az = vz - this.vl[1], f = ax * S + az * C, s = lado * (ax * C - az * S), I = this.inclina; I.a[0] = limite(f * .06, -.24, .26) * w.i; I.a[2] = limite(-s * .055, -.24, .24) * w.i; I.a[1] = limite(lado * gy * .012, -.12, .12) * w.i;
    for (const o of [I, this.tronco, this.nuca, this.recua, this.jeito]) o.passo(dt); if (JEITO[l.mov] !== 'golpe' && JEITO[l.mov] !== 'preso') this.jeito.a.fill(0);
    // respiração e balanço de quem está vivo: mais fundo e mais rápido para quem está cansado
    const cansa = this.folego += ((m.cansa || 0) - this.folego) * (1 - Math.pow(.5, dt / .5)); this.fase += dt * TAU * (.27 + .5 * cansa); this.tr += dt; const R = Math.sin(this.fase) * (.014 + .03 * cansa) * w.r, tr = this.tr, ru = i => onda(tr * .9, i * 7.3 + this.w0) * .022 * w.r;
    this.fk(P, pos, Q, X); tem.fill(0); D.fill(0); const G = (i, x, y, z) => { if (i < 0) return; exp(t4, 8, x, y, z); if (tem[i]) mul(D, i * 4, t4, 8, D, i * 4); else { for (let j = 0; j < 4; j++) D[i * 4 + j] = t4[8 + j]; tem[i] = 1; } };
    const T = this.tronco.x, N = this.nuca.x, V = this.jeito.x, Rx = I.x[0] + T[0], Ry = I.x[1] + T[1], Rz = I.x[2] + T[2]; G(b.q, Rx * .22, Ry * .15, Rz * .22 + ru(1) * .4); G(b.c1, Rx * .26 + V[0] * .3, Ry * .25 + V[1] * .3, Rz * .26 + V[2] * .4); G(b.c2, Rx * .27 - R * .35 + ru(2) * .5, Ry * .3 + V[1] * .35 + ru(3) * .7, Rz * .27 + ru(4) * .5); G(b.c3, Rx * .25 - R + V[0] * .7, Ry * .3 + V[1] * .35, Rz * .25 + V[2] * .6);
    const z0 = Math.max(0, R) * .9; G(b.oml, 0, 0, z0 + ru(5) * .7); G(b.omr, 0, 0, -z0 + ru(6) * .7); G(b.brl, V[3] * .9 + ru(7) * 1.4, V[5], z0 * .8 + ru(8)); G(b.brr, V[4] * .9 + ru(9) * 1.4, -V[5], -z0 * .8 + ru(10)); G(b.anl, ru(11) * 1.6, 0, 0); G(b.anr, ru(12) * 1.6, 0, 0);
    // olhar: o pescoço divide o giro com a cabeça
    if (b.ca >= 0) {
      const O = this.olha; mulInv(t4, 0, Q, b.ca * 4, QR, b.ca * 4); roda(t3, 0, t4, 0, 0, 0, 1); roda(t3, 3, t4, 0, 1, 0, 0); let ya = 0, pa = 0; if (m.alvo) { const dx = m.alvo.x - m.x, dz = m.alvo.z - m.z, h = m.alvo.y - m.y - X[b.ca * 3 + 1] * k, F = dx * S + dz * C, L = lado * (dx * C - dz * S), y = Math.atan2(L, F), some = limite((2.5 - Math.abs(y)) / .6); ya = limite(giro(y - Math.atan2(t3[0], t3[2])), -.95, .95) * some; pa = limite(-Math.atan2(h, Math.hypot(F, L) + .3) * .7 - Math.asin(limite(-t3[1], -1, 1)), -.45, .35) * some; }
      else { const o = this.olho; o.t -= dt; if (o.t <= 0) { o.t = 1.3 + 2.4 * ale(); o.y = ale() < .35 ? 0 : entre(.55); o.p = entre(.1) - .02; } ya = o.y * w.r; pa = o.p * w.r - Math.asin(limite(-t3[1], -1, 1)) * .35 * w.r; }
      O.a[0] = ya; O.a[1] = pa; O.passo(dt); const y = O.x[0] * w.o + N[1] * .6, p = O.x[1] * w.o + N[0], r = N[2] - Rz * .45; G(b.pe, t3[3] * p * .4 - Rx * .25, y * .4, r * .4); G(b.ca, t3[3] * p * .6 - Rx * .3, y * .6 + t3[4] * p * .6, t3[5] * p * .6 + r * .6);
    }
    // cabelo, capa e saiote: cada ponta tem peso próprio e se atrasa quando o corpo muda de rumo
    if (dt > 0) {
      const cai = Math.max(0, -vy) * .02; for (const a of this.soltos) { const XR = this.XR, i3 = a.i * 3, lx = XR[i3] * lado * k, lz = (XR[i3 + 2] + a.d[2] * .22) * k, qx = m.x + lx * C + lz * S + this.recua.x[2] * S * k + (Rx * S - Rz * lado * C) * (a.a === b.ca ? .5 : .25), qy = m.y + this.recua.x[1] * k, qz = m.z - lx * S + lz * C + this.recua.x[2] * C * k + (Rx * C + Rz * lado * S) * (a.a === b.ca ? .5 : .25), u = a.q; if (!u) { a.q = [qx, qy, qz]; continue; }
        const Vq = t3; Vq[9] = (qx - u[0]) / dt; Vq[10] = (qy - u[1]) / dt; Vq[11] = (qz - u[2]) / dt; u[0] = qx; u[1] = qy; u[2] = qz; if (Math.hypot(Vq[9], Vq[10], Vq[11]) > 18) Vq[9] = Vq[10] = Vq[11] = 0;
        for (let c = Math.max(1, Math.ceil(dt * 130)), h = dt / c; c--;) for (let j = 0; j < 3; j++) { a.v[j] += (-a.w * a.w * a.r[j] - 2 * a.z * a.w * (a.v[j] - Vq[9 + j])) * h; a.r[j] += (a.v[j] - Vq[9 + j]) * h; }
        const g = Math.hypot(...a.r), mg = .3; if (g > mg) for (let j = 0; j < 3; j++) a.r[j] *= mg / g; a.cai = cai; }
    }
    for (const a of this.soltos) { const r = a.r, F = r[0] * S + r[2] * C - (a.cai || 0), L = lado * (r[0] * C - r[2] * S), Y = r[1]; mulInv(t4, 0, Q, a.i * 4, QR, a.i * 4); roda(t3, 0, t4, 0, a.d[0], a.d[1], a.d[2]); let x = (t3[1] * F - t3[2] * Y) * a.g * 3, y = (t3[2] * L - t3[0] * F) * a.g * 3, z = (t3[0] * Y - t3[1] * L) * a.g * 3; const g = Math.hypot(x, y, z), c = g > .01 ? Math.tanh(g / .6) * .6 / g : 1; G(a.i, x * c, y * c, z * c); }
    // onde os pés estavam antes de o corpo se mexer
    const pes = []; if (w.p > .01) for (const s of ['l', 'r']) { const i = b['pp' + s]; if (i >= 0) pes.push([s, X[i * 3], X[i * 3 + 1], X[i * 3 + 2], Q[i * 4], Q[i * 4 + 1], Q[i * 4 + 2], Q[i * 4 + 3]]); }
    const r = this.recua.x, h = this.iq * 3, dx = r[0] * .5, dy = Math.max(-.12, r[1]) * w.p, dz = r[2] * .5 + I.x[0] * -.03; { const i4 = this.iq * 4; for (let j = 0; j < 4; j++) t4[12 + j] = this.mq[i4 + j]; t4[12] = -t4[12]; t4[13] = -t4[13]; t4[14] = -t4[14]; roda(t3, 0, t4, 12, dx, dy, dz); pos[0] += t3[0]; pos[1] += t3[1]; pos[2] += t3[2]; }
    this.refaz(P, pos); for (const p of pes) this.perna(P, p, w.p);
    this.metades(P, 0);
    this.antes = { x: m.x, y: m.y, z: m.z, ang: m.ang };
  }
  /** juntas auxiliares: metade do giro da junta de verdade, para a pele não amassar */
  metades(P, k) { const R = this.l.repouso; for (const [i, a] of this.meias) { const i4 = k + i * 4, a4 = a * 4, p4 = k + a4; let d = 0; for (let j = 0; j < 4; j++) d += R[a4 + j] * P[p4 + j]; const s = d < 0 ? -1 : 1; for (let j = 0; j < 4; j++) P[i4 + j] = R[a4 + j] + s * P[p4 + j]; norma(P, i4); } }
  /** passa os giros extras (no corpo inteiro) para os giros de cada osso */
  refaz(P, pos) {
    const { pai, mq, mp, lp, iq, pq, Q, X, D, tem } = this; for (const i of this.ordem) { const a = pai[i], i4 = i * 4, i3 = i * 3; let x = mp[i3], y = mp[i3 + 1], z = mp[i3 + 2]; if (a < 0) for (let j = 0; j < 4; j++) pq[j] = mq[i4 + j]; else { mul(pq, 0, Q, a * 4, mq, i4); roda(pq, 4, Q, a * 4, x, y, z); x = pq[4] + X[a * 3]; y = pq[5] + X[a * 3 + 1]; z = pq[6] + X[a * 3 + 2]; } i === iq ? roda(pq, 4, pq, 0, pos[0], pos[1], pos[2]) : roda(pq, 4, pq, 0, lp[i3], lp[i3 + 1], lp[i3 + 2]); X[i3] = x + pq[4]; X[i3 + 1] = y + pq[5]; X[i3 + 2] = z + pq[6]; mul(Q, i4, pq, 0, P, i4); if (tem[i]) { mul(Q, i4, D, i4, Q, i4); invMul(P, i4, pq, 0, Q, i4); } }
  }
  /** o quadril se mexeu, o pé não: dobra o joelho para o tornozelo voltar ao lugar */
  perna(P, [s, tx, ty, tz, qx, qy, qz, qw], w) {
    const { b, Q, X, t4, t3, pai, mq, pq } = this, A = b['cx' + s], K = b['cn' + s], F = b['pp' + s], a = A * 3, k = K * 3, f = F * 3; tx = X[f] + (tx - X[f]) * w; ty = X[f + 1] + (ty - X[f + 1]) * w; tz = X[f + 2] + (tz - X[f + 2]) * w; const hx = X[a], hy = X[a + 1], hz = X[a + 2]; let kx = X[k] - hx, ky = X[k + 1] - hy, kz = X[k + 2] - hz; const l1 = Math.hypot(kx, ky, kz), l2 = Math.hypot(X[f] - X[k], X[f + 1] - X[k + 1], X[f + 2] - X[k + 2]); let ux = tx - hx, uy = ty - hy, uz = tz - hz; const d0 = Math.hypot(ux, uy, uz) || 1, d = limite(d0, Math.abs(l1 - l2) + .001, (l1 + l2) * .9985); ux /= d0; uy /= d0; uz /= d0;
    let p = kx * ux + ky * uy + kz * uz, px = kx - ux * p, py = ky - uy * p, pz = kz - uz * p, m = Math.hypot(px, py, pz); if (m < 1e-4) { roda(t3, 6, Q, A * 4, 0, 0, 1); px = 0; py = 0; pz = 1; m = 1; } px /= m; py /= m; pz /= m; const ca = limite((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1), sa = Math.sqrt(1 - ca * ca), nx = (ux * ca + px * sa) * l1, ny = (uy * ca + py * sa) * l1, nz = (uz * ca + pz * sa) * l1;
    const troca = (i, x0, y0, z0, x1, y1, z1) => { arco(t4, 8, x0, y0, z0, x1, y1, z1); mul(Q, i * 4, t4, 8, Q, i * 4); }, local = i => { const a = pai[i]; if (a < 0) for (let j = 0; j < 4; j++) pq[j] = mq[i * 4 + j]; else mul(pq, 0, Q, a * 4, mq, i * 4); invMul(P, i * 4, pq, 0, Q, i * 4); };
    const cx = X[f] - X[k], cy = X[f + 1] - X[k + 1], cz = X[f + 2] - X[k + 2]; arco(t4, 8, kx, ky, kz, nx, ny, nz); roda(t3, 6, t4, 8, cx, cy, cz); mul(Q, A * 4, t4, 8, Q, A * 4); mul(Q, K * 4, t4, 8, Q, K * 4); troca(K, t3[6], t3[7], t3[8], hx + ux * d - hx - nx, hy + uy * d - hy - ny, hz + uz * d - hz - nz);
    const g = w > .5 ? 1 : w * 2; let e = Q[F * 4] * qx + Q[F * 4 + 1] * qy + Q[F * 4 + 2] * qz + Q[F * 4 + 3] * qw; e = e < 0 ? -g : g; const h = 1 - g; Q[F * 4] = Q[F * 4] * h + qx * e; Q[F * 4 + 1] = Q[F * 4 + 1] * h + qy * e; Q[F * 4 + 2] = Q[F * 4 + 2] * h + qz * e; Q[F * 4 + 3] = Q[F * 4 + 3] * h + qw * e; norma(Q, F * 4); local(A); local(K); local(F);
  }
}
