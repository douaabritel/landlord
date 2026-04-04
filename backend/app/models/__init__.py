from sqlalchemy import Column, Integer, String, Float, Boolean, DateTime, Text, ForeignKey, Enum as SQLEnum
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import relationship
import enum
from datetime import datetime

Base = declarative_base()

class UserRole(str, enum.Enum):
    LANDLORD = "landlord"
    TENANT = "tenant"
    ADMIN = "admin"

class IssueUrgency(str, enum.Enum):
    LOW = "low"
    MEDIUM = "medium"
    HIGH = "high"
    URGENT = "urgent"

class User(Base):
    __tablename__ = "users"
    
    id = Column(Integer, primary_key=True, index=True)
    email = Column(String(255), unique=True, index=True, nullable=False)
    first_name = Column(String(100), nullable=False)
    last_name = Column(String(100), nullable=False)
    phone_number = Column(String(20), nullable=False)
    password_hash = Column(String(255), nullable=False)
    role = Column(SQLEnum(UserRole), nullable=False)
    cin = Column(String(20), nullable=True)  # For landlords
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    landlord_profile = relationship("LandlordProfile", back_populates="user", uselist=False)
    tenant_profile = relationship("TenantProfile", back_populates="user", uselist=False)
    notifications = relationship("Notification", back_populates="user")

