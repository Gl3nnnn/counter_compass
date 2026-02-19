import { io } from 'socket.io-client'

let socket = null

export const initSocket = () => {
  const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || 'http://192.168.50.190:5000'

  if (!socket) {
    const token = localStorage.getItem('token')
    socket = io(BACKEND_URL, {
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      reconnectionAttempts: 5
      , auth: token ? { token } : undefined
    })

    socket.on('connect', () => {
      console.log('✅ Connected to server')
    })

    socket.on('disconnect', () => {
      console.log('❌ Disconnected from server')
    })

    socket.on('connect_error', (error) => {
      console.error('Connection error:', error)
    })
  }

  return socket
}

export const getSocket = () => {
  if (!socket) {
    return initSocket()
  }
  return socket
}

export const joinService = (serviceId) => {
  const s = getSocket()
  s.emit('join-service', serviceId)
}

export const counterLogin = (counterId) => {
  const s = getSocket()
  s.emit('counter-login', counterId)
}

export const displayConnect = () => {
  const s = getSocket()
  // used primarily for older flows; registration will also be handled via registerDisplayScreen
  s.emit('display-connect')
  s.join('display-screens') // Ensure display screen joins the correct room
}

export const ticketGenerated = (ticketId, serviceId) => {
  const s = getSocket()
  s.emit('ticket-generated', { ticket_id: ticketId, service_id: serviceId })
}

export const ticketCalled = (ticketId, counterId) => {
  const s = getSocket()
  console.log('Emitting ticket-called:', { ticket_id: ticketId, counter_id: counterId })
  s.emit('ticket-called', { ticket_id: ticketId, counter_id: counterId })
}

export const ticketCompleted = (ticketId) => {
  const s = getSocket()
  s.emit('ticket-completed', { ticket_id: ticketId })
}

export const ticketSkipped = (ticketId) => {
  const s = getSocket()
  s.emit('ticket-skipped', { ticket_id: ticketId })
}

export const ticketRecalled = (ticketId) => {
  const s = getSocket()
  s.emit('ticket-recalled', { ticket_id: ticketId })
}

export const ticketAvailable = (ticketId, serviceId = null) => {
  const s = getSocket()
  s.emit('ticket-available', { ticket_id: ticketId, service_id: serviceId })
}

export const getDisplayData = () => {
  const s = getSocket()
  s.emit('get-display-data')
}
