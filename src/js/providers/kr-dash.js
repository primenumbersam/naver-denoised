import { fetchKrIndexChart, fetchKrInvestorPage, fetchKrPensionDaily } from '../api.js';

const KR_PERIODS = [
  { key: 'minute', label: '1일(1분)' },
  { key: 'day', label: '1년 일봉' },
  { key: 'week', label: '3년 주봉' },
  { key: 'month', label: '10년 월봉' },
];

let krChartEntries = [];
let krDetailChartEntry = null;
const krChartCache = new Map();
let activeInvestorTab = 'time';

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

function formatIndexChange(item) {
  if (!item.ratio) {
    return item.change || '0억';
  }
  const sign = item.trend === 'RISING' && !String(item.change).startsWith('+') ? '+' : '';
  return `${sign}${item.change} (${sign}${item.ratio}%)`;
}

function signedClass(val) {
  if (typeof val === 'number') {
    if (val > 0) return 'val-up';
    if (val < 0) return 'val-down';
    return '';
  }
  const s = String(val || '').trim();
  if (s.startsWith('+')) return 'val-up';
  if (s.startsWith('-')) return 'val-down';
  return '';
}

function fmtSignedInt(n) {
  if (typeof n !== 'number' || Number.isNaN(n)) return '-';
  const sign = n > 0 ? '+' : '';
  return `${sign}${n.toLocaleString()}`;
}

function fmtNum(n) {
  if (typeof n !== 'number' || Number.isNaN(n)) return '-';
  return n.toLocaleString();
}

function mountSparkline(container, item) {
  if (!window.LightweightCharts || !Array.isArray(item.history) || item.history.length === 0) {
    return;
  }
  const isIntraday = typeof item.history[0]?.time === 'number';
  const colors = getColors();
  const lineColor = getTrendColor(item.trend, colors);
  const chart = window.LightweightCharts.createChart(container, {
    width: container.clientWidth || 260,
    height: 130,
    localization: { dateFormat: 'MM-dd-yyyy' },
    layout: { background: { color: 'transparent' }, textColor: colors.textColor, fontSize: 10, attributionLogo: false },
    grid: { vertLines: { visible: false }, horzLines: { color: colors.gridColor } },
    rightPriceScale: { borderVisible: false, scaleMargins: { top: 0.15, bottom: 0.15 } },
    timeScale: { borderVisible: false, visible: true, timeVisible: isIntraday, secondsVisible: false },
    crosshair: { vertLine: { labelVisible: true } },
    handleScroll: false,
    handleScale: false,
  });

  let series;
  let kind = 'area';
  if (item.code === 'PENSION') {
    kind = 'baseline';
    series = chart.addBaselineSeries({
      baseValue: { type: 'price', price: 0 },
      topLineColor: colors.upColor,
      topFillColor1: `${colors.upColor}44`,
      topFillColor2: `${colors.upColor}05`,
      bottomLineColor: colors.downColor,
      bottomFillColor1: `${colors.downColor}05`,
      bottomFillColor2: `${colors.downColor}44`,
      lineWidth: 2,
      priceLineVisible: false,
      lastValueVisible: false,
      priceFormat: {
        type: 'custom',
        formatter: (v) => `${Math.round(v).toLocaleString()}억`,
      },
    });
  } else {
    series = chart.addAreaSeries({
      lineColor,
      topColor: `${lineColor}33`,
      bottomColor: `${lineColor}00`,
      lineWidth: 2,
      priceLineVisible: false,
      lastValueVisible: false,
    });
  }

  series.setData(item.history.map((pt) => ({ time: pt.time, value: pt.close })));
  chart.timeScale().fitContent();

  const ro = new ResizeObserver(() => {
    if (container.clientWidth > 0) chart.applyOptions({ width: container.clientWidth });
  });
  ro.observe(container);

  krChartEntries.push({ chart, series, ro, trend: item.trend, kind });
}

