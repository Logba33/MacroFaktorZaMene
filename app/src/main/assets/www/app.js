/* Makro – praćenje prehrane s prilagodljivom procjenom potrošnje. Svi podaci ostaju na uređaju. */
(() => {
'use strict';
const A = window.Algo;
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const num = v => (v == null || v === '') ? NaN : parseFloat(String(v).replace(',', '.').trim());
const r1 = n => Math.round(n * 10) / 10;
const f1 = n => (n == null || isNaN(n)) ? '–' : r1(n).toFixed(1).replace('.', ',');
const f0 = n => (n == null || isNaN(n)) ? '–' : String(Math.round(n));
const fg = n => { if (n == null || isNaN(n)) return '–'; const v = r1(n); return (Number.isInteger(v) ? String(v) : v.toFixed(1)).replace('.', ','); };
const fr = n => String(+n).replace('.', ',');
const f2 = n => String(Math.round(n * 100) / 100).replace('.', ',');
const fs = n => (n == null || isNaN(n)) ? '–' : (Math.round(n * 10) / 10).toFixed(1).replace('.', ',');
const sgn = (n, f) => (n > 0 ? '+' : n < 0 ? '−' : '±') + f(Math.abs(n));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const todayStr = () => A.ymd(new Date());
const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd');
const slug = s => norm(s).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const mean = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : null;

const MEALS = ['Doručak', 'Ručak', 'Večera', 'Užina', 'Pića'];
const DRINKS_MEAL = 4;
const WD = ['nedjelja', 'ponedjeljak', 'utorak', 'srijeda', 'četvrtak', 'petak', 'subota'];
const WDS = ['ned', 'pon', 'uto', 'sri', 'čet', 'pet', 'sub'];
const MON = ['sij', 'velj', 'ožu', 'tra', 'svi', 'lip', 'srp', 'kol', 'ruj', 'lis', 'stu', 'pro'];
const ACTIVITY = [[1, 'Sjedilački', 'uredski posao, malo kretanja'], [2, 'Lagano aktivan', 'šetnje, trening 1–3× tjedno'], [3, 'Umjereno aktivan', 'trening 3–5× tjedno'], [4, 'Vrlo aktivan', 'težak trening ili fizički posao'], [5, 'Ekstremno aktivan', 'sportaš, dva treninga dnevno']];
const RATES = { lose: [[0.25, 'Lagano'], [0.5, 'Umjereno'], [0.75, 'Brže'], [1, 'Agresivno']], gain: [[0.1, 'Polako'], [0.25, 'Umjereno'], [0.5, 'Brže']] };
const GOALS = [['lose', 'Smršaviti'], ['maintain', 'Održavati'], ['gain', 'Dobiti masu']];
const PROT = [['low', 'Umjereno', '1,6 g/kg'], ['mid', 'Visoko', '2,0 g/kg'], ['high', 'Jako visoko', '2,4 g/kg']];
const DIETS = [['balanced', 'Uravnoteženo'], ['lowfat', 'Nisko masti'], ['lowcarb', 'Nisko UH'], ['keto', 'Keto']];
const KEY = 'makro.v1';
const AI_KEY = 'makro.ai';
const NUTR = ['kcal', 'p', 'c', 'sug', 'f', 'sat', 'fib', 'salt'];
const OFF = 'https://world.openfoodfacts.org';
const native = window.AndroidBridge || null;

const ICON = {
  x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  l: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>',
  r: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5l7 7-7 7"/></svg>',
  plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
  scan: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 8V5h3M20 8V5h-3M4 16v3h3M20 16v3h-3M8 9v6M11 9v6M14 9v6M17 9v6"/></svg>',
  bolt: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M13 3L5 13h6l-1 8 8-10h-6z"/></svg>',
  chev: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M9 6l6 6-6 6"/></svg>',
  cam: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>',
  img: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><rect x="4" y="5" width="16" height="14" rx="2"/><path d="M4 16l5-5 4 4 2-2 5 5"/><circle cx="15.5" cy="9" r="1.3"/></svg>',
  text: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 5h14v10H9l-4 4z"/><path d="M9 9h6M9 12h4"/></svg>',
  spark: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M18.5 15.5l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7z"/></svg>',
  edit: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/></svg>',
  trash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M5 7h14M10 11v6M14 11v6M7 7l1 12h8l1-12M9 7V4h6v3"/></svg>'
};

/* ---------- Pohrana ---------- */
let S, MODEL = null, MODEL_MAP = null;
function blank() { return { v: 1, profile: null, goal: null, targets: [], days: {}, foods: [], recipes: [], lastCheckin: null, checkins: [] }; }
function load() {
  let d = null;
  try { const t = localStorage.getItem(KEY); if (t) d = JSON.parse(t); } catch (e) { d = null; }
  S = Object.assign(blank(), d || {});
  for (const k of ['targets', 'foods', 'recipes', 'checkins']) if (!Array.isArray(S[k])) S[k] = [];
  if (!S.days || typeof S.days !== 'object') S.days = {};
}
let saveTimer = null;
function save() { MODEL = null; clearTimeout(saveTimer); saveTimer = setTimeout(saveNow, 250); }
function saveNow() {
  clearTimeout(saveTimer); saveTimer = null;
  try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { toast('Spremanje nije uspjelo'); }
}
window.__flush = saveNow;
window.addEventListener('pagehide', saveNow);
document.addEventListener('visibilitychange', () => { if (document.hidden) saveNow(); });

/* ---------- Datumi ---------- */
function dLong(s) { const d = A.parse(s); return WDS[d.getDay()] + ', ' + d.getDate() + '. ' + MON[d.getMonth()] + ' ' + d.getFullYear(); }
function dShort(s) { const d = A.parse(s); return d.getDate() + '. ' + MON[d.getMonth()]; }
function dAxis(s) { const d = A.parse(s); return d.getDate() + '.' + (d.getMonth() + 1) + '.'; }
function dRel(s) {
  const dd = A.diffDays(s, todayStr());
  if (dd === 0) return 'Danas'; if (dd === 1) return 'Jučer'; if (dd === -1) return 'Sutra';
  const w = WD[A.parse(s).getDay()]; return w[0].toUpperCase() + w.slice(1);
}
function guessMeal() { const h = new Date().getHours(); return h < 11 ? 0 : h < 16 ? 1 : h < 21 ? 2 : 3; }

/* ---------- Namirnice ---------- */
function parseUnits(u) { return (u || '').split(';').filter(Boolean).map(x => { const i = x.lastIndexOf(':'); return { n: x.slice(0, i), g: +x.slice(i + 1) }; }).filter(x => x.n && x.g > 0); }
const BASE = (window.BASE_FOODS || []).map(([name, kcal, p, c, f, fib, u, sug, sat, salt]) => {
  const cn = Math.max(0, r1(c - fib));
  return { id: 'b:' + slug(name), name, brand: '', src: 'base', per: { kcal, p, c: cn, sug: Math.min(sug || 0, cn), f, sat: sat || 0, fib, salt: salt || 0 }, units: parseUnits(u) };
});
const BASE_MAP = new Map(BASE.map(f => [f.id, f]));
function recipeFood(r) {
  let g = 0; const t = {}; for (const k of NUTR) t[k] = 0;
  for (const it of r.items) { g += +it.grams || 0; for (const k of NUTR) t[k] += +it[k] || 0; }
  const total = num(r.totalG) > 0 ? num(r.totalG) : g;
  const per = {}; for (const k in t) per[k] = total > 0 ? t[k] / total * 100 : 0;
  const sv = Math.max(1, num(r.servings) || 1);
  return { id: r.id, name: r.name, brand: '', src: 'recipe', per, units: total > 0 ? [{ n: 'porcija', g: r1(total / sv) }] : [], totalG: total, tot: t };
}
function getFood(id) {
  if (!id) return null;
  if (id.startsWith('b:')) return BASE_MAP.get(id) || null;
  if (id.startsWith('r:')) { const r = S.recipes.find(x => x.id === id); return r ? recipeFood(r) : null; }
  return S.foods.find(x => x.id === id) || null;
}
function gramsFor(food, qty, unit) {
  if (!unit || unit === 'g') return qty;
  const u = (food.units || []).find(x => x.n === unit); return u ? qty * u.g : qty;
}
function macros(per, g) {
  const k = g / 100, o = {};
  for (const n of NUTR) { const v = (+per[n] || 0) * k; o[n] = n === 'kcal' ? Math.round(v) : n === 'salt' ? Math.round(v * 100) / 100 : r1(v); }
  return o;
}
function entryFrom(food, qty, unit, meal) {
  const g = gramsFor(food, qty, unit);
  return Object.assign({ id: uid(), meal, ref: food.id, src: food.src, name: food.name, brand: food.brand || '', qty, unit, grams: r1(g), per: food.per, units: food.units || [] }, macros(food.per, g));
}
function foodFromEntry(e) {
  const live = getFood(e.ref);
  return { id: e.ref, name: e.name, brand: e.brand, src: e.src, per: e.per, units: (live && live.units) || e.units || [], barcode: live && live.barcode };
}
function sumE(list) { const t = {}; for (const k of NUTR) t[k] = 0; for (const e of list) for (const k of NUTR) t[k] += +e[k] || 0; return t; }
function getDay(d, create) { let x = S.days[d]; if (!x && create) x = S.days[d] = { entries: [], weight: null }; return x || null; }
function qtyLabel(e) {
  if (!e.per) return 'Brzi unos';
  if (!e.unit || e.unit === 'g') return fg(e.qty) + ' g';
  if (e.unit === 'ml') return fg(e.qty) + ' ml';
  return fg(e.qty) + ' ' + e.unit + ' · ' + fg(e.grams) + ' g';
}
function srcTag(f) { return f.src === 'recipe' ? '<span class="tag">Recept</span>' : f.src === 'my' ? '<span class="tag">Moje</span>' : f.src === 'off' ? '<span class="tag">OFF</span>' : f.src === 'ai' ? '<span class="tag">AI</span>' : ''; }

function recentFoods(limit) {
  const seen = new Map(); const t = todayStr();
  const keys = Object.keys(S.days).filter(k => k <= t && A.diffDays(k, t) <= 90).sort().reverse();
  for (const k of keys) {
    for (const e of S.days[k].entries.slice().reverse()) {
      if (!e.per || !e.ref || seen.has(e.ref)) continue;
      const live = getFood(e.ref) || foodFromEntry(e);
      seen.set(e.ref, Object.assign({}, live, { lastQty: e.qty, lastUnit: e.unit }));
      if (seen.size >= limit) break;
    }
    if (seen.size >= limit) break;
  }
  return [...seen.values()];
}
function searchLocal(q, limit) {
  const toks = norm(q).split(/\s+/).filter(Boolean);
  if (!toks.length) return [];
  const rec = new Map(recentFoods(200).map((f, i) => [f.id, { f, i }]));
  const pool = [...S.foods, ...S.recipes.map(recipeFood), ...BASE];
  const aiSeen = new Set();
  for (const { f } of rec.values()) if (f.src === 'ai' && !aiSeen.has(norm(f.name))) { aiSeen.add(norm(f.name)); pool.push(f); }
  const out = [];
  for (const f of pool) {
    const hay = norm(f.name + ' ' + (f.brand || ''));
    if (!toks.every(t => hay.includes(t))) continue;
    let s = 0;
    if (hay.startsWith(toks[0])) s += 4;
    if ((' ' + hay).includes(' ' + toks[0])) s += 2;
    s += f.src === 'my' || f.src === 'recipe' ? 3 : f.src === 'off' ? 2 : 1;
    const r = rec.get(f.id);
    if (r) s += 5 - Math.min(4, r.i / 10);
    out.push({ f: r ? Object.assign({}, f, { lastQty: r.f.lastQty, lastUnit: r.f.lastUnit }) : f, s });
  }
  out.sort((a, b) => b.s - a.s || a.f.name.length - b.f.name.length);
  return out.slice(0, limit).map(x => x.f);
}

/* ---------- Open Food Facts ---------- */
const pendingHttp = new Map(); let httpSeq = 0;
window.__onHttp = (id, status, body) => { const f = pendingHttp.get(id); if (f) { pendingHttp.delete(id); f(status, body); } };
function http(method, url, headers, body, ms) {
  ms = ms || 60000;
  if (native && native.http) {
    return new Promise((res, rej) => {
      const id = 'h' + (++httpSeq);
      const t = setTimeout(() => { pendingHttp.delete(id); rej({ name: 'AbortError' }); }, ms);
      pendingHttp.set(id, (status, txt) => { clearTimeout(t); if (!status) rej(new Error(txt || 'network')); else res({ status, body: txt || '' }); });
      native.http(id, method, url, JSON.stringify(headers || {}), body || '');
    });
  }
  const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), ms);
  return fetch(url, { method, headers: headers || {}, body: body || undefined, signal: ctl.signal })
    .then(async r => ({ status: r.status, body: await r.text() }))
    .finally(() => clearTimeout(t));
}
async function fetchJ(url, ms) {
  const r = await http('GET', url, {}, null, ms || 15000);
  if (r.status >= 400) throw new Error('HTTP ' + r.status);
  return JSON.parse(r.body);
}
function netMsg(e) {
  if (!navigator.onLine) return 'Nema internetske veze.';
  if (e && e.name === 'AbortError') return 'Poslužitelj ne odgovara, pokušaj ponovno.';
  if (e && /429/.test(e.message)) return 'Previše pretraga u minuti. Pričekaj malo pa pokušaj ponovno.';
  return 'Pretraga nije uspjela. Pokušaj ponovno.';
}
function offToFood(p) {
  if (!p) return null;
  const n = p.nutriments || {};
  let kcal = num(n['energy-kcal_100g']);
  if (!isFinite(kcal)) { const kj = num(n.energy_100g); kcal = isFinite(kj) ? kj / 4.184 : NaN; }
  const name = String(p.product_name_hr || p.product_name || '').trim();
  if (!name || !isFinite(kcal)) return null;
  const v = k => { const x = num(n[k]); return isFinite(x) && x >= 0 ? x : 0; };
  const units = [];
  const sq = num(p.serving_quantity);
  if (isFinite(sq) && sq > 0) units.push({ n: 'porcija', g: r1(sq) });
  const code = String(p.code || '').replace(/[^0-9]/g, '');
  const salt = n.salt_100g != null && n.salt_100g !== '' ? v('salt_100g') : v('sodium_100g') * 2.5;
  return { id: 'off:' + code, name, brand: String(p.brands || '').split(',')[0].trim(), barcode: code, src: 'off', per: { kcal: r1(kcal), p: r1(v('proteins_100g')), c: r1(v('carbohydrates_100g')), sug: r1(v('sugars_100g')), f: r1(v('fat_100g')), sat: r1(v('saturated-fat_100g')), fib: r1(v('fiber_100g')), salt: Math.round(salt * 100) / 100 }, units };
}
const FIELDS = 'code,product_name,product_name_hr,brands,nutriments,serving_quantity';
async function offProduct(code) {
  const j = await fetchJ(OFF + '/api/v2/product/' + encodeURIComponent(code) + '.json?fields=' + FIELDS, 15000);
  return j && j.status === 1 ? offToFood(j.product) : null;
}
const offCache = new Map();
async function offSearch(q) {
  const key = norm(q);
  if (offCache.has(key)) return offCache.get(key);
  const j = await fetchJ(OFF + '/cgi/search.pl?search_terms=' + encodeURIComponent(q) + '&search_simple=1&action=process&json=1&page_size=40&sort_by=unique_scans_n&fields=' + FIELDS, 20000);
  const seen = new Set();
  const list = (j.products || []).map(offToFood).filter(f => f && f.barcode && !seen.has(f.id) && seen.add(f.id));
  offCache.set(key, list);
  return list;
}
function cacheOff(food) {
  if (food.src !== 'off') return;
  const i = S.foods.findIndex(x => x.id === food.id);
  const clean = { id: food.id, name: food.name, brand: food.brand, barcode: food.barcode, src: 'off', per: food.per, units: food.units || [] };
  if (i < 0) S.foods.push(clean);
}

/* ---------- Model i ciljevi ---------- */
function model() {
  if (!MODEL) { MODEL = S.profile ? A.model(S.days, S.profile, todayStr()) : []; MODEL_MAP = new Map(MODEL.map(r => [r.date, r])); }
  return MODEL;
}
function rowFor(d) { model(); return MODEL_MAP.get(d) || null; }
function latest() {
  const m = model(); const last = m[m.length - 1];
  let W = null; for (let i = m.length - 1; i >= 0; i--) if (m[i].trend != null) { W = m[i].trend; break; }
  return { E: last ? last.expenditure : (S.profile ? S.profile.initialTdee : 2000), W: W != null ? W : (S.profile ? S.profile.startWeight : 75) };
}
function targetFor(d) {
  let t = null; for (const x of S.targets) { if (x.from <= d) t = x; else break; }
  return t || S.targets[0] || null;
}
function computeTargets() {
  const { E, W } = latest(); const g = S.goal;
  if (g.program === 'manual' && g.manual) return Object.assign({ E, W, kgWeek: null, floored: false }, g.manual);
  return Object.assign({ E, W }, A.targets(S.profile, g, E, W));
}
function setTargets(t, note) {
  const d = todayStr();
  S.targets = S.targets.filter(x => x.from !== d);
  S.targets.push({ from: d, kcal: Math.round(t.kcal), p: Math.round(t.p), c: Math.round(t.c), f: Math.round(t.f), exp: t.E != null ? Math.round(t.E) : null, trend: t.W != null ? r1(t.W) : null, note: note || '' });
  S.targets.sort((a, b) => a.from < b.from ? -1 : a.from > b.from ? 1 : 0);
}
function checkinState() {
  if (!S.profile || !S.goal) return null;
  const t = todayStr(); const last = S.lastCheckin || S.profile.created || t;
  const dd = A.diffDays(last, t); const day = +S.goal.checkinDay;
  const due = dd >= 7 || (new Date().getDay() === day && dd >= 3);
  let next = A.addDays(last, 7);
  for (let i = 3; i <= 9; i++) { const c = A.addDays(last, i); if (A.parse(c).getDay() === day) { next = c; break; } }
  return { due, next: due ? t : next, last };
}

