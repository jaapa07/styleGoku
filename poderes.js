// O poder tomado dos rivais e o que acontece quando dois poderes diferentes se encontram.
import { v, rgb } from './efeitos.js';
import { limite, sorte, TAU } from './util.js';

const BRANCO = [1, 1, 1];
/** quanto tempo e a que distância o segundo poder ainda encontra o primeiro */
export const ENCONTRO = { tempo: 6, raio: 4.6 };
/** cada par de poderes vira outra coisa. raio = até onde pega; puxa = junta todos no meio; gela, tonteia = segundos;
    raios, cortes, explode = quantas vezes; dano = o golpe final; espalha = o gelo que quebra solta veneno; cura = vida que volta para quem lutou */
const PARES = {
  'serpente barbaro': { nome: 'Garras venenosas', veneno: true, cortes: 3, dano: 26 },
  'serpente gelo': { nome: 'Gelo venenoso', gela: 2.6, veneno: true, espalha: true, dano: 22 },
  'serpente vulcao': { nome: 'Gás explosivo', explode: 4, queima: true, veneno: true, dano: 30 },
  'serpente raio': { nome: 'Veneno elétrico', veneno: true, raios: 5, dano: 24 },
  'serpente sombrio': { nome: 'Praga das sombras', puxa: true, veneno: true, dano: 34, cura: 8 },
  'barbaro gelo': { nome: 'Garras de gelo', cortes: 4, gela: 2.2, dano: 24 },
  'barbaro vulcao': { nome: 'Garras em chamas', cortes: 4, queima: true, dano: 28 },
  'barbaro raio': { nome: 'Garras do trovão', cortes: 3, raios: 4, dano: 26 },
  'barbaro sombrio': { nome: 'Garras da noite', puxa: true, cortes: 4, dano: 26, cura: 10 },
  'gelo vulcao': { nome: 'Choque térmico', vapor: true, tonteia: 2.4, dano: 58 },
  'gelo raio': { nome: 'Raio congelante', gela: 2.4, raios: 6, dano: 24 },
  'gelo sombrio': { nome: 'Noite congelada', puxa: true, gela: 2.6, dano: 34 },
  'vulcao raio': { nome: 'Tempestade de fogo', raios: 6, queima: true, dano: 34 },
  'vulcao sombrio': { nome: 'Explosão sombria', puxa: true, explode: 5, queima: true, dano: 32 },
  'raio sombrio': { nome: 'Buraco elétrico', puxa: true, raios: 7, tonteia: 1.8, dano: 30 },
};
export const encontro = (a, b) => PARES[a + ' ' + b] || PARES[b + ' ' + a] || null;

