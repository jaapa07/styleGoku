// A montanha da tempestade: os três inimigos novos, os raios que caem, o vento da ponte, os tambores do cume e os dois rivais de lá.
// Uma regra só para a eletricidade: choque que corre pelo chão (aviso amarelo) não pega quem pulou; raio que cai do céu (aviso vermelho) pega até no ar.
import { acaso } from './acaso.js';
import * as THREE from 'three';
import { TAU, limite, suave, mix, giro, segue, sorte, solta, peca, junta, caixa, cor } from './util.js';
import { v, rgb, HALO, ESTRELA, ANEL, RAIOS } from './efeitos.js';
import { BonecoIA, Rival, JEITO, OURO, BRANCO, AR, ROXO } from './luta.js';

const AZUL = rgb('#6fb4ff'), LUZ = rgb('#dcefff'), AMARELO = [1, .78, .1], CENTRO = 107.5, ac = (a, b) => a + acaso() * (b - a), escolhe = l => l[Math.floor(acaso() * l.length)];
/** fio de eletricidade entre dois pontos, em zigue-zague. s = desenho; muda s e o fio treme */
function fio(L, a, b, larg, c, alfa, s, n = 5, torto = .16) {
  let p = a; const l = a.distanceTo(b) * torto; for (let i = 1; i <= n; i++) { const q = a.clone().lerp(b, i / n); if (i < n) { q.x += (sorte(s + i * 1.7) - .5) * 2 * l; q.y += (sorte(s + i * 2.9 + 5) - .5) * 2 * l; q.z += (sorte(s + i * 4.3 + 9) - .5) * l; } L.fx.riscos.poe(p, q, larg, c, alfa); p = q; }
}
/** caminho quebrado de a até b: treme menos perto do chão, para cair no lugar certo */
function caminho(a, b, n, treme, s) { const p = [a]; let x = 0, z = 0; for (let i = 1; i < n; i++) { const u = i / n, f = treme * Math.min(1, 3.2 * (1 - u)); x = x * .5 + (sorte(s + i * 1.7) - .5) * 2 * f; z = z * .5 + (sorte(s + i * 2.9 + 5) - .5) * f; const q = a.clone().lerp(b, u); q.x += x; q.z += z; p.push(q); } p.push(b); return p; }
/** um quadro do raio que cai: pisca duas vezes, com miolo branco, brilho azul e galhos */
function desce(L, a, b, k, s, x) {
  const alfa = x < .05 ? 1 : x < .09 ? .35 : x < .17 ? 1 : 1 - suave(.17, .4, x), S = s + (x < .07 ? 0 : 31), p = caminho(a, b, 15, .5, S), R = L.fx.riscos, liga = (q, w, c, al) => { for (let i = 1; i < q.length; i++) R.poe(q[i - 1], q[i], w * (1 - .35 * i / q.length), c, al); };
  liga(p, .62 * k, AZUL, .2 * alfa); liga(p, .24 * k, AZUL, .75 * alfa); liga(p, .1 * k, BRANCO, alfa);
  for (let g = 0; g < 5; g++) { const i = 2 + Math.floor(sorte(S + g * 7.3) * 10), o = p[i], lado = sorte(S + g * 3.1) < .5 ? -1 : 1, q = caminho(o, o.clone().add(v(lado * (.7 + 1.5 * sorte(S + g * 5.9)), -(.8 + 1.7 * sorte(S + g * 9.7)), .2)), 6, .3, S + g * 13); liga(q, .15 * k, AZUL, .5 * alfa); liga(q, .05 * k, BRANCO, .85 * alfa); }
}
/** choque que se espalha pelo chão: fios finos que correm para fora */
function choqueNoChao(L, x, z, r, n = 9, dura = .34) {
  const s = acaso() * 99, o = v(x, .32, z); L.fx.solte(dura, t => { const k = 1 - suave(dura * .4, dura, t), S = s + Math.floor(t * 26) * 5, vai = suave(0, .07, t); for (let i = 0; i < n; i++) { const a = TAU * (i + .6 * sorte(s + i)) / n, R = r * (.72 + .28 * sorte(s + i * 3)) * vai, m = v(x + Math.cos(a) * R * .3, .06, z + Math.sin(a) * R * .3), f = v(x + Math.cos(a) * R, .05, z + Math.sin(a) * R); fio(L, o, m, .05, AR, k, S + i * 7, 2, .2); fio(L, m, f, .09, AZUL, .5 * k, S + i * 11, 6, .13); fio(L, m, f, .035, BRANCO, k, S + i * 11, 6, .13); } });
}
/** o raio inteiro: azul por fora, branco por dentro, com galhos */
export function raioDoCeu(L, x, z, k = 1) {
  const fx = L.fx, a = v(x + ac(-1.3, 1.3), 11.5, z - 1.2), b = v(x, .03, z), s = acaso() * 99, p = v(x, .25, z); fx.solte(.4, x => desce(L, a, b, k, s, x)); if (fx.luz.f < 7) { fx.luz.p.set(x, 1.4, z); fx.luz.cor = AZUL; fx.luz.f = 7; }
  fx.impacto(p, 1.9 * k, AZUL, null, BRANCO); fx.anel(v(x, .04, z), .4, 4.2 * k, .4, AZUL); fx.anel(v(x, .04, z), .3, 2.6 * k, .28, BRANCO, .9); fx.raios(p, 2.1 * k, 26, LUZ, .4, .05); fx.lascas(p, 1.3 * k, 16, [LUZ, AZUL, rgb('#8a8fb0')], .8); fx.poeira(v(x, 0, z), 1.3 * k, 10, 3, .5); fx.brilho(v(x, .06, z), 2.4 * k, .9, AZUL, .55, HALO + 10);
}
/** fora da batalha: quem corre com medo do dourado ou em chamas age como os outros bonecos */
export const comum = (b, H) => H.ouro > 0 || !!b.fogo, podeAtacar = (b, L, H) => L.ativo && b.espera <= 0 && !b.ficha && L.fichas < L.maxFichas && H.vida > 0 && H.estado !== 'caido' && H.estado !== 'poder';

