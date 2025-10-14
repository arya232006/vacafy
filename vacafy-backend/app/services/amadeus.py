"""
Async Amadeus API client (test environment) for flight and hotel search.

Requires env vars:
  AMADEUS_API_KEY, AMADEUS_API_SECRET
Optional:
  AMADEUS_BASE_URL (defaults to https://test.api.amadeus.com)
"""
from __future__ import annotations

import os
import time
from typing import Any, Dict, Optional

import httpx
from dotenv import load_dotenv
from pathlib import Path

ENV_PATH = Path(__file__).resolve().parents[1] / ".env"
load_dotenv(dotenv_path=ENV_PATH)

def _clean_env(val: Optional[str]) -> Optional[str]:
    if val is None:
        return None
    # Strip whitespace and surrounding quotes that may be pasted accidentally
    v = val.strip()
    if (v.startswith("\"") and v.endswith("\"")) or (v.startswith("'") and v.endswith("'")):
        v = v[1:-1]
    return v.strip()

AMADEUS_KEY = _clean_env(os.getenv("AMADEUS_API_KEY") or os.getenv("AMADEUS_CLIENT_ID"))
AMADEUS_SECRET = _clean_env(os.getenv("AMADEUS_API_SECRET") or os.getenv("AMADEUS_CLIENT_SECRET"))
BASE_URL = os.getenv("AMADEUS_BASE_URL", "https://test.api.amadeus.com")

_token_cache: Dict[str, Any] = {"access_token": None, "expires_at": 0}


async def _get_token(client: httpx.AsyncClient) -> str:
    now = time.time()
    if _token_cache["access_token"] and _token_cache["expires_at"] - 30 > now:
        return _token_cache["access_token"]
    if not AMADEUS_KEY or not AMADEUS_SECRET:
        raise RuntimeError("Amadeus credentials not configured in env")
    token_url = f"{BASE_URL}/v1/security/oauth2/token"
    # Primary: standard form-encoded with client_id/client_secret
    data = {
        "grant_type": "client_credentials",
        "client_id": AMADEUS_KEY,
        "client_secret": AMADEUS_SECRET,
    }
    try:
        resp = await client.post(token_url, data=data, headers={"Content-Type": "application/x-www-form-urlencoded"})
        resp.raise_for_status()
    except httpx.HTTPStatusError as e:
        # Fallback: Some environments prefer HTTP Basic auth with only grant_type in the body
        if e.response is not None and e.response.status_code == 401:
            try:
                resp = await client.post(
                    token_url,
                    data={"grant_type": "client_credentials"},
                    headers={"Content-Type": "application/x-www-form-urlencoded"},
                    auth=(AMADEUS_KEY, AMADEUS_SECRET),
                )
                resp.raise_for_status()
            except httpx.HTTPStatusError as e2:
                detail = None
                try:
                    detail = e2.response.json()
                except Exception:
                    detail = e2.response.text if e2.response is not None else str(e2)
                raise RuntimeError(f"Amadeus auth failed (Basic fallback): {detail}") from e2
        else:
            detail = None
            try:
                detail = e.response.json()
            except Exception:
                detail = e.response.text if e.response is not None else str(e)
            raise RuntimeError(f"Amadeus auth failed: {detail}") from e
    payload = resp.json()
    _token_cache["access_token"] = payload.get("access_token")
    _token_cache["expires_at"] = now + int(payload.get("expires_in", 1800))
    return _token_cache["access_token"]


