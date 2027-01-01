#!/usr/bin/env python3
"""Construit le site statique LEG BTP (v2) dans dist/.

Une page HTML par vue et par langue (/fr/, /en/presentation/, /ar/contact/…),
chacune avec son titre, sa description, son adresse canonique et ses balises
de partage. Le contenu reste celui de la maquette v2 validée.

Usage :
  python3 build.py --env test --base /legbtp-site/ --url https://souf14ne.github.io/legbtp-site/
  python3 build.py --env prod --base / --url https://legbtp.ma/
Option : --form adresse@exemple.com (destinataire du formulaire de devis)
"""
import argparse, html, json, re, shutil, datetime, subprocess, sys
from pathlib import Path

ROOT = Path(__file__).parent
SRC = ROOT / "src"
LANGS = ["fr", "en", "ar"]
LOCALE = {"fr": "fr_MA", "en": "en_US", "ar": "ar_MA"}
CANON = "https://legbtp.ma/"  # adresse définitive, utilisée pour canonical et sitemap
TITLES = {
    "fr": "LEG BTP, laboratoire géotechnique accrédité à Casablanca | Études de sol Maroc",
    "en": "LEG BTP, accredited geotechnical laboratory in Casablanca | Soil studies Morocco",
    "ar": "LEG BTP، مختبر جيوتقني معتمد بالدار البيضاء | دراسات التربة بالمغرب",
}
BLOG = ROOT / "content/blog"
DECAP = "https://unpkg.com/decap-cms@3.19.0/dist/decap-cms.js"
# DecapBridge : connexion des rédacteurs de LEG par e-mail + mot de passe (pas de compte GitHub)
BRIDGE_SITE = "c0624f58-e0de-49e7-8e38-c84e2a1b0594"
CTA_VIEWS = {"accueil", "blog", "certifications", "moyens", "references", "zones"}


def nrm(s):
    return re.sub(r"\s+", " ", s).strip()


def strip_tags(s):
    return html.unescape(re.sub(r"<[^>]+>", "", s))


