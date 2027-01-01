// Tests unitaires des règles du formulaire de devis : node --test tests/unit/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const R = createRequire(import.meta.url)('../../src/assets/rules.js');

test('téléphone marocain valide, avec ou sans indicatif', () => {
  for (const v of ['0612345678', '06 12 34 56 78', '06.12.34.56.78', '0522524843', '0712345678',
                   '+212612345678', '+212 6 12 34 56 78', '+2120612345678', '00212612345678'])
    assert.deepEqual(R.telInfo(v), { ok: v.includes('0522') ? '+212522524843' : v.startsWith('07') ? '+212712345678' : '+212612345678' }, v);
});
test('téléphone : chiffre oublié ou en trop', () => {
  assert.deepEqual(R.telInfo('061234567'), { e: 'tel_short', n: 1 });
  assert.deepEqual(R.telInfo('0612345'), { e: 'tel_short', n: 3 });
  assert.deepEqual(R.telInfo('06123456789'), { e: 'tel_long', n: 1 });
  assert.deepEqual(R.telInfo('+21261234567890'), { e: 'tel_long', n: 2 });
});
test('téléphone : vide, lettres, mauvais préfixe', () => {
  assert.deepEqual(R.telInfo(''), { e: 'req_tel' });
  assert.deepEqual(R.telInfo('06 12 AB 56 78'), { e: 'tel_chars' });
  assert.deepEqual(R.telInfo('06+12'), { e: 'tel_chars' });
  assert.deepEqual(R.telInfo('0812345678'), { e: 'tel_prefix' });
  assert.deepEqual(R.telInfo('612345678'), { e: 'tel_short', n: 1 });
});
test('téléphone étranger : 8 à 15 chiffres', () => {
  assert.deepEqual(R.telInfo('+33 6 12 34 56 78'), { ok: '+33612345678' });
  assert.deepEqual(R.telInfo('0033612345678'), { ok: '+33612345678' });
  assert.deepEqual(R.telInfo('+3312'), { e: 'tel_intl' });
  assert.equal(R.telInfo('+1234567890123456').e, 'tel_long');
});
test('mise en forme du téléphone pendant la saisie', () => {
  assert.equal(R.fmtTel('0612345678'), '06 12 34 56 78');
  assert.equal(R.fmtTel('+2120612345678'), '+212 6 12 34 56 78');
  assert.equal(R.fmtTel('+33 612'), '+33 612');
});
test('e-mail : format', () => {
  for (const v of ['karim@lab.ma', 'k.el-alaoui+devis@sub.domaine.co.ma']) assert.ok(R.RE_MAIL.test(v), v);
  for (const v of ['karim@', 'karim@lab', 'ka..rim@lab.ma', 'karim lab@lab.ma', '@lab.ma', 'karim@lab.m'])
    assert.ok(!R.RE_MAIL.test(v), v);
});
test('e-mail : suggestion de faute de frappe', () => {
  assert.equal(R.suggest('karim@gmial.com'), 'karim@gmail.com');
  assert.equal(R.suggest('karim@hotmial.fr'), 'karim@hotmail.fr');
  assert.equal(R.suggest('karim@gmail.com'), '');
  assert.equal(R.suggest('karim@legbtp.ma'), '');
});
test('nom : lettres de toutes les langues, apostrophes, tirets', () => {
  for (const v of ['Karim El Alaoui', 'Aït-Ben Haddou', "N'Diaye", 'كريم العلوي', 'Zoé']) assert.ok(R.NAME.test(v), v);
  for (const v of ['123', '-Karim', 'Karim@', 'K4rim']) assert.ok(!R.NAME.test(v), v);
});

test('satisfaction : quand une réponse est à traiter, et références acceptées', () => {
  const { toCall, REF } = R;
  assert.ok(toCall({ note: '3' })); assert.ok(!toCall({ note: '4', delai: 'Oui' }));
  assert.ok(toCall({ note: '5', delai: 'Non' })); assert.ok(toCall({ note: '5', rappel: 'Oui' }));
  assert.ok(!toCall({ note: '4', delai: 'Avec un léger retard' }));
  assert.ok(REF.test('2027/014-A')); assert.ok(!REF.test('<b>')); assert.ok(!REF.test('a'.repeat(41)));
});
