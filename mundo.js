// O cenário da fase: bambuzal, ponte, corredor de portais e pátio do templo.
import * as THREE from 'three';
import { TAU, dado, suave, mix, sorte, cor, mistura, pintura, peca, junta, caixa } from './util.js';
import { TEMPO, vivo, ramoDeBambu, capim, samambaia, colmo, pedra, arvore, cartela, espalha, rugoso } from './plantas.js';
import { base, rgb, mede, lerpA, volta, manchas, terra, grama, lajes, manchasDeSol, serra, nuvens, borrao, panoM, copaM, fogueiras, feixes, folhasNoAr, centelhas, RUIDO, PINTADO, CLARO } from './cenario.js';
import { portal, lanterna, bandeira, texturaBandeira, texturaTelha, lanternaDePapel, corrimao, templo, muro, braseiro, cerca, emblema, serpenteDePedra } from './construcoes.js';

const PONTE = [54, 70], PORTAIS = [77, 92], PATIO = [95.5, 121], CHEFE_X = 107.5;

/* ---------- luz e ar de cada trecho; o caminho mistura um com o outro ---------- */
const ARES = [
  { x: 40, ceu: ['#3f9fc0', '#93d8bf', '#e6f3bd'], neblina: '#a9d694', longe: 66, sol: '#ffe9b8', solF: 4.3, contra: '#b4f7a6', contraF: 1.5, hemi: ['#a9dcc4', '#28401f'], hemiF: .62, serra: ['#7fbcae', '#579f86', '#3a825e'], folha: ['#b7dc58', '#6aa836'], brilho: '#fff0b0', disco: [.34, .3, -.89], floresta: '#dff2c8' },
  { x: 57, ceu: ['#2a7fcc', '#83c7ee', '#ffece2'], neblina: '#b9dcea', longe: 90, sol: '#fff0d8', solF: 4.2, contra: '#ffbcd4', contraF: 1.6, hemi: ['#a8d2f2', '#33504a'], hemiF: .72, serra: ['#94bdd6', '#6b9fbb', '#4a8496'], folha: ['#ffd3e0', '#f493b4'], brilho: '#ffffff', disco: [.3, .34, -.89], floresta: '#d6ecf2' },
  { x: 84, ceu: ['#5160bf', '#eca78c', '#ffd898'], neblina: '#e2ab7c', longe: 68, sol: '#ffc07c', solF: 4.3, contra: '#ff86a0', contraF: 1.7, hemi: ['#d3b2c8', '#3b2f2c'], hemiF: .62, serra: ['#c8929a', '#a56b7e', '#784a64'], folha: ['#ffb24d', '#e8642c'], brilho: '#ffdc94', disco: [.42, .2, -.88], floresta: '#f2bf90' },
  { x: 100, ceu: ['#281a58', '#b83e5e', '#ff9648'], neblina: '#b8614f', longe: 96, sol: '#ff9d58', solF: 4.1, contra: '#ff4b48', contraF: 2.1, hemi: ['#a878b4', '#2c1f3a'], hemiF: .74, serra: ['#93425f', '#692d4f', '#421d40'], folha: ['#ff8a35', '#d23c26'], brilho: '#ffc070', disco: [.44, .11, -.9], floresta: '#c98670' },
];
const NUM = ARES.map(mede);

/* ---------- texturas pintadas ---------- */
/** de onde a câmera olha em cada trecho */
const VISTAS = [{ x: 44, y: 2.6, z: 8.9, alvo: 1.2 }, { x: 58, y: 2.4, z: 9.9, alvo: 1.62 }, { x: 70, y: 2.4, z: 9.7, alvo: 1.55 }, { x: 79, y: 2.5, z: 8.9, alvo: 1.28 }, { x: 91, y: 2.5, z: 8.9, alvo: 1.28 }, { x: 101, y: 2.15, z: 9.8, alvo: 1.85 }];
function vista(x) { let i = 0; while (i < VISTAS.length - 1 && x > VISTAS[i + 1].x) i++; const A = VISTAS[i], B = VISTAS[Math.min(i + 1, VISTAS.length - 1)], k = A === B ? 0 : suave(A.x, B.x, x); return { y: mix(A.y, B.y, k), z: mix(A.z, B.z, k), alvo: mix(A.alvo, B.alvo, k) }; }
/** o que a luta precisa saber do lugar: de que é o chão, até onde dá para andar para a frente e para o fundo, de onde a câmera olha e o centro da arena que encolhe */
const MAPA = {
  chao: x => x > PONTE[0] && x < PONTE[1] ? 'madeira' : x > 73 ? 'pedra' : 'terra',
  faixa: x => x > PONTE[0] - .5 && x < PONTE[1] + .5 ? [-1.95, 1.95] : x > PORTAIS[0] - 1 && x < PORTAIS[1] + 1 ? [-2.2, 2.3] : [-2.15, 2.35],
  vista, cerco: CHEFE_X,
};
/** clareiras: 0 = mata fechada, 1 = dá para ver a serra */
const aberto = x => Math.max(suave(11, 15, x) * suave(23.5, 19.5, x), .75 * suave(33.5, 36, x) * suave(42, 39, x), suave(47, 51.5, x) * suave(76.5, 72.5, x));

const piso = () => pintura(1024, 1024, (c, w) => {
  const r = dado(51), n = 4, t = w / n; c.fillStyle = '#6e5a52'; c.fillRect(0, 0, w, w);
  for (let j = 0; j < n; j++) for (let i = 0; i < n * 2; i++) { const L = t / (i % 2 ? 1 : 1), x = i * t / 1 + (j % 2) * t / 2 - t, y = j * t; if (i > n) continue; const k = mistura('#b7a494', '#d8c8b2', r()), g = 5; volta(w, ((x % w) + w) % w, y, t, X => { c.fillStyle = mistura(k, '#ffffff', .34); c.fillRect(X + g, y + g, L - g * 2, t - g * 2); c.fillStyle = mistura(k, '#3a2a2a', .4); c.fillRect(X + g + 5, y + g + 6, L - g * 2 - 5, t - g * 2 - 6); c.fillStyle = k; c.fillRect(X + g + 5, y + g + 5, L - g * 2 - 10, t - g * 2 - 11); }); }
  manchas(c, w, r, 140, 14, 80, ['rgba(255,240,214,.16)', 'rgba(80,54,54,.15)', 'rgba(140,110,96,.16)']); c.strokeStyle = 'rgba(70,50,50,.5)'; c.lineWidth = 2.2; for (let i = 0; i < 9; i++) { let x = r() * w, y = r() * w; c.beginPath(); c.moveTo(x, y); for (let k = 0; k < 4; k++) c.lineTo(x += (r() - .5) * 70, y += (r() - .4) * 60); c.stroke(); }
}, { repete: true });

