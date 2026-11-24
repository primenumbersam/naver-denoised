export function isTauriEnv() {
  return Boolean(window.__TAURI__ && window.__TAURI__.core && typeof window.__TAURI__.core.invoke === 'function');
}

export async function fetchMarketIndex() {
  if (isTauriEnv()) {
    return await window.__TAURI__.core.invoke('fetch_market_index');
  }

  const resp = await fetch('/api/market-index');
  if (!resp.ok) {
    throw new Error(`API 요청 실패 (HTTP ${resp.status})`);
  }
  return await resp.json();
}

export async function fetchMarketIndexChart(category, code, range = '3M') {
  if (isTauriEnv()) {
    return await window.__TAURI__.core.invoke('fetch_market_index_chart', { category, code, range });
  }
  const qs = new URLSearchParams({ category, code, range });
  const resp = await fetch(`/api/market-index/chart?${qs.toString()}`);
  if (!resp.ok) {
    throw new Error(`차트 API 요청 실패 (HTTP ${resp.status})`);
  }
  return await resp.json();
}

export async function fetchNewsFeed() {
  if (isTauriEnv()) {
    return await window.__TAURI__.core.invoke('fetch_news_feed');
  }
  const resp = await fetch('/api/news');
  if (!resp.ok) {
    throw new Error(`뉴스 API 요청 실패 (HTTP ${resp.status})`);
  }
  return await resp.json();
}

export async function fetchKrDashboard() {
  if (isTauriEnv()) {
    return await window.__TAURI__.core.invoke('fetch_kr_dashboard');
  }
  const resp = await fetch('/api/kr-dash');
  if (!resp.ok) {
    throw new Error(`국내 동향 API 요청 실패 (HTTP ${resp.status})`);
  }
  return await resp.json();
}

export async function fetchKrIndexChart(code, period = 'day') {
  if (isTauriEnv()) {
    return await window.__TAURI__.core.invoke('fetch_kr_index_chart', { code, period });
  }
  const qs = new URLSearchParams({ code, period });
  const resp = await fetch(`/api/kr-dash/chart?${qs.toString()}`);
  if (!resp.ok) {
    throw new Error(`국내 지수 차트 API 요청 실패 (HTTP ${resp.status})`);
  }
  return await resp.json();
}

export async function fetchKrInvestorPage(kind = 'daily', page = 1) {
  if (isTauriEnv()) {
    return await window.__TAURI__.core.invoke('fetch_kr_investor_page', { kind, page });
  }
  const qs = new URLSearchParams({ kind, page: String(page) });
  const resp = await fetch(`/api/kr-dash/investor?${qs.toString()}`);
  if (!resp.ok) {
    throw new Error(`투자자 동향 페이지 API 요청 실패 (HTTP ${resp.status})`);
  }
  return await resp.json();
}

export async function fetchKrPensionDaily() {
  if (isTauriEnv()) {
    return await window.__TAURI__.core.invoke('fetch_kr_pension_daily', { pages: 13 });
  }
  const resp = await fetch('/api/kr-dash/pension-daily');
  if (!resp.ok) {
    throw new Error(`연기금 일별 순매수 API 요청 실패 (HTTP ${resp.status})`);
  }
  return await resp.json();
}

export async function fetchUsDashboard() {
  if (isTauriEnv()) {
    return await window.__TAURI__.core.invoke('fetch_us_dashboard');
  }
  const resp = await fetch('/api/us-dash');
  if (!resp.ok) {
    throw new Error(`미국 동향 API 요청 실패 (HTTP ${resp.status})`);
  }
  return await resp.json();
}

export async function fetchUsChart(kind, code, period = 'day') {
  if (isTauriEnv()) {
    return await window.__TAURI__.core.invoke('fetch_us_chart', { kind, code, period });
  }
  const qs = new URLSearchParams({ kind, code, period });
  const resp = await fetch(`/api/us-dash/chart?${qs.toString()}`);
  if (!resp.ok) {
    throw new Error(`미국 지수 차트 API 요청 실패 (HTTP ${resp.status})`);
  }
  return await resp.json();
}

export async function fetchUsStocks(sort = 'marketValue') {
  if (isTauriEnv()) {
    return await window.__TAURI__.core.invoke('fetch_us_stocks', { sort });
  }
  const qs = new URLSearchParams({ sort });
  const resp = await fetch(`/api/us-stocks?${qs.toString()}`);
  if (!resp.ok) {
    throw new Error(`미국 주식 목록 API 요청 실패 (HTTP ${resp.status})`);
  }
  return await resp.json();
}

export async function fetchKrStocks(sort = 'marketSum') {
  if (isTauriEnv()) {
    return await window.__TAURI__.core.invoke('fetch_kr_stocks', { sort });
  }
  const qs = new URLSearchParams({ sort });
  const resp = await fetch(`/api/kr-stocks?${qs.toString()}`);
  if (!resp.ok) {
    throw new Error(`국내 주식 목록 API 요청 실패 (HTTP ${resp.status})`);
  }
  return await resp.json();
}

export async function fetchUsEtfs(sort = 'marketCap') {
  if (isTauriEnv()) {
    return await window.__TAURI__.core.invoke('fetch_us_etfs', { sort });
  }
  const qs = new URLSearchParams({ sort });
  const resp = await fetch(`/api/us-etfs?${qs.toString()}`);
  if (!resp.ok) {
    throw new Error(`미국 ETF 목록 API 요청 실패 (HTTP ${resp.status})`);
  }
  return await resp.json();
}

export async function fetchKrEtfs(sort = 'aumDesc') {
  if (isTauriEnv()) {
    return await window.__TAURI__.core.invoke('fetch_kr_etfs', { sort });
  }
  const qs = new URLSearchParams({ sort });
  const resp = await fetch(`/api/kr-etfs?${qs.toString()}`);
  if (!resp.ok) {
    throw new Error(`국내 ETF 목록 API 요청 실패 (HTTP ${resp.status})`);
  }
  return await resp.json();
}

export async function openExternalUrl(url) {
  if (isTauriEnv()) {
    return await window.__TAURI__.core.invoke('open_external_url', { url });
  }
  window.open(url, '_blank', 'noopener,noreferrer');
}

if (isTauriEnv()) {
  document.addEventListener('click', (e) => {
    const anchor = e.target?.closest?.('a[target="_blank"]');
    if (!anchor) return;
    const href = anchor.getAttribute('href');
    if (href && (href.startsWith('https://') || href.startsWith('http://'))) {
      e.preventDefault();
      openExternalUrl(href).catch((err) => console.error('외부 링크 열기 실패:', err));
    }
  });

  window.open = (url) => {
    if (typeof url === 'string' && (url.startsWith('https://') || url.startsWith('http://'))) {
      openExternalUrl(url).catch((err) => console.error('외부 링크 열기 실패:', err));
    }
    return null;
  };
}
