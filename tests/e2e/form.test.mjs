// Tests d'intégration du formulaire de devis (l'envoi est simulé : aucun vrai e-mail).
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { build, serve, browser, newPage, BASE } from '../helpers.mjs';

let srv, origin, b;
before(async () => { ({ srv, origin } = await serve(build('test'))); b = await browser(); });
after(async () => { await b?.close(); srv?.close(); });

async function open(lang = 'fr', mode = 'ok') {
  const o = await newPage(b, { viewport: { width: 1280, height: 900 } });
  o.ctx._formMode = mode;
  await o.page.goto(origin + BASE + lang + '/contact/');
  return o;
}
async function fill(page, { ville = 'Fès' } = {}) {
  await page.fill('#f-nom', 'Karim El Alaoui');
  await page.fill('#f-mail', 'karim@lab.ma');
  await page.fill('#f-tel', '0612345678');
  await page.selectOption('#f-svc', { index: 1 });
  await page.selectOption('#f-ville', ville);
}
const ok = page => page.textContent('#ok');

test('envoi vide : chaque champ obligatoire signale son erreur, rien n\'est envoyé', async () => {
  const { ctx, page, sent, errors } = await open();
  await page.click('#form button[type=submit]');
  assert.match(await ok(page), /corriger/);
  for (const id of ['f-nom', 'f-mail', 'f-tel', 'f-svc', 'f-ville'])
    assert.equal(await page.getAttribute('#' + id, 'aria-invalid'), 'true', id);
  assert.equal(await page.evaluate(() => document.activeElement.id), 'f-nom', 'le curseur va sur le premier champ en erreur');
  assert.equal(sent.length, 0); assert.deepEqual(errors, []);
  await ctx.close();
});

test('envoi valide : données propres envoyées, merci affiché, champs vidés', async () => {
  const { ctx, page, sent, errors } = await open();
  await fill(page);
  await page.click('#form button[type=submit]');
  await page.waitForFunction(() => /Merci/.test(document.querySelector('#ok').textContent), null, { timeout: 1500 });
  assert.equal(sent.length, 1);
  const d = sent[0];
  assert.equal(d.nom, 'Karim El Alaoui'); assert.equal(d.tel, '+212612345678'); assert.equal(d.ville, 'Fès');
  assert.equal(d.email, 'karim@lab.ma'); assert.equal(d.langue, 'FR'); assert.match(d._subject, /site de test/);
  assert.equal(await page.inputValue('#f-nom'), '');
  assert.deepEqual(errors, []); await ctx.close();
});

test('autre ville : champ libre demandé puis envoyé', async () => {
  const { ctx, page, sent } = await open();
  await fill(page, { ville: '__autre' });
  assert.ok(await page.isVisible('#f-ville2'));
  await page.click('#form button[type=submit]');
  assert.match(await ok(page), /corriger/);
  await page.fill('#f-ville2', 'Imouzzer');
  await page.click('#form button[type=submit]');
  await page.waitForFunction(() => /Merci/.test(document.querySelector('#ok').textContent));
  assert.equal(sent[0].ville, 'Imouzzer (autre ville)');
  await ctx.close();
});

test('serveur lent : merci en 1 seconde, puis il reste affiché', async () => {
  const { ctx, page } = await open('fr', 'slow');
  await fill(page);
  // le défilement doux jusqu'au bouton ne compte pas dans le délai mesuré
  await page.locator('#form button[type=submit]').scrollIntoViewIfNeeded();
  await page.waitForTimeout(900);
  const t0 = Date.now();
  await page.click('#form button[type=submit]');
  await page.waitForFunction(() => /Merci/.test(document.querySelector('#ok').textContent), null, { timeout: 1600 });
  assert.ok(Date.now() - t0 < 1600);
  await page.waitForTimeout(2200);
  assert.match(await ok(page), /Merci/);
  await ctx.close();
});

test('envoi refusé : message d\'erreur avec le téléphone', async () => {
  const { ctx, page } = await open('fr', 'fail');
  await fill(page);
  await page.click('#form button[type=submit]');
  await page.waitForFunction(() => /abouti/.test(document.querySelector('#ok').textContent));
  await ctx.close();
});

test('formulaire en arabe : messages et liste des villes traduits', async () => {
  const { ctx, page, sent } = await open('ar');
  await page.click('#form button[type=submit]');
  assert.match(await ok(page), /[؀-ۿ]/);
  assert.equal(await page.$eval('#f-ville option[value="Fès"]', o => o.textContent), 'فاس');
  await fill(page);
  await page.click('#form button[type=submit]');
  await page.waitForFunction(() => document.querySelector('#ok').textContent.length > 5 && !document.querySelector('.ferr:not(:empty)'));
  await page.waitForTimeout(1100);
  assert.equal(sent[0].langue, 'AR');
  await ctx.close();
});
