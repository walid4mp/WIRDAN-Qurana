import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Loc } from './prayer';
export interface Weather { at: string; temp: number; feels: number; humidity: number; wind: number; code: number; isDay: boolean; daily: { key: string; code: number; max: number; min: number; rain: number }[] }
const CODES: [number[], string, string, readonly [string, string, string]][] = [
  [[0], 'weather-sunny', 'weather-night', ['صافٍ', 'Dégagé', 'Clear']], [[1, 2], 'weather-partly-cloudy', 'weather-night-partly-cloudy', ['غائم جزئياً', 'Partiellement nuageux', 'Partly cloudy']],
  [[3], 'weather-cloudy', 'weather-cloudy', ['غائم', 'Couvert', 'Overcast']], [[45, 48], 'weather-fog', 'weather-fog', ['ضباب', 'Brouillard', 'Fog']],
  [[51, 53, 55, 56, 57], 'weather-partly-rainy', 'weather-rainy', ['رذاذ', 'Bruine', 'Drizzle']], [[61, 63, 65, 66, 67, 80, 81, 82], 'weather-pouring', 'weather-pouring', ['مطر', 'Pluie', 'Rain']],
  [[71, 73, 75, 77, 85, 86], 'weather-snowy', 'weather-snowy', ['ثلج', 'Neige', 'Snow']], [[95, 96, 99], 'weather-lightning-rainy', 'weather-lightning-rainy', ['عاصفة رعدية', 'Orage', 'Thunderstorm']],
];
export function describe(code: number, day = true) { const c = CODES.find((x) => x[0].includes(code)) ?? CODES[2]; return { icon: day ? c[1] : c[2], n: c[3] }; }
export function parseWeather(j: any, at: string): Weather {
  const c = j.current, d = j.daily;
  if (typeof c?.temperature_2m !== 'number' || !Array.isArray(d?.time)) throw new Error('Unexpected weather response');
  return { at, temp: c.temperature_2m, feels: c.apparent_temperature, humidity: c.relative_humidity_2m, wind: c.wind_speed_10m, code: c.weather_code, isDay: c.is_day === 1, daily: d.time.map((k: string, i: number) => ({ key: k, code: d.weather_code[i], max: d.temperature_2m_max[i], min: d.temperature_2m_min[i], rain: d.precipitation_probability_max?.[i] ?? 0 })) };
}
const cacheKey = (l: Loc) => `weather:${l.lat.toFixed(2)},${l.lon.toFixed(2)}`;
export async function cachedWeather(l: Loc): Promise<Weather | null> { try { return JSON.parse((await AsyncStorage.getItem(cacheKey(l))) ?? 'null'); } catch { return null; } }
export async function fetchWeather(l: Loc): Promise<Weather> {
  // Two decimals (~1 km) are plenty for a forecast and avoid sending the exact position.
  const u = `https://api.open-meteo.com/v1/forecast?latitude=${l.lat.toFixed(2)}&longitude=${l.lon.toFixed(2)}&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,weather_code,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=7`;
  const r = await fetchTimeout(u); if (!r.ok) throw new Error(`HTTP ${r.status}`);
  const w = parseWeather(await r.json(), new Date().toISOString());
  await AsyncStorage.setItem(cacheKey(l), JSON.stringify(w)); return w;
}
export function fetchTimeout(url: string, init: RequestInit = {}, ms = 15000) { const c = new AbortController(); const t = setTimeout(() => c.abort(), ms); return fetch(url, { ...init, signal: c.signal }).finally(() => clearTimeout(t)); }