async def resolve_city_codes(keyword: str, *, limit: int = 10) -> list[dict]:
    """
    Resolve free-text city names into IATA city codes using Amadeus reference data.

    Returns a list of dicts: { code: 'PAR', name: 'Paris', country: 'FR', subType: 'CITY' }
    """
    if not keyword or not keyword.strip():
        return []
    async with httpx.AsyncClient(timeout=20) as client:
        token = await _get_token(client)
        headers = {"Authorization": f"Bearer {token}"}
        params = {
            "subType": "CITY",
            "keyword": keyword.strip(),
            "page[limit]": str(limit),
        }
        r = await client.get(f"{BASE_URL}/v1/reference-data/locations", params=params, headers=headers)
        try:
            r.raise_for_status()
        except httpx.HTTPStatusError as e:
            try:
                detail = r.json()
            except Exception:
                detail = r.text
            raise RuntimeError(detail) from e
        payload = r.json()
        out: list[dict] = []
        for item in payload.get("data", []) or []:
            code = item.get("iataCode")
            name = item.get("name")
            country = (item.get("address") or {}).get("countryCode")
            sub = item.get("subType")
            geo = item.get("geoCode") or {}
            lat = geo.get("latitude")
            lon = geo.get("longitude")
            if code:
                out.append({
                    "code": code,
                    "name": name,
                    "country": country,
                    "subType": sub,
                    "geoCode": {"latitude": lat, "longitude": lon} if (lat is not None and lon is not None) else None,
                    "latitude": lat,
                    "longitude": lon,
                })
        return out


async def search_flights(origin: str, destination: str, date: str, adults: int = 1, *, travel_class: Optional[str] = None) -> Dict[str, Any]:
    """Search flight offers (Amadeus test). date format YYYY-MM-DD."""
    async with httpx.AsyncClient(timeout=20) as client:
        token = await _get_token(client)
        headers = {"Authorization": f"Bearer {token}"}
        params: Dict[str, Any] = {
            "originLocationCode": origin,
            "destinationLocationCode": destination,
            "departureDate": date,
            "adults": str(adults),
            "currencyCode": os.getenv("CURRENCY", "USD"),
            "max": "50",
        }
        if travel_class:
            params["travelClass"] = travel_class
        r = await client.get(f"{BASE_URL}/v2/shopping/flight-offers", params=params, headers=headers)
        r.raise_for_status()
        return r.json()


async def get_hotel_ids_by_city(city_code: str, *, limit: int = 20) -> list[str]:
    """Fetch up to `limit` hotelIds for a city via Hotel List API with simple pagination.

    Note: Requires the "Hotel List" API to be added to your Amadeus app.
    """
    async with httpx.AsyncClient(timeout=20) as client:
        token = await _get_token(client)
        headers = {"Authorization": f"Bearer {token}"}
        page_limit = max(1, min(50, limit))  # be nice to API; 50 per page
        ids: list[str] = []

        # Helper to page through an endpoint and collect hotelIds
        async def collect_ids(path: str, base_params: Dict[str, Any]) -> list[str]:
            out: list[str] = []
            offset = 0
            while len(out) < limit:
                params = {**base_params, "page[limit]": str(page_limit), "page[offset]": str(offset)}
                r = await client.get(f"{BASE_URL}{path}", params=params, headers=headers)
                try:
                    r.raise_for_status()
                except httpx.HTTPStatusError:
                    break
                payload = r.json()
                data = payload.get("data") or []
                if not data:
                    break
                for h in data:
                    hid = h.get("hotelId") or h.get("hotel", {}).get("hotelId")
                    if hid:
                        out.append(str(hid))
                    if len(out) >= limit:
                        break
                if len(data) < page_limit:
                    break
                offset += page_limit
            return out

        # Try by-city first
        ids = await collect_ids("/v1/reference-data/locations/hotels/by-city", {"cityCode": city_code.upper()})
        if ids:
            return ids

        # Fallback: resolve lat/lon and try by-geocode
        try:
            locs = await resolve_city_codes(city_code)
            chosen = next((it for it in locs if str(it.get("code", "")).upper() == city_code.upper()), None) or (locs[0] if locs else None)
            lat = chosen.get("latitude") if chosen else None
            lon = chosen.get("longitude") if chosen else None
            if lat is not None and lon is not None:
                # Use a slightly larger radius to improve chances of finding hotels by geocode
                ids = await collect_ids("/v1/reference-data/locations/hotels/by-geocode", {"latitude": str(lat), "longitude": str(lon), "radius": "80"})
        except Exception:
            ids = []
        return ids


