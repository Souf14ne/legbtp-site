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

/* ===== « Merci sans envoi » : le merci n'apparaît qu'après la confirmation du service d'envoi ===== */
// textes attendus, écrits ici exprès : ils ne dépendent pas du code testé
const MSG = {
  fr: { ok: /Merci/, err: /abouti/ },
  en: { ok: /Thank/i, err: /\+212 6 68 16 83 06/ },
  ar: { ok: /شكر/, err: /\+212 6 68 16 83 06/ },
};
// note chaque message affiché, pour repérer un merci même s'il est remplacé ensuite
const watch = page => page.evaluate(() => {
  const el = document.querySelector('#ok'); window.__seen = [];
  new MutationObserver(() => window.__seen.push(el.textContent)).observe(el, { childList: true, characterData: true, subtree: true });
});
const seen = page => page.evaluate(() => window.__seen);
const waitMsg = (page, re, timeout) => page.waitForFunction(([s, f]) => new RegExp(s, f).test(document.querySelector('#ok').textContent), [re.source, re.flags], { timeout });
const submit = page => page.click('#form button[type=submit]');

async function failedSend(lang, mode, timeout, before) {
  const o = await newPage(b, { viewport: { width: 1280, height: 900 } });
  o.ctx._formMode = mode;
  if (before) await before(o);
  await o.page.goto(origin + BASE + lang + '/contact/');
  const { ctx, page } = o, m = MSG[lang];
  await fill(page); await page.fill('#f-msg', 'Villa R+1, à garder');
  await watch(page); await submit(page);
  await waitMsg(page, m.err, timeout).catch(() => {});
  const all = await seen(page);
  assert.ok(!all.some(t => m.ok.test(t)), 'merci affiché alors que rien n\'est confirmé : ' + JSON.stringify(all));
  assert.match(await ok(page), m.err); assert.match(await ok(page), /\+212 6 68 16 83 06/);
  assert.equal(await page.inputValue('#f-nom'), 'Karim El Alaoui', 'la saisie reste');
  assert.equal(await page.inputValue('#f-msg'), 'Villa R+1, à garder', 'la saisie reste');
  assert.ok(await page.isEnabled('#form button[type=submit]'), 'on peut réessayer');
  return o;
}
async function retry({ ctx, page, sent }, lang) {
  const n = sent.length; ctx._formMode = 'ok';
  await submit(page); await waitMsg(page, MSG[lang].ok, 3000);
  assert.equal(sent.length, n + 1); assert.equal(sent.at(-1).message, 'Villa R+1, à garder');
}

test('cas 1, refus immédiat : erreur, saisie gardée, nouvel essai possible', async () => {
  const o = await failedSend('fr', 'fail', 3000); await retry(o, 'fr'); await o.ctx.close();
});

for (const l of ['fr', 'en', 'ar']) test(`cas 2, refus après 2,5 s (${l}) : jamais de merci, saisie gardée`, async () => {
  const o = await failedSend(l, 'late-fail', 5000); await retry(o, l); await o.ctx.close();
});

test('cas 3, connexion coupée après 1,5 s : jamais de merci, saisie gardée', async () => {
  const o = await failedSend('fr', 'cut', 4000); await retry(o, 'fr'); await o.ctx.close();
});

test('cas 4, aucune réponse : erreur au bout de 10 s environ, saisie gardée', async () => {
  const o = await failedSend('fr', 'silent', 12500); await retry(o, 'fr'); await o.ctx.close();
});

test('cas 5, destinataire non réglé : erreur, rien n\'est envoyé', async () => {
  const o = await failedSend('fr', 'ok', 3000, ({ page }) => page.route('**/contact/', async r => {
    const res = await r.fetch(), html = await res.text();
    assert.ok(html.includes('test@example.com'), 'le destinataire est bien dans la page');
    await r.fulfill({ response: res, body: html.replaceAll('test@example.com', '') });
  }));
  assert.equal(o.sent.length, 0); await o.ctx.close();
});

test('cas 6, réponse lente mais bonne : attente affichée, puis merci, un seul envoi', async () => {
  const { ctx, page, sent } = await open('fr', 'slow');
  await fill(page); await watch(page); await submit(page);
  await page.waitForTimeout(1500);
  assert.match(await ok(page), /en cours/, 'pas de merci avant la confirmation');
  assert.ok(await page.isDisabled('#form button[type=submit]'), 'pas de double envoi pendant l\'attente');
  await waitMsg(page, /Merci/, 3000);
  assert.equal(sent.length, 1); assert.equal(await page.inputValue('#f-nom'), '');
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
