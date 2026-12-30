// Efeitos: faíscas, fumaça, rastros, escudo e os cinco poderes. Tudo é desenhado a partir do tempo, sem guardar partículas.
import * as THREE from 'three';
import { TAU, limite, suave, sorte, solta, pula } from './util.js';

const V3 = THREE.Vector3;
export const v = (x = 0, y = 0, z = 0) => new V3(x, y, z);
export const rgb = h => { const c = new THREE.Color(h).convertLinearToSRGB(); return [c.r, c.g, c.b]; };
export const direcao = (i, o = v()) => { const a = sorte(i) * TAU, y = sorte(i + .37) * 2 - 1, r = Math.sqrt(1 - y * y); return o.set(Math.cos(a) * r, y, Math.sin(a) * r); };

export const RUIDO = `
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*vn(p);p=p*2.03+17.;a*=.5;}return s;}`;
const SOMA = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendEquation: THREE.AddEquation, side: THREE.DoubleSide, toneMapped: false };

/* ---------- quatro "pincéis": a cada quadro, zera() e depois poe() quantas vezes quiser ---------- */
class Pincel {
  constructor(cena, n, campos, material, ordem) {
    const q = new THREE.PlaneGeometry(1, 1), g = this.g = new THREE.InstancedBufferGeometry();
    g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv);
    this.a = Object.entries(campos).map(([nome, k]) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(n * k), k).setUsage(THREE.DynamicDrawUsage); g.setAttribute(nome, a); return a; });
    this.n = n; this.c = 0;
    this.m = new THREE.Mesh(g, new THREE.ShaderMaterial({ ...SOMA, ...material })); this.m.frustumCulled = false; this.m.renderOrder = ordem; cena.add(this.m);
  }
  zera() { this.c = 0; }
  grava(...valores) { if (this.c >= this.n) return; valores.forEach((x, i) => this.a[i].array.set(x, this.c * this.a[i].itemSize)); this.c++; }
  fim() { this.g.instanceCount = this.c; this.m.visible = this.c > 0; if (this.c) for (const a of this.a) a.needsUpdate = true; }
}

export const HALO = 0, ESTRELA = 1, ANEL = 2, RAIOS = 3;
let folhaDeCarimbos = null;
function carimbos() {
  if (folhaDeCarimbos) return folhaDeCarimbos;
  // vermelho = forma, verde = calor (onde a cor vira branco)
  const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, 512, 512);
  const em = (i, j, f) => { x.save(); x.translate(128 + i * 256, 128 + j * 256); x.beginPath(); x.rect(-128, -128, 256, 256); x.clip(); f(); x.restore(); };
  const grade = (ps, r = 126) => { const g = x.createRadialGradient(0, 0, 0, 0, 0, r); for (const [p, a, b] of ps) g.addColorStop(p, `rgb(${255 * a},${255 * b},0)`); return g; };
  const tudo = ps => { x.fillStyle = grade(ps); x.fillRect(-128, -128, 256, 256); };
  em(0, 0, () => tudo([[0, 1, .9], [.12, .8, .45], [.3, .38, .08], [.55, .12, 0], [.8, .03, 0], [1, 0, 0]]));
  em(1, 0, () => { tudo([[0, .8, .4], [.3, .3, 0], [.62, 0, 0], [1, 0, 0]]); x.fillStyle = grade([[0, 1, 1], [.26, 1, .95], [.5, 1, .25], [.75, 1, 0], [1, 1, 0]]); x.beginPath(); for (let i = 0; i < 22; i++) { const a = i * TAU / 22, r = i % 2 ? 26 + 12 * sorte(i) : 62 + 60 * sorte(i * 3 + 1); x[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } x.fill(); });
  em(0, 1, () => tudo([[0, 0, 0], [.66, 0, 0], [.78, .2, 0], [.86, 1, .75], [.9, .9, .35], [.94, .3, 0], [1, 0, 0]]));
  em(1, 1, () => { x.globalCompositeOperation = 'lighter'; for (let i = 0; i < 26; i++) { const a = i * TAU / 26 + sorte(i) * .12, l = .025 + .05 * sorte(i * 2), r = 70 + 56 * sorte(i * 5); x.fillStyle = grade([[0, .9, .6], [.4, .5, .1], [1, 0, 0]], r); x.beginPath(); x.moveTo(0, 0); x.arc(0, 0, r, a - l, a + l); x.fill(); } });
  const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return folhaDeCarimbos = t;
}
const ALTURA = 'dot(viewMatrix[1].xyz, m.xyz - viewMatrix[3].xyz)';       // altura do ponto acima do chão, para a figura sumir sem corte
class Quadros extends Pincel {
  constructor(cena, n) {
    super(cena, n, { lugar: 3, dado: 4, cor: 4 }, {
      uniforms: { mapa: { value: carimbos() } },
      vertexShader: `attribute vec3 lugar; attribute vec4 dado, cor; varying vec2 vUv; varying vec4 vC; varying float vY,vK;
        void main(){ float tipo=mod(dado.z,10.); float c=cos(dado.y),s=sin(dado.y); vec2 q=position.xy*dado.x; q=vec2(c*q.x-s*q.y,s*q.x+c*q.y);
          vec4 m=dado.z>9.5?modelViewMatrix*vec4(lugar+vec3(q.x,0.,q.y),1.):modelViewMatrix*vec4(lugar,1.)+vec4(q,0.,0.);
          vUv=(uv+vec2(mod(tipo,2.),1.-floor(tipo/2.)))*.5; vC=cor; vY=dado.z>9.5?1.:${ALTURA}/(.08+.1*dado.x); vK=tipo<.5?.3:tipo<1.5?.9:tipo<2.5?.6:.3; gl_Position=projectionMatrix*m; }`,
      fragmentShader: `uniform sampler2D mapa; varying vec2 vUv; varying vec4 vC; varying float vY,vK;
        void main(){ vec4 t=texture2D(mapa,vUv); float a=t.r*vC.a*smoothstep(0.,1.,vY); gl_FragColor=vec4(mix(vC.rgb,vec3(1.),t.g*.9)*a,a*vK); }`,
    }, 18);
  }
  /** tipo + 10 deita a figura no chão */
  poe(p, tam, cor, alfa, tipo = HALO, giro = 0) { if (alfa > .003 && tam > 0) this.grava([p.x, p.y, p.z], [tam, giro, tipo, 0], [...cor, Math.min(alfa, 1)]); }
}
class Riscos extends Pincel {
  constructor(cena, n) {
    super(cena, n, { de: 3, ate: 3, dado: 2, cor: 3 }, {
      vertexShader: `attribute vec3 de, ate, cor; attribute vec2 dado; varying vec2 vUv; varying float vA; varying vec3 vC;
        void main(){ vec4 a=modelViewMatrix*vec4(de,1.),b=modelViewMatrix*vec4(ate,1.); vec2 u=normalize(b.xy-a.xy+vec2(1e-5)); vec4 m=mix(a,b,position.y+.5); m.xy+=vec2(-u.y,u.x)*position.x*dado.x+u*(position.y)*dado.x; vUv=uv; vA=dado.y; vC=cor; gl_Position=projectionMatrix*m; }`,
      fragmentShader: `varying vec2 vUv; varying float vA; varying vec3 vC; void main(){ float w=1.-abs(vUv.x*2.-1.),l=vUv.y; float a=w*sqrt(l)*vA; gl_FragColor=vec4(mix(vC,vec3(1.),w*w*l*.9)*a*1.3,a*.4); }`,
    }, 17);
  }
  poe(a, b, larg, cor, alfa) { if (alfa > .003) this.grava([a.x, a.y, a.z], [b.x, b.y, b.z], [larg, alfa], cor); }
}
class Fumos extends Pincel {
  constructor(cena, n) {
    super(cena, n, { lugar: 3, dado: 4, tinta: 2 }, {
      uniforms: { pal: { value: Array.from({ length: 27 }, () => v(1, 1, 1)) }, cheio: { value: [0, 0, 0, 0, 0, 0, 0, 0, 0] }, claro: { value: v(1, 1, 1) } },
      vertexShader: `attribute vec3 lugar; attribute vec4 dado; attribute vec2 tinta; uniform vec3 pal[27]; uniform float cheio[9]; uniform vec3 claro; varying vec2 vUv; varying vec2 vI; varying vec3 vA,vB,vC; varying float vF,vK,vY;
        void main(){ int k=int(tinta.x+.5); vec3 l=k==1?claro:vec3(1.); vA=pal[k*3]*l; vB=pal[k*3+1]*l; vC=pal[k*3+2]*l; vF=cheio[k]; vK=tinta.y; vUv=uv; vI=dado.yz; vec4 m=modelViewMatrix*vec4(lugar,1.); float c=cos(dado.w),s=sin(dado.w); vec2 q=position.xy*dado.x; m.xy+=vec2(c*q.x-s*q.y,s*q.x+c*q.y); vY=${ALTURA}/.14+.12; gl_Position=projectionMatrix*m; }`,
      fragmentShader: RUIDO + `varying vec2 vUv; varying vec2 vI; varying vec3 vA,vB,vC; varying float vF,vK,vY;
        void main(){ float d=length(vUv*2.-1.); if(d>1.) discard; float n=fbm(vUv*2.4+vI.y*37.+vec2(0.,-vI.x*1.1)); float a=smoothstep(1.,.3,d+(n-.5)*1.15); a*=smoothstep(vI.x*1.05-.28,vI.x*1.05+.12,n+(1.-d)*.42)*smoothstep(0.,.07,vI.x)*smoothstep(1.,.75,vI.x)*vK*smoothstep(0.,1.,vY);
          float q=vI.x+d*.3-(n-.5)*.35; vec3 c=mix(vA,vB,smoothstep(.05,.42,q)); c=mix(c,vC,smoothstep(.42,.95,q)); gl_FragColor=vec4(c*a,a*vF); }`,
    }, 16);
  }
  /** idade de 0 (nasce) a 1 (some); paleta: veja PALETAS */
  poe(x, y, z, tam, idade, semente, paleta = 0, alfa = 1) { if (idade > 0 && idade < 1) this.grava([x, y, z], [tam, idade, sorte(semente), sorte(semente + .5) * TAU + idade * (sorte(semente + .2) - .5) * 2], [paleta, alfa]); }
  tintas(i, cores, cheio) { const u = this.m.material.uniforms; cores.forEach((c, k) => u.pal.value[i * 3 + k].set(...rgb(c))); u.cheio.value[i] = cheio; }
}
class Fitas {
  constructor(cena, n) {
    this.n = n; const g = this.g = new THREE.BufferGeometry();
    for (const [nome, k] of [['position', 3], ['prox', 3], ['dado', 4], ['cor', 3]]) g.setAttribute(nome, this[nome] = new THREE.BufferAttribute(new Float32Array(n * k), k).setUsage(THREE.DynamicDrawUsage));
    g.setIndex(this.i = new THREE.BufferAttribute(new Uint16Array(n * 3), 1).setUsage(THREE.DynamicDrawUsage));
    this.m = new THREE.Mesh(g, new THREE.ShaderMaterial({ ...SOMA,
      vertexShader: `attribute vec3 prox, cor; attribute vec4 dado; varying float vL,vA,vD; varying vec3 vC; void main(){ vec4 a=modelViewMatrix*vec4(position,1.),b=modelViewMatrix*vec4(prox,1.); vec2 u=normalize(b.xy-a.xy+vec2(1e-6)); a.xy+=vec2(-u.y,u.x)*dado.x*dado.y; vL=dado.x; vA=dado.z; vD=dado.w; vC=cor; gl_Position=projectionMatrix*a; }`,
      fragmentShader: `varying float vL,vA,vD; varying vec3 vC; void main(){ float w=1.-abs(vL); float a=smoothstep(0.,.55,w)*vA; gl_FragColor=vec4(mix(vC,vec3(1.),smoothstep(.45,1.,w)*.85*(1.-vD))*a,a*mix(.45,1.,vD)); }` }));
    this.m.frustumCulled = false; this.m.renderOrder = 17; cena.add(this.m);
  }
  zera() { this.c = 0; this.k = 0; }
  /** larg e alfa são funções de u, de 0 (começo) a 1 (fim); escuro = 1 cobre o fundo em vez de brilhar */
  poe(pontos, larg, cor, alfa, escuro = 0) {
    const n = pontos.length; if (n < 2 || this.c + n * 2 > this.n) return;
    pontos.forEach((p, i) => {
      const q = i < n - 1 ? pontos[i + 1] : p, r = i < n - 1 ? p : pontos[i - 1], u = i / (n - 1), a = alfa(u), l = larg(u);
      for (const s of [-1, 1]) { const c = this.c++; this.position.setXYZ(c, p.x, p.y, p.z); this.prox.setXYZ(c, p.x + q.x - r.x, p.y + q.y - r.y, p.z + q.z - r.z); this.dado.setXYZW(c, s, l, a, escuro); this.cor.setXYZ(c, ...cor); }
      if (i) { const b = this.c - 4; for (const x of [b, b + 1, b + 2, b + 2, b + 1, b + 3]) this.i.setX(this.k++, x); }
    });
  }
  fim() { this.g.setDrawRange(0, this.k); this.m.visible = this.k > 0; if (this.k) for (const a of [this.position, this.prox, this.dado, this.cor, this.i]) a.needsUpdate = true; }
}

