# Grainroom for Android (100% offline)

The Android app is the same static site wrapped with [Capacitor](https://capacitorjs.com). Every page, tool,
script and font is bundled inside the APK. The app declares **no Android permissions, not even INTERNET**,
so it cannot send anything anywhere.

## Get the APK
1. GitHub, **Actions > Android APK > Run workflow**.
2. Download `grainroom-debug-apk` from the run, unzip, install `app-debug.apk` (allow "install unknown apps").

## Build locally
Needs Node 20+, JDK 21 and the Android SDK (or Android Studio).

```bash
npm install
npm run android:apk        # APK in android/app/build/outputs/apk/debug/
npm run android:open       # or open the project in Android Studio
```

`npm run build:www` regenerates `www/` from the site (strips analytics and the service worker, uses local
fonts, rewrites clean URLs like `/editor` to `/editor.html`). Run `npm run android:sync` after every change to the site.

## Exports
Android WebView cannot save `<a download>` files, so `assets/native-bridge.js` writes exports to the app cache
and opens the Android share sheet ("Save to Files", Drive, WhatsApp...).
