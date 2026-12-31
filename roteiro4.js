// O roteiro da fase 4: o pântano dos monstros. Uma novidade de cada vez, primeiro sozinha, depois misturada.
export const CAPITULOS = [
  {
    nome: 'Beira do brejo', x: 1.2, gente: 15, escolha: true, vasos: [[9.6, -1.7, 'energia'], [17, 1.8, 'vida'], [21.8, -1.7, ['energia', 'vida']]],
    *roda(J) {
      J.musica(); J.prende(-2.4, 14.5); yield .5; J.titulo('Beira do brejo'); const g = J.boneco('gosma', Math.min(11, J.H.x + 4.4), .2); yield 1; yield* J.aprende('gosma', () => g.morto, 12); yield () => J.limpo(); yield .3;
      J.onda(['gosma', 10.8, .7], ['gosminha', 2.4, -.8], ['gosminha', 11.8, -.9]); yield () => J.limpo();
      yield* J.segue(18.4, 26); J.prende(14, 26.2); const c = J.boneco('cascudo', Math.min(24.6, J.H.x + 5), .1); yield 1; yield* J.aprende('cascudo', () => c.morto || c.estado === 'tonto', 13); yield () => J.restam(0);
      J.onda(['cascudo', 24.4, -.6], ['gosma', 15.6, .8]); yield () => J.limpo(); yield* J.escolha();
    },
  },
  {
    nome: 'Passarela torta', x: 26.4, gente: 15, escolha: true, vasos: [[29, -1.6, 'energia'], [39.4, 1.6, ['vida', 'energia']], [50.6, -1.6, 'vida']],
    *roda(J) {
      J.musica(); yield* J.segue(32.4, 40.6); J.prende(28, 40.8); J.titulo('Passarela torta'); const o = J.boneco('olhudo', Math.min(39, J.H.x + 4.2), -.2); yield 1; yield* J.aprende('olhudo', () => o.morto || J.rebateu, 13); yield () => J.limpo();
      J.onda(['olhudo', 39.2, -.7], ['gosma', 30, .6]); yield () => J.restam(1); J.onda(['gosma', 38.6, .5], ['olhudo', 29.4, -.8]); yield () => J.limpo();
      yield* J.segue(45, 52.6); J.prende(40.8, 52.8); J.onda(['cascudo', 51.4, 0], ['olhudo', 42.4, -.9]); yield () => J.restam(1); J.onda(['cascudo', 42.2, .5], ['olhudo', 51, .8], ['gosma', 50, -.7]); yield () => J.limpo(); yield* J.escolha();
    },
  },
  { nome: 'Ogro do Brejo', x: 53.6, rival: 'ogro', escolha: true, vasos: [[55.4, -1.7, ['energia', 'vida']]], *roda(J) { J.musica(); yield* J.segue(59, 71); J.bombas([[57.2, -1.6], [69.4, 1.6]]); yield* J.duelo('ogro', { a: 55, b: 71.4, x: 66 }); J.bombas([]); yield* J.escolha(); } },
  {
    nome: 'Bosque dos cogumelos', x: 72.4, gente: 32, escolha: true, vasos: [[79.6, 1.8, 'energia'], [92.4, 1.8, ['vida', 'energia']]],
    *roda(J) {
      J.musica(); yield* J.segue(78.2, 92.8); J.prende(73.2, 93); J.titulo('Bosque dos cogumelos'); const b = J.boneco('bocarra', Math.min(88, J.H.x + 3.6), .1); yield 1; yield* J.aprende('bocarra', () => b.morto || b.cravada, 13); yield () => J.limpo();
      J.bombas([[77.4, .9], [83, -1.3], [88.6, 1]]); yield .5; J.onda(['gosma', 82.2, -.4], ['gosma', 84, .5], ['bocarra', 76.6, -.7]); yield .6; yield* J.aprende('bomba', () => J.L.bombas.l.some(q => q.t || q.k < .5), 10); yield () => J.restam(2);
      J.onda(['cascudo', 90.6, .3], ['olhudo', 75.2, -.9], ['bocarra', 86, -.8]); yield () => J.restam(1); J.onda(['olhudo', 90.8, -.8], ['bocarra', 77, .6], ['cascudo', 75, -.3], ['gosma', 88.4, 1]); yield () => J.limpo(); J.bombas([]);
      // a recompensa: dez segundos em que nada para o herói
      yield 1; J.L.poeEscama(J.H.x < 83 ? J.H.x + 3.2 : J.H.x - 3.2, .3); J.dica('escama'); yield () => J.H.ouro > 0; J.dica(null); yield .5; yield* J.enxame(14, 74.4, 91.8, ['gosma', 'gosminha', 'bocarra', 'gosminha', 'olhudo', 'gosma', 'gosminha']); yield () => J.limpo(); yield* J.escolha();
    },
  },
  { nome: 'Hidra', x: 95.6, rival: 'hidra', vasos: [[97.4, 1.8, ['vida', 'energia']]], *roda(J) { J.musica(null); yield* J.segue(104, 117.2); J.bombas([[102.2, 1.7], [114.6, 1.7]]); yield* J.duelo('hidra', { a: 99.6, b: 117.2, x: 109, ultimo: true }); } },
];
