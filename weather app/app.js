const GEOCODING_API = "https://geocoding-api.open-meteo.com/v1/search";
const FORECAST_API = "https://api.open-meteo.com/v1/forecast";
const REVERSE_GEO_API = "https://api.bigdatacloud.net/data/reverse-geocode-client";
const STORAGE_KEY = "atmosphere_last_city";
const REQUEST_TIMEOUT_MS = 10000;

const WMO_CODES = {
  0: { label: "Clear sky", dayIcon: "☀️", nightIcon: "🌙", theme: "clear" },
  1: { label: "Mainly clear", dayIcon: "🌤️", nightIcon: "🌙", theme: "clear" },
  2: { label: "Partly cloudy", dayIcon: "⛅", nightIcon: "☁️", theme: "cloudy" },
  3: { label: "Overcast", dayIcon: "☁️", nightIcon: "☁️", theme: "cloudy" },
  45: { label: "Fog", dayIcon: "🌫️", nightIcon: "🌫️", theme: "cloudy" },
  48: { label: "Depositing rime fog", dayIcon: "🌫️", nightIcon: "🌫️", theme: "cloudy" },
  51: { label: "Light drizzle", dayIcon: "🌦️", nightIcon: "🌧️", theme: "rain" },
  53: { label: "Moderate drizzle", dayIcon: "🌦️", nightIcon: "🌧️", theme: "rain" },
  55: { label: "Dense drizzle", dayIcon: "🌧️", nightIcon: "🌧️", theme: "rain" },
  56: { label: "Light freezing drizzle", dayIcon: "🌧️", nightIcon: "🌧️", theme: "snow" },
  57: { label: "Dense freezing drizzle", dayIcon: "🌧️", nightIcon: "🌧️", theme: "snow" },
  61: { label: "Slight rain", dayIcon: "🌦️", nightIcon: "🌧️", theme: "rain" },
  63: { label: "Moderate rain", dayIcon: "🌧️", nightIcon: "🌧️", theme: "rain" },
  65: { label: "Heavy rain", dayIcon: "🌧️", nightIcon: "🌧️", theme: "rain" },
  66: { label: "Light freezing rain", dayIcon: "🌨️", nightIcon: "🌨️", theme: "snow" },
  67: { label: "Heavy freezing rain", dayIcon: "🌨️", nightIcon: "🌨️", theme: "snow" },
  71: { label: "Slight snowfall", dayIcon: "🌨️", nightIcon: "🌨️", theme: "snow" },
  73: { label: "Moderate snowfall", dayIcon: "❄️", nightIcon: "❄️", theme: "snow" },
  75: { label: "Heavy snowfall", dayIcon: "❄️", nightIcon: "❄️", theme: "snow" },
  77: { label: "Snow grains", dayIcon: "❄️", nightIcon: "❄️", theme: "snow" },
  80: { label: "Slight rain showers", dayIcon: "🌦️", nightIcon: "🌧️", theme: "rain" },
  81: { label: "Moderate rain showers", dayIcon: "🌧️", nightIcon: "🌧️", theme: "rain" },
  82: { label: "Violent rain showers", dayIcon: "⛈️", nightIcon: "⛈️", theme: "storm" },
  85: { label: "Slight snow showers", dayIcon: "🌨️", nightIcon: "🌨️", theme: "snow" },
  86: { label: "Heavy snow showers", dayIcon: "❄️", nightIcon: "❄️", theme: "snow" },
  95: { label: "Thunderstorm", dayIcon: "⛈️", nightIcon: "⛈️", theme: "storm" },
  96: { label: "Thunderstorm with slight hail", dayIcon: "⛈️", nightIcon: "⛈️", theme: "storm" },
  99: { label: "Thunderstorm with heavy hail", dayIcon: "⛈️", nightIcon: "⛈️", theme: "storm" },
};

const state = {
  unit: "C",
  weatherData: null,
  locationInfo: null,
  lastAction: null,
  activeController: null,
};

