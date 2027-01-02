// Règles de la charte graphique LEG, vérifiées dans un vrai navigateur (contrôle design du 02/01/2027).
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { build, serve, browser, newPage, ROOT, LANGS, url } from '../helpers.mjs';

let srv, origin, b;
before(async () => { ({ srv, origin } = await serve(build('test'))); b = await browser(); });
after(async () => { await b?.close(); srv?.close(); });

const MOBILE = { viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' };
const DESK = { viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' };
async function open(opts, l, v) {
  const o = await newPage(b, opts);
  await o.page.goto(origin + url(l, v));
  await o.page.waitForFunction(() => !document.documentElement.classList.contains('pre'));
  return o;
}

test('mobile : logo, marges, zones à toucher, arabe', async () => {
  for (const l of LANGS) {
    const { ctx, page } = await open(MOBILE, l, 'certifications');
    const r = await page.evaluate(() => {
      const R = s => document.querySelector(s).getBoundingClientRect();
      const q = s => [...document.querySelectorAll(s)].filter(e => e.offsetWidth);
      const tel = document.createRange(); tel.selectNodeContents(document.querySelector('footer a[href^="tel:"]'));
      const h = R('.cta h2');
      return { logo: q('.brand img, footer img').map(e => e.offsetWidth), ctaL: h.left, ctaR: innerWidth - h.right,
        small: q('footer a, .tb-c a').filter(e => e.getBoundingClientRect().height < 43.5).map(e => e.textContent.trim()),
        telR: innerWidth - tel.getBoundingClientRect().right,
        seals: R('.fseals + p').top - R('.fseals').bottom };
    });
    assert.ok(r.logo.length === 2 && r.logo.every(w => w >= 120), `${l} : logo de ${r.logo} px (120 minimum)`);
    assert.ok(Math.min(r.ctaL, r.ctaR) >= 15, `${l} : bandeau collé au bord`);
    assert.deepEqual(r.small, [], `${l} : liens de moins de 44 px`);
    assert.ok(r.seals >= 12, `${l} : sceaux collés au texte`);
    if (l === 'ar') assert.ok(r.telR < 20, 'ar : téléphone aligné à droite');
    await ctx.close();
  }
});

test('la norme NF P 94-500 ne se coupe pas en fin de ligne', async () => {
  for (const l of LANGS) {
    const { ctx, page } = await open(MOBILE, l, 'etudes-geotechniques');
    const n = await page.evaluate(() => [...document.querySelectorAll('section.show .nb')].map(e => e.getClientRects().length));
    assert.ok(n.length >= 2 && n.every(x => x === 1), `${l} : ${n}`);
    await ctx.close();
  }
});

test('étiquette et dessins : rien de caché ni de coupé', async () => {
  for (const o of [MOBILE, DESK]) {
    let { ctx, page } = await open(o, 'fr', 'etudes-geotechniques');
    const hit = await page.evaluate(() => {
      const c = document.querySelector('section.show .chipf').getBoundingClientRect();
      return [...document.querySelectorAll('section.show .pa svg text')].filter(t => { const r = t.getBoundingClientRect(); return r.left < c.right && r.right > c.left && r.top < c.bottom && r.bottom > c.top; }).map(t => t.textContent);
    });
    assert.deepEqual(hit, [], 'étiquette posée sur les noms des couches');
    await ctx.close();
    ({ ctx, page } = await open(o, 'fr', 'accueil'));
    const cut = await page.evaluate(() => [...document.querySelectorAll('.svc .art')].map(e => e.clientWidth - e.firstElementChild.getBoundingClientRect().width));
    assert.ok(cut.length && cut.every(x => Math.abs(x) < 2), `illustrations incomplètes : ${cut}`);
    await ctx.close();
  }
});

test('ordinateur : un seul bouton corail visible, texte du bouton centré', { skip: !!process.env.LEG_THEME }, async () => {
  const { ctx, page } = await open(DESK, 'fr', 'accueil');
  const coral = () => page.evaluate(() => [...document.querySelectorAll('.btn.pri')].filter(e => { const r = e.getBoundingClientRect(); return r.width && r.top >= 0 && r.bottom <= innerHeight && getComputedStyle(e).backgroundColor === 'rgb(200, 71, 58)'; }).length);
  await page.waitForFunction(() => document.querySelector('.hd>.btn.pri').classList.contains('calm'));
  assert.equal(await coral(), 1);
  await page.locator('.cta').scrollIntoViewIfNeeded();
  await page.waitForFunction(() => !document.querySelector('.hd>.btn.pri').classList.contains('calm'));
  assert.equal(await coral(), 1);
  const d = await page.evaluate(() => { const e = document.querySelector('.hd>.btn.pri'), x = document.createRange(); x.selectNodeContents(e); const a = e.getBoundingClientRect(), t = x.getBoundingClientRect(); return (t.left - a.left) - (a.right - t.right); });
  assert.ok(Math.abs(d) < 1.5, `texte décentré de ${d} px`);
  await ctx.close();
});

test('couleurs : bleu ISO réservé aux certifications, un seul vert WhatsApp', () => {
  const css = fs.readFileSync(path.join(ROOT, 'src/assets/site.css'), 'utf8');
  const blue = css.split('}').filter(x => /#3F6FB5|var\(--iso\)/i.test(x) && !/--iso:|\.mini\.iso|\.badge \.iso|\.certc\.a|\.svc\.cert/.test(x));
  assert.deepEqual(blue.map(x => x.trim()), []);
  assert.ok(!/#1f9d55|#25D366/i.test(css), 'autre vert WhatsApp');
});
