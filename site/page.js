{
  // Noms repris du jeu : Packages/kimetsu-pandora/Shared/Classes.lua et Ranks.lua
  const VOIES = [
    ['eau', '水', "Souffle de l'Eau", 'Le souffle fluide', '#3aa5ee'], ['foudre', '雷', 'Souffle de la Foudre', "L'éclair divin", '#ffd020'], ['flammes', '炎', 'Souffle des Flammes', 'Le brasier inébranlable', '#ff6a1c'],
    ['vent', '風', 'Souffle du Vent', 'La tempête incisive', '#4fe0b4'], ['pierre', '岩', 'Souffle de la Pierre', 'Le roc impassible', '#c4ab92'], ['brume', '霞', 'Souffle de la Brume', 'Le voile mouvant', '#b9d2ea'],
    ['insecte', '蟲', "Souffle de l'Insecte", 'Le venin guérisseur', '#b46cff'], ['demon', '鬼', 'Technique de sang', 'Le prédateur de la nuit', '#ff1f3d'],
  ]
  const GRADES = {
    slayer: [['癸', 'Mizunoto'], ['壬', 'Mizunoe'], ['辛', 'Kanoto'], ['庚', 'Kanoe'], ['己', 'Tsuchinoto'], ['戊', 'Tsuchinoe'], ['丁', 'Hinoto'], ['丙', 'Hinoe'], ['乙', 'Kinoto'], ['甲', 'Kinoe'], ['柱', 'Hashira']],
    demon: [['鬼', 'Démon errant'], ['餓', 'Démon affamé'], ['狩', 'Démon chasseur'], ['殺', 'Démon tueur'], ['血', 'Démon sanguinaire'], ['精', "Démon d'élite"], ['下六', 'Lune Inférieure Six'], ['下四', 'Lune Inférieure Quatre'], ['下弐', 'Lune Inférieure Deux'], ['上六', 'Lune Supérieure Six'], ['上四', 'Lune Supérieure Quatre'], ['上弐', 'Lune Supérieure Deux'], ['上壱', 'Lune Supérieure Une']],
  }
  const FINS = { slayer: ['Tu as tenu la nuit', "Demain soir, tout recommence. Il manque quelqu'un dans les rangs."], demon: ['Le soleil se lève. Cours.', "Trouve l'ombre et attends. Demain soir, la nuit sera encore à toi."] }

  const $ = (id) => document.getElementById(id), calm = matchMedia('(prefers-reduced-motion: reduce)').matches, clamp = (x) => Math.max(0, Math.min(1, x))
  const again = (e) => { e.classList.remove('change'); void e.offsetWidth; e.classList.add('change') }
  const jump = (y) => { document.documentElement.style.scrollBehavior = 'auto'; scrollTo(0, y); document.documentElement.style.scrollBehavior = '' }
  let camp = 'slayer', order = VOIES, step = -1, way = ''

  function voie(v, hit) {
    if (v[0] === way) return
    way = v[0]; $('s-nom').textContent = v[2]; $('s-titre').textContent = v[3]; again($('s-nom')); document.documentElement.style.setProperty('--souffle', v[4]); Scene.voie(v[0]); Monde.teinte(v[4], hit)
    for (const b of $('s-choix').children) b.setAttribute('aria-pressed', b.dataset.id === way)
    if (hit) { Son.lame(); for (let i = 0; i < 9; i++) { const p = (k) => [.16 + .66 * k, .40 + Math.sin(k * 3.1) * .22]; setTimeout(() => Scene.trait(...p(i / 9), ...p((i + 1) / 9), .9), i * 24) } }
  }
  function choose(next, cut) {
    camp = next; step = -1; document.body.dataset.camp = camp; order = camp === 'demon' ? [VOIES[7], ...VOIES.slice(0, 7)] : VOIES
    for (const b of document.querySelectorAll('.moitie')) b.setAttribute('aria-pressed', !!cut && b.dataset.choix === camp)
    $('a-titre').textContent = FINS[camp][0]; $('a-texte').textContent = FINS[camp][1]; Monde.pret.then(() => Monde.grades(GRADES[camp].map((g) => g[0])))
    $('s-choix').replaceChildren(...order.map((v, i) => { const b = Object.assign(document.createElement('button'), { type: 'button', textContent: v[1], title: v[2], lang: 'ja' }); b.dataset.id = v[0]; b.setAttribute('aria-label', v[2]); b.onclick = () => { const s = $('souffle'); scrollTo(0, s.offsetTop + (s.offsetHeight - innerHeight) * (i + .5) / order.length) }; return b }))
    if (!cut) return voie(order[0], false)
    const e = $('entaille'); e.style.setProperty('--teinte', camp === 'demon' ? '#7c0a1a' : '#0c3a70'); e.style.setProperty('--angle', `${-Math.atan2(innerHeight * .32, innerWidth) * 57.3}deg`)
    for (const s of e.querySelectorAll('span')) s.textContent = camp === 'demon' ? '鬼' : '殺'
    e.classList.remove('va'); void e.offsetWidth; e.classList.add('va'); Son.lame()
    setTimeout(() => { way = ''; voie(order[0], true); jump($('souffle').offsetTop + 2) }, calm ? 0 : 300)
  }
  for (const b of document.querySelectorAll('.moitie')) { b.onclick = () => choose(b.dataset.choix, true); b.onpointerenter = () => Scene.voie(b.dataset.choix === 'demon' ? 'demon' : 'eau') }

  // ── Le défilement pousse la caméra et fait tourner l'horloge, de 18 h 40 à 6 h 12 ──
  const progress = (e) => { const r = e.getBoundingClientRect(); return clamp(-r.top / Math.max(1, r.height - innerHeight)) }, enter = (e) => clamp(1 - e.getBoundingClientRect().top / innerHeight)
  const jour = document.documentElement.classList
  const bell = (x, a, b) => clamp(Math.min(x - a, b - x) / ((b - a) * .28)), voices = document.querySelectorAll('.voix')
  let asked = false
  function read() {
    asked = false
    const walk = progress($('nuit')), climb = progress($('grades')), total = clamp(scrollY / (document.documentElement.scrollHeight - innerHeight)), to = Monde.vers
    to.porte = clamp(walk / .94); to.sortie = enter($('souffle')); to.sabre = progress($('souffle')); to.monte = enter($('grades')); to.gravir = climb; to.aube = enter($('aube')); to.lever = progress($('aube')); Scene.aube = clamp(to.aube * .4 + to.lever * .8); Scene.vent = total * 60; jour.toggle('jour', to.lever > .38)
    const out = clamp(walk / .13); $('titre').style.opacity = 1 - out; $('titre').style.transform = calm ? '' : `scale(${1 + out * .5})`; $('titre').style.transformOrigin = '0 60%'; $('titre').style.visibility = out === 1 ? 'hidden' : ''
    for (const v of voices) { const a = bell(walk, +v.dataset.de, +v.dataset.a), k = (walk - v.dataset.de) / (v.dataset.a - v.dataset.de); v.style.opacity = a; v.style.transform = calm ? '' : `scale(${.86 + clamp(k) * .3})` }
    const fork = clamp((walk - .92) / .05); $('camp').style.opacity = fork; $('camp').style.visibility = fork > .05 ? 'visible' : 'hidden'
    if (to.sabre > 0 && to.monte < 1) voie(order[Math.min(order.length - 1, Math.floor(to.sabre * order.length))], true)
    const minutes = Math.round(18 * 60 + 40 + total * 692) % 1440; $('heure').lastElementChild.textContent = `${Math.floor(minutes / 60)} h ${String(minutes % 60).padStart(2, '0')}`; $('heure').style.setProperty('--p', `${total * 100}%`)
    // mêmes repères que monde.js : un torii tous les 13,4 m, la caméra part de 5 m avant la première marche
    const list = GRADES[camp], z = 5 - climb * (13 * 13.4 + 6 - 8 + 5), at = Math.max(0, Math.min(list.length - 1, Math.floor((-z + 12) / 13.4 - .55)))
    $('g-nom').style.opacity = 1 - clamp((climb - .95) / .05)
    if (at !== step) { const first = step < 0; step = at; $('g-nom').textContent = list[at][1]; if (!first && climb > 0 && climb < 1) { again($('g-nom')); Son.tambour(.35 + at / list.length * .6) } }
  }
  const ask = () => { if (!asked) { asked = true; requestAnimationFrame(read) } }
  addEventListener('scroll', ask, { passive: true }); addEventListener('resize', ask)
  choose('slayer', false); read()
}
