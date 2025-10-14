from __future__ import annotations

import os
from typing import Any, Dict, Optional

from .base import TravelProvider
from app.services import amadeus
from app.services import serpapi_hotels


class AmadeusProvider:
    async def resolve_city_codes(self, keyword: str, *, limit: int = 10) -> list[dict]:
        return await amadeus.resolve_city_codes(keyword, limit=limit)

    async def search_flights(self, origin: str, destination: str, date: str, adults: int = 1, *, travel_class: Optional[str] = None) -> Dict[str, Any]:
        return await amadeus.search_flights(origin, destination, date, adults, travel_class=travel_class)

    async def search_hotels_by_city(
        self,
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
        return await amadeus.search_hotels_by_city(
            city_code,
            adults=adults,
            check_in_date=check_in_date,
            check_out_date=check_out_date,
            room_quantity=room_quantity,
            currency=currency,
            hotel_ids=hotel_ids,
            ids_limit=ids_limit,
            view=view,
            hotel_source=hotel_source,
            best_rate_only=best_rate_only,
            sort=sort,
            allow_fallback=allow_fallback,
        )

    async def search_attractions(self, city_code: str, latitude: Optional[float] = None, longitude: Optional[float] = None, radius: Optional[int] = None, page_size: Optional[int] = None) -> Dict[str, Any]:
        return await amadeus.search_attractions(city_code, latitude=latitude, longitude=longitude, radius=radius, page_size=page_size)

    async def debug_token(self) -> Optional[Dict[str, Any]]:
        from httpx import AsyncClient
        try:
            async with AsyncClient(timeout=20) as client:
                token = await amadeus._get_token(client)  # type: ignore[attr-defined]
            return {"ok": True, "tokenStart": token[:8] if token else None, "len": len(token) if token else 0}
        except Exception as e:
            return {"ok": False, "error": str(e)}

    async def clear_token(self) -> Optional[Dict[str, Any]]:
        try:
            amadeus._token_cache["access_token"] = None  # type: ignore[attr-defined]
            amadeus._token_cache["expires_at"] = 0  # type: ignore[attr-defined]
            return {"ok": True}
        except Exception as e:
            return {"ok": False, "error": str(e)}


class IxigoProvider:
    """Stub provider for Ixigo. Requires partner APIs; implement when credentials/endpoints are available."""

    async def resolve_city_codes(self, keyword: str, *, limit: int = 10) -> list[dict]:
        raise NotImplementedError("Ixigo resolve_city_codes not implemented")

    async def search_flights(self, origin: str, destination: str, date: str, adults: int = 1, *, travel_class: Optional[str] = None) -> Dict[str, Any]:
        raise NotImplementedError("Ixigo search_flights not implemented")

    async def search_hotels_by_city(
        self,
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
        allow_fallback: bool = True,
    ) -> Dict[str, Any]:
        raise NotImplementedError("Ixigo search_hotels_by_city not implemented")

    async def search_attractions(self, city_code: str, latitude: Optional[float] = None, longitude: Optional[float] = None, radius: Optional[int] = None, page_size: Optional[int] = None) -> Dict[str, Any]:
        raise NotImplementedError("Ixigo search_attractions not implemented")

    async def debug_token(self) -> Optional[Dict[str, Any]]:
        return None

    async def clear_token(self) -> Optional[Dict[str, Any]]:
        return None


class CompositeProvider:
    """Use Amadeus for flights/resolve/attractions and SerpApi for hotels.

    Activate via env HOTELS_PROVIDER=serpapi
    """

    async def resolve_city_codes(self, keyword: str, *, limit: int = 10) -> list[dict]:
        return await amadeus.resolve_city_codes(keyword, limit=limit)

    async def search_flights(self, origin: str, destination: str, date: str, adults: int = 1, *, travel_class: Optional[str] = None) -> Dict[str, Any]:
        return await amadeus.search_flights(origin, destination, date, adults, travel_class=travel_class)

    async def search_hotels_by_city(
        self,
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
        min_price: Optional[int] = None,
        max_price: Optional[int] = None,
        rating: Optional[int] = None,
        hotel_class: Optional[str] = None,
        pages: int = 1,
        gl: Optional[str] = None,
        hl: Optional[str] = None,
        no_cache: Optional[bool] = None,
        allow_fallback: bool = True,
    ) -> Dict[str, Any]:
        # Ignore hotel_ids/view for SerpApi; pass core params
        return await serpapi_hotels.search_hotels_by_city(
            city_code,
            adults=adults,
            check_in_date=check_in_date,
            check_out_date=check_out_date,
            room_quantity=room_quantity,
            currency=currency,
            ids_limit=ids_limit,
            # Filters/sort/pagination
            min_price=min_price,
            max_price=max_price,
            sort_by=sort,
            rating=rating,
            hotel_class=hotel_class,
            pages=pages,
            gl=gl,
            hl=hl,
            no_cache=no_cache,
            allow_fallback=allow_fallback,
        )

    async def search_attractions(self, city_code: str, latitude: Optional[float] = None, longitude: Optional[float] = None, radius: Optional[int] = None, page_size: Optional[int] = None) -> Dict[str, Any]:
        return await amadeus.search_attractions(city_code, latitude=latitude, longitude=longitude, radius=radius, page_size=page_size)

    async def debug_token(self) -> Optional[Dict[str, Any]]:
        # Still tied to Amadeus for flights; provide token info
        from httpx import AsyncClient
        try:
            async with AsyncClient(timeout=20) as client:
                token = await amadeus._get_token(client)  # type: ignore[attr-defined]
            return {"ok": True, "tokenStart": token[:8] if token else None, "len": len(token) if token else 0}
        except Exception as e:
            return {"ok": False, "error": str(e)}

    async def clear_token(self) -> Optional[Dict[str, Any]]:
        try:
            amadeus._token_cache["access_token"] = None  # type: ignore[attr-defined]
            amadeus._token_cache["expires_at"] = 0  # type: ignore[attr-defined]
            return {"ok": True}
        except Exception as e:
            return {"ok": False, "error": str(e)}


def get_provider() -> TravelProvider:
    name = os.getenv("TRAVEL_PROVIDER", "amadeus").strip().lower()
    # If HOTELS_PROVIDER=serpapi, use Composite provider
    hotels_provider = os.getenv("HOTELS_PROVIDER", "").strip().lower()
    if hotels_provider == "serpapi":
        return CompositeProvider()
    if name == "ixigo":
        return IxigoProvider()
    return AmadeusProvider()
