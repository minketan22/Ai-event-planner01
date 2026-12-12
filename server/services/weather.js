const REQUEST_TIMEOUT_MS = 8000;

const weatherDescriptions = {
  0: ['Clear sky', '☀️'],
  1: ['Mainly clear', '🌤️'],
  2: ['Partly cloudy', '⛅'],
  3: ['Overcast', '☁️'],
  45: ['Fog', '🌫️'],
  48: ['Rime fog', '🌫️'],
  51: ['Light drizzle', '🌦️'],
  53: ['Drizzle', '🌦️'],
  55: ['Heavy drizzle', '🌧️'],
  56: ['Freezing drizzle', '🌧️'],
  57: ['Heavy freezing drizzle', '🌧️'],
  61: ['Light rain', '🌧️'],
  63: ['Rain', '🌧️'],
  65: ['Heavy rain', '🌧️'],
  66: ['Freezing rain', '🌧️'],
  67: ['Heavy freezing rain', '🌧️'],
  71: ['Light snow', '🌨️'],
  73: ['Snow', '🌨️'],
  75: ['Heavy snow', '❄️'],
  77: ['Snow grains', '❄️'],
  80: ['Light rain showers', '🌦️'],
  81: ['Rain showers', '🌧️'],
  82: ['Heavy rain showers', '🌧️'],
  85: ['Snow showers', '🌨️'],
  86: ['Heavy snow showers', '❄️'],
  95: ['Thunderstorm', '⛈️'],
  96: ['Thunderstorm with hail', '⛈️'],
  99: ['Severe thunderstorm with hail', '⛈️']
};

function requestErrorMessage(error) {
  if (error.name === 'TimeoutError' || error.name === 'AbortError') return 'request timed out';
  return error.message || 'network request failed';
}

async function fetchJson(url, description) {
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return await response.json();
  } catch (error) {
    throw new Error(`${description} failed: ${requestErrorMessage(error)}`);
  }
}

export async function geocode(locationString) {
  const fullLocation = String(locationString || '').trim();
  if (!fullLocation) return null;

  const candidates = [fullLocation, ...fullLocation.split(',').map((part) => part.trim()).reverse()]
    .filter((candidate, index, all) => candidate && all.indexOf(candidate) === index);

  for (const candidate of candidates) {
    const url = new URL('https://geocoding-api.open-meteo.com/v1/search');
    url.search = new URLSearchParams({ name: candidate, count: '1', language: 'en', format: 'json' }).toString();
    const data = await fetchJson(url, 'Weather location lookup');
    const result = data.results?.[0];
    if (result && Number.isFinite(result.latitude) && Number.isFinite(result.longitude)) {
      return { name: result.name, latitude: result.latitude, longitude: result.longitude };
    }
  }
  return null;
}

function dateOnly(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date.toISOString().slice(0, 10);
}

function dateOneYearEarlier(value) {
  const [year, month, day] = value.split('-').map(Number);
  const previousYear = year - 1;
  const previousDate = new Date(Date.UTC(previousYear, month - 1, day));
  if (previousDate.getUTCMonth() !== month - 1) previousDate.setUTCDate(0);
  return previousDate.toISOString().slice(0, 10);
}

function finiteOrNull(value) {
  const number = Number(value);
  return value !== null && value !== undefined && Number.isFinite(number) ? number : null;
}

export function computeRiskFlags(day) {
  const flags = [];
  if ((day.rainChance !== null && day.rainChance >= 50) || (day.rainMm !== null && day.rainMm >= 5)) flags.push('rain');
  if (day.tempMax !== null && day.tempMax >= 38) flags.push('heat');
  if (day.windMax !== null && day.windMax >= 30) flags.push('wind');
  if (day.uvMax !== null && day.uvMax >= 8) flags.push('uv');
  return { flags, riskLevel: flags.length >= 2 ? 'high' : flags.length === 1 ? 'medium' : 'low' };
}

export async function getWeather(event) {
  if (!event?.date || !event?.location?.trim()) {
    const error = new Error('Add an event date and location to check the weather.');
    error.status = 400;
    throw error;
  }

  const eventDate = dateOnly(event.date);
  if (!eventDate) {
    const error = new Error('The event date is invalid. Update it before checking the weather.');
    error.status = 400;
    throw error;
  }

  const today = new Date().toISOString().slice(0, 10);
  if (eventDate < today) {
    const error = new Error('Weather planning is available for today or a future event date.');
    error.status = 400;
    throw error;
  }

  const location = await geocode(event.location);
  if (!location) return null;

  const mode = (new Date(`${eventDate}T00:00:00.000Z`).getTime() - new Date(`${today}T00:00:00.000Z`).getTime()) / 86400000 <= 16
    ? 'forecast'
    : 'seasonal-estimate';
  const queryDate = mode === 'forecast' ? eventDate : dateOneYearEarlier(eventDate);
  const endpoint = mode === 'forecast'
    ? 'https://api.open-meteo.com/v1/forecast'
    : 'https://archive-api.open-meteo.com/v1/archive';
  const url = new URL(endpoint);
  url.search = new URLSearchParams({
    latitude: String(location.latitude),
    longitude: String(location.longitude),
    daily: mode === 'forecast'
      ? 'weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,precipitation_sum,wind_speed_10m_max,uv_index_max'
      : 'weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,wind_speed_10m_max,uv_index_max',
    timezone: 'auto',
    start_date: queryDate,
    end_date: queryDate
  }).toString();

  const data = await fetchJson(url, mode === 'forecast' ? 'Weather forecast' : 'Seasonal weather estimate');
  const daily = data.daily;
  if (!daily?.time?.length) throw new Error('Weather service returned no data for the requested date.');
  const [description, emoji] = weatherDescriptions[daily.weather_code?.[0]] || ['Conditions unavailable', '🌡️'];
  const day = {
    date: eventDate,
    tempMax: finiteOrNull(daily.temperature_2m_max?.[0]),
    tempMin: finiteOrNull(daily.temperature_2m_min?.[0]),
    rainChance: mode === 'forecast' ? finiteOrNull(daily.precipitation_probability_max?.[0]) : null,
    rainMm: finiteOrNull(daily.precipitation_sum?.[0]),
    windMax: finiteOrNull(daily.wind_speed_10m_max?.[0]),
    uvMax: finiteOrNull(daily.uv_index_max?.[0]),
    description,
    emoji
  };
  const { flags, riskLevel } = computeRiskFlags(day);
  return { mode, location, day, flags, riskLevel };
}