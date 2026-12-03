/* CardScan — AI Business Card Reader (vanilla JS PWA, no build step) */
'use strict';

const APP_VERSION = '1.0.0';
const API_BASE = 'https://generativelanguage.googleapis.com/v1beta';
const DEFAULT_MODEL = 'gemini-2.5-flash';
const FALLBACK_MODELS = [
  { id: 'gemini-2.5-flash', name: 'Gemini 2.5 Flash' },
  { id: 'gemini-2.5-flash-lite', name: 'Gemini 2.5 Flash-Lite' },
  { id: 'gemini-2.5-pro', name: 'Gemini 2.5 Pro' },
  { id: 'gemini-flash-latest', name: 'Gemini Flash (latest)' },
];

/* ---------------- Icons (Lucide, MIT) ---------------- */
const I = {
  camera: '<path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"/><circle cx="12" cy="13" r="3"/>',
  upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" x2="12" y1="3" y2="15"/>',
  scan: '<path d="M3 7V5a2 2 0 0 1 2-2h2"/><path d="M17 3h2a2 2 0 0 1 2 2v2"/><path d="M21 17v2a2 2 0 0 1-2 2h-2"/><path d="M7 21H5a2 2 0 0 1-2-2v-2"/><line x1="7" x2="17" y1="12" y2="12"/>',
  users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
  settings: '<line x1="4" x2="4" y1="21" y2="14"/><line x1="4" x2="4" y1="10" y2="3"/><line x1="12" x2="12" y1="21" y2="12"/><line x1="12" x2="12" y1="8" y2="3"/><line x1="20" x2="20" y1="21" y2="16"/><line x1="20" x2="20" y1="12" y2="3"/><line x1="2" x2="6" y1="14" y2="14"/><line x1="10" x2="14" y1="8" y2="8"/><line x1="18" x2="22" y1="16" y2="16"/>',
  phone: '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/>',
  mail: '<rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>',
  globe: '<circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/>',
  pin: '<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/>',
  building: '<rect width="16" height="20" x="4" y="2" rx="2"/><path d="M9 22v-4h6v4"/><path d="M8 6h.01M16 6h.01M12 6h.01M12 10h.01M12 14h.01M16 10h.01M16 14h.01M8 10h.01M8 14h.01"/>',
  briefcase: '<rect width="20" height="14" x="2" y="7" rx="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/>',
  user: '<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
  linkedin: '<path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z"/><rect width="4" height="12" x="2" y="9"/><circle cx="4" cy="4" r="2"/>',
  message: '<path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/>',
  back: '<path d="m15 18-6-6 6-6"/>',
  chevron: '<path d="m9 18 6-6-6-6"/>',
  search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
  plus: '<path d="M5 12h14"/><path d="M12 5v14"/>',
  x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
  trash: '<path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/>',
  edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
  share: '<path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><polyline points="16 6 12 2 8 6"/><line x1="12" x2="12" y1="2" y2="15"/>',
  userPlus: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><line x1="19" x2="19" y1="8" y2="14"/><line x1="22" x2="16" y1="11" y2="11"/>',
  download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/>',
  key: '<circle cx="7.5" cy="15.5" r="5.5"/><path d="m21 2-9.6 9.6"/><path d="m15.5 7.5 3 3L22 7l-3-3"/>',
  eye: '<path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/>',
  eyeOff: '<path d="M9.88 9.88a3 3 0 1 0 4.24 4.24"/><path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68"/><path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61"/><line x1="2" x2="22" y1="2" y2="22"/>',
  sparkles: '<path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3Z"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  checkCircle: '<path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><path d="m9 11 3 3L22 4"/>',
  alert: '<circle cx="12" cy="12" r="10"/><line x1="12" x2="12" y1="8" y2="12"/><line x1="12" x2="12.01" y1="16" y2="16"/>',
  shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10"/>',
  smartphone: '<rect width="14" height="20" x="5" y="2" rx="2" ry="2"/><path d="M12 18h.01"/>',
  refresh: '<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/>',
  image: '<rect width="18" height="18" x="3" y="3" rx="2" ry="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/>',
  file: '<path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/><polyline points="14 2 14 8 20 8"/><line x1="16" x2="8" y1="13" y2="13"/><line x1="16" x2="8" y1="17" y2="17"/>',
  tag: '<path d="M12 2H2v10l9.29 9.29c.94.94 2.48.94 3.42 0l6.58-6.58c.94-.94.94-2.48 0-3.42L12 2Z"/><path d="M7 7h.01"/>',
  calendar: '<rect width="18" height="18" x="3" y="4" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
  star: '<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>',
  copy: '<rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>',
  wifiOff: '<path d="M12 20h.01"/><path d="M8.5 16.43a5 5 0 0 1 7 0"/><path d="M2 8.82a15 15 0 0 1 4.17-2.65"/><path d="M10.66 5c4.01-.36 8.14.9 11.34 3.76"/><path d="M16.85 11.25a10 10 0 0 1 2.22 1.68"/><path d="M5 13a10 10 0 0 1 5.24-2.76"/><line x1="2" x2="22" y1="2" y2="22"/>',
  cpu: '<rect width="16" height="16" x="4" y="4" rx="2"/><rect width="6" height="6" x="9" y="9" rx="1"/><path d="M15 2v2M15 20v2M2 15h2M2 9h2M20 15h2M20 9h2M9 2v2M9 20v2"/>',
  clock: '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
};
const icon = (n, cls = '') => `<svg class="i ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${I[n] || ''}</svg>`;
const iconFill = (n, cls = '') => `<svg class="i ${cls}" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true">${I[n] || ''}</svg>`;

/* ---------------- Helpers ---------------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const clean = (s) => String(s ?? '').replace(/\s+/g, ' ').trim();

function initials(name) {
  const parts = clean(name).split(' ').filter((p) => /[\p{L}\p{N}]/u.test(p));
  if (!parts.length) return '?';
  return ((parts[0][0] || '') + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase();
}
function avatarStyle(seed) {
  let h = 0;
  for (const ch of String(seed || '')) h = (h * 31 + ch.codePointAt(0)) % 360;
  return `background:linear-gradient(135deg,hsl(${h} 70% 55%),hsl(${(h + 40) % 360} 70% 45%))`;
}
function relTime(ts) {
  const diff = (ts - Date.now()) / 1000;
  const rtf = new Intl.RelativeTimeFormat(undefined, { numeric: 'auto' });
  const abs = Math.abs(diff);
  if (abs < 60) return 'just now';
  if (abs < 3600) return rtf.format(Math.round(diff / 60), 'minute');
  if (abs < 86400) return rtf.format(Math.round(diff / 3600), 'hour');
  if (abs < 86400 * 7) return rtf.format(Math.round(diff / 86400), 'day');
  return new Date(ts).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
}
const fullDate = (ts) => new Date(ts).toLocaleString(undefined, { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' });
function highlight(text, q) {
  const t = esc(text);
  if (!q) return t;
  const re = new RegExp(`(${q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/&/g, '&amp;')})`, 'ig');
  return t.replace(re, '<mark>$1</mark>');
}
const displayName = (c) => c.fullName || c.company || c.emails?.[0] || 'Unnamed contact';

/* ---------------- Settings ---------------- */
function guessCountryCode() {
  const region = (navigator.language || '').split('-')[1] || '';
  return ({ IN: '91', US: '1', CA: '1', GB: '44', AE: '971', SG: '65', AU: '61', DE: '49', FR: '33', SA: '966', NZ: '64', ZA: '27', MY: '60', JP: '81' })[region.toUpperCase()] || '';
}
const settings = {
  get apiKey() { return localStorage.getItem('cs.apiKey') || ''; },
  set apiKey(v) { v ? localStorage.setItem('cs.apiKey', v) : localStorage.removeItem('cs.apiKey'); },
  get model() { return localStorage.getItem('cs.model') || DEFAULT_MODEL; },
  set model(v) { localStorage.setItem('cs.model', v); },
  get models() { try { const m = JSON.parse(localStorage.getItem('cs.models') || '[]'); return m.length ? m : FALLBACK_MODELS; } catch { return FALLBACK_MODELS; } },
  set models(v) { localStorage.setItem('cs.models', JSON.stringify(v)); },
  get countryCode() { return localStorage.getItem('cs.cc') ?? guessCountryCode(); },
  set countryCode(v) { localStorage.setItem('cs.cc', String(v).replace(/\D/g, '')); },
};

