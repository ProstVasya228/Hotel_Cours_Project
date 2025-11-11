from sqlalchemy import Column, String, Integer, DateTime, ForeignKey, JSON
from app.database import Base

class Reviews(Base):
    __tablename__ = 'reviews'

    id = Column(Integer, primary_key=True)
    user_id = Column(ForeignKey('users.id'), nullable=False)
    hotel_id = Column(ForeignKey('hotels.id'), nullable=False)
    rating = Column(Integer, nullable=False)
    comment = Column(String, nullable=False)
    created_at = Column(DateTime)