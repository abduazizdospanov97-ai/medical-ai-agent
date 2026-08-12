from sqlalchemy.ext.asyncio import AsyncSession
from loguru import logger
from typing import Optional

from database.models import User, AuditAction
from database.repositories import UserRepository
from services.audit_service import AuditService


class PatientService:
    def __init__(self, session: AsyncSession):
        self.session = session
        self.user_repo = UserRepository(session)
        self.audit_service = AuditService(session)

    async def get_or_create_user(
        self,
        telegram_id: int,
        full_name: str,
        age: int,
        age_out_of_range: bool,
        past_diseases: str,
        chronic_diseases: str,
        allergies: str,
    ) -> User:
        existing = await self.user_repo.get_by_telegram_id(telegram_id)
        if existing:
            logger.info(f"Mavjud foydalanuvchi: {telegram_id}")
            return existing

        user = await self.user_repo.create_with_history(
            telegram_id=telegram_id,
            full_name=full_name,
            age=age,
            age_out_of_range=age_out_of_range,
            past_diseases=past_diseases,
            chronic_diseases=chronic_diseases,
            allergies=allergies,
        )

        await self.audit_service.log(
            action=AuditAction.USER_REGISTERED,
            user_id=user.id,
            details={
                "full_name": full_name,
                "age": age,
                "age_out_of_range": age_out_of_range,
            }
        )

        logger.info(f"Yangi foydalanuvchi yaratildi: {telegram_id}")
        return user

    async def get_user(self, telegram_id: int) -> Optional[User]:
        return await self.user_repo.get_by_telegram_id(telegram_id)
