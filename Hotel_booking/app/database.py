from sqlalchemy.ext.asyncio import AsyncSession, create_async_engine
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import DeclarativeBase, sessionmaker

from app.config import settings

engine = create_async_engine(settings.Database_URL)

async_session = sessionmaker(engine, class_= AsyncSession, expire_on_commit=False)

class Base(DeclarativeBase):
    pass

