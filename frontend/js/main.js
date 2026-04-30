// Configuration
const API_URL = 'http://localhost:5000/data';
const REFRESH_INTERVAL = 3000; // 3 seconds

// Chart Instances
let rawSensorChart, engFeaturesChart, efficiencyChart, waterChart;
let scatterDDP, scatterSatVP, scatterVP, scatterAH;

// Initialize Dashboard
document.addEventListener('DOMContentLoaded', () => {
    initCharts();
    fetchData();
    setInterval(fetchData, REFRESH_INTERVAL);

    // Tab Navigation Logic
    const navBtns = document.querySelectorAll('.nav-btn');
    const pages = document.querySelectorAll('.page');

    navBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            navBtns.forEach(b => b.classList.remove('active'));
            pages.forEach(p => p.classList.remove('active'));
            btn.classList.add('active');
            const targetId = btn.getAttribute('data-target');
            document.getElementById(targetId).classList.add('active');
            if (targetId === 'graphs-page') {
                [rawSensorChart, engFeaturesChart, efficiencyChart, waterChart,
                 scatterDDP, scatterSatVP, scatterVP, scatterAH].forEach(c => c && c.resize());
            }
        });
    });
});

// Chart.js Default styling for dark theme
Chart.defaults.color = '#94a3b8';
Chart.defaults.borderColor = 'rgba(255, 255, 255, 0.1)';
Chart.defaults.font.family = "'Inter', sans-serif";

// ─── Instrument Updaters ──────────────────────────────────────────────────────

/**
 * Animate a mercury thermometer.
 * tubeTop=10, tubeBottom=170, tubeHeight=160 (matches SVG layout)
 */
function updateThermometer(fillId, textId, value, min, max) {
    const el = document.getElementById(fillId);
    const txtEl = document.getElementById(textId);
    if (!el) return;
    const pct = Math.min(1, Math.max(0, (value - min) / (max - min)));
    const tubeTop = 10, tubeBottom = 170, tubeHeight = 160;
    const fillHeight = Math.max(4, pct * tubeHeight);
    const fillY = tubeBottom - fillHeight;
    el.setAttribute('y', fillY);
    el.setAttribute('height', fillHeight + 15); // +15 overlaps bulb
    if (txtEl) txtEl.textContent = value.toFixed(1);
}

/**
 * Animate a semicircular arc gauge (180° sweep).
 * Arc total length ≈ 204 (π × r=65).
 * Needle rotates from -90° (left, 0%) to +90° (right, 100%).
 */
function updateArcGauge(arcId, needleId, textId, value, min, max) {
    const arcEl = document.getElementById(arcId);
    const needleEl = document.getElementById(needleId);
    const txtEl = document.getElementById(textId);
    if (!arcEl || !needleEl) return;
    const pct = Math.min(1, Math.max(0, (value - min) / (max - min)));
    const arcLen = 204;
    arcEl.setAttribute('stroke-dashoffset', arcLen * (1 - pct));
    const angle = -90 + pct * 180;
    needleEl.setAttribute('transform', `rotate(${angle} 80 95)`);
    if (txtEl) txtEl.textContent = value.toFixed(textId.includes('satvp') || textId.includes('vp') ? 2 : 1);
}

/**
 * Animate a vertical liquid tank (fills from bottom).
 * Tank: y=10, height=130 → top=10, bottom=140.
 */
function updateWaterTank(clipRectId, wavePathId, textId, value, min, max) {
    const clipEl = document.getElementById(clipRectId);
    const txtEl = document.getElementById(textId);
    if (!clipEl) return;
    const pct = Math.min(1, Math.max(0, (value - min) / (max - min)));
    const tankTop = 10, tankHeight = 130;
    const fillHeight = Math.max(4, pct * tankHeight);
    const fillY = tankTop + tankHeight - fillHeight;
    clipEl.setAttribute('y', fillY);
    clipEl.setAttribute('height', fillHeight);
    if (txtEl) txtEl.textContent = value.toFixed(0);

    // Animate wave to match water level
    const waveEl = document.getElementById(wavePathId);
    if (waveEl) {
        const wTop = fillY;
        waveEl.setAttribute('d',
            `M10 ${wTop} Q25 ${wTop - 5} 40 ${wTop} Q55 ${wTop + 5} 70 ${wTop} L70 140 L10 140 Z`
        );
    }
}

