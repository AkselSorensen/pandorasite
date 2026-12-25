{
  // Les liens des gros boutons. Un lien vide affiche « bientôt » sur son bouton.
  const LIENS = { launcher: '', whitelist: 'https://discord.gg/5MHdHw4g5U' }
  for (const e of document.querySelectorAll('[data-lien]')) { const url = LIENS[e.dataset.lien]; if (url) e.href = url; else { e.removeAttribute('href'); e.setAttribute('aria-disabled', 'true'); e.textContent += ' (bientôt)' } }

  // Noms repris du jeu : Packages/kimetsu-pandora/Shared/Classes.lua
  const VOIES = [
    ['eau', '水', "Souffle de l'Eau", 'Le souffle fluide', '#3aa5ee'], ['foudre', '雷', 'Souffle de la Foudre', "L'éclair divin", '#ffd020'], ['flammes', '炎', 'Souffle des Flammes', 'Le brasier inébranlable', '#ff6a1c'],
    ['vent', '風', 'Souffle du Vent', 'La tempête incisive', '#4fe0b4'], ['pierre', '岩', 'Souffle de la Pierre', 'Le roc impassible', '#c4ab92'], ['brume', '霞', 'Souffle de la Brume', 'Le voile mouvant', '#b9d2ea'],
    ['insecte', '蟲', "Souffle de l'Insecte", 'Le venin guérisseur', '#b46cff'],
  ]
  // Shared/Classes.lua, camp des démons
  const POUVOIRS = [
    ['血', 'Lacération carmin', 'Tes griffes laissent cinq traînées de sang qui tranchent à distance.'], ['鎌', 'Fauchage sanglant', 'Ton sang se change en faux et moissonne tout autour de toi.'],
    ['癒', 'Chant du gouffre', "Un chant monte de l'abîme et referme tes blessures."], ['蝕', 'Éclipse rouge', "Tu t'élances, tu retombes, et le ciel éclate en pluie de sang."],
  ]
  const FINS = { slayer: ['Tu as tenu la nuit', "Demain soir, tout recommence. Il manque quelqu'un dans les rangs."], demon: ['Le soleil se lève. Cours.', "Trouve l'ombre et attends. Demain soir, la nuit sera encore à toi."] }

  const $ = (id) => document.getElementById(id), calm = matchMedia('(prefers-reduced-motion: reduce)').matches, clamp = (x) => Math.max(0, Math.min(1, x))
  const again = (e) => { e.classList.remove('change'); void e.offsetWidth; e.classList.add('change') }
  const jump = (y) => { document.documentElement.style.scrollBehavior = 'auto'; scrollTo(0, y); document.documentElement.style.scrollBehavior = '' }
  let step = -1, way = '', heart = 0, power = -1

  function voie(v, hit) {
    if (v[0] === way) return
    way = v[0]; $('s-nom').textContent = v[2]; $('s-titre').textContent = v[3]; again($('s-nom')); document.documentElement.style.setProperty('--souffle', v[4]); Monde.teinte(v[4], hit)
    for (const b of $('s-choix').children) b.setAttribute('aria-pressed', b.dataset.id === way)
    if (hit) Son.lame()
  }
  $('s-choix').append(...VOIES.map((v, i) => {
    const b = Object.assign(document.createElement('button'), { type: 'button', innerHTML: `<span lang="ja" aria-hidden="true">${v[1]}</span>${v[2].replace(/^Souffle (des |du |de la |de l')/, '')}` }); b.dataset.id = v[0]
    b.onclick = () => { const s = $('souffle'); scrollTo(0, s.offsetTop + (s.offsetHeight - innerHeight) * (i + .5) / VOIES.length) }; return b
  }))

  const art = (i, loud) => { if (i === power) return; power = i; const [, name, text] = POUVOIRS[i]; $('d-nom').textContent = name; $('d-texte').textContent = text; again($('d-nom')); [...$('d-choix').children].forEach((b, j) => b.setAttribute('aria-pressed', j === i)); if (loud) Son.tambour(.8) }
  $('d-choix').append(...POUVOIRS.map(([k, name], i) => { const b = Object.assign(document.createElement('button'), { type: 'button', innerHTML: `<span lang="ja" aria-hidden="true">${k}</span>${name.split(' ')[0]}` }); b.setAttribute('aria-label', name); b.onclick = () => { const s = $('abime'); scrollTo(0, s.offsetTop + (s.offsetHeight - innerHeight) * (Monde.zone.debut + Monde.zone.pas * (i + .5))) }; return b }))
  art(0)

  // Le camp change la fin de la page, le kanji de la première porte et l'endroit où l'on atterrit : le sabre ou l'abîme.
  function choose(camp, cut) {
    const demon = camp === 'demon'; document.body.dataset.camp = camp
    for (const b of document.querySelectorAll('.moitie')) b.setAttribute('aria-pressed', !!cut && b.dataset.choix === camp)
    $('a-titre').textContent = FINS[camp][0]; $('a-texte').textContent = FINS[camp][1]; Monde.pret.then(() => Monde.camp(demon ? '鬼' : '柱'))
    if (!cut) return voie(VOIES[0], false)
    const e = $('entaille'); e.style.setProperty('--teinte', demon ? '#7c0a1a' : '#0c3a70'); e.style.setProperty('--angle', `${-Math.atan2(innerHeight * .32, innerWidth) * 57.3}deg`)
    for (const s of e.querySelectorAll('span')) s.textContent = demon ? '鬼' : '殺'
    e.classList.remove('va'); void e.offsetWidth; e.classList.add('va'); e.classList.toggle('griffes', demon); demon ? Son.tambour(1) : Son.lame()
    setTimeout(() => { if (demon) jump($('abime').offsetTop + innerHeight * .45); else { way = ''; voie(VOIES[0], true); jump($('souffle').offsetTop + 2) } read(); if (Monde.now) Object.assign(Monde.now, Monde.vers) }, calm ? 0 : 300)
  }
  for (const b of document.querySelectorAll('.moitie')) b.onclick = () => choose(b.dataset.choix, true)

  // ── La barre de navigation ── data-a="section:position" ; un fondu, puis la caméra est déjà arrivée
  const root = document.documentElement, links = [...document.querySelectorAll('[data-a]')].map((e) => [e, ...e.dataset.a.split(':')])
  const shut = () => { root.classList.remove('menu'); $('ouvrir').setAttribute('aria-expanded', false); $('ouvrir').textContent = 'Menu'; $('serveur').parentNode.classList.remove('ouvert'); $('serveur').setAttribute('aria-expanded', false) }
  for (const [e, id, at] of links) e.onclick = (ev) => {
    ev.preventDefault(); shut(); e.blur(); $('serveur').parentNode.classList.add('clic'); $('fondu').classList.add('va')
    setTimeout(() => { const s = $(id); jump(s.offsetTop + (s.offsetHeight - innerHeight) * at); read(); if (Monde.now) Object.assign(Monde.now, Monde.vers); setTimeout(() => $('fondu').classList.remove('va'), 90) }, calm ? 0 : 230)
  }
  $('ouvrir').onclick = () => { const open = root.classList.toggle('menu'); $('ouvrir').setAttribute('aria-expanded', open); $('ouvrir').textContent = open ? 'Fermer' : 'Menu' }
  $('serveur').parentNode.onpointerleave = () => $('serveur').parentNode.classList.remove('clic')
  $('serveur').onclick = () => $('serveur').setAttribute('aria-expanded', $('serveur').parentNode.classList.toggle('ouvert'))
  addEventListener('keydown', (e) => { if (e.key === 'Escape') shut() }); addEventListener('pointerdown', (e) => { if (!e.target.closest('header')) shut() })
  const mark = (e, on) => (on ? e.setAttribute('aria-current', 'true') : e.removeAttribute('aria-current'))

  // ── Le défilement pousse la caméra et fait tourner l'horloge, de 18 h 40 à 6 h 12 ──
  const progress = (e) => { const r = e.getBoundingClientRect(); return clamp(-r.top / Math.max(1, r.height - innerHeight)) }, enter = (e) => clamp(1 - e.getBoundingClientRect().top / innerHeight)
  const jour = document.documentElement.classList, doors = document.querySelectorAll('.porte')
  const bell = (x, a, b) => clamp(Math.min(x - a, b - x) / ((b - a) * .28)), voices = [...document.querySelectorAll('.voix')].map((v) => [v, v.closest('section'), +v.dataset.de, +v.dataset.a])
  let asked = false
  function read() {
    asked = false
    const walk = progress($('nuit')), climb = progress($('grades')), total = clamp(scrollY / (document.documentElement.scrollHeight - innerHeight)), to = Monde.vers
    to.porte = clamp(walk / .94); to.sortie = enter($('souffle')); to.sabre = progress($('souffle')); to.chute = enter($('abime')); to.abime = progress($('abime')); to.monte = enter($('grades')); to.gravir = climb; to.aube = enter($('aube')); to.lever = progress($('aube'))
    Scene.aube = clamp(to.aube * .4 + to.lever * .8); Scene.vent = total * 60; jour.toggle('jour', to.lever > .38)
    const out = clamp(walk / .13); $('titre').style.opacity = 1 - out; $('titre').style.transform = calm ? '' : `scale(${1 + out * .5})`; $('titre').style.transformOrigin = '0 60%'; $('titre').style.visibility = out === 1 ? 'hidden' : ''; $('defile').style.opacity = 1 - clamp(walk / .04); $('defile').style.visibility = walk > .04 ? 'hidden' : ''
    for (const [v, part, from, till] of voices) { const x = progress(part); v.style.opacity = bell(x, from, till); v.style.transform = calm ? '' : `scale(${.86 + clamp((x - from) / (till - from)) * .3})` }
    const fork = clamp((walk - .92) / .05); $('camp').style.opacity = fork; $('camp').style.visibility = fork > .05 ? 'visible' : 'hidden'
    if (to.sabre > 0 && to.chute < .1) voie(VOIES[Math.min(VOIES.length - 1, Math.floor(to.sabre * VOIES.length))], true)
    const blood = (to.abime - Monde.zone.debut) / Monde.zone.pas, seen = clamp(Math.min(blood * 6, (4 - blood) * 6)); $('pouvoirs').style.opacity = seen; $('pouvoirs').style.visibility = seen ? 'visible' : 'hidden'; if (blood >= 0 && blood < 4) art(Math.floor(blood), to.chute === 1)
    // dans l'abîme, on entend un cœur
    const inside = to.chute > .5 && to.monte < .5, thump = () => { Son.tambour(.34); setTimeout(() => Son.tambour(.2), 230) }
    if (inside && !heart) { thump(); heart = setInterval(thump, 1250) } else if (!inside && heart) heart = clearInterval(heart) || 0
    const minutes = Math.round(18 * 60 + 40 + total * 692) % 1440; $('heure').lastElementChild.textContent = `${Math.floor(minutes / 60)} h ${String(minutes % 60).padStart(2, '0')}`; $('heure').style.setProperty('--p', `${total * 100}%`)
    // mêmes repères que monde.js : sept torii, un tous les 17 m ; un texte vit de l'approche du torii jusqu'à son passage
    const z = 5 - climb * (7 * 17 + 6 - 8 + 5), at = Math.max(0, Math.min(6, Math.floor((3 - z) / 17)))
    doors.forEach((e, i) => { const d = z + (i + 1) * 17, o = i === at ? clamp(Math.min((23 - d) / 4, (d - 2.2) / 3)) : 0; e.style.opacity = o; e.style.visibility = o ? 'visible' : 'hidden'; e.style.transform = calm ? '' : `translateY(${clamp((d - 14) / 8) * 26}px)` })
    const here = to.aube > .5 ? 'aube' : to.monte > .5 ? 'grades' : to.chute > .5 ? 'abime' : to.sortie > .5 ? 'souffle' : walk > .9 ? 'nuit' : ''
    for (const [e, id, , sub = e.parentNode.id === 'activites'] of links) if (e.closest('#menu')) mark(e, id === here && (!sub || e === e.parentNode.children[at])); mark($('serveur'), here === 'grades')
    if (at !== step) { if (step >= 0 && climb > 0 && climb < 1) Son.tambour(.7); step = at }
  }
  const ask = () => { if (!asked) { asked = true; requestAnimationFrame(read) } }
  addEventListener('scroll', ask, { passive: true }); addEventListener('resize', ask)
  choose('slayer', false); read()
}
