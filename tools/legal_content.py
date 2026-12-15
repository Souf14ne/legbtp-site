"""Contenu des pages légales (FR, EN, AR), écrit dans src/data/site.json (clé "legal").

Usage : python3 tools/legal_content.py
Surlignage jaune (<mark class="tbc">) : information à compléter ou à confirmer par LEG.
Blocs : h2 (titre numéroté), p, li (liste), box (encadré), legend (légende du surlignage).
"""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def M(fr, en, ar):
    """Élément surligné en jaune (à compléter ou à confirmer)."""
    return [f'<mark class="tbc">{x}</mark>' for x in (fr, en, ar)]


TBC = M("à compléter par LEG", "to be completed by LEG", "يُستكمل من طرف LEG")
ADR = ["38, rue 1, lotissement Scime Inara, Aïn Chock, Casablanca, Maroc",
       "38, rue 1, Scime Inara housing estate, Aïn Chock, Casablanca, Morocco",
       "38، الزنقة 1، تجزئة سكيم إنارة، عين الشق، الدار البيضاء، المغرب"]
MAIL = '<a href="mailto:contact@legbtp.ma">contact@legbtp.ma</a>'
TEL = ['<a href="tel:+212668168306">+212 6 68 16 83 06</a>', '<a href="tel:+212668168306">+212 6 68 16 83 06</a>',
       '<a href="tel:+212668168306"><span dir="ltr">+212 6 68 16 83 06</span></a>']
LTR = lambda s: f'<span dir="ltr">{s}</span>'
VERSION = ["Version du 15 décembre 2026.", "Version of 15 December 2026.", "صيغة 15 دجنبر 2026."]
LEGEND = ["Les passages <mark class=\"tbc\">surlignés en jaune</mark> sont à compléter ou à confirmer par LEG avant la mise en ligne définitive.",
          "Passages <mark class=\"tbc\">highlighted in yellow</mark> are to be completed or confirmed by LEG before the final launch.",
          "المقاطع <mark class=\"tbc\">المظللة بالأصفر</mark> يجب أن يستكملها أو يؤكدها LEG قبل الإطلاق النهائي."]


def T(*x):
    return list(x)


def f3(fn):
    return [fn(i) for i in range(3)]


# ------------------------------------------------------------------ Conditions générales
CG_ID = f3(lambda i: [
    "LEG BTP, Laboratoire des Experts en Géotechnique, Bâtiments et Travaux Publics",
    "LEG BTP, Laboratoire des Experts en Géotechnique, Bâtiments et Travaux Publics",
    "LEG BTP، مختبر الخبراء في الجيوتقنية والبناء والأشغال العمومية"][i])

