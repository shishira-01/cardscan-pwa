# CardScan — AI Business Card Reader (PWA)

Scan a business card with the phone camera (or upload/paste/drag an image). Google Gemini extracts the
contact details, you review them, and the contact is saved to the on-device history.

## Features
- Take a photo or upload a card (front, plus an optional back side)
- AI extraction with Gemini: name, title, department, company, multiple phones (typed), emails, website, LinkedIn, address
- Review & edit screen, with a warning when the contact may already be saved
- Contact history: search, sort, favorites, tags, "where we met" and notes
- One-tap Call / WhatsApp / Email / Website / Map
- Save to phone contacts (.vcf), share, export everything to CSV (Excel) or vCard
- Installable PWA (Android/desktop Chrome, iOS Safari); the app shell works offline
- Gemini key and contacts stay on the device (localStorage + IndexedDB). No backend.

## Run locally
```bash
cd business-card-reader
python3 -m http.server 5181
# open http://localhost:5181
```
Camera and install need **HTTPS** on a phone. localhost counts as secure on a laptop only.

## Deploy (any static host)
These are plain static files with no build step. Upload the folder to GitHub Pages, Netlify, Vercel or Cloudflare Pages.
Then open the HTTPS URL on the phone → Chrome menu → **Install app** (iPhone: Safari → Share → **Add to Home Screen**).

## Setup in the app
Settings → paste a Gemini API key (from https://aistudio.google.com/apikey) → **Save & test connection**.
The model list is loaded from your key. *Gemini 2.5 Flash* is the default, chosen for speed.

## Demo script (≈3 min)
1. Open the installed app → show the home screen and the empty state.
2. **Take photo** of a real card (or use `demo/sample-card.jpg`) → **Extract details with AI**.
3. Review screen: show the structured fields and the AI timing badge; add "Where did you meet?" and tags → **Save contact**.
4. Contact page: show Call / WhatsApp / Email / Map, then **Save to phone contacts**.
5. Contacts tab: search by company, star a favorite, **Export CSV**.
6. Scan the same card again to show the duplicate warning.

## Files
`index.html` shell · `styles.css` design system · `app.js` all logic · `sw.js` offline cache ·
`manifest.webmanifest` + `icons/` PWA install · `demo/sample-card.jpg` fictional card for rehearsal.
To rebrand, change "CardScan" in index.html, manifest and app.js, and replace the icons.
