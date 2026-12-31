// Sons do jogo. Os efeitos são feitos na hora; a música vem de arquivos que se repetem sem emenda.
const AC = window.AudioContext || window.webkitAudioContext;
const LACO = { trilha: 24 * 4 * 60 / 104, chefe: 24 * 4 * 60 / 138, ouro: 10, montanha: 60, palacio: 60, pantano: 60 };     // duração exata de cada volta, em segundos

export function criarSom() {
  let c = null, mestre, efeitos, sala, musica, abafo, ruido, mudo = false, atual = null, querMusica = null; const vez = {}, arquivos = {};
  function liga() {
    if (!AC) return Promise.resolve();
    if (!c) {
      try { c = new AC({ latencyHint: 'interactive' }); } catch { return Promise.resolve(); }
      mestre = c.createGain(); mestre.gain.value = mudo ? 0 : 1; const junto = c.createDynamicsCompressor(); junto.threshold.value = -14; junto.ratio.value = 5; junto.attack.value = .003; junto.release.value = .16; const fim = c.createDynamicsCompressor(); fim.threshold.value = -5; fim.knee.value = 4; fim.ratio.value = 20; fim.attack.value = .002; fim.release.value = .12; const folga = c.createGain(); folga.gain.value = .9; junto.connect(mestre).connect(fim).connect(folga).connect(c.destination);   // o último segura os picos: música e golpes juntos não estouram
     
      efeitos = c.createGain(); efeitos.gain.value = .9; efeitos.connect(junto);
      sala = c.createConvolver(); const n = Math.floor(c.sampleRate * 1.3), b = c.createBuffer(2, n, c.sampleRate); for (let k = 0; k < 2; k++) { const d = b.getChannelData(k); let y = 0; for (let i = 0; i < n; i++) { const e = Math.exp(-i / c.sampleRate * 4.6); y += (Math.random() * 2 - 1 - y) * .42; d[i] = y * e * (i < c.sampleRate * .012 ? .2 : 1); } } sala.buffer = b; const vs = c.createGain(); vs.gain.value = .5; sala.connect(vs).connect(efeitos);
      musica = c.createGain(); musica.gain.value = .4; abafo = c.createBiquadFilter(); abafo.type = 'lowpass'; abafo.frequency.value = 19000; abafo.Q.value = .4; musica.connect(abafo).connect(mestre);
      ruido = c.createBuffer(1, c.sampleRate * 2, c.sampleRate); const d = ruido.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      if (querMusica) toca(querMusica); if (querClima[0]) { const [a, b] = querClima; querClima = [0, 0]; ambiente(a, b); }
    }
    return c.resume().catch(() => {});
  }
  const vivo = (nome, intervalo = 0) => { if (!c || mudo || c.state !== 'running') return false; const t = c.currentTime; if (nome && t - (vez[nome] ?? -9) < intervalo) return false; vez[nome] = t; return true; };
  const curva = (t, sobe, dura, forte, eco = 0) => { const g = c.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(.0002, forte), t + sobe); g.gain.exponentialRampToValueAtTime(.0001, t + sobe + dura); g.connect(efeitos); if (eco) { const e = c.createGain(); e.gain.value = eco; g.connect(e).connect(sala); } return g; };
  const chiado = (dt, sobe, dura, f0, f1, forte, tipo = 'bandpass', q = 1.2, eco = 0) => { const t = c.currentTime + dt, s = c.createBufferSource(), f = c.createBiquadFilter(); s.buffer = ruido; s.loop = true; f.type = tipo; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + sobe + dura); s.connect(f).connect(curva(t, sobe, dura, forte, eco)); s.start(t, Math.random() * 1.5); s.stop(t + sobe + dura + .05); };
  const nota = (dt, sobe, dura, f0, f1, forte, tipo = 'sine', eco = 0) => { const t = c.currentTime + dt, o = c.createOscillator(); o.type = tipo; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + sobe + dura); o.connect(curva(t, sobe, dura, forte, eco)); o.start(t); o.stop(t + sobe + dura + .05); };
  const ac = (a, b) => a + Math.random() * (b - a);
  const soco = (f, eco = .12) => { const r = ac(.93, 1.07); nota(0, .003, .17 * f, 205 / f * r, 44, .95, 'sine', eco); chiado(0, .002, .075 * f, 1700 * r, 300, .85, 'bandpass', 1, eco); chiado(0, .001, .03, 5600, 2400, .4, 'highpass'); if (f > 1.2) { nota(0, .004, .34, 92, 30, .8, 'sine', .2); chiado(.012, .004, .2, 900, 140, .5, 'lowpass', .8, .3); } };
  const tora = k => { const r = ac(.94, 1.08) / k; for (const [f, a, d] of [[410, .5, .07], [780, .38, .05], [1290, .24, .035]]) nota(0, .001, d, f * r, f * r * .92, a, 'triangle', .1); chiado(0, .001, .05, 2600, 900, .3); };
  const PODER = {
    cobra(d) { chiado(0, .05, d + .25, 5200, 7000, .42, 'highpass', .8, .3); nota(0, .03, .5, 82, 160, .4, 'sawtooth', .2); soco(1.1); nota(.36, .004, .3, 130, 40, .7); },
    lava(d) { for (let i = 0; i < 5; i++) { nota(.03 + i * .085, .01, .42, 104 + i * 8, 33, .62, 'sine', .2); chiado(.03 + i * .085, .02, .46, 760, 150, .55, 'lowpass', .8, .2); } chiado(.2, .1, d, 520, 200, .4, 'lowpass'); },
    garras() { [.05, .25, .47].forEach(h => chiado(h, .02, .2, 900, 4400, .72, 'bandpass', 2.4, .2)); [.26, .46, .68].forEach(h => { nota(h, .003, .2, 170, 46, .72); chiado(h, .002, .1, 2400, 500, .6); }); },
    trovao() { for (const [h, k] of [[.1, .8], [.42, .85], [.74, 1.15]]) { chiado(h, .001, .05, 7800, 3200, .8 * k, 'highpass'); chiado(h, .002, .55 * k, 3400, 90, .95 * k, 'lowpass', .8, .35); nota(h, .003, .5 * k, 112, 32, .8 * k, 'sine', .2); for (let i = 0; i < 5; i++) chiado(h + .05 + i * .04 * Math.random(), .001, .03, 4200 + 2600 * Math.random(), 1500, .4, 'bandpass', 2); } },
    gelo() { for (let i = 0; i < 14; i++) { nota(i * .026, .003, .24, 1500 + 1900 * Math.random(), 1250, .12, 'triangle', .5); chiado(i * .026, .002, .05, 5200, 3000, .25, 'highpass'); } chiado(1.1, .003, .42, 6200, 1700, .6, 'highpass', 1, .4); nota(.3, .004, .3, 120, 40, .6); },
  };
  async function baixa(nome) { return arquivos[nome] ??= fetch(`musica/${nome}.mp3`).then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }); }
  const lidos = {}; const decodifica = async nome => lidos[nome] ??= baixa(nome).then(b => c.decodeAudioData(b.slice(0)));
  const some = (f, dura) => { const t = c.currentTime; f.g.gain.cancelScheduledValues(t); f.g.gain.setValueAtTime(f.g.gain.value, t); f.g.gain.linearRampToValueAtTime(0, t + dura); try { f.s.stop(t + dura + .05); } catch {} };
  async function toca(nome, { sobe = .5, desce = .7 } = {}) {
    querMusica = nome; if (!c) return; if (atual?.nome === nome) return; if (atual) { some(atual, desce); atual = null; } if (!nome) return;
    let b; try { b = await decodifica(nome); } catch { return; } if (querMusica !== nome || atual?.nome === nome) return;
    const s = c.createBufferSource(), g = c.createGain(), t = c.currentTime; s.buffer = b; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(1, t + sobe); s.connect(g).connect(musica); if (LACO[nome]) { s.loop = true; s.loopStart = .1; s.loopEnd = .1 + LACO[nome]; s.start(t, .1); } else s.start(t); atual = { nome, s, g };
  }
  /** chuva e vento de fundo. forte = 0 desliga; dentro = 1 é debaixo da pedra: só o eco da chuva lá fora */
  let clima = null, querClima = [0, 0]; function ambiente(forte = 0, dentro = 0) {
    if (Math.abs(forte - querClima[0]) + Math.abs(dentro - querClima[1]) < .02 && (clima || !forte)) return; querClima = [forte, dentro]; if (!c) return; const t = c.currentTime;
    if (!clima) { if (!forte) return; const g = c.createGain(), f = c.createBiquadFilter(), l = []; g.gain.value = 0; f.type = 'lowpass'; f.frequency.value = 9000; f.connect(g).connect(mestre); for (const [vel, tipo, fr, q, k] of [[.83, 'highpass', 1700, .5, .5], [1.19, 'bandpass', 3400, .7, .3], [.31, 'lowpass', 260, .8, 1.5]]) { const s = c.createBufferSource(), h = c.createBiquadFilter(), v = c.createGain(); s.buffer = ruido; s.loop = true; s.playbackRate.value = vel; h.type = tipo; h.frequency.value = fr; h.Q.value = q; v.gain.value = k; s.connect(h).connect(v).connect(f); s.start(t, Math.random()); l.push(s); } clima = { g, f, l }; }
    clima.g.gain.setTargetAtTime(.085 * forte * (1 - .55 * dentro), t, .35); clima.f.frequency.setTargetAtTime(9000 - 8200 * dentro, t, .35); if (!forte) { const q = clima; clima = null; for (const s of q.l) s.stop(t + 2); }
  }
  const com = (f, nome, intervalo) => (...a) => { if (vivo(nome, intervalo)) f(...a); };
  return {
    liga, toca, ambiente, prepara: l => l.forEach(n => baixa(n).catch(() => { delete arquivos[n]; })),
    get mudo() { return mudo; }, set mudo(v) { mudo = v; if (c) mestre.gain.setTargetAtTime(v ? 0 : 1, c.currentTime, .02); },
    /** abafa a música nas telas paradas e abaixa na hora do poder */
    abafa(f = 19000, forte = .4) { if (!c) return; abafo.frequency.setTargetAtTime(f, c.currentTime, .12); musica.gain.setTargetAtTime(forte, c.currentTime, .12); },
    dorme(v) { if (c) v ? c.suspend() : c.resume().catch(() => {}); },
    golpe: com(f => soco(f)),
    vento: com(f => { const r = ac(.9, 1.1) * f; chiado(0, .045, .12, 480 * r, 1650 * r, .42, 'bandpass', 1.7); }, 'vento', .03),
    passo: com(chao => { const k = ac(.9, 1.1); if (chao === 'madeira') { nota(0, .002, .07, 190 * k, 120, .34, 'triangle'); chiado(0, .001, .035, 1300 * k, 600, .16); } else if (chao === 'pedra') { nota(0, .002, .05, 120 * k, 60, .26); chiado(0, .001, .04, 2400 * k, 1200, .13); } else { nota(0, .003, .07, 92 * k, 48, .3); chiado(0, .003, .06, 800 * k, 320, .17, 'lowpass'); } }, 'passo', .06),
    lanca: com(() => { chiado(0, .02, .28, 700, 3000, .5, 'bandpass', 1.3, .1); nota(0, .008, .2, 320, 120, .2, 'triangle'); }),
    bloqueio: com(perfeito => { soco(1.15); nota(0, .002, .5, perfeito ? 1180 : 860, perfeito ? 1160 : 640, .26, 'triangle', .4); nota(0, .002, .7, perfeito ? 1770 : 1290, perfeito ? 1760 : 940, .18, 'sine', .5); if (perfeito) { nota(.05, .003, .8, 2360, 2350, .16, 'sine', .6); chiado(0, .002, .25, 7000, 5000, .25, 'highpass', 1, .4); } }),
    abre: com(k => { chiado(0, .02, .3 + .15 * k, 500, 2800, .35 + .3 * k, 'bandpass', 1.2, .2); nota(0, .01, .3, 150, 60, .5 * k); }),
    carga: com(d => { nota(0, d * .92, .1, 70, 430, .28, 'sawtooth', .2); nota(0, d * .92, .1, 141, 866, .13, 'triangle', .3); chiado(0, d * .92, .12, 300, 3600, .34, 'bandpass', 1.2, .2); }),
    poder: com((tipo, d) => { soco(1.45, .3); PODER[tipo]?.(d); }),
    explode: com(k => { nota(0, .004, .7, 118, 27, 1.0 * Math.min(1, k + .2), 'sine', .4); chiado(0, .003, .75, 3400, 90, .95 * Math.min(1, k + .1), 'lowpass', .7, .5); chiado(0, .002, .14, 5200, 1500, .4, 'highpass', 1, .2); }, 'explode', .05),
    quebra: com(() => { for (let i = 0; i < 9; i++) nota(i * .017, .002, .16, ac(1600, 3600), ac(900, 1500), .13, 'triangle', .4); chiado(0, .002, .4, 5200, 1100, .6, 'highpass', 1, .4); nota(0, .003, .3, 240, 60, .6); }),
    apanha: com(d => { soco(1 + d * .012); nota(0, .004, .16, 330, 130, .3, 'square'); }, 'apanha', .05),
    salta: com(dois => { nota(0, .01, .17, dois ? 300 : 190, dois ? 760 : 470, .2, 'triangle'); chiado(0, .012, .16, dois ? 900 : 500, dois ? 2900 : 1700, .3, 'bandpass', 1.4); }, 'salta', .05),
    pisa: com(k => { nota(0, .002, .1 + .06 * k, 128, 46, .3 + .3 * k); chiado(0, .002, .09 + .07 * k, 900, 260, .2 + .2 * k, 'lowpass'); }, 'pisa', .06),
    pula: com(k => { nota(0, .008, .11, 150 * k * ac(.9, 1.1), 330 * k, .13, 'sine'); }, 'pula', .11),
    surge: com(() => { nota(0, .05, .3, 900, 170, .22, 'sine', .4); chiado(0, .08, .26, 3200, 500, .24, 'bandpass', 2, .3); }, 'surge', .08),
    cai: com(k => { nota(0, .003, .26 * k, 120 / k, 38, .8, 'sine', .15); chiado(0, .003, .16 * k, 700, 130, .5, 'lowpass', .8, .1); nota(.05, .01, .25, 210 / k, 120 / k, .16, 'triangle'); }, 'cai', .05),
    aviso: com(k => { nota(0, .004, .13, 1240 * k, 1230 * k, .16, 'square', .25); nota(.075, .004, .2, 1660 * k, 1650 * k, .16, 'square', .3); }, 'aviso', .06),
    fogo: com(() => { chiado(0, .02, .36, 1500, 420, .6, 'bandpass', .9, .2); nota(0, .01, .26, 420, 110, .32, 'sawtooth'); }),
    madeira: com(k => tora(1 / k), 'madeira', .02),
    desfaz: com(k => { tora(1.3 / k); for (let i = 0; i < 6; i++) { const f = ac(300, 1100) * k; nota(.03 + i * .035, .001, .06, f, f * .85, .28, 'triangle', .1); } chiado(0, .004, .32, 3600, 700, .5, 'bandpass', .8, .2); nota(.04, .06, .4, 760, 130, .2, 'sine', .5); }),
    vaso: com(() => { for (let i = 0; i < 11; i++) nota(i * .012, .001, .11, ac(1900, 4600), ac(1500, 2600), .13, 'triangle', .2); chiado(0, .001, .16, 6200, 2600, .5, 'highpass'); nota(0, .002, .12, 340, 160, .4); }),
    bonus: com(tipo => { (tipo === 'vida' ? [523, 659, 784, 1047] : [587, 880, 1175]).forEach((f, i) => nota(i * .055, .004, .26, f, f, .2, 'triangle', .35)); }),
    gongo: com(() => { for (const [f, a, d] of [[92, .7, 2.4], [139, .4, 1.9], [187, .42, 1.6], [252, .26, 1.2], [331, .2, .9], [512, .12, .6]]) nota(0, .006, d, f, f * .985, a, 'sine', .5); chiado(0, .003, .5, 2600, 500, .3, 'bandpass', .7, .4); }),
    botao: com(() => { nota(0, .003, .09, 620, 880, .22, 'triangle'); nota(.05, .003, .13, 930, 1240, .2, 'triangle', .2); }),
    siga: com(() => { [784, 988, 1175].forEach((f, i) => nota(i * .09, .004, .22, f, f, .17, 'triangle', .3)); }),
    falta: com(() => { nota(0, .004, .12, 200, 150, .24, 'square'); nota(.1, .004, .16, 150, 110, .24, 'square'); }, 'falta', .2),
    pronto: com(() => { [660, 990, 1320, 1980].forEach((f, i) => nota(i * .05, .004, .35, f, f, .13, 'triangle', .5)); chiado(0, .1, .4, 2000, 7000, .16, 'highpass', 1, .3); }, 'pronto', .5),
    // mecânicas da fase
    tin: com(() => { nota(0, .002, .16, 1568, 1568, .3, 'triangle', .3); nota(.03, .002, .2, 2349, 2349, .22, 'sine', .4); }, 'tin', .05),
    tempo: com(() => { soco(1.5, .25); [784, 1175, 1568, 2349].forEach((f, i) => nota(i * .032, .002, .5 - i * .05, f, f * 1.002, .2, 'triangle', .5)); chiado(0, .01, .4, 2600, 8200, .3, 'highpass', 1, .4); }),
    guarda: com(k => { [988, 1319, 1568, 1976, 2637].forEach((f, i) => nota(i * .05, .002, .22 + .03 * i, f * (i % 2 ? 1 : 1.004), f, .15 * k, 'triangle', .35)); for (let i = 0; i < 6; i++) nota(.02 + i * .045, .001, .06, ac(3200, 5200), ac(2800, 4200), .07, 'square', .2); }),
    perde: com(() => { [523, 440, 349, 262].forEach((f, i) => nota(i * .085, .003, .2, f, f * .93, .2, 'square', .2)); for (let i = 0; i < 9; i++) nota(.03 + i * .05 + ac(0, .02), .001, .07, ac(2600, 4400), ac(1800, 2600), .08, 'triangle', .25); }),
    moeda: com(() => { nota(0, .001, .07, 1976, 1976, .1, 'square', .1); nota(.045, .001, .2, 2637, 2637, .1, 'square', .25); }, 'moeda', .035),
    faixa: com(n => { const f = 392 * 2 ** (n * 2 / 12); [1, 1.25, 1.5, 2].forEach((q, i) => nota(i * .04, .003, .24, f * q, f * q, .15, 'triangle', .35)); chiado(0, .05, .25, 1400, 6000, .2, 'highpass', 1, .3); }),
    cura: com(n => { const f = 440 * 2 ** (Math.min(n, 9) * 2 / 12); nota(0, .01, .26, f, f * 1.01, .2, 'sine', .4); nota(.02, .01, .2, f * 1.5, f * 1.5, .1, 'triangle', .4); }),
    choque: com(() => { for (let i = 0; i < 7; i++) chiado(i * .018, .001, .035, ac(3000, 7000), ac(900, 1800), .5, 'bandpass', 3, .1); nota(0, .002, .14, 190, 70, .3, 'square', .1); chiado(0, .001, .05, 8200, 4200, .35, 'highpass'); }, 'choque', .03),
    trovoada: com((forte, longe) => { const d = longe * .5; chiado(d, .01 + longe * .12, 1.4 + longe, 900 - 500 * longe, 60, .8 * forte, 'lowpass', .7, .5); nota(d, .02 + longe * .1, 1.2 + longe, 62, 26, .5 * forte, 'sine', .4); if (longe < .4) { chiado(d, .001, .09, 7600, 2600, .6 * forte, 'highpass', 1, .3); for (let i = 0; i < 6; i++) chiado(d + .04 + ac(0, .3), .002, .08, ac(1800, 4200), 500, .34 * forte, 'bandpass', 1.4, .3); } }, 'trovoada', .25),
    // montanha da tempestade
    escudo: com(() => { const r = ac(.94, 1.07); soco(.85); nota(0, .001, .3, 512 * r, 470 * r, .34, 'triangle', .25); nota(0, .001, .2, 1290 * r, 1180 * r, .2, 'triangle', .3); nota(.004, .001, .42, 2140 * r, 2100 * r, .09, 'sine', .5); chiado(0, .001, .05, 4600, 1900, .5, 'bandpass', 1.4); }, 'escudo', .04),
    mergulho: com(() => { nota(0, .03, .34, 1480, 290, .15, 'sine', .25); chiado(0, .05, .32, 3400, 620, .55, 'bandpass', 1.5, .15); }, 'mergulho', .08),
    zumbe: com((d = .6, k = 1) => { nota(0, d * .85, .08, 88, 176, .15 * k, 'sawtooth', .1); nota(0, d * .85, .06, 1150, 3300, .035 * k, 'square', .1); chiado(0, d * .85, .08, 2300, 6900, .2 * k, 'bandpass', 3, .1); }, 'zumbe', .09),
    ventania: com((d = 3) => { chiado(0, d * .34, d * .62, 260, 720, .75, 'bandpass', .8, .2); chiado(d * .08, d * .3, d * .5, 820, 1500, .2, 'bandpass', 7, .35); chiado(d * .2, d * .22, d * .45, 1240, 2100, .1, 'bandpass', 9, .4); }, 'ventania', .4),
    tambor: com((d = 1.1) => { for (const [u, k] of [[0, .75], [.36, .85], [.72, 1]]) { const h = d * u; nota(h, .004, .5, 104, 46, .95 * k, 'sine', .4); nota(h, .002, .16, 210, 92, .4 * k, 'triangle', .2); chiado(h, .002, .1, 1100, 180, .55 * k, 'lowpass', .8, .3); } }, 'tambor', .2),
    pedra: com(k => { soco(1.2); chiado(0, .002, .22 * k, 1500, 240, .8, 'lowpass', .8, .25); for (let i = 0; i < 7; i++) { const f = ac(260, 900); nota(.02 + i * .03 * ac(.7, 1.3), .001, .05, f, f * .8, .22, 'triangle', .15); } }, 'pedra', .05),
    amuleto: com(() => { [392, 587, 784, 1175, 1568, 2349].forEach((f, i) => { nota(i * .11, .01, 1 - i * .08, f, f * 1.002, .17, 'triangle', .6); nota(i * .11, .01, .8, f * 2.01, f * 2, .07, 'sine', .7); }); chiado(.1, .5, 1.1, 1800, 7600, .2, 'highpass', 1, .5); nota(0, .02, 1.3, 98, 98, .3, 'sine', .3); }),
    corte: com(() => { chiado(0, .008, .18, 2200, 7600, 1.5, 'bandpass', 1.6, .25); nota(0, .004, .12, 1300, 420, .3, 'sawtooth', .1); }, 'corte', .04),
    veneno: com(() => { [0, .06, .13].forEach((d, i) => nota(d, .012, .11, 240 + 90 * i, 560 + 120 * i, .16, 'sine', .2)); chiado(0, .02, .22, 1600, 700, .2, 'bandpass', 3, .1); }, 'veneno', .1),
    lento: com(() => { nota(0, .02, .7, 640, 120, .24, 'sine', .5); chiado(0, .05, .6, 3600, 400, .26, 'bandpass', 1.4, .4); }),
    bolada: com(() => { [392, 440, 494, 554, 622, 698, 784, 880, 988, 1109, 1245, 1397].forEach((f, i) => nota(i * .09, .003, .1, f, f * 1.02, .1 + .012 * i, 'square', .2)); for (let i = 0; i < 18; i++) chiado(i * .062, .002, .04, 2400, 1200, .1 + .012 * i); }),
    premio: com(() => { [784, 988, 1175, 1568, 1976, 2349].forEach((f, i) => { nota(i * .06, .003, .4, f, f, .17, 'triangle', .5); nota(i * .06, .003, .2, f / 2, f / 2, .12, 'square', .2); }); for (let i = 0; i < 14; i++) nota(.1 + i * .05, .001, .09, ac(2400, 4600), ac(2400, 4600), .07, 'square', .3); }),
    ouro: com(() => { soco(1.6, .4); [262, 330, 392, 523, 659, 784, 1047, 1319].forEach((f, i) => { nota(i * .038, .004, .7, f, f, .15, 'sawtooth', .4); nota(i * .038, .004, .8, f * 2, f * 2, .12, 'triangle', .5); }); chiado(0, .3, .9, 800, 8000, .4, 'highpass', 1, .5); }),
    tique: com(n => { nota(0, .001, .11, n ? 1319 : 1760, n ? 1319 : 1760, .5, 'square', .2); nota(0, .002, .09, 330, 300, .5, 'triangle'); }),
    acaba: com(() => { [1047, 784, 659, 523].forEach((f, i) => nota(i * .07, .004, .3, f, f * .98, .16, 'triangle', .4)); }),
    escolhe: com(() => { [523, 659, 784, 1047, 1319].forEach((f, i) => nota(i * .05, .004, .45, f, f, .16, 'triangle', .5)); nota(0, .004, .5, 131, 131, .3, 'sine', .3); chiado(0, .12, .5, 1200, 7000, .2, 'highpass', 1, .4); }),
    carta: com(() => { chiado(0, .02, .16, 900, 3400, .8, 'bandpass', 1.2, .15); nota(.02, .002, .12, 880, 1100, .26, 'triangle', .25); nota(.1, .002, .14, 1320, 1330, .2, 'triangle', .25); }, 'carta', .04),
    cerco: com(sobe => { nota(0, .2, sobe ? 1.2 : 2.2, 58, 34, .55, 'sawtooth', .3); chiado(0, .15, sobe ? 1.4 : 2.4, sobe ? 1400 : 420, 160, sobe ? .62 : .38, 'lowpass', .8, .4); if (sobe) { soco(1.6, .4); chiado(.05, .05, .9, 700, 3200, .4, 'bandpass', .8, .4); } else for (const d of [0, .3, .6]) { nota(d, .005, .2, 932, 932, .15, 'square', .3); nota(d + .14, .005, .14, 698, 698, .15, 'square', .3); } }),
    // pântano dos monstros
    gosma: com(k => { const r = ac(.9, 1.12) * k; nota(0, .012, .13, 210 * r, 92 * r, .55, 'sine', .1); nota(.05, .01, .12, 150 * r, 330 * r, .3, 'sine', .15); chiado(0, .01, .13, 900 * r, 340, .5, 'lowpass', 5, .1); chiado(.03, .008, .07, 1900 * r, 700, .22, 'bandpass', 4, .1); }, 'gosma', .04),
    casco: com(k => { const r = ac(.94, 1.07) * k; for (const [f, a, d] of [[260, .5, .08], [590, .42, .06], [1140, .26, .045]]) nota(0, .001, d, f * r, f * r * .9, a, 'triangle', .15); chiado(0, .001, .05, 2100, 700, .4, 'bandpass', 1.4); nota(0, .002, .12, 130, 52, .5); }, 'casco', .03),
    folha: com(k => { const r = ac(.92, 1.1) * k; chiado(0, .004, .12, 3600 * r, 1200, .5, 'bandpass', 1.1); chiado(.03, .006, .1, 5400 * r, 2600, .25, 'highpass'); nota(0, .002, .1, 180 * r, 80, .5); }, 'folha', .03),
    mordida: com(() => { chiado(0, .001, .05, 2600, 700, .9, 'bandpass', 1.6, .15); nota(0, .002, .16, 190, 52, .8); for (const h of [0, .035]) { nota(h, .001, .05, 1450, 1150, .3, 'square', .1); nota(h, .001, .06, 820, 640, .35, 'triangle', .1); } chiado(.06, .01, .18, 700, 260, .4, 'lowpass', 3); }, 'mordida', .06),
    rugido: com(k => { const r = 1 / k; for (const [f, a] of [[78, .5], [117, .32], [59, .5]]) { nota(0, .09, .62 * r, f * k * 1.25, f * k * .72, a, 'sawtooth', .35); } chiado(0, .07, .6 * r, 620 * k, 240 * k, .8, 'bandpass', 2.2, .4); chiado(.05, .06, .45 * r, 1500 * k, 700 * k, .3, 'bandpass', 3, .4); nota(0, .05, .5 * r, 48, 34, .6, 'sine', .2); }, 'rugido', .12),
    sibila: com(() => { chiado(0, .06, .4, 5200, 7600, .42, 'highpass', 1.2, .35); chiado(.04, .05, .34, 2600, 3900, .3, 'bandpass', 5, .3); nota(0, .05, .4, 140, 88, .24, 'sawtooth', .3); }, 'sibila', .12),
    bufa: com(k => { chiado(0, .03, .16, 520 * k, 240, .8, 'bandpass', 1.6, .1); chiado(.2, .03, .2, 600 * k, 220, .9, 'bandpass', 1.6, .1); nota(.2, .02, .2, 96 * k, 58, .4, 'sawtooth', .1); }, 'bufa', .1),
    agua: com(k => { chiado(0, .02, .5 * k, 1500, 420, .8, 'lowpass', .8, .3); chiado(.05, .06, .6 * k, 3400, 900, .4, 'bandpass', .8, .3); for (let i = 0; i < 7; i++) { const f = ac(380, 900); nota(.08 + i * .05, .006, .07, f, f * 1.7, .14, 'sine', .3); } nota(0, .006, .3, 96, 40, .6, 'sine', .2); }, 'agua', .1),
    cuspe: com(() => { nota(0, .008, .12, 320, 880, .3, 'sine', .15); chiado(0, .008, .14, 1300, 3200, .55, 'bandpass', 2, .1); nota(0, .003, .1, 150, 70, .5); }, 'cuspe', .06),
    cava: com(() => { chiado(0, .04, .5, 420, 200, .9, 'lowpass', 1.2, .1); for (let i = 0; i < 8; i++) nota(i * .05, .002, .06, ac(70, 130), 48, .4, 'triangle'); chiado(0, .02, .3, 1500, 700, .25, 'bandpass', 1); }, 'cava', .15),
    laser: com(() => { nota(0, .004, .24, 1900, 260, .24, 'square', .25); nota(0, .004, .2, 2840, 420, .16, 'sawtooth', .25); chiado(0, .003, .12, 5200, 1500, .35, 'bandpass', 1.5, .2); nota(0, .003, .12, 160, 60, .5); }, 'laser', .05),
    combo: com(n => { const f = 520 * 2 ** (Math.min(n, 24) / 12); nota(0, .002, .09, f, f, .09, 'triangle'); }, 'combo', .02),
  };
}
