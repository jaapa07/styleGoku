// As regras da luta: herói, bonecos, rivais, bolas de fogo, vasos e bônus.
import * as THREE from 'three';
import { TAU, limite, suave, mix, giro, segue, sorte, solta, cor, peca, junta, impulso } from './util.js';
import { fazCorpo, TIPOS } from './bonecos.js';
import { v, rgb, HALO, ESTRELA, ANEL, RAIOS, moldeDeCristal } from './efeitos.js';
import { vasos } from './construcoes.js';
import { Pedacos } from './pedacos.js';
import { conta } from './melhorias.js';
import { Cerco } from './cerco.js';
import { GOLPE, ESTILO } from './golpes.js';
import { LUTADORES } from './lutadores.js';
import { ale as aleSo } from './corpo.js';
import { acaso, combinado } from './acaso.js';
import { ENCONTRO, encontro, junta as juntaPoderes, desenhaMarca, tinta } from './poderes.js';

const ale = () => combinado() ? acaso() : aleSo(), ac = (a, b = 0) => a + acaso() * (b - a), escolhe = l => l[Math.floor(acaso() * l.length)];
/** passou pelo instante t entre a e b (com volta ao começo) */
const passou = (a, b, t) => a <= b ? t > a && t <= b : t > a || t <= b;
export const VERDE = rgb('#8df04a'), MIOLO = rgb('#f6ffd2'), FOGO = rgb('#ff8420'), OURO = rgb('#ffd23d'), ROXO = rgb('#b052f0'), BRANCO = [1, 1, 1], ROSA = rgb('#ff5a7a'), AR = rgb('#86e6ff'), GELO = rgb('#7fdcff'), VENENO = rgb('#5fd026'), DOURADO = new THREE.Color('#ffc021');

/** força de cada golpe do herói. Dois números = o movimento acerta duas vezes */
const DANO = { jab: [8], cruzado: [8], frontal: [9], joelhada: [9], baixo: [8], direto: [11], gancho: [11], medio: [11], umdois: [5, 7], circular: [18], lateral: [18], giratorio: [8, 12], ganchao: [17], borboleta: [10, 15], voadora: [15], faca: [10], estocada: [11], martelo: [19], martelao: [20] };
/** golpes que têm comando próprio contam como variedade no combo */
const ESPECIAL = { voadora: 1, borboleta: 1, ganchao: 1, abalo: 1 };
/** segundos segurando o botão até sair o golpe que varre tudo em volta */
export const SEGURA = .32;
/** pulo: subida, segundo pulo e o peso no ar. Dá 1,3 m de altura e 0,74 s fora do chão */
const PULO = { sobe: 7.05, dois: 5.6, peso: 19 }, NO_ALTO = .62;
const QUEDAS = ['cai_costas', 'cai_torce', 'escorrega'];
/** instante da gravação em que as costas (ou o peito) batem no chão */
const BAQUE = { cai_costas: .3, cai_torce: .62, escorrega: .52, cai_frente: .5 };
/** sorteia um que não seja o último que saiu */
const outro = (l, antes) => { const q = l.filter(x => x !== antes); return q[Math.floor(ale() * q.length)] ?? l[0]; };
/** quem espera o brilho depois do segundo golpe solta o terceiro três vezes mais forte: em = segundos depois do contato, com folga antes e depois */
const BRILHO = { em: .34, antes: .065, depois: .075, vale: 3 };
/** FRENTE = o mais perto que dois lutadores ficam quando ninguém está batendo; TOQUE = quanto do punho ou do pé passa do osso da gravação */
const FRENTE = 1.06, TOQUE = .08;
/** linha da luta: na tela, um lutador fica ao lado do outro. A direção de quem bate ou empurra é quase só para os lados; k = quanto ela ainda pode ir para o fundo */
const deLado = (x, z, lado = 1, k = .3) => { const l = Math.hypot(x, z) || 1, f = limite(z / l, -k, k); return { x: (Math.abs(x) > .05 ? Math.sign(x) : lado) * Math.sqrt(1 - f * f), z: f }; };
/** segurar o botão do poder troca energia por vida, um pouco a cada pulso */
export const CURA = { espera: .36, pulso: .25, energia: 12.5, vida: 7.5, minimo: 25 };
/** golpes seguidos que levam o combo a x2, x3, x4 e x5 */
export const FAIXAS = [5, 10, 17, 26];

/* ---------- avisos pintados no chão: mostram onde o golpe vai cair ---------- */
class Avisos {
  constructor(cena) {
    this.l = []; for (let i = 0; i < 22; i++) { const u = { k: { value: 0 }, a: { value: 0 }, forma: { value: 0 }, prop: { value: 1 }, c: { value: [1, .25, .1] }, t: { value: 0 } }, m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -3, vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `uniform float k,a,forma,prop,t; uniform vec3 c; varying vec2 vUv; void main(){ float x,b,f; if(forma<.5){ float d=length(vUv*2.-1.); x=d; if(d>1.) discard; b=smoothstep(.90,.95,d)*smoothstep(1.,.985,d); f=smoothstep(k+.01,k-.02,d); } else { vec2 q=vec2(abs(vUv.x*2.-1.),1.-vUv.y); b=max(smoothstep(.86,.93,q.x)*smoothstep(1.,.97,q.x),smoothstep(.985,.992,q.y)); f=smoothstep(k+.004,k-.01,q.y)*(.65+.5*step(.5,fract(q.y*prop*1.6-q.x*.5-t*2.2))); b*=smoothstep(0.,.05,q.y); f*=smoothstep(0.,.05,q.y); } float al=clamp(b*.95+f*.36,0.,1.)*a; gl_FragColor=vec4(mix(c,vec3(1.,.95,.8),b*.35),al); }` })); m.renderOrder = 8; m.visible = false; cena.add(m); this.l.push({ m, u, vida: 0 }); }
  }
  /** r = [raio] ou [largura, comprimento]. Devolve o aviso, para quem quiser mover ou apagar */
  poe({ x, z, r, c = 0, ang = 0, dura, cor = [1, .22, .08] }) { const o = this.l.find(q => q.vida <= 0) || this.l[0]; o.dura = o.vida = dura; o.u.c.value = cor; o.u.forma.value = c ? 1 : 0; o.r = r; o.c = c; o.solta = false; o.poe = (X, Z, A = ang, C = c) => { o.m.position.set(X + (C ? Math.sin(A) * C / 2 : 0), .03, Z + (C ? Math.cos(A) * C / 2 : 0)); o.m.rotation.y = A; o.m.scale.set(r * 2, 1, C || r * 2); o.u.prop.value = C || 1; }; o.poe(x, z); o.m.visible = true; return o; }
  passo(dt) { for (const o of this.l) if (o.m.visible) { o.vida -= dt; const u = 1 - o.vida / o.dura; o.u.k.value = limite(u); o.u.t.value += dt; o.u.a.value = suave(0, .12, u) * (o.vida < 0 ? 1 + o.vida * 6 : 1); if (o.vida < -.16) o.m.visible = false; } }
  limpa() { for (const o of this.l) { o.vida = 0; o.m.visible = false; } }
}

/* ---------- base de quem anda e luta ---------- */
export class Ente {
  constructor(L, x, z) { Object.assign(this, { L, x, z, y: 0, vx: 0, vz: 0, vy: 0, ang: Math.PI / 2, raio: .38, estado: 'livre', te: 0, morto: false, peso: 1, invencivel: 0, ultimoGolpe: 99 }); }
  vai(e) { this.estado = e; this.te = 0; }
  dist(b) { return Math.hypot(b.x - this.x, b.z - this.z); }
  rumo(b) { return Math.atan2(b.x - this.x, b.z - this.z); }
  /** o passo do golpe: termina a `longe` do alvo, ao lado dele e quase na mesma faixa, para um não tampar o outro */
  chega(b, longe, max, min = -.3, troca = .42) { const dx = b.x - this.x, dz = b.z - this.z, s = Math.abs(dx) > .05 ? Math.sign(dx) : Math.sign(Math.sin(this.ang)) || 1, z = limite(dz - limite(dz, -.2, .2), -troca, troca), r = dz - z; this.px = s * limite(Math.abs(dx) - Math.sqrt(Math.max(.04, longe * longe - r * r)), min, max); this.pz = z; }
  /** leva um ponto medido no corpo (de frente para +Z) para o mundo */
  ponto(p) { const s = Math.sin(this.ang), c = Math.cos(this.ang); return v(this.x + p.x * c + p.z * s, this.y + p.y, this.z - p.x * s + p.z * c); }
  alcanca(b, alcance, larg) { const dx = b.x - this.x, dz = b.z - this.z, s = Math.sin(this.ang), c = Math.cos(this.ang), f = dx * s + dz * c, l = Math.abs(dx * c - dz * s); return f > -.4 && f < alcance + b.raio && l < larg + b.raio * .55; }
  /** a regra muda de rumo na hora; o corpo que se vê gira depressa, mas passando por todos os ângulos */
  gira(dt) { this.angV ??= this.ang; const g = giro(this.ang - this.angV), m = 27 * dt; this.angV = Math.abs(g) <= m ? this.ang : giro(this.angV + Math.sign(g) * m); return this.angV; }
  /** o lado para onde o corpo que se vê está virado. Com um amigo na partida isso acontece no passo da luta, igual nos dois aparelhos */
  vira(dt, desenhando = false) { if (desenhando && combinado()) return this.angV ?? this.ang; const a = this.gira(dt), s = Math.sin(a); if (Math.abs(s) >= .15) this.corpo.vira(s > 0 ? 1 : -1); return a; }
  /** empurrões perdem força; a parede é a beira do caminho */
  desliza(dt) { this.x += this.vx * dt; this.z += this.vz * dt; const k = Math.pow(.5, dt / (this.solto && this.y > 0 ? .3 : .085)); this.vx *= k; this.vz *= k; }
  /** o passo que a gravação deu vira passo no mundo: assim o pé não patina */
  raizDe(k = 1) { const C = this.corpo; if (this.rMov !== C.mov) { this.rMov = C.mov; this.rA = C.andado(C.mov, C.t); return; } const a = C.andado(C.mov, C.t), d = (a - this.rA) * k; this.rA = a; this.x += Math.sin(this.ang) * d; this.z += Math.cos(this.ang) * d; }
  /** cai do jeito que a pancada mandou: de costas, girando ou escorregando; pelas costas, cai de frente */
  desaba(d, forca, voa = false) { const C = this.corpo, deTras = Math.abs(giro(Math.atan2(-d.x, -d.z) - this.ang)) > 1.9 && C.tem('cai_frente'); if (!deTras) this.ang = Math.atan2(-d.x, -d.z); this.queda = deTras ? 'cai_frente' : voa ? 'cai_torce' : this.y > .5 ? 'cai_costas' : outro(QUEDAS, this.queda); this.rMov = null; C.toca(this.queda, { mescla: .09, ritmo: 1.05 + .1 * ale() }); C.vivo.bate(d.x, d.z, Math.min(1.3, forca), .8); }
  /** no ar, a queda da gravação espera pelo chão: as costas encostam junto com o baque */
  cai(dt, peso = 15) {
    if (!(this.y > 0 || this.vy > 0)) return; const C = this.corpo, L = this.L, i = BAQUE[C.mov]; this.vy -= peso * dt; this.y = Math.max(0, this.y + this.vy * dt);
    if (this.y > 0) { if (i) C.ritmo = C.t < i - .04 ? limite((i - .03 - C.t) * peso / Math.max(.3, this.vy + Math.sqrt(this.vy * this.vy + 2 * peso * this.y)), .15, 1.7) : .04; return; }
    const f = Math.min(1, -this.vy / 6); this.vy = 0; if (i) { C.ritmo = 1.05; C.vivo.pousa(.9 * f); L.fx.poeira(v(this.x, 0, this.z), .8 + .6 * f, 11); L.som.cai(.45 + .35 * f); }
  }
  /** caiu de pernas para cima: elas baixam antes de o corpo levantar */
  assenta() { const C = this.corpo; if (C.mov === 'escorrega' && C.t > .72 && this.y <= 0) C.toca('cai_torce', { de: .88, ritmo: .15, mescla: .4 }); }
  levanta(ritmo = 1.25) { this.rMov = null; this.corpo.toca(this.queda === 'cai_frente' ? 'levanta_bruco' : 'levanta_costas', { mescla: .14, ritmo }); }
  get levantando() { return this.corpo.mov.startsWith('levanta'); }
  /** passos de quem corre, freia ou aterrissa: poeira e som na hora em que o pé encosta */
  pisadas(dt, som) { const C = this.corpo, L = this.L; if (dt > 0 && this.pMov === C.mov && this.y < .05 && !C.mov.startsWith('passo')) for (const p of C.ev[C.mov].passos || []) { const [t, s] = Array.isArray(p) ? p : [p, '']; if ((C.volta || this.passoAntes <= C.t) && passou(this.passoAntes, C.t, t)) { const q = s ? C.onde('foot_' + s) : v(this.x - Math.sin(this.ang) * .15, 0, this.z - Math.cos(this.ang) * .15); const chao = L.mapa.chao(this.x); L.fx.poeira(v(q.x, 0, q.z), .42, 4, 1, chao === 'pedra' ? .26 : .42); if (som) L.som.passo(chao); } } this.passoAntes = C.t; this.pMov = C.mov; }
  cerca(folga = 0) { const [a, b] = this.L.limites, [c, d] = this.L.mapa.faixa(this.x); this.x = limite(this.x, a + this.raio - folga, b - this.raio + folga); this.z = limite(this.z, c, d); }
}

/* ---------- o herói ---------- */
/** o golpe com que cada um entra quando a dupla troca */
const ENTRADA = { serpente: 'giratorio', barbaro: 'martelao', gelo: 'estocada', vulcao: 'ganchao', raio: 'voadora', sombrio: 'martelo' };
export class Heroi extends Ente {
  constructor(L, id, pecas) { super(L, 0, .2); this.ehHeroi = true; this.ajuda = 0; this.energia = 100; this.guarda = 100; this.fontes = []; this.seu = this.pw = this.roubado = this.parceiro = this.sai = null; this.roubo = 100; this.tTroca = 0; this.combo = 0; this.lado = 1; this.semDano = 0; this.golpeAtual = null; this.esc = { abre: 0, bate: -1, forca: 0 }; this.tp = null; this.passoAntes = 0; this.recarga = 0; this.absorveu = 0; this.auraK = 0; this.corrida = 0; this.mx = this.mz = 0; this.seq = null; this.usadas = []; this.fim_ = []; this.tGuarda = 6; this.canso = 0; this.pulos = 0; this.forma = 'rola'; this.anda = 0; this.acerto = 0; this.espera3 = null; this.ouro = 0; this.reserva = 0; this.veste(id, pecas); }
  /** troca de lutador: o corpo, as cores, os golpes e os números passam a ser os dele */
  veste(id, pecas, fica = false) {
    const { corpo, poder, gp } = pecas, F = this.f = LUTADORES[id]; if (!fica && this.corpo && this.corpo !== corpo) { this.corpo.grupo.visible = false; this.poder.quadro(0, {}); } corpo.corFogo ??= corpo.u.fogo.value.clone(); corpo.corContorno ??= corpo.u.contorno.value.clone();
    Object.assign(this, { id, corpo, poder, gp, vidaMax: F.vida, vida: F.vida, cor: rgb(F.cores[1]), miolo: rgb(F.cores[0]), folhas: F.folhas.map(rgb), corFogo: corpo.corFogo, corContorno: corpo.corContorno, tp: null, seq: null, usadas: [], fim_: [], kOuro: 0, rMov: null, pMov: null }); corpo.grupo.visible = true;
    this.seu = pecas.fonte ??= { id, f: F, ...tinta(F), poder, gp, tp: null }; this.junta();
  }
  /** de onde saem os poderes: o dele, o do parceiro e o que foi tomado de um rival. Cada um desenha e termina sozinho */
  junta() { const l = [this.seu, this.parceiro?.pecas.fonte, this.roubado].filter(Boolean); for (const w of this.fontes) if (!l.includes(w)) { w.tp = null; w.poder.quadro(0, {}); } this.fontes = l; }
  get tp() { return this.pw?.tp || this.fontes.find(w => w.tp)?.tp || null; }
  set tp(q) { for (const w of this.fontes) w.tp = q; }
  /** o poder tomado que ele leva; ninguém leva o próprio poder duas vezes */
  toma(w) { this.roubado = w && w.id !== this.id ? w : null; this.junta(); }
  /** ele tem outro poder para juntar com este? */
  podeJuntar(id) { return this.fontes.some(w => w.id !== id && encontro(w.id, id)); }
  get podeTrocar() { const P = this.parceiro; return !!P && this.tTroca <= 0 && this.ouro <= 0 && this.vida > 0; }
  /** troca de lutador sem parar a luta: quem sai salta para fora do quadro e quem entra já chega batendo. A vida e a energia são da dupla */
  trocaPar(cmd) {
    const L = this.L, P = this.parceiro, k = this.vida / this.vidaMax, C = this.corpo, eu = { id: this.id, pecas: { corpo: C, poder: this.poder, gp: this.gp, fonte: this.seu } }, tp = this.fontes.map(w => [w, w.tp]), alvo = this.mira(4.6, cmd) || this.mira(4.6, { x: 0, z: 0 }, true), a = alvo ? this.rumo(alvo) : this.ang;
    this.sai = { corpo: C, x: this.x, z: this.z, y: this.y, ang: this.angV ?? this.ang, rumo: a + Math.PI, t: 0 }; C.toca('mortal', { de: .15, ritmo: 1.3, mescla: .08 }); C.u.brilho.value = 0;
    this.parceiro = eu; this.veste(P.id, P.pecas, true); for (const [w, q] of tp) if (this.fontes.includes(w)) w.tp = q; if (this.sai.corpo === this.corpo) this.sai = null; this.vida = Math.max(1, this.vidaMax * k); this.corpo.u.some.value = 0; this.corpo.clarao = 1; this.corpo.vivo.quieto();
    this.tTroca = 3.2; this.y = this.vy = 0; this.noAr = false; this.recarga = 0; this.invencivel = Math.max(this.invencivel, .5); this.ang = this.angV = a; this.lado = Math.sin(a) >= 0 ? 1 : -1; const p = v(this.x, 1, this.z); L.fx.anel(v(this.x, .04, this.z), .4, 4.6, .4, this.cor); L.fx.raios(p, 2.2, 26, this.cor, .4, .05); L.fx.impacto(p, 1.5, this.cor, null, this.miolo); L.som.surge(); L.som.lanca(); L.comboT = Math.max(L.comboT, 1.6);
    this.golpeia(2, cmd, { m: ENTRADA[this.id], investida: true, extra: 14 }); L.ev('trocou', this.id);
  }
  /** força de agora: a do lutador e, no Bárbaro, mais o quanto de vida ele já perdeu */
  get forca() { return this.f.forca * (this.f.dom.id === 'sangue' ? 1 + .5 * (1 - this.vida / this.vidaMax) : 1); }
  nasce(x, z) { Object.assign(this, { x, z, y: 0, vx: 0, vz: 0, ang: Math.PI / 2, angV: Math.PI / 2, xA: x, zA: z, real: 0, estado: 'livre', te: 0, morto: false, invencivel: 1, guarda: 100, golpeAtual: null, tp: null, absorveu: 0, espera3: null, perfeito: false, ouro: 0, reserva: 0, recarga: 0, vy: 0, corrida: 0, anda: 0, mx: 0, mz: 0, seq: null, segurou: false, noAr: false, canso: 0 }); if (this.sai) { this.sai.corpo.grupo.visible = this.sai.corpo === this.corpo; this.sai.corpo.u.some.value = 0; this.sai = null; } this.pw = null; this.tTroca = 0; this.esc.forca = 0; this.corpo.u.some.value = 0; this.corpo.vivo.quieto(); this.corpo.toca('parado', { volta: true, mescla: 0 }); }
  get livre() { return this.estado === 'livre'; }
  /** quem o golpe procura: perto, de frente e na direção que o jogador aponta */
  mira(alcance, cmd, sempre = false) { let m = null, n = 1e9; const ix = cmd.x, iz = cmd.z, tem = Math.hypot(ix, iz) > .3, dir = tem ? Math.atan2(ix, iz) : this.ang; for (const b of this.L.inimigos) { if (b.morto || b.intocavel) continue; const d = this.dist(b) - b.raio, a = Math.abs(giro(this.rumo(b) - dir)); if (d > alcance || !sempre && a > (tem ? 1.5 : 1.9) && d > .7) continue; const p = d + a * (tem ? 1.1 : .55) + (b.noCeu ? (this.y < .35 ? 1.9 : -.7) : 0); if (p < n) { n = p; m = b; } } return m; }

