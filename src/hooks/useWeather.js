import { useState, useEffect, useCallback } from 'react';

const STORAGE_KEY = 'pixelOffice_weather';
const CACHE_DURATION = 30 * 60 * 1000; // 30 minutes

function mapWMOCode(code) {
  if (code <= 1) return 'sunny';
  if (code <= 3) return 'cloudy';
  if (code >= 45 && code <= 48) return 'cloudy';
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) return 'rainy';
  if ((code >= 71 && code <= 77) || (code >= 85 && code <= 86)) return 'snowy';
  if (code >= 95) return 'stormy';
  return 'sunny';
}

export function useWeather() {
  const [weatherType, setWeatherType] = useState('sunny');
  const [temperature, setTemperature] = useState(null);

  const fetchWeather = useCallback(async (lat, lon) => {
    try {
      const res = await fetch(
        `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=weathercode,temperature_2m`
      );
      const data = await res.json();
      const code = data?.current?.weathercode ?? 0;
      const temp = data?.current?.temperature_2m ?? null;

      const type = mapWMOCode(code);
      setWeatherType(type);
      setTemperature(temp);

      // Cache
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify({
          weatherCode: code,
          temperature: temp,
          fetchedAt: Date.now(),
          latitude: lat,
          longitude: lon,
        }));
      } catch {}
    } catch {
      // API failure — keep current (default sunny)
    }
  }, []);

  const refresh = useCallback(() => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => fetchWeather(pos.coords.latitude, pos.coords.longitude),
      () => {}, // denied — keep current
      { timeout: 5000 }
    );
  }, [fetchWeather]);

  useEffect(() => {
    // 1. Check cache
    try {
      const cached = localStorage.getItem(STORAGE_KEY);
      if (cached) {
        const data = JSON.parse(cached);
        if (Date.now() - data.fetchedAt < CACHE_DURATION) {
          setWeatherType(mapWMOCode(data.weatherCode));
          setTemperature(data.temperature);
          return; // valid cache — skip fetch
        }
      }
    } catch {}

    // 2. Fetch fresh
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => fetchWeather(pos.coords.latitude, pos.coords.longitude),
        () => setWeatherType('sunny'), // denied
        { timeout: 5000 }
      );
    }
  }, [fetchWeather]);

  // 3. Refresh every 30 min
  useEffect(() => {
    const interval = setInterval(refresh, CACHE_DURATION);
    return () => clearInterval(interval);
  }, [refresh]);

  return { weatherType, temperature };
}
