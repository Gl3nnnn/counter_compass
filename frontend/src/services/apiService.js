const API_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:5000'

let authToken = localStorage.getItem('token') || null

export const setAuthToken = (token) => {
  authToken = token
  if (token) localStorage.setItem('token', token)
  else localStorage.removeItem('token')
}

const getHeaders = (hasJson = true) => {
  const headers = {}
  if (hasJson) headers['Content-Type'] = 'application/json'
  if (authToken) headers['Authorization'] = `Bearer ${authToken}`
  return headers
}

export const generateTicket = async (serviceId, priority = 'normal') => {
  try {
    const response = await fetch(`${API_URL}/api/tickets/generate`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ service_id: serviceId, priority })
    })
    return await response.json()
  } catch (error) {
    console.error('Error generating ticket:', error)
    throw error
  }
}

export const getServices = async () => {
  try {
    const response = await fetch(`${API_URL}/api/services`, { headers: getHeaders(false) })
    return await response.json()
  } catch (error) {
    console.error('Error fetching services:', error)
    throw error
  }
}

export const getCounters = async () => {
  try {
    const response = await fetch(`${API_URL}/api/counters`)
    return await response.json()
  } catch (error) {
    console.error('Error fetching counters:', error)
    throw error
  }
}

export const getCountersByService = async (serviceId) => {
  try {
    const response = await fetch(`${API_URL}/api/counters/service/${serviceId}`)
    return await response.json()
  } catch (error) {
    console.error('Error fetching counters:', error)
    throw error
  }
}

export const getQueueStatus = async (serviceId) => {
  try {
    const response = await fetch(`${API_URL}/api/services/${serviceId}/queue`)
    return await response.json()
  } catch (error) {
    console.error('Error fetching queue status:', error)
    throw error
  }
}

export const callNext = async (serviceId, counterId) => {
  try {
    const response = await fetch(`${API_URL}/api/tickets/call-next`, {
      method: 'POST',
      headers: {
        ...getHeaders(true)
      },
      body: JSON.stringify({ service_id: serviceId, counter_id: counterId })
    })
    return await response.json()
  } catch (error) {
    console.error('Error calling next ticket:', error)
    throw error
  }
}

export const completeTicket = async (ticketId) => {
  try {
    const response = await fetch(`${API_URL}/api/tickets/complete`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ ticket_id: ticketId })
    })
    return await response.json()
  } catch (error) {
    console.error('Error completing ticket:', error)
    throw error
  }
}

export const skipTicket = async (ticketId) => {
  try {
    const response = await fetch(`${API_URL}/api/tickets/skip`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ ticket_id: ticketId })
    })
    return await response.json()
  } catch (error) {
    console.error('Error skipping ticket:', error)
    throw error
  }
}

export const passTicket = async (ticketId) => {
  try {
    const response = await fetch(`${API_URL}/api/tickets/pass`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ ticket_id: ticketId })
    })
    return await response.json()
  } catch (error) {
    console.error('Error passing ticket:', error)
    throw error
  }
}

export const recallTicket = async (ticketId, counterId) => {
  try {
    const response = await fetch(`${API_URL}/api/tickets/recall`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ ticket_id: ticketId, counter_id: counterId })
    })
    return await response.json()
  } catch (error) {
    console.error('Error recalling ticket:', error)
    throw error
  }
}

export const getRecentServed = async () => {
  try {
    const response = await fetch(`${API_URL}/api/tickets/recent/served`)
    return await response.json()
  } catch (error) {
    console.error('Error fetching recent served tickets:', error)
    throw error
  }
}
// Drag-drop transfer ticket
export const transferTicket = async (ticketId, fromCounterId, toCounterId, transferredBy) => {
  try {
    const response = await fetch(`${API_URL}/api/tickets/transfer`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        ticket_id: ticketId,
        from_counter_id: fromCounterId,
        to_counter_id: toCounterId,
        transferred_by: transferredBy
      })
    })
    return await response.json()
  } catch (error) {
    console.error('Error transferring ticket:', error)
    throw error
  }
}

// Get ticket history
export const getTicketHistory = async (date = null, counterId = null, serviceId = null, limit = 50) => {
  try {
    let queryStr = `?limit=${limit}`
    if (date) queryStr += `&date=${date}`
    if (counterId) queryStr += `&counter_id=${counterId}`
    if (serviceId) queryStr += `&service_id=${serviceId}`
    
    const response = await fetch(`${API_URL}/api/tickets/history/daily${queryStr}`)
    return await response.json()
  } catch (error) {
    console.error('Error fetching ticket history:', error)
    throw error
  }
}

