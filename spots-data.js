// Shared spot data — single source of truth for index.html and wind-windows.html
// Edit here; both pages will pick up changes automatically.

// Forecast model settings (used by index.html).
//   models      : Open-Meteo model ids combined into the ensemble (min / max / mean).
//   baseline    : always fetched and shown for reference, but NOT included in the ensemble
//                 (best_match is itself a blend of the others for Sydney, so it would double-count).
//   statusBasis : which number drives Go / Marginal / No-go: 'mean' | 'min' | 'max' | 'baseline'.
//   uncertainKn : a day is flagged "uncertain" when max - min of the model peaks exceeds this.
const FORECAST_CONFIG = {
  models: ['ecmwf_ifs025', 'gfs_seamless', 'icon_seamless', 'bom_access_global'],
  baseline: 'best_match',
  statusBasis: 'mean',
  uncertainKn: 5,
};

// Per-spot, per-direction speed adjustment (optional): dirAdj:{ NE:-3, E:-2 }
//   Keys are 45-degree compass bands (N NE E SE S SW W NW) of the forecast wind direction.
//   When the wind falls in a listed band, that value REPLACES the flat `adj` for that day/hour.
//   Unlisted bands fall back to `adj` (and the adjDir boost zone, if set).
//   calibrate.html computes suggested values from your logged sessions (needs >=3 sessions per spot).

