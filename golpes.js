// Os golpes de todos os lutadores. O movimento e o instante do contato vêm da gravação; aqui fica o jeito de usar cada um.
/** j = peso (0 leve, 1 médio, 2 forte); de = onde a gravação começa a valer; r = ritmo; segue = quanto depois do último contato já cabe outro golpe; fica = quanto depois do contato ele volta à guarda (segundos da gravação)
    alcance e larg = até onde pega; avanca = o máximo que ele anda até o alvo; forca = empurrão; para = quanto tudo congela no contato; alto = onde pega (1 cabeça, 0 barriga, -1 pernas); lanca = derruba */
export const GOLPE = {
  jab: { j: 0, de: 0, r: 1.08, segue: .065, fica: .19, alcance: 1.02, larg: .62, avanca: 1.7, forca: 2.4, para: .045, alto: 1 },
  cruzado: { j: 0, de: .02, r: 1.12, segue: .075, fica: .22, alcance: .95, larg: .72, avanca: 1.5, forca: 2.4, para: .05, alto: 1 },
  frontal: { j: 0, de: .07, r: 1.34, segue: .1, fica: .27, alcance: 1.08, larg: .6, avanca: 2.1, forca: 3.2, para: .05, alto: 0 },
  joelhada: { j: 0, de: .035, r: 1.16, segue: .08, fica: .22, alcance: .9, larg: .62, avanca: .9, forca: 2, para: .05, alto: 0 },
  baixo: { j: 0, de: .02, r: 1.16, segue: .075, fica: .2, alcance: 1.02, larg: .72, avanca: 1.4, forca: 2.2, para: .045, alto: -1 },
  direto: { j: 1, de: .02, r: 1.1, segue: .085, fica: .24, alcance: 1.08, larg: .62, avanca: 1.5, forca: 3, para: .06, alto: 1 },
  gancho: { j: 1, de: .085, r: 1.22, segue: .09, fica: .26, alcance: 1, larg: .7, avanca: 1.4, forca: 3, para: .06, alto: 1 },
  medio: { j: 1, de: .09, r: 1.34, segue: .1, fica: .26, alcance: 1.05, larg: .7, avanca: 1.5, forca: 3.2, para: .06, alto: 0 },
  umdois: { j: 1, de: 0, r: 1.26, segue: .08, fica: .2, alcance: 1.05, larg: .62, avanca: 1.4, forca: 2.6, para: .045, alto: 1 },
  circular: { j: 2, de: .06, r: 1.16, segue: .24, fica: .36, alcance: 1.32, larg: .98, avanca: 1.7, forca: 6.6, para: .1, alto: 1, lanca: true },
  lateral: { j: 2, de: .06, r: 1.16, segue: .24, fica: .34, alcance: 1.4, larg: .85, avanca: 1.9, forca: 7.4, para: .1, alto: 0, lanca: true },
  giratorio: { j: 2, de: .12, r: 1.2, segue: .16, fica: .25, alcance: 1.36, larg: 1.05, avanca: 1.7, forca: 6.6, para: .1, alto: 1, lanca: true },
  ganchao: { j: 2, de: .12, r: 1.2, segue: .16, fica: .3, alcance: 1.12, larg: .8, avanca: 1.5, forca: 2.2, para: .11, alto: 1, lanca: true, sobe: 7.6 },
  borboleta: { j: 2, de: .03, r: 1.04, segue: .2, fica: .33, alcance: 1.75, larg: 1.75, avanca: 1.3, forca: 7, para: .09, alto: 0, lanca: true, volta: true },
  voadora: { j: 2, de: .12, r: 1.1, segue: .14, fica: .27, alcance: 1.35, larg: .85, avanca: 3, forca: 7, para: .1, alto: 0, lanca: true },
  martelo: { j: 2, de: .2, r: 1.05, segue: .1, fica: .3, alcance: 1.2, larg: .8, avanca: 1.5, forca: 5, para: .1, alto: 1, lanca: true },
  martelao: { j: 2, de: .15, r: 1.05, segue: .12, fica: .4, alcance: 1.25, larg: .95, avanca: 1.6, forca: 5.4, para: .1, alto: 1, lanca: true },
  estocada: { j: 1, de: .06, r: 1.05, segue: .1, fica: .3, alcance: 1.3, larg: .55, avanca: 1.7, forca: 3.4, para: .07, alto: 0 },
  faca: { j: 1, de: .08, r: 1.05, segue: .1, fica: .3, alcance: 1.05, larg: .75, avanca: 1.5, forca: 3, para: .06, alto: 1 },
};
/** sequências do herói: um golpe puxa o outro (mão da frente, mão de trás, perna). perto, médio e longe são a distância de quem ele vai acertar */
export const SEQUENCIAS = {
  perto: [['joelhada', 'gancho', 'circular'], ['cruzado', 'direto', 'giratorio'], ['jab', 'gancho', 'lateral'], ['joelhada', 'umdois', 'giratorio'], ['cruzado', 'gancho', 'circular']],
  medio: [['jab', 'direto', 'circular'], ['jab', 'medio', 'giratorio'], ['cruzado', 'direto', 'lateral'], ['baixo', 'direto', 'circular'], ['jab', 'umdois', 'lateral'], ['cruzado', 'medio', 'giratorio'], ['baixo', 'gancho', 'giratorio']],
  longe: [['frontal', 'direto', 'circular'], ['frontal', 'umdois', 'giratorio'], ['baixo', 'medio', 'lateral'], ['frontal', 'gancho', 'lateral']],
};
/** cada rival tem o próprio jeito: g = golpes em ordem, p = quanto ele gosta dessa sequência, longe = usa para chegar pulando de longe, furia = só depois da metade da vida */
export const ESTILO = {
  serpente: { series: [{ g: ['jab', 'direto', 'circular'], p: 2.4 }, { g: ['joelhada', 'gancho', 'lateral'], p: 2 }, { g: ['baixo', 'medio', 'giratorio'], p: 2 }, { g: ['frontal', 'direto', 'lateral'], p: 1.6, longe: 2 }, { g: ['voadora'], p: .7, longe: 3 }], provoca: 'vence', recua: 'mortal' },
  raio: { series: [{ g: ['jab', 'umdois', 'circular'], p: 2.4 }, { g: ['baixo', 'giratorio'], p: 2 }, { g: ['frontal', 'umdois', 'lateral'], p: 2 }, { g: ['estocada', 'giratorio'], p: 1.4, longe: 3 }, { g: ['voadora'], p: .6, longe: 2.4 }, { g: ['jab', 'umdois', 'borboleta'], p: 2, furia: true }, { g: ['estocada', 'jab', 'giratorio'], p: 1.8, furia: true }], provoca: 'vence', recua: 'mortal' },
  barbaro: { series: [{ g: ['cruzado', 'direto', 'ganchao'], p: 3 }, { g: ['joelhada', 'martelo'], p: 2 }, { g: ['cruzado', 'gancho', 'martelo'], p: 2 }, { g: ['frontal', 'martelao'], p: 2 }, { g: ['martelao'], p: 1.6, longe: 3 }], provoca: 'gorila', recua: 'recuo' },
  gelo: { series: [{ g: ['faca', 'lateral'], p: 2.4 }, { g: ['frontal', 'faca', 'estocada'], p: 2 }, { g: ['baixo', 'giratorio'], p: 2 }, { g: ['faca', 'baixo', 'circular'], p: 2 }, { g: ['estocada', 'giratorio'], p: 1.4, longe: 3 }], provoca: 'vence', recua: 'mortal' },
  sombrio: { series: [{ g: ['umdois', 'lateral'], p: 2.2 }, { g: ['cruzado', 'martelo'], p: 2.2 }, { g: ['frontal', 'giratorio'], p: 2 }, { g: ['baixo', 'martelao'], p: 1.8 }, { g: ['estocada', 'circular'], p: 1.2, longe: 3 }, { g: ['voadora'], p: .5, longe: 2.4 }, { g: ['jab', 'cruzado', 'martelao'], p: 2, furia: true }, { g: ['estocada', 'borboleta'], p: 1.6, longe: 2, furia: true }], provoca: 'gorila', recua: 'recuo' },
  vulcao: { series: [{ g: ['cruzado', 'ganchao'], p: 2.4 }, { g: ['frontal', 'cruzado', 'martelo'], p: 2 }, { g: ['cruzado', 'giratorio'], p: 2 }, { g: ['martelao'], p: 1.2, longe: 2 }, { g: ['voadora'], p: .6, longe: 3 }, { g: ['frontal', 'borboleta'], p: 2.2, furia: true }, { g: ['cruzado', 'martelo', 'martelao'], p: 1.6, furia: true }], provoca: 'gorila', recua: 'recuo' },
};
