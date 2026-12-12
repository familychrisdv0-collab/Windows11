import React, { useState } from 'react';
import { Cloud, CloudRain, Droplets, MapPin, Sun, Wind } from 'lucide-react';

const CITY_FORECASTS = [
  {
    city: 'Las Vegas, NV',
    temp: 74,
    high: 78,
    low: 56,
    condition: 'Sunny & Clear',
    humidity: '18%',
    wind: '7 mph W',
    uv: '6 Moderate',
    hourly: [
      { t: '12 PM', v: 71, icon: 'sun' },
      { t: '2 PM', v: 74, icon: 'sun' },
      { t: '4 PM', v: 77, icon: 'sun' },
      { t: '6 PM', v: 70, icon: 'sun' },
      { t: '8 PM', v: 63, icon: 'cloud' },
    ],
    days: [
      { d: 'Today', hi: 78, lo: 56, desc: 'Sunny' },
      { d: 'Thu', hi: 80, lo: 58, desc: 'Clear' },
      { d: 'Fri', hi: 76, lo: 55, desc: 'Breezy' },
      { d: 'Sat', hi: 75, lo: 54, desc: 'Sunny' },
      { d: 'Sun', hi: 79, lo: 57, desc: 'Clear' },
    ],
  },
  {
    city: 'Seattle, WA',
    temp: 54,
    high: 57,
    low: 44,
    condition: 'Light Showers',
    humidity: '78%',
    wind: '11 mph SW',
    uv: '2 Low',
    hourly: [
      { t: '12 PM', v: 52, icon: 'rain' },
      { t: '2 PM', v: 54, icon: 'rain' },
      { t: '4 PM', v: 55, icon: 'cloud' },
      { t: '6 PM', v: 51, icon: 'cloud' },
      { t: '8 PM', v: 48, icon: 'rain' },
    ],
    days: [
      { d: 'Today', hi: 57, lo: 44, desc: 'Showers' },
      { d: 'Thu', hi: 56, lo: 45, desc: 'Cloudy' },
      { d: 'Fri', hi: 59, lo: 46, desc: 'Partly Sunny' },
      { d: 'Sat', hi: 60, lo: 47, desc: 'Clear' },
      { d: 'Sun', hi: 55, lo: 44, desc: 'Light Rain' },
    ],
  },
  {
    city: 'New York, NY',
    temp: 61,
    high: 65,
    low: 49,
    condition: 'Partly Cloudy',
    humidity: '52%',
    wind: '9 mph NW',
    uv: '4 Moderate',
    hourly: [
      { t: '12 PM', v: 59, icon: 'cloud' },
      { t: '2 PM', v: 61, icon: 'sun' },
      { t: '4 PM', v: 64, icon: 'sun' },
      { t: '6 PM', v: 58, icon: 'cloud' },
      { t: '8 PM', v: 53, icon: 'cloud' },
    ],
    days: [
      { d: 'Today', hi: 65, lo: 49, desc: 'Partly Cloudy' },
      { d: 'Thu', hi: 67, lo: 51, desc: 'Sunny' },
      { d: 'Fri', hi: 62, lo: 48, desc: 'Cloudy' },
      { d: 'Sat', hi: 64, lo: 50, desc: 'Clear' },
      { d: 'Sun', hi: 68, lo: 52, desc: 'Sunny' },
    ],
  },
];

