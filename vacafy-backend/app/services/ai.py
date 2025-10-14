from __future__ import annotations

import os
from datetime import datetime, timedelta
from typing import Any, Dict, List, Optional

import httpx

from app.services import amadeus
from app.database import trips_collection, reviews_collection
from bson import ObjectId


def _clean_env(val: Optional[str]) -> Optional[str]:
    if val is None:
        return None
    v = val.strip()
    if (v.startswith("\"") and v.endswith("\"")) or (v.startswith("'") and v.endswith("'")):
        v = v[1:-1]
    return v.strip()


OPENAI_API_KEY = _clean_env(os.getenv("OPENAI_API_KEY"))
OPENAI_MODEL = os.getenv("OPENAI_MODEL", "gpt-4o-mini")

# Generic LLM configuration: supports OpenAI, OpenAI-compatible (Groq, OpenRouter, local vLLM/Ollama), and Azure OpenAI.
LLM_PROVIDER = (os.getenv("LLM_PROVIDER") or "").lower().strip()  # "openai" | "openai-compatible" | "azure-openai" | "auto"
LLM_BASE_URL = _clean_env(os.getenv("LLM_BASE_URL"))  # For OpenAI-compatible endpoints e.g., https://api.groq.com/openai/v1
LLM_API_KEY = _clean_env(os.getenv("LLM_API_KEY"))  # Generic key when using LLM_BASE_URL
LLM_MODEL = os.getenv("LLM_MODEL", OPENAI_MODEL)  # Default to OPENAI_MODEL

# Azure OpenAI
AZURE_OPENAI_ENDPOINT = _clean_env(os.getenv("AZURE_OPENAI_ENDPOINT"))  # e.g., https://<resource>.openai.azure.com
AZURE_OPENAI_API_KEY = _clean_env(os.getenv("AZURE_OPENAI_API_KEY"))
AZURE_OPENAI_DEPLOYMENT = _clean_env(os.getenv("AZURE_OPENAI_DEPLOYMENT"))  # deployment name, not a model id
AZURE_OPENAI_API_VERSION = os.getenv("AZURE_OPENAI_API_VERSION", "2024-02-15-preview")
DEBUG_LLM = (os.getenv("DEBUG_LLM") or "0").strip() in ("1", "true", "yes", "on")

# Keep last LLM error for diagnostics
LAST_LLM_ERROR: Optional[str] = None


