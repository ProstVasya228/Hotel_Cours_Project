from app.bookings.model import Bookings
from app.dao.base import BaseDao
from datetime import date
from sqlalchemy import select, func, and_, or_
from app.rooms.model import Rooms
from app.database import async_session


class BookingDAO(BaseDao):
    model = Bookings

    @classmethod
    async def rooms_left(cls, room_id: int, date_from: date, date_to: date):
        async with async_session() as session:
            # Получаем количество номеров этого типа
            room_query = select(Rooms.quantity).where(Rooms.id == room_id)
            room_quantity = await session.scalar(room_query)

            if not room_quantity:
                return 0

            # Бронирования, которые пересекаются с запрашиваемыми датами
            booked_query = (
                select(func.count(Bookings.id))
                .where(
                    and_(
                        Bookings.room_id == room_id,
                        Bookings.status == 'active',
                        or_(
                            # Бронь начинается внутри периода
                            and_(
                                Bookings.start_date >= date_from,
                                Bookings.start_date < date_to
                            ),
                            # Бронь заканчивается внутри периода
                            and_(
                                Bookings.end_date > date_from,
                                Bookings.end_date <= date_to
                            ),
                            # Бронь охватывает весь период
                            and_(
                                Bookings.start_date <= date_from,
                                Bookings.end_date >= date_to
                            )
                        )
                    )
                )
            )

            booked_count = await session.scalar(booked_query) or 0
            return room_quantity - booked_count