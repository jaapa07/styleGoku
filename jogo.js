// O jogo: carrega tudo, move a câmera, roda o roteiro da fase e troca as telas.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import { Lutador, abrir, baixar } from './lutador.js';
import { criarFaiscas, criarPoder, v, rgb } from './efeitos.js';
import { fazCorpo } from './bonecos.js';
import { Luta, Heroi } from './luta.js';
import { fazBoneco, fazRival, perigosDa, raioDoCeu } from './tempestade.js';
import './sombras.js';
import { corpoDeChefe } from './brejo.js';
import { baixaMonstros } from './bichos.js';
import { LUTADORES, ORDEM, rivalDe } from './lutadores.js';
import { FASES } from './fases.js';
import { guardado, grava, livre as livreSo, faseLivre as faseLivreSo, libera, venceuFase, temPoder } from './guardado.js';
/** numa sala com um amigo, todos os lutadores ficam liberados */
let amigo = null; const livre = id => !!amigo?.naSala || livreSo(id), faseLivre = f => !!(amigo?.naSala && !amigo.dono) || faseLivreSo(f);
import { criarControle } from './controle.js';
import { criarSom } from './som.js';
import { criarPainel, mil } from './painel.js';
import { sorteia, MELHORIAS } from './melhorias.js';
import { acaso, semeia, aParte, ondeEsta } from './acaso.js';
import { exatas } from './exato.js';
import { criarAmigo } from './amigo.js';
import { tinta } from './poderes.js';
import { finaliza, derruba, toma } from './finais.js';
import { criarLeva } from './leva.js';
import { limite, mix, segue, suave, sorte, giro, cor, mistura } from './util.js';

const $ = s => document.querySelector(s), raiz = $('#jogo'), tela = $('#tela'), calmo = matchMedia('(prefers-reduced-motion: reduce)').matches, bolso = matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 700, leve = bolso || (navigator.deviceMemory || 8) <= 3;
const PESO = 3400000, carga = (k, texto) => { $('#medidor').style.setProperty('--k', limite(k).toFixed(3)); if (texto) $('#quanto').textContent = texto; }, respira = () => new Promise(r => setTimeout(r, 16));

/* ---------- desenho ---------- */
/** cada modelo é baixado uma vez só. Quem entra na luta é uma cópia: os ossos são dela, a malha e as pinturas são as mesmas */
const modelos = {}, falas = {}, rosto = arq => `retratos/chibi_${arq}.webp`;
const modelo = (arq, conta) => modelos[arq] ??= baixar(`lutadores/chibi_${arq}.glb.json`, conta).then(abrir).catch(e => { delete modelos[arq]; throw e; });
const gestos = (arq, qual) => falas[qual + arq] ??= fetch(`lutadores/${qual}_${arq}.json`).then(r => { if (!r.ok) throw new Error('Faltaram os movimentos de ' + arq); return r.json(); }).catch(e => { delete falas[qual + arq]; throw e; });
let etapa = FASES.find(f => f.id === guardado.fase && faseLivre(f)) || FASES[0]; const primeiro = livre(guardado.escolhido) ? guardado.escolhido : 'serpente', F1 = LUTADORES[primeiro];
$('#medidor img').src = rosto(F1.arquivo); modelo(F1.arquivo, n => carga(.06 + .62 * n / PESO, 'Chamando o ' + F1.nome)).catch(() => {}); for (const q of F1.arquivo === 'serpente' ? ['mov'] : ['mov', 'mais']) gestos(F1.arquivo, q).catch(() => {});
await respira();
const pintor = new THREE.WebGLRenderer({ canvas: tela, antialias: true, powerPreference: 'high-performance' }); pintor.toneMapping = THREE.ACESFilmicToneMapping; pintor.toneMappingExposure = .74; pintor.shadowMap.enabled = true; pintor.shadowMap.type = THREE.PCFShadowMap; pintor.info.autoReset = true;
const cena = new THREE.Scene(), camera = new THREE.PerspectiveCamera(36, 1, .1, 320); { const g = new THREE.PMREMGenerator(pintor); cena.environment = g.fromScene(new RoomEnvironment(), .04).texture; cena.environmentIntensity = .24; g.dispose(); }
/** um cenário de cada vez na memória */
let mundo = null; const obra = etapa.mundo(); obra.catch(() => {});
async function montaMundo(f) {
  const [{ criarMundo }] = await Promise.all([f.mundo(), f.monstros && baixaMonstros(f.monstros)]); mundo?.desmonta(); mundo = null; await respira(); mundo = criarMundo(cena, { leve, calmo }); mundo.aoTrovejar = (forte, longe) => som.trovoada(forte, longe); const sol = mundo.sol; sol.castShadow = true; sol.shadow.mapSize.setScalar(leve ? 1024 : 2048); Object.assign(sol.shadow.camera, { left: -10, right: 10, top: 9, bottom: -9, near: .5, far: 26 }); sol.shadow.camera.updateProjectionMatrix(); sol.shadow.bias = -.0006; sol.shadow.normalBias = .02;
}
await montaMundo(etapa);
const lampada = new THREE.PointLight('#ffffff', 0, 9, 1.6); cena.add(lampada);
await respira();

/* ---------- resolução: cai sozinha se o aparelho não acompanhar ---------- */
const teto = Math.min(devicePixelRatio || 1, leve ? 1.75 : 2); let escala = teto, L_ = 1, A_ = 1; const ritmo = { soma: 0, n: 0, bons: 0 };
function mede() { L_ = raiz.clientWidth || 1; A_ = raiz.clientHeight || 1; pintor.setPixelRatio(escala); pintor.setSize(L_, A_, false); camera.aspect = L_ / A_; const q = camera.view; if (q?.enabled) camera.setViewOffset(L_, A_, 0, Math.round(q.offsetY / q.fullHeight * A_), L_, A_); else camera.updateProjectionMatrix(); }
mede(); addEventListener('resize', () => { mede(); controle.casa(); if (estado === 'vitoria') enquadra(); enquadraInicio(); });
function ajusta(ms) { if (ms > 250) return; ritmo.soma += ms; ritmo.n++; if (ritmo.soma < 900) return; const m = ritmo.soma / ritmo.n; ritmo.soma = ritmo.n = 0; if (m > 23.5 && escala > .7) { escala = Math.max(.7, escala * (m > 34 ? .78 : .88)); ritmo.bons = 0; mede(); } else if (m < 17.6 && escala < teto && ++ritmo.bons > 8) { escala = Math.min(teto, escala * 1.08); ritmo.bons = 0; mede(); } }

/* ---------- peças do jogo ---------- */
const som = criarSom(), painel = criarPainel(raiz, { calmo }), fx = criarFaiscas(cena); fx.dt = 0;
const L = new Luta({ cena, fx, som, ev: (n, d) => evento[n]?.(d) }); L.brando = 1;
/** a roupa dos bonecos e os perigos mudam com a fase */
const arma = () => { L.pele = etapa.pele || ''; L.perigos = perigosDa(etapa.id, L, mundo); }; arma();
/** corpo, movimentos e poder de um lutador. mais = os movimentos que só quem joga usa */
async function pecas(R, op, mais) {
  const g = await modelo(R.arquivo), c = clone(g.scene); c.traverse(o => { if (o.isMesh) o.material = Array.isArray(o.material) ? o.material.map(m => m.clone()) : o.material.clone(); });
  const corpo = new Lutador({ scene: c, animations: g.animations }, { cores: R.cores, contorno: R.contorno, tinta: R.tinta, ...(op.espelha && R.alto ? { alto: R.alto } : {}), ...op }).junta(await gestos(R.arquivo, 'mov')), gp = new THREE.Group(); if (mais ? R.arquivo !== 'serpente' : R.arquivo === 'serpente') corpo.junta(await gestos(R.arquivo, 'mais')); corpo.grupo.visible = false; cena.add(corpo.grupo, gp); return { corpo, gp, poder: criarPoder(gp, { cores: R.cores, marca: R.marca, golpe: R.golpe }) };
}
const p1 = await pecas(F1, {}, true); carga(.74, 'Aquecendo os punhos'); await respira(); const herois = { [primeiro]: Promise.resolve(p1) }, H = L.heroi = new Heroi(L, primeiro, p1); L.herois = [H];
/** partida com um amigo pela internet: { eu: 0 ou 1, her: [lutadores], ... }; null quando a pessoa joga sozinha. A = o lutador do amigo */
let juntos = null, A = null;
const tmp = new THREE.Vector3(), naTela = p => { tmp.copy(p).project(camera); return { x: tmp.x, y: tmp.y }; };
L.numero = (p, n, tipo) => painel.numero(naTela(p), n, tipo); const palavra = (p, t, tipo = 'texto') => painel.numero(naTela(p), t, tipo), treme = ms => { if (juntos && L.heroi !== H) return; try { navigator.vibrate?.(ms); } catch {} };
const controle = criarControle({ tela, alavanca: $('#alavanca'), base: $('#base'), bola: $('#bola'), botoes: [...document.querySelectorAll('#botoes button')], em: (n, d) => comando[n]?.(d) }); painel.modo(controle.modo);

