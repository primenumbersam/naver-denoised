# N-Denoised — Cross OS 초경량 투기장 시황판
![screenshot](screen.jpg)

## 1. Overview
- **목표:** 광고와 불필요한 UI 잡음을 제거하고, 공개 금융 JSON API 데이터를 정제(Denoise)해 한눈에 파악할 수 있는 초경량 시황판 제공.
- **통합 아키텍처:**
  - **네이티브 앱 (`src-tauri/`):** `Rust + Tauri v2` 단일 코드베이스로 Desktop(Linux `.AppImage`/`.deb`, Windows `.exe`/`.msi`, macOS `.dmg`) 및 Android(`.apk`) 빌드 지원.
  - **로컬 개발/웹 서버 (`dev_server.py`):** Rust Tauri 커맨드와 동일한 JSON 스키마를 반환하는 Python 표준 라이브러리 기반 개발용 프록시 서버(`http://127.0.0.1:8765`).
- **보안/법적 설계 원칙:** 외부 DB 적재나 서버 중계·재배포 없이 클라이언트 로컬 기기에서 직접 공개 API를 호출해 렌더링.

## 2. Tech Stack
- **Core Framework:** `Tauri v2` (`src-tauri/`) + `Python 3` Dev Proxy (`dev_server.py`)
- **Backend (`src-tauri/src/lib.rs`):** `Rust` (2021 Edition), `reqwest` (`rustls-tls`, `default-features = false`), `tokio` (`time`, `macros`, `sync`, `rt`), `serde`, `tauri-plugin-opener`
  - Android 크로스 컴파일 시 `openssl-sys` 의존성 충돌을 방지하기 위해 `reqwest`의 `default-tls`를 비활성화하고 순수 `rustls-tls`를 사용한다.
  - `stock.naver.com` 모바일 리다이렉트(404) 방지를 위해 데스크탑 Chrome `User-Agent`를 사용한다.
  - `#[tauri::command]` 함수들은 `mod commands` 네임스페이스로 분리되어 Tauri v2 매크로와 충돌 없이 컴파일된다.
- **Frontend (`src/`):**
  - Zero-build ES Modules (`HTML5`, `CSS3`, `Vanilla JS ES2022+`)
  - Charts: `TradingView Lightweight Charts v4.2.0` (`attributionLogo: false`, Area & Candlestick)
  - Icons & Theme: `Lucide Icons`, Dark/Light 테마 전환(`localStorage`)
  - Responsive Layout: 데스크탑 다열 그리드 / 모바일 햄버거 메뉴 및 컴팩트 테이블
- **App Identity & Icons (`src-tauri/`):**
  - `productName`: `N-Denoised` (공백 없는 파일명 접두사로 번들 생성)
  - `identifier`: `com.miniquant.ndenoised`
  - `app-icon.png` (`1024x1024` RGBA 32-bit 마스터 아이콘) 기반으로 `cargo tauri icon`을 통해 Windows(`.ico`), macOS(`.icns`), Linux(`.png`), Android(`mipmap-*`) 아이콘 세트를 자동 생성한다.

## 3. Data Flow & API Endpoints

`src/js/api.js`가 Tauri 환경(`window.__TAURI__.core.invoke`)이면 Rust 커맨드를, 일반 브라우저 환경이면 `dev_server.py`의 `/api/*` 엔드포인트를 호출한다.

### 3.1 Phase 1: 시장 지표 (`index.js`)
- **기본 시세 & 10일 추이**
  - 상세: `GET https://m.stock.naver.com/front-api/marketIndex/productDetail?category={category}&reutersCode={code}`
  - 일별 시세: `GET https://m.stock.naver.com/front-api/marketIndex/prices?category={category}&reutersCode={code}&page=1`
- **상세 모달 기간별 차트 (`1일` / `3개월` / `1년` / `5년`)**
  - 고시환율(`FX_USDKRW`, `FX_EURKRW`, `FX_JPYKRW`):
    - 1일: `GET https://m.stock.naver.com/front-api/chart/marketIndex/exchangeRate/day?currency={USD|EUR|JPY}&bankType=hana`
    - 3개월/1년/5년: `GET https://m.stock.naver.com/front-api/chart/marketIndex/exchangeRate/period?currency={USD|EUR|JPY}&bankType=hana&periodType={month|year}&range={3|1|5}`
  - 그 외(`.DXY`, 국채, 에너지, 금속):
    - `GET https://m.stock.naver.com/front-api/chart/pricesByPeriod?reutersCode={code}&category={category}&chartInfoType={index|governmentBond|futures}&scriptChartType={day|areaMonthThree|areaYear|areaYearFive}`
  - 업비트 가상자산(`KRW-USDT`, `USDT-BTC`):
    - 현재가 & 10일 추이: `GET https://api.upbit.com/v1/ticker?markets={market}` / `GET https://api.upbit.com/v1/candles/days?market={market}&count=10`
    - 모달 차트(`1일`/`3개월`/`1년`/`5년`): `https://api.upbit.com/v1/candles/{minutes/10|days|weeks|months}?market={market}&count=...`

