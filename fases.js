// As fases do jogo: cenário, trechos, rivais, inimigos e o que cada uma pede para abrir.
import { CAPITULOS } from './roteiro.js';
import { CAPITULOS as MONTANHA } from './roteiro2.js';
import { CAPITULOS as PALACIO } from './roteiro3.js';
import { CAPITULOS as PANTANO } from './roteiro4.js';
import { TORRE } from './torre.js';

/** faixa = o que aparece embaixo da marca; vitrine = onde o lutador fica na tela de escolha; precisa = fase que tem de ser vencida antes; elenco = os bonecos que entram nela; pele = a roupa deles; bau = o segredo escondido
    conselhos = o que aparece depois de uma queda: luta nos trechos comuns, rival nos duelos (ou o nome de um rival); notas = pontos guardados para cada nota */
export const FASES = [
  {
    id: 'trilha', nome: 'Trilha do templo', curto: 'Trilha', faixa: 'A trilha do templo', texto: ['Abrindo o bambuzal', 'Acendendo as lanternas'], musica: 'trilha', elenco: ['normal', 'atirador', 'pesado'], chefe: 'vulcao', rivais: ['barbaro', 'gelo', 'vulcao'], capitulos: CAPITULOS, mundo: () => import('./mundo.js'),
    vitrine: { x: 15.7, z: .75, ang: .42 }, venceu: 'Chegou ao templo e venceu o Vulcão', notas: [[112000, 'S'], [88000, 'A'], [52000, 'B'], [0, 'C']],
    conselhos: {
      luta: ['Segure a defesa quando o inimigo brilhar. O escudo aguenta qualquer golpe.', 'No instante do golpe, a esquiva passa por dentro dele.'],
      rival: ['O chão mostra onde o poder do rival vai passar. Saia da frente e ataque enquanto ele se recupera.', 'Defenda no último instante para deixar o rival tonto.', 'Guarde o poder para quando o rival estiver tonto.'],
    },
  },
  {
    id: 'montanha', nome: 'Montanha da tempestade', curto: 'Montanha', faixa: 'A montanha da tempestade', precisa: 'trilha', texto: ['Subindo a escadaria', 'Chamando a tempestade'], musica: 'montanha', chuva: true, pele: 'tempestade', elenco: ['normal', 'atirador', 'pesado', 'escudeiro', 'voador', 'faisca'], bau: 'amuleto', chefe: 'raio', rivais: ['reflexo', 'raio'], capitulos: MONTANHA, mundo: () => import('./montanha.js'),
    vitrine: { x: 11.4, z: .75, ang: .42 }, venceu: 'Subiu a montanha e venceu o Cavaleiro do Raio', notas: [[112000, 'S'], [88000, 'A'], [52000, 'B'], [0, 'C']],
    conselhos: {
      luta: ['Escudo na frente? O terceiro golpe quebra. Pelas costas ele não se defende.', 'Círculo no chão é raio caindo: saia dele. Se o inimigo ficar lá dentro, quem leva é ele.', 'Quem voa mergulha onde você está. Saia do lugar e bata enquanto ele está preso no chão.'],
      reflexo: ['Ele faz tudo o que você faz. Defenda no último instante para deixar o reflexo tonto.', 'O chão mostra onde o poder vai passar. Saia da frente e ataque enquanto ele se recupera.', 'Guarde o poder para quando ele estiver tonto.'],
      raio: ['Ele some e aparece onde o anel brilha. Defenda naquele instante e ele fica tonto.', 'Quando os tambores tocarem, pule ou fique entre as faixas amarelas. Depois ele se cansa.', 'Os raios caem onde você está: não pare de andar.'],
    },
  },
  {
    id: 'palacio', nome: 'Castelo das sombras', curto: 'Castelo', faixa: 'O castelo das sombras', precisa: 'montanha', texto: ['Abrindo o portão', 'Acendendo as velas'], musica: 'palacio', pele: 'sombra', elenco: ['normal', 'atirador', 'pesado', 'vulto', 'kokeshi', 'kokeshinha', 'lanterna'], chefe: 'sombrio', rivais: ['negro', 'sombrio'], capitulos: PALACIO, mundo: () => import('./palacio.js'),
    vitrine: { x: 10.6, z: .75, ang: .42 }, venceu: 'Entrou no castelo e venceu o Guerreiro Sombrio', notas: [[112000, 'S'], [88000, 'A'], [52000, 'B'], [0, 'C']],
    conselhos: {
      luta: ['O vulto vem por baixo do chão. Saia da sombra na hora do bote e ele fica tonto.', 'Bata nas lanternas de pedra: a luz arranca as sombras do chão.', 'A lanterna viva protege os outros. Acabe com ela primeiro.'],
      negro: ['Ela defende muito. O terceiro golpe quebra a guarda.', 'O chão mostra onde o poder vai passar. Saia da frente e ataque enquanto ela se recupera.'],
      sombrio: ['Quando ele se dividir em três, procure o que tem sombra no chão.', 'No eclipse ninguém toca nele. Acenda as três lanternas e ele cai tonto.', 'Os espinhos nascem onde você está: ande sempre, ou pule.'],
    },
  },
  {
    id: 'pantano', nome: 'Pântano dos monstros', curto: 'Pântano', faixa: 'O pântano dos monstros', precisa: 'palacio', texto: ['Entrando no brejo', 'Acordando os monstros'], musica: 'pantano', monstros: ['gosma', 'cascudo', 'olhudo', 'bocarra', 'ogro', 'hidra'], elenco: ['gosma', 'gosminha', 'cascudo', 'olhudo', 'bocarra'], chefe: 'hidra', rivais: ['ogro', 'hidra'], capitulos: PANTANO, mundo: () => import('./pantano.js'),
    vitrine: { x: 10.6, z: .75, ang: .42 }, venceu: 'Atravessou o pântano e venceu a Hidra', notas: [[112000, 'S'], [88000, 'A'], [52000, 'B'], [0, 'C']],
    conselhos: {
      luta: ['O círculo no chão mostra onde o monstro vai cair. Saia dele e bata em seguida.', 'O Cascudo só corre em linha reta. Saia da frente e ele bate na parede.', 'Defenda no último instante para devolver o raio do Olhudo.', 'O cogumelo vermelho estoura nos monstros: bata nele e saia de perto.'],
      ogro: ['Espere o porrete ficar preso no chão. É aí que você bate mais forte.', 'Pule quando ele bater no chão: a onda passa por baixo.', 'De longe ele joga pedra. Fique perto e saia para o lado.'],
      hidra: ['A cabeça só leva dano quando está no chão. Espere a mordida e ataque.', 'Quando a cabeça vier varrendo, pule por cima.', 'Fique fora das poças verdes. Elas somem sozinhas.', 'A última cabeça morde duas vezes seguidas. Espere a segunda para atacar.'],
    },
  },
  {   // sem fim: o que conta é o andar em que a pessoa chegou
    id: 'torre', nome: 'Torre infinita', curto: 'Torre', faixa: 'A torre infinita', precisa: 'palacio', torre: true, texto: ['Abrindo a torre', 'Acendendo os andares'], musica: 'palacio', pele: 'sombra', elenco: ['normal', 'atirador', 'pesado', 'vulto', 'kokeshi', 'kokeshinha', 'lanterna', 'escudeiro', 'voador', 'faisca', 'gosma', 'gosminha', 'cascudo', 'olhudo', 'bocarra'], monstros: ['gosma', 'cascudo', 'olhudo', 'bocarra', 'ogro'], chefe: 'sombrio', rivais: [], capitulos: TORRE, mundo: () => import('./palacio.js'),
    vitrine: { x: 34, z: .75, ang: .42 }, venceu: '', notas: [[0, 'C']], conselhos: { luta: [''], rival: [''] },
  },
];
