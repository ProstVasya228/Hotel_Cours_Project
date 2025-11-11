from fastapi import APIRouter, HTTPException
from sqlalchemy import select, func, and_, or_
from app.database import async_session
from app.hotels.model import Hotels
from app.rooms.model import Rooms
from app.bookings.model import Bookings
from app.bookings.dao import BookingDAO
from datetime import date

router = APIRouter(prefix="/hotels", tags=["Отели"])


@router.get("/search")
async def search_hotels(city: str, date_from: date, date_to: date):
    async with async_session() as session:
        # Поиск отелей по городу
        if city:
            query = select(Hotels).where(Hotels.city.ilike(f"%{city}%"))
        else:
            query = select(Hotels)

        result = await session.execute(query)
        hotels = result.scalars().all()

        hotels_with_rooms = []
        for hotel in hotels:
            # Получаем все номера отеля
            rooms_query = select(Rooms).where(Rooms.hotel_id == hotel.id)
            rooms_result = await session.execute(rooms_query)
            rooms = rooms_result.scalars().all()

            available_rooms = []
            for room in rooms:
                rooms_left = await BookingDAO.rooms_left(
                    room.id, date_from, date_to
                )
                if rooms_left > 0:
                    available_rooms.append({
                        "id": room.id,
                        "room_type": room.room_type,
                        "price": room.price,
                        "capacity": room.capacity,
                        "available": rooms_left
                    })

            hotels_with_rooms.append({
                "id": hotel.id,
                "name": hotel.name,
                "city": hotel.city,
                "address": hotel.address,
                "stars": hotel.stars,
                "description": hotel.description,
                "available_rooms": available_rooms
            })

        return hotels_with_rooms


@router.get("/{hotel_id}")
async def get_hotel_details(hotel_id: int):
    async with async_session() as session:
        query = select(Hotels).where(Hotels.id == hotel_id)
        result = await session.execute(query)
        hotel = result.scalar_one_or_none()

        if not hotel:
            raise HTTPException(404, "Отель не найден")

        # Получаем номера отеля
        rooms_query = select(Rooms).where(Rooms.hotel_id == hotel_id)
        rooms_result = await session.execute(rooms_query)
        rooms = rooms_result.scalars().all()

        return {
            **hotel.__dict__,
            "rooms": [
                {
                    "id": room.id,
                    "room_type": room.room_type,
                    "price": room.price,
                    "capacity": room.capacity,
                    "quantity": room.quantity,
                    "is_available": room.is_available
                }
                for room in rooms
            ]
        }