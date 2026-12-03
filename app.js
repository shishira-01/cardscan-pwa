/* CardScan — Business Card Scanner (vanilla JS PWA, no build step) */
'use strict';

const APP_VERSION = '2.0.0';
const API_BASE = 'https://generativelanguage.googleapis.com/v1beta';

/* ---------------- Icons (Phosphor) ---------------- */
const ic = (n, cls = '') => `<svg class="i ${cls}" viewBox="0 0 256 256" fill="currentColor" aria-hidden="true" focusable="false">${(window.PH || {})[n] || ''}</svg>`;

/* ---------------- Helpers ---------------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const clean = (s) => String(s ?? '').replace(/\s+/g, ' ').trim();
const DAY = 86400000;
const nf = new Intl.NumberFormat();
const startOfDay = (t = Date.now()) => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); };
const atNineAM = (daysFromToday) => { const d = new Date(startOfDay() + daysFromToday * DAY + 12 * 3600000); d.setHours(9, 0, 0, 0); return d.getTime(); };
const localISODate = (t) => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

function initials(name) {
  const parts = clean(name).split(' ').filter((p) => /[\p{L}\p{N}]/u.test(p));
  if (!parts.length) return '?';
  return ((parts[0][0] || '') + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase();
}
const AVATAR_TONES = [['#DBEAFE', '#1E40AF'], ['#D1FAE5', '#065F46'], ['#FEF3C7', '#92400E'], ['#E0F2FE', '#075985'], ['#FFE4E6', '#9F1239'], ['#E2E8F0', '#334155'], ['#CCFBF1', '#115E59'], ['#FFEDD5', '#9A3412']];
function avatar(c, cls = '') {
  const name = displayName(c);
  let h = 0;
  for (const ch of name) h = (h * 31 + ch.codePointAt(0)) >>> 0;
  const [bg, fg] = AVATAR_TONES[h % AVATAR_TONES.length];
  return `<div class="avatar ${cls}" style="--av-bg:${bg};--av-fg:${fg}" aria-hidden="true">${esc(initials(name))}</div>`;
}
function relTime(ts) {
  const diff = (ts - Date.now()) / 1000;
  const rtf = new Intl.RelativeTimeFormat(undefined, { numeric: 'auto' });
  const abs = Math.abs(diff);
  if (abs < 60) return 'Just now';
  if (abs < 3600) return rtf.format(Math.round(diff / 60), 'minute');
  if (abs < 86400) return rtf.format(Math.round(diff / 3600), 'hour');
  if (abs < 86400 * 7) return rtf.format(Math.round(diff / 86400), 'day');
  return new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'short', year: 'numeric' }).format(ts);
}
const fullDate = (ts) => new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' }).format(ts);
const shortDate = (ts) => new Intl.DateTimeFormat(undefined, { weekday: 'short', day: 'numeric', month: 'short' }).format(ts);
function dueInfo(ts) {
  const days = Math.round((startOfDay(ts) - startOfDay()) / DAY);
  if (days < 0) return { label: `Overdue · ${shortDate(ts)}`, cls: 'over', days };
  if (days === 0) return { label: 'Today', cls: 'today', days };
  if (days === 1) return { label: 'Tomorrow', cls: '', days };
  if (days < 7) return { label: new Intl.DateTimeFormat(undefined, { weekday: 'long' }).format(ts), cls: '', days };
  return { label: shortDate(ts), cls: '', days };
}
function highlight(text, q) {
  const t = esc(text);
  if (!q) return t;
  const re = new RegExp(`(${esc(q).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'ig');
  return t.replace(re, '<mark>$1</mark>');
}
const displayName = (c) => c.fullName || c.company || c.emails?.[0] || 'Unnamed Contact';

/* ---------------- Settings ---------------- */
const store = {
  get(k, d) { try { const v = localStorage.getItem(`cs.${k}`); return v === null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { localStorage.setItem(`cs.${k}`, JSON.stringify(v)); },
};
function guessCountryCode() {
  const region = ((navigator.languages || [navigator.language])[0] || '').split('-')[1] || '';
  return ({ IN: '91', US: '1', CA: '1', GB: '44', AE: '971', SG: '65', AU: '61', DE: '49', FR: '33', SA: '966', NZ: '64', ZA: '27', MY: '60', JP: '81' })[region.toUpperCase()] || '';
}
const settings = {
  get apiKey() { return localStorage.getItem('cs.apiKey') || ''; },
  set apiKey(v) { v ? localStorage.setItem('cs.apiKey', v) : localStorage.removeItem('cs.apiKey'); },
  get tier() { return store.get('tier', 'balanced'); },
  set tier(v) { store.set('tier', v); },
  get models() { const m = store.get('models', []); return Array.isArray(m) ? m : []; },
  set models(v) { store.set('models', v); },
  get countryCode() { return String(store.get('cc', guessCountryCode()) ?? ''); },
  set countryCode(v) { store.set('cc', String(v).replace(/\D/g, '')); },
  get profile() { return { name: '', title: '', company: '', phone: '', ...store.get('profile', {}) }; },
  set profile(v) { store.set('profile', v); },
  get bothSides() { return store.get('bothSides', false); },
  set bothSides(v) { store.set('bothSides', !!v); },
  get inAppCamera() { return store.get('inAppCamera', true); },
  set inAppCamera(v) { store.set('inAppCamera', !!v); },
};

/* ---------------- Quality tiers → model resolution ---------------- */
const TIERS = [
  { id: 'fast', label: 'Fast', hint: 'Quickest' },
  { id: 'balanced', label: 'Balanced', hint: 'Recommended' },
  { id: 'accurate', label: 'Accurate', hint: 'Hard cards' },
];
const TIER_DEFAULTS = { fast: 'gemini-2.5-flash-lite', balanced: 'gemini-2.5-flash', accurate: 'gemini-2.5-pro' };
function bestOf(ids) {
  const score = (id) => (/(preview|exp)/.test(id) ? 0 : 1);
  return [...ids].sort((a, b) => score(b) - score(a) || b.localeCompare(a, undefined, { numeric: true }))[0];
}
function resolveModel(tier = settings.tier) {
  const ids = settings.models.map((m) => m.id);
  if (!ids.length) return TIER_DEFAULTS[tier] || TIER_DEFAULTS.balanced;
  if (ids.includes(TIER_DEFAULTS[tier])) return TIER_DEFAULTS[tier];
  const flash = ids.filter((id) => /flash/.test(id) && !/lite/.test(id));
  const pick = {
    fast: () => bestOf(ids.filter((id) => /flash-lite/.test(id))),
    balanced: () => (ids.includes('gemini-flash-latest') ? 'gemini-flash-latest' : bestOf(flash)),
    accurate: () => (ids.includes('gemini-pro-latest') ? 'gemini-pro-latest' : bestOf(ids.filter((id) => /pro/.test(id)))),
  };
  return pick[tier]?.() || pick.balanced() || bestOf(ids);
}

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
    putMany: (cs) => run('readwrite', (s) => { cs.forEach((c) => s.put(c)); }),
    del: (id) => run('readwrite', (s) => s.delete(id)),
    clear: () => run('readwrite', (s) => s.clear()),
  };
})();

/* ---------------- State ---------------- */
const STATUSES = [
  { id: 'new', label: 'New', color: '#64748B' },
  { id: 'contacted', label: 'Contacted', color: '#2563EB' },
  { id: 'qualified', label: 'Qualified', color: '#D97706' },
  { id: 'won', label: 'Won', color: '#059669' },
  { id: 'lost', label: 'Lost', color: '#94A3B8' },
];
const statusOf = (id) => STATUSES.find((s) => s.id === id) || STATUSES[0];
const statusPill = (id) => `<span class="status-pill st-${statusOf(id).id}">${statusOf(id).label}</span>`;

const state = {
  cards: [],
  capture: { front: null, back: null },
  captureTarget: 'front',
  draft: null,
  query: '',
  sort: 'newest',
  filter: 'all',
  installPrompt: null,
  abort: null,
};
const getCard = (id) => state.cards.find((c) => c.id === id);
const dueCards = () => state.cards.filter((c) => c.followUpAt && startOfDay(c.followUpAt) <= startOfDay());

/* ---------------- Image processing ---------------- */
function loadImage(file) {
  return new Promise((res, rej) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => { res(img); URL.revokeObjectURL(url); };
    img.onerror = () => { rej(new Error('That image couldn’t be read. Try a JPG or PNG photo.')); URL.revokeObjectURL(url); };
    img.src = url;
  });
}
function encode(src, sw, sh, max, quality, crop) {
  const cx = crop ? crop.x : 0, cy = crop ? crop.y : 0, cw = crop ? crop.w : sw, ch = crop ? crop.h : sh;
  const scale = Math.min(1, max / Math.max(cw, ch));
  const w = Math.round(cw * scale), h = Math.round(ch * scale);
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, w, h);
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(src, cx, cy, cw, ch, 0, 0, w, h);
  return c.toDataURL('image/jpeg', quality);
}
const toImages = (src, sw, sh, crop) => ({ full: encode(src, sw, sh, 1600, 0.88, crop), thumb: encode(src, sw, sh, 480, 0.8, crop) });
async function processFile(file) {
  if (file.type && !file.type.startsWith('image/')) throw new Error('Choose an image file (JPG or PNG).');
  const img = await loadImage(file);
  return toImages(img, img.naturalWidth, img.naturalHeight);
}

/* ---------------- AI engine ---------------- */
class AppError extends Error { constructor(message, hint) { super(message); this.hint = hint; } }

const EXTRACT_PROMPT = `You are an expert business-card data extraction engine.
Extract the contact information printed on the business card image(s). The first image is the FRONT; a second image, if present, is the BACK of the same card.

Rules:
- Only return information actually visible on the card. Never invent or guess values. Use "" (or []) when a field is absent.
- fullName: the person's name as printed (proper case if the card uses ALL CAPS). Also split into firstName / lastName.
- jobTitle: designation (e.g. "Senior Sales Manager"). department: only if printed separately.
- company: organisation name; prefer the full brand name shown.
- emails: all email addresses, lowercase.
- phones: every number with a type of "mobile", "work", "fax", "home" or "other" (M/Mob/Cell → mobile; T/Tel/Off/Office/Direct → work; F → fax). Keep the country code if printed and format readably (e.g. "+91 98450 12345"). Do not merge different numbers.
- website: as printed (no "http://" needed). linkedin: LinkedIn URL or handle if printed.
- otherLinks: any other social handles or URLs.
- address: full postal address on one line, comma-separated.
- If the card is not in English, keep names as printed.
- isBusinessCard: false if the image clearly is not a business card.
- summary: one short neutral line about who this is, e.g. "Sales Manager at Acme Corp, Bengaluru". "" if unknown.
- lowConfidence: list the field names (as used in this schema) you are unsure about because they are blurry, cut off or ambiguous. [] if all are clear.`;

const EXTRACT_SCHEMA = {
  type: 'OBJECT',
  properties: {
    isBusinessCard: { type: 'BOOLEAN' },
    fullName: { type: 'STRING' }, firstName: { type: 'STRING' }, lastName: { type: 'STRING' },
    jobTitle: { type: 'STRING' }, department: { type: 'STRING' }, company: { type: 'STRING' },
    emails: { type: 'ARRAY', items: { type: 'STRING' } },
    phones: { type: 'ARRAY', items: { type: 'OBJECT', properties: { type: { type: 'STRING' }, number: { type: 'STRING' } }, required: ['type', 'number'] } },
    website: { type: 'STRING' }, linkedin: { type: 'STRING' },
    otherLinks: { type: 'ARRAY', items: { type: 'STRING' } },
    address: { type: 'STRING' }, summary: { type: 'STRING' },
    lowConfidence: { type: 'ARRAY', items: { type: 'STRING' } },
  },
  required: ['isBusinessCard', 'fullName', 'jobTitle', 'company', 'emails', 'phones', 'website', 'address'],
};

function genConfig(model, schema, temperature) {
  const cfg = { responseMimeType: 'application/json', responseSchema: schema };
  if (/gemini-3/.test(model)) cfg.thinkingConfig = { thinkingLevel: 'low' };
  else {
    cfg.temperature = temperature;
    if (/flash/.test(model)) cfg.thinkingConfig = { thinkingBudget: 0 };
  }
  return cfg;
}