async def _llm_chat(system_prompt: str, user_prompt: str) -> Optional[str]:
    """Call the configured LLM provider and return assistant content, or None on failure.

    Selection order:
    - If LLM_PROVIDER == 'azure-openai' or Azure env provided: use Azure OpenAI.
    - Else if LLM_BASE_URL and LLM_API_KEY: treat as OpenAI-compatible /chat/completions.
    - Else if OPENAI_API_KEY: use OpenAI /chat/completions.
    - Else: None.
    """
    global LAST_LLM_ERROR
    LAST_LLM_ERROR = None
    headers = {"Content-Type": "application/json"}
    payload = {
        "model": LLM_MODEL,
        "messages": [
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": user_prompt},
        ],
        "temperature": 0.4,
        # Ensure providers that require explicit token limits (e.g., Groq) accept the request
        "max_tokens": 800,
    }

    # Azure OpenAI
    if (LLM_PROVIDER == "azure-openai") or (AZURE_OPENAI_ENDPOINT and AZURE_OPENAI_API_KEY and AZURE_OPENAI_DEPLOYMENT):
        if not (AZURE_OPENAI_ENDPOINT and AZURE_OPENAI_API_KEY and AZURE_OPENAI_DEPLOYMENT):
            return None
        try:
            if DEBUG_LLM:
                print("[LLM] Using Azure OpenAI", AZURE_OPENAI_ENDPOINT, AZURE_OPENAI_DEPLOYMENT)
            url = f"{AZURE_OPENAI_ENDPOINT}/openai/deployments/{AZURE_OPENAI_DEPLOYMENT}/chat/completions?api-version={AZURE_OPENAI_API_VERSION}"
            async with httpx.AsyncClient(timeout=30) as client:
                resp = await client.post(
                    url,
                    headers={
                        "api-key": AZURE_OPENAI_API_KEY,
                        **headers,
                    },
                    json={
                        **payload,
                        # Azure uses deployment to determine the model; still includes messages/temperature
                        # Remove explicit model field for safety with some API versions
                        **({k: v for k, v in payload.items() if k != "model"}),
                    },
                )
                if resp.status_code >= 400:
                    try:
                        err_body = resp.text
                    except Exception:
                        err_body = f"HTTP {resp.status_code}"
                    if DEBUG_LLM:
                        print("[LLM] Azure OpenAI HTTP error:", err_body)
                    LAST_LLM_ERROR = f"azure-openai: {err_body}"
                    return None
                data = resp.json()
                return data.get("choices", [{}])[0].get("message", {}).get("content")
        except Exception as e:
            if DEBUG_LLM:
                print("[LLM] Azure OpenAI error:", repr(e))
            LAST_LLM_ERROR = f"azure-openai: {repr(e)}"
            return None

    # OpenAI-compatible (Groq, OpenRouter, local vLLM/Ollama)
    if LLM_BASE_URL and LLM_API_KEY:
        try:
            base = LLM_BASE_URL.rstrip("/")
            url = f"{base}/chat/completions"
            if DEBUG_LLM:
                print("[LLM] Using OpenAI-compatible:", url, "model=", LLM_MODEL)
            async with httpx.AsyncClient(timeout=30) as client:
                resp = await client.post(
                    url,
                    headers={
                        "Authorization": f"Bearer {LLM_API_KEY}",
                        **headers,
                    },
                    json=payload,
                )
                if resp.status_code >= 400:
                    try:
                        err_body = resp.text
                    except Exception:
                        err_body = f"HTTP {resp.status_code}"
                    if DEBUG_LLM:
                        print("[LLM] OpenAI-compatible HTTP error:", err_body)
                    LAST_LLM_ERROR = f"openai-compatible: {err_body}"
                    return None
                data = resp.json()
                return data.get("choices", [{}])[0].get("message", {}).get("content")
        except Exception as e:
            if DEBUG_LLM:
                print("[LLM] OpenAI-compatible error:", repr(e))
            LAST_LLM_ERROR = f"openai-compatible: {repr(e)}"
            return None

    # OpenAI default
    if OPENAI_API_KEY:
        try:
            if DEBUG_LLM:
                print("[LLM] Using OpenAI default, model=", LLM_MODEL)
            async with httpx.AsyncClient(timeout=30) as client:
                resp = await client.post(
                    "https://api.openai.com/v1/chat/completions",
                    headers={
                        "Authorization": f"Bearer {OPENAI_API_KEY}",
                        **headers,
                    },
                    json=payload,
                )
                if resp.status_code >= 400:
                    try:
                        err_body = resp.text
                    except Exception:
                        err_body = f"HTTP {resp.status_code}"
                    if DEBUG_LLM:
                        print("[LLM] OpenAI HTTP error:", err_body)
                    LAST_LLM_ERROR = f"openai: {err_body}"
                    return None
                data = resp.json()
                return data.get("choices", [{}])[0].get("message", {}).get("content")
        except Exception as e:
            if DEBUG_LLM:
                print("[LLM] OpenAI error:", repr(e))
            LAST_LLM_ERROR = f"openai: {repr(e)}"
            return None

    return None


