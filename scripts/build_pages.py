#!/usr/bin/env python3
"""Generates the static SEO pages (tools hub, tool pages, about, privacy, 404) and sitemap.xml.
Run from the repo root: python3 scripts/build_pages.py"""
import json, html, os, re, sys, datetime
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from i18n_ui import *
import i18n_tools

SITE = 'https://grainroomapp.vercel.app'
ISSUES = 'https://github.com/idirmohamed2012-pgrammer34/grainroom/issues'
TODAY = datetime.date.today().isoformat()
E = html.escape

def T(slug, icon, cat, name, title, desc, h1, lead, steps, faqs, related, badges=None):
    return dict(slug=slug, icon=icon, cat=cat, name=name, title=title, desc=desc, h1=h1, lead=lead,
                steps=steps, faqs=faqs, related=related, badges=badges or [])

def conv(a, b, A, B, why, lossy_note):
    slug = f'{a}-to-{b}'
    return T(slug, '🔄', 'Convert', f'{A} to {B}',
        f'{A} to {B} Converter — Free, Private, In Your Browser | Grainroom',
        f'Convert {A} images to {B} online for free. No upload, no signup, no watermark: Grainroom converts in your browser and works with many files at once.',
        f'{A} to {B} converter',
        f'Convert {A} files to {B} in one click, right in your browser. {why}',
        [f'Drop one or many {A} files onto the box above (or paste from the clipboard).', 'Adjust quality or background colour if you want.', f'Download each {B} file or grab them all in a ZIP.'],
        [(f'Is this {A} to {B} converter really free?', 'Yes. There is no signup, no watermark and no limit on the number of files, because the conversion runs on your own device.'),
         (f'Are my {A} files uploaded anywhere?', 'No. Files are decoded and re-encoded locally by your browser. Nothing is sent to a server, so it also works offline once the page has loaded.'),
         (f'Will converting {A} to {B} change the quality?', lossy_note),
         ('Can I convert many files at once?', 'Yes. Drop as many as you like. Each one is converted separately and you can download them together as a ZIP.')],
        [x for x in ['png-to-jpg', 'jpg-to-png', 'webp-to-jpg', 'webp-to-png', 'jpg-to-webp', 'png-to-webp'] if x != slug][:3] + ['compress'],
        ['Free', 'No upload', 'Batch'])

TOOLS = [
    T('compress', '🗜️', 'Optimise', 'Image Compressor',
      'Compress Images Online — Free JPG & WebP Compressor | Grainroom',
      'Reduce image file size by up to 90% without visible loss. Free online image compressor that runs in your browser: no upload, no signup, batch support.',
      'Compress images online',
      'Shrink JPG, PNG and WebP photos for websites, email and social media. Choose the quality you want and compare sizes instantly.',
      ['Drop your images on the box above.', 'Pick WebP for the smallest files or JPG for maximum compatibility, then set the quality (75% is a good start).', 'Optionally limit the width, then download the results or the ZIP.'],
      [('How much can I reduce the size?', 'Photos typically shrink by 60–90% at 70–80% quality with little visible difference. Screenshots and graphics with flat colours compress even better as WebP.'),
       ('Is my image uploaded?', 'No. Compression happens in your browser using the built-in image encoder.'),
       ('JPG or WebP?', 'WebP is usually 25–35% smaller at the same quality and is supported by all modern browsers. Use JPG when you need to share with older software.'),
       ('Does it keep transparency?', 'WebP keeps transparency. JPG cannot, so transparent areas are filled with the background colour you choose.')],
      ['resize', 'png-to-webp', 'jpg-to-webp', 'remove-exif'], ['Free', 'No upload', 'Batch']),
    conv('png', 'jpg', 'PNG', 'JPG', 'Smaller files for photos, with a background colour for transparent areas.', 'JPG is a lossy format, so a very small amount of detail is traded for a much smaller file. At 90% quality the difference is invisible for photos. Transparent areas are filled with the background colour you pick.'),
    conv('jpg', 'png', 'JPG', 'PNG', 'PNG is lossless, which is handy for editing and screenshots.', 'The PNG is a lossless copy of the decoded JPG, so no further quality is lost. The file will be larger because PNG does not use lossy compression, and JPG artefacts already present remain.'),
    conv('webp', 'jpg', 'WebP', 'JPG', 'Use JPG when a site or app refuses WebP.', 'JPG is lossy, so keep the quality at 90% or above for the best result. Transparent areas are filled with the background colour you pick.'),
    conv('webp', 'png', 'WebP', 'PNG', 'PNG keeps transparency and works everywhere.', 'PNG is lossless and keeps transparency. The file may be larger than the WebP original.'),
    conv('jpg', 'webp', 'JPG', 'WebP', 'WebP files are typically a quarter to a third smaller at the same quality.', 'WebP in lossy mode is re-compression, so keep quality at 85–90% to avoid visible changes. File size is usually noticeably smaller.'),
    conv('png', 'webp', 'PNG', 'WebP', 'WebP is much smaller than PNG and supports transparency.', 'Transparency is preserved. WebP is lossy at the quality you choose, so keep it at 90% or higher for graphics with fine text.'),
    T('resize', '📐', 'Optimise', 'Image Resizer',
      'Resize Images Online — Free Batch Image Resizer | Grainroom',
      'Resize photos by width, height, percentage or fit-inside-a-box. Free, batch-capable and private: images are resized in your browser, never uploaded.',
      'Resize images online',
      'Change the pixel size of many images at once. High-quality downscaling keeps edges sharp.',
      ['Drop your images on the box above.', 'Choose how to resize: width, height, percent, fit in a box, or exact size.', 'Pick the output format and download the images or a ZIP.'],
      [('Does resizing reduce quality?', 'Shrinking uses multi-step high-quality scaling, so results stay sharp. Enlarging cannot add real detail, which is why "Never enlarge" is on by default.'),
       ('Can I keep the aspect ratio?', 'Yes. Width, height, percent and fit modes always keep the ratio. Only "Exact size" stretches.'),
       ('What size should I use for the web?', 'For full-width web photos 1600–2000 px wide is plenty. For social posts 1080 px is typical.')],
      ['compress', 'collage', 'jpg-to-webp', 'watermark'], ['Free', 'No upload', 'Batch']),
    T('watermark', '💧', 'Create', 'Watermark Photos',
      'Add a Watermark to Photos Online — Free, Private | Grainroom',
      'Add a text watermark to many photos at once. Choose position, size, opacity and colour, or tile it across the picture. Runs in your browser.',
      'Add a watermark to photos',
      'Protect your work with a custom text watermark. Place it in a corner, in the centre or tile it diagonally across the image.',
      ['Drop your photos on the box above.', 'Type your watermark and set position, size, opacity and colour.', 'Download the watermarked images or a ZIP.'],
      [('Can I watermark many photos at once?', 'Yes, every photo you add gets the same watermark and updates live when you change an option.'),
       ('Are my photos uploaded?', 'No. The watermark is drawn on your device.'),
       ('What makes a good watermark?', 'A semi-transparent name or handle with a soft shadow stays readable on light and dark areas without ruining the photo. Tiled mode is harder to crop out.')],
      ['resize', 'compress', 'remove-exif', 'collage'], ['Free', 'No upload', 'Batch']),
    T('remove-exif', '🕵️', 'Privacy', 'EXIF Remover',
      'Remove EXIF Data from Photos — Strip GPS & Metadata Online | Grainroom',
      'Remove GPS location, camera model and other hidden metadata from photos before you share them. Lossless for JPG, private and free, in your browser.',
      'Remove EXIF data and GPS location from photos',
      'Photos often carry hidden details: where they were taken, when, and with which device. Strip them in one click before posting online.',
      ['Drop your photos on the box above.', 'The list shows what was found and removed (camera, date, GPS).', 'Download the clean copies or a ZIP.'],
      [('What is EXIF data?', 'EXIF is metadata stored inside a photo: camera make and model, date and time, exposure settings and often the GPS coordinates where it was taken.'),
       ('Is JPG quality affected?', 'No. For JPG the metadata blocks are cut out without re-encoding, so pixels are untouched. Colour profiles are kept so colours stay correct.'),
       ('What about the rotation of my photo?', 'If a photo relies on an EXIF orientation flag, it is rotated into the correct position and re-saved at high quality so it stays upright after cleaning.'),
       ('Does it work for PNG and WebP?', 'Yes. They are re-encoded, which drops embedded metadata.'),
       ('Does it upload my photos?', 'Never. This matters most for a privacy tool: all processing happens on your device.')],
      ['compress', 'watermark', 'resize', 'png-to-jpg'], ['Free', 'No upload', 'Lossless JPG']),
    T('collage', '🧩', 'Create', 'Photo Collage Maker',
      'Photo Collage Maker — Free Online Grid Collage | Grainroom',
      'Make a photo collage online in seconds. Choose columns, spacing, rounded corners and background colour, then download in high resolution. Private and free.',
      'Photo collage maker',
      'Combine several photos into a clean grid. Adjust columns, cell shape, spacing and corners, then download a high-resolution image.',
      ['Add two or more photos.', 'Choose columns, cell shape, spacing, corner radius and background colour.', 'Download the collage as JPG or PNG.'],
      [('How many photos can I add?', 'As many as you like. Large collages may take a moment on older devices.'),
       ('What resolution is the result?', 'Choose 1200, 2000 or 3000 px wide.'),
       ('Can I make more complex layouts?', 'Yes, open the Grainroom editor to arrange layers freely with masks, text and filters.')],
      ['resize', 'meme', 'watermark', 'image-to-pdf'], ['Free', 'No upload', 'No watermark']),
    T('meme', '😂', 'Create', 'Meme Generator',
      'Meme Generator — Add Top & Bottom Text to Any Image | Grainroom',
      'Create memes with your own image: classic top and bottom captions with outline, any colour and size. Free, no watermark, nothing uploaded.',
      'Meme generator',
      'Add the classic top and bottom caption to any image. No watermark and no account.',
      ['Add an image.', 'Type the top and bottom text, then change size and colours.', 'Download your meme as PNG.'],
      [('Does the meme have a watermark?', 'No. The image is yours.'),
       ('Is my image uploaded?', 'No. The text is drawn on your device.'),
       ('Can I use my own font or effects?', 'For full control use the Grainroom editor, which has text styles, stickers and filters.')],
      ['collage', 'resize', 'compress', 'watermark'], ['Free', 'No watermark', 'No upload']),
    T('color-picker', '🎨', 'Design', 'Image Color Picker',
      'Image Color Picker — Pick HEX, RGB & HSL from a Photo | Grainroom',
      'Upload a picture, hover to read any pixel colour and click to copy HEX, RGB or HSL. Also extracts the dominant colour palette. Free and private.',
      'Image color picker and palette extractor',
      'Pick exact colours from any image and get the dominant palette in one go. Click a swatch to copy its HEX code.',
      ['Add an image.', 'Move the cursor over it to read colours and click to save a swatch.', 'Click any swatch to copy its HEX code. The dominant palette is shown automatically.'],
      [('Which colour formats are shown?', 'HEX, RGB and HSL.'),
       ('How is the palette computed?', 'Pixels are grouped into similar colours and the most common distinct groups are shown.'),
       ('Is my image uploaded?', 'No. Everything stays on your device.')],
      ['collage', 'resize', 'compress', 'meme'], ['Free', 'No upload']),
    T('image-to-pdf', '📄', 'Convert', 'Image to PDF',
      'Image to PDF Converter — Combine JPG & PNG into One PDF | Grainroom',
      'Turn JPG, PNG and WebP images into a single PDF. Reorder pages, choose A4, Letter or image size. Free, private and done in your browser.',
      'Convert images to PDF',
      'Combine several images into one PDF, one image per page. Reorder them, pick the page size and download.',
      ['Add your images and reorder them with the arrows.', 'Choose A4, US Letter or the same size as each image, and the margin.', 'Click Create PDF to download.'],
      [('Is the order of pages adjustable?', 'Yes. Use the up and down arrows next to each image.'),
       ('Is my content uploaded?', 'No. The PDF is built entirely in your browser.'),
       ('Will quality be reduced?', 'Images are embedded as high-quality JPEG (90% by default, adjustable). Transparent areas become white.')],
      ['compress', 'resize', 'collage', 'png-to-jpg'], ['Free', 'No upload', 'No watermark']),
]

def simple(slug, icon, cat, name, desc_what, h1, lead, steps, faqs, related, badges=('Free', 'No upload', 'Batch')):
    return T(slug, icon, cat, name, f'{name} — Free Online Tool | Grainroom', f'{desc_what} Free, private and fast: runs in your browser, nothing is uploaded.', h1, lead, steps, faqs, related, list(badges))

