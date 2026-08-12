from sqlalchemy import (
    Column, Integer, String, Text, Boolean, Float,
    DateTime, ForeignKey, JSON, Enum as SAEnum, BigInteger
)
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
import enum

Base = declarative_base()


class ReportStatus(str, enum.Enum):
    PENDING = "pending"
    APPROVED = "approved"
    REJECTED = "rejected"
    COMMENTED = "commented"


class AuditAction(str, enum.Enum):
    USER_REGISTERED = "user_registered"
    SYMPTOMS_SUBMITTED = "symptoms_submitted"
    REPORT_CREATED = "report_created"
    REPORT_APPROVED = "report_approved"
    REPORT_REJECTED = "report_rejected"
    REPORT_COMMENTED = "report_commented"
    DOCTOR_LOGIN = "doctor_login"


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, autoincrement=True)
    telegram_id = Column(BigInteger, unique=True, nullable=False, index=True)
    full_name = Column(String(200), nullable=False)
    age = Column(Integer, nullable=False)
    age_out_of_range = Column(Boolean, default=False)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    medical_history = relationship("MedicalHistory", back_populates="user", uselist=False, cascade="all, delete-orphan")
    patient_reports = relationship("PatientReport", back_populates="user", cascade="all, delete-orphan")
    audit_logs = relationship("AuditLog", back_populates="user", cascade="all, delete-orphan")


class MedicalHistory(Base):
    __tablename__ = "medical_history"

    id = Column(Integer, primary_key=True, autoincrement=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, unique=True)
    past_diseases = Column(Text, nullable=True)
    chronic_diseases = Column(Text, nullable=True)
    allergies = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    user = relationship("User", back_populates="medical_history")


class Symptom(Base):
    __tablename__ = "symptoms"

    id = Column(Integer, primary_key=True, autoincrement=True)
    report_id = Column(Integer, ForeignKey("patient_reports.id", ondelete="CASCADE"), nullable=False)
    symptom_name = Column(String(100), nullable=False)
    duration_days = Column(Integer, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    report = relationship("PatientReport", back_populates="symptoms")


class PatientReport(Base):
    __tablename__ = "patient_reports"

    id = Column(Integer, primary_key=True, autoincrement=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    doctor_id = Column(Integer, ForeignKey("doctors.id", ondelete="SET NULL"), nullable=True)

    selected_symptoms = Column(JSON, nullable=False, default=list)
    duration_days = Column(Integer, nullable=False)

    ai_diagnosis = Column(String(200), nullable=True)
    ai_confidence = Column(Float, nullable=True)
    ai_top_predictions = Column(JSON, nullable=True)
    ai_raw_response = Column(JSON, nullable=True)

    gemini_report = Column(Text, nullable=True)

    status = Column(SAEnum(ReportStatus), default=ReportStatus.PENDING, nullable=False)
    doctor_comment = Column(Text, nullable=True)
    final_diagnosis = Column(String(200), nullable=True)

    telegram_message_id = Column(BigInteger, nullable=True)

    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    reviewed_at = Column(DateTime(timezone=True), nullable=True)

    user = relationship("User", back_populates="patient_reports")
    doctor = relationship("Doctor", back_populates="patient_reports")
    symptoms = relationship("Symptom", back_populates="report", cascade="all, delete-orphan")
    audit_logs = relationship("AuditLog", back_populates="report", cascade="all, delete-orphan")


class Doctor(Base):
    __tablename__ = "doctors"

    id = Column(Integer, primary_key=True, autoincrement=True)
    telegram_id = Column(BigInteger, unique=True, nullable=False, index=True)
    full_name = Column(String(200), nullable=False)
    specialization = Column(String(100), nullable=True)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    patient_reports = relationship("PatientReport", back_populates="doctor")
    audit_logs = relationship("AuditLog", back_populates="doctor", cascade="all, delete-orphan")


class AuditLog(Base):
    __tablename__ = "audit_logs"

    id = Column(Integer, primary_key=True, autoincrement=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    doctor_id = Column(Integer, ForeignKey("doctors.id", ondelete="SET NULL"), nullable=True)
    report_id = Column(Integer, ForeignKey("patient_reports.id", ondelete="SET NULL"), nullable=True)
    action = Column(SAEnum(AuditAction), nullable=False)
    details = Column(JSON, nullable=True)
    ip_address = Column(String(45), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    user = relationship("User", back_populates="audit_logs")
    doctor = relationship("Doctor", back_populates="audit_logs")
    report = relationship("PatientReport", back_populates="audit_logs")
