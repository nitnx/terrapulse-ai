(function(){const t=document.createElement("link").relList;if(t&&t.supports&&t.supports("modulepreload"))return;for(const o of document.querySelectorAll('link[rel="modulepreload"]'))b(o);new MutationObserver(o=>{for(const e of o)if(e.type==="childList")for(const i of e.addedNodes)i.tagName==="LINK"&&i.rel==="modulepreload"&&b(i)}).observe(document,{childList:!0,subtree:!0});function c(o){const e={};return o.integrity&&(e.integrity=o.integrity),o.referrerPolicy&&(e.referrerPolicy=o.referrerPolicy),o.crossOrigin==="use-credentials"?e.credentials="include":o.crossOrigin==="anonymous"?e.credentials="omit":e.credentials="same-origin",e}function b(o){if(o.ep)return;o.ep=!0;const e=c(o);fetch(o.href,e)}})();const I=[{id:"bengaluru",name:"Bengaluru Grid (BESCOM)",country:"India",lat:12.9716,lon:77.5946,baseThermalGCo2:675,solarCapacityShare:.44,windCapacityShare:.24},{id:"delhi",name:"Delhi NCR Grid",country:"India",lat:28.6139,lon:77.209,baseThermalGCo2:735,solarCapacityShare:.36,windCapacityShare:.14},{id:"california",name:"California ISO (CAISO)",country:"USA",lat:37.3382,lon:-121.8863,baseThermalGCo2:410,solarCapacityShare:.52,windCapacityShare:.26},{id:"london",name:"Great Britain (UK Grid)",country:"UK",lat:51.5072,lon:-.1276,baseThermalGCo2:390,solarCapacityShare:.24,windCapacityShare:.56}],G=[{id:"gpu-train",name:"University ML Training Run (4×A100)",category:"ai_compute",energyKwh:38,durationHours:4,deadlineHourIndex:35},{id:"ev-shuttle",name:"Campus Electric Shuttle Fleet Charge",category:"ev_fleet",energyKwh:96,durationHours:5,deadlineHourIndex:30},{id:"lab-chiller",name:"Smart HVAC Thermal Pre-Cooling Cycle",category:"campus_hvac",energyKwh:52,durationHours:3,deadlineHourIndex:24},{id:"ro-desal",name:"Greywater Reclamation & UV Pump Batch",category:"water_pump",energyKwh:28,durationHours:2,deadlineHourIndex:36}];function W(n,t,c,b,o,e,i){const p=Math.min(48,t.length),m=[];for(let r=0;r<p;r++){const u=t[r],l=Math.max(0,c[r]??0),a=Math.max(0,b[r]??0),s=o[r]??26,g=e[r]??18,$=i[r]??42,C=Math.min(1,l/850),v=a<2.5?.04:Math.min(1,Math.pow((a-2)/10,1.8)),y=Math.min(.92,.08+C*n.solarCapacityShare+v*n.windCapacityShare),w=Math.round(n.baseThermalGCo2*(1-y)+18*y),d=u.includes("T")?u.slice(5,16).replace("T"," "):u;m.push({timestamp:u,hourLabel:d,solarWm2:Number(l.toFixed(1)),wind100mMs:Number(a.toFixed(1)),tempC:Number(s.toFixed(1)),pm25:Number(g.toFixed(1)),aqi:Math.round($),renewableSharePct:Math.round(y*100),carbonIntensityGCo2:w})}return m}function L(n,t,c,b){const o=[];for(const a of c){const s=Math.max(1,Math.min(a.durationHours,t.length)),g=Math.min(t.length-1,Math.max(s-1,a.deadlineHourIndex));a.energyKwh/s;const $=x=>{var T;let M=0;for(let k=x;k<x+s;k++)M+=((T=t[k])==null?void 0:T.carbonIntensityGCo2)??n.baseThermalGCo2;return M/s},C=$(0);let v=0,y=C;for(let x=1;x<=g-s+1;x++){const M=$(x);M<y&&(y=M,v=x)}const w=Number((C*a.energyKwh/1e3).toFixed(2)),d=Number((y*a.energyKwh/1e3).toFixed(2)),f=Number(Math.max(0,w-d).toFixed(2)),O=w>0?Math.round(f/w*100):0,h=t[v],K=v===0?`Immediate execution already aligns with peak clean generation (${(h==null?void 0:h.renewableSharePct)??0}% renewables, ${(h==null?void 0:h.carbonIntensityGCo2)??0} gCO2/kWh).`:`Shifting start +${v}h (${(h==null?void 0:h.hourLabel)??""}) captures ${(h==null?void 0:h.solarWm2)??0} W/m2 solar + ${(h==null?void 0:h.wind100mMs)??0} m/s wind (${(h==null?void 0:h.renewableSharePct)??0}% clean grid), cutting ${f} kg CO2.`;o.push({job:a,immediateStartHour:0,optimalStartHour:v,immediateKgCo2:w,optimalKgCo2:d,savedKgCo2:f,reductionPct:O,rationale:K})}const e=Number(o.reduce((a,s)=>a+s.immediateKgCo2,0).toFixed(2)),i=Number(o.reduce((a,s)=>a+s.optimalKgCo2,0).toFixed(2)),p=Number(Math.max(0,e-i).toFixed(2)),m=e>0?Math.round(p/e*100):0;let r=t[0];for(const a of t)a.carbonIntensityGCo2<((r==null?void 0:r.carbonIntensityGCo2)??1/0)&&(r=a);const u=r?`${r.hourLabel} (${r.carbonIntensityGCo2} gCO2/kWh · ${r.renewableSharePct}% clean)`:"N/A",l=`AI Dispatch Copilot evaluated ${c.length} flexible loads on ${n.name}. Cleanest grid window peaks at ${u}. Carbon-aware shifting avoids ${p} kg CO2 (-${m}%) with zero missed SLAs.`;return{region:n,live:b,hourly:t,jobs:o,totalBaselineKgCo2:e,totalOptimizedKgCo2:i,totalSavedKgCo2:p,overallReductionPct:m,cleanestWindowLabel:u,copilotBrief:l}}function F(n){const t=new Date;t.setMinutes(0,0,0);const c=[],b=[],o=[],e=[],i=[],p=[];for(let m=0;m<48;m++){const r=new Date(t.getTime()+m*36e5),u=r.getUTCHours(),l=Math.max(0,Math.sin((u-1)/12*Math.PI))*790,a=4.2+3.6*Math.sin(m/24*Math.PI*2+1.2);c.push(r.toISOString().slice(0,13)+":00"),b.push(l),o.push(Math.max(1.5,a)),e.push(24+5*Math.sin((u-3)/12*Math.PI)),i.push(n.country==="India"?42:12),p.push(n.country==="India"?68:24)}return{timestamps:c,solarWm2:b,wind100mMs:o,temps:e,pm25:i,aqi:p}}async function A(n,t=6e3){const c=new AbortController,b=setTimeout(()=>c.abort(),t);try{const o=await fetch(n,{signal:c.signal});return o.ok?await o.json():null}catch{return null}finally{clearTimeout(b)}}async function P(n,t=G){var r,u;const c=I.find(l=>l.id===n)??I[0],b=`https://api.open-meteo.com/v1/forecast?latitude=${c.lat}&longitude=${c.lon}&hourly=temperature_2m,shortwave_radiation,wind_speed_100m&forecast_days=2&timezone=auto`,o=`https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${c.lat}&longitude=${c.lon}&hourly=pm2_5,european_aqi&forecast_days=2&timezone=auto`,[e,i]=await Promise.all([A(b),A(o)]);let p=!1,m;if((u=(r=e==null?void 0:e.hourly)==null?void 0:r.time)!=null&&u.length){p=!0;const l=e.hourly,a=(i==null?void 0:i.hourly)??{};m=W(c,l.time,l.shortwave_radiation??[],l.wind_speed_100m??[],l.temperature_2m??[],a.pm2_5??[],a.european_aqi??[])}else{const l=F(c);m=W(c,l.timestamps,l.solarWm2,l.wind100mMs,l.temps,l.pm25,l.aqi)}return L(c,m,t,p)}function S(n){return n.replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;")}function R(n,t){const u=Math.max(400,...n.map(d=>d.carbonIntensityGCo2)),l=Math.max(0,Math.min(...n.map(d=>d.carbonIntensityGCo2))-40),a=Math.max(50,u-l),s=d=>42+d/Math.max(1,n.length-1)*622,g=d=>216-(d-l)/a*196,$=d=>216-Math.min(1e3,d)/1e3*196,C=n.map((d,f)=>`${f===0?"M":"L"}${s(f).toFixed(1)},${g(d.carbonIntensityGCo2).toFixed(1)}`).join(" "),v=n.map((d,f)=>`${f===0?"M":"L"}${s(f).toFixed(1)},${$(d.solarWm2).toFixed(1)}`).join(" "),y=n.map((d,f)=>t.has(f)?`<rect x="${(s(f)-622/96).toFixed(1)}" y="20" width="${(622/48).toFixed(1)}" height="196" fill="rgba(52,211,153,0.16)" />`:"").join(""),w=[0,12,24,36,47].filter(d=>d<n.length).map(d=>`<text x="${s(d).toFixed(1)}" y="240" fill="#94a3b8" font-size="10.5" text-anchor="middle">${S(n[d].hourLabel.slice(6))}</text>`).join("");return`
    <svg viewBox="0 0 680 250" width="100%" role="img" aria-label="48-hour grid carbon intensity and solar chart">
      <line x1="42" y1="20" x2="42" y2="216" stroke="rgba(148,163,184,0.28)" />
      <line x1="42" y1="216" x2="664" y2="216" stroke="rgba(148,163,184,0.28)" />
      ${y}
      <path d="${v}" fill="none" stroke="#fbbf24" stroke-width="2" stroke-dasharray="4 3" />
      <path d="${C}" fill="none" stroke="#38bdf8" stroke-width="2.8" />
      <text x="46" y="32" fill="#fb7185" font-size="10.5">${u} gCO2/kWh</text>
      <text x="46" y="210" fill="#34d399" font-size="10.5">${l} gCO2/kWh</text>
      ${w}
    </svg>
  `}function H(n){const t={selectedRegionId:"bengaluru",report:null,customJobs:[...G],loading:!1,statusMsg:"Fetching live Open-Meteo solar, wind & air quality telemetry..."};async function c(e){t.selectedRegionId=e,t.loading=!0,t.statusMsg=`Querying live grid & atmospheric forecast for ${e}...`,o();try{let i=null;try{const p=await fetch(`/api/grid-forecast?region=${encodeURIComponent(e)}`);p.ok&&(p.headers.get("content-type")??"").includes("application/json")&&(i=await p.json())}catch{}i||(i=await P(e,t.customJobs)),t.report=L(i.region,i.hourly,t.customJobs,i.live),t.statusMsg=i.live?`Live Open-Meteo telemetry synchronized for ${i.region.name}`:`Offline resilient forecast model active for ${i.region.name}`}catch{t.statusMsg="Error loading grid telemetry"}finally{t.loading=!1,o()}}function b(){t.report&&(t.report=L(t.report.region,t.report.hourly,t.customJobs,t.report.live),o())}function o(){var m,r,u,l;const e=t.report,i=e==null?void 0:e.hourly[0],p=new Set;if(e)for(const a of e.jobs)for(let s=a.optimalStartHour;s<a.optimalStartHour+a.job.durationHours;s++)p.add(s);n.innerHTML=`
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
              ${I.map(a=>`<option value="${a.id}" ${a.id===t.selectedRegionId?"selected":""}>${S(a.name)}</option>`).join("")}
            </select>
            <button id="btn-refresh" class="tp-btn" type="button" ${t.loading?"disabled":""}>
              ${t.loading?"Syncing...":"Sync Live Grid"}
            </button>
            <button id="btn-export-json" class="tp-btn secondary" type="button">Export Dispatch JSON</button>
          </div>
        </header>

        <section class="tp-kpis">
          <div class="tp-kpi">
            <div class="tp-kpi-label">Carbon Avoided (48h)</div>
            <div class="tp-kpi-val">${e?`${e.totalSavedKgCo2} kg`:"--"}</div>
          </div>
          <div class="tp-kpi">
            <div class="tp-kpi-label">Emissions Reduction</div>
            <div class="tp-kpi-val">${e?`-${e.overallReductionPct}%`:"--"}</div>
          </div>
          <div class="tp-kpi">
            <div class="tp-kpi-label">Current Solar / Wind</div>
            <div class="tp-kpi-val" style="color:var(--sky)">${i?`${Math.round(i.solarWm2)}W · ${i.wind100mMs}m/s`:"--"}</div>
          </div>
          <div class="tp-kpi">
            <div class="tp-kpi-label">Live PM2.5 / AQI</div>
            <div class="tp-kpi-val" style="color:var(--amber)">${i?`${i.pm25} µg · AQI ${i.aqi}`:"--"}</div>
          </div>
        </section>

        <div class="tp-copilot">
          <strong>EcoCopilot Briefing:</strong> ${S((e==null?void 0:e.copilotBrief)??t.statusMsg)}
          <div style="font-size:12px;color:var(--muted);margin-top:4px">${S(t.statusMsg)}</div>
        </div>

        <div class="tp-grid">
          <section class="tp-card">
            <h2>
              <span>48-Hour Carbon Intensity &amp; Solar Forecast</span>
              <span style="font-size:12px;color:var(--emerald)">Peak clean: ${S((e==null?void 0:e.cleanestWindowLabel)??"...")}</span>
            </h2>
            <div class="tp-chart-wrap">
              ${e?R(e.hourly,p):"<p>Loading telemetry curve...</p>"}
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
              <span style="font-size:12px;color:var(--muted)">Baseline ${(e==null?void 0:e.totalBaselineKgCo2)??0} → ${(e==null?void 0:e.totalOptimizedKgCo2)??0} kg CO2</span>
            </h2>
            ${e?e.jobs.map(a=>`
                  <div class="tp-job">
                    <div class="tp-job-top">
                      <span>${S(a.job.name)}</span>
                      <span class="tp-save-pill">-${a.savedKgCo2} kg (-${a.reductionPct}%)</span>
                    </div>
                    <div class="tp-job-meta">${a.job.energyKwh} kWh · ${a.job.durationHours}h run · Shift +${a.optimalStartHour}h (${a.immediateKgCo2} → ${a.optimalKgCo2} kg CO2)</div>
                    <div class="tp-job-why">${S(a.rationale)}</div>
                  </div>
                `).join(""):""}
            <form id="add-job-form" class="tp-add-form">
              <input id="job-name" class="tp-input" placeholder="Custom AI/EV load name" required />
              <input id="job-kwh" class="tp-input" type="number" min="5" max="500" value="45" aria-label="Energy kWh" />
              <input id="job-hrs" class="tp-input" type="number" min="1" max="12" value="3" aria-label="Duration hours" />
              <button class="tp-btn" type="submit">Add &amp; Optimize</button>
            </form>
          </section>
        </div>
      </div>
    `,(m=n.querySelector("#region-select"))==null||m.addEventListener("change",a=>{const s=a.target.value;c(s)}),(r=n.querySelector("#btn-refresh"))==null||r.addEventListener("click",()=>{c(t.selectedRegionId)}),(u=n.querySelector("#btn-export-json"))==null||u.addEventListener("click",()=>{if(!t.report)return;const a=new Blob([JSON.stringify(t.report,null,2)],{type:"application/json"}),s=URL.createObjectURL(a),g=document.createElement("a");g.href=s,g.download=`terrapulse-${t.selectedRegionId}-dispatch.json`,g.click(),URL.revokeObjectURL(s),t.statusMsg=`Exported terrapulse-${t.selectedRegionId}-dispatch.json`,o()}),(l=n.querySelector("#add-job-form"))==null||l.addEventListener("submit",a=>{a.preventDefault();const s=n.querySelector("#job-name"),g=n.querySelector("#job-kwh"),$=n.querySelector("#job-hrs"),C=(s==null?void 0:s.value.trim())||"Custom Compute Batch",v=Math.max(1,Number((g==null?void 0:g.value)??45)),y=Math.max(1,Math.min(12,Number(($==null?void 0:$.value)??3)));t.customJobs.push({id:`custom-${Date.now()}`,name:C,category:"ai_compute",energyKwh:v,durationHours:y,deadlineHourIndex:40}),b()})}c("bengaluru")}const j=document.querySelector("#app");j&&H(j);