/* ---------- escudeiro: de frente, só golpe forte abre o escudo; quando erra a investida, mostra as costas ---------- */
const ABRE = /^(tempo|investida|abalo|voadora|borboleta|ganchao|devolvida|contra|onda|raio|pele|atropelo|estouro|curto|poder)$/;
class Escudeiro extends BonecoIA {
  constructor(L, tipo, x, z, op) { super(L, tipo, x, z, op); this.firme = 5; this.escudo = true; this.peso = 2.2; this.baixa = 0; }
  leva(dano, op) {
    const { d, tipo = 'golpe', quebra, poder, i = 0, ponto, forca = 3 } = op, L = this.L, b = this.b; if (this.morto) return 'nada'; if (!this.escudo) return super.leva(dano, op);
    const frente = this.estado !== 'tonto' && Math.abs(giro(Math.atan2(-d.x, -d.z) - this.ang)) < 1.4, forte = quebra || poder || ABRE.test(tipo); if (!frente && !poder && tipo !== 'raio') { L.ev('costas', this); return super.leva(dano * 1.3, op); }
    this.firme -= forte ? 9 : i === 2 ? 3 : 1; b.batida = 1; b.empurra(d.x, d.z, 1 + forca * .4); this.mostraVida = 3; this.vx += d.x * forca * .3; this.vz += d.z * forca * .3; L.fx.lascas(ponto, .8, 9, [OURO, BRANCO, AZUL], .5, d); L.comboT = Math.max(L.comboT, Math.min(1, L.combo));
    if (this.firme > 0) { L.som.escudo(); L.ev('escudou', this); b.mRacha.opacity = 1 - this.firme / 5; return 'bloqueio'; }
    this.parte(d); const r = super.leva(dano * (poder || tipo === 'raio' ? 1 : .6), { ...op, lanca: poder ? op.lanca : false }); if (r === 'dano' && !(this.preso > 0) && this.estado !== 'voa') this.atordoa(1.3); return r;
  }
  /** o escudo voa em pedaços e ele passa a lutar como um boneco comum */
  parte(d) {
    const L = this.L, b = this.b, p = v(this.x - d.x * .5, .95, this.z - d.z * .5); this.solta(); this.escudo = false; this.tipo = 'normal'; this.j = { ...JEITO.normal, alto: this.j.alto }; this.peso = 1; b.recua = 0; b.escudo.removeFromParent(); L.pedacos.solta('ripa', p, 14, ['#4768e2', '#2a3f9c', '#7f9cff'], d, 2.4, 1.5); L.pedacos.solta('caco', p, 9, ['#ffd873', '#c98a2c'], d, 2.6, 1.3); L.fx.impacto(p, 1.9, OURO, d, BRANCO); L.fx.raios(p, 2.3, 30, OURO, .4, .06); L.fx.anel(p, .3, 2.8, .3, OURO, .9, false); L.som.quebra(); L.som.madeira(.6); L.tremor = Math.max(L.tremor, .2); L.congela = Math.max(L.congela, .08); L.ev('partiu', this);
  }
  prepara() { if (!this.escudo) return super.prepara(); const L = this.L; this.ficha = true; L.fichas++; this.vai('mira'); L.som.aviso(.85); L.fx.brilho(this.b.olho(), 1.5, .3, this.corAviso, 1, ESTRELA); L.ev('alerta', this); this.aviso = L.avisos.poe({ x: this.x, z: this.z, r: .6, c: 3.7, ang: this.rumo(L.heroi), dura: this.j.mira }); }
  proprio(dt, H, d, olha) {
    const L = this.L, b = this.b; this.baixa = segue(this.baixa, this.estado === 'tonto' ? 1 : this.estado === 'recupera' ? .5 : 0, .07, dt); if (!this.escudo) return false;
    if (this.estado === 'segue') {
      if (comum(this, H)) return false; olha(.2); this.espera -= dt; this.lugar += dt * .6; if (this.manso) return true; const pode = podeAtacar(this, L, H), lado = Math.sign(this.x - H.x) || 1, tx = limite(H.x + lado * (pode ? 2.3 : 3), L.limites[0] + .8, L.limites[1] - .8), tz = limite(H.z + (pode ? 0 : .8 * Math.sin(this.lugar)), -1.9, 2);
      if (pode && d < 3.4 && Math.abs(H.z - this.z) < .9 && this.y < .02) this.prepara(); else if (Math.hypot(tx - this.x, tz - this.z) > .35) this.salta(dt, tx, tz, pode ? 3.4 : 2.4); else { this.y = 0; this.pulo = .3; } return true;
    }
    if (this.estado === 'mira') {
      const u = this.te / this.j.mira; if (u < .72) olha(.07); this.aviso?.poe(this.x, this.z, this.ang); this.y = 0; b.recua = .3 * suave(0, .8, u); b.esmaga = -.16 * u + Math.sin(L.t * 55) * .01 * u; if (u >= 1) { this.vai('ataca'); this.angA = this.ang; this.bateu = false; this.andou = 0; this.acertou = false; L.som.vento(.6); L.som.lanca(); L.fx.poeira(v(this.x, 0, this.z), 1.2, 10); } return true;
    }
    if (this.estado === 'ataca') {
      const s = Math.sin(this.angA), c = Math.cos(this.angA), u = limite(this.te / .42), e = 1 - Math.pow(1 - u, 2), p = (e - this.andou) * 3.6; this.andou = e; this.ang = this.angA; this.x += s * p; this.z += c * p; this.y = .16 * Math.sin(u * Math.PI); b.recua = -.34 * (1 - u * .5); if (Math.floor(this.te * 60) % 4 === 0) L.fx.poeira(v(this.x, 0, this.z), .5, 3);
      if (!this.bateu && u < .95 && this.alcanca(H, .62, .62)) { this.bateu = true; const r = H.leva(this.j.dano, { d: { x: s, z: c }, forca: 6.6, quem: this }); if (r === 'perfeito') return true; this.acertou = r !== 'nada'; if (r === 'nada') this.bateu = this.te > .2; } if (u >= 1) this.descansa(this.acertou ? .6 : 1.4); return true;
    }
    return false;
  }
  desenha() { super.desenha(); if (!this.escudo || this.estado === 'espera') return; const e = this.b.escudo; e.position.y = .74 - .3 * this.baixa; e.rotation.x += .8 * this.baixa; }
}

