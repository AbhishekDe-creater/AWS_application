import { useState } from "react";
import { Search } from "lucide-react";
import { KIIT_LOCATIONS } from "../assets/locations";

export default function SearchBar({ initialValues = {}, onSearch, buttonLabel = "Find Rides" }) {
  const [pickup, setPickup] = useState(initialValues.pickup || initialValues.origin || "");
  const [destination, setDestination] = useState(initialValues.destination || "");
  const [departureDate, setDepartureDate] = useState(initialValues.departureDate || "");
  const [preferredTime, setPreferredTime] = useState(initialValues.preferredTime || "");
  const [flexibleMinutes, setFlexibleMinutes] = useState(initialValues.flexibleMinutes || 120);
  const [seats, setSeats] = useState(initialValues.seats || 1);

  function handleSubmit(e) {
    e.preventDefault();
    onSearch({
      pickup,
      destination,
      departureDate,
      preferredTime,
      flexibleMinutes: Number(flexibleMinutes),
      seats: Number(seats)
    });
  }

  return (
    <form className="card" onSubmit={handleSubmit}>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))",
          gap: "0.75rem",
          alignItems: "end"
        }}
      >
        <div className="form-group">
          <label className="form-label" htmlFor="search-pickup">
            Pickup Location
          </label>
          <input
            id="search-pickup"
            list="kiit-location-options"
            className="input"
            placeholder="e.g. KIIT Campus 15"
            value={pickup}
            onChange={(e) => setPickup(e.target.value)}
          />
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="search-destination">
            Destination
          </label>
          <input
            id="search-destination"
            list="kiit-location-options"
            className="input"
            placeholder="e.g. Bhubaneswar Airport"
            value={destination}
            onChange={(e) => setDestination(e.target.value)}
          />
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="search-date">
            Departure Date
          </label>
          <input
            id="search-date"
            type="date"
            className="input"
            value={departureDate}
            onChange={(e) => setDepartureDate(e.target.value)}
          />
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="search-time">
            Preferred Time
          </label>
          <input
            id="search-time"
            type="time"
            className="input"
            value={preferredTime}
            onChange={(e) => setPreferredTime(e.target.value)}
          />
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="search-flex">
            Flexible Window
          </label>
          <select
            id="search-flex"
            className="select"
            value={flexibleMinutes}
            onChange={(e) => setFlexibleMinutes(Number(e.target.value))}
          >
            <option value={30}>± 30 mins</option>
            <option value={60}>± 1 hour</option>
            <option value={120}>± 2 hours</option>
            <option value={240}>± 4 hours</option>
          </select>
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="search-seats">
            Seats Required
          </label>
          <select
            id="search-seats"
            className="select"
            value={seats}
            onChange={(e) => setSeats(Number(e.target.value))}
          >
            {[1, 2, 3, 4].map((n) => (
              <option key={n} value={n}>
                {n} seat{n > 1 ? "s" : ""}
              </option>
            ))}
          </select>
        </div>

        <button type="submit" className="btn btn-primary" style={{ height: "42px" }}>
          <Search size={17} />
          {buttonLabel}
        </button>
      </div>

      <datalist id="kiit-location-options">
        {KIIT_LOCATIONS.map((loc) => (
          <option key={loc} value={loc} />
        ))}
      </datalist>
    </form>
  );
}