function mountCandlestick(container, points) {
  if (!window.LightweightCharts || !Array.isArray(points) || points.length === 0) {
    return;
  }
  const isIntraday = typeof points[0]?.time === 'number';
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
    timeScale: { borderVisible: false, visible: true, timeVisible: isIntraday, secondsVisible: false },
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

  krDetailChartEntry = { chart, series, ro, kind: 'candle' };
}

export function destroyKrCharts() {
  for (const entry of krChartEntries) {
    entry.ro.disconnect();
    entry.chart.remove();
  }
  krChartEntries = [];
}

export function destroyKrDetailChart() {
  if (krDetailChartEntry) {
    krDetailChartEntry.ro.disconnect();
    krDetailChartEntry.chart.remove();
    krDetailChartEntry = null;
  }
}

export function updateKrChartsTheme() {
  const colors = getColors();
  const all = krDetailChartEntry ? [...krChartEntries, krDetailChartEntry] : krChartEntries;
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
    } else if (entry.kind === 'baseline') {
      entry.series.applyOptions({
        topLineColor: colors.upColor,
        topFillColor1: `${colors.upColor}44`,
        topFillColor2: `${colors.upColor}05`,
        bottomLineColor: colors.downColor,
        bottomFillColor1: `${colors.downColor}05`,
        bottomFillColor2: `${colors.downColor}44`,
      });
    } else if (entry.kind === 'area') {
      const lineColor = getTrendColor(entry.trend, colors);
      entry.series.applyOptions({
        lineColor,
        topColor: `${lineColor}33`,
        bottomColor: `${lineColor}00`,
      });
    }
  }
}

function formatDiffCell(curClose, prevClose) {
  if (typeof curClose !== 'number' || typeof prevClose !== 'number' || prevClose === 0) {
    return { cls: '', text: '-' };
  }
  const diff = curClose - prevClose;
  const pct = (diff / prevClose) * 100;
  if (Math.abs(diff) < 1e-9) {
    return { cls: '', text: '0 (0.00%)' };
  }
  const sign = diff > 0 ? '+' : '';
  const cls = diff > 0 ? 'val-up' : 'val-down';
  return {
    cls,
    text: `${sign}${diff.toLocaleString(undefined, { maximumFractionDigits: 2 })} (${sign}${pct.toFixed(2)}%)`,
  };
}

function buildDailyCloseMap(points) {
  const map = new Map();
  if (!Array.isArray(points)) return map;
  for (let i = 0; i < points.length; i += 1) {
    const p = points[i];
    if (typeof p?.time === 'string' && typeof p.close === 'number') {
      const prev = i > 0 ? points[i - 1] : null;
      map.set(p.time, { close: p.close, prevClose: prev?.close ?? null });
    }
  }
  return map;
}

function buildMinuteCloseMap(points) {
  const map = new Map();
  if (!Array.isArray(points)) return map;
  for (let i = 0; i < points.length; i += 1) {
    const p = points[i];
    const key = p?.label;
    if (typeof key === 'string' && typeof p.close === 'number') {
      const prev = i > 0 ? points[i - 1] : null;
      map.set(key, { close: p.close, prevClose: prev?.close ?? null });
    }
  }
  return map;
}

