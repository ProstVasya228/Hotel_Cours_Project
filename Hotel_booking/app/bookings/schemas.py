from datetime import date
from pydantic import BaseModel

class SBooking(BaseModel):
    id: int
    user_id: int
    room_id: int
    start_date: date
    end_date: date
    status: str
    created_at: date

    class Config:
        from_attributes = True