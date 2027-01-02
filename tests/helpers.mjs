// Outils communs aux tests : construction du site, petit serveur local, navigateur.
import { execFileSync } from 'node:child_process';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const LANGS = ['fr', 'en', 'ar'];
export const BASE = '/legbtp-site/';

// LEG_THEME=lithos : mêmes tests sur la v2 bis (habillage « Lithos »)
export const THEME = process.env.LEG_THEME || '';
export function build(env = 'test', base = BASE, content = null) {
  const out = path.join(ROOT, 'test-results', `dist-${env}` + (THEME ? '-' + THEME : '') + (content ? '-' + path.basename(content) : ''));
  execFileSync('python3', [path.join(ROOT, 'build.py'), '--env', env, '--base', base,
    '--url', env === 'test' ? 'https://souf14ne.github.io/legbtp-site/' : 'https://legbtp.ma/',
    '--form', 'test@example.com', '--out', out].concat(content ? ['--content', content] : [], THEME ? ['--theme', THEME] : []));
  return out;
}

export function views() {
  const tpl = fs.readFileSync(path.join(ROOT, 'src/template.html'), 'utf8');
  const site = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/data/site.json'), 'utf8'));
  return [...tpl.matchAll(/<section data-view="([^"]+)">/g)].map(m => m[1])
    .concat(Object.keys(site.legal || {}).filter(k => !['form_note', 'footer'].includes(k)));
}

// articles du blog (content/blog/*.json) et leurs langues publiées (titre rempli)
export function articles() {
  const dir = path.join(ROOT, 'content/blog');
  return fs.readdirSync(dir).filter(f => f.endsWith('.json')).sort().map(f => {
    const a = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
    return { slug: a.slug, langs: LANGS.filter(l => a[l] && String(a[l].title || '').trim()), data: a };
  });
}

// toutes les pages du site : [vue, langues]
export function allPages() {
  return views().map(v => [v, LANGS]).concat(articles().map(a => [a.slug, a.langs]));
}

export const url = (l, v) => `${BASE}${l}/` + (v === 'accueil' ? '' : v + '/');

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.ico': 'image/x-icon',
  '.xml': 'application/xml', '.txt': 'text/plain; charset=utf-8', '.webmanifest': 'application/manifest+json', '.pdf': 'application/pdf' };

// sert dist/ sous /legbtp-site/ comme GitHub Pages (404.html si la page n'existe pas)
export function serve(dir, base = BASE) {
  return new Promise(res => {
    const srv = http.createServer((req, rsp) => {
      let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
      if (!p.startsWith(base)) { rsp.writeHead(404); return rsp.end(); }
      let f = path.join(dir, p.slice(base.length));
      if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
      let code = 200;
      if (!fs.existsSync(f)) { f = path.join(dir, '404.html'); code = 404; }
      rsp.writeHead(code, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' });
      fs.createReadStream(f).pipe(rsp);
    }).listen(0, '127.0.0.1', () => res({ srv, origin: `http://127.0.0.1:${srv.address().port}` }));
  });
}

export async function browser() {
  return chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
}

// page neuve, sans polices Google (hors ligne) ni vrai envoi de formulaire
export async function newPage(b, opts = {}) {
  const ctx = await b.newContext(opts);
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, r => r.fulfill({ status: 200, body: '' }));
  const sent = [];
  await ctx.route('https://formsubmit.co/**', async r => {
    sent.push(JSON.parse(r.request().postData() || '{}'));
    // ok, fail (refus immédiat), slow (accord après 2,5 s), late-fail (refus après 2,5 s), cut (coupure après 1,5 s), silent (jamais de réponse)
    const mode = ctx._formMode || 'ok', ko = mode === 'fail' || mode === 'late-fail';
    if (mode === 'silent') return;
    if (mode === 'slow' || mode === 'late-fail') await new Promise(x => setTimeout(x, 2500));
    if (mode === 'cut') { await new Promise(x => setTimeout(x, 1500)); return r.abort('connectionreset').catch(() => {}); }
    await r.fulfill({ status: ko ? 500 : 200, contentType: 'application/json', body: JSON.stringify({ success: ko ? 'false' : 'true' }) }).catch(() => {});
  });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  return { ctx, page, errors, sent };
}
