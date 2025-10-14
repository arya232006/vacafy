# Simple FastAPI test server for debugging
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional

app = FastAPI(title="Vacafy Test Backend")

# Enable CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Test models
class LoginRequest(BaseModel):
    username: str
    password: str

class LoginResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"

# Test endpoints
@app.get("/")
async def root():
    return {"message": "Vacafy Backend Test Server Running! 🚀"}

@app.post("/users/login", response_model=LoginResponse)
async def login(request: LoginRequest):
    # Simple test login - accepts any credentials
    return LoginResponse(access_token="test_token_12345")

@app.post("/users/register")
async def register(request: LoginRequest):
    return {"message": "Registration successful"}

@app.get("/trips/")
async def get_trips():
    return [
        {"id": 1, "name": "Paris Adventure", "destination": "Paris, France", "startDate": "2024-03-15"},
        {"id": 2, "name": "Tokyo Explorer", "destination": "Tokyo, Japan", "startDate": "2024-04-22"}
    ]

@app.post("/trips/")
async def create_trip(trip: dict):
    return {"id": 3, "message": "Trip created successfully", **trip}

@app.get("/trips/recommended")
async def get_recommendations():
    return [
        {"id": 1, "name": "Santorini, Greece", "description": "Perfect for romantic getaways"},
        {"id": 2, "name": "Kyoto, Japan", "description": "Rich culture and beautiful temples"}
    ]

@app.get("/reviews/{trip_id}")
async def get_reviews(trip_id: str):
    return [
        {"rating": 5, "comment": "Amazing trip!", "createdAt": "2024-03-20"},
        {"rating": 4, "comment": "Great experience", "createdAt": "2024-03-18"}
    ]

@app.post("/reviews/")
async def create_review(review: dict):
    return {"message": "Review created successfully", **review}

@app.get("/booking/ping")
async def booking_status():
    return {"stripeAvailable": True, "amadeusAvailable": False}

@app.get("/booking/flights")
async def search_flights(origin: str, destination: str, date: str, adults: int = 1):
    return [
        {"id": 1, "airline": "Air France", "price": 450, "duration": "8h 30m", "departure": "10:00", "arrival": "18:30"},
        {"id": 2, "airline": "Lufthansa", "price": 520, "duration": "9h 15m", "departure": "14:20", "arrival": "23:35"}
    ]

@app.get("/booking/resolve-city")
async def resolve_city(q: str, limit: int = 10):
    ql = q.strip().lower()
    data = [
        {"code": "DEL", "name": "Delhi", "country": "IN"},
        {"code": "BOM", "name": "Mumbai", "country": "IN"},
        {"code": "CCU", "name": "Kolkata", "country": "IN"},
        {"code": "GOI", "name": "Goa", "country": "IN"},
        {"code": "NYC", "name": "New York", "country": "US"},
        {"code": "PAR", "name": "Paris", "country": "FR"},
        {"code": "LON", "name": "London", "country": "GB"},
    ]
    if len(ql) == 3 and ql.isalpha():
        out = [d for d in data if d["code"].lower() == ql]
    else:
        out = [d for d in data if ql in d["name"].lower() or ql in d["code"].lower()]
    return {"query": q, "results": out[:limit]}

@app.get("/booking/hotels")
async def hotels(
    city: str,
    adults: Optional[int] = None,
    checkInDate: Optional[str] = None,
    checkOutDate: Optional[str] = None,
    roomQuantity: Optional[int] = None,
    currency: Optional[str] = None,
    hotelIds: Optional[str] = None,
    idsLimit: int = 80,
    view: Optional[str] = None,
    pretty: Optional[bool] = False,
):
    cur = (currency or "USD").upper()
    sample = [
        {
            "hotel": {
                "hotelId": "HTL1",
                "name": "Grand Plaza",
                "rating": "4",
                "address": {"lines": ["123 Main St"], "cityName": city, "countryCode": "IN"},
                "media": [
                    {"uri": "https://picsum.photos/seed/h1/640/480"},
                    {"uri": "https://picsum.photos/seed/h1b/640/480"},
                ],
                "amenities": ["WIFI", "POOL", "BREAKFAST"],
            },
            "offers": [
                {
                    "price": {"total": "120.00", "currency": cur},
                    "policies": {"cancellations": [{"type": "FREE", "description": "Free cancellation until 24h"}]},
                    "boardType": "BREAKFAST",
                }
            ],
        },
        {
            "hotel": {
                "hotelId": "HTL2",
                "name": "City Inn",
                "rating": "3",
                "address": {"lines": ["45 Market Rd"], "cityName": city, "countryCode": "IN"},
                "media": [
                    {"uri": "https://picsum.photos/seed/h2/640/480"},
                ],
                "amenities": ["WIFI"],
            },
            "offers": [
                {
                    "price": {"total": "80.00", "currency": cur},
                    "policies": {"cancellations": [{"type": "NOT_REFUNDABLE"}]},
                    "boardType": "ROOM_ONLY",
                }
            ],
        },
        {
            "hotel": {
                "hotelId": "HTL3",
                "name": "Royal Stay",
                "rating": "5",
                "address": {"lines": ["7 Palace Ave"], "cityName": city, "countryCode": "IN"},
                "media": [
                    {"uri": "https://picsum.photos/seed/h3/640/480"},
                ],
                "amenities": ["WIFI", "POOL"],
            },
            "offers": [
                {
                    "price": {"total": "220.00", "currency": cur},
                    "policies": {"cancellations": [{"type": "FREE"}]},
                }
            ],
        },
    ]
    return {"data": sample, "meta": {"mock": True, "city": city}}

@app.post("/booking/create-payment-intent")
async def create_payment_intent(payment: dict):
    return {"client_secret": "test_payment_intent_secret", "amount": payment.get("amount", 0)}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)