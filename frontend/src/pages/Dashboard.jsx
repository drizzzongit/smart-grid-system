import React, { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  Zap, Activity, Battery, Thermometer, Wind, AlertTriangle,
} from 'lucide-react'

import { fetchGridHealth, fetchHealth } from '../api/client.js'
import {
  KPICard, LoadingBlock, ErrorBlock, AlertPanel,
  ScoreGauge, CitySelector, TimeRangeToggle,
  SectionHeader, PageHeader,
} from '../components/UI.jsx'
import {
  DemandSupplyChart, LoadChart, EnergyMixPie,
} from '../components/Charts.jsx'
import TrainingPanel from '../components/TrainingPanel.jsx'

export default function Dashboard() {
  const [city, setCity] = useState('Pune')
  const [timeRange, setTimeRange] = useState('24h')

  const { data: healthData } = useQuery({
    queryKey: ['api-health'],
    queryFn: fetchHealth,
    refetchInterval: 60_000,
  })

  const {
    data: gridData,
    isLoading,
    error,
    refetch,
  } = useQuery({
    queryKey: ['grid-health', city, timeRange],
    queryFn: () => fetchGridHealth(city, timeRange),
    refetchInterval: 30_000,
  })

  const grid = gridData?.data

  return (
    <div className="space-y-6">
      <PageHeader
        title="Grid Health Dashboard"
        subtitle="Real-time grid analytics and energy monitoring"
      />

      {/* Controls */}
      <div className="flex flex-wrap items-center gap-3">
        <CitySelector value={city} onChange={setCity} />
        <TimeRangeToggle value={timeRange} onChange={setTimeRange} />
        <button className="btn-secondary text-xs" onClick={() => refetch()}>
          ↻ Refresh
        </button>
        {healthData?.data?.is_trained ? (
          <span className="badge-green">Models Ready</span>
        ) : (
          <span className="badge-yellow">⚠ Models not trained</span>
        )}
      </div>

      {isLoading && <LoadingBlock message="Loading grid data…" />}
      {error && <ErrorBlock message={error.message} />}

      {grid && (
        <>
          {/* KPI Row */}
          <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-4">
            <KPICard
              title="Grid Score"
              value={grid.scores.grid_score.toFixed(1)}
              unit="/100"
              subtitle="Overall health"
              color="green"
              icon={Zap}
            />
            <KPICard
              title="Total Demand"
              value={(grid.summary.total_demand_mwh / 1000).toFixed(1)}
              unit="GWh"
              subtitle={timeRange}
              color="blue"
              icon={Activity}
            />
            <KPICard
              title="Avg Load"
              value={grid.scores.avg_load_pct.toFixed(1)}
              unit="%"
              subtitle="Grid utilisation"
              color={grid.scores.avg_load_pct > 90 ? 'red' : grid.scores.avg_load_pct > 75 ? 'yellow' : 'green'}
              icon={Battery}
            />
            <KPICard
              title="Renewable Share"
              value={grid.summary.renewable_share_pct.toFixed(1)}
              unit="%"
              subtitle="Of total supply"
              color="green"
              icon={Wind}
            />
            <KPICard
              title="Imbalance"
              value={grid.scores.imbalance_pct.toFixed(2)}
              unit="%"
              subtitle="Supply-demand gap"
              color={grid.scores.imbalance_pct > 5 ? 'red' : 'yellow'}
              icon={Thermometer}
            />
            <KPICard
              title="Active Alerts"
              value={grid.summary.n_alerts}
              subtitle={`${grid.summary.n_peaks} peak events`}
              color={grid.summary.n_alerts > 0 ? 'red' : 'green'}
              icon={AlertTriangle}
            />
          </div>

          {/* Charts Row 1 */}
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
            <div className="card xl:col-span-2">
              <SectionHeader title="Demand vs Supply vs Renewable" />
              <DemandSupplyChart data={grid.timeseries} />
            </div>
            <div className="card">
              <SectionHeader title="Energy Mix" />
              <EnergyMixPie data={grid.energy_mix} />
              <div className="mt-2 space-y-1">
                {Object.entries(grid.energy_mix).map(([k, v]) => (
                  <div key={k} className="flex justify-between text-xs text-gray-400">
                    <span className="capitalize">{k}</span>
                    <span className="text-white font-medium">{v.toFixed(1)}%</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Charts Row 2 */}
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
            <div className="card">
              <SectionHeader title="Grid Load %" />
              <LoadChart data={grid.timeseries} />
            </div>

            <div className="card">
              <SectionHeader title="Health Scores" />
              <div className="space-y-3">
                <ScoreGauge label="Grid Score"    value={grid.scores.grid_score} />
                <ScoreGauge label="Load Score"    value={grid.scores.load_score} />
                <ScoreGauge label="Balance Score" value={grid.scores.balance_score} />
                <ScoreGauge label="Ramp Score"    value={grid.scores.ramp_score} />
                <ScoreGauge label="Voltage Score" value={grid.scores.voltage_score} />
              </div>
              <div className="mt-4 grid grid-cols-2 gap-2 text-xs">
                <div className="bg-gray-800 rounded-lg p-2">
                  <p className="text-gray-400">D/S Ratio</p>
                  <p className="text-white font-semibold">{grid.scores.demand_supply_ratio.toFixed(4)}</p>
                </div>
                <div className="bg-gray-800 rounded-lg p-2">
                  <p className="text-gray-400">Imbalance</p>
                  <p className="text-white font-semibold">{grid.scores.imbalance_pct.toFixed(3)}%</p>
                </div>
              </div>
            </div>
          </div>

          {/* Alerts */}
          <div className="card">
            <SectionHeader title={`Alerts (${grid.summary.n_alerts})`} />
            <AlertPanel alerts={grid.alerts} />
          </div>
        </>
      )}

      {/* Training Panel */}
      <TrainingPanel />
    </div>
  )
}
