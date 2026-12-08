/**
 * city.js
 * City page behaviour:
 *  - finds the city's coordinates (from the URL, or by name with the Geocoding API)
 *  - loads the forecast and builds the page with DOM manipulation
 *  - draws the 24-hour chart with Chart.js
 *  - °C / °F switch and Save to favourites button
 */

/* global $, SkyCast, Chart */

$(function () {
  'use strict';

  const $main = $('#main');
  const $status = $('#status');

  // City details written into the page by the server template
  const city = {
    name: $main.data('city'),
    country: $main.data('country') || '',
    lat: $main.data('lat'),
    lon: $main.data('lon')
  };

  let forecast = null;   // the last API response, kept so we can redraw in °F
  let unit = 'C';        // current temperature unit
  let chart = null;      // Chart.js instance

  /** Shows an error box with a link back home. */
  function showError(message) {
    $status.html(
      '<div class="alert alert-danger d-flex justify-content-between align-items-center flex-wrap gap-2">' +
        '<span><i class="bi bi-exclamation-triangle me-1" aria-hidden="true"></i>' + SkyCast.escapeHtml(message) + '</span>' +
        '<a href="/" class="btn btn-sm btn-outline-danger">Back to search</a>' +
      '</div>'
    );
    $('#weatherContent').addClass('d-none');
  }

  /** Formats an ISO time like "2026-12-07T08:45" as "08:45". */
  function timeOnly(isoString) {
    return isoString ? isoString.slice(11, 16) : '--';
  }

  /** Formats an ISO date like "2026-12-07" as "Mon 7". */
  function shortDay(isoDate, isToday) {
    if (isToday) {
      return 'Today';
    }
    const date = new Date(isoDate + 'T12:00:00');
    return date.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric' });
  }

  // ---------- Rendering ----------

  /** Fills in the "Right now" card. */
  function renderCurrent() {
    const now = forecast.current;
    const daily = forecast.daily;
    const weather = SkyCast.describeWeather(now.weather_code);

    $('#nowIcon').attr('class', 'bi ' + weather.icon + ' display-3 text-sky');
    $('#nowTemp').text(SkyCast.formatTemp(now.temperature_2m, unit));
    $('#nowDesc').text(weather.text);
    $('#nowFeels').text(SkyCast.formatTemp(now.apparent_temperature, unit));
    $('#nowHumidity').text(now.relative_humidity_2m + '%');
    $('#nowWind').text(Math.round(now.wind_speed_10m) + ' km/h');
    $('#nowRain').text(daily.precipitation_sum[0] + ' mm');
    $('#sunTimes').html(
      '<i class="bi bi-sunrise me-1" aria-hidden="true"></i>Sunrise ' + timeOnly(daily.sunrise[0]) +
      ' &nbsp;&middot;&nbsp; <i class="bi bi-sunset me-1" aria-hidden="true"></i>Sunset ' + timeOnly(daily.sunset[0])
    );
  }

  /** Builds the seven day cards. */
  function renderDaily() {
    const daily = forecast.daily;
    const $container = $('#dailyForecast').empty();

    daily.time.forEach(function (day, i) {
      const weather = SkyCast.describeWeather(daily.weather_code[i]);
      const $col = $('<div class="col">');
      const $card = $('<div class="card day-card shadow-sm h-100">').toggleClass('today', i === 0);

      $card.append(
        $('<div class="card-body p-2">').append(
          $('<h3 class="h6 mb-1">').text(shortDay(day, i === 0)),
          $('<i aria-hidden="true">').addClass('bi weather-icon ' + weather.icon + ' text-sky'),
          $('<p class="small text-muted mb-1">').text(weather.text),
          $('<p class="mb-0 fw-bold">').text(SkyCast.formatTemp(daily.temperature_2m_max[i], unit))
            .append($('<span class="text-muted fw-normal">').text(' / ' + SkyCast.formatTemp(daily.temperature_2m_min[i], unit))),
          $('<p class="small text-muted mb-0">').html('<i class="bi bi-droplet" aria-hidden="true"></i> ' + daily.precipitation_sum[i] + ' mm')
        )
      );
      $col.append($card).appendTo($container);
    });
  }

  /** Draws (or redraws) the next-24-hours chart. */
  function renderChart() {
    if (typeof Chart === 'undefined') {
      $('#hourlyChart').replaceWith('<p class="text-muted">The chart could not be loaded.</p>');
      return;
    }

    const hourly = forecast.hourly;

    // Start from the current hour so the chart always shows the next 24 hours
    const currentHour = forecast.current.time ? forecast.current.time.slice(0, 13) : '';
    let start = hourly.time.findIndex(function (t) { return t.slice(0, 13) === currentHour; });
    if (start < 0) {
      start = 0;
    }
    const end = Math.min(start + 24, hourly.time.length);

    const labels = hourly.time.slice(start, end).map(timeOnly);
    const temps = hourly.temperature_2m.slice(start, end).map(function (c) {
      return unit === 'F' ? Math.round(((c * 9) / 5 + 32) * 10) / 10 : c;
    });
    const rain = hourly.precipitation_probability.slice(start, end);

    if (chart) {
      chart.destroy();
    }

    chart = new Chart(document.getElementById('hourlyChart'), {
      data: {
        labels: labels,
        datasets: [
          {
            type: 'line',
            label: 'Temperature (°' + unit + ')',
            data: temps,
            borderColor: '#1565c0',
            backgroundColor: '#1565c0',
            tension: 0.35,
            yAxisID: 'y'
          },
          {
            type: 'bar',
            label: 'Chance of rain (%)',
            data: rain,
            backgroundColor: 'rgba(79, 195, 247, 0.45)',
            yAxisID: 'rain'
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: 'index', intersect: false },
        scales: {
          y: { title: { display: true, text: '°' + unit } },
          rain: { position: 'right', min: 0, max: 100, grid: { drawOnChartArea: false }, title: { display: true, text: '%' } }
        }
      }
    });
  }

  /** Redraws everything that shows a temperature. */
  function renderAll() {
    renderCurrent();
    renderDaily();
    renderChart();
  }

  /** Sets the Save button to match whether the city is saved. */
  function updateFavButton() {
    const saved = SkyCast.isFavourite(city.lat, city.lon);
    $('#favButton')
      .prop('disabled', false)
      .toggleClass('btn-warning', saved)
      .toggleClass('btn-outline-warning', !saved)
      .attr('aria-pressed', saved)
      .html('<i class="bi ' + (saved ? 'bi-star-fill' : 'bi-star') + '" aria-hidden="true"></i> <span>' +
            (saved ? 'Saved' : 'Save') + '</span>');
  }

  // ---------- Loading the data ----------

  /** Gets the forecast for the known coordinates and shows it. */
  function loadForecast() {
    SkyCast.getForecast(city.lat, city.lon)
      .done(function (data) {
        if (!data || !data.current || !data.daily || !data.hourly) {
          showError('The weather service sent back incomplete data. Please try again.');
          return;
        }
        forecast = data;
        $status.empty();
        $('#weatherContent').removeClass('d-none').hide().fadeIn(300);
        renderAll();
        updateFavButton();
      })
      .fail(function () {
        showError('Could not load the weather right now. Please check your connection and try again.');
      });
  }

  // If the URL had no coordinates (e.g. someone typed /weather/Paris), look the city up by name first
  if (city.lat === '' || city.lon === '') {
    SkyCast.searchCities(city.name, 1)
      .done(function (data) {
        const place = data && data.results && data.results[0];
        if (!place) {
          showError('We could not find a city called "' + city.name + '".');
          return;
        }
        city.name = place.name;
        city.country = place.country || '';
        city.lat = place.latitude;
        city.lon = place.longitude;
        $('#cityTitle').text(city.name);
        $('#cityCountry').text(city.country);
        document.title = city.name + ' | SkyCast';
        loadForecast();
      })
      .fail(function () {
        showError('The city search service is not responding. Please try again.');
      });
  } else {
    loadForecast();
  }

  // ---------- Events ----------

  // °C / °F switch
  $('.unit-btn').on('click', function () {
    unit = $(this).data('unit');
    $('.unit-btn').removeClass('active').attr('aria-pressed', 'false');
    $(this).addClass('active').attr('aria-pressed', 'true');
    if (forecast) {
      renderAll();
    }
  });

  // Save / remove favourite
  $('#favButton').on('click', function () {
    SkyCast.toggleFavourite({ name: city.name, country: city.country, lat: city.lat, lon: city.lon });
    updateFavButton();
  });
});