const NORMAL = `varying vec3 vN,vV; varying vec2 vUv; varying vec3 vP; void main(){ vUv=uv; vP=position; vec4 m=modelViewMatrix*vec4(position,1.); vN=normalize(normalMatrix*normal); vV=normalize(-m.xyz); gl_Position=projectionMatrix*m; }`;

/** cores das fumaças: 0 poder do lutador, 1 terra, 2 fogo inimigo, 3 névoa, 4 feitiço roxo, 5 palha, 6 folhas, 7 água, 8 brasa escura */
const PALETAS = [[['#f6ffd2', '#8df04a', '#138a45'], .18], [['#d9bd90', '#c3a171', '#a5845a'], .85], [['#fff0b0', '#ff8420', '#c42810'], .4], [['#ffffff', '#eef8fa', '#cfe3ea'], .5], [['#ffd6ff', '#b052f0', '#3c1370'], .5], [['#ffe9a6', '#e2b95a', '#a87a30'], .85], [['#e6f59a', '#8cc43e', '#3f7a2c'], .8], [['#ffffff', '#d2f2ff', '#8fd3ee'], .5], [['#ff9a4a', '#6a2a2a', '#241018'], .85]];
class Conjunto {
  constructor(cena, n) { this.quadros = new Quadros(cena, n[0]); this.riscos = new Riscos(cena, n[1]); this.fumos = new Fumos(cena, n[2]); this.fitas = new Fitas(cena, n[3]); this.todos = [this.quadros, this.riscos, this.fumos, this.fitas]; PALETAS.forEach(([c, k], i) => this.fumos.tintas(i, c, k)); }
  zera() { for (const p of this.todos) p.zera(); } fim() { for (const p of this.todos) p.fim(); }
}

