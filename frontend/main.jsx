import { forecastURL, nearest, istDay, period } from "../weather.js";
import { LocateFixed, RefreshCw } from "lucide-react";
import React, { useState, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  CloudSun,
  CloudMoon,
  CloudRain,
  CloudSnow,
  CloudLightning,
  CloudFog,
  Cloud,
  Sun,
  Moon,
  MapPin,
  Search,
  Star,
  X,
  Wind,
  Droplets,
  Gauge,
  Sunrise,
  Sunset,
  Clock3,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  LayoutGrid,
  ArrowUp,
  ArrowDown,
  CloudRainWind,
} from "lucide-react";
import "@fontsource-variable/manrope";
import Sky from "./Sky";
import "./style.css";

const condition = (code, day = 1) =>
  code >= 95
    ? ["Thunderstorm", CloudLightning]
    : code >= 85 || (code >= 71 && code <= 77)
      ? ["Snow", CloudSnow]
      : code >= 51
        ? [code < 60 ? "Drizzle" : code >= 80 ? "Showers" : "Rain", CloudRain]
        : code >= 45
          ? ["Fog", CloudFog]
          : code === 3
            ? ["Overcast", Cloud]
            : code === 2
              ? ["Partly cloudy", day ? CloudSun : CloudMoon]
              : [code ? "Mainly clear" : "Clear sky", day ? Sun : Moon];
function Icon({ code, day = 1 }) {
  const [name, Symbol] = condition(code, day);
  return (
    <span role="img" aria-label={name} title={name}>
      <Symbol
        size={23}
        color={code < 2 ? (day ? "#ed9c16" : "#6168ca") : "#5484cb"}
        fill={code < 2 ? (day ? "#ffd352" : "#adb6ff") : "#dbeaff"}
      />
    </span>
  );
}
const clock = (t, short = false) => {
  const h = +t.slice(11, 13);
  return (
    (h % 12 || 12) + (short ? "" : t.slice(13, 16)) + (h < 12 ? " AM" : " PM")
  );
};
const date = (t, fmt) =>
  new Date(t.slice(0, 10) + "T12:00").toLocaleDateString("en-IN", fmt);
