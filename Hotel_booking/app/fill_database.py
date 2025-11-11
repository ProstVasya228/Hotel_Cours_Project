import asyncio
from app.database import async_session
from app.hotels.model import Hotels
from app.rooms.model import Rooms
from app.users.models import Users
from app.users.auth import get_password_hash


async def seed_database():

    async with async_session() as session:
        try:
            print("🚀 Начинаем заполнение базы данных...")

            try:
                test_user = Users(
                    email="demo@test.com",  # Изменяем email чтобы избежать конфликта
                    password_hash=get_password_hash("demo123"),
                    full_name="Демо Пользователь"
                )
                session.add(test_user)
                await session.flush()
                print("✅ Создан демо пользователь: demo@test.com / demo123")
            except Exception as e:
                print("ℹ️ Пользователь уже существует или ошибка создания")
                await session.rollback()

            # Создаем отели
            hotels_data = [
                {
                    "name": "Отель Москва",
                    "city": "Москва",
                    "address": "ул. Тверская, 1",
                    "stars": 5,
                    "description": "Роскошный отель в центре Москвы"
                },
                {
                    "name": "Санкт-Петербург Отель",
                    "city": "Санкт-Петербург",
                    "address": "Невский пр-т, 25",
                    "stars": 4,
                    "description": "Комфортабельный отель в историческом центре"
                },
                {
                    "name": "Сочи Плаза",
                    "city": "Сочи",
                    "address": "ул. Морская, 10",
                    "stars": 4,
                    "description": "Курортный отель у моря"
                },
                {
                    "name": "Казань Отель",
                    "city": "Казань",
                    "address": "ул. Кремлевская, 15",
                    "stars": 3,
                    "description": "Отель в центре Казани"
                },
                {
                    "name": "Екатеринбург Бизнес",
                    "city": "Екатеринбург",
                    "address": "ул. Ленина, 45",
                    "stars": 3,
                    "description": "Отель для деловых поездок"
                }
            ]

            hotels = []
            for i, hotel_data in enumerate(hotels_data):
                try:
                    hotel = Hotels(**hotel_data)
                    session.add(hotel)
                    hotels.append(hotel)
                    print(f"✅ Создан отель: {hotel_data['name']}")
                except Exception as e:
                    print(f"ℹ️ Отель {hotel_data['name']} уже существует")
                    continue

            await session.flush()

            # Создаем номера для отелей
            room_types = [
                {"type": "Эконом одноместный", "capacity": 1, "base_price": 2000},
                {"type": "Эконом двухместный", "capacity": 2, "base_price": 3000},
                {"type": "Стандарт одноместный", "capacity": 1, "base_price": 3500},
                {"type": "Стандарт двухместный", "capacity": 2, "base_price": 4500},
                {"type": "Люкс", "capacity": 2, "base_price": 7000},
                {"type": "Семейный номер", "capacity": 4, "base_price": 8000},
            ]

            created_rooms = 0
            for hotel in hotels:
                for j, room_type in enumerate(room_types):
                    try:
                        # Разные цены в зависимости от отеля и типа номера
                        price = room_type["base_price"] + (hotel.stars * 500) + (j * 300)

                        room = Rooms(
                            hotel_id=hotel.id,
                            room_type=room_type["type"],
                            price=price,
                            capacity=room_type["capacity"],
                            quantity=2,  # По 2 номера каждого типа
                            is_available=True
                        )
                        session.add(room)
                        created_rooms += 1
                    except Exception as e:
                        print(f"ℹ️ Номер уже существует для отеля {hotel.name}")
                        continue

            await session.commit()

            print(f"\n🎉 База данных успешно заполнена!")
            print(f"📊 Создано:")
            print(f"   - {len(hotels)} отелей")
            print(f"   - {created_rooms} номеров")
            print(f"   - Демо пользователь: demo@test.com / demo123")

            print(f"\n🏨 Отели:")
            for hotel in hotels:
                print(f"   - {hotel.name} ({hotel.city}) - {hotel.stars}⭐")

            print(
                f"\n🔍 Для тестирования поиска используйте города: Москва, Санкт-Петербург, Сочи, Казань, Екатеринбург")

        except Exception as e:
            await session.rollback()
            print(f"❌ Ошибка при заполнении базы данных: {e}")


if __name__ == "__main__":
    asyncio.run(seed_database())