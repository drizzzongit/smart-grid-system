import React, { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Leaf, Globe, Wind, Zap, TrendingUp, Lightbulb } from 'lucide-react'
import { fetchSDGScore, fetchSDGAll } from '../api/client.js'
import {
  KPICard, LoadingBlock, ErrorBlock, ScoreGauge,
  CitySelector, SectionHeader, PageHeader,
} from '../components/UI.jsx'
import { SDGRadarChart, SDGCityChart } from '../components/Charts.jsx'

export default function SDGImpact() {
  const [city, setCity] = useState('Pune')

  const {
    data: scoreData, isLoading: sl, error: se,
  } = useQuery({
    queryKey: ['sdg-score', city],
    queryFn: () => fetchSDGScore(city),
  })

  const {
    data: allData, isLoading: al, error: ae,
  } = useQuery({
    queryKey: ['sdg-all'],
    queryFn: fetchSDGAll,
  })

  const score = scoreData?.data
  const allCities = allData?.data?.cities || []

  return (
    <div className="space-y-6">
      <PageHeader
        title="SDG 7 — Clean Energy Impact"
        subtitle="Sustainable Development Goal 7: Affordable and Clean Energy tracking"
      />

      {/* City selector */}
      <CitySelector value={city} onChange={setCity} />

      {sl && <LoadingBlock message="Computing SDG scores…" />}
      {se && <ErrorBlock message={se.message} />}

      {score && (
        <>
          {/* KPIs */}
          <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-5 gap-4">
            <KPICard
              title="SDG Progress"
              value={score.sdg_progress_score.toFixed(1)}
              unit="/100"
              subtitle="Overall SDG 7 score"
              color="green"
              icon={Globe}
            />
            <KPICard
              title="Efficiency Score"
              value={score.efficiency_score.toFixed(1)}
              unit="/100"
              subtitle="Energy efficiency"
              color="blue"
              icon={Zap}
            />
            <KPICard
              title="Renewable Use"
              value={score.renewable_utilisation.toFixed(1)}
              unit="/100"
              subtitle={`${score.renewable_share_pct.toFixed(1)}% actual share`}
              color="green"
              icon={Wind}
            />
            <KPICard
              title="Carbon Savings"
              value={score.carbon_savings_estimate_tco2.toFixed(0)}
              unit="tCO₂"
              subtitle="vs coal baseline"
              color="purple"
              icon={Leaf}
            />
            <KPICard
              title="Grid Status"
              value={score.grid_status_score.toFixed(1)}
              unit="/100"
              subtitle="Grid health"
              color="yellow"
              icon={TrendingUp}
            />
          </div>

          {/* Charts row */}
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
            <div className="card">
              <SectionHeader title="SDG 7 Radar — Performance Profile" />
              <SDGRadarChart data={score.radar_metrics} />
            </div>

            <div className="card">
              <SectionHeader title="Score Breakdown" />
              <div className="space-y-3">
                <ScoreGauge label="SDG Progress"        value={score.sdg_progress_score} />
                <ScoreGauge label="Efficiency"          value={score.efficiency_score} />
                <ScoreGauge label="Renewable Utilisation" value={score.renewable_utilisation} />
                <ScoreGauge label="Grid Status"         value={score.grid_status_score} />
              </div>

              <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
                <div className="bg-gray-800 rounded-lg p-3">
                  <p className="text-gray-400 text-xs mb-1">Renewable Share</p>
                  <p className="text-white font-bold">{score.renewable_share_pct.toFixed(1)}%</p>
                  <p className="text-gray-500 text-xs">Target: {score.target_renewable_pct}%</p>
                </div>
                <div className="bg-gray-800 rounded-lg p-3">
                  <p className="text-gray-400 text-xs mb-1">Carbon Saved</p>
                  <p className="text-white font-bold">{score.carbon_savings_estimate_tco2.toFixed(1)} tCO₂</p>
                  <p className="text-gray-500 text-xs">24-hour period</p>
                </div>
              </div>
            </div>
          </div>

          {/* Suggestions */}
          <div className="card">
            <SectionHeader title="Optimisation Suggestions" />
            <div className="space-y-3">
              {score.optimization_suggestions.map((s, i) => (
                <div key={i} className="flex items-start gap-3 p-3 bg-gray-800 rounded-lg text-sm">
                  <Lightbulb className="w-4 h-4 mt-0.5 flex-shrink-0 text-yellow-400" />
                  <p className="text-gray-300">{s}</p>
                </div>
              ))}
            </div>
          </div>
        </>
      )}

      {/* All Cities Comparison */}
      <div className="card">
        <SectionHeader title="All Cities — SDG 7 Comparison" />
        {al && <LoadingBlock message="Loading city data…" />}
        {ae && <ErrorBlock message={ae.message} />}
        {allCities.length > 0 && (
          <>
            <SDGCityChart cities={allCities} />
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-gray-800">
                    <th className="px-4 py-2 text-xs font-semibold text-gray-400 uppercase">City</th>
                    <th className="px-4 py-2 text-xs font-semibold text-gray-400 uppercase">SDG Score</th>
                    <th className="px-4 py-2 text-xs font-semibold text-gray-400 uppercase">Renewable %</th>
                    <th className="px-4 py-2 text-xs font-semibold text-gray-400 uppercase">Efficiency</th>
                    <th className="px-4 py-2 text-xs font-semibold text-gray-400 uppercase">Carbon Saved</th>
                    <th className="px-4 py-2 text-xs font-semibold text-gray-400 uppercase">Grid Status</th>
                  </tr>
                </thead>
                <tbody>
                  {allCities.map((c) => (
                    <tr
                      key={c.city}
                      className={`border-b border-gray-800/50 hover:bg-gray-800/30 cursor-pointer ${c.city === city ? 'bg-brand-900/10' : ''}`}
                      onClick={() => setCity(c.city)}
                    >
                      <td className="px-4 py-2 text-white font-medium">{c.city}</td>
                      <td className="px-4 py-2">
                        <span className={c.sdg_progress_score >= 70 ? 'text-brand-400' : c.sdg_progress_score >= 50 ? 'text-yellow-400' : 'text-red-400'}>
                          {c.sdg_progress_score.toFixed(1)}
                        </span>
                      </td>
                      <td className="px-4 py-2 text-gray-300">{c.renewable_share_pct.toFixed(1)}%</td>
                      <td className="px-4 py-2 text-gray-300">{c.efficiency_score.toFixed(1)}</td>
                      <td className="px-4 py-2 text-gray-300">{c.carbon_savings_estimate_tco2.toFixed(0)} t</td>
                      <td className="px-4 py-2 text-gray-300">{c.grid_status_score.toFixed(1)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
