// Melhorias: entre um trecho e outro a pessoa fica com uma de três. Cada uma muda o jeito de lutar e tem uma etiqueta;
import { acaso } from './acaso.js';
// metade delas reage às etiquetas das outras, e é daí que saem as combinações fortes.
export const ETIQUETAS = {
  veneno: { nome: 'Veneno', cor: '#a4ec3f', funda: '#1f6b2a' },
  fogo: { nome: 'Fogo', cor: '#ff9a2e', funda: '#9c2a12' },
  vento: { nome: 'Vento', cor: '#86e6ff', funda: '#17637f' },
  casca: { nome: 'Casca', cor: '#ffd23d', funda: '#8a5a10' },
};
const B = '#06231a', c = (d, k, mais = '') => `<path d="${d}" fill="${k}" ${mais}/>`, l = (d, k, w, mais = '') => `<path d="${d}" fill="none" stroke="${B}" stroke-width="${w + 5}" ${mais}/><path d="${d}" fill="none" stroke="${k}" stroke-width="${w}" ${mais}/>`;
const punho = 'M22 33a5.400 5.400 0 0 1 10.600-1.700a5.400 5.400 0 0 1 10-3.200a5.400 5.400 0 0 1 9.800 3.200a5.400 5.400 0 0 1 10.600 2v13c0 10.500-7.400 16.400-17.600 16.400h-5.900C29 62.700 22 56 22 47z', escudo = 'M40 15l19 7.400v14.800c0 13.200-8.800 20.700-19 25.200-10.200-4.500-19-12-19-25.200V22.400z', gota = (x, y, e) => `M${x} ${y}c${-5 * e} ${7 * e} ${-6 * e} ${9 * e} ${-6 * e} ${12 * e}a${6 * e} ${6 * e} 0 0 0 ${12 * e} 0c0 ${-3 * e} ${-1 * e} ${-5 * e} ${-6 * e} ${-12 * e}z`;
const estrela = (n, r1, r2, x = 40, y = 40, g = 0) => 'M' + Array.from({ length: n * 2 }, (_, i) => { const a = g + i * Math.PI / n - Math.PI / 2, r = i % 2 ? r2 : r1; return `${(x + Math.cos(a) * r).toFixed(1)} ${(y + Math.sin(a) * r).toFixed(1)}`; }).join('L') + 'z';
/** desenhos em 80 x 80, com contorno escuro para funcionar grande na carta e pequeno no placar */
const DESENHO = {
  presa: c('M9 21Q40 2 71 21l-3 15Q40 24 12 36z', '#3fae3c') + c('M17 32q3 21 12 31q8-15 5-34z', '#fffbe6') + c('M63 32q-3 21-12 31q-8-15-5-34z', '#fffbe6') + c(gota(40, 50, 1.25), '#c6ff5a') + `<circle cx="26" cy="19.500" r="2.600" fill="${B}" stroke="none"/><circle cx="54" cy="19.500" r="2.600" fill="${B}" stroke="none"/>`,
  serpente: c(estrela(6, 13, 5.500, 33, 63), '#ffd23d', 'stroke-width="3.600"') + c(estrela(6, 13, 5.500, 66, 63), '#ffd23d', 'stroke-width="3.600"') + l('M7 55C7 26 22 20 27 34S36 58 43 40', '#8df04a', 9.500) + c('M33 36C30 20 42 7 57 9c12 1.500 20 9 21 18L63 30l13 7c-4 8-13 11-22 9-11-2-19-3-21-10z', '#8df04a') + c('M66 29.500l4 7.500 2.500-8.500z', '#fff', 'stroke-width="2.200"') + `<ellipse cx="55" cy="20" rx="4.600" ry="5.400" fill="#ffe04a" stroke-width="2.600"/><ellipse cx="56" cy="20.500" rx="1.700" ry="4" fill="${B}" stroke="none"/>`,
  brasa: c('M40 4c5 9 15 11 17 22 5-3 6-7 6-10 9 11 12 24 8 36-4 14-15 23-31 23S13 66 9 52c-3-11 0-22 8-31 0 5 1 8 5 10 1-12 13-15 18-27z', '#ff7a1c') + c('M40 20c4 7 11 9 13 17 3-1 5-4 5-6 5 8 7 15 4 23-3 10-11 16-22 16s-19-6-22-16c-2-8 0-14 5-20 0 4 1 6 4 7 1-9 10-12 13-21z', '#ffd23d', 'stroke="none"') + `<g transform="translate(5.300 9.500) scale(.82)">${c(punho, '#fff')}${`<path d="M32.600 32v10M42.600 28.500v13.500M52.400 32v10M22 45h24a5.300 5.300 0 0 1 0 10.600h-8" fill="none" stroke="${B}" stroke-width="3.600"/>`}</g>`,
  estouro: c(estrela(11, 36, 22), '#ff7a1c') + c(estrela(9, 25, 14, 40, 40, .2), '#ffd23d', 'stroke="none"') + c(estrela(7, 14, 7.500, 40, 40, .1), '#fff', 'stroke="none"') + `<circle cx="13" cy="15" r="4.500" fill="#ffd23d"/><circle cx="68" cy="18" r="3.600" fill="#ffd23d"/><circle cx="66" cy="66" r="4.600" fill="#ffd23d"/><circle cx="14" cy="62" r="3.600" fill="#ffd23d"/>`,
  bote: l('M4 22h27M7 40h17M4 58h24', '#86e6ff', 5.500) + c('M30 68C53 61 65 44 63 6C80 30 75 64 45 75C38 77 31 74 30 68z', '#fff') + c('M43 68C60 61 69 47 69 26C74 45 66 63 48 71z', '#86e6ff', 'stroke="none"') + c('M36 34l9-9M44 46l13-13', 'none', 'stroke="#fff" stroke-width="5"'),
  lamina: c('M30 6C58 10 72 26 70 44C68 62 52 74 28 74C44 66 52 56 52 41C52 26 44 14 30 6z', '#fff') + c('M46 17C60 24 66 34 65 44C64 55 56 63 44 68C54 60 58 52 58 41C58 32 54 24 46 17z', '#86e6ff', 'stroke="none"') + l('M20 20C32 28 35 50 20 62', '#86e6ff', 5) + l('M8 29C15 34 16 46 8 53', '#86e6ff', 4.500),
  passo: c('M8 14h15l20 26-20 26H8l19-26z', '#86e6ff') + c('M35 14h15l20 26-20 26H35l19-26z', '#fff'),
  espinhos: [30, 90, 150, 210, 270, 330].map(a => `<path d="M30 17L40 -1L50 17z" fill="#fff" transform="rotate(${a} 40 40)"/>`).join('') + [0, 60, 120, 180, 240, 300].map(a => `<path d="M33.500 17L40 6L46.500 17z" fill="#fff" stroke-width="3.600" transform="rotate(${a} 40 40)"/>`).join('') + c('M40 13.500L63 26.700V53.300L40 66.500L17 53.300V26.700z', '#ffd23d') + `<path d="M40 27l11.300 6.500v13L40 53l-11.300-6.500v-13zM40 27V14M51.300 33.500L62.500 27M51.300 46.500L62.500 53M40 53v13M28.700 46.500L17.500 53M28.700 33.500L17.500 27" fill="none" stroke="#a8690f" stroke-width="4"/>` + c('M40 29l9.500 5.500v11L40 51l-9.500-5.500v-11z', '#ffeaa0', 'stroke="none"'),
  contragolpe: l('M13 20C5 32 5 50 13 62M67 20C75 32 75 50 67 62', '#fff', 5) + c(escudo, '#ffd23d') + c('M40 21l13 5v11c0 9-6 14.500-13 18z', '#e39d1c', 'stroke="none"') + c(estrela(5, 14, 6, 40, 37), '#fff', 'stroke-width="3"'),
  pele: l('M14 16C4 30 4 52 14 66M66 16C76 30 76 52 66 66', '#ffd23d', 5) + c('M40 66C20 53 15 42 15 32c0-9 6-15 13-15 6 0 10 3 12 8 2-5 6-8 12-8 7 0 13 6 13 15 0 10-5 21-25 34z', '#ff5a7a') + `<path d="M40 31v18M31 40h18" stroke="#fff" stroke-width="7" fill="none"/>`,
};
export const MELHORIAS = {
  presa: { nome: 'Presa venenosa', tags: ['veneno'], texto: 'O terceiro golpe e o poder envenenam o inimigo por 5 segundos.' },
  serpente: { nome: 'Serpente faminta', tags: ['veneno'], reage: ['veneno'], texto: 'O poder salta para mais um inimigo. Cada melhoria de Veneno soma um salto.' },
  brasa: { nome: 'Punho em brasa', tags: ['fogo'], texto: 'Golpe que sai da esquiva põe fogo no inimigo. O fogo passa para quem está perto.' },
  estouro: { nome: 'Estouro', tags: ['fogo'], reage: ['fogo', 'veneno'], precisa: ['presa', 'brasa'], texto: 'Quem está em chamas ou envenenado explode no terceiro golpe e quando é derrotado.' },
  bote: { nome: 'Bote cortante', tags: ['vento'], reage: ['fogo', 'veneno'], texto: 'A esquiva corta quem está no caminho e espalha o fogo e o veneno.' },
  lamina: { nome: 'Lâmina de vento', tags: ['vento'], reage: ['fogo', 'veneno'], texto: 'O terceiro golpe lança uma lâmina que atravessa todos. Ela carrega seu Fogo e seu Veneno.' },
  passo: { nome: 'Passo do vento', tags: ['vento'], texto: 'Duas esquivas seguidas. Desviar na hora do golpe deixa os inimigos lentos.' },
  espinhos: { nome: 'Casca de espinhos', tags: ['casca'], reage: ['fogo', 'veneno'], texto: 'Defender fere quem bateu. Seu Fogo e seu Veneno vão junto.' },
  contragolpe: { nome: 'Contragolpe', tags: ['casca'], texto: 'Defesa no instante certo solta uma onda que derruba todos em volta.' },
  pele: { nome: 'Troca de pele', tags: ['casca'], texto: 'Curar gasta metade da energia e empurra quem está perto.' },
};
export const icone = id => `<svg viewBox="-4 -4 88 88" aria-hidden="true" stroke="${B}" stroke-width="4.500" stroke-linejoin="round" stroke-linecap="round">${DESENHO[id]}</svg>`;
export const conta = (tem, tag) => Object.keys(tem).filter(id => MELHORIAS[id].tags.includes(tag)).length;
/** com qual das que a pessoa já tem esta combina */
export const combina = (id, tem) => Object.keys(tem).find(q => q !== id && ((MELHORIAS[id].reage || []).some(t => MELHORIAS[q].tags.includes(t)) || (MELHORIAS[q].reage || []).some(t => MELHORIAS[id].tags.includes(t))));
/** três sorteadas: nunca as três da mesma etiqueta e, se houver, uma que combine com o que a pessoa já tem */
export function sorteia(tem, sorteio = acaso) {
  const livres = Object.keys(MELHORIAS).filter(id => !tem[id] && (!MELHORIAS[id].precisa || MELHORIAS[id].precisa.some(q => tem[q]))), mexe = a => a.map(x => [sorteio(), x]).sort((p, q) => p[0] - q[0]).map(p => p[1]), fila = mexe(livres), sai = [], tag = id => MELHORIAS[id].tags[0], quantas = t => sai.filter(q => tag(q) === t).length;
  const par = fila.find(id => combina(id, tem)); if (par) sai.push(par); for (const id of fila) if (sai.length < 3 && !sai.includes(id) && !quantas(tag(id))) sai.push(id); for (const id of fila) if (sai.length < 3 && !sai.includes(id) && quantas(tag(id)) < 2) sai.push(id); return mexe(sai);
}
