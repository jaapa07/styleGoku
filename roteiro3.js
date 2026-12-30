// O roteiro da fase 3: por dentro do castelo das sombras. A receita é a mesma das outras: uma novidade de cada vez, primeiro sozinha, depois misturada.
export const CAPITULOS = [
  {
    nome: 'Portão das sombras', x: 1.2, gente: 11, escolha: true, vasos: [[9.6, -1.7, 'energia'], [17, 1.8, 'vida'], [21.8, -1.7, ['energia', 'vida']]],
    *roda(J) {
      J.musica(); J.prende(-2.4, 14.5); yield .5; J.titulo('Portão das sombras'); J.onda(['normal', 7.4, .6], ['normal', 8.8, -.8]); yield () => J.limpo(); yield .4;
      const b = J.boneco('vulto', Math.min(12, J.H.x + 3.8), .1); yield 1; yield* J.aprende('vulto', () => b.morto, 13); yield () => J.limpo();
      yield* J.segue(18.4, 26); J.prende(14, 26.2); J.onda(['vulto', 22.6, -.4], ['atirador', 24.6, -1.1], ['normal', 15.8, .8]); yield () => J.restam(1);
      J.onda(['vulto', 23.2, .7], ['normal', 15.4, -.7], ['vulto', 16.6, .9], ['atirador', 24.8, -.9], ['normal', 21.8, 1.3]); yield () => J.limpo(); yield* J.escolha();
    },
  },
  {
    nome: 'Jardim da lua', x: 26.6, gente: 21, escolha: true, vasos: [[28.4, -1.7, 'energia'], [38.6, 1.8, ['vida', 'energia']], [50.4, -1.7, 'vida']],
    *roda(J) {
      J.musica(); yield* J.segue(31.8, 40.4); J.prende(27.2, 40.6); J.titulo('Jardim da lua'); const k = J.boneco('kokeshi', Math.min(38.4, J.H.x + 3.6), .1); yield 1; yield* J.aprende('kokeshi', () => J.limpo(), 9); yield () => J.limpo();
      J.onda(['kokeshi', 37.6, -.7], ['vulto', 29, .8], ['normal', 38.6, .9]); yield () => J.restam(1); yield () => J.limpo();
      yield* J.segue(44.8, 52.4); J.prende(40.4, 52.4); J.onda(['kokeshi', 49.4, .6], ['atirador', 51, -1.1], ['kokeshi', 42, -.7]); yield () => J.restam(2);
      J.onda(['pesado', 48.6, 0], ['vulto', 42.4, .4], ['kokeshi', 50.4, -.8]); yield () => J.limpo(); yield* J.escolha();
    },
  },
  {
    nome: 'Corredor das lâminas', x: 51.8, gente: 12, vasos: [[56.4, 1.8, 'vida'], [69.8, -1.7, 'energia'], [70.2, 1.8, 'vida']],
    *roda(J) {
      J.musica(); yield* J.segue(58.6, 70.6); J.prende(55.2, 70.6); J.titulo('Corredor das lâminas'); J.laminas(3.4, 4.6, .9); yield .7; yield* J.aprende('laminas', () => false, 4.6); J.onda(['normal', 65, .7], ['normal', 57, -.8], ['vulto', 66.4, -.4]); yield () => J.restam(1);
      J.onda(['kokeshi', 65.6, 0], ['atirador', 68.6, -1.1], ['normal', 56.6, .8]); yield () => J.restam(2); J.onda(['pesado', 65.4, .2], ['vulto', 57.2, -.6], ['normal', 67.8, 1.2], ['vulto', 68, -1]); yield () => J.limpo(); J.laminas();
    },
  },
  { nome: 'Armadura Vazia', x: 58.6, rival: 'negro', escolha: true, vasos: [], *roda(J) { J.musica(); J.prende(55.2, 70.6); yield* J.duelo('negro', { a: 55.2, b: 70.6, x: 65.8 }); yield* J.escolha(); } },
  {
    nome: 'Salão das velas', x: 72.8, gente: 30, escolha: true, vasos: [[79.6, 1.8, 'energia'], [92.6, 1.8, ['vida', 'energia']]],
    *roda(J) {
      J.musica(); J.candeias([[77.8, -1.8], [83.4, -1.8], [89, -1.8]], { dura: 12 }); yield* J.segue(78.4, 92.8); J.prende(73.2, 93); J.titulo('Salão das velas'); J.treva(1); yield .8; J.onda(['vulto', Math.min(86, J.H.x + 4), .2], ['vulto', J.H.x - 3.4, .5]); yield .8; yield* J.aprende('candeia', () => J.L.candeias.acesas > 0, 12); yield () => J.limpo();
      const l = J.onda(['normal', 85, .6], ['normal', 77, -.6], ['lanterna', 86.6, -.9]); yield 1.1; yield* J.aprende('lanterna', () => l[2].morto, 11); yield () => J.restam(1);
      J.onda(['kokeshi', 84.8, .4], ['vulto', 76.6, .6], ['lanterna', 88.6, -.8], ['atirador', 90, 1]); yield () => J.restam(2); J.onda(['pesado', 85.4, 0], ['vulto', 77, -.6], ['lanterna', 90.2, .8], ['normal', 88, 1.3]); yield () => J.limpo(); J.treva(0);
      // a recompensa: dez segundos em que nada para o herói
      yield 1; J.L.poeEscama(J.H.x < 83 ? J.H.x + 3.2 : J.H.x - 3.2, .3); J.dica('escama'); yield () => J.H.ouro > 0; J.dica(null); yield .5; yield* J.enxame(14, 74.4, 91.8, ['normal', 'vulto', 'kokeshi', 'normal', 'atirador', 'normal', 'vulto']); yield () => J.limpo(); yield* J.escolha(); J.candeias([]);
    },
  },
  { nome: 'Guerreiro Sombrio', x: 96.4, rival: 'sombrio', vasos: [[97.8, -1.7, ['vida', 'energia']]], *roda(J) { J.musica(null); yield* J.segue(103.6, 117.4); J.candeias([[100.9, -1.8], [105.1, -1.9], [113.6, -1.8]]); yield* J.duelo('sombrio', { a: 98.8, b: 117.4, x: 111, ultimo: true }); } },
];
