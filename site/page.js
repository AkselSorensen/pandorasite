{
  const T = Langue.T
  // Les liens des gros boutons. Un lien vide affiche « bientôt » sur son bouton.
  const LIENS = { launcher: '', whitelist: 'https://discord.gg/5MHdHw4g5U' }
  for (const e of document.querySelectorAll('[data-lien]')) { const url = LIENS[e.dataset.lien]; if (url) e.href = url; else { e.removeAttribute('href'); e.setAttribute('aria-disabled', 'true'); const add = () => (e.dataset.fr ??= 'Télécharger le launcher', e.textContent = `${T(e.dataset.fr)} ${T('(bientôt)')}`); add(); Langue.quand(add) } }

  // Repris du jeu : Packages/kimetsu-pandora/Shared/Classes.lua
  const POUVOIRS = [
    ['Eau', 'eau', "Souffle de l'Eau", "Polyvalent, corps à corps. L'idéal pour débuter.", '#3aa5ee'], ['Foudre', 'foudre', 'Souffle de la Foudre', "Fulgurant. Frappe avant qu'on t'ait vu venir.", '#ffd020'], ['Flammes', 'flammes', 'Souffle des Flammes', 'Puissant. Des coups larges et lourds.', '#ff6a1c'],
    ['Vent', 'vent', 'Souffle du Vent', 'Des rafales qui frappent tout autour de toi.', '#4fe0b4'], ['Pierre', 'pierre', 'Souffle de la Pierre', 'Une muraille. Tu encaisses tout.', '#c4ab92'], ['Brume', 'brume', 'Souffle de la Brume', "On croit te toucher, tu n'es déjà plus là.", '#b9d2ea'],
    ['Insecte', 'insecte', "Souffle de l'Insecte", 'Du venin pour les démons, des soins pour tes alliés.', '#b46cff'], ['Sang', 'sang', 'Pouvoir sanguinaire', 'Griffes, faux, éclipse : ton sang est ton arme.', '#ff1f3d'],
  ]
  // Shared/Ranks.lua : kanji, nom, XP, points de vie en plus
  const GRADES = [['癸', 'Mizunoto', 0, 0], ['壬', 'Mizunoe', 100, 20], ['辛', 'Kanoto', 250, 40], ['庚', 'Kanoe', 450, 60], ['己', 'Tsuchinoto', 700, 80], ['戊', 'Tsuchinoe', 1000, 100], ['丁', 'Hinoto', 1400, 130], ['丙', 'Hinoe', 1900, 160], ['乙', 'Kinoto', 2500, 190], ['甲', 'Kinoe', 3200, 220], ['柱', 'Hashira', 4500, 300]]

  const $ = (id) => document.getElementById(id), root = document.documentElement, calm = matchMedia('(prefers-reduced-motion: reduce)').matches, clamp = (x) => Math.max(0, Math.min(1, x))
  const again = (e) => { e.classList.remove('change'); void e.offsetWidth; e.classList.add('change') }
  const jump = (y) => { root.style.scrollBehavior = 'auto'; scrollTo(0, y); root.style.scrollBehavior = '' }
  const spot = (id, f) => { const s = $(id); return s.offsetTop + (s.offsetHeight - innerHeight) * f }
  let power = -1, grade = -1, heart = 0

  function show(i, loud) {
    if (i === power) return
    power = i; const [, , name, text, color] = POUVOIRS[i]; $('s-nom').textContent = T(name); $('s-titre').textContent = T(text); again($('s-nom')); root.style.setProperty('--souffle', color); Monde.teinte(color, loud); Monde.blason(i); Monde.vers.sang = i === 7 ? 1 : 0;
    [...$('s-choix').children].forEach((b, j) => b.setAttribute('aria-pressed', j === i)); if (loud) i === 7 ? Son.tambour(1) : Son.lame()
  }
  $('s-choix').append(...POUVOIRS.map(([short, crest, name], i) => { const b = Object.assign(document.createElement('button'), { type: 'button', innerHTML: `<svg class="kamon" aria-hidden="true"><use href="#k-${crest}"/></svg><span></span>` }); const label = () => { b.lastChild.textContent = T(short); b.setAttribute('aria-label', T(name)) }; label(); Langue.quand(label); b.onclick = () => scrollTo(0, spot('souffle', (i + .5) / POUVOIRS.length)); return b }))
  show(0)

  // ── La barre de navigation ── data-a="section:position" ; un fondu, puis la caméra est déjà arrivée
  const links = [...document.querySelectorAll('[data-a]')].filter((e) => e.dataset.a.includes(':')).map((e) => [e, ...e.dataset.a.split(':')])
  const shut = () => { root.classList.remove('menu'); $('ouvrir').setAttribute('aria-expanded', false); $('ouvrir').textContent = T('Menu'); $('serveur').parentNode.classList.remove('ouvert'); $('serveur').setAttribute('aria-expanded', false) }
  for (const [e, id, at] of links) e.onclick = (ev) => {
    ev.preventDefault(); shut(); e.blur(); $('serveur').parentNode.classList.add('clic'); $('fondu').classList.add('va')
    setTimeout(() => { jump(spot(id, +at)); read(); if (Monde.now) Object.assign(Monde.now, Monde.vers); setTimeout(() => $('fondu').classList.remove('va'), 90) }, calm ? 0 : 230)
  }
  $('ouvrir').onclick = () => { const open = root.classList.toggle('menu'); $('ouvrir').setAttribute('aria-expanded', open); $('ouvrir').textContent = T(open ? 'Fermer' : 'Menu') }
  $('serveur').parentNode.onpointerleave = () => $('serveur').parentNode.classList.remove('clic')
  $('serveur').onclick = () => $('serveur').setAttribute('aria-expanded', $('serveur').parentNode.classList.toggle('ouvert'))
  addEventListener('keydown', (e) => { if (e.key === 'Escape') shut() }); addEventListener('pointerdown', (e) => { if (!e.target.closest('header')) shut() })
  const mark = (e, on) => (on ? e.setAttribute('aria-current', 'true') : e.removeAttribute('aria-current'))

  // ── Le défilement pousse la caméra et fait tourner l'horloge, de 17 h 20 à 6 h 12 ──
  const progress = (e) => { const r = e.getBoundingClientRect(); return clamp(-r.top / Math.max(1, r.height - innerHeight)) }, enter = (e) => clamp(1 - e.getBoundingClientRect().top / innerHeight)
  const bell = (x, a, b, k) => clamp(Math.min(x - a, b - x) / ((b - a) * k)), timed = (q) => [...document.querySelectorAll(q)].map((v) => [v, v.closest('section'), +v.dataset.de, +v.dataset.a]), voices = timed('.voix'), panels = timed('.temps'), cards = [...document.querySelectorAll('.don')]
  const number = (n) => String(n).replace(/\B(?=(\d{3})+$)/g, { fr: '\u202f', en: ',', de: '.', es: '\u202f' }[Langue.code])
  // Mêmes repères que monde.js : quatorze torii, un tous les 17 m. Les cinq premiers pour les grades, les neuf autres pour les activités :
  // la caméra ralentit devant chaque blason, puis le traverse. Renvoie la position dans l'escalier, de 0 à 1.
  const STOP = 10.5, GOAL = -(14 * 17 + 6) + 8, ease = (x) => x * x * x * (x * (6 * x - 15) + 10), stop = (i) => -(6 + i) * 17 + STOP
  const stair = (climb, tour, dawn) => { const f = tour * 8, i = Math.min(7, Math.floor(f)), z = tour <= 0 ? 5 + (stop(0) - 5) * climb : dawn > 0 ? stop(8) + (GOAL - stop(8)) * dawn : stop(i) + (stop(i + 1) - stop(i)) * ease(f - i); return (5 - z) / (5 - GOAL) }
  let asked = false
  function read() {
    asked = false
    const walk = progress($('nuit')), climb = progress($('grades')), tour = progress($('contenu')), total = clamp(scrollY / (root.scrollHeight - innerHeight)), to = Monde.vers
    to.pre = clamp(walk / .30); to.porte = clamp((walk - .30) / .68); to.sortie = enter($('souffle')); to.sabre = progress($('souffle')); to.chute = enter($('abime')); to.abime = progress($('abime')); to.monte = enter($('grades')); to.aube = enter($('aube')); to.gravir = stair(climb, tour, to.aube); to.lever = progress($('aube'))
    Scene.aube = clamp(to.aube * .4 + to.lever * .8); Scene.vent = total * 60; root.classList.toggle('jour', to.lever > .38)
    const out = clamp((walk - .04) / .12); $('titre').style.opacity = 1 - out; $('titre').style.transform = calm ? '' : `scale(${1 + out * .5})`; $('titre').style.visibility = out === 1 ? 'hidden' : ''; $('defile').style.opacity = 1 - clamp(walk / .04); $('defile').style.visibility = walk > .04 ? 'hidden' : ''
    for (const [v, part, from, till] of voices) { const x = progress(part); v.style.opacity = bell(x, from, till, .28); v.style.transform = calm ? '' : `scale(${.86 + clamp((x - from) / (till - from)) * .3})` }
    for (const [v, part, from, till] of panels) { const x = progress(part), o = bell(x, from, till, .16); v.style.opacity = o; v.style.visibility = o ? 'visible' : 'hidden'; v.style.transform = calm ? '' : `translateY(${(1 - o) * (x < (from + till) / 2 ? 40 : -40)}px)`; v.style.setProperty('--k', clamp((x - from) / (till - from) * 2.2)) }
    if (to.sortie > .2 && to.chute < .1) show(Math.min(7, Math.floor(to.sabre * 8)), to.sortie === 1)

    // dans l'abîme, on entend un cœur
    const inside = to.chute > .5 && to.monte < .5, thump = () => { Son.tambour(.34); setTimeout(() => Son.tambour(.2), 230) }
    if (inside && !heart) { thump(); heart = setInterval(thump, 1250) } else if (!inside && heart) heart = clearInterval(heart) || 0

    // l'XP monte avec les marches : chaque grade prend la même part de l'escalier
    const f = clamp((climb - .10) / .78) * (GRADES.length - 1), g = Math.floor(f + 1e-6), a = GRADES[g], b = GRADES[g + 1] || a, xp = Math.round((a[2] + (b[2] - a[2]) * (f - g) - 4.9) / 10) * 10
    $('r-xp').textContent = `${number(xp)} XP`; $('r-arc').style.strokeDashoffset = 1 - f / (GRADES.length - 1)
    if (g !== grade) { $('r-kanji').textContent = a[0]; $('r-nom').textContent = a[1]; $('r-pv').textContent = a[3] ? `+${a[3]} ${T('points de vie')}` : T('Ton point de départ'); if (grade >= 0 && climb > 0 && climb < 1) { again($('r-kanji')); Son.tambour(.4 + g * .05) } grade = g }

    // chaque texte apparaît quand son blason est face à nous
    const at = tour * (cards.length - 1), near = clamp((enter($('contenu')) - .55) / .4) * (1 - clamp(to.aube * 2.4))
    cards.forEach((c, i) => { const o = clamp(1.75 - Math.abs(i - at) * 4.2) * near, d = Math.sign(i - at); c.style.opacity = o; c.style.visibility = o ? 'visible' : 'hidden'; c.style.transform = calm ? '' : `translateY(${(1 - Math.min(1, o)) * d * 34}px)` })

    const minutes = Math.round(17 * 60 + 20 + total * 772) % 1440; $('heure').lastElementChild.textContent = `${Math.floor(minutes / 60)}${Langue.code === 'fr' ? ' h ' : ':'}${String(minutes % 60).padStart(2, '0')}`; $('heure').style.setProperty('--p', `${total * 100}%`)
    const here = to.aube > .5 ? 'aube' : enter($('contenu')) > .5 ? 'contenu' : to.monte > .5 ? 'grades' : to.chute > .5 ? 'abime' : to.sortie > .5 ? 'souffle' : ''
    for (const [e, id, , sub = e.parentNode.id === 'activites'] of links) if (e.closest('#menu')) mark(e, id === here && (!sub || e === e.parentNode.children[Math.round(at)])); mark($('serveur'), here === 'contenu')
  }
  const ask = () => { if (!asked) { asked = true; requestAnimationFrame(read) } }
  Langue.quand(() => { const i = power; power = -1; show(i); grade = -1; read(); $('ouvrir').textContent = T(root.classList.contains('menu') ? 'Fermer' : 'Menu') })
  addEventListener('scroll', ask, { passive: true }); addEventListener('resize', ask)
  read()
}
