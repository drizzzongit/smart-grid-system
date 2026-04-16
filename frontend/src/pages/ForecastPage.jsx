import React, { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { TrendingUp, Calendar, Zap, Sun } from 'lucide-react'
import { fetchForecast } from '../api/client.js'
import {
  KPICard, LoadingBlock, ErrorBlock,
  CitySelector, SectionHeader, PageHeader,
} from '../components/UI.jsx'
import { ForecastBarChart, DemandSupplyChart } from '../components/Charts.jsx'

const DAYS_OPTIONS = [3, 7, 14, 30]

export default function ForecastPage() {
  const [city, setCity]       = useState('Pune')
  const [days, setDays]       = useState(7)
  const [selectedDay, setSelectedDay] = useState(null)

  const { data, isLoading, error } = useQuery({
    queryKey: ['forecast', city, days],
    queryFn: () => fetchForecast(city, days),
  })

  const forecast = data?.data
  const forecastList = forecast?.forecast || []
  const active = selectedDay !== null ? forecastList[selectedDay] : forecastList[0]

  return (
    <div className="space-y-6">
      <PageHeader
        title="Energy Demand Forecast"
        subtitle="Multi-day demand prediction for Indian cities"
      />

      {/* Controls */}
      <div className="flex flex-wrap items-center gap-3">
        <CitySelector value={city} onChange={(v) => { setCity(v); setSelectedDay(null) }} />
        <div className="flex bg-gray-800 rounded-lg p-1 gap-1">
          {DAYS_OPTIONS.map((d) => (
            <button
              key={d}
              onClick={() => { setDays(d); setSelectedDay(null) }}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                days === d ? 'bg-brand-600 text-white' : 'text-gray-400 hover:text-white'
              }`}
            >
              {d}d
            </button>
          ))}
        </div>
      </div>

      {isLoading && <LoadingBlock message="Generating forecast…" />}
      {error && <ErrorBlock message={error.message} />}

      {forecast && (
        <>
          {/* KPIs */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <KPICard
              title="Avg Daily Demand"
              value={(forecast.summary.average_demand_mwh / 1000).toFixed(2)}
              unit="GWh"
              color="green"
              icon={Zap}
            />
            <KPICard
              title="Total Forecast"
              value={(forecast.summary.total_demand_mwh / 1000).toFixed(1)}
              unit="GWh"
              subtitle={`Over ${days} days`}
              color="blue"
              icon={TrendingUp}
            />
            <KPICard
              title="Peak Day"
              value={forecast.summary.peak_day?.slice(5)}
              unit=""
              subtitle={`${(forecast.summary.peak_demand_mwh / 1000).toFixed(2)} GWh`}
              color="yellow"
              icon={Sun}
            />
            <KPICard
              title="Model Used"
              value={forecast.model_used?.toUpperCase() || 'SIM'}
              unit=""
              subtitle="Forecasting engine"
              color="purple"
              icon={Calendar}
            />
          </div>

          {/* Bar chart */}
          <div className="card">
            <SectionHeader title={`${days}-Day Demand Forecast — ${city}`} />
            <ForecastBarChart data={forecastList} />
            <p className="text-xs text-gray-500 mt-2">Click a day below to see hourly breakdown</p>
          </div>

          {/* Day selector */}
          <div className="flex flex-wrap gap-2">
            {forecastList.map((day, i) => (
              <button
                key={day.date}
                onClick={() => setSelectedDay(i)}
                className={`px-3 py-2 rounded-lg text-xs font-medium border transition-colors ${
                  (selectedDay === i || (selectedDay === null && i === 0))
                    ? 'bg-brand-600/20 border-brand-600 text-brand-300'
                    : 'bg-gray-800 border-gray-700 text-gray-400 hover:text-white'
                }`}
              >
                <p>{day.date?.slice(5)}</p>
                <p className="text-gray-500 font-normal">{day.day_of_week?.slice(0, 3)}</p>
              </button>
            ))}
          </div>

          {/* Hourly breakdown */}
          {active && (
            <div className="card">
              <SectionHeader
                title={`Hourly Breakdown — ${active.date} (${active.day_of_week})`}
              />
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-4">
                <div className="bg-gray-800 rounded-lg p-3 text-sm">
                  <p className="label">Daily Demand</p>
                  <p className="text-white font-bold text-lg">{(active.predicted_demand_mwh / 1000).toFixed(2)} GWh</p>
                </div>
                <div className="bg-gray-800 rounded-lg p-3 text-sm">
                  <p className="label">Peak Demand</p>
                  <p className="text-white font-bold text-lg">{active.peak_demand_mwh.toFixed(0)} MWh</p>
                </div>
                <div className="bg-gray-800 rounded-lg p-3 text-sm">
                  <p className="label">Seasonal Factor</p>
                  <p className="text-white font-bold text-lg">{active.seasonal_factor}</p>
                </div>
              </div>
              <DemandSupplyChart data={active.hourly.map(h => ({
                ...h,
                timestamp: `${String(h.hour).padStart(2,'0')}:00`,
              }))} />
            </div>
          )}
        </>
      )}
    </div>
  )
}
