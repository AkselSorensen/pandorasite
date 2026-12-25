// Tout le son est fabriqué ici : vent, koto (corde pincée simulée), tambour, lame. Rien ne joue sans un clic.
{
  let ctx, out, wind, timer
  const Son = window.Son = { actif: false, tambour() {}, lame() {} }
  const SCALE = [146.83, 155.56, 196, 220, 233.08, 293.66, 311.13, 392] // gamme in-sen, sur ré
  function boot() {
    ctx = new (window.AudioContext || window.webkitAudioContext)(); out = ctx.createGain(); out.gain.value = 0
    const hall = ctx.createConvolver(), n = ctx.sampleRate * 3.2, b = ctx.createBuffer(2, n, ctx.sampleRate)
    for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3.4 }
    hall.buffer = b; const wet = ctx.createGain(); wet.gain.value = .32; out.connect(ctx.destination); out.connect(hall); hall.connect(wet); wet.connect(ctx.destination)
    const w = ctx.createBufferSource(); w.buffer = noise(6); w.loop = true; const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 340; f.Q.value = .7; wind = ctx.createGain(); wind.gain.value = .10; w.connect(f); f.connect(wind); wind.connect(out); w.start()
    const slow = ctx.createOscillator(), depth = ctx.createGain(); slow.frequency.value = .07; depth.gain.value = 190; slow.connect(depth); depth.connect(f.frequency); slow.start()
  }
  function noise(s) { const b = ctx.createBuffer(1, ctx.sampleRate * s, ctx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return b }
  function koto(freq, vol = .2) {
    const sr = ctx.sampleRate, n = Math.round(sr * 2.6), b = ctx.createBuffer(1, n, sr), d = b.getChannelData(0), k = Math.round(sr / freq), ring = Float32Array.from({ length: k }, () => Math.random() * 2 - 1)
    for (let i = 0; i < n; i++) { const j = i % k; d[i] = ring[j]; ring[j] = (ring[j] + ring[(j + 1) % k]) * .4982 }
    const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = b; g.gain.value = vol; s.connect(g); g.connect(out); s.start()
  }
  function play() { if (!Son.actif) return; const i = Math.floor(Math.random() * SCALE.length); koto(SCALE[i]); if (Math.random() < .4) setTimeout(() => Son.actif && koto(SCALE[(i + 2) % SCALE.length], .13), 260); timer = setTimeout(play, 1700 + Math.random() * 3400) }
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
  button.addEventListener('click', async () => {
    try { if (!ctx) boot(); await ctx.resume() } catch { button.textContent = 'Son indisponible'; return }
    Son.actif = !Son.actif; button.setAttribute('aria-pressed', Son.actif); button.textContent = Son.actif ? 'Couper le son' : 'Allumer le son'
    out.gain.linearRampToValueAtTime(Son.actif ? .9 : 0, ctx.currentTime + .6); clearTimeout(timer); if (Son.actif) { Son.tambour(); timer = setTimeout(play, 900) }
  })
  document.addEventListener('visibilitychange', () => { if (ctx && Son.actif) document.hidden ? ctx.suspend() : ctx.resume() })
}
