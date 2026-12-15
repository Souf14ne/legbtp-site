// Tests d'intégration : chaque page, dans chaque langue, dans un vrai navigateur.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { build, serve, browser, newPage, allPages, url } from '../helpers.mjs';

let srv, origin, b;
const V = allPages();
before(async () => { ({ srv, origin } = await serve(build('test'))); b = await browser(); });
after(async () => { await b?.close(); srv?.close(); });

// textes identiques en français et dans l'autre langue, mais qui ne sont pas à traduire
const SAME = /^(Classification$|\d+\. Force majeure$|Langue · Language|Phase \d · Investigations|LEG BTP|\+212|0\d|[\d\s.,:+\-–/%()]+$|NM ISO|ISO|LAB|SEMAC|AL 112|contact@|Laboratoire des Experts en Géotechnique|38, rue 1|MPa|G[1-5]|NF P|CBR|MASW|Cross Hole|Proctor|LCPC|Lugeon|Ménard|Lefranc)/;

async function visible(page) {
  return page.evaluate(() => {
    const parts = [document.querySelector('section.show'), document.querySelector('header'), document.querySelector('footer')];
    return parts.filter(Boolean).map(e => { const c = e.cloneNode(true); c.querySelectorAll('select').forEach(x => x.remove()); document.body.appendChild(c); const t = c.innerText; c.remove(); return t; }).join('\n').split('\n').map(s => s.trim()).filter(s => s.length >= 12);
  });
}

for (const [v, LANGS] of V) {
  test(`page « ${v} » (${LANGS.join(', ')})`, async () => {
    const { ctx, page, errors } = await newPage(b, { viewport: { width: 390, height: 844 } });
    const fr = new Set();
    for (const l of LANGS) {
      const r = await page.goto(origin + url(l, v));
      assert.equal(r.status(), 200, `${l} ${v} : statut HTTP`);
      await page.waitForFunction(() => !document.documentElement.classList.contains('pre'));
      const s = await page.evaluate(() => ({
        lang: document.documentElement.lang, dir: document.documentElement.dir,
        show: [...document.querySelectorAll('section.show')].map(x => x.dataset.view),
        h1: document.querySelector('section.show h1')?.innerText.trim(),
        title: document.title, desc: document.querySelector('meta[name=description]').content,
        over: document.documentElement.scrollWidth - innerWidth,
        badLinks: [...document.querySelectorAll('a[href^="/legbtp-site/"]')].map(a => a.getAttribute('href'))
          .filter(h => !h.includes('/assets/') && !h.startsWith('/legbtp-site/' + document.documentElement.lang + '/')),
      }));
      assert.equal(s.lang, l); assert.equal(s.dir, l === 'ar' ? 'rtl' : 'ltr');
      assert.deepEqual(s.show, [v], `${l} ${v} : une seule vue affichée`);
      assert.ok(s.h1, `${l} ${v} : titre H1 vide`);
      assert.match(s.title, /LEG BTP/); assert.ok(s.desc.length > 40);
      assert.ok(s.over <= 0, `${l} ${v} : la page déborde de ${s.over} px sur mobile`);
      assert.deepEqual(s.badLinks, [], `${l} ${v} : liens vers une autre langue`);
      const lines = await visible(page);
      if (l === 'fr') lines.forEach(x => fr.add(x));
      else {
        const left = [...new Set(lines.filter(x => fr.has(x) && /\p{L}{3}/u.test(x) && !SAME.test(x)))];
        assert.deepEqual(left, [], `${l} ${v} : texte resté en français`);
      }
    }
    assert.deepEqual(errors, [], `${v} : erreurs JavaScript`);
    await ctx.close();
  });
}
