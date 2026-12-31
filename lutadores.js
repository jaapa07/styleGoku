// Quem dá para escolher e quem aparece como rival: cores, golpes, poder e o dom de cada um.
import { SEQUENCIAS } from './golpes.js';

/** cores = [miolo claro, cor viva, cor funda]; notas = força, velocidade e vida, de 1 a 5, para a tela de escolha
    forca, vel e ritmo multiplicam o golpe, a corrida e a rapidez dos golpes; recarga = segundos até a próxima esquiva; guarda = quanto o escudo gasta (1 = normal)
    seq = os três golpes, conforme a distância do inimigo; fim = o que sai quando a pessoa espera o anel fechar; seguro = botão do golpe segurado
    poder.partes = quando e quanto o poder fere: em = segundos depois de sair, dano no alvo, outros = dano em quem está junto */
export const LUTADORES = {
  serpente: {
    arquivo: 'serpente', nome: 'Serpente', titulo: 'Guardião do bambuzal', golpe: 'cobra', cores: ['#f6ffd2', '#8df04a', '#138a45'], contorno: '#dcffb0', folhas: ['#8cc43e', '#d9ef86', '#4f8a30'],
    notas: [3, 4, 3], forca: 1, vel: 1, ritmo: 1, vida: 100, recarga: .5, guarda: 1, seq: SEQUENCIAS, fim: ['giratorio', 'circular', 'lateral'], seguro: 'borboleta',
    dom: { id: 'ligeira', nome: 'Esquiva ligeira', texto: 'A esquiva volta antes que a dos outros.' },
    poder: { nome: 'Bote da serpente', texto: 'Prende um inimigo e explode em volta dele.' },
  },
  barbaro: {
    arquivo: 'barbaro', nome: 'Bárbaro', titulo: 'Garras da clareira', golpe: 'garras', cores: ['#fff0dc', '#ff5148', '#b3152c'], contorno: '#ffb3a0', folhas: ['#ff6a5a', '#ffe0c8', '#a8202c'],
    notas: [4, 3, 4], forca: 1.1, vel: .95, ritmo: 1, vida: 112, recarga: .64, guarda: 1.1, fim: ['martelao', 'martelo', 'circular'], seguro: 'martelao',
    seq: { perto: [['joelhada', 'gancho', 'martelo'], ['cruzado', 'gancho', 'ganchao'], ['gancho', 'joelhada', 'martelao'], ['cruzado', 'direto', 'martelo']], medio: [['cruzado', 'direto', 'martelao'], ['frontal', 'gancho', 'martelo'], ['cruzado', 'gancho', 'circular'], ['jab', 'direto', 'martelao']], longe: [['frontal', 'direto', 'martelao'], ['frontal', 'gancho', 'martelo'], ['baixo', 'direto', 'circular']] },
    dom: { id: 'sangue', nome: 'Sangue quente', texto: 'Quanto menos vida ele tem, mais forte ele bate.' },
    poder: { nome: 'Garras do abismo', texto: 'Três cortes largos que atravessam todos na frente.', larg: 1.15, partes: [{ em: .26, dano: 24, outros: 20 }, { em: .46, dano: 24, outros: 20 }, { em: .68, dano: 44, outros: 34, lanca: true }] },
  },
  gelo: {
    arquivo: 'cavaleiro_do_gelo', nome: 'Cavaleiro do Gelo', curto: 'Gelo', titulo: 'Guarda da ponte', golpe: 'gelo', cores: ['#ffffff', '#7fdcff', '#2a86c8'], contorno: '#cdf2ff', folhas: ['#ffffff', '#cdf2ff', '#7fdcff'],
    notas: [3, 3, 4], forca: 1, vel: .96, ritmo: 1.02, vida: 108, recarga: .6, guarda: .5, fim: ['giratorio', 'lateral', 'circular'], seguro: 'borboleta',
    seq: { perto: [['faca', 'baixo', 'giratorio'], ['joelhada', 'faca', 'circular'], ['jab', 'faca', 'lateral']], medio: [['faca', 'estocada', 'giratorio'], ['baixo', 'faca', 'lateral'], ['jab', 'estocada', 'circular'], ['frontal', 'faca', 'giratorio']], longe: [['estocada', 'baixo', 'lateral'], ['frontal', 'estocada', 'giratorio'], ['estocada', 'faca', 'circular']] },
    dom: { id: 'gelo', nome: 'Guarda de gelo', texto: 'O escudo dura o dobro. Defender no instante certo congela quem bateu.' },
    poder: { nome: 'Estaca de gelo', texto: 'Congela todos na frente e o gelo estoura.', larg: 1.05, partes: [{ em: .3, dano: 46, outros: 34, gela: .95 }, { em: 1.08, dano: 46, outros: 38, lanca: true }] },
  },
  vulcao: {
    arquivo: 'vulcao', nome: 'Vulcão', titulo: 'Senhor do templo', golpe: 'lava', marca: 'chama', cores: ['#fff3b0', '#ff8a1c', '#d42a08'], contorno: '#ffc890', folhas: ['#ffd23d', '#ff8420', '#c42810'],
    notas: [5, 2, 5], forca: 1.2, vel: .88, ritmo: .95, vida: 128, recarga: .74, guarda: .9, fim: ['martelao', 'giratorio', 'martelo'], seguro: 'martelao',
    seq: { perto: [['joelhada', 'gancho', 'martelo'], ['cruzado', 'joelhada', 'martelao'], ['gancho', 'cruzado', 'ganchao']], medio: [['cruzado', 'gancho', 'martelao'], ['frontal', 'cruzado', 'martelo'], ['direto', 'gancho', 'giratorio'], ['cruzado', 'direto', 'martelao']], longe: [['frontal', 'direto', 'martelao'], ['frontal', 'cruzado', 'giratorio'], ['baixo', 'direto', 'martelo']] },
    dom: { id: 'brasa', nome: 'Sangue de lava', texto: 'O terceiro golpe põe fogo no inimigo.' },
    poder: { nome: 'Rio de lava', texto: 'A lava corre pelo chão e deixa todos em chamas.', larg: 1.1, partes: [{ em: .38, dano: 38, outros: 32 }, { em: .6, dano: 50, outros: 40, lanca: true, queima: true }] },
  },
  raio: {
    arquivo: 'cavaleiro_do_raio', nome: 'Cavaleiro do Raio', curto: 'Raio', titulo: 'Dono da tempestade', golpe: 'trovao', cores: ['#ffffff', '#ffe14a', '#4a63ff'], contorno: '#bcd0ff', folhas: ['#ffffff', '#ffe14a', '#8fb0ff'],
    notas: [2, 5, 2], forca: .9, vel: 1.13, ritmo: 1.12, vida: 88, recarga: .56, guarda: 1.15, fim: ['giratorio', 'circular', 'lateral'], seguro: 'borboleta',
    seq: { perto: [['jab', 'umdois', 'giratorio'], ['joelhada', 'umdois', 'circular'], ['jab', 'cruzado', 'lateral']], medio: [['jab', 'umdois', 'circular'], ['jab', 'medio', 'giratorio'], ['baixo', 'umdois', 'lateral'], ['cruzado', 'medio', 'giratorio']], longe: [['estocada', 'medio', 'giratorio'], ['frontal', 'umdois', 'lateral'], ['estocada', 'jab', 'circular']] },
    dom: { id: 'corrente', nome: 'Raio em cadeia', texto: 'O terceiro golpe salta como raio para mais dois inimigos.' },
    poder: { nome: 'Trovão do céu', texto: 'Três raios caem no alvo e em quem está perto.', larg: 0, partes: [{ em: .1, dano: 24, outros: 22, raio: 1.7, salta: true }, { em: .42, dano: 24, outros: 22, raio: 1.9, salta: true }, { em: .74, dano: 44, outros: 34, raio: 2.5, lanca: true, tonteia: 1.5 }] },
  },
  sombrio: {
    arquivo: 'guerreiro_sombrio', nome: 'Guerreiro Sombrio', placa: 'G. Sombrio', curto: 'Sombrio', titulo: 'Senhor do castelo das sombras', golpe: 'sombra', cores: ['#f6e6ff', '#a65cff', '#2c0b66'], contorno: '#cfa6ff', folhas: ['#c79bff', '#7a3fe0', '#2c0b66'],
    notas: [4, 4, 2], forca: 1.12, vel: 1.03, ritmo: 1.02, vida: 92, recarga: .58, guarda: 1.15, fim: ['martelao', 'giratorio', 'circular'], seguro: 'martelao',
    seq: { perto: [['faca', 'cruzado', 'martelo'], ['joelhada', 'faca', 'giratorio'], ['cruzado', 'gancho', 'martelao']], medio: [['faca', 'cruzado', 'giratorio'], ['baixo', 'faca', 'martelao'], ['cruzado', 'estocada', 'circular'], ['frontal', 'faca', 'lateral']], longe: [['estocada', 'faca', 'martelao'], ['frontal', 'cruzado', 'giratorio'], ['estocada', 'baixo', 'circular']] },
    dom: { id: 'sede', nome: 'Sede das sombras', texto: 'O terceiro golpe rouba um pouco de vida do inimigo.' },
    poder: { nome: 'Eclipse', texto: 'Uma esfera escura puxa todos para o centro e implode.', larg: 1.5, partes: [{ em: .48, dano: 34, outros: 28, puxa: true }, { em: .98, dano: 58, outros: 46, lanca: true }] },
  },
};
export const ORDEM = Object.keys(LUTADORES);

