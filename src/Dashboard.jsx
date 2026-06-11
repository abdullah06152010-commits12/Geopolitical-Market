// PULSE — Geopolitical Intelligence Terminal
// Final Year Project - Geopolitical Market Analysis with AI

import React, { useState, useEffect } from 'react';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  BarChart, Bar, Cell, Legend, AreaChart, Area,
} from 'recharts';

import { callAI, getIndexData, getEvents, getFxData } from './api.js';
import { computeTensionIndex, computeRegionRisk, computeVolatilityTrend } from './metrics.js';
import * as Icon from './ui/icons.jsx';
import { Markdown } from './ui/markdown.jsx';
import {
  cn, Card, StatCard, GaugeRing, Badge, SectionTitle, ChartCard, ChartTooltip,
  AnimatedNumber, SkeletonCard, Skeleton, Spinner, Sparkline,
} from './ui/kit.jsx';

const NAV = [
  { id: 'overview', label: 'Overview', icon: Icon.Overview },
  { id: 'news', label: 'News', icon: Icon.News },
  { id: 'markets', label: 'Markets', icon: Icon.Markets },
  { id: 'risk', label: 'Risk', icon: Icon.Risk },
  { id: 'ai-chat', label: 'AI Chat', icon: Icon.Chat, ai: true },
  { id: 'briefing', label: 'AI Briefing', icon: Icon.Briefing, ai: true },
];

const PAGE = {
  overview: { title: 'Market Overview', sub: 'Real-time geopolitical & market pulse' },
  news: { title: 'News Intelligence', sub: 'Live global news with AI analysis' },
  markets: { title: 'Global Markets', sub: 'Indices and FX performance' },
  risk: { title: 'Risk Assessment', sub: 'Regional exposure & data provenance' },
  'ai-chat': { title: 'AI Market Assistant', sub: 'Ask anything about the news or markets' },
  briefing: { title: 'AI Daily Briefing', sub: 'Bloomberg-style report, generated on demand' },
};

const GRID = 'rgba(255,255,255,0.05)';
const AXIS = '#5b6678';