/** bambuzal pintado que fecha o fundo da mata */
const mataPintada = (sem, dens, a, b, claro) => pintura(2048, 1024, (c, W, H) => {
  const r = dado(sem), g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, claro + '00'); g.addColorStop(.3, claro + '66'); g.addColorStop(.75, claro + 'dd'); g.addColorStop(1, claro + 'ff'); if (dens > 1) { c.fillStyle = g; c.fillRect(0, 0, W, H); }
  for (let cam = 0; cam < 3; cam++) {
    const k = cam / 2, n = Math.round((30 - cam * 5) * dens), tint = mistura(claro, a, .35 + .65 * k), luz = mistura(claro, b, .4 + .6 * k);
    for (let i = 0; i < n; i++) {
      const x = (i + r()) * W / n, l = 6 + 7 * cam + 7 * r(), curva = (r() - .5) * 130, topo = -30 - 60 * r(), px = u => x + curva * u * u, q = c.createLinearGradient(-l / 2, 0, l / 2, 0); q.addColorStop(0, mistura(tint, '#0c2a18', .35)); q.addColorStop(.35, luz); q.addColorStop(.62, tint); q.addColorStop(1, mistura(tint, '#0c2a18', .4));
      for (const d of [-W, 0, W]) { if (x + d < -200 || x + d > W + 200) continue; for (let u = 0, j = 0; u < 1; u += .075, j++) { const y0 = H - (H - topo) * u, y1 = H - (H - topo) * Math.min(1, u + .075), a0 = px(u) + d, a1 = px(u + .075) + d; c.save(); c.transform(1, 0, (a1 - a0) / (y1 - y0), 1, a0 - (a1 - a0) / (y1 - y0) * y0, 0); c.fillStyle = q; c.fillRect(-l / 2, y1 + 1, l, y0 - y1 - 1); c.fillStyle = mistura(luz, '#ffffff', .35); c.fillRect(-l / 2 - 1, y0 - 4, l + 2, 3); c.fillStyle = mistura(tint, '#0c2a18', .5); c.fillRect(-l / 2 - 1, y0 - 1, l + 2, 2.4); c.restore(); } }
      for (let j = 0; j < 26 + cam * 6; j++) { const u = .22 + .78 * r(), X = px(u) + (r() - .5) * 120, Y = H - (H - topo) * u + r() * 70, L = 26 + 34 * r() + cam * 12, e = (r() < .5 ? 0 : Math.PI) + (r() - .5) * 1.1 + (r() < .5 ? .5 : -.5) * .9; c.fillStyle = r() < .4 ? luz : r() < .6 ? mistura(tint, '#14361d', .25) : tint; for (const d of [-W, 0, W]) { if (X + d < -90 || X + d > W + 90) continue; c.save(); c.translate(X + d, Y); c.rotate(Math.abs(Math.sin(e)) * .8 * (Math.cos(e) > 0 ? 1 : -1)); c.scale(Math.cos(e) > 0 ? 1 : -1, 1); c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(L * .45, -L * .13, L, L * .16); c.quadraticCurveTo(L * .4, L * .14, 0, 0); c.fill(); c.restore(); } }
    }
  }
  for (let i = 0; i < 260; i++) { const x = r() * W, l = 40 + 90 * r(), k = r(); for (const d of [-W, 0, W]) { if (x + d < -140 || x + d > W + 140) continue; c.fillStyle = mistura(claro, k < .5 ? a : b, .5 + .5 * r()); c.beginPath(); c.moveTo(x + d - l * .5, H); c.quadraticCurveTo(x + d - l * .2, H - l * .5, x + d + (k - .5) * l, H - l * (.6 + .5 * k)); c.quadraticCurveTo(x + d + l * .3, H - l * .4, x + d + l * .5, H); c.fill(); } }
}, { repete: true });



