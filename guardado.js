// O que o jogo lembra de uma visita para a outra. Fica só neste aparelho; se o navegador não deixar guardar, vale até a página fechar.
import { LUTADORES } from './lutadores.js';

const CHAVE = 'serpente.progresso', ANTIGA = 'serpente.recorde';
const novo = () => ({ v: 1, lutadores: ['serpente'], escolhido: 'serpente', fase: 'trilha', fases: {}, baus: [], teste: false, par: '', poder: '', torre: 0 });

function abre() {
  const o = novo();
  try {
    const t = localStorage.getItem(CHAVE), g = t ? JSON.parse(t) : null;
    if (g && typeof g === 'object') {
      if (Array.isArray(g.lutadores)) o.lutadores = [...new Set(['serpente', ...g.lutadores.filter(id => LUTADORES[id])])]; if (LUTADORES[g.escolhido]) o.escolhido = g.escolhido; if (typeof g.fase === 'string') o.fase = g.fase;
      for (const [k, f] of Object.entries(g.fases || {})) if (f && typeof f === 'object') o.fases[k] = { venceu: !!f.venceu, recorde: +f.recorde || 0, nota: String(f.nota || '').slice(0, 1), com: LUTADORES[f.com] ? f.com : '' }; if (Array.isArray(g.baus)) o.baus = g.baus.filter(b => typeof b === 'string'); o.teste = !!g.teste; if (LUTADORES[g.par]) o.par = g.par; if (LUTADORES[g.poder]) o.poder = g.poder; o.torre = Math.max(0, Math.min(9999, Math.floor(+g.torre || 0)));
    } else {   // antes só havia o recorde, e ele só era gravado por quem vencia a primeira fase
      const r = +localStorage.getItem(ANTIGA) || 0; if (r > 0) { o.fases.trilha = { venceu: true, recorde: r, nota: '', com: 'serpente' }; o.lutadores.push('barbaro', 'gelo', 'vulcao'); }
    }
  } catch {} return o;
}
export const guardado = abre();
export const grava = () => { try { localStorage.setItem(CHAVE, JSON.stringify(guardado)); } catch {} };
export const livre = id => guardado.teste || guardado.lutadores.includes(id);
/** o poder de um rival vencido fica com a pessoa; o da serpente vem com o templo dela, no fim da primeira fase */
export const temPoder = id => guardado.teste || (id === 'serpente' ? !!guardado.fases.trilha?.venceu : guardado.lutadores.includes(id));
export const faseLivre = f => !f.precisa || guardado.teste || !!guardado.fases[f.precisa]?.venceu;
/** devolve true só na primeira vez */
export function libera(id) { if (guardado.lutadores.includes(id)) return false; guardado.lutadores.push(id); grava(); return true; }
/** guarda o resultado de uma fase vencida e diz se foi recorde */
export function venceuFase(id, pontos, nota, com) { const a = guardado.fases[id] || { recorde: 0, nota: '' }, novo = pontos > a.recorde; guardado.fases[id] = { venceu: true, recorde: Math.max(a.recorde, Math.floor(pontos)), nota: novo || !a.nota ? nota : a.nota, com: novo ? com : a.com }; grava(); return novo && a.recorde > 0; }