async function errorFrom(res) {
  let msg = '';
  try { msg = (await res.json())?.error?.message || ''; } catch { /* ignore */ }
  const s = res.status;
  if (s === 400 && /api key/i.test(msg)) return new AppError('The API key isn’t valid.', 'Check the key in Settings → AI Engine, then try again.');
  if (s === 400) return new AppError('The AI engine couldn’t process this request.', 'Try again with a clearer photo.');
  if (s === 401 || s === 403) return new AppError('Access denied by the AI engine.', 'Make sure the API key is enabled for this service.');
  if (s === 404) return new AppError('This recognition mode isn’t available.', 'Choose another quality mode in Settings → AI Engine.');
  if (s === 429) return new AppError('Too many requests right now.', 'Wait a few seconds, then try again.');
  if (s >= 500) return new AppError('The AI engine is busy.', 'Try again in a moment.');
  return new AppError(`Request failed (${s}).`, 'Try again in a moment.');
}

function aiFetch(path, init = {}, key = settings.apiKey) {
  return fetch(`${API_BASE}/${path}`, { ...init, headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key } });
}

async function aiGenerate(parts, schema, { signal, temperature = 0.1 } = {}) {
  const model = resolveModel();
  const body = { contents: [{ role: 'user', parts }], generationConfig: genConfig(model, schema, temperature) };
  let res;
  for (let attempt = 0; attempt < 3; attempt++) {
    res = await aiFetch(`models/${encodeURIComponent(model)}:generateContent`, { method: 'POST', body: JSON.stringify(body), signal });
    if (res.ok) break;
    if (res.status === 400 && body.generationConfig.thinkingConfig) {
      const txt = await res.clone().text();
      if (/thinking/i.test(txt)) { delete body.generationConfig.thinkingConfig; continue; }
    }
    if ((res.status >= 500 || res.status === 429) && attempt < 2) { await sleep(1200 * (attempt + 1)); continue; }
    break;
  }
  if (!res.ok) throw await errorFrom(res);
  const data = await res.json();
  const cand = data.candidates?.[0];
  if (!cand) throw new AppError('No result was returned.', 'Try again with a clearer photo.');
  const text = (cand.content?.parts || []).filter((p) => !p.thought).map((p) => p.text || '').join('').trim();
  try {
    return JSON.parse(text.replace(/^```(?:json)?\s*|\s*```$/g, ''));
  } catch {
    throw new AppError('The result couldn’t be read.', 'Try again with a clearer, well-lit photo.');
  }
}

function extractCard(images, signal) {
  const parts = [{ text: EXTRACT_PROMPT }];
  images.forEach((dataUrl, i) => {
    parts.push({ text: i === 0 ? 'FRONT:' : 'BACK:' });
    parts.push({ inline_data: { mime_type: 'image/jpeg', data: dataUrl.split(',')[1] } });
  });
  return aiGenerate(parts, EXTRACT_SCHEMA, { signal });
}

function draftMessage(c, { channel, tone }) {
  const p = settings.profile;
  const sender = [p.name, p.title, p.company].filter(Boolean).join(', ');
  const kind = { email: 'email', whatsapp: 'WhatsApp message', linkedin: 'LinkedIn message' }[channel];
  const limits = { email: 'under 130 words', whatsapp: 'under 60 words, conversational, no subject', linkedin: 'under 70 words, no subject' };
  const prompt = `Write a ${tone} follow-up ${kind} to a new business contact.
Recipient: ${displayName(c)}${c.jobTitle ? `, ${c.jobTitle}` : ''}${c.company ? ` at ${c.company}` : ''}.
${c.event ? `We met at: ${c.event}.` : 'We recently exchanged business cards.'}
${c.notes ? `Context / notes: ${c.notes}` : ''}
Sender: ${sender || 'unknown — do not sign with a name'}.${p.phone ? ` Sender phone: ${p.phone}.` : ''}
Requirements: ${limits[channel]}; warm, specific, professional; one clear next step (e.g. a short call). Never use placeholders like [Name] or [Company]. Address the recipient by first name.
Return JSON with "subject" (email only, otherwise "") and "body".`;
  return aiGenerate([{ text: prompt }], { type: 'OBJECT', properties: { subject: { type: 'STRING' }, body: { type: 'STRING' } }, required: ['subject', 'body'] }, { temperature: 0.7 });
}

async function listModels(key) {
  const res = await aiFetch('models?pageSize=200', {}, key);
  if (!res.ok) throw await errorFrom(res);
  const data = await res.json();
  const skip = /(embedding|tts|image|audio|live|aqa|learnlm|gemma|robotics|computer-use|native|veo|imagen|nano|banana|-exp)/i;
  return (data.models || [])
    .filter((m) => (m.supportedGenerationMethods || []).includes('generateContent'))
    .map((m) => ({ id: m.name.replace(/^models\//, '') }))
    .filter((m) => m.id.startsWith('gemini') && !skip.test(m.id));
}

/* ---------------- Normalisation ---------------- */
const PHONE_TYPES = ['mobile', 'work', 'fax', 'home', 'other'];
function normalizeExtract(d = {}) {
  const s = (v) => clean(typeof v === 'string' ? v : '');
  const uniq = (arr) => [...new Set(arr.filter(Boolean))];
  const emails = uniq((Array.isArray(d.emails) ? d.emails : []).map((e) => s(e).toLowerCase().replace(/^mailto:/, '')));
  const seen = new Set();
  const phones = (Array.isArray(d.phones) ? d.phones : [])
    .map((p) => ({ type: PHONE_TYPES.includes(String(p?.type).toLowerCase()) ? String(p.type).toLowerCase() : 'other', number: s(p?.number) }))
    .filter((p) => { const k = p.number.replace(/\D/g, ''); if (!k || seen.has(k)) return false; seen.add(k); return true; });
  return {
    fullName: s(d.fullName) || clean(`${s(d.firstName)} ${s(d.lastName)}`),
    firstName: s(d.firstName), lastName: s(d.lastName),
    jobTitle: s(d.jobTitle), department: s(d.department), company: s(d.company),
    emails, phones,
    website: s(d.website).replace(/^https?:\/\//i, '').replace(/\/$/, ''),
    linkedin: s(d.linkedin),
    otherLinks: uniq((Array.isArray(d.otherLinks) ? d.otherLinks : []).map(s)),
    address: s(d.address), summary: s(d.summary),
    lowConfidence: Array.isArray(d.lowConfidence) ? d.lowConfidence.map(String) : [],
    isBusinessCard: d.isBusinessCard !== false,
  };
}
const emptyCard = () => ({
  fullName: '', firstName: '', lastName: '', jobTitle: '', department: '', company: '',
  emails: [], phones: [], website: '', linkedin: '', otherLinks: [], address: '', summary: '',
  event: '', notes: '', tags: [], favorite: false, images: [], status: 'new', followUpAt: null, followUpNote: '', needsReview: false,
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
const primaryPhone = (c) => c.phones.find((p) => p.type === 'mobile') || c.phones[0];
const cap = (s) => s[0].toUpperCase() + s.slice(1);

function splitName(c) {
  if (c.firstName || c.lastName) return [c.firstName || '', c.lastName || ''];
  const p = clean(c.fullName).split(' ');
  return p.length > 1 ? [p.slice(0, -1).join(' '), p[p.length - 1]] : [p[0] || '', ''];
}
const vEsc = (s) => String(s || '').replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/([,;])/g, '\\$1');
function toVCard(c, { withNote = true } = {}) {
  const [first, last] = splitName(c);
  const telType = { mobile: 'CELL', work: 'WORK', fax: 'FAX', home: 'HOME', other: 'VOICE' };
  const lines = ['BEGIN:VCARD', 'VERSION:3.0', `N:${vEsc(last)};${vEsc(first)};;;`, `FN:${vEsc(displayName(c))}`];
  if (c.company || c.department) lines.push(`ORG:${vEsc(c.company)}${c.department ? `;${vEsc(c.department)}` : ''}`);
  if (c.jobTitle) lines.push(`TITLE:${vEsc(c.jobTitle)}`);
  (c.phones || []).forEach((p) => lines.push(`TEL;TYPE=${telType[p.type] || 'VOICE'}:${p.number}`));
  (c.emails || []).forEach((e) => lines.push(`EMAIL;TYPE=INTERNET,WORK:${e}`));
  if (c.website) lines.push(`URL:${urlHref(c.website)}`);
  if (c.linkedin && withNote) lines.push(`X-SOCIALPROFILE;TYPE=linkedin:${linkedinHref(c.linkedin)}`);
  if (c.address) lines.push(`ADR;TYPE=WORK:;;${vEsc(c.address)};;;;`);
  if (withNote) {
    const note = [c.event && `Met at: ${c.event}`, c.notes, (c.tags || []).length && `Tags: ${c.tags.join(', ')}`].filter(Boolean).join('\n');
    if (note) lines.push(`NOTE:${vEsc(note)}`);
  }
  lines.push('END:VCARD');
  return lines.join('\r\n');
}
function toCSV(cards) {
  const cols = ['Full Name', 'First Name', 'Last Name', 'Job Title', 'Department', 'Company', 'Email 1', 'Other Emails', 'Mobile', 'Work Phone', 'Other Phones', 'Website', 'LinkedIn', 'Address', 'Lead Status', 'Follow-up Date', 'Met At', 'Notes', 'Tags', 'Favorite', 'Scanned On'];
  const q = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const rows = cards.map((c) => {
    const [first, last] = splitName(c);
    const pick = (t) => c.phones.filter((p) => p.type === t).map((p) => p.number).join('; ');
    const other = c.phones.filter((p) => !['mobile', 'work'].includes(p.type)).map((p) => `${p.type}: ${p.number}`).join('; ');
    return [c.fullName, first, last, c.jobTitle, c.department, c.company, c.emails[0], c.emails.slice(1).join('; '), pick('mobile'), pick('work'), other,
      c.website, c.linkedin, c.address, statusOf(c.status).label, c.followUpAt ? localISODate(c.followUpAt) : '',
      c.event, c.notes, (c.tags || []).join(', '), c.favorite ? 'Yes' : '', new Date(c.createdAt).toISOString()].map(q).join(',');
  });
  return `\uFEFF${[cols.map(q).join(','), ...rows].join('\r\n')}`;
}
function toICS(c) {
  const fmt = (t) => new Date(t).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const icsEsc = (s) => String(s || '').replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/([,;])/g, '\\$1');
  const p = primaryPhone(c);
  const desc = [c.followUpNote, [c.jobTitle, c.company].filter(Boolean).join(', '), p && `Phone: ${p.number}`, c.emails[0] && `Email: ${c.emails[0]}`, c.event && `Met at: ${c.event}`].filter(Boolean).join('\n');
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//CardScan//EN', 'BEGIN:VEVENT', `UID:${c.id}-${c.followUpAt}@cardscan`, `DTSTAMP:${fmt(Date.now())}`,
    `DTSTART:${fmt(c.followUpAt)}`, `DTEND:${fmt(c.followUpAt + 30 * 60000)}`, `SUMMARY:${icsEsc(`Follow up: ${displayName(c)}${c.company && c.fullName ? ` (${c.company})` : ''}`)}`,
    `DESCRIPTION:${icsEsc(desc)}`, 'BEGIN:VALARM', 'TRIGGER:-PT15M', 'ACTION:DISPLAY', 'DESCRIPTION:Follow-up reminder', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
}
const fileSafe = (s) => clean(s).replace(/[^\p{L}\p{N} _-]/gu, '').replace(/\s+/g, '_').slice(0, 60) || 'contact';
const today = () => localISODate(Date.now());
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
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file], title }); return; } catch (e) { if (e.name === 'AbortError') return; }
  }
  download(name, content, type);
  toast(`Downloaded ${name}`, 'success');
}

/* ---------------- UI primitives ---------------- */
function toast(msg, type = 'info', { ms = 3000, action } = {}) {
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  el.innerHTML = `${ic(type === 'success' ? 'check-circle' : type === 'error' ? 'warning-circle' : 'info')}<span>${esc(msg)}</span>${action ? `<button type="button">${esc(action.label)}</button>` : ''}`;
  $('#toasts').appendChild(el);
  const remove = () => { el.classList.add('out'); setTimeout(() => el.remove(), 220); };
  if (action) $('button', el).addEventListener('click', () => { action.run(); remove(); });
  setTimeout(remove, action ? Math.max(ms, 6000) : ms);
}

/* Overlay management. Sheets, camera and lightbox get a history entry so the
   hardware/browser Back button closes them instead of leaving the screen. */
