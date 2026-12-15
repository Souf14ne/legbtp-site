// Tests unitaires du moteur d'articles (src/blog/render.js) : mise en page, sécurité, contrôles avant publication.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { articles } from '../helpers.mjs';

const B = createRequire(import.meta.url)('../../src/blog/render.js');

const base = (o = {}) => ({
  slug: 'mon-article', date: '2026-12-01', updated: '2026-12-10', cover: { illustration: 1 },
  fr: { title: 'Titre de test', short: 'Test', summary: 'Résumé court.', tag: 'Guide', lead: 'Chapeau.', essentiel: ['Point **clé**'], blocks: [], faq: [], ...o },
});

test('texte enrichi : gras, italique, liens, et tout le HTML saisi est neutralisé', () => {
  assert.equal(B.inline('**gras** et *ital*'), '<strong>gras</strong> et <em>ital</em>');
  assert.equal(B.inline('<script>alert(1)</script>'), '&lt;script&gt;alert(1)&lt;/script&gt;');
  assert.equal(B.inline('<img src=x onerror=alert(1)>'), '&lt;img src=x onerror=alert(1)&gt;');
  assert.match(B.inline('[site](https://exemple.com)'), /href="https:\/\/exemple\.com" target="_blank" rel="noopener"/);
  assert.doesNotMatch(B.inline('[site](https://legbtp.ma/fr/)'), /target=/);
  assert.equal(B.inline('[x](javascript:alert(1))'), '[x](javascript:alert(1))');
  assert.doesNotMatch(B.inline('[x]("onmouseover=alert(1))'), /<a/);
});

test('tableau collé depuis Excel (tabulations) ou écrit à la main (|)', () => {
  assert.deepEqual(B.parseTable('A\tB\n1\t2\n'), [['A', 'B'], ['1', '2']]);
  assert.deepEqual(B.parseTable('| A | B |\n| 1 | 2 |'), [['A', 'B'], ['1', '2']]);
  assert.deepEqual(B.parseTable('\n\n'), []);
});

test('dates écrites dans chaque langue', () => {
  assert.equal(B.fmtDate('2026-11-23', 'fr'), '23 novembre 2026');
  assert.equal(B.fmtDate('2026-08-05', 'en'), '5 August 2026');
  assert.equal(B.fmtDate('2026-08-05', 'ar'), '5 غشت 2026');
});

test('chaque type de bloc a sa mise en page', () => {
  const blocks = [
    { type: 'section', title: 'Partie un', toc: 'Un' },
    { type: 'subtitle', title: 'Sous-titre' },
    { type: 'paragraph', text: 'Para 1\n\nPara 2' },
    { type: 'list', style: 'coches', items: ['a', 'b'] },
    { type: 'list', style: 'numeros', items: ['a'] },
    { type: 'table', data: 'Projet\tPrix\nVilla\t[8 000 DH]\nImmeuble\t[Sur devis]', pills: 'degrade', icons: ['found'], caption: 'Prix' },
    { type: 'image', src: '/assets/img/blog/photo.webp', alt: 'Sondage', caption: 'Légende', width: 'large' },
    { type: 'box', kind: 'attention', text: 'Danger' },
    { type: 'box', kind: 'note', text: 'Petite note' },
    { type: 'steps', items: [{ title: 'Étape', text: 'Texte' }] },
    { type: 'cards', items: [{ title: 'A', text: 'a' }, { title: 'B', text: 'b' }] },
    { type: 'bars', title: 'Budget', items: [{ label: 'Villa', value: '8 000 DH', percent: 150 }] },
    { type: 'timeline', items: [{ label: 'G1', title: 'Étude', text: 'Avant' }] },
    { type: 'quote', text: 'Une citation', author: 'Un client' },
    { type: 'cta', title: 'Appel', text: 'Contactez-nous' },
    { type: 'inconnu', text: 'ignoré' },
  ];
  const r = B.render(base({ blocks, faq: [{ q: 'Question ?', a: 'Réponse **nette**.' }] }), 'fr', { base: '/legbtp-site/', url: (v, l) => `/legbtp-site/${l}/${v === 'accueil' ? '' : v + '/'}` });
  const h = r.html;
  for (const re of [/<h2 id="s1">Partie un<\/h2>/, /<h3>Sous-titre<\/h3>/, /<p>Para 1<\/p><p>Para 2<\/p>/, /<ul class="ticks">/, /<ol>/,
    /<caption>Prix<\/caption>/, /<span class="bud b1">8 000 DH<\/span>/, /<span class="bud b0">Sur devis<\/span>/, /data-i="found"/,
    /<figure class="figimg wide"><img src="\/assets\/img\/blog\/photo.webp" alt="Sondage"/, /<div class="callout attention"><b>Attention<\/b>/,
    /<p class="small">Petite note<\/p>/, /<div class="stepsh">/, /<div class="f6 f4">/, /width:100%/, /<div class="mtl">/,
    /<blockquote class="quote"><p>Une citation<\/p><cite>Un client<\/cite>/, /href="\/legbtp-site\/fr\/contact\/"/,
    /<details open><summary>Question \?<\/summary>/, /<nav class="toc" aria-labelledby="t-mon-article">/, /Mis à jour le 10 décembre 2026/]) {
    assert.match(h, re);
  }
  assert.doesNotMatch(h, /ignoré|undefined|NaN/);
  assert.equal(r.toc, 2, 'sommaire : la partie + la FAQ');
  assert.deepEqual(r.faq, [{ '@type': 'Question', name: 'Question ?', acceptedAnswer: { '@type': 'Answer', text: 'Réponse nette.' } }]);
  assert.equal((h.match(/class="acta"/g) || []).length, 2, 'bloc appel + appel de fin');
  assert.equal((B.render(base({ cta_end: false }), 'fr').html.match(/class="acta"/g) || []).length, 0);
});

