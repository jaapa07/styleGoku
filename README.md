# Serpente: a trilha do templo

Jogo de luta e ação em 3D que roda no navegador, no computador e no celular. Tem quatro fases (trilha do bambuzal, montanha da tempestade, castelo das sombras e pântano dos monstros), uma torre sem fim e seis lutadores, cada um com golpes, poder e finalização próprios. Vencer um chefe toma o poder dele. Dá para levar um segundo lutador e trocar no meio da luta, e dois poderes no mesmo lugar se juntam num efeito novo. O progresso fica guardado no aparelho.

## Como abrir

O jogo precisa de um servidor simples. Abrir o `index.html` com dois cliques não funciona. Com o Python instalado, rode na pasta do projeto:

```bash
python3 -m http.server 8000
```

Depois abra `http://localhost:8000`. Não há nada para instalar nem compilar, então a pasta também funciona como está em qualquer hospedagem de site estático.

## Jogar com um amigo pela internet

Cada um joga no seu aparelho, os dois na mesma luta. Vale para todas as fases e para a torre.

1. Os dois abrem o jogo no mesmo endereço (precisa ser um site; abrir por `localhost` só serve para testar).
2. Um toca em **Jogar com um amigo** e em **Criar sala**, e manda o código ou o convite.
3. O outro abre o convite, ou digita o código, e toca em **Entrar**.
4. Cada um escolhe um lutador diferente. Quem criou a sala escolhe a fase e começa.

Quem cai pode ser levantado: o amigo para ao lado por dois segundos. A luta só acaba se os dois caírem. Se a ligação cair, o jogo tenta voltar sozinho e recomeça do mesmo ponto.

O serviço público do [PeerJS](https://peerjs.com) só apresenta um aparelho ao outro; depois a conversa é direta entre os dois, e por isso cada aparelho fica sabendo o endereço de internet do outro. Jogue com quem você conhece. Algumas redes de empresa ou de escola não deixam essa ligação direta acontecer.

## Comandos

| Ação | Teclado | Controle |
| --- | --- | --- |
| Andar | WASD ou setas | Alavanca |
| Golpe | J ou Z | X |
| Poder (segurar: cura) | K ou X | Y |
| Poder tomado | U ou F | RT |
| Trocar de lutador | I ou Q | LT |
| Defesa | L ou C | LB |
| Pulo | Espaço | A |
| Esquiva | Shift ou V | B |
| Guardar os pontos | G ou E | RB |
| Pausa | P ou Esc | Start |

No celular, os botões aparecem na tela. O botão "Liberar tudo (teste)", na tela inicial, abre todas as fases e lutadores.

## Onde fica cada coisa

| Arquivo ou pasta | O que é |
| --- | --- |
| `jogo.js` | Começo do jogo, câmera, telas e andamento das fases |
| `luta.js`, `golpes.js` | Regras da luta, herói, inimigos e rivais |
| `poderes.js`, `finais.js` | Junção de dois poderes e finalizações dos chefes |
| `leva.js` | Escolha da dupla e do poder na tela inicial |
| `torre.js` | Andares, regras e dificuldade da torre |
| `lutadores.js`, `fases.js` | Números e textos dos lutadores e das fases |
| `roteiro.js`, `roteiro2.js`, `roteiro3.js`, `roteiro4.js` | O que acontece em cada trecho das quatro fases |
| `mundo.js`, `montanha.js`, `palacio.js`, `pantano.js` | Cenários |
| `tempestade.js`, `sombras.js`, `brejo.js` | Inimigos e perigos das fases 2, 3 e 4 |
| `criatura.js`, `bichos.js`, `monstros/` | Corpo, movimentos e modelos dos seis monstros |
| `lutadores/`, `retratos/`, `musica/` | Modelos com movimentos, rostos e músicas |
| `amigo.js`, `rede.js` | sala, convite e partida com um amigo |
| `acaso.js`, `exato.js` | sorteio e contas iguais nos dois aparelhos |
| `lib/` | three.js e PeerJS |

## Créditos

- Movimentos: parte vem de captura de movimento da Universidade Carnegie Mellon. The data used in this project was obtained from mocap.cs.cmu.edu. The database was created with funding from NSF EIA-0196217.
- 3D: [three.js](https://threejs.org), licença MIT ([texto](lib/LICENSE-three.txt)).
- Ligação entre os aparelhos: [PeerJS](https://peerjs.com), licença MIT ([texto](lib/peerjs/LICENSE.txt)).
- Letras: Lilita One e Nunito, do Google Fonts, licença SIL Open Font License 1.1.
