/**
 * favourites.js
 * Favourites page: lists the cities saved in localStorage,
 * loads each one's current weather and lets the user remove them.
 */

/* global $, SkyCast */

$(function () {
  'use strict';

  const $list = $('#favList');

  /** Builds one card for a saved city and loads its weather. */
  function buildCard(city) {
    const $col = $('<div class="col-sm-6 col-lg-4">');
    const $card = $('<div class="card shadow-sm h-100">');
    const $body = $('<div class="card-body d-flex justify-content-between align-items-center">');

    const $info = $('<div>').append(
      $('<h2 class="h5 mb-1">').append($('<a class="text-decoration-none">').attr('href', SkyCast.cityUrl(city)).text(city.name)),
      $('<p class="text-muted small mb-1">').text(city.country),
      $('<p class="small mb-2 fav-desc text-secondary">').text('Loading...'),
      $('<button type="button" class="btn btn-sm btn-outline-danger remove-fav">')
        .attr('aria-label', 'Remove ' + city.name)
        .html('<i class="bi bi-x-lg" aria-hidden="true"></i> Remove')
        .data('city', city)
    );

    const $weather = $('<div class="text-end">').append(
      $('<i class="bi bi-hourglass-split fs-1 text-sky fav-icon" aria-hidden="true">'),
      $('<div class="fs-4 fw-bold fav-temp">').text('--')
    );

    $body.append($info, $weather);
    $col.append($card.append($body));

    // Load the current weather for this card
    SkyCast.getCurrent(city.lat, city.lon)
      .done(function (data) {
        const current = data.current || {};
        const weather = SkyCast.describeWeather(current.weather_code);
        $col.find('.fav-temp').text(SkyCast.formatTemp(current.temperature_2m, 'C'));
        $col.find('.fav-desc').text(weather.text);
        $col.find('.fav-icon').attr('class', 'bi ' + weather.icon + ' fs-1 text-sky fav-icon');
      })
      .fail(function () {
        $col.find('.fav-desc').text('Weather unavailable');
        $col.find('.fav-icon').attr('class', 'bi bi-exclamation-circle fs-1 text-secondary fav-icon');
      });

    return $col;
  }

  /** Draws the whole list, or the empty message if nothing is saved. */
  function render() {
    const favourites = SkyCast.getFavourites();
    $list.empty();

    $('#emptyState').toggleClass('d-none', favourites.length > 0);
    $('#clearFavs').toggleClass('d-none', favourites.length === 0);

    favourites.forEach(function (city) {
      $list.append(buildCard(city));
    });
  }

  // Remove one city (the card fades out first)
  $list.on('click', '.remove-fav', function () {
    const city = $(this).data('city');
    $(this).closest('.col-sm-6').fadeOut(250, function () {
      SkyCast.toggleFavourite(city);
      render();
    });
  });

  // Remove every saved city
  $('#clearFavs').on('click', function () {
    SkyCast.setFavourites([]);
    render();
  });

  render();
});
