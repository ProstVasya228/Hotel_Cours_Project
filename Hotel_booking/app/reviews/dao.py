from app.dao.base import BaseDao
from app.reviews.model import Reviews

class ReviewDAO(BaseDao):
    model = Reviews