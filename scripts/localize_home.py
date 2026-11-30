# -*- coding: utf-8 -*-
"""One-off: derives ar.html from fr.html, localises tool tiles/links in fr.html and ar.html, adds hreflang to index.html."""
import re, sys
sys.path.insert(0, 'scripts')
import i18n_tools_fr as FR, i18n_tools_ar as AR
S = 'https://grainroomapp.vercel.app'
HL = f'''  <link rel="alternate" hreflang="en" href="{S}/">
  <link rel="alternate" hreflang="fr" href="{S}/fr">
  <link rel="alternate" hreflang="ar" href="{S}/ar">
  <link rel="alternate" hreflang="x-default" href="{S}/">
'''
def tiles(h, mod, pf):
    def tile(m):
        slug = m.group(1); d = mod.tool({'slug': slug})
        return m.group(0) if not d else m.group(0)
    h = re.sub(r'href="/tools/([a-z0-9-]+)"', lambda m: f'href="{pf}/tools/{m.group(1)}"', h)
    def nm(m):
        slug = m.group(1); d = mod.tool({'slug': slug})
        return re.sub(r'<span class="tt">.*?</span>(?=</a>)', f'<span class="tt">{d["name"]}</span>', m.group(0), count=1, flags=re.S) if d else m.group(0)
    h = re.sub(rf'<a href="{pf}/tools/([a-z0-9-]+)">.*?</a>', nm, h)
    return h
fr = open('fr.html', encoding='utf-8').read()
assert 'href="/fr/tools' not in fr, 'fr.html already localised; restore it from git first'
fr = re.sub(r'  <link rel="alternate" hreflang="en".*?x-default" href="[^"]*">\n', HL, fr, flags=re.S)
fr = fr.replace(' (Pages des outils en anglais.)', '')
fr = fr.replace('<a href="/tools">Outils</a>', '<a href="/fr/tools">Outils</a>').replace('<a href="/tools"><b>', '<a href="/fr/tools"><b>')
fr = fr.replace('<a href="/about">', '<a href="/fr/about">').replace('<a href="/privacy">', '<a href="/fr/privacy">')
fr = fr.replace('<a href="/fr/privacy">Confidentialité</a> · ', '<a href="/fr/privacy">Confidentialité</a> · \n        <a href="/fr/proof">Prouvez-le</a> · ')
fr = fr.replace('<a href="/">EN</a>', '<a href="/" hreflang="en">EN</a>\n        <a href="/ar" hreflang="ar">العربية</a>')
fr = fr.replace('<a href="/">English</a>', '<a href="/">English</a> · \n        <a href="/ar">العربية</a>')
fr = tiles(fr, FR, '/fr')
open('fr.html', 'w', encoding='utf-8').write(fr)