cg = {
    "crumb": T("Conditions générales de prestation", "General terms of service", "الشروط العامة للخدمات"),
    "h1": T("Conditions générales de prestation", "General terms of service", "الشروط العامة للخدمات"),
    "lead": T("Les règles qui s'appliquent à nos études, essais, contrôles et expertises : devis, délais, responsabilités, rapports et paiement.",
              "The rules that apply to our studies, tests, inspections and assessments: quotes, lead times, responsibilities, reports and payment.",
              "القواعد التي تسري على دراساتنا وتجاربنا ومراقباتنا وخبراتنا: عروض الأسعار، الآجال، المسؤوليات، التقارير والأداء."),
    "blocks": [
        ["legend", *LEGEND],
        ["p", *VERSION],
        ["h2", *T("1. Objet et champ d'application", "1. Purpose and scope", "1. الموضوع ومجال التطبيق")],
        ["p", *f3(lambda i: [
            f"Les présentes conditions s'appliquent à toutes les prestations réalisées par {CG_ID[i]}, {TBC[i]} (forme juridique, capital, RC, ICE), dont le siège et le laboratoire sont situés {ADR[i]} (ci-après « LEG BTP ») : études géotechniques (missions G1 à G5 selon la norme NF P 94-500), essais in situ et en laboratoire, contrôle de la qualité des travaux et des matériaux, expertises techniques et études géophysiques.",
            f"These terms apply to all services provided by {CG_ID[i]}, {TBC[i]} (legal form, share capital, trade register, ICE), whose head office and laboratory are located at {ADR[i]} (hereinafter “LEG BTP”): geotechnical studies (G1 to G5 missions under the NF P 94-500 standard), in situ and laboratory tests, quality control of works and materials, technical assessments and geophysical surveys.",
            f"تسري هذه الشروط على جميع الخدمات التي ينجزها {CG_ID[i]}، {TBC[i]} (الشكل القانوني، رأس المال، السجل التجاري، التعريف الموحد للمقاولة)، الكائن مقره ومختبره في {ADR[i]} (ويُشار إليه فيما يلي بـ «LEG BTP»): الدراسات الجيوتقنية (المهام من G1 إلى G5 وفق المعيار NF P 94-500)، والتجارب الميدانية والمخبرية، ومراقبة جودة الأشغال والمواد، والخبرات التقنية والدراسات الجيوفيزيائية."][i])],
        ["p", *T("Toute commande vaut acceptation des présentes conditions. Les conditions particulières du devis accepté (programme, prix, délais) prévalent sur elles. Les informations publiées sur le site, les réseaux sociaux ou la fiche Google de LEG BTP sont données à titre indicatif et ne constituent pas une offre.",
                 "Any order implies acceptance of these terms. The specific conditions of the accepted quote (programme, price, lead times) take precedence over them. Information published on the website, social networks or LEG BTP's Google listing is for guidance only and does not constitute an offer.",
                 "كل طلب يعني قبول هذه الشروط. وتسود عليها الشروط الخاصة الواردة في عرض السعر المقبول (البرنامج، الثمن، الآجال). المعلومات المنشورة في الموقع أو شبكات التواصل الاجتماعي أو صفحة LEG BTP على Google استرشادية ولا تشكل عرضًا تعاقديًا.")],
        ["h2", *T("2. Marchés publics", "2. Public contracts", "2. الصفقات العمومية")],
        ["p", *T("Pour les marchés publics et les bons de commande administratifs, les pièces du marché (cahier des prescriptions spéciales, bordereau des prix, ordre de service) prévalent. Les présentes conditions s'appliquent pour tout ce qu'elles ne prévoient pas.",
                 "For public contracts and administrative purchase orders, the contract documents (special specifications, price schedule, service order) take precedence. These terms apply to anything they do not cover.",
                 "بالنسبة للصفقات العمومية وسندات الطلب الإدارية، تسود وثائق الصفقة (دفتر الشروط الخاصة، جدول الأثمان، الأمر بالخدمة). وتطبق هذه الشروط على كل ما لم تنص عليه.")],
        ["h2", *T("3. Devis", "3. Quotes", "3. عروض الأسعار")],
        ["li", *T("Le devis est gratuit. Il est établi à partir des informations transmises par le client : localisation, plans, nature et importance du projet, état de l'ouvrage.",
                  "Quotes are free. They are based on the information provided by the client: location, plans, type and size of the project, condition of the structure.",
                  "عرض السعر مجاني، ويُعد بناءً على المعلومات التي يقدمها العميل: الموقع، التصاميم، طبيعة المشروع وحجمه، حالة المنشأة.")],
        ["li", *f3(lambda i: [
            f"Sauf mention contraire, le devis est valable {M('30 jours','30 days','30 يومًا')[i]}. Les prix sont en dirhams hors taxes ; la TVA est appliquée au taux en vigueur.",
            f"Unless otherwise stated, quotes are valid for {M('30 jours','30 days','30 يومًا')[i]}. Prices are in dirhams excluding tax; VAT is charged at the applicable rate.",
            f"ما لم يُنص على خلاف ذلك، يبقى عرض السعر صالحًا لمدة {M('30 jours','30 days','30 يومًا')[i]}. الأثمان بالدرهم دون احتساب الرسوم، وتطبق الضريبة على القيمة المضافة بالسعر الجاري به العمل."][i])],
        ["li", *T("Le programme d'essais est défini selon les informations disponibles. Si les conditions rencontrées sur site sont différentes (nature du sol, profondeur, état de l'ouvrage, accès), LEG BTP en informe le client et peut proposer une adaptation du programme et du prix, réalisée seulement avec son accord.",
                  "The test programme is based on the information available. If site conditions differ (soil type, depth, condition of the structure, access), LEG BTP informs the client and may propose an adjusted programme and price, carried out only with the client's agreement.",
                  "يُحدد برنامج التجارب وفق المعلومات المتاحة. وإذا اختلفت الظروف في الموقع (طبيعة التربة، العمق، حالة المنشأة، الولوج)، يخبر LEG BTP العميل ويمكنه اقتراح تعديل للبرنامج والثمن لا يُنجز إلا بموافقته.")],
        ["h2", *T("4. Commande", "4. Orders", "4. الطلب")],
        ["p", *f3(lambda i: [
            f"La commande est ferme à la réception du devis signé ou d'un bon de commande, accompagné de l'acompte prévu au devis ({M('en général 30 % du montant TTC','usually 30% of the amount including tax','عادة 30 % من المبلغ مع احتساب الرسوم')[i]}).",
            f"An order is firm on receipt of the signed quote or a purchase order, together with the deposit stated in the quote ({M('en général 30 % du montant TTC','usually 30% of the amount including tax','عادة 30 % من المبلغ مع احتساب الرسوم')[i]}).",
            f"يصبح الطلب نهائيًا عند التوصل بعرض السعر موقعًا أو بسند طلب، مرفوقًا بالتسبيق المنصوص عليه في عرض السعر ({M('en général 30 % du montant TTC','usually 30% of the amount including tax','عادة 30 % من المبلغ مع احتساب الرسوم')[i]})."][i])],
        ["h2", *T("5. Délais", "5. Lead times", "5. الآجال")],
        ["li", *T("Les délais annoncés sur le site et dans nos échanges sont indicatifs. Ils sont exprimés en jours ouvrés et correspondent à des conditions normales d'intervention.",
                  "Lead times stated on the website and in our exchanges are for guidance. They are expressed in working days and assume normal site conditions.",
                  "الآجال المعلنة في الموقع وفي مراسلاتنا استرشادية، وهي محسوبة بأيام العمل وتفترض ظروف تدخل عادية.")],
        ["li", *T("Ils courent lorsque tout est réuni : commande ferme, acompte reçu, accès au site possible et documents nécessaires transmis.",
                  "They start once everything is in place: firm order, deposit received, site accessible and required documents provided.",
                  "تبدأ عند توفر كل الشروط: طلب نهائي، تسبيق مستلم، إمكانية الولوج إلى الموقع وتسليم الوثائق اللازمة.")],
        ["li", *T("Ils peuvent être prolongés en cas de météo défavorable, d'accès difficile, d'absence du client, de changement de programme ou d'essais dont la durée est fixée par les normes (par exemple, écrasement d'éprouvettes de béton à 7 et 28 jours, essais de consolidation).",
                  "They may be extended in case of bad weather, difficult access, absence of the client, a change of programme or tests whose duration is set by standards (for example, crushing concrete specimens at 7 and 28 days, consolidation tests).",
                  "يمكن تمديدها في حالة سوء الأحوال الجوية، أو صعوبة الولوج، أو غياب العميل، أو تغيير البرنامج، أو التجارب التي تحدد المعايير مدتها (مثل سحق عينات الخرسانة بعد 7 و28 يومًا، وتجارب الانضغاط).")],
        ["li", *T("Seuls les délais écrits comme impératifs dans le devis accepté engagent LEG BTP. LEG BTP prévient le client de tout retard prévisible.",
                  "Only lead times stated as binding in the accepted quote commit LEG BTP. LEG BTP warns the client of any foreseeable delay.",
                  "لا تُلزم LEG BTP إلا الآجال المنصوص عليها كآجال إلزامية في عرض السعر المقبول، ويخبر LEG BTP العميل بكل تأخير متوقع.")],
        ["h2", *T("6. Obligations du client", "6. Client obligations", "6. التزامات العميل")],
        ["li", *T("Donner accès au site et aux ouvrages aux dates convenues, et obtenir les autorisations nécessaires (propriétaire, syndic, autorités).",
                  "Provide access to the site and structures on the agreed dates, and obtain the necessary permissions (owner, building management, authorities).",
                  "تمكين الولوج إلى الموقع والمنشآت في التواريخ المتفق عليها، والحصول على التراخيص اللازمة (المالك، السنديك، السلطات).")],
        ["li", *T("Indiquer avant l'intervention l'emplacement des réseaux enterrés ou encastrés (eau, électricité, gaz, assainissement, télécoms). LEG BTP n'est pas responsable des dommages causés à des réseaux non signalés.",
                  "Indicate before the visit where buried or embedded networks are located (water, electricity, gas, sewerage, telecoms). LEG BTP is not liable for damage to networks that were not reported.",
                  "الإشارة قبل التدخل إلى أماكن الشبكات المدفونة أو المدمجة (الماء، الكهرباء، الغاز، التطهير، الاتصالات). لا يتحمل LEG BTP مسؤولية الأضرار التي تلحق بشبكات لم يُصرح بها.")],
        ["li", *T("Transmettre les documents disponibles (plans, études antérieures, historique des désordres) et des informations exactes.",
                  "Provide the available documents (plans, previous studies, history of defects) and accurate information.",
                  "تسليم الوثائق المتوفرة (التصاميم، الدراسات السابقة، تاريخ الاختلالات) ومعلومات صحيحة.")],
        ["li", *T("Si l'intervention ne peut pas avoir lieu du fait du client (accès impossible, absence, site non prêt), le déplacement peut être facturé.",
                  "If the visit cannot take place because of the client (no access, absence, site not ready), the trip may be charged.",
                  "إذا تعذر التدخل بسبب العميل (استحالة الولوج، الغياب، عدم جاهزية الموقع)، يمكن فوترة التنقل.")],
        ["h2", *T("7. Sondages, prélèvements et carottages", "7. Boreholes, sampling and coring", "7. الأسبار وأخذ العينات والجزرات")],
        ["p", *T("Certaines prestations demandent des sondages, des puits, des prélèvements ou des carottages (béton, enrobé). Le client les autorise par sa commande. LEG BTP rebouche les points de façon sommaire ; la remise en état des finitions (revêtements, peintures, carrelages, étanchéité) n'est pas comprise, sauf mention au devis.",
                 "Some services require boreholes, test pits, sampling or coring (concrete, asphalt). The client authorises them by placing the order. LEG BTP backfills the points roughly; restoring finishes (coverings, paint, tiles, waterproofing) is not included unless stated in the quote.",
                 "تتطلب بعض الخدمات أسبارًا أو آبارًا أو أخذ عينات أو جزرات (الخرسانة، الخلطات الإسفلتية)، ويأذن بها العميل بطلبه. يقوم LEG BTP بردم النقاط ردمًا أوليًا، ولا يشمل ذلك إصلاح التشطيبات (التغطيات، الصباغة، الزليج، العزل المائي) ما لم يُنص عليه في عرض السعر.")],
        ["h2", *T("8. Accréditation ISO 17025 et qualité", "8. ISO 17025 accreditation and quality", "8. اعتماد ISO 17025 والجودة")],
        ["li", *f3(lambda i: [
            f"LEG BTP est accrédité NM ISO/CEI 17025 : 2018 par SEMAC (portée {LTR('AL 112.01/2020')}) et qualifié par le ministère de l'Équipement (certificat LAB/29). Le rapport indique clairement les essais réalisés sous accréditation et ceux qui ne le sont pas.",
            f"LEG BTP is NM ISO/IEC 17025:2018 accredited by SEMAC (scope {LTR('AL 112.01/2020')}) and qualified by the Ministry of Equipment (certificate LAB/29). Reports clearly state which tests were performed under accreditation and which were not.",
            f"LEG BTP معتمد وفق NM ISO/CEI 17025 : 2018 من طرف SEMAC (النطاق {LTR('AL 112.01/2020')}) ومؤهل من طرف وزارة التجهيز (الشهادة LAB/29). ويبيّن التقرير بوضوح التجارب المنجزة في إطار الاعتماد وتلك غير المشمولة به."][i])],
        ["li", *T("Les essais suivent les méthodes normalisées en vigueur. Lorsque le client demande une déclaration de conformité à une norme ou à un cahier des charges, la règle de décision est convenue avec lui avant les essais.",
                  "Tests follow the applicable standard methods. When the client asks for a statement of conformity to a standard or specification, the decision rule is agreed with the client before testing.",
                  "تتبع التجارب الطرق المعيارية الجاري بها العمل. وعندما يطلب العميل تصريحًا بالمطابقة لمعيار أو لدفتر تحملات، يُتفق معه على قاعدة القرار قبل التجارب.")],
        ["li", *T("LEG BTP agit avec impartialité : aucune pression commerciale ou financière ne peut influencer un résultat.",
                  "LEG BTP acts impartially: no commercial or financial pressure can influence a result.",
                  "يعمل LEG BTP بحياد تام: لا يمكن لأي ضغط تجاري أو مالي أن يؤثر في أي نتيجة.")],
        ["li", *T("Si un essai doit être confié à un autre laboratoire compétent, le client en est informé avant.",
                  "If a test has to be entrusted to another competent laboratory, the client is informed beforehand.",
                  "إذا تعين إسناد تجربة إلى مختبر كفء آخر، يُخبَر العميل بذلك مسبقًا.")],
        ["li", *f3(lambda i: [
            f"Les échantillons sont conservés {M('1 mois','1 month','شهرًا واحدًا')[i]} après l'envoi du rapport, puis éliminés, sauf demande écrite du client.",
            f"Samples are kept for {M('1 mois','1 month','شهرًا واحدًا')[i]} after the report is sent, then disposed of, unless the client asks otherwise in writing.",
            f"تُحفظ العينات لمدة {M('1 mois','1 month','شهرًا واحدًا')[i]} بعد إرسال التقرير، ثم يُتخلص منها، ما لم يطلب العميل خلاف ذلك كتابةً."][i])],
        ["li", *f3(lambda i: [
            f"Réclamations : écrivez à {MAIL}. Chaque réclamation reçoit un accusé de réception, est traitée selon notre procédure qualité et reçoit une réponse écrite.",
            f"Complaints: write to {MAIL}. Each complaint is acknowledged, handled according to our quality procedure and answered in writing.",
            f"الشكايات: راسلونا على {MAIL}. تتلقى كل شكاية إشعارًا بالتوصل، وتُعالج وفق مسطرة الجودة لدينا، ويُرد عليها كتابةً."][i])],
        ["h2", *T("9. Engagements et responsabilité", "9. Commitments and liability", "9. الالتزامات والمسؤولية")],
        ["li", *T("LEG BTP est tenu à une obligation de moyens : il met en œuvre les méthodes, les normes et le savoir-faire nécessaires à la mission commandée.",
                  "LEG BTP has an obligation of means: it applies the methods, standards and know-how required for the mission ordered.",
                  "يلتزم LEG BTP ببذل العناية: يطبق الطرق والمعايير والخبرة اللازمة للمهمة المطلوبة.")],
        ["li", *T("Les résultats ne valent que pour les échantillons et les points testés, à la date des essais. Les conclusions ne peuvent pas être étendues à d'autres zones, ouvrages ou projets.",
                  "Results only apply to the samples and points tested, on the date of testing. Conclusions cannot be extended to other areas, structures or projects.",
                  "لا تصلح النتائج إلا للعينات والنقاط المختبرة وفي تاريخ التجارب، ولا يمكن تعميم الخلاصات على مناطق أو منشآت أو مشاريع أخرى.")],
        ["li", *T("La mission ne comprend ni la conception, ni la maîtrise d'œuvre, ni l'exécution des travaux, sauf mention au devis. La mise en œuvre des recommandations relève du maître d'ouvrage et de ses intervenants.",
                  "The mission does not include design, project management or execution of works unless stated in the quote. Implementing the recommendations is the responsibility of the project owner and its contractors.",
                  "لا تشمل المهمة التصميم ولا الإشراف على الأشغال ولا تنفيذها ما لم يُنص على ذلك في عرض السعر. ويعود تطبيق التوصيات إلى صاحب المشروع والمتدخلين الذين يعينهم.")],
        ["li", *f3(lambda i: [
            f"{M('Dans la mesure permise par la loi, la responsabilité de LEG BTP est limitée au montant hors taxes de la mission concernée, sauf faute lourde ou dolosive.','To the extent permitted by law, LEG BTP’s liability is limited to the amount, excluding tax, of the mission concerned, except in case of gross negligence or wilful misconduct.','في الحدود التي يسمح بها القانون، تنحصر مسؤولية LEG BTP في المبلغ دون احتساب الرسوم للمهمة المعنية، باستثناء الخطأ الجسيم أو التدليسي.')[i]} Elle ne couvre pas les dommages indirects (perte d'exploitation, retard de projet).",
            f"{M('Dans la mesure permise par la loi, la responsabilité de LEG BTP est limitée au montant hors taxes de la mission concernée, sauf faute lourde ou dolosive.','To the extent permitted by law, LEG BTP’s liability is limited to the amount, excluding tax, of the mission concerned, except in case of gross negligence or wilful misconduct.','في الحدود التي يسمح بها القانون، تنحصر مسؤولية LEG BTP في المبلغ دون احتساب الرسوم للمهمة المعنية، باستثناء الخطأ الجسيم أو التدليسي.')[i]} It does not cover indirect damage (operating loss, project delay).",
            f"{M('Dans la mesure permise par la loi, la responsabilité de LEG BTP est limitée au montant hors taxes de la mission concernée, sauf faute lourde ou dolosive.','To the extent permitted by law, LEG BTP’s liability is limited to the amount, excluding tax, of the mission concerned, except in case of gross negligence or wilful misconduct.','في الحدود التي يسمح بها القانون، تنحصر مسؤولية LEG BTP في المبلغ دون احتساب الرسوم للمهمة المعنية، باستثناء الخطأ الجسيم أو التدليسي.')[i]} ولا تشمل الأضرار غير المباشرة (خسارة الاستغلال، تأخر المشروع)."][i])],
        ["h2", *T("10. Rapports et confidentialité", "10. Reports and confidentiality", "10. التقارير والسرية")],
        ["li", *f3(lambda i: [
            f"Les rapports sont remis {M('après paiement intégral des sommes dues','after full payment of the amounts due','بعد الأداء الكامل للمبالغ المستحقة')[i]}. Ils sont établis pour le projet et l'usage indiqués à la commande.",
            f"Reports are delivered {M('après paiement intégral des sommes dues','after full payment of the amounts due','بعد الأداء الكامل للمبالغ المستحقة')[i]}. They are prepared for the project and use stated in the order.",
            f"تُسلم التقارير {M('après paiement intégral des sommes dues','after full payment of the amounts due','بعد الأداء الكامل للمبالغ المستحقة')[i]}، وتُعد للمشروع والاستعمال المحددين عند الطلب."][i])],
        ["li", *T("Un rapport ne peut être reproduit que dans son intégralité, sauf accord écrit de LEG BTP. LEG BTP conserve les droits d'auteur sur ses rapports.",
                  "A report may only be reproduced in full, unless LEG BTP agrees otherwise in writing. LEG BTP retains copyright in its reports.",
                  "لا يجوز استنساخ التقرير إلا كاملًا، ما لم يوافق LEG BTP كتابةً على خلاف ذلك. ويحتفظ LEG BTP بحقوق المؤلف على تقاريره.")],
        ["li", *T("LEG BTP ne communique à personne les informations et résultats du client, sauf obligation légale ou accord du client. Il peut citer le type de mission et sa ville comme référence, sans nommer le client sans son accord.",
                  "LEG BTP does not disclose the client's information or results to anyone, except where required by law or with the client's agreement. It may cite the type of mission and its city as a reference, without naming the client without consent.",
                  "لا يُطلع LEG BTP أي جهة على معلومات العميل ونتائجه، إلا بموجب التزام قانوني أو بموافقة العميل. ويمكنه ذكر نوع المهمة ومدينتها كمرجع، دون ذكر اسم العميل إلا بموافقته.")],
        ["h2", *T("11. Prix et paiement", "11. Prices and payment", "11. الأثمان والأداء")],
        ["li", *T("Sauf mention contraire du devis : acompte à la commande, solde à la remise du rapport ou à réception de la facture.",
                  "Unless the quote states otherwise: deposit on ordering, balance on delivery of the report or on receipt of the invoice.",
                  "ما لم ينص عرض السعر على خلاف ذلك: تسبيق عند الطلب، والباقي عند تسليم التقرير أو عند التوصل بالفاتورة.")],
        ["li", *T("Les factures sont payables dans le délai indiqué sur la facture et, entre professionnels, dans le respect des délais de paiement fixés par la loi. Un retard de paiement entraîne les pénalités prévues par la loi et permet de suspendre la remise des rapports et les prestations en cours.",
                  "Invoices are payable within the period stated on the invoice and, between businesses, within the payment terms set by law. Late payment incurs the penalties provided by law and allows report delivery and ongoing services to be suspended.",
                  "تؤدى الفواتير داخل الأجل المحدد فيها، وبين المهنيين في احترام آجال الأداء المحددة قانونًا. ويترتب عن التأخر في الأداء تطبيق الغرامات المنصوص عليها قانونًا، ويخول تعليق تسليم التقارير والخدمات الجارية.")],
        ["h2", *T("12. Annulation et report", "12. Cancellation and postponement", "12. الإلغاء والتأجيل")],
        ["p", *T("Si le client annule avant l'intervention, l'acompte peut être conservé à hauteur des frais déjà engagés. Après le début de l'intervention, les prestations réalisées et les essais lancés restent dus. Un report demandé moins de 24 heures avant l'intervention peut entraîner la facturation du déplacement.",
                 "If the client cancels before the visit, the deposit may be kept up to the costs already incurred. Once work has started, services performed and tests launched remain payable. A postponement requested less than 24 hours before the visit may lead to the trip being charged.",
                 "إذا ألغى العميل قبل التدخل، يمكن الاحتفاظ بالتسبيق في حدود المصاريف المنفقة. وبعد بدء التدخل، تبقى الخدمات المنجزة والتجارب التي انطلقت مستحقة. ويمكن أن يؤدي طلب التأجيل قبل أقل من 24 ساعة من التدخل إلى فوترة التنقل.")],
        ["h2", *T("13. Force majeure", "13. Force majeure", "13. القوة القاهرة")],
        ["p", *T("LEG BTP n'est pas responsable d'un retard ou d'une inexécution dus à un cas de force majeure ou à un cas fortuit au sens du droit marocain (intempéries exceptionnelles, catastrophe naturelle, décision administrative, panne majeure indépendante de sa volonté).",
                 "LEG BTP is not liable for delay or non-performance due to force majeure or a fortuitous event within the meaning of Moroccan law (exceptional weather, natural disaster, administrative decision, major breakdown beyond its control).",
                 "لا يتحمل LEG BTP مسؤولية التأخير أو عدم التنفيذ الناتجين عن القوة القاهرة أو الحادث الفجائي بمفهوم القانون المغربي (أحوال جوية استثنائية، كارثة طبيعية، قرار إداري، عطب كبير خارج عن إرادته).")],
        ["h2", *T("14. Données personnelles", "14. Personal data", "14. المعطيات الشخصية")],
        ["p", *f3(lambda i: [
            f'Les données personnelles servent uniquement à traiter les demandes, établir les devis et réaliser les prestations, conformément à la loi n° {LTR("09-08")}. Voir notre <a href="#confidentialite">politique de confidentialité</a>.',
            f'Personal data is only used to handle requests, prepare quotes and carry out services, in line with Law No. {LTR("09-08")}. See our <a href="#confidentialite">privacy policy</a>.',
            f'تُستعمل المعطيات الشخصية فقط لمعالجة الطلبات وإعداد عروض الأسعار وإنجاز الخدمات، طبقًا للقانون رقم {LTR("09-08")}. انظر <a href="#confidentialite">سياسة الخصوصية</a>.'][i])],
        ["h2", *T("15. Droit applicable et litiges", "15. Governing law and disputes", "15. القانون المطبق والنزاعات")],
        ["p", *f3(lambda i: [
            f"Les présentes conditions sont soumises au droit marocain. Les parties cherchent d'abord une solution amiable. À défaut, si le client est un professionnel, le litige est porté devant le {M('tribunal de commerce de Casablanca','Commercial Court of Casablanca','المحكمة التجارية بالدار البيضاء')[i]}. Si le client est un consommateur, les règles qui le protègent, notamment la loi n° {LTR('31-08')}, s'appliquent.",
            f"These terms are governed by Moroccan law. The parties first seek an amicable solution. Failing that, if the client is a business, the dispute is brought before the {M('tribunal de commerce de Casablanca','Commercial Court of Casablanca','المحكمة التجارية بالدار البيضاء')[i]}. If the client is a consumer, the rules protecting consumers, in particular Law No. {LTR('31-08')}, apply.",
            f"تخضع هذه الشروط للقانون المغربي. ويسعى الطرفان أولًا إلى حل ودي، وإلا فإذا كان العميل مهنيًا يُرفع النزاع إلى {M('tribunal de commerce de Casablanca','Commercial Court of Casablanca','المحكمة التجارية بالدار البيضاء')[i]}. وإذا كان العميل مستهلكًا، تطبق القواعد التي تحميه، ولا سيما القانون رقم {LTR('31-08')}."][i])],
        ["p", *f3(lambda i: [f"Contact : {MAIL} · {TEL[0]}", f"Contact: {MAIL} · {TEL[1]}", f"الاتصال: {MAIL} · {TEL[2]}"][i])],
    ],
}