// Get counter services (multi-service support)
export const getCounterServices = async (counterId) => {
  try {
    const response = await fetch(`${API_URL}/api/counters/${counterId}/services`)
    return await response.json()
  } catch (error) {
    console.error('Error fetching counter services:', error)
    throw error
  }
}

// Get notification preferences
export const getNotificationPreferences = async (counterId) => {
  try {
    const response = await fetch(`${API_URL}/api/counters/${counterId}/notifications`)
    return await response.json()
  } catch (error) {
    console.error('Error fetching notification preferences:', error)
    throw error
  }
}

// Update notification preferences
export const updateNotificationPreferences = async (counterId, prefs) => {
  try {
    const response = await fetch(`${API_URL}/api/counters/${counterId}/notifications`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(prefs)
    })
    return await response.json()
  } catch (error) {
    console.error('Error updating notification preferences:', error)
    throw error
  }
}

// ===== DISPLAY SCREEN ENDPOINTS =====

// Get service colors for color-coding tickets
export const getServiceColors = async () => {
  try {
    const response = await fetch(`${API_URL}/api/services/colors`)
    return await response.json()
  } catch (error) {
    console.error('Error fetching service colors:', error)
    throw error
  }
}

// Get active announcements
export const getAnnouncements = async () => {
  try {
    const response = await fetch(`${API_URL}/api/announcements`)
    return await response.json()
  } catch (error) {
    console.error('Error fetching announcements:', error)
    throw error
  }
}

// Create announcement (admin)
export const createAnnouncement = async (message, type = 'regular', priority = 1, endDate = null) => {
  try {
    const response = await fetch(`${API_URL}/api/announcements`, {
      method: 'POST',
      headers: {
        ...getHeaders(true)
      },
      body: JSON.stringify({
        message,
        message_type: type,
        priority,
        end_date: endDate
      })
    })
    return await response.json()
  } catch (error) {
    console.error('Error creating announcement:', error)
    throw error
  }
}

// Register display screen
export const registerDisplayScreen = async (screenName, screenLocation, screenCode, displayType = 'main') => {
  try {
    const response = await fetch(`${API_URL}/api/display-screens/register`, {
      method: 'POST',
      headers: {
        ...getHeaders(true)
      },
      body: JSON.stringify({
        screen_name: screenName,
        screen_location: screenLocation,
        screen_code: screenCode,
        display_type: displayType,
        screen_zone: (new URLSearchParams(window.location.search)).get('zone') || 'main'
      })
    })
    return await response.json()
  } catch (error) {
    console.error('Error registering display screen:', error)
    throw error
  }
}

// Authentication
export const login = async (username, password) => {
  try {
    const res = await fetch(`${API_URL}/api/auth/login`, {
      method: 'POST',
      headers: getHeaders(true),
      body: JSON.stringify({ username, password })
    })
    const data = await res.json()
    if (data.token) setAuthToken(data.token)
    return data
  } catch (e) {
    console.error('Login error', e)
    throw e
  }
}

// Get display screens
export const getDisplayScreens = async () => {
  try {
    const response = await fetch(`${API_URL}/api/display-screens`)
    return await response.json()
  } catch (error) {
    console.error('Error fetching display screens:', error)
    throw error
  }
}

// Get display screen details
export const getDisplayScreenDetails = async (screenCode) => {
  try {
    const response = await fetch(`${API_URL}/api/display-screens/${screenCode}`)
    return await response.json()
  } catch (error) {
    console.error('Error fetching display screen details:', error)
    throw error
  }
}

// Get currently serving tickets
export const getNowServing = async () => {
  try {
    const response = await fetch(`${API_URL}/api/tickets/now-serving`)
    return await response.json()
  } catch (error) {
    console.error('Error fetching currently serving tickets:', error)
    throw error
  }
}

// Create user (public registration)
export const createUser = async (username, password, role) => {
  try {
    const response = await fetch(`${API_URL}/api/users/register`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ username, password, role })
    })
    if (!response.ok) {
      throw new Error('Failed to create user')
    }
    return await response.json()
  } catch (error) {
    console.error('Error creating user:', error)
    throw error
  }
}