async def get_hotel_ids_by_city_diagnostic(city_code: str, *, limit: int = 20) -> Dict[str, Any]:
    """Diagnostic version of get_hotel_ids_by_city that returns attempt details and errors.

    Returns: { ok: bool, hotelIds: list[str], attempts: [{path, params, status, error, count}], meta: {...} }
    """
    async with httpx.AsyncClient(timeout=20) as client:
        result: Dict[str, Any] = {"ok": True, "hotelIds": [], "attempts": []}
        try:
            token = await _get_token(client)
        except Exception as e:
            return {"ok": False, "error": f"auth: {e}"}
        headers = {"Authorization": f"Bearer {token}"}

        def rec(r: httpx.Response, path: str, params: Dict[str, Any]):
            entry: Dict[str, Any] = {"path": path, "params": params, "status": r.status_code}
            try:
                j = r.json()
            except Exception:
                j = r.text
            entry["error"] = j if r.status_code >= 300 else None
            data = (j.get("data") if isinstance(j, dict) else None) or []
            entry["count"] = len(data) if isinstance(data, list) else None
            result["attempts"].append(entry)
            return data if r.status_code == 200 else []

        # by-city first
        params_city = {"cityCode": city_code.upper(), "page[limit]": str(min(50, max(1, limit))), "page[offset]": "0"}
        try:
            r = await client.get(f"{BASE_URL}/v1/reference-data/locations/hotels/by-city", params=params_city, headers=headers)
            data = rec(r, "/v1/reference-data/locations/hotels/by-city", params_city)
            for h in data:
                hid = h.get("hotelId") or h.get("hotel", {}).get("hotelId")
                if hid:
                    result["hotelIds"].append(str(hid))
        except Exception as e:
            result["attempts"].append({"path": "/v1/reference-data/locations/hotels/by-city", "error": str(e)})

        # If none, fallback to geocode using resolved coords
        if not result["hotelIds"]:
            lat = lon = None
            try:
                locs = await resolve_city_codes(city_code)
                chosen = next((it for it in locs if str(it.get("code", "")).upper() == city_code.upper()), None) or (locs[0] if locs else None)
                if chosen:
                    lat = chosen.get("latitude")
                    lon = chosen.get("longitude")
            except Exception:
                pass
            if lat is not None and lon is not None:
                params_geo = {"latitude": str(lat), "longitude": str(lon), "radius": "80", "page[limit]": str(min(50, max(1, limit))), "page[offset]": "0"}
                try:
                    r = await client.get(f"{BASE_URL}/v1/reference-data/locations/hotels/by-geocode", params=params_geo, headers=headers)
                    data = rec(r, "/v1/reference-data/locations/hotels/by-geocode", params_geo)
                    for h in data:
                        hid = h.get("hotelId") or h.get("hotel", {}).get("hotelId")
                        if hid:
                            result["hotelIds"].append(str(hid))
                except Exception as e:
                    result["attempts"].append({"path": "/v1/reference-data/locations/hotels/by-geocode", "error": str(e)})

        # Dedup and cap
        seen = set()
        uniq = []
        for hid in result["hotelIds"]:
            if hid not in seen:
                seen.add(hid)
                uniq.append(hid)
        result["hotelIds"] = uniq[:limit]
        result["count"] = len(result["hotelIds"])
        result["meta"] = {"city": city_code.upper()}
        return result