# ------------------------------------------------------------------ Confidentialité (numérotée)
conf = {
    "crumb": T("Politique de confidentialité", "Privacy policy", "سياسة الخصوصية"),
    "h1": T("Politique de confidentialité", "Privacy policy", "سياسة الخصوصية"),
    "lead": f3(lambda i: [
        f"Quelles données nous recevons, pourquoi, combien de temps nous les gardons et comment exercer vos droits, conformément à la loi n° {LTR('09-08')}.",
        f"What data we receive, why, how long we keep it and how to exercise your rights, in line with Law No. {LTR('09-08')}.",
        f"ما هي المعطيات التي نتلقاها، ولماذا، وكم مدة الاحتفاظ بها، وكيف تمارسون حقوقكم، طبقًا للقانون رقم {LTR('09-08')}."][i]),
    "blocks": [
        ["legend", *LEGEND],
        ["p", *T("Chez LEG BTP, la protection de vos données fait partie de notre engagement de confidentialité, le même que pour les résultats de nos essais. Cette politique explique simplement ce que nous recevons et ce que nous en faisons.",
                 "At LEG BTP, protecting your data is part of our confidentiality commitment, the same one that applies to our test results. This policy explains simply what we receive and what we do with it.",
                 "في LEG BTP، تُعد حماية معطياتكم جزءًا من التزامنا بالسرية، وهو الالتزام نفسه الذي يسري على نتائج تجاربنا. تشرح هذه السياسة ببساطة ما نتلقاه وما نفعله به.")],
        ["box", *T('<b>Laboratoire accrédité et qualifié.</b> LEG BTP est accrédité NM ISO/CEI 17025 par SEMAC et qualifié LAB/29 par le ministère de l\'Équipement. <a href="#certifications">Vérifiez nos certificats</a>.',
                   '<b>Accredited and qualified laboratory.</b> LEG BTP is NM ISO/IEC 17025 accredited by SEMAC and LAB/29 qualified by the Ministry of Equipment. <a href="#certifications">Check our certificates</a>.',
                   '<b>مختبر معتمد ومؤهل.</b> LEG BTP معتمد وفق NM ISO/CEI 17025 من طرف SEMAC ومؤهل LAB/29 من طرف وزارة التجهيز. <a href="#certifications">تحققوا من شهاداتنا</a>.')],
        ["h2", *T("1. Responsable du traitement", "1. Data controller", "1. المسؤول عن المعالجة")],
        ["p", *f3(lambda i: [f"{CG_ID[i]}, {ADR[i]}. " + ["Contact : ", "Contact: ", "الاتصال: "][i] + MAIL + "."][0])],
        ["h2", *T("2. Les données que nous recevons", "2. The data we receive", "2. المعطيات التي نتلقاها")],
        ["li", *T("<b>Formulaire de devis :</b> nom, téléphone, e-mail, société (facultatif), ville, prestation souhaitée et description de votre projet.",
                  "<b>Quote form:</b> name, phone, email, company (optional), city, service requested and description of your project.",
                  "<b>استمارة عرض السعر:</b> الاسم، الهاتف، البريد الإلكتروني، الشركة (اختياري)، المدينة، الخدمة المطلوبة ووصف مشروعكم.")],
        ["li", *T("<b>WhatsApp, téléphone et e-mail :</b> votre numéro ou votre adresse et le contenu de vos messages. WhatsApp applique aussi ses propres règles.",
                  "<b>WhatsApp, phone and email:</b> your number or address and the content of your messages. WhatsApp also applies its own rules.",
                  "<b>واتساب والهاتف والبريد الإلكتروني:</b> رقمكم أو عنوانكم ومحتوى رسائلكم. ويطبق واتساب أيضًا قواعده الخاصة.")],
        ["li", *T("<b>Pour une mission :</b> les documents de votre projet (plans, études, photos) et les coordonnées utiles au chantier.",
                  "<b>For a mission:</b> your project documents (plans, studies, photos) and the contact details needed on site.",
                  "<b>في إطار مهمة:</b> وثائق مشروعكم (التصاميم، الدراسات، الصور) ومعلومات الاتصال اللازمة للورش.")],
        ["h2", *T("3. Pourquoi nous les utilisons", "3. Why we use it", "3. لماذا نستعملها")],
        ["li", *T("Étudier votre projet, vous recontacter et vous envoyer un devis.", "To study your project, get back to you and send you a quote.", "دراسة مشروعكم والتواصل معكم وإرسال عرض سعر إليكم.")],
        ["li", *T("Réaliser et suivre la mission si vous nous la confiez, puis la facturer.", "To carry out and follow up the mission if you entrust it to us, then invoice it.", "إنجاز المهمة وتتبعها إذا عهدتم بها إلينا، ثم فوترتها.")],
        ["li", *T("Vous envoyer des informations sur nos services, seulement avec votre accord.", "To send you information about our services, only with your consent.", "إرسال معلومات عن خدماتنا إليكم، بموافقتكم فقط.")],
        ["p", *T("Nous ne vendons, ne louons et ne cédons jamais vos données.", "We never sell, rent or give away your data.", "لا نبيع معطياتكم ولا نؤجرها ولا نتنازل عنها أبدًا.")],
        ["h2", *T("4. Qui y a accès", "4. Who has access", "4. من يطّلع عليها")],
        ["p", *T("Seules les personnes de LEG BTP chargées de votre demande. Le formulaire passe par un service d'envoi de formulaires qui transmet votre demande par e-mail ; ce service peut être situé hors du Maroc. En envoyant le formulaire, vous acceptez ce transfert, limité à la transmission de votre demande.",
                 "Only the LEG BTP staff handling your request. The form goes through a form-sending service that forwards your request by email; this service may be located outside Morocco. By sending the form, you accept this transfer, which is limited to forwarding your request.",
                 "لا يطّلع عليها إلا العاملون في LEG BTP المكلفون بطلبكم. تمر الاستمارة عبر خدمة لإرسال الاستمارات تنقل طلبكم عبر البريد الإلكتروني، وقد تكون هذه الخدمة خارج المغرب. بإرسالكم الاستمارة توافقون على هذا النقل، المقتصر على إيصال طلبكم.")],
        ["h2", *T("5. Combien de temps", "5. How long", "5. مدة الاحتفاظ")],
        ["p", *f3(lambda i: [
            f"{M('Trois ans après notre dernier échange','Three years after our last exchange','ثلاث سنوات بعد آخر تواصل بيننا')[i]} si vous ne devenez pas client. Si vous devenez client : pendant la mission, puis pendant la durée imposée par les obligations légales et comptables.",
            f"{M('Trois ans après notre dernier échange','Three years after our last exchange','ثلاث سنوات بعد آخر تواصل بيننا')[i]} if you do not become a client. If you become a client: during the mission, then for the period required by legal and accounting obligations.",
            f"{M('Trois ans après notre dernier échange','Three years after our last exchange','ثلاث سنوات بعد آخر تواصل بيننا')[i]} إذا لم تصبحوا عملاء لدينا. وإذا أصبحتم عملاء: طوال المهمة، ثم المدة التي تفرضها الالتزامات القانونية والمحاسبية."][i])],
        ["h2", *T("6. Protection des données", "6. Data protection", "6. حماية المعطيات")],
        ["p", *T("Le site est servi en connexion chiffrée (HTTPS). Les demandes reçues sont gardées dans une messagerie protégée par mot de passe, accessible aux seules personnes habilitées.",
                 "The website is served over an encrypted connection (HTTPS). Requests received are kept in a password-protected mailbox, accessible only to authorised staff.",
                 "يُقدَّم الموقع عبر اتصال مشفّر (HTTPS)، وتُحفظ الطلبات الواردة في بريد إلكتروني محمي بكلمة مرور لا يطّلع عليه إلا الأشخاص المرخّص لهم.")],
        ["h2", *T("7. Cookies et stockage", "7. Cookies and storage", "7. ملفات تعريف الارتباط والتخزين")],
        ["p", *T("Le site ne dépose aucun cookie publicitaire ni de mesure d'audience. Il garde seulement, dans votre navigateur, la langue que vous avez choisie. Les polices de caractères sont chargées depuis Google Fonts, qui reçoit donc l'adresse IP de votre appareil.",
                 "The website sets no advertising or audience measurement cookies. It only keeps, in your browser, the language you chose. Fonts are loaded from Google Fonts, which therefore receives your device's IP address.",
                 "لا يضع الموقع أي ملفات تعريف ارتباط إشهارية أو لقياس عدد الزوار، ويحتفظ فقط في متصفحكم باللغة التي اخترتموها. تُحمَّل الخطوط من Google Fonts، التي تتلقى بالتالي عنوان IP الخاص بجهازكم.")],
        ["h2", *T("8. Vos droits", "8. Your rights", "8. حقوقكم")],
        ["p", *f3(lambda i: [
            f'La loi n° {LTR("09-08")} vous donne un droit d\'accès, de rectification et d\'opposition. Pour l\'exercer, écrivez à {MAIL} ou à l\'adresse du siège ; nous répondons dans les meilleurs délais. Vous pouvez aussi saisir la CNDP (Commission nationale de contrôle de la protection des données à caractère personnel) sur <a href="https://www.cndp.ma" target="_blank" rel="noopener">www.cndp.ma</a>.',
            f'Law No. {LTR("09-08")} gives you the right to access, correct and object. To exercise it, write to {MAIL} or to our head office address; we reply as quickly as possible. You can also contact the CNDP (Morocco\'s national commission for the protection of personal data) at <a href="https://www.cndp.ma" target="_blank" rel="noopener">www.cndp.ma</a>.',
            f'يخوّلكم القانون رقم {LTR("09-08")} حق الولوج والتصحيح والتعرض. لممارسة هذه الحقوق، راسلونا على {MAIL} أو على عنوان المقر، وسنرد في أقرب الآجال. ويمكنكم أيضًا اللجوء إلى اللجنة الوطنية لمراقبة حماية المعطيات ذات الطابع الشخصي (CNDP) عبر <a href="https://www.cndp.ma" target="_blank" rel="noopener">www.cndp.ma</a>.'][i])],
        ["p", *f3(lambda i: [f"{['Déclaration du traitement auprès de la CNDP, numéro :','Declaration of the processing to the CNDP, number:','التصريح بالمعالجة لدى CNDP، الرقم:'][i]} {TBC[i]}"][0])],
        ["h2", *T("9. Modifications", "9. Changes", "9. التعديلات")],
        ["p", *T("Cette politique peut évoluer. La version en vigueur est toujours celle publiée sur cette page. Dernière mise à jour : 15 décembre 2026.",
                 "This policy may change. The version in force is always the one published on this page. Last updated: 15 December 2026.",
                 "قد تتغير هذه السياسة، والصيغة السارية هي دائمًا المنشورة في هذه الصفحة. آخر تحديث: 15 دجنبر 2026.")],
    ],
}

