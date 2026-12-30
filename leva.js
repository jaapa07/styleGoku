// O que a pessoa leva para a fase: o parceiro da dupla e o poder tomado. Aqui ficam os desenhos dos poderes e a janelinha de escolha.
import { LUTADORES, ORDEM } from './lutadores.js';

const D = {
  serpente: '<path d="M11 30c8 5 19 2 19-5s-17-4-17-11c0-5 6-8 12-6" fill="none" stroke-width="5" stroke-linecap="round"/><path d="M23 4l10 3-6 7z"/>',
  barbaro: '<path d="M10 6c3 9 3 19-2 29 6-7 9-18 2-29zM21 4c3 10 3 21-2 32 7-9 9-21 2-32zM32 6c3 9 3 19-2 29 6-7 9-18 2-29z"/>',
  gelo: '<path d="M20 4v32M6 12l28 16M34 12L6 28M15 6l5 5 5-5M15 34l5-5 5 5" fill="none" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/>',
  vulcao: '<path d="M21 3c2 8 11 11 11 21 0 8-6 13-12 13S8 32 8 25c0-6 4-8 5-13 4 2 5 5 5 8 3-4 4-10 3-17z"/>',
  raio: '<path d="M23 3L8 23h9l-3 14 17-21h-9z"/>',
  sombrio: '<path d="M26 4a17 17 0 1 0 9 24A14 14 0 0 1 26 4z"/>',
};
export const orbe = id => `<svg viewBox="0 0 40 40" aria-hidden="true">${D[id]}</svg>`;

export function criarLeva({ guardado, grava, livre, temPoder, rosto, som, capitao, parDe, poderDe, equipa, modo }) {
  const $ = s => document.querySelector(s), tela = $('#inicio'), menu = $('#menuLeva'), caixa = $('#leva'), opcoes = $('#opcoes'); let aberto = '';
  const TIPO = {
    par: { titulo: 'Escolha o parceiro', pode: id => id !== capitao() && livre(id), agora: parDe, guarda: id => { guardado.par = id; }, nada: 'Sem parceiro, você luta com um só.', sobre: F => `${F.nome}: ${{ teclado: 'aperte I', toque: 'toque em Trocar', controle: 'aperte LT' }[modo()]} no meio da luta e ele entra batendo. A vida é da dupla.` },
    poder: { titulo: 'Poder tomado', pode: id => id !== capitao() && temPoder(id), agora: () => poderDe() === capitao() ? '' : poderDe(), guarda: id => { guardado.poder = id; }, nada: 'Você leva só o poder do seu lutador.', sobre: F => `${F.poder.nome}: ${{ teclado: 'aperte U', toque: 'toque em Tomado', controle: 'aperte RT' }[modo()]}. Junte com outro poder e sai um ataque novo.` },
  };
  const cores = (e, F) => { e.style.setProperty('--c1', F ? F.cores[0] : '#fff'); e.style.setProperty('--c2', F ? F.cores[1] : '#3d6b60'); e.style.setProperty('--c3', F ? F.cores[2] : '#16322a'); };
  const desenho = (tipo, id) => !id ? '<svg class="vazio" viewBox="0 0 40 40" aria-hidden="true"><path d="M20 10v20M10 20h20"/></svg>' : tipo === 'par' ? `<img src="${rosto(LUTADORES[id].arquivo)}" alt="">` : orbe(id);
  const eu = {
    /** os dois círculos ao lado dos lutadores */
    pinta() {
      let algum = false; for (const b of caixa.children) { const t = b.dataset.tipo, T = TIPO[t], id = T.agora(), tem = ORDEM.some(T.pode), r = b.firstElementChild; b.hidden = !tem; algum ||= tem; b.dataset.id = id; cores(r, LUTADORES[id]); r.classList.toggle('poder', t === 'poder' && !!id); r.innerHTML = desenho(t, id); b.setAttribute('aria-label', `${T.titulo}. Agora: ${id ? (t === 'par' ? LUTADORES[id].nome : LUTADORES[id].poder.nome) : 'nenhum'}`); b.setAttribute('aria-expanded', String(aberto === t)); }
      caixa.hidden = !algum; if (aberto) eu.lista();
    },
    lista() {
      const T = TIPO[aberto], foco = document.activeElement?.closest?.('#opcoes button')?.dataset.id, atual = T.agora(), l = ['', ...ORDEM.filter(T.pode)]; if (l.length < 2) return eu.fecha(); $('#tLeva').textContent = T.titulo;
      opcoes.replaceChildren(...l.map(id => { const b = document.createElement('button'); b.type = 'button'; b.className = 'rostinho' + (aberto === 'poder' && id ? ' poder' : ''); b.dataset.id = id; cores(b, LUTADORES[id]); b.innerHTML = id ? desenho(aberto, id) : '<svg class="vazio" viewBox="0 0 40 40" aria-hidden="true"><path d="M12 12l16 16M28 12L12 28"/></svg>'; b.setAttribute('aria-pressed', String(id === atual)); b.setAttribute('aria-label', !id ? 'Nenhum' : aberto === 'par' ? LUTADORES[id].nome : LUTADORES[id].poder.nome); return b; }));
      $('#sobreLeva').textContent = atual ? T.sobre(LUTADORES[atual]) : T.nada; if (foco !== undefined) [...opcoes.children].find(b => b.dataset.id === foco)?.focus({ preventScroll: true });
    },
    abre(t) { if (aberto === t) return eu.fecha(); if (!ORDEM.some(TIPO[t].pode)) return; aberto = t; menu.hidden = false; tela.classList.add('levando'); som.carta(); eu.pinta(); if (modo() !== 'toque') opcoes.querySelector('[aria-pressed=true]')?.focus({ preventScroll: true }); },
    fecha() { if (!aberto) return false; aberto = ''; menu.hidden = true; tela.classList.remove('levando'); eu.pinta(); return true; },
    poe(id) { const T = TIPO[aberto]; T.guarda(id); grava(); som.escolhe(); equipa(); eu.pinta(); },
    /** no teclado: Q e F abrem, as setas escolhem, golpe fecha. Devolve true se usou a tecla */
    tecla(a, passo) { if (a === 'troca' || a === 'roubo') { eu.abre(a === 'troca' ? 'par' : 'poder'); return true; } if (!aberto) return false; if (passo) { const l = [...opcoes.children].map(b => b.dataset.id), i = l.indexOf(TIPO[aberto].agora()); eu.poe(l[(i + passo + l.length) % l.length]); [...opcoes.children].find(b => b.getAttribute('aria-pressed') === 'true')?.focus({ preventScroll: true }); return true; } if (a === 'golpe') { eu.fecha(); return true; } return true; },
  };
  caixa.addEventListener('click', e => { const b = e.target.closest('button'); if (b) { som.liga(); eu.abre(b.dataset.tipo); } }); opcoes.addEventListener('click', e => { const b = e.target.closest('button'); if (b) { som.liga(); eu.poe(b.dataset.id); } }); $('#btLeva').addEventListener('click', () => { som.liga(); som.botao(); eu.fecha(); });
  return eu;
}
