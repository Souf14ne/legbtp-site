// Tests de validation : HTML valide, 0 lien cassé, accessibilité (axe-core, WCAG 2.1 AA) sur toutes les pages.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { ROOT, LANGS, build, serve, browser, newPage, allPages, url } from '../helpers.mjs';

const fails = [];
const check = (ok, msg) => { if (!ok) fails.push(msg); };
const step = s => console.log('\n▶ ' + s);

// 1. HTML valide (version finale du site)
step('HTML valide (html-validate) sur la version finale');
const prod = build('prod', '/');
try {
  execFileSync(path.join(ROOT, 'node_modules/.bin/html-validate'), ['-f', 'text', prod], { stdio: 'pipe' });
  console.log('  ok');
} catch (e) { const out = e.stdout.toString(); console.log(out.slice(0, 3000)); fails.push('HTML invalide'); }

// 2. Liens et fichiers internes : chaque adresse doit exister
step('Liens internes et fichiers (0 lien cassé)');
const pages = [];
(function walk(d) { for (const f of fs.readdirSync(d)) { const p = path.join(d, f); fs.statSync(p).isDirectory() ? walk(p) : f.endsWith('.html') && pages.push(p); } })(prod);
let links = 0;
const exists = u => {
  const p = decodeURIComponent(u.split(/[?#]/)[0]);
  const f = path.join(prod, p);
  return fs.existsSync(f) && (fs.statSync(f).isFile() || fs.existsSync(path.join(f, 'index.html')));
};
for (const p of pages) {
  const h = fs.readFileSync(p, 'utf8');
  for (const m of h.matchAll(/(?:href|src)="(\/[^"]*)"/g)) { links++; check(exists(m[1]), `${path.relative(prod, p)} : lien cassé ${m[1]}`); }
  for (const m of h.matchAll(/(?:href|src|content)="https:\/\/legbtp\.ma(\/[^"]*)"/g)) { links++; check(exists(m[1]), `${path.relative(prod, p)} : adresse finale inexistante ${m[1]}`); }
}
for (const m of fs.readFileSync(path.join(prod, 'sitemap.xml'), 'utf8').matchAll(/https:\/\/legbtp\.ma(\/[^<"]*)/g)) { links++; check(exists(m[1]), `sitemap : ${m[1]}`); }
console.log(`  ${links} liens vérifiés`);

// 3. Accessibilité : axe-core sur chaque page, dans chaque langue, mobile et ordinateur
step('Accessibilité WCAG 2.1 AA (axe-core) : toutes les pages × 3 langues × 2 tailles × clair et sombre');
const axe = fs.readFileSync(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8');
const { srv, origin } = await serve(build('test'));
const b = await browser();
let n = 0;
for (const [vp, scheme] of [[{ width: 390, height: 844 }, 'light'], [{ width: 1280, height: 900 }, 'light'], [{ width: 390, height: 844 }, 'dark'], [{ width: 1280, height: 900 }, 'dark']]) {
  const { ctx, page } = await newPage(b, { viewport: vp, colorScheme: scheme, reducedMotion: 'reduce' });
  for (const [v, ls] of allPages()) for (const l of ls) {
    await page.goto(origin + url(l, v));
    await page.waitForFunction(() => !document.documentElement.classList.contains('pre'));
    await page.addScriptTag({ content: axe });
    const r = await page.evaluate(() => axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] }));
    n++;
    for (const x of r.violations) check(false, `${l} ${v} (${vp.width}px, ${scheme === 'dark' ? 'sombre' : 'clair'}) : ${x.id} · ${x.help} · ${x.nodes.slice(0, 2).map(nd => nd.target.join(' ')).join(' | ')}`);
  }
  await ctx.close();
}
await b.close(); srv.close();
console.log(`  ${n} pages analysées`);

console.log(fails.length ? `\n✗ ${fails.length} problème(s) :\n- ` + fails.slice(0, 60).join('\n- ') : '\n✓ Validation réussie');
process.exit(fails.length ? 1 : 0);
