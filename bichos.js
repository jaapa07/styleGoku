// Os monstros do pântano se mexendo. Cada um tem uma receita de pose; molas em cada osso fazem o resto: atraso, balanço e peso.
// Aqui é só desenho: nada daqui muda a luta.
import * as THREE from 'three';
import { TAU, limite, suave, mix, giro, solta } from './util.js';
import { TIPOS, CORPOS } from './bonecos.js';
import { monta, pronta, baixa } from './criatura.js';
import { v, rgb } from './efeitos.js';

const S = Math.sin, C = Math.cos, V = THREE.Vector3, Q = THREE.Quaternion;
Object.assign(TIPOS, {
  gosma: { molde: 'gosma', escala: 1, raio: .5, pano: '#35c46a', pano2: '#9df25a', cacos: ['#9df25a', '#35c46a', '#138a66'], som: 'gosma' },
  gosminha: { molde: 'gosma', escala: .6, raio: .32, pano: '#2fb9c4', pano2: '#9df2e0', cacos: ['#9df2e0', '#2fb9c4', '#13708a'], tinta: [.55, 1, 1.75], som: 'gosma' },
  cascudo: { molde: 'cascudo', escala: 1.04, raio: .56, pano: '#7d8ba4', pano2: '#b5713a', cacos: ['#b8c3d8', '#7d8ba4', '#8fbf3a', '#e8b673'], som: 'casco' },
  olhudo: { molde: 'olhudo', escala: .94, raio: .42, pano: '#6a2fc0', pano2: '#f07ad8', cacos: ['#c77dff', '#6a2fc0', '#f07ad8'], som: 'gosma' },
  bocarra: { molde: 'bocarra', escala: 1, raio: .42, pano: '#e83e8c', pano2: '#2f9a3c', cacos: ['#ff6fae', '#ffc93d', '#2f9a3c'], som: 'folha' },
  ogro: { molde: 'ogro', escala: 1.06, raio: .74, pano: '#6b3f26', pano2: '#8fbf3a', cacos: ['#8dbb6c', '#c99a62', '#6b3f26'], som: 'casco' },
});
export const MOLDES_DO_PANTANO = ['gosma', 'cascudo', 'olhudo', 'bocarra', 'ogro', 'hidra'];
export const baixaMonstros = l => Promise.all(l.map(baixa));

/* ---------- poses ----------
   b = o corpo; g = gesto; u = quanto dele já passou (0 a 1); R(osso, x, y, z) gira, P(osso, x, y, z) desloca, E(osso, x, y, z) estica */