async def search_hotels_by_city(
    city_code: str,
    *,
    adults: int | None = None,
    check_in_date: Optional[str] = None,
    check_out_date: Optional[str] = None,
    room_quantity: int | None = None,
    currency: Optional[str] = None,
    hotel_ids: Optional[list[str]] = None,
    ids_limit: int = 50,
    view: Optional[str] = None,
    hotel_source: Optional[str] = None,
    best_rate_only: Optional[bool] = None,
    sort: Optional[str] = None,
    allow_fallback: bool = True,
) -> Dict[str, Any]:
    """Get hotel offers by IATA city code (e.g., BOM, DEL, NYC).

    Parameters are mapped to Amadeus v3 query params. Dates are in YYYY-MM-DD.
    Only provided values are sent.
    """
    async with httpx.AsyncClient(timeout=20) as client:
        token = await _get_token(client)
        headers = {"Authorization": f"Bearer {token}"}

        # Build common params
        base_params: Dict[str, Any] = {}
        if adults is not None:
            base_params["adults"] = str(adults)
        if room_quantity is not None:
            base_params["roomQuantity"] = str(room_quantity)
        if check_in_date:
            base_params["checkInDate"] = check_in_date
        if check_out_date:
            base_params["checkOutDate"] = check_out_date
        base_params["currency"] = currency or os.getenv("CURRENCY", "USD")
        if view:
            base_params["view"] = view
        # Prefer broader source coverage by default in test
        base_params["hotelSource"] = (hotel_source or os.getenv("AMADEUS_HOTEL_SOURCE", "ALL")).upper()
        if best_rate_only is not None:
            base_params["bestRateOnly"] = "true" if best_rate_only else "false"
        if sort:
            base_params["sort"] = sort

        # Try to resolve hotelIds via Hotel List (if entitlement exists)
        ids = hotel_ids
        if not ids:
            try:
                ids = await get_hotel_ids_by_city(city_code, limit=max(1, min(ids_limit, 200)))
            except Exception:
                ids = []

        # Helper to try an endpoint with params (returns json or None)
        async def try_call(path: str, params: Dict[str, Any]) -> Optional[Dict[str, Any]]:
            r = await client.get(f"{BASE_URL}{path}", params=params, headers=headers)
            try:
                r.raise_for_status()
                return r.json()
            except httpx.HTTPStatusError:
                return None

        # Robust v3-by-hotelIds aggregator: if a large chunk fails (e.g., because one ID is invalid),
        # split into smaller chunks down to size 1 to salvage valid IDs and filter out bad ones.
        async def fetch_offers_by_ids(all_ids: list[str], *, max_chunk: int = 50) -> tuple[list[Any], Dict[str, Any]]:
            results: list[Any] = []
            invalid_ids: list[str] = []
            total_requests = 0
            rate_limit_retries = 0

            async def process_chunk(ids_chunk: list[str]):
                nonlocal total_requests
                nonlocal rate_limit_retries
                if not ids_chunk:
                    return
                # Cap chunk size
                ids_joined = ",".join(ids_chunk[:max_chunk])
                # Simple bounded retry for transient 429s
                backoff = 0.8
                for attempt in range(3):
                    r = await client.get(
                        f"{BASE_URL}/v3/shopping/hotel-offers",
                        params={**base_params, "hotelIds": ids_joined},
                        headers=headers,
                    )
                    total_requests += 1
                    if r.status_code == 200:
                        payload = r.json()
                        data = payload.get("data") or []
                        if data:
                            results.extend(data)
                        return
                    if r.status_code == 429:
                        rate_limit_retries += 1
                        # Respect Retry-After header if present
                        try:
                            ra = r.headers.get("Retry-After")
                            delay = float(ra) if ra else backoff
                        except Exception:
                            delay = backoff
                        # Cap delay and increment
                        delay = min(delay, 3.0)
                        import asyncio as _asyncio
                        await _asyncio.sleep(delay)
                        backoff = min(backoff * 1.8, 3.0)
                        continue
                    break
                # If the request failed and the chunk has more than one ID, split and retry halves
                if len(ids_chunk) > 1:
                    mid = len(ids_chunk) // 2
                    await process_chunk(ids_chunk[:mid])
                    await process_chunk(ids_chunk[mid:])
                    return
                # Size==1: mark single ID as invalid (commonly INVALID PROPERTY CODE)
                try:
                    err = r.json()
                    # If explicit error code is present, we can future-debug it; just collect samples
                    _ = err
                except Exception:
                    pass
                invalid_ids.append(ids_chunk[0])

            # Drive the recursion in manageable outer chunks to avoid huge splitting trees
            for i in range(0, len(all_ids), max_chunk):
                await process_chunk(all_ids[i:i+max_chunk])

            meta: Dict[str, Any] = {
                "aggregated": True,
                "requests": total_requests,
                "totalIds": len(all_ids),
                "invalidIdsCount": len(invalid_ids),
                "note": "Aggregated across dynamic sub-chunks; invalid IDs filtered",
            }
            if rate_limit_retries:
                meta["rateLimitRetries"] = rate_limit_retries
            if invalid_ids:
                meta["invalidIdsSample"] = invalid_ids[:10]
            return results, meta

        # If we have ids, try robust v3 aggregation first. If it returns only a
        # very small number of results, we'll keep them as partial and still try
        # city-based endpoints to potentially get more coverage.
        partial_from_ids: Optional[Dict[str, Any]] = None
        if ids:
            data_agg, meta = await fetch_offers_by_ids(ids, max_chunk=50)
            if data_agg:
                if len(data_agg) >= 5:
                    return {"data": data_agg, "meta": meta}
                # keep partial, but continue to try city endpoints for more
                partial_from_ids = {"data": data_agg, "meta": {**meta, "note": "Partial from hotelIds; attempting city endpoints for more"}}

        # Determine geocode for city for geocode attempts
        lat = lon = None
        try:
            locs = await resolve_city_codes(city_code)
            chosen = next((it for it in locs if str(it.get("code", "")).upper() == city_code.upper()), None) or (locs[0] if locs else None)
            if chosen:
                lat = chosen.get("latitude")
                lon = chosen.get("longitude")
        except Exception:
            pass

        def build_attempts(params_base: Dict[str, Any]) -> list[tuple[str, Dict[str, Any]]]:
            atts: list[tuple[str, Dict[str, Any]]] = []
            # v3 cityCode
            atts.append(("/v3/shopping/hotel-offers", {**params_base, "cityCode": city_code}))
            # v3 geocode
            if lat is not None and lon is not None:
                atts.append(("/v3/shopping/hotel-offers", {**params_base, "latitude": str(lat), "longitude": str(lon), "radius": "100"}))
            # v2 cityCode
            atts.append(("/v2/shopping/hotel-offers", {**params_base, "cityCode": city_code}))
            # v2 geocode
            if lat is not None and lon is not None:
                atts.append(("/v2/shopping/hotel-offers", {**params_base, "latitude": str(lat), "longitude": str(lon), "radius": "100"}))
            return atts

        # First, try with provided dates against city/geocode on v3 then v2
        attempts = build_attempts(base_params)

        last_error: Optional[str] = None
        for path, params in attempts:
            r = await client.get(f"{BASE_URL}{path}", params=params, headers=headers)
            try:
                r.raise_for_status()
                payload = r.json()
                meta_ep = payload.get("meta") or {}
                meta_ep.update({"usedEndpoint": path, "city": city_code.upper()})
                # If we had partial_from_ids, we could merge, but to keep things
                # simple and consistent, prefer the city-based payload as source of truth.
                payload["meta"] = meta_ep
                return payload
            except httpx.HTTPStatusError:
                try:
                    last_error = str(r.json())
                except Exception:
                    last_error = r.text

        # If nothing for exact dates, try a small date-flex window (+/- 1–2 days)
        from datetime import datetime, timedelta
        def _shift_dates(params_in: Dict[str, Any], offset: int) -> Dict[str, Any]:
            p = dict(params_in)
            ci = p.get("checkInDate")
            co = p.get("checkOutDate")
            try:
                if ci and co:
                    dci = datetime.strptime(ci, "%Y-%m-%d")
                    dco = datetime.strptime(co, "%Y-%m-%d")
                    dci = dci + timedelta(days=offset)
                    dco = dco + timedelta(days=offset)
                    p["checkInDate"] = dci.strftime("%Y-%m-%d")
                    p["checkOutDate"] = dco.strftime("%Y-%m-%d")
            except Exception:
                pass
            return p

        for offset in (-2, -1, 1, 2):
            attempts_flex = build_attempts(_shift_dates(base_params, offset))
            for path, params in attempts_flex:
                r = await client.get(f"{BASE_URL}{path}", params=params, headers=headers)
                try:
                    r.raise_for_status()
                    payload = r.json()
                    # annotate meta to indicate date-flex was used
                    meta = payload.get("meta") or {}
                    meta.update({"dateFlexApplied": True, "dateFlexOffsetDays": offset, "usedEndpoint": path, "city": city_code.upper()})
                    payload["meta"] = meta
                    return payload
                except httpx.HTTPStatusError:
                    try:
                        last_error = str(r.json())
                    except Exception:
                        last_error = r.text

        # If city attempts failed, try curated IDs for select cities as a last real-data attempt
        CURATED_TEST_IDS: dict[str, list[str]] = {
            "LON": [
                "RDLON308", "RDLON311", "HILONGD3", "MCLONRPK", "MCLONPLM",
                "MCLONMRT", "ACCOR999", "RDLON322",
            ],
            "DEL": [
                "DELHITAJ", "DELHITHE", "DELHITHE2", "DELHITHE3", "DELHITHE4", "DELHITHE5", "DELHITHE6", "DELHITHE7",
            ],
        }
        curated = CURATED_TEST_IDS.get(city_code.upper())
        if curated:
            data_agg, meta = await fetch_offers_by_ids(curated, max_chunk=20)
            if data_agg:
                meta.update({"curated": True, "curatedCity": city_code.upper(), "note2": "Used curated test IDs due to empty city endpoints"})
                return {"data": data_agg, "meta": meta}

        # Last resort: if caller disallows sample fallback, return empty result with hints
        if not allow_fallback:
            hints = [
                "Hotel inventory in Amadeus test may be limited for this city/date.",
                "Try major test cities (e.g., LON, NYC, MAD) or adjust dates ±1–2 days.",
                "You can also provide hotelIds directly (comma-separated).",
            ]
            return {
                "data": [],
                "meta": {
                    "noInventory": True,
                    "city": city_code,
                    "lastError": last_error,
                    "hints": hints,
                },
            }
        # If we had partial results from hotelIds, prefer returning those over a sample fallback
        if partial_from_ids and partial_from_ids.get("data"):
            meta_pi = partial_from_ids.get("meta", {})
            meta_pi.update({"fallback": True, "note2": "Returning partial results from hotelIds instead of sample"})
            partial_from_ids["meta"] = meta_pi
            return partial_from_ids  # type: ignore[return-value]

        sample_currency = base_params.get("currency", os.getenv("CURRENCY", "USD"))
        hints = [
            "Enable 'Hotel List' and 'Hotel Offers Search v3' in Amadeus app settings for your current API keys",
            "After enabling, clear token at /booking/debug-clear-amadeus-token and retry",
            "Try alternative major city codes (e.g., LON, SFO, MUC) in test environment",
        ]
        return {
            "data": [
                {
                    "hotel": {"hotelId": "SAMPLE1", "name": f"Stay near {city_code}", "rating": "4"},
                    "offers": [{"price": {"total": "120.00", "currency": sample_currency}}],
                }
            ],
            "meta": {"fallback": True, "lastError": last_error, "note": "Using fallback sample due to provider restrictions (hotelIds)", "hints": hints},
        }


