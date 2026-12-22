# N-Denoised — Cross OS 초경량 투기장 시황판
![screenshot](screen.jpg)

## 1. Overview
- **목표:** 광고와 불필요한 UI 잡음을 제거하고, 공개 금융 JSON API 데이터를 정제(Denoise)해 한눈에 파악할 수 있는 초경량 시황판 제공.
- **통합 아키텍처:**
  - **네이티브 앱 (`src-tauri/`):** `Rust + Tauri v2` 단일 코드베이스로 Desktop(Linux `.AppImage`/`.deb`, Windows `.exe`/`.msi`, macOS `.dmg`) 및 Android(`.apk`) 빌드 지원.
  - **로컬 개발/웹 서버 (`dev_server.py`):** Rust Tauri 커맨드와 동일한 JSON 스키마를 반환하는 Python 표준 라이브러리 기반 개발용 프록시 서버(`http://127.0.0.1:8765`).
- **설계 원칙:** 외부 DB 적재나 서버 중계·재배포 없이 클라이언트 로컬 기기에서 직접 공개 API를 호출해 렌더링.

## 2. Tech Stack & App Identity
- **Core Framework:** `Tauri v2` (`src-tauri/`) + `Python 3` Dev Proxy (`dev_server.py`)
- **Backend (`src-tauri/src/lib.rs`):** `Rust` (2021 Edition), `reqwest` (`rustls-tls`, `default-features = false`), `tokio` (`time`, `macros`, `sync`, `rt`), `serde`, `tauri-plugin-opener`
  - Android 크로스 컴파일 시 `openssl-sys` 충돌 방지를 위해 순수 `rustls-tls` 사용.
  - `stock.naver.com` 모바일 리다이렉트(404) 방지를 위해 데스크탑 Chrome `User-Agent` 적용.
  - `#[tauri::command]` 함수들은 `mod commands` 네임스페이스로 분리.
- **Frontend (`src/`):**
  - Zero-build ES Modules (`HTML5`, `CSS3`, `Vanilla JS ES2022+`)
  - Charts: `TradingView Lightweight Charts v4.2.0` (`attributionLogo: false`, Area / Candlestick / Baseline / Histogram)
  - Icons & Theme: `Lucide Icons`, Dark/Light 테마 전환(`localStorage`)
  - Responsive Layout: 데스크탑 다열 그리드, 모바일 햄버거 드로어, Safe-Area(`viewport-fit=cover`) 대응
- **App Identity (`src-tauri/`):**
  - `productName`: `N-Denoised`
  - `identifier`: `com.miniquant.ndenoised`
  - `app-icon.png` (`1024x1024` RGBA 32-bit) 기반 `cargo tauri icon`으로 전 OS 아이콘 세트 자동 생성

## 3. Navigation & Data Endpoints

`src/js/api.js`는 Tauri 환경(`window.__TAURI__.core.invoke`)이면 Rust 커맨드를, 브라우저 환경이면 `dev_server.py`의 `/api/*` 엔드포인트를 호출한다.

메뉴 순서: 시장 지표 → 뉴스 → 국내 동향 → 미국 동향 → 국내 주식 → 미국 주식 → 국내 ETF → 미국 ETF

### 3.1 시장 지표 (`index.js`)
섹션 표시 순서: `환율 (Exchange)` → `에너지 (Energy)` → `금속 (Metals)` → `국채 수익률 (Bond Yields)` → `기준금리 (Policy Rates)`

- **기본 시세 & 카드 차트 (달력 기준 최근 14일 통일)**
  - 상세: `GET https://m.stock.naver.com/front-api/marketIndex/productDetail?category={category}&reutersCode={code}`
  - 일별 시세: `GET https://m.stock.naver.com/front-api/marketIndex/prices?category={category}&reutersCode={code}&page=1`
  - 선물 폴백(`CLcv1`, `DCBc1`, `GCcv1`, `SIcv1`, `HGcv1`): 위 `prices` 엔드포인트가 HTTP 401을 반환하므로 `GET https://m.stock.naver.com/api/chart/foreign/futures/{code}/day?startDateTime=...&endDateTime=...` (최근 30일 조회 후 `KST 오늘 - 14일` 컷오프)로 대체.
  - 업비트(`KRW-USDT`, `USDT-BTC`): `GET https://api.upbit.com/v1/ticker?markets={market}` / `GET https://api.upbit.com/v1/candles/days?market={market}&count=15` (`KST 오늘 - 14일` 컷오프).