function renderOhlcvTable(container, points) {
  if (!container || !Array.isArray(points) || points.length === 0) return;
  const isIntraday = typeof points[0]?.time === 'number';
  const fmt = (n) => (typeof n === 'number' ? n.toLocaleString(undefined, { maximumFractionDigits: 2 }) : '-');
  const recent = points
    .map((p, idx) => ({
      p,
      change: formatDiffCell(p?.close, idx > 0 ? points[idx - 1]?.close : null),
    }))
    .reverse()
    .slice(0, 60);
  container.innerHTML = `
    <div class="detail-table-wrap">
      <table class="detail-table">
        <thead>
          <tr>
            <th>${isIntraday ? '일시' : '일자'}</th>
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
              <td>${p.label || p.time}</td>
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

function openPensionDualDetailView(overlayEl, item) {
  destroyKrDetailChart();
  const datePart = item.tradedAt ? item.tradedAt.slice(0, 16).replace('T', ' ') : '-';

  overlayEl.innerHTML = `
    <div class="detail-panel" role="dialog" aria-modal="true">
      <div class="detail-topbar">
        <div class="detail-title-group">
          <button type="button" id="detailBackBtn" class="icon-btn" title="닫기">
            <i data-lucide="arrow-left"></i>
          </button>
          <div>
            <div class="detail-title">${item.name} · 코스피 일봉</div>
            <div class="card-code">Dual-Axis · 좌축 연기금 순매수(억원) / 우축 KOSPI</div>
          </div>
        </div>
        <button type="button" id="detailCloseBtn" class="icon-btn" title="닫기">
          <i data-lucide="x"></i>
        </button>
      </div>

      <div class="detail-price-box">
        <div class="detail-price">${item.price}</div>
        <div style="display:flex; align-items:center; gap:10px;">
          <span class="trend-pill ${getTrendClass(item.trend)}">${formatIndexChange(item)}</span>
          <span style="font-size:12px; color:var(--text-muted);">기준: ${datePart}</span>
        </div>
      </div>

      <div class="dual-legend">
        <span class="dual-legend-item"><span class="legend-swatch" style="background:var(--up);"></span>연기금 순매수 (좌축·억원)</span>
        <span class="dual-legend-item"><span class="legend-swatch" style="background:var(--accent);"></span>코스피 지수 (우축)</span>
      </div>

      <div class="detail-chart-wrap">
        <div id="krDetailChartBox" class="detail-chart" style="height:360px;"></div>
        <div id="krDetailChartLoading" class="chart-loading" style="display:flex;">차트 데이터를 불러오는 중...</div>
      </div>
    </div>
  `;

  overlayEl.classList.add('open');

  const closeHandler = () => {
    destroyKrDetailChart();
    overlayEl.classList.remove('open');
    overlayEl.innerHTML = '';
  };
  overlayEl.querySelector('#detailBackBtn').addEventListener('click', closeHandler);
  overlayEl.querySelector('#detailCloseBtn').addEventListener('click', closeHandler);

  if (window.lucide) {
    window.lucide.createIcons();
  }

  const chartBox = overlayEl.querySelector('#krDetailChartBox');
  const loadingEl = overlayEl.querySelector('#krDetailChartLoading');

  const pensionPromise = krChartCache.get('PENSION:daily')
    ? Promise.resolve(krChartCache.get('PENSION:daily'))
    : fetchKrPensionDaily().then((rows) => {
        krChartCache.set('PENSION:daily', rows);
        return rows;
      });
  const kospiPromise = krChartCache.get('KOSPI:day')
    ? Promise.resolve(krChartCache.get('KOSPI:day'))
    : fetchKrIndexChart('KOSPI', 'day').then((data) => {
        krChartCache.set('KOSPI:day', data);
        return data;
      });

  Promise.all([pensionPromise, kospiPromise])
    .then(([pensionRows, kospiData]) => {
      if (!overlayEl.classList.contains('open') || !window.LightweightCharts) return;
      loadingEl.style.display = 'none';

      const colors = getColors();
      const chart = window.LightweightCharts.createChart(chartBox, {
        width: chartBox.clientWidth || 680,
        height: 360,
        localization: { dateFormat: 'MM-dd-yyyy' },
        layout: { background: { color: 'transparent' }, textColor: colors.textColor, fontSize: 12, attributionLogo: false },
        grid: {
          vertLines: { visible: true, color: colors.gridColor },
          horzLines: { color: colors.gridColor },
        },
        leftPriceScale: { visible: true, borderVisible: false, scaleMargins: { top: 0.15, bottom: 0.1 } },
        rightPriceScale: { visible: true, borderVisible: false, scaleMargins: { top: 0.1, bottom: 0.15 } },
        timeScale: { borderVisible: false, visible: true },
      });

      const histSeries = chart.addHistogramSeries({
        priceScaleId: 'left',
        priceFormat: {
          type: 'custom',
          formatter: (v) => `${Math.round(v).toLocaleString()}억`,
        },
      });
      histSeries.setData(
        (pensionRows || []).map((p) => ({
          time: p.time,
          value: p.value,
          color: p.value >= 0 ? `${colors.upColor}bb` : `${colors.downColor}bb`,
        }))
      );

      const kospiSeries = chart.addLineSeries({
        priceScaleId: 'right',
        color: '#f59e0b',
        lineWidth: 2,
      });
      const pensionDates = new Set((pensionRows || []).map((p) => p.time));
      const kospiPts = (kospiData?.points || []).filter(
        (p) => typeof p.time === 'string' && (pensionDates.size === 0 || pensionDates.has(p.time) || p.time >= (pensionRows?.[0]?.time || ''))
      );
      kospiSeries.setData(kospiPts.map((p) => ({ time: p.time, value: p.close })));
      chart.timeScale().fitContent();

      const ro = new ResizeObserver(() => {
        if (chartBox.clientWidth > 0) chart.applyOptions({ width: chartBox.clientWidth });
      });
      ro.observe(chartBox);
      krDetailChartEntry = { chart, series: kospiSeries, ro, kind: 'dual' };
    })
    .catch((err) => {
      if (overlayEl.classList.contains('open')) {
        loadingEl.textContent = `데이터 로드 실패: ${err.message}`;
      }
    });
}

function openKrDetailView(overlayEl, item) {
  if (item.code === 'PENSION') {
    openPensionDualDetailView(overlayEl, item);
    return;
  }
  destroyKrDetailChart();
  const datePart = item.tradedAt ? item.tradedAt.slice(0, 16).replace('T', ' ') : '-';
  const tabsHtml = KR_PERIODS.map(
    (p) => `<button type="button" class="chart-tab${p.key === 'minute' ? ' active' : ''}" data-period="${p.key}">${p.label}</button>`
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
          <span class="trend-pill ${getTrendClass(item.trend)}">${formatIndexChange(item)}</span>
          <span style="font-size:12px; color:var(--text-muted);">기준: ${datePart}</span>
        </div>
      </div>

      <div class="detail-chart-header">
        <span style="font-size:13px; font-weight:600; color:var(--text-muted);">봉 차트 (OHLC)</span>
        <div class="chart-tabs" role="tablist">${tabsHtml}</div>
      </div>
      <div class="detail-chart-wrap">
        <div id="krDetailChartBox" class="detail-chart" style="height:280px;"></div>
        <div id="krDetailChartLoading" class="chart-loading" style="display:none;">차트 데이터를 불러오는 중...</div>
      </div>
      <div id="krDetailTableContainer"></div>
    </div>
  `;

  overlayEl.classList.add('open');

  const closeHandler = () => {
    destroyKrDetailChart();
    overlayEl.classList.remove('open');
    overlayEl.innerHTML = '';
  };
  overlayEl.querySelector('#detailBackBtn').addEventListener('click', closeHandler);
  overlayEl.querySelector('#detailCloseBtn').addEventListener('click', closeHandler);

  const chartBox = overlayEl.querySelector('#krDetailChartBox');
  const loadingEl = overlayEl.querySelector('#krDetailChartLoading');
  const tableContainer = overlayEl.querySelector('#krDetailTableContainer');
  let reqCounter = 0;

  async function loadPeriod(periodKey) {
    const reqId = ++reqCounter;
    const cacheKey = `${item.code}:${periodKey}`;
    overlayEl.querySelectorAll('.chart-tab').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.period === periodKey);
    });

    let data = krChartCache.get(cacheKey);
    if (!data) {
      if (periodKey === 'minute' && Array.isArray(item.history) && item.history.length > 0) {
        data = { points: item.history };
        krChartCache.set(cacheKey, data);
      } else {
        loadingEl.style.display = 'flex';
        try {
          data = await fetchKrIndexChart(item.code, periodKey);
          krChartCache.set(cacheKey, data);
        } catch (err) {
          if (reqId !== reqCounter || !overlayEl.classList.contains('open')) return;
          loadingEl.style.display = 'none';
          console.error('KR chart fetch failed:', err);
          return;
        }
      }
    }

    if (reqId !== reqCounter || !overlayEl.classList.contains('open')) return;
    loadingEl.style.display = 'none';
    if (Array.isArray(data.points) && data.points.length > 0) {
      destroyKrDetailChart();
      chartBox.innerHTML = '';
      mountCandlestick(chartBox, data.points);
      renderOhlcvTable(tableContainer, data.points);
    }
  }

  requestAnimationFrame(() => loadPeriod('minute'));
  overlayEl.querySelectorAll('.chart-tab').forEach((btn) => {
    btn.addEventListener('click', () => loadPeriod(btn.dataset.period));
  });

  if (window.lucide) {
    window.lucide.createIcons();
  }
}