/* ---------------- IndexedDB ---------------- */
const db = (() => {
  let p;
  const open = () => (p ||= new Promise((res, rej) => {
    const r = indexedDB.open('cardscan', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('cards', { keyPath: 'id' });
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  }));
  const run = async (mode, fn) => {
    const d = await open();
    return new Promise((res, rej) => {
      const t = d.transaction('cards', mode);
      const req = fn(t.objectStore('cards'));
      t.oncomplete = () => res(req?.result);
      t.onerror = () => rej(t.error);
      t.onabort = () => rej(t.error || new Error('Storage transaction aborted'));
    });
  };
  return {
    all: () => run('readonly', (s) => s.getAll()),
    put: (c) => run('readwrite', (s) => s.put(c)),
    del: (id) => run('readwrite', (s) => s.delete(id)),
    clear: () => run('readwrite', (s) => s.clear()),
  };
})();

/* ---------------- State ---------------- */
const state = {
  cards: [],
  capture: { front: null, back: null },
  captureTarget: 'front',
  draft: null,          // card being reviewed / edited
  query: '',
  sort: 'newest',
  filter: 'all',
  installPrompt: null,
  abort: null,
};
const getCard = (id) => state.cards.find((c) => c.id === id);

/* ---------------- Image processing ---------------- */
function loadImage(file) {
  return new Promise((res, rej) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => { res(img); URL.revokeObjectURL(url); };
    img.onerror = () => { rej(new Error('Could not read that image. Please use a JPG or PNG photo.')); URL.revokeObjectURL(url); };
    img.src = url;
  });
}
function toJpeg(img, max, quality) {
  const scale = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
  const w = Math.round(img.naturalWidth * scale), h = Math.round(img.naturalHeight * scale);
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, w, h);
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, w, h);
  return c.toDataURL('image/jpeg', quality);
}
async function processFile(file) {
  if (file.type && !file.type.startsWith('image/')) throw new Error('Please choose an image file.');
  const img = await loadImage(file);
  return { full: toJpeg(img, 1600, 0.88), thumb: toJpeg(img, 480, 0.8) };
}

/* ---------------- Gemini ---------------- */
const PROMPT = `You are an expert business-card data extraction engine.
Extract the contact information printed on the business card image(s). The first image is the FRONT; a second image, if present, is the BACK of the same card.

Rules:
- Only return information actually visible on the card. Never invent or guess values. Use "" (or []) when a field is absent.
- fullName: the person's name as printed (proper case if the card uses ALL CAPS). Also split into firstName / lastName.
- jobTitle: designation (e.g. "Senior Sales Manager"). department: only if printed separately.
- company: organisation name; prefer the full legal/brand name shown.
- emails: all email addresses, lowercase.
- phones: every number with a type of "mobile", "work", "fax", "home" or "other" (use labels like M/Mob/Cell → mobile, T/Tel/Off/Office/Direct → work, F → fax). Keep the country code if printed and format readably (e.g. "+91 98450 12345"). Do not merge different numbers.
- website: company website as printed (no "http://" prefix needed). linkedin: LinkedIn URL or handle if printed.
- otherLinks: any other social handles / URLs (Twitter/X, Instagram, WhatsApp link etc.).
- address: full postal address on one line, comma-separated.
- If the card is not in English, keep names as printed and also transliterate in notes if helpful.
- isBusinessCard: false if the image clearly is not a business card / contact card.
- summary: one short neutral line describing who this is, e.g. "Sales Manager at Acme Corp, Bengaluru". "" if unknown.`;

const SCHEMA = {
  type: 'OBJECT',
  properties: {
    isBusinessCard: { type: 'BOOLEAN' },
    fullName: { type: 'STRING' },
    firstName: { type: 'STRING' },
    lastName: { type: 'STRING' },
    jobTitle: { type: 'STRING' },
    department: { type: 'STRING' },
    company: { type: 'STRING' },
    emails: { type: 'ARRAY', items: { type: 'STRING' } },
    phones: {
      type: 'ARRAY',
      items: { type: 'OBJECT', properties: { type: { type: 'STRING' }, number: { type: 'STRING' } }, required: ['type', 'number'] },
    },
    website: { type: 'STRING' },
    linkedin: { type: 'STRING' },
    otherLinks: { type: 'ARRAY', items: { type: 'STRING' } },
    address: { type: 'STRING' },
    summary: { type: 'STRING' },
  },
  required: ['isBusinessCard', 'fullName', 'jobTitle', 'company', 'emails', 'phones', 'website', 'address'],
  propertyOrdering: ['isBusinessCard', 'fullName', 'firstName', 'lastName', 'jobTitle', 'department', 'company', 'emails', 'phones', 'website', 'linkedin', 'otherLinks', 'address', 'summary'],
};

function generationConfigFor(model) {
  const cfg = { responseMimeType: 'application/json', responseSchema: SCHEMA };
  if (/gemini-3/.test(model)) {
    cfg.thinkingConfig = { thinkingLevel: 'low' };
  } else {
    cfg.temperature = 0.1;
    if (/2\.5-flash/.test(model)) cfg.thinkingConfig = { thinkingBudget: 0 }; // fastest response for OCR-style work
  }
  return cfg;
}

class ApiError extends Error {
  constructor(message, hint) { super(message); this.hint = hint; }
}

async function apiErrorFrom(res) {
  let msg = '';
  try { msg = (await res.json())?.error?.message || ''; } catch { /* ignore */ }
  const s = res.status;
  if (s === 400 && /api key/i.test(msg)) return new ApiError('Your Gemini API key is not valid.', 'Check the key in Settings — it should start with "AIza".');
  if (s === 400) return new ApiError('Gemini could not process this request.', msg);
  if (s === 401 || s === 403) return new ApiError('Access denied by Gemini.', msg || 'Make sure the Generative Language API is enabled for this key.');
  if (s === 404) return new ApiError(`Model "${settings.model}" is not available for this key.`, 'Choose a different model in Settings.');
  if (s === 429) return new ApiError('Rate limit or quota reached.', 'Wait a few seconds and try again, or check your quota in Google AI Studio.');
  if (s >= 500) return new ApiError('Gemini is temporarily busy.', 'Please try again in a moment.');
  return new ApiError(`Request failed (${s}).`, msg);
}

async function geminiFetch(path, init = {}, key = settings.apiKey) {
  return fetch(`${API_BASE}/${path}`, {
    ...init,
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key, ...(init.headers || {}) },
  });
}

async function extractWithGemini(images, signal) {
  const model = settings.model;
  const parts = [{ text: PROMPT }];
  images.forEach((dataUrl, i) => {
    parts.push({ text: i === 0 ? 'FRONT:' : 'BACK:' });
    parts.push({ inline_data: { mime_type: 'image/jpeg', data: dataUrl.split(',')[1] } });
  });
  const body = { contents: [{ role: 'user', parts }], generationConfig: generationConfigFor(model) };

  const call = () => geminiFetch(`models/${encodeURIComponent(model)}:generateContent`, { method: 'POST', body: JSON.stringify(body), signal });
  let res;
  for (let attempt = 0; attempt < 3; attempt++) {
    res = await call();
    if (res.ok) break;
    // Some models reject thinking settings — retry without them.
    if (res.status === 400 && body.generationConfig.thinkingConfig) {
      const txt = await res.clone().text();
      if (/thinking/i.test(txt)) { delete body.generationConfig.thinkingConfig; continue; }
    }
    if ((res.status >= 500 || res.status === 429) && attempt < 2) { await sleep(1200 * (attempt + 1)); continue; }
    break;
  }
  if (!res.ok) throw await apiErrorFrom(res);

  const data = await res.json();
  const cand = data.candidates?.[0];
  if (!cand) throw new ApiError('Gemini returned no result.', data.promptFeedback?.blockReason ? `Blocked: ${data.promptFeedback.blockReason}` : 'Try a clearer photo.');
  const text = (cand.content?.parts || []).filter((p) => !p.thought).map((p) => p.text || '').join('').trim();
  try {
    return JSON.parse(text.replace(/^```(?:json)?\s*|\s*```$/g, ''));
  } catch {
    throw new ApiError('Could not read the AI response.', 'Please try again with a clearer, well-lit photo.');
  }
}