/** cristais de gelo: uma malha só, repetida quantas vezes precisar */
let cristalUnico = null;
function formaDeCristal() {
  if (cristalUnico) return cristalUnico; const hex = new THREE.LatheGeometry([[0, 0], [.5, 0], [.46, .66], [0, 1]].map(p => new THREE.Vector2(...p)), 6).toNonIndexed(); hex.computeVertexNormals();
  const p = hex.attributes.position, c = new Float32Array(p.count * 3), a = new THREE.Color('#2e8fd0'), b = new THREE.Color('#a9e6ff'), z = new THREE.Color('#ffffff'), q = new THREE.Color(); for (let i = 0; i < p.count; i++) { const y = p.getY(i); (y < .66 ? q.copy(a).lerp(b, y / .66) : q.copy(b).lerp(z, (y - .66) / .34)).toArray(c, i * 3); } hex.setAttribute('color', new THREE.BufferAttribute(c, 3)); return cristalUnico = hex;
}
export function moldeDeCristal(n, opacidade = .8) { const m = new THREE.InstancedMesh(formaDeCristal(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .12, metalness: .1, transparent: true, opacity: opacidade, emissive: '#1c7fc4', emissiveIntensity: .3 }), n); m.castShadow = true; m.frustumCulled = false; m.visible = false; m.count = 0; return m; }
/** risco de raio entre dois pontos, desenhado com fitas */
export function fazRaio(fitas, a, b, treme, semente, larg, alfa, cor, n = 15) {
  const d = b.clone().sub(a), l = d.length(); d.normalize(); const e1 = v(d.y, d.z, d.x).cross(d).normalize(), e2 = d.clone().cross(e1), p = []; let x = 0, y = 0;
  for (let i = 0; i <= n; i++) { const u = i / n, env = Math.sin(Math.PI * Math.min(1, u * 1.02)) ** .6; x = x * .45 + (sorte(semente + i * 1.31) - .5) * treme * 2; y = y * .45 + (sorte(semente + i * 2.17 + 9) - .5) * treme * 2; p.push(a.clone().addScaledVector(d, l * u).addScaledVector(e1, x * env).addScaledVector(e2, y * env)); }
  fitas.poe(p, () => larg * 3.4, cor, () => alfa * .32); fitas.poe(p, u => larg * (1.1 - .5 * u), cor, () => alfa); return p;
}

/* ---------- faíscas do mundo: golpes, poeira, nuvens. Cada uma vive por conta própria ---------- */
export function criarFaiscas(cena) {
  const c = new Conjunto(cena, [300, 900, 460, 3000]), { quadros, riscos, fumos, fitas } = c, vivos = [], cadaQuadro = []; let semente = 1;
  c.zera();   // a luta também desenha aqui (bolas de fogo, estrelas): por isso a limpeza vem depois do quadro
  const solte = (dura, f, atraso = 0) => { vivos.push({ x: -atraso, dura, f }); if (vivos.length > 90) vivos.shift(); };
  const F = {
    quadros, riscos, fumos, fitas, solte, sempre: f => cadaQuadro.push(f), get s() { return semente += 7.31; },
    luz: { p: v(), cor: [1, 1, 1], f: 0 },
    /** clarão de golpe. d = para onde o golpe empurra */
    impacto(p, f, cor, d = null, miolo = [1, 1, 1]) {
      p = p.clone(); const s = F.s; solte(.5, x => {
        quadros.poe(p, f * (.55 + 1.3 * solta(x / .08)), cor, 1.15 - suave(.05, .16, x) * 1.15, ESTRELA, s * 1.3 + x); quadros.poe(p, f * 1.9, cor, .85 * (1 - suave(0, .22, x)), HALO); quadros.poe(p, f * (.3 + 1.9 * solta(x / .3)), cor, .8 * (1 - suave(.03, .27, x)), ANEL);
        if (d) for (let i = 0; i < 7; i++) { const a = (i / 6 - .5) * 1.5, q = v(d.x * Math.cos(a) - d.z * Math.sin(a) * .5, Math.sin(a) * .9, d.z * Math.cos(a) + d.x * Math.sin(a) * .4), r = f * (1.1 + .8 * sorte(s + i)); riscos.poe(p.clone().addScaledVector(q, r * solta(x * 3.2 - .28)), p.clone().addScaledVector(q, r * solta(x * 3.2)), .1 * f * (1 - x / .3), cor, 1.3 * (1 - suave(.1, .3, x))); }
        for (let i = 0; i < 22; i++) { const w = direcao(s * 31 + i), r = f * (.6 + 1.15 * sorte(s * 7 + i)); if (d) { w.x += d.x * .7; w.z += d.z * .7; } const a = p.clone().addScaledVector(w, r * solta(x * 2.4 - .1)), b = p.clone().addScaledVector(w, r * solta(x * 2.4)); a.y -= 1.8 * x * x; b.y -= 1.8 * x * x; riscos.poe(a, b, .044 * f * (1 - x / .5), i % 3 ? cor : miolo, 1.2 * (1 - suave(.12, .46, x))); }
      }); if (F.luz.f < 9 * f) { F.luz.p.copy(p); F.luz.cor = cor; F.luz.f = 9 * f; }
    },
    poeira(p, f, n = 9, pal = 1, alfa = .6) { p = p.clone(); const s = F.s; solte(.7, x => { for (let i = 0; i < n; i++) { const a = TAU * (i + sorte(s + i)) / n, r = f * (.1 + .55 * solta(x / .5)); fumos.poe(p.x + Math.cos(a) * r, p.y + .05 + f * .18 * x + .03, p.z + Math.sin(a) * r * .8, f * (.17 + .5 * x), x / .7, s + i, pal, alfa); } }); },
    nuvem(p, f, n = 14, pal = 1, dura = .8, sobe = .5) { p = p.clone(); const s = F.s; solte(dura, x => { for (let i = 0; i < n; i++) { const w = direcao(s + i * 1.7), r = f * (.25 + .75 * solta(x / dura * 1.6)) * (.5 + .5 * sorte(s + i)); fumos.poe(p.x + w.x * r, p.y + w.y * r * .8 + sobe * x, p.z + w.z * r * .7, f * (.55 + .6 * x / dura) * (.7 + .5 * sorte(s + i * 3)), x / dura * (.8 + .2 * sorte(s + i * 5)), s + i, pal, .95); } }); },
    anel(p, r0, r1, dura, cor, alfa = .9, chao = true) { p = p.clone(); solte(dura, x => { const u = x / dura; quadros.poe(p, r0 + (r1 - r0) * solta(u), cor, alfa * (1 - suave(.25, 1, u)), ANEL + (chao ? 10 : 0)); }); },
    brilho(p, tam, dura, cor, alfa = 1, tipo = HALO) { p = p.clone(); const s = F.s; solte(dura, x => quadros.poe(p, tam * (.6 + .4 * solta(x / dura * 3)), cor, alfa * (1 - suave(.2, 1, x / dura)), tipo, s + x * 2)); },
    /** lascas que voam e caem */
    lascas(p, f, n, cor, dura = .8, d = null) { p = p.clone(); const s = F.s, cs = Array.isArray(cor[0]) ? cor : [cor]; solte(dura, x => { for (let i = 0; i < n; i++) { const w = direcao(s * 3 + i), vel = f * (1.4 + 2.6 * sorte(s + i)); w.y = Math.abs(w.y) * .9 + .35; if (d) { w.x += d.x * .8; w.z += d.z * .8; } const pt = t => { const q = p.clone().addScaledVector(w, vel * t); q.y = Math.max(.03, q.y - 5.4 * t * t); return q; }; riscos.poe(pt(Math.max(0, x - .035)), pt(x), .05 * (1 - x / dura) + .012, cs[i % cs.length], 1 - suave(.6, 1, x / dura)); } }); },
    raios(p, r, n, cor, dura = .35, larg = .05) { p = p.clone(); const s = F.s; solte(dura, x => { for (let i = 0; i < n; i++) { const w = direcao(s + i * 2.3), l = r * (.4 + .6 * sorte(s + i)); riscos.poe(p.clone().addScaledVector(w, l * solta(x / dura * 1.3 - .2)), p.clone().addScaledVector(w, l * solta(x / dura * 1.3)), larg * (1 - x / dura), cor, 1.1 * (1 - suave(.3, 1, x / dura))); } }); },
    /** folhas arrancadas do chão */
    folhas(p, n, cores, f = 1) { p = p.clone(); const s = F.s; solte(1.1, x => { for (let i = 0; i < n; i++) { const a = sorte(s + i) * TAU, r = f * (.3 + 1.2 * sorte(s + i * 3)) * solta(x / .8), h = f * (.4 + 1.1 * sorte(s + i * 5)) * Math.sin(Math.PI * limite(x / 1.05)) ** .7, g = a + x * 3, q = v(p.x + Math.cos(g) * r, .04 + h, p.z + Math.sin(g) * r * .7), w = direcao(s + i * 9 + Math.floor(x * 14)); riscos.poe(q, q.clone().addScaledVector(w, .09), .06, cores[i % cores.length], .95 * (1 - suave(.75, 1.1, x))); } }); },
    corta(semente0, a, b, larg, cor, dura = .2) { a = a.clone(); b = b.clone(); solte(dura, x => { const p = []; for (let i = 0; i <= 8; i++) p.push(a.clone().lerp(b, i / 8)); fitas.poe(p, u => larg * Math.sin(Math.PI * u) ** .6 * (1 - x / dura), cor, () => 1 - x / dura); }); },
    /** raio solto no mundo: treme e some. larg em metros */
    raio(a, b, larg, cor, dura = .24, treme = .3, n = 14) { a = a.clone(); b = b.clone(); const s = F.s; solte(dura, x => fazRaio(fitas, a, b, treme, s + Math.floor(x * 30) * 13, larg, 1 - suave(dura * .35, dura, x), cor, n)); if (F.luz.f < 6) { F.luz.p.copy(b); F.luz.cor = cor; F.luz.f = 6; } },
    quadro(dt) { F.luz.f *= Math.pow(.5, dt / .045); for (let i = vivos.length - 1; i >= 0; i--) { const e = vivos[i]; e.x += dt; if (e.x >= e.dura) { vivos.splice(i, 1); continue; } if (e.x >= 0) e.f(e.x, e); } for (const f of cadaQuadro) f(); c.fim(); c.zera(); },
    terra(cs) { fumos.tintas(1, cs, .85); }, limpa() { vivos.length = 0; },
  };
  return F;
}

