import React, { useState } from 'react'
import { BrowserRouter, Routes, Route, NavLink, Navigate } from 'react-router-dom'
import {
  LayoutDashboard,
  TrendingUp,
  BrainCircuit,
  Leaf,
  Zap,
  Menu,
  X,
  Activity,
} from 'lucide-react'
import clsx from 'clsx'

import Dashboard    from './pages/Dashboard.jsx'
import ForecastPage from './pages/ForecastPage.jsx'
import MLMetrics    from './pages/MLMetrics.jsx'
import SDGImpact    from './pages/SDGImpact.jsx'
import PredictPage  from './pages/PredictPage.jsx'

const NAV = [
  { to: '/dashboard', label: 'Dashboard',  icon: LayoutDashboard },
  { to: '/forecast',  label: 'Forecast',   icon: TrendingUp },
  { to: '/predict',   label: 'Predict',    icon: Activity },
  { to: '/ml',        label: 'ML Metrics', icon: BrainCircuit },
  { to: '/sdg',       label: 'SDG Impact', icon: Leaf },
]

function Sidebar({ open, onClose }) {
  return (
    <>
      {/* Overlay */}
      {open && (
        <div
          className="fixed inset-0 bg-black/60 z-20 lg:hidden"
          onClick={onClose}
        />
      )}

      <aside
        className={clsx(
          'fixed top-0 left-0 h-full w-64 bg-gray-900 border-r border-gray-800 z-30 flex flex-col',
          'transition-transform duration-300',
          open ? 'translate-x-0' : '-translate-x-full',
          'lg:translate-x-0 lg:static lg:z-auto',
        )}
      >
        {/* Brand */}
        <div className="flex items-center gap-3 px-5 py-5 border-b border-gray-800">
          <div className="w-9 h-9 rounded-lg bg-brand-600 flex items-center justify-center">
            <Zap className="w-5 h-5 text-white" />
          </div>
          <div>
            <p className="font-bold text-white text-sm leading-none">SmartGrid</p>
            <p className="text-xs text-brand-400 mt-0.5">SDG 7 Analytics</p>
          </div>
          <button className="ml-auto lg:hidden text-gray-400" onClick={onClose}>
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Nav */}
        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {NAV.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              onClick={onClose}
              className={({ isActive }) =>
                clsx(
                  'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors',
                  isActive
                    ? 'bg-brand-600/20 text-brand-400 border border-brand-700/40'
                    : 'text-gray-400 hover:text-white hover:bg-gray-800',
                )
              }
            >
              <Icon className="w-4 h-4 flex-shrink-0" />
              {label}
            </NavLink>
          ))}
        </nav>

        {/* Footer */}
        <div className="px-5 py-4 border-t border-gray-800 text-xs text-gray-600">
          <p>Smart Grid Analytics v1.0</p>
          <p className="mt-0.5">© 2025 SDG 7 Platform</p>
        </div>
      </aside>
    </>
  )
}

function TopBar({ onMenuClick }) {
  return (
    <header className="h-14 border-b border-gray-800 flex items-center px-4 gap-4 bg-gray-950/80 backdrop-blur sticky top-0 z-10">
      <button
        className="lg:hidden text-gray-400 hover:text-white"
        onClick={onMenuClick}
      >
        <Menu className="w-5 h-5" />
      </button>
      <div className="flex items-center gap-2 text-sm text-gray-400">
        <Zap className="w-4 h-4 text-brand-400" />
        <span>Smart Grid Analytics & Forecasting System</span>
      </div>
      <div className="ml-auto">
        <span className="badge-green">SDG 7 — Clean Energy</span>
      </div>
    </header>
  )
}

export default function App() {
  const [sidebarOpen, setSidebarOpen] = useState(false)

  return (
    <BrowserRouter>
      <div className="flex h-screen overflow-hidden">
        <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />

        <div className="flex-1 flex flex-col overflow-hidden">
          <TopBar onMenuClick={() => setSidebarOpen(true)} />

          <main className="flex-1 overflow-y-auto p-4 lg:p-6">
            <Routes>
              <Route path="/" element={<Navigate to="/dashboard" replace />} />
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/forecast"  element={<ForecastPage />} />
              <Route path="/predict"   element={<PredictPage />} />
              <Route path="/ml"        element={<MLMetrics />} />
              <Route path="/sdg"       element={<SDGImpact />} />
            </Routes>
          </main>
        </div>
      </div>
    </BrowserRouter>
  )
}