function buildIntegrationBox(integration) {
  if (!integration) return '';
  const deal = integration.dealTrendInfo;
  const prog = integration.programTrendInfo;
  const upDown = integration.upDownStockInfo;
  const rows = [];

  if (deal) {
    rows.push(`
      <div class="integ-row">
        <span class="integ-label">투자자(억)</span>
        <span class="integ-values">
          <span>개인 <b class="${signedClass(deal.personalValue)}">${deal.personalValue || '-'}</b></span>
          <span>외국인 <b class="${signedClass(deal.foreignValue)}">${deal.foreignValue || '-'}</b></span>
          <span>기관 <b class="${signedClass(deal.institutionalValue)}">${deal.institutionalValue || '-'}</b></span>
        </span>
      </div>
    `);
  }
  if (prog) {
    rows.push(`
      <div class="integ-row">
        <span class="integ-label">프로그램(억)</span>
        <span class="integ-values">
          <span>차익 <b class="${signedClass(prog.indexDifferenceReal)}">${prog.indexDifferenceReal || '-'}</b></span>
          <span>비차익 <b class="${signedClass(prog.indexBiDifferenceReal)}">${prog.indexBiDifferenceReal || '-'}</b></span>
          <span>전체 <b class="${signedClass(prog.indexTotalReal)}">${prog.indexTotalReal || '-'}</b></span>
        </span>
      </div>
    `);
  }
  if (upDown) {
    rows.push(`
      <div class="integ-row">
        <span class="integ-label">등락종목</span>
        <span class="integ-values">
          <span class="val-up">상한 ${upDown.upperCount || 0}</span>
          <span class="val-up">상승 ${upDown.riseCount || 0}</span>
          <span>보합 ${upDown.steadyCount || 0}</span>
          <span class="val-down">하락 ${upDown.fallCount || 0}</span>
          <span class="val-down">하한 ${upDown.lowerCount || 0}</span>
        </span>
      </div>
    `);
  }
  return rows.length > 0 ? `<div class="integ-box">${rows.join('')}</div>` : '';
}

