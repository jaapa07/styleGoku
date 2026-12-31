// O corpo de um monstro: malha esculpida, ossos, olhos de verdade e materiais. Os arquivos estão em monstros/.
import * as THREE from 'three';
import { pintura } from './util.js';
const prontas = {};
/** o molde já baixado, para montar na hora */
export const pronta = n => prontas[n];
const de = (t, T) => { const b = atob(t), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return new T(u.buffer); }, feitas = {}, olhos = {};
/** a pintura do olho: o meio da figura é a frente da bola */
const IRIS = { normal: ['#fffdf0', '#1c2b3a', '#f7c93a', 1.05], bravo: ['#ffe9a0', '#2a0d08', '#ff8a1c', .9], gigante: ['#fff6ea', '#1d0b2e', '#ffb52e', 1.15], fera: ['#ffe45a', '#1b1206', '#ff6a1c', 1.25] };
function pintaOlho(t) {
  const [b, p, i, k] = IRIS[t]; return olhos[t] ??= pintura(512, 256, (c, w, h) => {
    c.fillStyle = b; c.fillRect(0, 0, w, h); const x = w * .25, y = h * .5, R = h * .2 * k, g = c.createRadialGradient(x, y, R * .2, x, y, R); if (t === 'gigante') { c.strokeStyle = 'rgba(214,60,90,.5)'; c.lineWidth = 2; for (let n = 0; n < 15; n++) { const a = n * .42; c.beginPath(); c.moveTo(x + Math.cos(a) * R * 2.3, y + Math.sin(a) * R * 2.3); c.quadraticCurveTo(x + Math.cos(a + .2) * R * 1.7, y + Math.sin(a + .1) * R * 1.7, x + Math.cos(a) * R * 1.2, y + Math.sin(a) * R * 1.2); c.stroke(); } }
    g.addColorStop(0, '#fff2a0'); g.addColorStop(.45, i); g.addColorStop(1, p); c.fillStyle = g; c.beginPath(); c.arc(x, y, R, 0, 7); c.fill(); c.lineWidth = R * .16; c.strokeStyle = p; c.stroke(); c.fillStyle = p; c.beginPath(); if (t === 'fera' || t === 'gigante') c.ellipse(x, y, R * .2, R * .82, 0, 0, 7); else c.arc(x, y, R * .48, 0, 7); c.fill();
    c.fillStyle = '#fff'; c.beginPath(); c.arc(x - R * .32, y - R * .38, R * .22, 0, 7); c.fill(); c.beginPath(); c.arc(x + R * .34, y + R * .3, R * .1, 0, 7); c.fill();
  });
}
export async function baixa(nome) {
  return feitas[nome] ??= (async () => {
    const r = await fetch(`./monstros/${nome}.json`); if (!r.ok) throw new Error(nome); const o = await r.json(), g = new THREE.BufferGeometry(), q = de(o.p, Int16Array), P = new Float32Array(q.length); for (let i = 0; i < q.length; i++) P[i] = q[i] / 32767 * o.e + o.c[i % 3];
    const c8 = de(o.cor, Uint8Array), C = new Float32Array(c8.length); for (let i = 0; i < c8.length; i++) C[i] = (c8[i] / 255) ** 2; g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(de(o.nn, Int8Array), 3, true)); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setAttribute('jeito', new THREE.BufferAttribute(de(o.x, Uint8Array), 2, true)); g.setAttribute('skinIndex', new THREE.BufferAttribute(de(o.si, Uint8Array), 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(de(o.sw, Uint8Array), 4, true)); g.setIndex(new THREE.BufferAttribute(de(o.i, Uint16Array), 1)); g.computeBoundingSphere(); return prontas[nome] = { ...o, g };
  })().catch(e => { delete feitas[nome]; throw e; });
}
/** u = o que muda em tempo real: clarao (levou golpe), gelo, brasa (raiva), some */
export function monta(o, { tinta = null } = {}) {
  const u = { clarao: { value: 0 }, gelo: { value: 0 }, brasa: { value: 0 }, tinta: { value: new THREE.Vector3(...(tinta || [1, 1, 1])) } }, m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0, envMapIntensity: 1.25 });
  m.onBeforeCompile = s => { Object.assign(s.uniforms, { uCl: u.clarao, uGe: u.gelo, uBr: u.brasa, uTi: u.tinta }); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 jeito;varying vec2 vJ;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvJ=jeito;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vJ;uniform float uCl,uGe,uBr;uniform vec3 uTi;').replace('#include <color_fragment>', '#include <color_fragment>\nfloat lum=dot(diffuseColor.rgb,vec3(.3,.6,.1));diffuseColor.rgb=mix(diffuseColor.rgb*uTi,vec3(.35,.72,1.)*(.35+lum*1.2),uGe*.8);').replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(vJ.x,.15,uGe);')
      .replace('#include <opaque_fragment>', 'float fr=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);outgoingLight+=diffuseColor.rgb*(vJ.y*1.5+fr*(.55+.6*(1.-vJ.x)))+vec3(1.,.16,.04)*uBr*(fr*1.2+.06);outgoingLight=mix(outgoingLight,vec3(1.,.96,.88)*1.4,uCl*(.5+.5*fr));\n#include <opaque_fragment>'); }; m.customProgramCacheKey = () => 'monstro';
  const ossos = o.ossos.map(([n]) => { const b = new THREE.Bone(); b.name = n; return b; }), onde = Object.fromEntries(o.ossos.map(([n], i) => [n, i])), O = {}; o.ossos.forEach(([n, pai, p], i) => { const b = ossos[i], q = pai ? o.ossos[onde[pai]][2] : [0, 0, 0]; b.position.set(p[0] - q[0], p[1] - q[1], p[2] - q[2]); b.userData.p0 = b.position.clone(); if (pai) ossos[onde[pai]].add(b); O[n] = b; });
  const malha = new THREE.SkinnedMesh(o.g, m), grupo = new THREE.Group(); for (let i = 0; i < ossos.length; i++) if (!o.ossos[i][1]) malha.add(ossos[i]); malha.updateMatrixWorld(true); malha.bind(new THREE.Skeleton(ossos)); malha.castShadow = malha.receiveShadow = true; malha.frustumCulled = false; grupo.add(malha);
  const mo = [], bolas = o.olhos.map(q => { const mt = new THREE.MeshStandardMaterial({ map: pintaOlho(q.t), roughness: .08, envMapIntensity: 2.2, emissive: '#ffffff', emissiveMap: pintaOlho(q.t), emissiveIntensity: .28 }); mo.push(mt); const b = new THREE.Mesh(esfera(), mt), B = o.ossos[q.osso][2]; b.position.set(q.p[0] - B[0], q.p[1] - B[1], q.p[2] - B[2]); b.scale.setScalar(q.r); b.userData.d = new THREE.Vector3(...q.d).normalize(); b.lookAt(b.position.clone().add(b.userData.d)); b.userData.q0 = b.quaternion.clone(); ossos[q.osso].add(b); return b; });
  return { grupo, malha, O, ossos, bolas, u, material: m, fim() { m.dispose(); mo.forEach(x => x.dispose()); malha.skeleton.dispose(); grupo.removeFromParent(); } };
}
let esf = null; const esfera = () => esf ??= new THREE.SphereGeometry(1, 28, 20);
