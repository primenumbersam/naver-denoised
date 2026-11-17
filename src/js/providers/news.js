const NEWS_TABS = [
  { key: 'flashnews', label: '실시간 속보', icon: 'zap' },
  { key: 'ranknews', label: '많이 본 뉴스', icon: 'flame' },
  { key: 'economicTrend', label: '경제동향', icon: 'book-open' },
];

let activeNewsTab = 'flashnews';
let searchKeyword = '';

function formatNumber(num) {
  if (typeof num !== 'number') return '';
  return num.toLocaleString();
}

function createNewsCard(item, index) {
  const link = document.createElement('a');
  link.className = 'news-card';
  link.href = item.url;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';

  const top = document.createElement('div');
  top.className = 'news-card-top';

  const metaLeft = document.createElement('div');
  metaLeft.className = 'news-meta-left';

  const rankSpan = document.createElement('span');
  rankSpan.className = 'news-index';
  rankSpan.textContent = String(index + 1);
  metaLeft.appendChild(rankSpan);

  if (item.source) {
    const srcSpan = document.createElement('span');
    srcSpan.className = 'news-source';
    srcSpan.textContent = item.source;
    metaLeft.appendChild(srcSpan);
  }

  if (item.tag && activeNewsTab === 'economicTrend') {
    const tagSpan = document.createElement('span');
    tagSpan.className = 'release-badge';
    tagSpan.textContent = item.tag;
    metaLeft.appendChild(tagSpan);
  }

  const metaRight = document.createElement('div');
  metaRight.className = 'news-meta-right';

  if (typeof item.viewCount === 'number') {
    const viewSpan = document.createElement('span');
    viewSpan.className = 'news-time';
    viewSpan.textContent = `조회 ${formatNumber(item.viewCount)}`;
    metaRight.appendChild(viewSpan);
  }

  if (item.publishedAt) {
    const timeSpan = document.createElement('span');
    timeSpan.className = 'news-time';
    timeSpan.textContent = item.publishedAt;
    metaRight.appendChild(timeSpan);
  }

  const extIcon = document.createElement('i');
  extIcon.setAttribute('data-lucide', 'external-link');
  extIcon.className = 'news-ext-icon';
  metaRight.appendChild(extIcon);

  top.appendChild(metaLeft);
  top.appendChild(metaRight);
  link.appendChild(top);

  const titleEl = document.createElement('h3');
  titleEl.className = 'news-title';
  titleEl.textContent = item.title;
  link.appendChild(titleEl);

  if (item.summary) {
    const summaryEl = document.createElement('p');
    summaryEl.className = 'news-summary';
    summaryEl.textContent = item.summary;
    link.appendChild(summaryEl);
  }

  return link;
}

export function renderNewsView(rootEl, data) {
  rootEl.innerHTML = '';

  const toolbar = document.createElement('div');
  toolbar.className = 'news-toolbar';

  const tabsEl = document.createElement('div');
  tabsEl.className = 'news-tabs';
  tabsEl.setAttribute('role', 'tablist');

  for (const tab of NEWS_TABS) {
    const count = Array.isArray(data?.[tab.key]) ? data[tab.key].length : 0;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `news-tab${activeNewsTab === tab.key ? ' active' : ''}`;
    btn.innerHTML = `<i data-lucide="${tab.icon}"></i><span>${tab.label}</span><span class="news-tab-count">${count}</span>`;
    btn.addEventListener('click', () => {
      activeNewsTab = tab.key;
      renderNewsView(rootEl, data);
    });
    tabsEl.appendChild(btn);
  }

  const searchWrap = document.createElement('div');
  searchWrap.className = 'news-search-wrap';
  searchWrap.innerHTML = `<i data-lucide="search"></i>`;
  const searchInput = document.createElement('input');
  searchInput.type = 'search';
  searchInput.className = 'news-search-input';
  searchInput.placeholder = '제목·언론사 필터...';
  searchInput.value = searchKeyword;
  searchWrap.appendChild(searchInput);

  toolbar.appendChild(tabsEl);
  toolbar.appendChild(searchWrap);
  rootEl.appendChild(toolbar);

  const listEl = document.createElement('div');
  listEl.className = 'news-list';
  rootEl.appendChild(listEl);

  function renderList() {
    listEl.innerHTML = '';
    const items = Array.isArray(data?.[activeNewsTab]) ? data[activeNewsTab] : [];
    const q = searchKeyword.trim().toLowerCase();
    const filtered = q
      ? items.filter((item) => {
          const hay = `${item.title} ${item.source} ${item.summary} ${item.tag}`.toLowerCase();
          return hay.includes(q);
        })
      : items;

    if (filtered.length === 0) {
      listEl.innerHTML = `<div class="state-banner">표시할 기사가 없습니다.</div>`;
    } else {
      for (let i = 0; i < filtered.length; i++) {
        listEl.appendChild(createNewsCard(filtered[i], i));
      }
    }

    if (window.lucide) {
      window.lucide.createIcons();
    }
  }

  searchInput.addEventListener('input', (e) => {
    searchKeyword = e.target.value;
    renderList();
  });

  renderList();
}