def get_llm_config_summary() -> Dict[str, Any]:
    """Return a summary of the current LLM configuration and selection order."""
    # Determine selected provider based on same logic as _llm_chat
    selected = "none"
    reason = ""
    if (LLM_PROVIDER == "azure-openai") or (AZURE_OPENAI_ENDPOINT and AZURE_OPENAI_API_KEY and AZURE_OPENAI_DEPLOYMENT):
        if AZURE_OPENAI_ENDPOINT and AZURE_OPENAI_API_KEY and AZURE_OPENAI_DEPLOYMENT:
            selected = "azure-openai"
            reason = "Azure env present or provider forced"
        else:
            selected = "none"
            reason = "Azure forced but incomplete env"
    elif LLM_BASE_URL and LLM_API_KEY:
        selected = "openai-compatible"
        reason = "Base URL + API key present"
    elif OPENAI_API_KEY:
        selected = "openai"
        reason = "OpenAI API key present"
    else:
        selected = "none"
        reason = "No credentials"

    return {
        "provider_config": {
            "LLM_PROVIDER": LLM_PROVIDER or None,
            "LLM_BASE_URL": LLM_BASE_URL or None,
            "LLM_MODEL": LLM_MODEL or None,
            "OPENAI_MODEL": OPENAI_MODEL or None,
            "AZURE_OPENAI_ENDPOINT": AZURE_OPENAI_ENDPOINT or None,
            "AZURE_OPENAI_DEPLOYMENT": AZURE_OPENAI_DEPLOYMENT or None,
        },
        "has_keys": {
            "LLM_API_KEY": bool(LLM_API_KEY),
            "OPENAI_API_KEY": bool(OPENAI_API_KEY),
            "AZURE_OPENAI_API_KEY": bool(AZURE_OPENAI_API_KEY),
        },
        "selection": {
            "selected": selected,
            "reason": reason,
        },
        "debug": bool(DEBUG_LLM),
        "last_error": LAST_LLM_ERROR,
    }


async def list_provider_models() -> Dict[str, Any]:
    """Return models reported by the configured provider, if supported.

    For OpenAI-compatible (Groq/OpenRouter/etc): GET {base}/models
    For OpenAI: GET https://api.openai.com/v1/models
    For Azure: not directly supported via standard endpoint; return deployment as the only model.
    """
    # Azure: return deployment name if set
    if (LLM_PROVIDER == "azure-openai") or (AZURE_OPENAI_ENDPOINT and AZURE_OPENAI_API_KEY and AZURE_OPENAI_DEPLOYMENT):
        return {
            "provider": "azure-openai",
            "models": [AZURE_OPENAI_DEPLOYMENT] if AZURE_OPENAI_DEPLOYMENT else [],
        }

    # OpenAI-compatible
    if LLM_BASE_URL and LLM_API_KEY:
        base = LLM_BASE_URL.rstrip("/")
        url = f"{base}/models"
        try:
            async with httpx.AsyncClient(timeout=20) as client:
                resp = await client.get(url, headers={"Authorization": f"Bearer {LLM_API_KEY}"})
                resp.raise_for_status()
                data = resp.json()
                items = data.get("data") or data.get("models") or []
                names = []
                for it in items:
                    name = it.get("id") or it.get("name") or it.get("model")
                    if name:
                        names.append(name)
                return {"provider": "openai-compatible", "models": names}
        except Exception as e:
            if DEBUG_LLM:
                print("[LLM] list models error:", repr(e))
            return {"provider": "openai-compatible", "error": str(e)}

    # OpenAI default
    if OPENAI_API_KEY:
        try:
            async with httpx.AsyncClient(timeout=20) as client:
                resp = await client.get(
                    "https://api.openai.com/v1/models",
                    headers={"Authorization": f"Bearer {OPENAI_API_KEY}"},
                )
                resp.raise_for_status()
                data = resp.json()
                items = data.get("data") or []
                names = [it.get("id") for it in items if it.get("id")]
                return {"provider": "openai", "models": names}
        except Exception as e:
            if DEBUG_LLM:
                print("[LLM] list models error:", repr(e))
            return {"provider": "openai", "error": str(e)}

    return {"provider": "none", "models": []}


def _daterange_days(start: str, end: str) -> List[str]:
    try:
        s = datetime.fromisoformat(start)
        e = datetime.fromisoformat(end)
    except Exception:
        # Fallback: treat as single day
        return [start]
    if e < s:
        s, e = e, s
    days: List[str] = []
    cur = s
    while cur <= e:
        days.append(cur.strftime("%Y-%m-%d"))
        cur += timedelta(days=1)
    return days