let modalOpen = false;
let modalCloseResolve = null;
let modalCleanup = null;
function showOverlay(html, { modal = false, onScrim, cleanup } = {}) {
  if (modalCleanup) { const fn = modalCleanup; modalCleanup = null; fn(); }
  const ov = $('#overlay');
  ov.innerHTML = html;
  const root = ov.firstElementChild;
  if (onScrim) root.addEventListener('click', (e) => { if (e.target === root) onScrim(); });
  modalCleanup = cleanup || null;
  if (modal && !modalOpen) { history.pushState({ ...current, modal: true }, ''); modalOpen = true; }
  return root;
}
function clearOverlay() {
  $('#overlay').innerHTML = '';
  if (modalCleanup) { const fn = modalCleanup; modalCleanup = null; fn(); }
}
function closeModal() {
  return new Promise((res) => {
    clearOverlay();
    if (!modalOpen) { res(); return; }
    modalOpen = false;
    modalCloseResolve = res;
    history.back();
  });
}
function sheet(inner, label) {
  return showOverlay(`<div class="scrim sheet-scrim"><div class="sheet" role="dialog" aria-modal="true" aria-label="${esc(label)}"><div class="grabber"></div>${inner}</div></div>`, { modal: true, onScrim: closeModal });
}

function confirmDialog({ title, message, confirmText = 'Confirm', cancelText = 'Cancel', danger = false, icon = 'warning-circle' }) {
  return new Promise((resolve) => {
    const done = (v) => { clearOverlay(); document.removeEventListener('keydown', onKey); resolve(v); };
    const onKey = (e) => { if (e.key === 'Escape') done(null); };
    document.addEventListener('keydown', onKey);
    const el = showOverlay(`<div class="scrim"><div class="dialog" role="alertdialog" aria-modal="true" aria-labelledby="dlgT" aria-describedby="dlgM">
      <div class="d-ic ${danger ? 'red' : ''}">${ic(icon, 'lg')}</div>
      <h3 id="dlgT">${esc(title)}</h3><p id="dlgM">${esc(message)}</p>
      <div class="btn-row"><button class="btn secondary" data-v="0">${esc(cancelText)}</button>
      <button class="btn ${danger ? 'danger-solid' : 'primary'}" data-v="1">${esc(confirmText)}</button></div></div></div>`, { onScrim: () => done(null) });
    $$('[data-v]', el).forEach((b) => b.addEventListener('click', (e) => { e.stopPropagation(); done(b.dataset.v === '1'); }));
    $('[data-v="1"]', el).focus();
  });
}
function errorDialog(err) {
  return confirmDialog({ title: err.message || 'Something went wrong', message: err.hint || 'Try again in a moment.', confirmText: 'OK', cancelText: 'Open Settings', icon: 'warning-circle', danger: true })
    .then((ok) => { if (ok === false) navigate('settings'); });
}
function lightbox(src) {
  const el = showOverlay(`<div class="lightbox" role="dialog" aria-modal="true" aria-label="Card image"><button class="icon-btn" aria-label="Close">${ic('x')}</button><img src="${src}" alt="Business card"></div>`, { modal: true });
  el.addEventListener('click', closeModal);
}

/* ---------------- Router ---------------- */
let current = { view: 'home' };
const TOP = ['home', 'contacts', 'followups', 'settings'];
function urlFor(st) {
  const p = new URLSearchParams();
  if (st.view !== 'home') p.set('view', st.view);
  if (st.id) p.set('id', st.id);
  const qs = p.toString();
  return location.pathname + (qs ? `?${qs}` : '');
}
function navigate(view, params = {}, replace = false) {
  const st = { view, ...params };
  if (replace) history.replaceState(st, '', urlFor(st)); else history.pushState(st, '', urlFor(st));
  render(st);
}
window.addEventListener('popstate', (e) => {
  if (modalCloseResolve) { const r = modalCloseResolve; modalCloseResolve = null; r(); return; }
  if (modalOpen) { modalOpen = false; clearOverlay(); return; }
  clearOverlay();
  render(e.state || { view: 'home' });
});
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && modalOpen) closeModal(); });

function render(st = current) {
  current = st;
  const { view } = st;
  const isTop = TOP.includes(view);
  const main = $('#main');
  $('#tabbar').hidden = !isTop;
  main.classList.toggle('no-tabbar', !isTop);
  $('#backBtn').hidden = isTop;
  $('#brand').hidden = view !== 'home';
  const titles = { contacts: 'Contacts', followups: 'Follow-ups', settings: 'Settings', review: st.edit ? 'Edit Contact' : 'Review Details', detail: 'Contact' };
  const titleEl = $('#appbarTitle');
  titleEl.hidden = view === 'home';
  titleEl.textContent = titles[view] ?? '';
  $('#appbarActions').innerHTML = '';
  renderTabs();

  const views = { home: renderHome, contacts: renderContacts, followups: renderFollowups, settings: renderSettings, review: renderReview, detail: renderDetail };
  main.innerHTML = `<div class="view">${(views[view] || renderHome)(st)}</div>`;
  afterRender[view]?.(st);
  if (!st.keepScroll) window.scrollTo(0, 0);
  updateAppBadge();
}
const afterRender = {};
const rerender = () => render({ ...current, keepScroll: true });

function renderTabs() {
  const due = dueCards().length;
  const tab = (id, icon, label, badge = '') => {
    const on = current.view === id;
    return `<button class="tab" data-tab="${id}" ${on ? 'aria-current="page"' : ''}>${ic(on && window.PH[`${icon}-fill`] ? `${icon}-fill` : icon)}<span>${label}</span>${badge}</button>`;
  };
  $('#tabbar').innerHTML = [
    tab('home', 'house', 'Home'),
    tab('contacts', 'address-book', 'Contacts'),
    `<button class="tab fab" data-act="scan-now" aria-label="Scan a card"><span class="fab-btn">${ic('scan')}</span><span aria-hidden="true">Scan</span></button>`,
    tab('followups', 'bell', 'Follow-ups', due ? `<span class="badge">${due > 99 ? '99+' : due}<span class="sr-only"> due</span></span>` : ''),
    tab('settings', 'gear-six', 'Settings'),
  ].join('');
}
function updateAppBadge() {
  const n = dueCards().length;
  try {
    if (n && navigator.setAppBadge) navigator.setAppBadge(n).catch(() => {});
    else if (!n && navigator.clearAppBadge) navigator.clearAppBadge().catch(() => {});
  } catch { /* unsupported */ }
}

/* ---------------- View: Home ---------------- */
function greeting() {
  const h = new Date().getHours();
  const name = clean(settings.profile.name).split(' ')[0];
  return `${h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'}${name ? `, ${esc(name)}` : ''}`;
}
function renderHome() {
  const { front, back } = state.capture;
  const weekAgo = Date.now() - 7 * DAY;
  const companies = new Set(state.cards.map((c) => clean(c.company).toLowerCase()).filter(Boolean)).size;
  const due = dueCards().sort((a, b) => a.followUpAt - b.followUpAt);
  const recent = [...state.cards].sort((a, b) => b.createdAt - a.createdAt).slice(0, 4);
  const total = state.cards.length;

  const banner = settings.apiKey ? '' : `
    <div class="setup-banner">
      <div class="ic">${ic('key')}</div>
      <div class="body"><b>Connect the AI Engine</b><span>Add your API key once to start scanning.</span></div>
      <button class="btn sm primary" data-act="go-settings">Set Up</button>
    </div>`;

  const capture = front ? `
    <div class="card capture">
      <div class="capture-head"><h3>Ready to Scan</h3><button class="link-btn" data-act="reset-capture">${ic('arrow-counter-clockwise', 'sm')} Start Over</button></div>
      <div class="slots">
        <div class="slot filled"><img src="${front.thumb}" alt="Front of card" width="300" height="188"><span class="tag-label">FRONT</span>
          <button class="slot-x" data-act="remove-slot" data-slot="front" aria-label="Remove front image">${ic('x', 'sm')}</button></div>
        ${back ? `<div class="slot filled"><img src="${back.thumb}" alt="Back of card" width="300" height="188"><span class="tag-label">BACK</span>
          <button class="slot-x" data-act="remove-slot" data-slot="back" aria-label="Remove back image">${ic('x', 'sm')}</button></div>`
        : `<div class="slot"><button class="slot-empty" data-act="add-back">${ic('plus', 'lg')}<span>Add Back Side</span><small>Optional</small></button></div>`}
      </div>
      <button class="btn lg primary block" data-act="extract">${ic('sparkle')} Extract Details</button>
    </div>` : `
    <section class="hero" aria-labelledby="heroT">
      <div class="hero-top">
        <div class="hero-art" aria-hidden="true"><div class="mc"><i></i><b></b><b></b></div><span class="br tl"></span><span class="br tr"></span><span class="br bl"></span><span class="br br2"></span><div class="beam"></div></div>
        <div><h2 id="heroT">Scan a Business Card</h2><p>Capture contact details in seconds with AI-powered recognition.</p></div>
      </div>
      <div class="hero-actions">
        <button class="btn lg white" data-act="scan-now">${ic('camera')} Scan Card</button>
        <button class="btn lg on-dark" data-act="upload">${ic('image')} Upload</button>
        <button class="btn lg on-dark" data-act="batch">${ic('stack')} Batch</button>
      </div>
    </section>`;

  const kpis = `
    <div class="kpis">
      <button class="card kpi" data-act="go-contacts"><span class="kpi-ic">${ic('address-book')}</span><span class="v">${nf.format(total)}</span><span class="l">Contacts</span></button>
      <div class="card kpi"><span class="kpi-ic green">${ic('trend-up')}</span><span class="v">${nf.format(state.cards.filter((c) => c.createdAt > weekAgo).length)}</span><span class="l">Added This Week</span></div>
      <button class="card kpi" data-act="go-followups"><span class="kpi-ic amber">${ic('bell')}</span><span class="v">${nf.format(due.length)}</span><span class="l">Follow-ups Due</span></button>
      <div class="card kpi"><span class="kpi-ic slate">${ic('buildings')}</span><span class="v">${nf.format(companies)}</span><span class="l">Companies</span></div>
    </div>`;

  const counts = STATUSES.map((s) => ({ ...s, n: state.cards.filter((c) => (c.status || 'new') === s.id).length }));
  const pipeline = total ? `
    <div class="section">
      <div class="section-head"><h3 class="section-title">Lead Pipeline</h3></div>
      <div class="card pipeline">
        <div class="pipe-bar" role="img" aria-label="${counts.map((s) => `${s.label}: ${s.n}`).join(', ')}">${counts.filter((s) => s.n).map((s) => `<span style="flex:${s.n};background:${s.color}"></span>`).join('')}</div>
        <div class="pipe-legend">${counts.map((s) => `<button data-act="filter-status" data-f="${s.id}"><span class="dot" style="background:${s.color}"></span>${s.label}<b>${s.n}</b></button>`).join('')}</div>
      </div>
    </div>` : '';

  const dueBlock = due.length ? `
    <div class="section">
      <div class="section-head"><h3 class="section-title">Follow-ups Due <span class="count-pill">${due.length}</span></h3><button class="link-btn" data-act="go-followups">View All ${ic('caret-right', 'sm')}</button></div>
      <div class="card list">${due.slice(0, 3).map((c) => contactRow(c)).join('')}</div>
    </div>` : '';

  const recentBlock = recent.length ? `
    <div class="section">
      <div class="section-head"><h3 class="section-title">Recent Scans</h3><button class="link-btn" data-act="go-contacts">View All ${ic('caret-right', 'sm')}</button></div>
      <div class="card list">${recent.map((c) => contactRow(c)).join('')}</div>
    </div>` : '';

  const greet = `<div class="greet"><p class="hello">${greeting()}</p><p class="sub">${esc(new Intl.DateTimeFormat(undefined, { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date()))}</p></div>`;
  return `${greet}${banner}${capture}${kpis}${dueBlock}${pipeline}${recentBlock}`;
}

function contactRow(c, q = '') {
  const sub = [c.jobTitle, c.company].filter(Boolean).join(' · ') || c.emails?.[0] || c.phones?.[0]?.number || '';
  const thumb = c.images?.[0]?.thumb;
  const due = c.followUpAt ? dueInfo(c.followUpAt) : null;
  return `<button class="row" data-act="open" data-id="${c.id}">
    ${avatar(c)}
    <div class="body">
      <div class="t"><span>${highlight(displayName(c), q)}</span>${c.favorite ? ic('star-fill', 'sm star') : ''}</div>
      <div class="s">${highlight(sub, q)}</div>
      <div class="d">${statusPill(c.status)}${c.needsReview ? '<span class="status-pill st-qualified">Needs Review</span>' : ''}${due ? `<span class="due ${due.cls}">${ic('bell', 'sm')}${esc(due.label)}</span>` : `<span>${esc(relTime(c.createdAt))}</span>`}</div>
    </div>
    ${thumb ? `<img class="thumb" src="${thumb}" alt="" width="60" height="38" loading="lazy">` : ''}
    ${ic('caret-right', 'sm chev')}
  </button>`;
}