/**
 * Animate a vertical bar gauge (fills from bottom).
 * Bar: y=10, height=140 → bottom=150.
 */
function updateVBar(fillId, markerId, textId, value, min, max) {
    const fillEl = document.getElementById(fillId);
    const markerEl = document.getElementById(markerId);
    const txtEl = document.getElementById(textId);
    if (!fillEl) return;
    const pct = Math.min(1, Math.max(0, (value - min) / (max - min)));
    const barTop = 10, barHeight = 140, barBottom = 150;
    const fillHeight = Math.max(4, pct * barHeight);
    const fillY = barBottom - fillHeight;
    fillEl.setAttribute('y', fillY);
    fillEl.setAttribute('height', fillHeight);
    if (markerEl) markerEl.setAttribute('y', fillY - 1.5);
    if (txtEl) txtEl.textContent = value.toFixed(1);
}

/**
 * Animate a water drop fill (fills from bottom).
 * Drop bounding: x=15, width=70, top≈10, bottom≈135.
 */
function updateDropFill(fillId, textId, value, min, max) {
    const el = document.getElementById(fillId);
    const txtEl = document.getElementById(textId);
    if (!el) return;
    const pct = Math.min(1, Math.max(0, (value - min) / (max - min)));
    const dropTop = 10, dropBottom = 135, dropH = dropBottom - dropTop; // 125
    const fillHeight = Math.max(2, pct * dropH);
    const fillY = dropBottom - fillHeight;
    el.setAttribute('y', fillY);
    el.setAttribute('height', fillHeight);
    if (txtEl) txtEl.textContent = value.toFixed(2);
}

// ─── Charts ───────────────────────────────────────────────────────────────────

