// O castelo das sombras: os inimigos novos, as lâminas do corredor, as lanternas de pedra, os espinhos e o Guerreiro Sombrio.
// Uma regra só para a sombra: o que está dentro dela não apanha; a luz tira de lá e deixa tonto.
import { acaso } from './acaso.js';
import * as THREE from 'three';
import { TAU, limite, suave, mix, giro, segue, sorte, solta, peca, junta, caixa, torno, cor, pintura } from './util.js';
import { v, rgb, HALO, ESTRELA, ANEL, RAIOS } from './efeitos.js';
import { BonecoIA, Ente, OURO, BRANCO, ROXO } from './luta.js';
import { CLASSE, DE_FORA, Temporal, RivalSombra, comum, fazBoneco } from './tempestade.js';
import { lanterna } from './construcoes.js';

const VIOLETA = rgb('#b060ff'), CLARO = rgb('#e8ccff'), LUZ = rgb('#ffd98a'), ac = (a, b) => a + acaso() * (b - a), embaralha = l => { for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(acaso() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };
const podeAtacar = (b, L, H) => L.ativo && b.espera <= 0 && !b.ficha && L.fichas < L.maxFichas && H.vida > 0 && H.estado !== 'caido' && H.estado !== 'poder';
/** fumaça de sombra que sobe do chão */
const fumaca = (L, x, z, k = 1) => { L.fx.nuvem(v(x, .25, z), .7 * k, Math.round(12 * k), 4, .7, 1); L.fx.lascas(v(x, .2, z), .9 * k, Math.round(12 * k), [VIOLETA, ROXO, rgb('#2c0b66')], .7); };

/* ---------- vulto: entra no chão, vem por baixo e salta. Se errar o bote, fica tonto ---------- */
class Vulto extends BonecoIA {
  constructor(...a) { super(...a); this.mx = this.mz = 0; this.funda = 1; }
  desliza_(dt, tx, tz, vel) { const dx = tx - this.x, dz = tz - this.z, l = Math.hypot(dx, dz), q = l > .02 ? vel * Math.min(1, l / .5) / l : 0; this.mx = segue(this.mx, dx * q, .1, dt); this.mz = segue(this.mz, dz * q, .1, dt); this.x += this.mx * dt; this.z += this.mz * dt; this.b.vx += this.mx * dt * 10; this.b.vz += this.mz * dt * 7; return l; }
  cerca(f) { super.cerca(this.estado === 'mira' ? 0 : f); }
  prepara() { const L = this.L, H = L.heroi; this.ficha = true; L.fichas++; this.vai('mira'); L.som.aviso(.8); L.fx.brilho(this.b.olho(), 1.6, .3, this.corAviso, 1, ESTRELA); L.ev('alerta', this); this.aviso = L.avisos.poe({ x: H.x, z: H.z, r: .92, dura: this.j.mira, cor: [.75, .2, 1] }); this.aviso.poe(this.x, this.z); }
  /** a luz arranca o vulto do chão */
  daLuz() { if (this.morto || /espera|surge/.test(this.estado)) return; this.solta(); this.intocavel = false; this.y = Math.max(.1, this.y); this.vai('voa'); this.vy = 4.6; this.longo = 1.9; }
  proprio(dt, H, d, olha) {
    const L = this.L, b = this.b, e = this.estado; if (e !== 'mira') this.funda = segue(this.funda, e === 'surge' ? limite(-this.y / 1.7) : 0, .05, dt);
    if (e === 'surge') { const u = limite(this.te / .7); this.y = -1.75 * (1 - solta(u)); if (Math.floor(this.te * 60) % 6 === 0) L.fx.nuvem(v(this.x, .15, this.z), .5, 4, 4, .6, .9); if (u >= 1 && !this.pousou) { this.pousou = true; this.intocavel = false; b.vE += 5; fumaca(L, this.x, this.z, .7); } if (this.te > .9) this.vai('segue'); return true; }
    if (e === 'segue') {
      if (comum(this, H)) return false; olha(.1); this.espera -= dt; this.lugar += dt * .7; this.y = .07 + .05 * Math.sin(L.t * 3.2 + this.lugar); if (this.manso) return true; const pode = podeAtacar(this, L, H), lado = Math.sign(this.x - H.x) || 1;
      this.desliza_(dt, limite(H.x + lado * (pode ? 2.6 : 3.2) + .5 * Math.sin(this.lugar * 1.7), L.limites[0] + .7, L.limites[1] - .7), limite(H.z + 1.25 * Math.sin(this.lugar), -1.9, 2), this.j.vel); if (pode && d < 5.2) this.prepara(); return true;
    }
    if (e === 'mira') { // afunda, persegue por baixo e para um instante antes do bote
      const T = this.j.mira, t = this.te; if (t < .34) { olha(.06); this.y = -1.8 * Math.pow(t / .34, 2); b.esmaga = .2 * t / .34; this.funda = t / .34; if (t > .16) this.intocavel = true; } else { this.y = -1.8; this.funda = 1; if (!this.foi) { this.foi = true; fumaca(L, this.x, this.z); L.som.mergulho(); } if (t < T - .34) this.desliza_(dt, limite(H.x + H.mx * .12, L.limites[0] + .5, L.limites[1] - .5), H.z, 5.8); else this.mx = this.mz = 0; }
      this.aviso?.poe(this.x, this.z);
      if (t >= T) { this.foi = false; this.vai('ataca'); this.solta(); this.intocavel = false; this.ang = this.rumo(H); fumaca(L, this.x, this.z, 1.3); L.fx.anel(v(this.x, .04, this.z), .4, 3, .32, VIOLETA); L.fx.raios(v(this.x, .6, this.z), 1.7, 20, VIOLETA, .35, .05); L.som.corte(); L.som.vento(.8); L.tremor = Math.max(L.tremor, .12);
        const l = this.dist(H) || 1; if (l < .98 && H.y < 1.05) { const r = H.leva(this.j.dano, { d: { x: (H.x - this.x) / l, z: (H.z - this.z) / l }, forca: 4.4, quem: this, corDoGolpe: VIOLETA }); if (r === 'perfeito') return true; this.acertou = r === 'dano'; } else { this.acertou = false; L.ev('vazio', this); } }
      return true;
    }
    if (e === 'ataca') { const u = limite(this.te / .5); this.y = u < .3 ? mix(-1.8, 1.15, solta(u / .3)) : 1.15 * (1 - Math.pow((u - .3) / .7, 2)); b.gira = -TAU * 1.5 * solta(u); b.levanta = 1.3 * (1 - u); this.funda = 0; if (u >= 1) { this.y = 0; b.gira = 0; b.vE -= 5; if (this.acertou) this.descansa(.5); else { this.vai('tonto'); this.tTonto = 1.6; } } return true; }
    if (e === 'tonto' && this.longo) { this.tTonto = this.longo; this.longo = 0; } if (e === 'recupera') this.espera = 0; return false;
  }
  morre(d, forte) { super.morre(d, forte); fumaca(this.L, this.x, this.z, 1.2); }
  desenha() { super.desenha(); const L = this.L; if (this.estado === 'espera') return; L.manchas?.poe(this.x, this.z, .62 + .5 * this.funda, .55 + .4 * this.funda); if (this.funda > .5) { const p = v(this.x, .04, this.z), t = L.t; L.fx.quadros.poe(p, 1.7 + .2 * Math.sin(t * 17), VIOLETA, .85 * this.funda, ANEL + 10); for (const s of [-1, 1]) L.fx.quadros.poe(v(this.x + s * .16, .07, this.z + .12), .3, CLARO, .9 * this.funda); } }
}

/* ---------- kokeshi: gira feito pião e, quebrada, vira duas pequenas ---------- */
class Kokeshi extends BonecoIA {
  constructor(...a) { super(...a); this.grande = this.tipo === 'kokeshi'; }
  prepara() { const L = this.L; this.ficha = true; L.fichas++; this.vai('mira'); L.som.aviso(this.grande ? .95 : 1.4); L.fx.brilho(this.b.olho(), 1.4, .3, this.corAviso, 1, ESTRELA); L.ev('alerta', this); this.aviso = L.avisos.poe({ x: this.x, z: this.z, r: this.grande ? .55 : .4, c: this.grande ? 3.9 : 2.5, ang: this.rumo(L.heroi), dura: this.j.mira }); }
  proprio(dt, H, d, olha) {
    const L = this.L, b = this.b, e = this.estado;
    if (e === 'segue') { if (comum(this, H)) return false; olha(.12); this.espera -= dt; this.lugar += dt * .8; if (this.manso) return true; const pode = podeAtacar(this, L, H), lado = Math.sign(this.x - H.x) || 1, D = this.grande ? 2.5 : 1.7, tx = limite(H.x + lado * (pode ? D : D + .9), L.limites[0] + .6, L.limites[1] - .6), tz = limite(H.z + (pode ? 0 : 1.2) * Math.sin(this.lugar), -1.9, 2); if (pode && d < D + 1 && Math.abs(H.z - this.z) < 1 && this.y < .02) this.prepara(); else if (Math.hypot(tx - this.x, tz - this.z) > .3) this.salta(dt, tx, tz, this.j.vel * (pode ? 1.25 : .9)); else { this.y = 0; this.pulo = .3; } return true; }
    if (e === 'mira') { const u = this.te / this.j.mira; if (u < .7) olha(.06); this.aviso?.poe(this.x, this.z, this.ang); this.y = 0; b.torce = -1.6 * suave(0, .8, u); b.esmaga = -.14 * u + Math.sin(L.t * 58) * .012 * u; if (u >= 1) { this.vai('ataca'); this.angA = this.ang; this.bateu = false; this.acertou = false; this.andou = 0; L.som.vento(this.grande ? .6 : 1.2); } return true; }
    if (e === 'ataca') {
      const s = Math.sin(this.angA), c = Math.cos(this.angA), T = this.grande ? .62 : .42, u = limite(this.te / T), q = solta(u), p = (q - this.andou) * (this.grande ? 3.7 : 2.4); this.andou = q; this.x += s * p; this.z += c * p; b.torce = 0; b.gira = TAU * 4 * q; b.levanta = 1.3 * (1 - u); if (Math.floor(this.te * 60) % 4 === 0) L.fx.poeira(v(this.x, 0, this.z), .5, 3);
      if (!this.bateu && this.te > .05 && u < .9 && this.dist(H) < this.raio + H.raio + .28 && H.y < .9) { this.bateu = true; const r = H.leva(this.j.dano, { d: { x: s, z: c }, forca: this.grande ? 5.2 : 3, quem: this }); if (r === 'perfeito') { b.gira = 0; return true; } this.acertou = r !== 'nada'; }
      if (u >= 1) { b.gira = 0; if (this.acertou || !this.grande) this.descansa(this.grande ? .6 : .4); else { this.solta(); this.vai('tonto'); this.tTonto = 1.15; } } return true;
    } return false;
  }
  morre(d, forte) {
    super.morre(d, forte); if (!this.grande) return; const L = this.L; L.ev('partiuDuas', this); L.som.madeira(1.3); L.fx.raios(v(this.x, .6, this.z), 2, 24, OURO, .4, .05);
    for (const s of [-1, 1]) { const q = fazBoneco(L, 'kokeshinha', this.x + s * .3, limite(this.z + s * .2, -1.9, 2)); q.b.grupo.visible = true; q.intocavel = false; q.pousou = true; q.y = .55; q.vy = 4.4; q.vx = d.x * 3 - d.z * s * 5 + s * 1.5; q.vz = d.z * 2 + d.x * s * 3.5; q.vai('voa'); q.espera = ac(.9, 1.8); (L.nascem ??= []).push(q); }
  }
  desenha() { super.desenha(); if (this.estado !== 'ataca' && this.estado !== 'mira') return; const L = this.L, k = this.estado === 'ataca' ? 1 : .35, e = this.b.T.escala, t = L.t * 26; for (let j = 0; j < 2; j++) { const w = t + j * Math.PI, ps = Array.from({ length: 12 }, (_, i) => v(this.x + Math.cos(w - i * .2) * .62 * e, this.y + (.5 + .3 * j) * e, this.z + Math.sin(w - i * .2) * .62 * e)); L.fx.fitas.poe(ps, u => .1 * Math.sin(Math.PI * u), j ? this.corAviso : BRANCO, u => k * (1 - u)); } }
}

/* ---------- lanterna viva: não ataca; ilumina os outros, que quase não se machucam, e foge ---------- */
class LanternaViva extends BonecoIA {
  constructor(...a) { super(...a); this.guarda = false; this.ligados = []; this.mx = this.mz = 0; }
  passo(dt) {
    super.passo(dt); const L = this.L; this.guarda = !this.morto && !this.intocavel && !/tonto|voa|dor/.test(this.estado) && !(this.gelo > 0) && !(this.preso > 0);
    this.ligados = this.guarda ? L.inimigos.filter(b => b !== this && !b.morto && !b.falso && b.tipo !== 'lanterna' && b.estado !== 'espera' && b.estado !== 'surge' && this.dist(b) < 6.5 && (!b.guardiao || b.guardiao === this || b.guardiao.morto || !b.guardiao.guarda)).sort((a, b) => this.dist(a) - this.dist(b)).slice(0, 3) : []; for (const b of this.ligados) b.guardiao = this;
  }
  proprio(dt, H, d, olha) {
    const L = this.L, e = this.estado, b = this.b; if (e === 'surge') { const u = limite(this.te / .7); this.y = mix(4.5, .42, solta(u)); if (u >= 1 && !this.pousou) { this.pousou = true; this.intocavel = false; L.fx.nuvem(v(this.x, 1.3, this.z), .6, 8, 4, .6); } if (this.te > .9) this.vai('segue'); return true; }
    if (e !== 'segue') return false; olha(.14); this.lugar += dt; const amigos = L.inimigos.filter(q => q !== this && !q.morto && q.tipo !== 'lanterna'), [A, B] = L.limites; let tx, tz, vel = this.j.vel; const lado = Math.sign(this.x - H.x) || 1, canto = lado > 0 ? this.x > B - 1.4 : this.x < A + 1.4;
    if (d < 2.7 || H.ouro > 0) { this.fuga = segue(this.fuga ?? 0, 1, .2, dt); tx = canto ? this.x : this.x + lado * 3; tz = canto ? (H.z > 0 ? -1.8 : 1.9) : this.z + Math.sin(this.lugar * 3); b.levanta = 1.8 + .5 * Math.sin(L.t * 21); vel *= canto ? .8 : 1.05; } else if (amigos.length) { const m = amigos.reduce((s, q) => s + q.x, 0) / amigos.length; tx = m + lado * 1.6; tz = 1.3 * Math.sin(this.lugar * .7) - .2; if (Math.abs(tx - H.x) < 3) tx = H.x + lado * 3.6; } else { tx = H.x + lado * 3.4; tz = Math.sin(this.lugar); }
    if (!this.manso) { tx = limite(tx, A + .6, B - .6); tz = limite(tz, -1.9, 2); const dx = tx - this.x, dz = tz - this.z, l = Math.hypot(dx, dz) || 1, q = vel * Math.min(1, l) / l; this.mx = segue(this.mx, dx * q, .16, dt); this.mz = segue(this.mz, dz * q, .16, dt); this.x += this.mx * dt; this.z += this.mz * dt; b.vx += this.mx * dt * 8; b.vz += this.mz * dt * 5; } this.y = segue(this.y, .42 + .1 * Math.sin(L.t * 2.6 + this.x), .14, dt); return true;
  }
  morre(d, forte) { super.morre(d, forte); const L = this.L, p = v(this.x, 1.3, this.z); let n = 0; L.fx.impacto(p, 2.2, LUZ, null, BRANCO); L.fx.anel(v(this.x, .04, this.z), .4, 6, .5, LUZ); L.fx.nuvem(p, .8, 14, 2, .5, .8); for (const q of [...this.ligados, ...L.inimigos]) { if (q.guardiao === this) q.guardiao = null; if (q.morto || q.rival || q.intocavel || this.dist(q) > 3.6) continue; n++; q.daLuz ? q.daLuz() : q.atordoa?.(1.3); } L.ev('apagou', this); }
  desenha() {
    super.desenha(); if (this.estado === 'espera') return; const L = this.L, { quadros, riscos } = L.fx, t = L.t, o = this.b.cabeca.localToWorld(v(0, .2, 0)); quadros.poe(o, 2.4 + .15 * Math.sin(t * 9), LUZ, this.guarda ? .5 : .2); if (L.fx.luz.f < 3.6) { L.fx.luz.p.set(o.x, 1.5, o.z + .5); L.fx.luz.cor = LUZ; L.fx.luz.f = 3.6; }
    for (const b of this.ligados) { if (b.morto) continue; const f = v(b.x, b.y + b.alto * .55, b.z); let p = o; for (let i = 1; i <= 9; i++) { const u = i / 9, q = o.clone().lerp(f, u); q.y += Math.sin(Math.PI * u) * .35 + .07 * Math.sin(t * 7 + i * 1.3); riscos.poe(p, q, .05, LUZ, .55 + .35 * Math.sin(t * 9 - i * .9)); p = q; } quadros.poe(f, b.alto * 1.25, LUZ, .32 + .08 * Math.sin(t * 6)); quadros.poe(v(b.x, .04, b.z), b.raio * 3.6, LUZ, .8, ANEL + 10); }
  }
}
Object.assign(CLASSE, { vulto: Vulto, kokeshi: Kokeshi, kokeshinha: Kokeshi, lanterna: LanternaViva });

/* ---------- manchas de sombra no chão, e quem nasce no meio da luta ---------- */
class Manchas {
  constructor(L) {
    this.L = L; this.l = []; this.o = new THREE.Object3D(); const m = this.mat = new THREE.MeshBasicMaterial({ color: '#0a0220', transparent: true, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -2, map: pintura(128, 128, (c, w) => { const g = c.createRadialGradient(w / 2, w / 2, 4, w / 2, w / 2, w / 2); g.addColorStop(0, '#fff'); g.addColorStop(.62, 'rgba(255,255,255,.94)'); g.addColorStop(.84, 'rgba(255,255,255,.4)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.beginPath(); for (let i = 0; i <= 60; i++) { const a = i * TAU / 60, r = w / 2 * (.9 + .09 * Math.sin(a * 7) * Math.sin(a * 3 + 1)); c.lineTo(w / 2 + Math.cos(a) * r, w / 2 + Math.sin(a) * r); } c.fill(); }) });
    this.m = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), m, 24); this.m.frustumCulled = false; this.m.renderOrder = 1.97; this.m.count = 0; L.cena.add(this.m); L.nascem = [];
  }
  poe(x, z, r, k = 1) { if (this.l.length < 24) this.l.push([x, z, r * Math.sqrt(limite(k))]); }
  passo() { const L = this.L; if (L.nascem?.length) L.inimigos.push(...L.nascem.splice(0)); }
  desenha() { const o = this.o; this.l.forEach(([x, z, r], i) => { o.position.set(x, .02, z); o.rotation.y = this.L.t * .8 + i; o.scale.set(r * 2, 1, r * 2); o.updateMatrix(); this.m.setMatrixAt(i, o.matrix); }); this.m.count = this.l.length; this.m.visible = this.l.length > 0; this.m.instanceMatrix.needsUpdate = true; this.l = []; }
  ensaia(vai, x, z) { this.l = []; if (vai) { this.poe(x, z, 1); this.desenha(); } else this.m.visible = false; }
  limpa() { this.l = []; for (const b of this.L.nascem || []) b.fim(); this.L.nascem = []; this.m.visible = false; }
  fim() { this.m.removeFromParent(); this.m.geometry.dispose(); this.mat.map.dispose(); this.mat.dispose(); this.m.dispose(); }
}

/* ---------- lâminas do corredor: balançam presas ao teto, por cima de uma faixa do chão ---------- */
const PIVO = 5.25, HASTE = 4.35;
class Pendulos {
  constructor(L) {
    Object.assign(this, { L, l: [], ritmo: null, t: 2 }); const t = new THREE.Color(), ferro = (x, y, z, nx, ny, nz) => t.set('#1c1530').lerp(cor('#8f86b8'), limite(.35 + .4 * nz + .2 * nx)), fio = (x, y) => { const R = Math.hypot(x, y - .62); return t.set('#5b4c8c').lerp(cor('#f6eeff'), suave(.62, .98, R)); };
    const s = new THREE.Shape(); s.absarc(0, .62, 1.02, Math.PI * 1.06, Math.PI * 1.94); s.quadraticCurveTo(.42, .2, .16, .5); s.lineTo(-.16, .5); s.quadraticCurveTo(-.42, .2, -1.0, .43); const lam = new THREE.ExtrudeGeometry(s, { depth: .05, bevelEnabled: true, bevelThickness: .03, bevelSize: .03, bevelSegments: 2, curveSegments: 26 }).translate(0, -.0, -.025);
    this.g = junta([peca(lam, fio, { p: [0, -HASTE - .55, 0] }), peca(new THREE.CylinderGeometry(.05, .05, HASTE - .2, 10), ferro, { p: [0, -HASTE / 2, 0] }), ...[-.6, -1.6, -2.6, -3.6].map(y => peca(new THREE.CylinderGeometry(.085, .085, .1, 12), '#e2b04a', { p: [0, y, 0] })), peca(new THREE.CylinderGeometry(.19, .19, .14, 20).rotateX(Math.PI / 2), '#e2b04a', { p: [0, -HASTE + .02, 0] }), peca(new THREE.SphereGeometry(.1, 14, 10), '#c050ff', { p: [0, -HASTE + .02, .08] }), peca(new THREE.CylinderGeometry(.2, .2, .4, 16).rotateX(Math.PI / 2), ferro)]);
    this.mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .3, metalness: .55, envMapIntensity: 1.7 }); this.m = Array.from({ length: 3 }, () => { const o = new THREE.Mesh(this.g, this.mat); o.castShadow = true; o.visible = false; L.cena.add(o); return o; });
  }
  liga(ritmo, t = 1.5) { this.ritmo = ritmo; this.t = t; if (!ritmo) for (const q of this.l) q.voltas = Math.min(q.voltas, q.n); }
  solta(z, x) { const [a, b] = this.L.limites; if (this.l.length > 2) return; x = limite(x, a + 2.6, b - 2.6); const lado = acaso() < .5 ? 1 : -1; this.l.push({ x, z: limite(z, -1.75, 1.9), t: 0, dura: 1.15, lado, n: 0, voltas: 4, th: 1.12 * lado, desce: 0, sai: 0, vistos: new Set(), s: acaso() * 9 }); this.L.avisos.poe({ x: x - 3.1, z: limite(z, -1.75, 1.9), r: .5, c: 6.2, ang: Math.PI / 2, dura: 1.15 + .45 }); this.L.som.carga(.5); this.L.ev('laminas'); }
  passo(dt) {
    const L = this.L, H = L.heroi; if (this.ritmo && L.ativo && H.vida > 0 && (this.t -= dt) <= 0) { this.t = ac(...this.ritmo); this.solta(H.z, H.x + H.mx * .2); if (acaso() < .35) this.solta(H.z > .1 ? H.z - 1.7 : H.z + 1.7, H.x + ac(-1.5, 1.5)); }
    for (const q of this.l) {
      q.t += dt; q.desce = limite(q.t / .7); if (q.t < q.dura) { q.th = 1.12 * q.lado; continue; } const w = 2.55, f = (q.t - q.dura) * w, n = Math.floor(f / Math.PI); if (n !== q.n) { q.n = n; q.vistos.clear(); if (n < q.voltas) L.som.vento(.55); } if (n >= q.voltas) { q.sai += dt / .6; q.th = 1.12 * q.lado * (q.voltas % 2 ? -1 : 1); if (q.sai >= 1) q.foi = true; continue; } if (!q.soou) { q.soou = true; L.som.vento(.5); }
      const ant = q.th; q.th = 1.12 * q.lado * Math.cos(f); const X = q.x + Math.sin(q.th) * HASTE, Y = PIVO - Math.cos(q.th) * (HASTE + .95), dir = Math.sign(q.th - ant) || 1; if (Y > 1.5) continue;
      for (const b of [...L.herois, ...L.inimigos]) { if (q.vistos.has(b) || b.morto || b.intocavel || b.falso || Math.abs(b.x - X) > .62 + b.raio * .5 || Math.abs(b.z - q.z) > .42 + b.raio * .4) continue; q.vistos.add(b); const d = { x: dir, z: 0 }, p = v(b.x, 1.05, b.z + .15); if (b.ehHeroi) b.leva(14, { d, forca: 5, quem: null, ponto: p, corDoGolpe: VIOLETA, noAr: true }); else { b.leva(32, { d, forca: 5.5, lanca: !b.rival, sobe: 0, ponto: p, i: 2, tipo: 'lamina', quebra: true }); L.fx.impacto(p, 1.5, CLARO, d); L.som.corte(); L.ev('lamina', { p: v(b.x, b.alto + .3, b.z), n: 1 }); } }
    } this.l = this.l.filter(q => !q.foi);
  }
  desenha() { const L = this.L; this.m.forEach((o, i) => { const q = this.l[i]; o.visible = !!q; if (!q) return; const sobe = Math.max(1 - solta(q.desce), Math.pow(q.sai, 2)) * 5; o.position.set(q.x, PIVO + sobe, q.z); o.rotation.z = q.th; L.manchas?.poe(q.x + Math.sin(q.th) * HASTE, q.z, .55, .55 * (1 - sobe / 5)); if (q.t > q.dura && q.n < q.voltas) { const ps = Array.from({ length: 10 }, (_, k) => { const f = Math.max(0, (q.t - q.dura - k * .014) * 2.55), th = 1.12 * q.lado * Math.cos(f); return v(q.x + Math.sin(th) * (HASTE + .8), PIVO - Math.cos(th) * (HASTE + .8), q.z); }); L.fx.fitas.poe(ps, u => .34 * (1 - u), CLARO, u => .5 * (1 - u)); } }); }
  ensaia(vai, x, z) { this.m.forEach((o, i) => { o.visible = vai; o.position.set(x + i, PIVO, z); }); }
  limpa() { this.l = []; this.ritmo = null; for (const o of this.m) o.visible = false; }
  fim() { for (const o of this.m) o.removeFromParent(); this.g.dispose(); this.mat.dispose(); }
}

/* ---------- lanternas de pedra: um golpe acende; a luz tira as sombras do chão ---------- */
class Candeias {
  constructor(L, mundo) {
    Object.assign(this, { L, mundo, l: [], noite: 0, dura: 11 }); const g = lanterna({ tons: ['#e0b860', '#4a2c58'], verde: '#7a5ab0', luz: ['#ff8a24', '#fff6d0'] }); this.g = g; this.mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .55, metalness: .25, envMapIntensity: 1 });
    this.m = Array.from({ length: 4 }, () => { const o = new THREE.Group(), p = new THREE.Mesh(g.pedra, this.mat), l = new THREE.Mesh(g.luz, new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false })); p.castShadow = p.receiveShadow = true; o.add(p, l); o.visible = false; o.scale.setScalar(.86); o.luz = l; L.cena.add(o); return o; });
  }
  get acesas() { return this.l.reduce((s, q) => s + (q.t > 0), 0); } get todas() { return this.l.length > 0 && this.acesas === this.l.length; }
  /** lista de [x, z]; vazia guarda todas */
  poe(lista, { dura = 11 } = {}) { const L = this.L; L.vasos = L.vasos.filter(q => !q.candeia); this.dura = dura; for (const o of this.m) o.visible = false; this.l = lista.map(([x, z], i) => { const m = this.m[i], q = { x, z, raio: .5, m, t: 0, k: 0, bate: 0, candeia: true, quebrado: false }; q.aoBater = () => this.acende(q); m.position.set(x, 0, z); m.visible = true; L.vasos.push(q); return q; }); }
  apaga() { for (const q of this.l) { if (q.t > 0) this.L.fx.nuvem(v(q.x, 1.2, q.z), .4, 7, 4, .6, .8); q.t = 0; } }
  acende(q) {
    if (q.bate > .1) return; const L = this.L, nova = q.t <= 0, p = v(q.x, 1.1, q.z + .1); q.bate = .3; q.t = this.dura; L.som.tin(); L.fx.lascas(p, .8, 8, [LUZ, OURO], .5); if (!nova) return;
    L.som.abre(1); L.fx.impacto(p, 2, LUZ, null, BRANCO); L.fx.raios(p, 3, 34, LUZ, .5, .06); L.fx.anel(v(q.x, .04, q.z), .5, 7.4, .6, LUZ); L.tremor = Math.max(L.tremor, .12); for (const b of [...L.inimigos]) { if (b.morto || b.rival || b.falso || Math.hypot(b.x - q.x, b.z - q.z) > 3.9) continue; b.daLuz ? b.daLuz() : !b.intocavel && b.atordoa?.(1.5); } L.ev('acendeu', { p: v(q.x, 2, q.z), n: this.acesas, total: this.l.length });
  }
  passo(dt) { for (const q of this.l) { q.bate = Math.max(0, q.bate - dt); if (q.t > 0) q.t -= dt; q.k = segue(q.k, q.t > 0 ? Math.min(1, .35 + q.t / 2) : 0, .1, dt); } const n = this.l.length ? this.l.reduce((s, q) => s + q.k, 0) / this.l.length : 0; this.mundo.treva = this.noite * (1 - .8 * n); }
  desenha() {
    const { quadros, luz } = this.L.fx, t = this.L.t, H = this.L.heroi; for (const q of this.l) { const p = v(q.x, 1.12, q.z + .1), k = q.k, f = .9 + .1 * Math.sin(t * 11 + q.x); q.m.luz.material.color.setScalar(.1 + 1.0 * k * f); q.m.rotation.z = Math.sin(t * 60) * .05 * q.bate; if (k > .03) { quadros.poe(p, 3.2 * f, LUZ, .75 * k); quadros.poe(p, 1.1, BRANCO, .5 * k); quadros.poe(v(q.x, .05, q.z + .4), 6.4, LUZ, .4 * k, HALO + 10); if (luz.f < 6 * k && Math.abs(q.x - H.x) < 5) { luz.p.set(q.x, 1.7, q.z + 1); luz.cor = LUZ; luz.f = 6 * k; } } else if (this.noite > .3 || this.mundo.eclipse > .3) { quadros.poe(p, 1.1 + .3 * Math.sin(t * 5), LUZ, .55); quadros.poe(v(q.x, .05, q.z), 1.9 + .25 * Math.sin(t * 5), LUZ, .9, ANEL + 10); } }
  }
  ensaia(vai, x, z) { this.m.forEach((o, i) => { o.visible = vai; o.position.set(x - 1 + i * .7, 0, z); }); }
  limpa() { this.poe([]); this.noite = 0; this.mundo.treva = 0; }
  fim() { for (const o of this.m) { o.removeFromParent(); o.luz.material.dispose(); } this.g.pedra.dispose(); this.g.luz.dispose(); this.mat.dispose(); }
}

