#!/usr/bin/env python3
"""
Lightweight local dev server for naver-denoised.
Serves static files from ./src and provides /api/market-index matching Rust Tauri command schema.
"""

import json
import os
import time
import urllib.parse
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta, timezone
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

PORT = int(os.environ.get("PORT", "8765"))
SRC_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "src")

HEADERS = {
    "User-Agent": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
    "Referer": "https://m.stock.naver.com/",
}


def fetch_json(url: str, referer: str = "https://m.stock.naver.com/"):
    req_headers = {**HEADERS, "Referer": referer}
    req = urllib.request.Request(url, headers=req_headers)
    with urllib.request.urlopen(req, timeout=10) as resp:
        return json.loads(resp.read().decode("utf-8"))


def parse_number(val: str):
    try:
        return float(val.replace(",", "").strip())
    except (ValueError, AttributeError):
        return None


def extract_history(prices_json):
    by_date = {}
    if not prices_json or not isinstance(prices_json.get("result"), list):
        return []
    for row in prices_json["result"]:
        date_raw = row.get("localTradedAt") or ""
        price_raw = row.get("closePrice") or ""
        if len(date_raw) >= 10:
            num = parse_number(price_raw)
            if num is not None:
                by_date[date_raw[:10]] = num
    return [{"time": d, "value": by_date[d]} for d in sorted(by_date.keys())]


def extract_next_release(detail):
    for info in detail.get("marketIndexTotalInfos") or []:
        if info.get("code") == "nextReleaseDate":
            return info.get("value")
    return None


def fetch_single_item(category: str, code: str, with_prices: bool):
    detail_url = (
        f"https://m.stock.naver.com/front-api/marketIndex/productDetail"
        f"?category={category}&reutersCode={code}"
    )
    try:
        detail_json = fetch_json(detail_url)
    except Exception as exc:
        print(f"[WARN] detail fetch failed ({category}/{code}): {exc}")
        return None

    result = detail_json.get("result")
    if not result:
        return None

    history = []
    if with_prices:
        prices_url = (
            f"https://m.stock.naver.com/front-api/marketIndex/prices"
            f"?category={category}&reutersCode={code}&page=1"
        )
        try:
            history = extract_history(fetch_json(prices_url))
        except Exception as exc:
            print(f"[WARN] prices fetch failed ({category}/{code}): {exc}")

    is_futures_cat = category in ("energy", "metals")
    if with_prices and is_futures_cat and not history:
        now_kst = datetime.now(timezone.utc) + timedelta(hours=9)
        start_dt = (now_kst - timedelta(days=30)).strftime("%Y%m%d0000")
        end_dt = now_kst.strftime("%Y%m%d2359")
        fallback_url = (
            f"https://m.stock.naver.com/api/chart/foreign/futures/{urllib.parse.quote(code)}/day"
            f"?startDateTime={start_dt}&endDateTime={end_dt}"
        )
        try:
            arr = fetch_json(fallback_url, referer="https://m.stock.naver.com/")
            by_date = {}
            for row in arr or []:
                d = format_yyyymmdd(row.get("localDate"))
                v = parse_float(row.get("closePrice"))
                if d and v is not None:
                    by_date[d] = v
            history = [{"time": d, "value": by_date[d]} for d in sorted(by_date.keys())]
        except Exception as exc:
            print(f"[WARN] futures chart fallback failed ({category}/{code}): {exc}")

    price = result.get("closePrice") or "-"
    change = result.get("fluctuations") or "0"
    ratio = result.get("fluctuationsRatio") or "0"
    trend = (result.get("fluctuationsType") or {}).get("name") or "UNCHANGED"

    if is_futures_cat and (str(change).strip() in ("", "-") or str(ratio).strip() in ("", "-")) and len(history) >= 2:
        prev_v = history[-2]["value"]
        cur_v = history[-1]["value"]
        if prev_v != 0:
            diff = cur_v - prev_v
            if abs(diff) > 1e-9:
                pct = (diff / prev_v) * 100.0
                frac = price.split(".", 1)[1] if "." in price else ""
                decimals = min(max(len(frac), 2), 4)
                change = f"{diff:,.{decimals}f}"
                ratio = f"{pct:.2f}"
                trend = "RISING" if diff > 0 else "FALLING"

    cutoff = (datetime.now(timezone.utc) + timedelta(hours=9) - timedelta(days=14)).strftime("%Y-%m-%d")
    history = [pt for pt in history if pt["time"] >= cutoff]

    return {
        "category": category,
        "code": result.get("reutersCode") or code,
        "name": result.get("name") or code,
        "price": price,
        "change": change,
        "ratio": ratio,
        "trend": trend,
        "unit": result.get("unit") or "",
        "tradedAt": result.get("localTradedAt") or "",
        "marketStatus": result.get("marketStatus") or "",
        "nextReleaseDate": extract_next_release(result),
        "description": result.get("description"),
        "history": history,
    }


def fetch_category_chunked(category: str, codes: list[str], with_prices: bool):
    items = []
    with ThreadPoolExecutor(max_workers=4) as pool:
        for i in range(0, len(codes), 4):
            chunk = codes[i : i + 4]
            results = list(pool.map(lambda c: fetch_single_item(category, c, with_prices), chunk))
            items.extend([r for r in results if r is not None])
            time.sleep(0.08)
    return items


def fetch_upbit_market_item(category: str, market: str, name: str, unit: str, description: str):
    try:
        ticker_arr = fetch_json(
            f"https://api.upbit.com/v1/ticker?markets={urllib.parse.quote(market)}",
            referer="https://upbit.com/",
        )
        t = ticker_arr[0]
        trade_price = float(t["trade_price"])
        signed_chg = float(t.get("signed_change_price") or 0.0)
        signed_rate = float(t.get("signed_change_rate") or 0.0) * 100.0
        chg_flag = t.get("change") or ""
        trend = "RISING" if chg_flag == "RISE" else ("FALLING" if chg_flag == "FALL" else "UNCHANGED")
        d_kst = t.get("trade_date_kst") or ""
        tm_kst = t.get("trade_time_kst") or ""
        traded_at = (
            f"{d_kst[:4]}-{d_kst[4:6]}-{d_kst[6:8]}T{tm_kst[:2]}:{tm_kst[2:4]}:{tm_kst[4:6]}"
            if len(d_kst) == 8 and len(tm_kst) == 6
            else ""
        )
        candles = fetch_json(
            f"https://api.upbit.com/v1/candles/days?market={urllib.parse.quote(market)}&count=15",
            referer="https://upbit.com/",
        )
        cutoff = (datetime.now(timezone.utc) + timedelta(hours=9) - timedelta(days=14)).strftime("%Y-%m-%d")
        hist_map = {}
        for row in candles or []:
            dt = row.get("candle_date_time_kst") or ""
            if len(dt) >= 10 and row.get("trade_price") is not None:
                hist_map[dt[:10]] = float(row["trade_price"])
        history = [{"time": k, "value": hist_map[k]} for k in sorted(hist_map.keys()) if k >= cutoff]
        return {
            "category": category,
            "code": market,
            "name": name,
            "price": f"{trade_price:,.2f}",
            "change": f"{signed_chg:,.2f}",
            "ratio": f"{signed_rate:.2f}",
            "trend": trend,
            "unit": unit,
            "tradedAt": traded_at,
            "marketStatus": "24H",
            "nextReleaseDate": None,
            "description": description,
            "history": history,
        }
    except Exception as exc:
        print(f"[WARN] upbit failed ({market}): {exc}")
        return None


