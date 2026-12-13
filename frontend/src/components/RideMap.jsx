import { useEffect, useMemo, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import {
  KIIT_PLACES,
  findPlaceCoords,
  getRideRoutePoints,
  estimateDistanceKm,
  buildBhubaneswarRoadPath
} from "../assets/locations";

const CAMPUS_CENTER = [20.3545, 85.8187];
const BBSR_CENTER = [20.2961, 85.8245];
const MAP_KEY_STORAGE = "kiit_shareride_map_api_config";

// Reliable OpenStreetMap tiles (200 OK on all Indian/local networks) + CSS Uber Dark filter
const BUILTIN_TILES = {
  dark: {
    label: "Dark",
    url: "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
    attribution: "&copy; OpenStreetMap contributors",
    maxZoom: 19,
    isDark: true,
    invertDarkTiles: true
  },
  street: {
    label: "Street",
    url: "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
    attribution: "&copy; OpenStreetMap contributors",
    maxZoom: 19,
    isDark: false,
    invertDarkTiles: false
  },
  carto: {
    label: "Carto",
    url: "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png",
    attribution: "&copy; OpenStreetMap &copy; CARTO",
    maxZoom: 19,
    isDark: true,
    invertDarkTiles: false
  }
};

const API_MAP_PROVIDERS = {
  maptiler: {
    name: "MapTiler Dark",
    buildUrl: (key) =>
      `https://api.maptiler.com/maps/streets-v2-dark/256/{z}/{x}/{y}.png?key=${encodeURIComponent(key)}`,
    attribution: "&copy; MapTiler &copy; OpenStreetMap",
    maxZoom: 20,
    isDark: true,
    invertDarkTiles: false
  },
  geoapify: {
    name: "Geoapify Dark Matter",
    buildUrl: (key) =>
      `https://maps.geoapify.com/v1/tile/dark-matter-brown/{z}/{x}/{y}.png?apiKey=${encodeURIComponent(key)}`,
    attribution: "Powered by Geoapify &copy; OpenStreetMap",
    maxZoom: 20,
    isDark: true,
    invertDarkTiles: false
  },
  mapbox: {
    name: "Mapbox Dark",
    buildUrl: (key) =>
      `https://api.mapbox.com/styles/v1/mapbox/dark-v11/tiles/256/{z}/{x}/{y}@2x?access_token=${encodeURIComponent(key)}`,
    attribution: "&copy; Mapbox &copy; OpenStreetMap",
    maxZoom: 20,
    isDark: true,
    invertDarkTiles: false
  },
  stadia: {
    name: "Stadia Alidade Smooth Dark",
    buildUrl: (key) =>
      `https://tiles.stadiamaps.com/tiles/alidade_smooth_dark/{z}/{x}/{y}{r}.png?api_key=${encodeURIComponent(key)}`,
    attribution: "&copy; Stadia Maps &copy; OpenStreetMap",
    maxZoom: 20,
    isDark: true,
    invertDarkTiles: false
  }
};

function loadSavedApiMapConfig() {
  const envProvider = (import.meta.env.VITE_MAP_PROVIDER || "").trim().toLowerCase();
  const envKey = (import.meta.env.VITE_MAP_API_KEY || "").trim();
  try {
    const raw = localStorage.getItem(MAP_KEY_STORAGE);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed?.provider && parsed?.apiKey) return parsed;
    }
  } catch {
    // Ignore storage parse error
  }
  if (envProvider && envKey && API_MAP_PROVIDERS[envProvider]) {
    return { provider: envProvider, apiKey: envKey };
  }
  return { provider: "maptiler", apiKey: "" };
}

const routeCache = new Map();

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function haversineKm(a, b) {
  const toRad = (d) => (d * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(b[0] - a[0]);
  const dLng = toRad(b[1] - a[1]);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a[0])) * Math.cos(toRad(b[0])) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

function computeBearingDeg(from, to) {
  if (!from || !to) return 0;
  const toRad = (d) => (d * Math.PI) / 180;
  const toDeg = (r) => (r * 180) / Math.PI;
  const lat1 = toRad(from[0]);
  const lat2 = toRad(to[0]);
  const dLng = toRad(to[1] - from[1]);
  const y = Math.sin(dLng) * Math.cos(lat2);
  const x = Math.cos(lat1) * Math.sin(lat2) - Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLng);
  return (toDeg(Math.atan2(y, x)) + 360) % 360;
}