/* ---------- o que acontece na luta aparece aqui ---------- */
/** dicas que aparecem sozinhas na primeira vez que a coisa acontece */
const sabe = new Set(), avisa = (k, dura = 4) => { if (sabe.has(k)) return; sabe.add(k); painel.avisa(k, dura); }, vezes = {}, raro = (k, t) => { if (L.t - (vezes[k] ?? -99) < t && L.t >= vezes[k]) return false; vezes[k] = L.t; return true; }, depois = [];
let aCadaPasso = null, rival = null, clarao = 0, corClarao = '#ffffff', chute = 0;
const evento = {
  combo(n) { painel.combo(n); if (n > 1) som.combo(n); if (!n) painel.faixa(1); }, faixa(n) { painel.faixa(n); som.faixa(n); fx.anel(v(L.heroi.x, .04, L.heroi.z), .4, 2.6 + .5 * n, .4, [1, 1, .6]); },
  fez(m) { J.fez.add(m); }, pote() {}, guardou(q) { painel.guardou(q); if (painel.dicaAtual === 'guardar') painel.dica(null); }, perdeu(q) { painel.perdeu(q); palavra(v(L.heroi.x, 2.3, L.heroi.z), '-' + mil(q), 'perdeu'); },
  tempo({ p }) { palavra(p.setY(2.1), 'Em cheio!', 'cheio'); treme(45); clarao = .22; corClarao = '#ffd23d'; }, curou(q) { painel.numero(naTela(v(L.heroi.x, 1.9, L.heroi.z)), '+' + Math.round(q), 'cura'); },
  bolada() {}, abriuBolada(q) { som.premio(); palavra(v(q.x, 1.7, q.z), 'Bolada!', 'cheio'); treme(60); }, estouro({ p, dois }) { if (dois) palavra(p, 'Reação!', 'cheio'); }, amigo({ p }) { palavra(p, 'Fogo amigo!'); },
  ouro() { if (juntos && L.heroi !== H) return; som.ouro(); som.toca('ouro', { sobe: .02, desce: .15 }); painel.grito('Invencível!', '', { cor: '#ffd23d', dura: 1.1, alto: true }); clarao = .7; corClarao = '#ffd23d'; chute = 1; treme(120); }, segundo(n) { if (juntos && L.heroi !== H) return; if (n > 0 && n <= 3) som.tique(n); }, ouroFim() { if (juntos && L.heroi !== H) return; som.acaba(); som.toca(etapa.musica, { sobe: .9, desce: .5 }); },
  cerco({ sobe }) { som.cerco(sobe); L.tremor = Math.max(L.tremor, sobe ? .45 : .22); if (sobe) { clarao = .3; corClarao = '#ff5a1c'; treme(90); } else painel.grito('A lava avança', '', { cor: '#ff9a3a', dura: 2, canto: true }); }, queimou() {},
  apanhou({ dano }) { if (juntos && L.heroi !== H) return; painel.apanhou(dano); treme(dano > 12 ? 60 : 30); },
  perfeito({ p, bola }) { J.defesas++; L.perfeitos++; if (!bola) palavra(p.setY(1.9), 'Perfeito!'); treme(25); },
  bloqueio() { J.defesas++; }, desvio() { palavra(v(L.heroi.x, 2, L.heroi.z), 'Desviou!'); }, guardaQuebrada({ p }) { palavra(p.setY(2), 'Guarda quebrada'); },
  semEnergia() { if (juntos && L.heroi !== H) return; som.falta(); palavra(v(L.heroi.x, 2.05, L.heroi.z), 'Sem energia'); }, rebateu({ p }) { J.rebateu = true; palavra(p.setY(1.9), 'Devolveu!'); },
  poder() { J.usouPoder = true; }, roubou() { J.usouRoubo = true; if (painel.dicaAtual === 'roubo') painel.dica(null); }, rouboPronto() { if (juntos && L.heroi !== H) return; som.pronto(); avisa('roubo', 4.5); }, semRoubo() { if (juntos && L.heroi !== H) return; som.falta(); palavra(v(L.heroi.x, 2.05, L.heroi.z), 'Bata mais para recarregar'); }, semTroca() { som.falta(); }, trocou() { J.trocou = true; painel.heroi(H.f, rosto(H.f.arquivo)); painel.par(H.parceiro && { F: LUTADORES[H.parceiro.id], cara: rosto(LUTADORES[H.parceiro.id].arquivo) }); painel.poder(H.roubado?.f, H.roubado?.id); treme(40); if (painel.dicaAtual === 'troca') painel.dica(null); },
  encontro({ nome, cor: c }) { painel.semNumeros(); painel.grito(nome, 'Dois poderes juntos', { cor: `rgb(${c.map(x => Math.round(255 * Math.min(1, x))).join()})`, dura: 1.5, alto: true }); clarao = .6; corClarao = '#ffffff'; chute = 1; treme(160); L.encontros = (L.encontros || 0) + 1; J.juntou = true; }, acabou() {}, explode() { chute = 1; treme(80); }, quebrou(r) { palavra(v(r.x, 2.1, r.z), 'Quebrou a guarda!'); }, tonteou(b) { palavra(v(b.x, b.alto + .2, b.z), 'Tonto!'); },
  bonus() {}, derrota() { perdeu(); }, caiu() { som.toca(null); },
  // com um amigo na partida
  amigoCaiu(h) { som.falta(); L.tremor = Math.max(L.tremor, .3); painel.avisa(h === H ? 'caido' : 'ajudar', 6); }, levantou(h) { palavra(v(h.x, 2.1, h.z), 'De pé!', 'cheio'); som.pronto(); if (/ajudar|caido/.test(painel.dicaAtual)) painel.dica(null, true); },
  // montanha da tempestade
  alto(b) { if (raro('alto', 1.5)) palavra(v(b.x, b.y + b.alto + .35, b.z), 'Muito alto!'); }, costas(b) { if (raro('costas', 1.2)) palavra(v(b.x, 2.1, b.z), 'Pelas costas!'); }, partiu(b) { palavra(v(b.x, 2.2, b.z), 'Quebrou o escudo!', 'cheio'); treme(45); }, fincou(b) { if (raro('fincou', 2.5)) palavra(v(b.x, 1.9, b.z), 'Fincou o bico!'); }, derrubou(b) { if (raro('derrubou', 2)) palavra(v(b.x, b.y + 1.9, b.z), 'O vento derrubou!'); },
  certeiro({ p, n }) { palavra(p, n > 1 ? 'Raio certeiro x' + n + '!' : 'Raio certeiro!', 'cheio'); L.soma(500 * n * L.vezes); treme(40); }, curto({ p }) { palavra(p, 'Curto-circuito!', 'cheio'); }, levouChoque() { if (raro('choque', 1.5)) palavra(v(L.heroi.x, 2.1, L.heroi.z), 'Choque!'); }, vento() { avisa('vento', 3.6); }, tambores() { avisa('tambores', 4.6); }, some() { avisa('some', 4); }, redoma(r) { palavra(v(r.x, 2.2, r.z), 'Protegido!'); }, cansou(r) { palavra(v(r.x, r.alto + .5, r.z), 'Cansou: agora!', 'cheio'); },
  achouBau() { treme(90); clarao = .3; corClarao = '#ffd23d'; }, ganhouAmuleto() { if (!guardado.baus.includes('amuleto')) { guardado.baus.push('amuleto'); grava(); } L.amuleto = true; painel.amuleto('tem', true); painel.grito('Amuleto do trovão', 'Se você cair, ele levanta você uma vez', { cor: '#ffd23d', dura: 3.6, alto: true }); clarao = .5; corClarao = '#9fd8ff'; som.premio(); treme(140); },
  // pântano dos monstros
  casco(b) { if (raro('casco', 1.6)) palavra(v(b.x, 1.7, b.z), 'Casco duro!'); }, cravou(b) { if (raro('cravou', 1.4)) palavra(v(b.x, b.alto + .3, b.z), 'Preso: agora!', 'cheio'); }, bateuParede(b) { palavra(v(b.x, 1.9, b.z), 'Bateu na parede!', 'cheio'); treme(45); }, bomba({ p, n }) { if (n) { palavra(p, n > 1 ? 'Bum x' + n + '!' : 'Bum!', 'cheio'); L.soma(400 * n * L.vezes); } treme(70); chute = Math.max(chute, .5); },
  cabeca({ p, n }) { L.soma(2500); painel.semNumeros(); if (n > 1) painel.grito('Menos uma!', n === 2 ? 'Faltam duas cabeças' : '', { cor: '#fff0c0', dura: 1.6, alto: true }); clarao = .5; corClarao = '#dffff4'; L.lento = { k: .3, t: calmo && !juntos ? .3 : .7 }; som.gongo(); treme(120); },
  // castelo das sombras
  vazio(b) { if (raro('vazio', 1.6)) palavra(v(b.x, 2.1, b.z), 'Errou o bote!'); }, partiuDuas(b) { if (raro('duas', 1.5)) palavra(v(b.x, 2, b.z), 'Virou duas!'); }, guardado(b) { if (raro('guardado', 1.6)) palavra(v(b.x, b.alto + .35, b.z), 'Protegido pela lanterna!'); }, apagou(b) { palavra(v(b.x, 2.1, b.z), 'Apagou a lanterna!', 'cheio'); }, lamina({ p }) { if (raro('lamina', 2.2)) palavra(p, 'Lâmina certeira!', 'cheio'); L.soma(150 * L.vezes); },
  acendeu({ p, n, total }) { palavra(p, n < total ? `Acesa: ${n} de ${total}` : 'Tudo aceso!', n < total ? 'texto' : 'cheio'); treme(30); }, imagens() { avisa('imagens', 4); }, achou(r) { palavra(v(r.x, r.alto + .3, r.z), 'Achou!', 'cheio'); treme(60); }, falso(q) { if (raro('falso', .8)) palavra(v(q.x, 2.4, q.z), 'Era falso!'); }, eclipse() { sabe.delete('eclipse'); avisa('eclipse', 5.5); }, noEscuro(r) { if (raro('noEscuro', 1.2)) palavra(v(r.x, r.alto + .5, r.z), 'Acenda as lanternas!'); },
  furia(r) { painel.semNumeros(); painel.grito('Fúria!', r.r.grito, { cor: r.r.cores[1], dura: 1.5 }); r.larga(); r.tChuva = 0; clarao = .5; corClarao = r.r.cores[1]; L.tremor = .5; som.explode(1); som.gongo(); if (r.desperta) return r.desperta(); fx.anel(v(r.x, .04, r.z), .6, 9, .7, rgb('#ff8420')); fx.nuvem(v(r.x, .8, r.z), 1.4, 18, 2, .9, 1.2); },
  caiuRival(r) { L.lento = { k: .2, t: calmo && !juntos ? .5 : 1.15 }; L.congela = .16; L.tremor = .5; clarao = .55; corClarao = '#ffffff'; som.explode(1); som.gongo(); treme(140); },
};

/** o amuleto do trovão: uma vez por tentativa, quem cairia de vez levanta com um raio */
L.salva = h => { if (!L.amuleto) return false; L.amuleto = false; h.vida = Math.round(h.vidaMax * .4); depois.push(() => {
  raioDoCeu(L, h.x, h.z, 1.35); som.choque(); som.trovoada(1, 0); som.amuleto(); painel.amuleto('gasto'); painel.semNumeros(); painel.grito('De pé!', 'O amuleto levantou você', { cor: '#ffd23d', dura: 1.8, alto: true }); clarao = .7; corClarao = '#9fd8ff'; L.lento = { k: .3, t: .7 }; L.tremor = .45; treme(160);
  for (const b of [...L.inimigos]) { const l = h.dist(b) || 1; if (b.morto || b.intocavel || l > 3.8) continue; b.leva(24, { d: { x: (b.x - h.x) / l, z: (b.z - h.z) / l }, forca: 7, lanca: true, quebra: true, ponto: v(b.x, 1 + b.y, b.z), i: 2, tipo: 'raio' }); }
}); return true; };