const el = {
  form: document.getElementById("search-form"),
  cityInput: document.getElementById("city-input"),
  clearBtn: document.getElementById("clear-btn"),
  searchBtn: document.getElementById("search-btn"),
  locateBtn: document.getElementById("locate-btn"),
  unitButtons: document.querySelectorAll(".unit-btn"),
  quickChips: document.querySelectorAll(".chip"),
  loadingState: document.getElementById("loading-state"),
  loadingMessage: document.getElementById("loading-message"),
  errorState: document.getElementById("error-state"),
  errorTitle: document.getElementById("error-title"),
  errorMessage: document.getElementById("error-message"),
  retryBtn: document.getElementById("retry-btn"),
  weatherContent: document.getElementById("weather-content"),
  locationName: document.getElementById("location-name"),
  locationSub: document.getElementById("location-sub"),
  observedTime: document.getElementById("observed-time"),
  weatherEmoji: document.getElementById("weather-emoji"),
  currentTemp: document.getElementById("current-temp"),
  weatherDesc: document.getElementById("weather-desc"),
  feelsLike: document.getElementById("feels-like"),
  humidity: document.getElementById("humidity"),
  wind: document.getElementById("wind"),
  precipitation: document.getElementById("precipitation"),
  pressure: document.getElementById("pressure"),
  uvIndex: document.getElementById("uv-index"),
  hourlyList: document.getElementById("hourly-list"),
  dailyList: document.getElementById("daily-list"),
};

function setViewState(view, options = {}) {
  el.loadingState.classList.toggle("hidden", view !== "loading");
  el.errorState.classList.toggle("hidden", view !== "error");
  el.weatherContent.classList.toggle("hidden", view !== "content");

  const isLoading = view === "loading";
  el.searchBtn.disabled = isLoading;
  el.locateBtn.disabled = isLoading;

  if (view === "loading" && options.message) {
    el.loadingMessage.textContent = options.message;
  }

  if (view === "error") {
    el.errorTitle.textContent = options.title || "Unable to load weather";
    el.errorMessage.textContent =
      options.message || "Something went wrong while fetching weather data.";
  }
}

async function fetchJSON(url, externalSignal) {
  const timeoutController = new AbortController();
  const timeoutId = setTimeout(() => timeoutController.abort("timeout"), REQUEST_TIMEOUT_MS);

  const onExternalAbort = () => timeoutController.abort("cancelled");
  if (externalSignal) {
    if (externalSignal.aborted) {
      clearTimeout(timeoutId);
      throw new DOMException("Request cancelled", "AbortError");
    }
    externalSignal.addEventListener("abort", onExternalAbort, { once: true });
  }

  try {
    const response = await fetch(url, { signal: timeoutController.signal });
    if (!response.ok) {
      throw new Error(`Weather service returned HTTP ${response.status}`);
    }
    return await response.json();
  } catch (err) {
    if (err.name === "AbortError" || timeoutController.signal.aborted) {
      if (timeoutController.signal.reason === "timeout") {
        throw new Error("The request timed out. Please check your connection and try again.");
      }
      const abortErr = new Error("Request cancelled");
      abortErr.name = "AbortError";
      throw abortErr;
    }
    if (err instanceof TypeError) {
      throw new Error("Network error: check your internet connection and try again.");
    }
    throw err;
  } finally {
    clearTimeout(timeoutId);
    if (externalSignal) {
      externalSignal.removeEventListener("abort", onExternalAbort);
    }
  }
}

function getWeatherMeta(code, isDay = 1) {
  const entry = WMO_CODES[code] || {
    label: "Unknown conditions",
    dayIcon: "🌡️",
    nightIcon: "🌡️",
    theme: "cloudy",
  };
  return {
    label: entry.label,
    icon: isDay ? entry.dayIcon : entry.nightIcon,
    theme: entry.theme === "clear" ? (isDay ? "clear-day" : "clear-night") : entry.theme,
  };
}

