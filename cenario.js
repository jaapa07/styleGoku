// O que todo cenário usa: luz, materiais, pinturas de chão, serra e nuvem, fogo, centelhas e o véu do poder.
import * as THREE from 'three';
import { TAU, dado, mix, sorte, cor, mistura, pintura, esvazia } from './util.js';
import { TEMPO, vivo, rugoso, macia } from './plantas.js';

export const rgb = h => { const c = new THREE.Color(h).convertLinearToSRGB(); return [c.r, c.g, c.b]; };
export const mede = a => { const o = { ...a }; o.ceu = a.ceu.map(rgb); o.brilho = rgb(a.brilho); o.serra = a.serra.map(cor); o.hemi = a.hemi.map(cor); o.folha = a.folha.map(rgb); for (const k of ['neblina', 'sol', 'contra', 'floresta']) o[k] = cor(a[k]); return o; };
export const lerpA = (a, b, k) => a.map((x, i) => mix(x, b[i], k));

/* ---------- pinturas ---------- */
/** desenha repetindo nas bordas, para o azulejo não ter emenda */
export const volta = (w, x, y, r, f) => { for (const dx of x < r ? [0, w] : x > w - r ? [0, -w] : [0]) for (const dy of y < r ? [0, w] : y > w - r ? [0, -w] : [0]) f(x + dx, y + dy); };
export const manchas = (c, w, r, n, a, b, cores) => { for (let i = 0; i < n; i++) { const t = a + (b - a) * r(), x = r() * w, y = r() * w, k = cores[Math.floor(r() * cores.length)], g = r() * 3; volta(w, x, y, t * 1.3, (X, Y) => { const q = c.createRadialGradient(0, 0, 0, 0, 0, t); q.addColorStop(0, k); q.addColorStop(1, k.replace(/[\d.]+\)$/, '0)')); c.save(); c.translate(X, Y); c.rotate(g); c.scale(1.25, .72); c.fillStyle = q; c.beginPath(); c.arc(0, 0, t, 0, TAU); c.fill(); c.restore(); }); } };
export const folhaCaida = (c, x, y, a, l, k) => { c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = 'rgba(50,30,14,.3)'; c.beginPath(); c.ellipse(1.5, 3, l, l * .23, 0, 0, TAU); c.fill(); c.fillStyle = k; c.beginPath(); c.moveTo(-l, 0); c.quadraticCurveTo(0, -l * .42, l, 0); c.quadraticCurveTo(0, l * .42, -l, 0); c.fill(); c.strokeStyle = 'rgba(255,255,220,.35)'; c.lineWidth = 1; c.beginPath(); c.moveTo(-l * .9, 0); c.lineTo(l * .9, 0); c.stroke(); c.restore(); };
export const terra = () => pintura(1024, 1024, (c, w) => {
  const r = dado(11); c.fillStyle = '#b98f5c'; c.fillRect(0, 0, w, w);
  manchas(c, w, r, 90, 60, 170, ['rgba(214,176,120,.5)', 'rgba(140,99,58,.42)', 'rgba(168,124,74,.5)', 'rgba(224,190,136,.4)']); manchas(c, w, r, 260, 8, 34, ['rgba(120,82,46,.26)', 'rgba(235,205,152,.3)']);
  for (let i = 0; i < 520; i++) { const x = r() * w, y = r() * w, t = 2.5 + 9 * r() ** 2.6, k = mistura('#8d7a62', '#e2cfab', r()), a = r() * 3; volta(w, x, y, 16, (X, Y) => { c.save(); c.translate(X, Y); c.rotate(a); c.fillStyle = 'rgba(70,44,22,.5)'; c.beginPath(); c.ellipse(t * .18, t * .34, t * 1.08, t * .8, 0, 0, TAU); c.fill(); c.fillStyle = k; c.beginPath(); c.ellipse(0, 0, t, t * .72, 0, 0, TAU); c.fill(); c.fillStyle = 'rgba(255,248,226,.55)'; c.beginPath(); c.ellipse(-t * .25, -t * .26, t * .48, t * .24, 0, 0, TAU); c.fill(); c.restore(); }); }
  for (let i = 0; i < 90; i++) { const x = r() * w, y = r() * w, a = r() * TAU, l = 11 + 12 * r(), k = ['#8fae45', '#c9ab4c', '#a7823f', '#7f9a3c', '#d9c56a'][Math.floor(r() * 5)]; volta(w, x, y, 28, (X, Y) => folhaCaida(c, X, Y, a, l, k)); }
}, { repete: true });
export const grama = () => pintura(1024, 1024, (c, w) => {
  const r = dado(23); c.fillStyle = '#5c9438'; c.fillRect(0, 0, w, w);
  manchas(c, w, r, 80, 70, 190, ['rgba(52,104,40,.5)', 'rgba(126,176,62,.42)', 'rgba(78,132,48,.5)', 'rgba(160,196,84,.26)']);
  for (let i = 0; i < 5200; i++) { const x = r() * w, y = r() * w, a = -Math.PI / 2 + (r() - .5) * 1.5, l = 12 + 22 * r(), k = i / 5200; c.strokeStyle = mistura(mistura('#2f6428', '#6fa63a', r()), '#c5de68', Math.max(0, k * 1.5 - .75) * r()); c.lineWidth = 1.6 + 2.2 * r(); c.lineCap = 'round'; volta(w, x, y, 36, (X, Y) => { c.beginPath(); c.moveTo(X, Y); c.quadraticCurveTo(X + Math.cos(a) * l * .5 + 2, Y + Math.sin(a) * l * .5, X + Math.cos(a + .25) * l, Y + Math.sin(a + .25) * l); c.stroke(); }); }
  for (let i = 0; i < 46; i++) { const x = r() * w, y = r() * w, k = r() < .6 ? '#fffbe8' : '#ffd84a'; volta(w, x, y, 10, (X, Y) => { c.fillStyle = 'rgba(20,50,16,.4)'; c.beginPath(); c.arc(X + 1.5, Y + 3, 5.4, 0, TAU); c.fill(); c.fillStyle = k; for (let j = 0; j < 5; j++) { c.beginPath(); c.arc(X + Math.cos(j * TAU / 5) * 3.6, Y + Math.sin(j * TAU / 5) * 3.6, 2.9, 0, TAU); c.fill(); } c.fillStyle = '#e8a11c'; c.beginPath(); c.arc(X, Y, 2.3, 0, TAU); c.fill(); }); }
}, { repete: true });
/** pedras irregulares. A transparência diz onde cada pedra aparece: cheia = trilha da mata, meia = só no corredor calçado, zero = terra */
export const lajes = () => pintura(2048, 1024, (c, W, H) => {
  const r = dado(37), NX = 11, NZ = 5, P = []; for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) P.push([(i + .5 + (r() - .5) * .56 + (j % 2) * .5) * W / NX, (j + .5 + (r() - .5) * .5) * H / NZ, r(), (j === 2 ? r() < .93 : j === 1 || j === 3 ? r() < .56 : false)]);
  const viz = P.flatMap(([x, y, q, v], i) => [-W, 0, W].flatMap(dx => [-H, 0, H].map(dy => [x + dx, y + dy, q, i, v])));
  for (const [x, y, q, i, v] of viz) {
    if (x < -230 || x > W + 230 || y < -230 || y > H + 230) continue; let pol = [[x - 300, y - 300], [x + 300, y - 300], [x + 300, y + 300], [x - 300, y + 300]];
    for (const [a, b] of viz) { if (a === x && b === y) continue; const dx = a - x, dy = b - y, l = Math.hypot(dx, dy); if (l > 560) continue; const nx = dx / l, ny = dy / l, d = l / 2 - 9, o = []; for (let k = 0; k < pol.length; k++) { const A = pol[k], B = pol[(k + 1) % pol.length], da = (A[0] - x) * nx + (A[1] - y) * ny - d, db = (B[0] - x) * nx + (B[1] - y) * ny - d; if (da <= 0) o.push(A); if (da * db < 0) { const u = da / (da - db); o.push([A[0] + (B[0] - A[0]) * u, A[1] + (B[1] - A[1]) * u]); } } pol = o; }
    if (pol.length < 3) continue; const traco = (e, dx = 0, dy = 0) => { c.beginPath(); const n = pol.length, p = pol.map(([a, b]) => [x + (a - x) * e + dx, y + (b - y) * e + dy]); for (let k = 0; k < n; k++) { const A = p[k], B = p[(k + 1) % n], m = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2]; if (!k) c.moveTo((p[n - 1][0] + A[0]) / 2, (p[n - 1][1] + A[1]) / 2); c.quadraticCurveTo(A[0], A[1], m[0], m[1]); } c.closePath(); };
    const k = mistura(mistura('#85867a', '#bdb9a2', sorte(i * 3.7)), '#8fa38a', .25 * sorte(i * 9.1)); c.save(); c.globalAlpha = v ? 1 : .5; c.fillStyle = mistura(k, '#2a2418', .62); traco(1.0, 1, 4); c.fill(); c.restore(); c.save(); traco(1.0, 1, 4); c.clip(); c.globalCompositeOperation = 'source-atop'; c.fillStyle = mistura(k, '#fffbe6', .4); traco(.965, -2, -4); c.fill(); traco(.935, 0, 1); c.fillStyle = k; c.fill(); traco(.935, 0, 1); c.clip();
    for (let j = 0; j < 34; j++) { const a = x + (sorte(i * 31 + j) - .5) * 250, b = y + (sorte(i * 17 + j * 3) - .5) * 230, t = 5 + 34 * sorte(i * 7 + j * 5) ** 2; c.fillStyle = j % 3 ? 'rgba(255,252,232,.12)' : 'rgba(52,50,40,.17)'; c.beginPath(); c.ellipse(a, b, t, t * .55, sorte(j) * 3, 0, TAU); c.fill(); }
    c.fillStyle = 'rgba(98,140,48,.4)'; for (let j = 0; j < 6; j++) { c.beginPath(); c.arc(x + (sorte(i * 5 + j * 2) - .5) * 210, y + (.36 + .12 * sorte(j + i)) * 170, 9 + 20 * sorte(i + j * 9), 0, TAU); c.fill(); }
    c.strokeStyle = 'rgba(50,46,34,.5)'; c.lineWidth = 2.4; if (q > .45) { c.beginPath(); c.moveTo(x - 60, y - 40 * q); c.lineTo(x - 12, y + 10); c.lineTo(x + 14, y + 4); c.lineTo(x + 50, y + 52 * q); c.stroke(); c.strokeStyle = 'rgba(255,250,230,.3)'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(x - 60, y - 40 * q + 3); c.lineTo(x - 12, y + 13); c.lineTo(x + 14, y + 7); c.lineTo(x + 50, y + 52 * q + 3); c.stroke(); } c.restore();
  }
}, { repete: true });
export const manchasDeSol = () => pintura(512, 512, (c, w) => { const r = dado(77); c.fillStyle = '#000'; c.fillRect(0, 0, w, w); manchas(c, w, r, 120, 14, 58, ['rgba(255,255,255,.75)', 'rgba(255,255,255,.4)']); }, { repete: true, linear: true });
/** montanhas altas de pedra, com névoa embaixo e pinheiros em cima */
export const serra = (sem, n, alto, larg) => pintura(2048, 640, (c, W, H) => {
  const r = dado(sem);
  for (let i = 0; i < n; i++) {
    const cx = (i + .2 + .6 * r()) * W / n, h = H * alto * (.5 + .5 * r()), w = W / n * larg * (.7 + .5 * r()), s = r() * 9;
    for (const d of [-W, 0, W]) {
      const x = cx + d; if (x < -w * 2 || x > W + w * 2) continue; const lado = (e, k) => w * e * (.42 + .58 * k ** 1.5) * (1 + .09 * Math.sin(k * 13 + s) + .05 * Math.sin(k * 29 + s * 2)), topo = H - h;
      c.beginPath(); c.moveTo(x, topo); for (let k = 0; k <= 1.001; k += .04) c.lineTo(x + lado(1, k) - w * .42 * (k < .02 ? 1 : 0), topo + h * k + (k < .05 ? 0 : 0)); for (let k = 1; k >= 0; k -= .04) c.lineTo(x - lado(.92, k), topo + h * k + 8); c.closePath();
      const g = c.createLinearGradient(0, topo, 0, H); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.35, 'rgba(255,255,255,.96)'); g.addColorStop(.72, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fill();
      c.save(); c.clip(); for (let k = 0; k < 15; k++) { const a = x + (sorte(s + k) - .5) * w * 1.7, y = topo + h * (.04 + .7 * sorte(s * 2 + k)), l = h * (.12 + .2 * sorte(s + k * 3)); c.fillStyle = k % 3 ? 'rgba(20,34,60,.065)' : 'rgba(255,255,255,.22)'; c.beginPath(); c.moveTo(a, y); c.lineTo(a + w * .1, y + l * .3); c.lineTo(a + w * .05, y + l); c.lineTo(a - w * .06, y + l * .7); c.fill(); }
      const q = c.createLinearGradient(x - w, 0, x + w, 0); q.addColorStop(0, 'rgba(255,255,255,0)'); q.addColorStop(.55, 'rgba(24,40,70,.05)'); q.addColorStop(1, 'rgba(24,40,70,.3)'); c.fillStyle = q; c.fillRect(x - w * 1.6, topo - 20, w * 3.2, h * .7); c.restore();
      for (let k = 0; k < 22; k++) { if (sorte(s * 5 + k) < .4) continue; const u = k < 13 ? .03 * sorte(s + k) : Math.floor(sorte(s + k * 7) * 4) / 4, a = x + (k < 13 ? (sorte(s + k * 3) - .5) * lado(1, .03) * 1.7 : (k % 2 ? 1 : -.92) * lado(1, u * .34) * (.86 + .14 * sorte(k))), y = topo + h * u * .34 + 7, t = 5 + 12 * sorte(s * 3 + k) ** 1.6; c.fillStyle = `rgba(186,204,204,${.98 - u * .3})`; for (let j = 0; j < 3; j++) { c.beginPath(); c.moveTo(a - t * (.62 - j * .13), y - j * t * .36); c.lineTo(a, y - t * .62 - j * t * .4); c.lineTo(a + t * (.62 - j * .13), y - j * t * .36); c.fill(); } }
    }
  }
}, { repete: true });
export const nuvens = () => pintura(2048, 512, (c, W, H) => { const r = dado(91); c.fillStyle = '#000'; c.fillRect(0, 0, W, H); for (let i = 0; i < 17; i++) { const cx = (i + r()) * W / 17, cy = H * (.18 + .7 * r()), t = 26 + 46 * r(); for (const d of [-W, 0, W]) for (let k = 0; k < 22; k++) { const u = k / 21 - .5, R = t * (1 - 1.5 * u * u) * (.6 + .6 * sorte(i * 9 + k)), X = cx + d + u * t * 8, Y = cy - R * .35 * sorte(i + k * 3); const g = c.createRadialGradient(X, Y - R * .2, 0, X, Y, R); g.addColorStop(0, 'rgba(255,255,255,.5)'); g.addColorStop(.6, 'rgba(255,255,255,.2)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(X - R, Y - R, R * 2, R * 1.25); } }
  const m = document.createElement('canvas'), q = m.getContext('2d'); m.width = W / 4; m.height = H / 4; q.imageSmoothingQuality = c.imageSmoothingQuality = 'high'; q.drawImage(c.canvas, 0, 0, W / 4, H / 4); c.drawImage(m, 0, 0, W, H);
}, { repete: true, linear: true });
export const RUIDO = `float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);} float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);} float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*vn(p);p=p*2.03+17.;a*=.5;}return s;}\n`;
/** pinturas do fundo: transparentes, mas desenhadas junto com o mundo (antes do véu), só onde nada tampa */
export const PINTADO = { transparent: false, depthTest: true, depthWrite: false, toneMapped: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor };
export const CLARO = { value: 1 };                                             // cai quando o véu desce
/** moldura desfocada, bem perto da câmera: dá profundidade de cinema */
export const borrao = (sem, cima, cores = ['#0f2a18', '#3f7a35']) => { const g = pintura(512, 256, (c, w, h) => { const q = dado(sem); for (let i = 0; i < 74; i++) { const x = w * (.5 + (q() - .5) * .8), l = 60 + 90 * q(), k = mistura(cores[0], cores[1], q() ** 1.5), a = cima ? .35 + 2.4 * q() : -.35 - 2.4 * q(), y = cima ? h * .1 * q() : h * (1 - .16 * q()); c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = k; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(l * .4, -l * .13, l, 0); c.quadraticCurveTo(l * .4, l * .13, 0, 0); c.fill(); c.restore(); } }); let fonte = g.image, w = 512, h = 256; while (w > 64) { w /= 2; h /= 2; const d = document.createElement('canvas'); d.width = w; d.height = h; const x = d.getContext('2d'); x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high'; x.drawImage(fonte, 0, 0, w, h); fonte = d; } g.dispose(); const t = new THREE.CanvasTexture(fonte); t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; return t; };

/* ---------- materiais ---------- */
/** pano preso pela ponta de cima */
export const panoM = t => { const m = vivo(new THREE.MeshLambertMaterial({ map: t, side: THREE.DoubleSide, alphaTest: .5 }), .3, 1.5), f = m.onBeforeCompile; m.onBeforeCompile = s => { f(s); s.vertexShader = s.vertexShader.replace('uv.y * uv.y', '(1.-uv.y)*(1.2-uv.y)'); }; return m; };
export const folhagem = (t, k = .15) => vivo(new THREE.MeshLambertMaterial({ map: t, vertexColors: true, side: THREE.DoubleSide, alphaTest: .42 }), 0, 1);
/** o balanço da copa usa a altura, porque o uv já é do desenho */
export const copaM = t => { const m = folhagem(t); m.onBeforeCompile = s => { macia(s, .22); s.uniforms.tempo = TEMPO; s.vertexShader = 'uniform float tempo;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      { float f=position.x*1.3+position.z*1.7+modelMatrix[3].x, q=.05*smoothstep(1.,4.,position.y); transformed.x+=(sin(tempo*1.1+f)+.4*sin(tempo*2.7+f*2.1))*q; transformed.y+=.6*sin(tempo*1.7+f*1.6)*q; }`); }; return m; };

/* ---------- fogo e centelhas ---------- */
/** labaredas. pontos = [[x, z, altura, tamanho]]; cores = borda, corpo e miolo */
export function fogueiras(raiz, pontos, { cores = ['.93,.2,.05', '1.,.62,.12', '1.,.96,.68'], alto = .92, escala = false } = {}) {
  const chamas = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).translate(0, .42, 0), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, toneMapped: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { tempo: TEMPO }, vertexShader: 'varying vec2 vUv; varying float vS; void main(){ vUv=uv; vec4 o=instanceMatrix*vec4(0.,0.,0.,1.); vS=o.x*1.7; vec4 m=viewMatrix*o; m.xy+=position.xy*vec2(1.0,1.45)' + (escala ? '*length(instanceMatrix[0].xyz)' : '') + '; gl_Position=projectionMatrix*m; }',
    fragmentShader: RUIDO + `uniform float tempo; varying vec2 vUv; varying float vS; void main(){ vec2 p=vec2(vUv.x*2.-1.,vUv.y); float n=fbm(vec2(p.x*2.2+vS,p.y*2.6-tempo*2.3+vS)),m=fbm(vec2(p.x*4.6-vS,p.y*4.-tempo*3.6)); float w=mix(.62,.05,pow(p.y,.8)); float f=1.-abs(p.x+(n-.5)*.75*p.y)/w; f=f*1.15-p.y*.55+(m-.45)*.95; f*=smoothstep(0.,.07,p.y)*smoothstep(1.,.8,p.y); float a=smoothstep(.05,.28,f); vec3 c=mix(vec3(${cores[0]}),vec3(${cores[1]}),smoothstep(.2,.55,f)); c=mix(c,vec3(${cores[2]}),smoothstep(.55,.95,f)); gl_FragColor=vec4(c*a,a*.7); }` }), pontos.length);
  const o = new THREE.Object3D(); pontos.forEach(([x, z, y = alto, e = 1], i) => { o.position.set(x, y, z); o.scale.setScalar(e); o.updateMatrix(); chamas.setMatrixAt(i, o.matrix); }); chamas.frustumCulled = false; chamas.renderOrder = 4; raiz.add(chamas); return chamas;
}
/** feixes de luz que descem inclinados. lista = [[x, y, z, inclina, largura, altura]] */
export function feixes(raiz, lista) {
  const uR = { tempo: TEMPO, claro: CLARO, cor: { value: [1, 1, .8] }, forca: { value: .2 } }, raios = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: uR, vertexShader: 'varying vec2 vUv; varying float vS; void main(){ vUv=uv; vec4 o=instanceMatrix*vec4(0.,0.,0.,1.); vS=o.x*.7+o.z; gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.); }',
    fragmentShader: RUIDO + 'uniform float tempo,forca,claro; uniform vec3 cor; varying vec2 vUv; varying float vS; void main(){ float x=vUv.x; float f=smoothstep(0.,.35,x)*smoothstep(1.,.65,x)*(.55+.45*vn(vec2(x*7.+vS*3.,tempo*.22+vS))); f*=smoothstep(0.,.32,vUv.y)*smoothstep(1.,.75,vUv.y)*(.65+.35*sin(tempo*.35+vS*2.)); gl_FragColor=vec4(cor*f*forca*claro,1.); }' }), lista.length), o = new THREE.Object3D();
  lista.forEach(([x, y, z, g, l, a], i) => { o.position.set(x, y, z); o.rotation.set(0, 0, g); o.scale.set(l, a, 1); o.updateMatrix(); raios.setMatrixAt(i, o.matrix); }); raios.frustumCulled = false; raios.renderOrder = 2; raiz.add(raios); return uR;
}
/** folhas ou pétalas que o vento leva em volta do centro */
export function folhasNoAr(raiz, r, nF, pressa = 1) {
  const uF = { tempo: TEMPO, claro: CLARO, centro: { value: new THREE.Vector3() }, ca: { value: [1, 1, 1] }, cb: { value: [1, 1, 1] } }, voa = new THREE.InstancedBufferGeometry(); { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([[-1, 0, 0], [-.35, .3, .07], [.4, .26, .07], [1, 0, .16], [.4, -.26, .07], [-.35, -.3, .07]].flatMap((p, i, q) => i && i < 5 ? [...q[0], ...q[i], ...q[i + 1]] : []), 3)); voa.setAttribute('position', g.attributes.position); const s = new Float32Array(nF * 4); for (let i = 0; i < s.length; i++) s[i] = r(); voa.setAttribute('sem', new THREE.InstancedBufferAttribute(s, 4)); voa.instanceCount = nF; }
  const folhas = new THREE.Mesh(voa, new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: true, toneMapped: false, uniforms: uF, vertexShader: `attribute vec4 sem; uniform float tempo; uniform vec3 centro; varying float vL,vC,vA; void main(){ vec3 cx=vec3(20.,8.,11.); vec3 v=vec3(-.75-.7*sem.w,-.42-.4*sem.x,.12)*float(${pressa}); vec3 p=sem.xyz*cx+v*tempo+vec3(sin(tempo*(.8+sem.x)+sem.y*40.)*.5,0.,cos(tempo*.9+sem.z*30.)*.4); vec3 o=centro-cx*.5; p=mod(p-o,cx)+o; float a=tempo*(1.5+2.5*sem.y)+sem.z*20.,b=tempo*(1.+2.*sem.x)+sem.y*9.; mat3 A=mat3(cos(a),0.,-sin(a),0.,1.,0.,sin(a),0.,cos(a)),B=mat3(1.,0.,0.,0.,cos(b),sin(b),0.,-sin(b),cos(b)); vec3 q=A*B*(position*(.055+.05*sem.w)); vec3 n=A*B*vec3(0.,0.,1.); vL=.68+.4*abs(n.y); vC=sem.w; vec3 e=abs((p-centro)/cx)*2.; vA=smoothstep(1.,.86,max(e.x,max(e.y,e.z))); gl_Position=projectionMatrix*viewMatrix*vec4(p+q,1.); }`, fragmentShader: 'uniform vec3 ca,cb; uniform float claro; varying float vL,vC,vA; void main(){ gl_FragColor=vec4(mix(ca,cb,vC)*vL*claro,vA); }' })); folhas.frustumCulled = false; folhas.renderOrder = 5; raiz.add(folhas); return uF;
}
/** pontinhos de luz que sobem em volta do centro */
export function centelhas(raiz, r, centro, { n: nB = 60, cor = '1.,.42,.12', miolo = '1.,.9,.6' } = {}) {
  const uB = { tempo: TEMPO, centro, forca: { value: 0 } }, gB = new THREE.InstancedBufferGeometry(); { const p = new THREE.PlaneGeometry(1, 1); gB.index = p.index; gB.setAttribute('position', p.attributes.position); gB.setAttribute('uv', p.attributes.uv); const s = new Float32Array(nB * 4); for (let i = 0; i < s.length; i++) s[i] = r(); gB.setAttribute('sem', new THREE.InstancedBufferAttribute(s, 4)); gB.instanceCount = nB; }
  const brasas = new THREE.Mesh(gB, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending, uniforms: uB, vertexShader: `attribute vec4 sem; uniform float tempo; uniform vec3 centro; varying vec2 vUv; varying float vA; void main(){ vUv=uv; vec3 cx=vec3(19.,6.5,10.); vec3 p=sem.xyz*cx+vec3(.3-.8*sem.w,.45+.6*sem.x,0.)*tempo+vec3(sin(tempo*(1.+sem.x)+sem.y*40.)*.3,0.,cos(tempo*1.1+sem.z*30.)*.3); vec3 o=centro-cx*.5; p=mod(p-o,cx)+o; vec3 e=abs((p-centro)/cx)*2.; vA=smoothstep(1.,.7,max(e.x,max(e.y,e.z)))*(.55+.45*sin(tempo*(5.+7.*sem.w)+sem.y*50.)); vec4 m=viewMatrix*vec4(p,1.); m.xy+=position.xy*(.05+.07*sem.w); gl_Position=projectionMatrix*m; }`, fragmentShader: `uniform float forca; varying vec2 vUv; varying float vA; void main(){ float d=length(vUv-.5)*2.; float a=pow(max(0.,1.-d),2.2); gl_FragColor=vec4((vec3(${cor})*a+vec3(${miolo})*pow(a,4.))*vA*forca,1.); }` })); brasas.frustumCulled = false; brasas.renderOrder = 5; raiz.add(brasas); return uB;
}

