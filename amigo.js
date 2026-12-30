// Dois amigos na mesma fase, cada um no seu aparelho. Só os comandos viajam pela internet: os dois aparelhos fazem a mesma luta, passo a passo,
// com os mesmos comandos e a mesma sequência de sorteio. Se um dia as duas lutas ficarem diferentes, o trecho recomeça combinado.
import * as REDE from './rede.js';
import { limite } from './util.js';

const PEDIDOS = ['golpe', 'poder', 'esquiva', 'guarda', 'pulo', 'roubo', 'troca'], num = (x, a, b, z = a) => Number.isFinite(x) ? Math.max(a, Math.min(b, x)) : z, inteiro = (x, a, b) => Math.floor(num(x, a, b));
const cmdNovo = () => ({ x: 0, z: 0, defesa: false, poder: false, tPoder: 0, golpe: false, tGolpe: 0, pede: Object.fromEntries(PEDIDOS.map(k => [k, 9])) });
/** um comando cabe num número: direção, botões seguros, botões apertados e escolha de tela */
const eixo = x => Math.round(num(x, -1, 1, 0) * 100) + 100, junta = (c, bits, ato) => eixo(c.x) + eixo(c.z) * 256 + ((c.defesa ? 1 : 0) | (c.poder ? 2 : 0) | (c.golpe ? 4 : 0) | bits << 3 | ato << 10) * 65536;
function solta(n, c, dt) {
  const f = Math.floor(n / 65536) & 8191; let x = (n & 255) - 100, z = (n >> 8 & 255) - 100; x = x > 100 ? 0 : x / 100; z = z > 100 ? 0 : z / 100; c.x = x; c.z = z; c.defesa = !!(f & 1); c.poder = !!(f & 2); c.golpe = !!(f & 4); c.tPoder = c.poder ? c.tPoder + dt : 0; c.tGolpe = c.golpe ? c.tGolpe + dt : 0;
  PEDIDOS.forEach((k, i) => { c.pede[k] = f >> 3 + i & 1 ? 0 : c.pede[k] + dt; }); return f >> 10 & 7;
}
const ERROS = { usado: 'Não deu para criar a sala. Tente de novo.', naoachei: 'Não achei essa sala. Confira o código com o seu amigo.', navegador: 'Este navegador não liga dois aparelhos. Tente no Chrome, no Edge ou no Safari.', servico: 'Não consegui falar com o serviço que junta os aparelhos. Confira a internet e tente de novo.', ligacao: 'Achei a sala, mas a rede não deixou ligar os dois aparelhos. Tente com os dois no mesmo Wi-Fi ou usando os dados do celular.', cheia: 'Essa sala já tem dois jogadores.', versao: 'Um dos dois está com a versão antiga do jogo. Recarreguem a página nos dois aparelhos.' }, VERSAO = 1;

