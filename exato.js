// As contas de seno, potência e companhia saem com o último algarismo diferente em cada navegador. Para a mesma luta rodar em dois aparelhos,
// enquanto há um amigo na partida elas são feitas aqui, só com somas, multiplicações e raiz quadrada, que são iguais em todos. Fórmulas da fdlibm (Sun Microsystems, uso livre).
const F = new Float64Array(1), U = new Uint32Array(F.buffer), P1 = 1.57079632673412561417e+00, P2 = 6.07710050630396597660e-11, P3 = 2.02226624871116645580e-21, L1 = 6.93147180369123816490e-01, L2 = 1.90821492927058770002e-10, PI = Math.PI;
const ks = x => { const z = x * x; return x + z * x * (-1.66666666666666324348e-01 + z * (8.33333333332248946124e-03 + z * (-1.98412698298579493134e-04 + z * (2.75573137070700676789e-06 + z * (-2.50507602534068634195e-08 + z * 1.58969099521155010221e-10))))); };
const kc = x => { const z = x * x; return 1 - (.5 * z - z * z * (4.16666666666666019037e-02 + z * (-1.38888888888741095749e-03 + z * (2.48015872894767294178e-05 + z * (-2.75573143513906633035e-07 + z * (2.08757232129817482790e-09 - z * 1.13596475577881948265e-11)))))); };
const onda = (x, m) => { if (!Number.isFinite(x)) return NaN; const n = Math.floor(x * .6366197723675814 + .5), r = x - n * P1 - n * P2 - n * P3, q = (((n + m) % 4) + 4) % 4; return q === 0 ? ks(r) : q === 1 ? kc(r) : q === 2 ? -ks(r) : -kc(r); };
const A = [3.33333333333329318027e-01, -1.99999999998764832476e-01, 1.42857142725034663711e-01, -1.11111104054623557880e-01, 9.09088713343650656196e-02, -7.69187620504482999495e-02, 6.66107313738753120669e-02, -5.83357013379057348645e-02, 4.97687799461593236017e-02, -3.65315727442169155270e-02, 1.62858201153657823623e-02];
const HI = [4.63647609000806093515e-01, 7.85398163397448278999e-01, 9.82793723247329054082e-01, 1.57079632679489655800e+00], LO = [2.26987774529616870924e-17, 3.06161699786838301793e-17, 1.39033110312309984516e-17, 6.12323399573676603587e-17];
const atan = v => {
  if (v !== v) return NaN; let x = v < 0 ? -v : v, i = -1; if (x > 1e18) return v < 0 ? -PI / 2 : PI / 2;
  if (x >= .4375) { if (x < .6875) { i = 0; x = (2 * x - 1) / (2 + x); } else if (x < 1.1875) { i = 1; x = (x - 1) / (x + 1); } else if (x < 2.4375) { i = 2; x = (x - 1.5) / (1 + 1.5 * x); } else { i = 3; x = -1 / x; } }
  const z = x * x; let s = 0; for (let k = 10; k >= 0; k--) s = A[k] + z * s; s *= z; const r = i < 0 ? x - x * s : HI[i] - ((x * s - LO[i]) - x); return v < 0 ? -r : r;
};
const atan2 = (y, x) => { if (x !== x || y !== y) return NaN; const nx = x < 0 || Object.is(x, -0), ny = y < 0 || Object.is(y, -0); if (y === 0) return nx ? (ny ? -PI : PI) : y; if (x === 0) return ny ? -PI / 2 : PI / 2; const r = atan(Math.abs(y / x)), a = nx ? PI - (r - 1.2246467991473531772e-16) : r; return ny ? -a : a; };
const exp = x => {
  if (x !== x) return NaN; if (x > 709.7) return Infinity; if (x < -708) return 0; const k = Math.floor(x * 1.44269504088896338700 + .5), h = x - k * L1, l = k * L2, r = h - l, t = r * r, c = r - t * (1.66666666666666019037e-01 + t * (-2.77777777770155933842e-03 + t * (6.61375632143793436117e-05 + t * (-1.65339022054652515390e-06 + t * 4.13813679705723846039e-08))));
  const y = 1 - ((l - (r * c) / (2 - c)) - h); F[0] = 1; U[1] = (1023 + k) << 20; return y * F[0];
};
const log = x => {
  if (x !== x || x < 0) return NaN; if (x === 0) return -Infinity; if (x === Infinity) return x; let k = 0; if (x < 2.2250738585072014e-308) { x *= 18014398509481984; k = -54; } F[0] = x; k += (U[1] >>> 20) - 1023; U[1] = U[1] & 0xfffff | 0x3ff00000; let m = F[0]; if (m > 1.4142135623730951) { m *= .5; k++; }
  const f = m - 1, s = f / (2 + f), z = s * s, R = z * (6.666666666666735130e-01 + z * (3.999999999940941908e-01 + z * (2.857142874366239149e-01 + z * (2.222219843214978396e-01 + z * (1.818357216161805012e-01 + z * (1.531383769920937332e-01 + z * 1.479819860511658591e-01)))))), h = .5 * f * f; return k * L1 - ((h - (s * (h + R) + k * L2)) - f);
};
const pow = (x, y) => {
  if (y === 0) return 1; if (x !== x || y !== y) return NaN; if (y === .5) return Math.sqrt(x); if (Number.isInteger(y) && Math.abs(y) <= 64) { let n = Math.abs(y), b = x, r = 1; while (n) { if (n & 1) r *= b; b *= b; n >>= 1; } return y < 0 ? 1 / r : r; }
  if (x === 1) return 1; if (x < 0) { if (!Number.isInteger(y)) return NaN; const r = exp(y * log(-x)); return y % 2 ? -r : r; } if (x === 0) return y > 0 ? 0 : Infinity; return exp(y * log(x));
};
const MEUS = {
  sin: x => onda(+x, 0), cos: x => onda(+x, 1), tan: x => onda(+x, 0) / onda(+x, 1), atan, atan2, asin: x => x > 1 || x < -1 ? NaN : atan2(x, Math.sqrt((1 - x) * (1 + x))), acos: x => x > 1 || x < -1 ? NaN : atan2(Math.sqrt((1 - x) * (1 + x)), x), exp, log, pow,
  hypot: (...a) => { let s = 0; for (const x of a) s += x * x; return Math.sqrt(s); },
}, DELES = Object.fromEntries(Object.keys(MEUS).map(k => [k, Math[k]])); let ligado = false;
export const exatas = v => { if (v !== ligado) { ligado = v; Object.assign(Math, v ? MEUS : DELES); } };
export const confere = () => { let pior = 0, onde = ''; const v = (k, ...a) => { const x = MEUS[k](...a), y = DELES[k](...a), e = Math.abs(x - y) / Math.max(1, Math.abs(y)); if (!(e <= pior)) { pior = e; onde = k + ' ' + a; } }; for (let i = 0; i < 20000; i++) { const a = (Math.random() - .5) * 2000, b = (Math.random() - .5) * 20, c = Math.random(); for (const k of ['sin', 'cos', 'atan']) v(k, a); v('sin', a * 90); v('tan', c); v('atan2', a, b); v('atan2', b, a); v('asin', c * 2 - 1); v('acos', c * 2 - 1); v('exp', b); v('log', c * 90 + 1e-9); v('pow', c, Math.abs(b)); v('pow', b, 3); v('hypot', a, b); } return { pior, onde }; };
