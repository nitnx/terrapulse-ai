export interface GridRegion {
  id: string
  name: string
  country: string
  lat: number
  lon: number
  baseThermalGCo2: number // Baseline grid carbon intensity without wind/solar
  solarCapacityShare: number // 0..1 peak weight
  windCapacityShare: number // 0..1 peak weight
}

export interface HourlyGridForecast {
  timestamp: string
  hourLabel: string
  solarWm2: number
  wind100mMs: number
  tempC: number
  pm25: number
  aqi: number
  renewableSharePct: number
  carbonIntensityGCo2: number
}

export interface WorkloadJob {
  id: string
  name: string
  category: 'ai_compute' | 'ev_fleet' | 'campus_hvac' | 'water_pump'
  energyKwh: number
  durationHours: number
  deadlineHourIndex: number // latest end hour (inclusive)
}

export interface ScheduledJobResult {
  job: WorkloadJob
  immediateStartHour: number
  optimalStartHour: number
  immediateKgCo2: number
  optimalKgCo2: number
  savedKgCo2: number
  reductionPct: number
  rationale: string
}

export interface GridOptimizationReport {
  region: GridRegion
  live: boolean
  hourly: HourlyGridForecast[]
  jobs: ScheduledJobResult[]
  totalBaselineKgCo2: number
  totalOptimizedKgCo2: number
  totalSavedKgCo2: number
  overallReductionPct: number
  cleanestWindowLabel: string
  copilotBrief: string
}
