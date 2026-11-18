import { fetchUsChart } from '../api.js';

const US_PERIODS = [
  { key: 'day', label: '1년 일봉' },
  { key: 'week', label: '3년 주봉' },
  { key: 'month', label: '10년 월봉' },
];

let usChartEntries = [];
let usDetailChartEntry = null;
const usChartCache = new Map();

function getColors() {
  const styles = getComputedStyle(document.documentElement);
  return {
    textColor: styles.getPropertyValue('--text-muted').trim() || '#9ca3af',
    gridColor: styles.getPropertyValue('--chart-grid').trim() || 'rgba(255,255,255,0.05)',
    upColor: styles.getPropertyValue('--up').trim() || '#ef4444',
    downColor: styles.getPropertyValue('--down').trim() || '#3b82f6',
    flatColor: styles.getPropertyValue('--flat').trim() || '#71717a',
  };
}

function getTrendColor(trend, colors) {
  if (trend === 'RISING') return colors.upColor;
  if (trend === 'FALLING') return colors.downColor;
  return colors.flatColor;
}

function getTrendClass(trend) {
  if (trend === 'RISING') return 'trend-up';
  if (trend === 'FALLING') return 'trend-down';
  return 'trend-flat';
}

function formatChange(item) {
  const sign = item.trend === 'RISING' && !String(item.change).startsWith('+') ? '+' : '';
  return `${sign}${item.change} (${sign}${item.ratio}%)`;
}

function mountSparkline(container, item) {
  if (!window.LightweightCharts || !Array.isArray(item.history) || item.history.length === 0) {
    return;
  }
  const colors = getColors();
  const lineColor = getTrendColor(item.trend, colors);
  const chart = window.LightweightCharts.createChart(container, {
    width: container.clientWidth || 260,
    height: 130,
    localization: { dateFormat: 'MM-dd-yyyy' },
    layout: { background: { color: 'transparent' }, textColor: colors.textColor, fontSize: 10, attributionLogo: false },
    grid: { vertLines: { visible: false }, horzLines: { color: colors.gridColor } },
    rightPriceScale: { borderVisible: false, scaleMargins: { top: 0.15, bottom: 0.15 } },
    timeScale: { borderVisible: false, visible: true },
    crosshair: { vertLine: { labelVisible: true } },
    handleScroll: false,
    handleScale: false,
  });

  const series = chart.addAreaSeries({
    lineColor,
    topColor: `${lineColor}33`,
    bottomColor: `${lineColor}00`,
    lineWidth: 2,
    priceLineVisible: false,
    lastValueVisible: false,
  });

  series.setData(item.history.map((pt) => ({ time: pt.time, value: pt.close })));
  chart.timeScale().fitContent();

  const ro = new ResizeObserver(() => {
    if (container.clientWidth > 0) chart.applyOptions({ width: container.clientWidth });
  });
  ro.observe(container);

  usChartEntries.push({ chart, series, ro, trend: item.trend, kind: 'area' });
}

function mountCandlestick(container, points) {
  if (!window.LightweightCharts || !Array.isArray(points) || points.length === 0) {
    return;
  }
  const colors = getColors();
  const chart = window.LightweightCharts.createChart(container, {
    width: container.clientWidth || 680,
    height: 280,
    localization: { dateFormat: 'MM-dd-yyyy' },
    layout: { background: { color: 'transparent' }, textColor: colors.textColor, fontSize: 12, attributionLogo: false },
    grid: {
      vertLines: { visible: true, color: colors.gridColor },
      horzLines: { color: colors.gridColor },
    },
    rightPriceScale: { borderVisible: false, scaleMargins: { top: 0.12, bottom: 0.12 } },
    timeScale: { borderVisible: false, visible: true },
  });

  const series = chart.addCandlestickSeries({
    upColor: colors.upColor,
    downColor: colors.downColor,
    borderVisible: false,
    wickUpColor: colors.upColor,
    wickDownColor: colors.downColor,
  });

  series.setData(
    points.map((p) => ({
      time: p.time,
      open: p.open,
      high: p.high,
      low: p.low,
      close: p.close,
    }))
  );
  chart.timeScale().fitContent();

  const ro = new ResizeObserver(() => {
    if (container.clientWidth > 0) chart.applyOptions({ width: container.clientWidth });
  });
  ro.observe(container);

  usDetailChartEntry = { chart, series, ro, kind: 'candle' };
}

export function destroyUsCharts() {
  for (const entry of usChartEntries) {
    entry.ro.disconnect();
    entry.chart.remove();
  }
  usChartEntries = [];
}

