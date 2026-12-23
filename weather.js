export function forecastURL({ lat, lon }) {
  const params = new URLSearchParams({
    latitude: lat,
    longitude: lon,
    timezone: "Asia/Kolkata",
    forecast_days: 7,
    current:
      "temperature_2m,relative_humidity_2m,apparent_temperature,is_day,weather_code,wind_speed_10m,surface_pressure,precipitation",
    hourly: "temperature_2m,precipitation_probability,weather_code,is_day",
    daily:
      "weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,precipitation_probability_max,uv_index_max",
  });
  return "https://api.open-meteo.com/v1/forecast?" + params;
}

export function istDay(ms) {
  return new Date(ms + 19800000).toISOString().slice(0, 10);
}
export function nearest(list, lat, lon) {
  const rad = Math.PI / 180;
  const distance = (d) =>
    Math.sin(((lat - d.lat) * rad) / 2) ** 2 +
    Math.cos(lat * rad) *
      Math.cos(d.lat * rad) *
      Math.sin(((lon - d.lon) * rad) / 2) ** 2;
  return list.reduce((a, b) => (distance(a) < distance(b) ? a : b));
}
export const period = 900000;
export function sameInterval(a, b) {
  return Math.floor(a / period) === Math.floor(b / period);
}
