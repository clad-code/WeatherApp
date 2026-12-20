const form = document.getElementById('search-form');
const cityInput = document.getElementById('city-input');
const locationBtn = document.getElementById('location-btn');
const statusEl = document.getElementById('status');
const weatherContent = document.getElementById('weather-content');

const weatherCodes = {
  0: ['Clear sky', '☀️'], 1: ['Mainly clear', '🌤️'], 2: ['Partly cloudy', '⛅'], 3: ['Overcast', '☁️'],
  45: ['Foggy', '🌫️'], 48: ['Freezing fog', '🌫️'], 51: ['Light drizzle', '🌦️'], 53: ['Drizzle', '🌦️'], 55: ['Heavy drizzle', '🌧️'],
  56: ['Freezing drizzle', '🌧️'], 57: ['Heavy freezing drizzle', '🌧️'], 61: ['Light rain', '🌦️'], 63: ['Rain', '🌧️'], 65: ['Heavy rain', '🌧️'],
  66: ['Freezing rain', '🌧️'], 67: ['Heavy freezing rain', '🌧️'], 71: ['Light snow', '🌨️'], 73: ['Snow', '🌨️'], 75: ['Heavy snow', '❄️'],
  77: ['Snow grains', '🌨️'], 80: ['Rain showers', '🌦️'], 81: ['Rain showers', '🌧️'], 82: ['Heavy showers', '⛈️'],
  85: ['Snow showers', '🌨️'], 86: ['Heavy snow showers', '❄️'], 95: ['Thunderstorm', '⛈️'], 96: ['Thunderstorm with hail', '⛈️'], 99: ['Severe thunderstorm', '⛈️']
};

function weatherInfo(code) { return weatherCodes[code] || ['Weather conditions', '🌡️']; }
function showStatus(message, isError = false) {
  statusEl.textContent = message;
  statusEl.classList.toggle('error', isError);
  statusEl.hidden = false;
}
function dayName(date, index) {
  if (index === 0) return 'Today';
  return new Date(`${date}T12:00:00`).toLocaleDateString(undefined, { weekday: 'short' });
}

async function getCoordinates(city) {
  const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=en&format=json`;
  const response = await fetch(url);
  if (!response.ok) throw new Error('Could not search for that city. Try again.');
  const data = await response.json();
  if (!data.results?.length) throw new Error('City not found. Check the spelling and try again.');
  return data.results[0];
}

async function loadWeather({ latitude, longitude, name, country }) {
  showStatus('Getting the latest forecast…');
  weatherContent.hidden = true;
  const params = new URLSearchParams({
    latitude, longitude,
    current: 'temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m',
    daily: 'weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max',
    forecast_days: '7', timezone: 'auto'
  });
  const response = await fetch(`https://api.open-meteo.com/v1/forecast?${params}`);
  if (!response.ok) throw new Error('Weather data is temporarily unavailable. Please try again.');
  const data = await response.json();
  renderWeather(data, name, country);
  statusEl.hidden = true;
  weatherContent.hidden = false;
}

function renderWeather(data, name, country) {
  const current = data.current;
  const daily = data.daily;
  const [description, icon] = weatherInfo(current.weather_code);
  document.getElementById('place-name').textContent = [name, country].filter(Boolean).join(', ');
  document.getElementById('local-date').textContent = new Date(current.time).toLocaleString(undefined, { weekday: 'long', month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit' });
  document.getElementById('current-icon').textContent = icon;
  document.getElementById('current-temp').textContent = Math.round(current.temperature_2m);
  document.getElementById('current-description').textContent = description;
  document.getElementById('feels-like').textContent = `${Math.round(current.apparent_temperature)}°C`;
  document.getElementById('humidity').textContent = `${current.relative_humidity_2m}%`;
  document.getElementById('wind').textContent = `${Math.round(current.wind_speed_10m)} km/h`;
  document.getElementById('high-low').textContent = `${Math.round(daily.temperature_2m_max[0])}° / ${Math.round(daily.temperature_2m_min[0])}°`;

  document.getElementById('forecast-list').innerHTML = daily.time.map((date, i) => {
    const [dayDescription, dayIcon] = weatherInfo(daily.weather_code[i]);
    const rain = daily.precipitation_probability_max?.[i];
    return `<article class="forecast-day" aria-label="${dayName(date, i)}: ${dayDescription}">
      <div class="day">${dayName(date, i)}</div>
      <div class="icon" title="${dayDescription}">${dayIcon}</div>
      <div class="range">${Math.round(daily.temperature_2m_max[i])}°<span class="low">${Math.round(daily.temperature_2m_min[i])}°</span></div>
      <div class="rain">💧 ${rain ?? 0}%</div>
    </article>`;
  }).join('');
}

async function searchCity(city) {
  if (!city.trim()) return showStatus('Enter a city name to search.', true);
  try {
    showStatus('Searching for city…');
    const place = await getCoordinates(city.trim());
    await loadWeather({ latitude: place.latitude, longitude: place.longitude, name: place.name, country: place.country });
  } catch (error) { showStatus(error.message || 'Something went wrong.', true); }
}

form.addEventListener('submit', event => {
  event.preventDefault();
  searchCity(cityInput.value);
});

locationBtn.addEventListener('click', () => {
  if (!navigator.geolocation) return showStatus('Your browser does not support location access.', true);
  showStatus('Finding your location…');
  navigator.geolocation.getCurrentPosition(
    position => loadWeather({ latitude: position.coords.latitude, longitude: position.coords.longitude, name: 'Your location', country: '' }).catch(error => showStatus(error.message, true)),
    () => showStatus('Location access was unavailable. Search for a city instead.', true),
    { enableHighAccuracy: false, timeout: 10000 }
  );
});


searchCity('Chuka');