| 카테고리 (`category`) | 항목 | 코드 (`reutersCode`) | 비고 |
|---|---|---|---|
| `exchange` | 달러인덱스, 미국 USD, 유럽 EUR, 일본 JPY(100) | `.DXY`, `FX_USDKRW`, `FX_EURKRW`, `FX_JPYKRW` | 하나은행 고시환율(`FX_*`) 및 지수(`.DXY`) |
| `bond` | 한국·미국 2/5/10/30년물 국채 | `KR2YT=RR`..`KR30YT=RR`, `US2YT=RR`..`US30YT=RR` | 일별 시세 및 기간별 차트 |
| `standardInterest` | 한국, 미국, 유로, 일본 기준금리 | `KOR`, `USA`, `EUZ`, `JPN` | `nextReleaseDate`(다음 발표일) 추출 |
| `energy` | WTI, 브렌트유, 두바이유, 테더(USDT) | `CLcv1`, `LCOcv1`, `DCBc1`, `KRW-USDT` | 선물 시세 및 업비트 원화 마켓 시세 |
| `metals` | 국제 금, 은, 구리, 비트코인(BTC) | `GCcv1`, `SIcv1`, `HGcv1`, `USDT-BTC` | 선물 시세 및 업비트 USDT 마켓 시세 |

### 3.2 Phase 2: 뉴스 & 경제동향 (`news.js`)
- 각 카테고리별 최신 50개 목록만 수신하며 본문 크롤링 없이 원문 링크로 바로 이동한다.

| 구분 | 엔드포인트 (`GET`) | 응답 배열 경로 | 상세 이동 URL 패턴 |
|---|---|---|---|
| 실시간 속보 (`flashnews`) | `https://m.stock.naver.com/front-api/news/category?category=flashnews&pageSize=50&page=1` | `result[]` | `https://n.news.naver.com/mnews/article/{officeId}/{articleId}` |
| 많이 본 뉴스 (`ranknews`) | `https://m.stock.naver.com/front-api/news/category?category=ranknews&pageSize=50&page=1` | `result[]` | `https://n.news.naver.com/mnews/article/{officeId}/{articleId}` |
| 경제동향 (`economicTrend`) | `https://m.stock.naver.com/front-api/moneystory/list?tab=economicTrend&size=50&page=0` | `result.moneyContentList[]` | `https://story.pay.naver.com/content/{id}_{channel.id}_C{category.mainId}` |

### 3.3 Phase 3: 국내 동향 (`kr-dash.js`)
- `stock.naver.com` 도메인 호출 시 `Referer: https://stock.naver.com/` 헤더 포함.
- KRX `netAmounts`의 기관계 합계(`7000`)가 `0`으로 반환되는 경우를 보정해 기관 세부 코드(`1000`, `2000`, `3000`, `3100`, `4000`, `5000`, `6000`) 합산으로 기관계 순매수를 산출하고, `7100` 코드로 `기타법인`을 추출한다.
- 투자자별 매매동향 표는 `시간별` 탭을 기본으로 표시하며 `startIdx` 기반 페이지네이션(최대 20페이지)을 지원한다. `시간별` 탭은 정규장(`09:00~15:35`) 레코드만 필터링한다.
- 국내 주요 지수 섹션의 4번째 카드로 `연기금 순매수` 1분봉(`BaselineSeries`) 카드를 배치하며, 클릭 시 좌축 연기금 일별 순매수(히스토그램)·우축 코스피 지수(라인) Dual-Axis 1년 일봉 모달을 제공한다.

- **투자자별 매매 동향 (시간별/일자별, KRX 코스피 억원 단위 환산):**
  `https://stock.naver.com/api/domestic/market/trend/{time/daily}?stockExchangeType=KRX&marketType=KOSPI&startIdx={page-1}`
