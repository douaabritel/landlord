from pydantic import BaseModel, EmailStr
from typing import Optional, List
from datetime import datetime
from enum import Enum

class UserRole(str, Enum):
    LANDLORD = "landlord"
    TENANT = "tenant"
    ADMIN = "admin"

class IssueUrgency(str, Enum):
    LOW = "low"
    MEDIUM = "medium"
    HIGH = "high"
    URGENT = "urgent"

# Auth Schemas
class SignupRequest(BaseModel):
    first_name: str
    last_name: str
    email: EmailStr
    phone_number: str
    password: str
    role: UserRole
    cin: Optional[str] = None  # For landlords

class LoginRequest(BaseModel):
    email: EmailStr
    password: str

class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user_id: int
    role: UserRole
    first_name: Optional[str] = None
    expires_in: int = 86400

class UserResponse(BaseModel):
    id: int
    email: str
    first_name: str
    last_name: str
    phone_number: str
    role: UserRole
    cin: Optional[str]
    is_active: bool
    created_at: datetime
    
    class Config:
        from_attributes = True

# Landlord Profile Schemas
class LandlordProfileResponse(BaseModel):
    id: int
    user_id: int
    total_properties: int
    bank_account: Optional[str]
    
    class Config:
        from_attributes = True

# Tenant Profile Schemas
class TenantProfileResponse(BaseModel):
    id: int
    user_id: int
    
    class Config:
        from_attributes = True

# Property Schemas
class PropertyCreate(BaseModel):
    title: str
    description: Optional[str]
    address: str
    city: str
    postal_code: Optional[str]
    bedrooms: int
    bathrooms: int
    monthly_rent: float

class PropertyUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    address: Optional[str] = None
    city: Optional[str] = None
    postal_code: Optional[str] = None
    bedrooms: Optional[int] = None
    bathrooms: Optional[int] = None
    monthly_rent: Optional[float] = None
    is_available: Optional[bool] = None

class PropertyResponse(BaseModel):
    id: int
    landlord_id: int
    title: str
    description: Optional[str]
    address: str
    city: str
    postal_code: Optional[str]
    bedrooms: int
    bathrooms: int
    monthly_rent: float
    is_available: bool
    created_at: datetime
    updated_at: datetime
    
    class Config:
        from_attributes = True

# Lease Schemas
class LeaseCreate(BaseModel):
    property_id: int
    tenant_id: int
    start_date: datetime
    end_date: Optional[datetime] = None
    monthly_rent: float

class LeaseResponse(BaseModel):
    id: int
    property_id: int
    tenant_id: int
    start_date: datetime
    end_date: Optional[datetime]
    monthly_rent: float
    is_active: bool
    created_at: datetime
    
    class Config:
        from_attributes = True

# Payment Schemas
class PaymentCreate(BaseModel):
    lease_id: int
    amount: float
    month: str  # "2026-04" format

class PaymentResponse(BaseModel):
    id: int
    lease_id: int
    amount: float
    commission_amount: float
    landlord_amount: float
    payment_date: datetime
    month: str
    status: str
    stripe_payment_id: Optional[str]
    
    class Config:
        from_attributes = True

# Property Checkup Schemas
class PropertyCheckupCreate(BaseModel):
    property_id: int
    lease_id: int
    month: str  # "2026-04" format
    is_clean: bool
    is_undamaged: bool
    no_damage: bool
    notes: Optional[str] = None
    acknowledgement: bool

class PropertyCheckupResponse(BaseModel):
    id: int
    property_id: int
    lease_id: int
    month: str
    is_clean: bool
    is_undamaged: bool
    no_damage: bool
    notes: Optional[str]
    acknowledgement: bool
    checked_at: datetime
    
    class Config:
        from_attributes = True

# For backwards compatibility - keep old names as aliases
MonthlyDeclarationCreate = PropertyCheckupCreate
MonthlyDeclarationResponse = PropertyCheckupResponse

# Issue Declaration Schemas
class IssueDeclarationCreate(BaseModel):
    property_id: int
    lease_id: int
    category: str
    title: str
    description: str
    urgency: IssueUrgency = IssueUrgency.MEDIUM
    image_url: Optional[str] = None

class IssueDeclarationUpdate(BaseModel):
    status: Optional[str] = None
    title: Optional[str] = None
    description: Optional[str] = None

class IssueDeclarationResponse(BaseModel):
    id: int
    property_id: int
    lease_id: int
    category: str
    title: str
    description: str
    urgency: IssueUrgency
    status: str
    image_url: Optional[str]
    declared_at: datetime
    created_at: datetime
    
    class Config:
        from_attributes = True

# Document Schemas
class DocumentCreate(BaseModel):
    property_id: int
    doc_type: str
    file_url: str
    file_name: str

class DocumentResponse(BaseModel):
    id: int
    property_id: int
    doc_type: str
    file_url: str
    file_name: str
    uploaded_by: int
    created_at: datetime
    
    class Config:
        from_attributes = True

# Notification Schemas
class NotificationResponse(BaseModel):
    id: int
    user_id: int
    title: str
    message: str
    notification_type: str
    is_read: bool
    related_id: Optional[int]
    created_at: datetime
    
    class Config:
        from_attributes = True

# Commission Schemas
class CommissionResponse(BaseModel):
    id: int
    payment_id: int
    amount: float
    rate: float
    status: str
    created_at: datetime
    
    class Config:
        from_attributes = True

# Dashboard Schemas
class LandlordDashboardStats(BaseModel):
    total_properties: int
    total_tenants: int
    unpaid_rents: float
    open_issues: int
    total_collected: float
    platform_commission: float

class TenantDashboardStats(BaseModel):
    active_leases: int
    upcoming_payments: List[dict]
    declared_this_month: bool

# Invitation Schemas
class CreateInvitationRequest(BaseModel):
    property_id: int
    email: Optional[EmailStr] = None

class InvitationResponse(BaseModel):
    id: int
    token: str
    property_id: int
    email: Optional[str]
    is_used: bool
    created_at: datetime
    invite_link: str
    monthly_rent: Optional[float] = None  # Property's monthly rent
    
    class Config:
        from_attributes = True

class SignupWithInviteRequest(BaseModel):
    token: str
    first_name: str
    last_name: str
    email: EmailStr
    phone_number: str
    password: str
