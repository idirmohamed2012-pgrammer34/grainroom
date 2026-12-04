# -*- coding: utf-8 -*-
"""Interface strings and long-form page bodies (about, privacy, proof, 404) for every language.
English is the source of truth; build_pages.py falls back to English for a missing key."""

LANGS = ['en', 'fr', 'ar']
PFX = {'en': '', 'fr': '/fr', 'ar': '/ar'}
HTML_LANG = {'en': 'en', 'fr': 'fr', 'ar': 'ar'}
OG_LOCALE = {'en': 'en_US', 'fr': 'fr_FR', 'ar': 'ar_AR'}
LANG_NAME = {'en': 'English', 'fr': 'Français', 'ar': 'العربية'}

UI = {
'en': {
  'nav_merge': 'Merge PDF', 'nav_split': 'Split PDF', 'nav_compress': 'Compress', 'nav_convert': 'Convert', 'nav_all': 'All tools',
  'nav_editor': 'Editor', 'nav_open': 'Open Editor →', 'crumb_home': 'Home', 'crumb_tools': 'Tools', 'crumb_about': 'About', 'crumb_privacy': 'Privacy', 'crumb_proof': 'Prove it',
  'cat_All': 'All', 'cat_Optimise': 'Optimise', 'cat_Edit': 'Edit', 'cat_Convert': 'Convert', 'cat_PDF': 'PDF', 'cat_Create': 'Create', 'cat_Privacy': 'Privacy', 'cat_Documents': 'Documents', 'cat_Design': 'Design',
  'how': 'How to use it', 'faq': 'Frequently asked questions', 'more': 'More free tools',
  'editor_cta': 'Need more than a quick fix? Open the <a href="/editor">Grainroom online photo editor</a> for layers, masks, retouching and film looks, free in your browser.',
  'noscript': 'This tool needs JavaScript. Nothing is uploaded: it all runs in your browser.',
  'trust1': 'Private', 'trust1d': 'Files never leave your device', 'trust2': 'Instant', 'trust2d': 'No queue, no waiting for a server', 'trust3': 'Free', 'trust3d': 'No signup, no watermark',
  'trust_proof': 'Don’t take our word for it: prove it yourself →',
  'new': 'New', 'hub_title': 'Free Online Image & PDF Tools — Compress, Convert, Merge | Grainroom',
  'hub_desc': 'Every tool to work with images and PDFs, free and in your browser: compress, convert, resize, merge, split, watermark, remove EXIF, collage, QR code and more. No upload, no signup.',
  'hub_eyebrow': '{n} free tools · no upload', 'hub_h1': 'Every tool to work with <em>images and PDFs</em>',
  'hub_lead': 'Free, fast and private. Everything runs in your browser: no upload, no signup, no limits. <span lang="fr">En ligne, dans le navigateur, sans téléchargement.</span>',
  'stat1': 'free tools', 'stat2': 'files uploaded', 'stat3': 'signups', 'stat4': 'files per day', 'search_ph': 'Search {n} tools (compress, pdf, gif, qr…)', 'search_label': 'Search tools',
  'cats_label': 'Categories', 'none': 'No tool matches your search.',
  'hub_editor_h': 'Grainroom Photo Editor', 'hub_editor_p': 'Need more than a quick fix? Layers, masks, selections, retouching and film looks, free in your browser.',
  'hub_ld_name': 'Free online image and PDF tools',
  'hub_ld_desc': 'Free image and PDF tools that run in your browser: compress, convert, resize, merge, split, watermark, remove EXIF, collage, meme, QR code and more.',
  'f_app': 'Grainroom App', 'f_editor': 'Free online photo editor', 'f_tools': 'All tools', 'f_about': 'About', 'f_privacy': 'Privacy', 'f_proof': 'Prove it yourself', 'f_feedback': 'Feedback',
  'f_tag': 'Grainroom App is a web app that runs in your browser. It is separate from the Grainroom Photo Studio mobile app.',
  'skip': 'Language',
  'b_Free': 'Free', 'b_No upload': 'No upload', 'b_Batch': 'Batch', 'b_No watermark': 'No watermark', 'b_300 dpi': '300 dpi', 'b_No tracking': 'No tracking', 'b_PNG & SVG': 'PNG & SVG', 'b_Flat PNG': 'Flat PNG',
  'b_Lossless': 'Lossless', 'b_ZIP': 'ZIP', 'b_Offline': 'Offline', 'b_Private': 'Private',
  'nf_title': 'Page not found — Grainroom App', 'nf_desc': 'This page does not exist. Try the free online photo editor or the image tools.', 'nf_h1': 'Page not found',
  'nf_p': 'The page you are looking for does not exist.', 'nf_btn1': 'Open the editor', 'nf_btn2': 'Browse all tools',
},
'fr': {
  'nav_merge': 'Fusionner PDF', 'nav_split': 'Diviser PDF', 'nav_compress': 'Compresser', 'nav_convert': 'Convertir', 'nav_all': 'Tous les outils',
  'nav_editor': 'Éditeur', 'nav_open': 'Ouvrir l’éditeur →', 'crumb_home': 'Accueil', 'crumb_tools': 'Outils', 'crumb_about': 'À propos', 'crumb_privacy': 'Confidentialité', 'crumb_proof': 'Vérifiez-le',
  'cat_All': 'Tous', 'cat_Optimise': 'Optimiser', 'cat_Edit': 'Éditer', 'cat_Convert': 'Convertir', 'cat_PDF': 'PDF', 'cat_Create': 'Créer', 'cat_Privacy': 'Confidentialité', 'cat_Documents': 'Documents', 'cat_Design': 'Design',
  'how': 'Comment l’utiliser', 'faq': 'Questions fréquentes', 'more': 'D’autres outils gratuits',
  'editor_cta': 'Besoin de plus qu’une retouche rapide ? Ouvrez l’<a href="/editor">éditeur photo en ligne Grainroom</a> : calques, masques, retouche et rendus argentiques, gratuit dans votre navigateur.',
  'noscript': 'Cet outil nécessite JavaScript. Rien n’est envoyé : tout se passe dans votre navigateur.',
  'trust1': 'Privé', 'trust1d': 'Vos fichiers ne quittent jamais votre appareil', 'trust2': 'Instantané', 'trust2d': 'Pas de file d’attente, pas d’attente d’un serveur', 'trust3': 'Gratuit', 'trust3d': 'Sans inscription, sans filigrane',
  'trust_proof': 'Ne nous croyez pas sur parole : vérifiez-le vous-même →',
  'new': 'Nouveau', 'hub_title': 'Outils gratuits en ligne pour images et PDF — compresser, convertir, fusionner | Grainroom',
  'hub_desc': 'Tous les outils pour travailler vos images et PDF, gratuits et dans votre navigateur : compresser, convertir, redimensionner, fusionner, diviser, filigrane, supprimer les EXIF, collage, QR code et plus. Sans envoi de fichiers, sans inscription.',
  'hub_eyebrow': '{n} outils gratuits · sans envoi de fichiers', 'hub_h1': 'Tous les outils pour vos <em>images et PDF</em>',
  'hub_lead': 'Gratuit, rapide et privé. Tout se passe dans votre navigateur : sans téléchargement, sans inscription, sans limite. En ligne, dans le navigateur, sans téléchargement.',
  'stat1': 'outils gratuits', 'stat2': 'fichiers envoyés', 'stat3': 'inscriptions', 'stat4': 'fichiers par jour', 'search_ph': 'Rechercher parmi {n} outils (compresser, pdf, gif, qr…)', 'search_label': 'Rechercher un outil',
  'cats_label': 'Catégories', 'none': 'Aucun outil ne correspond à votre recherche.',
  'hub_editor_h': 'Éditeur photo Grainroom', 'hub_editor_p': 'Besoin de plus qu’une retouche rapide ? Calques, masques, sélections, retouche et rendus argentiques, gratuit dans votre navigateur.',
  'hub_ld_name': 'Outils gratuits en ligne pour images et PDF',
  'hub_ld_desc': 'Outils gratuits pour images et PDF qui fonctionnent dans votre navigateur : compresser, convertir, redimensionner, fusionner, diviser, filigrane, supprimer les EXIF, collage, mème, QR code et plus.',
  'f_app': 'Grainroom App', 'f_editor': 'Éditeur photo en ligne gratuit', 'f_tools': 'Tous les outils', 'f_about': 'À propos', 'f_privacy': 'Confidentialité', 'f_proof': 'Vérifiez-le vous-même', 'f_feedback': 'Retours',
  'f_tag': 'Grainroom App est une application web qui fonctionne dans votre navigateur. Elle est distincte de l’application mobile Grainroom Photo Studio.',
  'skip': 'Langue',
  'b_Free': 'Gratuit', 'b_No upload': 'Sans envoi', 'b_Batch': 'Par lot', 'b_No watermark': 'Sans filigrane', 'b_300 dpi': '300 dpi', 'b_No tracking': 'Sans suivi', 'b_PNG & SVG': 'PNG et SVG', 'b_Flat PNG': 'PNG à plat',
  'b_Lossless': 'Sans perte', 'b_ZIP': 'ZIP', 'b_Offline': 'Hors ligne', 'b_Private': 'Privé',
  'nf_title': 'Page introuvable — Grainroom App', 'nf_desc': 'Cette page n’existe pas. Essayez l’éditeur photo en ligne gratuit ou les outils pour images.', 'nf_h1': 'Page introuvable',
  'nf_p': 'La page que vous cherchez n’existe pas.', 'nf_btn1': 'Ouvrir l’éditeur', 'nf_btn2': 'Voir tous les outils',
},
'ar': {
  'nav_merge': 'دمج PDF', 'nav_split': 'تقسيم PDF', 'nav_compress': 'ضغط', 'nav_convert': 'تحويل', 'nav_all': 'جميع الأدوات',
  'nav_editor': 'المحرر', 'nav_open': 'افتح المحرر ←', 'crumb_home': 'الرئيسية', 'crumb_tools': 'الأدوات', 'crumb_about': 'من نحن', 'crumb_privacy': 'الخصوصية', 'crumb_proof': 'تحقق بنفسك',
  'cat_All': 'الكل', 'cat_Optimise': 'تحسين', 'cat_Edit': 'تحرير', 'cat_Convert': 'تحويل', 'cat_PDF': 'PDF', 'cat_Create': 'إنشاء', 'cat_Privacy': 'الخصوصية', 'cat_Documents': 'المستندات', 'cat_Design': 'التصميم',
  'how': 'طريقة الاستخدام', 'faq': 'الأسئلة الشائعة', 'more': 'المزيد من الأدوات المجانية',
  'editor_cta': 'تحتاج أكثر من تعديل سريع؟ افتح <a href="/editor">محرر صور Grainroom عبر الإنترنت</a> للطبقات والأقنعة والتنقيح وتأثيرات الأفلام، مجانًا داخل المتصفح.',
  'noscript': 'تحتاج هذه الأداة إلى JavaScript. لا يُرفع أي شيء: كل المعالجة تتم داخل متصفحك.',
  'trust1': 'خصوصية', 'trust1d': 'ملفاتك لا تغادر جهازك أبدًا', 'trust2': 'فوري', 'trust2d': 'بلا طوابير ولا انتظار لخادم', 'trust3': 'مجاني', 'trust3d': 'بلا تسجيل وبلا علامة مائية',
  'trust_proof': 'لا تصدّقنا على كلامنا: تحقّق بنفسك ←',
  'new': 'جديد', 'hub_title': 'أدوات مجانية للصور وملفات PDF عبر الإنترنت — ضغط وتحويل ودمج | Grainroom',
  'hub_desc': 'كل الأدوات للعمل على الصور وملفات PDF، مجانية وداخل متصفحك: ضغط وتحويل وتغيير الحجم ودمج وتقسيم وعلامة مائية وحذف بيانات EXIF وكولاج ورمز QR وأكثر. بلا رفع للملفات وبلا تسجيل.',
  'hub_eyebrow': '{n} أداة مجانية · بلا رفع للملفات', 'hub_h1': 'كل الأدوات للعمل على <em>الصور وملفات PDF</em>',
  'hub_lead': 'مجاني وسريع وخاص. كل شيء يعمل داخل متصفحك: بلا رفع وبلا تسجيل وبلا حدود. عبر الإنترنت، داخل المتصفح، بدون تحميل أي برنامج.',
  'stat1': 'أداة مجانية', 'stat2': 'ملف مرفوع', 'stat3': 'تسجيل', 'stat4': 'ملف في اليوم', 'search_ph': 'ابحث بين {n} أداة (ضغط، pdf، gif، qr…)', 'search_label': 'ابحث عن أداة',
  'cats_label': 'الفئات', 'none': 'لا توجد أداة تطابق بحثك.',
  'hub_editor_h': 'محرر صور Grainroom', 'hub_editor_p': 'تحتاج أكثر من تعديل سريع؟ طبقات وأقنعة وتحديدات وتنقيح وتأثيرات الأفلام، مجانًا داخل المتصفح.',
  'hub_ld_name': 'أدوات مجانية للصور وملفات PDF عبر الإنترنت',
  'hub_ld_desc': 'أدوات مجانية للصور وملفات PDF تعمل داخل متصفحك: ضغط وتحويل وتغيير الحجم ودمج وتقسيم وعلامة مائية وحذف بيانات EXIF وكولاج وميم ورمز QR وأكثر.',
  'f_app': 'Grainroom App', 'f_editor': 'محرر صور مجاني عبر الإنترنت', 'f_tools': 'جميع الأدوات', 'f_about': 'من نحن', 'f_privacy': 'الخصوصية', 'f_proof': 'تحقق بنفسك', 'f_feedback': 'ملاحظاتك',
  'f_tag': 'Grainroom App تطبيق ويب يعمل داخل متصفحك. وهو منفصل عن تطبيق الجوال Grainroom Photo Studio.',
  'skip': 'اللغة',
  'b_Free': 'مجاني', 'b_No upload': 'بلا رفع', 'b_Batch': 'دفعات', 'b_No watermark': 'بلا علامة مائية', 'b_300 dpi': '300 dpi', 'b_No tracking': 'بلا تتبع', 'b_PNG & SVG': 'PNG وSVG', 'b_Flat PNG': 'PNG مسطّح',
  'b_Lossless': 'بلا فقدان', 'b_ZIP': 'ZIP', 'b_Offline': 'بدون إنترنت', 'b_Private': 'خاص',
  'nf_title': 'الصفحة غير موجودة — Grainroom App', 'nf_desc': 'هذه الصفحة غير موجودة. جرّب محرر الصور المجاني عبر الإنترنت أو أدوات الصور.', 'nf_h1': 'الصفحة غير موجودة',
  'nf_p': 'الصفحة التي تبحث عنها غير موجودة.', 'nf_btn1': 'افتح المحرر', 'nf_btn2': 'تصفّح كل الأدوات',
},
}

