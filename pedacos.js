// Pedaços que voam, quicam e somem: bonecos desmontados, ripas, cacos de vaso.
import * as THREE from 'three';
import { TAU, limite, suave, caixa } from './util.js';

const G = 13.5, eixo = new THREE.Vector3(), q = new THREE.Quaternion(), M = new THREE.Matrix4(), P = new THREE.Vector3(), Q = new THREE.Quaternion(), E = new THREE.Vector3(), C = new THREE.Color(), ac = (a, b) => a + Math.random() * (b - a);
/** move uma peça: cai, quica, rola e encolhe no fim. Devolve o tamanho (0 = acabou) */
function cai(o, dt) {
  o.t += dt; o.vy -= G * dt; o.p.x += o.vx * dt; o.p.y += o.vy * dt; o.p.z += o.vz * dt; if (o.p.y < o.r) { o.p.y = o.r; if (o.vy < -1.1) { o.vy *= -.38; o.gira *= .6; o.quicou?.(o); } else { o.vy = 0; o.gira *= Math.pow(.5, dt / .06); } const k = Math.pow(.5, dt / .1); o.vx *= k; o.vz *= k; }
  q.setFromAxisAngle(o.eixo, o.gira * dt); o.q.premultiply(q); return 1 - suave(o.dura - .28, o.dura, o.t);
}
const nova = (p, d, f, op = {}) => ({ t: 0, p: p.clone(), q: new THREE.Quaternion().setFromEuler(new THREE.Euler(ac(0, TAU), ac(0, TAU), ac(0, TAU))), vx: d.x * f * ac(.5, 1.25) + ac(-1, 1) * f * .5, vy: ac(2.2, 5.4), vz: d.z * f * ac(.4, 1.1) + ac(-.9, .9) * f * .42, eixo: new THREE.Vector3(ac(-1, 1), ac(-1, 1), ac(-1, 1)).normalize(), gira: ac(6, 17), r: .05, dura: ac(.95, 1.5), e: 1, ...op });

export class Pedacos {
  constructor(cena) {
    this.g = new THREE.Group(); this.g.renderOrder = 6; cena.add(this.g); this.grandes = []; const mat = new THREE.MeshStandardMaterial({ roughness: .8, envMapIntensity: .8 });
    const ripa = caixa(.055, .27, .02, .008), s = new THREE.Shape(); s.moveTo(-.07, -.05); s.lineTo(.075, -.035); s.lineTo(.02, .085); s.closePath(); const caco = new THREE.ExtrudeGeometry(s, { depth: .014, bevelEnabled: true, bevelThickness: .004, bevelSize: .004, bevelSegments: 1 }).translate(0, 0, -.007), feixe = new THREE.CylinderGeometry(.03, .014, .24, 6);
    this.grupos = Object.fromEntries(Object.entries({ ripa: [ripa, mat], feixe: [feixe, mat], caco: [caco, new THREE.MeshStandardMaterial({ roughness: .3, side: THREE.DoubleSide })] }).map(([k, [g, m]]) => { const N = 90, i = new THREE.InstancedMesh(g, m, N); i.castShadow = true; i.receiveShadow = true; i.frustumCulled = false; i.instanceMatrix.setUsage(THREE.DynamicDrawUsage); i.setColorAt(0, C.set('#fff')); i.count = 0; this.g.add(i); return [k, { m: i, l: [], N }]; }));
  }
  /** n pecinhas do tipo 'ripa', 'feixe' ou 'caco' */
  solta(tipo, p, n, cores, d = { x: 0, z: 0 }, f = 2.4, e = 1) { const L = this.grupos[tipo]; for (let i = 0; i < n; i++) { if (L.l.length >= L.N) L.l.shift(); L.l.push(nova(E.set(p.x + ac(-.16, .16), p.y + ac(-.25, .3), p.z + ac(-.14, .14)), d, f, { c: C.set(cores[Math.floor(Math.random() * cores.length)]).multiplyScalar(ac(.8, 1.12)).getHex(), e: e * ac(.65, 1.25), r: .03 })); } }
  /** desmonta um boneco: cada parte voa inteira, girando no próprio centro */
  boneco(b, d, f = 3, quicou = null) {
    b.grupo.updateMatrixWorld(true); b.u.clarao.value = 0; const pes = b.tipo === 'pesado', partes = [];
    for (const [o, raio, leve] of b.partes()) { const c = new THREE.Box3().setFromObject(o).getCenter(new THREE.Vector3()), piv = new THREE.Group(); piv.renderOrder = 6; piv.position.copy(c); this.g.add(piv); piv.updateMatrixWorld(true); piv.attach(o); partes.push({ ...nova(c, d, f * leve, { r: raio * b.T.escala, dura: ac(1.15, 1.6), gira: ac(5, 12) }), piv, quicou }); partes.at(-1).q.identity(); }
    this.grandes.push(...partes); const c = P.setFromMatrixPosition(b.tronco.matrixWorld); c.y += .4; const cs = b.T.cacos; this.solta(pes ? 'ripa' : 'feixe', c, pes ? 22 : 15, cs, d, f, pes ? 1.9 : 1.15); if (!pes) this.solta('ripa', c, 3, ['#b8793f'], d, f); this.solta('ripa', c, 4, [b.T.pano, b.T.pano2], d, f * .8, .9);
    b.larga = partes.length; b.cena.remove(b.grupo);
  }
  passo(dt) {
    this.grandes = this.grandes.filter(o => { const e = cai(o, dt); o.piv.position.copy(o.p); o.piv.quaternion.copy(o.q); o.piv.scale.setScalar(Math.max(.001, e)); if (e <= 0) { this.g.remove(o.piv); return false; } return true; });
    for (const k in this.grupos) { const L = this.grupos[k]; if (!L.l.length && !L.m.count) continue; L.l = L.l.filter(o => (o.k = cai(o, dt)) > 0); L.l.forEach((o, i) => { L.m.setMatrixAt(i, M.compose(o.p, o.q, E.setScalar(o.e * o.k))); L.m.setColorAt(i, C.setHex(o.c)); }); L.m.count = L.l.length; L.m.instanceMatrix.needsUpdate = true; L.m.instanceColor.needsUpdate = true; }
  }
  limpa() { for (const o of this.grandes) this.g.remove(o.piv); this.grandes = []; for (const k in this.grupos) { this.grupos[k].l = []; this.grupos[k].m.count = 0; } }
}
