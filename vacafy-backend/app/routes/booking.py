# app/routes/booking.py
from fastapi import APIRouter, HTTPException, Depends, Query
from datetime import datetime
from fastapi.responses import Response
import json
from pydantic import BaseModel, Field
from typing import Optional, Dict, Any
import os
from jose import jwt, JWTError
from fastapi.security import OAuth2PasswordBearer
from app.services.providers.factory import get_provider
import httpx
import hmac
import hashlib

SECRET_KEY = os.getenv("SECRET_KEY", "change-me-to-a-secure-random-string")
ALGORITHM = "HS256"
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/users/login")

def get_current_user(token: str = Depends(oauth2_scheme)) -> str:
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        sub = payload.get("sub")
        if not sub:
            raise HTTPException(status_code=401, detail="Invalid token")
        return sub
    except JWTError:
        raise HTTPException(status_code=401, detail="Invalid token")

router = APIRouter()

@router.get("/ping", summary="Check booking provider config (no secrets)")
async def ping():
    provider = os.getenv("TRAVEL_PROVIDER", "amadeus").strip().lower()
    api_key = os.getenv("AMADEUS_API_KEY")
    api_secret = os.getenv("AMADEUS_API_SECRET")
    client_id = os.getenv("AMADEUS_CLIENT_ID")
    client_secret = os.getenv("AMADEUS_CLIENT_SECRET")
    base_url = os.getenv("AMADEUS_BASE_URL", "https://test.api.amadeus.com")
    configured = bool((api_key and api_secret) or (client_id and client_secret))
    # Optional safe preview for debugging (opt-in): set DEBUG_AMADEUS_PREVIEW=1
    debug_preview = os.getenv("DEBUG_AMADEUS_PREVIEW") in {"1", "true", "TRUE", "yes"}
    key_effective = api_key or client_id or ""
    secret_effective = api_secret or client_secret or ""
    preview = None
    if debug_preview:
        preview = {
            "keyStart": key_effective[:4] if key_effective else None,
            "keyLen": len(key_effective) if key_effective else 0,
            "secretLen": len(secret_effective) if secret_effective else 0,
        }
    return {
    "provider": provider,
    "amadeusConfigured": configured if provider == "amadeus" else False,
        "amadeusKeys": {
            "API_KEY": bool(api_key),
            "API_SECRET": bool(api_secret),
            "CLIENT_ID": bool(client_id),
            "CLIENT_SECRET": bool(client_secret),
            "baseUrl": base_url,
            "preview": preview,
        },
    "stripeConfigured": bool(os.getenv("STRIPE_SECRET_KEY")),
    "razorpayConfigured": bool(os.getenv("RAZORPAY_KEY_ID") and os.getenv("RAZORPAY_SECRET")),
    }


@router.get("/resolve-city", summary="Resolve city name to IATA city codes")
async def resolve_city(q: str, limit: int = 10):
    try:
        matches = await get_provider().resolve_city_codes(q, limit=limit)
        return {"query": q, "results": matches}
    except Exception as e:
        raise HTTPException(status_code=502, detail=f"Resolver error: {e}")

@router.get("/payments-config", summary="Payments configuration for client")
async def payments_config():
    pk = os.getenv("STRIPE_PUBLISHABLE_KEY")
    sk = os.getenv("STRIPE_SECRET_KEY")
    return {"stripeAvailable": bool(pk and sk)}


@router.get("/flights", summary="Search flight offers (Amadeus)")
async def flights(
    origin: str = Query(..., min_length=3, max_length=3),
    destination: str = Query(..., min_length=3, max_length=3),
    date: Optional[str] = Query(None, description="YYYY-MM-DD. Alias: departureDate"),
    departureDate: Optional[str] = Query(None, description="YYYY-MM-DD. Alias of date"),
    adults: int = Query(1, ge=1, le=9),
    travelClass: Optional[str] = Query(None, description="Cabin class: ECONOMY | PREMIUM_ECONOMY | BUSINESS | FIRST"),
    pretty: bool = Query(False, description="Return pretty-printed JSON"),
):
    # Accept either 'date' or 'departureDate' to be user-friendly
    actual_date = date or departureDate
    if not actual_date:
        raise HTTPException(status_code=422, detail=[{"type": "missing", "loc": ["query", "date"], "msg": "Field required", "input": None}])
    # Validate travel class if provided
    tc = None
    if travelClass:
        tc = travelClass.strip().upper()
        allowed = {"ECONOMY", "PREMIUM_ECONOMY", "BUSINESS", "FIRST"}
        if tc not in allowed:
            raise HTTPException(status_code=422, detail=f"Invalid travelClass '{travelClass}'. Allowed: {', '.join(sorted(allowed))}")
    try:
        data = await get_provider().search_flights(origin.upper(), destination.upper(), actual_date, adults, travel_class=tc)
        if pretty:
            return Response(content=json.dumps(data, indent=2), media_type="application/json")
        return data
    except Exception as e:
        raise HTTPException(status_code=502, detail=f"Amadeus error: {e}")