PRIV = ('Is my file uploaded?', 'No. Everything is processed on your device by your browser. Nothing is sent to a server.')
TOOLS += [
    simple('rotate', '↻', 'Edit', 'Rotate & Flip Images', 'Rotate images 90°, 180° or flip them horizontally and vertically in batch.', 'Rotate and flip images online',
           'Fix sideways photos or mirror an image. Works on many files at once.',
           ['Drop your images on the box above.', 'Choose rotate 90° left or right, 180°, or flip horizontally or vertically.', 'Download the results or a ZIP.'],
           [PRIV, ('Does rotating lose quality?', 'Rotating by 90° steps is exact. Saving as JPG or WebP re-encodes the image, so use quality 92% or higher, or choose PNG for no loss.'), ('Can I rotate many photos?', 'Yes. Every file you add gets the same action.')],
           ['crop-image', 'resize', 'photo-filters', 'compress']),
    simple('crop-image', '✂️', 'Edit', 'Crop Image to Size', 'Crop images to Instagram, TikTok, YouTube, Facebook, X or LinkedIn sizes, or a custom size.', 'Crop images to social media sizes',
           'Get the exact pixel size each platform wants. Move the focus point to choose which part of the photo stays in frame.',
           ['Drop your images on the box above.', 'Pick a preset like Instagram post or YouTube thumbnail, or enter a custom size.', 'Adjust the horizontal and vertical focus, then download.'],
           [PRIV, ('How does the crop work?', 'The image is scaled to fill the target size and the extra edges are cut off. The focus sliders decide which side is trimmed.'), ('Which sizes are available?', 'Instagram post, portrait and story, YouTube thumbnail, Facebook post and cover, X header, LinkedIn banner, a square ID size and custom.')],
           ['resize', 'rotate', 'compress', 'collage']),
    simple('photo-filters', '🎞️', 'Edit', 'Photo Filters', 'Apply black and white, sepia, vintage and more filters to photos, with brightness, contrast and saturation controls.', 'Apply filters to photos online',
           'Give your photos a look in seconds: black and white, sepia, vintage, vivid, faded film, cool or warm. Fine-tune brightness, contrast, saturation and blur.',
           ['Drop your photos on the box above.', 'Pick a look and tweak the sliders.', 'Download the results or a ZIP.'],
           [PRIV, ('Can I apply the same filter to many photos?', 'Yes, all added photos update live with your settings.'), ('Why does it need a modern browser?', 'Filters use the browser canvas filter feature, available in Chrome, Edge and Firefox. For more control use the full Grainroom editor with film looks and adjustments.')],
           ['rotate', 'crop-image', 'watermark', 'compress']),
    simple('favicon', '⭐', 'Design', 'Favicon Generator', 'Turn any logo or image into a complete favicon pack: favicon.ico, PNG sizes, Apple touch icon and Android icons.', 'Favicon generator',
           'Create every icon size your website needs from one image. Download a ZIP with favicon.ico, 16/32/48 px PNGs, the Apple touch icon and 192/512 px Android icons.',
           ['Drop your logo or image (a square one works best).', 'Optionally set a background colour and padding.', 'Download the ZIP and copy the HTML lines from the included text file into your site head.'],
           [PRIV, ('What sizes are included?', 'favicon.ico (16, 32, 48), PNGs at 16, 32 and 48, apple-touch-icon at 180, and Android icons at 192 and 512.'), ('What image should I start with?', 'A square image of at least 512 × 512 px. Simple logos with a transparent background work best.')],
           ['resize', 'crop-image', 'png-to-webp', 'image-to-base64'], ('Free', 'No upload')),
    simple('image-to-base64', '🔣', 'Convert', 'Image to Base64', 'Convert an image to a Base64 data URI, an HTML img tag or CSS background.', 'Convert image to Base64',
           'Embed small images directly in HTML or CSS. Get a data URI, an img tag, a CSS background rule or the raw Base64 string.',
           ['Drop an image on the box above.', 'Choose the output style.', 'Click Copy.'],
           [PRIV, ('When should I use Base64 images?', 'For very small images such as icons, where saving an extra request helps. Base64 makes data about 33% bigger, so large photos are better as normal files.')],
           ['compress', 'favicon', 'png-to-webp', 'resize'], ('Free', 'No upload')),
    conv('svg', 'png', 'SVG', 'PNG', 'Pick the output width for a sharp result at any size.', 'PNG is a raster image, so choose an output width large enough for where you will use it. SVG itself stays perfectly sharp at any size.'),
    conv('avif', 'jpg', 'AVIF', 'JPG', 'Open AVIF photos in software that does not support them yet.', 'JPG is lossy, so keep the quality at 90% or above. Transparent areas are filled with the background colour you choose.'),
    conv('avif', 'png', 'AVIF', 'PNG', 'PNG keeps transparency and works everywhere.', 'PNG is lossless, so no more quality is lost. The file will be larger than the AVIF.'),
    conv('heic', 'jpg', 'HEIC', 'JPG', 'Photos from an iPhone are saved as HEIC, which many apps and websites still reject. JPG opens everywhere.', 'JPG is lossy, so keep the quality at 90% or above and the difference will be invisible. The converted file is usually larger than the HEIC because HEIC compresses more efficiently.'),
    conv('heic', 'png', 'HEIC', 'PNG', 'PNG is lossless and works in every editor.', 'PNG is lossless, so no further quality is lost, but the file will be much larger than the HEIC.'),
    conv('gif', 'png', 'GIF', 'PNG', 'Extracts the first frame of the GIF as a PNG.', 'PNG is lossless. For animated GIFs only the first frame is converted.'),
    conv('gif', 'jpg', 'GIF', 'JPG', 'Extracts the first frame of the GIF as a JPG.', 'JPG is lossy but at 90% quality the difference is invisible. For animated GIFs only the first frame is converted.'),
    conv('bmp', 'jpg', 'BMP', 'JPG', 'BMP files are huge. JPG makes them far smaller.', 'JPG is lossy, but at 90% quality the difference is invisible, and the file is usually 90% smaller than the BMP.'),
    conv('bmp', 'png', 'BMP', 'PNG', 'PNG is lossless and much smaller than BMP.', 'PNG is lossless, so the picture is identical to the BMP and the file is much smaller.'),
    simple('merge-pdf', '📚', 'PDF', 'Merge PDF', 'Combine several PDF files into one document in the order you choose.', 'Merge PDF files online',
           'Join PDFs into a single file. Reorder them with the arrows, then download the merged document.',
           ['Add two or more PDF files.', 'Reorder them with the arrows.', 'Click Merge PDFs and download.'],
           [PRIV, ('Is there a size or page limit?', 'No fixed limit. Very large files depend on your device memory.'), ('Does merging change the quality?', 'No. Pages are copied as they are, so text stays selectable and images keep their quality.'), ('Can it merge password-protected PDFs?', 'Not if they need a password to open. Remove the password first.')],
           ['split-pdf', 'rotate-pdf', 'image-to-pdf', 'compress'], ('Free', 'No upload', 'No watermark')),
    simple('split-pdf', '✂️', 'PDF', 'Split PDF', 'Extract pages or split a PDF into several files by page ranges.', 'Split PDF and extract pages',
           'Pull out the pages you need, split into parts, or save every page as its own PDF.',
           ['Add a PDF. The page count appears.', 'Type pages or ranges such as 1-3, 5, 8-.', 'Choose one PDF with those pages, one PDF per range, or every page separately, then download.'],
           [PRIV, ('What is the range format?', 'Use commas and dashes: 1-3, 5, 8- means pages 1 to 3, page 5 and page 8 to the end.'), ('Is quality kept?', 'Yes. Pages are copied without recompressing.')],
           ['merge-pdf', 'rotate-pdf', 'image-to-pdf', 'compress'], ('Free', 'No upload', 'No watermark')),
    simple('rotate-pdf', '🔃', 'PDF', 'Rotate PDF', 'Rotate all pages or selected pages of a PDF by 90, 180 or 270 degrees.', 'Rotate PDF pages online',
           'Fix scanned documents that came out sideways. Rotate every page or only the ones you choose.',
           ['Add a PDF.', 'Choose the rotation and, optionally, which pages.', 'Click Rotate PDF and download.'],
           [PRIV, ('Can I rotate only some pages?', 'Yes, enter ranges like 2-4, 7. Leave blank for all pages.'), ('Is quality kept?', 'Yes. The rotation is stored in the PDF and nothing is recompressed.')],
           ['merge-pdf', 'split-pdf', 'image-to-pdf', 'rotate'], ('Free', 'No upload', 'No watermark')),
]

TOOLS += [
    simple('id-photo', '🪪', 'Create', 'ID Photo Maker', 'Make passport, ID card and visa photos at the right size and print them on a 10×15 cm or A4 sheet.', 'ID photo maker: passport, ID card and visa photos',
           'Crop a portrait to a standard ID size, set the background colour and get a ready-to-print sheet with as many copies as fit. Sizes are at 300 dpi.',
           ['Add a portrait photo taken facing the camera.', 'Pick the size (for example 35 × 45 mm) and use zoom and the move sliders to centre the face.', 'Download the single photo, or a print sheet for 10×15 cm photo paper or A4.'],
           [PRIV, ('Which size do I need?', 'It depends on the country and document. 35 × 45 mm is common for passports and ID cards in Europe and many other countries, and 51 × 51 mm (2 × 2 in) for the US. Always check the requirements of the office that issues your document.'),
            ('Will it be accepted officially?', 'This tool crops and lays out the photo. It does not check official rules such as head size, expression or background, so compare your result with the official guidelines.'),
            ('How do I print it?', 'Download the 10×15 cm sheet and print it at a photo shop or at home at 100% scale, with no “fit to page”. The thin grey lines show where to cut.'),
            ('Can I change the background?', 'Yes, choose any colour. Photos with a plain light background work best.')],
           ['passport-photo-morocco', 'passport-photo-france', 'us-passport-photo-maker', 'crop-image'], ('Free', 'No upload', '300 dpi')),
    simple('blur-image', '🙈', 'Privacy', 'Blur & Redact Image', 'Blur, pixelate or black out faces, number plates, names and other private details in an image.', 'Blur or hide parts of an image',
           'Cover private details before you share a screenshot or photo. Drag boxes over faces, plates, addresses or text and choose pixelate, blur or a solid black box.',
           ['Add an image.', 'Choose pixelate, blur or black box, then click and drag over the area to hide.', 'Undo any box if needed, then download the PNG.'],
           [PRIV, ('Which effect is the safest?', 'A solid black box hides information completely. Light blur or pixelation can sometimes be partly reversed on small text, so use the black box or strong settings for sensitive data such as numbers and addresses.'),
            ('Is the hidden part really removed?', 'Yes. The downloaded PNG is a new flat image, and the original pixels under the effect are not stored in it.'),
            ('Can I undo a box?', 'Yes, use Undo to remove the last box.')],
           ['remove-exif', 'watermark', 'screenshot-frame', 'crop-image'], ('Free', 'No upload', 'Flat PNG')),
    simple('qr-code', '▦', 'Create', 'QR Code Generator', 'Create a QR code for a link or text, with custom colours and size, as PNG or SVG.', 'Free QR code generator',
           'Turn a link, text or contact detail into a QR code. Download it as a sharp PNG or as an SVG that scales to any print size.',
           ['Type or paste your link or text.', 'Choose size, error correction and colours.', 'Download as PNG or SVG.'],
           [PRIV, ('Does the QR code expire?', 'No. The data is stored inside the code itself, not on a server, so it works forever and has no scan limit.'),
            ('Which error correction should I use?', 'Medium is fine for screens. Use High if the code will be printed on rough surfaces or you add a logo on top.'),
            ('Why is my code hard to scan?', 'Keep strong contrast (dark on light) and a clear margin around it. Very long text makes dense codes, so use a short link when you can.'),
            ('PNG or SVG?', 'PNG for screens and documents. SVG for printing at any size without blur.')],
           ['image-to-base64', 'favicon', 'collage', 'screenshot-frame'], ('Free', 'No tracking', 'PNG & SVG')),
    simple('screenshot-frame', '🖥️', 'Design', 'Screenshot Mockup', 'Put a screenshot in a browser window frame with a gradient background, shadow and rounded corners.', 'Make screenshots look good',
           'Wrap a plain screenshot in a clean browser window on a colourful background. Ideal for blog posts, product pages and social media.',
           ['Add a screenshot.', 'Pick the frame style, background, padding and corner radius, and type the address bar text.', 'Download the PNG.'],
           [PRIV, ('Is the background transparent?', 'Choose “Transparent” to keep the area around the window transparent in the PNG.'), ('What resolution is the result?', 'Large screenshots are kept up to 2000 px wide, so the result stays sharp.')],
           ['blur-image', 'crop-image', 'compress', 'collage'], ('Free', 'No upload', 'No watermark')),
]