const POSES = {
  gosma(b, t, g, u, R, P, E) {
    const w = S(t * 3.2), ar = limite(b.alto_ * 3), q = b.anda; E('corpo', 1 + .035 * w - .1 * ar, 1 - .05 * w + .2 * ar, 1 + .035 * w - .1 * ar); E('topo', 1, 1 + .05 * S(t * 3.2 - 1), 1); R('topo', .06 * S(t * 2.1) - .22 * ar * Math.sign(b.sobe || 0), .1 * S(t * 1.3), .11 * S(t * 1.7)); R('be', 0, 0, .22 * S(t * 2.6) + .9 * ar); R('bd', 0, 0, -.22 * S(t * 2.6 + .7) - .9 * ar); R('boca', .1 + .08 * S(t * 2.2) + .35 * ar); R('corpo', .12 * q);
    if (g === 'arma') { const k = suave(0, .55, u), tr = .03 * S(t * 52) * k; E('raiz', .22 * k, -.34 * k, .22 * k, 1); R('topo', -.5 * k + tr, 0, tr); R('corpo', -.2 * k); R('boca', .5 * k); R('be', .5 * k, 0, -.7 * k); R('bd', .5 * k, 0, .7 * k); }
    if (g === 'bote') { const k = u; E('raiz', -.16, .3 * (1 - k), -.1, 1); R('corpo', .5 * k); R('boca', .75); R('be', -.6, 0, 1.3); R('bd', -.6, 0, -1.3); R('topo', -.5 + .7 * k); }
    if (g === 'espalha') { const k = 1 - suave(.35, 1, u); E('raiz', .5 * k, -.55 * k, .5 * k, 1); R('topo', .35 * k, 0, .2 * S(t * 9) * k); R('boca', .3 * k); R('be', 0, 0, -.5 * k); R('bd', 0, 0, .5 * k); }
    if (g === 'tonto') { R('topo', .35 * S(t * 5.2), 0, .4 * C(t * 5.2)); R('corpo', .1 * S(t * 5.2 - .8), 0, .14 * C(t * 5.2 - .8)); R('boca', .3); }
    if (g === 'morre') { const k = suave(0, .5, u); E('raiz', 1.1 * k, -.9 * k, 1.1 * k, 1); R('topo', .9 * k); R('boca', .7); }
  },
  cascudo(b, t, g, u, R, P, E) {
    const f = b.fase, q = b.anda, m = .62 * q; const pata = (o, d, k = 1) => { const a = f + d; R(o, m * S(a) * k); P(o, 0, .11 * q * Math.max(0, C(a)), 0); }; pata('pfe', 0); pata('ptd', .5); pata('pfd', Math.PI); pata('pte', Math.PI + .5);
    P('corpo', 0, .035 * q * S(f * 2) + .012 * S(t * 2.2), 0); R('corpo', .035 * q * S(f * 2 + 1), .05 * q * S(f), .05 * q * S(f)); R('cab', .07 * S(t * 1.7) - .1 * q * S(f * 2 - .5), .12 * S(t * .9) - .06 * q * S(f), 0); R('boca', .07 + .06 * S(t * 2.3)); R('rabo', .1, .45 * S(t * 3.1 + f * .5), 0); E('corpo', 1 + .012 * S(t * 2.2), 1 + .018 * S(t * 2.2), 1);
    if (g === 'arma') { const k = suave(0, .35, u), a = t * 13; R('cab', .5 * k); R('corpo', .13 * k); P('corpo', 0, -.05 * k, -.14 * k); R('pfd', (-.5 + .75 * Math.max(0, S(a))) * k); P('pfd', 0, .14 * Math.max(0, C(a)) * k, 0); R('boca', .25 * k * (.5 + .5 * S(t * 30))); R('rabo', -.7 * k); }
    if (g === 'corre') { const a = f; for (const [o, d] of [['pfe', 0], ['pfd', .5], ['pte', Math.PI], ['ptd', Math.PI + .5]]) { R(o, .95 * S(a + d)); P(o, 0, .13 * Math.max(0, C(a + d)), 0); } R('corpo', .1 + .13 * S(a + .4)); P('corpo', 0, .06 + .07 * S(a), .05); R('cab', .55 - .12 * S(a + .4)); R('boca', .3); R('rabo', -.8, .2 * S(a), 0); }
    if (g === 'freia') { const k = 1 - u; R('corpo', -.2 * k); P('corpo', 0, 0, -.1 * k); for (const o of ['pfe', 'pfd']) R(o, -.5 * k); R('cab', -.15 * k); }
    if (g === 'tonto') { const k = 1; P('corpo', 0, -.09, -.05); R('corpo', -.14, 0, .1 * S(t * 4.6)); R('cab', .12 + .22 * S(t * 4.6), .4 * C(t * 4.6), .28 * S(t * 4.6 + .6)); R('boca', .42 * k); R('pfe', -.32, 0, .22); R('pfd', -.32, 0, -.22); R('pte', .4, 0, .2); R('ptd', .4, 0, -.2); }
    if (g === 'morre') { const a = t * 17 * (1 - suave(.3, .7, u)), k = 1 - suave(.45, .8, u) * .6; for (const [o, d] of [['pfe', 0], ['pfd', 1.8], ['pte', 3.2], ['ptd', 5]]) R(o, (.6 * S(a + d) - .3) * k); R('cab', -.6, .2 * S(a * .5)); R('boca', .55); }
  },
  olhudo(b, t, g, u, R, P, E) {
    const cai = g === 'tonto' || g === 'morre', n = b.bate = b.bate + ((g === 'arma' ? 9 : g === 'pousa' ? 3.2 : cai ? 0 : 11 + 5 * b.anda) - b.bate) * .2; b.asa += n * b.dt; const a = b.asa, k = g === 'pousa' ? .35 : cai ? 0 : 1, z = S(a), z2 = S(a - .9);
    R('ae1', 0, .16 * C(a) * k, .62 * z * k + .1); R('ad1', 0, -.16 * C(a) * k, -.62 * z * k - .1); R('ae2', 0, 0, .55 * z2 * k); R('ad2', 0, 0, -.55 * z2 * k); P('corpo', 0, -.05 * z * k + .03 * S(t * 2), 0); R('corpo', .18 * b.anda + .05 * S(t * 1.6), .08 * S(t * 1.1), .07 * S(t * 1.9)); R('t1', .3 * S(t * 2.4) - .5 * b.anda, 0, .2 * S(t * 1.7)); R('t2', .45 * S(t * 2.4 - .9) - .4 * b.anda, 0, .25 * S(t * 1.7 - 1)); R('boca', .1 + .06 * S(t * 3));
    if (g === 'arma') { const q = suave(0, .5, u), tr = .02 * S(t * 60) * u; R('corpo', -.28 * q + tr, tr); R('boca', .5 * q); R('ae1', 0, -.45 * q, .5 * q); R('ad1', 0, .45 * q, -.5 * q); R('t1', .7 * q); R('t2', .6 * q); E('corpo', .1 * q, .1 * q, .1 * q, 1); }
    if (g === 'atira') { const q = 1 - u; R('corpo', .35 * q); P('corpo', 0, .05 * q, -.26 * q); R('boca', .7 * q); R('t1', -1.1 * q); R('t2', -.8 * q); }
    if (g === 'pousa') { R('ae1', 0, -.2, -.55); R('ad1', 0, .2, .55); R('ae2', 0, 0, -.8); R('ad2', 0, 0, .8); R('corpo', .1 + .08 * S(t * 7)); E('corpo', .03 * S(t * 7), .06 * S(t * 7), .03 * S(t * 7), 1); R('boca', .38 + .14 * S(t * 7)); R('t1', -.9); R('t2', -.7); }
    if (cai) { R('ae1', 0, -.3, -.75); R('ad1', 0, .3, .75); R('ae2', 0, 0, -.7 + .1 * S(t * 9)); R('ad2', 0, 0, .7 - .1 * S(t * 9)); R('corpo', .25 * S(t * 5), 0, .4 * C(t * 5)); R('t1', -1.1); R('t2', -.8); R('boca', .5); }
  },
  bocarra(b, t, g, u, R, P, E) {
    const w = S(t * 1.9), w2 = S(t * 1.9 - .7), w3 = S(t * 1.9 - 1.4); R('h1', .05 * C(t * 1.3), 0, .11 * w); R('h2', .07 * C(t * 1.3 - .7), 0, .12 * w2); R('h3', .06 * C(t * 1.3 - 1.4), 0, .1 * w3); R('cab', .08 * S(t * 2.4), .2 * S(t * .8), -.16 * w2); R('boca', .16 + .16 * Math.max(0, S(t * 2.4))); R('fe', 0, .1 * S(t * 1.6), .12 * S(t * 2.2)); R('fd', 0, -.1 * S(t * 1.6), -.12 * S(t * 2.2));
    if (g === 'arma') { const k = suave(0, .6, u), tr = .025 * S(t * 48) * u; R('h1', -.3 * k); R('h2', -.42 * k); R('h3', .15 * k + tr); R('cab', -.35 * k + tr); R('boca', .85 * k); R('fe', 0, 0, .7 * k); R('fd', 0, 0, -.7 * k); E('h2', -.08 * k, .1 * k, -.08 * k, 1); }
    if (g === 'morde') { const k = solta(u * 1.6), f = suave(.35, .6, u); R('h1', .62 * k); R('h2', .72 * k); R('h3', .55 * k); R('cab', .32 * k); E('h1', 0, .16 * k, 0, 1); E('h2', 0, .3 * k, 0, 1); E('h3', 0, .2 * k, 0, 1); R('boca', .95 * (1 - f)); R('fe', 0, -.3, -.4 * k); R('fd', 0, .3, .4 * k); }
    if (g === 'cravada') { const p = suave(.68, .92, u), q = S(t * 15) * (.05 + .06 * p); R('h1', .62 - .12 * p, 0, q); R('h2', .72 - .2 * p, 0, -q); R('h3', .55 + .1 * p, 0, q); R('cab', .32, q, q); E('h1', 0, .16, 0, 1); E('h2', 0, .3 + .14 * p, 0, 1); E('h3', 0, .2, 0, 1); R('boca', .12); R('fe', 0, 0, .4 * S(t * 12)); R('fd', 0, 0, .4 * S(t * 12 + 1)); }
    if (g === 'cava') { R('fe', 0, 0, 1.2 * u); R('fd', 0, 0, -1.2 * u); R('cab', -.3 * u); E('raiz', -.2 * u, 0, -.2 * u, 1); }
    if (g === 'brota') { const k = 1 - u; R('fe', 0, 0, 1.3 * k); R('fd', 0, 0, -1.3 * k); R('boca', .8 * k); E('h2', -.1 * k, .25 * k, -.1 * k, 1); R('cab', -.4 * k); }
    if (g === 'tonto') { R('h1', .1 * S(t * 4.4), 0, .16 * C(t * 4.4)); R('h2', .2 * S(t * 4.4 - .5), 0, .24 * C(t * 4.4 - .5)); R('h3', .24 * S(t * 4.4 - 1), 0, .26 * C(t * 4.4 - 1)); R('boca', .45); }
    if (g === 'morre') { const k = suave(0, .45, u); R('h1', .3 * k, 0, .35 * k); R('h2', .5 * k, 0, .7 * k); R('h3', .6 * k, 0, .6 * k); R('cab', .5 * k, 0, .3 * k); R('boca', .5 * k); R('fe', 0, 0, -.35 * k); R('fd', 0, 0, .35 * k); E('h1', -.3 * k, -.2 * k, -.3 * k, 1); }
  },
  ogro(b, t, g, u, R, P, E) {
    const f = b.fase, q = b.anda, r = S(t * 1.7), a = .62 * q; R('pe', -a * S(f)); R('pd', a * S(f)); R('je', q * .75 * Math.max(0, C(f + .25))); R('jd', q * .75 * Math.max(0, -C(f + .25))); P('quadril', .05 * q * S(f), -.05 * q + .05 * q * C(f * 2) + .012 * r, 0); R('quadril', .05 * q, .14 * q * S(f), .07 * q * S(f)); R('peito', .06 + .03 * r + .05 * q, -.2 * q * S(f), -.08 * q * S(f)); E('peito', 1 + .016 * r, 1 + .02 * r, 1 + .02 * r); R('cab', -.06 + .05 * S(t * 1.7 - .6), .13 * S(t * .7) + .1 * q * S(f), 0); R('boca', .07 + .05 * r);
    R('oe', .5 * q * S(f) - .08, 0, .1 + .04 * r); R('ce', -.32 - .2 * q); R('me', -.1); R('od', -.4 * q * S(f) - .22, 0, -.1 - .04 * r); R('cd', -.4); R('md', .32 + .1 * S(t * 1.7 - .8));
    const base = () => { b.zera('oe', 'od', 'ce', 'cd', 'md', 'me', 'peito', 'cab'); };
    if (g === 'arma') { const k = suave(0, .62, u), tr = .012 * S(t * 44) * suave(.5, 1, u); base(); R('od', mix(-.3, -2.75, k) + tr, 0, -.18 * k); R('oe', mix(-.1, -2.5, k), 0, .18 * k); R('cd', -.55 - .35 * k); R('ce', -.6 * k); R('md', .3 - .5 * k); R('peito', -.34 * k + tr, 0, 0); R('cab', .1 * k); R('boca', .5 * k); P('quadril', 0, -.04 * k, -.1 * k); R('pe', -.35 * k); R('pd', .2 * k); }
    if (g === 'desce' || g === 'preso') { const k = g === 'preso' ? 1 : solta(u * 1.5), p = g === 'preso' ? S(t * 11) * suave(.15, .3, u) : 0, s = g === 'preso' ? suave(.86, 1, u) : 0; base(); const w = 1 - s; R('od', mix(-2.75, -1.02, k) * w - .3 * s + .05 * p, 0, -.05); R('oe', mix(-2.5, -.95, k) * w, 0, .05); R('cd', mix(-.9, -.12, k) + .06 * p); R('ce', mix(-.6, -.2, k)); R('md', mix(-.2, .62, k) * w + .3 * s); R('peito', mix(-.34, .52, k) * w - .07 * p); R('cab', -.22 * k * w); R('quadril', .22 * k * w); P('quadril', 0, -.17 * k * w, .1 * k * w); R('pe', -.62 * k * w); R('je', .5 * k * w); R('pd', .42 * k * w); R('jd', .25 * k * w); R('boca', .32 * k); }
    if (g === 'armaVarre') { const k = suave(0, .7, u); base(); R('peito', .1 * k, -.95 * k, 0); R('quadril', .1 * k, -.3 * k); R('cab', 0, .85 * k); R('od', -.75 * k, -.2 * k, -.75 * k); R('cd', -.5); R('md', .2 - .3 * k); R('oe', -.7 * k, 0, .25 * k); R('ce', -.9 * k); P('quadril', 0, -.12 * k, 0); R('pe', -.3 * k); R('pd', .3 * k); R('je', .3 * k); R('boca', .3 * k); }
    if (g === 'varre') { const k = solta(u * 1.25); base(); R('peito', .16, mix(-.95, 1.15, k), 0); R('quadril', .1, mix(-.3, .4, k)); R('cab', 0, mix(.85, -.7, k)); R('od', -1.3, mix(-.2, .7, k), -.3); R('cd', -.12); R('md', .1); R('oe', .5 * k, 0, .7 * k); R('ce', -.5); P('quadril', 0, -.14, .05); R('pe', -.35); R('pd', .4); R('je', .35); R('boca', .55); }
    if (g === 'pega') { const k = suave(0, .5, u), s = suave(.5, .95, u), d = k * (1 - s); base(); R('peito', .75 * d - .32 * s, .35 * d - .4 * s, 0); R('quadril', .35 * d); P('quadril', 0, -.3 * d, -.06 * s); R('pe', -.75 * d - .3 * s); R('je', .9 * d + .1 * s); R('pd', -.3 * d + .3 * s); R('jd', .9 * d); R('oe', -.7 * d - 2.7 * s, 0, .1); R('ce', -.1 * d - .75 * s); R('od', .1 - .3 * s, 0, -.4); R('cd', -.5); R('md', .3); R('cab', -.4 * d + .1 * s); R('boca', .45 * s); }
    if (g === 'joga') { const k = solta(u * 1.6), v = 1 - suave(.6, 1, u); base(); R('peito', mix(-.32, .4, k) * v, mix(-.4, .45, k) * v, 0); R('oe', mix(-2.7, -.6, k) * v - .1, -.2 * k, .1); R('ce', mix(-.75, -.1, k)); R('od', .3 * k * v, 0, -.3); R('cd', -.5); R('md', .3); P('quadril', 0, -.05, .14 * k * v); R('pe', -.4 * v); R('pd', .4 * v); R('boca', .5 * v); }
    if (g === 'urra') { const k = suave(0, .3, u) * (1 - suave(.85, 1, u)), tr = .03 * S(t * 40) * k; base(); R('peito', -.36 * k + tr); R('cab', -.4 * k, tr * 2); R('boca', .95 * k); R('oe', -.45 * k, 0, .95 * k); R('ce', -.9 * k); R('od', -.5 * k, 0, -.95 * k); R('cd', -.9 * k); R('md', .3 - .6 * k); P('quadril', 0, -.1 * k, 0); R('pe', -.12, 0, .2 * k); R('pd', -.12, 0, -.2 * k); R('je', .3 * k); R('jd', .3 * k); }
    if (g === 'ar') { base(); R('pe', -.9); R('pd', -.7); R('je', 1.2); R('jd', 1.1); R('oe', -2.3, 0, .6); R('od', -2.4, 0, -.6); R('cd', -.7); R('ce', -.6); R('md', 0); R('peito', .25); R('boca', .7); }
    if (g === 'pousa') { const k = 1 - suave(.3, 1, u); P('quadril', 0, -.36 * k, 0); R('pe', -.95 * k, 0, .2 * k); R('pd', -.95 * k, 0, -.2 * k); R('je', 1.35 * k); R('jd', 1.35 * k); R('peito', .5 * k); R('oe', .2 * k, 0, .6 * k); R('od', .1 * k, 0, -.6 * k); R('cab', -.4 * k); }
    if (g === 'dor') { const k = 1 - u; R('peito', -.3 * k, .3 * k); R('cab', -.35 * k, -.3 * k); R('boca', .5 * k); R('oe', -.4 * k, 0, .4 * k); R('od', -.3 * k, 0, -.3 * k); P('quadril', 0, 0, -.08 * k); }
    if (g === 'tonto' || g === 'zonzo') { base(); const w = S(t * 3.4), z = C(t * 3.4); P('quadril', .05 * z, -.14, 0); R('quadril', .05 * w, 0, .06 * z); R('peito', .34 + .1 * w, 0, .13 * z); R('cab', .2 + .2 * w, .25 * z, .2 * z); R('oe', -.25 + .1 * w, 0, .12); R('od', -.2 - .1 * w, 0, -.12); R('cd', -.2); R('ce', -.2); R('md', .7); R('boca', .5); R('pe', -.25, 0, .12); R('pd', -.2, 0, -.12); R('je', .4); R('jd', .4); }
    if (g === 'morre') { base(); const k = suave(0, .3, u); R('oe', -.5 * k, 0, 1.25 * k); R('od', -.5 * k, 0, -1.25 * k); R('ce', -.3); R('cd', -.3); R('peito', -.12 * k); R('cab', -.35 * k); R('boca', .8 * k); R('pe', -.3 * k, 0, .2 * k); R('pd', -.12 * k, 0, -.25 * k); R('je', .5 * k); R('md', .2); }
  },
};
/** molas de cada osso: [rapidez, freio]. Osso leve responde depressa e balança; osso pesado chega depois */
const MOLA = { padrao: [17, .62], raiz: [30, .8], corpo: [19, .6], topo: [12, .3], be: [12, .32], bd: [12, .32], boca: [21, .5], cab: [14, .5], rabo: [10, .3], t1: [8, .32], t2: [7, .28], ae1: [40, .8], ad1: [40, .8], ae2: [34, .7], ad2: [34, .7], h1: [17, .5], h2: [15, .42], h3: [15, .38], fe: [11, .3], fd: [11, .3], quadril: [20, .8], peito: [15, .7], oe: [15, .6], ce: [14, .5], me: [13, .5], od: [15, .62], cd: [14, .55], md: [14, .5], pe: [24, .85], pd: [24, .85], je: [24, .85], jd: [24, .85], pfe: [34, .85], pfd: [34, .85], pte: [34, .85], ptd: [34, .85] };
/** metros de um ciclo de passos */
const PASSADA = { cascudo: 1.15, ogro: 2.1 };
const e1 = new THREE.Euler(), q1 = new Q(), p1 = new V();

