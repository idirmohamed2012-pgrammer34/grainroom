#!/usr/bin/env python3
"""Generates the static SEO pages (tools hub, tool pages, about, privacy, 404) and sitemap.xml.
Run from the repo root: python3 scripts/build_pages.py"""
import json, html, os, datetime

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
BY = {t['slug']: t for t in TOOLS}
CATS = ['Optimise', 'Edit', 'Convert', 'PDF', 'Create', 'Privacy', 'Design']
CAT_DESC = {'Edit': 'Rotate, crop and filter photos', 'PDF': 'Merge, split and rotate PDF files', 'Optimise': 'Make images lighter and the right size', 'Convert': 'Switch between image formats and PDF', 'Create': 'Make collages, memes and watermarks', 'Privacy': 'Protect what you share', 'Design': 'Colour tools'}

GTM = '''<!-- Google Tag Manager -->
<script>(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','GTM-TQH8Z378');</script>
<!-- End Google Tag Manager -->
'''
GTM_NS = '''<!-- Google Tag Manager (noscript) -->
<noscript><iframe src="https://www.googletagmanager.com/ns.html?id=GTM-TQH8Z378" height="0" width="0" style="display:none;visibility:hidden"></iframe></noscript>
<!-- End Google Tag Manager (noscript) -->
'''

# ---- icon system: coloured tile + simple line glyph (original artwork) ----
COL = {'Optimise': '#2fb872', 'Edit': '#8b5cf6', 'Convert': '#f59e0b', 'PDF': '#ef5b3c', 'Create': '#3b82f6', 'Privacy': '#0ea5b7', 'Design': '#ec4899'}
G = {
 'compress': '<path d="M4 14h6v6M20 10h-6V4M14 10l7-7M3 21l7-7"/>',
 'convert': '<path d="M4 8h14l-3-3M20 16H6l3 3"/>',
 'resize': '<path d="M4 9V4h5M20 15v5h-5M4 4l6 6M20 20l-6-6"/>',
 'rotate': '<path d="M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7"/>',
 'crop': '<path d="M6 2v14a2 2 0 0 0 2 2h14M2 6h14a2 2 0 0 1 2 2v14"/>',
 'filters': '<path d="M4 6h8M17 6h3M4 12h3M12 12h8M4 18h10M19 18h1"/><circle cx="14.5" cy="6" r="2"/><circle cx="9.5" cy="12" r="2"/><circle cx="16.5" cy="18" r="2"/>',
 'watermark': '<path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z"/>',
 'shield': '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M8.5 12l2.5 2.5 5-5"/>',
 'hide': '<path d="M3 3l18 18M10.6 6.1A9.8 9.8 0 0 1 12 6c5 0 8.5 4 9.5 6a14 14 0 0 1-3 3.6M6.5 7.6C4.6 9 3.3 10.8 2.5 12c1 2 4.5 6 9.5 6 1.4 0 2.7-.3 3.8-.8M9.9 9.9a3 3 0 0 0 4.2 4.2"/>',
 'grid': '<path d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z"/>',
 'smile': '<circle cx="12" cy="12" r="9"/><path d="M8.5 14.5s1.3 2 3.5 2 3.5-2 3.5-2M9 9.5h.01M15 9.5h.01"/>',
 'dropper': '<path d="M15 4l5 5-3 3-5-5zM12 7l-8 8v5h5l8-8"/>',
 'file': '<path d="M7 3h8l4 4v14H7zM15 3v4h4M10 13h6M10 17h6"/>',
 'layers': '<path d="M12 3l9 5-9 5-9-5zM3 13l9 5 9-5"/>',
 'scissors': '<circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M8.6 7.6L20 18M8.6 16.4L20 6"/>',
 'trash': '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6"/>',
 'hash': '<path d="M9 4L7 20M17 4l-2 16M4 9h16M3 15h16"/>',
 'image': '<path d="M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4"/><circle cx="15" cy="9" r="1"/>',
 'star': '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>',
 'code': '<path d="M8 8l-5 4 5 4M16 8l5 4-5 4M14 5l-4 14"/>',
 'qr': '<path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2v2h-2zM18 14h2v2M14 18h2v2h4v-4"/>',
 'window': '<path d="M3 5h18v14H3zM3 9h18M6 7h.01M9 7h.01"/>',
 'id': '<path d="M3 6h18v12H3z"/><circle cx="8" cy="11" r="2"/><path d="M5.5 16c.5-1.5 1.7-2 2.5-2s2 .5 2.5 2M13 10h5M13 14h4"/>',
 'circle': '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/>',
 'frame': '<path d="M3 3h18v18H3zM7 7h10v10H7z"/>',
 'pixel': '<path d="M4 4h5v5H4zM15 4h5v5h-5zM9.5 9.5h5v5h-5zM4 15h5v5H4zM15 15h5v5h-5z"/>',
 'split': '<path d="M3 3h18v18H3zM12 3v18M3 12h18"/>',
 'film': '<path d="M3 5h18v14H3zM7 5v14M17 5v14M3 9h4M3 15h4M17 9h4M17 15h4"/>',
 'palette': '<path d="M12 3a9 9 0 1 0 0 18c1.5 0 2-1 1.5-2s0-2 1.5-2h2a3 3 0 0 0 3-3c0-6-4-11-8-11z"/><path d="M7.5 11h.01M10 7.5h.01M14.5 7.5h.01"/>',
 'placeholder': '<path d="M3 5h18v14H3zM3 5l18 14M21 5L3 19"/>',
}
SLUG_GLYPH = {'compress': 'compress', 'resize': 'resize', 'rotate': 'rotate', 'crop-image': 'crop', 'photo-filters': 'filters', 'watermark': 'watermark',
  'remove-exif': 'shield', 'blur-image': 'hide', 'collage': 'grid', 'meme': 'smile', 'color-picker': 'dropper', 'image-to-pdf': 'file', 'merge-pdf': 'layers',
  'split-pdf': 'scissors', 'rotate-pdf': 'rotate', 'delete-pdf-pages': 'trash', 'pdf-page-numbers': 'hash', 'pdf-to-jpg': 'image', 'favicon': 'star',
  'image-to-base64': 'code', 'qr-code': 'qr', 'screenshot-frame': 'window', 'id-photo': 'id', 'passport-photo-morocco': 'id', 'passport-photo-france': 'id', 'us-passport-photo-maker': 'id', 'circle-crop': 'circle', 'add-border': 'frame', 'pixel-art': 'pixel',
  'split-image': 'split', 'gif-maker': 'film', 'gradient-generator': 'palette', 'placeholder-image': 'placeholder'}