TOOLS += [
    simple('circle-crop', '⭕', 'Edit', 'Circle Crop & Round Image', 'Crop a photo into a circle or rounded square with a transparent background, ideal for profile pictures.', 'Crop a photo into a circle',
           'Make round profile pictures for social media, Discord, Slack and websites. The result is a PNG with a transparent background.',
           ['Add your photos.', 'Pick circle, rounded square or square and the size, then move the photo until the face is centred.', 'Optionally add a border, then download the PNG.'],
           [PRIV, ('Is the background transparent?', 'Yes. The corners outside the circle are fully transparent in the PNG.'), ('What size should I choose?', '512 px suits most profile pictures. Use 1024 px for large displays.')],
           ['crop-image', 'add-border', 'resize', 'favicon']),
    simple('add-border', '🖼️', 'Edit', 'Add Border to Photo', 'Add a coloured border or frame around photos, with an optional inner line.', 'Add a border to your photos',
           'Frame your photos with a clean border in any colour. Great for prints, Instagram posts and portfolios.',
           ['Add your photos.', 'Set the border width and colour.', 'Download the results or a ZIP.'],
           [PRIV, ('How wide should the border be?', 'Around 3–8% suits most photos. Larger borders give a gallery or Polaroid look.'), ('Does it work on many photos?', 'Yes. The same border is applied to every photo you add.')],
           ['circle-crop', 'collage', 'resize', 'watermark']),
    simple('pixel-art', '👾', 'Design', 'Pixel Art Converter', 'Turn any photo into pixel art with adjustable pixel size and limited colours.', 'Convert photos to pixel art',
           'Create retro pixel art from any picture. Choose the block size and how many colours to keep.',
           ['Add your photos.', 'Move the pixel size slider for chunkier or finer blocks.', 'Lower the colours per channel for a retro palette, then download the PNG.'],
           [PRIV, ('What pixel size looks best?', 'Try 8–16 for portraits and 20 or more for a bold arcade look.'), ('Is the output small?', 'The PNG keeps the original dimensions so it stays sharp. Use the resizer to shrink it.')],
           ['photo-filters', 'resize', 'circle-crop', 'collage']),
    simple('split-image', '🔲', 'Create', 'Image Splitter', 'Split an image into a grid of tiles for Instagram grids and carousels, downloaded as a ZIP.', 'Split an image into a grid',
           'Cut one picture into equal tiles: a 3 × 3 Instagram grid, a seamless carousel or any custom grid.',
           ['Add a large image.', 'Pick a preset like 3 × 3 or enter your own rows and columns.', 'Download the tiles in a ZIP and post them in order.'],
           [PRIV, ('Which order should I post the tiles?', 'For a 3 × 3 grid, post the last tile first (9 to 1) so the grid builds correctly on a profile. The files are numbered left to right, top to bottom.'), ('What size should my image be?', 'At least 1080 px per tile gives sharp results, so around 3240 × 3240 px for a 3 × 3 grid.')],
           ['crop-image', 'resize', 'collage', 'compress'], ('Free', 'No upload', 'ZIP download')),
    simple('gif-maker', '🎞️', 'Create', 'GIF Maker', 'Create an animated GIF from several images, with custom speed, size and looping.', 'Make an animated GIF from images',
           'Turn a set of pictures into an animated GIF. Reorder the frames, set the speed and download.',
           ['Add two or more images (each one becomes a frame).', 'Reorder them with the arrows and set the time per frame and width.', 'Click Create GIF and download.'],
           [PRIV, ('How do I make it smaller?', 'Use a lower width such as 320 or 480 px and fewer frames. GIF is an older format and files grow quickly.'), ('Does it keep the quality?', 'GIF is limited to 256 colours per frame, so photos can look slightly grainy. Flat graphics look best.'), ('Can I turn off looping?', 'Yes, untick “Loop forever” to play it once.')],
           ['resize', 'collage', 'compress', 'photo-filters'], ('Free', 'No upload', 'No watermark')),
    simple('gradient-generator', '🌈', 'Design', 'CSS Gradient Generator', 'Create linear, radial and conic gradients, copy the CSS or download a PNG background.', 'CSS gradient generator',
           'Design a gradient visually, copy the CSS code and download a PNG for wallpapers or backgrounds.',
           ['Choose linear, radial or conic and the colours.', 'Adjust the angle and optionally add a third colour.', 'Copy the CSS or download a PNG at any size.'],
           [PRIV, ('Can I use the CSS commercially?', 'Yes. Gradients are plain CSS and free to use anywhere.'), ('What is a conic gradient?', 'A gradient that sweeps around a centre point like a colour wheel or a pie chart.')],
           ['color-picker', 'placeholder-image', 'favicon', 'screenshot-frame'], ('Free', 'No tracking')),
    simple('placeholder-image', '▭', 'Design', 'Placeholder Image Generator', 'Generate placeholder images of any size and colour for designs and websites.', 'Placeholder image generator',
           'Create dummy images in any size, with your own colours and text, for mockups and prototypes.',
           ['Enter the width and height.', 'Choose colours and optional text.', 'Download as PNG, JPG or WebP.'],
           [PRIV, ('What is it used for?', 'Designers and developers use placeholders while the real pictures are not ready.'), ('Can I add my own text?', 'Yes. Leave it blank to show the dimensions.')],
           ['gradient-generator', 'resize', 'crop-image', 'favicon'], ('Free', 'No upload')),
    simple('pdf-to-jpg', '📑', 'PDF', 'PDF to JPG', 'Convert each page of a PDF to a JPG or PNG image, in your browser.', 'Convert PDF to JPG images',
           'Turn PDF pages into images. Pick the quality and which pages, and download everything as a ZIP.',
           ['Add a PDF. The page count appears.', 'Choose the quality, the format and optionally which pages.', 'Click Convert and download the ZIP.'],
           [PRIV, ('Which quality should I pick?', 'High (144 dpi) suits screens. Choose Print for sharp text on paper, but the files will be larger.'), ('Can it convert password-protected PDFs?', 'Not if a password is needed to open them. Remove the password first.'), ('Is there a page limit?', 'No fixed limit. Very large PDFs depend on your device memory, so convert a few pages at a time.')],
           ['merge-pdf', 'split-pdf', 'image-to-pdf', 'compress'], ('Free', 'No upload', 'No watermark')),
    simple('delete-pdf-pages', '🗑️', 'PDF', 'Delete PDF Pages', 'Remove unwanted pages from a PDF by number or range.', 'Delete pages from a PDF',
           'Remove blank, duplicate or private pages from a PDF in a few clicks.',
           ['Add a PDF. The page count appears.', 'Type the pages to delete, for example 2, 4-6.', 'Click Delete pages and download.'],
           [PRIV, ('Is the rest of the PDF unchanged?', 'Yes. The remaining pages are kept exactly as they are.'), ('Can I undo it?', 'Your original file is never modified. Just download again with different pages.')],
           ['split-pdf', 'merge-pdf', 'rotate-pdf', 'pdf-page-numbers'], ('Free', 'No upload', 'No watermark')),
    simple('pdf-page-numbers', '🔢', 'PDF', 'Add Page Numbers to PDF', 'Add page numbers to a PDF with your choice of position, format and starting number.', 'Add page numbers to a PDF',
           'Number the pages of any PDF. Choose the corner, the style and the first number.',
           ['Add a PDF.', 'Choose the position, format, size and starting number.', 'Click Add page numbers and download.'],
           [PRIV, ('Can I start at a different number?', 'Yes. Set “Start at” to any number, for example 0 to skip a cover page.'), ('What formats are available?', '1, 2, 3 or Page 1 or 1 / 10.')],
           ['delete-pdf-pages', 'merge-pdf', 'split-pdf', 'rotate-pdf'], ('Free', 'No upload', 'No watermark')),
]

