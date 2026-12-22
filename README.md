# KITA QR

Clean, fast, print-ready QR code generator for KITA Edu. Supports both **Static** QR codes (Link, Wi-Fi, Phone, Email, Text) and **Dynamic** editable QR codes powered by Firebase Firestore and hosted on GitHub Pages.

## Features

- **Pure, uncluttered workspace** — unobstructed URL bar, subtle content tabs (`Link`, `Wi-Fi`, `Phone`, `Email`, `Text`), inline frame caption editing, and a floating bottom dock.
- **4 Studio Looks** — `KITA`, `Polaroid`, `Dark`, and `Minimal`, with optional center KITA logo overlay and automatic error correction level `H`.
- **ISO-safe scannability guard** — preserves a 4-module quiet zone on every side and warns on low-contrast or inverted color combinations.
- **Complete framed exports** — downloads `PNG · Print (2048px)`, `PNG · Web (1024px)`, crisp vector `SVG`, and clipboard copy with frames, captions, and logo included.
- **Dynamic QR links** — create editable short links, view scan counts, update destination URLs without reprinting, and back up/import links as JSON.
- **Hardened redirects** — lazy-loaded `#/r?id=...` route validates strictly `http://` and `https://` destinations and uses `window.location.replace()`.

## Development

```bash
npm install
npm run dev
```

## Testing, Lint & Build

```bash
npm test
npm run lint
npm run build
```

## Firebase Setup & Security Rules

The app works with optional `VITE_FIREBASE_*` variables (see [`.env.example`](.env.example)) and falls back to the existing `kitaedu-qrcode` project config.

To lock down your Firestore database:

1. Open **Firebase Console → Firestore Database → Rules**.
2. Paste the contents of [`firestore.rules`](firestore.rules).
3. Click **Publish**.

## Deploy to GitHub Pages

```bash
npm run deploy
```

> Note: Dynamic QR link editing stores the link's random edit secret in your browser (`localStorage`). Use **Links → Backup** to save a JSON copy if you need to manage links from another computer.
