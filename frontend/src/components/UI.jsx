import React from 'react'
import clsx from 'clsx'
import { AlertTriangle, CheckCircle, Info, XCircle, Loader2 } from 'lucide-react'

// ── KPI Card ──────────────────────────────────────────────────────────────────
export function KPICard({ title, value, unit, subtitle, trend, color = 'green', icon: Icon }) {
  const colorMap = {
    green:  'text-brand-400',
    yellow: 'text-yellow-400',
    red:    'text-red-400',
    blue:   'text-blue-400',
    purple: 'text-purple-400',
  }

  return (
    <div className="kpi-card">
      <div className="flex items-start justify-between">
        <p className="label">{title}</p>
        {Icon && (
          <div className={clsx('w-8 h-8 rounded-lg flex items-center justify-center bg-gray-800', colorMap[color])}>
            <Icon className="w-4 h-4" />
          </div>
        )}
      </div>
      <p className={clsx('text-3xl font-bold mt-1', colorMap[color])}>
        {value}
        {unit && <span className="text-base font-medium text-gray-400 ml-1">{unit}</span>}
      </p>
      {subtitle && <p className="text-xs text-gray-500 mt-1">{subtitle}</p>}
      {trend !== undefined && (
        <p className={clsx('text-xs mt-1', trend >= 0 ? 'text-brand-400' : 'text-red-400')}>
          {trend >= 0 ? '▲' : '▼'} {Math.abs(trend).toFixed(1)}% vs yesterday
        </p>
      )}
    </div>
  )
}

// ── Spinner ───────────────────────────────────────────────────────────────────
export function Spinner({ className = 'w-8 h-8' }) {
  return <Loader2 className={clsx('animate-spin text-brand-400', className)} />
}

export function LoadingBlock({ message = 'Loading…' }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 gap-3 text-gray-400">
      <Spinner className="w-10 h-10" />
      <p className="text-sm">{message}</p>
    </div>
  )
}

// ── Error block ───────────────────────────────────────────────────────────────
export function ErrorBlock({ message }) {
  return (
    <div className="flex items-start gap-3 p-4 bg-red-900/20 border border-red-800 rounded-xl text-red-300 text-sm">
      <XCircle className="w-5 h-5 mt-0.5 flex-shrink-0" />
      <p>{message}</p>
    </div>
  )
}

// ── Alert Badge ───────────────────────────────────────────────────────────────
export function AlertBadge({ severity }) {
  if (severity === 'critical') return <span className="badge-red">Critical</span>
  if (severity === 'warning')  return <span className="badge-yellow">Warning</span>
  return <span className="badge-blue">Info</span>
}

// ── Alert Panel ───────────────────────────────────────────────────────────────
export function AlertPanel({ alerts = [] }) {
  if (!alerts.length) {
    return (
      <div className="flex items-center gap-2 text-brand-400 text-sm py-4">
        <CheckCircle className="w-5 h-5" />
        <span>No active alerts – grid operating normally.</span>
      </div>
    )
  }

  return (
    <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
      {alerts.map((alert, i) => (
        <div
          key={i}
          className={clsx(
            'flex items-start gap-3 p-3 rounded-lg border text-sm',
            alert.severity === 'critical'
              ? 'bg-red-900/20 border-red-800 text-red-200'
              : 'bg-yellow-900/20 border-yellow-800 text-yellow-200',
          )}
        >
          <AlertTriangle className="w-4 h-4 mt-0.5 flex-shrink-0" />
          <div>
            <AlertBadge severity={alert.severity} />
            <p className="mt-1">{alert.message}</p>
            <p className="text-xs text-gray-500 mt-0.5">{alert.timestamp}</p>
          </div>
        </div>
      ))}
    </div>
  )
}

// ── Score Gauge ───────────────────────────────────────────────────────────────
export function ScoreGauge({ label, value, max = 100 }) {
  const pct = Math.min(100, (value / max) * 100)
  const color =
    pct >= 75 ? 'bg-brand-500' : pct >= 50 ? 'bg-yellow-500' : 'bg-red-500'

  return (
    <div className="space-y-1">
      <div className="flex justify-between text-xs">
        <span className="text-gray-400">{label}</span>
        <span className="font-semibold text-white">{value.toFixed(1)}</span>
      </div>
      <div className="h-2 bg-gray-800 rounded-full overflow-hidden">
        <div
          className={clsx('h-full rounded-full transition-all duration-700', color)}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  )
}

// ── City Selector ─────────────────────────────────────────────────────────────
const CITIES = ['Pune', 'Mumbai', 'Delhi', 'Chennai', 'Bangalore', 'Hyderabad']

export function CitySelector({ value, onChange }) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="bg-gray-800 border border-gray-700 text-white text-sm rounded-lg px-3 py-2
                 focus:outline-none focus:ring-2 focus:ring-brand-600"
    >
      {CITIES.map((c) => (
        <option key={c} value={c}>{c}</option>
      ))}
    </select>
  )
}

// ── Time Range Toggle ─────────────────────────────────────────────────────────
const RANGES = [
  { label: '24h', value: '24h' },
  { label: '7d',  value: '7d' },
  { label: '30d', value: '30d' },
]

export function TimeRangeToggle({ value, onChange }) {
  return (
    <div className="flex bg-gray-800 rounded-lg p-1 gap-1">
      {RANGES.map((r) => (
        <button
          key={r.value}
          onClick={() => onChange(r.value)}
          className={clsx(
            'px-3 py-1.5 text-xs font-semibold rounded-md transition-colors',
            value === r.value
              ? 'bg-brand-600 text-white'
              : 'text-gray-400 hover:text-white',
          )}
        >
          {r.label}
        </button>
      ))}
    </div>
  )
}

// ── Section header ─────────────────────────────────────────────────────────────
export function SectionHeader({ title, children }) {
  return (
    <div className="flex items-center justify-between mb-4">
      <h2 className="section-title mb-0">{title}</h2>
      {children}
    </div>
  )
}

// ── Page wrapper ──────────────────────────────────────────────────────────────
export function PageHeader({ title, subtitle }) {
  return (
    <div className="mb-6">
      <h1 className="text-2xl font-bold text-white">{title}</h1>
      {subtitle && <p className="text-sm text-gray-400 mt-1">{subtitle}</p>}
    </div>
  )
}

// ── Model Badge ───────────────────────────────────────────────────────────────
const MODEL_COLORS = {
  xgboost:       'bg-orange-900/60 text-orange-300',
  lightgbm:      'bg-purple-900/60 text-purple-300',
  rf:            'bg-blue-900/60 text-blue-300',
  random_forest: 'bg-blue-900/60 text-blue-300',
  dt:            'bg-gray-700 text-gray-300',
  decision_tree: 'bg-gray-700 text-gray-300',
  lstm:          'bg-pink-900/60 text-pink-300',
  hybrid:        'bg-teal-900/60 text-teal-300',
}

export function ModelBadge({ name }) {
  const cls = MODEL_COLORS[name] || 'bg-gray-700 text-gray-300'
  return (
    <span className={clsx('badge uppercase tracking-wider', cls)}>{name}</span>
  )
}