/* ---------- tengu: fica no alto, mergulha onde a pessoa está e, se errar, finca o nariz no chão ---------- */
class Voador extends BonecoIA {
  constructor(L, tipo, x, z, op) { super(L, tipo, x, z, op); this.voo = 1.34; this.mx = this.mz = 0; this.cai = 0; this.fincado = 0; }
  /** alto demais para golpe de quem está no chão */
  get noCeu() { return this.y > .7 && !this.morto && this.estado !== 'tonto' && this.estado !== 'voa'; }
  passo(dt) { if (this.preso > 0 && this.gelo > 0 && this.y > 0) { this.cai += 18 * dt; this.y = Math.max(0, this.y - this.cai * dt); if (!this.y) { this.L.fx.poeira(v(this.x, 0, this.z), 1, 9); this.L.som.cai(.8); } } else this.cai = 0; super.passo(dt); }
  /** o vento forte joga o tengu no chão */
  derruba(dir) { if (!this.noCeu || this.estado === 'ataca' || this.intocavel) return; this.solta(); this.vai('voa'); this.vy = 1.2; this.vx += dir * 5; this.doVento = true; this.b.empurra(dir, 0, 6); this.L.ev('derrubou', this); }
  prepara() { const L = this.L, H = L.heroi; this.ficha = true; L.fichas++; this.vai('mira'); this.alvoX = H.x; this.alvoZ = H.z; L.som.aviso(1.25); L.fx.brilho(this.b.olho(), 1.5, .3, this.corAviso, 1, ESTRELA); L.ev('alerta', this); this.aviso = L.avisos.poe({ x: H.x, z: H.z, r: .85, dura: this.j.mira + .36 }); }
  plana(dt, tx, tz, vel) { const a = limite((tx - this.x) * 2.4, -vel, vel), b = limite((tz - this.z) * 2.4, -vel, vel); this.mx = segue(this.mx, a, .13, dt); this.mz = segue(this.mz, b, .13, dt); this.x += this.mx * dt; this.z += this.mz * dt; this.b.vx += this.mx * dt * 9; this.b.vz += this.mz * dt * 6; }
  proprio(dt, H, d, olha) {
    const L = this.L, b = this.b, e = this.estado; b.bate = segue(b.bate, e === 'mira' ? 19 : e === 'dor' ? 30 : e === 'recupera' ? 21 : 12, .06, dt); b.fecha = segue(b.fecha, e === 'ataca' ? 1 : e === 'tonto' ? .75 : 0, .04, dt); if (e !== 'ataca' && e !== 'tonto') this.fincado = segue(this.fincado, 0, .06, dt);
    if (e === 'surge') { const u = limite(this.te / .6); this.y = mix(5.8, this.voo, solta(u)); b.bate = 24; if (u >= 1 && !this.pousou) { this.pousou = true; this.intocavel = false; L.fx.nuvem(v(this.x, this.y + .6, this.z), .6, 8, 4, .6); L.som.vento(1.2); } if (this.te > .85) this.vai('segue'); return true; }
    if (e === 'segue') {
      olha(.07); this.espera -= dt; this.lugar += dt * .8; if (comum(this, H)) { const [A, B] = L.limites, lado = Math.sign(this.x - H.x) || 1; this.plana(dt, this.fogo ? this.x + Math.sin(L.t * 5 + this.lugar) * 2.4 : limite(H.x + lado * 5.5, A + .7, B - .7), limite(this.z + Math.sin(L.t * 3 + this.lugar) * 1.5, -1.9, 2), 4); this.y = segue(this.y, this.voo + (this.fogo ? .4 * Math.sin(L.t * 9) : .25), .1, dt); this.espera = Math.max(this.espera, .7); return true; }
      const pode = !this.manso && podeAtacar(this, L, H), lado = Math.sign(this.x - H.x) || 1; this.plana(dt, limite(H.x + lado * (pode ? 2 : 2.9) + .5 * Math.sin(this.lugar), L.limites[0] + .6, L.limites[1] - .6), limite(H.z + (this.manso ? 0 : 1.1) * Math.sin(this.lugar * 1.3), -1.8, 1.9), this.j.vel); this.y = segue(this.y, this.voo + .12 * Math.sin(L.t * 3.1 + this.lugar), .2, dt); if (pode && d < 3.6 && this.y > 1) this.prepara(); return true;
    }
    if (e === 'mira') {
      const u = this.te / this.j.mira; if (u < .68) { this.alvoX = segue(this.alvoX, limite(H.x, L.limites[0] + .5, L.limites[1] - .5), .03, dt); this.alvoZ = segue(this.alvoZ, H.z, .03, dt); this.aviso?.poe(this.alvoX, this.alvoZ); } olha(.05); this.y = segue(this.y, 2.15, .16, dt); b.recua = .4 * suave(0, .8, u); this.mx = this.mz = 0; if (u >= 1) { this.vai('ataca'); this.bateu = false; this.x0 = this.x; this.y0 = this.y; this.z0 = this.z; this.ang = this.angA = Math.atan2(this.alvoX - this.x, this.alvoZ - this.z); L.som.mergulho(); } return true;
    }
    if (e === 'ataca') {
      const u = limite(this.te / .36); this.ang = this.angA; this.x = mix(this.x0, this.alvoX, u); this.z = mix(this.z0, this.alvoZ, u); this.y = mix(this.y0, 0, u * u); b.recua = -1.05 * suave(0, .3, u); for (let i = 0; i < 2; i++) L.fx.fumos.poe(this.x - Math.sin(this.angA) * .3 * i, this.y + .7 + .3 * i, this.z, .3, .3 + .2 * i, i + this.te * 40, 3, .5);
      if (u >= 1 && !this.bateu) {
        this.bateu = true; this.solta(); const p = v(this.x, .04, this.z), l = this.dist(H) || 1; L.fx.anel(p, .4, 2.9, .32, AR); L.fx.poeira(v(this.x, 0, this.z), 1.3, 11); L.fx.lascas(p, 1, 12, this.cacos, .6); L.tremor = Math.max(L.tremor, .14); L.som.cai(1);
        const r = l < .98 && H.y < .75 ? H.leva(this.j.dano, { d: { x: (H.x - this.x) / l, z: (H.z - this.z) / l }, forca: 4.8, quem: this }) : 'nada'; if (r === 'perfeito') { this.fincado = 1; return true; } if (r === 'dano') { this.descansa(.55); return true; } this.vai('tonto'); this.tTonto = r === 'bloqueio' ? 1.2 : 1.75; this.fincado = 1; L.ev('fincou', this);
      } return true;
    }
    if (e === 'recupera') { olha(.12); this.y = segue(this.y, this.voo, .16, dt); if (this.te > this.tRec) { this.vai('segue'); this.espera = ac(...this.j.espera) * L.calma; } return true; }
    if (e === 'tonto') { if (this.doVento) { this.doVento = false; this.tTonto = 1.5; } if (this.fincado > .01) { b.recua = -.95 * this.fincado; this.y = 0; if (this.te > this.tTonto - .3) this.fincado = segue(this.fincado, 0, .08, dt); b.torce = .22 * Math.sin(L.t * 19) * this.fincado; if (this.te > this.tTonto) { this.vai('recupera'); this.tRec = .5; this.poise = 0; } return true; } }
    if (e === 'dor') this.fincado = 0; return false;
  }
  desenha() { super.desenha(); if (this.noCeu && !this.intocavel) this.L.fx.quadros.poe(v(this.x, .03, this.z), .95, AR, .26, ANEL + 10); }
}