  passo(dt, cmd) {
    const L = this.L, C = this.corpo; this.te += dt; this.ultimoGolpe += dt; this.invencivel = Math.max(0, this.invencivel - dt); this.recarga = Math.max(0, this.recarga - dt); this.tTroca = Math.max(0, this.tTroca - dt); this.semDano += dt; if (this.estado !== 'defesa') this.guarda = Math.min(100, this.guarda + 30 * dt);
    if (this.recarga <= 0) this.reserva = L.tem.passo ? 1 : 0; if (this.ouro > 0) this.passoOuro(dt);
    if (this.espera3 !== null) { const a = this.espera3; this.espera3 += dt; if (a < BRILHO.em && this.espera3 >= BRILHO.em) { L.fx.brilho(this.ponto(v(0, 1.05, .3)), 2.1, .2, OURO, 1, ESTRELA); L.som.tin(); } if (this.espera3 > BRILHO.em + .2) this.espera3 = null; }
    const forca = Math.min(1, Math.hypot(cmd.x, cmd.z)), pede = n => cmd.pede[n] < .24, usa = n => { cmd.pede[n] = 9; };
    if (!cmd.golpe) this.segurou = false; this.canso = Math.max(0, this.canso - dt * .16);
    const saida = () => { // o que pode interromper o fim de um golpe
      if (pede('esquiva') && this.podeEsquivar) { usa('esquiva'); this.esquiva(cmd); return true; }
      if (pede('pulo')) { usa('pulo'); this.pula(cmd); return true; }
      const q = this.querPoder(cmd); if (q === 'cura') { usa('poder'); this.comecaCura(); return true; } if (q === 'poder') { usa('poder'); if (this.energia >= 100) { this.soltaPoder(cmd); return true; } L.ev('semEnergia'); }
      if (pede('roubo')) { usa('roubo'); if (this.roubado) { if (this.roubo >= 100) { this.soltaPoder(cmd, this.roubado); return true; } L.ev('semRoubo'); } }
      if (pede('troca')) { usa('troca'); if (this.podeTrocar) { this.trocaPar(cmd); return true; } if (this.parceiro) L.ev('semTroca'); }
      if (cmd.defesa) { this.defende(); return true; } return false;
    };
    switch (this.estado) {
      case 'livre': {
        if (saida()) break;
        if (pede('golpe')) { usa('golpe'); const q = this.espera3; if (q !== null) this.golpeia(2, cmd, { perfeito: this.noTempo }); else if (this.corrida > .34 && !this.mira(.62, cmd)) this.golpeia(2, cmd, { m: 'voadora' }); else this.golpeia(this.ultimoGolpe < .42 && this.combo < 1 ? this.combo + 1 : 0, cmd); break; }
        if (cmd.golpe && cmd.tGolpe > SEGURA && !this.segurou) { this.varre(cmd); break; }
        if (forca > .12) this.corre(dt, cmd, forca); else this.descansa(dt); break;
      }
      case 'ar': {
        const s = limite((this.v0 - this.vy) / (2 * this.v0)), a = this.arco; if (a) { C.ritmo = 0; C.t = mix(a[0], a[1], s); }
        const vel = 4.2 * this.f.vel * (this.ouro > 0 ? 1.4 : 1); if (forca > .12) { this.mx = segue(this.mx, cmd.x * vel, .07, dt); this.mz = segue(this.mz, cmd.z * vel * .82, .07, dt); this.ang += giro(Math.atan2(cmd.x || this.lado * .02, cmd.z * .5) - this.ang) * (1 - Math.pow(.5, dt / .07)); if (Math.abs(cmd.x) > .15) this.lado = Math.sign(cmd.x); } else { this.mx = segue(this.mx, 0, .22, dt); this.mz = segue(this.mz, 0, .22, dt); } this.x += this.mx * dt; this.z += this.mz * dt;
        if (pede('golpe') && this.chutes < 3 && this.y > .12) { usa('golpe'); this.chutes++; this.golpeia(2, cmd, { m: 'voadora', ar: true }); break; }
        if (pede('pulo') && this.pulos < 2 && this.te > .1) { usa('pulo'); this.pula(cmd, true); } break;
      }
      case 'golpe': {
        const g = this.g, t = C.t, bs = this.tempos, ult = bs[bs.length - 1]; if (this.alvo && t < bs[0]) { const a = this.rumo(this.alvo); this.ang += giro(a - this.ang) * (1 - Math.pow(.5, dt / .02)); }
        const u = limite((t - this.de) / Math.max(.02, bs[0] - .02 - this.de)), e = u * u * (3 - 2 * u), passo = e - this.andou; this.andou = e; this.x += this.px * passo; this.z += this.pz * passo; if (t < bs[0]) this.rMov = null; else if (!this.noAr) this.raizDe(.7);
        while (this.batidas < bs.length && t >= bs[this.batidas]) this.acertar(g, this.batidas++);
        if (this.noAr) { this.x += this.mx * dt * .5; this.z += this.mz * dt * .5; if (this.y > .14 && t > ult + .05) C.ritmo = .15; else C.ritmo = g.r * this.f.ritmo; if (this.batidas && this.y > .1) { if (pede('golpe') && this.chutes < 3 && t > ult + .03) { usa('golpe'); this.chutes++; this.golpeia(2, cmd, { m: 'voadora', ar: true }); } else if (pede('pulo') && this.pulos < 2) { usa('pulo'); this.pula(cmd, true); } break; } }
        if (this.batidas) {
          if ((pede('esquiva') || pede('pulo') || pede('roubo') || pede('troca') || this.querPoder(cmd) || cmd.defesa) && t > bs[this.batidas - 1] + .05 && saida()) break;
          if (this.batidas === bs.length) {
            if (cmd.golpe && cmd.tGolpe > SEGURA && !this.segurou && t >= ult + g.segue * .6) { this.varre(cmd); break; }
            if (pede('golpe') && t >= ult + g.segue && this.combo < 2) { usa('golpe'); this.golpeia(this.combo + 1, cmd, { perfeito: this.combo === 1 && this.noTempo }); break; }
            if (this.combo === 2 && t > ult + g.segue && (forca > .3 || pede('golpe'))) { this.livra(.18); break; }
          }
        }
        if (t >= ult + g.fica || C.acabou) this.livra(.24); break;
      }
      case 'esquiva': {
        const f = this.forma, T = f === 'rola' ? .36 : .42, u = limite(this.te / T), e = impulso(u), d = (e - this.andou) * this.quanto * (f === 'rola' ? 3.3 : f === 'mortal' ? 2.9 : 2.8); this.andou = e; this.x += Math.sin(this.rumoE) * d; this.z += Math.cos(this.rumoE) * d; if (this.te < .3 && f !== 'mortal' && Math.floor(this.te * 60) % 3 === 0) L.fx.poeira(v(this.x, 0, this.z), .4, 3); if (L.tem.bote && this.te < .34) this.corta();
        if (this.te > .13 && pede('golpe')) { usa('golpe'); this.golpeia(2, cmd, { investida: true, m: f === 'mortal' ? 'voadora' : f === 'estrela' ? 'giratorio' : outro(['lateral', 'circular'], this.m) }); break; } if (this.te > (this.reserva > 0 ? .17 : .3) && saida()) break; if (this.te > (f === 'rola' ? .4 : .44)) this.livra(.2); break;
      }
      case 'defesa': {
        const e = this.esc; e.abre = Math.min(1, e.abre + dt / .16); e.forca = segue(e.forca, .35 + .65 * this.guarda / 100, .03, dt); if (e.bate >= 0) e.bate += dt; this.guarda = Math.min(100, this.guarda + 9 * dt);
        if (Math.abs(cmd.x) > .4 && this.te < .1) this.ang = cmd.x > 0 ? Math.PI / 2 : -Math.PI / 2; const p = this.mira(4, { x: 0, z: 0 }, true); if (p) { this.ang += giro(this.rumo(p) - this.ang) * (1 - Math.pow(.5, dt / .06)); this.lado = Math.sin(this.ang) >= 0 ? 1 : -1; }
        if (C.mov === 'defend') { if (this.recuo > 0) { this.recuo -= dt; } else { if (C.t > .47) { C.ritmo = 0; C.t = .47 + .035 * Math.sin(this.te * 4); } } }
        if (pede('golpe') && this.te > .06) { usa('golpe'); const n = this.absorveu; this.esc.forca = 0; this.golpeia(2, cmd, { m: 'ganchao', extra: 6 * Math.min(4, n) }); break; } if (pede('pulo')) { usa('pulo'); this.pula(cmd); break; }
        if (pede('esquiva') && this.podeEsquivar) { usa('esquiva'); this.esquiva(cmd); break; } if (!cmd.defesa && this.te > .16) { if (this.absorveu) this.onda(); else this.livra(.16); } break;
      }
      case 'onda': if (this.te > .5) this.livra(.24); break;
      case 'cura': this.passoCura(dt, cmd, saida); break;
      case 'poder': this.passoPoder(dt, cmd); break;
      case 'dor': if (C.mov === 'recuo') this.raizDe(); if (this.te > .13 && C.mov !== 'tonto') { if (cmd.defesa) { this.defende(); break; } if (pede('esquiva') && this.podeEsquivar) { usa('esquiva'); this.esquiva(cmd); break; } } if (this.te > this.trava) this.livra(.2); break;
      case 'caido': this.assenta(); if (this.vida <= 0) { if (L.herois.some(h => h.vida > 0)) { this.espera_(dt); break; } if (!this.morto && (L.herois.every(h => h.te > 1.1) || L.tr - L.trCaiu > .7 && (pede('golpe') || pede('esquiva')))) { for (const h of L.herois) h.morto = true; L.ev('derrota'); } break; } this.raizDe(); if (!this.levantando && this.y <= 0) { if (this.te > .62 && pede('esquiva')) { usa('esquiva'); this.rolaDoChao(cmd); break; } if (this.te > 1.2) this.levanta(1.3); } if (this.levantando && (C.acabou || C.t > C.dura(C.mov) - .16)) { this.invencivel = .9; this.livra(.26); } break;
      case 'vence': if (C.mov === 'vence' ? C.acabou || C.t > C.dura('vence') - .15 : C.mov !== 'relaxado') { C.segue('relaxado', { mescla: .45 }); this.tPose = this.te + 2.4; } else if (C.mov === 'relaxado' && this.te > this.tPose) C.toca('vence', { mescla: .35 }); break;
    }
    this.desliza(dt); this.cerca(); if (dt > 0) { this.real = segue(this.real, Math.hypot(this.x - this.xA, this.z - this.zA) / dt, .035, dt); this.xA = this.x; this.zA = this.z; } if (this.estado !== 'defesa') this.esc.forca = segue(this.esc.forca, 0, .04, dt);
    if (this.estado === 'caido') this.cai(dt); else if (this.y > 0 || this.vy > 0) { this.vy -= (this.estado === 'ar' || this.noAr ? PULO.peso : 15) * dt; this.y = Math.max(0, this.y + this.vy * dt); if (!this.y) this.pousa(); }
    this.tempoPoder(dt);
  }
  /** caiu, mas o amigo continua de pé: se ele parar ao lado por uns segundos, levanta */
  espera_(dt) { const L = this.L, a = this.quemAjuda = L.herois.find(h => h !== this && h.vida > 0 && h.y < .3 && h.dist(this) < 1.35 && /livre|defesa|cura/.test(h.estado)) || null; this.ajuda = limite(this.ajuda + (a ? dt / 2 : -dt / 4)); if (this.ajuda >= 1) this.renasce(.45); }
  /** levanta com parte da vida */
  renasce(k = .4) { const L = this.L; if (this.vida > 0) return; this.vida = Math.round(this.vidaMax * k); this.ajuda = 0; this.quemAjuda = null; this.morto = false; this.semDano = 0; this.invencivel = 1.6; this.y = this.vy = 0; if (this.estado !== 'caido') this.vai('caido'); this.levanta(1.35); L.fx.anel(v(this.x, .04, this.z), .4, 4.6, .5, this.cor); L.fx.raios(v(this.x, .8, this.z), 2.4, 30, this.cor, .5, .06); L.som.surge(); L.ev('levantou', this); }
  livra(m = .2) { this.vai('livre'); this.golpeAtual = null; this.noAr = false; this.lado = Math.sin(this.ang) >= 0 ? 1 : -1; this.anda = 0; this.corrida = 0; this.corpo.segue('parado', { mescla: m }); this.tGuarda = 4 + 4 * ale(); }

  /* andar: arranca, corre, freia. A passada acompanha a velocidade */
  corre(dt, cmd, forca) {
    const C = this.corpo, vel = 4.35 * this.f.vel * (this.ouro > 0 ? 1.42 : 1) * suave(.05, .85, forca), k = vel / Math.max(forca, .001), m = vel < 2.6 ? 'trote' : 'corre'; if (!this.corrida) this.anda = Math.max(this.anda, .25); this.anda = segue(this.anda, 1, .045, dt); this.corrida += dt; this.mx = cmd.x * k; this.mz = cmd.z * k * .82; const colado = this.L.inimigos.some(b => { if (!b.rival || b.morto || b.y > .5) return false; const dx = b.x - this.x, dz = b.z - this.z; if (Math.abs(dx) > FRENTE || Math.abs(dz) > .6 || this.mx * dx <= 0) return false; this.mx = 0; if (Math.abs(cmd.z) < .4) this.mz = Math.abs(dz) > .12 ? limite(dz * 5, -1.3, 1.3) : 0; return Math.abs(this.mz) < 1.4; }); /* já está ao lado do rival: para ali e entra na faixa dele */ this.x += this.mx * dt * this.anda; this.z += this.mz * dt * this.anda; if (Math.abs(cmd.x) > .15) this.lado = Math.sign(cmd.x);
    const alvo = Math.atan2(cmd.x || this.lado * .02, cmd.z * .72); this.ang += giro(alvo - this.ang) * (1 - Math.pow(.5, dt / .045)); if (colado || this.corrida > .25 && this.real < 1) { if (C.mov !== 'parado') C.segue('parado', { mescla: .2 }); return; }   // encostou na beira ou em alguém: não corre sem sair do lugar
    const ritmo = limite((this.corrida > .25 ? Math.min(vel, this.real + .3) : vel) / C.passada(m), .7, 2.05);
    if (C.mov === 'arranca' ? C.t > .33 : C.mov !== m && (C.mov === 'corre' || C.mov === 'trote' || m === 'trote')) C.segue(m, { mescla: .17, ritmo }); else if (C.mov !== m && C.mov !== 'arranca') C.toca('arranca', { de: .19, ritmo: 1.3, mescla: .11 }); if (C.mov === m) C.ritmo = ritmo;
  }
  /** parado: termina o que o corpo estava fazendo, volta à guarda e, de vez em quando, muda o jeito de esperar */
  descansa(dt) {
    const C = this.corpo, L = this.L, m = C.mov, correndo = m === 'corre' || m === 'trote' || m === 'arranca'; this.anda = segue(this.anda, 0, m === 'freia' ? .055 : .035, dt); if (this.anda > .02) { this.x += this.mx * this.anda * dt; this.z += this.mz * this.anda * dt; }
    if (correndo) { if (m === 'corre' && this.corrida > .3) { C.toca('freia', { ritmo: 1.25, mescla: .1 }); L.fx.poeira(v(this.x + Math.sin(this.ang) * .2, 0, this.z), .6, 6); } else C.segue('parado', { mescla: .22 }); this.tGuarda = 4 + 4 * ale(); }
    else if (m === 'freia' ? C.t > .4 : !C.volta && (C.acabou || C.t > C.dura(m) - .1)) C.segue('parado', { mescla: .3 }); else if (C.volta) { const calmo = L.calmaria > 2.6 && L.ativo; this.tGuarda -= dt; if (calmo && m !== 'relaxado' && this.te > 1.6) C.segue('relaxado', { mescla: .5 }); else if (!calmo && (m === 'relaxado' || this.tGuarda < 0)) { C.segue(m === 'relaxado' ? 'parado' : outro(['parado', 'ginga', 'guarda2'], m), { mescla: .38 }); this.tGuarda = 3.5 + 4 * ale(); } }
    this.corrida = 0; const f = this.lado > 0 ? Math.PI / 2 : -Math.PI / 2; this.ang += giro(f - this.ang) * (1 - Math.pow(.5, dt / .09));
  }
  /* pulo: um toque sobe, outro toque no ar dá o mortal, o golpe no ar é a voadora */
  pula(cmd, dois = false) {
    const L = this.L, C = this.corpo, f = Math.hypot(cmd.x, cmd.z); if (!dois) { this.chutes = 0; this.pulos = 1; if (this.estado !== 'livre' || f <= .12) { this.mx = cmd.x * 4.2; this.mz = cmd.z * 3.4; } } else this.pulos = 2; this.vai('ar'); this.noAr = false; this.golpeAtual = null; this.espera3 = null; this.desviou = false; this.y = Math.max(this.y, .02); this.vy = this.v0 = dois ? PULO.dois : PULO.sobe; this.corrida = 0; this.canso = Math.min(1, this.canso + .05);
    if (dois) { this.arco = null; C.toca('mortal', { de: .53, ritmo: -.95, mescla: .08 }); L.fx.anel(v(this.x, this.y + .1, this.z), .3, 1.7, .26, AR, .8); } else if (f > .3) { this.arco = [.2, .62]; C.toca('pulo', { de: .2, ritmo: 0, mescla: .1 }); } else { this.arco = [.28, .56]; C.toca('salto', { de: .28, ritmo: 0, mescla: .1 }); }
    L.som.salta(dois); L.fx.poeira(v(this.x, 0, this.z), .6, 6); L.ev('fez', 'pulo');
  }
  pousa() {
    const L = this.L, C = this.corpo, forte = Math.min(1, -this.vy / 8); this.vy = 0; if (this.estado === 'ar' || this.noAr) { C.vivo.pousa(1.5 * forte); L.fx.poeira(v(this.x, 0, this.z), .75, 8); L.som.pisa(forte); }
    if (this.estado === 'ar') { this.vai('livre'); this.lado = Math.sin(this.ang) >= 0 ? 1 : -1; this.anda = Math.min(1, Math.hypot(this.mx, this.mz) / (4.35 * this.f.vel)); C.ritmo = 1.25; if (C.mov === 'mortal') C.segue('parado', { mescla: .22 }); } this.noAr = false;
  }
  /** segurar o golpe acerta todos em volta: uns giram no ar, outros socam o chão e a terra treme */
  varre(cmd) { this.segurou = true; cmd.pede.golpe = 9; const m = this.f.seguro; this.golpeia(2, cmd, { m, abalo: m === 'martelao' }); this.L.ev('fez', 'borboleta'); this.L.fx.anel(this.ponto(v(0, .9, 0)), .5, 2.2, .24, this.cor, .8, false); }
  /** derrubado, a esquiva levanta rolando para o lado que a pessoa aponta: de frente ou por cima do ombro, conforme o corpo caiu */
  rolaDoChao(cmd) {
    const f = Math.hypot(cmd.x, cmd.z), L = this.L, C = this.corpo, de = C.mov === 'cai_frente' ? .12 : .3, r = this.rumoE = f > .25 ? Math.atan2(cmd.x, cmd.z) : this.ang + Math.PI, tras = Math.cos(r - this.ang) < -.01; this.ang = tras ? r + Math.PI : r; this.forma = 'rola'; this.vai('esquiva'); this.andou = 0; this.quanto = .65; this.recarga = this.f.recarga; this.desviou = false; this.cortados = new Set(); this.xE = this.x; this.zE = this.z; this.invencivel = .7;
    C.toca('rola', { de, ritmo: tras ? -.95 : 1.05, mescla: .15 }); L.som.lanca(); L.fx.poeira(v(this.x, 0, this.z), .9, 8);
  }

  get podeEsquivar() { return this.recarga <= 0 || this.reserva > 0; }
  /** agora é o instante do brilho? */
  get noTempo() { const q = this.espera3; return q !== null && q > BRILHO.em - BRILHO.antes && q < BRILHO.em + BRILHO.depois; }
  /** um botão, dois usos: um toque solta o poder, segurar cura. Só espera para decidir quando há vida para curar */
  querPoder(cmd) { const cura = this.vida <= this.vidaMax - 12 && this.energia >= CURA.minimo; if (cura && cmd.poder && cmd.tPoder >= .2) return 'cura'; if (cmd.pede.poder >= .3 || cura && cmd.poder) return ''; return 'poder'; }