export class Bicho {
  constructor(cena, tipo) {
    const T = this.T = TIPOS[tipo], c = this.c = monta(pronta(T.molde), { tinta: T.tinta }); this.tipo = tipo; this.u = c.u; this.pose = POSES[T.molde]; const g = this.grupo = new THREE.Group(); this.corpo = new THREE.Group(); g.add(this.corpo); this.corpo.add(c.grupo); g.renderOrder = this.corpo.renderOrder = c.grupo.renderOrder = 6; this.base = T.molde === 'olhudo' ? .62 : 0; c.grupo.position.y = this.base;
    this.o = Object.fromEntries(c.ossos.map(b => [b.name, { b, a: new Float64Array(9), x: new Float64Array(9), v: new Float64Array(9), m: MOLA[b.name] || MOLA.padrao }])); this.t = Math.random() * 20; this.ta = this.t; this.fase = Math.random() * 6; this.asa = Math.random() * 6; this.bate = 11; this.anda = 0; this.gesto = ''; this.gu = 0; this.alto_ = this.sobe = 0; this.px = null; this.pisca = 1 + Math.random() * 3; this.olhar = null; this.tomba = [0, 0]; this.brasa = 0;
    Object.assign(this, { ix: 0, iz: 0, vx: 0, vz: 0, esmaga: 0, vE: 0, clarao: 0, torce: 0, recua: 0, incha: 0, gira: 0, levanta: 0, batida: 0, encolhe: 1, dt: 0 }); this.partes = () => []; this.tronco = this.cabeca = c.grupo; this.frente = c.O[T.molde === 'bocarra' || T.molde === 'ogro' || T.molde === 'cascudo' ? 'cab' : 'corpo']; cena.add(g); this.cena = cena; g.traverse(o => { if (o.isMesh && !o.isSkinnedMesh) o.castShadow = false; });
  }
  empurra(dx, dz, f) { this.vx += dx * f; this.vz += dz * f; this.vE -= f * .25; }
  passo(dt) {
    this.t += dt; const K = 150, D = 8.5; this.vx += (-K * this.ix - D * this.vx) * dt; this.vz += (-K * this.iz - D * this.vz) * dt; this.ix = limite(this.ix + this.vx * dt, -.9, .9); this.iz = limite(this.iz + this.vz * dt, -.9, .9); this.vE += (-220 * this.esmaga - 9 * this.vE) * dt; this.esmaga = limite(this.esmaga + this.vE * dt, -.45, .42); this.clarao = Math.max(0, this.clarao - dt * 6);
  }
  /** qual gesto está fazendo e quanto dele já passou */
  faz(g, u = 0) { this.gesto = g; this.gu = u; }
  zera(...l) { for (const n of l) { const a = this.o[n].a; for (let i = 0; i < 6; i++) a[i] = 0; for (let i = 6; i < 9; i++) a[i] = 1; } }
  aplica(x, y, z, ang) {
    const dt = this.dt = limite(this.t - this.ta, 0, .1), g = this.grupo, T = this.T, c = C(ang), s = S(ang); this.ta = this.t;
    if (dt > 0) {
      const dx = this.px === null ? 0 : x - this.px, dz = this.px === null ? 0 : z - this.pz, dist = Math.hypot(dx, dz), vel = dist > 1.5 ? 0 : dist / dt, fr = dist > 1e-5 ? (dx * s + dz * c) / dist : 1, k = 1 - Math.pow(.5, dt / .07); this.anda += (limite(vel / (T.molde === 'ogro' ? 1.5 : 1.8)) - this.anda) * k; if (PASSADA[T.molde] && dist < 1.5) this.fase += dist / (PASSADA[T.molde] * T.escala) * TAU * (fr < -.3 ? -1 : 1); this.sobe = this.py === undefined ? 0 : (y - this.py) / dt; this.alto_ = Math.max(0, y); this.px = x; this.py = y; this.pz = z;
      for (const n in this.o) { const a = this.o[n].a; for (let i = 0; i < 6; i++) a[i] = 0; for (let i = 6; i < 9; i++) a[i] = 1; }
      const R = (n, X = 0, Y = 0, Z = 0) => { const a = this.o[n].a; a[0] += X; a[1] += Y; a[2] += Z; }, P = (n, X = 0, Y = 0, Z = 0) => { const a = this.o[n].a; a[3] += X; a[4] += Y; a[5] += Z; }, E = (n, X, Y, Z, soma) => { const a = this.o[n].a; if (soma) { a[6] += X; a[7] += Y; a[8] += Z; } else { a[6] *= X; a[7] *= Y; a[8] *= Z; } };
      this.pose(this, this.t, this.gesto, this.gu, R, P, E); const voltas = Math.max(1, Math.ceil(dt * 120)), h = dt / voltas;
      for (const n in this.o) { const { a, x: X, v: W, m: [w, z] } = this.o[n]; for (let i = 0; i < 9; i++) { if (!this.solta_) { X[i] = a[i]; continue; } for (let j = 0; j < voltas; j++) { W[i] += (w * w * (a[i] - X[i]) - 2 * z * w * W[i]) * h; X[i] += W[i] * h; } } } this.solta_ = true;
      this.pisca -= dt; if (this.pisca < -.13) this.pisca = 1.2 + Math.random() * 3.4;
    }
    for (const n in this.o) { const { b, x: X } = this.o[n], p0 = b.userData.p0; b.rotation.set(X[0], X[1], X[2]); b.position.set(p0.x + X[3], p0.y + X[4], p0.z + X[5]); b.scale.set(Math.max(.05, X[6]), Math.max(.05, X[7]), Math.max(.05, X[8])); }
    g.position.set(x, y, z); g.rotation.y = ang + this.gira + this.torce; const fx = this.ix * s + this.iz * c, lx = this.ix * c - this.iz * s, e = this.esmaga, esc = T.escala * this.encolhe * (1 + this.incha); this.corpo.rotation.set(fx * .55 - this.recua + this.tomba[0], 0, -lx * .55 + this.tomba[1]); this.corpo.scale.set(esc * (1 - e * .45), esc * (1 + e), esc * (1 - e * .45));
    this.u.clarao.value = this.clarao; this.u.brasa.value = this.brasa; const fecha = this.gesto === 'morre' ? .25 : this.pisca < 0 ? .1 : 1; for (const o of this.c.bolas) { o.userData.r ??= o.scale.x; o.scale.y = o.userData.r * fecha; if (this.olhar) { p1.copy(this.olhar); o.parent.worldToLocal(p1).sub(o.position).normalize(); const d = o.userData.d; p1.x = limite(p1.x, d.x - .45, d.x + .45); p1.y = limite(p1.y, d.y - .4, d.y + .4); p1.z = Math.max(p1.z, .5); p1.normalize(); o.quaternion.setFromUnitVectors(d, p1).multiply(o.userData.q0); } }
  }
  /** o ponto entre os olhos, no mundo */
  olho(o = new V()) { const B = this.c.bolas; if (!B.length) return this.grupo.localToWorld(o.set(0, .8, .5)); o.set(0, 0, 0); for (const b of B) o.add(b.getWorldPosition(p1)); o.divideScalar(B.length); o.x += S(this.grupo.rotation.y) * .16; o.z += C(this.grupo.rotation.y) * .16; return o; }
  osso(n, o = new V()) { return this.c.O[n].getWorldPosition(o); }
  /** morreu: cada um cai do seu jeito */
  desmonta(L, d, forte) { this.gira = this.torce = 0; if (L.restos) L.restos.poe(this, d, forte); else this.fim(); }
  fim() { this.cena.remove(this.grupo); this.c.fim(); }
}
for (const t of ['gosma', 'gosminha', 'cascudo', 'olhudo', 'bocarra', 'ogro']) CORPOS[t] = Bicho;

