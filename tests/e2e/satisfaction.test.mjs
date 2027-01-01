// Tests d'intégration de la fiche de satisfaction (l'envoi est simulé : aucun vrai e-mail).
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { LANGS, build, serve, browser, newPage, url } from '../helpers.mjs';

let srv, origin, b;
before(async () => { ({ srv, origin } = await serve(build('test'))); b = await browser(); });
after(async () => { await b?.close(); srv?.close(); });

async function open(l = 'fr', { mode = 'ok', q = '' } = {}) {
  const o = await newPage(b, { viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
  o.ctx._formMode = mode;
  await o.page.goto(origin + url(l, 'votre-avis') + q);
  return o;
}
const pick = (p, n, v) => p.check(`#sat [name=${n}][value="${v}"]`);
const send = p => p.click('#sat button[type=submit]');
const GOOGLE = '#s-thx:not([hidden])';

test('on y accède depuis le pied de page, plus depuis la page Certifications', async () => {
  const { ctx, page } = await newPage(b);
  await page.goto(origin + url('fr', 'certifications'));
  assert.equal(await page.locator('#docs a:has(i.f)').count(), 0);
  await page.click('footer a:text-is("Votre avis")');
  assert.equal(new URL(page.url()).pathname, url('fr', 'votre-avis'));
  assert.ok(await page.isVisible('#sat')); await ctx.close();
});

test('sans note : erreur signalée, rien n\'est envoyé', async () => {
  const { ctx, page, sent } = await open();
  await send(page);
  assert.match(await page.textContent('#e-s-note'), /note de 1 à 5/);
  assert.equal(await page.evaluate(() => document.activeElement.name), 'note');
  assert.equal(sent.length, 0); await ctx.close();
});

test('la page de remerciement ne contient aucun lien Google', async () => {
  const { ctx, page } = await open();
  await pick(page, 'note', 5); await send(page);
  await page.waitForSelector(GOOGLE, { state: 'visible' });
  assert.equal(await page.locator('#s-thx a[href*="goo.gl"], #s-thx a[href*="google"]').count(), 0); await ctx.close();
});

for (const l of LANGS) test(`bonne note (${l}) : la note seule suffit, merci, sans lien Google`, async () => {
  const { ctx, page, sent, errors } = await open(l);
  await pick(page, 'note', 5); await send(page);
  await page.waitForSelector(GOOGLE, { state: 'visible' });
  assert.ok(!await page.isVisible('#sat'));
  assert.equal(sent.length, 1); assert.equal(sent[0].note, '5/5'); assert.equal(sent[0].langue, l.toUpperCase());
  assert.match(sent[0]._subject, /^Satisfaction client 5\/5.*site de test/); assert.ok(!('tel' in sent[0]));
  assert.deepEqual(errors, []); await ctx.close();
});

test('mauvaise note : « À TRAITER » dans l\'objet, et pas de lien Google', async () => {
  const { ctx, page, sent } = await open('fr', { q: '?dossier=2027-014' });
  await pick(page, 'note', 2); await pick(page, 'delai', 'Non'); await pick(page, 'clarte', 3); await pick(page, 'equipe', 4);
  await page.fill('#s-msg', 'Rapport trop long à venir'); await send(page);
  await page.waitForSelector(GOOGLE, { state: 'visible' });
  assert.match(sent[0]._subject, /^À TRAITER · /); assert.equal(sent[0].dossier, '2027-014');
  assert.equal(sent[0].delai, 'Non'); assert.equal(sent[0].message, 'Rapport trop long à venir'); await ctx.close();
});

test('rappel demandé : nom et téléphone obligatoires, puis envoyés', async () => {
  const { ctx, page, sent } = await open();
  await pick(page, 'note', 5); await page.check('#s-call'); await send(page);
  assert.equal(await page.getAttribute('#s-nom', 'aria-invalid'), 'true'); assert.equal(await page.getAttribute('#s-tel', 'aria-invalid'), 'true');
  assert.equal(sent.length, 0);
  await page.fill('#s-nom', 'Karim El Alaoui'); await page.fill('#s-tel', '0612345678'); await send(page);
  await page.waitForSelector(GOOGLE, { state: 'visible' });
  assert.equal(sent[0].tel, '+212612345678'); assert.match(sent[0]._subject, /^À TRAITER/); await ctx.close();
});

test('envoi refusé : message d\'erreur, les réponses restent, et on peut réessayer', async () => {
  const { ctx, page } = await open('fr', { mode: 'fail' });
  await pick(page, 'note', 4); await page.fill('#s-msg', 'À garder'); await send(page);
  await page.waitForFunction(() => /abouti/.test(document.querySelector('#s-ok').textContent));
  assert.equal(await page.inputValue('#s-msg'), 'À garder'); assert.ok(await page.isChecked('#sat [name=note][value="4"]'));
  ctx._formMode = 'ok'; await send(page); await page.waitForSelector(GOOGLE, { state: 'visible' }); await ctx.close();
});

test('une référence suspecte dans le lien est ignorée, et la référence suit le changement de langue', async () => {
  let o = await open('fr', { q: '?dossier=' + encodeURIComponent('<img src=x>') });
  assert.equal(await o.page.inputValue('#s-ref'), ''); await o.ctx.close();
  o = await open('fr', { q: '?dossier=AB-12' });
  await o.page.evaluate(() => document.querySelector('.lang button[data-l=en]').click());
  await o.page.waitForURL(/\/en\/votre-avis\/\?dossier=AB-12/);
  assert.equal(await o.page.inputValue('#s-ref'), 'AB-12'); await o.ctx.close();
});