function formatTemp(celsius) {
  if (typeof celsius !== "number" || Number.isNaN(celsius)) return "--";
  const value = state.unit === "F" ? (celsius * 9) / 5 + 32 : celsius;
  return `${Math.round(value)}°${state.unit}`;
}

function formatWind(kmh) {
  if (typeof kmh !== "number" || Number.isNaN(kmh)) return "--";
  if (state.unit === "F") {
    return `${Math.round(kmh * 0.621371)} mph`;
  }
  return `${Math.round(kmh)} km/h`;
}

function formatShortHour(isoString) {
  const hourPart = isoString.split("T")[1] || "";
  const [hourStr] = hourPart.split(":");
  const hour = Number(hourStr);
  if (Number.isNaN(hour)) return isoString;
  const suffix = hour >= 12 ? "PM" : "AM";
  const h12 = hour % 12 === 0 ? 12 : hour % 12;
  return `${h12} ${suffix}`;
}

function formatDayName(dateStr, index) {
  if (index === 0) return "Today";
  const date = new Date(`${dateStr}T12:00:00`);
  return date.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" });
}

function renderWeather() {
  const { weatherData, locationInfo } = state;
  if (!weatherData || !locationInfo) return;

  const { current, hourly, daily } = weatherData;
  const meta = getWeatherMeta(current.weather_code, current.is_day);

  document.body.dataset.theme = meta.theme;

  el.locationName.textContent = locationInfo.name;
  el.locationSub.textContent = [locationInfo.admin1, locationInfo.country]
    .filter(Boolean)
    .join(", ");
  el.observedTime.textContent = `Local observation: ${current.time.replace("T", " ")} (${weatherData.timezone_abbreviation || "local"})`;

  el.weatherEmoji.textContent = meta.icon;
  el.currentTemp.textContent = formatTemp(current.temperature_2m);
  el.weatherDesc.textContent = meta.label;

  el.feelsLike.textContent = formatTemp(current.apparent_temperature);
  el.humidity.textContent = `${Math.round(current.relative_humidity_2m)}%`;
  el.wind.textContent = formatWind(current.wind_speed_10m);
  el.precipitation.textContent = `${current.precipitation ?? 0} mm`;
  el.pressure.textContent = `${Math.round(current.surface_pressure)} hPa`;
  el.uvIndex.textContent =
    daily.uv_index_max && daily.uv_index_max[0] != null
      ? `${daily.uv_index_max[0].toFixed(1)}`
      : "--";

  renderHourlyForecast(hourly, current.time);
  renderDailyForecast(daily);

  setViewState("content");
}

function renderHourlyForecast(hourly, currentTime) {
  el.hourlyList.replaceChildren();
  if (!hourly || !hourly.time) return;

  const currentHourPrefix = currentTime.slice(0, 13);
  let startIndex = hourly.time.findIndex((t) => t.startsWith(currentHourPrefix));
  if (startIndex === -1) startIndex = 0;

  const sliceEnd = Math.min(startIndex + 12, hourly.time.length);
  for (let i = startIndex; i < sliceEnd; i++) {
    const item = document.createElement("div");
    item.className = "hour-item";

    const timeEl = document.createElement("span");
    timeEl.className = "hour-time";
    timeEl.textContent = i === startIndex ? "Now" : formatShortHour(hourly.time[i]);

    const iconEl = document.createElement("span");
    iconEl.className = "hour-icon";
    const meta = getWeatherMeta(hourly.weather_code[i], hourly.is_day ? hourly.is_day[i] : 1);
    iconEl.textContent = meta.icon;
    iconEl.title = meta.label;

    const tempEl = document.createElement("span");
    tempEl.className = "hour-temp";
    tempEl.textContent = formatTemp(hourly.temperature_2m[i]);

    const precipEl = document.createElement("span");
    precipEl.className = "hour-precip";
    const prob = hourly.precipitation_probability?.[i];
    precipEl.textContent = prob != null && prob > 0 ? `💧 ${prob}%` : "";

    item.append(timeEl, iconEl, tempEl, precipEl);
    el.hourlyList.appendChild(item);
  }
}