/* ---------- Listovi, poruke, dijalozi ---------- */
const stack = [];
function sheet(o) {
  const scrim = document.createElement('div'); scrim.className = 'scrim';
  const el = document.createElement('div');
  el.className = 'sheet' + (o.full ? ' full' : '');
  el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true');
  el.innerHTML = '<div class="sh-head"><h2>' + esc(o.title || '') + '</h2>' + (o.actions || '') + '<button class="ib" data-close aria-label="Zatvori">' + ICON.x + '</button></div><div class="sh-body">' + (o.body || '') + '</div>' + (o.foot ? '<div class="sh-foot">' + o.foot + '</div>' : '');
  document.body.append(scrim, el);
  const rec = { el, scrim, onClose: o.onClose };
  el._rec = rec; stack.push(rec);
  scrim.addEventListener('click', () => closeSheet(el));
  el.querySelector('[data-close]').addEventListener('click', () => closeSheet(el));
  requestAnimationFrame(() => requestAnimationFrame(() => { scrim.classList.add('in'); el.classList.add('in'); }));
  return el;
}
function closeSheet(el) {
  const rec = el ? el._rec : stack[stack.length - 1];
  const i = rec ? stack.indexOf(rec) : -1;
  if (i < 0) return;
  stack.splice(i, 1);
  rec.el.classList.remove('in'); rec.scrim.classList.remove('in');
  if (document.activeElement && rec.el.contains(document.activeElement)) document.activeElement.blur();
  setTimeout(() => { rec.el.remove(); rec.scrim.remove(); }, 280);
  if (rec.onClose) rec.onClose();
}
function onS(el, map) {
  el.addEventListener('click', e => { const b = e.target.closest('[data-s]'); if (b && el.contains(b) && map[b.dataset.s]) { e.preventDefault(); map[b.dataset.s](b, e); } });
}
let toastT = null;
function toast(msg, undo) {
  const el = $('#toast');
  el.innerHTML = '<span>' + esc(msg) + '</span>' + (undo ? '<button type="button">Poništi</button>' : '');
  if (undo) el.querySelector('button').onclick = () => { el.classList.remove('in'); undo(); };
  el.classList.add('in'); clearTimeout(toastT);
  toastT = setTimeout(() => el.classList.remove('in'), undo ? 5000 : 2600);
}
function confirmDlg(title, text, ok, danger) {
  return new Promise(res => {
    let yes = false;
    const el = sheet({ title, body: '<p class="mut">' + esc(text) + '</p>', foot: '<button class="btn" data-s="no">Odustani</button><button class="btn ' + (danger ? 'danger' : 'pri') + '" data-s="yes">' + esc(ok || 'U redu') + '</button>', onClose: () => res(yes) });
    onS(el, { no: () => closeSheet(el), yes: () => { yes = true; closeSheet(el); } });
  });
}
function askText(title, label, mode) {
  return new Promise(res => {
    let val = null;
    const el = sheet({ title, body: '<label class="f" for="askIn">' + esc(label) + '</label><input class="in" id="askIn" inputmode="' + (mode || 'text') + '" autocomplete="off">', foot: '<button class="btn" data-s="no">Odustani</button><button class="btn pri" data-s="ok">U redu</button>', onClose: () => res(val) });
    const inp = $('#askIn', el);
    const ok = () => { val = inp.value.trim() || null; closeSheet(el); };
    onS(el, { no: () => closeSheet(el), ok });
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') ok(); });
    setTimeout(() => inp.focus(), 320);
  });
}
function chipsHTML(name, opts, val) {
  return '<div class="chips" data-chips="' + name + '">' + opts.map(o => '<button type="button" class="chip' + (String(o[0]) === String(val) ? ' on' : '') + '" data-v="' + esc(o[0]) + '">' + esc(o[1]) + (o[2] ? ' <small>' + esc(o[2]) + '</small>' : '') + '</button>').join('') + '</div>';
}
function wireChips(root, onChange) {
  root.addEventListener('click', e => {
    const c = e.target.closest('.chip'); if (!c) return;
    const g = c.closest('[data-chips]'); if (!g || !root.contains(g)) return;
    $$('.chip', g).forEach(x => x.classList.toggle('on', x === c));
    onChange && onChange(g.dataset.chips, c.dataset.v);
  });
}
const chipVal = (root, name) => { const c = $('[data-chips="' + name + '"] .chip.on', root); return c ? c.dataset.v : null; };

/* ---------- Navigacija ---------- */
const VIEWS = { dnevnik: 'Dnevnik', trendovi: 'Trendovi', program: 'Program', namirnice: 'Namirnice', vise: 'Više' };
let view = 'dnevnik';
let cur = todayStr();
function go(v) {
  if (!VIEWS[v]) v = 'dnevnik';
  view = v;
  for (const k in VIEWS) $('#v-' + k).classList.toggle('on', k === v);
  $$('.tabs button').forEach(b => b.classList.toggle('on', b.dataset.v === v));
  $('#title').textContent = VIEWS[v];
  $('.fab').hidden = v !== 'dnevnik';
  if (location.hash !== '#' + v) { try { history.replaceState(null, '', '#' + v); } catch (e) { /* bez povijesti */ } }
  render();
  window.scrollTo(0, 0);
}
function render() {
  if (!S.profile) return;
  ({ dnevnik: renderDiary, trendovi: renderTrends, program: renderProgram, namirnice: renderLib, vise: renderMore })[view]();
}
window.__back = () => {
  if (stack.length) { closeSheet(); return true; }
  if (view !== 'dnevnik') { go('dnevnik'); return true; }
  if (cur !== todayStr()) { cur = todayStr(); renderDiary(); return true; }
  return false;
};

/* ---------- Dnevnik ---------- */
function macroCell(lbl, k, v, t) {
  const pct = t ? Math.min(100, v / t * 100) : 0;
  return '<div class="mc ' + k + '"><span class="ml">' + lbl + '</span><span class="mv"><b>' + f0(v) + '</b> / ' + (t != null ? f0(t) : '–') + ' g</span><div class="bar"><i style="width:' + pct.toFixed(1) + '%"></i></div></div>';
}
function nutLimits(tk) { tk = tk || 2000; return { fib: Math.round(tk / 1000 * 14), sug: Math.round(tk * 0.1 / 4), sat: Math.round(tk * 0.1 / 9), salt: 5 }; }
function nutriBlock(t, tk) {
  const L = nutLimits(tk);
  const cell = (k, l, v, ref, isMin) => {
    const pct = ref ? Math.min(100, v / ref * 100) : 0, over = !isMin && v > ref, F = k === 'salt' ? fs : f0;
    return '<div class="nc ' + k + (over ? ' over' : '') + '"><span>' + l + '</span><b>' + F(v) + '</b><small> / ' + (isMin ? '' : '≤') + F(ref) + ' g</small><div class="bar"><i style="width:' + pct.toFixed(1) + '%"></i></div></div>';
  };
  return '<div class="nut">' + cell('fib', 'Vlakna', t.fib, L.fib, true) + cell('sug', 'Šećeri', t.sug, L.sug) + cell('sat', 'Zasićene', t.sat, L.sat) + cell('salt', 'Sol', t.salt, L.salt) + '</div>';
}
function entryRow(e) {
  return '<button class="row" data-a="editE" data-id="' + esc(e.id) + '"><span class="nm"><b>' + esc(e.name) + '</b><small>' + esc((e.brand ? e.brand + ' · ' : '') + qtyLabel(e)) + '</small></span><span class="kc">' + f0(e.kcal) + '</span></button>';
}
function renderDiary() {
  const d = cur, t = todayStr();
  const day = getDay(d) || { entries: [], weight: null };
  const tot = sumE(day.entries), tg = targetFor(d);
  const tk = tg ? tg.kcal : 0, left = tk - tot.kcal, pct = tk ? Math.min(100, tot.kcal / tk * 100) : 0;
  const ck = checkinState(), row = rowFor(d);
  let h = '<div class="daynav"><button class="ib" data-a="dayPrev" aria-label="Prethodni dan">' + ICON.l + '</button><label class="dl"><b>' + dRel(d) + '</b><small>' + dLong(d) + '</small><input type="date" id="datePick" value="' + d + '" aria-label="Odaberi datum"></label><button class="ib" data-a="dayNext" aria-label="Sljedeći dan">' + ICON.r + '</button></div>';
  if (ck && ck.due && d === t) h += '<button class="banner" data-a="checkin"><b>Tjedni check-in je spreman</b><span>Pogledaj novu procjenu potrošnje i ciljeve →</span></button>';
  h += '<section class="card sum"><div class="sumtop"><div><div class="big' + (left < 0 ? ' over' : '') + '">' + f0(Math.abs(left)) + '</div><div class="lbl">' + (left < 0 ? 'kcal preko cilja' : 'kcal preostalo') + '</div></div>' +
    '<div class="sumr"><div><b>' + f0(tot.kcal) + '</b><span>pojedeno</span></div><div><b>' + f0(tk) + '</b><span>cilj</span></div></div></div>' +
    '<div class="bar kc"><i style="width:' + pct.toFixed(1) + '%"></i></div>' +
    '<div class="mac">' + macroCell('Proteini', 'p', tot.p, tg && tg.p) + macroCell('Ugljikohidrati', 'c', tot.c, tg && tg.c) + macroCell('Masti', 'f', tot.f, tg && tg.f) + '</div>' +
    nutriBlock(tot, tk) + '</section>';
  h += '<button class="card wrow" data-a="weight"><span class="wl">Težina</span>' + (row && row.trend != null ? '<span class="wt">trend ' + f1(row.trend) + '</span>' : '') + '<span class="wv">' + (day.weight != null ? f1(day.weight) + ' kg' : '<em>Upiši težinu</em>') + '</span></button>';
  h += waterCard(day) + drinksCard(day);
  MEALS.forEach((m, i) => {
    if (i === DRINKS_MEAL) return;
    const es = day.entries.filter(e => (e.meal | 0) === i); const s = sumE(es);
    h += '<section class="card meal"><div class="mh"><b>' + m + '</b><span>' + (es.length ? f0(s.kcal) + ' kcal · P ' + f0(s.p) + ' · UH ' + f0(s.c) + ' · M ' + f0(s.f) : '') + '</span><button class="ib add" data-a="add" data-m="' + i + '" aria-label="Dodaj: ' + m + '">' + ICON.plus + '</button></div>' + es.map(entryRow).join('') + '</section>';
  });
  h += '<div class="dayfoot"><button class="btn ghost" data-a="copyPrev">Kopiraj hranu s prethodnog dana</button>' +
    '<label class="tog"><input type="checkbox" id="incTog"' + (day.incomplete ? ' checked' : '') + '><span>Dan nije potpuno upisan<small>Takav dan algoritam preskače pri procjeni potrošnje.</small></span></label></div>';
  const v = $('#v-dnevnik'); v.innerHTML = h;
  $('#datePick', v).addEventListener('change', e => { if (e.target.value) { cur = e.target.value; renderDiary(); } });
  $('#incTog', v).addEventListener('change', e => { getDay(cur, true).incomplete = e.target.checked; save(); });
}
/* ---------- Voda i brza pića ---------- */
const fl = ml => String(Math.round(ml / 10) / 100).replace('.', ',');
function waterGoal() {
  if (S.waterGoal > 0) return S.waterGoal;
  const W = latest().W || 75;
  return Math.min(4000, Math.max(1500, Math.round(W * 35 / 250) * 250));
}
function waterCard(day) {
  const ml = +day.water || 0, goal = waterGoal(), pct = Math.min(100, ml / goal * 100);
  return '<section class="card water"><div class="hdr"><h3>Voda</h3><button class="lnkb" data-a="waterGoal" aria-label="Promijeni dnevni cilj vode"><b>' + fl(ml) + '</b> / ' + fl(goal) + ' l</button></div>' +
    '<div class="bar wb"><i style="width:' + pct.toFixed(1) + '%"></i></div>' +
    '<div class="wbtns"><button class="btn ghost" data-a="water" data-ml="-250" aria-label="Oduzmi 250 ml"' + (ml > 0 ? '' : ' disabled') + '>−</button>' +
    '<button class="btn" data-a="water" data-ml="250">+ čaša <small>0,25 l</small></button><button class="btn" data-a="water" data-ml="500">+ boca <small>0,5 l</small></button></div></section>';
}
function drinkFood(dr) { return { id: dr.ref || ('drink:' + dr.id), name: dr.name, brand: '', src: dr.src || 'base', per: dr.per, units: [] }; }
function drinksCard(day) {
  const es = day.entries.filter(e => (e.meal | 0) === DRINKS_MEAL), t = sumE(es);
  const tiles = (S.drinks || []).map(dr => {
    const n = es.filter(e => e.drink === dr.id).length;
    return '<div class="dt' + (n ? ' on' : '') + '"><b>' + esc(dr.name) + '</b><small>' + fl(dr.ml) + ' l · ' + f0(macros(dr.per, dr.ml).kcal) + ' kcal</small>' +
      '<div class="dc"><button class="dbtn" data-a="drink" data-id="' + esc(dr.id) + '" data-d="-1" aria-label="Manje: ' + esc(dr.name) + '"' + (n ? '' : ' disabled') + '>−</button><span>' + n + '</span>' +
      '<button class="dbtn plus" data-a="drink" data-id="' + esc(dr.id) + '" data-d="1" aria-label="Još jedno: ' + esc(dr.name) + '">+</button></div></div>';
  }).join('');
  return '<section class="card meal drinks"><div class="mh"><b>Pića</b><span>' + (es.length ? f0(t.kcal) + ' kcal' + (t.sug >= 1 ? ' · šećeri ' + f0(t.sug) + ' g' : '') : '') + '</span>' +
    '<button class="ib" data-a="editDrinks" aria-label="Uredi brza pića">' + ICON.edit + '</button><button class="ib add" data-a="add" data-m="' + DRINKS_MEAL + '" aria-label="Dodaj drugo piće">' + ICON.plus + '</button></div>' +
    (tiles ? '<div class="dgrid">' + tiles + '</div>' : '<p class="empty">Dodaj pića koja često piješ (olovka gore desno).</p>') +
    es.filter(e => !e.drink).map(entryRow).join('') + '</section>';
}
function drinkTap(id, dir) {
  const dr = (S.drinks || []).find(x => x.id === id); if (!dr) return;
  const dd = getDay(cur, true);
  if (dir > 0) {
    const e = entryFrom(drinkFood(dr), dr.ml, 'ml', DRINKS_MEAL); e.drink = dr.id;
    dd.entries.push(e);
  } else {
    for (let i = dd.entries.length - 1; i >= 0; i--) if (dd.entries[i].drink === dr.id) { dd.entries.splice(i, 1); break; }
  }
  save(); renderDiary();
}
function openWaterGoal() {
  const auto = !(S.waterGoal > 0);
  const el = sheet({
    title: 'Dnevni cilj vode',
    body: chipsHTML('wg', [['0', 'Automatski'], ['1500', '1,5 l'], ['2000', '2 l'], ['2500', '2,5 l'], ['3000', '3 l'], ['3500', '3,5 l'], ['4000', '4 l']], auto ? '0' : String(S.waterGoal)) +
      '<label class="f" for="wgIn">Ili upiši (litre)</label><input class="in" id="wgIn" inputmode="decimal" placeholder="npr. 2,75" value="' + (auto ? '' : esc(fl(S.waterGoal))) + '">' +
      '<p class="info" style="margin-top:12px">Automatski cilj je 35 ml po kilogramu tjelesne mase, trenutno ' + fl(auto ? waterGoal() : Math.min(4000, Math.max(1500, Math.round((latest().W || 75) * 35 / 250) * 250))) + ' l. Kad je vruće ili puno treniraš, treba ti i više. Ovdje se broji samo čista voda, a ostala pića upisuješ ispod, u Pićima.</p>',
    foot: '<button class="btn" data-s="no">Odustani</button><button class="btn pri" data-s="ok">Spremi</button>'
  });
  let pick = auto ? 0 : S.waterGoal;
  wireChips(el, (n, v) => { if (n === 'wg') { pick = +v; $('#wgIn', el).value = pick ? fl(pick) : ''; } });
  $('#wgIn', el).addEventListener('input', e => { const l = num(e.target.value); pick = l > 0 ? Math.round(l * 1000) : 0; $$('[data-chips="wg"] .chip', el).forEach(c => c.classList.toggle('on', +c.dataset.v === pick)); });
  onS(el, {
    no: () => closeSheet(el),
    ok: () => { if (pick && (pick < 500 || pick > 8000)) { toast('Upiši cilj između 0,5 i 8 litara'); return; } S.waterGoal = pick; save(); closeSheet(el); render(); }
  });
}
function openDrinks() {
  const list = (S.drinks || []).map(d => Object.assign({}, d));
  const el = sheet({
    title: 'Brza pića',
    body: '<p class="info">Pića s ovog popisa imaju gumbe + i − u dnevniku. Svaki klik na + upiše jednu porciju zadane količine.</p><div id="drl"></div>' +
      '<button class="btn ghost wide" data-s="add" style="margin-top:12px">' + ICON.plus + ' Dodaj piće</button>',
    foot: '<button class="btn" data-s="no">Odustani</button><button class="btn pri" data-s="ok">Spremi</button>'
  });
  function draw() {
    $('#drl', el).innerHTML = list.length ? list.map((d, i) => '<div class="drow"><span class="nm"><b>' + esc(d.name) + '</b><small>' + f0(d.per.kcal) + ' kcal na 100 ml · ' + f0(macros(d.per, d.ml).kcal) + ' kcal po porciji</small></span>' +
      '<input class="gi" inputmode="decimal" data-i="' + i + '" value="' + esc(fg(d.ml)) + '" aria-label="Količina u ml"><span class="gu">ml</span>' +
      '<button class="ib" data-s="rm" data-i="' + i + '" aria-label="Ukloni ' + esc(d.name) + '">' + ICON.x + '</button></div>').join('') : '<p class="empty">Popis je prazan.</p>';
  }
  el.addEventListener('input', e => {
    const t = e.target; if (!t.classList.contains('gi')) return;
    const v = num(t.value), d = list[+t.dataset.i]; if (!(v > 0) || !d) return;
    d.ml = r1(v);
    const sm = t.closest('.drow').querySelector('small');
    if (sm) sm.textContent = f0(d.per.kcal) + ' kcal na 100 ml · ' + f0(macros(d.per, d.ml).kcal) + ' kcal po porciji';
  });
  onS(el, {
    add: () => openPicker({ title: 'Dodaj brzo piće', pickLabel: 'Dodaj u brza pića', pick: it => { list.push({ id: 'd' + uid(), ref: it.ref, src: it.src, name: it.name, per: it.per, ml: it.grams }); draw(); } }),
    rm: b => { list.splice(+b.dataset.i, 1); draw(); },
    no: () => closeSheet(el),
    ok: () => {
      $$('.gi', el).forEach(inp => { const v = num(inp.value); if (v > 0) list[+inp.dataset.i].ml = r1(v); });
      S.drinks = list; save(); closeSheet(el); render(); toast('Brza pića spremljena');
    }
  });
  draw();
}
function defaultDrinks() {
  return ['b:hidra-iso', 'b:coca-cola-zero', 'b:pivo'].map(id => BASE_MAP.get(id)).filter(Boolean)
    .map(f => ({ id: 'd' + uid(), ref: f.id, src: 'base', name: f.name, per: f.per, ml: 500 }));
}

