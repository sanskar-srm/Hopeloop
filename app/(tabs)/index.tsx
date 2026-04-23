import { Audio } from 'expo-av';
import * as Haptics from 'expo-haptics';
import * as Location from 'expo-location';
import { router } from 'expo-router';
import { ChevronDown, ChevronUp, Earth, LocateFixed, MessageCircleDashed, Navigation, Radio, ShieldAlert } from 'lucide-react-native';
import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

// ─────────────────────────────────────────────────────────────────
// TYPES
// ─────────────────────────────────────────────────────────────────

interface EarthquakeEvent {
  id: string;
  magnitude: number;
  place: string;
  time: number;
  depth: number;
  lat: number;
  lon: number;
  distanceKm: number;
  tsunamiFlag: number;
  alert: string | null;
}

interface WeatherAlert {
  id: string;
  type: 'thunderstorm' | 'heavyrain' | 'heatwave' | 'coldwave' | 'warning';
  title: string;
  severity: Sev;
  severityLabel: string;
  region: string;
  description: string;
  stat?: string;
  meta: string[];
  source: string;
  isActive: boolean;
}

// ─────────────────────────────────────────────────────────────────
// COLOUR MAP
// ─────────────────────────────────────────────────────────────────

type Sev = 'red' | 'orange' | 'yellow' | 'blue' | 'cyan' | 'amber' | 'purple' | 'gray';

let sirenSound: Audio.Sound | null = null;

const playSiren = async () => {
  try {
    const { sound } = await Audio.Sound.createAsync(
      require('../assets/sound/sos.mp3'), // adjust path if needed
      { shouldPlay: true, isLooping: true } // loop for continuous siren
    );
    sirenSound = sound;
  } catch (error) {
    console.log('Error playing sound:', error);
  }
};

const stopSiren = async () => {
  if (sirenSound) {
    await sirenSound.stopAsync();
    await sirenSound.unloadAsync();
    sirenSound = null;
  }
};


const CARD_COLORS: Record<Sev, {
  card: string; border: string; bar: string;
  icon: string; badge: string; badgeText: string; stat: string; statText: string;
}> = {
  red: { card: '#1a0808', border: '#3d1010', bar: '#ef4444', icon: '#2d1212', badge: '#3d1010', badgeText: '#f87171', stat: '#2d1010', statText: '#ef4444' },
  orange: { card: '#1a1008', border: '#3d2510', bar: '#f97316', icon: '#2d1c0e', badge: '#3d2010', badgeText: '#fb923c', stat: '#2d1c0e', statText: '#f97316' },
  yellow: { card: '#1a1600', border: '#3d3210', bar: '#eab308', icon: '#2d2800', badge: '#2d2800', badgeText: '#facc15', stat: '#2d2800', statText: '#eab308' },
  blue: { card: '#080d1a', border: '#101e3d', bar: '#3b82f6', icon: '#0e1a2d', badge: '#0e1e3d', badgeText: '#60a5fa', stat: '#0e1a2d', statText: '#3b82f6' },
  cyan: { card: '#08181a', border: '#103238', bar: '#06b6d4', icon: '#0a2427', badge: '#0a2830', badgeText: '#22d3ee', stat: '#0a2427', statText: '#06b6d4' },
  amber: { card: '#1a1408', border: '#3d2e0a', bar: '#f59e0b', icon: '#2d2110', badge: '#2d2510', badgeText: '#fbbf24', stat: '#2d2110', statText: '#f59e0b' },
  purple: { card: '#100a1a', border: '#22103d', bar: '#8b5cf6', icon: '#1a1030', badge: '#1e1040', badgeText: '#a78bfa', stat: '#1a1030', statText: '#8b5cf6' },
  gray: { card: '#111111', border: '#2a2a2a', bar: '#6b7280', icon: '#1e1e1e', badge: '#222222', badgeText: '#9ca3af', stat: '#1e1e1e', statText: '#6b7280' },
};

// ─────────────────────────────────────────────────────────────────
// HELPERS
// ─────────────────────────────────────────────────────────────────