@router.get("/hotels", summary="Search hotel offers by city code or hotelIds")
async def hotels(
    city: Optional[str] = Query(None, min_length=3, max_length=3, description="IATA city code; optional if hotelIds provided"),
    cityCode: Optional[str] = Query(None, min_length=3, max_length=3, description="Alias of city"),
    adults: int | None = Query(None, ge=1, le=9),
    checkInDate: Optional[str] = Query(None, description="YYYY-MM-DD (aliases: checkin, checkIn)"),
    checkOutDate: Optional[str] = Query(None, description="YYYY-MM-DD (aliases: checkout, checkOut)"),
    # Accept common aliases some users may type
    checkin: Optional[str] = Query(None, description="YYYY-MM-DD (alias of checkInDate)"),
    checkIn: Optional[str] = Query(None, description="YYYY-MM-DD (alias of checkInDate)"),
    checkout: Optional[str] = Query(None, description="YYYY-MM-DD (alias of checkOutDate)"),
    checkOut: Optional[str] = Query(None, description="YYYY-MM-DD (alias of checkOutDate)"),
    roomQuantity: int | None = Query(None, ge=1, le=9),
    currency: Optional[str] = Query(None, min_length=3, max_length=3),
    hotelIds: Optional[str] = Query(None, description="Comma-separated hotel IDs; if omitted we'll try to fetch by city"),
    idsLimit: int = Query(120, ge=1, le=300, description="Max hotel items to return (SerpApi pagination will stop once reached)"),
    view: Optional[str] = Query(None, description="Optional view for hotel offers API (e.g., LOWEST)"),
    hotelSource: Optional[str] = Query(None, description="Hotel source filter: GDS, DIRECT, MERCHANT, ALL"),
    bestRateOnly: Optional[bool] = Query(None, description="If true, ask API for best rate only"),
    sort: Optional[str] = Query(None, description="Sort order: LOWEST_PRICE | HIGHEST_RATING | MOST_REVIEWED (SerpApi-supported)"),
    minPrice: Optional[int] = Query(None, ge=0, description="Lower bound of price range (per-night / SerpApi)"),
    maxPrice: Optional[int] = Query(None, ge=0, description="Upper bound of price range (per-night / SerpApi)"),
    rating: Optional[int] = Query(None, description="Filter by rating bucket: 7=3.5+, 8=4.0+, 9=4.5+ (SerpApi)"),
    hotelClass: Optional[str] = Query(None, description="Filter by hotel class: '2','3','4','5' or comma-separated (SerpApi)"),
    pages: int = Query(2, ge=1, le=5, description="How many SerpApi pages to fetch (each ~20 results)"),
    gl: Optional[str] = Query(None, min_length=2, max_length=2, description="Country code for localization (e.g., us, uk)"),
    hl: Optional[str] = Query(None, min_length=2, max_length=2, description="Language (e.g., en, es)"),
    noCache: Optional[bool] = Query(None, description="Force SerpApi to bypass cache"),
    allowFallback: bool = Query(False, description="If false, return empty list/meta instead of sample when provider fails"),
    pretty: bool = Query(False, description="Return pretty-printed JSON"),
):
    try:
        # Prefer explicit city if provided, else cityCode alias
        if not city and cityCode:
            city = cityCode
        # If aliases were provided, use them when canonical params are missing
        if not checkInDate and checkin:
            checkInDate = checkin
        if not checkInDate and checkIn:
            checkInDate = checkIn
        if not checkOutDate and checkout:
            checkOutDate = checkout
        if not checkOutDate and checkOut:
            checkOutDate = checkOut

        # Normalize date formats: accept DD-MM-YYYY and DD/MM/YYYY and convert to YYYY-MM-DD
        def _norm_date(s: Optional[str]) -> Optional[str]:
            if not s:
                return s
            s = s.strip()
            # Already ISO YYYY-MM-DD
            try:
                if len(s) == 10 and s[4] == '-' and s[7] == '-':
                    datetime.strptime(s, "%Y-%m-%d")
                    return s
            except Exception:
                pass
            # Try DD-MM-YYYY
            for fmt in ("%d-%m-%Y", "%d/%m/%Y", "%d.%m.%Y"):
                try:
                    dt = datetime.strptime(s, fmt)
                    return dt.strftime("%Y-%m-%d")
                except Exception:
                    continue
            # As a last resort, try parsing YYYY/MM/DD
            try:
                dt = datetime.strptime(s, "%Y/%m/%d")
                return dt.strftime("%Y-%m-%d")
            except Exception:
                return s  # leave as-is; upstream may still handle or error

        checkInDate = _norm_date(checkInDate)
        checkOutDate = _norm_date(checkOutDate)

        hotel_ids_list = [h.strip() for h in hotelIds.split(",")] if hotelIds else None
        # Require city only when hotelIds are not provided
        if not hotel_ids_list and not city:
            raise HTTPException(status_code=422, detail=[{"type": "missing", "loc": ["query", "city"], "msg": "Field required when hotelIds is not provided", "input": None}])
        data = await get_provider().search_hotels_by_city(
            (city or "").upper(),
            adults=adults,
            check_in_date=checkInDate,
            check_out_date=checkOutDate,
            room_quantity=roomQuantity,
            currency=currency,
            hotel_ids=hotel_ids_list,
            ids_limit=idsLimit,
            view=view,
            hotel_source=hotelSource,
            best_rate_only=bestRateOnly,
            sort=sort,
            # Extended SerpApi params
            min_price=minPrice,
            max_price=maxPrice,
            rating=rating,
            hotel_class=hotelClass,
            pages=pages,
            gl=gl,
            hl=hl,
            no_cache=noCache,
            allow_fallback=allowFallback,
        )
        if pretty:
            return Response(content=json.dumps(data, indent=2), media_type="application/json")
        return data
    except Exception as e:
        # If provider raised a 'Hotels unavailable' RuntimeError, convert to 200 with empty data
        msg = str(e)
        if "Hotels unavailable" in msg:
            return {"data": [], "meta": {"noInventory": True, "message": msg}}
        raise HTTPException(status_code=502, detail=f"Amadeus error: {e}")


