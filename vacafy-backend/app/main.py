from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from starlette.staticfiles import StaticFiles

# Load .env explicitly from project root (vacafy-backend/.env) BEFORE importing routes/services
from dotenv import load_dotenv
from pathlib import Path
ENV_PATH = Path(__file__).resolve().parents[1] / ".env"
load_dotenv(dotenv_path=ENV_PATH)

from app.routes import trips, reviews, users
from app.routes import booking, ai

app = FastAPI(title="Vacafy Backend", version="1.0.0")

# Allow mobile app and local dev to call the API. Tighten in production.
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
app.include_router(trips.router, prefix="/trips", tags=["Trips"])
app.include_router(reviews.router, prefix="/reviews", tags=["Reviews"])
app.include_router(users.router, prefix="/users", tags=["Users"])
app.include_router(booking.router, prefix="/booking", tags=["Booking"])
app.include_router(ai.router, prefix="/ai", tags=["AI"])

@app.get("/")
async def root():
    return {"message": "Welcome to Vacafy Backend 🚀"}

import os

# -----------------
# Static hosting of the web app (built Vite dist)
# -----------------
DIST_DIR = Path(__file__).resolve().parents[2] / "vacafy-web" / "dist"
if DIST_DIR.exists():
    # Serve hashed assets from /assets
    assets_dir = DIST_DIR / "assets"
    if assets_dir.exists():
        app.mount("/assets", StaticFiles(directory=assets_dir), name="assets")

    # Serve index.html at root and as SPA fallback for non-API routes
    @app.get("/", include_in_schema=False)
    async def serve_index_root():
        return FileResponse(DIST_DIR / "index.html")

    @app.get("/{full_path:path}", include_in_schema=False)
    async def serve_spa(full_path: str):
        # Let API routes handle their paths; this fallback runs after them.
        return FileResponse(DIST_DIR / "index.html")
