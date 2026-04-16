import React, { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { Activity, ChevronDown, ChevronUp, Cpu, Star, Percent } from 'lucide-react'
import { predictSingle } from '../api/client.js'
import {
  LoadingBlock, ErrorBlock, PageHeader, ModelBadge,
} from '../components/UI.jsx'
import { PredictionComparisonChart } from '../components/Charts.jsx'

// Default values representing a typical Pune summer day
const DEFAULTS = {
  ALLSKY_SFC_SW_DWN:    5.2,
  CLRSKY_SFC_SW_DWN:    6.1,
  ALLSKY_SFC_SW_DIFF:   1.8,
  T2M:                 28.5,
  T2MDEW:              20.1,
  WB2M:                24.3,
  RH2M:                65.0,
  QV2M:                18.5,
  PRECTOTCORR:          2.0,
  WS10M:                3.5,
  WD10M:              180.0,
  WS50M:                5.2,
  PS:                 100.5,
  ALLSKY_SFC_PAR_TOT:   2.8,
  ALLSKY_KD:            0.85,
  SZA:                 25.0,
  ALLSKY_SFC_ALB:       0.18,
  ALLSKY_SFC_UV_INDEX:  8.0,
  ALLSKY_SFC_UVA:      45.0,
  ALLSKY_SFC_UVB:       1.2,
  ALLSKY_SFC_SW_DNI:    4.5,
}

const FIELDS = [
  { key: 'ALLSKY_SFC_SW_DWN',  label: 'All-Sky SW Downward',       unit: 'kW-hr/m²/day', min: 0,   max: 10,   step: 0.1 },
  { key: 'CLRSKY_SFC_SW_DWN',  label: 'Clear-Sky SW Downward',     unit: 'kW-hr/m²/day', min: 0,   max: 12,   step: 0.1 },
  { key: 'ALLSKY_SFC_SW_DIFF', label: 'All-Sky SW Diffuse',        unit: 'kW-hr/m²/day', min: 0,   max: 5,    step: 0.1 },
  { key: 'T2M',                label: 'Temperature (2m)',           unit: '°C',            min: -10, max: 50,   step: 0.5 },
  { key: 'T2MDEW',             label: 'Dew Point (2m)',             unit: '°C',            min: -20, max: 35,   step: 0.5 },
  { key: 'WB2M',               label: 'Wet Bulb Temp (2m)',         unit: '°C',            min: -10, max: 40,   step: 0.5 },
  { key: 'RH2M',               label: 'Relative Humidity (2m)',     unit: '%',             min: 0,   max: 100,  step: 1   },
  { key: 'QV2M',               label: 'Specific Humidity (2m)',     unit: 'g/kg',          min: 0,   max: 30,   step: 0.5 },
  { key: 'PRECTOTCORR',        label: 'Precipitation',              unit: 'mm/day',        min: 0,   max: 200,  step: 0.5 },
  { key: 'WS10M',              label: 'Wind Speed (10m)',           unit: 'm/s',           min: 0,   max: 25,   step: 0.1 },
  { key: 'WD10M',              label: 'Wind Direction (10m)',       unit: 'deg',           min: 0,   max: 360,  step: 5   },
  { key: 'WS50M',              label: 'Wind Speed (50m)',           unit: 'm/s',           min: 0,   max: 30,   step: 0.1 },
  { key: 'PS',                 label: 'Surface Pressure',           unit: 'kPa',           min: 60,  max: 110,  step: 0.1 },
  { key: 'ALLSKY_SFC_PAR_TOT', label: 'All-Sky Insolation',        unit: 'kW-hr/m²/day',  min: 0,   max: 5,    step: 0.1 },
  { key: 'ALLSKY_KD',          label: 'Clearness Index',           unit: '—',             min: 0,   max: 1,    step: 0.01 },
  { key: 'SZA',                label: 'Solar Zenith Angle',         unit: 'deg',           min: 0,   max: 90,   step: 1   },
  { key: 'ALLSKY_SFC_ALB',     label: 'Surface Albedo',            unit: '—',             min: 0,   max: 1,    step: 0.01 },
  { key: 'ALLSKY_SFC_UV_INDEX',label: 'UV Index',                  unit: '—',             min: 0,   max: 20,   step: 0.1 },
  { key: 'ALLSKY_SFC_UVA',     label: 'UVA Irradiance',            unit: 'W/m²',          min: 0,   max: 100,  step: 0.5 },
  { key: 'ALLSKY_SFC_UVB',     label: 'UVB Irradiance',            unit: 'W/m²',          min: 0,   max: 5,    step: 0.05 },
  { key: 'ALLSKY_SFC_SW_DNI',  label: 'SW Direct Normal Irrad.',   unit: 'kW-hr/m²/day', min: 0,   max: 10,   step: 0.1 },
]

const MODEL_FULL_NAMES = {
  xgboost: 'XGBoost', lightgbm: 'LightGBM',
  rf: 'Random Forest', dt: 'Decision Tree',
  lstm: 'LSTM', hybrid: 'Hybrid (LSTM+LGB)',
}

function ConfidenceBar({ score }) {
  const pct = Math.round(score * 100)
  const color = pct >= 75 ? 'bg-brand-500' : pct >= 50 ? 'bg-yellow-500' : 'bg-red-500'
  return (
    <div className="space-y-1">
      <div className="flex justify-between text-xs text-gray-400">
        <span>Confidence</span>
        <span className="text-white font-bold">{pct}%</span>
      </div>
      <div className="h-3 bg-gray-800 rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-700 ${color}`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  )
}

export default function PredictPage() {
  const [values, setValues] = useState({ ...DEFAULTS })
  const [expanded, setExpanded] = useState(true)

  const mutation = useMutation({
    mutationFn: () => predictSingle(values),
  })

  const result = mutation.data?.data

  const update = (key, val) => setValues((prev) => ({ ...prev, [key]: parseFloat(val) }))
  const reset   = () => setValues({ ...DEFAULTS })

  return (
    <div className="space-y-6">
      <PageHeader
        title="Interactive Energy Prediction"
        subtitle="Adjust meteorological parameters and compare all model predictions"
      />

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Input Panel */}
        <div className="xl:col-span-1 space-y-4">
          <div className="card">
            <div
              className="flex items-center justify-between cursor-pointer"
              onClick={() => setExpanded((e) => !e)}
            >
              <h2 className="section-title mb-0">Input Parameters</h2>
              {expanded ? <ChevronUp className="w-5 h-5 text-gray-400" /> : <ChevronDown className="w-5 h-5 text-gray-400" />}
            </div>

            {expanded && (
              <div className="mt-4 space-y-4 max-h-[65vh] overflow-y-auto pr-1">
                {FIELDS.map((f) => (
                  <div key={f.key}>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-gray-300 font-medium">{f.label}</span>
                      <span className="text-brand-400 font-mono">
                        {values[f.key].toFixed(f.step < 0.1 ? 3 : f.step < 1 ? 2 : 1)} {f.unit}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={f.min} max={f.max} step={f.step}
                      value={values[f.key]}
                      onChange={(e) => update(f.key, e.target.value)}
                      className="w-full h-1.5 bg-gray-700 rounded-full appearance-none cursor-pointer accent-brand-600"
                    />
                    <div className="flex justify-between text-xs text-gray-600 mt-0.5">
                      <span>{f.min}</span><span>{f.max}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="flex gap-3 mt-4">
              <button
                className="btn-primary flex items-center gap-2 flex-1 justify-center"
                onClick={() => mutation.mutate()}
                disabled={mutation.isPending}
              >
                <Activity className="w-4 h-4" />
                {mutation.isPending ? 'Predicting…' : 'Predict'}
              </button>
              <button className="btn-secondary" onClick={reset}>Reset</button>
            </div>
          </div>
        </div>

        {/* Results Panel */}
        <div className="xl:col-span-2 space-y-4">
          {mutation.isPending && <LoadingBlock message="Running all models…" />}
          {mutation.isError && <ErrorBlock message={mutation.error?.message} />}

          {result && (
            <>
              {/* Best model highlight */}
              <div className="card bg-brand-900/20 border-brand-700/40">
                <div className="flex items-center gap-3 mb-3">
                  <Star className="w-5 h-5 text-brand-400" />
                  <h2 className="section-title mb-0">Best Model Prediction</h2>
                </div>
                <div className="flex items-end gap-3">
                  <p className="text-5xl font-bold text-brand-400">
                    {result.predictions[result.best_model]?.toLocaleString()}
                  </p>
                  <p className="text-gray-400 mb-1.5">kWh/day</p>
                </div>
                <div className="mt-2">
                  <ModelBadge name={result.best_model} />
                  <span className="text-xs text-gray-400 ml-2">
                    {MODEL_FULL_NAMES[result.best_model] || result.best_model}
                  </span>
                </div>
                <div className="mt-3">
                  <ConfidenceBar score={result.confidence_score} />
                </div>
              </div>

              {/* All model predictions */}
              <div className="card">
                <h2 className="section-title">All Model Predictions</h2>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-5">
                  {Object.entries(result.predictions).map(([model, val]) => (
                    <div
                      key={model}
                      className={`rounded-xl p-3 border text-center transition-all ${
                        model === result.best_model
                          ? 'border-brand-600 bg-brand-900/20'
                          : 'border-gray-700 bg-gray-800'
                      }`}
                    >
                      <ModelBadge name={model} />
                      <p className="text-xl font-bold text-white mt-2">
                        {val.toLocaleString()}
                      </p>
                      <p className="text-xs text-gray-500">kWh/day</p>
                      {model === result.best_model && (
                        <p className="text-xs text-brand-400 mt-1 font-medium">★ Best</p>
                      )}
                    </div>
                  ))}
                </div>
                <PredictionComparisonChart predictions={result.predictions} />
              </div>

              {/* Stats */}
              <div className="card">
                <h2 className="section-title">Prediction Statistics</h2>
                <div className="grid grid-cols-3 gap-3 text-sm">
                  {(() => {
                    const vals = Object.values(result.predictions)
                    const mean = vals.reduce((a, b) => a + b, 0) / vals.length
                    const std  = Math.sqrt(vals.reduce((a, b) => a + (b - mean) ** 2, 0) / vals.length)
                    const range = Math.max(...vals) - Math.min(...vals)
                    return (
                      <>
                        <div className="bg-gray-800 rounded-lg p-3">
                          <p className="text-gray-400 text-xs">Mean</p>
                          <p className="text-white font-bold">{mean.toFixed(0)} kWh</p>
                        </div>
                        <div className="bg-gray-800 rounded-lg p-3">
                          <p className="text-gray-400 text-xs">Std Dev</p>
                          <p className="text-white font-bold">{std.toFixed(1)} kWh</p>
                        </div>
                        <div className="bg-gray-800 rounded-lg p-3">
                          <p className="text-gray-400 text-xs">Range</p>
                          <p className="text-white font-bold">{range.toFixed(1)} kWh</p>
                        </div>
                      </>
                    )
                  })()}
                </div>
                <div className="mt-3">
                  <ConfidenceBar score={result.confidence_score} />
                  <p className="text-xs text-gray-500 mt-1">
                    Confidence = 0.5 × R²(best model) + 0.5 × prediction agreement across models
                  </p>
                </div>
              </div>
            </>
          )}

          {!result && !mutation.isPending && !mutation.isError && (
            <div className="card flex flex-col items-center justify-center py-16 text-center">
              <Cpu className="w-12 h-12 text-gray-700 mb-4" />
              <p className="text-gray-400 font-medium">Adjust parameters and click Predict</p>
              <p className="text-xs text-gray-600 mt-1">All 6 models will run simultaneously</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