function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
    Math.cos((lat2 * Math.PI) / 180) *
    Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function timeAgo(ms: number): string {
  const diff = Date.now() - ms;
  const mins = Math.floor(diff / 60000);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

function formatDate(ms: number): string {
  return new Date(ms).toLocaleDateString('en-IN', {
    day: '2-digit', month: 'short', year: 'numeric',
  });
}

function formatTime(ms: number): string {
  return new Date(ms).toLocaleTimeString('en-IN', {
    hour: '2-digit', minute: '2-digit', hour12: true,
  });
}

function indiaSeismicZone(lat: number, lon: number): string {
  if (lat > 28 && lon > 72 && lon < 98) return 'Zone V (Very High Risk)';
  if (lat < 15 && lon > 90) return 'Zone V (Very High Risk)';
  if (lat > 22 && lat < 28 && lon > 68 && lon < 76) return 'Zone IV (High Risk)';
  if (lat > 18 && lat < 26) return 'Zone III (Moderate Risk)';
  return 'Zone II (Low Risk)';
}

function magSeverity(mag: number): Sev {
  if (mag >= 7.0) return 'red';
  if (mag >= 6.0) return 'orange';
  if (mag >= 5.0) return 'amber';
  if (mag >= 4.0) return 'yellow';
  return 'gray';
}

// ─────────────────────────────────────────────────────────────────
// API CALLS
// USGS FDSN — completely free, no API key required
// Open-Meteo — completely free, no API key required
// ─────────────────────────────────────────────────────────────────

async function fetchEarthquakes(lat: number, lon: number) {
  const base = 'https://earthquake.usgs.gov/fdsnws/event/1/query?format=geojson&orderby=time';
  const now = new Date();
  const twoDaysAgo = new Date(now.getTime() - 48 * 3600 * 1000);
  const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 3600 * 1000);

  const recentURL =
    `${base}&starttime=${twoDaysAgo.toISOString()}&endtime=${now.toISOString()}` +
    `&latitude=${lat}&longitude=${lon}&maxradiuskm=300&minmagnitude=2.0&limit=20`;

  const historyURL =
    `${base}&starttime=${thirtyDaysAgo.toISOString()}&endtime=${now.toISOString()}` +
    `&latitude=${lat}&longitude=${lon}&maxradiuskm=500&minmagnitude=2.0&limit=50`;

  const [recentRes, historyRes] = await Promise.all([
    fetch(recentURL),
    fetch(historyURL),
  ]);
  const [recentJson, historyJson] = await Promise.all([
    recentRes.json(),
    historyRes.json(),
  ]);

  const parseFeature = (f: any): EarthquakeEvent => ({
    id: f.id,
    magnitude: f.properties.mag ?? 0,
    place: f.properties.place ?? 'Unknown',
    time: f.properties.time,
    depth: f.geometry.coordinates[2],
    lat: f.geometry.coordinates[1],
    lon: f.geometry.coordinates[0],
    distanceKm: haversineKm(lat, lon, f.geometry.coordinates[1], f.geometry.coordinates[0]),
    tsunamiFlag: f.properties.tsunami,
    alert: f.properties.alert,
  });

  return {
    recent: (recentJson.features ?? []).map(parseFeature) as EarthquakeEvent[],
    history: (historyJson.features ?? []).map(parseFeature) as EarthquakeEvent[],
  };
}