def build_market_index_payload():
    energy = fetch_category_chunked("energy", ["CLcv1", "LCOcv1", "DCBc1"], True)
    metals = fetch_category_chunked("metals", ["GCcv1", "SIcv1", "HGcv1"], True)
    usdt = fetch_upbit_market_item(
        "energy",
        "KRW-USDT",
        "테더 (USDT)",
        "KRW",
        "업비트 원화 마켓 기준 테더(USDT) 시세입니다.",
    )
    btc = fetch_upbit_market_item(
        "metals",
        "USDT-BTC",
        "비트코인 (BTC)",
        "USDT",
        "업비트 USDT 마켓 기준 비트코인(BTC) 시세입니다.",
    )
    if usdt:
        energy.insert(0, usdt)
    if btc:
        metals.insert(0, btc)
    return {
        "categories": {
            "exchange": fetch_category_chunked(
                "exchange", ["FX_USDKRW", "FX_EURKRW", "FX_JPYKRW", ".DXY"], True
            ),
            "bond": fetch_category_chunked(
                "bond",
                [
                    "KR2YT=RR", "KR5YT=RR", "KR10YT=RR", "KR30YT=RR",
                    "US2YT=RR", "US5YT=RR", "US10YT=RR", "US30YT=RR",
                ],
                True,
            ),
            "standardInterest": fetch_category_chunked(
                "standardInterest", ["KOR", "USA", "EUZ", "JPN"], False
            ),
            "energy": energy,
            "metals": metals,
        }
    }


def parse_float(val):
    if isinstance(val, (int, float)):
        return float(val)
    if isinstance(val, str):
        return parse_number(val)
    return None


def parse_yyyymmddhhmmss(raw: str):
    digits = "".join(ch for ch in (raw or "") if ch.isdigit())
    if len(digits) < 12:
        return None
    dt = datetime.strptime(digits[:14].ljust(14, "0"), "%Y%m%d%H%M%S").replace(tzinfo=timezone.utc)
    return int(dt.timestamp()), dt.strftime("%Y-%m-%d %H:%M")


def format_yyyymmdd(raw: str):
    digits = "".join(ch for ch in (raw or "") if ch.isdigit())
    if len(digits) < 8:
        return None
    return f"{digits[:4]}-{digits[4:6]}-{digits[6:8]}"


def build_market_chart_payload(category: str, code: str, range_key: str):
    range_norm = (range_key or "3M").upper()
    if range_norm not in ("1D", "3M", "1Y", "5Y"):
        raise ValueError(f"Unsupported range: {range_key}")

    is_intraday = range_norm == "1D"

    if code in ("KRW-USDT", "USDT-BTC"):
        q_code = urllib.parse.quote(code)
        upbit_url = {
            "1D": f"https://api.upbit.com/v1/candles/minutes/10?market={q_code}&count=144",
            "3M": f"https://api.upbit.com/v1/candles/days?market={q_code}&count=90",
            "1Y": f"https://api.upbit.com/v1/candles/weeks?market={q_code}&count=52",
            "5Y": f"https://api.upbit.com/v1/candles/months?market={q_code}&count=60",
        }[range_norm]
        arr = fetch_json(upbit_url, referer="https://upbit.com/")
        dedup = {}
        for row in arr or []:
            dt_str = row.get("candle_date_time_kst") or ""
            val = parse_float(row.get("trade_price"))
            if val is None:
                continue
            if is_intraday:
                parsed_dt = parse_yyyymmddhhmmss(dt_str)
                if parsed_dt is not None:
                    ts, label = parsed_dt
                    dedup[ts] = {
                        "time": ts,
                        "label": label,
                        "value": val,
                        "open": parse_float(row.get("opening_price")),
                        "high": parse_float(row.get("high_price")),
                        "low": parse_float(row.get("low_price")),
                    }
            else:
                date_str = format_yyyymmdd(dt_str)
                if date_str:
                    dedup[date_str] = {
                        "time": date_str,
                        "label": date_str,
                        "value": val,
                        "open": parse_float(row.get("opening_price")),
                        "high": parse_float(row.get("high_price")),
                        "low": parse_float(row.get("low_price")),
                    }
        points = [dedup[k] for k in sorted(dedup.keys())]
        return {
            "category": category,
            "code": code,
            "range": range_norm,
            "isIntraday": is_intraday,
            "points": points,
        }

    if category in ("energy", "metals") and not is_intraday:
        period, days = {
            "3M": ("day", 95),
            "1Y": ("week", 370),
            "5Y": ("month", 365 * 5 + 30),
        }[range_norm]
        now_kst = datetime.now(timezone.utc) + timedelta(hours=9)
        start_dt = (now_kst - timedelta(days=days)).strftime("%Y%m%d0000")
        end_dt = now_kst.strftime("%Y%m%d2359")
        url = (
            f"https://m.stock.naver.com/api/chart/foreign/futures/{urllib.parse.quote(code)}/{period}"
            f"?startDateTime={start_dt}&endDateTime={end_dt}"
        )
        arr = fetch_json(url, referer="https://m.stock.naver.com/")
        dedup = {}
        for row in arr or []:
            d = format_yyyymmdd(row.get("localDate"))
            v = parse_float(row.get("closePrice"))
            if d and v is not None:
                dedup[d] = {
                    "time": d,
                    "label": d,
                    "value": v,
                    "open": parse_float(row.get("openPrice")),
                    "high": parse_float(row.get("highPrice")),
                    "low": parse_float(row.get("lowPrice")),
                }
        return {
            "category": category,
            "code": code,
            "range": range_norm,
            "isIntraday": False,
            "points": [dedup[k] for k in sorted(dedup.keys())],
        }

    is_fx_bank = category == "exchange" and code.startswith("FX_") and len(code) >= 6

    if is_fx_bank:
        currency = code[3:6]
        if is_intraday:
            url = (
                "https://m.stock.naver.com/front-api/chart/marketIndex/exchangeRate/day"
                f"?currency={urllib.parse.quote(currency)}&bankType=hana"
            )
        else:
            p_type, p_range = {
                "3M": ("month", 3),
                "1Y": ("year", 1),
                "5Y": ("year", 5),
            }[range_norm]
            url = (
                "https://m.stock.naver.com/front-api/chart/marketIndex/exchangeRate/period"
                f"?currency={urllib.parse.quote(currency)}&bankType=hana"
                f"&periodType={p_type}&range={p_range}"
            )
    else:
        if category == "bond":
            chart_info_type = "governmentBond"
        elif category == "exchange":
            chart_info_type = "index"
        elif category in ("energy", "metals"):
            chart_info_type = "futures"
        else:
            raise ValueError(f"Unsupported chart category: {category}")

        script_chart_type = {
            "1D": "day",
            "3M": "areaMonthThree",
            "1Y": "areaYear",
            "5Y": "areaYearFive",
        }[range_norm]
        qs = urllib.parse.urlencode({
            "reutersCode": code,
            "category": category,
            "chartInfoType": chart_info_type,
            "scriptChartType": script_chart_type,
        })
        url = f"https://m.stock.naver.com/front-api/chart/pricesByPeriod?{qs}"

    data = fetch_json(url)
    price_infos = (data.get("result") or {}).get("priceInfos") or []
    dedup = {}

    for row in price_infos:
        if is_intraday:
            raw_dt = row.get("tradeBaseAt") if is_fx_bank else row.get("localDateTime")
            parsed_dt = parse_yyyymmddhhmmss(raw_dt)
            val = parse_float(row.get("currentPrice"))
            if parsed_dt is not None and val is not None:
                ts, label = parsed_dt
                dedup[ts] = {
                    "time": ts,
                    "label": label,
                    "value": val,
                    "open": None,
                    "high": None,
                    "low": None,
                }
        else:
            date_str = format_yyyymmdd(row.get("localDate"))
            val = parse_float(row.get("closingPrice") if is_fx_bank else row.get("closePrice"))
            if date_str and val is not None:
                dedup[date_str] = {
                    "time": date_str,
                    "label": date_str,
                    "value": val,
                    "open": parse_float(row.get("openPrice")),
                    "high": parse_float(row.get("highPrice")),
                    "low": parse_float(row.get("lowPrice")),
                }

    points = [dedup[k] for k in sorted(dedup.keys())]
    return {
        "category": category,
        "code": code,
        "range": range_norm,
        "isIntraday": is_intraday,
        "points": points,
    }


