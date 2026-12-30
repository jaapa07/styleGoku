// Liga dois aparelhos direto um no outro, pela internet. O PeerJS só apresenta os dois; depois disso a conversa não passa por servidor nenhum
// (a não ser quando a rede de um deles não deixa, e aí ela passa por um repetidor).
const NOME = 'serpente-trilha-v1-', LETRAS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const novoCodigo = () => Array.from(crypto.getRandomValues(new Uint8Array(6)), b => LETRAS[b % 32]).join('');
export const arrumaCodigo = t => String(t || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
let lib = null; const carrega = () => lib ??= new Promise((ok, erro) => { const s = document.createElement('script'); s.src = './lib/peerjs/peerjs.min.js'; s.onload = () => window.Peer ? ok(window.Peer) : erro(new Error('peerjs')); s.onerror = () => { lib = null; erro(new Error('peerjs')); }; document.head.append(s); });
const MOTIVO = { 'unavailable-id': 'usado', 'peer-unavailable': 'naoachei', 'browser-incompatible': 'navegador', network: 'servico', 'server-error': 'servico', 'socket-error': 'servico', 'socket-closed': 'servico', 'ssl-unavailable': 'servico', webrtc: 'ligacao' };

/** uma conversa aberta: envia(objeto), fecha(), e quem usa põe aoOuvir e aoCair */
function conversa(c) {
  const via = { aoOuvir: null, aoCair: null, viva: true, envia(o) { if (via.viva && c.open) try { c.send(o); } catch (e) { console.warn(e); } }, fecha() { via.aoCair = null; via.viva = false; setTimeout(() => { try { c.close(); } catch {} }, 150); } };
  const caiu = () => { if (via.viva) { via.viva = false; via.aoCair?.(); } }; c.on('data', o => { if (via.viva && o && typeof o === 'object') via.aoOuvir?.(o); }); c.on('close', caiu); c.on('error', caiu); c.on('iceStateChanged', e => { if (e === 'failed' || e === 'closed') caiu(); }); return via;
}
/** cria a sala e espera. ev: abriu(), chegou(via), erro(motivo). Quem cria costuma sair da página para mandar o código: ao voltar, a sala se refaz com o mesmo código */
export function abreSala(codigo, ev) {
  let peer = null, fim = false, aberta = false, desde = 0;
  const nasce = Peer => { desde = Date.now(); const p = peer = new Peer(NOME + codigo); p.on('open', () => { if (!fim && !aberta) { aberta = true; ev.abriu(); } }); p.on('connection', c => c.on('open', () => { if (!fim) ev.chegou(conversa(c)); })); p.on('error', e => { if (!fim && !aberta && p === peer) ev.erro(MOTIVO[e.type] || 'servico'); }); };
  const cuida = () => { if (fim || !aberta || !peer || document.hidden || Date.now() - desde < 2500) return; if (peer.destroyed) nasce(window.Peer); else if (peer.disconnected) { desde = Date.now(); try { peer.reconnect(); } catch {} } }, vigia = setInterval(cuida, 1500); document.addEventListener('visibilitychange', cuida);
  carrega().then(Peer => { if (!fim) nasce(Peer); }, () => { if (!fim) ev.erro('servico'); });
  return { fecha() { fim = true; clearInterval(vigia); document.removeEventListener('visibilitychange', cuida); setTimeout(() => peer?.destroy(), 400); } };
}
/** entra na sala de alguém. ev: chegou(via), erro(motivo). tenta() liga de novo depois de uma queda */
export function entraSala(codigo, ev) {
  let peer = null, fim = false, vez = 0;
  const tenta = () => { const n = ++vez; let feito = false; const erro = m => { if (!feito && !fim && n === vez) { feito = true; ev.erro(m); } };
    carrega().then(Peer => { if (fim || n !== vez) return; peer?.destroy(); const p = peer = new Peer(); setTimeout(() => erro('ligacao'), 18000); p.on('error', e => erro(MOTIVO[e.type] || 'servico'));
      p.on('open', () => { if (fim || feito || n !== vez) return; const c = p.connect(NOME + codigo, { reliable: false, serialization: 'json' }); c.on('open', () => { if (fim || feito || n !== vez) return c.close(); feito = true; ev.chegou(conversa(c)); }); c.on('error', () => erro('ligacao')); }); }, () => erro('servico')); };
  tenta(); return { tenta, fecha() { fim = true; setTimeout(() => peer?.destroy(), 400); } };
}