function renderDailyForecast(daily) {
  el.dailyList.replaceChildren();
  if (!daily || !daily.time) return;

  for (let i = 0; i < daily.time.length; i++) {
    const row = document.createElement("div");
    row.className = "day-row";

    const meta = getWeatherMeta(daily.weather_code[i], 1);

    const nameEl = document.createElement("span");
    nameEl.className = "day-name";
    nameEl.textContent = formatDayName(daily.time[i], i);

    const iconEl = document.createElement("span");
    iconEl.className = "day-icon";
    iconEl.textContent = meta.icon;

    const condEl = document.createElement("span");
    condEl.className = "day-cond";
    condEl.textContent = meta.label;

    const tempsEl = document.createElement("span");
    tempsEl.className = "day-temps";
    const highEl = document.createElement("span");
    highEl.textContent = formatTemp(daily.temperature_2m_max[i]);
    const lowEl = document.createElement("span");
    lowEl.className = "day-low";
    lowEl.textContent = formatTemp(daily.temperature_2m_min[i]);

    tempsEl.append(highEl, lowEl);
    row.append(nameEl, iconEl, condEl, tempsEl);
    el.dailyList.appendChild(row);
  }
}

function beginNewRequest() {
  if (state.activeController) {
    state.activeController.abort();
  }
  state.activeController = new AbortController();
  return state.activeController.signal;
}

async function fetchForecastByCoords(locationInfo, signal) {
  const params = new URLSearchParams({
    latitude: String(locationInfo.latitude),
    longitude: String(locationInfo.longitude),
    current: [
      "temperature_2m",
      "relative_humidity_2m",
      "apparent_temperature",
      "is_day",
      "precipitation",
      "weather_code",
      "surface_pressure",
      "wind_speed_10m",
    ].join(","),
    hourly: ["temperature_2m", "precipitation_probability", "weather_code", "is_day"].join(","),
    daily: ["weather_code", "temperature_2m_max", "temperature_2m_min", "uv_index_max"].join(","),
    timezone: "auto",
    forecast_days: "7",
  });

  const data = await fetchJSON(`${FORECAST_API}?${params.toString()}`, signal);
  if (!data || !data.current) {
    throw new Error("Received incomplete weather data from the API.");
  }

  state.weatherData = data;
  state.locationInfo = locationInfo;
  renderWeather();
}

async function loadWeatherForCity(cityQuery) {
  const trimmed = cityQuery.trim();
  if (!trimmed) {
    setViewState("error", {
      title: "Enter a city name",
      message: "Please type a city name (for example, London or Tokyo) to search.",
    });
    return;
  }

  state.lastAction = () => loadWeatherForCity(trimmed);
  const signal = beginNewRequest();
  setViewState("loading", { message: `Searching weather for "${trimmed}"...` });

  try {
    const geoParams = new URLSearchParams({
      name: trimmed,
      count: "1",
      language: "en",
      format: "json",
    });
    const geoData = await fetchJSON(`${GEOCODING_API}?${geoParams.toString()}`, signal);

    if (!geoData.results || geoData.results.length === 0) {
      setViewState("error", {
        title: "City not found",
        message: `We couldn't find "${trimmed}". Check the spelling or try another nearby city.`,
      });
      return;
    }

    const place = geoData.results[0];
    setViewState("loading", { message: `Loading forecast for ${place.name}...` });

    await fetchForecastByCoords(
      {
        name: place.name,
        admin1: place.admin1,
        country: place.country,
        latitude: place.latitude,
        longitude: place.longitude,
      },
      signal
    );

    try {
      localStorage.setItem(STORAGE_KEY, place.name);
    } catch {
      // Ignore storage failures in restricted browsing modes
    }
  } catch (err) {
    if (err.name === "AbortError") return;
    setViewState("error", {
      title: "Could not load weather",
      message: err.message,
    });
  }
}