@router.get("/debug-token", summary="Try fetching Amadeus token (masked)")
async def debug_token():
    try:
        info = await get_provider().debug_token()  # type: ignore[attr-defined]
        if info is None:
            return {"ok": True, "note": "No token for this provider"}
        return info
    except Exception as e:
        raise HTTPException(status_code=502, detail=f"Amadeus token error: {e}")


@router.post("/debug-clear-amadeus-token", summary="Clear cached Amadeus OAuth token (scopes refresh)")
async def debug_clear_amadeus_token():
    try:
        info = await get_provider().clear_token()  # type: ignore[attr-defined]
        return info or {"ok": True}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to clear token: {e}")


class PaymentRequest(BaseModel):
    amount: int = Field(..., ge=50, description="amount in smallest currency unit, e.g., cents/paise")
    currency: str = Field("USD", min_length=3, max_length=3)
    description: Optional[str] = None


# Expose Stripe publishable key (safe for clients)
@router.get("/stripe-pk", summary="Get Stripe publishable key for client SDK")
async def stripe_pk():
    pk = os.getenv("STRIPE_PUBLISHABLE_KEY")
    if not pk:
        raise HTTPException(status_code=500, detail="Stripe publishable key not configured")
    return {"publishableKey": pk}


@router.get("/debug-hotel-ids", summary="Try fetching hotelIds for a city (Hotel List API)")
async def debug_hotel_ids(city: str = Query(..., min_length=3, max_length=3)):
    try:
        # Only Amadeus has this helper currently
        from app.services import amadeus as _amadeus
        diag = await _amadeus.get_hotel_ids_by_city_diagnostic(city.upper())
        return diag
    except Exception as e:
        # Surface detailed error from service
        raise HTTPException(status_code=502, detail=f"Hotel List error: {e}")


@router.get("/attractions", summary="Search for tourist attractions and activities")
async def attractions(
    city: str = Query(..., min_length=3, max_length=3, description="3-letter IATA city code"),
    latitude: Optional[float] = Query(None, description="Latitude for geo-based search"),
    longitude: Optional[float] = Query(None, description="Longitude for geo-based search"),
    radius: Optional[int] = Query(None, ge=1, le=500, description="Search radius in kilometers"),
    page_size: Optional[int] = Query(20, ge=1, le=100, description="Number of results to return"),
    pretty: Optional[bool] = Query(False, description="Format output for readability")
):
    try:
        result = await get_provider().search_attractions(
            city_code=city.upper(),
            latitude=latitude,
            longitude=longitude, 
            radius=radius,
            page_size=page_size
        )
        if pretty:
            return _format_attractions_pretty(result)
        return result
    except Exception as e:
        raise HTTPException(status_code=502, detail=f"Attractions search error: {e}")