- **상세 모달 기간별 차트 (`1일` / `3개월` / `1년` / `5년`)**
  - 고시환율(`FX_USDKRW`, `FX_EURKRW`, `FX_JPYKRW`):
    - `1일`: `GET https://m.stock.naver.com/front-api/chart/marketIndex/exchangeRate/day?currency={USD|EUR|JPY}&bankType=hana`
    - `3개월`/`1년`/`5년`: `GET https://m.stock.naver.com/front-api/chart/marketIndex/exchangeRate/period?currency={USD|EUR|JPY}&bankType=hana&periodType={month|year}&range={3|1|5}`
  - 에너지·금속(`energy`, `metals`):
    - `3개월`/`1년`/`5년`: `GET https://m.stock.naver.com/api/chart/foreign/futures/{code}/{day|week|month}?startDateTime=...&endDateTime=...`
    - `1일`: `LCOcv1`은 기존 `pricesByPeriod` 유지, 비로그인 1분봉이 제공되지 않는 5종(`CLcv1`, `DCBc1`, `GCcv1`, `SIcv1`, `HGcv1`)은 모달에서 `1일` 탭 숨김(`NO_1D_CODES`).
  - 기타(`.DXY`, 국채):
    - `GET https://m.stock.naver.com/front-api/chart/pricesByPeriod?reutersCode={code}&category={category}&chartInfoType={index|governmentBond}&scriptChartType={day|areaMonthThree|areaYear|areaYearFive}`
  - 업비트(`KRW-USDT`, `USDT-BTC`):
    - `GET https://api.upbit.com/v1/candles/{minutes/10|days|weeks|months}?market={market}&count=...`
- **표시 규칙**
  - 차트 선 색상: 전일대비 `trend`가 아닌 표시 기간 시작가 대비 마지막가 추세(`getRangeTrend`) 기준.
  - 등락 배지(`formatChange`):
    - 기준금리(`standardInterest`)처럼 `ratio`가 `-`여도 `change`가 유효하면 `+0.25%p` 형태로 표시.
    - `change`와 `ratio`가 모두 `-` 또는 빈 값인 미제공·미갱신 상태(예: 두바이유 `DCBc1`)는 `보합` 대신 `-` 표시.
    - 폴백 등락 계산은 `abs(diff) > 1e-9`일 때만 덮어쓴다.
  - 국채 수익률(`bond`): `price`만 소수점 2자리 반올림 표시(`formatDisplayPrice`).

| 카테고리 (`category`) | 항목 | 코드 (`reutersCode`) | 비고 |
|---|---|---|---|
| `exchange` | 미국 USD, 유럽 EUR, 일본 JPY(100), 달러인덱스 | `FX_USDKRW`, `FX_EURKRW`, `FX_JPYKRW`, `.DXY` | 하나은행 고시환율(`FX_*`) 및 지수(`.DXY`) |
| `energy` | 테더(USDT), WTI, 브렌트유, 두바이유 | `KRW-USDT`, `CLcv1`, `LCOcv1`, `DCBc1` | 업비트 원화 마켓 및 선물 시세 |
| `metals` | 비트코인(BTC), 국제 금, 은, 구리 | `USDT-BTC`, `GCcv1`, `SIcv1`, `HGcv1` | 업비트 USDT 마켓 및 선물 시세 |
| `bond` | 한국·미국 2/5/10/30년물 국채 | `KR2YT=RR`..`KR30YT=RR`, `US2YT=RR`..`US30YT=RR` | `price` 소수점 2자리 반올림 |
| `standardInterest` | 한국, 미국, 유로, 일본 기준금리 | `KOR`, `USA`, `EUZ`, `JPN` | `nextReleaseDate` 추출, `%p` 등락 표시 |

### 3.2 뉴스 & 경제동향 (`news.js`)
- 각 카테고리별 최신 50건 수신, 본문 크롤링 없이 원문 링크로 바로 이동.

| 구분 | 엔드포인트 (`GET`) | 응답 배열 경로 | 상세 이동 URL 패턴 |
|---|---|---|---|
| 실시간 속보 (`flashnews`) | `https://m.stock.naver.com/front-api/news/category?category=flashnews&pageSize=50&page=1` | `result[]` | `https://n.news.naver.com/mnews/article/{officeId}/{articleId}` |
| 많이 본 뉴스 (`ranknews`) | `https://m.stock.naver.com/front-api/news/category?category=ranknews&pageSize=50&page=1` | `result[]` | `https://n.news.naver.com/mnews/article/{officeId}/{articleId}` |
| 경제동향 (`economicTrend`) | `https://m.stock.naver.com/front-api/moneystory/list?tab=economicTrend&size=50&page=0` | `result.moneyContentList[]` | `https://story.pay.naver.com/content/{id}_{channel.id}_C{category.mainId}` |

