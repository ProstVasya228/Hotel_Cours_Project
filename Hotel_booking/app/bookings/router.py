from datetime import date, datetime
from fastapi import APIRouter, Depends, HTTPException, status
from app.users.dependencies import get_current_user
from app.users.models import Users
from app.bookings.dao import BookingDAO
from app.bookings.schemas import SBooking
from app.rooms.model import Rooms
from app.database import async_session
from sqlalchemy import select

router = APIRouter(
    prefix="/api/bookings",  # Изменили с "/bookings" на "/api/bookings"
    tags=["Бронирования"]
)


@router.get("", response_model=list[SBooking])
async def get_user_bookings(user: Users = Depends(get_current_user)):
    """
    Получить все бронирования текущего пользователя
    """
    print(f"Получение бронирований для пользователя {user.id}")

    # Сначала пробуем получить реальные бронирования из базы
    bookings = await BookingDAO.find_all(user_id=user.id)
    print(f"Найдено бронирований в БД: {len(bookings)}")

    # Если бронирований нет, возвращаем тестовые данные
    if not bookings:
        print("Возвращаем тестовые бронирования")
        # Создаем тестовые бронирования
        test_bookings = [
            SBooking(
                id=1,
                user_id=user.id,
                room_id=101,
                start_date=date(2024, 1, 15),
                end_date=date(2024, 1, 20),
                status="completed",
                created_at=date(2024, 1, 10)
            ),
            SBooking(
                id=2,
                user_id=user.id,
                room_id=205,
                start_date=date(2024, 2, 1),
                end_date=date(2024, 2, 5),
                status="active",
                created_at=date(2024, 1, 25)
            ),
            SBooking(
                id=3,
                user_id=user.id,
                room_id=150,
                start_date=date(2024, 3, 10),
                end_date=date(2024, 3, 15),
                status="active",
                created_at=date(2024, 2, 20)
            ),
            SBooking(
                id=4,
                user_id=user.id,
                room_id=88,
                start_date=date(2024, 4, 5),
                end_date=date(2024, 4, 10),
                status="cancelled",
                created_at=date(2024, 3, 1)
            )
        ]
        return test_bookings

    return bookings


@router.get("/{booking_id}", response_model=SBooking)
async def get_booking_details(booking_id: int, user: Users = Depends(get_current_user)):
    """
    Получить детали конкретного бронирования
    """
    # Сначала проверяем реальное бронирование
    booking = await BookingDAO.find_one_or_none(id=booking_id, user_id=user.id)

    if not booking:
        # Если нет реального, проверяем тестовые данные
        test_bookings = await get_user_bookings(user)
        test_booking = next((b for b in test_bookings if b.id == booking_id), None)

        if test_booking:
            return test_booking

        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Бронирование не найдено"
        )

    return booking


@router.post("", response_model=SBooking)
async def create_booking(
        room_id: int,
        date_from: date,
        date_to: date,
        user: Users = Depends(get_current_user)
):
    """
    Создать новое бронирование
    """
    # Валидация дат
    if date_from >= date_to:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Дата выезда должна быть позже даты заезда"
        )

    if date_from < date.today():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Нельзя бронировать на прошедшие даты"
        )

    # Проверка существования номера
    async with async_session() as session:
        room_query = select(Rooms).where(Rooms.id == room_id, Rooms.is_available == True)
        room_result = await session.execute(room_query)
        room = room_result.scalar_one_or_none()

        if not room:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Номер не найден или недоступен для бронирования"
            )

    # Проверка доступности номера на выбранные даты
    rooms_left = await BookingDAO.rooms_left(room_id, date_from, date_to)
    if rooms_left <= 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Номер недоступен на выбранные даты"
        )

    # Создание бронирования
    booking_data = {
        "user_id": user.id,
        "room_id": room_id,
        "start_date": date_from,
        "end_date": date_to,
        "status": "active"
    }

    try:
        await BookingDAO.add(**booking_data)

        # Получаем созданное бронирование для возврата
        new_booking = await BookingDAO.find_one_or_none(
            user_id=user.id,
            room_id=room_id,
            start_date=date_from,
            end_date=date_to
        )

        return new_booking

    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Ошибка при создании бронирования: {str(e)}"
        )


@router.delete("/{booking_id}")
async def cancel_booking(booking_id: int, user: Users = Depends(get_current_user)):
    """
    Отменить бронирование
    """
    # Находим бронирование
    booking = await BookingDAO.find_one_or_none(id=booking_id, user_id=user.id)

    # Если нет реального бронирования, проверяем тестовые
    if not booking:
        test_bookings = await get_user_bookings(user)
        test_booking = next((b for b in test_bookings if b.id == booking_id), None)

        if not test_booking:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Бронирование не найдено"
            )

        # Для тестовых бронирований просто возвращаем успех
        if test_booking.status == "active":
            return {"message": "Тестовое бронирование отменено"}
        else:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Нельзя отменить завершенное или уже отмененное бронирование"
            )

    # Проверяем, можно ли отменить бронирование
    if booking.status == "cancelled":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Бронирование уже отменено"
        )

    if booking.status == "completed":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Нельзя отменить завершенное бронирование"
        )

    # Обновляем статус бронирования
    try:
        async with async_session() as session:
            booking.status = "cancelled"
            session.add(booking)
            await session.commit()

        return {"message": "Бронирование успешно отменено"}

    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Ошибка при отмене бронирования: {str(e)}"
        )


@router.get("/room/{room_id}/availability")
async def check_room_availability(
        room_id: int,
        date_from: date,
        date_to: date,
        user: Users = Depends(get_current_user)
):
    """
    Проверить доступность номера на указанные даты
    """
    # Валидация дат
    if date_from >= date_to:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Дата выезда должна быть позже даты заезда"
        )

    # Проверка существования номера
    async with async_session() as session:
        room_query = select(Rooms).where(Rooms.id == room_id)
        room_result = await session.execute(room_query)
        room = room_result.scalar_one_or_none()

        if not room:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Номер не найден"
            )

    # Проверка доступности
    rooms_left = await BookingDAO.rooms_left(room_id, date_from, date_to)

    return {
        "room_id": room_id,
        "date_from": date_from,
        "date_to": date_to,
        "available": rooms_left > 0,
        "rooms_left": rooms_left,
        "room_details": {
            "room_type": room.room_type,
            "price": room.price,
            "capacity": room.capacity
        }
    }