# ------------------------------------------------------------------ Mentions légales (gardées)
mentions = {
    "crumb": T("Mentions légales", "Legal notice", "الإشعار القانوني"),
    "h1": T("Mentions légales", "Legal notice", "الإشعار القانوني"),
    "lead": T("Les informations obligatoires sur l'éditeur de ce site, son hébergement et les règles d'utilisation de ses contenus.",
              "The required information about the publisher of this website, its hosting and the rules for using its content.",
              "المعلومات الإلزامية حول ناشر هذا الموقع واستضافته وقواعد استعمال محتوياته."),
    "blocks": [
        ["legend", *LEGEND],
        ["h2", *T("1. Éditeur du site", "1. Website publisher", "1. ناشر الموقع")],
        ["li", *f3(lambda i: [["<b>Raison sociale :</b> ", "<b>Company name:</b> ", "<b>الاسم التجاري:</b> "][i] + CG_ID[i]][0])],
        ["li", *f3(lambda i: [["<b>Forme juridique et capital :</b> ", "<b>Legal form and share capital:</b> ", "<b>الشكل القانوني ورأس المال:</b> "][i] + TBC[i]][0])],
        ["li", *f3(lambda i: [["<b>RC, ICE, IF et patente :</b> ", "<b>Trade register (RC), ICE, tax ID (IF) and business licence:</b> ", "<b>السجل التجاري، التعريف الموحد للمقاولة، التعريف الضريبي والضريبة المهنية:</b> "][i] + TBC[i]][0])],
        ["li", *f3(lambda i: [["<b>Siège social et laboratoire :</b> ", "<b>Head office and laboratory:</b> ", "<b>المقر الاجتماعي والمختبر:</b> "][i] + ADR[i]][0])],
        ["li", *T("<b>Bureaux :</b> Fès et Marrakech", "<b>Offices:</b> Fez and Marrakech", "<b>المكاتب:</b> فاس ومراكش")],
        ["li", *f3(lambda i: [["<b>Contact :</b> ", "<b>Contact:</b> ", "<b>الاتصال:</b> "][i] + TEL[i] + [", ", ", ", "، "][i] + MAIL][0])],
        ["li", *f3(lambda i: [["<b>Directeur de la publication :</b> ", "<b>Publication director:</b> ", "<b>مدير النشر:</b> "][i] + TBC[i]][0])],
        ["h2", *T("2. Hébergement", "2. Hosting", "2. الاستضافة")],
        ["p", *f3(lambda i: [["Le site est hébergé par : ", "The website is hosted by: ", "يستضيف الموقعَ: "][i] + TBC[i]][0])],
        ["h2", *T("3. Accréditation et qualification", "3. Accreditation and qualification", "3. الاعتماد والتأهيل")],
        ["p", *f3(lambda i: [
            f"LEG BTP est accrédité NM ISO/CEI 17025 : 2018 par SEMAC (portée {LTR('AL 112.01/2020')}) et qualifié par le ministère de l'Équipement (certificat LAB/29). Les essais couverts par l'accréditation sont ceux listés dans la portée en vigueur, sur la page <a href=\"#certifications\">Certifications</a>.",
            f"LEG BTP is NM ISO/IEC 17025:2018 accredited by SEMAC (scope {LTR('AL 112.01/2020')}) and qualified by the Ministry of Equipment (certificate LAB/29). The tests covered by the accreditation are those listed in the current scope, on the <a href=\"#certifications\">Certifications</a> page.",
            f"LEG BTP معتمد وفق NM ISO/CEI 17025 : 2018 من طرف SEMAC (نطاق الاعتماد {LTR('AL 112.01/2020')}) ومؤهل من طرف وزارة التجهيز (الشهادة LAB/29). التجارب المشمولة بالاعتماد هي المدرجة في النطاق الساري، في صفحة <a href=\"#certifications\">الشهادات</a>."][i])],
        ["h2", *T("4. Propriété intellectuelle", "4. Intellectual property", "4. الملكية الفكرية")],
        ["p", *f3(lambda i: [
            f"Les textes, logos, photos, illustrations et documents de ce site appartiennent à LEG BTP ou sont utilisés avec l'accord de leurs auteurs. Ils sont protégés par la loi n° {LTR('2-00')} relative aux droits d'auteur et droits voisins. Toute reproduction, totale ou partielle, sans autorisation écrite de LEG BTP est interdite. Les logos des clients cités restent la propriété de leurs titulaires.",
            f"The texts, logos, photos, illustrations and documents on this website belong to LEG BTP or are used with their authors' permission. They are protected by Law No. {LTR('2-00')} on copyright and related rights. Any full or partial reproduction without LEG BTP's written permission is prohibited. The logos of the clients mentioned remain the property of their owners.",
            f"النصوص والشعارات والصور والرسوم والوثائق المنشورة في هذا الموقع ملك لـ LEG BTP أو مستعملة بموافقة أصحابها، وهي محمية بالقانون رقم {LTR('2-00')} المتعلق بحقوق المؤلف والحقوق المجاورة. يُمنع كل استنساخ كلي أو جزئي دون إذن كتابي من LEG BTP. تبقى شعارات العملاء المذكورين ملكًا لأصحابها."][i])],
        ["h2", *T("5. Informations et prix", "5. Information and prices", "5. المعلومات والأسعار")],
        ["p", *T('Les informations publiées sur ce site, en particulier les prix et les délais donnés dans les articles du blog, sont indicatives. Seul un devis écrit de LEG BTP, établi pour votre projet, engage LEG BTP, selon nos <a href="#conditions-generales">conditions générales de prestation</a>.',
                 'The information published on this website, in particular the prices and lead times given in blog articles, is for guidance only. Only a written quote from LEG BTP, prepared for your project, is binding, under our <a href="#conditions-generales">general terms of service</a>.',
                 'المعلومات المنشورة في هذا الموقع، ولا سيما الأسعار والآجال الواردة في مقالات المدونة، استرشادية فقط. وحده عرض السعر المكتوب الذي يعدّه LEG BTP لمشروعكم يُلزمه، وفق <a href="#conditions-generales">الشروط العامة للخدمات</a>.')],
        ["h2", *T("6. Liens vers d'autres sites", "6. Links to other websites", "6. الروابط نحو مواقع أخرى")],
        ["p", *T("Ce site contient des liens vers d'autres sites, comme WhatsApp ou LinkedIn. LEG BTP n'est pas responsable de leur contenu ni de leurs règles de confidentialité.",
                 "This website contains links to other websites, such as WhatsApp or LinkedIn. LEG BTP is not responsible for their content or their privacy rules.",
                 "يتضمن هذا الموقع روابط نحو مواقع أخرى مثل واتساب أو لينكدإن. لا يتحمل LEG BTP مسؤولية محتواها ولا قواعد الخصوصية الخاصة بها.")],
        ["h2", *T("7. Données personnelles", "7. Personal data", "7. المعطيات الشخصية")],
        ["p", *T('L\'utilisation de vos données est expliquée dans notre <a href="#confidentialite">politique de confidentialité</a>.',
                 'How we use your data is explained in our <a href="#confidentialite">privacy policy</a>.',
                 'نشرح كيفية استعمال معطياتكم في <a href="#confidentialite">سياسة الخصوصية</a>.')],
        ["h2", *T("8. Droit applicable", "8. Governing law", "8. القانون المطبق")],
        ["p", *T("Ces mentions sont régies par le droit marocain. Tout litige relève des tribunaux compétents de Casablanca.",
                 "This notice is governed by Moroccan law. Any dispute falls under the jurisdiction of the competent courts of Casablanca.",
                 "يخضع هذا الإشعار للقانون المغربي، ويختص بالنظر في كل نزاع المحاكم المختصة بالدار البيضاء.")],
    ],
}

