import React, { useEffect, useState } from 'react'
import { BrowserRouter as Router, Routes, Route, Link, useNavigate } from 'react-router-dom'
import TicketGeneratorPage from './pages/TicketGeneratorPage'
import StaffPanelPage from './pages/StaffPanelPage'
import DisplayScreenPage from './pages/DisplayScreenPage'
import './styles/global.css'

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/ticket-generator" element={<TicketGeneratorPage />} />
        <Route path="/staff-panel" element={<StaffPanelPage />} />
        <Route path="/display" element={<DisplayScreenPage />} />
      </Routes>
    </Router>
  )
}

function LandingPage() {
  const navigate = useNavigate()
  const [time, setTime] = useState(new Date())

  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000)
    return () => clearInterval(timer)
  }, [])

  const modules = [
    {
      path: '/ticket-generator',
      icon: '🎫',
      title: 'Ticket Generator',
      subtitle: 'Issue new tickets',
      description: 'Front desk operations',
      color: 'from-blue-600 to-blue-700'
    },
    {
      path: '/staff-panel',
      icon: '👥',
      title: 'Staff Panel',
      subtitle: 'Counter operations',
      description: 'Service management',
      color: 'from-green-600 to-green-700'
    },
    {
      path: '/display',
      icon: '📺',
      title: 'Display Screen',
      subtitle: 'Waiting area',
      description: 'Real-time updates',
      color: 'from-purple-600 to-purple-700'
    }
  ]

  return (
    <div className="landing-page">
      <div className="landing-background">
        <div className="background-blob blob-1"></div>
        <div className="background-blob blob-2"></div>
        <div className="background-blob blob-3"></div>
      </div>

      <div className="landing-container">
        <div className="landing-header">
          <div className="compass-logo-large">
            <img src="/2.png" alt="COMPASS Logo" className="logo-img-large" />
          </div>
          <h1 className="landing-title">COMPASS</h1>
          <p className="landing-subtitle">Queue Management System</p>
          <p className="landing-version">v1.0.0 • Production Ready</p>
          
          <div className="clock-display">
            {time.toLocaleTimeString('en-US', { hour12: true })}
          </div>
        </div>

        <div className="landing-modules">
          {modules.map(module => (
            <div
              key={module.path}
              className={`module-card module-card-${module.color}`}
              onClick={() => navigate(module.path)}
            >
              <div className="module-icon">{module.icon}</div>
              <h2 className="module-title">{module.title}</h2>
              <p className="module-description">{module.description}</p>
              <p className="module-subtitle">{module.subtitle}</p>
              <div className="module-arrow">→</div>
            </div>
          ))}
        </div>

        <div className="landing-features">
          <div className="feature-item">
            <span className="feature-emoji">⚡</span>
            <span className="feature-text">Real-time Sync</span>
          </div>
          <div className="feature-item">
            <span className="feature-emoji">🔒</span>
            <span className="feature-text">Secure</span>
          </div>
          <div className="feature-item">
            <span className="feature-emoji">📱</span>
            <span className="feature-text">Responsive</span>
          </div>
          <div className="feature-item">
            <span className="feature-emoji">🚀</span>
            <span className="feature-text">Fast</span>
          </div>
        </div>

        <footer className="landing-footer">
          <div className="footer-content">
            <p className="footer-org">COMPASS Maritime Training Center</p>
            <p className="footer-tagline">Excellence in Queue Management</p>
            <p className="footer-time">Today: {time.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</p>
          </div>
        </footer>
      </div>
    </div>
  )
}

export default App