NEW = {'compress-to-size', 'add-text', 'jpg-to-pdf', 'png-to-pdf', 'pdf-to-png', 'word-to-pdf', 'pdf-to-word', 'pptx-to-pdf', 'pdf-to-pptx', 'excel-to-pdf', 'excel-to-csv', 'csv-to-excel', 'word-to-text', 'word-to-jpg', 'pptx-to-jpg', 'pptx-to-text', 'pptx-to-word', 'pdf-to-text', 'text-to-pdf', 'text-to-word', 'remove-bg', 'film-grain', 'ascii-art', 'quote-maker', 'image-info', 'image-compare', 'reorder-pdf'}
TOOLS += [
    simple('remove-bg', '🪄', 'Edit', 'Background Remover', 'Remove a plain background from a photo and download a transparent PNG, with adjustable tolerance and soft edges.', 'Remove the background from a photo',
           'Make a plain background transparent in one click. The colour is detected from the corners, or you pick it. It works best on studio shots, product photos, logos and signatures on white or a solid colour.',
           ['Drop your images on the box above.', 'Leave "Detect from the corners" on, or pick the colour to remove.', 'Raise the tolerance until the background disappears, then download the transparent PNG.'],
           [PRIV, ('Does it remove any background?', 'It removes flat, even backgrounds such as white, grey or a studio colour. It is not an AI cut-out, so busy backgrounds like a street or a forest will not be removed cleanly.'),
            ('Why are parts of my subject disappearing?', 'The subject probably has colours close to the background. Lower the tolerance, or keep "Only the background touching the edges" selected so inside areas are protected.'),
            ('Is the result transparent?', 'Yes. The download is a PNG with a real alpha channel, ready to place on any other picture.')],
           ['circle-crop', 'add-border', 'film-grain', 'png-to-webp'], ('Free', 'No upload', 'Transparent PNG')),
    simple('film-grain', '🎞️', 'Edit', 'Film Grain & Retro Look', 'Add film grain, faded blacks, a warm or cool tint and a vignette to give photos an analogue look.', 'Add film grain and a retro look to photos',
           'Give clean digital photos the feel of real film: fine grain, lifted blacks, a colour tint and a soft vignette. Tweak each slider and download in batch.',
           ['Drop your photos on the box above.', 'Set the grain amount and size, then fade, tint and vignette to taste.', 'Download the results or a ZIP.'],
           [PRIV, ('Is the grain different on every photo?', 'The pattern is the same for every run, so a batch looks consistent and the same settings always give the same result.'),
            ('Does it work on large photos?', 'Yes. Photos above 4000 px on the long side are scaled down to keep your browser responsive.'),
            ('Can I make it black and white?', 'Use Photo Filters for black and white, then add the film look. Or open the Grainroom editor for film presets.')],
           ['photo-filters', 'remove-bg', 'compress', 'add-border'], ('Free', 'No upload', 'Batch')),
    simple('ascii-art', '🔠', 'Design', 'Image to ASCII Art', 'Turn any picture into ASCII text art, with adjustable width and character sets. Copy it or download it as a text file.', 'Convert an image to ASCII art',
           'Rebuild a photo out of text characters. Choose the width and the character set, then copy the result or save it as a .txt file.',
           ['Drop an image on the box above.', 'Choose the width in characters and a character set.', 'Click Copy text, or download the .txt file.'],
           [PRIV, ('Which settings look best?', 'Around 100 characters wide with the Classic set suits most portraits. Use Reverse brightness if you paste it on a white page instead of a dark one.'),
            ('Why does the art look stretched when I paste it?', 'ASCII art needs a monospaced font such as Courier or Consolas, and a small line spacing. In chat apps, paste it inside a code block.')],
           ['pixel-art', 'photo-filters', 'quote-maker', 'resize'], ('Free', 'No upload', 'Copy or .txt')),
    simple('quote-maker', '💬', 'Create', 'Quote Image Maker', 'Make a quote image for Instagram, Stories or the web, with gradient backgrounds, fonts and your name.', 'Create a quote image',
           'Type a quote and get a clean, shareable picture. Pick a background, a font and a format for a square post, a portrait, a story or a wide banner.',
           ['Type or paste your quote and optional author.', 'Choose a background, a font, the format and the alignment.', 'Download the PNG.'],
           [PRIV, ('Is there a watermark?', 'No. The image is yours to use anywhere.'), ('Which format should I pick?', 'Square 1080 × 1080 for feed posts, Portrait 1080 × 1350 for taller Instagram posts, Story 1080 × 1920 for Stories and Reels, and Wide 1200 × 630 for link previews.'),
            ('Long quotes?', 'The text shrinks automatically to fit. You can also use the size slider.')],
           ['meme', 'gradient-generator', 'screenshot-frame', 'placeholder-image'], ('Free', 'No watermark', 'No upload')),
    simple('image-info', 'ℹ️', 'Privacy', 'Image Info Viewer', 'See the size, dimensions, aspect ratio, print size, transparency, camera and GPS data of any image.', 'Image info: size, dimensions and metadata',
           'Find out everything about a picture in one place: pixel size, megapixels, aspect ratio, print size at 300 dpi, transparency, camera details and whether GPS location is hidden inside.',
           ['Drop an image on the box above.', 'Read the details in the table.', 'If GPS data is embedded, open the EXIF remover to clean the photo before sharing.'],
           [PRIV, ('What is the print size?', 'The size the picture would be printed at 300 dpi, the usual quality for photo prints.'), ('Why is there no camera data?', 'Only JPG photos from cameras and phones usually carry EXIF. Screenshots, PNGs and photos from social apps often have it stripped already.')],
           ['remove-exif', 'compress', 'resize', 'color-picker'], ('Free', 'No upload')),
    simple('image-compare', '↔️', 'Optimise', 'Before & After Slider', 'Compare two images with a draggable slider, and download the split picture. Great for edits, retouching and compression checks.', 'Compare two images with a slider',
           'Show a before and after in one picture. Drag the slider to reveal the difference, then download the split image to share.',
           ['Drop two images: the "before" first, then the "after".', 'Drag the slider to compare them.', 'Click Download split image to save what you see.'],
           [PRIV, ('Do the images need the same size?', 'No. The after image is scaled to fill the frame of the before image, so use two versions of the same picture for the best result.'), ('Can I swap them?', 'Yes, use the Swap button.'), ('What does the download contain?', 'A PNG with the before on the left and the after on the right, split where the slider is.')],
           ['compress', 'photo-filters', 'film-grain', 'resize'], ('Free', 'No upload')),
    simple('reorder-pdf', '🔀', 'PDF', 'Reorder PDF Pages', 'Rearrange the pages of a PDF, reverse them or duplicate pages by typing the new order.', 'Reorder PDF pages online',
           'Put pages in a new order, reverse a whole document, or repeat a page. Type the order you want, for example 3, 1, 2.',
           ['Add a PDF. The page count appears.', 'Type the new page order, or choose Reverse all pages.', 'Click Reorder pages and download.'],
           [PRIV, ('How do I write the order?', 'Use commas and dashes: 3, 1, 2 puts page 3 first. 5-1 counts down from 5 to 1. You can repeat a page to duplicate it, for example 1, 1, 2.'), ('Do pages I leave out disappear?', 'Yes. Only the pages you list are kept, so this also works to extract pages in a custom order.'), ('Is quality kept?', 'Yes. Pages are copied without recompressing.')],
           ['merge-pdf', 'split-pdf', 'delete-pdf-pages', 'rotate-pdf'], ('Free', 'No upload', 'No watermark')),
]
TOOLS += [
    simple('word-to-pdf', '📝', 'Documents', 'Word to PDF', 'Convert Word (.docx) documents to PDF with text, headings, lists, tables and images kept.', 'Convert Word to PDF online',
           'Turn a .docx file into a PDF in one click, right in your browser. Choose the original page size, A4 or US Letter.',
           ['Drop one or many .docx files on the box above.', 'Choose the page size (the original size is the default).', 'Click Convert to PDF and download the file or a ZIP.'],
           [PRIV, ('How faithful is the result?', 'The tool reads the file and rebuilds it in the new format. Text, headings, lists, tables, images and basic colours are kept. Complex layouts, custom fonts, charts, SmartArt and macros are simplified, so check important documents before sharing them.'), ('Why are my fonts different in the PDF?', 'Fonts are not embedded from your computer. The PDF uses standard fonts (Helvetica, Times or Courier) that match the style of the original. If the document uses characters those fonts do not have, such as Arabic, Cyrillic or Chinese, the pages are saved as images so every character still shows.'), ('Do old .doc, .ppt and .xls files work?', 'No. Only the modern Office formats (.docx, .pptx, .xlsx) are supported. In Word, PowerPoint or Excel choose File, then Save As, and pick the modern format first.'), ('Is there a size limit?', 'No fixed limit. Very large files depend on your device memory.')],
           ['pdf-to-word', 'merge-pdf', 'pptx-to-pdf', 'compress'], ('Free', 'No upload', 'No watermark')),
    simple('pdf-to-word', '📄', 'Documents', 'PDF to Word', 'Convert a PDF to an editable Word (.docx) document, or keep the exact look with page images.', 'Convert PDF to Word online',
           'Get an editable .docx from your PDF. Headings, paragraphs and lists are rebuilt from the text, and repeated headers, footers and page numbers can be removed.',
           ['Drop one or many PDF files on the box above.', 'Choose editable text, or keep the appearance (pages as images).', 'Click Convert to Word and download the .docx or a ZIP.'],
           [PRIV, ('Will the Word file look exactly like the PDF?', 'Not always. A PDF stores where each line sits on the page, not real paragraphs. Grainroom rebuilds paragraphs, headings and bullet lists from that, which works well for text documents. Complex layouts with columns or many images may need touching up. Use “Keep appearance” when the look matters more than editing.'), ('Does it work on scanned PDFs?', 'A scan is only a picture, so there is no text to extract. Choose “Keep appearance” to put the pages in a Word file as images. OCR (turning pictures of text into real text) is not included.'), ('Can it convert password-protected PDFs?', 'Not if a password is needed to open them. Remove the password first.'), ('Are tables converted?', 'Tables are rebuilt as tabbed text rather than real Word tables. For tables, converting to Excel or copying them is usually easier.')],
           ['word-to-pdf', 'pdf-to-text', 'pdf-to-pptx', 'pdf-to-jpg'], ('Free', 'No upload', 'No watermark')),
    simple('pptx-to-pdf', '📽️', 'Documents', 'PowerPoint to PDF', 'Convert PowerPoint (.pptx) presentations to PDF, one page per slide.', 'Convert PowerPoint to PDF online',
           'Save a .pptx presentation as a PDF with one page per slide, keeping text, shapes, pictures, tables and backgrounds.',
           ['Drop one or many .pptx files on the box above.', 'Click Convert to PDF.', 'Download the PDF or a ZIP.'],
           [PRIV, ('How faithful is the result?', 'The tool reads the file and rebuilds it in the new format. Text, headings, lists, tables, images and basic colours are kept. Complex layouts, custom fonts, charts, SmartArt and macros are simplified, so check important documents before sharing them.'), ('Why are my fonts different in the PDF?', 'Fonts are not embedded from your computer. The PDF uses standard fonts (Helvetica, Times or Courier) that match the style of the original. If the document uses characters those fonts do not have, such as Arabic, Cyrillic or Chinese, the pages are saved as images so every character still shows.'), ('Do old .doc, .ppt and .xls files work?', 'No. Only the modern Office formats (.docx, .pptx, .xlsx) are supported. In Word, PowerPoint or Excel choose File, then Save As, and pick the modern format first.'), ('Are animations and transitions kept?', 'No. A PDF is a still document, so each slide is saved as it appears without animations. Charts and diagrams that are not plain shapes may be skipped, and you are told when that happens.')],
           ['pdf-to-pptx', 'pptx-to-jpg', 'word-to-pdf', 'merge-pdf'], ('Free', 'No upload', 'No watermark')),
    simple('pdf-to-pptx', '🧑\u200d🏫', 'Documents', 'PDF to PowerPoint', 'Convert a PDF to a PowerPoint (.pptx) presentation, one slide per page.', 'Convert PDF to PowerPoint online',
           'Turn each PDF page into a slide. Keep the exact look with page images, or get editable text boxes.',
           ['Drop one or many PDF files on the box above.', 'Choose page images (identical look) or editable text boxes.', 'Click Convert to PowerPoint and download the .pptx.'],
           [PRIV, ('Image or text: which should I pick?', 'Page images look identical to the PDF but cannot be edited. Editable text boxes let you change the words, but pictures and graphics from the PDF are not carried over and the layout is approximate.'), ('Does it work on scanned PDFs?', 'Yes with page images. Editable text needs a PDF that has real, selectable text, because OCR is not included.'), ('Can it convert password-protected PDFs?', 'Not if a password is needed to open them. Remove the password first.')],
           ['pptx-to-pdf', 'pdf-to-word', 'pdf-to-jpg', 'split-pdf'], ('Free', 'No upload', 'No watermark')),
    simple('excel-to-pdf', '📊', 'Documents', 'Excel to PDF', 'Convert Excel (.xlsx) workbooks to PDF tables, one section per sheet.', 'Convert Excel to PDF online',
           'Print every sheet of a workbook to PDF. Pick portrait or landscape, A4 or Letter, and shrink-to-fit is applied for wide tables.',
           ['Drop one or many .xlsx files on the box above.', 'Choose orientation, page size and header style.', 'Click Convert to PDF and download.'],
           [PRIV, ('Are formulas and formatting kept?', 'The PDF shows the values Excel last calculated. Cell colours, fonts, merged cells, charts and conditional formatting are not reproduced: the result is a clean table of the data.'), ('What about very wide sheets?', 'The text size is reduced automatically so the columns fit the page width. For very wide sheets choose landscape.'), ('Dates look different?', 'Dates are written as year-month-day so they are unambiguous.'), ('Do old .doc, .ppt and .xls files work?', 'No. Only the modern Office formats (.docx, .pptx, .xlsx) are supported. In Word, PowerPoint or Excel choose File, then Save As, and pick the modern format first.')],
           ['excel-to-csv', 'csv-to-excel', 'word-to-pdf', 'merge-pdf'], ('Free', 'No upload', 'No watermark')),
    simple('excel-to-csv', '🧮', 'Documents', 'Excel to CSV', 'Convert Excel (.xlsx) sheets to CSV files, one file per sheet.', 'Convert Excel to CSV online',
           'Export every worksheet of an .xlsx file as a CSV. Choose the separator and add a BOM so Excel shows accents correctly.',
           ['Drop one or many .xlsx files on the box above.', 'Choose comma, semicolon or tab, and the BOM option.', 'Click Convert to CSV and download the files.'],
           [PRIV, ('What happens with several sheets?', 'Each sheet becomes its own CSV file named after the workbook and the sheet. They are downloaded together as a ZIP.'), ('Which separator should I use?', 'Use a comma for most software. In many European countries Excel expects a semicolon because the comma is the decimal mark.'), ('Are formulas exported?', 'The calculated values are exported, not the formulas.'), ('Do old .doc, .ppt and .xls files work?', 'No. Only the modern Office formats (.docx, .pptx, .xlsx) are supported. In Word, PowerPoint or Excel choose File, then Save As, and pick the modern format first.')],
           ['csv-to-excel', 'excel-to-pdf', 'text-to-pdf', 'compress'], ('Free', 'No upload', 'No watermark')),
    simple('csv-to-excel', '📈', 'Documents', 'CSV to Excel', 'Convert CSV or TSV files to Excel (.xlsx) with numbers stored as numbers.', 'Convert CSV to Excel online',
           'Open a CSV as a proper Excel workbook. The separator is detected automatically, numbers become real numbers and the header row is bold and frozen.',
           ['Drop one or many CSV files on the box above.', 'Check the separator, header and number options.', 'Click Convert to Excel and download the .xlsx.'],
           [PRIV, ('Does it detect the separator?', 'Yes. Comma, semicolon, tab and pipe are detected automatically, and you can also choose one yourself.'), ('Why does text like 007 stay as text?', 'Values with leading zeros, such as codes and phone numbers, are kept as text so the zeros are not lost.'), ('What about accents and other characters?', 'UTF-8 and Windows-1252 files are both read correctly.')],
           ['excel-to-csv', 'excel-to-pdf', 'text-to-pdf', 'merge-pdf'], ('Free', 'No upload', 'No watermark')),
    simple('word-to-text', '🗒️', 'Documents', 'Word to Text', 'Extract the plain text from Word (.docx) documents.', 'Convert Word to plain text',
           'Get just the text of a .docx file, with headings, list markers and table rows, ready to paste anywhere.',
           ['Drop one or many .docx files on the box above.', 'Click Extract text.', 'Download the .txt file or a ZIP.'],
           [PRIV, ('Are images and formatting removed?', 'Yes. You get text only. Table rows are separated by tabs so they paste well into a spreadsheet.'), ('Do old .doc, .ppt and .xls files work?', 'No. Only the modern Office formats (.docx, .pptx, .xlsx) are supported. In Word, PowerPoint or Excel choose File, then Save As, and pick the modern format first.')],
           ['word-to-pdf', 'pdf-to-text', 'text-to-word', 'pptx-to-text'], ('Free', 'No upload', 'Batch')),
    simple('word-to-jpg', '🖼️', 'Documents', 'Word to JPG', 'Convert each page of a Word (.docx) document to a JPG image.', 'Convert Word to JPG images',
           'Turn the pages of a .docx into images you can post or send. Choose the quality and page size.',
           ['Drop a .docx file on the box above.', 'Choose the page size and image quality.', 'Click Convert pages to JPG and download the ZIP.'],
           [PRIV, ('What quality should I choose?', 'High (144 dpi) suits screens. Choose Print (216 dpi) for sharp text on paper, but the files will be larger.'), ('How faithful is the result?', 'The tool reads the file and rebuilds it in the new format. Text, headings, lists, tables, images and basic colours are kept. Complex layouts, custom fonts, charts, SmartArt and macros are simplified, so check important documents before sharing them.'), ('Do old .doc, .ppt and .xls files work?', 'No. Only the modern Office formats (.docx, .pptx, .xlsx) are supported. In Word, PowerPoint or Excel choose File, then Save As, and pick the modern format first.')],
           ['word-to-pdf', 'pdf-to-jpg', 'pptx-to-jpg', 'compress'], ('Free', 'No upload', 'No watermark')),
    simple('pptx-to-jpg', '🌄', 'Documents', 'PowerPoint to JPG', 'Convert each slide of a PowerPoint (.pptx) presentation to a JPG image.', 'Convert PowerPoint slides to JPG',
           'Export your slides as pictures for social media, websites or documents. Pick the quality and download them all in a ZIP.',
           ['Drop a .pptx file on the box above.', 'Choose the image quality.', 'Click Convert slides to JPG and download the ZIP.'],
           [PRIV, ('Which quality should I pick?', 'High gives images about 2000 pixels wide, which is sharp on any screen. Print goes up to about 3000 pixels.'), ('How faithful is the result?', 'The tool reads the file and rebuilds it in the new format. Text, headings, lists, tables, images and basic colours are kept. Complex layouts, custom fonts, charts, SmartArt and macros are simplified, so check important documents before sharing them.'), ('Do old .doc, .ppt and .xls files work?', 'No. Only the modern Office formats (.docx, .pptx, .xlsx) are supported. In Word, PowerPoint or Excel choose File, then Save As, and pick the modern format first.')],
           ['pptx-to-pdf', 'pdf-to-jpg', 'word-to-jpg', 'compress'], ('Free', 'No upload', 'No watermark')),
    simple('pptx-to-text', '🗒️', 'Documents', 'PowerPoint to Text', 'Extract all the text and speaker notes from a PowerPoint (.pptx) file.', 'Extract text from PowerPoint',
           'Pull every title, bullet and speaker note out of a presentation as plain text, slide by slide.',
           ['Drop one or many .pptx files on the box above.', 'Choose whether to include speaker notes.', 'Click Extract text and download the .txt file.'],
           [PRIV, ('Are speaker notes included?', 'Yes, if the option is on. Each note appears under its slide.'), ('Do old .doc, .ppt and .xls files work?', 'No. Only the modern Office formats (.docx, .pptx, .xlsx) are supported. In Word, PowerPoint or Excel choose File, then Save As, and pick the modern format first.')],
           ['pptx-to-word', 'pptx-to-pdf', 'word-to-text', 'pdf-to-text'], ('Free', 'No upload', 'Batch')),
    simple('pptx-to-word', '📝', 'Documents', 'PowerPoint to Word', 'Convert a PowerPoint (.pptx) presentation to a Word (.docx) document with slide text, images and notes.', 'Convert PowerPoint to Word',
           'Turn a presentation into a document, one section per slide, with titles, bullets, tables, pictures and optional speaker notes.',
           ['Drop one or many .pptx files on the box above.', 'Choose to include speaker notes and whether each slide starts a new page.', 'Click Convert to Word and download the .docx.'],
           [PRIV, ('What is kept?', 'Slide titles become headings, text keeps its bullets, and pictures and tables are placed in reading order. Backgrounds, shapes and animations are not carried over.'), ('Do old .doc, .ppt and .xls files work?', 'No. Only the modern Office formats (.docx, .pptx, .xlsx) are supported. In Word, PowerPoint or Excel choose File, then Save As, and pick the modern format first.')],
           ['pptx-to-pdf', 'pptx-to-text', 'word-to-pdf', 'pdf-to-word'], ('Free', 'No upload', 'No watermark')),
    simple('pdf-to-text', '🔤', 'Documents', 'PDF to Text', 'Extract the text from a PDF into a plain .txt file.', 'Convert PDF to plain text',
           'Copy all the text out of a PDF, with repeated headers, footers and page numbers removed if you like.',
           ['Drop one or many PDF files on the box above.', 'Choose whether to remove repeated headers and footers.', 'Click Extract text and download the .txt file.'],
           [PRIV, ('Does it work on scanned PDFs?', 'Only if the PDF contains real text. A scan is just a picture, and OCR is not included.'), ('Is the reading order right?', 'Text is read from top to bottom. Documents with several columns may need the columns reordered by hand.'), ('Can it convert password-protected PDFs?', 'Not if a password is needed to open them. Remove the password first.')],
           ['pdf-to-word', 'pdf-to-jpg', 'text-to-pdf', 'split-pdf'], ('Free', 'No upload', 'Batch')),
    simple('text-to-pdf', '🗒️', 'Documents', 'Text to PDF', 'Convert plain text or Markdown files to a clean PDF.', 'Convert text or Markdown to PDF',
           'Make a tidy PDF from a .txt or .md file. Choose the font, size and page size. Markdown headings, lists, bold and links are formatted.',
           ['Drop one or many .txt or .md files on the box above.', 'Choose font, size, page size and whether to read Markdown.', 'Click Convert to PDF and download.'],
           [PRIV, ('Which Markdown is supported?', 'Headings, bold, italic, inline code, links, bullet and numbered lists, quotes, code blocks and horizontal rules.'), ('Why are my fonts different in the PDF?', 'Fonts are not embedded from your computer. The PDF uses standard fonts (Helvetica, Times or Courier) that match the style of the original. If the document uses characters those fonts do not have, such as Arabic, Cyrillic or Chinese, the pages are saved as images so every character still shows.')],
           ['text-to-word', 'word-to-pdf', 'pdf-to-text', 'merge-pdf'], ('Free', 'No upload', 'No watermark')),
    simple('text-to-word', '📝', 'Documents', 'Text to Word', 'Convert plain text or Markdown files to a Word (.docx) document.', 'Convert text or Markdown to Word',
           'Turn a .txt or .md file into an editable Word document. Markdown headings and lists become real Word styles.',
           ['Drop one or many .txt or .md files on the box above.', 'Choose the font, size and whether to read Markdown.', 'Click Convert to Word and download the .docx.'],
           [PRIV, ('Do headings become real Word headings?', 'Yes. Markdown headings use Word’s Heading styles, so they show up in the navigation pane and in a table of contents.'), ('Which encodings work?', 'UTF-8, UTF-16 and Windows-1252 are detected automatically.')],
           ['text-to-pdf', 'word-to-text', 'word-to-pdf', 'pdf-to-word'], ('Free', 'No upload', 'No watermark')),
]

