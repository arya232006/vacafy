# vacafy-backend/app/routes/trips.py
from fastapi import APIRouter, HTTPException, Query, Depends
import logging
from pydantic import BaseModel, Field
from typing import List, Optional
from datetime import datetime
from bson import ObjectId
from app.database import trips_collection, reviews_collection
from jose import JWTError, jwt
from fastapi.security import OAuth2PasswordBearer
import os

# JWT settings (should match users.py)
SECRET_KEY = os.getenv("SECRET_KEY", "change-me-to-a-secure-random-string")
ALGORITHM = "HS256"
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/users/login")

def get_current_user(token: str = Depends(oauth2_scheme)):
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        username: str = payload.get("sub")
        if username is None:
            raise HTTPException(status_code=401, detail="Invalid authentication credentials")
        return username
    except JWTError:
        raise HTTPException(status_code=401, detail="Invalid authentication credentials")

# Configure logging
logger = logging.getLogger("vacafy.trips")
logging.basicConfig(level=logging.INFO)

router = APIRouter()

# Pydantic model for creating trips
class TripIn(BaseModel):
    destination: str
    startDate: str
    endDate: str
    activities: List[str] = Field(default_factory=list)
    createdBy: Optional[str] = None

def _parse_date(date_str: str) -> datetime:
    try:
        return datetime.fromisoformat(date_str)
    except Exception:
        raise ValueError("Date must be ISO format (e.g. '2025-09-10' or '2025-09-10T00:00:00')")

def trip_out_helper(doc: dict) -> dict:
    return {
        "id": str(doc.get("_id")),
        "destination": doc.get("destination"),
        "startDate": doc.get("startDate").strftime("%Y-%m-%d") if doc.get("startDate") else None,
        "endDate": doc.get("endDate").strftime("%Y-%m-%d") if doc.get("endDate") else None,
        "activities": doc.get("activities"),
        "createdBy": doc.get("createdBy"),
    }

@router.post("/", summary="Create a trip")
async def create_trip(trip: TripIn, current_user: str = Depends(get_current_user)):
    if not trip.destination or not isinstance(trip.destination, str):
        raise HTTPException(status_code=400, detail="Invalid destination")
    try:
        start_dt = _parse_date(trip.startDate)
        end_dt = _parse_date(trip.endDate)
    except Exception as ve:
        raise HTTPException(status_code=400, detail=f"Invalid date format: {str(ve)}")
    if end_dt < start_dt:
        raise HTTPException(status_code=400, detail="endDate must be the same or after startDate")
    if not isinstance(trip.activities, list):
        raise HTTPException(status_code=400, detail="Activities must be a list")

    doc = {
        "destination": trip.destination,
        "startDate": start_dt,
        "endDate": end_dt,
        "activities": trip.activities,
        "createdBy": current_user or trip.createdBy,
        "createdAt": datetime.utcnow(),
    }
    try:
        result = await trips_collection.insert_one(doc)
        logger.info(f"Trip created: {doc['destination']} by {current_user}")
        return {"id": str(result.inserted_id), "message": "Trip added successfully"}
    except Exception as e:
        logger.error(f"Error creating trip: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Error creating trip: {str(e)}")

@router.get("/", summary="List all trips")
async def get_trips(limit: int = Query(100, ge=1, le=1000)):
    try:
        out = []
        cursor = trips_collection.find().sort("startDate", 1).limit(limit)
        async for t in cursor:
            out.append(trip_out_helper(t))
        logger.info(f"Fetched {len(out)} trips (limit={limit})")
        return out
    except Exception as e:
        logger.error(f"Error fetching trips: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Error fetching trips: {str(e)}")

@router.get("/recommended", summary="Get recommended trips sorted by score (avg_rating * ln(1+count))")
async def recommended_trips(limit: Optional[int] = 10, min_reviews: Optional[int] = 1):
    """
    Returns trips scored by: score = avg_rating * ln(1 + review_count)
    """
    try:
        pipeline = [
            {
                "$lookup": {
                    "from": "reviews",
                    "localField": "_id",
                    "foreignField": "tripId",
                    "as": "reviews",
                }
            },
            {
                "$addFields": {
                    "reviewCount": {"$size": "$reviews"},
                    "avgRating": {
                        "$cond": [
                            {"$gt": [{"$size": "$reviews"}, 0]},
                            {"$avg": "$reviews.rating"},
                            None,
                        ]
                    },
                }
            },
            {"$match": {"reviewCount": {"$gte": min_reviews}}},
            {
                "$addFields": {
                    "score": {
                        "$cond": [
                            {"$gt": ["$reviewCount", 0]},
                            {
                                "$multiply": [
                                    "$avgRating",
                                    {"$ln": {"$add": ["$reviewCount", 1]}},
                                ]
                            },
                            0,
                        ]
                    }
                }
            },
            {"$sort": {"score": -1, "reviewCount": -1, "avgRating": -1}},
            {"$limit": limit},
            {"$project": {"reviews": 0}},
        ]

        cursor = trips_collection.aggregate(pipeline)
        results = await cursor.to_list(length=limit)

        out = []
        for doc in results:
            item = trip_out_helper(doc)
            item["avgRating"] = round(doc.get("avgRating"), 2) if doc.get("avgRating") is not None else None
            item["reviewCount"] = int(doc.get("reviewCount", 0))
            item["score"] = float(doc.get("score", 0)) if doc.get("score") is not None else 0.0
            out.append(item)

        logger.info(f"Recommended trips fetched: {len(out)} (limit={limit}, min_reviews={min_reviews})")
        return out
    except Exception as e:
        logger.error(f"Error computing recommendations: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Error computing recommendations: {str(e)}")