# {issues} and {today} are filled by the builder. Plain HTML, one block per page.
ABOUT = {
'en': dict(title='About Grainroom App — Free Online Photo Editor & Web Studio',
  desc='About Grainroom App: a free, private photo editor and set of image tools that run entirely in your web browser. Learn how it works and how it differs from the Photo Studio mobile app.',
  h1='About Grainroom App', lead='A free photo editor and image toolkit that lives in your browser.',
  body='''<section class="block"><h2>What it is</h2>
<p>Grainroom App is a web app: open the page and start editing. There is nothing to install and no account to create. The <a href="/editor">editor</a> offers layers, masks, selections, free transform, retouching, film looks, text and stickers. The <a href="/tools">tools</a> handle quick jobs such as compressing, converting, resizing, merging PDFs and removing location data from photos.</p></section>
<section class="block"><h2>Web app vs. mobile app</h2>
<p><strong>Grainroom App</strong> (this site, grainroomapp.vercel.app) runs in your browser on any device with a modern browser. <strong>Grainroom Photo Studio</strong> is a separate mobile app. They are different products with different features.</p></section>
<section class="block"><h2>How it works</h2>
<p>Everything is processed by your browser using the canvas and standard web APIs. Your photos are not uploaded to a server. After the first visit the editor and tools are cached so they keep working offline. You can check this yourself on the <a href="/proof">prove-it-yourself page</a>, and details are on the <a href="/privacy">privacy page</a>.</p></section>
<section class="block"><h2>Feedback</h2>
<p>Found a bug or want a tool added? Open an issue on <a href="{issues}" rel="noopener">GitHub</a>.</p></section>'''),
'fr': dict(title='À propos de Grainroom App — Éditeur photo gratuit en ligne et studio web',
  desc='À propos de Grainroom App : un éditeur photo gratuit et privé et une série d’outils pour images qui fonctionnent entièrement dans votre navigateur. Découvrez comment il fonctionne et en quoi il diffère de l’application mobile Photo Studio.',
  h1='À propos de Grainroom App', lead='Un éditeur photo gratuit et une boîte à outils pour images, directement dans votre navigateur.',
  body='''<section class="block"><h2>Ce que c’est</h2>
<p>Grainroom App est une application web : ouvrez la page et commencez à éditer. Rien à installer, aucun compte à créer. L’<a href="/editor">éditeur</a> propose des calques, des masques, des sélections, la transformation libre, la retouche, des rendus argentiques, du texte et des autocollants. Les <a href="/tools">outils</a> règlent les petits travaux : compresser, convertir, redimensionner, fusionner des PDF ou retirer les données de localisation d’une photo.</p></section>
<section class="block"><h2>Application web ou application mobile</h2>
<p><strong>Grainroom App</strong> (ce site, grainroomapp.vercel.app) fonctionne dans votre navigateur, sur tout appareil doté d’un navigateur récent. <strong>Grainroom Photo Studio</strong> est une application mobile distincte. Ce sont deux produits différents, avec des fonctions différentes.</p></section>
<section class="block"><h2>Comment ça marche</h2>
<p>Tout est traité par votre navigateur, avec le canvas et les API web standard. Vos photos ne sont pas envoyées à un serveur. Après la première visite, l’éditeur et les outils sont mis en cache pour continuer à fonctionner hors ligne. Vous pouvez le vérifier vous-même sur la <a href="/proof">page « Vérifiez-le vous-même »</a>, et les détails sont sur la <a href="/privacy">page confidentialité</a>.</p></section>
<section class="block"><h2>Vos retours</h2>
<p>Un bug, ou un outil à ajouter ? Ouvrez un ticket sur <a href="{issues}" rel="noopener">GitHub</a>.</p></section>'''),
'ar': dict(title='عن Grainroom App — محرر صور مجاني عبر الإنترنت واستوديو ويب',
  desc='عن Grainroom App: محرر صور مجاني وخاص ومجموعة أدوات للصور تعمل بالكامل داخل متصفحك. اعرف كيف يعمل وبماذا يختلف عن تطبيق الجوال Photo Studio.',
  h1='عن Grainroom App', lead='محرر صور مجاني ومجموعة أدوات للصور، داخل متصفحك مباشرة.',
  body='''<section class="block"><h2>ما هو؟</h2>
<p>Grainroom App تطبيق ويب: افتح الصفحة وابدأ التحرير. لا شيء يُثبَّت ولا حساب يجب إنشاؤه. يوفّر <a href="/editor">المحرر</a> الطبقات والأقنعة والتحديدات والتحويل الحر والتنقيح وتأثيرات الأفلام والنصوص والملصقات. أما <a href="/tools">الأدوات</a> فتتولى المهام السريعة مثل الضغط والتحويل وتغيير الحجم ودمج ملفات PDF وحذف بيانات الموقع من الصور.</p></section>
<section class="block"><h2>تطبيق الويب أم تطبيق الجوال</h2>
<p><strong>Grainroom App</strong> (هذا الموقع grainroomapp.vercel.app) يعمل داخل متصفحك على أي جهاز يملك متصفحًا حديثًا. أما <strong>Grainroom Photo Studio</strong> فهو تطبيق جوال منفصل. هما منتجان مختلفان بميزات مختلفة.</p></section>
<section class="block"><h2>كيف يعمل</h2>
<p>تتم معالجة كل شيء داخل متصفحك باستخدام canvas وواجهات الويب القياسية. صورك لا تُرفع إلى أي خادم. وبعد الزيارة الأولى تُخزَّن صفحات المحرر والأدوات مؤقتًا لتواصل العمل دون اتصال. يمكنك التحقق من ذلك بنفسك في <a href="/proof">صفحة «تحقق بنفسك»</a>، والتفاصيل في <a href="/privacy">صفحة الخصوصية</a>.</p></section>
<section class="block"><h2>ملاحظاتك</h2>
<p>وجدت خطأ أو تريد إضافة أداة؟ افتح بلاغًا على <a href="{issues}" rel="noopener">GitHub</a>.</p></section>'''),
}