async def generate_itinerary(destination: str, start_date: str, end_date: str, preferences: Optional[List[str]] = None, budget: Optional[str] = None, rich: bool = False) -> Dict[str, Any]:
    preferences = preferences or []
    sys = "You are a helpful travel planner. Create pragmatic, time-aware daily itineraries for travelers. If user asks for rich JSON, output only valid minified JSON without commentary."
    if rich:
        user = (
            f"Destination: {destination}\n"
            f"Dates: {start_date} to {end_date}\n"
            f"Preferences: {', '.join(preferences) if preferences else 'none'}\n"
            f"Budget: {budget or 'flexible'}\n"
            "Return STRICT JSON with keys: destination,startDate,endDate,days:[{day,date,parts:[{timeSlot,activity,reason,estimatedCostTier (free|$, $$, $$$), tags[]}], summary:{highlights,localFoodTip,logisticsTip}}]. No markdown, no extra text."
        )
    else:
        user = (
            f"Destination: {destination}\n"
            f"Dates: {start_date} to {end_date}\n"
            f"Preferences: {', '.join(preferences) if preferences else 'none'}\n"
            f"Budget: {budget or 'flexible'}\n"
            "Return a concise plan with 2-4 items per day and short reasons."
        )
    llm = await _llm_chat(sys, user)
    if llm:
        if rich:
            import json as _json
            try:
                parsed = _json.loads(llm)
                return {"mode": "rich", **parsed}
            except Exception:
                # Wrap raw text if JSON parse fails
                return {"mode": "rich", "raw": llm}
        return {"destination": destination, "startDate": start_date, "endDate": end_date, "itinerary": llm, "mode": "plain"}

    # Fallback template itinerary
    days = _daterange_days(start_date, end_date)
    items: List[Dict[str, Any]] = []
    for i, d in enumerate(days, 1):
        items.append({
            "day": i,
            "date": d,
            "plan": [
                f"Morning: Explore a landmark in {destination}.",
                f"Afternoon: Try a local food spot{' (budget-friendly)' if (budget and budget.lower()=='budget') else ''}.",
                f"Evening: Walk a popular neighborhood."
            ]
        })
    return {"destination": destination, "startDate": start_date, "endDate": end_date, "days": items, "mode": "fallback"}


async def summarize_trip_reviews(trip_id: str, rich: bool = False) -> Dict[str, Any]:
    # Fetch reviews for the trip
    try:
        cursor = reviews_collection.find({"tripId": ObjectId(trip_id)})
        reviews = [r async for r in cursor]
    except Exception:
        reviews = []
    texts = [str(r.get("comment") or r.get("text") or "") for r in reviews]
    ratings = [int(r.get("rating") or 0) for r in reviews]
    joined = "\n".join(texts)[:5000]

    if joined.strip():
        sys = "You are an assistant that summarizes user reviews for travel experiences into pros and cons. If rich mode requested, output JSON only."
        if rich:
            user = (
                "Return STRICT JSON with keys: pros[], cons[], toneSummary, improvementIdeas[], highlightQuote. Reviews: \n" + joined[:6000]
            )
        else:
            user = f"Reviews (rating: 1-5) for a trip:\n{joined}\n\nSummarize pros and cons in bullet points."
        llm = await _llm_chat(sys, user)
        if llm:
            if rich:
                import json as _json
                try:
                    parsed = _json.loads(llm)
                    base = {"mode": "rich", "count": len(texts)}
                    base.update(parsed)
                    return base
                except Exception:
                    return {"mode": "rich", "raw": llm, "count": len(texts)}
            return {"summary": llm, "count": len(texts), "mode": "plain"}

    # Fallback summarization
    pros = []
    cons = []
    for t, r in zip(texts, ratings):
        if r >= 4:
            pros.append(t[:140])
        elif r <= 2:
            cons.append(t[:140])
    if not pros and not cons and texts:
        pros = [texts[0][:200]]
    if rich:
        # Heuristic sentiment & keywords
        pos = sum(1 for r in ratings if r >= 4)
        neg = sum(1 for r in ratings if r <= 2)
        neu = len(ratings) - pos - neg
        # Simple keyword freq
        from collections import Counter
        tokens = []
        for t in texts:
            for w in t.lower().split():
                if len(w) > 3 and w.isalpha():
                    tokens.append(w)
        freq = Counter(tokens)
        keywords = [w for w, c in freq.most_common(10)]
        return {
            "mode": "fallback",
            "count": len(texts),
            "pros": pros[:5],
            "cons": cons[:5],
            "sentiment": {"positive": pos, "negative": neg, "neutral": neu},
            "keywords": keywords,
        }
    return {"summary": {"pros": pros[:5], "cons": cons[:5]}, "count": len(texts), "mode": "fallback"}


