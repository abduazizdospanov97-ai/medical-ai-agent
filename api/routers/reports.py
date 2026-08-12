from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from typing import List
from loguru import logger

from database.session import get_db
from database.repositories import ReportRepository
from api.schemas import ReportOut

router = APIRouter(prefix="/reports", tags=["Reports"])


@router.get("/pending", response_model=List[ReportOut])
async def get_pending_reports(
    db: AsyncSession = Depends(get_db)
) -> List[ReportOut]:
    try:
        repo = ReportRepository(db)
        reports = await repo.get_pending_reports()
        return [ReportOut.model_validate(r) for r in reports]
    except Exception as e:
        logger.error(f"Pending hisobotlar olishda xato: {e}")
        raise HTTPException(status_code=500, detail="Ichki server xatosi")


@router.get("/{report_id}", response_model=ReportOut)
async def get_report(
    report_id: int,
    db: AsyncSession = Depends(get_db)
) -> ReportOut:
    repo = ReportRepository(db)
    report = await repo.get_with_relations(report_id)
    if not report:
        raise HTTPException(status_code=404, detail="Hisobot topilmadi")
    return ReportOut.model_validate(report)
