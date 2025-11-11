from sqlalchemy import Column, String, Integer, DateTime, ForeignKey, JSON, Boolean
from app.database import Base

class Rooms(Base):
    __tablename__ = 'rooms'

    id = Column(Integer, primary_key=True)
    hotel_id = Column(ForeignKey('hotels.id'), nullable=False)
    room_type = Column(String)
    price = Column(Integer, nullable=False)
    capacity = Column(Integer, nullable=False)
    is_available = Column(Boolean, default=True)
    quantity = Column(Integer, default=1)  # Добавляем недостающее поле