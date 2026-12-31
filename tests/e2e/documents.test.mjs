// Tests d'intégration des documents PDF : fichiers servis, visionneuse, retour, accessibilité.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { ROOT, LANGS, build, serve, browser, newPage, url } from '../helpers.mjs';

const docs = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/data/documents.json'), 'utf8'));
const axe = fs.readFileSync(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8');
let srv, origin, b;
before(async () => { ({ srv, origin } = await serve(build('test'))); b = await browser(); });
after(async () => { await b?.close(); srv?.close(); });
const open = p => p.evaluate(() => !!document.querySelector('dialog.dv')?.open);

test('chaque lien mène à un vrai PDF, chaque page a son image', async () => {
  const { ctx, page } = await newPage(b);
  await page.goto(origin + url('fr', 'certifications'));
  const hrefs = await page.$$eval('#docs a[data-doc]', e => e.map(a => a.getAttribute('href')));
  assert.equal(hrefs.length, docs.length);
  for (const h of hrefs) {
    assert.doesNotMatch(h, /\s|%20/, 'espace dans le nom');
    const r = await ctx.request.get(origin + h);
    assert.equal(r.status(), 200, h); assert.equal(r.headers()['content-type'], 'application/pdf');
    assert.equal((await r.body()).subarray(0, 5).toString(), '%PDF-', h);
  }
  for (const d of docs) for (let i = 1; i <= d.pages.length; i++) {
    const r = await ctx.request.get(`${origin}/legbtp-site/assets/docs/${d.slug}/${i}.webp`);
    assert.equal(r.status(), 200, `${d.slug} page ${i}`);
  }
  await ctx.close();
});

for (const l of LANGS) test(`visionneuse (${l}) : lecture à l'écran sans téléchargement, sur mobile`, async () => {
  const { ctx, page, errors } = await newPage(b, { viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
  let downloads = 0; page.on('download', () => downloads++);
  await page.goto(origin + url(l, 'certifications'));
  for (let i = 0; i < docs.length; i++) {
    await page.locator('#docs a[data-doc]').nth(i).click();
    const im = page.locator('dialog.dv img');
    await im.first().evaluate(e => e.decode());
    assert.equal(await im.count(), docs[i].pages.length);
    assert.equal(await page.innerText('#dv-t'), docs[i].names[LANGS.indexOf(l)]);
    assert.ok((await page.getAttribute('.dv-d', 'href')).endsWith(`/${docs[i].slug}.pdf`));
    assert.ok(await page.evaluate(() => document.querySelector('dialog.dv').scrollWidth <= innerWidth), 'la visionneuse déborde');
    if (!i) {
      await page.addScriptTag({ content: axe });
      const r = await page.evaluate(() => axe.run('dialog.dv', { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] }));
      assert.deepEqual(r.violations.map(v => v.id), []);
    }
    await page.click('.dv-x'); await page.waitForFunction(() => !document.querySelector('dialog.dv').open);
  }
  assert.equal(downloads, 0); assert.deepEqual(errors, []);
  assert.equal(new URL(page.url()).pathname, url(l, 'certifications'));
  await ctx.close();
});

test('retour du téléphone, touche Échap, agrandir et télécharger', async () => {
  const { ctx, page } = await newPage(b, { viewport: { width: 1280, height: 900 } });
  await page.goto(origin + url('fr', 'certifications'));
  const first = page.locator('#docs a[data-doc]').first();
  await first.click(); assert.ok(await open(page));
  await page.goBack(); await page.waitForFunction(() => !document.querySelector('dialog.dv').open);
  assert.equal(new URL(page.url()).pathname, url('fr', 'certifications'), 'le retour a quitté la page');
  await first.click(); await page.keyboard.press('Escape');
  await page.waitForFunction(() => !document.querySelector('dialog.dv').open);
  assert.ok(await first.evaluate(e => e === document.activeElement), 'le focus revient sur le document');
  await first.click();
  const w = () => page.locator('.dv-b img').first().evaluate(e => e.getBoundingClientRect().width);
  const w0 = await w(); await page.click('.dv-z'); assert.ok(await w() > w0 * 1.8);
  const [dl] = await Promise.all([page.waitForEvent('download'), page.click('.dv-d')]);
  assert.equal(dl.suggestedFilename(), 'manuel-qualite.pdf');
  await ctx.close();
});