def idv(slug, name, title, desc, h1, lead, preset, faq_extra, steps_extra):
    t = T(slug, '🪪', 'Create', name, title, desc, h1, lead,
          ['Add a portrait photo: face the camera, even light, neutral expression, plain background.', steps_extra,
           'Turn on the face guide, centre the head with zoom and the move sliders, then download the single photo or a print sheet.'],
          [PRIV] + faq_extra + [
           ('Will it be accepted officially?', 'This tool crops and lays out the photo. It does not check official rules such as head size, expression, background or recent-photo requirements, so always compare your result with the guidelines of the office that issues your document.'),
           ('How do I print several photos?', 'Download a print sheet (10×15 cm, 4×6 in or A4) and print it at 100% scale with no “fit to page”. The thin grey lines show where to cut. Photo shops can print the sheet too.')],
          ['id-photo', 'crop-image', 'photo-filters', 'image-to-pdf'], ['Free', 'No upload', '300 dpi'])
    t['tool'] = 'id-photo'; t['preset'] = preset; t['variant'] = True
    return t

TOOLS += [
    idv('passport-photo-morocco', 'Moroccan ID & Passport Photo Maker',
        'Moroccan ID & Passport Photo Maker (35×45 mm) — Free Online | Grainroom',
        'Make a 35 × 45 mm photo for a Moroccan ID card (CNIE), passport or visa and print several copies on one sheet. Free, private, runs in your browser.',
        'Moroccan ID card & passport photo maker',
        'Prepare a 35 × 45 mm portrait for the CNIE, a passport or a visa application at home, then print a sheet of copies on 10×15 cm photo paper or A4. Nothing is uploaded.',
        '35x45',
        [('Which size should I use for the Moroccan CNIE or passport?', '35 × 45 mm is the standard international passport-photo size and the default here. Requirements can differ by document and can change, so confirm the current rules with the office or website that handles your request before you print.'),
         ('Photo ID in Arabic or French?', 'The tool works the same in any language. Only the photo itself matters: use a recent portrait with a plain light background.')],
        'Keep the size on 35 × 45 mm, or choose another size if your office asks for it.'),
    idv('passport-photo-france', 'French ID & Passport Photo Maker (35×45)',
        'French ID & Passport Photo Maker (35×45 mm) — Free Online | Grainroom',
        'Create a 35 × 45 mm photo for a French passport, ID card or visa and print copies on one sheet. Free, private, no upload.',
        'French ID card & passport photo maker (35×45 mm)',
        'Crop your portrait to 35 × 45 mm, the size used for French identity documents, and print a sheet of copies on 10×15 cm photo paper or A4.',
        '35x45',
        [('What size is a French passport or ID photo?', '35 × 45 mm. In France the photo must meet official criteria, such as head position and a plain light background, so check the current rules on the official service-public site before you submit it.')],
        'Keep the size on 35 × 45 mm.'),
    idv('us-passport-photo-maker', 'US Passport & Visa Photo Maker (2×2 in)',
        'US Passport & Visa Photo Maker (2×2 in, 51×51 mm) — Free | Grainroom',
        'Make a 2 × 2 inch (51 × 51 mm) photo for a US passport or visa and print copies on a 4×6 in sheet. Free and private, runs in your browser.',
        'US passport & visa photo maker (2×2 inch)',
        'Create a square 2 × 2 inch (51 × 51 mm) portrait and print several copies on one 4 × 6 inch photo sheet.',
        '51x51',
        [('What size is a US passport photo?', '2 × 2 inches (51 × 51 mm). The head must fit inside a specific height range and the background must be plain, so check the US State Department photo requirements before printing.')],
        'Keep the size on 51 × 51 mm (2 × 2 in) and use the 4×6 in print sheet.'),
]
for _t in TOOLS:
    if _t['slug'].startswith('heic-to-'):
        _t['faqs'] += [('Why do my iPhone photos not open on Windows or on websites?', 'iPhones save photos as HEIC (also called HEIF) to save space. Many Windows apps, older software and upload forms do not support it yet, so converting to JPG gives you a file that opens everywhere.'),
                       ('Can I stop my iPhone from saving HEIC?', 'Yes. On iPhone open Settings, then Camera, then Formats and choose “Most Compatible”. New photos will be saved as JPG. Photos you already took stay HEIC, which is what this converter is for.')]
# ---- v2: size-targeted compression, text on photos, extra PDF/image entry points ----
def _alias(t, tool, preset=None, variant=False):
    t['tool'] = tool
    if preset: t['preset'] = preset
    if variant: t['variant'] = True
    return t

SIZE_FAQ = lambda kb: [
    PRIV,
    (f'How do I make a photo {kb} KB or smaller?', f'Add the photo, keep the target at {kb} KB and download. Grainroom tries many quality levels and, if the photo is still too big, reduces its dimensions a little until the file fits under {kb} KB.'),
    ('Will the picture still look good?', 'Photos usually stay sharp down to about 100 KB. Very small targets (20 to 50 KB) lower the quality or the pixel size, which is fine for form uploads and ID portals but not for printing.'),
    ('Which format should I choose?', 'JPG works on every website and form. WebP is about a third smaller at the same quality, but some upload forms refuse it.'),
    ('Can I compress several photos at once?', 'Yes. Every photo you add is compressed to the same target size and you can download them together in a ZIP.')]