/* ---------- rivais: baixam enquanto a pessoa joga ---------- */
const prontos = {}, pedidos = {}, chave = R => R.id + (R.sombra ? ' sombra ' + R.de : ''), corRival = r => ({ cor: r.cores[1], cor2: mistura(r.cores[2], '#120608', .35), cor3: r.cores[2] });
/** quem o rival enfrenta: se ele for igual ao parceiro, é o reflexo do parceiro que aparece */
const contra = id => { if (juntos) return juntos.her.includes(id) ? id : juntos.her[0]; const P = parDe(), F = id === 'barbaro' || LUTADORES[id] ? id : ''; return P && F === P ? P : dupla.capitao; };
const prepara = id => { const R = rivalDe(id, contra(id)), k = chave(R); return pedidos[k] ??= (async () => { if (R.bicho) { const corpo = corpoDeChefe(cena, R.bicho), g = corpo.grupo; g.position.y = -60; await aquece(g); await new Promise(r => setTimeout(r, 60)); g.visible = false; g.position.y = 0; prontos[k] = { corpo, gp: new THREE.Group(), poder: { quadro() {}, luz: { intensity: 0, color: new THREE.Color() } } }; return; } const p = await pecas(R, { espelha: true, sombra: R.sombra }); if (R.copias) { p.corpo.copias = []; for (let i = 0; i < R.copias; i++) { const q = await pecas(R, { espelha: true, sombra: R.sombra }); q.corpo.grupo.traverse(o => { o.castShadow = false; }); cena.remove(q.gp); q.poder.quadro(0, {}); p.corpo.copias.push(q.corpo); } } await aquece(p.corpo.grupo); await mostraLonge(p.corpo, p.poder, p.gp, R.golpe); prontos[k] = p; })().catch(e => { console.warn(e); delete pedidos[k]; }); };
/** deixa prontos, um por vez, os rivais desta fase para o lutador de agora */
const guardaRival = q => { q.corpo.grupo.visible = false; q.poder.quadro(0, {}); for (const c of q.corpo.copias || []) c.grupo.visible = false; };
let naFila = 0; async function adianta() { const n = ++naFila; for (const id of etapa.rivais) { if (n !== naFila) return; await prepara(id); } }
/** corpo de um lutador para quem joga, pronto para entrar em cena sem engasgo */
const heroiDe = id => herois[id] ??= (async () => { const F = LUTADORES[id], p = await pecas(F, {}, true); await aquece(p.corpo.grupo); await mostraLonge(p.corpo, p.poder, p.gp, F.golpe); return p; })().catch(e => { delete herois[id]; throw e; });
/** alguns quadros fora da vista, para o modelo e as peças do poder já estarem na placa de vídeo quando o rival entrar */
const dadosDoPoder = (C, golpe) => ({ ev: C.ev.power, origem: C.origem, golpe, alvo: v(0, 1, 3), maos: v(0, 1, .4) }), tudoAceso = (C, c, d) => ({ rastro: { t: .3, x: C.rastros }, corte: { t: .31, l: C.golpe.frontal }, aura: { t: .5, k: .5 }, carga: { t: 1.2, x: c }, poder: { d, F: 1, x: c, maos: C.rastros.maos, t: 2.6 }, escudo: { abre: .6, bate: .1, forca: 1 } });
async function mostraLonge(C, poder, gp, golpe) { const g = C.grupo, c = dadosDoPoder(C, golpe); g.position.y = gp.position.y = -60; g.visible = true; for (const d of [.12, .5, 1.1]) { poder.quadro(.5, tudoAceso(C, c, d)); await new Promise(r => setTimeout(r, 45)); } poder.quadro(0, {}); g.visible = false; g.position.y = gp.position.y = 0; }
/** compila e envia as texturas antes de precisar, para o jogo não engasgar na hora */
async function aquece(o, conta = () => {}) {
  const ts = new Set(); o.traverse(q => [q.material].flat().forEach(m => { if (m) for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'emissiveMap']) if (m[k]) ts.add(m[k]); })); let i = 0; for (const t of ts) { pintor.initTexture(t); conta(.35 * ++i / ts.size); await respira(); }
  pintor.compile(cena, camera); for (const ate = performance.now() + 15000; performance.now() < ate;) { const l = pintor.info.programs, n = l.filter(p => p.isReady()).length; conta(.35 + .65 * n / (l.length || 1)); if (n >= l.length) break; await respira(); }
}
/** ensaio: desenha a fase inteira e um de cada coisa, uma vez, atrás da tela de carregamento. Os bonecos do elenco ficam guardados para os programas deles não serem apagados */
const elenco = [], poeElenco = (x, z) => { while (elenco.length) elenco.pop().fim(); etapa.elenco.forEach((t, i, l) => { const b = fazCorpo(cena, t, L.pele); b.aplica(x + (i - (l.length - 1) / 2) * (l.length > 3 ? .7 : 1.4), 0, z, 0); elenco.push(b); }); for (const q of L.perigos) q.ensaia?.(true, x, z); };
async function ensaio(conta = k => carga(.80 + .17 * k)) {
  const { x, z } = H, p = v(x, 1, z), q = v(x + 1, 1.2, z), B = [1, 1, 1], d = { x: 1, z: 0 }; poeElenco(x, -1);
  for (let i = 0; i < 3; i++) L.poeVaso(x - 1 + i, 1.2); L.solta(p, 'vida'); L.solta(p, 'energia'); L.solta(p, 'moeda'); L.poeEscama(x + 1, .5); L.cerco.m.visible = true; for (const t of ['ripa', 'feixe', 'caco']) L.pedacos.solta(t, p, 6, ['#ffffff']); L.pedacos.passo(1 / 60); { const m = L.cristais; m.count = 1; m.setMatrixAt(0, new THREE.Matrix4().makeTranslation(x, 0, z)); m.visible = true; } L.avisos.poe({ x, z, r: 1, dura: 2 }); L.avisos.poe({ x, z, r: .8, c: 3, dura: 2 }); L.avisos.passo(1 / 60);
  fx.impacto(p, 1, B, d); fx.nuvem(p, 1); fx.poeira(p, 1); fx.anel(p, .5, 2, .5, B); fx.lascas(p, 1, 8, B); fx.corta(1, p, q, .1, B); fx.quadro(1 / 60);
  H.poder.quadro(.5, tudoAceso(H.corpo, dadosDoPoder(H.corpo, H.f.golpe), .35)); mundo.atualizar(0, cam.x, camera, p); mundo.veu(.5); lampada.intensity = 4;
  await aquece(cena, conta); const longe = []; cena.traverse(o => { if (o.isMesh && o.frustumCulled) { o.frustumCulled = false; longe.push(o); } }); pintor.render(cena, camera); for (const o of longe) o.frustumCulled = true; await respira();
  const vs = new Set(L.vasos.map(q => q.m)), semSombra = []; cena.traverse(o => { if (o.isMesh && o.castShadow && !o.isSkinnedMesh && !vs.has(o)) { o.castShadow = false; semSombra.push(o); } }); pintor.render(cena, camera); for (const o of semSombra) o.castShadow = true;   // a sombra de peça com pintura logo depois de um lutador é outro programa
  for (const b of elenco) cena.remove(b.grupo); for (const q of L.perigos) q.ensaia?.(false, x, z); L.cristais.visible = false; L.limpaVasos(); mundo.veu(0); lampada.intensity = 0; H.poder.quadro(0, {}); abertura();
}

/* ---------- o que ele leva: o parceiro da dupla e o poder tomado ---------- */
const dupla = { capitao: primeiro }, fontes = {}, parDe = () => guardado.par && guardado.par !== dupla.capitao && livre(guardado.par) ? guardado.par : '', poderDe = () => guardado.poder && temPoder(guardado.poder) ? guardado.poder : '';
/** as peças do poder de outro lutador, já aquecidas para não engasgar na hora */
const fonteDe = (id, vez = '') => fontes[id + vez] ??= (async () => { const f = LUTADORES[id], gp = new THREE.Group(); cena.add(gp); const w = { id, f, ...tinta(f), poder: criarPoder(gp, { cores: f.cores, marca: f.marca, golpe: f.golpe }), gp, tp: null }, C = H.corpo, c = dadosDoPoder(C, f.golpe); gp.position.y = -60; for (const d of [.12, .5, 1.1]) { w.poder.quadro(.5, tudoAceso(C, c, d)); await new Promise(r => setTimeout(r, 45)); } w.poder.quadro(0, {}); gp.position.y = 0; return w; })().catch(e => { delete fontes[id + vez]; throw e; });
/** entrega ao herói o parceiro e o poder escolhidos; o que ainda está baixando chega assim que ficar pronto */
let tEquipa = 0; async function equipa() {
  if (juntos) return;
  const n = ++tEquipa, p = poderDe(), q = parDe(); if (!q && H.parceiro) { H.parceiro = null; H.junta(); } if (!p) H.toma(null);
  try { if (p) { const w = await fonteDe(p); if (n === tEquipa) H.toma(w); } if (q && H.parceiro?.id !== q && H.id !== q) { const x = await heroiDe(q); if (n === tEquipa && H.id !== q) { x.fonte ??= { id: q, f: LUTADORES[q], ...tinta(LUTADORES[q]), poder: x.poder, gp: x.gp, tp: null }; H.parceiro = { id: q, pecas: x }; H.junta(); } } } catch (e) { console.warn(e); } if (n === tEquipa && !juntos) mostraLevo();
}
const mostraLevo = () => { painel.poder(H.roubado?.f, H.roubado?.id); painel.par(H.parceiro && { F: LUTADORES[H.parceiro.id], cara: rosto(LUTADORES[H.parceiro.id].arquivo) }); };