async function fetchWeather(lat: number, lon: number) {
  const url =
    `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
    `&current=temperature_2m,apparent_temperature,precipitation,rain,` +
    `weather_code,wind_speed_10m,wind_gusts_10m,relative_humidity_2m` +
    `&daily=temperature_2m_max,temperature_2m_min,precipitation_sum,` +
    `wind_speed_10m_max,wind_gusts_10m_max,weather_code` +
    `&timezone=Asia%2FKolkata&forecast_days=3`;
  const res = await fetch(url);
  return res.json();
}


function buildWeatherAlerts(data: any, locationName: string): WeatherAlert[] {
  const alerts: WeatherAlert[] = [];
  if (!data?.current || !data?.daily) return alerts;

  const cur = data.current;
  const daily = data.daily;
  const region = locationName || 'Your Location';

  const wmo = cur.weather_code as number;
  const isThunderstorm = wmo >= 95;
  const isHeavyRain = (wmo >= 63 && wmo <= 67) || (wmo >= 81 && wmo <= 82);
  const isModerateRain = (wmo >= 61 && wmo <= 62) || wmo === 80;

  const temp = cur.temperature_2m as number;
  const maxTemp = daily.temperature_2m_max?.[0] as number;
  const minTemp = daily.temperature_2m_min?.[0] as number;
  const rain = (cur.precipitation ?? 0) as number;
  const windSpeed = (cur.wind_speed_10m ?? 0) as number;
  const windGust = (cur.wind_gusts_10m ?? 0) as number;

  const forecastWmo: number[] = daily.weather_code ?? [];
  const forecastMaxTemp: number[] = daily.temperature_2m_max ?? [];
  const forecastMinTemp: number[] = daily.temperature_2m_min ?? [];
  const forecastRain: number[] = daily.precipitation_sum ?? [];

  // 1. THUNDERSTORM
  if (isThunderstorm) {
    alerts.push({
      id: 'thunderstorm', type: 'thunderstorm',
      title: 'Thunderstorm Active', severity: 'red', severityLabel: 'Active Now', region,
      description: `Severe thunderstorm currently active. Lightning, gusts up to ${windGust.toFixed(0)} km/h and heavy rain. Stay indoors, avoid open areas.`,
      stat: `${windGust.toFixed(0)} km/h`, meta: [`${windSpeed.toFixed(0)} km/h wind`, `${rain.toFixed(1)} mm rain`, 'Now'],
      source: 'Open-Meteo / IMD', isActive: true,
    });
  } else {
    const idx = forecastWmo.findIndex((c) => c >= 95);
    if (idx >= 0) {
      const label = idx === 0 ? 'Today' : idx === 1 ? 'Tomorrow' : 'In 2 days';
      alerts.push({
        id: 'thunderstorm-fc', type: 'thunderstorm',
        title: 'Thunderstorm Possible', severity: 'amber', severityLabel: 'Forecast', region,
        description: `Thunderstorm conditions forecast for ${label}. Expect lightning, gusty winds and brief intense rainfall. Monitor updates.`,
        stat: label, meta: [`${forecastRain[idx]?.toFixed(0) ?? '--'} mm expected`, 'Stay alert'],
        source: 'Open-Meteo', isActive: false,
      });
    }
  }

  // 2. HEAVY RAIN / FLOOD
  if (isHeavyRain) {
    alerts.push({
      id: 'heavyrain', type: 'heavyrain',
      title: 'Heavy Rain Alert', severity: 'cyan', severityLabel: 'Active Now', region,
      description: `Heavy rainfall ongoing. ${rain.toFixed(1)} mm accumulated. Risk of waterlogging and flash floods in low-lying areas. Avoid underpasses and drains.`,
      stat: `${rain.toFixed(1)} mm/hr`, meta: ['Flash flood risk', 'Avoid low areas', 'Now'],
      source: 'Open-Meteo / CWC', isActive: true,
    });
  } else if (isModerateRain) {
    alerts.push({
      id: 'moderaterain', type: 'heavyrain',
      title: 'Moderate Rain', severity: 'blue', severityLabel: 'Advisory', region,
      description: `Moderate rain in your area. ${rain.toFixed(1)} mm recorded. Roads may be slippery, allow extra travel time.`,
      stat: `${rain.toFixed(1)} mm`, meta: ['Slippery roads', 'Reduced visibility', 'Now'],
      source: 'Open-Meteo', isActive: true,
    });
  } else {
    const idx = forecastWmo.findIndex((c) => (c >= 63 && c <= 67) || (c >= 81 && c <= 82));
    if (idx >= 0) {
      const label = idx === 0 ? 'Today' : idx === 1 ? 'Tomorrow' : 'In 2 days';
      const mm = forecastRain[idx]?.toFixed(0) ?? '--';
      alerts.push({
        id: 'heavyrain-fc', type: 'heavyrain',
        title: 'Heavy Rain Possible', severity: 'gray', severityLabel: `${mm}mm ${label}`, region,
        description: `Heavy rain forecast for ${label} with ~${mm} mm expected. Risk of waterlogging and reduced visibility.`,
        stat: `${mm} mm`, meta: [label, 'Plan travel'],
        source: 'Open-Meteo', isActive: false,
      });
    }
  }

  // 3. HEATWAVE (IMD: max ≥ 40°C plains)
  if (maxTemp >= 42) {
    alerts.push({
      id: 'heatwave', type: 'heatwave',
      title: 'Heatwave Warning', severity: 'red', severityLabel: 'Red Alert', region,
      description: `Severe heatwave. Max ${maxTemp.toFixed(1)}°C, feels like ${cur.apparent_temperature?.toFixed(1) ?? maxTemp.toFixed(1)}°C. Stay hydrated. Avoid outdoor exposure 11am–5pm.`,
      stat: `${maxTemp.toFixed(1)}°C`, meta: [`Feels ${cur.apparent_temperature?.toFixed(1) ?? '--'}°C`, `${cur.relative_humidity_2m?.toFixed(0) ?? '--'}% humidity`, 'Now'],
      source: 'Open-Meteo / IMD', isActive: true,
    });
  } else if (maxTemp >= 38) {
    alerts.push({
      id: 'heatstress', type: 'heatwave',
      title: 'Heat Advisory', severity: 'orange', severityLabel: 'Advisory', region,
      description: `High heat stress. Today's max ${maxTemp.toFixed(1)}°C. Drink water regularly. Elderly and children at higher risk outdoors.`,
      stat: `${maxTemp.toFixed(1)}°C`, meta: [`Min ${minTemp.toFixed(1)}°C`, `${cur.relative_humidity_2m?.toFixed(0) ?? '--'}% humidity`],
      source: 'Open-Meteo / IMD', isActive: true,
    });
  } else {
    const idx = forecastMaxTemp.findIndex((t) => t >= 40);
    if (idx > 0) {
      const label = idx === 1 ? 'Tomorrow' : 'In 2 days';
      alerts.push({
        id: 'heatwave-fc', type: 'heatwave',
        title: 'Heatwave Possible', severity: 'amber', severityLabel: `${forecastMaxTemp[idx]?.toFixed(1)}°C ${label}`, region,
        description: `Heatwave conditions forecast for ${label} with max ${forecastMaxTemp[idx]?.toFixed(1)}°C. Prepare with cool water and limit sun exposure.`,
        stat: `${forecastMaxTemp[idx]?.toFixed(1)}°C`, meta: [label, 'Prepare ahead'],
        source: 'Open-Meteo', isActive: false,
      });
    }
  }

  // 4. COLD WAVE (IMD: min ≤ 10°C)
  if (minTemp <= 8) {
    alerts.push({
      id: 'coldwave', type: 'coldwave',
      title: 'Cold Wave Warning', severity: 'blue', severityLabel: 'Orange Alert', region,
      description: `Severe cold wave. Min ${minTemp.toFixed(1)}°C. Hypothermia risk for vulnerable populations. Wear warm clothing, avoid overnight outdoor exposure.`,
      stat: `${minTemp.toFixed(1)}°C`, meta: [`Max ${maxTemp.toFixed(1)}°C`, 'Hypothermia risk', 'Now'],
      source: 'Open-Meteo / IMD', isActive: true,
    });
  } else if (minTemp <= 12) {
    alerts.push({
      id: 'cold-advisory', type: 'coldwave',
      title: 'Cold Advisory', severity: 'gray', severityLabel: 'Advisory', region,
      description: `Cold conditions with min ${minTemp.toFixed(1)}°C. Dress in layers. Dense fog likely in morning hours affecting road visibility.`,
      stat: `${minTemp.toFixed(1)}°C`, meta: [`Max ${maxTemp.toFixed(1)}°C`, 'Morning fog'],
      source: 'Open-Meteo / IMD', isActive: true,
    });
  }

  // 5. HIGH WINDS (general warning, only if not already in thunderstorm)
  if (!isThunderstorm && windGust >= 50) {
    alerts.push({
      id: 'wind', type: 'warning',
      title: 'Strong Wind Advisory', severity: windGust >= 80 ? 'orange' : 'amber', severityLabel: windGust >= 80 ? 'Warning' : 'Advisory', region,
      description: `Wind gusts up to ${windGust.toFixed(0)} km/h. Secure loose objects outdoors. Avoid areas with tall trees or unsecured structures.`,
      stat: `${windGust.toFixed(0)} km/h gusts`, meta: [`${windSpeed.toFixed(0)} km/h avg`, 'Now'],
      source: 'Open-Meteo', isActive: true,
    });
  }

  return alerts;
}