def icon(t, size=44):
    g = G[SLUG_GLYPH.get(t['slug'], 'convert')]
    return (f'<span class="ti" style="--c:{COL[t["cat"]]};--s:{size}px" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="1.8" '
            f'stroke-linecap="round" stroke-linejoin="round">{g}</svg></span>')
CHEV = '<svg class="chev" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>'

FONTS = '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;700&family=Playfair+Display:wght@700&display=swap">'

def jl(o): return '<script type="application/ld+json">' + json.dumps(o, ensure_ascii=False) + '</script>'

def head(title, desc, path, ld=(), robots=None):
    url = SITE + path
    return f'''<!DOCTYPE html>
<html lang="en">
<head>
{GTM}<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{E(title)}</title>
<meta name="description" content="{E(desc)}">
<link rel="canonical" href="{url}">
{f'<meta name="robots" content="{robots}">' if robots else ''}
<meta name="theme-color" content="#0f0e0c">
<link rel="manifest" href="/manifest.webmanifest">
<link rel="icon" href="/icon-192.png">
<meta property="og:type" content="website"><meta property="og:site_name" content="Grainroom App">
<meta property="og:title" content="{E(title)}"><meta property="og:description" content="{E(desc)}">
<meta property="og:url" content="{url}"><meta property="og:image" content="{SITE}/og.png">
<meta name="twitter:card" content="summary_large_image">
{FONTS}
<link rel="stylesheet" href="/assets/site.css">
<link rel="stylesheet" href="/assets/fx.css">
{''.join(jl(x) for x in ld)}
</head>
<body>
{GTM_NS}'''

def mega(cats, cls=''):
    cols = ''
    for c in cats:
        items = ''.join(f'<a href="/tools/{t["slug"]}">{icon(t, 28)}<span>{E(t["name"])}</span></a>' for t in TOOLS if t['cat'] == c and not t.get('variant'))
        big = ' wide' if sum(1 for t in TOOLS if t['cat'] == c and not t.get('variant')) > 10 and len(cats) > 1 else ''
        cols += f'<div class="mcol{big}"><h4>{c}</h4><div class="mitems">{items}</div></div>'
    return f'<div class="mega {cls}" hidden>{cols}</div>'

