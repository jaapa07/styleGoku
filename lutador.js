// O lutador: baixa o modelo e os movimentos, toca um de cada vez e entrega a pose aos ossos. O que é vivo no corpo está em corpo.js.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { limite } from './util.js';
import { Vivo } from './corpo.js';

const carregador = new GLTFLoader();
carregador.register(p => { p.textureLoader = new THREE.TextureLoader(p.options.manager); return { name: 'texturas_por_imagem' }; });   // a página não pode usar fetch em blob:
/** Os modelos ficam em .glb.json: uma lista de pedaços do GLB em base64, um por linha. É um tipo de arquivo que a hospedagem entrega a qualquer visitante. */
const deBase64 = Uint8Array.fromBase64 ? s => Uint8Array.fromBase64(s) : s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
export async function baixar(url, conta = () => {}) {
  const r = await fetch(url); if (!r.ok) throw new Error('Não deu para baixar ' + url + ' (' + r.status + ').');
  const partes = []; let n = 0, resto = ''; const linha = s => { const i = s.indexOf('"'); if (i < 0) return; const p = deBase64(s.slice(i + 1, s.lastIndexOf('"'))); partes.push(p); n += p.length; conta(n); };
  if (r.body) { const leitor = r.body.getReader(), texto = new TextDecoder(); for (;;) { const { done, value } = await leitor.read(); if (done) break; const l = (resto + texto.decode(value, { stream: true })).split('\n'); resto = l.pop(); l.forEach(linha); } linha(resto); }
  else (await r.text()).split('\n').forEach(linha);
  const o = new Uint8Array(n); let i = 0; for (const p of partes) { o.set(p, i); i += p.length; } return o;
}
export const abrir = bytes => carregador.parseAsync(bytes.buffer, '');