// ─────────────────────────────────────────────────────────────────
// WEATHER ALERT CARD
// ─────────────────────────────────────────────────────────────────

function WeatherAlertCard({ alert }: { alert: WeatherAlert }) {
  const c = CARD_COLORS[alert.severity];
  const ICONS: Record<WeatherAlert['type'], string> = {
    thunderstorm: '⛈️', heavyrain: '🌧️', heatwave: '🔥', coldwave: '🧊', warning: '⚠️',
  };
  return (
    <View style={{ backgroundColor: c.card, borderColor: c.border, borderWidth: 1, borderRadius: 20, padding: 14, flexDirection: 'row', gap: 12, overflow: 'hidden' }}>
      <View style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: 3, backgroundColor: c.bar, borderTopLeftRadius: 20, borderBottomLeftRadius: 20 }} />
      <View style={{ width: 38, height: 38, borderRadius: 12, backgroundColor: c.icon, alignItems: 'center', justifyContent: 'center', marginLeft: 6 }}>
        <Text style={{ fontSize: 18 }}>{ICONS[alert.type]}</Text>
      </View>
      <View style={{ flex: 1 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 3 }}>
          <Text style={{ color: '#f5f5f5', fontSize: 13, fontWeight: '700' }}>{alert.title}</Text>
          <View style={{ backgroundColor: c.badge, borderRadius: 20, paddingHorizontal: 7, paddingVertical: 2 }}>
            <Text style={{ color: c.badgeText, fontSize: 8, fontWeight: '800', letterSpacing: 1, textTransform: 'uppercase' }}>{alert.severityLabel}</Text>
          </View>
        </View>
        <Text style={{ color: '#9ca3af', fontSize: 11, marginBottom: 4 }}>{alert.region}</Text>
        <Text style={{ color: '#6b7280', fontSize: 11, lineHeight: 16, marginBottom: 8 }}>{alert.description}</Text>
        <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
          {alert.stat && (
            <View style={{ backgroundColor: c.stat, borderRadius: 20, paddingHorizontal: 8, paddingVertical: 2 }}>
              <Text style={{ color: c.statText, fontSize: 10, fontWeight: '700' }}>{alert.stat}</Text>
            </View>
          )}
          {alert.meta.map((m, i) => (
            <Text key={i} style={{ color: '#6b7280', fontSize: 10 }}>{m}</Text>
          ))}
        </View>
        <Text style={{ color: '#4b5563', fontSize: 9, marginTop: 5, letterSpacing: 0.5 }}>SOURCE · {alert.source}</Text>
      </View>
    </View>
  );
}

// ─────────────────────────────────────────────────────────────────
// EARTHQUAKE HISTORY ROW
// ─────────────────────────────────────────────────────────────────

function EqHistoryRow({ eq }: { eq: EarthquakeEvent }) {
  const magColor = eq.magnitude >= 5 ? '#ef4444' : eq.magnitude >= 4 ? '#f97316' : '#9ca3af';
  return (
    <View style={{ borderTopWidth: 1, borderTopColor: '#1f1f1f', paddingTop: 10, marginTop: 10 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 3 }}>
        <Text style={{ color: '#f5f5f5', fontSize: 12, fontWeight: '700' }}>M {eq.magnitude.toFixed(1)}</Text>
        <Text style={{ color: magColor, fontSize: 11, fontWeight: '700' }}>{eq.distanceKm.toFixed(0)} km away</Text>
      </View>
      <Text style={{ color: '#9ca3af', fontSize: 11, marginBottom: 3 }} numberOfLines={2}>{eq.place}</Text>
      <View style={{ flexDirection: 'row', gap: 10, flexWrap: 'wrap' }}>
        <Text style={{ color: '#4b5563', fontSize: 10 }}>{formatDate(eq.time)} · {formatTime(eq.time)}</Text>
        <Text style={{ color: '#4b5563', fontSize: 10 }}>Depth {eq.depth.toFixed(0)} km</Text>
      </View>
      <Text style={{ color: '#3d3d3d', fontSize: 9, marginTop: 2 }}>{indiaSeismicZone(eq.lat, eq.lon)}</Text>
    </View>
  );
}

// ─────────────────────────────────────────────────────────────────
// EARTHQUAKE SECTION
// ─────────────────────────────────────────────────────────────────