function buildDistanceIndex(latLngs) {
  const cum = [0];
  for (let i = 1; i < latLngs.length; i++) {
    cum.push(cum[i - 1] + haversineKm(latLngs[i - 1], latLngs[i]));
  }
  return { cum, total: cum[cum.length - 1] || 0 };
}

function slicePathAtProgress(latLngs, distIdx, progress) {
  if (!latLngs || latLngs.length === 0) return { swept: [], head: null, bearing: 0 };
  if (latLngs.length === 1 || distIdx.total === 0) {
    return { swept: [latLngs[0]], head: latLngs[0], bearing: 0 };
  }

  const p = Math.max(0, Math.min(1, progress));
  if (p >= 1) {
    const last = latLngs[latLngs.length - 1];
    const prev = latLngs[latLngs.length - 2];
    return { swept: latLngs, head: last, bearing: computeBearingDeg(prev, last) };
  }

  const targetDist = p * distIdx.total;
  const swept = [latLngs[0]];
  for (let i = 1; i < latLngs.length; i++) {
    if (distIdx.cum[i] <= targetDist) {
      swept.push(latLngs[i]);
    } else {
      const segStart = latLngs[i - 1];
      const segEnd = latLngs[i];
      const segLen = distIdx.cum[i] - distIdx.cum[i - 1];
      const frac = segLen > 0 ? (targetDist - distIdx.cum[i - 1]) / segLen : 0;
      const head = [
        segStart[0] + (segEnd[0] - segStart[0]) * frac,
        segStart[1] + (segEnd[1] - segStart[1]) * frac
      ];
      swept.push(head);
      return { swept, head, bearing: computeBearingDeg(segStart, segEnd) };
    }
  }
  const last = latLngs[latLngs.length - 1];
  return { swept: latLngs, head: last, bearing: computeBearingDeg(latLngs[latLngs.length - 2], last) };
}

async function fetchRoadRoute(points, signal) {
  if (points.length < 2) return null;
  const key = points.map((p) => `${p.lat.toFixed(4)},${p.lng.toFixed(4)}`).join(";");
  if (routeCache.has(key)) return routeCache.get(key);

  const coordsParam = points.map((p) => `${p.lng},${p.lat}`).join(";");
  const url = `https://router.project-osrm.org/route/v1/driving/${coordsParam}?overview=full&geometries=geojson&steps=false`;

  try {
    const res = await fetch(url, { signal });
    if (!res.ok) throw new Error("OSRM error");
    const data = await res.json();
    const route = data?.routes?.[0];
    if (!route?.geometry?.coordinates?.length) throw new Error("No geometry");

    const latLngs = route.geometry.coordinates.map(([lng, lat]) => [lat, lng]);
    const result = {
      latLngs,
      distanceKm: Number((route.distance / 1000).toFixed(1)),
      durationMin: Math.max(2, Math.round(route.duration / 60)),
      isRoadGeometry: true
    };
    routeCache.set(key, result);
    return result;
  } catch {
    return null;
  }
}