/** a = o poder que já estava no chão, b = o que chegou agora; { id, cor, miolo } */
export function junta(L, a, b, x, z) {
  const P = encontro(a.id, b.id); if (!P) return false; const fx = L.fx, c1 = a.cor, c2 = b.cor, meio = v(x, 1, z), R = 4.2, G = [L.limites[0] + .5, L.limites[1] - .5];
  const perto = (r = R) => L.inimigos.filter(q => !q.morto && !q.acabado && !['espera', 'fora', 'entra'].includes(q.estado) && Math.hypot(q.x - x, q.z - z) < r), em = (t, f) => L.agenda.push({ t, f });
  const fere = (q, n) => { if (!q.morto) L.fere(q, n * L.heroi.f.forca, 'forte'); };
  L.ev('encontro', { nome: P.nome, cor: b.cor, a: a.id, b: b.id, p: v(x, 2.6, z) }); L.congela = .16; L.tremor = .5; L.lento = { k: .35, t: .7 }; L.soma(900 * L.vezes); L.som.explode(1); L.som.gongo();
  // as duas cores giram em volta do ponto e se juntam
  fx.solte(1.5, u => { const k = u / 1.5, r = 3 * Math.pow(1 - k, 1.4) + .2, f = Math.sin(Math.PI * Math.min(1, k * 1.05)); for (let j = 0; j < 2; j++) { const w = j * Math.PI + u * 9, c = j ? c2 : c1, ps = Array.from({ length: 12 }, (_, i) => { const g = w - i * .16; return v(x + Math.cos(g) * r, .35 + 1.5 * k + .1 * i * (1 - k), z + Math.sin(g) * r * .7); }); fx.fitas.poe(ps, q => .3 * f * (1 - q), c, q => (1 - q) * f); fx.quadros.poe(ps[0], 1.3, c, f); fx.quadros.poe(ps[0], .5, BRANCO, f); } });
  fx.anel(v(x, .04, z), .6, 10, .8, c1); fx.anel(v(x, .05, z), .3, 7.4, .9, c2); fx.impacto(meio, 2.8, c2, null, BRANCO); fx.raios(meio, 4, 46, c1, .6, .07);
  if (P.puxa) { for (let i = 0; i < 9; i++) em(.05 + i * .05, () => { for (const q of perto(5)) if (!q.intocavel || q.estado === 'caido') { const k = q.rival ? 1.1 : 2.4; q.vx += (x - q.x) * k; q.vz += (z - q.z) * k; } }); fx.solte(.9, u => { fx.quadros.poe(meio, 3.4 * (1 - u / .9) + .8, [.1, .02, .2], 1); fx.quadros.poe(meio, 4.4 * (1 - u / .9) + 1, c2, .8); }); }
  if (P.gela) em(.3, () => { for (const q of perto()) L.gela(q, P.gela); }); if (P.espalha) em(.32, () => { for (const q of perto()) if (q.gelo > 0) q.peste = true; });
  for (let i = 0; i < (P.cortes || 0); i++) em(.22 + i * .15, () => { const g = i * 1.05 + .5, d = v(Math.cos(g) * 3.6, 1.3 * (i % 2 ? 1 : -1), Math.sin(g) * 1.4); fx.corta(1, meio.clone().sub(d), meio.clone().add(d), .5, i % 2 ? c1 : c2, .3); fx.corta(1, meio.clone().sub(d), meio.clone().add(d), .2, BRANCO, .24); L.som.corte(); L.tremor = Math.max(L.tremor, .18); for (const q of perto()) fere(q, 11); });
  for (let i = 0; i < (P.raios || 0); i++) em(.3 + i * .12, () => { const l = perto(), q = l[i % (l.length || 1)], px = q ? q.x : x + Math.cos(i * 2.4) * 2, pz = q ? q.z : z + Math.sin(i * 2.4); const p = v(px, .1, pz); fx.raio(v(px + sorte(i) - .5, 9, pz - .8), p, .2, i % 2 ? c1 : c2, .3, .35, 16); fx.raio(v(px + sorte(i) - .5, 9, pz - .8), p, .08, BRANCO, .24, .35, 16); fx.impacto(p.setY(.6), 1.3, c2, null, BRANCO); L.som.choque(); L.tremor = Math.max(L.tremor, .2); if (q) fere(q, 12); });
  for (let i = 0; i < (P.explode || 0); i++) em(.35 + i * .16, () => { const g = i * TAU / P.explode + .6, r = i ? 1.8 : 0, p = v(limite(x + Math.cos(g) * r, ...G), .8, z + Math.sin(g) * r * .7); fx.impacto(p, 2, i % 2 ? c1 : c2, null, BRANCO); fx.nuvem(p, 1.1, 12, 2, .6, .9); fx.anel(p.clone().setY(.04), .4, 4.4, .4, c1); L.som.explode(.6); L.tremor = Math.max(L.tremor, .26); for (const q of perto(5)) if (Math.hypot(q.x - p.x, q.z - p.z) < 2.5) fere(q, 10); });
  if (P.vapor) em(.35, () => { for (let i = 0; i < 5; i++) fx.nuvem(v(x + Math.cos(i * 1.3) * 1.6, .7, z + Math.sin(i * 1.3)), 1.4, 14, 3, 1.1, 1.2); L.som.quebra(); L.som.explode(.8); });
  em(1.12, () => {
    L.tremor = .5; L.congela = Math.max(L.congela, .1); L.som.explode(1); fx.impacto(meio, 3.4, c1, null, BRANCO); fx.impacto(meio, 2.4, c2, null, BRANCO); fx.raios(meio, 5, 54, c2, .6, .08); fx.anel(v(x, .04, z), .6, 11, .7, c2); fx.poeira(v(x, 0, z), 2.6, 18);
    for (const q of perto()) {
      const l = Math.hypot(q.x - x, q.z - z) || 1, d = { x: (q.x - x) / l, z: (q.z - z) / l }; if (P.veneno) L.envenena(q); if (P.queima) L.incendeia(q);
      if (P.gela && q.gelo > 0 && !P.espalha) { fere(q, P.dano * .5); continue; } if (P.espalha) { fere(q, P.dano); continue; }
      if (q.intocavel) fere(q, P.dano); else if (P.tonteia) { fere(q, P.dano); if (!q.morto && !q.acabado) q.atordoa?.(P.tonteia); } else q.leva(P.dano * L.heroi.f.forca, { d, forca: 6, lanca: true, quebra: true, poder: true, ponto: v(q.x, 1, q.z), i: 2, tipo: 'encontro' });
    }
    if (P.cura) L.heroi.cura(P.cura); for (const w of L.vasos) if (!w.quebrado && Math.hypot(w.x - x, w.z - z) < 3) L.bateVaso(w);
  }); return true;
}

/** o chão guarda por alguns segundos a marca do último poder: outro poder ali se junta com ele */
export function desenhaMarca(L) {
  const q = L.ultimoPoder; if (!q || !L.heroi.podeJuntar(q.id)) return; const u = (L.t - q.t) / ENCONTRO.tempo; if (u >= 1) return; const k = Math.min(1, (1 - u) * 4) * Math.min(1, u * 14), t = L.t, { quadros, riscos } = L.fx;
  quadros.poe(v(q.x, .045, q.z), 2.6 + .14 * Math.sin(t * 5), q.cor, .75 * k, 2 + 10); quadros.poe(v(q.x, .04, q.z), 3.4, q.cor, .34 * k, 10);
  for (let i = 0; i < 12; i++) { const w = t * .7 + sorte(i * 3), n = Math.floor(w), h = w - n, g = TAU * (i / 12) + t * .5, r = 1.15; riscos.poe(v(q.x + Math.cos(g) * r, .06 + h * .9, q.z + Math.sin(g) * r * .8), v(q.x + Math.cos(g) * r, .2 + h * .9, q.z + Math.sin(g) * r * .8), .035, q.cor, k * Math.sin(Math.PI * h)); }
}
export const tinta = F => ({ cor: rgb(F.cores[1]), miolo: rgb(F.cores[0]), folhas: F.folhas.map(rgb) });
