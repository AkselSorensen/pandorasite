# Site de Kimetsu Pandora

Page 3D dont le défilement est la caméra : le torii face à la lune, le chemin de portes, le choix du camp, le sabre, l'escalier des grades, puis le lever du soleil.

Aucune étape de construction : tout est dans `site/`. Pour l'essayer : `python3 -m http.server -d site`, puis http://localhost:8000.

## Installer sur le VPS (Debian)

```bash
sudo apt update && sudo apt install -y caddy git
sudo git clone https://github.com/AkselSorensen/pandorasite /var/www/pandorasite
sudo cp /var/www/pandorasite/Caddyfile /etc/caddy/Caddyfile
sudo systemctl restart caddy
```

Caddy crée et renouvelle le certificat HTTPS tout seul. Pour un nom de domaine, remplacer l'adresse en première ligne du `Caddyfile` et dans les balises `og:` de `site/index.html`, puis refaire les deux dernières commandes.

## Mettre à jour

```bash
sudo git -C /var/www/pandorasite pull
```

## Les fichiers de `site/`

- `index.html` : la page et ses textes, avec le lien Discord à la fin. `style.css` : l'apparence.
- `page.js` : le défilement, le choix du camp, les noms des souffles et des grades.
- `monde.js` : la 3D (three.js 0.160.0, licence MIT dans `three.LICENSE.txt`), entièrement générée par le code.
- `scene.js` : le souffle qui jaillit quand on change de voie, et les pétales. `son.js` : le son, fabriqué en direct.
- `assets/nuit.webp` remplace la 3D quand WebGL n'est pas disponible.
- Polices : Shippori Mincho, Yuji Boku, Zen Kaku Gothic New (licence OFL).

Serveur de fans non officiel, non affilié aux ayants droit de Demon Slayer ni à nanos world.