/* ---------- faísca: um tambor que acende e apaga. Aceso, dá choque em quem encosta do chão ---------- */
const MAO = /^(golpe\d?|tempo|investida|ganchao|borboleta|bote)$/;
class Faisca extends BonecoIA {
  constructor(L, tipo, x, z, op) { super(L, tipo, x, z, op); this.carga = 'apagada'; this.tCarga = ac(1, 2); this.luz = 0; this.choca = false; }
  get acesa() { return this.carga === 'acesa'; }
  passo(dt) {
    const L = this.L; if (this.choca) { const H = this.choca; this.choca = null; const l = H.dist(this) || 1, d = { x: (H.x - this.x) / l, z: (H.z - this.z) / l }, p = v(mix(H.x, this.x, .5), 1, mix(H.z, this.z, .5) + .1); if (H.leva(5, { d, forca: 4.2, semDefesa: true, ponto: p, corDoGolpe: AR }) === 'dano') { L.fx.raio(v(this.x, .9, this.z), v(H.x, 1.1, H.z), .1, AR, .25, .3, 8); L.som.choque(); L.ev('levouChoque', this); } }
    if (!this.morto && !/espera|surge|voa|mira|ataca/.test(this.estado) && !(this.preso > 0) && !this.manso && (this.tCarga -= dt) <= 0) { if (this.carga === 'apagada') { this.carga = 'subindo'; this.tCarga = .65; L.som.zumbe(.6); } else if (this.carga === 'subindo') { this.carga = 'acesa'; this.tCarga = 2.2; L.som.choque(); L.fx.anel(v(this.x, .9, this.z), .3, 1.9, .25, AR, .8, false); } else this.apaga(ac(2, 2.8)); }
    super.passo(dt); this.luz = segue(this.luz, this.morto ? 0 : this.acesa ? 1 : this.carga === 'subindo' ? .4 : 0, .06, dt);
  }
  apaga(t) { this.carga = 'apagada'; this.tCarga = t; }
  atordoa(t) { super.atordoa(t); this.apaga(t + .8); }
  leva(dano, op) { const H = this.L.heroi; if (this.acesa && !this.morto && !(this.gelo > 0) && MAO.test(op.tipo || 'golpe') && H.y < .35 && !(H.ouro > 0) && H.dist(this) < 2.4) { this.choca = H; dano *= .6; op = { ...op, lanca: false }; } return super.leva(dano, op); }
  prepara() { const L = this.L; this.ficha = true; L.fichas++; this.vai('mira'); L.som.aviso(1.1); L.som.zumbe(this.j.mira); L.ev('alerta', this); this.aviso = L.avisos.poe({ x: this.x, z: this.z, r: 1.75, dura: this.j.mira, cor: AMARELO }); }
  proprio(dt, H, d, olha) {
    const L = this.L, b = this.b; if (this.acesa) b.ix += Math.sin(L.t * 71) * .012;
    if (this.estado === 'segue') { if (comum(this, H)) return false; olha(.12); this.espera -= dt; this.lugar += dt * .7; if (this.manso) return true; const lado = Math.sign(this.x - H.x) || 1, tx = limite(H.x + lado * (this.acesa ? .95 : 2.7), L.limites[0] + .7, L.limites[1] - .7), tz = limite(H.z + (this.acesa ? 0 : .9) * Math.sin(this.lugar), -1.9, 2); if (this.acesa && d < 1.7 && this.y < .02 && podeAtacar(this, L, H)) this.prepara(); else if (Math.hypot(tx - this.x, tz - this.z) > .3) this.salta(dt, tx, tz, this.acesa ? 3.3 : 2.3); else { this.y = 0; this.pulo = .3; } return true; }
    if (this.estado === 'mira') { const u = this.te / this.j.mira; this.luz = 1; this.y = 0; b.esmaga = -.24 * u + Math.sin(L.t * 63) * .02 * u; b.incha = .16 * u; b.levanta = 1.9 * suave(0, .6, u); this.aviso?.poe(this.x, this.z); if (u >= 1) { this.vai('ataca'); this.descarrega(H); } return true; }
    if (this.estado === 'ataca') { b.levanta = -.5; if (this.te > .2) this.descansa(1); return true; } return false;
  }
  descarrega(H) {
    const L = this.L, p = v(this.x, .05, this.z), l = this.dist(H) || 1; this.solta(); this.apaga(ac(2.2, 2.9)); this.b.vE += 6; L.fx.anel(p, .5, 4.4, .35, AR); L.fx.anel(p, .4, 3.2, .28, BRANCO, .8); L.fx.raios(v(this.x, .5, this.z), 1.9, 26, AR, .32, .05); choqueNoChao(L, this.x, this.z, 1.85); L.som.choque(); L.som.explode(.35); L.tremor = Math.max(L.tremor, .16);
    for (const H of L.herois) { const l = this.dist(H) || 1; if (l < 1.85 && H.y < .35) H.leva(this.j.dano, { d: { x: (H.x - this.x) / l, z: (H.z - this.z) / l }, forca: 5, derruba: true, quem: this, corDoGolpe: AR }); }
  }
  /** curto-circuito: ao quebrar, o raio que estava dentro salta para quem está perto */
  morre(d, forte) {
    super.morre(d, forte); const L = this.L, a = v(this.x, .9, this.z); let n = 0; L.fx.raios(a, 2.2, 30, AR, .4, .06); L.fx.anel(v(this.x, .04, this.z), .4, 5, .4, AR); for (const q of [...L.inimigos]) { if (q === this || q.morto || q.intocavel || q.rival || this.dist(q) > 2.9) continue; const l = this.dist(q) || 1, p = v(q.x, Math.min(1, q.alto * .55) + q.y, q.z + .1); n++; L.fx.raio(a, p, .1, AR, .3, .35, 10); L.fx.raio(a, p, .04, BRANCO, .24, .4, 10); q.leva(26, { d: { x: (q.x - this.x) / l, z: (q.z - this.z) / l }, forca: 3.4, ponto: p, i: 1, tipo: 'curto', quebra: true }); if (!q.morto) q.atordoa?.(1.1); } if (n) { L.som.choque(); L.ev('curto', { p: v(this.x, 1.9, this.z), n }); }
  }
  desenha() {
    super.desenha(); const L = this.L, k = this.luz, t = L.t; if (k < .04 || this.estado === 'espera') return; const s = Math.floor(t * 22) * 5, o = this.b.grupo.position, topo = this.b.cabeca.localToWorld(v(0, .62, 0)), c = this.b.cabeca.localToWorld(v(0, 0, 0)); L.fx.quadros.poe(topo, .9 + .2 * Math.sin(t * 40), AR, .9 * k); L.fx.quadros.poe(topo, .4, BRANCO, k); L.fx.quadros.poe(c, 2.2, AZUL, .42 * k); L.fx.quadros.poe(v(o.x, .03, o.z), 1.5 + .1 * Math.sin(t * 31), AR, .5 * k, ANEL + 10);
    for (let i = 0; i < Math.round(7 * k); i++) { const a = TAU * sorte(s + i), b = a + 1.1 + sorte(s + i * 3), y = .35 + 1.0 * sorte(s + i * 7), r = .5; fio(L, v(o.x + Math.cos(a) * r, o.y + y, o.z + Math.sin(a) * r), v(o.x + Math.cos(b) * r * 1.15, o.y + y + .5 * (sorte(s + i * 9) - .5), o.z + Math.sin(b) * r * 1.15), .04, i % 3 ? AR : BRANCO, k, s + i * 11); }
    for (const l of [-1, 1]) fio(L, topo, this.b.cabeca.localToWorld(v(l * .3, .3, .1)), .035, LUZ, k, s + l * 17, 4); if (L.fx.luz.f < 4.5 * k) { L.fx.luz.p.set(o.x, 1.1, o.z + .3); L.fx.luz.cor = AR; L.fx.luz.f = 4.5 * k; }
  }
}
export const CLASSE = { escudeiro: Escudeiro, voador: Voador, faisca: Faisca };
export const fazBoneco = (L, tipo, x, z, op) => new (CLASSE[tipo] || BonecoIA)(L, tipo, x, z, op);

