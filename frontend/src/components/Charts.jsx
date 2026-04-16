import React from 'react'
import {
  LineChart, Line, BarChart, Bar,
  PieChart, Pie, Cell,
  RadarChart, Radar, PolarGrid, PolarAngleAxis,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  ResponsiveContainer, ReferenceLine,
} from 'recharts'

// Consistent color palette
export const COLORS = {
  demand:    '#22c55e',
  supply:    '#3b82f6',
  renewable: '#f59e0b',
  load:      '#a855f7',
  voltage:   '#06b6d4',
  xgboost:   '#f97316',
  lightgbm:  '#a855f7',
  rf:        '#3b82f6',
  dt:        '#6b7280',
  lstm:      '#ec4899',
  hybrid:    '#14b8a6',
}

const PIE_PALETTE = ['#22c55e', '#3b82f6', '#f59e0b', '#a855f7', '#ec4899', '#06b6d4']

const TOOLTIP_STYLE = {
  backgroundColor: '#1f2937',
  border: '1px solid #374151',
  borderRadius: 8,
  color: '#f9fafb',
  fontSize: 12,
}

// ── Demand vs Supply Line Chart ───────────────────────────────────────────────
export function DemandSupplyChart({ data, height = 280 }) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <LineChart data={data} margin={{ top: 4, right: 16, left: 0, bottom: 4 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
        <XAxis dataKey="timestamp" tick={{ fill: '#6b7280', fontSize: 11 }} tickLine={false} />
        <YAxis tick={{ fill: '#6b7280', fontSize: 11 }} tickLine={false} axisLine={false} />
        <Tooltip contentStyle={TOOLTIP_STYLE} />
        <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12, color: '#9ca3af' }} />
        <Line
          type="monotone" dataKey="demand_mwh" name="Demand (MWh)"
          stroke={COLORS.demand} strokeWidth={2} dot={false} activeDot={{ r: 4 }}
        />
        <Line
          type="monotone" dataKey="supply_mwh" name="Supply (MWh)"
          stroke={COLORS.supply} strokeWidth={2} dot={false} activeDot={{ r: 4 }}
        />
        <Line
          type="monotone" dataKey="renewable_mwh" name="Renewable (MWh)"
          stroke={COLORS.renewable} strokeWidth={1.5} dot={false} strokeDasharray="4 2"
        />
      </LineChart>
    </ResponsiveContainer>
  )
}

// ── Load % Line Chart ─────────────────────────────────────────────────────────
export function LoadChart({ data, height = 200 }) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <LineChart data={data} margin={{ top: 4, right: 16, left: 0, bottom: 4 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
        <XAxis dataKey="timestamp" tick={{ fill: '#6b7280', fontSize: 11 }} tickLine={false} />
        <YAxis domain={[0, 110]} tick={{ fill: '#6b7280', fontSize: 11 }} tickLine={false} axisLine={false} />
        <Tooltip contentStyle={TOOLTIP_STYLE} formatter={(v) => [`${v}%`, 'Load']} />
        <ReferenceLine y={90} stroke="#ef4444" strokeDasharray="4 2" label={{ value: 'Danger', fill: '#ef4444', fontSize: 10 }} />
        <ReferenceLine y={75} stroke="#f59e0b" strokeDasharray="4 2" label={{ value: 'Warning', fill: '#f59e0b', fontSize: 10 }} />
        <Line
          type="monotone" dataKey="load_pct" name="Load %"
          stroke={COLORS.load} strokeWidth={2} dot={false}
        />
      </LineChart>
    </ResponsiveContainer>
  )
}

// ── Energy Mix Pie Chart ──────────────────────────────────────────────────────
export function EnergyMixPie({ data, height = 220 }) {
  const entries = Object.entries(data).map(([name, value]) => ({ name, value }))

  return (
    <ResponsiveContainer width="100%" height={height}>
      <PieChart>
        <Pie
          data={entries}
          cx="50%" cy="50%"
          innerRadius={55} outerRadius={85}
          paddingAngle={3}
          dataKey="value"
          label={({ name, value }) => `${name} ${value.toFixed(0)}%`}
          labelLine={{ stroke: '#4b5563', strokeWidth: 1 }}
        >
          {entries.map((_, i) => (
            <Cell key={i} fill={PIE_PALETTE[i % PIE_PALETTE.length]} />
          ))}
        </Pie>
        <Tooltip contentStyle={TOOLTIP_STYLE} formatter={(v) => [`${v.toFixed(1)}%`, '']} />
      </PieChart>
    </ResponsiveContainer>
  )
}