function initCharts() {
    // 1. Raw Sensor Readings
    const ctxRaw = document.getElementById('rawSensorChart').getContext('2d');
    rawSensorChart = new Chart(ctxRaw, {
        type: 'line',
        data: {
            labels: [],
            datasets: [
                { label: 'Temperature (°C)', data: [], borderColor: '#f97316', backgroundColor: '#f97316', pointStyle: 'circle', yAxisID: 'y' },
                { label: 'Humidity (%)',      data: [], borderColor: '#06b6d4', backgroundColor: '#06b6d4', pointStyle: 'rect',   yAxisID: 'y' },
                { label: 'Dew Point (°C)',    data: [], borderColor: '#10b981', backgroundColor: '#10b981', pointStyle: 'triangle', yAxisID: 'y' },
                { label: 'Pressure (hPa)',    data: [], borderColor: '#a855f7', backgroundColor: '#a855f7', pointStyle: 'rectRot', borderDash: [5,5], yAxisID: 'y1' }
            ]
        },
        options: {
            responsive: true, maintainAspectRatio: false,
            scales: {
                x:  { title: { display: true, text: 'Reading Index (Last 20)' } },
                y:  { type: 'linear', display: true, position: 'left',  title: { display: true, text: 'Temp / Humidity / Dew Point' } },
                y1: { type: 'linear', display: true, position: 'right', title: { display: true, text: 'Pressure (hPa)' }, grid: { drawOnChartArea: false } }
            }
        }
    });

    // 2. Engineered Features
    const ctxEng = document.getElementById('engFeaturesChart').getContext('2d');
    engFeaturesChart = new Chart(ctxEng, {
        type: 'line',
        data: {
            labels: [],
            datasets: [
                { label: 'ΔDP',   data: [], borderColor: '#3b82f6', backgroundColor: '#3b82f6', pointStyle: 'circle', yAxisID: 'y' },
                { label: 'SatVP', data: [], borderColor: '#ef4444', borderDash: [5,5], yAxisID: 'y1' },
                { label: 'VP',    data: [], borderColor: '#f59e0b', borderDash: [5,5], yAxisID: 'y1' },
                { label: 'AH',    data: [], borderColor: '#8b5cf6', borderDash: [5,5], yAxisID: 'y1' }
            ]
        },
        options: {
            responsive: true, maintainAspectRatio: false,
            scales: {
                x:  { title: { display: true, text: 'Reading Index (Last 20)' } },
                y:  { type: 'linear', display: true, position: 'left',  title: { display: true, text: 'Dew Point Difference' } },
                y1: { type: 'linear', display: true, position: 'right', title: { display: true, text: 'VP Metrics' }, grid: { drawOnChartArea: false } }
            }
        }
    });

    // 3. Efficiency Chart
    const ctxEff = document.getElementById('efficiencyChart').getContext('2d');
    efficiencyChart = new Chart(ctxEff, {
        type: 'line',
        data: { labels: [], datasets: [{ label: 'Efficiency (%)', data: [], borderColor: '#10b981', pointStyle: 'circle', yAxisID: 'y' }] },
        options: { responsive: true, maintainAspectRatio: false, scales: { x: { title: { display: true, text: 'Reading Index (Last 20)' } }, y: { title: { display: true, text: 'Efficiency (%)' } } } }
    });

    // 4. Water Yield Chart
    const ctxWater = document.getElementById('waterChart').getContext('2d');
    waterChart = new Chart(ctxWater, {
        type: 'line',
        data: { labels: [], datasets: [{ label: 'Water Yield (ml/hr)', data: [], borderColor: '#22c55e', pointStyle: 'circle', yAxisID: 'y' }] },
        options: { responsive: true, maintainAspectRatio: false, scales: { x: { title: { display: true, text: 'Reading Index (Last 20)' } }, y: { title: { display: true, text: 'Water Yield (ml/hr)' } } } }
    });

    // Scatter helper
    function createScatter(ctxId, xLabel) {
        return new Chart(document.getElementById(ctxId).getContext('2d'), {
            type: 'scatter',
            data: {
                datasets: [
                    { label: 'Efficiency',  data: [], backgroundColor: '#3b82f6', pointRadius: 5 },
                    { label: 'Water Yield', data: [], backgroundColor: '#f97316', pointRadius: 5 }
                ]
            },
            options: {
                responsive: true, maintainAspectRatio: false,
                scales: {
                    x: { title: { display: true, text: xLabel, font: { weight: 'bold' } } },
                    y: { title: { display: true, text: 'Output Values', font: { weight: 'bold' } } }
                }
            }
        });
    }

    scatterDDP   = createScatter('scatterDDP',   'ΔDP');
    scatterSatVP = createScatter('scatterSatVP', 'SatVP');
    scatterVP    = createScatter('scatterVP',    'VP');
    scatterAH    = createScatter('scatterAH',    'AH');
}

// ─── Fetch ────────────────────────────────────────────────────────────────────

async function fetchData() {
    const statusDot  = document.getElementById('connection-status');
    const statusText = document.getElementById('status-text');
    try {
        const response = await fetch(API_URL);
        if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
        const data = await response.json();
        statusDot.className  = 'status-dot connected';
        statusText.textContent = 'Live Data Connected';
        updateDashboard(data);
    } catch (error) {
        console.error('Error fetching data:', error);
        statusDot.className  = 'status-dot error';
        statusText.textContent = 'Connection Lost - Retrying...';
    }
}

// ─── Dashboard Update ─────────────────────────────────────────────────────────

