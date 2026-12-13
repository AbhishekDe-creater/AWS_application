const API_BASE = import.meta.env.VITE_API_BASE_URL || "/api";
const TOKEN_KEY = "kiit_shareride_token";
const USER_KEY = "kiit_shareride_user";

export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function getStoredUser() {
  const raw = localStorage.getItem(USER_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function saveSession(token, user) {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  if (user) localStorage.setItem(USER_KEY, JSON.stringify(user));
  window.dispatchEvent(new Event("kiit-auth-change"));
}

export function clearSession() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
  window.dispatchEvent(new Event("kiit-auth-change"));
}

export async function apiRequest(path, options = {}) {
  const token = getToken();
  const headers = {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {})
  };

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers
  });

  const data = await response.json().catch(() => ({}));
  if (response.status === 401 && getToken()) {
    clearSession();
  }
  if (!response.ok) {
    throw new Error(data.error || `Request failed with status ${response.status}`);
  }
  return data;
}

export const authService = {
  async register(payload) {
    const data = await apiRequest("/auth/register", {
      method: "POST",
      body: JSON.stringify(payload)
    });
    saveSession(data.token, data.user);
    return data;
  },

  async verifyEmail(email, code) {
    return apiRequest("/auth/verify-email", {
      method: "POST",
      body: JSON.stringify({ email, code })
    });
  },

  async login(email, password, portal) {
    const data = await apiRequest("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password, portal })
    });
    saveSession(data.token, data.user);
    return data;
  },

  async forgotPassword(email) {
    return apiRequest("/auth/forgot-password", {
      method: "POST",
      body: JSON.stringify({ email })
    });
  },

  async resetPassword(email, code, newPassword) {
    return apiRequest("/auth/reset-password", {
      method: "POST",
      body: JSON.stringify({ email, code, newPassword })
    });
  },

  async switchRole(targetPortal) {
    const data = await apiRequest("/auth/switch-role", {
      method: "POST",
      body: JSON.stringify({ targetPortal })
    });
    saveSession(data.token, data.user);
    return data;
  },

  async getProfile() {
    const data = await apiRequest("/profile");
    if (data.user) {
      saveSession(getToken(), data.user);
    }
    return data;
  },

  async updateProfile(payload) {
    const data = await apiRequest("/profile", {
      method: "PATCH",
      body: JSON.stringify(payload)
    });
    if (data.user) {
      saveSession(getToken(), data.user);
    }
    return data.user;
  },

  async updateDriverLocation(payload) {
    const data = await apiRequest("/driver/location", {
      method: "PATCH",
      body: JSON.stringify(payload)
    });
    if (data.user) {
      saveSession(getToken(), data.user);
    }
    return data;
  },

  async logout() {
    try {
      if (getToken()) {
        await apiRequest("/auth/logout", { method: "POST" });
      }
    } catch {
      // Ignore network errors during logout
    }
    clearSession();
  }
};