PRIVACY = {
'en': dict(title='Privacy — Grainroom App',
  desc='How Grainroom App handles your photos and data: files are processed locally in your browser and are not uploaded. Details on local storage, analytics and fonts.',
  h1='Privacy', lead='Short version: your photos stay on your device.', updated='Last updated {today}.',
  body='''<section class="block"><h2>Your images</h2>
<p>The editor and every tool process images locally in your browser. Images are not sent to our servers. We cannot see them. You can <a href="/proof">check this yourself</a>.</p></section>
<section class="block"><h2>Data stored on your device</h2>
<p>To make the editor convenient it saves some things in your browser: an autosave of your current project (IndexedDB), small preferences (local storage) and a cache of the site files so it works offline (service worker). This data never leaves your device. You can clear it from your browser settings.</p></section>
<section class="block"><h2>Analytics and third parties</h2>
<ul><li>We use Vercel Web Analytics to count page views. It is designed to be privacy-friendly and does not use cookies.</li>
<li>We use Google Tag Manager and Google Analytics to understand which pages and tools are used. They load on every visit, may set cookies (such as _ga) and send anonymised usage data to Google. Your photos and files are never part of this data.</li>
<li>Fonts are loaded from Google Fonts, which means your browser contacts Google to download them.</li>
<li>The site is hosted on Vercel, which processes standard server logs such as IP address to deliver pages.</li></ul></section>
<section class="block"><h2>Contact</h2><p>Questions? Open an issue on <a href="{issues}" rel="noopener">GitHub</a>.</p></section>'''),
'fr': dict(title='Confidentialité — Grainroom App',
  desc='Comment Grainroom App traite vos photos et vos données : les fichiers sont traités localement dans votre navigateur et ne sont pas envoyés. Détails sur le stockage local, les statistiques et les polices.',
  h1='Confidentialité', lead='En bref : vos photos restent sur votre appareil.', updated='Dernière mise à jour : {today}.',
  body='''<section class="block"><h2>Vos images</h2>
<p>L’éditeur et chaque outil traitent les images localement, dans votre navigateur. Les images ne sont pas envoyées à nos serveurs. Nous ne pouvons pas les voir. Vous pouvez le <a href="/proof">vérifier vous-même</a>.</p></section>
<section class="block"><h2>Données stockées sur votre appareil</h2>
<p>Pour rendre l’éditeur pratique, il enregistre certaines choses dans votre navigateur : une sauvegarde automatique du projet en cours (IndexedDB), de petites préférences (stockage local) et un cache des fichiers du site pour fonctionner hors ligne (service worker). Ces données ne quittent jamais votre appareil. Vous pouvez les effacer depuis les réglages de votre navigateur.</p></section>
<section class="block"><h2>Statistiques et services tiers</h2>
<ul><li>Nous utilisons Vercel Web Analytics pour compter les pages vues. Il est conçu pour respecter la vie privée et n’utilise pas de cookies.</li>
<li>Nous utilisons Google Tag Manager et Google Analytics pour savoir quelles pages et quels outils sont utilisés. Ils se chargent à chaque visite, peuvent déposer des cookies (comme _ga) et envoient à Google des données d’usage anonymisées. Vos photos et vos fichiers n’en font jamais partie.</li>
<li>Les polices viennent de Google Fonts : votre navigateur contacte donc Google pour les télécharger.</li>
<li>Le site est hébergé par Vercel, qui traite des journaux de serveur standard, comme l’adresse IP, pour livrer les pages.</li></ul></section>
<section class="block"><h2>Contact</h2><p>Une question ? Ouvrez un ticket sur <a href="{issues}" rel="noopener">GitHub</a>.</p></section>'''),
'ar': dict(title='الخصوصية — Grainroom App',
  desc='كيف يتعامل Grainroom App مع صورك وبياناتك: تتم معالجة الملفات محليًا داخل متصفحك ولا تُرفع. تفاصيل عن التخزين المحلي والإحصاءات والخطوط.',
  h1='الخصوصية', lead='باختصار: صورك تبقى على جهازك.', updated='آخر تحديث: {today}.',
  body='''<section class="block"><h2>صورك</h2>
<p>يعالج المحرر وكل أداة الصور محليًا داخل متصفحك. لا تُرسل الصور إلى خوادمنا ولا يمكننا رؤيتها. يمكنك <a href="/proof">التحقق من ذلك بنفسك</a>.</p></section>
<section class="block"><h2>البيانات المخزّنة على جهازك</h2>
<p>لجعل المحرر مريحًا يحفظ بعض الأشياء داخل متصفحك: حفظًا تلقائيًا لمشروعك الحالي (IndexedDB) وتفضيلات صغيرة (التخزين المحلي) وذاكرة مؤقتة لملفات الموقع ليعمل دون اتصال (service worker). لا تغادر هذه البيانات جهازك أبدًا، ويمكنك مسحها من إعدادات المتصفح.</p></section>
<section class="block"><h2>الإحصاءات والأطراف الثالثة</h2>
<ul><li>نستخدم Vercel Web Analytics لعدّ مشاهدات الصفحات. وهو مصمَّم ليحترم الخصوصية ولا يستخدم ملفات تعريف الارتباط.</li>
<li>نستخدم Google Tag Manager وGoogle Analytics لمعرفة الصفحات والأدوات المستخدمة. يعملان عند كل زيارة، وقد يضعان ملفات تعريف ارتباط (مثل _ga) ويرسلان إلى Google بيانات استخدام مجهولة الهوية. صورك وملفاتك ليست جزءًا من هذه البيانات إطلاقًا.</li>
<li>تُحمَّل الخطوط من Google Fonts، أي أن متصفحك يتصل بـ Google لتنزيلها.</li>
<li>يُستضاف الموقع على Vercel الذي يعالج سجلات الخادم المعتادة، مثل عنوان IP، لتقديم الصفحات.</li></ul></section>
<section class="block"><h2>تواصل معنا</h2><p>لديك سؤال؟ افتح بلاغًا على <a href="{issues}" rel="noopener">GitHub</a>.</p></section>'''),
}

