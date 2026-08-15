import { useEffect } from 'react'
import { Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { useApp } from '@/lib/store'
import { LoadingScreen, Toaster } from '@/components/ui'
import { CommandPalette } from '@/components/layout/CommandPalette'
import { AICopilot } from '@/components/layout/AICopilot'
import Landing from '@/pages/Landing'
import AuthPage from '@/pages/AuthPage'
import { AppLayout } from '@/components/layout/AppLayout'
import Dashboard from '@/pages/Dashboard'
import UploadPage from '@/pages/UploadPage'
import InvoicesPage from '@/pages/InvoicesPage'
import InvoiceDetailPage from '@/pages/InvoiceDetailPage'
import AnalyticsPage from '@/pages/AnalyticsPage'
import ToolsPage from '@/pages/ToolsPage'
import ToolDetailPage from '@/pages/ToolDetailPage'
import SettingsPage from '@/pages/SettingsPage'
import LeaderboardPage from '@/pages/LeaderboardPage'

function ScrollToTop() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior })
  }, [pathname])
  return null
}

function RequireAuth({ children }: { children: JSX.Element }) {
  const { user, booting } = useApp()
  const location = useLocation()
  if (booting) return <LoadingScreen label="Preparing your workspace" />
  if (!user) return <Navigate to="/auth/login" state={{ from: location.pathname }} replace />
  return children
}

export default function App() {
  const boot = useApp((s) => s.boot)
  useEffect(() => {
    boot()
  }, [boot])

  return (
    <>
      <ScrollToTop />
      <div className="aurora" aria-hidden="true" />
      <div className="noise" aria-hidden="true" />
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/auth/login" element={<AuthPage mode="login" />} />
        <Route path="/auth/signup" element={<AuthPage mode="signup" />} />
        <Route
          path="/*"
          element={
            <RequireAuth>
              <AppLayout />
            </RequireAuth>
          }
        >
          <Route path="dashboard" element={<Dashboard />} />
          <Route path="upload" element={<UploadPage />} />
          <Route path="invoices" element={<InvoicesPage />} />
          <Route path="invoices/:id" element={<InvoiceDetailPage />} />
          <Route path="analytics" element={<AnalyticsPage />} />
          <Route path="tools" element={<ToolsPage />} />
          <Route path="tools/:slug" element={<ToolDetailPage />} />
          <Route path="leaderboard" element={<LeaderboardPage />} />
          <Route path="settings" element={<SettingsPage />} />
          <Route path="settings/:tab" element={<SettingsPage />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <Toaster />
      <CommandPalette />
      <AICopilot />
    </>
  )
}