/* ---------------- View: Contacts ---------------- */
function matchesFilter(c, f) {
  if (f === 'all') return true;
  if (f === 'fav') return c.favorite;
  if (f === 'review') return c.needsReview;
  return (c.status || 'new') === f;
}
function filteredCards() {
  const q = state.query.trim().toLowerCase();
  let list = state.cards.filter((c) => matchesFilter(c, state.filter));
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
      <div class="ic">${ic('address-book', 'xl')}</div>
      <h3>No Contacts Yet</h3>
      <p>Scan your first business card and it will appear here.</p>
      <button class="btn primary" data-act="scan-now">${ic('camera')} Scan a Card</button>
    </div>`;
  }
  const n = (f) => state.cards.filter((c) => matchesFilter(c, f)).length;
  const chip = (f, label, icon = '') => {
    const count = n(f);
    if (!count && !['all', 'fav'].includes(f) && state.filter !== f) return '';
    return `<button class="chip" data-act="filter" data-f="${f}" aria-pressed="${state.filter === f}">${icon}${label} <span class="n">${count}</span></button>`;
  };
  return `
    <div class="toolbar">
      <label class="search"><span class="sr-only">Search contacts</span>${ic('magnifying-glass')}<input id="searchInput" type="search" name="search" placeholder="Search name, company, phone…" value="${esc(state.query)}" autocomplete="off" spellcheck="false"></label>
      <label><span class="sr-only">Sort contacts</span><select class="select-pill" id="sortSelect" name="sort">
        ${[['newest', 'Newest'], ['oldest', 'Oldest'], ['name', 'Name A–Z'], ['company', 'Company']].map(([v, l]) => `<option value="${v}" ${state.sort === v ? 'selected' : ''}>${l}</option>`).join('')}
      </select></label>
    </div>
    <div class="chips" role="toolbar" aria-label="Filter contacts">
      ${chip('all', 'All')}${chip('review', 'Needs Review', ic('warning', 'sm'))}${chip('fav', 'Favorites', ic('star', 'sm'))}
      ${STATUSES.map((s) => chip(s.id, s.label, `<span class="dot" style="background:${s.color}"></span>`)).join('')}
    </div>
    <div id="listWrap">${contactListHTML()}</div>`;
}
function contactListHTML() {
  const list = filteredCards();
  const q = state.query.trim();
  if (!list.length) {
    return `<div class="card empty"><div class="ic">${ic('magnifying-glass', 'xl')}</div><h3>No Matches</h3><p>${q ? `Nothing found for “${esc(q)}”.` : 'No contacts in this view yet.'}</p></div>`;
  }
  return `<div class="list-meta"><span class="num">${nf.format(list.length)} contact${list.length === 1 ? '' : 's'}</span>
      <button class="link-btn" data-act="export-csv">${ic('file-csv', 'sm')} Export CSV</button></div>
    <div class="card list">${list.map((c) => contactRow(c, q)).join('')}</div>`;
}
afterRender.contacts = () => {
  const input = $('#searchInput');
  if (!input) return;
  input.addEventListener('input', () => { state.query = input.value; $('#listWrap').innerHTML = contactListHTML(); });
  $('#sortSelect').addEventListener('change', (e) => { state.sort = e.target.value; $('#listWrap').innerHTML = contactListHTML(); });
};

/* ---------------- View: Follow-ups ---------------- */
function renderFollowups() {
  const withDate = state.cards.filter((c) => c.followUpAt).sort((a, b) => a.followUpAt - b.followUpAt);
  if (!withDate.length) {
    return `<div class="card empty">
      <div class="ic">${ic('calendar-check', 'xl')}</div>
      <h3>No Follow-ups Scheduled</h3>
      <p>Open a contact and tap “Set Follow-up” so you never lose a lead after an event.</p>
      <button class="btn secondary" data-act="go-contacts">${ic('address-book')} Browse Contacts</button>
    </div>`;
  }
  const groups = [
    ['Overdue', withDate.filter((c) => dueInfo(c.followUpAt).days < 0)],
    ['Today', withDate.filter((c) => dueInfo(c.followUpAt).days === 0)],
    ['Upcoming', withDate.filter((c) => dueInfo(c.followUpAt).days > 0)],
  ].filter(([, l]) => l.length);
  return groups.map(([title, list], gi) => `
    <div class="section" style="margin-top:${gi ? 24 : 8}px">
      <div class="section-head"><h3 class="section-title">${title} <span class="count-pill">${list.length}</span></h3></div>
      <div class="card list">${list.map((c) => `<div class="row-wrap">${contactRow(c)}<button class="icon-btn done-btn" data-act="fu-done" data-id="${c.id}" aria-label="Mark follow-up with ${esc(displayName(c))} as done">${ic('check-circle', 'md')}</button></div>`).join('')}</div>
    </div>`).join('');
}

/* ---------------- View: Detail ---------------- */
function renderDetail({ id }) {
  const c = getCard(id);
  if (!c) return `<div class="card empty"><h3>Contact Not Found</h3><p>It may have been deleted.</p><button class="btn secondary" data-act="go-contacts">Back to Contacts</button></div>`;
  $('#appbarActions').innerHTML = `
    <button class="icon-btn" data-act="toggle-fav" data-id="${c.id}" aria-pressed="${!!c.favorite}" aria-label="Favorite">${ic(c.favorite ? 'star-fill' : 'star')}</button>
    <button class="icon-btn" data-act="edit" data-id="${c.id}" aria-label="Edit contact">${ic('pencil-simple')}</button>`;

  const mobile = primaryPhone(c);
  const qa = (icon, label, href, cls = '') => href
    ? `<a class="qa ${cls}" href="${esc(href)}" ${/^https?:/.test(href) ? 'target="_blank" rel="noopener"' : ''}>${ic(icon, 'md')}<span>${label}</span></a>`
    : `<span class="qa disabled ${cls}" aria-hidden="true">${ic(icon, 'md')}<span>${label}</span></span>`;

  const rows = [];
  c.phones.forEach((p) => rows.push(infoRow('phone', cap(p.type), p.number, telHref(p.number))));
  c.emails.forEach((e) => rows.push(infoRow('envelope-simple', 'Email', e, `mailto:${e}`)));
  if (c.website) rows.push(infoRow('globe', 'Website', c.website, urlHref(c.website)));
  if (c.linkedin) rows.push(infoRow('linkedin-logo', 'LinkedIn', c.linkedin.replace(/^https?:\/\/(www\.)?/, ''), linkedinHref(c.linkedin)));
  (c.otherLinks || []).forEach((l) => rows.push(infoRow('globe', 'Link', l, /\./.test(l) ? urlHref(l) : '')));
  if (c.address) rows.push(infoRow('map-pin', 'Address', c.address, mapHref(c.address)));
  if (c.department) rows.push(infoRow('buildings', 'Department', c.department));

  const due = c.followUpAt ? dueInfo(c.followUpAt) : null;
  const dueText = due ? (due.cls === 'over' ? `Overdue — ${shortDate(c.followUpAt)}` : due.days > 1 ? shortDate(c.followUpAt) : `${due.label}, ${shortDate(c.followUpAt)}`) : 'Not scheduled';
  const fu = `
    <div class="card">
      <div class="fu ${due ? (due.cls === 'over' ? 'over' : '') : 'none'}">
        <div class="ic">${ic(due ? 'bell' : 'calendar-plus')}</div>
        <div class="body"><div class="k">Follow-up</div><div class="v">${esc(dueText)}</div>
          ${c.followUpNote ? `<div class="n">${esc(c.followUpNote)}</div>` : ''}</div>
        ${due ? '' : `<button class="btn sm soft" data-act="fu-set" data-id="${c.id}">Set Follow-up</button>`}
      </div>
      ${due ? `<div class="fu-actions">
        <button class="btn sm primary" data-act="fu-done" data-id="${c.id}">${ic('check', 'sm')} Mark Done</button>
        <button class="btn sm secondary" data-act="fu-set" data-id="${c.id}">${ic('pencil-simple', 'sm')} Change</button>
        <button class="btn sm secondary" data-act="fu-ics" data-id="${c.id}">${ic('calendar-plus', 'sm')} Add to Calendar</button>
      </div>` : ''}
    </div>`;

  const imgs = c.images || [];
  return `
    <div class="card profile">
      ${avatar(c, 'xl')}
      <h2>${esc(displayName(c))}</h2>
      ${c.jobTitle ? `<div class="role">${esc(c.jobTitle)}</div>` : ''}
      ${c.company && c.fullName ? `<div class="org">${ic('buildings', 'sm')} ${esc(c.company)}</div>` : ''}
      ${(c.tags || []).length ? `<div class="tags">${c.tags.map((t) => `<span class="tag">#${esc(t)}</span>`).join('')}</div>` : ''}
      <div class="status-picker" role="group" aria-label="Lead status">
        ${STATUSES.map((s) => `<button class="st-${s.id}" data-act="set-status" data-id="${c.id}" data-s="${s.id}" aria-pressed="${(c.status || 'new') === s.id}">${s.label}</button>`).join('')}
      </div>
    </div>
    ${c.needsReview ? `<div class="callout" style="margin-top:12px">${ic('warning')}<div><b>Added by batch scan.</b> Check the details against the card image.
      <div class="btn-row"><button class="btn sm secondary" data-act="edit" data-id="${c.id}">Review & Edit</button><button class="btn sm ghost" data-act="mark-reviewed" data-id="${c.id}">Looks Good</button></div></div></div>` : ''}
    <div class="quick">
      ${qa('phone', 'Call', mobile && telHref(mobile.number))}
      ${qa('whatsapp-logo', 'WhatsApp', mobile && `https://wa.me/${waNumber(mobile.number)}`, 'wa')}
      ${qa('envelope-simple', 'Email', c.emails[0] && `mailto:${c.emails[0]}`)}
      ${qa('globe', 'Website', c.website && urlHref(c.website))}
      ${qa('map-pin', 'Map', c.address && mapHref(c.address))}
    </div>
    <div class="section" style="margin-top:12px">
      <button class="ai-card" data-act="ai-draft" data-id="${c.id}">
        <span class="ic">${ic('sparkle', 'md')}</span>
        <span class="body"><b>Write Follow-up Message</b><span>AI drafts a personalised email or WhatsApp in seconds</span></span>
        ${ic('caret-right', 'sm')}
      </button>
    </div>
    <div class="section" style="margin-top:12px">${fu}</div>
    ${rows.length ? `<div class="section"><div class="section-head"><h3 class="section-title">Contact Info</h3></div><div class="card info">${rows.join('')}</div></div>` : ''}
    ${c.event || c.notes ? `<div class="section"><div class="section-head"><h3 class="section-title">Notes</h3></div>
      <div class="card info">${c.event ? infoRow('calendar-blank', 'Met At', c.event) : ''}${c.notes ? `<div class="info-row"><div class="ic">${ic('note')}</div><div class="body"><div class="k">Notes</div><div class="v notes">${esc(c.notes)}</div></div></div>` : ''}</div></div>` : ''}
    ${imgs.length ? `<div class="section"><div class="section-head"><h3 class="section-title">Card ${imgs.length > 1 ? 'Images' : 'Image'}</h3></div>
      <div class="images ${imgs.length === 1 ? 'one' : ''}">${imgs.map((im, i) => `<button class="img-btn" data-act="zoom" data-id="${c.id}" data-i="${i}" aria-label="Enlarge ${i ? 'back' : 'front'} of card"><img src="${im.thumb}" alt="" width="420" height="262" loading="lazy"><span class="tag-label">${i ? 'BACK' : 'FRONT'}</span></button>`).join('')}</div></div>` : ''}
    <div class="action-grid">
      <button class="btn lg primary full" data-act="save-phone" data-id="${c.id}">${ic('user-plus')} Save to Phone Contacts</button>
      <button class="btn secondary" data-act="share" data-id="${c.id}">${ic('share-network')} Share</button>
      <button class="btn secondary" data-act="qr" data-id="${c.id}">${ic('qr-code')} QR Code</button>
      <button class="btn danger" data-act="delete" data-id="${c.id}">${ic('trash')} Delete</button>
    </div>
    <div class="meta-line">
      <span>${ic('clock', 'sm')} Scanned ${esc(fullDate(c.createdAt))}</span>
      ${c.updatedAt && c.updatedAt - c.createdAt > 60000 ? `<span>${ic('pencil-simple', 'sm')} Edited ${esc(relTime(c.updatedAt))}</span>` : ''}
    </div>`;
}
function infoRow(icon, k, v, href) {
  const val = href ? `<a class="v" href="${esc(href)}" ${/^https?:/.test(href) ? 'target="_blank" rel="noopener"' : ''}>${esc(v)}</a>` : `<div class="v">${esc(v)}</div>`;
  return `<div class="info-row"><div class="ic">${ic(icon)}</div><div class="body"><div class="k">${esc(k)}</div>${val}</div>
    <button class="icon-btn" data-act="copy" data-v="${esc(v)}" aria-label="Copy ${esc(k)}">${ic('copy', 'sm')}</button></div>`;
}

/* ---------------- View: Review / Edit ---------------- */
const FU_PRESETS = [['', 'No follow-up'], ['1', 'Tomorrow'], ['3', 'In 3 days'], ['7', 'Next week'], ['14', 'In 2 weeks']];
function renderReview(st) {
  const d = state.draft;
  if (!d) { setTimeout(() => navigate('home', {}, true)); return ''; }
  const dup = findDuplicate(d, d.id);
  const imgs = d.images || [];
  const low = new Set((d.lowConfidence || []).map((s) => s.toLowerCase()));
  const f = (name, label, ph = '', attrs = '') => `<label class="field"><span>${label}</span><input class="${low.has(name.toLowerCase()) ? 'input low' : ''}" name="${name}" value="${esc(Array.isArray(d[name]) ? d[name].join(', ') : d[name])}" placeholder="${esc(ph)}" autocomplete="off" ${attrs}></label>`;
  const fuOptions = [...(d.followUpAt ? [['keep', `Keep — ${shortDate(d.followUpAt)}`]] : []), ...FU_PRESETS]
    .map(([v, l]) => `<option value="${v}" ${(d.followUpAt ? v === 'keep' : v === '') ? 'selected' : ''}>${l}</option>`).join('');

  return `
    <div class="review-top">
      ${!st.edit && d.aiMeta ? `<div><span class="ai-badge">${ic('sparkle', 'sm')} Extracted in ${d.aiMeta.secs}s — please review</span></div>` : ''}
      ${!st.edit && low.size ? `<div class="callout">${ic('warning')}<div>Fields highlighted in amber were hard to read. Please double-check them.</div></div>` : ''}
      ${dup ? `<div class="callout">${ic('arrows-merge')}<div><b>Possible duplicate:</b> ${esc(displayName(dup))}${dup.company ? ` (${esc(dup.company)})` : ''} is already saved.
        <div class="btn-row"><button class="btn sm secondary" data-act="open" data-id="${dup.id}">View Existing</button>${st.edit ? '' : `<button class="btn sm soft" data-act="merge" data-id="${dup.id}">${ic('arrows-merge', 'sm')} Merge Into Existing</button>`}</div></div></div>` : ''}
      ${!st.edit && d.isBusinessCard === false ? `<div class="callout">${ic('warning')}<div>This image may not be a business card. Double-check the details below.</div></div>` : ''}
      ${imgs.length ? `<div class="images ${imgs.length === 1 ? 'one' : ''}">${imgs.map((im, i) => `<button type="button" class="img-btn" data-act="zoom-draft" data-i="${i}" aria-label="Enlarge card image"><img src="${im.thumb}" alt="" width="420" height="262"><span class="tag-label">${i ? 'BACK' : 'FRONT'}</span></button>`).join('')}</div>` : ''}
    </div>
    <form id="reviewForm" autocomplete="off" novalidate style="margin-top:12px">
      <div class="card form-card">
        <h4>${ic('user', 'sm')} Person</h4>
        ${f('fullName', 'Full Name', 'e.g. Priya Sharma…')}
        <div class="grid-2">${f('jobTitle', 'Job Title', 'e.g. Head of Sales…')}${f('department', 'Department', 'e.g. Marketing…')}</div>
        <h4>${ic('buildings', 'sm')} Company</h4>
        ${f('company', 'Company', 'e.g. Acme Technologies…')}
        ${d.summary ? `<div class="help">${ic('sparkle', 'sm')} ${esc(d.summary)}</div>` : ''}
      </div>
      <div class="card form-card">
        <h4>${ic('phone', 'sm')} Phone Numbers</h4>
        <div id="phoneList">${(d.phones.length ? d.phones : [{ type: 'mobile', number: '' }]).map(phoneRow).join('')}</div>
        <button type="button" class="btn sm soft add-btn" data-act="add-phone">${ic('plus', 'sm')} Add Phone</button>
        <h4>${ic('envelope-simple', 'sm')} Emails</h4>
        <div id="emailList">${(d.emails.length ? d.emails : ['']).map(emailRow).join('')}</div>
        <button type="button" class="btn sm soft add-btn" data-act="add-email">${ic('plus', 'sm')} Add Email</button>
        <h4>${ic('globe', 'sm')} Online</h4>
        <div class="grid-2">${f('website', 'Website', 'example.com…', 'inputmode="url" spellcheck="false"')}${f('linkedin', 'LinkedIn', 'linkedin.com/in/…', 'spellcheck="false"')}</div>
        ${(d.otherLinks || []).length ? f('otherLinks', 'Other Links', '', 'spellcheck="false"') : ''}
        <h4>${ic('map-pin', 'sm')} Address</h4>
        <label class="field"><span>Address</span><textarea class="${low.has('address') ? 'input low' : ''}" name="address" rows="2" placeholder="Street, city, postcode…">${esc(d.address)}</textarea></label>
      </div>
      <div class="card form-card">
        <h4>${ic('target', 'sm')} Lead</h4>
        <div class="grid-2">
          <label class="field"><span>Lead Status</span><select name="status">${STATUSES.map((s) => `<option value="${s.id}" ${(d.status || 'new') === s.id ? 'selected' : ''}>${s.label}</option>`).join('')}</select></label>
          <label class="field"><span>Follow-up Reminder</span><select name="followUp">${fuOptions}</select></label>
        </div>
        ${f('event', 'Where Did You Meet?', 'e.g. TechSummit 2026, Bengaluru…')}
        <label class="field"><span>Notes</span><textarea name="notes" rows="3" placeholder="Interested in pricing; send proposal…">${esc(d.notes)}</textarea></label>
        ${f('tags', 'Tags', 'lead, partner, vendor…')}
      </div>
    </form>
    <div class="bottom-bar"><div class="inner">
      <button class="btn lg secondary" data-act="${st.edit ? 'back' : 'discard'}">${st.edit ? 'Cancel' : 'Discard'}</button>
      <button class="btn lg primary" data-act="save-draft">${ic('check')} ${st.edit ? 'Save Changes' : 'Save Contact'}</button>
    </div></div>`;
}
function phoneRow(p) {
  return `<div class="multi-row" data-row="phone">
    <select class="input" name="ptype" aria-label="Phone type">${PHONE_TYPES.map((t) => `<option value="${t}" ${p.type === t ? 'selected' : ''}>${cap(t)}</option>`).join('')}</select>
    <input class="input" name="pnum" type="tel" inputmode="tel" value="${esc(p.number)}" placeholder="+91 98765 43210…" aria-label="Phone number" autocomplete="off">
    <button type="button" class="icon-btn" data-act="remove-row" aria-label="Remove phone number">${ic('x', 'sm')}</button></div>`;
}
function emailRow(e) {
  return `<div class="multi-row" data-row="email"><input class="input" name="email" type="email" inputmode="email" value="${esc(e)}" placeholder="name@company.com…" aria-label="Email address" autocomplete="off" spellcheck="false">
    <button type="button" class="icon-btn" data-act="remove-row" aria-label="Remove email">${ic('x', 'sm')}</button></div>`;
}
function collectForm() {
  const form = $('#reviewForm');
  const v = (n) => clean(form.elements[n]?.value);
  const phones = $$('[data-row="phone"]', form).map((r) => ({ type: $('[name="ptype"]', r).value, number: clean($('[name="pnum"]', r).value) })).filter((p) => p.number);
  const emails = [...new Set($$('[name="email"]', form).map((i) => clean(i.value).toLowerCase()).filter(Boolean))];
  const list = (s) => s.split(',').map(clean).filter(Boolean);
  const fullName = v('fullName');
  const prevName = clean(state.draft.fullName);
  const fu = form.elements.followUp.value;
  return {
    fullName,
    firstName: fullName === prevName ? state.draft.firstName : '',
    lastName: fullName === prevName ? state.draft.lastName : '',
    jobTitle: v('jobTitle'), department: v('department'), company: v('company'),
    phones, emails, website: v('website').replace(/^https?:\/\//i, '').replace(/\/$/, ''), linkedin: v('linkedin'),
    otherLinks: form.elements.otherLinks ? list(form.elements.otherLinks.value) : (state.draft.otherLinks || []),
    address: clean(form.elements.address.value), event: v('event'), notes: form.elements.notes.value.trim(),
    tags: list(form.elements.tags.value.replace(/#/g, '')),
    status: form.elements.status.value,
    followUpAt: fu === 'keep' ? state.draft.followUpAt : fu ? atNineAM(+fu) : null,
  };
}

/* ---------------- View: Settings ---------------- */
function renderSettings() {
  const key = settings.apiKey;
  const p = settings.profile;
  const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent);
  const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  const pf = (k, label, ph, attrs = '') => `<label class="field"><span>${label}</span><input data-profile="${k}" name="profile-${k}" value="${esc(p[k])}" placeholder="${ph}" ${attrs}></label>`;
  const toggle = (k, icon, t, s) => `<label class="set-row"><div class="ic blue">${ic(icon)}</div><div class="body"><div class="t">${t}</div><div class="s">${s}</div></div>
    <span class="switch"><input type="checkbox" role="switch" data-setting="${k}" ${settings[k] ? 'checked' : ''} aria-label="${t}"><span></span></span></label>`;

  return `
    <div class="section" style="margin-top:4px">
      <div class="section-head"><h3 class="section-title">AI Engine</h3><span class="conn ${key ? 'ok' : 'off'}">${key ? 'Connected' : 'Not Connected'}</span></div>
      <div class="card pad">
        <label class="field" style="margin-top:0"><span>API Key</span>
          <div class="key-wrap"><input id="apiKeyInput" name="api-key" type="password" value="${esc(key)}" placeholder="Paste your API key…" autocomplete="off" spellcheck="false">
          <button type="button" class="icon-btn" data-act="toggle-key" aria-label="Show API key" aria-pressed="false">${ic('eye', 'sm')}</button></div>
        </label>
        <div class="help">${ic('lock-simple', 'sm')} Stored only on this device. Ask your administrator if you don’t have a key.</div>
        <div class="field"><span>Recognition Quality</span>
          <div class="seg" role="group" aria-label="Recognition quality">${TIERS.map((t) => `<button type="button" data-act="set-tier" data-tier="${t.id}" aria-pressed="${settings.tier === t.id}">${t.label}<small>${t.hint}</small></button>`).join('')}</div>
        </div>
        <div class="btn-row">
          <button class="btn primary" data-act="save-key">${ic('check')} Save & Test Connection</button>
          ${key ? '<button class="btn ghost" data-act="remove-key">Remove Key</button>' : ''}
        </div>
      </div>
    </div>

    <div class="section">
      <div class="section-head"><h3 class="section-title">Your Details</h3></div>
      <div class="card pad">
        <div class="help" style="margin-top:0">${ic('info', 'sm')} Used to personalise AI follow-up messages.</div>
        <div class="grid-2">${pf('name', 'Your Name', 'e.g. Rahul Verma…', 'autocomplete="name"')}${pf('title', 'Job Title', 'e.g. Sales Director…', 'autocomplete="organization-title"')}</div>
        <div class="grid-2">${pf('company', 'Company', 'e.g. Acme Corp…', 'autocomplete="organization"')}${pf('phone', 'Phone', '+91 98765 43210…', 'type="tel" inputmode="tel" autocomplete="tel"')}</div>
      </div>
    </div>

    <div class="section">
      <div class="section-head"><h3 class="section-title">Scanning</h3></div>
      <div class="card set-group">
        ${toggle('inAppCamera', 'scan', 'In-App Camera', 'Live viewfinder with card guide & auto-crop')}
        ${toggle('bothSides', 'cards', 'Scan Both Sides', 'Ask for the back of the card before extracting')}
        <div class="set-row"><div class="ic blue">${ic('whatsapp-logo')}</div><div class="body"><div class="t">Default Country Code</div><div class="s">For numbers printed without one</div></div>
          <label><span class="sr-only">Default country code</span><input id="ccInput" class="input" style="width:84px;text-align:center" inputmode="numeric" name="country-code" value="${esc(settings.countryCode)}" placeholder="91" autocomplete="off"></label></div>
      </div>
    </div>

    ${standalone ? '' : `<div class="section">
      <div class="section-head"><h3 class="section-title">Install App</h3></div>
      <div class="card set-group">
        ${state.installPrompt ? `<button class="set-row" data-act="install"><div class="ic green">${ic('download-simple')}</div><div class="body"><div class="t">Install CardScan</div><div class="s">Home-screen icon, full-screen, works offline</div></div>${ic('caret-right', 'sm chev')}</button>`
        : `<div class="set-row"><div class="ic green">${ic('device-mobile')}</div><div class="body"><div class="t">Install on Your Phone</div>
          <div class="s">${isIOS ? 'In Safari, tap Share → “Add to Home Screen”.' : 'In Chrome, open the ⋮ menu → “Install app”.'}</div></div></div>`}
      </div>
    </div>`}

    <div class="section">
      <div class="section-head"><h3 class="section-title">Data</h3></div>
      <div class="card set-group">
        <button class="set-row" data-act="export-csv"><div class="ic">${ic('file-csv')}</div><div class="body"><div class="t">Export to Excel (CSV)</div><div class="s num">${nf.format(state.cards.length)} contacts</div></div>${ic('caret-right', 'sm chev')}</button>
        <button class="set-row" data-act="export-vcf"><div class="ic">${ic('identification-card')}</div><div class="body"><div class="t">Export All as vCard</div><div class="s">Import into Google, iPhone or Outlook contacts</div></div>${ic('caret-right', 'sm chev')}</button>
        <button class="set-row" data-act="backup"><div class="ic">${ic('download-simple')}</div><div class="body"><div class="t">Back Up Data</div><div class="s">Download a full backup including card images</div></div>${ic('caret-right', 'sm chev')}</button>
        <button class="set-row" data-act="restore"><div class="ic">${ic('upload-simple')}</div><div class="body"><div class="t">Restore Backup</div><div class="s">Import contacts from a backup file</div></div>${ic('caret-right', 'sm chev')}</button>
        <button class="set-row danger" data-act="clear-all"><div class="ic red">${ic('trash')}</div><div class="body"><div class="t">Delete All Contacts</div><div class="s">Permanently remove every saved card</div></div></button>
      </div>
      <div class="card privacy" style="margin-top:12px">${ic('shield-check')}<div>Contacts are stored privately on this device. Card images are sent over an encrypted connection to the AI engine only to read the text.</div></div>
    </div>
    <div class="about">CardScan v${APP_VERSION}</div>`;
}
afterRender.settings = () => {
  $('#ccInput')?.addEventListener('change', (e) => { settings.countryCode = e.target.value; toast('Country code saved', 'success', { ms: 1500 }); });
  $$('[data-profile]').forEach((inp) => inp.addEventListener('change', () => {
    settings.profile = { ...settings.profile, [inp.dataset.profile]: clean(inp.value) };
    toast('Details saved', 'success', { ms: 1500 });
  }));
  $$('[data-setting]').forEach((inp) => inp.addEventListener('change', () => { settings[inp.dataset.setting] = inp.checked; }));
};

/* ---------------- Camera ---------------- */
let camStream = null;
function stopCamera() {
  camStream?.getTracks().forEach((t) => t.stop());
  camStream = null;
}
async function openCamera(target = 'front') {
  state.captureTarget = target;
  if (!settings.inAppCamera || !navigator.mediaDevices?.getUserMedia) { pickFile(target, 'camera'); return; }
  const el = showOverlay(`<div class="cam" role="dialog" aria-modal="true" aria-label="Camera">
    <div class="cam-stage">
      <video playsinline muted autoplay></video>
      <div class="cam-frame" id="camFrame"><i></i><i></i><i></i><i></i></div>
      <div class="cam-top">
        <button class="icon-btn" data-act="cam-close" aria-label="Close camera">${ic('x')}</button>
        <span class="cam-side">${target === 'back' ? 'BACK SIDE' : 'FRONT SIDE'}</span>
        <button class="icon-btn" data-act="cam-torch" aria-label="Flashlight" aria-pressed="false" style="visibility:hidden">${ic('flashlight')}</button>
      </div>
      <div class="cam-hint" id="camHint" aria-live="polite">Starting camera…</div>
      <div class="cam-flash" id="camFlash"></div>
    </div>
    <div class="cam-ctrl">
      <button class="icon-btn" data-act="cam-gallery" aria-label="Choose from gallery">${ic('images')}</button>
      <button class="shutter" data-act="cam-shoot" aria-label="Take photo" disabled><span></span></button>
      <span style="width:48px" aria-hidden="true"></span>
    </div>
  </div>`, { modal: true, cleanup: stopCamera });
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } }, audio: false });
    if (!el.isConnected) { stream.getTracks().forEach((t) => t.stop()); return; }
    camStream = stream;
    const video = $('video', el);
    video.srcObject = stream;
    await video.play().catch(() => {});
    $('#camHint').textContent = 'Fit the card inside the frame';
    $('[data-act="cam-shoot"]', el).disabled = false;
    const track = stream.getVideoTracks()[0];
    if (track?.getCapabilities?.().torch) $('[data-act="cam-torch"]', el).style.visibility = 'visible';
  } catch (e) {
    if (!el.isConnected) return;
    $('.cam-stage', el).innerHTML = `<div class="empty" style="color:#CBD5E1;position:absolute;inset:0;display:grid;place-content:center">
      <div class="ic" style="background:rgba(255,255,255,.1);color:#fff">${ic('camera-slash', 'xl')}</div>
      <h3 style="color:#fff">Camera Unavailable</h3>
      <p>${e.name === 'NotAllowedError' ? 'Camera access was blocked. Allow it in your browser settings, or use your device camera.' : 'No camera was found. Upload a photo of the card instead.'}</p>
      <div class="btn-row" style="justify-content:center"><button class="btn white" data-act="cam-native">${ic('camera')} Use Device Camera</button><button class="btn on-dark" data-act="cam-gallery">${ic('images')} Upload Photo</button></div></div>`;
  }
}
async function captureFromCamera() {
  const video = $('.cam video');
  if (!video || !video.videoWidth) return;
  const flash = $('#camFlash');
  flash.classList.remove('on');
  void flash.offsetWidth;
  flash.classList.add('on');
  const vw = video.videoWidth, vh = video.videoHeight;
  const vr = video.getBoundingClientRect(), fr = $('#camFrame').getBoundingClientRect();
  const s = Math.max(vr.width / vw, vr.height / vh);
  const ox = (vr.width - vw * s) / 2, oy = (vr.height - vh * s) / 2;
  const pad = 0.1;
  let x = (fr.left - vr.left - ox) / s, y = (fr.top - vr.top - oy) / s, w = fr.width / s, h = fr.height / s;
  x -= w * pad; y -= h * pad; w *= 1 + 2 * pad; h *= 1 + 2 * pad;
  x = Math.max(0, x); y = Math.max(0, y); w = Math.min(vw - x, w); h = Math.min(vh - y, h);
  const images = toImages(video, vw, vh, { x, y, w, h });
  await sleep(160);
  await closeModal();
  setCapture(images);
}

/* ---------------- Capture flow ---------------- */
function pickFile(target, source) {
  state.captureTarget = target;
  $(source === 'camera' ? '#cameraInput' : '#fileInput').click();
}
function setCapture(images) {
  const target = state.captureTarget || 'front';
  state.capture[target] = images;
  if (target === 'front' && !settings.bothSides) { runExtraction(); return; }
  if (current.view !== 'home') navigate('home', {}, true); else rerender();
}
async function handleFile(file) {
  if (!file) return;
  try { setCapture(await processFile(file)); } catch (e) { toast(e.message, 'error'); }
}

async function runExtraction() {
  if (!settings.apiKey) { toast('Connect the AI engine first', 'error'); navigate('settings'); return; }
  if (!navigator.onLine) { toast('You’re offline. Connect to the internet to scan.', 'error'); return; }
  const imgs = [state.capture.front, state.capture.back].filter(Boolean);
  if (!imgs.length) return;
  const ctrl = new AbortController();
  state.abort = ctrl;
  const steps = ['Enhancing image…', 'Reading text…', 'Identifying name, title & company…', 'Structuring phone numbers & emails…', 'Almost done…'];
  showOverlay(`<div class="scrim"><div class="proc" role="dialog" aria-modal="true" aria-labelledby="procT">
    <div class="proc-img"><img src="${imgs[0].full}" alt="" width="344" height="215"><div class="scanline"></div></div>
    <h3 id="procT">${ic('sparkle')} Reading Your Card</h3>
    <div class="step" id="procStep" aria-live="polite">${steps[0]}</div>
    <div class="progress" aria-hidden="true"><div></div></div>
    <button class="btn ghost sm" data-act="cancel-extract">Cancel</button>
  </div></div>`);
  let i = 0;
  const timer = setInterval(() => { i = Math.min(i + 1, steps.length - 1); const el = $('#procStep'); if (el) el.textContent = steps[i]; }, 1300);
  const t0 = performance.now();
  try {
    const data = normalizeExtract(await extractCard(imgs.map((x) => x.full), ctrl.signal));
    const secs = ((performance.now() - t0) / 1000).toFixed(1);
    state.draft = { ...emptyCard(), ...data, images: imgs, aiMeta: { secs } };
    clearOverlay();
    navigate('review');
  } catch (e) {
    clearOverlay();
    if (e.name === 'AbortError') { toast('Scan cancelled'); return; }
    if (e instanceof TypeError) { errorDialog(new AppError('Couldn’t reach the AI engine.', 'Check your internet connection, then try again.')); return; }
    errorDialog(e);
  } finally { clearInterval(timer); state.abort = null; }
}

async function runBatch(files) {
  files = files.filter((f) => !f.type || f.type.startsWith('image/')).slice(0, 25);
  if (!files.length) return;
  if (!settings.apiKey) { toast('Connect the AI engine first', 'error'); navigate('settings'); return; }
  const ctrl = new AbortController();
  state.abort = ctrl;
  const items = files.map((f) => ({ file: f, status: 'wait', label: f.name }));
  const paint = () => {
    const done = items.filter((x) => x.status === 'ok' || x.status === 'err').length;
    if (!$('#batchBox')) return;
    $('#batchStep').textContent = done < items.length ? `Processing ${Math.min(done + 1, items.length)} of ${items.length}…` : 'Finished';
    $('#batchBar').style.width = `${Math.round((done / items.length) * 100)}%`;
    $('#batchList').innerHTML = items.map((x) => `<div class="batch-item">${x.thumb ? `<img src="${x.thumb}" alt="" width="46" height="30">` : ''}
      <div class="body">${esc(x.label)}</div>${x.status === 'ok' ? ic('check-circle', 'ok') : x.status === 'err' ? ic('warning-circle', 'err') : x.status === 'run' ? ic('circle-notch', 'spin wait') : ic('clock', 'wait')}</div>`).join('');
  };
  showOverlay(`<div class="scrim"><div class="proc" id="batchBox" role="dialog" aria-modal="true" aria-labelledby="batchT">
    <h3 id="batchT" style="margin-top:4px">${ic('stack')} Batch Scan</h3>
    <div class="step" id="batchStep" aria-live="polite"></div>
    <div class="progress det" aria-hidden="true"><div id="batchBar" style="width:0"></div></div>
    <div class="batch-list" id="batchList"></div>
    <div class="btn-row" id="batchBtns" style="justify-content:center"><button class="btn ghost sm" data-act="cancel-extract">Cancel</button></div>
  </div></div>`);
  paint();
  let added = 0;
  for (const it of items) {
    if (ctrl.signal.aborted) break;
    it.status = 'run'; paint();
    try {
      const imgs = await processFile(it.file);
      it.thumb = imgs.thumb; paint();
      const data = normalizeExtract(await extractCard([imgs.full], ctrl.signal));
      delete data.lowConfidence; delete data.isBusinessCard;
      const now = Date.now();
      const card = { ...emptyCard(), ...data, id: uid(), createdAt: now, updatedAt: now, images: [imgs], needsReview: true };
      await db.put(card);
      state.cards.push(card);
      it.label = [displayName(card), card.company && card.fullName ? card.company : ''].filter(Boolean).join(' · ');
      it.status = 'ok'; added++;
    } catch (e) {
      if (e.name === 'AbortError') { it.status = 'wait'; break; }
      it.status = 'err'; it.label = `${it.file.name} — ${e.message}`;
    }
    paint();
  }
  state.abort = null;
  if (!$('#batchBox')) return;
  const failed = items.filter((x) => x.status === 'err').length;
  $('#batchStep').textContent = `${added} contact${added === 1 ? '' : 's'} added${failed ? ` · ${failed} failed` : ''}`;
  $('#batchBtns').innerHTML = `<button class="btn primary" data-act="batch-done">${ic('check')} Review Contacts</button>`;
}

async function saveDraft() {
  const form = collectForm();
  if (!form.fullName && !form.company && !form.emails.length && !form.phones.length) {
    toast('Add at least a name, company, phone or email', 'error');
    $('#reviewForm input[name="fullName"]')?.focus();
    return;
  }
  const now = Date.now();
  const d = state.draft;
  const editing = !!d.id;
  const card = editing
    ? { ...getCard(d.id), ...form, updatedAt: now, needsReview: false }
    : { ...emptyCard(), id: uid(), createdAt: now, updatedAt: now, images: d.images, summary: d.summary, ...form };
  try { await db.put(card); } catch { toast('Couldn’t save — device storage may be full', 'error'); return; }
  upsert(card);
  state.draft = null;
  if (editing) {
    toast('Changes saved', 'success');
    history.back();
  } else {
    state.capture = { front: null, back: null };
    toast('Contact saved', 'success', { action: { label: 'Scan Next', run: () => openCamera('front') } });
    navigate('detail', { id: card.id }, true);
  }
}
function upsert(card) {
  const idx = state.cards.findIndex((c) => c.id === card.id);
  if (idx >= 0) state.cards[idx] = card; else state.cards.push(card);
}
async function updateCard(id, patch) {
  const c = { ...getCard(id), ...patch, updatedAt: Date.now() };
  await db.put(c);
  upsert(c);
  return c;
}

/* ---------------- Sheets ---------------- */
function followUpSheet(c) {
  const el = sheet(`
    <div class="sheet-head"><div class="body"><h3>Set Follow-up</h3><p>Remind yourself to reach out to ${esc(displayName(c))}.</p></div>
      <button class="icon-btn" data-act="close-modal" aria-label="Close">${ic('x')}</button></div>
    <div class="opt-grid">${FU_PRESETS.slice(1).map(([d, l]) => `<button class="btn secondary" data-days="${d}">${ic('calendar-blank', 'sm')} ${l}</button>`).join('')}</div>
    <label class="field"><span>Or Pick a Date</span><input type="date" id="fuDate" name="follow-up-date" min="${today()}" value="${c.followUpAt ? localISODate(c.followUpAt) : ''}"></label>
    <label class="field"><span>Reminder Note</span><input id="fuNote" name="follow-up-note" value="${esc(c.followUpNote || '')}" placeholder="e.g. Send pricing proposal…" autocomplete="off"></label>
    <div class="btn-row">
      ${c.followUpAt ? '<button class="btn danger" data-fu="clear">Remove</button>' : ''}
      <button class="btn primary" data-fu="save" style="flex:1">${ic('check')} Save Reminder</button>
    </div>`, 'Set follow-up');
  let chosen = c.followUpAt;
  $$('[data-days]', el).forEach((b) => b.addEventListener('click', () => {
    chosen = atNineAM(+b.dataset.days);
    $('#fuDate').value = localISODate(chosen);
    $$('[data-days]', el).forEach((x) => { x.classList.toggle('soft', x === b); x.classList.toggle('secondary', x !== b); });
  }));
  $('#fuDate', el).addEventListener('change', (e) => { if (e.target.value) chosen = new Date(`${e.target.value}T09:00`).getTime(); });
  $('[data-fu="save"]', el).addEventListener('click', async () => {
    if (!chosen) { toast('Choose a date first', 'error'); return; }
    await updateCard(c.id, { followUpAt: chosen, followUpNote: clean($('#fuNote').value) });
    await closeModal();
    toast(`Reminder set for ${shortDate(chosen)}`, 'success');
    rerender();
  });
  $('[data-fu="clear"]', el)?.addEventListener('click', async () => {
    await updateCard(c.id, { followUpAt: null, followUpNote: '' });
    await closeModal();
    toast('Follow-up removed');
    rerender();
  });
}

function draftSheet(c) {
  const ch = { channel: c.emails[0] ? 'email' : primaryPhone(c) ? 'whatsapp' : 'linkedin', tone: 'friendly' };
  const seg = (group, opts) => `<div class="seg" role="group" aria-label="${cap(group)}" data-group="${group}">${opts.map(([v, l]) => `<button type="button" data-v="${v}" aria-pressed="${ch[group] === v}">${l}</button>`).join('')}</div>`;
  const el = sheet(`
    <div class="sheet-head"><div class="body"><h3>Write Follow-up Message</h3><p>To ${esc(displayName(c))}${c.company && c.fullName ? `, ${esc(c.company)}` : ''}</p></div>
      <button class="icon-btn" data-act="close-modal" aria-label="Close">${ic('x')}</button></div>
    <div class="field"><span>Channel</span>${seg('channel', [['email', 'Email'], ['whatsapp', 'WhatsApp'], ['linkedin', 'LinkedIn']])}</div>
    <div class="field"><span>Tone</span>${seg('tone', [['friendly', 'Friendly'], ['formal', 'Formal'], ['brief', 'Brief']])}</div>
    ${settings.profile.name ? '' : `<div class="help">${ic('info', 'sm')} Add your name in Settings → Your Details to sign messages.</div>`}
    <div id="draftOut"></div>
    <div class="btn-row" id="draftBtns"><button class="btn primary block" data-d="gen">${ic('sparkle')} Generate Message</button></div>`, 'Write follow-up message');
  $$('[data-group] button', el).forEach((b) => b.addEventListener('click', () => {
    ch[b.parentElement.dataset.group] = b.dataset.v;
    $$('button', b.parentElement).forEach((x) => x.setAttribute('aria-pressed', x === b));
  }));
  const out = $('#draftOut', el), btns = $('#draftBtns', el);
  const generate = async () => {
    if (!settings.apiKey) { toast('Connect the AI engine first', 'error'); return; }
    btns.innerHTML = `<button class="btn primary block" disabled>${ic('circle-notch', 'spin')} Writing…</button>`;
    try {
      const r = await draftMessage(c, ch);
      out.innerHTML = `${ch.channel === 'email' ? `<label class="field"><span>Subject</span><input id="dSubj" name="subject" value="${esc(r.subject)}" autocomplete="off"></label>` : ''}
        <label class="field"><span>Message</span><textarea id="dBody" name="message" rows="8">${esc(r.body)}</textarea></label>`;
      out.dataset.channel = ch.channel;
      const send = { email: ['paper-plane-tilt', 'Open in Mail'], whatsapp: ['whatsapp-logo', 'Open WhatsApp'], linkedin: ['linkedin-logo', 'Copy & Open LinkedIn'] }[ch.channel];
      btns.innerHTML = `<button class="btn secondary" data-d="gen">${ic('arrows-clockwise', 'sm')} Regenerate</button>
        <button class="btn secondary" data-d="copy">${ic('copy', 'sm')} Copy</button>
        <button class="btn primary" data-d="send" style="flex:1">${ic(send[0])} ${send[1]}</button>`;
    } catch (e) {
      btns.innerHTML = `<button class="btn primary block" data-d="gen">${ic('arrows-clockwise')} Try Again</button>`;
      toast(e.message || 'Couldn’t generate a message', 'error');
    }
  };
  btns.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-d]');
    if (!b || b.disabled) return;
    const body = $('#dBody')?.value || '';
    const channel = out.dataset.channel || ch.channel;
    if (b.dataset.d === 'gen') generate();
    if (b.dataset.d === 'copy') { await navigator.clipboard?.writeText(body).catch(() => {}); toast('Message copied', 'success', { ms: 1500 }); }
    if (b.dataset.d === 'send') {
      if (channel === 'email') location.href = `mailto:${encodeURIComponent(c.emails[0] || '')}?subject=${encodeURIComponent($('#dSubj')?.value || '')}&body=${encodeURIComponent(body)}`;
      else if (channel === 'whatsapp') {
        const p = primaryPhone(c);
        window.open(`https://wa.me/${p ? waNumber(p.number) : ''}?text=${encodeURIComponent(body)}`, '_blank', 'noopener');
      } else {
        await navigator.clipboard?.writeText(body).catch(() => {});
        toast('Message copied — paste it in LinkedIn', 'success');
        window.open(c.linkedin ? linkedinHref(c.linkedin) : `https://www.linkedin.com/search/results/people/?keywords=${encodeURIComponent(displayName(c))}`, '_blank', 'noopener');
      }
      if ((getCard(c.id).status || 'new') === 'new') await updateCard(c.id, { status: 'contacted', lastContactedAt: Date.now() });
    }
  });
}

