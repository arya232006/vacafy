# vacafy-backend/app/database.py
from motor.motor_asyncio import AsyncIOMotorClient
import os
from dotenv import load_dotenv
from pathlib import Path

# Load .env using absolute path so it works regardless of cwd
ENV_PATH = Path(__file__).resolve().parents[1] / ".env"
load_dotenv(dotenv_path=ENV_PATH)

MONGO_URL = os.getenv("MONGODB_URI", "mongodb://localhost:27017")
client = AsyncIOMotorClient(MONGO_URL)

# main database
db = client.vacafy

# convenience collection exports
trips_collection = db["trips"]
reviews_collection = db["reviews"]
users_collection = db["users"]

# optional debug print (remove in production)
print("✅ app.database loaded - MongoDB client ready")
