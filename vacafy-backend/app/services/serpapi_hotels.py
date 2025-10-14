from __future__ import annotations

import os
from typing import Any, Dict, Optional
import httpx

from .amadeus import resolve_city_codes  # reuse city resolver for IATA -> name/geo


SERPAPI_KEY = os.getenv("SERPAPI_API_KEY")


async def _city_name_from_code(city_code: str) -> Optional[str]:
    try:
        locs = await resolve_city_codes(city_code)
        chosen = next((it for it in locs if str(it.get("code", "")).upper() == city_code.upper()), None) or (locs[0] if locs else None)
        # Prefer name; fall back to code if no match
        name = (chosen or {}).get("name") or city_code
        return name
    except Exception:
        return city_code


async def search_hotels_by_city(
    city_code: str,
    *,
    adults: int | None = None,
    check_in_date: Optional[str] = None,
    check_out_date: Optional[str] = None,
    room_quantity: int | None = None,
    currency: Optional[str] = None,
    ids_limit: int = 50,
    # Filters and sorting
    min_price: Optional[int] = None,
    max_price: Optional[int] = None,
    sort_by: Optional[str | int] = None,
    rating: Optional[int] = None,
    hotel_class: Optional[str] = None,
    # Pagination
    pages: int = 1,
    # Localization
    gl: Optional[str] = None,
    hl: Optional[str] = None,
    no_cache: Optional[bool] = None,
    allow_fallback: bool = True,
) -> Dict[str, Any]:
    """Search hotels using SerpApi's Google Hotels engine.

    Requires SERPAPI_API_KEY in environment.
    Returns a structure similar to Amadeus: { data: [ {hotel, offers, media?} ], meta: {...} }
    """
    if not SERPAPI_KEY:
        if allow_fallback:
            return {
                "data": [],
                "meta": {"provider": "serpapi", "error": "SERPAPI_API_KEY not set"},
            }
        return {"data": [], "meta": {"noInventory": True, "hints": ["Set SERPAPI_API_KEY env var to enable hotel search."]}}

    q = await _city_name_from_code(city_code)
    base_params: Dict[str, Any] = {
        "engine": "google_hotels",
        "q": q,
        "api_key": SERPAPI_KEY,
    }
    if check_in_date:
        base_params["check_in_date"] = check_in_date
    if check_out_date:
        base_params["check_out_date"] = check_out_date
    if adults is not None:
        base_params["adults"] = str(adults)
    if currency:
        base_params["currency"] = currency
    if gl:
        base_params["gl"] = gl
    if hl:
        base_params["hl"] = hl
    if no_cache is True:
        base_params["no_cache"] = "true"

    # Map common sort aliases to SerpApi sort_by codes
    sort_code: Optional[int] = None
    if isinstance(sort_by, int):
        sort_code = sort_by
    elif isinstance(sort_by, str) and sort_by:
        key = sort_by.strip().upper()
        mapping = {
            "LOWEST_PRICE": 3,
            "PRICE_ASC": 3,
            "HIGHEST_RATING": 8,
            "RATING_DESC": 8,
            "MOST_REVIEWED": 13,
            "REVIEWS_DESC": 13,
        }
        sort_code = mapping.get(key)
    if sort_code is not None:
        base_params["sort_by"] = str(sort_code)
    if min_price is not None:
        base_params["min_price"] = str(min_price)
    if max_price is not None:
        base_params["max_price"] = str(max_price)
    if rating is not None:
        # SerpApi only supports 7,8,9 for 3.5+, 4.0+, 4.5+
        if rating in {7, 8, 9}:
            base_params["rating"] = str(rating)
    if hotel_class:
        base_params["hotel_class"] = hotel_class

    # Fetch one or more pages until we reach ids_limit or run out of pages
    payload = None
    results: list[dict] = []
    next_page_token: Optional[str] = None
    page_count = 0
    try:
        async with httpx.AsyncClient(timeout=30) as client:
            params = dict(base_params)
            r = await client.get("https://serpapi.com/search.json", params=params)
            r.raise_for_status()
            payload = r.json()
            items_first = payload.get("hotels_results") or payload.get("properties") or []
            if isinstance(items_first, list):
                results.extend(items_first)
            # pagination
            pag = payload.get("serpapi_pagination") or {}
            next_page_token = pag.get("next_page_token")
            page_count = 1
            while next_page_token and len(results) < ids_limit and page_count < max(1, int(pages)):
                params = dict(base_params)
                params["next_page_token"] = next_page_token
                r = await client.get("https://serpapi.com/search.json", params=params)
                r.raise_for_status()
                payload_next = r.json()
                items_next = payload_next.get("hotels_results") or payload_next.get("properties") or []
                if isinstance(items_next, list):
                    results.extend(items_next)
                pag = payload_next.get("serpapi_pagination") or {}
                next_page_token = pag.get("next_page_token")
                page_count += 1
                if len(results) >= ids_limit:
                    break
    except httpx.HTTPStatusError as e:
        detail: Any
        try:
            detail = e.response.json()
        except Exception:
            detail = e.response.text if e.response is not None else str(e)
        return {"data": [], "meta": {"provider": "serpapi", "error": detail}}
    except Exception as e:
        return {"data": [], "meta": {"provider": "serpapi", "error": str(e)}}

    # SerpApi returns hotels in either 'hotels_results' or 'properties'
    items = results

    # Compute nights from dates if possible (used to derive total from per-night)
    nights: Optional[int] = None
    if check_in_date and check_out_date:
        from datetime import datetime as _dt
        try:
            ci = _dt.strptime(check_in_date, "%Y-%m-%d")
            co = _dt.strptime(check_out_date, "%Y-%m-%d")
            diff = (co - ci).days
            nights = diff if diff and diff > 0 else 1
        except Exception:
            nights = None
    data_out: list[Dict[str, Any]] = []
    for it in items[:ids_limit]:
        name = it.get("name") or it.get("title")
        rating = it.get("rating") or it.get("overall_rating") or it.get("stars")
        # --- Price extraction ---
        # Try to get per-night and total amounts from various shapes SerpApi returns.
        price_text = None
        per_night_text = None
        rate_per_night = it.get("rate_per_night") or {}
        if isinstance(rate_per_night, dict):
            per_night_text = rate_per_night.get("lowest") or rate_per_night.get("price")
        # fallbacks
        price_text = (
            it.get("total_rate")
            or it.get("price")
            or per_night_text
            or ((it.get("prices") or [{}])[0].get("price") if isinstance(it.get("prices"), list) else None)
        )

        def _to_float(val: Any) -> Optional[float]:
            if isinstance(val, (int, float)):
                return float(val)
            if isinstance(val, str):
                import re
                m = re.search(r"([0-9]+(?:\.[0-9]+)?)", val.replace(",", ""))
                if m:
                    try:
                        return float(m.group(1))
                    except Exception:
                        return None
            return None

        total_num = _to_float(price_text)
        per_night_num = _to_float(per_night_text)
        cur = currency or (payload.get("search_parameters") or {}).get("currency") or "USD"

        # Derive total from per-night when possible
        if (total_num is None or total_num == 0) and per_night_num is not None and nights:
            try:
                total_num = float(per_night_num) * float(nights)
            except Exception:
                pass

        # If neither total nor per-night price is available, skip the item to avoid blank prices in UI
        if total_num is None and per_night_num is None:
            continue

        images = []
        if isinstance(it.get("images"), list):
            images = [u for u in it["images"] if isinstance(u, str)]
        elif isinstance(it.get("image"), str):
            images = [it["image"]]

        # --- Amenities ---
        amenities = []
        if isinstance(it.get("amenities"), list):
            amenities = [str(a) for a in it["amenities"] if isinstance(a, (str, int, float))]

        # --- Policies --- (heuristic from provided fields and amenities text)
        amenity_text = ", ".join(amenities).lower()
        free_cxl = bool(it.get("free_cancellation")) or ("free cancellation" in amenity_text)
        breakfast = ("breakfast included" in amenity_text) or ("free breakfast" in amenity_text)
        pay_at_property = ("pay at property" in amenity_text) or ("reserve now, pay later" in amenity_text)

        # Minimal compatible structure with frontend mapper
        data_out.append({
            "hotel": {
                "hotelId": it.get("hotel_id") or it.get("id") or name,
                "name": name,
                "rating": str(rating) if rating is not None else None,
                "address": {"lines": [it.get("address") or ""], "cityName": q},
                "media": [{"uri": u} for u in images],
                "amenities": amenities,
            },
            "offers": [
                {
                    "price": {
                        "total": f"{total_num:.2f}" if total_num is not None else None,
                        "currency": cur,
                        "perNight": f"{per_night_num:.2f}" if per_night_num is not None else None,
                        "nights": nights,
                        "raw": price_text,
                    },
                    "policies": {
                        "freeCancellation": free_cxl,
                        "breakfastIncluded": breakfast,
                        "payAtProperty": pay_at_property,
                    },
                }
            ],
        })

    return {
        "data": data_out,
        "meta": {"provider": "serpapi", "city": q, "count": len(data_out)},
    }