async def recommend_trips_for_user(username: str, limit: int = 10, min_reviews: int = 1) -> List[Dict[str, Any]]:
    # Simple content-based: overlap on destination/activities + rating weight
    user_trips = []
    try:
        cursor = trips_collection.find({"createdBy": username})
        user_trips = [t async for t in cursor]
    except Exception:
        user_trips = []

    user_dest = {str(t.get("destination", "")).lower() for t in user_trips}
    user_acts = set()
    for t in user_trips:
        for a in (t.get("activities") or []):
            user_acts.add(str(a).lower())

    # Aggregate trips with ratings
    pipeline = [
        {
            "$lookup": {
                "from": "reviews",
                "localField": "_id",
                "foreignField": "tripId",
                "as": "reviews",
            }
        },
        {"$addFields": {
            "reviewCount": {"$size": "$reviews"},
            "avgRating": {
                "$cond": [
                    {"$gt": [{"$size": "$reviews"}, 0]},
                    {"$avg": "$reviews.rating"},
                    None,
                ]
            }
        }},
        {"$match": {"reviewCount": {"$gte": min_reviews}}},
    ]
    cursor = trips_collection.aggregate(pipeline)
    candidates = [c async for c in cursor]

    scored: List[Dict[str, Any]] = []
    for c in candidates:
        dest = str(c.get("destination", "")).lower()
        acts = {str(a).lower() for a in (c.get("activities") or [])}
        sim = 0.0
        if user_dest:
            sim += 1.0 if dest in user_dest else 0.0
        if user_acts:
            overlap = len(user_acts & acts)
            sim += 0.3 * overlap
        avg = float(c.get("avgRating") or 0)
        count = int(c.get("reviewCount") or 0)
        score = sim + (avg * 0.2) + (min(count, 20) * 0.02)
        c["_score"] = score
        scored.append(c)
    scored.sort(key=lambda x: x.get("_score", 0), reverse=True)

    # Shape output similar to trip_out_helper + extras
    out: List[Dict[str, Any]] = []
    for doc in scored[:limit]:
        item = {
            "id": str(doc.get("_id")),
            "destination": doc.get("destination"),
            "startDate": doc.get("startDate").strftime("%Y-%m-%d") if doc.get("startDate") else None,
            "endDate": doc.get("endDate").strftime("%Y-%m-%d") if doc.get("endDate") else None,
            "activities": doc.get("activities"),
            "createdBy": doc.get("createdBy"),
            "avgRating": round(float(doc.get("avgRating") or 0), 2) if doc.get("avgRating") is not None else None,
            "reviewCount": int(doc.get("reviewCount") or 0),
            "score": float(doc.get("_score", 0)),
        }
        out.append(item)
    return out