### 3.3 국내 동향 (`kr-dash.js`)
- `stock.naver.com` 도메인 호출 시 `Referer: https://stock.naver.com/` 헤더 포함.
- **국내 주요 지수 (4개 카드):** KOSPI, KOSDAQ, 선물(FUT) 1분봉 스파크라인 + 4번째 카드 `연기금 순매수` 1분봉(`BaselineSeries`, 클릭 시 좌축 연기금 일별 순매수 히스토그램 / 우축 코스피 라인 Dual-Axis 1년 일봉 모달).
- **투자자별 매매동향 표 (`.investor-table`):**
  - 기본 탭은 `시간별`(정규장 `09:00~15:35` 필터링)이며 `startIdx` 기반 페이지네이션(최대 20페이지) 지원.
  - KRX `netAmounts` 기관계 합계(`7000`)가 `0`일 때 세부 코드(`1000`, `2000`, `3000`, `3100`, `4000`, `5000`, `6000`) 합산으로 보정하고, `7100` 코드로 `기타법인` 추출.
  - `table-layout: fixed`, `min-width: 820px`, `<colgroup>` 고정 비율(`일자/시각 11%`, `코스피 종가 11%`, `직전대비 15%`, 투자자 7개 열 각 `9%`).
- **주요 엔드포인트:**
  - 투자자별 매매 동향: `https://stock.naver.com/api/domestic/market/trend/{time/daily}?stockExchangeType=KRX&marketType=KOSPI&startIdx={page-1}`
  - 증시자금동향 (최근 20영업일): `https://stock.naver.com/api/domestic/market/trendDeposit`
  - 3대 지수 기본 시세: `https://m.stock.naver.com/api/index/{KOSPI/KOSDAQ/FUT}/basic`
  - 3대 지수 1분봉 차트: `https://api.stock.naver.com/chart/domestic/index/{KOSPI/KOSDAQ/FUT}/minute`
  - 3대 지수 캔들 차트(1년 일봉/3년 주봉/10년 월봉): `https://api.stock.naver.com/chart/domestic/index/{KOSPI/KOSDAQ/FUT}/{day/week/month}?startDateTime=...&endDateTime=...`
  - 코스피/코스닥 투자정보: `https://m.stock.naver.com/api/index/{KOSPI/KOSDAQ}/integration`

### 3.4 미국 동향 (`us-dash.js`)
- **대상 9종 (데스크탑 3열 그리드):**
  - 선물 3종(상단): S&P 500 선물(`EScv1`), 나스닥 100 선물(`NQcv1`), 다우 선물(`YMcv1`)
  - 지수 6종: S&P 500(`.INX`), 나스닥 100(`.NDX`), 다우존스(`.DJI`), 필라델피아 반도체(`.SOX`), 나스닥 종합(`.IXIC`), VIX(`.VIX`)
- **주요 엔드포인트:**
  - 미국 지수 기본 시세: `https://api.stock.naver.com/index/{code}/basic`
  - 미국 지수 차트(일/주/월): `https://api.stock.naver.com/chart/foreign/index/{code}/{day/week/month}?startDateTime=...&endDateTime=...`
  - 미국 선물 기본 시세: `https://api.stock.naver.com/futures/{code}/basic`
  - 미국 선물 차트(일/주/월): `https://m.stock.naver.com/api/chart/foreign/futures/{code}/{day/week/month}?startDateTime=...&endDateTime=...`
- **선물 등락 보완:** `api.stock.naver.com/futures/{code}/basic`의 `compareToPreviousClosePrice`/`fluctuationsRatio`가 빈 값일 때, 일봉 차트 마지막 2개 봉의 종가로 등락폭·등락률·추세를 계산해 채운다. (`abs(diff) > 1e-9`일 때만 덮어쓰기)

### 3.5 국내·미국 주식 및 ETF (`kr-stock.js`, `us-stock.js`, `kr-etf.js`, `us-etf.js`)
- 각 메뉴별 상위 100종목 목록 수신, 키워드 필터링, 전 컬럼 오름/내림차순 정렬, 모바일 상세 링크 제공.

| 메뉴 | 엔드포인트 (`GET`) | 필터 (`sort`) | 모바일 상세 URL |
|---|---|---|---|
| 국내 주식 (`kr-stock.js`) | `https://stock.naver.com/api/domestic/market/stock/default?tradeType=KRX&marketType=ALL&orderType={sort}&startIdx=0&pageSize=100` | `marketSum` (시총), `priceTop` (거래대금) | `https://m.stock.naver.com/domestic/stock/{code}/total` |
| 미국 주식 (`us-stock.js`) | `https://api.stock.naver.com/stock/nation/USA/{sort}?page=1&pageSize=100` | `marketValue` (시총), `priceTop` (거래대금) | `https://m.stock.naver.com/worldstock/stock/{reutersCode}/total` |
| 국내 ETF (`kr-etf.js`) | `https://stock.naver.com/api/stockSecurity/etfs/v3/domestic?listingType={sort}&index=0&size=100` | `aumDesc` (운용자산), `tradingValueDesc` (거래대금) | `https://m.stock.naver.com/domestic/stock/{code}/` |
| 미국 ETF (`us-etf.js`) | `https://stock.naver.com/api/stockSecurity/etfs/v2/foreign?sortType={sort}&sortDirection=desc&index=0&size=100` | `marketCap` (시총), `tradingValue` (거래대금) | `https://m.stock.naver.com/worldstock/etf/{code}/total` |

