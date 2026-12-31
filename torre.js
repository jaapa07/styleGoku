// A torre infinita: um andar atrás do outro, cada vez mais difícil. Cada andar sorteia o lugar, quem aparece e uma regra.
import { acaso } from './acaso.js';
import { limite, mix } from './util.js';

const ARENAS = [[15, 26.2], [28.2, 40], [41.2, 52.4], [56.6, 70], [74.6, 92]], TOPO = [98.8, 117.4], RIVAIS = ['barbaro', 'gelo', 'vulcao', 'raio', 'negro', 'ogro', 'sombrio'];
/** quem pode aparecer: a partir de que andar, quanto "custa" e quantos cabem juntos */
const GENTE = { normal: [1, 1, 6], atirador: [1, 1.5, 2], vulto: [2, 1.8, 3], kokeshi: [3, 2, 2], escudeiro: [4, 2.4, 2], voador: [6, 2, 2], pesado: [4, 3.4, 2], faisca: [7, 2, 3], lanterna: [9, 2.2, 1], gosma: [2, 2.2, 2], cascudo: [5, 2.4, 2], olhudo: [6, 2, 2], bocarra: [7, 2.4, 2] };
/** a regra do andar. de = primeiro andar em que pode sair; so = só estes inimigos; verba, vida, dano = multiplicam */
const REGRAS = [
  { id: 'raios', nome: 'Chuva de raios', de: 3 }, { id: 'escuro', nome: 'No escuro: acenda as lanternas', de: 4, arena: 4 }, { id: 'laminas', nome: 'Lâminas no caminho', de: 4, arena: 3 },
  { id: 'enxame', nome: 'Enxame: muitos e fracos', de: 3, so: ['normal', 'kokeshinha'], verba: 1.7, vida: .5, juntos: 3 }, { id: 'gigantes', nome: 'Só os grandes', de: 6, so: ['pesado', 'escudeiro'] },
  { id: 'vidro', nome: 'Vidro: todo mundo cai rápido', de: 5, vida: .45, dano: 1.7 }, { id: 'sombras', nome: 'Só sombras', de: 5, so: ['vulto', 'kokeshi'] }, { id: 'ceu', nome: 'Ataque pelo alto', de: 8, so: ['voador', 'atirador', 'olhudo'] }, { id: 'monstros', nome: 'Noite dos monstros', de: 6, so: ['gosma', 'cascudo', 'olhudo', 'bocarra'] },
];
export const forcaDe = n => ({ vida: 1 + .1 * (n - 1), dano: Math.min(4, .95 + .09 * (n - 1)) });
const sorteio = l => l[Math.floor(acaso() * l.length)];

export const TORRE = [{
  nome: 'Primeiro andar', x: 20, gente: 1, vasos: [],
  *roda(J) {
    const { L, H } = J; let antes = null, regraAntes = null, rivais = 0; J.preparaRival(RIVAIS[0]);
    for (let n = 1; ; n++) {
      const F = forcaDe(n), duelo = n % 5 === 0, festa = n % 10 === 7; let R = null; J.andar(n);
      if (!duelo && !festa && n > 2) { const l = REGRAS.filter(q => q.de <= n && q !== regraAntes); if (n % 5 !== 1) R = sorteio(l); } regraAntes = R;
      let A = duelo ? TOPO : ARENAS[R?.arena ?? 0]; if (!duelo && R?.arena === undefined) A = sorteio(ARENAS.filter(q => q !== antes)); if (n === 1) A = ARENAS[0]; antes = A; const [a, b] = A, meio = (a + b) / 2;
      if (n > 1) yield* J.sobe(duelo ? a + 4.6 : meio, a, b); else J.prende(a, b); L.brando = F.dano * (R?.dano || 1);
      J.musica(); if (n > 1) J.grito('Andar ' + n, duelo ? 'O dono do andar' : festa ? 'Andar dourado' : R?.nome || '', { canto: true, dura: 2.3 });
      if (duelo) {
        const id = RIVAIS[rivais++ % RIVAIS.length]; yield .9; if (id === 'sombrio') J.candeias([[100.9, -1.8], [105.1, -1.9], [113.6, -1.8]]); yield* J.duelo(id, { a, b, x: 111, vida: .7 + .05 * n }); J.candeias([]); J.preparaRival(RIVAIS[rivais % RIVAIS.length]); yield 1;
      } else if (festa) {
        yield .8; L.poeEscama(H.x + (H.x < meio ? 3 : -3), .3); J.dica('escama'); yield () => H.ouro > 0; J.dica(null); yield* J.enxame(18, a + 1, b - 1, ['normal', 'vulto', 'kokeshi', 'normal', 'atirador', 'normal']); yield () => J.limpo();
      } else {
        if (R?.id === 'escuro') { J.candeias([a + 3, meio, b - 3].map((x, i) => [x, -1.8 - .1 * (i % 2)]), { dura: 12 }); J.treva(1); } if (R?.id === 'raios') J.raios(Math.max(1.5, 3 - n * .05), Math.max(2.4, 4.6 - n * .06), 2.4); if (R?.id === 'laminas') J.laminas(3.2, 4.4, 1.4);
        // a verba do andar vira uma fila de inimigos; eles entram conforme abre lugar
        const tipos = R?.so || Object.keys(GENTE).filter(t => GENTE[t][0] <= n), fila = []; let verba = (6 + 1.5 * Math.min(n, 16)) * (R?.verba || 1);
        while (verba > 0 && fila.length < 30) { const t = sorteio(tipos); verba -= GENTE[t]?.[1] || .8; fila.push(t); } const juntos = Math.min(6, 3 + Math.floor((n + 1) / 3)) + (R?.juntos || 0); let lado = 1; yield .7;
        while (fila.length) {
          const vivos = L.inimigos.filter(q => !q.morto); if (vivos.length >= juntos) { yield .2; continue; }
          let i = fila.findIndex(t => vivos.filter(q => q.tipo === t).length < (GENTE[t]?.[2] || 6)); if (i < 0) { yield .3; continue; } const [t] = fila.splice(i, 1); lado = -lado;
          let x = H.x + lado * (3.2 + 2.6 * acaso()); if (x < a + .7 || x > b - .7) x = H.x - lado * (3.2 + 2 * acaso()); const q = J.boneco(t, limite(x, a + .7, b - .7), mix(-1.4, 1.5, acaso())), v = F.vida * (R?.vida || 1); q.vida *= v; q.vidaMax *= v; yield .34;
        }
        yield () => J.limpo(); J.raios(); J.laminas(); J.treva(0);
      }
      yield () => H.vida > 0 && H.estado !== 'caido'; L.guarda(); H.cura(H.vidaMax * .1); yield .7; if (n % 3 === 0) yield* J.escolha(8); J.candeias([]);
    }
  },
}];