/* ---------- raios que caem do céu: o chão avisa e quem ficar no círculo leva, até os inimigos ---------- */
export class Temporal {
  constructor(L, mundo) { Object.assign(this, { L, mundo, l: [], ritmo: null, t: 3 }); L.raioCai = (x, z, op) => this.cai(x, z, op); }
  /** ritmo = [de, até] segundos entre um raio e outro, ou null para parar */
  liga(ritmo, t = 2) { this.ritmo = ritmo; this.t = t; }
  cai(x, z, { r = 1.12, dura = 1.05, dano = 14, dono = null } = {}) { const L = this.L, [a, b] = L.limites; x = limite(x, a + .3, b - .3); z = limite(z, -1.95, 2.1); this.l.push({ x, z, r, dura, dano, dono, t: 0, s: acaso() * 99, aviso: L.avisos.poe({ x, z, r, dura }) }); L.som.zumbe(dura * .9, .5); }
  passo(dt) {
    const L = this.L, H = L.heroi; if (this.ritmo && L.ativo && H.vida > 0 && (this.t -= dt) <= 0) { this.t = ac(...this.ritmo); const l = L.inimigos.filter(b => !b.morto && !b.intocavel && !b.noCeu && H.dist(b) < 6), q = acaso() < .62 || !l.length ? H : escolhe(l); this.cai(q.x + (q === H ? H.mx * .3 : 0), q.z); }
    for (const q of this.l) { q.t += dt; if (q.t >= q.dura) { q.foi = true; this.bate(q); } } if (this.l.some(q => q.foi)) this.l = this.l.filter(q => !q.foi);
  }
  bate(q) {
    const L = this.L; raioDoCeu(L, q.x, q.z); L.som.choque(); L.som.trovoada(.8, 0); this.mundo.relampago?.(.4, 0); L.tremor = Math.max(L.tremor, .24); for (const H of L.herois) { const l = Math.hypot(H.x - q.x, H.z - q.z) || 1; if (l < q.r + .1) H.leva(q.dano, { d: { x: (H.x - q.x) / l, z: (H.z - q.z) / l }, forca: 4, noAr: true, corDoGolpe: AR, quem: null }); }
    let n = 0, p = null; for (const b of [...L.inimigos]) { const m = Math.hypot(b.x - q.x, b.z - q.z); if (b.morto || b.intocavel || b === q.dono || b.semRaio || m > q.r + b.raio * .5) continue; n++; p = v(b.x, b.alto + b.y + .2, b.z); b.leva(34, { d: { x: (b.x - q.x) / (m || 1), z: (b.z - q.z) / (m || 1) }, forca: 3, ponto: v(b.x, 1 + b.y, b.z + .1), i: 2, tipo: 'raio', quebra: true }); if (!b.morto) b.atordoa?.(b.rival ? 1 : 1.7); } if (n) L.ev('certeiro', { p, n }); for (const w of L.vasos) if (!w.quebrado && Math.hypot(w.x - q.x, w.z - q.z) < q.r) L.bateVaso(w);
  }
  desenha() {
    const L = this.L, { riscos, quadros } = L.fx, t = L.t; for (const q of this.l) { const u = q.t / q.dura, n = Math.floor(t * 20); quadros.poe(v(q.x, .05, q.z), q.r * 2 * (1.1 - .4 * u), AZUL, .3 + .5 * u * u, HALO + 10); for (let i = 0; i < 9; i++) { const w = t * (1.6 + u) + sorte(q.s + i), m = Math.floor(w), f = w - m, a = TAU * sorte(q.s + i * 3 + m * 7), r = q.r * (.25 + .75 * sorte(q.s + i * 5 + m)), x = q.x + Math.cos(a) * r, z = q.z + Math.sin(a) * r, y = f * (.6 + 1.5 * u); riscos.poe(v(x, y, z), v(x + .04 * Math.sin(t * 40 + i), y + .16 + .2 * u, z), .035, i % 3 ? AR : BRANCO, u * Math.sin(Math.PI * f) * 1.2); } if (u > .7) fio(L, v(q.x + 1.1 * (1 - u), 9, q.z - 1), v(q.x, .1, q.z), .03, LUZ, suave(.7, 1, u) * .8, q.s + n, 12, .03); }
  }
  limpa() { this.l = []; this.ritmo = null; }
}

/* ---------- vento da ponte: assobia, sopra e traz tábuas soltas. Quem se defende não é levado ---------- */
class Vento {
  constructor(L, mundo) {
    Object.assign(this, { L, mundo, cada: null, fase: '', t: 0, dir: 1, f: 0, l: [], brisa: 0, tabuas: true }); const g = junta([peca(caixa(1.25, .09, .3, .02), (x, y, z) => cor('#6d4630').lerp(cor('#b98a5c'), .5 + .5 * Math.sin(z * 60 + Math.sin(x * 9) * 1.4))), peca(new THREE.TorusGeometry(.17, .03, 6, 18).rotateY(Math.PI / 2), '#d9c39a', { p: [.42, 0, 0], e: [1, .6, 1.1] }), peca(new THREE.TorusGeometry(.17, .03, 6, 18).rotateY(Math.PI / 2), '#d9c39a', { p: [-.4, 0, 0], e: [1, .6, 1.1] })]), m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .85, envMapIntensity: .8 });
    this.m = Array.from({ length: 4 }, () => { const o = new THREE.Mesh(g, m); o.castShadow = true; o.visible = false; L.cena.add(o); return o; }); this.g = g; this.mat = m;
  }
  liga(cada, { espera = 3, tabuas = true } = {}) { this.cada = cada; this.fase = ''; this.t = espera; this.tabuas = tabuas; }
  passo(dt) {
    const L = this.L, H = L.heroi; let alvo = this.brisa; this.t -= dt;
    if (this.fase === '') { if (this.cada && L.ativo && H.vida > 0 && this.t <= 0) { this.fase = 'aviso'; this.t = 1; this.dir = acaso() < .5 ? 1 : -1; this.n = 0; L.som.ventania(3.1); L.ev('vento', this.dir); if (this.tabuas) for (const [z, a] of [[limite(H.z, -1.7, 1.8), .15], [limite(H.z + (H.z > .1 ? -1.25 : 1.25), -1.7, 1.8), .95]]) this.joga(z, a); } }
    else if (this.fase === 'aviso') { alvo = this.dir * .4; if (this.t <= 0) { this.fase = 'sopra'; this.t = 1.9; for (const b of L.inimigos) b.derruba?.(this.dir); } }
    else { alvo = this.dir; if (this.t <= 0) { this.fase = ''; this.t = this.cada ? ac(...this.cada) : 9; } for (const b of L.inimigos) if (this.t > .3) b.derruba?.(this.dir); }
    this.f = segue(this.f, alvo, .12, dt); this.mundo.sopro = this.f; const k = Math.max(0, Math.abs(this.f) - .42) / .58 * Math.sign(this.f);
    if (k) { const p = 3.3 * k * dt; for (const H of L.herois) if (H.vida > 0 && !/defesa|poder|esquiva|caido|vence/.test(H.estado)) H.x += p * (H.y > .1 ? 1.4 : 1); for (const b of L.inimigos) if (!b.morto && !/espera|surge|fora|entra|brota|caido/.test(b.estado) && !(b.gelo > 0)) b.x += p * (b.rival ? (b.estado === 'defende' ? 0 : .5) : b.tipo === 'pesado' ? .2 : b.escudo ? .35 : .8); for (const b of L.bolas) b.vx += 7 * k * dt; }
    for (const q of this.l) { q.t += dt; if (q.t < 0) continue; if (!q.saiu) { q.saiu = true; L.som.vento(.7); } q.x += q.dir * 11.5 * dt; for (const b of [...L.herois, ...L.inimigos]) { if (q.vistos.has(b) || b.morto || b.intocavel || Math.abs(b.x - q.x) > .55 || Math.abs(b.z - q.z) > .5 || b.y > .75) continue; q.vistos.add(b); const d = { x: q.dir, z: 0 }, p = v(q.x, .95, q.z + .1); if (b.ehHeroi) { const r = b.leva(9, { d, forca: 4.6, quem: null, ponto: p, corDoGolpe: OURO }); if (r !== 'nada') this.parte(q); } else { b.leva(18, { d, forca: 4, lanca: !b.rival, ponto: p, i: 1, tipo: 'tabua' }); this.parte(q); } } if (Math.abs(q.x - q.x0) > 21) q.foi = true; } this.l = this.l.filter(q => !q.foi);
  }
  joga(z, atraso) { const L = this.L, meio = limite(L.heroi.x, L.limites[0] + 3, L.limites[1] - 3), x0 = meio - this.dir * 9.5; this.l.push({ x: x0, x0, z, dir: this.dir, t: -(atraso + .75), s: acaso() * 9, vistos: new Set() }); L.avisos.poe({ x: meio - this.dir * 7, z, r: .4, c: 14, ang: this.dir * Math.PI / 2, dura: atraso + 1.1 }); }
  parte(q) { const L = this.L, p = v(q.x, .95, q.z); q.foi = true; L.pedacos.solta('ripa', p, 12, ['#b98a5c', '#8a5a3a', '#d9c39a'], { x: q.dir, z: 0 }, 3, 1.6); L.fx.impacto(p, 1, OURO, { x: q.dir, z: 0 }); L.som.madeira(.8); }
  desenha() {
    const L = this.L, { riscos } = L.fx, t = L.t, k = Math.max(0, Math.abs(this.f) - .1), s = Math.sign(this.f), H = L.heroi; if (k > .02) for (let i = 0; i < 30; i++) { const w = t * (1.2 + .5 * sorte(i)) + sorte(i * 3), n = Math.floor(w), u = w - n, x = H.x + s * (-8 + 16 * u), y = .2 + 3.3 * sorte(i * 5 + n * 3), z = -2.6 + 5.2 * sorte(i * 7 + n), c = Math.sin(u * 9 + i) * .12; riscos.poe(v(x - s * (.9 + .8 * k), y + c, z), v(x, y + c * .4, z), .022, LUZ, .55 * k * Math.sin(Math.PI * u)); }
    this.m.forEach((o, i) => { const q = this.l[i]; o.visible = !!q && q.t >= 0; if (!o.visible) return; const a = q.t * 13 * -q.dir; o.position.set(q.x, .98 + .08 * Math.sin(q.t * 14 + q.s), q.z); o.rotation.set(.3 * Math.sin(q.s), 0, a); for (let j = 0; j < 3; j++) riscos.poe(v(q.x - q.dir * (.7 + .9 * sorte(q.s + j)), .7 + .3 * j, q.z), v(q.x - q.dir * .3, .7 + .3 * j, q.z), .05, LUZ, .7); });
  }
  ensaia(vai, x, z) { this.m.forEach((o, i) => { o.visible = vai; o.position.set(x - .6 + i * .4, .6, z); }); }
  limpa() { this.l = []; this.cada = null; this.fase = ''; this.t = 0; this.f = this.brisa = 0; this.mundo.sopro = 0; for (const o of this.m) o.visible = false; }
  fim() { for (const o of this.m) o.removeFromParent(); this.g.dispose(); this.mat.dispose(); }
}