  /** qual golpe sai agora: cada sequência é escolhida pela distância e não se repete em seguida */
  qual(i, alvo, perfeito) {
    if (perfeito) return outro(this.f.fim, this.m); const d = alvo ? this.dist(alvo) - alvo.raio : .75;
    if (!i || !this.seq) { const l = this.f.seq[d < .68 ? 'perto' : d > 1.25 ? 'longe' : 'medio'], q = l.filter(s => !this.usadas.includes(s[0] + s[2]) && s[2] !== this.fim_[0]); this.seq = (q.length ? q : l)[Math.floor(ale() * (q.length || l.length))]; this.usadas.push(this.seq[0] + this.seq[2]); if (this.usadas.length > 3) this.usadas.shift(); this.fim_ = [this.seq[2]]; }
    const m = this.seq[i]; return m === 'joelhada' && d > .75 ? 'frontal' : m;
  }
  golpeia(i, cmd, { m = null, investida = false, perfeito = false, ar = false, extra = 0, abalo = false } = {}) {
    const L = this.L, C = this.corpo; this.combo = i; this.espera3 = null; this.perfeito = perfeito; this.vai('golpe'); this.batidas = 0; this.andou = 0; this.ultimoGolpe = 0; this.alvo = this.mira(m === 'voadora' ? 3.7 : investida ? 3.4 : m === this.f.seguro && i === 2 && m === 'borboleta' || abalo ? 1.9 : 2.7, cmd); this.investida = investida; this.abalo = abalo; this.noAr = ar; this.extra = extra; this.m = m ??= this.qual(i, this.alvo, perfeito); const g = this.g = this.golpeAtual = GOLPE[m], p = C.ponto(m); L.ev('fez', m); this.tempos = C.ev[m].golpes.map(q => q.t).filter((t, k, l) => !k || t - l[k - 1] > .05);
    if (this.alvo) this.lado = this.alvo.x >= this.x ? 1 : -1; else if (Math.hypot(cmd.x, cmd.z) > .3) { this.ang = Math.atan2(cmd.x, cmd.z * .5); if (Math.abs(cmd.x) > .2) this.lado = Math.sign(cmd.x); } else this.ang = Math.atan2(this.lado, Math.cos(this.ang) * .3);   // bateu no ar no meio de uma virada: termina de virar
    const b = this.alvo, longe = b ? b.raio + Math.max(.3, p.z - TOQUE) : 0, falta = b ? this.dist(b) - longe : 0, solto = m === 'voadora' && !ar ? 1.7 : .32; if (b) this.chega(b, longe, investida ? Math.max(2.6, g.avanca) : g.avanca); else { this.px = Math.sin(this.ang) * solto; this.pz = Math.cos(this.ang) * solto; } this.de = ar ? .19 : Math.max(0, g.de - (falta > 1 && !investida ? .04 : 0)); if (ar) this.vy = Math.min(this.vy, 1.4); else if (m === 'voadora') { this.y = Math.max(this.y, .01); this.vy = 2.5; }
    C.toca(m, { de: this.de, mescla: i ? .1 : .085, ritmo: g.r * this.f.ritmo * (1 + .05 * (ale() - .5)) }); C.vivo.varia(i === 2 ? .6 : 1); this.canso = Math.min(1, this.canso + [.03, .04, .08][i]); L.som.vento([1, .85, .62][i]); if (perfeito) { L.som.tempo(); L.fx.anel(this.ponto(v(0, 1, .2)), .4, 2.8, .28, OURO, .9, false); } if (i === 2 || falta > .8) L.fx.poeira(v(this.x, 0, this.z), .7, 7);
  }
  acertar(g, k = 0) {
    const L = this.L, i = this.combo, m = this.m, ultimo = k === this.tempos.length - 1, p = this.ponto(this.corpo.ponto(m, k)), ouro = this.ouro > 0, certo = this.perfeito, abalo = this.abalo, volta = g.volta || abalo, tipo = certo ? 'tempo' : this.investida ? 'investida' : abalo ? 'abalo' : ESPECIAL[m] ? m : 'golpe' + i, dano = (DANO[m][k] + (ultimo ? this.extra : 0) + (this.investida && ultimo ? 4 : 0)) * (certo ? BRILHO.vale : 1) * (ouro ? 4 : 1) * this.forca, alcance = (abalo ? 2.05 : g.alcance) + (ouro ? .3 : 0), feridos = [], larg = g.larg + (ouro ? .3 : 0), derruba = g.lanca && ultimo, sobe = ouro || volta || this.y > .35 || m === 'ganchao' || m === 'voadora'; let n = 0, escapou = null; if (i === 1 && ultimo) this.espera3 = 0;
    for (const b of L.inimigos) {
      if (b.morto || b.intocavel || !(volta ? this.dist(b) < alcance + b.raio * .6 : this.alcanca(b, alcance, larg)) || this.y > b.alto + b.y + .3) continue; if (b.noCeu && !sobe) { escapou = b; continue; } const d = deLado(b.x - this.x, b.z - this.z, this.lado, b.rival ? .3 : .6), q = v(b.x - d.x * b.raio * .75, limite(p.y, .35, b.alto * .82) + b.y, b.z - d.z * b.raio * .75 + .12); if (!ouro && (this.combo === 0 && n >= 1 || this.combo === 1 && n >= 2)) continue; n++;
      const gelado = b.gelo > 0, r = b.leva(dano, { d, forca: g.forca * (ouro ? 1.6 : 1) * (ultimo ? 1 : .4), lanca: derruba || ouro, sobe: derruba ? g.sobe : 0, quebra: derruba, ponto: q, i, tipo, alto: g.alto, fator: certo ? 1.5 : 1, forte: certo }); L.fx.impacto(q, [.72, .9, 1.35][i] * (ultimo ? 1 : .7) * (certo || ouro ? 1.35 : 1), r === 'bloqueio' ? BRANCO : certo || ouro ? OURO : gelado ? GELO : this.cor, d, this.miolo); feridos.push(b);
      if (i === 2 && ultimo && r !== 'bloqueio') { const ardia = b.fogo || b.veneno; if (L.tem.presa) L.envenena(b); if (this.investida && L.tem.brasa || this.f.dom.id === 'brasa') L.incendeia(b); if (L.tem.estouro && ardia) L.estoura(b); }
    }
    if (escapou && !n) L.ev('alto', escapou);
    if (i === 2 && ultimo && n && this.f.dom.id === 'sede' && this.vida < this.vidaMax) { const q = 3 + Math.min(3, n); this.cura(q); L.ev('curou', q); for (const b of feridos.slice(0, 3)) L.fx.riscos.poe(v(b.x, 1, b.z), v(this.x, 1.1, this.z), .1, this.cor, .9); L.fx.brilho(v(this.x, 1, this.z), 1.9, .3, this.cor, .7); }
    if (i === 2 && ultimo && n && this.f.dom.id === 'corrente') L.corrente(this, feridos, 11 * this.f.forca, 2); if (abalo && ultimo) { const q = v(p.x, .04, p.z); L.fx.anel(q, .5, 5.2, .45, this.cor); L.fx.anel(q, .3, 3.4, .3, this.miolo, .8); L.fx.poeira(q.clone().setY(0), 2.3, 18); L.fx.lascas(q, 1.2, 22, this.folhas, .7); L.tremor = Math.max(L.tremor, .3); L.som.explode(.45); }
    if (i === 2 && ultimo && L.tem.lamina) L.lanca(this); if (certo && n && ultimo) { L.fx.raios(p, 2.6, 26, OURO, .4, .06); L.fx.anel(v(this.x, .03, this.z), .5, 4.6, .4, OURO, .8); L.lento = { k: .35, t: .22 }; L.noTempo++; L.ev('tempo', { p: p.clone() }); this.energia = Math.min(100, this.energia + 8); }
    for (const b of L.bolas) if (!b.nossa && Math.hypot(b.x - this.x - Math.sin(this.ang) * .7, b.z - this.z - Math.cos(this.ang) * .7) < 1.1) { L.rebate(b, this); n++; }
    for (const q of L.vasos) if (!q.quebrado && (volta ? Math.hypot(q.x - this.x, q.z - this.z) < alcance : this.alcanca({ x: q.x, z: q.z, raio: q.raio || .3 }, alcance, larg))) { L.bateVaso(q); n++; }
    if (n) { L.congela = Math.max(L.congela, g.para * (ultimo ? 1 : .5)); L.tremor = Math.max(L.tremor, [.05, .08, .2][i] * (ultimo ? 1 : .5)); if (i === 2 && ultimo) L.fx.anel(v(this.x, .03, this.z), .5, 3, .35, this.cor, .5); L.som.golpe([.8, 1, 1.35][i] * (ultimo ? 1 : .8)); if (this.noAr) { this.vy = Math.max(this.vy, 3.9); } if (!volta) this.corpo.vivo.bate(-Math.sin(this.ang), -Math.cos(this.ang), .1 + .06 * i, g.alto); }
  }
  /** acertou alguém: soma combo e energia */
  marca(dano, b, tipo, fator) { if (this.estado !== 'poder' && !this.tp) { this.energia = Math.min(100, this.energia + 6); const a = this.roubo; if (this.roubado && a < 100 && (this.roubo = Math.min(100, a + 4.5)) >= 100) this.L.ev('rouboPronto'); } this.L.somaCombo(dano, tipo, fator); }

  /** a forma muda com a direção: para a frente rola, para longe do inimigo dá o mortal sem tirar os olhos dele, para os lados do caminho dá a estrela */
  esquiva(cmd) {
    const L = this.L, C = this.corpo, f = Math.hypot(cmd.x, cmd.z), a = this.rumoE = f > .25 ? Math.atan2(cmd.x, cmd.z) : this.ang, b = this.mira(3.6, { x: 0, z: 0 }, true) || L.inimigos.find(q => q.rival && !q.morto && this.dist(q) < 4), foge = b && f > .25 && Math.abs(giro(this.rumo(b) - a)) > 1.95; this.forma = foge ? 'mortal' : Math.abs(Math.cos(a)) > .8 ? 'estrela' : 'rola'; this.ang = foge ? this.rumo(b) : a; if (Math.abs(Math.sin(this.ang)) > .2) this.lado = Math.sign(Math.sin(this.ang)); if (this.recarga > 0) this.reserva--; this.vai('esquiva'); this.andou = 0; this.quanto = 1; this.recarga = this.f.recarga; this.desviou = false; this.noAr = false; this.cortados = new Set(); this.xE = this.x; this.zE = this.z; this.espera3 = null; this.canso = Math.min(1, this.canso + .07); this.invencivel = Math.max(this.invencivel, .36);
    if (foge) C.toca('mortal', { de: .15, ritmo: 1.25, mescla: .08 }); else if (this.forma === 'estrela') C.toca('estrela', { de: .09, ritmo: 1.36, mescla: .08 }); else C.toca('rola', { de: .06, ritmo: 1.45, mescla: .075 });
    L.som.lanca(); L.fx.poeira(v(this.x, 0, this.z), .9, 8); this.auraK = .32; const x = this.x, z = this.z, r = this.rumoE; L.fx.solte(.32, t => { for (let i = 0; i < 9; i++) { const y = .25 + 1.35 * sorte(i * 3), k = t / .32; L.fx.riscos.poe(v(mix(x, this.x, k * .6), y, z + (sorte(i) - .5) * .5), v(mix(x, this.x, .5 + .5 * k) - Math.sin(r) * .2, y, mix(z, this.z, k) + (sorte(i) - .5) * .5), .035, this.cor, .8 * (1 - k)); } });
  }
  /** Bote cortante: a esquiva fere quem ela atravessa e passa o fogo e o veneno de um para o outro */
  corta() {
    const L = this.L, d = { x: Math.sin(this.ang), z: Math.cos(this.ang) }; for (const b of L.inimigos) { if (b.morto || b.intocavel || this.cortados.has(b) || this.dist(b) > b.raio + .72) continue; this.cortados.add(b); const p = v(b.x, Math.min(1, b.alto * .55), b.z + .15); b.leva(16, { d, forca: 2.5, ponto: p, i: 1, tipo: 'bote' }); L.fx.corta(1, p.clone().add(v(-d.x * 1.1, .55, -d.z * 1.1)), p.clone().add(v(d.x * 1.1, -.4, d.z * 1.1)), .2, AR, .24); L.fx.impacto(p, .7, AR, d); L.som.corte(); L.congela = Math.max(L.congela, .03); }
    const l = [...this.cortados].filter(b => !b.morto); if (l.some(b => b.fogo)) l.forEach(b => b.fogo || L.incendeia(b)); if (l.some(b => b.veneno)) l.forEach(b => b.veneno || L.envenena(b));
  }
  /** segurar o botão do poder: a energia vira vida aos poucos, e apanhar interrompe */
  comecaCura() { const L = this.L; this.vai('cura'); this.tPulso = CURA.espera; this.pulsos = 0; this.espera3 = null; this.corpo.toca('cura', { de: .06, volta: true, mescla: .2 }); L.som.abre(.3); if (L.tem.pele) { const p = v(this.x, .9, this.z); L.fx.anel(v(this.x, .04, this.z), .5, 5.4, .45, OURO); L.fx.anel(p, .4, 3.4, .35, OURO, .8, false); L.fx.folhas(v(this.x, 0, this.z), 22, [rgb('#ffe9a0'), rgb('#d9ef86'), rgb('#c9a23a')], 1.6); L.som.abre(1); for (const b of L.inimigos) if (!b.morto && !b.intocavel && this.dist(b) < 2.6) { const l = this.dist(b) || 1; b.leva(16, { d: { x: (b.x - this.x) / l, z: (b.z - this.z) / l }, forca: 7.5, lanca: true, ponto: v(b.x, 1, b.z), i: 2, tipo: 'pele' }); } } }
  passoCura(dt, cmd, saida) {
    const L = this.L, C = this.corpo, custo = CURA.energia * (L.tem.pele ? .5 : 1);
    this.tPulso -= dt; if (this.tPulso <= 0) { this.tPulso += CURA.pulso; this.energia = Math.max(0, this.energia - custo); this.cura(CURA.vida); this.pulsos++; this.auraK = 1; L.fx.brilho(v(this.x, 1, this.z), 2.3, .3, ROSA, .7); L.fx.anel(v(this.x, .04, this.z), 2.4, .5, .3, ROSA, .7); L.som.cura(this.pulsos); L.ev('curou', CURA.vida); }
    if (this.te > .12 && cmd.pede.esquiva < .24 && this.podeEsquivar) { cmd.pede.esquiva = 9; this.esquiva(cmd); return; } if (cmd.defesa && this.te > .12) { this.defende(); return; } if (this.te > .16 && (!cmd.poder || this.energia < custo || this.vida >= this.vidaMax)) this.livra(.2);
  }
  /** a escama dourada: dez segundos em que nada para o herói */
  dourado(t = 10) { const L = this.L, p = v(this.x, 1, this.z); this.ouro = t; this.vai('livre'); this.invencivel = 0; this.golpeAtual = null; L.congela = .18; L.tremor = .3; L.fx.impacto(p, 2.6, OURO, null, BRANCO); L.fx.raios(p, 4, 60, OURO, .6, .08); L.fx.anel(v(this.x, .04, this.z), .6, 9, .7, OURO); for (const b of L.inimigos) b.assusta?.(); L.ev('ouro', t); }
  passoOuro(dt) {
    const L = this.L, a = this.ouro; this.ouro = Math.max(0, a - dt); this.energia = Math.min(100, this.energia + 6 * dt); L.comboT = Math.max(L.comboT, 1.2); if (Math.ceil(a) !== Math.ceil(this.ouro)) L.ev('segundo', Math.ceil(this.ouro)); if (!this.ouro) { this.invencivel = 1.2; L.fx.anel(v(this.x, .04, this.z), .6, 6, .5, OURO); L.ev('ouroFim'); return; }
    // quem encosta sai voando
    for (const b of L.inimigos) if (!b.morto && !b.intocavel && b.estado !== 'voa' && this.dist(b) < this.raio + b.raio + .22) { const l = this.dist(b) || 1, d = { x: (b.x - this.x) / l, z: (b.z - this.z) / l }, p = v(b.x - d.x * .3, .9, b.z + .1); b.leva(52, { d, forca: 7, lanca: true, ponto: p, i: 2, tipo: 'atropelo' }); L.fx.impacto(p, 1.3, OURO, d, BRANCO); L.som.golpe(1.3); L.congela = Math.max(L.congela, .035); L.tremor = Math.max(L.tremor, .14); }
    for (const q of L.vasos) if (!q.quebrado && Math.hypot(q.x - this.x, q.z - this.z) < .75) L.bateVaso(q);
  }
  defende() { this.vai('defesa'); this.espera3 = null; this.absorveu = 0; this.recuo = 0; Object.assign(this.esc, { abre: 0, bate: -1 }); this.corpo.toca('defend', { de: .09, ritmo: 1.5, mescla: .07 }); this.L.som.abre(.5); }
  onda() { const L = this.L, n = Math.min(4, this.absorveu); this.vai('onda'); this.corpo.toca('defend', { de: 1.22, ritmo: 1.1, mescla: .08 }); this.absorveu = 0; this.esc.forca = 1; const p = v(this.x, 1, this.z); L.fx.anel(v(this.x, .04, this.z), .6, 6, .5, this.cor); L.fx.anel(p, .4, 3.6, .35, this.miolo, .8, false); L.fx.raios(p, 2.6, 34, this.cor); L.fx.poeira(v(this.x, 0, this.z), 2.2, 16); L.som.abre(1); L.tremor = .16; for (const b of L.inimigos) if (!b.morto && !b.intocavel && this.dist(b) < 2.7) { const l = this.dist(b) || 1; b.leva((8 + 7 * n) * this.forca, { d: { x: (b.x - this.x) / l, z: (b.z - this.z) / l }, forca: 7, lanca: true, ponto: v(b.x, 1, b.z), i: 2, tipo: 'onda' }); } for (const b of L.bolas) if (!b.nossa && Math.hypot(b.x - this.x, b.z - this.z) < 2.7) L.rebate(b, this); }

  /** w = de quem é o poder: o dele ou o que ele tomou */
  soltaPoder(cmd, w = this.seu) { const L = this.L; this.vai('poder'); this.pw = w; w.tp = null; if (w === this.roubado) { this.roubo = 0; L.ev('roubou', w.id); } else this.energia = 0; this.fasePoder = 0; this.golpeAtual = null; this.espera3 = null; this.invencivel = 9; this.alvo = this.mira(7.5, cmd) || this.mira(7.5, cmd, true); this.corpo.toca('power', { de: .34, mescla: .1, ritmo: 1.98 }); this.invoca = { t: .34 }; this.distPoder = this.alvo ? limite(this.dist(this.alvo), 1.5, 6.6) : 4.2; L.freio = .16; L.som.carga(.84); L.ev('poder'); }
  passoPoder(dt, cmd) {
    const L = this.L, C = this.corpo, S = C.ev.power.solta_poder;
    if (!this.fasePoder) { if (this.alvo && (this.alvo.morto || this.alvo.intocavel)) this.alvo = this.mira(7.5, cmd, true); if (this.alvo) { this.ang += giro(this.rumo(this.alvo) - this.ang) * (1 - Math.pow(.5, dt / .05)); this.distPoder = limite(this.dist(this.alvo), 1.5, 6.6); this.lado = this.alvo.x >= this.x ? 1 : -1; } L.escuro = 1; if (C.t >= S) { this.fasePoder = 1; C.ritmo = 1.12; const o = this.corpo.origem, w = this.pw || this.seu, alheio = w === this.roubado; w.tp = { ev: C.ev.power, origem: o, maos: C.rastros.maos, d: 0, F: C.ev.power.poder_ate - S, x: this.x, z: this.z, ang: this.ang, alvo: this.alvo, dist: this.distPoder, f1: false, f2: false, t: S, saltos: L.tem.serpente && !alheio ? conta(L.tem, 'veneno') : 0, forca: alheio ? .85 : 1 }; L.freio = .3; L.congela = .05; L.tremor = .32; L.som.poder(w.f.golpe, w.tp.F); L.fx.folhas(v(this.x, 0, this.z), 26, w.folhas, 1.7); this.vx -= Math.sin(this.ang) * 1.6; this.vz -= Math.cos(this.ang) * 1.6; } }
    else { L.escuro = C.t < 2.75 ? .8 : 0; if (C.t > 2.45) L.freio = 1;
      // com o poder no ar, o outro já pode sair: é assim que os dois se encontram
      if (C.t > S + .32 && L.ativo) { const p = cmd.pede, dele = this.pw === this.roubado; if (p.roubo < .24 && this.roubado && !dele && this.roubo >= 100) { p.roubo = 9; this.soltaPoder(cmd, this.roubado); return; } if (p.poder < .24 && dele && this.energia >= 100) { p.poder = 9; this.soltaPoder(cmd); return; } if (p.troca < .24 && this.podeTrocar) { p.troca = 9; L.freio = 1; this.trocaPar(cmd); return; } }
      if (C.t > 3.04) { this.invencivel = .5; this.livra(.26); } }
  }
  /** o poder continua depois que ele já voltou à guarda */
  tempoPoder(dt) { for (const w of this.fontes) if (w.tp) this.umPoder(dt, w); }
  umPoder(dt, w) {
    const q = w.tp, L = this.L, P = w.f.poder.partes; if (q.saltos > 0 && q.f2 && q.d > (P ? P.at(-1).em : 1.05) + .19 && this.salta(q, w)) return; q.d += dt * 1.12; q.t += dt * 1.12; if (q.alvo && !q.alvo.morto && q.d < .36) { q.ang = Math.atan2(q.alvo.x - q.x, q.alvo.z - q.z); q.dist = limite(Math.hypot(q.alvo.x - q.x, q.alvo.z - q.z), 1.95, 7); const lx = limite(q.x + Math.sin(q.ang) * q.dist, L.limites[0] + .6, L.limites[1] - .6) - q.x, lz = limite(q.z + Math.cos(q.ang) * q.dist, -1.95, 2.05) - q.z; q.ang = Math.atan2(lx, lz); q.dist = Math.max(1.3, Math.hypot(lx, lz)); }   // empurra quem está colado: a serpente precisa de espaço
    const s = Math.sin(q.ang), c = Math.cos(q.ang), ax = q.x + s * q.dist, az = q.z + c * q.dist, d = { x: s, z: c };
    const fora = b => b.morto || b.intocavel && !(q.salto && b === q.alvo && b.estado === 'caido');
    if (P) { this.partesDoPoder(q, P, fora, ax, az, d, w); if (q.d > q.F + .8) w.tp = null; return; }
    if (!q.f1 && q.d > .36) { q.f1 = true; L.tremor = .14; for (const b of L.inimigos) { if (fora(b)) continue; const dx = b.x - q.x, dz = b.z - q.z, f = dx * s + dz * c, l = Math.abs(dx * c - dz * s); if (b === q.alvo || f > 0 && f < q.dist + .5 && l < .85) { b.leva((b === q.alvo ? 18 : 22) * q.forca, { d, forca: b === q.alvo ? 0 : 4, poder: true, ponto: v(b.x, .9, b.z), i: 1, prende: b === q.alvo ? .85 : 0, tipo: 'poder' }); } } }
    if (q.alvo && !q.alvo.morto && q.f1 && !q.f2 && q.alvo.preso !== undefined) { q.alvo.x = mix(q.alvo.x, ax, .3); q.alvo.z = mix(q.alvo.z, az, .3); }
    if (!q.f2 && q.d > 1.05) { q.f2 = true; const p = v(ax, 1.05, az); L.congela = .1; L.tremor = .42; L.fx.impacto(p, 2.1, w.cor, null, w.miolo); L.fx.anel(v(ax, .04, az), .6, 7, .55, w.cor); L.fx.raios(p, 3, 40, w.cor, .5, .07); L.fx.nuvem(p, 1.1, 14, 0, .7, .6); L.fx.folhas(v(ax, 0, az), 30, w.folhas, 2); L.som.explode(1); L.ev('explode'); for (const b of L.inimigos) { if (fora(b)) continue; const dx = b.x - ax, dz = b.z - az, l = Math.hypot(dx, dz); if (b === q.alvo || l < 2.5) { b.leva((b === q.alvo ? 72 : 48) * q.forca, { d: l > .3 ? { x: dx / l, z: dz / l } : d, forca: 6, lanca: true, quebra: true, poder: true, ponto: v(b.x, 1, b.z), i: 2, tipo: 'poder' }); if (L.tem.presa) L.envenena(b); } } for (const w of L.vasos) if (!w.quebrado && Math.hypot(w.x - ax, w.z - az) < 2.6) L.bateVaso(w); q.ax = ax; q.az = az; L.marcaPoder(w, ax, az); }
    if (q.d > q.F + .8) w.tp = null;
  }
  /** poder em etapas: cada parte fere quem está na faixa (larg) ou em volta do alvo (raio), e pode congelar, queimar ou derrubar */
  partesDoPoder(q, P, fora, ax, az, d, D) {
    const L = this.L, s = d.x, c = d.z, W = D.f.poder.larg; if (q.preso && !q.preso.morto && !q.f2) { q.preso.x = mix(q.preso.x, ax, .25); q.preso.z = mix(q.preso.z, az, .25); }
    while ((q.feitos ??= 0) < P.length && q.d > P[q.feitos].em) {
      const p = P[q.feitos++], fim = q.feitos === P.length, alvo = v(ax, 1.05, az), pegos = []; L.tremor = Math.max(L.tremor, fim ? .42 : .2); L.congela = Math.max(L.congela, fim ? .09 : .035);
      for (const b of L.inimigos) {
        if (fora(b)) continue; const dx = b.x - q.x, dz = b.z - q.z, f = dx * s + dz * c, l = Math.abs(dx * c - dz * s), r = Math.hypot(b.x - ax, b.z - az), meu = b === q.alvo; if (!(meu || (p.raio ? r < p.raio : f > -.3 && f < q.dist + .9 && l < W + b.raio * .5))) continue; pegos.push(b);
        const w = p.raio && !meu ? Math.max(r, .01) : 0, res = b.leva((meu ? p.dano : p.outros) * this.f.forca * q.forca, { d: w ? { x: (b.x - ax) / w, z: (b.z - az) / w } : d, forca: p.lanca ? 6 : p.gela ? 0 : 1.6, lanca: !!p.lanca, quebra: fim, poder: true, ponto: v(b.x, .95 + b.y, b.z + .1), i: fim ? 2 : 1, prende: p.lanca ? 0 : p.gela || .34, tipo: 'poder' }); if (meu) q.preso = b; if (res === 'fim') continue;
        if (p.puxa && !b.morto) { const k = b.rival ? .35 : .85; b.vx += (ax - b.x) * k * 7; b.vz += (az - b.z) * k * 7; } if (p.gela) L.gela(b, p.gela, true); if (p.queima) L.incendeia(b); if (p.tonteia && !p.lanca) b.atordoa?.(p.tonteia); if (fim && L.tem.presa) L.envenena(b);
      }
      if (p.salta) L.corrente({ x: ax, y: .2, z: az, cor: D.cor }, pegos, p.outros * .7 * this.f.forca * q.forca, 1, 4.6);
      if (fim) { q.f2 = true; q.ax = ax; q.az = az; L.fx.impacto(alvo, 2.1, D.cor, null, D.miolo); L.fx.anel(v(ax, .04, az), .6, 7, .55, D.cor); L.fx.raios(alvo, 3, 40, D.cor, .5, .07); L.fx.folhas(v(ax, 0, az), 30, D.folhas, 2); L.som.explode(1); L.ev('explode'); L.marcaPoder(D, ax, az); } for (const w of L.vasos) if (!w.quebrado && (p.raio ? Math.hypot(w.x - ax, w.z - az) < p.raio + .3 : Math.abs((w.x - q.x) * c - (w.z - q.z) * s) < W + .3 && (w.x - q.x) * s + (w.z - q.z) * c > 0 && Math.hypot(w.x - q.x, w.z - q.z) < q.dist + 1.2)) L.bateVaso(w);
    }
  }
  /** Serpente faminta: de onde ela mordeu, pula no próximo. Sem mais ninguém por perto, morde o mesmo outra vez */
  salta(q, w) {
    const L = this.L, longe = b => Math.hypot(b.x - q.ax, b.z - q.az), vale = b => !b.morto && b.vida > 0 && (!b.intocavel || b.estado === 'caido') && longe(b) < 8; let m = null; for (const b of L.inimigos) if (vale(b) && b !== q.alvo && (!m || longe(b) < longe(m))) m = b; if (!m && q.alvo && vale(q.alvo)) m = q.alvo; if (!m) { q.saltos = 0; return false; }
    let x = q.ax, z = q.az, l = Math.hypot(m.x - x, m.z - z); if (l < 1.6) { const a = l > .2 ? Math.atan2(m.x - x, m.z - z) : q.ang; x = m.x - Math.sin(a) * 1.9; z = limite(m.z - Math.cos(a) * 1.9, -1.9, 2); l = Math.hypot(m.x - x, m.z - z); }
    w.tp = { ev: q.ev, origem: q.origem, maos: q.maos, d: 0, F: q.F, x, z, ang: Math.atan2(m.x - x, m.z - z), alvo: m, dist: Math.max(1.4, l), f1: false, f2: false, t: q.t, saltos: q.saltos - 1, salto: true, forca: Math.max(.4, q.forca * .7) }; L.som.poder(w.f.golpe, q.F); L.fx.folhas(v(x, 0, z), 18, w.folhas, 1.4); return true;
  }