/** luz de contorno, clarão ao levar golpe e desmanche na derrota, por cima do material original */
function vestir(m, u) {
  m.envMapIntensity = 1; m.roughness = Math.max(m.roughness, .5);
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u); s.vertexShader = 'varying vec3 vL;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vL=position;');
    s.fragmentShader = `varying vec3 vL; uniform float clarao,some,brilho,ouro,gelo,sombra; uniform vec3 corClarao,contorno,fogo,somA,somB,somC;
      float q21(vec3 p){p=fract(p*vec3(123.34,456.21,317.7));p+=dot(p,p.yzx+45.32);return fract((p.x+p.y)*p.z);} float qn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(q21(i),q21(i+vec3(1,0,0)),f.x),mix(q21(i+vec3(0,1,0)),q21(i+vec3(1,1,0)),f.x),f.y),mix(mix(q21(i+vec3(0,0,1)),q21(i+vec3(1,0,1)),f.x),mix(q21(i+vec3(0,1,1)),q21(i+vec3(1,1,1)),f.x),f.y),f.z);}\n` + s.fragmentShader
      .replace('#include <color_fragment>', '#include <color_fragment>\n float dq=0.; if(some>0.){ dq=qn(vL*9.)*.65+qn(vL*23.)*.35-some*1.25+.12; if(dq<0.) discard; }\n if(ouro>0.){ float lu=dot(diffuseColor.rgb,vec3(.3,.55,.15)); diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.62,.25,.025),vec3(1.,.74,.2),smoothstep(.0,.42,lu)),ouro); }\n if(sombra>0.){ float lu=dot(diffuseColor.rgb,vec3(.3,.55,.15)); diffuseColor.rgb=mix(diffuseColor.rgb,mix(somA,somB,smoothstep(.02,.5,lu))+somC*smoothstep(.62,.9,lu),sombra); }\n if(gelo>0.){ float lu=dot(diffuseColor.rgb,vec3(.3,.55,.15)); diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.05,.24,.5),vec3(.78,.95,1.),smoothstep(.0,.55,lu)),gelo*.86); }')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor=mix(mix(roughnessFactor,.34,ouro),.16,gelo);').replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n metalnessFactor=mix(metalnessFactor,.62,ouro);')
      .replace('#include <opaque_fragment>', `float fr=pow(1.-clamp(dot(normalize(vNormal),normalize(vViewPosition)),0.,1.),2.6); vec3 vS=normalize((viewMatrix*vec4(-.35,.75,-.6,0.)).xyz);
        outgoingLight+=diffuseColor.rgb*.10+contorno*fr*(.35+.95*clamp(dot(normalize(vNormal),vS)*1.3+.25,0.,1.))+fogo*brilho*(.25+fr*1.6)*(1.-.45*ouro)+contorno*sombra*fr*1.5+vec3(.35,.75,1.)*gelo*(.08+fr*.9); if(some>0.) outgoingLight+=fogo*smoothstep(.16,.0,dq)*5.;
        outgoingLight=outgoingLight*(1.+.95*clarao)+corClarao*.46*clarao;\n#include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'lutador'; m.needsUpdate = true;
}

/** as três cores de quem vira sombra: funda, meia e viva */
const VIOLETA = [[.012, .006, .03], [.2, .09, .42], [.55, .3, .9]];
const Q = 60;                                                          // quadros por segundo das trilhas
export class Lutador {
  /** espelha = true: o corpo fica ao contrário, para o peito aparecer quando ele olha para a esquerda */
  constructor(glb, { espelha = false, alto = 1.78, cores = ['#ffffff', '#8df04a', '#138a45'], contorno = '#ffffff', sombra = false, tinta = VIOLETA } = {}) {
    const corpo = this.corpo = glb.scene; this.espelha = espelha; this.lado = espelha ? -1 : 1; this.cores = cores;
    this.u = { clarao: { value: 0 }, some: { value: 0 }, brilho: { value: 0 }, ouro: { value: 0 }, gelo: { value: 0 }, sombra: { value: sombra ? 1 : 0 }, corClarao: { value: new THREE.Color('#ffffff').multiplyScalar(.5) }, contorno: { value: new THREE.Color(contorno).multiplyScalar(.55) }, fogo: { value: new THREE.Color(cores[1]) }, ...Object.fromEntries(['somA', 'somB', 'somC'].map((k, i) => [k, { value: tinta[i] }])) };
    const ossos = this.ossos = {}, malhas = []; corpo.traverse(o => { if (o.isBone) ossos[o.name] = o; if (o.isMesh) malhas.push(o); });
    for (const o of malhas) { o.castShadow = o.receiveShadow = true; o.frustumCulled = false; [o.material].flat().forEach(m => vestir(m, this.u)); }
    corpo.updateMatrixWorld(true); const cx = new THREE.Box3().setFromObject(corpo, true), k = this.k = alto / (cx.max.y - cx.min.y);
    this.grupo = new THREE.Group(); this.grupo.renderOrder = 6; this.interno = new THREE.Group(); this.interno.scale.set(espelha ? -k : k, k, k); this.interno.add(corpo); this.grupo.add(this.interno); this.grupo.traverse(o => { if (o.isGroup) o.renderOrder = 6; });   // o véu do poder entra antes dos lutadores
    // trilhas: um vetor por osso, amostrado a cada 1/60 s
    this.nomes = []; const id = new Map(); this.clipes = {}; this.ev = {};
    for (const c of glb.animations) for (const t of c.tracks) if (t.name.endsWith('.quaternion')) { const n = t.name.slice(0, -11); if (!id.has(n) && ossos[n]) { id.set(n, this.nomes.length); this.nomes.push(n); } }
    const n = this.nomes.length; this.lista = this.nomes.map(x => ossos[x]); this.repouso = new Float32Array(n * 4); this.lista.forEach((o, i) => o.quaternion.toArray(this.repouso, i * 4)); this.quadril = null;
    for (const c of glb.animations) {
      const T = Math.round(c.duration * Q) + 1, r = new Float32Array(T * n * 4), p = new Float32Array(T * 3); let temP = false;
      for (let f = 0; f < T; f++) r.set(this.repouso, f * n * 4);
      for (const t of c.tracks) {
        const v = t.values, K = t.times.length, [no, prop] = [t.name.slice(0, t.name.lastIndexOf('.')), t.name.slice(t.name.lastIndexOf('.') + 1)], w = prop === 'quaternion' ? 4 : 3;
        if (prop === 'quaternion' && !id.has(no) || prop === 'scale') continue; if (prop === 'position') { this.quadril ??= ossos[no]; if (ossos[no] !== this.quadril) continue; temP = true; }
        for (let f = 0; f < T; f++) { let a = 0, b = 0, u = 0; if (K > 1) { const s = f / Q; let i = Math.min(K - 2, Math.round(s * Q * (K - 1) / (T - 1))); while (i > 0 && t.times[i] > s + 1e-5) i--; while (i < K - 2 && t.times[i + 1] < s - 1e-5) i++; a = i; b = i + 1; u = limite((s - t.times[i]) / (t.times[i + 1] - t.times[i])); } const o = prop === 'quaternion' ? r : p, d = prop === 'quaternion' ? (f * n + id.get(no)) * 4 : f * 3; let sinal = 1; if (w === 4) { let s = 0; for (let j = 0; j < 4; j++) s += v[a * 4 + j] * v[b * 4 + j]; if (s < 0) sinal = -1; } for (let j = 0; j < w; j++) o[d + j] = v[a * w + j] * (1 - u) + sinal * v[b * w + j] * u; }
      }
      if (!temP && this.quadril) for (let f = 0; f < T; f++) this.quadril.position.toArray(p, f * 3);
      this.clipes[c.name] = { nome: c.name, T, dura: c.duration, r, p }; this.ev[c.name] = c.userData || {};
    }
    this.pose = new Float32Array(n * 4); this.pos = new Float32Array(3); this.mov = 'idle'; this.t = 0; this.dt = 0; this.ritmo = 1; this.volta = true; this.clarao = 0; this.treme = 0; this.golpe = {}; this.xs = []; this.vivo = new Vivo(this);
    this.le('idle', 0, this.pose, this.pos); this.escreve(); this.medir();
  }
  /** acrescenta os movimentos gravados de gente de verdade: giros em números inteiros, 60 por segundo */
  junta(j) {
    const n = this.nomes.length, V = this.vivo, le = s => new Int16Array(deBase64(s).buffer), ix = j.ossos.map(x => this.nomes.indexOf(x)), nb = ix.length;
    for (const [k, m] of Object.entries(j.mov)) {
      const R = le(m.r), P = le(m.p), r = new Float32Array(m.n * n * 4), p = new Float32Array(m.n * 3); for (let i = 0; i < p.length; i++) p[i] = P[i] / 16384;
      for (let f = 0; f < m.n; f++) { r.set(this.repouso, f * n * 4); for (let b = 0; b < nb; b++) if (ix[b] >= 0) for (let c = 0, a = (f * n + ix[b]) * 4, d = (f * nb + b) * 4; c < 4; c++) r[a + c] = R[d + c] / 32767; V.metades(r, f * n * 4); }
      this.clipes[k] = { nome: k, T: m.n, dura: (m.n - 1) / Q, r, p }; this.ev[k] = m.ex; if (m.ex.golpes?.length) this.medirGolpe(k);
    } return this;
  }
  tem(m) { return m in this.clipes; }
  dura(m) { return this.clipes[m].dura; }
  le(m, t, pose, pos) {
    const c = this.clipes[m], x = limite(t * Q, 0, c.T - 1), i = Math.min(c.T - 2, Math.floor(x)), u = x - i, n = this.nomes.length * 4, a = i * n, b = a + n, r = c.r;
    for (let k = 0; k < n; k += 4) { let d = r[a + k] * r[b + k] + r[a + k + 1] * r[b + k + 1] + r[a + k + 2] * r[b + k + 2] + r[a + k + 3] * r[b + k + 3]; const s = d < 0 ? -u : u, w = 1 - u; pose[k] = r[a + k] * w + r[b + k] * s; pose[k + 1] = r[a + k + 1] * w + r[b + k + 1] * s; pose[k + 2] = r[a + k + 2] * w + r[b + k + 2] * s; pose[k + 3] = r[a + k + 3] * w + r[b + k + 3] * s; }
    for (let j = 0; j < 3; j++) pos[j] = c.p[i * 3 + j] * (1 - u) + c.p[i * 3 + 3 + j] * u;
  }
  /** começa um movimento. mescla = segundos para sair da pose em que ele está agora */
  toca(m, { de = 0, ritmo = 1, volta = false, mescla = .1 } = {}) { this.mov = m; this.t = de; this.ritmo = ritmo; this.volta = volta; this.vivo.emenda(mescla, m, de, ritmo); }
  /** entra em um ciclo pela parte dele que mais parece com a pose de agora */
  segue(m, { ritmo = 1, mescla = .2 } = {}) { this.toca(m, { de: this.vivo.parecida(m), ritmo, volta: true, mescla }); }
  passo(dt) {
    const d = this.dura(this.mov); this.dt += dt; this.t += dt * this.ritmo; if (this.volta) this.t = ((this.t % d) + d) % d; else this.t = limite(this.t, 0, d); this.clarao = Math.max(0, this.clarao - dt * 7.5); this.treme = Math.max(0, this.treme - dt * 5);
  }
  /** lado = 1 olhando para a direita, -1 para a esquerda: espelha o corpo para o peito ficar para a câmera */
  vira(lado) { if (lado === this.lado) return; this.lado = lado; this.interno.scale.x = lado * this.k; for (const p of this.xs) p.x = -p.x; this.vivo.vira(this.mov, this.t, this.ritmo); }
  get acabou() { return !this.volta && (this.ritmo < 0 ? this.t <= 1e-4 : this.t >= this.dura(this.mov) - 1e-4); }
  /** calcula a pose deste instante e entrega aos ossos. mundo = { x, y, z, ang, alvo, cansa }: com ele, o corpo reage ao que acontece em volta */
  aplica(mundo) {
    const dt = this.dt; this.dt = 0; this.le(this.mov, this.t, this.pose, this.pos); this.vivo.suaviza(this.pose, this.pos, dt); if (mundo) this.vivo.soma(this.pose, this.pos, dt, mundo);
    this.escreve(); this.u.clarao.value = this.clarao;
  }
  escreve() { const P = this.pose; this.lista.forEach((o, i) => o.quaternion.fromArray(P, i * 4)); if (this.quadril) this.quadril.position.fromArray(this.pos); }
  onde(nome, o = new THREE.Vector3()) { return o.setFromMatrixPosition((this.ossos[nome] || this.quadril).matrixWorld); }

  /** mede no próprio corpo onde cada golpe acerta e o rastro das mãos e do pé (em metros, de frente para +Z) */
  medir() {
    const g = this.grupo, V = THREE.Vector3; g.position.set(0, 0, 0); g.rotation.set(0, 0, 0);
    const em = (m, t, ...p) => { this.le(m, t, this.pose, this.pos); this.aplicaDireto(); return p.map(n => this.onde(n)); }, trilha = (m, a, b, f) => { const r = { t: [], p: [] }; for (let t = a; t <= b + 1e-6; t += 1 / 180) { r.t.push(t); r.p.push(f(t)); } return r; };
    const A = this.ev.attack, G = A.golpes, S = this.ev.power.solta_poder, e = this.espelha ? -1 : 1;
    this.pontos = (A.pontos_golpes || []).map(p => new V(p[0] * e, p[1], p[2]).multiplyScalar(this.k)); this.origem = new V(this.ev.power.ponto_poder[0] * e, this.ev.power.ponto_poder[1], this.ev.power.ponto_poder[2]).multiplyScalar(this.k);
    this.rastros = { hand_l: trilha('attack', G[0] - .1, G[0] + .02, t => em('attack', t, 'hand_l')[0]), hand_r: trilha('attack', G[1] - .12, G[1] + .02, t => em('attack', t, 'hand_r')[0]), foot_r: trilha('attack', G[2] - .19, G[2] + .12, t => em('attack', t, 'foot_r')[0]), joelho: trilha('attack', G[2] - .19, G[2] + .12, t => em('attack', t, 'calf_r' in this.ossos ? 'calf_r' : 'foot_r')[0]), maos: trilha('power', S - .16, S + .01, t => { const [a, b] = em('power', t, 'hand_l', 'hand_r'); return a.add(b).multiplyScalar(.5); }) };
    this.xs.push(...this.pontos, this.origem, ...Object.values(this.rastros).flatMap(r => r.p)); this.le('idle', 0, this.pose, this.pos); this.aplicaDireto();
  }
  /** caminho da mão ou do pé em volta do instante do contato: vira o rastro no ar */
  medirGolpe(m) {
    const V = this.vivo, { X, b } = V, P = this.pose, k = this.k, l = this.lado, T = this.dura(m), g = this.ev[m].golpes; for (const q of g) q.ponto = new THREE.Vector3(q.p[0] * l, q.p[1], q.p[2]).multiplyScalar(k);
    this.golpe[m] = g.map(q => { const s = q.osso.at(-1), pe = !/hand/.test(q.osso), A = b[(pe ? 'cn' : 'an') + s] * 3, B = b[(pe ? 'pp' : 'ma') + s] * 3, C = pe ? b['dd' + s] * 3 : -1, base = { t: [], p: [] }, ponta = { t: [], p: [] }, em = (o, t, x, y, z) => { o.t.push(t); o.p.push(new THREE.Vector3(x * k * l, y * k, z * k)); };
      for (let t = Math.max(0, q.t - .18); t <= Math.min(T, q.t + .1); t += 1 / 150) { this.le(m, t, P, this.pos); V.fk(P, this.pos, V.Q, X); em(base, t, X[A], X[A + 1], X[A + 2]); if (C >= 0) em(ponta, t, X[B] * .4 + X[C] * .6, X[B + 1] * .4 + X[C + 1] * .6, X[B + 2] * .4 + X[C + 2] * .6); else em(ponta, t, X[B] * 1.25 - X[A] * .25, X[B + 1] * 1.25 - X[A + 1] * .25, X[B + 2] * 1.25 - X[A + 2] * .25); } this.xs.push(q.ponto, ...base.p, ...ponta.p); return { pe, base, ponta }; });
  }
  /** onde o golpe acerta, no corpo de frente para +Z */
  ponto(m, i = 0) { return this.ev[m].golpes[i].ponto; }
  /** velocidade natural da passada, em metros por segundo */
  passada(m) { const e = this.ev[m], z = e.raiz?.at(-1) ?? 0, x = e.lado?.at(-1) ?? 0; return Math.hypot(x, z) * this.k / this.dura(m) || 1; }
  /** o passo de lado vai para a esquerda do corpo (1) ou para a direita (-1)? */
  sentido(m) { return Math.sign(this.ev[m].lado?.at(-1) ?? 1) * this.lado; }
  /** quanto o corpo da gravação já tinha andado para a frente no instante t, em metros */
  andado(m, t) { const r = this.ev[m].raiz; if (!r) return 0; const x = limite(t * Q, 0, r.length - 1), i = Math.min(r.length - 2, Math.floor(x)); return (r[i] + (r[i + 1] - r[i]) * (x - i)) * this.k; }
  aplicaDireto() { const P = this.pose, n = this.nomes.length * 4; for (let k = 0; k < n; k += 4) { const l = 1 / Math.hypot(P[k], P[k + 1], P[k + 2], P[k + 3]); P[k] *= l; P[k + 1] *= l; P[k + 2] *= l; P[k + 3] *= l; } this.escreve(); this.grupo.updateMatrixWorld(true); }
}
