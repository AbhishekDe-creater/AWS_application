import { apiRequest } from "./authService";

export const bookingService = {
  async getMyBookings() {
    return apiRequest("/bookings/my");
  },

  async getDriverBookings() {
    return apiRequest("/bookings/driver");
  },

  async requestSeat({ rideId, seatsRequested = 1, pickupPoint = "", passengerNote = "" }) {
    return apiRequest("/bookings", {
      method: "POST",
      body: JSON.stringify({ rideId, seatsRequested, pickupPoint, passengerNote })
    });
  },

  async acceptBooking(bookingId) {
    return apiRequest(`/bookings/${encodeURIComponent(bookingId)}/accept`, {
      method: "PATCH"
    });
  },

  async rejectBooking(bookingId) {
    return apiRequest(`/bookings/${encodeURIComponent(bookingId)}/reject`, {
      method: "PATCH"
    });
  },

  async cancelBooking(bookingId) {
    return apiRequest(`/bookings/${encodeURIComponent(bookingId)}/cancel`, {
      method: "PATCH"
    });
  },

  async getMyTrips() {
    return apiRequest("/trips/my");
  },

  async updateTripStatus(id, status = "COMPLETED") {
    return apiRequest(`/trips/${encodeURIComponent(id)}/complete`, {
      method: "PATCH",
      body: JSON.stringify({ status })
    });
  },

  async submitReport({ reportedUserId = "", rideId = "", reportType = "UNSAFE_TRIP", reason, details = "" }) {
    return apiRequest("/reports", {
      method: "POST",
      body: JSON.stringify({ reportedUserId, rideId, reportType, reason, details })
    });
  },

  async getMyReports() {
    return apiRequest("/reports/my");
  },

  async getNotifications() {
    return apiRequest("/notifications");
  },

  async markNotificationsRead(notificationId = null) {
    return apiRequest("/notifications", {
      method: "PATCH",
      body: JSON.stringify(notificationId ? { notificationId } : {})
    });
  }
};