form_note = T('Vos informations servent uniquement à répondre à votre demande. <a href="#confidentialite">Politique de confidentialité</a>',
              'Your details are only used to answer your request. <a href="#confidentialite">Privacy policy</a>',
              'تُستعمل معلوماتكم فقط للرد على طلبكم. <a href="#confidentialite">سياسة الخصوصية</a>')
footer = [T("Mentions légales", "Legal notice", "الإشعار القانوني"),
          T("Conditions générales", "Terms of service", "الشروط العامة"),
          T("Politique de confidentialité", "Privacy policy", "سياسة الخصوصية")]
desc = {
    "mentions-legales": T("Mentions légales du site de LEG BTP, laboratoire géotechnique à Casablanca : éditeur, hébergement, propriété intellectuelle.",
                          "Legal notice for the LEG BTP website, geotechnical laboratory in Casablanca: publisher, hosting, intellectual property.",
                          "الإشعار القانوني لموقع LEG BTP، المختبر الجيوتقني بالدار البيضاء: الناشر، الاستضافة، الملكية الفكرية."),
    "conditions-generales": T("Conditions générales de prestation de LEG BTP : devis, délais, accréditation ISO 17025, responsabilité, rapports, paiement et litiges.",
                              "LEG BTP general terms of service: quotes, lead times, ISO 17025 accreditation, liability, reports, payment and disputes.",
                              "الشروط العامة لخدمات LEG BTP: عروض الأسعار، الآجال، اعتماد ISO 17025، المسؤولية، التقارير، الأداء والنزاعات."),
    "confidentialite": T("Comment LEG BTP utilise et protège les données envoyées par le formulaire de devis et WhatsApp, et comment exercer vos droits (loi 09-08).",
                         "How LEG BTP uses and protects the data sent through the quote form and WhatsApp, and how to exercise your rights (Law 09-08).",
                         "كيف يستعمل LEG BTP المعطيات المرسلة عبر استمارة عرض السعر وواتساب ويحميها، وكيف تمارسون حقوقكم (القانون 09-08)."),
}

if __name__ == "__main__":
    p = ROOT / "src/data/site.json"
    site = json.loads(p.read_text(encoding="utf-8"))
    site["legal"] = {"mentions-legales": mentions, "conditions-generales": cg, "confidentialite": conf,
                     "form_note": form_note, "footer": footer}
    site["descriptions"].update(desc)
    p.write_text(json.dumps(site, ensure_ascii=False, indent=1), encoding="utf-8")
    print("pages légales écrites")
