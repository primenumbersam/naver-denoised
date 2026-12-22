import { fetchMarketIndexChart } from '../api.js';

const CATEGORY_META = [
  { key: 'exchange', title: '환율 (Exchange)', icon: 'dollar-sign' },
  { key: 'energy', title: '에너지 (Energy)', icon: 'flame' },
  { key: 'metals', title: '금속 (Metals)', icon: 'gem' },
  { key: 'bond', title: '국채 수익률 (Bond Yields)', icon: 'landmark' },
  { key: 'standardInterest', title: '기준금리 (Policy Rates)', icon: 'percent' },
];

const CHART_RANGES = [
  { key: '1D', label: '1일' },
  { key: '3M', label: '3개월' },
  { key: '1Y', label: '1년' },
  { key: '5Y', label: '5년' },
];

const NO_1D_CODES = new Set(['CLcv1', 'DCBc1', 'GCcv1', 'SIcv1', 'HGcv1']);

let chartEntries = [];
let detailChartEntry = null;
const detailChartCache = new Map();

function getChartColors() {
  const styles = getComputedStyle(document.documentElement);
  return {
    textColor: styles.getPropertyValue('--text-muted').trim() || '#9ca3af',
    gridColor: styles.getPropertyValue('--chart-grid').trim() || 'rgba(255,255,255,0.05)',
    upColor: styles.getPropertyValue('--up').trim() || '#ef4444',
    downColor: styles.getPropertyValue('--down').trim() || '#3b82f6',
    flatColor: styles.getPropertyValue('--flat').trim() || '#71717a',
  };
}

function getLineColorByTrend(trend, colors) {
  if (trend === 'RISING') return colors.upColor;
  if (trend === 'FALLING') return colors.downColor;
  return colors.flatColor;
}

function getTrendClass(trend) {
  if (trend === 'RISING') return 'trend-up';
  if (trend === 'FALLING') return 'trend-down';
  return 'trend-flat';
}

