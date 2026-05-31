from fastapi import FastAPI, Request, File, UploadFile
from fastapi.responses import HTMLResponse, JSONResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel
from typing import List
import math
import os
import json
import shutil
import uuid

app = FastAPI()
app.mount("/static", StaticFiles(directory="static"), name="static")

PROJECT_DIR = os.path.dirname(os.path.abspath(__file__))
os.makedirs(os.path.join(PROJECT_DIR, "static", "generated"), exist_ok=True)
os.makedirs(os.path.join(PROJECT_DIR, "static", "user_textures", "wall"), exist_ok=True)
os.makedirs(os.path.join(PROJECT_DIR, "static", "user_textures", "floor"), exist_ok=True)
os.makedirs(os.path.join(PROJECT_DIR, "static", "user_textures", "ceiling"), exist_ok=True)

# ---------- База товаров ----------
PRODUCTS_DB_PATH = os.path.join(PROJECT_DIR, "products_db.json")
PRODUCTS_DB = {}

def load_products_db():
    global PRODUCTS_DB
    if os.path.exists(PRODUCTS_DB_PATH):
        try:
            with open(PRODUCTS_DB_PATH, "r", encoding="utf-8") as f:
                PRODUCTS_DB = json.load(f)
            print(f"✅ База товаров загружена: {len(PRODUCTS_DB)} категорий")
        except Exception as e:
            print(f"❌ Ошибка загрузки базы: {e}")
            PRODUCTS_DB = {}
    else:
        print("⚠️ products_db.json не найден, используются демо-данные")

load_products_db()

DEMO_CATALOG = {
    "обои": [{"name": "Обои 'Классика'", "price": 1299, "rating": 4.5, "image": "https://via.placeholder.com/200x140?text=Обои", "url": "#"}],
    "краска для стен": [{"name": "Краска Dulux", "price": 850, "rating": 4.6, "image": "https://via.placeholder.com/200x140?text=Краска", "url": "#"}],
    "ламинат": [{"name": "Ламинат Classen", "price": 1250, "rating": 4.4, "image": "https://via.placeholder.com/200x140?text=Ламинат", "url": "#"}],
    "плитка": [{"name": "Плитка керамическая", "price": 680, "rating": 4.2, "image": "https://via.placeholder.com/200x140?text=Плитка", "url": "#"}],
    "кровать": [{"name": "Кровать 'Комфорт'", "price": 15000, "rating": 4.6, "image": "https://via.placeholder.com/200x140?text=Кровать", "url": "#"}],
    "диван": [{"name": "Диван прямой", "price": 22000, "rating": 4.7, "image": "https://via.placeholder.com/200x140?text=Диван", "url": "#"}],
    "стол": [{"name": "Стол обеденный", "price": 8500, "rating": 4.4, "image": "https://via.placeholder.com/200x140?text=Стол", "url": "#"}],
    "стул": [{"name": "Стул мягкий", "price": 3500, "rating": 4.5, "image": "https://via.placeholder.com/200x140?text=Стул", "url": "#"}],
}

def get_products(category: str, limit: int = 3) -> list:
    cat = category.lower()
    products = PRODUCTS_DB.get(cat, [])
    if not products:
        products = DEMO_CATALOG.get(cat, [])
    return products[:limit]

# ---------- Модели ----------
class WindowDoor(BaseModel):
    x: float
    y: float
    w: float
    h: float

class FurnitureItem(BaseModel):
    type: str
    x: float
    y: float
    w: float
    h: float
    height: float = 0.4
    rotation: int

class RoomData(BaseModel):
    room_type: str
    length: float
    width: float
    height: float
    windows: List[WindowDoor]
    doors: List[WindowDoor]
    furniture: List[FurnitureItem]
    wall_finish: str
    wall_color: str
    floor_type: str
    floor_color: str
    ceiling_type: str
    ceiling_color: str
    lighting: str
    wall_texture: str = ""
    floor_texture: str = ""
    ceiling_texture: str = ""

