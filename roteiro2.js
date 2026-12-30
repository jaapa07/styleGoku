// O roteiro da fase 2: a subida da montanha da tempestade. A receita é a mesma do roteiro.js.
// Cada lugar traz uma novidade, primeiro sozinha e com a dica na tela, depois misturada com o que a pessoa já conhece.
export const CAPITULOS = [
  {
    nome: 'Escadaria', x: 1.2, gente: 10, escolha: true, vasos: [[9.4, -1.7, 'energia'], [16.8, 1.8, 'vida'], [17.7, 1.75, 'energia']],
    *roda(J) {
      J.musica(); J.prende(-2.4, 14.5); yield .5; J.titulo('Escadaria dos cedros'); J.onda(['normal', 7.6, .6], ['normal', 9.0, -.8]); yield () => J.limpo(); yield .4;
      const e = J.boneco('escudeiro', Math.min(12.6, J.H.x + 4), .1); yield 1.1; yield* J.aprende('escudo', () => !e.escudo || e.morto, 12); yield () => J.limpo();
      yield* J.segue(18.4, 26); J.prende(14, 26.2); J.onda(['escudeiro', 22.4, 0], ['atirador', 24.6, -1.1], ['normal', 15.6, .8]); yield () => J.restam(1);
      J.onda(['normal', 23.4, .9], ['normal', 15.4, -.7], ['escudeiro', 24.2, -.3], ['atirador', 15.0, 1.2]); yield () => J.limpo(); yield* J.escolha();
    },
  },
  {
    nome: 'Campo de espadas', x: 26.4, gente: 12, escolha: true, vasos: [[28.6, -1.7, 'energia'], [40.4, 1.8, ['vida', 'energia']], [51.6, -1.7, 'vida']],
    *roda(J) {
      J.musica(); yield* J.segue(31.6, 39.6); J.prende(26.4, 39.8); J.titulo('Campo de espadas'); J.raios(1.7, 2.5, .8); J.onda(['normal', 35.8, .7], ['normal', 37.2, -.9], ['normal', 28.4, -.3]); yield .6; yield* J.aprende('raio', () => J.limpo(), 7); yield () => J.limpo(); J.raios(); yield .5;
      const t = J.boneco('voador', Math.min(38, J.H.x + 3.4), .1); yield 1.2; yield* J.aprende('voador', () => t.morto, 12); yield () => J.limpo();
      yield* J.segue(44.4, 52.6); J.prende(39.8, 52.8); J.raios(3, 4.6, 2.5); J.onda(['voador', 48.4, -.8], ['voador', 41.4, .8], ['normal', 49.8, .5], ['atirador', 51.2, -1]); yield () => J.restam(1);
      J.onda(['pesado', 48.8, 0], ['escudeiro', 41.4, .3], ['voador', 50.2, 1], ['normal', 50.8, -.8]); yield () => J.limpo(); J.raios(); yield* J.escolha();
    },
  },
  {
    nome: 'Ponte dos ventos', x: 51.4, gente: 8, vasos: [[52.6, 1.75, 'vida'], [71.4, -1.7, 'vida'], [72.2, 1.75, 'energia']],
    *roda(J) {
      J.musica(); yield* J.segue(58.8, 69.4); J.prende(54.6, 69.4); J.titulo('Ponte dos ventos'); J.vento(6, 8.5, { espera: 2.6 });
      J.onda(['voador', 64.6, -.7], ['normal', 56.2, .8], ['voador', 66.4, .9]); yield () => J.restam(1); J.onda(['normal', 65, .8], ['atirador', 67, -1], ['voador', 56.4, -.2]); yield () => J.restam(1);
      J.onda(['escudeiro', 65.4, 0], ['atirador', 56, .7]); yield () => J.limpo(); J.vento();
    },
  },
  { nome: 'O seu reflexo', x: 58.4, rival: 'reflexo', escolha: true, vasos: [], *roda(J) { J.musica(); J.prende(54.6, 69.4); yield* J.duelo('reflexo', { a: 54.6, b: 69.4, x: 65.6 }); yield* J.escolha(); } },
  {
    nome: 'Gruta de cristal', x: 73.2, gente: 26, escolha: true, vasos: [[80.2, 1.8, 'energia'], [91.2, 1.75, ['vida', 'energia']]],
    *roda(J) {
      J.musica(); yield* J.segue(79, 91.8); J.prende(74.4, 92.2); J.titulo('Gruta de cristal'); const f = J.boneco('faisca', Math.min(86, J.H.x + 3.6), .1); yield 1.2; yield* J.aprende('faisca', () => f.morto, 10); yield () => J.limpo();
      J.onda(['faisca', 85.4, -.6], ['normal', 77, .7], ['normal', 86.6, .9], ['faisca', 76.4, -.8]); yield () => J.restam(1);
      J.onda(['pesado', 85.8, 0], ['faisca', 77, -.4], ['voador', 87.2, .8]); yield () => J.restam(1); J.onda(['escudeiro', 84.8, .6], ['escudeiro', 76.4, -.5], ['atirador', 89, -1], ['faisca', 87.2, .2]); yield () => J.limpo();
      // a recompensa: dez segundos em que nada para o herói
      yield 1; J.L.poeEscama(J.H.x < 82.5 ? J.H.x + 3.2 : J.H.x - 3.2, .1); J.dica('escama'); yield () => J.H.ouro > 0; J.dica(null); yield .5; yield* J.enxame(14, 75.4, 91.2, ['normal', 'voador', 'normal', 'faisca', 'normal', 'atirador', 'escudeiro']); yield () => J.limpo(); yield* J.escolha();
    },
  },
  { nome: 'Cavaleiro do Raio', x: 94.8, rival: 'raio', vasos: [[96.2, -1.7, ['vida', 'energia']]], *roda(J) { J.musica(null); yield* J.segue(103.4, 117); yield* J.duelo('raio', { a: 98.6, b: 117, x: 110.6, ultimo: true }); } },
];
