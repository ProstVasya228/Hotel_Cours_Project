from fastapi import Request, Depends
from jose import jwt, JWTError
from datetime import datetime

from app.users.dao import UserDAO
from app.config import settings
from app.exceptions import (
    UserIsNotPresentException,
    IncorrectTokenFormatException,  # Исправлено: Incorrect
    TokenAbsentException,
    TokenExpiredException
)


def get_token(request: Request):
    token = request.cookies.get("booking_access_token")
    if not token:
        raise TokenAbsentException
    return token


async def get_current_user(token: str = Depends(get_token)):
    try:
        payload = jwt.decode(
            token, settings.SECRET_KEY, settings.ALGORITHM
        )
    except JWTError:
        raise IncorrectTokenFormatException  # Исправлено здесь

    expire: str = payload.get("exp")
    if (not expire) or (int(expire) < datetime.utcnow().timestamp()):
        raise TokenExpiredException

    user_id: str = payload.get("sub")
    if not user_id:
        raise UserIsNotPresentException

    user = await UserDAO.find_by_id(int(user_id))
    if not user:
        raise UserIsNotPresentException

    return user


async def get_current_active_user(current_user=Depends(get_current_user)):
    return current_user