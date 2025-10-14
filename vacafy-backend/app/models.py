from pydantic import BaseModel
from typing import List, Optional
from datetime import date


# ✅ Trip model
class Trip(BaseModel):
    destination: str
    startDate: date
    endDate: date
    activities: List[str]
    createdBy: str


# ✅ Review model
class Review(BaseModel):
    tripId: str            # Trip being reviewed (as string, will convert to ObjectId)
    rating: int            # e.g. 1–5 stars
    comment: Optional[str] = None
    createdBy: str         # user who created the review