# Strings used by assets/proof.js are embedded as data-* attributes so the script stays language-free.
PROOF = {
'en': dict(title='Prove It Yourself: Grainroom Never Uploads Your Files', desc='Do not take our word for it. Run a live test, watch the network activity yourself and check in your browser’s developer tools that Grainroom does not upload your photos or PDFs.',
  h1='Don’t trust us. <em>Check for yourself.</em>', lead='Grainroom says your files never leave your device. Here is how to verify it in two minutes, with a live test and the same tools a security researcher would use.',
  js=dict(btn='Process the image', pick='Choose an image', result='Done. Your image was converted to black and white on this page.',
          idle='Waiting for you to process an image…', reqs='Network requests during processing', bytes='Bytes sent', none='None. Nothing was sent anywhere.',
          found='Requests seen during the test (these are not your image):', loaded_h='Everything this page contacted since it opened', own='This site', ext='Third party', size='image size',
          noimg='Choose an image first.', analytics='Page-view analytics may appear below. They never contain your image.'),
  body='''<section class="block"><h2>1. Live test</h2>
<p>Pick any photo, click the button, and watch the counters. The page converts your image to black and white with your browser’s canvas, while a monitor listens for any network request: <code>fetch</code>, <code>XMLHttpRequest</code>, <code>sendBeacon</code>, WebSocket and every resource the browser loads.</p>
<div class="proofbox" id="proof" data-lang="en"></div></section>
<section class="block"><h2>2. Check with your browser’s developer tools</h2>
<p>The live test runs on this page, so the strongest proof is to look at the network yourself, with a tool we do not control.</p>
<ol class="steps">
<li>Press <b>F12</b> (or right-click and choose <i>Inspect</i>) and open the <b>Network</b> tab. On Mac Safari, enable the Develop menu first.</li>
<li>Click the trash icon to clear the list, then open any Grainroom tool and process a photo.</li>
<li>Look at the list. You will see the page itself, scripts and fonts at load time. You will not see an upload carrying your file. A server-based tool would show a large <b>POST</b> request whose size is about the size of your photo.</li>
<li>Sort by <b>Size</b> or filter by <b>Fetch/XHR</b> to be sure. Nothing is sent when you click Download, because the file is created on your device.</li></ol></section>
<section class="block"><h2>3. The offline test</h2>
<p>Open a tool and let it load. Then switch off Wi-Fi or tick <b>Offline</b> in the Network tab. Compress, convert or resize a photo: it still works, because nothing needs a server. Tools that load an extra component on demand (PDF tools, HEIC, GIF maker) need that component loaded once first.</p></section>
<section class="block"><h2>What this site does contact</h2>
<p>To be completely transparent, loading a page does contact a few services. None of them receives your files.</p>
<ul><li><b>Vercel</b>, our host, serves the page and counts page views without cookies.</li>
<li><b>Google Fonts</b> delivers the typefaces.</li>
<li><b>Google Tag Manager and Google Analytics</b> count which pages are visited. See the <a href="/privacy">privacy page</a>.</li></ul>
<p>The live test above shows these separately from anything related to your image.</p></section>
<section class="block"><h2>Read the code</h2>
<p>Grainroom is open source under the MIT licence. The tools are plain JavaScript in one file, <a href="https://github.com/idirmohamed2012-pgrammer34/grainroom/blob/main/assets/tools.js" rel="noopener">assets/tools.js</a>, so you can search it for <code>fetch</code> or <code>XMLHttpRequest</code> and see for yourself.</p></section>'''),
'fr': dict(title='Vérifiez-le vous-même : Grainroom n’envoie jamais vos fichiers', desc='Ne nous croyez pas sur parole. Lancez un test en direct, observez l’activité réseau et vérifiez dans les outils de développement de votre navigateur que Grainroom n’envoie ni vos photos ni vos PDF.',
  h1='Ne nous croyez pas. <em>Vérifiez-le vous-même.</em>', lead='Grainroom affirme que vos fichiers ne quittent jamais votre appareil. Voici comment le vérifier en deux minutes, avec un test en direct et les mêmes outils qu’un chercheur en sécurité.',
  js=dict(btn='Traiter l’image', pick='Choisir une image', result='Terminé. Votre image a été convertie en noir et blanc sur cette page.',
          idle='En attente du traitement d’une image…', reqs='Requêtes réseau pendant le traitement', bytes='Octets envoyés', none='Aucune. Rien n’a été envoyé nulle part.',
          found='Requêtes vues pendant le test (ce n’est pas votre image) :', loaded_h='Tout ce que cette page a contacté depuis son ouverture', own='Ce site', ext='Service tiers', size='taille de l’image',
          noimg='Choisissez d’abord une image.', analytics='Des statistiques de pages vues peuvent apparaître ci-dessous. Elles ne contiennent jamais votre image.'),
  body='''<section class="block"><h2>1. Test en direct</h2>
<p>Choisissez une photo, cliquez sur le bouton et regardez les compteurs. La page convertit votre image en noir et blanc avec le canvas de votre navigateur, pendant qu’un moniteur surveille toute requête réseau : <code>fetch</code>, <code>XMLHttpRequest</code>, <code>sendBeacon</code>, WebSocket et chaque ressource chargée par le navigateur.</p>
<div class="proofbox" id="proof" data-lang="fr"></div></section>
<section class="block"><h2>2. Vérifier avec les outils de développement</h2>
<p>Le test en direct tourne sur cette page : la preuve la plus solide est donc de regarder vous-même le réseau, avec un outil que nous ne contrôlons pas.</p>
<ol class="steps">
<li>Appuyez sur <b>F12</b> (ou clic droit puis <i>Inspecter</i>) et ouvrez l’onglet <b>Réseau</b> (<i>Network</i>). Sur Safari Mac, activez d’abord le menu Développement.</li>
<li>Cliquez sur l’icône de corbeille pour vider la liste, puis ouvrez un outil Grainroom et traitez une photo.</li>
<li>Regardez la liste. Vous verrez la page, les scripts et les polices au chargement. Vous ne verrez aucun envoi contenant votre fichier. Un outil qui passe par un serveur afficherait une grosse requête <b>POST</b> dont la taille correspond à celle de votre photo.</li>
<li>Triez par <b>Taille</b> ou filtrez sur <b>Fetch/XHR</b> pour en être sûr. Rien n’est envoyé quand vous cliquez sur Télécharger, car le fichier est créé sur votre appareil.</li></ol></section>
<section class="block"><h2>3. Le test hors ligne</h2>
<p>Ouvrez un outil et laissez-le se charger. Coupez ensuite le Wi-Fi ou cochez <b>Hors connexion</b> (<i>Offline</i>) dans l’onglet Réseau. Compressez, convertissez ou redimensionnez une photo : cela fonctionne toujours, car rien n’a besoin d’un serveur. Les outils qui chargent un composant supplémentaire à la demande (outils PDF, HEIC, créateur de GIF) ont besoin que ce composant ait été chargé une première fois.</p></section>
<section class="block"><h2>Ce que ce site contacte vraiment</h2>
<p>Par transparence : charger une page contacte bien quelques services. Aucun ne reçoit vos fichiers.</p>
<ul><li><b>Vercel</b>, notre hébergeur, livre la page et compte les visites sans cookies.</li>
<li><b>Google Fonts</b> fournit les polices.</li>
<li><b>Google Tag Manager et Google Analytics</b> comptent les pages visitées. Voir la <a href="/privacy">page confidentialité</a>.</li></ul>
<p>Le test en direct ci-dessus les distingue de tout ce qui concerne votre image.</p></section>
<section class="block"><h2>Lire le code</h2>
<p>Grainroom est open source sous licence MIT. Les outils sont du JavaScript simple dans un seul fichier, <a href="https://github.com/idirmohamed2012-pgrammer34/grainroom/blob/main/assets/tools.js" rel="noopener">assets/tools.js</a> : cherchez-y <code>fetch</code> ou <code>XMLHttpRequest</code> et constatez-le par vous-même.</p></section>'''),
'ar': dict(title='تحقق بنفسك: Grainroom لا يرفع ملفاتك أبدًا', desc='لا تصدّقنا على كلامنا. شغّل اختبارًا مباشرًا وراقب نشاط الشبكة وتحقق في أدوات المطوّر بمتصفحك أن Grainroom لا يرفع صورك ولا ملفات PDF.',
  h1='لا تصدّقنا. <em>تحقّق بنفسك.</em>', lead='يقول Grainroom إن ملفاتك لا تغادر جهازك أبدًا. إليك طريقة التحقق من ذلك في دقيقتين، باختبار مباشر وبالأدوات نفسها التي يستخدمها باحث أمني.',
  js=dict(btn='معالجة الصورة', pick='اختر صورة', result='تم. حُوّلت صورتك إلى الأبيض والأسود داخل هذه الصفحة.',
          idle='بانتظار معالجة صورة…', reqs='طلبات الشبكة أثناء المعالجة', bytes='البايتات المرسلة', none='لا شيء. لم يُرسَل أي شيء إلى أي مكان.',
          found='الطلبات التي ظهرت أثناء الاختبار (وليست صورتك):', loaded_h='كل ما اتصلت به هذه الصفحة منذ فتحها', own='هذا الموقع', ext='طرف ثالث', size='حجم الصورة',
          noimg='اختر صورة أولًا.', analytics='قد تظهر أدناه إحصاءات مشاهدة الصفحات. وهي لا تحتوي صورتك أبدًا.'),
  body='''<section class="block"><h2>1. اختبار مباشر</h2>
<p>اختر أي صورة واضغط الزر وراقب العدّادات. تحوّل الصفحة صورتك إلى الأبيض والأسود باستخدام canvas في متصفحك، بينما يراقب مُرصِد أي طلب شبكة: <code>fetch</code> و<code>XMLHttpRequest</code> و<code>sendBeacon</code> وWebSocket وكل مورد يحمّله المتصفح.</p>
<div class="proofbox" id="proof" data-lang="ar"></div></section>
<section class="block"><h2>2. تحقق بأدوات المطوّر في متصفحك</h2>
<p>الاختبار المباشر يعمل في هذه الصفحة، لذا فأقوى دليل أن تنظر إلى الشبكة بنفسك بأداة لا نتحكم بها.</p>
<ol class="steps">
<li>اضغط <b>F12</b> (أو انقر بزر الفأرة الأيمن واختر <i>فحص</i>) وافتح تبويب <b>الشبكة</b> (<i>Network</i>). في Safari على ماك فعّل قائمة «التطوير» أولًا.</li>
<li>انقر أيقونة سلة المهملات لمسح القائمة، ثم افتح أي أداة من Grainroom وعالج صورة.</li>
<li>انظر إلى القائمة. سترى الصفحة والسكربتات والخطوط عند التحميل. لن ترى أي إرسال يحمل ملفك. أما أداة تعتمد على خادم فستُظهر طلب <b>POST</b> كبيرًا حجمه قريب من حجم صورتك.</li>
<li>رتّب حسب <b>الحجم</b> أو صفِّ بحسب <b>Fetch/XHR</b> للتأكد. لا يُرسَل شيء عند الضغط على «تنزيل» لأن الملف يُنشأ على جهازك.</li></ol></section>
<section class="block"><h2>3. اختبار العمل دون إنترنت</h2>
<p>افتح أداة واتركها تُحمَّل. ثم أطفئ الواي فاي أو فعّل خيار <b>Offline</b> في تبويب الشبكة. اضغط صورة أو حوّلها أو غيّر حجمها: ستعمل كالمعتاد لأن شيئًا لا يحتاج إلى خادم. الأدوات التي تحمّل مكوّنًا إضافيًا عند الطلب (أدوات PDF وHEIC وصانع GIF) تحتاج أن يكون هذا المكوّن قد حُمّل مرة واحدة قبل ذلك.</p></section>
<section class="block"><h2>ما الذي يتصل به هذا الموقع فعلًا</h2>
<p>للشفافية الكاملة: تحميل أي صفحة يتصل ببعض الخدمات. لا واحدة منها تستلم ملفاتك.</p>
<ul><li><b>Vercel</b>، مضيفنا، يقدّم الصفحة ويحصي الزيارات دون ملفات تعريف ارتباط.</li>
<li><b>Google Fonts</b> يوفّر الخطوط.</li>
<li><b>Google Tag Manager وGoogle Analytics</b> يحصيان الصفحات المزارة. راجع <a href="/privacy">صفحة الخصوصية</a>.</li></ul>
<p>يفصل الاختبار المباشر أعلاه بين هذه الطلبات وأي شيء يخص صورتك.</p></section>
<section class="block"><h2>اقرأ الشيفرة</h2>
<p>Grainroom مفتوح المصدر برخصة MIT. الأدوات مكتوبة بجافاسكربت بسيط في ملف واحد، <a href="https://github.com/idirmohamed2012-pgrammer34/grainroom/blob/main/assets/tools.js" rel="noopener">assets/tools.js</a>، فابحث فيه عن <code>fetch</code> أو <code>XMLHttpRequest</code> وتأكد بنفسك.</p></section>'''),
}

