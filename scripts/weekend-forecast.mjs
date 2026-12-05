// Generates weekend-forecast.json: the SAME numbers the FoilSpots Sydney page shows, for use by the
// weekly wingfoil email task (and anything else that needs "what does the site say").
//
// Single source of truth: this script does NOT re-implement the forecast maths. It extracts the
// forecast section of index.html (fetching, multi-model daySum, adjFor/dirAdj, rateCell, hourly detail)
// and runs it together with spots-data.js, so spot windows, adjustments, FORECAST_CONFIG and rating rules
// can only ever change in those two files. Run by .github/workflows/weekend-forecast.yml.
//
//   node scripts/weekend-forecast.mjs            (writes ../weekend-forecast.json)
// Env: OUT_PATH overrides the output file; SKILL (default 'intermediate').

import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT_PATH = process.env.OUT_PATH || path.join(ROOT, 'weekend-forecast.json');
const SKILL = process.env.SKILL || 'intermediate';

const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const spotsJs = fs.readFileSync(path.join(ROOT, 'spots-data.js'), 'utf8');
const main = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]).pop();
const a = main.indexOf('const SKILL_RANK'), b = main.indexOf('// ── Day labels');
const c = main.indexOf('function getHourlyDetail'), d2 = main.indexOf('function buildDetailRow');
if (a < 0 || b < 0 || b < a || c < 0 || d2 < c) throw new Error('Could not locate the forecast section in index.html (markers moved?)');

const ctx = { console, fetch: globalThis.fetch, AbortController, setTimeout, clearTimeout, Promise, JSON, Math, Date };
vm.createContext(ctx);
vm.runInContext(spotsJs + '\n' + main.slice(a, b) + '\n' + main.slice(c, d2), ctx);

// const/let in the evaluated code live in the context's lexical scope, so read them via runInContext
const SPOTS = vm.runInContext('SPOTS', ctx);
const sleep = ms => new Promise(r => setTimeout(r, ms));

// Sydney "today" and the 16 forecast days (index 0 = today, as on the site)
const todayStr = new Date().toLocaleDateString('en-CA', { timeZone: 'Australia/Sydney' });
const [ty, tm, td] = todayStr.split('-').map(Number);
const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const days = Array.from({ length: 16 }, (_, i) => {
  const d = new Date(Date.UTC(ty, tm - 1, td + i));
  return { i, date: d.toISOString().slice(0, 10), dow: DOW[d.getUTCDay()], weekend: [0, 6].includes(d.getUTCDay()) };
});

async function loadSpot(sp) {
  for (let attempt = 0; attempt < 2; attempt++) {
    try { return await ctx.fetchPt(sp.lat, sp.lon); }
    catch (e) { if (attempt === 1) throw e; await sleep(2000); }
  }
}

const errors = [];
const results = {};
let next = 0;
async function worker() {
  while (next < SPOTS.length) {
    const sp = SPOTS[next++];
    try { results[sp.id] = await loadSpot(sp); }
    catch (e) { errors.push(`${sp.name}: ${e.message}`); }
  }
}
await Promise.all(Array.from({ length: 4 }, worker));

if (Object.keys(results).length < SPOTS.length / 2) {
  console.error('Too few spots loaded; not overwriting output.', errors);
  process.exit(1);
}

ctx.__results = results; ctx.__days = days; ctx.__skill = SKILL;
const out = vm.runInContext(`(() => {
  Object.assign(rawData, __results);
  prefs.skill = __skill;
  const rank = SKILL_RANK[__skill] ?? 1;
  const spots = SPOTS.map(sp => {
    const sd = rawData[sp.id];
    const rec = {
      id: sp.id, name: sp.name, area: sp.area, water: sp.water, skill: sp.skill, drive: sp.drive,
      eligible: (SKILL_RANK[sp.skill] ?? 0) <= rank,
      unconfirmed: /^UNCONFIRMED/.test(sp.desc || ''),
      vc: sp.vc, vt: sp.vt, adj: sp.adj, adjDir: sp.adjDir ?? null, adjDirTol: sp.adjDirTol ?? null, dirAdj: sp.dirAdj || null,
      warnings: sp.warnings || [],
      days: [], weekendHours: {}
    };
    if (!sd) { rec.error = 'no forecast data'; return rec; }
    if (!rec.eligible) return rec;            // keep the file small: advanced spots listed without forecasts
    __days.forEach(d => {
      if (!(d.weekend || d.i === 0)) return;  // the weekly email only needs today + weekend days
      const sum = daySum(sd, d.i);
      if (!sum) { rec.days.push({ date: d.date, st: 'no-data' }); return; }
      const rv = rateCell(sp, sum, __skill);
      rec.days.push({
        date: d.date, st: rv.st, kn: rv.adj, range: [rv.lo, rv.hi], mean: rv.mean, rawKn: rv.raw,
        gust: rv.gust, dir: rv.dir, dirDeg: rv.dirDeg, adjApplied: rv.appliedAdj, peak: hourLabel(sum.hour),
        uncertain: rv.uncertain, spread: rv.spread, models: sum.models.map(mlabel), reason: rv.reason
      });
      {
        const det = getHourlyDetail(sp, d.i);
        rec.weekendHours[d.date] = det.hours.map(h => ({ t: h.label, kn: h.adj, dirDeg: h.dirDeg, st: h.st }));
      }
    });
    return rec;
  });
  return {
    generatedAt: new Date().toISOString(), sydneyToday: __days[0].date, skill: __skill,
    ratingRanges: RANGES[__skill], statusBasis: FORECAST_CONFIG.statusBasis, uncertainKn: FORECAST_CONFIG.uncertainKn,
    models: FORECAST_CONFIG.models.map(mlabel),
    notes: 'Per-spot days[] hold today and weekend days only (match by date); eligible spots only. kn = adjusted wind (model mean of 9am-7pm peaks, plus the spot adj/dirAdj); range = min-max across models, adjusted; gust = mean of model peak gusts; weekendHours only for weekend days and today.',
    days: __days, spots
  };
})()`, ctx);
out.errors = errors;

fs.writeFileSync(OUT_PATH, JSON.stringify(out));  // compact: the email task reads this over web_fetch
console.log(`Wrote ${OUT_PATH}: ${out.spots.length} spots, ${errors.length} fetch errors`);
if (errors.length) console.warn(errors);