/* ---------- câmera ---------- */
const cam = { giro: 0, eixo: -.6, x: 0, y: 2.4, z: 9, alvo: 1.2, foco: null, meia: .2, fov: 36, limites: [-3, 30], tz: 0, sobe: 0 }; let cx = 0, vf = 1;
/** na tela deitada, a faixa que o placar, a alavanca e os botões deixam livre para a luta: [começo, fim] em fração da largura (medidas iguais às do estilo.css e do controle.js). Com o poder solto ninguém mexe nos controles: só o placar conta */
function faixaLivre(asp, solta) { if (asp <= 1.2) return null; const e = Math.max(.35 / asp + .008, .13), m = Math.min(L_, A_), dedo = controle.modo === 'toque'; if (solta) return [e, dedo ? .88 : .94]; if (!dedo) return [e, .96]; const R = limite(m * .15, 52, 70), b = limite(m * .175, 58, 82); return [Math.max(e, (Math.max(R + 22, Math.min(L_ * .147, 128)) + R) / L_ + .004), 1 - (3.2 * b + 8) / L_]; }
const CORPO = .42;   // meia largura de um lutador, com o cabelo
function moveCamera(dt, ja = false) {
  const asp = camera.aspect, tan = limite(.283 / asp, .325, .64); let x, y, z, alvo, meia = .15;   // tela em pé: abre o ângulo em vez de afastar
  if (cam.foco) { const f = cam.foco, d = asp < 1 ? f.zp ?? f.z * 1.08 : f.z, w = tan * d * asp; x = f.x - (asp < 1 ? 0 : (f.lado || 0) * w); y = asp < 1 ? f.yp ?? f.y : f.y; z = d + (f.tz || 0); alvo = asp < 1 ? f.alvop ?? f.alvo : f.alvo - (f.pe || 0) * suave(1.55, 1.1, asp); meia = f.meia ?? .2; }
  else {
    const V = mundo.mapa.vista(cam.x), larg = 2 * tan * (V.z + .3) * asp, fz = Math.max(1, 5 / larg), vivos = L.inimigos.filter(b => !b.morto && b.estado !== 'espera' && b.estado !== 'fora'); const solta = H.estado === 'poder' && !!H.fasePoder, livre = faixaLivre(asp, solta); let zoom = 1; x = H.x + (vivos.length ? 0 : H.lado * 1.15);
    if (vivos.length) { const m = vivos.reduce((s, b) => s + limite(b.x - H.x, -5, 5), 0) / vivos.length; x += limite(m * .36, -1.9, 1.9); if (rival && !rival.morto) { const d = Math.abs(rival.x - H.x); zoom = mix(.7, .92, suave(1.5, 5.4, d)); if (rival.alto > 2) zoom *= 1.1; if (controle.modo === 'toque' && asp > 1.2) zoom *= 1.03 + .11 * suave(2.5, 5, d); } else zoom = .88; } else zoom = .84;
    if (H.estado === 'poder') { const D = H.tp?.dist || H.distPoder || 4; zoom = solta ? limite((livre ? (D + CORPO * 2.2) / (livre[1] - livre[0]) : D + 1.8) / (2 * tan * (V.z * fz + .3) * asp), .66, asp < 1 ? 1.3 : livre ? 1.12 : 1) : .72; x = H.x + Math.sin(H.ang) * (solta ? D * .5 : .7) - (solta && livre ? (livre[0] + livre[1] - 1) * tan * (V.z * fz * zoom + .3) * asp : 0); meia = .09; }   // enquadra o herói e quem recebe o poder
    z = V.z * fz * zoom; alvo = mix(V.alvo * .94, V.alvo, zoom) - (fz - 1) * .55; y = V.alvo + (V.y - V.alvo) * fz * mix(1, zoom, .8); if (H.estado === 'poder' && !H.fasePoder) y -= .3;
    const w = tan * (z + .3) * asp, [a, b] = cam.limites, dedo = controle.modo === 'toque' && asp > 1.2 && !solta ? w * .17 : 0, A = a + w - Math.max(1.5, livre ? 2 * livre[0] * w : 0), B = b - w + 1.5 + dedo * 1.7; x += dedo;   // no toque a luta fica um pouco à esquerda dos botões
    x = A < B ? limite(x, A, B) : (a + b) / 2; const folga = Math.max(.2, w - .95), cabe = Math.max(.3, w - .6); x = limite(x, H.x - folga, H.x + folga);   // em tela estreita, o herói nunca sai do quadro
    const perto = vivos.reduce((m, q) => !m || H.dist(q) < H.dist(m) ? q : m, null); if (perto && Math.abs(perto.x - H.x) < folga + cabe) x = limite(x, perto.x - cabe, perto.x + cabe);   // nem quem está lutando com ele
    // o herói e quem luta com ele ficam na faixa livre. O limite afrouxa aos poucos quando o inimigo se afasta; se não couberem os dois, fica no meio, e o herói vale mais
    if (livre) {
      const kE = 1 - 2 * livre[0], kD = 2 * livre[1] - 1, s = tan * asp * (z - H.z), mira = H.tp?.alvo || H.alvo; let lo = -1e9, hi = 1e9;
      for (const q of vivos) { const d = H.dist(q); if (solta ? q !== mira : d > 4.2) continue; const p = tan * asp * (z - q.z), f = (solta ? 0 : 4 * suave(2.7, 4.2, d)) - CORPO; hi = Math.min(hi, q.x + kE * p + f); lo = Math.max(lo, q.x - kD * p - f); }
      x = lo > hi ? (lo + hi) / 2 : limite(x, lo, hi); x = limite(x, H.x - kD * s + CORPO, H.x + kE * s - CORPO);
    }
    // quem luta na beirada da frente não pode ficar com os pés fora da tela: a câmera se inclina só o que falta
    const frente = Math.max(H.z, ...vivos.filter(q => Math.abs(q.x - H.x) < 4).map(q => q.z)), olha = Math.atan2(alvo - y, z + .6), pes = Math.atan2(-y, z - frente) + Math.atan(.83 * tan); if (pes < olha) alvo = y + Math.tan(pes) * (z + .6);
    // pulo alto: a câmera olha para cima só o que falta para a cabeça não sair do quadro
    if (H.y > .5) { const topo = Math.atan2(H.y + 1.95 - y, z - H.z) - Math.atan(.7 * tan); if (topo > Math.atan2(alvo - y, z + .6)) alvo = y + Math.tan(topo) * (z + .6); }
  }
  if (ja) { cam.x = x; cam.y = y; cam.z = z; cam.alvo = alvo; } else { cam.x = segue(cam.x, x, meia, dt); const m2 = cam.foco ? meia : meia * 1.4; cam.y = segue(cam.y, y, m2, dt); cam.z = segue(cam.z, z, m2, dt); cam.alvo = segue(cam.alvo, alvo, m2, dt); }
  // arrancada: a câmera pode atrasar, mas não a ponto de o herói sair do quadro. Depois de uma apresentação, só vale quando ele já voltou para a tela
  const cabeH = tan * (cam.z + .3) * asp - .5; cam.preso = !cam.foco && cabeH > .3 && (cam.preso || Math.abs(cam.x - H.x) < cabeH); if (cam.preso) cam.x = limite(cam.x, H.x - cabeH, H.x + cabeH);
  // em pé e no toque os botões cobrem o pé da tela: o quadro sobe só o que falta para a luta ficar acima deles
  const bt = limite(Math.min(L_, A_) * .175, 58, 82), sobe = asp >= 1 ? 0 : cam.foco ? cam.foco.sobe || 0 : controle.modo === 'toque' ? limite((bt * 3.16 + 62) / A_ - .3, 0, .22) : 0; cam.sobe = ja ? sobe : segue(cam.sobe, sobe, meia * 1.4, dt); const px = Math.round(cam.sobe * A_), q = camera.view; if (px !== (q?.enabled ? q.offsetY : 0)) { if (px) camera.setViewOffset(L_, A_, 0, px, L_, A_); else camera.clearViewOffset(); }
  chute = Math.max(0, chute - dt * 3.2); const f = 2 * Math.atan(tan) * 180 / Math.PI + 5 * chute; if (Math.abs(f - camera.fov) > .01) { camera.fov = f; camera.updateProjectionMatrix(); }
  const t = L.t * 1 + performance.now() / 1000, k = calmo ? 0 : L.tremor; if (cam.foco?.gira) cam.foco.giro += cam.foco.gira * dt; const gA = cam.foco?.giro || 0; if (ja) cam.giro = 0; else cam.giro = segue(cam.giro, gA, cam.foco?.meiaG ?? .22, dt); if (Math.abs(cam.giro) < .002 && !gA) cam.giro = 0; cam.eixo = ja ? -.6 : segue(cam.eixo, cam.foco?.eixo ?? -.6, .2, dt);
  const raioC = cam.z - cam.eixo, sG = Math.sin(cam.giro), cG = Math.cos(cam.giro);   // com giro, a câmera anda em volta de quem está no meio
  camera.position.set(cam.x + sG * raioC + k * .5 * (Math.sin(t * 71) + Math.sin(t * 113 + 1)) * .6, cam.y + k * .5 * (Math.sin(t * 83 + 2) + Math.sin(t * 131)) * .6, cam.eixo + cG * raioC); camera.lookAt(cam.x + k * .1 * Math.sin(t * 97), cam.alvo, cam.eixo); camera.rotation.z += k * .02 * Math.sin(t * 61); camera.updateMatrixWorld();
}

