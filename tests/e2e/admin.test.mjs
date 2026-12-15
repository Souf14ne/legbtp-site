// Test d'intégration de l'éditeur du blog (/admin/) : rédaction d'un article par formulaire,
// aperçu identique au site, brouillon, changement de statut, publication, puis construction du site.
// L'éditeur tourne sur une copie locale du dépôt (serveur decap-server en mode git), sans toucher GitHub.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { ROOT, BASE, serve, browser, newPage } from '../helpers.mjs';

const req = createRequire(import.meta.url);
const repo = fs.mkdtempSync(path.join(os.tmpdir(), 'cms-repo-'));
const out = path.join(ROOT, 'test-results', 'dist-admin');
const git = (...a) => execFileSync('git', ['-C', repo, '-c', 'user.name=test', '-c', 'user.email=test@example.com', ...a], { encoding: 'utf8' });
let srv, origin, b, decap, decapLog = '';

before(async () => {
  // copie de travail : les articles actuels, commités sur main
  fs.cpSync(path.join(ROOT, 'content'), path.join(repo, 'content'), { recursive: true });
  execFileSync('git', ['init', '-q', '-b', 'main', repo]);
  execFileSync('git', ['-C', repo, 'config', 'user.name', 'test']); execFileSync('git', ['-C', repo, 'config', 'user.email', 'test@example.com']);
  git('add', '-A'); git('commit', '-qm', 'articles');
  // site construit avec la copie locale de Decap CMS (aucun appel extérieur)
  execFileSync('python3', [path.join(ROOT, 'build.py'), '--env', 'test', '--base', BASE, '--url', 'https://souf14ne.github.io/legbtp-site/',
    '--form', 'test@example.com', '--out', out, '--decap', BASE + 'admin/decap/decap-cms.js']);
  fs.cpSync(path.dirname(req.resolve('decap-cms/dist/decap-cms.js')), path.join(out, 'admin/decap'), { recursive: true });
  decap = spawn(process.execPath, [req.resolve('decap-server/dist/index.js')], { env: { ...process.env, MODE: 'git', GIT_REPO_DIRECTORY: repo, PORT: '8081', GIT_AUTHOR_NAME: 'test', GIT_AUTHOR_EMAIL: 'test@example.com', GIT_COMMITTER_NAME: 'test', GIT_COMMITTER_EMAIL: 'test@example.com' }, stdio: ['ignore', 'pipe', 'pipe'] });
  decap.stdout.on('data', d => { decapLog += d; }); decap.stderr.on('data', d => { decapLog += d; });
  for (let i = 0; i < 50; i++) {
    try { const r = await fetch('http://localhost:8081/api/v1', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{"action":"info"}' }); if (r.ok) break; } catch (e) { /* démarrage */ }
    await new Promise(r => setTimeout(r, 200));
  }
  ({ srv, origin } = await serve(out));
  b = await browser();
});
after(async () => { await b?.close(); srv?.close(); decap?.kill(); fs.rmSync(repo, { recursive: true, force: true }); });

test('éditeur : écrire, prévisualiser, enregistrer en brouillon, publier', async () => {
  const { ctx, page, errors } = await newPage(b, { viewport: { width: 1500, height: 950 }, locale: 'fr-FR' });
  const admin = origin.replace('127.0.0.1', 'localhost') + BASE + 'admin/';
  await page.goto(admin);
  const login = page.locator('button:has-text("Se connecter")');
  await login.or(page.locator('text=Articles du blog')).first().waitFor();
  if (await login.count()) await login.click();
  await page.locator('text=Articles du blog').first().waitFor();
  await page.locator('text=Prix d\'une étude de sol au Maroc').first().waitFor(); // articles existants listés par leur titre

  await page.goto(admin + '#/collections/blog/new');
  await page.getByLabel(/Adresse de l'article/).fill('essai-proctor-maroc');
  await page.getByLabel('Titre de l\'article', { exact: true }).first().fill('Essai Proctor au Maroc : à quoi sert-il ?');
  await page.getByLabel(/Résumé pour la liste/).first().fill('Le compactage expliqué simplement.');
  const add = async label => { await page.locator('text=Ajouter une entrée de type bloc').first().click(); await page.getByRole('menuitem', { name: label }).first().click(); };
  await add('Partie (grand titre + entrée du sommaire)');
  await page.getByLabel('Titre de la partie', { exact: true }).last().fill('À quoi sert l\'essai ?');
  await add('Paragraphe');
  await page.getByLabel('Texte', { exact: true }).last().fill('Il mesure la **densité maximale** d\'un sol.');
  await add('Tableau');
  await page.getByLabel('Contenu du tableau').last().fill('Couche\tCompacité\nRemblai\t[95 % OPN]');

  // aperçu : le moteur du site, en direct
  const prev = page.frameLocator('iframe').first();
  await prev.locator('h2#s1').waitFor();
  assert.equal(await prev.locator('section.show h1').innerText(), 'Essai Proctor au Maroc : à quoi sert-il ?');
  assert.equal(await prev.locator('.prose strong').first().innerText(), 'densité maximale');
  assert.equal(await prev.locator('.bud').innerText(), '95 % OPN');
  assert.equal(await prev.locator('.post h3').innerText(), 'Essai Proctor au Maroc : à quoi sert-il ?', 'vignette du blog');

  // brouillon : enregistré à part, rien n'est publié
  await page.locator('button:has-text("Enregistrer")').first().click();
  await page.locator('text=Statut: Brouillon').waitFor({ timeout: 20000 }).catch(async e => {
    await page.screenshot({ path: path.join(ROOT, 'test-results', 'admin-echec.png') });
    console.log('--- page ---\n' + (await page.locator('body').innerText()).slice(0, 1500) + '\n--- serveur ---\n' + decapLog.slice(-3000) + '\n--- erreurs ---\n' + errors.join('\n'));
    throw e;
  });
  assert.match(git('branch'), /cms\/blog\/essai-proctor-maroc/);
  assert.ok(!fs.existsSync(path.join(repo, 'content/blog/essai-proctor-maroc.json')), 'le brouillon ne doit pas être publié');

  // prêt, puis publication
  await page.locator('text=Statut: Brouillon').click();
  await page.getByRole('menuitem', { name: 'Prêt' }).click();
  await page.locator('text=Statut: Prêt').waitFor();
  await page.locator('text=/^Publier$/').first().click();
  page.on('dialog', d => d.accept());
  await page.getByRole('menuitem', { name: 'Publier maintenant' }).click();
  let saved = null;
  for (let i = 0; i < 60 && !saved; i++) {
    try { saved = JSON.parse(git('show', 'main:content/blog/essai-proctor-maroc.json')); } catch (e) { await page.waitForTimeout(250); }
  }
  assert.ok(saved, 'article publié sur la branche principale');
  assert.equal(saved.fr.title, 'Essai Proctor au Maroc : à quoi sert-il ?');
  assert.deepEqual(saved.fr.blocks.map(x => x.type), ['section', 'paragraph', 'table']);
  assert.match(saved.date, /^\d{4}-\d{2}-\d{2}$/, 'date de publication remplie automatiquement');
  assert.deepEqual(errors.filter(e => !/404|Failed to load resource/.test(e)), []);
  await ctx.close();

  // le site construit avec ce contenu contient la nouvelle page
  const dist = path.join(ROOT, 'test-results', 'dist-admin-site');
  execFileSync('python3', [path.join(ROOT, 'build.py'), '--env', 'test', '--base', BASE, '--url', 'https://souf14ne.github.io/legbtp-site/',
    '--form', 'test@example.com', '--out', dist, '--content', path.join(repo, 'content/blog')]);
  const h = fs.readFileSync(path.join(dist, 'fr/essai-proctor-maroc/index.html'), 'utf8');
  assert.match(h, /<strong>densité maximale<\/strong>/);
  assert.match(fs.readFileSync(path.join(dist, 'fr/blog/index.html'), 'utf8'), /fr\/essai-proctor-maroc\//);
});
