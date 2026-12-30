// Comandos do jogador: teclado, mouse, toque e controle de videogame viram a mesma coisa.
import { limite } from './util.js';

const TECLAS = { KeyA: 'esq', ArrowLeft: 'esq', KeyD: 'dir', ArrowRight: 'dir', KeyW: 'cima', ArrowUp: 'cima', KeyS: 'baixo', ArrowDown: 'baixo', KeyJ: 'golpe', KeyZ: 'golpe', KeyK: 'poder', KeyX: 'poder', KeyL: 'defesa', KeyC: 'defesa', Space: 'pulo', ShiftLeft: 'esquiva', ShiftRight: 'esquiva', KeyV: 'esquiva', KeyG: 'guarda', KeyE: 'guarda', KeyU: 'roubo', KeyF: 'roubo', KeyI: 'troca', KeyQ: 'troca', Digit1: 'op1', Digit2: 'op2', Digit3: 'op3', Numpad1: 'op1', Numpad2: 'op2', Numpad3: 'op3', KeyP: 'pausa', Escape: 'pausa', KeyM: 'mudo' };
const PEDIDOS = ['golpe', 'poder', 'esquiva', 'guarda', 'pulo', 'roubo', 'troca'], NOVO = () => ({ roubo: 9, troca: 9, golpe: 9, poder: 9, esquiva: 9, guarda: 9, pulo: 9 });

