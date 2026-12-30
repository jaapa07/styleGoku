// O sorteio da luta. Sozinho, é o do navegador. Com um amigo pela internet, os dois aparelhos sorteiam a mesma sequência, e a luta sai igual nos dois.
let s = 0, fora = false;
/** n > 0: começa uma sequência combinada; 0: volta ao sorteio do navegador */
export const semeia = n => { s = n > 0 ? 1 + Math.floor(n) % 2147483646 : 0; fora = false; };
/** true enquanto se desenha: cada aparelho desenha num ritmo, e isso não pode gastar a sequência combinada */
export const aParte = v => { fora = v; };
export const combinado = () => s > 0, ondeEsta = () => s;
export const acaso = () => { if (!s || fora) return Math.random(); s = s * 48271 % 2147483647; return s / 2147483647; };
