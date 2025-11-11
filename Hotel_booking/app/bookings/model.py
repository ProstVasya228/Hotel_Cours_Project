from sqlalchemy import Column, String, Integer, DateTime, ForeignKey, CheckConstraint
from app.database import Base

class Bookings(Base):
    __tablename__ = 'bookings'

    id = Column(Integer, primary_key=True)
    user_id = Column(ForeignKey('users.id'), nullable=False)
    room_id = Column(ForeignKey('rooms.id'), nullable=False)
    start_date = Column(DateTime, nullable=False)
    end_date = Column(DateTime, nullable=False)
    status = Column(String(50), nullable=False, default="active")
    created_at = Column(DateTime)

    __table_args__ = (
        CheckConstraint("status IN ('active', 'cancelled', 'completed')", name="status_check"),
    )
