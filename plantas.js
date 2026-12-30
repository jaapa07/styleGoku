// Plantas e pedras: geometria de verdade, com a cor em cada ponto e balanço de vento feito na placa de vídeo.
import * as THREE from 'three';
import { TAU, dado, peca, junta, cor, mix, limite, suave, sorte, pintura, mistura } from './util.js';

export const TEMPO = { value: 0 }, VENTO = { value: 1 };
/** folha fina recebe luz dos dois lados: a normal puxa para cima e não inverte no verso */
export const macia = (s, k = .62) => { s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', `float faceDirection = 1.; vec3 normal = normalize( mix( normalize( vNormal ), normalize( ( viewMatrix * vec4( .32, .82, .5, 0. ) ).xyz ), ${k.toFixed(2)} ) ); vec3 nonPerturbedNormal = normal;`); };
/** faz o material balançar: uv.y diz quanto cada ponto se mexe (0 = raiz, 1 = ponta) */
export function vivo(m, forca = .1, ritmo = 1) {
  m.onBeforeCompile = s => {
    if (m.side === THREE.DoubleSide && !m.map) macia(s); s.uniforms.tempo = TEMPO; s.uniforms.vento = VENTO;
    s.vertexShader = 'uniform float tempo, vento;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      {
        #ifdef USE_INSTANCING
          vec3 raiz = (modelMatrix * instanceMatrix * vec4(0., 0., 0., 1.)).xyz;
        #else
          vec3 raiz = (modelMatrix * vec4(position.x, 0., position.z, 1.)).xyz;
        #endif
        float fase = raiz.x * .37 + raiz.z * .61, q = uv.y * uv.y * ${forca.toFixed(3)} * vento, tt = tempo * ${ritmo.toFixed(2)};
        transformed.x += (sin(tt * 1.25 + fase) + .45 * sin(tt * 2.9 + fase * 1.9 + position.y) + .5) * q;
        transformed.z += (.6 * sin(tt * 1.05 + fase * 1.3) + .3 * sin(tt * 3.4 + fase * 2.3)) * q;
      }`);
  };
  return m;
}

/** folha dobrada no meio. Devolve triângulos soltos em [posições, balanço] */
function folha(P, U, base, dir, lado, comp, larg, cai, b0, b1) {
  const n = new THREE.Vector3().crossVectors(lado, dir).normalize(), V = (l, a, h) => base.clone().addScaledVector(dir, comp * l).addScaledVector(lado, larg * a).addScaledVector(n, larg * h).add(new THREE.Vector3(0, -cai * l * l * comp, 0));
  const B = V(0, 0, 0), L = V(.38, -1, .3), R = V(.38, 1, .3), M = V(.48, 0, 0), T = V(1, 0, .1);
  for (const [a, b, c, u] of [[B, R, M, [0, .4, .5]], [R, T, M, [.4, 1, .5]], [M, T, L, [.5, 1, .4]], [B, M, L, [0, .5, .4]]]) { P.push(...a, ...b, ...c); U.push(...u.flatMap(x => [x, mix(b0, b1, x)])); }
}
function monta(P, U, pinta) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.computeVertexNormals();
  const n = P.length / 3, C = new Float32Array(n * 3), q = new THREE.Color(); for (let i = 0; i < n; i++) pinta(q, U[i * 2], P[i * 3 + 1], i).toArray(C, i * 3); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); return g;
}
const VERDES = { base: cor('#2c5f22'), meio: cor('#5f9f2f'), ponta: cor('#c3dc56') };
const degrade = (a, b, c) => (q, u, y, i) => { u < .5 ? q.copy(a).lerp(b, u * 2) : q.copy(b).lerp(c, u * 2 - 1); return q.multiplyScalar(.86 + .28 * sorte(Math.floor(i / 12) * 3.1)); };

/** ramo de bambu: folhas compridas saindo de um galho fino, penduradas */
export function ramoDeBambu(semente, tons = [VERDES.base, VERDES.meio, VERDES.ponta], n = 13) {
  const r = dado(semente), P = [], U = [];
  for (let i = 0; i < n; i++) {
    const u = i / (n - 1), lado = i % 2 ? 1 : -1, base = new THREE.Vector3(.75 * u, .12 * Math.sin(u * 2.6) - .16 * u * u, (r() - .5) * .1), a = lado * (.55 + .7 * r()) * (1 - .45 * u);
    const d = new THREE.Vector3(Math.cos(a) * (.75 + .3 * r()), -.35 - .75 * r(), Math.sin(a)).normalize(), l = new THREE.Vector3(-d.z, 0, d.x).normalize().applyAxisAngle(d, (r() - .5) * 1.2);
    folha(P, U, base, d, l, .38 + .26 * r(), .036 + .018 * r(), .25 + .2 * r(), .35 * u, .6 + .4 * u);
  }
  return monta(P, U, degrade(...tons));
}
/** tufo de capim */
export function capim(semente, n = 11, alto = .34) {
  const r = dado(semente), P = [], U = [];
  for (let i = 0; i < n; i++) { const a = TAU * (i + r()) / n, abre = .25 + .6 * r(), d = new THREE.Vector3(Math.cos(a) * abre, 1, Math.sin(a) * abre).normalize(), l = new THREE.Vector3(-Math.sin(a), 0, Math.cos(a)); folha(P, U, new THREE.Vector3(Math.cos(a) * .05, -.02, Math.sin(a) * .05), d, l, alto * (.6 + .6 * r()), .017 + .009 * r(), .35 * r(), 0, 1); }
  return monta(P, U, degrade(cor('#2f6a26'), cor('#6cab36'), cor('#d3e668')));
}
/** samambaia de folhas largas */
export function samambaia(semente, tons = ['#1f5230', '#3f8f3c', '#9fcf55']) {
  const r = dado(semente), P = [], U = []; const [a0, b0, c0] = tons.map(cor);
  for (let i = 0; i < 9; i++) {
    const a = TAU * (i + .6 * r()) / 9, comp = .5 + .3 * r(), sobe = .75 + .5 * r(), eixo = new THREE.Vector3(Math.cos(a), 0, Math.sin(a)), l = new THREE.Vector3(-Math.sin(a), 0, Math.cos(a)), pt = k => eixo.clone().multiplyScalar(comp * k).add(new THREE.Vector3(0, comp * (sobe * k - 1.05 * sobe * k * k), 0));
    for (let k = 1; k < 8; k++) for (const s of [-1, 1]) { const u = k / 8, b = pt(u), d = eixo.clone().multiplyScalar(.6).addScaledVector(l, s).add(new THREE.Vector3(0, -.15, 0)).normalize(); folha(P, U, b, d, new THREE.Vector3().crossVectors(d, new THREE.Vector3(0, 1, 0)).normalize(), .2 * Math.sin(Math.PI * (.16 + .8 * u)) * comp * 1.6, .03, .3, u * .7, u); }
  }
  return monta(P, U, degrade(a0, b0, c0));
}
/** colmo de bambu com nós. detalhe: 1 = perto da câmera, 0 = longe */
export function colmo(alto = 9, raio = .085, detalhe = 1) {
  const q = [], c = [], no = .56, lados = detalhe ? 9 : 6, A = cor('#4d7a2a'), B = cor('#86ad3e'), C = cor('#c9d97a'), D = cor('#5c6b2a');
  const poe = (y, r, k, esc = 0) => { q.push([Math.max(.001, r), y]); c.push([k, esc]); };
  for (let y = 0; y < alto; y += no) { const r = raio * (1 - .45 * y / alto); if (detalhe) { poe(y + .004, r * 1.1, 0, 1); poe(y + .022, r * 1.16, 0, .3); poe(y + .05, r, .25); poe(y + no * .5, r * .985, .6); poe(y + no - .06, r * .985, .9); poe(y + no - .02, r * 1.02, 1); } else { poe(y + .01, r * 1.1, 0, .8); poe(y + .05, r, .3); poe(y + no - .03, r, .95); } }
  const g = torno2(q, lados), P = g.attributes.position, K = new Float32Array(P.count * 3), Uv = g.attributes.uv, t = new THREE.Color(), m = q.length;
  for (let i = 0; i < P.count; i++) { const j = i % m, [k, e] = c[j], y = q[j][1]; t.copy(A).lerp(B, limite(k * .7 + y / alto * .45)).lerp(C, Math.max(0, k - .82) * 2.4).lerp(D, e * .75); t.multiplyScalar(.72 + .28 * suave(0, 2.2, y)); t.toArray(K, i * 3); Uv.setXY(i, 0, y / alto); }
  g.setAttribute('color', new THREE.BufferAttribute(K, 3)); return g;
}
const torno2 = (p, l) => new THREE.LatheGeometry(p.map(([x, y]) => new THREE.Vector2(x, y)), l);

const ruido3 = (x, y, z, s) => Math.sin(x * 1.7 + s) * Math.cos(y * 2.1 + s * 1.3) + .5 * Math.sin(y * 3.7 + z * 2.9 + s * 2.1) + .35 * Math.cos(z * 5.3 - x * 4.1 + s * .7);
/** pedra com musgo em cima */
export function pedra(semente, { musgo = .6, tons = ['#4f5358', '#8d9290', '#b9bcae'], verde = ['#5f8f2d', '#a9c94a'], achata = .72, detalhe = 3 } = {}) {
  const g = new THREE.IcosahedronGeometry(1, detalhe), P = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).normalize(); const f = 1 + .17 * ruido3(v.x * 1.4, v.y * 1.4, v.z * 1.4, semente) + .05 * ruido3(v.x * 4, v.y * 4, v.z * 4, semente * 3); let q = v.clone().multiplyScalar(f); for (let k = 0; k < 7; k++) { const a = sorte(semente * 7 + k) * TAU, b = (sorte(semente * 11 + k) - .35) * 1.6, n = new THREE.Vector3(Math.cos(a) * Math.cos(b), Math.sin(b), Math.sin(a) * Math.cos(b)), d = q.dot(n) - (.74 + .16 * sorte(semente * 13 + k)); if (d > 0) q.addScaledVector(n, -d * .9); } P.setXYZ(i, q.x, Math.max(q.y * achata, -.35), q.z); }
  const h = junta([(() => { const m = soldada(g); const [a, b, c] = tons.map(cor), [mu, mc] = verde.map(cor), t = new THREE.Color(); return peca(m, (x, y, z, nx, ny, nz) => { t.copy(a).lerp(b, limite(.5 + .5 * ny + .25 * ruido3(x * 3, y * 3, z * 3, semente))).lerp(c, suave(.55, 1, ny) * .5); const k = suave(.35, .8, ny + .28 * ruido3(x * 2.3, y * 2, z * 2.3, semente * 5)) * musgo; return t.lerp(mu, k).lerp(mc, k * suave(.7, 1, ny) * .55); }); })()]);
  return h;
}
/** normais suaves em geometria sem índice: junta os pontos iguais */
export function soldada(g) {
  const P = g.attributes.position, m = new Map(), id = new Uint32Array(P.count), q = []; for (let i = 0; i < P.count; i++) { const k = [P.getX(i), P.getY(i), P.getZ(i)].map(x => Math.round(x * 2e3)).join(); if (!m.has(k)) { m.set(k, q.length / 3); q.push(P.getX(i), P.getY(i), P.getZ(i)); } id[i] = m.get(k); }
  const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(q, 3)); o.setIndex([...id]); o.computeVertexNormals(); return o;
}
/** cartela com um punhado de flores ou folhas pintadas, para as copas */
export const cartela = (tipo, tons, semente = 5) => pintura(512, 512, (c, w) => {
  const r = dado(semente), [a, b, d] = tons, n = tipo === 'flor' ? 46 : 58;
  for (let i = 0; i < n; i++) {
    const k = i / n, g = r() * TAU, q = Math.sqrt(r()) * w * .37 * (1 - .15 * k), x = w / 2 + Math.cos(g) * q, y = w / 2 + Math.sin(g) * q, R = w * (tipo === 'flor' ? .062 + .03 * r() : .085 + .04 * r()), t = k < .55 ? mistura(a, b, k / .55) : mistura(b, d, (k - .55) / .45 * (.4 + .6 * r()));
    c.save(); c.translate(x, y); c.rotate(r() * TAU); c.scale(1, .72 + .28 * r());
    if (tipo === 'flor') {
      c.fillStyle = mistura(t, a, .55); for (let j = 0; j < 5; j++) { c.save(); c.rotate(j * TAU / 5); c.beginPath(); c.ellipse(R * .55, R * .05, R * .56, R * .42, 0, 0, TAU); c.fill(); c.restore(); }
      for (let j = 0; j < 5; j++) { c.save(); c.rotate(j * TAU / 5); const G = c.createLinearGradient(0, 0, R * 1.05, 0); G.addColorStop(0, mistura(t, a, .5)); G.addColorStop(.6, t); G.addColorStop(1, mistura(t, '#ffffff', .4)); c.fillStyle = G; c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(R * .3, -R * .55, R * .95, -R * .5, R * .98, -R * .1); c.lineTo(R * .88, 0); c.lineTo(R * .98, R * .1); c.bezierCurveTo(R * .95, R * .5, R * .3, R * .55, 0, 0); c.fill(); c.restore(); }
      c.fillStyle = mistura(a, '#7a1f3f', .35); c.beginPath(); c.arc(0, 0, R * .13, 0, TAU); c.fill();
    } else {
      const folha = (e, k2) => { c.fillStyle = k2; c.beginPath(); c.moveTo(-R * .5 * e, 0); for (const [an, l] of [[-2.2, .55], [-1.25, .95], [0, 1.25], [1.25, .95], [2.2, .55]]) { const ca = Math.cos(an), sa = Math.sin(an); c.lineTo(Math.cos(an - .42) * R * .34 * e, Math.sin(an - .42) * R * .34 * e); c.lineTo((ca * l * .72 - sa * .1) * R * e, (sa * l * .72 + ca * -.12) * R * e); c.lineTo(ca * l * R * e, sa * l * R * e); c.lineTo((ca * l * .72 + sa * .1) * R * e, (sa * l * .72 + ca * .12) * R * e); } c.lineTo(Math.cos(2.62) * R * .34 * e, Math.sin(2.62) * R * .34 * e); c.closePath(); c.fill(); };
      c.translate(R * .05, R * .07); folha(1, mistura(t, '#2a0a10', .4)); c.translate(-R * .05, -R * .07); folha(1, t); c.strokeStyle = mistura(t, '#fff0b0', .45); c.lineWidth = 1.6; for (const an of [-1.25, 0, 1.25]) { c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(an) * R * .8, Math.sin(an) * R * .8); c.stroke(); }
    } c.restore();
  }
});
/** árvore: { tronco, copa }. A copa usa a cartela de flores */
export function arvore(semente, { tronco = ['#3a2622', '#7a5546'], cartas = 210, copa = ['#8f3558', '#ffffff'] } = {}) {
  const r = dado(semente), gs = [], pontas = [], [ta, tb] = tronco.map(cor), t = new THREE.Color();
  const galho = (p, d, comp, grosso, nivel) => {
    const pts = [p.clone()]; let q = p.clone(), e = d.clone(); for (let k = 0; k < 4; k++) { e.add(new THREE.Vector3((r() - .5) * .6, .1 * (nivel ? 1 : .4), (r() - .5) * .5)).normalize(); q = q.clone().addScaledVector(e, comp / 4); pts.push(q); }
    const curva = new THREE.CatmullRomCurve3(pts), g = new THREE.TubeGeometry(curva, 10, 1, nivel ? 6 : 10), P = g.attributes.position, U = g.attributes.uv, c = new THREE.Vector3(), w = new THREE.Vector3(); for (let i = 0; i < P.count; i++) { const u = U.getX(i), v = U.getY(i); curva.getPointAt(limite(u), c); w.fromBufferAttribute(P, i).sub(c).multiplyScalar(grosso * (1 - .5 * u) * (nivel ? 1 : 1 + .9 * Math.max(0, .24 - u) * 4 * (1 + .35 * Math.sin(v * TAU * 5))) * (1 + .1 * Math.sin(v * TAU * 3 + u * 19))); P.setXYZ(i, c.x + w.x, c.y + w.y, c.z + w.z); } g.computeVertexNormals();
    const k = peca(g, (x, y, z, nx, ny) => t.copy(ta).lerp(tb, limite(.45 + .35 * ny + .3 * Math.sin(y * 21 + x * 13 + z * 9)))), uv = k.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, 0, nivel * .12); gs.push(k);
    if (nivel < 2) for (let i = 0; i < 3 + (nivel ? 0 : 1); i++) { const u = nivel ? .45 + .5 * r() : .5 + .5 * i / 3, a = r() * TAU; galho(curva.getPointAt(u), new THREE.Vector3(Math.cos(a) * .95, .5 + .3 * r(), Math.sin(a) * .7).normalize(), comp * (.55 + .15 * r()), grosso * .5, nivel + 1); } else pontas.push(q);
  };
  galho(new THREE.Vector3(), new THREE.Vector3(.16, 1, 0), 2.5, .19, 0);
  const [a, b] = copa.map(cor), bolas = pontas.map(p => ({ p, r: .62 + .38 * r() })), centro = pontas.reduce((s, p) => s.add(p), new THREE.Vector3()).divideScalar(pontas.length), P = [], N = [], C = [], U = [], T = [];
  for (let i = 0; i < cartas; i++) {
    const o = bolas[i % bolas.length], y = r() * 2 - 1, g = r() * TAU, s = Math.sqrt(1 - y * y), d = new THREE.Vector3(Math.cos(g) * s, y, Math.sin(g) * s), q = o.p.clone().addScaledVector(d, o.r * (.55 + .4 * r())), fora = q.clone().sub(centro).normalize(), n3 = d.clone().multiplyScalar(.75).add(fora).add(new THREE.Vector3(0, .25, 0)).normalize();
    const olha = d.clone().add(new THREE.Vector3((r() - .5) * .9, (r() - .5) * .6, .75 + r() * .5)).normalize(), e1 = new THREE.Vector3(r() - .5, r() - .5, r() - .5).cross(olha).normalize(), e2 = olha.clone().cross(e1), l = .42 + .26 * r(), k = limite(.52 + .42 * n3.y + (r() - .5) * .3), m = t.copy(a).lerp(b, k), i0 = P.length / 3;
    for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { P.push(...q.clone().addScaledVector(e1, x * l).addScaledVector(e2, z * l)); N.push(...n3); C.push(m.r, m.g, m.b); U.push((x + 1) / 2, (z + 1) / 2); } T.push(i0, i0 + 1, i0 + 2, i0, i0 + 2, i0 + 3);
  }
  const f = new THREE.BufferGeometry(); f.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); f.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); f.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); f.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); f.setIndex(T);
  return { tronco: junta(gs), copa: f };
}
/** espalha cópias de uma geometria, em blocos de 14 m para só desenhar o que aparece. lista = [{p,r,e,c}] */
export function espalha(pai, g, m, lista, { sombra = false, recebe = true, bloco = 14 } = {}) {
  const a = new THREE.Object3D(), c = new THREE.Color(), grupos = new Map(); for (const l of lista) { const k = Math.floor(l.p[0] / bloco); if (!grupos.has(k)) grupos.set(k, []); grupos.get(k).push(l); }
  for (const q of grupos.values()) {
    const o = new THREE.InstancedMesh(g, m, q.length); q.forEach((l, i) => { a.position.set(...l.p); a.rotation.set(...(l.r || [0, 0, 0])); Array.isArray(l.e) ? a.scale.set(...l.e) : a.scale.setScalar(l.e ?? 1); a.updateMatrix(); o.setMatrixAt(i, a.matrix); o.setColorAt(i, l.c ? (l.c.isColor ? l.c : c.set(l.c)) : c.set('#ffffff')); });
    o.castShadow = sombra; o.receiveShadow = recebe; o.computeBoundingSphere(); o.boundingSphere.radius += .8; pai.add(o);
  }
}
/** pedra com desenho miúdo: mistura um ruído no material, para nada parecer liso de perto */
export function rugoso(m, forca = .3) {
  m.onBeforeCompile = s => {
    s.vertexShader = 'varying vec3 vG; varying vec3 vH;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef USE_INSTANCING
        vG=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz; vH=normalize(mat3(instanceMatrix)*normal);
      #else
        vG=(modelMatrix*vec4(position,1.)).xyz; vH=normal;
      #endif`);
    s.fragmentShader = `varying vec3 vG; varying vec3 vH; float g21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);} float gn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(g21(i),g21(i+vec2(1,0)),f.x),mix(g21(i+vec2(0,1)),g21(i+vec2(1,1)),f.x),f.y);}\n` + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      { vec3 w=abs(vH); w/=w.x+w.y+w.z; vec2 a=vG.zy,b=vG.xz,d=vG.xy; float n=0.,e=1.; for(int i=0;i<3;i++){ float q=i==0?3.1:i==1?8.7:24.; n+=e*(gn(a*q)*w.x+gn(b*q)*w.y+gn(d*q)*w.z-.5); e*=.62; } diffuseColor.rgb*=1.+${forca.toFixed(2)}*n*1.7; }`);
  };
  return m;
}