function copyPrev() {
  const p = A.addDays(cur, -1), pd = getDay(p);
  if (!pd || !pd.entries.length) { toast('Prethodni dan nema upisane hrane'); return; }
  const dd = getDay(cur, true), before = dd.entries.slice();
  for (const e of pd.entries) dd.entries.push(Object.assign({}, e, { id: uid() }));
  save(); render();
  toast('Kopirano unosa: ' + pd.entries.length, () => { dd.entries = before; save(); render(); });
}
function editEntry(d, id) {
  const dd = getDay(d); const e = dd && dd.entries.find(x => x.id === id);
  if (!e) return;
  if (!e.per) openQuick({ date: d, entry: e });
  else openFoodSheet(foodFromEntry(e), { date: d, entry: e });
}
function removeEntry(d, id) {
  const dd = getDay(d); const i = dd ? dd.entries.findIndex(x => x.id === id) : -1;
  if (i < 0) return;
  const [e] = dd.entries.splice(i, 1);
  save(); render();
  toast('Obrisano: ' + e.name, () => { dd.entries.splice(i, 0, e); save(); render(); });
}

/* ---------- Dodavanje hrane ---------- */
function foodRow(f) {
  const sub = f.lastQty != null && f.per ? (fg(f.lastQty) + ' ' + (f.lastUnit && f.lastUnit !== 'g' ? f.lastUnit : 'g') + ' · ' + f0(macros(f.per, gramsFor(f, f.lastQty, f.lastUnit)).kcal) + ' kcal') : ('100 g · P ' + fg(f.per.p) + ' · UH ' + fg(f.per.c) + ' · M ' + fg(f.per.f));
  return '<button class="row" data-s="food" data-id="' + esc(f.id) + '"><span class="nm"><b>' + esc(f.name) + srcTag(f) + '</b><small>' + esc((f.brand ? f.brand + ' · ' : '') + sub) + '</small></span><span class="kc">' + f0(f.per.kcal) + '<small>kcal/100 g</small></span></button>';
}
function openPicker(ctx) {
  const pick = !!ctx.pick;
  let added = 0;
  const shown = new Map();
  let offRes = null, offQ = '';
  const el = sheet({
    title: pick ? (ctx.title || 'Dodaj sastojak') : MEALS[ctx.meal], full: true,
    body: '<div class="sbox"><input id="q" type="search" placeholder="Pretraži hranu ili proizvod…" autocomplete="off" enterkeyhint="search" aria-label="Pretraži hranu"></div>' +
      '<div class="qa"><button class="qbtn" data-s="scan">' + ICON.scan + '<span>Skeniraj barkod</span></button>' +
      (pick ? '' : '<button class="qbtn" data-s="aiPhoto">' + ICON.cam + '<span>Slikaj obrok</span></button><button class="qbtn" data-s="aiText">' + ICON.edit + '<span>Upiši ručno</span></button><button class="qbtn" data-s="quick">' + ICON.bolt + '<span>Brzi unos</span></button>') +
      '<button class="qbtn" data-s="new">' + ICON.plus + '<span>Nova namirnica</span></button><button class="qbtn" data-s="code">' + ICON.scan + '<span>Upiši barkod</span></button></div><div id="res"></div>'
  });
  const q = $('#q', el), res = $('#res', el), title = $('.sh-head h2', el);
  const reg = list => { for (const f of list) shown.set(f.id, f); return list.map(foodRow).join(''); };
  function draw() {
    const s = q.value.trim(); let h = '';
    shown.clear();
    if (!s) {
      const rec = recentFoods(30);
      const mine = S.foods.filter(f => f.src === 'my').slice(-20).reverse();
      const recs = S.recipes.map(recipeFood);
      if (rec.length) h += '<div class="sec">Nedavno</div>' + reg(rec);
      if (recs.length) h += '<div class="sec">Recepti</div>' + reg(recs);
      if (mine.length) h += '<div class="sec">Moje namirnice</div>' + reg(mine);
      if (!h) h = '<p class="empty">Upiši naziv namirnice ili proizvoda.<br>Ugrađena baza ima osnovne namirnice, a pretraga online pokriva proizvode iz trgovina.</p>';
    } else {
      const loc = searchLocal(s, 40);
      h += loc.length ? reg(loc) : '<p class="empty">Nema rezultata u ugrađenoj bazi.</p>';
      h += '<div class="online">';
      if (offRes === 'loading' && offQ === s) h += '<p class="info"><span class="spin"></span>Pretražujem Open Food Facts…</p>';
      else if (offRes && offRes.err && offQ === s) h += '<p class="info">' + esc(offRes.err) + '</p><button class="btn ghost wide" data-s="online">Pokušaj ponovno</button>';
      else if (Array.isArray(offRes) && offQ === s) h += '<div class="sec"><span>Open Food Facts</span><span>' + offRes.length + '</span></div>' + (offRes.length ? reg(offRes) : '<p class="empty">Nema proizvoda za ovaj upit.</p>');
      else h += '<button class="btn ghost wide" data-s="online">Pretraži proizvode online: „' + esc(s) + '“</button>';
      h += '</div>';
    }
    res.innerHTML = h;
  }
  async function online() {
    const s = q.value.trim(); if (s.length < 2) return;
    if (offQ === s && (offRes === 'loading' || Array.isArray(offRes))) return;
    offQ = s; offRes = 'loading'; draw();
    let r; try { r = await offSearch(s); } catch (e) { r = { err: netMsg(e) }; }
    if (offQ === s) { offRes = r; if (q.value.trim() === s) draw(); }
  }
  let autoT = null;
  function choose(food) {
    if (pick) openFoodSheet(food, { pickLabel: ctx.pickLabel, pick: item => { ctx.pick(item); closeSheet(el); } });
    else openFoodSheet(food, { meal: ctx.meal, date: ctx.date, onAdded: () => { added++; title.textContent = MEALS[ctx.meal] + ' · dodano ' + added; } });
  }
  async function byCode(code) {
    code = String(code || '').replace(/[^0-9]/g, '');
    if (code.length < 6) { if (code) toast('Barkod nije ispravan'); return; }
    const local = S.foods.find(f => f.barcode === code);
    if (local) { choose(local); return; }
    const r = await lookupOnline(code);
    if (r && r.id) { choose(r); return; }
    unknownBarcode(code, r && r.offline, f => choose(f));
  }
  q.addEventListener('input', () => {
    draw(); clearTimeout(autoT);
    const s = q.value.trim();
    if (s.length >= 3) autoT = setTimeout(() => { if (q.value.trim() === s && el.isConnected) online(); }, 900);
  });
  q.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); q.blur(); online(); } });
  onS(el, {
    food: b => { const f = shown.get(b.dataset.id); if (f) choose(f); },
    online,
    scan: async () => { const c = await scanBarcode(); if (c) byCode(c); },
    code: async () => { const c = await askText('Upiši barkod', 'Broj ispod crtica na ambalaži', 'numeric'); if (c) byCode(c); },
    quick: () => openQuick({ meal: ctx.meal, date: ctx.date, onAdded: () => { added++; title.textContent = MEALS[ctx.meal] + ' · dodano ' + added; } }),
    new: () => openFoodEditor(null, { name: q.value.trim(), after: f => choose(f) }),
    aiPhoto: () => openAIMeal(ctx, 'photo', onAdded),
    aiText: () => openAIMeal(ctx, 'list', onAdded)
  });
  function onAdded(n) { added += n || 1; title.textContent = MEALS[ctx.meal] + ' · dodano ' + added; }
  draw();
  if (ctx.scan) setTimeout(() => $('[data-s="scan"]', el).click(), 350);
}
function scanBarcode() {
  if (native && native.scanBarcode) {
    return new Promise(res => {
      window.__onBarcode = (code, err) => { window.__onBarcode = null; if (err) toast('Skeniranje nije uspjelo: ' + err); res(code || null); };
      try { native.scanBarcode(); } catch (e) { window.__onBarcode = null; res(null); }
    });
  }
  return askText('Upiši barkod', 'Skener radi u Android aplikaciji. Ovdje upiši broj ispod crtica.', 'numeric');
}
function openFoodSheet(food, o) {
  const edit = o.entry || null;
  const units = [{ n: 'g', g: 1 }].concat(food.units || []);
  let unit = edit ? (edit.unit || 'g') : (food.lastUnit || (food.units && food.units[0] ? food.units[0].n : 'g'));
  if (!units.some(u => u.n === unit)) unit = 'g';
  let qty = edit ? edit.qty : (food.lastQty != null ? food.lastQty : (unit === 'g' ? 100 : 1));
  let meal = edit ? (edit.meal | 0) : (o.meal != null ? o.meal : guessMeal());
  const p = food.per;
  const el = sheet({
    title: food.name,
    body: '<p class="info">' + esc(food.brand ? food.brand + ' · ' : '') + 'na 100 g: ' + f0(p.kcal) + ' kcal · P ' + fg(p.p) + ' · UH ' + fg(p.c) + ' · M ' + fg(p.f) + (p.fib ? ' · vlakna ' + fg(p.fib) : '') + '</p>' +
      '<div class="amt"><input id="qty" inputmode="decimal" value="' + esc(fg(qty)) + '" aria-label="Količina">' +
      chipsHTML('unit', units.map(u => [u.n, u.n, u.n === 'g' ? '' : fg(u.g) + ' g']), unit) + '</div>' +
      '<div class="prev" id="prev"></div><p class="prev2" id="prev2"></p>' +
      (o.pick ? '' : '<label class="f">Obrok</label>' + chipsHTML('meal', MEALS.map((m, i) => [i, m]), meal)) +
      (food.src === 'my' || food.src === 'off' ? '<p class="info" style="margin-top:16px"><button class="btn ghost" data-s="editFood">Uredi namirnicu</button></p>' : ''),
    foot: (edit ? '<button class="btn danger" data-s="del" aria-label="Obriši unos">' + ICON.trash + '</button>' : '') + '<button class="btn pri" data-s="ok">' + (edit ? 'Spremi' : o.pick ? (o.pickLabel || 'Dodaj u recept') : 'Dodaj') + '</button>'
  });
  const qi = $('#qty', el), pv = $('#prev', el), pv2 = $('#prev2', el);
  function upd() {
    const q = num(qi.value);
    const m = macros(p, gramsFor(food, q > 0 ? q : 0, unit));
    pv.innerHTML = '<div><b>' + f0(m.kcal) + '</b><span>kcal</span></div><div class="p"><b>' + fg(m.p) + '</b><span>proteini</span></div><div class="c"><b>' + fg(m.c) + '</b><span>UH</span></div><div class="f"><b>' + fg(m.f) + '</b><span>masti</span></div>';
    pv2.textContent = 'Šećeri ' + fg(m.sug) + ' g · zasićene ' + fg(m.sat) + ' g · vlakna ' + fg(m.fib) + ' g · sol ' + fs(m.salt) + ' g';
  }
  wireChips(el, (name, v) => {
    if (name === 'unit') {
      const q = num(qi.value), oldG = gramsFor(food, q > 0 ? q : 0, unit);
      unit = v;
      if (oldG > 0) { const g1 = gramsFor(food, 1, unit); qi.value = fg(unit === 'g' ? oldG : Math.max(0.5, Math.round(oldG / g1 * 2) / 2)); }
      upd();
    }
    if (name === 'meal') meal = +v;
  });
  qi.addEventListener('input', upd);
  qi.addEventListener('focus', () => qi.select());
  qi.addEventListener('keydown', e => { if (e.key === 'Enter') $('[data-s="ok"]', el).click(); });
  upd();
  onS(el, {
    ok: () => {
      const q = num(qi.value);
      if (!(q > 0)) { toast('Upiši količinu'); qi.focus(); return; }
      if (o.pick) { cacheOff(food); save(); const g = gramsFor(food, q, unit); o.pick(Object.assign({ id: uid(), name: food.name, ref: food.id, src: food.src, per: p, grams: r1(g), qty: q, unit }, macros(p, g))); closeSheet(el); return; }
      cacheOff(food);
      const dd = getDay(o.date, true);
      if (edit) {
        const i = dd.entries.findIndex(x => x.id === edit.id);
        const ne = entryFrom(food, q, unit, meal); ne.id = edit.id;
        if (i >= 0) dd.entries[i] = ne; else dd.entries.push(ne);
        save(); closeSheet(el); render();
      } else {
        dd.entries.push(entryFrom(food, q, unit, meal));
        save(); closeSheet(el); render();
        toast('Dodano: ' + food.name);
        o.onAdded && o.onAdded();
      }
    },
    del: () => { closeSheet(el); removeEntry(o.date, edit.id); },
    editFood: () => { const f = getFood(food.id) || food; closeSheet(el); openFoodEditor(f, {}); }
  });
}
function openQuick(o) {
  const e = o.entry || null;
  let meal = e ? (e.meal | 0) : (o.meal != null ? o.meal : guessMeal());
  const v = k => e && e[k] != null ? esc(fg(e[k])) : '';
  const el = sheet({
    title: e ? 'Uredi brzi unos' : 'Brzi unos',
    body: '<label class="f" for="qN">Naziv (neobavezno)</label><input class="in" id="qN" value="' + esc(e && e.name !== 'Brzi unos' ? e.name : '') + '" placeholder="npr. Ručak u restoranu">' +
      '<label class="f" for="qK">Kalorije (kcal)</label><input class="in" id="qK" inputmode="decimal" value="' + v('kcal') + '" placeholder="izračunat će se iz makrosa ako ostaviš prazno">' +
      '<div class="row2"><div><label class="f" for="qP">Proteini (g)</label><input class="in" id="qP" inputmode="decimal" value="' + v('p') + '"></div><div><label class="f" for="qC">UH (g)</label><input class="in" id="qC" inputmode="decimal" value="' + v('c') + '"></div><div><label class="f" for="qF">Masti (g)</label><input class="in" id="qF" inputmode="decimal" value="' + v('f') + '"></div></div>' +
      '<div class="row2"><div><label class="f" for="qS">Šećeri (g)</label><input class="in" id="qS" inputmode="decimal" value="' + v('sug') + '"></div><div><label class="f" for="qV">Vlakna (g)</label><input class="in" id="qV" inputmode="decimal" value="' + v('fib') + '"></div></div>' +
      '<label class="f">Obrok</label>' + chipsHTML('meal', MEALS.map((m, i) => [i, m]), meal),
    foot: (e ? '<button class="btn danger" data-s="del" aria-label="Obriši unos">' + ICON.trash + '</button>' : '') + '<button class="btn pri" data-s="ok">' + (e ? 'Spremi' : 'Dodaj') + '</button>'
  });
  wireChips(el, (n, val) => { if (n === 'meal') meal = +val; });
  onS(el, {
    ok: () => {
      const g = id => { const x = num($(id, el).value); return x > 0 ? x : 0; };
      const p = g('#qP'), c = g('#qC'), f = g('#qF');
      let kcal = g('#qK'); if (!kcal) kcal = p * 4 + c * 4 + f * 9;
      if (!(kcal > 0)) { toast('Upiši kalorije ili makronutrijente'); return; }
      const ne = { id: e ? e.id : uid(), meal, ref: null, src: 'quick', name: $('#qN', el).value.trim() || 'Brzi unos', brand: '', qty: 1, unit: '', grams: 0, per: null, units: [], kcal: Math.round(kcal), p: r1(p), c: r1(c), sug: r1(g('#qS')), f: r1(f), sat: 0, fib: r1(g('#qV')), salt: 0 };
      const dd = getDay(o.date, true);
      const i = e ? dd.entries.findIndex(x => x.id === e.id) : -1;
      if (i >= 0) dd.entries[i] = ne; else dd.entries.push(ne);
      save(); closeSheet(el); render();
      if (!e) { toast('Dodano: ' + ne.name); o.onAdded && o.onAdded(); }
    },
    del: () => { closeSheet(el); removeEntry(o.date, e.id); }
  });
}

async function lookupOnline(code) {
  toast('Tražim proizvod ' + code + '…');
  try {
    const f = await offProduct(code);
    if (f) { cacheOff(f); save(); return f; }
    return null;
  } catch (e) { return { offline: true }; }
}
async function unknownBarcode(code, offline, after) {
  const k = await choiceDlg(offline ? 'Nema veze s bazom proizvoda' : 'Proizvod nije pronađen',
    'Barkod ' + code + (offline ? ' još nije spremljen na mobitelu, a online baza trenutno nije dostupna.' : ' nije u bazi Open Food Facts.') + ' Upiši ga jednom i aplikacija će ga zauvijek prepoznati, i bez interneta.',
    [['label', 'Slikaj deklaraciju (AI)'], ['manual', 'Upiši ručno']]);
  if (k) openFoodEditor(null, { barcode: code, autoLabel: k === 'label' ? 'camera' : null, after });
}
function choiceDlg(title, text, opts) {
  return new Promise(res => {
    let val = null;
    const el = sheet({ title, body: '<p class="mut">' + esc(text) + '</p><div class="stackb">' + opts.map((o, i) => '<button class="btn ' + (i ? '' : 'pri') + ' wide" data-s="c" data-k="' + esc(o[0]) + '">' + esc(o[1]) + '</button>').join('') + '</div>', onClose: () => res(val) });
    onS(el, { c: b => { val = b.dataset.k; closeSheet(el); } });
  });
}

/* ---------- Fotografije ---------- */
// Obrok: 1024 px je dovoljno AI-ju i šalje se brže; deklaracija: 1280 px da se brojke dobro čitaju.
const PHOTO_MEAL = 1024, PHOTO_LABEL = 1280;
function getPhoto(source, max) {
  max = max || PHOTO_LABEL;
  if (native && native.photo) {
    return new Promise(res => {
      window.__onPhoto = (b64, err) => { window.__onPhoto = null; if (err) toast(err); res(b64 || null); };
      try { native.photo(source + ':' + max); } catch (e) { window.__onPhoto = null; res(null); }
    });
  }
  return new Promise(res => {
    const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*';
    if (source === 'camera') inp.setAttribute('capture', 'environment');
    inp.addEventListener('change', async () => {
      const f = inp.files && inp.files[0]; if (!f) { res(null); return; }
      try { res(await downscale(f, max)); } catch (e) { toast('Slika se ne može otvoriti'); res(null); }
    });
    inp.click();
  });
}
async function downscale(file, max) {
  max = max || PHOTO_LABEL;
  const bmp = await createImageBitmap(file);
  const k = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas'); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
  c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', max <= 1100 ? 0.78 : 0.85).split(',')[1];
}

