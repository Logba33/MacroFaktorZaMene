/* Makro – algoritam potrošnje (TDEE), trenda težine i ciljeva.
   Radi i u pregledniku (window.Algo) i u Nodeu (module.exports) radi testiranja. */
(function (root) {
  'use strict';
  const KCAL_PER_KG = 7700;
  const CFG = { win: 21, gain: 0.06, gain0: 0.25, tau: 30, maxStep: 60 };
  const ACTIVITY = { 1: 1.2, 2: 1.375, 3: 1.55, 4: 1.725, 5: 1.9 };

  function pad(n) { return String(n).padStart(2, '0'); }
  function ymd(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function parse(s) { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); }
  function addDays(s, n) { const d = parse(s); d.setDate(d.getDate() + n); return ymd(d); }
  function diffDays(a, b) { return Math.round((parse(b) - parse(a)) / 86400000); }
  function clamp(x, lo, hi) { return Math.max(lo, Math.min(hi, x)); }

  function age(profile, onDate) {
    const y = onDate ? parse(onDate).getFullYear() : new Date().getFullYear();
    return Math.max(14, y - (profile.birthYear || 1995));
  }

  // Mifflin-St Jeor
  function bmr(profile, weight, onDate) {
    const base = 10 * weight + 6.25 * (profile.heightCm || 175) - 5 * age(profile, onDate);
    return profile.sex === 'f' ? base - 161 : base + 5;
  }
  function initialTdee(profile, weight, onDate) {
    return bmr(profile, weight, onDate) * (ACTIVITY[profile.activity] || 1.375);
  }

  function dayKcal(day) {
    if (!day || !day.entries || !day.entries.length) return 0;
    let s = 0; for (const e of day.entries) s += +e.kcal || 0; return s;
  }

  /* Glavni model. days: { 'YYYY-MM-DD': {entries:[], weight:number|null, incomplete:bool} }
     Vraća niz po danima: {date, weight, trend, intake, expenditure} od prvog unosa do 'today'. */
  function model(days, profile, today) {
    const dates = Object.keys(days).filter(k => {
      const d = days[k];
      return d && ((d.entries && d.entries.length) || d.weight != null);
    }).sort();
    if (!dates.length) return [];
    const start = dates[0];
    const end = today && today > dates[dates.length - 1] ? today : dates[dates.length - 1];
    const n = diffDays(start, end) + 1;
    const out = [];
    let firstW = null;
    for (const k of dates) { if (days[k].weight != null) { firstW = +days[k].weight; break; } }
    if (firstW == null) firstW = profile.startWeight || 75;

    let trend = null, nW = 0;
    let E = profile.initialTdee || initialTdee(profile, firstW, start);
    for (let i = 0; i < n; i++) {
      const date = addDays(start, i);
      const d = days[date];
      const w = d && d.weight != null ? +d.weight : null;
      const intake = d && d.entries && d.entries.length && !d.incomplete ? dayKcal(d) : null;
      if (w != null) {
        nW++;
        if (trend == null) trend = w;
        else trend += Math.max(0.1, 1 / nW) * (w - trend);
      }
      out.push({ date, weight: w, trend, intake, expenditure: null });
    }

    // Potrošnja: energetska bilanca na pomičnom prozoru od 21 dan
    // (prosječni unos − promjena tjelesne mase × 7700 kcal/kg), zatim glatka prilagodba.
    const WIN = CFG.win;
    for (let i = 0; i < n; i++) {
      const lo = Math.max(0, i - WIN + 1);
      let sumI = 0, cntI = 0;
      const xs = [], ys = [];
      for (let j = lo; j <= i; j++) {
        if (out[j].intake != null) { sumI += out[j].intake; cntI++; }
        if (out[j].weight != null) { xs.push(j); ys.push(out[j].weight); }
      }
      const span = xs.length ? xs[xs.length - 1] - xs[0] : 0;
      if (cntI >= 4 && xs.length >= 3 && span >= 6) {
        const slope = linSlope(xs, ys); // kg/dan
        let raw = sumI / cntI - slope * KCAL_PER_KG;
        raw = clamp(raw, 900, 6500);
        const conf = Math.min(1, cntI / 14) * Math.min(1, xs.length / 8) * Math.min(1, span / 14);
        const g = Math.max(CFG.gain, CFG.gain0 * Math.exp(-i / CFG.tau));
        const step = clamp(g * conf * (raw - E), -CFG.maxStep, CFG.maxStep);
        E += step;
      }
      out[i].expenditure = E;
    }
    return out;
  }

  function linSlope(xs, ys) {
    const n = xs.length;
    let mx = 0, my = 0;
    for (let i = 0; i < n; i++) { mx += xs[i]; my += ys[i]; }
    mx /= n; my /= n;
    let num = 0, den = 0;
    for (let i = 0; i < n; i++) { num += (xs[i] - mx) * (ys[i] - my); den += (xs[i] - mx) ** 2; }
    return den ? num / den : 0;
  }

  // Tjedna promjena trenda (kg/tjedan) na zadnjih 'win' dana
  function trendRate(rows, win) {
    win = win || 14;
    const pts = rows.filter(r => r.trend != null);
    if (pts.length < 2) return null;
    const last = pts[pts.length - 1];
    const fromDate = addDays(last.date, -win);
    let first = pts.find(r => r.date >= fromDate) || pts[0];
    const dd = diffDays(first.date, last.date);
    if (dd < 5) return null;
    return (last.trend - first.trend) / dd * 7;
  }

  const DIETS = {
    balanced: { label: 'Uravnoteženo', fatPct: 0.30 },
    lowfat: { label: 'Nisko masti', fatPct: 0.20 },
    lowcarb: { label: 'Nisko ugljikohidrata', carbPct: 0.20 },
    keto: { label: 'Keto', carbG: 30 }
  };
  const PROTEIN = { low: 1.6, mid: 2.0, high: 2.4 };

  /* Izračun ciljeva iz potrošnje i trenda. goal: {type:'lose'|'maintain'|'gain', ratePct} */
  function targets(profile, goal, expenditure, weight) {
    const rate = goal.type === 'maintain' ? 0 : (goal.type === 'lose' ? -1 : 1) * Math.abs(goal.ratePct || 0.5);
    const kgWeek = weight * rate / 100;
    let kcal = expenditure + kgWeek * KCAL_PER_KG / 7;
    const floor = profile.sex === 'f' ? 1200 : 1500;
    let floored = false;
    if (kcal < floor) { kcal = floor; floored = true; }
    kcal = Math.round(kcal / 10) * 10;
    const h = (profile.heightCm || 175) / 100;
    const protBase = Math.min(weight, 27 * h * h);
    let p = Math.round(protBase * (PROTEIN[goal.protein] || 2.0));
    p = Math.min(p, Math.round(kcal * 0.45 / 4));
    const diet = DIETS[goal.diet] || DIETS.balanced;
    let f, c;
    const rest = kcal - p * 4;
    if (diet.fatPct != null) { f = Math.round(kcal * diet.fatPct / 9); c = Math.round((rest - f * 9) / 4); }
    else if (diet.carbPct != null) { c = Math.round(kcal * diet.carbPct / 4); f = Math.round((rest - c * 4) / 9); }
    else { c = diet.carbG; f = Math.round((rest - c * 4) / 9); }
    c = Math.max(0, c); f = Math.max(0, f);
    return { kcal, p, c, f, kgWeek, floored };
  }

  const api = { CFG, model, targets, trendRate, initialTdee, bmr, dayKcal, ymd, parse, addDays, diffDays, DIETS, PROTEIN, ACTIVITY, KCAL_PER_KG };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Algo = api;
})(typeof window !== 'undefined' ? window : this);
