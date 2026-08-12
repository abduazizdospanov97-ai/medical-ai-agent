from sqlalchemy.ext.asyncio import AsyncSession
from loguru import logger
from typing import List, Optional, Dict, Any

from database.models import PatientReport, ReportStatus, AuditAction
from database.repositories import ReportRepository
from services.ml_service import ml_service
from services.gemini_service import gemini_service
from services.audit_service import AuditService


class ReportService:
    def __init__(self, session: AsyncSession):
        self.session = session
        self.report_repo = ReportRepository(session)
        self.audit_service = AuditService(session)

    async def create_report(
        self,
        user_id: int,
        symptoms: List[str],
        duration_days: int,
        patient_data: Dict[str, Any],
    ) -> PatientReport:
        logger.info(f"Hisobot yaratilmoqda: user_id={user_id}")

        allergies_text = patient_data.get("allergies", "Yo'q")
        chronic_text = patient_data.get("chronic_diseases", "Yo'q")

        ai_result = await ml_service.predict(
            symptoms=symptoms,
            age=patient_data.get("age"),
            age_out_of_range=patient_data.get("age_out_of_range", False),
            has_allergies=bool(allergies_text and allergies_text.lower() not in ("yo'q", "yoq", "no", "-")),
            has_chronic_disease=bool(chronic_text and chronic_text.lower() not in ("yo'q", "yoq", "no", "-")),
            chronic_disease_text=chronic_text,
            duration_days=duration_days,
        )
        logger.info(f"ML natija: {ai_result['diagnosis']} ({ai_result['confidence']:.1f}%)")

        patient_data["symptoms"] = symptoms
        patient_data["duration_days"] = duration_days
        gemini_report = await gemini_service.format_report(patient_data, ai_result)

        report = await self.report_repo.create(
            user_id=user_id,
            selected_symptoms=symptoms,
            duration_days=duration_days,
            ai_diagnosis=ai_result["diagnosis"],
            ai_confidence=ai_result["confidence"],
            ai_top_predictions=ai_result["top_predictions"],
            ai_raw_response={
                "diagnosis": ai_result["diagnosis"],
                "confidence": ai_result["confidence"],
                "top_predictions": ai_result["top_predictions"],
                "context_notes": ai_result.get("context_notes", []),
            },
            gemini_report=gemini_report,
            status=ReportStatus.PENDING,
        )

        await self.audit_service.log(
            action=AuditAction.REPORT_CREATED,
            user_id=user_id,
            report_id=report.id,
            details={
                "symptoms_count": len(symptoms),
                "diagnosis": ai_result["diagnosis"],
                "confidence": ai_result["confidence"],
            }
        )

        logger.info(f"Hisobot yaratildi: id={report.id}")
        return report

    async def get_report(self, report_id: int) -> Optional[PatientReport]:
        return await self.report_repo.get_with_relations(report_id)

    async def approve_report(
        self,
        report_id: int,
        doctor_id: int,
        doctor_comment: Optional[str] = None,
    ) -> Optional[PatientReport]:
        report = await self.report_repo.update_status(
            report_id=report_id,
            status=ReportStatus.APPROVED,
            doctor_id=doctor_id,
            doctor_comment=doctor_comment,
            final_diagnosis=None,
        )

        if report:
            await self.audit_service.log(
                action=AuditAction.REPORT_APPROVED,
                report_id=report_id,
                doctor_id=doctor_id,
                details={"comment": doctor_comment},
            )

        return report

    async def reject_report(
        self,
        report_id: int,
        doctor_id: int,
        reason: Optional[str] = None,
    ) -> Optional[PatientReport]:
        report = await self.report_repo.update_status(
            report_id=report_id,
            status=ReportStatus.REJECTED,
            doctor_id=doctor_id,
            doctor_comment=reason,
        )

        if report:
            await self.audit_service.log(
                action=AuditAction.REPORT_REJECTED,
                report_id=report_id,
                doctor_id=doctor_id,
                details={"reason": reason},
            )

        return report

    async def add_comment(
        self,
        report_id: int,
        doctor_id: int,
        comment: str,
    ) -> Optional[PatientReport]:
        report = await self.report_repo.update_status(
            report_id=report_id,
            status=ReportStatus.COMMENTED,
            doctor_id=doctor_id,
            doctor_comment=comment,
        )

        if report:
            await self.audit_service.log(
                action=AuditAction.REPORT_COMMENTED,
                report_id=report_id,
                doctor_id=doctor_id,
                details={"comment": comment},
            )

        return report

    async def update_telegram_message_id(
        self, report_id: int, message_id: int
    ) -> None:
        await self.report_repo.update_telegram_message_id(report_id, message_id)