TOOLS += [
    _alias(T('compress-to-size', '🎯', 'Optimise', 'Compress Image to Size (KB)',
        'Compress Image to a Specific Size (KB or MB) — Free Online | Grainroom',
        'Reduce a photo to an exact file size such as 20 KB, 50 KB, 100 KB or 200 KB for forms and uploads. Free, private, runs in your browser.',
        'Compress an image to a target size in KB',
        'Many websites and forms only accept pictures under a size limit. Type the limit and Grainroom shrinks the photo to fit, keeping as much quality as it can.',
        ['Drop your photos on the box above.', 'Type the size you need in KB, for example 100.', 'Download the compressed photos or a ZIP.'],
        SIZE_FAQ(100), ['compress', 'resize', 'image-to-pdf', 'id-photo'], ['Free', 'No upload', 'Batch']), 'compress-to-size'),
    T('add-text', '🔤', 'Create', 'Add Text to Photo',
        'Add Text to Photo Online — Free, Any Language | Grainroom',
        'Write text on a photo: captions, titles and quotes with outline, fonts and colours. Works in Arabic, French and English. Free and private, nothing is uploaded.',
        'Add text to your photos',
        'Put a caption, title or message on any picture. Pick the font, size, colour and position, add an outline so it stays readable, and download.',
        ['Add your photos.', 'Type your text, then choose the font, position, size and colours.', 'Download the result or a ZIP.'],
        [PRIV, ('Does it work with Arabic and other languages?', 'Yes. Any language your device can display works, including Arabic written right to left.'),
         ('How do I keep the text readable?', 'Turn on the outline or the dark banner. Both stay clear on bright and busy photos.'),
         ('Can I put text on many photos at once?', 'Yes. The same text and style are applied to every photo you add.'),
         ('Can I make a meme?', 'Yes. Choose the Impact font with an outline. For top and bottom captions on a single image, the Meme generator is faster.')],
        ['watermark', 'meme', 'quote-maker', 'add-border'], ['Free', 'No upload', 'Any language']),
    _alias(T('jpg-to-pdf', '📄', 'PDF', 'JPG to PDF',
        'JPG to PDF Converter — Combine Photos into One PDF, Free | Grainroom',
        'Convert JPG photos to a PDF, one page per image, with page size and margins you choose. Free, private, no upload, no watermark.',
        'Convert JPG to PDF',
        'Turn one or many JPG photos into a single PDF. Reorder the pages, choose A4 or the original size, and download.',
        ['Add your JPG files (they become pages).', 'Reorder them and choose the page size and margin.', 'Click Create PDF and download.'],
        [PRIV, ('Can I put several JPGs in one PDF?', 'Yes. Add as many as you like, then drag them into the order you want.'),
         ('Will the photos lose quality?', 'No. JPG photos are placed in the PDF as they are, without being compressed again.'),
         ('Which page size should I use?', 'A4 for documents you will print or send. Choose the original size to keep the photo exactly as it is.')],
        ['image-to-pdf', 'png-to-pdf', 'merge-pdf', 'compress-to-size'], ['Free', 'No upload', 'No watermark']), 'image-to-pdf'),
    _alias(T('png-to-pdf', '📄', 'PDF', 'PNG to PDF',
        'PNG to PDF Converter — Free, Private, No Upload | Grainroom',
        'Convert PNG images and screenshots to a PDF, one page per image. Free, private, no upload, no watermark.',
        'Convert PNG to PDF',
        'Turn screenshots and PNG images into a PDF in one click. Add several files to make a multi-page document.',
        ['Add your PNG files (they become pages).', 'Reorder them and choose the page size and margin.', 'Click Create PDF and download.'],
        [PRIV, ('Is transparency kept?', 'Transparent areas are placed on a white page, which is what a PDF viewer shows.'),
         ('Can I combine screenshots into one PDF?', 'Yes. Add all of them and reorder before creating the PDF.'),
         ('Is the quality reduced?', 'No. PNG images are embedded without extra compression.')],
        ['image-to-pdf', 'jpg-to-pdf', 'merge-pdf', 'pdf-to-png'], ['Free', 'No upload', 'No watermark']), 'image-to-pdf'),
    _alias(T('pdf-to-png', '🖼️', 'PDF', 'PDF to PNG',
        'PDF to PNG Converter — Every Page as an Image, Free | Grainroom',
        'Convert each page of a PDF to a sharp PNG image. Choose the quality and pages. Free, private, runs in your browser.',
        'Convert PDF to PNG images',
        'Turn PDF pages into PNG pictures for slides, social media or editing. Pick the quality and the pages, then download everything as a ZIP.',
        ['Add a PDF. The page count appears.', 'Keep PNG as the format, pick the quality and optionally the pages.', 'Click Convert and download the ZIP.'],
        [PRIV, ('PNG or JPG?', 'PNG keeps text and lines crisp, which suits documents. JPG makes smaller files for photos.'),
         ('Can I convert only some pages?', 'Yes. Type the pages, for example 1-3, 5.'),
         ('Can it convert password-protected PDFs?', 'Not if a password is needed to open them. Remove the password first.')],
        ['pdf-to-jpg', 'pdf-to-text', 'split-pdf', 'png-to-pdf'], ['Free', 'No upload', 'No watermark']), 'pdf-to-jpg', 'png'),
    _alias(T('black-and-white', '⚫', 'Edit', 'Black and White Photo Converter',
        'Convert Photo to Black and White — Free Online | Grainroom',
        'Turn colour photos into black and white in your browser, with contrast and brightness controls. Free, private, no upload.',
        'Convert photos to black and white',
        'Make a classic monochrome version of any photo. Tune the contrast and brightness to get the look you want.',
        ['Add your photos.', 'Black and white is already selected: adjust brightness and contrast if you like.', 'Download the results or a ZIP.'],
        [PRIV, ('Is the original changed?', 'No. Your file is never modified, you download a new black and white copy.'),
         ('How do I get a dramatic look?', 'Raise the contrast to around 120% and lower the brightness a little.'),
         ('Can I do many photos at once?', 'Yes. Every photo you add gets the same look.')],
        ['photo-filters', 'film-grain', 'compress', 'add-text'], ['Free', 'No upload', 'Batch']), 'photo-filters', 'bw', True),
]
for _kb in (20, 50, 100, 200, 500):
    _t = T(f'compress-image-to-{_kb}kb', '🎯', 'Optimise', f'Compress Image to {_kb} KB',
        f'Compress Image to {_kb} KB — Free Online | Grainroom',
        f'Reduce any photo to {_kb} KB or less in seconds, for forms, portals and email. Free, private, no upload.',
        f'Compress an image to {_kb} KB',
        f'Need a photo under {_kb} KB? Add it and Grainroom shrinks it to fit, keeping as much quality as possible.',
        ['Drop your photos on the box above.', f'The target is already set to {_kb} KB: change it if you need another limit.', 'Download the compressed photos or a ZIP.'],
        SIZE_FAQ(_kb), ['compress-to-size', 'compress', 'resize', 'id-photo'], ['Free', 'No upload', 'Batch'])
    TOOLS.append(_alias(_t, 'compress-to-size', str(_kb), True))

# internal linking for the v2 tools (keeps every new page reachable from related tools)
def _rel(slug, *add):
    _OLD[slug]['related'] = list(add) + [x for x in _OLD[slug]['related'] if x not in add]
_OLD = {t['slug']: t for t in TOOLS}
_rel('compress', 'compress-to-size')
_rel('image-to-pdf', 'jpg-to-pdf', 'png-to-pdf')
_rel('pdf-to-jpg', 'pdf-to-png')
_rel('photo-filters', 'black-and-white')
_rel('resize', 'compress-to-size')
_rel('watermark', 'add-text')
_rel('meme', 'add-text')
_OLD['compress-to-size']['related'] = ['compress-image-to-20kb', 'compress-image-to-50kb', 'compress-image-to-100kb', 'compress-image-to-200kb', 'compress-image-to-500kb', 'compress']
BY = {t['slug']: t for t in TOOLS}
PUB = [t for t in TOOLS if not t.get('variant')]
CATS = ['Optimise', 'Edit', 'Convert', 'Documents', 'PDF', 'Create', 'Privacy', 'Design']
CAT_DESC = {'Documents': 'Convert Word, PDF, PowerPoint, Excel and text files', 'Edit': 'Rotate, crop and filter photos', 'PDF': 'Merge, split and rotate PDF files', 'Optimise': 'Make images lighter and the right size', 'Convert': 'Switch between image formats and PDF', 'Create': 'Make collages, memes and watermarks', 'Privacy': 'Protect what you share', 'Design': 'Colour tools'}

GTM = '''<!-- Google Tag Manager -->
<script>(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','GTM-TQH8Z378');</script>
<!-- End Google Tag Manager -->
'''
GTM_NS = '''<!-- Google Tag Manager (noscript) -->
<noscript><iframe src="https://www.googletagmanager.com/ns.html?id=GTM-TQH8Z378" height="0" width="0" style="display:none;visibility:hidden"></iframe></noscript>
<!-- End Google Tag Manager (noscript) -->
'''

# ---- icon system: gradient tile + duotone glyph (original artwork) ----
# Shapes with class="f" get a soft white fill (see assets/icons.css) for the two-tone look.
COL = {'Documents': '#2563eb', 'Optimise': '#2fb872', 'Edit': '#8b5cf6', 'Convert': '#f59e0b', 'PDF': '#ef5b3c', 'Create': '#3b82f6', 'Privacy': '#0ea5b7', 'Design': '#ec4899'}
PAGE = '<path class="f" d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4"/>'
G = {
 '_conv': '<rect class="f" x="3" y="3" width="13" height="11" rx="2"/><path d="M3 11l3.5-3.5L10 11l2-2 4 4"/><path d="M11 19h10M18 16l3 3-3 3"/>',
 'compress': '<rect class="f" x="4" y="9.5" width="16" height="5" rx="2"/><path d="M12 3v6M9 6l3 3 3-3M12 21v-6M9 18l3-3 3 3"/>',
 'resize': '<rect class="f" x="4" y="10" width="10" height="10" rx="2"/><path d="M13 4h7v7M20 4l-7 7"/>',
 'watermark': '<path class="f" d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z"/><path d="M9.3 15.2a3 3 0 0 0 2.4 2.1"/>',
 'remove-exif': '<path class="f" d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/><path d="M4 4l16 16"/>',
 'collage': '<rect class="f" x="3.5" y="3.5" width="8" height="10" rx="1.5"/><rect x="14" y="3.5" width="6.5" height="6" rx="1.5"/><rect x="14" y="12" width="6.5" height="8.5" rx="1.5"/><rect x="3.5" y="16" width="8" height="4.5" rx="1.5"/>',
 'meme': '<circle class="f" cx="12" cy="12" r="9"/><path d="M8.5 14.5s1.3 2 3.5 2 3.5-2 3.5-2M9 9.5h.01M15 9.5h.01"/>',
 'color-picker': '<path class="f" d="M15 4l5 5-3 3-5-5z"/><path d="M12 7l-8 8v5h5l8-8"/>',
 'image-to-pdf': PAGE + '<path d="M9.5 12h5M9.5 15h5M9.5 18h3"/>',
 'rotate': '<rect class="f" x="9" y="9" width="6" height="6" rx="1"/><path d="M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7"/>',
 'crop-image': '<rect class="f" x="8.5" y="8.5" width="6" height="6" rx="1"/><path d="M6 2v14a2 2 0 0 0 2 2h14M2 6h14a2 2 0 0 1 2 2v14"/>',
 'photo-filters': '<path d="M4 6h8M17 6h3M4 12h3M12 12h8M4 18h10M19 18h1"/><circle class="f" cx="14.5" cy="6" r="2"/><circle class="f" cx="9.5" cy="12" r="2"/><circle class="f" cx="16.5" cy="18" r="2"/>',
 'favicon': '<path class="f" d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>',
 'image-to-base64': '<rect class="f" x="3" y="5" width="18" height="14" rx="3"/><path d="M9.5 9.5L7 12l2.5 2.5M14.5 9.5L17 12l-2.5 2.5M13 8.5l-2 7"/>',
 'merge-pdf': '<path class="f" d="M12 3l9 5-9 5-9-5z"/><path d="M3 13l9 5 9-5M3 17.5l9 4.5 9-4.5"/>',
 'split-pdf': PAGE + '<path d="M3 14h18" stroke-dasharray="2.4 2.4"/>',
 'rotate-pdf': '<rect class="f" x="8" y="8" width="8" height="8" rx="1.5"/><path d="M20 9a8.5 8.5 0 0 0-14.5-3M5.5 2.5V6H9M4 15a8.5 8.5 0 0 0 14.5 3M18.5 21.5V18H15"/>',
 'id-photo': '<rect class="f" x="3" y="5" width="18" height="14" rx="2.5"/><circle cx="9" cy="11" r="2"/><path d="M5.8 16c.5-1.6 1.8-2.3 3.2-2.3s2.7.7 3.2 2.3M14 10h4.5M14 13.5h3"/>',
 'blur-image': '<path class="f" d="M2.5 12S6 6 12 6s9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6z"/><circle cx="12" cy="12" r="2.8"/><path d="M4 4l16 16"/>',
 'qr-code': '<rect class="f" x="4" y="4" width="6" height="6" rx="1"/><rect x="14" y="4" width="6" height="6" rx="1"/><rect x="4" y="14" width="6" height="6" rx="1"/><path d="M14 14h2v2h-2zM18 14h2M14 18h2M18 18h2v2h-2z"/>',
 'screenshot-frame': '<rect class="f" x="3" y="4.5" width="18" height="15" rx="2.5"/><path d="M3 9h18M6.5 6.8h.01M9.5 6.8h.01"/>',
 'circle-crop': '<circle class="f" cx="12" cy="12" r="8.5"/><circle cx="12" cy="10" r="2.6"/><path d="M6.8 17.5c1-2.2 2.9-3.2 5.2-3.2s4.2 1 5.2 3.2"/>',
 'add-border': '<rect x="3" y="3" width="18" height="18" rx="2.5"/><rect class="f" x="7" y="7" width="10" height="10" rx="1"/>',
 'pixel-art': '<path class="f" d="M4 4h5v5H4zM15 4h5v5h-5zM9.5 9.5h5v5h-5zM4 15h5v5H4zM15 15h5v5h-5z"/>',
 'split-image': '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M9 3v18M15 3v18M3 9h18M3 15h18"/><rect class="f" x="9" y="9" width="6" height="6"/>',
 'gif-maker': '<rect class="f" x="3" y="5" width="18" height="14" rx="2"/><path d="M7 5v14M17 5v14M3 9.5h4M3 14.5h4M17 9.5h4M17 14.5h4"/>',
 'gradient-generator': '<path class="f" d="M12 3a9 9 0 1 0 0 18c1.5 0 2-1 1.5-2s0-2 1.5-2h2a3 3 0 0 0 3-3c0-6-4-11-8-11z"/><path d="M7.5 11h.01M10 7.5h.01M14.5 7.5h.01"/>',
 'placeholder-image': '<rect class="f" x="3" y="5" width="18" height="14" rx="2"/><path d="M3 5l18 14M21 5L3 19"/>',
 'pdf-to-jpg': PAGE + '<path d="M8.5 18l2.5-3 2 2 1.5-1.5"/><circle cx="11" cy="11.5" r=".6"/>',
 'delete-pdf-pages': PAGE + '<path d="M9.5 12l5 5M14.5 12l-5 5"/>',
 'pdf-page-numbers': PAGE + '<path d="M10.5 11l-1 7M14.5 11l-1 7M8.5 13.2h7M8.2 16h7"/>',
}

