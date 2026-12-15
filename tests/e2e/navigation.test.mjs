// Tests d'intégration : navigation, langues, anciens liens, menu mobile.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { build, serve, browser, newPage, BASE } from '../helpers.mjs';

let srv, origin, b;
before(async () => { ({ srv, origin } = await serve(build('test'))); b = await browser(); });
after(async () => { await b?.close(); srv?.close(); });
const state = p => p.evaluate(() => ({ path: location.pathname, view: document.querySelector('section.show')?.dataset.view,
  lang: document.documentElement.lang, title: document.title }));

test('clic dans le menu : la page change sans rechargement, le bouton retour marche', async () => {
  const { ctx, page, errors } = await newPage(b, { viewport: { width: 1280, height: 900 } });
  await page.goto(origin + BASE + 'fr/');
  await page.evaluate(() => { window.__same = 1; });
  await page.click(`nav.main a[href="${BASE}fr/presentation/"]`);
  let s = await state(page);
  assert.equal(s.path, BASE + 'fr/presentation/'); assert.equal(s.view, 'presentation');
  assert.match(s.title, /Qui sommes-nous/);
  assert.equal(await page.evaluate(() => window.__same), 1, 'la page a été rechargée');
  await page.goBack(); s = await state(page);
  assert.equal(s.view, 'accueil');
  assert.deepEqual(errors, []); await ctx.close();
});

test('anciens liens avec # redirigés vers les vraies adresses', async () => {
  const { ctx, page } = await newPage(b);
  for (const [h, path, view] of [['#zones-en', 'en/zones/', 'zones'], ['#contact', 'fr/contact/', 'contact'], ['#accueil-ar', 'ar/', 'accueil']]) {
    await page.goto(origin + BASE + 'fr/' + h); await page.waitForTimeout(300);
    const s = await state(page);
    assert.equal(s.path, BASE + path, h); assert.equal(s.view, view, h);
  }
  await ctx.close();
});

test('changement de langue mémorisé, accueil redirigé vers la langue choisie', async () => {
  const { ctx, page } = await newPage(b, { viewport: { width: 1280, height: 900 } });
  await page.goto(origin + BASE + 'fr/contact/');
  await page.click('#lang .lang-t'); await page.click('.lang button[data-l="ar"]');
  await page.waitForURL(/\/ar\/contact\/$/);
  let s = await state(page); assert.equal(s.lang, 'ar');
  await page.goto(origin + BASE); await page.waitForURL(/\/ar\/$/);
  s = await state(page); assert.equal(s.lang, 'ar');
  await page.click('#lang .lang-t'); await page.click('.lang button[data-l="fr"]');
  await page.waitForURL(/\/fr\/$/);
  await ctx.close();
});

test('menu mobile : ouverture, lien, fermeture', async () => {
  const { ctx, page, errors } = await newPage(b, { viewport: { width: 390, height: 844 } });
  await page.goto(origin + BASE + 'fr/');
  await page.click('#burger');
  assert.equal(await page.getAttribute('#burger', 'aria-expanded'), 'true');
  await page.locator(`#nav a[href="${BASE}fr/zones/"]`).first().click();
  await page.waitForTimeout(300);
  const s = await state(page); assert.equal(s.view, 'zones');
  assert.equal(await page.getAttribute('#burger', 'aria-expanded'), 'false');
  assert.deepEqual(errors, []); await ctx.close();
});

test('adresse inconnue : page 404 qui ne sera pas indexée', async () => {
  const { ctx, page } = await newPage(b);
  const r = await page.goto(origin + BASE + 'fr/page-inexistante/');
  assert.equal(r.status(), 404);
  assert.match(await page.getAttribute('meta[name=robots]', 'content'), /noindex/);
  await ctx.close();
});

test('pied de page : liens légaux dans la bonne langue', async () => {
  const { ctx, page } = await newPage(b);
  for (const l of ['fr', 'en', 'ar']) {
    await page.goto(origin + BASE + l + '/');
    const hrefs = await page.$$eval('footer .lgl a', as => as.map(a => a.getAttribute('href')));
    assert.deepEqual(hrefs, [BASE + l + '/mentions-legales/', BASE + l + '/conditions-generales/', BASE + l + '/confidentialite/']);
  }
  await ctx.close();
});
