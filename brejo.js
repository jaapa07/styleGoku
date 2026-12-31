// O pântano dos monstros: como cada um luta, o que cai no chão, os cogumelos que explodem e os dois chefões.
// Uma regra só para todos: o golpe grande tem aviso, e quem sai da frente ganha um tempo para bater.
import { acaso, combinado } from './acaso.js';
import * as THREE from 'three';
import { TAU, limite, suave, mix, giro, segue, sorte, solta, peca, junta, torno, cor } from './util.js';
import { v, rgb, HALO, ESTRELA, ANEL, RAIOS } from './efeitos.js';
import { BonecoIA, Ente, JEITO, OURO, BRANCO, VERDE } from './luta.js';
import { CLASSE, DE_FORA, comum, fazBoneco } from './tempestade.js';
import { Bicho, Restos, Pescoco } from './bichos.js';
import { GOLPE } from './golpes.js';
import { pedra } from './plantas.js';

const LIMO = rgb('#8dff6a'), AGUA = rgb('#7fe6e0'), LAMA = rgb('#7a5a34'), ROSADO = rgb('#ff7ad0'), VENENO = rgb('#c6ff3a'), PERIGO = [1, .22, .08], ac = (a, b) => a + acaso() * (b - a), S = Math.sin, C = Math.cos;
const podeAtacar = (b, L, H) => L.ativo && b.espera <= 0 && !b.ficha && L.fichas < L.maxFichas && H.vida > 0 && H.estado !== 'caido' && H.estado !== 'poder';
Object.assign(JEITO, {
  gosma: { vida: 50, alto: 1.25, dano: 11, espera: [.9, 1.8], mira: .66, vel: 2.3 }, gosminha: { vida: 22, alto: .78, dano: 6, espera: [.7, 1.7], mira: .5, vel: 3 }, cascudo: { vida: 74, alto: 1.35, dano: 16, espera: [1, 2.1], mira: .95, vel: 1.6 },
  olhudo: { vida: 42, alto: 1.3, dano: 11, espera: [.8, 1.7], mira: .95, vel: 2.6 }, bocarra: { vida: 60, alto: 1.75, dano: 15, espera: [.7, 1.5], mira: .74, vel: 6.4 },
});
/** respingo de água ou de lama */
const respinga = (L, x, z, k = 1, lama = false) => { L.fx.nuvem(v(x, .15, z), (lama ? .7 : .5) * k, Math.round((lama ? 10 : 5) * k), lama ? 1 : 7, .5, 1.1); L.fx.lascas(v(x, .1, z), 1.1 * k, Math.round(14 * k), lama ? [LAMA, rgb('#4d3a22'), rgb('#7fae3a')] : [AGUA, BRANCO, rgb('#3fa89a')], .7); L.fx.anel(v(x, .04, z), .3, 2.6 * k, .45, lama ? LAMA : AGUA, .7); };
const longeDe = (q, H) => { const l = Math.hypot(H.x - q.x, H.z - q.z) || 1; return { l, d: { x: (H.x - q.x) / l, z: (H.z - q.z) / l } }; };

/* ---------- o que todos têm em comum ---------- */
class Fera extends BonecoIA {
  constructor(...a) { super(...a); this.mx = this.mz = 0; this.corAviso = LIMO; this.longo = 0; }
  vai(e) { super.vai(e); this.gesto = ''; }
  desliza_(dt, tx, tz, vel, meia = .1) { const dx = tx - this.x, dz = tz - this.z, l = Math.hypot(dx, dz), q = l > .02 ? vel * Math.min(1, l / .5) / l : 0; this.mx = segue(this.mx, dx * q, meia, dt); this.mz = segue(this.mz, dz * q, meia, dt); this.x += this.mx * dt; this.z += this.mz * dt; return l; }
  brotaDoChao(dt, fundo, T = .6) { const L = this.L, u = limite(this.te / T); this.y = -fundo * (1 - solta(u)); if (!this.abriu) { this.abriu = true; respinga(L, this.x, this.z, .9, true); L.som.gosma(.7); } if (u >= 1 && !this.pousou) { this.pousou = true; this.intocavel = false; this.b.vE += 5; } if (this.te > T + .25) this.vai('segue'); return true; }
  posa() { const e = this.estado; if (e === 'mira') return ['arma', this.te / this.j.mira]; if (e === 'tonto') return ['tonto', this.te / (this.tTonto || 1)]; return ['', 0]; }
  desenha() { if (this.estado === 'espera') return; const H = this.L.heroi; this.b.faz(...this.posa()); this.b.olhar = this.estado === 'tonto' ? null : v(H.x, H.y + 1.1, H.z); super.desenha(); }
}

/* ---------- gosma: pula em cima; quebrada, vira duas ---------- */
class Gosma extends Fera {
  constructor(...a) { super(...a); this.grande = this.tipo === 'gosma'; }
  prepara() { const L = this.L, H = L.heroi, [a, b] = L.limites; this.ficha = true; L.fichas++; this.vai('mira'); this.alvoX = limite(H.x, a + .5, b - .5); this.alvoZ = H.z; L.som.aviso(this.grande ? .9 : 1.3); L.ev('alerta', this); this.aviso = L.avisos.poe({ x: H.x, z: H.z, r: this.grande ? .95 : .62, dura: this.j.mira + .46 }); }
  proprio(dt, H, d, olha) {
    const L = this.L, b = this.b, e = this.estado; if (e === 'surge') return this.brotaDoChao(dt, this.grande ? 1.3 : .8);
    if (e === 'segue') { if (comum(this, H)) return false; olha(.1); this.espera -= dt; this.lugar += dt * .7; if (this.manso) return true; const pode = podeAtacar(this, L, H), lado = Math.sign(this.x - H.x) || 1, D = this.grande ? 2.2 : 1.6, tx = limite(H.x + lado * (pode ? D : D + .8 + .4 * S(this.lugar)), L.limites[0] + .6, L.limites[1] - .6), tz = limite(H.z + (pode ? .3 : 1.2) * S(this.lugar), -1.9, 2); if (pode && d < D + 1.1 && this.y < .02) this.prepara(); else if (Math.hypot(tx - this.x, tz - this.z) > .3 || this.y > 0) { const a = this.y; this.salta(dt, tx, tz, this.j.vel * (pode ? 1.25 : .9)); if (a > 0 && this.y <= 0) { b.vE -= 3; L.fx.lascas(v(this.x, .05, this.z), .45, 5, this.cacos.slice(0, 2), .4); } } else { this.y = 0; this.pulo = .3; } return true; }
    if (e === 'mira') { const u = this.te / this.j.mira; if (u < .6) { this.alvoX = limite(H.x, L.limites[0] + .5, L.limites[1] - .5); this.alvoZ = H.z; const l = Math.hypot(this.alvoX - this.x, this.alvoZ - this.z), m = this.grande ? 3.4 : 2.6; if (l > m) { this.alvoX = this.x + (this.alvoX - this.x) * m / l; this.alvoZ = this.z + (this.alvoZ - this.z) * m / l; } this.aviso?.poe(this.alvoX, this.alvoZ); } olha(.05); this.y = 0; if (u >= 1) { this.vai('ataca'); this.x0 = this.x; this.z0 = this.z; this.bateu = false; this.ang = this.angA = Math.atan2(this.alvoX - this.x, this.alvoZ - this.z); b.vE += 7; L.som.gosma(1.5); L.fx.lascas(v(this.x, .1, this.z), .7, 9, this.cacos, .5); } return true; }
    if (e === 'ataca') {
      const T = .46, u = limite(this.te / T); this.y = (this.grande ? 1.75 : 1.2) * 4 * u * (1 - u); this.x = mix(this.x0, this.alvoX, u); this.z = mix(this.z0, this.alvoZ, u); this.ang = this.angA;
      if (u >= 1 && !this.bateu) { this.bateu = true; this.y = 0; b.vE -= this.grande ? 10 : 7; const p = v(this.x, .05, this.z), k = this.grande ? 1 : .6; L.fx.anel(p, .4, 3 * k, .35, LIMO); L.fx.lascas(p, 1.2 * k, Math.round(20 * k), this.cacos, .7); L.fx.nuvem(p, .7 * k, 8, 0, .5, .4); L.som.gosma(this.grande ? .7 : 1.1); L.tremor = Math.max(L.tremor, .14 * k); for (const h of L.herois) { const { l, d: q } = longeDe(this, h); if (l < (this.grande ? 1 : .7) && h.y < .8 && h.leva(this.j.dano, { d: q, forca: this.grande ? 4 : 2.4, quem: this, corDoGolpe: LIMO }) === 'perfeito') return true; } this.descansa(this.grande ? 1 : .6); } return true;
    } if (e === 'recupera') this.y = 0; return false;
  }
  posa() { const e = this.estado; if (e === 'ataca') return ['bote', limite(this.te / .46)]; if (e === 'recupera') return ['espalha', this.te / (this.tRec || 1)]; return super.posa(); }
  morre(d, forte) {
    super.morre(d, forte); if (!this.grande) return; const L = this.L; L.ev('partiuDuas', this);
    for (const s of [-1, 1]) { const q = fazBoneco(L, 'gosminha', this.x + s * .3, limite(this.z + s * .2, -1.9, 2)); q.b.grupo.visible = true; q.intocavel = false; q.pousou = q.abriu = true; q.y = .55; q.vy = 4.4; q.vx = d.x * 3 - d.z * s * 5 + s * 1.5; q.vz = d.z * 2 + d.x * s * 3.5; q.vai('voa'); q.espera = ac(.9, 1.8); (L.nascem ??= []).push(q); }
  }
}

