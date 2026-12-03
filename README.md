# CardScan — Business Card Scanner (PWA)

Installable web app: scan a business card, AI extracts the contact, and you manage the lead and follow-ups.
Plain HTML/CSS/JS with no build step and no backend. Live: https://shishira-01.github.io/cardscan-pwa/

## Features
- **In-app camera** with a card-shaped guide frame, auto-crop and flashlight (falls back to the device camera or an upload)
- **AI extraction**: name, title, department, company, typed phone numbers, emails, website, LinkedIn, address. Fields the AI is unsure of are highlighted.
- **Batch scan**: pick up to 25 card photos, all are processed and flagged "Needs Review"
- **Review & edit**, duplicate detection with **Merge Into Existing**
- **Lead pipeline**: New → Contacted → Qualified → Won / Lost, plus a home-screen pipeline chart
- **Follow-up reminders**: presets or a custom date, a Follow-ups tab (Overdue / Today / Upcoming), app-icon badge, **Add to Calendar** (.ics)
- **AI follow-up message**: email / WhatsApp / LinkedIn in friendly / formal / brief tone, signed with your details
- Quick actions: Call, WhatsApp, Email, Website, Map. Also Save to Phone Contacts (.vcf), Share, **QR code** share
- Search, filters (status, favorites, needs review), sort, tags, "where we met"
- Export CSV (Excel) / vCard, **Backup & Restore** (JSON), undo on delete
- Light & dark mode, offline app shell, installable on Android / iOS / desktop

## Design
- Palette: "CRM & Client Management" from the *ui-ux-pro-max* skill (trust blue `#2563EB`, deal green, slate/navy)
- Type: Plus Jakarta Sans (self-hosted). Icons: Phosphor (MIT), bundled in `icons.js`
- Checked against Vercel's *Web Interface Guidelines*: focus-visible rings, labelled controls, aria-live toasts,
  44px+ touch targets, reduced motion, safe areas, `Intl` dates and numbers

## Setup (admin note, not shown in the UI)
The AI engine is Google Gemini. Create a key at https://aistudio.google.com/apikey, then in the app go to
**Settings → AI Engine**, paste it and tap **Save & Test Connection**. "Recognition Quality" maps to
Flash-Lite / Flash / Pro (auto-resolved from the models your key can access).

## Run locally
```bash
python3 -m http.server 5181   # open http://localhost:5181
```
The phone camera and install need HTTPS. Use the GitHub Pages URL on phones.

## Demo script (~4 min)
1. Home: greeting, KPIs, pipeline. Tap the blue **Scan** button and frame a card, then shutter. Extraction runs automatically.
2. Review: amber fields are low-confidence. Set **Follow-up: Tomorrow**, add "Where did you meet?" and tags, then **Save Contact**.
3. Contact page: change status to *Qualified*, tap **Write Follow-up Message** → Generate → Open in Mail / WhatsApp.
4. **QR Code**: the client scans it with their own phone to save the contact. Then **Save to Phone Contacts**.
5. Home → **Batch**: pick 3–4 card photos and show them processing, then **Review Contacts**.
6. **Follow-ups** tab, Contacts search and filters, **Export CSV**.
7. Scan the same card again to show the duplicate warning → **Merge Into Existing**.

## Files
`index.html` · `styles.css` · `app.js` · `icons.js` (Phosphor) · `vendor/qrcode.js` (MIT) · `fonts/` ·
`sw.js` · `manifest.webmanifest` · `icons/` · `demo/sample-card.jpg` (fictional card for rehearsal)