/* ---------- tambores do cume: faixas do chão dão choque uma sim, outra não ---------- */
class Tambores {
  constructor(L, mundo) { Object.assign(this, { L, mundo, l: [], k: 0, toque: 0 }); }
  onda(par, dura = 1.1) { const L = this.L, [a, b] = L.limites, D = 3.7; for (let i = -5; i <= 5; i++) { const x = CENTRO + (i + (par ? .5 : 0)) * D; if (x > a - .7 && x < b + .7) this.l.push({ x, t: 0, dura, s: acaso() * 99, aviso: L.avisos.poe({ x, z: -2.5, r: .95, c: 5.1, ang: 0, dura, cor: AMARELO }) }); } this.toque = 1; L.som.tambor(dura); }
  passo(dt) {
    const L = this.L, H = L.heroi, chefe = L.inimigos.find(b => b.rival && b.r.chefe && !b.morto); this.toque = Math.max(0, this.toque - dt * .6); this.k = segue(this.k, chefe?.furia ? .28 + .72 * this.toque : 0, .1, dt); this.mundo.carga = this.k < .004 ? 0 : this.k; let soou = false;
    for (const q of this.l) { q.t += dt; const f = q.t - q.dura; if (f < 0) continue; if (!q.foi) { q.foi = true; if (!soou) { soou = true; L.som.choque(); L.som.explode(.45); L.tremor = Math.max(L.tremor, .2); } for (const z of [-1.6, .1, 1.7]) L.fx.lascas(v(q.x + ac(-.5, .5), .1, z), .9, 6, [LUZ, AMARELO], .5); } if (f < .3) for (const H of L.herois) if (!q.pegos?.includes(H) && H.y < .35 && Math.abs(H.x - q.x) < 1.12) { const r = H.leva(13, { d: { x: Math.sign(H.x - q.x) || 1, z: 0 }, forca: 4.4, quem: null, corDoGolpe: AMARELO }); if (r !== 'nada') (q.pegos ??= []).push(H); } } this.l = this.l.filter(q => q.t < q.dura + .45);
  }
  desenha() {
    const L = this.L, { quadros, riscos } = L.fx, t = L.t, n = Math.floor(t * 24); for (const q of this.l) { const f = q.t - q.dura, u = limite(q.t / q.dura); if (f < 0) { for (let i = 0; i < 7; i++) { const w = t * (1.4 + u) + sorte(q.s + i), m = Math.floor(w), k = w - m, x = q.x + (sorte(q.s + i * 3 + m) - .5) * 1.7, z = -2.3 + 4.7 * sorte(q.s + i * 5 + m * 3); riscos.poe(v(x, k * .8, z), v(x, k * .8 + .15 + .2 * u, z), .035, AMARELO, u * Math.sin(Math.PI * k)); } continue; } const k = 1 - f / .45; for (let i = 0; i < 6; i++) { const z = -2.3 + 4.6 * (i + .5) / 6; quadros.poe(v(q.x, .05, z), 2.3, AMARELO, .55 * k, HALO + 10); const a = q.x + (sorte(n + i * 3 + q.s) - .5) * 1.6; fio(L, v(a, .02, z), v(a + (sorte(n + i * 5) - .5) * 1.2, 1.1 + 1.4 * sorte(n + i * 7 + q.s), z + .3 * (sorte(n + i) - .5)), .06, i % 2 ? AMARELO : BRANCO, k * 1.2, n + i * 13 + q.s, 5, .2); } for (const s of [-.8, 0, .8]) fio(L, v(q.x + s, .06, -2.4), v(q.x + s, .06, 2.4), .06, s ? AMARELO : BRANCO, k * 1.2, n * 3 + s * 7 + q.s, 12, .05); if (L.fx.luz.f < 9 * k && Math.abs(q.x - L.heroi.x) < 3) { L.fx.luz.p.set(q.x, .8, .5); L.fx.luz.cor = AMARELO; L.fx.luz.f = 9 * k; } }
  }
  limpa() { this.l = []; this.k = this.toque = 0; this.mundo.carga = 0; }
}
/** o que outras fases acrescentam: perigos por fase e rivais por nome */
export const DE_FORA = { perigos: {}, rivais: {} };
/** os perigos de cada fase, na ordem em que são desenhados */
export function perigosDa(id, L, mundo) { for (const p of L.perigos) p.fim?.(); L.raioCai = L.temporal = L.vento = L.tambores = L.segredo = null; if (DE_FORA.perigos[id]) return DE_FORA.perigos[id](L, mundo); if (id !== 'montanha') return []; return [L.temporal = new Temporal(L, mundo), L.vento = new Vento(L, mundo), L.tambores = new Tambores(L, mundo), L.segredo = mundo.segredo(L)]; }