/* ---------- roteiro ---------- */
let fio = null, pendente = null, capitulo = 0, tempo = 0, quedas = 0, estado = 'carga', tEstado = 0, oferta = null, saindo = 0, passeio = false, antesDele = 0; let caiuEm = {}, melhor = {}; const novos = [], salvo = { pontos: 0, tem: {} };
/** música: mais baixa e abafada no caminho entre as lutas */
const volume = () => passeio ? som.abafa(1500, .3) : som.abafa();
const sorteado = l => l[Math.floor(acaso() * l.length)];
/** em dupla, o roteiro olha para quem está de pé e mais à frente */
const guia = new Proxy({}, { get(_, k) { const h = L.lider, x = h[k]; return typeof x === 'function' ? x.bind(h) : x; }, set(_, k, x) { L.lider[k] = x; return true; } });
/** daqui a n passos da luta, igual nos dois aparelhos */
let marcados = []; const naHora = (n, f) => marcados.push({ n, f });
/** quem ficou para trás aparece ao lado do outro */
function chama(h, x) { fx.raio(v(x + .5, 7, h.z - .6), v(x, .1, h.z), .16, h.cor, .3, .35, 14); Object.assign(h, { x, xA: x, zA: h.z, vx: 0, vz: 0 }); fx.anel(v(x, .04, h.z), .4, 4.4, .45, h.cor); fx.raios(v(x, 1, h.z), 2, 26, h.cor, .4, .05); h.corpo.clarao = 1; som.surge(); }
/** os comandos de agora: o meu, ou o dos dois */
let cmds = null; const pediu = k => (cmds || [controle.cmd]).some(c => c.pede[k] < .1);
const J = {
  L, get H() { return juntos ? guia : H; }, defesas: 0, usouPoder: false, rebateu: false, fez: new Set(), dica: k => painel.dica(k), musica: (n = etapa.musica) => som.toca(n), grito: (...a) => painel.grito(...a), titulo: n => painel.grito(n, '', { canto: true, dura: 1.9 }),
  /** mostra como fazer um golpe até a pessoa fazer, ou por alguns segundos */
  *ensina(k, m, dura = 7) { if (J.fez.has(m)) return; J.dica(k); let t = 0; yield () => J.fez.has(m) || (t += 1 / 60) > dura; J.dica(null); },
  /** mostra uma dica até a pessoa conseguir, ou por alguns segundos */
  *aprende(k, feito, dura = 9) { sabe.add(k); J.dica(k); let t = 0; yield () => feito() || (t += 1 / 60) > dura; J.dica(null); },
  /** raios que caem sozinhos, um a cada tantos segundos; vento forte de tempos em tempos. Sem nada, param */
  raios(a, b, t) { L.temporal?.liga(a ? [a, b] : null, t); }, vento(a, b, op) { L.vento?.liga(a ? [a, b] : null, op); },
  /** escuridão do salão e lanternas que se acendem com um golpe; lâminas que balançam no corredor */
  treva(k) { if (L.candeias) L.candeias.noite = k; }, candeias(l, op) { L.candeias?.poe(l, op); }, bombas(l) { L.bombas?.poe(l); }, laminas(a, b, t) { L.pendulos?.liga(a ? [a, b] : null, t); },
  limpo: () => !L.nascem?.length && L.inimigos.every(b => b.morto), restam: n => L.inimigos.reduce((s, b) => s + !b.morto, 0) <= n,
  prende(a, b) { passeio = false; volume(); L.limites = [Math.min(a, J.H.x - .6), Math.max(b, J.H.x + .6)]; cam.limites = [a, b]; painel.siga(false); if (juntos) { L.levantaTodos(.4); const g = L.lider; for (const h of L.herois) if (h !== g && Math.abs(h.x - g.x) > 6.5 || h.x < L.limites[0] - .2) chama(h, limite(g.x - .9, L.limites[0] + .5, L.limites[1] - .5)); } },
  boneco(tipo, x, z, op = {}) { const b = fazBoneco(L, tipo, x, z, op); b.espera += .5; b.vida = b.vidaMax = b.vida * L.vidaMais; L.inimigos.push(b); return b; },
  onda(...l) { return l.map(([t, x, z], i) => J.boneco(t, x, z, { atraso: i * .28 })); },
  *segue(x, ate) { passeio = true; volume(); L.limites[1] = ate; cam.limites = [Math.max(cam.limites[0], J.H.x - 12), ate + 2]; if (J.H.x < x) { yield .5; painel.siga(true); som.siga(); let t = 0; yield () => J.H.x > x || (t++ > 900 && (som.siga(), t = 0, false)); painel.siga(false); } },
  /** muitos bonecos de uma vez, enquanto durar o dourado */
  *enxame(n, a, b, tipos = ['normal', 'normal', 'normal', 'atirador', 'normal']) { for (let i = 0; i < n && J.H.ouro > 1.2; i++) { let x = a + (b - a) * ((i * .618 + .2) % 1); if (Math.abs(x - J.H.x) < 1.6) x = x < J.H.x ? Math.max(a, x - 2.4) : Math.min(b, x + 2.4); J.boneco(tipos[i % tipos.length], x, -1.5 + 3.2 * ((i * .38 + .1) % 1)); yield i < 5 ? .12 : .34; yield () => L.inimigos.filter(b => !b.morto).length < 7 || J.H.ouro <= 0; } },
  /** fim de trecho: três melhorias, a pessoa fica com uma */
  *escolha(max = 4) { if (Object.keys(L.tem).length >= max) return; yield 1.15; yield () => J.H.livre && J.H.ouro <= 0; const l = sorteia(L.tem); if (!l.length) return; oferta = l; saindo = 0; painel.escolha(oferta, L.tem, escolhe); som.abafa(700, .24); som.carta(); muda('escolha'); yield () => !oferta; const t = L.t; fx.anel(v(J.H.x, .04, J.H.z), .5, 6, .6, [1, 1, .7]); fx.raios(v(J.H.x, 1, J.H.z), 2, 30, [1, .95, .6], .5, .05); J.H.auraK = 1; yield .4; },
  /** o fim do duelo: a finalização, a queda e o poder que muda de dono. Qualquer botão adianta */
  *termina(r, longa, poder, novo) {
    L.levantaTodos(.35); const T = juntos && L.herois.includes(r.quem) ? r.quem : juntos ? L.lider : H, J_ = juntos ? { L, H: T, grito: J.grito } : J; T.vida = Math.max(1, T.vida); L.heroi = T; let outro = juntos && L.herois.find(h => h !== T); if (outro) { outro.livra(.2); outro.invencivel = 99; }
    J.cena(true); painel.dica(null, true); painel.semNumeros(); som.toca(null, { desce: .5 }); const t0 = L.tr, op = { cam, calmo: calmo && !juntos, longa, clarao(c, k) { corClarao = c; clarao = Math.max(clarao, k * (calmo ? .4 : 1)); }, treme }, quer = () => L.tr - t0 > .7 && ['golpe', 'pulo', 'esquiva', 'poder'].some(pediu); let pulou = false;
    const roda = function* (it) { for (const x of it) { if (pulou) return; const a = L.tr; yield () => (pulou ||= quer()) || (typeof x === 'number' ? L.tr - a >= x : x()); } };
    L.bolas = []; if (outro) { const s = r.x >= T.x ? -1 : 1; outro.z = limite(T.z > 0 ? -1.5 : 1.5, -1.9, 2); outro.x = limite(T.x + s * 1.9, L.limites[0] + .5, L.limites[1] - .5); outro.ang = Math.atan2(r.x - outro.x, r.z - outro.z); outro.lado = -s; }
    yield* roda(finaliza(J_, r, op)); if (pulou) { T.tp = null; L.agenda = []; L.congela = 0; if (r.final) T.y = T.vy = T.vx = T.vz = 0; } T.vai('cena'); T.m = null; T.corpo.segue('parado', { mescla: .3 }); L.freio = 1; L.escuro = 0; T.gelo = 0; derruba(J_, r, op); yield pulou ? .7 : 1.5;
    if (poder) { const F = LUTADORES[poder]; if (!juntos && (novo || !guardado.poder)) { guardado.poder = poder; grava(); equipa(); } if (pulou) { fx.raios(v(T.x, 1.1, T.z), 3, 40, rgb(F.cores[1]), .6, .06); som.premio(); } else yield* toma(J_, r, F, op); T.roubo = 100; if (novo) { painel.grito('Poder tomado!', F.poder.nome, { cor: F.cores[1], dura: 2, alto: true }); yield 1.3; } else yield .5; }
    T.corpo.segue('parado', { mescla: .3 }); T.livra(.3); T.invencivel = .5; if (outro) outro.invencivel = .5; L.ultimoPoder = null;
  },
  cena(vale) { L.ativo = !vale; painel.cena(vale); if (vale) { L.bolas = L.bolas.filter(b => b.nossa); } },
  /** torre: o andar em que a pessoa está e a subida para o próximo, atrás da cortina */
  andar(n) { J.nAndar = n; antesDele = L.derrotados; painel.andar(n, Math.max(guardado.torre, n)); if (n > guardado.torre) { if (guardado.torre && !J.bateu) J.bateu = true; guardado.torre = n; grava(); } }, preparaRival: id => { prepara(id); },
  *sobe(x, a, b) { let ok = false; L.levantaTodos(.4); const vai = () => trocaJuntos(() => { ok = true; L.limpa(); for (const k in prontos) guardaRival(prontos[k]); L.inimigos = []; L.herois.forEach((h, i) => { const X = x - i * .9, Z = i ? .9 : .1; Object.assign(h, { x: X, z: Z, xA: X, zA: Z, vx: 0, vz: 0, mx: 0, mz: 0 }); h.lado = 1; }); L.limites = [a, b]; J.prende(a, b); if (acaso() < .55) L.poeVaso(a + 1.4, -1.7, sorteado(['vida', 'energia'])); if (acaso() < .45) L.poeVaso(b - 1.4, 1.8, 'vida'); moveCamera(0, true); }); L.limpaVasos(); som.siga(); vai(); yield () => ok || (!juntos && !trocando && (vai(), false)); yield .35; },
  *duelo(id, { a, b, x, ultimo = false, vida = 1 }) {
    const R = rivalDe(id, contra(id)), k = chave(R), c = corRival(R); J.prende(a, b); J.cena(true);
    // o rival cai a uma distância que cabe na tela de quem joga: no "Lute!" os dois aparecem
    const longe = limite(limite((juntos ? 1.6 : camera.aspect) * 2.45, 2.1, 4.4) * 1.15, 2.4, 4.2); x = limite(x, J.H.x + Math.min(3.2, longe), J.H.x + longe); if (x > b - 1.3) x = J.H.x - longe; for (const h of L.herois) h.lado = x > h.x ? 1 : -1;
    som.toca(null, { desce: 1.2 }); cam.foco = { x: mix(J.H.x, x, .5), y: 1.9, z: 7.4, alvo: 1.2, meia: .3 }; if (!prontos[k]) { prepara(id); yield .4; if (!prontos[k]) { painel.dica('carregando'); yield () => prontos[k] || (prepara(id), false); painel.dica(null); } }
    const { corpo, poder, gp } = prontos[k], r = fazRival(L, R, corpo, poder, gp, x, 0); vida *= L.vidaMais; r.vida *= vida; r.vidaMax *= vida; L.inimigos.push(r); J.raios(); J.vento(); J.laminas(); const g = (R.alto || 1.78) / 1.78; yield .55; cam.foco = R.bicho === 'hidra' ? { x: r.x, y: 2.3, z: 10.6, zp: 18.5, alvo: 2.1, alvop: 1.4, meia: .3 } : { x: x - .1, lado: .44, y: .95, z: 4.3 * g, alvo: 1.16 * g, alvop: .8 * g, meia: .16 }; yield .5; r.entra(); yield () => r.pousou; yield .42; r.vai('pose'); corpo.toca('power', { de: .4, ritmo: .85, mescla: .25 }); som.gongo(); som.toca('chefe', { sobe: .05 }); painel.cartaz({ nome: R.nome, titulo: R.titulo, cor: R.cores[0], cor2: c.cor2 });
    yield 2.0; painel.cartaz(null); cam.foco = null; yield .5; J.cena(false); rival = r; painel.rival({ nome: R.nome, cara: rosto(R.arquivo), sombra: R.sombra, ...c }); painel.grito('Lute!', '', { cor: '#c9f04d', dura: .8 }); som.gongo(); r.comeca(); if (R.bicho && !sabe.has(R.id)) avisa(R.id, 5.5); if (id === 'barbaro') { yield () => r.estado === 'poder' || r.morto || r.acabado; if (!r.morto && !r.acabado) { painel.dica('faixa'); { let t = 0; yield () => r.morto || r.acabado || (t += 1 / 60) > 3.4; } painel.dica(null); } }
    yield () => r.morto || r.acabado; const abriu = LUTADORES[id] && libera(id), ganhou = !juntos && abriu; if (abriu) novos.push(id); yield* J.termina(r, ultimo || !!R.chefe, LUTADORES[id] && (juntos ? !juntos.her.includes(id) : id !== dupla.capitao) ? id : '', ganhou); if (ultimo) { mundo.acalma?.(); yield .5; return r; }
    painel.rival(null); painel.grito('Vitória!', '', { cor: '#c9f04d', dura: 1.3 }); som.pronto(); yield .75; for (const t of ['vida', 'energia', 'vida', 'energia', ...Array(12).fill('moeda')]) L.solta(v(r.x, 1, r.z), t, 1.5); cam.foco = null; J.cena(false); rival = null; yield 1.1; if (ganhou && LUTADORES[id] && id !== dupla.capitao) avisa('roubo', 6); if (ganhou) { painel.grito(`${LUTADORES[id].nome} liberado!`, 'Troque de lutador na tela inicial', { cor: R.cores[1], dura: 2.2, canto: true }); som.premio(); yield 1.6; }
  },
};
function* fase(i) { const l = etapa.capitulos; for (let c = i; c < l.length; c++) { capitulo = c; antesDele = L.derrotados; salvo.pontos = L.pontos; salvo.tem = { ...L.tem }; yield* l[c].roda(J); } yield* final(); }
function* final() {
  L.levantaTodos(.4); if (juntos) { const [p, q] = L.herois, x = L.lider.x, z = limite(L.lider.z, -1.2, 1.2); p.x = x - .62; q.x = x + .62; p.z = q.z = z; p.y = q.y = 0; } const giram = L.herois.map(h => { h.vai('vence'); h.invencivel = 99; h.golpeAtual = null; h.corpo.toca('vence', { mescla: .3 }); return [h, h.ang]; }); painel.rival(null); L.pontos += L.pote; L.pote = 0; L.zeraCombo(); const te = L.t; aCadaPasso = () => { for (const [h, de] of giram) h.ang = de + giro(.28 - de) * suave(0, .5, L.t - te); }; cam.foco = { x: L.herois.reduce((s, h) => s + h.x, 0) / L.herois.length, lado: .46, y: 1.2, z: 5.2, zp: 5.6, alvo: 1.18, alvop: .45, meia: .3, tz: H.z }; som.toca('vitoria', { sobe: .02 }); yield 1.1; painel.cena(false); venceu(); yield 5.4; if (estado === 'vitoria') som.toca(etapa.musica, { sobe: 2 });
}
const passaFio = dt => { if (!fio) return; if (typeof pendente === 'number') { pendente -= dt; if (pendente > 0) return; } else if (pendente && !pendente()) return; const r = fio.next(); if (r.done) fio = null; else pendente = r.value; };

