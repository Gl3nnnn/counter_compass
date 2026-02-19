import React, { useState, useEffect } from 'react'
import { getServices, getCounters, callNext, completeTicket, recallTicket, skipTicket, passTicket, transferTicket, getTicketHistory, getNotificationPreferences, updateNotificationPreferences, getNowServing } from '../services/apiService'
import { initSocket, counterLogin, joinService, ticketCalled, ticketCompleted, ticketSkipped, ticketRecalled, ticketAvailable } from '../services/socketService'
import Logo from '../components/Logo'
import '../styles/StaffPanel.css'

export default function StaffPanelPage() {
  const [counters, setCounters] = useState([])
  const [services, setServices] = useState([])
  const [selectedCounter, setSelectedCounter] = useState(null)
  const [selectedService, setSelectedService] = useState(null)
  const [currentTicket, setCurrentTicket] = useState(null)
  const [message, setMessage] = useState('')
  const [loggedIn, setLoggedIn] = useState(false)
  const [password, setPassword] = useState('')
  const [ticketsServed, setTicketsServed] = useState(0)
  const [startTime, setStartTime] = useState(null)
  
  // New states for upgrades
  const [draggedTicket, setDraggedTicket] = useState(null)
  const [showHistory, setShowHistory] = useState(false)
  const [historyTickets, setHistoryTickets] = useState([])
  const [notificationPrefs, setNotificationPrefs] = useState({
    sound_enabled: true,
    sound_type: 'chime',
    flash_enabled: true,
    flash_color: '#FFD700'
  })
  const [showFlash, setShowFlash] = useState(false)

// Restoration effect - runs once on mount
  useEffect(() => {
    const restoreSession = async () => {
      try {
        const persistedCounter = localStorage.getItem('selectedCounter')
        const persistedService = localStorage.getItem('selectedService')
        
        // Restore counter
        if (persistedCounter) {
          try {
            const counter = JSON.parse(persistedCounter)
            setSelectedCounter(counter)
            setLoggedIn(true)
            setStartTime(new Date())
            counterLogin(counter.id)
            loadNotificationPrefs(counter.id)
          } catch (e) {
            console.error('Error restoring counter:', e)
          }
        }
        
        // Restore service
        if (persistedService) {
          try {
            const srv = JSON.parse(persistedService)
            setSelectedService(srv)
            joinService(srv.id)
          } catch (e) {
            console.error('Error restoring service:', e)
          }
        }
        
        // Restore current ticket if counter was restored
        if (persistedCounter) {
          try {
            const counter = JSON.parse(persistedCounter)
            const serving = await getNowServing()
            console.log('getNowServing response:', serving)
            
            if (serving && Object.keys(serving).length > 0 && serving[counter.id]) {
              const ticket = serving[counter.id]
              console.log('Raw restored ticket:', ticket)
              
              // Build a complete ticket object - be lenient with validation
              if (ticket && ticket.ticket_number) {
                const validTicket = {
                  id: ticket.id || Math.random(),
                  ticket_number: ticket.ticket_number || 'N/A',
                  service_id: ticket.service_id || null,
                  counter_id: ticket.counter_id || counter.id,
                  status: ticket.status || 'serving',
                  priority: ticket.priority || 'normal',
                  called_at: ticket.called_at || new Date().toISOString(),
                  created_at: ticket.created_at || null,
                  completed_at: ticket.completed_at || null,
                  code: ticket.code || 'UNK',
                  name: ticket.name || 'Unknown Service'
                }
                
                setCurrentTicket(validTicket)
                console.log('Restored and validated ticket:', validTicket)
                
                // Also set selectedService from the ticket's service info if it's not already set
                if (!persistedService && ticket.service_id && ticket.name) {
                  const serviceFromTicket = {
                    id: ticket.service_id,
                    name: ticket.name,
                    code: ticket.code
                  }
                  setSelectedService(serviceFromTicket)
                  joinService(ticket.service_id)
                  console.log('Set service from restored ticket:', serviceFromTicket)
                }
              } else {
                console.warn('Ticket missing ticket_number:', ticket)
                setCurrentTicket(null)
              }
            } else {
              console.log('No serving ticket found for counter', counter.id)
              setCurrentTicket(null)
            }
          } catch (e) {
            console.error('Error restoring current ticket:', e)
            setCurrentTicket(null)
          }
        }
      } catch (e) {
        console.error('Error in session restoration:', e)
      }
    }
    
    loadData()
    restoreSession()
  }, []) // Run only once on mount

  // Socket listeners effect - depends on selectedCounter
  useEffect(() => {
    const socket = initSocket()

    socket.on('ticket-called', (ticket) => {
      if (selectedCounter && ticket.counter_id === selectedCounter.id) {
        setCurrentTicket(ticket)
        playNotification('ticket_called')
      }
    })

    socket.on('ticket-recalled', (ticket) => {
      if (selectedCounter && ticket.counter_id === selectedCounter.id) {
        setCurrentTicket(ticket)
        playNotification('ticket_recalled')
      }
    })

    socket.on('ticket-transferred', (data) => {
      if (selectedCounter && data.to_counter_id === selectedCounter.id) {
        setCurrentTicket(data.ticket)
        playNotification('ticket_called')
        showNotification(`🎯 Ticket ${data.ticket.ticket_number} transferred to you`)
      }
    })

    socket.on('ticket-available', (data) => {
      // Refresh queue status when tickets become available
      showNotification(`🔄 Ticket ${data.ticket_id} is now available`)
    })

    return () => {
      socket.off('ticket-called')
      socket.off('ticket-recalled')
      socket.off('ticket-transferred')
      socket.off('ticket-available')
    }
  }, [selectedCounter])

  const loadData = async () => {
    try {
      const servicesData = await getServices()
      const countersData = await getCounters()
      setServices(servicesData)
      setCounters(countersData)
    } catch (error) {
      console.error('Error loading data:', error)
    }
  }

  const loadNotificationPrefs = async (counterId) => {
    try {
      const prefs = await getNotificationPreferences(counterId)
      setNotificationPrefs(prefs)
    } catch (error) {
      console.error('Error loading notification preferences:', error)
    }
  }

  // Play custom notifications (sound + flash)
  const playNotification = (type = 'ticket_called') => {
    // Flash alert
    if (notificationPrefs.flash_enabled) {
      setShowFlash(true)
      setTimeout(() => setShowFlash(false), 500)
      setTimeout(() => {
        setShowFlash(true)
        setTimeout(() => setShowFlash(false), 500)
      }, 600)
    }

    // Sound alert
    if (notificationPrefs.sound_enabled) {
      playCustomSound(notificationPrefs.sound_type)
    }
  }

  const playCustomSound = (soundType = 'chime') => {
    const audioContext = new (window.AudioContext || window.webkitAudioContext)()
    const now = audioContext.currentTime
    const gain = audioContext.createGain()
    gain.connect(audioContext.destination)

    switch (soundType) {
      case 'bell':
        playBellSound(audioContext, now, gain)
        break
      case 'alarm':
        playAlarmSound(audioContext, now, gain)
        break
      case 'beep':
        playBeepSound(audioContext, now, gain)
        break
      case 'chime':
      default:
        playChimeSound(audioContext, now, gain)
        break
    }
  }

  const playChimeSound = (ctx, now, gain) => {
    const notes = [1046.5, 1318.5, 1661.2] // High C, E, G
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator()
      osc.connect(gain)
      osc.frequency.value = freq
      osc.type = 'sine'
      gain.gain.setValueAtTime(0.3, now + idx * 0.1)
      osc.start(now + idx * 0.1)
      osc.stop(now + idx * 0.1 + 0.15)
    })
  }

  const playBellSound = (ctx, now, gain) => {
    const osc = ctx.createOscillator()
    osc.connect(gain)
    osc.frequency.setValueAtTime(800, now)
    osc.frequency.exponentialRampToValueAtTime(600, now + 0.5)
    gain.gain.setValueAtTime(0.4, now)
    gain.gain.exponentialRampToValueAtTime(0, now + 0.5)
    osc.start(now)
    osc.stop(now + 0.5)
  }

  const playAlarmSound = (ctx, now, gain) => {
    const osc = ctx.createOscillator()
    osc.connect(gain)
    osc.frequency.setValueAtTime(800, now)
    osc.frequency.setValueAtTime(600, now + 0.1)
    osc.frequency.setValueAtTime(800, now + 0.2)
    gain.gain.setValueAtTime(0.3, now)
    gain.gain.exponentialRampToValueAtTime(0, now + 0.4)
    osc.start(now)
    osc.stop(now + 0.4)
  }

  const playBeepSound = (ctx, now, gain) => {
    const osc = ctx.createOscillator()
    osc.connect(gain)
    osc.frequency.value = 1000
    gain.gain.setValueAtTime(0.2, now)
    gain.gain.exponentialRampToValueAtTime(0, now + 0.2)
    osc.start(now)
    osc.stop(now + 0.2)
  }

  const handleCounterLogin = async (counter) => {
    try {
      setSelectedCounter(counter)
      // persist selection so refresh restores login
      try { localStorage.setItem('selectedCounter', JSON.stringify(counter)) } catch (e) {}
      // include user id when logging in to socket
      counterLogin(counter.id)
      setLoggedIn(true)
      setPassword('')
      setStartTime(new Date())
      setTicketsServed(0)
      await loadNotificationPrefs(counter.id)
      showNotification(`✅ Logged into Counter ${counter.id}`)
    } catch (e) {
      console.error(e)
      showNotification('❌ Login error')
    }
  }

  const formatTime = (dateString) => {
    if (!dateString) return 'Unknown'
    try {
      const date = new Date(dateString)
      if (isNaN(date.getTime())) return 'Invalid'
      return date.toLocaleTimeString()
    } catch (e) {
      return 'Error'
    }
  }





  const handleCallNext = async () => {
    if (!selectedCounter || !selectedService) {
      console.warn('Missing counter or service:', { selectedCounter, selectedService })
      return
    }
    try {
      const ticket = await callNext(selectedService.id, selectedCounter.id)
      if (ticket.id) {
        setCurrentTicket(ticket)
        ticketCalled(ticket.id, selectedCounter.id)
        playNotification('ticket_called')
        showNotification(`📢 Calling ${ticket.ticket_number}`)
      } else {
        showNotification('⏳ No more tickets in queue')
      }
    } catch (error) {
      console.error('Error calling next ticket:', error)
      showNotification('❌ Error calling next ticket')
    }
  }

  const handleComplete = async () => {
    if (!currentTicket) return
    try {
      const ticket = await completeTicket(currentTicket.id)
      setCurrentTicket(null)
      setTicketsServed(ticketsServed + 1)
      ticketCompleted(ticket.id)
      showNotification(`✅ Ticket ${ticket.ticket_number} completed`)
    } catch (error) {
      showNotification('❌ Error completing ticket')
    }
  }



  const handleRecall = async () => {
    if (!currentTicket) return
    try {
      const ticket = await recallTicket(currentTicket.id, selectedCounter.id)
      setCurrentTicket(ticket)
      ticketCalled(ticket.id, selectedCounter.id)
      playNotification('ticket_recalled')
      showNotification(`🔔 Recalling ${ticket.ticket_number}`)
    } catch (error) {
      showNotification('❌ Error recalling ticket')
    }
  }

  const handleSkip = async () => {
    if (!currentTicket) return
    try {
      const updated = await skipTicket(currentTicket.id)
      setCurrentTicket(null)
      ticketSkipped(updated.id)
      ticketAvailable(updated.id, updated.service_id)
      showNotification(`⏭️ Skipped ${updated.ticket_number}`)
    } catch (error) {
      showNotification('❌ Error skipping ticket')
    }
  }

  const handlePass = async () => {
    if (!currentTicket) return
    try {
      const updated = await passTicket(currentTicket.id)
      setCurrentTicket(null)
      ticketAvailable(updated.id, updated.service_id)
      showNotification(`🔁 Passed ${updated.ticket_number} back to queue`)
    } catch (error) {
      showNotification('❌ Error passing ticket')
    }
  }

  // Drag and drop handlers
  const handleTicketDragStart = (e) => {
    setDraggedTicket(currentTicket)
    e.dataTransfer.effectAllowed = 'move'
  }

  const handleCounterDragOver = (e) => {
    e.preventDefault()
    e.dataTransfer.dropEffect = 'move'
  }

  const handleCounterDrop = async (e, targetCounter) => {
    e.preventDefault()
    if (!draggedTicket || !selectedCounter) return

    try {
      await transferTicket(
        draggedTicket.id,
        selectedCounter.id,
        targetCounter.id,
        selectedCounter.id
      )
      setCurrentTicket(null)
      setDraggedTicket(null)
      showNotification(`🔀 Ticket transferred to Counter ${targetCounter.id}`)
      playNotification()
    } catch (error) {
      showNotification('❌ Error transferring ticket')
    }
  }

  // Load ticket history
  const loadTicketHistory = async () => {
    try {
      const today = new Date().toISOString().split('T')[0]
      const tickets = await getTicketHistory(today, selectedCounter?.id, null, 100)
      setHistoryTickets(tickets)
      setShowHistory(true)
    } catch (error) {
      console.error('Error loading ticket history:', error)
      showNotification('❌ Error loading history')
    }
  }

  const handleLogout = () => {
    setSelectedCounter(null)
    setSelectedService(null)
    setCurrentTicket(null)
    setLoggedIn(false)
    setPassword('')
    setStartTime(null)
    setShowHistory(false)
    try { localStorage.removeItem('selectedCounter') } catch (e) {}
    try { localStorage.removeItem('selectedService') } catch (e) {}
  }

  const showNotification = (msg) => {
    setMessage(msg)
    setTimeout(() => setMessage(''), 3500)
  }

  return (
    <div className={`staff-panel-page ${showFlash ? 'flash-alert' : ''}`}>
      <div className="sp-container">
        <div className="sp-header">
          <button className="sp-back-btn" onClick={() => window.location.href = '/'}>← Back</button>
          <div className="sp-header-content">
            <Logo />
            <h1>Staff Panel</h1>
            <p>COMPASS Queue Management System</p>
          </div>
          {loggedIn && selectedCounter && (
            <div className="sp-stats">
              <div className="stat-item">
                <span className="stat-label">Counter</span>
                <span className="stat-value">{selectedCounter.id}</span>
              </div>
              <div className="stat-item">
                <span className="stat-label">Served</span>
                <span className="stat-value">{ticketsServed}</span>
              </div>
            </div>
          )}
        </div>

        {!loggedIn ? (
          <div className="sp-login-section">
            <div className="login-container">
              <h2>Counter Login</h2>
              <p>Select your counter and enter password</p>

              <div className="login-input-group">
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  onKeyPress={(e) => {
                    if (e.key === 'Enter' && password && selectedCounter) {
                      handleCounterLogin(selectedCounter)
                    }
                  }}
                  placeholder="Password"
                  className="login-password-input"
                  autoFocus
                />
              </div>

              <div className="counters-selection">
                <h3>Select Counter</h3>
                <div className="counters-grid">
                  {counters.map(counter => (
                    <button
                      key={counter.id}
                      onClick={() => setSelectedCounter(counter)}
                      className={`counter-btn ${selectedCounter?.id === counter.id ? 'selected' : ''}`}
                    >
                      <div className="counter-id">{counter.id}</div>
                      <div className="counter-service">{counter.service_name}</div>
                      <div className="counter-code">{counter.code}</div>
                    </button>
                  ))}
                </div>
              </div>

              <div className="login-actions">
                {selectedCounter && (
                  <button
                    onClick={() => handleCounterLogin(selectedCounter)}
                    className="btn-login"
                  >
                    Login to Counter {selectedCounter.id}
                  </button>
                )}
              </div>

              {message && (
                <div className={`message ${message.includes('❌') ? 'error' : ''}`}>
                  {message}
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="sp-active-panel">
            <div className="sp-counter-info">
              <div className="counter-details">
                <h2>Counter {selectedCounter?.id}</h2>
                <p>{selectedService?.name || 'Select a service'}</p>
              </div>
              <div className="counter-actions">
                <button onClick={loadTicketHistory} className="btn-history">
                  📋 History
                </button>
                <button onClick={handleLogout} className="btn-logout">Logout</button>
              </div>
            </div>

            <div className="sp-service-selection">
              <div className="service-header">
                <h3 className="service-title">Select Service</h3>
                <p className="service-subtitle">Choose a service to start serving</p>
              </div>
              <div className="services-grid">
                {services.map(service => (
                  <button
                    key={service.id}
                    onClick={() => {
                      setSelectedService(service)
                      try { localStorage.setItem('selectedService', JSON.stringify(service)) } catch (e) {}
                      // join socket room for this service
                      joinService(service.id)
                    }}
                    className={`service-btn ${selectedService?.id === service.id ? 'selected' : ''}`}
                    aria-label={`Select ${service.name} service`}
                    aria-pressed={selectedService?.id === service.id}
                  >
                    <div className="service-content">
                      <div className="service-name">{service.name}</div>
                      <div className="service-code">{service.code}</div>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <div className="sp-current-ticket" draggable={!!currentTicket} onDragStart={handleTicketDragStart}>
              <h3>Now Serving</h3>
              {currentTicket ? (
                <div className="ticket-display-large">
                  <div className="ticket-status-badge">Serving</div>
                  <div className="ticket-logo-small">
                    <img src="/2.png" alt="COMPASS" />
                  </div>
                  {currentTicket.priority && currentTicket.priority !== 'normal' && (
                    <div className={`ticket-priority-badge priority-${currentTicket.priority}`}>
                      {currentTicket.priority === 'vip' && '⭐ VIP'}
                      {currentTicket.priority === 'pwd' && '♿ PWD'}
                      {currentTicket.priority === 'senior' && '👴 Senior'}
                    </div>
                  )}
                  <div className="ticket-number-large">{currentTicket.ticket_number || 'N/A'}</div>
                  {selectedService ? (
                    <div className="ticket-service-info">{selectedService.name}</div>
                  ) : currentTicket.name ? (
                    <div className="ticket-service-info">{currentTicket.name}</div>
                  ) : null}
                  <div className="ticket-time-called">
                    Called at: {formatTime(currentTicket.called_at)}
                  </div>
                  <div className="drag-hint">💡 Drag to transfer to another counter</div>
                </div>
              ) : (
                <div className="no-ticket">No ticket being served</div>
              )}
            </div>

            {currentTicket && (
              <div className="sp-transfer-zone">
                <h4>🔀 Transfer Ticket</h4>
                <div className="transfer-counters">
                  {counters
                    .filter(c => c.id !== selectedCounter.id)
                    .map(counter => (
                      <div
                        key={counter.id}
                        className="transfer-counter-box"
                        onDragOver={handleCounterDragOver}
                        onDrop={(e) => handleCounterDrop(e, counter)}
                      >
                        <div className="counter-label">Counter {counter.id}</div>
                        <div className="counter-name-label">{counter.name}</div>
                      </div>
                    ))}
                </div>
              </div>
            )}

            <div className="sp-actions">
              <button
                onClick={handleCallNext}
                className="btn-action btn-call"
                disabled={currentTicket !== null || !selectedService}
              >
                <span className="btn-icon">📢</span>
                <span>Call Next</span>
              </button>
              <button
                onClick={handleRecall}
                className="btn-action btn-recall"
                disabled={!currentTicket}
              >
                <span className="btn-icon">🔔</span>
                <span>Recall</span>
              </button>
              <button
                onClick={handleSkip}
                className="btn-action btn-skip"
                disabled={!currentTicket}
              >
                <span className="btn-icon">⏭️</span>
                <span>Skip</span>
              </button>
              <button
                onClick={handlePass}
                className="btn-action btn-pass"
                disabled={!currentTicket}
              >
                <span className="btn-icon">🔁</span>
                <span>Pass</span>
              </button>
              <button
                onClick={handleComplete}
                className="btn-action btn-complete"
                disabled={!currentTicket}
              >
                <span className="btn-icon">✅</span>
                <span>Complete</span>
              </button>
            </div>

            {message && (
              <div className={`message ${message.includes('❌') ? 'error' : ''}`}>
                {message}
              </div>
            )}

            {showHistory && (
              <div className="sp-modal-overlay" onClick={() => setShowHistory(false)}>
                <div className="sp-modal" onClick={(e) => e.stopPropagation()}>
                  <div className="modal-header">
                    <h3>📋 Ticket History</h3>
                    <button className="modal-close" onClick={() => setShowHistory(false)}>✕</button>
                  </div>
                  <div className="modal-content">
                    {historyTickets.length > 0 ? (
                      <div className="history-table">
                        <table>
                          <thead>
                            <tr>
                              <th>Ticket #</th>
                              <th>Service</th>
                              <th>Priority</th>
                              <th>Completed</th>
                              <th>Duration</th>
                            </tr>
                          </thead>
                          <tbody>
                            {historyTickets.map(ticket => {
                              const created = new Date(ticket.created_at)
                              const completed = new Date(ticket.completed_at)
                              const durationMs = completed - created
                              const duration = isNaN(durationMs) ? 0 : Math.round(durationMs / 1000)
                              return (
                                <tr key={ticket.id}>
                                  <td className="ticket-num">{ticket.ticket_number}</td>
                                  <td>{ticket.service_name}</td>
                                  <td>{ticket.priority.toUpperCase()}</td>
                                  <td>{formatTime(ticket.completed_at)}</td>
                                  <td>{Math.floor(duration / 60)}m {duration % 60}s</td>
                                </tr>
                              )
                            })}
                          </tbody>
                        </table>
                      </div>
                    ) : (
                      <p className="no-history">No completed tickets today</p>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
