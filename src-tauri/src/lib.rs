mod commands {
use serde::Serialize;
use serde_json::Value;
use std::collections::BTreeMap;
use std::time::Duration;

#[derive(Serialize, Clone)]
#[serde(rename_all = "camelCase")]
pub struct HistoryPoint {
    pub time: String,
    pub value: f64,
}

#[derive(Serialize, Clone)]
#[serde(rename_all = "camelCase")]
pub struct MarketItem {
    pub category: String,
    pub code: String,
    pub name: String,
    pub price: String,
    pub change: String,
    pub ratio: String,
    pub trend: String,
    pub unit: String,
    pub traded_at: String,
    pub market_status: String,
    pub next_release_date: Option<String>,
    pub description: Option<String>,
    pub history: Vec<HistoryPoint>,
}

#[derive(Serialize, Clone)]
#[serde(rename_all = "camelCase")]
pub struct ChartPoint {
    pub time: Value,
    pub label: String,
    pub value: f64,
    pub open: Option<f64>,
    pub high: Option<f64>,
    pub low: Option<f64>,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ChartSeriesResponse {
    pub category: String,
    pub code: String,
    pub range: String,
    pub is_intraday: bool,
    pub points: Vec<ChartPoint>,
}

#[derive(Serialize, Clone)]
#[serde(rename_all = "camelCase")]
pub struct NewsItem {
    pub id: String,
    pub title: String,
    pub summary: String,
    pub source: String,
    pub published_at: String,
    pub url: String,
    pub tag: String,
    pub view_count: Option<i64>,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct NewsFeedResponse {
    pub flashnews: Vec<NewsItem>,
    pub ranknews: Vec<NewsItem>,
    pub economic_trend: Vec<NewsItem>,
}

#[derive(Serialize, Clone)]
#[serde(rename_all = "camelCase")]
pub struct OhlcvPoint {
    pub time: Value,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub label: Option<String>,
    pub open: f64,
    pub high: f64,
    pub low: f64,
    pub close: f64,
    pub volume: i64,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct KrIndexChartResponse {
    pub code: String,
    pub period: String,
    pub points: Vec<OhlcvPoint>,
}

#[derive(Serialize, Clone)]
#[serde(rename_all = "camelCase")]
pub struct KrIndexCard {
    pub code: String,
    pub name: String,
    pub price: String,
    pub change: String,
    pub ratio: String,
    pub trend: String,
    pub traded_at: String,
    pub market_status: String,
    pub integration: Option<Value>,
    pub history: Vec<OhlcvPoint>,
}

#[derive(Serialize, Clone)]
#[serde(rename_all = "camelCase")]
pub struct InvestorTrendRow {
    pub bizdate: String,
    pub time: Option<String>,
    pub personal: i64,
    pub foreign: i64,
    pub institution: i64,
    pub financial: i64,
    pub trust: i64,
    pub pension: i64,
    pub etc_corp: i64,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct InvestorTrendSet {
    pub time: Vec<InvestorTrendRow>,
    pub daily: Vec<InvestorTrendRow>,
    pub time_total_pages: usize,
    pub daily_total_pages: usize,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct KrInvestorPageResponse {
    pub kind: String,
    pub page: usize,
    pub total_pages: usize,
    pub rows: Vec<InvestorTrendRow>,
}

#[derive(Serialize, Clone)]
#[serde(rename_all = "camelCase")]
pub struct PensionDailyPoint {
    pub time: String,
    pub value: i64,
}

#[derive(Serialize, Clone)]
#[serde(rename_all = "camelCase")]
pub struct DepositTrendRow {
    pub bizdate: String,
    pub customer_deposit: Option<f64>,
    pub customer_deposit_diff: Option<f64>,
    pub credit_loan: Option<f64>,
    pub credit_loan_diff: Option<f64>,
    pub stock_fund: Option<f64>,
    pub stock_fund_diff: Option<f64>,
    pub bond_fund: Option<f64>,
    pub bond_fund_diff: Option<f64>,
    pub mixed_fund: Option<f64>,
    pub mixed_fund_diff: Option<f64>,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct KrDashboardResponse {
    pub indices: Vec<KrIndexCard>,
    pub investor_trend: InvestorTrendSet,
    pub deposit_trend: Vec<DepositTrendRow>,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct UsChartResponse {
    pub kind: String,
    pub code: String,
    pub period: String,
    pub points: Vec<OhlcvPoint>,
}

#[derive(Serialize, Clone)]
#[serde(rename_all = "camelCase")]
pub struct UsCard {
    pub kind: String,
    pub code: String,
    pub name: String,
    pub price: String,
    pub change: String,
    pub ratio: String,
    pub trend: String,
    pub traded_at: String,
    pub market_status: String,
    pub history: Vec<OhlcvPoint>,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct UsDashboardResponse {
    pub indices: Vec<UsCard>,
    pub futures: Vec<UsCard>,
}

#[derive(Serialize, Clone)]
#[serde(rename_all = "camelCase")]
pub struct OverMarketInfo {
    pub session: String,
    pub status: String,
    pub price: String,
    pub change: String,
    pub ratio: String,
    pub trend: String,
}

#[derive(Serialize, Clone)]
#[serde(rename_all = "camelCase")]
pub struct UsStockItem {
    pub rank: usize,
    pub reuters_code: String,
    pub symbol_code: String,
    pub name: String,
    pub logo_url: String,
    pub sector: String,
    pub exchange: String,
    pub price: String,
    pub change: String,
    pub ratio: String,
    pub trend: String,
    pub over_market: Option<OverMarketInfo>,
    pub trading_value: String,
    pub market_cap: String,
    pub avg_price_usd: String,
    pub investor_count: Option<i64>,
    pub url: String,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct UsStocksResponse {
    pub sort: String,
    pub total_count: usize,
    pub items: Vec<UsStockItem>,
}

#[derive(Serialize, Clone)]
#[serde(rename_all = "camelCase")]
pub struct KrStockItem {
    pub rank: usize,
    pub code: String,
    pub name: String,
    pub market: String,
    pub logo_url: String,
    pub price: String,
    pub change: String,
    pub ratio: String,
    pub trend: String,
    pub trading_value: String,
    pub market_cap: String,
    pub per: String,
    pub pbr: String,
    pub avg_price_krw: String,
    pub investor_count: Option<i64>,
    pub url: String,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct KrStocksResponse {
    pub sort: String,
    pub total_count: usize,
    pub items: Vec<KrStockItem>,
}

#[derive(Serialize, Clone)]
#[serde(rename_all = "camelCase")]
pub struct UsEtfItem {
    pub rank: usize,
    pub reuters_code: String,
    pub symbol_code: String,
    pub name: String,
    pub logo_url: String,
    pub category: String,
    pub exchange: String,
    pub price: String,
    pub change: String,
    pub ratio: String,
    pub trend: String,
    pub over_market: Option<OverMarketInfo>,
    pub trading_value: String,
    pub market_cap: String,
    pub avg_price_usd: String,
    pub investor_count: Option<i64>,
    pub url: String,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct UsEtfsResponse {
    pub sort: String,
    pub total_count: usize,
    pub items: Vec<UsEtfItem>,
}

#[derive(Serialize, Clone)]
#[serde(rename_all = "camelCase")]
pub struct KrEtfItem {
    pub rank: usize,
    pub code: String,
    pub name: String,
    pub market: String,
    pub logo_url: String,
    pub price: String,
    pub change: String,
    pub ratio: String,
    pub trend: String,
    pub trading_value: String,
    pub market_cap: String,
    pub category: String,
    pub avg_price_krw: String,
    pub investor_count: Option<i64>,
    pub url: String,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct KrEtfsResponse {
    pub sort: String,
    pub total_count: usize,
    pub items: Vec<KrEtfItem>,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct MarketCategories {
    pub exchange: Vec<MarketItem>,
    pub bond: Vec<MarketItem>,
    pub standard_interest: Vec<MarketItem>,
    pub energy: Vec<MarketItem>,
    pub metals: Vec<MarketItem>,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct MarketIndexResponse {
    pub categories: MarketCategories,
}

fn build_client() -> Result<reqwest::Client, String> {
    reqwest::Client::builder()
        .timeout(Duration::from_secs(10))
        .user_agent("Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36")
        .build()
        .map_err(|e| e.to_string())
}

async fn fetch_json_with_referer(
    client: &reqwest::Client,
    url: &str,
    referer: &str,
) -> Result<Value, String> {
    let resp = client
        .get(url)
        .header("Referer", referer)
        .send()
        .await
        .map_err(|e| e.to_string())?;

    if !resp.status().is_success() {
        return Err(format!("HTTP {} for {}", resp.status(), url));
    }

    resp.json::<Value>().await.map_err(|e| e.to_string())
}

async fn fetch_json(client: &reqwest::Client, url: &str) -> Result<Value, String> {
    fetch_json_with_referer(client, url, "https://m.stock.naver.com/").await
}

fn parse_number(s: &str) -> Option<f64> {
    s.replace(',', "").trim().parse::<f64>().ok()
}

fn extract_history(prices_json: Option<Value>) -> Vec<HistoryPoint> {
    let mut map: BTreeMap<String, f64> = BTreeMap::new();
    if let Some(json) = prices_json {
        if let Some(arr) = json.get("result").and_then(|v| v.as_array()) {
            for row in arr {
                let date_raw = row.get("localTradedAt").and_then(|v| v.as_str()).unwrap_or("");
                let price_raw = row.get("closePrice").and_then(|v| v.as_str()).unwrap_or("");
                if date_raw.len() >= 10 {
                    if let Some(val) = parse_number(price_raw) {
                        map.insert(date_raw[..10].to_string(), val);
                    }
                }
            }
        }
    }
    map.into_iter()
        .map(|(time, value)| HistoryPoint { time, value })
        .collect()
}

fn extract_next_release(detail: &Value) -> Option<String> {
    detail
        .get("marketIndexTotalInfos")
        .and_then(|v| v.as_array())
        .and_then(|arr| {
            arr.iter().find_map(|info| {
                if info.get("code").and_then(|c| c.as_str()) == Some("nextReleaseDate") {
                    info.get("value").and_then(|v| v.as_str()).map(|s| s.to_string())
                } else {
                    None
                }
            })
        })
}

async fn fetch_single_item(
    client: &reqwest::Client,
    category: &str,
    code: &str,
    with_prices: bool,
) -> Option<MarketItem> {
    let detail_url = format!(
        "https://m.stock.naver.com/front-api/marketIndex/productDetail?category={}&reutersCode={}",
        category, code
    );
    let detail_json = fetch_json(client, &detail_url).await.ok()?;
    let result = detail_json.get("result")?;

    let mut history = if with_prices {
        let prices_url = format!(
            "https://m.stock.naver.com/front-api/marketIndex/prices?category={}&reutersCode={}&page=1",
            category, code
        );
        extract_history(fetch_json(client, &prices_url).await.ok())
    } else {
        Vec::new()
    };

    let is_futures_cat = category == "energy" || category == "metals";
    if with_prices && is_futures_cat && history.is_empty() {
        let (start_dt, end_dt) = kst_date_range(30);
        let fallback_url = format!(
            "https://m.stock.naver.com/api/chart/foreign/futures/{}/day?startDateTime={}&endDateTime={}",
            code, start_dt, end_dt
        );
        if let Ok(arr_json) =
            fetch_json_with_referer(client, &fallback_url, "https://m.stock.naver.com/").await
        {
            if let Some(arr) = arr_json.as_array() {
                let mut map: BTreeMap<String, f64> = BTreeMap::new();
                for row in arr {
                    if let (Some(d), Some(v)) = (
                        row.get("localDate").and_then(|v| v.as_str()).and_then(format_yyyymmdd),
                        parse_json_f64(row.get("closePrice")),
                    ) {
                        map.insert(d, v);
                    }
                }
                history = map
                    .into_iter()
                    .map(|(time, value)| HistoryPoint { time, value })
                    .collect();
            }
        }
    }

    let price = result
        .get("closePrice")
        .and_then(|v| v.as_str())
        .unwrap_or("-")
        .to_string();
    let mut change = result
        .get("fluctuations")
        .and_then(|v| v.as_str())
        .unwrap_or("0")
        .to_string();
    let mut ratio = result
        .get("fluctuationsRatio")
        .and_then(|v| v.as_str())
        .unwrap_or("0")
        .to_string();
    let mut trend = result
        .get("fluctuationsType")
        .and_then(|t| t.get("name"))
        .and_then(|v| v.as_str())
        .unwrap_or("UNCHANGED")
        .to_string();

    let missing_change = matches!(change.trim(), "" | "-") || matches!(ratio.trim(), "" | "-");
    if is_futures_cat && missing_change && history.len() >= 2 {
        let prev = history[history.len() - 2].value;
        let cur = history[history.len() - 1].value;
        if prev != 0.0 {
            let diff = cur - prev;
            if diff.abs() > 1e-9 {
                let pct = (diff / prev) * 100.0;
                let decimals = price
                    .split('.')
                    .nth(1)
                    .map(|f| f.len().clamp(2, 4))
                    .unwrap_or(2);
                change = format_comma_f64(diff, decimals);
                ratio = format!("{:.2}", pct);
                trend = if diff > 0.0 { "RISING" } else { "FALLING" }.to_string();
            }
        }
    }

    let cutoff = format_yyyymmdd(&kst_date_range(14).0).unwrap_or_default();
    let history = history
        .into_iter()
        .filter(|pt| pt.time >= cutoff)
        .collect();

    Some(MarketItem {
        category: category.to_string(),
        code: result
            .get("reutersCode")
            .and_then(|v| v.as_str())
            .unwrap_or(code)
            .to_string(),
        name: result
            .get("name")
            .and_then(|v| v.as_str())
            .unwrap_or(code)
            .to_string(),
        price,
        change,
        ratio,
        trend,
        unit: result
            .get("unit")
            .and_then(|v| v.as_str())
            .unwrap_or("")
            .to_string(),
        traded_at: result
            .get("localTradedAt")
            .and_then(|v| v.as_str())
            .unwrap_or("")
            .to_string(),
        market_status: result
            .get("marketStatus")
            .and_then(|v| v.as_str())
            .unwrap_or("")
            .to_string(),
        next_release_date: extract_next_release(result),
        description: result
            .get("description")
            .and_then(|v| v.as_str())
            .map(|s| s.to_string()),
        history,
    })
}

async fn fetch_category_chunked(
    client: &reqwest::Client,
    category: &str,
    codes: &[&str],
    with_prices: bool,
) -> Vec<MarketItem> {
    let mut items = Vec::with_capacity(codes.len());
    for chunk in codes.chunks(4) {
        let mut handles = Vec::with_capacity(chunk.len());
        for &code in chunk {
            let c = client.clone();
            let cat = category.to_string();
            let cd = code.to_string();
            handles.push(tokio::spawn(async move {
                fetch_single_item(&c, &cat, &cd, with_prices).await
            }));
        }
        for handle in handles {
            if let Ok(Some(item)) = handle.await {
                items.push(item);
            }
        }
        tokio::time::sleep(Duration::from_millis(80)).await;
    }
    items
}

fn format_comma_f64(val: f64, decimals: usize) -> String {
    let neg = val < 0.0;
    let abs_str = format!("{:.*}", decimals, val.abs());
    let mut parts = abs_str.splitn(2, '.');
    let int_part = parts.next().unwrap_or("0");
    let frac_part = parts.next();
    let mut rev_int = String::with_capacity(int_part.len() + int_part.len() / 3);
    for (idx, ch) in int_part.chars().rev().enumerate() {
        if idx > 0 && idx % 3 == 0 {
            rev_int.push(',');
        }
        rev_int.push(ch);
    }
    let formatted_int: String = rev_int.chars().rev().collect();
    let sign = if neg { "-" } else { "" };
    match frac_part {
        Some(f) if !f.is_empty() => format!("{}{}.{}", sign, formatted_int, f),
        _ => format!("{}{}", sign, formatted_int),
    }
}

async fn fetch_upbit_market_item(
    client: &reqwest::Client,
    category: &str,
    market: &str,
    name: &str,
    unit: &str,
    description: &str,
) -> Option<MarketItem> {
    let ticker_url = format!("https://api.upbit.com/v1/ticker?markets={}", market);
    let candles_url = format!(
        "https://api.upbit.com/v1/candles/days?market={}&count=15",
        market
    );
    let (ticker_res, candles_res) = tokio::join!(
        fetch_json_with_referer(client, &ticker_url, "https://upbit.com/"),
        fetch_json_with_referer(client, &candles_url, "https://upbit.com/")
    );
    let ticker_arr = ticker_res.ok()?;
    let t = ticker_arr.as_array()?.first()?;

    let trade_price = parse_json_f64(t.get("trade_price"))?;
    let signed_chg = parse_json_f64(t.get("signed_change_price")).unwrap_or(0.0);
    let signed_rate = parse_json_f64(t.get("signed_change_rate")).unwrap_or(0.0) * 100.0;
    let trend = match t.get("change").and_then(|v| v.as_str()).unwrap_or("") {
        "RISE" => "RISING",
        "FALL" => "FALLING",
        _ => "UNCHANGED",
    }
    .to_string();

    let d_kst = t.get("trade_date_kst").and_then(|v| v.as_str()).unwrap_or("");
    let tm_kst = t.get("trade_time_kst").and_then(|v| v.as_str()).unwrap_or("");
    let traded_at = if d_kst.len() == 8 && tm_kst.len() == 6 {
        format!(
            "{}-{}-{}T{}:{}:{}",
            &d_kst[0..4],
            &d_kst[4..6],
            &d_kst[6..8],
            &tm_kst[0..2],
            &tm_kst[2..4],
            &tm_kst[4..6]
        )
    } else {
        String::new()
    };

    let mut hist_map: BTreeMap<String, f64> = BTreeMap::new();
    if let Ok(c_json) = candles_res {
        if let Some(arr) = c_json.as_array() {
            for row in arr {
                let dt = row
                    .get("candle_date_time_kst")
                    .and_then(|v| v.as_str())
                    .unwrap_or("");
                if dt.len() >= 10 {
                    if let Some(val) = parse_json_f64(row.get("trade_price")) {
                        hist_map.insert(dt[..10].to_string(), val);
                    }
                }
            }
        }
    }
    let cutoff = format_yyyymmdd(&kst_date_range(14).0).unwrap_or_default();
    let history = hist_map
        .into_iter()
        .filter(|(time, _)| *time >= cutoff)
        .map(|(time, value)| HistoryPoint { time, value })
        .collect();

    Some(MarketItem {
        category: category.to_string(),
        code: market.to_string(),
        name: name.to_string(),
        price: format_comma_f64(trade_price, 2),
        change: format_comma_f64(signed_chg, 2),
        ratio: format!("{:.2}", signed_rate),
        trend,
        unit: unit.to_string(),
        traded_at,
        market_status: "24H".to_string(),
        next_release_date: None,
        description: Some(description.to_string()),
        history,
    })
}

#[tauri::command]
pub async fn fetch_market_index() -> Result<MarketIndexResponse, String> {
    let client = build_client()?;

    let exchange_codes = ["FX_USDKRW", "FX_EURKRW", "FX_JPYKRW", ".DXY"];
    let bond_codes = [
        "KR2YT=RR", "KR5YT=RR", "KR10YT=RR", "KR30YT=RR",
        "US2YT=RR", "US5YT=RR", "US10YT=RR", "US30YT=RR",
    ];
    let interest_codes = ["KOR", "USA", "EUZ", "JPN"];
    let energy_codes = ["CLcv1", "LCOcv1", "DCBc1"];
    let metals_codes = ["GCcv1", "SIcv1", "HGcv1"];

    let exchange = fetch_category_chunked(&client, "exchange", &exchange_codes, true).await;
    let bond = fetch_category_chunked(&client, "bond", &bond_codes, true).await;
    let standard_interest =
        fetch_category_chunked(&client, "standardInterest", &interest_codes, false).await;
    let mut energy = fetch_category_chunked(&client, "energy", &energy_codes, true).await;
    let mut metals = fetch_category_chunked(&client, "metals", &metals_codes, true).await;
    let (usdt_item, btc_item) = tokio::join!(
        fetch_upbit_market_item(
            &client,
            "energy",
            "KRW-USDT",
            "테더 (USDT)",
            "KRW",
            "업비트 원화 마켓 기준 테더(USDT) 시세입니다."
        ),
        fetch_upbit_market_item(
            &client,
            "metals",
            "USDT-BTC",
            "비트코인 (BTC)",
            "USDT",
            "업비트 USDT 마켓 기준 비트코인(BTC) 시세입니다."
        )
    );
    if let Some(item) = usdt_item {
        energy.insert(0, item);
    }
    if let Some(item) = btc_item {
        metals.insert(0, item);
    }

    Ok(MarketIndexResponse {
        categories: MarketCategories {
            exchange,
            bond,
            standard_interest,
            energy,
            metals,
        },
    })
}

fn parse_json_f64(v: Option<&Value>) -> Option<f64> {
    let val = v?;
    if let Some(n) = val.as_f64() {
        return Some(n);
    }
    val.as_str().and_then(parse_number)
}

fn days_from_civil(y: i64, m: i64, d: i64) -> i64 {
    let y = y - if m <= 2 { 1 } else { 0 };
    let era = if y >= 0 { y } else { y - 399 } / 400;
    let yoe = y - era * 400;
    let doy = (153 * (m + if m > 2 { -3 } else { 9 }) + 2) / 5 + d - 1;
    let doe = yoe * 365 + yoe / 4 - yoe / 100 + doy;
    era * 146097 + doe - 719468
}

fn parse_yyyymmddhhmmss(raw: &str) -> Option<(i64, String)> {
    let digits: String = raw.chars().filter(|c| c.is_ascii_digit()).collect();
    if digits.len() < 12 {
        return None;
    }
    let padded = format!("{:0<14}", &digits[..digits.len().min(14)]);
    let y: i64 = padded[0..4].parse().ok()?;
    let m: i64 = padded[4..6].parse().ok()?;
    let d: i64 = padded[6..8].parse().ok()?;
    let hh: i64 = padded[8..10].parse().ok()?;
    let mm: i64 = padded[10..12].parse().ok()?;
    let ss: i64 = padded[12..14].parse().ok()?;
    let ts = days_from_civil(y, m, d) * 86400 + hh * 3600 + mm * 60 + ss;
    let label = format!("{:04}-{:02}-{:02} {:02}:{:02}", y, m, d, hh, mm);
    Some((ts, label))
}

fn format_yyyymmdd(raw: &str) -> Option<String> {
    let digits: String = raw.chars().filter(|c| c.is_ascii_digit()).collect();
    if digits.len() < 8 {
        return None;
    }
    Some(format!("{}-{}-{}", &digits[0..4], &digits[4..6], &digits[6..8]))
}

#[tauri::command]
pub async fn fetch_market_index_chart(
    category: String,
    code: String,
    range: String,
) -> Result<ChartSeriesResponse, String> {
    let range_norm = range.to_uppercase();
    let is_intraday = match range_norm.as_str() {
        "1D" => true,
        "3M" | "1Y" | "5Y" => false,
        _ => return Err(format!("Unsupported range: {}", range)),
    };

    if code == "KRW-USDT" || code == "USDT-BTC" {
        let upbit_url = match range_norm.as_str() {
            "1D" => format!("https://api.upbit.com/v1/candles/minutes/10?market={}&count=144", code),
            "3M" => format!("https://api.upbit.com/v1/candles/days?market={}&count=90", code),
            "1Y" => format!("https://api.upbit.com/v1/candles/weeks?market={}&count=52", code),
            "5Y" => format!("https://api.upbit.com/v1/candles/months?market={}&count=60", code),
            _ => unreachable!(),
        };
        let client = build_client()?;
        let json = fetch_json_with_referer(&client, &upbit_url, "https://upbit.com/").await?;
        let arr = json.as_array().cloned().unwrap_or_default();
        let points: Vec<ChartPoint> = if is_intraday {
            let mut map: BTreeMap<i64, ChartPoint> = BTreeMap::new();
            for row in arr {
                let dt_str = row.get("candle_date_time_kst").and_then(|v| v.as_str()).unwrap_or("");
                let val = parse_json_f64(row.get("trade_price"));
                if let (Some((ts, label)), Some(v)) = (parse_yyyymmddhhmmss(dt_str), val) {
                    map.insert(
                        ts,
                        ChartPoint {
                            time: Value::from(ts),
                            label,
                            value: v,
                            open: parse_json_f64(row.get("opening_price")),
                            high: parse_json_f64(row.get("high_price")),
                            low: parse_json_f64(row.get("low_price")),
                        },
                    );
                }
            }
            map.into_values().collect()
        } else {
            let mut map: BTreeMap<String, ChartPoint> = BTreeMap::new();
            for row in arr {
                let dt_str = row.get("candle_date_time_kst").and_then(|v| v.as_str()).unwrap_or("");
                let d = format_yyyymmdd(dt_str);
                let val = parse_json_f64(row.get("trade_price"));
                if let (Some(date_str), Some(v)) = (d, val) {
                    map.insert(
                        date_str.clone(),
                        ChartPoint {
                            time: Value::from(date_str.clone()),
                            label: date_str,
                            value: v,
                            open: parse_json_f64(row.get("opening_price")),
                            high: parse_json_f64(row.get("high_price")),
                            low: parse_json_f64(row.get("low_price")),
                        },
                    );
                }
            }
            map.into_values().collect()
        };
        return Ok(ChartSeriesResponse {
            category,
            code,
            range: range_norm,
            is_intraday,
            points,
        });
    }

    if (category == "energy" || category == "metals") && !is_intraday {
        let (period, days) = match range_norm.as_str() {
            "3M" => ("day", 95),
            "1Y" => ("week", 370),
            "5Y" => ("month", 365 * 5 + 30),
            _ => unreachable!(),
        };
        let (start_dt, end_dt) = kst_date_range(days);
        let url = format!(
            "https://m.stock.naver.com/api/chart/foreign/futures/{}/{}?startDateTime={}&endDateTime={}",
            code, period, start_dt, end_dt
        );
        let client = build_client()?;
        let json = fetch_json_with_referer(&client, &url, "https://m.stock.naver.com/").await?;
        let mut map: BTreeMap<String, ChartPoint> = BTreeMap::new();
        if let Some(arr) = json.as_array() {
            for row in arr {
                if let (Some(d), Some(v)) = (
                    row.get("localDate").and_then(|v| v.as_str()).and_then(format_yyyymmdd),
                    parse_json_f64(row.get("closePrice")),
                ) {
                    map.insert(
                        d.clone(),
                        ChartPoint {
                            time: Value::from(d.clone()),
                            label: d,
                            value: v,
                            open: parse_json_f64(row.get("openPrice")),
                            high: parse_json_f64(row.get("highPrice")),
                            low: parse_json_f64(row.get("lowPrice")),
                        },
                    );
                }
            }
        }
        return Ok(ChartSeriesResponse {
            category,
            code,
            range: range_norm,
            is_intraday: false,
            points: map.into_values().collect(),
        });
    }

    let is_fx_bank = category == "exchange" && code.starts_with("FX_") && code.len() >= 6;
    let url = if is_fx_bank {
        let currency = &code[3..6];
        if is_intraday {
            format!(
                "https://m.stock.naver.com/front-api/chart/marketIndex/exchangeRate/day?currency={}&bankType=hana",
                currency
            )
        } else {
            let (p_type, p_range) = match range_norm.as_str() {
                "3M" => ("month", 3),
                "1Y" => ("year", 1),
                "5Y" => ("year", 5),
                _ => unreachable!(),
            };
            format!(
                "https://m.stock.naver.com/front-api/chart/marketIndex/exchangeRate/period?currency={}&bankType=hana&periodType={}&range={}",
                currency, p_type, p_range
            )
        }
    } else {
        let chart_info_type = match category.as_str() {
            "bond" => "governmentBond",
            "exchange" => "index",
            "energy" | "metals" => "futures",
            _ => return Err(format!("Unsupported chart category: {}", category)),
        };
        let script_chart_type = match range_norm.as_str() {
            "1D" => "day",
            "3M" => "areaMonthThree",
            "1Y" => "areaYear",
            "5Y" => "areaYearFive",
            _ => unreachable!(),
        };
        format!(
            "https://m.stock.naver.com/front-api/chart/pricesByPeriod?reutersCode={}&category={}&chartInfoType={}&scriptChartType={}",
            code, category, chart_info_type, script_chart_type
        )
    };

    let client = build_client()?;
    let json = fetch_json(&client, &url).await?;
    let price_infos = json
        .get("result")
        .and_then(|r| r.get("priceInfos"))
        .and_then(|p| p.as_array())
        .cloned()
        .unwrap_or_default();

    let points: Vec<ChartPoint> = if is_intraday {
        let mut map: BTreeMap<i64, ChartPoint> = BTreeMap::new();
        for row in price_infos {
            let raw_dt = if is_fx_bank {
                row.get("tradeBaseAt").and_then(|v| v.as_str())
            } else {
                row.get("localDateTime").and_then(|v| v.as_str())
            };
            let val = parse_json_f64(row.get("currentPrice"));
            if let (Some(dt_str), Some(v)) = (raw_dt, val) {
                if let Some((ts, label)) = parse_yyyymmddhhmmss(dt_str) {
                    map.insert(
                        ts,
                        ChartPoint {
                            time: Value::from(ts),
                            label,
                            value: v,
                            open: None,
                            high: None,
                            low: None,
                        },
                    );
                }
            }
        }
        map.into_values().collect()
    } else {
        let mut map: BTreeMap<String, ChartPoint> = BTreeMap::new();
        for row in price_infos {
            let date_str = row.get("localDate").and_then(|v| v.as_str()).and_then(format_yyyymmdd);
            let val = if is_fx_bank {
                parse_json_f64(row.get("closingPrice"))
            } else {
                parse_json_f64(row.get("closePrice"))
            };
            if let (Some(d), Some(v)) = (date_str, val) {
                map.insert(
                    d.clone(),
                    ChartPoint {
                        time: Value::from(d.clone()),
                        label: d,
                        value: v,
                        open: parse_json_f64(row.get("openPrice")),
                        high: parse_json_f64(row.get("highPrice")),
                        low: parse_json_f64(row.get("lowPrice")),
                    },
                );
            }
        }
        map.into_values().collect()
    };

    Ok(ChartSeriesResponse {
        category,
        code,
        range: range_norm,
        is_intraday,
        points,
    })
}

fn format_news_datetime(raw: &str) -> String {
    let digits: String = raw.chars().filter(|c| c.is_ascii_digit()).collect();
    if digits.len() >= 12 {
        return format!(
            "{}-{}-{} {}:{}",
            &digits[0..4],
            &digits[4..6],
            &digits[6..8],
            &digits[8..10],
            &digits[10..12]
        );
    }
    if raw.contains('T') && raw.len() >= 16 {
        return raw[..16].replace('T', " ");
    }
    raw.to_string()
}

async fn fetch_news_category(client: &reqwest::Client, category: &str) -> Result<Vec<NewsItem>, String> {
    let url = format!(
        "https://m.stock.naver.com/front-api/news/category?category={}&pageSize=50&page=1",
        category
    );
    let json = fetch_json(client, &url).await?;
    let arr = json
        .get("result")
        .and_then(|v| v.as_array())
        .cloned()
        .unwrap_or_default();

    let tag = if category == "flashnews" {
        "실시간 속보"
    } else {
        "많이 본 뉴스"
    };

    let items = arr
        .into_iter()
        .take(50)
        .filter_map(|row| {
            let office_id = row.get("officeId").and_then(|v| v.as_str()).unwrap_or("");
            let article_id = row.get("articleId").and_then(|v| v.as_str()).unwrap_or("");
            if office_id.is_empty() || article_id.is_empty() {
                return None;
            }
            let title = row
                .get("titleFull")
                .or_else(|| row.get("title"))
                .and_then(|v| v.as_str())
                .unwrap_or("")
                .to_string();
            let summary = row
                .get("body")
                .and_then(|v| v.as_str())
                .unwrap_or("")
                .trim()
                .to_string();
            let source = row
                .get("officeName")
                .and_then(|v| v.as_str())
                .unwrap_or("")
                .to_string();
            let dt = row.get("datetime").and_then(|v| v.as_str()).unwrap_or("");
            Some(NewsItem {
                id: format!("{}-{}", office_id, article_id),
                title,
                summary,
                source,
                published_at: format_news_datetime(dt),
                url: format!("https://n.news.naver.com/mnews/article/{}/{}", office_id, article_id),
                tag: tag.to_string(),
                view_count: None,
            })
        })
        .collect();

    Ok(items)
}

async fn fetch_economic_trend(client: &reqwest::Client) -> Result<Vec<NewsItem>, String> {
    let url = "https://m.stock.naver.com/front-api/moneystory/list?tab=economicTrend&size=50&page=0";
    let json = fetch_json(client, url).await?;
    let arr = json
        .get("result")
        .and_then(|r| r.get("moneyContentList"))
        .and_then(|v| v.as_array())
        .cloned()
        .unwrap_or_default();

    let items = arr
        .into_iter()
        .take(50)
        .filter_map(|row| {
            let id_val = row.get("id")?;
            let id_str = if let Some(n) = id_val.as_i64() {
                n.to_string()
            } else {
                id_val.as_str()?.to_string()
            };
            let title = row.get("title").and_then(|v| v.as_str()).unwrap_or("").to_string();
            let summary = row
                .get("aiSummary")
                .and_then(|v| v.as_str())
                .or_else(|| row.get("teaser").and_then(|v| v.as_str()))
                .unwrap_or("")
                .trim()
                .to_string();
            let source = row
                .get("channel")
                .and_then(|c| c.get("name"))
                .and_then(|v| v.as_str())
                .unwrap_or("")
                .to_string();
            let channel_id = row
                .get("channel")
                .and_then(|c| c.get("id"))
                .and_then(|v| v.as_i64());
            let main_id = row
                .get("category")
                .and_then(|c| c.get("mainId"))
                .and_then(|v| v.as_i64());
            let tag = row
                .get("category")
                .and_then(|c| c.get("subName"))
                .and_then(|v| v.as_str())
                .unwrap_or("경제동향")
                .to_string();
            let display_at = row.get("displayAt").and_then(|v| v.as_str()).unwrap_or("");
            let view_count = row.get("viewCount").and_then(|v| v.as_i64());
            let detail_url = match (channel_id, main_id) {
                (Some(ch), Some(main)) => {
                    format!("https://story.pay.naver.com/content/{}_{}_C{}", id_str, ch, main)
                }
                _ => format!("https://m.stock.naver.com/investment/moneystory/detail/{}", id_str),
            };

            Some(NewsItem {
                id: id_str,
                title,
                summary,
                source,
                published_at: format_news_datetime(display_at),
                url: detail_url,
                tag,
                view_count,
            })
        })
        .collect();

    Ok(items)
}

#[tauri::command]
pub async fn fetch_news_feed() -> Result<NewsFeedResponse, String> {
    let client = build_client()?;
    let (flash_res, rank_res, econ_res) = tokio::join!(
        fetch_news_category(&client, "flashnews"),
        fetch_news_category(&client, "ranknews"),
        fetch_economic_trend(&client),
    );
    Ok(NewsFeedResponse {
        flashnews: flash_res?,
        ranknews: rank_res?,
        economic_trend: econ_res?,
    })
}

fn civil_from_days(z: i64) -> (i64, i64, i64) {
    let z = z + 719468;
    let era = if z >= 0 { z } else { z - 146096 } / 146097;
    let doe = z - era * 146097;
    let yoe = (doe - doe / 1460 + doe / 36524 - doe / 146096) / 365;
    let y = yoe + era * 400;
    let doy = doe - (365 * yoe + yoe / 4 - yoe / 100);
    let mp = (5 * doy + 2) / 153;
    let d = doy - (153 * mp + 2) / 5 + 1;
    let m = mp + if mp < 10 { 3 } else { -9 };
    let y = y + if m <= 2 { 1 } else { 0 };
    (y, m, d)
}

fn kst_date_range(days_back: i64) -> (String, String) {
    let secs = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .unwrap_or_default()
        .as_secs() as i64
        + 9 * 3600;
    let today_days = secs.div_euclid(86400);
    let (sy, sm, sd) = civil_from_days(today_days - days_back);
    let (ey, em, ed) = civil_from_days(today_days);
    (
        format!("{:04}{:02}{:02}0000", sy, sm, sd),
        format!("{:04}{:02}{:02}2359", ey, em, ed),
    )
}

async fn fetch_kr_index_chart_inner(
    client: &reqwest::Client,
    code: &str,
    period: &str,
) -> Result<KrIndexChartResponse, String> {
    let period_norm = period.to_lowercase();
    if period_norm == "minute" {
        let url = format!("https://api.stock.naver.com/chart/domestic/index/{}/minute", code);
        let json = fetch_json(client, &url).await?;
        let mut map: BTreeMap<i64, OhlcvPoint> = BTreeMap::new();
        if let Some(arr) = json.as_array() {
            for row in arr {
                let parsed = row
                    .get("localDateTime")
                    .and_then(|v| v.as_str())
                    .and_then(parse_yyyymmddhhmmss);
                let close = parse_json_f64(row.get("currentPrice"))
                    .or_else(|| parse_json_f64(row.get("closePrice")));
                if let (Some((ts, label)), Some(c)) = (parsed, close) {
                    let open = parse_json_f64(row.get("openPrice")).unwrap_or(c);
                    let high = parse_json_f64(row.get("highPrice")).unwrap_or(c);
                    let low = parse_json_f64(row.get("lowPrice")).unwrap_or(c);
                    let volume = parse_json_f64(row.get("accumulatedTradingVolume")).unwrap_or(0.0) as i64;
                    map.insert(
                        ts,
                        OhlcvPoint {
                            time: Value::from(ts),
                            label: Some(label),
                            open,
                            high,
                            low,
                            close: c,
                            volume,
                        },
                    );
                }
            }
        }
        return Ok(KrIndexChartResponse {
            code: code.to_string(),
            period: period_norm,
            points: map.into_values().collect(),
        });
    }

    let days = match period_norm.as_str() {
        "day" => 365,
        "week" => 365 * 3,
        "month" => 365 * 10,
        _ => return Err(format!("Unsupported period: {}", period)),
    };
    let (start_dt, end_dt) = kst_date_range(days);
    let url = format!(
        "https://api.stock.naver.com/chart/domestic/index/{}/{}?startDateTime={}&endDateTime={}",
        code, period_norm, start_dt, end_dt
    );
    let json = fetch_json(client, &url).await?;
    let mut map: BTreeMap<String, OhlcvPoint> = BTreeMap::new();
    if let Some(arr) = json.as_array() {
        for row in arr {
            let d = row.get("localDate").and_then(|v| v.as_str()).and_then(format_yyyymmdd);
            let close = parse_json_f64(row.get("closePrice"));
            if let (Some(time), Some(c)) = (d, close) {
                let open = parse_json_f64(row.get("openPrice")).unwrap_or(c);
                let high = parse_json_f64(row.get("highPrice")).unwrap_or(c);
                let low = parse_json_f64(row.get("lowPrice")).unwrap_or(c);
                let volume = parse_json_f64(row.get("accumulatedTradingVolume")).unwrap_or(0.0) as i64;
                map.insert(
                    time.clone(),
                    OhlcvPoint {
                        time: Value::String(time),
                        label: None,
                        open,
                        high,
                        low,
                        close: c,
                        volume,
                    },
                );
            }
        }
    }
    Ok(KrIndexChartResponse {
        code: code.to_string(),
        period: period_norm,
        points: map.into_values().collect(),
    })
}

#[tauri::command]
pub async fn fetch_kr_index_chart(code: String, period: String) -> Result<KrIndexChartResponse, String> {
    let client = build_client()?;
    fetch_kr_index_chart_inner(&client, &code, &period).await
}

async fn fetch_kr_index_card(client: &reqwest::Client, code: &str) -> Result<KrIndexCard, String> {
    let basic_url = format!("https://m.stock.naver.com/api/index/{}/basic", code);
    let basic = fetch_json(client, &basic_url).await?;

    let integration = if code == "KOSPI" || code == "KOSDAQ" {
        let integ_url = format!("https://m.stock.naver.com/api/index/{}/integration", code);
        fetch_json(client, &integ_url).await.ok().map(|v| {
            serde_json::json!({
                "dealTrendInfo": v.get("dealTrendInfo"),
                "programTrendInfo": v.get("programTrendInfo"),
                "upDownStockInfo": v.get("upDownStockInfo"),
            })
        })
    } else {
        None
    };

    let chart = fetch_kr_index_chart_inner(client, code, "minute").await?;
    Ok(KrIndexCard {
        code: code.to_string(),
        name: basic.get("stockName").and_then(|v| v.as_str()).unwrap_or(code).to_string(),
        price: basic.get("closePrice").and_then(|v| v.as_str()).unwrap_or("-").to_string(),
        change: basic
            .get("compareToPreviousClosePrice")
            .and_then(|v| v.as_str())
            .unwrap_or("0")
            .to_string(),
        ratio: basic.get("fluctuationsRatio").and_then(|v| v.as_str()).unwrap_or("0").to_string(),
        trend: basic
            .get("compareToPreviousPrice")
            .and_then(|v| v.get("name"))
            .and_then(|v| v.as_str())
            .unwrap_or("UNCHANGED")
            .to_string(),
        traded_at: basic.get("localTradedAt").and_then(|v| v.as_str()).unwrap_or("").to_string(),
        market_status: basic.get("marketStatus").and_then(|v| v.as_str()).unwrap_or("").to_string(),
        integration,
        history: chart.points,
    })
}

async fn fetch_kr_investor_trend_page(
    client: &reqwest::Client,
    kind: &str,
    page: usize,
) -> Result<(Vec<InvestorTrendRow>, usize), String> {
    let page_num = page.max(1);
    let url = format!(
        "https://stock.naver.com/api/domestic/market/trend/{}?stockExchangeType=KRX&marketType=KOSPI&startIdx={}",
        kind, page_num - 1
    );
    let json = fetch_json_with_referer(client, &url, "https://stock.naver.com/").await?;
    let total_pages = json
        .get("totalPages")
        .and_then(|v| v.as_u64())
        .map(|n| (n as usize).max(1))
        .unwrap_or(1);
    let arr = json
        .get("content")
        .and_then(|v| v.as_array())
        .cloned()
        .unwrap_or_default();

    let include_time = kind == "time";
    let rows = arr
        .into_iter()
        .map(|row| {
            let mut by_gubun: BTreeMap<String, f64> = BTreeMap::new();
            if let Some(nets) = row.get("netAmounts").and_then(|v| v.as_array()) {
                for item in nets {
                    if let (Some(g), Some(v)) = (
                        item.get("investorGubun").and_then(|x| x.as_str()),
                        parse_json_f64(item.get("diffValue")),
                    ) {
                        by_gubun.insert(g.to_string(), v);
                    }
                }
            }
            let to_eok = |codes: &[&str]| -> i64 {
                let sum: f64 = codes.iter().filter_map(|c| by_gubun.get(*c)).sum();
                (sum / 100_000_000.0).round() as i64
            };
            let raw_biz = row.get("bizdate").and_then(|v| v.as_str()).unwrap_or("");
            let bizdate = format_yyyymmdd(raw_biz).unwrap_or_else(|| raw_biz.to_string());
            let time = if include_time {
                let rt = row.get("time").and_then(|v| v.as_str()).unwrap_or("");
                if rt.len() >= 4 {
                    Some(format!("{}:{}", &rt[0..2], &rt[2..4]))
                } else {
                    Some(String::new())
                }
            } else {
                None
            };

            InvestorTrendRow {
                bizdate,
                time,
                personal: to_eok(&["8000"]),
                foreign: to_eok(&["9000", "9001"]),
                institution: to_eok(&["1000", "2000", "3000", "3100", "4000", "5000", "6000"]),
                financial: to_eok(&["1000"]),
                trust: to_eok(&["3000"]),
                pension: to_eok(&["6000"]),
                etc_corp: to_eok(&["7100"]),
            }
        })
        .collect();
    Ok((rows, total_pages))
}

async fn fetch_kr_deposit_trend(client: &reqwest::Client) -> Result<Vec<DepositTrendRow>, String> {
    let url = "https://stock.naver.com/api/domestic/market/trendDeposit";
    let json = fetch_json_with_referer(client, url, "https://stock.naver.com/").await?;
    let arr = json
        .get("content")
        .and_then(|v| v.as_array())
        .cloned()
        .unwrap_or_default();

    let rows = arr
        .into_iter()
        .map(|r| {
            let raw_biz = r.get("bizdate").and_then(|v| v.as_str()).unwrap_or("");
            DepositTrendRow {
                bizdate: format_yyyymmdd(raw_biz).unwrap_or_else(|| raw_biz.to_string()),
                customer_deposit: parse_json_f64(r.get("customerDeposit")),
                customer_deposit_diff: parse_json_f64(r.get("customerDepositDiff")),
                credit_loan: parse_json_f64(r.get("creditLoan")),
                credit_loan_diff: parse_json_f64(r.get("creditLoanDiff")),
                stock_fund: parse_json_f64(r.get("beneficiaryCertificateStock")),
                stock_fund_diff: parse_json_f64(r.get("beneficiaryCertificateStockDiff")),
                bond_fund: parse_json_f64(r.get("beneficiaryCertificateBond")),
                bond_fund_diff: parse_json_f64(r.get("beneficiaryCertificateBondDiff")),
                mixed_fund: parse_json_f64(r.get("beneficiaryCertificateMixing")),
                mixed_fund_diff: parse_json_f64(r.get("beneficiaryCertificateMixingDiff")),
            }
        })
        .collect();
    Ok(rows)
}

async fn fetch_kr_time_regular_rows(
    client: &reqwest::Client,
    first_page: Option<(Vec<InvestorTrendRow>, usize)>,
) -> Result<Vec<InvestorTrendRow>, String> {
    use tokio::task::JoinSet;

    let (first_rows, raw_total) = match first_page {
        Some(v) => v,
        None => fetch_kr_investor_trend_page(client, "time", 1).await?,
    };

    let mut set = JoinSet::new();
    for p in 2..=raw_total.min(30) {
        let c = client.clone();
        set.spawn(async move { fetch_kr_investor_trend_page(&c, "time", p).await.ok() });
    }

    let mut by_key: BTreeMap<(String, String), InvestorTrendRow> = BTreeMap::new();
    let mut insert_rows = |rows: Vec<InvestorTrendRow>| {
        for r in rows {
            let tm = r.time.as_deref().unwrap_or("");
            if !tm.is_empty() && tm <= "15:35" {
                by_key.insert((r.bizdate.clone(), tm.to_string()), r);
            }
        }
    };
    insert_rows(first_rows);
    while let Some(res) = set.join_next().await {
        if let Ok(Some((rows, _))) = res {
            insert_rows(rows);
        }
    }

    let mut out: Vec<InvestorTrendRow> = by_key.into_values().collect();
    out.reverse();
    Ok(out)
}

fn build_pension_minute_card_from_rows(regular_rows_desc: &[InvestorTrendRow]) -> Option<KrIndexCard> {
    let mut map: BTreeMap<i64, (OhlcvPoint, i64, String, String)> = BTreeMap::new();
    for r in regular_rows_desc {
        let tm = r.time.as_deref().unwrap_or("");
        if tm.is_empty() || tm > "15:35" {
            continue;
        }
        let raw_dt = format!("{} {}00", r.bizdate, tm);
        if let Some((ts, label)) = parse_yyyymmddhhmmss(&raw_dt) {
            let val = r.pension as f64;
            map.insert(
                ts,
                (
                    OhlcvPoint {
                        time: Value::from(ts),
                        label: Some(label),
                        open: val,
                        high: val,
                        low: val,
                        close: val,
                        volume: 0,
                    },
                    r.pension,
                    r.bizdate.clone(),
                    tm.to_string(),
                ),
            );
        }
    }

    if map.is_empty() {
        return None;
    }

    let entries: Vec<(OhlcvPoint, i64, String, String)> = map.into_values().collect();
    let last = entries.last()?;
    let last_val = last.1;
    let first_val = entries.first().map(|x| x.1).unwrap_or(0);
    let diff = last_val - first_val;
    let trend = if last_val > 0 {
        "RISING"
    } else if last_val < 0 {
        "FALLING"
    } else {
        "UNCHANGED"
    }
    .to_string();

    let price_str = if last_val > 0 {
        format!("+{}억", format_comma_i64(last_val))
    } else {
        format!("{}억", format_comma_i64(last_val))
    };
    let change_str = if diff > 0 {
        format!("+{}억", format_comma_i64(diff))
    } else {
        format!("{}억", format_comma_i64(diff))
    };

    Some(KrIndexCard {
        code: "PENSION".to_string(),
        name: "연기금 순매수".to_string(),
        price: price_str,
        change: change_str,
        ratio: String::new(),
        trend,
        traded_at: format!("{}T{}", last.2, last.3),
        market_status: "KRX · 억원".to_string(),
        integration: None,
        history: entries.into_iter().map(|(pt, _, _, _)| pt).collect(),
    })
}

#[tauri::command]
pub async fn fetch_kr_investor_page(kind: String, page: usize) -> Result<KrInvestorPageResponse, String> {
    let kind_norm = if kind == "time" { "time" } else { "daily" };
    let client = build_client()?;
    if kind_norm == "time" {
        let all_rows = fetch_kr_time_regular_rows(&client, None).await?;
        let total_pages = ((all_rows.len() + 19) / 20).clamp(1, 20);
        let cur_page = page.max(1).min(total_pages);
        let start = (cur_page - 1) * 20;
        let end = (start + 20).min(all_rows.len());
        let rows = if start < all_rows.len() {
            all_rows[start..end].to_vec()
        } else {
            Vec::new()
        };
        return Ok(KrInvestorPageResponse {
            kind: kind_norm.to_string(),
            page: cur_page,
            total_pages,
            rows,
        });
    }
    let (rows, raw_total) = fetch_kr_investor_trend_page(&client, kind_norm, page).await?;
    let total_pages = raw_total.clamp(1, 20);
    Ok(KrInvestorPageResponse {
        kind: kind_norm.to_string(),
        page: page.max(1).min(total_pages),
        total_pages,
        rows,
    })
}

#[tauri::command]
pub async fn fetch_kr_pension_daily(pages: Option<usize>) -> Result<Vec<PensionDailyPoint>, String> {
    use tokio::task::JoinSet;

    let max_pages = pages.unwrap_or(13).clamp(1, 20);
    let client = build_client()?;
    let mut set = JoinSet::new();
    for p in 1..=max_pages {
        let c = client.clone();
        set.spawn(async move { fetch_kr_investor_trend_page(&c, "daily", p).await.ok() });
    }
    let mut map: BTreeMap<String, i64> = BTreeMap::new();
    while let Some(res) = set.join_next().await {
        if let Ok(Some((rows, _))) = res {
            for r in rows {
                if !r.bizdate.is_empty() {
                    map.insert(r.bizdate, r.pension);
                }
            }
        }
    }
    Ok(map
        .into_iter()
        .map(|(time, value)| PensionDailyPoint { time, value })
        .collect())
}

#[tauri::command]
pub async fn fetch_kr_dashboard() -> Result<KrDashboardResponse, String> {
    let client = build_client()?;
    let (kospi, kosdaq, fut, inv_time_res, inv_daily_res, deposit) = tokio::join!(
        fetch_kr_index_card(&client, "KOSPI"),
        fetch_kr_index_card(&client, "KOSDAQ"),
        fetch_kr_index_card(&client, "FUT"),
        fetch_kr_investor_trend_page(&client, "time", 1),
        fetch_kr_investor_trend_page(&client, "daily", 1),
        fetch_kr_deposit_trend(&client),
    );
    let regular_time_rows = fetch_kr_time_regular_rows(&client, Some(inv_time_res?)).await?;
    let time_total_pages = ((regular_time_rows.len() + 19) / 20).clamp(1, 20);
    let inv_time_page1 = regular_time_rows.iter().take(20).cloned().collect();
    let (inv_daily_rows, raw_daily_pages) = inv_daily_res?;
    let daily_total_pages = raw_daily_pages.clamp(1, 20);
    let pension_card = build_pension_minute_card_from_rows(&regular_time_rows);

    let mut indices = vec![kospi?, kosdaq?, fut?];
    if let Some(card) = pension_card {
        indices.push(card);
    }

    Ok(KrDashboardResponse {
        indices,
        investor_trend: InvestorTrendSet {
            time: inv_time_page1,
            daily: inv_daily_rows,
            time_total_pages,
            daily_total_pages,
        },
        deposit_trend: deposit?,
    })
}

async fn fetch_us_chart_inner(
    client: &reqwest::Client,
    kind: &str,
    code: &str,
    period: &str,
) -> Result<UsChartResponse, String> {
    let kind_norm = kind.to_lowercase();
    if kind_norm != "index" && kind_norm != "futures" {
        return Err(format!("Unsupported US kind: {}", kind));
    }
    let period_norm = period.to_lowercase();
    let days = match period_norm.as_str() {
        "day" => 365,
        "week" => 365 * 3,
        "month" => 365 * 10,
        _ => return Err(format!("Unsupported period: {}", period)),
    };
    let (start_dt, end_dt) = kst_date_range(days);
    let base_url = if kind_norm == "futures" {
        "https://m.stock.naver.com/api"
    } else {
        "https://api.stock.naver.com"
    };
    let url = format!(
        "{}/chart/foreign/{}/{}/{}?startDateTime={}&endDateTime={}",
        base_url, kind_norm, code, period_norm, start_dt, end_dt
    );
    let json = fetch_json_with_referer(client, &url, "https://m.stock.naver.com/").await?;
    let mut map: BTreeMap<String, OhlcvPoint> = BTreeMap::new();
    if let Some(arr) = json.as_array() {
        for row in arr {
            let d = row.get("localDate").and_then(|v| v.as_str()).and_then(format_yyyymmdd);
            let close = parse_json_f64(row.get("closePrice"));
            if let (Some(time), Some(c)) = (d, close) {
                let open = parse_json_f64(row.get("openPrice")).unwrap_or(c);
                let high = parse_json_f64(row.get("highPrice")).unwrap_or(c);
                let low = parse_json_f64(row.get("lowPrice")).unwrap_or(c);
                let volume = parse_json_f64(row.get("accumulatedTradingVolume")).unwrap_or(0.0) as i64;
                map.insert(
                    time.clone(),
                    OhlcvPoint {
                        time: Value::String(time),
                        label: None,
                        open,
                        high,
                        low,
                        close: c,
                        volume,
                    },
                );
            }
        }
    }
    Ok(UsChartResponse {
        kind: kind_norm,
        code: code.to_string(),
        period: period_norm,
        points: map.into_values().collect(),
    })
}

#[tauri::command]
pub async fn fetch_us_chart(
    kind: String,
    code: String,
    period: String,
) -> Result<UsChartResponse, String> {
    let client = build_client()?;
    fetch_us_chart_inner(&client, &kind, &code, &period).await
}

async fn fetch_us_card(client: &reqwest::Client, kind: &str, code: &str) -> Result<UsCard, String> {
    let basic_url = format!("https://api.stock.naver.com/{}/{}/basic", kind, code);
    let basic = fetch_json_with_referer(client, &basic_url, "https://stock.naver.com/").await?;
    let chart = fetch_us_chart_inner(client, kind, code, "day").await?;
    let name_key = if kind == "index" { "indexName" } else { "futuresName" };

    let price = basic
        .get("closePrice")
        .and_then(|v| v.as_str())
        .unwrap_or("-")
        .to_string();
    let mut change = basic
        .get("compareToPreviousClosePrice")
        .and_then(|v| v.as_str())
        .unwrap_or("0")
        .to_string();
    let mut ratio = basic
        .get("fluctuationsRatio")
        .and_then(|v| v.as_str())
        .unwrap_or("0")
        .to_string();
    let mut trend = basic
        .get("compareToPreviousPrice")
        .and_then(|v| v.get("name"))
        .and_then(|v| v.as_str())
        .unwrap_or("UNCHANGED")
        .to_string();

    let missing_change = matches!(change.trim(), "" | "-") || matches!(ratio.trim(), "" | "-");
    if kind == "futures" && missing_change && chart.points.len() >= 2 {
        let prev = chart.points[chart.points.len() - 2].close;
        let cur = chart.points[chart.points.len() - 1].close;
        if prev != 0.0 {
            let diff = cur - prev;
            if diff.abs() > 1e-9 {
                let pct = (diff / prev) * 100.0;
                let decimals = price
                    .split('.')
                    .nth(1)
                    .map(|f| f.len().clamp(2, 4))
                    .unwrap_or(2);
                change = format_comma_f64(diff, decimals);
                ratio = format!("{:.2}", pct);
                trend = if diff > 0.0 { "RISING" } else { "FALLING" }.to_string();
            }
        }
    }

    Ok(UsCard {
        kind: kind.to_string(),
        code: code.to_string(),
        name: basic.get(name_key).and_then(|v| v.as_str()).unwrap_or(code).to_string(),
        price,
        change,
        ratio,
        trend,
        traded_at: basic.get("localTradedAt").and_then(|v| v.as_str()).unwrap_or("").to_string(),
        market_status: basic.get("marketStatus").and_then(|v| v.as_str()).unwrap_or("").to_string(),
        history: chart.points,
    })
}

#[tauri::command]
pub async fn fetch_us_dashboard() -> Result<UsDashboardResponse, String> {
    let client = build_client()?;
    let index_codes = [".INX", ".NDX", ".DJI", ".SOX", ".IXIC", ".VIX"];
    let futures_codes = ["EScv1", "NQcv1", "YMcv1"];

    let mut indices = Vec::with_capacity(index_codes.len());
    for chunk in index_codes.chunks(4) {
        let mut handles = Vec::with_capacity(chunk.len());
        for &code in chunk {
            let c = client.clone();
            let cd = code.to_string();
            handles.push(tokio::spawn(async move { fetch_us_card(&c, "index", &cd).await }));
        }
        for handle in handles {
            if let Ok(Ok(card)) = handle.await {
                indices.push(card);
            }
        }
    }

    let mut futures = Vec::with_capacity(futures_codes.len());
    let mut fut_handles = Vec::with_capacity(futures_codes.len());
    for &code in &futures_codes {
        let c = client.clone();
        let cd = code.to_string();
        fut_handles.push(tokio::spawn(async move { fetch_us_card(&c, "futures", &cd).await }));
    }
    for handle in fut_handles {
        if let Ok(Ok(card)) = handle.await {
            futures.push(card);
        }
    }

    Ok(UsDashboardResponse { indices, futures })
}

async fn fetch_stock_floor_raw_map(
    client: &reqwest::Client,
    codes: &[String],
    referer_prefix: &str,
) -> BTreeMap<String, (f64, i64)> {
    use std::sync::Arc;
    use tokio::sync::Semaphore;
    use tokio::task::JoinSet;

    let sem = Arc::new(Semaphore::new(20));
    let mut set = JoinSet::new();
    for code in codes {
        let c = client.clone();
        let code_owned = code.clone();
        let ref_prefix = referer_prefix.to_string();
        let permit_sem = sem.clone();
        set.spawn(async move {
            let _permit = permit_sem.acquire_owned().await.ok()?;
            let floor_url = format!(
                "https://stock.naver.com/api/myasset/resources/invest/stock-floor?item_code={}&size=1",
                code_owned
            );
            let referer = format!("{}{}/investmentinfo", ref_prefix, code_owned);
            let floor_json = fetch_json_with_referer(&c, &floor_url, &referer).await.ok()?;
            let avg_price = parse_json_f64(floor_json.get("avg_price"))?;
            let investor_cnt = parse_json_f64(floor_json.get("investor_cnt")).unwrap_or(0.0) as i64;
            Some((code_owned, avg_price, investor_cnt))
        });
    }

    let mut map = BTreeMap::new();
    while let Some(res) = set.join_next().await {
        if let Ok(Some((code, avg_price, investor_cnt))) = res {
            map.insert(code, (avg_price, investor_cnt));
        }
    }
    map
}

async fn fetch_us_stock_floor_map(
    client: &reqwest::Client,
    codes: &[String],
) -> (Option<f64>, BTreeMap<String, (f64, i64)>) {
    let fx_fut = async {
        let url = "https://m.stock.naver.com/front-api/marketIndex/productDetail?category=exchange&reutersCode=FX_USDKRW";
        let json = fetch_json(client, url).await.ok()?;
        parse_json_f64(json.get("result").and_then(|r| r.get("closePrice")))
    };
    let (fx_rate, map) = tokio::join!(
        fx_fut,
        fetch_stock_floor_raw_map(client, codes, "https://stock.naver.com/worldstock/stock/")
    );
    (fx_rate, map)
}

async fn fetch_kr_stock_floor_map(
    client: &reqwest::Client,
    codes: &[String],
) -> BTreeMap<String, (f64, i64)> {
    fetch_stock_floor_raw_map(client, codes, "https://stock.naver.com/domestic/stock/").await
}

fn format_kr_floor_fields(
    floor_map: &BTreeMap<String, (f64, i64)>,
    code: &str,
) -> (String, Option<i64>) {
    match floor_map.get(code) {
        Some(&(avg_krw, cnt)) => {
            let avg_str = if avg_krw > 0.0 {
                format_comma_i64(avg_krw.round() as i64)
            } else {
                "-".to_string()
            };
            let inv = if cnt > 0 { Some(cnt) } else { None };
            (avg_str, inv)
        }
        None => ("-".to_string(), None),
    }
}

fn format_floor_fields(
    floor_map: &BTreeMap<String, (f64, i64)>,
    fx_rate: Option<f64>,
    code: &str,
) -> (String, Option<i64>) {
    match floor_map.get(code) {
        Some(&(avg_krw, cnt)) => {
            let avg_usd = match fx_rate {
                Some(rate) if rate > 0.0 && avg_krw > 0.0 => format!("{:.2}", avg_krw / rate),
                _ => "-".to_string(),
            };
            let inv = if cnt > 0 { Some(cnt) } else { None };
            (avg_usd, inv)
        }
        None => ("-".to_string(), None),
    }
}

#[tauri::command]
pub async fn fetch_us_stocks(sort: String) -> Result<UsStocksResponse, String> {
    let sort_norm = if sort == "priceTop" {
        "priceTop"
    } else {
        "marketValue"
    };
    let url = format!(
        "https://api.stock.naver.com/stock/nation/USA/{}?page=1&pageSize=100",
        sort_norm
    );
    let client = build_client()?;
    let json = fetch_json(&client, &url).await?;
    let stocks = json
        .get("stocks")
        .and_then(|v| v.as_array())
        .cloned()
        .unwrap_or_default();

    let stocks_slice: Vec<Value> = stocks.into_iter().take(100).collect();
    let codes: Vec<String> = stocks_slice
        .iter()
        .filter_map(|r| {
            r.get("reutersCode")
                .or_else(|| r.get("itemCode"))
                .and_then(|v| v.as_str())
                .map(|s| s.to_string())
        })
        .collect();
    let (fx_rate, floor_map) = fetch_us_stock_floor_map(&client, &codes).await;

    let mut items = Vec::with_capacity(stocks_slice.len());
    for (i, row) in stocks_slice.into_iter().enumerate() {
        let reuters_code = row
            .get("reutersCode")
            .or_else(|| row.get("itemCode"))
            .and_then(|v| v.as_str())
            .unwrap_or("")
            .to_string();
        if reuters_code.is_empty() {
            continue;
        }
        let symbol_code = row
            .get("symbolCode")
            .and_then(|v| v.as_str())
            .unwrap_or(&reuters_code)
            .to_string();
        let name = row
            .get("stockName")
            .or_else(|| row.get("stockNameEng"))
            .and_then(|v| v.as_str())
            .unwrap_or(&reuters_code)
            .to_string();
        let logo_url = row
            .get("itemLogoPngUrl")
            .or_else(|| row.get("itemLogoUrl"))
            .and_then(|v| v.as_str())
            .unwrap_or("")
            .to_string();
        let sector = row
            .get("industryCodeType")
            .and_then(|o| o.get("industryGroupKor"))
            .and_then(|v| v.as_str())
            .unwrap_or("-")
            .to_string();
        let exchange = row
            .get("stockExchangeType")
            .and_then(|o| o.get("name"))
            .and_then(|v| v.as_str())
            .unwrap_or("")
            .to_string();
        let price = row
            .get("closePrice")
            .and_then(|v| v.as_str())
            .unwrap_or("-")
            .to_string();
        let change = row
            .get("compareToPreviousClosePrice")
            .and_then(|v| v.as_str())
            .unwrap_or("0")
            .to_string();
        let ratio = row
            .get("fluctuationsRatio")
            .and_then(|v| v.as_str())
            .unwrap_or("0")
            .to_string();
        let trend = row
            .get("compareToPreviousPrice")
            .and_then(|o| o.get("name"))
            .and_then(|v| v.as_str())
            .unwrap_or("UNCHANGED")
            .to_string();
        let trading_value = row
            .get("accumulatedTradingValue")
            .and_then(|v| v.as_str())
            .unwrap_or("-")
            .to_string();
        let market_cap = row
            .get("marketValueHangeul")
            .or_else(|| row.get("marketValue"))
            .and_then(|v| v.as_str())
            .unwrap_or("-")
            .to_string();
        let url_detail = format!(
            "https://m.stock.naver.com/worldstock/stock/{}/total",
            reuters_code
        );
        let over_market = row
            .get("overMarketPriceInfo")
            .and_then(|o| o.as_object())
            .and_then(|o| {
                let over_price = o.get("overPrice").and_then(|v| v.as_str())?;
                if over_price.is_empty() {
                    return None;
                }
                let sess_raw = o
                    .get("tradingSessionType")
                    .and_then(|v| v.as_str())
                    .unwrap_or("");
                let session = if sess_raw.contains("PRE") {
                    "Pre"
                } else if sess_raw.contains("AFTER") {
                    "After"
                } else {
                    "Over"
                }
                .to_string();
                Some(OverMarketInfo {
                    session,
                    status: o
                        .get("overMarketStatus")
                        .and_then(|v| v.as_str())
                        .unwrap_or("")
                        .to_string(),
                    price: over_price.to_string(),
                    change: o
                        .get("compareToPreviousClosePrice")
                        .and_then(|v| v.as_str())
                        .unwrap_or("0")
                        .to_string(),
                    ratio: o
                        .get("fluctuationsRatio")
                        .and_then(|v| v.as_str())
                        .unwrap_or("0")
                        .to_string(),
                    trend: o
                        .get("compareToPreviousPrice")
                        .and_then(|p| p.get("name"))
                        .and_then(|v| v.as_str())
                        .unwrap_or("UNCHANGED")
                        .to_string(),
                })
            });

        let (avg_price_usd, investor_count) =
            format_floor_fields(&floor_map, fx_rate, &reuters_code);
        items.push(UsStockItem {
            rank: i + 1,
            reuters_code,
            symbol_code,
            name,
            logo_url,
            sector,
            exchange,
            price,
            change,
            ratio,
            trend,
            over_market,
            trading_value,
            market_cap,
            avg_price_usd,
            investor_count,
            url: url_detail,
        });
    }

    Ok(UsStocksResponse {
        sort: sort_norm.to_string(),
        total_count: items.len(),
        items,
    })
}

fn format_comma_i64(n: i64) -> String {
    let neg = n < 0;
    let s = n.abs().to_string();
    let mut out = String::with_capacity(s.len() + s.len() / 3);
    for (idx, ch) in s.chars().rev().enumerate() {
        if idx > 0 && idx % 3 == 0 {
            out.push(',');
        }
        out.push(ch);
    }
    let formatted: String = out.chars().rev().collect();
    if neg {
        format!("-{}", formatted)
    } else {
        formatted
    }
}

fn format_krw_eok_jo(val: Option<f64>) -> String {
    let Some(v) = val else {
        return "-".to_string();
    };
    let eok = (v / 100_000_000.0).round() as i64;
    if eok >= 10_000 {
        let jo = eok / 10_000;
        let rem = eok % 10_000;
        if rem > 0 {
            format!("{}조 {}억", format_comma_i64(jo), format_comma_i64(rem))
        } else {
            format!("{}조", format_comma_i64(jo))
        }
    } else if eok > 0 {
        format!("{}억", format_comma_i64(eok))
    } else {
        let man = (v / 10_000.0).round() as i64;
        if man > 0 {
            format!("{}만", format_comma_i64(man))
        } else {
            "-".to_string()
        }
    }
}

#[tauri::command]
pub async fn fetch_kr_stocks(sort: String) -> Result<KrStocksResponse, String> {
    let sort_norm = if sort == "priceTop" {
        "priceTop"
    } else {
        "marketSum"
    };
    let url = format!(
        "https://stock.naver.com/api/domestic/market/stock/default?tradeType=KRX&marketType=ALL&orderType={}&startIdx=0&pageSize=100",
        sort_norm
    );
    let client = build_client()?;
    let json = fetch_json_with_referer(&client, &url, "https://stock.naver.com/").await?;
    let rows = json.as_array().cloned().unwrap_or_default();

    let rows_slice: Vec<Value> = rows.into_iter().take(100).collect();
    let codes: Vec<String> = rows_slice
        .iter()
        .filter_map(|r| r.get("itemcode").and_then(|v| v.as_str()).map(|s| s.to_string()))
        .collect();
    let floor_map = fetch_kr_stock_floor_map(&client, &codes).await;

    let mut items = Vec::with_capacity(rows_slice.len());
    for (i, row) in rows_slice.into_iter().enumerate() {
        let code = row
            .get("itemcode")
            .and_then(|v| v.as_str())
            .unwrap_or("")
            .to_string();
        if code.is_empty() {
            continue;
        }
        let up_down = row.get("upDownGb").and_then(|v| v.as_str()).unwrap_or("3");
        let trend = match up_down {
            "1" | "2" => "RISING",
            "4" | "5" => "FALLING",
            _ => "UNCHANGED",
        }
        .to_string();
        let price = parse_json_f64(row.get("nowPrice"))
            .map(|v| format_comma_i64(v.round() as i64))
            .unwrap_or_else(|| "-".to_string());
        let change = parse_json_f64(row.get("prevChangePrice"))
            .map(|v| format_comma_i64(v.round() as i64))
            .unwrap_or_else(|| "0".to_string());
        let market = match row.get("sosok").and_then(|v| v.as_str()) {
            Some("0") => "KOSPI",
            Some("1") => "KOSDAQ",
            _ => "KRX",
        }
        .to_string();

        let (avg_price_krw, investor_count) = format_kr_floor_fields(&floor_map, &code);
        items.push(KrStockItem {
            rank: i + 1,
            code: code.clone(),
            name: row
                .get("itemname")
                .and_then(|v| v.as_str())
                .unwrap_or(&code)
                .to_string(),
            market,
            logo_url: format!(
                "https://ssl.pstatic.net/imgstock/fn/real/logo/png/stock/Stock{}.png",
                code
            ),
            price,
            change,
            ratio: row
                .get("prevChangeRate")
                .and_then(|v| v.as_str())
                .unwrap_or("0")
                .to_string(),
            trend,
            trading_value: format_krw_eok_jo(parse_json_f64(row.get("tradeAmount"))),
            market_cap: format_krw_eok_jo(parse_json_f64(row.get("marketSum"))),
            per: parse_json_f64(row.get("per"))
                .map(|v| format!("{:.2}", v))
                .unwrap_or_else(|| "-".to_string()),
            pbr: parse_json_f64(row.get("pbr"))
                .map(|v| format!("{:.2}", v))
                .unwrap_or_else(|| "-".to_string()),
            avg_price_krw,
            investor_count,
            url: format!("https://m.stock.naver.com/domestic/stock/{}/total", code),
        });
    }

    Ok(KrStocksResponse {
        sort: sort_norm.to_string(),
        total_count: items.len(),
        items,
    })
}

fn format_usd_eok_jo(val: Option<f64>) -> String {
    let base = format_krw_eok_jo(val);
    if base == "-" {
        base
    } else {
        format!("{} USD", base)
    }
}

fn movement_to_trend(mv: &str) -> String {
    match mv.to_lowercase().as_str() {
        "rising" => "RISING",
        "falling" => "FALLING",
        _ => "UNCHANGED",
    }
    .to_string()
}

fn extract_etf_category(themes: Option<&Value>) -> String {
    let Some(arr) = themes.and_then(|v| v.as_array()) else {
        return "-".to_string();
    };
    let Some(first) = arr.first() else {
        return "-".to_string();
    };
    let large = first
        .get("largeCategoryName")
        .and_then(|v| v.as_str())
        .unwrap_or("");
    let mid = first
        .get("middleCategoryName")
        .and_then(|v| v.as_str())
        .unwrap_or("");
    if !large.is_empty() && !mid.is_empty() {
        format!("{} · {}", large, mid)
    } else if !large.is_empty() {
        large.to_string()
    } else if !mid.is_empty() {
        mid.to_string()
    } else {
        "-".to_string()
    }
}

#[tauri::command]
pub async fn fetch_us_etfs(sort: String) -> Result<UsEtfsResponse, String> {
    let sort_norm = if sort == "tradingValue" {
        "tradingValue"
    } else {
        "marketCap"
    };
    let url = format!(
        "https://stock.naver.com/api/stockSecurity/etfs/v2/foreign?sortType={}&sortDirection=desc&index=0&size=100",
        sort_norm
    );
    let client = build_client()?;
    let json = fetch_json_with_referer(&client, &url, "https://stock.naver.com/").await?;
    let rows = json
        .get("items")
        .and_then(|v| v.as_array())
        .cloned()
        .unwrap_or_default();

    let rows_slice: Vec<Value> = rows.into_iter().take(100).collect();
    let codes: Vec<String> = rows_slice
        .iter()
        .filter_map(|r| {
            r.get("itemCode")
                .or_else(|| r.get("symbolCode"))
                .and_then(|v| v.as_str())
                .map(|s| s.to_string())
        })
        .collect();
    let (fx_rate, floor_map) = fetch_us_stock_floor_map(&client, &codes).await;

    let mut items = Vec::with_capacity(rows_slice.len());
    for (i, row) in rows_slice.into_iter().enumerate() {
        let code = row
            .get("itemCode")
            .or_else(|| row.get("symbolCode"))
            .and_then(|v| v.as_str())
            .unwrap_or("")
            .to_string();
        if code.is_empty() {
            continue;
        }
        let symbol_code = row
            .get("symbolCode")
            .and_then(|v| v.as_str())
            .unwrap_or(&code)
            .to_string();
        let over_market = row
            .get("overMarketPriceInfo")
            .and_then(|o| o.as_object())
            .and_then(|o| {
                let over_p = parse_json_f64(o.get("currentPrice"))?;
                let sess_raw = o
                    .get("tradingSessionType")
                    .and_then(|v| v.as_str())
                    .unwrap_or("");
                let session = if sess_raw.contains("PRE") {
                    "Pre"
                } else if sess_raw.contains("AFTER") {
                    "After"
                } else {
                    "Over"
                }
                .to_string();
                let chg = parse_json_f64(o.get("changePrice"))
                    .map(|v| format!("{:.2}", v))
                    .unwrap_or_else(|| "0".to_string());
                Some(OverMarketInfo {
                    session,
                    status: "OPEN".to_string(),
                    price: format!("{:.2}", over_p),
                    change: chg,
                    ratio: o
                        .get("changeRate")
                        .and_then(|v| v.as_str())
                        .unwrap_or("0")
                        .to_string(),
                    trend: movement_to_trend(
                        o.get("priceMovement").and_then(|v| v.as_str()).unwrap_or(""),
                    ),
                })
            });

        let price = parse_json_f64(row.get("currentPrice"))
            .map(|v| format!("{:.2}", v))
            .unwrap_or_else(|| "-".to_string());
        let change = parse_json_f64(row.get("changePrice"))
            .map(|v| format!("{:.2}", v))
            .unwrap_or_else(|| "0".to_string());

        let (avg_price_usd, investor_count) =
            format_floor_fields(&floor_map, fx_rate, &code);
        items.push(UsEtfItem {
            rank: i + 1,
            reuters_code: code.clone(),
            symbol_code,
            name: row
                .get("itemName")
                .and_then(|v| v.as_str())
                .unwrap_or(&code)
                .to_string(),
            logo_url: row
                .get("itemLogoUrl")
                .and_then(|v| v.as_str())
                .unwrap_or("")
                .to_string(),
            category: extract_etf_category(row.get("belongingThemes")),
            exchange: row
                .get("exchangeCode")
                .and_then(|v| v.as_str())
                .unwrap_or("")
                .to_string(),
            price,
            change,
            ratio: row
                .get("changeRate")
                .and_then(|v| v.as_str())
                .unwrap_or("0")
                .to_string(),
            trend: movement_to_trend(
                row.get("priceMovement").and_then(|v| v.as_str()).unwrap_or(""),
            ),
            over_market,
            trading_value: format_usd_eok_jo(parse_json_f64(row.get("tradingValue"))),
            market_cap: format_usd_eok_jo(parse_json_f64(row.get("marketCap"))),
            avg_price_usd,
            investor_count,
            url: format!("https://m.stock.naver.com/worldstock/etf/{}/total", code),
        });
    }

    Ok(UsEtfsResponse {
        sort: sort_norm.to_string(),
        total_count: items.len(),
        items,
    })
}

fn extract_kr_etf_logo_url(item_name: &str) -> String {
    const BRANDS: &[(&str, &str)] = &[
        ("WON", "WON"),
        ("VITA", "VITA"),
        ("UNICORN", "UNICORN"),
        ("TRUSTON", "TRUSTON"),
        ("TREX", "TREX"),
        ("TIME", "TIME"),
        ("TIGER", "TIGER"),
        ("SOL", "SOL"),
        ("RISE", "RISE"),
        ("PLUS", "PLUS"),
        ("KODEX", "KODEX"),
        ("KoAct", "KoAct"),
        ("KIWOOM", "KIWOOM"),
        ("KCGI", "KCGI"),
        ("IBK", "IBK"),
        ("HK", "HK"),
        ("HANARO", "HANARO"),
        ("FOCUS", "FOCUS"),
        ("DAISHIN", "DAISHIN"),
        ("BNK", "BNK"),
        ("ACE", "ACE"),
        ("파워", "POWER"),
        ("에셋플러스", "ASSETPLUS"),
        ("마이티", "MIGHTY"),
        ("마이다스", "MIDAS"),
        ("1Q", "1Q"),
    ];
    let trimmed = item_name.trim();
    let prefix = trimmed.split_whitespace().next().unwrap_or("");
    let brand = BRANDS
        .iter()
        .find(|(k, _)| *k == prefix)
        .or_else(|| BRANDS.iter().find(|(k, _)| trimmed.starts_with(*k)))
        .map(|(_, v)| *v);
    match brand {
        Some(b) => format!("https://ssl.pstatic.net/imgstock/fn/real/logo/etf/StockKRETF{}.svg", b),
        None => String::new(),
    }
}

#[tauri::command]
pub async fn fetch_kr_etfs(sort: String) -> Result<KrEtfsResponse, String> {
    let sort_norm = if sort == "tradingValueDesc" {
        "tradingValueDesc"
    } else {
        "aumDesc"
    };
    let url = format!(
        "https://stock.naver.com/api/stockSecurity/etfs/v3/domestic?listingType={}&index=0&size=100",
        sort_norm
    );
    let client = build_client()?;
    let json = fetch_json_with_referer(&client, &url, "https://stock.naver.com/").await?;
    let rows = json
        .get("items")
        .and_then(|v| v.as_array())
        .cloned()
        .unwrap_or_default();

    let rows_slice: Vec<Value> = rows.into_iter().take(100).collect();
    let codes: Vec<String> = rows_slice
        .iter()
        .filter_map(|r| r.get("itemCode").and_then(|v| v.as_str()).map(|s| s.to_string()))
        .collect();
    let floor_map = fetch_kr_stock_floor_map(&client, &codes).await;

    let mut items = Vec::with_capacity(rows_slice.len());
    for (i, row) in rows_slice.into_iter().enumerate() {
        let code = row
            .get("itemCode")
            .and_then(|v| v.as_str())
            .unwrap_or("")
            .to_string();
        if code.is_empty() {
            continue;
        }
        let src = row.get("krx").unwrap_or(&row);
        let price = parse_json_f64(src.get("currentPrice"))
            .map(|v| format_comma_i64(v.round() as i64))
            .unwrap_or_else(|| "-".to_string());
        let change = parse_json_f64(src.get("changePrice"))
            .map(|v| format_comma_i64(v.round() as i64))
            .unwrap_or_else(|| "0".to_string());
        let ratio = src
            .get("changeRate")
            .and_then(|v| v.as_str())
            .unwrap_or("0")
            .to_string();
        let trend = movement_to_trend(
            src.get("priceMovement")
                .and_then(|v| v.as_str())
                .unwrap_or(""),
        );

        let item_name = row
            .get("itemName")
            .and_then(|v| v.as_str())
            .unwrap_or(&code)
            .to_string();
        let logo_url = extract_kr_etf_logo_url(&item_name);

        let (avg_price_krw, investor_count) = format_kr_floor_fields(&floor_map, &code);
        items.push(KrEtfItem {
            rank: i + 1,
            code: code.clone(),
            name: item_name,
            market: row
                .get("marketType")
                .and_then(|v| v.as_str())
                .unwrap_or("KRX")
                .to_string(),
            logo_url,
            price,
            change,
            ratio,
            trend,
            trading_value: format_krw_eok_jo(parse_json_f64(src.get("tradingValue"))),
            market_cap: format_krw_eok_jo(parse_json_f64(row.get("totalNetAssets"))),
            category: row
                .get("etfType")
                .and_then(|v| v.as_str())
                .unwrap_or("-")
                .to_string(),
            avg_price_krw,
            investor_count,
            url: format!("https://m.stock.naver.com/domestic/stock/{}/", code),
        });
    }

    Ok(KrEtfsResponse {
        sort: sort_norm.to_string(),
        total_count: items.len(),
        items,
    })
}

#[tauri::command]
pub fn open_external_url(app: tauri::AppHandle, url: String) -> Result<(), String> {
    if !url.starts_with("https://") && !url.starts_with("http://") {
        return Err("Only http/https URLs are allowed".to_string());
    }
    use tauri_plugin_opener::OpenerExt;
    app.opener()
        .open_url(url, None::<&str>)
        .map_err(|e| e.to_string())
}

}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .invoke_handler(tauri::generate_handler![
            commands::fetch_market_index,
            commands::fetch_market_index_chart,
            commands::fetch_news_feed,
            commands::fetch_kr_dashboard,
            commands::fetch_kr_index_chart,
            commands::fetch_kr_investor_page,
            commands::fetch_kr_pension_daily,
            commands::fetch_us_dashboard,
            commands::fetch_us_chart,
            commands::fetch_us_stocks,
            commands::fetch_kr_stocks,
            commands::fetch_us_etfs,
            commands::fetch_kr_etfs,
            commands::open_external_url
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