async function get(path, signal) {
  const res = await fetch("/api/" + path, { signal });
  if (!res.ok) throw Error();
  return res.json();
}
const timeFormat = new Intl.DateTimeFormat("en-US", {
  timeZone: "Asia/Kolkata",
  hour: "numeric",
  minute: "2-digit",
  second: "2-digit",
  hour12: true,
});
function LiveClock({ offset }) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  const local = now + offset;
  return (
    <div className="date localtime">
      <strong>
        <Clock3 size={17} />
        {timeFormat.format(local)} IST
      </strong>
      {date(istDay(local), {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
      })}
    </div>
  );
}
function Dashboard({ data, unit, now }) {
  const { current: c, daily: d, hourly: h } = data;
  const temp = (n) =>
    n == null ? "–" : Math.round(unit === "C" ? n : n * 1.8 + 32) + "°";
  const measurement = Date.parse(c.time + "+05:30");
  const stale =
    data.status === "stale" ||
    now - measurement > 20 * 60000 ||
    istDay(now) !== c.time.slice(0, 10);
  const start = Math.max(0, h.time.indexOf(c.time.slice(0, 13) + ":00"));
  const [label, Symbol] = condition(c.weather_code, c.is_day);
  const strip = useRef();
  const low = Math.min(...d.temperature_2m_min),
    high = Math.max(...d.temperature_2m_max);
  return (
    <>
      {stale && (
        <p role="alert">
          Showing earlier weather data from{" "}
          {date(c.time, { day: "numeric", month: "short" })} at {clock(c.time)}{" "}
          IST.
        </p>
      )}
      <div className="grid">
        <section className={"hero " + (c.is_day ? "day" : "night")}>
          <Sky night={!c.is_day} />
          <div className="copy">
            <div className="line">
              <i /> {stale ? "Earlier weather" : "Weather as of"} ·{" "}
              {clock(c.time)} IST
            </div>
            <div className="temperature">
              {temp(c.temperature_2m)}
              <small>{unit}</small>
            </div>
            <div className="line condition">
              <Symbol size={27} />
              {label}
            </div>
            <div className="line feels">
              Feels like {temp(c.apparent_temperature)} <ArrowUp />
              {temp(d.temperature_2m_max[0])} <ArrowDown />
              {temp(d.temperature_2m_min[0])}
            </div>
          </div>
        </section>
        <section className="week panel">
          <h2>
            <CalendarDays />
            7-day forecast
          </h2>
          {d.time.map((t, i) => {
            const min = d.temperature_2m_min[i],
              max = d.temperature_2m_max[i];
            return (
              <div className="row" key={t}>
                <strong>
                  {t !== istDay(now) ? date(t, { weekday: "short" }) : "Today"}
                </strong>
                <Icon code={d.weather_code[i]} />
                <span className="rain" title="Chance of precipitation">
                  {d.precipitation_probability_max[i] ?? "–"}%
                </span>
                <span>{temp(min)}</span>
                <div className="range">
                  <b
                    style={{
                      left: (100 * (min - low)) / (high - low || 1) + "%",
                      right: (100 * (high - max)) / (high - low || 1) + "%",
                    }}
                  />
                </div>
                <strong>{temp(max)}</strong>
              </div>
            );
          })}
          <div className="sun">
            {[
              [Sunrise, "Sunrise", d.sunrise[0]],
              [Sunset, "Sunset", d.sunset[0]],
            ].map(([I, title, t]) => (
              <div key={title}>
                <I />
                <div>
                  {title}
                  <strong>{clock(t)}</strong>
                </div>
              </div>
            ))}
          </div>
        </section>
        <section className="panel hours">
          <div className="between">
            <h2>
              <Clock3 />
              Hourly forecast
            </h2>
            <div className="line">
              {[ChevronLeft, ChevronRight].map((Icon, i) => (
                <button
                  className="arrow"
                  key={i}
                  aria-label={i ? "Later hours" : "Earlier hours"}
                  onClick={() =>
                    strip.current.scrollBy({
                      left: (i ? 1 : -1) * strip.current.clientWidth * 0.9,
                      behavior: "smooth",
                    })
                  }
                >
                  <Icon size={17} />
                </button>
              ))}
            </div>
          </div>
          <div className="strip" ref={strip}>
            {h.time.slice(start, start + 24).map((t, j) => {
              const k = start + j;
              return (
                <div key={t} title={t.replace("T", " ")}>
                  {j || stale ? clock(t, true) : "Now"}
                  <Icon
                    code={j ? h.weather_code[k] : c.weather_code}
                    day={j ? h.is_day[k] : c.is_day}
                  />
                  <strong>
                    {temp(j ? h.temperature_2m[k] : c.temperature_2m)}
                  </strong>
                  <span className="rain">
                    {h.precipitation_probability[k] ?? "–"}%
                  </span>
                </div>
              );
            })}
          </div>
        </section>
      </div>
      <div className="metrics">
        {[
          [Droplets, "Humidity", c.relative_humidity_2m, "%"],
          [Wind, "Wind speed", c.wind_speed_10m, "km/h"],
          [CloudRainWind, "Precipitation", c.precipitation, "mm"],
          [Gauge, "Pressure", c.surface_pressure, "hPa"],
          [Sun, "Peak UV index", d.uv_index_max[0], ""],
        ].map(([I, n, v, u]) => (
          <section key={n}>
            <div className="line">
              <I size={19} />
              {n}
            </div>
            <strong>
              {v ?? "–"} <small>{u}</small>
            </strong>
          </section>
        ))}
      </div>
    </>
  );
}
function App() {
  const [list, setList] = useState([]),
    [id, select] = useState(localStorage.district || "lucknow"),
    [unit, setUnit] = useState(localStorage.unit || "C");
  const [saved, save] = useState(JSON.parse(localStorage.stars || "[]")),
    [mode, open] = useState(""),
    [q, query] = useState("");
  const [data, set] = useState(null),
    [error, fail] = useState(false),
    [tick, retry] = useState(0);
  const district = list.find((x) => x.id === id),
    star = saved.includes(id);
  const dialog = useRef(),
    locationRequest = useRef(0);
  const [offset, sync] = useState(0),
    [point, setPoint] = useState(null),
    [notice, message] = useState(""),
    [finding, locating] = useState(false),
    [loading, busy] = useState(true);
  const key = point ? id + "-" + point.lat + "-" + point.lon : id;
  const now = Date.now() + offset;
  useEffect(() => {
    const controller = new AbortController();
    async function adjust() {
      const start = Date.now();
      try {
        const sample = await get("time", controller.signal);
        if (!controller.signal.aborted && Number.isFinite(sample.now))
          sync(Math.round(sample.now - (start + Date.now()) / 2));
      } catch {
        /* The device clock is still available offline. */
      }
    }
    adjust();
    const interval = setInterval(adjust, 3600000);
    function wake() {
      if (!document.hidden) {
        adjust();
        retry((x) => x + 1);
      }
    }
    document.addEventListener("visibilitychange", wake);
    return () => {
      controller.abort();
      clearInterval(interval);
      document.removeEventListener("visibilitychange", wake);
    };
  }, []);
  useEffect(() => {
    const timer = setTimeout(
      () => retry((x) => x + 1),
      period - ((Date.now() + offset) % period) + 1000,
    );
    return () => clearTimeout(timer);
  }, [tick, offset]);
  function locate() {
    if (!navigator.geolocation) {
      message("Location unavailable. Search for a district instead.");
      return;
    }
    const token = ++locationRequest.current;
    locating(true);
    message("");
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        if (token !== locationRequest.current) return;
        locating(false);
        const lat = +coords.latitude.toFixed(2),
          lon = +coords.longitude.toFixed(2);
        const match = nearest(list, lat, lon);
        if (Math.hypot((lat - match.lat) * 111, (lon - match.lon) * 99) > 110) {
          message("No nearby UP district found. Select a district manually.");
          return;
        }
        select(match.id);
        setPoint({ lat, lon });
        message("");
      },
      () => {
        if (token === locationRequest.current) {
          locating(false);
          message(
            "Couldn’t access location. Allow location access or search for a district.",
          );
        }
      },
      { timeout: 12000, maximumAge: 60000 },
    );
  }

  useEffect(() => {
    const controller = new AbortController(),
      signal = controller.signal;
    fail(false);
    busy(true);
    (async () => {
      const all = list.length ? list : await get("districts", signal);
      setList(all);
      if (!all.some((d) => d.id === id)) {
        select("lucknow");
        return;
      }
      let result = point
        ? { providerURL: forecastURL(point) }
        : await get("weather/" + id + "?direct=2", signal);
      if (result.providerURL) {
        const url = new URL(result.providerURL);
        if (
          url.origin !== "https://api.open-meteo.com" ||
          url.pathname !== "/v1/forecast"
        )
          throw Error("Unknown provider");
        const response = await fetch(url, {
          signal,
          credentials: "omit",
          cache: "no-store",
        });
        if (!response.ok) throw Error("Provider unavailable");
        result = await response.json();
      }
      if (
        !Number.isFinite(result.current?.temperature_2m) ||
        result.daily?.time?.length !== 7 ||
        result.hourly?.time?.length !== 168
      )
        throw Error("Incomplete forecast");
      if (!signal.aborted) set({ ...result, _id: key });
    })()
      .catch(() => {
        if (!signal.aborted) fail(true);
      })
      .finally(() => {
        if (!signal.aborted) busy(false);
      });
    return () => {
      controller.abort();
    };
  }, [id, tick, point]);
  function show(view) {
    open(view);
    query("");
    dialog.current.showModal();
  }
  function choose(d) {
    locationRequest.current++;
    locating(false);
    message("");
    setPoint(null);
    select(d.id);
    localStorage.district = d.id;
    dialog.current.close();
  }
  const results = list.filter(
    (d) =>
      (mode !== "Saved" || saved.includes(d.id)) &&
      [d.name, d.town, d.aliases]
        .join(" ")
        .toLowerCase()
        .includes(q.trim().toLowerCase()),
  );
  return (
    <>
      <header>
        <nav>
          <div className="brand">
            <CloudSun size={32} />
            UP<span>Weather</span>
          </div>
          <button className="search" onClick={() => show("Districts")}>
            <Search size={18} />
            Search districts
          </button>
          <button onClick={() => show("Districts")} aria-label="All districts">
            <LayoutGrid />
            <span>Districts</span>
          </button>
          <button onClick={() => show("Saved")} aria-label="Saved districts">
            <Star />
            <span>Saved</span>
          </button>
          <div className="units">
            {["C", "F"].map((u) => (
              <button
                key={u}
                aria-pressed={unit === u}
                onClick={() => {
                  setUnit(u);
                  localStorage.unit = u;
                }}
              >
                °{u}
              </button>
            ))}
          </div>
        </nav>
      </header>
      <main>
        {district && (
          <div className="between heading">
            <div>
              <div className="line">
                <h1>
                  {point ? "Near " : ""}
                  {district.name}
                </h1>
                <button
                  aria-label={star ? "Remove from saved" : "Save district"}
                  aria-pressed={star}
                  onClick={() => {
                    const next = star
                      ? saved.filter((x) => x !== id)
                      : [...saved, id];
                    save(next);
                    localStorage.stars = JSON.stringify(next);
                  }}
                >
                  <Star
                    fill={star ? "#ffc64b" : "none"}
                    color={star ? "#d38b00" : "#7083a0"}
                  />
                </button>
              </div>
              <div className="line location">
                <MapPin size={15} />
                {point
                  ? "My location · nearest UP reference town is " +
                    district.town
                  : (district.town !== district.name
                      ? district.town + ", "
                      : "") + "Uttar Pradesh, India"}
              </div>
            </div>
            <LiveClock offset={offset} />
          </div>
        )}
        {district && (
          <div className="tools">
            <button onClick={locate} disabled={finding}>
              <LocateFixed size={17} />
              {finding ? "Locating…" : "Use my location"}
            </button>
            {point && (
              <button onClick={() => choose(district)}>
                Use district forecast
              </button>
            )}
            <button onClick={() => retry((t) => t + 1)} disabled={loading}>
              <RefreshCw size={15} />
              {loading ? "Updating…" : "Refresh"}
            </button>
            <small>
              {point ? "Location forecast" : "District forecast"} · Updates
              every 15 min
            </small>
          </div>
        )}
        {notice && <p role="status">{notice}</p>}
        {error && data?._id === key && (
          <p role="alert">
            Refresh failed. Showing the last available forecast.
          </p>
        )}
        {error && data?._id !== key ? (
          <section className="panel" role="alert">
            Unable to load the forecast.{" "}
            <button onClick={() => retry(tick + 1)}>Try again</button>
          </section>
        ) : data?._id === key ? (
          <Dashboard key={key} now={now} data={data} unit={unit} />
        ) : (
          <section className="panel" role="status">
            Loading weather…
          </section>
        )}
        <footer>
          District forecasts use one town per district. “Use my location” sends
          coordinates rounded to 0.01° to Open-Meteo for a local forecast. All
          times in IST. Weather by{" "}
          <a href="https://open-meteo.com/">Open-Meteo</a>.
        </footer>
      </main>
      <dialog ref={dialog} aria-label="Choose district">
        <div className="between">
          <h2>
            {mode} ({results.length})
          </h2>
          <button aria-label="Close" onClick={() => dialog.current.close()}>
            <X />
          </button>
        </div>
        <input
          autoFocus
          placeholder="Search district or town"
          value={q}
          onChange={(e) => query(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && results.length) choose(results[0]);
          }}
        />
        <div className="results">
          {results.map((d) => (
            <button key={d.id} onClick={() => choose(d)}>
              {d.name}
              {d.name !== d.town && <small>{d.town}</small>}
            </button>
          ))}
          {!results.length &&
            (mode === "Saved" && !saved.length
              ? "Use the star next to a district to save it on this device."
              : "No matching districts.")}
        </div>
      </dialog>
    </>
  );
}
createRoot(document.getElementById("root")).render(<App />);