function formatDisplayPrice(item) {
  const raw = String(item.price ?? '-').trim();
  if (item.category !== 'bond') return raw;
  const num = parseFloat(raw.replace(/,/g, ''));
  if (Number.isNaN(num)) return raw;
  return num.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function formatChange(item) {
  const rawChange = String(item.change ?? '').trim();
  const rawRatio = String(item.ratio ?? '').trim();
  const missingChange = rawChange === '' || rawChange === '-';
  const missingRatio = rawRatio === '' || rawRatio === '-';
  if (missingChange && missingRatio) {
    return '-';
  }

  const changeNum = parseFloat(rawChange.replace(/,/g, ''));
  const hasChange = !missingChange && !Number.isNaN(changeNum) && Math.abs(changeNum) > 1e-9;
  const hasRatio = !missingRatio;

  if (item.trend === 'UNCHANGED' || (!hasChange && !hasRatio)) {
    return '보합';
  }

  const sign = item.trend === 'RISING' && !rawChange.startsWith('+') ? '+' : '';
  const ratioSign = item.trend === 'RISING' && !rawRatio.startsWith('+') ? '+' : '';
  if (hasChange && !hasRatio) {
    const suffix = item.category === 'standardInterest' ? '%p' : '';
    return `${sign}${rawChange}${suffix}`;
  }
  if (!hasChange && hasRatio) {
    return `${ratioSign}${rawRatio}%`;
  }
  return `${sign}${rawChange} (${ratioSign}${rawRatio}%)`;
}

function getRangeTrend(points, fallbackTrend = 'UNCHANGED') {
  if (!Array.isArray(points) || points.length < 2) {
    return fallbackTrend;
  }
  const first = points[0]?.value;
  const last = points[points.length - 1]?.value;
  if (typeof first !== 'number' || typeof last !== 'number') {
    return fallbackTrend;
  }
  if (last > first) return 'RISING';
  if (last < first) return 'FALLING';
  return 'UNCHANGED';
}

function mountChart(container, item, isDetail = false, pointsOverride = null, isIntraday = false) {
  const sourcePoints = pointsOverride ?? item.history;
  if (!window.LightweightCharts || !Array.isArray(sourcePoints) || sourcePoints.length === 0) {
    return null;
  }

  const seriesData = sourcePoints.map((pt) => ({ time: pt.time, value: pt.value }));
  const colors = getChartColors();
  const chartTrend = getRangeTrend(sourcePoints, item.trend);
  const lineColor = getLineColorByTrend(chartTrend, colors);

  const chart = window.LightweightCharts.createChart(container, {
    width: container.clientWidth || (isDetail ? 680 : 260),
    height: isDetail ? 260 : 130,
    localization: { dateFormat: 'MM-dd-yyyy' },
    layout: {
      background: { color: 'transparent' },
      textColor: colors.textColor,
      fontSize: isDetail ? 12 : 10,
      attributionLogo: false,
    },
    grid: {
      vertLines: { visible: isDetail, color: colors.gridColor },
      horzLines: { color: colors.gridColor },
    },
    rightPriceScale: {
      borderVisible: false,
      scaleMargins: { top: 0.15, bottom: 0.15 },
    },
    timeScale: {
      borderVisible: false,
      visible: true,
      timeVisible: isIntraday,
      secondsVisible: false,
    },
    crosshair: {
      vertLine: { labelVisible: true },
    },
    handleScroll: isDetail,
    handleScale: isDetail,
  });

  const series = chart.addAreaSeries({
    lineColor,
    topColor: `${lineColor}33`,
    bottomColor: `${lineColor}00`,
    lineWidth: 2,
    priceLineVisible: isDetail,
    lastValueVisible: isDetail,
  });

  series.setData(seriesData);
  chart.timeScale().fitContent();

  const ro = new ResizeObserver(() => {
    if (container.clientWidth > 0) {
      chart.applyOptions({ width: container.clientWidth });
    }
  });
  ro.observe(container);

  const entry = { chart, series, ro, trend: chartTrend };
  if (isDetail) {
    detailChartEntry = entry;
  } else {
    chartEntries.push(entry);
  }
  return entry;
}

export function updateChartsTheme() {
  const colors = getChartColors();
  const allEntries = detailChartEntry ? [...chartEntries, detailChartEntry] : chartEntries;

  for (const entry of allEntries) {
    const lineColor = getLineColorByTrend(entry.trend, colors);
    entry.chart.applyOptions({
      layout: { textColor: colors.textColor },
      grid: {
        vertLines: { color: colors.gridColor },
        horzLines: { color: colors.gridColor },
      },
    });
    entry.series.applyOptions({
      lineColor,
      topColor: `${lineColor}33`,
      bottomColor: `${lineColor}00`,
    });
  }
}

export function destroyCharts() {
  for (const entry of chartEntries) {
    entry.ro.disconnect();
    entry.chart.remove();
  }
  chartEntries = [];
}

export function destroyDetailChart() {
  if (detailChartEntry) {
    detailChartEntry.ro.disconnect();
    detailChartEntry.chart.remove();
    detailChartEntry = null;
  }
}

function renderDetailTable(container, points, unit, isIntraday) {
  if (!container) return;
  if (!Array.isArray(points) || points.length === 0) {
    container.innerHTML = '';
    return;
  }

  const fmt = (n) => (typeof n === 'number' ? n.toLocaleString(undefined, { maximumFractionDigits: 4 }) : '-');
  const formatDiff = (curVal, prevVal) => {
    if (typeof curVal !== 'number' || typeof prevVal !== 'number' || prevVal === 0) {
      return { cls: '', text: '-' };
    }
    const diff = curVal - prevVal;
    const pct = (diff / prevVal) * 100;
    if (Math.abs(diff) < 1e-9) {
      return { cls: '', text: '0 (0.00%)' };
    }
    const sign = diff > 0 ? '+' : '';
    const cls = diff > 0 ? 'val-up' : 'val-down';
    return {
      cls,
      text: `${sign}${diff.toLocaleString(undefined, { maximumFractionDigits: 4 })} (${sign}${pct.toFixed(2)}%)`,
    };
  };

  const recent = points
    .map((pt, idx) => ({
      pt,
      change: formatDiff(pt?.value, idx > 0 ? points[idx - 1]?.value : null),
    }))
    .reverse()
    .slice(0, 60);
  const hasRangeHL = recent.some(({ pt }) => pt.high != null && pt.low != null);
  const unitLabel = unit ? ` (${unit})` : '';

  container.innerHTML = `
    <div class="detail-table-wrap">
      <table class="detail-table">
        <thead>
          <tr>
            <th>${isIntraday ? '시각' : '일자'}</th>
            <th>${isIntraday ? '가격' : '종가'}${unitLabel}</th>
            <th>직전대비</th>
            ${hasRangeHL ? `<th>고가</th><th>저가</th>` : ''}
          </tr>
        </thead>
        <tbody>
          ${recent
      .map(
        ({ pt, change }) => `
            <tr>
              <td>${pt.label || pt.time}</td>
              <td>${fmt(pt.value)}</td>
              <td class="${change.cls}">${change.text}</td>
              ${hasRangeHL ? `<td>${fmt(pt.high)}</td><td>${fmt(pt.low)}</td>` : ''}
            </tr>
          `
      )
      .join('')}
        </tbody>
      </table>
    </div>
  `;
}

export function openDetailView(overlayEl, item) {
  destroyDetailChart();

  const unitHtml = item.unit ? `<span class="card-unit">${item.unit}</span>` : '';
  const datePart = item.tradedAt ? item.tradedAt.slice(0, 16).replace('T', ' ') : '-';
  const hasChart = Array.isArray(item.history) && item.history.length > 0;
  const ranges = NO_1D_CODES.has(item.code)
    ? CHART_RANGES.filter((r) => r.key !== '1D')
    : CHART_RANGES;
  const tabsHtml = ranges.map(
    (r) => `<button type="button" class="chart-tab${r.key === '3M' ? ' active' : ''}" data-range="${r.key}">${r.label}</button>`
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
        <div class="detail-price">${formatDisplayPrice(item)}${unitHtml}</div>
        <div style="display:flex; align-items:center; gap:10px;">
          <span class="trend-pill ${getTrendClass(item.trend)}">${formatChange(item)}</span>
          <span style="font-size:12px; color:var(--text-muted);">기준: ${datePart}</span>
        </div>
      </div>

      ${item.nextReleaseDate ? `<div class="detail-info-box">다음 금리 발표일: <span class="release-badge">${item.nextReleaseDate}</span></div>` : ''}
      ${hasChart
      ? `
        <div class="detail-chart-header">
          <span style="font-size:13px; font-weight:600; color:var(--text-muted);">기간별 추이</span>
          <div class="chart-tabs" role="tablist">${tabsHtml}</div>
        </div>
        <div class="detail-chart-wrap">
          <div id="detailChartBox" class="detail-chart"></div>
          <div id="detailChartLoading" class="chart-loading" style="display:none;">차트 데이터를 불러오는 중...</div>
        </div>
      `
      : ''
    }
      ${item.description ? `<div class="detail-info-box">${item.description}</div>` : ''}
      <div id="detailTableContainer"></div>
    </div>
  `;

  overlayEl.classList.add('open');

  const closeHandler = () => closeDetailView(overlayEl);
  overlayEl.querySelector('#detailBackBtn').addEventListener('click', closeHandler);
  overlayEl.querySelector('#detailCloseBtn').addEventListener('click', closeHandler);

  const chartBox = overlayEl.querySelector('#detailChartBox');
  const loadingEl = overlayEl.querySelector('#detailChartLoading');
  const tableContainer = overlayEl.querySelector('#detailTableContainer');
  let activeRequestId = 0;

  async function loadRange(rangeKey) {
    if (!chartBox) return;
    const reqId = ++activeRequestId;
    const cacheKey = `${item.category || ''}:${item.code}:${rangeKey}`;

    overlayEl.querySelectorAll('.chart-tab').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.range === rangeKey);
    });

    let data = detailChartCache.get(cacheKey);
    if (!data) {
      if (loadingEl) loadingEl.style.display = 'flex';
      try {
        data = await fetchMarketIndexChart(item.category, item.code, rangeKey);
        detailChartCache.set(cacheKey, data);
      } catch (err) {
        if (reqId !== activeRequestId || !overlayEl.classList.contains('open')) return;
        if (loadingEl) loadingEl.style.display = 'none';
        console.error('Detail chart fetch failed:', err);
        return;
      }
    }

    if (reqId !== activeRequestId || !overlayEl.classList.contains('open')) return;
    if (loadingEl) loadingEl.style.display = 'none';

    if (Array.isArray(data.points) && data.points.length > 0) {
      destroyDetailChart();
      chartBox.innerHTML = '';
      mountChart(chartBox, item, true, data.points, Boolean(data.isIntraday));
      renderDetailTable(tableContainer, data.points, item.unit, Boolean(data.isIntraday));
    }
  }

  if (chartBox) {
    requestAnimationFrame(() => {
      mountChart(chartBox, item, true);
      renderDetailTable(tableContainer, item.history, item.unit, false);
      if (item.category) {
        loadRange('3M');
      }
    });

    overlayEl.querySelectorAll('.chart-tab').forEach((btn) => {
      btn.addEventListener('click', () => loadRange(btn.dataset.range));
    });
  }

  if (window.lucide) {
    window.lucide.createIcons();
  }
}

export function closeDetailView(overlayEl) {
  destroyDetailChart();
  overlayEl.classList.remove('open');
  overlayEl.innerHTML = '';
}

function createCardElement(item, onSelect) {
  const card = document.createElement('article');
  card.className = 'market-card';
  card.addEventListener('click', () => onSelect(item));

  const top = document.createElement('div');
  top.className = 'card-top';
  top.innerHTML = `
    <div>
      <div class="card-name"></div>
      <div class="card-code"></div>
    </div>
    <span class="trend-pill ${getTrendClass(item.trend)}"></span>
  `;
  top.querySelector('.card-name').textContent = item.name;
  top.querySelector('.card-code').textContent = item.code;
  top.querySelector('.trend-pill').textContent = formatChange(item);
  card.appendChild(top);

  const priceRow = document.createElement('div');
  priceRow.className = 'card-price-row';
  const unitText = item.unit ? `<span class="card-unit">${item.unit}</span>` : '';
  priceRow.innerHTML = `<div class="card-price">${formatDisplayPrice(item)}${unitText}</div>`;
  card.appendChild(priceRow);

  if (Array.isArray(item.history) && item.history.length > 0) {
    const chartBox = document.createElement('div');
    chartBox.className = 'card-chart';
    card.appendChild(chartBox);
    requestAnimationFrame(() => mountChart(chartBox, item, false));
  }

  const meta = document.createElement('div');
  meta.className = 'card-meta';

  if (item.nextReleaseDate) {
    const row = document.createElement('div');
    row.className = 'meta-row';
    row.innerHTML = `<span>다음 발표일</span><span class="release-badge"></span>`;
    row.querySelector('.release-badge').textContent = item.nextReleaseDate;
    meta.appendChild(row);
  }

  if (item.tradedAt) {
    const row = document.createElement('div');
    row.className = 'meta-row';
    const datePart = item.tradedAt.slice(0, 16).replace('T', ' ');
    row.innerHTML = `<span>기준 시각</span><span>${datePart}</span>`;
    meta.appendChild(row);
  }

  if (item.description) {
    const desc = document.createElement('p');
    desc.className = 'card-desc';
    desc.title = item.description;
    desc.textContent = item.description;
    meta.appendChild(desc);
  }

  if (meta.children.length > 0) {
    card.appendChild(meta);
  }

  return card;
}

export function renderMarketIndex(rootEl, data, onSelect) {
  destroyCharts();
  rootEl.innerHTML = '';

  const categories = data?.categories || {};

  for (const meta of CATEGORY_META) {
    const items = categories[meta.key] || [];
    if (items.length === 0) continue;

    const section = document.createElement('section');
    section.innerHTML = `
      <div class="section-header">
        <div class="section-title">
          <i data-lucide="${meta.icon}"></i>
          <span>${meta.title}</span>
        </div>
        <span class="section-count">${items.length}개 항목</span>
      </div>
      <div class="cards-grid"></div>
    `;

    const grid = section.querySelector('.cards-grid');
    for (const item of items) {
      grid.appendChild(createCardElement(item, onSelect));
    }

    rootEl.appendChild(section);
  }

  if (window.lucide) {
    window.lucide.createIcons();
  }
}