- **증시자금동향 (예탁금/신용/수익증권, 최근 20영업일):**
  `https://stock.naver.com/api/domestic/market/trendDeposit`
- **3대 지수 기본 시세 (현재가 및 등락):**
  `https://m.stock.naver.com/api/index/{KOSPI/KOSDAQ/FUT}/basic`
- **3대 지수 1일 1분봉 차트 (카드 스파크라인 & 모달 1분봉):**
  `https://api.stock.naver.com/chart/domestic/index/{KOSPI/KOSDAQ/FUT}/minute`
- **3대 지수 캔들 차트 (1년 일봉 / 3년 주봉 / 10년 월봉):**
  `https://api.stock.naver.com/chart/domestic/index/{KOSPI/KOSDAQ/FUT}/{day/week/month}?startDateTime=...&endDateTime=...`
- **코스피/코스닥 투자정보 (투자자·프로그램·등락종목):**
  `https://m.stock.naver.com/api/index/{KOSPI/KOSDAQ}/integration`

### 3.4 Phase 4: 미국 동향 (`us-dash.js`)
- **대상 9종 (데스크탑 3열 그리드):**
  - 지수 6종: S&P 500(`.INX`), 나스닥 100(`.NDX`), 다우존스(`.DJI`), 필라델피아 반도체(`.SOX`), 나스닥 종합(`.IXIC`), VIX(`.VIX`)
  - 선물 3종: S&P 500 선물(`EScv1`), 나스닥 100 선물(`NQcv1`), 다우 선물(`YMcv1`)
- **미국 지수 기본 시세 (6종):**
  `https://api.stock.naver.com/index/{code}/basic`
- **미국 지수 차트 (1년 일봉 / 3년 주봉 / 10년 월봉):**
  `https://api.stock.naver.com/chart/foreign/index/{code}/{day/week/month}?startDateTime=...&endDateTime=...`
- **미국 선물 기본 시세 (3종):**
  `https://api.stock.naver.com/futures/{code}/basic`
- **미국 선물 차트 (1년 일봉 / 3년 주봉 / 10년 월봉):**
  `https://m.stock.naver.com/api/chart/foreign/futures/{code}/{day/week/month}?startDateTime=...&endDateTime=...`

### 3.5 Phase 5~8: 국내·미국 주식 및 ETF (`kr-etf.js`, `kr-stock.js`, `us-etf.js`, `us-stock.js`)
- 각 메뉴별 상위 100종목 목록을 수신하며 키워드 필터링, 모바일 전용 상세 페이지 바로가기 링크를 제공한다.

| 메뉴 | 엔드포인트 (`GET`) | 필터 (`sort`) | 모바일 상세 URL |
|---|---|---|---|
| 국내 ETF (`kr-etf.js`) | `https://stock.naver.com/api/stockSecurity/etfs/v3/domestic?listingType={sort}&index=0&size=100` | `aumDesc` (운용자산/시총), `tradingValueDesc` (거래대금) | `https://m.stock.naver.com/domestic/stock/{code}/` |
| 국내 주식 (`kr-stock.js`) | `https://stock.naver.com/api/domestic/market/stock/default?tradeType=KRX&marketType=ALL&orderType={sort}&startIdx=0&pageSize=100` | `marketSum` (시가총액), `priceTop` (거래대금) | `https://m.stock.naver.com/domestic/stock/{code}/total` |
| 미국 ETF (`us-etf.js`) | `https://stock.naver.com/api/stockSecurity/etfs/v2/foreign?sortType={sort}&sortDirection=desc&index=0&size=100` | `marketCap` (시가총액), `tradingValue` (거래대금) | `https://m.stock.naver.com/worldstock/etf/{code}/total` |
| 미국 주식 (`us-stock.js`) | `https://api.stock.naver.com/stock/nation/USA/{sort}?page=1&pageSize=100` | `marketValue` (시가총액), `priceTop` (거래대금) | `https://m.stock.naver.com/worldstock/stock/{reutersCode}/total` |