test('contrôles avant publication', () => {
  assert.deepEqual(B.check(base()), []);
  const e = B.check({ ...base(), slug: 'Mon Article', date: '', fr: { title: '', summary: 'x'.repeat(161) } });
  assert.ok(e.some(x => /adresse invalide/.test(x)));
  assert.ok(e.some(x => /titre français/.test(x)));
  assert.ok(e.some(x => /date/.test(x)));
  const e2 = B.check(base({ summary: 'x'.repeat(161), seo_title: 'y'.repeat(66), blocks: [{ type: 'image', src: 'a.jpg', alt: ' ' }, { type: 'table', data: 'A\tB' }] }));
  assert.equal(e2.length, 4, e2.join(' | '));
  assert.equal(B.check(base({ description: 'z'.repeat(161) })).length, 1);
});

test('langues publiées : seulement celles dont le titre est rempli', () => {
  const a = { ...base(), en: { title: 'Test title' }, ar: { title: '  ' } };
  assert.deepEqual(B.langs(a), ['fr', 'en']);
});

test('liste du blog : article à la une, puis du plus récent au plus ancien, par langue', () => {
  const a = { ...base(), slug: 'ancien', date: '2026-01-01', featured: true };
  const b = { ...base(), slug: 'recent', date: '2026-12-01', en: { title: 'Recent', summary: 's' } };
  const c = { ...base(), slug: 'moyen', date: '2026-06-01' };
  const fr = B.list([b, c, a], 'fr');
  assert.ok(fr.indexOf('/fr/ancien/') < fr.indexOf('/fr/recent/') && fr.indexOf('/fr/recent/') < fr.indexOf('/fr/moyen/'));
  assert.match(fr, /^<a class="feat"/);
  const en = B.list([b, c, a], 'en');
  assert.match(en, /\/en\/recent\//); assert.doesNotMatch(en, /ancien|moyen/);
  assert.doesNotMatch(en, /class="posts"/, 'pas de liste vide');
  assert.equal(B.list([a], 'ar'), '');
});

for (const a of articles()) {
  test(`article « ${a.slug} » : prêt à publier dans ${a.langs.join(', ')}`, () => {
    assert.deepEqual(B.check(a.data), []);
    assert.ok(a.langs.includes('fr'));
    for (const l of a.langs) {
      const h = B.render(a.data, l).html;
      assert.doesNotMatch(h, /undefined|NaN|\[object/, l);
      assert.match(h, /<h1 id="t-/, l);
    }
  });
}

test('boutons d\'appel : texte et page au choix, devis par défaut, page inconnue refusée', async () => {
  const h = B.render({ ...base({ cta_button: 'Voir', bio: 'Bio' }), cta_page: 'controle-qualite' }, 'fr').html;
  assert.match(h, /href="\/fr\/controle-qualite\/">Voir<\/a>/);
  assert.match(h, /<span>Bio<\/span>/);
  assert.match(B.render({ ...base(), cta_page: 'javascript:x' }, 'fr').html, /href="\/fr\/contact\/">Demander un devis/);
  const tpl = (await import('node:fs')).readFileSync(new URL('../../src/template.html', import.meta.url), 'utf8');
  for (const p of B.PAGES) assert.match(tpl, new RegExp(`data-view="${p}"`), p);
});
