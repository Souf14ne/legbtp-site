/* Moteur des articles du blog LEG BTP.
   Un seul moteur pour deux usages :
   - le site : build.py l'appelle (node src/blog/render.js) pour fabriquer chaque page d'article ;
   - l'éditeur : l'aperçu de l'administration (/admin/) l'utilise pour montrer l'article tel qu'il sera publié.
   Aucune dépendance. Entrée : un article (content/blog/<adresse>.json). Sortie : le HTML de la section. */
(function (root) {
  'use strict';

  var UI = {
    fr: { home: 'Accueil', blog: 'Blog', toc: 'Sommaire', tldr: 'En bref', faq: 'Questions fréquentes', pub: 'Publié le', upd: 'Mis à jour le',
          min: '{n} min de lecture', cta_t: 'Un devis précis pour votre projet', cta_s: "Envoyez l'adresse du terrain et le nombre de niveaux.", cta_b: 'Demander un devis',
          author: 'Direction technique, LEG BTP', bio: 'Laboratoire géotechnique accrédité NM ISO/CEI 17025 et qualifié LAB/29.', sources: 'Sources :',
          box: { conseil: 'Conseil', attention: 'Attention', retenir: 'À retenir', note: 'Note' } },
    en: { home: 'Home', blog: 'Blog', toc: 'Contents', tldr: 'In short', faq: 'Frequently asked questions', pub: 'Published on', upd: 'Updated on',
          min: '{n} min read', cta_t: 'A precise quote for your project', cta_s: 'Send us the site address and the number of floors.', cta_b: 'Request a quote',
          author: 'Technical management, LEG BTP', bio: 'NM ISO/IEC 17025 accredited and LAB/29 qualified geotechnical laboratory.', sources: 'Sources:',
          box: { conseil: 'Tip', attention: 'Warning', retenir: 'Key point', note: 'Note' } },
    ar: { home: 'الرئيسية', blog: 'المدونة', toc: 'المحتويات', tldr: 'باختصار', faq: 'أسئلة شائعة', pub: 'نُشر في', upd: 'حُيّن في',
          min: 'قراءة في {n} دقائق', cta_t: 'عرض سعر دقيق لمشروعك', cta_s: 'أرسل لنا عنوان الأرض وعدد الطوابق.', cta_b: 'اطلب عرض سعر',
          author: 'الإدارة التقنية، LEG BTP', bio: 'مختبر جيوتقني معتمد وفق NM ISO/CEI 17025 ومؤهل LAB/29.', sources: 'المصادر:',
          box: { conseil: 'نصيحة', attention: 'تنبيه', retenir: 'للتذكر', note: 'ملاحظة' } }
  };
  var MONTHS = {
    fr: ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'],
    en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
    ar: ['يناير', 'فبراير', 'مارس', 'أبريل', 'ماي', 'يونيو', 'يوليوز', 'غشت', 'شتنبر', 'أكتوبر', 'نونبر', 'دجنبر']
  };

  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  /* Texte enrichi simple : **gras**, *italique*, [lien](adresse). Tout le reste est échappé. */
  var BASE = '/';
  function inline(s) {
    var out = esc(s).replace(/\r/g, '');
    out = out.replace(/\[([^\]]+)\]\(((?:https?:\/\/|mailto:|tel:|\/|#)[^\s)]*)\)/g, function (m, t, u) {
      var ext = /^https?:/.test(u) && !/legbtp\.ma/.test(u);
      if (u.charAt(0) === '/' && BASE !== '/') u = BASE + u.slice(1);
      return '<a href="' + u + '"' + (ext ? ' target="_blank" rel="noopener"' : '') + '>' + t + '</a>';
    });
    out = out.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/(^|[^*])\*([^*\s][^*]*?)\*(?!\*)/g, '$1<em>$2</em>');
    return out.replace(/\n/g, ' ');
  }
  function paras(s, cls) {
    return String(s || '').split(/\n\s*\n/).map(function (p) { return p.trim(); }).filter(Boolean)
      .map(function (p) { return '<p' + (cls ? ' class="' + cls + '"' : '') + '>' + inline(p) + '</p>'; }).join('');
  }
  /* pages du site vers lesquelles un bouton d'appel peut mener (devis par défaut) */
  var PAGES = ['contact', 'etudes-geotechniques', 'expertises-techniques', 'controle-qualite', 'etudes-geophysiques', 'certifications', 'moyens', 'references', 'zones', 'presentation', 'blog', 'accueil'];
  function page(p) { return PAGES.indexOf(p) >= 0 ? p : 'contact'; }
  function fmtDate(d, l) {
    if (!d) return '';
    var m = String(d).match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (!m) return esc(d);
    return (+m[3]) + ' ' + MONTHS[l][+m[2] - 1] + ' ' + m[1];
  }
  /* Tableau collé depuis Excel ou Word : une ligne par rangée, colonnes séparées par des tabulations
     (ou par « | » si on l'écrit à la main). La première ligne contient les titres des colonnes. */
  function parseTable(txt) {
    var rows = String(txt || '').replace(/\r/g, '').split('\n').map(function (r) { return r.replace(/\s+$/, ''); }).filter(function (r) { return r.trim(); });
    var sep = rows.some(function (r) { return r.indexOf('\t') >= 0; }) ? '\t' : '|';
    return rows.map(function (r) {
      var c = r.split(sep).map(function (x) { return x.trim(); });
      if (sep === '|') { if (c[0] === '') c.shift(); if (c[c.length - 1] === '') c.pop(); }
      return c;
    });
  }
  function cell(txt, pills, row) {
    // [texte] = pastille ; en mode « dégradé », la couleur suit le rang de la ligne (prix croissants)
    return inline(txt).replace(/\[([^\]]+)\]/g, function (m, t) {
      var cls = 'm';
      if (pills === 'degrade') cls = /\d/.test(t) ? 'b' + Math.min(3, row + 1) : 'b0';
      return '<span class="bud ' + cls + '">' + t + '</span>';
    });
  }
  /* art : l'article complet (toutes langues) ; l : 'fr' | 'en' | 'ar' ; o : { url(view, lang), images } */
  function render(art, l, o) {
    o = o || {};
    BASE = o.base || '/';
    var u = UI[l], a = art[l] || {}, slug = art.slug;
    var url = o.url || function (v, x) { return '/' + x + '/' + (v === 'accueil' ? '' : v + '/'); };
    var self = url(slug, l);
    var toc = [], body = [], n = 0, faqLd = [];
    var img = o.images || function (src) { return src; };

    if (art.cover && art.cover.image) {
      body.push('<figure class="cover"><img src="' + esc(img(art.cover.image)) + '" alt="' + esc((art.cover.alt || {})[l] || a.title) + '" width="1200" height="630" loading="eager"></figure>');
    }
    if ((a.essentiel || []).length) {
      body.push('<div class="tldr"><b>' + u.tldr + '</b><ul>' + a.essentiel.map(function (x) { return '<li>' + inline(x) + '</li>'; }).join('') + '</ul></div>');
    }
    (a.blocks || []).forEach(function (b) {
      switch (b.type) {
        case 'section':
          n++; toc.push('<a href="' + self + '" data-to="s' + n + '">' + inline(b.toc || b.title) + '</a>');
          body.push('<h2 id="s' + n + '">' + inline(b.title) + '</h2>'); break;
        case 'subtitle': body.push('<h3>' + inline(b.title) + '</h3>'); break;
        case 'paragraph': body.push(paras(b.text)); break;
        case 'list': {
          var tag = b.style === 'numeros' ? 'ol' : 'ul', cls = b.style === 'coches' ? ' class="ticks"' : '';
          body.push('<' + tag + cls + '>' + (b.items || []).map(function (x) { return '<li>' + inline(x) + '</li>'; }).join('') + '</' + tag + '>'); break;
        }
        case 'table': {
          var rows = parseTable(b.data); if (!rows.length) break;
          var head = rows[0], ic = b.icons || [];
          var h = '<div class="scroll tw"><table class="stack ptab">' + (b.caption ? '<caption>' + inline(b.caption) + '</caption>' : '') +
            '<thead><tr>' + head.map(function (x) { return '<th>' + inline(x) + '</th>'; }).join('') + '</tr></thead><tbody>' +
            rows.slice(1).map(function (r, i) {
              return '<tr>' + head.map(function (_, k) {
                var c = cell(r[k] || '', b.pills, i);
                if (k === 0 && ic[i]) c = '<span class="ti" data-i="' + esc(ic[i]) + '"></span>' + c;
                return '<td>' + c + '</td>';
              }).join('') + '</tr>';
            }).join('') + '</tbody></table></div>';
          body.push(h); break;
        }
        case 'image':
          if (!b.src) break;
          body.push('<figure class="figimg' + (b.width === 'large' ? ' wide' : '') + '"><img src="' + esc(img(b.src)) + '" alt="' + esc(b.alt) + '" loading="lazy">' +
            (b.caption ? '<figcaption>' + inline(b.caption) + '</figcaption>' : '') + '</figure>'); break;
        case 'box':
          if (b.kind === 'note' && !b.title) { body.push(paras(b.text, 'small')); break; }
          body.push('<div class="callout ' + esc(b.kind || 'note') + '"><b>' + inline(b.title || u.box[b.kind] || u.box.note) + '</b>' + paras(b.text) + '</div>'); break;
        case 'steps':
          body.push('<div class="stepsh">' + (b.items || []).map(function (x) { return '<div><b>' + inline(x.title) + '</b>' + inline(x.text) + '</div>'; }).join('') + '</div>'); break;
        case 'cards': {
          var k = (b.items || []).length;
          body.push('<div class="f6' + (k === 2 || k === 4 ? ' f4' : '') + '">' + (b.items || []).map(function (x) { return '<div><b>' + inline(x.title) + '</b>' + inline(x.text) + '</div>'; }).join('') + '</div>'); break;
        }
        case 'bars': {
          var it = b.items || [];
          body.push('<div class="calc"><b>' + inline(b.title) + '</b><div class="bars2">' + it.map(function (x) {
            var p = Math.max(0, Math.min(100, +x.percent || 0));
            return '<div><span>' + inline(x.label) + '</span><i style="width:' + p + '%;min-width:6px"></i><em>' + inline(x.value) + '</em></div>';
          }).join('') + '</div></div>'); break;
        }
        case 'timeline':
          body.push('<div class="mtl"><div class="mis">' + (b.items || []).map(function (x, i) {
            return '<div class="mi" style="--d:' + i + '"><b>' + inline(x.label) + '</b><span>' + inline(x.title) + '</span><small>' + inline(x.text) + '</small></div>';
          }).join('') + '</div></div>'); break;
        case 'quote':
          body.push('<blockquote class="quote">' + paras(b.text) + (b.author ? '<cite>' + inline(b.author) + '</cite>' : '') + '</blockquote>'); break;
        case 'cta':
          body.push('<div class="acta"><div><b>' + inline(b.title || u.cta_t) + '</b><span>' + inline(b.text || u.cta_s) + '</span></div><a class="btn pri" href="' + url(page(b.page), l) + '">' + inline(b.button || u.cta_b) + '</a></div>'); break;
      }
    });
    if ((a.faq || []).length) {
      n++; toc.push('<a href="' + self + '" data-to="s' + n + '">' + u.faq + '</a>');
      body.push('<h2 id="s' + n + '">' + u.faq + '</h2><div class="faq">' + a.faq.map(function (f, i) {
        faqLd.push({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: String(f.a).replace(/\*|\[|\]\([^)]*\)/g, '') } });
        return '<details' + (i === 0 ? ' open' : '') + '><summary>' + inline(f.q) + '</summary>' + paras(f.a) + '</details>';
      }).join('') + '</div>');
    }
    if (a.cta_end !== false) {
      body.push('<div class="acta"><div><b>' + inline(a.cta_title || u.cta_t) + '</b><span>' + inline(a.cta_text || u.cta_s) + '</span></div><a class="btn pri" href="' + url(page(art.cta_page), l) + '">' + inline(a.cta_button || u.cta_b) + '</a></div>');
    }
    body.push('<div class="author"><div class="aav" data-av="1"></div><div><b>' + inline(a.author || u.author) + '</b><span>' + inline(a.bio || u.bio) +
      (a.sources ? ' ' + u.sources + ' ' + inline(a.sources) : '') + '</span></div></div>');

    /* temps de lecture : mots réellement affichés (titre, chapeau, corps), 200 mots par minute */
    var txt = (a.title || '') + ' ' + (a.lead || '') + ' ' + body.join(' ').replace(/<[^>]+>/g, ' ').replace(/&[a-z]+;/g, ' ');
    var mins = Math.max(1, Math.round(txt.split(/\s+/).filter(function (w) { return /[0-9A-Za-zÀ-ÿ\u0600-\u06FF]/.test(w); }).length / 200));
    var meta = art.date ? [u.pub + ' ' + fmtDate(art.date, l)] : [];
    if (art.updated && art.updated !== art.date) meta.push(u.upd + ' ' + fmtDate(art.updated, l));
    meta.push(u.min.replace('{n}', mins));
    var html = '<section data-view="' + slug + '" data-notr="1" data-article="1">' +
      '<div class="phero"><div class="wrap"><div class="crumb"><a href="' + url('accueil', l) + '">' + u.home + '</a> / <a href="' + url('blog', l) + '">' + u.blog + '</a> / ' + inline(a.short || a.title) + '</div>' +
      '<h1 id="t-' + slug + '">' + inline(a.title) + '</h1>' + (a.lead ? '<p class="lead">' + inline(a.lead) + '</p>' : '') +
      '<span class="meta lt">' + meta.join(' · ') + '</span></div></div>' +
      '<div class="band"><div class="wrap art">' +
      (toc.length ? '<nav class="toc" aria-labelledby="t-' + slug + '"><b>' + u.toc + '</b>' + toc.join('') + '</nav>' : '<div></div>') +
      '<div class="prose ab">' + body.join('\n') + '</div></div></div></section>';
    return { html: html, minutes: mins, faq: faqLd, toc: toc.length };
  }

  /* Vignette pour la page Blog : grande carte « à la une » (big) ou petite carte de la liste */
  function card(art, l, o, big) {
    o = o || {};
    var a = art[l] || {}, u = UI[l];
    var url = o.url || function (v, x) { return '/' + x + '/' + v + '/'; };
    var img = o.images || function (s) { return s; };
    var href = url(art.slug, l), c = art.cover || {};
    var pic = c.image ? '<img src="' + esc(img(c.image)) + '" alt="" loading="lazy">' : '';
    var cv = c.image ? '' : ' data-cv="' + (+c.illustration || 0) + '"';
    var meta = (art.date ? fmtDate(art.date, l) + ' · ' : '') + u.min.replace('{n}', render(art, l, o).minutes);
    var tag = a.tag ? '<span class="tagc">' + inline(a.tag) + '</span>' : '';
    if (big) {
      return '<a class="feat" href="' + href + '" data-notr="1"><div class="fv"' + cv + '>' + pic + '</div><div class="fb">' + tag +
        '<h2>' + inline(a.title) + '</h2><p>' + inline(a.summary) + '</p><span class="meta">' + meta + '</span></div></a>';
    }
    return '<article class="post"><a href="' + href + '" tabindex="-1" aria-hidden="true"><div class="cv"' + cv + '>' + pic + '</div></a><div class="bd">' + tag +
      '<h3><a href="' + href + '">' + inline(a.title) + '</a></h3><p>' + inline(a.summary) + '</p><span class="meta">' + meta + '</span></div></article>';
  }

  /* Liste du blog dans une langue : l'article « à la une » (sinon le plus récent), puis les autres du plus récent au plus ancien */
  function list(arts, l, o) {
    var av = arts.filter(function (x) { return langs(x).indexOf(l) >= 0; })
      .sort(function (x, y) { return String(y.date).localeCompare(String(x.date)); });
    if (!av.length) return '';
    var f = av.filter(function (x) { return x.featured; })[0] || av[0];
    var rest = av.filter(function (x) { return x !== f; });
    return card(f, l, o, true) + (rest.length ? '<div class="posts" data-notr="1">' + rest.map(function (x) { return card(x, l, o, false); }).join('') + '</div>' : '');
  }

  /* Langues disponibles : une langue est publiée si son titre est rempli. Le français est obligatoire. */
  function langs(art) { return ['fr', 'en', 'ar'].filter(function (l) { return art[l] && String(art[l].title || '').trim(); }); }

  /* Contrôles avant publication (utilisés par les tests et par build.py) */
  function check(art) {
    var e = [], fr = art.fr || {};
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(art.slug || '')) e.push('adresse invalide : lettres minuscules, chiffres et tirets');
    if (!fr.title) e.push('titre français manquant');
    if (!/^\d{4}-\d{2}-\d{2}/.test(art.date || '')) e.push('date de publication manquante');
    langs(art).forEach(function (l) {
      var a = art[l];
      if ((a.summary || '').length > 160) e.push(l + ' : résumé de plus de 160 caractères');
      if ((a.seo_title || '').length > 65) e.push(l + ' : titre Google de plus de 65 caractères');
      if ((a.description || '').length > 160) e.push(l + ' : description Google de plus de 160 caractères');
      (a.blocks || []).forEach(function (b, i) {
        if (b.type === 'image' && b.src && !String(b.alt || '').trim()) e.push(l + ' : image n° ' + (i + 1) + ' sans description');
        if (b.type === 'table' && parseTable(b.data).length < 2) e.push(l + ' : tableau n° ' + (i + 1) + ' vide ou sans ligne');
      });
    });
    return e;
  }

  var api = { PAGES: PAGES, render: render, card: card, list: list, langs: langs, check: check, inline: inline, parseTable: parseTable, fmtDate: fmtDate, UI: UI };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.LEGBLOG = api;

  /* Appel depuis build.py : node render.js < {articles, base} > {slug: {lang: {html, minutes, faq}}} */
  if (typeof require !== 'undefined' && typeof process !== 'undefined' && require.main === module) {
    var input = '';
    process.stdin.on('data', function (d) { input += d; });
    process.stdin.on('end', function () {
      var req = JSON.parse(input), out = {}, errs = [];
      var base = req.base || '/';
      var u = function (v, x) { return base + x + '/' + (v === 'accueil' ? '' : v + '/'); };
      var opt = { url: u, base: base, images: function (s) { return s.charAt(0) === '/' ? base + s.slice(1) : s; } };
      req.articles.forEach(function (art) {
        check(art).forEach(function (m) { errs.push(art.slug + ' : ' + m); });
        out[art.slug] = {};
        langs(art).forEach(function (l) { out[art.slug][l] = render(art, l, opt); });
      });
      var lists = {};
      ['fr', 'en', 'ar'].forEach(function (l) { lists[l] = list(req.articles, l, opt); });
      process.stdout.write(JSON.stringify({ pages: out, lists: lists, errors: errs }));
    });
  }
})(this);