/* ---------- cascudo: abaixa o chifre e corre reto até a parede. O casco aguenta golpe de frente ---------- */
class Cascudo extends Fera {
  constructor(...a) { super(...a); this.duro = true; this.firmeza = 95; this.peso = 3.4; }
  prepara() { const L = this.L; this.ficha = true; L.fichas++; this.vai('mira'); L.som.bufa(1); L.ev('alerta', this); this.aviso = L.avisos.poe({ x: this.x, z: this.z, r: .62, c: this.longe(this.rumo(L.heroi)), ang: this.rumo(L.heroi), dura: this.j.mira }); }
  /** até a beira do trecho, naquela direção */
  longe(a) { const [A, B] = this.L.limites, s = S(a); return Math.min(12, ((s > 0 ? B - this.x : this.x - A) - .5) / Math.max(.3, Math.abs(s))); }
  reto(H) { const a = Math.atan2(H.x - this.x, H.z - this.z), s = Math.sign(S(a)) || 1, i = limite(a * s - Math.PI / 2, -.5, .5); return s * (Math.PI / 2 + i); }
  proprio(dt, H, d, olha) {
    const L = this.L, b = this.b, e = this.estado;
    if (e === 'segue') { this.espera -= dt; this.lugar += dt * .5; if (comum(this, H)) { const [A, B] = L.limites, lado = Math.sign(this.x - H.x) || 1; this.desliza_(dt, limite(this.fogo ? this.x + S(this.lugar * 9) * 3 : H.x + lado * 5, A + .7, B - .7), limite(this.z + C(this.lugar * 7) * 1.5, -1.9, 2), 3.2); this.vira_(dt); return true; } if (this.manso) { olha(.2); return true; }
      const pode = podeAtacar(this, L, H), lado = Math.sign(this.x - H.x) || 1; this.desliza_(dt, limite(H.x + lado * 3.7, L.limites[0] + .8, L.limites[1] - .8), limite(H.z + .8 * S(this.lugar), -1.8, 1.9), this.j.vel * (pode ? 1.5 : 1)); this.ang += giro(this.rumo(H) - this.ang) * (1 - Math.pow(.5, dt / .16)); if (pode && Math.abs(this.x - H.x) > 1.5) this.prepara(); return true; }
    if (e === 'mira') { const u = this.te / this.j.mira; if (u < .72) { this.angA = this.reto(H); this.ang += giro(this.angA - this.ang) * (1 - Math.pow(.5, dt / .05)); this.aviso?.poe(this.x, this.z, this.angA, this.longe(this.angA)); } if (Math.floor(this.te * 60) % 9 === 0) L.fx.poeira(v(this.x - S(this.ang) * .2, 0, this.z), .5, 4); if (u >= 1) { this.vai('ataca'); this.ang = this.angA; this.acertou = new Set(); this.vel = 3; L.som.bufa(1.3); L.som.vento(.5); } return true; }
    if (e === 'ataca') {
      this.vel = segue(this.vel, 10.4, .08, dt); const s = S(this.angA), c = C(this.angA), [A, B] = L.limites; this.x += s * this.vel * dt; this.z = limite(this.z + c * this.vel * dt, -1.95, 2.1); this.ang = this.angA; if (Math.floor(this.te * 60) % 4 === 0) { L.fx.poeira(v(this.x - s * .5, 0, this.z), .8, 5); L.som.pisa(.8); }
      for (const h of L.herois) if (!this.acertou.has(h) && this.dist(h) < this.raio + h.raio + .24 && h.y < 1.05 && (h.x - this.x) * s > -.5) { const r = h.leva(this.j.dano, { d: { x: Math.sign(s), z: h.z > this.z ? .35 : -.35 }, forca: 6, derruba: true, quem: this, corDoGolpe: OURO }); if (r !== 'nada') this.acertou.add(h); if (r === 'perfeito') { L.som.casco(1); return true; } if (r === 'bloqueio') { this.vel *= .4; } }
      for (const q of [...L.inimigos]) if (q !== this && q.boneco && !q.morto && !q.intocavel && !q.noCeu && !this.acertou.has(q) && this.dist(q) < this.raio + q.raio + .1) { this.acertou.add(q); q.leva(24, { d: { x: Math.sign(s), z: .3 }, forca: 6, lanca: true, ponto: v(q.x, .9, q.z), i: 2, tipo: 'amigo' }); L.ev('amigo', { p: v(q.x, 2.1, q.z) }); }
      L.bombas?.esbarra(this.x, this.z, .7);
      if (this.x < A + this.raio + .12 || this.x > B - this.raio - .12) { const p = v(this.x + Math.sign(s) * .6, .6, this.z); this.solta(); this.vx = -Math.sign(s) * 3.2; this.vai('tonto'); this.tTonto = 2.3; b.empurra(-Math.sign(s), 0, 11); L.fx.impacto(p, 2, OURO); L.fx.poeira(v(this.x, 0, this.z), 1.8, 14); L.fx.lascas(p, 1.2, 18, [rgb('#b8c3d8'), rgb('#7d8ba4'), rgb('#8fbf3a')]); L.tremor = Math.max(L.tremor, .32); L.som.pedra(1); L.som.casco(.6); L.ev('bateuParede', this); } else if (this.te > 2) this.descansa(.5); return true;
    }
    return false;
  }
  vira_(dt) { if (Math.hypot(this.mx, this.mz) > .3) this.ang += giro(Math.atan2(this.mx, this.mz) - this.ang) * (1 - Math.pow(.5, dt / .08)); }
  leva(dano, o) { if (this.estado === 'tonto') dano *= 1.35; else if (!o.poder && o.tipo !== 'devolvida' && o.tipo !== 'bomba' && -(o.d.x * S(this.ang) + o.d.z * C(this.ang)) > .2) { dano *= .5; this.L.ev('casco', this); } return super.leva(dano, o); }
  posa() { const e = this.estado; if (e === 'ataca') return ['corre', 0]; if (e === 'recupera') return ['freia', this.te / (this.tRec || 1)]; return super.posa(); }
}

/* ---------- olhudo: voa longe e atira pelo olho. Depois de dois tiros, desce para descansar ---------- */
class Olhudo extends Fera {
  constructor(...a) { super(...a); this.voo = 1.0; this.tiros = 0; this.cai = 0; this.corAviso = ROSADO; }
  get noCeu() { return this.y > .6 && !this.morto && this.estado !== 'tonto' && this.estado !== 'voa'; }
  passo(dt) { if (this.preso > 0 && this.gelo > 0 && this.y > 0) { this.cai += 18 * dt; this.y = Math.max(0, this.y - this.cai * dt); if (!this.y) this.L.som.cai(.7); } else this.cai = 0; super.passo(dt); }
  derruba(dir) { if (!this.noCeu || this.intocavel) return; this.solta(); this.vai('voa'); this.vy = 1.2; this.vx += dir * 5; this.longo = 1.5; }
  prepara() { const L = this.L; this.ficha = true; L.fichas++; this.vai('mira'); L.som.aviso(1.35); L.som.carga(this.j.mira); L.fx.brilho(this.b.olho(), 1.6, .3, ROSADO, 1, ESTRELA); L.ev('alerta', this); }
  boca() { return v(this.x + S(this.ang) * .5, this.y + 1.22, this.z + C(this.ang) * .5); }
  proprio(dt, H, d, olha) {
    const L = this.L, b = this.b, e = this.estado, [A, B] = L.limites, lado = Math.sign(this.x - H.x) || 1;
    if (e === 'surge') { const u = limite(this.te / .6); this.y = mix(5.6, this.voo, solta(u)); if (u >= 1 && !this.pousou) { this.pousou = true; this.intocavel = false; L.som.vento(1.2); } if (this.te > .85) this.vai('segue'); return true; }
    if (e === 'segue') {
      olha(.08); this.espera -= dt; this.lugar += dt * .8; const medo = comum(this, H), pode = !this.manso && !medo && podeAtacar(this, L, H), D = medo ? 5.2 : 3.3; let tx = H.x + lado * D; if (tx < A + .8 || tx > B - .8) tx = Math.abs(this.x - H.x) > 2 ? limite(tx, A + .8, B - .8) : H.x - lado * D;
      this.desliza_(dt, limite(tx, A + .7, B - .7), limite(H.z * .5 + 1.2 * S(this.lugar), -1.8, 1.9), this.j.vel * (medo ? 1.4 : 1), .16); this.y = segue(this.y, this.voo + .14 * S(L.t * 2.7 + this.lugar), .2, dt); if (medo) this.espera = Math.max(this.espera, .7); if (pode && Math.abs(this.x - H.x) > 1.6 && Math.abs(this.x - H.x) < 4.6 && this.y > .75) this.prepara(); return true;
    }
    if (e === 'mira') { const u = this.te / this.j.mira; if (u < .82) olha(.05); this.y = segue(this.y, this.voo + .1, .15, dt); this.mx = this.mz = 0; if (u >= 1) { this.vai('ataca'); const p = this.boca(), a = this.ang; L.bolas.push({ x: p.x, y: p.y, z: p.z, vx: S(a) * 8.2, vz: C(a) * 8.2, t: 0, dano: this.j.dano, quem: this, nossa: false, olho: true }); L.fx.impacto(p, .9, ROSADO, { x: S(a), z: C(a) }); L.fx.anel(p, .2, 1.5, .25, ROSADO, .8, false); L.som.laser(); this.vx -= S(a) * 2.4; this.tiros++; } return true; }
    if (e === 'ataca') { if (this.te > .4) { if (this.tiros % 2) { this.solta(); this.vai('segue'); this.espera = .35; } else this.descansa(2.3); } return true; }
    if (e === 'recupera') { const u = this.te / this.tRec; this.y = segue(this.y, u < .8 ? .02 : this.voo, u < .8 ? .09 : .12, dt); if (u > .2 && !this.arfou) { this.arfou = true; L.ev('cansou', this); } if (u >= 1) { this.arfou = false; this.vai('segue'); this.espera = ac(...this.j.espera) * L.calma; } return true; }
    if (e === 'tonto' && this.longo) { this.tTonto = this.longo; this.longo = 0; } if (e === 'dor') { this.arfou = false; this.y = segue(this.y, 0, .1, dt); if (this.te > .38) this.vai('segue'); return true; } return false;
  }
  leva(dano, o) { if (o.tipo === 'devolvida') this.longo = 2.4; return super.leva(dano, o); }
  posa() { const e = this.estado; if (e === 'ataca') return ['atira', this.te / .4]; if (e === 'recupera') return [this.te / this.tRec < .82 ? 'pousa' : '', 0]; return super.posa(); }
  desenha() {
    super.desenha(); const L = this.L, { quadros, riscos } = L.fx; if (this.noCeu && !this.intocavel) quadros.poe(v(this.x, .03, this.z), .95, ROSADO, .26, ANEL + 10); if (this.estado !== 'mira') return;
    const u = this.te / this.j.mira, p = this.b.olho(), a = this.ang, f = v(p.x + S(a) * 7, .7, p.z + C(a) * 7), pi = u > .82 ? .5 + .5 * S(L.t * 60) : 1; riscos.poe(p, f, .03 + .05 * u, ROSADO, (.15 + .5 * u) * pi); quadros.poe(p, .5 + 1.1 * u, ROSADO, u, HALO); quadros.poe(p, .3 + .4 * u, BRANCO, u * .8, HALO); for (let i = 0; i < 6; i++) { const w = (L.t * 1.8 + i / 6) % 1, g = i * 2.4 + L.t, r = .9 * (1 - w); quadros.poe(v(p.x + C(g) * r, p.y + S(g) * r, p.z), .16, ROSADO, w); }
  }
}