def build_header():
    return f'''<header class="site"><div class="wrap">
<a class="logo" href="/">Grain<span>room</span></a>
<nav class="main" aria-label="Main">
<a class="hide-md" href="/tools/merge-pdf">Merge PDF</a><a class="hide-md" href="/tools/split-pdf">Split PDF</a><a class="hide-md" href="/tools/compress">Compress</a>
<div class="dd"><button type="button" class="ddb" aria-expanded="false">Convert {CHEV}</button>{mega(['Convert'], 'mega-sm')}</div>
<div class="dd"><button type="button" class="ddb" aria-expanded="false">All tools {CHEV}</button>{mega(CATS)}</div>
<a class="hide-sm" href="/editor">Editor</a><a class="btn sm" href="/editor">Open Editor →</a>
</nav>
</div></header>
'''
HEADER = build_header()

def footer():
    cols = ''
    for c in CATS:
        items = ''.join(f'<li><a href="/tools/{t["slug"]}">{E(t["name"])}</a></li>' for t in TOOLS if t['cat'] == c and not t.get('variant'))
        cols += f'<div><h4>{c}</h4><ul>{items}</ul></div>'
    return f'''<footer class="site"><div class="wrap"><div class="cols">
<div><h4>Grainroom App</h4><ul><li><a href="/editor">Free online photo editor</a></li><li><a href="/tools">All tools</a></li><li><a href="/about">About</a></li><li><a href="/privacy">Privacy</a></li><li><a href="/fr">Français</a></li><li><a href="{ISSUES}" rel="noopener">Feedback</a></li></ul></div>
{cols}
</div>
<p style="margin-top:22px">Grainroom App is a web app that runs in your browser. It is separate from the Grainroom Photo Studio mobile app. © {datetime.date.today().year} Grainroom.</p>
</div></footer>
<script defer src="/_vercel/insights/script.js"></script>
<script defer src="/assets/fx.js"></script>
<script defer src="/assets/nav.js"></script>
<script>if('serviceWorker' in navigator)addEventListener('load',()=>navigator.serviceWorker.register('/sw.js').catch(()=>{{}}))</script>
</body></html>
'''

def crumbs(items):
    h = ' <span>›</span> '.join(f'<a href="{u}">{E(n)}</a>' if u else E(n) for n, u in items)
    return f'<div class="crumbs">{h}</div>'

def crumb_ld(items):
    return {"@context": "https://schema.org", "@type": "BreadcrumbList", "itemListElement": [
        {"@type": "ListItem", "position": i + 1, "name": n, **({"item": SITE + u} if u else {})} for i, (n, u) in enumerate(items)]}

def tool_page(t):
    path = '/tools/' + t['slug']
    cr = [('Home', '/'), ('Tools', '/tools'), (t['name'], None)]
    ld = [
        {"@context": "https://schema.org", "@type": "WebApplication", "name": t['name'] + ' — Grainroom', "url": SITE + path,
         "applicationCategory": "MultimediaApplication", "operatingSystem": "All", "browserRequirements": "Requires HTML5 support",
         "description": t['desc'], "offers": {"@type": "Offer", "price": "0", "priceCurrency": "USD"}},
        {"@context": "https://schema.org", "@type": "FAQPage", "mainEntity": [
            {"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": a}} for q, a in t['faqs']]},
        crumb_ld(cr)]
    steps = ''.join(f'<li>{E(s)}</li>' for s in t['steps'])
    faqs = ''.join(f'<details><summary>{E(q)}</summary><p>{E(a)}</p></details>' for q, a in t['faqs'])
    rel = ''.join(f'<a class="card" href="/tools/{r}">{icon(BY[r], 44)}<h3>{E(BY[r]["name"])}</h3><p>{E(BY[r]["lead"][:90].rsplit(" ", 1)[0])}…</p></a>' for r in t['related'])
    badges = ''.join(f'<span class="badge"><b>✓</b> {E(b)}</span>' for b in t['badges'])
    return (head(t['title'], t['desc'], path, ld) + HEADER + f'''<main class="wrap">
{crumbs(cr)}
<div class="hero herorow">{icon(t, 68)}<div><h1>{E(t['h1'])}</h1><p class="lead">{E(t['lead'])}</p><div class="badges">{badges}</div></div></div>
<div class="toolbox" id="tool" data-tool="{t.get('tool', t['slug'])}"{(' data-preset="' + t['preset'] + '"') if t.get('preset') else ''}><noscript><p>This tool needs JavaScript. Nothing is uploaded: it all runs in your browser.</p></noscript></div>
<section class="block prose"><h2>How to use it</h2><ol class="steps">{steps}</ol></section>
<section class="block"><h2>Frequently asked questions</h2>{faqs}</section>
<section class="block"><h2>More free tools</h2><div class="grid">{rel}</div>
<p class="prose" style="margin-top:16px">Need more than a quick fix? Open the <a href="/editor">Grainroom online photo editor</a> for layers, masks, retouching and film looks, free in your browser.</p></section>
</main>
<script src="/assets/tools.js"></script>
''' + footer())