function EarthquakeSection({
  loading, recent, history, locationName, userLat, userLon,
}: {
  loading: boolean;
  recent: EarthquakeEvent[];
  history: EarthquakeEvent[];
  locationName: string;
  userLat: number;
  userLon: number;
}) {
  const [showHistory, setShowHistory] = useState(false);

  if (loading) {
    return (
      <View style={{ backgroundColor: '#1a0808', borderColor: '#3d1010', borderWidth: 1, borderRadius: 20, padding: 18, alignItems: 'center', gap: 8 }}>
        <ActivityIndicator size="small" color="#ef4444" />
        <Text style={{ color: '#6b7280', fontSize: 12 }}>Querying USGS seismic data…</Text>
      </View>
    );
  }

  const activeEqs = recent.filter((e) => e.magnitude >= 3.0).sort((a, b) => b.magnitude - a.magnitude);
  const worstEq = activeEqs[0];

  // ── ACTIVE EARTHQUAKE STATE ──
  if (worstEq) {
    const sev = magSeverity(worstEq.magnitude);
    const c = CARD_COLORS[sev];
    const sevLabel =
      worstEq.magnitude >= 7 ? 'Major Alert' :
        worstEq.magnitude >= 6 ? 'Strong Alert' :
          worstEq.magnitude >= 5 ? 'Moderate Alert' : 'Minor Alert';

    return (
      <View style={{ gap: 6 }}>
        {/* Main warning card */}
        <View style={{ backgroundColor: c.card, borderColor: c.border, borderWidth: 1, borderRadius: 20, padding: 16, overflow: 'hidden' }}>
          <View style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: 3, backgroundColor: c.bar, borderTopLeftRadius: 20, borderBottomLeftRadius: 20 }} />
          <View style={{ flexDirection: 'row', gap: 12, alignItems: 'flex-start' }}>
            <View style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: c.icon, alignItems: 'center', justifyContent: 'center', marginLeft: 6 }}>
              <Text style={{ fontSize: 20 }}>🌍</Text>
            </View>
            <View style={{ flex: 1 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 4 }}>
                <Text style={{ color: '#fff', fontSize: 14, fontWeight: '800' }}>Earthquake Warning !!</Text>
                <View style={{ backgroundColor: c.badge, borderRadius: 20, paddingHorizontal: 7, paddingVertical: 2 }}>
                  <Text style={{ color: c.badgeText, fontSize: 8, fontWeight: '800', letterSpacing: 1, textTransform: 'uppercase' }}>{sevLabel}</Text>
                </View>
              </View>
              <Text style={{ color: '#9ca3af', fontSize: 11, marginBottom: 4 }}>Epicentre: {worstEq.place}</Text>
              <Text style={{ color: '#6b7280', fontSize: 11, lineHeight: 16, marginBottom: 10 }}>
                {worstEq.magnitude >= 5.5
                  ? `Strong seismic event ${worstEq.distanceKm.toFixed(0)} km from you. Drop, cover and hold on. Move away from windows. Aftershocks likely.`
                  : `Seismic event ${worstEq.distanceKm.toFixed(0)} km from your location. ${worstEq.magnitude >= 4.5 ? 'Light shaking possible. Stay alert.' : 'Unlikely to be felt locally.'}`}
              </Text>
              <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap', alignItems: 'center', marginBottom: 6 }}>
                <View style={{ backgroundColor: c.stat, borderRadius: 20, paddingHorizontal: 8, paddingVertical: 2 }}>
                  <Text style={{ color: c.statText, fontSize: 10, fontWeight: '700' }}>M {worstEq.magnitude.toFixed(1)}</Text>
                </View>
                <Text style={{ color: '#6b7280', fontSize: 10 }}>Depth {worstEq.depth.toFixed(0)} km</Text>
                <Text style={{ color: '#6b7280', fontSize: 10 }}>{worstEq.distanceKm.toFixed(0)} km away</Text>
                <Text style={{ color: '#6b7280', fontSize: 10 }}>{timeAgo(worstEq.time)}</Text>
                {worstEq.tsunamiFlag === 1 && (
                  <View style={{ backgroundColor: '#0e1a2d', borderRadius: 20, paddingHorizontal: 8, paddingVertical: 2 }}>
                    <Text style={{ color: '#60a5fa', fontSize: 10, fontWeight: '700' }}>⚠ Tsunami eval active</Text>
                  </View>
                )}
              </View>
              <View style={{ flexDirection: 'row', gap: 12 }}>
                <Text style={{ color: '#4b5563', fontSize: 9, letterSpacing: 0.5 }}>SOURCE · USGS / NCS</Text>
                <Text style={{ color: '#4b5563', fontSize: 9 }}>{indiaSeismicZone(worstEq.lat, worstEq.lon)}</Text>
              </View>
            </View>
          </View>

          {/* More recent events */}
          {activeEqs.length > 1 && (
            <View style={{ marginTop: 12, borderTopWidth: 1, borderTopColor: '#2d1212', paddingTop: 10 }}>
              <Text style={{ color: '#7f1d1d', fontSize: 9, fontWeight: '700', letterSpacing: 1.5, textTransform: 'uppercase', marginBottom: 6 }}>
                {activeEqs.length - 1} more event{activeEqs.length > 2 ? 's' : ''} in past 48h
              </Text>
              {activeEqs.slice(1, 4).map((eq) => (
                <View key={eq.id} style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 }}>
                  <Text style={{ flex: 1, color: '#9ca3af', fontSize: 11 }} numberOfLines={1}>M {eq.magnitude.toFixed(1)} · {eq.place}</Text>
                  <Text style={{ color: '#4b5563', fontSize: 10, marginLeft: 8 }}>{timeAgo(eq.time)}</Text>
                </View>
              ))}
            </View>
          )}
        </View>

        {/* History dropdown */}
        {history.length > 0 && (
          <TouchableOpacity
            onPress={() => setShowHistory((v) => !v)}
            style={{ backgroundColor: '#140808', borderColor: '#2d1010', borderWidth: 1, borderRadius: 16, paddingHorizontal: 16, paddingVertical: 10, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}
          >
            <Text style={{ color: '#9ca3af', fontSize: 11, fontWeight: '700' }}>Past 30 days · {history.length} seismic events</Text>
            {showHistory ? <ChevronUp size={14} color="#9ca3af" /> : <ChevronDown size={14} color="#9ca3af" />}
          </TouchableOpacity>
        )}
        {showHistory && history.length > 0 && (
          <View style={{ backgroundColor: '#0f0606', borderColor: '#2d1010', borderWidth: 1, borderRadius: 16, padding: 14 }}>
            {history.map((eq) => <EqHistoryRow key={eq.id} eq={eq} />)}
          </View>
        )}
      </View>
    );
  }

  // ── NO ACTIVE EARTHQUAKE STATE ──
  return (
    <View style={{ gap: 6 }}>
      <View style={{ backgroundColor: '#0f1a0f', borderColor: '#1a3d1a', borderWidth: 1, borderRadius: 20, padding: 16, flexDirection: 'row', gap: 12, alignItems: 'center', overflow: 'hidden' }}>
        <View style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: 3, backgroundColor: '#22c55e', borderTopLeftRadius: 20, borderBottomLeftRadius: 20 }} />
        <View style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: '#0a2d0a', alignItems: 'center', justifyContent: 'center', marginLeft: 6 }}>
          <Earth color="#22c55e" />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={{ color: '#4ade80', fontSize: 13, fontWeight: '700', marginBottom: 3 }}>No Seismic Activity Detected</Text>
          <Text style={{ color: '#6b7280', fontSize: 11, lineHeight: 16 }}>
            {locationName
              ? `No earthquakes (M≥3.0) within 300 km of ${locationName.split(',')[1]?.trim()} in the last 48 hours.`
              : 'No significant earthquakes within 300 km of your location in the past 48 hours.'}
          </Text>
          <Text style={{ color: '#4b5563', fontSize: 9, marginTop: 5, letterSpacing: 0.5 }}>SOURCE · USGS FDSN / NCS</Text>
        </View>
      </View>

      {/* History dropdown */}
      {history.length > 0 ? (
        <>
          <TouchableOpacity
            onPress={() => setShowHistory((v) => !v)}
            style={{ backgroundColor: '#0a0f0a', borderColor: '#1a3d1a', borderWidth: 1, borderRadius: 16, paddingHorizontal: 16, paddingVertical: 10, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}
          >
            <Text style={{ color: '#9ca3af', fontSize: 11, fontWeight: '700' }}>Past 30 days · {history.length} seismic events near you</Text>
            {showHistory ? <ChevronUp size={14} color="#9ca3af" /> : <ChevronDown size={14} color="#9ca3af" />}
          </TouchableOpacity>
          {showHistory && (
            <View style={{ backgroundColor: '#070d07', borderColor: '#1a3d1a', borderWidth: 1, borderRadius: 16, padding: 14 }}>
              <Text style={{ color: '#4b7a4b', fontSize: 9, fontWeight: '700', letterSpacing: 1.5, textTransform: 'uppercase', marginBottom: 4 }}>
                Seismic History · Last 30 Days · M≥2.0 within 500 km
              </Text>
              {history.map((eq) => <EqHistoryRow key={eq.id} eq={eq} />)}
            </View>
          )}
        </>
      ) : (
        <Text style={{ color: '#4b5563', fontSize: 10, textAlign: 'center', paddingVertical: 4 }}>
          No seismic activity in the past 30 days within 500 km of your location.
        </Text>
      )}
    </View>
  );
}

