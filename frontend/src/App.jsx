import { lazy } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { useEffect } from 'react'
import AppShell from './components/AppShell'
import Landing from './pages/Landing'

// App pages are code-split so the landing page loads fast; charts and the map load on demand.
const Overview = lazy(() => import('./pages/Overview.jsx'))
const Operations = lazy(() => import('./pages/Operations.jsx'))
const Maintenance = lazy(() => import('./pages/Maintenance.jsx'))
const Financial = lazy(() => import('./pages/Financial.jsx'))
const Esg = lazy(() => import('./pages/Esg.jsx'))
const Weather = lazy(() => import('./pages/Weather.jsx'))
const DigitalTwin = lazy(() => import('./pages/DigitalTwin.jsx'))
const Copilot = lazy(() => import('./pages/Copilot.jsx'))
const Reports = lazy(() => import('./pages/Reports.jsx'))
const DataCenter = lazy(() => import('./pages/DataCenter.jsx'))

function ScrollTop() {
  const { pathname } = useLocation()
  // Braces matter: newer browsers return a Promise from scroll methods, and React treats any returned value as a cleanup function.
  useEffect(() => { window.scrollTo(0, 0) }, [pathname])
  return null
}

export default function App() {
  return (
    <>
      <ScrollTop />
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/app" element={<AppShell />}>
          <Route index element={<Overview />} />
          <Route path="operations" element={<Operations />} />
          <Route path="maintenance" element={<Maintenance />} />
          <Route path="financial" element={<Financial />} />
          <Route path="esg" element={<Esg />} />
          <Route path="weather" element={<Weather />} />
          <Route path="twin" element={<DigitalTwin />} />
          <Route path="copilot" element={<Copilot />} />
          <Route path="reports" element={<Reports />} />
          <Route path="data" element={<DataCenter />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  )
}
