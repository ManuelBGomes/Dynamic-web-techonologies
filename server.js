/**
 * SkyCast - Weather Explorer
 * CE2000 Dynamic Web Technologies coursework
 *
 * Express web server that:
 *  - serves static files (CSS, JS) from /public
 *  - renders pages with EJS templates (shared header, nav and footer partials)
 *  - handles routing for every page, plus a small JSON route and a 404 page
 *
 * Weather data itself comes from the free Open-Meteo API (https://open-meteo.com)
 * and is requested in the browser with jQuery AJAX, then added to the page with DOM manipulation.
 */

var express = require('express');
var path = require('path');
var app = express();

// Port 8080, the same as the lab template. Open it with the Codio box URL.
var PORT = process.env.PORT || 8080;

//set up our engine
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Serve the public folder (css, js) and read form data
app.use(express.static(path.join(__dirname, 'public')));
app.use(express.urlencoded({ extended: true }));

// A short list of featured cities shown on the home page.
// Kept on the server so the home page template can loop over it.
var featuredCities = [
  { name: 'Aberdeen', country: 'United Kingdom', lat: 57.1497, lon: -2.0943 },
  { name: 'London', country: 'United Kingdom', lat: 51.5085, lon: -0.1257 },
  { name: 'Dhaka', country: 'Bangladesh', lat: 23.7104, lon: 90.4074 },
  { name: 'New York', country: 'United States', lat: 40.7143, lon: -74.006 },
  { name: 'Tokyo', country: 'Japan', lat: 35.6895, lon: 139.6917 },
  { name: 'Sydney', country: 'Australia', lat: -33.8678, lon: 151.2073 }
];

/**
 * Checks that a value is a usable number within a range.
 * Used to validate latitude/longitude passed in the URL.
 */
function isValidCoordinate(value, min, max) {
  const number = Number(value);
  return value !== undefined && value !== '' && !Number.isNaN(number) && number >= min && number <= max;
}

// ---------- Page routes ----------

// Home page: search box and featured cities
app.get('/', (req, res) => {
  res.render('index', {
    title: 'Home',
    activePage: 'home',
    cities: featuredCities
  });
});

// City weather page, e.g. /weather/Aberdeen?lat=57.14&lon=-2.09&country=United%20Kingdom
// If no coordinates are given, the page looks the city up by name in the browser.
app.get('/weather/:city', (req, res) => {
  const cityName = req.params.city.trim();
  const { lat, lon, country } = req.query;

  // Only pass coordinates on to the page if they are valid
  const hasCoordinates = isValidCoordinate(lat, -90, 90) && isValidCoordinate(lon, -180, 180);

  res.render('city', {
    title: cityName,
    activePage: '',
    city: {
      name: cityName,
      country: country || '',
      lat: hasCoordinates ? Number(lat) : '',
      lon: hasCoordinates ? Number(lon) : ''
    }
  });
});

// Saved (favourite) cities, stored in the browser's localStorage
app.get('/favourites', (req, res) => {
  res.render('favourites', { title: 'Favourites', activePage: 'favourites' });
});

// About page
app.get('/about', (req, res) => {
  res.render('about', { title: 'About', activePage: 'about' });
});

// ---------- JSON route ----------

// Returns the featured cities as JSON, so other pages or tools can reuse the list
app.get('/api/featured', (req, res) => {
  res.json(featuredCities);
});

// ---------- Error handling ----------

// Any route not matched above gets a friendly 404 page
app.use((req, res) => {
  res.status(404).render('404', { title: 'Page not found', activePage: '' });
});

// Server errors get a simple error page instead of crashing
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).render('404', { title: 'Something went wrong', activePage: '' });
});

// ---------- Start server ----------

app.listen(PORT, '0.0.0.0');
console.log('Server running at codio box URL on port ' + PORT);