function createTopDownVehicleHtml(vehicleType = "CAR", rotationDeg = 0, isSelected = false) {
  const ringGlow = isSelected
    ? "filter:drop-shadow(0 0 8px rgba(255,255,255,0.65)) drop-shadow(0 6px 10px rgba(0,0,0,0.7));"
    : "filter:drop-shadow(0 4px 8px rgba(0,0,0,0.65));";

  if (vehicleType === "BIKE") {
    return `<div style="width:28px;height:38px;display:flex;align-items:center;justify-content:center;transform:rotate(${rotationDeg}deg);${ringGlow}">
      <svg width="20" height="34" viewBox="0 0 20 34" fill="none" xmlns="http://www.w3.org/2000/svg">
        <rect x="7" y="1" width="6" height="8" rx="2.5" fill="#1f2937"/>
        <rect x="7" y="25" width="6" height="8" rx="2.5" fill="#1f2937"/>
        <rect x="3" y="8" width="14" height="3" rx="1.5" fill="#d1d5db"/>
        <rect x="5" y="9" width="10" height="16" rx="4" fill="#ffffff" stroke="#cbd5e1" stroke-width="1"/>
        <rect x="7" y="14" width="6" height="8" rx="2" fill="#111827"/>
        <circle cx="10" cy="6" r="1.5" fill="#fef08a"/>
      </svg>
    </div>`;
  }

  const accentRoof = vehicleType === "CAB_SPLIT" ? "#e2e8f0" : "#f8fafc";
  return `<div style="width:32px;height:44px;display:flex;align-items:center;justify-content:center;transform:rotate(${rotationDeg}deg);${ringGlow}">
    <svg width="24" height="40" viewBox="0 0 24 40" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect x="2" y="2" width="20" height="36" rx="7" fill="#ffffff" stroke="${isSelected ? "#10b981" : "#cbd5e1"}" stroke-width="1.2"/>
      <path d="M5 12C5 9.5 7 8 12 8C17 8 19 9.5 19 12L18 16H6L5 12Z" fill="#1f2937"/>
      <rect x="5.5" y="15.5" width="13" height="11" rx="3" fill="${accentRoof}" stroke="#e2e8f0" stroke-width="0.8"/>
      <path d="M6 27H18L19 30.5C19 32 17 33 12 33C7 33 5 32 5 30.5L6 27Z" fill="#1f2937"/>
      <rect x="4" y="2.5" width="4" height="1.8" rx="0.9" fill="#fef08a"/>
      <rect x="16" y="2.5" width="4" height="1.8" rx="0.9" fill="#fef08a"/>
      <rect x="4.5" y="35.5" width="4" height="1.8" rx="0.9" fill="#ef4444"/>
      <rect x="15.5" y="35.5" width="4" height="1.8" rx="0.9" fill="#ef4444"/>
    </svg>
  </div>`;
}

function createDriverVehicleIcon(vehicleType, rotationDeg, isSelected) {
  return L.divIcon({
    className: "sr-uber-car-wrap",
    html: createTopDownVehicleHtml(vehicleType, rotationDeg, isSelected),
    iconSize: [32, 44],
    iconAnchor: [16, 22],
    popupAnchor: [0, -18]
  });
}

function createUberSquarePin(isDest = false) {
  if (!isDest) {
    return L.divIcon({
      className: "sr-uber-square-wrap",
      html: `<div class="sr-uber-pickup-square"><span class="sr-uber-pickup-dot"></span></div>`,
      iconSize: [18, 18],
      iconAnchor: [9, 9]
    });
  }
  return L.divIcon({
    className: "sr-uber-square-wrap",
    html: `<div class="sr-uber-drop-circle"><span class="sr-uber-drop-inner"></span></div>`,
    iconSize: [20, 20],
    iconAnchor: [10, 10]
  });
}

function createEtaCalloutIcon(durationMin, distanceKm) {
  return L.divIcon({
    className: "sr-uber-eta-wrap",
    html: `
      <div class="sr-uber-eta-pill">
        <span>${durationMin} min</span>
        <span class="sr-uber-eta-km">${distanceKm} km</span>
      </div>
    `,
    iconSize: [116, 30],
    iconAnchor: [58, 36]
  });
}