async def destination_guide(city: str, rich: bool = False) -> Dict[str, Any]:
    city_up = city.upper()
    sys = "You are a concise destination guide writer for travelers. Output structured JSON when requested."
    if rich:
        user = (
            f"City: {city_up}\n"
            "Return STRICT minified JSON with keys: city,overview,whenToVisit:[{season,pros,cons}],topAreas:[{name,why}],mustDo:[{title,reason,idealTime}],foods:[{name,desc}],transport:[{mode,tip}],safety:[{tip}],budgetBreakdown:{low,mid,high}. No markdown."  # noqa: E501
        )
    else:
        user = f"Create a short destination guide for {city_up} with: best_time, top_neighborhoods, local_tips, must_try_foods, getting_around. Keep each to 2-3 bullets."
    llm = await _llm_chat(sys, user)
    if llm:
        if rich:
            import json as _json
            try:
                parsed = _json.loads(llm)
                return {"mode": "rich", **parsed}
            except Exception:
                return {"mode": "rich", "raw": llm, "city": city_up}
        return {"city": city_up, "guide": llm, "mode": "plain"}
    # Fallback generic guide
    if rich:
        return {
            "mode": "fallback",
            "city": city_up,
            "overview": f"A popular destination: {city_up}.",
            "whenToVisit": [
                {"season": "Spring", "pros": ["Mild weather"], "cons": ["Variable rain"]},
                {"season": "Fall", "pros": ["Fewer crowds"], "cons": ["Shorter days"]},
            ],
            "topAreas": [
                {"name": "Historic Center", "why": "Landmarks & walkability"},
                {"name": "Riverside", "why": "Views & dining"},
            ],
            "mustDo": [
                {"title": "Iconic landmark tour", "reason": "Essential intro", "idealTime": "Morning"},
                {"title": "Food market", "reason": "Local flavors", "idealTime": "Midday"},
            ],
            "foods": [
                {"name": "Street snack", "desc": "Local quick bite"},
                {"name": "Regional specialty", "desc": "Signature dish"},
            ],
            "transport": [
                {"mode": "Metro", "tip": "Reloadable pass saves money"},
                {"mode": "Rideshare", "tip": "Late nights convenience"},
            ],
            "safety": [{"tip": "Stay aware in crowded tourist zones"}],
            "budgetBreakdown": {"low": "$", "mid": "$$", "high": "$$$"},
        }
    return {
        "city": city_up,
        "guide": {
            "best_time": ["Spring and fall for mild weather", "Avoid peak holidays for crowds"],
            "top_neighborhoods": ["Historic center", "Riverside district"],
            "local_tips": ["Buy transit passes", "Book major attractions in advance"],
            "must_try_foods": ["Local street snacks", "Regional specialty dishes"],
            "getting_around": ["Metro or buses", "Rideshare for late nights"],
        },
        "mode": "fallback",
    }


def _tokenize(s: str) -> set[str]:
    return set([t for t in ''.join([c.lower() if c.isalnum() else ' ' for c in s]).split() if t])


async def similar_attractions(
    city_code: str,
    seed_name: str,
    limit: int = 10,
    *,
    latitude: Optional[float] = None,
    longitude: Optional[float] = None,
    radius: Optional[int] = None,
    page_size: Optional[int] = None,
) -> Dict[str, Any]:
    # If coordinates are missing, try to resolve them from city code for better provider results
    lat = latitude
    lon = longitude
    if lat is None or lon is None:
        try:
            matches = await amadeus.resolve_city_codes(city_code)
            city_up = city_code.upper()
            # Prefer exact IATA code match; otherwise take the first with coords
            exact = next((m for m in matches if (m.get("code") or "").upper() == city_up), None)
            pick = exact or next((m for m in matches if m.get("latitude") is not None and m.get("longitude") is not None), None)
            if pick is not None:
                if lat is None:
                    lat = pick.get("latitude") or (pick.get("geoCode") or {}).get("latitude")
                if lon is None:
                    lon = pick.get("longitude") or (pick.get("geoCode") or {}).get("longitude")
        except Exception:
            # Continue without coords if resolver fails
            pass

    # Forward coordinates (resolved or provided) and paging hints if available
    data = await amadeus.search_attractions(
        city_code,
        latitude=lat,
        longitude=lon,
        radius=radius,
        page_size=page_size,
    )
    items = data.get("data") or data.get("attractions") or []
    seed_tokens = _tokenize(seed_name)
    seed_norm = (seed_name or "").strip().casefold()
    scored: List[Dict[str, Any]] = []
    for a in items:
        name = a.get("name") or a.get("title") or ""
        desc = a.get("shortDescription") or a.get("description") or ""
        if not name:
            continue
        # Skip exact match to seed when names are identical (case-insensitive)
        if name.strip().casefold() == seed_norm:
            continue
        tokens = _tokenize(name + " " + desc)
        if not tokens:
            continue
        inter = len(tokens & seed_tokens)
        union = len(tokens | seed_tokens)
        jacc = inter / union if union else 0
        scored.append({"item": a, "score": jacc})
    scored.sort(key=lambda x: x["score"], reverse=True)
    top = [s["item"] for s in scored[:limit]]
    return {"similar": top, "count": len(top)}