export function criarMundo(cena, { leve = false } = {}) {
  const B = base(cena), { raiz, neblina, sol, contra, hemi, L, S, luzM, fosco, pedraM, laca, lacaF, poe } = B;

  /* ---------- céu, sol e montanhas: acompanham a câmera ---------- */
  const longe = new THREE.Group(); raiz.add(longe);
  const uCeu = { alto: { value: [0, 0, 0] }, meio: { value: [0, 0, 0] }, baixo: { value: [0, 0, 0] }, brilho: { value: [1, 1, 1] }, disco: { value: new THREE.Vector3(.3, .3, -.9) }, mapa: { value: nuvens() }, tempo: TEMPO };
  const ceu = new THREE.Mesh(new THREE.SphereGeometry(150, 32, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, toneMapped: false, uniforms: uCeu,
    vertexShader: 'varying vec3 vD; void main(){ vD=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `uniform vec3 alto,meio,baixo,brilho,disco; uniform sampler2D mapa; uniform float tempo; varying vec3 vD;
      float nuvem(float a){ return smoothstep(.05,.20,a)*(.74+.26*smoothstep(.2,.85,a)); }
      void main(){ vec3 d=normalize(vD); float h=d.y; vec3 c=mix(baixo,meio,smoothstep(0.,.17,h)); c=mix(c,alto,smoothstep(.13,.5,h)); float s=max(dot(d,normalize(disco)),0.);
        float n=nuvem(texture2D(mapa,vec2(atan(d.x,-d.z)*.42+tempo*.0016,h*1.9)).r)*smoothstep(.02,.12,h)*smoothstep(.62,.3,h); float n2=nuvem(texture2D(mapa,vec2(atan(d.x,-d.z)*.23-tempo*.0009+.4,h*1.25+.2)).r)*smoothstep(.08,.2,h)*smoothstep(.7,.4,h);
        vec3 nu=mix(mix(meio,vec3(1.),.55),brilho,.35+.5*pow(s,5.)); c=mix(c,nu,clamp(n*.85+n2*.55,0.,.92)); c=mix(c,brilho,clamp(pow(s,7.)*.26+pow(s,44.)*.4+smoothstep(.985,1.,s)*.3,0.,.94)); c=mix(c,mix(vec3(1.,.99,.93),brilho,.16),smoothstep(.9975,.9983,s)); gl_FragColor=vec4(c,1.); }` }));
  ceu.renderOrder = 1; ceu.frustumCulled = false; longe.add(ceu);
  const serras = [[serra(3, 9, .95, .5), 230, 58, -118, 8, .93], [serra(8, 7, .92, .56), 170, 40, -84, 2, .84], [serra(15, 8, .8, .62), 130, 24, -58, -2, .7]].map(([t, l, a, z, y, par], i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(l, a), new THREE.MeshBasicMaterial({ map: t, fog: false, ...PINTADO })); m.position.set(0, y + a / 2 - 6, z); m.renderOrder = 1.1 + i * .1; longe.add(m); return { m, l, par, t }; });

  /* ---------- fundo pintado da mata ---------- */
  const fundos = [], frente = []; const mata = (t, x0, x1, z, alto, y, rep, ord) => { const n = Math.round((x1 - x0) / 1.5), g = new THREE.PlaneGeometry(x1 - x0, alto, n, 1), u = g.attributes.uv, X = g.attributes.position, c = new Float32Array(u.count * 4), m = new THREE.MeshBasicMaterial({ map: t, vertexColors: true, fog: false, ...PINTADO }); for (let i = 0; i < u.count; i++) { const x = X.getX(i) + (x0 + x1) / 2; u.setX(i, x / rep); c.set([1, 1, 1, suave(x0, x0 + 3, x) * suave(x1, x1 - 3, x) * (1 - suave(.1, .8, aberto(x)))], i * 4); } g.setAttribute('color', new THREE.BufferAttribute(c, 4)); const o = new THREE.Mesh(g, m); o.position.set((x0 + x1) / 2, y + alto / 2, z); o.renderOrder = 1.52 + ord * .01; raiz.add(o); fundos.push([m, ord]); };
  { const a = mataPintada(5, 1.7, '#3c7a3a', '#a8d06a', '#cfe9b4'), b = mataPintada(9, .85, '#2b6431', '#86ba48', '#a9d28a'); mata(a, -34, 60, -19, 17, -1.4, 26, -12); mata(b, -34, 58, -14.5, 13, -1, 20, -11); mata(a, 66, 97, -18, 15, -1.6, 26, -12); mata(b, 67, 95.5, -13.5, 11, -1.2, 20, -11); }

  /* ---------- chão ---------- */
  const tMancha = manchasDeSol(), uChao = { tTerra: { value: terra() }, tGrama: { value: grama() }, tLaje: { value: lajes() }, tPiso: { value: piso() }, tSol: { value: tMancha }, tempo: TEMPO, sombreado: { value: 1 } };
  const chaoM = new THREE.MeshStandardMaterial({ roughness: .95, metalness: 0, envMapIntensity: .35 });
  chaoM.onBeforeCompile = s => {
    Object.assign(s.uniforms, uChao); s.vertexShader = 'varying vec3 vM;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vM=(modelMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader = 'varying vec3 vM; uniform sampler2D tTerra,tGrama,tLaje,tPiso,tSol; uniform float tempo,sombreado;\n' + RUIDO + s.fragmentShader.replace('#include <map_fragment>', `
      vec2 w=vM.xz; float g1=fbm(w*.55),g2=fbm(w*1.9+7.); vec3 gr=texture2D(tGrama,w*.21).rgb; float gl=dot(gr,vec3(.33)); vec3 gr2=texture2D(tGrama,w*.083+.3).rgb; gr=mix(gr,gr2,.35)*(.8+.45*g1);
      vec3 te=texture2D(tTerra,w*.145).rgb*(.86+.3*g1); float d=abs(w.y-.12)-(2.55+1.1*(g1-.5)+.35*(g2-.5)); float caminho=smoothstep(.3,-.22,d+(gl-.35)*1.1);
      float pav=smoothstep(71.,75.,w.x); vec4 la=texture2D(tLaje,vec2(w.x*.0932,w.y*.2049+.47)); la.rgb/=max(la.a,.02); float faixa=mix(smoothstep(.62,.9,la.a)*step(abs(w.y-.15),2.4),smoothstep(.2,.46,la.a),step(73.6,w.x+(g2-.5)*2.4)); 
      vec3 c=mix(gr,te,caminho); float beira=smoothstep(.45,0.,abs(d))*(1.-pav*.5); c*=1.-.28*beira*(1.-caminho*.4); c=mix(c,la.rgb*(.86+.28*g1),faixa*max(caminho,.0)*.97);
      float pt=smoothstep(94.6,95.3,w.x+(g2-.5)*.9)*step(-9.,w.y); vec3 pi=texture2D(tPiso,w*.205).rgb*(.84+.32*g1); pi=mix(pi,pi*vec3(.78,.86,.62),smoothstep(.62,.8,g2)*.6); c=mix(c,pi,pt);
      float lz=texture2D(tSol,w*.105+vec2(sin(tempo*.21)*.012,tempo*.004)).r*.62+texture2D(tSol,w*.063+vec2(.3,-tempo*.0032)).r*.55; c*=mix(1.,mix(.66,1.22,smoothstep(.18,.62,lz)),sombreado);
      diffuseColor.rgb*=c;`);
  };
  chaoM.userData.pinturas = ['tTerra', 'tGrama', 'tLaje', 'tPiso', 'tSol'].map(k => uChao[k].value);
  const altura = (x, z) => { const f = Math.max(0, -z - 4.4), n = .5 + .5 * Math.sin(x * .31 + z * .4) * Math.cos(x * .17 - z * .23); return x > PATIO[0] - 2 ? 0 : .13 * f * (.35 + n) * suave(0, 3, f) - .0; };
  const chao = (x0, x1, z0 = -24, z1 = 9) => { const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0, Math.round((x1 - x0) / 1.2), Math.round((z1 - z0) / 1.1)).rotateX(-Math.PI / 2).translate((x0 + x1) / 2, 0, (z0 + z1) / 2), P = g.attributes.position; for (let i = 0; i < P.count; i++) P.setY(i, altura(P.getX(i), P.getZ(i))); g.computeVertexNormals(); const m = new THREE.Mesh(g, chaoM); m.receiveShadow = true; raiz.add(m); };
  chao(-40, PONTE[0] + .3); chao(PONTE[1] - .3, 150);

  /* ---------- plantas ---------- */
  const r = dado(2024), folhaM = vivo(L({ side: THREE.DoubleSide }), .12), capimM = vivo(L({ side: THREE.DoubleSide }), .1, 1.4), bambuM = vivo(L(), .5, .55), livre = x => x < PONTE[0] - 1.2 || (x > PONTE[1] + 1.2 && x < PATIO[0] - 1.5), Q = leve ? .6 : 1;
  { // colmos: perto, meio e longe
    const perto = [], meio = [], ramos = [[], [], []], verdes = ['#ffffff', '#e9f5d0', '#d3e8b8', '#fbf6c8', '#c4dcb0'];
    const planta = (x, z, l, e) => { if (Math.abs(x - 37.6) < 2.2 && z > -7) return; l.push({ p: [x, altura(x, z) - .1, z], r: [(r() - .5) * .09, r() * TAU, (r() - .5) * .09], e: [e, .9 + .25 * r(), e], c: verdes[Math.floor(r() * 5)] }); const n = l === perto ? 6 : 4; for (let k = 0; k < n; k++) ramos[Math.floor(r() * 3)].push({ p: [x + (r() - .5) * .2, 2.5 + 5 * r() ** .8, z + (r() - .5) * .2], r: [(r() - .5) * .35, r() * TAU, (r() - .5) * .3], e: .95 + .75 * r(), c: verdes[Math.floor(r() * 5)] }); };
    for (let x = -22; x < 98; x += .82) { if (!livre(x)) continue; const ab = aberto(x); if (r() < .6 * (1 - .82 * ab)) planta(x + r() * .7, -3.75 - 1.5 * r(), perto, .85 + .5 * r()); for (let k = 0; k < 2; k++) if (r() < .86 * (1 - .9 * ab)) planta(x + r(), -5.6 - 5.4 * r(), meio, .8 + .6 * r()); }
    espalha(raiz, colmo(9.4, .092, 1), bambuM, perto, { sombra: true }); espalha(raiz, colmo(9.8, .09, 0), bambuM, meio); ramos.forEach((l, i) => espalha(raiz, ramoDeBambu(40 + i * 7), folhaM, l, { sombra: i === 0 }));
  }
  { // moldura desfocada
    const mb = [borrao(3, false), borrao(7, false), borrao(5, true)].map(t => new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, fog: false, toneMapped: false })), pl = new THREE.PlaneGeometry(2.6, 1.3); mb.forEach(m => { fundos.push([m, 9]); frente.push(m); });
    for (let x = -10, i = 0; x < 97; x += 3.1 + 2.6 * r(), i++) { if (!livre(x)) continue; const cima = i % 3 === 2 && x < 50, o = new THREE.Mesh(pl, mb[cima ? 2 : i % 2]); o.position.set(x, cima ? 3.25 + .15 * r() : .5 + .14 * r(), 5.3 + .5 * r()); o.scale.set(r() < .5 ? -1 : 1, 1, 1).multiplyScalar(.9 + .35 * r()); o.renderOrder = 9; raiz.add(o); }
  }
  { // capim, samambaias e pedras na beira do caminho
    const tufos = [[], [], []], sam = [], ped = [[], [], []];
    const N = 1500 * Q; for (let i = 0; i < N; i++) { const x = -18 + 113 * r(); if (!livre(x) || (x > 73 && r() < .35)) continue; const frente = r() < .36, z = frente ? 2.75 + 2.6 * r() ** 1.3 : -2.55 - 6.5 * r() ** 1.7; tufos[i % 3].push({ p: [x, altura(x, z), z], r: [0, r() * TAU, 0], e: (.75 + .8 * r()) * (frente ? .92 : 1.1), c: ['#ffffff', '#e4f2c8', '#cfe6b0', '#fff6cf'][i % 4] }); }
    for (let i = 0; i < 230 * Q; i++) { const x = -18 + 112 * r(); if (!livre(x)) continue; const frente = r() < .22, z = frente ? 3.7 + 1.4 * r() : -3.1 - 4.6 * r(); sam.push({ p: [x, altura(x, z), z], r: [0, r() * TAU, 0], e: .8 + .75 * r(), c: x > 72 ? '#ffe2b0' : i % 3 ? '#ffffff' : '#d9f0c4' }); }
    for (let i = 0; i < 130 * Q; i++) { const x = -18 + 112 * r(); if (!livre(x)) continue; const frente = r() < .25, z = frente ? 3.2 + 1.1 * r() : -2.95 - 4 * r(), e = (frente ? .1 : .16) + (frente ? .16 : .46) * r() ** 2.2; ped[i % 3].push({ p: [x, altura(x, z) + e * .12, z], r: [0, r() * TAU, 0], e, c: ['#ffffff', '#e8e4d4', '#d2d8cf'][i % 3] }); }
    for (let i = 0; i < 150 * Q; i++) { const x = -18 + 112 * r(); if (!livre(x)) continue; const z = -6.4 - 6.4 * r(); (i % 2 ? tufos[i % 3] : sam).push({ p: [x, altura(x, z) - .04, z], r: [0, r() * TAU, 0], e: 1.6 + 1.1 * r(), c: x > 72 ? '#ecd0a0' : ['#c6e2b0', '#ddefc0', '#b2d29c'][i % 3] }); }
    tufos.forEach((l, i) => espalha(raiz, capim(71 + i, 12, .34), capimM, l)); espalha(raiz, samambaia(81), folhaM, sam); ped.forEach((l, i) => espalha(raiz, pedra(4 + i * 3, { detalhe: 3 }), pedraM, l, { sombra: true }));
  }

  /* ---------- começo da trilha ---------- */
  const pGrande = portal({ vao: 6.1, alto: 4.5, grosso: .2 }); poe(pGrande, laca, [-3.2, 0, .1]);
  const lant = lanterna(), lants = [[-1, -2.95], [10.5, -3.0], [21.5, -3.05], [33, -2.95], [45, -3.05], [52.6, -2.9], [71.6, -2.9], [94.2, -3.2], [105.0, -5.2], [113.4, -5.4]];
  { const l = lants.map(([x, z], i) => ({ p: [x, 0, z], r: [0, i * .7, 0] })); espalha(raiz, lant.pedra, pedraM, l, { sombra: true }); espalha(raiz, lant.luz, luzM, l, { recebe: false }); }
  { const st = serpenteDePedra(); poe(st.pedra, pedraM, [37.6, .16, -4.35], .12); poe(st.luz, luzM, [37.6, .16, -4.35], .12, { sombra: false, recebe: false }); }
  { const g = cerca(5.95); for (const x of [2.2, 13.5, 25.2]) poe(g, fosco, [x, 0, -3.15], (sorte(x) - .5) * .05, { sombra: false }); }
  const flam = bandeira(), faixas = { verde: texturaBandeira('#1f7a4d', '#0f4a30', '#f6e6a8'), azul: texturaBandeira('#2f7fc0', '#174a80', '#f2fbff'), rosa: texturaBandeira('#c93a34', '#7a1a1c', '#ffe2a6') };
  const pm = Object.fromEntries(Object.entries(faixas).map(([k, t]) => [k, panoM(t)]));
  const bandeiras = [[1.2, -2.9, 'verde'], [18.6, -3.2, 'verde'], [34.6, -3.7, 'verde'], [40.6, -3.7, 'verde'], [53.0, -3.4, 'azul'], [71.2, -3.4, 'azul'], [97.6, -5.0, 'rosa'], [111.6, -5.0, 'rosa'], [118.2, -4.6, 'rosa']]; for (const [x, z, k] of bandeiras) { poe(flam.mastro, fosco, [x, 0, z], 0); poe(flam.pano, pm[k], [x, 0, z], 0, { recebe: false }); }

  /* ---------- ponte, rio e cachoeira ---------- */
  const [a, b] = PONTE; { const l = [], n = 52; for (let i = 0; i < n; i++) l.push({ p: [a - .1 + (i + .5) * (b - a + .2) / n, -.055 + .012 * sorte(i), .1], r: [(sorte(i * 3) - .5) * .012, (sorte(i * 5) - .5) * .018, (sorte(i * 7) - .5) * .03], c: mistura('#b0713f', '#dba468', sorte(i * 2.3)) }); const t = new THREE.Color(); espalha(raiz, peca(caixa(.285, .1, 5.3, .018), (x, y, z) => t.setScalar(.82 + .16 * Math.sin(z * 5 + Math.sin(z * 17) * .8) * .5 + .1)), fosco, l, { sombra: true }); }
  poe(corrimao(a - .2, b + .2, -2.5), laca); poe(corrimao(a - .2, b + .2, 2.72, .34), laca);
  { const l = []; for (let x = a + 1.6; x < b; x += 3.2) for (const z of [-2.1, 2.3]) l.push({ p: [x, -1.6, z] }); espalha(raiz, peca(new THREE.CylinderGeometry(.17, .2, 3.2, 10), '#7a4a2e'), fosco, l); }
  const uAgua = { tempo: TEMPO, neb: { value: cor('#fff') }, ceuC: { value: [1, 1, 1] }, perto: neblina }, uN = { value: [1, 1, 1] };
  const agua = new THREE.Mesh(new THREE.PlaneGeometry(b - a + 5, 28).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ toneMapped: false, uniforms: { tempo: TEMPO, neb: uN, ceuC: uAgua.ceuC }, vertexShader: 'varying vec3 vM; varying float vZ; void main(){ vec4 m=modelMatrix*vec4(position,1.); vM=m.xyz; vec4 q=viewMatrix*m; vZ=-q.z; gl_Position=projectionMatrix*q; }',
    fragmentShader: RUIDO + `uniform float tempo; uniform vec3 neb,ceuC; varying vec3 vM; varying float vZ;
      void main(){ vec2 p=vM.xz; float cx=(p.x-62.)/9.5; float v=1.15+.5*(1.-cx*cx); vec2 q=vec2(p.x*.8+sin(p.y*.4)*.35,p.y*.3-tempo*v*.42); float n=fbm(q*1.3),m=fbm(q*3.4+n*1.7+4.); vec3 c=mix(vec3(.05,.34,.42),vec3(.16,.62,.66),n*1.1); c=mix(c,ceuC*.9+.08,smoothstep(.42,.72,m)*.34);
        float l=smoothstep(.02,.0,abs(m-.5)-.012)*.55*smoothstep(.35,.6,n); float esp=smoothstep(.7,1.04,abs(cx)+.22*(n-.5)+.05*sin(tempo*1.6+p.y*2.)); esp=max(esp,smoothstep(-9.5,-12.6,p.y+n*2.4)); float bolha=smoothstep(.36,.62,fbm(vec2(p.x*2.6,p.y*1.6-tempo*1.5))); c=mix(c,vec3(.94,1.,1.),clamp(l+esp*(.35+.65*bolha),0.,1.)); c+=smoothstep(.79,.86,vn(vec2(p.x*7.,p.y*3.4-tempo*2.3)))*.35;
        gl_FragColor=vec4(mix(c,neb,smoothstep(15.,60.,vZ)),1.); }` })); agua.position.set((a + b) / 2, -2.15, -5); raiz.add(agua);
  const queda = new THREE.Mesh(new THREE.PlaneGeometry(6.0, 9.6, 1, 16), new THREE.ShaderMaterial({ ...PINTADO, uniforms: { tempo: TEMPO }, vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; vec3 p=position; p.z+=1.5*pow(1.-uv.y,2.)*.8-.9*smoothstep(.9,1.,uv.y); gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }',
    fragmentShader: RUIDO + `uniform float tempo; varying vec2 vUv; void main(){ float x=vUv.x-.5,y=vUv.y; float n=fbm(vec2(vUv.x*13.,y*1.6+tempo*1.25)),m=fbm(vec2(vUv.x*30.,y*2.6+tempo*2.1)); float borda=smoothstep(.5,.4,abs(x)+.09*(fbm(vec2(y*4.+tempo*.7,3.))-.5)*2.); vec3 c=mix(vec3(.42,.74,.86),vec3(1.),smoothstep(.3,.66,n*.6+m*.5)); c=mix(c,vec3(1.),smoothstep(.22,.0,y)); float tp=smoothstep(1.,.955,y+.05*(fbm(vec2(vUv.x*9.,tempo*.6))-.5)); gl_FragColor=vec4(mix(c,vec3(1.),smoothstep(.9,.98,y)*.8),borda*(.86+.14*n)*tp); }` })); queda.position.set(62, 1.6, -15.6); queda.renderOrder = 1.6; raiz.add(queda);
  { // paredão, barrancos e pedras do rio
    const l = [[], [], []], pe = (x, y, z, e, c = '#a8b0a6', i = 0) => l[i % 3].push({ p: [x, y, z], r: [r() * .5, r() * TAU, r() * .4], e, c });
    const topo = x => 6.3 * suave(19, 7, Math.abs(x - 62)) + .5 * Math.sin(x * 1.3);
    for (let i = 0; i < 74; i++) { const x = 46 + 32 * (i + r()) / 74, d = Math.abs(x - 62), h = topo(x), y = -1.4 + (h + .4) * r(); if (d < 4.6 && y > -1.5) continue; pe(x, y, -17.6 - 1.6 * (y / 7) - 1.2 * r(), [1.6 + 1.5 * r(), 1.1 + .9 * r(), 1.5 + r()], ['#8f988c', '#aab0a0', '#7c867c'][i % 3], i); }
    for (const [x, z] of [[59.7, -15.4], [61.2, -16.6], [62.7, -16.7], [64.3, -15.5]]) pe(x, 6.15, z, [.95 + .3 * r(), .5, .8], '#98a294', Math.round(x)); for (const s of [-1, 1]) for (let i = 0; i < 8; i++) pe(62 + s * (3.55 + .8 * r()), -1.3 + i * .98, -16.5 - .5 * r(), [1.25 + .5 * r(), .85, 1.2], '#99a296', i);
    { const t = new THREE.Color(), p = [], q = (x0, z0, x1, z1, y0, y1) => p.push(peca(new THREE.PlaneGeometry(Math.hypot(x1 - x0, z1 - z0), y1 - y0, 12, 5), (x, y) => t.set('#4c5a48').lerp(cor('#76806c'), suave(-3, 2, y)), { p: [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], r: [0, -Math.atan2(z1 - z0, x1 - x0), 0] })); q(a + .25, -24, a + .25, 9, -4, .02); q(b - .25, 9, b - .25, -24, -4, .02); { const g = new THREE.PlaneGeometry(40, 1, 60, 4), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i) + 62; P.setXYZ(i, x, mix(-4, topo(x) - .5, P.getY(i) + .5), -19); } g.computeVertexNormals(); p.push(peca(g, (x, y) => t.set('#46543f').lerp(cor('#6f8a58'), suave(-1, 5, y)))); } poe(junta(p), pedraM, [0, 0, 0], 0, { sombra: false }); }
    for (let z = -15; z < 9; z += 1.35) for (const [x, s] of [[a - .1, -1], [b + .1, 1]]) { pe(x - s * -.15 + s * .3, -1.3 - .3 * r(), z + r() * .5, [1.05 + .35 * r(), 1.35, 1.1], '#98a095', Math.round(z + 20)); }
    for (let i = 0; i < 17; i++) { const x = a + 1.8 + (b - a - 3.6) * r(), z = i < 9 ? -4.5 - 9 * r() : 3.6 + 3 * r(); pe(x, -2.3, z, .35 + .75 * r() ** 1.6, '#8a978f', i); } l.forEach((q, i) => espalha(raiz, pedra(21 + i * 5, { detalhe: 3, musgo: .85 }), pedraM, q, { sombra: false }));
    const sam = []; for (let i = 0; i < 44; i++) { const x = 48 + 28 * r(); if (Math.abs(x - 62) < 4) continue; sam.push({ p: [x, -.6 + topo(x) * r(), -15.7 + .5 * r()], r: [.5, r() * TAU, 0], e: 1.6 + 1.5 * r(), c: '#dff0d8' }); } espalha(raiz, samambaia(87), folhaM, sam);
  }
  const nevoa = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ ...PINTADO, uniforms: { tempo: TEMPO }, vertexShader: 'uniform float tempo; varying vec2 vUv; varying float vA; void main(){ vUv=uv; vec3 o=(instanceMatrix*vec4(0.,0.,0.,1.)).xyz; float s=length(instanceMatrix[0].xyz),f=fract(tempo*.09+o.x*.37+o.z*.11); o.y+=f*1.6; vA=sin(f*3.1416); vec4 m=viewMatrix*vec4(o,1.); m.xy+=position.xy*s*(.7+.7*f); gl_Position=projectionMatrix*m; }', fragmentShader: 'varying vec2 vUv; varying float vA; void main(){ float d=length(vUv-.5)*2.; float a=pow(max(0.,1.-d),1.7)*vA*.5; gl_FragColor=vec4(.96,1.,1.,a); }' }), 26); { const o = new THREE.Object3D(); for (let i = 0; i < 26; i++) { o.position.set(57.5 + 9 * r(), -2.2 + .7 * r(), i < 18 ? -14.6 + 2.6 * r() : -8 + 11 * r()); o.scale.setScalar(i < 18 ? 3 + 2 * r() : 2.2 + 1.6 * r()); o.updateMatrix(); nevoa.setMatrixAt(i, o.matrix); } nevoa.frustumCulled = false; nevoa.renderOrder = 1.7; raiz.add(nevoa); }
  const troncoM = rugoso(L(), .3), Q2 = leve ? 120 : 230;
  const planta = (g, m, x, y, z, e, ry, sombra = true) => { poe(g.tronco, troncoM, [x, y, z], ry, { e, sombra }); poe(g.copa, m, [x, y, z], ry, { e, sombra }); };
  { const m = copaM(cartela('flor', ['#c9547f', '#f79dba', '#fff0f4'], 5)), g1 = arvore(3, { cartas: Q2, copa: ['#8d4a78', '#ffffff'] }), g2 = arvore(8, { cartas: Q2, copa: ['#8d4a78', '#ffffff'] }); for (const [g, x, y, z, e, ry] of [[g1, 50.6, 0, -4.7, 1.45, .3], [g2, 73.6, 0, -5.0, 1.5, 3.3], [g2, 54.6, 5.3, -17.8, 1.7, 0], [g1, 69.4, 5.0, -17.9, 1.7, 3], [g1, 46.6, 0, -8.8, 1.5, 3.1], [g2, 75.4, 0, -9.4, 1.4, .2], [g1, 17.4, .3, -9.6, 1.35, -.2]]) planta(g, m, x, y, z, e, ry, z > -9); }

  /* ---------- corredor de portais ---------- */
  { const g = portal({ vao: 6.6, alto: 4.1, grosso: .165, corda: false }), l = []; for (let i = 0; i < 5; i++) l.push({ p: [mix(PORTAIS[0], PORTAIS[1], i / 4), 0, .42] }); espalha(raiz, g, lacaF, l, { sombra: true, bloco: 99 }); }
  { const m = copaM(cartela('folha', ['#b0301a', '#f07524', '#ffcf5c'], 8)), m2 = copaM(cartela('folha', ['#8c1c22', '#d93a26', '#ff9a4a'], 9)), g1 = arvore(12, { cartas: Q2, copa: ['#7c4a5e', '#ffffff'] }), g2 = arvore(17, { cartas: Q2, copa: ['#7c4a5e', '#ffffff'] }); for (const [g, k, x, z, e, ry] of [[g1, m, 80.6, -4.9, 1.4, .2], [g2, m2, 88.2, -5.2, 1.5, 3], [g1, m, 94.2, -6.4, 1.6, 3.3], [g2, m2, 96.4, -11.4, 1.75, 0], [g1, m, 122.4, -8.6, 1.7, 3.1], [g2, m2, 84.6, -8.6, 1.5, -.2]]) planta(g, k, x, 0, z, e, ry); }

  /* ---------- pátio do templo ---------- */
  const tp = templo(), telhaM = new THREE.MeshStandardMaterial({ map: texturaTelha(), roughness: .55, envMapIntensity: .6, side: THREE.DoubleSide }), T = [CHEFE_X - 2.6, 0, -10.6], et = { e: .84 }; poe(tp.fosco, laca, T, 0, et); poe(tp.luz, luzM, T, 0, { ...et, sombra: false, recebe: false }); tp.telhas.forEach(g => poe(g, telhaM, T, 0, et));
  for (const [x, l] of [[93.6, 7.2], [117.4, 9.6], [128, 11.4]]) { const m = muro(l); poe(m.fosco, fosco, [x, 0, -9.2]); poe(m.telha, telhaM, [x, 0, -9.2]); }
  const fogos = [[100.2, -4.6], [109.6, -4.6], [115.6, -4.2], [95.4, -3.7]], br = braseiro(); { const l = fogos.map(([x, z], i) => ({ p: [x, 0, z], r: [0, i, 0] })); espalha(raiz, br.ferro, laca, l, { sombra: true }); espalha(raiz, br.brasa, luzM, l, { recebe: false }); }
  fogueiras(raiz, fogos);
  { // fios de lanternas de papel
    const p = lanternaDePapel(), l = [], fio = []; for (const [x0, y0, z0, x1, y1, z1, n] of [[93.4, 4.6, -3.0, 104.9, 4.9, -7.8, 11], [104.9, 4.9, -7.8, 118.6, 4.5, -4.2, 12]]) { const pt = u => [mix(x0, x1, u), mix(y0, y1, u) - .75 * Math.sin(Math.PI * u), mix(z0, z1, u)]; for (let i = 0; i < n; i++) l.push({ p: pt((i + .5) / n), r: [0, i, 0], e: .92 }); if (n) fio.push(peca(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 13 }, (_, i) => new THREE.Vector3(...pt(i / 12)))), 30, .012, 4), '#2a1c1c')); }
    espalha(raiz, p.papel, luzM, l, { recebe: false }); espalha(raiz, p.ferro, fosco, l); poe(junta(fio), fosco, [0, 0, 0], 0, { sombra: false });
  }
  { const t = pintura(1024, 1024, (c, w) => { c.translate(w / 2, w / 2); const o = '#7d2f26', k = '#e9c98c'; c.globalAlpha = .82; c.lineWidth = 26; c.strokeStyle = o; for (const q of [.94, .8]) { c.beginPath(); c.arc(0, 0, q * w / 2, 0, TAU); c.stroke(); } c.lineWidth = 7; c.strokeStyle = k; for (const q of [.985, .895, .845, .755]) { c.beginPath(); c.arc(0, 0, q * w / 2, 0, TAU); c.stroke(); } for (let i = 0; i < 32; i++) { const a = i * TAU / 32; c.save(); c.rotate(a); c.fillStyle = k; c.beginPath(); c.moveTo(-13, -.87 * w / 2); c.lineTo(0, -.91 * w / 2); c.lineTo(13, -.87 * w / 2); c.lineTo(0, -.83 * w / 2); c.fill(); c.restore(); } c.fillStyle = o; for (let i = 0; i < 16; i++) { c.save(); c.rotate(i * TAU / 16); c.beginPath(); c.moveTo(-34, -.5 * w / 2); c.quadraticCurveTo(-20, -.66 * w / 2, 0, -.735 * w / 2); c.quadraticCurveTo(20, -.66 * w / 2, 34, -.5 * w / 2); c.fill(); c.restore(); } emblema(c, 0, 0, 205, o, '#cdb79f'); c.globalAlpha = 1; c.globalCompositeOperation = 'destination-out'; const r2 = dado(5); for (let i = 0; i < 620; i++) { c.fillStyle = `rgba(0,0,0,${.12 + .4 * r2()})`; c.beginPath(); c.arc((r2() - .5) * w, (r2() - .5) * w, 2 + 13 * r2() ** 3, 0, TAU); c.fill(); } }); const m = new THREE.Mesh(new THREE.CircleGeometry(3.0, 64).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })); m.position.set(CHEFE_X, .008, .15); m.scale.set(1.3, 1, .84); m.receiveShadow = true; raiz.add(m); }
  // vulcão no horizonte do templo
  const vulcao = new THREE.Mesh(new THREE.PlaneGeometry(64, 45), new THREE.MeshBasicMaterial({ fog: false, ...PINTADO, map: pintura(1024, 720, (c, W, H) => {
    const R = (x, y, r, k, a) => { const q = c.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, k + a + ')'); q.addColorStop(1, k + '0)'); c.fillStyle = q; c.fillRect(x - r, y - r, r * 2, r * 2); }, cx = W * .5, cy = H * .4, d = dado(4);
    R(cx, cy, 300, 'rgba(255,120,50,', .55); R(cx, cy, 150, 'rgba(255,200,110,', .75);
    for (let i = 0; i < 46; i++) { const u = i / 45, x = cx + 26 * Math.sin(u * 7) + 190 * u ** 1.6 + (d() - .5) * 60 * u, y = cy - 8 - 225 * u, r = 26 + 62 * u; R(x, y, r, 'rgba(58,22,52,', .46 * (1 - u * .85)); R(x - r * .3, y + r * .35, r * .6, 'rgba(255,120,70,', .22 * (1 - u) ** 1.5); }
    const g = c.createLinearGradient(0, cy, 0, H); g.addColorStop(0, 'rgba(52,18,46,1)'); g.addColorStop(.45, 'rgba(84,32,62,1)'); g.addColorStop(.8, 'rgba(140,58,74,.75)'); g.addColorStop(1, 'rgba(180,84,80,0)'); c.fillStyle = g; c.beginPath(); c.moveTo(0, H); c.bezierCurveTo(W * .2, H * .93, W * .34, H * .68, W * .425, cy + 6); c.lineTo(W * .45, cy + 16); c.lineTo(W * .485, cy + 7); c.lineTo(W * .53, cy + 15); c.lineTo(W * .575, cy + 3); c.bezierCurveTo(W * .65, H * .68, W * .8, H * .93, W, H); c.closePath(); c.fill();
    c.save(); c.clip(); const l = c.createLinearGradient(W * .3, 0, W * .72, 0); l.addColorStop(0, 'rgba(255,140,90,.34)'); l.addColorStop(.42, 'rgba(255,120,80,.06)'); l.addColorStop(1, 'rgba(16,4,26,.5)'); c.fillStyle = l; c.fillRect(0, 0, W, H); for (let i = 0; i < 26; i++) { const x = W * (.3 + .4 * d()), y = cy + 40 + 230 * d(); c.fillStyle = i % 2 ? 'rgba(20,6,26,.2)' : 'rgba(255,150,100,.09)'; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 16 + 20 * d(), y + 50); c.lineTo(x + (x > cx ? 34 : -34), y + 120); c.lineTo(x - 12, y + 60); c.fill(); } c.restore();
    c.lineJoin = c.lineCap = 'round'; const rios = [[[.455, .43], [.452, .5], [.43, .57], [.437, .65], [.4, .74], [.375, .82]], [[.505, .425], [.51, .49], [.498, .56], [.52, .62], [.515, .7]], [[.556, .42], [.565, .5], [.592, .57], [.588, .64], [.63, .73]]];
    for (const [k, w] of [['rgba(255,80,30,.35)', 24], ['rgba(255,96,34,.95)', 10], ['#ffd27a', 4]]) { c.strokeStyle = k; for (const p of rios) { for (let i = 1; i < p.length; i++) { c.lineWidth = w * (1 - .13 * i); c.beginPath(); c.moveTo(p[i - 1][0] * W, p[i - 1][1] * H); c.lineTo(p[i][0] * W, p[i][1] * H); c.stroke(); } } }
    c.fillStyle = '#ffb45a'; c.beginPath(); c.moveTo(W * .425, cy + 6); c.lineTo(W * .45, cy + 16); c.lineTo(W * .485, cy + 7); c.lineTo(W * .53, cy + 15); c.lineTo(W * .575, cy + 3); c.lineTo(W * .55, cy - 5); c.lineTo(W * .45, cy - 3); c.fill();
  }) })); vulcao.position.set(0, 12.6, -74); vulcao.renderOrder = 1.25; longe.add(vulcao);

  /* ---------- raios de luz e folhas no ar ---------- */
  const uR = feixes(raiz, Array.from({ length: 34 }, (_, i) => { const x = i < 24 ? -10 + i * 2.7 + r() : 72 + (i - 24) * 2.5; return [x, 3.4, -2.4 - 4.4 * r(), -.5 - .08 * r(), .6 + 1.3 * r(), 10.5]; }));
  const uF = folhasNoAr(raiz, r, leve ? 46 : 90);
  const uB = centelhas(raiz, r, uF.centro);


  const aux = new THREE.Color(), aux2 = new THREE.Color(); let ultimo = null, kVeu = 0;
  function ar(x) {
    let i = 0; while (i < NUM.length - 1 && x > NUM[i + 1].x) i++; const A = NUM[i], B = NUM[Math.min(i + 1, NUM.length - 1)], k = A === B ? 0 : suave(A.x, B.x, x);
    uCeu.alto.value = lerpA(A.ceu[0], B.ceu[0], k); uCeu.meio.value = lerpA(A.ceu[1], B.ceu[1], k); uCeu.baixo.value = lerpA(A.ceu[2], B.ceu[2], k); uCeu.brilho.value = lerpA(A.brilho, B.brilho, k); uCeu.disco.value.set(...lerpA(A.disco, B.disco, k));
    neblina.color.copy(A.neblina).lerp(B.neblina, k); neblina.far = mix(A.longe, B.longe, k); sol.color.copy(A.sol).lerp(B.sol, k); contra.color.copy(A.contra).lerp(B.contra, k); hemi.color.copy(A.hemi[0]).lerp(B.hemi[0], k); hemi.groundColor.copy(A.hemi[1]).lerp(B.hemi[1], k);
    sol.intensity = mix(A.solF, B.solF, k); contra.intensity = mix(A.contraF, B.contraF, k); hemi.intensity = mix(A.hemiF, B.hemiF, k); serras.forEach((s, j) => { s.m.material.color.copy(A.serra[j]).lerp(B.serra[j], k); s.m.material.opacity = j < 2 ? 1 - suave(88, 97, x) : 1; s.m.visible = s.m.material.opacity > .01; }); aux.copy(A.floresta).lerp(B.floresta, k); fundos.forEach(([m, o]) => { m.color.copy(aux).lerp(aux2.copy(neblina.color), o === -12 ? .2 : .06); m.userData.cor = m.color.clone(); }); kVeu = -1;
    uF.ca.value = lerpA(A.folha[0], B.folha[0], k); uF.cb.value = lerpA(A.folha[1], B.folha[1], k); uR.cor.value = uCeu.brilho.value; uR.forca.value = .3 * (1 - suave(48, 56, x)) + .26 * suave(70, 78, x) * (1 - suave(90, 97, x)); uChao.sombreado.value = 1 - .75 * suave(48, 56, x) + .6 * suave(70, 77, x) - .62 * suave(90, 96, x); uB.forca.value = suave(86, 99, x);
    vulcao.material.opacity = suave(88, 101, x); vulcao.visible = vulcao.material.opacity > .01; const c = neblina.color.clone().convertLinearToSRGB(); uN.value = [c.r, c.g, c.b]; uAgua.ceuC.value = uCeu.meio.value;
  }
  return {
    raiz, sol, contra, hemi, neblina, fogos, mapa: MAPA,
    desmonta: B.desmonta, destaca: B.destaca,
    /** x = onde a luz é medida; camera = câmera do jogo */
    atualizar(dt, x, camera, alvo) {
      TEMPO.value += dt; if (ultimo === null || Math.abs(x - ultimo) > .02) { ar(x); ultimo = x; } const cx = camera.position.x; longe.position.set(cx, 0, 0); serras.forEach(s => { s.t.offset.x = cx * (1 - s.par) / s.l; }); vulcao.position.x = (CHEFE_X - cx) * .5 + 20;
      uF.centro.value.set(alvo.x, 3.4, -1.6); sol.target.position.set(alvo.x, 0, alvo.z * .3 - .6); sol.position.set(alvo.x + 5.2, 9.0, 5.8); contra.target.position.set(alvo.x, .8, 0); contra.position.set(alvo.x - 5.4, 3.0, -5);
    },
    veu(k, c = '#06140f') { B.veu(k, c); if (k !== kVeu) { kVeu = k; frente.forEach(m => m.color.copy(m.userData.cor).multiplyScalar(1 - k * .94)); } },
  };
}
