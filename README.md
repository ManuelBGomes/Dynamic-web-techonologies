# SkyCast – Weather Explorer

CE2000 Dynamic Web Technologies coursework.

SkyCast is a weather website. Search for any city to see the current conditions, a 24-hour chart and a
7-day forecast, and save favourite cities. Live data comes from the free Open-Meteo API (no API key needed).

## How to run the project (Codio)

1. Open the Codio box and open a **Terminal** (Tools > Terminal).
2. Go into the SUBMISSION folder of the repository:
   ```
   cd ~/workspace/<repository-name>/SUBMISSION
   ```
   (If the repository is not in the box yet, clone it first with `git clone <repository-url>`.)
3. Install the packages (only needed the first time):
   ```
   npm install
   ```
4. Start the server:
   ```
   node server.js
   ```
   (`npm start` does the same.) The terminal shows: `Server running at codio box URL on port 8080`
5. Open the site in a browser using the Codio **Box URL for port 8080**
   (from the Codio menu, or the address of the box ending in `-8080`).
6. To stop the server, press `Ctrl + C` in the terminal.

Requirements: Node.js 16 or newer (already installed on Codio) and an internet connection,
because the libraries load from a CDN and the weather comes from the Open-Meteo API.

## Pages and routes

| Route | Page |
|-------|------|
| `/` | Home: city search with live suggestions and featured cities |
| `/weather/:city?lat=..&lon=..&country=..` | City weather: current conditions, 24-hour chart, 7-day forecast, °C/°F switch, Save button |
| `/weather/:city` | Same page; if no coordinates are given, the city is looked up by name |
| `/favourites` | Saved cities with their current weather |
| `/about` | About the site, data sources and limitations |
| `/api/featured` | JSON list of the featured cities |
| anything else | 404 page |

## Technologies

- **Node.js + Express**: web server and routing (`server.js`)
- **EJS**: templating, with shared partials for the head, navigation bar and footer (`views/partials`)
- **Bootstrap 5 + Bootstrap Icons**: layout, components and icons
- **jQuery**: AJAX requests, DOM manipulation, events and effects (`public/js`)
- **Chart.js**: hourly temperature and rain chart
- **Open-Meteo Geocoding and Forecast APIs**: city search and weather data
- **localStorage**: saving favourite cities in the browser

## Folder structure

```
SUBMISSION/
├── server.js            Express server and routes
├── package.json
├── views/               EJS templates
│   ├── partials/        head, nav and footer shared by every page
│   ├── index.ejs  city.ejs  favourites.ejs  about.ejs  404.ejs
└── public/
    ├── css/style.css    custom styles
    └── js/
        ├── common.js    API calls, weather codes, favourites (shared)
        ├── home.js      search and featured cities
        ├── city.js      forecast page and chart
        └── favourites.js
```

## API limitations

- Open-Meteo is free for non-commercial use and needs no key, but has a daily request limit.
- Forecasts are model data, so they can differ slightly from local weather stations.
- Favourites are stored per browser and do not move between devices.
- If the API cannot be reached, the site shows a friendly message instead of failing.
