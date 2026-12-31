// A finalização dos duelos: o tempo para, a câmera gira em volta dos dois e cada lutador termina do jeito dele.
// É uma receita como as do roteiro: "yield 1" espera um segundo, "yield () => ..." espera acontecer. Qualquer botão pula.
import { acaso } from './acaso.js';
import { v, rgb } from './efeitos.js';
import { GOLPE } from './golpes.js';
import { limite, mix, suave, sorte, TAU } from './util.js';

const BRANCO = [1, 1, 1], GELO = rgb('#7fdcff');
export const NOMES = { serpente: 'Abraço da serpente', barbaro: 'Fúria das garras', gelo: 'Estátua de gelo', vulcao: 'Erupção', raio: 'Mil raios', sombrio: 'Última sombra' };

/** J = o jogo, r = o rival, op = { cam, calmo, clarao(cor, k), treme, longa } */
export function* finaliza(J, r, op) {
  if (r.final) return yield* r.final(J, op);
  const { L, H } = J, { cam, calmo } = op, fx = L.fx, som = L.som, C = H.corpo, R = r.corpo, g = r.k || 1; let lado = r.x >= H.x ? 1 : -1; const meio = () => (H.x + r.x) / 2;
  const [A, B] = L.limites, longe = 1.32 * (.6 + .4 * g), cx = limite(meio(), A + 2.4, B - 2.4), z0 = limite((H.z + r.z) / 2, -.9, .7), rx = cx + lado * longe / 2; let hx = cx - lado * longe / 2, hz = z0;
  // fica cada um no seu lugar, de frente para o outro
  const poe = (x, z = z0) => { H.x = x; H.z = z; H.y = 0; H.ang = Math.atan2(r.x - x, r.z - z || .001); H.lado = r.x >= x ? 1 : -1; };
  H.vai('cena'); H.m = null; H.pw = null; H.tp = null; H.invencivel = 99; H.golpeAtual = null; H.vx = H.vz = H.vy = 0; H.noAr = false; L.agenda = []; L.ultimoPoder = null; L.freio = 1; L.lento = null; L.congela = .3; L.escuro = 0; C.toca('parado', { volta: true, mescla: .12 });
  r.x = rx; r.z = z0; r.y = 0; r.ang = r.angV = lado > 0 ? -Math.PI / 2 : Math.PI / 2; r.vx = r.vz = 0; poe(hx); H.angV = H.ang; op.clarao('#ffffff', .8); som.explode(1); som.gongo(); op.treme(120);
  const solto = calmo ? 0 : 1; cam.foco = { x: cx, y: 1.05, z: 4.1 * (.55 + .45 * g), zp: 5.6 * (.55 + .45 * g), alvo: .98 * (.4 + .6 * g), alvop: .7, meia: .1, eixo: z0, giro: -.72 * lado * solto, gira: .26 * lado * solto, meiaG: .12 };
  /** um golpe inteiro, com o contato na hora certa */
  const bate = function* (m, { r: rit = 1, para = .07, forte = false, som: s = 1 } = {}) {
    const q = GOLPE[m], ts = C.ev[m].golpes.map(k => k.t); H.m = m; C.toca(m, { de: q.de, ritmo: q.r * rit, mescla: .08 }); som.vento(forte ? .6 : 1);
    for (let i = 0; i < ts.length; i++) { yield () => C.t >= ts[i] || C.mov !== m; atinge(H.ponto(C.ponto(m, i)).y, para, forte, s); }
    yield .07;
  }, atinge = (y, para = .07, forte = false, s = 1) => {
    const d = { x: Math.sign(r.x - H.x) || lado, z: 0 }, p = v(mix(r.x, H.x, .28), limite(y, .5, 1.7 * g), mix(r.z, H.z, .28) + .1); L.congela = para; L.tremor = Math.max(L.tremor, forte ? .4 : .2); fx.impacto(p, forte ? 2.2 : 1.3, H.cor, d, H.miolo); fx.raios(p, forte ? 3 : 1.7, forte ? 40 : 18, H.cor, .4, .05); fx.lascas(p, 1, 8, [r.cor, r.miolo], .5, d); som.golpe(forte ? 1.4 : s); op.treme(forte ? 60 : 25);
    R.clarao = 1; R.toca(outra(), { de: .02, mescla: .05, ritmo: 1 }); R.vivo.bate(d.x, d.z, forte ? 1.2 : .8, y > 1.2 ? 1 : 0); r.x += d.x * (forte ? .12 : .05);
  }, outra = () => (r.vez = (r.vez || 0) + 1) % 3 ? r.vez % 2 ? 'hit' : 'hit2' : 'recuo';
  /** o poder dele de perto: a última coisa que o rival vê */
  const solta = function* (de = .9) {
    poe(H.x, H.z); H.m = null; H.vai('poder'); H.pw = H.seu; H.fasePoder = 0; H.alvo = null; H.distPoder = Math.max(1.5, H.dist(r)); C.toca('power', { de, mescla: .12, ritmo: 1.7 }); som.carga(.6); if (cam.foco) Object.assign(cam.foco, { z: cam.foco.z * 1.12, zp: cam.foco.zp * 1.06 }); R.toca('tonto', { de: .6, ritmo: .8, volta: true, mescla: .15 });
    yield () => H.fasePoder || H.estado !== 'poder'; yield () => { const q = H.seu.tp; if (q && !q.f2 && acaso() < .4) { R.clarao = Math.max(R.clarao, .6); R.vivo.bate(lado, 0, .3, 0); } return !q || q.f2; };
  };
  /** some num clarão e aparece em outro lugar */
  const pisca = (x, z, cor = H.cor) => { const a = v(H.x, 1, H.z), b = v(x, 1, z); fx.raio(a, b, .16, cor, .26, .35, 12); fx.raio(a, b, .06, BRANCO, .22, .35, 12); fx.impacto(a, 1, cor, null, BRANCO); poe(x, z); H.angV = H.ang; C.clarao = 1; som.choque(); som.lanca(); };
  const FIM = {
    *serpente() {
      yield* bate('baixo', { r: 1.1 }); yield* bate('gancho', { r: 1.1 });
      // a serpente dá a volta no rival e aperta
      const s = L.t; som.poder('cobra', .9); fx.solte(1.5, t => { const k = t / 1.5, f = suave(0, .1, k) * suave(1, .8, k), ap = 1 - .35 * suave(.55, .8, k), ps = Array.from({ length: 34 }, (_, i) => { const w = i / 33, a = -s * 3 + t * 7 + w * TAU * 2.4; return v(r.x + Math.cos(a) * .72 * g * ap, .15 + (w * 1.7 + .1 * Math.sin(t * 9 + i)) * g * Math.min(1, k * 3), z0 + Math.sin(a) * .62 * g * ap); }); fx.fitas.poe(ps, w => .2 * Math.pow(Math.sin(Math.PI * Math.min(1, w * 1.05 + .06)), .5), H.cor, () => f); fx.fitas.poe(ps, w => .08 * Math.pow(Math.sin(Math.PI * w), .5), H.miolo, () => f); fx.quadros.poe(ps[33], .7, H.miolo, f); });
      C.toca('guarda2', { volta: true, mescla: .16 }); H.m = null; yield .72; atinge(1, .1, false, .8); yield .4; yield* solta();
    },
    *barbaro() {
      for (const [m, n] of [['cruzado', 1], ['gancho', -1], ['martelo', 1]]) { yield* bate(m, { r: 1.15, forte: m === 'martelo' }); for (let i = 0; i < 3; i++) { const y = .5 + .42 * i * g, p = v(r.x - .9, y + .5 * n, z0 + .25), q = v(r.x + .9, y - .5 * n, z0 + .35); fx.corta(1, p, q, .24, H.cor, .34); fx.corta(1, p, q, .1, BRANCO, .28); } som.corte(); }
      yield* solta();
    },
    *gelo() {
      yield* bate('faca', { r: 1.1 }); r.gelo = 9; R.ritmo = 0; fx.nuvem(v(r.x, .9, z0), 1, 14, 3, .8, .4); fx.raios(v(r.x, 1, z0), 2.4, 30, GELO, .5, .06); fx.anel(v(r.x, .04, z0), .3, 5, .5, GELO); som.quebra(); op.clarao('#cdf2ff', .4); C.toca('guarda2', { volta: true, mescla: .18 }); H.m = null; if (cam.foco) cam.foco.gira *= 2.4; yield .85;
      // gira e quebra a estátua
      r.gelo = 9; yield* (function* () { const q = GOLPE.giratorio; H.m = 'giratorio'; C.toca('giratorio', { de: q.de, ritmo: q.r * .8, mescla: .1 }); som.vento(.6); yield () => C.t >= C.ev.giratorio.golpes[0].t; })(); r.gelo = 0; L.quebraGelo(r); fx.lascas(v(r.x, 1.1, z0), 2.6, 60, [BRANCO, GELO, rgb('#2a86c8')], 1.1); atinge(1.2, .16, true); yield .3; yield* solta();
    },
    *vulcao() {
      yield* bate('cruzado'); H.m = 'martelao'; C.toca('martelao', { de: .15, ritmo: .95, mescla: .1 }); som.carga(.4); yield () => C.t >= C.ev.martelao.golpes[0].t; L.congela = .1; L.tremor = .55; som.explode(1); fx.poeira(v(H.x + lado * .6, 0, z0), 2, 16); fx.anel(v(H.x + lado * .6, .04, z0), .4, 6, .5, H.cor); atinge(.6, .1, true);
      for (let i = 0; i < 5; i++) { const x = r.x + (i - 2) * .62, s = i * 7; fx.solte(1.1, t => { const k = suave(0, .12, t) * suave(1.1, .7, t); for (let j = 0; j < 9; j++) { const w = (t * 2.2 + j / 9) % 1; fx.fumos.poe(x + (sorte(s + j) - .5) * .3, w * 2.5 * g, z0 - .35 + (sorte(s + j * 3) - .5) * .3, (.75 - .4 * w) * k, .06 + w * .85, s + j, 2, .95); } fx.quadros.poe(v(x, 1, z0 - .3), 1.7 * k, H.cor, .6 * k); }); som.fogo(); yield .1; } yield .3; yield* solta();
    },
    *raio() {
      for (const [i, m] of ['jab', 'medio', 'direto', 'lateral', 'giratorio'].entries()) { const s = i % 2 ? 1 : -1; if (i) pisca(r.x + s * lado * longe, z0 + [0, .3, -.3, .25, 0][i]); if (cam.foco) cam.foco.x = mix(cx, r.x, .7); yield* bate(m, { r: 1.45, para: .035, forte: i === 4 }); fx.raio(v(r.x + sorte(i) - .5, 8, z0 - .8), v(r.x, .4, z0), .12, H.cor, .24, .3, 14); }
      pisca(r.x - lado * longe * 1.25, z0); yield .12; yield* solta(1.1);
    },
    *sombrio() {
      const VIO = H.cor, some = (x, z) => { fx.nuvem(v(H.x, .9, H.z), 1.1, 14, 4, .7, 1); poe(x, z); H.angV = H.ang; fx.nuvem(v(x, .9, z), 1, 12, 4, .6, .8); som.surge(); };
      if (L.lua) L.lua.carga = 1; L.escuro = .6; some(r.x + lado * longe, z0); if (cam.foco) cam.foco.x = mix(cx, r.x, .7); yield* bate('faca', { r: 1.2 }); some(r.x - lado * longe, z0 + .3); yield* bate('cruzado', { r: 1.3 }); some(r.x + lado * longe, z0 - .3); yield* bate('martelo', { r: 1.2, forte: true });
      for (let i = 0; i < 6; i++) { const a = i * TAU / 6, p = v(r.x + Math.cos(a) * 2, 1.2, z0 + Math.sin(a) * 1.2), q = v(r.x - Math.cos(a) * 2, .7, z0 - Math.sin(a) * 1.2); fx.corta(1, p, q, .3, VIO, .4); som.corte(); yield .05; } some(r.x - lado * longe * 1.15, z0); if (L.lua) L.lua.carga = 0; yield* solta(1);
    },
  };
  yield .34; if (op.longa && !calmo) { J.grito(NOMES[H.id], '', { cor: H.f.cores[1], dura: 1.5, canto: true }); yield* FIM[H.id](); } else yield* solta(1.2);
}
/** depois da finalização: o rival cai de verdade */
export function derruba(J, r, op) { const { L, H } = J, d = { x: Math.sign(r.x - H.x) || 1, z: 0 }; r.gelo = 0; r.acabado = true; r.tomba(d, v(r.x, 1.1, r.z + .1)); if (op.cam.foco) Object.assign(op.cam.foco, { gira: 0, giro: op.calmo ? 0 : .34 * d.x, meiaG: .4, x: mix(H.x, r.x, .55) }); }