/* ---------- AI (Google Gemini ili Claude, s korisnikovim ključem) ---------- */
const GEMINI_MODELS = ['gemini-3.6-flash', 'gemini-flash-latest', 'gemini-3.5-flash', 'gemini-3.5-flash-lite', 'gemini-flash-lite-latest', 'gemini-3.1-flash-lite', 'gemini-2.5-flash', 'gemini-2.5-flash-lite'];
const MODELS_V = 2; // kad se popis promijeni, zaboravi zapamćeni model
// Razmišljanje modela je najveći dio čekanja, a za procjenu hrane ne treba. Za svaki model redom
// probamo razine dok jednu ne prihvati; koja je prošla, pamti se.
function thinkOpts(m) {
  if (/2\.5-flash-lite/.test(m)) return [null];
  if (/2\.5/.test(m)) return [{ thinkingBudget: 0 }, null];
  return [{ thinkingLevel: 'minimal' }, { thinkingLevel: 'low' }, null];
}
const wait = ms => new Promise(r => setTimeout(r, ms));
const busyStatus = st => st === 500 || st === 502 || st === 503 || st === 504 || st === 529;
function aiCfg() {
  let c = {};
  try { c = JSON.parse(localStorage.getItem(AI_KEY) || '{}') || {}; } catch (e) { c = {}; }
  const fresh = c.mv === MODELS_V;
  return { provider: c.provider === 'claude' ? 'claude' : 'gemini', keys: Object.assign({ gemini: '', claude: '' }, c.keys || {}), claudeModel: c.claudeModel || 'claude-haiku-5-5', geminiModel: fresh ? c.geminiModel || '' : '', think: fresh && c.think ? c.think : {}, mv: MODELS_V };
}
function aiKey(c) { c = c || aiCfg(); return (c.keys[c.provider] || '').trim(); }
function setAiCfg(c) { try { localStorage.setItem(AI_KEY, JSON.stringify(c)); } catch (e) { toast('Ključ nije spremljen'); } }
function aiErr(status, body) {
  let msg = '';
  try { const j = JSON.parse(body); msg = (j.error && (j.error.message || j.error.type)) || ''; } catch (e) { msg = ''; }
  const err = new Error(msg || ('HTTP ' + status)); err.status = status; return err;
}
function aiErrMsg(e) {
  if (!e) return 'AI analiza nije uspjela.';
  if (e.code === 'nokey') return 'Prvo upiši API ključ (Više → AI analiza hrane).';
  if (e.code === 'parse') return 'AI je vratio neočekivan odgovor. Pokušaj ponovno.';
  if (e.name === 'AbortError') return 'AI predugo ne odgovara. Pokušaj ponovno.';
  const m = String(e.message || '');
  if (e.status === 401 || e.status === 403 || /api[ _-]?key/i.test(m)) return 'API ključ nije ispravan. Provjeri ga u Više → AI analiza hrane.';
  if (busyStatus(e.status) || /overload|high demand|unavailable/i.test(m)) return 'AI servis je trenutno preopterećen. To je privremeno: pričekaj minutu pa pokušaj ponovno.';
  if (e.status === 429) return 'Dosegnuto je ograničenje besplatnih zahtjeva u minuti. Pričekaj minutu pa pokušaj ponovno.';
  if (e.status === 402 || /credit|billing|balance/i.test(m)) return 'Na AI računu nema dovoljno kredita.';
  if (!e.status) return 'Nema veze s AI servisom. Provjeri internet.';
  return 'AI greška: ' + m.slice(0, 160);
}
function parseAIJson(t) {
  t = String(t || '').trim().replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/, '');
  try { return JSON.parse(t); } catch (e) { /* nastavi */ }
  const a = t.indexOf('{'), b = t.lastIndexOf('}');
  if (a >= 0 && b > a) { try { return JSON.parse(t.slice(a, b + 1)); } catch (e) { /* nastavi */ } }
  throw { code: 'parse' };
}
async function aiCall(prompt, img, onStatus) {
  const c = aiCfg(), key = aiKey(c);
  if (!key) throw { code: 'nokey' };
  const say = t => { try { onStatus && onStatus(t); } catch (e) { /* ignore */ } };
  let text = '';
  if (c.provider === 'claude') {
    const content = [];
    if (img) content.push({ type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: img } });
    content.push({ type: 'text', text: prompt });
    const body = JSON.stringify({ model: c.claudeModel, max_tokens: 2000, messages: [{ role: 'user', content }] });
    let r;
    for (let a = 0; a < 3; a++) {
      r = await http('POST', 'https://api.anthropic.com/v1/messages', { 'content-type': 'application/json', 'x-api-key': key, 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true' }, body, 90000);
      if (!busyStatus(r.status) || a === 2) break;
      say('Claude je trenutno zauzet, pokušavam ponovno…'); await wait(2000 * (a + 1));
    }
    if (r.status !== 200) throw aiErr(r.status, r.body);
    const j = JSON.parse(r.body);
    text = (j.content || []).filter(x => x.type === 'text').map(x => x.text).join('');
  } else {
    const parts = [{ text: prompt }];
    if (img) parts.push({ inline_data: { mime_type: 'image/jpeg', data: img } });
    const models = c.geminiModel ? [c.geminiModel].concat(GEMINI_MODELS.filter(m => m !== c.geminiModel)) : GEMINI_MODELS;
    let last = null, onlyMissing = true, slow = 0;
    for (const m of models) {
      const opts = thinkOpts(m);
      let ti = Math.min(+c.think[m] || 0, opts.length - 1), r = null, a = 0;
      for (;;) {
        const gc = { temperature: 0.2, responseMimeType: 'application/json' };
        if (opts[ti]) gc.thinkingConfig = opts[ti];
        const body = JSON.stringify({ contents: [{ role: 'user', parts }], generationConfig: gc });
        try {
          r = await http('POST', 'https://generativelanguage.googleapis.com/v1beta/models/' + m + ':generateContent', { 'content-type': 'application/json', 'x-goog-api-key': key }, body, img ? 45000 : 30000);
        } catch (e) {
          if (!e || e.name !== 'AbortError') throw e;
          r = null; break; // model predugo odgovara: probaj drugi
        }
        if (r.status === 400 && ti < opts.length - 1 && /think|budget/i.test(r.body)) { ti++; continue; }
        if (busyStatus(r.status) && a < 1) { a++; say('Google AI je zauzet, pokušavam ponovno…'); await wait(1200); continue; }
        break;
      }
      if (!r) {
        last = { name: 'AbortError' }; onlyMissing = false;
        if (++slow >= 2) break;
        say('Model sporo odgovara, probam drugi…'); continue;
      }
      if (r.status === 200) {
        const j = JSON.parse(r.body); const cand = (j.candidates || [])[0];
        text = cand && cand.content ? (cand.content.parts || []).filter(x => !x.thought).map(x => x.text || '').join('') : '';
        if (!text) { const er = new Error('AI nije vratio odgovor' + (cand && cand.finishReason ? ' (' + cand.finishReason + ')' : '')); er.status = 200; throw er; }
        let dirty = false;
        if ((+c.think[m] || 0) !== ti) { c.think[m] = ti; dirty = true; }
        // Zapamti model samo ako prethodni uopće nisu dostupni (a ne samo trenutno zauzeti).
        if (onlyMissing && c.geminiModel !== m) { c.geminiModel = m; dirty = true; }
        if (dirty) setAiCfg(c);
        last = null; break;
      }
      last = aiErr(r.status, r.body);
      const missing = r.status === 404 || (r.status === 429 && /limit: 0/i.test(r.body)) || (r.status === 400 && /model/i.test(last.message) && !/api[ _-]?key/i.test(last.message));
      const busy = busyStatus(r.status) || r.status === 429;
      if (!missing && !busy) throw last;
      if (!missing) { onlyMissing = false; say('Model je zauzet, probam drugi Gemini model…'); }
    }
    if (last) throw last;
  }
  return parseAIJson(text);
}
const NUTR_JSON = '"kcal":0,"p":0,"c":0,"sug":0,"f":0,"sat":0,"fib":0,"salt":0';
const NUTR_HELP = 'kcal = energija u kcal, p = bjelančevine, c = ugljikohidrati BEZ vlakana (kao na EU deklaraciji), sug = od toga šećeri, f = masti, sat = od toga zasićene masti, fib = vlakna, salt = sol; sve u gramima osim kcal.';
async function aiMeal(img, note, onStatus) {
  const prompt = 'Ti si iskusan nutricionist i procjenjuješ obroke za aplikaciju za praćenje prehrane.\n' +
    (img ? 'Na priloženoj fotografiji je obrok ili hrana. ' : '') +
    (note ? 'Korisnikov opis: «' + note.slice(0, 600) + '»\n' : '') +
    'Rastavi obrok na zasebne namirnice ili sastojke (npr. meso, prilog, umak, ulje ili maslac u kojem je pripremljeno ako je to vjerojatno). Za svaku procijeni količinu u gramima (pića: ml ≈ g) i nutritivne vrijednosti ZA TU KOLIČINU, ne na 100 g. ' + NUTR_HELP +
    ' Koristi uobičajene vrijednosti za hranu u Hrvatskoj. Ako korisnik navede količinu ili marku, drži se toga.\n' +
    'Odgovori SAMO JSON objektom ovog oblika, bez ikakvog drugog teksta:\n' +
    '{"items":[{"name":"naziv na hrvatskom","grams":150,' + NUTR_JSON + '}],"note":"jedna kratka rečenica na hrvatskom o tome što je najnesigurnije u procjeni"}\n' +
    'Ako nema hrane, vrati {"items":[],"note":"kratko objašnjenje"}.';
  const j = await aiCall(prompt, img, onStatus);
  const items = (Array.isArray(j.items) ? j.items : []).map(x => {
    const g = num(x && x.grams); if (!(g > 0)) return null;
    const o = { name: String(x.name || 'Namirnica').slice(0, 80), grams: r1(g) };
    for (const k of NUTR) { const v = num(x[k]); o[k] = isFinite(v) && v >= 0 ? v : 0; }
    if (!o.kcal) o.kcal = o.p * 4 + o.c * 4 + o.f * 9;
    o.sug = Math.min(o.sug, o.c); o.sat = Math.min(o.sat, o.f);
    return o;
  }).filter(Boolean);
  return { items, note: j.note ? String(j.note).slice(0, 300) : '' };
}
function aiLabel(img, onStatus) {
  return aiCall('Na fotografiji je nutritivna deklaracija (tablica hranjivih vrijednosti) i/ili ambalaža prehrambenog proizvoda. Pročitaj vrijednosti NA 100 g ili 100 ml. Ako tablica ima samo vrijednosti po porciji, preračunaj ih na 100 g pomoću veličine porcije. Energiju daj u kcal (ako piše samo kJ, podijeli s 4,184). ' + NUTR_HELP +
    ' Vrijednost koje nema na deklaraciji postavi na null. Ne izmišljaj brojeve.\nOdgovori SAMO JSON objektom:\n' +
    '{"name":"naziv proizvoda ako je vidljiv, inače null","brand":"marka ili null","per100":{' + NUTR_JSON + '},"serving_g":null,"barcode":"znamenke barkoda ako su čitljive, inače null"}', img, onStatus);
}
function provInfo(p) {
  return p === 'claude'
    ? '<p class="info">Plaća se po korištenju: otprilike 0,1 do 1 cent po fotografiji. Račun i ključ napraviš na <a href="https://platform.claude.com/">platform.claude.com</a> (API keys), a za korištenje treba uplatiti kredit.</p>'
    : '<p class="info">Besplatna razina dovoljna je za normalno korištenje. Ključ napraviš za minutu na <a href="https://aistudio.google.com/apikey">aistudio.google.com/apikey</a>: prijava Google računom, zatim Create API key. Google podatke iz besplatne razine može koristiti za poboljšanje svojih proizvoda.</p>';
}
function openAISetup(after) {
  const c = aiCfg();
  const el = sheet({
    title: 'AI analiza hrane',
    body: '<label class="f">Servis</label>' + chipsHTML('prov', [['gemini', 'Google Gemini', 'besplatno'], ['claude', 'Claude', 'plaća se']], c.provider) +
      '<div id="provInfo">' + provInfo(c.provider) + '</div>' +
      '<label class="f" for="aiKey">API ključ</label><input class="in" id="aiKey" type="password" autocomplete="off" spellcheck="false" value="' + esc(c.keys[c.provider] || '') + '" placeholder="zalijepi ključ ovdje">' +
      '<div id="clModel"' + (c.provider === 'claude' ? '' : ' hidden') + '><label class="f">Model</label>' + chipsHTML('clm', [['claude-haiku-5-5', 'Haiku', 'najjeftiniji'], ['claude-sonnet-5-5', 'Sonnet', 'točniji']], c.claudeModel) + '</div>' +
      '<p class="note">Ključ ostaje samo na ovom mobitelu i ne ulazi u sigurnosnu kopiju. Fotografije i opisi šalju se odabranom servisu samo kad pokreneš analizu.</p>',
    foot: '<button class="btn" data-s="no">Odustani</button><button class="btn pri" data-s="ok">Spremi</button>'
  });
  const ki = $('#aiKey', el);
  wireChips(el, (n, v) => {
    if (n === 'prov') { c.keys[c.provider] = ki.value.trim(); c.provider = v; ki.value = c.keys[v] || ''; $('#provInfo', el).innerHTML = provInfo(v); $('#clModel', el).hidden = v !== 'claude'; }
    if (n === 'clm') c.claudeModel = v;
  });
  onS(el, {
    no: () => closeSheet(el),
    ok: () => {
      const k = ki.value.trim();
      if (!k) { toast('Zalijepi API ključ'); return; }
      c.keys[c.provider] = k; setAiCfg(c); closeSheet(el); render(); toast('AI je postavljen');
      after && after();
    }
  });
}
function cleanPer(o) {
  const per = {};
  for (const k of NUTR) { const v = num(o && o[k]); per[k] = isFinite(v) && v >= 0 ? v : 0; }
  if (!per.kcal) per.kcal = per.p * 4 + per.c * 4 + per.f * 9;
  per.sug = Math.min(per.sug, per.c); per.sat = Math.min(per.sat, per.f);
  return per;
}
// Ručni popis: korisnik zna što i koliko je pojeo, AI samo da vrijednosti na 100 g.
async function aiList(list, onStatus) {
  const prompt = 'Ti si iskusan nutricionist i pomažeš u aplikaciji za praćenje prehrane. Korisnik je upisao što je pojeo, uglavnom s količinom u gramima (za pića ml ≈ g):\n' +
    JSON.stringify(list.map((x, i) => ({ i, naziv: x.name.slice(0, 120), grami: x.g > 0 ? x.g : null }))) + '\n' +
    'Za svaku stavku daj nutritivne vrijednosti NA 100 g te namirnice. ' + NUTR_HELP +
    ' Koristi vrijednosti iz nutritivnih tablica i uobičajene proizvode u Hrvatskoj; ako je navedena marka, drži se njezine deklaracije. Ako iz naziva nije jasno je li namirnica sirova ili kuhana, pretpostavi stanje u kojem se obično jede (npr. riža i tjestenina kuhane, meso pečeno) i to napiši u nazivu u zagradi. Ako su grami null, procijeni uobičajenu količinu iz naziva (npr. „2 jaja” ≈ 110 g); inače vrati iste grame.\n' +
    'Odgovori SAMO JSON objektom ovog oblika, bez ikakvog drugog teksta:\n' +
    '{"items":[{"i":0,"name":"kratki naziv na hrvatskom","grams":150,"per100":{' + NUTR_JSON + '}}],"note":"jedna kratka rečenica o najvećoj nesigurnosti ili prazan tekst"}';
  const j = await aiCall(prompt, null, onStatus);
  const arr = Array.isArray(j.items) ? j.items : [];
  return list.map((x, i) => {
    const y = arr.find(z => z && +z.i === i) || (arr.length === list.length ? arr[i] : null);
    if (!y || typeof y.per100 !== 'object' || !y.per100) return null;
    const g = x.g > 0 ? x.g : num(y.grams);
    if (!(g > 0)) return null;
    return { name: String(y.name || x.name).slice(0, 80), grams: r1(g), per: cleanPer(y.per100) };
  }).concat([j.note ? String(j.note).slice(0, 300) : '']);
}
function openAIMeal(ctx, mode, onAdded) {
  const photo = mode === 'photo';
  if (photo && !aiKey()) { openAISetup(() => openAIMeal(ctx, mode, onAdded)); return; }
  let list = !photo && mode !== 'text';
  let img = null, items = [], busy = false;
  const rows = [];
  const cache = new Map(); // isti naziv i grami ne idu AI-ju dvaput
  const rowHTML = (r, i) => '<div class="lrow" data-r="' + i + '"><div class="lline">' +
    '<input class="in ln" data-mn="' + i + '" value="' + esc(r.name) + '" placeholder="' + (i ? 'npr. riža kuhana' : 'npr. piletina prsa') + '" autocomplete="off" autocapitalize="sentences" enterkeyhint="next" aria-label="Namirnica">' +
    '<input class="in lg" data-mg="' + i + '" value="' + esc(r.g) + '" inputmode="decimal" placeholder="g" enterkeyhint="next" aria-label="Grama">' +
    '<button class="ib" data-s="rmRow" data-i="' + i + '" aria-label="Ukloni red">' + ICON.x + '</button></div>' +
    '<div class="lsug" id="lsug' + i + '"></div><small class="ltag" id="ltag' + i + '"' + (r.food ? '' : ' hidden') + '>' + (r.food ? tagText(r) : '') + '</small></div>';
  const tagText = r => 'iz baze · ' + f0(r.food.per.kcal) + ' kcal na 100 g' + (num(r.g) > 0 ? ' · ' + f0(macros(r.food.per, num(r.g)).kcal) + ' kcal' : '');
  const el = sheet({
    title: (photo ? 'Slikaj obrok' : 'Upiši ručno') + ' · ' + MEALS[ctx.meal], full: true,
    body: (photo
      ? '<div class="ph" id="ph"><span>Slikaj tanjur odozgo, tako da se vidi sve što ćeš pojesti.</span></div><div class="row2" style="margin-top:10px"><button class="btn" data-s="cam">' + ICON.cam + ' Kamera</button><button class="btn" data-s="gal">' + ICON.img + ' Galerija</button></div>' +
        '<label class="f" for="aiNote">Dodatni opis (neobavezno)</label><textarea class="in ta" id="aiNote" rows="3" placeholder="npr. prženo na maslinovom ulju, pojeo sam pola riže"></textarea>'
      : chipsHTML('mm', [['list', 'Namirnice i grami'], ['text', 'Slobodan opis']], list ? 'list' : 'text') +
        '<div id="mList"' + (list ? '' : ' hidden') + '><div class="lhead"><span>Namirnica</span><span>Grama</span></div><div id="mRows"></div>' +
        '<button class="btn ghost wide" data-s="addRow">' + ICON.plus + ' Dodaj namirnicu</button>' +
        '<p class="info">Grame upiši ako si vagao. Ako ih ne znaš, ostavi prazno i napiši npr. „2 jaja”. Namirnice odabrane iz ponuđenih računaju se odmah, bez AI-ja.</p></div>' +
        '<div id="mText"' + (list ? ' hidden' : '') + '><label class="f" for="aiNote">Što si pojeo ili popio?</label><textarea class="in ta" id="aiNote" rows="3" placeholder="npr. 2 jaja na oko, 2 šnite polubijelog kruha i kava s mlijekom"></textarea></div>') +
      '<button class="btn ' + (photo ? 'ghost' : 'pri') + ' wide" data-s="go" id="aiGo" style="margin-top:12px">' + ICON.spark + (photo || !list ? ' Analiziraj' : ' Izračunaj') + '</button><div id="aiOut"></div>',
    foot: '<button class="btn pri" data-s="add" id="aiAdd" disabled>Dodaj u ' + MEALS[ctx.meal].toLowerCase() + '</button>'
  });
  const out = $('#aiOut', el), goBtn = $('#aiGo', el), addBtn = $('#aiAdd', el);
  const perOf = x => { const per = {}; for (const k of NUTR) per[k] = x.grams > 0 ? x[k] / x.grams * 100 : 0; return per; };
  function totals() {
    const on = items.filter(x => x.on); const t = sumE(on);
    addBtn.disabled = !on.length;
    addBtn.textContent = on.length ? 'Dodaj ' + on.length + ' · ' + f0(t.kcal) + ' kcal' : 'Ništa nije odabrano';
    const tb = $('#aiTot', el);
    if (tb) tb.textContent = 'Ukupno: ' + f0(t.kcal) + ' kcal · P ' + f0(t.p) + ' g · UH ' + f0(t.c) + ' g (šećeri ' + f0(t.sug) + ') · M ' + f0(t.f) + ' g · vlakna ' + f0(t.fib) + ' g';
  }
  function draw(note) {
    if (!items.length) { out.innerHTML = '<p class="note">' + esc(note || 'AI nije prepoznao hranu. Pokušaj s jasnijom fotografijom ili dodaj opis.') + '</p>'; totals(); return; }
    out.innerHTML = '<div class="sec">' + (photo ? 'Procjena · provjeri i ispravi grame' : 'Izračun · provjeri prije dodavanja') + '</div>' + items.map((x, i) =>
      '<div class="airow"><input type="checkbox" data-i="' + i + '"' + (x.on ? ' checked' : '') + ' aria-label="Uključi ' + esc(x.name) + '"><span class="nm"><input class="nmi" data-n="' + i + '" value="' + esc(x.name) + '" aria-label="Naziv"><small id="aik' + i + '">' + f0(x.kcal) + ' kcal · P ' + fg(x.p) + ' · UH ' + fg(x.c) + ' · M ' + fg(x.f) + '</small></span><input class="gi" inputmode="decimal" data-g="' + i + '" value="' + esc(fg(x.grams)) + '" aria-label="Grama"><span class="gu">g</span></div>').join('') +
      '<p class="info" id="aiTot"></p>' + (note ? '<p class="note">' + esc(note) + '</p>' : '');
    totals();
    setTimeout(() => { try { out.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) { /* ignore */ } }, 60);
  }
  // Promjena popisa poništi stari izračun, da se ne doda nešto što više ne odgovara upisanom.
  function stale() {
    if (!items.length) return;
    items = []; out.innerHTML = ''; addBtn.disabled = true; addBtn.textContent = 'Dodaj u ' + MEALS[ctx.meal].toLowerCase();
  }
  out.addEventListener('input', e => {
    const t = e.target;
    if (t.dataset.g != null) {
      const x = items[+t.dataset.g], g = num(t.value);
      if (g > 0) { const m = macros(x.per, g); Object.assign(x, m, { grams: g }); $('#aik' + t.dataset.g, el).textContent = f0(x.kcal) + ' kcal · P ' + fg(x.p) + ' · UH ' + fg(x.c) + ' · M ' + fg(x.f); totals(); }
    }
    if (t.dataset.n != null) items[+t.dataset.n].name = t.value.trim() || items[+t.dataset.n].name;
  });
  out.addEventListener('change', e => { const t = e.target; if (t.type === 'checkbox') { items[+t.dataset.i].on = t.checked; totals(); } });

  /* --- Ručni popis --- */
  const mRows = $('#mRows', el);
  function drawRows() { if (mRows) mRows.innerHTML = rows.map(rowHTML).join(''); }
  function addRow(focus) {
    rows.push({ name: '', g: '', food: null, sugs: [] });
    mRows.insertAdjacentHTML('beforeend', rowHTML(rows[rows.length - 1], rows.length - 1));
    if (focus) $('[data-mn="' + (rows.length - 1) + '"]', el).focus();
  }
  function hideSugs(except) { $$('.lsug', el).forEach(x => { if (x.id !== 'lsug' + except && x.innerHTML) x.innerHTML = ''; }); }
  function setTag(i) {
    const r = rows[i], t = $('#ltag' + i, el); if (!t) return;
    t.hidden = !r.food; t.textContent = r.food ? tagText(r) : '';
  }
  if (mRows) {
    for (let i = 0; i < 2; i++) rows.push({ name: '', g: '', food: null, sugs: [] });
    drawRows();
    mRows.addEventListener('input', e => {
      const t = e.target;
      if (t.dataset.mn != null) {
        const i = +t.dataset.mn, r = rows[i]; r.name = t.value; r.food = null; setTag(i); stale();
        const v = t.value.trim();
        r.sugs = v.length >= 2 ? searchLocal(v, 3) : [];
        $('#lsug' + i, el).innerHTML = r.sugs.map((f, k) => '<button class="sugb" data-s="sug" data-i="' + i + '" data-k="' + k + '"><b>' + esc(f.name) + '</b><small>' + f0(f.per.kcal) + ' kcal/100 g' + (f.brand ? ' · ' + esc(f.brand) : '') + '</small></button>').join('');
        if (i === rows.length - 1 && v) addRow(false);
      }
      if (t.dataset.mg != null) { rows[+t.dataset.mg].g = t.value.trim(); setTag(+t.dataset.mg); stale(); }
    });
    mRows.addEventListener('focusin', e => { const r = e.target.closest('.lrow'); hideSugs(r ? r.dataset.r : -1); });
    mRows.addEventListener('keydown', e => {
      if (e.key !== 'Enter') return;
      const t = e.target; e.preventDefault();
      if (t.dataset.mn != null) $('[data-mg="' + t.dataset.mn + '"]', el).focus();
      else if (t.dataset.mg != null) { const nx = $('[data-mn="' + (+t.dataset.mg + 1) + '"]', el); if (nx) nx.focus(); else addRow(true); }
    });
    setTimeout(() => { const f = $('[data-mn="0"]', el); if (f && list) f.focus(); }, 320);
  }
  function pickSug(b) {
    const i = +b.dataset.i, r = rows[i], f = r.sugs[+b.dataset.k]; if (!f) return;
    r.food = f; r.name = f.name; r.sugs = [];
    $('[data-mn="' + i + '"]', el).value = f.name;
    const gi = $('[data-mg="' + i + '"]', el);
    if (!num(r.g) && f.lastQty != null) { r.g = fg(r1(gramsFor(f, f.lastQty, f.lastUnit))); gi.value = r.g; }
    $('#lsug' + i, el).innerHTML = ''; setTag(i); stale();
    gi.focus(); gi.select && gi.select();
  }
  function rmRow(b) {
    const i = +b.dataset.i;
    rows.splice(i, 1); stale();
    if (!rows.length || rows[rows.length - 1].name.trim()) rows.push({ name: '', g: '', food: null, sugs: [] });
    drawRows();
  }

  async function pick(src) {
    const b = await getPhoto(src, PHOTO_MEAL); if (!b) return;
    img = b;
    $('#ph', el).innerHTML = '<img alt="Fotografija obroka" src="data:image/jpeg;base64,' + b + '">';
    goBtn.classList.add('pri'); goBtn.classList.remove('ghost');
    go();
  }
  function startWait(label) {
    out.innerHTML = '<p class="info" style="margin-top:14px"><span class="spin"></span><span id="aiStat">' + esc(label) + '</span> <span id="aiSec" class="mut"></span></p>';
    const t0 = Date.now();
    const iv = setInterval(() => { const x = $('#aiSec', el); if (!x) { clearInterval(iv); return; } x.textContent = Math.round((Date.now() - t0) / 1000) + ' s'; }, 1000);
    return () => clearInterval(iv);
  }
  const onStat = t => { const x = $('#aiStat', el); if (x) x.textContent = t; };
  async function goList() {
    const filled = rows.filter(r => r.name.trim());
    if (!filled.length) { toast('Upiši barem jednu namirnicu'); const f = $('[data-mn="0"]', el); if (f) f.focus(); return; }
    const bad = filled.find(r => r.g && !(num(r.g) > 0));
    if (bad) { toast('Grami za „' + bad.name.trim() + '” nisu broj'); return; }
    hideSugs(-1);
    const res = new Array(filled.length).fill(null), ask = [];
    filled.forEach((r, i) => {
      const g = num(r.g);
      if (r.food) {
        const gg = g > 0 ? g : ((r.food.units || [])[0] || {}).g || 100;
        res[i] = Object.assign({ on: true, name: r.food.name, grams: r1(gg), per: r.food.per, food: r.food }, macros(r.food.per, gg));
        return;
      }
      const key = norm(r.name) + '|' + (g > 0 ? g : '');
      const hit = cache.get(key);
      if (hit) res[i] = Object.assign({ on: true }, hit, macros(hit.per, hit.grams));
      else ask.push({ i, key, name: r.name.trim(), g: g > 0 ? g : null });
    });
    let note = '';
    if (ask.length) {
      busy = true; goBtn.disabled = true;
      const stop = startWait('AI računa vrijednosti…');
      try {
        const r = await aiList(ask, onStat);
        note = r.pop();
        const missed = [];
        ask.forEach((a, k) => {
          const x = r[k];
          if (!x) { missed.push(a.name); return; }
          cache.set(a.key, x);
          res[a.i] = Object.assign({ on: true }, x, macros(x.per, x.grams));
        });
        if (missed.length) note = 'Nije izračunato: ' + missed.join(', ') + '. Pokušaj preciznijim nazivom.' + (note ? ' ' + note : '');
      } catch (e) {
        stop(); busy = false; goBtn.disabled = false;
        out.innerHTML = '<p class="note">' + esc(aiErrMsg(e)) + '</p>' + (e && e.code === 'nokey' ? '' : '<button class="btn ghost wide" data-s="go">Pokušaj ponovno</button>');
        if (e && e.code === 'nokey') openAISetup(() => go());
        return;
      }
      stop(); busy = false; goBtn.disabled = false;
    }
    items = res.filter(Boolean);
    draw(note);
  }
  async function go() {
    if (busy) return;
    if (list) { goList(); return; }
    const note = $('#aiNote', el).value.trim();
    if (photo && !img) { toast('Prvo slikaj ili odaberi fotografiju'); return; }
    if (!photo && note.length < 3) { toast('Opiši što si pojeo'); $('#aiNote', el).focus(); return; }
    busy = true; goBtn.disabled = true;
    const stop = startWait('AI analizira' + (photo ? ' fotografiju' : '') + '…');
    try {
      const r = await aiMeal(img, note, onStat);
      items = r.items.map(x => Object.assign({ on: true }, x, { per: perOf(x) }));
      draw(r.note);
    } catch (e) {
      out.innerHTML = '<p class="note">' + esc(aiErrMsg(e)) + '</p>' + (e && e.code === 'nokey' ? '' : '<button class="btn ghost wide" data-s="go">Pokušaj ponovno</button>');
      if (e && e.code === 'nokey') openAISetup(() => go());
    }
    stop(); busy = false; goBtn.disabled = false;
  }
  if (!photo) wireChips(el, (n, v) => {
    if (n !== 'mm') return;
    list = v === 'list';
    $('#mList', el).hidden = !list; $('#mText', el).hidden = list;
    goBtn.innerHTML = ICON.spark + (list ? ' Izračunaj' : ' Analiziraj');
    items = []; out.innerHTML = ''; totals(); addBtn.textContent = 'Dodaj u ' + MEALS[ctx.meal].toLowerCase(); addBtn.disabled = true;
  });
  onS(el, {
    cam: () => pick('camera'), gal: () => pick('gallery'), go,
    addRow: () => { const last = rows[rows.length - 1]; if (last && !last.name.trim()) $('[data-mn="' + (rows.length - 1) + '"]', el).focus(); else addRow(true); },
    rmRow, sug: pickSug,
    add: () => {
      const on = items.filter(x => x.on); if (!on.length) return;
      const dd = getDay(ctx.date, true);
      for (const x of on) {
        const food = x.food ? Object.assign({}, x.food, { name: x.name }) : { id: 'ai:' + uid(), name: x.name, brand: '', src: 'ai', per: x.per, units: [] };
        dd.entries.push(entryFrom(food, r1(x.grams), 'g', ctx.meal));
      }
      save(); closeSheet(el); render(); toast('Dodano stavki: ' + on.length);
      onAdded && onAdded(on.length);
    }
  });
  if (photo && native && native.photo) setTimeout(() => pick('camera'), 350);
}

/* ---------- Namirnice i recepti ---------- */
function openFoodEditor(food, o) {
  o = o || {};
  const f = food || { id: null, name: o.name || '', brand: '', barcode: o.barcode || '', src: 'my', per: {}, units: [] };
  const units = (f.units || []).slice();
  while (units.length < 2) units.push({ n: '', g: '' });
  const val = k => f.per[k] == null || f.per[k] === '' ? '' : esc(k === 'salt' ? f2(f.per[k]) : fg(f.per[k]));
  const fld = (id, label, k) => '<div><label class="f" for="' + id + '">' + label + '</label><input class="in" id="' + id + '" inputmode="decimal" value="' + val(k) + '"></div>';
  const el = sheet({
    title: food ? 'Uredi namirnicu' : 'Nova namirnica', full: true,
    body: '<div class="btns"><button class="btn ghost" data-s="lblCam">' + ICON.cam + ' Slikaj deklaraciju</button><button class="btn ghost" data-s="lblGal">' + ICON.img + ' Iz galerije</button></div>' +
      '<p class="info" id="lblInfo">AI pročita vrijednosti s fotografije deklaracije. Prije spremanja ih provjeri.</p>' +
      '<label class="f" for="fN">Naziv</label><input class="in" id="fN" value="' + esc(f.name) + '" placeholder="npr. Proteinski jogurt vanilija">' +
      '<div class="row2"><div><label class="f" for="fB">Marka</label><input class="in" id="fB" value="' + esc(f.brand || '') + '"></div><div><label class="f" for="fBc">Barkod</label><input class="in" id="fBc" inputmode="numeric" value="' + esc(f.barcode || '') + '"></div></div>' +
      '<label class="f">Vrijednosti s deklaracije</label>' + chipsHTML('basis', [['100', 'na 100 g / ml'], ['serv', 'na porciju']], '100') +
      '<div id="servBox" hidden><label class="f" for="fS">Veličina porcije (g)</label><input class="in" id="fS" inputmode="decimal"></div>' +
      '<div class="row2">' + fld('fK', 'Energija (kcal)', 'kcal') + fld('fP', 'Bjelančevine (g)', 'p') + '</div>' +
      '<div class="row2">' + fld('fF', 'Masti (g)', 'f') + fld('fSat', 'od toga zasićene', 'sat') + '</div>' +
      '<div class="row2">' + fld('fC', 'Ugljikohidrati (g)', 'c') + fld('fSug', 'od toga šećeri', 'sug') + '</div>' +
      '<div class="row2">' + fld('fV', 'Vlakna (g)', 'fib') + fld('fSalt', 'Sol (g)', 'salt') + '</div>' +
      '<label class="f">Jedinice (neobavezno, npr. kom = 55 g)</label><div id="units">' + units.map(u => '<div class="unit-row"><input class="in" placeholder="naziv, npr. kom" value="' + esc(u.n) + '"><input class="in" inputmode="decimal" placeholder="grama" value="' + esc(u.g === '' ? '' : fg(u.g)) + '"></div>').join('') + '</div>' +
      '<p class="info">Ako je energija samo u kJ, podijeli je s 4,184 za kcal.</p>',
    foot: (food && food.id ? '<button class="btn danger" data-s="del" aria-label="Obriši namirnicu">' + ICON.trash + '</button>' : '') + '<button class="btn pri" data-s="ok">Spremi</button>'
  });
  let basis = '100';
  const setBasis = v => { basis = v; $('#servBox', el).hidden = v !== 'serv'; $$('[data-chips="basis"] .chip', el).forEach(c => c.classList.toggle('on', c.dataset.v === v)); };
  wireChips(el, (n, v) => { if (n === 'basis') setBasis(v); });
  const FIELDS = { kcal: '#fK', p: '#fP', f: '#fF', sat: '#fSat', c: '#fC', sug: '#fSug', fib: '#fV', salt: '#fSalt' };
  async function readLabel(src) {
    const info = $('#lblInfo', el);
    if (!aiKey()) { openAISetup(() => readLabel(src)); return; }
    const img = await getPhoto(src); if (!img) return;
    info.innerHTML = '<span class="spin"></span><span id="lblStat">Čitam deklaraciju…</span>';
    try {
      const r = await aiLabel(img, t => { const x = $('#lblStat', el); if (x) x.textContent = t; });
      const per = r.per100 || {};
      setBasis('100');
      let n = 0;
      for (const k in FIELDS) { const x = num(per[k]); if (isFinite(x) && x >= 0) { $(FIELDS[k], el).value = k === 'salt' ? f2(x) : fg(x); n++; } }
      if (r.name && !$('#fN', el).value.trim()) $('#fN', el).value = String(r.name).slice(0, 80);
      if (r.brand && !$('#fB', el).value.trim()) $('#fB', el).value = String(r.brand).slice(0, 60);
      const bc = String(r.barcode || '').replace(/[^0-9]/g, '');
      if (bc.length >= 8 && !$('#fBc', el).value.trim()) $('#fBc', el).value = bc;
      const sg = num(r.serving_g);
      if (sg > 0) { const rows = $$('.unit-row', el); const free = rows.find(x => !$$('input', x)[0].value.trim()); if (free) { const [a, b] = $$('input', free); a.value = 'porcija'; b.value = fg(sg); } }
      info.textContent = n ? 'Pročitano ' + n + ' vrijednosti. Provjeri ih s deklaracijom prije spremanja.' : 'Na fotografiji nisam našao vrijednosti. Pokušaj s oštrijom slikom same tablice.';
    } catch (e) { info.textContent = aiErrMsg(e); if (e && e.code === 'nokey') openAISetup(() => readLabel(src)); }
  }
  onS(el, {
    lblCam: () => readLabel('camera'),
    lblGal: () => readLabel('gallery'),
    ok: () => {
      const name = $('#fN', el).value.trim();
      if (!name) { toast('Upiši naziv'); return; }
      const per = {};
      for (const k in FIELDS) { const x = num($(FIELDS[k], el).value); per[k] = x >= 0 ? x : 0; }
      if (!per.kcal) per.kcal = per.p * 4 + per.c * 4 + per.f * 9;
      if (!(per.kcal > 0)) { toast('Upiši energiju ili makronutrijente'); return; }
      const us = $$('.unit-row', el).map(r => { const [a, b] = $$('input', r); return { n: a.value.trim(), g: num(b.value) }; }).filter(u => u.n && u.g > 0 && u.n !== 'g');
      if (basis === 'serv') {
        const sg = num($('#fS', el).value);
        if (!(sg > 0)) { toast('Upiši veličinu porcije u gramima'); return; }
        for (const k in per) per[k] = per[k] / sg * 100;
        if (!us.some(u => u.n === 'porcija')) us.unshift({ n: 'porcija', g: sg });
      }
      for (const k in per) per[k] = k === 'salt' ? Math.round(per[k] * 100) / 100 : r1(per[k]);
      per.sug = Math.min(per.sug, per.c); per.sat = Math.min(per.sat, per.f);
      const barcode = $('#fBc', el).value.replace(/[^0-9]/g, '');
      const nf = { id: f.id || ('m:' + uid()), name, brand: $('#fB', el).value.trim(), barcode, src: 'my', per, units: us };
      const i = S.foods.findIndex(x => x.id === nf.id);
      if (i >= 0) S.foods[i] = nf; else S.foods.push(nf);
      save(); closeSheet(el); render();
      toast(barcode ? 'Spremljeno. Barkod će se ubuduće odmah prepoznati.' : 'Namirnica spremljena');
      o.after && o.after(nf);
    },
    del: async () => {
      if (!await confirmDlg('Obrisati namirnicu?', 'Već upisani obroci ostaju nepromijenjeni.', 'Obriši', true)) return;
      S.foods = S.foods.filter(x => x.id !== f.id); save(); closeSheet(el); render();
    }
  });
  if (o.autoLabel && native && native.photo) setTimeout(() => readLabel(o.autoLabel === 'gallery' ? 'gallery' : 'camera'), 350);
}
function openRecipeEditor(rec) {
  const r = rec ? JSON.parse(JSON.stringify(rec)) : { id: 'r:' + uid(), name: '', servings: 1, totalG: '', items: [] };
  const el = sheet({
    title: rec ? 'Uredi recept' : 'Novi recept', full: true,
    body: '<label class="f" for="rN">Naziv recepta</label><input class="in" id="rN" value="' + esc(r.name) + '" placeholder="npr. Zobena kaša s bananom">' +
      '<div class="row2"><div><label class="f" for="rS">Broj porcija</label><input class="in" id="rS" inputmode="decimal" value="' + esc(fg(r.servings || 1)) + '"></div><div><label class="f" for="rT">Težina gotovog jela (g)</label><input class="in" id="rT" inputmode="decimal" value="' + esc(r.totalG ? fg(r.totalG) : '') + '" placeholder="zbroj sastojaka"></div></div>' +
      '<div class="sec" style="margin-top:22px"><span>Sastojci</span><span id="rCnt"></span></div><div id="ings"></div>' +
      '<button class="btn ghost wide" data-s="addIng" style="margin-top:10px">' + ICON.plus + ' Dodaj sastojak</button><div class="prev" id="rPrev"></div><p class="info" id="rInfo"></p>',
    foot: (rec ? '<button class="btn danger" data-s="del" aria-label="Obriši recept">' + ICON.trash + '</button>' : '') + '<button class="btn pri" data-s="ok">Spremi recept</button>'
  });
  function readMeta() { r.name = $('#rN', el).value.trim(); r.servings = num($('#rS', el).value) > 0 ? num($('#rS', el).value) : 1; const t = num($('#rT', el).value); r.totalG = t > 0 ? t : ''; }
  function draw() {
    readMeta();
    $('#ings', el).innerHTML = r.items.length ? r.items.map((it, i) => '<div class="ing"><span class="nm"><b>' + esc(it.name) + '</b><small>' + fg(it.grams) + ' g · ' + f0(it.kcal) + ' kcal</small></span><button class="ib" data-s="rm" data-i="' + i + '" aria-label="Ukloni sastojak">' + ICON.x + '</button></div>').join('') : '<p class="empty">Još nema sastojaka.</p>';
    $('#rCnt', el).textContent = r.items.length ? String(r.items.length) : '';
    const rf = recipeFood(r);
    const sg = rf.units[0] ? rf.units[0].g : 0, m = macros(rf.per, sg);
    $('#rPrev', el).innerHTML = '<div><b>' + f0(m.kcal) + '</b><span>kcal/porcija</span></div><div class="p"><b>' + fg(m.p) + '</b><span>proteini</span></div><div class="c"><b>' + fg(m.c) + '</b><span>UH</span></div><div class="f"><b>' + fg(m.f) + '</b><span>masti</span></div>';
    $('#rInfo', el).textContent = r.items.length ? 'Porcija ' + fg(sg) + ' g · ukupno ' + fg(rf.totalG) + ' g · ' + f0(rf.per.kcal) + ' kcal na 100 g' : '';
  }
  el.addEventListener('input', e => { if (e.target.id === 'rS' || e.target.id === 'rT') draw(); });
  onS(el, {
    addIng: () => openPicker({ pick: item => { r.items.push(item); draw(); } }),
    rm: b => { r.items.splice(+b.dataset.i, 1); draw(); },
    ok: () => {
      readMeta();
      if (!r.name) { toast('Upiši naziv recepta'); return; }
      if (!r.items.length) { toast('Dodaj barem jedan sastojak'); return; }
      const i = S.recipes.findIndex(x => x.id === r.id);
      if (i >= 0) S.recipes[i] = r; else S.recipes.push(r);
      save(); closeSheet(el); render(); toast('Recept spremljen');
    },
    del: async () => {
      if (!await confirmDlg('Obrisati recept?', 'Već upisani obroci ostaju nepromijenjeni.', 'Obriši', true)) return;
      S.recipes = S.recipes.filter(x => x.id !== r.id); save(); closeSheet(el); render();
    }
  });
  draw();
}

/* ---------- Težina ---------- */
function openWeight(d) {
  const dd = getDay(d);
  const last = latest();
  const recent = Object.keys(S.days).filter(k => S.days[k].weight != null).sort().reverse().slice(0, 8);
  const el = sheet({
    title: 'Težina · ' + dRel(d).toLowerCase(),
    body: '<div class="amt"><input id="wIn" inputmode="decimal" value="' + (dd && dd.weight != null ? esc(f1(dd.weight)) : '') + '" placeholder="' + esc(f1(last.W)) + '" aria-label="Težina u kg"><span class="mut">kg</span></div>' +
      '<p class="info" style="margin-top:12px">Važi se ujutro, nakon WC-a, prije jela i pića. Dnevne oscilacije su normalne: aplikacija prati trend.</p>' +
      (recent.length ? '<div class="sec">Zadnja vaganja</div>' + recent.map(k => '<div class="kv"><span>' + dRel(k) + ', ' + dShort(k) + '</span><span>' + f1(S.days[k].weight) + ' kg</span></div>').join('') : ''),
    foot: (dd && dd.weight != null ? '<button class="btn danger" data-s="del" aria-label="Obriši težinu">' + ICON.trash + '</button>' : '') + '<button class="btn pri" data-s="ok">Spremi</button>'
  });
  const wi = $('#wIn', el);
  setTimeout(() => wi.focus(), 320);
  const ok = () => {
    const w = num(wi.value);
    if (!(w >= 25 && w <= 350)) { toast('Upiši težinu u kilogramima'); return; }
    getDay(d, true).weight = r1(w); save(); closeSheet(el); render();
  };
  wi.addEventListener('keydown', e => { if (e.key === 'Enter') ok(); });
  onS(el, { ok, del: () => { getDay(d, true).weight = null; save(); closeSheet(el); render(); } });
}

/* ---------- Check-in ---------- */
function avgIntake(days) {
  const t = todayStr(); const v = [];
  for (let i = 1; i <= days; i++) { const r = rowFor(A.addDays(t, -i)); if (r && r.intake != null) v.push(r.intake); }
  return { avg: mean(v), n: v.length };
}
function openCheckin() {
  const prev = targetFor(todayStr());
  const nt = computeTargets();
  const rate = A.trendRate(model(), 14);
  const ai = avgIntake(7);
  const manual = S.goal.program === 'manual';
  const diff = (a, b) => b == null ? '' : '<span class="chg neutral">' + sgn(a - b, f0) + '</span>';
  const el = sheet({
    title: 'Tjedni check-in',
    body: '<div class="ck">' +
      '<div class="kv"><span>Procjena potrošnje</span><span><b>' + f0(nt.E) + ' kcal</b>' + diff(nt.E, prev && prev.exp) + '</span></div>' +
      '<div class="kv"><span>Trend težine</span><span><b>' + f1(nt.W) + ' kg</b>' + (rate != null ? '<span class="chg neutral">' + sgn(rate, f1) + ' kg/tj</span>' : '') + '</span></div>' +
      '<div class="kv"><span>Prosječni unos (7 dana)</span><span><b>' + (ai.avg != null ? f0(ai.avg) + ' kcal' : '–') + '</b><span class="chg neutral">' + ai.n + '/7 dana</span></span></div></div>' +
      '<div class="sec" style="margin-top:18px">' + (manual ? 'Ciljevi (ručni program)' : 'Novi dnevni cilj') + '</div>' +
      '<div class="ck"><div class="kv"><span>Kalorije</span><span><b>' + f0(nt.kcal) + ' kcal</b>' + diff(nt.kcal, prev && prev.kcal) + '</span></div>' +
      '<div class="kv"><span>Proteini</span><span><b>' + f0(nt.p) + ' g</b>' + diff(nt.p, prev && prev.p) + '</span></div>' +
      '<div class="kv"><span>Ugljikohidrati</span><span><b>' + f0(nt.c) + ' g</b>' + diff(nt.c, prev && prev.c) + '</span></div>' +
      '<div class="kv"><span>Masti</span><span><b>' + f0(nt.f) + ' g</b>' + diff(nt.f, prev && prev.f) + '</span></div></div>' +
      (nt.floored ? '<p class="note">Cilj je postavljen na sigurni minimum. Za brži napredak razmisli o sporijem tempu.</p>' : '') +
      (ai.n < 4 ? '<p class="note">Ovaj tjedan ima malo upisanih dana, pa se procjena potrošnje slabo pomaknula. Što dosljednije upisuješ hranu i težinu, to je procjena točnija.</p>' : '') +
      (manual ? '<p class="note">U ručnom programu ciljeve postavljaš sam, a check-in samo bilježi napredak.</p>' : ''),
    foot: '<button class="btn" data-s="later">Kasnije</button><button class="btn pri" data-s="ok">' + (manual ? 'Zabilježi' : 'Primijeni ciljeve') + '</button>'
  });
  onS(el, {
    later: () => closeSheet(el),
    ok: () => {
      setTargets(nt, 'check-in');
      S.lastCheckin = todayStr();
      S.checkins.push({ date: todayStr(), E: Math.round(nt.E), W: r1(nt.W), rate: rate != null ? Math.round(rate * 100) / 100 : null, kcal: nt.kcal });
      save(); closeSheet(el); render(); toast('Check-in spremljen');
    }
  });
}

/* ---------- Grafovi ---------- */
const charts = new Map();
function niceTicks(lo, hi, count) {
  const span = hi - lo; if (!(span > 0)) return [lo];
  const raw = span / count, mag = Math.pow(10, Math.floor(Math.log10(raw)));
  let step = [1, 2, 5, 10].map(x => x * mag).find(x => x >= raw) || raw;
  const mk = st => { const o = []; for (let v = Math.ceil(lo / st) * st; v <= hi + 1e-9; v += st) o.push(+v.toFixed(6)); return o; };
  let out = mk(step);
  if (out.length < 3) out = mk(step / 2);
  return out;
}
function drawChart(svg, cfg) {
  const W = svg.clientWidth, H = svg.clientHeight; if (!W || !H) return;
  const pl = 4, pr = 42, pt = 10, pb = 22, n = cfg.dates.length;
  let lo = Infinity, hi = -Infinity;
  for (const s of cfg.series) for (const v of s.data) if (v != null && isFinite(v)) { lo = Math.min(lo, v); hi = Math.max(hi, v); }
  if (!isFinite(lo)) { svg.innerHTML = '<text x="' + W / 2 + '" y="' + H / 2 + '" text-anchor="middle" class="emptyt">Još nema dovoljno podataka</text>'; return; }
  if (cfg.zero) lo = 0;
  const ms = cfg.minSpan || 1;
  if (hi - lo < ms) { const m = (hi + lo) / 2; hi = m + ms / 2; lo = cfg.zero ? 0 : m - ms / 2; }
  const pad = (hi - lo) * 0.08; hi += pad; if (!cfg.zero) lo -= pad;
  const X = i => pl + (n <= 1 ? (W - pl - pr) / 2 : i / (n - 1) * (W - pl - pr));
  const Y = v => pt + (1 - (v - lo) / (hi - lo)) * (H - pt - pb);
  let g = '';
  for (const t of niceTicks(lo, hi, 4)) g += '<line class="grid" x1="' + pl + '" x2="' + (W - pr) + '" y1="' + Y(t).toFixed(1) + '" y2="' + Y(t).toFixed(1) + '"/><text class="ax" x="' + (W - pr + 6) + '" y="' + (Y(t) + 4).toFixed(1) + '">' + esc(cfg.fmt(t)) + '</text>';
  const xl = n > 1 ? [[0, 'start'], [Math.floor((n - 1) / 2), 'middle'], [n - 1, 'end']] : [[0, 'middle']];
  for (const [i, a] of xl) g += '<text class="ax" x="' + X(i).toFixed(1) + '" y="' + (H - 5) + '" text-anchor="' + a + '">' + dAxis(cfg.dates[i]) + '</text>';
  for (const s of cfg.series) {
    if (s.type === 'bars') {
      const bw = Math.max(1, Math.min(14, (W - pl - pr) / Math.max(n, 1) * 0.7));
      s.data.forEach((v, i) => { if (v != null) g += '<rect class="barr" x="' + (X(i) - bw / 2).toFixed(1) + '" y="' + Y(v).toFixed(1) + '" width="' + bw.toFixed(1) + '" height="' + Math.max(0, Y(lo) - Y(v)).toFixed(1) + '" rx="1"/>'; });
    } else if (s.type === 'dots') {
      const r = n > 120 ? 1.6 : 2.6;
      s.data.forEach((v, i) => { if (v != null) g += '<circle class="dot" cx="' + X(i).toFixed(1) + '" cy="' + Y(v).toFixed(1) + '" r="' + r + '"/>'; });
    } else {
      let d = '', pen = false, prevV = null;
      s.data.forEach((v, i) => {
        if (v == null) { if (!s.join) pen = false; return; }
        if (s.type === 'step' && pen && prevV != null && v !== prevV) d += 'L' + X(i).toFixed(1) + ' ' + Y(prevV).toFixed(1);
        d += (pen ? 'L' : 'M') + X(i).toFixed(1) + ' ' + Y(v).toFixed(1); pen = true; prevV = v;
      });
      if (d) g += '<path class="' + s.cls + '" d="' + d + '"/>';
      const pts = s.data.filter(v => v != null);
      if (pts.length === 1 && s.type === 'line') { const i = s.data.findIndex(v => v != null); g += '<circle cx="' + X(i).toFixed(1) + '" cy="' + Y(pts[0]).toFixed(1) + '" r="4" fill="var(--acc)"/>'; }
    }
  }
  svg.innerHTML = g;
}
function drawCharts() { charts.forEach((cfg, id) => { const s = document.getElementById(id); if (s && s.isConnected) drawChart(s, cfg); }); }
let rsT = null;
window.addEventListener('resize', () => { clearTimeout(rsT); rsT = setTimeout(drawCharts, 120); });

/* ---------- Trendovi ---------- */
let range = 90;
function weekStart(s) { const d = A.parse(s); const wd = (d.getDay() + 6) % 7; return A.addDays(s, -wd); }
function waterRow() {
  const t = todayStr(), v = [];
  for (let i = 0; i < 7; i++) { const d = getDay(A.addDays(t, -i)); if (d && d.water > 0) v.push(+d.water); }
  if (!v.length) return '';
  const avg = mean(v), g = waterGoal();
  return '<div class="mrow w"><span>Voda</span><div class="bar"><i style="width:' + Math.min(100, avg / g * 100).toFixed(1) + '%"></i></div><span class="n">' + fl(avg) + ' / ' + fl(g) + ' l</span></div>';
}
function rateCls(rate) {
  if (Math.abs(rate) < 0.05) return 'neutral';
  const g = S.goal.type;
  if (g === 'maintain') return Math.abs(rate) < 0.2 ? 'up' : 'neutral';
  return (g === 'lose') === (rate < 0) ? 'up' : 'down';
}
function renderTrends() {
  const v = $('#v-trendovi');
  const m = model(); const t = todayStr();
  charts.clear();
  const rangeChips = '<div class="ranges">' + [[30, '1 mj'], [90, '3 mj'], [180, '6 mj'], [365, '1 god'], ['all', 'Sve']].map(([k, l]) => '<button class="chip' + (range === k ? ' on' : '') + '" data-a="range" data-r="' + k + '">' + l + '</button>').join('') + '</div>';
  if (!m.length) { v.innerHTML = rangeChips + '<div class="card"><p class="empty">Upiši hranu i težinu nekoliko dana pa će se ovdje pojaviti trendovi.</p></div>'; return; }
  const first = m[0].date;
  let from = range === 'all' ? first : A.addDays(t, -(range - 1));
  if (from < first) from = first;
  const rows = m.filter(r => r.date >= from && r.date <= t);
  const dates = rows.map(r => r.date);
  const last = m[m.length - 1];
  const wk = m[Math.max(0, m.length - 8)];
  const dE = last.expenditure - wk.expenditure;
  const L = latest(); const rate = A.trendRate(m, 14);
  const logged = rows.filter(r => r.intake != null);
  const avgI = mean(logged.map(r => r.intake));
  const wts = rows.filter(r => r.weight != null);
  const firstTrend = rows.find(r => r.trend != null);
  const chg = firstTrend ? L.W - firstTrend.trend : null;
  const tgts = rows.map(r => { const x = targetFor(r.date); return x ? x.kcal : null; });
  let h = rangeChips;
  h += '<section class="card"><h3>Potrošnja energije (TDEE)</h3><div class="kpi"><span class="v">' + f0(last.expenditure) + '</span><span class="u">kcal/dan</span>' + (m.length > 7 ? '<span class="d neutral">' + sgn(dE, f0) + ' u 7 dana</span>' : '') + '</div><div class="fig"><svg id="chE"></svg></div>' +
    '<p class="info" style="margin-top:8px">' + (m.length < 14 ? 'Procjena je zasad uglavnom formula. Nakon 2–3 tjedna upisivanja hrane i vaganja računa se iz tvojih stvarnih podataka.' : 'Računa se iz unosa hrane i promjene trenda težine u zadnja 3 tjedna.') + '</p></section>';
  h += '<section class="card"><h3>Težina</h3><div class="kpi"><span class="v">' + f1(L.W) + '</span><span class="u">kg trend</span>' + (rate != null ? '<span class="d ' + rateCls(rate) + '">' + sgn(rate, f1) + ' kg/tj</span>' : '') + '</div><div class="fig"><svg id="chW"></svg></div>' +
    '<div class="legend"><span><i class="dt"></i>Vaganje</span><span><i></i>Trend</span></div>' +
    '<div class="stats" style="margin-top:14px"><div><b>' + (chg != null ? sgn(chg, f1) + ' kg' : '–') + '</b><span>promjena u razdoblju</span></div><div><b>' + wts.length + '</b><span>vaganja u razdoblju</span></div></div></section>';
  h += '<section class="card"><h3>Unos kalorija</h3><div class="kpi"><span class="v">' + f0(avgI) + '</span><span class="u">kcal prosjek</span></div><div class="fig"><svg id="chI"></svg></div>' +
    '<div class="legend"><span><i class="bx"></i>Unos</span><span><i class="ds"></i>Cilj</span><span><i></i>Potrošnja</span></div>' +
    '<div class="stats" style="margin-top:14px"><div><b>' + logged.length + '/' + rows.length + '</b><span>dana upisano</span></div><div><b>' + (avgI != null ? sgn(avgI - mean(logged.map(r => r.expenditure)), f0) : '–') + '</b><span>kcal/dan u odnosu na potrošnju</span></div></div></section>';
  // makrosi zadnjih 7 dana
  const md = []; for (let i = 0; i < 7; i++) { const dd = getDay(A.addDays(t, -i)); if (dd && dd.entries.length && !dd.incomplete) md.push(sumE(dd.entries)); }
  if (md.length) {
    const av = k => mean(md.map(x => x[k])); const ap = av('p'), ac = av('c'), af = av('f'); const tk = ap * 4 + ac * 4 + af * 9 || 1;
    const tg = targetFor(t) || {};
    const mr = (k, l, val, tgv) => '<div class="mrow ' + k + '"><span>' + l + '</span><div class="bar"><i style="width:' + (tgv ? Math.min(100, val / tgv * 100) : 0).toFixed(1) + '%"></i></div><span class="n">' + f0(val) + ' / ' + f0(tgv) + ' g</span></div>';
    h += '<section class="card"><div class="hdr"><h3>Makronutrijenti</h3><span class="small mut">prosjek ' + md.length + ' dana</span></div>' + mr('p', 'Proteini', ap, tg.p) + mr('c', 'Ugljikohidr.', ac, tg.c) + mr('f', 'Masti', af, tg.f) +
      '<p class="info" style="margin-top:10px">Udio kalorija: proteini ' + f0(ap * 4 / tk * 100) + ' %, UH ' + f0(ac * 4 / tk * 100) + ' %, masti ' + f0(af * 9 / tk * 100) + ' %</p></section>';
    const L = nutLimits(tg.kcal);
    const nr = (k, l, val, ref, isMin) => { const F = k === 'salt' ? fs : f0; return '<div class="mrow ' + k + (!isMin && val > ref ? ' over' : '') + '"><span>' + l + '</span><div class="bar"><i style="width:' + Math.min(100, val / ref * 100).toFixed(1) + '%"></i></div><span class="n">' + F(val) + ' / ' + (isMin ? '' : '≤') + F(ref) + ' g</span></div>'; };
    h += '<section class="card"><div class="hdr"><h3>Šećeri, vlakna, sol, voda</h3><span class="small mut">prosjek ' + md.length + ' dana</span></div>' + nr('fib', 'Vlakna', av('fib'), L.fib, true) + nr('sug', 'Šećeri', av('sug'), L.sug) + nr('sat', 'Zasićene masti', av('sat'), L.sat) + nr('salt', 'Sol', av('salt'), L.salt) +
      waterRow() +
      '<p class="info" style="margin-top:10px">Vlakna: cilj 14 g na 1000 kcal. Šećeri i zasićene masti: najviše 10 % kalorija. Sol: najviše 5 g dnevno (preporuka WHO-a). Šećeri ovdje uključuju i prirodne šećere iz voća i mlijeka.</p></section>';
  }
  // tjedni pregled
  const wks = new Map();
  for (const r of m) { const k = weekStart(r.date); if (!wks.has(k)) wks.set(k, []); wks.get(k).push(r); }
  const wl = [...wks.entries()].slice(-9);
  let prevT = null; const trs = [];
  for (const [k, rs] of wl) {
    const li = rs.filter(r => r.intake != null);
    let tEnd = null; for (let i = rs.length - 1; i >= 0; i--) if (rs[i].trend != null) { tEnd = rs[i].trend; break; }
    trs.push('<tr><td>' + dShort(k) + '</td><td>' + (li.length ? f0(mean(li.map(r => r.intake))) : '–') + '</td><td>' + f0(mean(rs.map(r => r.expenditure))) + '</td><td>' + f1(tEnd) + '</td><td>' + (prevT != null && tEnd != null ? sgn(tEnd - prevT, f1) : '–') + '</td></tr>');
    if (tEnd != null) prevT = tEnd;
  }
  h += '<section class="card"><h3>Tjedni pregled</h3><div class="scroll"><table><thead><tr><th>Tjedan od</th><th>Unos</th><th>TDEE</th><th>Trend</th><th>Promjena</th></tr></thead><tbody>' + trs.slice(-8).reverse().join('') + '</tbody></table></div></section>';
  v.innerHTML = h;
  charts.set('chE', { dates, fmt: x => f0(x), minSpan: 300, series: [{ type: 'line', cls: 'ln acc', data: rows.map(r => r.expenditure) }] });
  charts.set('chW', { dates, fmt: x => fg(x), minSpan: 2, series: [{ type: 'dots', data: rows.map(r => r.weight) }, { type: 'line', cls: 'ln acc', data: rows.map(r => r.trend) }] });
  charts.set('chI', { dates, zero: true, fmt: x => f0(x), minSpan: 500, series: [{ type: 'bars', data: rows.map(r => r.intake) }, { type: 'step', cls: 'tgt', data: tgts }, { type: 'line', cls: 'expl', data: rows.map(r => r.expenditure) }] });
  requestAnimationFrame(drawCharts);
}

/* ---------- Program ---------- */
function goalSummary(g) {
  if (g.type === 'maintain') return 'Održavanje težine';
  const r = (RATES[g.type] || []).find(x => +x[0] === +g.ratePct);
  return (g.type === 'lose' ? 'Mršavljenje' : 'Dobivanje mase') + ' · ' + fr(g.ratePct) + ' % tjedno' + (r ? ' (' + r[1].toLowerCase() + ')' : '');
}
function renderProgram() {
  const v = $('#v-program');
  const t = todayStr(); const tg = targetFor(t) || { kcal: 0, p: 0, c: 0, f: 0 };
  const g = S.goal, L = latest(), ck = checkinState(), rate = A.trendRate(model(), 14);
  const tk = tg.p * 4 + tg.c * 4 + tg.f * 9 || 1;
  const kgW = g.type === 'maintain' ? 0 : (g.type === 'lose' ? -1 : 1) * L.W * g.ratePct / 100;
  let eta = '';
  if (g.targetWeight && kgW) { const wks = (g.targetWeight - L.W) / kgW; if (wks > 0 && wks < 260) eta = dLong(A.addDays(t, Math.round(wks * 7))); }
  let h = '<section class="card"><h3>Dnevni cilj</h3><div class="tkcal">' + f0(tg.kcal) + '<small>kcal</small></div>' +
    '<div style="margin-top:14px">' +
    [['p', 'Proteini', tg.p, 4], ['c', 'Ugljikohidr.', tg.c, 4], ['f', 'Masti', tg.f, 9]].map(([k, l, val, mult]) => '<div class="mrow ' + k + '"><span>' + l + '</span><div class="bar"><i style="width:' + (val * mult / tk * 100).toFixed(1) + '%"></i></div><span class="n">' + f0(val) + ' g · ' + f0(val * mult / tk * 100) + ' %</span></div>').join('') +
    '</div></section>';
  h += '<section class="card"><div class="hdr"><h3>Program</h3><button class="btn ghost" data-a="editProgram" style="min-height:38px">Uredi</button></div>' +
    '<div class="kv"><span>Vrsta</span><span>' + (g.program === 'manual' ? 'Ručni' : 'Vođeni (automatski ciljevi)') + '</span></div>' +
    '<div class="kv"><span>Cilj</span><span>' + esc(goalSummary(g)) + '</span></div>' +
    (kgW ? '<div class="kv"><span>Očekivani tempo</span><span>' + sgn(kgW, f1) + ' kg/tjedan</span></div>' : '') +
    (g.targetWeight ? '<div class="kv"><span>Ciljna težina</span><span>' + f1(g.targetWeight) + ' kg' + (eta ? '<br><small class="mut">oko ' + eta + '</small>' : '') + '</span></div>' : '') +
    (g.program !== 'manual' ? '<div class="kv"><span>Proteini</span><span>' + esc((PROT.find(x => x[0] === g.protein) || PROT[1])[1]) + '</span></div><div class="kv"><span>Raspodjela</span><span>' + esc((DIETS.find(x => x[0] === g.diet) || DIETS[0])[1]) + '</span></div>' : '') +
    '</section>';
  h += '<section class="card"><h3>Stanje</h3><div class="kv"><span>Procjena potrošnje</span><span>' + f0(L.E) + ' kcal</span></div><div class="kv"><span>Trend težine</span><span>' + f1(L.W) + ' kg</span></div><div class="kv"><span>Stvarni tempo (14 dana)</span><span>' + (rate != null ? sgn(rate, f1) + ' kg/tj' : 'još nema dovoljno vaganja') + '</span></div></section>';
  h += '<section class="card"><h3>Tjedni check-in</h3><div class="kv"><span>' + (ck.due ? 'Check-in je spreman' : 'Sljedeći check-in') + '</span><span>' + (ck.due ? 'danas' : dRel(ck.next) + ', ' + dShort(ck.next)) + '</span></div><div class="kv"><span>Dan u tjednu</span><span>' + WD[+g.checkinDay] + '</span></div>' +
    '<button class="btn ' + (ck.due ? 'pri' : 'ghost') + ' wide" data-a="checkin" style="margin-top:10px">' + (ck.due ? 'Napravi check-in' : 'Napravi check-in sada') + '</button></section>';
  const hist = S.targets.slice().reverse().slice(0, 12);
  h += '<section class="card hist"><h3>Povijest ciljeva</h3>' + hist.map(x => '<div class="kv"><span>' + dShort(x.from) + ' ' + A.parse(x.from).getFullYear() + '</span><span>' + f0(x.kcal) + ' kcal · P ' + f0(x.p) + ' · UH ' + f0(x.c) + ' · M ' + f0(x.f) + '</span></div>').join('') + '</section>';
  v.innerHTML = h;
}
function goalFieldsHTML(g) {
  const rates = RATES[g.type] || [];
  return '<label class="f">Cilj</label>' + chipsHTML('type', GOALS, g.type) +
    '<div id="rateBox"' + (g.type === 'maintain' ? ' hidden' : '') + '><label class="f">Tempo (% tjelesne mase tjedno)</label><div id="rateChips">' + chipsHTML('rate', rates.map(r => [r[0], r[1], fr(r[0]) + ' %']), g.ratePct) + '</div></div>' +
    '<label class="f" for="gTW">Ciljna težina (kg, neobavezno)</label><input class="in" id="gTW" inputmode="decimal" value="' + (g.targetWeight ? esc(f1(g.targetWeight)) : '') + '">' +
    '<label class="f">Proteini</label>' + chipsHTML('protein', PROT, g.protein) +
    '<label class="f">Raspodjela ugljikohidrata i masti</label>' + chipsHTML('diet', DIETS, g.diet) +
    '<label class="f" for="gCD">Dan tjednog check-ina</label><select class="in" id="gCD">' + [1, 2, 3, 4, 5, 6, 0].map(i => '<option value="' + i + '"' + (+g.checkinDay === i ? ' selected' : '') + '>' + WD[i] + '</option>').join('') + '</select>';
}
function wireGoalFields(root, g, onChange) {
  wireChips(root, (n, v) => {
    if (n === 'type') {
      g.type = v; $('#rateBox', root).hidden = v === 'maintain';
      const rates = RATES[v] || [];
      if (!rates.some(r => +r[0] === +g.ratePct)) g.ratePct = rates.length ? rates[Math.min(1, rates.length - 1)][0] : 0;
      $('#rateChips', root).innerHTML = chipsHTML('rate', rates.map(r => [r[0], r[1], fr(r[0]) + ' %']), g.ratePct);
    }
    if (n === 'rate') g.ratePct = +v;
    if (n === 'protein') g.protein = v;
    if (n === 'diet') g.diet = v;
    if (n === 'program') g.program = v;
    onChange && onChange();
  });
  root.addEventListener('input', e => {
    if (e.target.id === 'gTW') { const x = num(e.target.value); g.targetWeight = x > 0 ? r1(x) : null; }
    if (e.target.id === 'gCD') g.checkinDay = +e.target.value;
    onChange && onChange();
  });
  root.addEventListener('change', e => { if (e.target.id === 'gCD') { g.checkinDay = +e.target.value; onChange && onChange(); } });
}
function openProgram() {
  const g = JSON.parse(JSON.stringify(S.goal));
  const cur0 = targetFor(todayStr()) || {};
  if (!g.manual) g.manual = { kcal: cur0.kcal || 2000, p: cur0.p || 150, c: cur0.c || 200, f: cur0.f || 65 };
  const el = sheet({
    title: 'Uredi program', full: true,
    body: '<label class="f">Vrsta programa</label>' + chipsHTML('program', [['coached', 'Vođeni'], ['manual', 'Ručni']], g.program) +
      '<p class="info" id="pInfo"></p><div id="coachBox">' + goalFieldsHTML(g) + '</div>' +
      '<div id="manBox"><div class="row2"><div><label class="f" for="mK">Kalorije</label><input class="in" id="mK" inputmode="decimal" value="' + f0(g.manual.kcal) + '"></div><div><label class="f" for="mP">Proteini (g)</label><input class="in" id="mP" inputmode="decimal" value="' + f0(g.manual.p) + '"></div></div>' +
      '<div class="row2"><div><label class="f" for="mC">Ugljikohidr. (g)</label><input class="in" id="mC" inputmode="decimal" value="' + f0(g.manual.c) + '"></div><div><label class="f" for="mF">Masti (g)</label><input class="in" id="mF" inputmode="decimal" value="' + f0(g.manual.f) + '"></div></div><p class="info" id="mSum"></p></div>' +
      '<div class="osum" id="pSum"></div>',
    foot: '<button class="btn" data-s="no">Odustani</button><button class="btn pri" data-s="ok">Spremi i primijeni</button>'
  });
  function upd() {
    const man = g.program === 'manual';
    $('#manBox', el).hidden = !man;
    $$('#coachBox [data-chips="protein"], #coachBox [data-chips="diet"]', el).forEach(x => { x.hidden = man; if (x.previousElementSibling) x.previousElementSibling.hidden = man; });
    $('#pInfo', el).textContent = man ? 'Sam postavljaš kalorije i makronutrijente. Aplikacija i dalje računa potrošnju i trend.' : 'Aplikacija svaki tjedan iz potrošnje i trenda težine izračuna nove ciljeve.';
    const mk = id => { const x = num($(id, el).value); return x > 0 ? x : 0; };
    g.manual = { kcal: mk('#mK'), p: mk('#mP'), c: mk('#mC'), f: mk('#mF') };
    $('#mSum', el).textContent = 'Iz makronutrijenata: ' + f0(g.manual.p * 4 + g.manual.c * 4 + g.manual.f * 9) + ' kcal';
    const L = latest();
    const t = man ? g.manual : A.targets(S.profile, g, L.E, L.W);
    $('#pSum', el).innerHTML = '<div class="small mut">Novi dnevni cilj</div><div class="tkcal">' + f0(t.kcal) + '<small>kcal</small></div><div class="small mut" style="margin-top:6px">P ' + f0(t.p) + ' g · UH ' + f0(t.c) + ' g · M ' + f0(t.f) + ' g</div>';
  }
  wireGoalFields(el, g, upd);
  onS(el, {
    no: () => closeSheet(el),
    ok: () => {
      if (g.program === 'manual' && !(g.manual.kcal > 0)) { toast('Upiši kalorije'); return; }
      S.goal = g; setTargets(computeTargets(), 'promjena programa'); save(); closeSheet(el); render(); toast('Program spremljen');
    }
  });
  upd();
}

/* ---------- Namirnice (biblioteka) ---------- */
let libTab = 'my', libQ = '';
function renderLib() {
  const v = $('#v-namirnice');
  const tabs = [['my', 'Moje'], ['rec', 'Recepti'], ['off', 'Spremljeno']];
  let list;
  if (libTab === 'rec') list = S.recipes.map(recipeFood);
  else list = S.foods.filter(f => f.src === libTab);
  const q = norm(libQ);
  if (q) list = list.filter(f => norm(f.name + ' ' + (f.brand || '')).includes(q));
  list = list.slice().sort((a, b) => a.name.localeCompare(b.name, 'hr'));
  const empty = { my: 'Ovdje su namirnice koje sam upišeš, npr. s deklaracije ili po barkodu koji nije u bazi.', rec: 'Recept je skup sastojaka koji upisuješ kao jedno jelo, po porciji ili gramima.', off: 'Proizvodi iz online pretrage i skeniranja spremaju se ovdje kad ih prvi put upišeš, pa rade i bez interneta.' }[libTab];
  v.innerHTML = '<div class="seg">' + tabs.map(([k, l]) => '<button class="' + (libTab === k ? 'on' : '') + '" data-a="libTab" data-t="' + k + '">' + l + '</button>').join('') + '</div>' +
    '<div class="btns">' + (libTab === 'rec' ? '<button class="btn pri" data-a="newRecipe">' + ICON.plus + ' Novi recept</button>' : '<button class="btn pri" data-a="newFood">' + ICON.plus + ' Nova</button><button class="btn" data-a="scanLib">' + ICON.scan + ' Skeniraj</button>') + '</div>' +
    '<div class="sbox" style="position:static;background:none"><input id="libQ" type="search" placeholder="Filtriraj…" value="' + esc(libQ) + '" aria-label="Filtriraj popis"></div>' +
    '<section class="card meal" style="padding:4px 4px 4px 16px">' + (list.length ? list.map(f => '<button class="row" data-a="libOpen" data-id="' + esc(f.id) + '"><span class="nm"><b>' + esc(f.name) + '</b><small>' + esc((f.brand ? f.brand + ' · ' : '') + (f.src === 'recipe' ? (f.units[0] ? 'porcija ' + fg(f.units[0].g) + ' g · ' : '') : '') + 'P ' + fg(f.per.p) + ' · UH ' + fg(f.per.c) + ' · M ' + fg(f.per.f) + ' na 100 g') + '</small></span><span class="kc">' + f0(f.per.kcal) + '<small>kcal/100 g</small></span></button>').join('') : '<p class="empty">' + (q ? 'Ništa ne odgovara filtru.' : empty) + '</p>') + '</section>';
  const li = $('#libQ', v);
  li.addEventListener('input', () => { libQ = li.value; const pos = li.selectionStart; renderLib(); const n = $('#libQ'); n.focus(); try { n.setSelectionRange(pos, pos); } catch (e) { /* ignore */ } });
}

/* ---------- Više ---------- */
function renderMore() {
  const p = S.profile; const v = $('#v-vise');
  const act = ACTIVITY.find(a => a[0] === +p.activity) || ACTIVITY[1];
  const nDays = Object.keys(S.days).filter(k => S.days[k].entries.length).length;
  v.innerHTML = '<section class="card"><h3>Profil</h3>' +
    '<div class="kv"><span>Spol</span><span>' + (p.sex === 'f' ? 'Žensko' : 'Muško') + '</span></div><div class="kv"><span>Godina rođenja</span><span>' + p.birthYear + '</span></div><div class="kv"><span>Visina</span><span>' + f0(p.heightCm) + ' cm</span></div><div class="kv"><span>Aktivnost</span><span>' + act[1] + '</span></div>' +
    '<button class="btn ghost wide" data-a="editProfile" style="margin-top:10px">Uredi profil</button></section>' +
    aiCard() +
    '<section class="card"><h3>Podaci</h3><p class="info">Svi podaci su samo na ovom mobitelu (' + nDays + ' dana s hranom, ' + S.foods.length + ' namirnica, ' + S.recipes.length + ' recepata). Povremeno napravi sigurnosnu kopiju, npr. prije reinstalacije.</p>' +
    '<button class="lnk" data-a="exportJSON"><span>Izvezi sigurnosnu kopiju<br><small>JSON datoteka sa svim podacima</small></span>' + ICON.chev + '</button>' +
    '<button class="lnk" data-a="importJSON"><span>Uvezi sigurnosnu kopiju<br><small>Zamjenjuje trenutne podatke</small></span>' + ICON.chev + '</button>' +
    '<button class="lnk" data-a="exportCSV"><span>Izvezi dnevnik u CSV<br><small>Za Excel ili Google Sheets</small></span>' + ICON.chev + '</button></section>' +
    '<section class="card prose"><h3>Kako radi</h3>' +
    '<p><b>Trend težine.</b> Dnevna vaganja skaču zbog vode, soli i hrane u probavi. Aplikacija ih izglađuje u trend koji pokazuje stvarnu promjenu.</p>' +
    '<p><b>Potrošnja (TDEE).</b> Kreće od procjene po formuli Mifflin-St Jeor. Zatim svaki dan uspoređuje koliko si pojeo u zadnja 3 tjedna s tim koliko se mijenjala težina: 1 kg tjelesne mase ≈ 7700 kcal. Iz toga procjenjuje koliko stvarno trošiš i polako prilagođava broj.</p>' +
    '<p><b>Ciljevi.</b> Na tjednom check-inu novi cilj = potrošnja ± kalorije potrebne za odabrani tempo. Proteini se računaju po kilogramu, a ostatak se dijeli na ugljikohidrate i masti.</p>' +
    '<p><b>Za točnu procjenu</b> važi se svako jutro i upisuj svu hranu. Dan koji nije potpun označi kao nepotpun, a dane bez unosa algoritam ionako preskače.</p>' +
    '<p>Baza proizvoda: Open Food Facts (otvorena baza, open-source licenca ODbL). Ugrađene namirnice imaju približne vrijednosti.</p></section>' +
    '<section class="card"><h3>Opasna zona</h3><button class="btn danger wide" data-a="wipe">Obriši sve podatke</button></section>' +
    '<p class="info" style="text-align:center;margin:18px 0">Makro ' + esc(native && native.appVersion ? native.appVersion() : 'web') + '</p>';
}
function aiCard() {
  const c = aiCfg(), k = aiKey(c);
  return '<section class="card"><h3>AI analiza hrane</h3><div class="kv"><span>Servis</span><span>' + (k ? (c.provider === 'claude' ? 'Claude (' + (c.claudeModel.includes('sonnet') ? 'Sonnet' : 'Haiku') + ')' : 'Google Gemini') : 'nije postavljeno') + '</span></div>' +
    '<p class="info">Slikaj obrok ili ga opiši riječima i AI procijeni količine i nutrijente. Čita i deklaracije proizvoda. Treba ti vlastiti API ključ, a Gemini ga daje besplatno.</p>' +
    '<div class="btns"><button class="btn ' + (k ? '' : 'pri') + '" data-a="aiSetup">' + (k ? 'Promijeni' : 'Postavi AI') + '</button>' + (k ? '<button class="btn ghost" data-a="aiTest">Testiraj</button>' : '') + '</div></section>';
}
function profileFieldsHTML(p) {
  return '<label class="f">Spol</label>' + chipsHTML('sex', [['m', 'Muško'], ['f', 'Žensko']], p.sex) +
    '<div class="row2"><div><label class="f" for="pBY">Godina rođenja</label><input class="in" id="pBY" inputmode="numeric" value="' + esc(p.birthYear || '') + '" placeholder="npr. 1995"></div><div><label class="f" for="pH">Visina (cm)</label><input class="in" id="pH" inputmode="decimal" value="' + esc(p.heightCm || '') + '" placeholder="npr. 180"></div></div>' +
    '<label class="f">Razina aktivnosti</label>' + chipsHTML('activity', ACTIVITY.map(a => [a[0], a[1]]), p.activity) + '<p class="info" id="actInfo"></p>';
}
function readProfile(root, p) {
  const by = parseInt($('#pBY', root).value, 10), hc = num($('#pH', root).value);
  const y = new Date().getFullYear();
  if (!(by > y - 100 && by < y - 12)) return 'Upiši godinu rođenja';
  if (!(hc > 120 && hc < 230)) return 'Upiši visinu u centimetrima';
  p.birthYear = by; p.heightCm = hc;
  return null;
}
function openProfile() {
  const p = JSON.parse(JSON.stringify(S.profile));
  const el = sheet({ title: 'Profil', body: profileFieldsHTML(p) + '<p class="note">Profil služi samo za početnu procjenu potrošnje. Nakon nekoliko tjedana algoritam se oslanja na tvoje stvarne podatke.</p>', foot: '<button class="btn" data-s="no">Odustani</button><button class="btn pri" data-s="ok">Spremi</button>' });
  const ai = () => { const a = ACTIVITY.find(x => x[0] === +p.activity); $('#actInfo', el).textContent = a ? a[2] : ''; };
  wireChips(el, (n, v) => { if (n === 'sex') p.sex = v; if (n === 'activity') { p.activity = +v; ai(); } });
  ai();
  onS(el, {
    no: () => closeSheet(el),
    ok: () => {
      const err = readProfile(el, p); if (err) { toast(err); return; }
      p.initialTdee = Math.round(A.initialTdee(p, p.startWeight, p.created));
      S.profile = p; save(); closeSheet(el); render(); toast('Profil spremljen');
    }
  });
}
function saveFile(name, mime, data) {
  if (native && native.saveFile) {
    window.__onSaved = (ok, msg) => { window.__onSaved = null; toast(ok ? 'Datoteka spremljena' : (msg ? 'Nije spremljeno: ' + msg : 'Spremanje otkazano')); };
    native.saveFile(name, mime, data); return;
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([data], { type: mime })); a.download = name;
  document.body.append(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
}
function csvCell(v) { const s = String(v == null ? '' : v); return /[",;\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }
function exportCSV() {
  const lines = [['datum', 'vrsta', 'obrok', 'naziv', 'marka', 'kolicina', 'jedinica', 'grama', 'kcal', 'proteini', 'ugljikohidrati', 'seceri', 'masti', 'zasicene', 'vlakna', 'sol', 'tezina_kg', 'voda_ml'].join(';')];
  for (const k of Object.keys(S.days).sort()) {
    const d = S.days[k];
    if (d.weight != null) lines.push([k, 'tezina', '', '', '', '', '', '', '', '', '', '', '', '', '', '', String(d.weight).replace('.', ','), ''].map(csvCell).join(';'));
    if (d.water > 0) lines.push([k, 'voda', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', String(d.water)].map(csvCell).join(';'));
    for (const e of d.entries) lines.push([k, 'hrana', MEALS[e.meal | 0], e.name, e.brand, fg(e.qty), e.unit || '', fg(e.grams), f0(e.kcal), fg(e.p), fg(e.c), fg(e.sug || 0), fg(e.f), fg(e.sat || 0), fg(e.fib || 0), fs(e.salt || 0), '', ''].map(csvCell).join(';'));
  }
  saveFile('makro-dnevnik-' + todayStr() + '.csv', 'text/csv', '﻿' + lines.join('\n'));
}
function importJSON() {
  const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'application/json,.json,text/plain';
  inp.addEventListener('change', () => {
    const f = inp.files && inp.files[0]; if (!f) return;
    const fr = new FileReader();
    fr.onload = async () => {
      let d; try { d = JSON.parse(fr.result); } catch (e) { toast('Datoteka nije ispravna'); return; }
      if (!d || typeof d.days !== 'object' || !d.profile) { toast('To nije Makro sigurnosna kopija'); return; }
      if (!await confirmDlg('Uvesti sigurnosnu kopiju?', 'Svi trenutni podaci na mobitelu zamijenit će se podacima iz datoteke.', 'Uvezi', true)) return;
      S = Object.assign(blank(), d); for (const k of ['targets', 'foods', 'recipes', 'checkins']) if (!Array.isArray(S[k])) S[k] = [];
      MODEL = null; saveNow(); boot(); toast('Podaci uvezeni');
    };
    fr.readAsText(f);
  });
  inp.click();
}
async function wipe() {
  if (!await confirmDlg('Obrisati sve podatke?', 'Brišu se dnevnik, težine, namirnice, recepti i program. To se ne može poništiti. Ako želiš sačuvati podatke, prvo izvezi sigurnosnu kopiju.', 'Obriši sve', true)) return;
  S = blank(); MODEL = null; saveNow(); boot();
}

/* ---------- Uvod ---------- */
function renderOnboarding() {
  let o = document.getElementById('onb');
  if (!o) { o = document.createElement('div'); o.id = 'onb'; document.body.append(o); }
  const p = { sex: 'm', birthYear: '', heightCm: '', activity: 2 };
  const g = { program: 'coached', type: 'lose', ratePct: 0.5, protein: 'mid', diet: 'balanced', checkinDay: 1, targetWeight: null };
  o.innerHTML = '<div class="wrap"><h1>Makro<i>.</i></h1><p class="lead">Brojač kalorija koji uči koliko stvarno trošiš. Upisuješ hranu i težinu, a aplikacija svaki tjedan prilagodi ciljeve.</p>' +
    '<h2>O tebi</h2>' + profileFieldsHTML(p) +
    '<label class="f" for="oW">Današnja težina (kg)</label><input class="in" id="oW" inputmode="decimal" placeholder="npr. 82,5">' +
    '<h2>Cilj</h2>' + goalFieldsHTML(g) +
    '<div class="osum" id="oSum"></div><button class="btn pri wide" id="oGo">Kreni</button>' +
    '<p class="info" style="margin-top:14px">Podaci ostaju samo na ovom mobitelu.</p></div>';
  const ai = () => { const a = ACTIVITY.find(x => x[0] === +p.activity); $('#actInfo', o).textContent = a ? a[2] : ''; };
  function upd() {
    ai();
    const by = parseInt($('#pBY', o).value, 10), hc = num($('#pH', o).value), w = num($('#oW', o).value);
    const box = $('#oSum', o);
    if (!(by > 1900 && hc > 120 && w > 25)) { box.innerHTML = '<div class="small mut">Upiši godinu rođenja, visinu i težinu pa ćeš ovdje vidjeti početni plan.</div>'; return; }
    const pp = Object.assign({}, p, { birthYear: by, heightCm: hc });
    const E = A.initialTdee(pp, w); const t = A.targets(pp, g, E, w);
    box.innerHTML = '<div class="small mut">Početna procjena potrošnje: ' + f0(E) + ' kcal</div><div class="tkcal" style="margin-top:8px">' + f0(t.kcal) + '<small>kcal dnevno</small></div><div class="small mut" style="margin-top:6px">P ' + f0(t.p) + ' g · UH ' + f0(t.c) + ' g · M ' + f0(t.f) + ' g</div>';
  }
  wireChips(o, (n, v) => { if (n === 'sex') p.sex = v; if (n === 'activity') p.activity = +v; upd(); });
  wireGoalFields(o, g, upd);
  o.addEventListener('input', upd);
  $('#oGo', o).addEventListener('click', () => {
    const err = readProfile(o, p); if (err) { toast(err); return; }
    const w = num($('#oW', o).value);
    if (!(w >= 25 && w <= 350)) { toast('Upiši današnju težinu'); return; }
    const t = todayStr();
    p.startWeight = r1(w); p.created = t; p.initialTdee = Math.round(A.initialTdee(p, w, t));
    S.profile = p; S.goal = g; S.lastCheckin = t;
    getDay(t, true).weight = r1(w);
    MODEL = null;
    setTargets(computeTargets(), 'početak');
    saveNow(); o.remove(); boot();
  });
  upd();
}

/* ---------- Akcije ---------- */
const ACT = {
  tab: b => go(b.dataset.v),
  dayPrev: () => { cur = A.addDays(cur, -1); renderDiary(); },
  dayNext: () => { cur = A.addDays(cur, 1); renderDiary(); },
  add: b => openPicker({ meal: b.dataset.m != null ? +b.dataset.m : guessMeal(), date: cur }),
  editE: b => editEntry(cur, b.dataset.id),
  weight: () => openWeight(cur),
  copyPrev,
  water: b => { const dd = getDay(cur, true); dd.water = Math.max(0, (+dd.water || 0) + (+b.dataset.ml)); save(); renderDiary(); },
  waterGoal: openWaterGoal,
  drink: b => drinkTap(b.dataset.id, +b.dataset.d),
  editDrinks: openDrinks,
  checkin: openCheckin,
  range: b => { range = b.dataset.r === 'all' ? 'all' : +b.dataset.r; renderTrends(); },
  editProgram: openProgram,
  libTab: b => { libTab = b.dataset.t; libQ = ''; renderLib(); },
  newFood: () => openFoodEditor(null, {}),
  newRecipe: () => openRecipeEditor(null),
  scanLib: async () => {
    const c = await scanBarcode(); if (!c) return;
    const code = String(c).replace(/[^0-9]/g, '');
    if (code.length < 6) { toast('Barkod nije ispravan'); return; }
    const local = S.foods.find(f => f.barcode === code);
    if (local) { openFoodEditor(local, {}); return; }
    const r = await lookupOnline(code);
    if (r && r.id) { libTab = 'off'; renderLib(); toast('Spremljeno: ' + r.name); return; }
    unknownBarcode(code, r && r.offline, () => { libTab = 'my'; renderLib(); });
  },
  aiSetup: () => openAISetup(),
  aiTest: async b => {
    b.disabled = true; toast('Testiram vezu s AI…');
    try { await aiCall('Odgovori samo JSON objektom {"ok": true}.'); toast('AI radi.'); } catch (e) { toast(aiErrMsg(e)); }
    b.disabled = false;
  },
  libOpen: b => { const id = b.dataset.id; if (id.startsWith('r:')) openRecipeEditor(S.recipes.find(r => r.id === id)); else { const f = getFood(id); if (f) openFoodEditor(f, {}); } },
  editProfile: openProfile,
  exportJSON: () => saveFile('makro-backup-' + todayStr() + '.json', 'application/json', JSON.stringify(S)),
  importJSON,
  exportCSV,
  wipe
};
document.addEventListener('click', e => {
  const b = e.target.closest('[data-a]'); if (!b) return;
  const fn = ACT[b.dataset.a]; if (fn) { e.preventDefault(); fn(b, e); }
});
window.addEventListener('hashchange', () => { const v = location.hash.slice(1); if (VIEWS[v] && v !== view) go(v); });

/* ---------- Pokretanje ---------- */
function boot() {
  while (stack.length) closeSheet();
  MODEL = null; cur = todayStr();
  if (!Array.isArray(S.drinks)) S.drinks = defaultDrinks();
  if (!S.profile || !S.goal) { renderOnboarding(); return; }
  const o = document.getElementById('onb'); if (o) o.remove();
  const h = location.hash.slice(1);
  go(VIEWS[h] ? h : 'dnevnik');
}
// Kad se aplikacija vrati u prvi plan novog dana, prebaci se na danas.
let lastDay = todayStr();
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && todayStr() !== lastDay) { if (cur === lastDay) cur = todayStr(); lastDay = todayStr(); MODEL = null; render(); }
});
load();
boot();
})();