function updateDashboard(data) {
    if (!data || !data.time || data.time.length === 0) return;

    const i = data.time.length - 1; // latest index

    const temp     = data.temperature[i];
    const humidity = data.humidity[i];
    const pressure = data.pressure[i];
    const dewpoint = data.dew_point[i];
    const ddp      = data.dew_point_diff[i];
    const satvp    = data.sat_vp[i];
    const vp       = data.vapor_pressure[i];
    const ah       = data.absolute_humidity[i];
    const eff      = data.efficiency[i];
    const water    = data.water[i];

    // ── Update numeric readouts ────────────────────────────────────────────
    document.getElementById('val-efficiency').textContent = eff.toFixed(1);
    document.getElementById('val-water').textContent      = water.toFixed(0);
    document.getElementById('val-temp').textContent       = temp.toFixed(1);
    document.getElementById('val-humidity').textContent   = humidity.toFixed(1);
    document.getElementById('val-pressure').textContent   = pressure.toFixed(1);
    document.getElementById('val-dewpoint').textContent   = dewpoint.toFixed(1);
    document.getElementById('val-ddp').textContent        = ddp.toFixed(1);
    document.getElementById('val-satvp').textContent      = satvp.toFixed(2);
    document.getElementById('val-vp').textContent         = vp.toFixed(2);
    document.getElementById('val-ah').textContent         = ah.toFixed(2);

    // ── Animate Instruments ────────────────────────────────────────────────
    // Thermometers
    updateThermometer('therm-fill-temp', 'svg-val-temp',     temp,     0,  50);
    updateThermometer('therm-fill-dew',  'svg-val-dewpoint', dewpoint, 0,  40);

    // Arc gauges
    updateArcGauge('arc-humidity',   'needle-humidity',   'svg-val-humidity',   humidity, 0,   100);
    updateArcGauge('arc-pressure',   'needle-pressure',   'svg-val-pressure',   pressure, 960, 1040);
    updateArcGauge('arc-efficiency', 'needle-efficiency', 'svg-val-efficiency', eff,      0,   100);
    updateArcGauge('arc-satvp',      'needle-satvp',      'svg-val-satvp',      satvp,    10,  60);
    updateArcGauge('arc-vp',         'needle-vp',         'svg-val-vp',         vp,       5,   40);

    // Water tank
    updateWaterTank('water-clip-rect', 'wave-path', 'svg-val-water', water, 0, 100);

    // Vertical bar
    updateVBar('vbar-fill-ddp', 'vbar-marker-ddp', 'svg-val-ddp', ddp, 0, 20);

    // Water drop
    updateDropFill('drop-fill-ah', 'svg-val-ah', ah, 0, 30);

    // ── Update Charts ──────────────────────────────────────────────────────
    rawSensorChart.data.labels            = data.time;
    rawSensorChart.data.datasets[0].data  = data.temperature;
    rawSensorChart.data.datasets[1].data  = data.humidity;
    rawSensorChart.data.datasets[2].data  = data.dew_point;
    rawSensorChart.data.datasets[3].data  = data.pressure;
    rawSensorChart.update();

    engFeaturesChart.data.labels           = data.time;
    engFeaturesChart.data.datasets[0].data = data.dew_point_diff;
    engFeaturesChart.data.datasets[1].data = data.sat_vp;
    engFeaturesChart.data.datasets[2].data = data.vapor_pressure;
    engFeaturesChart.data.datasets[3].data = data.absolute_humidity;
    engFeaturesChart.update();

    efficiencyChart.data.labels           = data.time;
    efficiencyChart.data.datasets[0].data = data.efficiency;
    efficiencyChart.update();

    waterChart.data.labels           = data.time;
    waterChart.data.datasets[0].data = data.water;
    waterChart.update();

    const zip = (xArr, yArr) => xArr.map((x, idx) => ({ x, y: yArr[idx] }));

    scatterDDP.data.datasets[0].data   = zip(data.dew_point_diff,    data.efficiency);
    scatterDDP.data.datasets[1].data   = zip(data.dew_point_diff,    data.water);
    scatterDDP.update();

    scatterSatVP.data.datasets[0].data = zip(data.sat_vp,            data.efficiency);
    scatterSatVP.data.datasets[1].data = zip(data.sat_vp,            data.water);
    scatterSatVP.update();

    scatterVP.data.datasets[0].data    = zip(data.vapor_pressure,     data.efficiency);
    scatterVP.data.datasets[1].data    = zip(data.vapor_pressure,     data.water);
    scatterVP.update();

    scatterAH.data.datasets[0].data    = zip(data.absolute_humidity,  data.efficiency);
    scatterAH.data.datasets[1].data    = zip(data.absolute_humidity,  data.water);
    scatterAH.update();
}