/** rivais: anda = velocidade em guarda; folga = segundos entre um ataque e outro; defende = chance de se defender; longe = chance de atacar vindo de longe; poder = segundos entre um poder e outro; partes = [quando, dano, raio do círculo, para quem ataca do céu]; larg = meia largura da faixa; grito = o que aparece na fúria */
export const RIVAIS = {
  barbaro: { de: 'barbaro', titulo: 'Garras da clareira', cores: ['#fff0dc', '#ff3b3b', '#a80f24'], vida: 360, dano: [6, 8, 14], anda: 1.1, ritmo: .98, folga: [.6, 1.2], defende: .26, longe: .3, poder: [7, 10], partes: [[.26, 12], [.46, 12], [.68, 14]], larg: .8 },
  gelo: { de: 'gelo', titulo: 'Guarda da ponte', vida: 440, dano: [7, 9, 16], anda: 1.25, ritmo: 1.04, folga: [.45, 1], defende: .45, longe: .5, poder: [6.5, 9], partes: [[.3, 32]], larg: .85, aviso: [.25, .7, 1] },
  vulcao: { de: 'vulcao', titulo: 'Senhor do templo', vida: 900, dano: [5, 8, 15], anda: 1.05, ritmo: 1.05, folga: [.45, 1], defende: .34, longe: .55, poder: [6, 8.5], partes: [[.38, 16], [.6, 23]], larg: .95, chefe: true, grito: 'O vulcão acordou' },
  /** o reflexo é de quem estiver jogando: mesmo corpo, mesmos golpes, mesmo poder */
  reflexo: { de: 'eu', vida: 430, dano: [7, 9, 15], anda: 1.35, ritmo: 1.06, folga: [.4, .95], defende: .36, longe: .5, poder: [6.5, 9], larg: .85 },
  raio: { de: 'raio', titulo: 'Dono da tempestade', vida: 880, dano: [6, 8, 14], anda: 1.5, ritmo: 1.12, folga: [.4, .9], defende: .3, longe: .55, poder: [7, 10], partes: [[.1, 10, 1.5], [.42, 10, 1.7], [.74, 16, 2.1]], larg: 0, chefe: true, chuva: true, grito: 'A tempestade acordou' },
  /** o guarda do corredor: a armadura do Cavaleiro do Gelo sem ninguém dentro */
  negro: { de: 'gelo', nome: 'Armadura Vazia', titulo: 'Guarda do corredor', sombra: 'negro', cores: ['#ffe9ff', '#d04bff', '#3a0a5a'], contorno: '#d79bff', tinta: [[.006, .004, .014], [.10, .055, .20], [.78, .55, 1]], vida: 470, dano: [7, 9, 16], anda: 1.3, ritmo: 1.06, folga: [.4, .95], defende: .42, longe: .5, poder: [6.5, 9], partes: [[.3, 30]], larg: .85, aviso: [.8, .25, 1] },
  sombrio: { de: 'sombrio', titulo: 'Senhor do castelo das sombras', alto: 2.5, vida: 1080, copias: 2, dano: [8, 11, 18], anda: 1.25, ritmo: .98, folga: [.45, 1], defende: .3, longe: .5, poder: [7, 10], partes: [[.48, 14], [.98, 24]], larg: 1.25, chefe: true, grito: 'O eclipse começou', aviso: [.7, .2, 1] },
  /** os monstros do pântano têm corpo próprio (bicho); como cada um luta está em brejo.js */
  ogro: { bicho: 'ogro', nome: 'Ogro do Brejo', titulo: 'Guarda do atoleiro', arquivo: 'ogro', cores: ['#e9ffd0', '#8fbf3a', '#2f4a1a'], vida: 1150, alto: 2.6, grito: 'O brejo inteiro treme' },
  hidra: { bicho: 'hidra', nome: 'Hidra', titulo: 'Dona do pântano', arquivo: 'hidra', cores: ['#fff0c0', '#2fd0b0', '#0f4f6a'], vida: 990, alto: 3.3, chefe: true, ela: true, grito: 'A última cabeça enlouqueceu' },
};
/** o poder de cada lutador nas mãos do reflexo dele */
const REFLEXO = { cobra: [[.36, 12], [1.05, 22]], garras: RIVAIS.barbaro.partes, gelo: [[.3, 30]], lava: [[.38, 16], [.6, 20]], trovao: RIVAIS.raio.partes, sombra: [[.48, 13], [.98, 21]] };
/** o rival como ele entra na luta. Se for o mesmo lutador que a pessoa escolheu, quem aparece é a sombra dele */
export function rivalDe(id, heroi) {
  if (RIVAIS[id].bicho) return { ...RIVAIS[id], id, de: id, estilo: id, contorno: RIVAIS[id].cores[0] };
  const R = RIVAIS[id], de = R.de === 'eu' ? heroi : R.de, F = LUTADORES[de], r = { golpe: F.golpe, marca: F.marca, arquivo: F.arquivo, nome: F.nome, cores: F.cores, contorno: F.contorno, ...R, id, de, estilo: de }; r.partes ??= REFLEXO[F.golpe];
  // na montanha a pessoa já enfrentou o próprio reflexo: se ela joga com o Raio, quem espera no cume é outro
  if (id === 'raio' && heroi === 'raio') return Object.assign(r, { sombra: 'rubro', nome: 'Raio Rubro', titulo: 'A tempestade que ficou', cores: ['#fff0f0', '#ff4a5e', '#7a0a2a'], contorno: '#ff9aa8', tinta: [[.035, .004, .012], [.46, .04, .09], [1, .5, .34]] });
  // o guarda já é uma sombra; o dono do castelo, para quem joga com ele, aparece de prata
  if (id === 'negro') return r; if (id === 'sombrio' && heroi === 'sombrio') return Object.assign(r, { sombra: 'prata', nome: 'Sombrio Prateado', titulo: 'O dono antigo do castelo', cores: ['#ffffff', '#b9d4ff', '#2a3a6a'], contorno: '#dbe8ff', tinta: [[.02, .025, .05], [.34, .42, .60], [1, 1, 1]] });
  if (de === heroi) Object.assign(r, { sombra: true, nome: 'Sombra ' + ({ serpente: 'da ' }[heroi] || 'do ') + (F.curto || F.nome), titulo: 'O seu reflexo', cores: ['#f6e2ff', '#b56cff', '#3b1470'], contorno: '#c79bff' }); return r;
}