/** o poder que cai do céu: em vez de uma faixa, um círculo que segue a pessoa até travar */
const DO_CEU = {
  comecaPoder() { const L = this.L, H = L.heroi, r = this.furia ? 1.45 : 1.26; this.vai('poder'); this.fase = 0; this.tPoder = ac(...this.r.poder) * (this.furia ? .75 : 1); this.corpo.toca('power', { de: .34, mescla: .12, ritmo: r }); L.som.carga(1.25); L.ev('alerta', this); this.alvo = { x: H.x, z: H.z }; this.aviso = L.avisos.poe({ x: H.x, z: H.z, r: 1.95, dura: 1.72 / r }); },
  passoPoder(dt) {
    const L = this.L, H = L.heroi, C = this.corpo, S = C.ev.power.solta_poder, q = this.alvo; if (this.fase) { if (C.t > 3) this.volta(ac(.5, 1)); return; }
    this.ang += giro(Math.atan2(q.x - this.x, q.z - this.z) - this.ang) * (1 - Math.pow(.5, dt / .07)); if (C.t < 1.46) { q.x = segue(q.x, limite(H.x, L.limites[0] + .6, L.limites[1] - .6), .05, dt); q.z = segue(q.z, H.z, .05, dt); this.aviso?.poe(q.x, q.z); }
    if (C.t >= S) { this.fase = 1; C.ritmo = 1.1; this.tp = { d: 0, F: C.ev.power.poder_ate - S, x: this.x, z: this.z, ang: Math.atan2(q.x - this.x, q.z - this.z), dist: Math.hypot(q.x - this.x, q.z - this.z), ax: q.x, az: q.z, feitos: 0, t: S }; L.tremor = .3; L.som.poder(this.r.golpe, this.tp.F); this.larga(); }
  },
  tempoPoder(dt) { const q = this.tp, L = this.L, H = L.heroi, P = this.r.partes; if (!q) return; q.d += dt * 1.1; q.t += dt * 1.1; while (q.feitos < P.length && q.d > P[q.feitos][0]) { const [, dano, r = 1.9] = P[q.feitos++]; L.tremor = Math.max(L.tremor, .24); L.temporal?.mundo.relampago?.(.35, 0); for (const H of L.herois) { const l = Math.hypot(H.x - q.ax, H.z - q.az) || 1; if (l < r + .1) H.leva(dano, { d: { x: (H.x - q.ax) / l, z: (H.z - q.az) / l }, forca: 4, derruba: q.feitos === P.length, quem: null, corDoGolpe: this.cor, noAr: true, segue: q.feitos < P.length }); } } if (q.d > q.F + .95) this.tp = null; },
};

/* ---------- a sombra que imita quem está jogando ---------- */
export class RivalSombra extends Rival {
  constructor(...a) { super(...a); if (this.r.golpe === 'trovao') Object.assign(this, DO_CEU); }
  entra() { const L = this.L, C = this.corpo; C.grupo.visible = true; C.u.some.value = 1; this.y = -1.7; this.vai('brota'); L.som.carga(.9); L.fx.anel(v(this.x, .04, this.z), 2.6, .4, .8, ROXO); }
  outros(dt) {
    if (this.estado !== 'brota') return; const L = this.L, u = limite(this.te / .95), C = this.corpo; this.y = -1.7 * (1 - solta(u)); C.u.some.value = 1 - suave(.1, .95, u); if (Math.floor(this.te * 60) % 5 === 0) L.fx.nuvem(v(this.x + ac(-.4, .4), .15, this.z + ac(-.2, .3)), .5, 5, 4, .7, 1.1);
    if (u >= 1 && !this.pousou) { this.pousou = true; this.y = 0; C.u.some.value = 0; L.fx.anel(v(this.x, .04, this.z), .5, 6, .5, ROXO); L.fx.raios(v(this.x, 1, this.z), 2.6, 34, ROXO, .45, .06); L.tremor = .3; L.som.explode(.6); C.vivo.pousa(1.2); }
  }
  /** esquiva junto com a pessoa: quem só repete a esquiva encontra a sombra do outro lado */
  proprio(dt, d) { const H = this.L.heroi; this.tCopia = Math.max(0, (this.tCopia ?? 2) - dt); if (this.tCopia > 0 || H.estado !== 'esquiva' || H.te > .1 || d > 2.6) return false; this.tCopia = ac(3, 5); if (acaso() < .55) { this.recua(); return true; } return false; }
}