function renderInvestorSection(investorTrend, kospiItem) {
  const section = document.createElement('section');
  section.innerHTML = `
    <div class="section-header">
      <div class="section-title">
        <i data-lucide="users"></i>
        <span>투자자별 매매동향 (코스피·억원)</span>
      </div>
      <div class="chart-tabs">
        <button type="button" class="chart-tab${activeInvestorTab === 'daily' ? ' active' : ''}" data-kind="daily">일자별</button>
        <button type="button" class="chart-tab${activeInvestorTab === 'time' ? ' active' : ''}" data-kind="time">시간별</button>
      </div>
    </div>
    <div class="data-table-wrap">
      <table class="data-table investor-table">
        <colgroup>
          <col style="width:11%;">
          <col style="width:11%;">
          <col style="width:15%;">
          <col style="width:9%;">
          <col style="width:9%;">
          <col style="width:9%;">
          <col style="width:9%;">
          <col style="width:9%;">
          <col style="width:9%;">
          <col style="width:9%;">
        </colgroup>
        <thead>
          <tr>
            <th>${activeInvestorTab === 'time' ? '시각' : '일자'}</th>
            <th>코스피 종가</th>
            <th>직전대비</th>
            <th>개인</th>
            <th>외국인</th>
            <th>기관계</th>
            <th>금융투자</th>
            <th>투신</th>
            <th>연기금</th>
            <th>기타법인</th>
          </tr>
        </thead>
        <tbody></tbody>
      </table>
    </div>
    <div class="table-pagination">
      <button type="button" class="icon-btn page-prev-btn" title="이전 페이지">이전</button>
      <span class="page-status">1 / 1</span>
      <button type="button" class="icon-btn page-next-btn" title="다음 페이지">다음</button>
    </div>
  `;

  const tbody = section.querySelector('tbody');
  const theadRow = section.querySelector('thead tr th:first-child');
  const prevBtn = section.querySelector('.page-prev-btn');
  const nextBtn = section.querySelector('.page-next-btn');
  const pageStatus = section.querySelector('.page-status');

  let dailyMap = new Map();
  const minuteMap = buildMinuteCloseMap(kospiItem?.history);
  const pageState = { daily: 1, time: 1 };
  const totalPagesState = {
    daily: Math.min(20, Math.max(1, investorTrend?.dailyTotalPages || 1)),
    time: Math.min(20, Math.max(1, investorTrend?.timeTotalPages || 1)),
  };
  const pageCache = new Map();
  if (Array.isArray(investorTrend?.daily)) {
    pageCache.set('daily:1', { rows: investorTrend.daily, totalPages: totalPagesState.daily });
  }
  if (Array.isArray(investorTrend?.time)) {
    pageCache.set('time:1', { rows: investorTrend.time, totalPages: totalPagesState.time });
  }

  function renderRows(kind, rows) {
    theadRow.textContent = kind === 'time' ? '시각' : '일자';
    section.querySelectorAll('.chart-tab').forEach((b) => b.classList.toggle('active', b.dataset.kind === kind));
    const curPage = pageState[kind];
    const maxPage = totalPagesState[kind];
    pageStatus.textContent = `${curPage} / ${maxPage}`;
    prevBtn.disabled = curPage <= 1;
    nextBtn.disabled = curPage >= maxPage;

    const visibleRows = rows;
    if (visibleRows.length === 0) {
      tbody.innerHTML = `<tr><td colspan="10" style="text-align:center; padding:18px; color:var(--text-muted);">표시할 데이터가 없습니다.</td></tr>`;
      return;
    }

    tbody.innerHTML = visibleRows
      .map((r) => {
        const key = kind === 'time' ? `${r.bizdate} ${r.time || ''}`.trim() : r.bizdate;
        const matched = kind === 'time' ? minuteMap.get(key) : dailyMap.get(key);
        const closeText = matched ? fmtNum(matched.close) : '-';
        const change = matched ? formatDiffCell(matched.close, matched.prevClose) : { cls: '', text: '-' };
        return `
      <tr>
        <td>${kind === 'time' ? `${r.bizdate.slice(5)} ${r.time || ''}` : r.bizdate}</td>
        <td>${closeText}</td>
        <td class="${change.cls}">${change.text}</td>
        <td class="${signedClass(r.personal)}">${fmtSignedInt(r.personal)}</td>
        <td class="${signedClass(r.foreign)}">${fmtSignedInt(r.foreign)}</td>
        <td class="${signedClass(r.institution)}">${fmtSignedInt(r.institution)}</td>
        <td class="${signedClass(r.financial)}">${fmtSignedInt(r.financial)}</td>
        <td class="${signedClass(r.trust)}">${fmtSignedInt(r.trust)}</td>
        <td class="${signedClass(r.pension)}">${fmtSignedInt(r.pension)}</td>
        <td class="${signedClass(r.etcCorp)}">${fmtSignedInt(r.etcCorp)}</td>
      </tr>
    `;
      })
      .join('');
  }

  let reqToken = 0;
  async function loadPage(kind, page) {
    activeInvestorTab = kind;
    const targetPage = Math.max(1, Math.min(20, page));
    pageState[kind] = targetPage;
    const cacheKey = `${kind}:${targetPage}`;
    const cached = pageCache.get(cacheKey);
    if (cached) {
      totalPagesState[kind] = Math.min(20, Math.max(1, cached.totalPages || totalPagesState[kind]));
      renderRows(kind, cached.rows);
      return;
    }

    const token = ++reqToken;
    prevBtn.disabled = true;
    nextBtn.disabled = true;
    pageStatus.textContent = `${targetPage} / ${totalPagesState[kind]} (로딩...)`;
    try {
      const res = await fetchKrInvestorPage(kind, targetPage);
      if (token !== reqToken || !section.isConnected) return;
      const total = Math.min(20, Math.max(1, res?.totalPages || totalPagesState[kind]));
      totalPagesState[kind] = total;
      const rows = Array.isArray(res?.rows) ? res.rows : [];
      pageCache.set(cacheKey, { rows, totalPages: total });
      renderRows(kind, rows);
    } catch (err) {
      if (token !== reqToken || !section.isConnected) return;
      console.error('Investor page fetch failed:', err);
      pageStatus.textContent = `${targetPage} / ${totalPagesState[kind]}`;
      prevBtn.disabled = targetPage <= 1;
      nextBtn.disabled = targetPage >= totalPagesState[kind];
    }
  }

  section.querySelectorAll('.chart-tab').forEach((btn) => {
    btn.addEventListener('click', () => loadPage(btn.dataset.kind, pageState[btn.dataset.kind] || 1));
  });
  prevBtn.addEventListener('click', () => loadPage(activeInvestorTab, pageState[activeInvestorTab] - 1));
  nextBtn.addEventListener('click', () => loadPage(activeInvestorTab, pageState[activeInvestorTab] + 1));

  loadPage(activeInvestorTab, 1);
  section._updateKospiMaps = (nextDailyMap) => {
    dailyMap = nextDailyMap;
    if (section.isConnected) {
      const cached = pageCache.get(`${activeInvestorTab}:${pageState[activeInvestorTab]}`);
      if (cached) renderRows(activeInvestorTab, cached.rows);
    }
  };
  return section;
}