async def search_attractions(city_code: str, latitude: Optional[float] = None, longitude: Optional[float] = None, radius: Optional[int] = None, page_size: Optional[int] = None) -> Dict[str, Any]:
    """
    Search for tourist attractions using Amadeus Tours and Activities API.
    
    Args:
        city_code: 3-letter IATA city code (e.g., 'LON' for London)
        latitude: Optional latitude for geo-based search
        longitude: Optional longitude for geo-based search  
        radius: Optional search radius in kilometers
        page_size: Optional number of results to return (default 20)
    """
    async with httpx.AsyncClient(timeout=20) as client:
        token = await _get_token(client)
        headers = {"Authorization": f"Bearer {token}"}
        
        # Use Tours and Activities API
        params: Dict[str, Any] = {}
        
        # Primary search by city code
        if city_code:
            params["cityCode"] = city_code.upper()
            
        # Optional geo coordinates for more precise search
        if latitude is not None and longitude is not None:
            params["latitude"] = str(latitude)
            params["longitude"] = str(longitude)
            
        if radius is not None:
            params["radius"] = str(radius)
            
        if page_size is not None:
            params["page[limit]"] = str(page_size)
        else:
            params["page[limit]"] = "20"
            
        r = await client.get(f"{BASE_URL}/v1/shopping/activities", params=params, headers=headers)
        try:
            r.raise_for_status()
        except httpx.HTTPStatusError as e:
            detail: Any
            try:
                detail = r.json()
            except Exception:
                detail = r.text
            raise RuntimeError(detail) from e
        return r.json()
