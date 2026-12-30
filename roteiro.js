// O roteiro da fase. Cada capítulo é uma receita: "yield 1" espera um segundo, "yield () => ..." espera acontecer.
// J é o jogo. Para mudar a fase, mexa aqui: posições em metros ao longo do caminho, de 0 (entrada) a 119 (templo).

// gente = quantos inimigos o trecho tem (para a barra de quanto faltou); escolha = termina com três melhorias para escolher

export const CAPITULOS = [
  {
    nome: 'Bambuzal', x: 1.2, gente: 9, escolha: true, vasos: [[21.9, -1.6, 'vida'], [22.8, 1.75, 'energia']],
    *roda(J) {
      const H = J.H; J.musica('trilha'); J.prende(-2.4, 14.5); const b = J.boneco('normal', 8.3, .1, { manso: true }); b.vida = b.vidaMax = 62;
      yield .7; J.titulo('Bambuzal'); yield .5; J.dica('andar'); yield () => H.x > 5.6 || b.morto;
      J.dica('golpe'); yield () => b.morto; J.dica(null); yield .8;
      const c = J.boneco('normal', 11.4, -.3), n = J.defesas; c.vida = c.vidaMax = 48; c.espera = 1.3; J.dica('defesa'); yield () => J.defesas > n || c.morto; if (!c.morto) { yield .4; J.dica('golpe'); } yield () => c.morto; J.dica(null);
      yield .6; if (J.L.pote > 0) J.dica('guardar'); yield* J.segue(16.2, 24); J.dica(null); J.prende(11.5, 24.2); J.onda(['normal', 20.4, .9], ['normal', 21.6, -1.1], ['normal', 13.2, -.4]); yield 1.1; if (J.H.energia >= 100) J.dica('poder'); yield () => J.usouPoder || J.limpo(); J.dica(null); yield () => J.restam(1);
      J.onda(['normal', 13.2, 1.1], ['normal', 22.2, -.2], ['normal', 21.2, .9], ['atirador', 22.9, 1.2]); yield () => J.restam(2); if (!J.limpo()) J.dica('esquiva'); yield () => J.limpo(); J.dica(null); yield* J.escolha();
    },
  },
  {
    nome: 'Clareira', x: 25.4, gente: 9, vasos: [[27.6, -1.65, 'energia'], [28.5, 1.7, 'energia'], [39.6, -1.7, 'vida'], [40.5, 1.75, 'energia']],
    *roda(J) {
      J.musica('trilha'); if (!J.fez.has('pulo')) { yield .5; J.dica('pulo'); } yield* J.segue(31.4, 38.6); J.dica(null); J.prende(25.2, 39.2); J.titulo('Clareira da serpente');
      J.onda(['normal', 35.4, .7], ['normal', 27.0, -.8], ['atirador', 36.8, -1.1]); yield 1.4; J.dica('fogo'); yield () => J.rebateu || J.restam(1); J.dica(null);
      J.onda(['normal', 34.6, 1.2], ['normal', 36.2, -.6], ['normal', 26.8, .6], ['atirador', 37.4, .8]); yield 2.2; yield* J.ensina('varre', 'borboleta'); yield () => J.restam(1); J.onda(['pesado', 34.8, 0], ['normal', 27.2, .8]); yield 1.2; J.dica('circulo'); yield 5; J.dica(null); yield () => J.limpo();
      const H = J.H; if (H.vida < 75 && H.energia >= 25) { yield .8; J.dica('curar'); let t = 0; const v = H.vida; yield () => H.vida > v + 14 || (t += 1 / 60) > 6; J.dica(null); }
    },
  },
  { nome: 'Bárbaro', x: 38.2, rival: 'barbaro', escolha: true, vasos: [], *roda(J) { J.musica('trilha'); yield* J.segue(41.6, 50); yield* J.duelo('barbaro', { a: 35.6, b: 50.2, x: 46.2 }); yield* J.escolha(); } },
  {
    nome: 'Ponte', x: 51.4, gente: 8, vasos: [[52.6, 1.75, 'vida'], [71.6, -1.7, 'vida'], [72.4, 1.75, 'energia']],
    *roda(J) {
      J.musica('trilha'); yield* J.segue(58.6, 69.6); J.prende(54.5, 69.5); J.titulo('Ponte da cachoeira');
      J.onda(['atirador', 66.4, -1.2], ['atirador', 67.4, 1.2], ['normal', 63.6, 0]); yield 1.6; if (!J.L.noTempo) J.dica('tempo'); yield () => J.restam(1) || J.L.noTempo; J.dica(null); yield () => J.restam(1); J.onda(['normal', 56.0, -.7], ['normal', 65.4, .8], ['atirador', 67.4, -.9]); yield 1.2; yield* J.ensina('sobe', 'ganchao'); yield () => J.restam(1); J.onda(['pesado', 65.2, 0], ['normal', 56.2, .4]); yield () => J.limpo();
    },
  },
  { nome: 'Cavaleiro do Gelo', x: 58.4, rival: 'gelo', escolha: true, vasos: [], *roda(J) { J.musica('trilha'); J.prende(54.5, 69.5); yield* J.duelo('gelo', { a: 54.5, b: 69.5, x: 65.6 }); yield* J.escolha(); } },
  {
    nome: 'Portais', x: 73.6, gente: 24, escolha: true, vasos: [[84.6, -1.75, 'energia'], [93.6, -1.75, ['vida', 'energia']], [94.4, 1.8, ['vida', 'energia']]],
    *roda(J) {
      J.musica('trilha'); yield* J.segue(81.4, 91.6); J.prende(76.6, 92.4); J.titulo('Corredor dos portais');
      J.onda(['normal', 86.6, .7], ['normal', 78.2, -.6], ['atirador', 88.4, -1.0], ['atirador', 89.2, 1.1]); yield () => J.restam(1);
      J.onda(['pesado', 86.4, 0], ['normal', 78.4, .5], ['normal', 87.6, -.9]); yield () => J.restam(1); J.onda(['pesado', 79.0, -.3], ['atirador', 89.0, .6], ['normal', 87.8, -.8]); yield () => J.limpo();
      // depois do aperto, a recompensa: dez segundos em que nada para o herói
      yield 1; J.L.poeEscama(J.H.x < 84.5 ? J.H.x + 3.2 : J.H.x - 3.2, .1); J.dica('escama'); yield () => J.H.ouro > 0; J.dica(null); yield .5; yield* J.enxame(14, 77.6, 91.4); yield () => J.limpo(); yield* J.escolha();
    },
  },
  { nome: 'Vulcão', x: 96.4, rival: 'vulcao', vasos: [], *roda(J) { J.musica(null); yield* J.segue(103.6, 118); yield* J.duelo('vulcao', { a: 99.4, b: 117.6, x: 110.8, ultimo: true }); } },
];
