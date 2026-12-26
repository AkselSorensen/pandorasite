// La musique (assets/theme.mp3, composée par outils/theme.py) et les bruitages fabriqués en direct : tambour, lame, cœur.
// Rien ne joue sans un clic. Pour changer de musique : remplacer assets/theme.mp3 par un morceau dont on a les droits.
{
  let ctx, out, music, level
  const Son = window.Son = { actif: false, tambour() {}, lame() {} }
  function boot() {
    ctx = new (window.AudioContext || window.webkitAudioContext)(); out = ctx.createGain(); out.gain.value = 0
    const hall = ctx.createConvolver(), n = ctx.sampleRate * 3.2, b = ctx.createBuffer(2, n, ctx.sampleRate)
    for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3.4 }
    hall.buffer = b; const wet = ctx.createGain(); wet.gain.value = .32; out.connect(ctx.destination); out.connect(hall); hall.connect(wet); wet.connect(ctx.destination)
    music = new Audio('assets/theme.mp3'); music.loop = true; level = ctx.createGain(); level.gain.value = .75; ctx.createMediaElementSource(music).connect(level); level.connect(ctx.destination)
  }
  function noise(s) { const b = ctx.createBuffer(1, ctx.sampleRate * s, ctx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return b }
  Son.tambour = (vol = .8) => {
    if (!Son.actif) return; const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(118, t); o.frequency.exponentialRampToValueAtTime(43, t + .28); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + 1.1); o.connect(g); g.connect(out); o.start(t); o.stop(t + 1.2)
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), h = ctx.createGain(); s.buffer = noise(.12); f.type = 'lowpass'; f.frequency.value = 900; h.gain.setValueAtTime(vol * .5, t); h.gain.exponentialRampToValueAtTime(.001, t + .1); s.connect(f); f.connect(h); h.connect(out); s.start(t)
  }
  Son.lame = () => {
    if (!Son.actif) return; const t = ctx.currentTime, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noise(.5); f.type = 'bandpass'; f.Q.value = 3; f.frequency.setValueAtTime(1400, t); f.frequency.exponentialRampToValueAtTime(8200, t + .16); g.gain.setValueAtTime(.001, t); g.gain.linearRampToValueAtTime(.4, t + .05); g.gain.exponentialRampToValueAtTime(.001, t + .38); s.connect(f); f.connect(g); g.connect(out); s.start(t)
    for (const [k, v] of [[3180, .05], [4770, .035], [7310, .02]]) { const o = ctx.createOscillator(), a = ctx.createGain(); o.frequency.value = k; a.gain.setValueAtTime(v, t + .1); a.gain.exponentialRampToValueAtTime(.0001, t + 1.7); o.connect(a); a.connect(out); o.start(t + .1); o.stop(t + 1.8) }
    setTimeout(() => Son.tambour(.95), 420)
  }
  const button = document.getElementById('son')
  const label = () => (button.textContent = Langue.T(Son.actif ? 'Couper le son' : 'Allumer le son')); Langue.quand(label)
  button.addEventListener('click', async () => {
    try { if (!ctx) boot(); await ctx.resume() } catch { button.textContent = Langue.T('Son indisponible'); return }
    Son.actif = !Son.actif; button.setAttribute('aria-pressed', Son.actif); label()
    const t = ctx.currentTime; for (const [g, v] of [[out.gain, .55], [level.gain, .75]]) { g.cancelScheduledValues(t); g.setValueAtTime(Son.actif && g === level.gain ? 0 : g.value, t); g.linearRampToValueAtTime(Son.actif ? v : 0, t + .8) }
    if (Son.actif) music.play().catch(() => {}); else setTimeout(() => Son.actif || music.pause(), 850)
  })
  document.addEventListener('visibilitychange', () => { if (ctx && Son.actif) { if (document.hidden) { music.pause(); ctx.suspend() } else { ctx.resume(); music.play().catch(() => {}) } } })
}