// ── Forecast Bar Chart ────────────────────────────────────────────────────────
export function ForecastBarChart({ data, height = 280 }) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data} margin={{ top: 4, right: 16, left: 0, bottom: 4 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
        <XAxis dataKey="date" tick={{ fill: '#6b7280', fontSize: 11 }} tickLine={false} />
        <YAxis tick={{ fill: '#6b7280', fontSize: 11 }} tickLine={false} axisLine={false} />
        <Tooltip contentStyle={TOOLTIP_STYLE} />
        <Legend iconType="square" iconSize={8} wrapperStyle={{ fontSize: 12, color: '#9ca3af' }} />
        <Bar dataKey="predicted_demand_mwh" name="Demand (MWh)" fill={COLORS.demand} radius={[4, 4, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  )
}

// ── SDG Radar Chart ───────────────────────────────────────────────────────────
export function SDGRadarChart({ data, height = 280 }) {
  const entries = Object.entries(data).map(([metric, value]) => ({ metric, value }))

  return (
    <ResponsiveContainer width="100%" height={height}>
      <RadarChart data={entries}>
        <PolarGrid stroke="#374151" />
        <PolarAngleAxis dataKey="metric" tick={{ fill: '#9ca3af', fontSize: 11 }} />
        <Radar
          name="Score" dataKey="value"
          stroke="#22c55e" fill="#22c55e" fillOpacity={0.25} strokeWidth={2}
        />
        <Tooltip contentStyle={TOOLTIP_STYLE} />
      </RadarChart>
    </ResponsiveContainer>
  )
}

// ── Model Metrics Bar Chart ───────────────────────────────────────────────────
export function ModelMetricsChart({ metrics, metricKey = 'rmse', height = 260 }) {
  const data = Object.entries(metrics)
    .filter(([, m]) => m[metricKey] !== undefined && m[metricKey] < 9000)
    .map(([name, m]) => ({ name, value: parseFloat(m[metricKey].toFixed(4)) }))

  const modelColors = Object.values(COLORS)

  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data} margin={{ top: 4, right: 16, left: 0, bottom: 4 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
        <XAxis dataKey="name" tick={{ fill: '#6b7280', fontSize: 11 }} tickLine={false} />
        <YAxis tick={{ fill: '#6b7280', fontSize: 11 }} tickLine={false} axisLine={false} />
        <Tooltip contentStyle={TOOLTIP_STYLE} />
        <Bar dataKey="value" name={metricKey.toUpperCase()} radius={[4, 4, 0, 0]}>
          {data.map((_, i) => (
            <Cell key={i} fill={modelColors[i % modelColors.length]} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  )
}

// ── Feature Importance Bar Chart ──────────────────────────────────────────────
export function FeatureImportanceChart({ features, height = 320 }) {
  const data = features.slice(0, 12).map((f) => ({
    feature: f.feature.replace('ALLSKY_SFC_', '').replace('_', ' ').slice(0, 16),
    importance: parseFloat((f.importance * 100).toFixed(2)),
  }))

  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data} layout="vertical" margin={{ top: 4, right: 32, left: 80, bottom: 4 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" horizontal={false} />
        <XAxis type="number" tick={{ fill: '#6b7280', fontSize: 11 }} tickLine={false} axisLine={false} />
        <YAxis
          type="category" dataKey="feature"
          tick={{ fill: '#9ca3af', fontSize: 11 }} tickLine={false} axisLine={false} width={78}
        />
        <Tooltip contentStyle={TOOLTIP_STYLE} formatter={(v) => [`${v}%`, 'Importance']} />
        <Bar dataKey="importance" fill={COLORS.demand} radius={[0, 4, 4, 0]} />
      </BarChart>
    </ResponsiveContainer>
  )
}

// ── Multi-model Predictions Bar Chart ────────────────────────────────────────
export function PredictionComparisonChart({ predictions, height = 220 }) {
  const modelColorMap = {
    xgboost: COLORS.xgboost, lightgbm: COLORS.lightgbm,
    rf: COLORS.rf, dt: COLORS.dt, lstm: COLORS.lstm, hybrid: COLORS.hybrid,
  }
  const data = Object.entries(predictions).map(([model, value]) => ({
    model: model.toUpperCase(),
    value: parseFloat(value.toFixed(2)),
    fill: modelColorMap[model] || '#6b7280',
  }))

  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data} margin={{ top: 4, right: 16, left: 0, bottom: 4 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
        <XAxis dataKey="model" tick={{ fill: '#6b7280', fontSize: 11 }} tickLine={false} />
        <YAxis tick={{ fill: '#6b7280', fontSize: 11 }} tickLine={false} axisLine={false} />
        <Tooltip contentStyle={TOOLTIP_STYLE} formatter={(v) => [`${v} kWh/day`, 'Prediction']} />
        <Bar dataKey="value" name="Prediction" radius={[4, 4, 0, 0]}>
          {data.map((entry, i) => (
            <Cell key={i} fill={entry.fill} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  )
}

// ── SDG City Comparison Bar Chart ─────────────────────────────────────────────
export function SDGCityChart({ cities, height = 280 }) {
  const data = cities.map((c) => ({
    city: c.city,
    sdg_score: parseFloat(c.sdg_progress_score.toFixed(1)),
    renewable: parseFloat(c.renewable_share_pct.toFixed(1)),
  }))

  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data} margin={{ top: 4, right: 16, left: 0, bottom: 4 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
        <XAxis dataKey="city" tick={{ fill: '#6b7280', fontSize: 11 }} tickLine={false} />
        <YAxis tick={{ fill: '#6b7280', fontSize: 11 }} tickLine={false} axisLine={false} />
        <Tooltip contentStyle={TOOLTIP_STYLE} />
        <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12, color: '#9ca3af' }} />
        <Bar dataKey="sdg_score" name="SDG Score" fill={COLORS.demand} radius={[4, 4, 0, 0]} />
        <Bar dataKey="renewable" name="Renewable %" fill={COLORS.renewable} radius={[4, 4, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  )
}
