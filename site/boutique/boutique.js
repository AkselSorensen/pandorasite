{
  // Adresse de l'API de la boutique (moteur « saas » du projet), sur le même domaine. « kimetsu » est l'adresse choisie dans le tableau de bord.
  const API = '/api/store/kimetsu'

  // La boutique ne vend que des packs de crédits. Ceux-ci sont montrés tant qu'elle n'est pas ouverte : ni montant, ni prix, ni achat.
  // Dès que Tebex est relié, ses packs les remplacent, du moins cher au plus cher. Un pack à 0 € devient le pack gratuit (une fois par joueur).
  const APERCU = [['Pack gratuit', 'Pour goûter, une fois par joueur.', 'gratuit'], ['Abonnement', 'Des crédits versés chaque jour, même quand tu ne joues pas.', 'abonnement'], ['Petit pack', 'De quoi commencer.', 'pack-1'], ['Pack moyen', 'Pour ouvrir quelques caisses.', 'pack-2'], ['Grand pack', 'Pour voir venir.', 'pack-3'], ['Pack de légende', 'Le trésor complet.', 'pack-4']]

  const PALIERS = [[2, 10], [4, 20], [6, 30], [8, 40], [10, 50]] // affichés avant l'ouverture ; ensuite, l'API donne les vrais

  const T = Langue.T, $ = (id) => document.getElementById(id), root = document.documentElement
  const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e }
  const keep = (f) => { try { return f() } catch { return null } }
  let items = APERCU.map(([name, text, photo], i) => ({ id: -i - 1, name, text, photo, free: !i, sub: i === 1 })), open = false, player = null, claimed = [], loyalty = null, currency = 'EUR'
  let cart = keep(() => JSON.parse(localStorage.getItem('panier'))); if (!Array.isArray(cart)) cart = []
  const money = (cents) => new Intl.NumberFormat(Langue.code, { style: 'currency', currency }).format(cents / 100), find = (id) => items.find((p) => p.id === id), inCart = (p) => cart.find((c) => c.id === p.id)

  async function call(path = '', body) {
    const r = await fetch(API + path, { method: body ? 'POST' : 'GET', credentials: 'same-origin', headers: body ? { 'Content-Type': 'application/json' } : {}, body: body && JSON.stringify(body) }), data = await r.json().catch(() => null)
    if (!r.ok || !data) throw Object.assign(new Error(data?.message || 'La boutique ne répond pas. Réessaie dans un instant.'), { status: r.status }); return data
  }
  // les descriptions de Tebex peuvent contenir du HTML : on n'en garde que le texte
  const plain = (html) => new DOMParser().parseFromString(String(html || '').replace(/<(br|\/p|\/li)[^>]*>/gi, ' '), 'text/html').body.textContent.replace(/\s+/g, ' ').trim()
  // cinq images de pièces, réparties du plus petit pack au plus grand
  const sold = (list) => { const paid = list.filter((p) => p.price && p.type !== 'subscription').sort((a, b) => a.price - b.price); return [...list.filter((p) => !p.price && p.type !== 'subscription').map((p) => ({ ...p, free: true, photo: 'gratuit' })), ...list.filter((p) => p.type === 'subscription').map((p) => ({ ...p, sub: true, photo: 'abonnement' })), ...paid.map((p, i) => ({ ...p, photo: `pack-${paid.length < 2 ? 2 : 1 + Math.round(i / (paid.length - 1) * 3)}` }))].map((p) => ({ ...p, text: plain(p.text) })) }

  // ── Les packs ──
  const image = (p) => el('img', { src: p.image || `boutique/articles/${p.photo}.webp`, alt: '', width: 720, height: 720 })
  const off = () => loyalty?.percent || 0, cost = (p) => (p.sub ? p.price : Math.round(p.price * (100 - off()) / 100)) // la remise ne vaut que pour les packs ; Tebex l'applique vraiment au paiement
  const price = (p) => { const now = cost(p), was = now < p.price ? p.price : p.old_price; return el('span', { className: 'prix' }, ...(was > now ? [el('s', { textContent: money(was) })] : []), p.free ? T('Gratuit') : money(now)) }
  function card(p) {
    const taken = p.free && claimed.includes(p.id), got = !p.free && inCart(p) && p.one, label = p.free ? (taken ? 'Déjà récupéré' : 'Récupérer') : got ? 'Dans ton panier' : p.sub ? "M'abonner" : 'Ajouter'
    const buy = open ? [price(p), el('button', { type: 'button', className: 'bouton', textContent: T(label), ariaLabel: `${T(label)} : ${T(p.name)}`, disabled: taken || !!got, onclick: () => (p.free ? claim(p) : p.sub ? subscribe(p) : add(p)) })] : [...(p.free ? [price(p)] : []), el('span', { className: 'bientot', textContent: T('Bientôt') })]
    return el('article', { className: p.free || p.sub ? 'carte offert' : 'carte' }, el('div', { className: 'photo' }, image(p)), el('div', { className: 'infos' }, el('h2', { textContent: T(p.name) }), el('p', {}, T(p.text), ...(p.sub && open ? [el('small', { textContent: T('Renouvelé automatiquement, tu arrêtes quand tu veux.') })] : [])), el('div', { className: 'achat' }, ...buy)), ...(p.badge ? [el('span', { className: 'insigne', textContent: p.badge })] : []))
  }
  function ladder() {
    const steps = loyalty?.steps.map((s) => [s.purchases, s.percent]) || (open ? [] : PALIERS), n = loyalty?.purchases || 0, next = steps.find(([at]) => at > n), left = next && next[0] - n; $('fidelite').hidden = !steps.length
    $('f-etat').textContent = !player ? T('Chaque achat compte. La remise se fait toute seule.') : next ? `${T('Tes achats :')} ${n}. ${T(left > 1 ? 'Encore {n} achats avant' : 'Encore un achat avant').replace('{n}', left)} −${next[1]}\u00a0%.` : T('Tu as la remise maximale. Merci !')
    const max = steps.at(-1)?.[0] || 1, bar = $('f-barre'); bar.ariaValueMax = max; bar.ariaValueNow = Math.min(n, max)
    requestAnimationFrame(() => requestAnimationFrame(() => bar.parentElement.style.setProperty('--plein', Math.min(n / max, 1)))) // après l'affichage, pour que la barre se remplisse sous les yeux
    $('f-paliers').replaceChildren(...steps.map(([at, percent]) => { const li = el('li', { className: n >= at ? 'atteint' : next?.[0] === at ? 'suivant' : '' }, el('b', { textContent: `−${percent} %` }), el('span', {}, String(at), el('em', { textContent: T('{n} achats').replace('{n}', '') }))); li.style.setProperty('--x', at / max); return li }))
  }
  function draw() { ladder(); $('grille').replaceChildren(...items.map(card)); basket(); identity() }

  // Le pack gratuit ne passe ni par le panier ni par Tebex : l'API le livre tout de suite.
  async function claim(p) {
    if (!player) { wanted = p; return account() }
    try { await call('/claim', { id: p.id }); claimed.push(p.id); notice('Tes crédits gratuits arrivent en jeu dans quelques secondes.', true) } catch (e) { if (e.status === 401) { player = null; draw(); wanted = p; return account() } if (e.status === 409) claimed.push(p.id); notice(e.message) }
    draw(); $('annonce').scrollIntoView({ block: 'center', behavior: 'smooth' })
  }

  // Un abonnement se paie seul, sans passer par le panier.
  async function subscribe(p) {
    if (!player) { wanted = p; return account() }
    try { location.href = (await call('/checkout', { items: [{ id: p.id, qty: 1 }] })).url } catch (e) { if (e.status === 401) { player = null; draw(); wanted = p; return account() } notice(e.message); $('annonce').scrollIntoView({ block: 'center', behavior: 'smooth' }) }
  }

  // ── Panier ── gardé dans le navigateur ; les prix sont ceux de Tebex, revérifiés par l'API au paiement
  const save = () => { keep(() => localStorage.setItem('panier', JSON.stringify(cart))); draw() }
  function add(p) { const c = inCart(p); if (!c) cart.push({ id: p.id, qty: 1 }); else if (!p.one) c.qty = Math.min(99, c.qty + 1); save(); $('d-panier').open || $('d-panier').showModal() }
  function basket() {
    if (open) cart = cart.filter((c) => find(c.id)?.price && !find(c.id).sub); const rows = open ? cart : []
    $('nombre').textContent = rows.reduce((n, c) => n + c.qty, 0)
    $('lignes').replaceChildren(...(rows.length ? rows.map((c) => { const p = find(c.id), step = (n) => () => { c.qty += n; if (c.qty < 1) cart = cart.filter((x) => x !== c); save() }; return el('div', { className: 'ligne' }, image(p), el('strong', { textContent: T(p.name) }), el('span', { textContent: money(cost(p)) }), el('div', { className: 'quantite' }, el('button', { type: 'button', textContent: '−', ariaLabel: T('Retirer un'), onclick: step(-1) }), el('b', { textContent: c.qty }), el('button', { type: 'button', textContent: '+', ariaLabel: T('Ajouter un'), disabled: !!p.one, onclick: step(1) }))) }) : [el('p', { textContent: T(open ? 'Ton panier est vide.' : 'La boutique ouvre bientôt. Rejoins le Discord pour être prévenu.') })]))
    $('total').textContent = rows.length ? `${T('Total')} : ${money(rows.reduce((n, c) => n + cost(find(c.id)) * c.qty, 0))}${off() ? ` (−${off()} %)` : ''}` : ''; $('payer').hidden = !rows.length; $('payer').textContent = T(player ? 'Payer avec Tebex' : 'Me connecter pour payer')
  }
  $('payer').onclick = async () => {
    const say = $('d-panier').querySelector('.erreur'); say.textContent = ''; if (!player) { $('d-panier').close(); return account(true) }
    $('payer').disabled = true
    try { location.href = (await call('/checkout', { items: cart })).url } catch (e) { $('payer').disabled = false; if (e.status === 401) { player = null; $('d-panier').close(); draw(); account(true) } else say.textContent = T(e.message) }
  }

  // ── Connexion ── un code reçu en jeu avec !boutique, ou Steam
  let paying = false, wanted = null
  function identity(list) {
    $('compte').textContent = player ? player.name || T('Mon compte') : T('Me connecter'); $('t-compte').textContent = T(player ? 'Mon compte' : 'Me connecter')
    if (player) return $('identite').replaceChildren(el('p', { textContent: `${T('Connecté :')} ${player.name || player.steam_id}` }), el('h3', { textContent: T('Mes achats') }), list?.length ? el('ul', {}, ...list.map((g) => el('li', { textContent: g.name + (g.waiting ? ` (${T('arrive à ta prochaine connexion en jeu')})` : '') }))) : el('p', { textContent: T('Rien pour le moment.') }), el('button', { type: 'button', className: 'lien2', textContent: T('Me déconnecter'), onclick: async () => { await call('/logout', {}).catch(() => {}); player = null; $('d-compte').close(); draw() } }))
    if (!open) return $('identite').replaceChildren(el('p', { textContent: T('La boutique ouvre bientôt. Rejoins le Discord pour être prévenu.') }))
    const input = el('input', { id: 'code', name: 'code', inputMode: 'numeric', autocomplete: 'one-time-code', maxLength: 6, required: true, pattern: '[0-9]{6}' }), send = el('button', { className: 'bouton', textContent: T('Me connecter') })
    const form = el('form', { onsubmit: async (e) => { e.preventDefault(); const say = $('d-compte').querySelector('.erreur'); say.textContent = ''; send.disabled = true; try { await call('/login', { code: input.value }); await load(); $('d-compte').close(); if (wanted) { const p = find(wanted.id); wanted = null; if (p?.sub) await subscribe(p); else if (p && !claimed.includes(p.id)) await claim(p) } else if (paying) $('d-panier').showModal() } catch (x) { say.textContent = T(x.status === 400 ? 'Ce code est faux ou expiré. Écris !boutique en jeu pour en avoir un nouveau.' : x.message) } send.disabled = false } }, el('label', { htmlFor: 'code', textContent: T('Ton code à six chiffres') }), input, send)
    $('identite').replaceChildren(el('p', {}, T('En jeu, écris'), ' ', el('kbd', { textContent: '!boutique' }), ' ', T('dans le chat : tu reçois un code.')), form, el('a', { className: 'lien2', href: `${API}/auth/steam${paying ? '?next=panier' : ''}`, textContent: T('Ou passer par Steam') }))
  }
  async function account(pay = false) { paying = pay; if (pay) wanted = null; $('d-compte').querySelector('.erreur').textContent = ''; identity(); $('d-compte').showModal(); if (player) try { identity((await call('/account')).packages) } catch { /* la liste reste vide */ } }

  function notice(text, good) { const a = $('annonce'); a.hidden = !text; a.textContent = text ? T(text) : ''; a.className = good ? 'bien' : ''; a.dataset.fr = text || '' }
  const SOON = 'La boutique ouvre bientôt.'
  async function load() {
    try {
      const d = await call('?page='), c = d.catalog, list = c.demo ? [] : sold(c.categories.flatMap((g) => g.packages))
      player = d.player; claimed = d.claimed || []; loyalty = d.loyalty; open = list.length > 0; currency = c.currency || 'EUR'; if (open) items = list
    } catch { open = false }
    if (!open && !$('annonce').dataset.fr) notice(SOON); else if (open && $('annonce').dataset.fr === SOON) notice('')
    draw()
  }

  const shut = () => { root.classList.remove('menu'); $('ouvrir').setAttribute('aria-expanded', false); $('ouvrir').textContent = T('Menu') }
  $('ouvrir').onclick = () => { const o = root.classList.toggle('menu'); $('ouvrir').setAttribute('aria-expanded', o); $('ouvrir').textContent = T(o ? 'Fermer' : 'Menu') }
  $('compte').onclick = () => { shut(); account() }; $('panier').onclick = () => { shut(); $('d-panier').showModal() }
  for (const d of document.querySelectorAll('dialog')) d.onclick = (e) => { if (e.target === d) d.close() }
  addEventListener('keydown', (e) => { if (e.key === 'Escape') shut() })
  Langue.quand(() => { draw(); notice($('annonce').dataset.fr, $('annonce').className === 'bien'); shut() })

  // Retours de Tebex et de Steam (voir les redirections du Caddyfile)
  const q = new URLSearchParams(location.search)
  if (q.has('merci')) { cart = []; keep(() => localStorage.removeItem('panier')); notice('Merci ! Ton achat arrive en jeu dans quelques secondes.', true) }
  if (q.get('erreur') === 'steam') notice("Steam n'a pas pu te connecter. Réessaie, ou utilise le code reçu en jeu.")
  else if (q.has('erreur')) notice("Le paiement n'a pas pu commencer. Ton panier est toujours là, réessaie.")
  load().then(() => { if (q.has('panier')) $('d-panier').showModal(); if (q.has('compte')) account() })
  if (['merci', 'panier', 'compte', 'erreur'].some((k) => q.has(k))) history.replaceState(null, '', location.pathname)
}