/* ---------- quem já foi vencido: cai, se desfaz e some ---------- */
export class Restos {
  constructor(L) { this.L = L; this.l = []; }
  poe(b, d, forte) { const p = b.grupo.position, f = forte ? 1.5 : 1; this.l.push({ b, d, t: 0, x: p.x, y: Math.max(0, p.y), z: p.z, vx: d.x * 3.2 * f, vz: d.z * 2 * f, vy: { olhudo: 1.5, cascudo: 4.6, gosma: 2, bocarra: 0 }[b.T.molde] || 0, ang: b.grupo.rotation.y, lado: Math.random() < .5 ? -1 : 1, dura: { gosma: .75, cascudo: 1.7, olhudo: 1.35, bocarra: 1.5 }[b.T.molde] || 1.5 }); if (this.l.length > 10) this.l.shift().b.fim(); }
  passo(dt) {
    const { fx, som } = this.L; for (const q of this.l) {
      const m = q.b.T.molde; q.t += dt; q.b.passo(dt); q.vy -= 15 * dt; q.y += q.vy * dt; const k = Math.pow(.5, dt / .16); q.x += q.vx * dt; q.z += q.vz * dt; if (q.y <= 0) { if (!q.bateu && m !== 'bocarra') { q.bateu = true; fx.poeira(v(q.x, 0, q.z), m === 'cascudo' ? 1.5 : 1, 10); som.cai(m === 'cascudo' ? 1.2 : .7); if (m === 'gosma') som.gosma(.7); q.b.vE -= 6; if (q.vy < -3) q.vy *= -.3; else q.vy = 0; } else q.vy = Math.max(0, q.vy); q.y = 0; q.vx *= k; q.vz *= k; }
      if (q.t > q.dura - .22 && !q.sumiu) { q.sumiu = true; const p = v(q.x, .4, q.z), c = q.b.T.cacos.map(rgb); if (m !== 'gosma') { fx.nuvem(p, .8, 12, 3, .6, .5); fx.lascas(p, 1.1, 14, c, .7); } fx.raios(p, 1.3, 14, c[0], .35, .05); }
    }
    this.l = this.l.filter(q => { if (q.t < q.dura) return true; q.b.fim(); return false; });
  }
  desenha() {
    for (const q of this.l) { const b = q.b, m = b.T.molde, u = q.t / q.dura; b.faz('morre', u); b.olhar = null; const vira = suave(0, .42, q.t); if (m === 'cascudo') { b.tomba[1] = q.lado * Math.PI * .97 * vira; b.c.grupo.position.y = -.0; b.corpo.position.y = 1.18 * b.T.escala * vira; } if (m === 'olhudo') { b.tomba[0] = -1.25 * vira; } b.encolhe = 1 - suave(q.dura - .2, q.dura, q.t); if (m === 'bocarra') q.y = -1.9 * suave(.8, 1.4, q.t); b.aplica(q.x, q.y, q.z, q.ang); }
  }
  limpa() { for (const q of this.l) q.b.fim(); this.l = []; }
  fim() { this.limpa(); }
}

