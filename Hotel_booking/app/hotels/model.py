from sqlalchemy import Column, String, Integer, DateTime
from app.database import Base

class Hotels(Base):
    __tablename__ = 'hotels'

    id = Column(Integer, primary_key=True)
    name = Column(String, nullable=False)
    city = Column(String, nullable=False)
    address = Column(String, nullable=False)
    stars = Column(Integer)
    created_at = Column(DateTime)
    description = Column(String)