function comeca(i, { zera = i === 0, pula = false } = {}) {
  if (etapa.torre) { zera = true; J.bateu = false; } J.nAndar = 0; painel.andar(0); $('#blocoIr').hidden = !!etapa.torre; $('#btRefaz').textContent = etapa.torre ? 'Voltar ao primeiro andar' : 'Recomeçar deste ponto';
  if (H.id !== dupla.capitao && H.parceiro) { const P = H.parceiro; H.parceiro = { id: H.id, pecas: { corpo: H.corpo, poder: H.poder, gp: H.gp, fonte: H.seu } }; H.veste(P.id, P.pecas); painel.heroi(H.f, rosto(H.f.arquivo)); } equipa();
  const CAPITULOS = etapa.capitulos; L.mapa = mundo.mapa; L.cerco.centro(mundo.mapa.cerco); if (!juntos) adianta(); mundo.recomeca?.(i);
  marcados = []; L.limpa(); L.limpaVasos(); for (const id in prontos) guardaRival(prontos[id]); painel.limpa(); painel.rival(null); rival = null; aCadaPasso = null; CAPITULOS.forEach((c, k) => { if (k >= i) for (const p of c.vasos) L.poeVaso(...p); }); depois.length = 0; L.amuleto = juntos ? juntos.amuleto : guardado.baus.includes('amuleto'); painel.amuleto(L.amuleto ? 'tem' : ''); L.segredo?.poe(!L.amuleto);
  if (zera) { tempo = 0; quedas = 0; novos.length = 0; Object.assign(L, { comboMax: 0, danoTotal: 0, sofrido: 0, derrotados: 0, perfeitos: 0, noTempo: 0, perdidos: 0, semBolada: 0 }); salvo.pontos = 0; salvo.tem = {}; }
  // quem pula para um trecho adiante leva melhorias sorteadas, como se tivesse passado pelos anteriores
  if (pula) for (let n = CAPITULOS.slice(0, i).filter(c => c.escolha).length - Object.keys(salvo.tem).length; n > 0; n--) salvo.tem[sorteia(salvo.tem)[0]] = 1;
  L.pontos = salvo.pontos; L.pote = 0; L.tem = { ...salvo.tem }; oferta = null; saindo = 0; painel.pontos(L.pontos); painel.tem(L.tem); L.zeraCombo(); L.combo = 0; L.escuro = 0; L.tremor = 0; const q = caiuEm[i] || 0; L.calma = 1 + .2 * Math.min(q, 3); L.brando = 1 - .13 * Math.min(q, 3); capitulo = i; L.vidaMais = juntos ? 1.75 : 1; L.danoMais = juntos ? 1.2 : 1; L.maxFichas = juntos ? 4 : 2; L.herois.forEach((h, k) => { h.nasce(CAPITULOS[i].x - k * .5, k ? 1 : .1); h.vida = h.vidaMax; h.energia = 100; h.roubo = 100; h.semDano = 9; h.ajuda = h.queima = 0; h.corpo.u.sombra.value = 0; }); L.heroi = L.lider; J.defesas = 0; J.usouPoder = J.rebateu = false; J.cena(false); cam.foco = null; J.prende(CAPITULOS[i].x - 4, CAPITULOS[i].x + 12);
  if (!juntos && H.parceiro && !sabe.has('troca')) L.agenda.push({ t: 9, f: () => { if (H.parceiro && !J.trocou) avisa('troca', 5); } }); if (!juntos && H.roubado && !sabe.has('roubo')) L.agenda.push({ t: 16, f: () => { if (H.roubado && !J.usouRoubo) avisa('roubo', 5); } });
  fio = fase(i); pendente = null; muda('jogo'); passaFio(0); moveCamera(0, true); volume(); if (q) { const c = etapa.conselhos, r = CAPITULOS[i].rival, l = c[r] || (r ? c.rival : c.luta); painel.recado(l[(q - 1) % l.length], 6); }
}
function muda(e) { estado = e; leva.fecha(); tEstado = 0; painel.tela(e); controle.ligado = e === 'jogo'; if (e !== 'jogo') controle.larga(); else controle.casa(); const b = { inicio: '#btJogar', pausa: '#btVoltar', derrota: '#btDeNovo', vitoria: $('#btProxima').hidden ? '#btOutra' : '#btProxima' }[e]; if (b && controle.modo !== 'toque') setTimeout(() => $(b).focus({ preventScroll: true }), 60); else document.activeElement?.blur?.(); if (e === 'escolha' && controle.modo !== 'toque') setTimeout(() => estado === 'escolha' && $('#cartas .carta').focus({ preventScroll: true }), 420); }
/** a pessoa ficou com a carta i; espera um instante para não valer o golpe que ela ainda estava apertando */
function escolhe(i) { if (juntos) { if (estado === 'escolha' && oferta?.[i]) amigo.ato(i + 1); return; } escolheJa(i); }
function escolheJa(i) { if (estado !== 'escolha' || !oferta?.[i] || saindo || tEstado < .4) return; const id = oferta[i]; L.tem[id] = 1; saindo = calmo && !juntos ? .1 : .5; som.escolhe(); treme(40); painel.escolheu(i); painel.tem(L.tem, id); }
/* ---------- tela de escolha: um lutador por vez na vitrine ---------- */
/** o parceiro e o poder que a pessoa leva para a fase */
const leva = criarLeva({ guardado, grava, livre, temPoder, rosto, som, capitao: () => vitrine.id, parDe, poderDe, equipa: () => equipa(), modo: () => controle.modo });
const vitrine = { id: primeiro, fase: etapa, espera: false, pedido: 0, mostra: false }, ASSINATURA = { serpente: ['giratorio', .05], barbaro: ['gorila', 0], gelo: ['faca', 0], vulcao: ['martelao', .1], raio: ['umdois', 0], sombrio: ['martelo', .1] };
/** o que a pessoa precisa fazer para jogar com ele */
const comoAbre = id => { const f = FASES.find(q => q.rivais.includes(id)); return f ? `Vença o ${LUTADORES[id].nome} na fase ${FASES.indexOf(f) + 1}` : 'Em breve'; };
function pintaVitrine() { leva.pinta(); painel.vitrine({ id: vitrine.id, espera: vitrine.espera, lutadores: ORDEM.map(id => ({ id, F: LUTADORES[id], cara: rosto(LUTADORES[id].arquivo), livre: livre(id), como: comoAbre(id) })), fase: vitrine.fase.id, faixa: vitrine.fase.faixa, fases: FASES.map((f, i) => ({ id: f.id, n: i + 1, nome: f.curto, bau: !f.bau || !faseLivre(f) ? '' : guardado.baus.includes(f.bau) ? 'tem' : 'falta', livre: faseLivre(f), como: f.precisa ? `Vença a fase ${i}` : '', ...guardado.fases[f.id], ...(f.torre ? { torre: true, marca: guardado.torre ? 'Andar ' + guardado.torre : 'Sem fim' } : {}) })), teste: guardado.teste, tudo: ORDEM.every(id => guardado.lutadores.includes(id)) && FASES.every(f => !f.precisa || guardado.fases[f.precisa]?.venceu) }); enquadraInicio(); amigo?.pinta(); }
/** o golpe de assinatura de quem está na vitrine; depois ele volta a esperar */
function assina() { const [m, de] = ASSINATURA[H.id]; if (!H.corpo.tem(m)) return; H.corpo.toca(m, { de, ritmo: 1, mescla: .14 }); vitrine.mostra = true; som.vento(1); }
const passaVitrine = () => { if (vitrine.mostra && H.corpo.acabou) { vitrine.mostra = false; H.corpo.segue('relaxado', { mescla: .3 }); } H.corpo.u.sombra.value = segue(H.corpo.u.sombra.value, livre(H.id) ? 0 : 1, .1, 1 / 60); };
async function poeNaVitrine(id) {
  if (id === vitrine.id) { if (!vitrine.espera && livre(id)) assina(); return; } vitrine.id = id; const n = ++vitrine.pedido; if (livreSo(id)) { guardado.escolhido = id; grava(); } som.carta(); vitrine.espera = true; pintaVitrine();
  let p; try { p = await heroiDe(id); } catch (e) { console.warn(e); if (n === vitrine.pedido) { vitrine.id = H.id; vitrine.espera = false; pintaVitrine(); } return; } if (n !== vitrine.pedido || estado !== 'inicio') return;
  const { x, z, ang } = H; dupla.capitao = id; H.parceiro = null; H.veste(id, p); equipa(); H.nasce(x, z); H.ang = ang; H.semDano = 9; H.corpo.u.sombra.value = livre(id) ? 0 : 1; H.corpo.clarao = 1; vitrine.espera = false; pintaVitrine(); const q = v(x, .04, z); fx.anel(q, .3, 3.4, .5, H.cor); fx.raios(v(x, 1, z), 2, 30, H.cor, .45, .05); fx.poeira(v(x, 0, z), 1.5, 14); if (livre(id)) { fx.folhas(q, 26, H.folhas, 1.5); assina(); } som.surge(); amigo.mudei();
}
const mudaFase = (f, dele = false) => { if (vitrine.fase === f || amigo.naSala && !amigo.dono && !dele) return; vitrine.fase = f; if (faseLivre(f) && !dele) { guardado.fase = f.id; grava(); } som.carta(); pintaVitrine(); amigo.mudei(); };
/** começa a fase escolhida; se for outra, troca o cenário atrás da tela de carregamento */
async function joga() {
  const f = vitrine.fase; if (trocando || !faseLivre(f)) return; if (f === etapa) return troca(() => comeca(0)); guardado.fase = f.id; grava();
  await troca(() => { fio = null; aCadaPasso = null; som.toca(null); L.limpa(); L.limpaVasos(); painel.limpa(); painel.rival(null); rival = null; carga(.04, f.texto[0]); $('#medidor img').src = rosto(H.f.arquivo); muda('carga'); });
  try { montando = true; await respira(); await respira(); etapa = f; caiuEm = {}; melhor = {}; await montaMundo(f); arma(); L.mapa = mundo.mapa; carga(.5, f.texto[1]); await respira(); abertura(); await ensaio(k => carga(.5 + .47 * k)); pintaCapitulos(); montando = false; carga(1); await respira(); comeca(0); }
  catch (e) { console.error(e); window.falhou?.('A fase não abriu. Recarregue a página para tentar de novo.'); }
}
function pintaCapitulos() { $('#pontos').replaceChildren(...etapa.capitulos.map((c, i) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = c.nome; b.addEventListener('click', () => { som.liga(); som.botao(); if (juntos) return amigo.pede({ i, pula: true }); troca(() => comeca(i, { pula: true })); }); return b; })); }