/* ---------- o Cavaleiro do Raio: some num clarão, aparece do outro lado e comanda a tempestade ---------- */
class RivalRaio extends Rival {
  constructor(...a) { super(...a); this.tChuva = 8; this.tTele = 4; this.tTamb = 2.2; this.semRaio = true; this.par = 0; }
  entra() { const L = this.L; this.y = 0; this.vai('desce'); L.som.zumbe(.7); L.avisos.poe({ x: this.x, z: this.z, r: 1.5, dura: .5 }); }
  /** o relógio dele não para enquanto apanha: quem só bate sem olhar é surpreendido */
  passo(dt) {
    if (this.L.ativo && !this.intocavel && !/fora|desce|pose|tambores|tonto/.test(this.estado)) { this.tTele -= dt; if (this.furia) this.tTamb -= dt; }
    if (this.chama && this.vida > 0 && !(this.preso > 0) && !/some|tambores|fora|desce|pose/.test(this.estado) && this.te > (this.estado === 'caido' ? .75 : .2) && this.y <= .02) { this.chama = false; this.aoCentro(); }
    super.passo(dt);
  }
  outros(dt, d, olha) {
    const L = this.L, H = L.heroi, C = this.corpo, g = C.grupo;
    if (this.estado === 'desce') { if (this.te > .5 && !this.pousou) { this.pousou = true; g.visible = true; C.clarao = 1.6; raioDoCeu(L, this.x, this.z, 1.7); L.som.choque(); L.som.trovoada(1, 0); L.temporal?.mundo.relampago?.(1, 0); L.tremor = .55; C.toca('defend', { de: 1.3, ritmo: .8, mescla: 0 }); C.vivo.pousa(2.4); } }
    else if (this.estado === 'some') {
      if (!this.foi && this.te > .14) { this.foi = true; g.visible = false; const a = v(this.x, 1, this.z), b = v(this.destino.x, 1, this.destino.z), s = acaso() * 99; L.fx.raio(a, b, .2, this.cor, .3, .4, 14, s); L.fx.raio(a, b, .08, BRANCO, .26, .4, 14, s); L.fx.impacto(a, 1.2, this.cor, null, BRANCO); L.som.choque(); L.som.lanca(); this.x = b.x; this.z = b.z; }
      if (this.foi && this.te < .36 && !this.centro) this.mira_(); if (this.foi) { this.x = this.destino.x; this.z = this.destino.z; }
      if (this.te > .56) { g.visible = true; this.intocavel = false; C.clarao = 1.2; this.ang = this.angV = this.rumo(H); L.fx.raio(v(this.x + ac(-.8, .8), 9, this.z - .6), v(this.x, .05, this.z), .16, this.cor, .26, .3, 16); L.fx.impacto(v(this.x, .9, this.z), 1.5, this.cor, null, BRANCO); L.fx.anel(v(this.x, .04, this.z), .4, 3.6, .32, this.cor); if (this.centro) this.toca(); else if (this.vezes > 1 && acaso() < .5) this.teleporta(this.vezes - 1); else if (H.estado === 'caido' || H.estado === 'poder') this.volta(.3); else this.ataca(true); }
    }
    else if (this.estado === 'tambores') {
      olha(.2); if (C.t > 1.95) C.toca('power', { de: 1.2, ritmo: C.ritmo, mescla: .22 }); if (this.ondas > 0 && (this.tOnda -= dt) <= 0) { this.ondas--; this.tOnda = 1.42; L.tambores?.onda(this.par++ % 2, 1.12); } if (!this.ondas && this.te > this.tFim) { this.atordoa(2.2); L.ev('cansou', this); }
    }
  }
  proprio(dt) {
    const H = this.L.heroi; if (H.estado === 'caido' || H.estado === 'poder' || H.estado === 'vence') return false;
    if (this.furia && this.tTamb <= 0 && this.L.tambores) { this.aoCentro(); return true; }
    if (this.tTele <= 0) { this.teleporta(this.furia ? 2 : 1); return true; } return false;
  }
  /** metade da vida: raios em volta dele e o céu inteiro acende */
  desperta() { const L = this.L; this.chama = true; this.tTele = 5; this.tChuva = 9; for (let i = 0; i < 4; i++) raioDoCeu(L, this.x + [-2.4, 2.4, -1.2, 1.3][i], [-.6, .5, 1.5, -1.6][i], .8); L.fx.anel(v(this.x, .04, this.z), .6, 9, .7, this.cor); L.temporal?.mundo.relampago?.(1, 0); L.som.trovoada(1, 0); }
  /** vai para o meio do selo e chama os tambores. Enquanto tocam, uma redoma protege: só o poder passa, e nem ele faz os tambores pararem */
  aoCentro() { const [a, b] = this.L.limites; this.teleporta(1); this.centro = true; this.destino = { x: limite(CENTRO, a + .6, b - .6), z: -.35 }; }
  toca() {
    const L = this.L, H = L.heroi, l = this.dist(H) || 1; this.centro = false; this.vai('tambores'); this.tTamb = ac(15, 20); this.ondas = 3; this.tOnda = .75; this.tFim = 5.1; this.larga(); Object.assign(this.esc, { abre: 0, bate: -1, alvo: 1 }); this.seguidos = 0; this.corpo.toca('power', { de: .5, mescla: .16, ritmo: 1 }); L.som.carga(1); L.som.abre(1); L.ev('tambores', this);
    L.fx.anel(v(this.x, .04, this.z), .5, 7, .55, this.cor); L.fx.raios(v(this.x, 1, this.z), 2.6, 34, this.cor, .45, .06); for (const H of L.herois) { const l = this.dist(H) || 1; if (l < 3 && H.vida > 0) { H.vx += (H.x - this.x) / l * 8; H.vz += (H.z - this.z) / l * 3; } }
  }
  leva(dano, op) {
    if (this.estado !== 'tambores') return super.leva(dano, op); const L = this.L; if (op.poder) { this.vida -= dano; if (this.vida <= 0) { this.vida = .01; this.vai('dor'); return super.leva(1, op); } this.corpo.clarao = 1; L.numero(op.ponto, Math.round(dano), 'forte'); L.heroi.marca(dano, this, op.tipo || 'poder', op.fator ?? 1); L.fx.lascas(op.ponto, .7, 6, [this.cor, this.miolo], .5, op.d); return 'dano'; }
    this.esc.bate = 0; L.som.bloqueio(false); L.fx.lascas(op.ponto, .8, 8, [this.cor, BRANCO], .5, op.d); if (raroRedoma(L)) L.ev('redoma', this); return 'bloqueio';
  }
  /** apanhou muitas vezes seguidas: em vez de empurrar, some no clarão */
  estoura() { const L = this.L; this.seguidos = 0; L.fx.anel(v(this.x, .04, this.z), .5, 6, .5, this.cor); L.fx.raios(v(this.x, 1, this.z), 2.4, 30, this.cor); L.tremor = Math.max(L.tremor, .2); L.som.abre(1); this.teleporta(this.furia ? 2 : 1); }
  recua() { if (this.tTele < 3) this.teleporta(1); else super.recua(); }
  /** escolhe o lado de trás da pessoa; se não couber, o da frente */
  mira_() { const L = this.L, H = L.heroi, [a, b] = L.limites, s = this.ladoT; let x = H.x + s * 1.5; if (x < a + .7 || x > b - .7) x = H.x - s * 1.5; this.destino = { x: limite(x, a + .6, b - .6), z: limite(H.z, -1.9, 2) }; }
  teleporta(vezes = 1) { this.vai('some'); this.tTele = ac(4.5, 7.5) * (this.furia ? .75 : 1); this.larga(); this.intocavel = true; this.vezes = vezes; this.foi = false; this.ladoT = this.x > this.L.heroi.x ? -1 : 1; this.mira_(); this.corpo.toca('defend', { de: .1, ritmo: 1.6, mescla: .06 }); this.corpo.clarao = 1; this.L.som.zumbe(.3); this.L.ev('some', this); }
  /** raios que caem um atrás do outro onde a pessoa está: parar é que é perigoso */
  chuva() { const n = this.furia ? 7 : 5; this.vai('chuva'); this.tChuva = ac(10, 14); this.larga(); this.corpo.toca('power', { de: .5, mescla: .14, ritmo: 1.15 }); this.pedras = Array.from({ length: n }, (_, i) => ({ em: .45 + i * .34 })); this.L.som.carga(1); this.L.ev('alerta', this); }
  passoChuva() { const L = this.L, H = L.heroi, C = this.corpo; for (const p of this.pedras) if (!p.foi && this.te > p.em) { p.foi = true; L.raioCai?.(H.x + H.mx * .22, H.z + H.mz * .22, { r: 1.05, dura: .92, dano: 11, dono: this }); } if (C.t > 1.95) C.toca('power', { de: 1.2, ritmo: C.ritmo, mescla: .22 }); if (this.te > this.pedras.at(-1).em + .5) this.volta(.5); }
  desenha(dt) {
    const L = this.L, t = L.t, n = Math.floor(t * 22); if (this.estado === 'desce' && !this.pousou || this.estado === 'some' && this.foi) { this.poder.quadro(t, {}); if (this.estado === 'some') { const q = this.destino, u = limite((this.te - .14) / .42); L.fx.quadros.poe(v(q.x, .04, q.z), 2.4 - 1.2 * u, this.cor, .5 + .5 * u, ANEL + 10); for (let i = 0; i < 6; i++) { const a = TAU * sorte(n + i * 3), r = .7 - .3 * u; fio(L, v(q.x + Math.cos(a) * r, .05, q.z + Math.sin(a) * r), v(q.x + Math.cos(a + .6) * r * .6, .5 + 1.5 * u * sorte(n + i), q.z + Math.sin(a + .6) * r * .6), .045, i % 2 ? this.cor : BRANCO, .5 + u, n + i * 9); } } return; }
    super.desenha(dt); if (this.morto || this.estado === 'fora') return; if (this.furia || /tambores|chuva|poder/.test(this.estado)) for (let i = 0; i < 3; i++) { if (sorte(n + i * 7) < .45) continue; const a = TAU * sorte(n + i), y = .3 + 1.3 * sorte(n + i * 5), r = .42; fio(L, v(this.x + Math.cos(a) * r, this.y + y, this.z + Math.sin(a) * r), v(this.x + Math.cos(a + 1.2) * r * 1.2, this.y + y + .4 * (sorte(n + i * 11) - .5), this.z + Math.sin(a + 1.2) * r * 1.2), .035, i % 2 ? this.cor : BRANCO, .9, n + i * 17); }
  }
}
let tRedoma = -9; const raroRedoma = L => { const pode = L.t - tRedoma > 1.4 || L.t < tRedoma; if (pode) tRedoma = L.t; return pode; };
Object.assign(RivalRaio.prototype, DO_CEU);
export const fazRival = (L, R, ...resto) => new ({ raio: RivalRaio, reflexo: RivalSombra }[R.id] || DE_FORA.rivais[R.id] || Rival)(L, R, ...resto);
