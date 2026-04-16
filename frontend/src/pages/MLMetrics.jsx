import React, { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { BrainCircuit, Target, TrendingDown, BarChart3, Award } from 'lucide-react'
import { fetchModelMetrics, fetchFeatureImportance } from '../api/client.js'
import {
  LoadingBlock, ErrorBlock, PageHeader, SectionHeader, ModelBadge,
} from '../components/UI.jsx'
import { ModelMetricsChart, FeatureImportanceChart } from '../components/Charts.jsx'
import TrainingPanel from '../components/TrainingPanel.jsx'

const METRIC_KEYS = ['rmse', 'mae', 'mape', 'r2']
const METRIC_LABELS = { rmse: 'RMSE', mae: 'MAE', mape: 'MAPE (%)', r2: 'R²' }

function MetricCell({ value, metricKey, isBest }) {
  if (value === undefined || value === null || value > 9000) {
    return <td className="px-4 py-3 text-gray-600 text-sm">—</td>
  }
  const good = metricKey === 'r2' ? value >= 0.8 : value < 50
  return (
    <td className={`px-4 py-3 text-sm font-mono ${isBest ? 'text-brand-300 font-bold' : 'text-gray-300'}`}>
      {value.toFixed(4)}
      {isBest && <span className="ml-1 text-xs text-brand-500">★</span>}
    </td>
  )
}

export default function MLMetrics() {
  const [activeMetric, setActiveMetric] = useState('rmse')

  const {
    data: metricsData, isLoading: ml, error: me,
  } = useQuery({
    queryKey: ['model-metrics'],
    queryFn: fetchModelMetrics,
  })

  const {
    data: fiData, isLoading: fl, error: fe,
  } = useQuery({
    queryKey: ['feature-importance'],
    queryFn: fetchFeatureImportance,
  })

  const metrics    = metricsData?.data?.metrics || {}
  const bestModel  = metricsData?.data?.best_model
  const topFeatures = fiData?.data?.top_features || []

  // Find best value per metric column
  const bestValues = {}
  METRIC_KEYS.forEach((mk) => {
    let best = mk === 'r2' ? -Infinity : Infinity
    Object.entries(metrics).forEach(([, m]) => {
      const v = m[mk]
      if (v !== undefined && v < 9000) {
        if (mk === 'r2' ? v > best : v < best) best = v
      }
    })
    bestValues[mk] = best
  })

  const modelEntries = Object.entries(metrics).filter(([, m]) => !m.error || m.rmse < 9000)

  return (
    <div className="space-y-6">
      <PageHeader
        title="ML Model Metrics"
        subtitle="Performance comparison across all trained models"
      />

      {ml && <LoadingBlock message="Loading model metrics…" />}
      {me && <ErrorBlock message={me.message} />}

      {!ml && !me && modelEntries.length === 0 && (
        <div className="card text-center py-10">
          <BrainCircuit className="w-12 h-12 text-gray-600 mx-auto mb-3" />
          <p className="text-gray-400 font-medium">No trained models found</p>
          <p className="text-sm text-gray-600 mt-1">
            Upload a dataset and train models using the panel below.
          </p>
        </div>
      )}

      {modelEntries.length > 0 && (
        <>
          {/* Summary KPIs */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="kpi-card">
              <p className="label">Best Model</p>
              <p className="text-2xl font-bold text-brand-400 mt-1 uppercase">
                {bestModel || '—'}
              </p>
              <p className="text-xs text-gray-500 mt-1">Lowest RMSE + highest R²</p>
            </div>
            <div className="kpi-card">
              <p className="label">Models Trained</p>
              <p className="text-2xl font-bold text-white mt-1">{modelEntries.length}</p>
              <p className="text-xs text-gray-500 mt-1">Out of 6 configured</p>
            </div>
            <div className="kpi-card">
              <p className="label">Best RMSE</p>
              <p className="text-2xl font-bold text-yellow-400 mt-1">
                {isFinite(bestValues.rmse) ? bestValues.rmse.toFixed(3) : '—'}
              </p>
            </div>
            <div className="kpi-card">
              <p className="label">Best R²</p>
              <p className="text-2xl font-bold text-brand-400 mt-1">
                {isFinite(bestValues.r2) ? bestValues.r2.toFixed(4) : '—'}
              </p>
            </div>
          </div>

          {/* Metrics Table */}
          <div className="card overflow-x-auto">
            <SectionHeader title="Model Comparison Table" />
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-gray-800">
                  <th className="px-4 py-3 text-xs font-semibold text-gray-400 uppercase">Model</th>
                  {METRIC_KEYS.map((mk) => (
                    <th key={mk} className="px-4 py-3 text-xs font-semibold text-gray-400 uppercase">
                      {METRIC_LABELS[mk]}
                    </th>
                  ))}
                  <th className="px-4 py-3 text-xs font-semibold text-gray-400 uppercase">Status</th>
                </tr>
              </thead>
              <tbody>
                {modelEntries.map(([name, m]) => (
                  <tr key={name} className="border-b border-gray-800/50 hover:bg-gray-800/30">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <ModelBadge name={name} />
                        {name === bestModel && (
                          <Award className="w-4 h-4 text-brand-400" />
                        )}
                      </div>
                    </td>
                    {METRIC_KEYS.map((mk) => (
                      <MetricCell
                        key={mk}
                        value={m[mk]}
                        metricKey={mk}
                        isBest={m[mk] !== undefined && Math.abs(m[mk] - bestValues[mk]) < 1e-8}
                      />
                    ))}
                    <td className="px-4 py-3">
                      {m.error
                        ? <span className="badge-red">Failed</span>
                        : <span className="badge-green">OK</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Chart toggle */}
          <div className="card">
            <div className="flex items-center gap-3 mb-4">
              <h2 className="section-title mb-0">Metric Visualisation</h2>
              <div className="flex bg-gray-800 rounded-lg p-1 gap-1">
                {METRIC_KEYS.map((mk) => (
                  <button
                    key={mk}
                    onClick={() => setActiveMetric(mk)}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                      activeMetric === mk ? 'bg-brand-600 text-white' : 'text-gray-400 hover:text-white'
                    }`}
                  >
                    {METRIC_LABELS[mk]}
                  </button>
                ))}
              </div>
            </div>
            <ModelMetricsChart metrics={metrics} metricKey={activeMetric} />
            <p className="text-xs text-gray-500 mt-2">
              {activeMetric === 'r2' ? 'Higher is better' : 'Lower is better'}
            </p>
          </div>

          {/* Feature Importance */}
          {fl && <LoadingBlock message="Loading feature importance…" />}
          {fe && <ErrorBlock message={fe.message} />}
          {topFeatures.length > 0 && (
            <div className="card">
              <SectionHeader title={`Feature Importance — ${fiData?.data?.best_model?.toUpperCase() || 'Best Model'}`} />
              <FeatureImportanceChart features={topFeatures} />
            </div>
          )}
        </>
      )}

      {/* Training panel always visible */}
      <TrainingPanel />
    </div>
  )
}