/* ---------- efeitos presos a um lutador: rastro, carga, escudo e o poder dele ---------- */
export function criarPoder(cena, { cores, marca = '', golpe }) {
  const { quadros, riscos, fumos, fitas, todos: pinceis } = new Conjunto(cena, [180, 420, 300, 3200]);
  const COR = cores.map(rgb);
  const tom = { miolo: { value: v(...COR[0]) }, viva: { value: v(...COR[1]) }, funda: { value: v(...COR[2]) } }, tempo = { value: 0 };
  fumos.tintas(0, cores, marca === 'chama' ? .5 : .18);
  const some = [];                                                    // peças que só aparecem em alguns quadros
  const peca = m => { m.frustumCulled = false; m.visible = false; cena.add(m); some.push(m); return m; };
  /** luz pedida por este lutador; o jogo tem uma lâmpada só e fica com a mais forte */
  const luz = { position: v(), color: { cor: COR[1], setRGB(r, g, b) { this.cor = [r, g, b]; } }, intensity: 0 };

  const bola = peca(new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), new THREE.ShaderMaterial({ ...SOMA, side: THREE.FrontSide,
    uniforms: { ...tom, tempo, escura: { value: 0 }, forca: { value: 1 } }, vertexShader: NORMAL,
    fragmentShader: RUIDO + `uniform vec3 miolo,viva,funda; uniform float tempo,escura,forca; varying vec3 vN,vV,vP;
      void main(){ float f=clamp(dot(normalize(vN),normalize(vV)),0.,1.); float n=fbm(vP.xy*2.1+vP.z*1.3+vec2(tempo*1.3,-tempo*.9)),m=fbm(vP.zy*3.7-vP.x*2.+vec2(-tempo*1.7,tempo)); float q=n*.6+m*.4;
        vec3 clara=mix(viva,miolo,smoothstep(.42,.86,q*.75+f*.5)); clara=mix(funda,clara,smoothstep(.12,.62,f*.75+q*.45)); vec3 breu=mix(funda*.12,funda*.55,smoothstep(.42,.7,q)); breu=mix(breu,viva,pow(1.-f,2.2)*1.25+smoothstep(.66,.74,q)*.35); breu+=miolo*pow(1.-f,6.)*.8;
        float a=smoothstep(.0,.22,f)*forca; gl_FragColor=vec4(mix(clara,breu,escura)*a,a); }` })));
  bola.renderOrder = 15;

  const escudo = peca(new THREE.Mesh(new THREE.SphereGeometry(1, 56, 48, Math.PI * .05, Math.PI * .9, Math.PI * .04, Math.PI * .92), new THREE.ShaderMaterial({ ...SOMA,
    uniforms: { ...tom, tempo, abre: { value: 0 }, bate: { value: -1 }, forca: { value: 1 } }, vertexShader: NORMAL,
    fragmentShader: `uniform vec3 miolo,viva,funda; uniform float tempo,abre,bate,forca; varying vec3 vN,vV,vP;
      float casa(vec2 p){ const vec2 s=vec2(1.,1.7320508); vec4 h=floor(vec4(p,p-vec2(.5,1.))/s.xyxy)+.5; vec4 q=vec4(p-h.xy*s,p-(h.zw+.5)*s); vec2 a=abs(dot(q.xy,q.xy)<dot(q.zw,q.zw)?q.xy:q.zw); return .5-max(dot(a,vec2(.5,.8660254)),a.x); }
      void main(){ vec2 p=vec2(atan(vP.x,vP.z),asin(clamp(vP.y,-1.,1.))); float d=length(p); float e=casa(p*5.2); float f=1.-abs(dot(normalize(vN),normalize(vV))); float linha=smoothstep(.075,.015,e); float onda=bate<0.?0.:exp(-pow((d-bate*5.)*5.,2.))*exp(-bate*3.4)*2.2; float beira=smoothstep(1.28,1.06,d); float corte=smoothstep(abre*1.5,abre*1.5-.22,d); float frente=smoothstep(.12,.0,abs(d-abre*1.5+.1))*step(abre,.98);
        float a=(.13+linha*.42+pow(f,2.4)*.55+onda*(.35+linha)+frente*.8)*beira*corte*forca; a=min(a,1.); gl_FragColor=vec4(mix(viva,miolo,clamp(linha*.6+onda+frente,0.,1.))*a,a*.45); }` })));
  escudo.renderOrder = 16;

  const cristais = peca(moldeDeCristal(golpe === 'gelo' ? 120 : 1, .93));
  const pedras = peca(new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ color: cores[1] === '#ff8a1c' ? '#3a1d1a' : '#241a3a', roughness: .9, emissive: cores[1] === '#ff8a1c' ? '#ff5a14' : cores[1], emissiveIntensity: .55, flatShading: true }), 30)); pedras.castShadow = true;
  const aux = new THREE.Object3D();
  const racha = peca(new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2).translate(0, 0, .5), new THREE.ShaderMaterial({ ...SOMA, uniforms: { ...tom, tempo, ate: { value: 0 }, forca: { value: 1 } }, vertexShader: NORMAL,
    fragmentShader: RUIDO + `uniform vec3 miolo,viva,funda; uniform float tempo,ate,forca; varying vec2 vUv; void main(){ float l=1.-vUv.y,x=vUv.x-.5; float n=fbm(vec2(l*9.,x*5.)+3.); float w=abs(x+(fbm(vec2(l*5.,2.))-.5)*.5)-.05-.12*n*l; float galho=abs(fbm(vec2(l*7.,x*7.+4.))-.47); float c=max(smoothstep(.09,.0,w),smoothstep(.035,.0,galho)*smoothstep(.46,.1,abs(x))); c*=smoothstep(ate,ate-.08,l)*smoothstep(0.,.05,l)*smoothstep(1.,.93,l)*forca; vec3 k=mix(funda,viva,smoothstep(.2,.7,c)); k=mix(k,miolo,smoothstep(.75,1.,c+.12*sin(tempo*20.+l*30.))); gl_FragColor=vec4(k*c,c); }` })));
  racha.renderOrder = 7;

  /* ---------- a serpente ---------- */
  const ANEIS = 84, LADOS = 14, cobra = peca(new THREE.Group());
  const pele = new THREE.ShaderMaterial({  ...SOMA, depthWrite: true, side: THREE.FrontSide, uniforms: { ...tom, tempo, some: { value: 0 } },
    vertexShader: NORMAL, fragmentShader: RUIDO + `uniform vec3 miolo,viva,funda; uniform float tempo,some; varying vec3 vN,vV; varying vec2 vUv;
      void main(){
        #ifdef CABECA
        float n=fbm(vUv*vec2(9.,7.)); vec2 p=vec2(vUv.x*15.,vUv.y*10.); float dorso=1.,faixa=0.;
        #else
        float n=fbm(vUv*vec2(9.,46.)); vec2 p=vec2(vUv.x*12.,vUv.y*78.); float dorso=smoothstep(.12,.34,abs(vUv.x-.5)); float faixa=smoothstep(.35,.5,abs(fract(vUv.y*9.)-.5)*1.4);
        #endif
        if(n<some*1.15-.1) discard; float f=clamp(dot(normalize(vN),normalize(vV)),0.,1.); p.x+=.5*mod(floor(p.y),2.); vec2 q=fract(p)-.5; float esc=smoothstep(.5,.2,length(q*vec2(1.,.9)+vec2(0.,.12)));
        float l=.42+.58*clamp(normalize(vN).y*.7+.5,0.,1.); vec3 c=mix(funda*.55,viva*.92,esc*.75+.12); c=mix(c,funda*.45,faixa*dorso*.8); c=mix(c,miolo*.95,(1.-dorso)*.55); c*=l; c+=viva*pow(1.-f,2.6)*1.1; c+=miolo*smoothstep(some*1.15+.04,some*1.15-.08,n)*step(.01,some); gl_FragColor=vec4(c,1.); }` });
  const peleCabeca = pele.clone(); peleCabeca.uniforms = pele.uniforms; peleCabeca.defines = { CABECA: 1 };
  const gc = new THREE.BufferGeometry(), pc = new Float32Array(ANEIS * (LADOS + 1) * 3), nc = new Float32Array(pc.length), uc = [], ic = [];
  for (let i = 0; i < ANEIS; i++) for (let j = 0; j <= LADOS; j++) { uc.push(j / LADOS, i / (ANEIS - 1)); if (i && j) { const a = i * (LADOS + 1) + j; ic.push(a, a - LADOS - 2, a - 1, a, a - LADOS - 1, a - LADOS - 2); } }
  gc.setAttribute('position', new THREE.BufferAttribute(pc, 3).setUsage(THREE.DynamicDrawUsage)); gc.setAttribute('normal', new THREE.BufferAttribute(nc, 3).setUsage(THREE.DynamicDrawUsage)); gc.setAttribute('uv', new THREE.Float32BufferAttribute(uc, 2)); gc.setIndex(ic);
  const corpoCobra = new THREE.Mesh(gc, pele); corpoCobra.frustumCulled = false; cobra.add(corpoCobra);
  const cabecaCobra = new THREE.Group(), cima = new THREE.Group(), baixo = new THREE.Group(); cobra.add(cabecaCobra); cabecaCobra.add(cima, baixo);
  const oval = (x, y, z) => new THREE.SphereGeometry(1, 28, 18).scale(x, y, z);
  const pecaCobra = (g, m, pai, x, y, z) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); pai.add(o); return o; };
  const claro = new THREE.MeshBasicMaterial({ color: '#fffbe6', toneMapped: false }), olho = new THREE.MeshBasicMaterial({ color: '#ffe04a', toneMapped: false }), pupila = new THREE.MeshBasicMaterial({ color: '#1b1408', toneMapped: false }), boca = new THREE.MeshBasicMaterial({ color: '#8f1f3d', toneMapped: false, side: THREE.DoubleSide });
  pecaCobra(oval(.13, .078, .2), peleCabeca, cima, 0, .035, .09); const dentro = [pecaCobra(oval(.1, .012, .17), boca, cima, 0, -.022, .11)];
  pecaCobra(oval(.108, .045, .17), peleCabeca, baixo, 0, -.03, .08); dentro.push(pecaCobra(oval(.086, .012, .145), boca, baixo, 0, .012, .1));
  for (const s of [-1, 1]) { dentro.push(pecaCobra(oval(.032, .032, .032), olho, cima, s * .087, .08, .14), pecaCobra(oval(.009, .026, .015), pupila, cima, s * .108, .084, .158)); const d = pecaCobra(new THREE.ConeGeometry(.0135, .085, 8).rotateX(Math.PI), claro, cima, s * .048, -.045, .235); d.rotation.x = .15; dentro.push(d); }
  const T = v(), N = v(), B = v(), P0 = v(), P1 = v();

  const CHEGA = { feixe: .14, raio: .05, trovao: .1, fogo: .24, lava: .4, garras: .26, gelo: .34, cobra: .36, sombra: .5, sol: .42 };

  /* ---------- pedaços que se repetem ---------- */
  const jorro = (t, de, ate, p, n, s, { alcance = 1.4, larg = .035, periodo = .34, cor = COR[1], frente = 0, queda = 1.5 } = {}) => {
    for (let i = 0; i < n; i++) { const q = (t - de) / periodo + sorte(s + i), volta = Math.floor(q), u = q - volta, nasce = t - u * periodo; if (nasce < de || nasce > ate) continue; const d = direcao(s + i * 3.1 + volta * 17); d.z = d.z * (1 - Math.abs(frente)) + frente * Math.abs(d.z); const r = alcance * (.45 + .55 * sorte(s + i * 1.7 + volta)); const a = p.clone().addScaledVector(d, r * solta(u - .16)), b = p.clone().addScaledVector(d, r * solta(u)); a.y -= queda * Math.max(0, u - .16) ** 2 * .3; b.y -= queda * u * u * .3; riscos.poe(a, b, larg * (1.2 - u), cor, (1 - u) * 1.1); }
  };
  const impacto = (x, p, f, s, cor = COR[1]) => {
    if (x < 0 || x > .62) return;
    quadros.poe(p, f * (.5 + 1.25 * solta(x / .09)), cor, 1.1 - suave(.05, .17, x) * 1.1, ESTRELA, s * 1.3 + x);
    quadros.poe(p, f * 1.8, cor, .8 * (1 - suave(0, .24, x)), HALO);
    quadros.poe(p, f * (.3 + 1.7 * solta(x / .32)), cor, .8 * (1 - suave(.03, .28, x)), ANEL);
    for (let i = 0; i < 26; i++) { const d = direcao(s * 31 + i), r = f * (.6 + 1.1 * sorte(s * 7 + i)); d.z *= .8; const a = p.clone().addScaledVector(d, r * solta(x * 2.4 - .1)), b = p.clone().addScaledVector(d, r * solta(x * 2.4)); a.y -= 1.6 * x * x; b.y -= 1.6 * x * x; riscos.poe(a, b, .042 * f * (1 - x / .6), i % 3 ? cor : COR[0], 1.2 * (1 - suave(.12, .5, x))); }
  };
  const poeira = (x, p, f, s, n = 9) => { if (x > 0 && x < .7) for (let i = 0; i < n; i++) { const a = TAU * (i + sorte(s + i)) / n, r = f * (.1 + .5 * solta(x / .5)); fumos.poe(p.x + Math.cos(a) * r, .05 + f * .16 * x + .03, p.z + Math.sin(a) * r, f * (.16 + .5 * x), x / .7, s + i, 1, .55); } };
  const rastro = (r, t, cor, larg, dura = .13) => {
    if (!r) return; const p = []; for (let i = 0; i < r.t.length; i++) if (r.t[i] <= t && r.t[i] > t - dura) p.push([r.p[i], (r.t[i] - t + dura) / dura]);
    if (p.length > 2) fitas.poe(p.map(x => x[0]), u => larg * (.2 + .8 * p[Math.round(u * (p.length - 1))][1]), cor, u => .8 * p[Math.round(u * (p.length - 1))][1] ** 1.4);
  };
  /** lâmina larga entre o joelho e o pé, para o chute cortar o ar */
  const lamina = (r1, r2, t, dura = .15) => {
    if (!r1) return; const P = [], n = r2.t.length; for (let i = 0; i < n; i++) if (r2.t[i] <= t && r2.t[i] > t - dura) P.push([r1.p[i], r2.p[i], (r2.t[i] - t + dura) / dura]); if (P.length < 3) return;
    for (const [k, l, a] of [[1.12, .16, .9], [.86, .2, .5], [.6, .2, .25]]) fitas.poe(P.map(q => q[0].clone().lerp(q[1], k)), u => l * (.25 + .75 * P[Math.round(u * (P.length - 1))][2]), COR[1], u => a * P[Math.round(u * (P.length - 1))][2] ** 1.6);
  };
  const raioEntre = (a, b, treme, semente, larg, alfa, cor = COR[1], n = 15) => fazRaio(fitas, a, b, treme, semente, larg, alfa, cor, n);
  const aura = (t, forca, n = 17, alto = 1.7) => {
    for (let i = 0; i < n; i++) {
      const a = TAU * (i + .5 * sorte(i)) / n, h = alto * (.42 + .3 * sorte(i * 5) + .28 * Math.sin(t * (7 + 5 * sorte(i * 7)) + i * 2.1)), p = [];
      for (let k = 0; k <= 10; k++) { const w = k / 10, r = (.56 + .07 * Math.sin(w * 5 - t * 15 + i * 1.7)) * (1 - .55 * w * w), g = a + .2 * w * Math.sin(w * 5 - t * 12 + i * 2.3); p.push(v(Math.sin(g) * r, .01 + h * w, Math.cos(g) * r)); }
      fitas.poe(p, w => .15 * (1 - w) ** .7 * (.4 + .6 * Math.min(1, w * 5)), i % 3 ? COR[1] : COR[2], w => forca * .62 * (1 - w) ** .8);
    }
    for (let i = 0; i < 18; i++) { const vida = .6 + .3 * sorte(i), q = t / vida + sorte(i * 3), volta = Math.floor(q), u = q - volta, a = sorte(i * 5 + volta * 3) * TAU, r = .42 + .2 * sorte(i * 7 + volta); fumos.poe(Math.cos(a) * r, .25 + alto * u * (.6 + .5 * sorte(i + volta)), Math.sin(a) * r, .3 - .1 * u, .1 + u * .85, i + volta * 7, 0, forca * .7); }
  };

  function carga(t, x) {
    const C = x.ev.carrega_de, S = x.ev.solta_poder, k = suave(C, S - .15, t), vivo = t > C && t < S + .12, o = x.maos;
    if (!vivo) return;
    const apaga = 1 - suave(S, S + .1, t), escura = x.golpe === 'sombra';
    for (let i = 0; i < 46; i++) { const q = t * 1.7 + sorte(i), volta = Math.floor(q), u = q - volta, d = direcao(i * 2.3 + volta * 5), r = 1.55 * (1 - u) ** 1.5 + .06; if (t - u / 1.7 < C - .1) continue; d.y = Math.abs(d.y) * .9 - .25; riscos.poe(o.clone().addScaledVector(d, r + .3 * (1 - u) + .05), o.clone().addScaledVector(d, r), .03, i % 4 ? COR[1] : COR[0], u * k * 1.2 * apaga); }
    const treme = 1 + .07 * Math.sin(t * 70), r = (.05 + .125 * k) * treme;
    bola.visible = true; bola.position.copy(o); bola.scale.setScalar(r * (1 + .5 * suave(S - .1, S, t))); bola.material.uniforms.escura.value = escura ? 1 : 0; bola.material.uniforms.forca.value = apaga;
    quadros.poe(o, 1.1 * k * treme, COR[1], .9 * k * apaga); quadros.poe(o, 1.5 * k, COR[1], .5 * k * apaga, RAIOS, t * 1.4); quadros.poe(o, .9 * k, COR[0], .4 * k * apaga, RAIOS, -t * 2.1);
    for (let i = 0; i < 3; i++) { const u = (t * .9 + i / 3) % 1; quadros.poe(v(0, .03, 0), 3.6 * (1 - u) + .7, COR[1], k * u * .75 * apaga, ANEL + 10); }
    quadros.poe(v(0, .025, 0), 2.9, COR[1], .5 * k * apaga, HALO + 10);
    aura(t, k * apaga);
    if (x.golpe === 'raio' || x.golpe === 'trovao') for (let i = 0; i < 4; i++) { const s = Math.floor(t * 18) * 7 + i * 13; if (sorte(s) < .55 * k + .1) { const a = sorte(s + 1) * TAU, h = .3 + 1.3 * sorte(s + 2), p = v(Math.cos(a) * .5, h, Math.sin(a) * .5), q = v(Math.cos(a + 1) * .42, h + .5 * (sorte(s + 3) - .3), Math.sin(a + 1) * .42); raioEntre(p, q, .1, s, .013, .9 * k, COR[1], 8); } }
    luz.color.setRGB(...COR[1], THREE.SRGBColorSpace); luz.position.copy(o); luz.intensity = 7 * k * treme * apaga;
  }

  /* ---------- os poderes: d = segundos desde que o golpe saiu, F = quanto ele dura ---------- */
  const PODER = {
    lava(d, F, x) {
      const z0 = .75, z1 = x.alvo.z + .1, f = 1 - suave(F + .1, F + .75, d); if (d < -.02 || f <= 0) return;
      racha.visible = true; racha.position.set(0, .012, z0 - .35); racha.scale.set(1.5, 1, z1 - z0 + 1); racha.material.uniforms.ate.value = solta(d / .42) * 1.1; racha.material.uniforms.forca.value = f;
      let n = 0;
      for (let j = 0; j < 5; j++) {
        const h = .03 + j * .085, y = d - h, z = z0 + (z1 - z0) * (j + .4) / 4.4, gr = .65 + .14 * j; if (y < 0) continue;
        for (let i = 0; i < 20; i++) { const b = (F - .15) * .75 * sorte(j * 20 + i) ** 1.4, q = y - b, s = j * 50 + i; if (q < 0 || q > .62) continue; const u = q / .62, w = 4.2 * gr * (.65 + .5 * sorte(s)); fumos.poe((sorte(s * 3) - .5) * (.3 + .7 * u), Math.max(.06, w * q - 5.2 * q * q), z + (sorte(s * 5) - .5) * (.25 + .5 * u), gr * (.4 + .5 * u), u, s, 0, 1); }
        for (let i = 0; i < 5; i++) { const s = j * 9 + i, w = 3.4 + 2.4 * sorte(s), vx = (sorte(s * 3) - .5) * 2.6, vz = (sorte(s * 7) - .5) * 1.6, yy = w * y - 4.9 * y * y; if (yy < -.1 && y > .2) continue; aux.position.set(vx * y, yy, z + vz * y); aux.rotation.set(y * 9 * sorte(s), y * 7, s); aux.scale.setScalar(.045 + .075 * sorte(s * 11)); aux.updateMatrix(); pedras.setMatrixAt(n++, aux.matrix); }
        quadros.poe(v(0, .35, z), 1.6 * gr, COR[1], .85 * (1 - suave(.15, F, y))); if (j === 4) impacto(y, v(x.alvo.x, .8, x.alvo.z - .15), 1.6, 17);
      }
      pedras.count = n; pedras.visible = n > 0; pedras.instanceMatrix.needsUpdate = true; luz.position.set(0, .9, (z0 + z1) / 2); luz.intensity = 15 * f * suave(0, .12, d);
    },
    garras(d, F, x) {
      const o = x.origem, a = x.alvo;
      [[0, -.62], [.2, .62], [.42, .05]].forEach(([h, g], k) => {
        const y = d - h, vai = .26, u = y / vai, f = k === 2 ? 1.4 : 1; if (y < 0) return;
        const arco = (zc, corre, alfa, esc) => { for (const dd of [-.17, 0, .17]) { const p = []; for (let i = 0; i <= 14; i++) { const w = (i / 14 * 2 - 1) * 1.22, l = Math.sin(w) * .66 * esc, q = dd * esc; p.push(v(l * Math.cos(g) - q * Math.sin(g), 1.12 + l * Math.sin(g) + q * Math.cos(g), zc + Math.cos(w) * .4 * esc + corre)); } fitas.poe(p, w => .085 * esc * Math.sin(Math.PI * w) ** .8, COR[1], w => alfa * Math.sin(Math.PI * w) ** .5); } };
        if (u < 1.25) { const s = 1 - suave(1, 1.25, u), z = o.z - .2 + (a.z - .35 - o.z) * u; arco(z, 0, s, f); arco(z - .22, 0, s * .4, f * .94); arco(z - .42, 0, s * .16, f * .88); quadros.poe(v(0, 1.12, z + .2), 1.7 * f, COR[1], .5 * s); luz.position.set(0, 1.3, z); luz.intensity = 9 * s; }
        const c = y - vai; if (c > 0) { impacto(c, v(a.x, 1.08, a.z - .25), 1.15 * f, 23 + k); arco(a.z - .68, 0, .95 * (1 - suave(.08, .42, c)), .8 * f); }
      });
      if (d < .1 && d > 0) quadros.poe(o, 1.6, COR[1], 1 - d / .1);
    },
    gelo(d, F, x) {
      const z0 = .85, a = x.alvo, fim = F + .18; if (d < 0 || d > fim + .7) return; let n = 0;
      const cristal = (px, pz, h, l, tx, tz, nasce, s) => { const e = pula((d - nasce) / .16) * (1 - suave(fim, fim + .07, d + .05 * sorte(s))); if (d < nasce || e <= .01) return; aux.position.set(px, -.03, pz); aux.rotation.set(tx, sorte(s) * 6, tz, 'ZXY'); aux.scale.set(l * Math.min(1, e), h * e, l * Math.min(1, e)); aux.updateMatrix(); cristais.setMatrixAt(n++, aux.matrix); };
      for (let i = 0; i < 40; i++) { const u = i / 39, lado = i % 2 ? 1 : -1, q = (.05 + .36 * sorte(i * 3)) * (.5 + .8 * u) * lado; cristal(q, z0 + (a.z - .3 - z0) * u, (.28 + .62 * u) * (.6 + .7 * sorte(i * 7)), .15 + .13 * sorte(i * 5), .28, -lado * (.15 + .5 * sorte(i * 11)), .02 + .3 * u, i); }
      for (let i = 0; i < 18; i++) { const g = TAU * i / 18, r = .36 + .16 * sorte(i * 3); cristal(a.x + Math.cos(g) * r, a.z + Math.sin(g) * r, .75 + 1.05 * sorte(i * 9), .24 + .13 * sorte(i), Math.sin(g) * .24, -Math.cos(g) * .24, .31 + .06 * sorte(i * 5), 90 + i); }
      const q = d - fim;
      if (q > .02) for (let i = 0; i < 44; i++) { const w = direcao(i * 3 + 5), s = .8 + .8 * sorte(i * 7), x0 = i < 30 ? a.x + w.x * .4 : (sorte(i) - .5) * .5, z0b = i < 30 ? a.z + w.z * .4 : z0 + (a.z - z0) * sorte(i * 11), y = Math.max(.03, .3 + 1.1 * sorte(i * 5) * (i < 30 ? 1 : .4) + (1.2 + 2.2 * sorte(i * 13)) * q - 6 * q * q), k = (.09 + .13 * sorte(i * 17)) * (1 - suave(.35, .7, q)); if (k < .004) continue; aux.position.set(x0 + w.x * 2.6 * s * q, y, z0b + w.z * 2.6 * s * q); aux.rotation.set(q * 9 * s + i, q * 7 * s, i); aux.scale.set(k * .6, k * 1.7, k * .6); aux.updateMatrix(); cristais.setMatrixAt(n++, aux.matrix); }
      cristais.count = n; cristais.visible = n > 0; cristais.instanceMatrix.needsUpdate = true;
      const f = 1 - suave(fim, fim + .3, d), zf = z0 + (a.z - z0) * limite(d / .33);
      for (let i = 0; i < 26; i++) { const b = .4 * i / 26, y = d - b; fumos.poe((sorte(i * 3) - .5) * (.8 + y), .12 + .25 * sorte(i) + .2 * y, z0 + (a.z - z0) * (i / 26) + (sorte(i * 5) - .5) * .4, .5 + .7 * y, y / .8, i, 3, .4); }
      if (d < .4) { quadros.poe(v(0, .5, zf), 1.6, COR[1], .6 * (1 - suave(.3, .4, d))); jorro(d, 0, .36, v(0, .3, zf), 34, 41, { alcance: 1.1, periodo: .22, cor: COR[0] }); }
      quadros.poe(v(a.x, .9, a.z), 2.6, COR[1], .42 * f * suave(.3, .4, d)); if (d > .33) impacto(d - .33, v(a.x, .9, a.z - .3), 1.4, 43); if (q > 0) { impacto(q, v(a.x, 1, a.z), 1.5, 47); impacto(q, v(0, .4, (z0 + a.z) / 2), 1, 49); }
      luz.position.set(0, .8, a.z - .7); luz.intensity = 8 * f * suave(0, .2, d);
    },
    sombra(d, F, x) {
      const o = x.origem, a = v(x.alvo.x, .95, x.alvo.z), u = limite((d - .02) / .46) ** 1.6, fim = F - .02; if (d < 0 || d > fim + .7) return; const p = o.clone().lerp(a, u);
      const r = d < fim ? .2 + .3 * u + .42 * pula((d - .48) / .16) * (d > .48) + .02 * Math.sin(d * 34) : .92 * (1 - limite((d - fim) / .1)) ** 2;
      if (r > .01) { bola.visible = true; bola.position.copy(p); bola.scale.setScalar(r); bola.material.uniforms.escura.value = 1; bola.material.uniforms.forca.value = 1; quadros.poe(p, r * 3.6, COR[1], .62); }
      if (d < fim + .06) for (let i = 0; i < 12; i++) {
        const q = [], h1 = (sorte(i * 3) - .5) * 1.1, h2 = (sorte(i * 7) - .5) * 1.1, escuro = i % 3 === 2 ? 1 : 0, longo = .35 + .5 * sorte(i * 11);
        for (let k = 0; k <= 20; k++) { const w = k / 20, g = i * TAU / 12 + d * 7.5 - w * 2.7, rr = r * (.96 + longo * w ** 1.6) + .025 * Math.sin(w * 11 + i - d * 16), X = Math.cos(g) * rr, Y = Math.sin(g) * rr, Z = X * h1 + Y * h2; q.push(v(p.x + X * .57 - Z * .82, p.y + Y, p.z + X * .82 + Z * .57 - (u < 1 ? w * w * (.3 + 1.2 * u) : 0))); }
        fitas.poe(q, w => (.05 + .045 * r) * (1 - w) ** .8 * Math.min(1, w * 5) ** .7 + .004, escuro ? COR[2].map(c => c * .55) : COR[1], w => .95 * (1 - w) ** .7 * Math.min(1, d * 12) * Math.min(1, .1 + w * 9), escuro);
      }
      for (let i = 0; i < 40; i++) { const q = (d * 1.9 + sorte(i)) % 1, w = direcao(i * 3 + Math.floor(d * 1.9 + sorte(i)) * 7); if (d < fim) riscos.poe(p.clone().addScaledVector(w, r + 1.2 * (1 - q) + .15), p.clone().addScaledVector(w, r + 1.2 * (1 - q)), .026, COR[1], q * .9 * suave(.3, .5, d)); }
      impacto(d - .48, a.clone().add(v(0, 0, -.5)), 1.5, 61); impacto(d - fim - .08, a, 1.9, 67); const y = d - fim - .08; if (y > 0) quadros.poe(v(a.x, .03, a.z), .5 + 5 * solta(y / .5), COR[1], 1 - suave(.1, .55, y), ANEL + 10);
      luz.position.copy(p).add(v(0, .3, -.6)); luz.intensity = 8 * (1 - suave(fim, fim + .4, d));
    },
    trovao(d, F, x) {
      const a = v(x.alvo.x, 1.5, x.alvo.z), o = x.origem; luz.intensity = 0;
      if (d > 0 && d < F) { const q = Math.floor(d * 20); for (let i = 0; i < 3; i++) { const s = q * 11 + i * 37, g = (sorte(s) - .5) * 1.5; raioEntre(o, o.clone().add(v(g, (sorte(s + 1) - .2) * .9, .7 + .5 * sorte(s + 2))), .12, s, .018, .9, COR[1], 8); } quadros.poe(o, 1.1, COR[1], .8); }
      [.1, .42, .74].forEach((h, k) => {
        const y = d - h; if (y < 0 || y > .62) return; const f = 1 - suave(.1, .3, y), q = Math.floor(y * 26), g = k === 2 ? 1.5 : 1, topo = v(a.x + [-.7, .9, .1][k], 9, a.z + [.5, -.3, .1][k]);
        if (f > 0) { const p = raioEntre(topo, v(a.x, k === 2 ? .05 : 1.42, a.z), .42, k * 50 + q, .085 * g, f, COR[1], 22); for (let i = 0; i < 4; i++) { const j = 6 + Math.floor(sorte(k * 9 + i + q) * 12); raioEntre(p[j], p[j].clone().add(v((sorte(i + q + k) - .5) * 2.6, -1.2, (sorte(i * 3 + q) - .5) * 1.6)), .22, i * 20 + q + k * 7, .024, f * .8, COR[1], 8); } quadros.poe(v(a.x, 1.2, a.z), 4.2 * g, COR[1], f); luz.position.set(a.x, 1.6, a.z - .6); luz.intensity = 26 * f * g; }
        impacto(y, v(a.x, 1.25, a.z - .1), 1.25 * g, 11 + k); quadros.poe(v(a.x, .03, a.z), .6 + 4 * g * solta(y / .45), COR[1], .9 * (1 - suave(.05, .5, y)), ANEL + 10); poeira(y, v(a.x, 0, a.z), 1.5 * g, 60 + k * 9, 12);
      });
    },
    cobra(d, F, x) {
      const o = x.origem, a = x.alvo, R = .5, l1 = Math.max(.5, 2.35 * (a.z - o.z) / 2.2), giros = 1.7, l2 = giros * TAU * R * 1.03, comp = 4.9, s = d < .36 ? l1 * (d / .36) ** .85 : l1 + l2 * (1 - (1 - limite((d - .36) / .56)) ** 1.7), fora = suave(F + .22, F + .72, d); if (d < 0 || fora >= 1) return;
      const aperta = 1 - .16 * suave(.8, 1.05, d) + .02 * Math.sin(d * 40) * suave(.8, 1, d);
      const via = (q, p) => { if (q < l1) { const u = Math.max(0, q / l1), e = Math.sin(Math.PI * u) ** .7; return p.set(Math.sin(u * TAU * 1.2) * .5 * e, o.y + (.44 - o.y) * u + Math.sin(u * TAU) * .2, o.z + (a.z - R - o.z) * u + Math.min(0, q)); } const g = (q - l1) / (R * 1.03); return p.set(a.x + Math.sin(g) * R * aperta, .44 + .74 * g / (giros * TAU), a.z - Math.cos(g) * R * aperta); };
      cobra.visible = true; pele.uniforms.some.value = fora;
      for (let i = 0; i < ANEIS; i++) {
        const u = i / (ANEIS - 1), q = Math.max(0, s - comp * (1 - u)); via(q, P0); via(q + .03, P1); T.copy(P1).sub(P0).normalize(); N.set(T.z, 0, -T.x).normalize(); B.crossVectors(T, N);
        const nasceu = s - comp * (1 - u) > 0 ? 1 : .001, r = .148 * Math.min(1, u * 3.2) ** .8 * (1 - .34 * suave(.93, 1, u)) * nasceu * (1 + .06 * Math.sin(u * 60 - d * 30)), capuz = Math.sin(Math.PI * limite((u - .845) / .125)) ** 1.3 * suave(.1, .28, d), rn = r * (1 + 2.1 * capuz), rb = r * (1 - .25 * capuz);
        for (let j = 0; j <= LADOS; j++) { const g = TAU * j / LADOS, c = Math.cos(g), z = Math.sin(g), k = (i * (LADOS + 1) + j) * 3; for (const [e, m] of [[0, 'x'], [1, 'y'], [2, 'z']]) { nc[k + e] = N[m] * z * rb + B[m] * c * rn; pc[k + e] = P0[m] + N[m] * z * rn + B[m] * c * rb; } }
      }
      gc.attributes.position.needsUpdate = gc.attributes.normal.needsUpdate = true;
      via(s, P0); via(s + .05, P1); cabecaCobra.position.copy(P0); cabecaCobra.up.set(0, 1, 0); cabecaCobra.lookAt(P1); cabecaCobra.scale.setScalar(1.75 * pula(d / .12)); for (const m of dentro) m.visible = fora < .16; const abre = d < .4 ? suave(.05, .2, d) : .25 + .75 * suave(.9, 1.02, d) * (1 - suave(1.06, 1.12, d)); cima.rotation.x = -.5 * abre; baixo.rotation.x = .55 * abre;
      const f = 1 - fora; quadros.poe(P0, 1.7, COR[1], .5 * f); if (d < .3) quadros.poe(o, 1.9, COR[1], 1 - d / .3);
      for (let i = 0; i < 26; i++) { const q = s - comp * sorte(i * 3), u = (d * 1.4 + sorte(i)) % 1; if (q < 0) continue; via(q, P1); fumos.poe(P1.x + (sorte(i * 7) - .5) * .3, P1.y + .3 * u, P1.z + (sorte(i * 9) - .5) * .3, .34, u, i, 0, .38 * f); }
      impacto(d - .37, v(a.x, .75, a.z - .3), 1.3, 53); const m = d - 1.05; impacto(m, v(a.x, 1.35, a.z - .1), 1.5, 57); jorro(d, F + .2, F + .6, v(a.x, .95, a.z), 46, 59, { alcance: 1.5, periodo: .4 });
      luz.position.set(0, 1.2, a.z - .8); luz.intensity = 9 * f * suave(0, .15, d);
    },
  };

  return {
    luz, cor: COR,
    /** o = { rastro: {t, x, forca}, carga: {t, x}, poder: {d, F, x}, escudo: {abre, bate, forca}, aura: {t, k}, passos } */
    quadro(t, o) {
      for (const p of pinceis) p.zera(); for (const m of some) m.visible = false; luz.intensity = 0; tempo.value = t;
      if (o.rastro) { const { t: q, x } = o.rastro; rastro(x.hand_l, q, COR[1], .075, .1); rastro(x.hand_r, q, COR[1], .085, .11); lamina(x.joelho, x.foot_r, q); rastro(x.foot_r, q, COR[0], .1, .16); }
      if (o.corte) for (const r of o.corte.l) { const q = o.corte.t; if (r.pe) { lamina(r.base, r.ponta, q); rastro(r.ponta, q, COR[0], .1, .16); } else { rastro(r.ponta, q, COR[1], .13, .12); rastro(r.ponta, q, COR[0], .05, .09); } }
      if (o.aura) aura(o.aura.t, o.aura.k, 13, 1.75);
      if (o.carga) carga(o.carga.t, o.carga.x);
      if (o.poder && o.poder.d > -.05) { luz.color.setRGB(...COR[1]); PODER[golpe](o.poder.d, o.poder.F, o.poder.x); const d = o.poder.d; if (d > 0 && d < .7) quadros.poe(v(0, .03, .1), .8 + 4.2 * solta(d / .45), COR[1], .85 * (1 - suave(.05, .5, d)), ANEL + 10); if (o.poder.maos) rastro(o.poder.maos, o.poder.t, COR[1], .1, .14); }
      if (o.escudo && o.escudo.forca > .01) { const e = o.escudo; escudo.visible = true; escudo.position.set(0, 1.0, -.02); escudo.scale.setScalar((.98 + .02 * Math.sin(t * 9)) * (1 + .12 * Math.exp(-Math.max(0, e.bate) * 14) * (e.bate >= 0))); const u = escudo.material.uniforms; u.abre.value = e.abre; u.bate.value = e.bate; u.forca.value = e.forca; quadros.poe(v(0, .03, .1), 1.9, COR[1], .45 * e.forca, ANEL + 10); quadros.poe(v(0, .9, .5), 2.3, COR[1], .22 * e.forca); luz.color.setRGB(...COR[1]); luz.position.set(0, 1.1, .8); luz.intensity = 3 * e.forca + 12 * Math.exp(-Math.max(0, e.bate) * 9) * (e.bate >= 0); }
      for (const p of pinceis) p.fim();
    },
  };
}