/** o poder do rival sai dele e entra em quem venceu. id = de quem é; novo = ainda não era da pessoa */
export function* toma(J, r, F, op) {
  const { L, H } = J, fx = L.fx, c = rgb(F.cores[1]), m = rgb(F.cores[0]), T = 1.5, de = v(r.x, .5, r.z), t0 = L.tr; H.vai('cena'); H.m = null; H.corpo.toca('cura', { de: .06, volta: true, mescla: .3 }); H.ang = Math.atan2(r.x - H.x, .9); L.som.carga(1.2);
  if (op.cam.foco) Object.assign(op.cam.foco, { x: mix(H.x, r.x, .34), z: 3.9, zp: 5.2, y: 1.1, alvo: 1.05, giro: op.calmo ? 0 : -.3 * (Math.sign(r.x - H.x) || 1), gira: 0, meiaG: .5 });
  const rastro = []; fx.solte(T + .1, t => {
    const u = limite(t / T), k = u * u * (3 - 2 * u), ate = v(H.x, 1.15, H.z + .15), p = de.clone().lerp(ate, suave(.38, 1, u)); p.y += 1.35 * suave(0, .4, u) * (1 - suave(.6, 1, u)); const w = t * 7; p.x += Math.cos(w) * .22 * (1 - u); p.z += Math.sin(w) * .22 * (1 - u); rastro.unshift(p.clone()); if (rastro.length > 26) rastro.pop(); const f = suave(0, .1, u), g = .8 + .5 * Math.sin(Math.PI * u);
    if (rastro.length > 3) { fx.fitas.poe(rastro, q => .26 * (1 - q) * f, c, q => 1 - q); fx.fitas.poe(rastro, q => .1 * (1 - q) * f, m, q => 1 - q); } fx.quadros.poe(p, 1.9 * g * f, c, 1); fx.quadros.poe(p, .75 * g * f, BRANCO, 1); fx.quadros.poe(p, 1.7 * g * f, m, .8, 3, t * 3);
    for (let i = 0; i < 12; i++) { const a = i * TAU / 12 + t * 4, h = (t * 1.3 + i / 12) % 1, q = v(de.x + Math.cos(a) * .7 * (1 - h), .1 + h * 1.6, de.z + Math.sin(a) * .5 * (1 - h)); fx.riscos.poe(q, q.clone().setY(q.y + .22), .05, c, (1 - u) * Math.sin(Math.PI * h)); }
    if (fx.luz.f < 7 * f) { fx.luz.p.copy(p); fx.luz.cor = c; fx.luz.f = 7 * f; }
  });
  yield () => L.tr - t0 >= T; const p = v(H.x, 1.1, H.z); H.corpo.clarao = 1; L.tremor = .4; op.clarao(F.cores[1], .7); op.treme(140); fx.impacto(p, 3, c, null, BRANCO); fx.raios(p, 4, 56, c, .7, .07); fx.anel(v(H.x, .04, H.z), .5, 9, .8, c); L.som.premio(); L.som.explode(.7);
}
