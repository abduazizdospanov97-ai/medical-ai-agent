from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from sqlalchemy.orm import selectinload
from typing import Optional

from database.models import User, MedicalHistory
from .base import BaseRepository


class UserRepository(BaseRepository[User]):
    def __init__(self, session: AsyncSession):
        super().__init__(User, session)

    async def get_by_telegram_id(self, telegram_id: int) -> Optional[User]:
        result = await self.session.execute(
            select(User)
            .where(User.telegram_id == telegram_id)
            .options(selectinload(User.medical_history))
        )
        return result.scalar_one_or_none()

    async def get_with_history(self, user_id: int) -> Optional[User]:
        result = await self.session.execute(
            select(User)
            .where(User.id == user_id)
            .options(selectinload(User.medical_history))
        )
        return result.scalar_one_or_none()

    async def create_with_history(
        self,
        telegram_id: int,
        full_name: str,
        age: int,
        age_out_of_range: bool,
        past_diseases: str,
        chronic_diseases: str,
        allergies: str,
    ) -> User:
        user = await self.create(
            telegram_id=telegram_id,
            full_name=full_name,
            age=age,
            age_out_of_range=age_out_of_range,
        )

        history = MedicalHistory(
            user_id=user.id,
            past_diseases=past_diseases,
            chronic_diseases=chronic_diseases,
            allergies=allergies,
        )
        self.session.add(history)
        await self.session.flush()
        await self.session.refresh(user)
        return user


class MedicalHistoryRepository(BaseRepository[MedicalHistory]):
    def __init__(self, session: AsyncSession):
        super().__init__(MedicalHistory, session)

    async def get_by_user_id(self, user_id: int) -> Optional[MedicalHistory]:
        result = await self.session.execute(
            select(MedicalHistory).where(MedicalHistory.user_id == user_id)
        )
        return result.scalar_one_or_none()
