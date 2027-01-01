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
- `content/blog/*.json` : les articles du blog (un fichier par article, champs fixes + blocs en FR/EN/AR).
- `src/blog/render.js` : le moteur qui met en page les articles ; le même sert au site et à l'aperçu de l'éditeur.
- `build.py` : génère `dist/`, une page par rubrique et par langue (`/fr/`, `/en/zones/`, `/ar/contact/`…), plus `sitemap.xml`, `robots.txt`, `llms.txt`, icônes et images de partage.

## Construire
```bash
# test (GitHub Pages)
python3 build.py --env test --base /legbtp-site/ --url https://souf14ne.github.io/legbtp-site/ --form adresse@exemple.com
# définitif (legbtp.ma, plus tard, avec l'accord de LEG)
python3 build.py --env prod --base / --url https://legbtp.ma/ --form adresse@exemple.com
```
Aucune dépendance à installer : Python 3 et Node.js suffisent. Le dossier `dist/` se dépose tel quel sur n'importe quel hébergement.

## v2 bis (habillage « Lithos »)
Même contenu, même formulaire, même blog et même éditeur que la v2 ; seul l'habillage change.
Adresse de test : https://souf14ne.github.io/legbtp-site/v2bis/
- `python3 build.py … --theme lithos` : ajoute `src/themes/lithos/` (theme.css, theme.js, traductions de theme.json) et remplace l'en-tête de l'accueil (entre `<!--HERO-->` et `<!--/HERO-->` dans template.html) par hero.html.
- hero.html est généré : modifier hero.tpl.html ou les dessins, puis `python3 src/themes/lithos/make_hero.py`.
- Tests : `npm run test:v2bis` (lancé aussi par `npm test` et par la CI).

## Règle de traduction
Toute nouvelle phrase française doit exister en anglais et en arabe (dans `I18N` de `app.js` ou dans `site.json`).

## Blog
Un article = un fichier `content/blog/<adresse>.json`. Il est publié dans chaque langue dont le titre est rempli (le français est obligatoire) à l'adresse `/fr/<adresse>/`.
Blocs disponibles : partie (titre + sommaire), sous-titre, paragraphe, liste, tableau (copié depuis Excel), image, encadré (conseil, attention, à retenir, note), étapes, cartes, barres, frise, citation, bouton d'appel.
Texte enrichi : `**gras**`, `*italique*`, `[lien](https://…)`. Les contrôles (`check`) bloquent la construction si un article est incomplet.

Éditeur : `/admin/` (Decap CMS). Les rédacteurs se connectent par e-mail + mot de passe grâce à DecapBridge (site `c0624f58-…`, option `--cms-bridge` de `build.py` ; vide = connexion GitHub). On les invite depuis le tableau de bord DecapBridge > Manage collaborators. DecapBridge écrit dans le dépôt avec un jeton GitHub limité à ce dépôt (Contents + Pull requests), qui expire le 14/12/2027 : le renouveler avant cette date. En local : `npx decap-server` puis `/admin/` sur localhost.

## Formulaire
Les demandes sont envoyées par e-mail via FormSubmit (gratuit, sans serveur). Le destinataire se règle avec la variable `FORM_TO` du dépôt (Settings > Secrets and variables > Actions > Variables).

### Fiche de satisfaction client
Page « Votre avis » : `/fr/votre-avis/` (et `/en/`, `/ar/`), ouverte depuis le pied de page et, plus tard, depuis l'e-mail de remise du rapport. Même envoi et même destinataire que le devis.
Pour remplir la référence du rapport à l'avance : `/fr/votre-avis/?dossier=2027-014`.
L'objet de l'e-mail commence par « À TRAITER » si la note est de 3 ou moins, si le rapport est arrivé en retard (« Non ») ou si le client demande un rappel.
Pas de lien Google sur la page de remerciement : la demande d'avis part dans un second e-mail, deux jours ouvrés plus tard, à tous les clients (voir le modèle d'e-mail du projet).
Textes dans `site.json` (`satisfaction`), questions dans `template.html`.

## Tests

Chaque modification envoyée sur `main` passe d'abord les tests. **Si un test échoue, le site n'est pas mis en ligne.**

| Niveau | Commande | Ce qui est vérifié |
|---|---|---|
| Unitaires | `npm run test:unit` | Générateur (pages, titres, liens de langue, sitemap, données Google) et règles du formulaire (téléphone, e-mail, nom) |
| Intégration | `npm run test:e2e` | Dans un vrai navigateur : chaque page dans les 3 langues (texte resté en français, débordement mobile, erreurs), navigation, menu mobile, changement de langue, formulaire (envoi simulé : succès, lent, échec) |
| Validation | `npm run test:validation` | HTML valide, 0 lien cassé, accessibilité WCAG 2.1 AA (axe-core) sur toutes les pages, mobile et ordinateur |

Installation : `npm ci` puis `npx playwright install chromium` (ou `CHROME_PATH=/chemin/vers/chrome`).

## Documents PDF (page Certifications)

- Mettre à jour : remplacer le PDF d'origine dans son dossier, puis `python3 tools/prepare_documents.py <dossier>` (ghostscript, qpdf, poppler-utils et Pillow requis), puis lancer les tests.
- Le script compresse chaque PDF (`src/assets/docs/`), crée une image par page pour la lecture à l'écran et écrit la liste dans `src/data/documents.json`.