export const WeatherApp: React.FC = () => {
  const [idx, setIdx] = useState(0);
  const city = CITY_FORECASTS[idx];

  return (
    <div className="flex-1 min-h-0 overflow-y-auto p-6 bg-gradient-to-br from-[#0EA5E9]/15 via-[#F3F6FA] to-[#E0F2FE] dark:from-[#0B1E36] dark:via-[#181C24] dark:to-[#131926] text-slate-900 dark:text-slate-100">
      <div className="max-w-2xl mx-auto space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300">
            <MapPin className="w-4 h-4 text-[#0067C0] dark:text-[#60CDFF]" />
            <span>Select location</span>
          </div>
          <div className="flex items-center gap-1.5">
            {CITY_FORECASTS.map((c, i) => (
              <button
                key={c.city}
                type="button"
                onClick={() => setIdx(i)}
                className={`px-3 py-1.5 rounded-[6px] text-xs font-medium transition-colors ${
                  idx === i
                    ? 'bg-[#0067C0] text-white'
                    : 'bg-white/80 dark:bg-white/10 hover:bg-white dark:hover:bg-white/15'
                }`}
              >
                {c.city.split(',')[0]}
              </button>
            ))}
          </div>
        </div>

        {/* Hero Forecast */}
        <div className="p-6 rounded-[12px] bg-gradient-to-r from-[#0284C7] to-[#2563EB] text-white shadow-md flex items-center justify-between gap-4">
          <div>
            <div className="text-sm font-medium opacity-90">{city.city}</div>
            <div className="text-5xl font-bold tabular-nums mt-1">{city.temp}°F</div>
            <div className="text-xs opacity-90 mt-1">
              {city.condition} · H {city.high}° / L {city.low}°
            </div>
          </div>
          <Sun className="w-16 h-16 text-amber-300 shrink-0" />
        </div>

        {/* Metrics */}
        <div className="grid grid-cols-3 gap-3 text-xs">
          <div className="p-3.5 rounded-[10px] bg-white/85 dark:bg-white/10 border border-black/5 dark:border-white/10">
            <div className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
              <Wind className="w-3.5 h-3.5" />
              <span>Wind</span>
            </div>
            <div className="text-sm font-semibold mt-1">{city.wind}</div>
          </div>
          <div className="p-3.5 rounded-[10px] bg-white/85 dark:bg-white/10 border border-black/5 dark:border-white/10">
            <div className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
              <Droplets className="w-3.5 h-3.5" />
              <span>Humidity</span>
            </div>
            <div className="text-sm font-semibold mt-1">{city.humidity}</div>
          </div>
          <div className="p-3.5 rounded-[10px] bg-white/85 dark:bg-white/10 border border-black/5 dark:border-white/10">
            <div className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
              <Sun className="w-3.5 h-3.5" />
              <span>UV Index</span>
            </div>
            <div className="text-sm font-semibold mt-1">{city.uv}</div>
          </div>
        </div>

        {/* Hourly */}
        <div className="p-4 rounded-[10px] bg-white/85 dark:bg-white/10 border border-black/5 dark:border-white/10 space-y-2.5">
          <h2 className="text-xs font-semibold text-slate-600 dark:text-slate-300">Hourly forecast</h2>
          <div className="grid grid-cols-5 gap-2 text-center text-xs">
            {city.hourly.map((h) => (
              <div key={h.t} className="p-2 rounded-[8px] bg-black/[0.03] dark:bg-white/[0.04] space-y-1.5">
                <div className="text-[11px] text-slate-500 dark:text-slate-400">{h.t}</div>
                <div className="flex justify-center">
                  {h.icon === 'sun' ? (
                    <Sun className="w-4 h-4 text-amber-500" />
                  ) : h.icon === 'rain' ? (
                    <CloudRain className="w-4 h-4 text-sky-500" />
                  ) : (
                    <Cloud className="w-4 h-4 text-slate-400" />
                  )}
                </div>
                <div className="font-semibold tabular-nums">{h.v}°</div>
              </div>
            ))}
          </div>
        </div>

        {/* 5-Day Outlook */}
        <div className="p-4 rounded-[10px] bg-white/85 dark:bg-white/10 border border-black/5 dark:border-white/10 space-y-2">
          <h2 className="text-xs font-semibold text-slate-600 dark:text-slate-300">5-day forecast</h2>
          <div className="divide-y divide-black/5 dark:divide-white/5 text-xs">
            {city.days.map((d) => (
              <div key={d.d} className="py-2 flex items-center justify-between">
                <span className="font-medium w-16">{d.d}</span>
                <span className="text-slate-500 dark:text-slate-400 flex-1">{d.desc}</span>
                <span className="font-semibold tabular-nums">
                  {d.hi}° / {d.lo}°
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
