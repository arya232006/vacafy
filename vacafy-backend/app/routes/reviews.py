# app/routes/reviews.py
from fastapi import APIRouter, HTTPException, status, Depends
import logging
from pydantic import BaseModel, Field, conint
from typing import Optional, List, Any, Dict
from datetime import datetime
from bson import ObjectId
from app.database import db  # your AsyncIOMotorClient database (db = client.vacafy)
from jose import JWTError, jwt
from fastapi.security import OAuth2PasswordBearer
import os

# JWT settings (should match users.py); pull from env if available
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
logger = logging.getLogger("vacafy.reviews")
logging.basicConfig(level=logging.INFO)

router = APIRouter()


# --- Pydantic models for request/response validation ---
class ReviewIn(BaseModel):
    tripId: str = Field(..., description="Trip id (string form of ObjectId or string key)")
    rating: int = Field(..., ge=1, le=5)
    comment: Optional[str] = None


class ReviewOut(BaseModel):
    id: str
    tripId: str
    user: str
    rating: int
    comment: Optional[str] = None
    """
    Routes for handling review-related operations in Vacafy backend.
    Includes endpoints for creating reviews, listing reviews for a trip, and calculating average ratings.
    """
    createdAt: Optional[datetime]


# --- Helpers ---
def _as_str_id(doc: Dict[str, Any]) -> Dict[str, Any]:
    """Convert _id to id (string), convert ObjectId fields to str where appropriate."""
    out = dict(doc)  # shallow copy
    if "_id" in out:
        out["id"] = str(out.pop("_id"))
    # Convert any ObjectId inside tripId to string
    if isinstance(out.get("tripId"), ObjectId):
        out["tripId"] = str(out["tripId"])
    return out


def _make_trip_id_match(trip_id: str) -> Dict:
    """
    Build a MongoDB match expression that checks both:
     - tripId as ObjectId(trip_id) (if trip_id is a valid ObjectId)
     - tripId as the raw string trip_id
    This handles collections that store tripId either as an ObjectId or as a string.
    """
    matches = []
    matches.append({"tripId": trip_id})
    try:
        matches.append({"tripId": ObjectId(trip_id)})
    except Exception:
        # not a valid ObjectId, skip the ObjectId form
        pass
    if len(matches) == 1:
        return matches[0]
    return {"$or": matches}


# --- Routes ---


@router.post("/", response_model=Dict[str, str], status_code=status.HTTP_201_CREATED)
async def create_review(payload: ReviewIn, current_user: str = Depends(get_current_user)):
    # Validate tripId and userId
    if not payload.tripId or not isinstance(payload.tripId, str):
        logger.warning("Invalid tripId provided")
        raise HTTPException(status_code=400, detail="Invalid tripId")
    if not (1 <= payload.rating <= 5):
        logger.warning(f"Invalid rating: {payload.rating}")
        raise HTTPException(status_code=400, detail="Rating must be between 1 and 5")
    # Try to store tripId as ObjectId when valid so $lookup in recommendations works
    trip_id_value: Any = payload.tripId
    try:
        trip_id_value = ObjectId(payload.tripId)
    except Exception:
        trip_id_value = payload.tripId  # keep as provided string

    doc = {
        "tripId": trip_id_value,
        "user": current_user,  # derive from JWT
        "rating": payload.rating,
        "comment": payload.comment,
        "createdAt": datetime.utcnow(),
    }
    try:
        res = await db.reviews.insert_one(doc)
        logger.info(f"Review created for trip {payload.tripId} by user {payload.userId}")
        return {"id": str(res.inserted_id), "message": "Review created"}
    except Exception as e:
        logger.error(f"Error creating review: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Error creating review: {str(e)}")


@router.get("/{trip_id}", response_model=List[ReviewOut])
async def list_reviews_for_trip(trip_id: str, limit: int = 100):
    """
    Return reviews for a given trip_id. The function will match either
    tripId stored as string or as ObjectId.
    """
    match = _make_trip_id_match(trip_id)
    cursor = db.reviews.find(match).sort("createdAt", -1).limit(limit)
    docs = await cursor.to_list(length=limit)
    # Convert documents to JSON-friendly dicts and also rename _id -> id
    out = []
    for d in docs:
        d = _as_str_id(d)
        # field names expected by client: user (not userId)
        if "user" not in d and "userId" in d:
            d["user"] = d.pop("userId")
        out.append(d)
    return out


@router.get("/{trip_id}/average")
async def average_rating(trip_id: str):
    """
    Return average rating and count for a trip.
    Will try to match tripId as ObjectId or as string.
    """
    match_expr = _make_trip_id_match(trip_id)
    pipeline = [
        {"$match": match_expr},
        {
            "$group": {
                "_id": "$tripId",
                "average_rating": {"$avg": "$rating"},
                "count": {"$sum": 1},
            }
        },
    ]
    res = await db.reviews.aggregate(pipeline).to_list(length=1)
    if not res:
        raise HTTPException(status_code=404, detail="No reviews found")
    # average_rating might be a float with many decimals -> round to 2 decimals
    avg = res[0].get("average_rating", 0)
    return {
        "tripId": trip_id,
        "average_rating": round(float(avg), 2) if avg is not None else None,
        "count": int(res[0].get("count", 0)),
    }
