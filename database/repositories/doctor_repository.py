from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from typing import Optional

from database.models import Doctor
from .base import BaseRepository


class DoctorRepository(BaseRepository[Doctor]):
    def __init__(self, session: AsyncSession):
        super().__init__(Doctor, session)

    async def get_by_telegram_id(self, telegram_id: int) -> Optional[Doctor]:
        result = await self.session.execute(
            select(Doctor).where(Doctor.telegram_id == telegram_id)
        )
        return result.scalar_one_or_none()

    async def get_active_doctors(self) -> list[Doctor]:
        result = await self.session.execute(
            select(Doctor).where(Doctor.is_active == True)
        )
        return list(result.scalars().all())