function renderDepositSection(depositTrend) {
  const section = document.createElement('section');
  section.innerHTML = `
    <div class="section-header">
      <div class="section-title">
        <i data-lucide="wallet"></i>
        <span>증시자금동향 (억원)</span>
      </div>
      <span class="section-count">최근 ${(depositTrend || []).length}영업일</span>
    </div>
    <div class="data-table-wrap">
      <table class="data-table">
        <thead>
          <tr>
            <th>일자</th>
            <th>코스피 종가</th>
            <th>전일대비</th>
            <th>투자자예탁금 (전일비)</th>
            <th>신용거래융자 (전일비)</th>
            <th>주식형 수익증권</th>
            <th>채권형 수익증권</th>
            <th>혼합형 수익증권</th>
          </tr>
        </thead>
        <tbody></tbody>
      </table>
    </div>
  `;

  const tbody = section.querySelector('tbody');

  function fillRows(dailyMap) {
    tbody.innerHTML = (depositTrend || [])
      .map((r) => {
        const matched = dailyMap.get(r.bizdate);
        const closeText = matched ? fmtNum(matched.close) : '-';
        const change = matched ? formatDiffCell(matched.close, matched.prevClose) : { cls: '', text: '-' };
        return `
            <tr>
              <td>${r.bizdate}</td>
              <td>${closeText}</td>
              <td class="${change.cls}">${change.text}</td>
              <td>${fmtNum(r.customerDeposit)} <span class="${signedClass(r.customerDepositDiff)}">(${fmtSignedInt(r.customerDepositDiff)})</span></td>
              <td>${fmtNum(r.creditLoan)} <span class="${signedClass(r.creditLoanDiff)}">(${fmtSignedInt(r.creditLoanDiff)})</span></td>
              <td>${fmtNum(r.stockFund)} <span class="${signedClass(r.stockFundDiff)}">(${fmtSignedInt(r.stockFundDiff)})</span></td>
              <td>${fmtNum(r.bondFund)} <span class="${signedClass(r.bondFundDiff)}">(${fmtSignedInt(r.bondFundDiff)})</span></td>
              <td>${fmtNum(r.mixedFund)} <span class="${signedClass(r.mixedFundDiff)}">(${fmtSignedInt(r.mixedFundDiff)})</span></td>
            </tr>
          `;
      })
      .join('');
  }

  fillRows(new Map());
  section._updateKospiMap = (dailyMap) => {
    if (section.isConnected) {
      fillRows(dailyMap);
    }
  };
  return section;
}