G.update({
 'remove-bg': '<rect x="3.5" y="3.5" width="17" height="17" rx="3.5" stroke-dasharray="3 2.6"/><circle class="f" cx="12" cy="10" r="3"/><path class="f" d="M6.5 19c.6-3 2.7-4.7 5.5-4.7s4.9 1.7 5.5 4.7z"/>',
 'film-grain': '<rect class="f" x="3" y="4" width="18" height="16" rx="3"/><path d="M8 9h.01M12 8h.01M16 10h.01M9.5 13h.01M14 14h.01M7.5 16.5h.01M17 17h.01M12 17h.01"/>',
 'ascii-art': '<rect class="f" x="3" y="4" width="18" height="16" rx="2.5"/><path d="M7.5 9h2M12 9h4.5M7.5 12.5h5M15 12.5h1.5M7.5 16h3M13 16h3.5"/>',
 'quote-maker': '<g transform="translate(0 2.5)"><path class="f" d="M4 15V9a5 5 0 0 1 5-5v3a2 2 0 0 0-2 2v1h4v5zM14 15V9a5 5 0 0 1 5-5v3a2 2 0 0 0-2 2v1h4v5z"/></g>',
 'image-info': '<circle class="f" cx="12" cy="12" r="9"/><path d="M12 11v5.5M12 7.8h.01"/>',
 'image-compare': '<rect class="f" x="3" y="5" width="18" height="14" rx="2.5"/><path d="M12 3v18M8.5 10l-2.5 2 2.5 2M15.5 10l2.5 2-2.5 2"/>',
 'reorder-pdf': PAGE + '<path d="M9 11.5h6M13 9.5l2 2-2 2M15 17.5H9M11 15.5l-2 2 2 2"/>',
 'compress-to-size': '<circle class="f" cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3"/>',
 'add-text': '<rect class="f" x="3" y="4" width="18" height="16" rx="2.5"/><path d="M8 9h8M12 9v7.5M10 16.5h4"/>',
})
BADGE_NEW = {'remove-bg': 'PNG', 'reorder-pdf': 'PDF', 'ascii-art': 'TXT', 'compress-to-size': 'KB', 'black-and-white': 'BW'}
# small format label shown on the tile (the target format for converters)
BADGE = {'gif-maker': 'GIF', 'image-to-pdf': 'PDF', 'pdf-to-jpg': 'JPG', 'favicon': 'ICO', 'image-to-base64': '64', 'split-pdf': 'PDF', 'merge-pdf': 'PDF',
         'rotate-pdf': 'PDF', 'delete-pdf-pages': 'PDF', 'pdf-page-numbers': 'PDF', 'qr-code': 'SVG'}
BADGE.update(BADGE_NEW)
# category glyphs (stroke only, used in chips and menu headings)
CATG = {
 'All': '<path d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z"/>',
 'Optimise': '<path d="M4 14h6v6M20 10h-6V4M14 10l7-7M3 21l7-7"/>',
 'Edit': '<path d="M4 6h8M17 6h3M4 12h3M12 12h8M4 18h10M19 18h1"/><circle cx="14.5" cy="6" r="2"/><circle cx="9.5" cy="12" r="2"/><circle cx="16.5" cy="18" r="2"/>',
 'Convert': '<path d="M4 8h14l-3-3M20 16H6l3 3"/>',
 'PDF': '<path d="M7 3h8l4 4v14H7zM15 3v4h4M10 13h6M10 17h6"/>',
 'Documents': '<path d="M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h4"/>',
 'Create': '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8z"/>',
 'Privacy': '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M8.5 12l2.5 2.5 5-5"/>',
 'Design': '<path d="M12 3a9 9 0 1 0 0 18c1.5 0 2-1 1.5-2s0-2 1.5-2h2a3 3 0 0 0 3-3c0-6-4-11-8-11z"/><path d="M7.5 11h.01M10 7.5h.01M14.5 7.5h.01"/>',
}
def tile(glyph, color, size=44, badge=''):
    fmt = f'<i class="fmt">{badge}</i>' if badge and size >= 40 else ''
    cls = 'ti b' if fmt else 'ti'
    return (f'<span class="{cls}" style="--c:{color};--s:{size}px" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="1.8" '
            f'stroke-linecap="round" stroke-linejoin="round">{glyph}</svg>{fmt}</span>')
def icon(t, size=44):
    slug = t['slug']
    badge = BADGE.get(slug) or (slug.split('-to-')[1].upper() if '-to-' in slug else '')
    return tile(G.get(slug) or G.get(t.get('tool', '')) or G['_conv'], COL[t['cat']], size, badge)
def cat_icon(c):
    return (f'<svg class="ci" style="--c:{COL.get(c, "#ff6b3d")}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" '
            f'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">{CATG[c]}</svg>')
CHEV = '<svg class="chev" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>'

FONTS = '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;700&family=Playfair+Display:wght@700&display=swap">'

def jl(o): return '<script type="application/ld+json">' + json.dumps(o, ensure_ascii=False) + '</script>'

LANG = 'en'
def U(k, **kw):
    v = UI[LANG].get(k) or UI['en'][k]
    return v.format(**kw) if kw else v
def P(path, lang=None):
    """Public URL path of an English-source path in a language ('/' is the language home)."""
    pf = PFX[lang or LANG]
    return (pf or '/') if path == '/' else pf + path

def tr(t):
    """Tool dict in the current language (falls back to English fields)."""
    if LANG == 'en': return t
    d = i18n_tools.get(LANG, t)
    return {**t, **d} if d else t
def has_lang(t, lang): return lang == 'en' or i18n_tools.get(lang, t) is not None
def tname(t): return tr(t)['name']
def tbadges(t): return [UI[LANG].get('b_' + b, b) for b in t['badges']]

def loc(h):
    """Point links to localisable pages at the current language's version."""
    if LANG == 'en': return h
    h = re.sub(r'href="/(tools|about|privacy|proof)([^"]*)"', lambda m: f'href="{PFX[LANG]}/{m.group(1)}{m.group(2)}"', h)
    return h.replace('href="/"', f'href="{PFX[LANG]}"')

AVAIL_PATHS = {'en': None, 'fr': {'/tools', '/about', '/privacy', '/proof'}, 'ar': {'/tools', '/about', '/privacy', '/proof'}}
HOME_LANGS = set()   # languages that have a landing page (filled in main from the files present)
def page_langs(path, tool=None):
    out = []
    for l in LANGS:
        if l == 'en': ok = True
        elif tool is not None: ok = has_lang(tool, l)
        elif path == '/': ok = l in HOME_LANGS
        else: ok = path in AVAIL_PATHS[l]
        if ok: out.append(l)
    return out

def head(title, desc, path, ld=(), robots=None, tool=None):
    url = SITE + P(path)
    langs = page_langs(path, tool)
    alt = ''.join(f'<link rel="alternate" hreflang="{HTML_LANG[l]}" href="{SITE}{P(path, l)}">' for l in langs)
    if len(langs) > 1: alt += f'<link rel="alternate" hreflang="x-default" href="{SITE}{P(path, "en")}">'
    rtl = LANG == 'ar'
    fonts = FONTS + ('<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Noto+Sans+Arabic:wght@400;500;700&display=swap">' if rtl else '')
    return f'''<!DOCTYPE html>
<html lang="{HTML_LANG[LANG]}"{' dir="rtl"' if rtl else ''}>
<head>
{GTM}<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{E(title)}</title>
<meta name="description" content="{E(desc)}">
<link rel="canonical" href="{url}">
{alt}
{f'<meta name="robots" content="{robots}">' if robots else ''}
<meta name="theme-color" content="#0f0e0c">
<link rel="manifest" href="/manifest.webmanifest">
<link rel="icon" href="/icon-192.png">
<meta property="og:type" content="website"><meta property="og:site_name" content="Grainroom App"><meta property="og:locale" content="{OG_LOCALE[LANG]}">
<meta property="og:title" content="{E(title)}"><meta property="og:description" content="{E(desc)}">
<meta property="og:url" content="{url}"><meta property="og:image" content="{SITE}/og.png">
<meta name="twitter:card" content="summary_large_image">
{fonts}
<link rel="stylesheet" href="/assets/site.css">
<link rel="stylesheet" href="/assets/icons.css">
<link rel="stylesheet" href="/assets/fx.css">
<link rel="stylesheet" href="/assets/glow.css">
{'<link rel="stylesheet" href="/assets/rtl.css">' if rtl else ''}
{''.join(jl(x) for x in ld)}
</head>
<body>
{GTM_NS}'''

def mega(cats, cls=''):
    cols = ''
    for c in cats:
        items = ''.join(f'<a href="/tools/{t["slug"]}">{icon(t, 28)}<span>{E(tname(t))}</span></a>' for t in PUB if t['cat'] == c and has_lang(t, LANG))
        big = ' wide' if sum(1 for t in PUB if t['cat'] == c and has_lang(t, LANG)) > 10 and len(cats) > 1 else ''
        cols += f'<div class="mcol{big}"><h4>{cat_icon(c)}{U("cat_" + c)}</h4><div class="mitems">{items}</div></div>'
    return f'<div class="mega {cls}" hidden>{cols}</div>'

def langsw(path, tool=None):
    ls = [l for l in page_langs(path, tool) if l != LANG]
    links = ''.join(f'<a href="{SITE}{P(path, l)}" hreflang="{HTML_LANG[l]}" lang="{HTML_LANG[l]}">{LANG_NAME[l]}</a>' for l in ls)
    return f'<div class="langsw" aria-label="{U("skip")}">{links}</div>' if links else ''

def header(path, tool=None):
    return loc(f'''<header class="site"><div class="wrap">
<a class="logo" href="/">Grain<span>room</span></a>
<nav class="main" aria-label="Main">
<a class="hide-md" href="/tools/merge-pdf">{U('nav_merge')}</a><a class="hide-md" href="/tools/split-pdf">{U('nav_split')}</a><a class="hide-md" href="/tools/compress">{U('nav_compress')}</a>
<div class="dd"><button type="button" class="ddb" aria-expanded="false">{U('nav_convert')} {CHEV}</button>{mega(['Convert'], 'mega-sm')}</div>
<div class="dd"><button type="button" class="ddb" aria-expanded="false">{U('nav_all')} {CHEV}</button>{mega(CATS)}</div>
<a class="hide-sm" href="/editor">{U('nav_editor')}</a>{langsw(path, tool)}<a class="btn sm" href="/editor">{U('nav_open')}</a>
</nav>
</div></header>
''')