ar = fr
R = [
 ('<html lang="fr">', '<html lang="ar" dir="rtl">'),
 ('<title>Grainroom App — Éditeur Photo Gratuit en Ligne & Studio Web</title>', '<title>Grainroom App — محرر صور مجاني عبر الإنترنت واستوديو ويب</title>'),
 ('content="Grainroom App est un éditeur de photos 100 % en ligne et gratuit, accessible directement depuis votre navigateur web sans installation."', 'content="Grainroom App محرر صور مجاني بالكامل عبر الإنترنت، يعمل مباشرة في متصفحك دون تثبيت أو تسجيل."'),
 ('content="grainroom app, éditeur photo en ligne, éditeur photo gratuit, web app, dans le navigateur, sans téléchargement, studio photo web, alternative photoshop gratuite, retouche photo gratuite"', 'content="grainroom app, محرر صور اونلاين, محرر صور مجاني, تعديل الصور, بدون تحميل, بديل فوتوشوب مجاني, تحرير الصور في المتصفح"'),
 ('rel="canonical" href="https://grainroomapp.vercel.app/fr"', 'rel="canonical" href="https://grainroomapp.vercel.app/ar"'),
 ('content="https://grainroomapp.vercel.app/fr"', 'content="https://grainroomapp.vercel.app/ar"'),
 ('"url": "https://grainroomapp.vercel.app/fr"', '"url": "https://grainroomapp.vercel.app/ar"'),
 ('content="Grainroom App — Éditeur Photo Gratuit en Ligne & Studio Web"', 'content="Grainroom App — محرر صور مجاني عبر الإنترنت واستوديو ويب"'),
 ('content="Web app d’édition photo gratuite : calques, masques, réglages et effets argentiques, en ligne dans le navigateur. Sans téléchargement ni inscription."', 'content="تطبيق ويب مجاني لتحرير الصور: طبقات وأقنعة وتعديلات وتأثيرات أفلام تقليدية، داخل المتصفح. بلا تحميل وبلا تسجيل."'),
 ('content="Web app photo gratuite, dans le navigateur. Calques, masques, réglages, export. Sans téléchargement."', 'content="تطبيق صور مجاني داخل المتصفح. طبقات وأقنعة وتعديلات وتصدير. بلا تحميل."'),
 ('content="fr_FR"', 'content="ar_AR"'),
 ('"Éditeur Photo Gratuit en Ligne"]', '"محرر صور مجاني عبر الإنترنت"]'),
 ('"inLanguage": "fr"', '"inLanguage": "ar"'),
 ('"Éditeur photo gratuit en ligne et studio dans le navigateur. Retouchez vos photos avec calques, réglages et effets argentiques directement dans votre navigateur web."', '"محرر صور مجاني عبر الإنترنت واستوديو داخل المتصفح. عدّل صورك بالطبقات والتعديلات وتأثيرات الأفلام مباشرة في متصفحك."'),
 ('"Grainroom App est l’application web, utilisable dans le navigateur sans téléchargement. Elle est distincte de l’application mobile Grainroom Photo Studio."', '"Grainroom App هو تطبيق الويب الذي يعمل في المتصفح دون تحميل، وهو مختلف عن تطبيق الجوال Grainroom Photo Studio."'),
 ('"priceCurrency": "EUR"', '"priceCurrency": "USD"'),
 ('"Calques et modes de fusion"', '"الطبقات وأنماط المزج"'), ('"Masques de calque et sélections"', '"أقنعة الطبقات والتحديدات"'),
 ('"Tampon de duplication et correcteur"', '"أداة الاستنساخ وأداة الإصلاح"'), ('"Réglages non destructifs et effets argentiques"', '"تعديلات غير مدمرة وتأثيرات أفلام تقليدية"'),
 ('"Transformation libre, filtres et texte"', '"تحويل حر ومرشحات ونص"'), ('"Export PNG JPEG WebP"', '"تصدير PNG وJPEG وWebP"'),
 ('family=DM+Sans:wght@400;500;700&', 'family=Noto+Sans+Arabic:wght@400;500;700&family=DM+Sans:wght@400;500;700&'),
 ('<link rel="stylesheet" href="/assets/glow.css">', '<link rel="stylesheet" href="/assets/glow.css">\n<link rel="stylesheet" href="/assets/rtl.css">'),
 ('<a href="/fr" class="logo">', '<a href="/ar" class="logo">'),
 ('<a href="/" hreflang="en">EN</a>\n        <a href="/ar" hreflang="ar">العربية</a>', '<a href="/" hreflang="en">EN</a>\n        <a href="/fr" hreflang="fr">FR</a>'),
 ('<a href="/editor">Éditeur</a>', '<a href="/editor">المحرر</a>'),
 ('<a href="/fr/tools">Outils</a>', '<a href="/ar/tools">الأدوات</a>'),
 ('Ouvrir l’éditeur →', 'افتح المحرر ←'),
 ('Web App · 100 % gratuit · Sans téléchargement · Sans inscription', 'تطبيق ويب · مجاني 100% · بلا تحميل · بلا تسجيل'),
 ('<em>Éditeur photo gratuit en ligne</em>', '<em>محرر صور مجاني عبر الإنترنت</em>'),
 ('Grainroom App est une web app : retouchez vos photos en ligne, directement dans le navigateur, sans téléchargement ni installation. Vrais calques, masques, sélections, tampon de duplication, correcteur et réglages argentiques. Ouvrez une photo et commencez instantanément.', 'Grainroom App تطبيق ويب: عدّل صورك عبر الإنترنت مباشرة في المتصفح، دون تحميل أو تثبيت. طبقات حقيقية وأقنعة وتحديدات وأداة استنساخ وأداة إصلاح وتعديلات بأسلوب الأفلام التقليدية. افتح صورة وابدأ فورًا.'),
 ('Commencer gratuitement', 'ابدأ مجانًا'), ('Voir les fonctionnalités', 'شاهد المزايا'),
 ('Vous cherchez l’application mobile ? <strong>Grainroom Photo Studio</strong> est une application distincte pour téléphone. Ici, c’est <strong>Grainroom App</strong>, la version web : en ligne, dans le navigateur, sans téléchargement.', 'تبحث عن تطبيق الجوال؟ <strong>Grainroom Photo Studio</strong> تطبيق منفصل للهاتف. هنا <strong>Grainroom App</strong>، نسخة الويب: عبر الإنترنت وداخل المتصفح وبلا تحميل.'),
 ('Tout ce qu’il faut pour de vraies retouches', 'كل ما تحتاجه لتعديل حقيقي للصور'),
 ('Calques & Modes de fusion', 'الطبقات وأنماط المزج'), ('Pile de calques complète avec opacité, visibilité et modes de fusion.', 'مجموعة طبقات كاملة مع الشفافية والإظهار والإخفاء وأنماط المزج.'),
 ('Masques de calque', 'أقنعة الطبقات'), ('Peignez des masques, inversez et affinez — édition non destructive.', 'ارسم الأقنعة واعكسها وحسّنها — تحرير غير مدمر.'),
 ('Tampon & Correcteur', 'الاستنساخ والإصلاح'), ('Tampon de duplication et correcteur de tâches pour des retouches propres.', 'أداة استنساخ وأداة إصلاح للبقع للحصول على تعديلات نظيفة.'),
 ('Baguette magique & Sélections', 'العصا السحرية والتحديدات'), ('Sélections rapides, contour progressif, inversion et plus.', 'تحديدات سريعة وحواف متدرجة وعكس التحديد وغير ذلك.'),
 ('<h3>Réglages</h3>', '<h3>التعديلات</h3>'), ('Exposition, courbes, TSL, température et looks créatifs.', 'التعريض والمنحنيات وتدرج الألوان ودرجة الحرارة وأنماط إبداعية.'),
 ('<h3>Export</h3>', '<h3>التصدير</h3>'), ('PNG, JPEG ou WebP avec contrôle de qualité et d’échelle.', 'PNG أو JPEG أو WebP مع التحكم في الجودة والمقاس.'),
 ('Prêt à éditer ?', 'جاهز للتعديل؟'), ('Pas de compte. Pas d’installation. Ouvrez l’éditeur et déposez votre photo.', 'بلا حساب وبلا تثبيت. افتح المحرر وأسقط صورتك.'),
 ('Ouvrir Grainroom', 'افتح Grainroom'),
 ('Outils d’image gratuits en ligne', 'أدوات صور مجانية عبر الإنترنت'),
 ('Des outils web qui tournent dans votre navigateur : sans téléchargement, sans envoi de fichiers, sans inscription.', 'أدوات ويب تعمل داخل متصفحك: بلا تحميل وبلا رفع ملفات وبلا تسجيل.'),
 ('<b>Tous les outils →</b>', '<b>كل الأدوات ←</b>'),
 ('Questions fréquentes', 'أسئلة شائعة'),
 ('Grainroom App est-elle la même chose que l’application mobile Grainroom Photo Studio ?', 'هل Grainroom App هو نفسه تطبيق الجوال Grainroom Photo Studio؟'),
 ('Non. Grainroom App est la web app utilisable en ligne, dans votre navigateur, sans téléchargement. Grainroom Photo Studio est une application mobile distincte.', 'لا. Grainroom App هو تطبيق الويب الذي يعمل عبر الإنترنت داخل المتصفح دون تحميل. أما Grainroom Photo Studio فتطبيق جوال منفصل.'),
 ('Dois-je télécharger ou installer quelque chose ?', 'هل يجب أن أحمّل شيئًا أو أثبّته؟'),
 ('Non. Grainroom App fonctionne entièrement dans le navigateur, sans téléchargement. Vous pouvez aussi l’installer depuis le menu du navigateur pour l’utiliser hors ligne.', 'لا. يعمل Grainroom App بالكامل داخل المتصفح دون تحميل. ويمكنك أيضًا تثبيته من قائمة المتصفح لاستخدامه دون إنترنت.'),
 ('Grainroom est-il vraiment gratuit ?', 'هل Grainroom مجاني فعلًا؟'),
 ('Oui. Entièrement gratuit, sans compte, sans filigrane sur les exports.', 'نعم. مجاني بالكامل، بلا حساب وبلا علامة مائية على الملفات المصدّرة.'),
 ('Ma photo quitte-t-elle mon ordinateur ?', 'هل تغادر صورتي جهازي؟'),
 ('Non. Tout s’exécute localement dans votre navigateur. Rien n’est envoyé sur nos serveurs.', 'لا. كل شيء يعمل محليًا داخل متصفحك. لا يُرسل أي شيء إلى خوادمنا.'),
 ('Puis-je l’utiliser pour un usage commercial ?', 'هل يمكنني استخدامه لأغراض تجارية؟'),
 ('Oui. Vous pouvez utiliser l’éditeur et les fichiers exportés pour des projets personnels et commerciaux.', 'نعم. يمكنك استخدام المحرر والملفات المصدّرة في مشاريع شخصية وتجارية.'),
 ('Est-ce affilié à Adobe ?', 'هل هو تابع لشركة Adobe؟'),
 ('Non. Grainroom est une alternative indépendante et gratuite. « Photoshop » est une marque d’Adobe Inc.', 'لا. Grainroom بديل مستقل ومجاني. «Photoshop» علامة تجارية لشركة Adobe Inc.'),
 ('— Éditeur photo gratuit en ligne et studio web ·', '— محرر صور مجاني عبر الإنترنت واستوديو ويب ·'),
 ('<a href="/editor">Ouvrir l’éditeur</a>', '<a href="/editor">افتح المحرر</a>'),
 ('<a href="/fr/about">À propos</a>', '<a href="/ar/about">من نحن</a>'),
 ('<a href="/fr/privacy">Confidentialité</a>', '<a href="/ar/privacy">الخصوصية</a>'),
 ('<a href="/fr/proof">Prouvez-le</a>', '<a href="/ar/proof">تحقّق بنفسك</a>'),
 ('<a href="/">English</a> · \n        <a href="/ar">العربية</a>', '<a href="/">English</a> · \n        <a href="/fr">Français</a>'),
 ('Non affilié à Adobe. « Photoshop » est une marque d’Adobe Inc. Utilisée ici uniquement pour décrire la catégorie d’outil.', 'غير تابع لشركة Adobe. «Photoshop» علامة تجارية لشركة Adobe Inc. وتُذكر هنا فقط لوصف فئة الأداة.'),
]
for a, b in R:
    if a not in ar: print('MISSING', a[:60])
    ar = ar.replace(a, b)
ar = tiles(ar.replace('href="/fr/tools', 'href="/ar/tools'), AR, '/ar')
# the fr-named tiles got French names; re-run name replacement with Arabic
ar = re.sub(r'<a href="/ar/tools/([a-z0-9-]+)">.*?</a>', lambda m: re.sub(r'<span class="tt">.*?</span>', f'<span class="tt">{AR.tool({"slug": m.group(1)})["name"]}</span>', m.group(0), count=1) if AR.tool({"slug": m.group(1)}) else m.group(0), ar, flags=re.S)
open('ar.html', 'w', encoding='utf-8').write(ar)

ix = open('index.html', encoding='utf-8').read()
if 'hreflang' not in ix:
    ix = ix.replace('  <link rel="canonical" href="https://grainroomapp.vercel.app/" />\n', '  <link rel="canonical" href="https://grainroomapp.vercel.app/" />\n' + HL, 1)
    open('index.html', 'w', encoding='utf-8').write(ix)