class LandlordProfile(Base):
    __tablename__ = "landlord_profiles"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, unique=True)
    total_properties = Column(Integer, default=0)
    bank_account = Column(String(255), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    user = relationship("User", back_populates="landlord_profile")
    properties = relationship("Property", back_populates="landlord")

class TenantProfile(Base):
    __tablename__ = "tenant_profiles"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, unique=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    user = relationship("User", back_populates="tenant_profile")
    leases = relationship("Lease", back_populates="tenant")

class Property(Base):
    __tablename__ = "properties"
    
    id = Column(Integer, primary_key=True, index=True)
    landlord_id = Column(Integer, ForeignKey("landlord_profiles.id"), nullable=False)
    title = Column(String(255), nullable=False)
    description = Column(Text, nullable=True)
    address = Column(String(500), nullable=False)
    city = Column(String(100), nullable=False)
    postal_code = Column(String(20), nullable=True)
    bedrooms = Column(Integer, nullable=False)
    bathrooms = Column(Integer, nullable=False)
    monthly_rent = Column(Float, nullable=False)
    is_available = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    landlord = relationship("LandlordProfile", back_populates="properties")
    leases = relationship("Lease", back_populates="property", cascade="all, delete-orphan")
    issues = relationship("IssueDeclaration", back_populates="property", cascade="all, delete-orphan")
    property_checkups = relationship("PropertyCheckup", back_populates="property", cascade="all, delete-orphan")
    documents = relationship("Document", back_populates="property", cascade="all, delete-orphan")
    
    @property
    def has_active_lease(self):
        """Check if property has any active leases"""
        return any(lease.is_active for lease in self.leases)

class Lease(Base):
    __tablename__ = "leases"
    
    id = Column(Integer, primary_key=True, index=True)
    property_id = Column(Integer, ForeignKey("properties.id"), nullable=False)
    tenant_id = Column(Integer, ForeignKey("tenant_profiles.id"), nullable=False)
    start_date = Column(DateTime, nullable=False)
    end_date = Column(DateTime, nullable=True)
    monthly_rent = Column(Float, nullable=False)
    payment_due_day = Column(Integer, default=None)  # Day of month when rent is due (based on start_date day)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    property = relationship("Property", back_populates="leases")
    tenant = relationship("TenantProfile", back_populates="leases")
    payments = relationship("Payment", back_populates="lease", cascade="all, delete-orphan")

class Payment(Base):
    __tablename__ = "payments"
    
    id = Column(Integer, primary_key=True, index=True)
    lease_id = Column(Integer, ForeignKey("leases.id"), nullable=False)
    amount = Column(Float, nullable=False)  # Gross rent amount
    commission_amount = Column(Float, nullable=False)  # Platform commission
    landlord_amount = Column(Float, nullable=False)  # Amount to landlord
    payment_date = Column(DateTime, default=datetime.utcnow)
    month = Column(String(7), nullable=False)  # "2026-04" format - which month is this payment for
    status = Column(String(20), default="completed")  # completed, pending, failed
    payment_status = Column(String(20), default="on_time")  # on_time, early, late
    stripe_payment_id = Column(String(255), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    lease = relationship("Lease", back_populates="payments")

class PropertyCheckup(Base):
    __tablename__ = "property_checkups"
    
    id = Column(Integer, primary_key=True, index=True)
    property_id = Column(Integer, ForeignKey("properties.id"), nullable=False)
    lease_id = Column(Integer, ForeignKey("leases.id"), nullable=False)
    month = Column(String(7), nullable=False)  # "2026-04" format
    is_clean = Column(Boolean, nullable=False)
    is_undamaged = Column(Boolean, nullable=False)
    no_damage = Column(Boolean, nullable=False)
    notes = Column(Text, nullable=True)
    acknowledgement = Column(Boolean, nullable=False)
    checked_at = Column(DateTime, default=datetime.utcnow)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    property = relationship("Property", back_populates="property_checkups")

class IssueDeclaration(Base):
    __tablename__ = "issue_declarations"
    
    id = Column(Integer, primary_key=True, index=True)
    property_id = Column(Integer, ForeignKey("properties.id"), nullable=False)
    lease_id = Column(Integer, ForeignKey("leases.id"), nullable=False)
    category = Column(String(50), nullable=False)
    title = Column(String(255), nullable=False)
    description = Column(Text, nullable=False)
    urgency = Column(SQLEnum(IssueUrgency), default=IssueUrgency.MEDIUM)
    status = Column(String(20), default="open")  # open, in_progress, fixed
    reported_by_tenant = Column(Boolean, default=True)
    image_url = Column(String(500), nullable=True)
    declared_at = Column(DateTime, default=datetime.utcnow)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    property = relationship("Property", back_populates="issues")

class Document(Base):
    __tablename__ = "documents"
    
    id = Column(Integer, primary_key=True, index=True)
    property_id = Column(Integer, ForeignKey("properties.id"), nullable=False)
    doc_type = Column(String(50), nullable=False)  # lease, contract, etc.
    file_url = Column(String(500), nullable=False)
    file_name = Column(String(255), nullable=False)
    uploaded_by = Column(Integer, nullable=False)  # user_id
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    property = relationship("Property", back_populates="documents")

class Notification(Base):
    __tablename__ = "notifications"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    title = Column(String(255), nullable=False)
    message = Column(Text, nullable=False)
    notification_type = Column(String(50), nullable=False)  # rent_due, payment_success, issue, etc.
    is_read = Column(Boolean, default=False)
    related_id = Column(Integer, nullable=True)  # payment_id, issue_id, etc.
    created_at = Column(DateTime, default=datetime.utcnow)
    
    user = relationship("User", back_populates="notifications")

class Commission(Base):
    __tablename__ = "commissions"
    
    id = Column(Integer, primary_key=True, index=True)
    payment_id = Column(Integer, ForeignKey("payments.id"), nullable=False, unique=True)
    amount = Column(Float, nullable=False)
    rate = Column(Float, nullable=False)  # e.g., 0.15 for 15%
    status = Column(String(20), default="pending")  # pending, processed, paid
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

class PlatformConfig(Base):
    __tablename__ = "platform_config"
    
    id = Column(Integer, primary_key=True, index=True)
    key = Column(String(100), unique=True, nullable=False, index=True)
    value = Column(String(500), nullable=False)
    description = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

class Invitation(Base):
    __tablename__ = "invitations"
    
    id = Column(Integer, primary_key=True, index=True)
    token = Column(String(255), unique=True, index=True, nullable=False)
    property_id = Column(Integer, ForeignKey("properties.id"), nullable=False)
    email = Column(String(255), nullable=True)
    is_used = Column(Boolean, default=False)
    created_by = Column(Integer, ForeignKey("users.id"), nullable=False)  # landlord_user_id
    created_at = Column(DateTime, default=datetime.utcnow)
    used_at = Column(DateTime, nullable=True)
    
    property = relationship("Property")
