import type {
  GridOptimizationReport,
  GridRegion,
  HourlyGridForecast,
  ScheduledJobResult,
  WorkloadJob,
} from './types'

export const GRID_REGIONS: GridRegion[] = [
  {
    id: 'bengaluru',
    name: 'Bengaluru Grid (BESCOM)',
    country: 'India',
    lat: 12.9716,
    lon: 77.5946,
    baseThermalGCo2: 675,
    solarCapacityShare: 0.44,
    windCapacityShare: 0.24,
  },
  {
    id: 'delhi',
    name: 'Delhi NCR Grid',
    country: 'India',
    lat: 28.6139,
    lon: 77.209,
    baseThermalGCo2: 735,
    solarCapacityShare: 0.36,
    windCapacityShare: 0.14,
  },
  {
    id: 'california',
    name: 'California ISO (CAISO)',
    country: 'USA',
    lat: 37.3382,
    lon: -121.8863,
    baseThermalGCo2: 410,
    solarCapacityShare: 0.52,
    windCapacityShare: 0.26,
  },
  {
    id: 'london',
    name: 'Great Britain (UK Grid)',
    country: 'UK',
    lat: 51.5072,
    lon: -0.1276,
    baseThermalGCo2: 390,
    solarCapacityShare: 0.24,
    windCapacityShare: 0.56,
  },
]

export const DEFAULT_WORKLOADS: WorkloadJob[] = [
  {
    id: 'gpu-train',
    name: 'University ML Training Run (4×A100)',
    category: 'ai_compute',
    energyKwh: 38,
    durationHours: 4,
    deadlineHourIndex: 35,
  },
  {
    id: 'ev-shuttle',
    name: 'Campus Electric Shuttle Fleet Charge',
    category: 'ev_fleet',
    energyKwh: 96,
    durationHours: 5,
    deadlineHourIndex: 30,
  },
  {
    id: 'lab-chiller',
    name: 'Smart HVAC Thermal Pre-Cooling Cycle',
    category: 'campus_hvac',
    energyKwh: 52,
    durationHours: 3,
    deadlineHourIndex: 24,
  },
  {
    id: 'ro-desal',
    name: 'Greywater Reclamation & UV Pump Batch',
    category: 'water_pump',
    energyKwh: 28,
    durationHours: 2,
    deadlineHourIndex: 36,
  },
]

/**
 * Estimates hourly renewable penetration (%) and grid carbon intensity (gCO2eq/kWh)
 * from physical solar irradiance (W/m2) and 100m hub-height wind speed (m/s).
 */
export function computeGridCarbonSeries(
  region: GridRegion,
  timestamps: string[],
  solarWm2: number[],
  wind100mMs: number[],
  temps: number[],
  pm25Series: number[],
  aqiSeries: number[],
): HourlyGridForecast[] {
  const len = Math.min(48, timestamps.length)
  const out: HourlyGridForecast[] = []

  for (let i = 0; i < len; i++) {
    const ts = timestamps[i]
    const solar = Math.max(0, solarWm2[i] ?? 0)
    const wind = Math.max(0, wind100mMs[i] ?? 0)
    const temp = temps[i] ?? 26
    const pm25 = pm25Series[i] ?? 18
    const aqi = aqiSeries[i] ?? 42

    // Solar capacity factor saturates around 850 W/m2; cubic wind curve saturates ~12 m/s
    const solarCf = Math.min(1, solar / 850)
    const windCf = wind < 2.5 ? 0.04 : Math.min(1, Math.pow((wind - 2) / 10, 1.8))

    const cleanFraction = Math.min(
      0.92,
      0.08 + solarCf * region.solarCapacityShare + windCf * region.windCapacityShare,
    )
    const carbonIntensity = Math.round(region.baseThermalGCo2 * (1 - cleanFraction) + 18 * cleanFraction)
    const hourLabel = ts.includes('T') ? ts.slice(5, 16).replace('T', ' ') : ts

    out.push({
      timestamp: ts,
      hourLabel,
      solarWm2: Number(solar.toFixed(1)),
      wind100mMs: Number(wind.toFixed(1)),
      tempC: Number(temp.toFixed(1)),
      pm25: Number(pm25.toFixed(1)),
      aqi: Math.round(aqi),
      renewableSharePct: Math.round(cleanFraction * 100),
      carbonIntensityGCo2: carbonIntensity,
    })
  }
  return out
}

/**
 * Sliding-window optimizer finding the lowest-carbon contiguous block within each job's SLA deadline.
 */
