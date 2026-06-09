// Reusable UI kit for the dashboard — design-system primitives.
import React, { useState, useEffect, useId } from 'react';

export function cn(...classes) {
  return classes.filter(Boolean).join(' ');
}

// ---------- Animated count-up number ----------
export function AnimatedNumber({ value, decimals = 0, duration = 900, prefix = '', suffix = '' }) {
  const [display, setDisplay] = useState(0);
  const target = Number(value) || 0;

  useEffect(() => {
    let raf;
    const start = performance.now();
    const from = 0;
    const tick = (now) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplay(from + (target - from) * eased);
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, duration]);

  return (
    <span className="tnum">
      {prefix}
      {display.toFixed(decimals)}
      {suffix}
    </span>
  );
}

// ---------- Card ----------
export function Card({ className = '', children, hover = false, ...rest }) {
  return (
    <div
      className={cn(
        'glass rounded-2xl border border-white/[0.06] shadow-card',
        hover && 'transition-all duration-300 hover:border-white/[0.12] hover:-translate-y-0.5',
        className
      )}
      {...rest}
    >
      {children}
    </div>
  );
}

// ---------- Section heading ----------
export function SectionTitle({ title, subtitle, action, icon }) {
  return (
    <div className="mb-4 flex items-start justify-between gap-3">
      <div className="flex items-start gap-3">
        {icon && (
          <div className="mt-0.5 flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.06] bg-white/[0.03] text-brand-300">
            {icon}
          </div>
        )}
        <div>
          <h2 className="text-[15px] font-semibold tracking-tight text-white">{title}</h2>
          {subtitle && <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>}
        </div>
      </div>
      {action}
    </div>
  );
}

// ---------- Badge / pill ----------
export function Badge({ children, className = '', dot, color }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border border-white/[0.08] bg-white/[0.04] px-2.5 py-0.5 text-[11px] font-medium text-slate-300',
        className
      )}
    >
      {dot && <span className="h-1.5 w-1.5 rounded-full" style={{ background: color || '#6366f1' }} />}
      {children}
    </span>
  );
}

// ---------- Sparkline ----------
export function Sparkline({ data = [], color = '#6366f1', width = 240, height = 44 }) {
  const id = useId().replace(/:/g, '');
  if (!data || data.length < 2) return <div style={{ height }} />;

  const min = Math.min(...data);
  const max = Math.max(...data);
  const range = max - min || 1;
  const stepX = width / (data.length - 1);
  const pts = data.map((v, i) => [i * stepX, height - 6 - ((v - min) / range) * (height - 12)]);
  const line = pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' ');
  const area = `${line} L ${width} ${height} L 0 ${height} Z`;

  return (
    <svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" className="overflow-visible">
      <defs>
        <linearGradient id={`spark-${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.28" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={area} fill={`url(#spark-${id})`} />
      <path d={line} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

// ---------- KPI stat card ----------
export function StatCard({ label, value, icon, sub, delta, deltaPositive, sparkData, sparkColor = '#6366f1', valueColor, index = 0 }) {
  return (
    <Card hover className="animate-fade-in-up overflow-hidden p-5" style={{ animationDelay: `${index * 70}ms` }}>
      <div className="flex items-start justify-between">
        <span className="text-[11px] font-medium uppercase tracking-wider text-slate-400">{label}</span>
        {icon && (
          <div className="flex h-7 w-7 items-center justify-center rounded-lg border border-white/[0.06] bg-white/[0.03] text-slate-400">
            {icon}
          </div>
        )}
      </div>
      <div className="mt-3 flex items-end gap-2">
        <div className="font-mono text-3xl font-bold tracking-tight" style={{ color: valueColor || '#f8fafc' }}>
          {value}
        </div>
        {delta != null && (
          <span
            className={cn(
              'mb-1 inline-flex items-center gap-0.5 rounded-md px-1.5 py-0.5 text-[11px] font-semibold',
              deltaPositive ? 'bg-emerald-500/10 text-emerald-400' : 'bg-rose-500/10 text-rose-400'
            )}
          >
            {deltaPositive ? '▲' : '▼'} {delta}
          </span>
        )}
      </div>
      {sub && <div className="mt-1 text-[11px] text-slate-500">{sub}</div>}
      {sparkData && sparkData.length > 1 && (
        <div className="-mx-5 -mb-5 mt-3">
          <Sparkline data={sparkData} color={sparkColor} />
        </div>
      )}
    </Card>
  );
}

// ---------- Radial gauge ----------
export function GaugeRing({ value = 0, size = 188, stroke = 14, color = '#6366f1', label, sub }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const pct = Math.max(0, Math.min(100, value));
  const [shown, setShown] = useState(0);

  useEffect(() => {
    const t = setTimeout(() => setShown(pct), 60);
    return () => clearTimeout(t);
  }, [pct]);

  const offset = c * (1 - shown / 100);

  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={offset}
          style={{ transition: 'stroke-dashoffset 1.2s cubic-bezier(0.22,1,0.36,1)', filter: `drop-shadow(0 0 8px ${color}66)` }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-mono text-5xl font-bold tracking-tight" style={{ color }}>
          <AnimatedNumber value={value} />
        </span>
        {label && <span className="mt-1 text-[11px] font-medium uppercase tracking-wider text-slate-400">{label}</span>}
        {sub && <span className="mt-0.5 text-[11px] text-slate-500">{sub}</span>}
      </div>
    </div>
  );
}

// ---------- Chart container ----------
export function ChartCard({ title, subtitle, icon, action, children, className = '' }) {
  return (
    <Card className={cn('p-5', className)}>
      <SectionTitle title={title} subtitle={subtitle} action={action} icon={icon} />
      {children}
    </Card>
  );
}

// ---------- Custom Recharts tooltip ----------
export function ChartTooltip({ active, payload, label }) {
  if (!active || !payload || !payload.length) return null;
  return (
    <div className="rounded-xl border border-white/10 bg-ink-900/95 px-3 py-2 shadow-xl backdrop-blur">
      {label != null && <div className="mb-1.5 text-[11px] font-medium text-slate-400">{label}</div>}
      <div className="space-y-1">
        {payload.map((p, i) => (
          <div key={i} className="flex items-center gap-2 text-xs">
            <span className="h-2 w-2 rounded-full" style={{ background: p.color || p.stroke || p.fill }} />
            <span className="text-slate-300">{p.name}</span>
            <span className="ml-auto pl-3 font-mono font-semibold text-white">
              {typeof p.value === 'number' ? p.value.toLocaleString(undefined, { maximumFractionDigits: 2 }) : p.value}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ---------- Skeletons ----------
export function Skeleton({ className = '' }) {
  return <div className={cn('skeleton rounded-lg', className)} />;
}

export function SkeletonCard() {
  return (
    <Card className="p-5">
      <Skeleton className="h-3 w-24" />
      <Skeleton className="mt-4 h-8 w-32" />
      <Skeleton className="mt-4 h-10 w-full" />
    </Card>
  );
}

// ---------- Spinner ----------
export function Spinner({ size = 16, className = '' }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" className={cn('animate-spin', className)} fill="none">
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity="0.2" strokeWidth="3" />
      <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}
