// v2 bis (habillage « Lithos ») : la lampe de l'accueil et l'apparence propre à la v2 bis.
// Lancé par « npm run test:v2bis » (LEG_THEME=lithos) ; ignoré pour la v2.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { build, serve, browser, newPage, url, THEME } from '../helpers.mjs';

const on = THEME === 'lithos';
let srv, origin, b;
before(async () => { if (!on) return; ({ srv, origin } = await serve(build('test'))); b = await browser(); });
after(async () => { await b?.close(); srv?.close(); });

test('accueil : la lampe suit la souris et révèle le sous-sol', { skip: !on }, async () => {
  const { ctx, page, errors } = await newPage(b, { viewport: { width: 1440, height: 900 } });
  await page.goto(origin + url('fr', 'accueil'));
  await page.waitForFunction(() => !document.documentElement.classList.contains('pre'));
  const s = await page.evaluate(() => ({
    th: document.documentElement.classList.contains('th-lithos'),
    bg: getComputedStyle(document.body).backgroundColor,
    v: document.documentElement.dataset.v,
    labels: [...document.querySelectorAll('#lx-rev text')].map(t => t.textContent),
  }));
  assert.ok(s.th, 'classe du thème absente');
  assert.equal(s.bg, 'rgb(27, 29, 32)', 'fond sombre attendu');
  assert.equal(s.v, 'accueil');
  assert.ok(s.labels.includes('Remblai · 0 à 1,2 m'));
  const box = await page.locator('#lx').boundingBox();
  await page.mouse.move(box.x + 300, box.y + 500);
  await page.waitForTimeout(1200);
  const x = await page.evaluate(() => parseFloat(getComputedStyle(document.getElementById('lx-rev')).getPropertyValue('--x')));
  assert.ok(Math.abs(x - 300) < 30, `la lampe devrait être sous la souris (x = ${x})`);
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('accueil : titre et étiquettes traduits en anglais et en arabe', { skip: !on }, async () => {
  const { ctx, page, errors } = await newPage(b, { viewport: { width: 390, height: 844 } });
  for (const [l, h1, lab] of [['en', 'Build on', 'Fill · 0 to 1.2 m'], ['ar', 'ابنِ على', 'ردم · من 0 إلى 1,2 م']]) {
    await page.goto(origin + url(l, 'accueil'));
    await page.waitForFunction(() => !document.documentElement.classList.contains('pre'));
    const s = await page.evaluate(() => ({ l1: document.querySelector('.lx h1 .l1')?.textContent, labels: [...document.querySelectorAll('#lx-rev text')].map(t => t.textContent) }));
    assert.equal(s.l1, h1, `${l} : première ligne du titre`);
    assert.ok(s.labels.includes(lab), `${l} : étiquette du sondage`);
  }
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('accueil : sans animation si le visiteur a réduit les animations', { skip: !on }, async () => {
  const { ctx, page, errors } = await newPage(b, { viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
  await page.goto(origin + url('fr', 'accueil'));
  await page.waitForTimeout(600);
  const a = await page.evaluate(() => getComputedStyle(document.getElementById('lx-rev')).getPropertyValue('--x'));
  await page.waitForTimeout(800);
  const b2 = await page.evaluate(() => getComputedStyle(document.getElementById('lx-rev')).getPropertyValue('--x'));
  assert.equal(a, b2, 'la lampe ne doit pas bouger seule');
  assert.ok(parseFloat(a) > 0, 'la lampe reste visible, à une place fixe');
  assert.deepEqual(errors, []);
  await ctx.close();
});
