// O cerco: no pátio do templo a lava sobe pelas beiradas e a arena do chefe encolhe em três passos, até sobrar só o círculo da serpente.
import * as THREE from 'three';
import { TAU, limite, suave, mix, sorte } from './util.js';
import { v, rgb, RUIDO, ANEL } from './efeitos.js';

const FOGO = rgb('#ff8420'), OURO = rgb('#ffd23d'), AVISO = 3.4, SOBE = .7;
/** vida = quanto resta ao chefe quando o passo começa (ou o tempo, em segundos, desde o passo anterior); meia = metade da largura que sobra; dano = quanto a lava queima */
const PASSOS = [{ vida: .8, tempo: 32, meia: 6.9, dano: 7 }, { vida: .52, tempo: 34, meia: 5.2, dano: 9 }, { vida: .27, tempo: 36, meia: 3.8, dano: 12 }], FORA = 15;

export class Cerco {
  constructor(L) {
    this.L = L; this.cx = null; this.u = { tempo: { value: 0 }, b0: { value: 99 }, b1: { value: 99 }, aviso: { value: 0 }, sobe: { value: 0 }, frio: { value: 0 }, cx: { value: 0 } };
    this.m = new THREE.Mesh(new THREE.PlaneGeometry(FORA * 2, 10.4).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: false, toneMapped: false, fog: false, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      vertexShader: 'varying vec2 vP; void main(){ vec4 m=modelMatrix*vec4(position,1.); vP=m.xz; gl_Position=projectionMatrix*viewMatrix*m; }',
      fragmentShader: RUIDO + `uniform float tempo,b0,b1,aviso,sobe,frio,cx; varying vec2 vP;
        void main(){ float s=sign(vP.x-cx),d=abs(vP.x-cx); vec2 q=vP; float onda=(vn(vec2(q.y*.85+s*3.,s*11.))-.5)*.7+.045*sin(tempo*2.3+q.y*4.+s);
          float e0=d-b0-.16-onda,e1=d-b1-.16-onda; if(max(e0,e1)<-.35) discard;
          float n1=vn(q*1.15+3.),n2=vn(q*2.6+9.),r=min(abs(n1-.5)*2.,abs(n2-.5)*2.8);   // r = 0 em cima das rachaduras
          float z1=smoothstep(-.03,.08,e1),l=max(smoothstep(-.03,.08,e0),z1*(sobe>.001?smoothstep(sobe*1.3,sobe*1.3-.25,r):0.));
          vec2 f=q*.62+vec2(-s*tempo*.05,tempo*.05); float a=fbm(f+fbm(f*1.6-tempo*.05)*1.25),t=fbm(q*1.9+vec2(-s*tempo*.12,tempo*.07)); float calor=smoothstep(.3,.78,a*.72+t*.42)*(1.-frio*.85);
          vec3 c=mix(vec3(.17,.045,.07),vec3(.80,.15,.04),smoothstep(.06,.34,calor)); c=mix(c,vec3(1.,.50,.08),smoothstep(.34,.66,calor)); c=mix(c,vec3(1.,.92,.56),smoothstep(.70,1.,calor));
          float beira=sobe>.001?min(abs(e1),e0>0.?abs(e0):9.):abs(e0); c=mix(c,vec3(1.,.80,.34),smoothstep(.34,.02,beira)*l*(1.-frio)*.9); c+=vec3(1.,.35,.05)*.12*sin(tempo*1.7+q.x*1.3+q.y)*(1.-frio);
          float pisca=.62+.38*sin(tempo*8.5),w=z1*(1.-l)*aviso; float racha=smoothstep(.05+.13*aviso,.0,r)*w,linha=smoothstep(.085,.03,abs(e1))*step(.32,fract(q.y*1.35-tempo*1.1))*aviso*(1.-l);
          vec3 k=vec3(1.,.16,.05)*w*.20*pisca+mix(vec3(1.,.36,.06),vec3(1.,.9,.5),smoothstep(.6,1.,racha))*racha*(.55+.45*pisca); k=mix(k,vec3(1.,.86,.4),linha); float ka=max(max(w*.24,racha*.9),linha);
          float al=mix(ka,1.,l); al*=smoothstep(-5.6,-4.5,q.y+.5*vn(vec2(q.x*.8,4.))-.3); gl_FragColor=vec4(mix(k,c*l,l),1.)*vec4(vec3(al),al); }` }));
    this.m.position.set(0, .02, -.7); this.m.renderOrder = 1.6; this.m.visible = false; this.m.frustumCulled = false; L.cena.add(this.m); this.limpa();
  }
  /** o centro da arena que encolhe, ou null se a fase não tiver uma */
  centro(x) { this.cx = x; this.u.cx.value = this.m.position.x = x ?? 0; }
  limpa() { Object.assign(this, { passo_: 0, fase: '', t: 0, desde: 0, queima: 0, meia: null }); this.u.b0.value = this.u.b1.value = 99; this.u.aviso.value = this.u.sobe.value = this.u.frio.value = 0; this.m.visible = false; }
  /** o chefe caiu: a lava esfria e vira pedra */
  esfria() { if (this.m.visible && this.fase !== 'frio') { this.fase = 'frio'; this.t = 0; } }
  passo(dt) {
    const L = this.L, chefe = L.inimigos.find(b => b.rival && b.r.chefe); this.t += dt; if (chefe?.morto) this.esfria(); if (this.fase === 'frio' || !chefe || !L.ativo || this.cx == null) return;
    if (!this.fase) { this.desde += dt; const p = PASSOS[this.passo_]; if (p && (chefe.vida / chefe.vidaMax <= p.vida || this.desde > p.tempo) && chefe.estado !== 'entra' && chefe.estado !== 'pose') { this.fase = 'aviso'; this.t = 0; this.de = [...L.limites]; this.m.visible = true; L.ev('cerco', { passo: this.passo_ + 1, sobe: false }); } }
    else if (this.fase === 'aviso' && this.t > AVISO) { this.fase = 'sobe'; this.t = 0; L.ev('cerco', { passo: this.passo_ + 1, sobe: true }); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const x = this.cx + s * (PASSOS[this.passo_].meia + .5 + i * .5), z = -1.8 + i * 1.8; L.fx.nuvem(v(x, .4, z), .8, 9, 2, .7, 1); } }
    else if (this.fase === 'sobe') { const q = PASSOS[this.passo_], u = suave(0, 1, this.t / SOBE), [a, b] = this.de; L.limites = [mix(a, Math.max(a, this.cx - q.meia), u), mix(b, Math.min(b, this.cx + q.meia), u)]; this.meia = q.meia; this.dano = q.dano; if (this.t >= SOBE) { this.fase = ''; this.t = 0; this.desde = 0; this.passo_++; } }
    // encostou na beira: queima e volta para dentro
    for (const H of L.herois) { H.queima = Math.max(0, (H.queima || 0) - dt); if (this.meia && H.vida > 0 && !H.queima && H.y < .3 && H.estado !== 'caido') { const [a, b] = L.limites, e = H.x < a + H.raio + .07 ? 1 : H.x > b - H.raio - .07 ? -1 : 0; if (e) { const r = H.leva(this.dano, { d: { x: e, z: 0 }, forca: 5.2, semDefesa: true, ponto: v(H.x - e * .3, .5, H.z + .1), corDoGolpe: FOGO }); if (r === 'dano') { H.queima = .9; L.fx.nuvem(v(H.x, .5, H.z), .7, 10, 2, .6, 1); L.som.fogo(); L.ev('queimou'); } } } }
  }
  desenha() {
    if (!this.m.visible) return; const u = this.u, L = this.L, { fumos, riscos, quadros } = L.fx, t = u.tempo.value = L.t, p = PASSOS[Math.min(this.passo_, PASSOS.length - 1)]; let b0 = this.passo_ ? PASSOS[this.passo_ - 1].meia : 99;
    u.aviso.value = this.fase === 'aviso' ? suave(0, .5, this.t) : this.fase === 'sobe' ? 1 : 0; u.sobe.value = this.fase === 'sobe' ? limite(this.t / SOBE) : 0; u.b0.value = b0; u.b1.value = this.fase === 'aviso' || this.fase === 'sobe' ? p.meia : 99; if (this.fase === 'frio') { u.frio.value = suave(.2, 2.2, this.t); }
    const vivo = 1 - u.frio.value; if (vivo < .02) return; const linhas = []; if (b0 < 50) linhas.push([b0, 1]); if (this.fase === 'sobe') linhas.push([p.meia, u.sobe.value]);
    for (const [m, k] of linhas) for (const s of [-1, 1]) {
      for (let i = 0; i < 15; i++) { const w = t * 1.55 + sorte(i * 7 + s), n = Math.floor(w), a = w - n, q = i * 13 + n * 3 + s * 50, z = -3.4 + 6.6 * ((i + .5 + .7 * (sorte(q) - .5)) / 15), x = this.cx + s * (m + .26 + .34 * sorte(q + 2)); fumos.poe(x, .06 + a * (.5 + .5 * sorte(q + 4)), z, (.85 - .4 * a) * k * (z > 1.6 ? .7 : 1), .06 + a * .88, q, 2, vivo * .95); }
      for (let i = 0; i < 12; i++) { const w = t * (.5 + .3 * sorte(i)) + sorte(i * 3 + s * 9), n = Math.floor(w), a = w - n, q = i * 5 + n * 11 + s * 70, x = this.cx + s * (m + .2 + 3 * sorte(q)) + .25 * Math.sin(t * 2 + i), z = -3.6 + 6 * sorte(q + 1), y = 2.7 * a; riscos.poe(v(x, y - .09, z), v(x + .03 * Math.sin(t * 5 + i), y, z), .045, i % 3 ? FOGO : OURO, vivo * k * Math.sin(Math.PI * a)); }
      for (const z of [-2.4, 0, 2]) quadros.poe(v(this.cx + s * (m + .9), .3, z), 3.4, FOGO, .26 * vivo * k * (.8 + .2 * Math.sin(t * 7 + z)));
    }
    if (this.fase === 'aviso') { const a = this.t / AVISO; for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const w = t * 1.7 + sorte(i * 3 + s), n = Math.floor(w), f = w - n, q = i * 7 + n * 5 + s * 20, x = this.cx + s * (p.meia + .3 + 2.6 * sorte(q)), z = -2.6 + 5 * sorte(q + 1); fumos.poe(x, .1 + f * .8, z, .34 + .3 * a, .1 + f * .8, q, i % 3 ? 8 : 2, .7 * a); } }
  }
}