- **부가 기능:**
  - 미국 주식/ETF: `overMarketPriceInfo` 파싱으로 장외 `현재가(Pre)` / `현재가(After)`와 정규장 `종가` 전환 스위치 지원.
  - 4개 메뉴 공통: `https://stock.naver.com/api/myasset/resources/invest/stock-floor?item_code={code}&size=1` 병렬 조회로 `N등록 평단가`(국내 KRW / 미국 `FX_USDKRW` 환산 USD), `N등록 수익률`, `N등록 투자자` 열 제공.
  - 국내 ETF 로고: 운용사 접두사(`KODEX`, `TIGER`, `ACE`, `RISE`, `SOL` 등) 기반 `logo/etf/StockKRETF{BRAND}.svg` 매핑.

## 4. Security & Permissions (`src-tauri/capabilities/`)
- `capabilities/default.json` 허용 도메인:
  - `https://m.stock.naver.com/*`
  - `https://stock.naver.com/*`
  - `https://api.stock.naver.com/*`

## 5. Cross-OS Build & Release Pipeline (`.github/workflows/build.yml`)
- **트리거:** `workflow_dispatch` (수동 빌드) 또는 `v*` 태그 푸시 (GitHub Releases 자동 발행).
- **Desktop (`build-desktop`):**
  - `ubuntu-24.04`: `N-Denoised_*.AppImage`, `N-Denoised_*.deb`
  - `windows-latest`: `N-Denoised_*.exe` (NSIS), `N-Denoised_*.msi`
  - `macos-latest`: `N-Denoised_*.dmg`
- **Android (`build-android`):**
  - `ubuntu-24.04`에서 `gradle/actions/setup-gradle@v4` 캐시를 적용해 `cargo tauri android init --ci` 및 `cargo tauri android build --apk --target aarch64 --ci`로 Release APK 빌드 후, GitHub Secrets 키스토어로 `zipalign`·`apksigner` 서명한 `N-Denoised-android-arm64.apk` 생성.
- **Release (`release`):**
  - `v*` 태그 푸시 시 4개 플랫폼 산출물을 GitHub Releases에 일괄 첨부.

## 6. Directory Structure
```text
naver-denoised/
├── .github/
│   └── workflows/
│       └── build.yml                 # Desktop(Linux/Win/macOS) + Android CI/Release
├── README.md                         # 프로젝트 명세서
├── dev_server.py                     # 로컬 웹 개발 서버 (http://127.0.0.1:8765)
├── src/                              # Zero-build ES Modules 프론트엔드
│   ├── index.html                    # 메인 UI 엔트리 포인트
│   ├── styles.css                    # 반응형 Dark/Light 테마 스타일
│   └── js/
│       ├── api.js                    # Tauri / dev_server API 어댑터
│       ├── store.js                  # localStorage 테마 상태 관리
│       └── providers/                # 메뉴별 데이터 정제 및 뷰 모듈
│           ├── index.js              # 시장 지표
│           ├── news.js               # 뉴스 & 경제동향
│           ├── kr-dash.js            # 국내 동향
│           ├── us-dash.js            # 미국 동향
│           ├── kr-stock.js           # 국내 주식
│           ├── us-stock.js           # 미국 주식
│           ├── kr-etf.js             # 국내 ETF
│           └── us-etf.js             # 미국 ETF
└── src-tauri/                        # Rust + Tauri v2 네이티브 코어
    ├── Cargo.toml
    ├── Cargo.lock
    ├── tauri.conf.json
    ├── app-icon.png                  # 1024x1024 마스터 아이콘 원본
    ├── icons/                        # OS별 자동 생성 아이콘 세트
    ├── capabilities/
    │   └── default.json
    └── src/
        ├── main.rs
        └── lib.rs
```

## 7. Quick Reference
- 로컬 웹 개발 서버 실행: `python3 dev_server.py` (`http://127.0.0.1:8765`)
- Tauri 로컬 개발 실행: `cargo tauri dev`
- Tauri 로컬 프로덕션 빌드: `cargo tauri build`
- Linux AppImage 실행: `chmod +x N-Denoised_0.1.7_amd64.AppImage && ./N-Denoised_0.1.7_amd64.AppImage`
- Linux DEB 패키지 설치: `sudo apt install ./N-Denoised_0.1.7_amd64.deb`
- GitHub Releases 배포 태그 푸시: `git tag v0.1.8 && git push origin v0.1.8`
