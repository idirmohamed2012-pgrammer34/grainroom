# -*- coding: utf-8 -*-
"""Translated converter pages. Converter pages are generated from one template per language
plus a short 'why' and a quality note per pair."""

FR = dict(
  name='{A} vers {B}',
  title='Convertisseur {A} vers {B} — gratuit, privé, dans votre navigateur | Grainroom',
  desc='Convertissez des images {A} en {B} en ligne, gratuitement. Sans envoi, sans inscription, sans filigrane : Grainroom convertit dans votre navigateur et gère plusieurs fichiers à la fois.',
  h1='Convertisseur {A} vers {B}',
  lead='Convertissez des fichiers {A} en {B} en un clic, directement dans votre navigateur. {why}',
  steps=['Déposez un ou plusieurs fichiers {A} dans la zone ci-dessus (ou collez depuis le presse-papiers).', 'Réglez la qualité ou la couleur de fond si vous le souhaitez.', 'Téléchargez chaque fichier {B} ou récupérez-les tous dans un ZIP.'],
  faqs=[('Ce convertisseur {A} vers {B} est-il vraiment gratuit ?', 'Oui. Pas d’inscription, pas de filigrane et pas de limite sur le nombre de fichiers, car la conversion se fait sur votre propre appareil.'),
        ('Mes fichiers {A} sont-ils envoyés quelque part ?', 'Non. Les fichiers sont décodés et réencodés localement par votre navigateur. Rien n’est envoyé à un serveur : cela fonctionne aussi hors ligne une fois la page chargée.'),
        ('Convertir du {A} en {B} change-t-il la qualité ?', '{lossy}'),
        ('Puis-je convertir plusieurs fichiers à la fois ?', 'Oui. Déposez-en autant que vous voulez. Chacun est converti séparément et vous pouvez tous les télécharger ensemble dans un ZIP.')],
  heic=[('Pourquoi mes photos d’iPhone ne s’ouvrent-elles pas sous Windows ou sur les sites web ?', 'Les iPhone enregistrent les photos en HEIC (aussi appelé HEIF) pour gagner de la place. Beaucoup d’applications Windows, de logiciels anciens et de formulaires d’envoi ne le gèrent pas encore : convertir en JPG donne un fichier qui s’ouvre partout.'),
        ('Puis-je empêcher mon iPhone d’enregistrer en HEIC ?', 'Oui. Sur iPhone, ouvrez Réglages, puis Appareil photo, puis Formats, et choisissez « Le plus compatible ». Les nouvelles photos seront enregistrées en JPG. Les photos déjà prises restent en HEIC, et c’est à cela que sert ce convertisseur.')],
  pairs={
   'png-to-jpg': ('Des fichiers plus légers pour les photos, avec une couleur de fond pour les zones transparentes.', 'Le JPG est un format avec perte : on échange un tout petit peu de détail contre un fichier bien plus léger. À 90 % de qualité, la différence est invisible sur des photos. Les zones transparentes sont remplies avec la couleur de fond que vous choisissez.'),
   'jpg-to-png': ('Le PNG est sans perte, pratique pour la retouche et les captures d’écran.', 'Le PNG est une copie sans perte du JPG décodé : aucune qualité supplémentaire n’est perdue. Le fichier sera plus gros car le PNG n’utilise pas de compression avec perte, et les artefacts du JPG déjà présents restent.'),
   'webp-to-jpg': ('Utilisez le JPG quand un site ou une application refuse le WebP.', 'Le JPG est avec perte : gardez la qualité à 90 % ou plus pour le meilleur résultat. Les zones transparentes sont remplies avec la couleur de fond choisie.'),
   'webp-to-png': ('Le PNG conserve la transparence et fonctionne partout.', 'Le PNG est sans perte et conserve la transparence. Le fichier peut être plus gros que l’original WebP.'),
   'jpg-to-webp': ('Les fichiers WebP sont en général d’un quart à un tiers plus légers à qualité égale.', 'Le WebP avec perte est une recompression : gardez la qualité entre 85 et 90 % pour éviter des changements visibles. Le poids du fichier est en général nettement réduit.'),
   'png-to-webp': ('Le WebP est bien plus léger que le PNG et gère la transparence.', 'La transparence est conservée. Le WebP est avec perte à la qualité que vous choisissez : gardez 90 % ou plus pour les graphismes avec du texte fin.'),
   'svg-to-png': ('Choisissez la largeur de sortie pour un résultat net à n’importe quelle taille.', 'Le PNG est une image matricielle : choisissez une largeur de sortie assez grande pour l’usage prévu. Le SVG lui-même reste parfaitement net à toute taille.'),
   'avif-to-jpg': ('Ouvrez des photos AVIF dans les logiciels qui ne les gèrent pas encore.', 'Le JPG est avec perte : gardez la qualité à 90 % ou plus. Les zones transparentes sont remplies avec la couleur de fond choisie.'),
   'avif-to-png': ('Le PNG conserve la transparence et fonctionne partout.', 'Le PNG est sans perte : aucune qualité supplémentaire n’est perdue. Le fichier sera plus gros que l’AVIF.'),
   'heic-to-jpg': ('Les photos d’un iPhone sont enregistrées en HEIC, que beaucoup d’applications et de sites refusent encore. Le JPG s’ouvre partout.', 'Le JPG est avec perte : gardez la qualité à 90 % ou plus et la différence sera invisible. Le fichier converti est en général plus gros que le HEIC, car le HEIC compresse plus efficacement.'),
   'heic-to-png': ('Le PNG est sans perte et fonctionne dans tous les éditeurs.', 'Le PNG est sans perte : aucune qualité supplémentaire n’est perdue, mais le fichier sera bien plus gros que le HEIC.'),
   'gif-to-png': ('Extrait la première image du GIF en PNG.', 'Le PNG est sans perte. Pour les GIF animés, seule la première image est convertie.'),
   'gif-to-jpg': ('Extrait la première image du GIF en JPG.', 'Le JPG est avec perte, mais à 90 % de qualité la différence est invisible. Pour les GIF animés, seule la première image est convertie.'),
   'bmp-to-jpg': ('Les fichiers BMP sont énormes. Le JPG les rend bien plus légers.', 'Le JPG est avec perte, mais à 90 % de qualité la différence est invisible, et le fichier est en général 90 % plus léger que le BMP.'),
   'bmp-to-png': ('Le PNG est sans perte et bien plus léger que le BMP.', 'Le PNG est sans perte : l’image est identique au BMP et le fichier est bien plus léger.'),
  })

