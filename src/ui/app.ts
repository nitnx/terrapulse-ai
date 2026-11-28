import { fetchGridReport } from '../core/forecast'
import { DEFAULT_WORKLOADS, GRID_REGIONS, optimizeWorkloads } from '../core/optimizer'
import type { GridOptimizationReport, HourlyGridForecast, WorkloadJob } from '../core/types'

interface AppState {
  selectedRegionId: string
  report: GridOptimizationReport | null
  customJobs: WorkloadJob[]
  loading: boolean
  statusMsg: string
}

function escapeHtml(txt: string): string {
  return txt
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
}

function renderCarbonChartSvg(hourly: HourlyGridForecast[], highlightedHours: Set<number>): string {
  const w = 680
  const h = 250
  const padL = 42
  const padR = 16
  const padT = 20
  const padB = 34
  const plotW = w - padL - padR
  const plotH = h - padT - padB

  const maxCarbon = Math.max(400, ...hourly.map(x => x.carbonIntensityGCo2))
  const minCarbon = Math.max(0, Math.min(...hourly.map(x => x.carbonIntensityGCo2)) - 40)
  const span = Math.max(50, maxCarbon - minCarbon)

  const xAt = (i: number) => padL + (i / Math.max(1, hourly.length - 1)) * plotW
  const yCarbon = (val: number) => padT + plotH - ((val - minCarbon) / span) * plotH
  const ySolar = (wm2: number) => padT + plotH - (Math.min(1000, wm2) / 1000) * plotH

  const carbonPath = hourly
    .map((pt, i) => `${i === 0 ? 'M' : 'L'}${xAt(i).toFixed(1)},${yCarbon(pt.carbonIntensityGCo2).toFixed(1)}`)
    .join(' ')

  const solarPath = hourly
    .map((pt, i) => `${i === 0 ? 'M' : 'L'}${xAt(i).toFixed(1)},${ySolar(pt.solarWm2).toFixed(1)}`)
    .join(' ')

  const optimalBars = hourly
    .map((_, i) => {
      if (!highlightedHours.has(i)) return ''
      const bx = xAt(i) - plotW / 96
      return `<rect x="${bx.toFixed(1)}" y="${padT}" width="${(plotW / 48).toFixed(1)}" height="${plotH}" fill="rgba(52,211,153,0.16)" />`
    })
    .join('')

  const xLabels = [0, 12, 24, 36, 47]
    .filter(i => i < hourly.length)
    .map(
      i =>
        `<text x="${xAt(i).toFixed(1)}" y="${h - 10}" fill="#94a3b8" font-size="10.5" text-anchor="middle">${escapeHtml(hourly[i].hourLabel.slice(6))}</text>`,
    )
    .join('')

  return `
    <svg viewBox="0 0 ${w} ${h}" width="100%" role="img" aria-label="48-hour grid carbon intensity and solar chart">
      <line x1="${padL}" y1="${padT}" x2="${padL}" y2="${padT + plotH}" stroke="rgba(148,163,184,0.28)" />
      <line x1="${padL}" y1="${padT + plotH}" x2="${w - padR}" y2="${padT + plotH}" stroke="rgba(148,163,184,0.28)" />
      ${optimalBars}
      <path d="${solarPath}" fill="none" stroke="#fbbf24" stroke-width="2" stroke-dasharray="4 3" />
      <path d="${carbonPath}" fill="none" stroke="#38bdf8" stroke-width="2.8" />
      <text x="${padL + 4}" y="${padT + 12}" fill="#fb7185" font-size="10.5">${maxCarbon} gCO2/kWh</text>
      <text x="${padL + 4}" y="${padT + plotH - 6}" fill="#34d399" font-size="10.5">${minCarbon} gCO2/kWh</text>
      ${xLabels}
    </svg>
  `
}

