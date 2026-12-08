/**
 * home.js
 * Home page behaviour:
 *  - live city suggestions while typing (Open-Meteo Geocoding API)
 *  - search form submit
 *  - loading the current temperature into each featured city card
 */

/* global $, SkyCast */

$(function () {
  'use strict';

  const $input = $('#cityInput');
  const $list = $('#suggestions');
  const $status = $('#searchStatus');

  let typingTimer = null;   // used to wait until the user stops typing
  let lastResults = [];     // the most recent suggestions
  let activeIndex = -1;     // which suggestion is highlighted with the arrow keys

  /** Removes the suggestion list. */
  function clearSuggestions() {
    $list.empty();
    lastResults = [];
    activeIndex = -1;
  }

  /** Shows a message under the search box (info or warning). */
  function showStatus(message, type) {
    $status.html('<div class="alert alert-' + (type || 'light') + ' py-2 mb-0 d-inline-block">' +
      SkyCast.escapeHtml(message) + '</div>');
  }

  /** Builds the suggestion list from the geocoding results. */
  function renderSuggestions(results) {
    clearSuggestions();
    lastResults = results;

    results.forEach(function (place, index) {
      const region = [place.admin1, place.country].filter(Boolean).join(', ');
      $('<li>')
        .addClass('list-group-item list-group-item-action')
        .attr({ role: 'option', id: 'suggestion-' + index, tabindex: -1 })
        .html('<strong>' + SkyCast.escapeHtml(place.name) + '</strong> ' +
              '<span class="text-muted small">' + SkyCast.escapeHtml(region) + '</span>')
        .data('index', index)
        .appendTo($list);
    });
  }

  /** Opens the city page for one geocoding result. */
  function goToPlace(place) {
    window.location.href = SkyCast.cityUrl({
      name: place.name,
      country: place.country || '',
      lat: place.latitude,
      lon: place.longitude
    });
  }

  /** Asks the geocoding API for matching cities. */
  function lookup(term) {
    return SkyCast.searchCities(term, 6).then(function (data) {
      return (data && data.results) ? data.results : [];
    });
  }

  // Show suggestions while typing (waits 300ms after the last key press)
  $input.on('input', function () {
    const term = $.trim($input.val());
    clearTimeout(typingTimer);
    $status.empty();

    if (term.length < 2) {
      clearSuggestions();
      return;
    }

    typingTimer = setTimeout(function () {
      lookup(term)
        .done(function (results) {
          // Ignore old replies if the user has changed the text since
          if ($.trim($input.val()) === term) {
            renderSuggestions(results);
          }
        })
        .fail(function () {
          showStatus('Suggestions are unavailable right now. You can still press Search.', 'warning');
        });
    }, 300);
  });

  // Arrow keys move through the suggestions, Enter opens the highlighted one, Escape closes the list
  $input.on('keydown', function (event) {
    const $items = $list.children();
    if (!$items.length) {
      return;
    }

    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      activeIndex = event.key === 'ArrowDown'
        ? (activeIndex + 1) % $items.length
        : (activeIndex - 1 + $items.length) % $items.length;
      $items.removeClass('active-suggestion').eq(activeIndex).addClass('active-suggestion');
      $input.attr('aria-activedescendant', 'suggestion-' + activeIndex);
    } else if (event.key === 'Enter' && activeIndex >= 0) {
      event.preventDefault();
      goToPlace(lastResults[activeIndex]);
    } else if (event.key === 'Escape') {
      clearSuggestions();
    }
  });

  // Clicking a suggestion opens that city
  $list.on('click', 'li', function () {
    goToPlace(lastResults[$(this).data('index')]);
  });

  // Close the list when clicking somewhere else
  $(document).on('click', function (event) {
    if (!$(event.target).closest('#searchForm').length) {
      clearSuggestions();
    }
  });

  // Pressing Search goes to the best match for the typed name
  $('#searchForm').on('submit', function (event) {
    event.preventDefault();
    const term = $.trim($input.val());

    if (!term) {
      showStatus('Please type a city name.', 'warning');
      return;
    }

    showStatus('Searching...', 'light');
    lookup(term)
      .done(function (results) {
        if (results.length) {
          goToPlace(results[0]);
        } else {
          showStatus('No city called "' + term + '" was found. Check the spelling and try again.', 'warning');
        }
      })
      .fail(function () {
        showStatus('The search service is not responding. Please try again in a moment.', 'danger');
      });
  });

  // Fill each featured city card with its live temperature and conditions
  $('.city-card').each(function () {
    const $card = $(this);

    SkyCast.getCurrent($card.data('lat'), $card.data('lon'))
      .done(function (data) {
        const current = data.current || {};
        const weather = SkyCast.describeWeather(current.weather_code);
        $card.find('.city-temp').text(SkyCast.formatTemp(current.temperature_2m, 'C'));
        $card.find('.city-desc').text(weather.text);
        $card.find('.city-icon').attr('class', 'bi ' + weather.icon + ' city-icon fs-1 text-sky');
      })
      .fail(function () {
        $card.find('.city-desc').text('Weather unavailable');
        $card.find('.city-icon').attr('class', 'bi bi-exclamation-circle city-icon fs-1 text-secondary');
      });
  });
});