/* ---------- a base: grupo, luzes, materiais e véu ---------- */
export function base(cena) {
  const raiz = new THREE.Group(); cena.add(raiz);
  const neblina = cena.fog = new THREE.Fog('#ffffff', 15, 70), sol = new THREE.DirectionalLight('#ffffff', 2.7), contra = new THREE.DirectionalLight('#ffffff', 1.8), hemi = new THREE.HemisphereLight('#ffffff', '#445533', .9);
  cena.add(sol, sol.target, contra, contra.target, hemi);
  const L = (o = {}) => new THREE.MeshLambertMaterial({ vertexColors: true, ...o }), S = (o = {}) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .62, metalness: 0, envMapIntensity: .8, ...o }), luzM = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
  const fosco = rugoso(L(), .14), pedraM = rugoso(L(), .34), laca = S({ roughness: .46 }), uFrente = { quem: { value: Array.from({ length: 6 }, () => new THREE.Vector4(9, 9, 0, 0)) } };
  /** peças que ficam entre a câmera e a luta: abrem uma janela em volta de quem passa atrás */
  const lacaF = S({ roughness: .46 }); lacaF.onBeforeCompile = s => { s.uniforms.quem = uFrente.quem; s.vertexShader = 'varying vec4 vT; varying float vZm;\n' + s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
      vT=gl_Position; vec4 qm=vec4(transformed,1.);
      #ifdef USE_INSTANCING
        qm=instanceMatrix*qm;
      #endif
      vZm=(modelMatrix*qm).z;`);
    s.fragmentShader = 'varying vec4 vT; varying float vZm; uniform vec4 quem[6];\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      if(vZm>1.9){ vec2 p=vT.xy/vT.w; float a=1.; for(int i=0;i<6;i++){ vec2 d=(p-quem[i].xy)*vec2(1.,.62); a=min(a,mix(1.,smoothstep(.55,1.25,length(d)/max(quem[i].z,.001)),step(.001,quem[i].z))); }
        ivec2 c=ivec2(mod(gl_FragCoord.xy,4.)); int k=c.x+c.y*4; float b=float(k==0?0:k==1?8:k==2?2:k==3?10:k==4?12:k==5?4:k==6?14:k==7?6:k==8?3:k==9?11:k==10?1:k==11?9:k==12?15:k==13?7:k==14?13:5)/16.; if(min(mix(.16,1.,a),smoothstep(.60,.86,abs(p.x)))<=b) discard; }`); };
  const poe = (g, m, p = [0, 0, 0], ry = 0, { sombra = true, recebe = true, e = 1 } = {}) => { const o = new THREE.Mesh(g, m); o.position.set(...p); o.rotation.y = ry; o.scale.setScalar(e); o.castShadow = sombra; o.receiveShadow = recebe; raiz.add(o); return o; };
  /** véu: escurece o mundo atrás dos lutadores na hora do poder */
  const veu = new THREE.Group(), uV = { cor: { value: [0, 0, 0] }, k: { value: 0 } }, veuM = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false, fog: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: uV, vertexShader: 'void main(){ gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: 'uniform vec3 cor; uniform float k; void main(){ gl_FragColor=vec4(cor*k,k); }' })); veuM.frustumCulled = false; veu.renderOrder = 5; veu.add(veuM); veu.visible = false; cena.add(veu);
  const pj = new THREE.Vector3();
  return {
    raiz, neblina, sol, contra, hemi, L, S, luzM, fosco, pedraM, laca, lacaF, poe,
    /** tira o cenário da cena e devolve a memória da placa de vídeo */
    desmonta() { cena.fog = null; cena.remove(raiz, veu, sol, sol.target, contra, contra.target, hemi); for (const l of [sol, contra]) l.dispose(); esvazia(raiz); esvazia(veu); },
    /** quem está lutando: as peças da frente ficam vazadas em volta deles */
    destaca(lista, camera) { for (let i = 0; i < 6; i++) { const q = uFrente.quem.value[i], l = lista[i]; if (!l) { q.set(9, 9, 0, 0); continue; } pj.set(l.x, l.y + .9, l.z).project(camera); q.set(pj.x, pj.y, .17, 0); } },
    veu(k, c) { veu.visible = k > .003; uV.k.value = k; uV.cor.value = rgb(c); CLARO.value = 1 - .9 * k; },
  };
}
