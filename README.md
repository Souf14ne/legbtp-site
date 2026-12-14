# Site web LEG BTP (v2)

Site du Laboratoire des Experts en Géotechnique, Bâtiments et Travaux Publics (LEG BTP), en français, anglais et arabe.
Contenu : la maquette v2 validée, mise en ligne telle quelle, avec les corrections prévues « à la mise en ligne ».

## Adresse de test
https://souf14ne.github.io/legbtp-site/ (non indexée par Google : balise `noindex`).

## Structure
- `src/template.html` : la page (toutes les rubriques), en français.
- `src/assets/app.js` : navigation, traductions EN/AR (dictionnaire `I18N`), formulaire de devis.
- `src/assets/site.css` : la charte (Corail LEG #EB7D70, Graphite, Nuit…).
- `src/data/site.json` : descriptions Google par page et par langue, textes par ville, messages du formulaire, bandeau de test.
- `build.py` : génère `dist/`, une page par rubrique et par langue (`/fr/`, `/en/zones/`, `/ar/contact/`…), plus `sitemap.xml`, `robots.txt`, `llms.txt`, icônes et images de partage.

## Construire
```bash
# test (GitHub Pages)
python3 build.py --env test --base /legbtp-site/ --url https://souf14ne.github.io/legbtp-site/ --form adresse@exemple.com
# définitif (legbtp.ma, plus tard, avec l'accord de LEG)
python3 build.py --env prod --base / --url https://legbtp.ma/ --form adresse@exemple.com
```
Aucune dépendance : Python 3 suffit. Le dossier `dist/` se dépose tel quel sur n'importe quel hébergement.

## Règle de traduction
Toute nouvelle phrase française doit exister en anglais et en arabe (dans `I18N` de `app.js` ou dans `site.json`).

## Formulaire
Les demandes sont envoyées par e-mail via FormSubmit (gratuit, sans serveur). Le destinataire se règle avec la variable `FORM_TO` du dépôt (Settings > Secrets and variables > Actions > Variables).