/* ---------- espinhos de sombra: o chão escurece e eles saem. Quem pula passa por cima ---------- */
class Espinhos {
  constructor(L) { Object.assign(this, { L, l: [], o: new THREE.Object3D() }); const t = new THREE.Color(), g = new THREE.ConeGeometry(.17, 1, 7, 5).translate(0, .5, 0), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const y = P.getY(i); P.setX(i, P.getX(i) + .14 * y * y); } g.computeVertexNormals(); this.g = junta([peca(g, (x, y, z, nx) => t.set('#0a0320').lerp(cor('#c46cff'), limite(Math.pow(y, 2.4) * .9 + .14 * nx)))]); this.mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .35, envMapIntensity: 1.1, emissive: '#5a14b0', emissiveIntensity: .25 }); this.m = new THREE.InstancedMesh(this.g, this.mat, 90); this.m.castShadow = true; this.m.frustumCulled = false; this.m.count = 0; this.m.visible = false; L.cena.add(this.m); L.espinho = (x, z, op) => this.cai(x, z, op); }
  cai(x, z, { r = 1, dura = .85, dano = 12 } = {}) { const L = this.L, [a, b] = L.limites; if (this.l.length >= 9) return; x = limite(x, a + .3, b - .3); z = limite(z, -1.9, 2.05); this.l.push({ x, z, r, dura, dano, t: 0, s: acaso() * 99 }); L.avisos.poe({ x, z, r, dura, cor: [.75, .2, 1] }); }
  passo(dt) { const L = this.L; for (const q of this.l) { const antes = q.t; q.t += dt; if (antes < q.dura && q.t >= q.dura) { fumaca(L, q.x, q.z); L.fx.anel(v(q.x, .04, q.z), .4, 3.2, .3, VIOLETA); L.som.lanca(); L.som.pedra(.7); L.tremor = Math.max(L.tremor, .12); for (const H of L.herois) { const l = Math.hypot(H.x - q.x, H.z - q.z) || 1; if (l < q.r + .12 && H.y < .8) H.leva(q.dano, { d: { x: (H.x - q.x) / l, z: (H.z - q.z) / l }, forca: 3.8, quem: null, corDoGolpe: VIOLETA }); } } } this.l = this.l.filter(q => q.t < q.dura + .75); }
  desenha() { let n = 0; const o = this.o, L = this.L; for (const q of this.l) { const f = q.t - q.dura; L.manchas?.poe(q.x, q.z, q.r * 1.05, f < 0 ? limite(q.t / q.dura) * .9 : 1 - Math.pow(limite(f / .75), 2)); if (f < 0) continue; const k = solta(f / .1) * (1 - suave(.42, .75, f)); for (let i = 0; i < 10; i++) { const a = i * TAU / 9 + sorte(q.s + i), r = i ? q.r * (.35 + .5 * sorte(q.s + i * 3)) : 0; o.position.set(q.x + Math.cos(a) * r, -.05, q.z + Math.sin(a) * r * .9); o.rotation.set(Math.sin(a) * .35 * (r / q.r), -a, -.35 * (r / q.r)); o.scale.set(1, k * (i ? .8 + .7 * sorte(q.s + i * 5) : 1.9), 1); o.updateMatrix(); if (n < 90) this.m.setMatrixAt(n++, o.matrix); } } this.m.count = n; this.m.visible = n > 0; if (n) this.m.instanceMatrix.needsUpdate = true; }
  ensaia(vai, x, z) { this.m.count = vai ? 1 : 0; this.m.visible = vai; if (vai) { this.o.position.set(x, 0, z); this.o.scale.setScalar(1); this.o.updateMatrix(); this.m.setMatrixAt(0, this.o.matrix); } }
  limpa() { this.l = []; this.m.visible = false; } fim() { this.m.removeFromParent(); this.g.dispose(); this.mat.dispose(); this.m.dispose(); this.L.espinho = null; }
}
/** o eclipse não pode ficar ligado de uma tentativa para a outra */
class Lua { constructor(L, mundo) { this.mundo = mundo; this.L = L; L.lua = mundo; } passo() {} desenha() {} limpa() { this.mundo.eclipse = 0; this.mundo.carga = 0; } fim() { this.L.lua = this.L.manchas = this.L.pendulos = this.L.candeias = null; } }
DE_FORA.perigos.palacio = (L, mundo) => [L.lua && null, new Lua(L, mundo), L.pendulos = new Pendulos(L), L.candeias = new Candeias(L, mundo), new Espinhos(L), L.manchas = new Manchas(L)].filter(Boolean);
DE_FORA.perigos.torre = (L, mundo) => [...DE_FORA.perigos.palacio(L, mundo), L.temporal = new Temporal(L, mundo)];