const SPOTS = [
  { id:'mid-creek', name:'Middle Creek', area:'north', water:'flat', skill:'beginner',     lat:-33.726, lon:151.282, adj:0, dirAdj:{ /* calibrated 2026-11-22 (10 sessions, 6 NE): model-mean bias ~0 kt, no NE reduction needed; re-check at ~15 NE sessions */ }, vc:56,  vt:45, drive:'25 min',
    desc:'Western shore of Narrabeen Lagoon — the most popular lagoon launch. Wind blows cleanly east across the lagoon giving flat, consistent water. When NE is strong and Balmoral chops up, the enclosed water here can be worth the extra drive.',
    warnings:['Shallow near shore — watch foil on launch and landing','Gusty near the treeline on the western shore in light winds'],
    parking:{ type:'paid', notes:'Paid ~$6/hr off Wakehurst Pkwy. Free street options near Jamieson Park ~200m south.' },
    notes:'Narrabeen Lagoon W shore. Very flat. NNE–E winds.',
    webcam:'https://www.youtube.com/watch?v=sUnDM6yovoc' },
  { id:'bilarong',  name:'Bilarong',     area:'north', water:'flat', skill:'beginner',     lat:-33.718, lon:151.284, adj:0, vc:225, vt:90, drive:'25 min',
    desc:'North shore of Narrabeen Lagoon, facing SSW. The right lagoon choice for SW sessions — wind blows cleanly across toward the southern shore. Also works in S and SE. Can be gusty in strong SW as wind descends from the hills to the north.',
    warnings:['Gusty in strong SW — wind channels down from the northern ridgeline','Shallow near shore on launch and landing'],
    parking:{ type:'free', notes:'Free car park at the reserve. No time limits during the day. Quiet on weekdays.' },
    notes:'Narrabeen Lagoon N shore. W through SE winds.',
    webcam:'https://www.youtube.com/watch?v=sUnDM6yovoc' },
  { id:'kyeemagh',  name:'Kyeemagh',     area:'south', water:'flat', skill:'beginner', lat:-33.929, lon:151.170, adj:3,  adjDir:45, adjDirTol:45, vc:105, vt:90, drive:'20 min',
    desc:'Works in NE (the ideal direction), E, SE and S. Large boat ramp reserve on Botany Bay with a big grassy rigging area and clean sandy beach. Airport runway boosts NE/E wind by roughly 3–5 kn (boost set to +3). Shallow water 50m off shore makes standing resets easy. Uncrowded and well-facilitated.',
    warnings:['⚠️ Do NOT go within 48hrs of heavy rain — Cook’s River E. coli spikes','Oyster shells and sea urchins on rocks at low tide — wear booties','Stingrays in shallows — shuffle feet on launch and land','Boat ramp busy weekend mornings — launch before 8am or mid-afternoon','Airport proximity — kites banned, wings tolerated but be sensible'],
    parking:{ type:'free', notes:'Large free car park at the reserve (80 Mutch Ave). Rarely full.' },
    notes:'NE ideal; also E, SE, S. Airport runway boosts NE/E by ~3–5 kn (+3 applied).' },
  { id:'brighton',   name:'Brighton LS',  area:'south', water:'flat', skill:'beginner', lat:-33.955, lon:151.155, adj:0,    vc:157, vt:45, drive:'30 min',
    desc:'Brighton Le Sands / Dolls Point on the northern shore of Botany Bay. Flat, shallow water with a long sandy foreshore. Best in SE and moderate S. A lesser-known option with easy parking. Airport exclusion zone applies north of President Avenue.',
    warnings:['Stay south of President Ave — airport exclusion zone applies north of this line','Shallow — watch foil in choppy conditions'],
    parking:{ type:'free', notes:'Free 3hr parking at the Boulevarde car park (230 spaces) and free street parking along The Grand Parade. Generally straightforward.' },
    notes:'Brighton Le Sands / Dolls Point. SE and moderate S. Stay south of President Ave (airport zone).' },
  { id:'clontarf',  name:'Clontarf',     area:'north', water:'flat', skill:'intermediate',     lat:-33.812, lon:151.255, adj:0, vc:135, vt:50, drive:'5 min',
    desc:'Sheltered Middle Harbour inlet. SE makes for easy, low-pressure sessions with no open-water drift risk. Best for a quick session when SE is light to moderate — upgrade to Kyeemagh for a solid SE day.',
    warnings:['Harbour kitesurfing is banned — wingfoiling only here','Ferry traffic in Middle Harbour — stay alert to vessel movements','Shallow reef and kelp in areas of brown water','N wind is cross-shore with offshore component — not suitable'],
    parking:{ type:'free', notes:'Free street parking on Holmes Ave, Monash Crescent and Allenby St. Can fill summer weekends — arrive early.' },
    notes:'Sheltered Middle Harbour inlet. Quick SE spot.' },
  { id:'balmoral',  name:'Balmoral',     area:'north', water:'flat', skill:'intermediate', lat:-33.830, lon:151.249, adj:0, vc:45,  vt:45, drive:'10 min',
    desc:'Side-shore NE seabreeze with flat harbour water. Works well up to ~20 kn; above that, harbour chop builds quickly and Middle Creek becomes the better call. Launch from the eastern end of the beach, clear of the swimming enclosure.',
    warnings:['Stay seaward of the yellow swimming buoys','Middle Head rocks to the NE — do not drift in offshore conditions','W/SW/NW winds are offshore from the hill behind the beach — do not launch','Shallow near shore at low tide — watch foil','Very busy summer weekend afternoons'],
    parking:{ type:'paid', notes:'Metered — up to $40/day peak (Oct–Apr), $35/day off-peak. Free street parking ~300m walk. Go early or take the bus.' },
    notes:'NE seabreeze spot. Chop builds above ~20 kn.' },
  { id:'sandy-point', name:'Sandy Point',   area:'north', water:'flat', skill:'intermediate', lat:-33.598, lon:151.311, adj:0, vc:247, vt:60, drive:'45 min',
    desc:'Western Pittwater foreshore at the southern end of Palm Beach. W and SW blow onshore across the full width of Pittwater giving flat, protected water. Launch from the boat ramp off Iluka Street. Confirmed used by windsurfers and wingers. Expect gusty, variable conditions.',
    warnings:['Gusty and variable — frustrating lulls and surges rather than clean wind','Shallow reef in brown water areas — stay in the middle and tack out to open water','Ferries and boat traffic throughout Pittwater — stay alert','Low tide exposes shallow areas near shore — watch foil on launch and land'],
    parking:{ type:'free', notes:'Free street parking on Iluka Rd. Limited spaces — arrive early on weekends.' },
    notes:'Pittwater W shore. W and SW onshore. Boat ramp off Iluka St.' },
  { id:'manly-cove',  name:'Manly Cove',   area:'north', water:'flat', skill:'intermediate', lat:-33.798, lon:151.284, adj:0, vc:202, vt:45, drive:'20 min',
    desc:'Harbour cove on the western (Manly Wharf) side of the Manly peninsula. S and SSW blow onshore across the open harbour giving flat, contained water. Manly Sailing operates here — an active wind sports location. Wingfoiling only; kites are banned throughout Sydney Harbour.',
    warnings:['Kites banned in Sydney Harbour — wingfoiling only','Active ferry traffic at Manly Wharf — stay clear of the ferry lane','Harbour boat traffic throughout — high awareness required','NE is offshore from this cove — do not launch in NE'],
    parking:{ type:'paid', notes:'Pay and display on Manly Wharf / East Esplanade. Can be tight on weekends — go early.' },
    notes:'Manly Cove harbour beach. S and SSW onshore. Wingfoiling only — kites banned in Sydney Harbour.' },
  { id:'kurnell',   name:'Kurnell',      area:'south', water:'flat', skill:'advanced',     lat:-34.004, lon:151.215, adj:0,  vc:22,  vt:60, drive:'30 min',
    desc:'The windiest spot in Sydney — flat exposed peninsula with no terrain to block wind. N and NE consistently run 3–4 kn stronger here than anywhere else in Botany Bay. The most reliable northerly option in Sydney. Long drive but unique, powerful conditions.',
    warnings:['⚠️ NEVER launch in a southerly — offshore wind blows directly toward Sydney Airport runways','NW wind is possible but gusty and unpredictable off the flat terrain','Advanced only — stronger and gustier than forecast; assess carefully before committing'],
    parking:{ type:'paid', notes:'$8/day national park entry fee, pay and display. Free parking on Polo St ~500m walk.' },
    notes:'Windiest Sydney spot. N and NE are best — peninsula accelerates wind. NW possible but gusty. ⚠️ NEVER in southerly — offshore wind toward Sydney Airport runways.' },
  { id:'rose-bay',   name:'Rose Bay',     area:'south', water:'flat', skill:'intermediate', lat:-33.869, lon:151.270, adj:0,    vc:337, vt:68, drive:'22 min',
    desc:'North-facing harbour bay off Lyne Park / Woollahra Sailing Club, between Point Piper and Vaucluse. The bay opens to the north so the sailable window is the northerly arc — NW/WNW is cleanest for advanced sailors, and the summer NE seabreeze (15–25 kn) is the workhorse wind. Broad open water but gusty, with seaplanes, ferries and moorings to watch. In a NW, launch from the north end of the beach or the boat ramps east of the sailing club.',
    warnings:['Active seaplane and ferry lanes — stay alert at all times','Moorings throughout — watch for submerged lines','Gusty — wind cleans up further out from the bay but stays patchy','Stingrays in the shallows — shuffle feet on launch and land'],
    parking:{ type:'paid', notes:'Metered on New South Head Rd. Lyne Park has 2hr free. Tight on weekends — arrive early.' },
    notes:'North-facing harbour bay (Lyne Park / Woollahra SC). Sailable window NW through N to NE. NW/WNW cleanest; NE summer seabreeze is the workhorse. Gusty; seaplanes, ferries and moorings.' },
  { id:'manly',      name:'Shelly Beach',        area:'north', water:'flat', skill:'advanced', lat:-33.800, lon:151.291, adj:0,   vc:22,  vt:45, drive:'20 min',
    desc:'Shelly Beach / Cabbage Tree Bay — a north-facing sheltered cove at the south end of the Manly headland. N and NE are cross-onshore over the headland. Protected from swell by the outer reef. Small cove so the run is short, but flat water when conditions align.',
    warnings:['Wingfoiling only — kite restrictions apply in this area','Cabbage Tree Bay is an aquatic reserve — be mindful of divers and snorkellers at all times','Can be gusty and patchy as wind breaks over the headland','Small cove — watch the southern reef on the far side of the bay'],
    parking:{ type:'paid', notes:'Pay and display during daylight hours. Parking is very difficult — go early or walk from Manly (15 min). Free after 7pm, no overnight.' },
    notes:'Shelly Beach / Cabbage Tree Bay. NE cross-onshore over the headland. Sheltered cove — can be gusty off the headland. Not a kite spot.' },
  { id:'fishermans',   name:'Fishermans Beach', area:'north', water:'wave', skill:'advanced', lat:-33.735, lon:151.301, adj:0,  vc:45,  vt:45, drive:'20 min',
    desc:'North face of Long Reef headland, off Anzac Avenue in Collaroy. NE wind blows cross-onshore over the headland onto reef ramps that produce good jumps and short rides. The go-to northern beaches wave spot for NE days.',
    warnings:['Reef directly in front of the car park at low tide — booties essential','Gets crowded on weekends — reef plus crowds demands awareness of others','Assess swell size before launching — bigger days are advanced only'],
    parking:{ type:'paid', notes:'Paid car park off Anzac Ave (coin and card, patrolled). Free street parking on Anzac Ave side streets.' },
    notes:'North face of Long Reef headland, off Anzac Ave Collaroy. NE wind. Reef ramps and jumps. Intermediate/advanced.' },
  { id:'long-reef',    name:'Long Reef Beach',  area:'north', water:'wave', skill:'advanced', lat:-33.742, lon:151.297, adj:0,  vc:135, vt:45, drive:'20 min',
    desc:'South face of Long Reef headland, accessed via the Greenlink walking track. SE wind and swell produce excellent reef breaks: ButterBox works in NE and SE, Little Makaha gives a clean right in S wind. A step up from Fishermans in commitment. Advanced only.',
    warnings:['Walk-in required via Greenlink track — carry all gear from the car park','Reef throughout — booties essential','Advanced only — assess swell carefully before committing','Can be offshore in W/SW — check wind direction carefully'],
    parking:{ type:'paid', notes:'Same car park area as Fishermans Beach — paid off Anzac Ave, free on side streets.' },
    notes:'South face of Long Reef headland. SE wind. Reef breaks ButterBox and Little Makaha. Advanced.' },
  { id:'station-beach', name:'Station Beach', area:'north', water:'flat', skill:'intermediate', lat:-33.593, lon:151.325, adj:0, vc:45, vt:90, drive:'45 min',
    desc:'UNCONFIRMED — not yet sailed, logged from online research only. South section of Station Beach, Governor Phillip Park, Palm Beach, right next to Palm Beach Golf Course. Access via end of Beach Rd or Governor Phillip Park. Western/Pittwater-facing shore, near the base of Barrenjoey headland. General Palm Beach Pittwater-side guidance: NE gives excellent flat water; SW also works but tends to be frustratingly gusty on a short board. There is an active seaplane runway on Pittwater nearby — confirm the flight path before rigging.',
    warnings:['⚠️ Not yet verified in person — treat wind window, hazards and access as provisional','Active seaplane runway on Pittwater nearby — confirm flight path, stay clear','Not patrolled by lifeguards','Boat traffic and the Boathouse jetty divide the beach — check clearance'],
    parking:{ type:'unknown', notes:'UNCONFIRMED — no parking cost/capacity found online for the Governor Phillip Park car park (separate from the metered Pittwater Park carpark near the wharf). Palm Beach generally gets very tight on weekends/holidays; council overflow option is Careel Bay park-and-ride + 199 bus. Check on-site or ask locally before relying on it.' },
    notes:'UNCONFIRMED spot — research only, not yet sailed. Station Beach / Governor Phillip Park, next to Palm Beach Golf Course. NE best, SW gusty alt. Parking TBC — ask locals or scope out in person.' },
];

