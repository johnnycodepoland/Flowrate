import fastapi
from slowapi import _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded
from backend.routes.trainings import router
from backend.routes.weather import router as weather_router
from backend.routes.personal_bests import router as personal_bests_router
from backend.routes.auth import router as auth_router
from backend.rate_limit import limiter

app = fastapi.FastAPI()

app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

app.include_router(router)
app.include_router(weather_router)
app.include_router(personal_bests_router)
app.include_router(auth_router)