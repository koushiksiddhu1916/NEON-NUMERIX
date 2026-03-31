const API_BASE_URL = import.meta.env.VITE_API_URL || "/api"

async function apiRequest(path, options = {}) {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
    ...options,
  })

  const payload = await response.json().catch(() => ({}))

  if (!response.ok) {
    throw new Error(payload.message || "Request failed.")
  }

  return payload
}

export function signupUser(userData) {
  return apiRequest("/auth/signup", {
    method: "POST",
    body: JSON.stringify(userData),
  })
}

export function loginUser(credentials) {
  return apiRequest("/auth/login", {
    method: "POST",
    body: JSON.stringify(credentials),
  })
}

export function fetchUserProfile(userId) {
  return apiRequest(`/users/${userId}`)
}

export function saveMatchStats(matchData) {
  return apiRequest("/stats/match", {
    method: "POST",
    body: JSON.stringify(matchData),
  })
}
