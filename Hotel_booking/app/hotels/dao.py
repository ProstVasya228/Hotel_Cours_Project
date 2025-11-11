from app.dao.base import BaseDao
from app.hotels.model import Hotels

class HotelDAO(BaseDao):
    model = Hotels