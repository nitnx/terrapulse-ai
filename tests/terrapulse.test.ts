import { describe, expect, it } from 'vitest'
import {
  buildSyntheticWeatherFallback,
  computeGridCarbonSeries,
  DEFAULT_WORKLOADS,
  GRID_REGIONS,
  optimizeWorkloads,
} from '../src/core/optimizer'

describe('TerraPulse AI carbon-aware optimizer', () => {
  it('lowers carbon intensity during high-solar and high-wind hours', () => {
    const region = GRID_REGIONS[0]
    const series = computeGridCarbonSeries(
      region,
      ['2026-11-28T00:00', '2026-11-28T13:00'],
      [0, 820],
      [2.0, 9.5],
      [21, 29],
      [40, 22],
      [70, 38],
    )
    expect(series).toHaveLength(2)
    expect(series[1].renewableSharePct).toBeGreaterThan(series[0].renewableSharePct)
    expect(series[1].carbonIntensityGCo2).toBeLessThan(series[0].carbonIntensityGCo2)
  })

  it('shifts flexible workloads away from dirty baseline hours into clean windows', () => {
    const region = GRID_REGIONS[0]
    const fb = buildSyntheticWeatherFallback(region)
    const hourly = computeGridCarbonSeries(region, fb.timestamps, fb.solarWm2, fb.wind100mMs, fb.temps, fb.pm25, fb.aqi)
    const report = optimizeWorkloads(region, hourly, DEFAULT_WORKLOADS, false)

    expect(report.totalSavedKgCo2).toBeGreaterThan(0)
    expect(report.totalOptimizedKgCo2).toBeLessThan(report.totalBaselineKgCo2)
    expect(report.overallReductionPct).toBeGreaterThan(0)
    expect(report.copilotBrief).toContain('AI Dispatch Copilot')
  })

  it('respects workload SLA deadlineHourIndex constraint', () => {
    const region = GRID_REGIONS[0]
    const fb = buildSyntheticWeatherFallback(region)
    const hourly = computeGridCarbonSeries(region, fb.timestamps, fb.solarWm2, fb.wind100mMs, fb.temps, fb.pm25, fb.aqi)
    const report = optimizeWorkloads(
      region,
      hourly,
      [{ id: 'tight', name: 'Urgent Job', category: 'ai_compute', energyKwh: 20, durationHours: 2, deadlineHourIndex: 5 }],
      false,
    )
    const scheduled = report.jobs[0]
    expect(scheduled.optimalStartHour + scheduled.job.durationHours - 1).toBeLessThanOrEqual(5)
  })
})