export function optimizeWorkloads(
  region: GridRegion,
  hourly: HourlyGridForecast[],
  jobs: WorkloadJob[],
  live: boolean,
): GridOptimizationReport {
  const results: ScheduledJobResult[] = []

  for (const job of jobs) {
    const dur = Math.max(1, Math.min(job.durationHours, hourly.length))
    const maxEnd = Math.min(hourly.length - 1, Math.max(dur - 1, job.deadlineHourIndex))
    const energyPerHour = job.energyKwh / dur

    const windowAvgCarbon = (start: number): number => {
      let sum = 0
      for (let h = start; h < start + dur; h++) {
        sum += hourly[h]?.carbonIntensityGCo2 ?? region.baseThermalGCo2
      }
      return sum / dur
    }

    const immediateAvg = windowAvgCarbon(0)
    let bestStart = 0
    let bestAvg = immediateAvg

    for (let s = 1; s <= maxEnd - dur + 1; s++) {
      const avg = windowAvgCarbon(s)
      if (avg < bestAvg) {
        bestAvg = avg
        bestStart = s
      }
    }

    const immediateKgCo2 = Number(((immediateAvg * job.energyKwh) / 1000).toFixed(2))
    const optimalKgCo2 = Number(((bestAvg * job.energyKwh) / 1000).toFixed(2))
    const savedKgCo2 = Number(Math.max(0, immediateKgCo2 - optimalKgCo2).toFixed(2))
    const reductionPct = immediateKgCo2 > 0 ? Math.round((savedKgCo2 / immediateKgCo2) * 100) : 0

    const optHour = hourly[bestStart]
    const rationale =
      bestStart === 0
        ? `Immediate execution already aligns with peak clean generation (${optHour?.renewableSharePct ?? 0}% renewables, ${optHour?.carbonIntensityGCo2 ?? 0} gCO2/kWh).`
        : `Shifting start +${bestStart}h (${optHour?.hourLabel ?? ''}) captures ${optHour?.solarWm2 ?? 0} W/m2 solar + ${optHour?.wind100mMs ?? 0} m/s wind (${optHour?.renewableSharePct ?? 0}% clean grid), cutting ${savedKgCo2} kg CO2.`

    results.push({
      job,
      immediateStartHour: 0,
      optimalStartHour: bestStart,
      immediateKgCo2,
      optimalKgCo2,
      savedKgCo2,
      reductionPct,
      rationale,
    })
  }

  const totalBaselineKgCo2 = Number(results.reduce((acc, r) => acc + r.immediateKgCo2, 0).toFixed(2))
  const totalOptimizedKgCo2 = Number(results.reduce((acc, r) => acc + r.optimalKgCo2, 0).toFixed(2))
  const totalSavedKgCo2 = Number(Math.max(0, totalBaselineKgCo2 - totalOptimizedKgCo2).toFixed(2))
  const overallReductionPct =
    totalBaselineKgCo2 > 0 ? Math.round((totalSavedKgCo2 / totalBaselineKgCo2) * 100) : 0

  let cleanest = hourly[0]
  for (const h of hourly) {
    if (h.carbonIntensityGCo2 < (cleanest?.carbonIntensityGCo2 ?? Infinity)) {
      cleanest = h
    }
  }
  const cleanestWindowLabel = cleanest
    ? `${cleanest.hourLabel} (${cleanest.carbonIntensityGCo2} gCO2/kWh · ${cleanest.renewableSharePct}% clean)`
    : 'N/A'

  const copilotBrief =
    `AI Dispatch Copilot evaluated ${jobs.length} flexible loads on ${region.name}. ` +
    `Cleanest grid window peaks at ${cleanestWindowLabel}. ` +
    `Carbon-aware shifting avoids ${totalSavedKgCo2} kg CO2 (-${overallReductionPct}%) with zero missed SLAs.`

  return {
    region,
    live,
    hourly,
    jobs: results,
    totalBaselineKgCo2,
    totalOptimizedKgCo2,
    totalSavedKgCo2,
    overallReductionPct,
    cleanestWindowLabel,
    copilotBrief,
  }
}

export function buildSyntheticWeatherFallback(region: GridRegion) {
  const now = new Date()
  now.setMinutes(0, 0, 0)
  const timestamps: string[] = []
  const solarWm2: number[] = []
  const wind100mMs: number[] = []
  const temps: number[] = []
  const pm25: number[] = []
  const aqi: number[] = []

  for (let i = 0; i < 48; i++) {
    const dt = new Date(now.getTime() + i * 3600_000)
    const hr = dt.getUTCHours()
    const localSolar = Math.max(0, Math.sin(((hr - 1) / 12) * Math.PI)) * 790
    const wind = 4.2 + 3.6 * Math.sin((i / 24) * Math.PI * 2 + 1.2)
    timestamps.push(dt.toISOString().slice(0, 13) + ':00')
    solarWm2.push(localSolar)
    wind100mMs.push(Math.max(1.5, wind))
    temps.push(24 + 5 * Math.sin(((hr - 3) / 12) * Math.PI))
    pm25.push(region.country === 'India' ? 42 : 12)
    aqi.push(region.country === 'India' ? 68 : 24)
  }

  return { timestamps, solarWm2, wind100mMs, temps, pm25, aqi }
}
