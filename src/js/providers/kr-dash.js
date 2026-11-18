import { fetchKrIndexChart } from '../api.js';

const KR_PERIODS = [
  { key: 'minute', label: '1일(1분)' },
  { key: 'day', label: '1년 일봉' },
  { key: 'week', label: '3년 주봉' },
  { key: 'month', label: '10년 월봉' },
];

let krChartEntries = [];
let krDetailChartEntry = null;
const krChartCache = new Map();
let activeInvestorTab = 'daily';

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

  krChartEntries.push({ chart, series, ro, trend: item.trend, kind: 'area' });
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

function openKrDetailView(overlayEl, item) {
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
        <span>투자자별 매매 동향 (KRX 코스피 · 억원)</span>
      </div>
      <div class="chart-tabs">
        <button type="button" class="chart-tab${activeInvestorTab === 'daily' ? ' active' : ''}" data-kind="daily">일자별</button>
        <button type="button" class="chart-tab${activeInvestorTab === 'time' ? ' active' : ''}" data-kind="time">시간별</button>
      </div>
    </div>
    <div class="data-table-wrap">
      <table class="data-table">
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
          </tr>
        </thead>
        <tbody></tbody>
      </table>
    </div>
  `;

  const tbody = section.querySelector('tbody');
  const theadRow = section.querySelector('thead tr th:first-child');
  let dailyMap = new Map();
  const minuteMap = buildMinuteCloseMap(kospiItem?.history);

  function fillRows(kind) {
    activeInvestorTab = kind;
    theadRow.textContent = kind === 'time' ? '시각' : '일자';
    section.querySelectorAll('.chart-tab').forEach((b) => b.classList.toggle('active', b.dataset.kind === kind));
    const rows = investorTrend?.[kind] || [];
    tbody.innerHTML = rows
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
      </tr>
    `;
      })
      .join('');
  }

  section.querySelectorAll('.chart-tab').forEach((btn) => {
    btn.addEventListener('click', () => fillRows(btn.dataset.kind));
  });

  fillRows(activeInvestorTab);
  section._updateKospiMaps = (nextDailyMap) => {
    dailyMap = nextDailyMap;
    if (section.isConnected) {
      fillRows(activeInvestorTab);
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
        <span>국내 주요 지수 (KOSPI · KOSDAQ · 선물)</span>
      </div>
      <span class="section-count">${(data?.indices || []).length}개 지수</span>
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