export function renderKrDashboard(rootEl, overlayEl, data) {
  destroyKrCharts();
  rootEl.innerHTML = '';

  const idxSection = document.createElement('section');
  idxSection.innerHTML = `
    <div class="section-header">
      <div class="section-title">
        <i data-lucide="bar-chart-3"></i>
        <span>국내 주요 지수 (KOSPI·KOSDAQ·선물)</span>
      </div>
      <span class="section-count">${(data?.indices || []).length}개</span>
    </div>
    <div class="cards-grid"></div>
  `;

  const grid = idxSection.querySelector('.cards-grid');
  for (const item of data?.indices || []) {
    const card = document.createElement('article');
    card.className = 'market-card';
    card.addEventListener('click', () => openKrDetailView(overlayEl, item));
    const datePart = item.tradedAt ? item.tradedAt.slice(0, 16).replace('T', ' ') : '-';

    card.innerHTML = `
      <div class="card-top">
        <div>
          <div class="card-name">${item.name}</div>
          <div class="card-code">${item.code} · ${item.marketStatus || ''}</div>
        </div>
        <span class="trend-pill ${getTrendClass(item.trend)}">${formatIndexChange(item)}</span>
      </div>
      <div class="card-price-row">
        <div class="card-price">${item.price}</div>
      </div>
      <div class="card-chart"></div>
      ${buildIntegrationBox(item.integration)}
      <div class="card-meta">
        <div class="meta-row"><span>기준 시각</span><span>${datePart}</span></div>
      </div>
    `;

    const chartBox = card.querySelector('.card-chart');
    requestAnimationFrame(() => mountSparkline(chartBox, item));
    grid.appendChild(card);
  }

  const kospiItem = (data?.indices || []).find((item) => item.code === 'KOSPI') || null;
  const investorSection = renderInvestorSection(data?.investorTrend, kospiItem);
  const depositSection = renderDepositSection(data?.depositTrend);

  rootEl.appendChild(idxSection);
  rootEl.appendChild(investorSection);
  rootEl.appendChild(depositSection);

  const applyKospiDayData = (dayData) => {
    const dailyMap = buildDailyCloseMap(dayData?.points || []);
    investorSection._updateKospiMaps(dailyMap);
    depositSection._updateKospiMap(dailyMap);
  };

  const cachedKospiDay = krChartCache.get('KOSPI:day');
  if (cachedKospiDay) {
    applyKospiDayData(cachedKospiDay);
  } else {
    fetchKrIndexChart('KOSPI', 'day')
      .then((dayData) => {
        krChartCache.set('KOSPI:day', dayData);
        applyKospiDayData(dayData);
      })
      .catch((err) => console.error('KOSPI daily chart fetch failed:', err));
  }

  if (window.lucide) {
    window.lucide.createIcons();
  }
}
