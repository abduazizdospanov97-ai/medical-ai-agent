from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, update
from sqlalchemy.orm import selectinload
from typing import Optional, List

from database.models import PatientReport, ReportStatus
from .base import BaseRepository


class ReportRepository(BaseRepository[PatientReport]):
    def __init__(self, session: AsyncSession):
        super().__init__(PatientReport, session)

    async def get_with_relations(self, report_id: int) -> Optional[PatientReport]:
        result = await self.session.execute(
            select(PatientReport)
            .where(PatientReport.id == report_id)
            .options(
                selectinload(PatientReport.user).selectinload(
                    __import__("database.models", fromlist=["User"]).User.medical_history
                ),
                selectinload(PatientReport.symptoms),
                selectinload(PatientReport.doctor),
            )
        )
        return result.scalar_one_or_none()

    async def get_pending_reports(self) -> List[PatientReport]:
        result = await self.session.execute(
            select(PatientReport)
            .where(PatientReport.status == ReportStatus.PENDING)
            .options(selectinload(PatientReport.user))
            .order_by(PatientReport.created_at.asc())
        )
        return list(result.scalars().all())

    async def get_reports_by_user(self, user_id: int) -> List[PatientReport]:
        result = await self.session.execute(
            select(PatientReport)
            .where(PatientReport.user_id == user_id)
            .order_by(PatientReport.created_at.desc())
        )
        return list(result.scalars().all())

    async def update_status(
        self,
        report_id: int,
        status: ReportStatus,
        doctor_id: Optional[int] = None,
        doctor_comment: Optional[str] = None,
        final_diagnosis: Optional[str] = None,
    ) -> Optional[PatientReport]:
        from sqlalchemy.sql import func
        update_data = {"status": status}
        if doctor_id is not None:
            update_data["doctor_id"] = doctor_id
        if doctor_comment is not None:
            update_data["doctor_comment"] = doctor_comment
        if final_diagnosis is not None:
            update_data["final_diagnosis"] = final_diagnosis
        update_data["reviewed_at"] = func.now()

        await self.session.execute(
            update(PatientReport)
            .where(PatientReport.id == report_id)
            .values(**update_data)
        )
        await self.session.flush()
        return await self.get_with_relations(report_id)

    async def update_telegram_message_id(
        self, report_id: int, message_id: int
    ) -> None:
        await self.update(report_id, telegram_message_id=message_id)
