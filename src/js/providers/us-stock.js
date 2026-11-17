const SORT_TABS = [
  { key: 'marketValue', label: '시가총액 상위', icon: 'award' },
  { key: 'priceTop', label: '거래대금 상위', icon: 'flame' },
];

let stockSearchKeyword = '';
let userPriceModeOverride = null;

function getTrendClass(trend) {
  if (trend === 'RISING') return 'val-up';
  if (trend === 'FALLING') return 'val-down';
  return '';
}

function formatChangeCell(change, ratio, trend) {
  if (trend === 'UNCHANGED' || ratio === '0' || ratio === '0.00') {
    return '0.00 (0.00%)';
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
  fallback.textContent = (item.symbolCode || '?').slice(0, 2);

  if (item.logoUrl) {
    const img = document.createElement('img');
    img.className = 'stock-logo';
    img.src = item.logoUrl;
    img.alt = item.symbolCode || item.name;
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

export function renderUsStocksView(rootEl, data, activeSort, onChangeSort) {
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

  const countBadge = document.createElement('span');
  countBadge.className = 'section-count';
  countBadge.textContent = `미국 상위 ${(data?.items || []).length}개 (통화: USD)`;

  const searchWrap = document.createElement('div');
  searchWrap.className = 'news-search-wrap';
  searchWrap.innerHTML = `<i data-lucide="search"></i>`;
  const searchInput = document.createElement('input');
  searchInput.type = 'search';
  searchInput.className = 'news-search-input';
  searchInput.placeholder = '종목명·티커·업종 필터...';
  searchInput.value = stockSearchKeyword;
  searchWrap.appendChild(searchInput);

  rightBox.appendChild(countBadge);
  rightBox.appendChild(searchWrap);
  toolbar.appendChild(tabsEl);
  toolbar.appendChild(rightBox);
  rootEl.appendChild(toolbar);

  const itemsAll = Array.isArray(data?.items) ? data.items : [];
  const overSample = itemsAll.find((it) => it.overMarket && it.overMarket.price);
  const hasOverMarket = Boolean(overSample);
  const hasOpenOverMarket = itemsAll.some((it) => it.overMarket && it.overMarket.status === 'OPEN');
  const sessionLabel = overSample?.overMarket?.session || 'Pre';
  let showOverMarket = userPriceModeOverride !== null ? userPriceModeOverride && hasOverMarket : hasOpenOverMarket;

  const tableWrap = document.createElement('div');
  tableWrap.className = 'data-table-wrap';
  tableWrap.innerHTML = `
    <table class="data-table stock-table">
      <thead>
        <tr>
          <th class="col-rank">순위</th>
          <th class="col-name">종목명</th>
          <th class="col-price"></th>
          <th>전일대비</th>
          <th>거래대금</th>
          <th>시가총액</th>
          <th class="col-sector">업종</th>
        </tr>
      </thead>
      <tbody></tbody>
    </table>
  `;
  rootEl.appendChild(tableWrap);

  const priceHeader = tableWrap.querySelector('.col-price');
  const tbody = tableWrap.querySelector('tbody');

  function renderPriceHeader() {
    if (!hasOverMarket) {
      priceHeader.textContent = '현재가';
      return;
    }
    const label = showOverMarket ? `현재가(${sessionLabel})` : '종가';
    const nextTitle = showOverMarket ? '종가 보기' : `현재가(${sessionLabel}) 보기`;
    priceHeader.innerHTML = `
      <span class="price-header-inner">
        <span>${label}</span>
        <button type="button" class="price-switch-btn${showOverMarket ? ' active' : ''}" title="${nextTitle}" aria-label="${nextTitle}">
          <i data-lucide="arrow-left-right"></i>
        </button>
      </span>
    `;
    priceHeader.querySelector('.price-switch-btn').addEventListener('click', () => {
      showOverMarket = !showOverMarket;
      userPriceModeOverride = showOverMarket;
      renderPriceHeader();
      renderRows();
    });
    if (window.lucide) {
      window.lucide.createIcons();
    }
  }

  function renderRows() {
    tbody.innerHTML = '';
    const q = stockSearchKeyword.trim().toLowerCase();
    const filtered = q
      ? itemsAll.filter((item) => {
        const hay = `${item.name} ${item.symbolCode} ${item.reutersCode} ${item.sector}`.toLowerCase();
        return hay.includes(q);
      })
      : itemsAll;

    if (filtered.length === 0) {
      const tr = document.createElement('tr');
      tr.innerHTML = `<td colspan="7" style="text-align:center; padding:24px; color:var(--text-muted);">표시할 종목이 없습니다.</td>`;
      tbody.appendChild(tr);
      return;
    }

    for (const item of filtered) {
      const tr = document.createElement('tr');
      tr.className = 'stock-row';

      const useOver = showOverMarket && item.overMarket && item.overMarket.price;
      const dispPrice = useOver ? item.overMarket.price : item.price;
      const dispChange = useOver ? item.overMarket.change : item.change;
      const dispRatio = useOver ? item.overMarket.ratio : item.ratio;
      const dispTrend = useOver ? item.overMarket.trend : item.trend;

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
      tickerEl.textContent = item.exchange ? `${item.symbolCode} · ${item.exchange}` : item.symbolCode;

      nameWrap.appendChild(nameEl);
      nameWrap.appendChild(tickerEl);
      link.appendChild(nameWrap);
      tdName.appendChild(link);
      tr.appendChild(tdName);

      const tdPrice = document.createElement('td');
      if (useOver && dispPrice !== '-') {
        const badge = document.createElement('span');
        badge.className = 'price-badge';
        badge.textContent = item.overMarket.session;
        tdPrice.appendChild(badge);
        tdPrice.appendChild(document.createTextNode(`$${dispPrice}`));
      } else {
        tdPrice.textContent = dispPrice !== '-' ? `$${dispPrice}` : '-';
      }
      tr.appendChild(tdPrice);

      const tdChange = document.createElement('td');
      tdChange.className = getTrendClass(dispTrend);
      tdChange.textContent = formatChangeCell(dispChange, dispRatio, dispTrend);
      tr.appendChild(tdChange);

      const tdTrading = document.createElement('td');
      tdTrading.textContent = item.tradingValue || '-';
      tr.appendChild(tdTrading);

      const tdCap = document.createElement('td');
      tdCap.textContent = item.marketCap || '-';
      tr.appendChild(tdCap);

      const tdSector = document.createElement('td');
      tdSector.className = 'col-sector';
      tdSector.textContent = item.sector || '-';
      tr.appendChild(tdSector);

      tr.addEventListener('click', (e) => {
        if (e.target.closest('a')) return;
        window.open(item.url, '_blank', 'noopener,noreferrer');
      });

      tbody.appendChild(tr);
    }
  }

  searchInput.addEventListener('input', (e) => {
    stockSearchKeyword = e.target.value;
    renderRows();
  });

  renderPriceHeader();
  renderRows();

  if (window.lucide) {
    window.lucide.createIcons();
  }
}