async function listModels(key) {
  const res = await geminiFetch('models?pageSize=200', {}, key);
  if (!res.ok) throw await apiErrorFrom(res);
  const data = await res.json();
  const skip = /(embedding|tts|image|audio|live|aqa|learnlm|gemma|robotics|computer-use|native|veo|imagen|nano|banana|thinking-exp|-exp)/i;
  return (data.models || [])
    .filter((m) => (m.supportedGenerationMethods || []).includes('generateContent'))
    .map((m) => ({ id: m.name.replace(/^models\//, ''), name: m.displayName || m.name }))
    .filter((m) => m.id.startsWith('gemini') && !skip.test(m.id))
    .sort((a, b) => b.id.localeCompare(a.id, undefined, { numeric: true }));
}

function pickBestModel(models) {
  const ids = models.map((m) => m.id);
  if (ids.includes(settings.model)) return settings.model;
  const pref = ['gemini-2.5-flash', 'gemini-flash-latest'];
  for (const p of pref) if (ids.includes(p)) return p;
  const flash = ids.find((id) => /flash/.test(id) && !/lite|preview/.test(id)) || ids.find((id) => /flash/.test(id));
  return flash || ids[0] || DEFAULT_MODEL;
}

/* ---------------- Normalisation ---------------- */
const PHONE_TYPES = ['mobile', 'work', 'fax', 'home', 'other'];
function normalizeExtract(d = {}) {
  const s = (v) => clean(typeof v === 'string' ? v : '');
  const uniq = (arr) => [...new Set(arr.filter(Boolean))];
  let fullName = s(d.fullName) || clean(`${s(d.firstName)} ${s(d.lastName)}`);
  const emails = uniq((Array.isArray(d.emails) ? d.emails : []).map((e) => s(e).toLowerCase().replace(/^mailto:/, '')));
  const seen = new Set();
  const phones = (Array.isArray(d.phones) ? d.phones : [])
    .map((p) => ({ type: PHONE_TYPES.includes(String(p?.type).toLowerCase()) ? String(p.type).toLowerCase() : 'other', number: s(p?.number) }))
    .filter((p) => p.number && !seen.has(p.number.replace(/\D/g, '')) && seen.add(p.number.replace(/\D/g, '')));
  const website = s(d.website).replace(/^https?:\/\//i, '').replace(/\/$/, '');
  return {
    fullName, firstName: s(d.firstName), lastName: s(d.lastName),
    jobTitle: s(d.jobTitle), department: s(d.department), company: s(d.company),
    emails, phones, website, linkedin: s(d.linkedin),
    otherLinks: uniq((Array.isArray(d.otherLinks) ? d.otherLinks : []).map(s)),
    address: s(d.address), summary: s(d.summary),
    isBusinessCard: d.isBusinessCard !== false,
  };
}
const emptyCard = () => ({
  fullName: '', firstName: '', lastName: '', jobTitle: '', department: '', company: '',
  emails: [], phones: [], website: '', linkedin: '', otherLinks: [], address: '', summary: '',
  event: '', notes: '', tags: [], favorite: false, images: [],
});

function findDuplicate(card, excludeId) {
  const emails = new Set(card.emails || []);
  const digits = new Set((card.phones || []).map((p) => p.number.replace(/\D/g, '').slice(-9)).filter((d) => d.length >= 7));
  const nameKey = `${clean(card.fullName).toLowerCase()}|${clean(card.company).toLowerCase()}`;
  return state.cards.find((c) => c.id !== excludeId && (
    (c.emails || []).some((e) => emails.has(e)) ||
    (c.phones || []).some((p) => digits.has(p.number.replace(/\D/g, '').slice(-9))) ||
    (card.fullName && `${clean(c.fullName).toLowerCase()}|${clean(c.company).toLowerCase()}` === nameKey)
  ));
}

/* ---------------- Links / exports ---------------- */
const telHref = (n) => `tel:${n.replace(/[^\d+]/g, '')}`;
function waNumber(n) {
  let d = n.replace(/[^\d+]/g, '');
  if (d.startsWith('+')) return d.slice(1);
  d = d.replace(/^00/, '');
  const cc = settings.countryCode;
  if (cc && d.replace(/^0/, '').length <= 10 && !d.startsWith(cc)) d = cc + d.replace(/^0/, '');
  return d;
}
const urlHref = (u) => (/^https?:\/\//i.test(u) ? u : `https://${u}`);
const linkedinHref = (u) => (/linkedin\.com/i.test(u) ? urlHref(u) : `https://www.linkedin.com/in/${u.replace(/^@/, '')}`);
const mapHref = (a) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(a)}`;

function splitName(c) {
  if (c.firstName || c.lastName) return [c.firstName || '', c.lastName || ''];
  const p = clean(c.fullName).split(' ');
  return p.length > 1 ? [p.slice(0, -1).join(' '), p[p.length - 1]] : [p[0] || '', ''];
}
const vEsc = (s) => String(s || '').replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/([,;])/g, '\\$1');
function toVCard(c) {
  const [first, last] = splitName(c);
  const telType = { mobile: 'CELL', work: 'WORK', fax: 'FAX', home: 'HOME', other: 'VOICE' };
  const lines = ['BEGIN:VCARD', 'VERSION:3.0', `N:${vEsc(last)};${vEsc(first)};;;`, `FN:${vEsc(displayName(c))}`];
  if (c.company || c.department) lines.push(`ORG:${vEsc(c.company)}${c.department ? ';' + vEsc(c.department) : ''}`);
  if (c.jobTitle) lines.push(`TITLE:${vEsc(c.jobTitle)}`);
  (c.phones || []).forEach((p) => lines.push(`TEL;TYPE=${telType[p.type] || 'VOICE'}:${p.number}`));
  (c.emails || []).forEach((e) => lines.push(`EMAIL;TYPE=INTERNET,WORK:${e}`));
  if (c.website) lines.push(`URL:${urlHref(c.website)}`);
  if (c.linkedin) lines.push(`X-SOCIALPROFILE;TYPE=linkedin:${linkedinHref(c.linkedin)}`);
  if (c.address) lines.push(`ADR;TYPE=WORK:;;${vEsc(c.address)};;;;`);
  const note = [c.event && `Met at: ${c.event}`, c.notes, (c.tags || []).length && `Tags: ${c.tags.join(', ')}`, 'Scanned with CardScan'].filter(Boolean).join('\n');
  lines.push(`NOTE:${vEsc(note)}`);
  lines.push('END:VCARD');
  return lines.join('\r\n');
}
function toCSV(cards) {
  const cols = ['Full Name', 'First Name', 'Last Name', 'Job Title', 'Department', 'Company', 'Email 1', 'Email 2', 'Mobile', 'Work Phone', 'Other Phones', 'Website', 'LinkedIn', 'Address', 'Met At', 'Notes', 'Tags', 'Favorite', 'Scanned On'];
  const q = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const rows = cards.map((c) => {
    const [first, last] = splitName(c);
    const mob = c.phones.filter((p) => p.type === 'mobile').map((p) => p.number);
    const work = c.phones.filter((p) => p.type === 'work').map((p) => p.number);
    const other = c.phones.filter((p) => !['mobile', 'work'].includes(p.type)).map((p) => `${p.type}: ${p.number}`);
    return [c.fullName, first, last, c.jobTitle, c.department, c.company, c.emails[0], c.emails.slice(1).join('; '), mob.join('; '), work.join('; '), other.join('; '),
      c.website, c.linkedin, c.address, c.event, c.notes, (c.tags || []).join(', '), c.favorite ? 'Yes' : '', new Date(c.createdAt).toISOString()].map(q).join(',');
  });
  return '\uFEFF' + [cols.map(q).join(','), ...rows].join('\r\n');
}
const fileSafe = (s) => clean(s).replace(/[^\p{L}\p{N} _-]/gu, '').replace(/\s+/g, '_').slice(0, 60) || 'contact';
function download(name, content, type) {
  const blob = new Blob([content], { type });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
}
async function shareOrDownload(name, content, type, title) {
  const file = new File([content], name, { type });
  if (navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file], title }); return; } catch (e) { if (e.name === 'AbortError') return; }
  }
  download(name, content, type);
  toast(`Downloaded ${name}`, 'success');
}

/* ---------------- UI primitives ---------------- */
function toast(msg, type = 'info', ms = 2800) {
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  el.innerHTML = `${icon(type === 'success' ? 'checkCircle' : type === 'error' ? 'alert' : 'sparkles')}<span>${esc(msg)}</span>`;
  $('#toasts').appendChild(el);
  setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 260); }, ms);
}
function openOverlay(html, onClickScrim) {
  const ov = $('#overlay');
  ov.innerHTML = html;
  const scrim = ov.firstElementChild;
  scrim.addEventListener('click', (e) => { if (e.target === scrim && onClickScrim) onClickScrim(); });
  return scrim;
}
const closeOverlay = () => { $('#overlay').innerHTML = ''; };
function confirmDialog({ title, message, confirmText = 'Confirm', cancelText = 'Cancel', danger = false, ic = 'alert' }) {
  return new Promise((resolve) => {
    const done = (v) => { closeOverlay(); document.removeEventListener('keydown', onKey); resolve(v); };
    const onKey = (e) => { if (e.key === 'Escape') done(null); };
    document.addEventListener('keydown', onKey);
    const el = openOverlay(`<div class="scrim"><div class="dialog" role="dialog" aria-modal="true">
      <div class="d-ic ${danger ? 'red' : ''}">${icon(ic, 'lg')}</div>
      <h3>${esc(title)}</h3><p>${esc(message)}</p>
      <div class="btn-row"><button class="btn secondary" data-v="0">${esc(cancelText)}</button>
      <button class="btn ${danger ? 'danger-solid' : 'primary'}" data-v="1">${esc(confirmText)}</button></div></div></div>`, () => done(null));
    $$('[data-v]', el).forEach((b) => b.addEventListener('click', () => done(b.dataset.v === '1')));
    $('[data-v="1"]', el).focus();
  });
}
function errorDialog(err) {
  return confirmDialog({ title: err.message || 'Something went wrong', message: err.hint || 'Please try again.', confirmText: 'OK', cancelText: 'Settings', ic: 'alert', danger: true })
    .then((ok) => { if (ok === false) navigate('settings'); });
}
function lightbox(src) {
  const el = openOverlay(`<div class="lightbox"><button class="icon-btn" aria-label="Close">${icon('x')}</button><img src="${src}" alt="Business card"></div>`);
  el.addEventListener('click', closeOverlay);
}

/* ---------------- Router ---------------- */
let current = { view: 'scan' };
function navigate(view, params = {}, replace = false) {
  const st = { view, ...params };
  if (replace) history.replaceState(st, ''); else history.pushState(st, '');
  render(st);
}
window.addEventListener('popstate', (e) => { closeOverlay(); render(e.state || { view: 'scan' }); });

const TOP = ['scan', 'contacts', 'settings'];
function render(st = current) {
  current = st;
  const { view } = st;
  const main = $('#main');
  const isTop = TOP.includes(view);
  $('#tabbar').hidden = !isTop;
  main.classList.toggle('no-tabbar', !isTop);
  $('#backBtn').hidden = isTop;
  $('#brand').hidden = !isTop || view !== 'scan';
  const titleEl = $('#appbarTitle');
  const titles = { contacts: 'Contacts', settings: 'Settings', review: st.edit ? 'Edit contact' : 'Review details', detail: '' };
  titleEl.hidden = view === 'scan';
  titleEl.textContent = titles[view] ?? '';
  $('#appbarActions').innerHTML = '';
  $$('.tab').forEach((t) => t.classList.toggle('active', t.dataset.tab === view));
  updateTabBadge();

  const views = { scan: renderScan, contacts: renderContacts, settings: renderSettings, review: renderReview, detail: renderDetail };
  main.innerHTML = `<div class="view">${(views[view] || renderScan)(st)}</div>`;
  (afterRender[view] || (() => {}))(st);
  if (!st.keepScroll) window.scrollTo(0, 0);
}
const afterRender = {};

function renderTabs() {
  const defs = { scan: ['scan', 'Scan'], contacts: ['users', 'Contacts'], settings: ['settings', 'Settings'] };
  $$('.tab').forEach((t) => {
    const [ic, label] = defs[t.dataset.tab];
    t.innerHTML = `<span class="bubble">${icon(ic)}</span><span>${label}</span>`;
    t.addEventListener('click', () => { if (current.view !== t.dataset.tab) navigate(t.dataset.tab, {}, true); });
  });
}
function updateTabBadge() {
  const tab = $('.tab[data-tab="contacts"] .bubble');
  if (!tab) return;
  $('.tab[data-tab="contacts"] .badge')?.remove();
  if (state.cards.length) tab.insertAdjacentHTML('afterend', `<span class="badge">${state.cards.length > 99 ? '99+' : state.cards.length}</span>`);
}

/* ---------------- View: Scan ---------------- */
function renderScan() {
  const { front, back } = state.capture;
  const key = settings.apiKey;
  const weekAgo = Date.now() - 7 * 86400000;
  const companies = new Set(state.cards.map((c) => clean(c.company).toLowerCase()).filter(Boolean)).size;
  const recent = [...state.cards].sort((a, b) => b.createdAt - a.createdAt).slice(0, 3);

  const banner = key ? '' : `
    <div class="setup-banner">
      <div class="ic">${icon('key')}</div>
      <div><b>Connect Gemini to start</b><span>Add your API key once — it stays on this device.</span></div>
      <button class="btn sm primary" data-act="go-settings">Set up</button>
    </div>`;

  const captureBlock = front ? `
    <div class="card capture">
      <div class="capture-head"><h3>Ready to scan</h3><button class="link-btn" data-act="reset-capture">${icon('refresh', 'sm')} Start over</button></div>
      <div class="slots">
        <div class="slot filled"><img src="${front.thumb}" alt="Front of card"><span class="slot-label">FRONT</span>
          <button class="slot-x" data-act="remove-slot" data-slot="front" aria-label="Remove front">${icon('x', 'sm')}</button></div>
        ${back ? `<div class="slot filled"><img src="${back.thumb}" alt="Back of card"><span class="slot-label">BACK</span>
          <button class="slot-x" data-act="remove-slot" data-slot="back" aria-label="Remove back">${icon('x', 'sm')}</button></div>`
        : `<div class="slot"><button class="slot-empty" data-act="add-back">${icon('plus', 'lg')}<span>Add back side<br><small>(optional)</small></span></button></div>`}
      </div>
      <button class="btn lg primary block" data-act="extract">${icon('sparkles')} Extract details with AI</button>
    </div>` : `
    <div class="hero">
      <div class="hero-art" aria-hidden="true">
        <div class="mock-card"><div class="av"></div><div class="ln"></div><div class="ln b"></div><div class="ln c"></div></div>
        <i class="bracket tl"></i><i class="bracket tr"></i><i class="bracket bl"></i><i class="bracket br"></i><div class="beam"></div>
      </div>
      <h2>Scan a business card</h2>
      <p>Snap a photo and AI captures the name, title, company, phone, email and address in seconds.</p>
      <div class="hero-actions">
        <button class="btn lg primary" data-act="camera">${icon('camera')} Take photo</button>
        <button class="btn lg secondary" data-act="upload">${icon('upload')} Upload</button>
      </div>
      <div class="hero-hint">${icon('sparkles', 'sm')} Tip: lay the card flat in good light</div>
    </div>`;

  const stats = `
    <div class="stats">
      <div class="card stat"><div class="v">${state.cards.length}</div><div class="l">Contacts</div></div>
      <div class="card stat"><div class="v">${state.cards.filter((c) => c.createdAt > weekAgo).length}</div><div class="l">This week</div></div>
      <div class="card stat"><div class="v">${companies}</div><div class="l">Companies</div></div>
    </div>`;

  const recentBlock = recent.length ? `
    <div class="section">
      <div class="section-head"><h3 class="section-title">Recent scans</h3><button class="link-btn" data-act="go-contacts">View all ${icon('chevron', 'sm')}</button></div>
      <div class="card list">${recent.map((c) => contactRow(c)).join('')}</div>
    </div>` : '';

  return `${banner}${captureBlock}${stats}${recentBlock}`;
}

function contactRow(c, q = '') {
  const sub = [c.jobTitle, c.company].filter(Boolean).join(' · ') || c.emails?.[0] || c.phones?.[0]?.number || '';
  const thumb = c.images?.[0]?.thumb;
  return `<button class="row" data-act="open" data-id="${c.id}">
    <div class="row-av"><div class="avatar" style="${avatarStyle(displayName(c))}">${esc(initials(displayName(c)))}</div></div>
    <div class="body">
      <div class="t">${highlight(displayName(c), q)}${c.favorite ? iconFill('star', 'sm star') : ''}</div>
      <div class="s">${highlight(sub, q)}</div>
      <div class="d">${esc(relTime(c.createdAt))}${c.event ? ` · ${highlight(c.event, q)}` : ''}</div>
    </div>
    ${thumb ? `<img class="thumb" src="${thumb}" alt="" loading="lazy">` : ''}
    ${icon('chevron', 'sm chev')}
  </button>`;
}

/* ---------------- View: Contacts ---------------- */
function filteredCards() {
  const q = state.query.trim().toLowerCase();
  let list = state.cards.filter((c) => state.filter !== 'fav' || c.favorite);
  if (q) {
    list = list.filter((c) => [c.fullName, c.jobTitle, c.company, c.department, c.address, c.website, c.event, c.notes, ...(c.emails || []), ...(c.tags || []), ...(c.phones || []).map((p) => p.number)]
      .join(' ').toLowerCase().includes(q));
  }
  const by = {
    newest: (a, b) => b.createdAt - a.createdAt,
    oldest: (a, b) => a.createdAt - b.createdAt,
    name: (a, b) => displayName(a).localeCompare(displayName(b)),
    company: (a, b) => (a.company || '~').localeCompare(b.company || '~'),
  };
  return list.sort(by[state.sort] || by.newest);
}
function renderContacts() {
  if (!state.cards.length) {
    return `<div class="card empty">
      <div class="ic">${icon('users', 'xl')}</div>
      <h3>No contacts yet</h3>
      <p>Scan your first business card and it will appear here.</p>
      <button class="btn primary" data-act="go-scan">${icon('camera')} Scan a card</button>
    </div>`;
  }
  return `
    <div class="toolbar">
      <label class="search">${icon('search')}<input id="searchInput" type="search" placeholder="Search name, company, email, phone…" value="${esc(state.query)}" autocomplete="off"></label>
      <select class="select-pill" id="sortSelect" aria-label="Sort">
        ${[['newest', 'Newest'], ['oldest', 'Oldest'], ['name', 'Name A–Z'], ['company', 'Company']].map(([v, l]) => `<option value="${v}" ${state.sort === v ? 'selected' : ''}>${l}</option>`).join('')}
      </select>
    </div>
    <div class="chips">
      <button class="chip ${state.filter === 'all' ? 'active' : ''}" data-act="filter" data-f="all">All · ${state.cards.length}</button>
      <button class="chip ${state.filter === 'fav' ? 'active' : ''}" data-act="filter" data-f="fav">${icon('star', 'sm')} Favorites · ${state.cards.filter((c) => c.favorite).length}</button>
    </div>
    <div id="listWrap">${contactListHTML()}</div>`;
}
function contactListHTML() {
  const list = filteredCards();
  const q = state.query.trim();
  if (!list.length) {
    return `<div class="card empty"><div class="ic">${icon('search', 'xl')}</div><h3>No matches</h3><p>${q ? `Nothing found for “${esc(q)}”.` : 'No favorites yet — tap the star on a contact.'}</p></div>`;
  }
  return `<div class="list-meta"><span>${list.length} contact${list.length === 1 ? '' : 's'}</span>
      <button class="link-btn" data-act="export-csv">${icon('download', 'sm')} Export CSV</button></div>
    <div class="card list">${list.map((c) => contactRow(c, q)).join('')}</div>`;
}
afterRender.contacts = () => {
  const input = $('#searchInput');
  if (!input) return;
  input.addEventListener('input', () => { state.query = input.value; $('#listWrap').innerHTML = contactListHTML(); });
  $('#sortSelect').addEventListener('change', (e) => { state.sort = e.target.value; $('#listWrap').innerHTML = contactListHTML(); });
};

/* ---------------- View: Detail ---------------- */
function renderDetail({ id }) {
  const c = getCard(id);
  if (!c) return `<div class="card empty"><h3>Contact not found</h3><button class="btn secondary" data-act="go-contacts">Back to contacts</button></div>`;
  $('#appbarActions').innerHTML = `
    <button class="icon-btn ${c.favorite ? 'on' : ''}" data-act="toggle-fav" data-id="${c.id}" aria-label="Favorite">${c.favorite ? iconFill('star') : icon('star')}</button>
    <button class="icon-btn" data-act="edit" data-id="${c.id}" aria-label="Edit">${icon('edit')}</button>`;

  const mobile = c.phones.find((p) => p.type === 'mobile') || c.phones[0];
  const qa = (act, ic, label, href, cls = '') => href
    ? `<a class="qa ${cls}" href="${href}" ${/^https?:/.test(href) ? 'target="_blank" rel="noopener"' : ''}>${icon(ic)}<span>${label}</span></a>`
    : `<span class="qa ${cls}" aria-disabled="true">${icon(ic)}<span>${label}</span></span>`;

  const rows = [];
  c.phones.forEach((p) => rows.push(infoRow('phone', p.type === 'mobile' ? 'Mobile' : p.type[0].toUpperCase() + p.type.slice(1), p.number, telHref(p.number))));
  c.emails.forEach((e) => rows.push(infoRow('mail', 'Email', e, `mailto:${e}`)));
  if (c.website) rows.push(infoRow('globe', 'Website', c.website, urlHref(c.website)));
  if (c.linkedin) rows.push(infoRow('linkedin', 'LinkedIn', c.linkedin.replace(/^https?:\/\/(www\.)?/, ''), linkedinHref(c.linkedin)));
  (c.otherLinks || []).forEach((l) => rows.push(infoRow('globe', 'Link', l, /^https?:|\./.test(l) ? urlHref(l) : '')));
  if (c.address) rows.push(infoRow('pin', 'Address', c.address, mapHref(c.address)));
  if (c.department) rows.push(infoRow('building', 'Department', c.department));

  const imgs = c.images || [];
  return `
    <div class="card profile">
      <div class="avatar xl" style="${avatarStyle(displayName(c))}">${esc(initials(displayName(c)))}</div>
      <h2>${esc(displayName(c))}</h2>
      ${c.jobTitle ? `<div class="role">${esc(c.jobTitle)}</div>` : ''}
      ${c.company && c.fullName ? `<div class="org">${icon('building', 'sm')} ${esc(c.company)}</div>` : ''}
      ${(c.tags || []).length ? `<div class="tags">${c.tags.map((t) => `<span class="tag">#${esc(t)}</span>`).join('')}</div>` : ''}
    </div>
    <div class="quick">
      ${qa('call', 'phone', 'Call', mobile && telHref(mobile.number))}
      ${qa('wa', 'message', 'WhatsApp', mobile && `https://wa.me/${waNumber(mobile.number)}`, 'wa')}
      ${qa('mail', 'mail', 'Email', c.emails[0] && `mailto:${c.emails[0]}`)}
      ${qa('web', 'globe', 'Website', c.website && urlHref(c.website))}
      ${qa('map', 'pin', 'Map', c.address && mapHref(c.address))}
    </div>
    ${rows.length ? `<div class="section"><div class="card info">${rows.join('')}</div></div>` : ''}
    ${c.event || c.notes ? `<div class="section"><div class="section-head"><h3 class="section-title">Notes</h3></div>
      <div class="card pad">${c.event ? `<div class="info-row" style="padding:0 0 12px;border:0"><div class="ic">${icon('calendar')}</div><div class="body"><div class="k">Met at</div><div class="v">${esc(c.event)}</div></div></div>` : ''}
      ${c.notes ? `<div class="notes">${esc(c.notes)}</div>` : ''}</div></div>` : ''}
    ${imgs.length ? `<div class="section"><div class="section-head"><h3 class="section-title">Card ${imgs.length > 1 ? 'images' : 'image'}</h3></div>
      <div class="images ${imgs.length === 1 ? 'one' : ''}">${imgs.map((im, i) => `<button class="img-btn" data-act="zoom" data-id="${c.id}" data-i="${i}"><img src="${im.thumb}" alt="Card ${i ? 'back' : 'front'}"><span class="slot-label">${i ? 'BACK' : 'FRONT'}</span></button>`).join('')}</div></div>` : ''}
    <div class="action-grid">
      <button class="btn lg primary full" data-act="save-phone" data-id="${c.id}">${icon('userPlus')} Save to phone contacts</button>
      <button class="btn secondary" data-act="share" data-id="${c.id}">${icon('share')} Share</button>
      <button class="btn danger" data-act="delete" data-id="${c.id}">${icon('trash')} Delete</button>
    </div>
    <div class="meta-line">
      <span>${icon('clock', 'sm')} Scanned ${esc(fullDate(c.createdAt))}</span>
      ${c.aiMeta?.model ? `<span>${icon('cpu', 'sm')} ${esc(c.aiMeta.model)}${c.aiMeta.secs ? ` · ${c.aiMeta.secs}s` : ''}</span>` : ''}
    </div>`;
}
function infoRow(ic, k, v, href) {
  const val = href ? `<a class="v" href="${esc(href)}" ${/^https?:/.test(href) ? 'target="_blank" rel="noopener"' : ''}>${esc(v)}</a>` : `<div class="v">${esc(v)}</div>`;
  return `<div class="info-row"><div class="ic">${icon(ic)}</div><div class="body"><div class="k">${esc(k)}</div>${val}</div>
    <button class="icon-btn" data-act="copy" data-v="${esc(v)}" aria-label="Copy ${esc(k)}">${icon('copy', 'sm')}</button></div>`;
}

/* ---------------- View: Review / Edit ---------------- */
function renderReview(st) {
  const d = state.draft;
  if (!d) { setTimeout(() => navigate('scan', {}, true)); return ''; }
  const dup = findDuplicate(d, d.id);
  const imgs = d.images || [];
  const f = (name, label, ph = '', type = 'text') => `<label class="field"><span>${label}</span><input name="${name}" type="${type}" value="${esc(d[name])}" placeholder="${esc(ph)}" autocomplete="off"></label>`;

  return `
    <div class="review-top">
      ${!st.edit && d.aiMeta ? `<div><span class="ai-badge">${icon('sparkles', 'sm')} Extracted by AI in ${d.aiMeta.secs}s — please review</span></div>` : ''}
      ${dup ? `<div class="callout">${icon('alert')}<div><b>Possible duplicate</b> — looks like <b>${esc(displayName(dup))}</b>${dup.company ? ` (${esc(dup.company)})` : ''} is already saved.<br><button class="link-btn" data-act="open" data-id="${dup.id}">View existing contact</button></div></div>` : ''}
      ${!st.edit && d.isBusinessCard === false ? `<div class="callout">${icon('alert')}<div>This image may not be a business card. Double-check the details below.</div></div>` : ''}
      ${imgs.length ? `<div class="images ${imgs.length === 1 ? 'one' : ''}">${imgs.map((im, i) => `<button type="button" class="img-btn" data-act="zoom-draft" data-i="${i}"><img src="${im.thumb}" alt=""><span class="slot-label">${i ? 'BACK' : 'FRONT'}</span></button>`).join('')}</div>` : ''}
    </div>
    <form id="reviewForm" autocomplete="off" novalidate>
      <div class="card form-card">
        <h4>${icon('user', 'sm')} Person</h4>
        ${f('fullName', 'Full name', 'e.g. Priya Sharma')}
        <div class="grid-2">${f('jobTitle', 'Job title', 'e.g. Head of Sales')}${f('department', 'Department')}</div>
        <h4>${icon('building', 'sm')} Company</h4>
        ${f('company', 'Company', 'e.g. Acme Technologies')}
        ${d.summary ? `<div class="help">${icon('sparkles', 'sm')} ${esc(d.summary)}</div>` : ''}
      </div>
      <div class="card form-card">
        <h4>${icon('phone', 'sm')} Phone numbers</h4>
        <div id="phoneList">${(d.phones.length ? d.phones : [{ type: 'mobile', number: '' }]).map(phoneRow).join('')}</div>
        <button type="button" class="btn sm soft add-btn" data-act="add-phone">${icon('plus', 'sm')} Add phone</button>
        <h4>${icon('mail', 'sm')} Emails</h4>
        <div id="emailList">${(d.emails.length ? d.emails : ['']).map(emailRow).join('')}</div>
        <button type="button" class="btn sm soft add-btn" data-act="add-email">${icon('plus', 'sm')} Add email</button>
        <h4>${icon('globe', 'sm')} Online</h4>
        <div class="grid-2">${f('website', 'Website', 'example.com')}${f('linkedin', 'LinkedIn', 'linkedin.com/in/…')}</div>
        ${(d.otherLinks || []).length ? `<label class="field"><span>Other links</span><input name="otherLinks" value="${esc(d.otherLinks.join(', '))}"></label>` : ''}
        <h4>${icon('pin', 'sm')} Address</h4>
        <label class="field"><span>Address</span><textarea name="address" rows="2" placeholder="Street, City, Postcode">${esc(d.address)}</textarea></label>
      </div>
      <div class="card form-card">
        <h4>${icon('file', 'sm')} Your notes</h4>
        ${f('event', 'Where did you meet?', 'e.g. TechSummit 2026, Bengaluru')}
        <label class="field"><span>Notes</span><textarea name="notes" rows="3" placeholder="Follow up next week about pricing…">${esc(d.notes)}</textarea></label>
        <label class="field"><span>Tags</span><input name="tags" value="${esc((d.tags || []).join(', '))}" placeholder="lead, partner, vendor"></label>
      </div>
    </form>
    <div class="bottom-bar"><div class="inner">
      <button class="btn lg secondary" data-act="${st.edit ? 'back' : 'discard'}">${st.edit ? 'Cancel' : 'Discard'}</button>
      <button class="btn lg primary" data-act="save-draft">${icon('check')} ${st.edit ? 'Save changes' : 'Save contact'}</button>
    </div></div>`;
}
function phoneRow(p) {
  return `<div class="multi-row" data-row="phone">
    <select class="input" name="ptype" aria-label="Phone type">${PHONE_TYPES.map((t) => `<option value="${t}" ${p.type === t ? 'selected' : ''}>${t[0].toUpperCase() + t.slice(1)}</option>`).join('')}</select>
    <input class="input" name="pnum" type="tel" value="${esc(p.number)}" placeholder="+91 98765 43210">
    <button type="button" class="icon-btn" data-act="remove-row" aria-label="Remove">${icon('x', 'sm')}</button></div>`;
}
function emailRow(e) {
  return `<div class="multi-row" data-row="email"><input class="input" name="email" type="email" value="${esc(e)}" placeholder="name@company.com">
    <button type="button" class="icon-btn" data-act="remove-row" aria-label="Remove">${icon('x', 'sm')}</button></div>`;
}
function collectForm() {
  const form = $('#reviewForm');
  const v = (n) => clean(form.elements[n]?.value);
  const phones = $$('[data-row="phone"]', form).map((r) => ({ type: $('[name="ptype"]', r).value, number: clean($('[name="pnum"]', r).value) })).filter((p) => p.number);
  const emails = [...new Set($$('[name="email"]', form).map((i) => clean(i.value).toLowerCase()).filter(Boolean))];
  const list = (s) => s.split(',').map(clean).filter(Boolean);
  const fullName = v('fullName');
  const prevName = clean(state.draft.fullName);
  return {
    fullName,
    // keep AI's first/last split only while the name is unchanged
    firstName: fullName === prevName ? state.draft.firstName : '',
    lastName: fullName === prevName ? state.draft.lastName : '',
    jobTitle: v('jobTitle'), department: v('department'), company: v('company'),
    phones, emails, website: v('website').replace(/^https?:\/\//i, '').replace(/\/$/, ''), linkedin: v('linkedin'),
    otherLinks: form.elements.otherLinks ? list(form.elements.otherLinks.value) : (state.draft.otherLinks || []),
    address: clean(form.elements.address.value), event: v('event'), notes: form.elements.notes.value.trim(),
    tags: list(form.elements.tags.value.replace(/#/g, '')),
  };
}

/* ---------------- View: Settings ---------------- */
function renderSettings() {
  const key = settings.apiKey;
  const models = settings.models;
  const model = settings.model;
  const opts = models.some((m) => m.id === model) ? models : [{ id: model, name: model }, ...models];
  const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent);
  const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;

  return `
    <div class="section" style="margin-top:6px">
      <div class="section-head"><h3 class="section-title">Gemini AI</h3>
        <span class="status-pill ${key ? 'ok' : 'off'}">${key ? 'Connected' : 'Not set up'}</span></div>
      <div class="card pad">
        <label class="field" style="margin-top:0"><span>API key</span>
          <div class="key-wrap"><input id="apiKeyInput" type="password" value="${esc(key)}" placeholder="AIza…" autocomplete="off" spellcheck="false">
          <button type="button" class="icon-btn" data-act="toggle-key" aria-label="Show key">${icon('eye', 'sm')}</button></div>
        </label>
        <div class="help">Get a free key at <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener">Google AI Studio</a>. It is stored only on this device.</div>
        <label class="field"><span>AI model</span>
          <select id="modelSelect">${opts.map((m) => `<option value="${esc(m.id)}" ${m.id === model ? 'selected' : ''}>${esc(m.name)}${m.id === DEFAULT_MODEL ? ' — recommended' : ''}</option>`).join('')}</select>
        </label>
        <div class="help">Flash models are fastest. Pro models are slower but best for hard-to-read cards.</div>
        <div class="btn-row">
          <button class="btn primary" data-act="save-key">${icon('check')} Save &amp; test connection</button>
          ${key ? `<button class="btn ghost" data-act="remove-key">Remove key</button>` : ''}
        </div>
      </div>
    </div>

    <div class="section">
      <div class="section-head"><h3 class="section-title">Preferences</h3></div>
      <div class="card pad">
        <label class="field" style="margin-top:0"><span>Default country code (for WhatsApp)</span>
          <input id="ccInput" inputmode="numeric" value="${esc(settings.countryCode)}" placeholder="e.g. 91"></label>
        <div class="help">Used when a phone number on a card has no country code.</div>
      </div>
    </div>

    ${standalone ? '' : `<div class="section">
      <div class="section-head"><h3 class="section-title">Install</h3></div>
      <div class="card set-group">
        ${state.installPrompt ? `<button class="set-row" data-act="install"><div class="ic green">${icon('download')}</div><div class="body"><div class="t">Install CardScan</div><div class="s">Add to your home screen — works like a native app</div></div>${icon('chevron', 'sm')}</button>`
        : `<div class="set-row"><div class="ic green">${icon('smartphone')}</div><div class="body"><div class="t">Install on your phone</div>
          <div class="s">${isIOS ? 'In Safari tap Share → “Add to Home Screen”.' : 'In Chrome open the ⋮ menu → “Install app” / “Add to Home screen”.'}</div></div></div>`}
      </div>
    </div>`}

    <div class="section">
      <div class="section-head"><h3 class="section-title">Your data</h3></div>
      <div class="card set-group">
        <button class="set-row" data-act="export-csv"><div class="ic">${icon('file')}</div><div class="body"><div class="t">Export to Excel / CSV</div><div class="s">${state.cards.length} contacts</div></div>${icon('chevron', 'sm')}</button>
        <button class="set-row" data-act="export-vcf"><div class="ic">${icon('userPlus')}</div><div class="body"><div class="t">Export all as vCard (.vcf)</div><div class="s">Import into Google / iPhone / Outlook contacts</div></div>${icon('chevron', 'sm')}</button>
        <button class="set-row danger" data-act="clear-all"><div class="ic red">${icon('trash')}</div><div class="body"><div class="t">Delete all contacts</div><div class="s">Removes every saved card from this device</div></div></button>
      </div>
      <div class="card privacy" style="margin-top:12px">${icon('shield')}<div>Your contacts are stored privately on this device. Card images are sent directly to Google Gemini only for extraction — no other server is involved.</div></div>
    </div>
    <div class="about">CardScan v${APP_VERSION} · AI business card reader</div>`;
}
afterRender.settings = () => {
  $('#ccInput')?.addEventListener('change', (e) => { settings.countryCode = e.target.value; toast('Country code saved', 'success'); });
  $('#modelSelect')?.addEventListener('change', (e) => { settings.model = e.target.value; toast(`Model set to ${e.target.selectedOptions[0].textContent.replace(' — recommended', '')}`, 'success'); });
};

/* ---------------- Actions ---------------- */
function pick(target, source) {
  state.captureTarget = target;
  $(source === 'camera' ? '#cameraInput' : '#fileInput').click();
}
async function handleFile(file) {
  if (!file) return;
  try {
    const processed = await processFile(file);
    state.capture[state.captureTarget] = processed;
    if (current.view !== 'scan') navigate('scan', {}, true); else render({ ...current, keepScroll: true });
  } catch (e) { toast(e.message, 'error'); }
}

async function runExtraction() {
  if (!settings.apiKey) { toast('Add your Gemini API key first', 'error'); navigate('settings'); return; }
  if (!navigator.onLine) { toast('You are offline — connect to the internet to scan', 'error'); return; }
  const imgs = [state.capture.front, state.capture.back].filter(Boolean);
  if (!imgs.length) return;
  const ctrl = new AbortController();
  state.abort = ctrl;
  const steps = ['Optimising image…', 'Reading text with Gemini…', 'Identifying name, title & company…', 'Structuring phone numbers & emails…', 'Almost done…'];
  openOverlay(`<div class="scrim"><div class="proc">
    <div class="proc-img"><img src="${imgs[0].full}" alt=""><div class="grid-fx"></div><div class="scanline"></div></div>
    <h3>${icon('sparkles')} Reading your card</h3>
    <div class="step" id="procStep">${steps[0]}</div>
    <div class="progress"><div></div></div>
    <button class="btn ghost sm" data-act="cancel-extract">Cancel</button>
  </div></div>`);
  let i = 0;
  const timer = setInterval(() => { i = Math.min(i + 1, steps.length - 1); const el = $('#procStep'); if (el) el.textContent = steps[i]; }, 1300);
  const t0 = performance.now();
  try {
    const raw = await extractWithGemini(imgs.map((x) => x.full), ctrl.signal);
    const data = normalizeExtract(raw);
    const secs = ((performance.now() - t0) / 1000).toFixed(1);
    clearInterval(timer);
    closeOverlay();
    state.draft = { ...emptyCard(), ...data, images: imgs, aiMeta: { model: settings.model, secs } };
    navigate('review');
  } catch (e) {
    clearInterval(timer);
    closeOverlay();
    if (e.name === 'AbortError') { toast('Scan cancelled'); return; }
    if (e instanceof TypeError) { errorDialog(new ApiError('Could not reach Gemini.', 'Check your internet connection and try again.')); return; }
    errorDialog(e);
  } finally { state.abort = null; }
}

async function saveDraft() {
  const form = collectForm();
  if (!form.fullName && !form.company && !form.emails.length && !form.phones.length) {
    toast('Add at least a name, company, phone or email', 'error');
    return;
  }
  const now = Date.now();
  const d = state.draft;
  const editing = !!d.id;
  const card = editing
    ? { ...getCard(d.id), ...form, updatedAt: now }
    : { ...emptyCard(), id: uid(), createdAt: now, updatedAt: now, images: d.images, aiMeta: d.aiMeta, summary: d.summary, ...form };
  try {
    await db.put(card);
  } catch (e) {
    toast('Could not save — device storage may be full', 'error');
    return;
  }
  const idx = state.cards.findIndex((c) => c.id === card.id);
  if (idx >= 0) state.cards[idx] = card; else state.cards.push(card);
  state.draft = null;
  if (editing) {
    toast('Changes saved', 'success');
    history.back();
  } else {
    state.capture = { front: null, back: null };
    toast('Contact saved', 'success');
    navigate('detail', { id: card.id }, true);
  }
}

const actions = {
  'go-settings': () => navigate('settings', {}, true),
  'go-contacts': () => navigate('contacts', {}, true),
  'go-scan': () => navigate('scan', {}, true),
  back: () => (history.state && history.length > 1 ? history.back() : navigate('scan', {}, true)),
  camera: () => pick('front', 'camera'),
  upload: () => pick('front', 'file'),
  'add-back': async () => {
    const isTouch = matchMedia('(pointer: coarse)').matches;
    pick('back', isTouch ? 'camera' : 'file');
  },
  'remove-slot': (el) => {
    state.capture[el.dataset.slot] = null;
    if (el.dataset.slot === 'front') state.capture = { front: state.capture.back, back: null };
    render({ ...current, keepScroll: true });
  },
  'reset-capture': () => { state.capture = { front: null, back: null }; render({ ...current, keepScroll: true }); },
  extract: runExtraction,
  'cancel-extract': () => state.abort?.abort(),
  open: (el) => navigate('detail', { id: el.dataset.id }),
  filter: (el) => { state.filter = el.dataset.f; render({ ...current, keepScroll: true }); },
  'toggle-fav': async (el) => {
    const c = getCard(el.dataset.id);
    c.favorite = !c.favorite;
    await db.put(c);
    render({ ...current, keepScroll: true });
    toast(c.favorite ? 'Added to favorites' : 'Removed from favorites', 'success', 1600);
  },
  edit: (el) => {
    const c = getCard(el.dataset.id);
    state.draft = JSON.parse(JSON.stringify(c));
    navigate('review', { edit: true });
  },
  delete: async (el) => {
    const c = getCard(el.dataset.id);
    const ok = await confirmDialog({ title: `Delete ${displayName(c)}?`, message: 'This contact and its card images will be permanently removed from this device.', confirmText: 'Delete', danger: true, ic: 'trash' });
    if (!ok) return;
    await db.del(c.id);
    state.cards = state.cards.filter((x) => x.id !== c.id);
    toast('Contact deleted', 'success');
    navigate('contacts', {}, true);
  },
  'save-phone': (el) => { const c = getCard(el.dataset.id); shareOrDownload(`${fileSafe(displayName(c))}.vcf`, toVCard(c), 'text/vcard', displayName(c)); },
  share: async (el) => {
    const c = getCard(el.dataset.id);
    const text = [displayName(c), [c.jobTitle, c.company].filter(Boolean).join(', '), ...c.phones.map((p) => `${p.type}: ${p.number}`), ...c.emails, c.website, c.address].filter(Boolean).join('\n');
    if (navigator.share) { try { await navigator.share({ title: displayName(c), text }); } catch { /* cancelled */ } return; }
    await navigator.clipboard?.writeText(text);
    toast('Contact details copied to clipboard', 'success');
  },
  copy: async (el) => {
    try { await navigator.clipboard.writeText(el.dataset.v); toast('Copied', 'success', 1400); } catch { toast('Copy not available', 'error'); }
  },
  zoom: (el) => { const c = getCard(el.dataset.id); lightbox(c.images[+el.dataset.i].full || c.images[+el.dataset.i].thumb); },
  'zoom-draft': (el) => { const im = state.draft.images[+el.dataset.i]; lightbox(im.full || im.thumb); },
  'add-phone': () => { $('#phoneList').insertAdjacentHTML('beforeend', phoneRow({ type: 'mobile', number: '' })); $('#phoneList .multi-row:last-child input').focus(); },
  'add-email': () => { $('#emailList').insertAdjacentHTML('beforeend', emailRow('')); $('#emailList .multi-row:last-child input').focus(); },
  'remove-row': (el) => el.closest('.multi-row').remove(),
  'save-draft': saveDraft,
  discard: async () => {
    const ok = await confirmDialog({ title: 'Discard this scan?', message: 'The extracted details will not be saved.', confirmText: 'Discard', danger: true, ic: 'trash' });
    if (!ok) return;
    state.draft = null;
    state.capture = { front: null, back: null };
    navigate('scan', {}, true);
  },
  'toggle-key': (el) => {
    const inp = $('#apiKeyInput');
    inp.type = inp.type === 'password' ? 'text' : 'password';
    el.innerHTML = icon(inp.type === 'password' ? 'eye' : 'eyeOff', 'sm');
  },
  'save-key': async (el) => {
    const key = clean($('#apiKeyInput').value);
    if (!key) { toast('Paste your Gemini API key first', 'error'); return; }
    const chosen = $('#modelSelect').value;
    el.disabled = true;
    el.innerHTML = `${icon('refresh')} Testing…`;
    try {
      const models = await listModels(key);
      settings.apiKey = key;
      if (models.length) {
        settings.models = models;
        settings.model = models.some((m) => m.id === chosen) ? chosen : pickBestModel(models);
      } else {
        settings.model = chosen;
      }
      toast('Connected to Gemini — you are ready to scan!', 'success');
      render({ ...current, keepScroll: true });
    } catch (e) {
      el.disabled = false;
      el.innerHTML = `${icon('check')} Save &amp; test connection`;
      if (e instanceof TypeError) errorDialog(new ApiError('Could not reach Google.', 'Check your internet connection.'));
      else confirmDialog({ title: e.message, message: e.hint || 'Please check the key and try again.', confirmText: 'OK', cancelText: 'Close', danger: true });
    }
  },
  'remove-key': async () => {
    const ok = await confirmDialog({ title: 'Remove API key?', message: 'You will need to add it again to scan new cards. Saved contacts are kept.', confirmText: 'Remove', danger: true, ic: 'key' });
    if (!ok) return;
    settings.apiKey = '';
    render({ ...current, keepScroll: true });
  },
  install: async () => {
    const p = state.installPrompt;
    if (!p) return;
    p.prompt();
    const { outcome } = await p.userChoice;
    state.installPrompt = null;
    if (outcome === 'accepted') toast('CardScan installed', 'success');
    render({ ...current, keepScroll: true });
  },
  'export-csv': () => {
    if (!state.cards.length) { toast('No contacts to export yet', 'error'); return; }
    const list = current.view === 'contacts' ? filteredCards() : state.cards;
    download(`CardScan_contacts_${new Date().toISOString().slice(0, 10)}.csv`, toCSV(list), 'text/csv;charset=utf-8');
    toast(`Exported ${list.length} contacts`, 'success');
  },
  'export-vcf': () => {
    if (!state.cards.length) { toast('No contacts to export yet', 'error'); return; }
    shareOrDownload(`CardScan_contacts_${new Date().toISOString().slice(0, 10)}.vcf`, state.cards.map(toVCard).join('\r\n'), 'text/vcard', 'CardScan contacts');
  },
  'clear-all': async () => {
    if (!state.cards.length) { toast('Nothing to delete'); return; }
    const ok = await confirmDialog({ title: `Delete all ${state.cards.length} contacts?`, message: 'This cannot be undone. Consider exporting to CSV first.', confirmText: 'Delete all', danger: true, ic: 'trash' });
    if (!ok) return;
    await db.clear();
    state.cards = [];
    toast('All contacts deleted', 'success');
    render({ ...current, keepScroll: true });
  },
};

document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-act]');
  if (!el || el.getAttribute('aria-disabled') === 'true') return;
  const fn = actions[el.dataset.act];
  if (fn) { e.preventDefault(); fn(el); }
});

/* ---------------- Inputs: camera, file, paste, drag & drop ---------------- */
['#cameraInput', '#fileInput'].forEach((sel) => {
  $(sel).addEventListener('change', (e) => { handleFile(e.target.files[0]); e.target.value = ''; });
});
document.addEventListener('paste', (e) => {
  if (current.view !== 'scan') return;
  const item = [...(e.clipboardData?.items || [])].find((i) => i.type.startsWith('image/'));
  if (item) { state.captureTarget = state.capture.front ? 'back' : 'front'; handleFile(item.getAsFile()); }
});
let dragDepth = 0;
document.addEventListener('dragenter', (e) => {
  if (!e.dataTransfer?.types?.includes('Files')) return;
  if (dragDepth++ === 0) document.body.insertAdjacentHTML('beforeend', '<div class="drop-hint" id="dropHint">Drop card image to scan</div>');
});
document.addEventListener('dragleave', () => { if (--dragDepth <= 0) { dragDepth = 0; $('#dropHint')?.remove(); } });
document.addEventListener('dragover', (e) => e.preventDefault());
document.addEventListener('drop', (e) => {
  e.preventDefault();
  dragDepth = 0;
  $('#dropHint')?.remove();
  const file = [...(e.dataTransfer?.files || [])].find((f) => f.type.startsWith('image/'));
  if (file) { state.captureTarget = state.capture.front && !state.capture.back ? 'back' : 'front'; handleFile(file); }
});

window.addEventListener('scroll', () => $('#appbar').classList.toggle('scrolled', window.scrollY > 4), { passive: true });
window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); state.installPrompt = e; if (current.view === 'settings') render({ ...current, keepScroll: true }); });
window.addEventListener('offline', () => toast('You are offline — saved contacts are still available'));

/* ---------------- Boot ---------------- */
(async function init() {
  $('#backBtn').innerHTML = icon('back');
  renderTabs();
  try {
    state.cards = (await db.all()) || [];
  } catch (e) {
    console.error(e);
    toast('Storage unavailable — contacts will not be saved', 'error', 5000);
  }
  const params = new URLSearchParams(location.search);
  const start = TOP.includes(params.get('view')) ? params.get('view') : 'scan';
  history.replaceState({ view: start }, '', location.pathname);
  render({ view: start });
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    navigator.serviceWorker.register('sw.js').catch((e) => console.warn('SW registration failed', e));
  }
  if (navigator.storage?.persist) navigator.storage.persist().catch(() => {});
})();