export function mountTerraPulseApp(root: HTMLElement): void {
  const state: AppState = {
    selectedRegionId: 'bengaluru',
    report: null,
    customJobs: [...DEFAULT_WORKLOADS],
    loading: false,
    statusMsg: 'Fetching live Open-Meteo solar, wind & air quality telemetry...',
  }

  async function loadForecast(regionId: string): Promise<void> {
    state.selectedRegionId = regionId
    state.loading = true
    state.statusMsg = `Querying live grid & atmospheric forecast for ${regionId}...`
    render()
    try {
      let raw: GridOptimizationReport | null = null
      try {
        const resp = await fetch(`/api/grid-forecast?region=${encodeURIComponent(regionId)}`)
        if (resp.ok && (resp.headers.get('content-type') ?? '').includes('application/json')) {
          raw = (await resp.json()) as GridOptimizationReport
        }
      } catch {
        // fallback cleanly to direct Open-Meteo browser fetch on static hosting
      }
      if (!raw) {
        raw = await fetchGridReport(regionId, state.customJobs)
      }
      state.report = optimizeWorkloads(raw.region, raw.hourly, state.customJobs, raw.live)
      state.statusMsg = raw.live
        ? `Live Open-Meteo telemetry synchronized for ${raw.region.name}`
        : `Offline resilient forecast model active for ${raw.region.name}`
    } catch {
      state.statusMsg = 'Error loading grid telemetry'
    } finally {
      state.loading = false
      render()
    }
  }

  function recomputeLocal(): void {
    if (!state.report) return
    state.report = optimizeWorkloads(state.report.region, state.report.hourly, state.customJobs, state.report.live)
    render()
  }

  function render(): void {
    const rpt = state.report
    const currentNow = rpt?.hourly[0]
    const optimalHours = new Set<number>()
    if (rpt) {
      for (const jr of rpt.jobs) {
        for (let h = jr.optimalStartHour; h < jr.optimalStartHour + jr.job.durationHours; h++) {
          optimalHours.add(h)
        }
      }
    }

    root.innerHTML = `
      <div class="tp-shell">
        <header class="tp-header">
          <div class="tp-title-row">
            <div class="tp-badge-logo">TP</div>
            <div>
              <h1>TerraPulse AI</h1>
              <p>Live Renewable Grid Telemetry &amp; Carbon-Aware AI/Campus Workload Optimizer</p>
            </div>
          </div>
          <div class="tp-controls">
            <select id="region-select" class="tp-select" aria-label="Select grid region">
              ${GRID_REGIONS.map(
                r => `<option value="${r.id}" ${r.id === state.selectedRegionId ? 'selected' : ''}>${escapeHtml(r.name)}</option>`,
              ).join('')}
            </select>
            <button id="btn-refresh" class="tp-btn" type="button" ${state.loading ? 'disabled' : ''}>
              ${state.loading ? 'Syncing...' : 'Sync Live Grid'}
            </button>
            <button id="btn-export-json" class="tp-btn secondary" type="button">Export Dispatch JSON</button>
          </div>
        </header>

        <section class="tp-kpis">
          <div class="tp-kpi">
            <div class="tp-kpi-label">Carbon Avoided (48h)</div>
            <div class="tp-kpi-val">${rpt ? `${rpt.totalSavedKgCo2} kg` : '--'}</div>
          </div>
          <div class="tp-kpi">
            <div class="tp-kpi-label">Emissions Reduction</div>
            <div class="tp-kpi-val">${rpt ? `-${rpt.overallReductionPct}%` : '--'}</div>
          </div>
          <div class="tp-kpi">
            <div class="tp-kpi-label">Current Solar / Wind</div>
            <div class="tp-kpi-val" style="color:var(--sky)">${currentNow ? `${Math.round(currentNow.solarWm2)}W · ${currentNow.wind100mMs}m/s` : '--'}</div>
          </div>
          <div class="tp-kpi">
            <div class="tp-kpi-label">Live PM2.5 / AQI</div>
            <div class="tp-kpi-val" style="color:var(--amber)">${currentNow ? `${currentNow.pm25} µg · AQI ${currentNow.aqi}` : '--'}</div>
          </div>
        </section>

        <div class="tp-copilot">
          <strong>EcoCopilot Briefing:</strong> ${escapeHtml(rpt?.copilotBrief ?? state.statusMsg)}
          <div style="font-size:12px;color:var(--muted);margin-top:4px">${escapeHtml(state.statusMsg)}</div>
        </div>

        <div class="tp-grid">
          <section class="tp-card">
            <h2>
              <span>48-Hour Carbon Intensity &amp; Solar Forecast</span>
              <span style="font-size:12px;color:var(--emerald)">Peak clean: ${escapeHtml(rpt?.cleanestWindowLabel ?? '...')}</span>
            </h2>
            <div class="tp-chart-wrap">
              ${rpt ? renderCarbonChartSvg(rpt.hourly, optimalHours) : '<p>Loading telemetry curve...</p>'}
            </div>
            <div style="display:flex;gap:18px;font-size:12px;color:var(--muted);margin-top:8px">
              <span style="color:#38bdf8">— Grid Carbon Intensity (gCO2/kWh)</span>
              <span style="color:#fbbf24">--- Solar Irradiance (W/m2)</span>
              <span style="color:#34d399">■ Shifted Green Dispatch Windows</span>
            </div>
          </section>

          <section class="tp-card">
            <h2>
              <span>Carbon-Aware Flexible Workloads</span>
              <span style="font-size:12px;color:var(--muted)">Baseline ${rpt?.totalBaselineKgCo2 ?? 0} → ${rpt?.totalOptimizedKgCo2 ?? 0} kg CO2</span>
            </h2>
            ${
              rpt
                ? rpt.jobs
                    .map(
                      jr => `
                  <div class="tp-job">
                    <div class="tp-job-top">
                      <span>${escapeHtml(jr.job.name)}</span>
                      <span class="tp-save-pill">-${jr.savedKgCo2} kg (-${jr.reductionPct}%)</span>
                    </div>
                    <div class="tp-job-meta">${jr.job.energyKwh} kWh · ${jr.job.durationHours}h run · Shift +${jr.optimalStartHour}h (${jr.immediateKgCo2} → ${jr.optimalKgCo2} kg CO2)</div>
                    <div class="tp-job-why">${escapeHtml(jr.rationale)}</div>
                  </div>
                `,
                    )
                    .join('')
                : ''
            }
            <form id="add-job-form" class="tp-add-form">
              <input id="job-name" class="tp-input" placeholder="Custom AI/EV load name" required />
              <input id="job-kwh" class="tp-input" type="number" min="5" max="500" value="45" aria-label="Energy kWh" />
              <input id="job-hrs" class="tp-input" type="number" min="1" max="12" value="3" aria-label="Duration hours" />
              <button class="tp-btn" type="submit">Add &amp; Optimize</button>
            </form>
          </section>
        </div>
      </div>
    `

    root.querySelector<HTMLSelectElement>('#region-select')?.addEventListener('change', e => {
      const val = (e.target as HTMLSelectElement).value
      void loadForecast(val)
    })

    root.querySelector('#btn-refresh')?.addEventListener('click', () => {
      void loadForecast(state.selectedRegionId)
    })

    root.querySelector('#btn-export-json')?.addEventListener('click', () => {
      if (!state.report) return
      const blob = new Blob([JSON.stringify(state.report, null, 2)], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `terrapulse-${state.selectedRegionId}-dispatch.json`
      a.click()
      URL.revokeObjectURL(url)
      state.statusMsg = `Exported terrapulse-${state.selectedRegionId}-dispatch.json`
      render()
    })

    root.querySelector('#add-job-form')?.addEventListener('submit', e => {
      e.preventDefault()
      const nameEl = root.querySelector<HTMLInputElement>('#job-name')
      const kwhEl = root.querySelector<HTMLInputElement>('#job-kwh')
      const hrsEl = root.querySelector<HTMLInputElement>('#job-hrs')
      const name = nameEl?.value.trim() || 'Custom Compute Batch'
      const kwh = Math.max(1, Number(kwhEl?.value ?? 45))
      const hrs = Math.max(1, Math.min(12, Number(hrsEl?.value ?? 3)))
      state.customJobs.push({
        id: `custom-${Date.now()}`,
        name,
        category: 'ai_compute',
        energyKwh: kwh,
        durationHours: hrs,
        deadlineHourIndex: 40,
      })
      recomputeLocal()
    })
  }

  void loadForecast('bengaluru')
}