/* ---------- bocarra: anda por baixo da terra, brota perto e dá o bote. Se errar, a boca fica presa no chão ---------- */
class Bocarra extends Fera {
  constructor(...a) { super(...a); this.funda = 1; this.corAviso = ROSADO; }
  cerca(f) { super.cerca(this.estado === 'cava' ? 0 : f); }
  prepara() { const L = this.L; this.ficha = true; L.fichas++; this.poise = 0; this.vai('mira'); L.som.aviso(.85); L.ev('alerta', this); this.aviso = L.avisos.poe({ x: this.x, z: this.z, r: .88, dura: this.j.mira + .1 }); this.aponta(L.heroi); }
  aponta(H) { const l = this.dist(H) || 1, k = limite(l, 1.05, 1.75) / l; this.alvoX = this.x + (H.x - this.x) * k; this.alvoZ = this.z + (H.z - this.z) * k; this.aviso?.poe(this.alvoX, this.alvoZ); }
  /** fecha a boca no lugar do aviso */
  morde() {
    const L = this.L, x = this.alvoX, z = this.alvoZ, p = v(x, .2, z); this.solta(); L.som.mordida(); L.fx.poeira(v(x, 0, z), 1.3, 11); L.fx.lascas(p, 1, 14, [LAMA, rgb('#7fae3a'), ROSADO], .6); L.fx.anel(v(x, .04, z), .4, 2.8, .3, ROSADO); L.tremor = Math.max(L.tremor, .16); let r = 'nada';
    for (const h of L.herois) { const l = Math.hypot(h.x - x, h.z - z); if (l < .98 && h.y < .8) { const q = longeDe(this, h).d, s = h.leva(this.j.dano, { d: q, forca: 4.4, quem: this, corDoGolpe: ROSADO }); if (s === 'perfeito') return; if (s !== 'nada') r = s; } }
    if (r === 'dano') return this.descansa(.7); this.vai('tonto'); this.cravada = true; this.tTonto = r === 'bloqueio' ? 1.3 : 2; L.ev('cravou', this);
  }
  proprio(dt, H, d, olha) {
    const L = this.L, b = this.b, e = this.estado; if (e !== 'tonto') this.cravada = false; this.raio = this.cravada ? .95 : .42;
    if (e === 'surge') return this.brotaDoChao(dt, 1.95, .5);
    if (e === 'segue') {
      olha(.12); this.y = 0; this.espera -= dt; if (this.manso) return true; if (comum(this, H)) { this.espera = Math.max(this.espera, .7); if (H.ouro > 0 && d < 2.4 && this.te > .6) this.vai('cava'); return true; }
      if (podeAtacar(this, L, H) && d < 2.3) this.prepara(); else if (d > 2.45 && this.te > .45 && L.ativo && H.vida > 0) { this.vai('cava'); L.som.cava(); } return true;
    }
    if (e === 'cava') { // some na terra e corre por baixo até perto
      const t = this.te; if (t < .32) { this.y = -2 * Math.pow(t / .32, 2); if (t > .18) this.intocavel = true; } else { this.y = -2; const foge = H.ouro > 0, lado = Math.sign(this.x - H.x) || 1, [A, B] = L.limites; let tx = H.x + lado * (foge ? 5 : 1.55); if (tx < A + .6 || tx > B - .6) tx = H.x - lado * 1.55; const l = this.desliza_(dt, tx, limite(H.z, -1.8, 1.9), this.j.vel); if (Math.floor(t * 60) % 5 === 0) { L.fx.poeira(v(this.x, 0, this.z), .75, 5); L.fx.lascas(v(this.x, .05, this.z), .5, 4, [LAMA, rgb('#4d3a22')], .4); } if ((l < .95 || !foge && d > 1 && d < 2) && t > .55 || t > 2.3) { this.vai('brota'); this.ang = this.rumo(H); this.mx = this.mz = 0; respinga(L, this.x, this.z, 1, true); L.som.cava(); } }
      return true;
    }
    if (e === 'brota') { const u = limite(this.te / .3); this.y = -2 * (1 - solta(u)); if (u > .5) this.intocavel = false; if (this.te > .42) { this.vai('segue'); this.espera = 0; if (d < 2.7 && L.ativo && H.vida > 0 && !(H.ouro > 0) && !/^(caido|poder)$/.test(H.estado) && !this.ficha && (L.fichas < L.maxFichas || L.fichas === L.maxFichas && !L.inimigos.some(q => q !== this && q.tipo === 'bocarra' && q.estado === 'mira'))) this.prepara(); } return true; }
    if (e === 'mira') { const u = this.te / this.j.mira; this.y = 0; if (u < .62) { olha(.05); this.aponta(H); } else this.ang = this.rumo({ x: this.alvoX, z: this.alvoZ }); if (u >= 1) { this.vai('ataca'); L.som.vento(.7); } return true; }
    if (e === 'ataca') { if (this.te > .12) this.morde(); return true; }
    if (e === 'tonto' && this.cravada) { if (this.te > this.tTonto) { this.vai('recupera'); this.tRec = .35; this.poise = 0; L.fx.poeira(v(this.x + S(this.ang) * 1.3, 0, this.z + C(this.ang) * 1.3), 1, 8); L.som.pula(.6); } return true; }
    if (e === 'voa' || this.y < 0) this.y = Math.max(0, this.y); return false;
  }
  /** a raiz segura: golpe que lança só entorta */
  leva(dano, o) { this.duro = this.estado === 'mira' || this.estado === 'ataca'; if (this.cravada) { const c = this.te, t = this.tTonto, r = super.leva(dano * 1.2, { ...o, lanca: false }); if (r === 'dano' && !(o.prende > 0)) { this.vai('tonto'); this.te = c; this.tTonto = t; this.cravada = true; } return r; } return super.leva(dano, { ...o, lanca: false }); }
  posa() { const e = this.estado; if (e === 'ataca') return ['morde', this.te / .2]; if (e === 'recupera') return ['', 0]; if (e === 'cava') return ['cava', limite(this.te / .3)]; if (e === 'brota' || e === 'surge') return ['brota', limite(this.te / .45)]; if (this.cravada) return ['cravada', this.te / this.tTonto]; return super.posa(); }
  desenha() { super.desenha(); if (this.estado === 'cava' && this.te > .3) { const { quadros } = this.L.fx; quadros.poe(v(this.x, .04, this.z), 1.5 + .2 * S(this.L.t * 15), ROSADO, .8, ANEL + 10); } }
}
Object.assign(CLASSE, { gosma: Gosma, gosminha: Gosma, cascudo: Cascudo, olhudo: Olhudo, bocarra: Bocarra });

/* ---------- pedras que o ogro joga ---------- */
class Pedradas {
  constructor(L) { this.L = L; this.l = []; this.g = pedra(9, { musgo: .5, detalhe: 2 }); this.mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .85 }); this.m = Array.from({ length: 6 }, () => { const o = new THREE.Mesh(this.g, this.mat); o.castShadow = true; o.renderOrder = 6; o.visible = false; L.cena.add(o); return o; }); }
  joga(x0, y0, z0, x, z, T, dano, quem, r = 1.15) { const L = this.L, [a, b] = L.limites; if (this.l.length > 5) return; x = limite(x, a + .5, b - .5); z = limite(z, -1.9, 2.05); L.avisos.poe({ x, z, r, dura: T }); this.l.push({ x0, y0, z0, x, z, T, dano, quem, r, t: 0, g: acaso() * 6 }); }
  passo(dt) { const L = this.L; for (const q of this.l) { q.t += dt; if (q.t < q.T || q.foi) continue; q.foi = true; const p = v(q.x, .25, q.z); L.fx.impacto(p, 1.8, OURO); L.fx.anel(v(q.x, .04, q.z), .4, 3.6, .4, LAMA); L.fx.poeira(v(q.x, 0, q.z), 1.7, 13); L.fx.lascas(p, 1.5, 26, [rgb('#8d9290'), rgb('#4f5358'), rgb('#a9c94a')]); L.som.pedra(1.1); L.tremor = Math.max(L.tremor, .28); for (const h of L.herois) { const { l, d } = longeDe(q, h); if (l < q.r + .1) h.leva(q.dano, { d, forca: 4.6, derruba: true, noAr: true, quem: null, corDoGolpe: OURO }); } for (const b of [...L.inimigos]) if (b.boneco && !b.morto && !b.intocavel && Math.hypot(b.x - q.x, b.z - q.z) < q.r) b.leva(26, { d: { x: Math.sign(b.x - q.x) || 1, z: 0 }, forca: 5, lanca: true, ponto: v(b.x, 1, b.z), i: 2, tipo: 'amigo' }); L.bombas?.esbarra(q.x, q.z, q.r); } this.l = this.l.filter(q => !q.foi); }
  desenha() { this.m.forEach((o, i) => { const q = this.l[i]; o.visible = !!q; if (!q) return; const u = q.t / q.T; o.position.set(mix(q.x0, q.x, u), mix(q.y0, .3, u) + 3.1 * 4 * u * (1 - u) * .8, mix(q.z0, q.z, u)); o.rotation.set(q.g + q.t * 7, q.g, q.t * 5); o.scale.setScalar(.44); }); }
  ensaia(vai, x, z) { this.m.forEach(o => { o.visible = vai; o.position.set(x, .5, z); o.scale.setScalar(.4); }); } limpa() { this.l = []; for (const o of this.m) o.visible = false; } fim() { for (const o of this.m) o.removeFromParent(); this.g.dispose(); this.mat.dispose(); }
}

/* ---------- poças de veneno: queimam o pé de quem fica dentro ---------- */
class Pocas {
  constructor(L) { this.L = L; this.l = []; this.gotas = []; }
  /** um cuspe que faz a curva no ar e vira poça */
  cospe(x0, y0, z0, x, z, T = .62) { const L = this.L, [a, b] = L.limites; x = limite(x, a + .5, b - .5); z = limite(z, -1.8, 1.95); this.gotas.push({ x0, y0, z0, x, z, T, t: 0 }); L.avisos.poe({ x, z, r: .95, dura: T, cor: [.6, 1, .1] }); }
  passo(dt) {
    const L = this.L; for (const q of this.gotas) { q.t += dt; if (q.t < q.T) continue; q.foi = true; const p = v(q.x, .15, q.z); L.fx.lascas(p, 1.1, 18, [VENENO, LIMO, rgb('#4f9a1c')], .7); L.fx.nuvem(p, .8, 10, 0, .7, .5); L.fx.anel(v(q.x, .04, q.z), .3, 2.6, .35, VENENO); L.som.gosma(.8); L.som.veneno(); for (const h of L.herois) { const { l, d } = longeDe(q, h); if (l < .95 && h.y < 1) h.leva(10, { d, forca: 2.5, quem: null, corDoGolpe: VENENO }); } this.l.push({ x: q.x, z: q.z, r: .92, t: 0, p: .5, s: acaso() * 90 }); }
    this.gotas = this.gotas.filter(q => !q.foi);
    for (const q of this.l) { q.t += dt; q.p -= dt; if (q.p <= 0 && q.t < 4.4) for (const h of L.herois) { const { l, d } = longeDe(q, h); if (l < q.r - .1 && h.y < .15) { q.p = .8; h.leva(4, { d: { x: d.x * .4, z: d.z * .4 }, forca: 1.2, segue: true, semDefesa: true, quem: null, corDoGolpe: VENENO }); } } } this.l = this.l.filter(q => q.t < 5);
  }
  desenha() {
    const { quadros, fumos, riscos } = this.L.fx, t = this.L.t; for (const q of this.gotas) { const pos = w => v(mix(q.x0, q.x, w), mix(q.y0, .1, w) + 1.5 * 4 * w * (1 - w), mix(q.z0, q.z, w)), u = q.t / q.T, p = pos(u); quadros.poe(p, .9, VENENO, 1); quadros.poe(p, .42, BRANCO, .9); for (let i = 1; i < 7; i++) { const w = pos(Math.max(0, u - i * .035)); fumos.poe(w.x, w.y, w.z, .34 - .035 * i, i / 8, i + Math.floor(t * 20), 0, .9); } }
    for (const q of this.l) { const k = suave(0, .15, q.t) * suave(5, 4.3, q.t), p = v(q.x, .035, q.z); quadros.poe(p, 2.5 * k, VENENO, .75 * k, HALO + 10); quadros.poe(p, 1.95 * k, LIMO, .6 * k, ANEL + 10); for (let i = 0; i < 6; i++) { const w = t * .9 + sorte(q.s + i), n = Math.floor(w), f = w - n, a = TAU * sorte(q.s + i * 3 + n), r = .75 * sorte(q.s + i * 5 + n), o = v(q.x + C(a) * r, .06 + .35 * f, q.z + S(a) * r); quadros.poe(o, (.12 + .16 * sorte(i + n)) * S(Math.PI * f) * k * 1.6, VENENO, .9, ANEL); } }
  }
  limpa() { this.l = []; this.gotas = []; } fim() {}
}

