/**
 * common.js
 * Shared helpers used on every page:
 *  - calls to the Open-Meteo APIs (with jQuery AJAX)
 *  - turning weather codes into text and icons
 *  - saving favourite cities in localStorage
 */

/* global $ */

const SkyCast = (function () {
  'use strict';

  const GEOCODE_URL = 'https://geocoding-api.open-meteo.com/v1/search';
  const FORECAST_URL = 'https://api.open-meteo.com/v1/forecast';
  const FAV_KEY = 'skycast-favourites';

  /**
   * WMO weather codes used by Open-Meteo, mapped to a description
   * and a Bootstrap Icon name.
   */
  const WEATHER_CODES = {
    0: ['Clear sky', 'bi-sun'],
    1: ['Mainly clear', 'bi-sun'],
    2: ['Partly cloudy', 'bi-cloud-sun'],
    3: ['Overcast', 'bi-clouds'],
    45: ['Fog', 'bi-cloud-fog2'],
    48: ['Freezing fog', 'bi-cloud-fog2'],
    51: ['Light drizzle', 'bi-cloud-drizzle'],
    53: ['Drizzle', 'bi-cloud-drizzle'],
    55: ['Heavy drizzle', 'bi-cloud-drizzle'],
    56: ['Freezing drizzle', 'bi-cloud-sleet'],
    57: ['Freezing drizzle', 'bi-cloud-sleet'],
    61: ['Light rain', 'bi-cloud-rain'],
    63: ['Rain', 'bi-cloud-rain'],
    65: ['Heavy rain', 'bi-cloud-rain-heavy'],
    66: ['Freezing rain', 'bi-cloud-sleet'],
    67: ['Freezing rain', 'bi-cloud-sleet'],
    71: ['Light snow', 'bi-cloud-snow'],
    73: ['Snow', 'bi-cloud-snow'],
    75: ['Heavy snow', 'bi-snow'],
    77: ['Snow grains', 'bi-snow'],
    80: ['Light showers', 'bi-cloud-rain'],
    81: ['Showers', 'bi-cloud-rain'],
    82: ['Heavy showers', 'bi-cloud-rain-heavy'],
    85: ['Snow showers', 'bi-cloud-snow'],
    86: ['Heavy snow showers', 'bi-snow'],
    95: ['Thunderstorm', 'bi-cloud-lightning-rain'],
    96: ['Thunderstorm with hail', 'bi-cloud-hail'],
    99: ['Thunderstorm with hail', 'bi-cloud-hail']
  };

  /** Returns { text, icon } for a weather code, with a safe default. */
  function describeWeather(code) {
    const match = WEATHER_CODES[code] || ['Unknown', 'bi-question-circle'];
    return { text: match[0], icon: match[1] };
  }

  /** Converts Celsius to Fahrenheit when needed and rounds the result. */
  function formatTemp(celsius, unit) {
    if (celsius === null || celsius === undefined) {
      return '--';
    }
    const value = unit === 'F' ? (celsius * 9) / 5 + 32 : celsius;
    return Math.round(value) + '°' + unit;
  }

  /** Escapes text before it is placed inside HTML, to avoid broken markup. */
  function escapeHtml(text) {
    return $('<div>').text(text === undefined || text === null ? '' : String(text)).html();
  }

  /** Builds the link to a city page. */
  function cityUrl(city) {
    return '/weather/' + encodeURIComponent(city.name) +
      '?lat=' + city.lat + '&lon=' + city.lon +
      '&country=' + encodeURIComponent(city.country || '');
  }

  // ---------- API calls (all return jQuery promises) ----------

  /** Looks up cities matching a name. */
  function searchCities(name, count) {
    return $.ajax({
      url: GEOCODE_URL,
      dataType: 'json',
      timeout: 8000,
      data: { name: name, count: count || 6, language: 'en', format: 'json' }
    });
  }

  /** Gets just the current weather for one place (used for small cards). */
  function getCurrent(lat, lon) {
    return $.ajax({
      url: FORECAST_URL,
      dataType: 'json',
      timeout: 8000,
      data: {
        latitude: lat,
        longitude: lon,
        current: 'temperature_2m,weather_code',
        timezone: 'auto'
      }
    });
  }

  /** Gets current, hourly and 7-day weather for one place (used on the city page). */
  function getForecast(lat, lon) {
    return $.ajax({
      url: FORECAST_URL,
      dataType: 'json',
      timeout: 10000,
      data: {
        latitude: lat,
        longitude: lon,
        current: 'temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m',
        hourly: 'temperature_2m,precipitation_probability',
        daily: 'weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,sunrise,sunset',
        timezone: 'auto',
        forecast_days: 7
      }
    });
  }

  // ---------- Favourites (localStorage) ----------

  /** Reads saved cities. Returns an empty list if storage is empty or unavailable. */
  function getFavourites() {
    try {
      const saved = JSON.parse(localStorage.getItem(FAV_KEY));
      return Array.isArray(saved) ? saved : [];
    } catch (error) {
      return [];
    }
  }

  /** Saves the list of cities and updates the counter in the navbar. */
  function setFavourites(list) {
    try {
      localStorage.setItem(FAV_KEY, JSON.stringify(list));
    } catch (error) {
      // Storage can be blocked (e.g. private mode); the site still works without it
    }
    updateFavCount();
  }

  /** Checks whether a city (by coordinates) is already saved. */
  function isFavourite(lat, lon) {
    return getFavourites().some(function (c) {
      return Number(c.lat) === Number(lat) && Number(c.lon) === Number(lon);
    });
  }

  /** Adds the city if it is not saved, or removes it if it is. Returns the new state. */
  function toggleFavourite(city) {
    let list = getFavourites();
    if (isFavourite(city.lat, city.lon)) {
      list = list.filter(function (c) {
        return !(Number(c.lat) === Number(city.lat) && Number(c.lon) === Number(city.lon));
      });
      setFavourites(list);
      return false;
    }
    list.push(city);
    setFavourites(list);
    return true;
  }

  /** Shows how many cities are saved in the navbar badge. */
  function updateFavCount() {
    $('#favCount').text(getFavourites().length);
  }

  // Update the badge on every page once the DOM is ready
  $(updateFavCount);

  // Public functions
  return {
    describeWeather: describeWeather,
    formatTemp: formatTemp,
    escapeHtml: escapeHtml,
    cityUrl: cityUrl,
    searchCities: searchCities,
    getCurrent: getCurrent,
    getForecast: getForecast,
    getFavourites: getFavourites,
    setFavourites: setFavourites,
    isFavourite: isFavourite,
    toggleFavourite: toggleFavourite
  };
})();