export function criarControle({ tela, alavanca, base, bola, botoes, em }) {
  // pede = segundos desde o último toque em cada ação; tPoder e tGolpe = há quanto tempo o botão está seguro
  const cmd = { x: 0, z: 0, defesa: false, poder: false, tPoder: 0, golpe: false, tGolpe: 0, pede: NOVO() }, teclas = new Set(), segura = new Set(), dedos = new Set(); let toque = null, modo = matchMedia('(pointer: coarse)').matches ? 'toque' : 'teclado', antesG = [], ligado = false;
  const muda = m => { if (m !== modo) { modo = m; em('modo', m); } };
  const aperta = a => { if (PEDIDOS.includes(a)) cmd.pede[a] = 0; else if (a === 'pausa' || a === 'mudo') em(a); };

  addEventListener('keydown', e => {
    const a = TECLAS[e.code]; if (!a || e.ctrlKey || e.metaKey || e.altKey || /INPUT|TEXTAREA/.test(e.target.tagName)) return;
    if (ligado || a === 'pausa' || a === 'mudo' || a.startsWith('op')) { if (!(e.target.tagName === 'BUTTON' && e.code === 'Space' && !ligado)) e.preventDefault(); }
    if (e.repeat) { if (ligado && !PEDIDOS.includes(a) && a !== 'pausa' && a !== 'mudo') teclas.add(a); return; }   // tecla que ficou segura enquanto a tela mudava volta a valer
    muda('teclado'); teclas.add(a); if (ligado || a === 'pausa' || a === 'mudo') aperta(a); else if (!(e.target.tagName === 'BUTTON' && e.code === 'Space')) em('tecla', a);   // nas telas, as mesmas teclas escolhem e confirmam
  });
  addEventListener('keyup', e => { const a = TECLAS[e.code]; if (!a) return; for (const [c, q] of Object.entries(TECLAS)) if (q === a && c !== e.code && fisicas.has(c)) return; teclas.delete(a); });
  const fisicas = new Set(); addEventListener('keydown', e => fisicas.add(e.code), true); addEventListener('keyup', e => fisicas.delete(e.code), true);
  const larga = () => { teclas.clear(); fisicas.clear(); segura.clear(); dedos.clear(); soltaAlavanca(); botoes.forEach(b => b.classList.remove('ativo')); }; addEventListener('blur', larga);

  // mouse: esquerdo bate, direito defende
  tela.addEventListener('contextmenu', e => e.preventDefault());
  tela.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse' || !ligado) return; if (e.button === 0) { dedos.add('golpe'); aperta('golpe'); } if (e.button === 2) segura.add('mouse'); });
  addEventListener('pointerup', e => { if (e.pointerType !== 'mouse') return; if (e.button === 0) dedos.delete('golpe'); if (e.button === 2) segura.delete('mouse'); });

  // alavanca: nasce onde o dedo encosta
  const raio = () => base.offsetWidth * .5;
  const poe = (x, y, dx = 0, dy = 0) => { base.style.transform = `translate(${x}px,${y}px) translate(-50%,-50%)`; bola.style.transform = `translate(-50%,-50%) translate(${dx}px,${dy}px)`; };
  const casa = () => { const r = alavanca.getBoundingClientRect(); poe(Math.max(raio() + 22, Math.min(r.width * .32, 128)), r.height - raio() - Math.max(20, Math.min(r.height * .16, 58))); };
  function soltaAlavanca() { toque = null; alavanca.classList.remove('ativo'); casa(); }
  alavanca.addEventListener('pointerdown', e => { if (toque) return; e.preventDefault(); muda('toque'); try { alavanca.setPointerCapture(e.pointerId); } catch {} const r = alavanca.getBoundingClientRect(), R = raio(); toque = { id: e.pointerId, x: limite(e.clientX - r.left, R * .8, r.width - R * .4), y: limite(e.clientY - r.top, R * .8, r.height - R * .6), dx: 0, dy: 0 }; alavanca.classList.add('ativo'); poe(toque.x, toque.y); });
  alavanca.addEventListener('pointermove', e => { if (!toque || e.pointerId !== toque.id) return; const r = alavanca.getBoundingClientRect(), R = raio() * .86; let dx = e.clientX - r.left - toque.x, dy = e.clientY - r.top - toque.y; const l = Math.hypot(dx, dy); if (l > R * 1.5) { toque.x += dx * (1 - R * 1.5 / l); toque.y += dy * (1 - R * 1.5 / l); } if (l > R) { dx *= R / l; dy *= R / l; } toque.dx = dx / R; toque.dy = dy / R; poe(toque.x, toque.y, dx, dy); });
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) alavanca.addEventListener(t, e => { if (toque && e.pointerId === toque.id) soltaAlavanca(); });
  for (const b of botoes) {
    const a = b.dataset.acao; b.addEventListener('pointerdown', e => { e.preventDefault(); muda('toque'); try { b.setPointerCapture(e.pointerId); } catch {} b.classList.add('ativo'); if (a === 'defesa') segura.add('toque'); else if (ligado) { dedos.add(a); aperta(a); } });
    for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(t, () => { b.classList.remove('ativo'); if (a === 'defesa') segura.delete('toque'); dedos.delete(a); });
    b.addEventListener('contextmenu', e => e.preventDefault());
  }
  addEventListener('resize', () => { if (!toque) casa(); }); requestAnimationFrame(casa);

  function lerGamepad() {
    let g = null; try { g = [...(navigator.getGamepads?.() || [])].find(q => q && q.connected && q.buttons.length > 9); } catch { return null; } if (!g) { antesG = []; return null; }
    const b = g.buttons.map(q => q.pressed || q.value > .5), novo = i => b[i] && !antesG[i]; let x = g.axes[0] || 0, z = g.axes[1] || 0; if (Math.hypot(x, z) < .22) x = z = 0; if (b[14]) x = -1; if (b[15]) x = 1; if (b[12]) z = -1; if (b[13]) z = 1;
    if (b.some(Boolean) || x || z) muda('controle');
    if (novo(9)) em('pausa'); if (ligado) { if (novo(2)) aperta('golpe'); if (novo(3)) aperta('poder'); if (novo(1)) aperta('esquiva'); if (novo(0)) aperta('pulo'); if (novo(5)) aperta('guarda'); if (novo(7)) aperta('roubo'); if (novo(6)) aperta('troca'); } else { if (novo(0)) em('confirma'); [[12, 'cima'], [13, 'baixo'], [14, 'esq'], [15, 'dir']].forEach(([b, a]) => { if (novo(b)) em('tecla', a); }); }
    antesG = b; return { x, z, defesa: b[4], poder: b[3], golpe: b[2] };
  }
  const zero = { x: 0, z: 0, defesa: false, poder: false, tPoder: 0, golpe: false, tGolpe: 0, pede: NOVO() };
  return {
    cmd, zero, get modo() { return modo; }, larga, casa,
    set ligado(v) { ligado = v; if (!v) for (const k of PEDIDOS) cmd.pede[k] = 9; }, get ligado() { return ligado; },
    passo(dt) {
      for (const k of PEDIDOS) cmd.pede[k] += dt; const g = lerGamepad(); let x = (teclas.has('dir') ? 1 : 0) - (teclas.has('esq') ? 1 : 0), z = (teclas.has('baixo') ? 1 : 0) - (teclas.has('cima') ? 1 : 0); if (toque) { x = toque.dx; z = toque.dy; if (Math.hypot(x, z) < .2) x = z = 0; } else if (!x && !z && g) { x = g.x; z = g.z; }
      const l = Math.hypot(x, z); if (l > 1) { x /= l; z /= l; } cmd.x = x; cmd.z = z; cmd.defesa = teclas.has('defesa') || segura.size > 0 || !!g?.defesa; cmd.poder = ligado && (teclas.has('poder') || dedos.has('poder') || !!g?.poder); cmd.tPoder = cmd.poder ? cmd.tPoder + dt : 0; cmd.golpe = ligado && (teclas.has('golpe') || dedos.has('golpe') || !!g?.golpe); cmd.tGolpe = cmd.golpe ? cmd.tGolpe + dt : 0; return cmd;
    },
  };
}
