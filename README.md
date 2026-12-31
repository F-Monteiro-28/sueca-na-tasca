# Sueca na tasca

Jogo de sueca portuguesa em 3D, para jogar no computador com amigos, numa tasca.

## O que tem

- Sueca completa a quatro, em equipas, com 61, 91 e bandeira, e partidas a quatro jogos.
- Baralhar, cortar e dar como à mesa, com o trunfo à vista.
- Renúncias: podes jogar fora do naipe, e os adversários podem acusar-te. Quem errar perde a partida.
- Jogo online com amigos por código de sala, e adversários automáticos para os lugares vazios.
- Personagens em caricatura, com gestos e bocas, e avatar à tua medida: cabeça, corpo, chapéu, óculos, cadeira e bebida.
- Cinzeiro, finos, tremoços e pauladas na mesa.

## Como jogar

Precisas do [Node.js](https://nodejs.org) 18 ou mais recente.

```
npm install
npm start
```

Depois abre `http://localhost:3000` no navegador. No Windows também podes abrir o `iniciar.bat`.

Para jogar com amigos sem ninguém ter de ficar com o jogo aberto, vê o `PUBLICAR.txt`.

## Como é feito

Corre no navegador, sem passo de compilação: three.js, cartas desenhadas em canvas e um servidor pequeno em Node (`server.js`) que entrega os ficheiros e liga os jogadores por WebSocket. Os modelos 3D foram feitos em Blender.

A música do menu não vem incluída. Se puseres um `musica.mp3` na pasta `jogo`, o jogo toca-o; sem ele, toca uma guitarra gerada pelo próprio jogo.

## Licença

MIT. Vê o ficheiro `LICENSE`. O three.js incluído em `jogo/three.min.js` tem a sua própria licença MIT.