/* ---------- cogumelo-bomba: um golpe acende; um instante depois ele estoura e leva os monstros ---------- */
class Bombas {
  constructor(L) {
    this.L = L; this.l = []; const t = new THREE.Color(), pe = torno([[0, 0], [.2, 0], [.17, .12], [.12, .34], [.16, .5], [0, .5]], 14), ch = torno([[0, .92], [.18, .89], [.36, .78], [.47, .6], [.46, .5], [.36, .47], [.12, .5], [0, .5]], 20), g = [peca(pe, (x, y) => t.set('#c9a37a').lerp(cor('#fff2da'), y * 1.6)), peca(ch, (x, y, z, nx, ny) => t.set('#8a1420').lerp(cor('#ff5a3a'), limite(.4 + .6 * ny)))];
    for (const [a, y, r, e] of [[.4, .82, .24, .09], [1.7, .74, .37, .075], [2.8, .84, .2, .06], [3.6, .7, .42, .085], [4.7, .8, .28, .07], [5.6, .68, .43, .06]]) g.push(peca(new THREE.SphereGeometry(e, 10, 7), '#fff3dc', { p: [C(a) * r, y, S(a) * r], e: [1, .55, 1] })); this.g = junta(g); this.m = Array.from({ length: 5 }, () => { const mt = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .4, envMapIntensity: 1.2, emissive: '#ff5a1c', emissiveIntensity: 0 }), o = new THREE.Mesh(this.g, mt); o.castShadow = o.receiveShadow = true; o.visible = false; L.cena.add(o); return o; });
  }
  poe(lista) { const L = this.L; L.vasos = L.vasos.filter(q => !q.bomba); for (const o of this.m) o.visible = false; this.l = lista.map(([x, z], i) => { const q = { x, z, raio: .5, m: this.m[i], t: 0, k: 0, bomba: true, quebrado: false }; q.aoBater = () => this.acende(q); q.m.position.set(x, 0, z); q.m.visible = true; L.vasos.push(q); return q; }); }
  acende(q) { if (q.t || q.k < .9) return; q.t = 1e-4; const L = this.L; L.som.zumbe(.75); L.som.tin(); L.avisos.poe({ x: q.x, z: q.z, r: 2.2, dura: .85, cor: [1, .5, .1] }); }
  esbarra(x, z, r) { for (const q of this.l) if (Math.hypot(q.x - x, q.z - z) < r + .3) this.acende(q); }
  passo(dt) {
    const L = this.L; for (const q of this.l) { if (!q.t) { q.k = Math.min(1, q.k + dt * (q.k < .05 ? .012 : 2.2)); continue; } q.t += dt; if (q.t < .85) continue; q.t = 0; q.k = 0; const p = v(q.x, .7, q.z); let n = 0; L.fx.impacto(p, 3, rgb('#ff9a3a'), null, BRANCO); L.fx.anel(v(q.x, .04, q.z), .5, 6.4, .5, rgb('#ff9a3a')); L.fx.nuvem(p, 1.5, 22, 2, .7, 1); L.fx.lascas(p, 2, 34, [rgb('#ff5a3a'), rgb('#fff3dc'), OURO]); L.fx.poeira(v(q.x, 0, q.z), 2.2, 16); L.som.explode(.9); L.tremor = Math.max(L.tremor, .4); L.congela = Math.max(L.congela, .06);
      for (const b of [...L.inimigos]) { const l = Math.hypot(b.x - q.x, b.z - q.z) || 1; if (b.morto || b.intocavel || l > 2.3 + b.raio) continue; n++; b.leva(b.rival || b.cabeca ? 60 : 46, { d: { x: (b.x - q.x) / l, z: (b.z - q.z) / l }, forca: 7, lanca: true, ponto: v(b.x, 1 + b.y, b.z), i: 2, tipo: 'bomba' }); if (!b.morto && b.duro) b.atordoa(1.8); } for (const h of L.herois) { const { l, d } = longeDe(q, h); if (l < 2.1) h.leva(10, { d, forca: 5, derruba: true, quem: null, corDoGolpe: OURO }); } for (const o of this.l) if (o !== q && !o.t && Math.hypot(o.x - q.x, o.z - q.z) < 2.6) this.acende(o); L.ev('bomba', { p: v(q.x, 1.8, q.z), n }); }
  }
  desenha() { const t = this.L.t, { quadros } = this.L.fx; for (const q of this.l) { const u = q.t / .85, k = solta(q.k), pul = q.t ? 1 + .35 * u + .08 * S(t * 50 * (1 + u)) : 1 + .03 * S(t * 2.4 + q.x); q.m.scale.set(1.1 * k * pul, 1.1 * k * (q.t ? pul * .95 : 2 - pul), 1.1 * k * pul); q.m.material.emissiveIntensity = q.t ? .3 + 1.2 * u * (.5 + .5 * S(t * 40)) : .12 + .05 * S(t * 3 + q.x); if (k > .5) quadros.poe(v(q.x, .75, q.z), 1.5 + u, rgb('#ff8a3a'), .28 + .6 * u); } }
  ensaia(vai, x, z) { this.m.forEach((o, i) => { o.visible = vai; o.position.set(x - 1 + i * .5, 0, z); o.scale.setScalar(1); }); } limpa() { this.poe([]); } fim() { for (const o of this.m) { o.removeFromParent(); o.material.dispose(); } this.g.dispose(); }
}
/** quem nasce no meio da luta entra na lista no passo seguinte */
class Nascidos { constructor(L) { this.L = L; L.nascem = []; } passo() { const L = this.L; if (L.nascem?.length) L.inimigos.push(...L.nascem.splice(0)); } desenha() {} limpa() { for (const b of this.L.nascem || []) b.fim(); this.L.nascem = []; } fim() { this.L.nascem = this.L.restos = this.L.pedradas = this.L.pocas = this.L.bombas = null; } }
const doBrejo = L => [L.restos = new Restos(L), L.pedradas = new Pedradas(L), L.pocas = new Pocas(L), L.bombas = new Bombas(L)];
DE_FORA.perigos.pantano = (L, mundo) => { L.brejo = mundo; return [new Nascidos(L), ...doBrejo(L)]; };
{ const antes = DE_FORA.perigos.torre; DE_FORA.perigos.torre = (L, mundo) => { L.brejo = null; const l = antes(L, mundo); return [new Nascidos(L), ...l, ...doBrejo(L)]; }; }

/* ---------- o que os dois chefões têm em comum ---------- */
class Chefao extends Ente {
  constructor(L, R, corpo, poder, gp, x, z) { super(L, x, z); Object.assign(this, { id: R.id, r: R, corpo, poder, gp, vida: R.vida, vidaMax: R.vida, alto: R.alto, k: R.alto / 1.78, rival: true, cor: rgb(R.cores[1]), miolo: rgb(R.cores[0]), ang: -Math.PI / 2, angV: -Math.PI / 2, intocavel: true, espera: 1, furia: false, tp: null, gelo: 0, cinza: 0, fogo: null, veneno: null, estado: 'fora', mostraVida: 0, tMorto: 0, mx: 0, mz: 0, esc: {} }); corpo.grupo.visible = false; corpo.brasa = 0; corpo.encolhe = 1; }
  vira() { return this.ang; } larga() { if (this.aviso) this.aviso.vida = Math.min(this.aviso.vida, 0); this.aviso = null; } solta() { this.larga(); }
  acabou_(ponto) { const L = this.L; this.acabado = true; this.vida = 0; this.larga(); this.intocavel = true; this.gelo = this.preso = 0; this.fogo = this.veneno = null; this.vai('acabado'); L.fx.impacto(ponto, 2.4, this.cor); for (const b of [...L.inimigos]) if (b.boneco && !b.morto && b.estado !== 'espera') { b.intocavel = false; b.morre({ x: Math.sign(b.x - this.x) || 1, z: 0 }, true); } else if (b.boneco) { b.fim(); } L.pocas?.limpa(); L.pedradas?.limpa(); L.ev('acabou', this); }
  confere() { if (!this.furia && this.vida < this.vidaMax * .5 && this.vida > 0) { this.furia = true; this.L.ev('furia', this); } }
}