def footer():
    cols = ''
    for c in CATS:
        items = ''.join(f'<li><a href="/tools/{t["slug"]}">{E(tname(t))}</a></li>' for t in PUB if t['cat'] == c and has_lang(t, LANG))
        cols += f'<div><h4>{U("cat_" + c)}</h4><ul>{items}</ul></div>'
    homes = ''.join(f'<li><a href="{SITE}{P("/", l)}" hreflang="{HTML_LANG[l]}" lang="{HTML_LANG[l]}">{LANG_NAME[l]}</a></li>' for l in page_langs('/') if l != LANG)
    return loc(f'''<footer class="site"><div class="wrap"><div class="cols">
<div><h4>{U('f_app')}</h4><ul><li><a href="/editor">{U('f_editor')}</a></li><li><a href="/tools">{U('f_tools')}</a></li><li><a href="/proof">{U('f_proof')}</a></li><li><a href="/about">{U('f_about')}</a></li><li><a href="/privacy">{U('f_privacy')}</a></li><li><a href="{ISSUES}" rel="noopener">{U('f_feedback')}</a></li>{homes}</ul></div>
{cols}
</div>
<p style="margin-top:22px">{U('f_tag')} © {datetime.date.today().year} Grainroom.</p>
</div></footer>
<script defer src="/_vercel/insights/script.js"></script>
<script defer src="/assets/fx.js"></script>
<script defer src="/assets/nav.js"></script>
<script>if('serviceWorker' in navigator)addEventListener('load',()=>navigator.serviceWorker.register('/sw.js').catch(()=>{{}}))</script>
</body></html>
''')

def crumbs(items):
    h = ' <span>›</span> '.join(f'<a href="{u}">{E(n)}</a>' if u else E(n) for n, u in items)
    return f'<div class="crumbs">{h}</div>'

def crumb_ld(items):
    return {"@context": "https://schema.org", "@type": "BreadcrumbList", "itemListElement": [
        {"@type": "ListItem", "position": i + 1, "name": n, **({"item": SITE + P(u)} if u else {})} for i, (n, u) in enumerate(items)]}

def tool_page(t0):
    t = tr(t0)
    path = '/tools/' + t0['slug']
    cr = [(U('crumb_home'), '/'), (U('crumb_tools'), '/tools'), (t['name'], None)]
    ld = [
        {"@context": "https://schema.org", "@type": "WebApplication", "name": t['name'] + ' — Grainroom', "url": SITE + P(path), "inLanguage": HTML_LANG[LANG],
         "applicationCategory": "MultimediaApplication", "operatingSystem": "All", "browserRequirements": "Requires HTML5 support",
         "description": t['desc'], "offers": {"@type": "Offer", "price": "0", "priceCurrency": "USD"}},
        {"@context": "https://schema.org", "@type": "FAQPage", "mainEntity": [
            {"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": a}} for q, a in t['faqs']]},
        crumb_ld(cr)]
    steps = ''.join(f'<li>{E(s)}</li>' for s in t['steps'])
    faqs = ''.join(f'<details><summary>{E(q)}</summary><p>{E(a)}</p></details>' for q, a in t['faqs'])
    rel = ''.join(f'<a class="card" href="/tools/{r}">{icon(BY[r], 44)}<h3>{E(tname(BY[r]))}</h3><p>{E(tr(BY[r])["lead"][:90].rsplit(" ", 1)[0])}…</p></a>' for r in t['related'] if has_lang(BY[r], LANG))
    badges = ''.join(f'<span class="badge"><b>✓</b> {E(b)}</span>' for b in tbadges(t0))
    preset = (' data-preset="' + t0['preset'] + '"') if t0.get('preset') else ''
    return (head(t['title'], t['desc'], path, ld, tool=t0) + header(path, t0) + loc(f'''<main class="wrap">
{crumbs(cr)}
<div class="hero herorow">{icon(t0, 68)}<div><h1>{E(t['h1'])}</h1><p class="lead">{E(t['lead'])}</p><div class="badges">{badges}</div></div></div>
<div class="toolbox" id="tool" data-tool="{t0.get('tool', t0['slug'])}"{preset}><noscript><p>{U('noscript')}</p></noscript></div>
<div class="trust"><div><b>{U('trust1')}</b><span>{U('trust1d')}</span></div><div><b>{U('trust2')}</b><span>{U('trust2d')}</span></div><div><b>{U('trust3')}</b><span>{U('trust3d')}</span></div></div>
<p class="proof-link"><a href="/proof">{U('trust_proof')}</a></p>
<section class="block prose"><h2>{U('how')}</h2><ol class="steps">{steps}</ol></section>
<section class="block"><h2>{U('faq')}</h2>{faqs}</section>
<section class="block"><h2>{U('more')}</h2><div class="grid">{rel}</div>
<p class="prose" style="margin-top:16px">{U('editor_cta')}</p></section>
</main>
<script src="/assets/tools.js"></script>
''') + footer())

def newtag(t): return f'<em class="new">{U("new")}</em>' if t['slug'] in NEW else ''

def hub():
    cr = [(U('crumb_home'), '/'), (U('crumb_tools'), None)]
    pub = [t for t in PUB if has_lang(t, LANG)]
    ld = [{"@context": "https://schema.org", "@type": "CollectionPage", "name": U('hub_ld_name'), "url": SITE + P('/tools'), "inLanguage": HTML_LANG[LANG],
           "description": U('hub_ld_desc'),
           "mainEntity": {"@type": "ItemList", "itemListElement": [{"@type": "ListItem", "position": i + 1, "url": SITE + P('/tools/' + t['slug']), "name": tname(t)} for i, t in enumerate(pub)]}},
          crumb_ld(cr)]
    chips = f'<button type="button" class="chip on" data-f="all">{cat_icon("All")}{U("cat_All")}</button>' + ''.join(f'<button type="button" class="chip" data-f="{c}">{cat_icon(c)}{U("cat_" + c)}</button>' for c in CATS)
    cards = ''.join(f'<a class="tcard" href="/tools/{t["slug"]}" data-cat="{t["cat"]}">{icon(t, 56)}<h3>{E(tname(t))}{newtag(t)}</h3><p>{E(tr(t)["lead"].split(". ")[0].rstrip(".").rstrip("۔"))}.</p></a>' for t in pub)
    return (head(U('hub_title'), U('hub_desc'), '/tools', ld) + header('/tools') + loc(f'''<main class="wrap">
<div class="hero hub-hero"><span class="eyebrow">{U('hub_eyebrow', n=len(pub))}</span><h1>{U('hub_h1')}</h1><p class="lead" style="margin:0 auto">{U('hub_lead')}</p></div>
<div class="stats"><div><b>{len(pub)}</b><span>{U('stat1')}</span></div><div><b>0</b><span>{U('stat2')}</span></div><div><b>0</b><span>{U('stat3')}</span></div><div><b>∞</b><span>{U('stat4')}</span></div></div>
<div class="searchrow"><input id="q" type="search" placeholder="{E(U('search_ph', n=len(pub)))}" aria-label="{U('search_label')}"></div>
<div class="chips" role="tablist" aria-label="{U('cats_label')}">{chips}</div>
<div class="tgrid2" id="all">{cards}</div>
<p id="none" class="stat" style="display:none;color:var(--muted);margin-top:24px;text-align:center">{U('none')}</p>
<a class="tcard wide" href="/editor">{tile(G['placeholder-image'].replace('M3 5l18 14M21 5L3 19', 'M4 16l5-5 4 4 3-3 4 4') , '#ff6b3d', 56)}<div><h3>{U('hub_editor_h')}</h3><p>{U('hub_editor_p')}</p></div></a>
</main>
''') + HUBJS + footer())

HUBJS = r'''<script>(function(){var q=document.getElementById('q'),n=document.getElementById('none'),cur='all';function run(){var v=q.value.trim().toLowerCase(),shown=0;document.querySelectorAll('#all .tcard').forEach(function(c){var m=(cur==='all'||c.dataset.cat===cur)&&(!v||c.textContent.toLowerCase().indexOf(v)>-1||(c.getAttribute('href')||'').indexOf(v)>-1);c.style.display=m?'':'none';if(m)shown++});n.style.display=shown?'none':''}q.addEventListener('input',run);document.querySelectorAll('.chip').forEach(function(b){b.addEventListener('click',function(){cur=b.dataset.f;document.querySelectorAll('.chip').forEach(function(x){x.classList.toggle('on',x===b)});run()})})})();</script>'''

def simple_page(key, path, extra_main='', extra_script=''):
    d = {'about': ABOUT, 'privacy': PRIVACY, 'proof': PROOF}[key][LANG]
    cr = [(U('crumb_home'), '/'), (U('crumb_' + key if key != 'proof' else 'crumb_proof'), None)]
    ld = [crumb_ld(cr)]
    if key == 'about': ld.insert(0, {"@context": "https://schema.org", "@type": "AboutPage", "name": d['title'], "url": SITE + P(path)})
    body = d['body'].replace('{issues}', ISSUES)
    if key == 'proof': body = body.replace('data-lang="' + LANG + '"', 'data-lang="' + LANG + '" data-i="' + E(json.dumps(d['js'], ensure_ascii=False)) + '"')
    upd = f'<p class="stat" style="color:var(--muted)">{d["updated"].format(today=TODAY)}</p>' if 'updated' in d else ''
    return (head(d['title'], d['desc'], path, ld) + header(path) + loc(f'''<main class="wrap prose-page">
{crumbs(cr)}
<div class="hero"><h1>{d['h1']}</h1><p class="lead">{d['lead']}</p></div>
{body}
{upd}
</main>
''') + extra_script + footer())

def notfound():
    return (head(U('nf_title'), U('nf_desc'), '/404', robots='noindex') + header('/404') + loc(f'''<main class="wrap"><div class="hero" style="padding:70px 0"><h1>{U('nf_h1')}</h1><p class="lead">{U('nf_p')}</p>
<p style="margin-top:22px"><a class="btn" href="/editor">{U('nf_btn1')}</a> <a class="btn outline" href="/tools">{U('nf_btn2')}</a></p></div></main>
''') + footer())

def write(path, content):
    os.makedirs(os.path.dirname(path) or '.', exist_ok=True)
    open(path, 'w', encoding='utf-8').write(content)

def sitemap():
    out = ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">']
    def entry(en_path, pr, langs):
        for l in langs:
            out.append(f'<url><loc>{SITE}{P(en_path, l)}</loc><lastmod>{TODAY}</lastmod><priority>{pr}</priority>')
            if len(langs) > 1:
                out.extend(f'<xhtml:link rel="alternate" hreflang="{HTML_LANG[x]}" href="{SITE}{P(en_path, x)}"/>' for x in langs)
                out.append(f'<xhtml:link rel="alternate" hreflang="x-default" href="{SITE}{P(en_path, "en")}"/>')
            out.append('</url>')
    entry('/', 1.0, page_langs('/'))
    out.append(f'<url><loc>{SITE}/editor</loc><lastmod>{TODAY}</lastmod><priority>0.9</priority></url>')
    entry('/tools', 0.8, page_langs('/tools'))
    for t in TOOLS: entry('/tools/' + t['slug'], 0.7, page_langs('/tools/' + t['slug'], t))
    for pth, pr in (('/proof', 0.6), ('/about', 0.4), ('/privacy', 0.3)): entry(pth, pr, page_langs(pth))
    out.append('</urlset>')
    return '\n'.join(out) + '\n'

if __name__ == '__main__':
    HOME_LANGS.update(l for l in LANGS if l == 'fr' and os.path.exists('fr.html') or l == 'ar' and os.path.exists('ar.html'))
    for lang in LANGS:
        LANG = lang
        pf = PFX[lang].strip('/') + '/' if lang != 'en' else ''
        pf_path = pf
        write(pf_path + 'tools/index.html', hub())
        for t in TOOLS:
            if has_lang(t, lang): write(f'{pf_path}tools/{t["slug"]}.html', tool_page(t))
        write(pf_path + 'about.html', simple_page('about', '/about'))
        write(pf_path + 'privacy.html', simple_page('privacy', '/privacy'))
        write(pf_path + 'proof.html', simple_page('proof', '/proof', extra_script='<script src="/assets/proof.js"></script>'))
        if lang == 'en': write('404.html', notfound())
    LANG = 'en'
    write('sitemap.xml', sitemap())
    print('built', len(TOOLS), 'English tool pages;', {l: sum(1 for t in TOOLS if has_lang(t, l)) for l in LANGS})