export default function RideMap({
  pickup = "",
  destination = "",
  waypoints = [],
  rides = [],
  selectedRideId = null,
  onSelectRide = null,
  onPickLocation = null,
  title = "Bhubaneswar & KIIT Live Map",
  subtitle = "Pickup zones • shared routes • nearby riders",
  height = 500,
  defaultStyle = "dark",
  uberOverlay = true
}) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const tileLayerRef = useRef(null);
  const layerGroupRef = useRef(null);
  const animLayerRef = useRef(null);
  const rafRef = useRef(null);

  const [apiMapConfig, setApiMapConfig] = useState(() => loadSavedApiMapConfig());
  const [showKeyModal, setShowKeyModal] = useState(false);
  const [draftProvider, setDraftProvider] = useState(() => apiMapConfig.provider || "maptiler");
  const [draftKey, setDraftKey] = useState(() => apiMapConfig.apiKey || "");

  const [viewMode, setViewMode] = useState("all");
  const [mapStyle, setMapStyle] = useState(() =>
    apiMapConfig.apiKey ? "custom_api" : defaultStyle
  );
  const [roadRoute, setRoadRoute] = useState(null);

  const parsedWaypoints = useMemo(() => {
    if (Array.isArray(waypoints)) return waypoints.filter(Boolean);
    return String(waypoints || "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
  }, [waypoints]);

  const selectedRide = useMemo(
    () => rides.find((r) => r.rideId === selectedRideId) || null,
    [rides, selectedRideId]
  );

  const activeRouteInfo = useMemo(() => {
    if (selectedRide) {
      const pts = getRideRoutePoints(selectedRide);
      const fallbackKm =
        selectedRide.distanceKm ||
        estimateDistanceKm(selectedRide.pickup || selectedRide.origin, selectedRide.destination);
      return {
        pickupName: selectedRide.pickup || selectedRide.origin,
        destName: selectedRide.destination,
        vehicleType: selectedRide.vehicleType || "CAR",
        points: pts,
        fallbackKm
      };
    }

    const rawStops = [pickup, ...parsedWaypoints, destination].filter(Boolean);
    const pts = rawStops
      .map((s) => {
        const found = findPlaceCoords(s);
        return found ? { name: s, canonicalName: found.name, lat: found.lat, lng: found.lng } : null;
      })
      .filter(Boolean);

    return {
      pickupName: pickup,
      destName: destination,
      vehicleType: "CAR",
      points: pts,
      fallbackKm: pickup && destination ? estimateDistanceKm(pickup, destination) : null
    };
  }, [selectedRide, pickup, parsedWaypoints, destination]);

  const activeTileConfig = useMemo(() => {
    if (mapStyle === "custom_api" && apiMapConfig.apiKey && API_MAP_PROVIDERS[apiMapConfig.provider]) {
      const p = API_MAP_PROVIDERS[apiMapConfig.provider];
      return {
        url: p.buildUrl(apiMapConfig.apiKey),
        attribution: p.attribution,
        maxZoom: p.maxZoom,
        isDark: p.isDark,
        invertDarkTiles: p.invertDarkTiles,
        label: p.name
      };
    }
    return BUILTIN_TILES[mapStyle] || BUILTIN_TILES.dark;
  }, [mapStyle, apiMapConfig]);

  // Initialize Leaflet map centered on Bhubaneswar
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return undefined;
    if (typeof navigator !== "undefined" && /jsdom/i.test(navigator.userAgent || "")) {
      return undefined;
    }

    let mapInstance = null;
    try {
      mapInstance = L.map(containerRef.current, {
        zoomControl: false,
        scrollWheelZoom: true
      }).setView(BBSR_CENTER, 12);

      L.control.zoom({ position: "bottomright" }).addTo(mapInstance);

      tileLayerRef.current = L.tileLayer(activeTileConfig.url, {
        maxZoom: activeTileConfig.maxZoom,
        attribution: activeTileConfig.attribution
      }).addTo(mapInstance);

      layerGroupRef.current = L.layerGroup().addTo(mapInstance);
      animLayerRef.current = L.layerGroup().addTo(mapInstance);
      mapRef.current = mapInstance;
    } catch {
      // Safe fallback if renderer is unavailable
    }

    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      if (mapInstance) {
        try {
          mapInstance.remove();
        } catch {
          // Ignore teardown errors
        }
      }
      mapRef.current = null;
      tileLayerRef.current = null;
      layerGroupRef.current = null;
      animLayerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Switch map tile layer dynamically
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (tileLayerRef.current) {
      map.removeLayer(tileLayerRef.current);
    }
    tileLayerRef.current = L.tileLayer(activeTileConfig.url, {
      maxZoom: activeTileConfig.maxZoom,
      attribution: activeTileConfig.attribution
    }).addTo(map);
  }, [activeTileConfig]);

  // Try OSRM live routing; Bhubaneswar arterial road graph handles offline/blocked networks seamlessly
  useEffect(() => {
    if (typeof navigator !== "undefined" && /jsdom/i.test(navigator.userAgent || "")) {
      return undefined;
    }
    if (activeRouteInfo.points.length < 2) {
      setRoadRoute(null);
      return undefined;
    }

    const controller = new AbortController();
    fetchRoadRoute(activeRouteInfo.points, controller.signal).then((res) => {
      if (!controller.signal.aborted) {
        setRoadRoute(res);
      }
    });

    return () => controller.abort();
  }, [activeRouteInfo]);

  // Render Bhubaneswar hubs, top-down white cars, and single progressive line animation
  useEffect(() => {
    const map = mapRef.current;
    const group = layerGroupRef.current;
    const animGroup = animLayerRef.current;
    if (!map || !group || !animGroup) return;

    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    group.clearLayers();
    animGroup.clearLayers();

    const boundsPoints = [];
    const isDark = activeTileConfig.isDark;

    // 1. Bhubaneswar & KIIT Landmark Pins
    KIIT_PLACES.forEach((place) => {
      const isCampusHub = place.name === "KIIT Campus 15";
      const marker = L.circleMarker([place.lat, place.lng], {
        radius: isCampusHub ? 7 : place.isHub ? 5 : 3.5,
        color: isCampusHub ? "#ffffff" : isDark ? "#94a3b8" : "#1d6fb8",
        fillColor: isCampusHub ? "#10b981" : isDark ? "#1e293b" : "#bae6fd",
        fillOpacity: isCampusHub ? 1 : 0.88,
        weight: isCampusHub ? 2.5 : 1.5
      });

      const popupEl = document.createElement("div");
      popupEl.style.fontSize = "12px";
      popupEl.innerHTML = `<strong style="color:#14251f">${escapeHtml(place.name)}</strong><div style="color:#64748b;margin-top:2px">${
        isCampusHub ? "Main KIIT Student Hub" : place.isHub ? "Bhubaneswar Transit Hub" : "Campus / City Stop"
      }</div>`;

      if (onPickLocation) {
        const btnRow = document.createElement("div");
        btnRow.style.display = "flex";
        btnRow.style.gap = "6px";
        btnRow.style.marginTop = "8px";

        const pickBtn = document.createElement("button");
        pickBtn.type = "button";
        pickBtn.textContent = "Set Pickup";
        pickBtn.style.cssText =
          "border:0;background:#111827;color:#fff;padding:4px 8px;border-radius:6px;font-size:11px;font-weight:700;cursor:pointer;";
        pickBtn.onclick = () => {
          onPickLocation("pickup", place.name);
          map.closePopup();
        };

        const destBtn = document.createElement("button");
        destBtn.type = "button";
        destBtn.textContent = "Set Dest";
        destBtn.style.cssText =
          "border:1px solid #cbd5e1;background:#fff;color:#14251f;padding:4px 8px;border-radius:6px;font-size:11px;font-weight:700;cursor:pointer;";
        destBtn.onclick = () => {
          onPickLocation("destination", place.name);
          map.closePopup();
        };

        btnRow.appendChild(pickBtn);
        btnRow.appendChild(destBtn);
        popupEl.appendChild(btnRow);
      }

      marker.bindPopup(popupEl).addTo(group);
    });

    // 2. Top-down white vehicles for available rides on the Bhubaneswar map
    const headings = [12, 85, 175, 25, 310, 145];
    rides.forEach((ride, index) => {
      const originPlace = findPlaceCoords(ride.currentLocation || ride.pickup || ride.origin);
      if (!originPlace) return;
      const destPlace = findPlaceCoords(ride.destination);
      const isSelected = ride.rideId === selectedRideId;

      const jitterLat = (index % 3) * 0.0014 - 0.0007;
      const jitterLng = (Math.floor(index / 3) % 3) * 0.0016 - 0.0008;
      const carPos = isSelected
        ? [originPlace.lat, originPlace.lng]
        : [originPlace.lat + jitterLat, originPlace.lng + jitterLng];

      const bearing = destPlace
        ? computeBearingDeg([originPlace.lat, originPlace.lng], [destPlace.lat, destPlace.lng])
        : headings[index % headings.length];

      const marker = L.marker(carPos, {
        icon: createDriverVehicleIcon(ride.vehicleType || "CAR", bearing, isSelected),
        zIndexOffset: isSelected ? 650 : 350
      });

      const popupEl = document.createElement("div");
      popupEl.style.fontSize = "12px";
      popupEl.style.minWidth = "185px";
      popupEl.innerHTML = `
        <div style="font-weight:800;color:#14251f">${escapeHtml(ride.driverName)}</div>
        <div style="color:#475569;margin-top:2px">${escapeHtml(ride.pickup || ride.origin)} → ${escapeHtml(
        ride.destination
      )}</div>
        <div style="color:#087f5b;font-weight:700;margin-top:4px">₹${
          ride.estimatedPerPersonCost ?? ride.pricePerSeat ?? 0
        }/seat • ${ride.availableSeats} seats left</div>
      `;

      if (onSelectRide) {
        const selectBtn = document.createElement("button");
        selectBtn.type = "button";
        selectBtn.textContent = isSelected ? "Selected Ride" : "Choose This Ride";
        selectBtn.style.cssText =
          "margin-top:8px;width:100%;border:0;background:#111827;color:#fff;padding:6px 10px;border-radius:7px;font-size:11px;font-weight:700;cursor:pointer;";
        selectBtn.onclick = () => {
          onSelectRide(ride);
          map.closePopup();
        };
        popupEl.appendChild(selectBtn);
      }

      marker.bindPopup(popupEl).addTo(group);
      boundsPoints.push(carPos);
    });

    // 3. Single continuous progressive line animation along Bhubaneswar roads
    const pts = activeRouteInfo.points;
    if (pts.length >= 2) {
      const roadPath =
        roadRoute?.latLngs?.length >= 2 ? roadRoute.latLngs : buildBhubaneswarRoadPath(pts);
      const totalKm = roadRoute?.distanceKm || activeRouteInfo.fallbackKm || 12;
      const totalMin = roadRoute?.durationMin || Math.max(4, Math.round((totalKm / 28) * 60));

      // Continuous Back Line from pickup all the way up to destination
      L.polyline(roadPath, {
        color: isDark ? "#525866" : "#94a3b8",
        weight: 4.5,
        opacity: 0.9,
        lineCap: "round",
        lineJoin: "round"
      }).addTo(group);

      // Single solid foreground line starting from pickup and growing cleanly up to destination
      const activeLine = L.polyline([roadPath[0]], {
        color: isDark ? "#ffffff" : "#087f5b",
        weight: 4.5,
        opacity: 1,
        lineCap: "round",
        lineJoin: "round"
      }).addTo(animGroup);

      const distIdx = buildDistanceIndex(roadPath);
      const midSlice = slicePathAtProgress(roadPath, distIdx, 0.55);
      if (midSlice.head) {
        L.marker(midSlice.head, {
          icon: createEtaCalloutIcon(totalMin, totalKm),
          zIndexOffset: 850,
          interactive: false
        }).addTo(group);
      }

      let cumulativeKm = 0;
      pts.forEach((p, idx) => {
        const isStart = idx === 0;
        const isEnd = idx === pts.length - 1;
        if (idx > 0) {
          cumulativeKm += Math.max(
            1,
            Math.round(haversineKm([pts[idx - 1].lat, pts[idx - 1].lng], [p.lat, p.lng]) * 1.3)
          );
        }

        if (isStart) {
          L.marker([p.lat, p.lng], {
            icon: createUberSquarePin(false),
            zIndexOffset: 760
          })
            .bindPopup(`<b>Pickup</b><br/>${escapeHtml(p.name)}`)
            .addTo(group);
        } else if (isEnd) {
          L.marker([p.lat, p.lng], {
            icon: createUberSquarePin(true),
            zIndexOffset: 760
          })
            .bindPopup(`<b>Destination</b><br/>${escapeHtml(p.name)}<br/>${totalKm} km • ~${totalMin} min`)
            .addTo(group);
        } else {
          L.marker([p.lat, p.lng], {
            icon: L.divIcon({
              className: "sr-waypoint-wrap",
              html: `<div class="sr-waypoint-badge">${idx}</div>`,
              iconSize: [22, 22],
              iconAnchor: [11, 11]
            }),
            zIndexOffset: 720
          })
            .bindPopup(`<b>Stop #${idx}: ${escapeHtml(p.name)}</b><br/>~${cumulativeKm} km`)
            .addTo(group);
        }
        boundsPoints.push([p.lat, p.lng]);
      });

      const startFrame = slicePathAtProgress(roadPath, distIdx, 0);
      const vehicleMarker = L.marker(startFrame.head || roadPath[0], {
        icon: createDriverVehicleIcon(activeRouteInfo.vehicleType, startFrame.bearing, true),
        zIndexOffset: 920,
        interactive: false
      }).addTo(animGroup);

      const sweepMs = 5200;
      const pauseMs = 900;
      const totalCycleMs = sweepMs + pauseMs;
      let startTs = null;

      const tick = (ts) => {
        if (!startTs) startTs = ts;
        const elapsed = (ts - startTs) % totalCycleMs;
        const progress = elapsed >= sweepMs ? 1 : elapsed / sweepMs;
        const frame = slicePathAtProgress(roadPath, distIdx, progress);
        if (frame.swept.length >= 1) {
          activeLine.setLatLngs(frame.swept);
        }
        if (frame.head) {
          vehicleMarker.setLatLng(frame.head);
          const inner = vehicleMarker.getElement()?.firstElementChild;
          if (inner) {
            inner.style.transform = `rotate(${frame.bearing}deg)`;
          }
        }
        rafRef.current = requestAnimationFrame(tick);
      };
      rafRef.current = requestAnimationFrame(tick);
    } else if (pts.length === 1) {
      L.marker([pts[0].lat, pts[0].lng], {
        icon: createUberSquarePin(false),
        zIndexOffset: 760
      })
        .bindPopup(`<b>Selected Stop</b><br/>${escapeHtml(pts[0].name)}`)
        .addTo(group);
      boundsPoints.push([pts[0].lat, pts[0].lng]);
    }

    if (viewMode === "campus") {
      map.setView(CAMPUS_CENTER, 15);
    } else if (viewMode === "bhubaneswar") {
      map.setView(BBSR_CENTER, 12);
    } else if (boundsPoints.length >= 2) {
      try {
        map.fitBounds(L.latLngBounds(boundsPoints), { padding: [52, 52], maxZoom: 15 });
      } catch {
        map.setView(BBSR_CENTER, 12);
      }
    } else if (boundsPoints.length === 1) {
      map.setView(boundsPoints[0], 14);
    } else {
      map.setView(BBSR_CENTER, 12);
    }
  }, [rides, activeRouteInfo, roadRoute, selectedRide, selectedRideId, viewMode, activeTileConfig, onSelectRide, onPickLocation]);

  function handleSaveApiMap(e) {
    e.preventDefault();
    const nextCfg = {
      provider: draftProvider,
      apiKey: draftKey.trim()
    };
    setApiMapConfig(nextCfg);
    try {
      if (nextCfg.apiKey) {
        localStorage.setItem(MAP_KEY_STORAGE, JSON.stringify(nextCfg));
        setMapStyle("custom_api");
      } else {
        localStorage.removeItem(MAP_KEY_STORAGE);
        if (mapStyle === "custom_api") setMapStyle("dark");
      }
    } catch {
      // Ignore storage failure
    }
    setShowKeyModal(false);
  }

  const displayedKm = roadRoute?.distanceKm || activeRouteInfo.fallbackKm;
  const displayedMin =
    roadRoute?.durationMin || (displayedKm ? Math.max(4, Math.round((displayedKm / 28) * 60)) : null);

  return (
    <section
      className={`mapbox ${activeTileConfig.isDark ? "mapbox-uber" : ""} ${
        activeTileConfig.invertDarkTiles ? "sr-dark-tiles" : ""
      }`}
      aria-label="Interactive Bhubaneswar KIIT ShareRide Map"
    >
      <div className="maphead">
        <div>
          <strong>{title}</strong>
          <small>
            {selectedRide
              ? `Live route: ${selectedRide.pickup || selectedRide.origin} → ${selectedRide.destination}${
                  displayedKm ? ` (${displayedKm} km • ~${displayedMin} min)` : ""
                }`
              : displayedKm
              ? `${activeRouteInfo.pickupName} → ${activeRouteInfo.destName} (${displayedKm} km • ~${displayedMin} min)`
              : subtitle}
          </small>
        </div>
        <div className="maptools" style={{ flexWrap: "wrap" }}>
          <button
            type="button"
            className={`pill ${viewMode === "all" ? "active" : ""}`}
            onClick={() => setViewMode("all")}
          >
            All matches
          </button>
          <button
            type="button"
            className={`pill ${viewMode === "bhubaneswar" ? "active" : ""}`}
            onClick={() => setViewMode("bhubaneswar")}
          >
            Bhubaneswar
          </button>
          <button
            type="button"
            className={`pill ${viewMode === "campus" ? "active" : ""}`}
            onClick={() => setViewMode("campus")}
          >
            KIIT campus
          </button>
          <button
            type="button"
            className={`pill ${mapStyle === "dark" ? "active" : ""}`}
            onClick={() => setMapStyle("dark")}
          >
            Dark
          </button>
          <button
            type="button"
            className={`pill ${mapStyle === "street" ? "active" : ""}`}
            onClick={() => setMapStyle("street")}
          >
            Street
          </button>
          <button
            type="button"
            className={`pill ${mapStyle === "carto" ? "active" : ""}`}
            onClick={() => setMapStyle("carto")}
          >
            Carto
          </button>
          <button
            type="button"
            className={`pill ${mapStyle === "custom_api" ? "active" : ""}`}
            onClick={() => {
              if (apiMapConfig.apiKey && mapStyle !== "custom_api") {
                setMapStyle("custom_api");
              } else {
                setShowKeyModal((p) => !p);
              }
            }}
            onDoubleClick={() => setShowKeyModal(true)}
            title="Use an alternate map provider with your own API key (MapTiler, Geoapify, Mapbox, Stadia)"
          >
            {apiMapConfig.apiKey ? "API Map ✓" : "+ API Map"}
          </button>
        </div>
      </div>

      {showKeyModal && (
        <form className="sr-api-map-bar" onSubmit={handleSaveApiMap}>
          <select
            aria-label="Map API provider"
            className="select"
            style={{ width: "auto", minWidth: "185px" }}
            value={draftProvider}
            onChange={(e) => setDraftProvider(e.target.value)}
          >
            {Object.entries(API_MAP_PROVIDERS).map(([id, p]) => (
              <option key={id} value={id}>
                {p.name}
              </option>
            ))}
          </select>
          <input
            aria-label="Map Provider API Key"
            type="password"
            className="input"
            placeholder="Paste MapTiler / Geoapify / Mapbox / Stadia API key"
            value={draftKey}
            onChange={(e) => setDraftKey(e.target.value)}
          />
          <button type="submit" className="btn btn-primary btn-sm">
            Apply Map
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => setShowKeyModal(false)}
          >
            Close
          </button>
        </form>
      )}

      <div style={{ position: "relative" }}>
        {uberOverlay && activeRouteInfo.pickupName && (
          <div className="sr-uber-top-pill" title="Active route">
            <span className="sr-uber-top-sub">◎ {activeRouteInfo.pickupName}</span>
            {activeRouteInfo.destName && (
              <strong className="sr-uber-top-main">→ {activeRouteInfo.destName}</strong>
            )}
          </div>
        )}

        <div ref={containerRef} className="leaflet-host" style={{ height: `${height}px`, width: "100%" }} />

        <div className="mapnote">
          <span className="dot" /> {rides.length} active ride{rides.length === 1 ? "" : "s"} in Bhubaneswar &nbsp;{" "}
          <span style={{ color: activeTileConfig.isDark ? "#ffffff" : "#087f5b", fontWeight: 800 }}>━</span>{" "}
          {displayedKm ? `${displayedKm} km road route` : "Planned shared route"}
          {mapStyle === "custom_api" && apiMapConfig.apiKey
            ? ` • ${API_MAP_PROVIDERS[apiMapConfig.provider]?.name}`
            : ""}
        </div>
      </div>
    </section>
  );
}
