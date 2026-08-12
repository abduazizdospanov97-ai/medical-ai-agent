from sqlalchemy.ext.asyncio import AsyncSession
from typing import Optional, Dict, Any

from database.models import AuditLog, AuditAction


class AuditService:
    def __init__(self, session: AsyncSession):
        self.session = session

    async def log(
        self,
        action: AuditAction,
        user_id: Optional[int] = None,
        doctor_id: Optional[int] = None,
        report_id: Optional[int] = None,
        details: Optional[Dict[str, Any]] = None,
        ip_address: Optional[str] = None,
    ) -> AuditLog:
        audit = AuditLog(
            action=action,
            user_id=user_id,
            doctor_id=doctor_id,
            report_id=report_id,
            details=details or {},
            ip_address=ip_address,
        )
        self.session.add(audit)
        await self.session.flush()
        return audit