def hub():
    cr = [('Home', '/'), ('Tools', None)]
    ld = [{"@context": "https://schema.org", "@type": "CollectionPage", "name": "Free online image and PDF tools", "url": SITE + '/tools',
           "description": "Free image and PDF tools that run in your browser: compress, convert, resize, merge, split, watermark, remove EXIF, collage, meme, QR code and more.",
           "mainEntity": {"@type": "ItemList", "itemListElement": [{"@type": "ListItem", "position": i + 1, "url": SITE + '/tools/' + t['slug'], "name": t['name']} for i, t in enumerate(TOOLS)]}},
          crumb_ld(cr)]
    chips = '<button type="button" class="chip on" data-f="all">All</button>' + ''.join(f'<button type="button" class="chip" data-f="{c}">{c}</button>' for c in CATS)
    cards = ''.join(f'<a class="tcard" href="/tools/{t["slug"]}" data-cat="{t["cat"]}">{icon(t, 56)}<h3>{E(t["name"])}</h3><p>{E(t["lead"].split(". ")[0].rstrip("."))}.</p></a>' for t in TOOLS if not t.get('variant'))
    return (head('Free Online Image & PDF Tools — Compress, Convert, Merge | Grainroom', 'Every tool to work with images and PDFs, free and in your browser: compress, convert, resize, merge, split, watermark, remove EXIF, collage, QR code and more. No upload, no signup.', '/tools', ld) + HEADER + f'''<main class="wrap">
<div class="hero" style="text-align:center;padding-top:34px"><h1>Every tool to work with images and PDFs</h1><p class="lead" style="margin:0 auto">Free, fast and private. Everything runs in your browser: no upload, no signup, no limits. <span lang="fr">En ligne, dans le navigateur, sans téléchargement.</span></p></div>
<div class="searchrow"><input id="q" type="search" placeholder="Search {sum(1 for t in TOOLS if not t.get('variant'))} tools (compress, pdf, gif, qr…)" aria-label="Search tools"></div>
<div class="chips" role="tablist" aria-label="Categories">{chips}</div>
<div class="tgrid2" id="all">{cards}</div>
<p id="none" class="stat" style="display:none;color:var(--muted);margin-top:24px;text-align:center">No tool matches your search.</p>
<a class="tcard wide" href="/editor">{'<span class="ti" style="--c:#ff6b3d;--s:56px" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4"/><circle cx="15" cy="9" r="1"/></svg></span>'}<div><h3>Grainroom Photo Editor</h3><p>Need more than a quick fix? Layers, masks, selections, retouching and film looks, free in your browser.</p></div></a>
</main>
<script>(function(){{var q=document.getElementById('q'),n=document.getElementById('none'),cur='all';function run(){{var v=q.value.trim().toLowerCase(),shown=0;document.querySelectorAll('#all .tcard').forEach(function(c){{var m=(cur==='all'||c.dataset.cat===cur)&&(!v||c.textContent.toLowerCase().indexOf(v)>-1||(c.getAttribute('href')||'').indexOf(v)>-1);c.style.display=m?'':'none';if(m)shown++}});n.style.display=shown?'none':''}}q.addEventListener('input',run);document.querySelectorAll('.chip').forEach(function(b){{b.addEventListener('click',function(){{cur=b.dataset.f;document.querySelectorAll('.chip').forEach(function(x){{x.classList.toggle('on',x===b)}});run()}})}})}})();</script>
''' + footer())

