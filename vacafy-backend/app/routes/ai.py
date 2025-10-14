from fastapi import APIRouter, HTTPException, Query, Depends
from pydantic import BaseModel, Field
from typing import Any, Dict, List, Optional
from app.routes.users import get_current_user
from app.services import ai


router = APIRouter()


class ItineraryRequest(BaseModel):
    destination: str
    startDate: str
    endDate: str
    preferences: Optional[List[str]] = None
    budget: Optional[str] = Field(None, description="budget|mid|lux")
    rich: bool = False


@router.post("/itinerary", summary="Generate an itinerary (LLM with fallback; rich JSON optional)")
async def gen_itinerary(payload: ItineraryRequest):
    try:
        return await ai.generate_itinerary(
            payload.destination,
            payload.startDate,
            payload.endDate,
            payload.preferences,
            payload.budget,
            rich=payload.rich,
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/reviews/summary", summary="Summarize reviews for a trip (rich adds sentiment & keywords)")
async def reviews_summary(tripId: str = Query(...), rich: bool = Query(False)):
    try:
        return await ai.summarize_trip_reviews(tripId, rich=rich)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/recommendations", summary="Personalized trip recommendations")
async def user_recommendations(limit: int = 10, min_reviews: int = 1, current_user: str = Depends(get_current_user)):
    try:
        return await ai.recommend_trips_for_user(current_user, limit, min_reviews)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/destination-guide", summary="Destination guide for city (rich structured JSON optional)")
async def destination_guide(city: str = Query(..., min_length=3, max_length=3), rich: bool = Query(False)):
    try:
        return await ai.destination_guide(city, rich=rich)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/similar-attractions", summary="Find similar attractions to a given one (heuristic)")
async def similar_attractions(
    city: str = Query(..., min_length=3, max_length=3),
    seed: str = Query(...),
    limit: int = 10,
    latitude: Optional[float] = Query(None, description="Optional latitude for geo-based search"),
    longitude: Optional[float] = Query(None, description="Optional longitude for geo-based search"),
    radius: Optional[int] = Query(None, description="Optional radius in km for geo-based search"),
    page_size: Optional[int] = Query(None, alias="page[limit]", description="Optional number of results to request from provider"),
):
    try:
        return await ai.similar_attractions(
            city,
            seed,
            limit,
            latitude=latitude,
            longitude=longitude,
            radius=radius,
            page_size=page_size,
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/provider-status", summary="LLM provider configuration and selection status")
async def provider_status():
    try:
        return ai.get_llm_config_summary()
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/models", summary="List available models from the configured LLM provider (if supported)")
async def list_models():
    try:
        models = await ai.list_provider_models()
        return models
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