function qrSheet(c) {
  let svg = '';
  try {
    qrcode.stringToBytes = qrcode.stringToBytesFuncs['UTF-8'];
    const qr = qrcode(0, 'M');
    qr.addData(toVCard(c, { withNote: false }), 'Byte');
    qr.make();
    svg = qr.createSvgTag({ cellSize: 4, margin: 0, scalable: true, alt: `QR code for ${displayName(c)}` });
  } catch { svg = '<p>QR code unavailable for this contact.</p>'; }
  sheet(`
    <div class="sheet-head"><div class="body"><h3>Share via QR Code</h3><p>Scan with any phone camera to save ${esc(displayName(c))}.</p></div>
      <button class="icon-btn" data-act="close-modal" aria-label="Close">${ic('x')}</button></div>
    <div class="qr-box">${svg}</div>
    <div class="btn-row"><button class="btn secondary block" data-act="save-phone" data-id="${c.id}">${ic('download-simple')} Download vCard</button></div>`, 'QR code');
}

/* ---------------- Actions ---------------- */
const actions = {
  'go-settings': () => navigate('settings', {}, true),
  'go-contacts': () => { state.filter = 'all'; navigate('contacts', {}, true); },
  'go-followups': () => navigate('followups', {}, true),
  back: () => (history.length > 1 ? history.back() : navigate('home', {}, true)),
  'close-modal': () => closeModal(),
  'scan-now': () => { state.capture = { front: null, back: null }; openCamera('front'); },
  upload: () => pickFile('front', 'file'),
  batch: () => $('#batchInput').click(),
  'add-back': () => openCamera('back'),
  'remove-slot': (el) => {
    if (el.dataset.slot === 'front') state.capture = { front: state.capture.back, back: null };
    else state.capture.back = null;
    rerender();
  },
  'reset-capture': () => { state.capture = { front: null, back: null }; rerender(); },
  extract: runExtraction,
  'cancel-extract': () => state.abort?.abort(),
  'batch-done': () => { clearOverlay(); state.filter = 'review'; state.query = ''; navigate('contacts', {}, current.view === 'contacts' || TOP.includes(current.view)); },
  'cam-close': () => closeModal(),
  'cam-shoot': captureFromCamera,
  'cam-gallery': () => { const t = state.captureTarget; $('#fileInput').click(); closeModal().then(() => { state.captureTarget = t; }); },
  'cam-native': () => { const t = state.captureTarget; $('#cameraInput').click(); closeModal().then(() => { state.captureTarget = t; }); },
  'cam-torch': async (el) => {
    const track = camStream?.getVideoTracks()[0];
    if (!track) return;
    const on = el.getAttribute('aria-pressed') !== 'true';
    try { await track.applyConstraints({ advanced: [{ torch: on }] }); el.setAttribute('aria-pressed', on); } catch { toast('Flashlight isn’t supported on this device', 'error'); }
  },
  open: (el) => navigate('detail', { id: el.dataset.id }),
  filter: (el) => { state.filter = el.dataset.f; rerender(); },
  'filter-status': (el) => { state.filter = el.dataset.f; state.query = ''; navigate('contacts', {}, true); },
  'toggle-fav': async (el) => {
    const c = await updateCard(el.dataset.id, { favorite: !getCard(el.dataset.id).favorite });
    rerender();
    toast(c.favorite ? 'Added to favorites' : 'Removed from favorites', 'success', { ms: 1500 });
  },
  'set-status': async (el) => { await updateCard(el.dataset.id, { status: el.dataset.s }); rerender(); },
  'mark-reviewed': async (el) => { await updateCard(el.dataset.id, { needsReview: false }); rerender(); toast('Marked as reviewed', 'success', { ms: 1500 }); },
  edit: (el) => { state.draft = JSON.parse(JSON.stringify(getCard(el.dataset.id))); navigate('review', { edit: true }); },
  delete: async (el) => {
    const c = getCard(el.dataset.id);
    await db.del(c.id);
    state.cards = state.cards.filter((x) => x.id !== c.id);
    navigate('contacts', {}, true);
    toast(`${displayName(c)} deleted`, 'info', { action: { label: 'Undo', run: async () => { await db.put(c); upsert(c); rerender(); toast('Contact restored', 'success'); } } });
  },
  'save-phone': (el) => { const c = getCard(el.dataset.id); shareOrDownload(`${fileSafe(displayName(c))}.vcf`, toVCard(c), 'text/vcard', displayName(c)); },
  share: async (el) => {
    const c = getCard(el.dataset.id);
    const text = [displayName(c), [c.jobTitle, c.company].filter(Boolean).join(', '), ...c.phones.map((p) => `${cap(p.type)}: ${p.number}`), ...c.emails, c.website, c.address].filter(Boolean).join('\n');
    if (navigator.share && matchMedia('(pointer: coarse)').matches) { try { await navigator.share({ title: displayName(c), text }); } catch { /* cancelled */ } return; }
    await navigator.clipboard?.writeText(text).catch(() => {});
    toast('Contact details copied', 'success');
  },
  qr: (el) => qrSheet(getCard(el.dataset.id)),
  'ai-draft': (el) => draftSheet(getCard(el.dataset.id)),
  'fu-set': (el) => followUpSheet(getCard(el.dataset.id)),
  'fu-done': async (el) => {
    const c = getCard(el.dataset.id);
    const prev = { followUpAt: c.followUpAt, followUpNote: c.followUpNote, status: c.status };
    await updateCard(c.id, { followUpAt: null, followUpNote: '', lastContactedAt: Date.now(), status: (c.status || 'new') === 'new' ? 'contacted' : c.status });
    rerender();
    toast('Follow-up completed', 'success', { action: { label: 'Undo', run: async () => { await updateCard(c.id, prev); rerender(); } } });
  },
  'fu-ics': (el) => { const c = getCard(el.dataset.id); shareOrDownload(`Follow-up_${fileSafe(displayName(c))}.ics`, toICS(c), 'text/calendar', 'Follow-up'); },
  copy: async (el) => {
    try { await navigator.clipboard.writeText(el.dataset.v); toast('Copied', 'success', { ms: 1400 }); } catch { toast('Copy isn’t available here', 'error'); }
  },
  zoom: (el) => { const im = getCard(el.dataset.id).images[+el.dataset.i]; lightbox(im.full || im.thumb); },
  'zoom-draft': (el) => { const im = state.draft.images[+el.dataset.i]; lightbox(im.full || im.thumb); },
  'add-phone': () => { $('#phoneList').insertAdjacentHTML('beforeend', phoneRow({ type: 'mobile', number: '' })); $('#phoneList .multi-row:last-child input').focus(); },
  'add-email': () => { $('#emailList').insertAdjacentHTML('beforeend', emailRow('')); $('#emailList .multi-row:last-child input').focus(); },
  'remove-row': (el) => el.closest('.multi-row').remove(),
  'save-draft': saveDraft,
  merge: async (el) => {
    const ex = getCard(el.dataset.id);
    const n = collectForm();
    const seen = new Set(ex.phones.map((p) => p.number.replace(/\D/g, '')));
    const merged = {
      ...ex,
      ...Object.fromEntries(['fullName', 'jobTitle', 'department', 'company', 'website', 'linkedin', 'address', 'event'].map((k) => [k, ex[k] || n[k]])),
      emails: [...new Set([...ex.emails, ...n.emails])],
      phones: [...ex.phones, ...n.phones.filter((p) => !seen.has(p.number.replace(/\D/g, '')))],
      tags: [...new Set([...(ex.tags || []), ...n.tags])],
      notes: [ex.notes, n.notes].filter(Boolean).join('\n'),
      images: ex.images?.length ? ex.images : state.draft.images,
      followUpAt: n.followUpAt || ex.followUpAt,
      updatedAt: Date.now(),
    };
    await db.put(merged);
    upsert(merged);
    state.draft = null;
    state.capture = { front: null, back: null };
    toast('Merged into existing contact', 'success');
    navigate('detail', { id: ex.id }, true);
  },
  discard: async () => {
    const ok = await confirmDialog({ title: 'Discard this scan?', message: 'The extracted details won’t be saved.', confirmText: 'Discard', danger: true, icon: 'trash' });
    if (!ok) return;
    state.draft = null;
    state.capture = { front: null, back: null };
    navigate('home', {}, true);
  },
  'toggle-key': (el) => {
    const inp = $('#apiKeyInput');
    const show = inp.type === 'password';
    inp.type = show ? 'text' : 'password';
    el.setAttribute('aria-pressed', show);
    el.innerHTML = ic(show ? 'eye-slash' : 'eye', 'sm');
  },
  'set-tier': (el) => {
    settings.tier = el.dataset.tier;
    $$('[data-act="set-tier"]').forEach((b) => b.setAttribute('aria-pressed', b === el));
  },
  'save-key': async (el) => {
    const key = clean($('#apiKeyInput').value);
    if (!key) { toast('Paste your API key first', 'error'); $('#apiKeyInput').focus(); return; }
    el.disabled = true;
    el.innerHTML = `${ic('circle-notch', 'spin')} Testing…`;
    try {
      const models = await listModels(key);
      settings.apiKey = key;
      if (models.length) settings.models = models;
      toast('Connected — you’re ready to scan', 'success');
      rerender();
    } catch (e) {
      el.disabled = false;
      el.innerHTML = `${ic('check')} Save & Test Connection`;
      if (e instanceof TypeError) errorDialog(new AppError('Couldn’t reach the AI engine.', 'Check your internet connection.'));
      else confirmDialog({ title: e.message, message: e.hint || 'Check the key and try again.', confirmText: 'OK', cancelText: 'Close', danger: true });
    }
  },
  'remove-key': async () => {
    const ok = await confirmDialog({ title: 'Remove API key?', message: 'You’ll need to add it again to scan new cards. Saved contacts are kept.', confirmText: 'Remove', danger: true, icon: 'key' });
    if (!ok) return;
    settings.apiKey = '';
    rerender();
  },
  install: async () => {
    const p = state.installPrompt;
    if (!p) return;
    p.prompt();
    const { outcome } = await p.userChoice;
    state.installPrompt = null;
    if (outcome === 'accepted') toast('CardScan installed', 'success');
    rerender();
  },
  'export-csv': () => {
    if (!state.cards.length) { toast('No contacts to export yet', 'error'); return; }
    const list = current.view === 'contacts' ? filteredCards() : state.cards;
    download(`CardScan_Contacts_${today()}.csv`, toCSV(list), 'text/csv;charset=utf-8');
    toast(`Exported ${nf.format(list.length)} contacts`, 'success');
  },
  'export-vcf': () => {
    if (!state.cards.length) { toast('No contacts to export yet', 'error'); return; }
    shareOrDownload(`CardScan_Contacts_${today()}.vcf`, state.cards.map((c) => toVCard(c)).join('\r\n'), 'text/vcard', 'Contacts');
  },
  backup: () => {
    if (!state.cards.length) { toast('Nothing to back up yet', 'error'); return; }
    download(`CardScan_Backup_${today()}.json`, JSON.stringify({ app: 'cardscan', version: APP_VERSION, exportedAt: new Date().toISOString(), cards: state.cards }), 'application/json');
    toast('Backup downloaded', 'success');
  },
  restore: () => $('#restoreInput').click(),
  'clear-all': async () => {
    if (!state.cards.length) { toast('There are no contacts to delete'); return; }
    const ok = await confirmDialog({ title: `Delete all ${state.cards.length} contacts?`, message: 'This can’t be undone. Consider backing up or exporting first.', confirmText: 'Delete All', danger: true, icon: 'trash' });
    if (!ok) return;
    await db.clear();
    state.cards = [];
    toast('All contacts deleted', 'success');
    rerender();
  },
};

