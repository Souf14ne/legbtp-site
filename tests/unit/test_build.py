"""Tests unitaires du générateur : python3 -m unittest discover -s tests/unit"""
import html, json, re, subprocess, sys, tempfile, unittest, xml.etree.ElementTree as ET
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
LANGS = ["fr", "en", "ar"]


def build(env, base, url, *extra):
    out = Path(tempfile.mkdtemp()) / "dist"
    subprocess.run([sys.executable, str(ROOT / "build.py"), "--env", env, "--base", base, "--url", url,
                    "--form", "test@example.com", "--out", str(out), *extra], check=True, capture_output=True)
    return out


class Donnees(unittest.TestCase):
    site = json.loads((ROOT / "src/data/site.json").read_text(encoding="utf-8"))
    tpl = (ROOT / "src/template.html").read_text(encoding="utf-8")

    def test_chaque_vue_a_une_description_dans_les_3_langues(self):
        views = set(re.findall(r'<section data-view="([^"]+)">', self.tpl)) | {k for k in self.site["legal"] if k not in ("form_note", "footer")}
        for v in views:
            d = self.site["descriptions"].get(v)
            self.assertIsNotNone(d, v)
            self.assertEqual(len(d), 3, v)
            for x in d:
                self.assertTrue(40 <= len(x) <= 200, f"{v}: description de {len(x)} caractères")

    def test_toutes_les_phrases_ajoutees_existent_en_3_langues(self):
        def walk(o, path):
            if isinstance(o, list) and len(o) >= 3 and all(isinstance(x, str) for x in o[-3:]) and len(o) <= 4:
                for x in o[-3:]:
                    self.assertTrue(x.strip(), path)
            elif isinstance(o, dict):
                for k, v in o.items():
                    walk(v, f"{path}.{k}")
            elif isinstance(o, list):
                for i, v in enumerate(o):
                    walk(v, f"{path}[{i}]")
        walk(self.site["legal"], "legal")

    def test_villes(self):
        c = self.site["cities_list"]
        self.assertEqual([x[0] for x in c[:3]], ["Casablanca", "Fès", "Marrakech"])
        self.assertEqual(len({x[0] for x in c}), len(c), "ville en double")
        for x in c:
            self.assertEqual(len(x), 3)


class Documents(unittest.TestCase):
    docs = json.loads((ROOT / "src/data/documents.json").read_text(encoding="utf-8"))
    dir = ROOT / "src/assets/docs"

    def test_fichiers_conformes_a_la_liste(self):
        self.assertEqual({d["slug"] + ".pdf" for d in self.docs}, {f.name for f in self.dir.glob("*.pdf")})
        for d in self.docs:
            self.assertRegex(d["slug"], r"^[a-z0-9-]+$")
            self.assertEqual(len(d["names"]), 3)
            f = self.dir / (d["slug"] + ".pdf")
            self.assertEqual(f.read_bytes()[:5], b"%PDF-")
            self.assertEqual(f.stat().st_size, d["bytes"], d["slug"])
            self.assertLess(d["bytes"], 3_000_000, "PDF trop lourd : relancer tools/prepare_documents.py")
            self.assertEqual({f"{i}.webp" for i in range(1, len(d["pages"]) + 1)}, {x.name for x in (self.dir / d["slug"]).iterdir()})


