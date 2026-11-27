import dns from 'node:dns'
import type { IncomingMessage, ServerResponse } from 'node:http'
import type { Plugin } from 'vite'
import {
  buildSyntheticWeatherFallback,
  computeGridCarbonSeries,
  DEFAULT_WORKLOADS,
  GRID_REGIONS,
  optimizeWorkloads,
} from '../src/core/optimizer.ts'

dns.setDefaultResultOrder('ipv4first')

function sendJson(res: ServerResponse, status: number, payload: unknown): void {
  res.statusCode = status
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  res.setHeader('Cache-Control', 'no-store')
  res.end(JSON.stringify(payload))
}

async function fetchJsonWithTimeout(url: string, ms = 6000): Promise<Record<string, any> | null> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), ms)
  try {
    const resp = await fetch(url, { signal: controller.signal })
    if (!resp.ok) return null
    return (await resp.json()) as Record<string, any>
  } catch {
    return null
  } finally {
    clearTimeout(timer)
  }
}

async function handleGridForecast(reqUrl: string, res: ServerResponse): Promise<void> {
  const parsed = new URL(reqUrl, 'http://localhost')
  const regionId = parsed.searchParams.get('region') ?? 'bengaluru'
  const region = GRID_REGIONS.find(r => r.id === regionId) ?? GRID_REGIONS[0]

  const weatherUrl =
    `https://api.open-meteo.com/v1/forecast?latitude=${region.lat}&longitude=${region.lon}` +
    `&hourly=temperature_2m,shortwave_radiation,wind_speed_100m&forecast_days=2&timezone=auto`
  const aqUrl =
    `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${region.lat}&longitude=${region.lon}` +
    `&hourly=pm2_5,european_aqi&forecast_days=2&timezone=auto`

  const [weatherJson, aqJson] = await Promise.all([fetchJsonWithTimeout(weatherUrl), fetchJsonWithTimeout(aqUrl)])

  let live = false
  let hourly
  if (weatherJson?.hourly?.time?.length) {
    live = true
    const h = weatherJson.hourly
    const aq = aqJson?.hourly ?? {}
    hourly = computeGridCarbonSeries(
      region,
      h.time,
      h.shortwave_radiation ?? [],
      h.wind_speed_100m ?? [],
      h.temperature_2m ?? [],
      aq.pm2_5 ?? [],
      aq.european_aqi ?? [],
    )
  } else {
    const fb = buildSyntheticWeatherFallback(region)
    hourly = computeGridCarbonSeries(region, fb.timestamps, fb.solarWm2, fb.wind100mMs, fb.temps, fb.pm25, fb.aqi)
  }

  const report = optimizeWorkloads(region, hourly, DEFAULT_WORKLOADS, live)
  sendJson(res, 200, report)
}

export function apiPlugin(): Plugin {
  return {
    name: 'terrapulse-api',
    configureServer(server) {
      server.middlewares.use(async (req: IncomingMessage, res: ServerResponse, next: () => void) => {
        const url = req.url ?? ''
        if (url === '/api/health') {
          sendJson(res, 200, { ok: true, service: 'terrapulse-ai', ts: new Date().toISOString() })
          return
        }
        if (url.startsWith('/api/grid-forecast')) {
          await handleGridForecast(url, res)
          return
        }
        next()
      })
    },
  }
}