def format_news_datetime(raw: str):
    digits = "".join(ch for ch in (raw or "") if ch.isdigit())
    if len(digits) >= 12:
        return f"{digits[:4]}-{digits[4:6]}-{digits[6:8]} {digits[8:10]}:{digits[10:12]}"
    if raw and "T" in raw:
        return raw[:16].replace("T", " ")
    return raw or ""


def fetch_news_category(category: str):
    url = f"https://m.stock.naver.com/front-api/news/category?category={category}&pageSize=50&page=1"
    data = fetch_json(url)
    items = []
    for row in (data.get("result") or [])[:50]:
        office_id = str(row.get("officeId") or "")
        article_id = str(row.get("articleId") or "")
        if not office_id or not article_id:
            continue
        items.append({
            "id": f"{office_id}-{article_id}",
            "title": row.get("titleFull") or row.get("title") or "",
            "summary": (row.get("body") or "").strip(),
            "source": row.get("officeName") or "",
            "publishedAt": format_news_datetime(row.get("datetime") or ""),
            "url": f"https://n.news.naver.com/mnews/article/{office_id}/{article_id}",
            "tag": "실시간 속보" if category == "flashnews" else "많이 본 뉴스",
            "viewCount": None,
        })
    return items


def fetch_economic_trend():
    url = "https://m.stock.naver.com/front-api/moneystory/list?tab=economicTrend&size=50&page=0"
    data = fetch_json(url)
    raw_list = ((data.get("result") or {}).get("moneyContentList")) or []
    items = []
    for row in raw_list[:50]:
        item_id = row.get("id")
        if item_id is None:
            continue
        category_obj = row.get("category") or {}
        channel_obj = row.get("channel") or {}
        sub_name = category_obj.get("subName") or "경제동향"
        main_id = category_obj.get("mainId")
        channel_id = channel_obj.get("id")
        channel_name = channel_obj.get("name") or ""
        summary = (row.get("aiSummary") or row.get("teaser") or "").strip()
        display_at = (row.get("displayAt") or "")[:16].replace("T", " ")
        if channel_id is not None and main_id is not None:
            detail_url = f"https://story.pay.naver.com/content/{item_id}_{channel_id}_C{main_id}"
        else:
            detail_url = f"https://m.stock.naver.com/investment/moneystory/detail/{item_id}"
        items.append({
            "id": str(item_id),
            "title": row.get("title") or "",
            "summary": summary,
            "source": channel_name,
            "publishedAt": display_at,
            "url": detail_url,
            "tag": sub_name,
            "viewCount": row.get("viewCount"),
        })
    return items


def build_news_feed_payload():
    with ThreadPoolExecutor(max_workers=3) as pool:
        f_flash = pool.submit(fetch_news_category, "flashnews")
        f_rank = pool.submit(fetch_news_category, "ranknews")
        f_econ = pool.submit(fetch_economic_trend)
        return {
            "flashnews": f_flash.result(),
            "ranknews": f_rank.result(),
            "economicTrend": f_econ.result(),
        }


def build_kr_index_chart_payload(code: str, period: str = "day"):
    period_norm = (period or "day").lower()
    if period_norm == "minute":
        url = f"https://api.stock.naver.com/chart/domestic/index/{urllib.parse.quote(code)}/minute"
        arr = fetch_json(url)
        dedup = {}
        if isinstance(arr, list):
            for row in arr:
                ts, label = parse_yyyymmddhhmmss(row.get("localDateTime") or "")
                c = parse_float(row.get("currentPrice"))
                if c is None:
                    c = parse_float(row.get("closePrice"))
                o = parse_float(row.get("openPrice"))
                h = parse_float(row.get("highPrice"))
                l = parse_float(row.get("lowPrice"))
                v = parse_float(row.get("accumulatedTradingVolume"))
                if ts is not None and c is not None:
                    dedup[ts] = {
                        "time": ts,
                        "label": label,
                        "open": o if o is not None else c,
                        "high": h if h is not None else c,
                        "low": l if l is not None else c,
                        "close": c,
                        "volume": int(v) if v is not None else 0,
                    }
        points = [dedup[k] for k in sorted(dedup.keys())]
        return {"code": code, "period": period_norm, "points": points}

    if period_norm not in ("day", "week", "month"):
        raise ValueError(f"Unsupported period: {period}")
    days = {"day": 365, "week": 365 * 3, "month": 365 * 10}[period_norm]
    now = datetime.now(timezone.utc) + timedelta(hours=9)
    start_dt = (now - timedelta(days=days)).strftime("%Y%m%d0000")
    end_dt = now.strftime("%Y%m%d2359")
    url = (
        f"https://api.stock.naver.com/chart/domestic/index/{urllib.parse.quote(code)}/{period_norm}"
        f"?startDateTime={start_dt}&endDateTime={end_dt}"
    )
    arr = fetch_json(url)
    dedup = {}
    if isinstance(arr, list):
        for row in arr:
            d = format_yyyymmdd(row.get("localDate"))
            c = parse_float(row.get("closePrice"))
            o = parse_float(row.get("openPrice"))
            h = parse_float(row.get("highPrice"))
            l = parse_float(row.get("lowPrice"))
            v = parse_float(row.get("accumulatedTradingVolume"))
            if d and c is not None:
                dedup[d] = {
                    "time": d,
                    "open": o if o is not None else c,
                    "high": h if h is not None else c,
                    "low": l if l is not None else c,
                    "close": c,
                    "volume": int(v) if v is not None else 0,
                }
    points = [dedup[k] for k in sorted(dedup.keys())]
    return {"code": code, "period": period_norm, "points": points}