export function criarAmigo(F) {
  const { $, LUTADORES, FASES, MELHORIAS, rosto, controle, passo: PASSO } = F, painel = $('#sala'), aviso = $('#esperando'), A = { rede: REDE };
  // fora → abrindo → esperando (quem criou) ou ligando (quem entrou) → junto ⇄ caiu
  let estado = 'fora', dono = false, codigo = '', sala = null, via = null, dele = null, seq = 0, seqDele = 0, n = 0, P = null, ouvi = 0, fundo = false, tentaAte = 0, erro = '', deNovo = null, tAviso = 0;
  const envia = o => via?.envia(o), eu = () => dono ? 0 : 1, naLuta = () => !!P;

  /* ---------- telas da sala ---------- */
  const abre = v => { painel.hidden = !v; if (v) { pinta(); if (controle.modo !== 'toque') setTimeout(() => (painel.querySelector('[data-parte]:not([hidden]) :is(input,button.grande,button)') || $('#btFechaSala')).focus({ preventScroll: true }), 60); } };
  function pinta() {
    const parte = estado === 'fora' ? 'porta' : estado === 'abrindo' || estado === 'ligando' ? 'liga' : estado === 'esperando' ? 'codigo' : estado === 'junto' ? 'dentro' : estado === 'foi' ? 'foi' : 'caiu'; for (const e of painel.querySelectorAll('[data-parte]')) e.hidden = e.dataset.parte !== parte;
    $('#tSala').textContent = { porta: 'Jogar com um amigo', liga: estado === 'abrindo' ? 'Criando a sala' : 'Entrando na sala', codigo: 'Sala criada', dentro: 'Vocês estão juntos', foi: 'O amigo saiu', caiu: 'A ligação caiu' }[parte]; $('#erroSala').textContent = erro; $('#erroSala').hidden = !erro; $('#codigo').textContent = codigo; for (const e of painel.querySelectorAll('.so-luta')) e.hidden = !naLuta(); $('#btFechaSala').hidden = parte === 'foi' || parte === 'caiu';
    // botão da tela inicial
    const junto = estado === 'junto' && dele, b = $('#btAmigo'), img = b.querySelector('img'), f = junto && LUTADORES[dele.lut]; img.hidden = !f; b.querySelector('svg').style.display = f ? 'none' : ''; if (f) img.src = rosto(f.arquivo); b.querySelector('span').textContent = junto ? 'Amigo: ' + (f ? f.nome : 'escolhendo') : estado === 'esperando' ? 'Sala ' + codigo : 'Jogar com um amigo'; b.classList.toggle('junto', !!junto);
    F.raiz.classList.toggle('na-sala', A.naSala); const j = $('#btJogar'), igual = junto && dele.lut === F.eu().lut; j.disabled = A.naSala && (!dono || !junto || igual || !F.eu().lut || !dele.lut); j.textContent = !A.naSala ? 'Jogar' : igual ? 'Mude o lutador' : !junto ? 'Jogar' : dono ? 'Jogar juntos' : 'Esperando'; $('#notaSala').hidden = !junto; $('#notaSala').textContent = igual ? 'Vocês dois escolheram o mesmo lutador. Um dos dois precisa trocar.' : dono ? 'Quando os dois estiverem prontos, comece.' : 'Quem criou a sala escolhe a fase e começa.';
  }
  const falha = m => { erro = ERROS[m] || ERROS.servico; larga(); abre(true); };
  function larga() { sala?.fecha(); via?.fecha(); sala = via = dele = null; estado = 'fora'; seqDele = 0; P = null; fundo = false; F.repinta(); }

  /* ---------- sala ---------- */
  function cria(vez = 0) { erro = ''; dono = true; codigo = A.rede.novoCodigo(); estado = 'abrindo'; abre(true); sala = A.rede.abreSala(codigo, { abriu() { estado = 'esperando'; abre(true); }, chegou, erro(m) { if (m === 'usado' && vez < 3) { sala.fecha(); cria(vez + 1); } else falha(m); } }); }
  function entra(c) { c = A.rede.arrumaCodigo(c); if (c.length !== 6) { erro = 'O código tem 6 letras e números.'; return pinta(); } erro = ''; dono = false; codigo = c; estado = 'ligando'; const ate = performance.now() + 45000; $('#textoLiga').textContent = 'Só um instante'; abre(true); sala = A.rede.entraSala(c, { chegou, erro(m) { if (estado === 'caiu' || estado !== 'ligando' || codigo !== c) return; if (m === 'naoachei' && performance.now() < ate) { $('#textoLiga').textContent = 'Procurando a sala. Peça para o seu amigo deixar a página do jogo aberta.'; const s = sala; setTimeout(() => { if (sala === s && estado === 'ligando') s.tenta(); }, 3000); return; } falha(m); } }); }
  function chegou(v) {
    if (dono && via?.viva && estado === 'junto' && performance.now() - ouvi < 4000) { v.envia({ t: 'cheia' }); return setTimeout(() => v.fecha(), 600); }
    via?.fecha(); via = v; v.aoOuvir = o => { if (via === v) ouve(o); }; v.aoCair = () => { if (via === v) caiu(); }; const voltou = estado === 'caiu'; estado = 'junto'; ouvi = performance.now(); seqDele = 0; dele = null; fundo = false; A.novo = !voltou; mudei(); F.repinta();
  }
  function caiu() { if (estado !== 'junto') return; via = null; estado = 'caiu'; if (P) P.foi = false; tentaAte = performance.now() + 90000; aviso.hidden = true; erro = ''; abre(true); if (!dono) tentar(); }
  const tentar = () => { if (estado !== 'caiu' || dono) return; if (performance.now() > tentaAte) { erro = 'Não consegui voltar para a sala.'; return pinta(); } sala.tenta(); setTimeout(tentar, 6000); };
  function sai() { const luta = naLuta(); envia({ t: 'tchau' }); larga(); erro = ''; abre(false); aviso.hidden = true; if (luta) F.paraInicio(); else { F.separa(); pinta(); } }

  /** conta ao amigo com quem eu vou lutar */
  function mudei() { if (estado === 'junto') { const { lut, pod } = F.eu(); envia({ t: 'eu', s: ++seq, v: VERSAO, lut, pod, fase: dono ? F.fase().id : '' }); } pinta(); }
  /** na primeira vez, se os dois chegaram com o mesmo lutador, quem entrou recebe outro */
  function conhece(o) {
    if (o.v !== VERSAO) return falha('versao'); if (!(o.s > seqDele)) return; seqDele = o.s; const primeira = !dele; dele = { lut: Object.hasOwn(LUTADORES, o.lut) ? o.lut : '', pod: Object.hasOwn(LUTADORES, o.pod) ? o.pod : '' };
    if (primeira) { F.som.pronto(); erro = ''; if (dono && P) { abre(false); parte({ i: F.onde(), zera: false }); return; } if (!P) { abre(false); F.painel.falaInicio?.(); } if (!dono && dele.lut && dele.lut === F.eu().lut) F.outro(dele.lut); }
    if (!dono && !P) { const f = FASES.find(q => q.id === o.fase); if (f) F.mudaFase(f, true); } pinta();
  }

  /* ---------- começo de cada partida ---------- */
  const podeComecar = () => estado === 'junto' && dele?.lut && F.eu().lut && dele.lut !== F.eu().lut;
  /** quem criou a sala combina a partida e manda para o outro */
  function parte(q) {
    if (!dono || !podeComecar() && !P) return; if (P?.montando) return; const e = F.eu(), f = FASES.find(k => k.id === (q.fase || P?.c.fase || F.fase().id)); if (!f) return; const nova = !!q.fase, ultimo = P && !nova ? P.c : null, i = inteiro(q.i || 0, 0, f.capitulos.length - 1), c = { ...F.combina({ i, zera: q.zera ?? i === 0, pula: !!q.pula }), fase: f.id, her: ultimo?.her || [e.lut, dele.lut], pod: ultimo?.pod || [e.pod, dele.pod] };
    if (nova) Object.assign(c, { tempo: 0, quedas: 0, caiuEm: {} }); envia({ t: 'partida', n: ++n, c }); prepara(n, c);
  }
  /** nada do que chega pela internet é usado sem conferir */
  function confere(c) {
    const f = FASES.find(q => q.id === c?.fase), h = c?.her, ok = id => Object.hasOwn(LUTADORES, id); if (!f || !Array.isArray(h) || !ok(h[0]) || !ok(h[1]) || h[0] === h[1] || !Array.isArray(c.pod)) return null; const tem = {}; for (const [k, x] of Object.entries(c.salvo?.tem || {})) if (Object.hasOwn(MELHORIAS, k)) tem[k] = typeof x === 'number' ? num(x, 0, 99) : !!x;
    return { fase: f.id, i: inteiro(c.i, 0, f.capitulos.length - 1), zera: !!c.zera, pula: !!c.pula, semente: inteiro(c.semente, 1, 2147483646), her: [h[0], h[1]], pod: [0, 1].map(k => ok(c.pod[k]) ? c.pod[k] : ''), salvo: { pontos: num(c.salvo?.pontos, 0, 1e9), tem }, caiuEm: Object.fromEntries(Object.entries(c.caiuEm || {}).filter(([k]) => /^\d{1,2}$/.test(k)).slice(0, 40).map(([k, x]) => [k, num(x, 0, 999)])), tempo: num(c.tempo, 0, 1e6), quedas: inteiro(c.quedas, 0, 9999), amuleto: !!c.amuleto, conta: Object.fromEntries(['comboMax', 'danoTotal', 'sofrido', 'derrotados', 'perfeitos', 'noTempo', 'perdidos'].map(k => [k, num(c.conta?.[k], 0, 1e9)])) };
  }
  async function prepara(m, c) {
    P = { n: m, c, foi: false, montando: true, T: 0, acc: 0, fila: [new Map(), new Map()], minhas: [], de: 0, minhaAte: -1, temDele: -1, ele: -1, bits: 0, atos: [], cmds: [cmdNovo(), cmdNovo()], meuHash: new Map(), hashDele: new Map(), atraso: P?.atraso || 5, rtt: P?.rtt || 120, tDele: 0, tEm: 0, at: 0, atEm: 0, ultimo: 0, parado: 0, K: 1, pronto: false, prontoDele: false }; const p = P; abre(false); aviso.hidden = true; F.fecha();
    try { await new Promise(r => setTimeout(r, 420)); if (P !== p) return; await F.monta(c, eu()); } catch (e) { console.warn(e); if (P === p) { erro = 'Não deu para abrir a fase neste aparelho.'; envia({ t: 'tchau' }); larga(); F.abre(); F.paraInicio(); abre(true); } return; }
    if (P !== p) return; p.pronto = true; envia({ t: 'pronto', n: m }); vai();
  }
  /** só começa quando os dois aparelhos terminaram de carregar */
  function vai() { const p = P; if (!p || p.foi || !p.pronto || !p.prontoDele || estado !== 'junto') return; p.montando = false; p.foi = true; p.parado = performance.now(); for (let t = 0; t < 3; t++) { p.fila[0].set(t, 25700); p.fila[1].set(t, 25700); } p.minhaAte = p.temDele = p.ele = 2; p.de = 3; for (const [t, x] of p.antes || []) recebe(t, x); F.valendo(p.c); }

  /* ---------- a luta, passo a passo ---------- */
  function recebe(t, x) { const p = P, f = p.fila[1 - eu()]; if (t >= p.T && t < p.T + 600 && !f.has(t)) f.set(t, x); while (f.has(p.temDele + 1)) p.temDele++; }
  function amostra() {
    const p = P, c = controle.cmd; while (p.minhaAte < p.T + p.atraso) { const x = junta(c, p.bits, p.atos.shift() || 0); p.bits = 0; p.fila[eu()].set(++p.minhaAte, x); p.minhas.push(x); if (p.minhas.length > 400) { p.minhas.shift(); p.de++; } }
  }
  function manda(agora) {
    const p = P; p.ultimo = agora; while (p.minhas.length && p.de <= p.ele) { p.minhas.shift(); p.de++; } const h = [...p.meuHash].pop(); envia({ t: 'c', n: p.n, T: p.T, de: p.de, l: p.minhas.slice(0, 60), tem: p.temDele, h, at: Math.round(agora), eco: p.at, seg: p.at ? Math.round(agora - p.atEm) : 0 });
  }
  function comandos(o) {
    const p = P; if (!p || o.n !== p.n || !Array.isArray(o.l)) return; const agora = performance.now(); if (!p.foi) { p.prontoDele = true; (p.antes ??= []).push(...o.l.slice(0, 60).map((x, i) => [o.de + i, x])); vai(); return; }
    o.l.slice(0, 60).forEach((x, i) => { if (Number.isSafeInteger(x) && x >= 0) recebe(o.de + i, x); }); if (o.tem > p.ele) p.ele = Math.min(o.tem, p.minhaAte);
    if (o.eco) { const r = num(agora - o.eco - num(o.seg, 0, 5000), 0, 3000); p.rtt += (r - p.rtt) * (r > p.rtt ? .25 : .06); p.atraso = Math.round(limite(Math.ceil(p.rtt / 2 / 16.7) + 2, 3, 16)); } if (o.at > p.at) { p.at = o.at; p.atEm = agora; } if (o.T > p.tDele) { p.tDele = o.T; p.tEm = agora; }
    if (Array.isArray(o.h)) { p.hashDele.set(o.h[0], o.h[1]); compara(o.h[0]); }
  }
  const compara = t => { const p = P, a = p.meuHash.get(t), b = p.hashDele.get(t); if (a === undefined || b === undefined) return; A.conferidos = (A.conferidos || 0) + 1; p.hashDele.delete(t); if (a !== b && !p.torto) { p.torto = true; A.tortos = (A.tortos || 0) + 1; console.info('luta diferente no passo ' + t); if (dono) parte({ i: F.onde(), zera: false }); else envia({ t: 'torto', n: p.n }); } };
  function roda() {
    const p = P, a = p.fila[0].get(p.T), b = p.fila[1].get(p.T); if (a === undefined || b === undefined) return false; p.fila[0].delete(p.T); p.fila[1].delete(p.T); const l = [a, b].map((x, i) => ({ cmd: p.cmds[i], ato: solta(x, p.cmds[i], PASSO) })); F.tique(l); p.T++; if (p.T % 30 === 0) { p.meuHash.set(p.T, F.resumo()); if (p.meuHash.size > 40) p.meuHash.delete(p.meuHash.keys().next().value); compara(p.T); } return true;
  }
  function passo(real) {
    const p = P; if (!p?.foi) return; const agora = performance.now(), c = controle.cmd; PEDIDOS.forEach((k, i) => { if (c.pede[k] < 1) { p.bits |= 1 << i; c.pede[k] = 9; } });
    // quem está adiantado anda um tiquinho mais devagar, até os dois ficarem no mesmo passo
    const eleEm = p.tDele + Math.min(30, (agora - p.tEm + p.rtt / 2) / 16.7), frente = p.T - eleEm; p.K = p.tEm ? 1 - limite((frente - .7) * .03, 0, .12) : 1; p.acc = Math.min(p.acc + real * p.K, .13); let k = 0;
    while (p.acc >= PASSO && k++ < 8) { amostra(); if (P !== p || !p.foi) return; if (!roda()) { p.acc = Math.min(p.acc, PASSO); break; } if (P !== p) return; p.acc -= PASSO; p.parado = agora; } if (agora - p.ultimo > 28) manda(agora); const parou = agora - p.parado > 450; if (parou !== !aviso.hidden) { aviso.hidden = !parou; if (parou) aviso.querySelector('span').textContent = fundo ? 'O amigo saiu da tela do jogo' : 'Esperando o amigo'; }
  }

  /* ---------- recados ---------- */
  function ouve(o) {
    ouvi = performance.now(); if (o.t === 'c') return comandos(o); if (o.t === 'eu') return conhece(o); if (o.t === 'cheia') return falha('cheia');
    if (o.t === 'partida' && !dono) { const c = confere(o.c); if (c && Number.isSafeInteger(o.n) && (!P || o.n > P.n)) prepara(o.n, c); } else if (o.t === 'pronto' && P && o.n === P.n) { P.prontoDele = true; vai(); } else if (o.t === 'pede' && dono && P && !P.montando) { const q = o.q || {}; parte({ fase: FASES.some(f => f.id === q.fase) ? q.fase : undefined, i: Number.isInteger(q.i) ? q.i : 0, pula: !!q.pula, zera: q.zera === false ? false : undefined }); } else if (o.t === 'torto' && dono && P?.foi && o.n === P.n) parte({ i: F.onde(), zera: false });
    else if (o.t === 'sala') { if (P) { P = null; aviso.hidden = true; F.paraInicio(); } } else if (o.t === 'fundo') { fundo = !!o.v; if (P) P.parado = Math.min(P.parado, performance.now() - (fundo ? 500 : 0)); }
    else if (o.t === 'tchau') { const luta = naLuta(); via?.fecha(); via = null; dele = null; aviso.hidden = true; if (luta) { P.foi = false; P.n = -1; estado = 'foi'; abre(true); } else if (dono) { estado = 'esperando'; F.separa(); F.repinta(); abre(true); } else { larga(); erro = 'Quem criou a sala saiu.'; F.separa(); abre(true); } }
  }
  setInterval(() => { if (estado !== 'junto') return; envia({ t: 'oi' }); if (performance.now() - ouvi > (fundo ? 60000 : P?.montando ? 45000 : 12000)) { via?.fecha(); caiu(); } }, 1000);
  document.addEventListener('visibilitychange', () => { envia({ t: 'fundo', v: document.hidden }); if (!document.hidden) ouvi = Math.max(ouvi, performance.now() - 4000); }); addEventListener('pagehide', e => { if (!e.persisted) envia({ t: 'tchau' }); });

  /* ---------- botões ---------- */
  const bt = (id, f) => $(id).addEventListener('click', () => { F.som.liga(); F.som.botao(); f(); });
  bt('#btAmigo', () => abre(true)); bt('#btFechaSala', () => { if (estado === 'abrindo' || estado === 'ligando') larga(); erro = ''; abre(false); pinta(); }); bt('#btCria', () => cria()); $('#formEntra').addEventListener('submit', e => { e.preventDefault(); F.som.liga(); F.som.botao(); entra($('#campoCodigo').value); }); $('#campoCodigo').addEventListener('input', e => { const t = A.rede.arrumaCodigo(e.target.value); if (t !== e.target.value) e.target.value = t; if (erro) { erro = ''; pinta(); } });
  for (const b of painel.querySelectorAll('.sairSala')) b.addEventListener('click', () => { F.som.botao(); sai(); }); for (const b of painel.querySelectorAll('.sigo')) b.addEventListener('click', () => { F.som.botao(); envia({ t: 'tchau' }); larga(); abre(false); F.sozinho(); });
  const convite = () => { const u = new URL(location.href); u.search = '?sala=' + codigo; u.hash = ''; return u.href; }; bt('#btConvite', async () => { const b = $('#btConvite'), t = 'Vem jogar Serpente comigo: ' + convite(); let ok = false; if (controle.modo === 'toque' && navigator.share) try { await navigator.share({ text: t }); return; } catch (e) { if (e?.name === 'AbortError') return; } try { await navigator.clipboard.writeText(convite()); ok = true; } catch { const c = $('#linkConvite'); c.value = convite(); c.hidden = false; c.focus(); c.select(); try { ok = document.execCommand('copy'); } catch {} } b.textContent = ok ? 'Convite copiado' : 'Copie o endereço abaixo'; clearTimeout(tAviso); tAviso = setTimeout(() => { b.textContent = 'Enviar convite'; }, 2600); });
  painel.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('#btFechaSala').hidden) { e.stopPropagation(); $('#btFechaSala').click(); } });

  return Object.defineProperties(A, Object.getOwnPropertyDescriptors({
    get naSala() { return estado === 'junto' || estado === 'caiu'; }, get dono() { return dono; }, get estado() { return estado; }, get codigo() { return codigo; }, get P() { return P; }, get dele() { return dele; }, get aberto() { return !painel.hidden; }, podeJogar: () => dono && podeComecar(), pinta, mudei, passo, cria, entra, sai, parte,
    pede(q) { if (dono) parte(q); else envia({ t: 'pede', q }); }, ato(k) { if (P?.foi && P.atos.length < 4) P.atos.push(k); },
    /** os dois voltam para a tela de escolha, ainda na sala */
    paraSala() { envia({ t: 'sala' }); P = null; aviso.hidden = true; F.paraInicio(); },
    /** abriu a página por um convite */
    chegou() { let dentro = true; try { dentro = window.top !== window; } catch {} $('#btAmigo').hidden = dentro; const c = A.rede.arrumaCodigo(new URLSearchParams(location.search).get('sala')); if (!dentro && c.length === 6) { $('#campoCodigo').value = c; painel.classList.add('convidado'); abre(true); } pinta(); },
  }));
}
