(() => {
  'use strict';

  const STORAGE_KEY = 'curvv_ev_v1';

  const DEFAULT_DATA = {
    schemaVersion: 1,
    settings: {
      packCapacityKwh: 55,
      acOverheadPct: 10,
      homeBaselineUnits: 90,
      billingResetDay: 1,
      homeRateUnder200: 4.8,
      homeRateOver200: 7.7
    },
    sessions: [
      {
        id: 'sess_001',
        date: '2026-11-30',
        odoKm: 241.1,
        startSoc: 33,
        endSoc: 85,
        chargerType: 'dc_fast',
        chargerLabel: 'Spider EV / Statiq 30 kW DC',
        kwh: 28.448,
        isEstimatedKwh: false,
        durationMin: 70,
        costInr: 570,
        tripWhKm: null,
        notes: 'First charge; 28.9 km return trip to ODO 270 km (76% SoC)',
        syncedToNotebook: true
      },
      {
        id: 'sess_002',
        date: '2026-12-04',
        odoKm: 371.5,
        startSoc: 48,
        endSoc: 100,
        chargerType: 'office_7kw',
        chargerLabel: 'Office 7.2 kW AC',
        kwh: 31.46,
        isEstimatedKwh: true,
        durationMin: 305,
        costInr: 0,
        tripWhKm: 151.0,
        notes: 'First 100% AC calibration; resets 4:1 counter to 0/4',
        syncedToNotebook: true
      }
    ]
  };

  const MANUAL_SECTIONS = [
    {
      title: 'Charging & Unplug Checklist',
      keywords: 'ac dc epb gun unplug cap balancing 4:1 warranty remote',
      items: [
        '<strong>EPB Required:</strong> Engage Electronic Parking Brake (EPB) before initiating AC or DC charging.',
        '<strong>AC Port Cap:</strong> Keep the lower DC dust cap closed while using the Type-2 AC gun.',
        '<strong>Dry Conditions:</strong> Ensure hands, ground, socket, gun, and CCS2 inlet are dry before plugging in.',
        '<strong>Unplug Sequence:</strong> Stop charging, wait <strong>5 seconds</strong>, then press gun unlock / remove gun.',
        '<strong>During Charging:</strong> Avoid toggling Ignition ON/OFF and do not trigger remote AC during charge initiation.',
        '<strong>4:1 Warranty Rule:</strong> Perform <strong>1 full slow AC charge to 100% SoC</strong> after a maximum of 4 consecutive DC / opportunity cycles for cell balancing.'
      ]
    },
    {
      title: 'Emergency Procedures & RSA',
      keywords: 'bonnet manual release stuck gun flap rsa roadside 1800 towing jump start 12v',
      items: [
        '<strong>24×7 Tata Roadside Assistance:</strong> Call <strong>1800 209 8282</strong>.',
        '<strong>Stuck Charging Gun:</strong> Open bonnet → pull the manual charging gun unlock cable near the front-left side → pull out gun.',
        '<strong>Stuck Charging Flap:</strong> Open bonnet → pull the charging flap release loop near the front latch → slide flap left.',
        '<strong>DO NOT Jump Start:</strong> Never jump-start the 12V battery like an ICE car; contact Tata Motors EV Authorised Service.',
        '<strong>Towing & EPB:</strong> EPB must be released during towing (keep IGN ON, or hold EPB release + brake pedal while switching IGN OFF to prevent auto-engage). Never tamper with rear calipers.'
      ]
    },
    {
      title: 'Limp Home & SoC Thresholds',
      keywords: 'limp 25 20 10 5 soc sport lockout recharge warning',
      items: [
        '<strong>≤ 25% SoC:</strong> Sport Mode is locked out (vehicle shifts automatically to Drive mode).',
        '<strong>~20 km DTE:</strong> Instrument cluster displays <strong>RECHARGE</strong> warning.',
        '<strong>≤ 10% SoC (Limp Home Mode):</strong> Top speed capped at ~50 km/h, reduced acceleration, and cabin AC cooling disabled to preserve range.',
        '<strong>≤ 5% SoC:</strong> First bar in SoC gauge blinks — do not continue driving; arrange charging immediately.'
      ]
    },
    {
      title: 'Efficiency, Speed & Regen Guide',
      keywords: 'regen level speed highway city ac econ range shade night',
      items: [
        '<strong>Optimal Speed Bands:</strong> <strong>40–60 km/h</strong> for best city range; <strong>60–80 km/h</strong> recommended on highways (high speed drops range sharply).',
        '<strong>Regen Levels:</strong> L0–L1 for open highways, L1–L2 for normal city traffic, L2–L3 for heavy stop-and-go traffic.',
        '<strong>Cabin AC:</strong> Set to <strong>24–26°C in AUTO + Econ mode</strong> with recirculation ON.',
        '<strong>Thermal Care:</strong> Park in shade when possible and prefer cooler overnight AC charging to extend LFP battery life.'
      ]
    },
    {
      title: 'Empowered X 55 Specs & V2X',
      keywords: 'specs 55 kwh lfp 345.6 tyre 215/55 r18 ground clearance v2l v2v v2x 30%',
      items: [
        '<strong>Battery & Motor:</strong> 55 kWh LFP liquid-cooled IP67 (345.6 V nominal), 123 kW (167 PS), 215 Nm, 160 km/h top speed.',
        '<strong>Tyres & Clearance:</strong> <strong>215/55 R18 95H</strong> alloys (Spare: 215/65 R16 steel). Ground clearance: 186 mm unladen / <strong>162 mm laden</strong>.',
        '<strong>V2L / V2V Limits:</strong> Do not start V2X if source SoC ≤ <strong>30%</strong>; keep EPB engaged; never use in rain; wait <strong>5 seconds</strong> between pressing V2X switch and fascia unlock switch.'
      ]
    },
    {
      title: 'Cleaning, Wash & Sensor Care',
      keywords: 'wash pressure water camera 360 adas radar watchman wipe cloth',
      items: [
        '<strong>No High-Pressure Jets (>0.5 bar):</strong> Never aim pressure washers at motor compartment, under-floor HV battery, or CCS2 charging port.',
        '<strong>360° Cameras:</strong> Clean lenses only with <strong>plain water and a soft cloth</strong> — never use wax, glass cleaner, or solvents.',
        '<strong>ADAS & Interior:</strong> Keep front/rear bumper radar zones clean; wipe steering/fascia switches with a dry soft cloth only.'
      ]
    }
  ];

  function cloneDefaults() {
    return JSON.parse(JSON.stringify(DEFAULT_DATA));
  }

  let state = loadState();
  let formChargerType = 'home_3kw';
  let formIsEstimated = true;
  let calcCharger = 'home_3kw';
  let rangeProfile = 'logged';
  let amtKind = 'ac';

  // --- Storage ---
  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.sessions) && parsed.settings) {
          return parsed;
        }
      }
    } catch (e) {
      console.error('State load error:', e);
    }
    const fresh = cloneDefaults();
    // Write directly: `state` is still in its temporal dead zone here,
    // so calling saveState() (which assigns `state`) would throw.
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
    } catch (e) {
      console.error('State save error:', e);
    }
    return fresh;
  }

  function saveState(next = state) {
    state = next;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      console.error('State save error:', e);
      showToast('Could not save — storage unavailable');
    }
  }

  // --- Helpers ---
  // YYYY-MM-DD in the phone's local time zone. toISOString() is UTC, which in
  // IST gives yesterday's date before 05:30 and shifts billing-cycle starts.
  function localDateStr(d = new Date()) {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function esc(v) {
    return String(v ?? '').replace(/[&<>"']/g, (c) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[c]));
  }

  function sortedSessionsAsc() {
    return [...state.sessions].sort((a, b) => {
      if (a.date !== b.date) return a.date.localeCompare(b.date);
      return (a.odoKm || 0) - (b.odoKm || 0);
    });
  }

  function chargerTypeLabel(type) {
    if (type === 'home_3kw') return 'Home 3.3 kW AC';
    if (type === 'office_7kw') return 'Office 7.2 kW AC';
    return 'Public DC Fast';
  }

  function chargerTagClass(type) {
    if (type === 'home_3kw') return 'tag-cyan';
    if (type === 'office_7kw') return 'tag-emerald';
    return 'tag-amber';
  }

  function formatDuration(mins) {
    if (!mins || mins <= 0) return '—';
    const h = Math.floor(mins / 60);
    const m = Math.round(mins % 60);
    if (h === 0) return `${m}m`;
    return m === 0 ? `${h}h` : `${h}h ${m}m`;
  }

  function showToast(msg) {
    const el = document.getElementById('toast');
    el.textContent = msg;
    el.classList.remove('hidden');
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => el.classList.add('hidden'), 2600);
  }

  // --- Core Metrics Calculations ---
  function computeMetrics() {
    const asc = sortedSessionsAsc();
    let consecutiveNonFullAc = 0;
    let lastResetDate = null;

    asc.forEach((s) => {
      const isAc = s.chargerType === 'home_3kw' || s.chargerType === 'office_7kw';
      if (isAc && Number(s.endSoc) >= 100) {
        consecutiveNonFullAc = 0;
        lastResetDate = s.date;
      } else {
        consecutiveNonFullAc += 1;
      }
    });

    // Current billing cycle start date
    const now = new Date();
    const resetDay = Math.min(28, Math.max(1, Number(state.settings.billingResetDay) || 1));
    let cycleStart = new Date(now.getFullYear(), now.getMonth(), resetDay);
    if (now.getDate() < resetDay) {
      cycleStart = new Date(now.getFullYear(), now.getMonth() - 1, resetDay);
    }
    const cycleStartStr = localDateStr(cycleStart);
    const cycleLabel = cycleStart.toLocaleString('en-IN', { month: 'short', year: '2-digit' });

    const homeEvUnitsThisCycle = asc
      .filter((s) => s.chargerType === 'home_3kw' && s.date >= cycleStartStr)
      .reduce((sum, s) => sum + (Number(s.kwh) || 0), 0);

    const totalKwh = asc.reduce((sum, s) => sum + (Number(s.kwh) || 0), 0);
    const totalSpend = asc.reduce((sum, s) => sum + (Number(s.costInr) || 0), 0);
    const blendedTariff = totalKwh > 0 ? totalSpend / totalKwh : 0;

    // Efficiency & Running Cost
    let latestWhKm = null;
    let latestKmPerSoc = null;
    let totalIntervalKm = 0;
    let totalIntervalCost = 0;
    const whSamples = [];

    for (let i = 0; i < asc.length; i++) {
      const cur = asc[i];
      if (cur.tripWhKm && cur.tripWhKm > 0) {
        latestWhKm = cur.tripWhKm;
        whSamples.push(cur.tripWhKm);
      }
      if (i > 0) {
        const prev = asc[i - 1];
        const dist = (cur.odoKm || 0) - (prev.odoKm || 0);
        const socUsed = (prev.endSoc || 0) - (cur.startSoc || 0);
        if (dist > 0) {
          totalIntervalKm += dist;
          totalIntervalCost += Number(prev.costInr) || 0;
          if (socUsed > 0) {
            latestKmPerSoc = dist / socUsed;
            if (!cur.tripWhKm) {
              const estWh = ((socUsed / 100) * state.settings.packCapacityKwh * 1000) / dist;
              latestWhKm = estWh;
              whSamples.push(estWh);
            }
          }
        }
      }
    }

    const avgWhKm = whSamples.length
      ? whSamples.reduce((a, b) => a + b, 0) / whSamples.length
      : 155;

    const runningCostPerKm = totalIntervalKm > 0 ? totalIntervalCost / totalIntervalKm : null;
    const latestSession = asc.length ? asc[asc.length - 1] : null;
    const unsyncedCount = asc.filter((s) => !s.syncedToNotebook).length;

    return {
      asc,
      consecutiveNonFullAc,
      lastResetDate,
      homeEvUnitsThisCycle,
      cycleLabel,
      totalKwh,
      totalSpend,
      blendedTariff,
      latestWhKm,
      latestKmPerSoc,
      avgWhKm,
      runningCostPerKm,
      latestSession,
      unsyncedCount
    };
  }

  // --- Rendering ---
  function renderAll() {
    const m = computeMetrics();
    renderCockpit(m);
    renderLogs(m);
    renderTools(m);
    renderHeaderBadges(m);
  }

  function renderHeaderBadges(m) {
    const dot = document.getElementById('header-unsynced-dot');
    dot.classList.toggle('hidden', m.unsyncedCount === 0);
    document.getElementById('sync-unsynced-count').textContent = m.unsyncedCount;
  }

  function renderCockpit(m) {
    // 4:1 Counter
    const cnt = m.consecutiveNonFullAc;
    document.getElementById('warranty-count').textContent = cnt;
    const pill = document.getElementById('warranty-status-pill');
    const segs = document.querySelectorAll('#warranty-segments .segment');
    let stateClass = 'ok';
    let pillText = 'OK';
    if (cnt >= 4) { stateClass = 'danger'; pillText = '100% AC Required'; }
    else if (cnt === 3) { stateClass = 'warn'; pillText = 'Plan 100% AC Soon'; }

    pill.className = `status-pill ${stateClass}`;
    pill.textContent = pillText;

    segs.forEach((seg, idx) => {
      seg.className = 'segment';
      if (idx < Math.min(cnt, 4)) {
        seg.classList.add(stateClass === 'ok' ? 'filled-ok' : stateClass === 'warn' ? 'filled-warn' : 'filled-danger');
      }
    });

    document.getElementById('warranty-meta').textContent = m.lastResetDate
      ? `Last 100% AC reset: ${m.lastResetDate}`
      : 'No 100% AC calibration logged yet';

    // TGSPDCL 200-Unit Cliff
    const base = Number(state.settings.homeBaselineUnits) || 90;
    const evU = m.homeEvUnitsThisCycle;
    const totalU = base + evU;
    const headroom = Math.max(0, 200 - totalU);

    document.getElementById('cliff-total').textContent = totalU.toFixed(totalU % 1 === 0 ? 0 : 1);
    document.getElementById('cliff-base-val').textContent = base;
    document.getElementById('cliff-ev-val').textContent = evU.toFixed(1);
    document.getElementById('cliff-cycle-label').textContent = `Cycle: ${m.cycleLabel}`;
    document.getElementById('cliff-headroom').textContent = totalU > 200
      ? `+${(totalU - 200).toFixed(1)}u over`
      : `${headroom.toFixed(0)}u headroom`;

    const basePct = Math.min(100, (base / 200) * 100);
    const evPct = Math.min(100 - basePct, (evU / 200) * 100);
    document.getElementById('cliff-bar-base').style.width = `${basePct}%`;
    const evBar = document.getElementById('cliff-bar-ev');
    evBar.style.width = `${evPct}%`;

    const cliffPill = document.getElementById('cliff-status-pill');
    const cliffAlert = document.getElementById('cliff-alert');
    evBar.className = 'progress-fill-ev';
    cliffAlert.className = 'cliff-alert hidden';

    if (totalU > 200) {
      evBar.classList.add('danger');
      cliffPill.className = 'status-pill danger';
      cliffPill.textContent = 'LT-I(B)(ii) >200u';
      cliffAlert.className = 'cliff-alert danger';
      cliffAlert.textContent = '200-unit slab cliff crossed. Shift upcoming charges to 7.2 kW Office if possible.';
    } else if (totalU >= 180) {
      evBar.classList.add('warn');
      cliffPill.className = 'status-pill warn';
      cliffPill.textContent = 'Near Cliff';
      cliffAlert.className = 'cliff-alert warn';
      cliffAlert.textContent = 'Approaching 200 units — consider shifting your next charge to 7.2 kW Office.';
    } else {
      cliffPill.className = 'status-pill ok';
      cliffPill.textContent = 'LT-I(B)(i)';
    }

    // 2x2 KPIs
    document.getElementById('kpi-whkm').textContent = m.latestWhKm ? `${m.latestWhKm.toFixed(0)} Wh/km` : '—';
    document.getElementById('kpi-km-soc').textContent = m.latestKmPerSoc
      ? `${m.latestKmPerSoc.toFixed(2)} km / 1% SoC`
      : 'Log 2+ sessions';

    document.getElementById('kpi-tariff').textContent = m.totalKwh > 0 ? `₹${m.blendedTariff.toFixed(2)}/u` : '—';
    document.getElementById('kpi-sessions').textContent = `${m.asc.length} session${m.asc.length === 1 ? '' : 's'}`;

    document.getElementById('kpi-cost-km').textContent = m.runningCostPerKm !== null
      ? `₹${m.runningCostPerKm.toFixed(2)}/km`
      : '—';
    document.getElementById('kpi-odo-span').textContent = m.latestSession
      ? `Latest ODO: ${m.latestSession.odoKm} km`
      : 'Latest ODO: —';

    document.getElementById('kpi-total-kwh').textContent = `${m.totalKwh.toFixed(1)} kWh`;
    document.getElementById('kpi-total-spend').textContent = `₹${Math.round(m.totalSpend).toLocaleString('en-IN')} total`;

    // Last session preview
    const body = document.getElementById('last-session-body');
    if (!m.latestSession) {
      body.innerHTML = '<p class="muted" style="margin:0">No sessions logged yet. Tap + Log to add one.</p>';
    } else {
      const s = m.latestSession;
      body.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
          <div>
            <strong>${esc(s.chargerLabel || chargerTypeLabel(s.chargerType))}</strong>
            <div class="muted" style="font-size:12px">${esc(s.date)} • ODO ${esc(s.odoKm)} km</div>
          </div>
          <div style="text-align:right" class="tabular">
            <strong class="cyan">${s.startSoc}% → ${s.endSoc}%</strong>
            <div class="muted" style="font-size:12px">${Number(s.kwh).toFixed(1)} kWh • ₹${Math.round(s.costInr || 0)}</div>
          </div>
        </div>
      `;
    }
  }

  function renderLogs(m) {
    const title = document.getElementById('logs-sync-title');
    const sub = document.getElementById('logs-sync-sub');
    if (m.unsyncedCount > 0) {
      title.textContent = `${m.unsyncedCount} unsynced session${m.unsyncedCount > 1 ? 's' : ''}`;
      sub.textContent = 'Ready to paste into your Gemini Notebook';
    } else {
      title.textContent = 'All sessions synced';
      sub.textContent = 'Tap Copy MD anytime to export history';
    }

    const list = document.getElementById('logs-list');
    const desc = [...m.asc].reverse();
    if (!desc.length) {
      list.innerHTML = '<div class="card"><p class="muted" style="margin:0">No charging sessions yet.</p></div>';
      return;
    }

    list.innerHTML = desc.map((s) => {
      const idx = m.asc.findIndex((x) => x.id === s.id);
      const prev = idx > 0 ? m.asc[idx - 1] : null;
      const distStr = prev && s.odoKm > prev.odoKm ? `+${(s.odoKm - prev.odoKm).toFixed(1)} km` : 'Baseline';
      return `
        <article class="log-card" data-edit-id="${esc(s.id)}">
          <div class="log-top">
            <span class="log-date">${esc(s.date)} <span class="muted">• ${esc(s.chargerLabel || chargerTypeLabel(s.chargerType))}</span></span>
            <span class="tag ${chargerTagClass(s.chargerType)}">${s.chargerType === 'dc_fast' ? 'DC' : 'AC'}</span>
          </div>
          <div class="log-stats tabular">
            <div>
              <span class="log-stat-label">SoC</span>
              <span class="log-stat-val cyan">${s.startSoc}% → ${s.endSoc}%</span>
            </div>
            <div>
              <span class="log-stat-label">Energy ${s.isEstimatedKwh ? '(est)' : ''}</span>
              <span class="log-stat-val">${Number(s.kwh).toFixed(2)} kWh</span>
            </div>
            <div>
              <span class="log-stat-label">Cost</span>
              <span class="log-stat-val emerald">₹${Math.round(s.costInr || 0)}</span>
            </div>
          </div>
          <div class="log-foot tabular">
            <span>ODO ${s.odoKm} km (${distStr}) • ${formatDuration(s.durationMin)}</span>
            <span>${s.syncedToNotebook ? '✓ Synced' : '● Unsynced'}</span>
          </div>
        </article>
      `;
    }).join('');
  }

  // --- Tools Calculations ---
  function renderTools(m) {
    document.getElementById('logged-avg-wh').textContent = `${Math.round(m.avgWhKm)} Wh/km`;
    updateChargeCalculator(m);
    updateRechargeCalculator(m);
    updateRangeEstimator(m);
  }

  function updateChargeCalculator(m = computeMetrics()) {
    let start = Number(document.getElementById('calc-start-soc').value);
    let target = Number(document.getElementById('calc-target-soc').value);
    if (target <= start) {
      target = Math.min(100, start + 5);
      document.getElementById('calc-target-soc').value = target;
    }
    document.getElementById('calc-start-val').textContent = `${start}%`;
    document.getElementById('calc-target-val').textContent = `${target}%`;

    const pack = Number(state.settings.packCapacityKwh) || 55;
    const overhead = (Number(state.settings.acOverheadPct) || 10) / 100;
    const deltaSoc = Math.max(0, target - start);
    const battKwh = (deltaSoc / 100) * pack;

    let netPowerKw = 2.8;
    let isAc = true;
    let wallKwh = battKwh * (1 + overhead);
    let rate = 0;
    let rateNote = '';

    const cycleTotal = (Number(state.settings.homeBaselineUnits) || 90) + m.homeEvUnitsThisCycle;

    if (calcCharger === 'home_3kw') {
      netPowerKw = 2.8;
      rate = (cycleTotal + wallKwh) > 200 ? Number(state.settings.homeRateOver200) : Number(state.settings.homeRateUnder200);
      rateNote = `@ ₹${rate.toFixed(2)}/u`;
    } else if (calcCharger === 'office_7kw') {
      netPowerKw = 6.5;
      rate = 0;
      rateNote = 'Free office AC';
    } else if (calcCharger === 'dc_30kw') {
      netPowerKw = 28;
      isAc = false;
      wallKwh = battKwh * 1.05;
      rate = 18;
      rateNote = 'Est. ₹18/u DC';
    } else {
      netPowerKw = 55;
      isAc = false;
      wallKwh = battKwh * 1.05;
      rate = 20;
      rateNote = 'Est. ₹20/u DC';
    }

    let mins = (battKwh / netPowerKw) * 60;
    let balNote = 'Continuous rate';
    if (isAc && target === 100) {
      mins += 25;
      balNote = 'Incl. ~25m cell balancing';
    } else if (!isAc && target > 85) {
      mins += 15;
      balNote = 'Incl. >85% DC taper';
    }

    const finish = new Date(Date.now() + mins * 60000);
    const now = new Date();
    const isTomorrow = finish.getDate() !== now.getDate();
    const finishStr = finish.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true });

    document.getElementById('calc-duration').textContent = formatDuration(mins);
    document.getElementById('calc-balance-note').textContent = balNote;
    document.getElementById('calc-finish-time').textContent = finishStr;
    document.getElementById('calc-finish-day').textContent = isTomorrow ? 'Tomorrow' : 'Today';
    document.getElementById('calc-wall-kwh').textContent = `${wallKwh.toFixed(1)} kWh`;
    document.getElementById('calc-batt-kwh').textContent = `${battKwh.toFixed(1)} kWh to pack`;
    document.getElementById('calc-est-cost').textContent = `₹${Math.round(wallKwh * rate).toLocaleString('en-IN')}`;
    document.getElementById('calc-rate-note').textContent = rateNote;
  }

  // --- Recharge by Amount ---
  // Saved in state.rechargeTool (not state.settings, which Settings replaces).
  // Call only on init, restore and reset so it never overwrites typing.
  function syncRechargeInputs() {
    const saved = state.rechargeTool || {};
    const pick = (v, fallback) => (Number.isFinite(v) && v > 0 ? v : fallback);
    setRechargeKind(saved.kind === 'dc' ? 'dc' : 'ac');
    document.getElementById('amt-rupees').value = pick(saved.amount, 500);
    document.getElementById('amt-rate').value = pick(saved.rate, 18);
    document.getElementById('amt-gst').checked = saved.gst === true;
  }

  function setRechargeKind(kind) {
    amtKind = kind;
    document.querySelectorAll('#amt-charger-pills .pill').forEach((x) => x.classList.toggle('active', x.dataset.kind === kind));
  }

  function saveRechargeInputs() {
    state.rechargeTool = {
      kind: amtKind,
      amount: Number(document.getElementById('amt-rupees').value),
      rate: Number(document.getElementById('amt-rate').value),
      gst: document.getElementById('amt-gst').checked
    };
    saveState();
  }

  function updateRechargeCalculator(m = computeMetrics()) {
    const set = (id, text) => { document.getElementById(id).textContent = text; };
    const rupees = (v) => `₹${Math.round(v).toLocaleString('en-IN')}`;
    const pct = (v) => `${Number(v.toFixed(1))}%`;

    const start = Number(document.getElementById('amt-start-soc').value);
    const amount = Number(document.getElementById('amt-rupees').value);
    const rate = Number(document.getElementById('amt-rate').value);
    const gst = document.getElementById('amt-gst').checked;
    set('amt-start-val', `${start}%`);

    const isAc = amtKind === 'ac';
    const rawOverhead = state.settings.acOverheadPct;
    const overheadPct = rawOverhead != null && rawOverhead !== '' && Number.isFinite(Number(rawOverhead)) ? Number(rawOverhead) : 10;
    const lossFactor = isAc ? 1 + overheadPct / 100 : 1.05;
    const pack = Number(state.settings.packCapacityKwh) || 55;
    const effRate = rate * (gst ? 1.18 : 1);
    const fullCost = ((100 - start) / 100) * pack * lossFactor * effRate;
    const message = document.getElementById('amt-message');

    if (!(amount > 0 && rate > 0 && Number.isFinite(amount) && Number.isFinite(fullCost))) {
      ['amt-soc-added', 'amt-units', 'amt-km', 'amt-duration'].forEach((id) => set(id, '—'));
      ['amt-soc-final', 'amt-batt-kwh', 'amt-km-note', 'amt-duration-note'].forEach((id) => set(id, ''));
      message.textContent = 'Enter an amount and a price per unit above zero.';
      message.classList.add('warn');
      return;
    }

    let units = amount / effRate;
    let battKwh = units / lossFactor;
    let addedPct = (battKwh / pack) * 100;
    const capped = start + addedPct > 100;
    if (capped) {
      addedPct = 100 - start;
      battKwh = (addedPct / 100) * pack;
      units = battKwh * lossFactor;
    }

    const finalPct = start + addedPct;
    // Same power, balancing and taper allowances as the Charge Planner
    let mins = (battKwh / (isAc ? 2.8 : 28)) * 60;
    let durationNote = isAc ? 'at 3.3 kW AC' : 'at 30 kW DC';
    if (addedPct > 0 && isAc && finalPct >= 99.95) {
      mins += 25;
      durationNote += ', incl. ~25m balancing';
    } else if (addedPct > 0 && !isAc && finalPct >= 85.05) {
      mins += 15;
      durationNote += ', incl. >85% taper';
    }
    mins = Math.round(mins);

    set('amt-soc-added', `+${addedPct.toFixed(1)}%`);
    set('amt-soc-final', `${start}% → ${pct(finalPct)}`);
    set('amt-units', `${units.toFixed(1)} kWh`);
    set('amt-batt-kwh', `${battKwh.toFixed(1)} kWh to pack`);
    set('amt-km', `+${Math.round((battKwh * 1000) / m.avgWhKm)} km`);
    set('amt-km-note', `at ${Math.round(m.avgWhKm)} Wh/km`);
    set('amt-duration', formatDuration(mins));
    set('amt-duration-note', durationNote);

    let text;
    if (start >= 100) {
      text = 'Battery is already full.';
    } else if (capped) {
      const used = units * effRate;
      text = `Battery fills up, using only about ${rupees(used)}, with ${rupees(amount - used)} left over.`;
    } else {
      text = `Full charge to 100% needs about ${rupees(fullCost)}.`;
    }
    text += ` Running cost about ₹${((effRate * lossFactor * m.avgWhKm) / 1000).toFixed(2)}/km.`;
    if (gst) text += ` Rate incl. GST: ₹${effRate.toFixed(2)}/u.`;
    message.textContent = text;
    message.classList.toggle('warn', capped || start >= 100);
  }

  function updateRangeEstimator(m = computeMetrics()) {
    const soc = Number(document.getElementById('range-soc').value);
    document.getElementById('range-soc-val').textContent = `${soc}%`;

    let whPerKm = m.avgWhKm;
    if (rangeProfile === 'eco') whPerKm = 135;
    else if (rangeProfile === 'highway') whPerKm = 170;

    const packWh = (Number(state.settings.packCapacityKwh) || 55) * 1000;
    const kmTo = (floorSoc) => {
      const usablePct = Math.max(0, soc - floorSoc);
      return Math.round(((usablePct / 100) * packWh) / whPerKm);
    };

    document.getElementById('range-to-25').textContent = `${kmTo(25)} km`;
    document.getElementById('range-to-20').textContent = `${kmTo(20)} km`;
    document.getElementById('range-to-10').textContent = `${kmTo(10)} km`;
    document.getElementById('range-to-0').textContent = `${kmTo(0)} km`;
  }

  // --- Manual Pocket Reference ---
  function renderManual(query = '') {
    const q = query.trim().toLowerCase();
    const list = document.getElementById('manual-list');
    const filtered = MANUAL_SECTIONS.filter((sec) => {
      if (!q) return true;
      return sec.title.toLowerCase().includes(q)
        || sec.keywords.includes(q)
        || sec.items.some((i) => i.toLowerCase().includes(q));
    });

    if (!filtered.length) {
      list.innerHTML = '<div class="card"><p class="muted" style="margin:0">No matching manual entries.</p></div>';
      return;
    }

    list.innerHTML = filtered.map((sec, i) => `
      <details class="accordion-item" ${q || i === 0 ? 'open' : ''}>
        <summary>${sec.title}</summary>
        <div class="accordion-body">
          <ul>${sec.items.map((item) => `<li>${item}</li>`).join('')}</ul>
        </div>
      </details>
    `).join('');
  }

  // --- Charge Logger Modal ---
  function openLogger(editId = null) {
    const form = document.getElementById('charge-form');
    form.reset();
    const m = computeMetrics();
    const delBtn = document.getElementById('btn-delete-session');

    if (editId) {
      const s = state.sessions.find((x) => x.id === editId);
      if (!s) return;
      document.getElementById('logger-title').textContent = 'Edit Charge Session';
      document.getElementById('form-id').value = s.id;
      setFormChargerType(s.chargerType, false);
      document.getElementById('form-date').value = s.date;
      document.getElementById('form-odo').value = s.odoKm;
      document.getElementById('form-start-soc').value = s.startSoc;
      document.getElementById('form-end-soc').value = s.endSoc;
      document.getElementById('form-kwh').value = s.kwh;
      document.getElementById('form-cost').value = s.costInr;
      document.getElementById('form-duration').value = s.durationMin || '';
      document.getElementById('form-trip-wh').value = s.tripWhKm || '';
      document.getElementById('form-label').value = s.chargerLabel || '';
      document.getElementById('form-notes').value = s.notes || '';
      formIsEstimated = !!s.isEstimatedKwh;
      updateEstBadge();
      delBtn.classList.remove('hidden');
    } else {
      document.getElementById('logger-title').textContent = 'Log Charge Session';
      document.getElementById('form-id').value = '';
      document.getElementById('form-date').value = localDateStr();
      document.getElementById('form-odo').placeholder = m.latestSession ? `Prev: ${m.latestSession.odoKm} km` : 'e.g. 520.0';
      document.getElementById('form-end-soc').value = 100;
      setFormChargerType('home_3kw', true);
      delBtn.classList.add('hidden');
    }

    updateRulePreview();
    document.getElementById('modal-logger').classList.remove('hidden');
  }

  function setFormChargerType(type, autoRecalc = true) {
    formChargerType = type;
    document.querySelectorAll('#form-charger-pills .pill').forEach((p) => {
      p.classList.toggle('active', p.dataset.type === type);
    });
    if (autoRecalc) {
      formIsEstimated = type !== 'dc_fast';
      updateEstBadge();
      recalcFormAutoFields();
    }
    updateRulePreview();
  }

  function updateEstBadge() {
    const badge = document.getElementById('form-kwh-est-badge');
    badge.textContent = formIsEstimated ? 'Auto Est.' : 'Manual';
    badge.classList.toggle('manual', !formIsEstimated);
  }

  function recalcFormAutoFields() {
    const start = Number(document.getElementById('form-start-soc').value);
    const end = Number(document.getElementById('form-end-soc').value);
    if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) return;

    const pack = Number(state.settings.packCapacityKwh) || 55;
    const overhead = (Number(state.settings.acOverheadPct) || 10) / 100;
    const battKwh = ((end - start) / 100) * pack;
    const wallKwh = formChargerType === 'dc_fast' ? battKwh * 1.05 : battKwh * (1 + overhead);

    if (formIsEstimated) {
      document.getElementById('form-kwh').value = wallKwh.toFixed(2);
    }

    const durEl = document.getElementById('form-duration');
    if (!durEl.dataset.userEdited) {
      const pwr = formChargerType === 'home_3kw' ? 2.8 : formChargerType === 'office_7kw' ? 6.5 : 28;
      let mins = (battKwh / pwr) * 60;
      if (formChargerType !== 'dc_fast' && end === 100) mins += 25;
      durEl.value = Math.round(mins);
    }

    const costEl = document.getElementById('form-cost');
    if (!costEl.dataset.userEdited) {
      if (formChargerType === 'office_7kw') {
        costEl.value = 0;
      } else if (formChargerType === 'home_3kw') {
        const m = computeMetrics();
        const cycleTotal = (Number(state.settings.homeBaselineUnits) || 90) + m.homeEvUnitsThisCycle;
        const rate = (cycleTotal + wallKwh) > 200 ? state.settings.homeRateOver200 : state.settings.homeRateUnder200;
        costEl.value = Math.round(wallKwh * rate);
      } else {
        costEl.value = '';
      }
    }
  }

  function updateRulePreview() {
    const end = Number(document.getElementById('form-end-soc').value) || 0;
    const box = document.getElementById('form-rule-preview');
    const isAc = formChargerType === 'home_3kw' || formChargerType === 'office_7kw';
    if (isAc && end >= 100) {
      box.className = 'rule-preview';
      box.textContent = '100% AC charge — resets 4:1 warranty counter to 0 / 4';
    } else {
      box.className = 'rule-preview warn';
      box.textContent = formChargerType === 'dc_fast'
        ? 'DC Fast charge — increments 4:1 counter by +1'
        : 'Partial AC charge (<100%) — increments 4:1 counter by +1';
    }
  }

  // --- Sync & Backup ---
  function buildMarkdownExport(onlyUnsynced) {
    const m = computeMetrics();
    const list = onlyUnsynced ? m.asc.filter((s) => !s.syncedToNotebook) : m.asc;
    if (!list.length) return null;

    const rows = list.map((s) => {
      const idx = m.asc.findIndex((x) => x.id === s.id);
      const prev = idx > 0 ? m.asc[idx - 1] : null;
      const dist = prev && s.odoKm > prev.odoKm ? `${(s.odoKm - prev.odoKm).toFixed(1)} km` : '—';
      const kwhStr = `${Number(s.kwh).toFixed(2)} kWh${s.isEstimatedKwh ? ' (est.)' : ''}`;
      const tripStr = s.tripWhKm ? `${s.tripWhKm} Wh/km` : '—';
      return `| ${s.date} | ${s.chargerLabel || chargerTypeLabel(s.chargerType)} | ${s.startSoc}% → ${s.endSoc}% | ${kwhStr} | ${formatDuration(s.durationMin)} | ₹${Math.round(s.costInr || 0)} | ${s.odoKm} km | ${dist} | ${tripStr} | ${s.notes || '—'} |`;
    }).join('\n');

    const base = Number(state.settings.homeBaselineUnits) || 90;
    const cycleTotal = base + m.homeEvUnitsThisCycle;

    return [
      `### Curvv.ev Charging Log Sync (${localDateStr()})`,
      `Please update my **Charging Log: Curvv.ev Empowered X 55** note with these sessions:`,
      ``,
      `| Date | Charger | SoC | Energy | Duration | Cost | ODO | Interval | Trip Wh/km | Notes |`,
      `| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |`,
      rows,
      ``,
      `**App Status Snapshot:**`,
      `- **4:1 Warranty Counter:** ${m.consecutiveNonFullAc} / 4 (Last 100% AC reset: ${m.lastResetDate || 'None'})`,
      `- **TGSPDCL Cycle (${m.cycleLabel}):** ${base} base + ${m.homeEvUnitsThisCycle.toFixed(1)} EV = **${cycleTotal.toFixed(1)} / 200 units**`,
      `- **Cumulative Totals:** ${m.asc.length} sessions | ${m.totalKwh.toFixed(2)} kWh | ₹${Math.round(m.totalSpend)} (₹${m.blendedTariff.toFixed(2)}/kWh blended)`
    ].join('\n');
  }

  async function copyMarkdown(onlyUnsynced) {
    const md = buildMarkdownExport(onlyUnsynced);
    if (!md) {
      showToast('No unsynced sessions to copy');
      return;
    }
    try {
      await navigator.clipboard.writeText(md);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = md;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
    }

    if (document.getElementById('chk-mark-synced').checked) {
      state.sessions.forEach((s) => { s.syncedToNotebook = true; });
      saveState();
      renderAll();
    }
    showToast('Copied Markdown for Gemini!');
  }

  function downloadJsonBackup() {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `curvv-ev-backup-${localDateStr()}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
    showToast('JSON backup downloaded');
  }

  // --- Event Wiring ---
  function wireEvents() {
    // Bottom tabs
    document.querySelectorAll('.tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const target = btn.dataset.tab;
        document.querySelectorAll('.tab-btn').forEach((b) => b.classList.toggle('active', b === btn));
        document.querySelectorAll('.tab-panel').forEach((p) => p.classList.toggle('active', p.id === `tab-${target}`));
      });
    });

    document.getElementById('btn-view-all-logs').addEventListener('click', () => {
      document.querySelector('.tab-btn[data-tab="logs"]').click();
    });

    // Modals open/close
    document.getElementById('btn-open-logger').addEventListener('click', () => openLogger(null));
    document.getElementById('btn-open-sync').addEventListener('click', () => {
      renderHeaderBadges(computeMetrics());
      document.getElementById('modal-sync').classList.remove('hidden');
    });
    document.getElementById('btn-open-settings').addEventListener('click', () => {
      document.getElementById('set-baseline').value = state.settings.homeBaselineUnits;
      document.getElementById('set-reset-day').value = state.settings.billingResetDay;
      document.getElementById('set-overhead').value = state.settings.acOverheadPct;
      document.getElementById('set-pack').value = state.settings.packCapacityKwh;
      document.getElementById('set-rate-under').value = state.settings.homeRateUnder200;
      document.getElementById('set-rate-over').value = state.settings.homeRateOver200;
      document.getElementById('modal-settings').classList.remove('hidden');
    });

    document.querySelectorAll('[data-close]').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.getElementById(btn.dataset.close).classList.add('hidden');
      });
    });

    document.querySelectorAll('.modal-backdrop').forEach((bd) => {
      bd.addEventListener('click', (e) => {
        if (e.target === bd) bd.classList.add('hidden');
      });
    });

    // Logger form interactions
    document.querySelectorAll('#form-charger-pills .pill').forEach((p) => {
      p.addEventListener('click', () => {
        delete document.getElementById('form-cost').dataset.userEdited;
        delete document.getElementById('form-duration').dataset.userEdited;
        setFormChargerType(p.dataset.type, true);
      });
    });

    ['form-start-soc', 'form-end-soc'].forEach((id) => {
      document.getElementById(id).addEventListener('input', () => {
        recalcFormAutoFields();
        updateRulePreview();
      });
    });

    document.getElementById('form-kwh').addEventListener('input', () => {
      formIsEstimated = false;
      updateEstBadge();
    });

    document.getElementById('form-kwh-est-badge').addEventListener('click', () => {
      formIsEstimated = !formIsEstimated;
      updateEstBadge();
      if (formIsEstimated) recalcFormAutoFields();
    });

    document.getElementById('form-cost').addEventListener('input', (e) => {
      e.target.dataset.userEdited = '1';
    });
    document.getElementById('form-duration').addEventListener('input', (e) => {
      e.target.dataset.userEdited = '1';
    });

    document.getElementById('charge-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const editId = document.getElementById('form-id').value;
      const startSoc = Number(document.getElementById('form-start-soc').value);
      const endSoc = Number(document.getElementById('form-end-soc').value);
      if (endSoc <= startSoc) {
        showToast('End SoC must be greater than Start SoC');
        return;
      }

      const existing = editId ? state.sessions.find((x) => x.id === editId) : null;
      const entry = {
        id: editId || `sess_${Date.now()}`,
        date: document.getElementById('form-date').value,
        odoKm: Number(document.getElementById('form-odo').value),
        startSoc,
        endSoc,
        chargerType: formChargerType,
        chargerLabel: document.getElementById('form-label').value.trim() || chargerTypeLabel(formChargerType),
        kwh: Number(document.getElementById('form-kwh').value),
        isEstimatedKwh: formIsEstimated,
        durationMin: Number(document.getElementById('form-duration').value) || null,
        costInr: Number(document.getElementById('form-cost').value) || 0,
        tripWhKm: document.getElementById('form-trip-wh').value ? Number(document.getElementById('form-trip-wh').value) : null,
        notes: document.getElementById('form-notes').value.trim(),
        syncedToNotebook: existing ? existing.syncedToNotebook : false
      };

      if (editId) {
        state.sessions = state.sessions.map((s) => (s.id === editId ? entry : s));
      } else {
        state.sessions.push(entry);
      }

      delete document.getElementById('form-cost').dataset.userEdited;
      delete document.getElementById('form-duration').dataset.userEdited;
      saveState();
      renderAll();
      document.getElementById('modal-logger').classList.add('hidden');
      showToast(editId ? 'Session updated' : 'Charge session logged');
    });

    document.getElementById('btn-delete-session').addEventListener('click', () => {
      const editId = document.getElementById('form-id').value;
      if (!editId) return;
      if (confirm('Delete this charging session?')) {
        state.sessions = state.sessions.filter((s) => s.id !== editId);
        saveState();
        renderAll();
        document.getElementById('modal-logger').classList.add('hidden');
        showToast('Session deleted');
      }
    });

    // Click log card to edit
    document.getElementById('logs-list').addEventListener('click', (e) => {
      const card = e.target.closest('[data-edit-id]');
      if (card) openLogger(card.dataset.editId);
    });

    // Tools events
    document.querySelectorAll('#calc-charger-pills .pill').forEach((p) => {
      p.addEventListener('click', () => {
        calcCharger = p.dataset.charger;
        document.querySelectorAll('#calc-charger-pills .pill').forEach((x) => x.classList.toggle('active', x === p));
        updateChargeCalculator();
      });
    });

    document.getElementById('calc-start-soc').addEventListener('input', () => updateChargeCalculator());
    document.getElementById('calc-target-soc').addEventListener('input', () => updateChargeCalculator());
    document.querySelectorAll('.mini-pill[data-target]').forEach((b) => {
      b.addEventListener('click', () => {
        document.getElementById('calc-target-soc').value = b.dataset.target;
        updateChargeCalculator();
      });
    });

    document.querySelectorAll('#amt-charger-pills .pill').forEach((p) => {
      p.addEventListener('click', () => {
        setRechargeKind(p.dataset.kind);
        saveRechargeInputs();
        updateRechargeCalculator();
      });
    });
    document.querySelectorAll('.mini-pill[data-amount]').forEach((b) => {
      b.addEventListener('click', () => {
        document.getElementById('amt-rupees').value = b.dataset.amount;
        saveRechargeInputs();
        updateRechargeCalculator();
      });
    });
    ['amt-rupees', 'amt-rate', 'amt-gst'].forEach((id) => {
      const el = document.getElementById(id);
      el.addEventListener('input', () => updateRechargeCalculator());
      el.addEventListener('change', () => {
        saveRechargeInputs();
        updateRechargeCalculator();
      });
    });
    document.getElementById('amt-start-soc').addEventListener('input', () => updateRechargeCalculator());

    document.getElementById('range-soc').addEventListener('input', () => updateRangeEstimator());
    document.querySelectorAll('#range-profile-pills .pill').forEach((p) => {
      p.addEventListener('click', () => {
        rangeProfile = p.dataset.profile;
        document.querySelectorAll('#range-profile-pills .pill').forEach((x) => x.classList.toggle('active', x === p));
        updateRangeEstimator();
      });
    });

    // Manual search
    document.getElementById('manual-search').addEventListener('input', (e) => renderManual(e.target.value));

    // Sync & Backup
    document.getElementById('btn-quick-copy-md').addEventListener('click', () => {
      const m = computeMetrics();
      copyMarkdown(m.unsyncedCount > 0);
    });
    document.getElementById('btn-copy-unsynced').addEventListener('click', () => copyMarkdown(true));
    document.getElementById('btn-copy-all').addEventListener('click', () => copyMarkdown(false));
    document.getElementById('btn-download-json').addEventListener('click', downloadJsonBackup);

    document.getElementById('input-restore-json').addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(reader.result);
          if (!parsed || !Array.isArray(parsed.sessions) || !parsed.settings) {
            throw new Error('Invalid format');
          }
          if (confirm(`Restore ${parsed.sessions.length} sessions? This replaces current local data.`)) {
            saveState(parsed);
            syncRechargeInputs();
            renderAll();
            document.getElementById('modal-sync').classList.add('hidden');
            showToast('Backup restored!');
          }
        } catch {
          showToast('Invalid JSON backup file');
        }
      };
      reader.readAsText(file);
      e.target.value = '';
    });

    // Settings
    document.getElementById('settings-form').addEventListener('submit', (e) => {
      e.preventDefault();
      state.settings = {
        homeBaselineUnits: Number(document.getElementById('set-baseline').value),
        billingResetDay: Number(document.getElementById('set-reset-day').value),
        acOverheadPct: Number(document.getElementById('set-overhead').value),
        packCapacityKwh: Number(document.getElementById('set-pack').value),
        homeRateUnder200: Number(document.getElementById('set-rate-under').value),
        homeRateOver200: Number(document.getElementById('set-rate-over').value)
      };
      saveState();
      renderAll();
      document.getElementById('modal-settings').classList.add('hidden');
      showToast('Settings saved');
    });

    document.getElementById('btn-reset-data').addEventListener('click', () => {
      if (confirm('Reset all logs and settings back to the 2 pre-seeded sessions?')) {
        saveState(cloneDefaults());
        syncRechargeInputs();
        renderAll();
        document.getElementById('modal-settings').classList.add('hidden');
        showToast('Reset to pre-seeded data');
      }
    });

    // Online / Offline indicator
    const updateNet = () => {
      document.getElementById('offline-dot').classList.toggle('offline', !navigator.onLine);
    };
    window.addEventListener('online', updateNet);
    window.addEventListener('offline', updateNet);
    updateNet();
  }

  // --- Register Service Worker ---
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch((err) => {
        console.warn('SW registration failed:', err);
      });
    });
  }

  // --- Init ---
  wireEvents();
  try {
    renderManual('');
    syncRechargeInputs();
    renderAll();
  } catch (e) {
    console.error('Render error:', e);
    showToast('Display error — try Settings → Reset if this persists');
  }
})();
