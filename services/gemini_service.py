from google import genai
from google.genai import types
from loguru import logger
from typing import Dict, Any
import asyncio

from config import settings


class GeminiService:
    def __init__(self):
        self._client = genai.Client(api_key=settings.GEMINI_API_KEY)
        self._model = "gemini-flash-latest"

    async def format_report(
        self,
        patient_data: Dict[str, Any],
        ai_result: Dict[str, Any],
    ) -> str:
        prompt = self._build_prompt(patient_data, ai_result)
        try:
            loop = asyncio.get_event_loop()
            response = await loop.run_in_executor(
                None, self._generate_sync, prompt
            )
            return response
        except Exception as e:
            logger.error(f"Gemini xatosi: {e}")
            return self._fallback_report(patient_data, ai_result)

    def _generate_sync(self, prompt: str) -> str:
        response = self._client.models.generate_content(
            model=self._model,
            contents=prompt,
            config=types.GenerateContentConfig(
                temperature=0.1,
                max_output_tokens=1024,
            ),
        )
        return response.text

    def _build_prompt(
        self,
        patient_data: Dict[str, Any],
        ai_result: Dict[str, Any],
    ) -> str:
        top_predictions = ai_result.get("top_predictions", [])
        predictions_text = "\n".join([
            f"  {i+1}. {p['disease']}: {p['probability']:.1f}%"
            for i, p in enumerate(top_predictions[:3])
        ])

        return f"""Siz tajribali tibbiy maslahatchi sifatida shifokor uchun strukturali klinik hisobot tayyorlaysiz.

QOIDALAR:
- Faqat berilgan ma'lumotlarga asoslaning
- Yakuniy tashxis qo'ymang, dori tavsiya qilmang
- Har bir bo'limni aniq va qisqa yozing
- Til: O'zbek (professional tibbiy uslub)

BEMOR:
- Ism: {patient_data['full_name']}, Yosh: {patient_data['age']}
- Simptomlar ({patient_data.get('duration_days', 0)} kun davomida): {', '.join(patient_data.get('symptoms', []))}
- O'tgan kasalliklar: {patient_data.get('past_diseases', 'Yo\'q')}
- Surunkali: {patient_data.get('chronic_diseases', 'Yo\'q')}
- Allergiyalar: {patient_data.get('allergies', 'Yo\'q')}

ML NATIJA:
- Ehtimoliy holat: {ai_result['diagnosis']} ({ai_result['confidence']:.1f}%)
- Alternativlar: {predictions_text}

Quyidagi ANIQ FORMATDA yozing (boshqa hech narsa qo'shmang):

KLINIK TASVIR:
[Bemorning asosiy shikoyatlari va simptomlar kombinatsiyasini 2-3 jumlada tahlil qiling]

DIQQAT QARATISH KERAK:
[Eng muhim 2-3 ta klinik belgi yoki xavf omilini qisqa sanab o'ting, har biri alohida qatorda • bilan]

TAVSIYA ETILGAN TEKSHIRUVLAR:
[Shifokor uchun 3-5 ta aniq tavsiya, har biri alohida qatorda • bilan]

XULOSA:
[1-2 jumla: umumiy baho va keyingi qadam]"""

    def _fallback_report(
        self,
        patient_data: Dict[str, Any],
        ai_result: Dict[str, Any],
    ) -> str:
        symptoms_str = ", ".join(patient_data.get("symptoms", []))
        return (
            f"Bemor {patient_data['full_name']} ({patient_data['age']} yosh) "
            f"{patient_data.get('duration_days', 0)} kundan beri quyidagi simptomlar bilan murojaat qilmoqda: "
            f"{symptoms_str}. "
            f"ML modeli tahlili asosida ehtimoliy holat: {ai_result['diagnosis']} "
            f"({ai_result['confidence']:.1f}% aniqlik). "
            f"Shifokor tomonidan batafsil ko'rib chiqish tavsiya etiladi."
        )


gemini_service = GeminiService()