/* ---------- ogro do brejo ---------- */
export class CorpoDeOgro extends Bicho {
  constructor(cena) { super(cena, 'ogro'); Object.assign(this.u, { some: { value: 0 }, sombra: { value: 0 }, brilho: { value: 0 } }); this.vivo_ = 0; const eu = this; this.vivo = { bate(x, z, f = 1) { eu.empurra(x, z, 3.2 * f); }, pousa() {}, varia() {}, quieto() { eu.t = 0; } }; this.treme = 0; this.mov = ''; this.ritmo = 1; }
  toca(m) { if (/hit|recuo/.test(m)) this.vE -= 2; } segue() {} vira() {}
}
class Ogro extends Chefao {
  constructor(...a) { super(...a); this.raio = .78; this.peso = 9; this.poise = 0; this.vez = 0; this.jab = 0; }
  entra() { this.corpo.grupo.visible = true; this.y = 8; this.vai('entra'); this.L.som.lanca(); } comeca() { this.intocavel = false; this.vai('pensa'); this.espera = .7; }
  atordoa(t) { if (this.morto || this.acabado) return; this.larga(); this.vai('tonto'); this.tTonto = t; this.poise = 0; this.y = 0; }
  frente(d) { return { x: this.x + S(this.ang) * d, z: this.z + C(this.ang) * d }; }
  volta(t) { this.larga(); this.vai('pensa'); this.espera = t * this.L.calma * (this.furia ? .65 : 1); this.mx = this.mz = 0; }
  arma(golpe, T) { const L = this.L; this.vai(golpe); this.T = T; L.som.rugido(golpe === 'arma' ? .9 : 1.2); L.ev('alerta', this); L.fx.brilho(v(this.x + S(this.ang) * .5, 2.2, this.z + .3), 2, .32, this.cor, 1, ESTRELA); }
  escolhe(d) {
    const L = this.L, r = acaso(), q = this.antes; if (d <= 3.3 && ++this.vez % 3 === 2) return this.recuar(); let g = d > 3.3 ? (this.furia && r < .45 ? 'salto' : 'pega') : r < .6 ? 'arma' : 'armaVarre'; if (g === q && g !== 'arma') g = d > 3.3 ? 'arma' : 'arma'; this.antes = g;
    if (g === 'arma') { this.dupla = this.furia && acaso() < .6; this.arma('arma', this.furia ? .72 : .88); const p = this.frente(1.85); this.aviso = L.avisos.poe({ x: p.x, z: p.z, r: 1.35, dura: this.T + .1 }); }
    if (g === 'armaVarre') { this.arma('armaVarre', this.furia ? .5 : .62); this.aviso = L.avisos.poe({ x: this.x, z: this.z, r: 2.45, dura: this.T + .08 }); }
    if (g === 'pega') this.arma('pega', .95); if (g === 'salto') { this.arma('agacha', .5); const H = L.heroi; this.alvoX = H.x; this.alvoZ = H.z; }
  }
  /** pula para longe e arranca uma pedra do chão */
  recuar() { const L = this.L, H = L.heroi, [A, B] = L.limites, lado = Math.sign(this.x - H.x) || 1, cabe = lado > 0 ? B - 1 - H.x : H.x - A - 1, s = cabe > 3.7 ? lado : -lado; this.larga(); this.vai('recua'); this.x0 = this.x; this.z0 = this.z; this.alvoX = limite(H.x + s * 4.9, A + 1, B - 1); this.alvoZ = limite(H.z, -1.2, 1.2); this.mx = this.mz = 0; this.antes = 'pega'; L.fx.poeira(v(this.x, 0, this.z), 1.8, 12); L.som.salta(false); L.som.rugido(1.3); }
  /** a pancada do porrete: quem está embaixo cai; a onda corre pelo chão e quem pula escapa */
  pancada(x, z, r, dano) { const L = this.L, p = v(x, .1, z); L.fx.impacto(p, 2.6, OURO); L.fx.anel(v(x, .04, z), .6, 8, .55, this.cor); L.fx.anel(v(x, .04, z), .4, 5, .4, OURO, .8); L.fx.poeira(v(x, 0, z), 3, 22); L.fx.lascas(p, 1.7, 34, [LAMA, rgb('#4d3a22'), rgb('#8fbf3a')]); L.som.explode(1); L.som.pedra(1.2); L.tremor = .55; L.congela = Math.max(L.congela, .05); this.ondas = [{ x, z, t: 0, foi: new Set() }]; for (const h of L.herois) { const { l, d } = longeDe({ x, z }, h); if (l < r + .1 && h.y < 1.2) { this.ondas[0].foi.add(h); if (h.leva(dano, { d, forca: 6, derruba: true, quem: this, corDoGolpe: OURO }) === 'perfeito') return true; } } L.bombas?.esbarra(x, z, r); return false; }
  passoOndas(dt) { if (!this.ondas?.length) return; const L = this.L; for (const o of this.ondas) { o.t += dt; const R = .6 + 8.6 * o.t; for (const h of L.herois) { if (o.foi.has(h)) continue; const { l, d } = longeDe(o, h); if (l > R || R > 3.9) continue; o.foi.add(h); if (h.y < .22) h.leva(9, { d, forca: 3.4, quem: null, corDoGolpe: this.cor }); else L.ev('desvio'); } } this.ondas = this.ondas.filter(o => o.t < .5); }
  passo(dt) {
    const L = this.L, H = L.heroi, b = this.corpo, d = this.dist(H), vivo = L.ativo && H.vida > 0; this.te += dt; this.passoOndas(dt); if (this.preso > 0) { this.preso -= dt; this.desliza(dt); this.cerca(.2); return; } this.jab = Math.max(0, this.jab - dt * 3); const olha = (k = .1) => { this.ang += giro(this.rumo(H) - this.ang) * (1 - Math.pow(.5, dt / k)); };
    switch (this.estado) {
      case 'entra': { const u = limite(this.te / .5); this.y = 8 * (1 - u * u); if (u >= 1 && !this.pousou) { this.pousou = true; this.y = 0; b.vE -= 8; L.fx.anel(v(this.x, .04, this.z), .6, 9, .6, this.cor); respinga(L, this.x, this.z, 2, true); L.fx.poeira(v(this.x, 0, this.z), 3, 24); L.tremor = .6; L.som.explode(1); L.som.pedra(1.2); } break; }
      case 'pose': if (!this.urrou && this.te > .15) { this.urrou = true; L.som.rugido(.7); L.tremor = .3; } break;
      case 'furioso': if (!this.urrou && this.te > .1) { this.urrou = true; L.som.rugido(.65); L.tremor = .4; if (!L.brejo || true) for (const s of [-1, 1]) { const q = fazBoneco(L, 'gosminha', limite(this.x + s * 2.6, L.limites[0] + .7, L.limites[1] - .7), s * .9, {}); q.vida = q.vidaMax = q.vida * L.vidaMais; (L.nascem ??= []).push(q); } } if (this.te > 1.4) this.volta(.2); break;
      case 'pensa': {
        olha(.13); this.espera -= dt; if (!vivo) { this.mx = this.mz = 0; break; } const lado = Math.sign(this.x - H.x) || 1, vel = this.furia ? 2.2 : 1.55, pode = this.espera <= 0 && H.estado !== 'caido' && H.estado !== 'poder', D = pode ? 1.9 : 2.7, tx = limite(H.x + lado * D, L.limites[0] + .9, L.limites[1] - .9), dx = tx - this.x, dz = H.z * .8 - this.z, l = Math.hypot(dx, dz), q = l > .12 ? vel * Math.min(1, l / .5) / l : 0; this.mx = segue(this.mx, dx * q, .14, dt); this.mz = segue(this.mz, dz * q, .14, dt); this.x += this.mx * dt; this.z += this.mz * dt;
        if (pode && (d < 2.75 && Math.abs(this.z - H.z) < 1.1 || this.te > 1.7)) this.escolhe(d); break;
      }
      case 'arma': { const u = this.te / this.T; if (u < .7) olha(.09); const p = this.frente(1.85); this.aviso?.poe(p.x, p.z); if (u >= 1) { this.vai('desce'); L.som.vento(.4); } break; }
      case 'desce': if (this.te > .1 && !this.bateu) { this.bateu = true; this.larga(); const p = this.frente(1.85); if (this.pancada(p.x, p.z, 1.35, 20)) { this.bateu = false; break; } } if (this.te > .24) { this.bateu = false; if (this.dupla) { this.dupla = false; this.vai('arma'); this.T = .52; const p = this.frente(1.85); this.aviso = L.avisos.poe({ x: p.x, z: p.z, r: 1.35, dura: this.T + .1 }); L.som.rugido(1.1); } else { this.vai('cravado'); this.tCravado = this.furia ? 1.6 : 2; L.ev('cravou', this); } } break;
      case 'cravado': if (this.te > this.tCravado) { L.fx.poeira(v(this.frente(1.85).x, 0, this.frente(1.85).z), 1.4, 10); L.som.pula(.4); this.volta(ac(.5, 1)); } break;
      case 'armaVarre': { const u = this.te / this.T; if (u < .75) olha(.09); this.aviso?.poe(this.x, this.z); if (u >= 1) { this.vai('varre'); this.foi = new Set(); L.som.vento(.45); L.som.corte(); } break; }
      case 'varre': { const u = this.te / .34; if (u > .12 && u < .8) for (const h of L.herois) { if (this.foi.has(h)) continue; const { l, d: q } = longeDe(this, h); if (l < 2.55 && h.y < 1.05 && Math.abs(giro(this.rumo(h) - this.ang)) < 2.1) { this.foi.add(h); this.larga(); if (h.leva(15, { d: { x: q.x * .8 - q.z * .5, z: q.z * .6 }, forca: 6, derruba: true, quem: this, corDoGolpe: OURO }) === 'perfeito') return; } } if (u >= 1) { this.larga(); this.vai('folga'); this.tFolga = .75; } break; }
      case 'folga': if (this.te > this.tFolga) this.volta(ac(.3, .8)); break;
      case 'pega': olha(.12); if (this.te > .42 && !this.pegou) { this.pegou = true; respinga(L, this.x + S(this.ang) * .8, this.z + C(this.ang) * .8, 1, true); L.som.pedra(.7); } if (this.te > this.T) { this.pegou = false; this.vai('joga'); this.jogou = 0; } break;
      case 'joga': { const n = this.furia ? 3 : 1; olha(.1); if (this.jogou < n && this.te > .09 + this.jogou * .1) { const i = this.jogou++, o = this.frente(.7); L.pedradas.joga(o.x, 2.4, o.z, H.x + H.mx * .25 + (i ? (i % 2 ? 1.7 : -1.7) : 0), H.z + (i ? ac(-1, 1) : 0), .78 + .14 * i, 15, this); L.som.lanca(); } if (this.te > .75) this.volta(ac(.3, .9)); break; }
      case 'agacha': { const u = this.te / this.T; if (u < .7) { this.alvoX = limite(H.x, L.limites[0] + .9, L.limites[1] - .9); this.alvoZ = H.z; } olha(.08); if (u >= 1) { this.vai('salto'); this.x0 = this.x; this.z0 = this.z; L.avisos.poe({ x: this.alvoX, z: this.alvoZ, r: 1.7, dura: .72 }); L.fx.poeira(v(this.x, 0, this.z), 2, 14); L.som.salta(false); } break; }
      case 'salto': { const u = limite(this.te / .72); this.y = 3.3 * 4 * u * (1 - u); this.x = mix(this.x0, this.alvoX, u); this.z = mix(this.z0, this.alvoZ, u); if (u >= 1) { this.y = 0; b.vE -= 9; const pf = this.pancada(this.x, this.z, 1.65, 18); if (pf) return; this.vai('folga'); this.tFolga = 1.25; } break; }
      case 'recua': { const u = limite(this.te / .5); this.y = 1.7 * 4 * u * (1 - u); this.x = mix(this.x0, this.alvoX, u); this.z = mix(this.z0, this.alvoZ, u); olha(.1); if (u >= 1) { this.y = 0; b.vE -= 6; L.fx.poeira(v(this.x, 0, this.z), 2.2, 14); L.tremor = Math.max(L.tremor, .3); L.som.pedra(.9); this.arma('pega', .95); } break; }
      case 'dor': if (this.te > .35) this.volta(.2); break;
      case 'tonto': if (this.te > this.tTonto) this.volta(.3); break;
      case 'caido': this.vy -= 15 * dt; this.y = Math.max(0, this.y + this.vy * dt); if (this.te > .62 && !this.tombou) { this.tombou = true; L.tremor = .7; L.som.explode(1); L.som.pedra(1.3); respinga(L, this.x, this.z, 2.2, true); L.fx.poeira(v(this.x, 0, this.z), 3.4, 26); } break;
    }
    this.desliza(dt); if (!/fora|entra|salto|recua|acabado|caido/.test(this.estado)) this.cerca(.2);
  }
  tomba(d, ponto) { const L = this.L; this.quem = L.heroi; if (L.finaliza && !this.acabado) return this.acabou_(ponto); this.vai('caido'); this.morto = true; this.intocavel = true; this.dTomba = Math.sign(d.x) || 1; this.vy = 3.2; this.vx = d.x * 4; L.fx.impacto(ponto, 2.6, this.cor); L.fx.raios(ponto, 3.4, 46, this.miolo, .55, .07); L.ev('caiuRival', this); }
  leva(dano, { d, forca = 3, ponto, prende = 0, poder = false, i = 0, tipo = 'golpe', fator = 1, forte = false }) {
    const L = this.L, b = this.corpo, e = this.estado; if (this.morto || this.vida <= 0) return 'nada'; if (this.gelo > 0) dano *= L.quebraGelo(this); const aberto = e === 'tonto' || e === 'cravado'; if (aberto) dano *= 1.25; dano = Math.min(dano, this.vidaMax * .09); this.vida -= dano; b.clarao = 1; L.numero(ponto, Math.round(dano), forte ? 'certo' : i === 2 || poder || aberto ? 'forte' : ''); L.heroi.marca(dano, this, tipo, fator); L.fx.lascas(ponto, .8, 7, [rgb('#8dbb6c'), rgb('#e9ffd0')], .5, d); L.som.casco(.8); b.empurra(d.x, d.z, 1.5 + forca * .4); this.vx += d.x * forca * .1; this.jab = 1;
    if (this.vida <= 0) { this.tomba(d, ponto); return 'fim'; } this.confere(); if (this.estado !== e) return 'dano'; if (!aberto) { this.poise += dano; if (this.poise > 130 && !/salto|desce/.test(e) || prende) { this.atordoa(prende || 1.5); L.ev('tonteou', this); } } return 'dano';
  }
  /** metade da vida: urra e chama ajuda */
  desperta() { this.larga(); this.poise = 0; this.y = 0; this.urrou = false; this.vai('furioso'); }
  desenha(dt) {
    if (this.estado === 'fora') return; const L = this.L, H = L.heroi, b = this.corpo, e = this.estado, t = this.te; if (this.morto && !combinado()) this.tMorto += dt; b.ta = Math.min(b.ta, b.t); b.olhar = this.morto || e === 'tonto' ? null : v(H.x, H.y + 1.1, H.z); b.brasa = segue(b.brasa, this.furia && !this.morto ? .75 : /^arma/.test(e) ? .35 : 0, .1, dt); b.u.gelo.value = limite(this.gelo * 6);
    const g = { entra: ['ar', 0], pose: ['urra', t / 2.2], furioso: ['urra', t / 1.4], arma: ['arma', t / this.T], desce: ['desce', t / .2], cravado: ['preso', t / (this.tCravado || 1)], armaVarre: ['armaVarre', t / this.T], varre: ['varre', t / .34], folga: [t < .5 ? 'pousa' : '', t / .5], pega: ['pega', t / .95], joga: ['joga', t / .6], agacha: ['pousa', .3], salto: ['ar', 0], recua: ['ar', 0], tonto: ['tonto', 0], acabado: ['zonzo', 0], caido: ['morre', t] }[e] || (this.jab > .3 ? ['dor', 1 - this.jab] : ['', 0]); b.faz(...g); if (e === 'entra' && this.pousou) b.faz('pousa', limite((t - .5) / .5));
    if (e === 'caido') { const k = suave(0, .62, t), quica = t > .62 ? .06 * S(limite((t - .62) / .22) * Math.PI) : 0; b.tomba[0] = -(1.5 * k - quica) ; b.corpo.position.set(0, .32 * k, 0); b.encolhe = 1 - suave(2.3, 2.9, this.tMorto); } else { b.tomba[0] = 0; b.corpo.position.set(0, 0, 0); }
    b.aplica(this.x, this.y, this.z, this.ang); if (e === 'pega' && t > .45) { const p = b.osso('me'); L.pedradas.m[5].visible = true; L.pedradas.m[5].position.copy(p); L.pedradas.m[5].scale.setScalar(.44); } if (e === 'tonto' || e === 'acabado') L.estrelas(this.x, 2.75, this.z, .5); if (e === 'cravado') { const p = this.frente(1.85); L.fx.quadros.poe(v(p.x, .05, p.z), 1.7 + .15 * S(L.t * 8), OURO, .7, ANEL + 10); } if (this.furia && !this.morto) L.fx.quadros.poe(v(this.x, 1.3, this.z - .2), 4.4, rgb('#ff5a1c'), .16 + .06 * S(L.t * 7));
    if (b.anda > .3) { const n = Math.floor(b.fase / Math.PI); if (n !== this.pisou) { this.pisou = n; L.fx.poeira(v(this.x, 0, this.z), .9, 7); L.som.pisa(1); } }
  }
  fim() { this.larga(); this.morto = true; this.corpo.grupo.visible = false; }
}

