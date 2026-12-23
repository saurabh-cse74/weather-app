# UPWeather

![UPWeather desktop forecast](preview/desktop.webp)

[Mobile preview](preview/mobile.webp)

A district forecast dashboard for Uttar Pradesh. The React frontend and Express API run on one origin. The original static project remains in the weather app directory. Run the rebuild from the repository root.

**Live demo:** [https://upweather.onrender.com/?v=4](https://upweather.onrender.com/?v=4)

## Run with Docker Compose

Run `docker compose up` and open http://localhost:3000 once npm finishes. MongoDB is internal to Compose and uses a named volume. Use `docker compose down` to stop.

## Run with Node.js 24 and MongoDB

Start MongoDB locally or set the MONGODB_URI environment variable to a connection string including the database name. The default is mongodb://127.0.0.1:27017/upweather. Keep credentials in your hosting environment.

```sh
npm ci
npm test
npm start
```

Open http://localhost:3000. PORT overrides the default. npm start bundles the frontend and starts the API. For separate build and start commands use npm run build and node backend/server.js. Use a Node host with outbound HTTPS access and access to MongoDB. Static hosting alone cannot run this backend.

## Verify the connection

- GET /api/health reports 75 districts and database mode (mongodb or memory).
- GET /api/districts lists names, search aliases and approximate town coordinates.
- GET /api/weather/varanasi returns current conditions, seven days of hourly and daily data and the cache status. Substitute any id from the directory. Unknown districts return 404.
- With MongoDB connected, load a district, restart Node and request it again within the same 15-minute weather interval. The saved timestamp should match and status should be cached.

The app refreshes each quarter hour and when the tab becomes visible. GET /api/time supplies the server clock in Unix milliseconds. The display uses Asia/Kolkata and shows the model timestamp separately. When the server cannot fetch a forecast, the browser can fetch it from Open-Meteo directly. MongoDB expires documents after three hours. When the database is unavailable the API can still use memory. If the weather provider fails, a forecast under three hours old can be shown with a warning. Saved districts, the last location and temperature units are browser-local.

## Data

Each district uses a single approximate town location, so conditions elsewhere in the district may differ. Use my location requests one position and sends coordinates rounded to 0.01 degrees directly to Open-Meteo. The nearest town is a reference, not a boundary lookup. Coordinates are held only in page memory. Time is IST. The hourly panel starts with the current hour. Percentages are precipitation probabilities. The skyline is decorative.

- [UP district profiles](https://nri.up.gov.in/en/page/district-profiles)
- [Weather data by Open-Meteo](https://open-meteo.com/en/docs) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Temperatures are rounded and optionally converted. Review [provider terms](https://open-meteo.com/en/terms) before commercial deployment. This implementation uses the public non-commercial forecast endpoint.
