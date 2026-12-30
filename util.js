// Contas e pinturas usadas em todo o jogo.
import * as THREE from 'three';

export const TAU = Math.PI * 2;
export const limite = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const suave = (a, b, x) => { x = limite((x - a) / (b - a)); return x * x * (3 - 2 * x); };
export const mix = (a, b, k) => a + (b - a) * k;
export const sorte = i => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
/** aproxima a de b sem depender da taxa de quadros; meia = tempo para andar metade do caminho */
export const segue = (a, b, meia, dt) => b + (a - b) * Math.pow(.5, dt / meia);
export const giro = a => { a = (a + Math.PI) % TAU; return (a < 0 ? a + TAU : a) - Math.PI; };
export const solta = u => 1 - Math.pow(1 - limite(u), 3);
/** arrancada de gente: pega velocidade em poucos quadros e vai perdendo até parar */
export const impulso = (u, a = .16) => { u = limite(u); return u < a ? u * u / a : 1 - Math.pow(1 - u, 2) / (1 - a); };
export const pula = u => { u = limite(u); const c = 1.9; return 1 + (c + 1) * Math.pow(u - 1, 3) + c * Math.pow(u - 1, 2); };
export const v3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const cor = h => new THREE.Color(h);
export const mistura = (a, b, k) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), k).getHexString();

/** apaga da placa de vídeo tudo o que está dentro de um grupo: malhas, materiais e pinturas */
export function esvazia(raiz) {
  const g = new Set(), m = new Set(), t = new Set(); raiz.traverse(o => { if (o.geometry) g.add(o.geometry); [o.material, o.customDepthMaterial].flat().forEach(q => { if (q) m.add(q); }); if (o.isInstancedMesh) o.dispose(); });
  for (const q of m) { for (const x of Object.values(q)) if (x?.isTexture) t.add(x); for (const u of Object.values(q.uniforms || {})) if (u?.value?.isTexture) t.add(u.value); for (const x of q.userData.pinturas || []) t.add(x); } for (const l of [g, m, t]) for (const q of l) q.dispose();
}

/** gerador de números que repete sempre a mesma sequência */
export function dado(semente) { let s = semente >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

export function pintura(w, h, pinta, { repete = false, linear = false } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; pinta(c.getContext('2d', { willReadFrequently: false }), w, h);
  const t = new THREE.CanvasTexture(c); if (!linear) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (repete) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

/* ---------- montar peças: junta várias geometrias em uma só, com a cor guardada em cada ponto ---------- */
const branca = new THREE.Color('#ffffff');
/** g = geometria, c = cor (ou função (x,y,z,nx,ny,nz) -> THREE.Color), m = posição/rotação/escala */
export function peca(g, c = branca, { p = [0, 0, 0], r = [0, 0, 0], e = 1 } = {}) {
  g = g.index ? g.toNonIndexed() : g.clone(); const o = new THREE.Object3D(); o.position.set(...p); o.rotation.set(...r); Array.isArray(e) ? o.scale.set(...e) : o.scale.setScalar(e); o.updateMatrix(); g.applyMatrix4(o.matrix);
  for (const n of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(n)) g.deleteAttribute(n);
  if (!g.attributes.normal) g.computeVertexNormals();
  const P = g.attributes.position, N = g.attributes.normal, C = new Float32Array(P.count * 3), k = typeof c === 'function' ? null : new THREE.Color(c);
  for (let i = 0; i < P.count; i++) (k || c(P.getX(i), P.getY(i), P.getZ(i), N.getX(i), N.getY(i), N.getZ(i))).toArray(C, i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(C, 3)); return g;
}
export function junta(gs) {
  const n = gs.reduce((s, g) => s + g.attributes.position.count, 0), o = new THREE.BufferGeometry();
  for (const [nome, k] of [['position', 3], ['normal', 3], ['color', 3], ['uv', 2]]) { const a = new Float32Array(n * k); let i = 0; for (const g of gs) { if (g.attributes[nome]) a.set(g.attributes[nome].array, i); i += g.attributes.position.count * k; } o.setAttribute(nome, new THREE.BufferAttribute(a, k)); }
  gs.forEach(g => g.dispose()); return o;
}
/** caixa com as quinas chanfradas, para a luz pegar nas bordas */
export function caixa(l, a, f, q = .03) {
  q = Math.min(q, l / 2.01, a / 2.01, f / 2.01); const s = new THREE.Shape(), x = l / 2 - q, y = a / 2 - q; s.moveTo(-x, -y); s.lineTo(x, -y); s.lineTo(x, y); s.lineTo(-x, y); s.closePath();
  return new THREE.ExtrudeGeometry(s, { depth: f - q * 2, bevelEnabled: true, bevelThickness: q, bevelSize: q, bevelSegments: 1, curveSegments: 1 }).translate(0, 0, -(f / 2 - q));
}
export const torno = (pontos, lados = 16) => new THREE.LatheGeometry(pontos.map(([x, y]) => new THREE.Vector2(x, y)), lados);
