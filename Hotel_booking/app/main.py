from fastapi import FastAPI, Request
from fastapi.templating import Jinja2Templates
from fastapi.responses import HTMLResponse
from fastapi.staticfiles import StaticFiles
from datetime import datetime
import time

app = FastAPI(title="Hotel Booking API", version="1.0.0")

# Настройка Jinja2 шаблонов
templates = Jinja2Templates(directory="templates")

# Подключение статических файлов
app.mount("/static", StaticFiles(directory="templates/static"), name="static")

# Функция для версионирования статических файлов
def get_static_version():
    return str(int(time.time()))

# ===== ПОДКЛЮЧЕНИЕ РОУТЕРОВ =====

try:
    from app.users.router import router as users_router
    app.include_router(users_router)
    print("✅ Users router подключен")
except ImportError as e:
    print(f"❌ Ошибка подключения users router: {e}")

try:
    from app.bookings.router import router as bookings_router
    app.include_router(bookings_router)
    print("✅ Bookings router подключен")
except ImportError as e:
    print(f"❌ Ошибка подключения bookings router: {e}")

try:
    from app.hotels.router import router as hotels_router
    app.include_router(hotels_router)
    print("✅ Hotels router подключен")
except ImportError as e:
    print(f"⚠️ Hotels router не подключен: {e}")

try:
    from app.reviews.router import router as reviews_router
    app.include_router(reviews_router)
    print("✅ Reviews router подключен")
except ImportError as e:
    print(f"⚠️ Reviews router не подключен: {e}")

# ===== HTML СТРАНИЦЫ =====

@app.get("/", response_class=HTMLResponse)
async def read_root(request: Request):
    return templates.TemplateResponse("index.html", {
        "request": request,
        "current_time": datetime.now().strftime("%H:%M %d/%m/%Y"),
        "version": get_static_version()
    })

@app.get("/register", response_class=HTMLResponse)
async def register_page(request: Request):
    return templates.TemplateResponse("register.html", {
        "request": request,
        "current_time": datetime.now().strftime("%H:%M %d/%m/%Y"),
        "version": get_static_version()
    })

@app.get("/login", response_class=HTMLResponse)
async def login_page(request: Request):
    return templates.TemplateResponse("login.html", {
        "request": request,
        "current_time": datetime.now().strftime("%H:%M %d/%m/%Y"),
        "version": get_static_version()
    })

@app.get("/profile", response_class=HTMLResponse)
async def profile_page(request: Request):
    return templates.TemplateResponse("profile.html", {
        "request": request,
        "current_time": datetime.now().strftime("%H:%M %d/%m/%Y"),
        "version": get_static_version()
    })

@app.get("/bookings", response_class=HTMLResponse)
async def bookings_page(request: Request):
    return templates.TemplateResponse("bookings.html", {
        "request": request,
        "current_time": datetime.now().strftime("%H:%M %d/%m/%Y"),
        "version": get_static_version()
    })

@app.get("/hotel", response_class=HTMLResponse)
async def hotel_details_page(request: Request):
    return templates.TemplateResponse("hotel_details.html", {
        "request": request,
        "current_time": datetime.now().strftime("%H:%M %d/%m/%Y"),
        "version": get_static_version()
    })

# ===== API ЭНДПОИНТЫ =====

@app.get("/api/health")
async def health_check():
    return {"status": "ok", "timestamp": datetime.now().isoformat()}

@app.get("/api")
async def api_root():
    return {"message": "Hotel Booking API", "version": "1.0.0"}

# ===== ДЕБАГ ЭНДПОИНТЫ =====

@app.get("/debug/routes")
async def debug_routes():
    """Показать все зарегистрированные routes"""
    routes = []
    for route in app.routes:
        route_info = {
            "path": getattr(route, "path", None),
            "name": getattr(route, "name", None),
            "methods": getattr(route, "methods", None)
        }
        routes.append(route_info)
    return {"routes": routes}

if __name__ == "__main__":
    import uvicorn
    print("🚀 Запуск Hotel Booking API...")
    uvicorn.run(app, host="0.0.0.0", port=8000, reload=True)