def fetch_kr_index_card(code: str):
    basic = fetch_json(f"https://m.stock.naver.com/api/index/{code}/basic")
    integration = None
    if code in ("KOSPI", "KOSDAQ"):
        try:
            integ_raw = fetch_json(f"https://m.stock.naver.com/api/index/{code}/integration")
            integration = {
                "dealTrendInfo": integ_raw.get("dealTrendInfo"),
                "programTrendInfo": integ_raw.get("programTrendInfo"),
                "upDownStockInfo": integ_raw.get("upDownStockInfo"),
            }
        except Exception as exc:
            print(f"[WARN] integration failed ({code}): {exc}")

    chart_payload = build_kr_index_chart_payload(code, "minute")
    return {
        "code": code,
        "name": basic.get("stockName") or code,
        "price": basic.get("closePrice") or "-",
        "change": basic.get("compareToPreviousClosePrice") or "0",
        "ratio": basic.get("fluctuationsRatio") or "0",
        "trend": (basic.get("compareToPreviousPrice") or {}).get("name") or "UNCHANGED",
        "tradedAt": basic.get("localTradedAt") or "",
        "marketStatus": basic.get("marketStatus") or "",
        "integration": integration,
        "history": chart_payload["points"],
    }


def extract_investor_row(row: dict, include_time: bool):
    by_gubun = {}
    for item in row.get("netAmounts") or []:
        g = str(item.get("investorGubun") or "")
        val = parse_float(item.get("diffValue"))
        if g and val is not None:
            by_gubun[g] = val

    def to_eok(codes):
        total = sum(by_gubun.get(c, 0.0) for c in codes)
        return round(total / 100_000_000)

    raw_time = row.get("time") or ""
    time_str = f"{raw_time[:2]}:{raw_time[2:4]}" if len(raw_time) >= 4 else ""
    out = {
        "bizdate": format_yyyymmdd(row.get("bizdate")) or (row.get("bizdate") or ""),
        "personal": to_eok(["8000"]),
        "foreign": to_eok(["9000", "9001"]),
        "institution": to_eok(["1000", "2000", "3000", "3100", "4000", "5000", "6000"]),
        "financial": to_eok(["1000"]),
        "trust": to_eok(["3000"]),
        "pension": to_eok(["6000"]),
        "etcCorp": to_eok(["7100"]),
    }
    if include_time:
        out["time"] = time_str
    return out


def fetch_kr_investor_trend_raw_page(kind: str, page: int = 1):
    kind_norm = "time" if kind == "time" else "daily"
    page_num = max(1, int(page))
    url = (
        f"https://stock.naver.com/api/domestic/market/trend/{kind_norm}"
        f"?stockExchangeType=KRX&marketType=KOSPI&startIdx={page_num - 1}"
    )
    data = fetch_json(url, referer="https://stock.naver.com/")
    raw_total = max(1, int(data.get("totalPages") or 1))
    rows = [extract_investor_row(r, include_time=(kind_norm == "time")) for r in (data.get("content") or [])]
    return rows, raw_total


def fetch_kr_time_regular_rows(first_page=None):
    first_rows, raw_total = first_page if first_page is not None else fetch_kr_investor_trend_raw_page("time", 1)
    by_key = {}

    def insert_rows(rows):
        for r in rows:
            tm = r.get("time") or ""
            if tm and tm <= "15:35":
                by_key[(r["bizdate"], tm)] = r

    insert_rows(first_rows)
    max_p = min(raw_total, 30)
    if max_p > 1:
        with ThreadPoolExecutor(max_workers=10) as pool:
            futs = [pool.submit(fetch_kr_investor_trend_raw_page, "time", p) for p in range(2, max_p + 1)]
            for f in futs:
                try:
                    rows, _ = f.result()
                    insert_rows(rows)
                except Exception:
                    pass

    return [by_key[k] for k in sorted(by_key.keys(), reverse=True)]