// ─────────────────────────────────────────────────────────────────
// MAIN SCREEN
// ─────────────────────────────────────────────────────────────────

export default function Home() {
  const [location, setLocation] = useState<Location.LocationObject | null>(null);
  const [locationName, setLocationName] = useState<string>('');
  const [isSearching, setIsSearching] = useState(true);
  const [isFetchingAccurate, setIsFetchingAccurate] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const [eqLoading, setEqLoading] = useState(false);
  const [recentEqs, setRecentEqs] = useState<EarthquakeEvent[]>([]);
  const [historyEqs, setHistoryEqs] = useState<EarthquakeEvent[]>([]);

  const [weatherLoading, setWeatherLoading] = useState(false);
  const [weatherAlerts, setWeatherAlerts] = useState<WeatherAlert[]>([]);

  const pulse = useSharedValue(1);
  const sosScale = useSharedValue(1);

  const loadAlerts = useCallback(async (lat: number, lon: number, locName: string) => {
    setEqLoading(true);
    setWeatherLoading(true);
    try {
      const [eqResult, wxResult] = await Promise.allSettled([
        fetchEarthquakes(lat, lon),
        fetchWeather(lat, lon),
      ]);
      if (eqResult.status === 'fulfilled') {
        setRecentEqs(eqResult.value.recent);
        setHistoryEqs(eqResult.value.history);
      }
      if (wxResult.status === 'fulfilled') {
        setWeatherAlerts(buildWeatherAlerts(wxResult.value, locName));
      }
    } finally {
      setEqLoading(false);
      setWeatherLoading(false);
    }
  }, []);

  const onRefresh = useCallback(async () => {
    if (!location) return;
    setRefreshing(true);
    await loadAlerts(location.coords.latitude, location.coords.longitude, locationName);
    setRefreshing(false);
  }, [location, locationName, loadAlerts]);

  useEffect(() => {
    (async () => {
      try {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== 'granted') return;

        let loc = await Location.getLastKnownPositionAsync({});
        if (!loc) loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
        setLocation(loc);

        const geo = await Location.reverseGeocodeAsync({
          latitude: loc.coords.latitude,
          longitude: loc.coords.longitude,
        });
        let name = '';
        if (geo.length > 0) {
          name = [geo[0].name, geo[0].city, geo[0].region].filter(Boolean).join(', ');
          setLocationName(name);
        }
        await loadAlerts(loc.coords.latitude, loc.coords.longitude, name);
      } catch (e) {
        console.warn('Init error', e);
      }
    })();

    pulse.value = withRepeat(withTiming(1.2, { duration: 1000 }), -1, true);
    const timer = setTimeout(() => setIsSearching(false), 5000);
    return () => clearTimeout(timer);
  }, []);

  const fetchAccurateLocation = async () => {
    setIsFetchingAccurate(true);
    try {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Highest });
      setLocation(loc);
      const geo = await Location.reverseGeocodeAsync({
        latitude: loc.coords.latitude, longitude: loc.coords.longitude,
      });
      if (geo.length > 0) {
        const name = [geo[0].name, geo[0].city, geo[0].region].filter(Boolean).join(', ');
        setLocationName(name);
        await loadAlerts(loc.coords.latitude, loc.coords.longitude, name);
      }
    } catch {
      Alert.alert('Location Error', 'Could not fetch high accuracy location.');
    } finally {
      setIsFetchingAccurate(false);
    }
  };

  const handleSOS = async () => {
    await playSiren();
  };

  const onPressIn = () => {
    sosScale.value = withTiming(0.9);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
  };
  const onPressOut = () => { sosScale.value = withTiming(1); };

  const animatedIndicatorStyle = useAnimatedStyle(() => ({
    opacity: pulse.value,
    transform: [{ scale: pulse.value }],
  }));
  const animatedSosStyle = useAnimatedStyle(() => ({
    transform: [{ scale: sosScale.value }],
  }));

  return (
    <SafeAreaView className="flex-1 bg-[#0a0505]">
      <ScrollView
        className="px-6 pt-4"
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor="#ef4444"
            colors={['#ef4444']}
          />
        }
      >
        {/* ── Header ── */}
        <View className="flex-row justify-between items-center mb-6">
          <Text className="text-white font-bold text-2xl">Dashboard</Text>
          <View className="bg-[#241a1a] px-4 py-2 rounded-full border border-[#3d2b2b]">
            <Text className="text-gray-300 text-[10px] font-bold uppercase">
              {isSearching ? 'Scanning...' : 'Secure'}
            </Text>
          </View>
        </View>

        {/* ── GPS Card ── */}
        <View className="bg-[#1a0a0a] border border-[#3d1414] rounded-3xl p-5 mb-4 flex-row items-center">
          <View className="bg-[#2d1212] p-3 rounded-2xl mr-4">
            <Navigation size={24} color="#ef4444" />
          </View>
          <View className="flex-1">
            <Text className="text-red-900 font-bold text-[10px] tracking-widest uppercase mb-1">GPS Coordinates</Text>
            {locationName ? (
              <Text className="text-gray-300 font-bold text-lg mb-1" numberOfLines={1}>{locationName}</Text>
            ) : null}
            <Text className="text-gray-300 font-mono text-sm">
              {location
                ? `${Math.abs(location.coords.latitude).toFixed(4)}° ${location.coords.latitude >= 0 ? 'N' : 'S'}, ${Math.abs(location.coords.longitude).toFixed(4)}° ${location.coords.longitude >= 0 ? 'E' : 'W'}`
                : 'Acquiring...'}
            </Text>
          </View>
          <View className="items-end pl-2">
            <Text className="text-red-900 font-bold text-[10px] tracking-widest uppercase pb-1">Accuracy</Text>
            <Text className="text-green-500 font-bold mb-3">±{location?.coords.accuracy?.toFixed(1) ?? '--'}m</Text>
            <TouchableOpacity
              onPress={fetchAccurateLocation}
              disabled={isFetchingAccurate}
              className={`p-2 rounded-full border border-[#3d1414] flex-row items-center ${isFetchingAccurate ? 'bg-[#2d1212]/50' : 'bg-[#2d1212]'}`}
            >
              {isFetchingAccurate
                ? <ActivityIndicator size="small" color="#ef4444" />
                : <LocateFixed size={18} color="#ef4444" />}
            </TouchableOpacity>
          </View>
        </View>

        {/* ── Action Grid ── */}
        <View className="flex-row justify-between mb-4">
          <TouchableOpacity
            onPress={() => router.push('/chat')}
            className="bg-[#1c1c1c] border border-white/5 w-[48%] py-8 rounded-3xl items-center justify-center active:bg-slate-800"
          >
            <MessageCircleDashed size={32} color="#ef4444" className="mb-3" />
            <Text className="text-white font-bold text-[10px] tracking-widest uppercase">AI Chat</Text>
          </TouchableOpacity>
          <TouchableOpacity className="bg-[#1c1c1c] border border-white/5 w-[48%] py-8 rounded-3xl items-center justify-center active:bg-slate-800">
            <ShieldAlert size={32} color="#ef4444" className="mb-3" />
            <Text className="text-white font-bold text-[10px] tracking-widest uppercase">Safety Tips</Text>
          </TouchableOpacity>
        </View>

        {/* ── Broadcast Button ── */}
        <TouchableOpacity
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            router.replace('/radar');
          }}
          className="bg-[#1c1c1c] border border-white/5 w-full py-6 rounded-3xl flex-row items-center justify-center mb-4 active:bg-slate-800"
        >
          <Radio size={24} color="#ef4444" className="mr-3" />
          <Text className="text-white font-bold text-[10px] tracking-widest uppercase"> Offline Messaging</Text>
        </TouchableOpacity>

        {/* ══════════════════════════════════════════════════════
            SECTION 1 — SEISMIC ACTIVITY (PRIMARY)
        ══════════════════════════════════════════════════════ */}
        <Text className="text-[#7f1d1d] font-bold text-[10px] text-center tracking-[2px] uppercase mb-3 mt-2">
          Disaster Alerts · {locationName?.split(',').slice(-2).join(',').trim()}
        </Text>
        <View style={{ marginBottom: 28 }}>
          <EarthquakeSection
            loading={eqLoading}
            recent={recentEqs}
            history={historyEqs}
            locationName={locationName}
            userLat={location?.coords.latitude ?? 20.5937}
            userLon={location?.coords.longitude ?? 78.9629}
          />
        </View>

        {/* ══════════════════════════════════════════════════════
            SECTION 2 — HARSH WEATHER (SECONDARY)
        ══════════════════════════════════════════════════════ */}
        <Text className="text-[#7f1d1d] font-bold text-[10px] text-center tracking-[2px] uppercase mb-3 mt-2">
          Harsh Weather Alerts · {locationName?.split(',').slice(-2).join(',').trim()}
        </Text>

        {weatherLoading ? (
          <View style={{ backgroundColor: '#1a1008', borderColor: '#3d2510', borderWidth: 1, borderRadius: 20, padding: 18, alignItems: 'center', gap: 8, marginBottom: 8 }}>
            <ActivityIndicator size="small" color="#f97316" />
            <Text style={{ color: '#6b7280', fontSize: 12 }}>Fetching weather conditions…</Text>
          </View>
        ) : weatherAlerts.length > 0 ? (
          <View style={{ gap: 8, marginBottom: 8 }}>
            {weatherAlerts.map((a) => <WeatherAlertCard key={a.id} alert={a} />)}
          </View>
        ) : (
          <View style={{ backgroundColor: '#0f1a0f', borderColor: '#1a3d1a', borderWidth: 1, borderRadius: 20, padding: 16, marginBottom: 8, flexDirection: 'row', gap: 12, alignItems: 'center', overflow: 'hidden' }}>
            <View style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: 3, backgroundColor: '#22c55e', borderTopLeftRadius: 20, borderBottomLeftRadius: 20 }} />
            <View style={{ width: 38, height: 38, borderRadius: 12, backgroundColor: '#0a2d0a', alignItems: 'center', justifyContent: 'center', marginLeft: 6 }}>
              <Text style={{ fontSize: 18 }}>✅</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ color: '#4ade80', fontSize: 13, fontWeight: '700', marginBottom: 3 }}>No Harsh Weather Detected</Text>
              <Text style={{ color: '#6b7280', fontSize: 11 }}>
                {locationName
                  ? `Weather near ${locationName.split(',')[0]} is currently normal with no severe conditions.`
                  : 'Weather conditions are currently normal in your area.'}
              </Text>
              <Text style={{ color: '#4b5563', fontSize: 9, marginTop: 5, letterSpacing: 0.5 }}>SOURCE · Open-Meteo / IMD</Text>
            </View>
          </View>
        )}

        <Text style={{ color: '#3d1414', fontSize: 9, textAlign: 'center', marginBottom: 8, letterSpacing: 1.5, textTransform: 'uppercase', fontWeight: '700' }}>
          Pull down to refresh · USGS · Open-Meteo
        </Text>

        {/* ── SOS Button ── */}
        <View className="items-center justify-center mb-20 mt-16">
          <Animated.View style={animatedIndicatorStyle} className="absolute w-52 h-52 rounded-full border border-red-900/30" />
          <Pressable onPressIn={onPressIn} onPressOut={onPressOut} onLongPress={handleSOS} delayLongPress={2000}>
            <Animated.View style={animatedSosStyle} className="w-40 h-40 bg-red-700 rounded-full items-center justify-center border-4 border-red-500 shadow-2xl shadow-red-600/50">
              <Text className="text-white text-4xl font-black tracking-tighter">SOS</Text>
            </Animated.View>
          </Pressable>
        </View>

      </ScrollView>
    </SafeAreaView>
  );
}