def about():
    cr = [('Home', '/'), ('About', None)]
    ld = [{"@context": "https://schema.org", "@type": "AboutPage", "name": "About Grainroom App", "url": SITE + '/about'}, crumb_ld(cr)]
    return (head('About Grainroom App — Free Online Photo Editor & Web Studio', 'About Grainroom App: a free, private photo editor and set of image tools that run entirely in your web browser. Learn how it works and how it differs from the Photo Studio mobile app.', '/about', ld) + HEADER + f'''<main class="wrap prose">
{crumbs(cr)}
<div class="hero"><h1>About Grainroom App</h1><p class="lead">A free photo editor and image toolkit that lives in your browser.</p></div>
<section class="block"><h2>What it is</h2>
<p>Grainroom App is a web app: open the page and start editing. There is nothing to install and no account to create. The <a href="/editor">editor</a> offers layers, masks, selections, free transform, retouching, film looks, text and stickers. The <a href="/tools">tools</a> handle quick jobs such as compressing, converting and resizing.</p></section>
<section class="block"><h2>Web app vs. mobile app</h2>
<p><strong>Grainroom App</strong> (this site, grainroomapp.vercel.app) runs in your browser on any device with a modern browser. <strong>Grainroom Photo Studio</strong> is a separate mobile app. They are different products with different features.</p></section>
<section class="block"><h2>How it works</h2>
<p>Everything is processed by your browser using the canvas and standard web APIs. Your photos are not uploaded to a server. After the first visit the editor and tools are cached so they keep working offline. Details are on the <a href="/privacy">privacy page</a>.</p></section>
<section class="block"><h2>Feedback</h2>
<p>Found a bug or want a tool added? Open an issue on <a href="{ISSUES}" rel="noopener">GitHub</a>.</p></section>
</main>
''' + footer())

def privacy():
    cr = [('Home', '/'), ('Privacy', None)]
    ld = [crumb_ld(cr)]
    return (head('Privacy — Grainroom App', 'How Grainroom App handles your photos and data: files are processed locally in your browser and are not uploaded. Details on local storage, analytics and fonts.', '/privacy', ld) + HEADER + f'''<main class="wrap prose">
{crumbs(cr)}
<div class="hero"><h1>Privacy</h1><p class="lead">Short version: your photos stay on your device.</p></div>
<section class="block"><h2>Your images</h2>
<p>The editor and every tool process images locally in your browser. Images are not sent to our servers. We cannot see them.</p></section>
<section class="block"><h2>Data stored on your device</h2>
<p>To make the editor convenient it saves some things in your browser: an autosave of your current project (IndexedDB), small preferences (local storage) and a cache of the site files so it works offline (service worker). This data never leaves your device. You can clear it from your browser settings at any time.</p></section>
<section class="block"><h2>Analytics and third parties</h2>
<ul><li>We use Vercel Web Analytics to count page views. It is designed to be privacy-friendly and does not use cookies.</li>
<li>We use Google Tag Manager and Google Analytics to understand which pages and tools are used. They load on every visit, may set cookies (such as _ga) and send anonymised usage data to Google. Your photos and files are never part of this data.</li>
<li>Fonts are loaded from Google Fonts, which means your browser contacts Google to download them.</li>
<li>The site is hosted on Vercel, which processes standard server logs such as IP address to deliver pages.</li></ul></section>
<section class="block"><h2>Contact</h2><p>Questions? Open an issue on <a href="{ISSUES}" rel="noopener">GitHub</a>.</p></section>
<p class="stat" style="color:var(--muted)">Last updated {TODAY}.</p>
</main>
''' + footer())

def notfound():
    return (head('Page not found — Grainroom App', 'This page does not exist. Try the free online photo editor or the image tools.', '/404', robots='noindex') + HEADER + '''<main class="wrap"><div class="hero" style="padding:70px 0"><h1>Page not found</h1><p class="lead">That page does not exist. Try the <a href="/editor">photo editor</a> or the <a href="/tools">free image tools</a>.</p></div></main>
''' + footer())

def write(path, content):
    os.makedirs(os.path.dirname(path) or '.', exist_ok=True)
    open(path, 'w', encoding='utf-8').write(content)

def sitemap():
    urls = [('/', 1.0, True), ('/fr', 0.9, True), ('/editor', 0.9, False), ('/tools', 0.8, False)] + [('/tools/' + t['slug'], 0.7, False) for t in TOOLS] + [('/about', 0.4, False), ('/privacy', 0.3, False)]
    out = ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">']
    for p, pr, alt in urls:
        u = SITE + (p if p != '/' else '/')
        out.append(f'<url><loc>{u}</loc><lastmod>{TODAY}</lastmod><priority>{pr}</priority>')
        if alt:
            out.append(f'<xhtml:link rel="alternate" hreflang="en" href="{SITE}/"/><xhtml:link rel="alternate" hreflang="fr" href="{SITE}/fr"/>')
        out.append('</url>')
    out.append('</urlset>')
    return '\n'.join(out) + '\n'

if __name__ == '__main__':
    write('tools/index.html', hub())
    for t in TOOLS: write(f'tools/{t["slug"]}.html', tool_page(t))
    write('about.html', about()); write('privacy.html', privacy()); write('404.html', notfound())
    write('sitemap.xml', sitemap())
    print('built', len(TOOLS), 'tool pages')