  /** d = direção do empurrão. Devolve 'bloqueio', 'perfeito', 'nada' ou 'dano' */
  leva(dano, op) { const L = this.L, a = L.heroi; L.heroi = this; const r = this.leva_(L.danoMais > 1 ? Math.round(dano * L.danoMais) : dano, op); L.heroi = a; return r; }
  leva_(dano, { d, forca = 3, derruba = false, quem = null, ponto = null, corDoGolpe = FOGO, semDefesa = false, noAr = false, segue = false }) {
    const L = this.L; if (this.morto || this.vida <= 0 || this.estado === 'vence' || !L.ativo) return 'nada'; if (this.ouro > 0) { L.fx.anel(v(this.x, 1, this.z), .6, 2.2, .2, OURO, .8, false); return 'nada'; } dano *= L.brando ?? 1; ponto ??= v(this.x + d.x * -.3, 1, this.z - d.z * .3);
    if (this.y > NO_ALTO && !noAr) { if (!this.desviou && this.estado !== 'caido') { this.desviou = true; this.energia = Math.min(100, this.energia + 8); L.ev('desvio'); } return 'nada'; }
    if (this.invencivel > 0) { if (this.estado === 'esquiva' && this.te < .3 && !this.desviou) { this.desviou = true; this.energia = Math.min(100, this.energia + (L.tem.passo ? 22 : 10)); if (L.tem.passo) { L.camara = 1.5; L.fx.anel(v(this.x, 1, this.z), .5, 7, .5, AR, .8, false); L.som.lento(); } L.ev('desvio'); } return 'nada'; } this.desviou = false;
    if (this.estado === 'defesa' && !semDefesa) {
      const p = v(this.x - d.x * .85, 1.1, this.z - d.z * .85), perfeito = this.te < .2; this.esc.bate = 0; this.absorveu++; this.corpo.toca('defend', { de: .56, ritmo: 1.2, mescla: .04 }); this.recuo = .22; this.vx += d.x * (perfeito ? .6 : 2.2); this.vz += d.z * (perfeito ? .6 : 2.2); L.fx.impacto(p, perfeito ? 1.7 : 1.05, perfeito ? OURO : this.cor, { x: -d.x, z: -d.z }); L.som.bloqueio(perfeito); L.congela = perfeito ? .11 : .05; L.tremor = Math.max(L.tremor, .07);
      if (perfeito) { this.energia = Math.min(100, this.energia + 24); L.lento = { k: .3, t: .28 }; L.fx.anel(p, .3, 3.2, .4, OURO, .9, false); quem?.atordoa?.(1.5); if (quem && this.f.dom.id === 'gelo') L.gela(quem, 2.3); if (L.tem.contragolpe) this.contra(quem); L.ev('perfeito', { p, bola: !quem }); return 'perfeito'; }
      if (quem && L.tem.espinhos) { const q = v(quem.x + d.x * .3, .95, quem.z + d.z * .3 + .1); L.fere(quem, 18, 'forte'); L.fx.impacto(q, .8, OURO, { x: -d.x, z: -d.z }); for (let i = 0; i < 5; i++) L.fx.corta(1, p, q.clone().add(v((sorte(i) - .5) * .7, (sorte(i * 3) - .5) * .9, 0)), .09, OURO, .16); if (conta(L.tem, 'fogo')) L.incendeia(quem); if (conta(L.tem, 'veneno')) L.envenena(quem); }
      this.energia = Math.min(100, this.energia + 12); this.guarda -= (dano * 1.9 + 6) * this.f.guarda; L.ev('bloqueio', { p }); if (this.guarda <= 0) { this.guarda = 60; this.esc.forca = 0; this.absorveu = 0; this.vai('dor'); this.trava = 1.1; this.corpo.toca('tonto', { de: .58, ritmo: 1.1, volta: true, mescla: .12 }); L.fx.raios(p, 2, 26, this.cor); L.som.quebra(); L.ev('guardaQuebrada', { p }); } return 'bloqueio';
    }
    this.vida = Math.max(0, this.vida - dano); if (!this.vida && L.salva?.(this)) derruba = true; this.energia = Math.min(100, this.energia + 5); this.semDano = 0; L.sofrido += dano; L.perde(); this.espera3 = null; this.corpo.clarao = 1; this.golpeAtual = null; L.fx.impacto(ponto, .7 + dano * .03, corDoGolpe, d); L.som.apanha(dano); L.congela = Math.max(L.congela, .04 + dano * .002); L.tremor = Math.max(L.tremor, .1 + dano * .008); this.vx += d.x * forca; this.vz += d.z * forca; L.numero(ponto, Math.round(dano), 'nosso'); L.ev('apanhou', { dano });
    const solto = this.y > .15; this.noAr = false; this.mx = this.mz = 0; this.corrida = 0;
    if (this.vida <= 0 || derruba || solto) { this.vai('caido'); this.invencivel = 9; this.solto = true; this.y = Math.max(this.y, .03); this.vy = Math.max(Math.min(this.vy, 2.6), 1.7 + forca * .1 + .5 * ale()); this.desaba(d, .5 + forca * .12); if (this.vida <= 0) { this.ajuda = 0; L.trCaiu = L.tr; if (L.herois.some(h => h.vida > 0)) L.ev('amigoCaiu', this); else { L.lento = { k: .22, t: 1.0 }; L.ev('caiu'); } } }
    else { this.vai('dor'); this.trava = dano > 11 ? .42 : .3; this.invencivel = segue ? .12 : .55; this.rMov = null; const a = Math.atan2(-d.x, -d.z); if (Math.abs(giro(a - this.ang)) < 1.9) this.ang = a; this.sofreu = dano > 11 ? 'recuo' : outro(['hit', 'hit2', 'recuo'], this.sofreu); this.corpo.toca(this.sofreu, { mescla: /estrela|rola|mortal/.test(this.corpo.mov) ? .14 : .06, ritmo: this.sofreu === 'recuo' ? .85 : 1.1 }); this.corpo.vivo.bate(d.x, d.z, .55 + dano * .035, .8); }
    return 'dano';
  }
  cura(q) { this.vida = Math.min(this.vidaMax, this.vida + q); }
  /** Contragolpe: a defesa perfeita estoura para todos os lados. Quem bateu fica tonto no lugar; o resto voa */
  contra(quem) { const L = this.L, p = v(this.x, 1, this.z); L.fx.anel(v(this.x, .04, this.z), .6, 6.4, .5, OURO); L.fx.raios(p, 3, 36, OURO); L.fx.poeira(v(this.x, 0, this.z), 2, 14); L.som.abre(1); L.tremor = .2; for (const b of L.inimigos) if (!b.morto && !b.intocavel && this.dist(b) < 2.9) { const l = this.dist(b) || 1; if (b === quem) { L.fere(b, 32, 'forte'); continue; } b.leva(32, { d: { x: (b.x - this.x) / l, z: (b.z - this.z) / l }, forca: 7, lanca: true, ponto: v(b.x, 1, b.z), i: 2, tipo: 'contra' }); } }

  desenha(dt) {
    this.desenhaExtras(dt); const C = this.corpo, L = this.L, g = C.grupo; this.pisadas(dt, true);
    const a = this.vira(dt, true); C.aplica(this.mundo()); g.position.set(this.x, this.y, this.z); g.rotation.y = a; g.updateMatrixWorld(true); this.auraK = segue(this.auraK, this.energia >= 100 && this.livre ? .0 : 0, .1, dt); const protegido = this.invencivel > 0 && this.invencivel < 1.2 && this.estado === 'livre' && this.semDano < 1.4; C.u.brilho.value = this.ouro > 0 ? (this.ouro < 3 && Math.floor(this.ouro * 7) % 2 ? .12 : .5 + .16 * Math.sin(L.t * 9)) : this.estado === 'cura' ? .3 + .14 * Math.sin(L.t * 12) : this.estado === 'esquiva' ? .55 * (1 - this.te / .4) : this.estado === 'poder' && !this.fasePoder ? .16 + .3 * suave(.6, 2, C.t) : protegido ? .26 + .2 * Math.sin(L.t * 22) : segue(C.u.brilho.value, 0, .06, dt);   // ninguém o acerta por um instante depois de levantar: ele brilha, sem sumir da tela
    for (const w of this.fontes) {
      const o = {}, q = w.tp, dele = w === this.seu, x = { ev: q?.ev || C.ev.power, origem: q?.origem || C.origem, golpe: w.f.golpe }, carrega = this.estado === 'poder' && w === (this.pw || this.seu) && !this.fasePoder; if (!q && !dele && !carrega && w.quieto) continue; w.quieto = !q && !carrega;
      if (q) { w.gp.position.set(q.x, 0, q.z); w.gp.rotation.y = q.ang; x.alvo = v(0, 1, q.dist); o.poder = { d: q.d, F: q.F, x, maos: q.salto ? null : q.maos || C.rastros.maos, t: q.t }; } else { w.gp.position.set(this.x, this.y, this.z); w.gp.rotation.y = this.ang; }
      w.gp.updateMatrixWorld(true); if (carrega || this.estado === 'poder' && w === this.pw && C.t < C.ev.power.solta_poder + .12) { x.maos = w.gp.worldToLocal(C.onde('hand_l').add(C.onde('hand_r')).multiplyScalar(.5)); o.carga = { t: C.t, x }; } if (dele && (this.estado === 'golpe' || this.estado === 'cena' && this.m)) o.corte = { t: C.t, l: C.golpe[this.m] }; if (dele && this.esc.forca > .01) o.escudo = this.esc; w.poder.quadro(L.t, o);
    }
    this.desenhaSaida(dt);
  }
  /** o parceiro que acabou de sair salta para trás e se desfaz em luz */
  desenhaSaida(dt) {
    const q = this.sai; if (!q) return; const C = q.corpo, g = C.grupo, u = (q.t += dt) / .5; if (u >= 1 || C === this.corpo) { if (C !== this.corpo) g.visible = false; C.u.some.value = 0; this.sai = null; return; }
    C.passo(dt); C.aplica(); const d = 2.3 * impulso(u); g.position.set(q.x + Math.sin(q.rumo) * d, q.y * (1 - u) + 2.6 * u * (1 - u), q.z + Math.cos(q.rumo) * d * .4 - .5 * u); g.rotation.y = q.ang; C.u.some.value = suave(.35, 1, u); g.updateMatrixWorld(true);
  }
  /** o que o corpo precisa saber para reagir: onde está, para quem olha e o quanto está cansado */
  mundo() { let b = null, n = 7; for (const q of this.L.inimigos) if (!q.morto && q.estado !== 'espera' && q.estado !== 'fora') { const d = this.dist(q); if (d < n) { n = d; b = q; } } return { x: this.x, y: this.y, z: this.z, ang: this.angV ?? this.ang, alvo: b && this.estado !== 'vence' ? { x: b.x, y: b.y + b.alto * .82, z: b.z } : null, cansa: Math.min(1, .75 * Math.pow(1 - this.vida / this.vidaMax, 1.5) + .6 * this.canso) }; }
}

/** brilho dourado, cura e o anel que fecha para marcar o tempo do terceiro golpe */
Heroi.prototype.desenhaExtras = function (dt) {
  const L = this.L, { quadros, riscos } = L.fx, C = this.corpo, t = L.t, k = this.kOuro = segue(this.kOuro || 0, this.ouro > 0 ? 1 : 0, .07, dt), p = v(this.x, 1 + .2 * k + this.y, this.z); C.grupo.scale.setScalar(1 + .24 * k); C.u.ouro.value = k * (this.ouro > 0 && this.ouro < 3 && Math.floor(this.ouro * 7) % 2 ? .25 : 1); C.u.fogo.value.copy(this.corFogo); C.u.contorno.value.copy(this.corContorno);
  if (k > .01) { const f = k * (this.ouro > 0 && this.ouro < 3 ? .45 + .55 * Math.abs(Math.sin(this.ouro * 11)) : 1); C.u.fogo.value.lerp(DOURADO, k); C.u.contorno.value.lerp(DOURADO, k * .8); quadros.poe(p, 3.3, OURO, .42 * f); quadros.poe(p, 4.4, OURO, .5 * f, RAIOS, t * .7); quadros.poe(p, 3.4, BRANCO, .22 * f, RAIOS, -t * 1.1); quadros.poe(v(this.x, .03, this.z), 2.6 + .2 * Math.sin(t * 8), OURO, .85 * f, ANEL + 10); for (let i = 0; i < 16; i++) { const q = t * 1.3 + sorte(i), n = Math.floor(q), u = q - n, a = TAU * sorte(i * 3 + n * 7), r = .45 + .5 * sorte(i * 5 + n), x = this.x + Math.cos(a) * r, z = this.z + Math.sin(a) * r * .7, y = .1 + 2.4 * u; riscos.poe(v(x, y - .22, z), v(x, y, z), .05, i % 3 ? OURO : BRANCO, f * Math.sin(Math.PI * u)); } if (L.fx.luz.f < 7 * f) { L.fx.luz.p.copy(p); L.fx.luz.cor = OURO; L.fx.luz.f = 7 * f; } }
  if (this.estado === 'cura') { const f = suave(0, .25, this.te); quadros.poe(p, 2.2, VERDE, .32 * f); for (let i = 0; i < 2; i++) { const u = (t * 1.1 + i * .5) % 1; quadros.poe(v(this.x, .03, this.z), 2.7 * (1 - u) + .5, VERDE, .7 * u * f, ANEL + 10); } for (let i = 0; i < 20; i++) { const q = t * 1.5 + sorte(i), n = Math.floor(q), u = q - n, a = TAU * sorte(i * 3 + n * 7) + u * 2.4, r = .85 * (1 - u * .62), x = this.x + Math.cos(a) * r, z = this.z + Math.sin(a) * r * .7, y = .05 + 1.9 * u; riscos.poe(v(x - Math.sin(a) * -.05, y - .17, z), v(x, y, z), .055, i % 3 ? VERDE : ROSA, f * Math.sin(Math.PI * u) * 1.1); } }
  const q = this.espera3; if (q !== null && q > .06 && q < BRILHO.em + BRILHO.depois && (this.estado === 'golpe' || this.estado === 'livre')) { const u = limite((q - .06) / (BRILHO.em - .06)), c = this.ponto(v(0, 1.02, .22)); quadros.poe(c, mix(2.7, .75, u), OURO, .25 + .75 * u, ANEL); if (u >= 1) quadros.poe(c, .75, BRANCO, 1, ANEL); }
};

