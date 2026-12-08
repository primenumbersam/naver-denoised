const SORT_TABS = [
  { key: 'marketSum', label: '시가총액 상위', icon: 'award' },
  { key: 'priceTop', label: '거래대금 상위', icon: 'flame' },
];

let krStockSearchKeyword = '';
let tableSortKey = 'rank';
let tableSortDir = 'asc';

const COLUMNS = [
  { key: 'rank', label: '순위', cls: 'col-rank', defaultDir: 'asc' },
  { key: 'name', label: '종목명', cls: 'col-name', defaultDir: 'asc' },
  { key: 'price', label: '현재가', cls: '', defaultDir: 'desc' },
  { key: 'ratio', label: '전일대비', cls: '', defaultDir: 'desc' },
  { key: 'tradingValue', label: '거래대금', cls: '', defaultDir: 'desc' },
  { key: 'marketCap', label: '시가총액', cls: '', defaultDir: 'desc' },
  { key: 'per', label: 'PER', cls: '', defaultDir: 'desc' },
  { key: 'pbr', label: 'PBR', cls: '', defaultDir: 'desc' },
  { key: 'avgPriceKrw', label: 'N등록 평단가', cls: '', defaultDir: 'desc' },
  { key: 'avgReturnRate', label: 'N등록 수익률', cls: '', defaultDir: 'desc' },
  { key: 'investorCount', label: 'N등록 투자자', cls: '', defaultDir: 'desc' },
];

function parseNumeric(raw) {
  if (raw == null || raw === '-') return null;
  const num = Number(String(raw).replace(/,/g, '').trim());
  return Number.isFinite(num) ? num : null;
}

function parseKoreanAmount(raw) {
  if (!raw || raw === '-') return null;
  const s = String(raw).replace(/,/g, '');
  let total = 0;
  let matched = false;
  const jo = s.match(/(\d+(?:\.\d+)?)\s*조/);
  const eok = s.match(/(\d+(?:\.\d+)?)\s*억/);
  const man = s.match(/(\d+(?:\.\d+)?)\s*만/);
  if (jo) {
    total += Number(jo[1]) * 1e12;
    matched = true;
  }
  if (eok) {
    total += Number(eok[1]) * 1e8;
    matched = true;
  }
  if (man) {
    total += Number(man[1]) * 1e4;
    matched = true;
  }
  return matched ? total : parseNumeric(s);
}

function calcAvgReturnRate(item) {
  const cur = parseNumeric(item.price);
  const avg = parseNumeric(item.avgPriceKrw);
  if (cur == null || avg == null || avg <= 0) return null;
  return ((cur - avg) / avg) * 100;
}

function getSortValue(item, key) {
  switch (key) {
    case 'rank':
      return item.rank;
    case 'name':
      return item.name || '';
    case 'price':
      return parseNumeric(item.price);
    case 'ratio':
      return parseNumeric(item.ratio);
    case 'tradingValue':
      return parseKoreanAmount(item.tradingValue);
    case 'marketCap':
      return parseKoreanAmount(item.marketCap);
    case 'per':
      return parseNumeric(item.per);
    case 'pbr':
      return parseNumeric(item.pbr);
    case 'avgPriceKrw':
      return parseNumeric(item.avgPriceKrw);
    case 'avgReturnRate':
      return calcAvgReturnRate(item);
    case 'investorCount':
      return typeof item.investorCount === 'number' ? item.investorCount : null;
    default:
      return null;
  }
}

function sortItems(items, key, dir) {
  const factor = dir === 'asc' ? 1 : -1;
  return [...items].sort((a, b) => {
    const va = getSortValue(a, key);
    const vb = getSortValue(b, key);
    if (va == null && vb == null) return 0;
    if (va == null) return 1;
    if (vb == null) return -1;
    if (typeof va === 'string' && typeof vb === 'string') {
      return va.localeCompare(vb, 'ko') * factor;
    }
    return (va - vb) * factor;
  });
}

function getTrendClass(trend) {
  if (trend === 'RISING') return 'val-up';
  if (trend === 'FALLING') return 'val-down';
  return '';
}

