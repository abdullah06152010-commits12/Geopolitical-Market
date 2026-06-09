// Composite risk metrics for the dashboard.
//
// IMPORTANT — these are HEURISTIC indices, not validated financial models.
// Previously the coefficients (e.g. `avgSev*7 + avgTone*2`) were undocumented
// "magic numbers" tuned to land in 0–100. Here every weight and reference value
// is named and explained, and each index is normalised to 0–100 BY CONSTRUCTION:
// each sub-component is first mapped to 0–100, then combined with weights that
// sum to 1. So the output is bounded and explainable, not arbitrary.

// Event severity is rated on a 1–10 scale.
export const SEVERITY_MAX = 10;

// Tone (from sentiment.js) runs ~ -10..+10. We treat |tone| as "emotional
// intensity"; TONE_INTENSITY_REF is the |tone| considered "maximally intense".
export const TONE_INTENSITY_REF = 6;

// Tension Index = weighted blend of average severity and average tone intensity
// across recent events. Weights are an explicit editorial choice and sum to 1.
export const TENSION_WEIGHTS = { severity: 0.65, toneIntensity: 0.35 };
export const TENSION_WINDOW_DAYS = 30; // only events from the last 30 days count

// Regional risk = blend of average severity ("how bad") and relative volume
// ("how much is happening here vs the busiest region"). Weights sum to 1.
export const REGION_WEIGHTS = { severity: 0.6, volume: 0.4 };

// Volatility index: a month whose average absolute daily FX move reaches
// VOL_REF_PCT (%) is treated as 100 ("high volatility").
export const VOL_REF_PCT = 1.2;

const REGIONS = ['Middle East', 'Europe', 'Asia', 'Americas', 'Africa', 'Global'];
const clamp = (x, lo = 0, hi = 100) => Math.max(lo, Math.min(hi, x));

// Map a tone score to an event severity (1–10). More intense tone => more severe.
export function severityFromTone(tone) {
  const intensity = Math.min(Math.abs(tone || 0), TONE_INTENSITY_REF) / TONE_INTENSITY_REF; // 0..1
  return Math.round(3 + intensity * 7); // 3..10 band
}

// Tension Index (0–100): weighted average of two normalised sub-indices.
export function computeTensionIndex(events) {
  if (!events || events.length === 0) return 50; // neutral when there's no data
  const now = Date.now();
  let sumSev = 0;
  let sumTone = 0;
  let n = 0;
  for (const e of events) {
    const ageDays = (now - new Date(e.date).getTime()) / 86400000;
    if (ageDays >= 0 && ageDays < TENSION_WINDOW_DAYS) {
      sumSev += e.severity || 0;
      sumTone += Math.abs(e.tone || 0);
      n++;
    }
  }
  if (n === 0) return 50;
  const sevComponent = clamp((sumSev / n / SEVERITY_MAX) * 100);          // 0..100
  const toneComponent = clamp((sumTone / n / TONE_INTENSITY_REF) * 100);  // 0..100
  return Math.round(
    clamp(TENSION_WEIGHTS.severity * sevComponent + TENSION_WEIGHTS.toneIntensity * toneComponent)
  );
}

// Regional risk (0–100 per region) + a colour band for the UI.
export function computeRegionRisk(events) {
  const safeEvents = events || [];
  const agg = REGIONS.map((region) => {
    let sumSev = 0;
    let count = 0;
    for (const e of safeEvents) {
      if (e.region === region) { sumSev += e.severity || 0; count++; }
    }
    return { region, count, avgSev: count ? sumSev / count : 0 };
  });
  // Busiest region defines the top of the volume scale (relative exposure).
  const maxCount = Math.max(1, ...agg.map((a) => a.count));

  const result = agg.map((a) => {
    const sevComponent = clamp((a.avgSev / SEVERITY_MAX) * 100);  // 0..100
    const volComponent = clamp((a.count / maxCount) * 100);       // 0..100 (relative)
    const risk = Math.round(
      clamp(REGION_WEIGHTS.severity * sevComponent + REGION_WEIGHTS.volume * volComponent)
    );
    let color = '#22c55e';
    if (risk > 75) color = '#ef4444';
    else if (risk > 50) color = '#f59e0b';
    else if (risk > 25) color = '#eab308';
    return { region: a.region, risk, events: a.count, color };
  });
  result.sort((a, b) => b.risk - a.risk);
  return result;
}

// Volatility trend (0–100 per month) from FX daily moves, vs a documented reference.
export function computeVolatilityTrend(fxData) {
  if (!fxData || fxData.length === 0) return [];
  const monthly = {};
  for (let i = 1; i < fxData.length; i++) {
    const month = fxData[i].date.substring(0, 7);
    if (!monthly[month]) monthly[month] = [];
    const movePct = Math.abs((fxData[i].USDJPY - fxData[i - 1].USDJPY) / fxData[i - 1].USDJPY * 100);
    monthly[month].push(movePct);
  }
  return Object.keys(monthly).map((m) => {
    const vals = monthly[m];
    const avg = vals.reduce((s, v) => s + v, 0) / vals.length; // avg abs daily % move
    const value = Math.round(clamp((avg / VOL_REF_PCT) * 100)); // 0..100 vs reference
    return { month: m.substring(2), value };
  });
}