/** a escama dourada: redonda em cima, ponta embaixo, com a quilha no meio e sulcos que acompanham a borda */
function escama() {
  const A = 30, B = 22, p = [], ix = []; for (const l of [1, -1]) { const base = p.length / 3; for (let i = 0; i <= A; i++) for (let j = 0; j <= B; j++) { const q = i / A, u = j / B * 2 - 1, w = .31 * (q < .4 ? Math.sqrt(1 - Math.pow(1 - q / .4, 2)) : Math.pow(Math.cos((q - .4) / .6 * Math.PI / 2), .72)), r = Math.max(Math.abs(u), Math.abs(q - .42) / .58), cheia = Math.max(0, 1 - Math.max(u * u, Math.pow(r, 6))); p.push(u * w, .36 - q * .78, l * (.085 * Math.pow(cheia, .5) + .042 * Math.exp(-(Math.pow(u * w / .03, 2))) * Math.sqrt(cheia) + .006 * Math.sin(r * 26) * Math.min(1, cheia * 3))); } for (let i = 0; i < A; i++) for (let j = 0; j < B; j++) { const a = base + i * (B + 1) + j, b = a + 1, c = a + B + 1, d = c + 1; l > 0 ? ix.push(a, c, b, b, c, d) : ix.push(a, b, c, b, d, c); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); return g;
}

/* ---------- bonecos de treino ---------- */
export const JEITO = { normal: { vida: 44, alto: 1.62, dano: 10, espera: [.55, 1.35], mira: .5, vel: 2.9 }, atirador: { vida: 36, alto: 1.7, dano: 12, espera: [1, 2], mira: .7, vel: 2.5 }, pesado: { vida: 150, alto: 2.35, dano: 23, espera: [1.1, 2.1], mira: .78, vel: 2.2 },
  escudeiro: { vida: 62, alto: 1.8, dano: 13, espera: [.8, 1.6], mira: .72, vel: 2.6 }, voador: { vida: 30, alto: 1.5, dano: 12, espera: [1, 2.1], mira: .8, vel: 3.2 }, faisca: { vida: 46, alto: 1.5, dano: 14, espera: [.3, .8], mira: .9, vel: 2.4 },
  vulto: { vida: 54, alto: 1.62, dano: 12, espera: [.9, 2], mira: 1.45, vel: 2.7 }, kokeshi: { vida: 58, alto: 1.66, dano: 11, espera: [.8, 1.7], mira: .72, vel: 2.3 }, kokeshinha: { vida: 24, alto: 1.02, dano: 6, espera: [.7, 1.7], mira: .46, vel: 3.2 }, lanterna: { vida: 34, alto: 1.95, dano: 0, espera: [3, 5], mira: 1, vel: 2.7 } };
/** a lanterna viva por perto: quem ela ilumina quase não se machuca */
const guardado = b => { const g = b.guardiao; if (!g) return false; if (!g.morto && g.guarda && Math.hypot(g.x - b.x, g.z - b.z) < 6.5) return true; b.guardiao = null; return false; };
export class BonecoIA extends Ente {
  constructor(L, tipo, x, z, { manso = false, atraso = 0, de = 'ceu' } = {}) {
    super(L, x, z); this.tipo = tipo; this.j = JEITO[tipo]; this.vida = this.vidaMax = this.j.vida; this.raio = TIPOS[tipo].raio; this.alto = this.j.alto; this.manso = manso; this.b = fazCorpo(L.cena, tipo, L.pele); this.cacos = this.b.T.cacos.map(rgb); this.corAviso = tipo === 'pesado' && !L.pele ? ROXO : L.pele === 'sombra' ? rgb('#d79aff') : L.pele ? rgb('#8fd0ff') : FOGO; this.b.grupo.visible = false; this.peso = tipo === 'pesado' ? 4 : 1; this.espera = ac(...this.j.espera); this.pulo = ac(0, .4); this.atraso = atraso; this.estado = 'espera'; this.lugar = ac(0, TAU); this.poise = 0; this.boneco = true; this.de = de; this.ang = this.rumo(L.heroi); this.mostraVida = 0; this.intocavel = true; this.fogo = this.veneno = null; this.cinza = this.gelo = 0;
  }
  /** larga o que está fazendo: o herói ficou dourado ou o boneco pegou fogo */
  assusta() { if (['mira', 'ataca', 'recupera'].includes(this.estado)) { this.solta(); const b = this.b; b.gira = b.torce = 0; this.vai('segue'); } }
  atordoa(t) { if (this.morto) return; this.vai('tonto'); this.tTonto = t; this.solta(); }
  solta() { if (this.ficha) { this.ficha = false; this.L.fichas--; } this.aviso && (this.aviso.vida = Math.min(this.aviso.vida, 0)); this.aviso = null; }
  /** salta em direção a (tx, tz) */
  salta(dt, tx, tz, vel = this.j.vel) { const T = this.tipo === 'pesado' ? .62 : .44; this.pulo += dt; if (this.pulo > T) { this.pulo = 0; this.b.vE -= 3.2; if (this.tipo === 'pesado') { this.L.fx.poeira(v(this.x, 0, this.z), .9, 8); this.L.tremor = Math.max(this.L.tremor, .05); } this.L.som.pula(this.tipo === 'pesado' ? .6 : 1); } const u = this.pulo / T, ar = u > .22; this.y = ar ? Math.sin((u - .22) / .78 * Math.PI) * (this.tipo === 'pesado' ? .28 : .24) : 0; this.b.esmaga += ar ? 0 : -.4 * dt; if (ar) { const dx = tx - this.x, dz = tz - this.z, l = Math.hypot(dx, dz); if (l > .08) { const p = Math.min(l, vel * dt * 1.28); this.x += dx / l * p; this.z += dz / l * p; } } }
  passo(dt) {
    const L = this.L, H = L.heroi, b = this.b; this.te += dt; this.mostraVida = Math.max(0, this.mostraVida - dt); b.passo(dt); if (this.preso > 0) { this.preso -= dt; if (!(this.gelo > 0)) b.ix += Math.sin(L.t * 60) * .03; this.desliza(dt); return; }
    const olha = (k = .08) => { this.ang += giro(this.rumo(H) - this.ang) * (1 - Math.pow(.5, dt / k)); }, d = this.dist(H); b.torce = segue(b.torce, 0, .05, dt); b.recua = segue(b.recua, 0, .05, dt); b.incha = segue(b.incha, 0, .06, dt); b.levanta = segue(b.levanta, 0, .07, dt);
    if (this.proprio?.(dt, H, d, olha)) { this.desliza(dt); if (this.estado !== 'espera' && this.estado !== 'surge') this.cerca(.6); return; }   // cada inimigo da montanha cuida dos momentos que são só dele
    switch (this.estado) {
      case 'espera': if (this.te >= this.atraso) { this.vai('surge'); b.grupo.visible = true; L.fx.brilho(v(this.x, .05, this.z), 2.2, .5, ROXO, .8, ANEL + 10); L.som.surge(); this.y = 5; } break;
      case 'surge': { const u = limite(this.te / .36); this.y = 5 * (1 - u * u); if (u >= 1) { this.y = 0; if (!this.pousou) { this.pousou = true; b.vE -= 7; L.fx.poeira(v(this.x, 0, this.z), 1.2, 11); L.fx.nuvem(v(this.x, .5, this.z), .7, 9, 4, .7); L.tremor = Math.max(L.tremor, this.tipo === 'pesado' ? .2 : .07); L.som.cai(this.tipo === 'pesado' ? 1.4 : .8); this.intocavel = false; } } if (this.te > .75) this.vai('segue'); break; }
      case 'segue': {
        if (H.ouro > 0 || this.fogo && this.tipo !== 'pesado') { // quem caçava agora foge; quem está em chamas corre sem rumo
          const medo = H.ouro > 0, [A, B] = L.limites; this.lugar += dt * 4.5; let tx, tz; if (medo) { const lado = Math.sign(this.x - H.x) || 1, preso = lado > 0 ? this.x > B - 1.5 : this.x < A + 1.5; tx = preso ? H.x - lado * 4 : this.x + lado * 3; tz = preso ? (H.z > .05 ? -1.9 : 2) : this.z + Math.sin(this.lugar) * 1.2; } else { tx = this.x + Math.sin(this.lugar) * 3; tz = this.z + Math.cos(this.lugar * .8) * 1.8; } tx = limite(tx, A + .5, B - .5); tz = limite(tz, -1.95, 2.05);
          this.ang += giro(Math.atan2(tx - this.x, tz - this.z) - this.ang) * (1 - Math.pow(.5, dt / .07)); this.salta(dt, tx, tz, this.j.vel * 1.2); b.ix += Math.sin(L.t * 47 + this.lugar) * .022; b.levanta = 1.7 + .5 * Math.sin(L.t * 21 + this.x); this.espera = Math.max(this.espera, .7); break;
        }
        olha(); this.espera -= dt; if (this.manso) { b.ix += Math.sin(L.t * 2) * .002; break; }
        const pode = L.ativo && this.espera <= 0 && !this.ficha && L.fichas < L.maxFichas && H.vida > 0 && H.estado !== 'caido' && H.estado !== 'poder';
        if (this.tipo === 'atirador') { const lado = Math.sign(this.x - H.x) || 1, tx = limite(H.x + lado * 4.6, L.limites[0] + .8, L.limites[1] - .8), tz = limite(H.z + Math.sin(this.lugar) * .7, -1.9, 2); if (Math.hypot(tx - this.x, tz - this.z) > .6 && this.te > .2) this.salta(dt, tx, tz); else { this.y = 0; this.pulo = .3; } if (pode && d > 1.8) this.prepara(); else if (d < 1.6 && this.espera < -.2) this.espera = -.2; break; }
        const raio = pode ? (this.tipo === 'pesado' ? 1.9 : 1.35) : 2.7 + .5 * Math.sin(this.lugar * 3); this.lugar += dt * .35 * (sorte(this.lugar | 0) < .5 ? 1 : -1); const base = Math.atan2(this.x - H.x, (this.z - H.z) * 1.6), a = pode ? base : base + .5 * Math.sin(this.lugar); const tx = H.x + Math.sin(a) * raio, tz = H.z + Math.cos(a) * raio * .7;
        if (pode && d < raio + .3 && this.y < .02) this.prepara(); else this.salta(dt, tx, tz, pode ? this.j.vel * 1.25 : this.j.vel * .8); break;
      }
      case 'mira': { // aviso antes do golpe
        olha(this.te < this.j.mira * .7 ? .05 : .6); const u = this.te / this.j.mira; this.y = 0; if (this.tipo === 'normal') { b.torce = -1.15 * suave(0, .7, u); b.esmaga = -.12 * u + Math.sin(L.t * 55) * .012 * u; } else if (this.tipo === 'atirador') { b.recua = .42 * suave(0, .8, u); b.incha = .24 * suave(0, 1, u); L.bocaAcesa(this, u); } else { b.esmaga = -.3 * suave(0, .5, u); b.levanta = 2.2 * suave(.1, .7, u); }
        if (u >= 1) { this.vai('ataca'); this.bateu = false; this.angA = this.ang; this.x0 = this.x; this.z0 = this.z; if (this.tipo === 'atirador') { b.recua = -.3; b.vE += 4; L.atira(this); } else L.som.vento(this.tipo === 'pesado' ? .5 : .9); } break;
      }
      case 'ataca': {
        const s = Math.sin(this.angA), c = Math.cos(this.angA); this.ang = this.angA;
        if (this.tipo === 'normal') { const u = limite(this.te / .3); b.torce = 0; b.gira = -1.15 + (TAU + 1.15) * solta(u); const p = .95 * (solta(u) - solta(limite((this.te - dt) / .3))); this.x += s * p; this.z += c * p; if (!this.bateu && this.te > .07) { const A = L.herois.find(h => this.alcanca(h, .85, .55)); if (A) { this.bateu = true; A.leva(this.j.dano, { d: { x: s, z: c }, forca: 3.4, quem: this }); } else if (this.te > .2) this.bateu = true; } if (u >= 1) { b.gira = 0; this.descansa(.55); } }
        else if (this.tipo === 'atirador') { if (this.te > .35) this.descansa(.2); }
        else { const T = .46, u = limite(this.te / T); this.y = Math.sin(u * Math.PI) * 1.7; b.levanta = 2.2; b.esmaga = .12 * (1 - u); this.x = mix(this.x0, this.alvoX, u); this.z = mix(this.z0, this.alvoZ, u); if (u >= 1 && !this.bateu) { this.bateu = true; this.y = 0; b.vE -= 11; b.levanta = -.4; const p = v(this.x, .04, this.z); L.fx.anel(p, .8, 6.2, .5, this.corAviso); L.fx.anel(p, .5, 4.4, .4, L.pele ? BRANCO : FOGO, .7); L.fx.poeira(p, 2.8, 20); L.fx.lascas(p, 1.2, 22, [rgb('#c9a06a'), rgb('#8a6a48')]); if (L.pele) L.raioCai?.(H.x, H.z, { dura: 1 }); L.tremor = .38; L.som.explode(.8); for (const H of L.herois) if (this.dist(H) < 2.35) { const l = this.dist(H) || 1; H.leva(this.j.dano, { d: { x: (H.x - this.x) / l, z: (H.z - this.z) / l }, forca: 5.5, derruba: true, quem: this, corDoGolpe: this.corAviso }); } let n = 0; for (const q of L.inimigos) if (q !== this && q.boneco && !q.morto && !q.intocavel && this.dist(q) < 2.1) { const l = this.dist(q) || 1; n++; q.leva(26, { d: { x: (q.x - this.x) / l, z: (q.z - this.z) / l }, forca: 6, lanca: true, ponto: v(q.x, 1, q.z), i: 2, tipo: 'amigo' }); } if (n) L.ev('amigo', { p: v(this.x, 2.2, this.z) }); } if (this.te > T + .1) this.descansa(1.1); } break;
      }
      case 'recupera': this.y = 0; b.levanta = segue(b.levanta, 0, .1, dt); if (this.te > this.tRec) { this.vai('segue'); this.espera = ac(...this.j.espera) * L.calma; } break;
      case 'dor': olha(.2); this.y = Math.max(0, this.y - dt * 3); if (this.te > .38) this.vai('segue'); break;
      case 'voa': this.vy -= 17 * dt; this.y += this.vy * dt; b.gira += dt * 9; if (this.y <= 0) { this.y = 0; b.vE -= 6; b.gira = 0; L.fx.poeira(v(this.x, 0, this.z), 1, 9); L.som.cai(.7); this.vai('tonto'); this.tTonto = .55; } break;
      case 'tonto': this.y = Math.max(0, this.y - dt * 4); b.ix += Math.sin(this.te * 7) * dt * 3; b.iz += Math.cos(this.te * 6) * dt * 3; if (this.te > this.tTonto) { this.vai('segue'); this.poise = 0; } break;
    }
    this.desliza(dt); if (this.estado !== 'espera' && this.estado !== 'surge') this.cerca(.6);
  }
  prepara() { const L = this.L; this.ficha = true; L.fichas++; this.vai('mira'); L.som.aviso(this.tipo === 'pesado' ? .7 : 1); const p = this.b.olho(); L.fx.brilho(p, 1.5, .3, this.corAviso, 1, ESTRELA); L.ev('alerta', this); if (this.tipo === 'pesado') { const H = L.heroi; this.alvoX = H.x; this.alvoZ = H.z; const [a, b] = L.limites; this.alvoX = limite(this.alvoX, a + .9, b - .9); this.aviso = L.avisos.poe({ x: this.alvoX, z: this.alvoZ, r: 2.35, dura: this.j.mira + .44, cor: [.95, .25, .75] }); } else if (this.tipo === 'normal') this.aviso = L.avisos.poe({ x: this.x, z: this.z, r: .5, c: 1.9, ang: this.rumo(L.heroi), dura: this.j.mira }); }
  descansa(t) { this.solta(); this.b.gira = 0; this.b.torce = 0; this.vai('recupera'); this.tRec = t; }
  leva(dano, { d, forca, lanca, sobe = 0, ponto, prende = 0, poder = false, i = 0, tipo = 'golpe', fator = 1, forte = false }) {
    const L = this.L, b = this.b; if (this.morto) return 'nada'; if (this.gelo > 0) dano *= L.quebraGelo(this); if (guardado(this)) { dano *= .25; L.ev('guardado', this); } this.vida -= dano; this.mostraVida = 3; b.clarao = 1; const pes = this.tipo === 'pesado' || !!this.duro, k = forca / this.peso; b.empurra(d.x, d.z, 2.2 + forca * (pes ? .7 : 1.5)); this.vx += d.x * k; this.vz += d.z * k; L.numero(ponto, Math.round(dano), forte ? 'certo' : i === 2 || poder ? 'forte' : ''); L.heroi.marca(dano, this, tipo, fator); L.fx.lascas(ponto, .8, 7, this.cacos.slice(0, 2), .6, d); L.som[b.T.som || 'madeira'](pes ? .7 : 1);
    if (this.vida <= 0) { this.morre(d, lanca || poder); return 'fim'; }
    if (prende) { this.preso = prende; this.solta(); b.gira = 0; this.vai('dor'); return 'dano'; }
    if (pes) { this.poise += dano; if (this.poise > (this.firmeza || 46) || poder) { this.poise = 0; if (this.estado !== 'ataca') { this.solta(); b.gira = 0; this.vai('tonto'); this.tTonto = 1.5; L.ev('tonteou', this); } } return 'dano'; }
    if (this.estado === 'surge') return 'dano'; this.solta(); b.gira = 0; if (lanca) { this.vai('voa'); this.vy = sobe || Math.max(4.6, this.y > .3 ? 3.6 : 0); } else this.vai('dor'); return 'dano';
  }
  morre(d, forte) {
    const L = this.L, p = v(this.x, this.alto * .5 + this.y, this.z), pes = this.tipo === 'pesado'; this.solta(); this.morto = true; if (this.b.desmonta) this.b.desmonta(L, d, forte); else L.pedacos.boneco(this.b, d, forte ? 4.6 : 3, o => { L.fx.poeira(v(o.p.x, 0, o.p.z), .5, 5); L.som.pula(1.2); }); L.fx.nuvem(p, pes ? 1.1 : .7, pes ? 18 : 11, 4, .75, .9); L.fx.nuvem(p, pes ? 1 : .6, 8, 5, .6, .3); L.fx.lascas(p, pes ? 1.8 : 1.3, pes ? 34 : 18, pes && !L.pele ? [rgb('#a8683a'), rgb('#6d4a2a'), rgb('#8d8890')] : [...this.cacos, rgb(this.b.T.pano)], 1.0, d); L.fx.impacto(p, pes ? 2 : 1.35, ROXO); L.fx.anel(v(this.x, .04, this.z), .4, pes ? 5 : 3, .4, ROXO, .6); this.b.T.som ? L.som[this.b.T.som](.6) : L.som.desfaz(pes ? .7 : 1); L.congela = Math.max(L.congela, pes ? .12 : .07); L.tremor = Math.max(L.tremor, pes ? .35 : .14); L.derrotados++;
    const n = pes ? 3 : acaso() < .5 ? 1 : 0; for (let i = 0; i < n; i++) L.solta(p, pes && i === 0 ? 'vida' : L.heroi.vida < 45 && acaso() < .6 ? 'vida' : 'energia'); for (let i = pes ? 4 : 1; i--;) L.solta(p, 'moeda'); L.ev('caiuBoneco', this); if (L.tem.estouro && (this.fogo || this.veneno)) L.estoura(this);
  }
  desenha() { if (this.estado === 'espera') return; this.b.u.gelo.value = limite(this.gelo * 6); this.b.aplica(this.x, this.y, this.z, this.ang); const L = this.L; if (this.estado === 'tonto') L.estrelas(this.x, this.alto + .18 + this.y, this.z, this.tipo === 'pesado' ? .42 : .3); if (this.estado === 'mira') { const u = this.te / this.j.mira, p = this.b.olho(); L.fx.quadros.poe(p, .7 + .6 * u, this.corAviso, .35 + .5 * u, HALO); } }
  fim() { this.solta(); this.morto = true; this.b.fim(); }
}

const MAGIA = rgb('#ff6ad0');
/* ---------- rivais: lutam com os mesmos movimentos do herói. A ficha de cada um está em lutadores.js ---------- */
/** até onde vai o poder do rival: um pouco além do herói; de perto, em cima dele */
const alcancePoder = d => limite(d + mix(.15, .4, suave(1.4, 2.6, d)), 1.3, 6);
export class Rival extends Ente {
  constructor(L, R, corpo, poder, gp, x, z) { super(L, x, z); this.id = R.id; this.r = R; this.estilo = ESTILO[R.estilo]; this.corpo = corpo; this.poder = poder; this.gp = gp; this.vida = this.vidaMax = this.r.vida; this.alto = this.r.alto || 1.78; this.k = this.alto / 1.78; this.raio = .4 * this.k; this.peso = 1.5 * this.k; this.rival = true; this.cor = rgb(this.r.cores[1]); this.miolo = rgb(this.r.cores[0]); this.ang = -Math.PI / 2; this.intocavel = true; this.espera = 1; this.tPoder = 4; this.seguidos = 0; this.furia = false; this.esc = { abre: 0, bate: -1, forca: 0 }; this.guarda = 3; this.tp = null; this.passoAntes = 0; this.fogo = this.veneno = null; this.cinza = this.gelo = 0; corpo.u.some.value = 0; corpo.grupo.visible = false; this.estado = 'fora'; this.i = 0; this.serie = []; this.antes = null; this.tProvoca = 3; this.canso = 0; this.mx = this.mz = 0; this.rondando = false; corpo.vivo.quieto(); corpo.toca('parado', { volta: true, mescla: 0 }); }
  entra() { this.corpo.grupo.visible = true; this.y = 7; this.vai('entra'); this.L.som.lanca(); }
  comeca() { this.intocavel = false; this.vai('pensa'); this.espera = .35; this.tPoder = ac(5, 7); this.corpo.segue('parado', { mescla: .3 }); }
  atordoa(t) { if (this.morto) return; this.larga(); this.vai('tonto'); this.tTonto = t; this.corpo.toca('tonto', { de: .58, ritmo: 1.05, volta: true, mescla: .14 }); this.seguidos = 0; }
  larga() { this.aviso && (this.aviso.vida = Math.min(this.aviso.vida, 0)); this.aviso = null; this.esc.alvo = 0; }
  /** o corpo tem peso: ganha e perde velocidade aos poucos */
  anda(dt, tx, tz, vel, k = .07) { const dx = tx - this.x, dz = tz - this.z, l = Math.hypot(dx, dz), q = l > .02 ? vel * Math.min(1, l / .3) / l : 0; this.mx = segue(this.mx, dx * q, k, dt); this.mz = segue(this.mz, dz * q, k, dt); this.x += this.mx * dt; this.z += this.mz * dt; return l; }
  /** anda em guarda sem tirar os olhos do herói: para a frente, para trás ou de lado. O pé acompanha a velocidade */
  ronda(dt, tx, tz, vel) {
    const C = this.corpo, l = Math.hypot(tx - this.x, tz - this.z); this.rondando = l > (this.rondando ? .12 : .45); this.anda(dt, tx, tz, this.rondando ? vel : 0, .12); const s = Math.sin(this.ang), c = Math.cos(this.ang), fr = this.mx * s + this.mz * c, la = this.mx * c - this.mz * s, q = Math.hypot(fr, la); if (q < .2) return this.parado();
    const m = Math.abs(la) > Math.abs(fr) * (C.mov === 'passo_lado' ? .8 : 1.3) ? 'passo_lado' : fr > 0 ? 'passo' : 'passo_tras'; if (C.mov !== m) C.segue(m, { mescla: .24 }); C.ritmo = m === 'passo_lado' ? Math.sign(la) * C.sentido(m) * limite(q / C.passada(m), .5, 1.9) : limite(q / C.passada(m), .5, 1.9);
  }
  passo(dt) {
    const L = this.L, H = L.heroi, C = this.corpo, R = this.r; this.te += dt; this.tPoder -= dt; this.tProvoca -= dt; this.canso = Math.max(0, this.canso - dt * .12); if (this.furia || R.chuva) this.tChuva -= dt; this.esc.forca = segue(this.esc.forca, this.esc.alvo || 0, .03, dt); this.esc.abre = Math.min(1, this.esc.abre + dt / .16); if (this.esc.bate >= 0) this.esc.bate += dt; this.tempoPoder(dt); if (this.preso > 0) { this.preso -= dt; if (!(this.gelo > 0)) C.treme = 1; this.desliza(dt); this.cerca(.2); return; }
    const d = this.dist(H), olha = (k = .06) => { this.ang += giro(this.rumo(H) - this.ang) * (1 - Math.pow(.5, dt / k)); }, vivo = L.ativo && H.vida > 0;
    switch (this.estado) {
      case 'fora': break;
      case 'entra': { const u = limite(this.te / .42); this.y = 7 * (1 - u * u); if (u >= 1 && !this.pousou) { this.pousou = true; this.y = 0; L.fx.anel(v(this.x, .04, this.z), .6, 7, .55, this.cor); L.fx.poeira(v(this.x, 0, this.z), 2.4, 18); L.fx.impacto(v(this.x, .3, this.z), 1.8, this.cor); L.tremor = .4; L.som.explode(.7); C.toca('defend', { de: 1.3, ritmo: .8, mescla: .1 }); C.vivo.pousa(2.6); } break; }
      case 'pose': if (C.t > 1.5) { C.t = 1.5; C.ritmo = 0; } C.treme = .3; break;
      case 'pensa': {
        olha(); this.espera -= dt; const perto = 1.75, lado = Math.sign(this.x - H.x) || 1;
        if (!vivo) { this.parado(); break; }
        if (H.estado === 'caido' && this.tProvoca <= 0 && this.estilo.provoca && d > 1.75 && H.te > .3) { this.tProvoca = 14 + 8 * ale(); this.vai('provoca'); C.toca(this.estilo.provoca, { mescla: .18, ritmo: 1.1 }); L.som.gongo(); break; }
        if (this.tPoder <= 0 && d > 2 && d < 6.6 && Math.abs(this.z - H.z) < 2.2 && H.estado !== 'caido') { this.comecaPoder(); break; }
        if (this.proprio?.(dt, d)) break;
        if ((this.furia || R.chuva) && this.tChuva <= 0 && H.estado !== 'caido' && H.estado !== 'poder') { this.chuva(); break; }
        if (this.espera <= 0 && H.estado !== 'caido' && H.estado !== 'poder') { if (d < perto + .25 && Math.abs(this.z - H.z) < .8) { this.ataca(); break; } if (!this.viuLonge && d > 2.5 && d < 5) { this.viuLonge = true; if (acaso() < R.longe) { this.ataca(); break; } } this.anda(dt, H.x + lado * 1.35, H.z, 3.6); if (C.mov !== 'corre') C.segue('corre', { mescla: .16 }); C.ritmo = limite(3.6 / C.passada('corre'), .8, 1.6); if (this.te > 2.4) this.ataca(true); break; }
        // ronda: chega perto, afasta, troca de faixa
        const alvoD = 2.5 + .5 * Math.sin(L.t * .8 + this.x), tz = limite(H.z + 1.15 * Math.sin(L.t * .55 + 2), -1.9, 2), tx = limite(H.x + lado * alvoD, L.limites[0] + .7, L.limites[1] - .7), r = L.t * .1 + this.x * .01; this.ronda(dt, tx, tz, this.r.anda * (1 + .15 * Math.sin(r * 9))); break;
      }
      case 'provoca': olha(.2); if (H.estado !== 'caido' && H.estado !== 'livre' || H.estado === 'livre' && d < 2 || C.acabou) this.volta(.2); break;
      case 'avisa': olha(.04); if (this.te > this.tAviso) { if (d > 2.15) { this.vai('avanca'); this.andou = 0; this.chega(H, 1.05, 3.4, .4, 1); this.salto = /martel|voadora/.test(this.serie[0]) ? .62 : .16; C.ritmo = .1; L.fx.poeira(v(this.x, 0, this.z), 1, 9); L.som.lanca(); } else { this.vai('golpe'); this.novoGolpe(true); } } break;
      case 'avanca': { const T = .3, u = limite(this.te / T), e = u * u * (3 - 2 * u), p = e - this.andou; this.andou = e; this.x += this.px * p; this.z += this.pz * p; this.y = this.salto * 4 * u * (1 - u); if (this.te > .19) C.ritmo = R.ritmo * .55; if (u >= 1) { this.y = this.vy = 0; C.vivo.pousa(1.2); L.fx.poeira(v(this.x, 0, this.z), .8, 8); this.vai('golpe'); this.novoGolpe(true); } break; }
      case 'golpe': {
        const g = this.g, t = C.t, bs = this.tempos, ult = bs[bs.length - 1]; if (t < bs[0] - .06) olha(.05); const u = limite((t - this.de) / Math.max(.02, bs[0] - .02 - this.de)), e = u * u * (3 - 2 * u), p = e - this.andou; this.andou = e; this.x += this.px * p; this.z += this.pz * p; if (t < bs[0]) this.rMov = null; else this.raizDe(.7);
        while (this.batidas < bs.length && t >= bs[this.batidas]) { const k = this.batidas++, fim = k === bs.length - 1, ultimo = this.i === this.serie.length - 1; if (fim && g.j === 2) { L.tremor = Math.max(L.tremor, /martel/.test(this.m) ? .16 : .05); if (/martel/.test(this.m)) { const q = this.ponto(C.ponto(this.m, k)); L.fx.poeira(v(q.x, 0, q.z), 1.3, 12); L.fx.anel(v(q.x, .04, q.z), .4, 2.6, .3, this.cor, .7); } }
          if (g.volta ? d < g.alcance * this.k : this.alcanca(H, g.alcance * this.k, g.larg * this.k)) { const s = Math.sin(this.ang), c = Math.cos(this.ang), q = this.ponto(C.ponto(this.m, k)), dano = R.dano[g.j] * (bs.length > 1 ? fim ? .7 : .4 : 1) * (this.furia ? 1.15 : 1), r = H.leva(dano, { d: deLado(s, c), forca: g.forca * .8 * (fim ? 1 : .4), derruba: fim && ultimo && g.j === 2, segue: !(fim && ultimo), quem: this, ponto: v(H.x - s * .3, limite(q.y, .4, 1.5), H.z - c * .3 + .1), corDoGolpe: this.cor }); if (r === 'perfeito') return; if (r === 'nada' && (H.estado === 'esquiva' || H.y > .3)) this.serie = this.serie.slice(0, this.i + 1); } }
        if (this.batidas === bs.length) { if (this.i + 1 < this.serie.length && t >= ult + g.segue) { this.i++; this.novoGolpe(); break; } if (t >= ult + g.fica + .06 || C.acabou) this.volta(ac(...R.folga) * (this.furia ? .7 : 1) * L.calma); } break;
      }
      case 'defende': olha(.05); this.esc.alvo = 1; if (C.t > .47) { C.ritmo = 0; C.t = .47; } if (this.te > this.tDef) { this.esc.alvo = 0; if (this.guarda < 3 && d < 2.1) { this.ataca(true); } else this.volta(.25); } break;
      case 'poder': this.passoPoder(dt); break;
      case 'chuva': this.passoChuva(dt); break;
      case 'recua': { const m = C.mov === 'mortal', T = m ? .48 : .4, u = limite(this.te / T), e = impulso(u, .2), p = (e - this.andou) * (m ? 3.2 : 2.5); this.andou = e; this.x += this.fx * p; this.z += this.fz * p; if (!m) this.y = .22 * 4 * u * (1 - u); olha(.12); if (this.te > T + .1) { this.y = 0; this.volta(.3); } break; }
      case 'dor': if (C.mov === 'recuo') this.raizDe(); if (this.te > .36) { if (this.seguidos >= 5) this.estoura(); else if (acaso() < .4) this.ataca(true); else this.volta(ac(0, .3)); } break;
      case 'caido': this.raizDe(); this.assenta(); if (this.vida <= 0) break; this.intocavel = true; if (!this.levantando && this.y <= 0 && this.te > 1.15) this.levanta(1.2); if (this.levantando && (C.acabou || C.t > C.dura(C.mov) - .14)) { this.intocavel = false; this.seguidos = 0; const s = acaso(); if (s < .3) this.recua(); else if (s < .72 && d < 3) this.ataca(true); else this.volta(.15); } break;
      case 'tonto': if (this.te > this.tTonto) this.volta(.2); break;
      default: this.outros?.(dt, d, olha);
    }
    if (this.estado === 'caido') this.cai(dt); else if (this.y > 0 && !/entra|avanca|recua|brota/.test(this.estado)) { this.vy -= 15 * dt; this.y = Math.max(0, this.y + this.vy * dt); } this.desliza(dt); if (!/fora|entra|brota/.test(this.estado)) this.cerca(.2);
  }
  parado() { if (this.corpo.mov !== 'parado') this.corpo.segue('parado', { mescla: .26 }); }
  volta(espera) { this.vai('pensa'); this.viuLonge = false; this.espera = espera; this.larga(); this.mx = this.mz = 0; this.rondando = false; this.corpo.segue('parado', { mescla: .26 }); }
  /** escolhe a sequência pelo jeito de cada um e pela distância; o aviso é o próprio golpe se armando devagar */
  ataca(ja = false) {
    const L = this.L, C = this.corpo, longe = this.dist(L.heroi) > 2.3, l = this.estilo.series.filter(q => (!q.furia || this.furia) && q !== this.antes), peso = q => longe ? q.longe || q.p * .3 : q.p; let n = acaso() * l.reduce((q, x) => q + peso(x), 0), e = l[0]; for (const q of l) { e = q; n -= peso(q); if (n <= 0) break; } this.antes = e; this.serie = e.g; this.i = 0; this.vai('avisa'); this.tAviso = ja ? .2 : this.furia ? .26 : .34; this.arma(e.g[0]); const w = this.de = Math.max(.02, this.tempos[0] - .16 * this.r.ritmo); C.toca(this.m, { ritmo: w / this.tAviso, mescla: .15 }); C.vivo.varia(.8); C.vivo.bate(-Math.sin(this.ang), -Math.cos(this.ang), .42, 1); C.vivo.pousa(.7);
    L.som.aviso(1.2); L.ev('alerta', this); const p = v(this.x, 1.45 * this.k, this.z).add(v(Math.sin(this.ang) * .3, 0, .2)); L.fx.brilho(p, 1.7, .32, this.cor, 1, ESTRELA);
  }
  arma(m) { this.m = m; this.g = GOLPE[m]; this.tempos = this.corpo.ev[m].golpes.map(q => q.t).filter((t, i, l) => !i || t - l[i - 1] > .05); this.batidas = 0; this.andou = 0; }
  novoGolpe(continua = false) {
    const H = this.L.heroi, C = this.corpo; if (continua) { this.de = C.t; this.andou = 0; } else { this.arma(this.serie[this.i]); this.de = this.g.de; } this.chega(H, H.raio + Math.max(.3, C.ponto(this.m).z - TOQUE), 1.35, -.25); const r = this.r.ritmo * (this.furia ? 1.12 : 1); if (continua) C.ritmo = r; else { C.toca(this.m, { de: this.de, mescla: .11, ritmo: r }); C.vivo.varia(.8); } this.canso = Math.min(1, this.canso + .05); this.L.som.vento([1, .85, .62][this.g.j]);
  }
  /** ganha espaço sem dar as costas: um salta para trás, outro dá o mortal */
  recua() { const H = this.L.heroi, C = this.corpo, a = this.rumo(H) + Math.PI + ac(-.5, .5), m = this.estilo.recua; this.fx = Math.sin(a); this.fz = Math.cos(a) * .6; this.andou = 0; this.vai('recua'); C.toca(m, m === 'mortal' ? { de: .15, ritmo: 1.2, mescla: .1 } : { ritmo: .8, mescla: .1 }); this.L.fx.poeira(v(this.x, 0, this.z), .9, 8); this.L.som.lanca(); this.ang = this.rumo(H); }
  /** apanhou demais: solta uma onda e ganha espaço */
  estoura() { const L = this.L, H = L.heroi; this.seguidos = 0; L.fx.anel(v(this.x, .04, this.z), .5, 6, .5, this.cor); L.fx.raios(v(this.x, 1, this.z), 2.4, 30, this.cor); L.tremor = .2; L.som.abre(1); for (const H of L.herois) if (this.dist(H) < 2.4) { const q = deLado(H.x - this.x, H.z - this.z); H.vx += q.x * 7; H.vz += q.z * 5; } this.corpo.toca('defend', { de: 1.24, mescla: .08 }); this.vai('recuaJa'); this.recua(); }
  comecaPoder() { const L = this.L; this.vai('poder'); this.fase = 0; this.tPoder = ac(...this.r.poder) * (this.furia ? .75 : 1); this.corpo.toca('power', { de: .34, mescla: .12, ritmo: this.furia ? 1.5 : 1.28 }); this.distPoder = alcancePoder(this.dist(L.heroi)); L.som.carga(1.25); L.ev('alerta', this); this.aviso = L.avisos.poe({ x: this.x, z: this.z, r: this.r.larg, c: this.distPoder + .7, ang: this.rumo(L.heroi), dura: 1.66 / (this.furia ? 1.5 : 1.28), cor: this.r.aviso || [1, .2, .06] }); }
  passoPoder(dt) {
    const L = this.L, H = L.heroi, C = this.corpo, S = C.ev.power.solta_poder; if (!this.fase) { const trava = C.t > 1.62; if (!trava) { this.ang += giro(this.rumo(H) - this.ang) * (1 - Math.pow(.5, dt / .07)); this.distPoder = alcancePoder(this.dist(H)); } this.aviso?.poe(this.x, this.z, this.ang, this.distPoder + .7); if (C.t >= S) { this.fase = 1; C.ritmo = 1.1; this.tp = { d: 0, F: C.ev.power.poder_ate - S, x: this.x, z: this.z, ang: this.ang, dist: this.distPoder, feitos: 0, t: S }; L.tremor = .3; L.som.poder(this.r.golpe, this.tp.F); this.larga(); } } else if (C.t > 3.0) this.volta(ac(.5, 1));
  }
  tempoPoder(dt) { const q = this.tp, L = this.L, H = L.heroi; if (!q) return; q.d += dt * 1.1; q.t += dt * 1.1; const P = this.r.partes, s = Math.sin(q.ang), c = Math.cos(q.ang); while (q.feitos < P.length && q.d > P[q.feitos][0]) { const dano = P[q.feitos][1]; q.feitos++; L.tremor = Math.max(L.tremor, .2); for (const H of L.herois) { const dx = H.x - q.x, dz = H.z - q.z, f = dx * s + dz * c, l = Math.abs(dx * c - dz * s); if (f > .2 && f < q.dist + .75 && l < this.r.larg + .12) H.leva(dano, { d: { x: s, z: c }, forca: 4.5, derruba: q.feitos === P.length, quem: null, corDoGolpe: this.cor }); } } if (q.d > q.F + .95) this.tp = null; }
  /** só na fúria: pedras em brasa caem onde o chão avisa */
  chuva() { const L = this.L; this.vai('chuva'); this.tChuva = ac(9, 13); this.corpo.toca('power', { de: .5, mescla: .14, ritmo: 1.15 }); this.pedras = Array.from({ length: 6 }, (_, i) => ({ em: .5 + i * .26 })); L.som.carga(1); L.ev('alerta', this); }
  passoChuva(dt) { const L = this.L, H = L.heroi; for (const p of this.pedras) if (!p.foi && this.te > p.em) { p.foi = true; const a = sorte(L.t * 31 + p.em) * TAU, r = p.em < .8 ? 0 : 1.7 * sorte(L.t * 17 + p.em); L.meteoro(limite(H.x + Math.cos(a) * r + H.vx * .2, L.limites[0] + .6, L.limites[1] - .6), limite(H.z + Math.sin(a) * r * .7, -1.9, 2.1)); } if (this.corpo.t > 1.95) this.corpo.toca('power', { de: 1.2, ritmo: this.corpo.ritmo, mescla: .22 }); if (this.te > 2.3) this.volta(.5); }

  /** metade da vida: o chefe se enfurece */
  confere() { const L = this.L; if (this.r.chefe && !this.furia && this.vida < this.vidaMax * .5 && this.vida > 0) { this.furia = true; this.tChuva = 1.4; L.ev('furia', this); } }
  /** o último golpe de um duelo: ele fica de pé, sem forças, até a finalização terminar */
  tomba(d, ponto) {
    const L = this.L, C = this.corpo; this.quem = L.heroi; if (L.finaliza && !this.acabado) { this.acabado = true; this.vida = 0; this.larga(); this.intocavel = true; this.gelo = this.preso = 0; this.fogo = this.veneno = this.tp = null; this.vy = 0; this.vai('acabado'); this.esc.alvo = 0; C.u.some.value = 0; C.grupo.visible = true; C.toca('tonto', { de: .5, ritmo: .7, volta: true, mescla: .12 }); L.fx.impacto(ponto, 2, this.cor); L.ev('acabou', this); return; }
    this.vida = 0; this.larga(); this.vai('caido'); this.intocavel = true; this.morto = true; this.fogo = this.veneno = null; this.ang = Math.atan2(-d.x, -d.z); this.y = Math.max(this.y, .05); this.vy = 4.4; this.solto = true; this.desaba(d, 1.3, true); this.y = .05; this.vx = d.x * 5; L.fx.impacto(ponto, 2.4, this.cor); L.fx.raios(ponto, 3.4, 46, this.miolo, .55, .07); L.ev('caiuRival', this); }
  leva(dano, { d, forca, lanca, sobe = 0, quebra, ponto, prende = 0, poder = false, i = 0, tipo = 'golpe', alto = 0, fator = 1, forte = false }) {
    const L = this.L, C = this.corpo; if (this.morto || this.vida <= 0) return 'nada'; if (this.gelo > 0) dano *= L.quebraGelo(this);
    const podeDefender = ['pensa', 'defende'].includes(this.estado) && !poder; if (podeDefender && this.estado === 'pensa' && acaso() < this.r.defende && i < 2) { this.vai('defende'); this.tDef = ac(.7, 1.1); this.guarda = 3; Object.assign(this.esc, { abre: 0, bate: -1, alvo: 1 }); C.toca('defend', { de: .16, ritmo: 1.6, mescla: .05 }); }
    if (this.estado === 'defende' && !poder) { this.esc.bate = 0; this.guarda--; this.ang = Math.atan2(-d.x, -d.z); this.vx += d.x * forca * .4; C.vivo.bate(d.x, d.z, .3 + .1 * i, alto); if (quebra) { L.fx.raios(ponto, 2.2, 30, this.cor); L.som.quebra(); L.ev('quebrou', this); this.esc.forca = 0; this.atordoa(1.5); } else { L.som.bloqueio(false); L.ev('defendeu', this); return 'bloqueio'; } }
    if (this.estado === 'tonto') dano *= 1.25; this.vida -= dano; C.clarao = 1; L.numero(ponto, Math.round(dano), forte ? 'certo' : i === 2 || poder ? 'forte' : ''); L.heroi.marca(dano, this, tipo, fator); this.seguidos++; L.fx.lascas(ponto, .7, 6, [this.cor, this.miolo], .5, d); 
    // golpe já armado: só o terceiro golpe ou o poder derruba
    const armado = !poder && (this.estado === 'poder' || this.estado === 'chuva' || !lanca && (this.estado === 'avisa' || this.estado === 'avanca' || this.estado === 'golpe')); this.vx += d.x * forca * (armado ? .15 : .75); this.vz += d.z * forca * (armado ? .15 : .75);
    this.confere(); if (this.vida <= 0) { this.tomba(d, ponto); return 'fim'; } C.vivo.bate(d.x, d.z, (armado ? .35 : .6) + dano * .012, alto);
    if (armado) return 'dano'; this.larga(); this.intocavel = false; if (prende) { this.preso = prende; this.vai('dor'); C.toca('tonto', { de: .9, ritmo: .6, mescla: .08, volta: true }); return 'dano'; }
    if (lanca) { this.vai('caido'); this.ang = Math.atan2(-d.x, -d.z); this.y = Math.max(this.y, .03); this.vy = sobe ? sobe * .66 : 2.2 + 1.2 * ale(); this.solto = true; this.desaba(d, .6, !!sobe || ale() < .3); this.intocavel = true; this.te = 0; L.fx.poeira(v(this.x, 0, this.z), 1.2, 9); } else if (this.estado !== 'tonto' || this.te > .1) { if (this.estado !== 'tonto') { this.vai('dor'); this.rMov = null; this.sofreu = outro(['hit', 'hit2', 'recuo'], this.sofreu); C.toca(this.sofreu, { mescla: .06, ritmo: this.sofreu === 'recuo' ? .9 : 1.1 }); } this.ang = Math.atan2(-d.x, -d.z); } return 'dano';
  }
  desenha(dt) {
    const C = this.corpo, L = this.L, g = C.grupo; if (this.estado === 'fora') return; this.pisadas(dt, false); const giroV = this.vira(dt, true); const H = L.heroi; C.aplica({ x: this.x, y: this.y, z: this.z, ang: giroV, alvo: this.morto || this.estado === 'pose' ? null : { x: H.x, y: H.y + 1.45, z: H.z }, cansa: Math.min(1, .7 * Math.pow(1 - this.vida / this.vidaMax, 1.5) + .5 * this.canso) }); const tr = this.preso > 0 && !(this.gelo > 0) ? Math.sin(L.t * 70) * .025 : 0; C.u.gelo.value = limite(this.gelo * 6); g.position.set(this.x + tr, this.y, this.z); g.rotation.y = giroV; g.updateMatrixWorld(true); C.u.brilho.value = this.estado === 'avisa' || this.estado === 'avanca' ? .55 + .25 * Math.sin(L.t * 34) : this.estado === 'poder' && !this.fase || this.estado === 'chuva' ? .3 + .15 * Math.sin(L.t * 20) : this.furia ? .16 + .08 * Math.sin(L.t * 6) : segue(C.u.brilho.value, 0, .1, dt);
    if (this.morto) { if (!combinado()) this.tMorto = (this.tMorto || 0) + dt; C.u.some.value = suave(1.5, 2.9, this.tMorto); if (C.u.some.value > .02 && C.u.some.value < .98 && acaso() < .5) L.fx.raios(v(this.x + ac(-.6, .6), .25, this.z + ac(-.3, .3)), .9, 3, this.cor, .6, .04); if (this.tMorto > 3) { g.visible = false; } }
    const o = {}, x = { ev: C.ev.power, origem: C.origem, golpe: this.r.golpe }; if (this.tp) { const q = this.tp; this.gp.position.set(q.x, 0, q.z); this.gp.rotation.y = q.ang; x.alvo = v(0, 1, q.dist); o.poder = { d: q.d, F: q.F, x, maos: C.rastros.maos, t: q.t }; } else { this.gp.position.set(this.x, this.y, this.z); this.gp.rotation.y = this.ang; } this.gp.updateMatrixWorld(true);
    if ((this.estado === 'poder' && C.t < C.ev.power.solta_poder + .12) || this.estado === 'chuva') { x.maos = this.gp.worldToLocal(C.onde('hand_l').add(C.onde('hand_r')).multiplyScalar(.5)); o.carga = { t: C.t, x }; } if (this.estado === 'golpe') o.corte = { t: C.t, l: C.golpe[this.m] }; if (this.esc.forca > .01) o.escudo = this.esc; if (this.estado === 'pose') o.aura = { t: L.t, k: .85 * suave(.1, .7, this.te) }; else if (this.furia && !this.morto) o.aura = { t: L.t, k: .42 }; this.poder.quadro(L.t, o); if (this.estado === 'tonto') L.estrelas(this.x, 2.02 * this.k, this.z, .32 * this.k);
  }
  fim() { this.larga(); this.morto = true; this.tp = null; this.corpo.grupo.visible = false; this.poder.quadro(0, {}); }
}

/* ---------- o conjunto ---------- */
export class Luta {
  constructor({ cena, fx, som, ev }) {
    Object.assign(this, { cena, fx, som, ev, t: 0, inimigos: [], bolas: [], vasos: [], bonus: [], meteoros: [], limites: [-6, 30], congela: 0, lento: null, freio: 1, tremor: 0, escuro: 0, fichas: 0, maxFichas: 2, calma: 1, ativo: true, combo: 0, comboT: 0, comboMax: 0, danoTotal: 0, sofrido: 0, derrotados: 0, perfeitos: 0, noTempo: 0, numero: () => {}, tr: 0, tem: {}, pontos: 0, pote: 0, perdidos: 0, repete: [], camara: 0, laminas: [], semBolada: 0, calmaria: 0, pele: '', perigos: [], agenda: [], ultimoPoder: null, herois: [], heroi: null, trCaiu: 0, vidaMais: 1, danoMais: 1 }); this.avisos = new Avisos(cena); this.cerco = new Cerco(this);
    this.moldes = vasos(); this.pedacos = new Pedacos(cena); this.mapa = { chao: () => 'terra', faixa: () => [-2.15, 2.35] }; this.cristais = moldeDeCristal(90); cena.add(this.cristais); this.aux = new THREE.Object3D();
    const s = new THREE.Shape(); s.moveTo(0, -.5); s.bezierCurveTo(-.62, -.05, -.56, .5, -.22, .46); s.bezierCurveTo(-.08, .45, 0, .33, 0, .24); s.bezierCurveTo(0, .33, .08, .45, .22, .46); s.bezierCurveTo(.56, .5, .62, -.05, 0, -.5); const cg = new THREE.ExtrudeGeometry(s, { depth: .12, bevelEnabled: true, bevelThickness: .09, bevelSize: .07, bevelSegments: 4, curveSegments: 12 }).translate(0, 0, -.06).scale(.34, .34, .34); const mg = (g, c, e) => ({ g, m: new THREE.MeshStandardMaterial({ color: c, emissive: e, emissiveIntensity: .55, roughness: .2, envMapIntensity: 1.4 }) });
    const disco = new THREE.CylinderGeometry(.15, .15, .055, 20).rotateX(Math.PI / 2), miolo = new THREE.TorusGeometry(.105, .018, 6, 20); this.tipoBonus = { escama: { g: escama(), m: new THREE.MeshStandardMaterial({ color: '#ffc531', metalness: .7, roughness: .22, emissive: '#c06a00', emissiveIntensity: .42, envMapIntensity: 1.9 }) }, vida: mg(cg, '#ff4a6a', '#c01038'), energia: mg(junta([peca(new THREE.OctahedronGeometry(.17, 0).scale(.82, 1.25, .82), '#ffffff')]), '#8df04a', '#2f9a1c'), moeda: mg(junta([peca(disco, '#ffffff'), peca(miolo, '#ffe9a0', { p: [0, 0, .03] }), peca(miolo, '#ffe9a0', { p: [0, 0, -.03] })]), '#ffc421', '#b86a00') };
  }
  /* bolas de fogo */
  atira(quem) { const p = (combinado() ? v(quem.x + Math.sin(quem.ang) * .3, quem.y + quem.alto * .62, quem.z + Math.cos(quem.ang) * .3) : quem.b.olho()).add(v(Math.sin(quem.ang) * .3, 0, Math.cos(quem.ang) * .3)), H = this.heroi, a = Math.atan2(H.x - p.x, H.z - p.z); this.bolas.push({ x: p.x, y: p.y, z: p.z, vx: Math.sin(a) * 6.6, vz: Math.cos(a) * 6.6, t: 0, dano: quem.j.dano, quem, nossa: false, raio: this.pele === 'tempestade' }); this.fx.impacto(p, .7, this.pele === 'tempestade' ? AR : FOGO); this.pele === 'tempestade' ? this.som.choque() : this.som.fogo(); }
  rebate(b, h) { b.nossa = true; b.t = 0; b.dano = 34; const q = b.quem && !b.quem.morto ? b.quem : h.mira(9, { x: 0, z: 0 }, true), a = q ? Math.atan2(q.x - b.x, q.z - b.z) : h.ang; b.vx = Math.sin(a) * 13; b.vz = Math.cos(a) * 13; this.fx.impacto(v(b.x, b.y, b.z), 1.2, OURO); this.som.bloqueio(true); this.ev('rebateu', { p: v(b.x, 1.4, b.z) }); }
  bocaAcesa(q, u) { const p = q.b.olho(); this.fx.quadros.poe(p, .3 + .7 * u, q.corAviso, u, HALO); this.fx.quadros.poe(p, .2 + .3 * u, BRANCO, u * .8, HALO); }
  meteoro(x, z) { this.avisos.poe({ x, z, r: 1.15, dura: .95 }); this.meteoros.push({ x, z, t: 0 }); }
  estrelas(x, y, z, r) { for (let i = 0; i < 4; i++) { const a = this.t * 4.4 + i * TAU / 4; this.fx.quadros.poe(v(x + Math.cos(a) * r, y + .04 * Math.sin(a * 2), z + Math.sin(a) * r * .8), .3, OURO, .95, ESTRELA, a * 2); } }
  /* vasos e bônus */
  poeVaso(x, z, tem = null) { const V = this.moldes[this.vasos.length % 3], m = new THREE.Mesh(V.g, V.m); m.scale.setScalar(1.12); m.position.set(x, 0, z); m.rotation.y = x * 7; m.castShadow = m.receiveShadow = true; this.cena.add(m); this.vasos.push({ x, z, m, tem, cores: V.cores, quebrado: false }); }
  /** um vaso ou outro guarda uma bolada: treme, brilha e só então estoura. Se demora a sair, a chance cresce */
  bateVaso(q) {
    if (q.quebrado || q.treme) return; if (q.aoBater) return q.aoBater(); const n = this.semBolada++; if (n >= 7 || acaso() < .04 + .035 * n) { this.semBolada = 0; q.treme = 1e-4; this.som.bolada(); this.fx.brilho(v(q.x, .5, q.z), 2.2, .5, OURO, 1, RAIOS); this.ev('bolada', q); return; } this.quebraVaso(q);
  }
  passoVasos(dt) {
    for (const q of this.vasos) { if (!q.treme || q.quebrado) continue; q.treme += dt; const u = Math.min(1, q.treme / 1.15), p = v(q.x, .45, q.z); q.m.position.set(q.x + Math.sin(this.t * 63) * .05 * u, .06 * u * Math.abs(Math.sin(this.t * 24)), q.z); q.m.rotation.z = Math.sin(this.t * 51) * .13 * u; q.m.scale.setScalar(1.12 * (1 + .24 * u)); this.fx.quadros.poe(p, 1.2 + 1.8 * u, OURO, .35 + .6 * u); this.fx.quadros.poe(p, 1 + 3.4 * u, OURO, .7 * u, RAIOS, this.t * 2.4); if (u >= 1) { q.m.rotation.z = 0; q.tem = ['vida', 'energia']; this.quebraVaso(q); this.fx.impacto(p, 2.2, OURO, null, BRANCO); this.fx.raios(p, 3.4, 44, OURO, .6, .07); this.fx.anel(v(q.x, .04, q.z), .5, 5.5, .5, OURO); this.congela = Math.max(this.congela, .1); this.tremor = Math.max(this.tremor, .24); for (let i = 0; i < 16; i++) this.solta(p, 'moeda', 1.9); this.ev('abriuBolada', q); } }
  }
  quebraVaso(q) { if (q.aoBater) return; q.quebrado = true; q.m.visible = false; const p = v(q.x, .35, q.z); const H = this.heroi, l = Math.hypot(q.x - H.x, q.z - H.z) || 1; this.pedacos.solta('caco', p, 20, q.cores, { x: (q.x - H.x) / l, z: (q.z - H.z) / l }, 1.9, 1.25); this.fx.lascas(p, 1.1, 12, q.cores.map(rgb), .7); this.fx.poeira(p.clone().setY(0), .9, 9); this.fx.impacto(p, .9, BRANCO); this.som.vaso(); for (const t of q.tem ? [].concat(q.tem) : [acaso() < .5 ? 'vida' : 'energia']) this.solta(p, t); for (let i = 0; i < 2; i++) this.solta(p, 'moeda'); }
  /** a escama dourada fica parada no ar, esperando */
  poeEscama(x, z) { const T = this.tipoBonus.escama, m = new THREE.Mesh(T.g, T.m); m.castShadow = true; this.cena.add(m); this.bonus.push({ x, y: 1.15, z, vx: 0, vy: 0, vz: 0, t: 0, tipo: 'escama', m }); const p = v(x, 1.15, z); this.fx.impacto(p, 1.8, OURO, null, BRANCO); this.fx.raios(p, 3, 40, OURO, .7, .06); this.fx.anel(v(x, .04, z), .5, 5, .6, OURO); this.som.pronto(); }
  solta(p, tipo, forca = 1) { const T = this.tipoBonus[tipo], m = new THREE.Mesh(T.g, T.m); m.castShadow = true; this.cena.add(m); const a = acaso() * TAU; this.bonus.push({ x: p.x, y: Math.max(.5, p.y), z: p.z, vx: Math.cos(a) * 1.5 * forca, vy: (3.6 + acaso()) * (.7 + .3 * forca), vz: Math.sin(a) * .9 * forca, t: tipo === 'moeda' ? -.12 * acaso() : 0, tipo, m }); }
  /* combo e pontos: cada golpe soma no pote, multiplicado pelo combo. O pote só é da pessoa depois de guardado; apanhar derruba tudo */
  get vezes() { return 1 + FAIXAS.filter(n => this.combo >= n).length; }
  /** quanto tempo a pessoa tem até o próximo golpe: menos quando vale mais */
  get folego() { return [3.1, 2.8, 2.5, 2.25, 2][this.vezes - 1]; }
  soma(n) { const q = Math.round(n / 5) * 5; if (q > 0) { this.pote += q; this.ev('pote', q); } }
  somaCombo(dano, tipo = '', fator = 1) {
    const antes = this.vezes; this.combo++; this.danoTotal += dano; this.comboMax = Math.max(this.comboMax, this.combo); this.soma(Math.min(dano, 80) * 10 * this.vezes * fator);
    // golpe repetido enche menos o cronômetro: variar é o que mantém o combo vivo
    const igual = this.repete.filter(q => q === tipo).length; this.repete.push(tipo); if (this.repete.length > 3) this.repete.shift(); this.comboT = Math.max(this.comboT, this.folego * [1, .85, .65, .5][igual]); this.ev('combo', this.combo); if (this.vezes > antes) this.ev('faixa', this.vezes);
  }
  zeraCombo() { this.repete = []; if (this.combo) { this.combo = 0; this.comboT = 0; this.ev('combo', 0); } }
  guarda() { const q = this.pote; if (!q || this.heroi.vida <= 0) return; this.pontos += q; this.pote = 0; this.fx.raios(v(this.heroi.x, 1.2, this.heroi.z), 1.6, 18, OURO, .4, .05); this.fx.brilho(v(this.heroi.x, 1, this.heroi.z), 2.4, .35, OURO, .8); this.som.guarda(q > 4000 ? 1.2 : 1); this.zeraCombo(); this.ev('guardou', q); }
  perde() { const q = this.herois.length > 1 ? Math.round(this.pote / 10) * 5 : this.pote; if (q) { this.pote -= q; this.perdidos += q; const p = v(this.heroi.x, 1.2, this.heroi.z); this.fx.lascas(p, 1.6, Math.min(34, 8 + Math.round(q / 220)), [OURO, rgb('#ffe9a0'), rgb('#e39d1c')], .9); this.som.perde(); this.ev('perdeu', q); } this.zeraCombo(); }

  /* gelo: quem está congelado não faz nada; o próximo golpe quebra o gelo e dói mais */
  gela(b, t, curto = false) { if (b.morto || b.vida <= 0 || b.intocavel || ['espera', 'surge', 'fora', 'entra'].includes(b.estado)) return; b.larga?.(); b.solta?.(); if (!curto) { if (b.rival) t *= .6; else if (b.tipo === 'pesado') t *= .75; b.vai('dor'); if (b.rival) { b.corpo.toca('tonto', { de: .7, ritmo: .5, volta: true, mescla: .1 }); b.y = b.vy = 0; } else { b.b.gira = 0; if (!b.noCeu) b.y = 0; } } b.gelo = b.preso = Math.max(b.gelo || 0, t); b.fogo = null; const p = v(b.x, .9 + b.y, b.z); this.fx.nuvem(p, .7, 10, 3, .6, .3); this.fx.raios(p, 1.5, 20, GELO, .4, .05); this.fx.anel(v(b.x, .04, b.z), .3, 2.6, .35, GELO); this.som.quebra(); this.ev('gelou', b); }
  /** devolve quanto o golpe que quebra o gelo vale a mais */
  quebraGelo(b, ferido = true) { b.gelo = b.preso = 0; if (b.peste) { b.peste = false; this.fx.nuvem(v(b.x, .8, b.z), 1.5, 16, 0, .8, .7); this.fx.anel(v(b.x, .04, b.z), .4, 5.6, .5, VERDE); this.som.veneno(); for (const q of this.inimigos) if (!q.morto && Math.hypot(q.x - b.x, q.z - b.z) < 3) this.envenena(q); } const p = v(b.x, b.alto * .5 + b.y, b.z + .1); this.fx.lascas(p, 1.7, 30, [BRANCO, GELO, rgb('#cdf2ff')], .8); this.fx.raios(p, 1.8, 24, GELO, .35, .05); this.fx.nuvem(p, .6, 8, 3, .5, .3); this.som.quebra(); return ferido ? 1.35 : 1; }
  desenhaGelo() {
    let n = 0; const o = this.aux, M = this.cristais; for (const b of this.inimigos) if (b.gelo > 0 && !b.morto) for (let i = 0; i < 11 && n < 90; i++) { const g = TAU * i / 11 + sorte(i) * .5, r = b.raio * (.72 + .3 * sorte(i * 3)), h = b.alto * (.34 + .42 * sorte(i * 7)) * limite((1 - b.gelo / 9) * 1.2) * suave(0, .1, b.gelo); o.position.set(b.x + Math.cos(g) * r, -.02 + b.y, b.z + Math.sin(g) * r); o.rotation.set(Math.sin(g) * .2, sorte(i) * 6, -Math.cos(g) * .2, 'ZXY'); o.scale.set(.2 + .13 * sorte(i * 5), h, .2 + .13 * sorte(i * 5)); o.updateMatrix(); M.setMatrixAt(n++, o.matrix); } M.count = n; M.visible = n > 0; if (n) M.instanceMatrix.needsUpdate = true;
  }
  /** o golpe vira raio e salta para quem está perto. h = de quem é; feridos = quem já levou; n = quantos saltos */
  corrente(h, feridos, dano, n = 2, alcance = 3.7) {
    const vistos = new Set(feridos), de = feridos[0]; let a = de ? v(de.x, 1 + de.y, de.z) : v(h.x, 1, h.z);
    for (let k = 0; k < n; k++) { let m = null, d = alcance; for (const b of this.inimigos) { if (b.morto || b.intocavel || vistos.has(b)) continue; const l = Math.hypot(b.x - a.x, b.z - a.z); if (l < d) { d = l; m = b; } } if (!m) break; vistos.add(m); const p = v(m.x, Math.min(1.05, m.alto * .6) + m.y, m.z), l = d || 1; this.fx.raio(a, p, .055, h.cor, .26); this.fx.raio(a, p, .025, BRANCO, .2, .4); this.fx.impacto(p, .85, h.cor, null, BRANCO); this.som.choque(); m.leva(dano, { d: { x: (m.x - a.x) / l, z: (m.z - a.z) / l }, forca: 2.4, ponto: p, i: 1, tipo: 'corrente' }); a = p; }
  }

  /** o poder deixou a marca dele no chão. Se outro poder cair ali, os dois se juntam */
  marcaPoder(w, x, z) { const a = this.ultimoPoder; if (a && a.id !== w.id && this.t - a.t < ENCONTRO.tempo && Math.hypot(a.x - x, a.z - z) < ENCONTRO.raio && juntaPoderes(this, a, w, (a.x + x) / 2, (a.z + z) / 2)) { this.ultimoPoder = null; return; } this.ultimoPoder = { id: w.id, cor: w.cor, miolo: w.miolo, x, z, t: this.t }; }

  /* fogo e veneno: ferem aos poucos, não seguram o combo e passam de um para o outro */
  envenena(b) { if (b.morto || b.vida <= 0 || b.estado === 'espera') return; if (!b.veneno) { this.som.veneno(); this.fx.nuvem(v(b.x, 1, b.z), .5, 7, 0, .5, .4); } b.veneno = { t: 5, p: Math.min(b.veneno?.p ?? .5, .5) }; }
  incendeia(b) { if (b.morto || b.vida <= 0 || b.estado === 'espera') return; if (!b.fogo) { this.som.fogo(); this.fx.nuvem(v(b.x, .8, b.z), .6, 8, 2, .5, .5); b.assusta?.(); } b.fogo = { t: 3, p: Math.min(b.fogo?.p ?? .35, .35) }; }
  /** dano sem empurrão nem combo, mas com pontos */
  fere(b, dano, tipo = '') {
    if (b.morto || b.vida <= 0 || b.intocavel && b.estado !== 'caido') return; b.vida -= dano; b.mostraVida = 3; this.danoTotal += dano; this.soma(dano * 10); const p = v(b.x + ac(-.25, .25), b.alto * .85 + b.y, b.z + .2), H = this.heroi, l = H.dist(b) || 1, d = { x: (b.x - H.x) / l, z: (b.z - H.z) / l }; this.numero(p, Math.max(1, Math.round(dano)), tipo); if (b.corpo) b.corpo.clarao = Math.max(b.corpo.clarao || 0, .35); else b.b.clarao = Math.max(b.b.clarao || 0, .35);
    if (b.rival) { b.confere(); if (b.vida <= 0) b.tomba(d, p); } else if (b.vida <= 0) b.morre(d, false);
  }
  males(b, dt) {
    b.cinza = Math.max(0, b.cinza - dt); if (b.gelo > 0 && (b.gelo -= dt) <= 0 && !b.morto) this.quebraGelo(b, false); if (b.morto || !b.fogo && !b.veneno) return; const pulso = (q, cada, dano, tipo) => { q.t -= dt; q.p -= dt; if (q.p <= 0) { q.p += cada; this.fere(b, dano, tipo); } return q.t > 0 && !b.morto ? q : null; };
    if (b.veneno) b.veneno = pulso(b.veneno, .5, b.rival ? 3 : 4, 'veneno'); if (b.fogo && !b.morto) { for (const q of this.inimigos) if (q !== b && !q.morto && !q.fogo && !q.cinza && !q.intocavel && Math.hypot(q.x - b.x, q.z - b.z) < 1.25) this.incendeia(q); b.fogo = pulso(b.fogo, .4, b.rival ? 3 : 3.6, 'fogo'); if (!b.fogo) b.cinza = 3.5; }
  }
  desenhaMales(b) {
    const { fumos, quadros, riscos } = this.fx, t = this.t, a = b.alto;
    if (b.fogo) { const k = Math.min(1, b.fogo.t * 2.5); for (let i = 0; i < 11; i++) { const q = t * 1.9 + sorte(i * 7 + b.vidaMax), n = Math.floor(q), u = q - n, s = i * 31 + n * 7, r = b.raio * (.35 + .75 * sorte(s)), g = TAU * sorte(s + 3); fumos.poe(b.x + Math.cos(g) * r, b.y + a * (.12 + .5 * sorte(s + 5)) + u * .75, b.z + Math.sin(g) * r + .12, (.62 - .28 * u) * k, .08 + u * .85, s, 2, .95); } quadros.poe(v(b.x, b.y + a * .5, b.z), 2.1 + .2 * Math.sin(t * 23), FOGO, .5 * k); if (this.fx.luz.f < 3.4 * k) { this.fx.luz.p.set(b.x, 1, b.z); this.fx.luz.cor = FOGO; this.fx.luz.f = 3.4 * k; } }
    if (b.veneno) { const k = Math.min(1, b.veneno.t * 2); for (let i = 0; i < 7; i++) { const q = t * .85 + sorte(i * 5 + b.vidaMax), n = Math.floor(q), u = q - n, s = i * 17 + n * 5, r = b.raio * (.5 + .7 * sorte(s)), g = TAU * sorte(s + 2), p = v(b.x + Math.cos(g) * r, b.y + a * (.3 + .55 * sorte(s + 4)) + u * .55, b.z + Math.sin(g) * r + .15); quadros.poe(p, (.13 + .13 * sorte(s + 1)) * Math.sin(Math.PI * Math.min(1, u * 1.15)) * k, VERDE, 1, ANEL); quadros.poe(p, .12 * k, VERDE, .8 * (1 - u)); } quadros.poe(v(b.x, b.y + a * .5, b.z), 1.9, VENENO, .42 * k * (.75 + .25 * Math.sin(t * 6))); for (let i = 0; i < 3; i++) { const u = (t * .9 + i / 3) % 1, g = i * 2.1; riscos.poe(v(b.x + Math.cos(g) * b.raio * .8, b.y + a * .62 - u * a * .5, b.z + .2), v(b.x + Math.cos(g) * b.raio * .8, b.y + a * .62 - u * a * .5 - .1, b.z + .2), .05, VERDE, k * (1 - u)); } }
  }
  /** Estouro: o fogo ou o veneno que o inimigo carrega explode, e respinga nos outros */
  estoura(b) {
    const f = !!b.fogo, w = !!b.veneno, dois = f && w, p = v(b.x, .85, b.z), r = dois ? 3.1 : 2.4, dano = dois ? 46 : 28, cor = f ? FOGO : VERDE; b.fogo = b.veneno = null; b.cinza = 1.2; this.fx.impacto(p, dois ? 3 : 2.2, cor, null, BRANCO); this.fx.anel(v(b.x, .04, b.z), .5, r * 2.1, .45, cor); this.fx.raios(p, r, dois ? 44 : 28, dois ? OURO : cor, .5, .07); if (f) this.fx.nuvem(p, 1.2, 15, 2, .6, 1); if (w) this.fx.nuvem(p, 1.2, 13, 0, .7, .8); this.fx.poeira(v(b.x, 0, b.z), 1.8, 12); this.som.explode(dois ? .9 : .6); this.tremor = Math.max(this.tremor, dois ? .34 : .22); this.congela = Math.max(this.congela, .07); this.ev('estouro', { p: v(b.x, b.alto + .3, b.z), dois });
    for (const q of [...this.inimigos]) { const dx = q.x - b.x, dz = q.z - b.z, l = Math.hypot(dx, dz) || 1; if (q === b) { this.fere(q, dano, 'forte'); continue; } if (q.morto || q.intocavel || l > r) continue; q.leva(dano, { d: { x: dx / l, z: dz / l }, forca: 6, lanca: true, ponto: v(q.x, 1, q.z), i: 2, tipo: 'estouro' }); if (f) this.incendeia(q); if (w) this.envenena(q); }
  }
  /** Lâmina de vento: sai do terceiro golpe e atravessa todos na frente */
  lanca(h) { const s = Math.sin(h.ang), c = Math.cos(h.ang); this.laminas.push({ h, x: h.x + s * .7, z: h.z + c * .7, s, c, t: 0, vistos: new Set(this.inimigos.filter(b => h.dist(b) < 1.5)) }); this.som.corte(); }
  passoLaminas(dt) {
    for (const q of this.laminas) { this.heroi = q.h; q.t += dt; q.x += q.s * 12 * dt; q.z += q.c * 12 * dt; if (q.t > .72) continue; for (const b of this.inimigos) { if (b.morto || b.intocavel || q.vistos.has(b)) continue; const dx = b.x - q.x, dz = b.z - q.z, f = dx * q.s + dz * q.c, l = Math.abs(dx * q.c - dz * q.s); if (Math.abs(f) > .55 + b.raio || l > 1.15 + b.raio) continue; q.vistos.add(b); const p = v(b.x - q.s * b.raio, Math.min(1, b.alto * .55), b.z + .15); b.leva(20, { d: { x: q.s, z: q.c }, forca: 4, ponto: p, i: 1, tipo: 'lamina' }); this.fx.impacto(p, .85, AR, { x: q.s, z: q.c }); if (conta(this.tem, 'fogo')) this.incendeia(b); if (conta(this.tem, 'veneno')) this.envenena(b); } for (const w of this.vasos) if (!w.quebrado && Math.hypot(w.x - q.x, w.z - q.z) < 1) this.bateVaso(w); } this.laminas = this.laminas.filter(q => q.t < .8);
  }
  desenhaLaminas() {
    const fogo = conta(this.tem, 'fogo') > 0, veneno = conta(this.tem, 'veneno') > 0; for (const q of this.laminas) { const k = suave(0, .06, q.t) * suave(.8, .55, q.t), tam = 1.05 + .5 * Math.min(1, q.t * 4); for (let j = 0; j < 3; j++) { const a = -j * .34, ps = Array.from({ length: 15 }, (_, i) => { const w = (i / 14 * 2 - 1) * 1.28, r = tam * (1 - j * .1); return v(q.x + q.s * (Math.cos(w) * r * .85 - .5 + a) + q.c * Math.sin(w) * r * .3, .95 + Math.sin(w) * r * .92, q.z + q.c * (Math.cos(w) * r * .85 - .5 + a) - q.s * Math.sin(w) * r * .3); }); this.fx.fitas.poe(ps, u => (.2 - j * .055) * Math.pow(Math.sin(Math.PI * u), .8), j ? AR : BRANCO, () => k * (1 - j * .3)); } const p = v(q.x, .95, q.z); this.fx.quadros.poe(p, 2.4, fogo ? FOGO : veneno ? VERDE : AR, .5 * k); if (fogo || veneno) for (let i = 0; i < 6; i++) { const w = (i / 5 * 2 - 1) * 1.1; this.fx.fumos.poe(q.x - q.s * (.2 + .3 * sorte(i)), .95 + Math.sin(w) * tam * .8, q.z, .5 * k, .15 + .6 * ((this.t * 5 + sorte(i)) % 1), i * 3 + Math.floor(this.t * 5), fogo ? 2 : 0, .9); } }
  }

  /** quem está de pé e vai mais à frente: é por ele que o roteiro se guia */
  get lider() { let m = null; for (const h of this.herois) if (h.vida > 0 && (!m || h.x > m.x)) m = h; return m || this.herois[0]; }
  /** em dupla, os perigos procuram ora um, ora outro */
  get daVez() { const l = this.herois; if (l.length < 2) return l[0]; const h = l[Math.floor(this.t / 2.3) % l.length]; return h.vida > 0 ? h : this.lider; }
  /** quem este inimigo persegue: o mais perto. Só muda de ideia quando não está no meio de um golpe */
  alvoDe(b) {
    const l = this.herois; if (l.length < 2) return l[0]; const vale = h => h.vida > 0 && h.estado !== 'caido', [p, q] = l; let a = b.alvoH || (b.dist(p) <= b.dist(q) ? p : q); const o = a === p ? q : p, solto = /^(segue|pensa|espera|surge|recupera|fora|entra)$/.test(b.estado);
    if (vale(o) && (!vale(a) && (solto || a.vida <= 0) || solto && (b.dist(o) < b.dist(a) - .9 || b.rival && b.estado === 'pensa' && b.te < .017 && acaso() < .35))) a = o; return b.alvoH = a;
  }
  /** quem caiu levanta: acontece quando o trecho acaba */
  levantaTodos(k = .4) { for (const h of this.herois) if (h.vida <= 0) h.renasce(k); }
  passo(real, cmd) {
    const T = this.herois, cmds = Array.isArray(cmd) ? cmd : [cmd], par = T.length > 1; if (par) this.congela = Math.min(this.congela, .06);
    this.tr += real; for (let i = 0; i < T.length; i++) if (cmds[i].pede.guarda < .24) { cmds[i].pede.guarda = 9; this.heroi = T[i]; this.guarda(); } this.heroi = this.lider;
    if (this.congela > 0) { const c = Math.min(this.congela, real); this.congela -= c; real -= c; this.fx.dt += c * .5; if (real <= 0) return 0; } let dt = real; if (this.lento) { dt *= this.lento.k; this.lento.t -= real; if (this.lento.t <= 0) this.lento = null; } this.t += dt; this.fx.dt += dt; this.tremor *= Math.pow(.5, real / .075); this.escuro = 0; this.freio = T.some(h => h.estado === 'poder') ? this.freio : segue(this.freio, 1, .05, dt); const alvos = this.inimigos.filter(b => !b.morto); this.calmaria = alvos.length ? 0 : this.calmaria + dt; if (this.combo && this.ativo) { const k = !alvos.length ? .3 : alvos.every(b => b.intocavel) ? 0 : this.freio < .9 || T.some(h => h.estado === 'cura') ? .2 : 1; this.comboT -= dt * k; if (this.comboT <= 0) this.zeraCombo(); }
    let escuro = 0; for (let i = 0; i < T.length; i++) { const H = this.heroi = T[i]; H.passo(dt, cmds[i]); escuro = Math.max(escuro, this.escuro); H.corpo.passo(dt); } this.escuro = escuro; this.heroi = this.lider; if (this.agenda.length) { const l = this.agenda; this.agenda = []; for (const q of l) { this.heroi = q.h || this.lider; q.t -= dt; if (q.t <= 0) q.f(); else this.agenda.push(q); } } this.camara = Math.max(0, this.camara - real); const di = this.di = dt * this.freio * (this.camara > 0 ? mix(.28, 1, suave(.35, 0, this.camara)) : 1); this.passoVasos(dt); this.passoLaminas(dt); this.heroi = this.lider; this.cerco.passo(di); this.heroi = this.daVez; for (const p of this.perigos) p.passo(di); for (const b of [...this.inimigos]) { this.heroi = this.alvoDe(b); this.males(b, di); b.passo(di); if (b.rival) b.corpo.passo(b.gelo > 0 ? 0 : b.preso > 0 ? di * .4 : di); } this.heroi = this.lider;
    // ninguém ocupa o mesmo lugar
    const vivos = this.inimigos.filter(b => !b.morto && b.estado !== 'espera' && b.estado !== 'fora' && b.estado !== 'entra'); for (const H of T) if (H.estado !== 'esquiva' && (H.estado !== 'caido' || H.levantando)) vivos.push(H);
    for (let i = 0; i < vivos.length; i++) for (let j = i + 1; j < vivos.length; j++) { const a = vivos[i], b = vivos[j]; if (a.ehHeroi && b.ehHeroi || a.estado === 'caido' && !a.levantando || b.estado === 'caido' && !b.levantando || Math.abs(a.y - b.y) > 1) continue; const dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz) || .01, m = (a.raio + b.raio) * .92, s = a.peso + b.peso, poe = (x, z, k) => { a.x -= x * (1 - k); a.z -= z * (1 - k); b.x += x * k; b.z += z * k; }; if (l < m) { const p = (m - l) * Math.min(1, dt * 14); poe(dx / l * p, dz / l * p, a.peso / s); }
      // no duelo, os dois abrem espaço para os lados da tela e voltam para a mesma faixa
      if ((a.rival || b.rival) && (a.ehHeroi || b.ehHeroi) && Math.abs(dz) < 1.2) { const calmo = !/golpe|avanca|avisa|poder/.test(a.estado + b.estado), e = calmo ? FRENTE : m, falta = Math.sqrt(e * e - Math.pow(Math.min(Math.abs(dz), .3 * e), 2)) - Math.abs(dx), k = calmo ? (a.ehHeroi ? .7 : .3) : a.peso / s; if (falta > 0) { poe((Math.abs(dx) > .05 ? Math.sign(dx) : a.ehHeroi ? a.lado : -b.lado) * Math.min(falta, dt * (a.levantando || b.levantando ? 1.5 : .9)), 0, k); if (calmo && Math.abs(dz) > .25) poe(0, -Math.sign(dz) * Math.min(Math.abs(dz) - .25, dt * .6), k); } } }
    for (const b of this.bolas) { b.t += di; b.x += b.vx * di; b.z += b.vz * di; b.y = mix(b.y, 1.0, 1 - Math.pow(.5, di / .2)); if (b.nossa) { for (const q of this.inimigos) if (!q.morto && !q.intocavel && Math.hypot(q.x - b.x, q.z - b.z) < q.raio + .3) { const l = Math.hypot(b.vx, b.vz); q.leva(b.dano, { d: { x: b.vx / l, z: b.vz / l }, forca: 5, lanca: true, ponto: v(b.x, b.y, b.z), i: 2, tipo: 'devolvida', fator: 2, quebra: true }); if (b.raio) this.corrente({ x: q.x, z: q.z, cor: AR }, [q], 20, 2, 4.2); else if (!b.olho) this.incendeia(q); if (q.tipo === 'pesado' && !q.morto) q.atordoa(2.2); b.t = 99; this.fx.impacto(v(b.x, b.y, b.z), 1.4, b.raio ? AR : FOGO); break; } } else for (const H of T) if (b.t < 90 && !b.nossa && Math.hypot(H.x - b.x, H.z - b.z) < .48) { const l = Math.hypot(b.vx, b.vz), r = H.leva(b.dano, { d: { x: b.vx / l, z: b.vz / l }, forca: 3, quem: null, ponto: v(b.x, b.y, b.z) }); if (r === 'perfeito') this.rebate(b, H); else if (r !== 'nada') { b.t = 99; if (b.raio) this.fx.raios(v(b.x, b.y, b.z), 1.3, 18, AR, .3, .05); else this.fx.nuvem(v(b.x, b.y, b.z), .45, 7, 2, .4); } } if (b.x < this.limites[0] - 3 || b.x > this.limites[1] + 3 || b.t > 4) b.t = 99; } this.bolas = this.bolas.filter(b => b.t < 90);
    for (const m of this.meteoros) { m.t += di; if (m.t > .95 && !m.foi) { m.foi = true; const p = v(m.x, .2, m.z); this.fx.impacto(p, 1.7, FOGO); this.fx.anel(p.clone().setY(.04), .4, 3.6, .4, FOGO); this.fx.nuvem(p, .9, 12, 2, .6, .8); this.fx.lascas(p, 1.4, 20, [rgb('#ff8a2a'), rgb('#4a2020')]); this.fx.poeira(p.setY(0), 1.4, 10); this.som.explode(.6); this.tremor = Math.max(this.tremor, .2); for (const H of T) if (Math.hypot(H.x - m.x, H.z - m.z) < 1.2) { const l = Math.hypot(H.x - m.x, H.z - m.z) || 1; H.leva(12, { d: { x: (H.x - m.x) / l, z: (H.z - m.z) / l }, forca: 4, noAr: true }); } } } this.meteoros = this.meteoros.filter(m => !m.foi);
    for (const b of this.bonus) { const H = this.heroi = par ? this.pegaDe(b) : T[0]; b.t += dt; const d = Math.hypot(H.x - b.x, H.z - b.z); if (b.t > .45 && d < (b.tipo === 'moeda' ? 4.5 : b.tipo === 'escama' ? 1.5 : 2.2) && H.vida > 0) { const k = 1 - Math.pow(.5, dt / .07); b.x = mix(b.x, H.x, k); b.z = mix(b.z, H.z, k); b.y = mix(b.y, 1, k); if (d < .5) { b.foi = true; b.m.visible = false; if (b.tipo === 'moeda') { this.soma(50 * this.vezes); this.fx.brilho(v(b.x, 1, b.z), .9, .2, OURO, .9, ESTRELA); this.som.moeda(); } else if (b.tipo === 'escama') T.forEach(h => h.vida > 0 && h.dourado(10)); else { if (b.tipo === 'vida') H.cura(18); else H.energia = Math.min(100, H.energia + 28); const c = b.tipo === 'vida' ? ROSA : VERDE; this.fx.brilho(v(H.x, 1, H.z), 2.4, .4, c, .8); this.fx.raios(v(H.x, 1, H.z), 1.2, 12, c); this.som.bonus(b.tipo); } this.ev('bonus', b.tipo); } } else if (b.tipo === 'escama') { b.y = 1.15 + .1 * Math.sin(this.t * 2.4); } else { b.vy -= 11 * dt; b.y += b.vy * dt; b.x += b.vx * dt; b.z = limite(b.z + b.vz * dt, -2.1, 2.2); if (b.y < .42) { b.y = .42; b.vy = Math.abs(b.vy) > 1.6 ? -b.vy * .45 : 0; b.vx *= .6; b.vz *= .6; } } if (b.foi) this.cena.remove(b.m); } this.bonus = this.bonus.filter(b => !b.foi);
    this.heroi = this.lider; if (combinado()) { for (const h of T) h.vira(dt); for (const b of this.inimigos) if (b.rival) { if (b.estado !== 'fora') b.vira(di); if (b.morto) b.tMorto = (b.tMorto || 0) + di; } } this.avisos.passo(di); this.pedacos.passo(dt); this.inimigos = this.inimigos.filter(b => { const sai = b.morto && (!b.rival || b.tMorto > 3.1); if (sai && b.rival) b.fim(); return !sai; }); return dt;
  }
  /** quem está mais perto do que caiu no chão */
  pegaDe(b) { let m = null, d = 1e9; for (const h of this.herois) if (h.vida > 0) { const l = Math.hypot(h.x - b.x, h.z - b.z); if (l < d) { d = l; m = h; } } return m || this.herois[0]; }
  /** meu = o herói desta tela */
  desenha(dt, meu = this.herois[0]) {
    for (const h of this.herois) { this.heroi = h; h.desenha(dt); if (h.vida <= 0 && this.herois.length > 1) this.desenhaAjuda(h); } for (const b of this.inimigos) { this.heroi = b.alvoH || meu; b.desenha(dt * this.freio); if (b.fogo || b.veneno) this.desenhaMales(b); } this.heroi = meu; this.desenhaGelo(); desenhaMarca(this); this.desenhaLaminas(); this.cerco.desenha(dt); for (const p of this.perigos) p.desenha(dt); const { quadros, fumos } = this.fx;
    for (const b of this.bolas) { const p = v(b.x, b.y, b.z), g = 1 + .12 * Math.sin(this.t * 70), c = b.nossa ? VERDE : b.raio ? AR : b.olho ? MAGIA : FOGO; if (b.raio) { this.desenhaBolaDeRaio(b, p, c); continue; } quadros.poe(p, 1.15 * g, c, 1); quadros.poe(p, .55 * g, BRANCO, 1); quadros.poe(p, .9, BRANCO, .7, RAIOS, this.t * 9); for (let i = 0; i < 12; i++) { const u = i / 12; fumos.poe(b.x - b.vx * u * .13 + (sorte(i) - .5) * .12, b.y + (sorte(i * 3) - .5) * .12, b.z - b.vz * u * .13, .36 - .2 * u, u * .85 + .08, i + Math.floor(this.t * 20), b.nossa ? 0 : b.olho ? 4 : 2, .95); } if (!b.nossa && this.fx.luz.f < 4) { this.fx.luz.p.copy(p); this.fx.luz.cor = c; this.fx.luz.f = 4; } }
    for (const m of this.meteoros) { const u = m.t / .95, k = suave(.35, 1, u); if (k <= 0) continue; const h = 8 * (1 - k), p = v(m.x + h * .3, h + .2, m.z); quadros.poe(p, 1.5, FOGO, 1); quadros.poe(p, .7, BRANCO, .9); for (let i = 0; i < 14; i++) { const w = i / 14; fumos.poe(p.x + w * .8, p.y + w * 2.6, p.z, .65 - .3 * w, w * .8 + .1, i + Math.floor(this.t * 24), i % 3 ? 2 : 8, .95); } }
    for (const b of this.bonus) { b.m.position.set(b.x, b.y + .06 * Math.sin(this.t * 4 + b.x), b.z); b.m.rotation.y = this.t * 2.6 + b.x; if (b.tipo === 'escama') { b.m.rotation.y = this.t * 1.8; const p = b.m.position, k = suave(0, .4, b.t); b.m.scale.setScalar(k); quadros.poe(p, 2.6 + .3 * Math.sin(this.t * 4), OURO, .6 * k); quadros.poe(p, 3.6, OURO, .75 * k, RAIOS, this.t * .8); quadros.poe(p, 2.7, BRANCO, .4 * k, RAIOS, -this.t * 1.2); quadros.poe(v(b.x, .03, b.z), 1.7 + .2 * Math.sin(this.t * 5), OURO, .8 * k, ANEL + 10); quadros.poe(v(b.x, 2.5, b.z), 1.5, OURO, .4 * k); for (let i = 0; i < 9; i++) { const w = this.t * .8 + sorte(i), n = Math.floor(w), u = w - n, a = TAU * sorte(i * 3 + n), r = .5 + .4 * sorte(i + n * 5); this.fx.riscos.poe(v(b.x + Math.cos(a) * r, .1 + 2.3 * u, b.z + Math.sin(a) * r), v(b.x + Math.cos(a) * r, .28 + 2.3 * u, b.z + Math.sin(a) * r), .045, OURO, k * Math.sin(Math.PI * u)); } continue; } const o = b.tipo === 'moeda', c = b.tipo === 'vida' ? ROSA : o ? OURO : VERDE; if (o) b.m.rotation.y = this.t * 6 + b.x * 3; quadros.poe(b.m.position, (o ? .55 : .95) + .12 * Math.sin(this.t * 5), c, .55); }
  }
  /** o anel de quem caiu enche enquanto o amigo ajuda */
  desenhaAjuda(h) { const { quadros, riscos } = this.fx, t = this.t, k = h.ajuda, p = v(h.x, .04, h.z); quadros.poe(p, 2.5 + .14 * Math.sin(t * 5), h.quemAjuda ? OURO : h.cor, .75, ANEL + 10); quadros.poe(v(h.x, .4, h.z), 2, h.cor, .3 + .2 * Math.sin(t * 5)); for (let i = 0; i < 28; i++) { const a = TAU * i / 28 - Math.PI / 2, x = h.x + Math.cos(a) * 1.18, z = h.z + Math.sin(a) * .95, on = i / 28 < k; riscos.poe(v(x, .05, z), v(x, on ? .42 : .14, z), on ? .09 : .04, on ? OURO : h.cor, on ? 1 : .5); } }
  /** a bola dos atiradores da montanha: um miolo branco com fios que tremem em volta e um rastro de faíscas */
  desenhaBolaDeRaio(b, p, c) {
    const { quadros, riscos } = this.fx, n = Math.floor(this.t * 26); quadros.poe(p, 1.5 + .2 * Math.sin(this.t * 47), c, .8); quadros.poe(p, .62, BRANCO, 1); quadros.poe(p, 1.0, BRANCO, .8, RAIOS, this.t * 14); for (let i = 0; i < 7; i++) { let a = p; const w = i * 1.7 + n * 2.3; for (let k = 1; k < 4; k++) { const q = v(p.x + Math.cos(w + k * .8) * .15 * k + (sorte(n + i * 7 + k) - .5) * .16, p.y + Math.sin(w + k * .7) * .15 * k + (sorte(n + i * 5 + k * 3) - .5) * .16, p.z + (sorte(n + i + k * 9) - .5) * .3); riscos.poe(a, q, .035, i % 2 ? c : BRANCO, 1.1 - k * .2); a = q; } }
    for (let i = 1; i < 9; i++) { const u = i / 9, x = b.x - b.vx * u * .14, z = b.z - b.vz * u * .14, y = b.y + (sorte(n + i * 3) - .5) * .3; riscos.poe(v(x, y, z), v(x - b.vx * .02, y + (sorte(n + i) - .5) * .22, z - b.vz * .02), .05 * (1 - u), c, 1 - u); } if (this.fx.luz.f < 4.4) { this.fx.luz.p.copy(p); this.fx.luz.cor = c; this.fx.luz.f = 4.4; }
  }
  limpa() { for (const b of this.inimigos) b.fim(); this.inimigos = []; for (const p of this.perigos) p.limpa(); for (const b of this.bonus) this.cena.remove(b.m); this.bonus = []; this.bolas = []; this.meteoros = []; this.laminas = []; this.agenda = []; this.ultimoPoder = null; this.camara = 0; this.cerco.limpa(); this.avisos.limpa(); this.pedacos.limpa(); this.fichas = 0; this.freio = 1; this.lento = null; this.congela = 0; this.fx.limpa(); }
  limpaVasos() { for (const q of this.vasos) if (!q.aoBater) this.cena.remove(q.m); this.vasos = []; }
}
