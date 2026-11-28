import dns from 'node:dns'
import type { IncomingMessage, ServerResponse } from 'node:http'
import type { Plugin } from 'vite'
import { fetchGridReport } from '../src/core/forecast.ts'

dns.setDefaultResultOrder('ipv4first')

function sendJson(res: ServerResponse, status: number, payload: unknown): void {
  res.statusCode = status
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  res.setHeader('Cache-Control', 'no-store')
  res.end(JSON.stringify(payload))
}

async function handleGridForecast(reqUrl: string, res: ServerResponse): Promise<void> {
  const parsed = new URL(reqUrl, 'http://localhost')
  const regionId = parsed.searchParams.get('region') ?? 'bengaluru'
  const report = await fetchGridReport(regionId)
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