def _format_attractions_pretty(data: Any) -> Any:
    """Format attractions data for better readability"""
    if not isinstance(data, dict) or "data" not in data:
        return data
    
    activities = data.get("data", [])
    formatted = []
    
    for activity in activities:
        item = {
            "id": activity.get("id"),
            "name": activity.get("name"),
            "description": activity.get("shortDescription", activity.get("description", "")),
            "category": activity.get("category"),
            "rating": activity.get("rating"),
            "price": activity.get("price", {}).get("amount") if activity.get("price") else None,
            "currency": activity.get("price", {}).get("currencyCode") if activity.get("price") else None,
            "duration": activity.get("duration"),
            "location": {
                "latitude": activity.get("geoCode", {}).get("latitude"),
                "longitude": activity.get("geoCode", {}).get("longitude"),
                "address": activity.get("location", {}).get("address")
            },
            "pictures": [pic.get("source") for pic in activity.get("pictures", [])],
            "bookingLink": activity.get("bookingLink")
        }
        formatted.append(item)
    
    return {
        "attractions": formatted,
        "count": len(formatted),
        "meta": data.get("meta", {})
    }


@router.post("/create-payment-intent", summary="Create Stripe PaymentIntent (client secret)")
async def create_payment_intent(payload: PaymentRequest, current_user: str = Depends(get_current_user)):
    import stripe

    secret = os.getenv("STRIPE_SECRET_KEY")
    if not secret:
        raise HTTPException(status_code=500, detail="Stripe secret not configured")
    stripe.api_key = secret
    try:
        intent = stripe.PaymentIntent.create(
            amount=payload.amount,
            currency=payload.currency.lower(),
            description=payload.description or f"Vacafy booking by {current_user}",
            automatic_payment_methods={"enabled": True},
        )
        return {"clientSecret": intent.client_secret}
    except Exception as e:
        raise HTTPException(status_code=502, detail=f"Stripe error: {e}")


# -----------------
# Razorpay integration
# -----------------
class RazorpayOrderRequest(BaseModel):
    amount: int = Field(..., ge=100, description="amount in INR paise")
    currency: str = Field("INR", min_length=3, max_length=3)
    receipt: Optional[str] = None
    notes: Optional[Dict[str, Any]] = None

@router.get("/razorpay/config", summary="Razorpay config for client")
async def razorpay_config():
    key_id = os.getenv("RAZORPAY_KEY_ID")
    if not (key_id and os.getenv("RAZORPAY_SECRET")):
        return {"available": False}
    return {"available": True, "keyId": key_id}

@router.post("/razorpay/order", summary="Create Razorpay order")
async def razorpay_create_order(payload: RazorpayOrderRequest, current_user: str = Depends(get_current_user)):
    key_id = os.getenv("RAZORPAY_KEY_ID")
    key_secret = os.getenv("RAZORPAY_SECRET")
    if not (key_id and key_secret):
        raise HTTPException(status_code=500, detail="Razorpay not configured")
    try:
        async with httpx.AsyncClient(timeout=20) as client_http:
            resp = await client_http.post(
                "https://api.razorpay.com/v1/orders",
                auth=(key_id, key_secret),
                json={
                    "amount": payload.amount,
                    "currency": payload.currency,
                    "receipt": payload.receipt or f"vacafy_{current_user}",
                    "notes": payload.notes or {},
                },
            )
            resp.raise_for_status()
            return resp.json()
    except httpx.HTTPStatusError as e:
        raise HTTPException(status_code=e.response.status_code, detail=e.response.text)
    except Exception as e:
        raise HTTPException(status_code=502, detail=f"Razorpay error: {e}")

class RazorpayVerifyRequest(BaseModel):
    order_id: str
    payment_id: str
    signature: str

@router.post("/razorpay/verify", summary="Verify Razorpay payment signature")
async def razorpay_verify(payload: RazorpayVerifyRequest, current_user: str = Depends(get_current_user)):
    key_secret = os.getenv("RAZORPAY_SECRET")
    if not key_secret:
        raise HTTPException(status_code=500, detail="Razorpay not configured")
    try:
        message = f"{payload.order_id}|{payload.payment_id}".encode()
        digest = hmac.new(key_secret.encode(), msg=message, digestmod=hashlib.sha256).hexdigest()
        valid = hmac.compare_digest(digest, payload.signature)
        return {"valid": valid}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Verification error: {e}")