class Generation(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.test = build("test", "/legbtp-site/", "https://souf14ne.github.io/legbtp-site/")
        cls.prod = build("prod", "/", "https://legbtp.ma/")

    def articles(self):
        out = {}
        for f in sorted((ROOT / "content/blog").glob("*.json")):
            a = json.loads(f.read_text(encoding="utf-8"))
            out[a["slug"]] = [l for l in LANGS if str((a.get(l) or {}).get("title") or "").strip()]
        return out

    def pages(self, out):
        return sorted(p for p in out.rglob("index.html") if p.parent != out and p.parent.name != "admin")

    def test_nombre_de_pages(self):
        site = json.loads((ROOT / "src/data/site.json").read_text(encoding="utf-8"))
        legal = [k for k in site["legal"] if k not in ("form_note", "footer")]
        views = len(re.findall(r'<section data-view="', (ROOT / "src/template.html").read_text())) + len(legal)
        arts = sum(len(langs) for langs in self.articles().values())
        for out in (self.test, self.prod):
            self.assertEqual(len(self.pages(out)), views * 3 + arts)
            for f in ("index.html", "404.html", "sitemap.xml", "robots.txt", "llms.txt", "site.webmanifest"):
                self.assertTrue((out / f).exists(), f)

    def test_balises_de_chaque_page(self):
        for out, env in ((self.test, "test"), (self.prod, "prod")):
            for p in self.pages(out):
                h = p.read_text(encoding="utf-8")
                rel = p.relative_to(out).as_posix()
                lang = rel.split("/")[0]
                self.assertNotIn("{{", h, rel)
                self.assertIn(f'<html lang="{lang}"', h, rel)
                self.assertIn('dir="rtl"' if lang == "ar" else 'dir="ltr"', h, rel)
                title = re.search(r"<title>(.*?)</title>", h).group(1)
                self.assertTrue(10 <= len(html.unescape(title)) <= 70, f"{rel}: titre {title!r} trop long pour Google")
                canon = re.search(r'<link rel="canonical" id="canon" href="([^"]+)"', h).group(1)
                self.assertEqual(canon, "https://legbtp.ma/" + rel.replace("index.html", ""), rel)
                slug = rel.split("/")[1] if rel.count("/") > 1 else ""
                for x in self.articles().get(slug, LANGS) + ["x-default"]:
                    self.assertIn(f'hreflang="{x}"', h, rel)
                robots = re.search(r'<meta name="robots" content="([^"]+)"', h).group(1)
                self.assertEqual(robots.startswith("noindex"), env == "test", rel)
                self.assertEqual('class="demo"' in h, env == "test", rel)
                ld = re.search(r'<script type="application/ld\+json" id="ld">(.*?)</script>', h, re.S).group(1)
                self.assertEqual(json.loads(ld)["@graph"][0]["name"], "LEG BTP")
                self.assertEqual(h.count('class="show"'), 1, rel)
                self.assertNotIn('href="#', re.sub(r'data-to="[^"]*"', "", h.split("<script>window.LEG")[0]).replace('href="#main"', ""), rel)

    def test_sitemap_et_robots(self):
        sm = ET.parse(self.prod / "sitemap.xml").getroot()
        locs = [u.find("{http://www.sitemaps.org/schemas/sitemap/0.9}loc").text for u in sm]
        self.assertEqual(len(locs), len(self.pages(self.prod)))
        self.assertTrue(all(l.startswith("https://legbtp.ma/") for l in locs))
        self.assertIn("Sitemap: https://legbtp.ma/sitemap.xml", (self.prod / "robots.txt").read_text())
        self.assertNotIn("Sitemap:", (self.test / "robots.txt").read_text())

    def test_editeur_du_blog(self):
        for out in (self.test, self.prod):
            h = (out / "admin/index.html").read_text(encoding="utf-8")
            self.assertIn('content="noindex, nofollow"', h)
            self.assertIn('"repo": "Souf14ne/legbtp-site"', h)
            self.assertNotIn("{{", h)
            # connexion des rédacteurs par e-mail + mot de passe (DecapBridge, PKCE)
            self.assertIn('"name": "git-gateway"', h)
            self.assertIn('"auth_type": "pkce"', h)
            self.assertIn('/sites/c0624f58-e0de-49e7-8e38-c84e2a1b0594/pkce', h)
            self.assertIn('"gateway_url": "https://gateway.decapbridge.com"', h)
            for f in ("cms.js", "render.js", "art.js"):
                self.assertTrue((out / "admin" / f).exists(), f)
            art = (out / "admin/art.js").read_text(encoding="utf-8")
            self.assertTrue(art.startswith("var LEGART=") and "return {IC:IC,CV:CV,av:av}" in art)
        self.assertIn("Disallow: /admin/", (self.prod / "robots.txt").read_text())

    def test_regles_du_formulaire_incluses(self):
        js = (self.prod / "assets/app.js").read_text(encoding="utf-8")
        self.assertTrue(js.startswith("/* Règles de saisie"))
        self.assertIn("LEGRULES", js)


class ThemeLithos(unittest.TestCase):
    """v2 bis : même site, habillage « Lithos » (--theme lithos)."""

    @classmethod
    def setUpClass(cls):
        cls.v2 = build("test", "/legbtp-site/", "https://souf14ne.github.io/legbtp-site/")
        cls.bis = build("test", "/legbtp-site/v2bis/", "https://souf14ne.github.io/legbtp-site/v2bis/", "--theme", "lithos")

    def test_memes_pages_que_la_v2(self):
        rel = lambda d: sorted(str(p.relative_to(d)) for p in d.rglob("index.html"))
        self.assertEqual(rel(self.v2), rel(self.bis))

    def test_habillage_applique_partout(self):
        self.assertTrue((self.bis / "assets/theme.css").exists())
        self.assertIn("lampe qui révèle le sous-sol", (self.bis / "assets/app.js").read_text(encoding="utf-8"))
        for f in self.bis.rglob("index.html"):
            if "admin" in f.parts:
                continue
            h = f.read_text(encoding="utf-8")
            self.assertIn("th-lithos", h, f)
            self.assertIn('id="lx"', h, f)
            self.assertNotIn("<!--HERO-->", h, f)
            self.assertNotIn("{{", h, f)

    def test_v2_intacte(self):
        self.assertFalse((self.v2 / "assets/theme.css").exists())
        h = (self.v2 / "fr/index.html").read_text(encoding="utf-8")
        self.assertNotIn("th-lithos", h)
        self.assertNotIn('id="lx"', h)

    def test_etiquettes_du_sondage_en_3_langues(self):
        t = json.loads((ROOT / "src/themes/lithos/theme.json").read_text(encoding="utf-8"))
        for row in t["i18n"] + t["svg_labels"]:
            self.assertEqual(len(row), 3)
            self.assertTrue(all(x.strip() for x in row), row)


if __name__ == "__main__":
    unittest.main()