export function destroyUsDetailChart() {
  if (usDetailChartEntry) {
    usDetailChartEntry.ro.disconnect();
    usDetailChartEntry.chart.remove();
    usDetailChartEntry = null;
  }
}

export function updateUsChartsTheme() {
  const colors = getColors();
  const all = usDetailChartEntry ? [...usChartEntries, usDetailChartEntry] : usChartEntries;
  for (const entry of all) {
    entry.chart.applyOptions({
      layout: { textColor: colors.textColor },
      grid: { vertLines: { color: colors.gridColor }, horzLines: { color: colors.gridColor } },
    });
    if (entry.kind === 'candle') {
      entry.series.applyOptions({
        upColor: colors.upColor,
        downColor: colors.downColor,
        wickUpColor: colors.upColor,
        wickDownColor: colors.downColor,
      });
    } else {
      const lineColor = getTrendColor(entry.trend, colors);
      entry.series.applyOptions({
        lineColor,
        topColor: `${lineColor}33`,
        bottomColor: `${lineColor}00`,
      });
    }
  }
}

function renderOhlcvTable(container, points) {
  if (!container || !Array.isArray(points) || points.length === 0) return;
  const fmt = (n) => (typeof n === 'number' ? n.toLocaleString(undefined, { maximumFractionDigits: 2 }) : '-');
  const formatChange = (cur, prev) => {
    if (!prev || typeof cur?.close !== 'number' || typeof prev.close !== 'number' || prev.close === 0) {
      return { cls: '', text: '-' };
    }
    const diff = cur.close - prev.close;
    const pct = (diff / prev.close) * 100;
    if (Math.abs(diff) < 1e-9) {
      return { cls: '', text: '0 (0.00%)' };
    }
    const sign = diff > 0 ? '+' : '';
    const cls = diff > 0 ? 'val-up' : 'val-down';
    return {
      cls,
      text: `${sign}${diff.toLocaleString(undefined, { maximumFractionDigits: 2 })} (${sign}${pct.toFixed(2)}%)`,
    };
  };
  const recent = points
    .map((p, idx) => ({ p, change: formatChange(p, idx > 0 ? points[idx - 1] : null) }))
    .reverse()
    .slice(0, 60);
  container.innerHTML = `
    <div class="detail-table-wrap">
      <table class="detail-table">
        <thead>
          <tr>
            <th>일자</th>
            <th>종가</th>
            <th>직전대비</th>
            <th>시가</th>
            <th>고가</th>
            <th>저가</th>
          </tr>
        </thead>
        <tbody>
          ${recent
            .map(
              ({ p, change }) => `
            <tr>
              <td>${p.time}</td>
              <td>${fmt(p.close)}</td>
              <td class="${change.cls}">${change.text}</td>
              <td>${fmt(p.open)}</td>
              <td>${fmt(p.high)}</td>
              <td>${fmt(p.low)}</td>
            </tr>
          `
            )
            .join('')}
        </tbody>
      </table>
    </div>
  `;
}