export default function Dashboard() {
  const [activeTab, setActiveTab] = useState('overview');
  const [filterType, setFilterType] = useState('All');
  const [filterRegion, setFilterRegion] = useState('All');
  const [selectedEvent, setSelectedEvent] = useState(null);

  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [lastUpdate, setLastUpdate] = useState(null);

  const [sp500Data, setSp500Data] = useState([]);
  const [ftseData, setFtseData] = useState([]);
  const [nikkeiData, setNikkeiData] = useState([]);
  const [daxData, setDaxData] = useState([]);
  const [hangsengData, setHangsengData] = useState([]);
  const [events, setEvents] = useState([]);
  const [fxData, setFxData] = useState([]);

  const [aiAnalysis, setAiAnalysis] = useState('');
  const [aiAnalysisLoading, setAiAnalysisLoading] = useState(false);
  const [chatMessages, setChatMessages] = useState([]);
  const [chatInput, setChatInput] = useState('');
  const [chatLoading, setChatLoading] = useState(false);
  const [briefing, setBriefing] = useState('');
  const [briefingLoading, setBriefingLoading] = useState(false);
  const [sentiment, setSentiment] = useState(null);
  const [sentimentLoading, setSentimentLoading] = useState(false);

  async function analyseEvent(event) {
    setAiAnalysisLoading(true);
    setAiAnalysis('');
    const prompt = `You are a financial analyst. Analyse this geopolitical event and explain its market impact.

Event: ${event.title}
Date: ${event.date}
Type: ${event.type}
Region: ${event.region}
Tone Score: ${event.tone}
Severity: ${event.severity}/10
Source: ${event.source}

Please give a short analysis (max 200 words) covering:
1. What happened (1-2 sentences)
2. Likely market impact (which sectors win or lose)
3. Risk for investors
4. Similar past events for comparison

Use simple language. Be specific.`;
    const result = await callAI(prompt);
    setAiAnalysis(result);
    setAiAnalysisLoading(false);
  }

  async function sendChatMessage() {
    if (chatInput.trim() === '') return;
    const userMessage = chatInput;
    setChatInput('');
    setChatLoading(true);
    const newMessages = [...chatMessages, { role: 'user', text: userMessage }];
    setChatMessages(newMessages);

    let context = 'Current dashboard data:\n';
    context += `- Total news articles tracked: ${events.length}\n`;
    context += `- Tension Index: ${calculateTension()}/100\n`;
    if (sp500Data.length > 0) {
      const change = getSp500Change();
      context += `- S&P 500 3-year change: ${change ? change.toFixed(1) : 0}%\n`;
    }
    context += '\nRecent top news:\n';
    for (let i = 0; i < Math.min(5, events.length); i++) {
      context += `- ${events[i].date}: ${events[i].title} (${events[i].type}, severity ${events[i].severity})\n`;
    }

    const prompt = `You are a helpful financial assistant for a geopolitical market analysis dashboard.
Use the data below to answer the user question. Be concise (max 150 words).

${context}

User question: ${userMessage}

Answer:`;
    const result = await callAI(prompt);
    setChatMessages([...newMessages, { role: 'ai', text: result }]);
    setChatLoading(false);
  }

  async function classifySentiment(event) {
    setSentimentLoading(true);
    setSentiment(null);
    const prompt = `Analyse this geopolitical event and respond with ONLY a JSON object (no other text):

Event: ${event.title}
Type: ${event.type}
Tone: ${event.tone}

Respond with this exact format:
{
  "direction": "bullish" or "bearish" or "neutral",
  "sectors_up": ["sector1", "sector2"],
  "sectors_down": ["sector1", "sector2"],
  "risk_level": "low" or "medium" or "high",
  "reasoning": "one sentence explanation"
}`;
    const result = await callAI(prompt);
    try {
      const cleaned = result.replace(/```json/g, '').replace(/```/g, '').trim();
      setSentiment(JSON.parse(cleaned));
    } catch (err) {
      console.log('Could not parse sentiment:', err);
      setSentiment({ error: 'Could not analyse', raw: result });
    }
    setSentimentLoading(false);
  }

  async function generateBriefing() {
    setBriefingLoading(true);
    setBriefing('');
    let dataContext = 'GEOPOLITICAL MARKET DATA:\n\n';
    dataContext += `Tension Index: ${calculateTension()}/100\n`;
    dataContext += `Total news articles: ${events.length}\n\n`;
    dataContext += 'TOP 5 NEWS STORIES:\n';
    for (let i = 0; i < Math.min(5, events.length); i++) {
      dataContext += `${i + 1}. ${events[i].title} (${events[i].region}, ${events[i].type}, severity ${events[i].severity})\n`;
    }
    dataContext += '\nMARKET PERFORMANCE:\n';
    const indices = [
      { name: 'S&P 500', data: sp500Data },
      { name: 'FTSE 100', data: ftseData },
      { name: 'Nikkei', data: nikkeiData },
      { name: 'DAX', data: daxData },
      { name: 'Hang Seng', data: hangsengData },
    ];
    for (let i = 0; i < indices.length; i++) {
      if (indices[i].data.length > 1) {
        const first = indices[i].data[0].close;
        const last = indices[i].data[indices[i].data.length - 1].close;
        const change = ((last - first) / first * 100).toFixed(1);
        dataContext += `${indices[i].name}: ${last.toFixed(0)} (${change}% over 3yr)\n`;
      }
    }

    const prompt = `You are a senior market strategist. Generate a professional daily briefing in Bloomberg style.

${dataContext}

Write a briefing with these sections:
1. EXECUTIVE SUMMARY (2-3 sentences)
2. KEY EVENTS (top 3 events to watch)
3. MARKET IMPACT (which sectors are at risk)
4. INVESTOR RECOMMENDATIONS (3 bullet points)

Keep it under 300 words. Be specific and data-driven.`;
    const result = await callAI(prompt);
    setBriefing(result);
    setBriefingLoading(false);
  }

  async function loadData() {
    setLoading(true);
    setErrorMsg('');
    try {
      const sp = await getIndexData('^GSPC');   // S&P 500
      const ft = await getIndexData('^FTSE');   // FTSE 100
      const nk = await getIndexData('^N225');   // Nikkei 225
      const dx = await getIndexData('^GDAXI');  // DAX
      const hs = await getIndexData('^HSI');    // Hang Seng
      const ev = await getEvents();
      const fx = await getFxData();
      setSp500Data(sp);
      setFtseData(ft);
      setNikkeiData(nk);
      setDaxData(dx);
      setHangsengData(hs);
      setEvents(ev);
      setFxData(fx);
      setLastUpdate(new Date());
      if (ev.length > 0) setSelectedEvent(ev[0]);
    } catch (err) {
      setErrorMsg('Could not load data. Please check your internet.');
    }
    setLoading(false);
  }

  useEffect(() => { loadData(); }, []);
  useEffect(() => { setAiAnalysis(''); setSentiment(null); }, [selectedEvent]);

  function getMergedIndexData() {
    // Each index returns one point per month for the same 3-year window, all ending
    // "now". But Yahoo timestamps each market's monthly bar in its OWN timezone, so the
    // date strings don't match across exchanges (e.g. S&P 2023-07-01 vs FTSE 2023-06-30).
    // Matching on exact dates leaves most rows with a single defined series → invisible
    // lines. Instead we align by POSITION from the most recent bar, which is the same
    // calendar month for every index. Labels come from the S&P series.
    const series = {
      SP500: sp500Data, FTSE: ftseData, Nikkei: nikkeiData, DAX: daxData, HangSeng: hangsengData,
    };
    const present = Object.entries(series).filter(([, arr]) => arr.length > 0);
    if (present.length === 0) return [];

    const n = Math.min(...present.map(([, arr]) => arr.length));
    const tails = {};
    present.forEach(([key, arr]) => { tails[key] = arr.slice(arr.length - n); });
    const labelSrc = tails.SP500 || Object.values(tails)[0];

    const rows = [];
    for (let i = 0; i < n; i++) {
      const row = { date: labelSrc[i].date.substring(2, 7) }; // 'YY-MM'
      Object.keys(tails).forEach((key) => { row[key] = tails[key][i].close; });
      rows.push(row);
    }
    return rows;
  }

  function getFilteredEvents() {
    const filtered = events.filter((e) =>
      (filterType === 'All' || e.type === filterType) &&
      (filterRegion === 'All' || e.region === filterRegion)
    );
    filtered.sort((a, b) => new Date(b.date) - new Date(a.date));
    return filtered;
  }

  // Composite indices live in metrics.js with documented, normalised weights
  // (replacing the old undocumented magic-number formulas).
  function calculateTension() { return computeTensionIndex(events); }
  function getRegionRisk() { return computeRegionRisk(events); }
  function getTensionTrend() { return computeVolatilityTrend(fxData); }

  function getSp500Change() {
    if (sp500Data.length < 2) return null;
    return ((sp500Data[sp500Data.length - 1].close - sp500Data[0].close) / sp500Data[0].close) * 100;
  }

  function changeOf(data, key = 'close') {
    if (!data || data.length < 2 || !data[0][key]) return null;
    return ((data[data.length - 1][key] - data[0][key]) / data[0][key]) * 100;
  }

  const tension = calculateTension();
  const filteredEvents = getFilteredEvents();
  const regionRisk = getRegionRisk();
  const sp500Change = getSp500Change();
  const ftseChange = changeOf(ftseData);
  const fxChange = changeOf(fxData, 'USDJPY');
  const mergedData = getMergedIndexData();
  const tensionTrend = getTensionTrend();

  let tensionColor = '#22c55e';
  if (tension > 80) tensionColor = '#ef4444';
  else if (tension > 60) tensionColor = '#f59e0b';
  else if (tension > 40) tensionColor = '#eab308';
  const tensionLabel = tension >= 80 ? 'Critical' : tension >= 60 ? 'Elevated' : tension >= 40 ? 'Moderate' : 'Calm';

  const highSeverityCount = events.filter((e) => e.severity >= 8).length;
  const activeRegions = new Set(events.map((e) => e.region)).size;
  const page = PAGE[activeTab];
  const ready = !loading && !errorMsg && lastUpdate;

  // ---------- Sidebar nav item ----------
  const NavItem = ({ item, mobile }) => {
    const active = activeTab === item.id;
    const I = item.icon;
    return (
      <button
        onClick={() => setActiveTab(item.id)}
        className={cn(
          'group flex items-center gap-3 rounded-xl text-sm font-medium transition-all duration-200',
          mobile ? 'whitespace-nowrap px-3.5 py-2' : 'w-full px-3.5 py-2.5',
          active
            ? 'bg-white/[0.06] text-white shadow-[inset_0_0_0_1px_rgba(255,255,255,0.06)]'
            : 'text-slate-400 hover:bg-white/[0.03] hover:text-slate-200'
        )}
      >
        <span className={cn('transition-colors', active ? (item.ai ? 'text-violet-400' : 'text-brand-400') : 'text-slate-500 group-hover:text-slate-300')}>
          <I size={18} />
        </span>
        {item.label}
        {active && !mobile && <span className="ml-auto h-1.5 w-1.5 rounded-full" style={{ background: item.ai ? '#a78bfa' : '#818cf8' }} />}
      </button>
    );
  };

  return (
    <div className="min-h-screen">
      {/* ---------- Sidebar (desktop) ---------- */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-white/[0.06] bg-ink-950/70 px-3 py-5 backdrop-blur-xl lg:flex">
        <div className="flex items-center gap-2.5 px-2.5 pb-6">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-brand-500 to-violet-500 text-white shadow-glow">
            <Icon.Pulse size={20} />
          </div>
          <div>
            <div className="text-sm font-bold tracking-tight text-white">PULSE</div>
            <div className="text-[10px] uppercase tracking-[0.18em] text-slate-500">Intel Terminal</div>
          </div>
        </div>

        <nav className="flex flex-1 flex-col gap-1">
          <div className="px-2.5 pb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-600">Dashboard</div>
          {NAV.filter((n) => !n.ai).map((item) => <NavItem key={item.id} item={item} />)}
          <div className="px-2.5 pb-1 pt-4 text-[10px] font-semibold uppercase tracking-wider text-slate-600">Intelligence</div>
          {NAV.filter((n) => n.ai).map((item) => <NavItem key={item.id} item={item} />)}
        </nav>

        <div className="mt-4 rounded-xl border border-white/[0.06] bg-white/[0.02] p-3">
          <div className="mb-2 flex items-center gap-2 text-[11px] font-medium text-slate-300">
            <span className={cn('h-2 w-2 rounded-full', loading ? 'bg-amber-400 animate-pulse-soft' : errorMsg ? 'bg-rose-500' : 'bg-emerald-400 animate-pulse-soft')} />
            {loading ? 'Syncing data…' : errorMsg ? 'Connection error' : 'Systems online'}
          </div>
          <div className="space-y-0.5 text-[10px] text-slate-500">
            <div>GDELT · Stooq · Frankfurter</div>
            <div>OpenRouter AI engine</div>
          </div>
        </div>
      </aside>

      {/* ---------- Main column ---------- */}
      <div className="lg:pl-64">
        {/* Topbar */}
        <header className="sticky top-0 z-20 border-b border-white/[0.06] bg-ink-950/60 backdrop-blur-xl">
          <div className="mx-auto flex max-w-[1400px] items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
            <div className="flex items-center gap-3">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-brand-500 to-violet-500 text-white lg:hidden">
                <Icon.Pulse size={18} />
              </div>
              <div>
                <h1 className="text-[15px] font-semibold tracking-tight text-white sm:text-base">{page.title}</h1>
                <p className="hidden text-xs text-slate-500 sm:block">{page.sub}</p>
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              {ready && (
                <div
                  className="hidden items-center gap-2 rounded-full border px-3 py-1.5 sm:flex"
                  style={{ borderColor: `${tensionColor}40`, background: `${tensionColor}10` }}
                >
                  <span className="h-2 w-2 rounded-full animate-pulse-soft" style={{ background: tensionColor }} />
                  <span className="text-[11px] text-slate-400">Tension</span>
                  <span className="font-mono text-sm font-bold" style={{ color: tensionColor }}>{tension}</span>
                </div>
              )}
              {lastUpdate && (
                <div className="hidden items-center gap-1.5 text-[11px] text-slate-500 md:flex">
                  <Icon.Clock size={13} /> {lastUpdate.toLocaleTimeString()}
                </div>
              )}
              <button
                onClick={loadData}
                disabled={loading}
                className="inline-flex items-center gap-2 rounded-lg border border-white/[0.08] bg-white/[0.04] px-3 py-2 text-sm font-medium text-slate-200 transition-colors hover:bg-white/[0.08] disabled:opacity-50"
              >
                <span className={loading ? 'animate-spin' : ''}><Icon.Refresh size={15} /></span>
                <span className="hidden sm:inline">{loading ? 'Loading' : 'Refresh'}</span>
              </button>
            </div>
          </div>

          {/* Mobile nav */}
          <div className="flex gap-1 overflow-x-auto border-t border-white/[0.06] px-3 py-2 lg:hidden">
            {NAV.map((item) => <NavItem key={item.id} item={item} mobile />)}
          </div>
        </header>

        <main className="mx-auto max-w-[1400px] px-4 py-6 sm:px-6 lg:px-8">
          {/* Loading skeleton */}
          {loading && !lastUpdate && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {[0, 1, 2, 3].map((i) => <SkeletonCard key={i} />)}
              </div>
              <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
                <Card className="p-5"><Skeleton className="mx-auto h-44 w-44 rounded-full" /></Card>
                <Card className="p-5 lg:col-span-2"><Skeleton className="h-56 w-full" /></Card>
              </div>
            </div>
          )}

          {/* Error */}
          {errorMsg && !loading && (
            <div className="mx-auto max-w-lg pt-16">
              <Card className="p-8 text-center">
                <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-500/10 text-rose-400">
                  <Icon.Alert size={26} />
                </div>
                <h3 className="text-base font-semibold text-white">Couldn’t load data</h3>
                <p className="mx-auto mt-1.5 max-w-xs text-sm text-slate-400">{errorMsg}</p>
                <button onClick={loadData} className="mt-5 inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-brand-500 to-violet-500 px-4 py-2 text-sm font-medium text-white">
                  <Icon.Refresh size={15} /> Try again
                </button>
              </Card>
            </div>
          )}

          {ready && (
            <div key={activeTab} className="animate-fade-in">

              {/* ============ OVERVIEW ============ */}
              {activeTab === 'overview' && (
                <div className="space-y-5">
                  {/* AI briefing banner */}
                  <Card className="relative overflow-hidden p-5">
                    <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-violet-500/10 blur-3xl" />
                    <div className="relative flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
                      <div className="flex items-center gap-3">
                        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-brand-500 to-violet-500 text-white shadow-glow">
                          <Icon.Sparkles size={22} />
                        </div>
                        <div>
                          <h3 className="text-sm font-semibold text-white">Generate an AI Daily Briefing</h3>
                          <p className="text-xs text-slate-400">A Bloomberg-style market report from live data — in seconds.</p>
                        </div>
                      </div>
                      <button
                        onClick={() => { setActiveTab('briefing'); generateBriefing(); }}
                        className="inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-brand-500 to-violet-500 px-4 py-2.5 text-sm font-medium text-white transition-opacity hover:opacity-90"
                      >
                        <Icon.Sparkles size={16} /> Generate now
                      </button>
                    </div>
                  </Card>

                  {/* KPI row */}
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <StatCard
                      index={0} label="News Articles" icon={<Icon.News size={15} />}
                      value={<AnimatedNumber value={events.length} />}
                      sub={`${highSeverityCount} high severity · ${activeRegions} regions`}
                      sparkData={events.map((e) => e.severity)} sparkColor="#818cf8"
                    />
                    <StatCard
                      index={1} label="S&P 500 · 3Y" icon={<Icon.Markets size={15} />}
                      value={sp500Change != null ? <AnimatedNumber value={sp500Change} decimals={1} prefix={sp500Change >= 0 ? '+' : ''} suffix="%" /> : '—'}
                      valueColor={sp500Change >= 0 ? '#34d399' : '#fb7185'}
                      delta={sp500Change != null ? `${Math.abs(sp500Change).toFixed(1)}%` : null}
                      deltaPositive={sp500Change >= 0}
                      sparkData={sp500Data.map((d) => d.close)} sparkColor={sp500Change >= 0 ? '#34d399' : '#fb7185'}
                    />
                    <StatCard
                      index={2} label="FTSE 100 · 3Y" icon={<Icon.Markets size={15} />}
                      value={ftseChange != null ? <AnimatedNumber value={ftseChange} decimals={1} prefix={ftseChange >= 0 ? '+' : ''} suffix="%" /> : '—'}
                      valueColor={ftseChange >= 0 ? '#34d399' : '#fb7185'}
                      sparkData={ftseData.map((d) => d.close)} sparkColor="#10b981"
                    />
                    <StatCard
                      index={3} label="USD / JPY" icon={<Icon.Globe size={15} />}
                      value={fxData.length > 0 ? <AnimatedNumber value={fxData[fxData.length - 1].USDJPY} decimals={1} /> : '—'}
                      valueColor="#fbbf24"
                      delta={fxChange != null ? `${Math.abs(fxChange).toFixed(1)}%` : null}
                      deltaPositive={fxChange >= 0}
                      sparkData={fxData.map((d) => d.USDJPY)} sparkColor="#f59e0b"
                    />
                  </div>

                  {/* Gauge + trend */}
                  <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
                    <Card className="flex flex-col items-center justify-center p-6">
                      <SectionTitle title="Tension Index" subtitle="Composite geopolitical risk" />
                      <GaugeRing value={tension} color={tensionColor} label={tensionLabel} sub={`from ${events.length} articles`} />
                      <div className="mt-5 flex w-full items-center justify-between text-[11px] text-slate-500">
                        <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-emerald-500" />Calm</span>
                        <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-amber-500" />Elevated</span>
                        <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-rose-500" />Critical</span>
                      </div>
                    </Card>

                    <ChartCard className="lg:col-span-2" title="Volatility Tension Trend" subtitle="Derived from FX volatility (Frankfurter)" icon={<Icon.Activity size={16} />}>
                      <ResponsiveContainer width="100%" height={260}>
                        <AreaChart data={tensionTrend} margin={{ top: 10, right: 8, left: -16, bottom: 0 }}>
                          <defs>
                            <linearGradient id="gTension" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="0%" stopColor="#ef4444" stopOpacity={0.4} />
                              <stop offset="100%" stopColor="#ef4444" stopOpacity={0} />
                            </linearGradient>
                          </defs>
                          <CartesianGrid strokeDasharray="3 3" stroke={GRID} vertical={false} />
                          <XAxis dataKey="month" stroke={AXIS} fontSize={11} tickLine={false} axisLine={false} />
                          <YAxis stroke={AXIS} fontSize={11} domain={[0, 100]} tickLine={false} axisLine={false} />
                          <Tooltip content={<ChartTooltip />} cursor={{ stroke: '#ffffff15' }} />
                          <Area type="monotone" dataKey="value" name="Tension" stroke="#ef4444" strokeWidth={2.5} fill="url(#gTension)" />
                        </AreaChart>
                      </ResponsiveContainer>
                    </ChartCard>
                  </div>

                  {/* News + region */}
                  <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                    <Card className="p-5">
                      <SectionTitle title="Latest News" subtitle="Click a story for AI analysis" icon={<Icon.News size={16} />} />
                      <div className="-mr-2 max-h-[360px] space-y-1.5 overflow-y-auto pr-2">
                        {events.slice(0, 8).map((event) => (
                          <button
                            key={event.id}
                            onClick={() => { setSelectedEvent(event); setActiveTab('news'); }}
                            className="group flex w-full items-start gap-3 rounded-xl border border-transparent p-3 text-left transition-colors hover:border-white/[0.08] hover:bg-white/[0.03]"
                          >
                            <span className={cn('mt-1.5 h-2 w-2 flex-shrink-0 rounded-full', event.severity >= 8 ? 'bg-rose-500' : event.severity >= 6 ? 'bg-amber-500' : 'bg-yellow-500')} />
                            <span className="min-w-0 flex-1">
                              <span className="mb-1 flex items-center gap-2">
                                <span className="font-mono text-[11px] text-slate-500">{event.date}</span>
                                <Badge>{event.type}</Badge>
                              </span>
                              <span className="block truncate text-sm text-slate-200 group-hover:text-white">{event.title}</span>
                            </span>
                          </button>
                        ))}
                      </div>
                    </Card>

                    <ChartCard title="News by Region" subtitle="Distribution from GDELT" icon={<Icon.Globe size={16} />}>
                      <ResponsiveContainer width="100%" height={300}>
                        <BarChart data={regionRisk} layout="vertical" margin={{ top: 0, right: 16, left: 8, bottom: 0 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke={GRID} horizontal={false} />
                          <XAxis type="number" stroke={AXIS} fontSize={11} tickLine={false} axisLine={false} />
                          <YAxis type="category" dataKey="region" stroke={AXIS} fontSize={11} width={84} tickLine={false} axisLine={false} />
                          <Tooltip content={<ChartTooltip />} cursor={{ fill: '#ffffff08' }} />
                          <Bar dataKey="events" name="Articles" radius={[0, 6, 6, 0]} barSize={18}>
                            {regionRisk.map((r, i) => <Cell key={i} fill={r.color} />)}
                          </Bar>
                        </BarChart>
                      </ResponsiveContainer>
                    </ChartCard>
                  </div>
                </div>
              )}

              {/* ============ NEWS ============ */}
              {activeTab === 'news' && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="text-xs font-medium text-slate-500">Filter</span>
                    <select value={filterType} onChange={(e) => setFilterType(e.target.value)} className="rounded-lg border border-white/[0.08] bg-ink-850 px-3 py-2 text-sm text-slate-200 outline-none focus:border-brand-500">
                      <option>All</option><option>Military</option><option>Economic</option><option>Political</option>
                    </select>
                    <select value={filterRegion} onChange={(e) => setFilterRegion(e.target.value)} className="rounded-lg border border-white/[0.08] bg-ink-850 px-3 py-2 text-sm text-slate-200 outline-none focus:border-brand-500">
                      <option>All</option><option>Americas</option><option>Europe</option><option>Middle East</option><option>Asia</option><option>Africa</option><option>Global</option>
                    </select>
                    <Badge className="ml-auto">{filteredEvents.length} articles</Badge>
                  </div>

                  <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
                    <div className="-mr-2 max-h-[78vh] space-y-2 overflow-y-auto pr-2">
                      {filteredEvents.map((event) => {
                        const active = selectedEvent && selectedEvent.id === event.id;
                        return (
                          <button
                            key={event.id}
                            onClick={() => setSelectedEvent(event)}
                            className={cn(
                              'block w-full rounded-xl border p-4 text-left transition-all duration-200',
                              active ? 'border-brand-500/50 bg-brand-500/[0.08] shadow-[inset_0_0_0_1px_rgba(99,102,241,0.25)]' : 'border-white/[0.06] bg-white/[0.02] hover:border-white/[0.12] hover:bg-white/[0.04]'
                            )}
                          >
                            <div className="mb-2 flex items-center justify-between">
                              <span className="font-mono text-[11px] text-slate-500">{event.date}</span>
                              <span className="flex items-center gap-1.5 text-[11px] text-slate-500">
                                <span className={cn('h-1.5 w-1.5 rounded-full', event.severity >= 8 ? 'bg-rose-500' : event.severity >= 6 ? 'bg-amber-500' : 'bg-yellow-500')} />
                                Sev {event.severity}
                              </span>
                            </div>
                            <div className="mb-2 line-clamp-2 text-sm font-medium text-slate-100">{event.title}</div>
                            <div className="flex items-center gap-2">
                              <Badge>{event.type}</Badge>
                              <span className="text-[11px] text-slate-500">{event.region}</span>
                            </div>
                          </button>
                        );
                      })}
                    </div>

                    {selectedEvent && (
                      <div className="space-y-4 lg:col-span-2">
                        <Card className="p-6">
                          <div className="mb-3 flex flex-wrap items-center gap-2">
                            <Badge dot color="#818cf8">{selectedEvent.type}</Badge>
                            <Badge>{selectedEvent.region}</Badge>
                            <span className="font-mono text-[11px] text-slate-500">{selectedEvent.date}</span>
                          </div>
                          <h2 className="text-balance text-xl font-bold tracking-tight text-white">{selectedEvent.title}</h2>
                          {selectedEvent.url && (
                            <a href={selectedEvent.url} target="_blank" rel="noreferrer" className="mt-2.5 inline-flex items-center gap-1.5 text-xs font-medium text-brand-400 hover:text-brand-300">
                              <Icon.External size={13} /> Read on {selectedEvent.source}
                            </a>
                          )}
                          <div className="mt-5 grid grid-cols-3 gap-3">
                            {[
                              { label: 'Severity', value: `${selectedEvent.severity}/10`, color: '#fbbf24' },
                              { label: 'Tone Score', value: selectedEvent.tone ? selectedEvent.tone.toFixed(2) : '0.00', color: selectedEvent.tone < 0 ? '#fb7185' : '#34d399' },
                              { label: 'Language', value: (selectedEvent.language || 'EN').toUpperCase(), color: '#818cf8' },
                            ].map((m) => (
                              <div key={m.label} className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-3.5">
                                <div className="text-[11px] text-slate-500">{m.label}</div>
                                <div className="mt-1 font-mono text-xl font-bold" style={{ color: m.color }}>{m.value}</div>
                              </div>
                            ))}
                          </div>
                        </Card>

                        {/* AI analysis */}
                        <AiPanel
                          title="AI News Analysis" subtitle="Expert market read on this story"
                          button={aiAnalysisLoading ? 'Analysing…' : 'Analyse'} loading={aiAnalysisLoading}
                          onClick={() => analyseEvent(selectedEvent)}
                        >
                          {aiAnalysisLoading && <ThinkingBlock />}
                          {aiAnalysis && !aiAnalysisLoading && (
                            <div className="rounded-xl border border-white/[0.06] bg-ink-950/60 p-4">
                              <Markdown>{aiAnalysis}</Markdown>
                            </div>
                          )}
                        </AiPanel>

                        {/* Sentiment */}
                        <AiPanel
                          title="AI Sentiment Classification" subtitle="Predict market direction from this story"
                          button={sentimentLoading ? 'Classifying…' : 'Classify'} loading={sentimentLoading}
                          onClick={() => classifySentiment(selectedEvent)}
                        >
                          {sentimentLoading && <ThinkingBlock />}
                          {sentiment && !sentiment.error && !sentimentLoading && (
                            <div className="space-y-4 rounded-xl border border-white/[0.06] bg-ink-950/60 p-4">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="text-[11px] text-slate-500">Direction</span>
                                <span className={cn('rounded-md px-2.5 py-1 text-xs font-bold',
                                  sentiment.direction === 'bullish' ? 'bg-emerald-500/15 text-emerald-300' : sentiment.direction === 'bearish' ? 'bg-rose-500/15 text-rose-300' : 'bg-white/[0.06] text-slate-300')}>
                                  {(sentiment.direction || 'unknown').toUpperCase()}
                                </span>
                                <span className="ml-2 text-[11px] text-slate-500">Risk</span>
                                <span className={cn('rounded-md px-2.5 py-1 text-xs font-bold',
                                  sentiment.risk_level === 'high' ? 'bg-rose-500/15 text-rose-300' : sentiment.risk_level === 'medium' ? 'bg-amber-500/15 text-amber-300' : 'bg-emerald-500/15 text-emerald-300')}>
                                  {(sentiment.risk_level || 'unknown').toUpperCase()}
                                </span>
                              </div>
                              <div className="grid grid-cols-2 gap-4">
                                <div>
                                  <div className="mb-1.5 flex items-center gap-1 text-[11px] font-medium text-emerald-400"><Icon.ArrowUp size={12} /> Sectors up</div>
                                  <div className="flex flex-wrap gap-1.5">
                                    {(sentiment.sectors_up || []).map((s, i) => <span key={i} className="rounded-md bg-emerald-500/10 px-2 py-1 text-[11px] text-emerald-300">{s}</span>)}
                                  </div>
                                </div>
                                <div>
                                  <div className="mb-1.5 flex items-center gap-1 text-[11px] font-medium text-rose-400"><Icon.ArrowDown size={12} /> Sectors down</div>
                                  <div className="flex flex-wrap gap-1.5">
                                    {(sentiment.sectors_down || []).map((s, i) => <span key={i} className="rounded-md bg-rose-500/10 px-2 py-1 text-[11px] text-rose-300">{s}</span>)}
                                  </div>
                                </div>
                              </div>
                              {sentiment.reasoning && <div className="border-t border-white/[0.06] pt-3 text-xs italic text-slate-400">“{sentiment.reasoning}”</div>}
                            </div>
                          )}
                          {sentiment && sentiment.error && !sentimentLoading && (
                            <div className="rounded-xl border border-rose-500/20 bg-rose-500/[0.06] p-3 text-sm text-rose-300">{sentiment.error}</div>
                          )}
                        </AiPanel>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* ============ MARKETS ============ */}
              {activeTab === 'markets' && (
                <div className="space-y-5">
                  <ChartCard title="Global Stock Indices" subtitle="Live data from Stooq · last 36 months" icon={<Icon.Markets size={16} />}>
                    <ResponsiveContainer width="100%" height={400}>
                      <LineChart data={mergedData} margin={{ top: 10, right: 12, left: -12, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke={GRID} vertical={false} />
                        <XAxis dataKey="date" stroke={AXIS} fontSize={11} tickLine={false} axisLine={false} />
                        <YAxis stroke={AXIS} fontSize={11} tickLine={false} axisLine={false} />
                        <Tooltip content={<ChartTooltip />} cursor={{ stroke: '#ffffff15' }} />
                        <Legend wrapperStyle={{ fontSize: '12px', paddingTop: 8 }} iconType="plainline" />
                        <Line type="monotone" dataKey="SP500" name="S&P 500" stroke="#6366f1" strokeWidth={2} dot={false} />
                        <Line type="monotone" dataKey="FTSE" name="FTSE 100" stroke="#10b981" strokeWidth={2} dot={false} />
                        <Line type="monotone" dataKey="Nikkei" name="Nikkei" stroke="#f59e0b" strokeWidth={2} dot={false} />
                        <Line type="monotone" dataKey="HangSeng" name="Hang Seng" stroke="#ef4444" strokeWidth={2} dot={false} />
                        <Line type="monotone" dataKey="DAX" name="DAX" stroke="#a855f7" strokeWidth={2} dot={false} />
                      </LineChart>
                    </ResponsiveContainer>
                  </ChartCard>

                  <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                    <ChartCard title="USD / JPY Exchange Rate" subtitle="From Frankfurter API" icon={<Icon.Globe size={16} />}>
                      <ResponsiveContainer width="100%" height={250}>
                        <AreaChart data={fxData} margin={{ top: 10, right: 8, left: -16, bottom: 0 }}>
                          <defs>
                            <linearGradient id="gFx" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="0%" stopColor="#f59e0b" stopOpacity={0.35} />
                              <stop offset="100%" stopColor="#f59e0b" stopOpacity={0} />
                            </linearGradient>
                          </defs>
                          <CartesianGrid strokeDasharray="3 3" stroke={GRID} vertical={false} />
                          <XAxis dataKey="date" stroke={AXIS} fontSize={10} interval={30} tickLine={false} axisLine={false} />
                          <YAxis stroke={AXIS} fontSize={11} domain={['auto', 'auto']} tickLine={false} axisLine={false} />
                          <Tooltip content={<ChartTooltip />} cursor={{ stroke: '#ffffff15' }} />
                          <Area type="monotone" dataKey="USDJPY" name="USD/JPY" stroke="#f59e0b" strokeWidth={2} fill="url(#gFx)" />
                        </AreaChart>
                      </ResponsiveContainer>
                    </ChartCard>

                    <Card className="p-5">
                      <SectionTitle title="Index Performance" subtitle="3-year change" icon={<Icon.Activity size={16} />} />
                      <div className="space-y-2">
                        {[
                          { name: 'S&P 500', data: sp500Data, color: '#6366f1' },
                          { name: 'FTSE 100', data: ftseData, color: '#10b981' },
                          { name: 'Nikkei 225', data: nikkeiData, color: '#f59e0b' },
                          { name: 'Hang Seng', data: hangsengData, color: '#ef4444' },
                          { name: 'DAX', data: daxData, color: '#a855f7' },
                        ].map((idx) => {
                          if (!idx.data || idx.data.length < 2) return null;
                          const change = ((idx.data[idx.data.length - 1].close - idx.data[0].close) / idx.data[0].close) * 100;
                          const up = change >= 0;
                          return (
                            <div key={idx.name} className="flex items-center justify-between rounded-xl border border-white/[0.06] bg-white/[0.02] p-3.5">
                              <div className="flex items-center gap-3">
                                <span className="h-2.5 w-2.5 rounded-full" style={{ background: idx.color }} />
                                <div>
                                  <div className="text-sm font-medium text-slate-100">{idx.name}</div>
                                  <div className="font-mono text-[11px] text-slate-500">{idx.data[idx.data.length - 1].close.toFixed(0)}</div>
                                </div>
                              </div>
                              <div className={cn('flex items-center gap-1 font-mono text-sm font-bold', up ? 'text-emerald-400' : 'text-rose-400')}>
                                {up ? <Icon.ArrowUp size={14} /> : <Icon.ArrowDown size={14} />}
                                {up ? '+' : ''}{change.toFixed(1)}%
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </Card>
                  </div>
                </div>
              )}

              {/* ============ RISK ============ */}
              {activeTab === 'risk' && (
                <div className="space-y-5">
                  <Card className="p-5">
                    <SectionTitle title="Regional Risk Assessment" subtitle="Calculated from GDELT news coverage" icon={<Icon.Risk size={16} />} />
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                      {regionRisk.map((r, i) => (
                        <Card key={r.region} hover className="animate-fade-in-up p-5" style={{ animationDelay: `${i * 60}ms` }}>
                          <div className="flex items-center justify-between">
                            <h3 className="text-sm font-semibold text-slate-100">{r.region}</h3>
                            <Badge dot color={r.color}>{r.events} articles</Badge>
                          </div>
                          <div className="mt-3 font-mono text-3xl font-bold" style={{ color: r.color }}>
                            <AnimatedNumber value={r.risk} />
                          </div>
                          <div className="text-[11px] text-slate-500">Risk score</div>
                          <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/[0.05]">
                            <div className="h-full rounded-full transition-all duration-1000" style={{ width: `${r.risk}%`, background: r.color }} />
                          </div>
                        </Card>
                      ))}
                    </div>
                  </Card>

                  <Card className="p-5">
                    <SectionTitle title="Data Sources" subtitle="Provenance & methodology" icon={<Icon.Globe size={16} />} />
                    <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                      {[
                        { n: 'GDELT Project 2.0', d: 'Global news events database with tone scoring.', c: '#6366f1' },
                        { n: 'Stooq.com', d: 'Free CSV market data for global indices.', c: '#10b981' },
                        { n: 'Frankfurter API', d: 'FX rates; USD/JPY used as a risk barometer.', c: '#f59e0b' },
                        { n: 'OpenRouter AI', d: 'LLM for analysis, classification, briefings & Q&A.', c: '#a855f7' },
                      ].map((s) => (
                        <div key={s.n} className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-4">
                          <div className="mb-1 flex items-center gap-2">
                            <span className="h-2 w-2 rounded-full" style={{ background: s.c }} />
                            <span className="text-sm font-medium" style={{ color: s.c }}>{s.n}</span>
                          </div>
                          <p className="text-xs leading-relaxed text-slate-400">{s.d}</p>
                        </div>
                      ))}
                    </div>
                  </Card>
                </div>
              )}

              {/* ============ AI CHAT ============ */}
              {activeTab === 'ai-chat' && (
                <div className="space-y-4">
                  <Card className="flex flex-col overflow-hidden" style={{ height: 'calc(100vh - 230px)', minHeight: 440 }}>
                    <div className="flex items-center gap-3 border-b border-white/[0.06] px-5 py-4">
                      <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-brand-500 to-violet-500 text-white"><Icon.Sparkles size={18} /></div>
                      <div>
                        <div className="text-sm font-semibold text-white">Market Assistant</div>
                        <div className="text-[11px] text-slate-500">Grounded in your live dashboard data</div>
                      </div>
                      <button onClick={() => setChatMessages([])} className="ml-auto rounded-lg border border-white/[0.08] bg-white/[0.03] px-3 py-1.5 text-xs text-slate-300 hover:bg-white/[0.06]">Clear</button>
                    </div>

                    <div className="flex-1 space-y-4 overflow-y-auto p-5">
                      {chatMessages.length === 0 && (
                        <div className="flex h-full flex-col items-center justify-center text-center">
                          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-white/[0.04] text-violet-400"><Icon.Sparkles size={24} /></div>
                          <p className="text-sm text-slate-400">Ask about the news, markets, or risk.</p>
                          <div className="mt-4 flex flex-wrap justify-center gap-2">
                            {['What are the biggest market risks right now?', 'Explain the tension index trend', 'Which sectors should I avoid this month?'].map((q) => (
                              <button key={q} onClick={() => setChatInput(q)} className="rounded-full border border-white/[0.08] bg-white/[0.03] px-3 py-1.5 text-xs text-slate-300 hover:bg-white/[0.06]">{q}</button>
                            ))}
                          </div>
                        </div>
                      )}
                      {chatMessages.map((msg, i) => (
                        <div key={i} className={cn('flex', msg.role === 'user' ? 'justify-end' : 'justify-start')}>
                          <div className={cn('max-w-[80%] rounded-2xl px-4 py-2.5 text-sm',
                            msg.role === 'user' ? 'bg-gradient-to-br from-brand-500 to-brand-600 text-white' : 'border border-white/[0.06] bg-white/[0.03] text-slate-200')}>
                            {msg.role === 'ai' && <div className="mb-1 flex items-center gap-1.5 text-[11px] font-medium text-violet-400"><Icon.Sparkles size={12} /> Assistant</div>}
                            {msg.role === 'ai' ? <Markdown>{msg.text}</Markdown> : <div className="whitespace-pre-wrap">{msg.text}</div>}
                          </div>
                        </div>
                      ))}
                      {chatLoading && (
                        <div className="flex justify-start">
                          <div className="rounded-2xl border border-white/[0.06] bg-white/[0.03] px-4 py-3"><TypingDots /></div>
                        </div>
                      )}
                    </div>

                    <div className="border-t border-white/[0.06] p-3">
                      <div className="flex items-center gap-2 rounded-xl border border-white/[0.08] bg-ink-950/60 p-1.5 focus-within:border-brand-500">
                        <input
                          type="text" value={chatInput}
                          onChange={(e) => setChatInput(e.target.value)}
                          onKeyDown={(e) => { if (e.key === 'Enter') sendChatMessage(); }}
                          placeholder="Ask anything about the markets or news…"
                          className="flex-1 bg-transparent px-3 py-2 text-sm text-slate-100 outline-none placeholder:text-slate-600"
                          disabled={chatLoading}
                        />
                        <button onClick={sendChatMessage} disabled={chatLoading || chatInput.trim() === ''}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-brand-500 to-violet-500 px-3.5 py-2 text-sm font-medium text-white disabled:opacity-40">
                          <Icon.Send size={15} />
                        </button>
                      </div>
                    </div>
                  </Card>
                </div>
              )}

              {/* ============ BRIEFING ============ */}
              {activeTab === 'briefing' && (
                <div className="space-y-4">
                  <Card className="relative overflow-hidden p-5">
                    <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-violet-500/10 blur-3xl" />
                    <div className="relative flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
                      <SectionTitle title="AI Daily Market Briefing" subtitle="Bloomberg-style report generated from live data" icon={<Icon.Briefing size={16} />} />
                      <button onClick={generateBriefing} disabled={briefingLoading}
                        className="inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-brand-500 to-violet-500 px-4 py-2.5 text-sm font-medium text-white disabled:opacity-50">
                        {briefingLoading ? <Spinner size={15} /> : <Icon.Sparkles size={16} />}
                        {briefingLoading ? 'Generating…' : briefing ? 'Regenerate' : 'Generate briefing'}
                      </button>
                    </div>
                  </Card>

                  <Card className="min-h-[420px] p-6">
                    {briefingLoading && (
                      <div className="flex h-80 flex-col items-center justify-center text-center">
                        <Spinner size={28} className="text-violet-400" />
                        <p className="mt-4 text-sm text-slate-300">Writing your briefing…</p>
                        <p className="mt-1 text-xs text-slate-500">Analysing {events.length} news articles and 5 indices</p>
                      </div>
                    )}
                    {!briefingLoading && !briefing && (
                      <div className="flex h-80 flex-col items-center justify-center text-center">
                        <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-white/[0.04] text-violet-400"><Icon.Briefing size={24} /></div>
                        <p className="text-sm text-slate-400">Click “Generate briefing” to create an AI report.</p>
                      </div>
                    )}
                    {!briefingLoading && briefing && (
                      <div>
                        <div className="mb-4 flex items-center justify-between border-b border-white/[0.06] pb-3">
                          <span className="font-mono text-[11px] uppercase tracking-wider text-slate-500">Market Briefing · {new Date().toLocaleDateString()}</span>
                          <span className="flex items-center gap-1.5 text-[11px] font-medium text-violet-400"><Icon.Sparkles size={12} /> AI generated</span>
                        </div>
                        <Markdown>{briefing}</Markdown>
                      </div>
                    )}
                  </Card>
                </div>
              )}

            </div>
          )}
        </main>

        <footer className="mx-auto max-w-[1400px] px-4 py-6 sm:px-6 lg:px-8">
          <div className="flex flex-col items-center justify-between gap-2 border-t border-white/[0.06] pt-5 text-[11px] text-slate-600 sm:flex-row">
            <span>PULSE · Geopolitical Intelligence Terminal — Final Year Project</span>
            <span className="flex items-center gap-1.5"><Icon.Globe size={12} /> GDELT · Stooq · Frankfurter · OpenRouter</span>
          </div>
        </footer>
      </div>
    </div>
  );
}

// ---------- Local presentational helpers ----------
function AiPanel({ title, subtitle, button, onClick, loading, children }) {
  return (
    <Card className="overflow-hidden border-violet-500/20 p-5">
      <div className="mb-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="text-violet-400"><Icon.Sparkles size={18} /></span>
          <div>
            <h3 className="text-sm font-semibold text-white">{title}</h3>
            <p className="text-[11px] text-slate-500">{subtitle}</p>
          </div>
        </div>
        <button onClick={onClick} disabled={loading}
          className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-brand-500 to-violet-500 px-3.5 py-2 text-sm font-medium text-white disabled:opacity-50">
          {loading ? <Spinner size={14} /> : <Icon.Sparkles size={14} />} {button}
        </button>
      </div>
      {children}
    </Card>
  );
}

function ThinkingBlock() {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-white/[0.06] bg-ink-950/60 px-4 py-4 text-sm text-slate-400">
      <TypingDots /> AI is thinking…
    </div>
  );
}

function TypingDots() {
  return (
    <span className="inline-flex items-center gap-1">
      {[0, 1, 2].map((i) => (
        <span key={i} className="h-1.5 w-1.5 rounded-full bg-violet-400 animate-pulse-soft" style={{ animationDelay: `${i * 200}ms` }} />
      ))}
    </span>
  );
}
