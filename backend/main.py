from fastapi import FastAPI, HTTPException

app = FastAPI()

menu = [
    {
        "id": 1,
        "name": "Пепперони",
        "price": 690,
        "category": "pizza",
        "available": True
    },
    {
        "id": 2,
        "name": "Филадельфия",
        "price": 750,
        "category": "rolls",
        "available": False
    },
    {
        "id": 3,
        "name": "Филадельфия",
        "price": 650,
        "category": "rolls",
        "available": False
    },
    {
        "id": 4,
        "name": "Филадельфия",
        "price": 550,
        "category": "rolls",
        "available": True
    },
    {
        "id": 5,
        "name": "Филадельфия",
        "price": 740,
        "category": "rolls",
        "available": True
    }
]

@app.get("/api/health")
def healthcheck():
    return {"status": "OK"}

@app.get("/api/restaurant")
def get_restaurants():
    return {
        "name": "ЖАР & РИС",    
        "city": "Москва",
        "is_open": True,
        "delivery_price": 190,
        "free_delivery_from": 1500
    }

@app.get("/api/categories")
def get_categories():
    return [
        "Пицца",
        "Роллы",
        "Напитки",
        "Закуски"
    ]

@app.get("/api/menu")
def get_menu(
        category: str | None = None,
        available: bool | None = None,  
        min_price: int | None = None,
        max_price: int | None = None
    ):
    if min_price is not None and min_price < 0:
        raise HTTPException(400, "Min_price is negative.")
    if max_price is not None and max_price < 0:
        raise HTTPException(400, "Max_price is negative.")
    if min_price is not None and max_price is not None and min_price > max_price:
        raise HTTPException(400, "Min_price bigger than max_price.")

    
    menu_changed = menu
    if available is not None:
        menu_changed = [
            item for item in menu_changed
            if item["available"] == available
        ]
    if min_price is not None:
        menu_changed = [item for item in menu_changed if item["price"] >= min_price]
    
    if max_price is not None:
        menu_changed = [item for item in menu_changed if item["price"] <= max_price]

    if category:
        return [item for item in menu_changed if item["category"] == category] 

    return menu_changed


@app.get("/api/menu/count")
def get_count_menu():
    count_available = 0
    for position in menu:
        if position["available"]:
            count_available += 1

    total = len(menu)
    count_unavailable = total - count_available

    return {
        "total": total,
        "available": count_available,
        "unavailable": count_unavailable
    }

@app.get("/api/menu/{count_item}")
def get_menu_for_id(count_item: int):
    if count_item < 1:
        raise HTTPException(400, "Id must be positive.")

    for item in menu:
        if item["id"] == count_item:
            return item

    raise HTTPException(404, "Item not found.")