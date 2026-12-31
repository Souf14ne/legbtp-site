#!/usr/bin/env python3
"""Prépare les documents PDF de la page Certifications.

Pour chaque PDF d'origine : compression, remise à l'endroit des pages, titre propre,
puis une image par page (la visionneuse du site les affiche sur tous les téléphones,
sans téléchargement). Écrit src/assets/docs/ et src/data/documents.json.

Usage : python3 tools/prepare_documents.py <dossier des PDF d'origine>
Outils requis sur le poste (pas sur le serveur) : ghostscript, qpdf, poppler-utils, Pillow.
Mettre à jour un document : remplacer le PDF dans le dossier, relancer, puis lancer les tests.
"""
import json, re, shutil, subprocess, sys, tempfile
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "src/assets/docs"
# (motif du fichier d'origine, nom publié sans espace, résolution des images, qualité (petit = mieux), rotation, noms FR/EN/AR)
DOCS = [
    ("1.-MANUEL-QUALITE*", "manuel-qualite", 130, .9, 0, ["Manuel qualité", "Quality manual", "دليل الجودة"]),
    ("2.-POLITIQUE-QUALITE*", "politique-qualite", 150, .5, 0, ["Politique qualité", "Quality policy", "سياسة الجودة"]),
    ("3.-ATTESTATION*", "attestation-accreditation", 150, .5, 0, ["Attestation d'accréditation", "Accreditation certificate", "شهادة الاعتماد"]),
    ("Portee-LEG*", "portee-accreditation", 140, .76, 270, ["Portée d'accréditation", "Accreditation scope", "نطاق الاعتماد"]),
    ("5.-EN0702*", "fiche-information-client", 150, .5, 0, ["Fiche d'information client, méthodes d'essai", "Client information sheet, test methods", "بطاقة معلومات العميل، طرق التجارب"]),
    ("6.-Offre-generale*", "conditions-generales-commerciales", 150, .5, 0, ["Conditions générales commerciales", "General terms and conditions", "الشروط العامة التجارية"]),
    ("Certificat-de-qualification*", "certificat-qualification-classification", 150, .76, 0, ["Certificat de qualification et de classification", "Qualification and classification certificate", "شهادة التأهيل والتصنيف"]),
]


def run(*c):
    return subprocess.run([str(x) for x in c], check=True, capture_output=True, text=True).stdout


def npages(f):
    return int(re.search(r"Pages:\s+(\d+)", run("pdfinfo", f)).group(1))


def compress(src, dst, dpi, q, rot, title, tmp):
    img = f"<< /QFactor {q} /Blend 1 /HSamples [2 1 1 2] /VSamples [2 1 1 2] >>"
    hexa = lambda s: "<FEFF" + s.encode("utf-16-be").hex().upper() + ">"
    t = tmp / "t.pdf"
    run("gs", "-dSAFER", "-q", "-dBATCH", "-dNOPAUSE", "-sDEVICE=pdfwrite", "-dCompatibilityLevel=1.6", "-dAutoRotatePages=/None",
        *[f"-d{o}" for k in ("Color", "Gray") for o in (f"Downsample{k}Images=true", f"{k}ImageDownsampleType=/Bicubic", f"{k}ImageResolution={dpi}",
          f"{k}ImageDownsampleThreshold=1.1", f"AutoFilter{k}Images=false", f"{k}ImageFilter=/DCTEncode")],
        "-dPassThroughJPEGImages=false", f"-sOutputFile={t}",
        "-c", f"<< /ColorImageDict {img} /GrayImageDict {img} >> setdistillerparams", "-f", src,
        "-c", f"[ /Title {hexa(title)} /Author (LEG BTP) /Creator () /DOCINFO pdfmark")
    run("qpdf", "--linearize", "--object-streams=generate", *([f"--rotate=+{rot}"] if rot else []), t, dst)


def main():
    src = Path(sys.argv[1])
    found = []
    for d in DOCS:
        m = sorted(src.glob(d[0]))
        if len(m) != 1:
            sys.exit(f"{d[0]} : {len(m)} fichier(s) trouvé(s) dans {src}, 1 attendu")
        found.append(m[0])
    shutil.rmtree(OUT, ignore_errors=True)
    OUT.mkdir(parents=True)
    docs = []
    for f, (_, slug, dpi, q, rot, names) in zip(found, DOCS):
        with tempfile.TemporaryDirectory() as tmp:
            tmp = Path(tmp)
            dst = OUT / f"{slug}.pdf"
            compress(f, dst, dpi, q, rot, names[0], tmp)
            if npages(f) != npages(dst):
                sys.exit(f"{slug} : nombre de pages différent après compression")
            # images tirées de l'original (déjà remis à l'endroit), pas de la version compressée
            up = tmp / "up.pdf"
            run("qpdf", *([f"--rotate=+{rot}"] if rot else []), f, up)
            run("pdftoppm", "-r", 150, "-png", up, tmp / "p")
            pages = []
            (OUT / slug).mkdir()
            for i, p in enumerate(sorted(tmp.glob("p-*.png")), 1):
                im = Image.open(p).convert("RGB")
                im.save(OUT / slug / f"{i}.webp", quality=55, method=6)
                pages.append(list(im.size))
        docs.append({"slug": slug, "names": names, "bytes": dst.stat().st_size, "pages": pages})
        web = sum(x.stat().st_size for x in (OUT / slug).iterdir())
        print(f"{slug}: {f.stat().st_size // 1000} ko -> {docs[-1]['bytes'] // 1000} ko, {len(pages)} page(s), images {web // 1000} ko")
    (ROOT / "src/data/documents.json").write_text(json.dumps(docs, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