def calculate_estimate(data: RoomData):
    wall_area = 2 * (data.length + data.width) * data.height
    floor_area = data.length * data.width
    if data.wall_finish == "wallpaper":
        wallpaper_rolls = math.ceil(wall_area / 5.0)
        wall_cost = wallpaper_rolls * 1200
        paint_liters = 0
    else:
        paint_liters = round(wall_area * 0.1, 1)
        wall_cost = paint_liters * 800
        wallpaper_rolls = 0
    if data.floor_type == 'tile':
        tile_m2 = round(floor_area * 1.1, 1)
        floor_cost = tile_m2 * 600
        laminate_m2 = 0
    else:
        laminate_m2 = round(floor_area * 1.05, 1)
        floor_cost = laminate_m2 * 500
        tile_m2 = 0
    ceiling_cost = floor_area * 300 if data.ceiling_type == 'stretch' else floor_area * 150
    lighting_cost = 5000 if data.lighting == 'chandelier' else 3000
    material_cost = wall_cost + floor_cost + ceiling_cost + lighting_cost
    furniture_cost = len(data.furniture) * 5000
    total = material_cost + furniture_cost
    return {
        "wallpaper_rolls": wallpaper_rolls,
        "paint_liters": paint_liters,
        "tile_m2": tile_m2,
        "laminate_m2": laminate_m2,
        "ceiling_cost": ceiling_cost,
        "lighting_cost": lighting_cost,
        "material_cost": material_cost,
        "furniture_cost": furniture_cost,
        "total_cost": total
    }

@app.get("/", response_class=HTMLResponse)
async def index():
    with open(os.path.join(PROJECT_DIR, "templates", "index.html"), "r", encoding="utf-8") as f:
        return HTMLResponse(content=f.read())

@app.post("/calculate")
async def calculate(data: RoomData):
    print("\n" + "="*50)
    print("📥 ПОСТУПИЛ ЗАПРОС")
    print(f"   Комната: {data.length}x{data.width}x{data.height}")
    print(f"   Стены: {data.wall_finish}, цвет {data.wall_color}")
    print(f"   Пол: {data.floor_type}, цвет {data.floor_color}")
    print(f"   Потолок: {data.ceiling_type}, цвет {data.ceiling_color}")
    print(f"   Мебели: {len(data.furniture)} шт.")
    print("="*50)

    estimate = calculate_estimate(data)
    products = {}
    if data.wall_finish == "wallpaper":
        products["wallpaper"] = get_products("обои", 3)
    else:
        products["paint"] = get_products("краска для стен", 3)
    if data.floor_type == 'tile':
        products["floor"] = get_products("плитка", 3)
    else:
        products["floor"] = get_products("ламинат", 3)

    furniture_types = set()
    for f in data.furniture:
        if f.type == "bed": furniture_types.add("кровать")
        elif f.type == "sofa": furniture_types.add("диван")
        elif f.type == "table": furniture_types.add("стол")
        elif f.type == "chair": furniture_types.add("стул")
    furniture_items = []
    for q in furniture_types:
        furniture_items.extend(get_products(q, 2))
    products["furniture"] = furniture_items

    room3d = {
        "length": data.length,
        "width": data.width,
        "height": data.height,
        "wallColor": data.wall_color,
        "floorColor": data.floor_color,
        "ceilingColor": data.ceiling_color,
        "floorType": data.floor_type,
        "wallFinish": data.wall_finish,
        "ceilingType": data.ceiling_type,
        "wallTexture": data.wall_texture,
        "floorTexture": data.floor_texture,
        "ceilingTexture": data.ceiling_texture,
        "furniture": [
            {
                "type": f.type,
                "x": f.x,
                "z": f.y,
                "w": f.w,
                "h": f.h,
                "height": f.height,
                "rotation": f.rotation
            } for f in data.furniture
        ]
    }

    return {"estimate": estimate, "products": products, "room3d": room3d}

# ---------- Загрузка пользовательских текстур ----------
@app.post("/upload_texture")
async def upload_texture(file: UploadFile = File(...), category: str = "wall"):
    if not file.content_type.startswith('image/'):
        return JSONResponse(status_code=400, content={"error": "Можно загружать только изображения"})
    if file.size > 5 * 1024 * 1024:
        return JSONResponse(status_code=400, content={"error": "Файл слишком большой (макс 5 МБ)"})
    ext = os.path.splitext(file.filename)[1]
    new_name = f"{uuid.uuid4().hex}{ext}"
    user_dir = os.path.join(PROJECT_DIR, "static", "user_textures", category)
    os.makedirs(user_dir, exist_ok=True)
    filepath = os.path.join(user_dir, new_name)
    try:
        with open(filepath, "wb") as f:
            shutil.copyfileobj(file.file, f)
        return JSONResponse(content={"url": f"/static/user_textures/{category}/{new_name}"})
    except Exception as e:
        return JSONResponse(status_code=500, content={"error": str(e)})

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)