function formatChangeCell(change, ratio, trend) {
  if (trend === 'UNCHANGED' || ratio === '0' || ratio === '0.00') {
    return '0 (0.00%)';
  }
  const sign = trend === 'RISING' && !String(change).startsWith('+') ? '+' : '';
  const ratioSign = trend === 'RISING' && !String(ratio).startsWith('+') ? '+' : '';
  return `${sign}${change} (${ratioSign}${ratio}%)`;
}

function createLogoNode(item) {
  const wrap = document.createElement('div');
  wrap.className = 'stock-logo-wrap';

  const fallback = document.createElement('span');
  fallback.className = 'stock-logo-fallback';
  fallback.textContent = (item.name || item.code || '?').slice(0, 1);

  if (item.logoUrl) {
    const img = document.createElement('img');
    img.className = 'stock-logo';
    img.src = item.logoUrl;
    img.alt = item.name || item.code;
    img.loading = 'lazy';
    img.addEventListener('error', () => {
      img.remove();
      wrap.appendChild(fallback);
    });
    wrap.appendChild(img);
  } else {
    wrap.appendChild(fallback);
  }

  return wrap;
}

export function renderKrStocksView(rootEl, data, activeSort, onChangeSort) {
  rootEl.innerHTML = '';

  const toolbar = document.createElement('div');
  toolbar.className = 'news-toolbar';

  const tabsEl = document.createElement('div');
  tabsEl.className = 'news-tabs';
  tabsEl.setAttribute('role', 'tablist');

  for (const tab of SORT_TABS) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `news-tab${activeSort === tab.key ? ' active' : ''}`;
    btn.innerHTML = `<i data-lucide="${tab.icon}"></i><span>${tab.label}</span>`;
    btn.addEventListener('click', () => {
      if (activeSort !== tab.key) {
        tableSortKey = 'rank';
        tableSortDir = 'asc';
        onChangeSort(tab.key);
      }
    });
    tabsEl.appendChild(btn);
  }

  const rightBox = document.createElement('div');
  rightBox.style.display = 'flex';
  rightBox.style.alignItems = 'center';
  rightBox.style.gap = '10px';
  rightBox.style.flexWrap = 'wrap';

  const itemsAll = Array.isArray(data?.items) ? data.items : [];
  const countBadge = document.createElement('span');
  countBadge.className = 'section-count';
  countBadge.textContent = `KRX 상위 ${itemsAll.length}개 (통화: KRW)`;

  const searchWrap = document.createElement('div');
  searchWrap.className = 'news-search-wrap';
  searchWrap.innerHTML = `<i data-lucide="search"></i>`;
  const searchInput = document.createElement('input');
  searchInput.type = 'search';
  searchInput.className = 'news-search-input';
  searchInput.placeholder = '종목명·코드·시장 필터...';
  searchInput.value = krStockSearchKeyword;
  searchWrap.appendChild(searchInput);

  rightBox.appendChild(countBadge);
  rightBox.appendChild(searchWrap);
  toolbar.appendChild(tabsEl);
  toolbar.appendChild(rightBox);
  rootEl.appendChild(toolbar);

  const tableWrap = document.createElement('div');
  tableWrap.className = 'data-table-wrap';
  tableWrap.innerHTML = `
    <table class="data-table stock-table">
      <thead><tr></tr></thead>
      <tbody></tbody>
    </table>
  `;
  rootEl.appendChild(tableWrap);

  const theadRow = tableWrap.querySelector('thead tr');
  const tbody = tableWrap.querySelector('tbody');

  function renderHeaders() {
    theadRow.innerHTML = '';
    for (const col of COLUMNS) {
      const th = document.createElement('th');
      th.className = `${col.cls ? `${col.cls} ` : ''}th-sortable${tableSortKey === col.key ? ' active' : ''}`;
      const ind = tableSortKey === col.key ? (tableSortDir === 'asc' ? '▲' : '▼') : '↕';
      th.innerHTML = `<span class="th-sort-inner"><span>${col.label}</span><span class="sort-ind">${ind}</span></span>`;
      th.addEventListener('click', () => {
        if (tableSortKey === col.key) {
          tableSortDir = tableSortDir === 'asc' ? 'desc' : 'asc';
        } else {
          tableSortKey = col.key;
          tableSortDir = col.defaultDir;
        }
        renderHeaders();
        renderRows();
      });
      theadRow.appendChild(th);
    }
  }

  function renderRows() {
    tbody.innerHTML = '';
    const q = krStockSearchKeyword.trim().toLowerCase();
    const filtered = q
      ? itemsAll.filter((item) => {
          const hay = `${item.name} ${item.code} ${item.market}`.toLowerCase();
          return hay.includes(q);
        })
      : itemsAll;
    const sorted = sortItems(filtered, tableSortKey, tableSortDir);

    if (sorted.length === 0) {
      const tr = document.createElement('tr');
      tr.innerHTML = `<td colspan="11" style="text-align:center; padding:24px; color:var(--text-muted);">표시할 종목이 없습니다.</td>`;
      tbody.appendChild(tr);
      return;
    }

    for (const item of sorted) {
      const tr = document.createElement('tr');
      tr.className = 'stock-row';

      const tdRank = document.createElement('td');
      tdRank.className = 'col-rank';
      tdRank.textContent = String(item.rank);
      tr.appendChild(tdRank);

      const tdName = document.createElement('td');
      tdName.className = 'col-name';
      const link = document.createElement('a');
      link.className = 'stock-link';
      link.href = item.url;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';

      link.appendChild(createLogoNode(item));

      const nameWrap = document.createElement('div');
      nameWrap.className = 'stock-name-wrap';

      const nameEl = document.createElement('span');
      nameEl.className = 'stock-name';
      nameEl.textContent = item.name;

      const tickerEl = document.createElement('span');
      tickerEl.className = 'stock-ticker';
      tickerEl.textContent = item.market ? `${item.code} · ${item.market}` : item.code;

      nameWrap.appendChild(nameEl);
      nameWrap.appendChild(tickerEl);
      link.appendChild(nameWrap);
      tdName.appendChild(link);
      tr.appendChild(tdName);

      const tdPrice = document.createElement('td');
      tdPrice.textContent = item.price !== '-' ? `${item.price}원` : '-';
      tr.appendChild(tdPrice);

      const tdChange = document.createElement('td');
      tdChange.className = getTrendClass(item.trend);
      tdChange.textContent = formatChangeCell(item.change, item.ratio, item.trend);
      tr.appendChild(tdChange);

      const tdTrading = document.createElement('td');
      tdTrading.textContent = item.tradingValue || '-';
      tr.appendChild(tdTrading);

      const tdCap = document.createElement('td');
      tdCap.textContent = item.marketCap || '-';
      tr.appendChild(tdCap);

      const tdPer = document.createElement('td');
      tdPer.textContent = item.per || '-';
      tr.appendChild(tdPer);

      const tdPbr = document.createElement('td');
      tdPbr.textContent = item.pbr || '-';
      tr.appendChild(tdPbr);

      const tdAvgPrice = document.createElement('td');
      tdAvgPrice.textContent = item.avgPriceKrw && item.avgPriceKrw !== '-' ? `${item.avgPriceKrw}원` : '-';
      tr.appendChild(tdAvgPrice);

      const tdAvgReturn = document.createElement('td');
      const avgReturn = calcAvgReturnRate(item);
      if (avgReturn !== null) {
        const sign = avgReturn > 0 ? '+' : '';
        tdAvgReturn.className = avgReturn > 0 ? 'val-up' : avgReturn < 0 ? 'val-down' : '';
        tdAvgReturn.textContent = `${sign}${avgReturn.toFixed(2)}%`;
      } else {
        tdAvgReturn.textContent = '-';
      }
      tr.appendChild(tdAvgReturn);

      const tdInvestor = document.createElement('td');
      tdInvestor.textContent = typeof item.investorCount === 'number' ? `${item.investorCount.toLocaleString()}명` : '-';
      tr.appendChild(tdInvestor);

      tr.addEventListener('click', (e) => {
        if (e.target.closest('a')) return;
        window.open(item.url, '_blank', 'noopener,noreferrer');
      });

      tbody.appendChild(tr);
    }
  }

  searchInput.addEventListener('input', (e) => {
    krStockSearchKeyword = e.target.value;
    renderHeaders();
  renderRows();
  });

  renderHeaders();
  renderRows();

  if (window.lucide) {
    window.lucide.createIcons();
  }
}