const cortina = $('#cortina'); let trocando = false, montando = false; async function troca(f) { if (trocando) return; trocando = true; cortina.classList.add('fecha'); await new Promise(r => setTimeout(r, calmo ? 60 : 560)); try { await f(); } finally { await new Promise(r => setTimeout(r, 120)); cortina.classList.remove('fecha'); trocando = false; } }
/** com um amigo, a troca de andar acontece no mesmo passo da luta nos dois aparelhos */
function trocaJuntos(f) { if (!juntos) return troca(f); cortina.classList.add('fecha'); naHora(34, () => { f(); naHora(8, () => cortina.classList.remove('fecha')); }); }
function pausa() { if (juntos) { if (estado === 'jogo' || estado === 'pausa') amigo.ato(estado === 'jogo' ? 4 : 5); return; } pausaJa(); }
function pausaJa() { if (estado === 'jogo' && !trocando) { muda('pausa'); som.abafa(520, .23); } else if (estado === 'pausa') { muda('jogo'); volume(); } }
/** quanto do trecho já foi vencido, de 0 a 1 */
const feito = () => { const c = etapa.capitulos[capitulo]; return c.rival ? rival ? 1 - rival.vida / rival.vidaMax : 0 : limite((L.derrotados - antesDele) / c.gente); };
function perdeu() {
  if (etapa.torre) { const n = J.nAndar, m = guardado.torre; painel.derrota({ titulo: juntos ? 'Vocês chegaram ao andar ' + n : 'Você chegou ao andar ' + n, texto: J.bateu ? 'Novo recorde!' : n >= m ? 'Este é o seu recorde' : `Seu recorde é o andar ${m}`, feito: n / (Math.max(n, m) + 1), melhor: m / (Math.max(n, m) + 1), botao: 'Subir de novo' }); som.toca('derrota', { sobe: .02 }); muda('derrota'); return; }
  caiuEm[capitulo] = (caiuEm[capitulo] || 0) + 1; quedas++; const k = feito(), c = etapa.capitulos[capitulo], r = rival, n = r ? Math.max(1, Math.ceil(r.vida / 12.3)) : c.rival ? 0 : Math.max(1, c.gente - (L.derrotados - antesDele)), perto = r ? n <= 8 : n <= 2 && k > 0, C = r && corRival(r.r);
  painel.derrota({ titulo: perto ? 'Foi por pouco!' : juntos ? 'Vocês caíram' : 'Você caiu', texto: r ? `${n > 1 ? `Faltaram ${n} golpes` : 'Faltou 1 golpe'} para vencer ${r.r.sombra === true || r.r.ela ? 'a' : 'o'} ${r.r.nome}` : `${n > 1 ? `Faltaram ${n} inimigos` : 'Faltou 1 inimigo'} para seguir em frente`, feito: k, melhor: melhor[capitulo] || 0, cara: r && rosto(r.r.arquivo), sombra: r?.r.sombra, cor: C?.cor, cor2: C?.cor2 }); melhor[capitulo] = Math.max(melhor[capitulo] || 0, k); som.toca('derrota', { sobe: .02 }); muda('derrota');
}
const proximaFase = () => FASES[FASES.indexOf(etapa) + 1];
function venceu() {
  const m = Math.floor(tempo / 60), s = Math.floor(tempo % 60), nota = etapa.notas.find(([p]) => L.pontos >= p)[1], E = [[etapa.venceu, true], ['Combo de 20 golpes ou mais', L.comboMax >= 20], ['Venceu sem cair nenhuma vez', quedas === 0]], estrela = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.800l3.100 6.600 7.200.900-5.300 5 1.400 7.200-6.400-3.500-6.400 3.500L7 14.300l-5.300-5 7.200-.900z"/></svg>';
  $('#estrelas').innerHTML = E.map(([t, g]) => `<li class="${g ? 'ganhou' : ''}">${estrela}${t}</li>`).join(''); $('#numeros').innerHTML = [['Tempo', `${m}:${String(s).padStart(2, '0')}`], ['Maior combo', L.comboMax], ['Defesas perfeitas', L.perfeitos], ['Golpes em cheio', L.noTempo]].map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join(''); const abriu = proximaFase(), jaEra = abriu && faseLivre(abriu), recorde = venceuFase(etapa.id, L.pontos, nota, H.id); painel.novidades(novos.map(id => ({ nome: LUTADORES[id].nome, cara: rosto(LUTADORES[id].arquivo), cor: LUTADORES[id].cores[1], cor2: LUTADORES[id].cores[2] })), abriu && !jaEra ? abriu.nome : ''); $('#btProxima').hidden = !abriu; $('#btOutra').classList.toggle('grande', !abriu); painel.conta(L.pontos, nota, recorde); muda('vitoria'); enquadra();
}
/** vitória com a tela em pé: mede o espaço livre entre o título e o placar e põe o herói bem ali */
/** tela de escolha: o lutador fica no espaço que a ficha, os rostos e os botões deixam livre */
function enquadraInicio() {
  if (!cam.foco || !['inicio', 'carga'].includes(estado)) return; const f = cam.foco, J_ = raiz.getBoundingClientRect(), q = $('#ficha').getBoundingClientRect(); if (!q.width) return;
  if (camera.aspect >= 1) { f.lado = limite((q.right - J_.left + L_) / L_ - 1, .1, .62); return; }
  const a = $('#inicio h1').getBoundingClientRect().bottom - J_.top, b = q.top - J_.top, tan = limite(.283 / camera.aspect, .325, .64), livre_ = Math.max(80, b - a); Object.assign(f, { zp: limite(A_ * .98 / (2 * tan * livre_), 2.8, 6.4), yp: 1.3, alvop: 1.06, sobe: limite(.5 - (a + b) / 2 / A_, -.1, .34) });
}
function enquadra() { if (camera.aspect >= 1 || !cam.foco) return; const a = $('#vitoria h2').getBoundingClientRect().bottom, b = ($('#novos').hidden ? $('#placarFinal') : $('#novos')).getBoundingClientRect().top, tan = limite(.283 / camera.aspect, .325, .64), livre = Math.max(80, b - a); Object.assign(cam.foco, { zp: limite(A_ * .92 / (2 * tan * livre), 2.9, 5.6), yp: 1.46, alvop: 1.4, sobe: limite(.5 - (a + b) / 2 / A_, -.1, .34) }); }
const comando = { pausa, mudo() { som.mudo = !som.mudo; $('#btSom').setAttribute('aria-pressed', String(!som.mudo)); }, modo(m) { painel.modo(m); controle.casa(); }, confirma() { if (amigo.aberto) return; if (estado === 'inicio' && leva.fecha()) return; if (estado === 'inicio') return $('#btJogar').click(); const b = document.activeElement?.tagName === 'BUTTON' ? document.activeElement : $(`#${estado} .grande`) || $('#cartas .carta'); b?.click(); },
  /** nas telas paradas: números e setas escolhem, golpe confirma */
  tecla(a) {
    if (amigo.aberto) return;
    const passo = { dir: 1, baixo: 1, esq: -1, cima: -1 }[a];
    if (estado === 'inicio' && leva.tecla(a, passo)) return; if (estado === 'inicio') { if (a === 'dir' || a === 'esq') { const i = ORDEM.indexOf(vitrine.id); poeNaVitrine(ORDEM[(i + passo + ORDEM.length) % ORDEM.length]); } else if (passo) mudaFase(FASES[limite(FASES.indexOf(vitrine.fase) + passo, 0, FASES.length - 1)]); else if (a === 'golpe' && tEstado > .4) comando.confirma(); } else if (passo && (estado === 'pausa' || estado === 'vitoria' || estado === 'derrota')) comando.proximo(passo);
    else if (estado === 'escolha') { if (a.startsWith('op')) escolhe(+a[2] - 1); else if (a === 'dir' || a === 'baixo') comando.proximo(1); else if (a === 'esq' || a === 'cima') comando.proximo(-1); else if ((a === 'golpe' || a === 'pulo') && tEstado > .7) comando.confirma(); } else if (estado === 'derrota' && tEstado > .45 && ['golpe', 'poder', 'esquiva', 'pulo'].includes(a)) $('#btDeNovo').click(); },
  proximo(d) { const l = [...document.querySelectorAll(`#${estado} button`)].filter(b => b.offsetParent), i = l.indexOf(document.activeElement); l[(i + d + l.length) % l.length]?.focus(); } };

/* ---------- botões das telas ---------- */
const botao = (id, f) => $(id).addEventListener('click', () => { som.liga(); som.botao(); f(); });
function telaCheia() { if (!bolso) return; try { const r = document.documentElement.requestFullscreen?.({ navigationUI: 'hide' }); r?.then(() => screen.orientation?.lock?.('landscape')).catch(() => {}); } catch {} }
$('#fila').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { som.liga(); poeNaVitrine(b.dataset.id); } }); $('#fases').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { som.liga(); mudaFase(FASES.find(f => f.id === b.dataset.id)); } });
botao('#btTeste', () => { guardado.teste = !guardado.teste; if (!guardado.teste && !livre(guardado.escolhido)) guardado.escolhido = 'serpente'; if (!faseLivre(vitrine.fase)) vitrine.fase = FASES[0]; grava(); pintaVitrine(); });
const refaz = () => juntos ? amigo.pede({ i: capitulo, zera: false }) : troca(() => comeca(capitulo, { zera: false }));
botao('#btJogar', () => { if (!livre(vitrine.id) || vitrine.espera) return; if (amigo.naSala) { if (amigo.podeJogar()) { telaCheia(); amigo.pede({ fase: vitrine.fase.id }); } return; } telaCheia(); joga(); }); botao('#btVoltar', pausa); botao('#btRefaz', refaz); botao('#btDeNovo', refaz); botao('#btOutra', () => juntos ? amigo.pede({ i: 0 }) : troca(() => comeca(0))); botao('#btProxima', () => { if (juntos) return amigo.pede({ fase: proximaFase().id }); vitrine.fase = proximaFase(); joga(); });
/** de volta à tela de escolha; a sala com o amigo continua aberta */
const paraInicio = () => troca(() => { separa(); fio = null; aCadaPasso = null; abertura(); equipa(); muda('inicio'); amigo.pinta(); }); for (const id of ['#btLutador', '#btSair']) botao(id, () => juntos ? amigo.paraSala() : paraInicio()); botao('#btPausa', pausa); botao('#btSom', () => comando.mudo());
$('#pote').addEventListener('pointerdown', e => { e.preventDefault(); if (estado === 'jogo') controle.cmd.pede.guarda = 0; });
document.addEventListener('visibilitychange', () => { if (document.hidden) { if (estado === 'jogo' && !juntos) pausa(); som.dorme(true); } else som.dorme(false); });
for (const t of ['pointerdown', 'keydown']) addEventListener(t, () => { if (estado !== 'carga') som.liga(); }, { once: true });

