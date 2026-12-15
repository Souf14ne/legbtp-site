/* Éditeur du blog LEG BTP (Decap CMS).
   LEG remplit un formulaire : champs fixes + autant de blocs qu'il veut (parties, paragraphes, tableaux, images…).
   La mise en page est faite par le moteur du site (render.js) : l'aperçu montre l'article exactement comme il sera publié.
   Chaque article passe par « Brouillon » → « En relecture » → « Prêt », puis « Publier ». */
(function () {
  'use strict';
  var C = window.LEGCMS || {}, BASE = C.base || '/', ART = window.LEGART || {}, B = window.LEGBLOG;
  var L = { fr: 'Français', en: 'English', ar: 'العربية' };

  var str = function (name, label, o) { return Object.assign({ name: name, label: label, widget: 'string', required: false }, o || {}); };
  var txt = function (name, label, o) { return Object.assign({ name: name, label: label, widget: 'text', required: false }, o || {}); };
  var sel = function (name, label, options, o) { return Object.assign({ name: name, label: label, widget: 'select', options: options, required: false }, o || {}); };
  var RICH = 'Mise en forme : \\*\\*gras\\*\\*, \\*italique\\*, \\[texte du lien\\](https://adresse). Laissez une ligne vide pour changer de paragraphe.';
  var items = function (fields, label) { return { name: 'items', label: label || 'Éléments', widget: 'list', fields: fields, collapsed: false, required: false }; };
  var PAGES = (B.PAGES || ['contact']).map(function (p) {
    var n = { contact: 'Demande de devis (contact)', 'etudes-geotechniques': 'Études géotechniques', 'expertises-techniques': 'Expertises techniques',
      'controle-qualite': 'Contrôle qualité', 'etudes-geophysiques': 'Études géophysiques', certifications: 'Certifications', moyens: 'Moyens',
      references: 'Références', zones: "Zones d'intervention", presentation: 'Qui sommes-nous', blog: 'Blog', accueil: 'Accueil' }[p] || p;
    return { label: n, value: p };
  });
  var ICONS = Object.keys(ART.IC || {});

  /* les 15 blocs que l'on peut ajouter, déplacer et répéter à volonté */
  var BLOCKS = [
    { name: 'section', label: 'Partie (grand titre + entrée du sommaire)', widget: 'object', fields: [str('title', 'Titre de la partie', { required: true }), str('toc', 'Titre court dans le sommaire')] },
    { name: 'subtitle', label: 'Sous-titre', widget: 'object', fields: [str('title', 'Sous-titre', { required: true })] },
    { name: 'paragraph', label: 'Paragraphe', widget: 'object', fields: [txt('text', 'Texte', { required: true, hint: RICH })] },
    { name: 'list', label: 'Liste', widget: 'object', fields: [
      sel('style', 'Présentation', [{ label: 'Puces', value: 'puces' }, { label: 'Coches (cartes)', value: 'coches' }, { label: 'Numéros', value: 'numeros' }], { default: 'puces' }),
      { name: 'items', label: 'Lignes', widget: 'list', field: str('item', 'Ligne', { hint: RICH }) }] },
    { name: 'table', label: 'Tableau', widget: 'object', fields: [
      txt('data', 'Contenu du tableau', { required: true, hint: 'Copiez les cellules dans Excel ou Word et collez-les ici. La première ligne = titres des colonnes. Mettez un texte entre crochets [ ] pour en faire une pastille de couleur.' }),
      str('caption', 'Titre du tableau'),
      sel('pills', 'Couleur des pastilles', [{ label: 'Une seule couleur', value: 'simple' }, { label: 'Dégradé (du moins cher au plus cher)', value: 'degrade' }], { default: 'simple' }),
      { name: 'icons', label: 'Pictogramme devant chaque ligne (dans l\'ordre des lignes)', widget: 'list', required: false, field: sel('icon', 'Pictogramme', ICONS) }] },
    { name: 'image', label: 'Image', widget: 'object', fields: [
      { name: 'src', label: 'Image (JPG, PNG ou WebP, 1,5 Mo maximum)', widget: 'image', required: true, choose_url: false, media_library: { config: { max_file_size: 1572864 } } },
      str('alt', 'Description de l\'image (pour Google et les malvoyants)', { required: true }),
      str('caption', 'Légende sous l\'image'),
      sel('width', 'Largeur', [{ label: 'Normale', value: 'normale' }, { label: 'Large', value: 'large' }], { default: 'normale' })] },
    { name: 'box', label: 'Encadré (conseil, attention, à retenir, note)', widget: 'object', fields: [
      sel('kind', 'Type', [{ label: 'Conseil (vert)', value: 'conseil' }, { label: 'Attention (rouge)', value: 'attention' }, { label: 'À retenir (corail)', value: 'retenir' }, { label: 'Note (bleu)', value: 'note' }], { default: 'conseil' }),
      str('title', 'Titre (sinon le nom du type)'), txt('text', 'Texte', { required: true, hint: RICH })] },
    { name: 'steps', label: 'Étapes numérotées', widget: 'object', fields: [items([str('title', 'Titre de l\'étape'), txt('text', 'Texte')], 'Étapes')] },
    { name: 'cards', label: 'Cartes côte à côte', widget: 'object', fields: [items([str('title', 'Titre'), txt('text', 'Texte')], 'Cartes')] },
    { name: 'bars', label: 'Barres de comparaison', widget: 'object', fields: [str('title', 'Titre'), items([str('label', 'Libellé'), str('value', 'Valeur affichée'),
      { name: 'percent', label: 'Longueur de la barre (0 à 100)', widget: 'number', value_type: 'int', min: 0, max: 100, required: false }], 'Barres')] },
    { name: 'timeline', label: 'Frise (étapes dans le temps)', widget: 'object', fields: [items([str('label', 'Repère (ex. G1)'), str('title', 'Titre'), str('text', 'Texte')], 'Étapes de la frise')] },
    { name: 'quote', label: 'Citation', widget: 'object', fields: [txt('text', 'Citation', { required: true }), str('author', 'Auteur')] },
    { name: 'cta', label: 'Bouton d\'appel (bandeau corail)', widget: 'object', fields: [str('title', 'Titre'), str('text', 'Texte'), str('button', 'Texte du bouton'), sel('page', 'Le bouton mène à', PAGES, { default: 'contact' })] }
  ];

  function lang(l) {
    var fr = l === 'fr';
    return { name: l, label: L[l], widget: 'object', collapsed: !fr, required: fr,
      hint: fr ? 'Le français est obligatoire.' : 'Laissez le titre vide pour ne pas publier l\'article dans cette langue.', fields: [
      str('title', 'Titre de l\'article', { required: fr }),
      str('short', 'Titre court (fil d\'Ariane)'),
      txt('summary', 'Résumé pour la liste du blog (160 caractères maximum)', { pattern: ['^[\\s\\S]{0,160}$', '160 caractères maximum'] }),
      str('tag', 'Étiquette (ex. Guide 2026 · Budget)'),
      txt('lead', 'Chapeau sous le titre', { hint: RICH }),
      { name: 'essentiel', label: 'En bref : les points clés (encadré en haut)', label_singular: 'point clé', widget: 'list', required: false, field: str('point', 'Point clé', { hint: RICH }) },
      { name: 'blocks', label: 'Contenu de l\'article', label_singular: 'bloc', widget: 'list', types: BLOCKS, typeKey: 'type', required: false, collapsed: true,
        hint: 'Ajoutez les blocs dans l\'ordre de lecture. Faites-les glisser pour les déplacer.' },
      { name: 'faq', label: 'Questions fréquentes', label_singular: 'question', widget: 'list', required: false, collapsed: true, fields: [str('q', 'Question', { required: true }), txt('a', 'Réponse', { required: true, hint: RICH })] },
      str('seo_title', 'Titre pour Google (65 caractères maximum)', { pattern: ['^.{0,65}$', '65 caractères maximum'] }),
      txt('description', 'Description pour Google (160 caractères maximum, sinon le résumé)', { pattern: ['^[\\s\\S]{0,160}$', '160 caractères maximum'] }),
      str('cta_title', 'Bandeau final : titre'), str('cta_text', 'Bandeau final : texte'), str('cta_button', 'Bandeau final : texte du bouton'),
      str('author', 'Auteur'), str('bio', 'Présentation de l\'auteur'), str('sources', 'Sources')
    ] };
  }

  // DecapBridge : chaque enregistrement indique le nom du rédacteur dans l'historique du dépôt
  if (C.backend && C.backend.name === 'git-gateway') {
    var by = ' - {{author-name}} <{{author-login}}> via DecapBridge';
    C.backend.commit_messages = { create: 'Create {{collection}} “{{slug}}”' + by, update: 'Update {{collection}} “{{slug}}”' + by,
      delete: 'Delete {{collection}} “{{slug}}”' + by, uploadMedia: 'Upload “{{path}}”' + by, deleteMedia: 'Delete “{{path}}”' + by,
      openAuthoring: 'Message {{message}}' + by };
  }

  var config = {
    load_config_file: false,
    locale: 'fr',
    backend: C.backend || { name: 'github', repo: 'Souf14ne/legbtp-site', branch: 'main' },
    local_backend: true,
    // champs du profil DecapBridge (nom, e-mail, avatar du rédacteur)
    auth: { email_claim: 'email', first_name_claim: 'first_name', last_name_claim: 'last_name', avatar_url_claim: 'avatar_url' },
    publish_mode: 'editorial_workflow',
    site_url: C.site || '',
    display_url: C.site || '',
    logo_url: BASE + 'assets/icons/icon-192.png',
    media_folder: 'src/assets/img/blog',
    public_folder: '/assets/img/blog',
    collections: [{
      name: 'blog', label: 'Articles du blog', label_singular: 'article',
      folder: 'content/blog', extension: 'json', format: 'json', create: true, delete: true,
      slug: '{{fields.slug}}', identifier_field: 'slug', summary: '{{fr.title}}  ·  {{date}}',
      sortable_fields: ['date', 'slug'],
      preview_path: '{{fields.slug}}',
      fields: [
        str('slug', 'Adresse de l\'article (ex. essai-proctor-maroc)', { required: true, pattern: ['^[a-z0-9]+(-[a-z0-9]+)*$', 'Lettres minuscules sans accents, chiffres et tirets seulement'],
          hint: 'Elle apparaîtra dans le lien : legbtp.ma/fr/votre-adresse/. Ne la changez plus après publication.' }),
        { name: 'date', label: 'Date de publication', widget: 'datetime', default: '{{now}}', date_format: 'DD/MM/YYYY', time_format: false, format: 'YYYY-MM-DD', picker_utc: true },
        { name: 'updated', label: 'Date de mise à jour', widget: 'datetime', date_format: 'DD/MM/YYYY', time_format: false, format: 'YYYY-MM-DD', picker_utc: true, required: false, default: '' },
        { name: 'featured', label: 'Mettre à la une du blog', widget: 'boolean', default: false, required: false },
        { name: 'cover', label: 'Visuel de l\'article', widget: 'object', collapsed: true, required: false, fields: [
          sel('illustration', 'Illustration LEG (si pas de photo)', [{ label: 'Terrain et prix (DH)', value: '0' }, { label: 'Couches de sol (CBR)', value: '1' }, { label: 'Missions G1 à G5', value: '2' }], { default: '0' }),
          { name: 'image', label: 'Ou une photo (1200 × 630 conseillé)', widget: 'image', required: false, choose_url: false, media_library: { config: { max_file_size: 1572864 } } },
          { name: 'alt', label: 'Description de la photo', widget: 'object', required: false, collapsed: true, fields: [str('fr', 'Français'), str('en', 'English'), str('ar', 'العربية')] }] },
        sel('cta_page', 'Le bouton du bandeau final mène à (par défaut : demande de devis)', PAGES, { default: 'contact' }),
        lang('fr'), lang('en'), lang('ar')
      ]
    }]
  };

  /* Aperçu : le moteur du site, la feuille de style du site, chaque langue remplie, plus la vignette du blog */
  var url = function (v, l) { return BASE + l + '/' + (v === 'accueil' ? '' : v + '/'); };
  function deco(h) {
    return h.replace(/data-i="([a-z]+)"><\/span>/g, function (m, k) { return 'data-i="' + k + '">' + ((ART.IC || {})[k] || '') + '</span>'; })
      .replace(/data-av="1"><\/div>/g, 'data-av="1">' + (ART.av ? ART.av('#EB7D70', 'd') : '') + '</div>')
      .replace(/data-cv="(\d+)">/g, function (m, n) { return m + ((ART.CV || [])[+n] || ''); });
  }
  var Preview = window.createClass({
    render: function () {
      var h = window.h, art = this.props.entry.get('data').toJS(), gA = this.props.getAsset;
      var o = { base: BASE, url: url, images: function (s) { var a = gA(s); return a ? a.toString() : s; } };
      art.slug = art.slug || 'nouvel-article';
      var ls = B.langs(art), errs = B.check(art);
      if (!ls.length) return h('p', { style: { padding: '40px', font: '16px sans-serif' } }, 'Remplissez au moins le titre en français pour voir l\'aperçu.');
      var html = (errs.length ? '<div class="tbcl" style="margin:16px">À corriger avant publication : ' + errs.join(' · ') + '</div>' : '') +
        ls.map(function (l) {
          var page = B.render(art, l, o).html.replace('<section data-view="', '<section class="show" data-view="');
          return '<div lang="' + l + '" dir="' + (l === 'ar' ? 'rtl' : 'ltr') + '" class="pvl"><div class="pvbar">Aperçu · ' + L[l] + '</div>' + page +
            '<div class="band"><div class="wrap"><p class="pvlab">Vignette dans la liste du blog</p><div class="posts">' + B.card(art, l, o, false) + '</div></div></div></div>';
        }).join('');
      return h('div', { dangerouslySetInnerHTML: { __html: deco(html) } });
    }
  });

  window.CMS.registerPreviewStyle(BASE + 'assets/site.css');
  window.CMS.registerPreviewStyle('https://fonts.googleapis.com/css2?family=Archivo:wght@500;700;800&family=Inter:wght@400;500;600&family=Cairo:wght@600;700;800&family=IBM+Plex+Sans+Arabic:wght@400;500;600;700&display=swap');
  window.CMS.registerPreviewStyle('.pvbar{position:sticky;top:0;z-index:5;background:#1B1D20;color:#fff;font:700 13px Inter,sans-serif;letter-spacing:.04em;text-transform:uppercase;padding:8px 16px}.pvl+.pvl{border-top:6px solid #EB7D70}.pvlab{font:600 13px Inter,sans-serif;color:#54585C;margin:0 0 -14px}.pvl .posts{max-width:380px}', { raw: true });
  window.CMS.registerPreviewTemplate('blog', Preview);
  window.CMS.init({ config: config });
  window.LEGCMS_CONFIG = config;
})();
