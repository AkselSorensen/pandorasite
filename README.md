# Site de Kimetsu Pandora

Page dont le défilement est la caméra : le sabre planté devant le village, le chemin de torii, les pouvoirs, les Piliers et les Lunes, comment monter de rang, les activités du serveur, puis le lever du soleil et comment jouer.

Aucune étape de construction : tout est dans `site/`. Pour l'essayer : `python3 -m http.server -d site`, puis http://localhost:8000.

## Installer sur le VPS (Debian)

```bash
sudo apt update && sudo apt install -y caddy git
sudo git clone https://github.com/AkselSorensen/pandorasite /var/www/pandorasite
sudo cp /var/www/pandorasite/Caddyfile /etc/caddy/Caddyfile
sudo systemctl restart caddy
```

Après une modification, augmenter le `?v=` des fichiers dans `site/index.html` : les visiteurs déjà venus reçoivent ainsi la nouvelle version.

Caddy crée et renouvelle le certificat HTTPS tout seul. Pour un nom de domaine, remplacer l'adresse en première ligne du `Caddyfile` et dans les balises `og:` de `site/index.html`, puis refaire les deux dernières commandes.

## Mettre à jour

```bash
sudo git -C /var/www/pandorasite pull
```

Si le `Caddyfile` a changé, refaire aussi les deux dernières commandes de l'installation.

## La boutique (`site/boutique/`)

Une page simple qui ne vend que des packs de crédits. Le moteur (compte, panier, Tebex, livraison en jeu) est dans le dossier `saas/` du dépôt du jeu ; Caddy lui passe tout ce qui n'est pas un fichier du site. Tant qu'il n'est pas installé ou relié à Tebex, la page affiche « La boutique ouvre bientôt » et rien ne s'achète.

- Les packs, leurs prix et leurs descriptions se gèrent chez Tebex, et ce que chacun donne en jeu dans le tableau de bord du moteur (`/connexion`). Le site doit s'y appeler « Kimetsu » (adresse `kimetsu`).
- Un pack à 0 € devient le pack gratuit : récupéré sans panier, une fois par joueur.
- Un pack de type abonnement a sa propre carte et se paie seul. Pour des crédits chaque jour, lui donner dans le tableau de bord l'action « Donner de la monnaie de caisses chaque jour ».
- La fidélité (−10 % dès 2 achats, jusqu'à −50 % dès 10) s'active dans le tableau de bord, page Tebex. Elle ne vaut pas pour les abonnements.
- `boutique/articles/` : les images, attribuées du pack le moins cher (`pack-1`) au plus cher (`pack-7`). `boutique/banniere.webp` est la bannière.
- Le nombre de crédits affiché en gros vient des actions du pack dans le tableau de bord ; le « +25 % de crédits » est calculé par rapport au plus petit pack. Le texte « Badge » d'un pack le met en avant.

## Le launcher (`site/launcher.json`)

Le launcher lit ce fichier : adresse du serveur de jeu (`server`, au format `adresse:port`), actus, liens et dernière version. Le modifier ici suffit, sans refaire le launcher.

## Les boutons « launcher » et « whitelist »

Leurs liens sont dans `LIENS`, en haut de `site/page.js`. Un lien vide affiche « bientôt » sur le bouton.

## Les fichiers de `site/`

- `index.html` : la page et ses textes, avec le lien Discord à la fin. `style.css` : l'apparence.
- `page.js` : le défilement, les pouvoirs (`POUVOIRS`), les grades et leur XP (`GRADES`, repris de `Shared/Ranks.lua` du jeu). Barre de navigation : `data-a="section:position"` dans `index.html`.
- `langues.js` : les traductions anglaise, allemande et espagnole. Après avoir changé un texte français, changer aussi sa ligne ici, sinon il reste en français. `?lang=en` force une langue.
- `monde.js` : la 3D (three.js 0.160.0, licence MIT dans `three.LICENSE.txt`), entièrement générée par le code.
- `scene.js` : les pétales. `son.js` : la musique et les bruitages. `assets/theme.mp3`, « La nuit tient », est un thème original écrit et synthétisé par `outils/theme.py` : le site peut l'utiliser librement.
- Blasons (`<symbol id="k-…">` en haut de `index.html`) : dessinés par `outils/kamon.py` (`pip install shapely opencv-python-headless`), qui écrit `kamon.svg`. La page les affiche en petit et `monde.js` les fait brûler dans la 3D.
- Cosmétiques et marché noir : sabres et masques en 3D, modelés dans `monde.js` (`mask()`, `skin()`).
- Activités, Piliers, Lunes et raretés : textes et chiffres dans `index.html`. S'ils changent dans le jeu, les changer ici aussi.
- `assets/nuit.webp` remplace la 3D quand WebGL n'est pas disponible.
- Polices : TeX Gyre Heros Bold pour les titres (licence GUST), Source Sans 3 pour les textes et Yuji Boku pour les kanji (licence OFL).
- `assets/village.webp` : le fond de la bannière du studio, sans le texte. C'est l'arrière-plan de l'ouverture, derrière le sabre et l'herbe en 3D.

Serveur de fans non officiel, non affilié aux ayants droit de Demon Slayer ni à nanos world.