/* ---------- a cada quadro ---------- */
const alvo = new THREE.Vector3(), corLuz = new THREE.Color(); let veu = 0, forcaLuz = 0;
function passa(real) {
  if (juntos) { controle.passo(real); amigo.passo(real); return; }
  tEstado += real; controle.passo(real); if (estado === 'jogo' || estado === 'vitoria' || estado === 'derrota') { const cmd = L.ativo && estado === 'jogo' ? controle.cmd : controle.zero; if (estado === 'jogo') tempo += real; let r = real; while (r > 1e-6) { const p = Math.min(r, 1 / 50); L.passo(p, cmd); while (depois.length) depois.shift()(); aCadaPasso?.(); passaFio(p); r -= p; } } else if (estado === 'inicio' || estado === 'escolha') { L.t += real; H.corpo.passo(real); fx.dt += real; if (estado === 'inicio') passaVitrine(real); if (saindo > 0 && (saindo -= real) <= 0) { saindo = 0; oferta = null; muda('jogo'); volume(); } }
}
const PASSO = 1 / 60;
/** um passo da luta com um amigo. Os dois aparelhos chamam isto com os mesmos comandos, na mesma ordem: l = [{ cmd, ato }, { cmd, ato }] */
function tique(l) {
  tEstado += PASSO; L.heroi = L.lider; cmds = l.map(q => q.cmd); for (const { ato } of l) { if (ato > 0 && ato < 4) escolheJa(ato - 1); else if (ato === 4 && estado === 'jogo' || ato === 5 && estado === 'pausa') pausaJa(); }
  if (estado === 'jogo' || estado === 'vitoria' || estado === 'derrota') { const vale = L.ativo && estado === 'jogo'; if (estado === 'jogo') tempo += PASSO; L.passo(PASSO, vale ? cmds : [controle.zero, controle.zero]); while (depois.length) depois.shift()(); aCadaPasso?.(); passaFio(PASSO); }
  else if (estado === 'escolha') { L.t += PASSO; for (const h of L.herois) h.corpo.passo(PASSO); fx.dt += PASSO; if (saindo > 0 && (saindo -= PASSO) <= 0) { saindo = 0; oferta = null; muda('jogo'); volume(); } }
  if (estado !== 'pausa' && marcados.length) { const m = marcados; marcados = []; for (const q of m) --q.n <= 0 ? q.f() : marcados.push(q); }
}
/** um número que resume a luta de agora: se for diferente nos dois aparelhos, alguma coisa saiu do lugar */
const contas = new Float64Array(256), bits = new Uint32Array(contas.buffer);
function resumo() {
  let n = 0; const p = (...a) => { for (const x of a) if (n < 256) contas[n++] = +x || 0; }; p(L.t, ondeEsta(), L.pontos, L.pote, L.combo, capitulo, L.inimigos.length, L.fichas, estado.length); for (const h of L.herois) p(h.x, h.y, h.z, h.vida, h.energia, h.roubo, h.te, h.estado.length, h.corpo.t, h.angV); for (const b of L.inimigos) p(b.x, b.y, b.z, b.vida, b.te, b.estado.length, b.corpo?.t, b.angV);
  let k = 2166136261; for (let i = 0; i < n * 2; i++) k = Math.imul(k ^ bits[i], 16777619); return k >>> 0;
}
/** o herói volta a ser como novo: nada do que ele fez antes pode mudar a luta que vai começar */
function renova(h, id, p, w) { const q = new Heroi(L, id, p); for (const k of Object.keys(h)) if (!(k in q)) delete h[k]; Object.assign(h, q); h.corpo.vira(1); h.toma(w || null); }
/** deixa tudo pronto para lutar com o amigo. c = a combinação dos dois; eu = 0 (criou a sala) ou 1 */
async function montaJuntos(c, eu) {
  // o que estava carregando para jogar sozinho não pode chegar no meio desta luta
  tEquipa++; juntos = null; fio = null; aCadaPasso = null; montando = true; const f = FASES.find(q => q.id === c.fase), outra = f !== etapa;
  try {
    if (outra) { som.toca(null); L.limpa(); L.limpaVasos(); painel.limpa(); painel.rival(null); rival = null; $('#medidor img').src = rosto(H.f.arquivo); muda('carga'); carga(.04, f.texto[0]); await respira(); etapa = vitrine.fase = f; caiuEm = {}; melhor = {}; await montaMundo(f); arma(); L.mapa = mundo.mapa; carga(.3, f.texto[1]); await respira(); }
    else if (estado === 'inicio') { muda('carga'); carga(.3, 'Chamando o amigo'); }
    const conta = k => { if (estado === 'carga') carga(.3 + .3 * k); }, meu = c.her[eu], dele = c.her[1 - eu], p = await heroiDe(meu), q = await heroiDe(dele); conta(.3); const [w, y] = [c.pod[eu] && await fonteDe(c.pod[eu]), c.pod[1 - eu] && await fonteDe(c.pod[1 - eu], ' dele')]; conta(.5);
    juntos = { ...c, eu }; let n = 0; for (const id of etapa.rivais) { for (let k = 0; k < 3 && !prontos[chave(rivalDe(id, contra(id)))]; k++) await prepara(id); if (!prontos[chave(rivalDe(id, contra(id)))]) throw new Error('faltou ' + id); conta(.5 + .5 * ++n / etapa.rivais.length); }
    H.parceiro = null; dupla.capitao = meu; A ??= new Heroi(L, dele, q); if (A.corpo !== q.corpo) A.corpo.grupo.visible = false; renova(H, meu, p, w); renova(A, dele, q, y); L.herois = eu ? [A, H] : [H, A]; L.heroi = H; if (outra) { pintaCapitulos(); await ensaio(k => carga(.6 + .37 * k)); juntos = { ...c, eu }; }
    painel.heroi(H.f, rosto(H.f.arquivo)); mostraLevo(); colega.querySelector('img').src = seta.querySelector('img').src = rosto(A.f.arquivo); for (const e of [colega, seta]) e.style.setProperty('--cor', A.f.cores[1]);
  } finally { montando = false; }
}
/** começa a luta combinada: a mesma semente, as mesmas contas e tudo zerado nos dois */
function valendo(c) {
  exatas(true); semeia(c.semente); for (const q of Object.values(prontos)) for (const C of [q.corpo, ...(q.corpo.copias || [])]) { C.vira(1); C.vivo.quieto(); C.toca('parado', { volta: true, mescla: 0 }); }
  Object.assign(L, { t: 0, tr: 0, congela: 0, lento: null, freio: 1, tremor: 0, escuro: 0, comboT: 0, camara: 0, calmaria: 0, repete: [], semBolada: 0, trCaiu: 0, ...c.conta }); Object.assign(salvo, { pontos: c.salvo.pontos, tem: { ...c.salvo.tem } }); caiuEm = { ...c.caiuEm }; tempo = c.tempo; quedas = c.quedas; J.fez.clear(); J.bateu = false; J.juntou = false; sabe.clear(); for (const k in vezes) delete vezes[k];
  for (const h of L.herois) h.corpo.vira(1); raiz.classList.add('juntos'); comeca(c.i, { zera: c.zera, pula: c.pula }); cortina.classList.remove('fecha');
}
/** o que o aparelho de quem criou a sala manda para os dois começarem iguais */
const CONTA = ['comboMax', 'danoTotal', 'sofrido', 'derrotados', 'perfeitos', 'noTempo', 'perdidos'];
const combina = ({ i = 0, zera = i === 0, pula = false } = {}) => ({ i, zera, pula, semente: 1 + Math.floor(Math.random() * 2e9), salvo: { pontos: salvo.pontos, tem: { ...salvo.tem } }, caiuEm: { ...caiuEm }, tempo, quedas, conta: Object.fromEntries(CONTA.map(k => [k, L[k] || 0])), amuleto: guardado.baus.includes('amuleto') });
/** o amigo saiu ou a partida acabou: volta a ser um só */
function separa() {
  if (!juntos && !A) return; juntos = null; cmds = null; marcados = []; fio = null; aCadaPasso = null; semeia(0); exatas(false); L.herois = [H]; L.heroi = H; L.vidaMais = L.danoMais = 1; L.maxFichas = 2; if (A) { A.toma(null); A.seu.tp = null; A.poder.quadro(0, {}); A.corpo.grupo.visible = false; A = null; } H.toma(null); raiz.classList.remove('juntos'); colega.hidden = seta.hidden = true; cortina.classList.remove('fecha');
}
/** a vida do amigo no placar e onde ele está: um nome em cima dele, ou uma seta na beira quando ele sai da tela */
const colega = $('#colega'), seta = $('#seta'); let vA = -1;
function mostraAmigo() {
  const k = Math.max(0, A.vida / A.vidaMax), joga = estado === 'jogo' && raiz.dataset.cena !== '1'; colega.hidden = false; if (k !== vA) { vA = k; colega.style.setProperty('--v', k.toFixed(3)); } colega.classList.toggle('caiu', A.vida <= 0); if (seta.hidden = !joga) return;
  const p = naTela(v(A.x, A.y + 2.2, A.z)), x = (p.x * .5 + .5) * L_, fora = x < 30 ? 'esq' : x > L_ - 30 ? 'dir' : '', y = fora ? A_ * .46 : limite((.5 - p.y * .5) * A_, 60, A_ - 60); seta.className = fora; seta.classList.toggle('caiu', A.vida <= 0); seta.style.transform = `translate(${fora ? fora === 'esq' ? 40 : L_ - 40 : Math.round(x)}px,${Math.round(y)}px) translate(-50%,-50%)`;
}
function desenha(real) {
  const anda = estado === 'pausa' ? 0 : real; if (estado !== 'pausa') { fx.luz.f *= 1; aParte(true); L.desenha(anda, H); fx.quadro(fx.dt); aParte(false); fx.dt = 0; }
  moveCamera(estado === 'pausa' ? 0 : real); alvo.set(estado === 'inicio' ? H.x : mix(H.x, cam.x, .5), 0, H.z); mundo.atualizar(anda, cam.x, camera, alvo); mundo.destaca([...L.herois, ...L.inimigos.filter(b => !b.morto && b.y < 3)], camera);
  som.ambiente(etapa.chuva ? (estado === 'jogo' ? 1 : .55) * Math.max(0, 1 - 1.4 * (mundo.calma || 0)) : 0, mundo.dentro || 0);
  veu = segue(veu, L.escuro * .74, .05, real); mundo.veu(veu < .004 ? 0 : veu);
  // uma lâmpada só: fica com o pedido mais forte
  let m = null, f = 0; const pede = (l, g) => { if (l.intensity > f) { f = l.intensity; m = [l, g]; } }; for (const w of L.herois.flatMap(h => h.fontes)) pede(w.poder.luz, w.gp); for (const b of L.inimigos) if (b.rival) pede(b.poder.luz, b.gp); if (fx.luz.f > f) { f = fx.luz.f; lampada.position.copy(fx.luz.p); corLuz.setRGB(...fx.luz.cor, THREE.SRGBColorSpace); } else if (m) { lampada.position.copy(m[1].localToWorld(tmp.copy(m[0].position))); corLuz.setRGB(...(m[0].color.cor || [1, 1, 1]), THREE.SRGBColorSpace); } if (f > .05) lampada.color.copy(corLuz); lampada.intensity = f;
  if (clarao > .003) { clarao *= Math.pow(.5, real / .07); $('#borda').style.background = `color-mix(in srgb, ${corClarao} ${Math.round(clarao * (calmo ? 30 : 100))}%, transparent)`; } else if (clarao) { clarao = 0; $('#borda').style.background = ''; }
  painel.passo(real, H, rival, L); if (juntos && A) mostraAmigo(); painel.barrinhas(estado === 'jogo' ? L.inimigos.filter(b => (b.boneco || b.cabeca) && !b.morto && b.mostraVida > 0).slice(0, 8).map(b => ({ ...naTela(v(b.x, b.alto + .28 + b.y, b.z)), k: b.vida / b.vidaMax })) : []); pintor.render(cena, camera);
}
amigo = criarAmigo({ $, raiz, LUTADORES, FASES, MELHORIAS, rosto, som, botao, controle, painel, passo: PASSO, tique, resumo, monta: montaJuntos, valendo, combina, separa, paraInicio, mudaFase, fecha: () => cortina.classList.add('fecha'), abre: () => cortina.classList.remove('fecha'), pronta: () => estado === 'inicio' && !montando && !trocando,
  /** o amigo foi embora: a luta continua deste ponto, só com a pessoa */
  sozinho: () => { const i = capitulo; troca(() => { separa(); comeca(i, { zera: false }); }); }, eu: () => ({ lut: vitrine.espera ? '' : vitrine.id, pod: poderDe() === vitrine.id ? '' : poderDe(), livre: livre(vitrine.id) }), fase: () => vitrine.fase, faseLivre, repinta: () => { if (estado === 'inicio') pintaVitrine(); }, outro: id => poeNaVitrine(ORDEM.find(q => q !== id && guardado.lutadores.includes(q)) || ORDEM.find(q => q !== id)), telaAgora: () => estado, onde: () => capitulo });
let antes = performance.now(); const fase_ = window.fase = { amigo, tique, resumo, montaJuntos, valendo, combina, separa, get juntos() { return juntos; }, get A() { return A; }, dupla, equipa, fontes, finaliza, poeB: (...a) => J.boneco(...a), L, J, H, THREE, camera, cam, cena, get mundo() { return mundo; }, painel, controle, som, fx, pintor, passa, desenha, comeca, escolhe, usaFio(g) { fio = g; pendente = null; }, prepara, prontos, salvo, vitrine, poeNaVitrine, mudaFase, joga, guardado, herois, get etapa() { return etapa; }, get montando() { return montando; }, get oferta() { return oferta; }, get saindo() { return saindo; }, parado: false, mede, muda, get estado() { return estado; }, get capitulo() { return capitulo; }, get rival() { return rival; }, get escala() { return escala; }, get tempo() { return tempo; }, erros: 0 };
function quadro(agora) { requestAnimationFrame(quadro); const ms = Math.max(0, agora - antes); antes = agora; if (fase_.parado || montando || document.hidden) return; const dt = ms > 400 ? 1 / 60 : Math.min(ms / 1000, .1); passa(dt); desenha(dt); if (estado === 'jogo') ajusta(ms); }

/* ---------- abertura ---------- */
function abertura() {
  if (H.id !== dupla.capitao && H.parceiro) { const P = H.parceiro; H.parceiro = null; H.veste(P.id, P.pecas); }
  const V = etapa.vitrine; L.limpa(); L.limpaVasos(); L.mapa = mundo.mapa; L.cerco.centro(mundo.mapa.cerco); for (const id in prontos) guardaRival(prontos[id]); painel.limpa(); painel.rival(null); rival = null; painel.cena(false); L.ativo = false; L.escuro = L.tremor = 0; oferta = null; chute = 0;
  H.nasce(V.x, V.z); H.vida = H.vidaMax; H.semDano = 9; H.invencivel = 0; H.ang = V.ang; vitrine.id = H.id; vitrine.fase = etapa; vitrine.espera = vitrine.mostra = false; cam.foco = { x: V.x, lado: .5, y: 1.1, z: 4.3, zp: 5.1, yp: 1.25, alvo: 1.02, alvop: .8, meia: .3 }; cam.limites = [V.x - 16, V.x + 24]; pintaVitrine(); moveCamera(0, true); som.toca(etapa.musica, { sobe: 1.5 }); som.abafa(19000, .33);
}
/** a marca sai do lugar dela no carregamento e vai para o canto */
function chega() { const h = $('#inicio h1'), a = h.getBoundingClientRect(); muda('inicio'); pintaVitrine(); moveCamera(0, true); const b = h.getBoundingClientRect(); if (!calmo) h.animate([{ transformOrigin: '0 0', transform: `translate(${a.left - b.left}px,${a.top - b.top}px) scale(${a.width / b.width})` }, { transformOrigin: '0 0', transform: 'none' }], { duration: 640, easing: 'cubic-bezier(.3,.9,.3,1)' }); }
painel.heroi(H.f, rosto(H.f.arquivo)); pintaCapitulos(); carga(.80, etapa.texto[1]); await respira(); abertura(); await ensaio(); carga(.98); await respira(); estado = 'inicio'; desenha(1 / 60); carga(1); await respira(); chega(); antes = performance.now(); requestAnimationFrame(quadro);
L.finaliza = true; equipa(); som.prepara([etapa.musica, 'chefe', 'vitoria', 'derrota', 'ouro']); await adianta();
fase_.tudo = true; amigo.chegou();