def doc_info(d):
    """« 24 pages, PDF 2,9 Mo » en français, anglais et arabe."""
    n, b = len(d["pages"]), d["bytes"]
    big = b >= 1_000_000
    num = f"{b / 1e6:.1f}" if big else str(round(b / 1000))
    ar = {1: "صفحة واحدة", 2: "صفحتان"}.get(n, f"{n} صفحات" if n <= 10 else f"{n} صفحة")
    s = "s" if n > 1 else ""
    return [f"{n} page{s}, PDF {num.replace('.', ',')} {'Mo' if big else 'Ko'}",
            f"{n} page{s}, PDF {num} {'MB' if big else 'KB'}",
            f"{ar}، PDF {num.replace('.', ',')} {'ميغابايت' if big else 'كيلوبايت'}"]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--env", choices=["test", "prod"], default="test")
    ap.add_argument("--base", default="/")
    ap.add_argument("--url", default=CANON, help="adresse publique de ce déploiement")
    ap.add_argument("--form", default="", help="destinataire du formulaire")
    ap.add_argument("--out", default=str(ROOT / "dist"))
    ap.add_argument("--content", default=str(BLOG), help="dossier des articles du blog")
    ap.add_argument("--cms-repo", default="Souf14ne/legbtp-site", help="dépôt GitHub où l'éditeur enregistre les articles")
    ap.add_argument("--cms-auth", default="", help="adresse du service de connexion de l'éditeur (relais OAuth GitHub, si --cms-bridge vide)")
    ap.add_argument("--cms-bridge", default=BRIDGE_SITE, help="identifiant du site sur DecapBridge (connexion par e-mail + mot de passe) ; vide = connexion GitHub")
    ap.add_argument("--decap", default=DECAP, help="adresse du script Decap CMS")
    ap.add_argument("--theme", default="", help="habillage optionnel (src/themes/<nom>/), ex. lithos pour la v2 bis")
    a = ap.parse_args()
    base = a.base if a.base.endswith("/") else a.base + "/"
    pub = a.url if a.url.endswith("/") else a.url + "/"
    out = Path(a.out)
    if out.exists():
        shutil.rmtree(out)
    (out / "assets").mkdir(parents=True)

    site = json.loads((SRC / "data/site.json").read_text(encoding="utf-8"))
    tpl = (SRC / "template.html").read_text(encoding="utf-8")
    js = (SRC / "assets/app.js").read_text(encoding="utf-8")
    js = (SRC / "assets/rules.js").read_text(encoding="utf-8") + "\n" + js
    ver = datetime.datetime.now(datetime.timezone.utc).strftime("%Y%m%d%H%M")

    # --- dictionnaire de traduction (repris de la maquette) + nouvelles phrases
    m = re.search(r"^const I18N=(\{.*\});$", js, re.M)
    i18n = json.loads(m.group(1))
    add = {}
    def tr(fr, en, ar):
        k = nrm(fr)
        if k not in i18n:
            add[k] = [en, ar]
    tr(*site["banner"])
    tr(*site["cities_title"])
    for _, names, texts in site["cities"]:
        tr(*names)
        tr(*texts)
    for x in site["satisfaction"]["texts"]:  # fiche de satisfaction client
        tr(*x)
    lg = site["legal"]
    LEGAL = ("mentions-legales", "conditions-generales", "confidentialite")
    for key in LEGAL:
        pg = lg[key]
        tr(*pg["crumb"]); tr(*pg["h1"]); tr(*pg["lead"])
        home = ["Accueil", "Home", "الرئيسية"]
        tr(*[f'<a href="#accueil">{home[i]}</a> / {pg["crumb"][i]}' for i in range(3)])
        for blk in pg["blocks"]:
            tr(*blk[1:])
    tr(*lg["form_note"])
    # documents PDF de la page Certifications (préparés par tools/prepare_documents.py)
    docs = json.loads((SRC / "data/documents.json").read_text(encoding="utf-8"))
    tr(*site["docs_title"])
    for d in docs:
        d["info"] = doc_info(d)
        tr(*[f"<b>{d['names'][i]}</b><span>{d['info'][i]}</span>" for i in range(3)])
    for f in lg["footer"]:
        tr(*f)
    ft = lg["footer"]
    year = datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=1))).year  # année au Maroc (UTC+1), fixée à la construction
    cr = [f"© {year} LEG BTP. Tous droits réservés.", f"© {year} LEG BTP. All rights reserved.", f"© {year} LEG BTP. جميع الحقوق محفوظة."]
    # le bloc .legal est traduit d'un seul tenant (tous ses enfants sont en ligne)
    tr(*[f'<span>{cr[i]}</span><span class="lgl"><a href="#mentions-legales">{ft[0][i]}</a> · <a href="#conditions-generales">{ft[1][i]}</a> · <a href="#confidentialite">{ft[2][i]}</a></span>' for i in range(3)])
    # --- habillage optionnel (v2 bis « Lithos ») : même contenu, autre apparence
    theme = None
    if a.theme:
        tdir = SRC / "themes" / a.theme
        theme = json.loads((tdir / "theme.json").read_text(encoding="utf-8"))
        for x in theme.get("i18n", []) + theme.get("svg_labels", []):
            tr(*x)
        hero = (tdir / "hero.html").read_text(encoding="utf-8")
        tpl = re.sub(r"<!--HERO-->.*?<!--/HERO-->", lambda _: hero, tpl, count=1, flags=re.S)
        tpl = tpl.replace('class="pre"', f'class="pre th-{a.theme}"', 1)
        tpl = tpl.replace('<link rel="stylesheet" href="{{BASE}}assets/site.css?v={{VER}}">',
                          '<link rel="stylesheet" href="{{BASE}}assets/site.css?v={{VER}}">\n'
                          f'<link rel="stylesheet" href="{theme["fonts"]}">\n'
                          '<link rel="stylesheet" href="{{BASE}}assets/theme.css?v={{VER}}">', 1)
        js += "\n" + (tdir / "theme.js").read_text(encoding="utf-8")
    # --- articles du blog : content/blog/*.json, mis en page par src/blog/render.js (le même moteur que l'aperçu de l'éditeur)
    arts = [json.loads(f.read_text(encoding="utf-8")) for f in sorted(Path(a.content).glob("*.json"))]
    rr = subprocess.run(["node", str(SRC / "blog/render.js")], input=json.dumps({"articles": arts, "base": base}),
                        capture_output=True, text=True, encoding="utf-8")
    if rr.returncode:
        sys.exit("Erreur du moteur d'articles :\n" + rr.stderr)
    blog = json.loads(rr.stdout)
    if blog["errors"]:
        sys.exit("Articles à corriger avant publication :\n- " + "\n- ".join(blog["errors"]))
    ARTS = {x["slug"]: x for x in arts}
    clash = set(ARTS) & set(re.findall(r'<section data-view="([^"]+)"', tpl)) | ({"assets", "admin"} & set(ARTS))
    if clash:
        sys.exit("Adresse d'article déjà prise par une page du site : " + ", ".join(sorted(clash)))
    def alangs(slug):
        return [l for l in LANGS if l in blog["pages"][slug]]
    def aseo(x, l):
        a = x[l]
        if a.get("seo_title"):
            return a["seo_title"]
        for c in (a["title"], a.get("short") or ""):
            if c and len(c) + 10 <= 65:
                return c + " | LEG BTP"
        return a["title"][:62].rstrip() + "…"
    artdata = {x["slug"]: {"langs": alangs(x["slug"]), "date": x["date"], "updated": x.get("updated") or x["date"],
                           "title": {l: aseo(x, l) for l in alangs(x["slug"])},
                           "headline": {l: x[l]["title"] for l in alangs(x["slug"])},
                           "summary": {l: x[l].get("description") or x[l].get("summary", "") for l in alangs(x["slug"])}} for x in arts}
    sitedata = {"articles": artdata, "descriptions": site["descriptions"], "seo_titles": site.get("seo_titles", {}), "documents": docs, "doc_ui": site["doc_ui"], "form": site["form"], "satisfaction": site["satisfaction"]["msg"], "cities": site["cities_list"]}
    js = js.replace("/*{{SITEDATA}}*/{}", json.dumps(sitedata, ensure_ascii=False))
    js = js.replace(m.group(0), m.group(0) + "\nObject.assign(I18N," + json.dumps(add, ensure_ascii=False) + ");")
    i18n.update(add)
    (out / "assets/app.js").write_text(js, encoding="utf-8")
    shutil.copy(SRC / "assets/site.css", out / "assets/site.css")
    if theme:
        shutil.copy(SRC / "themes" / a.theme / "theme.css", out / "assets/theme.css")
    shutil.copytree(SRC / "assets/img", out / "assets/img")
    shutil.copytree(SRC / "assets/icons", out / "assets/icons")
    shutil.copytree(SRC / "assets/docs", out / "assets/docs")

    def t(fr, l):
        if l == "fr":
            return fr
        v = i18n.get(nrm(fr))
        return v[0 if l == "en" else 1] if v else fr

    # --- blocs ajoutés au gabarit
    banner = f'<div class="demo">{site["banner"][0]}</div>' if a.env == "test" else ""
    ct = ['<div class="citytx">', f'<h2>{site["cities_title"][0]}</h2>']
    for cls, names, texts in site["cities"]:
        ct.append(f'<article class="{cls}"><h3>{names[0]}</h3><p>{texts[0]}</p></article>')
    ct.append("</div>")
    tpl = tpl.replace("{{YEAR}}", str(year)).replace("{{BANNER}}", banner).replace("{{CITYTEXTS}}", "".join(ct))

    # pages légales (mentions légales, confidentialité) : contenu dans site.json
    def legal_page(key):
        pg = site["legal"][key]
        out_ = [f'<section data-view="{key}">',
                f'<div class="phero"><div class="wrap"><div class="crumb"><a href="#accueil">Accueil</a> / {pg["crumb"][0]}</div>'
                f'<h1>{pg["h1"][0]}</h1><p class="lead">{pg["lead"][0]}</p></div></div>',
                '<div class="band"><div class="wrap"><div class="prose legalp">']
        ul = False
        for kind, fr, *_ in pg["blocks"]:
            if kind == "legend" and a.env != "test":
                continue  # la légende du surlignage n'apparaît que sur le site de test
            if kind == "li" and not ul:
                out_.append('<ul>'); ul = True
            if kind != "li" and ul:
                out_.append('</ul>'); ul = False
            tag = {"box": 'p class="vbox"', "legend": 'p class="tbcl"'}.get(kind, kind)
            out_.append(f"<{tag}>{fr}</{tag.split()[0]}>")
        if ul:
            out_.append('</ul>')
        out_.append('</div></div></div></section>')
        return "\n".join(out_)
    tpl = tpl.replace("{{LEGAL}}", "\n\n".join(legal_page(k) for k in ("mentions-legales", "conditions-generales", "confidentialite")))
    if a.env == "prod" and 'class="tbc"' in tpl:
        print("ATTENTION : des informations surlignées « à compléter par LEG » restent dans les pages légales")
    tpl = tpl.replace("{{FORMNOTE}}", site["legal"]["form_note"][0])
    tpl = tpl.replace("{{BLOGLIST}}", "<!--BLOGLIST-->")

    views = re.findall(r'<section data-view="([^"]+)">', tpl)
    h1 = {}
    for v in views:
        sec = re.search(rf'<section data-view="{v}">(.*?)</section>', tpl, re.S).group(1)
        h1[v] = nrm(strip_tags(re.search(r"<h1[^>]*>(.*?)</h1>", sec, re.S).group(1)))

    def url(v, l, root=base):
        return f"{root}{l}/" + ("" if v == "accueil" else v + "/")

    def page(v, l, noindex=False):
        art = ARTS.get(v)
        hl = alangs(v) if art else LANGS
        st = site.get("seo_titles", {}).get(v)
        if art:
            title, desc = artdata[v]["title"][l], artdata[v]["summary"][l]
        else:
            title = st[LANGS.index(l)] if st else (TITLES[l] if v == "accueil" else f"{t(h1[v], l)} | LEG BTP")
            desc = site["descriptions"][v][LANGS.index(l)]
        canon = url(v, l, CANON)
        here = url(v, l, pub)
        img = f"{pub}assets/img/og-{l}.jpg"
        robots = "noindex, nofollow" if (a.env == "test" or noindex) else "index, follow, max-image-preview:large"
        e = html.escape
        head = [
            '<meta charset="utf-8">',
            # évite le saut de mise en page avant que le script ait rempli la page (3 s max)
            '<style>html.pre body{opacity:0;animation:legshow 0s 3s forwards}@keyframes legshow{to{opacity:1}}</style>',
            '<noscript><style>html.pre body{opacity:1;animation:none}</style></noscript>',
            '<meta name="viewport" content="width=device-width, initial-scale=1">',
            f"<title>{e(title)}</title>",
            f'<meta name="description" content="{e(desc)}">',
            f'<meta name="robots" content="{robots}">',
            f'<link rel="canonical" id="canon" href="{canon}">',
        ]
        for x in hl:
            head.append(f'<link rel="alternate" hreflang="{x}" id="hl-{x}" href="{url(v, x, CANON)}">')
        head += [
            f'<link rel="alternate" hreflang="x-default" id="hl-x" href="{url(v, "fr", CANON)}">',
            '<meta property="og:type" content="website">',
            '<meta property="og:site_name" content="LEG BTP">',
            f'<meta property="og:title" content="{e(title)}">',
            f'<meta property="og:description" content="{e(desc)}">',
            f'<meta property="og:url" content="{here}">',
            f'<meta property="og:image" content="{img}">',
            '<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">',
            f'<meta property="og:locale" id="ogl" content="{LOCALE[l]}">',
        ] + [f'<meta property="og:locale:alternate" content="{LOCALE[x]}">' for x in hl if x != l] + [
            '<meta name="twitter:card" content="summary_large_image">',
            f'<meta name="twitter:title" content="{e(title)}">',
            f'<meta name="twitter:description" content="{e(desc)}">',
            f'<meta name="twitter:image" content="{img}">',
            '<meta name="theme-color" content="#1B1D20">',
            f'<link rel="icon" href="{base}assets/icons/favicon.ico" sizes="48x48">',
            f'<link rel="icon" type="image/png" sizes="32x32" href="{base}assets/icons/favicon-32.png">',
            f'<link rel="apple-touch-icon" href="{base}assets/icons/apple-touch-icon.png">',
            f'<link rel="manifest" href="{base}site.webmanifest">',
            '<link rel="preconnect" href="https://fonts.googleapis.com">',
            '<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>',
            '<link href="https://fonts.googleapis.com/css2?family=Cairo:wght@700&text=%D8%B9&display=swap" rel="stylesheet">',
            '<link href="https://fonts.googleapis.com/css2?family=Archivo:wght@500;700;800&family=Inter:wght@400;500;600&display=swap" rel="stylesheet">',
        ]
        if l == "ar":
            head.append('<link href="https://fonts.googleapis.com/css2?family=Cairo:wght@600;700;800&family=IBM+Plex+Sans+Arabic:wght@400;500;600;700&display=swap" rel="stylesheet">')
        h = tpl.replace("{{HEAD}}", "\n".join(head))
        if art:  # la page d'un article contient sa propre section, déjà dans la bonne langue
            h = h.replace("</main>", blog["pages"][v][l]["html"] + "\n</main>", 1)
            h = h.replace('<meta property="og:type" content="website">', '<meta property="og:type" content="article">', 1)
        h = h.replace("<!--BLOGLIST-->", blog["lists"][l])
        h = h.replace("{{LANG}}", l).replace("{{DIR}}", "rtl" if l == "ar" else "ltr")
        h = h.replace("{{BASE}}", base).replace("{{VER}}", ver)
        h = h.replace("{{ENV}}", a.env).replace("{{FORM}}", a.form)
        # liens internes : vraies adresses (lisibles par Google sans JavaScript)
        body_end = h.rfind("<script>window.LEG")
        pre, post = h[:body_end], h[body_end:]
        def lk(mm):
            vv, ll = mm.group(1), mm.group(2) or l
            return f'href="{url(vv, ll)}"' if vv in views else mm.group(0)
        pre = re.sub(r'href="#([a-z0-9-]+?)(?:-(fr|en|ar))?"', lk, pre)
        # vue affichée d'emblée + bandeau d'appel
        pre = re.sub(rf'<section data-view="{v}"(?=[ >])', f'<section data-view="{v}" class="show"', pre, count=1)
        if v not in CTA_VIEWS:
            pre = pre.replace('<section class="cta" id="ctaband">', '<section class="cta" id="ctaband" style="display:none">', 1)
        # données structurées de base (complétées par le script)
        ld = {"@context": "https://schema.org", "@graph": [{
            "@type": ["LocalBusiness", "ProfessionalService"], "@id": CANON + "#org", "name": "LEG BTP",
            "alternateName": "Laboratoire des Experts en Géotechnique, Bâtiments et Travaux Publics",
            "url": url("accueil", l, CANON), "logo": pub + "assets/icons/icon-512.png", "image": img,
            "description": site["descriptions"]["accueil"][LANGS.index(l)], "foundingDate": "2007",
            "telephone": "+212668168306", "email": "contact@legbtp.ma", "openingHours": "Mo-Fr 09:00-20:00",
            "address": {"@type": "PostalAddress", "streetAddress": "38, rue 1, lotissement Scime Inara, Aïn Chock", "addressLocality": "Casablanca", "addressCountry": "MA"},
            "areaServed": {"@type": "Country", "name": "Morocco"},
            "sameAs": ["https://www.linkedin.com/company/laboratoire-legbtp/"],
            "department": [{"@type": "LocalBusiness", "name": "LEG BTP Fès", "address": {"@type": "PostalAddress", "addressLocality": "Fès", "addressCountry": "MA"}},
                           {"@type": "LocalBusiness", "name": "LEG BTP Marrakech", "address": {"@type": "PostalAddress", "addressLocality": "Marrakech", "addressCountry": "MA"}}]}]}
        if art:
            au = url(v, l, CANON)
            ld["@graph"].append({"@type": "Article", "@id": au + "#article", "headline": art[l]["title"], "description": desc,
                                 "inLanguage": l, "url": au, "mainEntityOfPage": au, "datePublished": art["date"],
                                 "dateModified": art.get("updated") or art["date"], "image": img,
                                 "author": {"@type": "Organization", "name": "LEG BTP"}, "publisher": {"@id": CANON + "#org"}})
            fq = blog["pages"][v][l]["faq"]
            if fq:
                ld["@graph"].append({"@type": "FAQPage", "@id": au + "#faq", "inLanguage": l, "url": au, "mainEntity": fq})
        pre = re.sub(r'<script type="application/ld\+json" id="ld">.*?</script>',
                     lambda _: '<script type="application/ld+json" id="ld">' + json.dumps(ld, ensure_ascii=False) + "</script>", pre, flags=re.S)
        # numéro de téléphone insécable (il ne se coupe pas en fin de ligne)
        pre = re.sub(r'(<a href="tel:[^"]+"[^>]*>)(.*?)(</a>)',
                     lambda mm: mm.group(1) + re.sub(r'(?<=>)([^<]+)|^([^<]+)', lambda n: n.group(0).replace(" ", "\u00a0") if re.search(r"\d \d", n.group(0)) else n.group(0), mm.group(2)) + mm.group(3),
                     pre, flags=re.S)
        return pre + post

    pages = []
    for l in LANGS:
        for v in views:
            p = out / l / ("" if v == "accueil" else v) / "index.html"
            p.parent.mkdir(parents=True, exist_ok=True)
            p.write_text(page(v, l), encoding="utf-8")
            pages.append((v, l))
    for slug in ARTS:
        for l in alangs(slug):
            p = out / l / slug / "index.html"
            p.parent.mkdir(parents=True, exist_ok=True)
            p.write_text(page(slug, l), encoding="utf-8")
            pages.append((slug, l))
    (out / "index.html").write_text(page("accueil", "fr"), encoding="utf-8")
    (out / "404.html").write_text(page("accueil", "fr", noindex=True), encoding="utf-8")

    # --- sitemap (adresses définitives), robots, llms.txt, manifest
    today = datetime.date.today().isoformat()
    sm = ['<?xml version="1.0" encoding="UTF-8"?>',
          '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">']
    for v, l in pages:
        lm = (ARTS[v].get("updated") or ARTS[v]["date"]) if v in ARTS else today
        sm.append(f"<url><loc>{url(v, l, CANON)}</loc><lastmod>{lm}</lastmod>")
        for x in (alangs(v) if v in ARTS else LANGS):
            sm.append(f'<xhtml:link rel="alternate" hreflang="{x}" href="{url(v, x, CANON)}"/>')
        sm.append(f'<xhtml:link rel="alternate" hreflang="x-default" href="{url(v, "fr", CANON)}"/></url>')
    sm.append("</urlset>")
    (out / "sitemap.xml").write_text("\n".join(sm), encoding="utf-8")
    if a.env == "test":
        robots = "# Version de test : ne pas indexer\nUser-agent: *\nAllow: /\n"
    else:
        robots = f"User-agent: *\nAllow: /\nDisallow: /admin/\n\nSitemap: {CANON}sitemap.xml\n"
    (out / "robots.txt").write_text(robots, encoding="utf-8")
    llms = ["# LEG BTP", "",
            "> Laboratoire des Experts en Géotechnique, Bâtiments et Travaux Publics. Laboratoire géotechnique accrédité NM ISO/CEI 17025 (SEMAC, portée AL 112.01/2020) et qualifié LAB/29, créé en 2007 à Casablanca, avec des bureaux à Fès et Marrakech. Interventions dans tout le Maroc.", "",
            "Contact : +212 6 68 16 83 06 (téléphone et WhatsApp), contact@legbtp.ma, du lundi au vendredi de 9 h à 20 h.", "",
            "## Pages"]
    for v in views:
        llms.append(f"- [{h1[v]}]({url(v, 'fr', CANON)}): {site['descriptions'][v][0]}")
    llms += ["", "## Articles"]
    for x in sorted(arts, key=lambda x: x["date"], reverse=True):
        llms.append(f"- [{x['fr']['title']}]({url(x['slug'], 'fr', CANON)}): {x['fr'].get('summary', '')}")
    llms += ["", "## Other languages", f"- English: {CANON}en/", f"- العربية: {CANON}ar/"]
    (out / "llms.txt").write_text("\n".join(llms) + "\n", encoding="utf-8")
    (out / "site.webmanifest").write_text(json.dumps({
        "name": "LEG BTP", "short_name": "LEG BTP", "start_url": base + "fr/", "display": "browser",
        "background_color": "#1B1D20", "theme_color": "#1B1D20",
        "icons": [{"src": base + "assets/icons/icon-192.png", "sizes": "192x192", "type": "image/png"},
                  {"src": base + "assets/icons/icon-512.png", "sizes": "512x512", "type": "image/png"}]}, indent=1), encoding="utf-8")
    (out / ".nojekyll").write_text("")

    # --- éditeur du blog (/admin/) : formulaire Decap CMS + aperçu par le moteur du site
    adm = out / "admin"
    adm.mkdir()
    if a.cms_bridge:
        backend = {"name": "git-gateway", "repo": a.cms_repo, "branch": "main", "auth_type": "pkce",
                   "base_url": "https://auth.decapbridge.com",
                   "auth_endpoint": f"/sites/{a.cms_bridge}/pkce",
                   "auth_token_endpoint": f"/sites/{a.cms_bridge}/token",
                   "gateway_url": "https://gateway.decapbridge.com"}
    else:
        backend = {"name": "github", "repo": a.cms_repo, "branch": "main"}
        if a.cms_auth:
            backend["base_url"] = a.cms_auth.rstrip("/")
    cfg = {"base": base, "site": pub.rstrip("/"), "backend": backend}
    (adm / "index.html").write_text((SRC / "admin/index.html").read_text(encoding="utf-8")
        .replace("{{CMSCFG}}", json.dumps(cfg, ensure_ascii=False)).replace("{{DECAP}}", a.decap)
        .replace("{{BASE}}", base).replace("{{VER}}", ver), encoding="utf-8")
    shutil.copy(SRC / "admin/cms.js", adm / "cms.js")
    shutil.copy(SRC / "blog/render.js", adm / "render.js")
    # pictogrammes, illustrations et avatar du site, pour que l'aperçu soit identique à la page publiée
    src_js = (SRC / "assets/app.js").read_text(encoding="utf-8")
    ic = src_js[src_js.index("const ic="):src_js.index("/* sceaux officiels */")]
    av = re.search(r"^function av\(.*$", src_js, re.M).group(0)
    cv = re.search(r"^const CV=\[.*?`\];$", src_js, re.M | re.S).group(0)
    (adm / "art.js").write_text("var LEGART=(function(){" + ic + av + "\n" + cv + "\nreturn {IC:IC,CV:CV,av:av};})();\n", encoding="utf-8")
    print(f"{len(pages)} pages + index + 404 -> {out} (env={a.env}, base={base})")


if __name__ == "__main__":
    main()
