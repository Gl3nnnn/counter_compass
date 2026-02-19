import React, { useState, useEffect } from 'react'
import { getRecentServed, getServiceColors, getAnnouncements, registerDisplayScreen, getNowServing } from '../services/apiService'
import { initSocket, displayConnect } from '../services/socketService'
import Logo from '../components/Logo'
import '../styles/DisplayScreen.css'

export default function DisplayScreenPage() {
  const [nowServing, setNowServing] = useState({}) // Changed to object {counter_id: ticket}
  const [recentServed, setRecentServed] = useState([])
  const [clockTime, setClockTime] = useState(new Date())
  const [announcements, setAnnouncements] = useState([])
  const [announcementIndex, setAnnouncementIndex] = useState(0)
  const [serviceColors, setServiceColors] = useState({})
  const [screenCode, setScreenCode] = useState(null)
  const [screenZone, setScreenZone] = useState('main')
  const [showTicketAnimation, setShowTicketAnimation] = useState({})

  // Generate unique screen code on mount
  useEffect(() => {
    const code = 'SCREEN_' + Math.random().toString(36).substr(2, 9).toUpperCase()
    setScreenCode(code)
    // detect zone from URL (e.g. ?zone=waiting)
    try {
      const params = new URLSearchParams(window.location.search)
      const z = params.get('zone')
      if (z) setScreenZone(z)
    } catch (e) {
      // ignore
    }
  }, [])

  // Clock update
  useEffect(() => {
    const clockInterval = setInterval(() => {
      setClockTime(new Date())
    }, 1000)

    return () => clearInterval(clockInterval)
  }, [])

  // Rotating announcements
  useEffect(() => {
    if (announcements.length === 0) return

    const announcementTimer = setInterval(() => {
      setAnnouncementIndex((prev) => (prev + 1) % announcements.length)
    }, 5000) // Change announcement every 5 seconds

    return () => clearInterval(announcementTimer)
  }, [announcements.length])

  // Load data and setup socket
  useEffect(() => {
    const loadInitialData = async () => {
      try {
        // Register display screen
        if (screenCode) {
          await registerDisplayScreen(
            'Main Display Screen',
            'Waiting Area',
            screenCode,
            screenZone
          )
        }

        // Load service colors
        const colors = await getServiceColors()
        const colorMap = {}
        colors.forEach(c => {
          colorMap[c.service_id] = {
            color_primary: c.color_primary,
            color_secondary: c.color_secondary,
            color_text: c.color_text,
            icon_emoji: c.icon_emoji,
            code: c.code
          }
        })
        setServiceColors(colorMap)

        // Load announcements
        const anncs = await getAnnouncements()
        setAnnouncements(anncs)

        // Load recent served
        const recent = await getRecentServed()
        setRecentServed(recent)

        // Load currently serving tickets (filter out null/unassigned counters)
        const serving = await getNowServing()
        // Service returns object keyed by counter_id; remove any null/undefined keys
        const filtered = Object.entries(serving || {})
          .filter(([k, v]) => v && v.counter_id !== null && v.counter_id !== undefined)
          .reduce((acc, [k, v]) => ({ ...acc, [k]: v }), {})
        setNowServing(filtered)
      } catch (error) {
        console.error('Error loading initial data:', error)
      }
    }

    loadInitialData()
  }, [screenCode])

  // Socket setup
  useEffect(() => {
    const socket = initSocket()

    // Listen for ticket updates
    socket.on('ticket-now-serving', (data) => {
      console.log('Received ticket-now-serving:', data)
      // Ignore tickets without an assigned counter (null/undefined)
      if (data && data.counter_id !== null && data.counter_id !== undefined) {
        setNowServing(prev => ({ ...prev, [data.counter_id]: data }))
        setShowTicketAnimation(prev => ({ ...prev, [data.counter_id]: true }))
        setTimeout(() => setShowTicketAnimation(prev => ({ ...prev, [data.counter_id]: false })), 500)
        playNotificationSound()
      } else {
        // If ticket has no counter assignment, don't show as now-serving
        console.log('Ignored ticket-now-serving with no counter_id')
      }
    })

    socket.on('queue-updated', (data) => {
      if (data.type === 'ticket-completed') {
        loadRecentServed()
      }
    })

    socket.on('new-announcement', (announcement) => {
      setAnnouncements(prev => [announcement, ...prev])
    })

    // Register display screen and request data on connect
    socket.on('connect', () => {
      console.log('Display screen connected to socket')
      socket.emit('get-display-data')
      if (screenCode) {
        socket.emit('display-screen-register', {
          screen_code: screenCode,
          screen_id: 1,
          screen_zone: screenZone
        })
        console.log('Display screen registered:', screenCode)
      }
    })

    socket.on('display-data', (data) => {
      setRecentServed(data.recent_served || [])
    })

    return () => {
      socket.off('ticket-now-serving')
      socket.off('queue-updated')
      socket.off('new-announcement')
      socket.off('display-data')
      socket.off('connect')
    }
  }, [screenCode])

  const loadRecentServed = async () => {
    try {
      const data = await getRecentServed()
      setRecentServed(data)
    } catch (error) {
      console.error('Error loading recent served:', error)
    }
  }

  const playNotificationSound = () => {
    try {
      const audioContext = new (window.AudioContext || window.webkitAudioContext)()
      const now = audioContext.currentTime
      
      // Play a pleasant three-tone chime
      const notes = [1046.5, 1318.5, 1661.2] // C, E, G
      notes.forEach((freq, idx) => {
        const osc = audioContext.createOscillator()
        const gain = audioContext.createGain()
        osc.connect(gain)
        gain.connect(audioContext.destination)
        osc.frequency.value = freq
        osc.type = 'sine'
        gain.gain.setValueAtTime(0.3, now + idx * 0.1)
        osc.start(now + idx * 0.1)
        osc.stop(now + idx * 0.1 + 0.2)
      })
    } catch (error) {
      console.error('Audio error:', error)
    }
  }

  const formatTime = (date) => {
    return date.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: true
    })
  }

  const formatTicketTime = (dateString) => {
    if (!dateString) return 'N/A'
    try {
      const date = new Date(dateString)
      if (isNaN(date.getTime())) return 'Invalid'
      return date.toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: true
      })
    } catch (e) {
      return 'Error'
    }
  }

  const formatDate = (date) => {
    return date.toLocaleDateString('en-US', {
      weekday: 'long',
      month: 'long',
      day: 'numeric'
    })
  }

  const getServiceColor = (serviceId, ticket) => {
    // Try to use preloaded colors first
    if (serviceColors[serviceId]) {
      return serviceColors[serviceId]
    }
    
    // Fallback: use service info from ticket if available
    if (ticket && ticket.code && ticket.name) {
      return {
        color_primary: '#667eea',
        color_secondary: '#764ba2',
        color_text: '#ffffff',
        icon_emoji: '🎫',
        code: ticket.code
      }
    }
    
    // Last resort
    return {
      color_primary: '#667eea',
      color_secondary: '#764ba2',
      color_text: '#ffffff',
      icon_emoji: '🎫',
      code: 'UNK'
    }
  }

  const getTicketColor = (ticket) => {
    if (!ticket) return { background: '#f0f0f0', text: '#999' }
    const colors = getServiceColor(ticket.service_id)
    return {
      background: colors.color_primary,
      text: colors.color_text
    }
  }

  const currentAnnouncement = announcements[announcementIndex] || null

  return (
    <div className="display-screen-page">
      <div className="ds-container">
        {/* Header Section */}
        <div className="ds-header">
          <div className="ds-logo-section">
            <Logo />
          </div>
          <div className="ds-title-section">
            <h1>COMPASS QMS</h1>
            <p>Queue Management System</p>
          </div>
          <div className="ds-clock-section">
            <div className="ds-clock">{formatTime(clockTime)}</div>
            <div className="ds-date">{formatDate(clockTime)}</div>
            <p>Maritime Training Center</p>
          </div>
        </div>

        {/* Announcements Ticker */}
        {currentAnnouncement && (
          <div className={`ds-announcements-ticker ${currentAnnouncement.message_type}`}>
            <span className="ds-announcement-icon">📢</span>
            <div className="ds-announcement-text">
              <div className="marquee">
                <div className="marquee-content">{currentAnnouncement.message}</div>
              </div>
            </div>
            <span className="ds-announcement-dots">
              {announcements.map((_, idx) => (
                <span
                  key={idx}
                  className={`dot ${idx === announcementIndex ? 'active' : ''}`}
                />
              ))}
            </span>
          </div>
        )}

        {/* Main Now Serving Section */}
        <div className="ds-main-section">
          <div className="ds-counters-grid">
            {Object.keys(nowServing).length > 0 ? (
              Object.entries(nowServing).map(([counterId, ticket]) => {
                const colors = getServiceColor(ticket.service_id, ticket)
                return (
                  <div key={counterId} className="ds-counter-card" style={{ '--ticket-bg': colors.color_primary, '--ticket-text': colors.color_text }}>
                    <div className="ds-counter-header">
                      <span className="pulse-indicator"></span>
                      Counter {counterId}
                    </div>
                    <div className={`ds-ticket-display-large ${showTicketAnimation[counterId] ? 'slide-in' : ''} ticket-type-${colors.code}`}>
                      <div className="ds-ticket-icon">
                        {colors.icon_emoji}
                      </div>
                      {ticket.priority && ticket.priority !== 'normal' && (
                        <div className={`ds-priority-badge priority-${ticket.priority}`}>
                          {ticket.priority === 'vip' && '⭐ VIP'}
                          {ticket.priority === 'pwd' && '♿ PWD'}
                          {ticket.priority === 'senior' && '👴 Senior'}
                        </div>
                      )}
                      <div className="ds-ticket-number">
                        {ticket.ticket_number}
                      </div>
                      <div className="ds-ticket-service-badge">
                        <span className="ds-service-code">{colors.code}</span>
                        <span className="ds-service-name-small">Service</span>
                      </div>
                      <div className="ds-ticket-time">
                        Called at {formatTicketTime(ticket.called_at)}
                      </div>
                    </div>
                  </div>
                )
              })
            ) : (
              <div className="ds-no-serving">
                <div className="ds-placeholder">---</div>
                <p>Waiting for tickets to be called</p>
              </div>
            )}
          </div>

          {/* Recently Completed Section */}
          <div className="ds-recent-section">
            <div className="ds-recent-header">
              <h3>✓ Recently Completed</h3>
              <span className="ds-recent-count">{recentServed.length}</span>
            </div>

            <div className="ds-recent-list">
              {recentServed && recentServed.length > 0 ? (
                recentServed.slice(0, 3).map((ticket, index) => {
                  const colors = getServiceColor(ticket.service_id, ticket)
                  return (
                    <div
                      key={ticket.id || index}
                      className="ds-recent-item"
                      style={{
                        borderLeftColor: colors.color_primary
                      }}
                    >
                      <div className="ds-recent-icon">{colors.icon_emoji}</div>
                      <div className="ds-recent-ticket">
                        <div className="ds-recent-number">{ticket.ticket_number}</div>
                        <div className="ds-recent-code">{colors.code}</div>
                      </div>
                      <div className="ds-recent-counter">C{ticket.counter_id}</div>
                    </div>
                  )
                })
              ) : (
                <div className="ds-no-recent">
                  <p>No tickets completed yet</p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Footer Section */}
        <div className="ds-footer">
          <p>✓ Thank you for waiting • Please keep your ticket number safe</p>
          <p className="ds-footer-secondary">
            Screen: {screenCode ? screenCode.split('_')[1].substring(0, 6) : 'N/A'} • Maritime Training Excellence
          </p>
        </div>
      </div>
    </div>
  )
}
