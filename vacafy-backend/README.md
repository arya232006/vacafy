# Vacafy Backend

FastAPI backend for Vacafy (React Native client). Provides trips, reviews, users (JWT), and booking (Amadeus search + Stripe payment intent).

## Requirements
- Python 3.11+
- MongoDB running locally (or connection string)

## Setup
```powershell
cd C:\Users\ARYADEEP\Desktop\Vacafy\vacafy-backend
python -m venv venv
.\venv\Scripts\activate
pip install -U pip
pip install -r requirements.txt
copy .env.example .env  # then edit .env with your keys
```

Edit `.env` and set at least:
- `MONGODB_URI`
- `SECRET_KEY`
- (optional) `STRIPE_SECRET_KEY`
- (optional) `AMADEUS_API_KEY` + `AMADEUS_API_SECRET` (or `AMADEUS_CLIENT_ID` + `AMADEUS_CLIENT_SECRET`)

## Run
```powershell
.\venv\Scripts\activate
python -m uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```
Open http://localhost:8000/docs

## Key Endpoints
- `POST /users/register` – username, email, password
- `POST /users/login` – returns JWT
- `GET /trips/` – list trips
- `POST /trips/` – create (JWT)
- `GET /reviews/{trip_id}` – list reviews
- `POST /reviews/` – create review (JWT)
- `GET /trips/recommended` – recommendations
- `GET /booking/ping` – provider config status
- `GET /booking/flights` – `origin`, `destination`, `date`, `adults`
- `GET /booking/hotels` – `city`
- `POST /booking/create-payment-intent` – body: `{ amount, currency, description }` (JWT)

## Notes
- CORS enabled for local/mobile dev; restrict origins for production.
- Reviews store tripId as ObjectId when possible; code handles string/ObjectId.
- Booking search uses Amadeus test environment; results are for dev/testing only.

## AI LLM Providers
The AI endpoints support multiple providers. The default is OpenAI, but you can switch to Azure OpenAI or any OpenAI-compatible API (Groq, OpenRouter, vLLM, LM Studio, Ollama) via environment variables in `.env`.

Supported modes:
- OpenAI (default): `OPENAI_API_KEY`, `OPENAI_MODEL`
- Azure OpenAI: `LLM_PROVIDER=azure-openai` with Azure-specific variables
- OpenAI-compatible: `LLM_BASE_URL` + `LLM_API_KEY` + `LLM_MODEL` (Groq, OpenRouter, local vLLM, LM Studio, etc.)
- Ollama (OpenAI-compatible endpoint): set base URL to `http://127.0.0.1:11434/v1`

General variables:
- `LLM_PROVIDER` = `openai` | `openai-compatible` | `azure-openai` | `auto` (auto is fine; Azure is used if Azure vars are set, else OpenAI-compatible if base URL+key are set, else OpenAI)
- `LLM_MODEL` overrides the model when using compatible or Azure providers; if absent, falls back to `OPENAI_MODEL`.

Examples

OpenAI:
```env
OPENAI_API_KEY=sk-...
OPENAI_MODEL=gpt-4o-mini
# optional override
# LLM_MODEL=gpt-4o
```

Azure OpenAI:
```env
LLM_PROVIDER=azure-openai
AZURE_OPENAI_ENDPOINT=https://<resource>.openai.azure.com
AZURE_OPENAI_API_KEY=your_key
AZURE_OPENAI_DEPLOYMENT=gpt-4o-mini
# optional
# AZURE_OPENAI_API_VERSION=2024-02-15-preview
```

Groq (OpenAI-compatible):
```env
LLM_PROVIDER=openai-compatible
LLM_BASE_URL=https://api.groq.com/openai/v1
LLM_API_KEY=groq_...
LLM_MODEL=llama-3.1-70b-versatile
```

OpenRouter (OpenAI-compatible):
```env
LLM_PROVIDER=openai-compatible
LLM_BASE_URL=https://openrouter.ai/api/v1
LLM_API_KEY=sk-or-...
LLM_MODEL=meta-llama/llama-3.1-70b-instruct
```

Local vLLM / LM Studio (OpenAI-compatible):
```env
LLM_PROVIDER=openai-compatible
LLM_BASE_URL=http://127.0.0.1:8000/v1
LLM_API_KEY=sk-local
LLM_MODEL=TheBloke/Llama-3-8B-Instruct-GGUF
```

Ollama (OpenAI-compatible chat endpoint):
```env
LLM_PROVIDER=openai-compatible
LLM_BASE_URL=http://127.0.0.1:11434/v1
LLM_API_KEY=sk-ollama
LLM_MODEL=llama3.1:8b-instruct
```

Notes:
- The AI endpoints request “rich” JSON for some tools. Models that better follow instructions yield best structured results. If structure is weak, the frontend gracefully falls back or you can toggle “Show raw JSON”.
- Temperature is set to 0.4 by default. If you need custom max tokens or temperature, we can add env flags (e.g., `LLM_TEMPERATURE`, `LLM_MAX_TOKENS`).
