# Curvv.ev Daily Driver PWA (v1)

Offline-first Progressive Web App tailored for the **Tata Curvv.ev Empowered X 55 (55 kWh LFP)**, designed for iPhone Home Screen installation via GitHub Pages.

## Files
- `index.html` — App shell & iOS standalone PWA meta tags
- `styles.css` — Dark automotive cockpit UI with iOS safe-area support
- `app.js` — Local-first charge logger, 4:1 warranty counter, TGSPDCL 200-unit cliff meter, calculators, Gemini Markdown export, and offline manual reference
- `manifest.json` — PWA manifest (relative paths for GitHub Pages)
- `sw.js` — Offline cache-first Service Worker
- `icons/` — 180×180 (iOS), 192×192, and 512×512 PNG app icons

## Deploy on GitHub Pages
1. Create a public GitHub repository (e.g., `curvv-ev-app`).
2. Upload all files from this folder to the root of the `main` branch.
3. Go to **Settings → Pages → Build and deployment → Source: Deploy from a branch → `main` / `/ (root)` → Save**.
4. Open `https://<your-username>.github.io/<repo-name>/` in **Safari on iPhone**, tap **Share → Add to Home Screen**.