/* ---------- a hidra: três cabeças que saem da água ---------- */
const TINTAS = [null, [1.5, .95, .55], [.95, .8, 1.7]], X0 = [-4.1, 0, 4.1];
export class CorpoDaHidra {
  constructor(cena) { this.p = TINTAS.map(t => new Pescoco(cena, t)); this.grupo = new THREE.Group(); this.grupo.renderOrder = 6; for (const q of this.p) this.grupo.add(q.grupo); cena.add(this.grupo); this.clarao = 0; this.u = { some: { value: 0 }, gelo: { value: 0 }, sombra: { value: 0 }, brilho: { value: 0 } }; this.vivo = { bate() {}, pousa() {}, varia() {}, quieto() {} }; this.mov = ''; this.ritmo = 1; }
  passo(dt) { for (const q of this.p) q.passo(dt); } toca() {} segue() {} vira() {}
}
class Cabeca extends Ente {
  constructor(hidra, i, vida) { super(hidra.L, hidra.meio + X0[i], -2); Object.assign(this, { hidra, i, vida, vidaMax: vida, cabeca: true, b: hidra.corpo.p[i], alto: 1.15, raio: .62, peso: 80, y: 2.4, intocavel: true, estado: 'alto', mostraVida: 0, hx: hidra.meio + X0[i], hy: 2.6, hz: -2, fogo: null, veneno: null, gelo: 0, cinza: 0, casa: hidra.meio + X0[i], boca: .1, lado: 1, fila: 0, aponta: { x: 0, z: 1, y: -.2 }, rx: hidra.meio + X0[i], tipo: 'hidra', quem: null }); }
  solta() { if (this.aviso) this.aviso.vida = Math.min(this.aviso.vida, 0); this.aviso = null; } larga() { this.solta(); }
  atordoa(t) { if (this.morto || this.estado === 'alto') return; this.solta(); this.deita(Math.max(t, 2.4)); }
  /** a cabeça no chão, ao alcance dos golpes */
  deita(t) { this.vai('chao'); this.tChao = t; this.intocavel = false; this.y = 0; this.x = this.hx; this.z = this.hz; }
  leva(dano, { d, ponto, poder = false, i = 0, tipo = 'golpe', fator = 1, forte = false }) {
    const L = this.L; if (this.morto || this.vida <= 0) return 'nada'; if (this.gelo > 0) dano *= L.quebraGelo(this); if (this.estado === 'chao') dano *= 1.1; dano = Math.min(dano, this.vidaMax * .34); this.vida -= dano; this.mostraVida = 3; this.b.bate(d.x, d.z, .6 + .3 * i); L.numero(ponto, Math.round(dano), forte ? 'certo' : i === 2 || poder ? 'forte' : ''); L.heroi.marca(dano, this, tipo, fator); L.fx.lascas(ponto, .8, 8, [rgb('#2fd0b0'), rgb('#fff0c0')], .5, d); L.som.casco(1.1); this.hidra.soma(); if (this.vida <= 0) { this.morre(d); return 'fim'; } return 'dano';
  }
  morre(d) { if (this.foiSe) return; this.foiSe = true; this.vida = 0; this.solta(); this.hidra.perdeu(this, d); }
  passo(dt) {
    const L = this.L, h = this.hidra, H = L.heroi, F = h.rapida; this.te += dt; this.mostraVida = Math.max(0, this.mostraVida - dt); if (this.preso > 0) { this.preso -= dt; if (this.preso <= 0) this.sobe(); return; } const e = this.estado, t = this.te, vai = (x, y, z, m) => { this.hx = segue(this.hx, x, m, dt); this.hy = segue(this.hy, y, m, dt); this.hz = segue(this.hz, z, m, dt); }, olha = (x, y, z, m = .08) => { const l = Math.hypot(x - this.hx, y - this.hy, z - this.hz) || 1, a = this.aponta; a.x = segue(a.x, (x - this.hx) / l, m, dt); a.y = segue(a.y, (y - this.hy) / l, m, dt); a.z = segue(a.z, (z - this.hz) / l, m, dt); }, abre = (k, m = .06) => { this.boca = segue(this.boca, k, m, dt); }; const [A, B] = L.limites;
    if (e === 'alto') { const f = L.t * 1.1 + this.i * 2.1, perto = limite(H.x - this.casa, -1.3, 1.3); vai(this.casa + perto + .3 * S(f), 2.75 + .2 * S(f * 1.3), -1.75 + .22 * C(f), .22); olha(H.x, H.y + 1, H.z, .12); abre(.14 + .08 * S(f * 1.7)); }
    if (e === 'urra') { vai(this.casa + .3 * S(t * 9), 3.2, -1.9, .12); olha(this.casa, 3.4, 3, .1); abre(1.05); if (t > this.T) this.vai('alto'); }
    if (e === 'avisa') { const u = t / this.T; if (u < .7) { this.alvoX = limite(H.x + H.mx * .1, A + .8, B - .8); this.alvoZ = limite(H.z, -1.7, 1.8); this.aviso?.poe(this.alvoX, this.alvoZ); } vai(mix(this.casa, this.alvoX, .75), 3.15 + .25 * u, -2.3 - .3 * u, .13); olha(this.alvoX, .4, this.alvoZ, .05); abre(.25 + .8 * u); if (u >= 1) { this.vai('desce'); this.de = [this.hx, this.hy, this.hz]; L.som.vento(.5); L.som.lanca(); } }
    if (e === 'desce') { const T = .17, u = limite(t / T), k = u * u; this.hx = mix(this.de[0], this.alvoX, k); this.hy = mix(this.de[1], .5, k); this.hz = mix(this.de[2], this.alvoZ, k); olha(this.alvoX, -.6, this.alvoZ + .5, .02); abre(u < .8 ? 1.15 : .2, .015); if (u >= 1) this.crava(); }
    if (e === 'mira') { const u = t / this.T; vai(this.casa + limite(H.x - this.casa, -2, 2) * .5, 2.35, -1.5 - .3 * u, .14); olha(H.x, .6, H.z, .05); abre(.2 + .75 * u); if (u >= 1) { this.vai('cospe'); this.n = 0; } }
    if (e === 'cospe') { olha(H.x, .6, H.z, .06); vai(this.hx, 2.3 + .12 * S(t * 24), -1.5, .1); abre(1); const N = F ? 5 : 3; if (this.n < N && t > this.n * .26) { const i = this.n++, a = this.aponta; L.pocas.cospe(this.hx + a.x * .7, this.hy + a.y * .5, this.hz + a.z * .7, H.x + H.mx * .3 + (i ? ac(-1.5, 1.5) : 0), H.z + (i ? ac(-1.1, 1.1) : 0), .66); L.som.cuspe(); } if (this.n >= N && t > N * .26 + .3) { this.vai('cansa'); this.alvoX = limite(this.casa + limite(H.x - this.casa, -2.2, 2.2), A + 1, B - 1); } }
    if (e === 'cansa') { vai(this.alvoX, .5, -.75, .13); olha(this.alvoX, .1, 3, .1); abre(.5); if (t > .55) { L.fx.poeira(v(this.hx, 0, this.hz), 1.4, 10); L.som.cai(.9); this.deita(F ? 2.2 : 2.8); } }
    if (e === 'armaVarre') { const u = t / this.T, x = this.lado > 0 ? A + .7 : B - .7; if (u < .5) { this.alvoZ = limite(H.z, -1.5, 1.6); this.aviso?.poe(x, this.alvoZ, this.lado * Math.PI / 2); } vai(x, .62, this.alvoZ, .12); olha(x + this.lado * 4, .5, this.alvoZ, .07); abre(.3 + .4 * u); if (u >= 1) { this.vai('varre'); this.foi = new Set(); this.x0 = this.hx; L.som.vento(.4); L.som.agua(1); } }
    if (e === 'varre') { const T = F ? .85 : 1.02, u = limite(t / T), k = u * u * (3 - 2 * u), fim = this.lado > 0 ? B - .9 : A + .9; this.hx = mix(this.x0, fim, k); this.hz = this.alvoZ; this.hy = .55 + .05 * S(t * 30); olha(this.hx + this.lado * 4, .45, this.alvoZ, .04); abre(.55); if (Math.floor(t * 60) % 3 === 0) { L.fx.poeira(v(this.hx - this.lado * .4, 0, this.hz), .9, 5); L.fx.lascas(v(this.hx, .1, this.hz), .7, 4, [AGUA, LAMA], .4); }
      for (const q of L.herois) if (!this.foi.has(q) && Math.abs(q.x - this.hx) < .85 && Math.abs(q.z - this.hz) < .85) { if (q.y > .72) { this.foi.add(q); L.ev('desvio'); continue; } const r = q.leva(10, { d: { x: this.lado, z: .2 }, forca: 6, derruba: true, quem: this, corDoGolpe: AGUA }); if (r !== 'nada') this.foi.add(q); if (r === 'perfeito') return; } L.bombas?.esbarra(this.hx, this.hz, .8); if (u >= 1) { L.fx.impacto(v(this.hx + this.lado * .4, .5, this.hz), 1.8, OURO); L.tremor = Math.max(L.tremor, .3); L.som.pedra(1); this.deita(F ? 2.3 : 2.9); } }
    if (e === 'chao') { const p = suave(this.tChao - .5, this.tChao, t); vai(this.hx, .5 + .04 * S(t * 7) + .3 * p, this.hz, .06); olha(this.hx + this.aponta.x, .05 + .5 * p, this.hz + 2, .16); abre(.35 + .12 * S(t * 7)); this.x = this.hx; this.z = this.hz; if (t > this.tChao) { if (this.fila > 0 && !h.acabado) { this.fila--; this.bote(.55); } else this.sobe(); } }
    if (e === 'sobe' || e === 'dor') { vai(this.casa, 2.8, -1.8, .13); olha(H.x, 1, H.z, .12); abre(.2); if (t > .75) this.vai('alto'); }
    if (e === 'surge') { const u = limite((t - this.i * .3) / .7); vai(this.casa, mix(-1.6, 3.1, solta(u)), -2, .07); olha(this.casa, u < .6 ? 6 : 1.5, 3, .1); abre(u > .5 ? .9 : .1); if (u > 0 && !this.abriu) { this.abriu = true; respinga(L, this.casa, -3.3, 2.4); L.som.agua(1.3); L.tremor = Math.max(L.tremor, .35); } if (t > this.i * .3 + 1.1) this.vai('alto'); }
    if (e === 'acabada') { vai(this.hx, .55, this.hz, .1); olha(this.hx, .3, this.hz + 2, .2); abre(.6); }
    if (this.estado !== 'chao' && this.estado !== 'acabada') { this.intocavel = true; this.y = Math.max(1.4, this.hy - .4); this.x = this.hx; this.z = this.hz; } this.rx = segue(this.rx, mix(this.casa, this.hx, e === 'varre' || e === 'armaVarre' ? .85 : .72), .1, dt);
  }
  sobe() { this.intocavel = true; this.vai('sobe'); this.fila = 0; }
  bote(T) { const L = this.L, H = L.heroi; this.vai('avisa'); this.T = T; this.alvoX = H.x; this.alvoZ = H.z; L.som.sibila(); L.ev('alerta', this); this.aviso = L.avisos.poe({ x: H.x, z: H.z, r: 1.05, dura: T + .17 }); }
  ataca(g) { const L = this.L, H = L.heroi, F = this.hidra.rapida; if (g === 'morde') { this.fila = F && acaso() < .5 ? 1 : 0; return this.bote(F ? .8 : 1.02); } if (g === 'veneno') { this.vai('mira'); this.T = .7; L.som.sibila(); L.ev('alerta', this); return; } this.lado = H.x > (L.limites[0] + L.limites[1]) / 2 ? -1 : 1; if (acaso() < .3) this.lado *= -1; this.vai('armaVarre'); this.T = F ? .8 : 1; this.alvoZ = H.z; L.som.sibila(); L.ev('alerta', this); this.aviso = L.avisos.poe({ x: this.lado > 0 ? L.limites[0] : L.limites[1], z: H.z, r: .8, c: L.limites[1] - L.limites[0] - 1, ang: this.lado * Math.PI / 2, dura: this.T }); }
  /** a mordida chega ao chão */
  crava() {
    const L = this.L, p = v(this.hx, .2, this.hz); L.som.mordida(); L.som.explode(.6); L.fx.impacto(p, 1.9, AGUA); L.fx.anel(v(this.hx, .04, this.hz), .5, 5, .4, AGUA); L.fx.poeira(v(this.hx, 0, this.hz), 2, 14); L.fx.lascas(p, 1.4, 22, [LAMA, AGUA, rgb('#8fbf3a')]); L.tremor = Math.max(L.tremor, .34); L.bombas?.esbarra(this.hx, this.hz, 1); this.solta(); this.deita(this.fila ? .28 : this.hidra.rapida ? 2.2 : 2.7); 
    for (const h of L.herois) { const { l, d } = longeDe({ x: this.hx, z: this.hz }, h); if (l < 1.12 && h.y < 1.1) h.leva(11, { d, forca: 5.4, derruba: true, quem: this, corDoGolpe: AGUA }); }
  }
  desenha() {} fim() { this.solta(); this.morto = true; }
}
class Hidra extends Chefao {
  constructor(...a) { super(...a); const [A, B] = this.L.limites; this.meio = (A + B) / 2; this.x = this.meio; this.z = -1.2; this.y = -6; this.raio = .05; this.cs = []; this.mortas = []; this.prox = 1.4; }
  get rapida() { return this.cs.length < 2; }
  entra() { this.corpo.grupo.visible = true; this.vai('entra'); this.L.brejo?.agita?.(1); for (let i = 0; i < 3; i++) { const c = new Cabeca(this, i, this.vida / 3); c.vai('surge'); c.hy = -1.6; this.cs.push(c); } }
  comeca() { for (const c of this.cs) { c.vida = c.vidaMax = this.vidaMax / 3; c.vai('alto'); this.L.inimigos.push(c); } this.vai('luta'); this.prox = .8; }
  atordoa() {} soma() { this.vida = Math.max(0, this.cs.reduce((s, c) => s + Math.max(0, c.vida), 0)); } leva() { return 'nada'; }
  vai(e) { super.vai(e); if (e === 'pose') for (const c of this.cs) { c.vai('urra'); c.T = 1.7; } if (e === 'pose') { this.L.som.rugido(.8); this.L.som.sibila(); this.L.tremor = .35; } }
  passo(dt) {
    const L = this.L, H = L.heroi; this.te += dt; const e = this.estado; if (e !== 'luta') for (const c of this.cs) if (!L.inimigos.includes(c)) c.passo(dt); if (e === 'entra' && this.te > 1.5) this.pousou = true;
    for (const q of this.mortas) { q.t += dt; if (q.t > .5 && !q.foi) { q.foi = true; respinga(L, q.c.hx, -3.2, 2); L.som.agua(1.2); } }
    if (e !== 'luta') return; this.soma(); this.prox -= dt; const livres = this.cs.filter(c => c.estado === 'alto'), ocup = this.cs.length - livres.length, cabem = L.herois.length > 1 && this.cs.length > 1 ? 2 : 1; if (!L.ativo || H.vida <= 0 || H.estado === 'caido' || H.estado === 'poder' || this.prox > 0 || ocup >= cabem || !livres.length) return;
    const l = livres.filter(c => c !== this.ultima), c = [...(l.length ? l : livres)].sort((a, b) => Math.abs(a.casa - H.x) - Math.abs(b.casa - H.x))[acaso() < .7 ? 0 : (l.length || livres.length) - 1], gs = ['morde', 'morde', 'veneno', 'varre'].filter(g => g !== this.antes || g === 'morde' && acaso() < .4), g = gs[Math.floor(acaso() * gs.length)] || 'morde'; this.ultima = c; this.antes = g; c.ataca(g); this.prox = ac(.7, 1.3) * L.calma * (this.rapida ? .6 : 1);
  }
  /** uma cabeça caiu: as outras urram, e a última fica furiosa */
  perdeu(c, d) {
    const L = this.L, p = v(c.hx, .7, c.hz); this.cs = this.cs.filter(q => q !== c); this.soma(); L.fx.impacto(p, 2.6, this.cor, null, BRANCO); L.fx.raios(p, 3, 40, this.miolo, .5, .06); L.som.explode(.9); L.som.sibila(); L.tremor = .5; L.congela = Math.max(L.congela, .1);
    if (!this.cs.length) { this.quem = L.heroi; this.ultimaC = c; c.morto = false; c.vida = 0; c.vai('acabada'); c.intocavel = true; this.x = c.hx; this.z = c.hz; this.y = 0; this.cs = [c]; L.inimigos = L.inimigos.filter(q => q !== c); if (L.finaliza) this.acabou_(p); else this.tomba(d, p); return; }
    c.morto = true; this.mortas.push({ c, t: 0, d: Math.sign(d.x) || 1 }); L.derrotados++; for (let i = 0; i < 2; i++) L.solta(p, i ? 'energia' : 'vida'); this.prox = 1.5; for (const q of this.cs) if (q.estado === 'alto') { q.vai('urra'); q.T = 1.1; } L.ev('cabeca', { p: v(c.hx, 2, c.hz), n: this.cs.length }); if (this.cs.length === 1) { this.furia = true; L.ev('furia', this); }
  }
  desperta() { this.L.som.rugido(.7); }
  tomba(d, ponto) { const L = this.L; this.quem = L.heroi; if (L.finaliza && !this.acabado) return this.acabou_(ponto); this.morto = true; this.vai('caido'); const c = this.cs[0]; if (c) { this.mortas.push({ c, t: 0, d: Math.sign(d.x) || 1 }); this.cs = []; } L.fx.impacto(ponto, 3, this.cor); L.fx.raios(ponto, 4, 60, this.miolo, .6, .07); respinga(L, ponto.x, ponto.z, 2.2); L.brejo?.agita?.(1.5); L.ev('caiuRival', this); }
  /** a finalização é só dela: o herói derruba, a cabeça sobe urrando, ele salta por cima e desce o martelo */
  *final(J, op) {
    const { L, H } = J, { cam, calmo } = op, fx = L.fx, som = L.som, K = H.corpo, c = this.cs[0], [A, B] = L.limites, lado = H.x <= c.hx ? 1 : -1, cx = limite(c.hx, A + 3, B - 3), hx = cx - lado * 1.55; H.vai('cena'); Object.assign(H, { m: null, pw: null, tp: null, invencivel: 99, golpeAtual: null, vx: 0, vz: 0, vy: 0, y: 0, noAr: false, x: hx, z: .35, ang: lado * Math.PI / 2, lado }); H.angV = H.ang; L.agenda = []; L.freio = 1; L.lento = null; L.congela = .25; L.escuro = 0; K.toca('parado', { volta: true, mescla: .12 });
    const poe = (x, y, z) => { c.hx = x; c.hy = y; c.hz = z; }; poe(cx, .55, .35); c.vai('cena'); this.x = cx; this.z = .35; op.clarao('#ffffff', .8); som.gongo(); som.explode(1); op.treme(120); cam.foco = { x: cx - lado * .5, y: 1.3, z: 5.6, zp: 7.4, alvo: 1.15, alvop: .9, meia: .12, eixo: .3, giro: calmo ? 0 : -.6 * lado, gira: calmo ? 0 : .22 * lado, meiaG: .15 };
    const acha = (...l) => l.find(m => K.tem(m) && K.ev[m]?.golpes?.length && GOLPE[m]) || 'jab', bate = function* (m, y, f) { const q = GOLPE[m], ts = K.ev[m].golpes.map(k => k.t); H.m = m; K.toca(m, { de: q.de, ritmo: q.r * 1.1, mescla: .08 }); som.vento(f > 1 ? .6 : 1); for (const t of ts) { yield () => K.t >= t || K.mov !== m; const p = v(mix(cx, H.x, .32), y, .45); L.congela = .07 * f; L.tremor = Math.max(L.tremor, .22 * f); fx.impacto(p, 1.5 * f, H.cor, { x: lado, z: 0 }, H.miolo); fx.raios(p, 1.9 * f, 22, H.cor, .4, .05); som.golpe(f > 1 ? 1.4 : 1); op.treme(30); c.b.bate(lado, 0, 1.2 * f); } yield .06; };
    yield .34; J.grito('Queda da Hidra', '', { cor: this.r.cores[1], dura: 1.6, canto: true }); yield* bate(acha('cruzado', 'jab'), .85, 1); yield* bate(acha('direto', 'medio', 'baixo'), .85, 1); yield* bate(acha('ganchao', 'gancho', 'joelhada'), 1.1, 1.3);
    // ela se ergue urrando
    H.m = null; K.toca('guarda2', { volta: true, mescla: .18 }); som.rugido(.65); som.agua(1.3); L.brejo?.agita?.(1); respinga(L, cx, -3.2, 2.6); Object.assign(cam.foco, { x: cx, y: 1.7, z: 8.2, zp: 11, alvo: 2, alvop: 1.6, meia: .2, giro: calmo ? 0 : .28 * lado, meiaG: .3 }); let t0 = L.tr; c.boca = 1.1; yield () => { const u = limite((L.tr - t0) / .7), k = u * u * (3 - 2 * u); poe(cx + .1 * S(L.tr * 30), mix(.55, 3.1, k), mix(.35, -1.1, k)); return u >= 1; }; L.tremor = .4; yield .35;
    // salto e martelo
    H.vy = 9.6; H.noAr = true; const gm = acha('martelao', 'martelo', 'giratorio'); H.m = gm; K.toca(gm, { de: .02, ritmo: .5, mescla: .1 }); som.salta(true); fx.poeira(v(H.x, 0, H.z), 1.6, 12); t0 = L.tr; const zx = H.x; H.y = .02; yield () => { const u = limite((L.tr - t0) / .56); H.x = mix(zx, cx - lado * .35, u); H.z = mix(.35, -.55, u); H.y = 3.2 * S(u * Math.PI * .5); H.vy = 0; return u >= 1; }; const g = K.ev[gm].golpes[0].t; K.t = Math.max(K.t, g - .1); K.ritmo = 1.2; op.clarao('#ffffff', 1); L.congela = .16; som.explode(1); som.golpe(1.4); L.tremor = .7; op.treme(160); { const p = v(cx, 3.1, -.8); fx.impacto(p, 4, H.cor, null, H.miolo); fx.raios(p, 5, 70, H.cor, .6, .08); }
    t0 = L.tr; const y0 = H.y; yield () => { const u = limite((L.tr - t0) / .22), k = u * u; poe(cx, mix(3.1, .45, k), mix(-1.1, .25, k)); H.y = mix(y0, .9, k); return u >= 1; }; { const p = v(cx, .3, .3); fx.impacto(p, 4, OURO, null, BRANCO); fx.anel(v(cx, .04, .3), .6, 12, .8, H.cor); fx.poeira(v(cx, 0, .3), 3.6, 28); respinga(L, cx, .3, 2.6); respinga(L, cx - 2, -3.2, 2); respinga(L, cx + 2, -3.2, 2); L.tremor = .8; som.explode(1); som.agua(1.4); som.pedra(1.3); op.clarao('#dffff4', .7); L.brejo?.agita?.(2); } c.boca = .2; H.vy = 2.6; H.vx = -lado * 3.4; H.noAr = false; Object.assign(cam.foco, { y: 1.3, z: 6, zp: 8, alvo: 1.1, alvop: .9 }); this.x = cx; this.z = .3; yield .55; H.y = 0; H.vx = 0;
  }
  desenha(dt) {
    if (this.estado === 'fora') return; const L = this.L; if (this.morto && !combinado()) this.tMorto += dt; const { quadros } = L.fx, vistos = new Set(), raiz = (x, k = 1) => { quadros.poe(v(x, -.12, -3.4), 2.6 + .3 * S(L.t * 3 + x), AGUA, .4 * k, ANEL + 10); quadros.poe(v(x, -.12, -3.4), 1.7 + .3 * S(L.t * 4 + x), BRANCO, .3 * k, ANEL + 10); };
    for (const c of this.cs) { vistos.add(c.i); const p = c.b, a = c.aponta, bravo = this.furia ? .8 : /avisa|mira|armaVarre/.test(c.estado) ? .35 : 0; p.grupo.visible = c.hy > -1.5; p.brasa = segue(p.brasa, bravo, .1, dt); p.u.gelo.value = limite(c.gelo * 6); p.aplica(v(c.rx, -1.1, -3.55), v(c.hx, c.hy, c.hz), v(a.x, limite(a.y, -.75, .6), Math.max(a.z, c.estado === 'varre' || c.estado === 'armaVarre' ? -9 : .12)), c.boca, { onda: /desce|chao|varre/.test(c.estado) ? .2 : 1 }); raiz(c.rx); if (c.estado === 'chao' && !c.intocavel) { L.estrelas(c.hx, 1.45, c.hz, .42); quadros.poe(v(c.hx, .05, c.hz), 2 + .15 * S(L.t * 8), OURO, .6, ANEL + 10); } if (c.estado === 'acabada') L.estrelas(c.hx, 1.5, c.hz, .42); if (c.estado === 'mira' || c.estado === 'cospe') { const o = v(c.hx + a.x * .75, c.hy + a.y * .6 - .05, c.hz + a.z * .75); quadros.poe(o, .9 + .3 * S(L.t * 20), VENENO, .9); } }
    for (const q of this.mortas) { const c = q.c, p = c.b, t = q.t; if (t > 2) { p.grupo.visible = false; vistos.add(c.i); continue; } vistos.add(c.i); const ergue = suave(0, .35, t), cai = suave(.35, 1.5, t); p.grupo.visible = true; p.brasa = 0; p.aplica(v(c.rx, -1.1 - 2.6 * cai, -3.55), v(c.hx + q.d * .5 * ergue, mix(c.hy, 2.3, ergue) - 5 * cai * cai, mix(c.hz, -1.9, ergue)), v(.3 * q.d, .9 - 1.1 * cai, .6), 1.1, { onda: 0, deita: q.d * -1.1 * ergue }); raiz(c.rx, 1 - cai); }
    this.corpo.p.forEach((p, i) => { if (!vistos.has(i)) p.grupo.visible = false; });
  }
  fim() { for (const c of this.cs) c.fim(); this.morto = true; this.corpo.grupo.visible = false; }
}
DE_FORA.rivais.ogro = Ogro; DE_FORA.rivais.hidra = Hidra;
/** os monstros que são chefes não têm esqueleto de gente nem poder: só o corpo deles */
export const corpoDeChefe = (cena, id) => id === 'hidra' ? new CorpoDaHidra(cena) : new CorpoDeOgro(cena);
