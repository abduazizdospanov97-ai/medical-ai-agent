"""
Shifokorni ma'lumotlar bazasiga qo'shish skripti.
Ishlatish: python scripts/add_doctor.py
"""
import asyncio
import sys
import os

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from database.session import AsyncSessionLocal
from database.models import Doctor


async def add_doctor(
    telegram_id: int,
    full_name: str,
    specialization: str = "Umumiy amaliyot shifokori",
) -> None:
    async with AsyncSessionLocal() as session:
        doctor = Doctor(
            telegram_id=telegram_id,
            full_name=full_name,
            specialization=specialization,
            is_active=True,
        )
        session.add(doctor)
        await session.commit()
        await session.refresh(doctor)
        print(f"✅ Shifokor qo'shildi: {full_name} (ID: {doctor.id})")


if __name__ == "__main__":
    print("Shifokorni qo'shish")
    print("=" * 40)

    telegram_id_str = input("Telegram ID: ").strip()
    full_name = input("To'liq ismi: ").strip()
    specialization = input("Mutaxassisligi (Enter — umumiy): ").strip()

    if not telegram_id_str or not full_name:
        print("❌ Telegram ID va ism majburiy!")
        sys.exit(1)

    try:
        telegram_id = int(telegram_id_str)
    except ValueError:
        print("❌ Telegram ID raqam bo'lishi kerak!")
        sys.exit(1)

    spec = specialization or "Umumiy amaliyot shifokori"
    asyncio.run(add_doctor(telegram_id, full_name, spec))
