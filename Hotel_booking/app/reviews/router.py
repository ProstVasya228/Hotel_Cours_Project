from fastapi import APIRouter, Depends
from app.users.dependencies import get_current_user
from app.users.models import Users
from app.reviews.dao import ReviewDAO

router = APIRouter(prefix="/reviews", tags=["Отзывы"])

@router.get("/hotel/{hotel_id}")
async def get_hotel_reviews(hotel_id: int):
    return await ReviewDAO.find_all(hotel_id=hotel_id)

@router.post("/")
async def add_review(
    hotel_id: int,
    rating: int,
    comment: str,
    user: Users = Depends(get_current_user)
):
    return await ReviewDAO.add(
        user_id=user.id,
        hotel_id=hotel_id,
        rating=rating,
        comment=comment
    )