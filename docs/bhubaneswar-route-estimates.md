# KIIT ShareRide – Bhubaneswar Route Estimate Catalogue

Origin: KIIT University, Patia, Bhubaneswar.

The JSON catalogue at `backend/database/bhubaneswar-routes.json` contains destination names, approximate road-distance planning values, off-peak ETA ranges, and peak ETA ranges. It is a **fallback dataset**, not exact surveyed route data and not live traffic information. The app must not label these values as exact.

For accurate production quotes, call Google Maps Routes API (traffic-aware `computeRoutes`) or Mapbox Directions API using the driver's actual pickup coordinates and destination coordinates. Store the returned route distance, duration, traffic-aware duration, provider, and retrieval timestamp on the ride. Never use a KIIT-origin fallback distance when pickup is somewhere else.

The backend calculator attaches `travelTimeEstimate` only for known KIIT-origin locations. For arbitrary pickup/destination pairs, configure a live routing provider; the legacy 12 km compatibility fallback is not an accurate route quote.

## Fields
- `distanceKm`: approximate road distance from KIIT University / Patia.
- `offPeakMinutes.min/max`: indicative non-rush-hour travel-time range.
- `peakMinutes.min/max`: indicative peak-hour travel-time range.
- `estimateStatus`: `approximate_fallback`.

## Important
Re-check every distance and ETA against the routing provider before using this catalogue for actual fare calculation or passenger promises. Weekend/outstation values are especially traffic- and route-dependent.
