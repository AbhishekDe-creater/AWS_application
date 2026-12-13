import { apiRequest } from "./authService";

export const rideService = {
  async getLocations() {
    return apiRequest("/locations");
  },

  async listRides({ destination = "", pickup = "", date = "", timeWindow = "ALL" } = {}) {
    const params = new URLSearchParams();
    if (destination.trim()) params.set("destination", destination.trim());
    if (pickup.trim()) params.set("pickup", pickup.trim());
    if (date) params.set("date", date);
    if (timeWindow && timeWindow !== "ALL") params.set("timeWindow", timeWindow);
    const qs = params.toString();
    return apiRequest(`/rides${qs ? `?${qs}` : ""}`);
  },

  async matchRides({
    pickup = "",
    destination = "",
    departureDate = "",
    preferredTime = "",
    flexibleMinutes = 120,
    seats = 1,
    vehicleType = "ALL"
  } = {}) {
    const params = new URLSearchParams();
    if (pickup.trim()) params.set("pickup", pickup.trim());
    if (destination.trim()) params.set("destination", destination.trim());
    if (departureDate) params.set("departureDate", departureDate);
    if (preferredTime) params.set("preferredTime", preferredTime);
    if (departureDate && preferredTime) {
      const parsed = new Date(`${departureDate}T${preferredTime}:00`);
      if (!Number.isNaN(parsed.getTime())) {
        params.set("desiredDepartureIso", parsed.toISOString());
      }
    }
    if (flexibleMinutes) params.set("flexibleMinutes", String(flexibleMinutes));
    if (seats) params.set("seats", String(seats));
    if (vehicleType && vehicleType !== "ALL") params.set("vehicleType", vehicleType);
    const qs = params.toString();
    return apiRequest(`/rides/match${qs ? `?${qs}` : ""}`);
  },

  async getActiveDrivers({ location = "", destination = "" } = {}) {
    const params = new URLSearchParams();
    if (location.trim()) params.set("location", location.trim());
    if (destination.trim()) params.set("destination", destination.trim());
    const qs = params.toString();
    return apiRequest(`/drivers/active${qs ? `?${qs}` : ""}`);
  },

  async getDriverRides() {
    return apiRequest("/rides?mine=true");
  },

  async getRideById(rideId) {
    return apiRequest(`/rides/${encodeURIComponent(rideId)}`);
  },

  async createRide(payload) {
    return apiRequest("/rides", {
      method: "POST",
      body: JSON.stringify(payload)
    });
  },

  async updateRide(rideId, payload) {
    return apiRequest(`/rides/${encodeURIComponent(rideId)}`, {
      method: "PATCH",
      body: JSON.stringify(payload)
    });
  },

  async cancelRide(rideId) {
    return apiRequest(`/rides/${encodeURIComponent(rideId)}`, {
      method: "DELETE"
    });
  }
};
