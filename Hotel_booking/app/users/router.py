from fastapi import APIRouter, Header, Depends, HTTPException, status

from starlette.responses import Response

from app.exceptions import UserAlreadyExistsException
from app.users.models import Users
from app.users.auth import get_password_hash, verify_password, authenticate_user, create_access_token
from app.users.dao import UserDAO
from app.users.schemas import  SUserRegister
from app.users.dependencies import get_current_user
router = APIRouter(
    prefix="/auth",
    tags=["Auth & Пользователи"]
)


@router.post("/register")
async def register_user(user_data: SUserRegister):
    existing_user = await UserDAO.find_one_or_none(email=user_data.email)
    if existing_user:
        raise UserAlreadyExistsException
    hashed_password = get_password_hash(user_data.password)

    # Добавляем поддержку full_name
    user_data_dict = user_data.dict()
    await UserDAO.add(
        email=user_data_dict['email'],
        password_hash=hashed_password,
        full_name=user_data_dict.get('full_name')  # Добавляем полное имя
    )


@router.post("/login")
async def login_user(response: Response, user_data: SUserRegister):
    user = await authenticate_user(user_data.email, user_data.password)
    if not user:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED)

    access_token = create_access_token({"sub": str(user.id)})

    # Устанавливаем куку с правильными параметрами
    response.set_cookie(
        "booking_access_token",
        access_token,
        httponly=True,
        secure=False,  # Для разработки - в продакшене должно быть True
        samesite="lax",  # Разрешаем отправку кук между страницами
        max_age=30 * 24 * 60 * 60  # 30 дней
    )

    return {"access_token": access_token, "token_type": "bearer"}

@router.post("/logout")
async def logout_user(response: Response):
    response.delete_cookie("booking_access_token")



@router.get("/me")
async def read_users_me(current_user: Users = Depends(get_current_user)):
    return current_user
