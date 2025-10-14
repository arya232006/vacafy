# Vacafy Backend — Quick Deploy

This folder contains configs to deploy the FastAPI backend to Render or as a container.

## Option A — Render (free tier)

1. Push this repo to GitHub (or ensure Render can access it).
2. Go to https://render.com → New → Web Service → Connect your repo → pick `vacafy-backend/`.
3. Use these settings:
   - Runtime: Python
   - Build Command: `pip install -r requirements.txt`
   - Start Command: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
   - Environment Variables: add your secrets (Amadeus, Mongo, Razorpay, etc.).
4. Deploy. After it’s live, copy the public URL (e.g., `https://vacafy-backend.onrender.com`).
5. In `vacafy-web`, update Vercel env `BACKEND_URL` to that URL and redeploy.

## Option B — Railway
- Create a new service from repo.
- Use `Procfile` provided; or set Start Command same as above.
- Add environment variables.

## Option C — Docker (Render or other hosts)
- Build image from `Dockerfile`.
- Expose port 8000.

## Post-deploy: point the frontend
In `vacafy-web` folder, run:

```powershell
vercel env add BACKEND_URL production
vercel env add BACKEND_URL preview
vercel --prod
```

Paste the new backend URL when prompted. The web will then call your hosted backend.