async function resolveCityName(latitude, longitude, signal) {
  try {
    const url = `${REVERSE_GEO_API}?latitude=${encodeURIComponent(latitude)}&longitude=${encodeURIComponent(longitude)}&localityLanguage=en`;
    const geo = await fetchJSON(url, signal);
    return {
      name: geo.city || geo.locality || geo.principalSubdivision || "Current Location",
      admin1: geo.principalSubdivision || "",
      country: geo.countryName || "",
      latitude,
      longitude,
    };
  } catch {
    return {
      name: "Current Location",
      admin1: `${latitude.toFixed(2)}°, ${longitude.toFixed(2)}°`,
      country: "",
      latitude,
      longitude,
    };
  }
}

function loadWeatherForCurrentLocation() {
  if (!("geolocation" in navigator)) {
    setViewState("error", {
      title: "Geolocation unavailable",
      message: "Your browser does not support location detection. Please search by city name.",
    });
    return;
  }

  state.lastAction = () => loadWeatherForCurrentLocation();
  const signal = beginNewRequest();
  setViewState("loading", { message: "Detecting your current location..." });

  navigator.geolocation.getCurrentPosition(
    async (position) => {
      if (signal.aborted) return;
      const { latitude, longitude } = position.coords;
      setViewState("loading", { message: "Loading local forecast..." });
      try {
        const locationInfo = await resolveCityName(latitude, longitude, signal);
        await fetchForecastByCoords(locationInfo, signal);
      } catch (err) {
        if (err.name === "AbortError") return;
        setViewState("error", {
          title: "Could not load local weather",
          message: err.message,
        });
      }
    },
    (geoErr) => {
      if (signal.aborted) return;
      const messages = {
        1: "Location permission was denied. Allow access or search for a city above.",
        2: "Your location could not be determined right now.",
        3: "Location detection timed out. Please try again or search manually.",
      };
      setViewState("error", {
        title: "Location access failed",
        message: messages[geoErr.code] || "Unable to read your location.",
      });
    },
    { timeout: 10000, maximumAge: 300000 }
  );
}

// Event Listeners
el.form.addEventListener("submit", (event) => {
  event.preventDefault();
  loadWeatherForCity(el.cityInput.value);
});

el.cityInput.addEventListener("input", () => {
  el.clearBtn.classList.toggle("hidden", el.cityInput.value.length === 0);
});

el.clearBtn.addEventListener("click", () => {
  el.cityInput.value = "";
  el.clearBtn.classList.add("hidden");
  el.cityInput.focus();
});

el.locateBtn.addEventListener("click", () => {
  loadWeatherForCurrentLocation();
});

el.retryBtn.addEventListener("click", () => {
  if (typeof state.lastAction === "function") {
    state.lastAction();
  } else {
    loadWeatherForCity(el.cityInput.value || "London");
  }
});

el.quickChips.forEach((chip) => {
  chip.addEventListener("click", () => {
    const city = chip.dataset.city;
    el.cityInput.value = city;
    el.clearBtn.classList.remove("hidden");
    loadWeatherForCity(city);
  });
});

el.unitButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    const selected = btn.dataset.unit;
    if (selected === state.unit) return;
    state.unit = selected;

    el.unitButtons.forEach((b) => {
      const active = b.dataset.unit === selected;
      b.classList.toggle("active", active);
      b.setAttribute("aria-pressed", String(active));
    });

    if (state.weatherData) {
      renderWeather();
    }
  });
});

// Initial load
(function init() {
  let initialCity = "London";
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) initialCity = saved;
  } catch {
    // Ignore storage access errors
  }
  el.cityInput.value = initialCity;
  el.clearBtn.classList.remove("hidden");
  loadWeatherForCity(initialCity);
})();