/* ---------- pescoço da Hidra: uma curva da água até a cabeça ---------- */
const X = new V(), Y = new V(), Z = new V(), M = new THREE.Matrix4(), qa = new Q(), qp = new Q(), T0 = new V(), T1 = new V(), CIMA = new V(0, 1, 0);
export class Pescoco {
  constructor(cena, tinta) { const c = this.c = monta(pronta('hidra'), { tinta }); this.u = c.u; this.grupo = c.grupo; c.grupo.renderOrder = 6; this.corpo = c.grupo; c.malha.frustumCulled = false; this.t = Math.random() * 9; this.clarao = this.brasa = this.boca = this.vb = 0; this.tremor = new V(); this.vt = new V(); this.pisca = 2; this.dir = new V(0, 0, 1); this.cena = cena; cena.add(c.grupo); this.n = 9; this.pontos = Array.from({ length: 10 }, () => new V()); }
  bate(dx, dz, f = 1) { this.clarao = 1; this.vt.x += dx * 5 * f; this.vt.z += dz * 4 * f; this.vt.y -= 2 * f; }
  passo(dt) { this.t += dt; this.clarao = Math.max(0, this.clarao - dt * 6); this.vt.addScaledVector(this.tremor, -190 * dt).multiplyScalar(Math.pow(.5, dt / .07)); this.tremor.addScaledVector(this.vt, dt); this.pisca -= dt; if (this.pisca < -.13) this.pisca = 1.5 + Math.random() * 3; }
  /** raiz e cabeça no mundo; dir = para onde a cabeça olha; chega = de onde o pescoço encosta nela; abre = boca; tomba = cabeça deitada */
  aplica(raiz, cab, dir, abre, { deita = 0, onda = 1, fundo = .55, chega = null } = {}) {
    const P = this.pontos, t = this.t, A = raiz, D = Z.copy(cab).add(this.tremor).clone(), alto = Math.max(.2, D.y - A.y), B = new V(A.x + (D.x - A.x) * -.12 + .16 * S(t * 1.3) * onda, A.y + Math.max(1.35, alto * .62), A.z - fundo + .1 * C(t * 1.1) * onda), E = chega ? D.clone().sub(chega) : D.clone().add(v(-dir.x * .95 + .12 * S(t * 1.7) * onda, -.55 + (D.y < 1.4 ? 1.55 : 0), -dir.z * .95));
    const curva = u => { const w = 1 - u; return new V().addScaledVector(A, w * w * w).addScaledVector(B, 3 * w * w * u).addScaledVector(E, 3 * w * u * u).addScaledVector(D, u * u * u); }, N = 30, am = [curva(0)], L = [0]; for (let i = 1; i <= N; i++) { am.push(curva(i / N)); L.push(L[i - 1] + am[i].distanceTo(am[i - 1])); } const tot = L[N]; let j = 0; for (let i = 0; i <= 8; i++) { const s = tot * i / 8; while (j < N - 1 && L[j + 1] < s) j++; P[i].copy(am[j]).lerp(am[j + 1], limite((s - L[j]) / Math.max(1e-5, L[j + 1] - L[j]))); }
    // cada osso aponta para o próximo; a frente vira aos poucos, sem dar volta em si mesma
    Y.copy(P[1]).sub(P[0]).normalize(); X.copy(CIMA).cross(v(dir.x * .5, 0, 1).normalize()).normalize(); Z.copy(X).cross(Y).normalize(); X.copy(Y).cross(Z).normalize(); M.makeBasis(X, Y, Z); qa.setFromRotationMatrix(M); T0.copy(Y); const O = this.c.O, est = limite(tot / 3, .8, 1.7), gr = Math.pow(est, -.35); let pai = null;
    const raizG = this.c.grupo; raizG.position.set(0, 0, 0);
    for (let i = 0; i <= 8; i++) { const b = O['p' + i], ate = i < 8 ? P[i + 1] : D; if (i < 8) { T1.copy(ate).sub(P[i]).normalize(); q1.setFromUnitVectors(T0, T1); qa.premultiply(q1); T0.copy(T1); } if (!pai) { b.position.copy(P[0]); b.quaternion.copy(qa); } else { qp.copy(pai.q).invert(); b.position.copy(P[i]).sub(P[i - 1]).applyQuaternion(qp); b.quaternion.copy(qp).multiply(qa); } b.userData.g = gr; pai = { q: qa.clone() }; }
    // cabeça
    const f = Z.copy(dir).normalize(); X.copy(CIMA).cross(f).normalize(); Y.copy(f).cross(X); M.makeBasis(X, Y, f); q1.setFromRotationMatrix(M); if (deita) q1.multiply(new Q().setFromAxisAngle(v(0, 0, 1), deita)); O.cab.quaternion.copy(pai.q).invert().multiply(q1); this.vb += (300 * (abre - this.boca) - 17 * this.vb) / 60; this.boca += this.vb / 60; O.boca.rotation.x = Math.max(-.05, this.boca); this.u.clarao.value = this.clarao; this.u.brasa.value = this.brasa; for (const o of this.c.bolas) { o.userData.r ??= o.scale.x; o.scale.y = o.userData.r * (this.pisca < 0 ? .1 : 1); }
  }
  fim() { this.cena.remove(this.c.grupo); this.c.fim(); }
}