- **부가 기능:**
  - 미국 주식/ETF는 `overMarketPriceInfo`를 파싱해 장외 개장 시 `현재가(Pre)` / `현재가(After)`와 정규장 `종가` 전환 스위치 지원.
  - 국내/미국 주식 및 ETF 4개 메뉴 모두 `https://stock.naver.com/api/myasset/resources/invest/stock-floor?item_code={code}&size=1`을 병렬 조회해 `N등록 평단가`(국내 KRW / 미국 `FX_USDKRW` 환율 기반 USD), `N등록 수익률`((표시 가격 - N등록 평단가) / N등록 평단가 × 100), `N등록 투자자` 열을 제공한다.
  - 국내 ETF 로고는 운용사 브랜드 접두사(`KODEX`, `TIGER`, `ACE`, `RISE`, `SOL` 등) 기반 `logo/etf/StockKRETF{BRAND}.svg` 매핑 적용.
  - `kr-stock.js`, `kr-etf.js`, `us-stock.js`, `us-etf.js` 전 메뉴 테이블 헤더 클릭 오름차순/내림차순 정렬 지원.

## 4. Security & Permissions (`src-tauri/capabilities/`)
- `capabilities/default.json` 허용 도메인:
  - `https://m.stock.naver.com/*`
  - `https://stock.naver.com/*`
  - `https://api.stock.naver.com/*`

## 5. Cross-OS Build & Release Pipeline (`.github/workflows/build.yml`)
- **트리거:** `workflow_dispatch` (수동 테스트 빌드) 또는 `v*` 태그 푸시 (GitHub Releases 자동 발행).
- **Desktop (`build-desktop`):**
  - `ubuntu-24.04`: `N-Denoised_*.AppImage`, `N-Denoised_*.deb`
  - `windows-latest`: `N-Denoised_*.exe` (NSIS), `N-Denoised_*.msi`
  - `macos-latest`: `N-Denoised_*.dmg`
- **Android (`build-android`):**
  - `ubuntu-24.04` 환경에서 `gradle/actions/setup-gradle@v4` 캐시를 적용해 `cargo tauri android init --ci` 및 `cargo tauri android build --apk --target aarch64 --ci`로 Release APK를 빌드하고, GitHub Secrets 키스토어로 `zipalign`·`apksigner` 서명한 `N-Denoised-android-arm64.apk`를 생성한다.
- **Release (`release`):**
  - `v*` 태그 푸시 시 위 4개 플랫폼의 산출물을 모아 GitHub Releases에 자동 첨부한다.

## 6. Implementation Status
- [x] **Dual Backend (`src-tauri/src/lib.rs`, `dev_server.py`):** 8개 메뉴 전체 API 프록시 및 Rust Tauri 커맨드 구현 (`cargo check` 및 로컬 `cargo tauri dev` 검증 완료)
- [x] **Responsive UI (`src/index.html`, `src/styles.css`):** 데스크탑/모바일 반응형 레이아웃, 햄버거 메뉴, Dark/Light 테마 전환
- [x] **Phase 1~4 대시보드 (`index.js`, `news.js`, `kr-dash.js`, `us-dash.js`):** 시황 카드, 기간별 Area/Candlestick 상세 차트, 뉴스/경제동향, 국내/미국 증시 동향
- [x] **Phase 5~8 종목/ETF 랭킹 (`kr-etf.js`, `kr-stock.js`, `us-etf.js`, `us-stock.js`):** 시총/거래대금 상위 100종목 테이블, 헤더 정렬, 장외 시세 토글, 모바일 상세 링크
- [x] **App Icon & Cross-OS CI (`src-tauri/icons/`, `.github/workflows/build.yml`):** 멀티 플랫폼 아이콘 세트 생성 및 Linux/Windows/macOS/Android GitHub Actions 빌드 파이프라인 검증

## 7. Directory Structure
```text
naver-denoised/
├── .github/
│   └── workflows/
│       └── build.yml                 # Desktop(Linux/Win/macOS) + Android CI/Release 파이프라인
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
│           ├── kr-etf.js             # 국내 ETF
│           ├── kr-stock.js           # 국내 주식
│           ├── us-etf.js             # 미국 ETF
│           └── us-stock.js           # 미국 주식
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

## 8. Quick Reference
- 로컬 웹 개발 서버 실행: `python3 dev_server.py` (`http://127.0.0.1:8765`)
- Tauri 로컬 개발 실행: `cargo tauri dev`
- Tauri 로컬 프로덕션 빌드: `cargo tauri build`
- Linux AppImage 실행: `chmod +x N-Denoised_0.1.0_amd64.AppImage && ./N-Denoised_0.1.0_amd64.AppImage`
- Linux DEB 패키지 설치: `sudo apt install ./N-Denoised_0.1.0_amd64.deb`
- GitHub Releases 배포 태그 푸시: `git tag v0.1.0 && git push origin v0.1.0`
