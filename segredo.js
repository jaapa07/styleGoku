// O segredo da gruta: uma pedra com um brilho dourado nas rachaduras. Três golpes e aparece um baú.
// Na primeira vez ele guarda o Amuleto do trovão, que fica para sempre. Depois, guarda moedas e vida.
import { acaso } from './acaso.js';
import * as THREE from 'three';
import { TAU, limite, suave, mix, sorte, pula, peca, junta, cor } from './util.js';
import { v, rgb, HALO, ESTRELA, ANEL, RAIOS } from './efeitos.js';
import { pedra } from './plantas.js';
import { bau } from './construcoes2.js';

const OURO = rgb('#ffd23d'), BRANCO = [1, 1, 1], AZUL = rgb('#7fd4ff'), TONS = ['#2b2a6e', '#5d63b8', '#a9b4ee'], ac = (a, b) => a + acaso() * (b - a);
const raioG = (e, f) => { const s = new THREE.Shape(); [[.35, 1], [-.62, -.08], [-.06, -.08], [-.34, -1], [.66, .18], [.08, .18]].forEach(([x, y], i) => s[i ? 'lineTo' : 'moveTo'](x * e, y * e)); return new THREE.ExtrudeGeometry(s, { depth: f, bevelEnabled: true, bevelThickness: .008, bevelSize: .008, bevelSegments: 1 }).translate(0, 0, -f / 2); };
/** o amuleto: um disco de ouro com o raio no meio, dos dois lados */
export function amuleto() {
  const g = [], borda = (x, y, z, nx, ny, nz) => cor('#b8741c').lerp(cor('#ffe38a'), limite(.5 + .45 * ny + .25 * nz)); g.push(peca(new THREE.TorusGeometry(.2, .036, 10, 40), borda)); g.push(peca(new THREE.CylinderGeometry(.185, .185, .034, 40).rotateX(Math.PI / 2), '#1c2f86')); g.push(peca(new THREE.TorusGeometry(.15, .008, 6, 40), '#7fd4ff', { p: [0, 0, .018] })); g.push(peca(new THREE.TorusGeometry(.15, .008, 6, 40), '#7fd4ff', { p: [0, 0, -.018] })); g.push(peca(raioG(.118, .05), '#ffe14a'));
  for (let i = 0; i < 8; i++) { const a = TAU * (i + .5) / 8; g.push(peca(new THREE.SphereGeometry(.019, 8, 6), '#fff3c4', { p: [Math.cos(a) * .2, Math.sin(a) * .2, .034] })); } g.push(peca(new THREE.TorusGeometry(.045, .014, 7, 18), borda, { p: [0, .27, 0] })); return junta(g);
}
export class Segredo {
  constructor(L, { x, z }) {
    Object.assign(this, { L, x, z, estado: 'fora', t: 0, racha: .2, alvoR: .2, golpes: 0, treme: 0, tinido: 0, cacos: [], tem: true });
    // a pedra: rachaduras que deixam escapar a luz de dentro, mais largas a cada golpe
    const uR = this.uR = { value: .2 }, mp = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .74, envMapIntensity: .8 }); mp.onBeforeCompile = s => {
      s.uniforms.racha = uR; s.vertexShader = 'varying vec3 vL;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vL=position;'); s.fragmentShader = `varying vec3 vL; uniform float racha; float h3(vec3 p){p=fract(p*vec3(.1031,.11369,.13787));p+=dot(p,p.yzx+19.19);return fract((p.x+p.y)*p.z);}
        /** distância até a divisa entre duas células: é ali que a pedra racha */
        float divisa(vec3 p){ vec3 i=floor(p),f=fract(p); float a=8.,b=8.; for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)for(int z=-1;z<=1;z++){ vec3 g=vec3(float(x),float(y),float(z)),q=i+g; vec3 o=vec3(h3(q),h3(q+17.3),h3(q+41.7)); float d=length(g+o-f); if(d<a){b=a;a=d;} else if(d<b) b=d; } return b-a; }\n` + s.fragmentShader
        .replace('#include <color_fragment>', `#include <color_fragment>\n vec3 pv=vL*2.05+.12*sin(vL.yzx*9.); float dv=divisa(pv)+.02*sin(vL.x*31.+vL.y*27.),lg=.012+.075*racha,ab=smoothstep(-.55,.25,vL.z+.35*vL.y); float ra=smoothstep(lg,lg*.35,dv)*ab,he=smoothstep(.34,0.,dv)*ab; diffuseColor.rgb*=1.-.72*smoothstep(lg*2.2,lg,dv)*ab;`)
        .replace('#include <opaque_fragment>', 'outgoingLight+=(vec3(1.,.93,.6)*ra*2.1+vec3(1.,.55,.08)*he*he*.75)*(.35+1.25*racha);\n#include <opaque_fragment>'); }; mp.customProgramCacheKey = () => 'pedraRachada';
    const gp = pedra(23, { musgo: .12, tons: TONS, verde: ['#3b6fb0', '#8fe0ff'], achata: .92, detalhe: 5 }); this.pedra = new THREE.Mesh(gp, mp); this.pedra.scale.set(.86, .92, .78);
    const mc = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .74, envMapIntensity: .8 }), gs = [3, 8, 14].map(s => pedra(s, { musgo: 0, tons: TONS, achata: .9, detalhe: 1 })); this.pedacos = Array.from({ length: 11 }, (_, i) => new THREE.Mesh(gs[i % 3], mc));
    const B = bau(), mb = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .5, metalness: .12, envMapIntensity: 1.1 }), corpo = new THREE.Mesh(B.corpo, mb); this.tampa = new THREE.Mesh(B.tampa, mb); this.tampa.position.set(0, .5, -.31); this.bau = new THREE.Group(); this.bau.add(corpo, this.tampa); this.bau.scale.setScalar(1.12);
    this.joia = new THREE.Mesh(amuleto(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .26, metalness: .5, envMapIntensity: 2.2, emissive: '#6a4a10', emissiveIntensity: .35 })); this.materiais = [mp, mc, mb, this.joia.material]; this.formas = [gp, ...gs, B.corpo, B.tampa, this.joia.geometry];
    this.todos = [this.pedra, ...this.pedacos, this.bau, this.joia]; for (const o of this.todos) { o.traverse(q => { if (q.isMesh) q.castShadow = q.receiveShadow = true; }); o.visible = false; L.cena.add(o); } this.pedra.position.set(x, 0, z); this.bau.position.set(x, 0, z + .1); this.bau.rotation.y = -.22;
  }
  /** no começo de cada tentativa. novo = a pessoa ainda não tem o amuleto */
  poe(novo) { this.novo = novo; this.quem = null; this.tinido = 0; this.estado = 'pedra'; this.golpes = 0; this.uR.value = this.alvoR = .2; this.treme = this.t = 0; this.pedra.visible = true; this.pedra.rotation.set(0, 0, 0); this.L.vasos.push(this.alvo = { x: this.x, z: this.z, raio: .95, m: this.pedra, quebrado: false, aoBater: () => this.bate() }); }
  bate() {
    if (this.estado !== 'pedra' || this.treme > .16) return; const L = this.L, H = L.heroi, l = Math.hypot(H.x - this.x, H.z - this.z) || 1, d = { x: (this.x - H.x) / l, z: (this.z - H.z) / l }, p = v(this.x - d.x * .6, .75, this.z - d.z * .6 + .1); this.quem = H; this.golpes++; this.treme = .22; this.alvoR = [.2, .5, .85, 1][this.golpes]; L.som.pedra(1); L.fx.lascas(p, 1.1, 14, [...TONS.map(rgb), OURO], .7, { x: -d.x, z: .4 }); L.fx.impacto(p, 1.15, OURO, null, BRANCO); L.fx.poeira(v(this.x, 0, this.z + .4), 1, 8); L.tremor = Math.max(L.tremor, .1); L.som.tin();
    if (this.golpes < 3) return; this.estado = 'abre'; this.t = 0; this.alvo.quebrado = true; this.pedra.visible = false; this.bau.visible = true; this.tampa.rotation.x = 0; const c = v(this.x, .7, this.z); L.som.explode(.5); L.som.pedra(1.7); L.som.premio(); L.tremor = Math.max(L.tremor, .32); L.congela = Math.max(L.congela, .1); L.fx.impacto(c, 2.6, OURO, null, BRANCO); L.fx.raios(c, 3.4, 44, OURO, .6, .07); L.fx.anel(v(this.x, .04, this.z), .5, 6, .55, OURO); L.fx.poeira(v(this.x, 0, this.z), 2, 18); L.ev('achouBau', this);
    this.cacos = this.pedacos.map((m, i) => { const a = TAU * i / 11 + ac(-.2, .2), r = ac(.2, .5), e = ac(.2, .42); m.visible = true; m.scale.setScalar(e); m.position.set(this.x + Math.cos(a) * r, .3 + .8 * sorte(i * 3), this.z + Math.sin(a) * r); return { m, e, vx: Math.cos(a) * ac(1.6, 3.4), vz: Math.sin(a) * ac(.6, 1.6), vy: ac(3.2, 6), gx: ac(-9, 9), gz: ac(-9, 9), t: 0, dura: ac(1.6, 2.4) }; });
  }
  passo(dt) {
    const L = this.L, H = this.quem || L.heroi; this.t += dt; this.treme = Math.max(0, this.treme - dt); this.uR.value += (this.alvoR - this.uR.value) * Math.min(1, dt * 14);
    if (this.estado === 'pedra' && H.vida > 0) { const d = Math.hypot(H.x - this.x, H.z - this.z); if (d < 4.2 && (this.tinido -= dt) <= 0) { this.tinido = 1.9; L.som.tin(); const a = v(this.x + ac(-.5, .4), ac(.45, 1), this.z + .62); L.fx.brilho(a, 1.5, .5, OURO, 1, ESTRELA); L.fx.brilho(a, 1.2, .4, BRANCO, .8, ESTRELA); } }
    for (const q of this.cacos) { q.t += dt; q.vy -= 13 * dt; const p = q.m.position; p.x += q.vx * dt; p.y += q.vy * dt; p.z = Math.max(-3.9, p.z + q.vz * dt); q.m.rotation.x += q.gx * dt; q.m.rotation.z += q.gz * dt; const r = q.e * .45; if (p.y < r) { p.y = r; q.vy = Math.abs(q.vy) > 1.4 ? -q.vy * .34 : 0; q.vx *= .5; q.vz *= .5; q.gx *= .4; q.gz *= .4; } const k = 1 - suave(q.dura - .3, q.dura, q.t); q.m.scale.setScalar(Math.max(.001, q.e * k)); if (q.t > q.dura) { q.m.visible = false; q.foi = true; } } this.cacos = this.cacos.filter(q => !q.foi);
    if (this.estado !== 'abre') return; const t = this.t, c = v(this.x, .62, this.z + .1); this.tampa.rotation.x = -1.95 * pula((t - .42) / .4); if (t > .42 && !this.abriu) { this.abriu = true; L.som.pronto(); L.fx.raios(c, 2.6, 30, OURO, .6, .05); L.fx.brilho(c, 3, .6, OURO, .9); }
    if (!this.novo) { if (t > .8 && !this.deu) { this.deu = true; for (const q of ['vida', 'vida', 'energia', ...Array(22).fill('moeda')]) L.solta(c, q, 1.7); } return; }
    // o amuleto sobe do baú, mostra as duas faces e vai para o peito de quem achou
    const J = this.joia, sobe = suave(.75, 1.7, t), vai = suave(2.5, 2.95, t); if (t > .7 && t < 3.1) { J.visible = true; J.scale.setScalar(1.75 * suave(.7, 1.1, t) * (1 - .6 * vai)); J.position.set(mix(this.x, H.x, vai), mix(mix(.4, 1.62, sobe) + .05 * Math.sin(t * 5), 1.15 + H.y, vai), mix(this.z + .15, H.z + .1, vai)); J.rotation.y = t * 3.4 + 14 * vai; } if (t > .85 && !this.cantou) { this.cantou = true; L.som.amuleto(); }
    if (t >= 2.95 && !this.deu) { this.deu = true; J.visible = false; const p = v(H.x, 1.15 + H.y, H.z); L.fx.impacto(p, 2.2, AZUL, null, BRANCO); L.fx.raios(p, 3, 40, OURO, .6, .06); L.fx.anel(v(H.x, .04, H.z), .4, 5, .6, OURO); L.fx.raio(v(H.x + .6, 6.5, H.z - .6), p, .16, AZUL, .3, .3, 14); L.som.choque(); H.cura(40); L.ev('ganhouAmuleto', this); }
  }
  desenha() {
    const { fx, t } = this.L, { quadros, riscos } = fx, c = v(this.x, .62, this.z); if (this.estado === 'fora') return;
    if (this.estado === 'pedra') { const k = this.uR.value, s = this.treme * .22; this.pedra.position.set(this.x + Math.sin(t * 91) * s, 0, this.z + Math.sin(t * 77) * s * .5); this.pedra.rotation.z = Math.sin(t * 83) * s * .5; quadros.poe(v(this.x, .6, this.z + .5), 2.3, OURO, (.1 + .3 * k) * (.8 + .2 * Math.sin(t * 2.3))); quadros.poe(v(this.x, .03, this.z + .7), 2.4, OURO, .12 + .3 * k, HALO + 10); return; }
    const k = suave(.4, .7, this.t), f = k * (this.novo ? mix(1, .35, suave(2.6, 3.4, this.t)) : mix(1, .35, suave(1, 2.4, this.t))); quadros.poe(c, 2.6, OURO, .75 * f); quadros.poe(c, 3.4, OURO, .6 * f, RAIOS, t * .5); quadros.poe(v(this.x, .55, this.z + .1), 1.1, BRANCO, .6 * f); for (let i = 0; i < 10; i++) { const w = t * .7 + sorte(i), n = Math.floor(w), u = w - n, x = this.x + (sorte(i * 3 + n) - .5) * .9, z = this.z + (sorte(i * 5 + n) - .5) * .4; riscos.poe(v(x, .5 + 1.6 * u, z), v(x, .62 + 1.6 * u, z), .04, i % 3 ? OURO : BRANCO, f * Math.sin(Math.PI * u)); } if (fx.luz.f < 5 * f) { fx.luz.p.set(this.x, 1, this.z + .7); fx.luz.cor = OURO; fx.luz.f = 5 * f; }
    if (this.joia.visible) { const p = this.joia.position, g = suave(.8, 1.4, this.t); quadros.poe(p, 2.1, OURO, .75 * g); quadros.poe(p, 3.2, OURO, .8 * g, RAIOS, t * .9); quadros.poe(p, 2.5, AZUL, .6 * g, RAIOS, -t * 1.3); quadros.poe(p, .9, BRANCO, .5 * g, ESTRELA, t); }
  }
  /** no ensaio da fase tudo aparece uma vez ao lado do lutador, para a placa de vídeo já conhecer */
  ensaia(vai, x, z) { if (vai) { this.todos.forEach((o, i) => { o.visible = true; o.position.set(x - 1.5 + i * .25, 0, z - .8); if (i && i < 12) o.scale.setScalar(.3); }); return; } this.limpa(); this.pedra.position.set(this.x, 0, this.z); this.bau.position.set(this.x, 0, this.z + .1); }
  limpa() { this.estado = 'fora'; this.cacos = []; this.abriu = this.deu = this.cantou = false; for (const o of this.todos) o.visible = false; }
  fim() { for (const o of this.todos) o.removeFromParent(); for (const q of [...this.materiais, ...this.formas]) q.dispose(); }
}
