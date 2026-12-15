// Tests d'intégration du blog : liste, pages d'articles, langues manquantes, aperçu identique au site.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { build, serve, browser, newPage, BASE, ROOT, articles } from '../helpers.mjs';

// articles réels + un article publié en français seulement
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'blog-'));
for (const a of articles()) fs.writeFileSync(path.join(dir, a.slug + '.json'), JSON.stringify(a.data));
fs.writeFileSync(path.join(dir, 'article-fr-seul.json'), JSON.stringify({
  slug: 'article-fr-seul', date: '2027-01-05', cover: { illustration: 0 },
  fr: { title: 'Article publié en français seulement', summary: 'Un article sans traduction.', tag: 'Test', lead: 'Chapeau.',
    blocks: [{ type: 'section', title: 'Partie' }, { type: 'paragraph', text: 'Texte **important**.' }], faq: [{ q: 'Question ?', a: 'Réponse.' }] },
  en: { title: '' }, ar: {} }));

let srv, origin, b, out;
before(async () => { out = build('test', BASE, dir); ({ srv, origin } = await serve(out)); b = await browser(); });
after(async () => { await b?.close(); srv?.close(); fs.rmSync(dir, { recursive: true, force: true }); });
const state = p => p.evaluate(() => ({ path: location.pathname, view: document.querySelector('section.show')?.dataset.view,
  lang: document.documentElement.lang, h1: document.querySelector('section.show h1')?.innerText }));

test('liste du blog : le plus récent à la une, chaque langue ne montre que ses articles', async () => {
  const { ctx, page, errors } = await newPage(b);
  await page.goto(origin + BASE + 'fr/blog/');
  assert.equal(await page.getAttribute('.feat', 'href'), BASE + 'fr/prix-etude-de-sol-maroc/', 'article mis à la une');
  const fr = await page.$$eval('section.show .post h3 a', a => a.map(x => x.getAttribute('href')));
  assert.equal(fr[0], BASE + 'fr/article-fr-seul/', 'le plus récent en premier');
  assert.equal(fr.length, articles().length);
  await page.goto(origin + BASE + 'en/blog/');
  const en = await page.$$eval('section.show a.feat, section.show .post h3 a', a => a.map(x => x.getAttribute('href')));
  assert.ok(en.every(h => h.startsWith(BASE + 'en/')), en.join(' '));
  assert.ok(!en.some(h => h.includes('article-fr-seul')));
  assert.match(await page.innerText('section.show .feat h2'), /Cost of a soil study/);
  assert.deepEqual(errors, []); await ctx.close();
});

test('page article : contenu, sommaire, données pour Google, puis retour au site sans rechargement', async () => {
  const { ctx, page, errors } = await newPage(b, { viewport: { width: 1280, height: 900 } });
  await page.goto(origin + BASE + 'fr/blog/');
  await page.click('section.show .post h3 a[href$="/article-fr-seul/"]');
  await page.waitForURL(/article-fr-seul\/$/);
  let s = await state(page);
  assert.equal(s.view, 'article-fr-seul'); assert.match(s.h1, /français seulement/);
  assert.equal(await page.innerHTML('section.show .prose p'), 'Texte <strong>important</strong>.');
  const ld = JSON.parse(await page.textContent('#ld'));
  const types = ld['@graph'].map(x => x['@type']).flat();
  assert.ok(types.includes('Article') && types.includes('FAQPage'), types.join(','));
  assert.deepEqual(await page.$$eval('link[rel=alternate][hreflang]', l => l.map(x => x.hreflang)), ['fr', 'x-default'], 'pas de version anglaise ou arabe annoncée');
  await page.click('section.show .toc a[data-to="s1"]');
  assert.equal(await page.evaluate(() => location.pathname), BASE + 'fr/article-fr-seul/');
  await page.evaluate(() => { window.__same = 1; });
  await page.click(`nav.main a[href="${BASE}fr/presentation/"]`);
  s = await state(page);
  assert.equal(s.view, 'presentation'); assert.equal(await page.evaluate(() => window.__same), 1, 'rechargement inutile');
  await page.goBack(); s = await state(page);
  assert.equal(s.view, 'article-fr-seul');
  assert.deepEqual(errors, []); await ctx.close();
});

test('changer de langue sur un article non traduit mène au blog de cette langue', async () => {
  const { ctx, page } = await newPage(b, { viewport: { width: 1280, height: 900 } });
  await page.goto(origin + BASE + 'fr/article-fr-seul/');
  await page.click('#lang .lang-t'); await page.click('.lang button[data-l="en"]');
  await page.waitForURL(/\/en\/blog\/$/);
  await page.goto(origin + BASE + 'fr/prix-etude-de-sol-maroc/');
  await page.click('#lang .lang-t'); await page.click('.lang button[data-l="ar"]');
  await page.waitForURL(/\/ar\/prix-etude-de-sol-maroc\/$/);
  const s = await state(page);
  assert.equal(s.lang, 'ar'); assert.match(s.h1, /دراسة التربة/);
  assert.match(await page.innerText('section.show .pcert'), /LAB\/29/);
  assert.doesNotMatch(await page.innerText('section.show .pcert'), /Qualifié|Accrédité/, 'badges restés en français');
  await ctx.close();
});

test('aperçu de l\'éditeur : même moteur, même résultat que la page publiée', async () => {
  const { ctx, page } = await newPage(b);
  const a = articles().find(x => x.slug === 'prix-etude-de-sol-maroc').data;
  await page.goto(origin + BASE + 'fr/prix-etude-de-sol-maroc/');
  const site = await page.$eval('section.show .prose', e => { const c = e.cloneNode(true); c.querySelectorAll('svg').forEach(x => x.remove()); return c.textContent.replace(/\s+/g, ' ').trim(); });
  await page.addScriptTag({ path: path.join(ROOT, 'src/blog/render.js') });
  const prev = await page.evaluate(([a, base]) => {
    const h = window.LEGBLOG.render(a, 'fr', { base, url: (v, l) => base + l + '/' + (v === 'accueil' ? '' : v + '/') }).html;
    const d = document.createElement('div'); d.innerHTML = h; return d.querySelector('.prose').textContent.replace(/\s+/g, ' ').trim();
  }, [a, BASE]);
  assert.ok(site.length > 2000); assert.equal(prev, site);
  await ctx.close();
});
