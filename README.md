# TerraPulse AI

**Real-Time Renewable Grid Telemetry & Carbon-Aware Workload Dispatch Copilot** — built for the **STEM2Connect AI Hackathon** (*Sustainability & Scientific Research Track*).

## Demo Video
- Watch 1080p Narrated Demo: [TerraPulse AI Demo MP4](https://cdn.jsdelivr.net/gh/nitnx/terrapulse-ai@main/demo/terrapulse-ai-demo.mp4)
- GitHub Release Video Asset: [Release v1.0.0](https://github.com/nitnx/terrapulse-ai/releases/tag/v1.0.0)

## Problem Statement
Campus compute clusters, AI training runs, and EV shuttle charging draw power whenever scheduled — often during evening fossil-heavy peak hours rather than midday solar surpluses, inflating Scope-2 carbon emissions unnecessarily.

## Solution
**TerraPulse AI** pulls real 48-hour atmospheric and air-quality telemetry from **Open-Meteo** (shortwave solar radiation W/m², 100m hub-height wind speed, temperature, PM2.5, European AQI) across global power grids (`BESCOM Bengaluru`, `Delhi NCR`, `CAISO California`, `UK Grid`) with zero API keys required:
1. **Physics-Grounded Carbon Curve**: Estimates hourly renewable fraction (%) and grid carbon intensity (`gCO2eq/kWh`).
2. **Carbon-Aware SLA Scheduler**: Finds the minimum-emission contiguous execution window for flexible loads (`AI Training`, `EV Fleet`, `Campus HVAC`, `Water Pumps`) strictly within each job's deadline.
3. **EcoCopilot Briefing & Dispatch Export**: Explains time-shift rationale with kg CO2 savings and exports machine-readable dispatch JSON.

## AI Tools Disclosure (STEM2Connect Requirement)
Designed and engineered in Antigravity with AI pair-programming assistance for TypeScript architecture, Vitest unit test generation, and edge-tts narration scripting; all meteorological calculations, sliding-window optimization, and live Open-Meteo integration run deterministically and verify against automated tests.

## Quick Start
```bash
npm install
npm test
npm run build
npm run dev -- --port 5176
```