def fetch_kr_investor_trend_page(kind: str, page: int = 1):
    kind_norm = "time" if kind == "time" else "daily"
    if kind_norm == "time":
        all_rows = fetch_kr_time_regular_rows()
        total_pages = max(1, min((len(all_rows) + 19) // 20, 20))
        cur_page = max(1, min(int(page), total_pages))
        start = (cur_page - 1) * 20
        return {
            "kind": kind_norm,
            "page": cur_page,
            "totalPages": total_pages,
            "rows": all_rows[start:start + 20],
        }
    rows, raw_total = fetch_kr_investor_trend_raw_page(kind_norm, page)
    total_pages = max(1, min(raw_total, 20))
    return {
        "kind": kind_norm,
        "page": min(max(1, int(page)), total_pages),
        "totalPages": total_pages,
        "rows": rows,
    }


def build_pension_minute_card_from_rows(regular_rows_desc: list):
    dedup = {}
    for r in regular_rows_desc:
        tm = r.get("time") or ""
        if not tm or tm > "15:35":
            continue
        parsed_dt = parse_yyyymmddhhmmss(f"{r['bizdate']} {tm}00")
        if parsed_dt is not None:
            ts, label = parsed_dt
            val = float(r["pension"])
            dedup[ts] = (
                {
                    "time": ts,
                    "label": label,
                    "open": val,
                    "high": val,
                    "low": val,
                    "close": val,
                    "volume": 0,
                },
                r["pension"],
                r["bizdate"],
                tm,
            )

    if not dedup:
        return None

    entries = [dedup[k] for k in sorted(dedup.keys())]
    last_pt, last_val, last_date, last_tm = entries[-1]
    first_val = entries[0][1]
    diff = last_val - first_val
    trend = "RISING" if last_val > 0 else ("FALLING" if last_val < 0 else "UNCHANGED")
    price_str = f"+{last_val:,}억" if last_val > 0 else f"{last_val:,}억"
    change_str = f"+{diff:,}억" if diff > 0 else f"{diff:,}억"

    return {
        "code": "PENSION",
        "name": "연기금 순매수",
        "price": price_str,
        "change": change_str,
        "ratio": "",
        "trend": trend,
        "tradedAt": f"{last_date}T{last_tm}",
        "marketStatus": "KRX · 억원",
        "integration": None,
        "history": [e[0] for e in entries],
    }


def fetch_kr_pension_daily_payload(pages: int = 13):
    max_pages = max(1, min(int(pages), 20))
    dedup = {}
    with ThreadPoolExecutor(max_workers=10) as pool:
        futs = [pool.submit(fetch_kr_investor_trend_page, "daily", p) for p in range(1, max_pages + 1)]
        for f in futs:
            try:
                for r in f.result()["rows"]:
                    if r.get("bizdate"):
                        dedup[r["bizdate"]] = r["pension"]
            except Exception:
                pass
    return [{"time": k, "value": dedup[k]} for k in sorted(dedup.keys())]


def fetch_kr_deposit_trend():
    url = "https://stock.naver.com/api/domestic/market/trendDeposit"
    data = fetch_json(url, referer="https://stock.naver.com/")
    rows = data.get("content") or []
    out = []
    for r in rows:
        out.append({
            "bizdate": format_yyyymmdd(r.get("bizdate")) or (r.get("bizdate") or ""),
            "customerDeposit": parse_float(r.get("customerDeposit")),
            "customerDepositDiff": parse_float(r.get("customerDepositDiff")),
            "creditLoan": parse_float(r.get("creditLoan")),
            "creditLoanDiff": parse_float(r.get("creditLoanDiff")),
            "stockFund": parse_float(r.get("beneficiaryCertificateStock")),
            "stockFundDiff": parse_float(r.get("beneficiaryCertificateStockDiff")),
            "bondFund": parse_float(r.get("beneficiaryCertificateBond")),
            "bondFundDiff": parse_float(r.get("beneficiaryCertificateBondDiff")),
            "mixedFund": parse_float(r.get("beneficiaryCertificateMixing")),
            "mixedFundDiff": parse_float(r.get("beneficiaryCertificateMixingDiff")),
        })
    return out


def build_kr_dashboard_payload():
    with ThreadPoolExecutor(max_workers=6) as pool:
        f_indices = [pool.submit(fetch_kr_index_card, c) for c in ("KOSPI", "KOSDAQ", "FUT")]
        f_time = pool.submit(fetch_kr_investor_trend_raw_page, "time", 1)
        f_daily = pool.submit(fetch_kr_investor_trend_page, "daily", 1)
        f_dep = pool.submit(fetch_kr_deposit_trend)
        regular_time_rows = fetch_kr_time_regular_rows(f_time.result())
        time_total_pages = max(1, min((len(regular_time_rows) + 19) // 20, 20))
        daily_res = f_daily.result()
        pension_card = build_pension_minute_card_from_rows(regular_time_rows)
        indices = [f.result() for f in f_indices]
        if pension_card:
            indices.append(pension_card)
        return {
            "indices": indices,
            "investorTrend": {
                "time": regular_time_rows[:20],
                "daily": daily_res["rows"],
                "timeTotalPages": time_total_pages,
                "dailyTotalPages": daily_res["totalPages"],
            },
            "depositTrend": f_dep.result(),
        }


US_INDEX_CODES = [".INX", ".NDX", ".DJI", ".SOX", ".IXIC", ".VIX"]
US_FUTURES_CODES = ["EScv1", "NQcv1", "YMcv1"]


def build_us_chart_payload(kind: str, code: str, period: str = "day"):
    kind_norm = (kind or "index").lower()
    if kind_norm not in ("index", "futures"):
        raise ValueError(f"Unsupported US kind: {kind}")
    period_norm = (period or "day").lower()
    if period_norm not in ("day", "week", "month"):
        raise ValueError(f"Unsupported period: {period}")
    days = {"day": 365, "week": 365 * 3, "month": 365 * 10}[period_norm]
    now = datetime.now(timezone.utc) + timedelta(hours=9)
    start_dt = (now - timedelta(days=days)).strftime("%Y%m%d0000")
    end_dt = now.strftime("%Y%m%d2359")
    base_url = "https://m.stock.naver.com/api" if kind_norm == "futures" else "https://api.stock.naver.com"
    url = (
        f"{base_url}/chart/foreign/{kind_norm}/{urllib.parse.quote(code)}/{period_norm}"
        f"?startDateTime={start_dt}&endDateTime={end_dt}"
    )
    arr = fetch_json(url, referer="https://m.stock.naver.com/")
    dedup = {}
    if isinstance(arr, list):
        for row in arr:
            d = format_yyyymmdd(row.get("localDate"))
            c = parse_float(row.get("closePrice"))
            o = parse_float(row.get("openPrice"))
            h = parse_float(row.get("highPrice"))
            l = parse_float(row.get("lowPrice"))
            v = parse_float(row.get("accumulatedTradingVolume"))
            if d and c is not None:
                dedup[d] = {
                    "time": d,
                    "open": o if o is not None else c,
                    "high": h if h is not None else c,
                    "low": l if l is not None else c,
                    "close": c,
                    "volume": int(v) if v is not None else 0,
                }
    points = [dedup[k] for k in sorted(dedup.keys())]
    return {"kind": kind_norm, "code": code, "period": period_norm, "points": points}


def fetch_us_card(kind: str, code: str):
    basic = fetch_json(
        f"https://api.stock.naver.com/{kind}/{urllib.parse.quote(code)}/basic",
        referer="https://stock.naver.com/",
    )
    chart_payload = build_us_chart_payload(kind, code, "day")
    name_key = "indexName" if kind == "index" else "futuresName"
    price = basic.get("closePrice") or "-"
    change = basic.get("compareToPreviousClosePrice") or ""
    ratio = basic.get("fluctuationsRatio") or ""
    trend = (basic.get("compareToPreviousPrice") or {}).get("name") or "UNCHANGED"
    points = chart_payload["points"]

    if kind == "futures" and (str(change).strip() in ("", "-") or str(ratio).strip() in ("", "-")) and len(points) >= 2:
        prev_v = points[-2]["close"]
        cur_v = points[-1]["close"]
        if prev_v != 0:
            diff = cur_v - prev_v
            if abs(diff) > 1e-9:
                pct = (diff / prev_v) * 100.0
                frac = price.split(".", 1)[1] if "." in price else ""
                decimals = min(max(len(frac), 2), 4)
                change = f"{diff:,.{decimals}f}"
                ratio = f"{pct:.2f}"
                trend = "RISING" if diff > 0 else "FALLING"
    elif not change:
        change = "0"
    if not ratio:
        ratio = "0"

    return {
        "kind": kind,
        "code": code,
        "name": basic.get(name_key) or code,
        "price": price,
        "change": change,
        "ratio": ratio,
        "trend": trend,
        "tradedAt": basic.get("localTradedAt") or "",
        "marketStatus": basic.get("marketStatus") or "",
        "history": chart_payload["points"],
    }


def build_us_dashboard_payload():
    with ThreadPoolExecutor(max_workers=5) as pool:
        f_indices = [pool.submit(fetch_us_card, "index", c) for c in US_INDEX_CODES]
        f_futures = [pool.submit(fetch_us_card, "futures", c) for c in US_FUTURES_CODES]
        return {
            "indices": [f.result() for f in f_indices],
            "futures": [f.result() for f in f_futures],
        }


def fetch_stock_floor_raw_map(codes: list, referer_prefix: str):
    def get_floor(code: str):
        try:
            q_code = urllib.parse.quote(code)
            ref = f"{referer_prefix}{q_code}/investmentinfo"
            u_floor = f"https://stock.naver.com/api/myasset/resources/invest/stock-floor?item_code={q_code}&size=1"
            d = fetch_json(u_floor, referer=ref)
            avg_p = parse_float(d.get("avg_price"))
            inv = parse_float(d.get("investor_cnt"))
            if avg_p is not None:
                return code, (avg_p, int(inv) if inv is not None else 0)
        except Exception:
            pass
        return code, None

    floor_map = {}
    with ThreadPoolExecutor(max_workers=20) as pool:
        for code, val in pool.map(get_floor, codes):
            if val is not None:
                floor_map[code] = val
    return floor_map


def fetch_us_stock_floor_map(codes: list):
    def get_fx():
        try:
            d = fetch_json("https://m.stock.naver.com/front-api/marketIndex/productDetail?category=exchange&reutersCode=FX_USDKRW")
            return parse_float((d.get("result") or {}).get("closePrice"))
        except Exception:
            return None

    with ThreadPoolExecutor(max_workers=2) as pool:
        f_fx = pool.submit(get_fx)
        f_map = pool.submit(fetch_stock_floor_raw_map, codes, "https://stock.naver.com/worldstock/stock/")
        return f_fx.result(), f_map.result()


def fetch_kr_stock_floor_map(codes: list):
    return fetch_stock_floor_raw_map(codes, "https://stock.naver.com/domestic/stock/")


def format_kr_floor_fields(floor_map: dict, code: str):
    pair = floor_map.get(code)
    if not pair:
        return "-", None
    avg_krw, cnt = pair
    avg_str = f"{int(round(avg_krw)):,}" if avg_krw and avg_krw > 0 else "-"
    return avg_str, (cnt if cnt > 0 else None)


def format_floor_fields(floor_map: dict, fx_rate, code: str):
    pair = floor_map.get(code)
    if not pair:
        return "-", None
    avg_krw, cnt = pair
    avg_usd = f"{avg_krw / fx_rate:.2f}" if fx_rate and fx_rate > 0 and avg_krw > 0 else "-"
    return avg_usd, (cnt if cnt > 0 else None)


def build_us_stocks_payload(sort: str = "marketValue"):
    sort_norm = sort if sort in ("marketValue", "priceTop") else "marketValue"
    url = f"https://api.stock.naver.com/stock/nation/USA/{sort_norm}?page=1&pageSize=100"
    data = fetch_json(url, referer="https://m.stock.naver.com/")
    stocks = (data.get("stocks") or [])[:100]
    codes = [row.get("reutersCode") or row.get("itemCode") or "" for row in stocks]
    fx_rate, floor_map = fetch_us_stock_floor_map([c for c in codes if c])
    items = []
    for idx, row in enumerate(stocks, start=1):
        reuters_code = row.get("reutersCode") or row.get("itemCode") or ""
        if not reuters_code:
            continue
        industry = row.get("industryCodeType") or {}
        exchange = row.get("stockExchangeType") or {}
        over_raw = row.get("overMarketPriceInfo")
        over_market = None
        if isinstance(over_raw, dict) and over_raw.get("overPrice"):
            sess_raw = over_raw.get("tradingSessionType") or ""
            sess_label = "Pre" if "PRE" in sess_raw else ("After" if "AFTER" in sess_raw else "Over")
            over_market = {
                "session": sess_label,
                "status": over_raw.get("overMarketStatus") or "",
                "price": over_raw.get("overPrice") or "-",
                "change": over_raw.get("compareToPreviousClosePrice") or "0",
                "ratio": over_raw.get("fluctuationsRatio") or "0",
                "trend": (over_raw.get("compareToPreviousPrice") or {}).get("name") or "UNCHANGED",
            }
        items.append({
            "rank": idx,
            "reutersCode": reuters_code,
            "symbolCode": row.get("symbolCode") or reuters_code,
            "name": row.get("stockName") or row.get("stockNameEng") or reuters_code,
            "logoUrl": row.get("itemLogoPngUrl") or row.get("itemLogoUrl") or "",
            "sector": industry.get("industryGroupKor") or "-",
            "exchange": exchange.get("name") or "",
            "price": row.get("closePrice") or "-",
            "change": row.get("compareToPreviousClosePrice") or "0",
            "ratio": row.get("fluctuationsRatio") or "0",
            "trend": (row.get("compareToPreviousPrice") or {}).get("name") or "UNCHANGED",
            "overMarket": over_market,
            "tradingValue": row.get("accumulatedTradingValue") or "-",
            "marketCap": row.get("marketValueHangeul") or row.get("marketValue") or "-",
            "avgPriceUsd": format_floor_fields(floor_map, fx_rate, reuters_code)[0],
            "investorCount": format_floor_fields(floor_map, fx_rate, reuters_code)[1],
            "url": f"https://m.stock.naver.com/worldstock/stock/{urllib.parse.quote(reuters_code, safe='.')}/total",
        })
    return {
        "sort": sort_norm,
        "totalCount": len(items),
        "items": items,
    }


def format_krw_eok_jo(raw_won):
    val = parse_float(raw_won)
    if val is None:
        return "-"
    eok = round(val / 100_000_000)
    if eok >= 10_000:
        jo = eok // 10_000
        rem = eok % 10_000
        return f"{jo:,}조 {rem:,}억" if rem > 0 else f"{jo:,}조"
    if eok > 0:
        return f"{eok:,}억"
    man = round(val / 10_000)
    return f"{man:,}만" if man > 0 else "-"


def format_decimal_2(raw):
    val = parse_float(raw)
    if val is None:
        return "-"
    return f"{val:.2f}"


def build_kr_stocks_payload(sort: str = "marketSum"):
    sort_norm = sort if sort in ("marketSum", "priceTop") else "marketSum"
    url = (
        "https://stock.naver.com/api/domestic/market/stock/default"
        f"?tradeType=KRX&marketType=ALL&orderType={sort_norm}&startIdx=0&pageSize=100"
    )
    rows = fetch_json(url, referer="https://stock.naver.com/")
    rows = (rows if isinstance(rows, list) else [])[:100]
    codes = [str(r.get("itemcode") or "") for r in rows if r.get("itemcode")]
    floor_map = fetch_kr_stock_floor_map(codes)

    items = []
    for idx, row in enumerate(rows, start=1):
        code = str(row.get("itemcode") or "")
        if not code:
            continue
        up_down = str(row.get("upDownGb") or "3")
        if up_down in ("1", "2"):
            trend = "RISING"
        elif up_down in ("4", "5"):
            trend = "FALLING"
        else:
            trend = "UNCHANGED"

        now_val = parse_float(row.get("nowPrice"))
        chg_val = parse_float(row.get("prevChangePrice"))
        price_str = f"{int(round(now_val)):,}" if now_val is not None else "-"
        change_str = f"{int(round(chg_val)):,}" if chg_val is not None else "0"
        sosok = str(row.get("sosok") or "")
        market = "KOSPI" if sosok == "0" else ("KOSDAQ" if sosok == "1" else "KRX")

        avg_krw, inv_cnt = format_kr_floor_fields(floor_map, code)
        items.append({
            "rank": idx,
            "code": code,
            "name": row.get("itemname") or code,
            "market": market,
            "logoUrl": f"https://ssl.pstatic.net/imgstock/fn/real/logo/png/stock/Stock{code}.png",
            "price": price_str,
            "change": change_str,
            "ratio": str(row.get("prevChangeRate") or "0"),
            "trend": trend,
            "tradingValue": format_krw_eok_jo(row.get("tradeAmount")),
            "marketCap": format_krw_eok_jo(row.get("marketSum")),
            "per": format_decimal_2(row.get("per")),
            "pbr": format_decimal_2(row.get("pbr")),
            "avgPriceKrw": avg_krw,
            "investorCount": inv_cnt,
            "url": f"https://m.stock.naver.com/domestic/stock/{code}/total",
        })

    return {
        "sort": sort_norm,
        "totalCount": len(items),
        "items": items,
    }


def format_usd_price(raw):
    val = parse_float(raw)
    if val is None:
        return "-"
    return f"{val:,.2f}"


def format_usd_eok_jo(raw_usd):
    val = parse_float(raw_usd)
    if val is None:
        return "-"
    eok = round(val / 100_000_000)
    if eok >= 10_000:
        jo = eok // 10_000
        rem = eok % 10_000
        return f"{jo:,}조 {rem:,}억 USD" if rem > 0 else f"{jo:,}조 USD"
    if eok > 0:
        return f"{eok:,}억 USD"
    man = round(val / 10_000)
    return f"{man:,}만 USD" if man > 0 else "-"


def movement_to_trend(mv: str):
    m = (mv or "").lower()
    if m == "rising":
        return "RISING"
    if m == "falling":
        return "FALLING"
    return "UNCHANGED"


def extract_etf_category(themes):
    if not isinstance(themes, list) or not themes:
        return "-"
    t = themes[0]
    large = t.get("largeCategoryName") or ""
    mid = t.get("middleCategoryName") or ""
    if large and mid:
        return f"{large} · {mid}"
    return large or mid or "-"


def build_us_etfs_payload(sort: str = "marketCap"):
    sort_norm = sort if sort in ("marketCap", "tradingValue") else "marketCap"
    url = (
        "https://stock.naver.com/api/stockSecurity/etfs/v2/foreign"
        f"?sortType={sort_norm}&sortDirection=desc&index=0&size=100"
    )
    data = fetch_json(url, referer="https://stock.naver.com/")
    rows = (data.get("items") or [])[:100]
    codes = [row.get("itemCode") or row.get("symbolCode") or "" for row in rows]
    fx_rate, floor_map = fetch_us_stock_floor_map([c for c in codes if c])

    items = []
    for idx, row in enumerate(rows, start=1):
        code = row.get("itemCode") or row.get("symbolCode") or ""
        if not code:
            continue
        over_raw = row.get("overMarketPriceInfo")
        over_market = None
        if isinstance(over_raw, dict) and over_raw.get("currentPrice"):
            sess_raw = over_raw.get("tradingSessionType") or ""
            sess_label = "Pre" if "PRE" in sess_raw else ("After" if "AFTER" in sess_raw else "Over")
            chg_f = parse_float(over_raw.get("changePrice"))
            over_market = {
                "session": sess_label,
                "status": "OPEN",
                "price": format_usd_price(over_raw.get("currentPrice")),
                "change": f"{chg_f:.2f}" if chg_f is not None else "0",
                "ratio": str(over_raw.get("changeRate") or "0"),
                "trend": movement_to_trend(over_raw.get("priceMovement")),
            }

        chg_reg = parse_float(row.get("changePrice"))
        items.append({
            "rank": idx,
            "reutersCode": code,
            "symbolCode": row.get("symbolCode") or code,
            "name": row.get("itemName") or code,
            "logoUrl": row.get("itemLogoUrl") or "",
            "category": extract_etf_category(row.get("belongingThemes")),
            "exchange": row.get("exchangeCode") or "",
            "price": format_usd_price(row.get("currentPrice")),
            "change": f"{chg_reg:.2f}" if chg_reg is not None else "0",
            "ratio": str(row.get("changeRate") or "0"),
            "trend": movement_to_trend(row.get("priceMovement")),
            "overMarket": over_market,
            "tradingValue": format_usd_eok_jo(row.get("tradingValue")),
            "marketCap": format_usd_eok_jo(row.get("marketCap")),
            "avgPriceUsd": format_floor_fields(floor_map, fx_rate, code)[0],
            "investorCount": format_floor_fields(floor_map, fx_rate, code)[1],
            "url": f"https://m.stock.naver.com/worldstock/etf/{urllib.parse.quote(code, safe='.')}/total",
        })

    return {
        "sort": sort_norm,
        "totalCount": len(items),
        "items": items,
    }


KR_ETF_BRAND_MAP = {
    "WON": "WON",
    "VITA": "VITA",
    "UNICORN": "UNICORN",
    "TRUSTON": "TRUSTON",
    "TREX": "TREX",
    "TIME": "TIME",
    "TIGER": "TIGER",
    "SOL": "SOL",
    "RISE": "RISE",
    "PLUS": "PLUS",
    "KODEX": "KODEX",
    "KoAct": "KoAct",
    "KIWOOM": "KIWOOM",
    "KCGI": "KCGI",
    "IBK": "IBK",
    "HK": "HK",
    "HANARO": "HANARO",
    "FOCUS": "FOCUS",
    "DAISHIN": "DAISHIN",
    "BNK": "BNK",
    "ACE": "ACE",
    "파워": "POWER",
    "에셋플러스": "ASSETPLUS",
    "마이티": "MIGHTY",
    "마이다스": "MIDAS",
    "1Q": "1Q",
}


def extract_kr_etf_logo_url(item_name: str):
    prefix = (item_name or "").strip().split(" ", 1)[0]
    brand = KR_ETF_BRAND_MAP.get(prefix)
    if not brand:
        for k, v in KR_ETF_BRAND_MAP.items():
            if (item_name or "").startswith(k):
                brand = v
                break
    if not brand:
        return ""
    return f"https://ssl.pstatic.net/imgstock/fn/real/logo/etf/StockKRETF{brand}.svg"


def build_kr_etfs_payload(sort: str = "aumDesc"):
    sort_norm = sort if sort in ("aumDesc", "tradingValueDesc") else "aumDesc"
    url = (
        "https://stock.naver.com/api/stockSecurity/etfs/v3/domestic"
        f"?listingType={sort_norm}&index=0&size=100"
    )
    data = fetch_json(url, referer="https://stock.naver.com/")
    rows = (data.get("items") or [])[:100]
    codes = [str(r.get("itemCode") or "") for r in rows if r.get("itemCode")]
    floor_map = fetch_kr_stock_floor_map(codes)

    items = []
    for idx, row in enumerate(rows, start=1):
        code = str(row.get("itemCode") or "")
        if not code:
            continue
        src = row.get("krx") or row
        now_val = parse_float(src.get("currentPrice"))
        chg_val = parse_float(src.get("changePrice"))
        price_str = f"{int(round(now_val)):,}" if now_val is not None else "-"
        change_str = f"{int(round(chg_val)):,}" if chg_val is not None else "0"

        item_name = row.get("itemName") or code
        avg_krw, inv_cnt = format_kr_floor_fields(floor_map, code)
        items.append({
            "rank": idx,
            "code": code,
            "name": item_name,
            "market": row.get("marketType") or "KRX",
            "logoUrl": extract_kr_etf_logo_url(item_name),
            "price": price_str,
            "change": change_str,
            "ratio": str(src.get("changeRate") or "0"),
            "trend": movement_to_trend(src.get("priceMovement") or ""),
            "tradingValue": format_krw_eok_jo(src.get("tradingValue")),
            "marketCap": format_krw_eok_jo(row.get("totalNetAssets")),
            "category": row.get("etfType") or "-",
            "avgPriceKrw": avg_krw,
            "investorCount": inv_cnt,
            "url": f"https://m.stock.naver.com/domestic/stock/{code}/",
        })

    return {
        "sort": sort_norm,
        "totalCount": len(items),
        "items": items,
    }


class DevHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=SRC_DIR, **kwargs)

    def end_headers(self):
        self.send_header("Cache-Control", "no-store, no-cache, must-revalidate")
        super().end_headers()

    def send_json(self, status: int, payload: dict):
        body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        parsed = urllib.parse.urlparse(self.path)
        if parsed.path == "/api/market-index":
            try:
                self.send_json(200, build_market_index_payload())
            except Exception as exc:
                self.send_json(500, {"error": str(exc)})
            return

        if parsed.path == "/api/news":
            try:
                self.send_json(200, build_news_feed_payload())
            except Exception as exc:
                self.send_json(500, {"error": str(exc)})
            return

        if parsed.path == "/api/kr-dash":
            try:
                self.send_json(200, build_kr_dashboard_payload())
            except Exception as exc:
                self.send_json(500, {"error": str(exc)})
            return

        if parsed.path == "/api/kr-dash/chart":
            params = urllib.parse.parse_qs(parsed.query)
            code = (params.get("code") or [""])[0]
            period = (params.get("period") or ["day"])[0]
            if not code:
                self.send_json(400, {"error": "code is required"})
                return
            try:
                self.send_json(200, build_kr_index_chart_payload(code, period))
            except ValueError as exc:
                self.send_json(400, {"error": str(exc)})
            except Exception as exc:
                self.send_json(500, {"error": str(exc)})
            return

        if parsed.path == "/api/kr-dash/investor":
            params = urllib.parse.parse_qs(parsed.query)
            kind = (params.get("kind") or ["daily"])[0]
            try:
                page = int((params.get("page") or ["1"])[0])
            except ValueError:
                page = 1
            try:
                self.send_json(200, fetch_kr_investor_trend_page(kind, page))
            except Exception as exc:
                self.send_json(500, {"error": str(exc)})
            return

        if parsed.path == "/api/kr-dash/pension-daily":
            try:
                self.send_json(200, fetch_kr_pension_daily_payload())
            except Exception as exc:
                self.send_json(500, {"error": str(exc)})
            return

        if parsed.path == "/api/us-dash":
            try:
                self.send_json(200, build_us_dashboard_payload())
            except Exception as exc:
                self.send_json(500, {"error": str(exc)})
            return

        if parsed.path == "/api/us-dash/chart":
            params = urllib.parse.parse_qs(parsed.query)
            kind = (params.get("kind") or ["index"])[0]
            code = (params.get("code") or [""])[0]
            period = (params.get("period") or ["day"])[0]
            if not code:
                self.send_json(400, {"error": "code is required"})
                return
            try:
                self.send_json(200, build_us_chart_payload(kind, code, period))
            except ValueError as exc:
                self.send_json(400, {"error": str(exc)})
            except Exception as exc:
                self.send_json(500, {"error": str(exc)})
            return

        if parsed.path == "/api/us-stocks":
            params = urllib.parse.parse_qs(parsed.query)
            sort = (params.get("sort") or ["marketValue"])[0]
            try:
                self.send_json(200, build_us_stocks_payload(sort))
            except Exception as exc:
                self.send_json(500, {"error": str(exc)})
            return

        if parsed.path == "/api/kr-stocks":
            params = urllib.parse.parse_qs(parsed.query)
            sort = (params.get("sort") or ["marketSum"])[0]
            try:
                self.send_json(200, build_kr_stocks_payload(sort))
            except Exception as exc:
                self.send_json(500, {"error": str(exc)})
            return

        if parsed.path == "/api/us-etfs":
            params = urllib.parse.parse_qs(parsed.query)
            sort = (params.get("sort") or ["marketCap"])[0]
            try:
                self.send_json(200, build_us_etfs_payload(sort))
            except Exception as exc:
                self.send_json(500, {"error": str(exc)})
            return

        if parsed.path == "/api/kr-etfs":
            params = urllib.parse.parse_qs(parsed.query)
            sort = (params.get("sort") or ["aumDesc"])[0]
            try:
                self.send_json(200, build_kr_etfs_payload(sort))
            except Exception as exc:
                self.send_json(500, {"error": str(exc)})
            return

        if parsed.path == "/api/market-index/chart":
            params = urllib.parse.parse_qs(parsed.query)
            category = (params.get("category") or [""])[0]
            code = (params.get("code") or [""])[0]
            range_key = (params.get("range") or ["3M"])[0]
            if not category or not code:
                self.send_json(400, {"error": "category and code are required"})
                return
            try:
                self.send_json(200, build_market_chart_payload(category, code, range_key))
            except ValueError as exc:
                self.send_json(400, {"error": str(exc)})
            except Exception as exc:
                self.send_json(500, {"error": str(exc)})
            return

        super().do_GET()


if __name__ == "__main__":
    server = ThreadingHTTPServer(("127.0.0.1", PORT), DevHandler)
    print(f"Naver Denoised Dev Server running at http://127.0.0.1:{PORT}")
    server.serve_forever()
