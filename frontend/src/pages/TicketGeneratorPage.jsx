import React, { useState, useEffect, useRef } from 'react'
import QRCode from 'qrcode'
import { generateTicket, getServices } from '../services/apiService'
import { initSocket, ticketGenerated, joinService } from '../services/socketService'
import Logo from '../components/Logo'
import '../styles/TicketGenerator.css'

export default function TicketGeneratorPage() {
  const [services, setServices] = useState([])
  const [selectedService, setSelectedService] = useState(null)
  const [selectedPriority, setSelectedPriority] = useState('normal')
  const [lastTicket, setLastTicket] = useState(null)
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [ticketCount, setTicketCount] = useState(0)
  const [waitTime, setWaitTime] = useState(null)
  const qrRef = useRef(null)

  useEffect(() => {
    initSocket()
    loadServices()
  }, [])

  useEffect(() => {
    // Generate QR code when lastTicket changes
    if (lastTicket && qrRef.current) {
      QRCode.toCanvas(qrRef.current, lastTicket.ticket_number, {
        width: 120,
        margin: 1,
        color: {
          dark: '#000000',
          light: '#ffffff'
        }
      }, (error) => {
        if (error) console.error('QR Code error:', error)
      })
    }
  }, [lastTicket])

  const loadServices = async () => {
    try {
      const data = await getServices()
      setServices(data)
      if (data.length > 0) {
        setSelectedService(data[0].id)
        joinService(data[0].id)
      }
    } catch (error) {
      setMessage('❌ Error loading services')
    }
  }

  const handleServiceChange = (e) => {
    const serviceId = parseInt(e.target.value)
    setSelectedService(serviceId)
    joinService(serviceId)
    setLastTicket(null)
  }

  const handleGenerateTicket = async () => {
    if (!selectedService) {
      setMessage('⚠️ Please select a service')
      return
    }

    setLoading(true)
    try {
      const ticket = await generateTicket(selectedService, selectedPriority)
      setLastTicket(ticket)
      setTicketCount(ticketCount + 1)
      setWaitTime(ticket.estimated_wait_time)
      ticketGenerated(ticket.id, selectedService)
      setMessage(`✅ Ticket Generated: ${ticket.ticket_number}`)
      
      setTimeout(() => setMessage(''), 4000)
    } catch (error) {
      setMessage('❌ Error generating ticket. Please try again.')
      console.error('Error:', error)
    } finally {
      setLoading(false)
    }
  }

  const handlePrintTicket = () => {
    if (!lastTicket) return
    window.print()
  }

  const getPriorityBadge = (priority) => {
    const badges = {
      'normal': { label: 'Regular', color: '#2196F3', icon: '🔵' },
      'senior': { label: 'Senior Citizen', color: '#FF9800', icon: '👴' },
      'pwd': { label: 'PWD', color: '#E91E63', icon: '♿' },
      'vip': { label: 'VIP', color: '#FFD700', icon: '⭐' }
    }
    return badges[priority] || badges['normal']
  }

  const priorityInfo = getPriorityBadge(selectedPriority)

  return (
    <div className="ticket-generator-page">
      <div className="tg-container">
        <div className="tg-header">
          <button className="tg-back-btn" onClick={() => window.location.href = '/'}>← Back</button>
          <div className="tg-header-content">
            <Logo />
            <h1>Ticket Generator</h1>
            <p>Front Desk - COMPASS Queue Management System</p>
          </div>
          <div className="tg-stats">
            <div className="stat-item">
              <span className="stat-label">Tickets Generated</span>
              <span className="stat-value">{ticketCount}</span>
            </div>
          </div>
        </div>

        <div className="tg-main">
          <div className="tg-form-section">
            <div className="form-box">
              <h2 className="form-title">Generate New Ticket</h2>
              
              <div className="form-group">
                <label htmlFor="service-select">Select Service Type:</label>
                <select 
                  id="service-select"
                  value={selectedService || ''} 
                  onChange={handleServiceChange}
                  className="service-select"
                >
                  <option value="">Choose a service...</option>
                  {services.map(service => (
                    <option key={service.id} value={service.id}>
                      {service.code} - {service.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-services-grid">
                {services.map(service => (
                  <div
                    key={service.id}
                    className={`service-option ${selectedService === service.id ? 'selected' : ''}`}
                    onClick={() => {
                      setSelectedService(service.id)
                      joinService(service.id)
                    }}
                  >
                    <div className="service-code">{service.code}</div>
                    <div className="service-name">{service.name}</div>
                  </div>
                ))}
              </div>

              <div className="form-group">
                <label>Select Priority:</label>
                <div className="priority-options">
                  <button
                    className={`priority-btn ${selectedPriority === 'normal' ? 'selected' : ''}`}
                    onClick={() => setSelectedPriority('normal')}
                  >
                    <div className="priority-icon">🔵</div>
                    <div>Regular</div>
                  </button>
                  <button
                    className={`priority-btn ${selectedPriority === 'senior' ? 'selected' : ''}`}
                    onClick={() => setSelectedPriority('senior')}
                  >
                    <div className="priority-icon">👴</div>
                    <div>Senior</div>
                  </button>
                  <button
                    className={`priority-btn ${selectedPriority === 'pwd' ? 'selected' : ''}`}
                    onClick={() => setSelectedPriority('pwd')}
                  >
                    <div className="priority-icon">♿</div>
                    <div>PWD</div>
                  </button>
                  <button
                    className={`priority-btn ${selectedPriority === 'vip' ? 'selected' : ''}`}
                    onClick={() => setSelectedPriority('vip')}
                  >
                    <div className="priority-icon">⭐</div>
                    <div>VIP</div>
                  </button>
                </div>
              </div>

              <button 
                onClick={handleGenerateTicket}
                disabled={!selectedService || loading}
                className="btn-generate-ticket"
              >
                {loading ? (
                  <>
                    <span className="loader"></span>
                    Generating...
                  </>
                ) : (
                  `🎫 Generate ${priorityInfo.label} Ticket`
                )}
              </button>

              {message && (
                <div className={`message ${message.includes('❌') ? 'error' : 'success'}`}>
                  {message}
                </div>
              )}
            </div>
          </div>

          {lastTicket && (
            <div className="ticket-display-section">
              <h2>Your Ticket</h2>
              <div className="ticket-card-display">
                <div className="ticket-card-header">
                  <img src="/2.png" alt="COMPASS" className="ticket-logo" />
                  <div className={`priority-badge priority-${lastTicket.priority}`}>
                    {priorityInfo.icon} {priorityInfo.label}
                  </div>
                </div>
                
                <div className="ticket-card-content">
                  <div className="ticket-number-display">{lastTicket.ticket_number}</div>
                  
                  <div className="ticket-service-display">
                    {services.find(s => s.id === lastTicket.service_id)?.name || 'Service'}
                  </div>
                  
                  {waitTime && (
                    <div className="estimated-wait-time">
                      <div className="wait-label">📊 Estimated Wait Time</div>
                      <div className="wait-value">~{waitTime.estimated_minutes} minutes</div>
                      <div className="wait-note">({waitTime.waiting_count} ahead in queue)</div>
                    </div>
                  )}
                  
                  <div className="ticket-qr-code">
                    <canvas 
                      ref={qrRef}
                      style={{ 
                        maxWidth: '120px', 
                        height: 'auto',
                        borderRadius: '8px'
                      }}
                    />
                    <p className="qr-label">Scan to verify ticket</p>
                  </div>
                  
                  <div className="ticket-instructions">
                    <p>📍 Please proceed to the designated counter</p>
                    <p>⏰ Estimated wait time is subject to change</p>
                  </div>
                  
                  <div className="ticket-timestamp">
                    Generated: {new Date(lastTicket.created_at).toLocaleString()}
                  </div>
                </div>

                <div className="ticket-card-footer">
                  <button 
                    onClick={handlePrintTicket}
                    className="btn-print-ticket"
                  >
                    🖨️ Print Ticket
                  </button>
                </div>
              </div>

              <div className="ticket-info-box">
                <h3>Ticket Information</h3>
                <ul>
                  <li><strong>Ticket Number:</strong> {lastTicket.ticket_number}</li>
                  <li><strong>Service:</strong> {services.find(s => s.id === lastTicket.service_id)?.name}</li>
                  <li><strong>Priority:</strong> <span className={`priority-badge priority-${lastTicket.priority}`}>{priorityInfo.icon} {priorityInfo.label}</span></li>
                  <li><strong>Status:</strong> <span className="status-badge waiting">Waiting</span></li>
                  <li><strong>Estimated Wait:</strong> ~{waitTime?.estimated_minutes || 0} minutes</li>
                  <li><strong>Generated:</strong> {new Date(lastTicket.created_at).toLocaleTimeString()}</li>
                </ul>
              </div>
            </div>
          )}
        </div>

        <div className="tg-footer">
          <p>Keep your ticket safe • Check the display screen for updates | 📱 You can use your ticket's QR code for quick verification</p>
        </div>
      </div>
    </div>
  )
}