function openUsDetailView(overlayEl, item) {
  destroyUsDetailChart();
  const datePart = item.tradedAt ? item.tradedAt.slice(0, 16).replace('T', ' ') : '-';
  const tabsHtml = US_PERIODS.map(
    (p) => `<button type="button" class="chart-tab${p.key === 'day' ? ' active' : ''}" data-period="${p.key}">${p.label}</button>`
  ).join('');

  overlayEl.innerHTML = `
    <div class="detail-panel" role="dialog" aria-modal="true">
      <div class="detail-topbar">
        <div class="detail-title-group">
          <button type="button" id="detailBackBtn" class="icon-btn" title="닫기">
            <i data-lucide="arrow-left"></i>
          </button>
          <div>
            <div class="detail-title">${item.name}</div>
            <div class="card-code">${item.code} · ${item.marketStatus || 'INFO'}</div>
          </div>
        </div>
        <button type="button" id="detailCloseBtn" class="icon-btn" title="닫기">
          <i data-lucide="x"></i>
        </button>
      </div>

      <div class="detail-price-box">
        <div class="detail-price">${item.price}</div>
        <div style="display:flex; align-items:center; gap:10px;">
          <span class="trend-pill ${getTrendClass(item.trend)}">${formatChange(item)}</span>
          <span style="font-size:12px; color:var(--text-muted);">기준: ${datePart}</span>
        </div>
      </div>

      <div class="detail-chart-header">
        <span style="font-size:13px; font-weight:600; color:var(--text-muted);">봉 차트 (OHLC)</span>
        <div class="chart-tabs" role="tablist">${tabsHtml}</div>
      </div>
      <div class="detail-chart-wrap">
        <div id="usDetailChartBox" class="detail-chart" style="height:280px;"></div>
        <div id="usDetailChartLoading" class="chart-loading" style="display:none;">차트 데이터를 불러오는 중...</div>
      </div>
      <div id="usDetailTableContainer"></div>
    </div>
  `;

  overlayEl.classList.add('open');

  const closeHandler = () => {
    destroyUsDetailChart();
    overlayEl.classList.remove('open');
    overlayEl.innerHTML = '';
  };
  overlayEl.querySelector('#detailBackBtn').addEventListener('click', closeHandler);
  overlayEl.querySelector('#detailCloseBtn').addEventListener('click', closeHandler);

  const chartBox = overlayEl.querySelector('#usDetailChartBox');
  const loadingEl = overlayEl.querySelector('#usDetailChartLoading');
  const tableContainer = overlayEl.querySelector('#usDetailTableContainer');
  let reqCounter = 0;

  async function loadPeriod(periodKey) {
    const reqId = ++reqCounter;
    const cacheKey = `${item.kind}:${item.code}:${periodKey}`;
    overlayEl.querySelectorAll('.chart-tab').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.period === periodKey);
    });

    let data = usChartCache.get(cacheKey);
    if (!data) {
      if (periodKey === 'day' && Array.isArray(item.history) && item.history.length > 0) {
        data = { points: item.history };
        usChartCache.set(cacheKey, data);
      } else {
        loadingEl.style.display = 'flex';
        try {
          data = await fetchUsChart(item.kind, item.code, periodKey);
          usChartCache.set(cacheKey, data);
        } catch (err) {
          if (reqId !== reqCounter || !overlayEl.classList.contains('open')) return;
          loadingEl.style.display = 'none';
          console.error('US chart fetch failed:', err);
          return;
        }
      }
    }

    if (reqId !== reqCounter || !overlayEl.classList.contains('open')) return;
    loadingEl.style.display = 'none';
    if (Array.isArray(data.points) && data.points.length > 0) {
      destroyUsDetailChart();
      chartBox.innerHTML = '';
      mountCandlestick(chartBox, data.points);
      renderOhlcvTable(tableContainer, data.points);
    }
  }

  requestAnimationFrame(() => loadPeriod('day'));
  overlayEl.querySelectorAll('.chart-tab').forEach((btn) => {
    btn.addEventListener('click', () => loadPeriod(btn.dataset.period));
  });

  if (window.lucide) {
    window.lucide.createIcons();
  }
}

function renderUsSection(title, icon, items, overlayEl) {
  const section = document.createElement('section');
  section.innerHTML = `
    <div class="section-header">
      <div class="section-title">
        <i data-lucide="${icon}"></i>
        <span>${title}</span>
      </div>
      <span class="section-count">${items.length}개 항목</span>
    </div>
    <div class="cards-grid cards-grid-3"></div>
  `;

  const grid = section.querySelector('.cards-grid');
  for (const item of items) {
    const card = document.createElement('article');
    card.className = 'market-card';
    card.addEventListener('click', () => openUsDetailView(overlayEl, item));
    const datePart = item.tradedAt ? item.tradedAt.slice(0, 16).replace('T', ' ') : '-';

    card.innerHTML = `
      <div class="card-top">
        <div>
          <div class="card-name">${item.name}</div>
          <div class="card-code">${item.code} · ${item.marketStatus || ''}</div>
        </div>
        <span class="trend-pill ${getTrendClass(item.trend)}">${formatChange(item)}</span>
      </div>
      <div class="card-price-row">
        <div class="card-price">${item.price}</div>
      </div>
      <div class="card-chart"></div>
      <div class="card-meta">
        <div class="meta-row"><span>기준 시각</span><span>${datePart}</span></div>
      </div>
    `;

    const chartBox = card.querySelector('.card-chart');
    requestAnimationFrame(() => mountSparkline(chartBox, item));
    grid.appendChild(card);
  }

  return section;
}

export function renderUsDashboard(rootEl, overlayEl, data) {
  destroyUsCharts();
  rootEl.innerHTML = '';

  const indices = data?.indices || [];
  const futures = data?.futures || [];

  if (indices.length > 0) {
    rootEl.appendChild(renderUsSection('미국 주요 지수 (US Indices)', 'trending-up', indices, overlayEl));
  }
  if (futures.length > 0) {
    rootEl.appendChild(renderUsSection('미국 지수 선물 (US Futures)', 'candlestick-chart', futures, overlayEl));
  }

  if (window.lucide) {
    window.lucide.createIcons();
  }
}