document.addEventListener('click', (e) => {
  const tab = e.target.closest('[data-tab]');
  if (tab) {
    if (current.view !== tab.dataset.tab) { if (tab.dataset.tab === 'contacts') state.filter = 'all'; navigate(tab.dataset.tab, {}, true); }
    return;
  }
  const el = e.target.closest('[data-act]');
  if (!el || el.disabled) return;
  const fn = actions[el.dataset.act];
  if (fn) { e.preventDefault(); fn(el); }
});

/* ---------------- Inputs: file, batch, restore, paste, drag & drop ---------------- */
['#cameraInput', '#fileInput'].forEach((sel) => {
  $(sel).addEventListener('change', (e) => { handleFile(e.target.files[0]); e.target.value = ''; });
});
$('#batchInput').addEventListener('change', (e) => { runBatch([...e.target.files]); e.target.value = ''; });
$('#restoreInput').addEventListener('change', async (e) => {
  const file = e.target.files[0];
  e.target.value = '';
  if (!file) return;
  try {
    const data = JSON.parse(await file.text());
    const cards = (Array.isArray(data) ? data : data.cards || []).filter((c) => c && c.id && c.createdAt);
    if (!cards.length) throw new Error('empty');
    const ok = await confirmDialog({ title: `Restore ${cards.length} contacts?`, message: 'Contacts from the backup will be added. Existing contacts with the same ID are replaced.', confirmText: 'Restore', icon: 'upload-simple' });
    if (!ok) return;
    const fixed = cards.map((c) => ({ ...emptyCard(), ...c }));
    await db.putMany(fixed);
    fixed.forEach(upsert);
    toast(`Restored ${fixed.length} contacts`, 'success');
    rerender();
  } catch { toast('That file isn’t a valid CardScan backup', 'error'); }
});
document.addEventListener('paste', (e) => {
  if (current.view !== 'home' || /input|textarea/i.test(document.activeElement?.tagName)) return;
  const item = [...(e.clipboardData?.items || [])].find((i) => i.type.startsWith('image/'));
  if (item) { state.captureTarget = state.capture.front ? 'back' : 'front'; handleFile(item.getAsFile()); }
});
let dragDepth = 0;
document.addEventListener('dragenter', (e) => {
  if (!e.dataTransfer?.types?.includes('Files')) return;
  if (dragDepth++ === 0) document.body.insertAdjacentHTML('beforeend', '<div class="drop-hint" id="dropHint">Drop card images to scan</div>');
});
document.addEventListener('dragleave', () => { if (--dragDepth <= 0) { dragDepth = 0; $('#dropHint')?.remove(); } });
document.addEventListener('dragover', (e) => e.preventDefault());
document.addEventListener('drop', (e) => {
  e.preventDefault();
  dragDepth = 0;
  $('#dropHint')?.remove();
  const files = [...(e.dataTransfer?.files || [])].filter((f) => f.type.startsWith('image/'));
  if (files.length > 1) { runBatch(files); return; }
  if (files[0]) { state.captureTarget = state.capture.front && !state.capture.back ? 'back' : 'front'; handleFile(files[0]); }
});

window.addEventListener('scroll', () => $('#appbar').classList.toggle('scrolled', window.scrollY > 4), { passive: true });
window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); state.installPrompt = e; if (current.view === 'settings') rerender(); });
window.addEventListener('offline', () => toast('You’re offline — saved contacts are still available'));

/* ---------------- Boot ---------------- */
(async function init() {
  $('#backBtn').innerHTML = ic('caret-left', 'md');
  try {
    state.cards = ((await db.all()) || []).map((c) => ({ ...emptyCard(), ...c, status: c.status || 'new' }));
  } catch (e) {
    console.error(e);
    toast('Storage is unavailable — contacts won’t be saved', 'error', { ms: 5000 });
  }
  const params = new URLSearchParams(location.search);
  const view = params.get('view');
  if (view === 'detail' && getCard(params.get('id'))) {
    history.replaceState({ view: 'home' }, '', location.pathname);
    navigate('detail', { id: params.get('id') });
  } else {
    const start = { view: TOP.includes(view) ? view : 'home' };
    history.replaceState(start, '', urlFor(start));
    render(start);
  }
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    navigator.serviceWorker.register('sw.js').catch((e) => console.warn('SW registration failed', e));
  }
  navigator.storage?.persist?.().catch(() => {});
})();
