// API functions for the dashboard
// All data fetching and AI functions

import { scoreTone } from './sentiment.js';
import { severityFromTone } from './metrics.js';

// Where the backend lives.
// Local dev: this is empty, so calls go to /api/... and the Vite proxy
//   (vite.config.js) forwards them to localhost:3001.
// On Vercel: we set VITE_API_BASE_URL to the dev tunnel URL so the deployed
//   site knows where the backend actually is. (trailing slash is stripped so
//   we don't end up with a double // in the URL)
const API_BASE = (import.meta.env.VITE_API_BASE_URL || "").replace(/\/$/, "");

// Dev tunnels (devtunnels.ms) show a warning page on the first request unless
// we send this header, so we add it to every call that hits our backend.
const TUNNEL_HEADERS = { "X-Tunnel-Skip-AntiPhishing-Page": "true" };

// Generic function to call AI.
// The API key is NOT here anymore — it lives on the backend proxy (server.js).
// We just send the prompt to our own /api/ai endpoint, which adds the key server-side.
export async function callAI(prompt) {
  try {
    const response = await fetch(API_BASE + "/api/ai", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...TUNNEL_HEADERS
      },
      body: JSON.stringify({ prompt })
    });

    const data = await response.json();

    if (!response.ok) {
      console.log("AI API error:", data.error);
      return "Error: " + (data.error || ("AI API returned " + response.status));
    }

    return data.content || "No response from AI";
  } catch (err) {
    console.log("AI Error:", err);
    return "Error: Could not connect to AI. Is the backend server running? " + err.message;
  }
}

// Get index data via our backend proxy (server.js -> Yahoo Finance).
// We can't call the market source directly from the browser: Stooq added a JS
// anti-bot challenge and sends no CORS header, and Yahoo also sends no CORS header.
// The backend fetches it server-side and returns clean JSON to us.
// `symbol` is a Yahoo index symbol, e.g. ^GSPC, ^FTSE, ^N225, ^GDAXI, ^HSI.
export async function getIndexData(symbol) {
  try {
    const response = await fetch(API_BASE + "/api/markets?symbol=" + encodeURIComponent(symbol), {
      headers: TUNNEL_HEADERS
    });
    const json = await response.json();
    if (!response.ok) {
      console.log("Market data error for " + symbol + ":", json.error);
      return [];
    }
    return (json.data || []).slice(-36);
  } catch (err) {
    console.log("Error fetching " + symbol + ":", err);
    return [];
  }
}

// Get events from GDELT
export async function getEvents() {
  try {
    const queries = [
      { search: 'geopolitical+crisis+OR+conflict+OR+sanctions', category: 'Military' },
      { search: 'tariffs+OR+trade+war+OR+economic+sanctions', category: 'Economic' },
      { search: 'election+OR+political+crisis+OR+coup', category: 'Political' }
    ];

    const allEvents = [];

    for (let i = 0; i < queries.length; i++) {
      const q = queries[i];
      const url = "https://api.gdeltproject.org/api/v2/doc/doc?query=" + q.search +
                  "&mode=ArtList&maxrecords=10&format=json&sort=DateDesc&timespan=1month";

      const response = await fetch(url);
      const data = await response.json();

      if (data.articles) {
        for (let j = 0; j < data.articles.length; j++) {
          const article = data.articles[j];

          let dateStr = '';
          if (article.seendate) {
            dateStr = article.seendate.substring(0, 4) + '-' +
                      article.seendate.substring(4, 6) + '-' +
                      article.seendate.substring(6, 8);
          }

          // GDELT ArtList has no per-article tone, so we derive it from the
          // headline with a lexicon sentiment scorer (see sentiment.js), and
          // map that tone to a severity (see metrics.js). Both now vary per event.
          const title = article.title || '';
          const tone = scoreTone(title);
          const severity = severityFromTone(tone);

          const region = findRegion(title);

          allEvents.push({
            id: q.category + '-' + j + '-' + i,
            date: dateStr,
            title: article.title || 'No title',
            url: article.url,
            source: article.domain,
            type: q.category,
            region: region,
            severity: severity,
            tone: tone,
            country: article.sourcecountry,
            language: article.language
          });
        }
      }
    }
    return allEvents;
  } catch (err) {
    console.log("Error fetching events:", err);
    return [];
  }
}

function findRegion(text) {
  const t = text.toLowerCase();
  if (t.indexOf('ukraine') !== -1 || t.indexOf('russia') !== -1 ||
      t.indexOf('europe') !== -1 || t.indexOf('nato') !== -1 ||
      t.indexOf('germany') !== -1 || t.indexOf('france') !== -1) {
    return 'Europe';
  }
  if (t.indexOf('israel') !== -1 || t.indexOf('iran') !== -1 ||
      t.indexOf('gaza') !== -1 || t.indexOf('saudi') !== -1) {
    return 'Middle East';
  }
  if (t.indexOf('china') !== -1 || t.indexOf('japan') !== -1 ||
      t.indexOf('korea') !== -1 || t.indexOf('taiwan') !== -1 ||
      t.indexOf('india') !== -1) {
    return 'Asia';
  }
  if (t.indexOf('usa') !== -1 || t.indexOf('america') !== -1 ||
      t.indexOf('mexico') !== -1 || t.indexOf('canada') !== -1) {
    return 'Americas';
  }
  if (t.indexOf('africa') !== -1 || t.indexOf('nigeria') !== -1 ||
      t.indexOf('egypt') !== -1) {
    return 'Africa';
  }
  return 'Global';
}

// Get FX data from Frankfurter
export async function getFxData() {
  try {
    const response = await fetch('https://api.frankfurter.app/2024-01-01..?from=USD&to=JPY');
    const data = await response.json();
    const result = [];

    if (data.rates) {
      const dates = Object.keys(data.rates);
      for (let i = 0; i < dates.length; i++) {
        result.push({
          date: dates[i],
          USDJPY: data.rates[dates[i]].JPY
        });
      }
    }
    return result.slice(-180);
  } catch (err) {
    console.log("Error fetching FX:", err);
    return [];
  }
}