CATDESC = {
'en': {'Documents': 'Convert Word, PDF, PowerPoint, Excel and text files', 'Edit': 'Rotate, crop and filter photos', 'PDF': 'Merge, split and rotate PDF files', 'Optimise': 'Make images lighter and the right size', 'Convert': 'Switch between image formats and PDF', 'Create': 'Make collages, memes and watermarks', 'Privacy': 'Protect what you share', 'Design': 'Colour tools'},
'fr': {'Documents': 'Convertir Word, PDF, PowerPoint, Excel et texte', 'Edit': 'Pivoter, recadrer et filtrer vos photos', 'PDF': 'Fusionner, diviser et pivoter vos PDF', 'Optimiser': '', 'Optimise': 'Alléger vos images et les mettre à la bonne taille', 'Convert': 'Passer d’un format d’image à un autre ou au PDF', 'Create': 'Créer des collages, des mèmes et des filigranes', 'Privacy': 'Protéger ce que vous partagez', 'Design': 'Outils de couleur'},
'ar': {'Documents': 'تحويل ملفات Word وPDF وPowerPoint وExcel والنصوص', 'Edit': 'تدوير الصور وقصّها وإضافة الفلاتر', 'PDF': 'دمج ملفات PDF وتقسيمها وتدويرها', 'Optimise': 'تخفيف الصور وضبط حجمها', 'Convert': 'التحويل بين صيغ الصور وPDF', 'Create': 'إنشاء كولاج وميمات وعلامات مائية', 'Privacy': 'احمِ ما تشاركه', 'Design': 'أدوات الألوان'},
}
