// Lexicon-based sentiment ("tone") scorer for news headlines.
//
// WHY THIS EXISTS:
// The GDELT 2.0 DOC API (mode=ArtList) does NOT return a per-article tone field
// (it returns title, seendate, domain, language, sourcecountry, url). The old code
// read `article.tone`, which was always undefined → tone was always 0 → severity
// collapsed to a constant. We instead compute a real tone from the headline text
// using a small AFINN-style lexicon focused on geopolitical & financial vocabulary.
//
// This is a standard lexicon-based sentiment technique. It is transparent and
// reproducible (the word weights are listed below), not a black box.

// Word -> valence. Negative = conflict/risk language, positive = stability/relief.
// Values roughly -5 (most negative) .. +5 (most positive), AFINN style.
const LEXICON = {
  // --- conflict / military ---
  war: -4, warfare: -4, conflict: -3, attack: -4, attacks: -4, strike: -3, strikes: -3,
  airstrike: -4, shelling: -4, bombing: -4, bomb: -4, missile: -3, missiles: -3, drone: -2,
  invasion: -4, invade: -4, invaded: -4, offensive: -2, assault: -4, raid: -3, ambush: -4,
  killed: -5, killing: -5, kills: -4, dead: -4, death: -4, deaths: -4, casualty: -4,
  casualties: -4, wounded: -3, fatalities: -4, bloodshed: -5, massacre: -5, slaughter: -5,
  atrocity: -5, genocide: -5, terror: -4, terrorist: -5, terrorism: -5, militant: -3,
  militants: -3, insurgent: -3, rebels: -2, gunfire: -4, shooting: -4, deadly: -4, fatal: -4,
  hostage: -4, ceasefire: 3, truce: 3, occupation: -3, mobilize: -2, mobilization: -2,
  retaliation: -3, retaliate: -3, aggression: -3, standoff: -3, ultimatum: -3, warzone: -4,
  // --- diplomacy / economy negative ---
  crisis: -4, sanction: -2, sanctions: -2, tariff: -2, tariffs: -2, embargo: -3, blockade: -3,
  threat: -3, threaten: -3, threatens: -3, nuclear: -3, coup: -4, unrest: -3, protest: -2,
  protests: -2, riot: -3, riots: -3, violence: -4, violent: -4, dispute: -2, tension: -2,
  tensions: -2, escalate: -3, escalation: -3, clash: -3, clashes: -3, condemn: -2,
  condemns: -2, condemned: -2, boycott: -2, ban: -2, banned: -2, warning: -2, warns: -2,
  fear: -3, fears: -3, recession: -4, crash: -4, collapse: -4, plunge: -3, slump: -3,
  default: -3, inflation: -2, layoffs: -3, downturn: -3, turmoil: -3, instability: -3,
  // --- humanitarian / disaster ---
  refugee: -2, refugees: -2, famine: -4, drought: -3, disaster: -4, emergency: -3,
  evacuate: -3, evacuation: -3, persecution: -4, oppression: -4, sabotage: -3,
  cyberattack: -3, breach: -2, seized: -2, arrested: -2, detained: -2, jailed: -2,
  // --- positive: stability / cooperation / growth ---
  peace: 4, agreement: 2, deal: 2, accord: 3, treaty: 3, diplomacy: 3, diplomatic: 2,
  cooperation: 2, alliance: 2, partnership: 2, negotiation: 2, negotiations: 2, talks: 1,
  summit: 1, support: 2, aid: 2, relief: 2, humanitarian: 1, rescue: 3, freed: 3, release: 1,
  recovery: 3, rebuild: 2, reconstruction: 2, reconciliation: 3, resolve: 2, resolution: 2,
  stability: 3, stable: 2, growth: 3, surge: 2, rally: 3, rebound: 3, gains: 2, gain: 2,
  boom: 3, boost: 2, breakthrough: 4, progress: 3, prosperity: 4, optimism: 3, hope: 2,
  win: 2, victory: 3, success: 3, surplus: 2, easing: 2, reform: 1, upgrade: 2, milestone: 2,
  historic: 1, pledge: 1, reopen: 2, celebrate: 3,
};

const NEGATORS = new Set(['not', 'no', 'never', 'without', 'denies', 'deny', 'denied']);

// Score a headline. Returns a tone roughly in [-10, +10] (GDELT-like scale),
// where negative = hostile/risk tone and positive = constructive/calming tone.
// Returns 0 when no sentiment-bearing words are present (genuinely neutral).
export function scoreTone(text) {
  if (!text) return 0;
  const tokens = String(text).toLowerCase().match(/[a-z']+/g) || [];
  let sum = 0;
  let matches = 0;
  for (let i = 0; i < tokens.length; i++) {
    let v = LEXICON[tokens[i]];
    if (v === undefined) continue;
    if (i > 0 && NEGATORS.has(tokens[i - 1])) v = -v * 0.5; // light negation handling
    sum += v;
    matches++;
  }
  if (matches === 0) return 0;
  const avg = sum / matches;            // average valence, ~ -5..+5
  const tone = avg * 1.8;               // spread toward a -10..+10 range
  return Math.max(-10, Math.min(10, Number(tone.toFixed(2))));
}
