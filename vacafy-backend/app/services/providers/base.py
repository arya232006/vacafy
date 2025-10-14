from __future__ import annotations

from typing import Any, Dict, Optional, Protocol


class TravelProvider(Protocol):
    async def resolve_city_codes(self, keyword: str, *, limit: int = 10) -> list[dict]:
        ...

    async def search_flights(
        self,
        origin: str,
        destination: str,
        date: str,
        adults: int = 1,
        *,
        travel_class: Optional[str] = None,
    ) -> Dict[str, Any]:
        ...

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
        ...

    async def search_attractions(
        self,
        city_code: str,
        latitude: Optional[float] = None,
        longitude: Optional[float] = None,
        radius: Optional[int] = None,
        page_size: Optional[int] = None,
    ) -> Dict[str, Any]:
        ...

    # Optional debug hooks
    async def debug_token(self) -> Optional[Dict[str, Any]]:
        return None

    async def clear_token(self) -> Optional[Dict[str, Any]]:
        return None