AR = dict(
  name='{A} إلى {B}',
  title='محوّل {A} إلى {B} — مجاني وخاص داخل متصفحك | Grainroom',
  desc='حوّل صور {A} إلى {B} عبر الإنترنت مجانًا. بلا رفع وبلا تسجيل وبلا علامة مائية: يحوّل Grainroom داخل متصفحك ويدعم عدة ملفات دفعة واحدة.',
  h1='محوّل {A} إلى {B}',
  lead='حوّل ملفات {A} إلى {B} بنقرة واحدة، داخل متصفحك مباشرة. {why}',
  steps=['أسقط ملف {A} واحدًا أو أكثر في المربع أعلاه (أو الصقه من الحافظة).', 'اضبط الجودة أو لون الخلفية إن أردت.', 'نزّل كل ملف {B} أو خذها جميعًا في ملف ZIP.'],
  faqs=[('هل محوّل {A} إلى {B} هذا مجاني فعلًا؟', 'نعم. بلا تسجيل وبلا علامة مائية وبلا حد لعدد الملفات، لأن التحويل يتم على جهازك أنت.'),
        ('هل تُرفع ملفات {A} الخاصة بي إلى أي مكان؟', 'لا. تُفك الملفات وتُعاد كتابتها محليًا بواسطة متصفحك. لا يُرسل أي شيء إلى خادم، ويعمل المحوّل أيضًا دون إنترنت بعد تحميل الصفحة.'),
        ('هل يغيّر تحويل {A} إلى {B} الجودة؟', '{lossy}'),
        ('هل أستطيع تحويل عدة ملفات معًا؟', 'نعم. أسقط ما شئت منها. يُحوَّل كل ملف على حدة ويمكنك تنزيلها جميعًا معًا في ملف ZIP.')],
  heic=[('لماذا لا تُفتح صور الآيفون على ويندوز أو في المواقع؟', 'تحفظ أجهزة الآيفون الصور بصيغة HEIC (وتُسمى أيضًا HEIF) لتوفير المساحة. كثير من تطبيقات ويندوز والبرامج القديمة ونماذج الرفع لا تدعمها بعد، لذا فالتحويل إلى JPG يعطيك ملفًا يُفتح في كل مكان.'),
        ('هل أستطيع منع الآيفون من الحفظ بصيغة HEIC؟', 'نعم. على الآيفون افتح الإعدادات ثم الكاميرا ثم التنسيقات واختر «الأكثر توافقًا». ستُحفظ الصور الجديدة بصيغة JPG. أما الصور الملتقطة سابقًا فتبقى HEIC، وهنا يأتي دور هذا المحوّل.')],
  pairs={
   'png-to-jpg': ('ملفات أصغر للصور الفوتوغرافية، مع لون خلفية للمناطق الشفافة.', 'JPG صيغة بفقدان في الجودة، فيُضحّى بقدر ضئيل جدًا من التفاصيل مقابل ملف أصغر بكثير. عند جودة 90% لا يظهر الفرق في الصور الفوتوغرافية. وتُملأ المناطق الشفافة بلون الخلفية الذي تختاره.'),
   'jpg-to-png': ('PNG بلا فقدان، وهو مفيد للتحرير ولقطات الشاشة.', 'ملف PNG نسخة بلا فقدان من صورة JPG بعد فك ترميزها، فلا تضيع جودة إضافية. سيكون الملف أكبر لأن PNG لا يستخدم ضغطًا بفقدان، وتبقى عيوب JPG الموجودة أصلًا.'),
   'webp-to-jpg': ('استخدم JPG عندما يرفض موقع أو تطبيق صيغة WebP.', 'JPG بفقدان في الجودة، لذا أبقِ الجودة عند 90% أو أعلى لأفضل نتيجة. وتُملأ المناطق الشفافة بلون الخلفية الذي تختاره.'),
   'webp-to-png': ('PNG يحفظ الشفافية ويعمل في كل مكان.', 'PNG بلا فقدان ويحفظ الشفافية. وقد يكون الملف أكبر من أصل WebP.'),
   'jpg-to-webp': ('ملفات WebP أصغر عادةً بمقدار الربع إلى الثلث بالجودة نفسها.', 'يعني WebP بفقدان إعادة ضغط، لذا أبقِ الجودة بين 85 و90% لتتجنب تغيرات ظاهرة. وغالبًا ما ينخفض حجم الملف بوضوح.'),
   'png-to-webp': ('WebP أصغر بكثير من PNG ويدعم الشفافية.', 'تُحفظ الشفافية. WebP بفقدان بحسب الجودة التي تختارها، لذا أبقها عند 90% أو أعلى للرسومات ذات النص الدقيق.'),
   'svg-to-png': ('اختر عرض الإخراج للحصول على نتيجة حادة بأي حجم.', 'PNG صورة نقطية، لذا اختر عرض إخراج كبيرًا بما يكفي للمكان الذي ستستخدمه فيه. أما SVG نفسه فيبقى حادًا تمامًا بأي حجم.'),
   'avif-to-jpg': ('افتح صور AVIF في البرامج التي لا تدعمها بعد.', 'JPG بفقدان في الجودة، لذا أبقِ الجودة عند 90% أو أعلى. وتُملأ المناطق الشفافة بلون الخلفية الذي تختاره.'),
   'avif-to-png': ('PNG يحفظ الشفافية ويعمل في كل مكان.', 'PNG بلا فقدان فلا تضيع جودة إضافية. سيكون الملف أكبر من AVIF.'),
   'heic-to-jpg': ('تُحفظ صور الآيفون بصيغة HEIC التي ما زالت تطبيقات ومواقع كثيرة ترفضها. أما JPG فيُفتح في كل مكان.', 'JPG بفقدان في الجودة، لذا أبقِ الجودة عند 90% أو أعلى ولن يظهر الفرق. والملف المحوَّل أكبر عادةً من HEIC لأن HEIC يضغط بكفاءة أعلى.'),
   'heic-to-png': ('PNG بلا فقدان ويعمل في كل برامج التحرير.', 'PNG بلا فقدان فلا تضيع جودة إضافية، لكن الملف سيكون أكبر بكثير من HEIC.'),
   'gif-to-png': ('يستخرج الإطار الأول من GIF بصيغة PNG.', 'PNG بلا فقدان. في ملفات GIF المتحركة يُحوَّل الإطار الأول فقط.'),
   'gif-to-jpg': ('يستخرج الإطار الأول من GIF بصيغة JPG.', 'JPG بفقدان في الجودة لكن عند جودة 90% لا يظهر الفرق. في ملفات GIF المتحركة يُحوَّل الإطار الأول فقط.'),
   'bmp-to-jpg': ('ملفات BMP ضخمة. يجعلها JPG أصغر بكثير.', 'JPG بفقدان في الجودة، لكن عند جودة 90% لا يظهر الفرق، وغالبًا ما يكون الملف أصغر من BMP بنسبة 90%.'),
   'bmp-to-png': ('PNG بلا فقدان وأصغر بكثير من BMP.', 'PNG بلا فقدان فالصورة مطابقة لـ BMP والملف أصغر بكثير.'),
  })

FMT = {'png': 'PNG', 'jpg': 'JPG', 'webp': 'WebP', 'svg': 'SVG', 'avif': 'AVIF', 'heic': 'HEIC', 'gif': 'GIF', 'bmp': 'BMP'}

def make(L, slug):
    if slug not in L['pairs']: return None
    a, b = slug.split('-to-'); A, B = FMT[a], FMT[b]
    why, lossy = L['pairs'][slug]
    f = lambda s: s.format(A=A, B=B, why=why, lossy=lossy)
    faqs = [(f(q), f(x)) for q, x in L['faqs']]
    if a == 'heic': faqs += list(L['heic'])
    return dict(name=f(L['name']), title=f(L['title']), desc=f(L['desc']), h1=f(L['h1']), lead=f(L['lead']),
                steps=[f(s) for s in L['steps']], faqs=faqs)