/* ---------- Guerreiro Sombrio ---------- */
/** imagem falsa: some com qualquer golpe */
class Falso extends Ente {
  constructor(L, corpo, x, z, dono) { super(L, x, z); Object.assign(this, { corpo, dono, falso: true, vida: 1, vidaMax: 1, alto: dono.alto, raio: dono.raio, peso: 9, estado: 'imagem', surge: 1 }); corpo.vivo.quieto(); corpo.toca('parado', { volta: true, mescla: 0, de: acaso() }); corpo.grupo.visible = true; this.ang = this.rumo(L.heroi); }
  passo(dt) { const C = this.corpo; this.te += dt; C.passo(dt); if (this.saindo) { this.surge += dt / .3; if (this.surge >= 1) { this.fim(); this.morto = true; } } else this.surge = Math.max(0, this.surge - dt / .4); this.ang += giro(this.rumo(this.L.heroi) - this.ang) * (1 - Math.pow(.5, dt / .1)); }
  leva(d, { ponto }) { if (this.saindo) return 'nada'; this.some(); const L = this.L; L.fx.nuvem(v(this.x, 1.1, this.z), 1.3, 18, 4, .8, 1); L.fx.lascas(ponto, 1.2, 14, [VIOLETA, CLARO], .7); L.som.desfaz(1.2); L.ev('falso', this); return 'bloqueio'; }
  some() { if (this.saindo) return; this.saindo = true; this.surge = 0; this.intocavel = true; }
  atordoa() {} gelar() {}
  desenha() { const C = this.corpo, H = this.L.heroi; C.vira(Math.sin(this.ang) > 0 ? 1 : -1); C.u.some.value = limite(this.surge); C.u.brilho.value = .22; C.aplica({ x: this.x, y: 0, z: this.z, ang: this.ang, alvo: { x: H.x, y: 1.45, z: H.z }, cansa: 0 }); C.grupo.position.set(this.x, 0, this.z); C.grupo.rotation.y = this.ang; C.grupo.updateMatrixWorld(true); }
  fim() { this.corpo.grupo.visible = false; this.morto = true; }
}
class RivalSombrio extends RivalSombra {
  constructor(...a) { super(...a); this.tImg = 5; this.tEcl = 0; this.tChuva = 7; this.falsos = []; this.escapa = false; }
  passo(dt) {
    if (this.L.ativo && !this.intocavel && !/fora|brota|pose|imagens|funde|tonto/.test(this.estado)) { this.tImg -= dt; if (this.furia) this.tEcl -= dt; }
    if (this.chama && this.vida > 0 && !(this.preso > 0) && !/fora|brota|pose|funde|tonto/.test(this.estado) && this.te > (this.estado === 'caido' ? .75 : .25) && this.y <= .02) { this.chama = false; this.funde('eclipse'); } super.passo(dt); if (this.estado === 'tonto' && this.y > 0 && !(this.vy > 0)) this.y = Math.max(0, this.y - 3.5 * dt);
  }
  proprio(dt, d) {
    const H = this.L.heroi; if (/caido|poder|vence/.test(H.estado)) return false; if (this.furia && this.tEcl <= 0) { this.funde('eclipse'); return true; } if (this.tImg <= 0) { this.funde('imagens'); return true; }
    if (this.tChuva <= 0 && d > 1.4) { this.chuva(); return true; } if (!this.furia) this.tChuva -= dt; return false;
  }
  desperta() { const L = this.L, p = v(this.x, .04, this.z); this.chama = true; this.tImg = 9; L.fx.anel(p, .6, 9, .7, VIOLETA); L.fx.nuvem(v(this.x, .9, this.z), 1.5, 22, 4, 1, 1.2); L.som.trovoada(.7, .4); }
  /** desmancha-se em sombra e volta em outro lugar */
  funde(para) { const L = this.L; this.larga(); this.vai('funde'); this.para = para; this.intocavel = true; this.seguidos = 0; this.corpo.toca('defend', { de: .1, ritmo: 1.3, mescla: .08 }); L.som.carga(.7); L.fx.nuvem(v(this.x, .5, this.z), 1.1, 16, 4, .8, 1.1); this.tImg = ac(11, 15) * (this.furia ? .8 : 1); }
  outros(dt, d, olha) {
    const L = this.L, H = L.heroi, C = this.corpo, [A, B] = L.limites; if (this.estado === 'brota') return super.outros(dt, d, olha);
    if (this.estado === 'funde') {
      C.u.some.value = suave(0, .42, this.te); if (this.te < .5) return; this.intocavel = false;
      if (this.para === 'eclipse') return this.eclipsa(); const cabe = x => limite(x, A + .9, B - .9), l = Math.abs(H.x - (A + B) / 2) < (B - A) / 2 - 3.2 ? [[H.x - 2.5, .1], [H.x + 2.5, .1], [H.x + (acaso() < .5 ? .9 : -.9), H.z > 0 ? -1.75 : 1.8]] : (s => [[H.x + s * 2.4, -1.4], [H.x + s * 2.6, 1.5], [H.x + s * 4.4, .1]])(H.x < (A + B) / 2 ? 1 : -1), [eu, ...outros] = embaralha(l); this.x = cabe(eu[0]); this.z = eu[1]; this.y = 0; this.ang = this.angV = this.rumo(H); this.vai('imagens'); C.vivo.quieto(); C.toca('parado', { volta: true, mescla: 0, de: acaso() });
      this.falsos = (C.copias || []).map((c, i) => new Falso(L, c, cabe(outros[i][0]), outros[i][1], this)); L.nascem.push(...this.falsos); for (const q of [this, ...this.falsos]) { L.fx.nuvem(v(q.x, .5, q.z), .9, 9, 4, .7, 1); L.fx.anel(v(q.x, .04, q.z), 2.2, .5, .4, VIOLETA); } L.som.surge(); L.som.zumbe(.8); L.ev('imagens', this);
    } else if (this.estado === 'imagens') {
      C.u.some.value = 1 - suave(0, .4, this.te); olha(.1); if (this.te > (this.furia ? 2.3 : 2.9)) { this.desfaz(); C.u.some.value = 0; this.ataca(true); }
    } else if (this.estado === 'brotado') {
      olha(.3); C.u.some.value = 1 - suave(0, .5, this.te); this.y = .55 * suave(.3, 1.3, this.te) + .06 * Math.sin(L.t * 2.4); if (C.t > 1.95) C.toca('power', { de: 1.2, ritmo: C.ritmo, mescla: .22 }); if (H.vida > 0 && H.estado !== 'caido' && (this.tEsp -= dt) <= 0) { this.tEsp = ac(1, 1.35) * L.calma; L.espinho?.(H.x + H.mx * .3, H.z + H.mz * .3, { dano: 9, dura: .9 }); if (acaso() < .4) L.espinho?.(H.x + ac(-2.6, 2.6), ac(-1.7, 1.9), { dano: 9, dura: 1 }); }
      if (this.te > 1 && L.candeias?.todas || this.te > 26 || !L.candeias) this.amanhece(!!L.candeias?.todas);
    }
  }
  desfaz() { for (const q of this.falsos) q.some(); this.falsos = []; }
  /** no escuro ninguém toca nele: só as três lanternas acesas trazem a luz de volta */
  eclipsa() { const L = this.L, m = L.lua?.centro ?? this.x; this.x = limite(m, L.limites[0] + 1, L.limites[1] - 1); this.z = -1.25; this.chama = false; this.ang = this.rumo(L.heroi); this.vai('brotado'); this.tEsp = 1.3; this.tEcl = ac(26, 32); L.candeias?.apaga(); if (L.candeias) L.candeias.dura = 99; if (L.lua) L.lua.eclipse = 1; Object.assign(this.esc, { abre: 0, bate: -1, alvo: 1 }); this.corpo.toca('power', { de: .5, mescla: .16, ritmo: .9 }); L.som.gongo(); L.som.carga(1); L.fx.anel(v(this.x, .04, this.z), .6, 9, .8, VIOLETA); L.ev('eclipse', this); }
  amanhece(ganhou) { const L = this.L, p = v(this.x, 1.3 + this.y, this.z); if (L.lua) L.lua.eclipse = 0; this.esc.alvo = 0; this.corpo.u.some.value = 0; if (ganhou) for (const q of L.candeias.l) { L.fx.raio(v(q.x, 1.2, q.z), p, .16, LUZ, .4, .2, 10); L.fx.raio(v(q.x, 1.2, q.z), p, .06, BRANCO, .34, .2, 10); } if (L.candeias) { L.candeias.dura = 11; for (const q of L.candeias.l) if (q.t > 0) q.t = 5; } L.fx.impacto(p, 2.8, LUZ, null, BRANCO); L.fx.raios(p, 3.6, 44, LUZ, .6, .07); L.som.explode(.8); L.som.premio(); L.tremor = .4; this.atordoa(ganhou ? 4.2 : 1.8); L.ev('cansou', this); }
  leva(dano, op) {
    const L = this.L; if (this.estado === 'brotado') { this.esc.bate = 0; L.som.bloqueio(false); L.fx.lascas(op.ponto, .8, 8, [VIOLETA, BRANCO], .5, op.d); L.ev('noEscuro', this); return 'bloqueio'; }
    if (this.estado !== 'imagens') return super.leva(dano, op); this.corpo.u.some.value = 0; this.desfaz(); this.vai('dor'); const r = super.leva(dano * 1.3, { ...op, lanca: false }); if (this.vida > 0 && !this.chama) { this.atordoa(2.1); L.fx.raios(op.ponto, 2.6, 30, LUZ, .45, .06); L.congela = Math.max(L.congela, .1); L.ev('achou', this); } return r;
  }
  tomba(...a) { this.desfaz(); if (this.L.lua) this.L.lua.eclipse = 0; super.tomba(...a); }
  estoura() { if (this.tImg < 7) this.funde('imagens'); else super.estoura(); }
  /** espinhos em fila: correm pelo chão na direção da pessoa */
  chuva() { const L = this.L, H = L.heroi, a = this.rumo(H); this.vai('chuva'); this.tChuva = ac(8, 12); this.larga(); this.ang = a; this.corpo.toca('martelo', { mescla: .14, ritmo: .8 }); const n = this.furia ? 7 : 5; this.pedras = Array.from({ length: n }, (_, i) => ({ em: .25 + i * .13, x: this.x + Math.sin(a) * (1.3 + i * 1.25), z: this.z + Math.cos(a) * (1.3 + i * 1.25) })); if (this.furia) for (const s of [-1, 1]) this.pedras.push({ em: 1.1, x: H.x + s * 1.9, z: H.z }); L.som.carga(.8); L.ev('alerta', this); }
  passoChuva() { const L = this.L; for (const p of this.pedras) if (!p.foi && this.te > p.em) { p.foi = true; if (p.x > L.limites[0] - .5 && p.x < L.limites[1] + .5) L.espinho?.(p.x, p.z, { r: .85, dura: .8, dano: 12 }); } if (this.te > 2.1) this.volta(.45); }
  desenha(dt) {
    super.desenha(dt); const L = this.L, C = this.corpo, t = L.t; if (this.morto || this.estado === 'fora') return; const s = 1 - limite(C.u.some.value); L.manchas?.poe(this.x, this.z, 1.0 * this.k, .8 * s); if (this.estado === 'imagens') L.fx.quadros.poe(v(this.x, .05, this.z), 2.7 + .2 * Math.sin(t * 9), VIOLETA, .7 * s, ANEL + 10);
    if (this.furia || this.estado === 'brotado') for (let i = 0; i < 7; i++) { const w = t * 1.1 + sorte(i * 3), n = Math.floor(w), u = w - n, a = TAU * sorte(i * 7 + n), r = .55 * this.k; L.fx.fumos.poe(this.x + Math.cos(a) * r, this.y + .1 + 2 * u, this.z + Math.sin(a) * r, .5, .1 + .85 * u, i + n * 3, 4, .55); }
    if (this.estado === 'brotado') { const p = v(this.x, this.y + 1.3, this.z); L.fx.quadros.poe(p, 5.4 + .3 * Math.sin(t * 5), VIOLETA, .4); L.fx.quadros.poe(p, 4.6, VIOLETA, .5, RAIOS, t * .5); if (L.fx.luz.f < 5) { L.fx.luz.p.set(this.x, 2, this.z + 1.4); L.fx.luz.cor = VIOLETA; L.fx.luz.f = 5; } }
  }
  fim() { for (const q of this.falsos) q.fim(); if (this.L.lua) this.L.lua.eclipse = 0; super.fim(); }
}
DE_FORA.rivais.sombrio = RivalSombrio; DE_FORA.rivais.negro = RivalSombra;
