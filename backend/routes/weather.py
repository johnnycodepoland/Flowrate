from backend.services.weather import get_weather
from fastapi import APIRouter, Query, Request
from backend.rate_limit import limiter

router = APIRouter()

@router.get("/weather")
@limiter.limit("30/minute")
async def get_actual_weather(request: Request, lat: float = Query(ge=-90, le=90), lon: float = Query(ge=-180, le=180)):
    weather = await get_weather(lat, lon)

    return weather
